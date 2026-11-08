'use strict';

const crypto = require('crypto');
const rules = require('./context-v2');
const session = require('./session');
const onboarding = require('./onboarding');
const device = require('./device-grant');
const phoneCode = require('./phone-code');
const passwordState = require('./password-state');
const requestProof = require('./request-proof');

const CONTRACT_REVISION = 'ae-20261029-v1';
const PROOF_TTL_MS = 5 * 60 * 1000;
const REQUEST_TTL_MS = 48 * 60 * 60 * 1000;
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const FAIL_LIMIT = 10;
const SET_PASSWORD = 'setPassword';
const CHANGE_PHONE = 'changePhone';
const SECURITY_REAUTH = 'securityReauth';
const CHANGE_PHONE_CODE = 'changePhone';

function validateProofRequest(event) {
  if (!rules.validRequestId(event.clientRequestId) || typeof event.sessionToken !== 'string' || !event.sessionToken ||
      ![SET_PASSWORD, CHANGE_PHONE].includes(event.purpose) || !['password', 'wechat', 'phoneCode'].includes(event.method)) {
    throw rules.error('INVALID_PARAM');
  }
  if (event.purpose === SET_PASSWORD && event.method === 'password') throw rules.error('INVALID_PARAM');
  const newPhone = event.newPhoneE164;
  if (event.purpose === CHANGE_PHONE ? typeof newPhone !== 'string' || !/^\+86\d{11}$/.test(newPhone) : newPhone !== undefined) {
    throw rules.error('INVALID_PARAM');
  }
  if (event.method === 'password') {
    if (typeof event.currentPassword !== 'string' || event.challengeId !== undefined || event.code !== undefined) throw rules.error('INVALID_PARAM');
  } else if (event.method === 'phoneCode') {
    if (event.currentPassword !== undefined || typeof event.challengeId !== 'string' || !event.challengeId ||
        typeof event.code !== 'string' || !phoneCode.isSixDigitCode(event.code)) throw rules.error('INVALID_PARAM');
  } else if (event.currentPassword !== undefined || event.challengeId !== undefined || event.code !== undefined) {
    throw rules.error('INVALID_PARAM');
  }
}

function validateSecurityWrite(event, action) {
  if (!rules.validRequestId(event.clientRequestId) || typeof event.sessionToken !== 'string' || !event.sessionToken) {
    throw rules.error('INVALID_PARAM');
  }
  if (action === SET_PASSWORD) {
    if (typeof event.newPassword !== 'string' || typeof event.proofId !== 'string' || !event.proofId ||
        typeof event.proofToken !== 'string' || !event.proofToken) throw rules.error('INVALID_PARAM');
    if (event.username !== undefined && typeof event.username !== 'string') throw rules.error('INVALID_PARAM');
    passwordState.validateNewPassword(event.newPassword);
    return;
  }
  if (action === 'changeAccountPassword') {
    if (typeof event.currentPassword !== 'string' || typeof event.newPassword !== 'string' ||
        event.currentPassword === event.newPassword) throw rules.error('INVALID_PARAM');
    passwordState.validateNewPassword(event.newPassword);
    return;
  }
  if (action === CHANGE_PHONE) {
    if (typeof event.newPhoneE164 !== 'string' || !/^\+86\d{11}$/.test(event.newPhoneE164) ||
        typeof event.proofId !== 'string' || !event.proofId || typeof event.proofToken !== 'string' || !event.proofToken ||
        typeof event.challengeId !== 'string' || !event.challengeId ||
        typeof event.code !== 'string' || !phoneCode.isSixDigitCode(event.code)) throw rules.error('INVALID_PARAM');
  }
}

function exactSource(record, wx) {
  if (!record || !record.transportOpenId || !record.appId || !record.environmentId ||
      record.transportOpenId !== wx.transportOpenId || record.appId !== wx.appId || record.environmentId !== wx.environmentId) {
    throw rules.error('UNAUTHORIZED');
  }
}

function activeRows(rows, accountId, kind) {
  return (rows || []).filter(function (row) {
    return row && row.accountId === accountId && row.kind === kind && row.deleted !== true &&
      (!row.status || row.status === 'active');
  });
}

async function credentialRows(db, accountId) {
  const groups = await Promise.all(['phone', 'wechat', 'username'].map(function (kind) {
    return rules.scan(db, 'account_credentials', { accountId, kind });
  }));
  return { phone: groups[0], wechat: groups[1], username: groups[2] };
}

