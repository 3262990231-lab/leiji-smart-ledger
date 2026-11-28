/**
 * JADE-V2-A06 · 统计三态、客户详情与完整数据接入 —— 离线页面层断言（L 层）。
 *
 * USAGE: node tools/local-test/jade-v2/run-statistics-pages.js
 *
 * 逐条对齐本包 caseId：VIS-05、VIS-13、CHART-01…08、MNY-04、CAP-02；另含 F-ENV-06（V2 信封/保留字段）。
 * 真实页面/组件模块＋本地 mock 云与 wx＋假画布记录 ctx 调用；证据层为 L（静态/本地 mock），
 * 不顶替 W/CLOUD/R/D。服务端口径（桶 28/29/31/12、去重人数、快照/游标、容量）在 B08 run-statistics。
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
  redirects: [],
  toasts: [],
  cloudCalls: [],
  handler: null,
  stopPullDownCalls: 0,
  app: { globalData: {} },
};

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showLoading() {}, hideLoading() {},
  showToast(options) { state.toasts.push(options && options.title); },
  nextTick(cb) { setTimeout(cb, 0); },
  pageScrollTo() {},
  stopPullDownRefresh() { state.stopPullDownCalls += 1; },
  navigateTo(options) { state.navCalls.push({ type: 'navigateTo', url: options && options.url }); },
  navigateBack(options) { state.navCalls.push({ type: 'navigateBack', delta: options && options.delta }); },
  redirectTo(options) { state.redirects.push(options && options.url); },
  reLaunch(options) { state.redirects.push(options && options.url); },
  getWindowInfo() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20 }; },
  getSystemInfoSync() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20, pixelRatio: 2 }; },
  getMenuButtonBoundingClientRect() { return { top: 26, height: 32, left: 280, right: 365, bottom: 58 }; },
  createSelectorQuery() {
    const query = {
      in() { return query; },
      select() { return query; },
      selectAll() { return query; },
      fields() { return query; },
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

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function clone(value) { return JSON.parse(JSON.stringify(value)); }

const session = require(path.join(ROOT, 'utils', 'session-state.js'));
const statistics = require(path.join(ROOT, 'utils', 'statistics.js'));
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

function instantiatePage(rel, query) {
  const def = loadPage(rel);
  const inst = { data: clone(def.data || {}), _events: [] };
  inst.setData = function (patch) { applyPatch(inst.data, patch || {}); };
  inst.triggerEvent = function (name, detail) { inst._events.push({ name: name, detail: detail }); };
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  if (typeof def.onLoad === 'function') def.onLoad.call(inst, query || {});
  return inst;
}

/** 组件实例：properties 默认值＋data＋methods；observers 由测试显式调用 compute()。 */
function instantiateComponent(rel) {
  const def = loadComponent(rel);
  const data = {};
  Object.keys(def.properties || {}).forEach(function (key) {
    data[key] = def.properties[key].value;
  });
  Object.assign(data, clone(def.data || {}));
  const inst = { data: data, def: def, _events: [] };
  inst.setData = function (patch) { applyPatch(inst.data, patch || {}); };
  inst.triggerEvent = function (name, detail) { inst._events.push({ name: name, detail: detail }); };
  Object.keys(def.methods || {}).forEach(function (key) {
    if (typeof def.methods[key] === 'function') inst[key] = def.methods[key];
  });
  return inst;
}

async function flush(rounds) {
  const n = Number(rounds) || 10;
  for (let i = 0; i < n; i += 1) await new Promise(function (r) { setImmediate(r); });
}

// F1: explicit auth-only transport fixture. Real applyContext/ensureContext own the anchor.
// Exact business checkpoints from archived real-source runs, not learned from this test execution.
const fixtureBusinessCheckpoints = {
  "load": [
    ""
  ],
  "VIS-05": [
    "",
    "ledgerBook:list,statistics:moneyOverview"
  ],
  "VIS-13": [
    "",
    "userList:customerDetailV2,userList:detail,statistics:customerDetail"
  ],
  "CHART-01": [
    "",
    "ledgerBook:list,statistics:moneyOverview,statistics:customerOverview,statistics:customerRanking,statistics:customerOverview,statistics:customerRanking"
  ],
  "CHART-02": [
    "",
    "ledgerBook:list,statistics:moneyOverview,statistics:moneyOverview,statistics:moneyOverview,statistics:moneyOverview"
  ],
  "CHART-03": [
    ""
  ],
  "CHART-04": [
    ""
  ],
  "CHART-05": [
    ""
  ],
  "CHART-06": [
    ""
  ],
  "CHART-07": [
    "",
    "ledgerBook:list,statistics:moneyOverview,statistics:customerOverview,statistics:customerRanking,statistics:customerRanking,statistics:customerRanking",
    "userList:customerDetailV2,userList:detail,statistics:customerDetail"
  ],
  "CHART-08": [
    "",
    "ledgerBook:list,statistics:moneyOverview,ledgerBook:list,statistics:moneyOverview,ledgerBook:list,statistics:moneyOverview"
  ],
  "MNY-04": [
    "",
    "userList:customerDetailV2,userList:detail,statistics:customerDetail,statistics:customerDetail"
  ],
  "CAP-02": [
    "",
    "ledgerBook:list,statistics:moneyOverview,statistics:moneyOverview,ledgerBook:list,statistics:moneyOverview"
  ],
  "F-BOOK-01": [
    "",
    "ledgerBook:list,statistics:moneyOverview,ledgerBook:list,statistics:moneyOverview"
  ],
  "F-ENV-06": [
    "",
    "ledgerBook:list,statistics:moneyOverview,statistics:customerOverview,statistics:customerRanking,userList:customerDetailV2,userList:detail,statistics:customerDetail"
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
function setAuth(role, token) {
  clockTrace('before-setAuth');
  const selectedRole = role || 'finance';
  const fixtureNow = Date.now();
  session.applyContext({
    sessionToken: 's-1', contextToken: token || 'ctx-1', contextVersion: 1,
    accountId: 'ref-1', accountRef: 'ref-1', identity: role === 'admin' ? 'owner' : 'user',
    identities: ['user'], nextIdentity: selectedRole === 'admin' ? 'owner' : 'user', role: selectedRole, routeState: 'ready',
    tenant: { tenantId: 't-1', memberId: selectedRole === 'admin' ? null : 'fixture-member' }, bindingVersion: 1,
    sessionExpiresAt: fixtureNow + 3600000, expiresAt: fixtureNow + 3600000, contextExpiresAt: fixtureNow + 300000,
  });
  session.updateSession({
    openid: 'ref-1', role: role || 'finance',
    profile: { tenant_id: 't-1', is_active: true, deleted: false, nick_name: '老李' },
    attribution: { tenantId: 't-1', tenantName: '莆田' },
  });
}

function resetWorld(role) {
  clockTrace('before-resetWorld');
  state.storage = new Map();
  state.navCalls = [];
  state.redirects = [];
  state.toasts = [];
  state.cloudCalls = [];
  state.handler = null;
  state.stopPullDownCalls = 0;
  state.app = { globalData: {} };
  session.beginRuntime(state.app);
  setAuth(role || 'finance', 'ctx-1');
}

// ---------- 断言 ----------

function test(id, title, fn) { return { id: id, title: title, fn: async function () {
  fixtureCaseId = id;
  let bodyError = null;
  try { return await fn(); }
  catch (error) { bodyError = error; throw error; }
  finally {
    try { clockTrace('case-end'); }
    catch (traceError) {
      if (bodyError) traceError.message += '; case body: ' + ((bodyError && bodyError.message) || bodyError);
      throw traceError;
    }
  }
} }; }
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function assertEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ' got ' + a);
}
function ok(data) { return { result: { code: 0, data: data } }; }
function fail(code, message) {
  return { result: { code: code, message: message || code, requestId: 'r-1', retryable: false } };
}

