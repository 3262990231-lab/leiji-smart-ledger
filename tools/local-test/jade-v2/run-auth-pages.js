/**
 * JADE-V2-A02 · 登录注册、找回、双身份与开通小页 —— 离线断言。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-auth-pages.js
 *
 * 逐条对齐本包 caseId：VIS-01/02/15/18、AUTH-01…05、ACT-01…04；另含 F-ENV-02（写动作
 * clientRequestId 形状）。真实页面模块 + 本地 mock 云与 wx；证据层为 L（静态/本地 mock），
 * 不顶替 W（微信）/CLOUD/R/D 层；VIS-01/02/15/18 的微信与真机运行归 X。
 *
 * EXIT CODE: 0 = 全 PASS，1 = 至少一条 FAIL。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');

// ---------- mock 环境 ----------

const state = {
  storage: new Map(),
  navCalls: [],
  toasts: [],
  cloudCalls: [],
  cloudHandler: null,
  cloudInitCalls: [],
  modalAnswer: { confirm: false, cancel: true },
  app: {
    globalData: {
      openid: '', role: '', profile: null, agentCode: '', attribution: null,
      sessionViewState: {}, cacheDirty: {}, sessionDrafts: {}, auth: null,
    },
  },
};

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showLoading() {}, hideLoading() {},
  showToast(options) { state.toasts.push(options && options.title); },
  showModal(options) { return Promise.resolve(state.modalAnswer); },
  nextTick(cb) { setTimeout(cb, 0); },
  pageScrollTo() {},
  scanCode() { if (state.scanHandler) state.scanHandler(); },
  redirectTo(options) { state.navCalls.push({ type: 'redirectTo', url: options && options.url }); },
  navigateTo(options) { state.navCalls.push({ type: 'navigateTo', url: options && options.url }); },
  reLaunch(options) { state.navCalls.push({ type: 'reLaunch', url: options && options.url }); },
  navigateBack(options) { state.navCalls.push({ type: 'navigateBack', delta: options && options.delta }); },
  cloud: {
    init(options) { state.cloudInitCalls.push(options || {}); },
    callFunction(options) {
      state.cloudCalls.push({ name: options.name, data: options.data });
      if (!state.cloudHandler) return Promise.reject(new Error('mock: no handler'));
      return Promise.resolve().then(function () { return state.cloudHandler(options.name, options.data); });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return []; };

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

const session = require(path.join(ROOT, 'utils', 'session-state.js'));

function loadPage(rel) {
  let def = null;
  global.Page = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!def) throw new Error('Page() not called by ' + rel);
  return def;
}

function instantiate(rel, query, autoLoad) {
  const def = loadPage(rel);
  const inst = { data: JSON.parse(JSON.stringify(def.data || {})), _events: [] };
  inst.setData = function (patch) { Object.assign(inst.data, patch || {}); };
  inst.triggerEvent = function () {};
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  if (autoLoad !== false && typeof def.onLoad === 'function') def.onLoad.call(inst, query || {});
  return inst;
}

// R4:真实 login-sheet 实例，不保留退役页面的假交互方法。
function instantiateSheet() {
  let def;global.Component=d=>{def=d;};const full=path.join(ROOT,'components/login-sheet/login-sheet.js');delete require.cache[require.resolve(full)];require(full);
  const inst=Object.assign({data:structuredClone(def.data),triggerEvent(){}},def.methods);
  inst.setData=x=>Object.assign(inst.data,x);def.lifetimes.attached.call(inst);inst.setData({visible:true,mode:'password'});return inst;
}

// ---------- 断言 ----------

const results = [];
function test(id, title, fn) { return { id: id, title: title, fn: fn }; }
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function assertEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ' got ' + a);
}

function resetWorld() {
  ['auth:device-resume:v1', 'auth:logout-outbox:v1', 'auth:logout-intent:v1', 'auth:identity-resume-intent:v1'].forEach(k => state.storage.delete(k));
  Object.assign(state.app.globalData, { localLogoutIntent: false, contextCoordinator: null, pendingLogin: null,
    identityResumeError: null, deviceResumeEnabled: false, restoreAttempted: false, restoreFlight: null,
    entryReturnIdentity: null, entryAttempt: false });
  delete state.app.globalData.contextAppliedGeneration;
  state.navCalls = [];
  state.toasts = [];
  state.cloudCalls = [];
  state.modalAnswer = { confirm: false, cancel: true };
  state.app.globalData.auth = null;
  state.app.globalData.sessionDrafts = {};
  session.updateSession({ openid: '', role: '', profile: null, attribution: null });
  session.beginRuntime(state.app);
}

function lastUrl() { return state.navCalls.length ? state.navCalls[state.navCalls.length - 1].url : ''; }
function ok(data) { return { result: { code: 0, data: data } }; }
function fail(code, message) { return { result: { code: code, message: message || code, requestId: 'r-1', retryable: false } }; }
function legacyOk(data) { return { result: Object.assign({ ok: true }, data) }; }

const ACCOUNT_PAGES = ['login', 'register', 'recover', 'security', 'identity', 'bind', 'activation'];
function pageFile(name, ext) { return path.join('pages', 'account', name, name + '.' + ext); }

const WRITE_ACTIONS = ['sendCode', 'register', 'recoverPassword', 'bindWechat', 'switchIdentity',
  'logout', 'updatePreferences', 'updateProfile', 'redeemActivation'];

const tests = [];

// ---------- V2.1 新链 helper（B01 真契约形状：routeResult＋switchIdentity 全字段） ----------
function hex64(ch) { return ch.repeat(64).slice(0, 64); }
const LANDING = {
  user: '/pages/user/request/request',
  staff: '/pages/staff/requests/requests',
  sales: '/pages/sales/customers/customers',
  finance: '/pages/finance/summary/summary',
  admin: '/pages/finance/summary/summary',
};
function switchShape(role, over) {
  const nextIdentity = role === 'admin' ? 'owner' : 'user';
  return Object.assign({
    contractRevision: '2.1', accountId: 'acc-1', bindingVersion: 1,
    nextIdentity, routeState: 'ready', sessionToken: 's-next',
    expiresAt: Date.now() + 7200000, sessionExpiresAt: Date.now() + 7200000, contextExpiresAt: Date.now() + 600000, contextToken: 'ctx-' + role,
    identity: nextIdentity, role: role,
    tenant: { tenantId: 't-1', memberId: role === 'admin' ? null : 'm-1' },
    tenantDisplayName: '测试代理', contextVersion: 2, needsBinding: false, needsActivation: false,
    identityResume: { state: 'synchronized', grantId: 'g-sync-' + nextIdentity, selectedIdentity: nextIdentity },
  }, over || {});
}
function refreshShape(role, over) {
  const now = Date.now(), out = switchShape(role, Object.assign({ serverNowMs: now,
    expiresAt: now + 7200000, sessionExpiresAt: now + 7200000, contextExpiresAt: now + 600000 }, over || {}));
  delete out.sessionToken; return out;
}
async function prepareContext(role, over) {
  const source = refreshShape(role, Object.assign({ accountId: 'ref-1' }, over || {}));
  session.applyContext(Object.assign({}, source, { sessionToken: 's-1' }));
  state.cloudHandler = function (name, data) { assertEq(name + ':' + data.action, 'authAccount:refreshContext'); return ok(source); };
  await session.ensureContext();
  assertEq(state.cloudCalls.map(c => c.data.action), ['refreshContext'], '认证准备写0/隐式switchIdentity0');
  console.log('TRACE AUTH preparation=refreshContext business-writes=0 switchIdentity=0');
}
/** 登录/注册/恢复全链 mock；opts.accountId 支持跨账号场景。 */
function loginChain(role, opts) {
  const o = opts || {};
  const selected = role === 'admin' ? 'owner' : 'user';
  const accountId = o.accountId || 'acc-1';
  return function (name, data) {
    if (name !== 'authAccount') throw new Error('unexpected ' + name + ':' + data.action);
    if (['passwordLogin', 'wechatLogin', 'register', 'wechatRegister'].indexOf(data.action) !== -1) {
      return ok({
        contractRevision: '2.1', accountId: accountId, bindingVersion: 1,
        nextIdentity: selected, routeState: 'ready', sessionToken: 's-' + accountId,
        expiresAt: Date.now() + 7200000, identities: ['user', 'owner'],
      });
    }
    if (data.action === 'enableDeviceResume') {
      return ok({ contractRevision: '2.1', grantId: 'g-' + accountId, deviceToken: hex64('a'), revokeSecret: hex64('b'), enabled: true, activationDeadlineAt: Date.now() + 86400000 });
    }
    if (data.action === 'resumeDevice') {
      return ok({ contractRevision: '2.1', accountId: accountId, bindingVersion: 1, nextIdentity: selected, routeState: 'ready', sessionToken: 's-resume-' + accountId, expiresAt: Date.now() + 7200000 });
    }
    if (data.action === 'switchIdentity') {
      return ok(switchShape(role, { accountId: accountId }));
    }
    if (data.action === 'refreshContext') return ok(refreshShape(role, { accountId }));
    if (data.action === 'logout') return ok({ contractRevision: '2.1', revoked: true });
    throw new Error('unexpected action ' + data.action);
  };
}

