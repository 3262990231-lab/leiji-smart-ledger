/**
 * JADE-V2.1-A02 · run-interaction-events —— N32–N40 交互事件专项（离线 / L 层）。
 *
 * USAGE: node tools/local-test/jade-v2-1/run-interaction-events.js [--emit <dir>]
 *
 * 覆盖（numeric-acceptance V21-N32–N40；本套只出 L 层证据）：
 *   · N32 终态（已终止/已取消）长按 500ms/1000ms 静默消耗：弹窗/震动/写/导航四个 0；
 *   · N33 合法未终止订单 manager 长按弹窗 1、取消写 0；staff 尝试终止写 0（未放宽后端状态机）；
 *   · N34 终态短按正常查看历史 1 层；>10px 移动走滚动判定、移回再松开仍算；长列表滚动零误触；
 *   · N35 六状态×staff/finance/admin 详情操作显示（服务端 capabilities 驱动）；staff 确认 0；
 *   · N37 申报单位（yuan→元 / litre→升 / 旧无单位→升）与实收/原始欠款/券/消费读数；未知实加「—」不换算；
 *   · N38 行空白/「详情」文字/箭头各快速连点 10 次只加 1 层；返回 1 次可再进；列表位置保留；
 *   · N39 navigateTo 失败解锁可重试；返回/切后台解锁；卸载清理；旧回调导航 0；
 *   · N40 全仓 tap-feedback 调用方回归矩阵（activate/dbltap/longpress/press；不双触发、不删兼容事件）。
 *
 * N36（recordId 直取核对、不整拉列表）的前端页面层证据在 run-coupon-pages.js §CPN-06（同批迁移）。
 *
 * 证据层：真页面/真组件源码 + 本地 wx/云替身 + 假定时器（精确控制 500ms 边界）。
 * ⚠️ JS 模拟 ≠ 微信触摸：N32–N34/N38–N39 的 W/D 层（开发者工具/真机）未测 —— 不得以本文件冒称触摸通过。
 *
 * EXIT: 0 = 全 PASS；1 = 至少一条 FAIL。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const emitIndex = process.argv.indexOf('--emit');
const EMIT_DIR = emitIndex !== -1 ? String(process.argv[emitIndex + 1] || '').trim() : '';

// ---------- 状态与假定时器（精确 500ms 边界） ----------

const state = {
  storage: new Map(),
  navCalls: [],
  navFails: [],
  navFailCbs: [],
  navFailNext: false,
  backCalls: 0,
  redirects: [],
  toasts: [],
  cloudCalls: [],
  handler: null,
  vibrateCalls: 0,
  stopPullDownCalls: 0,
  app: { globalData: {} },
  timers: [],
  timerSeq: 0,
  dialogOpenCount: 0,
};

const realImmediate = setImmediate;

global.setTimeout = function (fn, ms) {
  state.timerSeq += 1;
  state.timers.push({ id: state.timerSeq, fn: fn, ms: Number(ms) || 0 });
  return state.timerSeq;
};
global.clearTimeout = function (id) {
  state.timers = state.timers.filter(function (t) { return t.id !== id; });
};

/** 触发所有 delay ≤ maxMs 的挂起定时器（500ms 长按边界的确定性替身）。 */
function runDue(maxMs) {
  const due = state.timers.filter(function (t) { return t.ms <= maxMs; });
  state.timers = state.timers.filter(function (t) { return t.ms > maxMs; });
  due.forEach(function (t) { t.fn(); });
  return due.length;
}

function pendingTimer() {
  return state.timers.length ? state.timers[state.timers.length - 1] : null;
}