async function securitySource(db, event, wxContext) {
  const loaded = await onboarding.load(db, event, wxContext);
  return { loaded, wx: loaded.wx, accountId: loaded.initial.accountId };
}

async function recheckSource(tx, scope, event) {
  const current = await onboarding.securitySource(tx, scope.loaded, event.sessionToken);
  exactSource(current.record, scope.wx);
  session.assertRegistrationComplete(current.account);
  return current;
}

function sourceFailureId(accountId, sourceHash) {
  return requestProof.request('proof-failure', sourceHash, accountId, {}).id;
}

async function checkFailureGate(tx, accountId, sourceHash, now) {
  const id = sourceFailureId(accountId, sourceHash);
  const row = await rules.readDoc(tx, 'auth_throttle', id) || {};
  if (Number(row.lockedUntil) > now) {
    const error = rules.error('RATE_LIMITED');
    error.retryAfterSeconds = Math.ceil((Number(row.lockedUntil) - now) / 1000);
    throw error;
  }
  return { id, row };
}

async function markFailure(tx, gate, now) {
  const events = (gate.row.events || []).filter(at => now - at < FAIL_WINDOW_MS).concat(now);
  await tx.collection('auth_throttle').doc(gate.id).set({
    data: { events, lockedUntil: events.length >= FAIL_LIMIT ? now + FAIL_WINDOW_MS : 0 },
  });
}

async function clearFailure(tx, gate, now) {
  await tx.collection('auth_throttle').doc(gate.id).set({ data: { events: [], lockedUntil: 0, updatedAt: now } });
}

async function verifyPasswordFactor(tx, account, password, phoneRows) {
  if (typeof password !== 'string') return false;
  const canonical = await passwordState.readCanonical(tx, account._id);
  if (canonical) return passwordState.verifyVerifier(password, canonical.password);
  for (const candidate of phoneRows) {
    const current = await rules.readDoc(tx, 'account_credentials', candidate._id);
    if (current && current.accountId === account._id && current.kind === 'phone' && !current.deleted &&
        (!current.status || current.status === 'active') && passwordState.validPasswordVerifier(current.password) &&
        passwordState.verifyVerifier(password, current.password)) return true;
  }
  return false;
}

async function currentPasswordRecord(tx, account, phoneRows) {
  const canonical = await passwordState.readCanonical(tx, account._id);
  if (canonical) return { canonical: true, valid: passwordState.validPasswordVerifier(canonical.password), record: canonical };
  const phones = await liveActiveRows(tx, account._id, 'phone', phoneRows, row => /^\+86\d{11}$/.test(row.phoneE164 || ''));
  const legacy = phones.find(row => passwordState.validPasswordVerifier(row.password));
  return { canonical: false, valid: !!legacy, record: legacy || null };
}

async function liveActiveRows(tx, accountId, kind, rows, predicate) {
  const result = [];
  for (const row of rows || []) {
    const live = await rules.readDoc(tx, 'account_credentials', row._id);
    if (live && live.accountId === accountId && live.kind === kind && live.deleted !== true &&
        (!live.status || live.status === 'active') && (!predicate || predicate(live))) result.push(live);
  }
  return result;
}

async function verifyWechatFactor(tx, account, wx, rows) {
  for (const candidate of rows) {
    const current = await rules.readDoc(tx, 'account_credentials', candidate._id);
    if (!current || current.accountId !== account._id || current.kind !== 'wechat' || current.deleted ||
        current.status && current.status !== 'active' || current.wechatOpenId !== wx.transportOpenId) continue;
    if (current.appId && current.appId !== wx.appId || current.environmentId && current.environmentId !== wx.environmentId) continue;
    return true;
  }
  return false;
}

function securityCodeHash(challengeId, code, sourceHash, accountId) {
  return requestProof.digest('security-code', { challengeId, code, sourceHash, accountId });
}

async function verifyPhoneCodeFactor(tx, account, record, sourceHash, event, now) {
  const challenge = await rules.readDoc(tx, 'auth_challenges', event.challengeId);
  if (!challenge || challenge.purpose !== SECURITY_REAUTH || challenge.accountId !== account._id ||
      challenge.sourceSessionId !== record._id || challenge.sourceHash !== sourceHash ||
      challenge.authVersion !== account.authVersion || challenge.securityVersion !== rules.version(account.securityVersion)) return { ok: false };
  if (challenge.used === true) return { ok: false, used: true };
  if (!Number.isSafeInteger(challenge.expiresAt) || now >= challenge.expiresAt) return { ok: false, expired: true };
  if (Number(challenge.attempts) >= phoneCode.MAX_ATTEMPTS) return { ok: false };
  if (challenge.codeHash !== securityCodeHash(challenge._id, String(event.code || ''), sourceHash, account._id)) {
    await tx.collection('auth_challenges').doc(challenge._id).update({
      data: { attempts: Number(challenge.attempts || 0) + 1, updatedAt: now },
    });
    return { ok: false };
  }
  return { ok: true, challenge };
}

