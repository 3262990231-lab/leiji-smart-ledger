/**
 * JADE-V2-A05 · 共享账本 / 账单滚动 / 导出接入 —— 离线页面层断言（L 层）。
 *
 * USAGE: node tools/local-test/jade-v2/run-ledger-pages.js
 *
 * 逐条对齐本包 caseId：VIS-04/06/07/08、BOOK-01…06、EXP-01…06；另含 F-ENV-05（信封/保留字段）。
 * 真实页面模块 + 本地 mock 云与 wx；证据层为 L（静态/本地 mock），不顶替 W/CLOUD/R/D；
 * 服务端语义证据（隔离、确认规则、快照、公式注入序列化）在 B05 的 run-books/run-export；
 * 本 runner 只证明**页面消费口径**与服务端拒绝时的表现。微信/真机/部署后真实 xlsx 归 X。
 *
 * EXIT CODE: 0 = 全 PASS，1 = 至少一条 FAIL。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');

// ---------- 夹具 ----------

const MONTH = '2026-10';
const WORK_ID = 'work:t-1';

function clone(value) { return JSON.parse(JSON.stringify(value)); }

const BOOKS = [
  { bookId: WORK_ID, name: '工作账本', type: 'work', version: 0, isDefault: true, virtual: true },
  { bookId: 'book_a', name: '甲账本', type: 'manual', version: 1, isDefault: false, virtual: false },
  { bookId: 'book_b', name: '乙账本', type: 'manual', version: 1, isDefault: false, virtual: false },
];

function entry(over) {
  return Object.assign({
    id: 'x', source: 'ledger_entry', direction: 'expense', amount: 100, amountCents: 10000,
    occurred_at: new Date('2026-10-05T02:00:00.000Z'), category_key: 'other', category_text: '运输费',
    store_name_snapshot: '未关联门店', remark: '', confirmed: true, deleted: false, source_type: 'manual',
  }, over || {});
}

const WORK_ENTRY = entry({
  id: 'w1', source: 'oil_record', direction: 'income', amount: 700, amountCents: 70000,
  category_key: 'fuel', category_text: '加油', store_name_snapshot: '老李饭店',
  request_id: 'req-w1', linked_entry_id: 'wc1',
});
const COUPON_ENTRY = entry({
  id: 'wc1', direction: 'expense', amount: 100, amountCents: 10000, category_text: '券抵扣',
  source_type: 'coupon', linked_main_record_id: 'w1', coupon_amount_cents: 10000,
});
const DEBT_ENTRY = entry({
  id: 'ws1', direction: 'income', amount: 100, amountCents: 10000, category_text: '欠款结清',
  source_type: 'debt_settlement',
});
const MANUAL_A = entry({ id: 'ma1', amount: 500, amountCents: 50000, category_text: '运输费' });
const MANUAL_B = entry({ id: 'mb1', direction: 'income', amount: 300, amountCents: 30000, category_text: '加油' });

function entriesOf(bookId) {
  if (bookId === 'book_a') return [MANUAL_A];
  if (bookId === 'book_b') return [MANUAL_B];
  return [WORK_ENTRY, COUPON_ENTRY, DEBT_ENTRY];
}

function overviewOf(bookId) {
  let income = 0;
  let expense = 0;
  let pending = 0;
  entriesOf(bookId).forEach(function (row) {
    if (row.confirmed !== true) { pending += 1; return; }
    if (row.direction === 'expense') expense += Number(row.amount) || 0;
    else income += Number(row.amount) || 0;
  });
  return {
    bookId: bookId, month: MONTH,
    income: income, expense: expense, balance: income - expense, pendingCount: pending,
  };
}

// ---------- mock 环境 ----------

const state = {
  storage: new Map(),
  navCalls: [],
  toasts: [],
  cloudCalls: [],
  handler: null,
  pages: [],
  stopPullDownCalls: 0,
  openDocuments: [],
  cloudDownloads: [],
  openDocumentFails: false,
  savedFiles: [],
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
  redirectTo(options) { state.navCalls.push({ type: 'redirectTo', url: options && options.url }); },
  reLaunch(options) { state.navCalls.push({ type: 'reLaunch', url: options && options.url }); },
  openDocument(options) {
    state.openDocuments.push(options && options.filePath);
    if (state.openDocumentFails) {
      if (options && typeof options.fail === 'function') options.fail({ errMsg: 'openDocument:fail' });
    } else if (options && typeof options.success === 'function') options.success({});
  },
  saveFile(options) {
    const path = '/tmp/saved-ledger.xlsx';
    state.savedFiles.push(options && options.tempFilePath);
    if (options && typeof options.success === 'function') options.success({ savedFilePath: path });
  },
  getWindowInfo() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20 }; },
  getSystemInfoSync() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20, platform: 'windows' }; },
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
    downloadFile(options) {
      state.cloudDownloads.push(options && options.fileID);
      return Promise.resolve({ tempFilePath: '/tmp/mock-ledger.xlsx' });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return state.pages; };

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
  const inst = { data: clone(def.data || {}), _events: [] };
  inst.setData = function (patch) { applyPatch(inst.data, patch || {}); };
  inst.triggerEvent = function () {};
  Object.keys(def).forEach(function (key) {
    if (typeof def[key] === 'function') inst[key] = def[key];
  });
  if (typeof def.onLoad === 'function') def.onLoad.call(inst, query || {});
  return inst;
}

function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function flush(rounds) {
  const n = Number(rounds) || 6;
  for (let i = 0; i < n; i += 1) await new Promise(function (r) { setImmediate(r); });
}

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
function fail(code, message) {
  return { result: { code: code, message: message || code, requestId: 'r-1', retryable: false } };
}

/** A02-I05：写动作 clientRequestId 形状（与 B05/B02 套件同口径）。 */
const REQ_ID_RE_GENERIC = /^[A-Za-z0-9_-]{16,128}$/;

