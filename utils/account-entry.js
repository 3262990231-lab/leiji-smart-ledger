'use strict';

const { call } = require('./cloud');
const session = require('./session-state');

const REVISION = 'ae-20261108-v1';
const LEGACY_REVISION = 'ae-20261029-v1';
const USERNAME_PATTERN_SOURCE = '^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$';
const USERNAME_PATTERN = new RegExp(USERNAME_PATTERN_SOURCE);
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 64;

function contractError(message) {
  return Object.assign(new Error(message || '账号服务响应不完整，请稍后重试'), { code: 'CONTRACT_MISSING' });
}

function phoneE164(value) {
  const text = String(value || '').trim();
  return /^1\d{10}$/.test(text) ? '+86' + text : '';
}

function normalizeUsername(value) {
  const text = String(value || '').trim();
  return USERNAME_PATTERN.test(text) ? text.toLowerCase() : '';
}

function consentOf(options) {
  const terms = options && options.terms;
  if (!terms || terms.available !== true || typeof terms.termsVersion !== 'string' || !terms.termsVersion ||
      typeof terms.privacyVersion !== 'string' || !terms.privacyVersion ||
      typeof terms.termsText !== 'string' || !terms.termsText.trim() ||
      typeof terms.privacyText !== 'string' || !terms.privacyText.trim()) {
    throw Object.assign(new Error('正式服务条款或隐私政策暂不可用'), { code: 'REGISTRATION_UNAVAILABLE' });
  }
  const methods = options && options.methods;
  if (!methods || !['wechatPhone', 'phoneCode'].some(key => methods[key] && methods[key].available === true)) {
    throw Object.assign(new Error('新账号注册方式暂不可用'), { code: 'REGISTRATION_UNAVAILABLE' });
  }
  return { termsVersion: terms.termsVersion, privacyVersion: terms.privacyVersion };
}

function validateRegistrationOptions(value) {
  if (!value || value.contractRevision !== REVISION || !value.terms || !value.methods ||
      typeof value.terms.available !== 'boolean' || !value.methods.wechatPhone || !value.methods.phoneCode || !value.methods.wechat ||
      typeof value.methods.wechatPhone.available !== 'boolean' || typeof value.methods.phoneCode.available !== 'boolean' ||
      typeof value.methods.wechat.available !== 'boolean') {
    throw contractError('注册配置响应不完整');
  }
  return value;
}

async function getRegistrationOptions() {
  return validateRegistrationOptions(await call('authAccount', { schemaVersion: 2, action: 'getRegistrationOptions' }));
}

function validateProfile(identity, personalProfile, identityProfile) {
  if (!['user', 'owner'].includes(identity) || !personalProfile || !identityProfile) {
    throw Object.assign(new Error('请完整填写本人资料和身份资料'), { code: 'INVALID_PARAM' });
  }
  const personalKeys = Object.keys(personalProfile).sort();
  if (JSON.stringify(personalKeys) !== JSON.stringify(['contactPhone', 'displayName'])) throw contractError('本人资料字段不正确');
  const identityKeys = Object.keys(identityProfile).sort();
  const expected = identity === 'user' ? ['shopAddress', 'shopName'] : ['tenantDisplayName'];
  if (JSON.stringify(identityKeys) !== JSON.stringify(expected)) throw contractError('身份资料字段不正确');
}

function registrationPayload(input, consent, clientRequestId) {
  const username = normalizeUsername(input && input.username);
  if (!username) throw Object.assign(new Error('用户名需 2—24 位，仅含中文、字母、数字和下划线'), { code: 'USERNAME_INVALID' });
  const password = input && input.password;
  const length = Array.from(typeof password === 'string' ? password : '').length;
  if (length < PASSWORD_MIN || length > PASSWORD_MAX) {
    throw Object.assign(new Error('密码需 6—64 个字符'), { code: 'INVALID_PARAM' });
  }
  validateProfile(input.identity, input.personalProfile, input.identityProfile);
  return {
    username,
    password,
    identity: input.identity,
    personalProfile: input.personalProfile,
    identityProfile: input.identityProfile,
    registrationConsent: consent,
    clientRequestId,
  };
}

async function registerUsername(input, options) {
  const payload = registrationPayload(input, consentOf(options), session.requestId());
  const sentLocalMs = Date.now();
  const result = await call('authAccount', Object.assign({ schemaVersion: 2, action: 'registerUsername' }, payload));
  return session.adoptRegisteredAccount(result, sentLocalMs);
}