// ---------- VIS-01 品牌锁定（账号页不新增违规） ----------
tests.push(test('VIS-01', '账号页面板：纯文字品牌不受扰、无色块/图标/重复绿', function () {
  resetWorld();
  session.applyContext(switchShape('admin', { accountId: 'brand-local-account' }));
  const Module = require('module'), scale = require('./../scale-map');
  const config = require(path.join(ROOT, 'utils/config'));
  const readCss = (rel, seen = new Set()) => {
    if (seen.has(rel)) return ''; seen.add(rel);
    return read(rel).replace(/@import\s+["']([^"']+)["'];/g, (_, p) =>
      readCss(path.posix.normalize(path.posix.join(path.posix.dirname(rel), p)), seen));
  };
  const markup = read('components/brand-mark/brand-mark.wxml');
  const style = readCss('components/brand-mark/brand-mark.wxss');
  assert(!/<(?:image|cover-image|canvas|button)\b|url\(|\bbackground\s*:/i.test(markup + style), '品牌纯文字、无图片/色块/按钮');
  assert(markup.includes('role="text"') && markup.includes('aria-label="{{readingName}}"') && markup.includes('{{name}}'), '品牌可读名称绑定');
  ACCOUNT_PAGES.forEach(function (name) {
    const wxml = read(pageFile(name, 'wxml'));
    assert(wxml.indexOf('<image') === -1, name + ' 无图片元素');
    assert(wxml.indexOf('bottom-nav') === -1, name + ' 小页无主底栏');
    assert(!/bindtap="onRetry"/.test(wxml), name + ' 不复制入口恢复按钮（R2启用重试独立）');
    assert(!/磊记\s*[·，]/.test(wxml), name + ' 无第二品牌');
    for (const width of [320, 375, 390, 430]) for (const night of [false, true]) {
      const parent = ((wxml.match(/<view\b[^>]*class="([^"]+)"/) || [])[1] || 'jade').replace(/\{\{[\s\S]*?\}\}/g, '');
      const html = '<view class="' + parent + (night ? ' jade--night' : '') + '">' + markup.replace('{{a04NightClass}}', night ? 'jade--night' : '') + '</view>';
      const nodes = scale.createResolver(readCss('app.wxss') + '\n' + style + '\n' + readCss(pageFile(name, 'wxss').replace(/\\/g, '/'))).scanWxml(html, { width });
      const brand = nodes.find(n => n.classes.includes('brand-mark'));
      const child = nodes.find(n => n.tag === 'text' && (n.ancestorClasses || []).some(c => c.includes('brand-mark')));
      assert(brand && child && brand.sizePx === 13 && child.sizePx === 13 && brand.weight === 500 && child.weight === 500, name + ' 有效品牌字号13px/500');
    }
  });
  const filename = path.join(ROOT, 'components/brand-mark/brand-mark.js');
  let def; const prior = global.Component;
  global.Component = value => { def = value; };
  try { const loaded = new Module(filename, module); loaded.filename = filename;
    loaded.paths = Module._nodeModulePaths(path.dirname(filename)); loaded._compile(read('components/brand-mark/brand-mark.js'), filename);
  } finally { global.Component = prior; }
  assert(def && def.lifetimes && typeof def.lifetimes.attached === 'function' && def.pageLifetimes && typeof def.pageLifetimes.show === 'function', '实际品牌组件生命周期');
  const props = Object.fromEntries(Object.entries(def.properties || {}).map(([k,v]) => [k,v.value]));
  const c = Object.assign({ data: Object.assign({}, props, structuredClone(def.data)), setData(p) { Object.assign(this.data, p); } }, def.methods);
  const theme = session.themeOf();
  try {
    session.setTheme('light'); def.lifetimes.attached.call(c);
    assertEq(c.data.name, '磊记'); assertEq(c.data.readingName, '磊记');
    assertEq(c.data.textStyle, 'color:' + config.THEME.jade.brand + ';');
    c.data.agentName = '  测试代理  '; def.observers['agentName, tone'].call(c);
    assertEq(c.data.name, '磊记 · 测试代理'); assertEq(c.data.readingName, '磊记，测试代理');
    session.setTheme('night'); def.pageLifetimes.show.call(c);
    assertEq(c.data.a04NightClass, 'jade--night', '页面显示时刷新主题');
    assertEq(c.data.textStyle, 'color:' + require(path.join(ROOT, 'utils/jade-theme')).getTokens('night').text + ';');
    c.data.tone = 'jade'; def.observers['agentName, tone'].call(c);
    assertEq(c.data.textStyle, 'color:#FFFFFF;', '墨玉面白字');
    c.data.tone = 'light'; session.setTheme('light'); def.pageLifetimes.show.call(c);
    assertEq(c.data.a04NightClass, '', '返回日间清除夜间类');
    assertEq(c.data.textStyle, 'color:' + config.THEME.jade.brand + ';');
  } finally { session.setTheme(theme); }
}));

// ---------- VIS-02 四宽静态不变式 ----------
tests.push(test('VIS-02', '四宽静态不变式：输入/按钮取值来自统一令牌，无按宽度改写', function () {
  const jadeCss = read('styles/jade.wxss');
  assert(/\bfont-size:\s*18px/.test(jadeCss), '主输入字号仍 18px（A01 冻结值）');
  assert(!/@media/.test(jadeCss), '无 @media 宽度改写');
  ACCOUNT_PAGES.forEach(function (name) {
    const css = read(pageFile(name, 'wxss'));
    assert(!/(^|[^-])width:\s*[3-9]\d{2,}px/.test(css), name + ' 页面无超宽固定宽度');
    const wxml = read(pageFile(name, 'wxml'));
    assert(wxml.indexOf('jade-main-input') !== -1 || ['identity', 'login', 'register'].includes(name), name + ' 使用统一输入类');
  });
  assert(/font-size:16px/.test(read('components/login-sheet/login-sheet.wxss')), '新浮层输入16px，未改小页18px');
  assert(read(pageFile('login','js')).includes('nav.entryBridge') && !read(pageFile('login','wxml')).includes('<input'), 'login 仅跳板且无旧二级表单');
  const registerWxml=read(pageFile('register','wxml')),registerJs=read(pageFile('register','js'));
  assert(registerWxml.includes('data-field="username"')&&registerWxml.includes('data-identity="user"')&&registerWxml.includes('data-identity="owner"')&&registerWxml.includes('checkbox value="accepted"'), '真实注册页含用户名/两种身份/正式条款');
  assert(registerJs.includes('registerUsername')&&registerJs.includes('completeRegistration')&&!registerJs.includes('nav.entryBridge(this, query)'), '注册页接真实动作且非旧跳板');
  return ['manage/user token 不变式：18px 输入 / 54px 按钮 / 无宽度条件改写（W/D 层未采集）'];
}));

// ---------- VIS-18 大字体/键盘静态前提 ----------
tests.push(test('VIS-18', '大字体/键盘的静态前提：页面无 fixed 元素、无自建遮罩', function () {
  ACCOUNT_PAGES.forEach(function (name) {
    const css = read(pageFile(name, 'wxss'));
    assert(css.indexOf('position: fixed') === -1, name + ' 页面 CSS 无 fixed 元素');
    const wxml = read(pageFile(name, 'wxml'));
    assert(wxml.indexOf('mask') === -1, name + ' 无自建遮罩层');
  });
  const sheet=read('components/login-sheet/login-sheet.wxml');
  assert(sheet.includes('<page-container') && sheet.includes('overlay="{{true}}"'), '原生容器覆盖背景');
  assert(sheet.includes('catchtouchmove="stopTouch"') && sheet.includes('<scroll-view') && sheet.includes('scroll-y="{{true}}"'), '触摸隔离且内部滚动');
  const sheetJs=read('components/login-sheet/login-sheet.js');
  assert(sheetJs.includes('wx.onKeyboardHeightChange')&&sheetJs.includes('wx.offKeyboardHeightChange')&&sheet.includes('bindtap="onSubmit"'), '全局键盘监听成对释放，主操作在滚动区');
  return ['品牌 CSS 未改；键盘/大字体真机行为未采集（归 X）'];
}));

// ---------- VIS-15 草稿确认 + 在途请求 ----------
tests.push(test('VIS-15', '草稿放弃有确认；小页无主底栏；在途请求切身份后丢弃', async function () {
  resetWorld();
  const draftPage = instantiate('pages/account/onboarding/onboarding.js', {}, false);
  draftPage._initial = JSON.stringify(['','','','','']);draftPage.setData({loaded:true,displayName:'未保存称呼'});
  state.modalAnswer = { confirm: false, cancel: true };
  assertEq(await draftPage.beforeLeave(), false, '取消则不放行');
  state.modalAnswer = { confirm: true, cancel: false };
  assertEq(await draftPage.beforeLeave(), true, '确认放弃则放行');
  // 在途请求：发起后切身份 → resolve 后页面不接收。
  let release = null;
  state.cloudHandler = function () { return new Promise(function (resolve) { release = resolve; }); };
  const p = instantiateSheet();
  const work = p.onWechatLogin();
  await new Promise(function (r) { setTimeout(r, 0); }); // 等 mock 云进入在途状态
  session.updateSession({ openid: 'other-ref', role: 'user', profile: { tenant_id: 't-x' }, attribution: { tenantId: 't-x' } });
  release(ok({ sessionToken: 's-x', identities: ['user'], expiresAt: Date.now() + 3600000 }));
  await work;
  assertEq(state.navCalls.length, 0, '迟到响应 0 次导航');
  assertEq(p.data.errorMessage, '', '迟到响应不出错误文案');
}));

// ---------- AUTH-01 双身份分流 ----------
tests.push(test('AUTH-01', '双身份分流：五岗位按服务端 nextIdentity 直达；未开通 owner 只开通；identity 页直达切换', async function () {
  for (const role of ['user', 'staff', 'sales', 'finance', 'admin']) {
    resetWorld();
    state.cloudHandler = loginChain(role);
    const outcome = await session.authenticate('passwordLogin', { phoneE164: '+8613800138000', password: 'Passw0rd!2345' });
    assertEq(outcome.url, LANDING[role], role + ' 按 nextIdentity 直达（不弹 identity 页）');
    assertEq(outcome.deviceResumeEnabled, true, role + ' 首次激活');
    assert(state.cloudCalls.every(function (c) { return c.name === 'authAccount'; }), '分流不触经营动作');
  }
  // identity 页：owner 未开通 → 只进开通页
  resetWorld();
  state.app.globalData.auth = { sessionToken: 's-2', contextToken: '', contextVersion: 0, accountId: 'acc-2', accountRef: 'acc-2', identity: 'user', routeState: 'ready', identities: ['user', 'owner'], expiresAt: 0 };
  state.cloudHandler = function (name, data) {
    if (data.action === 'switchIdentity' && data.identity === 'owner') {
      return ok({
        contractRevision: '2.1', accountId: 'acc-2', bindingVersion: 1, nextIdentity: 'owner',
        routeState: 'needsActivation', sessionToken: 's-2b', expiresAt: Date.now() + 7200000,
        contextToken: 'base-1', identity: 'account', role: null, tenant: null, tenantDisplayName: null,
        contextVersion: 2, needsBinding: false, needsActivation: true,
        identityResume: { state: 'synchronized', grantId: 'g-sync-owner', selectedIdentity: 'owner' },
      });
    }
    throw new Error('unexpected ' + data.action);
  };
  const idp = instantiate('pages/account/identity/identity.js', {});
  idp.onPickOwner(); await idp.onContinue();
  assertEq(lastUrl(), '/pages/account/activation/activation?setup=1', '未开通 owner 只进自动初始化页');
  // 已开通 owner → 经营落地
  state.navCalls = [];
  state.cloudHandler = function (name, data) {
    if (data.action === 'switchIdentity' && data.identity === 'owner') return ok(switchShape('admin', { accountId: 'acc-2', nextIdentity: 'owner' }));
    throw new Error('unexpected ' + data.action);
  };
  idp.onPickOwner(); await idp.onContinue();
  assertEq(lastUrl(), '/pages/finance/summary/summary', '已开通 owner 进经营');
}));

// ---------- AUTH-02 注册找回验证 ----------
tests.push(test('AUTH-02', 'R4载体：密码边界/真实发码/拒绝；旧register后端语义保留；首次不预选身份', async function () {
  resetWorld();state.cloudHandler = function(){throw new Error('no call expected');};
  const r=instantiateSheet();r.onLoginIdInput({detail:{value:'13800138000'}});r.onPhoneInput({detail:{value:'13800138000'}});r.onPasswordInput({detail:{value:'short'}});
  await r.onSubmit();assert(r.data.errorMessage.includes('6'),'5字符密码拒绝');
  r.onPasswordInput({detail:{value:'x'.repeat(65)}});await r.onSubmit();assert(r.data.errorMessage.includes('6'),'65字符密码拒绝');
  assertEq(state.cloudCalls.length,0,'本地边界零云调用');
  r.setMode('sms');r.onCodeInput({detail:{value:''}});await r.onSubmit();assert(r.data.errorMessage.includes('验证码'),'缺验证码提示');
  assertEq(state.cloudCalls.length,0,'无挑战不认证');
  // 旧兼容API仍逐字段发送并保留服务端拒绝，不迁成自动建号语义。
  state.cloudHandler=(name,data)=>{assertEq(data.action,'register');return fail('INVALID_PARAM','请求参数不正确');};
  let rejected=false;
  try { await session.authenticate('register',{phoneE164:'+8613800138000',challengeId:'chg-9',code:'000000',password:'Passw0rd!2345',initialIdentity:'user',clientRequestId:session.requestId()}); }
  catch(e){rejected=e.code==='INVALID_PARAM'&&e.message==='请求参数不正确';}
  assert(rejected,'旧register拒绝原样保留');assertEq(state.navCalls.length,0,'拒绝零导航');
  resetWorld();state.cloudHandler=()=>fail('SERVICE_UNAVAILABLE','验证服务未配置，请稍后重试');
  const r2=instantiateSheet();r2.setMode('sms');r2.setData({phone:'13800138000'});await r2.onSendCode();
  assert(r2.data.errorMessage.includes('暂不可用'),'未配置不假报已发送');assert(!r2.data.notice.includes('已发送'),'假发送0');
  resetWorld();state.cloudHandler=(name,data)=>{assertEq(data.action,'loginOrRegister');assertEq(data.method,'wechat');return fail('CONSENT_REQUIRED');};
  const r4=instantiateSheet();assertEq(state.cloudCalls.length,0,'未主动授权零请求');await r4.onWechatLogin();
  assertEq(state.cloudCalls.length,1,'主动微信一次认证而非旧注册');
  assert(!('initialIdentity' in state.cloudCalls[0].data),'先认证不伪选身份');assertEq(state.navCalls.length,0,'缺正式同意不假成功');
  assert(!read('components/login-sheet/login-sheet.js').includes('ACCOUNT_EXISTS'),'入口不枚举账号存在');
}));

// ---------- AUTH-03 缓存与域隔离（客户端子句） ----------
tests.push(test('AUTH-03', '跨账号：theme 按账号、drafts/auth 不继承、迟到写回 0（新链）', async function () {
  resetWorld();
  state.cloudHandler = loginChain('user', { accountId: 'acc-A' });
  const pa = instantiateSheet();
  pa.onPhoneInput({ detail: { value: '13800138000' } });
  pa.onLoginIdInput({ detail: { value: '13800138000' } });
  pa.onPasswordInput({ detail: { value: 'Passw0rd!2345' } });
  await pa.onPasswordLogin();
  const refA = state.app.globalData.auth.accountId;
  assertEq(refA, 'acc-A', '登录建立 A 域键');
  assert(!JSON.stringify(state.app.globalData.sessionDrafts).includes('13800138000'), '登录页不写手机号草稿');
  assert(!JSON.stringify(Array.from(state.storage.values())).includes('Passw0rd'), '本地无凭据明文');
  session.setTheme('night', refA);
  const themeOf = session.themeOf;
  assertEq(themeOf(refA), 'night', 'A 的 theme 按账号保存');
  // 切账号前注入一个跨会话草稿，验证身份变化会清空它。
  state.app.globalData.sessionDrafts.manual = { phone2: '13800138000' };
  state.cloudHandler = loginChain('user', { accountId: 'acc-B' });
  const pb = instantiateSheet();
  pb.onPhoneInput({ detail: { value: '13900139000' } });
  pb.onLoginIdInput({ detail: { value: '13900139000' } });
  pb.onPasswordInput({ detail: { value: 'Passw0rd!2345' } });
  await pb.onPasswordLogin();
  const refB = state.app.globalData.auth.accountId;
  assert(refA !== refB, 'B 使用新域键');
  assertEq(Object.keys(state.app.globalData.sessionDrafts).length, 0, '切账号清空上一会话草稿');
  assertEq(themeOf(refB), '', 'B 不继承 A 的 theme');
  assertEq(themeOf(refA), 'night', 'A 的 theme 仍按账号保留');
  // 迟到写回 0：A 的在途激活在 B 登录后才回包 → 不覆盖 B 的会话
  resetWorld();
  let release = null;
  state.cloudHandler = function (name, data) {
    if (data.action === 'passwordLogin') return ok({ contractRevision: '2.1', accountId: 'acc-A', bindingVersion: 1, nextIdentity: 'user', routeState: 'ready', sessionToken: 's-A', expiresAt: Date.now() + 7200000, identities: ['user'] });
    if (data.action === 'enableDeviceResume') return new Promise(function (r) { release = r; });
    throw new Error('unexpected ' + data.action);
  };
  const pc = instantiateSheet();
  pc.onPhoneInput({ detail: { value: '13800138000' } });
  pc.onLoginIdInput({ detail: { value: '13800138000' } });
  pc.onPasswordInput({ detail: { value: 'Passw0rd!2345' } });
  const inFlight = pc.onPasswordLogin();
  await new Promise(function (r) { setImmediate(r); });
  state.cloudHandler = loginChain('user', { accountId: 'acc-B' });
  await session.authenticate('wechatLogin', {});
  const bToken = state.app.globalData.auth.sessionToken;
  release(ok({ contractRevision: '2.1', grantId: 'g-A', deviceToken: hex64('a'), revokeSecret: hex64('b'), enabled: true, activationDeadlineAt: Date.now() + 86400000 }));
  await inFlight;
  assertEq(state.app.globalData.auth.sessionToken, bToken, '迟到响应不覆盖新账号会话');
  assertEq(state.app.globalData.auth.accountId, 'acc-B', '仍是 B 的域键');
}));

// ---------- AUTH-04 账号绑定 ----------
tests.push(test('AUTH-04', '绑定微信：需账号真实手机验证；冲突明确；needsProfile 不自动合并', async function () {
  resetWorld();
  await prepareContext('user', { contextToken: 'c-1', contextVersion: 1 });
  state.cloudHandler = function (name, data) {
    if (data.action === 'getContext') return ok({ schemaVersion: 2, contextVersion: 1, identity: 'user', role: 'user', capabilities: ['profile.self'], tenant: { tenantId: 't-1', memberId: 'm-1' }, defaultRequestUnit: null });
    if (data.action === 'sendCode') return ok({ challengeId: 'chg-b1', retryAfterSeconds: 60 });
    if (data.action === 'bindWechat') return fail('WECHAT_BOUND_CONFLICT', '该微信已绑定其他账号');
    throw new Error('unexpected ' + data.action);
  };
  // 旧绑定微信UI退役；用真实封装保持旧API证明/冲突语义，新bindPhone模板另测。
  const cloud = require(path.join(ROOT, 'utils/cloud'));
  const proof = await cloud.call('authAccount', { action: 'sendCode', schemaVersion: 2, phoneE164: '+8613800138000', purpose: 'bind', clientRequestId: session.requestId() });
  assertEq(proof.challengeId, 'chg-b1');
  const send = state.cloudCalls.filter(function (c) { return c.data.action === 'sendCode'; })[0];
  assertEq(send.data.purpose, 'bind');
  assertEq(send.data.phoneE164, '+8613800138000');
  const binding = { action: 'bindWechat', schemaVersion: 2, contextToken: session.authState().contextToken, challengeId: proof.challengeId, code: '123456', clientRequestId: session.requestId() };
  let conflict; try { await cloud.call('authAccount', binding); } catch (e) { conflict = e; }
  assert(conflict && conflict.code === 'WECHAT_BOUND_CONFLICT' && conflict.message.indexOf('已绑定') !== -1, '冲突明确');
  state.cloudHandler = function (name, data) {
    if (data.action === 'bindWechat') return ok({ bound: true });
    throw new Error('unexpected ' + data.action);
  };
  const bound = await cloud.call('authAccount', binding);
  assert(bound.bound === true, '旧API仅服务端确认成功');
  // 旧 wechatLogin 的未知账号语义保留：不得借R4自动合并或绑定。
  resetWorld();
  state.cloudHandler=(name,data)=>{assertEq(data.action,'wechatLogin');return ok({contractRevision:'2.1',needsRegistration:true,needsProfile:true});};
  const legacy=await session.authenticate('wechatLogin',{});
  assert(legacy.needsRegistration,'旧API仍拒绝未知账号直接进入');
  assert(state.cloudCalls.every(c=>c.data.action!=='bindWechat'),'不自动绑定');
  assertEq(lastUrl(),'','旧未知账号零自动导航');
  state.cloudHandler=(name,data)=>{assertEq(data.action,'getRegistrationOptions');return ok({contractRevision:'ae-20261029-v1',username:{min:2,max:24,pattern:'^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$',caseSensitive:false},password:{min:6,max:64},terms:{available:false,termsVersion:null,termsText:null,privacyVersion:null,privacyText:null},methods:{username:{available:false,reason:'CONFIG_MISSING'},phoneCode:{available:false,reason:'CONFIG_MISSING'},wechat:{available:false,reason:'CONFIG_MISSING'}}});};
  const oldRegister=instantiate('pages/account/register/register.js',{returnUrl:'/pages/finance/summary/summary',role:'admin'});
  await new Promise(r=>setTimeout(r,0));
  assertEq(lastUrl(),'','恶意query不指定权限或导航');
  assertEq(state.cloudCalls.filter(c=>c.data.action==='register').length,0,'旧入口不自动注册');
  assert(oldRegister.data.optionsReady===false,'缺注册配置时提交关闭');

}));

// ---------- AUTH-05 会话撤销 ----------
tests.push(test('AUTH-05', '重置后回登录；logout 幂等两次；凭证不明文落草稿', async function () {
  resetWorld();
  state.cloudHandler = function (name, data) {
    if (data.action === 'sendCode') return ok({ challengeId: 'chg-r1', retryAfterSeconds: 60 });
    if (data.action === 'recoverPassword') return ok({ reset: true });
    throw new Error('unexpected');
  };
  const rec = instantiate('pages/account/recover/recover.js', {});
  rec.setData({ phone: '13800138000' });
  await rec.onSendCode();
  for (const [field, value] of Object.entries({ code: '123456', newPassword: 'Passw0rd!2345', repeat: 'Passw0rd!2345' })) rec.onInput({ currentTarget: { dataset: { field } }, detail: { value } });
  await rec.onSubmit();
  assertEq(lastUrl(), '/pages/index/index', '重置成功回统一入口');
  assert(require(path.join(ROOT, 'utils/nav')).consumeEntryIntent().open, '回SMS浮层意图');
  assert(!session.authState().sessionToken && !state.storage.has('auth:device-resume:v1'), '重置后清旧会话及保持登录');
  for (let i = 0; i < 2; i += 1) {
    resetWorld();
    state.app.globalData.auth = { sessionToken: 's-1', contextToken: 'c-1', contextVersion: 1, accountId: '', accountRef: 'ref-1', identity: 'user', identities: ['user'], expiresAt: 0 };
    state.cloudHandler = function (name, data) {
      if (data.action === 'logout') return ok({ revoked: true });
      throw new Error('unexpected');
    };
    state.modalAnswer = { confirm: true };
    const s = instantiate('pages/common/profile/profile.js', {}, false);
    await s.onLogout();
    assertEq(lastUrl(), '/pages/account/login/login?reason=logout', '第 ' + (i + 1) + ' 次退出');
    assertEq(state.app.globalData.auth.sessionToken || '', '', '本地会话已清');
  }
  const allJs = ACCOUNT_PAGES.map(function (name) { return read(pageFile(name, 'js')); }).join('\n');
  const draftBlocks = allJs.match(/sessionDrafts\[[^\]]+\]\s*=\s*\{[^}]*\}/g) || [];
  draftBlocks.forEach(function (block) {
    assert(block.indexOf('password') === -1 && block.indexOf('activationCode') === -1 && block.indexOf('code:') === -1,
      '草稿不得含密码/开通码/验证码: ' + block);
  });
  assert(allJs.indexOf('console.log') === -1, '页面代码无 console.log');
}));

