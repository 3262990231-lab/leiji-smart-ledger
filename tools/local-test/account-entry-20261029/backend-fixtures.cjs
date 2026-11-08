'use strict';

const crypto = require('crypto');
const path = require('path');
const h = require('../jade-v2-1/run-membership-sync');
const auth = require(path.join(h.ROOT, 'cloudfunctions/authAccount'));
const legacyLogin = require(path.join(h.ROOT, 'cloudfunctions/login'));
const credentials = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/credentials'));
const entryAuth = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/entry-auth'));
const onboarding = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/onboarding'));
const passwordState = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/password-state'));
const phoneCode = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/phone-code'));
const session = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/session'));

const { db, mock, rules, check, setWX, setTime, account } = h;
const NOW = Date.parse('2026-11-01T12:00:00+08:00');
const DAY = 86400000;
const WX = { OPENID: 'ae-b02-source', APPID: 'ae-b02-app', ENV: 'ae-b02-env' };
const CONFIG = {
  appId: WX.APPID,
  environmentId: WX.ENV,
  termsVersion: 'ae-terms-20261029',
  privacyVersion: 'ae-privacy-20261029',
  termsText: 'AE 本地测试条款，不是生产正文',
  privacyText: 'AE 本地测试隐私，不是生产正文',
};
const CONSENT = { termsVersion: CONFIG.termsVersion, privacyVersion: CONFIG.privacyVersion };
const ENTRY_REVISION = 'ae-20261029-v1';
const HMAC_KEY = crypto.randomBytes(32).toString('hex');
const COLLECTIONS = [
  'users',
  'accounts',
  'account_credentials',
  'account_sessions',
  'account_device_grants',
  'auth_challenges',
  'auth_throttle',
  'request_keys',
  'tenant_memberships',
  'owner_entitlements',
  'tenant_settings',
];

const key = function (label) {
  return 'ae-b02-' + String(label || 'request') + '-' + crypto.randomBytes(8).toString('hex');
};

const call = function (action, fields) {
  return auth.main({ schemaVersion: 2, action, ...(fields || {}) });
};

const loginCall = function (event) {
  return legacyLogin.main({ schemaVersion: 2, ...(event || {}) });
};

function reset(seed) {
  const initial = Object.fromEntries(COLLECTIONS.map(function (name) { return [name, []]; }));
  mock.reset({ ...initial, ...(seed || {}) });
  setWX(WX);
  setTime(NOW);
  auth._test.setEntryConfig(CONFIG);
  auth._test.setHmacKey(HMAC_KEY);
  auth._test.setSmsSender(null);
}

function snapshot(names) {
  return JSON.stringify((names || COLLECTIONS).map(function (name) { return mock.snapshot(name); }));
}

function challenge(purpose, phone, options) {
  const spec = options || {};
  const challengeId = 'chg_' + crypto.randomBytes(10).toString('hex');
  const code = spec.code || String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const row = {
    _id: challengeId,
    purpose,
    targetHash: rules.hashToken('auth-target:' + phone),
    codeHash: rules.hashToken(challengeId + ':' + code),
    attempts: spec.attempts || 0,
    used: !!spec.used,
    deliveryState: spec.deliveryState || 'sent',
    sourceHash: phoneCode.sourceHashOf(phoneCode.sourceScopeOf({
      transportOpenId: WX.OPENID,
      appId: WX.APPID,
      environmentId: WX.ENV,
    })),
    createdAt: NOW,
    expiresAt: spec.expiresAt === undefined ? NOW + phoneCode.CODE_TTL_MS : spec.expiresAt,
    ...(spec.fields || {}),
  };
  return db.collection('auth_challenges').doc(challengeId).set({ data: row }).then(function () {
    return { phoneE164: phone, challengeId, code, row };
  });
}

const phone = function (suffix) {
  return '+86139' + String(suffix === undefined ? 10000000 : suffix).padStart(8, '0').slice(-8);
};

function profile(identity, contactPhone) {
  const personalProfile = { displayName: '本地测试本人', contactPhone: contactPhone || '' };
  const identityProfile = identity === 'owner'
    ? { tenantDisplayName: '本地测试代理' }
    : { shopName: '本地测试门店', shopAddress: '本地测试地址' };
  return { identity, personalProfile, identityProfile };
}

