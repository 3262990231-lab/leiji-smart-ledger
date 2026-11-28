/**
 * JADE-V2-A04 · 申报券、完成核对与用户端整合 —— 离线断言（L 层）。
 *
 * USAGE: node tools/local-test/jade-v2/run-coupon-pages.js
 *
 * 逐条对齐本包 caseId：VIS-10/16、MNY-01/03、CPN-01…09、SEC-06、UNT-01…03；另含 F-ENV-04。
 * 真实页面模块 + 本地 mock 云与 wx；证据层为 L（静态/本地 mock），不顶替 W/CLOUD/R/D；
 * 服务端行为以 mock 响应驱动，服务端数值证据在 B06/B07 各自 runner（test-results.json 引用）。
 * VIS-10/16 的微信与真机运行归 X。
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
  modalConfirm: false,
  cloudCalls: [],
  cloudHandler: null,
  pickFiles: [],
  uploadSeq: 0,
  app: {
    globalData: {
      openid: '', role: '', profile: null, agentCode: '', attribution: null,
      sessionViewState: {}, cacheDirty: {}, sessionDrafts: {}, auth: null,
    },
  },
  pages: [],
};

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showLoading() {}, hideLoading() {},
  showToast(options) { state.toasts.push(options && options.title); },
  showModal(options) {
    state.modalCount += 1;
    return Promise.resolve({ confirm: !!state.modalConfirm, cancel: !state.modalConfirm });
  },
  chooseMedia(options) {
    state.chooseMediaCount = (state.chooseMediaCount || 0) + 1;
    return Promise.resolve({ tempFiles: state.pickFiles.slice() });
  },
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
    uploadFile(options) {
      state.uploadSeq += 1;
      return Promise.resolve({ fileID: 'cloud://mock-paper-' + state.uploadSeq });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return []; };

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

const session = require(path.join(ROOT, 'utils', 'session-state.js'));
const FIXTURE_CONTEXT_TOKEN = 'ctx_' + 'A'.repeat(39);

function loadPage(rel) {
  let def = null;
  global.Page = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!def) throw new Error('Page() not called by ' + rel);
  return def;
}

/** 小程序同款 setData：支持 'a.b.c' 路径键（页面大量使用，mock 必须等价）。 */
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
  const inst = { data: JSON.parse(JSON.stringify(def.data || {})), _events: [] };
  inst.setData = function (patch) { applyPatch(inst.data, patch || {}); };
  inst.triggerEvent = function () {};
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  state.pages.push(inst);
  if (typeof def.onLoad === 'function') inst._onLoadPromise = Promise.resolve(def.onLoad.call(inst, query || {}));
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
  "load": [
    ""
  ],
  "VIS-10": [
    "",
    "oilRequest:stats,oilRequest:list,oilRequest:stats"
  ],
  "VIS-16": [
    "",
    "oilRecord:list,coupon:listMine,coupon:listMine,coupon:listMine"
  ],
  "MNY-01": [
    "",
    "oilRequest:detailV2,oilRecord:completeV2"
  ],
  "MNY-03": [
    "",
    "oilRequest:detailV2,oilRecord:completeV2"
  ],
  "CPN-01": [
    "",
    "userList:customersV2,userList:createCustomerSelection,coupon:issue"
  ],
  "CPN-02": [
    "",
    "coupon:listMine,coupon:listMine,coupon:listMine"
  ],
  "CPN-03": [
    "",
    "tenantSettings:get,oilRecord:list,oilRequest:listMine,oilRequest:listMine,oilRequest:createV2,oilRequest:createV2"
  ],
  "CPN-04": [
    "",
    "oilRequest:list,oilRequest:updateStatus,oilRequest:list,oilRequest:list"
  ],
  "CPN-05": [
    "",
    "oilRequest:detailV2,oilRecord:completeV2"
  ],
  "CPN-06": [
    "",
    "userList:recordDetailV2,userList:confirmRecordV2",
    "userList:recordDetailV2",
    "oilRequest:stats,oilRequest:list,oilRequest:stats,oilRequest:detailV2,oilRequest:list,oilRequest:detailV2,oilRequest:stats"
  ],
  "CPN-07": [
    "",
    "oilRequest:detailV2,oilRecord:completeV2",
    "userList:recordDetailV2"
  ],
  "CPN-08": [
    "",
    "coupon:listMine,coupon:listMine",
    "oilRequest:listMine,oilRequest:listMine"
  ],
  "CPN-09": [
    "",
    "coupon:issueStatus,coupon:issue",
    "userList:customersV2,userList:customersV2"
  ],
  "SEC-06": [
    "",
    "oilRequest:list"
  ],
  "UNT-01": [
    "",
    "tenantSettings:get,oilRecord:list,oilRequest:listMine,oilRequest:listMine,oilRequest:createV2"
  ],
  "UNT-02": [
    "",
    "oilRequest:listMine,oilRequest:listMine"
  ],
  "UNT-03": [
    "",
    "tenantSettings:get,oilRecord:list,oilRequest:listMine,oilRequest:listMine,oilRequest:createV2"
  ],
  "F-ENV-04": [
    "",
    "tenantSettings:get,oilRecord:list,oilRequest:listMine,oilRequest:listMine,oilRequest:createV2",
    "userList:customersV2,coupon:issue",
    "oilRequest:detailV2,oilRecord:completeV2",
    "userList:recordDetailV2,userList:confirmRecordV2"
  ],
  "F-JH15-01": [
    "",
    "oilRequest:listMine,oilRequest:listMine"
  ],
  "F-JH15-02": [
    ""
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
  const token = /^[A-Za-z0-9_-]{43}$/.test(String(contextToken || '')) ? String(contextToken) : FIXTURE_CONTEXT_TOKEN;
  session.applyContext({
    sessionToken: 's-1', contextToken: token, contextVersion: 1,
    accountId: 'ref-1', accountRef: 'ref-1', identity: role === 'admin' ? 'owner' : 'user',
    identities: ['user'], nextIdentity: selectedRole === 'admin' ? 'owner' : 'user', role: selectedRole, routeState: 'ready',
    tenant: { tenantId: 't-1', memberId: selectedRole === 'admin' ? null : 'fixture-member' }, bindingVersion: 1,
    sessionExpiresAt: fixtureNow + 3600000, expiresAt: fixtureNow + 3600000, contextExpiresAt: fixtureNow + 300000,
  });
  session.updateSession({
    openid: 'ref-1', role: role || 'user',
    profile: { tenant_id: 't-1', is_active: true, deleted: false, nick_name: '老李' },
    attribution: { tenantId: 't-1', tenantName: '莆田' },
  });
}

function resetWorld() {
  (state.pages || []).forEach(function (page) {
    if (page && !page._unloaded && typeof page.onUnload === 'function') page.onUnload();
  });
  state.pages = [];
  clockTrace('before-resetWorld');
  state.navCalls = [];
  state.toasts = [];
  state.modalCount = 0;
  state.modalConfirm = false;
  state.cloudCalls = [];
  state.pickFiles = [];
  state.app.globalData.sessionDrafts = {};
  state.app.globalData.auth = null;
  session.beginRuntime(state.app);
  session.updateSession({ openid: '', role: '', profile: null, attribution: null });
}