async function getAccountSecurityState(db, event, wxContext) {
  const scope = await securitySource(db, event, wxContext);
  const discovered = await credentialRows(db, scope.accountId);
  return db.runTransaction(async function (tx) {
    const current = await recheckSource(tx, scope, event);
    const password = await currentPasswordRecord(tx, current.account, discovered.phone);
    const usernames = activeRows(discovered.username, current.account._id, 'username');
    const phones = activeRows(discovered.phone, current.account._id, 'phone').filter(row => /^\+86\d{11}$/.test(row.phoneE164 || ''));
    const wechats = await liveActiveRows(tx, current.account._id, 'wechat', discovered.wechat);
    const checkedUsernames = [];
    for (const row of usernames) {
      const live = await rules.readDoc(tx, 'account_credentials', row._id);
      if (live && live.accountId === current.account._id && live.kind === 'username' && !live.deleted &&
          (!live.status || live.status === 'active')) checkedUsernames.push(live);
    }
    if (checkedUsernames.length > 1) throw rules.error('RETRYABLE');
    const usernameRecord = checkedUsernames[0] || null;
    const livePhones = [];
    for (const row of phones) {
      const live = await rules.readDoc(tx, 'account_credentials', row._id);
      if (live && live.accountId === current.account._id && live.kind === 'phone' && !live.deleted &&
          (!live.status || live.status === 'active') && /^\+86\d{11}$/.test(live.phoneE164 || '')) livePhones.push(live);
    }
    if (livePhones.length > 1) throw rules.error('RETRYABLE');
    const phone = livePhones[0] || null;
    const allowed = [];
    if (password.valid) allowed.push('password');
    if (livePhones.length) allowed.push('phoneCode');
    if (wechats.length) allowed.push('wechat');
    return {
      contractRevision: CONTRACT_REVISION,
      username: usernameRecord ? usernameRecord.usernameNormalized : null,
      usernameSet: !!usernameRecord,
      passwordSet: password.valid,
      phoneCredentialBound: !!phone,
      maskedCredentialPhone: phone ? phone.phoneE164.replace(/^(\+86\d{3})\d{4}(\d{4})$/, '$1****$2') : null,
      securityVersion: rules.version(current.account.securityVersion),
      allowedProofMethods: allowed,
    };
  });
}