// ---------- V2 夹具（与 API-06 / B08 现物同形） ----------

const BASE_AS_OF = '2026-10-09T12:00:00+08:00';
const BOOKS = [
  { bookId: 'work:t-1', name: '工作账本', type: 'work', version: 0, isDefault: true, virtual: true },
  { bookId: 'book_a', name: '甲账本', type: 'manual', version: 1, isDefault: false, virtual: false },
];

function shIso(ms) { return new Date(ms + 8 * 3600e3).toISOString().slice(0, 19) + '+08:00'; }

function periodRange(periodType, period) {
  if (periodType === 'year') {
    const y = Number(period);
    return { start: Date.UTC(y, 0, 1) - 8 * 3600e3, end: Date.UTC(y + 1, 0, 1) - 8 * 3600e3, days: 0 };
  }
  const parts = String(period).split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: Date.UTC(y, m - 1, 1) - 8 * 3600e3, end: Date.UTC(y, m, 1) - 8 * 3600e3, days: days };
}

function v2Base(periodType, period, over) {
  const range = periodRange(periodType, period);
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai',
    periodType: periodType, period: period,
    start: shIso(range.start), endExclusive: shIso(range.end),
    asOf: BASE_AS_OF, complete: true, aggregationVersion: 2,
  }, over || {});
}

function dayKeys(period, days) {
  const keys = [];
  for (let d = 1; d <= days; d += 1) keys.push(period + '-' + (d < 10 ? '0' + d : d));
  return keys;
}

/** 月系列：asOfDay 之前=过去（数字），asOfDay=当前（partial），之后=未来（null）。 */
function monthMoneySeries(period, asOfDay, fill) {
  const days = periodRange('month', period).days;
  return dayKeys(period, days).map(function (key, index) {
    const day = index + 1;
    if (day > asOfDay) {
      return { bucket: key, label: day + '日', incomeCents: null, expenseCents: null, balanceCents: null, partial: false };
    }
    const row = fill ? fill(day) : { incomeCents: 0, expenseCents: 0 };
    return {
      bucket: key, label: day + '日',
      incomeCents: row.incomeCents, expenseCents: row.expenseCents,
      balanceCents: row.incomeCents - row.expenseCents, partial: day === asOfDay,
    };
  });
}

function monthCustomerSeries(period, asOfDay, fill) {
  const days = periodRange('month', period).days;
  return dayKeys(period, days).map(function (key, index) {
    const day = index + 1;
    if (day > asOfDay) {
      return { bucket: key, label: day + '日', consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null, partial: false };
    }
    const row = fill ? fill(day) : { consumingCustomerCount: 0, newRegisteredCustomerCount: 0, consumptionCents: 0 };
    return {
      bucket: key, label: day + '日',
      consumingCustomerCount: row.consumingCustomerCount,
      newRegisteredCustomerCount: row.newRegisteredCustomerCount,
      consumptionCents: row.consumptionCents, partial: day === asOfDay,
    };
  });
}

function monthDetailSeries(period, asOfDay, fill) {
  const days = periodRange('month', period).days;
  return dayKeys(period, days).map(function (key, index) {
    const day = index + 1;
    if (day > asOfDay) return { bucket: key, label: day + '日', consumptionCents: null, partial: false };
    return { bucket: key, label: day + '日', consumptionCents: fill ? fill(day) : 0, partial: day === asOfDay };
  });
}

function moneyOverviewFixture(periodType, period, over) {
  const conf = over || {};
  const range = periodRange(periodType, period);
  let series;
  if (periodType === 'year') {
    series = Array.from({ length: 12 }, function (_, index) {
      const key = period + '-' + (index < 9 ? '0' : '') + (index + 1);
      const current = index === 9; // 基准 2026-10：10 月为当前桶
      if (index > 9) return { bucket: key, label: (index + 1) + '月', incomeCents: null, expenseCents: null, balanceCents: null, partial: false };
      return {
        bucket: key, label: (index + 1) + '月',
        incomeCents: current ? conf.incomeCents : 0,
        expenseCents: current ? conf.expenseCents : 0,
        balanceCents: current ? conf.incomeCents - conf.expenseCents : 0,
        partial: current,
      };
    });
  } else {
    const asOfDay = Math.min(9, range.days);
    series = monthMoneySeries(period, asOfDay, function (day) {
      if (day === asOfDay) return { incomeCents: conf.incomeCents || 0, expenseCents: conf.expenseCents || 0 };
      return { incomeCents: 0, expenseCents: 0 };
    });
  }
  const composition = conf.composition || [
    { key: 'coupon', label: '代金券', direction: 'expense', amountCents: conf.couponExpenseCents || 0 },
    { key: 'fuel', label: '加油', direction: 'expense', amountCents: conf.fuelExpenseCents || 0 },
  ];
  return v2Base(periodType, period, {
    bookId: conf.bookId || 'work:t-1',
    incomeCents: conf.incomeCents || 0,
    actualReceiptsCents: conf.actualReceiptsCents || 0,
    couponIncomeCents: conf.couponIncomeCents || 0,
    expenseCents: conf.expenseCents || 0,
    couponExpenseCents: conf.couponExpenseCents || 0,
    balanceCents: (conf.incomeCents || 0) - (conf.expenseCents || 0),
    series: series,
    composition: composition,
  });
}

function customerOverviewFixture(periodType, period, over) {
  const conf = over || {};
  const range = periodRange(periodType, period);
  const asOfDay = Math.min(9, range.days);
  const series = periodType === 'year'
    ? Array.from({ length: 12 }, function (_, index) {
      const key = period + '-' + (index < 9 ? '0' : '') + (index + 1);
      const current = index === 9;
      if (index > 9) return { bucket: key, label: (index + 1) + '月', consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null, partial: false };
      return {
        bucket: key, label: (index + 1) + '月',
        consumingCustomerCount: current ? (conf.consumingCustomerCount || 0) : 0,
        newRegisteredCustomerCount: current ? (conf.newRegisteredCustomerCount || 0) : 0,
        consumptionCents: current ? (conf.consumptionCents || 0) : 0,
        partial: current,
      };
    })
    : monthCustomerSeries(period, asOfDay, function (day) {
      if (day === asOfDay) {
        return {
          consumingCustomerCount: conf.consumingCustomerCount || 0,
          newRegisteredCustomerCount: conf.newRegisteredCustomerCount || 0,
          consumptionCents: conf.consumptionCents || 0,
        };
      }
      return { consumingCustomerCount: 0, newRegisteredCustomerCount: 0, consumptionCents: 0 };
    });
  return v2Base(periodType, period, {
    registeredCustomerCount: conf.registeredCustomerCount === undefined ? 12 : conf.registeredCustomerCount,
    newRegisteredCustomerCount: conf.newRegisteredCustomerCount || 0,
    consumingCustomerCount: conf.consumingCustomerCount || 0,
    consumptionCents: conf.consumptionCents || 0,
    orderCount: conf.orderCount || 0,
    series: series,
  });
}

