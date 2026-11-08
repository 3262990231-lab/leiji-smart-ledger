/**
 * AF-A01 · 客户资料、分配与列表一致性定向用例。
 *
 * 证据层：L（真实页面/组件模块 + 隔离云替身；资料三例另接实际 userList.main + 内存集合）。
 * F04 的微信原生触摸（W）和 Android/iPhone（D）不在本脚本执行范围。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK_CLOUD = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const FIXTURE_PATH = path.join(ROOT, 'tools', 'local-test', 'jade-v2', 'fixtures', 'customers.json');
const TEST_SECRET = 'af-a01-local-secret';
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
  return { result: { code: code, message: message || code, requestId: 'af-a01', retryable: code === 'RETRYABLE' } };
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

async function actualDetailPage() {
  const page = instantiate('pages/admin/user-detail/user-detail.js', {}, false);
  page.data.id = 'u1';
  page.data.periodType = 'month';
  page.data.period = '2026-10';
  await page.loadV2();
  assert(page.data.user && page.data.user.canUpdate, '实际 customerDetailV2 未给出财务编辑能力');
  return page;
}

async function actualCase01() {
  resetWorld();
  installActualBackend('finance');
  const before = backendRow('u1');
  const page = await actualDetailPage();
  assertEq(page.data.contactPhone, '', '新手机输入框必须初始为空');
  assert(page.data.phoneMasked.indexOf('*') !== -1, '现有手机掩码需单独显示');
  page.onOpenCodeSheet();
  assertEq(page.data.contactPhone, '', '打开编辑时新手机仍为空');
  assertEq(page.data.contactAddress, before.shop_address, '地址初值必须只取 editableContact.shopAddress');
  page.setData({ codeInput: 'C001' });
  await page.onCodeSave();
  const updates = pageCalls('updateCustomerV2');
  assertEq(updates.length, 1, '只改编号应只有一次更新');
  assert(!Object.prototype.hasOwnProperty.call(updates[0].data, 'contactFields'), '只改编号不得附 contactFields');
  const after = backendRow('u1');
  assertEq(after.internalCode, 'C001', '编号应写入');
  assertEq(after.phone, before.phone, '电话必须逐字节不变');
  assertEq(after.shop_address, before.shop_address, '地址必须逐字节不变');
  assert(after.store_name !== after.shop_address, '门店名不得写回地址');
  page.onUnload();
  return '实际 userList.main：C001；phone/address 不变；contactFields 缺失';
}

async function actualCase02() {
  resetWorld();
  installActualBackend('finance');
  const before = backendRow('u1');
  const page = await actualDetailPage();
  page.onOpenCodeSheet();
  const originalNick = page.data.contactNick;
  const originalAddress = page.data.contactAddress;
  page.setData({ contactNick: '临时名称', contactAddress: '临时地址', contactPhone: '13800009999' });
  page.setData({ contactNick: originalNick, contactAddress: originalAddress, contactPhone: '' });
  await page.onCodeSave();
  assertEq(pageCalls('updateCustomerV2').length, 0, '撤回输入后不得写');

  page.onOpenCodeSheet();
  page.setData({
    contactNick: '新名称',
    contactPhone: '13800009999',
    contactAddress: '新地址 1 号',
  });
  await page.onCodeSave();
  const updates = pageCalls('updateCustomerV2');
  assertEq(updates.length, 1, '变化字段应只更新一次');
  assertEq(updates[0].data.contactFields, {
    nick_name: '新名称',
    phone: '13800009999',
    shop_address: '新地址 1 号',
  }, 'contactFields 只含真实变化项');
  const after = backendRow('u1');
  assertEq(after.nick_name, '新名称');
  assertEq(after.phone, '13800009999');
  assertEq(after.shop_address, '新地址 1 号');
  assert(JSON.stringify(updates[0].data).indexOf('未填手机号') === -1, '占位文案不得入库');
  assert(before.store_name !== after.shop_address, '门店名不得冒充地址');
  page.onUnload();
  return '撤回→更新0；变更→仅 nick_name/phone/shop_address；占位与门店名0写入';
}

async function actualCase03() {
  resetWorld();
  installActualBackend('finance');
  const page = await actualDetailPage();
  page.onOpenCodeSheet();
  page.setData({ contactAddress: '', contactPhone: '' });
  await page.onCodeSave();
  const updates = pageCalls('updateCustomerV2');
  assertEq(updates.length, 1, '清空地址应写一次');
  assertEq(updates[0].data.contactFields, { shop_address: '' }, '显式清空地址只传空串，手机省略');
  assertEq(backendRow('u1').shop_address, '', '实际地址应清空');
  page.onUnload();
  return '地址显式空串写1；手机字段缺失；后端地址实际为空';
}

function employeeRow(memberId, overrides) {
  return Object.assign({
    employeeRef: { kind: 'member', id: 'id-' + (memberId || 'null') },
    memberId: memberId,
    displayName: memberId || '无效成员',
    name: memberId || '无效成员',
    role: 'sales',
    isActive: true,
    syncState: 'ready',
    version: 1,
  }, overrides || {});
}

async function assignmentPage(employeesHandler) {
  resetWorld();
  setAuth('admin', { tenantId: 'tenant-a' });
  state.cloudHandler = function (name, data) {
    if (name === 'authAccount' && data.action === 'refreshContext') return refreshEnvelope();
    if (name === 'userList' && data.action === 'employeesV2') return employeesHandler(data);
    return ok({});
  };
  const page = instantiate('pages/admin/customer-assign/customer-assign.js', { customerId: 'c-1' }, true);
  page._pollDelayMs = 0;
  await waitFor(function () { return page.data.loading === false; }, 'assignment employees');
  return page;
}

async function case04() {
  const pageRows = [];
  for (let i = 0; i < 50; i += 1) {
    pageRows.push(employeeRow(null, { syncState: i % 2 ? 'legacy-unmapped' : 'conflict' }));
  }
  const second = [];
  for (let i = 0; i < 48; i += 1) {
    second.push(employeeRow('bad-' + i, { syncState: ['conflict', 'legacy-unmapped', 'pending'][i % 3] }));
  }
  second.push(employeeRow('mem-good-2'));
  second.push(employeeRow('mem-good-2'));
  const third = [employeeRow('mem-good-3')];
  const pages = {
    '': { items: pageRows, total: 101, nextCursor: 'emp-2' },
    'emp-2': { items: second, total: 101, nextCursor: 'emp-3' },
    'emp-3': { items: third, total: 101, nextCursor: null },
  };
  const page = await assignmentPage(function (data) { return ok(pages[data.cursor || '']); });
  assertEq(page.data.salesList.length, 0, '首屏无 valid sales 时不得伪造');
  assertEq(page.data.salesEmpty, false, '仍有游标时不得显示无业务员');
  assert(page.data.salesHasMore, '首屏必须保留继续加载入口');
  await page.onLoadMoreSales();
  await page.onLoadMoreSales();
  const requests = pageCalls('employeesV2');
  assertEq(requests.map(function (row) { return row.data.limit; }), [50, 50, 50], '每页 limit=50');
  assertEq(requests.map(function (row) { return row.data.cursor; }), [undefined, 'emp-2', 'emp-3'], '游标按页消费');
  assertEq(page.data.salesList.map(function (row) { return row.memberId; }).sort(), ['mem-good-2', 'mem-good-3'], '只出现 ready+active sales');
  page.onPick({ currentTarget: { dataset: { id: 'bad-0' } } });
  assertEq(page.data.pickedMemberId, '', '冲突成员不可选');
  page.onPick({ currentTarget: { dataset: { id: 'mem-good-3' } } });
  assertEq(page.data.pickedMemberId, 'mem-good-3', '后页有效业务员可选');
  page.onUnload();
  return '101条/3页：limit=50×3；首屏0 sales可继续；后页 valid sales 可选，invalid 0';
}

async function assignmentReadyHandler(extraRows) {
  const rows = [employeeRow('mem-sales-a', { displayName: '业务甲' })].concat(extraRows || []);
  return assignmentPage(function () { return ok({ items: rows, total: rows.length, nextCursor: null }); });
}

async function case05() {
  const page = await assignmentReadyHandler();
  page.onPick({ currentTarget: { dataset: { id: 'mem-sales-a' } } });
  state.cloudCalls = [];
  let assignCount = 0;
  let statusCount = 0;
  const assignments = [];
  state.cloudHandler = function (name, data) {
    if (name !== 'userList') return ok({});
    if (data.action === 'assignSales') {
      assignCount += 1;
      assignments.push(JSON.parse(JSON.stringify(data)));
      if (assignCount === 1) {
        const err = new Error('network timeout');
        err.code = 'NETWORK_ERROR';
        throw err;
      }
      return ok({ jobId: 'job-a', selectedCount: 1, succeeded: 1, failed: 0, itemsErrors: [] });
    }
    if (data.action === 'assignmentStatus') {
      statusCount += 1;
      if (statusCount <= 10) return ok({ succeeded: 0, failed: 0, pending: 1, itemsErrors: [] });
      return ok({ succeeded: 1, failed: 0, pending: 0, itemsErrors: [] });
    }
    return ok({});
  };

  await page.onConfirm();
  assertEq(page.data.unknownWrite, true, '未知响应必须显式标 unknown');
  assertEq(page.data.jobActive, false, '未知写不得假装已有 job');
  const firstPending = session.read(PENDING_ROUTE);
  assert(firstPending && firstPending.clientRequestId, '未知写后必须保留原请求键');

  await page.onConfirm();
  assertEq(assignCount, 2, '手动重试才产生第二个写请求');
  assertEq(statusCount, 10, '第二次确认应轮询10次');
  assertEq(page.data.jobActive, true, '10次 pending 后保留 job 与继续查询入口');
  assertEq(assignments[0].clientRequestId, assignments[1].clientRequestId, '手动重试必须复用同一 clientRequestId');
  assertEq(assignments[0].customerIds, assignments[1].customerIds, '手动重试必须复用同一客户载荷');
  assertEq(assignments[0].salesMemberId, assignments[1].salesMemberId, '手动重试必须复用同一业务员');

  await page.onContinueJob();
  assertEq(statusCount, 11, '手动继续只查询同一 job，不再写');
  assertEq(assignCount, 2, '继续查询不得重复分配');
  assertEq(page.data.done, true, 'pending=0 才进入完成态');
  assertEq(session.read(PENDING_ROUTE), null, '完成后清理 pending 元数据');

  resetWorld();
  const partial = await assignmentReadyHandler();
  partial.onPick({ currentTarget: { dataset: { id: 'mem-sales-a' } } });
  state.cloudHandler = function (name, data) {
    if (name !== 'userList') return ok({});
    if (data.action === 'assignSales') return ok({ jobId: 'job-partial', selectedCount: 2 });
    if (data.action === 'assignmentStatus') {
      return ok({ succeeded: 1, failed: 1, pending: 0, itemsErrors: [{ customerId: 'c-2', code: 'NOT_FOUND' }] });
    }
    return ok({});
  };
  await partial.onConfirm();
  assertEq(partial.data.done, true);
  assertEq(partial.data.job.failed, 1, '部分失败必须保留明细');
  assert(partial.data.jadeToastText.indexOf('部分') !== -1 && partial.data.jadeToastKind === 'error', '部分失败须提示');
  partial.onUnload();
  page.onUnload();
  return 'unknown→同键同载荷手动重试；10 pending→手动查询；第11查完成；部分失败可见';
}

async function case06() {
  const page = await assignmentReadyHandler();
  page.onPick({ currentTarget: { dataset: { id: 'mem-sales-a' } } });
  state.cloudHandler = function (name, data) {
    if (name !== 'userList') return ok({});
    if (data.action === 'assignSales') return ok({ jobId: 'job-scope', selectedCount: 1 });
    if (data.action === 'assignmentStatus') return ok({ succeeded: 0, failed: 0, pending: 1 });
    return ok({});
  };
  await page.onConfirm();
  assert(page.data.jobActive, '前置 pending 作业应存在');
  session.updateSession({
    openid: 'acct-finance-b', role: 'finance', profile: { tenant_id: 'yincheng', is_active: true, deleted: false },
    attribution: { tenantId: 'yincheng' },
  });
  assertEq(page.data.jobActive, false, '换 scope 后旧 job 不得显示');
  assertEq(page.data.job, null, '换 scope 后旧结果不得保留');

  state.cloudCalls = [];
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'employeesV2') {
      return ok({ items: [employeeRow('mem-sales-a')], total: 1, nextCursor: null });
    }
    if (name === 'userList' && (data.action === 'assignmentStatus' || data.action === 'assignSales')) {
      throw new Error('cross-scope call forbidden: ' + data.action);
    }
    return ok({});
  };
  const next = instantiate('pages/admin/customer-assign/customer-assign.js', { customerId: 'c-new' }, true);
  await waitFor(function () { return next.data.loading === false; }, 'new scope assignment');
  assertEq(pageCalls('assignmentStatus').length, 0, '换 scope 重入不得查询旧 job');
  assertEq(pageCalls('assignSales').length, 0, '换 scope 重入不得重放旧写');

  resetWorld();
  const invalid = await assignmentReadyHandler();
  invalid.onPick({ currentTarget: { dataset: { id: 'mem-sales-a' } } });
  state.cloudHandler = function (name, data) {
    if (name !== 'userList') return ok({});
    if (data.action === 'assignSales') return ok({ jobId: 'job-invalid', selectedCount: 1 });
    if (data.action === 'assignmentStatus') return fail('JOB_INVALID', '作业已失效');
    return ok({});
  };
  await invalid.onConfirm();
  assertEq(invalid.data.jobActive, false, 'JOB_INVALID 必须结束查询态');
  assert(invalid.data.jobText.indexOf('失效') !== -1, 'JOB_INVALID 需明确结束文案');
  assertEq(session.read(PENDING_ROUTE), null, 'JOB_INVALID 应清理 pending');
  invalid.onUnload();
  next.onUnload();
  page.onUnload();
  return '换账号/租户/身份：旧 job 隐藏且零查询/写；JOB_INVALID 清理并明确结束';
}

const LIST_CONFIGS = [
  {
    label: '客户工具',
    role: 'admin',
    path: 'pages/admin/customer-list/customer-list.js',
    action: 'customersV2',
    name: 'userList',
    id: 'customerId',
  },
  {
    label: '业务员客户',
    role: 'sales',
    path: 'pages/sales/customers/customers.js',
    action: 'customersV2',
    name: 'userList',
    id: 'customerId',
  },
  {
    label: '私有备忘',
    role: 'staff',
    path: 'pages/staff/record/record.js',
    action: 'list',
    name: 'staffNote',
    id: 'noteId',
  },
];

function listItem(config, value) {
  if (config.id === 'noteId') {
    return { noteId: value, title: value, excerpt: value, isPinned: false, version: 1 };
  }
  return { customerId: value, displayName: value, registeredAt: null, currentDebtCents: 0 };
}

function listEnvelope(config, items, nextCursor) {
  return ok({ items: items, total: items.length, nextCursor: nextCursor || null });
}

async function listPage(config) {
  resetWorld();
  setAuth(config.role, { tenantId: 'tenant-a' });
  state.cloudHandler = function () { return listEnvelope(config, [], null); };
  const page = instantiate(config.path, {}, true);
  await waitFor(function () { return page.data.loading === false; }, config.label + ' initial');
  return page;
}

async function case07() {
  for (const config of LIST_CONFIGS) {
    const page = await listPage(config);
    const first = deferred();
    const second = deferred();
    state.cloudHandler = function (name, data) {
      if (name !== config.name || data.action !== config.action) return ok({});
      if (data.query === 'A') return first.promise;
      if (data.query === 'B') return second.promise;
      if (data.query === 'C') return listEnvelope(config, [listItem(config, 'C-new')], null);
      if (data.cursor === 'old-page') return deferredOld.promise;
      return listEnvelope(config, [], null);
    };
    page.setData({ query: 'A' });
    const old = page.loadFirst();
    await waitFor(function () { return state.cloudCalls.filter(function (c) { return c.data && c.data.query === 'A'; }).length > 0; }, config.label + ' A request');
    page.setData({ query: 'B' });
    const fresh = page.loadFirst();
    await waitFor(function () { return state.cloudCalls.filter(function (c) { return c.data && c.data.query === 'B'; }).length > 0; }, config.label + ' B request');
    second.resolve(listEnvelope(config, [listItem(config, 'B-fast')], null));
    await fresh;
    first.resolve(listEnvelope(config, [listItem(config, 'A-late')], null));
    await old;
    assertEq(page.data.query, 'B', config.label + ' 条件保持 B');
    assertEq(page.data.items.map(function (row) { return row[config.id]; }), ['B-fast'], config.label + ' A迟到不得覆盖B');

    const deferredOld = deferred();
    state.cloudHandler = function (name, data) {
      if (name !== config.name || data.action !== config.action) return ok({});
      if (data.cursor === 'old-page') return deferredOld.promise;
      if (data.query === 'C') return listEnvelope(config, [listItem(config, 'C-new')], null);
      return listEnvelope(config, [], null);
    };
    page.setData({ query: 'B' });
    const oldPage = page.loadPage('old-page', false);
    await waitFor(function () { return state.cloudCalls.some(function (c) { return c.data && c.data.cursor === 'old-page'; }); }, config.label + ' old page request');
    page.setData({ query: 'C' });
    const newQuery = page.loadFirst();
    await newQuery;
    deferredOld.resolve(listEnvelope(config, [listItem(config, 'A-page')], null));
    await oldPage;
    assertEq(page.data.items.map(function (row) { return row[config.id]; }), ['C-new'], config.label + ' 旧分页不得追加到新查询');
    page.onUnload();
  }
  return '三列表各自通过 A慢/B快与旧分页/旧finally 检查，最终条件与行均为最新 B/C';
}

async function case08() {
  for (const config of LIST_CONFIGS) {
    resetWorld();
    setAuth(config.role, { tenantId: 'tenant-a' });
    state.cloudHandler = function (name, data) {
      if (name !== config.name || data.action !== config.action) return ok({});
      if (!data.cursor) return listEnvelope(config, [listItem(config, 'keep')], 'next-page');
      const err = new Error('network down');
      err.code = 'NETWORK_ERROR';
      throw err;
    };
    const page = instantiate(config.path, {}, true);
    await waitFor(function () { return page.data.loading === false && page.data.items.length === 1; }, config.label + ' first page');
    await page.onLoadMore();
    assertEq(page.data.items.map(function (row) { return row[config.id]; }), ['keep'], config.label + ' 失败保留旧行');
    assertEq(page.data.failed, false, config.label + ' 分页失败不得冒充首屏失败');
    assert(page.data.pageErrorText, config.label + ' 分页错误必须可见');
    assertEq(page.data.pageErrorCursor, 'next-page', config.label + ' 保留失败 cursor');

    state.cloudHandler = function (name, data) {
      if (name !== config.name || data.action !== config.action) return ok({});
      if (data.cursor === 'next-page') {
        return listEnvelope(config, [listItem(config, 'keep'), listItem(config, 'new')], null);
      }
      return listEnvelope(config, [], null);
    };
    await page.onRetryPage();
    assertEq(page.data.items.map(function (row) { return row[config.id]; }), ['keep', 'new'], config.label + ' 重试只补失败页且去重');
    assertEq(page.data.pageErrorText, '', config.label + ' 重试成功清错误');
    page.onUnload();
  }
  return '三列表下一页失败均保留旧行/cursor/可见重试；重试去重';
}

function detailV2(canUpdate) {
  return {
    profile: {
      customerId: 'c-1',
      displayName: '客户甲',
      phoneMasked: '138****0000',
      registeredAt: null,
      currentDebtCents: 50000,
    },
    internalCode: 'K1',
    assignedSalesId: 'mem-sales-a',
    version: 2,
    capabilities: { canUpdate: canUpdate, canAssign: canUpdate },
    editableContact: canUpdate ? { shopAddress: '真实地址' } : null,
  };
}

function legacyDetail(recent) {
  return legacyOk({
    user: {
      nick_name: '客户甲',
      role: 'user',
      is_active: true,
      total_debt: 500,
      debt_settled_total: 0,
      debt_unlock_until: 0,
      isSelf: false,
    },
    recent: recent || [],
  });
}

async function detailPageFor(role, canUpdate, detailEnvelope) {
  resetWorld();
  setAuth(role, { tenantId: 'tenant-a', memberId: role === 'admin' ? null : 'mem-' + role });
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customerDetailV2') return ok(detailV2(canUpdate));
    if (name === 'userList' && data.action === 'detail') return detailEnvelope || legacyDetail([]);
    if (name === 'statistics') return ok({});
    return ok({});
  };
  const page = instantiate('pages/admin/user-detail/user-detail.js', {}, false);
  page.data.id = 'c-1';
  page.guardVisible();
  await page.loadV2();
  await page.loadDetail();
  return page;
}

async function case09() {
  const finance = await detailPageFor('finance', true, legacyDetail([]));
  assertEq(finance.data.workspaceLabel, '财务工作区', 'finance 中文抬头');
  assertEq(finance.data.user.canSettle, false, 'finance 不呈老板结清动作');
  assertEq(finance.data.user.canUnlock, false, 'finance 不呈老板解锁动作');
  assertEq(finance.data.canManageAccess, false, 'finance 不呈角色/停用/注销');
  const before = state.cloudCalls.length;
  finance.onOpenRoleSheet();
  await finance.onDelete();
  assertEq(finance.data.roleSheetShow, false, 'finance 直接处理器拒绝角色面板');
  assertEq(state.cloudCalls.length, before, 'finance 危险处理器不得发起调用');

  const sales = await detailPageFor('sales', false, fail('FORBIDDEN', '无权读取旧详情'));
  assertEq(sales.data.workspaceLabel, '业务员工作区', 'sales 中文抬头');
  assertEq(sales.data.user.nick_name, '客户甲', '旧详情无权不得抹掉 V2 主数据');
  assertEq(sales.data.recentState, 'forbidden', 'sales 最近记录为无权态');
  assertEq(sales.data.hasManageActions, false, 'sales 无管理动作');

  resetWorld();
  setAuth('admin', { tenantId: 'tenant-a' });
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customerDetailV2') return ok(detailV2(true));
    if (name === 'userList' && data.action === 'detail') return legacyDetail([]);
    return ok({});
  };
  const admin = instantiate('pages/admin/user-detail/user-detail.js', {}, false);
  admin.data.id = 'c-1';
  admin.guardVisible();
  await admin.loadV2();
  await admin.loadDetail();
  assertEq(admin.data.canManageAccess, true, 'admin 保留既有危险动作能力');
  const wxml = read('pages/admin/user-detail/user-detail.wxml');
  assert(wxml.indexOf('{{workspaceLabel}}') !== -1, '抬头必须使用真实角色文案');
  assert(/wx:if="{{canManageAccess}}" bindtap="onOpenRoleSheet"/.test(wxml), '角色动作按能力门控');
  assert(/wx:if="{{canManageAccess}}" bindtap="onToggleActive"/.test(wxml), '停用动作按能力门控');
  assert(/wx:if="{{canManageAccess}}" bindtap="onDelete"/.test(wxml), '注销动作按能力门控');
  finance.onUnload();
  sales.onUnload();
  admin.onUnload();
  return 'finance/sales 中文角色、危险动作0；sales V2资料保留且最近记录无权；admin能力保留';
}

async function case10() {
  const empty = await detailPageFor('finance', true, legacyDetail([]));
  assertEq(empty.data.recentState, 'empty', '[] 必须为 empty');

  const forbidden = await detailPageFor('sales', false, fail('FORBIDDEN', '无权查看'));
  assertEq(forbidden.data.recentState, 'forbidden', '无权必须为 forbidden');
  assert(forbidden.data.recentState !== 'empty', '无权不得写暂无记录');

  const failed = await detailPageFor('finance', true, fail('NETWORK_ERROR', '网络读取失败'));
  assertEq(failed.data.recentState, 'error', '读取失败必须为 error');
  assert(failed.data.recentError.indexOf('网络') !== -1, '失败原因必须可见');

  resetWorld();
  setAuth('finance', { tenantId: 'tenant-a', memberId: 'mem-finance' });
  const held = deferred();
  state.cloudHandler = function (name, data) {
    if (name === 'userList' && data.action === 'customerDetailV2') return ok(detailV2(true));
    if (name === 'userList' && data.action === 'detail') return held.promise;
    return ok({});
  };
  const loading = instantiate('pages/admin/user-detail/user-detail.js', {}, false);
  loading.data.id = 'c-1';
  await loading.loadV2();
  const pending = loading.loadDetail();
  await waitFor(function () { return loading.data.recentState === 'loading'; }, 'recent loading state');
  held.resolve(legacyDetail([]));
  await pending;
  const wxml = read('pages/admin/user-detail/user-detail.wxml');
  ['loading', 'forbidden', 'error', 'empty'].forEach(function (stateName) {
    assert(wxml.indexOf("recentState === '" + stateName + "'") !== -1, '缺最近记录状态 ' + stateName);
  });
  empty.onUnload();
  forbidden.onUnload();
  failed.onUnload();
  loading.onUnload();
  return 'loading/empty/forbidden/error 四态齐全；无权不冒充[]空态';
}

async function case11() {
  const wxml = read('pages/admin/customer-list/customer-list.wxml');
  assert(/data-tap-stop="{{true}}"/.test(wxml), '勾选节点缺 data-tap-stop');
  assert(/catchtap="onToggleSelect"/.test(wxml), '勾选节点必须 catchtap');
  resetWorld();
  setAuth('admin', { tenantId: 'tenant-a' });
  const page = instantiate('pages/admin/customer-list/customer-list.js', {}, false);
  page.data.selectMode = true;
  const comp = instantiateComponent('components/tap-feedback/tap-feedback.js', {
    index: 0, itemId: 'c-1', disabled: false, silentLongPress: false,
  });
  comp.triggerEvent = function (name, detail) {
    comp.events.push({ name: name, detail: detail });
    if (name === 'dbltap' && page.data.selectMode) {
      page.onOpenDetail({ currentTarget: { dataset: { id: 'c-1' } } });
    }
  };
  const isolatedTarget = { dataset: { id: 'c-1', tapStop: true } };
  comp.onTouchStart({ touches: [{ clientX: 1, clientY: 1 }], target: isolatedTarget });
  comp.onTouchEnd({ target: isolatedTarget });
  page.onToggleSelect({ currentTarget: { dataset: { id: 'c-1' } } });
  assertEq(page.data.selectedCount, 1, '隔离后勾选只切换一次');
  assertEq(comp.events.length, 0, 'tap-stop 触摸不得产生行 dbltap');

  page.setData({ selected: {}, selectedCount: 0, selectMode: true });
  const unisolated = instantiateComponent('components/tap-feedback/tap-feedback.js', {
    index: 0, itemId: 'c-1', disabled: false, silentLongPress: false,
  });
  unisolated.triggerEvent = function (name, detail) {
    unisolated.events.push({ name: name, detail: detail });
    if (name === 'dbltap' && page.data.selectMode) {
      page.onOpenDetail({ currentTarget: { dataset: { id: 'c-1' } } });
    }
  };
  const unsafeTarget = { dataset: { id: 'c-1' } };
  unisolated.onTouchStart({ touches: [{ clientX: 1, clientY: 1 }], target: unsafeTarget });
  unisolated.onTouchEnd({ target: unsafeTarget });
  page.onToggleSelect({ currentTarget: { dataset: { id: 'c-1' } } });
  assertEq(page.data.selectedCount, 0, '反例：无隔离时行+勾选两次切换');
  page.onUnload();
  return 'L：tap-stop组件事件0 + 勾选1；无隔离反例2次切换；W/D NOT_RUN';
}

const cases = [
  ['AF-A01-01', actualCase01],
  ['AF-A01-02', actualCase02],
  ['AF-A01-03', actualCase03],
  ['AF-A01-04', case04],
  ['AF-A01-05', case05],
  ['AF-A01-06', case06],
  ['AF-A01-07', case07],
  ['AF-A01-08', case08],
  ['AF-A01-09', case09],
  ['AF-A01-10', case10],
  ['AF-A01-11', case11],
];

async function main() {
  console.log('== AF-A01 run-a01（L：真实页面/组件 + 实际 userList.main 内存联测）==');
  let pass = 0;
  let failed = 0;
  for (const item of cases) {
    try {
      const note = await item[1]();
      pass += 1;
      console.log('[PASS] ' + item[0] + ' L :: ' + note);
      if (item[0] === 'AF-A01-11') console.log('[NOT_RUN] AF-A01-11 W+D :: 未连接微信开发者工具/Android/iPhone，原生触摸不冒充PASS');
    } catch (err) {
      failed += 1;
      console.log('[FAIL] ' + item[0] + ' L :: ' + String((err && err.stack) || err));
    }
  }
  console.log('SUMMARY total=' + cases.length + ' pass=' + pass + ' fail=' + failed);
  console.log('LIMIT: 内存集合/云替身；真实云、部署、微信、Android、iPhone、独立C均未执行。');
  process.exitCode = failed ? 1 : 0;
}

if (require.main === module) {
  main().catch(function (err) {
    console.error('RUNNER_ERROR ' + String((err && err.stack) || err));
    process.exitCode = 1;
  });
}
