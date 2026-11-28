'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const h = require('./run-membership-sync');
const { ROOT, mock, db, rules, session, check, snapshot, account, key, setWX, setTime } = h;
const auth = require(path.join(ROOT, 'cloudfunctions/authAccount'));
const agent = require(path.join(ROOT, 'cloudfunctions/agentCode'));
const settings = require(path.join(ROOT, 'cloudfunctions/tenantSettings'));
const grantLib = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/device-grant'));
const accountMap = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/account-map'));
const phoneCode = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/phone-code'));
const legacyBridge = require(path.join(ROOT, 'cloudfunctions/authAccount/lib/legacy-bridge'));
const T = Date.parse('2026-10-13T12:00:00+08:00');
const AE_CONFIG = {
  appId: 'v21test:app', environmentId: 'offline-only',
  termsVersion: 'v21-ae-terms', privacyVersion: 'v21-ae-privacy',
  termsText: '本地测试条款', privacyText: '本地测试隐私',
};
const AE_CONSENT = { termsVersion: AE_CONFIG.termsVersion, privacyVersion: AE_CONFIG.privacyVersion };
const AE_REVISION = 'ae-20261108-v1';
auth._test.setEntryConfig(AE_CONFIG);
auth._test.setHmacKey(crypto.randomBytes(32).toString('hex'));
const secrets = new Set();
const issuingActions = new Set();
let sequence = 0;
function remember(value) { if (typeof value === 'string' && value) secrets.add(value); return value; }
const wx = () => ({ OPENID: remember('runtime-' + crypto.randomBytes(24).toString('hex')), APPID: 'v21test:app', ENV: 'offline-only' });
function fresh(extra = {}) {
  setTime(T); const trusted = wx(); setWX(trusted);
  const a = account('v21test:account', { initialIdentity: 'user', ...extra });
  const built = session.buildSessionRecord({ accountId: a._id, authVersion: a.authVersion, securityVersion: a.securityVersion, transportOpenId: trusted.OPENID, appId: trusted.APPID, environmentId: trusted.ENV, now: T });
  remember(built.token);
  mock.reset({ accounts: [a], account_sessions: [{ _id: 'v21test:session', ...built.record }] });
  return { account: a, token: built.token, trusted };
}
async function call(action, fields = {}) {
  const r = await auth.main({ schemaVersion: 2, action, ...fields });
  if (r.data) for (const k of ['deviceToken', 'revokeSecret', 'sessionToken', 'contextToken']) remember(r.data[k]);
  if (r.code === 0 && r.data.sessionToken && ['register', 'wechatRegister', 'registerUsername', 'loginOrRegister', 'passwordLogin', 'wechatLogin', 'resumeDevice', 'switchIdentity'].includes(action)) {
    const stored = mock.snapshot('account_sessions').find((row) => row.kind === 'session' && row.tokenHash === rules.hashToken(r.data.sessionToken));
    check(stored && Number.isSafeInteger(r.data.sessionExpiresAt) && r.data.sessionExpiresAt === stored.expiresAt && r.data.expiresAt === stored.expiresAt, 'R2_SESSION_RESPONSE_COMPATIBILITY');
    check(action === 'loginOrRegister' && ['registerAccount', 'chooseIdentity'].includes(r.data.nextStep)
      ? stored.identityScope === null
      : stored.identityScope && ['user', 'owner'].includes(stored.identityScope.selectedIdentity), 'R2_NEW_SESSION_SCOPE');
    const context = r.data.contextToken && mock.snapshot('account_sessions').find((row) => row.kind === 'context' && row.tokenHash === rules.hashToken(r.data.contextToken));
    check(context ? Number.isSafeInteger(r.data.contextExpiresAt) && r.data.contextExpiresAt === context.expiresAt && context.expiresAt <= stored.expiresAt : r.data.contextExpiresAt === null, 'R2_CONTEXT_RESPONSE_COMPATIBILITY');
    issuingActions.add(action);
  }
  return r;
}
function aeUsername(label) {
  return ('V21' + String(label || crypto.randomBytes(4).toString('hex')).replace(/[^A-Za-z0-9]/g, '') + '_u').slice(0, 24);
}
function aePassword() { return crypto.randomBytes(24).toString('hex'); }
async function entryChallenge(phoneE164, purpose = 'entry') {
  const trusted = h.cloud.getWXContext();
  const challengeId = 'chg_' + crypto.randomBytes(10).toString('hex');
  const code = String(crypto.randomInt(100000, 1000000));
  await db.collection('auth_challenges').doc(challengeId).set({ data: {
    purpose,
    targetHash: rules.hashToken('auth-target:' + phoneE164),
    codeHash: rules.hashToken(challengeId + ':' + code),
    deliveryState: 'sent',
    sourceHash: phoneCode.sourceHashOf(phoneCode.sourceScopeOf({
      transportOpenId: trusted.OPENID,
      appId: trusted.APPID,
      environmentId: trusted.ENV,
    })),
    attempts: 0,
    used: false,
    createdAt: T,
    expiresAt: T + 300000,
  } });
  return { phoneE164, challengeId, code };
}
async function completeNewAccount(sessionToken, identity, label, extra = {}) {
  const selected = await call('selectEntryIdentity', {
    sessionToken,
    identity,
    expectedOnboardingVersion: 1,
    clientRequestId: key('select-' + label),
  });
  if (selected.code !== 0) return selected;
  return call('completeIdentityProfile', {
    sessionToken,
    identity,
    personalProfile: { displayName: '新版本人', contactPhone: '' },
    identityProfile: identity === 'owner'
      ? { tenantDisplayName: '新版代理' }
      : { shopName: '新版门店', shopAddress: '' },
    expectedOnboardingVersion: 2,
    expectedPersonalVersion: 1,
    clientRequestId: key('complete-' + label),
  });
}
async function enable(token, label = 'enable-' + ++sequence) {
  const r = await call('enableDeviceResume', { sessionToken: token, clientRequestId: key(label) }); check(r.code === 0, 'ENABLE_FAILED_' + r.code); return r.data;
}
const resume = (g, extra = {}) => call('resumeDevice', { grantId: g.grantId, deviceToken: g.deviceToken, clientRequestId: key('resume-' + ++sequence), ...extra });
const revoke = (g, extra = {}) => call('logout', { grantId: g.grantId, revokeSecret: g.revokeSecret, clientRequestId: key('logout-' + ++sequence), ...extra });
function sensitiveHits(text) { const scan = accountMap.scanSensitiveValues(text, secrets); return scan.valueHitCount + Number(scan.encodedSecretHit); }
async function main() {
  let pass = 0, fail = 0;
  const captured = [], originalError = console.error, originalLog = console.log;
  console.error = (...args) => { captured.push(args.map((v) => typeof v === 'string' ? v : JSON.stringify(v)).join(' ')); };
  async function test(id, fn) { try { await fn(); pass++; originalLog(id + ' PASS'); } catch (e) { fail++; originalLog(id + ' FAIL ' + (sensitiveHits(e.message) ? 'REDACTED_ASSERTION' : e.message)); } }
  await test('N08-N10-N17-SECRET-DELIVERY', async () => {
    const f = fresh(); const g = await enable(f.token, 'delivery');
    check(/^[a-f0-9]{64}$/.test(g.deviceToken) && /^[a-f0-9]{64}$/.test(g.revokeSecret) && g.deviceToken !== g.revokeSecret, 'INDEPENDENT_SECRETS');
    const row = mock.snapshot('account_device_grants')[0];
    check(row.tokenHash === grantLib.digest('resume', g.deviceToken) && row.revokeSecretHash === grantLib.digest('revoke', g.revokeSecret) && row.tokenHash !== row.revokeSecretHash, 'DOMAIN_HASHES');
    check(row.firstUsedAt === null && row.lastUsedAt === null && row.activationDeadlineAt === T + 86400000, 'TIME_FIELDS');
    check(sensitiveHits(JSON.stringify(mock.snapshot('request_keys'))) === 0, 'SECRET_IN_IDEMPOTENCY');
    check((await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key('delivery') })).code === 'DEVICE_TOKEN_DELIVERY_LOST', 'DELIVERY_REPLAY');
    const next = await enable(f.token); check(next.grantId !== g.grantId && mock.snapshot('account_device_grants').find((r) => r._id === g.grantId).status === 'revoked', 'SOURCE_REPLACEMENT');
    check((await resume(g)).code === 'DEVICE_GRANT_REVOKED', 'OLD_REPLACED_GRANT');
    check((await resume(next, { deviceToken: next.revokeSecret })).code === 'DEVICE_GRANT_REVOKED', 'REVOKE_SECRET_NOT_RESUME');
    check((await revoke(next, { revokeSecret: next.deviceToken })).code === 'DEVICE_REVOKE_FAILED', 'DEVICE_TOKEN_NOT_REVOKE');
  });
  await test('N08-N17-TRUSTED-AND-ACTION-ALLOWLIST', async () => {
    const f = fresh(), g = await enable(f.token);
    for (const missing of ['OPENID', 'APPID', 'ENV']) {
      setWX({ ...f.trusted, [missing]: '' });
      check((await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key(missing) })).code === 'UNAUTHORIZED', 'EMPTY_RUNTIME');
      check((await resume(g)).code === 'UNAUTHORIZED', 'EMPTY_RESUME_RUNTIME');
    }
    setWX(f.trusted);
    for (const [action, legal] of [['enableDeviceResume', { sessionToken: f.token }], ['resumeDevice', { grantId: g.grantId, deviceToken: g.deviceToken }], ['logout', { grantId: g.grantId, revokeSecret: g.revokeSecret }]]) {
      for (const fields of [{ role: 'admin' }, { mystery: true }, action === 'enableDeviceResume' ? { deviceToken: g.deviceToken } : action === 'resumeDevice' ? { revokeSecret: g.revokeSecret } : { deviceToken: g.deviceToken }]) {
        const before = snapshot(); const r = await call(action, { ...legal, clientRequestId: key('allowlist'), ...fields });
        check(r.code === (action === 'logout' ? 'INVALID_ARGUMENT' : 'INVALID_PARAM') && snapshot() === before, 'ACTION_FIELD_REJECTION');
      }
    }
    check((await call('logout', { sessionToken: f.token, grantId: g.grantId, revokeSecret: g.revokeSecret, clientRequestId: key('mutual') })).code === 'INVALID_ARGUMENT', 'LOGOUT_MUTUAL');
    setWX({ ...f.trusted, OPENID: remember('runtime-other-' + crypto.randomBytes(24).toString('hex')) });
    check((await resume(g)).code === 'DEVICE_GRANT_REVOKED', 'CROSS_WX');
    setWX({ ...f.trusted, ENV: 'other-offline' }); check((await resume(g)).code === 'DEVICE_GRANT_REVOKED' && (await revoke(g)).code === 'DEVICE_REVOKE_FAILED', 'CROSS_ENV');
  });
  await test('N08-FULL-AUTH-FRESHNESS-AND-SOURCE-RATE', async () => {
    const f = fresh(), g = await enable(f.token); setTime(T + 300001);
    check((await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key('stale-full-auth') })).code === 'UNAUTHORIZED', 'FULL_AUTH_5M');
    const restored = await resume(g); check(restored.code === 0, 'RESTORE_WITH_OLD_FULL_AUTH');
    check((await call('enableDeviceResume', { sessionToken: restored.data.sessionToken, clientRequestId: key('restored-eligible') })).code === 0, 'RESTORED_SESSION_ENABLE');
    const next = fresh(); setWX({ ...next.trusted, CLIENTIP: 'v21test:trusted-source' });
    const missing = { grantId: 'v21test:absent-grant', deviceToken: remember(crypto.randomBytes(32).toString('hex')), clientRequestId: key('source-limit') };
    for (let i = 0; i < 30; i++) check((await call('resumeDevice', missing)).code === 'DEVICE_GRANT_REVOKED', 'SOURCE_LIMIT_COUNT');
    const denied = await call('resumeDevice', missing); check(denied.code === 'RATE_LIMITED' && denied.retryAfterSeconds === 900, 'SOURCE_IP_LIMIT');
  });
  await test('N12-UNUSED-24H-BOUNDARIES-ACTIVE-25H', async () => {
    for (const offset of [86400000 - 1, 86400000, 86400000 + 1]) {
      const f = fresh(), g = await enable(f.token); setTime(T + offset); const r = await resume(g);
      check(offset < 86400000 ? r.code === 0 : r.code === 'DEVICE_GRANT_REVOKED', 'ACTIVATION_BOUNDARY');
      const row = mock.snapshot('account_device_grants')[0];
      check(offset < 86400000 ? row.firstUsedAt === T + offset : row.firstUsedAt === null && row.revokeReason === 'unused_expired', 'ACTIVATION_COMMIT');
      if (offset >= 86400000) check((await revoke(g)).code === 0, 'UNUSED_EXPIRED_REVOKE_IDEMPOTENT');
    }
    const f = fresh(), g = await enable(f.token); check((await resume(g)).code === 0, 'FIRST_RESUME');
    setTime(T + 25 * 3600000); check((await resume(g)).code === 0 && mock.snapshot('account_device_grants')[0].firstUsedAt === T, 'ACTIVE_25H');
  });
  await test('N10-FAILURE-LOCK-SUCCESS-LIMIT', async () => {
    const f = fresh(), g = await enable(f.token);
    const wrong = remember(crypto.randomBytes(32).toString('hex'));
    for (let i = 0; i < 10; i++) check((await resume(g, { deviceToken: wrong })).code === 'DEVICE_GRANT_REVOKED', 'FAILURE_COUNT');
    check((await resume(g)).code === 'RATE_LIMITED', 'FAILURE_LOCK');
    check((await revoke(g)).code === 0, 'LOCK_NOT_REVOKE');
    const next = fresh(), good = await enable(next.token);
    for (let i = 0; i < 10; i++) check((await resume(good)).code === 0, 'SUCCESS_COUNT');
    check((await resume(good)).code === 'RATE_LIMITED', 'SUCCESS_RATE');
    setTime(T + 60000); check((await resume(good)).code === 0, 'SUCCESS_WINDOW');
  });
  await test('N11-LOGOUT-CROSS-ACCOUNT-EXACT-GRANT', async () => {
    const f = fresh(), g = await enable(f.token); const r = await resume(g);
    const switched = await call('switchIdentity', { sessionToken: r.data.sessionToken, identity: 'user', clientRequestId: key('base') });
    check(switched.code === 0 && switched.data.identity === 'account', 'BASE_CONTEXT');
    const other = account('v21test:other-account'); await db.collection('accounts').doc(other._id).set({ data: other });
    const otherTrusted = { ...f.trusted, OPENID: remember('runtime-other-account-' + crypto.randomBytes(24).toString('hex')) };
    const b = session.buildSessionRecord({ accountId: other._id, authVersion: 1, transportOpenId: otherTrusted.OPENID, now: T }); remember(b.token);
    await db.collection('account_sessions').doc('v21test:other-session').set({ data: b.record });
    setWX(otherTrusted); const otherGrant = await enable(b.token);
    setWX({ ...f.trusted, OPENID: remember('runtime-next-account-' + crypto.randomBytes(24).toString('hex')) });
    check((await revoke(g)).code === 0 && (await revoke(g)).code === 0, 'REVOKE_EXACT_IDEMPOTENT');
    check((await call('getContext', { contextToken: switched.data.contextToken })).code === 'CONTEXT_EXPIRED', 'BASE_REVOKED_NOW');
    setWX(otherTrusted); const otherResumed = await resume(otherGrant);
    setWX(f.trusted); check(otherResumed.code === 0 && (await resume(g)).code === 'DEVICE_GRANT_REVOKED', 'OTHER_ACCOUNT_ISOLATION');
    for (const fields of [{ grantId: 'missing' }, { revokeSecret: remember(crypto.randomBytes(32).toString('hex')) }]) check((await revoke(g, fields)).code === 'DEVICE_REVOKE_FAILED', 'UNIFORM_REVOKE_ERROR');
  });
  await test('N12-CAPACITY-SAME-WX-DISTINCT-SOURCE', async () => {
    const f = fresh(), first = await enable(f.token);
    const b = session.buildSessionRecord({ accountId: f.account._id, authVersion: 1, transportOpenId: f.trusted.OPENID, now: T }); remember(b.token);
    await db.collection('account_sessions').doc('v21test:device-b').set({ data: b.record });
    const second = await enable(b.token);
    check((await resume(first)).code === 0 && (await resume(second)).code === 0, 'SAME_WX_NOT_DEVICE_ID');
    const replacement = await enable(f.token);
    check((await resume(first)).code === 'DEVICE_GRANT_REVOKED' && (await resume(second)).code === 0 && (await resume(replacement)).code === 0, 'REPLACE_ONLY_SOURCE');
    const rows = mock.snapshot('account_device_grants'); check(rows.length === 3 && rows.filter((r) => r.status === 'active').length === 2, 'CAPACITY_COUNTS');
    originalLog('N12 capacity grantRows=3 active=2 sourceReplacementRevoked=1 activeHardCap=none');
  });
  await test('N08-N10-N12-ROLLBACK-COLLISION-COMMIT-ORDER', async () => {
    const f = fresh(); const before = snapshot(); h.failNext('accounts');
    check((await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key('failure') })).code === 'RETRYABLE' && snapshot() === before, 'ENABLE_ROLLBACK');
    const g = await enable(f.token); const prior = snapshot();
    const originalRandom = crypto.randomBytes;
    crypto.randomBytes = (n) => n === 16 ? Buffer.from(g.grantId.slice('grant_'.length), 'hex') : originalRandom(n);
    try { check((await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key('collision') })).code === 'RETRYABLE' && snapshot() === prior, 'COLLISION_OVERWRITE'); } finally { crypto.randomBytes = originalRandom; }
    h.failNext('accounts'); const row = JSON.stringify(mock.snapshot('account_device_grants')[0]);
    check((await resume(g)).code === 'RETRYABLE' && row === JSON.stringify(mock.snapshot('account_device_grants')[0]), 'FIRST_ACTIVATION_ROLLBACK');
    h.beforeNextTransaction(() => db.collection('account_sessions').doc('v21test:session').update({ data: { revokedAt: T } }));
    check((await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key('revoked-first') })).code === 'UNAUTHORIZED', 'SIGNING_AFTER_REVOKE');
    await Promise.all([resume(g), revoke(g)]);
    check((await resume(g)).code === 'DEVICE_GRANT_REVOKED' && mock.snapshot('account_sessions').filter((r) => r.grantId === g.grantId).every((r) => !!r.revokedAt), 'REVOKE_COMMIT_LAST_NO_ACCESS');
  });
  await test('N09-N13-N14-REGISTRATION-ROUTE-BASE-PROFILE', async () => {
    setTime(T); mock.reset({}); const trusted = wx(); setWX(trusted);
    const unknown = await call('wechatLogin'); check(unknown.code === 'SERVICE_UNAVAILABLE', 'WECHAT_LOGIN_DISABLED');
    const ownerPhone = remember('+861' + crypto.randomBytes(8).toString('hex').replace(/[a-f]/g, '2').slice(0, 10));
    const ownerProof = await entryChallenge(ownerPhone);
    const entered = await call('loginOrRegister', {
      method: 'phoneCode', ...ownerProof, registrationConsent: AE_CONSENT,
      clientRequestId: key('phone-owner-entry'), entryRevision: AE_REVISION,
    });
    check(entered.code === 0 && entered.data.nextStep === 'chooseIdentity' && !entered.data.contextToken &&
      mock.snapshot('account_device_grants').length === 0, 'OWNER_PENDING');
    const completed = await completeNewAccount(entered.data.sessionToken, 'owner', 'owner');
    const owner = { ...entered.data, ...completed.data, sessionToken: entered.data.sessionToken };
    check(completed.code === 0 && owner.nextStep === 'activateOwner' && owner.bindingVersion === 1 &&
      mock.snapshot('accounts')[0].onboarding.selectedIdentity === 'owner', 'OWNER_ROUTE:' + JSON.stringify({
        enteredCode: entered.code,
        enteredStep: entered.data && entered.data.nextStep,
        enteredBinding: entered.data && entered.data.bindingVersion,
        completedCode: completed.code,
        completedStep: completed.data && completed.data.nextStep,
        completedIdentity: completed.data && completed.data.selectedIdentity,
        completedMessage: completed.message,
      }));
    const knownPhone = await call('loginOrRegister', { method: 'phoneCode', ...await entryChallenge(ownerPhone), registrationConsent: AE_CONSENT, clientRequestId: key('phone-known'), entryRevision: AE_REVISION });
    check(knownPhone.code === 0 && knownPhone.data.nextIdentity === 'owner' && knownPhone.data.routeState === 'needsActivation', 'R2_PHONE_LOGIN_SCOPE');
    check(mock.snapshot('tenant_memberships').length === 0 && mock.snapshot('owner_entitlements').length === 0, 'AUTO_PRIVILEGE');
    check((await call('wechatRegister', { initialIdentity: 'owner', clientRequestId: key('wechat-owner-disabled') })).code === 'SERVICE_UNAVAILABLE', 'WECHAT_REGISTER_DISABLED');
    const sw = await call('switchIdentity', { sessionToken: owner.sessionToken, identity: 'owner', clientRequestId: key('owner-switch') });
    const base = await call('getContext', { contextToken: sw.data.contextToken }); check(base.code === 0 && base.data.identity === 'account' && base.data.role === null && base.data.capabilities.length === 0 && base.data.bindingVersion === 1 && base.data.tenantDisplayName === null, 'OWNER_BASE');
    const basePersonalVersion = mock.snapshot('accounts')[0].personalProfileVersion;
    const personal = { contextToken: sw.data.contextToken, displayName: '本人姓名', expectedVersion: basePersonalVersion, clientRequestId: key('personal') };
    check((await call('updatePersonalProfile', personal)).code === 0 && (await call('updatePersonalProfile', personal)).code === 0, 'PERSONAL_CAS_IDEM');
    check((await call('updatePersonalProfile', { ...personal, displayName: '不同' })).code === 'IDEMPOTENCY_CONFLICT', 'PERSONAL_CONFLICT');
    const profile = await call('getProfile', { contextToken: sw.data.contextToken }); check(profile.code === 0 && profile.data.personalProfileVersion === basePersonalVersion + 1 && profile.data.bindingVersion === 1 && profile.data.serviceProfile === null, 'PERSONAL_ONLY');
    check((await call('updateServiceProfile', { contextToken: sw.data.contextToken, shopName: '店', shopAddress: '', contactPhone: '', expectedVersion: 1, clientRequestId: key('owner-service') })).code === 'FORBIDDEN', 'OWNER_NOT_CUSTOMER');
    check((await settings.main({ schemaVersion: 2, action: 'get', contextToken: sw.data.contextToken })).code === 'FORBIDDEN', 'NO_BUSINESS_BASE');
    const info = await settings.main({ schemaVersion: 2, action: 'publicInfo' }); check(info.code === 0 && Object.keys(info.data).sort().join() === 'contactEmail,contactPhone,contractRevision' && info.data.contactEmail === 'zzj5635@163.com' && info.data.contactPhone === null, 'PUBLIC_MINIMUM');
    check((await settings.main({ schemaVersion: 2, action: 'publicInfo', contextToken: sw.data.contextToken })).code === 'INVALID_PARAM', 'PUBLIC_NO_IDENTITY');
  });
  await test('N06-N07-FOUR-ROUTES-REGISTRATION-CONCURRENCY', async () => {
    for (const identity of ['user', 'owner']) {
      setTime(T); mock.reset({}); setWX(wx());
      const phone = remember('+861' + crypto.randomBytes(8).toString('hex').replace(/[a-f]/g, '2').slice(0, 10));
      const proofA = await entryChallenge(phone), proofB = await entryChallenge(phone);
      const pair = await Promise.all([
        call('loginOrRegister', { method: 'phoneCode', ...proofA, registrationConsent: AE_CONSENT, clientRequestId: key('parallel-a'), entryRevision: AE_REVISION }),
        call('loginOrRegister', { method: 'phoneCode', ...proofB, registrationConsent: AE_CONSENT, clientRequestId: key('parallel-b'), entryRevision: AE_REVISION }),
      ]);
      check(pair.every((r) => r.code === 0 && r.data.nextStep === 'chooseIdentity') &&
        pair[0].data.accountId === pair[1].data.accountId && mock.snapshot('accounts').length === 1 &&
        mock.snapshot('account_credentials').length === 1, 'PHONE_PENDING_UNIQUE');
      const completions = await Promise.all(pair.map((entry, index) => completeNewAccount(entry.data.sessionToken, identity, 'parallel-' + index)));
      const winner = completions.findIndex((r) => r.code === 0);
      check(completions.filter((r) => r.code === 0).length === 1 && mock.snapshot('accounts').length === 1 &&
        mock.snapshot('account_credentials').filter((r) => ['username', 'password'].includes(r.kind)).length === 0, 'PHONE_COMPLETE_ONCE');
      check(completions[winner].data.nextStep === (identity === 'user' ? 'bindAgent' : 'activateOwner') &&
        mock.snapshot('accounts')[0].onboarding.selectedIdentity === identity, 'WECHAT_INITIAL_ROUTE');
      setTime(T); mock.reset({}); setWX(wx());
      const proof = await entryChallenge(phone);
      const mobileEntry = await call('loginOrRegister', {
        method: 'phoneCode', phoneE164: phone, challengeId: proof.challengeId, code: proof.code,
        registrationConsent: AE_CONSENT, clientRequestId: key('phone-entry'), entryRevision: AE_REVISION,
      });
      check(mobileEntry.code === 0 && mobileEntry.data.nextStep === 'chooseIdentity' && mock.snapshot('accounts').length === 1, 'PHONE_PENDING');
      const mobileComplete = await completeNewAccount(mobileEntry.data.sessionToken, identity, 'phone-' + identity);
      check(mobileComplete.code === 0 && mobileComplete.data.nextStep === (identity === 'user' ? 'bindAgent' : 'activateOwner') &&
        mock.snapshot('tenant_memberships').length === 0 && mock.snapshot('owner_entitlements').length === 0, 'PHONE_INITIAL_ROUTE');
      const login = await call('loginOrRegister', { method: 'phoneCode', ...await entryChallenge(phone), registrationConsent: AE_CONSENT, clientRequestId: key('phone-login'), entryRevision: AE_REVISION });
      check(login.code === 0 && login.data.accountId === mobileEntry.data.accountId, 'PHONE_LOGIN');
      check((await call('passwordLogin', { phoneE164: phone, password: 'disabled' })).code === 'SERVICE_UNAVAILABLE', 'PASSWORD_DISABLED');
      check((await call('recoverPassword', { phoneE164: phone, newPassword: 'disabled', challengeId: 'x', code: '123456', clientRequestId: key('recover') })).code === 'SERVICE_UNAVAILABLE', 'RECOVER_DISABLED');
    }
    setTime(T); mock.reset({}); setWX(wx());
    const direct = await call('registerUsername', {
      username: aeUsername('direct'),
      password: aePassword(),
      identity: 'user',
      personalProfile: { displayName: '直注册本人', contactPhone: '' },
      identityProfile: { shopName: '直注册门店', shopAddress: '' },
      registrationConsent: AE_CONSENT,
      clientRequestId: key('direct-register'),
    });
    check(direct.code === 'SERVICE_UNAVAILABLE', 'DIRECT_REGISTER_DISABLED');
    const f = fresh(); setWX({ ...f.trusted, OPENID: '' }); const before = snapshot();
    check((await call('loginOrRegister', { method: 'wechat', registrationConsent: AE_CONSENT, clientRequestId: key('declined'), entryRevision: AE_REVISION })).code === 'INVALID_PARAM' && snapshot() === before, 'WECHAT_DECLINED_CREATES_ZERO');
    check((await call('wechatRegister', { clientRequestId: key('missing-choice') })).code === 'SERVICE_UNAVAILABLE', 'WECHAT_REGISTER_DISABLED');
    auth._test.setSmsSender(null);
    check((await call('sendCode', { phoneE164: remember('+861' + crypto.randomBytes(8).toString('hex').replace(/[a-f]/g, '2').slice(0, 10)), purpose: 'register', clientRequestId: key('no-provider') })).code === 'SERVICE_UNAVAILABLE', 'NO_REAL_SMS');
  });
  await test('N09-SHORT-TOKEN-EXPIRY-AND-RECOVERY', async () => {
    const f = fresh(), g = await enable(f.token);
    const short = await resume(g); check(short.code === 0 && short.data.expiresAt === T + 7200000, 'SHORT_TTL');
    const sw = await call('switchIdentity', { sessionToken: short.data.sessionToken, identity: 'user', clientRequestId: key('ttl-context') });
    setTime(T + 600000); check((await call('getContext', { contextToken: sw.data.contextToken })).code === 'CONTEXT_EXPIRED', 'CONTEXT_10M');
    setTime(T + 7200000); check((await call('getProfile', { sessionToken: sw.data.sessionToken })).code === 'UNAUTHORIZED', 'SESSION_2H');
    setTime(T + 43200000); check((await call('getProfile', { sessionToken: sw.data.sessionToken })).code === 'UNAUTHORIZED' && (await resume(g)).code === 0, 'SESSION_12H_NEW_RESUME');
  });
  await test('N45-N50-ALL-ROLES-PERSONAL-CAS-DISPLAY', async () => {
    for (const role of ['user', 'staff', 'sales', 'finance', 'owner']) {
      const f = fresh({ lastIdentity: role === 'owner' ? 'owner' : 'user' });
      const tenantId = 'v21test:tenant:isolated', memberId = 'v21test:profile-member';
      if (role === 'owner') await db.collection('owner_entitlements').doc('v21test:profile-owner').set({ data: { accountId: f.account._id, tenantId, state: 'active', version: 1 } });
      else {
        await db.collection('tenant_memberships').doc(memberId).set({ data: { memberId, accountId: f.account._id, tenantId, role, isActive: true, version: 1 } });
        await db.collection('users').doc(legacyBridge.bridgeId(f.account._id)).set({ data: {
          legacyBridge: true, bridgeVersion: 1, accountId: f.account._id, activeIdentity: 'user',
          tenant_id: tenantId, role, active: true, is_active: true, deleted: false,
          nick_name: '服务资料', phone: '', shop_address: '', profile_status: 'active',
          profile_version: 1, version: 1, created_at: T, updated_at: T, source: 'v21test',
        } });
      }
      await db.collection('tenant_settings').doc(tenantId).set({ data: { tenantDisplayName: '测试代理', version: 1 } });
      const sw = await call('switchIdentity', { sessionToken: f.token, identity: role === 'owner' ? 'owner' : 'user', clientRequestId: key('profile-switch') });
      const untouched = snapshot(['users', 'account_credentials', 'tenant_settings']);
      const fields = { contextToken: sw.data.contextToken, displayName: '本人-' + role, expectedVersion: 1, clientRequestId: key('role-personal') };
      check((await call('updatePersonalProfile', fields)).code === 0, 'ROLE_PERSONAL_SAVE');
      const p = await call('getProfile', { contextToken: sw.data.contextToken }); check(p.data.personalProfile.displayName === '本人-' + role && p.data.tenantDisplayName === '测试代理' && p.data.personalProfileVersion === 2 && untouched === snapshot(['users', 'account_credentials', 'tenant_settings']), 'PERSONAL_READBACK_ISOLATION');
      check((await call('updatePersonalProfile', { ...fields, clientRequestId: key('stale') })).code === 'VERSION_CONFLICT', 'PERSONAL_STALE');
      if (role === 'user') check((await call('getProfile', { sessionToken: sw.data.sessionToken })).data.serviceProfile.shopName === '服务资料', 'SESSION_PROFILE');
    }
    check(rules.tenantDisplayName({}, 'unknown-tenant') === null && rules.tenantDisplayName({ tenantDisplayName: '测试代理' }, 'leicheng') === '测试代理', 'NO_ID_FALLBACK');
  });
  await test('N15-N16-BINDING-ATOMIC-AND-PROFILES', async () => {
    const f = fresh(), sw = await call('switchIdentity', { sessionToken: f.token, identity: 'user', clientRequestId: key('bind-base') });
    await db.collection('tenant_settings').doc('v21test:tenant:isolated').set({ data: { tenantDisplayName: '隔离代理', version: 1 } });
    await db.collection('agent_codes').doc('v21test:code').set({ data: { tenant_id: 'v21test:tenant:isolated', code: 'TEST01', active: true } });
    await db.collection('tenant_subscriptions').doc('v21test:tenant:isolated').set({ data: { tenantId: 'v21test:tenant:isolated', planCode: 'free', planName: '免费版', memberLimit: 10, activeMemberCount: 0, usageVersion: 1, status: 'active', periodStartAt: null, periodEndAt: null, version: 1 } });
    const e = { schemaVersion: 2, action: 'bindV2', contextToken: sw.data.contextToken, publicCode: 'TEST01', referralToken: null, expectedBindingVersion: 1, clientRequestId: key('bind') };
    const before = snapshot(); h.failNext('request_keys'); check((await agent.main(e)).code === 'RETRYABLE' && before === snapshot(), 'BIND_ROLLBACK');
    const bound = await agent.main(e); check(bound.code === 0 && bound.data.bindingVersion === 2 && mock.snapshot('users').length === 1 && mock.snapshot('tenant_memberships').length === 1, 'ATOMIC_BIND');
    const boundBridge = mock.snapshot('users')[0];
    check(boundBridge._id === legacyBridge.bridgeId(f.account._id) && boundBridge.legacyBridge === true &&
      boundBridge.activeIdentity === 'user' && boundBridge.role === 'user' &&
      boundBridge.tenant_id === 'v21test:tenant:isolated' && boundBridge.is_active === true, 'BIND_BRIDGE_PROJECTION');
    check((await agent.main(e)).code === 0, 'BIND_REPLAY');
    const route = await call('switchIdentity', { sessionToken: sw.data.sessionToken, identity: 'user', clientRequestId: key('bound-switch') });
    check(route.code === 0 && route.data.routeState === 'ready' && route.data.tenantDisplayName === '隔离代理', 'BOUND_ROUTE');
    const fields = { contextToken: route.data.contextToken, shopName: '门店', shopAddress: '地址', contactPhone: '', expectedVersion: 1, clientRequestId: key('service') };
    check((await call('updateServiceProfile', fields)).code === 0, 'SERVICE_WRITE');
    const p = await call('getProfile', { contextToken: route.data.contextToken }); check(p.code === 0 && p.data.personalProfileVersion === 1 && p.data.serviceProfileVersion === 2 && p.data.bindingVersion === 2 && mock.snapshot('account_credentials').length === 0, 'PROFILE_SEPARATION');
  });
  await test('N08-N45-N50-SECURITY-VERSION-ALL-COPIES', async () => {
    const f = fresh(), g = await enable(f.token), r = await resume(g);
    const sw = await call('switchIdentity', { sessionToken: r.data.sessionToken, identity: 'user', clientRequestId: key('security') });
    await db.collection('accounts').doc(f.account._id).update({ data: { securityVersion: 2 } });
    check((await resume(g)).code === 'DEVICE_GRANT_REVOKED' && (await call('getContext', { contextToken: sw.data.contextToken })).code === 'CONTEXT_EXPIRED' && (await call('getProfile', { sessionToken: sw.data.sessionToken })).code === 'UNAUTHORIZED', 'SECURITY_ALL_TOKENS');
    const ownership = JSON.parse(fs.readFileSync(path.join(ROOT, 'tasks/jade-v2-1/file-ownership.json'), 'utf8'));
    const files = ownership.packages.B01.files.filter((p) => p.endsWith('/lib/context-v2.js'));
    check(files.length === 14 && new Set(files.map((p) => rules.hashToken(fs.readFileSync(path.join(ROOT, p), 'utf8')))).size === 1, 'COPY_DRIFT');
    const bridgeFiles = [
      'cloudfunctions/authAccount/lib/legacy-bridge.js',
      'cloudfunctions/activationService/lib/legacy-bridge.js',
      'cloudfunctions/agentCode/lib/legacy-bridge.js',
    ];
    check(new Set(bridgeFiles.map((p) => rules.hashToken(fs.readFileSync(path.join(ROOT, p), 'utf8')))).size === 1, 'BRIDGE_COPY_DRIFT');
  });
  await test('S10-SENSITIVE-VALUE-SCAN', async () => {
    check(sensitiveHits(JSON.stringify(captured)) === 0, 'SECRET_LOGGED');
    const persistent = ['tools/local-test/jade-v2-1/fixtures/accounts.json', 'tools/local-test/jade-v2-1/fixtures/members.json', 'tools/jade-v2-1/fixtures/base.json'];
    const evidenceRoot = path.join(ROOT, 'output/jade-v2-1/B01');
    if (fs.existsSync(evidenceRoot)) for (const name of fs.readdirSync(evidenceRoot)) if (/\.(json|md|log)$/.test(name)) persistent.push('output/jade-v2-1/B01/' + name);
    check(persistent.every((p) => sensitiveHits(fs.readFileSync(path.join(ROOT, p), 'utf8')) === 0), 'SECRET_FIXTURE');
    const probe = crypto.randomBytes(32).toString('hex'); remember(probe);
    check(sensitiveHits(JSON.stringify({ intentionalInMemoryLeak: probe })) >= 1, 'SCANNER_NO_DETECTION');
    originalLog('S10 values=' + secrets.size + ' persistentLeaks=0 deliberateInMemoryLeakDetected=1 screenshots=N/A');
  });
  await test('R3-B02-COMPAT-CONSTANTS', async () => {
    const constants = auth._test.constants;
    const smsConfig = auth._test.smsConfig();
    check(constants.purposes.includes('login'), 'LOGIN_PURPOSE_MISSING');
    check(constants.codeTtlMs === 300000 && constants.codeMaxAttempts === 5, 'CODE_TTL_OR_ATTEMPTS_DRIFT');
    check(constants.sendIntervalMs === 60000 && constants.sendDailyMax === 10, 'SEND_LIMIT_DRIFT');
    check(smsConfig.configured === false && smsConfig.realSendImplemented === true, 'UNEXPECTED_REAL_SMS_CONFIG');
    originalLog('R3_B02_COMPAT ' + JSON.stringify({ purposes: constants.purposes, ttlMs: constants.codeTtlMs, maxAttempts: constants.codeMaxAttempts, intervalMs: constants.sendIntervalMs, dailyMax: constants.sendDailyMax, smsConfigured: smsConfig.configured, realSendImplemented: smsConfig.realSendImplemented }));
  });
  await test('R2-SIX-ISSUING-ACTIONS-DEADLINE-MATRIX', async () => {
    check(['loginOrRegister', 'resumeDevice', 'switchIdentity'].every((action) => issuingActions.has(action)),
      'MISSING_ISSUANCE_RESPONSE_EVIDENCE:' + JSON.stringify([...issuingActions].sort()));
    originalLog('R2_RESPONSE_ACTIONS ' + JSON.stringify({ actions: [...issuingActions].sort(), sessionExpiresAt: 'safe integer equals stored session expiry', contextExpiresAt: 'stored context expiry or null', legacyExpiresAt: 'unchanged numeric session expiry', identityScope: 'present on all new sessions' }));
  });
  console.error = originalError;
  originalLog('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; cloud/SMS/index/device/C-review NOT VERIFIED'); process.exitCode = fail ? 1 : 0;
}
main().catch(() => { console.error('RUNNER_FAILURE'); process.exitCode = 1; });