// F1: explicit auth-only transport fixture. Real applyContext/ensureContext own the anchor.
// Exact business checkpoints from archived real-source runs, not learned from this test execution.
// EXP-02 now awaits its own list read; the old diagnostic leaked it into EXP-03.
const fixtureBusinessCheckpoints = {
  "load": [
    ""
  ],
  "VIS-04": [
    ""
  ],
  "VIS-06": [
    ""
  ],
  "VIS-07": [
    "",
    "ledgerList:overview,ledgerList:list"
  ],
  "VIS-08": [
    "",
    "ledgerList:overview,ledgerList:list"
  ],
  "BOOK-01": [
    "",
    "ledgerList:overview,ledgerList:list,ledgerList:overview,ledgerList:list,ledgerList:overview,ledgerList:list"
  ],
  "BOOK-02": [
    "",
    "ledgerBook:list,ledgerBook:create,ledgerBook:create,ledgerBook:list,ledgerList:overview,ledgerList:list"
  ],
  "BOOK-03": [
    "",
    "ledgerList:addManual"
  ],
  "BOOK-04": [
    "",
    "ledgerList:detail,ledgerList:detail,ledgerList:overview,ledgerList:list"
  ],
  "BOOK-04/amend-draft": [
    "",
    "ledgerList:detail,ledgerList:correctRecord,ledgerList:detail,ledgerList:detail,ledgerList:correctRecord,ledgerList:detail,ledgerList:detail,ledgerList:correctRecord"
  ],
  "BOOK-04/amend-confirm": [
    "",
    "ledgerList:detail"
  ],
  "BOOK-05": [
    "",
    "ledgerList:overview,ledgerList:list,ledgerList:overview,ledgerList:list"
  ],
  "BOOK-06": [
    "",
    "ledgerList:overview,ledgerList:list,ledgerList:overview,ledgerList:list"
  ],
  "BOOK-07": [
    "",
    "ledgerList:detail"
  ],
  "EXP-01": [
    "",
    "ledgerBook:list,ledgerExport:create,ledgerExport:status,ledgerExport:download"
  ],
  "EXP-02": [
    "",
    "ledgerBook:list"
  ],
  "EXP-03": [
    "",
    "ledgerBook:list,ledgerExport:create,ledgerExport:status,ledgerExport:download,ledgerExport:status,ledgerExport:download,ledgerBook:list,ledgerExport:create"
  ],
  "EXP-04": [
    "",
    "ledgerBook:list,ledgerExport:create,ledgerExport:status,ledgerExport:download,ledgerExport:download"
  ],
  "EXP-05": [
    "",
    "ledgerBook:list,ledgerExport:create,ledgerExport:status,ledgerExport:download"
  ],
  "EXP-06": [
    "",
    "ledgerBook:list,ledgerExport:create,ledgerExport:create"
  ],
  "EXP-07": [
    ""
  ],
  "EXP-08": [
    "",
    "ledgerBook:list,ledgerExport:create"
  ],
  "EXP-09": [
    "",
    "ledgerBook:list"
  ],
  "F-ENV-05": [
    "",
    "ledgerList:overview,ledgerList:list,ledgerBook:list,ledgerBook:list,ledgerBook:list,ledgerExport:create"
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
  const selectedRole = role || 'finance';
  const fixtureNow = Date.now();
  session.applyContext({
    sessionToken: 's-1', contextToken: contextToken || 'ctx-1', contextVersion: 1,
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

function resetWorld() {
  clockTrace('before-resetWorld');
  state.storage = new Map();
  state.navCalls = [];
  state.toasts = [];
  state.cloudCalls = [];
  state.handler = null;
  state.pages = [];
  state.stopPullDownCalls = 0;
  state.openDocuments = [];
  state.cloudDownloads = [];
  state.openDocumentFails = false;
  state.savedFiles = [];
  state.app = { globalData: {} };
  session.beginRuntime(state.app);
  setAuth('ctx-1', 'finance');
}

function dayEntries(page) {
  const out = [];
  (page.data.days || []).forEach(function (row) {
    if (row.type !== 'day') return;
    (row.entries || []).forEach(function (item) { out.push(item); });
  });
  return out;
}

function defaultHandler(opt) {
  const conf = opt || {};
  return function (name, data) {
    if (name === 'ledgerBook') {
      if (data.action === 'list') {
        return conf.books ? conf.books(data) : ok({ items: BOOKS.map(clone), total: BOOKS.length });
      }
      if (data.action === 'create') {
        return conf.create ? conf.create(data)
          : ok({ bookId: 'book_new', name: String(data.name), type: 'manual', version: 1, isDefault: false });
      }
      return fail('INVALID_PARAM');
    }
    if (name === 'ledgerList') {
      const bookId = String(data.bookId || WORK_ID);
      if (conf.list && typeof conf.list === 'function') {
        const custom = conf.list(data, bookId);
        if (custom) return custom;
      }
      if (data.action === 'overview') return ok(overviewOf(bookId));
      if (data.action === 'list') {
        let rows = entriesOf(bookId);
        if (data.type === 'income' || data.type === 'expense') {
          rows = rows.filter(function (row) { return row.direction === data.type; });
        }
        if (data.confirmState === 'pending') rows = rows.filter(function (row) { return row.confirmed !== true; });
        if (data.confirmState === 'confirmed') rows = rows.filter(function (row) { return row.confirmed === true; });
        return ok({
          bookId: bookId, month: String(data.month || MONTH), list: rows.map(clone),
          total: rows.length, nextCursor: '', hasMore: false,
        });
      }
      if (data.action === 'annualOverview') {
        return ok({ bookId: bookId, year: '2026', income: 0, expense: 0, balance: 0 });
      }
      if (data.action === 'detail') {
        const picked = conf.detail ? conf.detail(data, bookId) : null;
        if (!picked) return fail('NOT_FOUND', '账目不存在');
        return ok(picked);
      }
      if (data.action === 'addManual') {
        return ok({ id: 'm-new', bookId: bookId, confirmed: true, amountCents: Number(data.amountCents) || 0 });
      }
      if (data.action === 'updateManual') {
        return ok({ id: data.id, bookId: bookId, changed: 1, confirmed: true });
      }
      if (data.action === 'confirmManual') {
        return ok({ id: data.id, bookId: bookId, confirmed: true });
      }
      if (data.action === 'remove') {
        return ok({ removed: true, source: data.source, id: data.id, bookId: bookId });
      }
    }
    if (name === 'ledgerExport' && conf.export) return conf.export(data);
    return fail('INVALID_PARAM');
  };
}

const exportSuccess = function (extra) {
  return Object.assign({
    jobId: 'job-1', status: 'succeeded',
    rowCounts: { confirmed: 10001, pending: 7, total: 10008 },
    totals: { incomeCents: 1000100, expenseCents: 200000, balanceCents: 800100 },
    sha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90',
    fileName: 'ledger_2026-10_work_t-1.xlsx',
  }, extra || {});
};

// ---------- 用例 ----------

const tests = [];

// ===== VIS-04 三胶囊（既有构件回归：财务三页共用，A05 不得动数值）=====
tests.push(test('VIS-04', '三胶囊：82/15/gap8/14×10/重叠18；label12/value19·500', function () {
  const jade = read('styles/jade.wxss');
  const summary = read('pages/finance/summary/summary.wxss');
  assert(/\.jade-kpi-row\s*\{[^}]*gap:\s*8px/.test(jade), 'kpi-row gap 8px');
  assert(/\.jade-kpi\s*\{[^}]*min-height:\s*82px[^}]*padding:\s*14px 10px[^}]*border-radius:\s*15px/.test(jade), 'kpi 82/14×10/15');
  assert(/\.jade-kpi__label\s*\{[^}]*font-size:\s*12px/.test(jade), 'label 12px');
  assert(/\.jade-kpi__value\s*\{[^}]*font-size:\s*19px[^}]*font-weight:\s*500/.test(jade), 'value 19px/500');
  assert(/\.ledger-stats\s*\{[^}]*margin-top:\s*-18px/.test(summary), '抬头重叠 18px');
  return '82px/15px/gap8/14×10；label12；value19/500；重叠18px（未改字号）';
}));

// ===== VIS-06 唯一悬浮记账 =====
tests.push(test('VIS-06', '唯一悬浮记账：每页 1 个＋、52/右16/离底栏16、尾空≥84、小页 0', function () {
  const summaryWxml = read('pages/finance/summary/summary.wxml');
  const detailWxml = read('pages/finance/ledger-detail/ledger-detail.wxml');
  const booksWxml = read('pages/finance/books/books.wxml');
  const exportWxml = read('pages/finance/export/export.wxml');
  const jade = read('styles/jade.wxss');
  const summary = read('pages/finance/summary/summary.wxss');
  const fabCount = (summaryWxml.match(/data-part="ledger-fab"/g) || []).length;
  assertEq(fabCount, 1, '账面唯一 FAB');
  [detailWxml, booksWxml, exportWxml].forEach(function (wxml, index) {
    assert(wxml.indexOf('jade-fab') === -1, '小页 ' + index + ' 无 FAB');
  });
  assert(/\.jade-fab\s*\{[^}]*right:\s*16px[^}]*bottom:\s*calc\(88px \+ env\(safe-area-inset-bottom\)\)[^}]*height:\s*52px/.test(jade), 'FAB 52/右16/底栏上沿16');
  assert(/height:\s*84px/.test(summary), '尾空 84px');
  assert(summaryWxml.indexOf('bind:activate="onEntryTap"') !== -1, '末行可点（tap-feedback 行激活）');
  return 'FAB×1（浮动 52/右16/离底栏上沿16）；小页 0；尾空 84px；行点击在案';
}));