async function verifyAccountControl(db, event, wxContext) {
  validateProofRequest(event);
  const scope = await securitySource(db, event, wxContext);
  const discovered = await credentialRows(db, scope.accountId);
  const sourceHash = requestProof.sourceHash(scope.wx);
  const gate = requestProof.request('verifyAccountControl', sourceHash, event.clientRequestId, {
    purpose: event.purpose,
    method: event.method,
    currentPassword: event.currentPassword === undefined ? null : requestProof.digest('password', event.currentPassword),
    challengeId: event.challengeId || null,
    code: event.code === undefined ? null : requestProof.digest('code', event.code),
    newPhoneTargetHash: event.newPhoneE164 ? rules.hashToken('auth-target:' + event.newPhoneE164) : null,
  });
  const result = await db.runTransaction(async function (tx) {
    const now = Date.now();
    const current = await recheckSource(tx, scope, event);
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash || old.sourceSessionId !== current.record._id) throw rules.error('IDEMPOTENCY_CONFLICT');
      throw rules.error('AUTH_RESULT_UNKNOWN');
    }
    const failureGate = await checkFailureGate(tx, current.account._id, sourceHash, now);
    const passwordStateNow = await currentPasswordRecord(tx, current.account, discovered.phone);
    if (event.purpose === SET_PASSWORD && passwordStateNow.valid) throw rules.error('PASSWORD_ALREADY_SET');
    let verified = false;
    if (event.method === 'password') {
      verified = await verifyPasswordFactor(tx, current.account, event.currentPassword, discovered.phone);
    } else if (event.method === 'wechat') {
      verified = await verifyWechatFactor(tx, current.account, scope.wx, discovered.wechat);
    } else if (event.method === 'phoneCode') {
      const phone = await verifyPhoneCodeFactor(tx, current.account, current.record, sourceHash, event, now);
      verified = phone.ok;
      if (phone.ok) await tx.collection('auth_challenges').doc(phone.challenge._id).update({ data: { used: true, usedAt: now } });
    }
    if (!verified) {
      await markFailure(tx, failureGate, now);
      return { failure: true };
    }
    await clearFailure(tx, failureGate, now);
    const proofId = 'proof_' + crypto.randomBytes(16).toString('hex');
    const proofToken = requestProof.randomSecret();
    const expiresAt = now + PROOF_TTL_MS;
    await tx.collection('auth_challenges').doc(proofId).set({
      data: {
        kind: 'proof',
        purpose: event.purpose,
        accountId: current.account._id,
        sourceSessionId: current.record._id,
        sourceHash,
        newPhoneTargetHash: event.newPhoneE164 ? rules.hashToken('auth-target:' + event.newPhoneE164) : null,
        authVersion: current.account.authVersion,
        securityVersion: rules.version(current.account.securityVersion),
        proofHash: requestProof.secretHash('proof-token', proofToken),
        used: false,
        createdAt: now,
        expiresAt,
      },
    });
    const resultData = {
      contractRevision: CONTRACT_REVISION,
      proofId,
      expiresAt,
    };
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'verifyAccountControl',
        accountId: current.account._id,
        sourceHash,
        sourceSessionId: current.record._id,
        clientRequestId: event.clientRequestId,
        requestHash: gate.hash,
        resultState: 'SUCCESS',
        resultData,
        createdAt: now,
        expiresAt: now + REQUEST_TTL_MS,
      },
    });
    return { ...resultData, proofToken };
  });
  if (result.failure) throw rules.error('AUTH_FAILED');
  return result;
}

async function verifyProof(tx, event, purpose, account, record, sourceHash, now) {
  const proof = event.proofId && await rules.readDoc(tx, 'auth_challenges', event.proofId);
  if (!proof || proof.kind !== 'proof' || proof.purpose !== purpose || proof.accountId !== account._id ||
      proof.sourceSessionId !== record._id || proof.sourceHash !== sourceHash ||
      proof.authVersion !== account.authVersion || proof.securityVersion !== rules.version(account.securityVersion) ||
      proof.used === true || !Number.isSafeInteger(proof.expiresAt) || now >= proof.expiresAt ||
      !requestProof.matchesSecret('proof-token', event.proofToken, proof.proofHash)) throw rules.error('PROOF_EXPIRED');
  return proof;
}

async function revokeAllCopies(tx, accountId, now, sessionRows, grantRows, exceptSessionId) {
  for (const row of sessionRows) {
    if (row._id === exceptSessionId) continue;
    const live = await rules.readDoc(tx, 'account_sessions', row._id);
    if (live && live.accountId === accountId) await tx.collection('account_sessions').doc(row._id).update({ data: { revokedAt: now } });
  }
  for (const row of grantRows) {
    const live = await rules.readDoc(tx, 'account_device_grants', row._id);
    if (live && live.accountId === accountId) await device.revokeGrant(tx, live, 'security_write', exceptSessionId);
  }
}

function securityRequest(event, sourceHash, action, payload) {
  return requestProof.request(action, sourceHash, event.clientRequestId, payload);
}