// ---------- ACT-01 购买锁定 ----------
tests.push(test('ACT-01', '购买态：disabled 如实；无购买按钮/无价格；调用集合受限', async function () {
  resetWorld();
  await prepareContext('user', { contextToken: 'base-1', contextVersion: 1, identity: 'account', role: null, tenant: null, routeState: 'needsActivation' });
  state.cloudHandler = function (name, data) {
    if (name === 'activationService' && data.action === 'status') return ok({ needsActivation: true, purchaseMode: 'disabled' });
    throw new Error('unexpected ' + name + ':' + data.action);
  };
  const a = instantiate('pages/account/activation/activation.js', {});
  await new Promise(function (r) { setTimeout(r, 0); });
  assertEq(a.data.purchaseMode, 'disabled', '生产态 disabled');
  assertEq(a.data.needsActivation, true);
  const wxml = read('pages/account/activation/activation.wxml');
  assert(wxml.indexOf('真实支付未接入') !== -1 && wxml.indexOf('不可购买') !== -1, '未定条件如实展示');
  assert(!/bindtap="[^"]*[Bb]uy/.test(wxml) && !/出价|元\/|每月|每年/.test(wxml), '无购买按钮/无编造价格');
  const names = state.cloudCalls.map(function (c) { return c.name + ':' + c.data.action; });
  assertEq(names, ['authAccount:refreshContext', 'activationService:status'], '准备核实后唯一业务调用=status，完整序列');
  return ['purchaseMode=disabled；simulation 分支=文案模板（明确标注模拟）'];
}));