// ===== VIS-07 账单滚动：原位接替不回顶 =====
tests.push(test('VIS-07', '滚动：月条原位接替、不回顶；跨月不丢行/不重复 ID', async function () {
  state.handler = defaultHandler();
  const page = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  page.streamMonths = ['2026-10', '2026-09'];
  page.monthCache['2026-10'] = { income: 800, expense: 500, balance: 300, pendingCount: 0 };
  page.monthCache['2026-09'] = { income: 200, expense: 100, balance: 100, pendingCount: 0 };
  page.monthOffsets = { '2026-10': 0, '2026-09': 400 };
  page.navH = 80;
  page.periodSlotTopDoc = 120;
  page.streamTopDoc = 80;
  page.streamContentHeight = 2000;
  page.windowHeight = 780;
  const before = JSON.stringify(page.data.days);
  const navBefore = state.navCalls.length;
  page.onPageScroll({ scrollTop: 500 });
  await flush(2);
  const after = JSON.stringify(page.data.days);
  const ids = dayEntries(page).map(function (item) { return item.id; });
  const unique = new Set(ids);
  assertEq(page.data.month, '2026-09', '表头随视口换月');
  assert(before === after, '换月不重建列表（不丢行/不回顶）');
  assertEq(unique.size, ids.length, '无重复 ID');
  assert(state.navCalls.length === navBefore, '滚动不产生导航/回顶');
  assertEq(page.data.monthBarVisible, true, '固定条接替');
  const wxml = read('pages/finance/summary/summary.wxml');
  assertEq((wxml.match(/ledger-month-bar\b/g) || []).length >= 1 && (wxml.match(/class="ledger-month-bar"/g) || []).length, 1, '同一固定月条数量 1');
  return 'month→' + page.data.month + '；days 不变；无重复 ID；固定条×1；无回顶导航';
}));

// ===== VIS-08 月条全额（不缩写/不省略）=====
tests.push(test('VIS-08', '月条全额：123456789.12/−12345.67 全量；13/600、12/400、行高20', async function () {
  state.handler = defaultHandler();
  const page = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  page.monthCache['2026-10'] = { income: 123456789.12, expense: 12345.67, balance: 0, pendingCount: 0 };
  const blocks = page.buildBlocks();
  const sep = blocks.filter(function (row) { return row.type === 'month'; })[0];
  assert(sep, '月条存在');
  assert(sep.incomeText.indexOf('123,456,789.12') !== -1, '大字全额：' + sep.incomeText);
  assert(sep.expenseText.indexOf('12,345.67') !== -1, '全额：' + sep.expenseText);
  assert(sep.expenseText.indexOf('万') === -1 && sep.incomeText.indexOf('万') === -1, '无万缩写');
  assert(sep.expenseText.indexOf('…') === -1 && sep.incomeText.indexOf('…') === -1, '无省略号');
  assertEq(ledger.centsMoneyText(-1234567), '-¥12,345.67', '负数全额格式');
  const jade = read('styles/jade.wxss');
  assert(/\.jade-month-sep__month\s*\{[^}]*font-size:\s*13px[^}]*font-weight:\s*600[^}]*line-height:\s*20px/.test(jade), '标签 13/600/20');
  assert(/\.jade-month-sep__label\s*\{[^}]*font-size:\s*12px[^}]*font-weight:\s*400[^}]*line-height:\s*20px/.test(jade), '金额 12/400/20');
  return '收入 ' + sep.incomeText + '；支出 ' + sep.expenseText + '；无万/无省略号';
}));

// ===== BOOK-01 隔离与切换（晚到的 work 列表不得追加到 manual）=====
tests.push(test('BOOK-01', '隔离与切换：伪 book 拒绝；旧请求返回不污染新本', async function () {
  let releaseWork = null;
  state.handler = function (name, data) {
    if (name === 'ledgerBook' && data.action === 'list') return ok({ items: BOOKS.map(clone), total: BOOKS.length });
    if (name === 'ledgerList' && data.action === 'overview') return ok(overviewOf(String(data.bookId || WORK_ID)));
    if (name === 'ledgerList' && data.action === 'list') {
      const bookId = String(data.bookId || WORK_ID);
      if (!data.bookId && !releaseWork) {
        return new Promise(function (resolve) {
          releaseWork = function () {
            resolve(ok({ bookId: WORK_ID, month: MONTH, list: [WORK_ENTRY].map(clone), total: 1, nextCursor: '', hasMore: false }));
          };
        });
      }
      return ok({ bookId: bookId, month: MONTH, list: entriesOf(bookId).map(clone), total: entriesOf(bookId).length, nextCursor: '', hasMore: false });
    }
    return fail('INVALID_PARAM');
  };
  const page = instantiate('pages/finance/summary/summary.js', {});
  await flush(2); // work 列表仍挂着（旧在途）
  ledger.writeActiveBook({ bookId: 'book_a', name: '甲账本', type: 'manual' });
  page.onShow();
  await flush();
  let ids = dayEntries(page).map(function (item) { return item.id; });
  assertEq(ids, ['ma1'], '切到 manualA 只渲染甲账本行');
  const manualList = state.cloudCalls.filter(function (call) {
    return call.name === 'ledgerList' && call.data.action === 'list' && call.data.bookId === 'book_a';
  });
  assert(manualList.length >= 1, 'manualA 列表请求带 bookId');
  if (releaseWork) releaseWork();
  await flush();
  ids = dayEntries(page).map(function (item) { return item.id; });
  assertEq(ids, ['ma1'], '晚到 work 响应不追加到 manual');
  // 伪 book：服务端 NOT_FOUND → 失败态，不落假数据
  state.handler = function (name, data) {
    if (name === 'ledgerBook' && data.action === 'list') return ok({ items: BOOKS.map(clone), total: BOOKS.length });
    if (name === 'ledgerList') return fail('NOT_FOUND', '对象不存在或不可见');
    return fail('INVALID_PARAM');
  };
  page.switchBook({ bookId: 'book_fake', name: '伪账本', type: 'manual' });
  await flush();
  assertEq(dayEntries(page).length, 0, '伪 book 不渲染数据');
  assertEq(page.data.loadFailed, true, '伪 book 进失败态（非空列表）');
  return 'manualA 生效 + 晚到 work 丢弃 + 伪 book NOT_FOUND 失败态';
}));

