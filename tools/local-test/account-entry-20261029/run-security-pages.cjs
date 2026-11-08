'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const pageHarness = require('../jade-v2-1/run-r4-entry-pages');
const { world, page } = pageHarness;
const realNow = Date.now;
const backend = require('../jade-v2-1/run-r4-entry-auth');
const passwordState = require('../../..//cloudfunctions/authAccount/lib/password-state');

const ROOT = path.resolve(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const turn = () => new Promise(resolve => setImmediate(resolve));
const HMAC = 'b'.repeat(64);
const CONSENT = { termsVersion: backend.CONFIG.termsVersion, privacyVersion: backend.CONFIG.privacyVersion };
const results = [];
const cases = [];
const define = (id, title, fn) => cases.push({ id, title, fn });

function resetBackend() {
  backend.reset();
  backend.auth._test.setHmacKey(HMAC);
  backend.auth._test.setSmsSender(null);
}

function registrationFields(identity, overrides) {
  return Object.assign({
    username: 'security_user',
    password: 'Passw0rd!2345',
    identity: identity || 'user',
    personalProfile: { displayName: '安全测试本人', contactPhone: '' },
    identityProfile: identity === 'owner' ? { tenantDisplayName: '安全测试代理' } : { shopName: '安全测试门店', shopAddress: '' },
    registrationConsent: { ...CONSENT },
    clientRequestId: backend.key(),
  }, overrides || {});
}

async function registered(identity) {
  resetBackend();
  const result = await backend.call('registerUsername', registrationFields(identity || 'user'));
  assert.strictEqual(result.code, 0, JSON.stringify(result));
  return result.data;
}

async function completeLegacy(account) {
  const selected = await backend.call('selectEntryIdentity', {
    sessionToken: account.sessionToken,
    identity: 'user',
    expectedOnboardingVersion: 1,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(selected.code, 0, JSON.stringify(selected));
  const completed = await backend.call('completeIdentityProfile', {
    sessionToken: account.sessionToken,
    identity: 'user',
    personalProfile: { displayName: 'legacy安全本人', contactPhone: '' },
    identityProfile: { shopName: 'legacy门店', shopAddress: '' },
    expectedPersonalVersion: 1,
    expectedOnboardingVersion: 2,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(completed.code, 0, JSON.stringify(completed));
  return account;
}

async function legacyBase(method) {
  resetBackend();
  return completeLegacy(await backend.newAccount(method || 'wechat'));
}

function accountRow(accountId) {
  return backend.rows('accounts').find(row => row._id === accountId || row.accountId === accountId);
}

function sessionRows(accountId) {
  return backend.rows('account_sessions').filter(row => row.accountId === accountId);
}

async function addPhone(accountId, phone, options) {
  const id = passwordState.phoneRecordId(phone);
  const now = Date.now();
  await backend.db.collection('account_credentials').doc(id).set({
    data: {
      credentialId: id,
      accountId,
      kind: 'phone',
      phoneE164: phone,
      verifiedAt: now,
      status: 'active',
      ...(options && options.password ? { password: options.password } : {}),
      createdAt: now,
      updatedAt: now,
    },
  });
  await backend.db.collection('accounts').doc(accountId).update({
    data: { phoneCredentialId: id, credentialVersion: 2, updatedAt: now },
  });
  return id;
}

function installSender() {
  const sent = [];
  backend.auth._test.setSmsSender(async (phone, code, purpose) => {
    sent.push({ phone, code, purpose });
  });
  return sent;
}

async function getState(sessionToken) {
  return backend.call('getAccountSecurityState', { sessionToken });
}

async function verify(token, purpose, method, fields) {
  return backend.call('verifyAccountControl', Object.assign({
    sessionToken: token,
    purpose,
    method,
    clientRequestId: backend.key(),
  }, fields || {}));
}

async function sendSecurity(token, purpose, fields) {
  return backend.call('sendCode', Object.assign({
    sessionToken: token,
    purpose,
    clientRequestId: backend.key(),
  }, fields || {}));
}

async function changePhoneProof(token, phone, currentPassword) {
  const proof = await verify(token, 'changePhone', 'password', {
    currentPassword: currentPassword || 'Passw0rd!2345',
    newPhoneE164: phone,
  });
  assert.strictEqual(proof.code, 0, JSON.stringify(proof));
  return proof.data;
}

async function sendChangeCode(token, phone, proof) {
  const sent = installSender();
  const challenge = await sendSecurity(token, 'changePhone', {
    newPhoneE164: phone,
    proofId: proof.proofId,
    proofToken: proof.proofToken,
  });
  assert.strictEqual(challenge.code, 0, JSON.stringify(challenge));
  assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].phone, phone);
  return { challenge: challenge.data, code: sent[0].code };
}

function securityWorld(handler, authOverrides) {
  const s = world();
  const accountEntryFile = path.join(ROOT, 'utils/account-entry.js');
  delete require.cache[require.resolve(accountEntryFile)];
  s.app.globalData.auth = Object.assign({
    sessionToken: 'local-security-session',
    accountId: 'local-security-account',
    accountRef: 'local-security-account',
    contractRevision: '2.1-r4',
    entryFoundation: false,
    identity: 'user',
    selectedIdentity: 'user',
    nextIdentity: 'user',
    routeState: 'ready',
  }, authOverrides || {});
  s.handler = handler;
  return s;
}

function validSecurityState(overrides) {
  return Object.assign({
    contractRevision: 'ae-20261029-v1',
    username: 'security_user',
    usernameSet: true,
    passwordSet: true,
    phoneCredentialBound: false,
    maskedCredentialPhone: null,
    securityVersion: 1,
    allowedProofMethods: ['password', 'wechat', 'phoneCode'],
  }, overrides || {});
}

async function runCase(id, title, fn) {
  try {
    const note = await fn();
    results.push({ id, title, status: 'PASS', layer: 'L', note: note || 'L=PASS; P/W/ANDROID/IPHONE/CLOUD/C=NOT_RUN' });
  } catch (error) {
    results.push({ id, title, status: 'FAIL', layer: 'L', error: error && (error.stack || error.message) || String(error) });
  }
}

define('AE-SEC-01', '无手机但有canonical密码状态独立', async () => {
  const account = await registered('user');
  const state = await getState(account.sessionToken);
  assert.strictEqual(state.code, 0, JSON.stringify(state));
  assert.strictEqual(state.data.usernameSet, true);
  assert.strictEqual(state.data.username, 'security_user');
  assert.strictEqual(state.data.passwordSet, true);
  assert.strictEqual(state.data.phoneCredentialBound, false);
  assert.strictEqual(state.data.maskedCredentialPhone, null);
  return '真实本地B模块：username/password独立为true，phone=false';
});

define('AE-SEC-02', '旧密码改密正确成功错误零改且别名共享', async () => {
  const account = await registered('user');
  const wrong = await backend.call('changeAccountPassword', {
    sessionToken: account.sessionToken,
    currentPassword: 'WrongPass!2345',
    newPassword: 'NewPassw0rd!45',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(wrong.code, 'AUTH_FAILED');
  const changed = await backend.call('changeAccountPassword', {
    sessionToken: account.sessionToken,
    currentPassword: 'Passw0rd!2345',
    newPassword: 'NewPassw0rd!45',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(changed.code, 0, JSON.stringify(changed));
  const oldLogin = await backend.call('passwordLogin', { loginId: 'security_user', password: 'Passw0rd!2345' });
  const newLogin = await backend.call('passwordLogin', { loginId: 'security_user', password: 'NewPassw0rd!45' });
  assert.strictEqual(oldLogin.code, 'LOGIN_FAILED');
  assert.strictEqual(newLogin.code, 0);
  return '错误旧密码零改；canonical唯一新密码，旧hash不复活';
});

define('AE-SEC-03', '首次设密需本人证明，设备续登录不足', async () => {
  const account = await legacyBase('wechat');
  const before = await getState(account.sessionToken);
  assert.strictEqual(before.data.passwordSet, false);
  assert(before.data.allowedProofMethods.includes('wechat'));
  const noProof = await backend.call('setAccountPassword', {
    sessionToken: account.sessionToken,
    newPassword: 'FirstPass!2345',
    proofId: 'forged',
    proofToken: 'forged',
    username: 'legacy_user',
    clientRequestId: backend.key(),
  });
  assert.notStrictEqual(noProof.code, 0);
  const proof = await verify(account.sessionToken, 'setPassword', 'wechat');
  assert.strictEqual(proof.code, 0, JSON.stringify(proof));
  const set = await backend.call('setAccountPassword', {
    sessionToken: account.sessionToken,
    newPassword: 'FirstPass!2345',
    proofId: proof.data.proofId,
    proofToken: proof.data.proofToken,
    username: 'legacy_user',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(set.code, 0, JSON.stringify(set));
  return '伪造proof拒绝；微信控制证明后首设成功';
});

define('AE-SEC-04', '无手机无用户名首设必须创建唯一用户名', async () => {
  const account = await legacyBase('wechat');
  const proof = await verify(account.sessionToken, 'setPassword', 'wechat');
  assert.strictEqual(proof.code, 0);
  const missing = await backend.call('setAccountPassword', {
    sessionToken: account.sessionToken,
    newPassword: 'FirstPass!2345',
    proofId: proof.data.proofId,
    proofToken: proof.data.proofToken,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(missing.code, 'INVALID_PARAM');
  const proof2 = await verify(account.sessionToken, 'setPassword', 'wechat');
  const ok = await backend.call('setAccountPassword', {
    sessionToken: account.sessionToken,
    newPassword: 'FirstPass!2345',
    proofId: proof2.data.proofId,
    proofToken: proof2.data.proofToken,
    username: 'legacy_unique',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(ok.code, 0, JSON.stringify(ok));
  const login = await backend.call('passwordLogin', { loginId: 'legacy_unique', password: 'FirstPass!2345' });
  assert.strictEqual(login.code, 0, JSON.stringify(login));
  const state = await getState(login.data.sessionToken);
  assert.strictEqual(state.data.usernameSet, true);
  assert.strictEqual(state.data.passwordSet, true);
  return '无登录名首设拒绝；补唯一用户名后成功';
});

define('AE-SEC-05', 'proof账号/来源/用途/新号/版本绑定且不能当session', async () => {
  const a = await registered('user');
  const target = '+8613900139000';
  const proof = await changePhoneProof(a.sessionToken, target);

  const asSession = await backend.call('getAccountSecurityState', { sessionToken: proof.proofToken });
  assert.strictEqual(asSession.code, 'UNAUTHORIZED');

  const sourceBefore = backend.WX;
  backend.setWX({ ...sourceBefore, OPENID: 'different-security-source' });
  const crossSource = await getState(a.sessionToken);
  assert.strictEqual(crossSource.code, 'UNAUTHORIZED');
  backend.setWX(sourceBefore);

  const b = await completeLegacy(await backend.newAccount('wechat'));
  const crossAccount = await backend.call('setAccountPassword', {
    sessionToken: b.sessionToken,
    newPassword: 'CrossPass!2345',
    proofId: proof.proofId,
    proofToken: proof.proofToken,
    username: 'cross_account',
    clientRequestId: backend.key(),
  });
  assert.notStrictEqual(crossAccount.code, 0);

  installSender();
  const wrongTarget = await sendSecurity(a.sessionToken, 'changePhone', {
    newPhoneE164: '+8613700137000',
    proofId: proof.proofId,
    proofToken: proof.proofToken,
  });
  assert.strictEqual(wrongTarget.code, 'AUTH_FAILED');

  const changed = await backend.call('changeAccountPassword', {
    sessionToken: a.sessionToken,
    currentPassword: 'Passw0rd!2345',
    newPassword: 'VersionPass!2345',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(changed.code, 0);
  const staleVersion = await sendSecurity(a.sessionToken, 'changePhone', {
    newPhoneE164: target,
    proofId: proof.proofId,
    proofToken: proof.proofToken,
  });
  assert.notStrictEqual(staleVersion.code, 0);
  return 'proof当session/换源/换账号/换目标/改安全版本均拒绝';
});

define('AE-SEC-06', 'proof与验证码过期/已用/五次错码', async () => {
  const legacy = await legacyBase('wechat');
  const proof = await verify(legacy.sessionToken, 'setPassword', 'wechat');
  assert.strictEqual(proof.code, 0);
  backend.setTime(backend.NOW + 300000);
  const expired = await backend.call('setAccountPassword', {
    sessionToken: legacy.sessionToken,
    newPassword: 'ExpiredPass!2345',
    proofId: proof.data.proofId,
    proofToken: proof.data.proofToken,
    username: 'expired_user',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(expired.code, 'PROOF_EXPIRED');

  resetBackend();
  const account = await registered('user');
  const target = '+8613600136000';
  const phoneProof = await changePhoneProof(account.sessionToken, target);
  const change = await sendChangeCode(account.sessionToken, target, phoneProof);
  for (let i = 0; i < 5; i += 1) {
    const wrong = await backend.call('replaceLoginPhone', {
      sessionToken: account.sessionToken,
      newPhoneE164: target,
      proofId: phoneProof.proofId,
      proofToken: phoneProof.proofToken,
      challengeId: change.challenge.challengeId,
      code: '000000',
      clientRequestId: backend.key(),
    });
    assert.strictEqual(wrong.code, 'AUTH_FAILED');
  }
  const locked = await backend.call('replaceLoginPhone', {
    sessionToken: account.sessionToken,
    newPhoneE164: target,
    proofId: phoneProof.proofId,
    proofToken: phoneProof.proofToken,
    challengeId: change.challenge.challengeId,
    code: change.code,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(locked.code, 'AUTH_FAILED');
  const challenge = backend.rows('auth_challenges').find(row => row._id === change.challenge.challengeId);
  assert.strictEqual(challenge.attempts, 5);
  return 'proof 5分钟过期；新号验证码5次错后连正确码也拒绝';
});

define('AE-SEC-07', '换绑事务撤销旧号并启用新号', async () => {
  const account = await registered('user');
  const oldPhone = '+8613500135000';
  const newPhone = '+8613400134000';
  const oldId = await addPhone(account.accountId, oldPhone);
  const proof = await changePhoneProof(account.sessionToken, newPhone);
  const change = await sendChangeCode(account.sessionToken, newPhone, proof);
  const replaced = await backend.call('replaceLoginPhone', {
    sessionToken: account.sessionToken,
    newPhoneE164: newPhone,
    proofId: proof.proofId,
    proofToken: proof.proofToken,
    challengeId: change.challenge.challengeId,
    code: change.code,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(replaced.code, 0, JSON.stringify(replaced));
  const oldRow = backend.rows('account_credentials').find(row => row._id === oldId);
  const newRow = backend.rows('account_credentials').find(row => row.kind === 'phone' && row.phoneE164 === newPhone);
  assert(oldRow.deleted === true && oldRow.status === 'revoked');
  assert(newRow && newRow.status === 'active' && !newRow.deleted);
  const oldLogin = await backend.call('passwordLogin', { loginId: oldPhone, password: 'Passw0rd!2345' });
  const newLogin = await backend.call('passwordLogin', { loginId: newPhone, password: 'Passw0rd!2345' });
  assert.strictEqual(oldLogin.code, 'LOGIN_FAILED');
  assert.strictEqual(newLogin.code, 0);
  return '旧phone credential revoked/deleted；新号可用原canonical密码';
});

define('AE-SEC-08', '目标号占用事务不改原绑定', async () => {
  const a = await registered('user');
  const oldPhone = '+8613300133000';
  const target = '+8613200132000';
  await addPhone(a.accountId, oldPhone);
  const proof = await changePhoneProof(a.sessionToken, target);
  const change = await sendChangeCode(a.sessionToken, target, proof);
  const b = await backend.newAccount('wechat');
  await addPhone(b.accountId, target);
  const conflict = await backend.call('replaceLoginPhone', {
    sessionToken: a.sessionToken,
    newPhoneE164: target,
    proofId: proof.proofId,
    proofToken: proof.proofToken,
    challengeId: change.challenge.challengeId,
    code: change.code,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(conflict.code, 'PHONE_ALREADY_BOUND');
  const oldRow = backend.rows('account_credentials').find(row => row.kind === 'phone' && row.phoneE164 === oldPhone);
  const targetRows = backend.rows('account_credentials').filter(row => row.kind === 'phone' && row.phoneE164 === target && !row.deleted);
  assert(oldRow && oldRow.status === 'active' && !oldRow.deleted);
  assert.strictEqual(targetRows.length, 1);
  assert.strictEqual(targetRows[0].accountId, b.accountId);
  return '目标占用不抢绑/不合并；A原号保持';
});

define('AE-SEC-09', '验证码用途隔离', async () => {
  const account = await registered('user');
  const wrong = await backend.challenge('entry');
  const session = sessionRows(account.accountId)[0];
  const sourceHash = backend.pc.sourceHashOf(backend.pc.sourceScopeOf({
    transportOpenId: backend.WX.OPENID,
    appId: backend.WX.APPID,
    environmentId: backend.WX.ENV,
  }));
  await backend.db.collection('auth_challenges').doc(wrong.challengeId).update({
    data: {
      purpose: 'entry',
      accountId: account.accountId,
      sourceSessionId: session._id,
      sourceHash,
      authVersion: accountRow(account.accountId).authVersion,
      securityVersion: 1,
    },
  });
  const verified = await backend.call('verifyAccountControl', {
    sessionToken: account.sessionToken,
    purpose: 'changePhone',
    method: 'phoneCode',
    challengeId: wrong.challengeId,
    code: wrong.code,
    newPhoneE164: '+8613100131000',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(verified.code, 'AUTH_FAILED');
  assert.strictEqual(backend.rows('auth_challenges').filter(row => row.kind === 'proof').length, 0);
  return 'entry用途码不能消费为securityReauth/changePhone';
});

define('AE-SEC-10', '250旧session/grant按权威版本撤销', async () => {
  const account = await registered('user');
  for (let i = 0; i < 250; i += 1) {
    const id = 'old-session-' + i;
    await backend.db.collection('account_sessions').doc(id).set({
      data: { kind: 'session', accountId: account.accountId, authVersion: 1, securityVersion: 1, expiresAt: backend.NOW + 3600000, revokedAt: null },
    });
    const grantId = 'old-grant-' + i;
    await backend.db.collection('account_device_grants').doc(grantId).set({
      data: { accountId: account.accountId, status: 'active', securityVersion: 1, revokedAt: null, createdAt: backend.NOW },
    });
  }
  const changed = await backend.call('changeAccountPassword', {
    sessionToken: account.sessionToken,
    currentPassword: 'Passw0rd!2345',
    newPassword: 'BulkPassw0rd!45',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(changed.code, 0, JSON.stringify(changed));
  const sessionRowsAfter = backend.rows('account_sessions').filter(row => row._id.indexOf('old-session-') === 0);
  const grantRowsAfter = backend.rows('account_device_grants').filter(row => row._id.indexOf('old-grant-') === 0);
  assert.strictEqual(sessionRowsAfter.length, 250);
  assert.strictEqual(grantRowsAfter.length, 250);
  assert(sessionRowsAfter.every(row => Number(row.revokedAt) > 0));
  assert(grantRowsAfter.every(row => row.status === 'revoked' && Number(row.revokedAt) > 0));
  assert.strictEqual(accountRow(account.accountId).securityVersion, 2);
  return '本地250条全部撤销；不宣称真实云容量P1关闭';
});

define('AE-SEC-11', 'legacy phone.password懒迁移后不回退旧hash', async () => {
  const legacy = await legacyBase('phoneCode');
  const phoneId = passwordState.phoneRecordId(backend.phone);
  const oldPassword = 'LegacyPass!2345';
  await backend.db.collection('account_credentials').doc(phoneId).update({
    data: { password: passwordState.hashNewPassword(oldPassword, Date.now()) },
  });
  const login = await backend.call('passwordLogin', {
    phoneE164: backend.phone,
    password: oldPassword,
  });
  assert.strictEqual(login.code, 0, JSON.stringify(login));
  const canonical = await passwordState.readCanonical(backend.db, legacy.accountId);
  assert(canonical && passwordState.verifyVerifier(oldPassword, canonical.password));
  backend.auth._test.setHmacKey(HMAC);
  const changed = await backend.call('changeAccountPassword', {
    sessionToken: login.data.sessionToken,
    currentPassword: oldPassword,
    newPassword: 'MigratedPass!45',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(changed.code, 0, JSON.stringify(changed));
  const oldAfter = await backend.call('passwordLogin', { phoneE164: backend.phone, password: oldPassword });
  const newAfter = await backend.call('passwordLogin', { phoneE164: backend.phone, password: 'MigratedPass!45' });
  assert.strictEqual(oldAfter.code, 'LOGIN_FAILED');
  assert.strictEqual(newAfter.code, 0);
  return '首次成功懒迁移canonical；改密后旧phone.password明确不回退';
});

define('AE-SEC-12', '换绑后找回使用户名与新手机两别名一致', async () => {
  const account = await registered('user');
  const oldPhone = '+8613000130000';
  const newPhone = backend.phone;
  await addPhone(account.accountId, oldPhone);
  const proof = await changePhoneProof(account.sessionToken, newPhone);
  const change = await sendChangeCode(account.sessionToken, newPhone, proof);
  const replaced = await backend.call('replaceLoginPhone', {
    sessionToken: account.sessionToken,
    newPhoneE164: newPhone,
    proofId: proof.proofId,
    proofToken: proof.proofToken,
    challengeId: change.challenge.challengeId,
    code: change.code,
    clientRequestId: backend.key(),
  });
  assert.strictEqual(replaced.code, 0);

  const recover = await backend.challenge('recover');
  const reset = await backend.call('recoverPassword', {
    phoneE164: recover.phoneE164,
    challengeId: recover.challengeId,
    code: recover.code,
    newPassword: 'RecoveredPass!45',
    clientRequestId: backend.key(),
  });
  assert.strictEqual(reset.code, 0, JSON.stringify(reset));
  const byName = await backend.call('passwordLogin', { loginId: 'security_user', password: 'RecoveredPass!45' });
  const byNewPhone = await backend.call('passwordLogin', { phoneE164: newPhone, password: 'RecoveredPass!45' });
  const byOldPhone = await backend.call('passwordLogin', { phoneE164: oldPhone, password: 'RecoveredPass!45' });
  assert.strictEqual(byName.code, 0);
  assert.strictEqual(byNewPhone.code, 0);
  assert.strictEqual(byOldPhone.code, 'LOGIN_FAILED');
  return '用户名/新手机只用新密码；已撤销旧手机不能登录';
});

define('AE-SEC-13', '改密未知结果不自动重发并转重新认证', async () => {
  const state = validSecurityState();
  const s = securityWorld(data => {
    if (data.action === 'getAccountSecurityState') return s.ok(state);
    if (data.action === 'changeAccountPassword') return s.fail('NETWORK_ERROR');
    return s.fail('SERVICE_UNAVAILABLE');
  });
  const p = page(s, 'pages/account/security/security.js');
  await p.ready;
  p.onOpenChangePassword();
  for (const [field, value] of Object.entries({ currentPassword: 'Passw0rd!2345', newPassword: 'NewPassw0rd!45', passwordRepeat: 'NewPassw0rd!45' })) {
    p.onInput({ currentTarget: { dataset: { field } }, detail: { value } });
  }
  await p.submitChangePassword();
  assert.strictEqual(s.count('changeAccountPassword'), 1);
  assert.strictEqual(p.data.reauthRequired, true);
  assert(p.data.errorMessage.includes('不会自动重发'));
  assert.strictEqual(s.nav.length, 0);
  p.onInput({ currentTarget: { dataset: { field: 'currentPassword' } }, detail: { value: 'Passw0rd!2345' } });
  p.onInput({ currentTarget: { dataset: { field: 'newPassword' } }, detail: { value: 'NewPassw0rd!45' } });
  p.onInput({ currentTarget: { dataset: { field: 'passwordRepeat' } }, detail: { value: 'NewPassw0rd!45' } });
  await p.submitChangePassword();
  assert.strictEqual(s.count('changeAccountPassword'), 1);
  return 'NETWORK_ERROR后写请求仍为1；同页需先重新认证';
});

define('AE-SEC-14', '真实sender为空且proof/密码/验证码不落data/存储/日志', async () => {
  const account = await registered('user');
  const noSender = await sendSecurity(account.sessionToken, 'securityReauth');
  assert.strictEqual(noSender.code, 'SERVICE_UNAVAILABLE');
  assert.strictEqual(backend.rows('auth_challenges').length, 0);

  const state = validSecurityState({ phoneCredentialBound: true, maskedCredentialPhone: '+86138****0000', allowedProofMethods: ['password', 'phoneCode'] });
  const s = securityWorld(data => data.action === 'getAccountSecurityState' ? s.ok(state) : s.fail('SERVICE_UNAVAILABLE'));
  const p = page(s, 'pages/account/security/security.js');
  await p.ready;
  p._proof = { proofId: 'private-proof-id', proofToken: 'private-proof-token' };
  p._secrets = { currentPassword: 'PrivatePass!234', newPassword: 'OtherPass!2345', passwordRepeat: 'OtherPass!2345', controlCode: '123456', setPasswordCode: '', changePhoneCode: '' };
  const beforeData = JSON.stringify(p.data);
  assert(!beforeData.includes('PrivatePass') && !beforeData.includes('123456') && !beforeData.includes('private-proof'));
  assert(!JSON.stringify([...s.storage]).includes('PrivatePass'));
  p.onHide();
  assert.strictEqual(p._proof, null);
  assert.deepStrictEqual(Object.values(p._secrets), ['', '', '', '', '', '']);
  const source = read('pages/account/security/security.js');
  assert(!source.includes('setStorageSync') && !source.includes('console.log'));
  return 'sender空=NO SEND；页面私有秘密在onHide清空且不进入data/storage/route/log';
});

(async function main() {
  for (const item of cases) await runCase(item.id, item.title, item.fn);
  for (const result of results) {
    if (result.status === 'PASS') console.log('PASS ' + result.id + ' ' + result.title + ' | ' + result.note);
    else console.log('FAIL ' + result.id + ' ' + result.title + ' :: ' + result.error);
  }
  const fail = results.filter(result => result.status === 'FAIL').length;
  const deferred = results.filter(result => result.status === 'DEFERRED').length;
  console.log(JSON.stringify({
    suite: 'A02_SECURITY_PAGES',
    total: results.length,
    pass: results.length - fail - deferred,
    fail,
    deferred,
    required: ['AE-SEC-01','AE-SEC-02','AE-SEC-03','AE-SEC-04','AE-SEC-05','AE-SEC-06','AE-SEC-07',
      'AE-SEC-08','AE-SEC-09','AE-SEC-10','AE-SEC-11','AE-SEC-12','AE-SEC-13','AE-SEC-14'],
    notVerified: ['P','W','ANDROID','IPHONE','CLOUD','C'],
    results,
  }));
  Date.now = realNow;
  process.exit(fail ? 1 : 0);
})().catch(error => {
  Date.now = realNow;
  console.error(error && error.stack || error);
  process.exit(1);
});
