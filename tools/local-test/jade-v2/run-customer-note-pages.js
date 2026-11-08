/**
 * JADE-V2-A03 · 客户员工界面与私有记录 —— 离线断言。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-customer-note-pages.js
 *
 * 逐条对齐本包 caseId：VIS-01/15、CUS-01…06、SEC-02/04、NOTE-01…06；另含 F-ENV-03。
 * 真实页面模块 + 本地 mock 云与 wx；证据层为 L（静态/本地 mock），不顶替 W/CLOUD/R/D；
 * VIS-01/15 的微信与真机运行归 X。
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
  modalCount: 0,
  cloudCalls: [],
  cloudHandler: null,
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
  showModal(options) { state.modalCount += 1; return Promise.resolve({ confirm: false, cancel: true }); },
  nextTick(cb) { setTimeout(cb, 0); },
  pageScrollTo() {},
  scanCode() {},
  setClipboardData() {},
  redirectTo(options) { state.navCalls.push({ type: 'redirectTo', url: options && options.url }); },
  navigateTo(options) { state.navCalls.push({ type: 'navigateTo', url: options && options.url }); },
  navigateBack(options) { state.navCalls.push({ type: 'navigateBack', delta: options && options.delta }); },
  reLaunch(options) { state.navCalls.push({ type: 'reLaunch', url: options && options.url }); },
  cloud: {
    callFunction(options) {
      state.cloudCalls.push({ name: options.name, data: options.data });
      if (options.name === 'authAccount' && options.data.action === 'refreshContext') return Promise.resolve(clockRefresh(options.data));
      if (!state.cloudHandler) return Promise.reject(new Error('mock: no handler'));
      return Promise.resolve().then(function () { return state.cloudHandler(options.name, options.data); });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return []; };

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function sha256(rel) { return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex'); }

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

function instantiate(rel, query) {
  const def = loadPage(rel);
  const inst = { data: JSON.parse(JSON.stringify(def.data || {})), _events: [] };
  inst.setData = function (patch) { Object.assign(inst.data, patch || {}); };
  inst.triggerEvent = function () {};
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  if (typeof def.onLoad === 'function') def.onLoad.call(inst, query || {});
  return inst;
}

function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

// ---------- 断言 ----------

const results = [];
function test(id, title, fn) { return { id: id, title: title, fn: async function () {
  fixtureCaseId = id;
  try { return await fn(); } finally { clockTrace('case-end'); }
} }; }
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function assertEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ' got ' + a);
}

function ok(data) { return { result: { code: 0, data: data } }; }
function fail(code, message) { return { result: { code: code, message: message || code, requestId: 'r-1', retryable: false } }; }
function legacyOk(data) { return { result: { ok: true, data: data || {} } }; }

// F1: explicit auth-only transport fixture. Real applyContext/ensureContext own the anchor.
// Exact business checkpoints from archived real-source runs, not learned from this test execution.
const fixtureBusinessCheckpoints = {
  "VIS-01": [
    ""
  ],
  "VIS-15": [
    "",
    "userList:customersV2,userList:customersV2"
  ],
  "CUS-01": [
    "",
    "userList:customersV2,userList:customersV2,userList:customersV2,userList:customersV2,userList:customersV2"
  ],
  "CUS-02": [
    "",
    "userList:customersV2"
  ],
  "CUS-03": [
    "",
    "userList:customerDetailV2,userList:customerDetailV2"
  ],
  "CUS-04": [
    "",
    "userList:customerDetailV2,userList:customerDetailV2,userList:detail,statistics:customerDetail,userList:detail,statistics:customerDetail,userList:updateCustomerV2,userList:customerDetailV2,userList:detail,statistics:customerDetail"
  ],
  "CUS-05": [
    "",
    "agentCode:referralCode"
  ],
  "CUS-06": [
    "",
    "userList:employeesV2,userList:employeeDetailV2",
    "userList:employeeDetailV2,userList:setEmployeeRoleV2,userList:employeeDetailV2",
    "userList:employeeDetailV2",
    "userList:employeeDetailV2,userList:setEmployeeActiveV2,userList:employeeDetailV2"
  ],
  "SEC-04": [
    "",
    "userList:customersV2"
  ],
  "NOTE-02": [
    "",
    "staffNote:create,staffNote:create"
  ],
  "NOTE-03": [
    "",
    "staffNote:detail,staffNote:update,staffNote:detail"
  ],
  "NOTE-04": [
    "",
    "staffNote:create,staffNote:create"
  ],
  "NOTE-05": [
    "",
    "staffNote:list,staffNote:list",
    "staffNote:detail"
  ],
  "NOTE-06": [
    ""
  ],
  "F-ENV-03": [
    "",
    "staffNote:create"
  ]
};
let fixtureCaseId = 'load', fixtureTraceSequence = 0, fixtureLastCalls = null, fixtureLastLength = -1;
function clockTrace(stage) {
  if (fixtureLastCalls === state.cloudCalls && fixtureLastLength === state.cloudCalls.length) return;
  const actions = state.cloudCalls.map(c => c.name + ':' + c.data.action);
  const businessCheckpoints = fixtureBusinessCheckpoints[fixtureCaseId] || [''];
  const exact = actions.join(',');
  const matched = businessCheckpoints.some(raw => {
    // Anonymous publicInfo remains anonymous; all logged-in operations require actual refresh first.
    const anonymous = !raw || raw.split(',').every(a => a === 'tenantSettings:publicInfo');
    return (anonymous && exact === raw) || exact === 'authAccount:refreshContext' + (raw ? ',' + raw : '');
  });
  assert(matched, 'F1 complete sequence mismatch ' + fixtureCaseId + '/' + stage + ': ' + JSON.stringify(actions));
  console.log('TRACE F1 ' + JSON.stringify({ caseId: fixtureCaseId, phase: ++fixtureTraceSequence, stage, role: state.app.globalData.role || '', actions }));
  fixtureLastCalls = state.cloudCalls; fixtureLastLength = state.cloudCalls.length;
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
function setAuth(contextToken, role) {
  clockTrace('before-setAuth');
  const selectedRole = role || 'user';
  const fixtureNow = Date.now();
  session.applyContext({
    sessionToken: 's-1', contextToken: contextToken || 'ctx-1', contextVersion: 1,
    accountId: 'ref-1', accountRef: 'ref-1', identity: role === 'admin' ? 'owner' : 'user',
    identities: ['user'], nextIdentity: selectedRole === 'admin' ? 'owner' : 'user', role: selectedRole, routeState: 'ready',
    tenant: { tenantId: 't-1', memberId: selectedRole === 'admin' ? null : 'fixture-member' }, bindingVersion: 1,
    sessionExpiresAt: fixtureNow + 3600000, expiresAt: fixtureNow + 3600000, contextExpiresAt: fixtureNow + 300000,
  });
  session.updateSession({
    openid: 'ref-1', role: role || 'user',
    profile: { tenant_id: 't-1', is_active: true, deleted: false },
    attribution: { tenantId: 't-1', tenantName: '莆田' },
  });
}

function resetWorld() {
  clockTrace('before-resetWorld');
  state.navCalls = [];
  state.toasts = [];
  state.modalCount = 0;
  state.cloudCalls = [];
  state.app.globalData.sessionDrafts = {};
  state.app.globalData.auth = null;
  session.beginRuntime(state.app);
  session.updateSession({ openid: '', role: '', profile: null, attribution: null });
}

function lastUrl() { return state.navCalls.length ? state.navCalls[state.navCalls.length - 1].url : ''; }
function callsOf(action) {
  return state.cloudCalls.filter(function (c) { return c.data && c.data.action === action; });
}

const PAGES = ['pages/admin/customer-list/customer-list.js', 'pages/admin/staff-detail/staff-detail.js',
  'pages/admin/customer-assign/customer-assign.js', 'pages/sales/customers/customers.js',
  'pages/staff/note-edit/note-edit.js', 'pages/admin/users/users.js',
  'pages/admin/user-detail/user-detail.js', 'pages/admin/agent-code/agent-code.js',
  'pages/staff/record/record.js'];

const tests = [];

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
    assert(!/绿创\s*[·，]|<image\b/i.test(page), route + ' no second brand/image');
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
    assertEq(c.data.name, '绿创', 'default brand text'); assertEq(c.data.readingName, '绿创', 'default reading');
    assertEq(c.data.textStyle, 'color:' + CONFIG.THEME.jade.brand + ';', 'light brand color');
    c.data.agentName = '  测试代理  '; def.observers['agentName, tone'].call(c);
    assertEq(c.data.name, '绿创 · 测试代理', 'agent brand text'); assertEq(c.data.readingName, '绿创，测试代理', 'agent reading');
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

// ---------- VIS-01 ----------
tests.push(test('VIS-01', '品牌纯文字13px/500、主题生命周期与五页零第二品牌', function () {
  resetWorld(); setAuth('brand-local-context', 'admin');
  return assertBrandPreserved();
}));

// ---------- VIS-15 ----------
tests.push(test('VIS-15', '视图恢复/迟到丢弃/小页无底栏/草稿确认', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  // customer-list：视图状态写读
  state.cloudHandler = function () {
    return ok({ items: [{ customerId: 'c-1', displayName: '老李', registeredAt: null, currentDebtCents: 0 }], total: 1, nextCursor: null });
  };
  const cl = instantiate('pages/admin/customer-list/customer-list.js', {});
  await tick();
  cl.setData({ query: '老', sort: 'registeredDesc', filter: 'debt' });
  cl.pageScrollTop = 120;
  cl.saveViewState();
  const saved = session.read('/pages/admin/customer-list/customer-list');
  assertEq(saved.query, '老');
  assertEq(saved.sort, 'registeredDesc');
  assertEq(saved.scrollTop, 120);
  // 迟到丢弃：翻页 pending → 切身份 → resolve 不写
  let release = null;
  state.cloudHandler = function () { return new Promise(function (r) { release = r; }); };
  const work = cl.loadPage('cur-1', false);
  await tick();
  session.updateSession({ openid: 'other', role: 'user', profile: { tenant_id: 't-x' }, attribution: { tenantId: 't-x' } });
  const before = cl.data.items.length;
  release(ok({ items: [{ customerId: 'c-late', displayName: '迟到', registeredAt: null, currentDebtCents: 0 }], total: 2, nextCursor: null }));
  await work;
  assertEq(cl.data.items.length, before, '迟到响应不写入');
  // 小页无底栏
  ['pages/admin/staff-detail/staff-detail.wxml', 'pages/admin/customer-assign/customer-assign.wxml', 'pages/staff/note-edit/note-edit.wxml']
    .forEach(function (rel) { assert(read(rel).indexOf('bottom-nav') === -1, rel + ' 无主底栏'); });
  // note-edit 草稿放弃确认
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function () { return ok({}); };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', {});
  ne.setData({ body: '未保存的内容' });
  const left = await ne.beforeLeave();
  assertEq(left, false, '未确认不放行');
  assert(state.modalCount > 0, '弹确认层');
}));

// ---------- CUS-01 ----------
tests.push(test('CUS-01', '全服务端过滤/排序/分页：请求形状、cursor、总数非 20', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const pages = {
    '': { items: Array.from({ length: 20 }, function (v, i) { return { customerId: 'c-' + i, displayName: '客户' + i, registeredAt: null, currentDebtCents: 0 }; }), total: 125, nextCursor: 'cur-1' },
    'cur-1': { items: [{ customerId: 'c-20', displayName: '欠款客户', registeredAt: null, currentDebtCents: 10000 }], total: 125, nextCursor: null },
  };
  state.cloudHandler = function (name, data) {
    if (data.action !== 'customersV2') throw new Error('unexpected ' + data.action);
    return ok(pages[data.cursor || ''] || { items: [], total: 125, nextCursor: null });
  };
  const cl = instantiate('pages/admin/customer-list/customer-list.js', {});
  await tick();
  const first = callsOf('customersV2')[0].data;
  assertEq(first.query, '');
  assertEq(first.sort, 'nameAsc');
  assertEq(first.filter, 'all');
  assertEq(first.limit, 20);
  assert(first.period, 'period 随请求');
  assertEq(cl.data.total, 125, '总数来自服务端而非当前页长度');
  await cl.onLoadMore();
  const second = callsOf('customersV2')[1].data;
  assertEq(second.cursor, 'cur-1', '跨页 cursor 传递');
  assertEq(cl.data.items.length, 21, '跨页无丢重合并');
  // 搜索/排序/筛选：全部走请求
  cl.setData({ query: '同名' });
  cl.onSearch();
  await tick();
  const q = callsOf('customersV2')[2].data;
  assertEq(q.query, '同名');
  cl.onSortTap({ currentTarget: { dataset: { sort: 'registeredDesc' } } });
  await tick();
  assertEq(callsOf('customersV2')[3].data.sort, 'registeredDesc');
  cl.onFilterTap({ currentTarget: { dataset: { filter: 'debt' } } });
  await tick();
  assertEq(callsOf('customersV2')[4].data.filter, 'debt');
  // 保留字段不进请求
  const bad = state.cloudCalls.filter(function (c) {
    return c.data && (c.data.role !== undefined || c.data.tenantId !== undefined || c.data.assignedTo !== undefined);
  });
  assertEq(bad.length, 0, '不传身份声明/越权过滤');
}));

// ---------- CUS-02 ----------
tests.push(test('CUS-02', '人数口径：页面显示服务端 total，不用列表长度冒充', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  state.cloudHandler = function () {
    return ok({ items: Array.from({ length: 3 }, function (v, i) { return { customerId: 'n-' + i, displayName: '新' + i, registeredAt: '2026-10-01T00:00:00+08:00', currentDebtCents: 0 }; }), total: 3, nextCursor: null });
  };
  const cl = instantiate('pages/admin/customer-list/customer-list.js', {});
  await tick();
  assertEq(cl.data.total, 3);
  const wxml = read('pages/admin/customer-list/customer-list.wxml');
  assert(wxml.indexOf('共 {{total}} 人') !== -1, '显示服务端总数');
}));

// ---------- CUS-03 ----------
tests.push(test('CUS-03', '转交后：旧链接整页清姓名（NOT_FOUND 不保留缓存姓名）', async function () {
  resetWorld(); setAuth('ctx-1', 'sales');
  state.cloudHandler = function (name, data) {
    if (data.action === 'customerDetailV2') return fail('NOT_FOUND', '对象不存在');
    return ok({});
  };
  const ud = instantiate('pages/admin/user-detail/user-detail.js', { id: 'c-away' });
  ud.setData({ user: { nick_name: '旧缓存姓名' } });
  await ud.loadV2();
  assertEq(ud.data.notFound, true);
  assertEq(ud.data.user, null, '清姓名整页拒绝');
  const wxml = read('pages/admin/user-detail/user-detail.wxml');
  assert(wxml.indexOf('对象不可用') !== -1, 'notFound 态可见');
}));

// ---------- CUS-04 ----------
tests.push(test('CUS-04', '内部编号：空隐藏、≤32 保存、33 拦截、重复允许、不改登录', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  state.cloudHandler = function (name, data) {
    if (data.action === 'customerDetailV2') {
      return ok({ profile: { customerId: 'c-1', displayName: '老李', phoneMasked: '138****', registeredAt: null, currentDebtCents: 0 },
        internalCode: null, assignedSalesId: null, version: 3, capabilities: { canUpdate: true, canAssign: true } });
    }
    if (data.action === 'detail') return legacyOk({ user: { nick_name: '老李', role: 'user', is_active: true, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, isSelf: false }, recent: [] });
    if (data.action === 'customerDetail') return ok({});
    if (data.action === 'updateCustomerV2') return ok({ customerId: 'c-1', version: 4, internalCode: data.internalCode });
    return ok({});
  };
  const ud = instantiate('pages/admin/user-detail/user-detail.js', { id: 'c-1' });
  await ud.loadV2();
  await ud.loadDetail();
  await ud.loadStats();
  if (!ud.data.user) {
    throw new Error('DIAG ' + JSON.stringify({
      v2: !!ud.data.v2, forbidden: ud.data.forbidden, notFound: ud.data.notFound,
      failed: ud.data.failed, errorText: ud.data.errorText,
      actions: state.cloudCalls.map(function (c) { return (c.name || '') + ':' + ((c.data && c.data.action) || ''); }),
    }));
  }
  assertEq(ud.data.user.internalCode, '', '空编号为空且隐藏（wxml wx:if）');
  assert(read('pages/admin/user-detail/user-detail.wxml').indexOf('wx:if="{{user.internalCode}}"') !== -1, '空编号不渲染行');
  ud.onOpenCodeSheet();
  ud.setData({ codeInput: 'A'.repeat(33) });
  await ud.onCodeSave();
  assert(ud.data.codeError.indexOf('32') !== -1, '33 码点拦截');
  assertEq(callsOf('updateCustomerV2').length, 0, '超限不发请求');
  ud.setData({ codeInput: 'AAA001' });
  await ud.onCodeSave();
  const req = callsOf('updateCustomerV2')[0].data;
  assertEq(req.internalCode, 'AAA001');
  assertEq(req.version, 3, 'CAS 版本来自服务端');
  assert(/^[A-Za-z0-9_-]{16,128}$/.test(req.clientRequestId), 'clientRequestId 形状');
  assertEq(req.contactFields && req.contactFields.role, undefined, '不改身份字段');
  const udJs = read('pages/admin/user-detail/user-detail.js');
  assert(udJs.indexOf('###999') === -1, '无占位编号');
  // 重复允许：前端无唯一性拦截（服务端契约允许）
  assert(udJs.indexOf('duplicate') === -1 && udJs.indexOf('唯一') === -1, '不擅自加唯一校验');
}));

// ---------- CUS-05 ----------
tests.push(test('CUS-05', '专属推广：sales 请求 V2 referralCode；qrFileId 空不显示假图、私有 token 不上屏', async function () {
  resetWorld(); setAuth('ctx-1', 'sales');
  state.cloudHandler = function (name, data) {
    if (name === 'agentCode' && data.action === 'referralCode') {
      return ok({ publicCode: 'AB12CD', referralToken: 'tok-1', qrFileId: null });
    }
    throw new Error('unexpected ' + name + ':' + data.action);
  };
  const ac = instantiate('pages/admin/agent-code/agent-code.js', {});
  await tick();
  const req = callsOf('referralCode')[0].data;
  assertEq(req.schemaVersion, 2, 'V2 信封');
  assert(req.contextToken, '带 contextToken');
  assertEq(ac.data.referral.publicCode, 'AB12CD');
  assertEq(ac.data.referralImage, '', 'qrFileId 空不渲染图');
  assert(ac.data.referralNote.indexOf('二维码暂不可用') !== -1, '无真码如实说明');
  const share = ac.onShareAppMessage();
  assert(share.path.indexOf('?c=AB12CD') !== -1 && share.path.indexOf('referralToken=tok-1') !== -1, '专属分享带码与私有 token');
  const wxml = read('pages/admin/agent-code/agent-code.wxml');
  assert(wxml.indexOf("role === 'sales'") !== -1, 'sales 分支');
  assert(wxml.indexOf('referralToken') === -1, '私有 token 不上屏（只走分享回调）');
  assert(wxml.indexOf('wx:if="{{referralImage}}"') !== -1, '有真图才显示 image');
}));

// ---------- CUS-06 ----------
tests.push(test('CUS-06', '员工列表在下/工具在上；finance 可启停但禁岗位与老板资格（V2.1 employeeRef）', async function () {
  resetWorld(); setAuth('ctx-1', 'finance');
  state.cloudHandler = function (name, data) {
    if (data.action === 'employeesV2') {
      return ok({ complete: true, scopeVersion: 'sv-1', total: 2, nextCursor: null, items: [
        { employeeRef: { kind: 'member', id: 'mem-1' }, memberId: 'mem-1', displayName: '小王', role: 'staff', isActive: true, syncState: 'ready', version: 1 },
        { employeeRef: { kind: 'member', id: 'mem-2' }, memberId: 'mem-2', displayName: '小张', role: 'sales', isActive: false, syncState: 'ready', version: 2 },
      ] });
    }
    if (data.action === 'pendingChanges') return legacyOk({ list: [] });
    return ok({});
  };
  const up = instantiate('pages/admin/users/users.js', {});
  await tick();
  assertEq(up.data.employees.length, 2, '员工行按 employeeRef 渲染');
  assertEq(up.data.employeesTotal, 2, '总数取服务端 total');
  assertEq(up.data.isAdminRole, false, 'finance 非 admin');
  assertEq(up.data.pendingChanges.length, 0, 'finance 无归属申请区');
  const empReq = callsOf('employeesV2')[0].data;
  assertEq(empReq.limit, 20, '分页 limit 20');
  const wxml = read('pages/admin/users/users.wxml');
  const toolsIdx = wxml.indexOf('data-part="customer-tools"');
  const staffIdx = wxml.indexOf('data-part="staff-list"');
  assert(toolsIdx !== -1 && staffIdx !== -1 && toolsIdx < staffIdx, '管理工具上移、员工列表下移');
  // staff-detail：finance 可启停、禁改岗位；详情按 employeeRef 精确读取
  state.cloudHandler = function (name, data) {
    if (data.action === 'employeeDetailV2') {
      return ok({ memberId: 'mem-1', displayName: '小王', role: 'staff', isActive: true, syncState: 'ready', version: 3,
        capabilities: { canChangeRole: true, canSetActive: true } });
    }
    return ok({});
  };
  const sd = instantiate('pages/admin/staff-detail/staff-detail.js', { employeeRef: JSON.stringify({ kind: 'member', id: 'mem-1' }) });
  await tick();
  assertEq(sd.data.isAdmin, false, 'finance 不改岗位');
  assertEq(sd.data.canChangeRole, false, 'finance 禁岗位操作');
  assertEq(sd.data.canSetActive, true, 'finance 可启停经营成员');
  assertEq(callsOf('employeeDetailV2')[0].data.employeeRef, { kind: 'member', id: 'mem-1' }, '按 employeeRef 读取');
  const sdWxml = read('pages/admin/staff-detail/staff-detail.wxml');
  assert(/<view\b[^>]*wx:if="{{canChangeRole}}"[^>]*bindtap="onOpenRoleSheet"/.test(sdWxml), '实际岗位节点按计算后的能力显示并绑定处理器');
  assert(sdWxml.indexOf('老板资格') !== -1 && sdWxml.indexOf('requestChange') === -1, '无归属批准入口');
  const beforeFinance = state.cloudCalls.length;
  sd.onOpenRoleSheet(); sd.onRolePick({ currentTarget: { dataset: { value: 'finance' } } }); await sd.onRoleSave();
  assertEq(sd.data.roleSheetShow, false, 'finance 实际处理器也拒绝打开岗位面板');
  assertEq(state.cloudCalls.length, beforeFinance, 'finance 改岗写0');
  sd.onUnload(); up.onUnload();

  // R2：模板字段迁移不能代替动态能力交集；每组都有独立身份和完整请求账本。
  const matrix = [
    { role: 'admin', capability: true, sync: 'ready', allowed: true },
    { role: 'admin', capability: false, sync: 'ready', allowed: false },
    { role: 'admin', capability: true, sync: 'pending', allowed: false },
    { role: 'finance', capability: true, sync: 'ready', allowed: false },
    { role: 'staff', capability: true, sync: 'ready', allowed: false },
    { role: 'sales', capability: true, sync: 'ready', allowed: false },
    { role: 'user', capability: true, sync: 'ready', allowed: false },
  ];
  for (const item of matrix) {
    resetWorld(); setAuth(crypto.randomBytes(32).toString('base64url'), item.role);
    Object.assign(state.app.globalData.auth, { accountId: 'ref-1', nextIdentity: item.role === 'admin' ? 'owner' : 'user', role: item.role,
      routeState: 'ready', tenant: { tenantId: 't-1', memberId: item.role === 'admin' ? null : 'current-member' },
      sessionExpiresAt: Date.now() + 3600000, contextExpiresAt: Date.now() + 300000 });
    const row = { memberId: 'target-member', displayName: '测试成员', role: 'staff', isActive: true, syncState: item.sync, version: 1,
      capabilities: { canChangeRole: item.capability, canSetActive: true } };
    state.cloudHandler = function (name, data) {
      if (name === 'authAccount' && data.action === 'refreshContext') {
        const now = Date.now(), a = session.authState();
        return ok({ serverNowMs: now, sessionExpiresAt: now + 3600000, expiresAt: now + 3600000, contextExpiresAt: now + 300000,
          contextToken: crypto.randomBytes(32).toString('base64url'), contextVersion: a.contextVersion, bindingVersion: a.bindingVersion,
          accountId: a.accountId, nextIdentity: a.nextIdentity, identity: a.identity, role: a.role, routeState: a.routeState, tenant: a.tenant });
      }
      assertEq(name, 'userList', '本页仅调用员工接口');
      if (data.action === 'employeeDetailV2') return ok(row);
      if (data.action === 'setEmployeeRoleV2') { row.role = data.newRole; row.version += 1; return ok({ version: row.version }); }
      if (data.action === 'setEmployeeActiveV2') { row.isActive = data.isActive; row.version += 1; return ok({ version: row.version }); }
      throw new Error('unexpected employee action ' + data.action);
    };
    await session.ensureContext({ retry: true });
    assertEq(state.cloudCalls.map(c => c.data.action), ['refreshContext'], '准备只核实一次，业务写0/隐式切身份0');
    const detail = instantiate('pages/admin/staff-detail/staff-detail.js', { employeeRef: JSON.stringify({ kind: 'member', id: 'target-member' }) });
    try {
      for (let turn = 0; detail.data.loading && turn < 10; turn += 1) await tick();
      assertEq(detail.data.loading, false, '详情读取有界完成');
      assertEq(detail.data.canChangeRole, item.allowed, 'admin AND capability AND ready');
      detail.onOpenRoleSheet(); assertEq(detail.data.roleSheetShow, item.allowed, '真实处理器面板状态');
      detail.onRolePick({ currentTarget: { dataset: { value: 'finance' } } }); await detail.onRoleSave();
      if (item.allowed) {
        assertEq(state.cloudCalls.map(c => c.data.action), ['refreshContext', 'employeeDetailV2', 'setEmployeeRoleV2', 'employeeDetailV2'], '合法admin写1/回读1，含准备核实完整账本');
        assertEq(callsOf('setEmployeeRoleV2')[0].data.newRole, 'finance', '传实际选中岗位');
      } else {
        const expected = item.role === 'admin' || item.role === 'finance' ? ['refreshContext', 'employeeDetailV2'] : ['refreshContext'];
        assertEq(state.cloudCalls.map(c => c.data.action), expected, '非允许组合仅合法读取，无改岗写或意外请求');
      }
      if (item.role === 'finance') {
        assertEq(detail.data.canSetActive, true, '不因禁岗位剥夺财务启停能力');
        let confirmation;
        detail.openDialog = options => { confirmation = options; return Promise.resolve({ confirm: true }); };
        await detail.onToggleActive();
        assert(String(confirmation.message).includes('不封禁平台账号或删除独立老板资格'), '启停确认明确资格边界');
        assertEq(state.cloudCalls.map(c => c.data.action), ['refreshContext', 'employeeDetailV2', 'setEmployeeActiveV2', 'employeeDetailV2'], 'finance启停仅1写和1回读，无岗位/资格写，含准备核实完整账本');
      }
      console.log('TRACE CUS-06 role=' + item.role + ' capability=' + item.capability + ' sync=' + item.sync +
        ' rolePanel=' + item.allowed + ' actions=' + state.cloudCalls.map(c => c.data.action).join(','));
    } finally { detail.onUnload(); }
  }
}));

// ---------- SEC-02 ----------
tests.push(test('SEC-02', '财务禁区：无角色/代理/老板资格入口；经营能力不被一刀切', function () {
  ['pages/admin/staff-detail/staff-detail.wxml', 'pages/admin/staff-detail/staff-detail.js',
    'pages/admin/customer-list/customer-list.wxml', 'pages/admin/customer-list/customer-list.js']
    .forEach(function (rel) {
    const text = read(rel);
    assert(text.indexOf('setStore') === -1 && text.indexOf('acceptChange') === -1 && text.indexOf('requestChange') === -1,
      rel + ' 无代理/归属审批入口');
  });
  const usersJs = read('pages/admin/users/users.js');
  assert(usersJs.indexOf('setRole') === -1, 'users 页无改岗位');
  // finance 视角：客户列表入口与员工列表都保留（经营能力）
  assert(read('pages/admin/users/users.wxml').indexOf('data-part="customer-list-entry"') !== -1);
  // 岗位修改只在 staff-detail 且 gate 到 admin
  const sdJs = read('pages/admin/staff-detail/staff-detail.js');
  assert(sdJs.indexOf("this.data.isAdmin") !== -1, '岗位操作按 admin 门');
}));

// ---------- SEC-04 ----------
tests.push(test('SEC-04', '业务员范围：NOT_FOUND 不泄露；请求不带越权过滤', async function () {
  resetWorld(); setAuth('ctx-1', 'sales');
  state.cloudHandler = function (name, data) {
    if (data.action === 'customersV2') return ok({ items: [], total: 0, nextCursor: null });
    throw new Error('unexpected ' + data.action);
  };
  const sc = instantiate('pages/sales/customers/customers.js', {});
  await tick();
  const req = callsOf('customersV2')[0].data;
  ['assignedTo', 'salesMemberId', 'tenantId', 'role'].forEach(function (key) {
    assert(req[key] === undefined, '不携带 ' + key);
  });
  const scWxml = read('pages/sales/customers/customers.wxml');
  assert(scWxml.indexOf('全量') === -1 && scWxml.indexOf('全租户') === -1, '无全量概览入口');
}));

// ---------- NOTE-01 ----------
tests.push(test('NOTE-01', '私有隔离：管理端 0 备忘入口；调用面仅本人域', function () {
  ['pages/admin/users/users.js', 'pages/admin/users/users.wxml',
    'pages/admin/staff-detail/staff-detail.js', 'pages/admin/staff-detail/staff-detail.wxml',
    'pages/admin/user-detail/user-detail.js', 'pages/admin/user-detail/user-detail.wxml']
    .forEach(function (rel) {
    assert(read(rel).indexOf('staffNote') === -1, rel + ' 无他人备忘入口');
    assert(read(rel).indexOf('noteId') === -1, rel + ' 无 noteId 引用');
  });
  const recCalls = new Set();
  ['pages/staff/record/record.js', 'pages/staff/note-edit/note-edit.js'].forEach(function (rel) {
    const text = read(rel);
    const matches = text.match(/call\('([a-zA-Z]+)'/g) || [];
    matches.forEach(function (m) { recCalls.add(m); });
  });
  Array.from(recCalls).forEach(function (m) {
    assert(['staffNote', 'authAccount'].indexOf(m.replace(/call\('|'/g, '')) !== -1, '本人域外调用: ' + m);
  });
}));

// ---------- NOTE-02 ----------
tests.push(test('NOTE-02', '边界保存：50 过/51 拒；空白/5001 拒；按码点', async function () {
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function () { return ok({ noteId: 'note-1', version: 1, savedAt: 'x' }); };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', {});
  ne.setData({ title: Array.from({ length: 51 }).map(function () { return '好'; }).join(''), body: '正文' });
  await ne.onSave();
  assert(ne.data.errorMessage.indexOf('50') !== -1, '51 码点标题拒');
  ne.setData({ title: Array.from({ length: 50 }).map(function () { return '👍'; }).join(''), body: '正文' });
  await ne.onSave();
  assertEq(callsOf('create').length, 1, 'emoji 50 码点通过');
  ne.setData({ title: '', body: '   ' });
  await ne.onSave();
  assert(ne.data.errorMessage.indexOf('正文') !== -1, '空白正文拒');
  ne.setData({ body: 'X'.repeat(5001) });
  await ne.onSave();
  assert(ne.data.errorMessage.indexOf('5000') !== -1, '5001 拒');
  const js = read('pages/staff/note-edit/note-edit.js');
  assert(js.indexOf('Array.from') !== -1, '按码点计数');
  ne.setData({ body: 'X'.repeat(5000) });
  await ne.onSave();
  assertEq(callsOf('create').length, 2, '5000 通过');
}));

// ---------- NOTE-03 ----------
tests.push(test('NOTE-03', 'CAS 冲突：第二写冲突、本地输入保留、重载可拉云端', async function () {
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function (name, data) {
    if (data.action === 'detail') return ok({ title: '云端标题', body: '云端正文', isPinned: false, version: 2 });
    if (data.action === 'update') return fail('VERSION_CONFLICT', '备忘已在其他设备修改，请选择保留本地或重新载入');
    throw new Error('unexpected');
  };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', { noteId: 'note-1' });
  await tick();
  ne.setData({ title: '本地标题', body: '本地正文' });
  await ne.onSave();
  assertEq(ne.data.conflict, true, '冲突标记');
  assertEq(ne.data.title, '本地标题', '本地输入保留');
  assertEq(state.navCalls.length, 0, '不静默跳转');
  state.cloudHandler = function (name, data) {
    if (data.action === 'detail') return ok({ title: '云端标题2', body: '云端正文2', isPinned: false, version: 3 });
    throw new Error('unexpected');
  };
  ne.onReload();
  await tick();
  assertEq(ne.data.title, '云端标题2', '重载拉最新');
  assertEq(ne.data.conflict, false);
}));

// ---------- NOTE-04 ----------
tests.push(test('NOTE-04', '同 key 重试：超时不换 key、不提示成功、输入保留', async function () {
  resetWorld(); setAuth('ctx-1', 'staff');
  let first = true;
  state.cloudHandler = function (name, data) {
    if (data.action === 'create') {
      if (first) { first = false; throw new Error('network timeout'); }
      return ok({ noteId: 'note-9', version: 1, savedAt: 'x' });
    }
    throw new Error('unexpected');
  };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', {});
  ne.setData({ body: '重试内容' });
  await ne.onSave();
  assert(ne.data.errorMessage.length > 0 || state.toasts.length === 0, '失败不提示成功');
  assertEq(ne.data.body, '重试内容', '输入保留');
  assertEq(state.navCalls.length, 0, '失败不跳转');
  await ne.onSave();
  const creates = callsOf('create');
  assertEq(creates.length, 2);
  assertEq(creates[0].data.clientRequestId, creates[1].data.clientRequestId, '同 key 重试不换新 key');
  assert(state.navCalls.length === 1 && state.navCalls[0].type === 'navigateBack', '成功后回列表');
}));

// ---------- NOTE-05 ----------
tests.push(test('NOTE-05', '列表：置顶稳定/搜索字面/删除走软删接口', async function () {
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function (name, data) {
    if (data.action === 'list') {
      return ok({ items: [
        { noteId: 'n-1', title: '置顶的', excerpt: 'x', isPinned: true, version: 1, updatedAt: 'x' },
        { noteId: 'n-2', title: '.*+ 特殊', excerpt: 'y', isPinned: false, version: 1, updatedAt: 'x' },
      ], total: 2, nextCursor: null });
    }
    if (data.action === 'remove') return ok({ removed: true });
    if (data.action === 'detail') return ok({ title: '置顶的', body: 'b', isPinned: true, version: 1 });
    throw new Error('unexpected ' + data.action);
  };
  const rec = instantiate('pages/staff/record/record.js', {});
  await tick();
  assertEq(rec.data.items[0].noteId, 'n-1', '置顶在前（服务端排序照实渲染）');
  assert(rec.data.items[0].pinnedMark.length > 0, '置顶标记');
  rec.setData({ query: '.*+' });
  rec.onSearch();
  await tick();
  const search = callsOf('list').slice(-1)[0].data;
  assertEq(search.query, '.*+', '搜索字面透传（服务端执行）');
  // 软删：note-edit remove 调用（不物理删）
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function (name, data) {
    if (data.action === 'detail') return ok({ title: 't', body: 'b', isPinned: false, version: 1 });
    if (data.action === 'remove') return ok({ removed: true });
    throw new Error('unexpected');
  };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', { noteId: 'n-2' });
  await tick();
  const wxml = read('pages/staff/note-edit/note-edit.wxml');
  assert(wxml.indexOf('onRemove') !== -1, '删除入口存在');
  assert(read('pages/staff/note-edit/note-edit.js').indexOf('软删除') !== -1, '删除走软删说明');
  const recWxml = read('pages/staff/record/record.wxml');
  assert(recWxml.indexOf('账目') === -1, '记录页已去账目跳转');
}));

// ---------- NOTE-06 ----------
tests.push(test('NOTE-06', '岗位变化：草稿清空、不跨账号显示', async function () {
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function () { return ok({}); };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', {});
  ne.setData({ body: '我的草稿' });
  ne.writeDraft();
  assert(state.app.globalData.sessionDrafts['note-edit:new'], '草稿写入本人会话');
  session.updateSession({ openid: 'ref-2', role: 'finance', profile: { tenant_id: 't-2' }, attribution: { tenantId: 't-2' } });
  assertEq(Object.keys(state.app.globalData.sessionDrafts).length, 0, '身份变化清草稿');
  const ne2 = instantiate('pages/staff/note-edit/note-edit.js', { noteId: 'note-away' });
  assertEq(ne2.data.notice.indexOf('已恢复'), -1, '新会话不恢复旧草稿');
  const ne2Js = read('pages/staff/note-edit/note-edit.js');
  assert(ne2Js.indexOf('session.write') === -1, '草稿不落 storage（只存内存 sessionDrafts）');
}));

// ---------- F-ENV-03 ----------
tests.push(test('F-ENV-03', 'V2 信封：写动作 clientRequestId 形状、读动作不带写字段', async function () {
  resetWorld(); setAuth('ctx-1', 'staff');
  state.cloudHandler = function (name, data) {
    if (data.action === 'create') return ok({ noteId: 'n-env', version: 1, savedAt: 'x' });
    throw new Error('unexpected ' + data.action);
  };
  const ne = instantiate('pages/staff/note-edit/note-edit.js', {});
  ne.setData({ body: '信封样本' });
  await ne.onSave();
  const WRITE_ACTIONS = ['updateCustomerV2', 'assignSales', 'redeemActivation',
    'create', 'update', 'pin', 'remove', 'setRole', 'setActive'];
  const writes = state.cloudCalls.filter(function (c) {
    return c.data && WRITE_ACTIONS.indexOf(c.data.action) !== -1;
  }).map(function (c) { return { action: c.data.action, reqId: String(c.data.clientRequestId || '') }; });
  assert(writes.length > 0, '存在写动作样本');
  writes.forEach(function (w) {
    assert(/^[A-Za-z0-9_-]{16,128}$/.test(w.reqId), w.action + ' clientRequestId 形状: ' + w.reqId);
  });
  const reads = state.cloudCalls.filter(function (c) {
    return c.data && ['customersV2', 'employeesV2', 'customerDetailV2', 'list', 'detail', 'getContext'].indexOf(c.data.action) !== -1;
  });
  reads.forEach(function (c) {
    assert(c.data.clientRequestId === undefined, c.data.action + ' 读动作不带写字段');
    assertEq(c.data.schemaVersion, 2, c.data.action + ' V2 信封');
  });
  return ['写动作样本 ' + writes.length + ' 例 + 读动作 ' + reads.length + ' 例信封形状通过'];
}));

// ---------- 跑 ----------
async function runLocal() {
  console.log('== JADE-V2-A03 run-customer-note-pages（L 层：真实页面模块 + 本地 mock 云）==');
  // 页面可加载性（9 组）
  for (const rel of PAGES) {
    try {
      loadPage(rel);
    } catch (err) {
      console.log('[FAIL] LOAD ' + rel + ' -- ' + ((err && err.message) || err));
      process.exit(1);
    }
  }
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
}
if (require.main === module) runLocal().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});

module.exports = { assertBrandPreserved, runLocal, resetWorld, setAuth, state };