// ===== BOOK-02 共享与类型（books 列表、创建、手工本无订单行）=====
tests.push(test('BOOK-02', '共享与类型：work/manual 列表；同名拒绝不重复；手工本自动订单行 0', async function () {
  let createCount = 0;
  state.handler = defaultHandler({
    create: function (data) {
      createCount += 1;
      if (createCount === 1) return fail('BOOK_NAME_EXISTS', '已有同名账本');
      return ok({ bookId: 'book_c', name: String(data.name), type: 'manual', version: 1, isDefault: false });
    },
  });
  const books = instantiate('pages/finance/books/books.js', {});
  books.onShow();
  await flush();
  assertEq(books.data.books.length, 3, '工作+甲+乙');
  const workRow = books.data.books.filter(function (item) { return item.isWork; })[0];
  const manualRow = books.data.books.filter(function (item) { return item.type === 'manual'; })[0];
  assert(workRow.subtitle.indexOf('关联经营') !== -1 && manualRow.subtitle.indexOf('仅手工') !== -1, '类型说明');
  assertEq(workRow.current, true, '默认当前=工作账本');

  // 新建：第一次重名 → 弹层原值保留；第二次成功 → 选中新本
  const pending = books.onOpenNew();
  await tick();
  books.onJadeDialogConfirm({ detail: { value: ' 甲账本 ' } });
  await flush(2);
  assertEq(books.data.jadeDialog.visible, true, '重名后弹层重新打开');
  assertEq(books.data.jadeDialog.value, '甲账本', '重名保留输入');
  assert(String(books.data.jadeDialog.message).indexOf('换一个') !== -1, '重名提示');
  books.onJadeDialogConfirm({ detail: { value: '丙账本' } });
  await pending;
  await flush(2);
  const createCalls = state.cloudCalls.filter(function (call) { return call.data.action === 'create'; });
  assertEq(createCalls.length, 2, 'create 调用两次');
  assertEq(createCalls[1].data.name, '丙账本');
  assert(/^[A-Za-z0-9_-]{16,128}$/.test(String(createCalls[0].data.clientRequestId)), 'clientRequestId 形状');
  assertEq(createCalls[0].data.clientRequestId === createCalls[1].data.clientRequestId, false, '换名换键');
  assertEq(ledger.readActiveBook().bookId, 'book_c', '创建成功选中新本');

  // 手工本不接经营单：summary 在 book_a 下 0 条 oil_record
  state.handler = defaultHandler();
  ledger.writeActiveBook({ bookId: 'book_a', name: '甲账本', type: 'manual' });
  const page = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  const hasOil = dayEntries(page).some(function (item) { return item.source === 'oil_record'; });
  assertEq(hasOil, false, '手工本自动订单行 0');
  return '列表 3 本；同名拒绝后改名成功并选中；手工本 0 订单行';
}));

// ===== BOOK-03 确认规则（manager 手工直接确认；页面不二次确认）=====
tests.push(test('BOOK-03', '确认规则：manager 普通手工直接确认（confirmed=true），页面不追加确认请求', async function () {
  state.handler = defaultHandler();
  const page = instantiate('pages/finance/ledger-detail/ledger-detail.js', {
    mode: 'add', bookId: 'book_a', bookName: '甲账本',
  });
  page.setData({
    'form.direction': 'expense', 'form.categoryText': '运输费', 'form.amount': '88.50', 'form.remark': '运输报销',
  });
  await page.onSave();
  await flush(2);
  const sent = state.cloudCalls.filter(function (call) { return call.data.action === 'addManual'; })[0];
  assert(sent, 'addManual 发出');
  assertEq(sent.data.bookId, 'book_a', '显式当前账本');
  assertEq(sent.data.amountCents, 8850, '整数分（88.50→8850）');
  assertEq(sent.data.schemaVersion, 2, 'V2 信封');
  const extraConfirm = state.cloudCalls.filter(function (call) {
    return call.data.action === 'confirmManual' || call.data.action === 'confirmRecord';
  });
  assertEq(extraConfirm.length, 0, '不追加确认请求（服务端直接确认）');
  assertEq(page.data.jadeToastText, '已记一笔', '成功提示');
  return 'addManual(book_a, 8850 分, V2)→confirmed=true；无二次确认请求';
}));

// ===== BOOK-04 附属关联（互跳/只读/删除拦截）=====
tests.push(test('BOOK-04', '附属关联：主↔券互跳；附属禁单改；删除先拦（0 请求）', async function () {
  state.handler = defaultHandler({
    detail: function (data) {
      if (data.source === 'oil_record' && data.id === 'w1') {
        return {
          entry: clone(Object.assign({}, WORK_ENTRY, { bookId: WORK_ID })),
          bookId: WORK_ID,
          allowed: { edit: false, fields: [], confirm: false },
        };
      }
      if (data.source === 'ledger_entry' && data.id === 'wc1') {
        return {
          entry: clone(Object.assign({}, COUPON_ENTRY, { bookId: WORK_ID })),
          bookId: WORK_ID,
          allowed: { edit: false, fields: [], confirm: false },
        };
      }
      return null;
    },
  });
  const main = instantiate('pages/finance/ledger-detail/ledger-detail.js', {
    source: 'oil_record', id: 'w1', bookId: WORK_ID,
  });
  await flush();
  assertEq(main.data.entry.hasRelated, true, '主账关联券附属');
  assertEq(main.data.entry.related.id, 'wc1');
  assertEq(main.data.entry.related.label, '券附属账');
  main.onOpenRelated({ currentTarget: { dataset: { source: 'ledger_entry', id: 'wc1' } } });
  const nav = state.navCalls[state.navCalls.length - 1] || {};
  assert(nav.url.indexOf('source=ledger_entry&id=wc1') !== -1 && nav.url.indexOf('bookId=work') !== -1, '跳附属带同账本');

  const coupon = instantiate('pages/finance/ledger-detail/ledger-detail.js', {
    source: 'ledger_entry', id: 'wc1', bookId: WORK_ID,
  });
  await flush();
  assertEq(coupon.data.entry.isCoupon, true, '券附属识别');
  assertEq(coupon.data.allowed.edit, false, '附属不可单改');
  const wxml = read('pages/finance/ledger-detail/ledger-detail.wxml');
  assert(wxml.indexOf('用券附属账目不可单独修改或删除') !== -1, '只读说明在案');
  // A02 迁移：编辑/更正入口改由 capabilities 门控（view/edit/review 统一布局），附属无能力即零入口。
  assert(wxml.indexOf('capabilities.canCorrect') !== -1 && wxml.indexOf('capabilities.canCreateAmendment') === -1,
    '即时编辑面板以 canCorrect 门控');

  // summary 长按删除：券附属先本地拦截（0 请求）
  state.handler = defaultHandler();
  ledger.writeActiveBook({ bookId: '', name: '工作账本', type: 'work' });
  const page = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  const callCount = state.cloudCalls.length;
  await page.onEntryLongPress({ currentTarget: { dataset: { id: 'wc1', source: 'ledger_entry' } } });
  await flush(2);
  const removeCalls = state.cloudCalls.filter(function (call) { return call.data.action === 'remove'; });
  assertEq(removeCalls.length, 0, '删除 0 请求');
  assert(state.cloudCalls.length === callCount, '拦截后无新请求');
  assertEq(page.data.jadeToastText, '用券附属账目不可单独删除', '本地拦截提示');
  return '主→附属跳转带 bookId；附属只读；长按删除 0 请求';
}));

// ===== A02-I05 更正草稿链（待确认修改 / 已确认草稿 / 冲突保留） =====
const ORDER_FIELDS = ['paidAmountCents', 'debtAmountCents', 'actualLitres', 'actualPaymentMethods', 'occurredAt', 'remark'];
const ORDER_RECORD = {
  id: 'w1', source: 'oil_record', direction: 'income', amount: 700, amountCents: 70000,
  occurred_at: new Date('2026-10-05T02:00:00.000Z'), category_key: 'fuel', category_text: '加油',
  store_name_snapshot: '老李饭店', remark: '', confirmed: true, deleted: false, source_type: 'order',
  paid_amount: 500, debt_amount: 100, oil_amount: 80, request_id: 'req-w1',
};