async function completeRegistration(input, options) {
  const auth = session.authState();
  if (!auth.sessionToken) throw Object.assign(new Error('注册会话已失效，请重新验证'), { code: 'UNAUTHORIZED' });
  const payload = registrationPayload(input, consentOf(options), session.requestId());
  const epoch = session.capture().generation;
  const result = await call('authAccount', Object.assign({
    schemaVersion: 2,
    action: 'completeRegistration',
    sessionToken: auth.sessionToken,
    expectedOnboardingVersion: auth.onboardingVersion,
    expectedPersonalVersion: auth.personalProfileVersion,
  }, payload));
  return session.applyCompletedRegistration(result, epoch);
}

function validateSecurityState(value) {
  if (!value || ![REVISION, LEGACY_REVISION].includes(value.contractRevision) || typeof value.usernameSet !== 'boolean' ||
      typeof value.passwordSet !== 'boolean' || typeof value.phoneCredentialBound !== 'boolean' ||
      !Number.isSafeInteger(value.securityVersion) || value.securityVersion < 1 ||
      !Array.isArray(value.allowedProofMethods) ||
      value.allowedProofMethods.some(method => !['password', 'wechat', 'phoneCode'].includes(method)) ||
      new Set(value.allowedProofMethods).size !== value.allowedProofMethods.length ||
      value.usernameSet && (typeof value.username !== 'string' || !value.username) ||
      !value.usernameSet && value.username !== null ||
      value.phoneCredentialBound && (typeof value.maskedCredentialPhone !== 'string' || value.maskedCredentialPhone.indexOf('*') === -1) ||
      !value.phoneCredentialBound && value.maskedCredentialPhone !== null) {
    throw contractError('账号安全状态响应不完整');
  }
  return value;
}

async function getAccountSecurityState() {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  return validateSecurityState(await call('authAccount', { schemaVersion: 2, action: 'getAccountSecurityState', sessionToken: token }));
}

async function verifyAccountControl(fields) {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  const allowed = ['purpose', 'method', 'currentPassword', 'challengeId', 'code', 'newPhoneE164'];
  if (!fields || Object.keys(fields).some(key => !allowed.includes(key)) || !['setPassword', 'changePhone'].includes(fields.purpose) ||
      !['password', 'wechat', 'phoneCode'].includes(fields.method)) throw contractError('身份核验请求不正确');
  const value = await call('authAccount', Object.assign({ schemaVersion: 2, action: 'verifyAccountControl', sessionToken: token,
    clientRequestId: session.requestId() }, fields));
  if (!value || ![REVISION, LEGACY_REVISION].includes(value.contractRevision) || typeof value.proofId !== 'string' || !value.proofId ||
      typeof value.proofToken !== 'string' || !value.proofToken || !Number.isSafeInteger(value.expiresAt) || value.expiresAt <= 0) {
    throw contractError('身份核验结果不完整');
  }
  return value;
}

function validateSecurityWrite(value, allowUnchanged) {
  if (!value || ![REVISION, LEGACY_REVISION].includes(value.contractRevision) || typeof value.changed !== 'boolean' ||
      typeof value.requiresReauthentication !== 'boolean' || !Number.isSafeInteger(value.securityVersion) || value.securityVersion < 1 ||
      allowUnchanged && value.changed === false && value.unchanged !== true) throw contractError('安全写结果不完整');
  return value;
}

async function setAccountPassword(fields) {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  const value = await call('authAccount', Object.assign({ schemaVersion: 2, action: 'setAccountPassword', sessionToken: token,
    clientRequestId: session.requestId() }, fields));
  return validateSecurityWrite(value, false);
}

async function changeAccountPassword(fields) {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  const value = await call('authAccount', Object.assign({ schemaVersion: 2, action: 'changeAccountPassword', sessionToken: token,
    clientRequestId: session.requestId() }, fields));
  return validateSecurityWrite(value, false);
}

async function replaceLoginPhone(fields) {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  const value = await call('authAccount', Object.assign({ schemaVersion: 2, action: 'replaceLoginPhone', sessionToken: token,
    clientRequestId: session.requestId() }, fields));
  return validateSecurityWrite(value, true);
}

