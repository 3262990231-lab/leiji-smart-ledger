'use strict';

const path = require('path');
const f = require('./backend-fixtures.cjs');
const accountSecurity = require(path.join(f.h.ROOT, 'cloudfunctions/authAccount/lib/account-security'));
const deviceGrant = require(path.join(f.h.ROOT, 'cloudfunctions/authAccount/lib/device-grant'));

async function attachPhone(accountId, phoneE164, extra) {
  const row = f.legacyPhoneCredential(accountId, phoneE164, null, extra);
  await f.db.collection('account_credentials').doc(row._id).set({ data: row });
  await f.db.collection('accounts').doc(accountId).update({
    data: { phoneCredentialId: row._id, credentialVersion: 1, updatedAt: f.NOW },
  });
  return row;
}

async function verifyProof(sessionToken, fields) {
  return f.call('verifyAccountControl', {
    sessionToken,
    clientRequestId: f.key('verify-control'),
    ...fields,
  });
}

async function sendSecurityCode(sessionToken, fields) {
  return f.call('sendCode', {
    sessionToken,
    clientRequestId: f.key('send-security'),
    ...fields,
  });
}

async function verifyChangePhoneByPassword(sessionToken, currentPassword, newPhoneE164) {
  return verifyProof(sessionToken, {
    purpose: 'changePhone',
    method: 'password',
    currentPassword,
    newPhoneE164,
  });
}

