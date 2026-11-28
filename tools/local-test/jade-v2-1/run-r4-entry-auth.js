'use strict';
// Local document-only/serialized mock. No real SMS, SDK MVCC or cloud calls.
const h = require('./run-membership-sync');
const path = require('path'), crypto = require('crypto');
const auth = require(path.join(h.ROOT, 'cloudfunctions/authAccount'));
const pc = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/phone-code'));
const onboarding = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/onboarding'));
const { db, mock, rules, check, setTime, setWX } = h;
const NOW = Date.parse('2026-10-23T12:00:00+08:00');
const WX = { OPENID: 'r4-offline-source', APPID: 'r4-offline-app', ENV: 'offline-only' };
const CONFIG = { appId: WX.APPID, environmentId: WX.ENV, termsVersion: 'terms-offline-1', privacyVersion: 'privacy-offline-1', termsText: '离线测试条款，不是上线正文', privacyText: '离线测试隐私，不是上线正文' };
const consent = { termsVersion: CONFIG.termsVersion, privacyVersion: CONFIG.privacyVersion };
const NAMES = ['accounts', 'account_credentials', 'account_sessions', 'auth_challenges', 'auth_throttle', 'request_keys', 'users', 'tenant_memberships', 'owner_entitlements', 'account_device_grants', 'tenant_settings'];
const rows = n => mock.snapshot(n), key = () => 'r4-offline-' + crypto.randomBytes(16).toString('hex');
const call = (action, fields = {}) => auth.main({ schemaVersion: 2, action, ...fields });
const snapshot = () => JSON.stringify(NAMES.map(rows));
const phone = '+8613800000000';
function reset(seed = {}) {
  mock.reset({ ...Object.fromEntries(NAMES.map(n => [n, []])), ...seed });
  setWX(WX); setTime(NOW); auth._test.setEntryConfig(CONFIG); auth._test.setSmsSender(null);
}
async function challenge(purpose = 'entry', fields = {}) {
  const id = 'chg_' + crypto.randomBytes(10).toString('hex'), code = '024680';
  await db.collection('auth_challenges').doc(id).set({ data: { purpose, deliveryState: 'sent', targetHash: rules.hashToken('auth-target:' + phone),
    codeHash: rules.hashToken(id + ':' + code), sourceHash: pc.sourceHashOf(pc.sourceScopeOf({ transportOpenId: WX.OPENID, appId: WX.APPID, environmentId: WX.ENV })),
    attempts: 0, used: false, createdAt: Date.now(), expiresAt: Date.now() + 300000, ...fields } });
  return { phoneE164: phone, challengeId: id, code };
}
const REVISION = 'ae-20261029-v1';
const R5_REVISION = 'ae-20261108-v1';
const wechat = (extra = {}) => call('loginOrRegister', { method: 'wechat', registrationConsent: consent, clientRequestId: key(), entryRevision: REVISION, ...extra });
const entry = (proof, extra = {}) => call('loginOrRegister', { method: 'phoneCode', ...proof, registrationConsent: consent, clientRequestId: key(), entryRevision: REVISION, ...extra });
const wechatR5 = (extra = {}) => call('loginOrRegister', { method: 'wechat', registrationConsent: consent, clientRequestId: key(), entryRevision: R5_REVISION, ...extra });
const entryR5 = (proof, extra = {}) => call('loginOrRegister', { method: 'phoneCode', ...proof, registrationConsent: consent, clientRequestId: key(), entryRevision: R5_REVISION, ...extra });
// Downstream R4 cases intentionally exercise the pre-AE legacy-R4 state
// machine. They are synthetic legacy accounts, not products of the new entry
// actions. New pending/old-client behavior is covered by AE-REG-02/03/10.
async function newAccount(method = 'wechat') {
  const accountId = 'legacy-r4-' + crypto.randomBytes(8).toString('hex');
  const a = h.account(accountId, {
    onboardingRevision: 1,
    onboarding: onboarding.freshOnboarding(),
    initialIdentity: 'user',
    lastIdentity: 'user',
    personalProfile: { displayName: '', contactPhone: '' },
    personalProfileVersion: 1,
    deviceRevision: 1,
    preferences: { theme: 'light', version: 1 },
  });
  const credentialId = method === 'phoneCode'
    ? 'cred_phone_' + rules.hashToken(phone).slice(0, 32)
    : 'cred_wechat_' + rules.hashToken(WX.OPENID).slice(0, 32);
  const credential = {
    _id: credentialId,
    credentialId,
    accountId,
    kind: method === 'phoneCode' ? 'phone' : 'wechat',
    verifiedAt: NOW,
    appId: WX.APPID,
    environmentId: WX.ENV,
    ...(method === 'phoneCode' ? { phoneE164: phone } : { wechatOpenId: WX.OPENID }),
  };
  const built = h.session.buildSessionRecord({
    accountId,
    authVersion: 1,
    securityVersion: 1,
    transportOpenId: WX.OPENID,
    appId: WX.APPID,
    environmentId: WX.ENV,
    contractRevision: onboarding.REVISION,
    identityScope: null,
    now: NOW,
  });
  const accountData = { ...a };
  delete accountData._id;
  await db.collection('accounts').doc(accountId).set({ data: accountData });
  await db.collection('account_credentials').doc(credentialId).set({ data: credential });
  await db.collection('account_sessions').doc('legacy-session-' + accountId).set({ data: built.record });
  return {
    contractRevision: onboarding.REVISION,
    accountId,
    selectedIdentity: null,
    nextIdentity: null,
    nextStep: 'chooseIdentity',
    routeState: null,
    onboardingVersion: 1,
    personalProfileVersion: 1,
    sessionToken: built.token,
    expiresAt: built.record.expiresAt,
    sessionExpiresAt: built.record.expiresAt,
    contextExpiresAt: null,
    persistentEnabled: false,
  };
}
function counts() { check(rows('accounts').length === 1 && rows('account_credentials').length === 1, 'UNIQUE_BASE');
  check(['users', 'tenant_memberships', 'owner_entitlements', 'account_device_grants'].every(n => !rows(n).length), 'NO_BUSINESS_WRITES');
  check(rows('account_sessions').every(s => s.kind === 'session'), 'NO_CONTEXT'); }
