'use strict';

const crypto = require('crypto');
const rules = require('./context-v2');
const session = require('./session');
const onboarding = require('./onboarding');
const device = require('./device-grant');
const credentials = require('./credentials');
const entryAuth = require('./entry-auth');
const passwordState = require('./password-state');
const requestProof = require('./request-proof');

const CONTRACT_REVISION = 'ae-20261108-v1';
const REQUEST_TTL_MS = 48 * 60 * 60 * 1000;
const SOURCE_WINDOW_MS = 60 * 1000;
const SOURCE_LIMIT = 10;

function exactObject(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== fields.length || fields.some(key => !Object.prototype.hasOwnProperty.call(value, key)) ||
      Object.keys(value).some(key => !fields.includes(key))) throw rules.error('INVALID_PARAM');
}

function text(value, max, required) {
  if (typeof value !== 'string') throw rules.error('INVALID_PARAM');
  const normalized = value.trim();
  if (required && !normalized || Array.from(normalized).length > max) throw rules.error('INVALID_PARAM');
  return normalized;
}

function validateProfiles(identity, personalProfile, identityProfile) {
  if (!['user', 'owner'].includes(identity)) throw rules.error('INVALID_PARAM');
  exactObject(personalProfile, ['displayName', 'contactPhone']);
  const personal = {
    displayName: text(personalProfile.displayName, 50, true),
    contactPhone: text(personalProfile.contactPhone, 11, false),
  };
  if (personal.contactPhone && !/^\d{11}$/.test(personal.contactPhone)) throw rules.error('INVALID_PARAM');
  if (identity === 'user') {
    exactObject(identityProfile, ['shopName', 'shopAddress']);
    return {
      personal,
      draft: {
        shopName: text(identityProfile.shopName, 30, true),
        shopAddress: text(identityProfile.shopAddress, 60, false),
        contactPhone: personal.contactPhone,
      },
    };
  }
  exactObject(identityProfile, ['tenantDisplayName']);
  return {
    personal,
    draft: { tenantDisplayName: text(identityProfile.tenantDisplayName, 50, true) },
  };
}

function validateConsent(value) {
  const config = entryAuth.registrationConfig();
  try {
    entryAuth.requireConsent(value, config);
  } catch (error) {
    throw error;
  }
  return { termsVersion: value.termsVersion, privacyVersion: value.privacyVersion };
}

function identityHash(kind, value) {
  return crypto.createHash('sha256').update(kind + '\0' + String(value || ''), 'utf8').digest('hex');
}

function sourceGuardId(wx) {
  return 'cred_registration_source_' +
    identityHash('registration-source:v1', [wx.transportOpenId, wx.appId, wx.environmentId].join('\0')).slice(0, 32);
}

function contactGuardId(contactPhone) {
  return 'cred_registration_contact_' + identityHash('registration-contact:v1', contactPhone).slice(0, 32);
}

function activeGuard(row) {
  return !!row && row.deleted !== true && (!row.status || row.status === 'active');
}

async function bindRegistrationGuard(tx, id, accountId, kind, fingerprintField, fingerprint, code, now) {
  const old = await rules.readDoc(tx, 'account_credentials', id);
  if (activeGuard(old) && old.accountId !== accountId) throw rules.error(code);
  const data = {
    credentialId: id,
    accountId,
    kind,
    [fingerprintField]: fingerprint,
    status: 'active',
    deleted: false,
    deletedAt: null,
    revokedAt: null,
    revokeReason: null,
    updatedAt: now,
  };
  if (!old || !old.createdAt) data.createdAt = now;
  await tx.collection('account_credentials').doc(id).set({ data });
}

async function bindRegistrationGuards(tx, accountId, wx, contactPhone, now) {
  const sourceFingerprint = identityHash('registration-source:v1', [wx.transportOpenId, wx.appId, wx.environmentId].join('\0'));
  await bindRegistrationGuard(tx, sourceGuardId(wx), accountId, 'registration_source',
    'sourceHash', sourceFingerprint, 'SOURCE_ACCOUNT_EXISTS', now);
  if (contactPhone) {
    await bindRegistrationGuard(tx, contactGuardId(contactPhone), accountId, 'registration_contact',
      'contactPhoneHash', identityHash('registration-contact:v1', contactPhone), 'CONTACT_PHONE_TAKEN', now);
  }
}