function callsOf(action) {
  return state.cloudCalls.filter(function (c) { return c.data && c.data.action === action; });
}

function lastUrl() { return state.navCalls.length ? state.navCalls[state.navCalls.length - 1].url : ''; }

const REQ_ID_RE = /^[A-Za-z0-9_-]{16,128}$/;

/** 订单读面行（含 R-JV2-A04-01 投影字段），供 orders/progress/detail 消费。 */
function rowOf(id, status, extra, opts) {
  const e = extra || {};
  const o = opts || {};
  const row = {
    _id: id, contact_name: '客户' + id, amount: e.amount === undefined ? null : e.amount,
    status: status, confirmed: e.confirmed === undefined ? true : e.confirmed,
    created_at: '2026-10-11T00:00:00+08:00', updated_at: '2026-10-11T00:00:00+08:00',
    requestUnit: e.requestUnit === undefined ? 'yuan' : e.requestUnit,
    requestedAmountCents: e.requestedAmountCents === undefined ? 70000 : e.requestedAmountCents,
    requestedLitres: e.requestedLitres === undefined ? null : e.requestedLitres,
    couponId: e.couponId === undefined ? (e.couponState ? 'c-1' : null) : e.couponId,
    couponState: e.couponState === undefined ? null : e.couponState,
    version: e.version === undefined ? 2 : e.version,
    handler_name: '', status_logs: [], shop_address: '店',
    alertDebt: o.alert === true, paid_amount: o.paid === undefined ? null : o.paid,
    debt_amount: o.debt === undefined ? null : o.debt, owner_debt: o.ownerDebt || 0,
  };
  return row;
}

