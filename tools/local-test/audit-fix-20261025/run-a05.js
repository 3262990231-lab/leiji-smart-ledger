/** AF-A05: actual Page modules + actual userList.main with isolated in-memory SDK.
 * L only; no real cloud/deploy/SMS/WeChat/device/independent review. No evidence writes by default.
 * Harness adapted from accepted run-a01 without executing or changing that runner. */
'use strict';

const fs = require('fs');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '../../..');
const MOCK_CLOUD = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const FIXTURE_PATH = path.join(ROOT, 'tools', 'local-test', 'jade-v2', 'fixtures', 'customers.json');
const TEST_SECRET = 'af-a05-local-secret';
const PENDING_ROUTE = '/pages/admin/customer-assign/customer-assign#pending';

const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK_CLOUD;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK_CLOUD).__mock;
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'userList', 'lib', 'context-v2.js'));
const F = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));

const state = {
  storage: new Map(),
  navCalls: [],
  toasts: [],
  modalCount: 0,
  cloudCalls: [],
  cloudHandler: null,
  app: null,
};

function freshGlobalData() {
  return {
    openid: '', role: '', profile: null, agentCode: '', attribution: null,
    auth: {}, sessionViewState: {}, sessionDrafts: {}, cacheDirty: {},
    jadeIdentity: null, jadeIdentityRevision: 0, authGeneration: 0,
  };
}

state.app = { globalData: freshGlobalData() };

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showLoading() {},
  hideLoading() {},
  showToast(options) { state.toasts.push(options && options.title); },
  showModal(options) {
    state.modalCount += 1;
    return Promise.resolve({ confirm: false, cancel: true, content: options && options.content });
  },
  nextTick(cb) { setTimeout(cb, 0); },
  pageScrollTo() {},
  redirectTo(options) { state.navCalls.push({ type: 'redirectTo', url: options && options.url }); },
  navigateTo(options) { state.navCalls.push({ type: 'navigateTo', url: options && options.url }); },
  navigateBack(options) { state.navCalls.push({ type: 'navigateBack', delta: options && options.delta }); },
  reLaunch(options) { state.navCalls.push({ type: 'reLaunch', url: options && options.url }); },
  cloud: {
    callFunction(options) {
      state.cloudCalls.push({ name: options.name, data: options.data });
      if (options.name === 'authAccount' && options.data && options.data.action === 'refreshContext') {
        return Promise.resolve(refreshEnvelope());
      }
      if (!state.cloudHandler) return Promise.reject(Object.assign(new Error('mock: no handler'), { code: 'NETWORK_ERROR' }));
      return Promise.resolve().then(function () { return state.cloudHandler(options.name, options.data); });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return []; };

const session = require(path.join(ROOT, 'utils', 'session-state.js'));

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function tick(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms || 0); }); }
function ok(data) { return { result: { code: 0, data: data === undefined ? {} : data } }; }
function fail(code, message) {
  return { result: { code: code, message: message || code, requestId: 'af-a05', retryable: code === 'RETRYABLE' } };
}
function legacyOk(data) { return { result: { ok: true, data: data || {} } }; }
function assert(condition, message) { if (!condition) throw new Error(message || 'assertion failed'); }
function assertEq(actual, expected, message) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error((message ? message + ': ' : '') + 'expected ' + e + ', got ' + a);
}
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise(function (res, rej) { resolve = res; reject = rej; });
  return { promise: promise, resolve: resolve, reject: reject };
}
async function waitFor(fn, label, timeoutMs) {
  const deadline = Date.now() + (timeoutMs || 1500);
  while (Date.now() < deadline) {
    if (fn()) return;
    await tick(5);
  }
  throw new Error('wait timeout: ' + label);
}

function resetWorld() {
  state.storage.clear();
  state.navCalls = [];
  state.toasts = [];
  state.modalCount = 0;
  state.cloudCalls = [];
  state.cloudHandler = null;
  state.app = { globalData: freshGlobalData() };
  session.beginRuntime(state.app);
  session.updateSession({ openid: '', role: '', profile: null, attribution: null });
}

function setAuth(role, options) {
  const opts = options || {};
  const now = Date.now();
  const accountId = opts.accountId || ('acct-' + role + '-a');
  const tenantId = opts.tenantId || 'tenant-a';
  const memberId = opts.memberId || (role === 'admin' ? null : ('mem-' + role + '-a'));
  const identity = role === 'admin' ? 'owner' : 'user';
  const contextToken = opts.contextToken || ('ctx-' + role + '-' + now.toString(36));
  session.applyContext({
    sessionToken: 'session-' + role,
    contextToken: contextToken,
    contextVersion: 1,
    expiresAt: now + 7200000,
    sessionExpiresAt: now + 7200000,
    contextExpiresAt: now + 300000,
    accountId: accountId,
    accountRef: accountId,
    identity: identity,
    identities: ['user'],
    nextIdentity: identity,
    role: role,
    routeState: 'ready',
    tenant: { tenantId: tenantId, memberId: memberId },
    tenantDisplayName: '测试代理',
    bindingVersion: 1,
  });
  return contextToken;
}