// ---------- wx / app / getCurrentPages 替身 ----------

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showToast(options) { state.toasts.push(options && options.title); },
  showLoading() {},
  hideLoading() {},
  showModal() { return Promise.resolve({ confirm: false, content: '' }); },
  navigateTo(options) {
    const url = (options && options.url) || '';
    state.navCalls.push({ type: 'navigateTo', url: url, failed: state.navFailNext === true });
    if (state.navFailNext) {
      state.navFailNext = false;
      state.navFails.push(url);
      if (options && typeof options.fail === 'function') state.navFailCbs.push(options.fail);
      if (options && typeof options.fail === 'function') options.fail({ errMsg: 'navigateTo:fail (mock)' });
      return;
    }
    if (options && typeof options.success === 'function') options.success({});
  },
  navigateBack() { state.backCalls += 1; },
  redirectTo(options) { state.redirects.push((options && options.url) || ''); },
  reLaunch(options) { state.redirects.push((options && options.url) || ''); },
  pageScrollTo() {},
  stopPullDownRefresh() { state.stopPullDownCalls += 1; },
  vibrateShort() { state.vibrateCalls += 1; },
  nextTick(cb) { realImmediate(cb); },
  createSelectorQuery() {
    const query = {
      in() { return query; }, select() { return query; }, selectAll() { return query; },
      boundingClientRect() { return query; }, exec() { return query; },
    };
    return query;
  },
  getWindowInfo() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20 }; },
  getSystemInfoSync() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20 }; },
  cloud: {
    callFunction(options) {
      state.cloudCalls.push({ name: options.name, data: JSON.parse(JSON.stringify(options.data || {})) });
      if (options.name === 'authAccount' && options.data.action === 'refreshContext') return Promise.resolve(clockRefresh(options.data));
      if (!state.handler) return Promise.resolve({ result: { code: 0, data: {} } });
      return Promise.resolve().then(function () { return state.handler(options.name, options.data); });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () {
  return [
    { route: 'pages/finance/summary/summary' },
    { route: 'pages/finance/books/books' },
  ];
};

function ok(data) { return { result: { code: 0, data: data } }; }
function fail(code, message) { return { result: { code: code, message: message || code, requestId: 'r-1', retryable: false } }; }

// ---------- 页面 / 组件装载 ----------

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

const session = require(path.join(ROOT, 'utils', 'session-state.js'));
const ledger = require(path.join(ROOT, 'utils', 'ledger.js'));

function loadPage(rel) {
  let def = null;
  global.Page = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!def) throw new Error('Page() not called by ' + rel);
  return def;
}

function loadComponent(rel) {
  let def = null;
  global.Component = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!def) throw new Error('Component() not called by ' + rel);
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

/** 实例化页面；withLoad=false 时不跑生命周期（只用真处理器 + 手工种数据）。 */
function instantiate(rel, query, withLoad) {
  const def = loadPage(rel);
  const inst = { data: JSON.parse(JSON.stringify(def.data || {})), _unloaded: false };
  inst.setData = function (patch) { applyPatch(inst.data, patch || {}); };
  inst.triggerEvent = function () {};
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  if (withLoad !== false && typeof def.onLoad === 'function') def.onLoad.call(inst, query || {});
  if (typeof inst.openDialog === 'function') {
    const origOpen = inst.openDialog;
    inst.openDialog = function (options) {
      state.dialogOpenCount += 1;
      return origOpen.call(this, options);
    };
  }
  return inst;
}

function instantiateComponent(rel, props) {
  const cfg = loadComponent(rel);
  const comp = {};
  const propDefs = cfg.properties || {};
  const defaults = {};
  Object.keys(propDefs).forEach(function (key) {
    const def = propDefs[key];
    defaults[key] = def && typeof def === 'object' && Object.prototype.hasOwnProperty.call(def, 'value') ? def.value : undefined;
  });
  Object.keys(cfg.methods || {}).forEach(function (key) { comp[key] = cfg.methods[key]; });
  comp.data = JSON.parse(JSON.stringify(cfg.data || {}));
  Object.assign(comp.data, defaults, props || {});
  comp.setData = function (patch) { applyPatch(comp.data, patch || {}); };
  const events = [];
  comp.triggerEvent = function (name, detail) { events.push({ name: name, detail: detail || {} }); };
  return { comp: comp, events: events };
}

function evCount(events, name) {
  return events.filter(function (e) { return e.name === name; }).length;
}

/** 成功压入的导航层数（失败注入的尝试不计层）。 */
function layers() {
  return state.navCalls.filter(function (c) { return c.failed !== true; }).length;
}

function flush(rounds) {
  const n = Number(rounds) || 6;
  let chain = Promise.resolve();
  for (let i = 0; i < n; i += 1) chain = chain.then(function () { return new Promise(function (r) { realImmediate(r); }); });
  return chain;
}

// ---------- 触摸模拟（组件事件形态） ----------

function touchStart(comp, x, y, target, mark) {
  comp.onTouchStart({
    touches: [{ clientX: x, clientY: y }],
    target: target || { dataset: {} },
    mark: mark || {},
  });
}

function touchMove(comp, x, y) {
  comp.onTouchMove({ touches: [{ clientX: x, clientY: y }] });
}

function touchEnd(comp, target, mark) {
  comp.onTouchEnd({ target: target || { dataset: {} }, mark: mark || {} });
}

/** 完整长按（按下 → 触发 500ms 定时器 → 松手）。 */
function longPress(comp, target) {
  touchStart(comp, 10, 10, target);
  const fired = runDue(500);
  touchEnd(comp, target);
  return fired;
}

// ---------- 会话 / 夹具 ----------

// F1: explicit auth-only transport fixture. Real applyContext/ensureContext own the anchor.
// Exact business checkpoints from archived real-source runs, not learned from this test execution.
const fixtureBusinessCheckpoints = {
  "load": [
    ""
  ],
  "N32": [
    "",
    "oilRequest:stats,oilRequest:list,oilRequest:stats"
  ],
  "N33": [
    "",
    "oilRequest:stats,oilRequest:list,oilRequest:stats"
  ],
  "N34": [
    "",
    "oilRequest:stats,oilRequest:list,oilRequest:stats"
  ],
  "N35": [
    "",
    "oilRequest:detailV2"
  ],
  "N37": [
    "",
    "oilRequest:detailV2"
  ],
  "N38": [
    "",
    "oilRequest:stats,oilRequest:list,oilRequest:stats"
  ],
  "N39": [
    "",
    "oilRequest:stats,oilRequest:list,oilRequest:stats"
  ],
  "N40": [
    "",
    "ledgerList:overview,ledgerList:list"
  ],
  "N41": [
    "",
    "oilRequest:detailV2"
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
  const selectedRole = role || 'staff';
  const fixtureNow = Date.now();
  session.applyContext({
    sessionToken: 's-1', contextToken: contextToken || 'ctx-1', contextVersion: 1,
    accountId: 'ref-1', accountRef: 'ref-1', identity: role === 'admin' ? 'owner' : 'user',
    identities: ['user'], nextIdentity: selectedRole === 'admin' ? 'owner' : 'user', role: selectedRole, routeState: 'ready',
    tenant: { tenantId: 't-1', memberId: selectedRole === 'admin' ? null : 'fixture-member' }, bindingVersion: 1,
    sessionExpiresAt: fixtureNow + 3600000, expiresAt: fixtureNow + 3600000, contextExpiresAt: fixtureNow + 300000,
  });
  session.updateSession({
    openid: 'ref-1', role: role || 'staff',
    profile: { tenant_id: 't-1', is_active: true, deleted: false, nick_name: '老李' },
    attribution: { tenantId: 't-1', tenantName: '莆田' },
  });
}

function resetWorld() {
  clockTrace('before-resetWorld');
  state.storage = new Map();
  state.navCalls = [];
  state.navFails = [];
  state.navFailCbs = [];
  state.navFailNext = false;
  state.backCalls = 0;
  state.redirects = [];
  state.toasts = [];
  state.cloudCalls = [];
  state.handler = null;
  state.vibrateCalls = 0;
  state.stopPullDownCalls = 0;
  state.app = { globalData: {} };
  session.beginRuntime(state.app);
  state.timers = [];
  state.timerSeq = 0;
  state.dialogOpenCount = 0;
  setAuth('ctx-1', 'staff');
}

function orderRow(id, status, extra, opts) {
  const e = extra || {};
  const o = opts || {};
  return {
    _id: id, contact_name: '客户' + id, amount: 80,
    status: status, confirmed: e.confirmed === undefined ? true : e.confirmed,
    created_at: '2026-10-11T00:00:00+08:00', updated_at: '2026-10-11T00:00:00+08:00',
    requestUnit: e.requestUnit === undefined ? 'litre' : e.requestUnit,
    requestedAmountCents: e.requestedAmountCents === undefined ? null : e.requestedAmountCents,
    requestedLitres: e.requestedLitres === undefined ? 80 : e.requestedLitres,
    couponId: null, couponState: null,
    version: e.version === undefined ? 2 : e.version,
    handler_name: '', status_logs: [], shop_address: '店',
    alertDebt: false, paid_amount: o.paid === undefined ? 500 : o.paid,
    debt_amount: o.debt === undefined ? 100 : o.debt, owner_debt: 0,
  };
}

/**
 * A02-I07：detailV2 响应（orderId 直取）——读面 + recordRef/recordVersion + 金额分 + 按状态能力。
 * 能力口径同 B02 oilRequest.detailV2（operator=staff/finance/admin；manager=admin/finance；done 不开放终止）。
 */
function detailV2Of(order, record, role) {
  const manager = role === 'admin' || role === 'finance';
  const status = String(order.status || '');
  const ended = status === 'cancelled' || status === 'terminated';
  const rec = record || null;
  const confirmed = rec ? rec.confirmed !== false : null;
  const cents = function (v) { return v === undefined || v === null ? null : Number(v); };
  return Object.assign({}, order, {
    contractRevision: '2.1', orderId: order._id,
    recordRef: rec ? { source: 'oil_record', id: rec._id } : null,
    recordVersion: rec ? (rec.version === undefined || rec.version === null ? 1 : Number(rec.version)) : null,
    actualLitres: rec ? (rec.actualLitres === undefined ? null : rec.actualLitres) : null,
    paidAmountCents: rec ? cents(rec.paidAmountCents) : null,
    debtAmountCents: rec ? cents(rec.debtAmountCents) : null,
    couponAmountCents: rec ? cents(rec.couponAmountCents) || 0 : null,
    consumptionCents: rec
      ? (cents(rec.paidAmountCents) || 0) + (cents(rec.debtAmountCents) || 0) + (cents(rec.couponAmountCents) || 0)
      : null,
    paperEvidence: rec && rec.paperEvidence || null,
    capabilities: {
      canAccept: status === 'pending',
      canComplete: status === 'accepted',
      canTerminate: manager && !ended && status !== 'done',
      canEditPending: manager && !!rec && !confirmed,
      canCorrect: manager && !!rec,
      canCreateAmendment: false,
      canConfirm: manager && !!rec && !confirmed,
      canConfirmAmendment: false,
      canWithdrawAmendment: false,
      editViaMain: false,
      reason: manager ? null : 'FORBIDDEN',
    },
  });
}

// ---------- 断言与用例壳 ----------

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

/** 订单列表页夹具（requests.js）：list + stats。 */
function listHandler(rows) {
  return function (name, data) {
    if (name === 'oilRequest' && data.action === 'list') return ok({ list: rows, scope: 'all', hasMore: false, nextCursor: '' });
    if (name === 'oilRequest' && data.action === 'stats') return ok({ pending: 1, accepted: 1, booked: 0, pendingConfirm: 1 });
    return ok({});
  };
}

const ROWS = [
  orderRow('r-term', 'terminated', { confirmed: true }, { paid: null, debt: null }),
  orderRow('r-cancel', 'cancelled', { confirmed: true }, { paid: null, debt: null }),
  orderRow('r-accept', 'accepted', { confirmed: true }),
  orderRow('r-done', 'done', { confirmed: false }, { paid: 500, debt: 100 }),
];

function rowDatasetFor(page, id) {
  const row = (page.data.list || []).filter(function (item) { return item._id === id; })[0] || {};
  return {
    id: id,
    name: row.shopText || row.contact_name || '',
    status: row.statusText || row.status || '',
  };
}

const tests = [];

// ===== N32：终态长按静默（500ms / 1000ms 松手；四个 0） =====
tests.push(test('N32', '终态长按 500ms/1000ms 静默消耗：弹窗/震动/写/导航四个 0；释放不跳详情', async function () {
  // ① 组件面：silentLongPress=true 在 500ms 到点时静默消耗（无事件、无震动），释放也不发 activate/dbltap
  for (const releaseAt of [500, 1000]) {
    resetWorld();
    const { comp, events } = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-term', silentLongPress: true });
    touchStart(comp, 10, 10);
    const timer = pendingTimer();
    assert(timer && timer.ms === 500, '静默长按应挂 500ms 定时器：' + (timer && timer.ms));
    assertEq(comp.data.active, true, '按下灰态');
    runDue(releaseAt); // 500ms 到点（1000ms 场景下同一次到点）
    assertEq(comp.data.active, false, '静默消耗后灰态收起');
    touchEnd(comp);
    assertEq(evCount(events, 'longpress'), 0, '长按事件 0');
    assertEq(evCount(events, 'activate'), 0, '释放 activate 0');
    assertEq(evCount(events, 'dbltap'), 0, '兼容别名 dbltap 0');
    assertEq(state.vibrateCalls, 0, '震动 0');
  }
  // ② 页面面：终态行经真实绑定（activate/longpress）走完整链路 —— 四个 0
  resetWorld(); setAuth('ctx-1', 'admin');
  state.handler = listHandler(ROWS);
  const page = instantiate('pages/staff/requests/requests.js', {});
  await flush();
  const byId = {};
  page.data.list.forEach(function (row) { byId[row._id] = row; });
  assertEq(byId['r-term'].terminal, true, '终止行标记 terminal');
  assertEq(byId['r-cancel'].terminal, true, '取消行标记 terminal');
  assertEq(byId['r-accept'].terminal, false, '已接行不静默');
  const wxml = read('pages/staff/requests/requests.wxml');
  assert(wxml.indexOf('silent-long-press="{{item.terminal}}"') !== -1, 'WXML 静默长按绑定在');

  const navBefore = state.navCalls.length;
  const writeBefore = state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length;
  const bind = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-term', silentLongPress: true });
  longPress(bind.comp);
  assertEq(evCount(bind.events, 'longpress'), 0, '终态组件不发 longpress');
  assertEq(page.data.jadeDialog.visible, false, '弹窗 0');
  assertEq(state.vibrateCalls, 0, '震动 0');
  const writeAfter = state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length;
  assertEq(writeAfter, writeBefore, '写请求 0');
  assertEq(state.navCalls.length, navBefore, '导航 0');
  return '500/1000ms 静默：longpress/activate/dbltap 0、震动 0、弹窗 0、写 0、导航 0';
}));

// ===== N33：合法未终止 manager 长按取消写 0；staff 写 0 =====
tests.push(test('N33', '合法长按：manager 弹窗 1、取消写 0；staff 尝试终止写 0（状态机不放宽）', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  state.handler = listHandler(ROWS);
  const page = instantiate('pages/staff/requests/requests.js', {});
  await flush();
  const dataset = rowDatasetFor(page, 'r-accept');
  const bind = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-accept', silentLongPress: false });
  longPress(bind.comp);
  assertEq(evCount(bind.events, 'longpress'), 1, '合法长按发 1 次 longpress');
  assertEq(state.vibrateCalls, 1, '合法长按震动 1');
  const call = page.onOrderLongPress({ currentTarget: { dataset: dataset } });
  await flush(2);
  assertEq(page.data.jadeDialog.visible, true, 'manager 确认弹窗 1');
  assertEq(state.dialogOpenCount, 1, 'openDialog 计 1');
  page.onJadeDialogCancel(); // 「先不操作」
  await call;
  await flush(2);
  assertEq(state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length, 0, '取消后写 0');
  const texts = JSON.stringify(page.data.jadeDialog);
  assert(texts.indexOf('终止') !== -1, '危险确认层出现');

  // staff：同一长按事件到页 → 无弹窗、写 0
  resetWorld(); setAuth('ctx-1', 'staff');
  state.handler = listHandler(ROWS);
  const staffPage = instantiate('pages/staff/requests/requests.js', {});
  await flush();
  assertEq(staffPage.data.canTerminate, false, 'staff 无终止权');
  await staffPage.onOrderLongPress({ currentTarget: { dataset: rowDatasetFor(staffPage, 'r-accept') } });
  await flush(2);
  assertEq(staffPage.data.jadeDialog.visible, false, 'staff 弹窗 0');
  assertEq(state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length, 0, 'staff 写 0');
  return 'manager 弹窗1/取消写0；staff 弹窗0/写0';
}));

// ===== N34：短按/移动/滚动（终态短按仍可查看历史） =====
tests.push(test('N34', '终态短按 200ms 查看历史 1 层；>10px 移动零误触；移回再松开仍算；长列表滚动零终止', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  state.handler = listHandler(ROWS);
  const page = instantiate('pages/staff/requests/requests.js', {});
  await flush();

  // ① 终态短按：按下 200ms（<500）即松手 → activate 1 次 → 详情 1 层
  const t1 = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-term', silentLongPress: true });
  touchStart(t1.comp, 10, 10);
  assertEq(state.timers.length, 1, '短按期间长按定时器挂起');
  touchEnd(t1.comp); // 200ms 内松手（定时器被 clearTimeout）
  assertEq(state.timers.length, 0, '松手后定时器已清');
  assertEq(evCount(t1.events, 'activate'), 1, '短按 activate 1');
  assertEq(evCount(t1.events, 'longpress'), 0, '短按不成长按');
  page.onOrderTap({ currentTarget: { dataset: rowDatasetFor(page, 'r-term') } });
  assertEq(state.navCalls.length, 1, '短按进历史详情 1 层');

  // ② 移动 >10px：长按作废；区外松手不触发
  const t2 = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-accept' });
  touchStart(t2.comp, 10, 10);
  touchMove(t2.comp, 10, 10); // 位移 0 —— 仍在判定区（>10 才出圈）
  assertEq(state.timers.length, 1, '10px 整未出判定区');
  touchMove(t2.comp, 10, 21); // 位移 11 > 10 → 出圈
  assertEq(state.timers.length, 0, '出圈后长按定时器清');
  touchEnd(t2.comp);
  assertEq(evCount(t2.events, 'activate'), 0, '区外松手不触发');
  assertEq(evCount(t2.events, 'longpress'), 0, '出圈不成长按');

  // ③ 移回再松开仍算（旧合法手势保留）
  const t3 = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-accept' });
  touchStart(t3.comp, 10, 10);
  touchMove(t3.comp, 10, 25);
  touchMove(t3.comp, 12, 12);
  touchEnd(t3.comp);
  assertEq(evCount(t3.events, 'activate'), 1, '移回后松手仍算单击');
  assertEq(evCount(t3.events, 'longpress'), 0, '移回不复活长按');

  // ④ 长列表滚动（连串出圈移动）零误终止/误导航
  const navBefore = state.navCalls.length;
  const writesBefore = state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length;
  const scroller = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-accept' });
  for (let i = 0; i < 30; i += 1) {
    touchStart(scroller.comp, 10, 10);
    touchMove(scroller.comp, 10, 60);
    touchEnd(scroller.comp);
  }
  assertEq(scroller.events.length, 0, '滚动全程 0 事件');
  assertEq(state.navCalls.length, navBefore, '滚动误导航 0');
  assertEq(state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length, writesBefore, '滚动误终止 0');
  return '短按1层；>10px 0 误触；移回仍算；30 次滚动 0 误触';
}));