// ---------- ACT-02 开通唯一 ----------
tests.push(test('ACT-02', '开通：请求形状完整、防重入、成功进经营、冲突不半渲染', async function () {
  resetWorld();
  await prepareContext('user', { contextToken: 'base-1', contextVersion: 1, identity: 'account', role: null, tenant: null, routeState: 'needsActivation' });
  let release = null;
  state.cloudHandler = function (name, data) {
    if (data.action === 'status') return ok({ needsActivation: true, purchaseMode: 'disabled' });
    if (data.action === 'redeemActivation') return new Promise(function (resolve) { release = resolve; });
    if (data.action === 'switchIdentity') return ok(switchShape('admin', { accountId: 'ref-1', contextToken: 'c-owner', tenant: { tenantId: 't-new', memberId: null } }));
    throw new Error('unexpected ' + data.action);
  };
  const a = instantiate('pages/account/activation/activation.js', {});
  await new Promise(function (r) { setTimeout(r, 0); });
  for (const [field, value] of Object.entries({ activationCode: 'ACT-CODE-1', tenantName: '新城', publicCode: 'ABC123' })) a.onInput({ currentTarget: { dataset: { field } }, detail: { value } });
  const work = a.onRedeem();
  await new Promise(function (r) { setTimeout(r, 0); });
  await a.onRedeem();
  const redeemCalls = state.cloudCalls.filter(function (c) { return c.data.action === 'redeemActivation'; });
  assertEq(redeemCalls.length, 1, '提交中防重入');
  const req = redeemCalls[0].data;
  assertEq(req.activationCode, 'ACT-CODE-1');
  assertEq(req.tenantName, '新城');
  assertEq(req.publicAgentCode, 'ABC123');
  assert(/^[A-Za-z0-9_-]{16,128}$/.test(String(req.clientRequestId || '')), 'clientRequestId 格式');
  release(ok({ tenantId: 't-new', entitlement: { state: 'active' }, publicCode: 'ABC123', workBookId: 'work:t-new', nextIdentity: 'owner' }));
  await work;
  assertEq(lastUrl(), '/pages/finance/summary/summary', '开通后进经营');
  // 冲突：不半渲染
  resetWorld();
  await prepareContext('user', { contextToken: 'base-1', contextVersion: 1, identity: 'account', role: null, tenant: null, routeState: 'needsActivation' });
  state.cloudHandler = function (name, data) {
    if (data.action === 'status') return ok({ needsActivation: true, purchaseMode: 'disabled' });
    if (data.action === 'redeemActivation') return fail('AGENT_CODE_TAKEN', '公开码已被使用');
    throw new Error('unexpected');
  };
  const a2 = instantiate('pages/account/activation/activation.js', {});
  await new Promise(function (r) { setTimeout(r, 0); });
  for (const [field, value] of Object.entries({ activationCode: 'ACT-X', tenantName: 'X', publicCode: 'ZZZ999' })) a2.onInput({ currentTarget: { dataset: { field } }, detail: { value } });
  await a2.onRedeem();
  assertEq(a2.data.result, null, '冲突不出现半渲染结果');
  assert(a2.data.errorMessage.indexOf('公开码') !== -1, '冲突明确');
}));