function loadPage(rel) {
  let definition = null;
  global.Page = function (options) { definition = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!definition) throw new Error('Page() not called: ' + rel);
  return definition;
}

function setByPath(target, key, value) {
  const parts = String(key || '').split('.');
  let node = target;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!node[parts[i]] || typeof node[parts[i]] !== 'object') node[parts[i]] = {};
    node = node[parts[i]];
  }
  node[parts[parts.length - 1]] = value;
}

function instantiate(rel, query, autoLoad) {
  const definition = loadPage(rel);
  const page = { data: clone(definition.data || {}), _events: [], _unloaded: false };
  page.setData = function (patch) {
    Object.keys(patch || {}).forEach(function (key) { setByPath(page.data, key, patch[key]); });
  };
  page.triggerEvent = function (name, detail) { page._events.push({ name: name, detail: detail }); };
  Object.keys(definition).forEach(function (key) {
    if (typeof definition[key] === 'function') page[key] = definition[key];
  });
  if (autoLoad !== false && typeof page.onLoad === 'function') page.onLoad.call(page, query || {});
  return page;
}

function loadComponent(rel) {
  let definition = null;
  global.Component = function (options) { definition = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!definition) throw new Error('Component() not called: ' + rel);
  return definition;
}

function instantiateComponent(rel, properties) {
  const definition = loadComponent(rel);
  const component = {
    data: Object.assign({}, clone(definition.data || {}), properties || {}),
    events: [],
  };
  component.setData = function (patch) { Object.assign(component.data, patch || {}); };
  component.triggerEvent = function (name, detail) { component.events.push({ name: name, detail: detail }); };
  Object.keys(definition.methods || {}).forEach(function (key) { component[key] = definition.methods[key]; });
  return component;
}

function refreshEnvelope() {
  const a = session.authState();
  const now = Date.now();
  return ok({
    serverNowMs: now,
    sessionExpiresAt: now + 3600000,
    contextExpiresAt: now + 300000,
    expiresAt: now + 3600000,
    accountId: a.accountId,
    nextIdentity: a.nextIdentity,
    identity: a.identity,
    role: a.role,
    routeState: a.routeState,
    tenant: a.tenant,
    bindingVersion: a.bindingVersion,
    contextVersion: a.contextVersion,
    contextToken: a.contextToken,
  });
}

function makeContext(accountId, identity, role, tenantId, memberId, authVersion) {
  return contextV2.buildContextRecord({
    accountId: accountId,
    identity: identity,
    tenantId: tenantId,
    memberId: memberId,
    role: role,
    authVersion: authVersion,
    now: Date.now(),
  });
}

function backendSeed(role) {
  const ctx = role === 'finance'
    ? makeContext('acct-finance-a', 'user', 'finance', 'leicheng', 'mem-finance-a', 1)
    : makeContext('acct-admin-a', 'owner', null, 'leicheng', null, 1);
  const customers = clone(F.datasets.cus04.customers).map(function (row) {
    if (row._id !== 'u1') return row;
    return Object.assign({}, row, {
      nick_name: '原名称',
      phone: '13900001166',
      shop_address: '测试路 88 号',
      store_name: '测试门店',
      internalCode: 'OLD',
    });
  });
  return {
    token: ctx.token,
    seed: {
      accounts: clone(F.identities.accounts),
      tenant_memberships: clone(F.identities.memberships),
      owner_entitlements: clone(F.identities.entitlements),
      account_sessions: [ctx.record],
      request_keys: [],
      users: clone(F.identities.staffUsers).concat(customers),
      oil_records: [],
      agent_codes: clone(F.identities.agentCodes),
      stores: clone(F.identities.stores),
      account_credentials: clone(F.identities.credentials),
    },
  };
}

function installActualBackend(role) {
  userList._test.setReferralSecret(TEST_SECRET);
  userList._test.setRomanizer(function (name) { return Array.from(String(name || '')); });
  const built = backendSeed(role || 'finance');
  mock.reset(built.seed);
  mock.setOpenid(role === 'admin' ? 'openid-admin-a' : 'openid-fin-a');
  setAuth(role || 'finance', {
    accountId: role === 'admin' ? 'acct-admin-a' : 'acct-finance-a',
    tenantId: 'leicheng',
    memberId: role === 'admin' ? null : 'mem-finance-a',
    contextToken: built.token,
  });
  state.cloudHandler = function (name, data) {
    if (name === 'authAccount' && data && data.action === 'refreshContext') return refreshEnvelope();
    if (name === 'userList') return userList.main(data).then(function (envelope) { return { result: envelope }; });
    if (name === 'statistics') return ok({});
    return ok({});
  };
  return built.token;
}