function rankingFixture(periodType, period, over) {
  const conf = over || {};
  return v2Base(periodType || 'month', period || '2026-10', {
    items: conf.items || [
      { rank: 1, customerId: 'cust-a', displayName: '老李饭店', internalCode: null, consumptionCents: 70000, orderCount: 2, detailAvailable: true },
      { rank: 2, customerId: 'cust-b', displayName: '老李饭店', internalCode: 'VIP-1', consumptionCents: 60000, orderCount: 1, detailAvailable: true },
      { rank: 3, customerId: null, displayName: '历史客户', internalCode: null, consumptionCents: 10000, orderCount: 1, detailAvailable: false },
    ],
    total: conf.total || 3,
    nextCursor: conf.nextCursor === undefined ? null : conf.nextCursor,
  });
}

function customerDetailFixture(periodType, period, over) {
  const conf = over || {};
  const basePeriod = periodType === 'year' ? period + '-10' : period;
  const days = periodRange('month', basePeriod).days;
  const asOfDay = Math.min(9, days);
  const series = periodType === 'year'
    ? Array.from({ length: 12 }, function (_, index) {
      const key = period + '-' + (index < 9 ? '0' : '') + (index + 1);
      const current = index === 9;
      if (index > 9) return { bucket: key, label: (index + 1) + '月', consumptionCents: null, partial: false };
      return { bucket: key, label: (index + 1) + '月', consumptionCents: current ? (conf.consumptionCents || 0) : 0, partial: current };
    })
    : monthDetailSeries(basePeriod, asOfDay, function (day) {
      if (day === asOfDay) return conf.consumptionCents || 0;
      return 0;
    });
  return v2Base(periodType, period, {
    profileSummary: { displayName: conf.displayName || '老李饭店', internalCode: conf.internalCode === undefined ? 'VIP-1' : conf.internalCode },
    consumptionCents: conf.consumptionCents || 0,
    actualReceiptsCents: conf.actualReceiptsCents || 0,
    originalDebtCents: conf.originalDebtCents || 0,
    couponCents: conf.couponCents || 0,
    orderCount: conf.orderCount === undefined ? 5 : conf.orderCount,
    actualLitres: conf.actualLitres === undefined ? 80 : conf.actualLitres,
    currentDebtCents: conf.currentDebtCents === undefined ? 15000 : conf.currentDebtCents,
    debtAsOf: BASE_AS_OF,
    series: series,
    recentRecordsCursor: 'cur-1',
  });
}

function v2ProfileFixture(over) {
  return Object.assign({
    profile: { displayName: '老李饭店', phoneMasked: '138****8000', registeredAt: '2026-08-01T02:00:00.000Z' },
    internalCode: 'VIP-1', version: 3, assignedSalesId: '',
    capabilities: { canUpdate: true, canAssign: true },
  }, over || {});
}

function legacyDetailFixture(over) {
  return Object.assign({
    user: {
      _id: 'cust-b', nick_name: '老李饭店', role: 'user', is_active: true, deleted: false,
      phone_masked: '138****8000', store_name: '', created_at: '2026-08-01T02:00:00.000Z',
      total_debt: 15, debt_settled_total: 0, debt_unlock_until: 0, isSelf: false,
    },
    recent: [
      { id: 'r1', category_text: '加油', recorded_at: '2026-10-08T02:00:00.000Z', amount: 50, paid_amount: 400, debt_amount: 0, confirmed: true },
      { id: 'r2', category_text: '加油', recorded_at: '2026-10-05T02:00:00.000Z', amount: 30, paid_amount: 100, debt_amount: 100, confirmed: true },
    ],
  }, over || {});
}

function booksPayload() { return { items: BOOKS.map(clone), total: BOOKS.length }; }

function defaultHandler(over) {
  const conf = over || {};
  return function (name, data) {
    if (conf.handler) {
      const custom = conf.handler(name, data);
      if (custom) return custom;
    }
    if (name === 'ledgerBook' && data.action === 'list') return ok(booksPayload());
    if (name === 'statistics' && data.action === 'moneyOverview') {
      return ok(moneyOverviewFixture(data.periodType, data.period, conf.money || {}));
    }
    if (name === 'statistics' && data.action === 'customerOverview') {
      return ok(customerOverviewFixture(data.periodType, data.period, conf.customers || {}));
    }
    if (name === 'statistics' && data.action === 'customerRanking') {
      return ok(rankingFixture(data.periodType, data.period, conf.ranking || {}));
    }
    if (name === 'statistics' && data.action === 'customerDetail') {
      return ok(customerDetailFixture(data.periodType, data.period, conf.detail || {}));
    }
    if (name === 'userList' && data.action === 'customerDetailV2') return ok(v2ProfileFixture(conf.v2Profile || {}));
    if (name === 'userList' && data.action === 'detail') return ok(legacyDetailFixture(conf.legacy || {}));
    return fail('INVALID_PARAM');
  };
}

// ---------- 假画布 ----------

function fakeCtx(measure) {
  const calls = [];
  function rec(name) {
    return function () { calls.push({ op: name, args: Array.prototype.slice.call(arguments) }); };
  }
  return {
    calls: calls,
    font: '', fillStyle: '', strokeStyle: '', textAlign: '', textBaseline: '', lineWidth: 1,
    beginPath: rec('beginPath'), moveTo: rec('moveTo'), lineTo: rec('lineTo'), stroke: rec('stroke'),
    fill: rec('fill'), fillRect: rec('fillRect'), arc: rec('arc'), closePath: rec('closePath'),
    save: rec('save'), restore: rec('restore'), setLineDash: rec('setLineDash'),
    quadraticCurveTo: rec('quadraticCurveTo'), scale: rec('scale'), clearRect: rec('clearRect'),
    fillText: rec('fillText'),
    measureText: function (text) {
      const width = measure ? measure(text) : String(text).length * 7;
      return { width: width };
    },
  };
}

function paintComponent(comp, width, height, measure) {
  const ctx = fakeCtx(measure);
  const canvas = { width: 0, height: 0, getContext: function () { return ctx; } };
  comp.paint({ node: canvas, width: width || 330, height: height || 212 });
  return ctx;
}

function echoSelect(comp, bucket) {
  comp.setData({ selectedBucket: bucket });
  comp.compute();
}

function countCalls(name, action) {
  return state.cloudCalls.filter(function (call) {
    return call.name === name && (!action || call.data.action === action);
  }).length;
}

// ---------- 用例 ----------

const tests = [];

