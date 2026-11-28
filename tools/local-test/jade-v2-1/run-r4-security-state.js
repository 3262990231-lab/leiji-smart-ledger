'use strict';
// Actual backend modules, isolated document-only serialized mock, no real SDK/cloud.
const t = require('./run-r4-entry-auth'), path = require('path');
const { h, auth, db, mock, rules, check, rows, key, call, reset, newAccount, WX, NOW, setWX, setTime } = t;
const settings = require(path.join(h.ROOT, 'cloudfunctions/tenantSettings'));
const credentials = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/credentials'));
const session = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/session'));
const names = [...t.NAMES, 'agent_codes'], snap = () => JSON.stringify(names.map(rows));
const tenant = fields => settings.main({ schemaVersion: 2, action: 'get', ...fields });
const verifier = credentials.hashPassword('offline verifier password 2026', { iterations: 100000, now: NOW });
const phoneId = 'cred_phone_' + rules.hashToken(t.phone).slice(0, 32);
let readCalls = 0, writeAttempts = 0, secretLeaks = 0;
async function readonly(fn, secrets = []) {
  const before = snap(), logs = [], collection = db.collection, transaction = db.runTransaction;
  let attempts = 0;
  function docProxy(doc) { return new Proxy(doc, { get(target, p) {
    const value = target[p]; if (typeof value !== 'function') return value;
    return (...args) => { if (['set', 'update', 'remove', 'add'].includes(p)) attempts++; return value.apply(target, args); };
  } }); }
  function collectionProxy(c) { return new Proxy(c, { get(target, p) {
    const value = target[p]; if (p === 'doc') return (...args) => docProxy(value.apply(target, args));
    if (typeof value !== 'function') return value;
    return (...args) => { if (['set', 'update', 'remove', 'add'].includes(p)) attempts++; return value.apply(target, args); };
  } }); }
  db.collection = n => collectionProxy(collection.call(db, n));
  db.runTransaction = callback => transaction.call(db, tx => callback({ collection: n => collectionProxy(tx.collection(n)) }));
  const log = console.log, error = console.error, warn = console.warn;
  console.log = console.error = console.warn = (...args) => logs.push(args);
  let result;
  try { result = await fn(); } finally { db.collection = collection; db.runTransaction = transaction; console.log = log; console.error = error; console.warn = warn; }
  readCalls++; writeAttempts += attempts;
  check(attempts === 0 && snap() === before, 'READ_HAS_WRITE_OR_STATE_CHANGE');
  const output = JSON.stringify({ result, logs });
  const forbidden = [t.phone, '13800000000', phoneId, verifier.salt, verifier.hash, 'offline verifier password 2026', ...secrets].filter(Boolean);
  if (forbidden.some(s => output.includes(s))) { secretLeaks++; throw Error('SECRET_OUTPUT'); }
  check(!/"(?:password|tokenHash|credentialId|phoneE164|accountId|tenantId|serviceProfile|personalProfile)"/.test(JSON.stringify(result && result.data)) || result && result.data && Object.prototype.hasOwnProperty.call(result.data, 'publicAgentCode'), 'UNEXPECTED_SECURITY_FIELDS');
  return result;
}
const security = (a, fields = {}) => readonly(() => call('getSecurityState', { sessionToken: a && a.sessionToken, ...fields }), [a && a.sessionToken]);
function state(r, bound, password) {
  check(r.code === 0, 'SECURITY_NOT_OK:' + r.code);
  check(JSON.stringify(Object.keys(r.data).sort()) === JSON.stringify(['contractRevision', 'maskedCredentialPhone', 'passwordSet', 'phoneCredentialBound'].sort()), 'EXACT_SECURITY_KEYS');
  check(['2.1-r4', '2.1-r5'].includes(r.data.contractRevision) && r.data.phoneCredentialBound === bound && r.data.passwordSet === password, 'WRONG_BOOLEAN_STATE');
  check(r.data.maskedCredentialPhone === (bound ? '+86138****0000' : null), 'WRONG_MASK');
}
async function selected(identity = 'user', complete = false, method = 'wechat') {
  reset(); const a = await newAccount(method);
  check((await call('selectEntryIdentity', { sessionToken: a.sessionToken, identity, expectedOnboardingVersion: 1, clientRequestId: key() })).code === 0, 'SELECT_SETUP');
  if (complete) check((await call('completeIdentityProfile', { sessionToken: a.sessionToken, identity, expectedPersonalVersion: 1, expectedOnboardingVersion: 2,
    personalProfile: { displayName: '只读测试', contactPhone: '13911111111' }, identityProfile: identity === 'user' ? { shopName: '店铺', shopAddress: '' } : { tenantDisplayName: '代理' }, clientRequestId: key() })).code === 0, 'COMPLETE_SETUP');
  return a;
}
async function phone(a, fields = {}) { await db.collection('account_credentials').doc(phoneId).set({ data: { accountId: a.accountId, kind: 'phone', phoneE164: t.phone, verifiedAt: NOW, ...fields } }); }
async function business(role = 'owner', method = 'phoneCode') {
  const owner = role === 'owner', a = await selected(owner ? 'owner' : 'user', true, method), tenantId = 'read-state-tenant';
  const qualification = owner ? { _id: 'read-entitlement', accountId: a.accountId, tenantId, state: 'active', version: 1 }
    : { _id: 'read-member', memberId: 'read-member', accountId: a.accountId, tenantId, role, isActive: true, version: 1 };
  await db.collection(owner ? 'owner_entitlements' : 'tenant_memberships').doc(qualification._id).set({ data: qualification });
  const account = rows('accounts').find(r => r._id === a.accountId), short = rows('account_sessions').find(r => r.kind === 'session');
  await db.collection('account_sessions').doc(short._id).update({ data: { identityScope: session.identityScope(account, {
    selectedIdentity: owner ? 'owner' : 'user', routeState: 'ready', member: owner ? null : qualification, entitlement: owner ? qualification : null }) } });
  await db.collection('tenant_settings').doc(tenantId).set({ data: { tenantId, tenantDisplayName: '只读代理', defaultRequestUnit: 'yuan', version: 4, agentProfileVersion: 3 } });
  const c = rules.buildContextRecord({ accountId: a.accountId, authVersion: 1, securityVersion: 1, identity: owner ? 'owner' : 'user', tenantId,
    role: owner ? 'admin' : role, memberId: owner ? null : qualification.memberId, membershipVersion: owner ? null : 1, entitlementVersion: owner ? 1 : null, now: NOW });
  await db.collection('account_sessions').doc('read-context').set({ data: c.record });
  return { ...a, contextToken: c.token, tenantId, qualification };
}
async function code(id, tenantId, fields = {}) { await db.collection('agent_codes').doc(id).set({ data: { tenant_id: tenantId, code: 'R4T001', active: true, ...fields } }); }
const getTenant = (a, extra = {}) => readonly(() => tenant({ contextToken: a.contextToken, ...extra }), [a.sessionToken, a.contextToken]);
async function run() {
  let pass = 0, fail = 0;
  async function test(id, fn) { try { await fn(); pass++; console.log('PASS ' + id); } catch (e) { fail++; console.log('FAIL ' + id + ' ' + e.message); } }
  await test('SS-01-UNSELECTED-AND-NO-SESSION', async () => {
    reset(); const a = await newAccount(); check((await security(a)).code === 'FORBIDDEN', 'UNSELECTED_MUST_REFUSE');
    for (const value of [undefined, null, '', 'invalid']) check((await security({ sessionToken: value })).code !== 0, 'NO_SESSION_NOT_ROLE_AUTH');
  });
  for (const identity of ['user', 'owner']) for (const complete of [false, true]) for (const method of ['wechat', 'phoneCode']) {
    await test('SS-02-STAGE-' + identity + '-' + (complete ? 'BROWSE' : 'INCOMPLETE') + '-' + method, async () => { const a = await selected(identity, complete, method); state(await security(a), method === 'phoneCode', false); });
  }
  for (const role of ['user', 'staff', 'sales', 'finance', 'owner']) await test('SS-03-BUSINESS-' + role, async () => {
    const a = await business(role); state(await security(a), true, false);
    const r = await getTenant(a); check(r.code === 0 && r.data.publicAgentCode === null && r.data.canEditAgentProfile === (role === 'owner'), 'ROLE_TENANT_READ');
  });
  for (const variant of ['valid', 'no-password', 'contact-only', 'deleted', 'disabled', 'other-account', 'wrong-kind', 'invalid-phone', 'empty-verifier', 'malformed-hash', 'wrong-algo', 'low-iterations', 'bad-keylen']) {
    await test('SS-04-CREDENTIAL-' + variant, async () => {
      const a = await selected();
      const fields = { password: verifier };
      if (variant === 'no-password') delete fields.password;
      if (variant === 'deleted') fields.deleted = true;
      if (variant === 'disabled') fields.status = 'disabled';
      if (variant === 'other-account') fields.accountId = 'foreign-account';
      if (variant === 'wrong-kind') fields.kind = 'wechat';
      if (variant === 'invalid-phone') fields.phoneE164 = 'malformed';
      if (variant === 'empty-verifier') fields.password = {};
      if (variant === 'malformed-hash') fields.password = { ...verifier, hash: 'not-base64' };
      if (variant === 'wrong-algo') fields.password = { ...verifier, algo: 'plaintext' };
      if (variant === 'low-iterations') fields.password = { ...verifier, iterations: 1 };
      if (variant === 'bad-keylen') fields.password = { ...verifier, keylen: 0 };
      if (variant !== 'contact-only') await phone(a, fields);
      await db.collection('accounts').doc(a.accountId).update({ data: { personalProfile: { displayName: '联系资料', contactPhone: '13911111111' } } });
      const bound = !['contact-only', 'deleted', 'disabled', 'other-account', 'wrong-kind', 'invalid-phone'].includes(variant);
      state(await security(a), bound, variant === 'valid');
    });
  }
  for (const variant of ['openid', 'appid', 'env', 'missing-source', 'auth-version', 'security-version', 'session-revoked', 'account-disabled', 'account-deleted', 'expired', 'context-token', 'session-account-changed', 'grant-revoked', 'grant-foreign']) {
    await test('SS-05-REFUSE-' + variant, async () => {
      const a = await selected(); let token = a.sessionToken;
      const s = rows('account_sessions').find(x => x.kind === 'session');
      if (variant === 'openid') setWX({ ...WX, OPENID: 'foreign-source' });
      if (variant === 'appid') setWX({ ...WX, APPID: 'foreign-app' });
      if (variant === 'env') setWX({ ...WX, ENV: 'foreign-env' });
      if (variant === 'missing-source') setWX({ OPENID: WX.OPENID });
      if (variant === 'auth-version' || variant === 'security-version') await db.collection('accounts').doc(a.accountId).update({ data: { [variant === 'auth-version' ? 'authVersion' : 'securityVersion']: 2 } });
      if (variant === 'session-revoked') await db.collection('account_sessions').doc(s._id).update({ data: { revokedAt: NOW } });
      if (variant === 'account-disabled') await db.collection('accounts').doc(a.accountId).update({ data: { status: 'disabled' } });
      if (variant === 'account-deleted') await db.collection('accounts').doc(a.accountId).update({ data: { deleted: true } });
      if (variant === 'expired') setTime(NOW + 7200001);
      if (variant === 'context-token') {
        const c = rules.buildContextRecord({ accountId: a.accountId, identity: 'account', authVersion: 1, securityVersion: 1, now: NOW });
        await db.collection('account_sessions').doc('base-context').set({ data: c.record }); token = c.token;
      }
      if (variant === 'session-account-changed') {
        await db.collection('accounts').doc('foreign-account').set({ data: { ...rows('accounts')[0], _id: 'foreign-account', accountId: 'foreign-account' } });
        // Simulate a changed document revision between discovery and the tx,
        // without counting an external writer as this read's side effect.
        const transaction = db.runTransaction;
        db.runTransaction = callback => transaction(tx => callback({ collection: n => ({ doc: id => {
          const doc = tx.collection(n).doc(id);
          return { ...doc, get: async () => { const r = await doc.get(); return n === 'account_sessions' && id === s._id ? { ...r, data: { ...r.data, accountId: 'foreign-account' } } : r; } };
        } }) }));
        try { check((await security(a)).code !== 0, 'CROSS_ACCOUNT_REFUSE'); } finally { db.runTransaction = transaction; }
        return;
      }
      if (variant.startsWith('grant-')) {
        await db.collection('account_device_grants').doc('security-grant').set({ data: { accountId: variant === 'grant-foreign' ? 'foreign-account' : a.accountId, status: variant === 'grant-revoked' ? 'revoked' : 'active', securityVersion: 1, appId: WX.APPID, environmentId: WX.ENV, transportOpenId: WX.OPENID } });
        await db.collection('account_sessions').doc(s._id).update({ data: { grantId: 'security-grant' } });
      }
      check((await security({ sessionToken: token })).code !== 0, 'INVALID_SOURCE_NOT_REFUSED');
    });
  }
  await test('SS-06-STRICT-WHITELIST', async () => {
    const a = await selected(); for (const fields of [{ accountId: a.accountId }, { tenantId: 'foreign' }, { role: 'admin' }, { contextToken: a.sessionToken }, { schemaVersion: 1 }, { phoneE164: t.phone }]) check((await security(a, fields)).code === 'INVALID_PARAM', 'STRICT_INPUT');
  });
  await test('SS-07-AMBIGUOUS-PHONE-AND-REAL-VERIFIER-NO-LOGIN', async () => {
    const a = await selected(); await phone(a, { password: verifier });
    const original = credentials.verifyPassword; credentials.verifyPassword = () => { throw Error('TRIAL_LOGIN_FORBIDDEN'); };
    try { state(await security(a), true, true); } finally { credentials.verifyPassword = original; }
    await db.collection('account_credentials').doc('second-phone').set({ data: { accountId: a.accountId, kind: 'phone', phoneE164: '+8613800000001' } });
    check((await security(a)).code !== 0, 'AMBIGUOUS_PHONE_MUST_NOT_PICK_FIRST');
  });
  await test('SS-09-IDLE-SESSION-NO-SLIDING-RENEWAL', async () => {
    const a = await selected(); setTime(NOW + 3600000); state(await security(a), false, false);
  });
  await test('SS-10-ACTIVE-GRANT-AND-SECURITY-SOURCE', async () => {
    const a = await selected(), s = rows('account_sessions').find(r => r.kind === 'session');
    await db.collection('account_device_grants').doc('active-grant').set({ data: { accountId: a.accountId, status: 'active', securityVersion: 1,
      appId: WX.APPID, environmentId: WX.ENV, transportOpenId: WX.OPENID } });
    await db.collection('account_sessions').doc(s._id).update({ data: { grantId: 'active-grant' } });
    state(await security(a), false, false);
    for (const patch of [{ securityVersion: 2 }, { securityVersion: 1, appId: 'foreign-app' }, { appId: WX.APPID, revokedAt: NOW }]) {
      await db.collection('account_device_grants').doc('active-grant').update({ data: patch }); check((await security(a)).code !== 0, 'GRANT_SCOPE');
    }
  });
  await test('SS-11-MALFORMED-NULL-SCOPE-NOT-AUTHORITY', async () => {
    for (const patch of [{ identityScope: null }, { identityScope: { selectedIdentity: 'owner', routeState: 'needsActivation', tenantId: null } }, { securityVersion: 0 }]) {
      const a = await selected(), s = rows('account_sessions').find(r => r.kind === 'session');
      await db.collection('account_sessions').doc(s._id).update({ data: patch }); check((await security(a)).code !== 0, 'MALFORMED_SCOPE');
    }
  });
  await test('TS-01-PHONE-ONLY-OWNER-REAL-TENANT-CODE', async () => {
    const a = await business(); check(rows('users').length === 0 && rows('account_credentials').every(c => c.kind === 'phone'), 'NO_LEGACY_BRIDGE_FIXTURE');
    await code('own-code', a.tenantId); await code('foreign-code', 'foreign-tenant', { code: 'FOR001' });
    const r = await getTenant(a); check(r.code === 0 && r.data.publicAgentCode === 'R4T001' && r.data.version === 4 && r.data.agentProfileVersion === 3, 'AUTHORITATIVE_CODE');
    for (const extra of [{ tenantId: 'foreign-tenant' }, { accountId: 'foreign-account' }, { role: 'admin' }, { publicAgentCode: 'FOR001' }]) check((await getTenant(a, extra)).code === 'INVALID_PARAM', 'NO_CLIENT_SCOPE');
  });
  for (const variant of ['none', 'inactive', 'expired', 'invalid-expiry', 'deleted', 'invalid-code', 'same-duplicates', 'ambiguous', 'valid-expiry']) await test('TS-02-CODE-' + variant, async () => {
    const a = await business();
    const fields = variant === 'inactive' ? { active: false } : variant === 'expired' ? { expires_at: new Date(NOW).toISOString() } : variant === 'invalid-expiry' ? { expires_at: 'bad-date' } : variant === 'deleted' ? { deleted: true } : variant === 'invalid-code' ? { code: 'not-a-code' } : variant === 'valid-expiry' ? { expires_at: new Date(NOW + 1).toISOString() } : {};
    if (variant !== 'none') await code('own-code', a.tenantId, fields);
    if (variant === 'same-duplicates' || variant === 'ambiguous') await code('second-code', a.tenantId, { code: variant === 'ambiguous' ? 'R4T002' : 'R4T001' });
    const r = await getTenant(a);
    if (variant === 'ambiguous') check(r.code !== 0 && !r.data, 'AMBIGUITY_READ_ERROR');
    else check(r.code === 0 && r.data.publicAgentCode === (['same-duplicates', 'valid-expiry'].includes(variant) ? 'R4T001' : null), 'EFFECTIVE_CODE_FILTER');
  });
  for (const role of ['user', 'staff', 'sales', 'finance']) await test('TS-03-NONOWNER-' + role, async () => {
    const a = await business(role); await code('secret-owner-code', a.tenantId); const r = await getTenant(a);
    check(r.code === 0 && r.data.publicAgentCode === null && !r.data.canEditAgentProfile, 'OWNER_IDENTITY_ONLY');
  });
  await test('TS-05-PAGINATION-CONFLICT-NOT-FIRST-PAGE', async () => {
    const a = await business();
    for (let i = 0; i < 101; i++) await code('page-' + String(i).padStart(3, '0'), a.tenantId, { active: false });
    await code('page-102', a.tenantId); check((await getTenant(a)).data.publicAgentCode === 'R4T001', 'SCAN_AFTER_PAGE_100');
    await code('page-103', a.tenantId, { code: 'R4T002' }); check((await getTenant(a)).code !== 0, 'CONFLICT_AFTER_PAGE_100');
  });
  await test('TS-06-BASE-ACCOUNT-NO-PUBLIC-CODE', async () => {
    const a = await selected(), c = rules.buildContextRecord({ accountId: a.accountId, identity: 'account', authVersion: 1, securityVersion: 1, now: NOW });
    await db.collection('account_sessions').doc('base-context').set({ data: c.record }); check((await getTenant({ ...a, contextToken: c.token })).code !== 0, 'BASE_CONTEXT_NOT_OWNER');
  });
  for (const variant of ['disabled-account', 'deleted-account', 'auth-version', 'security-version', 'revoked-context', 'expired-context', 'inactive-entitlement', 'deleted-entitlement', 'foreign-entitlement', 'stale-entitlement', 'revoked-grant']) await test('TS-04-REFUSE-' + variant, async () => {
    const a = await business(); await code('own-code', a.tenantId);
    if (variant === 'disabled-account') await db.collection('accounts').doc(a.accountId).update({ data: { status: 'disabled' } });
    if (variant === 'deleted-account') await db.collection('accounts').doc(a.accountId).update({ data: { deleted: true } });
    if (variant === 'auth-version' || variant === 'security-version') await db.collection('accounts').doc(a.accountId).update({ data: { [variant === 'auth-version' ? 'authVersion' : 'securityVersion']: 2 } });
    if (variant === 'revoked-context') await db.collection('account_sessions').doc('read-context').update({ data: { revokedAt: NOW } });
    if (variant === 'expired-context') setTime(NOW + 600001);
    const patch = variant === 'inactive-entitlement' ? { state: 'inactive' } : variant === 'deleted-entitlement' ? { deleted: true } : variant === 'foreign-entitlement' ? { accountId: 'foreign-account' } : variant === 'stale-entitlement' ? { version: 2 } : null;
    if (patch) await db.collection('owner_entitlements').doc(a.qualification._id).update({ data: patch });
    if (variant === 'revoked-grant') { await db.collection('account_sessions').doc('read-context').update({ data: { grantId: 'revoked-grant' } }); await db.collection('account_device_grants').doc('revoked-grant').set({ data: { accountId: a.accountId, status: 'revoked', securityVersion: 1 } }); }
    check((await getTenant(a)).code !== 0, 'INVALID_OWNER_NOT_REFUSED');
  });
  await test('SS-08-LEGACY-STAFF-COMPATIBLE-OWN-SESSION', async () => {
    const a = await business('staff'), account = rows('accounts')[0], seed = Object.fromEntries(names.map(n => [n, rows(n)]));
    delete account.onboardingRevision; delete account.onboarding; seed.accounts = [account]; mock.reset(seed); state(await security(a), true, false);
  });
  console.log('READ_CALLS=' + readCalls + ' WRITE_ATTEMPTS=' + writeAttempts + ' SECRET_LEAKS=' + secretLeaks);
  console.log('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; SDK/CLOUD/SMS/DEVICE/C-I NOT_RUN'); process.exitCode = fail ? 1 : 0;
}
if (require.main === module) run().catch(() => { console.error('R4_SECURITY_STATE_RUNNER_FAILURE'); process.exitCode = 1; });