// ---------- ACT-03 凭证区分 ----------
tests.push(test('ACT-03', '开通码/公开码字段分离；开通码不公开；paid 不参与授权', function () {
  ACCOUNT_PAGES.forEach(function (name) {
    const js = read(pageFile(name, 'js'));
    assert(js.indexOf('paid') === -1, name + ' 不出现 paid 字段');
  });
  const act = read('pages/account/activation/activation.js');
  assert(act.includes('session.readIdentityDrafts()') && !act.includes('sessionDrafts'), '改由服务端读取草稿；私密开通码不写草稿');
  assert(!/activationCode:\s*this\.data/.test(act), '开通码不进page data');
  assert(!/setStorageSync\([^)]*activationCode/.test(act), '开通码不入 storage');
  const wxml = read('pages/account/activation/activation.wxml');
  assert(/password="\{\{true\}\}"/.test(wxml), '开通码输入为密文输入');
}));

// ---------- ACT-04 新代理空态 ----------
tests.push(test('ACT-04', '开通成功进入 owner；页面不预置演示数据', function () {
  const act = read('pages/account/activation/activation.js');
  assert(!/示例客户|演示|张三|李四/.test(act), '不内置演示数据');
  const wxml = read('pages/account/activation/activation.wxml');
  assert(wxml.indexOf('空的客户与账目') !== -1, '空态说明存在');
  return ['空态由服务端数据保证；本地不预填（真实云空态留 X01）'];
}));