async function run() {
  let pass = 0;
  let fail = 0;

  async function test(id, fn) {
    try {
      await fn();
      pass++;
      console.log(id + ' PASS');
    } catch (error) {
      fail++;
      console.log(id + ' FAIL ' + (error && error.message ? error.message : 'UNKNOWN'));
    }
  }

  await test('AE-SEC-01', async function () {
    f.reset();
    const registered = await f.directUsernameRegistration();
    f.check(registered.code === 0, 'REGISTER');
    const state = await f.call('getAccountSecurityState', { sessionToken: registered.data.sessionToken });
    f.check(state.code === 0 && state.data.passwordSet === true && state.data.usernameSet === true, 'PASSWORD_PRESENT');
    f.check(state.data.phoneCredentialBound === false && state.data.maskedCredentialPhone === null, 'PHONE_INDEPENDENT');
    f.check(state.data.allowedProofMethods.join(',') === 'password', 'PROOF_METHODS');
    for (const extra of [{ accountId: 'foreign' }, { role: 'admin' }, { tenantId: 'foreign' }, { contextToken: 'x' }]) {
      const denied = await f.call('getAccountSecurityState', {
        sessionToken: registered.data.sessionToken,
        ...extra,
      });
      f.check(denied.code === 'INVALID_PARAM', 'STRICT_SECURITY_FIELDS');
    }
  });

  await test('AE-SEC-02', async function () {
    f.reset();
    const oldPassword = f.password('old');
    const newPassword = f.password('new');
    const registered = await f.directUsernameRegistration({ password: oldPassword });
    const loginId = f.rows('account_credentials').find(function (row) { return row.kind === 'username'; }).usernameNormalized;
    const phoneE164 = f.phone(21);
    await attachPhone(registered.data.accountId, phoneE164);
    const wrong = await f.call('changeAccountPassword', {
      sessionToken: registered.data.sessionToken,
      currentPassword: f.password('wrong'),
      newPassword: newPassword,
      clientRequestId: f.key('change-wrong'),
    });
    f.check(wrong.code === 'AUTH_FAILED', 'WRONG_OLD_PASSWORD');
    const stillOld = await f.call('passwordLogin', { loginId, password: oldPassword });
    f.check(stillOld.code === 0, 'WRONG_NO_CHANGE');
    const changed = await f.call('changeAccountPassword', {
      sessionToken: registered.data.sessionToken,
      currentPassword: oldPassword,
      newPassword: newPassword,
      clientRequestId: f.key('change-right'),
    });
    f.check(changed.code === 0 && changed.data.securityVersion === 2 && changed.data.requiresReauthentication, 'CHANGED');
    const oldAlias = await f.call('passwordLogin', { loginId, password: oldPassword });
    const phoneOld = await f.call('passwordLogin', { loginId: phoneE164, password: oldPassword });
    const userNew = await f.call('passwordLogin', { loginId, password: newPassword });
    const phoneNew = await f.call('passwordLogin', { loginId: phoneE164, password: newPassword });
    f.check(oldAlias.code === 'LOGIN_FAILED' && phoneOld.code === 'LOGIN_FAILED', 'OLD_REJECTED_BOTH');
    f.check(userNew.code === 0 && phoneNew.code === 0, 'NEW_ACCEPTED_BOTH');
  });

  await test('AE-SEC-03', async function () {
    f.reset();
    const legacy = f.legacyFixture({ credential: f.wechatCredential('legacy-wechat-03') });
    legacy.account._id = 'legacy-wechat-03';
    legacy.account.accountId = 'legacy-wechat-03';
    legacy.credential.accountId = 'legacy-wechat-03';
    legacy.session.accountId = 'legacy-wechat-03';
    f.reset(legacy.seed);
    const proof = await verifyProof(legacy.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    f.check(proof.code === 0 && proof.data.proofToken, 'WECHAT_PROOF');
    const set = await f.call('setAccountPassword', {
      sessionToken: legacy.sessionToken,
      newPassword: f.password('first'),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      username: f.username('first'),
      clientRequestId: f.key('first-password'),
    });
    f.check(set.code === 0 && set.data.securityVersion === 2, 'FIRST_PASSWORD_SET');
    const deviceOnly = f.legacyFixture({ phoneE164: f.phone(31) });
    const grant = f.deviceGrant(deviceOnly.account, deviceOnly.session._id, 'user');
    deviceOnly.session.grantId = grant.row._id;
    deviceOnly.seed.account_device_grants = [grant.row];
    f.reset(deviceOnly.seed);
    const refused = await verifyProof(deviceOnly.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    f.check(refused.code === 'AUTH_FAILED', 'GRANT_NOT_CONTROL_PROOF');
  });

  await test('AE-SEC-04', async function () {
    f.reset();
    const legacy = f.legacyFixture({ credential: f.wechatCredential('legacy-wechat-04') });
    legacy.account._id = 'legacy-wechat-04';
    legacy.account.accountId = 'legacy-wechat-04';
    legacy.credential.accountId = 'legacy-wechat-04';
    legacy.session.accountId = 'legacy-wechat-04';
    f.reset(legacy.seed);
    const proof = await verifyProof(legacy.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    f.check(proof.code === 0, 'PROOF');
    const missingLogin = await f.call('setAccountPassword', {
      sessionToken: legacy.sessionToken,
      newPassword: f.password('no-login'),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      clientRequestId: f.key('missing-login'),
    });
    f.check(missingLogin.code === 'INVALID_PARAM', 'LOGIN_NAME_REQUIRED');
    f.check(f.rows('account_credentials').every(function (row) { return row.kind !== 'password'; }), 'NO_UNREACHABLE_PASSWORD');
    const username = f.username('reachable');
    const valid = await f.call('setAccountPassword', {
      sessionToken: legacy.sessionToken,
      newPassword: f.password('reachable'),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      username,
      clientRequestId: f.key('reachable-login'),
    });
    f.check(valid.code === 0, 'WITH_USERNAME:' + JSON.stringify(valid) + ':' +
      JSON.stringify(f.rows('account_credentials').map(function (row) {
        return { kind: row.kind, username: row.usernameNormalized, status: row.status };
      })));
    f.check(f.rows('account_credentials').some(function (row) {
      return row.kind === 'username' && row.usernameNormalized === username.toLowerCase();
    }) && f.rows('account_credentials').some(function (row) { return row.kind === 'password'; }),
    'PASSWORD_MADE_REACHABLE:' + JSON.stringify({
      expected: username.toLowerCase(),
      rows: f.rows('account_credentials').map(function (row) {
        return { kind: row.kind, username: row.usernameNormalized };
      }),
    }));
  });

  await test('AE-SEC-05', async function () {
    f.reset();
    const accountA = f.legacyFixture({ credential: f.wechatCredential('proof-account-a') });
    accountA.account._id = 'proof-account-a';
    accountA.account.accountId = 'proof-account-a';
    accountA.credential.accountId = 'proof-account-a';
    accountA.session.accountId = 'proof-account-a';
    const accountB = f.legacyFixture({ phoneE164: f.phone(51), accountId: 'proof-account-b', sessionId: 'proof-session-b' });
    f.reset({
      accounts: [accountA.account, accountB.account],
      account_credentials: [accountA.credential, accountB.credential],
      account_sessions: [accountA.session, accountB.session],
    });
    const proof = await verifyProof(accountA.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    f.check(proof.code === 0, 'PROOF_A');
    const crossAccount = await f.call('setAccountPassword', {
      sessionToken: accountB.sessionToken,
      newPassword: f.password('cross-account'),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      username: f.username('cross-account'),
      clientRequestId: f.key('cross-account'),
    });
    f.check(crossAccount.code === 'PROOF_EXPIRED', 'ACCOUNT_BOUND');
    const asSession = await f.call('getAccountSecurityState', { sessionToken: proof.data.proofToken });
    f.check(asSession.code === 'UNAUTHORIZED', 'PROOF_NOT_SESSION');
    f.setWX({ ...f.WX, OPENID: 'different-source' });
    const wrongSource = await f.call('setAccountPassword', {
      sessionToken: accountA.sessionToken,
      newPassword: f.password('wrong-source'),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      username: f.username('wrong-source'),
      clientRequestId: f.key('wrong-source'),
    });
    f.check(wrongSource.code === 'UNAUTHORIZED', 'SOURCE_BOUND');
    f.setWX(f.WX);
    const wrongPurpose = await f.call('replaceLoginPhone', {
      sessionToken: accountA.sessionToken,
      newPhoneE164: f.phone(52),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      challengeId: 'not-used-yet',
      code: '123456',
      clientRequestId: f.key('wrong-purpose'),
    });
    f.check(wrongPurpose.code === 'PROOF_EXPIRED', 'PURPOSE_BOUND');
    const versioned = await f.legacyFixture({ credential: f.wechatCredential('proof-version') });
    versioned.account._id = 'proof-version';
    versioned.account.accountId = 'proof-version';
    versioned.credential.accountId = 'proof-version';
    versioned.session.accountId = 'proof-version';
    f.reset(versioned.seed);
    const versionProof = await verifyProof(versioned.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    await f.db.collection('auth_challenges').doc(versionProof.data.proofId).update({ data: { securityVersion: 2 } });
    const stale = await f.call('setAccountPassword', {
      sessionToken: versioned.sessionToken,
      newPassword: f.password('versioned'),
      proofId: versionProof.data.proofId,
      proofToken: versionProof.data.proofToken,
      username: f.username('versioned'),
      clientRequestId: f.key('versioned-proof'),
    });
    f.check(stale.code === 'PROOF_EXPIRED', 'VERSION_BOUND');
    f.reset();
    const passwordAccount = await f.directUsernameRegistration({ password: f.password('target-owner') });
    const currentPhone = f.phone(53);
    await attachPhone(passwordAccount.data.accountId, currentPhone);
    const targetProof = await verifyChangePhoneByPassword(
      passwordAccount.data.sessionToken,
      f.password('target-owner'),
      f.phone(54)
    );
    const targetMismatch = await f.call('replaceLoginPhone', {
      sessionToken: passwordAccount.data.sessionToken,
      newPhoneE164: f.phone(55),
      proofId: targetProof.data.proofId,
      proofToken: targetProof.data.proofToken,
      challengeId: 'not-reached',
      code: '123456',
      clientRequestId: f.key('target-mismatch'),
    });
    f.check(targetMismatch.code === 'AUTH_FAILED', 'NEW_TARGET_BOUND');
  });

  await test('AE-SEC-06', async function () {
    f.reset();
    const legacy = f.legacyFixture({ credential: f.wechatCredential('expiry-proof') });
    legacy.account._id = 'expiry-proof';
    legacy.account.accountId = 'expiry-proof';
    legacy.credential.accountId = 'expiry-proof';
    legacy.session.accountId = 'expiry-proof';
    f.reset(legacy.seed);
    const proof = await verifyProof(legacy.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    await f.db.collection('auth_challenges').doc(proof.data.proofId).update({ data: { expiresAt: f.NOW } });
    const expired = await f.call('setAccountPassword', {
      sessionToken: legacy.sessionToken,
      newPassword: f.password('expired'),
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      username: f.username('expired'),
      clientRequestId: f.key('expired-proof'),
    });
    f.check(expired.code === 'PROOF_EXPIRED', 'PROOF_EXPIRY');
    f.reset();
    const phoneLegacy = f.legacyFixture({ phoneE164: f.phone(61) });
    f.reset(phoneLegacy.seed);
    const sent = f.smsCapture();
    const codeResult = await sendSecurityCode(phoneLegacy.sessionToken, { purpose: 'securityReauth' });
    f.check(codeResult.code === 0 && sent.length === 1, 'SEND');
    const correct = sent[0].code;
    for (let i = 0; i < 5; i += 1) {
      const wrong = correct === '999999' ? '888888' : '999999';
      const result = await verifyProof(phoneLegacy.sessionToken, {
        purpose: 'setPassword',
        method: 'phoneCode',
        challengeId: codeResult.data.challengeId,
        code: wrong,
      });
      f.check(result.code === 'AUTH_FAILED', 'WRONG_CODE_' + (i + 1));
    }
    const locked = await verifyProof(phoneLegacy.sessionToken, {
      purpose: 'setPassword',
      method: 'phoneCode',
      challengeId: codeResult.data.challengeId,
      code: correct,
    });
    f.check(locked.code === 'AUTH_FAILED', 'FIVE_ATTEMPTS_LOCK');
    f.check(f.rows('auth_challenges').some(function (row) {
      return row._id === codeResult.data.challengeId && row.attempts === 5;
    }), 'ATTEMPTS_COMMITTED');
    f.reset();
    const usedLegacy = f.legacyFixture({ credential: f.wechatCredential('used-proof') });
    usedLegacy.account._id = 'used-proof';
    usedLegacy.account.accountId = 'used-proof';
    usedLegacy.credential.accountId = 'used-proof';
    usedLegacy.session.accountId = 'used-proof';
    f.reset(usedLegacy.seed);
    const usedProof = await verifyProof(usedLegacy.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    await f.db.collection('auth_challenges').doc(usedProof.data.proofId).update({ data: { used: true, usedAt: f.NOW } });
    const used = await f.call('setAccountPassword', {
      sessionToken: usedLegacy.sessionToken,
      newPassword: f.password('used'),
      proofId: usedProof.data.proofId,
      proofToken: usedProof.data.proofToken,
      username: f.username('used'),
      clientRequestId: f.key('used-proof'),
    });
    f.check(used.code === 'PROOF_EXPIRED', 'PROOF_USED');
    const branchDenied = await verifyProof(usedLegacy.sessionToken, {
      purpose: 'setPassword',
      method: 'wechat',
      code: '123456',
    });
    f.check(branchDenied.code === 'INVALID_PARAM', 'NONBRANCH_FIELDS');
  });

  await test('AE-SEC-07', async function () {
    f.reset();
    const currentPassword = f.password('replace-current');
    const registered = await f.directUsernameRegistration({ password: currentPassword });
    const oldPhone = f.phone(71);
    const newPhone = f.phone(72);
    const oldCredential = await attachPhone(registered.data.accountId, oldPhone);
    const proof = await verifyChangePhoneByPassword(registered.data.sessionToken, currentPassword, newPhone);
    f.check(proof.code === 0, 'PROOF');
    const sent = f.smsCapture();
    const codeResult = await sendSecurityCode(registered.data.sessionToken, {
      purpose: 'changePhone',
      newPhoneE164: newPhone,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
    });
    f.check(codeResult.code === 0 && sent.length === 1, 'TARGET_CODE');
    const replaced = await f.call('replaceLoginPhone', {
      sessionToken: registered.data.sessionToken,
      newPhoneE164: newPhone,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      challengeId: codeResult.data.challengeId,
      code: sent[0].code,
      clientRequestId: f.key('replace-phone'),
    });
    f.check(replaced.code === 0 && replaced.data.changed === true && replaced.data.securityVersion === 2, 'REPLACED');
    const oldRow = f.rows('account_credentials').find(function (row) { return row._id === oldCredential._id; });
    const newRow = f.rows('account_credentials').find(function (row) {
      return row.kind === 'phone' && row.phoneE164 === newPhone;
    });
    f.check(oldRow.status === 'revoked' && oldRow.deleted === true && newRow && newRow.status === 'active', 'OLD_NEW_ATOMIC');
    f.check(f.rows('auth_challenges').find(function (row) {
      return row._id === proof.data.proofId;
    }).used === true && f.rows('auth_challenges').find(function (row) {
      return row._id === codeResult.data.challengeId;
    }).used === true, 'PROOF_AND_CODE_CONSUMED');
    f.check(f.rows('accounts')[0].securityVersion === 2, 'VERSION_INCREMENT');
  });

  await test('AE-SEC-08', async function () {
    f.reset();
    const currentPassword = f.password('occupied');
    const source = await f.directUsernameRegistration({ password: currentPassword });
    const target = await f.directUsernameRegistration({ password: f.password('target') });
    const oldPhone = f.phone(81);
    const occupied = f.phone(82);
    await attachPhone(source.data.accountId, oldPhone);
    await attachPhone(target.data.accountId, occupied);
    const proof = await verifyChangePhoneByPassword(source.data.sessionToken, currentPassword, occupied);
    const sent = f.smsCapture();
    const codeResult = await sendSecurityCode(source.data.sessionToken, {
      purpose: 'changePhone',
      newPhoneE164: occupied,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
    });
    const before = f.snapshot();
    const refused = await f.call('replaceLoginPhone', {
      sessionToken: source.data.sessionToken,
      newPhoneE164: occupied,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      challengeId: codeResult.data.challengeId,
      code: sent[0].code,
      clientRequestId: f.key('occupied-target'),
    });
    f.check(refused.code === 'PHONE_ALREADY_BOUND' && f.snapshot() === before, 'NO_STEAL');
    f.check(f.rows('account_credentials').find(function (row) {
      return row.kind === 'phone' && row.phoneE164 === oldPhone && row.accountId === source.data.accountId;
    }).status === 'active', 'OLD_PRESERVED');
    f.reset();
    const faultAccount = await f.directUsernameRegistration({ password: f.password('fault') });
    const faultOld = f.phone(83);
    const faultNew = f.phone(84);
    await attachPhone(faultAccount.data.accountId, faultOld);
    const faultProof = await verifyChangePhoneByPassword(faultAccount.data.sessionToken, f.password('fault'), faultNew);
    const faultSend = f.smsCapture();
    const faultCode = await sendSecurityCode(faultAccount.data.sessionToken, {
      purpose: 'changePhone',
      newPhoneE164: faultNew,
      proofId: faultProof.data.proofId,
      proofToken: faultProof.data.proofToken,
    });
    const faultBefore = f.snapshot();
    f.h.failNext('account_credentials');
    const faultResult = await f.call('replaceLoginPhone', {
      sessionToken: faultAccount.data.sessionToken,
      newPhoneE164: faultNew,
      proofId: faultProof.data.proofId,
      proofToken: faultProof.data.proofToken,
      challengeId: faultCode.data.challengeId,
      code: faultSend[0].code,
      clientRequestId: f.key('fault-replace'),
    });
    f.check(faultResult.code === 'RETRYABLE' && f.snapshot() === faultBefore, 'TRANSACTION_ROLLBACK');
  });

  await test('AE-SEC-09', async function () {
    f.reset();
    const currentPassword = f.password('isolation');
    const registered = await f.directUsernameRegistration({ password: currentPassword });
    const oldPhone = f.phone(91);
    const targetPhone = f.phone(92);
    await attachPhone(registered.data.accountId, oldPhone);
    const proof = await verifyChangePhoneByPassword(registered.data.sessionToken, currentPassword, targetPhone);
    const wrongPurpose = await f.challenge('bindPhone', targetPhone, {
      fields: {
        accountId: registered.data.accountId,
        sourceHash: f.phoneCode.sourceHashOf(f.phoneCode.sourceScopeOf({
          transportOpenId: f.WX.OPENID,
          appId: f.WX.APPID,
          environmentId: f.WX.ENV,
        })),
      },
    });
    const crossChange = await f.call('replaceLoginPhone', {
      sessionToken: registered.data.sessionToken,
      newPhoneE164: targetPhone,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      challengeId: wrongPurpose.challengeId,
      code: wrongPurpose.code,
      clientRequestId: f.key('cross-change-phone'),
    });
    f.check(crossChange.code === 'AUTH_FAILED', 'CHANGE_PHONE_ISOLATED');
    const recoverCode = await f.challenge('recover', oldPhone);
    const crossReauth = await verifyProof(registered.data.sessionToken, {
      purpose: 'changePhone',
      method: 'phoneCode',
      challengeId: recoverCode.challengeId,
      code: recoverCode.code,
      newPhoneE164: targetPhone,
    });
    f.check(crossReauth.code === 'AUTH_FAILED', 'REAUTH_ISOLATED');
    const sent = f.smsCapture();
    const securitySend = await sendSecurityCode(registered.data.sessionToken, { purpose: 'securityReauth' });
    f.check(securitySend.code === 0 && sent.length === 1, 'SECURITY_SEND');
    const shared = await f.call('sendCode', {
      phoneE164: oldPhone,
      purpose: 'entry',
      clientRequestId: f.key('shared-rate'),
    });
    f.check(shared.code === 'RETRYABLE', 'CROSS_PURPOSE_SHARED_RATE');
  });

  await test('AE-SEC-10', async function () {
    f.reset();
    const currentPassword = f.password('capacity');
    const registered = await f.directUsernameRegistration({ password: currentPassword });
    const account = f.rows('accounts')[0];
    const activeSession = f.rows('account_sessions').find(function (row) {
      return row.kind === 'session' && row.tokenHash === f.rules.hashToken(registered.data.sessionToken);
    });
    f.check(activeSession, 'ACTIVE_SESSION_PRESENT');
    const sessionRecords = [];
    for (let i = 0; i < 250; i += 1) {
      const built = f.session.buildSessionRecord({
        accountId: account._id,
        authVersion: account.authVersion,
        securityVersion: account.securityVersion,
        transportOpenId: f.WX.OPENID,
        appId: f.WX.APPID,
        environmentId: f.WX.ENV,
        identityScope: account.onboarding && f.session.identityScope(account, {
          selectedIdentity: 'user',
          routeState: 'needsBinding',
          member: null,
          entitlement: null,
        }),
        contractRevision: f.onboarding.REVISION,
        now: f.NOW,
      });
      built.record._id = 'capacity-session-' + String(i).padStart(3, '0');
      sessionRecords.push({ token: built.token, record: built.record });
    }
    const contexts = [];
    const grants = [];
    for (let i = 0; i < 250; i += 1) {
      const ctx = f.context(account);
      ctx.record._id = 'capacity-context-' + String(i).padStart(3, '0');
      contexts.push(ctx);
      const grant = f.deviceGrant(account, sessionRecords[i].record._id, 'user', {
        _id: 'capacity-grant-' + String(i).padStart(3, '0'),
      });
      grants.push(grant);
    }
    f.reset({
      accounts: [account],
      account_credentials: f.rows('account_credentials'),
      account_sessions: [activeSession]
        .concat(sessionRecords.map(function (entry) { return entry.record; }))
        .concat(contexts.map(function (ctx) { return ctx.record; })),
      account_device_grants: grants.map(function (grant) { return grant.row; }),
    });
    let omitted = null;
    f.h.beforeNextTransaction(async function () {
      const built = f.session.buildSessionRecord({
        accountId: account._id,
        authVersion: account.authVersion,
        securityVersion: account.securityVersion,
        transportOpenId: f.WX.OPENID,
        appId: f.WX.APPID,
        environmentId: f.WX.ENV,
        identityScope: account.onboarding && f.session.identityScope(account, {
          selectedIdentity: 'user',
          routeState: 'needsBinding',
          member: null,
          entitlement: null,
        }),
        contractRevision: f.onboarding.REVISION,
        now: f.NOW,
      });
      built.record._id = 'capacity-omitted-session';
      const ctx = f.context(account);
      ctx.record._id = 'capacity-omitted-context';
      const grant = f.deviceGrant(account, built.record._id, 'user', { _id: 'capacity-omitted-grant' });
      await f.db.collection('account_sessions').doc(built.record._id).set({ data: built.record });
      await f.db.collection('account_sessions').doc(ctx.record._id).set({ data: ctx.record });
      await f.db.collection('account_device_grants').doc(grant.row._id).set({ data: grant.row });
      omitted = { sessionToken: built.token, contextToken: ctx.token, grant: grant.row, resumeToken: grant.resumeToken };
    });
    const changed = await f.call('changeAccountPassword', {
      sessionToken: registered.data.sessionToken,
      currentPassword,
      newPassword: f.password('capacity-next'),
      clientRequestId: f.key('capacity-change'),
    });
    f.check(changed.code === 0 && f.rows('accounts')[0].authVersion === 2 && f.rows('accounts')[0].securityVersion === 2, 'VERSION_BUMP');
    const checks = await Promise.all([
      f.call('getContext', { contextToken: contexts[0].token }),
      f.call('getContext', { contextToken: contexts[249].token }),
      f.call('getContext', { contextToken: omitted.contextToken }),
      f.call('switchIdentity', { sessionToken: sessionRecords[0].token, identity: 'user', clientRequestId: f.key('old-session') }),
      f.call('refreshContext', { sessionToken: sessionRecords[249].token, clientRequestId: f.key('old-refresh') }),
      f.call('resumeDevice', { grantId: grants[0].row._id, deviceToken: grants[0].resumeToken, clientRequestId: f.key('bad-resume') }),
    ]);
    f.check(checks.slice(0, 3).every(function (row) { return row.code === 'CONTEXT_EXPIRED'; }), 'ALL_CONTEXT_OLD');
    f.check(checks[3].code === 'UNAUTHORIZED' && checks[4].code === 'UNAUTHORIZED', 'ALL_SESSION_OLD');
    f.check(checks[5].code === 'DEVICE_GRANT_REVOKED', 'GRANT_OLD');
    f.check(omitted && omitted.sessionToken, 'OMITTED_AFTER_SCAN');
  });

  await test('AE-SEC-11', async function () {
    f.reset();
    const phoneE164 = f.phone(101);
    const oldPassword = f.password('legacy-old');
    const legacy = f.legacyFixture({ phoneE164, legacyPassword: oldPassword });
    f.reset(legacy.seed);
    const first = await f.call('passwordLogin', { phoneE164, password: oldPassword });
    f.check(first.code === 0, 'LEGACY_LOGIN');
    const canonical = f.rows('account_credentials').find(function (row) { return row.kind === 'password'; });
    const phoneRow = f.rows('account_credentials').find(function (row) { return row.kind === 'phone'; });
    f.check(canonical && phoneRow.legacyPasswordRevokedAt && phoneRow.password, 'LAZY_MIGRATION');
    const newHash = f.credentials.hashPassword(f.password('canonical-new'), { now: f.NOW });
    await f.db.collection('account_credentials').doc(canonical._id).update({ data: { password: newHash, updatedAt: f.NOW } });
    const oldFallback = await f.call('passwordLogin', { phoneE164, password: oldPassword });
    f.check(oldFallback.code === 'LOGIN_FAILED', 'NO_OLD_HASH_FALLBACK');
    const newLogin = await f.call('passwordLogin', { phoneE164, password: f.password('canonical-new') });
    f.check(newLogin.code === 0, 'CANONICAL_WINS');
  });

  async function recoverAccount() {
    f.reset();
    const oldPassword = f.password('recover-old');
    const newPassword = f.password('recover-new');
    const registered = await f.directUsernameRegistration({ password: oldPassword });
    const phoneE164 = f.phone(111);
    await attachPhone(registered.data.accountId, phoneE164);
    const proof = await f.challenge('recover', phoneE164);
    const recovered = await f.call('recoverPassword', {
      phoneE164,
      challengeId: proof.challengeId,
      code: proof.code,
      newPassword,
      clientRequestId: f.key('recover-password'),
    });
    return { registered, phoneE164, oldPassword, newPassword, recovered };
  }

  await test('AE-SEC-12', async function () {
    const flow = await recoverAccount();
    f.check(flow.recovered.code === 0 && flow.recovered.data.reset === true, 'RECOVER');
    const usernameRow = f.rows('account_credentials').find(function (row) { return row.kind === 'username'; });
    const usernameOld = await f.call('passwordLogin', { loginId: usernameRow.usernameNormalized, password: flow.oldPassword });
    const phoneOld = await f.call('passwordLogin', { loginId: flow.phoneE164, password: flow.oldPassword });
    const usernameNew = await f.call('passwordLogin', { loginId: usernameRow.usernameNormalized, password: flow.newPassword });
    const phoneNew = await f.call('passwordLogin', { loginId: flow.phoneE164, password: flow.newPassword });
    f.check(usernameOld.code === 'LOGIN_FAILED' && phoneOld.code === 'LOGIN_FAILED', 'OLD_PASSWORD_REJECTED');
    f.check(usernameNew.code === 0 && phoneNew.code === 0, 'NEW_PASSWORD_BOTH');
    const currentPhone = flow.phoneE164;
    const replacement = f.phone(112);
    const proof = await verifyChangePhoneByPassword(phoneNew.data.sessionToken, flow.newPassword, replacement);
    const sent = f.smsCapture();
    const code = await sendSecurityCode(phoneNew.data.sessionToken, {
      purpose: 'changePhone',
      newPhoneE164: replacement,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
    });
    const replaced = await f.call('replaceLoginPhone', {
      sessionToken: phoneNew.data.sessionToken,
      newPhoneE164: replacement,
      proofId: proof.data.proofId,
      proofToken: proof.data.proofToken,
      challengeId: code.data.challengeId,
      code: sent[0].code,
      clientRequestId: f.key('replace-after-recover'),
    });
    f.check(replaced.code === 0, 'REPLACE');
    const oldPhoneAfterReplace = await f.call('passwordLogin', { loginId: currentPhone, password: flow.newPassword });
    const newPhoneAfterReplace = await f.call('passwordLogin', { loginId: replacement, password: flow.newPassword });
    f.check(oldPhoneAfterReplace.code === 'LOGIN_FAILED' && newPhoneAfterReplace.code === 0, 'OLD_PHONE_REVOKED');
  });

  await test('AE-SEC-13', async function () {
    f.reset();
    const oldPassword = f.password('unknown-old');
    const newPassword = f.password('unknown-new');
    const registered = await f.directUsernameRegistration({ password: oldPassword });
    const usernameRow = f.rows('account_credentials').find(function (row) { return row.kind === 'username'; });
    const request = {
      sessionToken: registered.data.sessionToken,
      currentPassword: oldPassword,
      newPassword,
      clientRequestId: f.key('unknown-response'),
    };
    const lost = await accountSecurity.changeAccountPassword(f.db, request, f.WX);
    f.check(lost && lost.changed === true, 'COMMITTED_THEN_RESPONSE_LOST');
    const retriedOldSession = await f.call('changeAccountPassword', request);
    f.check(retriedOldSession.code === 'UNAUTHORIZED', 'AUTO_REPLAY_ZERO');
    const oldLogin = await f.call('passwordLogin', { loginId: usernameRow.usernameNormalized, password: oldPassword });
    const newLogin = await f.call('passwordLogin', { loginId: usernameRow.usernameNormalized, password: newPassword });
    f.check(oldLogin.code === 'LOGIN_FAILED' && newLogin.code === 0, 'REAUTH_WITH_NEW_SECRET');
    const state = await f.call('getAccountSecurityState', { sessionToken: newLogin.data.sessionToken });
    f.check(state.code === 0 && state.data.securityVersion === 2, 'READ_STATE_AFTER_REAUTH');
  });

  await test('AE-SEC-14', async function () {
    f.reset();
    const legacy = f.legacyFixture({ phoneE164: f.phone(141) });
    f.reset(legacy.seed);
    const unavailable = await sendSecurityCode(legacy.sessionToken, { purpose: 'securityReauth' });
    f.check(unavailable.code === 'SERVICE_UNAVAILABLE', 'NO_FAKE_SEND');
    f.check(!f.rows('auth_challenges').length && !f.rows('request_keys').length, 'NO_RESERVATION');
    const proof = await verifyProof(legacy.sessionToken, { purpose: 'setPassword', method: 'phoneCode' });
    f.check(proof.code === 'INVALID_PARAM', 'NO_CODE_NO_PROOF');
    f.reset();
    const wechat = f.legacyFixture({ credential: f.wechatCredential('secret-scan') });
    wechat.account._id = 'secret-scan';
    wechat.account.accountId = 'secret-scan';
    wechat.credential.accountId = 'secret-scan';
    wechat.session.accountId = 'secret-scan';
    f.reset(wechat.seed);
    const valid = await verifyProof(wechat.sessionToken, { purpose: 'setPassword', method: 'wechat' });
    f.check(valid.code === 0 && valid.data.proofToken, 'ONE_TIME_SECRET');
    const persisted = JSON.stringify([
      f.rows('auth_challenges'),
      f.rows('request_keys'),
      f.rows('account_sessions'),
    ]);
    f.check(!persisted.includes(valid.data.proofToken), 'PROOF_NOT_PERSISTED');
    const proofRow = f.rows('auth_challenges').find(function (row) { return row._id === valid.data.proofId; });
    f.check(proofRow && /^[a-f0-9]{64}$/.test(proofRow.proofHash) && !Object.prototype.hasOwnProperty.call(proofRow, 'proofToken'), 'HASH_ONLY');
    f.check(!JSON.stringify(valid.data).includes('password') && !JSON.stringify(valid.data).includes('OPENID'), 'NO_SECRET_IN_RESPONSE');
  });

  console.log('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/SMS/DEVICE/C-review NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

run().catch(function () {
  console.error('AE_SECURITY_RUNNER_FAILURE');
  process.exitCode = 1;
});