function password(label) {
  const body = String(label || crypto.randomBytes(8).toString('hex')).replace(/[^A-Za-z0-9]/g, '');
  return ('Ae1!' + body + 'Long').padEnd(12, 'X');
}

function username(label) {
  return 'Ae' + String(label || crypto.randomBytes(6).toString('hex')).replace(/[^A-Za-z0-9]/g, '') + '_u';
}

async function wechatPending(extra) {
  const result = await call('loginOrRegister', {
    method: 'wechat',
    registrationConsent: CONSENT,
    clientRequestId: key('wechat-entry'),
    entryRevision: ENTRY_REVISION,
    ...(extra || {}),
  });
  return result;
}

async function phonePending(extra) {
  const phoneE164 = extra && extra.phoneE164 || phone();
  const proof = await challenge('entry', phoneE164);
  const result = await call('loginOrRegister', {
    method: 'phoneCode',
    phoneE164,
    challengeId: proof.challengeId,
    code: proof.code,
    registrationConsent: CONSENT,
    clientRequestId: key('phone-entry'),
    entryRevision: ENTRY_REVISION,
    ...(extra || {}),
  });
  return { result, proof };
}

async function completePending(pending, options) {
  const spec = options || {};
  const identity = spec.identity || 'user';
  const profileFields = profile(identity, spec.contactPhone);
  return call('completeRegistration', {
    sessionToken: pending.sessionToken,
    username: spec.username === undefined ? username() : spec.username,
    password: spec.password === undefined ? password() : spec.password,
    identity,
    personalProfile: profileFields.personalProfile,
    identityProfile: profileFields.identityProfile,
    registrationConsent: CONSENT,
    expectedOnboardingVersion: spec.expectedOnboardingVersion === undefined ? 1 : spec.expectedOnboardingVersion,
    expectedPersonalVersion: spec.expectedPersonalVersion === undefined ? 1 : spec.expectedPersonalVersion,
    clientRequestId: spec.clientRequestId || key('complete'),
  });
}

async function directUsernameRegistration(options) {
  const spec = options || {};
  const identity = spec.identity || 'user';
  const profileFields = profile(identity, spec.contactPhone);
  return call('registerUsername', {
    username: spec.username === undefined ? username() : spec.username,
    password: spec.password === undefined ? password() : spec.password,
    identity,
    personalProfile: profileFields.personalProfile,
    identityProfile: profileFields.identityProfile,
    registrationConsent: CONSENT,
    clientRequestId: spec.clientRequestId || key('register-username'),
  });
}

function onboardingState(identity, complete) {
  return {
    version: 1,
    selectedIdentity: identity,
    user: {
      profileCompletedAt: complete === false ? null : NOW,
      serviceDraft: { shopName: '旧版测试门店', shopAddress: '', contactPhone: '' },
    },
    owner: {
      profileCompletedAt: complete === false ? null : NOW,
      agentDraft: { tenantDisplayName: '旧版测试代理' },
    },
  };
}

function legacyPhoneCredential(accountId, phoneE164, legacyPassword, extra) {
  const id = passwordState.phoneRecordId(phoneE164);
  return {
    _id: id,
    credentialId: id,
    accountId,
    kind: 'phone',
    phoneE164,
    verifiedAt: NOW,
    status: 'active',
    ...(legacyPassword ? { password: credentials.hashPassword(legacyPassword, { now: NOW }) } : {}),
    ...(extra || {}),
  };
}

function wechatCredential(accountId, extra) {
  const id = passwordState.wechatRecordId(WX.OPENID);
  return {
    _id: id,
    credentialId: id,
    accountId,
    kind: 'wechat',
    wechatOpenId: WX.OPENID,
    appId: WX.APPID,
    environmentId: WX.ENV,
    verifiedAt: NOW,
    status: 'active',
    ...(extra || {}),
  };
}

function canonicalCredential(accountId, currentPassword, extra) {
  const id = passwordState.passwordRecordId(accountId);
  return {
    _id: id,
    credentialId: id,
    accountId,
    kind: 'password',
    password: credentials.hashPassword(currentPassword, { now: NOW }),
    version: 1,
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    ...(extra || {}),
  };
}