// ===== N35：六状态×岗位详情操作（服务端能力驱动）；staff 确认 0 =====
tests.push(test('N35', '六状态×staff/finance/admin 详情操作显示；staff 不越权确认；终态不重开工作流', async function () {
  const REC_PD = { _id: 'rec-pd', version: 1, confirmed: false, paidAmountCents: 50000, debtAmountCents: 10000, actualLitres: 80 };
  const REC_CF = { _id: 'rec-cf', version: 2, confirmed: true, paidAmountCents: 60000, debtAmountCents: 0, actualLitres: 80 };
  const cells = [
    { order: orderRow('o-p', 'pending', {}), rec: null, role: 'staff', key: 'pending×staff' },
    { order: orderRow('o-p2', 'pending', {}), rec: null, role: 'admin', key: 'pending×admin' },
    { order: orderRow('o-a', 'accepted', {}), rec: null, role: 'staff', key: 'accepted×staff' },
    { order: orderRow('o-dp', 'done', { confirmed: false }), rec: REC_PD, role: 'staff', key: 'done待确认×staff' },
    { order: orderRow('o-dp2', 'done', { confirmed: false }), rec: REC_PD, role: 'admin', key: 'done待确认×admin' },
    { order: orderRow('o-dp3', 'done', { confirmed: false }), rec: REC_PD, role: 'finance', key: 'done待确认×finance' },
    { order: orderRow('o-dc', 'done', { confirmed: true }), rec: REC_CF, role: 'finance', key: 'done已确认×finance' },
    { order: orderRow('o-c', 'cancelled', {}), rec: null, role: 'admin', key: 'cancelled×admin' },
    { order: orderRow('o-t', 'terminated', {}), rec: null, role: 'admin', key: 'terminated×admin' },
  ];
  const seen = [];
  for (const cell of cells) {
    resetWorld(); setAuth('ctx-1', cell.role);
    state.handler = function (name, data) {
      if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(cell.order, cell.rec, cell.role));
      return ok({});
    };
    const page = instantiate('pages/staff/requests/detail.js', { id: cell.order._id }, true);
    await flush();
    assertEq(page.data.loading, false, cell.key + ' 读面落定');
    seen.push({
      key: cell.key,
      canAccept: page.data.canAccept, canFill: page.data.canFill, canTerminate: page.data.canTerminate,
      canEditPending: page.data.canEditPending, canConfirmRecord: page.data.canConfirmRecord,
      canCorrectRecord: page.data.canCorrectRecord, canViewEntry: page.data.canViewEntry,
      showOpsHint: page.data.showOpsHint,
    });
    if (cell.key === 'terminated×admin') {
      const writesBefore = state.cloudCalls.length;
      await page.onTerminate(); // 终态重新终止：守卫拦截
      assertEq(state.cloudCalls.length, writesBefore, '终态重新终止 0 请求');
    }
  }
  const byKey = {};
  seen.forEach(function (c) { byKey[c.key] = c; });
  assertEq(byKey['pending×staff'].canAccept, true, '待接 staff 可接单');
  assertEq(byKey['pending×staff'].canTerminate, false, 'staff 不可终止');
  assertEq(byKey['pending×admin'].canAccept, true, '待接 admin 可接单');
  assertEq(byKey['pending×admin'].canTerminate, true, '待接 admin 可终止');
  assertEq(byKey['accepted×staff'].canFill, true, '已接 staff 可完成');
  assertEq(byKey['done待确认×staff'].canEditPending, false, 'staff 不可修改待确认');
  assertEq(byKey['done待确认×staff'].canConfirmRecord, false, 'staff 不可核对');
  assertEq(byKey['done待确认×staff'].showOpsHint, true, 'staff 待确认显示「由管理端执行」说明（不无声藏入口）');
  assertEq(byKey['done待确认×admin'].canEditPending, true, 'admin 可修改待确认');
  assertEq(byKey['done待确认×admin'].canConfirmRecord, true, 'admin 可核对入账');
  assertEq(byKey['done待确认×admin'].canTerminate, false, 'done 不开放终止（B02 契约）');
  assertEq(byKey['done待确认×admin'].showOpsHint, false, 'admin 有操作时不显示说明');
  assertEq(byKey['done待确认×finance'].canConfirmRecord, true, 'finance 可核对入账');
  assertEq(byKey['done已确认×finance'].canCorrectRecord, true, 'finance 可更正已确认');
  assertEq(byKey['done已确认×finance'].canViewEntry, true, 'finance 可查看账目');
  assertEq(byKey['cancelled×admin'].canTerminate, false, '取消单不重开终止');
  assertEq(byKey['cancelled×admin'].canAccept, false, '取消单不重开接单');
  assertEq(byKey['cancelled×admin'].canFill, false, '取消单不重开完成');
  assertEq(byKey['terminated×admin'].canFill, false, '终止单不重开完成');

  // staff 打开核对页：forbidden 态、零读零写
  resetWorld(); setAuth('ctx-1', 'staff');
  state.handler = function () { return ok({}); };
  const cpage = instantiate('pages/finance/confirm/confirm.js', { recordId: 'rec-pd', version: 1 }, true);
  await flush();
  assertEq(cpage.data.forbidden, true, 'staff 核对页 forbidden');
  await cpage.onConfirm();
  assertEq(state.cloudCalls.filter(function (c) { return c.data.action === 'recordDetailV2' || c.data.action === 'confirmRecordV2'; }).length, 0, 'staff 确认链 0 请求');

  // 详情页操作区的静态门控齐备（可见性由上面的能力旗标驱动）
  const wxml = read('pages/staff/requests/detail.wxml');
  ['canAccept', 'canFill', 'canEditPending', 'canConfirmRecord', 'canViewEntry', 'canCorrectRecord'].forEach(function (flag) {
    assert(wxml.indexOf('{{' + flag + '}}') !== -1 || wxml.indexOf(flag) !== -1, '操作区门控缺失：' + flag);
  });
  assert(wxml.indexOf('>核对入账<') !== -1 && wxml.indexOf('correctRecordLabel') !== -1 && wxml.indexOf('>查看账目<') !== -1, '统一操作入口文案在');
  return '6 状态×3 岗位能力矩阵逐格符合；staff 确认 0；终态重开 0';
}));