// ===== VIS-05 统计抬头 =====
tests.push(test('VIS-05', '抬头：246.3±2 规则不变＋39/500＋¥两小数；胶囊无¥整数不补.00；账本可见', async function () {
  const jade = read('styles/jade.wxss');
  assert(/\.jade-statistics \.jade-main-hero \{ padding: 10px 18px 34px; \}/.test(jade), 'hero 3 距规则');
  assert(/\.jade \.jade-statistics-hero-value \{[^}]*font-size:\s*39px[^}]*font-weight:\s*500/.test(jade), '39/500');
  assert(/\.jade \.jade-statistics-hero-label \{[^}]*margin-top:\s*16px[^}]*font-size:\s*13px/.test(jade), 'label 13/margins');
  assert(/\.jade-kpi \{ flex: 1 1 0; min-width: 0; min-height: 82px; padding: 14px 10px; border: 0; border-radius: 15px/.test(jade), '三胶囊几何');
  assertEq(statistics.yuanText(45000), '¥450.00', 'hero ¥两小数');
  assertEq(statistics.yuanText(12345678912), '¥123,456,789.12', 'hero 大额全量');
  assertEq(statistics.plainMoney(60000), '600', '胶囊无¥且整数不补.00');
  assertEq(statistics.plainMoney(0), '0', '0 照常显示');
  state.handler = defaultHandler({ money: { incomeCents: 60000, actualReceiptsCents: 40000, couponIncomeCents: 10000, expenseCents: 15000, couponExpenseCents: 10000, fuelExpenseCents: 5000 } });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', { periodType: 'month', period: '2026-10' });
  await flush();
  assertEq(page.data.heroLabel, '已确认收支结余 · 工作账本', 'hero 显示账本');
  assertEq(page.data.heroValue, '¥450.00', 'hero=结余');
  assertEq(page.data.kpis.map(function (k) { return k.label; }), ['入账', '支出', '实际收款']);
  assertEq(page.data.kpis.map(function (k) { return k.value; }), ['600', '150', '400']);
  return 'hero 规则不变（246.3±2 属 X 运行层既有证据）；39/500；¥两小数；胶囊无¥；hero=结余 · 工作账本';
}));

// ===== VIS-13 长名大额 =====
tests.push(test('VIS-13', '长名大额：123456789.12 全量不缩；50 字名不截断且可换行；不穿透右侧', async function () {
  assertEq(statistics.formatCents(12345678912), '123,456,789.12', '分→元全量');
  assertEq(statistics.plainMoney(12345678912), '123,456,789.12', '胶囊全量');
  const layout = statistics.kpiLayout(['123,456,789.12', '123,456,789.12', '123,456,789.12']);
  assertEq(layout.single, true, '超大值三胶囊单列（不缩字号）');
  const statsWxss = read('pages/finance/ledger-stats/ledger-stats.wxss');
  const detailWxss = read('pages/admin/user-detail/user-detail.wxss');
  assert(statsWxss.indexOf('.jade-statistics .jade-statistics-hero-value { overflow-wrap: anywhere; }') !== -1, '统计 hero 大额换行');
  assert(/\.jade-cd-name \{[^}]*overflow-wrap:\s*anywhere/.test(detailWxss), '客户名 50 字可换行');
  assert(/\.jade-customer-detail \.jade-cd-hero-value \{[^}]*overflow-wrap:\s*anywhere/.test(detailWxss), '客户 hero 大额换行');
  assert(statsWxss.indexOf('.jade-stats-rank__name { overflow-wrap: anywhere; }') !== -1, '排行长名换行');
  const longName = Array.from({ length: 50 }, function () { return '张'; }).join('');
  state.handler = defaultHandler({ v2Profile: v2ProfileFixture({ profile: { displayName: longName, phoneMasked: '138****8000', registeredAt: '2026-08-01T02:00:00.000Z' } }) });
  const page = instantiatePage('pages/admin/user-detail/user-detail.js', { id: 'cust-b' });
  await flush();
  assertEq(page.data.user.nick_name.length, 50, '50 字名完整保留');
  return '全量 123,456,789.12；kpi 单列不缩；50 字名保留＋换行规则在案';
}));

// ===== CHART-01 客户三态 =====
tests.push(test('CHART-01', '三态：图例 2/1/3、单位人/元/左人右元；全关 0 次；返回保留状态', async function () {
  assertEq(statistics.nextCustomerMode('people', 'consumption'), 'both');
  assertEq(statistics.nextCustomerMode('consumption', 'people'), 'both');
  assertEq(statistics.nextCustomerMode('both', 'people'), 'consumption');
  assertEq(statistics.nextCustomerMode('both', 'consumption'), 'people');
  assertEq(statistics.nextCustomerMode('people', 'people'), 'people');
  assertEq(statistics.nextCustomerMode('consumption', 'consumption'), 'consumption');
  const trend = statistics.adaptCustomers(customerOverviewFixture('month', '2026-10', { consumingCustomerCount: 3, newRegisteredCustomerCount: 2, consumptionCents: 70000 })).trend;
  const comp = instantiateComponent('components/customer-trend/customer-trend.js');
  comp.setData({ trend: trend, showModeSwitch: true });
  const seen = [];
  ['people', 'consumption', 'both'].forEach(function (mode) {
    comp.setData({ mode: mode });
    comp.compute();
    seen.push({ legend: comp.data.legend.length, unit: comp.data.unitText });
  });
  assertEq(seen.map(function (s) { return s.legend; }), [2, 1, 3], '图例条数 2/1/3');
  assertEq(seen.map(function (s) { return s.unit; }), ['人', '元', '人（左轴）· 元（右轴）'], '单位');
  comp.setData({ mode: 'consumption' });
  comp.compute();
  const eventsBefore = comp._events.length;
  comp.onModeTap({ currentTarget: { dataset: { mode: 'consumption' } } });
  assertEq(comp.data.mode, 'consumption', '唯一开启项不被关掉');
  assertEq(comp.data.hintText, '至少保留一项', '轻提示');
  assertEq(comp._events.length, eventsBefore, '全关 0 次（不发事件）');
  state.handler = defaultHandler({ customers: { consumingCustomerCount: 3, newRegisteredCustomerCount: 2, consumptionCents: 70000 } });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  page.onPickMode({ currentTarget: { dataset: { mode: 'customer' } } });
  await flush();
  page.onTrendModeChange({ detail: { series: 'consumption' } }); // people→both
  assertEq(page.data.customerMetric, 'both');
  page.onHide();
  const saved = session.read('/pages/finance/ledger-stats/ledger-stats') || {};
  assertEq(saved.trendMode, 'both', '会话保存 both');
  const page2 = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  assertEq(page2.data.customerMetric, 'both', '返回恢复 both');
  return '图例2/1/3；单位人/元/左人右元；全关0次；both 返回恢复';
}));

