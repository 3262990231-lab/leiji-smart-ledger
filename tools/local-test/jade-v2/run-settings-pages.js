/**
 * JADE-V2-A07 · 设置域六页 / 夜间令牌 / 默认申报单位 —— 离线页面层断言（L 层）。
 *
 * USAGE: node tools/local-test/jade-v2/run-settings-pages.js
 *
 * 逐条对齐本包 caseId：VIS-14、VIS-17、VIS-18、CUS-05、AUTH-03、AUTH-04、UNT-01、UNT-02、
 * UNT-03；另含 F-ENV-07（V2 信封/保留字段/clientRequestId 形状）与入口去向核对。
 * 真实页面模块 + 本地 mock 云与 wx；证据层为 L，不顶替 W/CLOUD/R/D；
 * 服务端语义（绑定拒绝、凭证不变、CAS/INVALID_PARAM/FORBIDDEN 的判定与并发）在 B02/B03 的
 * run-auth/run-auth-pages；微信、真云、真机与 C 审归 X。
 *
 * EXIT CODE: 0 = 全 PASS，1 = 至少一条 FAIL。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..', '..');

// ---------- mock 环境 ----------

const state = {
  storage: new Map(),
  navCalls: [],
  toasts: [],
  cloudCalls: [],
  handler: null,
  phoneCalls: [],
  clipboard: [],
  shareApiCalls: 0,
  modalAnswer: { confirm: false, cancel: true },
  pages: [],
  app: { globalData: {} },
  serverPreferences: new Map(),
};

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showLoading() {}, hideLoading() {},
  showToast(options) { state.toasts.push(options && options.title); },
  showModal(options) {
    const answer = state.modalAnswer || {};
    return Promise.resolve({ confirm: !!answer.confirm, cancel: !!answer.cancel });
  },
  nextTick(cb) { setTimeout(cb, 0); },
  pageScrollTo() {},
  stopPullDownRefresh() {},
  navigateTo(options) { state.navCalls.push({ type: 'navigateTo', url: options && options.url }); },
  navigateBack(options) { state.navCalls.push({ type: 'navigateBack', delta: options && options.delta }); },
  redirectTo(options) { state.navCalls.push({ type: 'redirectTo', url: options && options.url }); },
  reLaunch(options) { state.navCalls.push({ type: 'reLaunch', url: options && options.url }); },
  makePhoneCall(options) { state.phoneCalls.push(options && options.phoneNumber); },
  setClipboardData(options) { state.clipboard.push(options && options.data); },
  showShareMenu() { state.shareApiCalls += 1; },
  hideShareMenu() { state.shareApiCalls += 1; },
  shareAppMessage() { state.shareApiCalls += 1; },
  scanCode(options) { if (state.scanResult && options && typeof options.success === 'function') options.success(state.scanResult); },
  getWindowInfo() { return { windowHeight: 780, windowWidth: 390, statusBarHeight: 20 }; },
  getSystemInfoSync() { return { windowHeight: 780, windowWidth: 390, statusBarHeight: 20 }; },
  getMenuButtonBoundingClientRect() { return { top: 26, height: 32, left: 280, right: 365, bottom: 58 }; },
  createSelectorQuery() {
    const query = {
      in() { return query; },
      select() { return query; },
      selectAll() { return query; },
      boundingClientRect() { return query; },
      exec() { return query; },
    };
    return query;
  },
  cloud: {
    callFunction(options) {
      state.cloudCalls.push({ name: options.name, data: clone(options.data || {}) });
      if (options.name === 'authAccount' && options.data.action === 'refreshContext') return Promise.resolve(clockRefresh(options.data));
      if (!state.handler) return Promise.reject(new Error('mock: no handler'));
      return Promise.resolve().then(function () { return state.handler(options.name, options.data); });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return []; };

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function sha256(rel) { return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex'); }

const session = require(path.join(ROOT, 'utils', 'session-state.js'));
const CONFIG = require(path.join(ROOT, 'utils', 'config.js'));

function loadPage(rel) {
  let def = null;
  global.Page = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!def) throw new Error('Page() not called by ' + rel);
  return def;
}

function applyPatch(obj, patch) {
  Object.keys(patch || {}).forEach(function (key) {
    const value = patch[key];
    if (key.indexOf('.') === -1) { obj[key] = value; return; }
    const parts = key.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i += 1) {
      if (cur[parts[i]] === null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  });
}

function instantiate(rel, query) {
  const def = loadPage(rel);
  const inst = { data: clone(def.data || {}) };
  inst.setData = function (patch) { applyPatch(inst.data, patch || {}); };
  inst.triggerEvent = function () {};
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  if (typeof def.onLoad === 'function') def.onLoad.call(inst, query || {});
  // 登记以便下一测试前统一标记卸载，防止旧页面的 watchPage 订阅跨测试发请求。
  state.pages.push(inst);
  return inst;
}

function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function flush(rounds) {
  const n = Number(rounds) || 6;
  for (let i = 0; i < n; i += 1) await new Promise(function (r) { setImmediate(r); });
}

// ---------- 断言 ----------

const tests = [];
function test(id, title, fn) { return { id, title, fn }; }
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function assertEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ' got ' + a);
}

function ok(data) { return { result: { code: 0, data: data } }; }
function fail(code, message) { return { result: { code: code, message: message || code, requestId: 'r-1', retryable: false } }; }

/** X00-F2 冻结保留字段全表——任何页面调用出现即失败。 */
const RESERVED = ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
  'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'];
const WRITE_ACTIONS = ['updatePreferences', 'updateProfile', 'updatePersonalProfile', 'updateServiceProfile', 'update', 'logout'];

function callsOf(name, action) {
  return state.cloudCalls.filter(function (call) {
    return call.name === name && (!action || call.data.action === action);
  });
}