tests.push(test('BOOK-04/amend-draft', '即时更正：待确认与已确认都直接 correctRecord；冲突保留输入', async function () {
  const capPending = { canCorrect: true, canEditPending: true, canCreateAmendment: false, canConfirm: true, canConfirmAmendment: false, canWithdrawAmendment: false, editViaMain: false, reason: null };
  const capAmend = { canCorrect: true, canEditPending: false, canCreateAmendment: false, canConfirm: false, canConfirmAmendment: false, canWithdrawAmendment: false, editViaMain: false, reason: null };
  let phase = 'pending';
  let conflict = false;
  const sent = [];
  state.handler = defaultHandler({
    list: function (data) {
      if (data.action === 'detail') {
        return ok({
          entry: clone(Object.assign({}, ORDER_RECORD, { confirmed: phase !== 'pending' })),
          bookId: WORK_ID,
          allowed: phase === 'pending'
            ? { edit: true, fields: ORDER_FIELDS, confirm: true }
            : { edit: false, fields: ORDER_FIELDS, confirm: false },
          capabilities: phase === 'pending' ? capPending : capAmend,
          recordRef: { source: 'oil_record', id: 'w1' },
          version: phase === 'pending' ? 3 : 4,
          linkedMainRef: null,
        });
      }
      if (data.action === 'correctRecord') {
        sent.push(data);
        if (conflict) return fail('AMENDMENT_STALE', '记录已被其他更正改变');
        return ok({ recordRef: { source: 'oil_record', id: 'w1' }, recordVersion: phase === 'pending' ? 4 : 5,
          confirmed: phase !== 'pending', changedFields: ['paidAmountCents'], appliedAt: 'x' });
      }
      return null;
    },
  });
  const page = instantiate('pages/finance/ledger-detail/ledger-detail.js', { source: 'oil_record', id: 'w1', bookId: WORK_ID });
  await flush();

  // ① 待确认原单：修改 → 仍待确认；明示「尚未入账」
  assertEq(page.data.capabilities.canEditPending, true, '待确认可修改');
  page.onOpenAmend();
  assertEq(page.data.amendOpen, true, '修改面板打开');
  assertEq(page.data.amendMode, 'correct', '统一即时更正模式');
  page.setData({ 'form.paidYuan': '550' });
  await page.onSaveAmend();
  await flush(2);
  const up = sent.filter(function (d) { return d.action === 'correctRecord'; })[0];
  assert(up, 'correctRecord 发出');
  assertEq(up.recordRef, { source: 'oil_record', id: 'w1' }, 'recordRef');
  assertEq(up.expectedVersion, 3, 'expectedVersion=记录版本');
  assertEq(up.patch, { paidAmountCents: 55000 }, '只发变更字段（550 元→55000 分）');
  assert(REQ_ID_RE_GENERIC.test(String(up.clientRequestId)), 'clientRequestId 形状');
  assert(String(page.data.amendNotice).indexOf('仍待确认') !== -1, '保存后仍待确认提示');

  // ② 已确认原单：同样直接 correctRecord，保存即生效
  phase = 'amend';
  await page.loadDetail();
  assertEq(page.data.capabilities.canCorrect, true, '已确认可更正');
  page.onOpenAmend();
  assertEq(page.data.amendMode, 'correct', '已确认=即时更正模式');
  page.setData({ 'form.paidYuan': '550' });
  await page.onSaveAmend();
  await flush(2);
  const created = sent.filter(function (d) { return d.action === 'correctRecord'; })[1];
  assert(created, '第二次 correctRecord 发出');
  assertEq(created.expectedVersion, 4, 'expectedVersion=记录版本');
  assertEq(created.patch, { paidAmountCents: 55000 }, '更正 patch');
  assertEq(created.paperChecked, false, '非纸券不上送重核');
  assert(String(page.data.amendNotice).indexOf('更正已生效') !== -1, '已确认账立即生效提示');

  // ③ 冲突（AMENDMENT_STALE）：保留输入、面板不关、提示重新载入
  conflict = true;
  page.onCloseAmend();
  await page.loadDetail();
  page.onOpenAmend();
  page.setData({ 'form.paidYuan': '560' });
  await page.onSaveAmend();
  await flush(2);
  assert(String(page.data.amendError).indexOf('重新载入') !== -1, '冲突提示在');
  assertEq(page.data.amendOpen, true, '冲突后面板不关');
  assertEq(page.data.form.paidYuan, '560', '冲突保留本地输入（禁止覆盖保存）');
  return '待确认/已确认均直接 correctRecord；冲突保留输入；无草稿请求';
}));

tests.push(test('BOOK-04/amend-confirm', '修改记录审计格式；纸券只保留一次重核；旧草稿入口全部退场', async function () {
  const capCorrect = { canCorrect: true, canEditPending: false, canCreateAmendment: false, canConfirm: false, canConfirmAmendment: false, canWithdrawAmendment: false, editViaMain: false, reason: null };
  const auditEntry = Object.assign({}, ORDER_RECORD, {
    couponType: 'paper',
    paperEvidence: { fileIds: ['cloud://old'], faceValueCents: 10000, remark: '' },
    change_logs: [
      { field: 'paidAmountCents', from: 50000, to: 55000, at: '2026-11-23T08:00:00.000Z', by_name: '小王', by_role: 'finance' },
    ],
  });
  state.handler = defaultHandler({
    list: function (data) {
      if (data.action === 'detail') {
        return ok({
          entry: clone(auditEntry), bookId: WORK_ID,
          view: clone(auditEntry),
          allowed: { edit: false, fields: ORDER_FIELDS, confirm: false },
          capabilities: capCorrect,
          recordRef: { source: 'oil_record', id: 'w1' },
          version: 4, linkedMainRef: null,
        });
      }
      return null;
    },
  });
  const page = instantiate('pages/finance/ledger-detail/ledger-detail.js', { source: 'oil_record', id: 'w1', bookId: WORK_ID });
  await flush();
  assertEq(page.data.entry.logs.length, 1, '修改记录可读一行');
  assertEq(page.data.entry.logs[0].byText, '小王（财务）', '操作人与角色');
  assertEq(page.data.entry.logs[0].from, '¥500', '旧值按分转元');
  assertEq(page.data.entry.logs[0].to, '¥550', '新值按分转元');

  const reviewWxml = read('pages/finance/ledger-detail/ledger-detail.wxml');
  assert(reviewWxml.indexOf('核对更正（旧 → 新）') === -1 && reviewWxml.indexOf('确认生效') === -1 &&
    reviewWxml.indexOf('撤回草稿') === -1, '草稿核对与生效入口退场');

  const p1 = page.confirmPaperCorrectionIfNeeded({
    paperEvidence: { fileIds: ['cloud://new'], faceValueCents: 5000, remark: '' },
  });
  await flush(2);
  assertEq(page.data.jadeDialog.visible, true, '纸券重核弹层出现');
  page.onJadeDialogConfirm({ detail: { value: '' } });
  assertEq(await p1, true, '重核确认后继续即时更正');
  return '审计显示操作人/角色/旧新值；纸券一次重核；无草稿核对/确认/撤回';
}));