async function changeLoginPhone(phoneToken) {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  if (typeof phoneToken !== 'string' || phoneToken.length < 8) throw contractError('手机号授权凭证不完整');
  const value = await call('authAccount', { schemaVersion: 2, action: 'changeLoginPhone', sessionToken: token,
    phoneToken: phoneToken, clientRequestId: session.requestId() });
  if (!value || value.contractRevision !== REVISION || typeof value.changed !== 'boolean' ||
      typeof value.requiresReauthentication !== 'boolean' || !Number.isSafeInteger(value.securityVersion) || value.securityVersion < 1 ||
      typeof value.maskedCredentialPhone !== 'string' || value.maskedCredentialPhone.indexOf('*') === -1 ||
      value.changed === false && value.unchanged !== true) throw contractError('手机号更换结果不完整');
  return value;
}

async function sendSecurityCode(fields) {
  const token = session.authState().sessionToken;
  session.assertSecuritySession(token);
  const purpose = fields && fields.purpose;
  if (!['securityReauth', 'changePhone'].includes(purpose)) throw contractError('验证码用途不正确');
  const allowed = purpose === 'securityReauth' ? ['purpose'] : ['purpose', 'newPhoneE164', 'proofId', 'proofToken'];
  if (Object.keys(fields).some(key => !allowed.includes(key))) throw contractError('验证码请求不正确');
  const value = await call('authAccount', Object.assign({ schemaVersion: 2, action: 'sendCode', sessionToken: token,
    clientRequestId: session.requestId() }, fields));
  if (!value || typeof value.challengeId !== 'string' || !value.challengeId ||
      !Number.isSafeInteger(value.retryAfterSeconds) || value.retryAfterSeconds < 1) throw contractError('验证码发送结果不完整');
  return value;
}

function errorText(error, fallback) {
  const code = error && error.code;
  const messages = {
    USERNAME_INVALID: '用户名需 2—24 位，仅含中文、字母、数字和下划线',
    USERNAME_TAKEN: '用户名已被使用，请换一个',
    SOURCE_ACCOUNT_EXISTS: '当前微信已经注册过账号，请返回登录',
    CONTACT_PHONE_TAKEN: '该联系手机已经绑定其他账号，不能重复注册',
    UPGRADE_REQUIRED: '请关闭页面后使用新版登录入口',
    ALREADY_COMPLETED: '注册资料已完成，请重新登录核实',
    PASSWORD_ALREADY_SET: '当前账号已经设置密码',
    PASSWORD_NOT_SET: '当前账号尚未设置密码',
    REAUTH_REQUIRED: '请重新核验本人身份',
    PROOF_EXPIRED: '身份核验已失效，请重新核验',
    CONSENT_REQUIRED: '请先阅读并同意正式服务条款与隐私政策',
    REGISTRATION_UNAVAILABLE: '正式服务条款或注册配置暂不可用',
    PHONE_ALREADY_BOUND: '该手机号无法用于当前账号，不会合并账号',
    ACCOUNT_LINK_CONFLICT: '手机号和当前微信已分别属于不同账号，系统不会自动合并；请使用原登录方式或联系管理员',
    PROFILE_REQUIRED: '请先完善个人称呼和门店资料',
    PAYMENT_NOT_ENABLED: '微信支付尚未配置；未发起扣款',
    PAYMENT_MISMATCH: '支付金额或付款微信与订单不一致，未确认成功',
    AUTH_RESULT_UNKNOWN: '操作结果尚未确认，请重新认证后读取账号状态；本次不会自动重发',
    VERSION_CONFLICT: '资料版本已变化，请重新读取后再提交',
    SERVICE_UNAVAILABLE: '所需服务暂不可用，请稍后重试',
    RATE_LIMITED: '操作过于频繁，请按提示时间后重试',
    NETWORK_ERROR: '网络结果未确认，请重新认证后读取状态；本次不会自动重发',
    UNAUTHORIZED: '登录状态已失效，请重新验证',
    AUTH_FAILED: '身份核验未通过，请核对本次输入',
    SERVICE_UNAVAILABLE: '当前入口已停用，请在个人资料页验证手机号',
  };
  return messages[code] || fallback || (error && error.message) || '操作失败，请稍后重试';
}

module.exports = {
  REVISION,
  phoneE164,
  normalizeUsername,
  consentOf,
  getRegistrationOptions,
  registerUsername,
  completeRegistration,
  getAccountSecurityState,
  verifyAccountControl,
  setAccountPassword,
  changeAccountPassword,
  replaceLoginPhone,
  changeLoginPhone,
  sendSecurityCode,
  errorText,
};