/**
 * A02-I07：`oilRequest.detailV2` 响应（orderId 直取）——在 rowOf 读面上补
 * recordRef/recordVersion/金额分与按状态能力；能力口径同 B02（operator=staff/finance/admin；
 * manager=admin/finance，done 不开放终止）。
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
      canCreateAmendment: manager && !!rec && confirmed === true,
      canConfirm: manager && !!rec && !confirmed,
      canConfirmAmendment: false,
      canWithdrawAmendment: false,
      editViaMain: false,
      reason: manager ? null : 'FORBIDDEN',
    },
  });
}

const tests = [];

// ---------- VIS-10 ----------
tests.push(test('VIS-10', '订单行：六状态×券/欠款矩阵——状态文字可读、券标签独立、欠款只警示', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const rows = [
    rowOf('r1', 'pending', { couponState: 'reserved' }, { debt: 100, alert: true }),
    rowOf('r2', 'accepted', { couponState: 'reserved' }),
    rowOf('r3', 'done', { couponState: 'reserved', confirmed: false }, { debt: 50 }),
    rowOf('r4', 'done', { couponState: 'redeemed', confirmed: true }),
    rowOf('r5', 'cancelled', { couponState: 'reserved' }),
    rowOf('r6', 'terminated', { couponState: null }),
  ];
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'list') return ok({ list: rows, hasMore: false, scope: 'all' });
    if (name === 'oilRequest' && data.action === 'stats') return ok({ pending: 1, accepted: 1, booked: 0, pendingConfirm: 1 });
    if (name === 'userList' && data.action === 'pendingRecords') {
      return legacyOk({ list: [{ _id: 'rec-r3', request_id: 'r3', version: 2 }] });
    }
    return ok({});
  };
  const page = instantiate('pages/staff/requests/requests.js', {});
  await tick(); await tick();
  assertEq(page.data.list.length, 6, '六行');
  const byId = {};
  page.data.list.forEach(function (item) { byId[item._id] = item; });
  assert(byId.r1.statusText && byId.r1.couponTag === '券已预留', 'r1 状态文字+券标签并存');
  assertEq(byId.r2.couponTag, '券已预留', 'r2');
  assertEq(byId.r3.couponTag, '券待核销', 'r3 待确认');
  assertEq(byId.r4.couponTag, '券已核销', 'r4');
  assertEq(byId.r5.couponTag, '', 'r5 取消不猜券去向');
  assertEq(byId.r6.couponTag, '', 'r6');
  assert(byId.r1.barStyle && byId.r1.statusTextStyle, '欠款警示只走边条、状态样式独立');
  assert(byId.r3.showDebtLine === true && !!byId.r3.statusTextStyle, '待确认行欠款警示与状态并存');
  assert(byId.r1.rowStyle && byId.r3.rowStyle, '状态底与券标签解耦（行底色照常）');
  // A02-I05：列表页不再整拉 pendingRecords 做"请求→记录"映射（核对入口改按 orderId 直取）。
  assertEq(callsOf('pendingRecords').length, 0, '列表不再整拉待确认记录');
  return '六行：状态文字全在；券标签 reserved/待核销/已核销；终态不猜';
}));

// ---------- VIS-16 ----------
tests.push(test('VIS-16', '我的：券入口在历史记录下；0/1/多张分态；用户页无管理工具/内部编号', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  const wxml = read('pages/user/home/home.wxml');
  const historyIdx = wxml.indexOf('历史记录');
  const couponIdx = wxml.indexOf('data-part="home-coupons"');
  const attrIdx = wxml.indexOf('data-part="home-attribution"');
  assert(historyIdx !== -1 && couponIdx !== -1 && historyIdx < couponIdx && couponIdx < attrIdx, '券入口位于历史记录之后、资料之前');
  assert(wxml.indexOf('管理工具') === -1 && read('pages/user/request/request.wxml').indexOf('internalCode') === -1
    && read('pages/user/coupons/coupons.wxml').indexOf('internalCode') === -1, '用户页无管理工具/内部编号');
  const setTotal = function (total) {
    state.cloudHandler = function (name, data) {
      if (name === 'coupon' && data.action === 'listMine') return ok({ items: [], total: total, nextCursor: null, serverNow: 'x' });
      if (name === 'oilRecord' && data.action === 'list') return legacyOk({ list: [], totalDebt: 0 });
      return ok({});
    };
  };
  setTotal(0);
  const home = instantiate('pages/user/home/home.js', {});
  await home._onLoadPromise;
  await home.loadCoupons();
  assertEq(home.data.couponText, '无', '0 张写无');
  setTotal(1); await home.loadCoupons(); assertEq(home.data.couponText, '可用 1 张', '1 张');
  setTotal(3); await home.loadCoupons(); assertEq(home.data.couponText, '可用 3 张', '多张');
  const homeCouponCalls = callsOf('listMine');
  assertEq(homeCouponCalls.length, 3, '首页每次读取均带券请求');
  homeCouponCalls.forEach(function (call) {
    assertEq(call.data.schemaVersion, 2, '首页券请求 V2 信封');
    assertEq(call.data.contextToken, FIXTURE_CONTEXT_TOKEN, '首页券请求当前上下文');
  });
  assert(read('pages/user/home/home.js').indexOf("action: 'update'") === -1, '用户页无租户默认写入面');
  return '入口位置=历史后；分态 0/1/3；无管理面';
}));

// ---------- MNY-01 ----------
tests.push(test('MNY-01', '完成并记账：实收50000+欠款10000+电子券10000 → completeV2 请求形状；完成不显示已核销', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const order = rowOf('r-700', 'accepted', { couponState: 'reserved', version: 5 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(order, null, 'admin'));
    if (name === 'oilRecord' && data.action === 'completeV2') {
      return ok({ recordId: 'rec-700', confirmed: false, couponAmountCents: 10000, consumptionCents: 70000 });
    }
    return ok({});
  };
  const page = instantiate('pages/staff/requests/detail.js', { id: 'r-700', mode: 'complete' });
  await tick();
  assertEq(page.data.couponKind, 'electronic', '电子券预留→只读分支');
  page.setData({ fill: { amount: '80', paid: '500', debt: '100', remark: '' }, fillPay: 'cash' });
  await page.onCompleteSheetConfirm();
  const sent = callsOf('completeV2')[0].data;
  assertEq(sent.schemaVersion, 2, 'V2 信封');
  assertEq(sent.expectedVersion, 5, 'expectedVersion=读面 version');
  assertEq(sent.paidAmountCents, 50000, '实收 500 元→分');
  assertEq(sent.debtAmountCents, 10000, '欠款 100 元→分');
  assertEq(sent.actualLitres, 80, '实升');
  assertEq(sent.couponType, 'electronic', '电子券');
  assert(sent.paperEvidence === undefined, '电子券不带纸券证据');
  assert(REQ_ID_RE.test(String(sent.clientRequestId)), 'clientRequestId 形状');
  const toast = String(page.data.jadeToastText || '');
  assert(toast.indexOf('待管理端确认') !== -1 && toast.indexOf('核销') === -1, '完成时待确认、不显示已核销');
  return '请求=' + JSON.stringify({ paid: sent.paidAmountCents, debt: sent.debtAmountCents, coupon: sent.couponType }) + '；toast=' + toast;
}));

// ---------- MNY-03 ----------
tests.push(test('MNY-03', '券+现金：paid_amount 仍 600 元口径——请求无元字段、无手改面额', async function () {
  resetWorld(); setAuth('ctx-1', 'finance');
  const order = rowOf('r-700', 'accepted', { couponState: 'reserved', version: 3 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(order, null, 'finance'));
    if (name === 'oilRecord' && data.action === 'completeV2') {
      return ok({ recordId: 'rec-700', confirmed: false, couponAmountCents: 10000, consumptionCents: 70000 });
    }
    return ok({});
  };
  const page = instantiate('pages/staff/requests/detail.js', { id: 'r-700', mode: 'complete' });
  await tick();
  page.setData({ fill: { amount: '80', paid: '600', debt: '', remark: '' }, fillPay: 'wechat' });
  await page.onCompleteSheetConfirm();
  const sent = callsOf('completeV2')[0].data;
  assertEq(sent.paidAmountCents, 60000, '实收 600 元→分');
  assert(!Object.prototype.hasOwnProperty.call(sent, 'paid_amount'), '不带旧元字段 paid_amount');
  assert(!Object.prototype.hasOwnProperty.call(sent, 'amount'), '不带旧 amount 字段');
  assert(!Object.prototype.hasOwnProperty.call(sent, 'couponAmountCents'), '不手改券面额');
  assertEq(sent.actualPaymentMethods, ['wechat'], '真实收款方式');
  const sheetWxml = read('components/complete-sheet/complete-sheet.wxml');
  const electronicBlock = sheetWxml.slice(sheetWxml.indexOf("couponKind === 'electronic'"), sheetWxml.indexOf("couponKind === 'paper'"));
  assert(electronicBlock.indexOf('<input') === -1, '电子券只读（无输入框）');
  return '请求 paid=' + sent.paidAmountCents + '；无元字段/无面额手改';
}));

// ---------- CPN-01 ----------
tests.push(test('CPN-01', '发券：24 人全选（服务端解析）→ issue 请求形状与结果三态；发券不产生账目字段', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const items = [];
  for (let i = 0; i < 24; i += 1) items.push({ customerId: 'c-' + i, displayName: '客户' + i });
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customersV2') return ok({ items: items, total: 24, nextCursor: null });
    if (name === 'userList' && data.action === 'createCustomerSelection') {
      return ok({ selectionId: 'sel-1', count: 24, expiresAt: '2026-10-12T00:00:00+08:00' });
    }
    if (name === 'coupon' && data.action === 'issue') {
      return ok({
        batchId: 'b-1', jobId: 'b-1', selectedCount: 24, state: 'done',
        succeeded: 24, failed: 0, pending: 0, errors: [], errorsTruncated: false,
      });
    }
    return ok({});
  };
  const page = instantiate('pages/admin/coupon-issue/coupon-issue.js', {});
  await tick(); await tick();
  assertEq(page.data.list.length, 24, '列表 24 人');
  await page.onSelectAll();
  assertEq(page.data.selectAllMode, true, '全选模式');
  assertEq(page.data.selectAllCount, 24, '服务端计数');
  page.onFaceTap({ currentTarget: { dataset: { value: '10000' } } });
  assertEq(page.data.faceCents, 10000, '面额 100 元');
  assertEq(page.data.totalFaceText, '2,400', '总票面 24×100');
  state.modalConfirm = true;
  await page.onSubmit();
  const sent = callsOf('issue')[0].data;
  assertEq(sent.selectionId, 'sel-1', 'selectionId 下发');
  assertEq(sent.faceValueCents, 10000, '面额分');
  assert(/^\d{4}-\d{2}-\d{2}T/.test(String(sent.validFrom)), 'validFrom ISO');
  assert(/^\d{4}-\d{2}-\d{2}T/.test(String(sent.validUntilExclusive)), 'validUntilExclusive ISO');
  assert(REQ_ID_RE.test(String(sent.clientRequestId)), 'clientRequestId 形状');
  assert(sent.ledger === undefined && sent.amount === undefined && sent.paidAmount === undefined, '发券不带账目字段');
  assertEq(page.data.mode, 'result', '切结果页');
  assertEq(page.data.job.succeeded, 24, '成功 24');
  assertEq(page.data.job.headline, '全部发放成功', '三态文案');
  return 'selectionId+100 元×24；结果 succeeded=24';
}));

// ---------- CPN-02 ----------
tests.push(test('CPN-02', '选券整券规则：面额10000 对 9999 拒 / 10000 合法 / 10001 余 1 分提示', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  const couponRow = function () {
    return {
      couponId: 'c-100', batchId: 'b-1', faceValueCents: 10000, state: 'available',
      validFrom: '2026-10-01T00:00:00+08:00', validUntilExclusive: '2026-11-01T00:00:00+08:00',
      reservedOrderId: null,
    };
  };
  state.cloudHandler = function (name, data) {
    if (name === 'coupon' && data.action === 'listMine') return ok({ items: [couponRow()], total: 1, nextCursor: null, serverNow: 'x' });
    return ok({});
  };
  const render = async function (amountCents) {
    const page = instantiate('pages/user/coupons/coupons.js', { mode: 'choose', amountCents: String(amountCents) });
    await tick(); await tick();
    return page.data.list[0];
  };
  const small = await render(9999);
  assertEq(small.usable, false, '9999 不可用');
  assertEq(small.reason, '面额超过本单金额，不可用', '9999 原因');
  const exact = await render(10000);
  assertEq(exact.usable, true, '10000 全券合法');
  assertEq(exact.remainText, '', '10000 无余量提示');
  const over = await render(10001);
  assertEq(over.usable, true, '10001 可用');
  assert(over.remainText.indexOf('0.01 元') !== -1 && over.remainText.indexOf('实收或欠款') !== -1, '余 1 分提示');
  callsOf('listMine').forEach(function (call) {
    assertEq(call.data.schemaVersion, 2, '选券页 V2 信封');
    assertEq(call.data.contextToken, FIXTURE_CONTEXT_TOKEN, '选券页当前上下文');
  });
  return '9999 拒/10000 合法/10001 余 0.01 元提示';
}));

// ---------- CPN-03 ----------
tests.push(test('CPN-03', '同客9999元提交失败不留假预留：COUPON_RESERVED→保留输入、同 key 重试、成功才显示预留', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  const page = instantiate('pages/user/request/request.js', {});
  await tick();
  page.setData({ form: { amount: '9999', expectAt: '', remark: '' } });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'createV2') return fail('COUPON_RESERVED', '该券已被占用');
    return ok({});
  };
  await page.onSubmit();
  assertEq(callsOf('createV2').length, 1, '失败一次请求');
  assertEq(page.data.form.amount, '9999', '失败保留输入');
  assertEq(state.navCalls.length, 0, '失败不跳转');
  assert(String(page.data.errorMessage).indexOf('占用') !== -1, '失败原因可见');
  assert(state.toasts.every(function (t) { return String(t).indexOf('已提交') === -1; }), '失败不提示成功');
  const firstKey = String(callsOf('createV2')[0].data.clientRequestId);
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'createV2') {
      return ok({ orderId: 'r-9', status: 'pending', requestUnit: 'yuan', couponState: 'reserved', remainingCents: 0, version: 1 });
    }
    return ok({});
  };
  await page.onSubmit();
  const sends = callsOf('createV2');
  assertEq(sends.length, 2, '重试第二请求');
  assertEq(sends[0].data.schemaVersion, 2, '加油申报 V2 信封');
  assertEq(sends[0].data.contextToken, FIXTURE_CONTEXT_TOKEN, '加油申报使用当前上下文');
  assertEq(sends[0].data.requestedAmountCents, 999900, '9999元精确转换为999900分');
  assertEq(String(sends[1].data.clientRequestId), firstKey, '同 key 重试不换新 key');
  assertEq(page.data.form.amount, '', '成功清表单');
  assertEq(lastUrl(), '/pages/user/progress/progress?id=r-9', '成功后去进展');
  assert(state.toasts.some(function (t) { return String(t).indexOf('已提交，代金券已预留') !== -1; }), '服务端确认才显示预留');
  return '失败保留输入/0 跳转；重试同 key；成功后显示预留';
}));

// ---------- CPN-04 ----------
tests.push(test('CPN-04', '本人待接取消→updateStatusV2 请求；staff 终止显示层移出、manager 沿原状态', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  const order = rowOf('r-5', 'pending', { couponState: 'reserved', version: 2 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'list') return ok({ request: order });
    if (name === 'oilRequest' && data.action === 'updateStatus') {
      return ok({ request: Object.assign({}, order, { status: 'cancelled' }), couponState: 'available', version: 3 });
    }
    return ok({});
  };
  const page = instantiate('pages/user/request-detail/request-detail.js', { id: 'r-5' });
  await tick();
  assertEq(page.data.canCancel, true, '本人待接可取消');
  state.modalConfirm = true;
  await page.onCancel();
  const sent = callsOf('updateStatus')[0].data;
  assertEq(sent.schemaVersion, 2, 'V2 信封');
  assertEq(sent.status, 'cancelled', '取消状态');
  assertEq(sent.requestId, 'r-5', 'requestId');
  assert(REQ_ID_RE.test(String(sent.clientRequestId)), 'clientRequestId 形状');
  const doneOrder = rowOf('r-6', 'accepted', { couponState: 'reserved', version: 4 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'list') return ok({ request: doneOrder });
    return ok({});
  };
  const page2 = instantiate('pages/user/request-detail/request-detail.js', { id: 'r-6' });
  await tick();
  assertEq(page2.data.canCancel, false, '已接无取消');
  const dWxml = read('pages/staff/requests/detail.wxml');
  assert(dWxml.indexOf('wx:if="{{canTerminate}}"') !== -1 && dWxml.indexOf('bindtap="onTerminate"') !== -1, '终止按钮有 canTerminate 门');
  const dJs = read('pages/staff/requests/detail.js');
  // A02-I07 迁移：详情操作一律按服务端 capabilities 显示 —— 不再本地拼 isAdmin/P/A/D；
  // done（待确认/已确认）按 B02 契约不开放终止（S07：改为 修改/核对入账 与 查看账目/更正）；
  // 列表长按终止保留第 12 轮 B12-5 合法权（后端状态机未放宽、未缩小到 0）。
  assert(dJs.indexOf("action: 'detailV2'") !== -1, '详情读面按 orderId 直取（detailV2）');
  assert(dJs.indexOf('canTerminate: caps.canTerminate === true') !== -1, '终止显示以服务端能力为准');
  assert(dJs.indexOf('const canTerminate =') === -1, '不再本地拼终止状态规则');
  assert(read('pages/staff/requests/requests.js').indexOf('this.data.canTerminate') !== -1, '列表长按终止合法权保留');
  return '取消请求形状✓；详情终止=服务端能力（done 不开放）；列表长按合法权保留';
}));

// ---------- CPN-05 ----------
tests.push(test('CPN-05', '有券完成：staff 与 manager 都待确认；面额零手改（服务端核定）', async function () {
  const runComplete = async function (role) {
    resetWorld(); setAuth('ctx-1', role);
    const order = rowOf('r-8', 'accepted', { couponState: 'reserved', version: 4 });
    state.cloudHandler = function (name, data) {
      if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(order, null, role));
      if (name === 'oilRecord' && data.action === 'completeV2') {
        return ok({ recordId: 'rec-8', confirmed: false, couponAmountCents: 10000, consumptionCents: 70000 });
      }
      return ok({});
    };
    const page = instantiate('pages/staff/requests/detail.js', { id: 'r-8', mode: 'complete' });
    await tick();
    page.setData({ fill: { amount: '80', paid: '500', debt: '100', remark: '' }, fillPay: 'cash' });
    await page.onCompleteSheetConfirm();
    return page;
  };
  const staffPage = await runComplete('staff');
  assert(String(staffPage.data.jadeToastText).indexOf('待管理端确认') !== -1, 'staff 待确认');
  const finPage = await runComplete('finance');
  assert(String(finPage.data.jadeToastText).indexOf('待管理端确认') !== -1, 'finance 待确认');
  const sent = callsOf('completeV2')[0].data;
  assert(!Object.prototype.hasOwnProperty.call(sent, 'couponAmountCents')
    && !Object.prototype.hasOwnProperty.call(sent, 'faceValueCents'), '面额不进请求（服务端读）');
  return 'staff/finance 有券完成=待确认；面额零手改';
}));

// ---------- CPN-06 ----------
tests.push(test('CPN-06', '核对入账：recordId 直取（不整拉列表）；confirmRecordV2 请求形状；重复点击/入口连点锁', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const rec = {
    recordId: 'rec-9', version: 2, confirmed: false, orderId: 'r9',
    requestUnit: 'litre', requestedLitres: 80, actualLitres: 80,
    paidAmountCents: 60000, debtAmountCents: 0, couponAmountCents: 10000, consumptionCents: 70000,
    couponType: 'electronic', paperEvidence: null,
    occurredAt: '2026-10-11T00:00:00+08:00', capabilities: { canConfirm: true },
  };
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'recordDetailV2') return ok(rec);
    if (name === 'userList' && data.action === 'confirmRecordV2') {
      return ok({ recordId: 'rec-9', couponExpenseEntryId: 'coupon-expense:rec-9', confirmed: true, version: 3 });
    }
    if (name === 'userList' && data.action === 'pendingRecords') return legacyOk({ list: [], total: 0 });
    return ok({});
  };
  const page = instantiate('pages/finance/confirm/confirm.js', { recordId: 'rec-9', version: 2 });
  await tick(); await tick();
  assertEq(page.data.ready, true, 'ready');
  assertEq(page.data.expectedVersion, 2, '版本取服务端读面');
  assertEq(page.data.record.couponKind, 'electronic', '电子券');
  assertEq(page.data.record.paidText, '¥600', '实收=实际收款（60000 分）');
  assertEq(page.data.record.consumptionText, '¥700', '消费含券（70000 分）');
  assertEq(callsOf('recordDetailV2').length, 1, 'recordId 直取一次');
  assertEq(callsOf('recordDetailV2')[0].data.recordId, 'rec-9', '目标 ID 准确');
  assertEq(callsOf('pendingRecords').length, 0, '不整拉待确认列表找单（N36）');
  await page.onConfirm();
  const sent = callsOf('confirmRecordV2')[0].data;
  assertEq(sent.recordId, 'rec-9', 'recordId');
  assertEq(sent.expectedVersion, 2, 'expectedVersion');
  assertEq(sent.paperChecked, false, '电子券无需勾选');
  assert(REQ_ID_RE.test(String(sent.clientRequestId)), 'clientRequestId');
  assert(page.data.result && page.data.result.confirmed !== false && page.data.result.couponExpenseEntryId, '同结果呈现');
  await page.onConfirm();
  assertEq(callsOf('confirmRecordV2').length, 1, '已确认后不重复发');

  // N36 负例：错 ID → NOT_FOUND 明确提示，不进入可确认态、不渲染记录
  resetWorld(); setAuth('ctx-1', 'admin');
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'recordDetailV2') return fail('NOT_FOUND', '对象不存在或不可见');
    return ok({});
  };
  const missPage = instantiate('pages/finance/confirm/confirm.js', { recordId: 'rec-x', version: 1 });
  await tick(); await tick();
  assertEq(missPage.data.ready, false, '错 ID 不可确认');
  assertEq(missPage.data.record, null, '错 ID 不渲染记录');
  assert(String(missPage.data.notice).indexOf('不存在') !== -1, '错 ID 提示在案');
  assertEq(callsOf('confirmRecordV2').length, 0, '错 ID 零写');

  // 订单页「核对」入口（A02-I05）：按 orderId 直取 detailV2；连点只导航一层；onShow 解锁可再进
  resetWorld(); setAuth('ctx-1', 'admin');
  const doneRow = rowOf('r9', 'done', { confirmed: false, version: 2 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'list') return ok({ list: [doneRow], hasMore: false, scope: 'all' });
    if (name === 'oilRequest' && data.action === 'stats') return ok({ pending: 0, accepted: 0, booked: 0, pendingConfirm: 1 });
    if (name === 'oilRequest' && data.action === 'detailV2') {
      return ok(detailV2Of(doneRow, {
        _id: 'rec-9', version: 2, confirmed: false,
        paidAmountCents: 60000, debtAmountCents: 0, couponAmountCents: 10000,
      }, 'admin'));
    }
    return ok({});
  };
  const list = instantiate('pages/staff/requests/requests.js', {});
  await tick(); await tick();
  const navBefore = state.navCalls.length;
  await list.onConfirmRecord({ currentTarget: { dataset: { id: 'r9' } } });
  await tick();
  await list.onConfirmRecord({ currentTarget: { dataset: { id: 'r9' } } });
  await tick();
  assertEq(callsOf('detailV2').length, 1, '连点只取一次');
  assertEq(state.navCalls.length, navBefore + 1, '连点只导航一层');
  assert(String(lastUrl()).indexOf('recordId=rec-9') !== -1, 'URL 带 recordId');
  assert(String(lastUrl()).indexOf('version=2') !== -1, 'URL 带 recordVersion');
  assertEq(callsOf('pendingRecords').length, 0, '列表入口不整拉待确认列表');
  list.onShow();
  await list.onConfirmRecord({ currentTarget: { dataset: { id: 'r9' } } });
  await tick();
  assertEq(callsOf('detailV2').length, 2, '返回后解锁可再进');
  return '直取✓（列表 0 拉取）；错 ID=NOT_FOUND；请求形状+幂等✓；入口连点 1 层、返回解锁';
}));

// ---------- CPN-07 ----------
tests.push(test('CPN-07', '纸券证据四拒绝：缺面额/缺照片/伪外链本地拦；confirm 未勾选拒；人工收回责任文案', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const order = rowOf('r-p', 'accepted', { couponId: null, couponState: null, version: 3 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(order, null, 'staff'));
    if (name === 'oilRecord' && data.action === 'completeV2') {
      return ok({ recordId: 'rec-p', confirmed: false, couponAmountCents: 10000, consumptionCents: 10000 });
    }
    return ok({});
  };
  const page = instantiate('pages/staff/requests/detail.js', { id: 'r-p', mode: 'complete' });
  await tick();
  assertEq(page.data.allowPaper, true, '无预留券可纸券');
  page.onSheetKind({ detail: { value: 'paper' } });
  assertEq(page.data.couponKind, 'paper', '切纸券');
  page.setData({ fill: { amount: '80', paid: '', debt: '', remark: '' } });
  await page.onCompleteSheetConfirm();
  assertEq(callsOf('completeV2').length, 0, '缺面额零请求');
  assert(String(page.data.jadeToastText).indexOf('面额') !== -1, '缺面额提示');
  page.setData({ 'paper.faceValueText': '100' });
  await page.onCompleteSheetConfirm();
  assertEq(callsOf('completeV2').length, 0, '缺照片零请求');
  assert(String(page.data.jadeToastText).indexOf('照片') !== -1, '缺照片提示');
  page.setData({ 'paper.files': [{ fileId: 'https://evil/x.jpg' }], 'paper.hasFiles': true, 'paper.canAdd': true });
  await page.onCompleteSheetConfirm();
  assertEq(callsOf('completeV2').length, 0, '伪外链零请求');
  assert(String(page.data.jadeToastText).indexOf('上传') !== -1, '伪外链提示');
  page.setData({ 'paper.files': [{ fileId: 'cloud://mock-paper-1' }] });
  await page.onCompleteSheetConfirm();
  const sent = callsOf('completeV2')[0].data;
  assertEq(sent.couponType, 'paper', '纸券类型');
  assertEq(sent.paperEvidence, { fileIds: ['cloud://mock-paper-1'], faceValueCents: 10000, remark: '' }, 'paperEvidence 形状');
  resetWorld(); setAuth('ctx-1', 'admin');
  const rec = {
    recordId: 'rec-p', version: 1, confirmed: false, orderId: 'r-p',
    requestUnit: 'litre', requestedLitres: 80, actualLitres: 80,
    paidAmountCents: 0, debtAmountCents: 0, couponAmountCents: 10000, consumptionCents: 10000,
    couponType: 'paper',
    paperEvidence: { fileIds: ['cloud://mock-paper-1'], faceValueCents: 10000, remark: '' },
    occurredAt: 'x', capabilities: { canConfirm: true },
  };
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'recordDetailV2') return ok(rec);
    return ok({});
  };
  const cpage = instantiate('pages/finance/confirm/confirm.js', { recordId: 'rec-p', version: 1 });
  await tick(); await tick();
  assertEq(callsOf('recordDetailV2').length, 1, '核对页按 recordId 直取');
  assertEq(callsOf('recordDetailV2')[0].data.recordId, 'rec-p', '直取目标准确');
  assertEq(callsOf('pendingRecords').length, 0, '不整拉待确认列表找单');
  state.toasts = [];
  await cpage.onConfirm();
  assertEq(callsOf('confirmRecordV2').length, 0, '未勾选零请求');
  assert(state.toasts.some(function (t) { return String(t).indexOf('收回原券') !== -1; }), '未勾选提示');
  assert(read('pages/finance/confirm/confirm.wxml').indexOf('收回原券') !== -1, '人工责任文案在');
  assert(read('components/complete-sheet/complete-sheet.wxml').indexOf('自动去重') === -1, '不声称自动去重');
  return '缺面额/照片/伪外链/未勾选全拒；人工收回文案在';
}));

// ---------- CPN-08 ----------
tests.push(test('CPN-08', '券生命周期：四态渲染、核销不可选、券标识不覆盖订单状态、只本人券', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  const mk = function (id, state, reserved) {
    return {
      couponId: id, batchId: 'b', faceValueCents: 10000, state: state,
      validFrom: '2026-10-01T00:00:00+08:00', validUntilExclusive: '2026-11-01T00:00:00+08:00',
      reservedOrderId: reserved || null,
    };
  };
  state.cloudHandler = function (name, data) {
    if (name === 'coupon' && data.action === 'listMine') {
      return ok({
        items: [mk('c-a', 'available'), mk('c-r', 'reserved', 'r-1'), mk('c-x', 'redeemed'), mk('c-e', 'expired')],
        total: 4, nextCursor: null, serverNow: 'x',
      });
    }
    return ok({});
  };
  const wallet = instantiate('pages/user/coupons/coupons.js', {});
  await tick(); await tick();
  const states = {};
  wallet.data.list.forEach(function (item) { states[item.couponId] = item.stateText; });
  assertEq(states, { 'c-a': '可用', 'c-r': '已预留', 'c-x': '已核销', 'c-e': '已过期' }, '四态');
  const walletReq = callsOf('listMine')[0].data;
  assert(walletReq.customerId === undefined && walletReq.accountId === undefined, '不传越权标识（仅本人）');
  const choose = instantiate('pages/user/coupons/coupons.js', { mode: 'choose', amountCents: '10000' });
  await tick(); await tick();
  const redeemedRow = choose.data.list.filter(function (item) { return item.couponId === 'c-x'; })[0];
  assertEq(redeemedRow.usable, false, '核销不可选');
  assertEq(redeemedRow.reason, '已核销，不可选', '核销原因');
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'listMine') {
      if (data.section === 'current') {
        return ok({ schemaVersion: 1, section: 'current', list: [rowOf('r-1', 'accepted', { couponState: 'reserved', version: 2 })], hasMore: false, nextCursor: null });
      }
      return ok({ schemaVersion: 1, section: 'history', list: [rowOf('r-2', 'done', { couponState: 'redeemed', version: 3 })], hasMore: false, nextCursor: null });
    }
    return ok({});
  };
  const p = instantiate('pages/user/progress/progress.js', {});
  await tick(); await tick();
  const currentRow = p.data.current.list[0];
  const historyRow = p.data.history.list[0];
  assert(currentRow.statusText && currentRow.couponTag === '券已预留', '当前行状态+券标签并存');
  assert(historyRow.statusText && historyRow.couponTag === '券已核销', '历史行状态+券标签并存');
  return '四态✓；核销不可选✓；状态与券标签并存✓';
}));

// ---------- CPN-09 ----------
tests.push(test('CPN-09', '发券结果：10001→成功10000/失败1/待0；重试只发失败对象；分页去重', async function () {
  resetWorld(); setAuth('ctx-1', 'admin');
  const pages = {
    '': { items: [{ customerId: 'c1', displayName: '一' }, { customerId: 'c2', displayName: '二' }], total: 3, nextCursor: 'cur-1' },
    'cur-1': { items: [{ customerId: 'c2', displayName: '二' }, { customerId: 'c3', displayName: '三' }], total: 3, nextCursor: null },
  };
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customersV2') return ok(pages[data.cursor || ''] || { items: [], total: 3, nextCursor: null });
    if (name === 'coupon' && data.action === 'issueStatus') {
      return ok({
        jobId: 'job-1', batchId: 'b-1', state: 'done', succeeded: 10000, failed: 1, pending: 0,
        errors: [{ customerId: 'c-bad', code: 'CUSTOMER_INVALID' }], errorsTruncated: false, couponCount: 10000,
      });
    }
    if (name === 'coupon' && data.action === 'issue') {
      return ok({ batchId: 'b-2', jobId: 'b-2', selectedCount: 1, state: 'done', succeeded: 1, failed: 0, pending: 0, errors: [] });
    }
    return ok({});
  };
  const page = instantiate('pages/admin/coupon-issue/coupon-issue.js', { mode: 'result', jobId: 'job-1' });
  await tick(); await tick();
  assertEq(page.data.job.succeeded, 10000, '成功数');
  assertEq(page.data.job.failed, 1, '失败数');
  assertEq(page.data.job.pending, 0, '待处理 0');
  assert(String(page.data.job.headline).indexOf('部分发放成功') !== -1, '不是全成功');
  state.modalConfirm = true;
  await page.onRetryFailed();
  const retry = callsOf('issue')[0].data;
  assertEq(retry.customerIds, ['c-bad'], '仅失败对象');
  assertEq(retry.selectionId, undefined, '重试不带全选 selection');
  resetWorld(); setAuth('ctx-1', 'admin');
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customersV2') return ok(pages[data.cursor || ''] || { items: [], total: 3, nextCursor: null });
    return ok({});
  };
  const p2 = instantiate('pages/admin/coupon-issue/coupon-issue.js', {});
  await tick(); await tick();
  await p2.onLoadMore();
  const ids = p2.data.list.map(function (item) { return item.customerId; });
  assertEq(ids, ['c1', 'c2', 'c3'], '分页全量去重');
  return '10000/1/0；重试=c-bad；跨页去重 3';
}));

// ---------- SEC-06 ----------
tests.push(test('SEC-06', '取消/终止边界（前端面）：他人单 NOT_FOUND 零写、已接无取消、manager 长按终止保留', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'list') return fail('NOT_FOUND', '申报单不存在');
    return ok({});
  };
  const other = instantiate('pages/user/request-detail/request-detail.js', { id: 'r-other' });
  await tick();
  assertEq(other.data.canCancel, false, '他人单无操作');
  assertEq(callsOf('updateStatus').length, 0, '零写请求');
  const oJs = read('pages/staff/requests/requests.js');
  assert(oJs.indexOf('onOrderLongPress') !== -1 && oJs.indexOf('canTerminate') !== -1, '长按终止入口在');
  const roleGate = oJs.slice(oJs.indexOf('canTerminate: isAdmin'), oJs.indexOf('canTerminate: isAdmin') + 120);
  assert(roleGate.indexOf('FINANCE') !== -1 && roleGate.indexOf('ROLE.STAFF') === -1, '终止仅 admin/finance');
  return '他人单拒/0 写；manager 长按终止保留';
}));

// ---------- UNT-01 ----------
tests.push(test('UNT-01', '申报单位：租户默认（元→升）当次生效；升请求只带升字段', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'tenantSettings' && data.action === 'get') {
      return ok({ defaultRequestUnit: 'litre', version: 1, tenant: { tenantId: 't-1' } });
    }
    if (name === 'oilRequest' && data.action === 'createV2') {
      return ok({ orderId: 'r-l', status: 'pending', requestUnit: 'litre', couponState: 'none', remainingCents: null, version: 1 });
    }
    return ok({});
  };
  const page = instantiate('pages/user/request/request.js', {});
  await tick(); await tick();
  assertEq(page.data.unit, 'litre', '默认升');
  assertEq(page.data.unitOn, { yuan: false, litre: true }, 'chips 状态');
  page.setData({ form: { amount: '80', expectAt: '', remark: '' } });
  await page.onSubmit();
  const sent = callsOf('createV2')[0].data;
  assertEq(sent.requestUnit, 'litre', '升请求');
  assertEq(sent.requestedLitres, 80, '升数值');
  assertEq(sent.requestedAmountCents, undefined, '无元字段');
  return '默认升→当次升请求 80（无元字段）';
}));

// ---------- UNT-02 ----------
tests.push(test('UNT-02', '旧单兼容显示：旧80→80升；新70000分→¥700；新80升→80升；无单价转换', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'listMine') {
      if (data.section === 'current') {
        return ok({
          schemaVersion: 1, section: 'current', hasMore: false, nextCursor: null,
          list: [
            rowOf('r-old', 'pending', { requestUnit: 'litre', requestedLitres: 80, requestedAmountCents: null, amount: 80, version: null }),
            rowOf('r-yuan', 'pending', { requestUnit: 'yuan', requestedAmountCents: 70000, requestedLitres: null, version: 2 }),
          ],
        });
      }
      return ok({
        schemaVersion: 1, section: 'history', hasMore: false, nextCursor: null,
        list: [rowOf('r-lit', 'done', { requestUnit: 'litre', requestedLitres: 80, requestedAmountCents: null, version: 3 })],
      });
    }
    return ok({});
  };
  const page = instantiate('pages/user/progress/progress.js', {});
  await tick(); await tick();
  const byId = {};
  page.data.current.list.concat(page.data.history.list).forEach(function (item) { byId[item._id] = item; });
  assertEq(byId['r-old'].amountText + byId['r-old'].unitSuffix, '80 升', '旧行升');
  assertEq(byId['r-yuan'].amountText, '¥700', '新元行');
  assertEq(byId['r-yuan'].unitSuffix, '', '元无升后缀');
  assertEq(byId['r-lit'].amountText + byId['r-lit'].unitSuffix, '80 升', '新升行');
  assert(byId['r-yuan'].amountText.indexOf('升') === -1, '无单价转换（元行不带升）');
  return '旧80升/新¥700/新80升';
}));

// ---------- UNT-03 ----------
tests.push(test('UNT-03', '互斥字段：元请求只含 requestedAmountCents；升只含 requestedLitres；无身份保留字段', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'createV2') {
      return ok({ orderId: 'r-1', status: 'pending', requestUnit: 'yuan', couponState: 'none', remainingCents: null, version: 1 });
    }
    return ok({});
  };
  const page = instantiate('pages/user/request/request.js', {});
  await tick();
  page.setData({ form: { amount: '700', expectAt: '', remark: '' } });
  await page.onSubmit();
  let sent = callsOf('createV2')[0].data;
  assert(sent.requestedAmountCents === 70000 && sent.requestedLitres === undefined, '元模式互斥');
  ['role', 'tenantId', 'tenant_id', 'accountId', 'openid', 'identity'].forEach(function (key) {
    assert(sent[key] === undefined, '无保留字段 ' + key);
  });
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'createV2') {
      return ok({ orderId: 'r-2', status: 'pending', requestUnit: 'litre', couponState: 'none', remainingCents: null, version: 1 });
    }
    return ok({});
  };
  const page2 = instantiate('pages/user/request/request.js', {});
  await tick();
  page2.onUnitTap({ currentTarget: { dataset: { unit: 'litre' } } });
  page2.setData({ form: { amount: '80', expectAt: '', remark: '' } });
  await page2.onSubmit();
  sent = callsOf('createV2')[0].data;
  assert(sent.requestedLitres === 80 && sent.requestedAmountCents === undefined, '升模式互斥');
  return '元/升请求字段互斥；保留字段 0';
}));

// ---------- F-ENV-04 ----------
tests.push(test('F-ENV-04', 'V2 信封：四类写动作 clientRequestId 形状（createV2/issue/completeV2/confirmRecordV2）', async function () {
  const seen = [];
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'createV2') {
      return ok({ orderId: 'r-e', status: 'pending', requestUnit: 'yuan', couponState: 'none', remainingCents: null, version: 1 });
    }
    return ok({});
  };
  const f = instantiate('pages/user/request/request.js', {});
  await tick();
  f.setData({ form: { amount: '1', expectAt: '', remark: '' } });
  await f.onSubmit();
  seen.push(callsOf('createV2')[0].data);
  resetWorld(); setAuth('ctx-1', 'admin');
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customersV2') return ok({ items: [{ customerId: 'c1', displayName: '一' }], total: 1, nextCursor: null });
    if (name === 'coupon' && data.action === 'issue') {
      return ok({ batchId: 'b', jobId: 'b', selectedCount: 1, state: 'done', succeeded: 1, failed: 0, pending: 0, errors: [] });
    }
    return ok({});
  };
  const ci = instantiate('pages/admin/coupon-issue/coupon-issue.js', {});
  await tick(); await tick();
  ci.toggleSelect({ currentTarget: { dataset: { id: 'c1' } } });
  state.modalConfirm = true;
  await ci.onSubmit();
  seen.push(callsOf('issue')[0].data);
  resetWorld(); setAuth('ctx-1', 'admin');
  const order = rowOf('r-e2', 'accepted', { couponState: 'reserved', version: 2 });
  state.cloudHandler = function (name, data) {
    if (name === 'oilRequest' && data.action === 'detailV2') return ok(detailV2Of(order, null, 'admin'));
    if (name === 'oilRecord' && data.action === 'completeV2') {
      return ok({ recordId: 'rec-e2', confirmed: false, couponAmountCents: 10000, consumptionCents: 10000 });
    }
    return ok({});
  };
  const d = instantiate('pages/staff/requests/detail.js', { id: 'r-e2', mode: 'complete' });
  await tick();
  d.setData({ fill: { amount: '80', paid: '', debt: '', remark: '' } });
  await d.onCompleteSheetConfirm();
  seen.push(callsOf('completeV2')[0].data);
  resetWorld(); setAuth('ctx-1', 'finance');
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'recordDetailV2') {
      return ok({
        recordId: 'rec-e2', version: 2, confirmed: false, orderId: 'r-e2',
        requestUnit: 'litre', requestedLitres: 80, actualLitres: 80,
        paidAmountCents: 0, debtAmountCents: 0, couponAmountCents: 10000, consumptionCents: 10000,
        couponType: 'electronic', paperEvidence: null,
        occurredAt: 'x', capabilities: { canConfirm: true },
      });
    }
    if (name === 'userList' && data.action === 'confirmRecordV2') {
      return ok({ recordId: 'rec-e2', couponExpenseEntryId: 'coupon-expense:rec-e2', confirmed: true, version: 3 });
    }
    return ok({});
  };
  const c = instantiate('pages/finance/confirm/confirm.js', { recordId: 'rec-e2', version: 2 });
  await tick(); await tick();
  await c.onConfirm();
  seen.push(callsOf('confirmRecordV2')[0].data);
  assertEq(seen.length, 4, '四类样本');
  seen.forEach(function (row) {
    assertEq(row.schemaVersion, 2, row.action + ' V2 信封');
    assert(REQ_ID_RE.test(String(row.clientRequestId)), row.action + ' clientRequestId 形状: ' + row.clientRequestId);
  });
  return seen.map(function (r) { return r.action; }).join(',') + ' 全部符合';
}));

// ---------- F-JH15-01 ----------
tests.push(test('F-JH15-01', 'JH-15 两态：progress 空列表→area.empty=true、非空→false（WXML 无 .length）', async function () {
  resetWorld(); setAuth('ctx-1', 'user');
  const mkHandler = function (rowsBySection) {
    return function (name, data) {
      if (name === 'oilRequest' && data.action === 'listMine') {
        return ok({ schemaVersion: 1, section: data.section, list: rowsBySection[data.section] || [], hasMore: false, nextCursor: null });
      }
      return ok({});
    };
  };
  state.cloudHandler = mkHandler({});
  const emptyPage = instantiate('pages/user/progress/progress.js', {});
  await tick(); await tick();
  assertEq(emptyPage.data.current.empty, true, '空列表 empty=true');
  assertEq(emptyPage.data.history.empty, true, '历史空 empty=true');
  const wxml = read('pages/user/progress/progress.wxml');
  assert(wxml.indexOf('area.list.length') === -1 && wxml.indexOf('area.empty') !== -1, 'WXML 已改派生布尔');
  resetWorld(); setAuth('ctx-1', 'user');
  state.cloudHandler = mkHandler({ current: [rowOf('r-1', 'pending', { version: 2 })] });
  const fullPage = instantiate('pages/user/progress/progress.js', {});
  await tick(); await tick();
  assertEq(fullPage.data.current.empty, false, '非空 empty=false');
  assertEq(fullPage.data.history.empty, true, '另一区仍空');
  return '空→true / 非空→false；WXML 无 .length';
}));

// ---------- F-JH15-02 ----------
tests.push(test('F-JH15-02', 'JH-15 两态：complete-sheet payOptions 空→chips 隐藏、非空→显示（observer 派生）', function () {
  let cfg = null;
  global.Component = function (options) { cfg = options; };
  const full = require.resolve(path.join(ROOT, 'components', 'complete-sheet', 'complete-sheet.js'));
  delete require.cache[full];
  require(full);
  assert(cfg && cfg.observers && typeof cfg.observers.payOptions === 'function', 'payOptions observer 在位');
  assert(cfg.lifetimes && typeof cfg.lifetimes.attached === 'function', 'attached 同步在位');
  const inst = {
    data: { payOptions: [], hasPayOptions: false },
    setData(patch) { applyPatch(this.data, patch); },
  };
  Object.keys(cfg.methods || {}).forEach(function (key) { inst[key] = cfg.methods[key]; });
  cfg.observers.payOptions.call(inst, []);
  assertEq(inst.data.hasPayOptions, false, '空→隐藏');
  cfg.observers.payOptions.call(inst, [{ value: 'cash', label: '现金' }]);
  assertEq(inst.data.hasPayOptions, true, '非空→显示');
  const wxml = read('components/complete-sheet/complete-sheet.wxml');
  assert(wxml.indexOf('hasPayOptions') !== -1 && wxml.indexOf('payOptions.length') === -1, 'WXML 已改派生布尔');
  return '空→false / 非空→true；WXML 无 .length';
}));

// ---------- harness ----------

(async () => {
  let pass = 0; let fail = 0;
  for (const t of tests) {
    resetWorld();
    try {
      const note = await t.fn();
      pass++;
      console.log('[PASS] ' + t.id + ' ' + t.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail++;
      console.log('[FAIL] ' + t.id + ' ' + t.title + ' -- ' + ((err && err.message) || err));
    }
  }
  console.log('SUMMARY total=' + tests.length + ' pass=' + pass + ' fail=' + fail);
  process.exit(fail > 0 ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