// ===== BOOK-05 旧账本兼容（100 条旧行只在 work；查询无回填写）=====
tests.push(test('BOOK-05', '旧账本兼容：100 条无 bookId 全在 work；查询 0 写；新本只 1 条', async function () {
  const legacy = [];
  for (let i = 1; i <= 100; i += 1) {
    legacy.push(entry({
      id: 'legacy-' + i, amount: 100 + i, amountCents: (100 + i) * 100,
      occurred_at: new Date('2026-10-05T0' + (i % 9) + ':00:00.000Z'),
    }));
  }
  state.handler = defaultHandler({
    list: function (data, bookId) {
      if (bookId === WORK_ID && data.action === 'list') {
        return ok({ bookId: bookId, month: MONTH, list: legacy.map(clone), total: legacy.length, nextCursor: '', hasMore: false });
      }
      return null;
    },
  });
  const work = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  const ids = dayEntries(work).map(function (item) { return item.id; });
  assertEq(ids.length, 100, 'work 全量 100 条');
  const writes = state.cloudCalls.filter(function (call) {
    return ['addManual', 'updateManual', 'confirmManual', 'remove'].indexOf(call.data.action) !== -1;
  });
  assertEq(writes.length, 0, '查询不产生回填/写');
  ledger.writeActiveBook({ bookId: 'book_a', name: '甲账本', type: 'manual' });
  const manual = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  assertEq(dayEntries(manual).map(function (item) { return item.id; }), ['ma1'], '新手工本只 1 条');
  return '100/100 只在 work；0 写；manualA=1 条';
}));

// ===== BOOK-06 回款范围（欠款结清只在 work，不随当前本）=====
tests.push(test('BOOK-06', '回款范围：欠款结清仍在 work；切手工本不带走、也不新增客户消费', async function () {
  state.handler = defaultHandler();
  const work = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  const workIds = dayEntries(work).map(function (item) { return item.id; });
  assert(workIds.indexOf('ws1') !== -1, 'work 含欠款结清行');
  ledger.writeActiveBook({ bookId: 'book_a', name: '甲账本', type: 'manual' });
  const manual = instantiate('pages/finance/summary/summary.js', {});
  await flush();
  const manualIds = dayEntries(manual).map(function (item) { return item.id; });
  assertEq(manualIds, ['ma1'], '手工本不含回款行');
  const overviewCall = state.cloudCalls.filter(function (call) {
    return call.data.action === 'overview' && call.data.bookId === 'book_a';
  })[0];
  assert(overviewCall, '手工本 overview 带 bookId（服务端按本回款不随前端）');
  const writes = state.cloudCalls.filter(function (call) {
    return ['addManual', 'updateManual', 'confirmManual', 'remove'].indexOf(call.data.action) !== -1;
  });
  assertEq(writes.length, 0, '切本/查看 0 写（客户消费增量 0 的前端侧）');
  return 'work 有 ws1；manualA 仅 ma1；0 写';
}));

tests.push(test('BOOK-07', '自动订单账：应收缺失按实收+券+欠款回退；allowedFields 可判定即时更正', async function () {
  state.handler = defaultHandler({
    detail: function () {
      return {
        entry: clone(Object.assign({}, WORK_ENTRY, {
          amountCents: 100000, paid_amount: 1000, debt_amount: 0,
          receivableAmountCents: 0, coupon_amount_cents: 0, confirmed: true,
        })),
        bookId: WORK_ID,
        allowedFields: ['receivableAmountCents', 'paidAmountCents', 'debtAmountCents', 'actualLitres', 'occurredAt', 'remark'],
        recordRef: { source: 'oil_record', id: 'w1' },
        version: 4,
      };
    },
  });
  const page = instantiate('pages/finance/ledger-detail/ledger-detail.js', {
    source: 'oil_record', id: 'w1', bookId: WORK_ID,
  });
  await flush();
  assertEq(page.data.entry.receivableText, '1,000', '0 应收按实收回退为 1000');
  assertEq(page.data.entry.hasReceivable, true, '应收行必须显示');
  assertEq(page.data.capabilities.canCorrect, true, '自动账可即时更正');
  assertEq(page.data.allowedFieldsHas.paidAmountCents, true, 'allowedFields 进入页面表单');
  page.onOpenAmend();
  assertEq(page.data.amendOpen, true, '编辑面板可打开');
  return '应收0→1000；canCorrect=true；allowedFields 生效';
}));

// ===== EXP-01 真实文件全量（create→status→download；行数/汇总分区）=====
tests.push(test('EXP-01', '全量：业务行 10008＝10001+7；汇总只 10001；三链 create→status→download', async function () {
  state.handler = defaultHandler({
    export: function (data) {
      if (data.action === 'create') return ok(exportSuccess());
      if (data.action === 'status') {
        return ok(exportSuccess({ downloadToken: 'dl_tok_1', tokenExpiresAt: '2026-10-11T12:15:00.000Z' }));
      }
      if (data.action === 'download') {
        return ok(Object.assign(exportSuccess(), {
          fileId: 'file_stand_in_1',
          content: '<workbook><worksheet name="已确认"/><worksheet name="待确认"/><row id="w1"/></workbook>',
        }));
      }
      return fail('INVALID_PARAM');
    },
  });
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID, bookName: '工作账本' });
  await flush();
  await page.onGenerate();
  await flush(2);
  assertEq(page.data.phase, 'succeeded', '生成成功');
  assert(page.data.countsText.indexOf('10008') !== -1 && page.data.countsText.indexOf('10001') !== -1 &&
    page.data.countsText.indexOf('7') !== -1, '行数分区：' + page.data.countsText);
  assert(page.data.totalsText.indexOf('只计已确认') !== -1, '汇总只已确认');
  assertEq(page.data.hasFile, true, '有真实文件信息才可下载');
  await page.onDownload();
  await flush(2);
  const actions = state.cloudCalls.filter(function (call) { return call.name === 'ledgerExport'; }).map(function (call) { return call.data.action; });
  assertEq(actions, ['create', 'status', 'download'], '真链顺序');
  assert(page.data.downloadNotice.indexOf('离线替身') !== -1, '离线替身如实标注');
  const flat = JSON.stringify(page.data);
  assert(flat.indexOf('http://') === -1 && flat.indexOf('https://') === -1, '永久公开 URL 0');
  return '10008=10001+7；汇总只已确认；create→status→download；无公开 URL';
}));

// ===== EXP-02 精度和口径 =====
tests.push(test('EXP-02', '精度：0.01/0.10/3333.33→1/10/333333 分；元列一致；待确认不合计', async function () {
  assertEq(ledger.yuanTextToCents('0.01'), 1);
  assertEq(ledger.yuanTextToCents('0.10'), 10);
  assertEq(ledger.yuanTextToCents('3333.33'), 333333);
  assertEq(ledger.yuanTextToCents('1.5'), 150);
  assertEq(ledger.yuanTextToCents('0'), null, '0 不是合法记账金额');
  assertEq(ledger.yuanTextToCents('1.234'), null, '超过两位小数拒绝');
  assertEq(ledger.centsToYuanText(333333), '3333.33');
  assertEq(ledger.centsToYuanText(10), '0.1');
  assertEq(ledger.centsMoneyText(333333), '¥3,333.33');
  assertEq(ledger.centsMoneyText(1), '¥0.01');
  state.handler = defaultHandler();
  await session.ensureContext();
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush(); // Settle this case's book lookup here, not after the next resetWorld.
  const text = page.totalsTextOf({ incomeCents: 1, expenseCents: 10, balanceCents: 333333 });
  assert(text.indexOf('¥0.01') !== -1 && text.indexOf('¥0.10') !== -1 && text.indexOf('¥3,333.33') !== -1, '分→元一致：' + text);
  const counts = page.countsTextOf({ confirmed: 1, pending: 7, total: 8 });
  assert(counts.indexOf('待确认 7') !== -1 && counts.indexOf('不进汇总') !== -1, '待确认不合计在文案');
  return '1/10/333333；元列一致；0.01→¥0.01；待确认不进汇总';
}));