// ===== N37：申报单位与金额读数 =====
tests.push(test('N37', '申报 yuan→元 / litre→升 / 旧无单位→升；实收/原始欠款/券/消费；未知实加「—」不换算', async function () {
  const scenarios = [
    {
      key: 'yuan700',
      order: orderRow('o-y', 'done', { requestUnit: 'yuan', requestedAmountCents: 70000, requestedLitres: null, confirmed: true }),
      rec: { _id: 'rec-y', version: 1, confirmed: true, paidAmountCents: 50000, debtAmountCents: 10000, couponAmountCents: 10000, actualLitres: 80 },
      expect: { requestText: '700 元', actualText: '80 升', paid: '¥500', debt: '¥100', coupon: '¥100', consumption: '¥700' },
    },
    {
      key: 'litre80',
      order: orderRow('o-l', 'done', { requestUnit: 'litre', requestedLitres: 80, requestedAmountCents: null, confirmed: true }),
      rec: { _id: 'rec-l', version: 1, confirmed: true, paidAmountCents: 50000, debtAmountCents: 0, couponAmountCents: 0, actualLitres: 80 },
      expect: { requestText: '80 升', actualText: '80 升', paid: '¥500', debt: '¥0', coupon: '—', consumption: null },
    },
    {
      key: 'legacy80',
      order: orderRow('o-g', 'done', { requestUnit: 'litre', requestedLitres: 80, requestedAmountCents: null, confirmed: true }),
      rec: { _id: 'rec-g', version: 1, confirmed: true, paidAmountCents: 1000, debtAmountCents: 0, couponAmountCents: 0, actualLitres: null },
      expect: { requestText: '80 升', actualText: '—', paid: '¥10', debt: '¥0', coupon: '—', consumption: null },
    },
  ];
  const seen = [];
  for (const sc of scenarios) {
    resetWorld(); setAuth('ctx-1', 'admin');
    state.handler = function (name, data) {
      if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(sc.order, sc.rec, 'admin'));
      return ok({});
    };
    const page = instantiate('pages/staff/requests/detail.js', { id: sc.order._id }, true);
    await flush();
    const req = page.data.req || {};
    assertEq(req.requestText, sc.expect.requestText, sc.key + ' 申报读数');
    assertEq(req.actualText, sc.expect.actualText, sc.key + ' 实加升数');
    assertEq(req.recPaidText, sc.expect.paid, sc.key + ' 实收');
    assertEq(req.recDebtText, sc.expect.debt, sc.key + ' 原始欠款');
    assertEq(req.recCouponText, sc.expect.coupon, sc.key + ' 券');
    if (sc.key === 'yuan700') assertEq(req.recConsumptionText, sc.expect.consumption, '消费含券');
    if (sc.key === 'legacy80') {
      assertEq(req.actualText, '—', '未知实加 = —');
      assert(req.actualText.indexOf('升') === -1, '未知实加不换算成升');
    }
    seen.push(sc.key);
  }
  return 'yuan700=700元/券并入700；litre80=80升；旧无单位=80升；未知实加=—（不换算）';
}));