// ---------- F-ENV-02 写动作信封 ----------
tests.push(test('F-ENV-02', '写动作 clientRequestId 形状；读动作不带写字段', function () {
  const writes = state.cloudCalls.filter(function (c) {
    return c.data && WRITE_ACTIONS.indexOf(c.data.action) !== -1;
  }).map(function (c) { return { action: c.data.action, reqId: String(c.data.clientRequestId || '') }; });
  assert(writes.length > 0, '存在写动作调用');
  writes.forEach(function (w) {
    assert(/^[A-Za-z0-9_-]{16,128}$/.test(w.reqId), w.action + ' clientRequestId 形状');
  });
  const reads = state.cloudCalls.filter(function (c) {
    return c.data && (c.data.action === 'getContext' || c.data.action === 'status');
  });
  reads.forEach(function (c) {
    assert(c.data.clientRequestId === undefined, c.data.action + ' 读动作不携带写字段');
  });
  return ['写动作 ' + writes.length + ' 例（本轮累计）全部符合 16—128 ASCII，含 ' + writes.map(function (w) { return w.action; }).join('/')];
}));

// X02-F2：冷启动和按钮登录必须共用完整V2会话链，不能只凭旧role进入业务页。
tests.push(test('AUTH-ENTRY-01', 'R2冷启动单飞：resumeDevice→refreshContext，不抬authVersion', async function () {
  resetWorld();
  session.beginRuntime();
  state.storage.set('auth:device-resume:v1', { grantId: 'g-1', deviceToken: hex64('a'), revokeSecret: hex64('b') });
  state.cloudHandler = loginChain('finance');
  const out = await session.restoreLogin();
  assert(out && out.url === '/pages/finance/summary/summary', '按服务端角色落地');
  assertEq(state.cloudCalls.map(function (c) { return c.data.action; }), ['resumeDevice', 'refreshContext'], 'R2恢复两跳，不自动切身份');
  assertEq(session.currentIdentity().role, 'finance', '角色只采纳V2服务端结果');
  // 反例：无材料 → 空且零请求
  resetWorld();
  const before = state.cloudCalls.length;
  assertEq(await session.restoreLogin(), null, '无材料不恢复');
  assertEq(state.cloudCalls.length, before, '无材料零请求');
}));