function legacyFixture(options) {
  const spec = options || {};
  const identity = spec.identity || 'user';
  const accountId = spec.accountId || 'ae-b02-legacy-' + crypto.randomBytes(6).toString('hex');
  const acc = account(accountId, {
    onboardingRevision: 1,
    onboarding: onboardingState(identity, spec.profileComplete),
    initialIdentity: identity,
    lastIdentity: identity,
    personalProfile: { displayName: '旧版本人', contactPhone: '' },
    personalProfileVersion: 1,
    deviceRevision: 1,
    preferences: { theme: 'light', version: 1 },
    ...(spec.accountExtra || {}),
  });
  const selected = {
    selectedIdentity: identity,
    routeState: identity === 'user' ? 'needsBinding' : 'needsActivation',
    member: null,
    entitlement: null,
  };
  const built = session.buildSessionRecord({
    accountId: acc._id,
    authVersion: acc.authVersion,
    securityVersion: acc.securityVersion,
    transportOpenId: WX.OPENID,
    appId: WX.APPID,
    environmentId: WX.ENV,
    identityScope: session.identityScope(acc, selected),
    contractRevision: onboarding.REVISION,
    fullAuthenticatedAt: NOW,
    now: NOW,
  });
  built.record._id = spec.sessionId || 'ae-b02-legacy-session-' + crypto.randomBytes(6).toString('hex');
  const credential = spec.credential || (spec.phoneE164
    ? legacyPhoneCredential(acc._id, spec.phoneE164, spec.legacyPassword)
    : wechatCredential(acc._id));
  return {
    account: acc,
    credential,
    sessionToken: built.token,
    session: built.record,
    seed: {
      accounts: [acc],
      account_credentials: [credential],
      account_sessions: [built.record],
    },
  };
}

function context(accountRow, identity) {
  const built = rules.buildContextRecord({
    accountId: accountRow._id,
    authVersion: accountRow.authVersion,
    securityVersion: accountRow.securityVersion,
    identity: identity || 'account',
    now: NOW,
  });
  return { token: built.token, record: { _id: 'ctx_' + crypto.randomBytes(10).toString('hex'), ...built.record } };
}

function deviceGrant(accountRow, sourceSessionId, selectedIdentity, extra) {
  const resumeToken = crypto.randomBytes(32).toString('hex');
  const revokeSecret = crypto.randomBytes(32).toString('hex');
  const id = extra && extra._id || 'grant_' + crypto.randomBytes(10).toString('hex');
  return {
    resumeToken,
    revokeSecret,
    row: {
      _id: id,
      grantId: id,
      accountId: accountRow._id,
      tokenHash: require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/device-grant')).digest('resume', resumeToken),
      revokeSecretHash: require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/device-grant')).digest('revoke', revokeSecret),
      transportOpenId: WX.OPENID,
      appId: WX.APPID,
      environmentId: WX.ENV,
      securityVersion: rules.version(accountRow.securityVersion),
      selectedIdentity: selectedIdentity,
      identityScope: session.identityScope(accountRow, {
        selectedIdentity,
        routeState: selectedIdentity === 'user' ? 'needsBinding' : 'needsActivation',
        member: null,
        entitlement: null,
      }),
      selectedMemberId: null,
      membershipVersion: null,
      membershipDocId: null,
      entitlementId: null,
      entitlementVersion: null,
      status: 'active',
      createdAt: NOW,
      activationDeadlineAt: NOW + DAY,
      firstUsedAt: NOW,
      lastUsedAt: NOW,
      revokedAt: null,
      sourceSessionId,
      sessionIds: [sourceSessionId],
    },
  };
}

function smsCapture() {
  const sent = [];
  const sender = async function (phoneE164, code, purpose) { sent.push({ phoneE164, code, purpose }); };
  auth._test.setSmsSender(sender);
  return sent;
}

function rows(name) {
  return mock.snapshot(name);
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

module.exports = {
  h,
  auth,
  legacyLogin,
  db,
  mock,
  rules,
  session,
  credentials,
  entryAuth,
  onboarding,
  passwordState,
  phoneCode,
  check,
  setWX,
  setTime,
  NOW,
  DAY,
  WX,
  CONFIG,
  CONSENT,
  ENTRY_REVISION,
  HMAC_KEY,
  COLLECTIONS,
  key,
  call,
  loginCall,
  reset,
  snapshot,
  challenge,
  phone,
  profile,
  password,
  username,
  wechatPending,
  phonePending,
  completePending,
  directUsernameRegistration,
  legacyPhoneCredential,
  wechatCredential,
  canonicalCredential,
  legacyFixture,
  context,
  deviceGrant,
  smsCapture,
  rows,
  sha256,
};