function pageCalls(action) {
  return state.cloudCalls.filter(function (call) { return call.data && call.data.action === action; });
}

function backendRow(id) {
  return mock.snapshot('users').filter(function (row) { return row._id === id; })[0];
}

const crypto = require('crypto');
const selectionLib = require(path.join(ROOT, 'cloudfunctions/userList/lib/selection.js'));
const statistics = require(path.join(ROOT, 'utils/statistics.js'));
const db = require(MOCK_CLOUD).database();
const LIST = 'pages/admin/customer-list/customer-list.js';
const ASSIGN = 'pages/admin/customer-assign/customer-assign.js';
const HANDOFF = '/pages/admin/customer-assign/customer-assign#selection';
const traces = [];
const results = [];
const event = id => ({ currentTarget: { dataset: { id: id } } });
const hash = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function note(kind, data) { traces.push(Object.assign({ kind: kind }, data)); }
function sourceSummary(data) {
  return { keys: Object.keys(data).sort(), customerCount: data.customerIds && data.customerIds.length,
    sourceHash: hash(data.customerIds || data.selectionId), targetHash: hash(data.salesMemberId), keyHash: hash(data.clientRequestId) };
}
function installDataset(count) {
  resetWorld();
  installActualBackend('finance');
  const seed = backendSeed('finance').seed;
  // Keep the exact context record corresponding to the currently installed token.
  seed.account_sessions = mock.snapshot('account_sessions');
  seed.users = clone(F.identities.staffUsers).concat(Array.from({ length: count }, (_, i) =>
    Object.assign({}, F.datasets.cus04.customers[0], { _id: 'c' + String(i).padStart(4, '0'),
      _openid: 'local-customer-' + i, accountId: 'local-account-' + i,
      nick_name: '客户' + String(i).padStart(4, '0'), namePinyinKey: 'CUSTOMER' + String(i).padStart(4, '0') })));
  mock.reset(seed); mock.setOpenid('openid-fin-a');
}
async function listPage() {
  const p = instantiate(LIST);
  await waitFor(() => !p.data.loading, 'customer first page');
  assert(!p.data.failed && !p.data.forbidden, 'customer load failed');
  return p;
}
async function assignmentFrom(p) {
  const before = pageCalls('assignSales').length;
  p.onAssignSelected();
  assert(state.navCalls[state.navCalls.length - 1].url.endsWith('?selection=1'), 'new handoff must use short marker URL');
  assertEq(pageCalls('assignSales').length, before, 'confirmation on list does not write');
  const a = instantiate(ASSIGN, { selection: '1' });
  a._pollDelayMs = 0;
  await waitFor(() => !a.data.loading, 'employee first page');
  assert(!a.data.failed && !a.data.forbidden, 'assignment load failed');
  a.onPick(event('mem-sales-a'));
  return a;
}
async function freshAssignment(count) {
  installDataset(count);
  const p = await listPage();
  await p.onSelectAllFiltered();
  assert(p.data.selectionId && p.data.selectedCount === count, 'actual snapshot count');
  return { p: p, a: await assignmentFrom(p) };
}
function writtenCount() { return mock.snapshot('users').filter(x => x.assignedSalesId === 'mem-sales-a' || x.assigned_sales_id === 'mem-sales-a').length; }
async function modify(id, patch) { return db.collection('users').doc(id).update({ data: patch }); }