async function setAccountPassword(db, event, wxContext) {
  validateSecurityWrite(event, SET_PASSWORD);
  const scope = await securitySource(db, event, wxContext);
  const discovered = await credentialRows(db, scope.accountId);
  const sourceHash = requestProof.sourceHash(scope.wx);
  const passwordHash = passwordState.hashNewPassword(event.newPassword, Date.now());
  const normalizedUsername = event.username === undefined ? null : passwordState.normalizeUsername(event.username);
  const gate = securityRequest(event, sourceHash, 'setAccountPassword', {
    newPassword: requestProof.digest('password', event.newPassword),
    proofId: event.proofId,
    proofToken: requestProof.digest('proof-token', event.proofToken),
    username: normalizedUsername,
  });
  const sessions = await rules.scan(db, 'account_sessions', { accountId: scope.accountId });
  const grants = await rules.scan(db, 'account_device_grants', { accountId: scope.accountId });
  return db.runTransaction(async function (tx) {
    const now = Date.now();
    const current = await recheckSource(tx, scope, event);
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash) throw rules.error('IDEMPOTENCY_CONFLICT');
      throw rules.error('AUTH_RESULT_UNKNOWN');
    }
    const password = await currentPasswordRecord(tx, current.account, discovered.phone);
    if (password.valid) throw rules.error('PASSWORD_ALREADY_SET');
    await verifyProof(tx, event, SET_PASSWORD, current.account, current.record, sourceHash, now);
    const usernames = await liveActiveRows(tx, current.account._id, 'username', discovered.username);
    if (usernames.length > 1) throw rules.error('RETRYABLE');
    const username = usernames[0] || null;
    const phone = await liveActiveRows(tx, current.account._id, 'phone', discovered.phone, row => /^\+86\d{11}$/.test(row.phoneE164 || ''));
    if (!username && !phone.length && !normalizedUsername) throw rules.error('INVALID_PARAM');
    if (username && normalizedUsername && username.usernameNormalized !== normalizedUsername) throw rules.error('USERNAME_TAKEN');
    if (!username && normalizedUsername) {
      await passwordState.createUsernameInTx(tx, current.account._id, normalizedUsername, now);
    }
    await passwordState.createCanonicalInTx(tx, current.account._id, event.newPassword, now);
    const nextAuth = rules.version(current.account.authVersion) + 1;
    const nextSecurity = rules.version(current.account.securityVersion) + 1;
    await tx.collection('accounts').doc(current.account._id).update({
      data: { authVersion: nextAuth, securityVersion: nextSecurity, updatedAt: now },
    });
    await tx.collection('auth_challenges').doc(event.proofId).update({ data: { used: true, usedAt: now } });
    await revokeAllCopies(tx, current.account._id, now, sessions, grants, current.record._id);
    const resultData = { contractRevision: CONTRACT_REVISION, changed: true, requiresReauthentication: true, securityVersion: nextSecurity };
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'setAccountPassword',
        accountId: current.account._id,
        sourceHash,
        sourceSessionId: current.record._id,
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

async function changeAccountPassword(db, event, wxContext) {
  validateSecurityWrite(event, 'changeAccountPassword');
  const scope = await securitySource(db, event, wxContext);
  const discovered = await credentialRows(db, scope.accountId);
  const sourceHash = requestProof.sourceHash(scope.wx);
  const gate = securityRequest(event, sourceHash, 'changeAccountPassword', {
    currentPassword: requestProof.digest('password-current', event.currentPassword),
    newPassword: requestProof.digest('password-new', event.newPassword),
  });
  const sessions = await rules.scan(db, 'account_sessions', { accountId: scope.accountId });
  const grants = await rules.scan(db, 'account_device_grants', { accountId: scope.accountId });
  return db.runTransaction(async function (tx) {
    const now = Date.now();
    const current = await recheckSource(tx, scope, event);
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash) throw rules.error('IDEMPOTENCY_CONFLICT');
      throw rules.error('AUTH_RESULT_UNKNOWN');
    }
    if (typeof event.currentPassword !== 'string' || event.currentPassword === event.newPassword ||
        !(await verifyPasswordFactor(tx, current.account, event.currentPassword, discovered.phone))) throw rules.error('AUTH_FAILED');
    await passwordState.replaceCanonicalInTx(tx, current.account._id, event.newPassword, now);
    const nextAuth = rules.version(current.account.authVersion) + 1;
    const nextSecurity = rules.version(current.account.securityVersion) + 1;
    await tx.collection('accounts').doc(current.account._id).update({
      data: { authVersion: nextAuth, securityVersion: nextSecurity, updatedAt: now },
    });
    await revokeAllCopies(tx, current.account._id, now, sessions, grants, current.record._id);
    const resultData = { contractRevision: CONTRACT_REVISION, changed: true, requiresReauthentication: true, securityVersion: nextSecurity };
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'changeAccountPassword',
        accountId: current.account._id,
        sourceHash,
        sourceSessionId: current.record._id,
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

async function replaceLoginPhone(db, event, wxContext) {
  validateSecurityWrite(event, CHANGE_PHONE);
  const scope = await securitySource(db, event, wxContext);
  const discovered = await credentialRows(db, scope.accountId);
  const sourceHash = requestProof.sourceHash(scope.wx);
  const target = String(event.newPhoneE164 || '');
  const targetHash = rules.hashToken('auth-target:' + target);
  const gate = securityRequest(event, sourceHash, 'replaceLoginPhone', {
    newPhoneE164: target,
    proofId: event.proofId,
    proofToken: requestProof.digest('proof-token', event.proofToken),
    challengeId: event.challengeId,
    code: requestProof.digest('security-code', event.code),
  });
  const sessions = await rules.scan(db, 'account_sessions', { accountId: scope.accountId });
  const grants = await rules.scan(db, 'account_device_grants', { accountId: scope.accountId });
  const targetCredentialId = passwordState.phoneRecordId(target);
  return db.runTransaction(async function (tx) {
    const now = Date.now();
    const current = await recheckSource(tx, scope, event);
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash) throw rules.error('IDEMPOTENCY_CONFLICT');
      throw rules.error('AUTH_RESULT_UNKNOWN');
    }
    const proof = await verifyProof(tx, event, CHANGE_PHONE, current.account, current.record, sourceHash, now);
    if (proof.newPhoneTargetHash !== targetHash) throw rules.error('AUTH_FAILED');
    const challenge = await rules.readDoc(tx, 'auth_challenges', event.challengeId);
    if (!challenge || challenge.purpose !== CHANGE_PHONE_CODE || challenge.accountId !== current.account._id ||
        challenge.sourceSessionId !== current.record._id || challenge.sourceHash !== sourceHash ||
        challenge.proofId !== event.proofId || challenge.targetHash !== targetHash ||
        challenge.authVersion !== current.account.authVersion || challenge.securityVersion !== rules.version(current.account.securityVersion) ||
        challenge.used === true || !Number.isSafeInteger(challenge.expiresAt) || now >= challenge.expiresAt ||
        Number(challenge.attempts) >= phoneCode.MAX_ATTEMPTS) throw rules.error('AUTH_FAILED');
    if (challenge.codeHash !== securityCodeHash(challenge._id, String(event.code || ''), sourceHash, current.account._id)) {
      await tx.collection('auth_challenges').doc(challenge._id).update({ data: { attempts: Number(challenge.attempts || 0) + 1, updatedAt: now } });
      return { failure: true };
    }
    const livePhones = [];
    for (const row of discovered.phone) {
      const live = await rules.readDoc(tx, 'account_credentials', row._id);
      if (live && live.accountId === current.account._id && live.kind === 'phone' && !live.deleted &&
          (!live.status || live.status === 'active') && /^\+86\d{11}$/.test(live.phoneE164 || '')) livePhones.push(live);
    }
    const existingTarget = await rules.readDoc(tx, 'account_credentials', targetCredentialId);
    if (existingTarget) {
      if (existingTarget.accountId !== current.account._id || existingTarget.deleted || existingTarget.status && existingTarget.status !== 'active') {
        throw rules.error('PHONE_ALREADY_BOUND');
      }
      if (existingTarget.phoneE164 === target) {
        await tx.collection('auth_challenges').doc(event.proofId).update({ data: { used: true, usedAt: now } });
        await tx.collection('auth_challenges').doc(challenge._id).update({ data: { used: true, usedAt: now } });
        const unchanged = { contractRevision: CONTRACT_REVISION, changed: false, unchanged: true, requiresReauthentication: false, securityVersion: rules.version(current.account.securityVersion) };
        await tx.collection('request_keys').doc(gate.id).set({ data: { action: 'replaceLoginPhone', accountId: current.account._id, sourceHash, sourceSessionId: current.record._id, clientRequestId: event.clientRequestId, requestHash: gate.hash, resultState: 'SUCCESS', resultData: unchanged, createdAt: now, expiresAt: now + REQUEST_TTL_MS } });
        return unchanged;
      }
      throw rules.error('PHONE_ALREADY_BOUND');
    }
    for (const live of livePhones) {
      await tx.collection('account_credentials').doc(live._id).update({
        data: { status: 'revoked', deleted: true, revokedAt: now, revokeReason: 'phone_replaced', replacedBy: targetCredentialId },
      });
    }
    await tx.collection('account_credentials').doc(targetCredentialId).set({
      data: {
        credentialId: targetCredentialId,
        accountId: current.account._id,
        kind: 'phone',
        phoneE164: target,
        verifiedAt: now,
        status: 'active',
        createdAt: now,
      },
    });
    const nextAuth = rules.version(current.account.authVersion) + 1;
    const nextSecurity = rules.version(current.account.securityVersion) + 1;
    await tx.collection('accounts').doc(current.account._id).update({
      data: {
        phoneCredentialId: targetCredentialId,
        credentialVersion: rules.version(current.account.credentialVersion) + 1,
        authVersion: nextAuth,
        securityVersion: nextSecurity,
        updatedAt: now,
      },
    });
    await tx.collection('auth_challenges').doc(event.proofId).update({ data: { used: true, usedAt: now } });
    await tx.collection('auth_challenges').doc(challenge._id).update({ data: { used: true, usedAt: now } });
    await revokeAllCopies(tx, current.account._id, now, sessions, grants, current.record._id);
    const resultData = { contractRevision: CONTRACT_REVISION, changed: true, requiresReauthentication: true, securityVersion: nextSecurity };
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'replaceLoginPhone',
        accountId: current.account._id,
        sourceHash,
        sourceSessionId: current.record._id,
        clientRequestId: event.clientRequestId,
        requestHash: gate.hash,
        resultState: 'SUCCESS',
        resultData,
        createdAt: now,
        expiresAt: now + REQUEST_TTL_MS,
      },
    });
    return resultData;
  }).then(function (result) {
    if (result && result.failure) throw rules.error('AUTH_FAILED');
    return result;
  });
}