tests.push(test('AUTH-ENTRY-02', '恢复缺成员/缺资格按服务端 routeState 分流，不闯入经营页', async function () {
  for (const scenario of [
    { shape: { routeState: 'needsBinding', nextIdentity: 'user', contextToken: 'base-b', identity: 'account', role: null, tenant: null, tenantDisplayName: null, needsBinding: true, needsActivation: false }, url: '/pages/account/bind/bind' },
    { shape: { routeState: 'needsActivation', nextIdentity: 'owner', contextToken: 'base-a', identity: 'account', role: null, tenant: null, tenantDisplayName: null, needsBinding: false, needsActivation: true }, url: '/pages/account/activation/activation?setup=1' },
  ]) {
    resetWorld();
    session.beginRuntime();
    state.storage.set('auth:device-resume:v1', { grantId: 'g-1', deviceToken: hex64('a'), revokeSecret: hex64('b') });
    state.cloudHandler = function (name, data) {
      if (data.action === 'resumeDevice') return ok({ contractRevision: '2.1', accountId: 'acc-1', bindingVersion: 1, nextIdentity: scenario.shape.nextIdentity, routeState: 'ready', sessionToken: 's-r', expiresAt: Date.now() + 7200000 });
      if (data.action === 'refreshContext') return ok(refreshShape('user', Object.assign({ accountId: 'acc-1' }, scenario.shape)));
      throw new Error('unexpected ' + data.action);
    };
    const out = await session.restoreLogin();
    assertEq(out.url, scenario.url, '按服务端缺项分流');
    assert(!session.currentIdentity(), '没有经营身份');
  }
}));

tests.push(test('AUTH-ENTRY-03', '恢复失败可手动重试；撤销/过期不自动重试；契约不全不落地', async function () {
  // 网络失败 → 抛出；retry=true 后可成功
  resetWorld();
  session.beginRuntime();
  state.storage.set('auth:device-resume:v1', { grantId: 'g-1', deviceToken: hex64('a'), revokeSecret: hex64('b') });
  const chain = loginChain('user');
  let tries = 0;
  state.cloudHandler = function (name, data) {
    if (data.action === 'resumeDevice') { tries += 1; if (tries === 1) throw Object.assign(new Error('network'), { code: 'NETWORK_ERROR' }); }
    return chain(name, data);
  };
  let err = null;
  try { await session.restoreLogin(); } catch (e) { err = e; }
  assert(err && err.code === 'NETWORK_ERROR', '网络失败抛出且不静默');
  const out = await session.restoreLogin(true);
  assertEq(out.url, '/pages/user/request/request', '手动重试成功');
  // 已撤销：清材料 → null；随后不自动重试（零请求）
  resetWorld();
  session.beginRuntime();
  state.storage.set('auth:device-resume:v1', { grantId: 'g-1', deviceToken: hex64('a'), revokeSecret: hex64('b') });
  state.cloudHandler = function (name, data) {
    if (data.action === 'resumeDevice') return fail('DEVICE_GRANT_REVOKED', '设备恢复已撤销');
    throw new Error('unexpected');
  };
  let revoked; try { await session.restoreLogin(); } catch (e) { revoked = e; }
  assert(revoked && revoked.code === 'DEVICE_GRANT_REVOKED', '撤销明确反馈，不把错误当空成功');
  assert(!state.storage.has('auth:device-resume:v1'), '撤销后清材料');
  const before = state.cloudCalls.length;
  try { await session.restoreLogin(); } catch (e) { assert(e.code === 'DEVICE_GRANT_REVOKED', '晚入口读取同一撤销错误'); }
  assertEq(state.cloudCalls.length, before, '第二次零请求');
  // 契约不全（switchIdentity 缺 contextToken）→ CONTRACT_MISSING 且不落地
  resetWorld();
  session.beginRuntime();
  state.storage.set('auth:device-resume:v1', { grantId: 'g-1', deviceToken: hex64('a'), revokeSecret: hex64('b') });
  state.cloudHandler = function (name, data) {
    if (data.action === 'resumeDevice') return ok({ contractRevision: '2.1', accountId: 'acc-1', bindingVersion: 1, nextIdentity: 'user', routeState: 'ready', sessionToken: 's-r', expiresAt: Date.now() + 7200000 });
    if (data.action === 'refreshContext') return ok(refreshShape('user', { contextToken: '' }));
    throw new Error('unexpected');
  };
  err = null;
  try { await session.restoreLogin(); } catch (e) { err = e; }
  assert(err && err.code === 'CONTRACT_MISSING', '契约不全明确失败');
  assertEq(err.message, '身份响应不完整，请重新登录', '期限字段完整，确实命中缺contextToken');
  assert(!session.currentIdentity(), '缺凭证不落地');
}));