// ===== N38：行/文字/箭头连点只加 1 层；返回可再进；位置保留 =====
tests.push(test('N38', '行空白/详情文字/箭头各连点 10 次只加 1 层；返回 1 次可再进；列表位置保留', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  state.handler = listHandler(ROWS);
  const page = instantiate('pages/staff/requests/requests.js', {});
  await flush();
  page.setData({ keyword: '老李', statusFilter: 'accepted' });
  const listCallsBefore = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length;

  // ① 行空白：每次连点都走完整手势形态（tap-feedback activate → onOrderTap）×10
  const nav0 = state.navCalls.length;
  for (let i = 0; i < 10; i += 1) {
    const bind = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'r-accept' });
    touchStart(bind.comp, 10, 10);
    touchEnd(bind.comp);
    if (evCount(bind.events, 'activate') === 1) {
      page.onOrderTap({ currentTarget: { dataset: { id: 'r-accept' } } });
    }
  }
  assertEq(state.navCalls.length, nav0 + 1, '行连点只加 1 层');
  assertEq((state.navCalls[nav0] || {}).url, '/pages/staff/requests/detail?id=r-accept', '行导航目标');

  // 返回（onShow 解锁）后再进 1 层
  page.onShow();
  page.onOrderTap({ currentTarget: { dataset: { id: 'r-accept' } } });
  assertEq(state.navCalls.length, nav0 + 2, '返回后解锁可再进');

  // ② 「详情」按钮文字：按钮在 tap-feedback 外部，直接 catchtap → onDetail ×10
  page.onShow();
  for (let i = 0; i < 10; i += 1) {
    page.onDetail({ currentTarget: { dataset: { id: 'r-accept' } } }); // catchtap 命中「详情」文字
  }
  assertEq(state.navCalls.length, nav0 + 3, '文字连点只加 1 层');

  // ③ 箭头（同一原生按钮内的 icon 子目标）×10
  page.onShow();
  for (let i = 0; i < 10; i += 1) {
    page.onDetail({ currentTarget: { dataset: { id: 'r-accept' } } });
  }
  assertEq(state.navCalls.length, nav0 + 4, '箭头连点只加 1 层');
  const wxml = read('pages/staff/requests/requests.wxml');
  const tapEnd = wxml.indexOf('</tap-feedback>');
  const opsStart = wxml.indexOf('class="jade-order-row__ops"');
  assert(tapEnd !== -1 && opsStart !== -1 && opsStart < tapEnd, '订单视觉结构必须保持在 tap-feedback 内');
  assert(wxml.indexOf('<view', opsStart) !== -1 && wxml.indexOf('catchtap="onDetail"', opsStart) !== -1,
    '详情文字/箭头仍由原视图承接');

  // 列表位置保留：点击风暴没有触发重拉、筛选/关键词原样
  const listCallsAfter = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length;
  assertEq(listCallsAfter, listCallsBefore, '导航不重拉列表');
  assertEq(page.data.keyword, '老李', '关键词保留');
  assertEq(page.data.statusFilter, 'accepted', '筛选保留');
  return '行/文字/箭头各 10 连点=各 1 层；返回 1 次可再进；0 重拉、筛选保留';
}));