function sendGateState(row, now) {
  row = row || {};
  const last = Number(row.lastSentAt) || 0;
  const dayKey = phoneCode.shanghaiDayKey(now);
  const dayCount = row.dayKey === dayKey ? Number(row.dayCount) || 0 : 0;
  if (last > 0 && now - last < phoneCode.SEND_INTERVAL_MS) {
    return { ok: false, retryAfterSeconds: Math.ceil((phoneCode.SEND_INTERVAL_MS - (now - last)) / 1000) };
  }
  if (dayCount >= phoneCode.SEND_DAILY_MAX) {
    return { ok: false, retryAfterSeconds: Math.ceil(phoneCode.msUntilNextShanghaiDay(now) / 1000) };
  }
  return { ok: true, dayKey, dayCount };
}

async function sendSecurityCode(db, event, wxContext, sendSms) {
  if (typeof sendSms !== 'function') throw rules.error('SERVICE_UNAVAILABLE');
  requestProof.requireConfigured();
  const purpose = event.purpose;
  if (![SECURITY_REAUTH, CHANGE_PHONE_CODE].includes(purpose)) throw rules.error('INVALID_PARAM');
  if (!rules.validRequestId(event.clientRequestId) || typeof event.sessionToken !== 'string' || !event.sessionToken) throw rules.error('INVALID_PARAM');
  if (event.phoneE164 !== undefined || event.challengeId !== undefined || event.code !== undefined) throw rules.error('INVALID_PARAM');
  if (purpose === SECURITY_REAUTH) {
    if (event.newPhoneE164 !== undefined || event.proofId !== undefined || event.proofToken !== undefined) throw rules.error('INVALID_PARAM');
  } else if (typeof event.newPhoneE164 !== 'string' || !/^\+86\d{11}$/.test(event.newPhoneE164) ||
      typeof event.proofId !== 'string' || !event.proofId || typeof event.proofToken !== 'string' || !event.proofToken) {
    throw rules.error('INVALID_PARAM');
  }
  const scope = await securitySource(db, event, wxContext);
  const discovered = await credentialRows(db, scope.accountId);
  const sourceHash = requestProof.sourceHash(scope.wx);
  let gatePayload = { purpose };
  if (purpose === CHANGE_PHONE_CODE) {
    gatePayload = {
      ...gatePayload,
      newPhoneE164: event.newPhoneE164,
      proofId: event.proofId,
      proofToken: requestProof.digest('proof-token', event.proofToken),
    };
  }
  const gate = requestProof.request('sendCode:' + purpose, sourceHash, event.clientRequestId, gatePayload);
  const reserved = await db.runTransaction(async function (tx) {
    const now = Date.now();
    const current = await recheckSource(tx, scope, event);
    const old = await rules.readDoc(tx, 'request_keys', gate.id);
    if (old) {
      if (old.requestHash !== gate.hash) throw rules.error('IDEMPOTENCY_CONFLICT');
      if (old.resultState === 'SUCCESS') return { replay: old.resultData };
      throw rules.error('RETRYABLE');
    }
    let phone = null;
    if (purpose === SECURITY_REAUTH) {
      const phones = await liveActiveRows(tx, current.account._id, 'phone', discovered.phone, row => /^\+86\d{11}$/.test(row.phoneE164 || ''));
      if (phones.length !== 1) throw rules.error('AUTH_FAILED');
      phone = phones[0].phoneE164;
    } else {
      if (!/^\+86\d{11}$/.test(String(event.newPhoneE164 || ''))) throw rules.error('INVALID_PARAM');
      phone = event.newPhoneE164;
      const proof = await verifyProof(tx, event, CHANGE_PHONE, current.account, current.record, sourceHash, now);
      if (proof.newPhoneTargetHash !== rules.hashToken('auth-target:' + phone)) throw rules.error('AUTH_FAILED');
    }
    const throttleId = 'th_' + rules.hashToken('send:' + phone).slice(0, 40);
    const throttle = await rules.readDoc(tx, 'auth_throttle', throttleId);
    const sendState = sendGateState(throttle, now);
    if (!sendState.ok) {
      const error = rules.error('RATE_LIMITED');
      error.retryAfterSeconds = sendState.retryAfterSeconds;
      throw error;
    }
    const challengeId = 'chg_' + crypto.randomBytes(10).toString('hex');
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const challenge = {
      purpose,
      targetHash: rules.hashToken('auth-target:' + phone),
      codeHash: securityCodeHash(challengeId, code, sourceHash, current.account._id),
      attempts: 0,
      used: false,
      deliveryState: 'reserved',
      sourceHash,
      accountId: current.account._id,
      sourceSessionId: current.record._id,
      authVersion: current.account.authVersion,
      securityVersion: rules.version(current.account.securityVersion),
      proofId: purpose === CHANGE_PHONE_CODE ? event.proofId : null,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + phoneCode.CODE_TTL_MS,
    };
    await tx.collection('auth_challenges').doc(challengeId).set({ data: challenge });
    await tx.collection('auth_throttle').doc(throttleId).set({
      data: { lastSentAt: now, dayKey: sendState.dayKey, dayCount: sendState.dayCount + 1, updatedAt: now },
    });
    await tx.collection('request_keys').doc(gate.id).set({
      data: {
        action: 'sendCode:' + purpose,
        accountId: current.account._id,
        sourceHash,
        sourceSessionId: current.record._id,
        clientRequestId: event.clientRequestId,
        requestHash: gate.hash,
        resultState: 'SENDING',
        resultData: { state: 'SENDING' },
        challengeId,
        createdAt: now,
        expiresAt: now + REQUEST_TTL_MS,
      },
    });
    return { challengeId, code, phone };
  });
  if (reserved.replay) return reserved.replay;
  const response = { challengeId: reserved.challengeId, retryAfterSeconds: Math.ceil(phoneCode.SEND_INTERVAL_MS / 1000) };
  try {
    await sendSms(reserved.phone, reserved.code, purpose);
  } catch (_) {
    await db.runTransaction(async function (tx) {
      const now = Date.now();
      const challenge = await rules.readDoc(tx, 'auth_challenges', reserved.challengeId);
      const request = await rules.readDoc(tx, 'request_keys', gate.id);
      if (challenge && challenge.deliveryState === 'reserved') {
        await tx.collection('auth_challenges').doc(reserved.challengeId).update({
          data: { used: true, usedAt: now, deliveryState: 'failed', failureCode: 'PROVIDER_UNAVAILABLE', updatedAt: now },
        });
      }
      if (request && request.challengeId === reserved.challengeId) {
        await tx.collection('request_keys').doc(gate.id).update({ data: { resultState: 'FAILED', resultData: { code: 'SERVICE_UNAVAILABLE' }, completedAt: now } });
      }
    }).catch(function () {});
    throw rules.error('SERVICE_UNAVAILABLE');
  }
  const finalized = await db.runTransaction(async function (tx) {
    const now = Date.now();
    const challenge = await rules.readDoc(tx, 'auth_challenges', reserved.challengeId);
    const request = await rules.readDoc(tx, 'request_keys', gate.id);
    if (!challenge || challenge.used || challenge.deliveryState !== 'reserved' ||
        !request || request.requestHash !== gate.hash || request.challengeId !== reserved.challengeId) return false;
    await tx.collection('auth_challenges').doc(reserved.challengeId).update({ data: { deliveryState: 'sent', sentAt: now, updatedAt: now } });
    await tx.collection('request_keys').doc(gate.id).update({ data: { resultState: 'SUCCESS', resultData: response, completedAt: now } });
    return true;
  });
  if (!finalized) throw rules.error('RETRYABLE');
  return response;
}

module.exports = {
  CONTRACT_REVISION,
  SET_PASSWORD,
  CHANGE_PHONE,
  SECURITY_REAUTH,
  CHANGE_PHONE_CODE,
  securityCodeHash,
  getAccountSecurityState,
  verifyAccountControl,
  setAccountPassword,
  changeAccountPassword,
  replaceLoginPhone,
  sendSecurityCode,
};