function options(wxContext, availability) {
  const config = entryAuth.registrationConfig();
  const wx = device.trusted(wxContext, true);
  const sourceConfigured = typeof config.appId === 'string' && !!config.appId.trim() &&
    typeof config.environmentId === 'string' && !!config.environmentId.trim();
  if (sourceConfigured && (config.appId !== wx.appId || config.environmentId !== wx.environmentId)) {
    throw rules.error('AUTH_FAILED');
  }
  const termsAvailable = ['termsVersion', 'termsText', 'privacyVersion', 'privacyText'].every(function (key) {
    return typeof config[key] === 'string' && !!config[key].trim();
  });
  const entryAvailable = sourceConfigured && termsAvailable;
  const reason = !sourceConfigured ? 'CONFIG_MISSING' : !termsAvailable ? 'TERMS_UNAVAILABLE' : null;
  const smsConfigured = !!(availability && availability.phoneCode === true);
  const quickPhoneConfigured = !!(availability && availability.wechatPhone === true);
  return {
    contractRevision: CONTRACT_REVISION,
    username: {
      min: 2,
      max: 24,
      pattern: passwordState.USERNAME_PATTERN.source,
      caseSensitive: false,
    },
    password: { min: credentials.constants.PASSWORD_MIN, max: credentials.constants.PASSWORD_MAX },
    terms: {
      available: termsAvailable,
      termsVersion: termsAvailable ? config.termsVersion : null,
      termsText: termsAvailable ? config.termsText : null,
      privacyVersion: termsAvailable ? config.privacyVersion : null,
      privacyText: termsAvailable ? config.privacyText : null,
    },
    methods: {
      wechatPhone: {
        available: entryAvailable && quickPhoneConfigured,
        reason: entryAvailable && !quickPhoneConfigured ? 'PROVIDER_UNAVAILABLE' : reason,
      },
      phoneCode: { available: entryAvailable && smsConfigured, reason: entryAvailable && !smsConfigured ? 'PROVIDER_UNAVAILABLE' : reason },
      wechat: { available: false, reason: 'PHONE_ONLY' },
      username: { available: false, reason: 'PHONE_ONLY' },
    },
  };
}

function sourceRateId(sourceHash) {
  return 'ae_reg_source_' + requestProof.digest('rate-id', sourceHash).slice(0, 40);
}

async function enforceSourceRate(tx, sourceHash, wx, now) {
  const id = sourceRateId(sourceHash);
  const row = await rules.readDoc(tx, 'auth_throttle', id) || {};
  const events = (row.events || []).filter(at => now - at < SOURCE_WINDOW_MS);
  if (events.length >= SOURCE_LIMIT) {
    const error = rules.error('RATE_LIMITED');
    error.retryAfterSeconds = Math.max(1, Math.ceil((events[0] + SOURCE_WINDOW_MS - now) / 1000));
    throw error;
  }
  await tx.collection('auth_throttle').doc(id).set({ data: { kind: 'ae-registration-source', events: events.concat(now) } });
  const limited = await device.sourceLimit(tx, wx, now);
  if (limited) {
    const error = rules.error(limited.code);
    error.retryAfterSeconds = limited.retryAfterSeconds;
    throw error;
  }
}

function requestDigestPayload(event, profile, identity, consent) {
  return {
    username: event.username,
    passwordDigest: requestProof.digest('password', event.password),
    identity,
    personalProfile: profile.personal,
    identityProfile: profile.draft,
    registrationConsent: consent,
  };
}