async function case01() {
  for (const n of [51, 201]) {
    const pair = await freshAssignment(n), p = pair.p, a = pair.a;
    assertEq(p.data.items.length, 20, 'only 20 rows loaded');
    assertEq(a.data.customerCount, n, 'handoff count must come from server');
    await a.onConfirm();
    assert(a.data.done && a.data.job.succeeded === n && a.data.job.pending === 0, 'actual assignment covers full selection');
    const actual = mock.snapshot('users').filter(x => x._id.startsWith('c') && (x.assignedSalesId === 'mem-sales-a' || x.assigned_sales_id === 'mem-sales-a'));
    assertEq(actual.length, n, 'actual SDK writes all selected IDs, no 200 truncate');
    const payload = pageCalls('assignSales')[0].data;
    assert(Object.hasOwn(payload, 'selectionId') && !Object.hasOwn(payload, 'customerIds') && !Object.hasOwn(payload, 'version'), 'snapshot exact one source');
    note('actual-snapshot-assignment', { loaded: p.data.items.length, serverCount: n, succeeded: a.data.job.succeeded,
      actualRows: actual.length, payload: sourceSummary(payload) });
  }
  // Explicit mode retains all IDs as well, without the historical 200 total cap.
  installDataset(201);
  const p = await listPage(); p.onToggleSelectMode();
  const all = mock.snapshot('users').filter(x => x._id.startsWith('c')).map(x => x._id);
  for (const id of all) p.onToggleSelect(event(id));
  const a = await assignmentFrom(p); await a.onConfirm();
  assert(a.data.done && a.data.job.succeeded === 201, '201 explicit IDs must remain usable');
  const payload = pageCalls('assignSales')[0].data;
  assert(payload.customerIds.length === 201 && !Object.hasOwn(payload, 'selectionId'), 'explicit exact one source');
  note('actual-explicit-assignment', { succeeded: a.data.job.succeeded, payload: sourceSummary(payload) });
  // Reject the tempting 20-row substitute for a 201-person server snapshot.
  installDataset(201); const counter = await listPage(); await counter.onSelectAllFiltered();
  assert(counter.data.selectedCount !== counter.data.items.length, 'negative control: loaded20 cannot masquerade as201');
  note('rejected-loaded20-as201', { loaded: 20, selected: counter.data.selectedCount });
}