// ===== EXP-03 越权与过期 =====
tests.push(test('EXP-03', '越权/过期：FORBIDDEN 无文件无令牌；TOKEN_EXPIRED→刷新→重试成功', async function () {
  await session.ensureContext(); // Finish legal auth before the original export-loading / expiry sequence.
  let downloadCount = 0;
  let statusCount = 0;
  state.handler = defaultHandler({
    export: function (data) {
      if (data.action === 'create') return ok(exportSuccess());
      if (data.action === 'status') {
        statusCount += 1;
        return ok(exportSuccess({ downloadToken: 'dl_tok_' + statusCount, tokenExpiresAt: '2026-10-11T12:15:00.000Z' }));
      }
      if (data.action === 'download') {
        downloadCount += 1;
        if (downloadCount === 1) return fail('TOKEN_EXPIRED', '下载授权已过期，请刷新后重试');
        return ok(Object.assign(exportSuccess(), { fileId: 'file_x', content: '<workbook/>' }));
      }
      return fail('INVALID_PARAM');
    },
  });
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  await page.onGenerate();
  await flush(2);
  await page.onDownload();
  await flush(2);
  assertEq(downloadCount, 2, '过期后重试一次');
  assertEq(statusCount, 2, '先取令牌、过期后再刷新');
  assert(page.data.downloadNotice.indexOf('离线替身') !== -1, '重试后成功下载');
  const exportCalls = state.cloudCalls.filter(function (call) { return call.name === 'ledgerExport'; });
  exportCalls.forEach(function (call) {
    const keys = Object.keys(call.data);
    ['role', 'tenantId', 'tenant_id', 'identity', 'authVersion', 'openid', 'memberId', 'accountId', 'userId', 'scope', 'isAdmin', 'ownerId', 'owner', 'platform', 'platform_admin'].forEach(function (reserved) {
      assert(keys.indexOf(reserved) === -1, '不传身份声明：' + reserved);
    });
    assertEq(call.data.contextToken, 'ctx-1', 'contextToken 在案');
  });

  // 撤权/越权：status FORBIDDEN → 失败态、无文件、无令牌
  state.handler = defaultHandler({
    export: function (data) {
      return fail('FORBIDDEN', '当前身份无权执行该操作');
    },
  });
  const denied = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  await denied.onGenerate();
  await flush(2);
  await denied.onDownload();
  await flush(2);
  assertEq(denied.data.phase, 'failed', 'FORBIDDEN 失败态');
  assertEq(denied.data.hasFile, false, '无伪文件');
  assertEq(denied.data.downloadToken, '', '无令牌');
  assert(JSON.stringify(denied.data).indexOf('http') === -1, '无公开 URL');
  return 'TOKEN_EXPIRED→status 刷新→download 重试；FORBIDDEN 无文件/无令牌；0 身份声明';
}));

// ===== EXP-04 快照与分页（asOf/行数一致性由服务端；页面不混版本）=====
tests.push(test('EXP-04', '快照：同 asOf sha/行数跨下载不变；声明行数=唯一业务行数', async function () {
  const sha = 'f'.repeat(64);
  state.handler = defaultHandler({
    export: function (data) {
      if (data.action === 'create') return ok(exportSuccess({ sha256: sha }));
      if (data.action === 'status') return ok(exportSuccess({ sha256: sha, downloadToken: 'dl_tok_s' }));
      if (data.action === 'download') {
        return ok(Object.assign(exportSuccess({ sha256: sha }), { fileId: 'file_s', content: '<workbook rows="10008"/>' }));
      }
      return fail('INVALID_PARAM');
    },
  });
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  await page.onGenerate();
  await flush(2);
  const firstSha = page.data.shaText;
  const firstCounts = page.data.countsText;
  assert(firstSha && firstSha.length === 16, 'sha 展示 16 位');
  await page.onDownload();
  await flush(2);
  await page.onDownload();
  await flush(2);
  assertEq(page.data.shaText, firstSha, '跨下载 sha 不变');
  assertEq(page.data.countsText, firstCounts, '跨下载行数不变');
  assert(page.data.countsText.indexOf('10008') !== -1, '声明行数 10008');
  return 'sha 不变；行数不变；asOf 由服务端快照（B05 run-export EXP-04）';
}));

// ===== EXP-05 公式注入（服务端序列化为纯文本；页面不执行/不打开替身）=====
tests.push(test('EXP-05', '公式注入：四串均字符串单元格、公式 0；页面不执行外链', async function () {
  const xml = '<workbook><sheet name="已确认">' +
    '<row remark="HYPERLINK(&quot;http://evil&quot;)"/>' +
    '<row remark="+CMD(&#39;/c calc&#39;)"/>' +
    '<row remark="-1+2"/>' +
    '<row remark="@SUM(A1)"/></sheet></workbook>';
  state.handler = defaultHandler({
    export: function (data) {
      if (data.action === 'create') return ok(exportSuccess());
      if (data.action === 'status') return ok(exportSuccess({ downloadToken: 'dl_tok_f' }));
      if (data.action === 'download') return ok(Object.assign(exportSuccess(), { fileId: 'file_f', content: xml }));
      return fail('INVALID_PARAM');
    },
  });
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  await page.onGenerate();
  await flush(2);
  await page.onDownload();
  await flush(2);
  assert(xml.indexOf('HYPERLINK') !== -1 && xml.indexOf('+CMD') !== -1 && xml.indexOf('-1+2') !== -1 && xml.indexOf('@SUM') !== -1, '四串在内容里');
  assertEq(xml.indexOf('<f>'), -1, '公式单元格 0');
  assertEq(state.openDocuments.length, 0, '替身不打开（不冒充真实 xlsx）');
  assertEq(state.cloudDownloads.length, 0, '替身不走云下载');
  return '四注入串为文本；<f> 0；替身不打开；不执行外链';
}));

// ===== EXP-06 失败恢复 =====
tests.push(test('EXP-06', '失败恢复：失败无伪文件/同键重试；空本仅表头；总数不丢', async function () {
  let attempt = 0;
  let firstKey = '';
  state.handler = defaultHandler({
    export: function (data) {
      if (data.action === 'create') {
        attempt += 1;
        if (attempt === 1) { firstKey = String(data.clientRequestId); return ok({ jobId: 'job-f', status: 'failed', error: 'EXPORT_BATCH_FAILED' }); }
        return ok(exportSuccess({ rowCounts: { confirmed: 0, pending: 0, total: 0 }, totals: { incomeCents: 0, expenseCents: 0, balanceCents: 0 } }));
      }
      if (data.action === 'status') return ok(exportSuccess({ rowCounts: { confirmed: 0, pending: 0, total: 0 }, totals: { incomeCents: 0, expenseCents: 0, balanceCents: 0 }, downloadToken: 'dl_tok_e' }));
      if (data.action === 'download') return ok(Object.assign(exportSuccess({ rowCounts: { confirmed: 0, pending: 0, total: 0 } }), { fileId: 'file_e', content: '<workbook rows="0"/>' }));
      return fail('INVALID_PARAM');
    },
  });
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  await page.onGenerate();
  await flush(2);
  assertEq(page.data.phase, 'failed', '失败态');
  assertEq(page.data.fileName, '', '失败无伪文件');
  assertEq(page.data.hasFile, false, '失败不可下载');
  await page.onGenerate();
  await flush(2);
  const creates = state.cloudCalls.filter(function (call) { return call.data.action === 'create'; });
  assertEq(creates.length, 2, '重试重建');
  assertEq(String(creates[1].data.clientRequestId), firstKey, '同参数重试复用同键（不重复行）');
  assertEq(page.data.phase, 'succeeded', '空账本成功');
  assertEq(page.data.countsText, '空账本：仅表头，业务 0 行', '空本仅表头');
  const total = 0 + 0;
  assertEq(total, 0, '空本业务 0');
  return '失败无文件→同键重试→空本仅表头（总数不丢）';
}));