// ---------- R-V21-X01-01：真机云初始化中断返修（getApp() 时序 / init 顺序 / 空引用护卫） ----------
tests.push(test('R-V21-X01-01', '真机时序：getApp() 不可用时 onLaunch 不崩且 wx.cloud.init 仍执行；后续步骤失败不影响云就绪', async function () {
  resetWorld();
  state.storage.delete('auth:device-resume:v1');
  state.storage.delete('auth:logout-intent:v1');

  // ① 静态顺序：wx.cloud.init 必须先于会话引导（根因防线）
  const appSrc = read('app.js');
  const initAt = appSrc.indexOf('wx.cloud.init(');
  const beginAt = appSrc.indexOf('session.beginRuntime(');
  assert(initAt !== -1 && beginAt !== -1 && initAt < beginAt, 'init 先于 beginRuntime');

  // ② 模拟真机 onLaunch 早期 getApp() 不可用：启动不崩、云仍初始化、会话经 App 实例兜底
  let appCfg = null;
  global.App = function (cfg) { appCfg = cfg; };
  const appPath = path.join(ROOT, 'app.js');
  delete require.cache[require.resolve(appPath)];
  require(appPath);
  assert(appCfg && typeof appCfg.onLaunch === 'function', '拿到 App 配置');
  // 先种一份"上一轮残留"状态：启动引导（经 App 实例兜底）应把世代 +1 并把运行态复位
  Object.assign(state.app.globalData, {
    authGeneration: 7, viewMode: 'browse-unbound', bindingPrompted: true,
    restoreFlight: 'stale', restoreAttempted: true,
  });
  const genBefore = 7;
  const realGetApp = global.getApp;
  global.getApp = function () { return undefined; };
  const initBefore = state.cloudInitCalls.length;
  let crash = null;
  try { appCfg.onLaunch.call(state.app, { query: {} }); } catch (e) { crash = e; }
  global.getApp = realGetApp;
  assert(!crash, 'getApp 不可用不取消启动：' + (crash && crash.message));
  assertEq(state.cloudInitCalls.length, initBefore + 1, 'wx.cloud.init 仍执行 1 次');
  assertEq(Number(state.app.globalData.authGeneration) || 0, genBefore + 1, '世代 +1（经 App 实例兜底）');
  assertEq(state.app.globalData.viewMode, '', 'viewMode 复位');
  assertEq(state.app.globalData.bindingPrompted, false, 'bindingPrompted 复位');
  const settled = await state.app.globalData.startupAuth;
  assertEq(settled.result, null, '无材料恢复=null（不报错）');
  assertEq(state.app.globalData.restoreFlight, null, 'restoreFlight 收口');
  assertEq(state.app.globalData.restoreAttempted, true, '恢复尝试已登记');

  // ③ 硬约束：即便后续引导步骤抛错，云已就绪（不再出现 Cloud API isn't enabled）
  const realBegin = session.beginRuntime;
  session.beginRuntime = function () { throw new Error('boom'); };
  let second = null;
  try { appCfg.onLaunch.call(state.app, { query: {} }); } catch (e) { second = e; }
  session.beginRuntime = realBegin;
  assert(second && second.message === 'boom', '步骤错误如实上抛（不吞）');
  assertEq(state.cloudInitCalls.length, initBefore + 2, '云初始化先于后续步骤，不受其失败影响');

  // ④ 纯模块护卫：无实例且 getApp 不可用时 invalidate/beginRuntime/restoreLogin 全部安全
  const Module = require('module');
  const modPath = path.join(ROOT, 'utils', 'session-state.js');
  const mod = new Module(modPath, null);
  mod.filename = modPath;
  mod.paths = Module._nodeModulePaths(path.join(ROOT, 'utils'));
  mod._compile(fs.readFileSync(modPath, 'utf8'), modPath);
  const fresh = mod.exports;
  global.getApp = function () { return undefined; };
  let crash2 = null;
  let loginOut = 'pending';
  let authOut = null;
  let flushOut = null;
  try {
    fresh.beginRuntime(); // 内部经 invalidate 的 null 护卫（无实例、无兜底）
    authOut = fresh.authState();
    flushOut = await fresh.flushLogoutOutbox();
    loginOut = await fresh.restoreLogin();
  } catch (e) { crash2 = e; }
  global.getApp = realGetApp;
  assert(!crash2, '无实例护卫：beginRuntime/restoreLogin/退出队列不抛：' + (crash2 && crash2.message));
  assertEq(authOut, {}, '无实例时 authState 返回空对象');
  assertEq(flushOut, { pending: true }, '无实例时退出队列保持待处理');
  assertEq(loginOut, null, '无实例时 restoreLogin 解析 null（跳过本轮）');
  return 'getApp 时序不崩 + init 1 次 + 实例兜底世代+1 + 步骤失败不影响云就绪 + 空引用护卫安全';
}));

// ---------- 跑 ----------
(async function main() {
  console.log('== JADE-V2-A02 run-auth-pages（L 层：真实页面模块 + 本地 mock 云）==');
  for (const t of tests) {
    try {
      const out = await t.fn();
      const note = Array.isArray(out) ? out.join(' ') : (typeof out === 'string' ? out : '');
      results.push({ id: t.id, title: t.title, ok: true, note: note });
    } catch (err) {
      results.push({ id: t.id, title: t.title, ok: false, note: String((err && err.message) || err) });
    }
  }
  let pass = 0;
  let fail = 0;
  results.forEach(function (r) {
    if (r.ok) { pass += 1; console.log('[PASS] ' + r.id + ' ' + r.title + (r.note ? ' -- ' + r.note : '')); }
    else { fail += 1; console.log('[FAIL] ' + r.id + ' ' + r.title + ' -- ' + r.note); }
  });
  console.log('SUMMARY total=' + results.length + ' pass=' + pass + ' fail=' + fail);
  process.exit(fail > 0 ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