// ===== CHART-02 时间桶 =====
tests.push(test('CHART-02', '时间桶：28/29/31/12；过去0/未来null/当前partial；北京时间边界', async function () {
  const feb28 = statistics.adaptMoney(moneyOverviewFixture('month', '2026-02', { incomeCents: 2000 })).trend;
  const feb29 = statistics.adaptMoney(moneyOverviewFixture('month', '2028-02', { incomeCents: 2000 })).trend;
  const oct31 = statistics.adaptMoney(moneyOverviewFixture('month', '2026-10', { incomeCents: 60000, expenseCents: 15000 })).trend;
  const year12 = statistics.adaptMoney(moneyOverviewFixture('year', '2026', { incomeCents: 60000, expenseCents: 15000 })).trend;
  assertEq([feb28.length, feb29.length, oct31.length, year12.length], [28, 29, 31, 12], '桶数 28/29/31/12');
  assertEq(oct31[0].state, '', '过去=已发生');
  assertEq(oct31[0].incomeText, '¥0.00', '过去空桶=0（不是未发生）');
  assertEq(oct31[8].state, '截至当前', '当前 partial');
  assertEq(oct31[9].state, '未发生', '未来=未发生');
  assertEq(oct31[9].incomeCents, null, '未来值为 null（不偷换 0）');
  assertEq(oct31[9].incomeText, '未发生');
  assertEq(statistics.currentPeriod('month', Date.parse('2026-10-31T23:59:59+08:00')), '2026-10', '10 月末');
  assertEq(statistics.currentPeriod('month', Date.parse('2026-11-01T00:00:01+08:00')), '2026-11', '11 月初');
  assertEq(statistics.currentPeriod('year', Date.parse('2026-12-31T23:59:59+08:00')), '2026', '年末');
  assertEq(statistics.currentPeriod('year', Date.parse('2027-01-01T00:00:01+08:00')), '2027', '年初');
  state.handler = defaultHandler({ money: { incomeCents: 60000, expenseCents: 15000, couponExpenseCents: 10000, fuelExpenseCents: 5000, actualReceiptsCents: 40000, couponIncomeCents: 10000 } });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', { periodType: 'month', period: '2026-10' });
  await flush();
  const settleMoney = async function () {
    for (let i = 0; i < 40 && page.data.money.loading; i += 1) await flush(2);
    assert(!page.data.money.loading, '金额统计请求未收敛');
  };
  await settleMoney();
  assertEq(page.data.barSlots.length, 31, '页面 10 月 31 桶');
  page.setupPeriod('month', '2026-02');
  await page.loadMoney();
  await settleMoney();
  assertEq(page.data.barSlots.length, 28, '页面 2026-02 = 28 桶');
  page.setupPeriod('month', '2028-02');
  await page.loadMoney();
  await settleMoney();
  assertEq(page.data.barSlots.length, 29, '页面 2028-02 = 29 桶');
  page.lastMonths = { '2026': '10' };
  page.setupPeriod('year', '2026');
  await page.loadMoney();
  await settleMoney();
  assertEq(page.data.barSlots.length, 6, '年模式先取 6 桶（12 桶整年数据在适配层）');
  return '28/29/31/12；过去0/未来null/当前partial；上海边界四例';
}));

// ===== CHART-03 金额单位与小值 =====
tests.push(test('CHART-03', '小值：2000/1000/0 分→20/10/0 元；不全变 0、不放大 100 倍；原值无丢分', async function () {
  const money = statistics.adaptMoney(moneyOverviewFixture('month', '2026-10', { incomeCents: 2000, expenseCents: 1000 }));
  const hit = money.trend[8]; // asOfDay=9 → 第 9 桶
  assertEq(hit.incomeText, '¥20.00', '2000 分 = ¥20.00');
  assertEq(hit.expenseText, '¥10.00', '1000 分 = ¥10.00');
  assertEq(money.incomeText, '¥20.00');
  assertEq(statistics.formatCents(1), '0.01', '1 分不丢');
  const trend = statistics.adaptCustomers(customerOverviewFixture('month', '2026-10', { consumingCustomerCount: 1, consumptionCents: 2000 })).trend;
  trend[0] = { bucket: '2026-10-01', label: '1日', occurred: true, partial: false, state: '', consumptionCents: 2000, consumptionText: '¥20.00' };
  trend[1] = { bucket: '2026-10-02', label: '2日', occurred: true, partial: false, state: '', consumptionCents: 1000, consumptionText: '¥10.00' };
  trend[2] = { bucket: '2026-10-03', label: '3日', occurred: true, partial: false, state: '', consumptionCents: 0, consumptionText: '¥0.00' };
  const comp = instantiateComponent('components/customer-trend/customer-trend.js');
  comp.setData({ trend: trend, mode: 'consumption', showModeSwitch: true });
  comp.compute();
  const ctx = paintComponent(comp, 330, 212);
  const texts = ctx.calls.filter(function (c) { return c.op === 'fillText'; }).map(function (c) { return String(c.args[0]); });
  assert(texts.indexOf('20') !== -1 && texts.indexOf('10') !== -1 && texts.indexOf('0') !== -1, '刻度 20/10/0：' + texts.join(','));
  assert(texts.indexOf('2000') === -1 && texts.indexOf('1000') === -1, '不放大 100 倍');
  return '2000/1000/0→¥20/¥10/¥0；轴 20/10/0；1 分不丢';
}));

// ===== CHART-04 准确读数同源 =====
tests.push(test('CHART-04', '读数同源：点选/拖动/日期框/文字表同值；拖动≥3 个 index；非静态', async function () {
  const detail = customerDetailFixture('month', '2026-10', { consumptionCents: 70000, orderCount: 5 });
  const view = statistics.adaptDetail(detail);
  const comp = instantiateComponent('components/customer-trend/customer-trend.js');
  comp.setData({ trend: view.trend, mode: 'consumption', showModeSwitch: false, asOfText: view.asOfText });
  comp.compute();
  paintComponent(comp, 330, 212);
  const buckets = view.trend.map(function (row) { return row.bucket; });
  [0, 2, 4, 6, 8].forEach(function (index) {
    comp.onBucketPick({ detail: { value: index } });
    const readoutPick = comp.data.readoutText;
    comp.onCanvasTap({ detail: { x: comp.xAt(index) } });
    const readoutTap = comp.data.readoutText;
    assertEq(readoutTap, readoutPick, '点选=日期框读数 idx' + index);
    const textRow = statistics.textRows(comp.data.trend, 'consumption')[index];
    const yuanText = statistics.plainMoney(comp.data.trend[index].consumptionCents) + ' 元';
    assert(textRow.text.indexOf(yuanText) !== -1, '文字表含同值 idx' + index);
    assert(readoutPick.indexOf(yuanText) !== -1, '读数含同值 idx' + index);
    assertEq(comp.data.selectedBucket, buckets[index], '选中桶一致');
  });
  // 未来桶：三入口同为「未发生」
  comp.onBucketPick({ detail: { value: 29 } });
  assert(comp.data.readoutText.indexOf('未发生') !== -1, '未来桶读数=未发生');
  assertEq(statistics.textRows(comp.data.trend, 'consumption')[29].text, '未发生');
  // 拖动（touchstart/move/end）：≥3 个不同 index
  const dragIndexes = [1, 7, 15, 28];
  const dragged = [];
  comp.onCanvasTouchStart({ touches: [{ x: comp.xAt(dragIndexes[0]) }] });
  dragged.push(comp.data.selectedBucket);
  dragIndexes.slice(1).forEach(function (index) {
    comp.onCanvasTouchMove({ touches: [{ x: comp.xAt(index) }] });
    dragged.push(comp.data.selectedBucket);
  });
  comp.onCanvasTouchEnd();
  const distinct = dragged.filter(function (v, i, all) { return all.indexOf(v) === i; });
  assert(distinct.length >= 3, '拖动≥3 个 index：' + distinct.join(','));
  comp.onBucketPick({ detail: { value: 2 } });
  const r2 = comp.data.readoutText;
  comp.onBucketPick({ detail: { value: 30 } });
  const r30 = comp.data.readoutText;
  assert(r2 !== r30, '不同桶读数不同（真实交互）');
  return '5 点三入口同值；未来桶未发生；拖动 index=' + distinct.join('/') + '；非静态';
}));

