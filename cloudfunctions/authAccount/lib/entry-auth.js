'use strict';
const crypto = require('crypto');
const rules = require('./context-v2');
const session = require('./session');
const phoneCode = require('./phone-code');
const device = require('./device-grant');
const onboarding = require('./onboarding');
const legalDocs = require('./legal-docs');
const ENTRY_REVISION = 'ae-20261029-v1';
let testConfig = null;
function config() {
  return testConfig || {
    appId: process.env.R4_ENTRY_APP_ID || legalDocs.appId,
    environmentId: process.env.R4_ENTRY_ENV_ID || legalDocs.environmentId,
    termsVersion: legalDocs.termsVersion,
    termsText: legalDocs.termsText,
    privacyVersion: legalDocs.privacyVersion,
    privacyText: legalDocs.privacyText,
  };
}
const nonempty = s => typeof s === 'string' && !!s.trim();
function trustedSource(wxContext) {
  let wx; try { wx = device.trusted(wxContext, true); } catch (_) { throw rules.error('AUTH_FAILED'); }
  const c = config();
  if (!nonempty(c.appId) || !nonempty(c.environmentId)) throw rules.error('REGISTRATION_UNAVAILABLE');
  if (c.appId !== wx.appId || c.environmentId !== wx.environmentId) throw rules.error('AUTH_FAILED');
  return wx;
}
function requireConsent(consent, c) {
  if (!['termsVersion', 'termsText', 'privacyVersion', 'privacyText'].every(k => nonempty(c[k]))) throw rules.error('REGISTRATION_UNAVAILABLE');
  if (!consent || consent.termsVersion !== c.termsVersion || consent.privacyVersion !== c.privacyVersion) throw rules.error('CONSENT_REQUIRED');
}
function validate(event) {
  if (!rules.validRequestId(event.clientRequestId) || !['phoneCode', 'wechat'].includes(event.method)) throw rules.error('INVALID_PARAM');
  if (event.entryRevision !== undefined && event.entryRevision !== ENTRY_REVISION) throw rules.error('INVALID_PARAM');
  if (event.registrationConsent !== undefined && (!event.registrationConsent || typeof event.registrationConsent !== 'object' || Array.isArray(event.registrationConsent) ||
      Object.keys(event.registrationConsent).length !== 2 || Object.keys(event.registrationConsent).some(k => !['termsVersion', 'privacyVersion'].includes(k)) ||
      !['termsVersion', 'privacyVersion'].every(k => typeof event.registrationConsent[k] === 'string'))) throw rules.error('INVALID_PARAM');
  if (event.method === 'wechat') {
    if (['phoneE164', 'challengeId', 'code'].some(k => event[k] !== undefined)) throw rules.error('INVALID_PARAM');
  } else if (typeof event.phoneE164 !== 'string' || !/^\+86\d{11}$/.test(event.phoneE164) || typeof event.challengeId !== 'string' || !event.challengeId || typeof event.code !== 'string' || !phoneCode.isSixDigitCode(event.code)) throw rules.error('AUTH_FAILED');
}
async function login(db, event, wxContext) {
  validate(event);
  const wx = trustedSource(wxContext), c = { ...config() }, phone = event.method === 'phoneCode';
  const credentialId = (phone ? 'cred_phone_' : 'cred_wechat_') + rules.hashToken(phone ? event.phoneE164 : wx.transportOpenId).slice(0, 32);
  const sourceHash = phoneCode.sourceHashOf(phoneCode.sourceScopeOf(wx));
  const key = rules.requestKey(credentialId, 'loginOrRegister', event.clientRequestId);
  const requestHash = rules.hashToken(rules.stable({ method: event.method, credentialId, sourceHash, challengeId: event.challengeId || null,
    codeDigest: phone ? rules.hashToken(event.code) : null, consent: event.registrationConsent || null,
    entryRevision: event.entryRevision || null }));
  const knownCredential = await rules.readDoc(db, 'account_credentials', credentialId);
  const known = knownCredential && await rules.readDoc(db, 'accounts', knownCredential.accountId);
  if ((!knownCredential || known && session.isRegistrationPending(known)) && event.entryRevision !== ENTRY_REVISION) {
    throw rules.error('UPGRADE_REQUIRED');
  }
  const choices = known ? await onboarding.discover(db, known) : null;
  const result = await db.runTransaction(async tx => {
    const now = Date.now(); // Resampled on every callback/retry (CLOCK).
    const old = await rules.readDoc(tx, 'request_keys', key);
    if (old) return { error: old.requestHash === requestHash ? 'AUTH_RESULT_UNKNOWN' : 'IDEMPOTENCY_CONFLICT' };
    const limited = await device.sourceLimit(tx, wx, now);
    if (limited) return { error: limited.code, retryAfterSeconds: limited.retryAfterSeconds };
    const throttleId = 'entry_' + rules.hashToken('r4-entry-source\0' + sourceHash);
    const throttle = await rules.readDoc(tx, 'auth_throttle', throttleId) || {};
    const recent = (throttle.events || []).filter(at => now - at < 60000);
    if (recent.length >= 10) return { error: 'RATE_LIMITED', retryAfterSeconds: Math.ceil((recent[0] + 60000 - now) / 1000) };
    await tx.collection('auth_throttle').doc(throttleId).set({ data: { events: recent.concat(now) } });
    let challenge;
    if (phone) {
      challenge = await rules.readDoc(tx, 'auth_challenges', event.challengeId);
      if (!challenge || challenge.purpose !== 'entry' || challenge.deliveryState !== 'sent' || challenge.sourceHash !== sourceHash || challenge.targetHash !== rules.hashToken('auth-target:' + event.phoneE164)) return { error: 'AUTH_FAILED' };
      if (challenge.used) return { error: 'CODE_USED' };
      if (!Number.isSafeInteger(challenge.expiresAt) || now >= challenge.expiresAt) return { error: 'CODE_EXPIRED' };
      if (challenge.attempts >= phoneCode.MAX_ATTEMPTS) return { error: 'AUTH_FAILED' };
      if (challenge.codeHash !== rules.hashToken(event.challengeId + ':' + event.code)) {
        await tx.collection('auth_challenges').doc(challenge._id).update({ data: { attempts: (Number(challenge.attempts) || 0) + 1, updatedAt: now } });
        return { error: 'AUTH_FAILED' }; // Logical refusal commits wrong-attempt count.
      }
    }
    const credential = await rules.readDoc(tx, 'account_credentials', credentialId);
    let account = credential && await rules.readDoc(tx, 'accounts', credential.accountId), created = false;
    if (credential) {
      if (credential.deleted || credential.status && credential.status !== 'active' || !account || account.status !== 'active' || account.deleted ||
          credential.kind !== (phone ? 'phone' : 'wechat') || (phone ? credential.phoneE164 !== event.phoneE164 : credential.wechatOpenId !== wx.transportOpenId) ||
          credential.appId && credential.appId !== wx.appId || credential.environmentId && credential.environmentId !== wx.environmentId) return { error: 'AUTH_FAILED' };
    } else {
      try { requireConsent(event.registrationConsent, c); } catch (e) { return { error: e.code }; }
      const accountId = 'acct_' + crypto.randomBytes(16).toString('hex');
      account = { _id: accountId, accountId, status: 'active', authVersion: 1, securityVersion: 1, bindingVersion: 1,
        onboardingRevision: 1, registrationRevision: 1, registrationCompletedAt: null,
        onboarding: onboarding.freshOnboarding(), personalProfile: { displayName: '', contactPhone: '' }, personalProfileVersion: 1,
        createdAt: now, preferences: { theme: 'light', version: 1 }, registrationConsent: { termsVersion: c.termsVersion, privacyVersion: c.privacyVersion, acceptedAt: now } };
      const data = { ...account }; delete data._id;
      await device.uniqueSet(tx, 'accounts', accountId, data);
      // Deterministic credential doc is the cross-process uniqueness barrier.
      await device.uniqueSet(tx, 'account_credentials', credentialId, { credentialId, accountId, kind: phone ? 'phone' : 'wechat', verifiedAt: now,
        appId: wx.appId, environmentId: wx.environmentId, ...(phone ? { phoneE164: event.phoneE164 } : { wechatOpenId: wx.transportOpenId }) });
      created = true;
    }
    if (!created && (!known || known._id !== account._id) && !(onboarding.isR4(account) && onboarding.selectedIdentity(account) === null)) throw rules.error('RETRYABLE');
    const discovered = choices && known && known._id === account._id ? choices : { user: onboarding.baseChoice('user'), owner: onboarding.baseChoice('owner') };
    const view = await onboarding.state(tx, account, discovered);
    const identity = view.selectedIdentity;
    if (identity !== null && !['user', 'owner'].includes(identity)) throw rules.error('AUTH_FAILED');
    const registrationPending = session.isRegistrationPending(account);
    if (registrationPending && event.entryRevision !== ENTRY_REVISION) return { error: 'UPGRADE_REQUIRED' };
    let choice = identity ? { ...discovered[identity], ...await device.recheckChoice(tx, discovered[identity], account._id) } : null;
    choice = choice && onboarding.restrictChoice(account, choice);
    const scope = registrationPending || !choice ? null : require('./context-refresh').normalize(session.identityScope(account, choice));
    if (!choice && !onboarding.isR4(account)) throw rules.error('AUTH_FAILED');
    const built = session.buildSessionRecord({ accountId: account._id, authVersion: account.authVersion, securityVersion: rules.version(account.securityVersion),
      transportOpenId: wx.transportOpenId, appId: wx.appId, environmentId: wx.environmentId, contractRevision: onboarding.REVISION, identityScope: scope, now });
    try { onboarding.assertSession(account, built.record, true); }
    catch (_) { throw rules.error('AUTH_FAILED'); }
    if (identity && !view.identities[identity].profileComplete) built.record.r4ProfileRequired = true;
    await device.uniqueSet(tx, 'account_sessions', 'sess_' + crypto.randomBytes(16).toString('hex'), built.record);
    if (phone) await tx.collection('auth_challenges').doc(challenge._id).update({ data: { used: true, usedAt: now } });
    await device.barrier(tx, account);
    await tx.collection('request_keys').doc(key).set({ data: { action: 'loginOrRegister', accountId: account._id, requestHash, sessionIssued: true, createdAt: now } });
    // No bearer secret, proof or result token is persisted in request_keys.
    const pendingView = registrationPending ? {
      ...view,
      contractRevision: onboarding.REVISION,
      selectedIdentity: null,
      nextIdentity: null,
      nextStep: 'registerAccount',
      routeState: null,
      identityProfile: null,
      registrationRevision: 1,
      registrationCompletedAt: null,
    } : view;
    return { ...pendingView, accountId: account._id, bindingVersion: rules.version(account.bindingVersion), serverNowMs: now, sessionToken: built.token,
      expiresAt: built.record.expiresAt, sessionExpiresAt: built.record.expiresAt, contextExpiresAt: null, tenant: null, tenantDisplayName: null, persistentEnabled: false };
  });
  if (result.error) { const e = rules.error(result.error); e.retryAfterSeconds = result.retryAfterSeconds; throw e; }
  return result;
}
async function bindingSource(db, event, wxContext) {
  const loaded = await onboarding.load(db, event, wxContext);
  return db.runTransaction(async tx => {
    const { account, record } = await onboarding.securitySource(tx, loaded, event.sessionToken);
    return { loaded, accountId: account._id, sourceSessionId: record._id, authVersion: account.authVersion, securityVersion: rules.version(account.securityVersion) };
  });
}
async function recheckBindingSource(tx, scope, token) {
  const current = await onboarding.securitySource(tx, scope.loaded, token);
  if (current.account._id !== scope.accountId || current.record._id !== scope.sourceSessionId || current.account.authVersion !== scope.authVersion ||
      rules.version(current.account.securityVersion) !== scope.securityVersion) throw rules.error('SESSION_CHANGED');
  return current;
}
async function bindPhone(db, event, wxContext) {
  if (!rules.validRequestId(event.clientRequestId) || typeof event.sessionToken !== 'string' || !event.sessionToken ||
      typeof event.phoneE164 !== 'string' || !/^\+86\d{11}$/.test(event.phoneE164) || typeof event.challengeId !== 'string' || !event.challengeId ||
      typeof event.code !== 'string' || !phoneCode.isSixDigitCode(event.code)) throw rules.error('INVALID_PARAM');
  const scope = await bindingSource(db, event, wxContext), credentialId = 'cred_phone_' + rules.hashToken(event.phoneE164).slice(0, 32);
  const key = rules.requestKey(scope.accountId, 'bindPhoneCredential', event.clientRequestId);
  const sourceHash = phoneCode.sourceHashOf(phoneCode.sourceScopeOf(scope.loaded.wx));
  const requestHash = rules.hashToken(rules.stable({ credentialId, challengeId: event.challengeId, codeDigest: rules.hashToken(event.code), sourceHash, sourceSessionId: scope.sourceSessionId }));
  const [phones, sessions, grants] = await Promise.all([
    rules.scan(db, 'account_credentials', { accountId: scope.accountId, kind: 'phone' }),
    rules.scan(db, 'account_sessions', { accountId: scope.accountId }), rules.scan(db, 'account_device_grants', { accountId: scope.accountId })
  ]);
  const result = await db.runTransaction(async tx => {
    const { account, record } = await recheckBindingSource(tx, scope, event.sessionToken), now = Date.now();
    const old = await rules.readDoc(tx, 'request_keys', key);
    if (old) { if (old.requestHash !== requestHash) throw rules.error('IDEMPOTENCY_CONFLICT'); return old.resultData; }
    const ch = await rules.readDoc(tx, 'auth_challenges', event.challengeId);
    if (!ch || ch.purpose !== phoneCode.BIND_PHONE_PURPOSE || ch.deliveryState !== 'sent' || ch.accountId !== account._id || ch.sourceSessionId !== record._id ||
        ch.authVersion !== account.authVersion || ch.securityVersion !== rules.version(account.securityVersion) || ch.sourceHash !== sourceHash || ch.targetHash !== rules.hashToken('auth-target:' + event.phoneE164)) return { error: 'AUTH_FAILED' };
    if (ch.used) return { error: 'CODE_USED' };
    if (!Number.isSafeInteger(ch.expiresAt) || now >= ch.expiresAt) return { error: 'CODE_EXPIRED' };
    if (ch.attempts >= phoneCode.MAX_ATTEMPTS) return { error: 'AUTH_FAILED' };
    if (ch.codeHash !== rules.hashToken(ch._id + ':' + event.code)) {
      await tx.collection('auth_challenges').doc(ch._id).update({ data: { attempts: (Number(ch.attempts) || 0) + 1, updatedAt: now } });
      return { error: 'AUTH_FAILED' };
    }
    const credential = await rules.readDoc(tx, 'account_credentials', credentialId);
    if (credential && (credential.accountId !== account._id || credential.deleted || credential.kind !== 'phone' || credential.phoneE164 !== event.phoneE164 || credential.status && credential.status !== 'active')) return { error: 'PHONE_ALREADY_BOUND' };
    for (const id of new Set([account.phoneCredentialId, ...phones.map(p => p._id)].filter(Boolean))) {
      const current = await rules.readDoc(tx, 'account_credentials', id);
      if (current && !current.deleted && current.accountId === account._id && current.kind === 'phone' && id !== credentialId) return { error: 'PHONE_ALREADY_BOUND' };
    }
    const unchanged = !!credential;
    if (!unchanged) {
      await device.uniqueSet(tx, 'account_credentials', credentialId, { credentialId, accountId: account._id, kind: 'phone', phoneE164: event.phoneE164, verifiedAt: now });
      await tx.collection('accounts').doc(account._id).update({ data: { phoneCredentialId: credentialId, credentialVersion: rules.version(account.credentialVersion) + 1,
        authVersion: rules.version(account.authVersion) + 1, securityVersion: rules.version(account.securityVersion) + 1, updatedAt: now } });
      for (const id of new Set([...(account.grantIds || []), ...grants.map(g => g._id)])) {
        const grant = await rules.readDoc(tx, 'account_device_grants', id);
        if (grant && grant.accountId === account._id) await device.revokeGrant(tx, grant, 'phone_bound');
      }
      for (const initial of sessions) {
        const current = await rules.readDoc(tx, 'account_sessions', initial._id);
        if (current && current.accountId === account._id) await tx.collection('account_sessions').doc(current._id).update({ data: { revokedAt: now } });
      }
    }
    await tx.collection('auth_challenges').doc(ch._id).update({ data: { used: true, usedAt: now } });
    const resultData = { bound: true, requiresReauthentication: !unchanged, ...(unchanged ? { unchanged: true } : {}) };
    await tx.collection('request_keys').doc(key).set({ data: { action: 'bindPhoneCredential', accountId: account._id, requestHash, resultData, createdAt: now } });
    return resultData;
  });
  if (result.error) throw rules.error(result.error);
  return result;
}
module.exports = {
  login,
  trustedSource,
  registrationConfig: () => ({ ...config() }),
  requireConsent,
  bindingSource,
  recheckBindingSource,
  bindPhone,
  setTestConfig: c => { testConfig = c ? { ...c } : null; },
};