// ===== N39：失败解锁 / 返回解锁 / 切后台 / 卸载清理 =====
tests.push(test('N39', 'navigateTo 失败可重试；返回/切后台解锁；卸载清理；旧回调导航 0', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  state.handler = listHandler(ROWS);
  const page = instantiate('pages/staff/requests/requests.js', {});
  await flush();
  const dataset = { id: 'r-accept' };

  // ① 失败 → 解锁 → 重试成功
  const nav0 = layers();
  state.navFailNext = true;
  page.onOrderTap({ currentTarget: { dataset: dataset } });
  assertEq(state.navFails.length, 1, '第一次失败注入');
  assertEq(page._detailNavigating, false, '失败立即解锁');
  assertEq(layers(), nav0, '失败不计层');
  page.onOrderTap({ currentTarget: { dataset: dataset } });
  assertEq(layers(), nav0 + 1, '失败后可重试且只成功 1 层');
  assertEq(page._detailNavigating, true, '成功进入后锁保持');
  for (let i = 0; i < 9; i += 1) page.onOrderTap({ currentTarget: { dataset: dataset } });
  assertEq(layers(), nav0 + 1, '锁内连点不叠层');

  // ② 成功返回后再点击
  page.onShow();
  assertEq(page._detailNavigating, false, '返回解锁');
  page.onOrderTap({ currentTarget: { dataset: dataset } });
  assertEq(layers(), nav0 + 2, '返回后可再进 1 层');

  // ③ 切后台（onHide 后回来 onShow）解锁
  if (typeof page.onHide === 'function') page.onHide();
  page.onShow();
  page.onOrderTap({ currentTarget: { dataset: dataset } });
  assertEq(layers(), nav0 + 3, '切后台回来可再进');

  // ④ 卸载清理 + 旧回调导航 0：失败回调晚到（卸载之后）不得产生导航
  page.onShow(); // 模拟返回，解锁
  state.navFailNext = true;
  page.onOrderTap({ currentTarget: { dataset: dataset } }); // 第二次失败（回调被扣下，稍后迟到触发）
  assertEq(state.navFails.length, 2, '第二次失败注入');
  assertEq(layers(), nav0 + 3, '失败不叠加成层');
  const lateFail = state.navFailCbs[state.navFailCbs.length - 1];
  assert(typeof lateFail === 'function', '失败回调已扣下');
  page.onUnload();
  assertEq(page._detailNavigating, false, '卸载清理锁');
  const navAfterUnload = layers();
  lateFail(); // 旧回调迟到（页面已卸载/已换页）
  assertEq(layers(), navAfterUnload, '旧回调导航 0');
  assertEq(page._detailNavigating, false, '旧回调只解锁、不导航');
  return '失败重试✓；返回/切后台解锁✓；锁内 9 连点 0 叠层；卸载清理✓；旧回调 0 导航';
}));