async function registerUsername(db, event, wxContext) {
  const wx = entryAuth.trustedSource(wxContext);
  const config = entryAuth.registrationConfig();
  const consent = validateConsent(event.registrationConsent);
  const identity = event.identity;
  const profile = validateProfiles(identity, event.personalProfile, event.identityProfile);
  const normalizedUsername = passwordState.normalizeUsername(event.username);
  passwordState.validateNewPassword(event.password);
  if (!rules.validRequestId(event.clientRequestId)) throw rules.error('INVALID_PARAM');
  requestProof.requireConfigured();

  const source = requestProof.sourceHash(wx);
  const gate = requestProof.request('registerUsername', source, event.clientRequestId,
    requestDigestPayload(event, profile, identity, consent));
  const usernameId = passwordState.usernameRecordId(normalizedUsername);
  const accountId = 'acct_' + crypto.randomBytes(16).toString('hex');
  const passwordId = passwordState.passwordRecordId(accountId);
  const passwordHash = passwordState.hashNewPassword(event.password, Date.now());
  const now = Date.now();
  const onboardingState = onboarding.freshOnboarding();
  onboardingState.selectedIdentity = identity;
  onboardingState[identity] = {
    ...onboardingState[identity],
    profileCompletedAt: now,
    ...(identity === 'user' ? { serviceDraft: profile.draft } : { agentDraft: profile.draft }),
  };
  const route = {
    selectedIdentity: identity,
    routeState: identity === 'user' ? 'needsBinding' : 'needsActivation',
    member: null,
    entitlement: null,
  };
  const identityScope = require('./context-refresh').normalize(session.identityScope({ bindingVersion: 1 }, route));

  const result = await db.runTransaction(async function (tx) {
    const nowTx = Date.now();
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash) throw rules.error('IDEMPOTENCY_CONFLICT');
      return { replayUnknown: true };
    }
    await enforceSourceRate(tx, source, wx, nowTx);
    const oldUsername = await rules.readDoc(tx, 'account_credentials', usernameId);
    if (oldUsername && !oldUsername.deleted && (!oldUsername.status || oldUsername.status === 'active')) throw rules.error('USERNAME_TAKEN');
    await bindRegistrationGuards(tx, accountId, wx, profile.personal.contactPhone, nowTx);
    const account = {
      _id: accountId,
      accountId,
      status: 'active',
      authVersion: 1,
      securityVersion: 1,
      bindingVersion: 1,
      initialIdentity: identity,
      lastIdentity: identity,
      onboardingRevision: 1,
      registrationRevision: 1,
      registrationCompletedAt: nowTx,
      onboarding: onboardingState,
      personalProfile: profile.personal,
      personalProfileVersion: 1,
      registrationConsent: { ...consent, acceptedAt: nowTx },
      preferences: { theme: 'light', version: 1 },
      createdAt: nowTx,
      updatedAt: nowTx,
    };
    const accountData = { ...account };
    delete accountData._id;
    await device.uniqueSet(tx, 'accounts', accountId, accountData);
    await tx.collection('account_credentials').doc(usernameId).set({
      data: {
        credentialId: usernameId,
        accountId,
        kind: 'username',
        usernameNormalized: normalizedUsername,
        status: 'active',
        deleted: false,
        deletedAt: null,
        revokedAt: null,
        revokeReason: null,
        createdAt: nowTx,
        updatedAt: nowTx,
      },
    });
    await tx.collection('account_credentials').doc(passwordId).set({
      data: {
        credentialId: passwordId,
        accountId,
        kind: 'password',
        password: passwordHash,
        version: 1,
        status: 'active',
        createdAt: nowTx,
        updatedAt: nowTx,
      },
    });
    const transactionSession = session.buildSessionRecord({
      accountId,
      authVersion: 1,
      securityVersion: 1,
      transportOpenId: wx.transportOpenId,
      appId: wx.appId,
      environmentId: wx.environmentId,
      contractRevision: onboarding.REVISION,
      identityScope,
      now: nowTx,
    });
    const sessionId = 'sess_' + crypto.randomBytes(16).toString('hex');
    await device.uniqueSet(tx, 'account_sessions', sessionId, transactionSession.record);
    const resultData = {
      contractRevision: CONTRACT_REVISION,
      accountId,
      completed: true,
      selectedIdentity: identity,
      nextStep: identity === 'user' ? 'bindAgent' : 'activateOwner',
      routeState: route.routeState,
      sessionToken: transactionSession.token,
      expiresAt: transactionSession.record.expiresAt,
      sessionExpiresAt: transactionSession.record.expiresAt,
      contextExpiresAt: null,
      tenant: null,
      onboardingVersion: 1,
      personalProfileVersion: 1,
    };
    const storedResultData = {
      contractRevision: CONTRACT_REVISION,
      accountId,
      completed: true,
      selectedIdentity: identity,
      nextStep: identity === 'user' ? 'bindAgent' : 'activateOwner',
      routeState: route.routeState,
      expiresAt: transactionSession.record.expiresAt,
      sessionExpiresAt: transactionSession.record.expiresAt,
      contextExpiresAt: null,
      tenant: null,
      onboardingVersion: 1,
      personalProfileVersion: 1,
    };
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'registerUsername',
        accountId,
        sourceHash: source,
        clientRequestId: event.clientRequestId,
        requestHash: gate.hash,
        resultState: 'SUCCESS',
        resultData: storedResultData,
        createdAt: nowTx,
        expiresAt: nowTx + REQUEST_TTL_MS,
      },
    });
    return resultData;
  });
  if (result.replayUnknown) throw rules.error('AUTH_RESULT_UNKNOWN');
  return result;
}

