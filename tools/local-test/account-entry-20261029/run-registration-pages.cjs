'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const harness = require('../jade-v2-1/run-r4-entry-pages');
const { world, component, page } = harness;
const realNow = Date.now;
const backend = require('../jade-v2-1/run-r4-entry-auth');

const ROOT = path.resolve(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const turn = () => new Promise(resolve => setImmediate(resolve));
const HMAC = 'a'.repeat(64);
const CONSENT = { termsVersion: backend.CONFIG.termsVersion, privacyVersion: backend.CONFIG.privacyVersion };
const results = [];

function options(overrides) {
  return Object.assign({
    contractRevision: 'ae-20261029-v1',
    username: { min: 2, max: 24, pattern: '^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$', caseSensitive: false },
    password: { min: 6, max: 64 },
    terms: {
      available: true,
      termsVersion: 'terms-offline-current',
      termsText: '正式服务条款测试正文',
      privacyVersion: 'privacy-offline-current',
      privacyText: '正式隐私政策测试正文',
    },
    methods: {
      username: { available: true, reason: null },
      phoneCode: { available: false, reason: 'PROVIDER_UNAVAILABLE' },
      wechat: { available: true, reason: null },
    },
  }, overrides || {});
}

function registrationResult(identity, overrides) {
  const now = Date.now();
  return Object.assign({
    contractRevision: 'ae-20261029-v1',
    accountId: 'acct-local-registration',
    completed: true,
    selectedIdentity: identity,
    nextStep: identity === 'owner' ? 'activateOwner' : 'bindAgent',
    routeState: identity === 'owner' ? 'needsActivation' : 'needsBinding',
    sessionToken: 'local-registration-session',
    expiresAt: now + 7200000,
    sessionExpiresAt: now + 7200000,
    contextExpiresAt: null,
    tenant: null,
    onboardingVersion: 1,
    personalProfileVersion: 1,
    requiresContextRefresh: true,
  }, overrides || {});
}

function clearAccountEntry() {
  const file = path.join(ROOT, 'utils/account-entry.js');
  delete require.cache[require.resolve(file)];
}

function front(optionsValue, handler) {
  const s = world();
  clearAccountEntry();
  s.handler = handler || (data => data.action === 'getRegistrationOptions'
    ? s.ok(optionsValue || options())
    : s.fail('SERVICE_UNAVAILABLE'));
  return s;
}

function input(p, field, value) {
  return p.onInput({ currentTarget: { dataset: { field } }, detail: { value } });
}

function fillForm(p, identity, overrides) {
  const values = Object.assign({
    username: 'Test_user',
    password: 'Passw0rd!2345',
    passwordRepeat: 'Passw0rd!2345',
    displayName: '测试本人',
    contactPhone: '',
    shopName: '测试门店',
    shopAddress: '测试地址',
    tenantDisplayName: '测试代理',
  }, overrides || {});
  input(p, 'username', values.username);
  p.onIdentity({ currentTarget: { dataset: { identity } } });
  input(p, 'displayName', values.displayName);
  input(p, 'contactPhone', values.contactPhone);
  input(p, 'shopName', values.shopName);
  input(p, 'shopAddress', values.shopAddress);
  input(p, 'tenantDisplayName', values.tenantDisplayName);
  input(p, 'password', values.password);
  input(p, 'passwordRepeat', values.passwordRepeat);
  p.onConsent({ detail: { value: ['accepted'] } });
}

function resetBackend() {
  backend.reset();
  backend.auth._test.setHmacKey(HMAC);
}

function registerFields(identity, overrides) {
  return Object.assign({
    username: 'Test_user',
    password: 'Passw0rd!2345',
    identity: identity || 'user',
    personalProfile: { displayName: '本地注册本人', contactPhone: '' },
    identityProfile: identity === 'owner' ? { tenantDisplayName: '本地注册代理' } : { shopName: '本地注册门店', shopAddress: '' },
    registrationConsent: { ...CONSENT },
    clientRequestId: backend.key(),
  }, overrides || {});
}

function backendRegister(identity, overrides) {
  return backend.call('registerUsername', registerFields(identity, overrides));
}

async function pendingWorld(completeResult) {
  const s = front(options(), () => undefined);
  const pending = Object.assign(s.short(null, 'registerAccount'), {
    contractRevision: '2.1-r4',
    selectedIdentity: null,
    nextIdentity: null,
    routeState: null,
    identityProfile: null,
  });
  let completeFields = null;
  s.handler = data => {
    if (data.action === 'loginOrRegister') return s.ok(pending);
    if (data.action === 'getRegistrationOptions') return s.ok(options());
    if (data.action === 'getOnboarding') return s.ok(s.view(null, 'registerAccount'));
    if (data.action === 'completeRegistration') {
      completeFields = data;
      return s.ok(completeResult || registrationResult(data.identity));
    }
    return s.fail('SERVICE_UNAVAILABLE');
  };
  const outcome = await s.session.authenticate('loginOrRegister', {
    method: 'wechat',
    entryRevision: 'ae-20261029-v1',
    registrationConsent: { termsVersion: options().terms.termsVersion, privacyVersion: options().terms.privacyVersion },
    clientRequestId: s.session.requestId(),
  });
  assert(outcome.url.endsWith('/register/register'));
  return {
    s,
    pending,
    getCompleteFields: () => completeFields,
  };
}

async function runCase(id, title, fn) {
  try {
    const note = await fn();
    results.push({ id, title, status: 'PASS', layer: 'L', note: note || 'L=PASS; P/W/ANDROID/IPHONE/CLOUD/C=NOT_RUN' });
  } catch (error) {
    results.push({ id, title, status: 'FAIL', layer: 'L', error: error && (error.stack || error.message) || String(error) });
  }
}

const cases = [];
const define = (id, title, fn) => cases.push({ id, title, fn });

define('AE-REG-01', '普通用户名注册不自动创建手机/微信凭证', async () => {
  resetBackend();
  const result = await backendRegister('user');
  assert.strictEqual(result.code, 0);
  assert.strictEqual(backend.rows('accounts').length, 1);
  assert.deepStrictEqual(backend.rows('account_credentials').map(row => row.kind).sort(), ['password', 'registration_source', 'username']);
  assert.strictEqual(backend.rows('users').length + backend.rows('tenant_memberships').length + backend.rows('owner_entitlements').length, 0);
  return '真实本地B模块：accounts/username/password/source防重；无phone/wechat/业务资格';
});

define('AE-REG-02', '微信pending汇合统一注册且保持同一账号', async () => {
  const state = await pendingWorld(registrationResult('owner'));
  const accountId = state.s.session.authState().accountId;
  const p = page(state.s, 'pages/account/register/register.js');
  await p.ready;
  assert.strictEqual(p.data.pendingRegistration, true);
  fillForm(p, 'owner');
  await p.onSubmit();
  assert.strictEqual(state.s.count('completeRegistration'), 1);
  assert.strictEqual(state.s.count('registerUsername'), 0);
  assert.strictEqual(state.s.session.authState().accountId, accountId);
  assert.strictEqual(state.getCompleteFields().expectedOnboardingVersion, 1);
  assert.strictEqual(state.s.nav.at(-1).type, 'reLaunch');
  assert(state.s.nav.at(-1).url.endsWith('/activation/activation'));
  assert.strictEqual(state.s.modals.length, 1);
  assert.strictEqual(state.s.modals[0].title, '注册成功');
  assert.strictEqual(state.s.modals[0].showCancel, false);
  return '本地微信pending：completeRegistration单写同账号，下一站activateOwner';
});

define('AE-REG-03', '本地短信pending汇合不冒充真实短信', async () => {
  resetBackend();
  const proof = await backend.challenge();
  const pending = await backend.entry(proof);
  assert.strictEqual(pending.code, 0);
  assert.strictEqual(pending.data.nextStep, 'registerAccount');
  assert.strictEqual(backend.rows('accounts')[0].registrationCompletedAt, null);
  const completed = await backend.call('completeRegistration', {
    sessionToken: pending.data.sessionToken,
    ...registerFields('user'),
    expectedOnboardingVersion: 1,
    expectedPersonalVersion: 1,
  });
  assert.strictEqual(completed.code, 0);
  assert.strictEqual(backend.rows('accounts').length, 1);
  assert(backend.rows('account_credentials').some(row => row.kind === 'phone'));
  return 'local mock challenge only；真实短信/供应商=NOT_RUN';
});

define('AE-REG-04', 'legacy账号无需补用户名即可继续', async () => {
  resetBackend();
  const legacy = await backend.newAccount('wechat');
  const login = await backend.wechat();
  assert.strictEqual(login.code, 0);
  assert.strictEqual(login.data.accountId, legacy.accountId);
  assert.strictEqual(login.data.nextStep, 'chooseIdentity');
  assert.strictEqual(backend.rows('accounts').length, 1);
  assert.strictEqual(backend.rows('account_credentials').filter(row => row.kind === 'username').length, 0);
  return 'legacy/R4未强制注册；资格行零改动';
});

define('AE-REG-05', '用户名大小写归一后仅一个映射成功', async () => {
  resetBackend();
  const [a, b] = await Promise.all([
    backendRegister('user', { username: 'Test_user' }),
    backendRegister('user', { username: 'test_user' }),
  ]);
  assert.deepStrictEqual([a.code, b.code].sort(), [0, 'USERNAME_TAKEN']);
  assert.strictEqual(backend.rows('accounts').length, 1);
  assert.strictEqual(backend.rows('account_credentials').filter(row => row.kind === 'username').length, 1);
  return '本地事务并发：Test_user/test_user仅一个username映射';
});

define('AE-REG-06', '用户名/密码边界且密码不trim', async () => {
  clearAccountEntry();
  const accountEntry = require(path.join(ROOT, 'utils/account-entry.js'));
  for (const username of ['张三', '12测试_User']) assert(accountEntry.normalizeUsername(username), username);
  for (const username of ['a', 'a' + 'x'.repeat(24), 'abc!', '<script>', 'abc def']) {
    assert.strictEqual(accountEntry.normalizeUsername(username), '', username);
  }

  const s = front();
  let sent = null;
  s.handler = data => {
    if (data.action === 'getRegistrationOptions') return s.ok(options());
    if (data.action === 'registerUsername') { sent = data; return s.ok(registrationResult('user')); }
    return s.fail('SERVICE_UNAVAILABLE');
  };
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  for (const username of ['a', 'a' + 'x'.repeat(24), 'abc!', '<script>', 'abc def']) {
    fillForm(p, 'user', { username });
    await p.onSubmit();
  }
  for (const password of ['x'.repeat(5), 'x'.repeat(65)]) {
    fillForm(p, 'user', { password, passwordRepeat: password });
    await p.onSubmit();
  }
  assert.strictEqual(s.count('registerUsername'), 0);
  const spaced = ' 1234 ';
  fillForm(p, 'user', { username: '张三', password: spaced, passwordRepeat: spaced });
  await p.onSubmit();
  assert.strictEqual(sent.password, spaced);
  assert.strictEqual(sent.username, '张三');
  return '特殊字符/1位/25位零写；2位中文可提交，数字开头及混合用户名通过规则，6位密码不trim';
});

define('AE-REG-07', '注册事务失败无半状态', async () => {
  for (const collection of ['accounts', 'account_credentials', 'account_sessions', 'request_keys']) {
    resetBackend();
    backend.h.failNext(collection);
    const failed = await backendRegister('user');
    assert.notStrictEqual(failed.code, 0);
    assert.strictEqual(backend.rows('accounts').length, 0);
    assert.strictEqual(backend.rows('account_credentials').length, 0);
    assert.strictEqual(backend.rows('account_sessions').length, 0);
  }
  return '本地事务四个写入族分别注入失败：全回滚';
});

define('AE-REG-08', '同键重放/冲突/未知不换key重发', async () => {
  resetBackend();
  const fields = registerFields('user');
  const first = await backend.call('registerUsername', fields);
  assert.strictEqual(first.code, 0);
  const replay = await backend.call('registerUsername', fields);
  assert.strictEqual(replay.code, 'AUTH_RESULT_UNKNOWN');
  const conflict = await backend.call('registerUsername', { ...fields, personalProfile: { displayName: '改动', contactPhone: '' } });
  assert.strictEqual(conflict.code, 'IDEMPOTENCY_CONFLICT');
  assert.strictEqual(backend.rows('accounts').length, 1);

  const s = front(options(), data => {
    if (data.action === 'getRegistrationOptions') return s.ok(options());
    if (data.action === 'registerUsername') return s.fail('NETWORK_ERROR');
    return s.fail('SERVICE_UNAVAILABLE');
  });
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  fillForm(p, 'user');
  await p.onSubmit();
  assert.strictEqual(s.count('registerUsername'), 1);
  assert.strictEqual(p.data.writePending, true);
  await p.onSubmit();
  assert.strictEqual(s.count('registerUsername'), 1);
  return 'server key幂等/冲突＋客户端未知结果只发1次';
});

define('AE-REG-09', 'pending中断后重新认证回同一账号', async () => {
  resetBackend();
  const first = await backend.entry(await backend.challenge());
  const second = await backend.entry(await backend.challenge());
  assert.strictEqual(first.code, 0);
  assert.strictEqual(second.code, 0);
  assert.strictEqual(first.data.accountId, second.data.accountId);
  assert.strictEqual(backend.rows('accounts').length, 1);
  return '两次独立验证码仍回同一pending account';
});

define('AE-REG-10', 'pending不签发context/grant且旧入口零调用', async () => {
  const state = await pendingWorld();
  const p = page(state.s, 'pages/account/register/register.js');
  await p.ready;
  assert.strictEqual(state.s.session.authState().contextToken, undefined);
  assert.strictEqual(state.s.session.contextReady(), false);
  for (const action of ['register', 'wechatRegister', 'refreshContext', 'enableDeviceResume']) assert.strictEqual(state.s.count(action), 0, action);
  assert.strictEqual(state.s.count('getOnboarding'), 1);
  return 'pending仅短session/getOnboarding；旧建号/refresh/enable=0';
});

define('AE-REG-11', '条款缺失与版本变化fail-closed', async () => {
  resetBackend();
  backend.auth._test.setEntryConfig({ ...backend.CONFIG, termsText: '' });
  const missing = await backendRegister('user');
  assert.notStrictEqual(missing.code, 0);
  assert.strictEqual(backend.rows('accounts').length, 0);

  const s = front(options({ terms: { available: false, termsVersion: null, termsText: null, privacyVersion: null, privacyText: null },
    methods: { username: { available: false, reason: 'TERMS_UNAVAILABLE' }, phoneCode: { available: false, reason: 'TERMS_UNAVAILABLE' }, wechat: { available: false, reason: 'TERMS_UNAVAILABLE' } } }));
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  assert(p.data.errorMessage.includes('已有账号仍可登录'));
  fillForm(p, 'user');
  await p.onSubmit();
  assert.strictEqual(p.data.optionsReady, false);
  assert.strictEqual(s.count('registerUsername'), 0);
  assert(p.data.errorMessage.includes('注册配置暂不可用'));
  return '缺条款零账号；页面禁用新注册但不封锁旧登录';
});

define('AE-REG-12', '联系手机不生成登录手机凭证', async () => {
  resetBackend();
  const result = await backendRegister('user', { personalProfile: { displayName: '联系人', contactPhone: '13800138000' } });
  assert.strictEqual(result.code, 0);
  assert.strictEqual(backend.rows('account_credentials').filter(row => row.kind === 'phone').length, 0);
  assert.strictEqual(backend.rows('accounts')[0].personalProfile.contactPhone, '13800138000');
  return 'accounts.personalProfile.contactPhone写入；phone credential=0';
});

define('AE-REG-13', 'owner建档只给activateOwner不给经营权', async () => {
  resetBackend();
  const result = await backendRegister('owner');
  assert.strictEqual(result.code, 0);
  assert.strictEqual(result.data.nextStep, 'activateOwner');
  assert.strictEqual(result.data.routeState, 'needsActivation');
  assert.strictEqual(result.data.contextToken, undefined);
  assert.strictEqual(backend.rows('owner_entitlements').length + backend.rows('tenant_memberships').length + backend.rows('users').length, 0);
  return 'owner资料完成≠owner资格；无context/tenant/业务写';
});

define('AE-REG-14', 'completeRegistration双版本CAS与完成后防覆盖', async () => {
  resetBackend();
  const pending = await backend.entry(await backend.challenge());
  const fields = {
    sessionToken: pending.data.sessionToken,
    ...registerFields('user'),
    expectedOnboardingVersion: 99,
    expectedPersonalVersion: 1,
  };
  const conflict = await backend.call('completeRegistration', fields);
  assert.strictEqual(conflict.code, 'VERSION_CONFLICT');
  assert.strictEqual(backend.rows('accounts')[0].registrationCompletedAt, null);
  const ok = await backend.call('completeRegistration', { ...fields, expectedOnboardingVersion: 1, clientRequestId: backend.key() });
  assert.strictEqual(ok.code, 0);
  const before = JSON.stringify(backend.rows('account_credentials').filter(row => row.kind === 'password').map(row => row.password));
  const again = await backend.call('completeRegistration', { ...fields, expectedOnboardingVersion: 1, clientRequestId: backend.key() });
  assert.strictEqual(again.code, 'ALREADY_COMPLETED');
  assert.strictEqual(JSON.stringify(backend.rows('account_credentials').filter(row => row.kind === 'password').map(row => row.password)), before);
  return '旧版本冲突零覆盖；完成后不同key=ALREADY_COMPLETED且password hash不变';
});

define('AE-REG-15', '三方式必填、返回卸载与秘密扫描', async () => {
  const s = front();
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  fillForm(p, 'user', { username: '' });
  await p.onSubmit();
  fillForm(p, 'user', { password: '', passwordRepeat: '' });
  await p.onSubmit();
  assert.strictEqual(s.count('registerUsername'), 0);
  fillForm(p, 'user', { password: 'SecretPass!234', passwordRepeat: 'SecretPass!234' });
  p.onUnload();
  assert.deepStrictEqual(p._secrets, { password: '', passwordRepeat: '' });
  assert(!JSON.stringify(p.data).includes('SecretPass'));
  assert(!JSON.stringify([...s.storage]).includes('SecretPass'));
  assert(!s.nav.some(item => JSON.stringify(item).includes('SecretPass')));
  assert(!/sessionDrafts[^\n]*(password|code)/i.test(read('pages/account/register/register.js')));
  return '空字段零写；卸载清密码；data/storage/route/sessionDraft无秘密';
});

define('AE-REG-16', '不同微信来源使用相同联系手机不能注册第二个账号', async () => {
  resetBackend();
  const a = await backendRegister('user', { username: 'first_user', personalProfile: { displayName: '同名', contactPhone: '13800138000' } });
  backend.setWX({ ...backend.WX, OPENID: 'ae-b02-second-source' });
  const b = await backendRegister('user', { username: 'second_user', personalProfile: { displayName: '同名', contactPhone: '13800138000' } });
  assert.strictEqual(a.code, 0);
  assert.strictEqual(b.code, 'CONTACT_PHONE_TAKEN');
  assert.strictEqual(backend.rows('accounts').length, 1);
  assert.strictEqual(backend.rows('account_credentials').filter(row => row.kind === 'phone').length, 0);
  return '第二个来源同联系手机被服务端拒绝；未生成第二账号或手机登录凭证';
});

define('AE-REG-17', '明确失败保留密码，成功后清秘密', async () => {
  const s = front();
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  let attempts = 0;
  s.handler = data => {
    if (data.action === 'getRegistrationOptions') return s.ok(options());
    if (data.action === 'registerUsername') {
      attempts += 1;
      return attempts === 1 ? s.fail('USERNAME_TAKEN') : s.ok(registrationResult('user'));
    }
    return s.fail('SERVICE_UNAVAILABLE');
  };
  const password = 'Secret1!';
  const epoch = p.data.inputEpochs[0];
  fillForm(p, 'user', { username: 'Retry_User', password, passwordRepeat: password });
  await p.onSubmit();
  assert.strictEqual(attempts, 1);
  assert.strictEqual(p.data.writePending, false);
  assert.strictEqual(p._secrets.password, password);
  assert.strictEqual(p._secrets.passwordRepeat, password);
  assert.strictEqual(p.data.inputEpochs[0], epoch);
  assert(p.data.errorMessage.includes('用户名已被使用'));
  assert(p.data.errorMessage.includes('返回登录'));
  await p.onSubmit();
  assert.strictEqual(attempts, 2);
  assert.deepStrictEqual(p._secrets, { password: '', passwordRepeat: '' });
  return '明确USERNAME_TAKEN保留密码且可原值重试；成功后清秘密';
});

define('AE-REG-19', '注册仅成功后弹提示并离开，失败零弹窗零跳转', async () => {
  const s = front();
  let showPrompt;
  s.modalPromise = new Promise(resolve => { showPrompt = resolve; });
  s.handler = data => {
    if (data.action === 'getRegistrationOptions') return s.ok(options());
    if (data.action === 'registerUsername') return s.ok(registrationResult('user'));
    return s.fail('SERVICE_UNAVAILABLE');
  };
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  fillForm(p, 'user');
  const submit = p.onSubmit();
  await turn();
  assert.strictEqual(s.nav.length, 0, '用户确认成功提示前不得离开注册页');
  assert.strictEqual(s.modals.length, 1);
  assert.strictEqual(s.modals[0].title, '注册成功');
  assert.strictEqual(s.modals[0].content, '账号已创建，确认后进入下一步。');
  assert.strictEqual(s.modals[0].showCancel, false);
  assert.deepStrictEqual(p._secrets, { password: '', passwordRepeat: '' });
  showPrompt({ confirm: true, cancel: false });
  await submit;
  assert.strictEqual(s.nav.length, 1);
  assert.strictEqual(s.nav[0].type, 'reLaunch');
  assert(s.nav[0].url.endsWith('/bind/bind'));
  const adopted = s.session.authState();
  assert(adopted.sessionToken && adopted.accountId && adopted.completed === true);
  assert.strictEqual(adopted.entryFoundation, true);
  assert.strictEqual(adopted.nextStep, 'bindAgent');

  const failed = front(options(), data => {
    if (data.action === 'getRegistrationOptions') return failed.ok(options());
    if (data.action === 'registerUsername') return failed.fail('USERNAME_TAKEN');
    return failed.fail('SERVICE_UNAVAILABLE');
  });
  const q = page(failed, 'pages/account/register/register.js');
  await q.ready;
  fillForm(q, 'user');
  await q.onSubmit();
  assert.strictEqual(failed.modals.length, 0, '失败不得弹注册成功提示');
  assert.strictEqual(failed.nav.length, 0, '失败不得离开注册页');
  assert(q.data.errorMessage.includes('用户名已被使用'));
  return '成功先弹窗后reLaunch；明确失败零弹窗零跳转';
});

define('AE-REG-20', '手机验证带入已验证号码，微信入口带入选填联系手机', async () => {
  const verified = front();
  const verifiedPending = verified.short(null, 'registerAccount');
  verified.handler = data => {
    if (data.action === 'loginOrRegister') return verified.ok(verifiedPending);
    if (data.action === 'getRegistrationOptions') return verified.ok(options());
    if (data.action === 'getOnboarding') return verified.ok(verified.view(null, 'registerAccount'));
    return verified.fail('SERVICE_UNAVAILABLE');
  };
  await verified.session.authenticate('loginOrRegister', {
    method: 'phoneCode',
    phoneE164: '+8613800138000',
    challengeId: 'local-phone-challenge',
    code: '123456',
    clientRequestId: verified.session.requestId(),
  });
  const verifiedPage = page(verified, 'pages/account/register/register.js');
  await verifiedPage.ready;
  assert.strictEqual(verifiedPage.data.contactPhone, '13800138000');
  assert.strictEqual(verifiedPage.data.entryPhone, true);

  const wechat = front();
  let wechatFields = null;
  wechat.handler = data => {
    if (data.action === 'getRegistrationOptions') return wechat.ok(options());
    if (data.action === 'loginOrRegister') {
      wechatFields = data;
      return wechat.ok(wechat.short(null, 'registerAccount'));
    }
    if (data.action === 'getOnboarding') return wechat.ok(wechat.view(null, 'registerAccount'));
    return wechat.fail('SERVICE_UNAVAILABLE');
  };
  const sheet = component(wechat, false);
  sheet.open();
  await turn();
  sheet.setMode('wechat');
  sheet.onPhoneInput({ detail: { value: '13900139000' } });
  sheet.onConsent({ detail: { value: ['accepted'] } });
  await sheet.onSubmit();
  assert.strictEqual(wechatFields.method, 'wechat');
  assert.strictEqual(wechatFields.phoneE164, undefined, '微信授权不得伪造已验证手机字段');
  assert.strictEqual(wechat.session.authState().entryPhone, '13900139000');
  const wechatPage = page(wechat, 'pages/account/register/register.js');
  await wechatPage.ready;
  assert.strictEqual(wechatPage.data.contactPhone, '13900139000');
  assert.strictEqual(wechatPage.data.entryPhone, true);
  return '短信只带已验证号码；微信仅带用户自填联系手机，不伪造手机认证';
});

define('AE-REG-21', '注册成功后立即启用并保存设备续登录', async () => {
  const s = front();
  const deviceToken = 'a'.repeat(64);
  const revokeSecret = 'b'.repeat(64);
  s.handler = data => {
    if (data.action === 'getRegistrationOptions') return s.ok(options());
    if (data.action === 'registerUsername') return s.ok(registrationResult('user'));
    if (data.action === 'enableDeviceResume') {
      return s.ok({ contractRevision: '2.1', grantId: 'local-register-grant', deviceToken, revokeSecret, enabled: true });
    }
    if (data.action === 'refreshContext') {
      const view = s.context('user', {
        accountId: 'acct-local-registration',
        identity: 'account',
        role: null,
        tenant: null,
        tenantDisplayName: null,
        routeState: 'needsBinding',
        nextIdentity: 'user',
        needsBinding: true,
        needsActivation: false,
      });
      delete view.sessionToken;
      return s.ok(view);
    }
    return s.fail('SERVICE_UNAVAILABLE');
  };
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  fillForm(p, 'user');
  await p.onSubmit();
  assert.strictEqual(s.count('enableDeviceResume'), 1);
  assert.deepStrictEqual(s.storage.get('auth:device-resume:v1'), {
    grantId: 'local-register-grant',
    deviceToken,
    revokeSecret,
  });
  assert.strictEqual(s.session.isBrowsing(), true, 'outcome=' + JSON.stringify(p._registrationOutcome) + ' nav=' + JSON.stringify(s.nav) + ' calls=' + JSON.stringify(s.calls.map(c => c.data.action)));
  assert.strictEqual(s.nav.at(-1).type, 'reLaunch');
  assert(s.nav.at(-1).url.endsWith('/user/request/request'));
  return '注册成功同链路签发设备续登录，并进入客户页受限浏览态';
});

define('AE-UI-01', '浮层收键盘本地静态先行', async () => {
  const sheet = component(world(), false);
  const js = read('components/login-sheet/login-sheet.js');
  const wxml = read('components/login-sheet/login-sheet.wxml');
  assert(js.includes('wx.onKeyboardHeightChange') && js.includes('wx.offKeyboardHeightChange'));
  assert(wxml.includes('<page-container') && wxml.includes('bindtap="onSubmit"') && wxml.includes('<scroll-view'));
  assert(sheet.__def.lifetimes.detached);
  return 'L=PASS；W/Android/iPhone真实收键盘与黑块=NOT_RUN';
});

define('AE-UI-02', '连续切输入/方式不双重上移且清秘密', async () => {
  const s = front();
  s.handler = data => data.action === 'getRegistrationOptions' ? s.ok(options()) : s.fail('SERVICE_UNAVAILABLE');
  const c = component(s, false);
  c.open();
  await turn();
  for (let i = 0; i < 10; i += 1) {
    c.onPasswordInput({ detail: { value: 'private-secret' } });
    c.onCodeInput({ detail: { value: '123456' } });
    for (const mode of ['password', 'wechat', 'sms']) {
      c.setMode(mode);
      assert.strictEqual(c._secrets.password, '');
      assert.strictEqual(c._secrets.code, '');
    }
  }
  c.onKeyboard({ detail: { height: 400 } });
  const one = c.data.keyboardHeight;
  c.applyKeyboardLayout();
  assert.strictEqual(c.data.keyboardHeight, one);
  return 'L=PASS；P/W/D键盘系统行为=NOT_RUN';
});

define('AE-UI-03', '前后台/卸载键盘监听成对释放', async () => {
  const s = front();
  let on = 0, off = 0;
  s.handler = data => data.action === 'getRegistrationOptions' ? s.ok(options()) : s.fail('SERVICE_UNAVAILABLE');
  wx.onKeyboardHeightChange = fn => { on += 1; s.kb = fn; };
  wx.offKeyboardHeightChange = fn => { off += 1; assert.strictEqual(fn, s.kb); };
  const c = component(s, false);
  c.open();
  await turn();
  assert.strictEqual(on, 1);
  c.__def.lifetimes.detached.call(c);
  assert.strictEqual(off, 1);
  assert.strictEqual(c._dead, true);
  return 'L=PASS；前后台真实生命周期=P/W/ANDROID/IPHONE NOT_RUN';
});

define('AE-UI-04', '三种模式注册最右且找回只在密码区', async () => {
  const wxml = read('components/login-sheet/login-sheet.wxml');
  const registerAt = wxml.lastIndexOf('>注册账号</button>');
  const passwordBlock = wxml.indexOf("wx:elif=\"{{mode === 'password'}}\"");
  const recoverAt = wxml.indexOf('>找回密码</button>');
  const wechatBlock = wxml.indexOf('<block wx:else>', passwordBlock);
  assert(registerAt > wxml.indexOf('login-sheet__links'));
  assert(recoverAt > passwordBlock && recoverAt < wechatBlock);
  assert.strictEqual((wxml.match(/login-sheet__register/g) || []).length, 1);
  return 'L=PASS；P/W/双平台视觉=NOT_RUN';
});

define('AE-UI-05', '统一注册页字段顺序与身份整卡', async () => {
  const wxml = read('pages/account/register/register.wxml');
  const order = ['data-field="username"', 'data-field="password"', 'data-field="passwordRepeat"', 'data-identity="user"',
    'data-field="displayName"', 'data-field="contactPhone"', 'data-field="shopName"', 'data-field="tenantDisplayName"', 'checkbox value="accepted"'];
  const positions = order.map(token => wxml.indexOf(token));
  assert(positions.every(value => value >= 0));
  for (let i = 1; i < positions.length; i += 1) assert(positions[i] > positions[i - 1], order[i]);
  assert(wxml.includes('role="radiogroup"') && wxml.includes('role="radio"'));
  assert(wxml.indexOf('class="ae-register__error" role="alert"') > wxml.indexOf('class="ae-register__submit"'));
  return 'L=PASS；P/W/双平台视觉=NOT_RUN';
});

define('AE-UI-06', '安全页日夜色、安全区与44px', async () => {
  const css = read('pages/account/security/security.wxss');
  const wxml = read('pages/account/security/security.wxml');
  assert(css.includes('.jade-account-backbar') && css.includes('#173E32') && css.includes('.ae-security.jade--night'));
  assert(css.includes('min-height: 44px') && wxml.includes('jade-safe-end'));
  assert(css.includes('#EAF2EC') && css.includes('#B4C6BB'));
  return 'L=PASS；P/W/双平台对比与安全区=NOT_RUN';
});

define('AE-UI-07', '四宽静态不裁不缩', async () => {
  const files = ['components/login-sheet/login-sheet.wxss', 'pages/account/register/register.wxss', 'pages/account/security/security.wxss'];
  for (const file of files) {
    const css = read(file);
    assert(!/@media/.test(css));
    assert(!/(^|[^-])width:\s*[3-9]\d{2,}px/.test(css));
    assert(css.includes('box-sizing:border-box') || css.includes('box-sizing: border-box'));
    assert(css.includes('overflow-wrap:anywhere') || css.includes('overflow-wrap: anywhere') || css.includes('white-space:normal') || css.includes('white-space: normal'));
  }
  return 'L=PASS；320/375/390/430与系统大字体真机=NOT_RUN';
});

define('AE-UI-08', '不可用/失败/pending使用用户语言', async () => {
  const s = front(options({ terms: { available: false, termsVersion: null, termsText: null, privacyVersion: null, privacyText: null },
    methods: { username: { available: false, reason: 'TERMS_UNAVAILABLE' }, phoneCode: { available: false, reason: 'TERMS_UNAVAILABLE' }, wechat: { available: false, reason: 'TERMS_UNAVAILABLE' } } }));
  const p = page(s, 'pages/account/register/register.js');
  await p.ready;
  assert(p.data.errorMessage.includes('已有账号仍可登录'));
  const js = read('pages/account/security/security.js') + read('components/login-sheet/login-sheet.js');
  assert(js.includes('不会自动重发') && js.includes('短信服务暂不可用'));
  assert(!js.includes('旧注册流程') && !js.includes('UI-') && !js.includes('fixture'));
  return 'L=PASS；真实错误码/网络/pending视觉=P/W/双平台/CLOUD NOT_RUN';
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
    suite: 'A02_REGISTRATION_PAGES',
    total: results.length,
    pass: results.length - fail - deferred,
    fail,
    deferred,
    required: ['AE-REG-01','AE-REG-02','AE-REG-03','AE-REG-04','AE-REG-05','AE-REG-06','AE-REG-07','AE-REG-08',
      'AE-REG-09','AE-REG-10','AE-REG-11','AE-REG-12','AE-REG-13','AE-REG-14','AE-REG-15','AE-REG-16','AE-REG-17','AE-REG-19','AE-REG-20','AE-REG-21',
      'AE-UI-01','AE-UI-02','AE-UI-03','AE-UI-04','AE-UI-05','AE-UI-06','AE-UI-07','AE-UI-08'],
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