async function case02() {
  installDataset(51); const p = await listPage(); await p.onSelectAllFiltered();
  const first = p.data.items[0].customerId; await p.onToggleSelect(event(first));
  assertEq(p.data.selectedCount, 50, 'exclude rebuild actual server count');
  assert(!p.data.selectionConfirmed && p.data.excluded[first], 'exclude invalidates confirmation');
  const actual = state.cloudHandler;
  let failPage = true;
  state.cloudHandler = (name, req) => req.action === 'customersV2' && req.cursor && failPage
    ? (failPage = false, fail('RETRYABLE')) : actual(name, req);
  await p.onLoadMore();
  assert(p.data.pageErrorText && p.data.items.length === 20 && p.data.selectedCount === 50, 'page failure preserves range');
  await p.onRetryPage();
  assertEq(p.data.items.length, 40, 'real next page retry');
  const second = p.data.items[25].customerId;
  await p.onToggleSelect(event(second)); await p.onToggleSelect(event(first));
  assertEq(p.data.selectedCount, 50, 'include/exclude server count');
  assert(p.data.included[first] && p.data.excluded[second], 'include/exclude cross-page retained');
  p.onAssignSelected(); assert(p.data.selectionConfirmed, 'fresh click confirms range');
  const token = p.data.selectionId; p.onHide(); p.onShow();
  assert(p.data.selectionConfirmed && p.data.selectionId === token, 'return preserves same range');
  p.onUnload(); const restored = await listPage();
  assert(restored.data.selectionId === token && restored.data.selectionConfirmed && restored.data.excluded[second], 'same-session reload retains range');

  // Change actual membership while a rebuild is in flight; response must require a fresh click.
  let gate = deferred(), captured;
  state.cloudHandler = async (name, req) => {
    if (req.action === 'createCustomerSelection') { captured = req; await gate.promise; }
    return actual(name, req);
  };
  const navBefore = state.navCalls.length;
  const rebuilding = restored.onToggleSelect(event(second));
  await waitFor(() => captured, 'rebuild request');
  assert(!restored.data.selectionId && restored.data.selectionBusy && !restored.data.selectionConfirmed, 'old range unusable immediately');
  restored.onAssignSelected(); assertEq(state.navCalls.length, navBefore, 'old click cannot navigate during rebuild');
  const template = clone(mock.snapshot('users').find(x => x._id === first));
  await db.collection('users').add({ data: Object.assign({}, template, { _id: 'c-new', accountId: 'local-new', _openid: 'local-new' }) });
  gate.resolve(); await rebuilding;
  assertEq(restored.data.selectedCount, 52, 'server sees customer added during rebuild');
  assert(!restored.data.selectionConfirmed && state.navCalls.length === navBefore, 'new count needs new action');
  note('membership-added-during-rebuild', { oldCount: 50, newCount: restored.data.selectedCount, confirmed: false });
  // Equal count, different members still yields a new range and no inherited confirmation.
  restored.onAssignSelected(); assert(restored.data.selectionConfirmed, 'confirm 52');
  state.cloudHandler = actual;
  await modify('c0002', { deleted: true });
  await db.collection('users').add({ data: Object.assign({}, template, { _id: 'c-replacement', accountId: 'local-replacement', _openid: 'local-replacement' }) });
  const old = restored.data.selectionId;
  await restored.rebuildSelection();
  assertEq(restored.data.selectedCount, 52, 'same count membership changed');
  assert(restored.data.selectionId !== old && !restored.data.selectionConfirmed, 'same count cannot inherit confirmation');
  note('same-count-different-members', { count: 52, sourceChanged: true, confirmed: false });

  // A previous read may finish after switching mode and acquiring a new snapshot.
  const pending = [];
  state.cloudHandler = (name, req) => {
    if (req.action !== 'createCustomerSelection') return actual(name, req);
    const d = deferred(); pending.push({ d: d, req: req }); return d.promise;
  };
  const one = restored.onSelectAllFiltered(); await waitFor(() => pending.length === 1, 'old selection read');
  restored.onSelectExplicit(); const two = restored.onSelectAllFiltered(); await waitFor(() => pending.length === 2, 'new selection read');
  pending[1].d.resolve(await actual('userList', pending[1].req)); await two;
  const latest = restored.data.selectionId; const latestCount = restored.data.selectedCount;
  pending[0].d.resolve(ok({ selectionId: 'old-late-read', count: 1, expiresAt: new Date(Date.now() + 3600000).toISOString() })); await one;
  assert(restored.data.selectionId === latest && restored.data.selectedCount === latestCount && !restored.data.selectionBusy, 'late success/finally cannot overwrite new range');
  note('rejected-late-response', { latestCount: latestCount, oldCount: 1, retainedLatest: true });
  const lateError = restored.onSelectAllFiltered(); await waitFor(() => pending.length === 3, 'late error read');
  restored.onSelectExplicit(); const newer = restored.onSelectAllFiltered(); await waitFor(() => pending.length === 4, 'new read before old error');
  pending[3].d.resolve(await actual('userList', pending[3].req)); await newer;
  const currentId = restored.data.selectionId;
  pending[2].d.resolve(fail('FORBIDDEN')); await lateError;
  assert(restored.data.selectionId === currentId && !restored.data.forbidden && !restored.data.selectionBusy,
    'late error/finally cannot poison newer range');
  const interrupted = restored.onSelectAllFiltered(); await waitFor(() => pending.length === 5, 'read before same-condition reload');
  await restored.loadFirst();
  pending[4].d.resolve(await actual('userList', pending[4].req)); await interrupted;
  assert(!restored.data.selectionId && !restored.data.selectionBusy, 'query generation change cancels old snapshot read');
  state.cloudHandler = actual;
  restored.onKeywordInput({ detail: { value: 'new typed query' } });
  const nav = state.navCalls.length; restored.onAssignSelected();
  assert(!restored.data.selectionId && state.navCalls.length === nav, 'typed query invalidates before search');
  const beforeToggle = Object.keys(restored.data.excluded).length;
  await restored.onToggleSelect(event(first));
  assertEq(Object.keys(restored.data.excluded).length, beforeToggle, 'old displayed rows cannot be selected under a typed new query');
  note('rejected-old-snapshot-new-filter', { blocked: true });
  restored.setData({ query: '' }); await restored.loadFirst(); await restored.onSelectAllFiltered();
  restored.onSortTap({ currentTarget: { dataset: { sort: 'registeredDesc' } } });
  assert(!restored.data.selectionId, 'sort change invalidates'); await waitFor(() => !restored.data.loading, 'sort reload');
  await restored.onSelectAllFiltered();
  restored.onFilterTap({ currentTarget: { dataset: { filter: 'debt' } } });
  assert(!restored.data.selectionId, 'filter invalidates'); await waitFor(() => !restored.data.loading, 'filter reload');
  await restored.onSelectAllFiltered(); assertEq(restored.data.selectedCount, 0, 'zero-range genuine backend');
  const noNav = state.navCalls.length; restored.onAssignSelected(); assertEq(state.navCalls.length, noNav, 'zero count blocked');
  restored.setData({ filter: 'all' }); await restored.loadFirst(); await restored.onSelectAllFiltered();
  const periodOf = statistics.currentPeriod;
  try { statistics.currentPeriod = () => '2099-12'; restored.onShow(); assert(!restored.data.selectionId, 'month rollover invalidates'); }
  finally { statistics.currentPeriod = periodOf; }
  await restored.onSelectAllFiltered(); setAuth('sales'); restored.onShow();
  assert(!restored.data.selectionId, 'identity invalidates');
  const requests = pageCalls('createCustomerSelection').length; await restored.onSelectAllFiltered();
  assertEq(pageCalls('createCustomerSelection').length, requests, 'sales cannot acquire assignment snapshot');
  // Malformed public metadata and late errors cannot reactivate a usable snapshot.
  installDataset(51); const bad = await listPage();
  const metadata = [ { selectionId: '', count: 51 }, { selectionId: 'x', count: -1 },
    { selectionId: 'x', count: 1.5 }, { selectionId: 'x', count: Infinity }, { selectionId: 'x', count: 51, expiresAt: 'tomorrow' },
    { selectionId: 'x', count: 51, expiresAt: '2099-02-30T00:00:00.000Z' } ];
  for (const response of metadata) {
    state.cloudHandler = () => ok(Object.assign({ expiresAt: new Date(Date.now() + 60000).toISOString() }, response));
    await bad.onSelectAllFiltered(); assert(!bad.data.selectionId && !bad.data.selectionBusy, 'invalid metadata rejected');
  }
  note('scope-condition-and-response-guards', { query: true, sort: true, filter: true, month: true, identity: true, zero: true, malformed: metadata.length });
}