// AF-A07: semantic brand oracle. Overrides are in-memory mutation inputs for the same oracle.
function assertBrandPreserved(overrides) {
  const o = overrides || {}, Module = require('module');
  const CONFIG = require(path.join(ROOT, 'utils/config.js'));
  const scale = require(path.join(ROOT, 'tools/local-test/scale-map.js'));
  const readCss = (rel, seen = new Set()) => {
    if (seen.has(rel)) return ''; seen.add(rel);
    return read(rel).replace(/@import\s+["']([^"']+)["'];/g, (_, p) =>
      readCss(path.posix.normalize(path.posix.join(path.posix.dirname(rel), p)), seen));
  };
  const markup = o.template === undefined ? read('components/brand-mark/brand-mark.wxml') : o.template;
  const style = o.style === undefined ? readCss('components/brand-mark/brand-mark.wxss') : o.style;
  assert(!/<(?:image|cover-image|canvas)\b|url\(/i.test(markup + style), 'brand must remain pure text');
  assert(markup.includes('role="text"') && markup.includes('aria-label="{{readingName}}"') && markup.includes('{{name}}'), 'brand reading/name bindings');
  const routes = ['pages/admin/customer-list/customer-list', 'pages/admin/staff-detail/staff-detail',
    'pages/admin/customer-assign/customer-assign', 'pages/sales/customers/customers', 'pages/staff/note-edit/note-edit'];
  for (const route of routes) {
    const page = o.pages && Object.prototype.hasOwnProperty.call(o.pages, route) ? o.pages[route] : read(route + '.wxml');
    assert(!/磊记\s*[·，]|<image\b/i.test(page), route + ' no second brand/image');
    for (const width of [320, 375, 390, 430]) for (const night of [false, true]) {
      const parent = (page.match(/<view\b[^>]*class="([^"]+)"/) || [])[1];
      assert(parent, route + ' root exists');
      const classes = parent.replace(/\{\{[\s\S]*?\}\}/g, '') + (night ? ' jade--night' : '');
      const html = '<view class="' + classes + '">' + markup.replace('{{a04NightClass}}', night ? 'jade--night' : '') + '</view>';
      const nodes = scale.createResolver(readCss('app.wxss') + '\n' + style + '\n' + readCss(route + '.wxss')).scanWxml(html, { width });
      const brand = nodes.find(n => n.classes.includes('brand-mark'));
      assert(brand && brand.sizePx === 13 && brand.weight === 500, route + ' effective brand 13px/500');
      const child = nodes.find(n => n.tag === 'text' && (n.ancestorClasses || []).some(c => c.includes('brand-mark')));
      assert(child && child.sizePx === 13 && child.weight === 500, route + ' inherited brand text 13px/500');
    }
  }
  const filename = path.join(ROOT, 'components/brand-mark/brand-mark.js');
  const source = o.source === undefined ? read('components/brand-mark/brand-mark.js') : o.source;
  let def; const prior = global.Component;
  global.Component = value => { def = value; };
  try { const loaded = new Module(filename, module); loaded.filename = filename;
    loaded.paths = Module._nodeModulePaths(path.dirname(filename)); loaded._compile(source, filename);
  } finally { global.Component = prior; }
  assert(def && def.lifetimes && typeof def.lifetimes.attached === 'function' && def.pageLifetimes && typeof def.pageLifetimes.show === 'function', 'brand actual lifecycle hooks');
  const props = Object.fromEntries(Object.entries(def.properties || {}).map(([k,v]) => [k,v.value]));
  const c = Object.assign({ data: Object.assign({}, props, JSON.parse(JSON.stringify(def.data))), setData(p) { Object.assign(this.data,p); } }, def.methods);
  const theme = session.themeOf();
  try {
    session.setTheme('light'); def.lifetimes.attached.call(c);
    assertEq(c.data.name, '磊记', 'default brand text'); assertEq(c.data.readingName, '磊记', 'default reading');
    assertEq(c.data.textStyle, 'color:' + CONFIG.THEME.jade.brand + ';', 'light brand color');
    c.data.agentName = '  测试代理  '; def.observers['agentName, tone'].call(c);
    assertEq(c.data.name, '磊记 · 测试代理', 'agent brand text'); assertEq(c.data.readingName, '磊记，测试代理', 'agent reading');
    session.setTheme('night'); def.pageLifetimes.show.call(c);
    assertEq(c.data.a04NightClass, 'jade--night', 'show refreshes night class');
    assertEq(c.data.textStyle, 'color:' + require(path.join(ROOT,'utils/jade-theme')).getTokens('night').text + ';', 'night brand color');
    c.data.tone = 'jade'; def.observers['agentName, tone'].call(c);
    assertEq(c.data.textStyle, 'color:#FFFFFF;', 'jade tone stays white');
    c.data.tone = 'light'; session.setTheme('light'); def.pageLifetimes.show.call(c);
    assertEq(c.data.a04NightClass, '', 'show refreshes back to light');
    assertEq(c.data.textStyle, 'color:' + CONFIG.THEME.jade.brand + ';', 'light color restored');
  } finally { session.setTheme(theme); }
  return 'pure text13/500; actual component/lifecycle/agent/reading/light/night/jade; five pages preserved';
}

// ---------- 世界 ----------

// F1: explicit auth-only transport fixture. Real applyContext/ensureContext own the anchor.
// Exact business checkpoints from archived real-source runs, not learned from this test execution.
// Explicit complete sequences derived from the specified stimuli, never learned at runtime.
const seq = text => text ? text.split(',') : [];
const FINAL_SEQUENCES = {
  'VIS-14': [seq('authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences,authAccount:getContext,authAccount:updatePreferences,authAccount:refreshContext,authAccount:getContext,authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences')],
  'VIS-14b': [seq('authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences')],
  'VIS-17': [seq('tenantSettings:publicInfo,tenantSettings:publicInfo,tenantSettings:publicInfo')],
  'VIS-18': [[]], 'CUS-05': [seq('authAccount:refreshContext,tenantSettings:get')],
  'AUTH-03': [seq('authAccount:refreshContext,authAccount:getContext')],
  'AUTH-04': [seq('authAccount:refreshContext,authAccount:getProfile,authAccount:updatePersonalProfile,authAccount:updateServiceProfile,authAccount:getProfile,authAccount:updateServiceProfile,authAccount:updateServiceProfile')],
  'UNT-01': [seq('authAccount:refreshContext,tenantSettings:get')],
  'UNT-02': [seq('authAccount:refreshContext,tenantSettings:get,tenantSettings:update')],
  'UNT-03': [seq('authAccount:refreshContext,tenantSettings:get,tenantSettings:update')],
  'F-ENV-07': [seq('authAccount:refreshContext,authAccount:getContext,authAccount:getContext,authAccount:updatePreferences,authAccount:getProfile,authAccount:updatePersonalProfile,tenantSettings:publicInfo,tenantSettings:get,tenantSettings:update,tenantSettings:publicInfo,authAccount:logout')],
  'NAV-ENTRY': [seq('authAccount:refreshContext,userList:employeesV2,agentCode:pendingChanges')],
};
const MID_SEQUENCES = {
  'VIS-14': [seq('authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences,authAccount:getContext,authAccount:updatePreferences'),seq('authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences,authAccount:getContext,authAccount:updatePreferences,authAccount:refreshContext,authAccount:getContext')],
  'VIS-14b': [seq('authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences,authAccount:getContext,authAccount:updatePreferences'),seq('authAccount:refreshContext,authAccount:getContext'),seq('authAccount:refreshContext,authAccount:getContext,authAccount:updatePreferences')],
  'AUTH-03': [seq('authAccount:refreshContext,authAccount:getContext'),seq('authAccount:refreshContext,authAccount:getContext,authAccount:refreshContext,authAccount:getContext'),seq('authAccount:refreshContext,authAccount:getContext,authAccount:refreshContext,authAccount:getContext,authAccount:refreshContext,authAccount:getContext')],
  'UNT-01': [[],seq('authAccount:refreshContext,tenantSettings:get,tenantSettings:update,tenantSettings:update')],
  'NAV-ENTRY': [seq('authAccount:refreshContext,authAccount:getContext,authAccount:getProfile,authAccount:logout'),seq('authAccount:refreshContext,authAccount:getContext,oilRecord:list')],
};
function assertSequence(id, actions, stage, initial) {
  if (stage !== 'case-end' && initial && actions.length === 0) return;
  const choices = stage === 'case-end' ? FINAL_SEQUENCES[id] : MID_SEQUENCES[id];
  assert(Array.isArray(choices) && choices.some(expected => JSON.stringify(expected) === JSON.stringify(actions)),
    'F1 complete sequence mismatch ' + id + '/' + stage + ': ' + JSON.stringify(actions));
}
let fixtureCaseId = 'load', fixtureTraceSequence = 0, fixtureLastCalls = null, fixtureLastLength = -1, fixtureLastCase = '';
function clockTrace(stage) {
  if (stage !== 'case-end' && fixtureLastCase === fixtureCaseId && fixtureLastCalls === state.cloudCalls && fixtureLastLength === state.cloudCalls.length) return;
  const actions = state.cloudCalls.map(c => c.name + ':' + c.data.action);
  assertSequence(fixtureCaseId, actions, stage, state.handler === null);
  console.log('TRACE F1 ' + JSON.stringify({ caseId: fixtureCaseId, phase: ++fixtureTraceSequence, stage, role: state.app.globalData.role || '', actions }));
  fixtureLastCase = fixtureCaseId; fixtureLastCalls = state.cloudCalls; fixtureLastLength = state.cloudCalls.length;
}

function clockRefresh(data) {
  const a = session.authState(), g = state.app.globalData, now = Date.now();
  assertEq(Object.keys(data).sort(), ['action', 'clientRequestId', 'schemaVersion', 'sessionToken'], 'F1 exact refresh request');
  assertEq(data.sessionToken, a.sessionToken, 'F1 refresh retains the current short session');
  assertEq(data.schemaVersion, 2, 'F1 refresh schema');
  assert(a.sessionToken && a.accountId && a.nextIdentity && a.routeState, 'F1 complete fixture scope before verification');
  console.log('TRACE F1 PREP ' + JSON.stringify({ caseId: fixtureCaseId, actions: ['authAccount:refreshContext'], businessWrites: 0, switchIdentity: 0 }));
  return ok({ serverNowMs: now, sessionExpiresAt: now + 3600000, expiresAt: now + 3600000, contextExpiresAt: now + 300000,
    accountId: a.accountId, nextIdentity: a.nextIdentity, identity: a.identity, role: a.role, routeState: a.routeState,
    tenant: a.tenant, tenantDisplayName: g.attribution && (g.attribution.tenantDisplayName || g.attribution.tenantName),
    bindingVersion: a.bindingVersion, contextVersion: a.contextVersion, contextToken: a.contextToken });
}
function setAuth(role, openid, profileExtra) {
  const identity = role === 'admin' ? 'owner' : 'user';
  clockTrace('before-setAuth');
  const selectedRole = role || 'user';
  const fixtureNow = Date.now();
  session.applyContext({
    sessionToken: 's-1', contextToken: 'ctx-1', contextVersion: 1,
    accountId: openid || 'u1', accountRef: openid || 'u1', identity: identity,
    identities: ['user'], nextIdentity: selectedRole === 'admin' ? 'owner' : 'user', role: selectedRole, routeState: 'ready',
    tenant: { tenantId: 't-1', memberId: selectedRole === 'admin' ? null : 'fixture-member' }, bindingVersion: 1,
    sessionExpiresAt: fixtureNow + 3600000, expiresAt: fixtureNow + 3600000, contextExpiresAt: fixtureNow + 300000,
  });
  const profile = Object.assign({
    tenant_id: 't-1', is_active: true, deleted: false,
    nick_name: '老李', shop_address: 'A店', phone: '13800138000',
  }, profileExtra || {});
  state.app.globalData.profile = profile;
  state.app.globalData.attribution = { tenantId: 't-1', tenantName: '莆田' };
  session.updateSession({
    openid: openid || 'u1', role: role || 'user',
    profile: profile, attribution: state.app.globalData.attribution,
  });
}

function resetWorld(role, openid, profileExtra, boundary) {
  if (!boundary) clockTrace('before-resetWorld');
  state.storage = new Map();
  state.serverPreferences = new Map([[openid || 'u1', { theme: 'light', version: 1 }]]);
  state.navCalls = [];
  state.toasts = [];
  state.cloudCalls = [];
  state.handler = null;
  state.phoneCalls = [];
  state.clipboard = [];
  state.shareApiCalls = 0;
  state.modalAnswer = { confirm: false, cancel: true };
  state.scanResult = null;
  // 旧测试的页面订阅仍在 session-state 的 listeners 中：标记已卸载，reset 回调即静默。
  (state.pages || []).forEach(function (p) { p._unloaded = true; });
  state.pages = [];
  state.app = { globalData: {} };
  session.beginRuntime(state.app);
  setAuth(role || 'user', openid || 'u1', profileExtra);
}

function defaultHandler(opt) {
  const conf = opt || {};
  return function (name, data) {
    if (name === 'authAccount') {
      if (data.action === 'getContext') {
        if (conf.getContext) return conf.getContext(data);
        const identity = session.currentIdentity();
        const role = identity ? identity.role : 'user';
        return ok({
          schemaVersion: 2, contextVersion: 1,
          identity: role === 'admin' ? 'owner' : 'user', role: role || 'user',
          capabilities: ['profile.self'], tenant: { tenantId: 't-1', memberId: 'm-1' },
          defaultRequestUnit: 'yuan',
          preferences: clone(state.serverPreferences.get(session.authState().accountId) || { theme: 'light', version: 1 }),
        });
      }
      if (data.action === 'updatePreferences') {
        if (conf.updatePreferences) return conf.updatePreferences(data);
        const owner = session.authState().accountId;
        const current = state.serverPreferences.get(owner) || { theme: 'light', version: 1 };
        if (data.version !== current.version) return fail('VERSION_CONFLICT');
        const next = { theme: data.theme, version: current.version + 1 };
        state.serverPreferences.set(owner, next); return ok({ preferences: clone(next), version: next.version });
      }
      if (data.action === 'updateProfile') {
        return conf.updateProfile ? conf.updateProfile(data)
          : ok({
            profile: {
              nick_name: String(data.nickName || ''), shop_address: String(data.shopAddress || ''),
              contactPhone: String(data.contactPhone || ''),
            },
            version: Number(data.version) + 1,
          });
      }
      if (data.action === 'getProfile') {
        return conf.getProfile ? conf.getProfile(data) : ok({
          personalProfile: { displayName: '老李', contactPhone: '13800138000' },
          personalProfileVersion: 3,
          serviceProfile: { shopName: 'A店', shopAddress: 'A路 1 号', contactPhone: '13800138000' },
          serviceProfileVersion: 2,
          maskedCredentialPhone: '138****8000',
          tenantDisplayName: '测试代理',
        });
      }
      if (data.action === 'updatePersonalProfile') {
        return conf.updatePersonalProfile ? conf.updatePersonalProfile(data)
          : ok({ personalProfileVersion: Number(data.expectedVersion) + 1 });
      }
      if (data.action === 'updateServiceProfile') {
        return conf.updateServiceProfile ? conf.updateServiceProfile(data)
          : ok({ serviceProfileVersion: Number(data.expectedVersion) + 1 });
      }
      if (data.action === 'logout') return conf.logout ? conf.logout(data) : ok({ revoked: true });
      return fail('INVALID_PARAM');
    }
    if (name === 'tenantSettings') {
      if (data.action === 'publicInfo') {
        return conf.publicInfo ? conf.publicInfo(data) : ok({ contactEmail: 'zzj5635@163.com' });
      }
      if (data.action === 'get') {
        return conf.tenantGet ? conf.tenantGet(data)
          : ok({ defaultRequestUnit: 'yuan', version: 1, tenant: { tenantId: 't-1' }, publicAgentCode: 'ABC123' });
      }
      if (data.action === 'update') {
        return conf.tenantUpdate ? conf.tenantUpdate(data)
          : ok({ defaultRequestUnit: data.defaultRequestUnit, version: Number(data.version) + 1, tenant: { tenantId: 't-1' } });
      }
      return fail('INVALID_PARAM');
    }
    if (name === 'agentCode') {
      if (data.action === 'referralCode') {
        return conf.referralCode ? conf.referralCode(data) : ok({ publicCode: 'ZZZ123', referralToken: 'tok-1', qrFileId: null });
      }
      if (data.action === 'pendingChanges') return ok({ list: [] });
      return fail('INVALID_PARAM');
    }
    if (name === 'login') {
      if (data.action === 'login') {
        return ok({
          openid: 'u1', role: 'user', isRegistered: true,
          profile: state.app.globalData.profile || {},
          attribution: state.app.globalData.attribution || { tenantId: 't-1', tenantName: '莆田' },
        });
      }
      return fail('INVALID_PARAM');
    }
    if (name === 'coupon') return ok({ total: 0, list: [] });
    if (name === 'oilRecord') return ok({ list: [] });
    if (name === 'userList') return ok({ items: [], total: 0, list: [] });
    return fail('INVALID_PARAM');
  };
}


const EXPECTED_ROUTES = [
  "pages/index/index",
  "pages/register/register",
  "pages/user/home/home",
  "pages/user/service/service",
  "pages/user/request/request",
  "pages/user/progress/progress",
  "pages/staff/requests/requests",
  "pages/staff/requests/detail",
  "pages/staff/record/record",
  "pages/finance/summary/summary",
  "pages/finance/ledger-stats/ledger-stats",
  "pages/finance/ledger-detail/ledger-detail",
  "pages/admin/users/users",
  "pages/admin/agent-code/agent-code",
  "pages/admin/agent-plan/agent-plan",
  "pages/admin/user-detail/user-detail",
  "pages/account/login/login",
  "pages/account/register/register",
  "pages/account/identity/identity",
  "pages/account/bind/bind",
  "pages/account/activation/activation",
  "pages/admin/customer-list/customer-list",
  "pages/admin/staff-detail/staff-detail",
  "pages/admin/customer-assign/customer-assign",
  "pages/sales/customers/customers",
  "pages/staff/note-edit/note-edit",
  "pages/user/request-detail/request-detail",
  "pages/user/coupons/coupons",
  "pages/finance/confirm/confirm",
  "pages/admin/coupon-issue/coupon-issue",
  "pages/finance/books/books",
  "pages/finance/export/export",
  "pages/common/mine/mine",
  "pages/common/settings/settings",
  "pages/common/profile/profile",
  "pages/common/contact/contact",
  "pages/common/unit-settings/unit-settings",
  "pages/common/recommend/recommend",
  "pages/account/onboarding/onboarding"
];
function assertRouteTable(pages, registered) {
  assertEq(pages.length,39,'accepted39 routes'); assertEq(new Set(pages).size,pages.length,'no duplicate routes');
  assertEq(pages,EXPECTED_ROUTES,'exact accepted route inventory including onboarding');
  assertEq(registered,pages,'registry exact same order');
  for(const rel of pages)for(const ext of ['js','json','wxml','wxss'])assert(fs.statSync(path.join(ROOT,rel+'.'+ext)).size>0,rel+' '+ext+' exists');
}

const ALL_PAGES = ['mine', 'settings', 'profile', 'contact', 'unit-settings', 'recommend'];
function pageFile(name, ext) { return 'pages/common/' + name + '/' + name + '.' + ext; }

// ===== VIS-14 夜间只换颜色 =====
tests.push(test('VIS-14', '服务端偏好版本驱动日夜、重登再读、另账号不继承、字体布局不变', async function () {
  resetWorld('user','u1');state.serverPreferences.set('u1',{theme:'dark',version:7});state.serverPreferences.set('u2',{theme:'light',version:2});
  state.storage.set('theme:v2:u1:version',999);state.handler=defaultHandler();const page=instantiate('pages/common/mine/mine.js');await flush();
  assertEq(page.data.night,true,'server dark initializes');assertEq(page._version,7,'version from server, not local999');
  const wxml=read(pageFile('mine','wxml'));assert(wxml.includes('{{nightClass}}'));assert(!wxml.includes('font-size')&&!wxml.includes('jade--night'));
  assert(!/font-size|font-weight|color/.test(read(pageFile('mine','wxss'))));const jade=read('styles/jade.wxss');assert(jade.includes('.jade.jade--night')&&jade.includes('#10221B'));
  await page.onNightChange({detail:{value:false}});assertEq(callsOf('authAccount','updatePreferences')[0].data.version,7);assertEq(page.data.nightClass,'');
  const again=instantiate('pages/common/mine/mine.js');await flush();assertEq(again._version,8);assertEq(again.data.night,false);
  await again.onNightChange({detail:{value:true}});assertEq(callsOf('authAccount','updatePreferences')[1].data.version,8);assertEq(session.themeOf('u1'),'night');
  setAuth('user','u2');assertEq(again.data.nightClass,'','new account clears old theme immediately');await again.loadContext();assertEq(again.data.night,false);assertEq(again._version,2);assertEq(session.themeOf('u1'),'night');
  setAuth('user','u1');await again.loadContext();assertEq(again.data.night,true);assertEq(again._version,9);await again.onNightChange({detail:{value:false}});
  const writes=callsOf('authAccount','updatePreferences');assertEq(writes.map(c=>c.data.version),[7,8,9]);assertEq(writes.map(c=>c.data.theme),['light','dark','light']);
  for(const call of writes){assertEq(call.data.schemaVersion,2);assert(/^[A-Za-z0-9_-]{16,128}$/.test(call.data.clientRequestId));}
  assertEq(again.data.nightClass,'');return 'server7→8→9; local999 ignored; user2 independent2; root class only';
}));

tests.push(test('VIS-14b', '失败不乐观改色；冲突重读后用户再操作；缺失/null禁存；迟到响应不跨账号', async function () {
  resetWorld('user','u1');state.handler=defaultHandler();const p=instantiate('pages/common/mine/mine.js');await flush();
  let conflict=true;state.handler=defaultHandler({updatePreferences:()=>{if(conflict){conflict=false;state.serverPreferences.set('u1',{theme:'dark',version:5});return fail('VERSION_CONFLICT','其他设备已修改');}return fail('NETWORK_ERROR','网络异常');}});
  await p.onNightChange({detail:{value:true}});assertEq(p.data.night,true,'conflict shows re-read server preference');assertEq(p._version,5);assert(p.data.saveError.includes('其他设备'));
  assertEq(callsOf('authAccount','updatePreferences').length,1,'conflict never auto-replays');await p.onNightChange({detail:{value:true}});assertEq(callsOf('authAccount','updatePreferences').length,1,'unchanged zero write');
  const beforeTheme=session.themeOf('u1');await p.onNightChange({detail:{value:false}});assertEq(p.data.night,true,'network failure keeps prior dark');assertEq(session.themeOf('u1'),beforeTheme);assert(p.data.saveError);assertEq(callsOf('authAccount','updatePreferences')[1].data.version,5);
  for(const mode of ['missing','null']){resetWorld('user','u1');state.handler=defaultHandler({getContext:()=>ok(Object.assign({schemaVersion:2,identity:'user',role:'user',tenant:{tenantId:'t-1'}},mode==='null'?{preferences:null}:{}))});
    const bad=instantiate('pages/common/mine/mine.js');await flush();assertEq(bad.data.themeReadable,false);assertEq(bad._version,null);await bad.onNightChange({detail:{value:true}});assertEq(callsOf('authAccount','updatePreferences').length,0,'unreadable preference cannot invent version');assert(bad.data.saveError);}
  resetWorld('user','u1');state.handler=defaultHandler();const late=instantiate('pages/common/mine/mine.js');await flush();let release;
  state.handler=defaultHandler({updatePreferences:()=>new Promise(r=>{release=r;})});const pending=late.onNightChange({detail:{value:true}});await flush();const oldTheme=session.themeOf('u1');setAuth('user','u9');
  release(ok({preferences:{theme:'dark',version:2},version:2}));await pending;assertEq(late.data.night,false);assertEq(session.themeOf('u1'),oldTheme);assertEq(session.themeOf('u9'),'');
  return 'conflict read5→manual write; missing/null no writes; old response writes neither new account nor old preference';
}));

tests.push(test('VIS-17', '公开联系与三胶囊：publicInfo 失败零虚构；邮箱精确复制；了解我们展示代理与账务摘要', async function () {
  resetWorld('user', 'u1');
  // 失败态：publicInfo 拒绝 → 错误显示、零虚构、零复制
  state.handler = defaultHandler({ publicInfo: function () { return fail('FORBIDDEN', '没有权限执行该操作'); } });
  const page = instantiate('pages/common/contact/contact.js');
  await flush();
  assertEq(page.data.configured, false, '失败不显示配置');
  assertEq(page.data.email, '', '不虚构邮箱');
  assert(page.data.loadError !== '', '失败说明可见');
  page.onCopyEmail();
  assertEq(state.clipboard.length, 0, '未配置零复制');
  const wxml = read(pageFile('contact', 'wxml'));
  assert(wxml.indexOf('<image') === -1 && wxml.indexOf('宣传') === -1, '无宣传位/图片');
  const src = read(pageFile('contact', 'js'));
  assert(!(/\b1[3-9]\d{9}\b/.test(src)) && !/400-\d/.test(src), '源码零手机号');
  // 成功态：邮箱精确且复制精确（用户主动）
  state.handler = defaultHandler();
  await page.loadContact();
  await flush();
  assertEq(page.data.configured, true, '配置可用');
  assertEq(page.data.email, 'zzj5635@163.com', '邮箱精确');
  page.onCopyEmail();
  assertEq(state.clipboard[0], 'zzj5635@163.com', '复制精确且仅用户主动');
  // 邮箱异常时如实失败，不展示错误值
  state.handler = defaultHandler({ publicInfo: function () { return ok({ contactEmail: 'wrong@example.com' }); } });
  await page.loadContact();
  await flush();
  assert(page.data.email !== 'wrong@example.com', '不展示异常值');
  assert(page.data.loadError !== '', '异常有说明');
  // 了解我们：三个同款大胶囊，分别展示代理、联系方式和累计账务。
  const about = read('pages/user/service/service.wxml');
  assert(about.indexOf('about-capsules') !== -1, '三胶囊容器');
  assert((about.match(/class="jade-kpi about-capsule/g) || []).length === 3, '恰好三个胶囊');
  for (const label of ['当前代理', '代理联系方式', '总消费', '已支付（含券）', '待缴清']) assert(about.indexOf(label) !== -1, label + ' 可见');
  assert(about.indexOf('电话') === -1 && about.indexOf('tel') === -1, 'about 零电话/宣传');
  return '失败零虚构→邮箱精确复制→异常如实失败；了解我们三胶囊齐全';
}));

// ===== VIS-18 大字体/键盘/安全区静态前提 =====
tests.push(test('VIS-18', '大字体/键盘/安全区静态前提：六页零页级字号、零 fixed、尾留白、品牌未动', async function () {
  ALL_PAGES.forEach(function (name) {
    const wxss = read(pageFile(name, 'wxss'));
    assert(!/font-size|font-weight/.test(wxss), name + ' 页级零字号字重（全局令牌供量）');
    assert(!/position:\s*fixed/.test(wxss), name + ' 无 fixed 覆盖键盘');
    const wxml = read(pageFile(name, 'wxml'));
    assert(wxml.indexOf('jade-safe-end') !== -1, name + ' 滚动尾留白');
    assert(!/class="[^"]*\bmask/.test(wxml), name + ' 无自建遮罩（按类名检查，变量名不误报）');
  });
  assertBrandPreserved();
  const pwxml = read(pageFile('profile', 'wxml'));
  assert(pwxml.indexOf('jade-main-input') !== -1, '输入用统一类');
  assert(pwxml.indexOf('bindtap="onSave"') > pwxml.indexOf('id="personalName"'), '个人保存按钮在个人输入之后');
  assert(pwxml.indexOf('bindtap="onSaveService"') > pwxml.indexOf('id="shopPhone"'), '服务保存按钮在服务输入之后');
  return '六页静态前提达标；四宽/键盘/系统字体/真机（W/D）未执行，归 X 与需求方';
}));

// ===== CUS-05 推广绑定（页面层）=====
tests.push(test('CUS-05', '五岗位主动分享：老板默认带公开代理码，其他身份裸路径，零自动消息', async function () {
  for (const role of ['user', 'staff', 'sales', 'finance', 'admin']) {
    resetWorld(role, role + '-1');
    state.handler = defaultHandler();
    const page = instantiate('pages/common/recommend/recommend.js');
    await flush();
    assertEq(page.data.available, true, '普通分享可用（' + role + '）');
    const share = page.onShareAppMessage();
    const owner = role === 'admin';
    assertEq(share.path, owner ? '/pages/index/index?c=ABC123' : '/pages/index/index', '分享路径（' + role + '）');
    assertEq(callsOf('tenantSettings', 'get').length, owner ? 1 : 0, '仅老板读取公开代理码（' + role + '）');
    assertEq(state.shareApiCalls, 0, '零自动分享 API（' + role + '）');
  }
  const wxml = read(pageFile('recommend', 'wxml'));
  assert(wxml.indexOf('open-type="share"') !== -1, '分享按钮＝用户主动');
  assert(wxml.indexOf('<image') === -1, '无二维码图');
  const src = read(pageFile('recommend', 'js')) + wxml;
  assert(src.indexOf('referralCode') === -1, '普通分享无 referralCode');
  assert(src.indexOf('现金') === -1 && src.indexOf('奖励') === -1 && src.indexOf('佣金') === -1, '零金钱承诺字段');
  assert(src.includes("'/pages/index/index?c=' + code") && src.indexOf('grant') === -1, '仅拼接公开代理码');
  assert(src.includes('[A-Z0-9]{6}'), '公开代理码格式受校验');
  return '五岗位主动分享；仅老板读公开码并带 c=；无 referralToken/grant/自动分享';
}));

// ===== AUTH-03 缓存隔离 =====
tests.push(test('AUTH-03', '账号偏好隔离；真实上下文切身份先清空；服务端版本与迟到响应防护', async function () {
  resetWorld('user','u1');session.setTheme('night');assertEq(session.themeOf('u2'),'');state.serverPreferences.set('u1',{theme:'dark',version:4});state.serverPreferences.set('u2',{theme:'light',version:2});
  state.handler=defaultHandler();const mine=instantiate('pages/common/mine/mine.js');await flush();assertEq(mine.data.tenantText,'代理名称未设置');assert(!mine.data.tenantText.includes('t-1'));assertEq(mine.data.isManager,false);assertEq(mine.data.nightClass,'jade--night');
  setAuth('admin','u1');assertEq(mine.data.tenantText,'');await mine.loadContext();assertEq(mine.data.isManager,true);assertEq(mine.data.nightClass,'jade--night');assert(!read(pageFile('mine','wxml')).includes('默认申报单位'));
  setAuth('finance','u2');assertEq(mine.data.tenantText,'');assertEq(mine.data.nightClass,'');await mine.loadContext();assertEq(mine.data.isManager,true);assertEq(mine._version,2);assert(!mine.data.tenantText.includes('t-1'));assertEq(session.themeOf('u1'),'night');
  resetWorld('user','u1');let release;state.handler=()=>new Promise(r=>{release=r;});const old=instantiate('pages/common/mine/mine.js');await flush();setAuth('finance','u2');
  release(ok({schemaVersion:2,identity:'owner',role:'admin',tenant:{tenantId:'private-tenant'},tenantDisplayName:'旧私有代理',preferences:{theme:'dark',version:99}}));await flush();
  assertEq(old.data.tenantText,'');assertEq(old.data.isManager,false);assertEq(old.data.nightClass,'');assertEq(session.themeOf('u2'),'');return 'same-account role retained preference; other account independent; old private name/theme not restored';
}));

tests.push(test('AUTH-04', '个人称呼可写、登录手机号只读验证；冲突核对/取消/采用零写，用户再保存真实版本新键', async function () {
  resetWorld('user','u1');state.handler=defaultHandler();const page=instantiate('pages/common/profile/profile.js');await flush();
  assertEq(page.data.form.displayName,'老李');assertEq(page.data.hasService,true);assertEq(page.data.serviceForm.shopName,'A店');assertEq(page.data.maskedCredentialPhone,'138****8000');
  const w=read(pageFile('profile','wxml'));
  assert(w.includes('手机号是唯一登录凭证，更换时必须通过微信官方手机号验证。'));
  assertEq(page.data.profileSections.personal, true, '个人资料默认展开');
  assertEq(page.data.profileSections.business, true, '门店与代理资料默认展开');
  assert(w.includes('open-type="getPhoneNumber"')&&w.includes('bindgetphonenumber="onChangePhone"'),'verified phone-change control');
  const phoneInputs=w.match(/<(?:input|textarea)\b[^>]*data-field="contactPhone"[^>]*>/g)||[];
  assert(phoneInputs.length>0&&phoneInputs.every(tag=>tag.includes('data-area="service"')),'personal phone has no free input');
  assert(w.includes('wx:if="{{hasService}}"'));assert(w.includes('data-area="agent"'),'agent partition retained');
  page.onInput({currentTarget:{dataset:{field:'contactPhone'}},detail:{value:'13900000011'}});
  await page.onSave();
  const personal=callsOf('authAccount','updatePersonalProfile')[0].data;
  assertEq(personal.displayName,'老李');assert(!Object.prototype.hasOwnProperty.call(personal,'contactPhone'),'personal save cannot change login phone');
  assertEq(personal.expectedVersion,3);assert(personal.version===undefined);assert(/^[A-Za-z0-9_-]{16,128}$/.test(personal.clientRequestId));
  for(const k of ['password','credentialPhone','phoneE164','code','challengeId','sessionToken','tenantDisplayName'])assert(personal[k]===undefined,'personal excludes '+k);assert(page.data.savedMessage.includes('登录手机号不变'));
  assertEq(page.data.form.contactPhone,'13800138000','ignored personal-phone input must not mutate displayed form state');
  page.onInput({currentTarget:{dataset:{area:'service',field:'shopName'}},detail:{value:'B店'}});
  const remote={personalProfile:{displayName:'远端称呼',contactPhone:''},personalProfileVersion:4,serviceProfile:{shopName:'远端店',shopAddress:'远端路',contactPhone:''},serviceProfileVersion:9,maskedCredentialPhone:'138****8000',tenantDisplayName:'测试代理'};
  state.handler=defaultHandler({getProfile:()=>ok(remote),updateServiceProfile:()=>fail('VERSION_CONFLICT','资料已有更新')});await page.onSaveService();
  const first=callsOf('authAccount','updateServiceProfile')[0].data;assertEq(first.expectedVersion,2);assertEq(page.data.serviceForm.shopName,'B店');assert(page.data.conflicts.service);assert(page.data.errorMessage.includes('核对后重新载入'));
  await page.onSaveService();await page.onRetryService();assertEq(callsOf('authAccount','updateServiceProfile').length,1,'no write while conflicted');
  await page.onCheckRemote();assertEq(callsOf('authAccount','getProfile').length,2);assert(page.data.remoteText.includes('远端店'));assertEq(callsOf('authAccount','updateServiceProfile').length,1,'check only reads');
  state.modalAnswer={confirm:false};await page.onAdoptVersions();assert(page.data.conflicts.service);await page.onSaveService();assertEq(callsOf('authAccount','updateServiceProfile').length,1,'cancel does not unlock');
  state.modalAnswer={confirm:true};await page.onAdoptVersions();assert(!page.data.conflicts.service);assertEq(page.data.serviceForm.shopName,'B店');assertEq(callsOf('authAccount','updateServiceProfile').length,1,'adopt never writes');
  state.handler=defaultHandler();await page.onSaveService();const second=callsOf('authAccount','updateServiceProfile')[1].data;assertEq(second.expectedVersion,9,'server remote version, not guessed3');assert(second.clientRequestId!==first.clientRequestId);assertEq(second.shopName,'B店');
  for(const k of ['password','credentialPhone','phoneE164','code','challengeId','sessionToken','tenantDisplayName'])assert(second[k]===undefined,'service excludes '+k);
  page.onInput({currentTarget:{dataset:{area:'service',field:'shopName'}},detail:{value:'C店'}});state.handler=defaultHandler({updateServiceProfile:()=>fail('FORBIDDEN','当前身份无权执行该操作')});await page.onSaveService();assert(page.data.errorMessage.includes('无权'));assertEq(page.data.serviceForm.shopName,'C店');
  await page.onSaveAgent();assertEq(callsOf('tenantSettings','updateAgentProfile').length,0,'user cannot save agent partition');return 'name3/phone-verification-only; service2 conflict→remote9→manual9/new-key; FORBIDDEN independent writable state';
}));

tests.push(test('UNT-01', '新默认与当次：null→选升 CAS0；再改元 CAS1；无变化零请求；staff/user 深链零请求；admin 放行', async function () {
  resetWorld('finance', 'f1');
  state.handler = defaultHandler({
    tenantGet: function () { return ok({ defaultRequestUnit: null, version: 0, tenant: { tenantId: 't-1' } }); },
  });
  const page = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  assertEq(page.data.forbidden, false, 'finance 放行');
  assertEq(page.data.configured, false);
  assertEq(page.data.unit, 'yuan', '未设置默认按元');
  assertEq(page.data.tenantName, '莆田');
  page.onPickUnit({ currentTarget: { dataset: { value: 'litre' } } });
  await page.onSave();
  await flush();
  const upd = callsOf('tenantSettings', 'update')[0];
  assert(upd, '发起 update');
  assertEq(upd.data.defaultRequestUnit, 'litre');
  assertEq(upd.data.version, 0, '首次保存从 0 起');
  assertEq(upd.data.schemaVersion, 2);
  assert(/^[A-Za-z0-9_-]{16,128}$/.test(String(upd.data.clientRequestId)));
  assertEq(page.data.storedUnit, 'litre');
  assert(page.data.savedText.indexOf('未来') !== -1);
  page.onPickUnit({ currentTarget: { dataset: { value: 'yuan' } } });
  await page.onSave();
  await flush();
  const upd2 = callsOf('tenantSettings', 'update')[1];
  assertEq(upd2.data.version, 1, 'CAS 续链');
  assertEq(upd2.data.defaultRequestUnit, 'yuan');
  await page.onSave();
  await flush();
  assertEq(callsOf('tenantSettings', 'update').length, 2, '无变化不发请求');
  // staff 深链：无权限态、零请求
  resetWorld('staff', 'st1');
  state.cloudCalls = [];
  const pe = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  assertEq(pe.data.forbidden, true, 'staff 深链无权限态');
  assertEq(state.cloudCalls.length, 0, '零数据请求');
  // user 深链：同样拒绝
  resetWorld('user', 'u1');
  state.cloudCalls = [];
  const pu = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  assertEq(pu.data.forbidden, true);
  assertEq(state.cloudCalls.length, 0);
  // admin 放行
  resetWorld('admin', 'a1');
  state.cloudCalls = [];
  state.handler = defaultHandler();
  const pa = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  assertEq(pa.data.forbidden, false, 'admin 放行');
  assertEq(callsOf('tenantSettings', 'get').length, 1);
  return 'null→升(CAS0)→元(CAS1)→无变化零请求；staff/user 零请求拒绝；admin 放行';
}));

// ===== UNT-02 旧单兼容（页面层）=====
tests.push(test('UNT-02', '旧单兼容（页面层）：升/元/未设置三态显示；历史不变文案；写载荷零金额/单价换算字段', async function () {
  resetWorld('finance', 'f1');
  state.handler = defaultHandler({
    tenantGet: function () { return ok({ defaultRequestUnit: 'litre', version: 2, tenant: { tenantId: 't-1' } }); },
  });
  const page = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  assertEq(page.data.configured, true);
  assertEq(page.data.unit, 'litre', '已配置升');
  assertEq(page.data.storedUnit, 'litre');
  const wxml = read(pageFile('unit-settings', 'wxml'));
  assert(wxml.indexOf('历史订单按原单位解释') !== -1, '历史不变说明');
  assert(wxml.indexOf('不做价格换算') !== -1, '无价格换算');
  page.onPickUnit({ currentTarget: { dataset: { value: 'yuan' } } });
  await page.onSave();
  await flush();
  callsOf('tenantSettings', 'update').forEach(function (call) {
    ['requestedAmountCents', 'requestedLitres', 'price', 'unitPrice', 'amount', 'litres'].forEach(function (key) {
      assert(call.data[key] === undefined, '写载荷零换算字段：' + key);
    });
  });
  return '升/元/未设置三态＋历史不变文案；旧单 80 升/700 元语义证明在 B02/A04';
}));

// ===== UNT-03 互斥字段（页面侧）=====
tests.push(test('UNT-03', '互斥字段（页面侧）：载荷字段恰好=契约白名单；FORBIDDEN 明确显示不假装成功', async function () {
  resetWorld('finance', 'f1');
  state.handler = defaultHandler({
    tenantGet: function () { return ok({ defaultRequestUnit: null, version: 0, tenant: { tenantId: 't-1' } }); },
    tenantUpdate: function () { return fail('FORBIDDEN', '当前身份无权执行该操作'); },
  });
  const page = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  page.onPickUnit({ currentTarget: { dataset: { value: 'litre' } } });
  await page.onSave();
  await flush();
  const upd = callsOf('tenantSettings', 'update')[0];
  assert(upd, '有写请求样本');
  assertEq(Object.keys(upd.data).sort(),
    ['action', 'clientRequestId', 'contextToken', 'defaultRequestUnit', 'schemaVersion', 'version'], '载荷字段恰好＝契约白名单');
  assertEq(page.data.savedText, '', '失败不显示成功');
  assertEq(page.data.storedUnit, null, '失败不改状态');
  assert(page.data.saveError.indexOf('无权') !== -1, 'FORBIDDEN 说明');
  return '同传 INVALID_PARAM 与 sales 改单 FORBIDDEN 的服务端判定由 B02 run-auth 证明；页面零构造、失败不装成功';
}));

// ===== F-ENV-07 信封与保留字段 =====
tests.push(test('F-ENV-07', '信封：全调用 schemaVersion=2、保留字段 0；写动作 clientRequestId 形状；publicInfo 匿名两键', async function () {
  resetWorld('finance', 'f1');
  state.handler = defaultHandler();
  const mine = instantiate('pages/common/mine/mine.js');
  await flush();
  const settings = instantiate('pages/common/mine/mine.js');
  await flush();
  await settings.onNightChange({ detail: { value: true } });
  await flush();
  const profile = instantiate('pages/common/profile/profile.js');
  await flush();
  await profile.onSave();
  await flush();
  const contact = instantiate('pages/common/contact/contact.js');
  await flush();
  const unit = instantiate('pages/common/unit-settings/unit-settings.js');
  await flush();
  unit.onPickUnit({ currentTarget: { dataset: { value: 'litre' } } });
  await unit.onSave();
  await flush();
  const recommend = instantiate('pages/common/recommend/recommend.js');
  await flush();
  state.modalAnswer = { confirm: true, cancel: false };
  await profile.onLogout();
  await flush();
  assert(state.cloudCalls.length >= 8, '样本充足：' + state.cloudCalls.length);
  state.cloudCalls.forEach(function (call) {
    assertEq(call.data.schemaVersion, 2, 'schemaVersion @' + call.name + ':' + call.data.action);
    RESERVED.forEach(function (key) {
      assert(call.data[key] === undefined, '保留字段泄漏：' + key + ' @' + call.name);
    });
  });
  const pub = callsOf('tenantSettings', 'publicInfo')[0];
  assert(pub, 'publicInfo 被调用');
  assertEq(Object.keys(pub.data).sort(), ['action', 'schemaVersion'], 'publicInfo 匿名两键（extra 拒绝面）');
  const writes = state.cloudCalls.filter(function (call) { return WRITE_ACTIONS.indexOf(call.data.action) !== -1; });
  assert(writes.length >= 3, '写动作样本：' + writes.length);
  writes.forEach(function (call) {
    assert(/^[A-Za-z0-9_-]{16,128}$/.test(String(call.data.clientRequestId)), 'clientRequestId 形状 @' + call.data.action);
  });
  callsOf('authAccount', 'getContext').forEach(function (call) {
    assert(call.data.clientRequestId === undefined, 'getContext 不带写字段');
  });
  return '调用 ' + state.cloudCalls.length + ' 条：schema2 全量、保留字段 0、写键形状、publicInfo 两键';
}));

// ===== NAV-ENTRY 入口去向与注册表 =====
tests.push(test('NAV-ENTRY', '入口去向与退出守卫；完整39路由清单及同序实体文件', async function () {
  resetWorld('finance', 'f1');
  state.handler = defaultHandler();
  const mine = instantiate('pages/common/mine/mine.js');
  await flush();
  mine.onOpenProfile(); mine.onOpenContact(); mine.onOpenRecommend();
  assertEq(state.navCalls.map(c => c.url), ['/pages/common/profile/profile', '/pages/common/contact/contact', '/pages/common/recommend/recommend'], 'profile/contact/recommend only');
  const mineXml = read(pageFile('mine','wxml'));
  assert(!mineXml.includes('账号安全')&&!mineXml.includes('迁移账号映射'),'retired account-security and migration entries stay hidden');
  assert(!/onOpenSecurity|migration/.test(mineXml),'retired handlers are not rendered');
  assert(mineXml.includes('夜间模式') && mineXml.includes('<switch checked="{{night}}"')
    && mineXml.includes('bindchange="onNightChange"'), '单一夜间模式开关');
  assert(!mineXml.includes('跟随系统') && !mineXml.includes('onThemePick') && !mineXml.includes('data-theme='), '三态与跟随系统已回撤');
  assert(!/onOpenUnitSettings|onOpenIdentity|onLogout/.test(mineXml), '经营单位/身份/退出不在我的');
  assertEq(callsOf('authAccount', 'logout').length, 0, 'mine 不直接撤销');
  // profile：身份入口 + 退出流（确认→logoutAccount→清会话→回登录）
  const profile = instantiate('pages/common/profile/profile.js');
  await flush();
  await profile.onOpenIdentity();
  assertEq(state.navCalls[state.navCalls.length - 1].url, '/pages/account/identity/identity', 'profile 身份入口');
  state.modalAnswer = { confirm: false, cancel: true };
  await profile.onLogout();
  assertEq(callsOf('authAccount', 'logout').length, 0, '取消零撤销');
  state.modalAnswer = { confirm: true, cancel: false };
  await profile.onLogout();
  await flush();
  const lastUrl = state.navCalls[state.navCalls.length - 1].url;
  assertEq(lastUrl, '/pages/account/login/login?reason=logout', '退出→登录');
  assert(!state.app.globalData.auth.sessionToken, '本地会话已清');
  assertEq(session.currentIdentity(), null, '身份已清');
  const logoutCall = callsOf('authAccount', 'logout')[0];
  assert(logoutCall && logoutCall.data.sessionToken === 's-1', 'logout 带会话令牌');
  // user 非 manager：不显示单位入口、不跳
  resetWorld('user', 'u1');
  state.handler = defaultHandler();
  const mine2 = instantiate('pages/common/mine/mine.js');
  await flush();
  assertEq(mine2.data.isManager, false);
  assert(!read(pageFile('mine', 'wxml')).includes('onOpenUnitSettings'), '非manager无经营单位入口');
  assertEq(state.navCalls.length, 0, '非 manager 不跳单位页');
  // home 入口（用户侧「设置」→manager-mine）
  const home = instantiate('pages/user/home/home.js');
  await flush();
  home.onOpenSettings();
  assertEq(state.navCalls[state.navCalls.length - 1].url, '/pages/common/mine/mine', 'home 设置入口');
  const homeWxml = read('pages/user/home/home.wxml');
  assert(homeWxml.indexOf('bindtap="onOpenSettings"') !== -1, 'home 入口钩子');
  // users 管理工具入口
  resetWorld('admin', 'a1');
  state.handler = defaultHandler();
  const users = instantiate('pages/admin/users/users.js');
  await flush();
  users.onOpenManagerMine();
  assertEq(state.navCalls[state.navCalls.length - 1].url, '/pages/common/mine/mine', 'users 管理工具入口');
  const usersWxml = read('pages/admin/users/users.wxml');
  assert(usersWxml.indexOf('data-part="manager-mine-entry"') !== -1, '入口在册');
  assert(usersWxml.indexOf('data-part="manager-mine-entry"') > usersWxml.indexOf('data-part="agent-code-entry"'), '入口在代理码之后');
  const appJson = JSON.parse(read('app.json')); assertRouteTable(appJson.pages, CONFIG.NAV.registeredPages);
  for(const retired of ['pages/workbench/workbench','pages/staff/schedule/schedule','pages/account/security/security','pages/account/recover/recover','pages/admin/migration/migration'])assert(!appJson.pages.includes(retired),'retired route absent: '+retired);
  ALL_PAGES.forEach(function(name){assert(EXPECTED_ROUTES.includes('pages/common/'+name+'/'+name),'six common routes retained');});
  return 'profile/contact/recommend; logout guards/home-users; exact39 inventory, retired routes absent, all files';
}));

// ---------- reportable case boundary ----------
async function executeCaseSet(list, reset, complete, report) {
  const results = [];
  for (const t of list) {
    fixtureCaseId = t.id;
    const errors = []; let note = '', phase = 'reset';
    try { await reset(t); phase = 'case'; note = await t.fn(); }
    catch (err) { errors.push({ phase, message: String(err && err.message || err) }); }
    try { await complete(t); }
    catch (err) { errors.push({ phase: 'case-end', message: String(err && err.message || err) }); }
    const result = { id: t.id, title: t.title, status: errors.length ? 'FAIL' : 'PASS', errors, note: note || '' };
    results.push(result);
    if (report) console.log('[' + result.status + '] ' + t.id + ' ' + t.title + ' -- ' + (errors.length ? JSON.stringify(errors) : result.note));
  }
  return results;
}
async function runLocal() {
  const results = await executeCaseSet(tests, () => resetWorld(undefined, undefined, undefined, true), () => clockTrace('case-end'), true);
  const pass = results.filter(r => r.status === 'PASS').length, fail = results.filter(r => r.status === 'FAIL').length;
  console.log('CASE_RESULTS ' + JSON.stringify(results));
  console.log('SUMMARY total=' + tests.length + ' executed=' + results.length + ' pass=' + pass + ' fail=' + fail + ' not_run=' + (tests.length-results.length));
  process.exitCode = fail || results.length !== tests.length ? 1 : 0;
  return results;
}
if (require.main === module) runLocal().catch(err => { console.error('RUNNER_ERROR ' + (err && err.stack || err)); process.exitCode = 1; });
module.exports = { runLocal, executeCaseSet, assertSequence, assertBrandPreserved, assertRouteTable, EXPECTED_ROUTES, tests, state, resetWorld };