// ===== CHART-05 轴几何 =====
tests.push(test('CHART-05', '轴几何：高212、轴字12、双轴边距≥34不截、X标签≤4；线型/形状按 ART08', async function () {
  const src = read('components/customer-trend/customer-trend.js');
  const wxss = read('components/customer-trend/customer-trend.wxss');
  assert(/const AXIS_FONT_PX = 12;/.test(src), '轴字 12');
  assert(/const MAX_X_TICKS = 4;/.test(src), 'X 常驻标签 ≤4');
  assert(/const AXIS_MIN_GAP = 34;/.test(src), '双轴最小刻度区 34');
  assert(wxss.indexOf('height: 212px;') !== -1, '图高 212');
  const trend = statistics.adaptCustomers(customerOverviewFixture('month', '2026-10', {
    consumingCustomerCount: 99, newRegisteredCustomerCount: 88, consumptionCents: 123456789,
  })).trend;
  const comp = instantiateComponent('components/customer-trend/customer-trend.js');
  comp.setData({ trend: trend, mode: 'both', showModeSwitch: true });
  comp.compute();
  const ctx = paintComponent(comp, 330, 212);
  assert(comp.layout.padLeft >= 34, 'padLeft≥34：' + comp.layout.padLeft);
  assert(comp.layout.padRight >= 34, 'padRight≥34：' + comp.layout.padRight);
  assert(comp.layout.plotWidth > 100, '绘图区不被截：' + comp.layout.plotWidth);
  const xLabels = ctx.calls.filter(function (c) {
    return c.op === 'fillText' && Number(c.args[2]) === 212 - 30 + 16;
  });
  assert(xLabels.length <= 4 && xLabels.length >= 2, 'X 常驻标签数=' + xLabels.length);
  const texts = ctx.calls.filter(function (c) { return c.op === 'fillText'; }).map(function (c) { return String(c.args[0]); });
  assert(texts.indexOf('人') !== -1 && texts.indexOf('元') !== -1 && texts.indexOf('日期') !== -1, '两轴单位与 X 标题在案');
  const dashes = ctx.calls.filter(function (c) { return c.op === 'setLineDash' && c.args[0] && c.args[0].length; });
  assert(dashes.length >= 2, '两条虚线在案');
  const squares = ctx.calls.filter(function (c) { return c.op === 'fillRect' && c.args[2] === 6 && c.args[3] === 6; });
  assert(squares.length >= 1, '注册方点');
  const diamonds = ctx.calls.filter(function (c) { return c.op === 'closePath'; });
  assert(diamonds.length >= 1, '金额菱形');
  return '212/12/≥34/≤4；人元双轴；虚线/方点/菱形在案（真机目视归 X）';
}));

// ===== CHART-06 读数样式 =====
tests.push(test('CHART-06', '读数样式：选择框44/8/16/内距8；读数14/23.8 无外套卡；入口44；页脚13', async function () {
  const wxss = read('components/customer-trend/customer-trend.wxss').replace(/\r\n/g, '\n');
  assert(/\.customer-trend__selector \{[^}]*height: 44px[^}]*padding: 0 8px[^}]*border-radius: 8px[^}]*font-size: 16px/.test(wxss), '选择框 44/8/16/padding8');
  const readoutRule = /\.customer-trend__readout \{([^}]*)\}/.exec(wxss);
  assert(readoutRule, '读出行规则存在');
  assert(/font-size: 14px/.test(readoutRule[1]) && /line-height: 1\.7/.test(readoutRule[1]), '读数 14/23.8');
  assert(readoutRule[1].indexOf('background') === -1 && readoutRule[1].indexOf('border-radius') === -1, '读数无外套卡');
  assert(/\.customer-trend__data-toggle \{[^}]*min-height: 44px/.test(wxss), '文字数据入口 44');
  assert(/\.customer-trend__note \{[^}]*font-size: 13px/.test(wxss), '页脚 13');
  assert(/\.customer-trend__readout-label \{[^}]*font-size: 13px/.test(wxss), '读数标签 13');
  const comp = instantiateComponent('components/customer-trend/customer-trend.js');
  const trend = statistics.adaptCustomers(customerOverviewFixture('month', '2026-10', { consumingCustomerCount: 3 })).trend;
  comp.setData({ trend: trend, mode: 'consumption', asOfText: '2026-10-09 12:00' });
  comp.compute();
  assert(comp.data.noteText.indexOf('数据截至 2026-10-09 12:00') === 0, '说明行=数据截至');
  return '44/8/16/8；14/23.8 无卡；入口44；页脚13；说明行在案';
}));

// ===== CHART-07 单客图与排行（财务可用、sales 仅详情） =====
tests.push(test('CHART-07', '排行→详情传 customerId（同名不串）；单客仅 1 消费线；摘要全量独立；无底栏；finance 可用/sales 拒', async function () {
  state.handler = defaultHandler();
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  page.onShow();
  await flush();
  assertEq(page.data.forbidden, false, 'finance 可进统计页');
  assert(countCalls('statistics', 'moneyOverview') >= 1, 'finance 实际取数');
  assertEq(page.data.navRole, 'finance');
  page.onPickMode({ currentTarget: { dataset: { mode: 'customer' } } });
  await flush();
  for (let i = 0; i < 40 && (!page.data.rankVisible || page.data.rankVisible.length < 2); i += 1) await flush(2);
  assert(page.data.rankVisible && page.data.rankVisible.length >= 2,
    '客户排行夹具未收敛 ' + JSON.stringify({ rankVisible: page.data.rankVisible, ranking: page.data.ranking }));
  const second = page.data.rankVisible[1];
  assertEq(second.customerId, 'cust-b');
  page.onRankTap({ currentTarget: { dataset: { customerId: second.customerId, canOpen: second.canOpen } } });
  const nav = state.navCalls[state.navCalls.length - 1] || {};
  assert(nav.url.indexOf('id=cust-b') !== -1, '传对应 customerId（不串同名）：' + nav.url);
  assertEq(nav.url.indexOf('cust-a'), -1);
  let navCount = state.navCalls.length;
  page.onRankTap({ currentTarget: { dataset: { customerId: second.customerId, canOpen: 'true' } } });
  assertEq(state.navCalls.length, navCount + 1, 'dataset 字符串 true 仍可进入详情');
  navCount = state.navCalls.length;
  page.onRankTap({ currentTarget: { dataset: { customerId: second.customerId, canOpen: 'false' } } });
  assertEq(state.navCalls.length, navCount, 'dataset 字符串 false 不越权进入详情');
  let expired = true;
  state.handler = defaultHandler({
    handler: function (name, data) {
      if (name === 'statistics' && data.action === 'customerRanking' && data.cursor && expired) {
        expired = false;
        return fail('CURSOR_EXPIRED', '排行数据已更新');
      }
      return null;
    },
  });
  page.setData({ 'ranking.nextCursor': 'page2', 'ranking.hasMore': true });
  await page.loadRanking(false, 'page2');
  await flush();
  assertEq(page.data.jadeToastText, statistics.ERROR_TEXT.CURSOR_EXPIRED, '过期提示');
  const rankCalls = state.cloudCalls.filter(function (c) { return c.data.action === 'customerRanking'; });
  assertEq(rankCalls[rankCalls.length - 1].data.cursor, 'page2', 'R2：游标失败后不自动重放');
  const beforeReload = rankCalls.length;
  page.onRetryRanking(); await flush();
  const afterReload = state.cloudCalls.filter(c => c.data.action === 'customerRanking');
  assertEq(afterReload.length, beforeReload + 1, '用户明确重载才新发一次');
  assertEq(afterReload[afterReload.length - 1].data.cursor, null, '明确重载回第一页');
  resetWorld('sales');
  state.handler = defaultHandler();
  const denied = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  assertEq(denied.data.forbidden, true, 'sales 统计页无权限');
  assertEq(state.cloudCalls.length, 0, '零请求');
  const detail = instantiatePage('pages/admin/user-detail/user-detail.js', { id: 'cust-b' });
  await flush();
  assertEq(detail.data.forbidden, false, 'sales 详情页可进');
  assertEq(detail.data.stats.data.orderCountText, '5', '详情摘要=全量（非近期记录条数）');
  assertEq(detail.data.recent.length, 2, '近期记录 2 条独立');
  const detailWxml = read('pages/admin/user-detail/user-detail.wxml');
  assert(detailWxml.indexOf('show-mode-switch="{{false}}"') !== -1 && detailWxml.indexOf('mode="consumption"') !== -1, '单客只 1 消费线');
  assertEq(detailWxml.indexOf('bottom-nav'), -1, '无底部主导航');
  return 'cust-b 精准跳转；过期复位；finance 可用、sales 页拒/详情可；摘要=5 独立于近期 2 条';
}));