async function case03() {
  for (const kind of ['signature', 'expiry', 'tenant', 'digest']) {
    const pair = await freshAssignment(51), a = pair.a;
    const source = selectionLib.decode(a.data.selectionId, TEST_SECRET);
    if (kind === 'signature') a.setData({ selectionId: a.data.selectionId.slice(0, -1) + (a.data.selectionId.endsWith('A') ? 'B' : 'A') });
    if (kind === 'expiry') a.setData({ selectionId: selectionLib.encode(Object.assign({}, source, { expiresAt: Date.now() - 1 }), TEST_SECRET) });
    if (kind === 'tenant') a.setData({ selectionId: selectionLib.encode(Object.assign({}, source, { tenantId: 'yincheng' }), TEST_SECRET) });
    if (kind === 'digest') await modify('c0002', { deleted: true });
    const actual = state.cloudHandler; let code;
    state.cloudHandler = async (name, req) => { const envelope = await actual(name, req); if (req.action === 'assignSales') code = envelope.result.code; return envelope; };
    await a.onConfirm();
    assertEq(code, kind === 'digest' ? 'SELECTION_STALE' : 'SELECTION_INVALID', 'actual backend rejection ' + kind);
    assert(a.data.selectionInvalid && !a.data.done && !a.data.selectionId && !a.data.customerIds.length, 'known invalid source blocks without fallback');
    assertEq(writtenCount(), 0, 'rejected selection performs zero customer writes');
    assertEq(pageCalls('assignSales').length, 1, 'no automatic fallback request');
    if (kind === 'digest') {
      pair.p.onShow();
      assert(!pair.p.data.selectionId && !pair.p.data.selectionConfirmed, 'return to list cannot reuse rejected snapshot');
    }
    note('actual-backend-rejection', { input: kind, code: code, writes: writtenCount(), fallback: false });
  }
  // First write really succeeds; lose its response, mutate membership, retry same payload.
  const pair = await freshAssignment(51), a = pair.a; const actual = state.cloudHandler;
  let first = true, retryCode;
  state.cloudHandler = async (name, req) => {
    const result = await actual(name, req);
    if (req.action === 'assignSales' && first) { first = false; assertEq(result.result.code, 0, 'first actual write'); return fail('RETRYABLE'); }
    if (req.action === 'assignSales') retryCode = result.result.code;
    return result;
  };
  await a.onConfirm(); assert(a.data.unknownWrite && !a.data.done && writtenCount() === 51, 'lost response after real write');
  const pending = clone(session.read(PENDING_ROUTE));
  await modify('c0002', { deleted: true }); await a.onConfirm();
  assertEq(retryCode, 'SELECTION_STALE', 'actual retry digest rejection');
  assert(a.data.reconciliationRequired && session.read(PENDING_ROUTE).clientRequestId === pending.clientRequestId, 'unknown stale preserves pending key');
  const writes = pageCalls('assignSales').length; await a.onConfirm(); assertEq(pageCalls('assignSales').length, writes, 'reconciliation blocks new writes');
  const re = instantiate(ASSIGN, { ids: 'new-unrelated-id' }); await waitFor(() => !re.data.loading, 'reconciliation reentry');
  assert(re.data.reconciliationRequired && !re.data.customerIds.length && re.data.selectionId === pending.selectionId, 'reconciliation overrides new explicit handoff');
  note('unknown-actual-write-stale', { originalWritten: 51, retryCode: retryCode, retainedKeyHash: hash(pending.clientRequestId), newWritesBlocked: true });

  // INVALID after an unknown response also preserves the original operation (actual backend signature check).
  const invalid = await freshAssignment(51), invalidBackend = state.cloudHandler;
  invalid.a.setData({ selectionId: invalid.a.data.selectionId.slice(0, -1) + '!' });
  let unknownOnce = true, invalidCode;
  state.cloudHandler = async (name, req) => {
    if (req.action === 'assignSales' && unknownOnce) { unknownOnce = false; return fail('RETRYABLE'); }
    const result = await invalidBackend(name, req);
    if (req.action === 'assignSales') invalidCode = result.result.code;
    return result;
  };
  await invalid.a.onConfirm(); const originalInvalid = clone(session.read(PENDING_ROUTE));
  await invalid.a.onConfirm();
  assertEq(invalidCode, 'SELECTION_INVALID', 'actual invalid on unknown retry');
  assert(invalid.a.data.reconciliationRequired && session.read(PENDING_ROUTE).clientRequestId === originalInvalid.clientRequestId,
    'unknown INVALID retains original pending');
  note('unknown-invalid-reconciliation', { retryCode: invalidCode, pendingRetained: true });

  // Expired public metadata on an unknown operation blocks locally, retaining the opaque original source.
  const exp = await freshAssignment(51); state.cloudHandler = () => fail('RETRYABLE');
  await exp.a.onConfirm(); const old = session.read(PENDING_ROUTE);
  old.expiresAt = new Date(Date.now() - 1).toISOString(); session.write(PENDING_ROUTE, old);
  const count = pageCalls('assignSales').length;
  const expired = instantiate(ASSIGN, { ids: 'replacement' }); await waitFor(() => !expired.data.loading, 'expired unknown reentry');
  await expired.onConfirm();
  assert(expired.data.reconciliationRequired && pageCalls('assignSales').length === count && session.read(PENDING_ROUTE).selectionId === old.selectionId, 'unknown expiry cannot renew or clear pending');
  note('rejected-unknown-new-key-or-snapshot', { expired: true, requestHashRetained: hash(old.clientRequestId), writesAfterExpiry: 0 });
}