async function run() {
  let pass = 0, fail = 0;
  async function test(id, fn) { try { await fn(); pass++; console.log(id + ' PASS'); } catch (e) { fail++; console.log(id + ' FAIL ' + e.message); } }
  await test('R1-01-N09-N12-NEW-PHONE-WECHAT-NULL', async () => {
    reset(); const r = await entry(await challenge());
    check(r.code === 0, 'NEW_ACCOUNT:' + r.code); const d = r.data; counts(); const a = rows('accounts')[0], s = rows('account_sessions')[0];
    check(d.contractRevision === '2.1-r4' && d.nextStep === 'registerAccount' && d.selectedIdentity === null && d.nextIdentity === null && d.routeState === null, 'PENDING_RESPONSE');
    check(d.tenant === null && d.tenantDisplayName === null && d.contextExpiresAt === null && !d.contextToken && !d.deviceToken && d.persistentEnabled === false, 'NO_FAKE_GRANT');
    check(s.contractRevision === '2.1-r4' && s.identityScope === null && a.onboardingRevision === 1 && a.registrationRevision === 1 &&
      a.registrationCompletedAt === null && a.onboarding.version === 1 && a.personalProfileVersion === 1, 'SERVER_MARKERS');
    check(d.serverNowMs === NOW && d.sessionExpiresAt === NOW + 7200000 && s.slidingMaxAt === NOW + 43200000, 'CLOCK_TTLS');
    check(!rows('account_credentials')[0].password, 'NO_DEFAULT_PASSWORD');
    const persisted = JSON.stringify([rows('account_sessions'), rows('request_keys'), rows('auth_challenges')]);
    check(!persisted.includes(d.sessionToken) && !persisted.includes('"code":') && !persisted.includes('"sessionToken":'), 'NO_SECRET_PERSISTENCE');
    reset(); check((await wechat()).code === 'INVALID_PARAM' && !rows('accounts').length, 'WECHAT_METHOD_DISABLED');
  });
  await test('RESET-REUSE-01-SOFT-DELETED-LOGIN-CREATES-NEW-ACCOUNT', async () => {
      reset();
      const first = await entryR5(await challenge());
      check(first.code === 0, 'FIRST_REGISTER:' + first.code);
      const oldAccountId = first.data.accountId, batchId = 'reset-test-phoneCode';
      await db.collection('accounts').doc(oldAccountId).update({
        data: { status: 'disabled', deleted: true, resetBatchId: batchId, deletionReason: 'manual_reset_test' },
      });
      const credentials = rows('account_credentials').filter(row => row.accountId === oldAccountId);
      for (const credential of credentials) {
        await db.collection('account_credentials').doc(credential._id).update({
          data: { status: 'revoked', deleted: true, resetReusable: true, resetBatchId: batchId, revokeReason: 'manual_reset_test' },
        });
      }

      const second = await entryR5(await challenge());
      check(second.code === 0, 'SECOND_REGISTER:' + second.code);
      check(second.data.accountId && second.data.accountId !== oldAccountId, 'NEW_ACCOUNT_ID');
      const oldAccount = rows('accounts').find(row => row._id === oldAccountId);
      const newAccount = rows('accounts').find(row => row._id === second.data.accountId);
      check(oldAccount && oldAccount.deleted === true && oldAccount.status === 'disabled', 'OLD_ACCOUNT_RETAINED');
      check(newAccount && newAccount.deleted !== true && newAccount.status === 'active', 'NEW_ACCOUNT_ACTIVE');
      const rebound = rows('account_credentials').find(row => row._id === credentials[0]._id);
      check(rebound.accountId === second.data.accountId && rebound.deleted === false && rebound.status === 'active', 'CREDENTIAL_REBOUND');
      check(rebound.resetReusable === false && rebound.previousAccountIds.includes(oldAccountId), 'RESET_AUDIT_RETAINED');
      check((await wechatR5()).code === 'INVALID_PARAM', 'WECHAT_DISABLED_AFTER_RESET');
  });
  await test('N17-CONSENT-CONFIG-AND-EXISTING-ACCOUNT', async () => {
    for (const missing of ['termsText', 'termsVersion', 'privacyText', 'privacyVersion']) {
      reset(); auth._test.setEntryConfig({ ...CONFIG, [missing]: '' }); check((await entry(await challenge())).code === 'REGISTRATION_UNAVAILABLE', 'MISSING_FORMAL'); check(!rows('accounts').length, 'NO_CREATE');
    }
    for (const c of [undefined, { ...consent, termsVersion: 'wrong' }]) { reset(); check((await entry(await challenge(), { registrationConsent: c })).code === 'CONSENT_REQUIRED', 'CONSENT'); check(!rows('accounts').length, 'NO_CONSENT_CREATE'); }
    reset(); await newAccount('phoneCode'); auth._test.setEntryConfig({ ...CONFIG, termsText: '' }); check((await entry(await challenge(), { registrationConsent: undefined })).code === 0, 'EXISTING_NO_FORCE_CONSENT'); counts();
  });
  await test('N11-ATOMIC-ROLLBACK-EVERY-WRITE-FAMILY', async () => {
    for (const collection of ['accounts', 'account_credentials', 'account_sessions', 'auth_challenges', 'request_keys']) {
      reset(); const proof = await challenge(), before = snapshot(); h.failNext(collection);
      check((await entry(proof)).code === 'RETRYABLE', 'INJECTED_FAILURE:' + collection); check(snapshot() === before, 'WHOLE_TX_ROLLBACK:' + collection);
      check((await entry(proof)).code === 0, 'RETRY_AFTER_ROLLBACK'); counts();
    }
  });
  await test('N11-N12-IDEMPOTENCY-AND-UNIQUE-CONCURRENT', async () => {
      reset(); const proof = await challenge(), k = key(), invoke = extra => entry(proof, extra);
      const results = await Promise.all([invoke({ clientRequestId: k }), invoke({ clientRequestId: k })]);
      check(results.filter(r => r.code === 0).length === 1 && results.some(r => r.code === 'AUTH_RESULT_UNKNOWN'), 'SAME_KEY_AT_MOST_ONE'); counts();
      check((await invoke({ clientRequestId: k, registrationConsent: { ...consent, termsVersion: 'different' } })).code === 'IDEMPOTENCY_CONFLICT', 'PAYLOAD_CONFLICT');
      check((await invoke({ clientRequestId: k })).code === 'AUTH_RESULT_UNKNOWN', 'NO_TOKEN_REPLAY');
      check((await entry(await challenge())).code === 0, 'FRESH_PROOF_SAME_ACCOUNT');
      counts(); check(rows('account_sessions').length === 2, 'ONLY_TWO_PROVEN_SESSIONS');
    reset(); const a = await challenge(), b = await challenge(); const r = await Promise.all([entry(a), entry(b)]);
    check(r.every(x => x.code === 0), 'TWO_VALID_PROOFS'); counts();
  });
  await test('N14-N16-CODE-LIFETIME-ATTEMPTS-DELIVERY', async () => {
    reset(); const p = await challenge(); for (let i = 1; i <= 5; i++) { check((await entry({ ...p, code: '111111' })).code === 'AUTH_FAILED', 'WRONG'); check(rows('auth_challenges')[0].attempts === i, 'WRONG_ATTEMPT_COMMITTED'); }
    check((await entry(p)).code === 'AUTH_FAILED' && !rows('accounts').length, 'FIFTH_LOCK');
    for (const deliveryState of ['reserved', 'failed', 'unknown']) { reset(); check((await entry(await challenge('entry', { deliveryState }))).code === 'AUTH_FAILED', 'SENT_ONLY'); }
    reset(); check((await entry(await challenge('entry', { expiresAt: NOW }))).code === 'CODE_EXPIRED', 'EXACT_EXPIRY');
    reset(); const almostExpired = await challenge(); setTime(NOW + 299999); check((await entry(almostExpired)).code === 0, 'TTL_299999_ALLOWED');
    reset(); const atExpiry = await challenge(); setTime(NOW + 300000); check((await entry(atExpiry)).code === 'CODE_EXPIRED', 'TTL_300000_REJECTED');
    reset(); const used = await challenge(); check((await entry(used)).code === 0 && (await entry(used)).code === 'CODE_USED', 'ONCE');
  });
  await test('N13-N37-APP-ENV-OPENID-PROOF-AND-STRICT-FIELDS', async () => {
    for (const field of ['OPENID', 'APPID', 'ENV']) {
      reset(); const p = await challenge(); setWX({ ...WX, [field]: 'different' }); check((await entry(p)).code === 'AUTH_FAILED', 'SOURCE:' + field); check(!rows('accounts').length && !rows('auth_challenges')[0].used, 'SOURCE_NO_CONSUME');
    }
    reset(); setWX({ ...WX, OPENID: '' }); check((await entry(await challenge())).code === 'AUTH_FAILED', 'EMPTY_OPENID');
    for (const extra of [{ openid: 'forged' }, { role: 'admin' }, { tenantId: 'x' }, { testMode: true }]) {
      reset(); check((await entry(await challenge(), extra)).code === 'INVALID_PARAM', 'STRICT_FIELDS');
    }
    reset(); for (let i = 0; i < 10; i++) check((await entry(await challenge())).code === 0, 'RATE_BEFORE_LIMIT');
    const limited = await entry(await challenge()); check(limited.code === 'RATE_LIMITED' && limited.retryAfterSeconds > 0, 'PHONE_RATE_LIMIT');
  });
  await test('R1-06-N13-FULL-CROSS-PURPOSE-CONSUMER-MATRIX', async () => {
    for (const purpose of ['entry', 'login', 'register', 'recover', 'bind', 'bindPhone']) {
      for (const consumer of ['entry', 'login', 'register', 'recover', 'bind']) {
        if (purpose === consumer) continue;
        reset(); const proof = await challenge(purpose), common = { ...proof, clientRequestId: key() };
        let r;
        if (consumer === 'entry') r = await entry(proof);
        if (consumer === 'login') r = await call('phoneCodeLogin', common);
        if (consumer === 'register') r = await call('register', { ...common, password: 'Offline!Password123', initialIdentity: 'user' });
        if (consumer === 'recover') r = await call('recoverPassword', { ...common, newPassword: 'Offline!Password123' });
        if (consumer === 'bind') {
          const a = h.account('legacy-matrix', { lastIdentity: 'user' }), m = { _id: 'legacy-matrix-member', memberId: 'legacy-matrix-member', accountId: a._id, tenantId: 'offline-tenant', role: 'user', version: 1 };
          await db.collection('accounts').doc(a._id).set({ data: a }); await db.collection('tenant_memberships').doc(m._id).set({ data: m });
          const built = rules.buildContextRecord({ accountId: a._id, authVersion: 1, securityVersion: 1, identity: 'user', memberId: m.memberId, membershipVersion: 1, tenantId: m.tenantId, role: 'user', now: NOW });
          await db.collection('account_sessions').doc('matrix-context').set({ data: built.record });
          r = await call('bindWechat', { contextToken: built.token, challengeId: proof.challengeId, code: proof.code, clientRequestId: key() });
        }
        check(r.code !== 0, 'CROSS_PURPOSE:' + purpose + '->' + consumer); check(!rows('auth_challenges')[0].used, 'CROSS_CONSUMED');
      }
    }
    reset(); check((await call('sendCode', { phoneE164: phone, purpose: 'bindPhone', clientRequestId: key() })).code === 'INVALID_PARAM', 'B02_NOT_ENABLED');
    check((await call('bindPhoneCredential', { clientRequestId: key() })).code === 'INVALID_PARAM', 'NO_BIND_FALSE_SUCCESS');
  });
  await test('N15-N16-SEND-ENTRY-QUOTAS-FAILURE-UNKNOWN', async () => {
    reset(); const e = { phoneE164: phone, purpose: 'entry', clientRequestId: key() };
    check((await call('sendCode', e)).code === 'SERVICE_UNAVAILABLE' && !rows('auth_challenges').length, 'UNCONFIGURED_SMS');
    let sends = 0; auth._test.setSmsSender(async () => { sends++; });
    const sent = await call('sendCode', e); check(sent.code === 0 && (await call('sendCode', e)).code === 0 && sends === 1, 'IDEM_SEND');
    for (const purpose of ['entry', 'login', 'register', 'recover', 'bind']) check((await call('sendCode', { ...e, purpose, clientRequestId: key() })).code === 'RETRYABLE', 'SHARED_INTERVAL');
    setTime(NOW + 59000); check((await call('sendCode', { ...e, clientRequestId: key() })).code === 'RETRYABLE', 'INTERVAL_59_REJECTED');
    for (let i = 1; i < 10; i++) { setTime(NOW + i * 60000); check((await call('sendCode', { ...e, clientRequestId: key() })).code === 0, 'TEN_PER_DAY'); }
    setTime(NOW + 600000); check((await call('sendCode', { ...e, clientRequestId: key() })).code === 'RETRYABLE', 'DAILY_LIMIT');
    setTime(Date.parse('2026-10-24T00:00:00+08:00')); check((await call('sendCode', { ...e, clientRequestId: key() })).code === 0, 'SHANGHAI_RESET');
    reset(); auth._test.setSmsSender(async () => { throw Error('OFFLINE_PROVIDER'); });
    check((await call('sendCode', e)).code === 'SERVICE_UNAVAILABLE', 'FAILED_PROVIDER'); check(rows('auth_challenges')[0].deliveryState === 'failed' && rows('auth_challenges')[0].used, 'FAILED_UNUSABLE');
    reset(); let sentCode; auth._test.setSmsSender(async (_p, c) => { sentCode = c; h.failNext('request_keys'); });
    check((await call('sendCode', e)).code === 'RETRYABLE', 'FINALIZATION_UNKNOWN');
    const ch = rows('auth_challenges')[0]; check(ch.deliveryState === 'reserved' && (await entry({ phoneE164: phone, challengeId: ch._id, code: sentCode })).code === 'AUTH_FAILED', 'UNKNOWN_UNUSABLE');
    check((await call('sendCode', e)).code === 'RETRYABLE', 'UNKNOWN_NO_RESEND');
  });
  await test('N13-N34-UNIFIED-DISABLED-NO-MERGE', async () => {
    reset(); const a = await newAccount('phoneCode');
    await db.collection('accounts').doc(a.accountId).update({ data: { status: 'disabled' } }); check((await entry(await challenge())).code === 'AUTH_FAILED', 'DISABLED_UNIFIED');
    reset(); await newAccount('phoneCode'); check((await wechat()).code === 'INVALID_PARAM' && rows('accounts').length === 1, 'WECHAT_DISABLED_NO_SECOND_ACCOUNT');
    reset(); const d = await newAccount('phoneCode'), proof = await challenge();
    h.beforeNextTransaction(async () => { await db.collection('accounts').doc(d.accountId).update({ data: { status: 'disabled' } }); });
    check((await entry(proof)).code === 'AUTH_FAILED' && !rows('auth_challenges').find(c => c._id === proof.challengeId).used && rows('account_sessions').length === 1, 'LATE_DISABLE_NO_NEW_SESSION');
  });
  await test('N11-TWENTY-CONCURRENT-SAME-CREDENTIAL', async () => {
      reset(); const proof = await challenge();
      const r = await Promise.all(Array.from({ length: 20 }, () => entry(proof)));
      check(r.some(x => x.code === 0) && rows('accounts').length === 1 && rows('account_credentials').length === 1, 'TWENTY_UNIQUE_ACCOUNT:phoneCode');
      check(rows('account_sessions').length === r.filter(x => x.code === 0).length, 'NO_HALF_SESSION'); counts();
      check(r.filter(x => x.code === 0).length === 1 && rows('auth_challenges')[0].used, 'ONE_CHALLENGE_ONE_SUCCESS');
  });
  await test('CLOCK-SYNTHETIC-CALLBACK-RETRY-RESAMPLES-FINAL-TIME', async () => {
    reset(); const original = db.runTransaction, sentinel = Error('SYNTHETIC_RETRY'); let callbacks = 0;
    db.runTransaction = async fn => {
      try { await original(async tx => { callbacks++; await fn(tx); throw sentinel; }); }
      catch (e) { if (e !== sentinel) throw e; }
      setTime(NOW + 17); return original(async tx => { callbacks++; return fn(tx); });
    };
    try { const r = await entry(await challenge()); check(r.code === 0 && r.data.serverNowMs === NOW + 17 && r.data.sessionExpiresAt === NOW + 17 + 7200000 && callbacks === 2, 'FINAL_CALLBACK_CLOCK'); counts(); check(rows('account_sessions').length === 1, 'RETRIED_WRITES_ROLLED_BACK'); }
    finally { db.runTransaction = original; }
  });
  await test('N33-N39-NO-DEFAULT-PASSWORD-UNKNOWN-ACTION', async () => {
    reset(); await newAccount('phoneCode');
    for (const password of ['', '123456', 'default', 'Offline!Password123']) check((await call('passwordLogin', { phoneE164: phone, password })).code === 'SERVICE_UNAVAILABLE', 'PASSWORD_LOGIN_DISABLED');
    check((await call('noSuchR4Action')).code === 'INVALID_PARAM', 'UNKNOWN_ACTION_NOT_FAKE_SUCCESS');
  });
  console.log('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/SMS/SDK/DEVICE/C-review NOT_RUN'); process.exitCode = fail ? 1 : 0;
}
module.exports = { h, auth, pc, onboarding, db, mock, rules, check, setWX, setTime, NOW, WX, CONFIG, consent, NAMES, rows, key, call, snapshot, phone, reset, challenge, wechat, entry, newAccount };
if (require.main === module) run().catch(() => { console.error('R4_ENTRY_RUNNER_FAILURE'); process.exitCode = 1; });