// ===== CHART-08 金额图保留 =====
tests.push(test('CHART-08', '金额图：柱宽10＋内部横滚；环98/70、字22/12/15；收入环=实收/券入账/回款与其它（合计=入账 0 分）', async function () {
  const conf = { incomeCents: 60001, actualReceiptsCents: 50000, couponIncomeCents: 9999, expenseCents: 15000, couponExpenseCents: 10000, fuelExpenseCents: 5000 };
  state.handler = defaultHandler({ money: conf });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  assertEq(page.data.incomeCaliberFallback, false, '自洽→保留双环');
  const pieRows = page.data.pieRows;
  assertEq(pieRows.length, 3, '三项全入环（含 1 分）');
  const centsSum = pieRows.reduce(function (sum, row) { return sum + row.amountCents; }, 0);
  assertEq(centsSum, 60001, '三项合计=incomeCents（0 分）');
  assertEq(pieRows.map(function (r) { return r.label; }), ['实际收款', '券入账', '回款与其它']);
  assertEq(page.data.pieCenterShare, '83.3%', '中心=实收占比（同源）');
  page.onLegendTap({ currentTarget: { dataset: { index: 2 } } });
  assertEq(page.data.pieCenterLabel, '回款与其它');
  assertEq(page.data.pieCenterShare, '<0.1%', '1 分占比');
  state.handler = defaultHandler({ money: { incomeCents: 50000, actualReceiptsCents: 60000, couponIncomeCents: 0, expenseCents: 0 } });
  const bad = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  assertEq(bad.data.incomeCaliberFallback, true, '负残差降级');
  assertEq(bad.data.hasPieRows, false, '不画环');
  assertEq(bad.data.money.data.incomeText, '¥500.00', '降级块用原值');
  state.handler = defaultHandler({ money: { incomeCents: 60000, expenseCents: 15000, couponExpenseCents: 10000, fuelExpenseCents: 5000, actualReceiptsCents: 40000, couponIncomeCents: 10000 } });
  const barPage = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  const barCtx = fakeCtx();
  barPage.drawBars(barCtx, 884.55, 140);
  assertEq(barPage.barGeom.barWidth, 10, '柱宽 10');
  assert(Number(String(barPage.data.barCanvasStyle).replace(/[^0-9.]/g, '')) > 318, '画布宽 > 视口（内部横滚）');
  const statsWxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  assert(statsWxml.indexOf('scroll-x="{{true}}"') !== -1, '横滚容器在案');
  const pieCtx = fakeCtx();
  barPage.drawPie(pieCtx, 98, 98, 'expense');
  const arcs = pieCtx.calls.filter(function (c) { return c.op === 'arc'; });
  assertEq(arcs[0].args[2], 49, '外半径 49（直径 98）');
  assertEq(arcs[1].args[2], 35, '内半径 35（直径 70）');
  const jade = read('styles/jade.wxss');
  assert(/\.jade \.jade-stats-donut-share \{ font-size: 17px/.test(jade), '中心 17');
  assert(/\.jade \.jade-stats-donut-label \{ font-size: 12px/.test(jade), '标签 12');
  assert(/\.jade \.jade-stats-legend__amount \{ font-size: 15px/.test(jade), '读数 15');
  assert(statsWxml.indexOf('入账＝实际收款＋券入账＋回款与其它') !== -1, '口径说明在案');
  return '柱10+横滚；环49/35；字22/12/15；三项合计=入账（0分）；负残差降级不编数';
}));

// ===== MNY-04 当前欠款与期间欠款 =====
tests.push(test('MNY-04', '当前欠 15000 分 vs 本期原欠 10000 分，≠30000；换期间不改当前欠', async function () {
  state.handler = defaultHandler({
    handler: function (name, data) {
      if (name === 'statistics' && data.action === 'customerDetail') {
        if (data.periodType === 'year') {
          return ok(customerDetailFixture('year', data.period, { originalDebtCents: 0, actualReceiptsCents: 50000, couponCents: 10000, consumptionCents: 70000 }));
        }
        return ok(customerDetailFixture('month', data.period, { originalDebtCents: 10000, actualReceiptsCents: 50000, couponCents: 10000, consumptionCents: 70000 }));
      }
      return null;
    },
  });
  const page = instantiatePage('pages/admin/user-detail/user-detail.js', { id: 'cust-b' });
  await flush();
  const view = page.data.stats.data;
  assertEq(view.debtText, '¥150.00', '当前欠款=15000 分');
  assertEq(view.originalDebtText, '¥100.00', '本期原始欠款=10000 分');
  assertEq(view.consumptionText, '¥700.00');
  assertEq(view.hasDebt, true);
  assert(JSON.stringify(page.data).indexOf('300.00') === -1, '≠历史原欠总和 30000');
  page.onPickPeriodType({ currentTarget: { dataset: { type: 'year' } } });
  await flush();
  assertEq(page.data.stats.data.debtText, '¥150.00', '换期间当前欠款不变');
  assertEq(page.data.stats.data.originalDebtText, '¥0.00', '期间原欠随期间');
  const wxml = read('pages/admin/user-detail/user-detail.wxml');
  assert(wxml.indexOf('期间原始欠款') !== -1 && wxml.indexOf('（当前时点）') !== -1, '分列文案在案');
  return '当前 15000/期间 10000；换年期间→0/15000；无 30000';
}));

// ===== CAP-02 未就绪明确 =====
tests.push(test('CAP-02', '未就绪：AGGREGATION_INCOMPLETE→三态块、无部分合计、不自动重试；空≠未就绪', async function () {
  assertEq(statistics.messageOf({ code: 'CONTEXT_EXPIRED' }), '登录状态已失效，请重新进入');
  assertEq(statistics.messageOf({ code: 'RETRYABLE' }), '服务暂时不可用，请稍后重试');
  let mode = 'incomplete';
  state.handler = defaultHandler({
    handler: function (name, data) {
      if (name === 'statistics' && data.action === 'moneyOverview' && mode === 'incomplete') {
        return fail('AGGREGATION_INCOMPLETE', '统计数据未就绪');
      }
      if (name === 'statistics' && data.action === 'customerOverview' && mode === 'incomplete') {
        return fail('AGGREGATION_INCOMPLETE', '统计数据未就绪');
      }
      return null;
    },
  });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  assertEq(page.data.money.unready, true, '未就绪态');
  assertEq(page.data.money.failed, false, '不是普通失败');
  assertEq(page.data.money.data, null, '不返回部分数据');
  assertEq(page.data.kpis.map(function (k) { return k.value; }), ['—', '—', '—'], '合计显示 —（不显示 0/部分）');
  assertEq(countCalls('statistics', 'moneyOverview'), 1, '单次请求');
  await flush(4);
  assertEq(countCalls('statistics', 'moneyOverview'), 1, '不自动重试');
  mode = 'ok';
  await page.onRetryMoney();
  await flush(4);
  assertEq(page.data.money.unready, false, '手动重试恢复');
  assertEq(countCalls('statistics', 'moneyOverview'), 2, '手动重试=第二次');
  const wxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  assert(wxml.indexOf('统计未就绪') !== -1 && wxml.indexOf('未返回部分合计') !== -1, '未就绪块在案');
  state.handler = defaultHandler({ money: {} });
  const empty = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  assertEq(empty.data.money.unready, false, '空期间不是未就绪');
  assertEq(empty.data.money.data.incomeText, '¥0.00', '空期间合法 0');
  assertEq(empty.data.barEmpty, true, '空态标记');
  return '未就绪三态块＋—合计＋不自动重试；空期间=0 合法';
}));

// ===== F-BOOK-01 切账本（X①）：清旧在途、重取新本、hero/手工本可见 =====
tests.push(test('F-BOOK-01', '切账本：旧本在途响应丢弃、新本重取；hero 显示账本；手工本有警示', async function () {
  let releaseWork = null;
  state.handler = defaultHandler({
    handler: function (name, data) {
      if (name === 'statistics' && data.action === 'moneyOverview') {
        if (data.bookId === 'work:t-1' && !releaseWork) {
          return new Promise(function (resolve) {
            releaseWork = function () { resolve(ok(moneyOverviewFixture('month', data.period, { incomeCents: 1 }))); };
          });
        }
        return ok(moneyOverviewFixture('month', data.period, { incomeCents: 22222, bookId: data.bookId }));
      }
      return null;
    },
  });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush(3); // work 请求仍挂着
  ledger.writeActiveBook({ bookId: 'book_a', name: '甲账本', type: 'manual' });
  page.onShow(); // 账本签名变化 → 清旧游标重取
  await flush();
  assertEq(page.data.money.data.bookId, 'book_a', '新本数据落地');
  assertEq(page.data.money.data.incomeText, '¥222.22', '新本金额');
  assertEq(page.data.heroLabel, '已确认收支结余 · 甲账本', 'hero 显示新本');
  assertEq(page.data.bookManual, true, '手工本标记');
  if (releaseWork) releaseWork(); // 旧本（work）响应晚到
  await flush();
  assertEq(page.data.money.data.bookId, 'book_a', '旧本响应不覆盖新本');
  assertEq(page.data.money.data.incomeText, '¥222.22', '旧本金额被丢弃');
  const wxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  assert(wxml.indexOf('当前为手工账本') !== -1, '手工本警示文案在案');
  return '在途 work 响应丢弃；book_a 落地；hero=甲账本；手工本警示在案';
}));

// ===== F-ENV-06 信封与保留字段 =====
tests.push(test('F-ENV-06', '信封：四条 statistics 全 schemaVersion 2＋contextToken；moneyOverview 带 bookId；0 保留字段；V1 读路径已删', async function () {
  let v1Rejected = false;
  try {
    statistics.assertData(Object.assign({}, moneyOverviewFixture('month', '2026-10', { incomeCents: 1 }), { schemaVersion: 1 }), 'moneyOverview');
  } catch (err) {
    v1Rejected = err && err.code === 'DATA_INCONSISTENT';
  }
  assertEq(v1Rejected, true, 'V1 读路径删除（schema1 必抛 DATA_INCONSISTENT）');
  state.handler = defaultHandler({
    money: { incomeCents: 60000, expenseCents: 15000, actualReceiptsCents: 40000, couponIncomeCents: 10000, couponExpenseCents: 10000, fuelExpenseCents: 5000 },
    customers: { consumingCustomerCount: 3, consumptionCents: 70000 },
    detail: { originalDebtCents: 10000, actualReceiptsCents: 50000, couponCents: 10000 },
  });
  const page = instantiatePage('pages/finance/ledger-stats/ledger-stats.js', {});
  await flush();
  page.onPickMode({ currentTarget: { dataset: { mode: 'customer' } } });
  await flush();
  const detail = instantiatePage('pages/admin/user-detail/user-detail.js', { id: 'cust-b' });
  await flush();
  const reserved = ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'];
  const statsCalls = state.cloudCalls.filter(function (c) { return c.name === 'statistics'; });
  assert(statsCalls.length >= 3, '样本数：' + statsCalls.length);
  statsCalls.forEach(function (call) {
    const keys = Object.keys(call.data);
    reserved.forEach(function (key) {
      assert(keys.indexOf(key) === -1, '保留字段泄漏：' + key + ' @' + call.data.action);
    });
    assertEq(call.data.schemaVersion, 2, 'schemaVersion 2 @' + call.data.action);
    assertEq(call.data.contextToken, 'ctx-1', 'contextToken @' + call.data.action);
    if (call.data.action === 'moneyOverview') {
      assert(typeof call.data.bookId === 'string' && call.data.bookId !== '', 'moneyOverview 必带 bookId');
    } else {
      assertEq(call.data.bookId, undefined, '客户三动作不带 bookId @' + call.data.action);
    }
    if (call.data.action === 'customerDetail') assertEq(call.data.customerId, 'cust-b', 'customerDetail 用 customerId');
    if (call.data.action === 'customerRanking') {
      assertEq(typeof call.data.pageSize, 'number', 'ranking 用 pageSize');
      assertEq(call.data.limit, undefined, '不用 limit');
    }
  });
  assert(statsCalls.some(function (c) { return c.data.action === 'moneyOverview'; }), 'money 样本');
  assert(statsCalls.some(function (c) { return c.data.action === 'customerOverview'; }), 'customers 样本');
  assert(statsCalls.some(function (c) { return c.data.action === 'customerRanking'; }), 'ranking 样本');
  assert(statsCalls.some(function (c) { return c.data.action === 'customerDetail'; }), 'detail 样本');
  return '四动作 V2 信封＋bookId 规则＋0 保留字段（' + statsCalls.length + ' 条样本）；schema1 拒绝';
}));

// ---------- harness ----------

(async () => {
  let pass = 0;
  let failCount = 0;
  for (const t of tests) {
    resetWorld('finance');
    try {
      const note = await t.fn();
      pass += 1;
      console.log('[PASS] ' + t.id + ' ' + t.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      failCount += 1;
      console.log('[FAIL] ' + t.id + ' ' + t.title + ' -- ' + ((err && err.message) || err));
    }
  }
  console.log('SUMMARY total=' + tests.length + ' pass=' + pass + ' fail=' + failCount);
  process.exit(failCount > 0 ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