async function case04() {
  const pair = await freshAssignment(51), a = pair.a; const actual = state.cloudHandler;
  const before = pageCalls('assignSales').length;
  a.setData({ customerIds: ['c0000'] }); await a.onConfirm();
  assertEq(pageCalls('assignSales').length, before, 'direct handler dual-source rejected');
  a.setData({ customerIds: [], selectionId: '' }); await a.onConfirm();
  assertEq(pageCalls('assignSales').length, before, 'direct handler empty source rejected');
  a.setData({ selectionId: pair.p.data.selectionId });
  note('rejected-dual-source-outbound', { outboundWrites: 0 });
  let pendingStatus = true;
  state.cloudHandler = (name, req) => req.action === 'assignmentStatus' && pendingStatus
    ? ok({ succeeded: 0, failed: 0, pending: 51 }) : actual(name, req);
  await a.onConfirm();
  assert(a.data.jobActive && pageCalls('assignmentStatus').length === 10 && pageCalls('assignSales').length === 1, 'ten polls preserve pending job');
  const original = clone(session.read(PENDING_ROUTE));
  await a.onContinueJob(); assertEq(pageCalls('assignmentStatus').length, 20, 'manual continue polls same job');
  const requests = pageCalls('assignmentStatus'); assert(requests.every(x => x.data.jobId === original.jobId), 'all polls same job');
  // An expired source must not prevent querying a known job; an unrelated handoff must not replace it.
  session.write(PENDING_ROUTE, Object.assign({}, original, { expiresAt: new Date(Date.now() - 1).toISOString() }));
  session.write(HANDOFF, { scopeSignature: session.capture().signature, confirmed: true, customerIds: ['c0001'], count: 1 });
  a.onUnload();
  const re = instantiate(ASSIGN, { selection: '1' }); re._pollDelayMs = 0;
  await waitFor(() => !re.data.loading && !re.data.submitting, 'known job reentry');
  assert(re.data.jobActive && re.data.customerCount === 51 && pageCalls('assignSales').length === 1, 'old pending job takes precedence');
  pendingStatus = false; await re.onContinueJob();
  assert(re.data.done && !session.read(PENDING_ROUTE), 'actual assignmentStatus completes original job');
  note('known-job-recovery', { automaticInitialPolls: 10, manualPolls: 10, reentryPolls: 10, assignmentWrites: 1, actualCompletion: true });

  // In-flight write-pending reentry is unknown. Manual retry uses the exact original source/key/target.
  const unknown = await freshAssignment(51); const backend = state.cloudHandler;
  const gate = deferred(); let received;
  state.cloudHandler = async (name, req) => {
    const result = await backend(name, req);
    if (req.action === 'assignSales' && !received) { received = req; await gate.promise; }
    return result;
  };
  const inFlight = unknown.a.onConfirm(); await waitFor(() => received, 'write started');
  assertEq(session.read(PENDING_ROUTE).status, 'write-pending', 'persist before await');
  unknown.a.onUnload();
  const again = instantiate(ASSIGN, { ids: 'unrelated' }); again._pollDelayMs = 0;
  await waitFor(() => !again.data.loading, 'write-pending reentry');
  assert(again.data.unknownWrite && !again.data.jobActive && pageCalls('assignSales').length === 1, 'reentry never automatically replays unknown write');
  const frozen = clone(session.read(PENDING_ROUTE));
  again.setData({ selectionId: 'substituted-new-snapshot' }); await again.onConfirm();
  assertEq(pageCalls('assignSales').length, 1, 'unknown cannot change source');
  again.setData({ selectionId: frozen.selectionId, pendingClientRequestId: 'replacement-key' }); await again.onConfirm();
  assertEq(pageCalls('assignSales').length, 1, 'unknown cannot change key');
  again.setData({ pendingClientRequestId: frozen.clientRequestId });
  await again.onConfirm();
  assert(again.data.done && pageCalls('assignSales').length === 2, 'manual same-key retry can recover actual backend result');
  assertEq(pageCalls('assignSales')[0].data, pageCalls('assignSales')[1].data, 'actual outbound identical original payload');
  gate.resolve(); await inFlight;
  assert(!session.read(PENDING_ROUTE), 'late old response cannot recreate completed pending');
  note('unknown-manual-same-payload', { source: sourceSummary(received), sameOutboundPayload: true, automaticReplay: false, idempotencyRecords: mock.snapshot('request_keys').length });

  // Account/role/tenant switch: old pending is invisible and late responses do not populate the new page.
  const isolate = await freshAssignment(51), active = state.cloudHandler, late = deferred(); let began;
  state.cloudHandler = (name, req) => { if (req.action === 'assignSales') { began = true; return late.promise; } return active(name, req); };
  const op = isolate.a.onConfirm(); await waitFor(() => began, 'scope request started');
  setAuth('finance', { accountId: 'other-account', tenantId: 'other-tenant', memberId: 'other-member' });
  late.resolve(ok({ jobId: 'old-job-response' })); await op;
  assert(isolate.a.data.forbidden && !isolate.a.data.jobActive && !isolate.a.data.selectionId, 'scope switch drops old response and page source');
  state.cloudHandler = () => ok({ items: [], nextCursor: null });
  const scoped = instantiate(ASSIGN, { ids: 'only-new-id' }); await waitFor(() => !scoped.data.loading, 'new scope page');
  assert(!scoped.data.unknownWrite && !scoped.data.jobActive && scoped.data.customerIds[0] === 'only-new-id', 'other scope does not inherit pending');
  assertEq(pageCalls('assignmentStatus').length, 0, 'new scope never queries old job');
  setAuth('sales'); const unauthorized = instantiate(ASSIGN, { ids: 'c0000' });
  const writes = pageCalls('assignSales').length; await unauthorized.onConfirm();
  assert(unauthorized.data.forbidden && pageCalls('assignSales').length === writes, 'sales direct assignment denied locally');
  note('scope-manager-isolation', { lateResponseDropped: true, oldJobQueries: 0, salesWrites: 0 });
}