function exactSource(record, wx) {
  if (!record || !record.transportOpenId || !record.appId || !record.environmentId ||
      record.transportOpenId !== wx.transportOpenId || record.appId !== wx.appId || record.environmentId !== wx.environmentId) {
    throw rules.error('UNAUTHORIZED');
  }
}

async function completeRegistration(db, event, wxContext) {
  const wx = entryAuth.trustedSource(wxContext);
  const consent = validateConsent(event.registrationConsent);
  const identity = event.identity;
  const profile = validateProfiles(identity, event.personalProfile, event.identityProfile);
  const normalizedUsername = passwordState.normalizeUsername(event.username);
  passwordState.validateNewPassword(event.password);
  if (!rules.validRequestId(event.clientRequestId) ||
      !Number.isSafeInteger(event.expectedOnboardingVersion) || event.expectedOnboardingVersion < 1 ||
      !Number.isSafeInteger(event.expectedPersonalVersion) || event.expectedPersonalVersion < 1 ||
      typeof event.sessionToken !== 'string' || !event.sessionToken) throw rules.error('INVALID_PARAM');
  requestProof.requireConfigured();

  const initial = await device.tokenRecord(db, event.sessionToken, 'session');
  const initialAccount = await rules.readDoc(db, 'accounts', initial.accountId);
  if (!initialAccount) throw rules.error('UNAUTHORIZED');
  const sessionRows = await rules.scan(db, 'account_sessions', { accountId: initial.accountId });
  const source = requestProof.sourceHash(wx);
  const passwordDigest = requestProof.digest('password', event.password);
  const gate = requestProof.request('completeRegistration', source, event.clientRequestId, {
    username: event.username,
    passwordDigest,
    identity,
    personalProfile: profile.personal,
    identityProfile: profile.draft,
    registrationConsent: consent,
    expectedOnboardingVersion: event.expectedOnboardingVersion,
    expectedPersonalVersion: event.expectedPersonalVersion,
  });
  const passwordHash = passwordState.hashNewPassword(event.password, Date.now());

  return db.runTransaction(async function (tx) {
    const now = Date.now();
    const { record, account } = await device.source(tx, initial._id, wx);
    exactSource(record, wx);
    onboarding.assertSession(account, record, true);
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash || old.sourceSessionId !== record._id) throw rules.error('IDEMPOTENCY_CONFLICT');
      return old.resultData;
    }
    if (!session.isRegistrationPending(account)) throw rules.error('ALREADY_COMPLETED');
    if (rules.version(account.onboarding && account.onboarding.version) !== event.expectedOnboardingVersion ||
        rules.version(account.personalProfileVersion) !== event.expectedPersonalVersion) throw rules.error('VERSION_CONFLICT');
    const currentSelected = onboarding.selectedIdentity(account);
    if (currentSelected !== null && currentSelected !== identity) throw rules.error('SESSION_CHANGED');
    await enforceSourceRate(tx, source, wx, now);

    const usernameId = passwordState.usernameRecordId(normalizedUsername);
    const oldUsername = await rules.readDoc(tx, 'account_credentials', usernameId);
    if (oldUsername && !oldUsername.deleted && (!oldUsername.status || oldUsername.status === 'active') && oldUsername.accountId !== account._id) {
      throw rules.error('USERNAME_TAKEN');
    }
    await bindRegistrationGuards(tx, account._id, wx, profile.personal.contactPhone, now);
    const passwordId = passwordState.passwordRecordId(account._id);
    const oldPassword = await rules.readDoc(tx, 'account_credentials', passwordId);
    if (oldPassword && !oldPassword.deleted && (!oldPassword.status || oldPassword.status === 'active')) throw rules.error('ALREADY_COMPLETED');

    await tx.collection('account_credentials').doc(usernameId).set({
      data: {
        credentialId: usernameId,
        accountId: account._id,
        kind: 'username',
        usernameNormalized: normalizedUsername,
        status: 'active',
        deleted: false,
        deletedAt: null,
        revokedAt: null,
        revokeReason: null,
        createdAt: now,
        updatedAt: now,
      },
    });
    await tx.collection('account_credentials').doc(passwordId).set({
      data: {
        credentialId: passwordId,
        accountId: account._id,
        kind: 'password',
        password: passwordHash,
        version: 1,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
    });

    const base = account.onboarding || onboarding.freshOnboarding();
    const nextOnboarding = {
      ...base,
      version: event.expectedOnboardingVersion + 1,
      selectedIdentity: identity,
      [identity]: {
        ...base[identity],
        profileCompletedAt: now,
        ...(identity === 'user' ? { serviceDraft: profile.draft } : { agentDraft: profile.draft }),
      },
    };
    const nextVersion = rules.version(account.authVersion) + 1;
    const nextAccount = {
      ...account,
      onboarding: nextOnboarding,
      lastIdentity: identity,
      personalProfile: profile.personal,
      personalProfileVersion: event.expectedPersonalVersion + 1,
      registrationRevision: 1,
      registrationCompletedAt: now,
      registrationConsent: { ...consent, acceptedAt: now },
      authVersion: nextVersion,
      updatedAt: now,
    };
    const route = onboarding.restrictChoice(nextAccount, onboarding.baseChoice(identity));
    const identityScope = require('./context-refresh').normalize(session.identityScope(nextAccount, route));
    await tx.collection('accounts').doc(account._id).update({
      data: {
        onboarding: nextOnboarding,
        lastIdentity: identity,
        personalProfile: profile.personal,
        personalProfileVersion: event.expectedPersonalVersion + 1,
        registrationRevision: 1,
        registrationCompletedAt: now,
        registrationConsent: { ...consent, acceptedAt: now },
        authVersion: nextVersion,
        updatedAt: now,
      },
    });
    await tx.collection('account_sessions').doc(record._id).update({
      data: {
        authVersion: nextVersion,
        identityScope,
        contractRevision: onboarding.REVISION,
        r4ProfileRequired: false,
        lastSeenAt: now,
      },
    });
    for (const row of sessionRows) {
      if (row._id === record._id) continue;
      const current = await rules.readDoc(tx, 'account_sessions', row._id);
      if (current && current.accountId === account._id) {
        await tx.collection('account_sessions').doc(row._id).update({ data: { revokedAt: now } });
      }
    }
    const resultData = {
      contractRevision: CONTRACT_REVISION,
      completed: true,
      nextStep: identity === 'user' ? 'bindAgent' : 'activateOwner',
      onboardingVersion: nextOnboarding.version,
      personalProfileVersion: nextAccount.personalProfileVersion,
      requiresContextRefresh: true,
    };
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'completeRegistration',
        accountId: account._id,
        sourceHash: source,
        sourceSessionId: record._id,
        clientRequestId: event.clientRequestId,
        requestHash: gate.hash,
        resultState: 'SUCCESS',
        resultData,
        createdAt: now,
        expiresAt: now + REQUEST_TTL_MS,
      },
    });
    return resultData;
  });
}

module.exports = {
  CONTRACT_REVISION,
  getRegistrationOptions: options,
  registerUsername,
  completeRegistration,
  validateProfiles,
};