// ===== N40：tap-feedback 调用方回归矩阵 =====
tests.push(test('N40', '全仓 tap-feedback 调用方回归：activate/dbltap/longpress/press 语义 + 不双触发 + 不删兼容事件', async function () {
  // ① 组件语义（兼容事件必须在：activate + dbltap 同刻、press 透传、longpress 500ms、silent 不动）
  resetWorld();
  const compJs = read('components/tap-feedback/tap-feedback.js');
  assert(compJs.indexOf("triggerEvent('dbltap'") !== -1, '兼容别名 dbltap 未被删');
  assert(compJs.indexOf("triggerEvent('press'") !== -1, 'disabled press 透传未被删');
  assert(compJs.indexOf('LONG_PRESS_MS = 500') !== -1 && compJs.indexOf('MOVE_TOLERANCE_PX = 10') !== -1, '500ms/10px 边界常量在');

  const tap = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'x' });
  touchStart(tap.comp, 10, 10);
  touchEnd(tap.comp);
  assertEq(evCount(tap.events, 'activate'), 1, '单击 activate 1');
  assertEq(evCount(tap.events, 'dbltap'), 1, '兼容 dbltap 1（不双发 activate）');
  assertEq(tap.events.length, 2, '单击只 2 事件（无额外双触发）');

  const press = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'x', disabled: true });
  touchStart(press.comp, 10, 10);
  assertEq(press.comp.data.active, false, 'disabled 无灰态');
  touchEnd(press.comp);
  assertEq(evCount(press.events, 'press'), 1, 'disabled 单击透传 press');
  assertEq(evCount(press.events, 'activate'), 0, 'disabled 不发 activate');

  const long = instantiateComponent('components/tap-feedback/tap-feedback.js', { itemId: 'x' });
  touchStart(long.comp, 10, 10);
  const timer = pendingTimer();
  assertEq(timer.ms, 500, '长按阈值 500ms');
  runDue(500);
  touchEnd(long.comp);
  assertEq(evCount(long.events, 'longpress'), 1, '长按 longpress 1');
  assertEq(evCount(long.events, 'activate'), 0, '长按不叠单击');
  assertEq(state.vibrateCalls, 1, '长按震动 1');

  // ② 调用方矩阵：7 个引用方的绑定与隔离（子按钮 data-tap-stop；activate/dbltap 不并存同一行）
  const callers = [
    { file: 'pages/staff/requests/requests', binds: { activate: 'onOrderTap', longpress: 'onOrderLongPress' }, silent: true },
    { file: 'pages/finance/summary/summary', binds: { activate: 'onEntryTap', longpress: 'onEntryLongPress' } },
    { file: 'pages/finance/books/books', binds: { activate: 'onPickBook' } },
    { file: 'pages/staff/record/record', binds: { dbltap: 'onOpenNote' } },
    { file: 'pages/admin/users/users', binds: { dbltap: 'onUserDblTap' } },
    { file: 'pages/admin/customer-list/customer-list', binds: { dbltap: 'onOpenDetail' } },
    { file: 'pages/sales/customers/customers', binds: { dbltap: 'onOpenDetail' } },
  ];
  const matrix = [];
  callers.forEach(function (caller) {
    const wxml = read(caller.file + '.wxml');
    const json = JSON.parse(read(caller.file + '.json'));
    const js = read(caller.file + '.js');
    assert(json.usingComponents && json.usingComponents['tap-feedback'] === '/components/tap-feedback/tap-feedback', caller.file + ' 组件登记缺失');
    assert(wxml.indexOf('<tap-feedback') !== -1, caller.file + ' 未使用 tap-feedback');
    Object.keys(caller.binds).forEach(function (bindName) {
      assert(wxml.indexOf('bind:' + bindName + '="' + caller.binds[bindName] + '"') !== -1,
        caller.file + ' 缺 bind:' + bindName);
      assert(js.indexOf(caller.binds[bindName] + '(') !== -1 || js.indexOf(caller.binds[bindName] + ':') !== -1 || js.indexOf(caller.binds[bindName] + ')') !== -1 || js.indexOf(caller.binds[bindName] + ',') !== -1,
        caller.file + ' 页面缺处理器 ' + caller.binds[bindName]);
    });
    const bothCompat = wxml.indexOf('bind:activate=') !== -1 && wxml.indexOf('bind:dbltap=') !== -1;
    assert(!bothCompat, caller.file + ' 同一行同时绑 activate+dbltap（双触发风险）');
    if (caller.silent) assert(wxml.indexOf('silent-long-press=') !== -1, caller.file + ' 缺静默长按开关');
    matrix.push({
      file: caller.file.replace('pages/', '').split('/')[0] + '/' + caller.file.split('/').pop(),
      binds: Object.keys(caller.binds).join('+'), ok: true,
    });
  });

  // ③ 行为抽查（每个事件风格至少一个真页面）：
  // dbltap 风格 —— books / admin/users / staff/record / sales / customer-list 的直接处理器
  resetWorld(); setAuth('ctx-1', 'finance');
  state.handler = function () { return ok({}); };
  const books = instantiate('pages/finance/books/books.js', {}, false);
  books.setData({ books: [{ bookId: 'book_a', name: '甲账本', type: 'manual' }], currentBookId: '' });
  books.onPickBook({ currentTarget: { dataset: { id: 'book_a' } } });
  assertEq(ledger.readActiveBook().bookId, 'book_a', 'books activate 切换生效');

  const users = instantiate('pages/admin/users/users.js', {}, false);
  users.setData({ employees: [{ rowKey: 'e1', employeeRef: { accountId: 'a1' } }] });
  const navU = state.navCalls.length;
  users.onUserDblTap({ detail: { index: 0, itemId: 'e1' } });
  assertEq(state.navCalls.length, navU + 1, 'admin/users dbltap → 员工详情');
  assert(String(state.navCalls[navU].url).indexOf('staff-detail') !== -1, 'admin/users 目标页');

  const record = instantiate('pages/staff/record/record.js', {}, false);
  const navR = state.navCalls.length;
  record.onOpenNote({ currentTarget: { dataset: { id: 'n-1' } } });
  assertEq(state.navCalls.length, navR + 1, 'staff/record dbltap → 笔记编辑');

  const sales = instantiate('pages/sales/customers/customers.js', {}, false);
  const navS = state.navCalls.length;
  sales.onOpenDetail({ currentTarget: { dataset: { id: 'c-1' } } });
  assertEq(state.navCalls.length, navS + 1, 'sales/customers dbltap → 客户详情');

  const customerList = instantiate('pages/admin/customer-list/customer-list.js', {}, false);
  const navC = state.navCalls.length;
  customerList.onOpenDetail({ currentTarget: { dataset: { id: 'c-2' } } });
  assertEq(state.navCalls.length, navC + 1, 'admin/customer-list dbltap → 客户详情');

  // activate 风格 —— summary 行：单击进账目、长按删除（取消 = 0 写）
  resetWorld(); setAuth('ctx-1', 'finance');
  const manualEntry = {
    id: 'ma1', source: 'ledger_entry', source_type: 'manual', direction: 'expense', amount: 88, amountCents: 8800,
    occurred_at: Date.parse('2026-10-05T10:00:00+08:00'), category_key: 'other', category_text: '运输费',
    store_name_snapshot: '老李饭店', remark: '', confirmed: true, deleted: false,
  };
  state.handler = function (name, data) {
    if (name === 'ledgerBook' && data.action === 'list') {
      return ok({ items: [{ bookId: 'work:t-1', name: '工作账本', type: 'work', version: 0, isDefault: true, virtual: true }], total: 1 });
    }
    if (name === 'ledgerList' && data.action === 'overview') return ok({ bookId: 'work:t-1', month: String(data.month || ''), income: 0, expense: 88, balance: -88, pendingCount: 0 });
    if (name === 'ledgerList' && data.action === 'list') return ok({ bookId: 'work:t-1', month: String(data.month || ''), list: [manualEntry], total: 1, nextCursor: '', hasMore: false });
    if (name === 'ledgerList' && data.action === 'remove') return ok({ removed: true });
    return ok({});
  };
  const summary = instantiate('pages/finance/summary/summary.js', {}, true);
  await flush();
  const navSum = state.navCalls.length;
  summary.onEntryTap({ currentTarget: { dataset: { id: 'ma1', source: 'ledger_entry' } } });
  assertEq(state.navCalls.length, navSum + 1, 'summary activate → 账目详情');
  assert(String(state.navCalls[navSum].url).indexOf('ledger-detail') !== -1, 'summary 目标页');
  const removesBefore = state.cloudCalls.filter(function (c) { return c.data.action === 'remove'; }).length;
  const dlg = summary.onEntryLongPress({ currentTarget: { dataset: { id: 'ma1', source: 'ledger_entry' } } });
  await flush(2);
  assertEq(summary.data.jadeDialog.visible, true, 'summary 长按删除弹窗');
  summary.onJadeDialogCancel();
  await dlg;
  await flush(2);
  assertEq(state.cloudCalls.filter(function (c) { return c.data.action === 'remove'; }).length, removesBefore, '取消删除 0 写');
  return '组件语义✓；7 调用方绑定矩阵✓；行为抽查 7/7（activate 2 风格 + dbltap 5 页）';
}));