async function run() {
  results.length = 0; traces.length = 0;
  const cases = [case01, case02, case03, case04];
  for (let i = 0; i < cases.length; i += 1) {
    const caseId = 'AF-A05-0' + (i + 1);
    try { await cases[i](); results.push({ caseId: caseId, L: 'PASS', W: 'NOT_RUN', D: 'NOT_RUN', cloud: 'NOT_RUN', C: 'NOT_RUN' }); console.log('PASS ' + caseId + ' L'); }
    catch (e) { results.push({ caseId: caseId, L: 'FAIL', message: e.stack }); console.error('FAIL ' + caseId + ': ' + e.stack); }
  }
  const failed = results.filter(x => x.L === 'FAIL').length;
  console.log(JSON.stringify({ results: results, traces: traces, pass: 4 - failed, fail: failed, layer: 'L', sdk: 'in-memory', realCloud: false }));
  console.log('AF_A05 PASS=' + (4 - failed) + ' FAIL=' + failed + ' CASE_IDS=4; W/D/cloud/C NOT_RUN');
  if (failed) process.exitCode = 1;
  return { results: results, traces: traces };
}
if (require.main === module) run().catch(e => { console.error(e.stack); process.exitCode = 1; });
module.exports = { run, results, traces, installDataset, listPage, assignmentFrom, freshAssignment, state, session, instantiate, mock };