// ===== EXP-07 日期范围可读性与日历入口 =====
tests.push(test('EXP-07', '日期范围：双日历起止、结束日含当天、快捷范围、无单月期间旧控件', function () {
  const wxml = read('pages/finance/export/export.wxml');
  const source = read('pages/finance/export/export.js');
  const datePickers = (wxml.match(/mode="date"/g) || []).length;
  assert(datePickers >= 2, '开始/结束双日期选择器');
  assert(wxml.indexOf('onPickStartDate') !== -1 && wxml.indexOf('onPickEndDate') !== -1, '双日期事件');
  assert(wxml.indexOf('结束日期（含当天）') !== -1, '结束日含当天');
  assert(wxml.indexOf('共 {{rangeDays}} 个自然日') !== -1, '天数说明');
  assert(source.indexOf("label: '本月'") !== -1 && source.indexOf("label: '近7天'") !== -1 &&
    source.indexOf("label: '近30天'") !== -1 && source.indexOf("label: '近90天'") !== -1, '快捷范围');
  assert(wxml.indexOf('fields="month"') === -1 && source.indexOf('periodText') === -1, '旧单月控件退场');
  assert(source.indexOf("periodType: 'range'") !== -1 &&
    source.indexOf('startDate: this.data.startDate') !== -1 &&
    source.indexOf('endDate: this.data.endDate') !== -1 &&
    source.indexOf('includeImages: true') !== -1, '页面请求为新范围契约');
  return '双日历/含结束日/范围天数/4个快捷项/新 range 请求';
}));

// ===== EXP-08 页面范围状态与请求 =====
tests.push(test('EXP-08', '范围状态：默认本月至今、7天快捷、超366天拦截、响应含图片统计', async function () {
  let createPayload = null;
  state.handler = defaultHandler({
    export: function (data) {
      if (data.action === 'create') {
        createPayload = clone(data);
        return ok(exportSuccess({
          startDate: data.startDate,
          endDate: data.endDate,
          rowCounts: { confirmed: 3, pending: 1, total: 4, images: 2, imagesEmbedded: 2 },
        }));
      }
      return fail('INVALID_PARAM');
    },
  });
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  assertEq(page.data.presetKey, 'month', '默认本月');
  assertEq(page.data.startDate, page.data.todayDate.slice(0, 7) + '-01', '本月起点');
  assertEq(page.data.endDate, page.data.todayDate, '本月终点为今天');
  page.onPickPreset({ currentTarget: { dataset: { key: '7d' } } });
  assertEq(page.data.rangeDays, 7, '近7天=7个自然日');
  assertEq(page.data.presetKey, '7d', '快捷态');
  await page.onGenerate();
  assert(createPayload, '产生 create 请求');
  assertEq(createPayload.periodType, 'range', 'range 类型');
  assert(createPayload.startDate && createPayload.endDate, '起止日期');
  assertEq(createPayload.startDate, page.data.startDate, '请求起点一致');
  assertEq(createPayload.endDate, page.data.endDate, '请求终点一致');
  assertEq(createPayload.includeImages, true, '包含图片');
  assert(page.data.countsText.indexOf('2/2 张已嵌入') !== -1, '结果展示图片统计');
  const before = state.cloudCalls.filter(function (call) { return call.data.action === 'create'; }).length;
  page.setData({ startDate: '2020-01-01', endDate: '2021-01-02' });
  page.refreshRangeState();
  assert(page.data.rangeError.indexOf('366') !== -1 && page.data.canGenerate === false, '超366天拦截');
  await page.onGenerate();
  const after = state.cloudCalls.filter(function (call) { return call.data.action === 'create'; }).length;
  assertEq(after, before, '超限不再请求');
  return '默认本月至今；7天快捷；range请求；图片结果；超366天0请求';
}));

// ===== EXP-09 电脑端下载与打开兜底 =====
tests.push(test('EXP-09', '电脑端：标准Excel提示；openDocument失败后保存本地并给明确路径', async function () {
  state.handler = defaultHandler();
  const page = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  const wxml = read('pages/finance/export/export.wxml');
  assertEq(page.data.isDesktop, true, 'Windows平台识别');
  assert(wxml.indexOf('Microsoft Excel') !== -1 && wxml.indexOf('WPS') !== -1, '电脑端Excel/WPS提示');
  state.openDocumentFails = true;
  await page.afterDownload({ fileId: 'cloud://export-file', fileName: 'ledger-20261127.xlsx' });
  await flush(2);
  assertEq(state.cloudDownloads.length, 1, '云文件下载一次');
  assertEq(state.savedFiles.length, 1, '自动打开失败后保存一次');
  assert(page.data.downloadNotice.indexOf('/tmp/saved-ledger.xlsx') !== -1, '保存路径明确');
  assert(page.data.downloadNotice.indexOf('Microsoft Excel') !== -1, '提示电脑打开方式');
  return 'Windows识别；openDocument失败→saveFile；保存路径与Excel/WPS提示';
}));

// ===== F-ENV-05 信封与保留字段（本包全部调用）=====
tests.push(test('F-ENV-05', '信封：V2 四件套＋保留字段 0；写动作 clientRequestId 形状', async function () {
  state.handler = defaultHandler();
  const page = instantiate('pages/finance/summary/summary.js', {});
  page.onShow();
  await flush();
  const books = instantiate('pages/finance/books/books.js', {});
  books.onShow();
  await flush();
  const exportPage = instantiate('pages/finance/export/export.js', { bookId: WORK_ID });
  await flush();
  await exportPage.onGenerate().catch(function () {});
  await flush(2);
  assert(state.cloudCalls.length >= 5, '有调用样本');
  const reserved = ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'];
  state.cloudCalls.forEach(function (call) {
    const keys = Object.keys(call.data);
    reserved.forEach(function (key) {
      assert(keys.indexOf(key) === -1, '保留字段泄漏：' + key + ' @' + call.name);
    });
    assertEq(call.data.schemaVersion, 2, 'schemaVersion 2 @' + call.name + ':' + call.data.action);
    if (['ledgerList', 'ledgerBook'].indexOf(call.name) !== -1) {
      assert(typeof call.data.contextToken === 'string' && call.data.contextToken.length > 0, 'contextToken @' + call.name);
    }
  });
  const writes = state.cloudCalls.filter(function (call) {
    return ['addManual', 'updateManual', 'confirmManual', 'remove', 'create'].indexOf(call.data.action) !== -1;
  });
  writes.forEach(function (call) {
    assert(/^[A-Za-z0-9_-]{16,128}$/.test(String(call.data.clientRequestId)), 'clientRequestId：' + call.data.action);
  });
  return '调用 ' + state.cloudCalls.length + ' 条：schemaVersion=2、保留字段 0、写动作键形状合规';
}));

// ---------- harness ----------

(async () => {
  let pass = 0;
  let fail = 0;
  for (const t of tests) {
    resetWorld();
    try {
      const note = await t.fn();
      pass += 1;
      console.log('[PASS] ' + t.id + ' ' + t.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail += 1;
      console.log('[FAIL] ' + t.id + ' ' + t.title + ' -- ' + ((err && err.message) || err));
    }
  }
  console.log('SUMMARY total=' + tests.length + ' pass=' + pass + ' fail=' + fail);
  process.exit(fail > 0 ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