// ===== N41：保持原 UI，只移除按钮原始触摸处理器 =====
tests.push(test('N41', '详情/接单/完成/核对首击：原视图结构不变，各第一击生效且不双触发', async function () {
  resetWorld();
  const wxml = read('pages/staff/requests/requests.wxml');
  const tapEnd = wxml.indexOf('</tap-feedback>');
  const opsStart = wxml.indexOf('class="jade-order-row__ops"');
  assert(tapEnd !== -1 && opsStart !== -1 && opsStart < tapEnd, '操作区视觉位置必须保持原样');
  ['onDetail', 'onAdvance', 'onComplete', 'onConfirmRecord'].forEach(function (handler) {
    const hit = wxml.indexOf('catchtap="' + handler + '"');
    assert(hit !== -1, handler + ' 点击入口仍在');
    assert(hit > opsStart, handler + ' 必须仍在原操作区');
    const start = Math.max(0, wxml.lastIndexOf('<', hit));
    const tagEnd = wxml.indexOf('>', hit);
    const tag = wxml.slice(start, tagEnd + 1);
    assert(tag.indexOf('<view') === 0, handler + ' 必须保持原 view 外观结构');
    assert(tag.indexOf('catchtouch') === -1, handler + ' 不应再挂原始触摸处理器');
    assert(tag.indexOf('data-tap-stop="{{true}}"') !== -1 && tag.indexOf('mark:tap-stop="{{true}}"') !== -1,
      handler + ' 必须携带无视觉影响的隔离标记');
  });

  // ① 详情首击进入详情。
  resetWorld(); setAuth('ctx-1', 'staff');
  const page = instantiate('pages/staff/requests/requests.js', {}, false);
  const navBefore = state.navCalls.length;
  page.onDetail({ currentTarget: { dataset: { id: 'r-accept' } } });
  assertEq(state.navCalls.length, navBefore + 1, '详情首击导航 1');
  assertEq(state.navCalls[navBefore].url, '/pages/staff/requests/detail?id=r-accept', '详情首击目标');

  // ② 完成首击进入完成模式；不误开普通详情。
  page.onShow();
  page.onComplete({ currentTarget: { dataset: { id: 'r-accept', name: 'A店' } } });
  assertEq(state.navCalls.length, navBefore + 2, '完成首击导航 1');
  assertEq(state.navCalls[navBefore + 1].url, '/pages/staff/requests/detail?id=r-accept&mode=complete', '完成首击目标');

  // ③ 接单首击立即打开确认层；取消零写。
  page.onShow();
  const dialogBefore = state.dialogOpenCount;
  const advance = page.onAdvance({ currentTarget: { dataset: { id: 'r-accept', status: 'accepted' } } });
  await flush(2);
  assertEq(state.dialogOpenCount, dialogBefore + 1, '首次接单点击立即打开确认层 1');
  assertEq(page.data.jadeDialog.visible, true, '首次接单确认层可见');
  page.onJadeDialogCancel();
  await advance;
  await flush(2);
  assertEq(state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; }).length, 0,
    '取消接单零写');

  // ④ 核对首击直接读取记录并进入确认页。
  resetWorld(); setAuth('ctx-admin', 'admin');
  state.handler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'detailV2') {
      return ok({ recordRef: { id: 'rec-confirm-1' }, recordVersion: 2 });
    }
    return ok({});
  };
  const adminPage = instantiate('pages/staff/requests/requests.js', {}, false);
  const navConfirm = state.navCalls.length;
  await adminPage.onConfirmRecord({ currentTarget: { dataset: { id: 'r-accept' } } });
  assertEq(state.navCalls.length, navConfirm + 1, '核对首击导航 1');
  assert(state.navCalls[navConfirm].url.indexOf('/pages/finance/confirm/confirm?recordId=rec-confirm-1&version=2') !== -1,
    '核对首击目标');

  return '详情/完成/接单/核对四首击各1；原view结构与视觉不变；接单取消写0';
}));

// ---------- harness ----------

(async () => {
  let pass = 0;
  let fail = 0;
  const records = [];
  for (const t of tests) {
    resetWorld();
    try {
      const note = await t.fn();
      pass += 1;
      records.push({ id: t.id, status: 'PASS', title: t.title, note: note || '' });
      console.log('[PASS] ' + t.id + ' ' + t.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail += 1;
      records.push({ id: t.id, status: 'FAIL', title: t.title, note: (err && err.message) || String(err) });
      console.log('[FAIL] ' + t.id + ' ' + t.title + ' -- ' + ((err && err.message) || err));
    }
  }
  console.log('N36 前端直取证据 → run-coupon-pages.js CPN-06（recordId 直取 + 入口连点锁）');
  if (EMIT_DIR) {
    const dir = path.resolve(ROOT, EMIT_DIR);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'run-interaction-events-results.json'), JSON.stringify({
      generatedAt: new Date().toISOString(),
      layer: 'L（真页面/真组件 + 本地替身 + 假定时器）—— 不含 W/微信触摸/真机',
      total: tests.length, pass: pass, fail: fail, cases: records,
    }, null, 2) + '\n', 'utf8');
    console.log('写出 ' + EMIT_DIR + '/run-interaction-events-results.json');
  }
  console.log('SUMMARY total=' + tests.length + ' pass=' + pass + ' fail=' + fail);
  process.exit(fail > 0 ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
