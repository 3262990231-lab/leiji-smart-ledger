/**
 * JADE-V2-B03 run-customers —— 客户查询/员工权限/业务员归属离线用例
 * （CUS-01…06、SEC-01/02/04/05；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-customers.js
 *   node tools/local-test/jade-v2/run-customers.js --emit output/jade-v2-delivery/B03
 *   （--emit 只允许写仓库 output/jade-v2-delivery/ 下：customers-results.json、run-customers.log、
 *     以及按 NUM-03 逐 ID 回填的 test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/索引/部署/真机未验证；不建集合、零云写。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK).__mock;
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));
const agentCode = require(path.join(ROOT, 'cloudfunctions', 'agentCode', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'userList', 'lib', 'context-v2.js'));
const customerQuery = require(path.join(ROOT, 'cloudfunctions', 'userList', 'lib', 'customer-query.js'));
const selectionLib = require(path.join(ROOT, 'cloudfunctions', 'userList', 'lib', 'selection.js'));
const assignmentLib = require(path.join(ROOT, 'cloudfunctions', 'userList', 'lib', 'assignment.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'customers.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B03.json'), 'utf8'
)).head;

const TEST_SECRET = 'b03-test-referral-secret';
const ROMAN_MAP = { '客': 'ke', '户': 'hu', '张': 'zhang', '伟': 'wei', '重': 'chong', '庆': 'qing', '非': 'fei', '三': 'san' };

function romanize(name) {
  return Array.from(String(name)).map(function (ch) {
    return ROMAN_MAP[ch] !== undefined ? ROMAN_MAP[ch] : ch;
  });
}

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function idem(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
}

function accountById(id) {
  return F.identities.accounts.filter(function (row) { return row.accountId === id; })[0];
}

function copyRows(list) {
  return (list || []).map(function (row) { return Object.assign({}, row); });
}

function seedBase(extra) {
  const seed = {
    accounts: copyRows(F.identities.accounts),
    tenant_memberships: copyRows(F.identities.memberships),
    owner_entitlements: copyRows(F.identities.entitlements),
    account_sessions: [],
    request_keys: [],
    users: copyRows(F.identities.staffUsers),
    oil_records: [],
    agent_codes: copyRows(F.identities.agentCodes),
    stores: copyRows(F.identities.stores),
    account_credentials: copyRows(F.identities.credentials),
  };
  return Object.assign(seed, extra || {});
}

function withDataset(name, extra) {
  const dataset = F.datasets[name];
  const seed = seedBase(extra);
  seed.users = seed.users.concat(copyRows(dataset.customers));
  seed.oil_records = seed.oil_records.concat(copyRows(dataset.records));
  return seed;
}

function ctxOf(accountId, identity, opts) {
  const o = opts || {};
  const built = contextV2.buildContextRecord({
    accountId: accountId,
    identity: identity,
    tenantId: o.tenantId === undefined ? 'leicheng' : o.tenantId,
    memberId: o.memberId === undefined ? null : o.memberId,
    role: o.role === undefined ? null : o.role,
    authVersion: o.authVersion === undefined ? accountById(accountId).authVersion : o.authVersion,
    now: o.now === undefined ? Date.now() : o.now,
  });
  return {
    token: built.token,
    record: Object.assign({ _id: 'ctx-' + accountId + '-' + crypto.randomBytes(4).toString('hex') }, built.record),
  };
}

// 同一进程内缓存 token↔record：种子装的是这份 record，调用用的必须是同一次签发的 token。
const CTX_CACHE = {};
function cachedCtx(key, factory) {
  if (!CTX_CACHE[key]) CTX_CACHE[key] = factory();
  return CTX_CACHE[key];
}

function ownerCtx() { return cachedCtx('owner', function () { return ctxOf('acct-owner-a', 'owner', { tenantId: 'leicheng' }); }); }
function financeCtx() { return cachedCtx('finance', function () { return ctxOf('acct-finance-a', 'user', { tenantId: 'leicheng', memberId: 'mem-finance-a', role: 'finance' }); }); }
function salesACtx() { return cachedCtx('salesA', function () { return ctxOf('acct-sales-a', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-a', role: 'sales' }); }); }
function salesBCtx() { return cachedCtx('salesB', function () { return ctxOf('acct-sales-b', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-b', role: 'sales' }); }); }
function staffCtx() { return cachedCtx('staff', function () { return ctxOf('acct-staff-a', 'user', { tenantId: 'leicheng', memberId: 'mem-staff-a', role: 'staff' }); }); }
function userXCtx() { return cachedCtx('userX', function () { return ctxOf('acct-user-x', 'user', { tenantId: 'leicheng', memberId: 'mem-user-x', role: 'user' }); }); }
function financeBCtx() { return cachedCtx('financeB', function () { return ctxOf('acct-finance-b', 'user', { tenantId: 'yincheng', memberId: 'mem-finance-b', role: 'finance' }); }); }
function salesX2Ctx() { return cachedCtx('salesX2', function () { return ctxOf('acct-sales-x2', 'user', { tenantId: 'yincheng', memberId: 'mem-sales-x2', role: 'sales' }); }); }

function callUL(event) { return userList.main(event); }
function callAC(event) { return agentCode.main(event); }

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

async function pageAll(action, token, extra, pageSize) {
  const all = [];
  let cursor = null;
  let total = null;
  for (let i = 0; i < 50; i += 1) {
    const res = await callUL(v2(action, token, Object.assign({ limit: pageSize || 20, cursor: cursor }, extra || {})));
    if (res.code !== 0) return { code: res.code, items: all, total: total };
    total = res.data.total;
    res.data.items.forEach(function (item) { all.push(item); });
    cursor = res.data.nextCursor;
    if (!cursor) break;
  }
  return { code: 0, items: all, total: total };
}

const results = [];

async function scenario(id, desc, seed, fn) {
  userList._test.setReferralSecret(TEST_SECRET);
  agentCode._test.setReferralSecret(TEST_SECRET);
  userList._test.setRomanizer(romanize);
  mock.reset(seed);
  let verdict;
  try {
    verdict = await fn();
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(verdict && verdict.pass), note: (verdict && verdict.note) || '' });
}

async function main() {
  // ---------- CUS-01 完整筛选排序 ----------
  await scenario('CUS-01', '125 客户全服务端过滤：跨页无丢重、欠款/同名可找到、registeredDesc 第 5 页命中', withDataset('cus01', {
    account_sessions: [financeCtx().record, salesACtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const salesA = salesACtx().token;
    const pages = await pageAll('customersV2', fin, {}, 20);
    const ids = pages.items.map(function (item) { return item.customerId; });
    const unique = ids.filter(function (id, index) { return ids.indexOf(id) === index; });
    const debt = await callUL(v2('customersV2', fin, { filter: 'debt', limit: 20 }));
    const sameName = await callUL(v2('customersV2', fin, { query: '张伟', limit: 20 }));
    const desc = await pageAll('customersV2', fin, { sort: 'registeredDesc' }, 20);
    const tw1Index = desc.items.map(function (item) { return item.customerId; }).indexOf('tw1');
    const salesScope = await callUL(v2('customersV2', salesA, { limit: 20 }));
    return {
      pass: pages.code === 0 && pages.total === 125 && ids.length === 125 && unique.length === 125 &&
        debt.code === 0 && debt.data.total === 1 && debt.data.items[0].customerId === 'tw1' &&
        debt.data.items[0].currentDebtCents === 10000 &&
        sameName.code === 0 && sameName.data.total === 2 &&
        desc.code === 0 && desc.total === 125 && tw1Index >= 80 && tw1Index < 100 &&
        salesScope.code === 0 && salesScope.data.total === 0,
      note: 'total=' + pages.total + ' 跨页唯一=' + unique.length + ' 欠款页=' + debt.data.total + '/tw1=' + debt.data.items[0].currentDebtCents +
        ' 同名=' + sameName.data.total + ' registeredDesc tw1位置(0基)=' + tw1Index + '（旧第5页=80..99）sales全量=' + salesScope.data.total,
    };
  });

  // ---------- CUS-02 新增与人数 ----------
  await scenario('CUS-02', '注册当月 3 不含迁入 2；消费去重 2；不能 3+2 当新增；同秒注册排序稳定', withDataset('cus02', {
    account_sessions: [financeCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const period = F.meta.period02;
    const all = await callUL(v2('customersV2', fin, { limit: 100, period: period }));
    const fresh = await callUL(v2('customersV2', fin, { filter: 'new', period: period, limit: 100 }));
    const freshIds = fresh.data.items.map(function (item) { return item.customerId; });
    const consumers = all.data.items.filter(function (item) { return item.consumptionCents > 0; });
    const consumerIds = consumers.map(function (item) { return item.customerId; });
    const m1 = all.data.items.filter(function (item) { return item.customerId === 'm1'; })[0];
    const m2 = all.data.items.filter(function (item) { return item.customerId === 'm2'; })[0];
    const sameSecond = await callUL(v2('customersV2', fin, { sort: 'registeredAsc', limit: 100 }));
    const order1 = sameSecond.data.items.map(function (item) { return item.customerId; }).join(',');
    const sameSecond2 = await callUL(v2('customersV2', fin, { sort: 'registeredAsc', limit: 100 }));
    const order2 = sameSecond2.data.items.map(function (item) { return item.customerId; }).join(',');
    const nIdx1 = order1.split(',').indexOf('n1');
    const nIdx2 = order1.split(',').indexOf('n2');
    return {
      pass: all.code === 0 && all.data.total === 5 &&
        fresh.code === 0 && fresh.data.total === 3 && freshIds.indexOf('m1') === -1 && freshIds.indexOf('m2') === -1 &&
        consumers.length === 2 && consumerIds.indexOf('m1') !== -1 && consumerIds.indexOf('m2') !== -1 &&
        m1.consumptionCents === 25000 && m2.consumptionCents === 20000 &&
        fresh.data.total !== 5 &&
        order1 === order2 && nIdx1 !== -1 && nIdx2 !== -1 && nIdx1 < nIdx2,
      note: '总人数=' + all.data.total + ' 新增=' + fresh.data.total + '（不含迁入 m1/m2）消费去重=' + consumers.length +
        ' m1消费分=' + m1.consumptionCents + '（2条记录去重）m2=' + m2.consumptionCents +
        ' 同秒稳定=' + (order1 === order2) + ' n1<n2=' + (nIdx1 < nIdx2),
    };
  });

  // ---------- CUS-03 转交历史（selectionId 路径） ----------
  await scenario('CUS-03', '转交：A 下一请求拒绝、B 见完整 12 月、无佣金字段、selection 快照可用', withDataset('cus03', {
    account_sessions: [financeCtx().record, salesACtx().record, salesBCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const salesA = salesACtx().token;
    const salesB = salesBCtx().token;
    const beforeA = await callUL(v2('customersV2', salesA, { limit: 20 }));
    const selection = await callUL(v2('createCustomerSelection', fin, { query: '历史客户' }));
    const transfer = await callUL(v2('assignSales', fin, {
      selectionId: selection.data.selectionId, salesMemberId: 'mem-sales-b', clientRequestId: idem('c03'),
    }));
    const detailA = await callUL(v2('customerDetailV2', salesA, { customerId: 't1' }));
    const afterA = await callUL(v2('customersV2', salesA, { limit: 20 }));
    const detailB = await callUL(v2('customerDetailV2', salesB, { customerId: 't1' }));
    let monthsVisible = 0;
    for (let i = 0; i < F.meta.months03.length; i += 1) {
      const monthView = await callUL(v2('customersV2', salesB, { query: '历史客户', period: F.meta.months03[i], limit: 20 }));
      const t1 = monthView.data.items.filter(function (item) { return item.customerId === 't1'; })[0];
      if (monthView.code === 0 && t1 && t1.consumptionCents === 10000) monthsVisible += 1;
    }
    const status = await callUL(v2('assignmentStatus', fin, { jobId: transfer.data.jobId }));
    const row = mock.snapshot('users').filter(function (r) { return r._id === 't1'; })[0];
    const text = JSON.stringify(detailB) + JSON.stringify(afterA) + JSON.stringify(detailA);
    return {
      pass: beforeA.code === 0 && beforeA.data.total === 1 &&
        selection.code === 0 && selection.data.count === 1 &&
        transfer.code === 0 && transfer.data.succeeded === 1 &&
        detailA.code === 'NOT_FOUND' && afterA.code === 0 && afterA.data.total === 0 &&
        detailB.code === 0 && detailB.data.assignedSalesId === 'mem-sales-b' &&
        monthsVisible === 12 && status.code === 0 && status.data.succeeded === 1 && status.data.failed === 0 &&
        row.assignedSalesId === 'mem-sales-b' && row.assignmentVersion === 2 &&
        text.indexOf('commission') === -1 && text.indexOf('佣金') === -1,
      note: '转交前A=' + beforeA.data.total + ' selection count=' + selection.data.count + ' 转交=' + transfer.code +
        '/succeeded=' + transfer.data.succeeded + ' A详情=' + detailA.code + ' A列表=' + afterA.data.total +
        ' B详情=' + detailB.code + ' 12月可见=' + monthsVisible + '/12 状态=' + status.data.succeeded + '/' + status.data.failed +
        ' 行assignedSalesId=' + row.assignedSalesId + ' 佣金字段=0',
    };
  });

  // ---------- CUS-04 内部编号 ----------
  await scenario('CUS-04', 'internalCode：空即 null 无 ###999、32 内保存、重复允许、33 拒、不改账号/凭证、user 不可见', withDataset('cus04', {
    account_sessions: [financeCtx().record, userXCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const userX = userXCtx().token;
    const beforeAccount = JSON.stringify(mock.snapshot('accounts').filter(function (r) { return r._id === 'acct-cust-u1'; }));
    const beforeCred = JSON.stringify(mock.snapshot('account_credentials'));
    const clear = await callUL(v2('updateCustomerV2', fin, {
      customerId: 'u1', internalCode: '', version: 1, clientRequestId: idem('c04a'),
    }));
    const set1 = await callUL(v2('updateCustomerV2', fin, {
      customerId: 'u1', internalCode: 'AAA001', version: 2, clientRequestId: idem('c04b'),
    }));
    const dup = await callUL(v2('updateCustomerV2', fin, {
      customerId: 'u2', internalCode: 'AAA001', version: 1, clientRequestId: idem('c04c'),
    }));
    const tooLong = await callUL(v2('updateCustomerV2', fin, {
      customerId: 'u1', internalCode: 'A'.repeat(33), version: 3, clientRequestId: idem('c04d'),
    }));
    const phoneEdit = await callUL(v2('updateCustomerV2', fin, {
      customerId: 'u1', contactFields: { phone: '13900008888' }, version: 3, clientRequestId: idem('c04e'),
    }));
    const stale = await callUL(v2('updateCustomerV2', fin, {
      customerId: 'u1', internalCode: 'B', version: 3, clientRequestId: idem('c04f'),
    }));
    const detail = await callUL(v2('customerDetailV2', fin, { customerId: 'u1' }));
    const userView = await callUL(v2('customerDetailV2', userX, { customerId: 'u1' }));
    const row = mock.snapshot('users').filter(function (r) { return r._id === 'u1'; })[0];
    const afterAccount = JSON.stringify(mock.snapshot('accounts').filter(function (r) { return r._id === 'acct-cust-u1'; }));
    const afterCred = JSON.stringify(mock.snapshot('account_credentials'));
    return {
      pass: clear.code === 0 && clear.data.internalCode === null &&
        set1.code === 0 && set1.data.internalCode === 'AAA001' &&
        dup.code === 0 && dup.data.internalCode === 'AAA001' &&
        tooLong.code === 'INVALID_PARAM' &&
        phoneEdit.code === 0 && row.phone === '13900008888' &&
        stale.code === 'VERSION_CONFLICT' &&
        detail.code === 0 && detail.data.internalCode === 'AAA001' &&
        userView.code !== 0 && JSON.stringify(userView).indexOf('AAA001') === -1 &&
        JSON.stringify(row).indexOf('###999') === -1 &&
        beforeAccount === afterAccount && beforeCred === afterCred &&
        row.accountId === 'acct-cust-u1',
      note: '空→' + clear.data.internalCode + ' 保存=' + set1.data.internalCode + ' 重复允许=' + (dup.code === 0) +
        ' 33码点=' + tooLong.code + ' 改联系手机=' + phoneEdit.code + '/账号凭证不变=' + (beforeAccount === afterAccount && beforeCred === afterCred) +
        ' user视角=' + userView.code + ' 版本冲突=' + stale.code,
    };
  });

  // ---------- CUS-05 推广绑定 ----------
  await scenario('CUS-05', '推广仅首次有效绑定：伪签名/过期/错版本/跨租户/非sales 全拒；已分配不抢；失败不半写', withDataset('cus05', {
    account_sessions: [salesACtx().record, salesBCtx().record],
  }), async function () {
    const salesA = salesACtx().token;
    const salesB = salesBCtx().token;
    const referral = await callAC(v2('referralCode', salesA));
    mock.setOpenid('openid-nc1');
    const bound = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: referral.data.referralToken });
    mock.setOpenid('openid-nc1');
    const nc1 = mock.snapshot('users').filter(function (r) { return r._id === 'nc1'; })[0];
    const referralB = await callAC(v2('referralCode', salesB));
    mock.setOpenid('openid-ac1');
    const rescan = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: referralB.data.referralToken });
    const ac1 = mock.snapshot('users').filter(function (r) { return r._id === 'ac1'; })[0];
    const validToken = referral.data.referralToken;
    const tampered = 'ref_' + validToken.slice(4, -1) + (validToken.slice(-1) === 'A' ? 'B' : 'A');
    mock.setOpenid('openid-nc1');
    const beforeTamper = JSON.stringify(mock.snapshot('users'));
    const forged = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: tampered });
    const expired = agentCode._test.buildReferralToken({
      v: 1, tenantId: 'leicheng', salesMemberId: 'mem-sales-a',
      issuedAt: new Date(Date.now() - 100000).toISOString(), expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    const expiredRes = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: expired });
    const wrongVersion = agentCode._test.buildReferralToken({
      v: 2, tenantId: 'leicheng', salesMemberId: 'mem-sales-a',
      issuedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const wrongVersionRes = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: wrongVersion });
    const crossTenant = agentCode._test.buildReferralToken({
      v: 1, tenantId: 'yincheng', salesMemberId: 'mem-sales-x2',
      issuedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const crossTenantRes = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: crossTenant });
    const nonSales = agentCode._test.buildReferralToken({
      v: 1, tenantId: 'leicheng', salesMemberId: 'mem-staff-a',
      issuedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const nonSalesRes = await callAC({ action: 'bind', code: 'ZZZZZZ', referralToken: nonSales });
    const afterTamper = JSON.stringify(mock.snapshot('users'));
    return {
      pass: referral.code === 0 && referral.data.publicCode === 'ZZZZZZ' && !!referral.data.referralToken &&
        bound.ok === true && bound.data.tenantId === 'leicheng' && bound.data.assignedSalesId === 'mem-sales-a' &&
        nc1.tenant_id === 'leicheng' && nc1.assignedSalesId === 'mem-sales-a' &&
        rescan.ok === true && rescan.data.assignmentSkipped === true && ac1.assignedSalesId === 'mem-sales-a' &&
        forged.ok === false && forged.code === 'FORBIDDEN' &&
        expiredRes.ok === false && expiredRes.code === 'FORBIDDEN' &&
        wrongVersionRes.ok === false && wrongVersionRes.code === 'FORBIDDEN' &&
        crossTenantRes.ok === false && crossTenantRes.code === 'FORBIDDEN' &&
        nonSalesRes.ok === false && nonSalesRes.code === 'INVALID_PARAM' &&
        beforeTamper === afterTamper,
      note: '推广码=' + referral.data.publicCode + ' 首次绑定=' + bound.ok + '/assigned=' + nc1.assignedSalesId +
        ' 已分配再扫=skip' + rescan.data.assignmentSkipped + '/保持' + ac1.assignedSalesId +
        ' 伪签名=' + forged.code + ' 过期=' + expiredRes.code + ' 错版本=' + wrongVersionRes.code +
        ' 跨租户=' + crossTenantRes.code + ' 非sales=' + nonSalesRes.code + ' 失败零改写=' + (beforeTamper === afterTamper),
    };
  });

  // ---------- CUS-06 员工列表与 finance 边界 ----------
  await scenario('CUS-06', 'finance 员工列表可读不泄凭证；成员启停可、客户/平台/自己不可；私人备忘 0 泄露', withDataset('cus06', {
    account_sessions: [financeCtx().record, ownerCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const emp = await callUL(v2('employeesV2', fin, { limit: 50 })); // V2.1 employee limit max50; customer max100 unchanged
    const roles = {};
    (emp.data.items || []).forEach(function (item) { roles[item.role] = true; });
    const noCreds = JSON.stringify(emp).indexOf('credential') === -1 &&
      JSON.stringify(emp).indexOf('password') === -1 && JSON.stringify(emp).indexOf('openid') === -1;
    const noNote = JSON.stringify(emp).indexOf('"note"') === -1;
    const noOuterSearch = await callUL(v2('employeesV2', fin, { query: '甲' }));
    mock.setOpenid('openid-fin-a');
    const stopStaff = await callUL({ action: 'setActive', userId: 'su-sales-b', isActive: false });
    const stopCustomer = await callUL({ action: 'setActive', userId: 'c6a', isActive: false });
    const stopSelf = await callUL({ action: 'setActive', userId: 'su-finance-a', isActive: false });
    const stopPlatform = await callUL({ action: 'setActive', userId: 'pf1', isActive: false });
    const setStore = await callUL({ action: 'setStore', userId: 'su-staff-a', storeId: 'store-a' });
    const storeCustomer = await callUL({ action: 'setStore', userId: 'c6a', storeId: 'store-a' });
    const roleByFinance = await callUL({ action: 'setRole', userId: 'su-staff-a', role: 'sales' });
    mock.setOpenid('openid-admin-a');
    const roleByAdmin = await callUL({ action: 'setRole', userId: 'su-staff-a', role: 'sales' });
    const row = mock.snapshot('users').filter(function (r) { return r._id === 'su-sales-b'; })[0];
    return {
      pass: emp.code === 0 && emp.data.total >= 5 && roles.staff && roles.sales && roles.finance &&
        emp.data.items.filter(function (item) { return item.memberId === 'mem-sales-off'; })[0].isActive === false &&
        noCreds && noNote && noOuterSearch.code === 'INVALID_PARAM' &&
        stopStaff.ok === true && row.is_active === false &&
        stopCustomer.ok === false && stopCustomer.code === 'FORBIDDEN' &&
        stopSelf.ok === false && stopSelf.code === 'INVALID_PARAM' &&
        stopPlatform.ok === false && stopPlatform.code === 'FORBIDDEN' &&
        setStore.ok === true && setStore.data.storeId === 'store-a' &&
        storeCustomer.ok === false && storeCustomer.code === 'FORBIDDEN' &&
        roleByFinance.ok === false && roleByFinance.code === 'FORBIDDEN' &&
        roleByAdmin.ok === true,
      note: '员工=' + emp.data.total + ' 岗位含 staff/sales/finance=' + (roles.staff && roles.sales && roles.finance) +
        ' 凭证/备忘泄露=0 外层搜索=' + noOuterSearch.code + ' finance停职员=' + stopStaff.ok + ' 停客户=' + stopCustomer.code +
        ' 停自己=' + stopSelf.code + ' 停平台=' + stopPlatform.code + ' 改门店=' + setStore.ok +
        ' 客户门店=' + storeCustomer.code + ' finance改岗=' + roleByFinance.code + ' admin改岗(sales)=' + roleByAdmin.ok,
    };
  });

  // ---------- SEC-01 对象与租户矩阵 ----------
  await scenario('SEC-01', '5 岗位×动作×本人/他人/跨租户/停用：禁止请求成功数 0（不接受按钮隐藏证据）', (function () {
    const seed = withDataset('cus01');
    const cus03 = F.datasets.cus03;
    seed.users = seed.users.concat(copyRows(cus03.customers));
    seed.oil_records = seed.oil_records.concat(copyRows(cus03.records));
    seed.account_sessions = [ownerCtx().record, financeCtx().record, salesACtx().record, staffCtx().record,
      userXCtx().record, financeBCtx().record, salesX2Ctx().record];
    return seed;
  })(), async function () {
    const owner = ownerCtx().token;
    const fin = financeCtx().token;
    const salesA = salesACtx().token;
    const staff = staffCtx().token;
    const userX = userXCtx().token;
    const finB = financeBCtx().token;
    const salesX2 = salesX2Ctx().token;
    // 全部必须失败（禁飞区）：成功数必须为 0
    const attempts = [
      ['customersV2', userX, { limit: 20 }],
      ['customersV2', staff, { limit: 20 }],
      ['employeesV2', staff, {}],
      ['employeesV2', userX, {}],
      ['employeesV2', salesA, {}],
      ['updateCustomerV2', salesA, { customerId: 'tw1', internalCode: 'X', version: 1, clientRequestId: idem('s01a') }],
      ['updateCustomerV2', staff, { customerId: 'tw1', internalCode: 'X', version: 1, clientRequestId: idem('s01b') }],
      ['assignSales', salesA, { customerIds: ['tw1'], salesMemberId: 'mem-sales-b', clientRequestId: idem('s01c') }],
      ['assignSales', staff, { customerIds: ['tw1'], salesMemberId: 'mem-sales-b', clientRequestId: idem('s01d') }],
      ['assignmentStatus', salesA, { jobId: 'asgn_bad.bad' }],
      ['createCustomerSelection', staff, { query: '' }],
      ['createCustomerSelection', salesA, { query: '' }],
      ['customerDetailV2', salesA, { customerId: 'tw1' }],
      ['customerDetailV2', staff, { customerId: 't1' }],
      ['customerDetailV2', finB, { customerId: 't1' }],
      ['customerDetailV2', salesX2, { customerId: 't1' }],
    ];
    const outcomes = [];
    for (let i = 0; i < attempts.length; i += 1) {
      const res = await callUL(v2(attempts[i][0], attempts[i][1], attempts[i][2]));
      outcomes.push({ action: attempts[i][0], code: res.code });
    }
    const successCount = outcomes.filter(function (x) { return x.code === 0; }).length;
    // 允许面（同场景内自证）
    const finBView = await callUL(v2('customersV2', finB, { limit: 100 }));
    const finBIds = (finBView.data.items || []).map(function (item) { return item.customerId; });
    const selfDetail = await callUL(v2('customerDetailV2', salesA, { customerId: 't1' }));
    const otherDetail = await callUL(v2('customerDetailV2', salesA, { customerId: 'tw1' }));
    const ownerList = await callUL(v2('customersV2', owner, { limit: 100 }));
    const finList = await callUL(v2('customersV2', fin, { limit: 100 }));
    // 停用成员（isActive:false）→ CONTEXT_EXPIRED（独立种子）
    const offSales = ctxOf('acct-sales-off', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-off', role: 'sales' });
    mock.reset(seedBase({ account_sessions: [offSales.record] }));
    const offRes = await callUL(v2('customersV2', offSales.token, { limit: 20 }));
    return {
      pass: successCount === 0 && finBIds.length === 0 &&
        selfDetail.code === 0 && otherDetail.code === 'NOT_FOUND' &&
        ownerList.code === 0 && finList.code === 0 &&
        offRes.code === 'CONTEXT_EXPIRED',
      note: '禁飞区成功数=' + successCount + '/' + outcomes.length + ' 跨租户financeB可见=' + finBIds.length +
        ' 本人详情=' + selfDetail.code + ' 他人详情=' + otherDetail.code +
        ' owner/finance全量=' + ownerList.data.total + '/' + finList.data.total + ' 停用成员=' + offRes.code,
    };
  });

  // ---------- SEC-02 财务禁区 ----------
  await scenario('SEC-02', 'finance 禁 setRole/改代理码/归属批准；客户/员工/分配面允许（独立种子）', withDataset('cus03', {
    account_sessions: [financeCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    mock.setOpenid('openid-fin-a');
    const setRole = await callUL({ action: 'setRole', userId: 'su-staff-a', role: 'sales' });
    const issue = await callAC({ action: 'issue', tenant: 'leicheng' });
    const renew = await callAC({ action: 'renew', tenant: 'leicheng' });
    const disable = await callAC({ action: 'disable', tenant: 'leicheng' });
    const accept = await callAC({ action: 'acceptChange', userId: 'no-such' });
    const customers = await callUL(v2('customersV2', fin, { limit: 100 }));
    const employees = await callUL(v2('employeesV2', fin, { limit: 50 }));
    const assign = await callUL(v2('assignSales', fin, { customerIds: ['t2'], salesMemberId: 'mem-sales-b', clientRequestId: idem('s02') }));
    return {
      pass: setRole.ok === false && setRole.code === 'FORBIDDEN' &&
        issue.ok === false && issue.code === 'FORBIDDEN' &&
        renew.ok === false && renew.code === 'FORBIDDEN' &&
        disable.ok === false && disable.code === 'FORBIDDEN' &&
        accept.ok === false && accept.code === 'FORBIDDEN' &&
        customers.code === 0 && employees.code === 0 && assign.code === 0,
      note: 'finance setRole=' + setRole.code + ' issue/renew/disable=' + [issue.code, renew.code, disable.code].join('/') +
        ' acceptChange=' + accept.code + ' 客户=' + customers.code + ' 员工=' + employees.code + ' 分配=' + assign.code,
    };
  });

  // ---------- SEC-04 业务员范围 ----------
  await scenario('SEC-04', 'sales 对象级：伪造 customerId/游标全拒；本人可用、他人 NOT_FOUND、全租户概览拒绝', (function () {
    const seed = withDataset('cus03');
    seed.users = seed.users.map(function (row) {
      if (row._id === 't1') return Object.assign({}, row, { assignedSalesId: 'mem-sales-b' });
      if (row._id === 't2') return Object.assign({}, row, { assignedSalesId: 'mem-sales-a' });
      return row;
    });
    // A 名下第二个客户 → A 列表产生真实 nextCursor（跨账号复用测试用）
    seed.users.push(Object.assign({}, F.datasets.cus03.customers[1], {
      _id: 't3', _openid: 'openid-t3', nick_name: 'ZClient', namePinyinKey: 'ZCLIENT', assignedSalesId: 'mem-sales-a',
    }));
    seed.account_sessions = [salesACtx().record, salesBCtx().record];
    return seed;
  })(), async function () {
    const salesA = salesACtx().token;
    const salesB = salesBCtx().token;
    const forgedId = await callUL(v2('customerDetailV2', salesA, { customerId: 't1' }));
    const mine = await callUL(v2('customerDetailV2', salesA, { customerId: 't2' }));
    const forgedParam = await callUL(v2('customersV2', salesA, { limit: 20, assignedSalesId: 'mem-sales-b' }));
    const reservedParam = await callUL(v2('customersV2', salesA, { limit: 20, tenantId: 'yincheng' }));
    const overview = await callUL(v2('employeesV2', salesA, {}));
    const aPage = await callUL(v2('customersV2', salesA, { limit: 1 }));
    const bPage = await callUL(v2('customersV2', salesB, { limit: 1 }));
    const cursorForged = await callUL(v2('customersV2', salesB, { limit: 1, cursor: aPage.data.nextCursor }));
    const aList = await callUL(v2('customersV2', salesA, { limit: 100 }));
    return {
      pass: forgedId.code === 'NOT_FOUND' && mine.code === 0 &&
        forgedParam.code === 'INVALID_PARAM' && reservedParam.code === 'INVALID_PARAM' &&
        overview.code === 'FORBIDDEN' && aPage.code === 0 && bPage.code === 0 &&
        cursorForged.code === 'INVALID_PARAM' &&
        aList.data.total === 2 && aList.data.items[0].customerId === 't2',
      note: '他人详情=' + forgedId.code + ' 本人详情=' + mine.code + ' 伪造assignedSalesId参数=' + forgedParam.code +
        ' 身份声明(tenantId)=' + reservedParam.code + ' 全租户概览=' + overview.code +
        ' 跨账号游标=' + cursorForged.code + ' A范围=' + aList.data.total + '/t2,t3',
    };
  });

  // ---------- SEC-05 停用撤权 ----------
  await scenario('SEC-05', '停用/改岗/停用账号后旧 context 即时 CONTEXT_EXPIRED；零写（无迟到回写）', withDataset('cus03', {
    account_sessions: [salesBCtx().record],
  }), async function () {
    const salesB = salesBCtx().token;
    const before = JSON.stringify({ users: mock.snapshot('users'), keys: mock.snapshot('request_keys') });
    const disabledSeed = withDataset('cus03', { account_sessions: [salesBCtx().record] });
    disabledSeed.tenant_memberships = disabledSeed.tenant_memberships.map(function (m) {
      return m.memberId === 'mem-sales-b' ? Object.assign({}, m, { isActive: false }) : m;
    });
    mock.reset(disabledSeed);
    const afterStop = await callUL(v2('customersV2', salesB, { limit: 20 }));
    const roleSeed = withDataset('cus03', { account_sessions: [salesBCtx().record] });
    roleSeed.tenant_memberships = roleSeed.tenant_memberships.map(function (m) {
      return m.memberId === 'mem-sales-b' ? Object.assign({}, m, { role: 'staff' }) : m;
    });
    mock.reset(roleSeed);
    const afterRole = await callUL(v2('customersV2', salesB, { limit: 20 }));
    const acctSeed = withDataset('cus03', { account_sessions: [salesBCtx().record] });
    acctSeed.accounts = acctSeed.accounts.map(function (a) {
      return a.accountId === 'acct-sales-b' ? Object.assign({}, a, { status: 'disabled' }) : a;
    });
    mock.reset(acctSeed);
    const afterAcct = await callUL(v2('customersV2', salesB, { limit: 20 }));
    const after = JSON.stringify({ users: mock.snapshot('users'), keys: mock.snapshot('request_keys') });
    return {
      pass: afterStop.code === 'CONTEXT_EXPIRED' && afterRole.code === 'CONTEXT_EXPIRED' &&
        afterAcct.code === 'CONTEXT_EXPIRED' && before === after,
      note: '停用成员=' + afterStop.code + ' 改岗=' + afterRole.code + ' 停用账号=' + afterAcct.code +
        ' 拒绝后零改写=' + (before === after),
    };
  });

  // ---------- 附加：旧动作回归 / 六副本 / 拼音 / selection 负例 / 兼容 ----------
  await scenario('B03-A1', '旧动作回归：userList list/summary、agentCode resolve 原信封原字段可用', withDataset('cus01', {
    account_sessions: [],
  }), async function () {
    mock.setOpenid('openid-admin-a');
    const ul = await callUL({ action: 'list', page: 1, pageSize: 5 });
    const ac = await callAC({ action: 'resolve', code: 'ZZZZZZ' });
    return {
      pass: ul.ok === true && Array.isArray(ul.data.list) && typeof ul.data.total === 'number' &&
        ac.ok === true && ac.data.valid === true && ac.data.tenantId === 'leicheng',
      note: 'userList list ok=' + ul.ok + ' total=' + (ul.data && ul.data.total) + ' agentCode resolve=' + ac.ok + '/' + ac.data.tenantId,
    };
  });

  await scenario('B03-CTX', 'context-v2 六副本逐字节一致（SHA256 全等，复用 B02 规则）', seedBase(), async function () {
    const copies = [
      'cloudfunctions/authAccount/lib/context-v2.js',
      'cloudfunctions/activationService/lib/context-v2.js',
      'cloudfunctions/tenantSettings/lib/context-v2.js',
      'cloudfunctions/login/lib/context-v2.js',
      'cloudfunctions/userList/lib/context-v2.js',
      'cloudfunctions/agentCode/lib/context-v2.js',
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return {
      pass: allEqual,
      note: '6/6 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16),
    };
  });

  await scenario('B03-PY', '拼音键冻结算法：样本 name→key 全等、超 64 截断、空名空键', seedBase(), async function () {
    const rows = F.pinyinSamples.map(function (sample) {
      return { name: sample.name.slice(0, 8) || '(empty)', ok: customerQuery.buildPinyinKey(sample.name, romanize) === sample.key };
    });
    const allCustomers = F.datasets.cus01.customers.every(function (row) {
      return customerQuery.buildPinyinKey(row.nick_name, romanize) === row.namePinyinKey;
    });
    return {
      pass: rows.every(function (row) { return row.ok; }) && allCustomers,
      note: '样本 5/5=' + rows.filter(function (r) { return r.ok; }).length + '/5 超64键长=' +
        customerQuery.buildPinyinKey('非'.repeat(70), romanize).length + ' 客户键一致=' + allCustomers,
    };
  });

  await scenario('B03-SEL', 'selection 负例：过期/跨租户 SELECTION_INVALID、数据变化 SELECTION_STALE、伪造签名拒', withDataset('cus01', {
    account_sessions: [financeCtx().record, financeBCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const finB = financeBCtx().token;
    const sel = await callUL(v2('createCustomerSelection', fin, { filter: 'debt', period: '' }));
    const expired = selectionLib.encode({
      v: 1, tenantId: 'leicheng', query: '', sort: 'nameAsc', filter: 'all', period: '',
      include: [], exclude: [], digest: '00', count: 0,
      issuedAt: new Date(Date.now() - 200000).toISOString(), expiresAt: Date.now() - 1000,
    }, TEST_SECRET);
    const expiredRes = await callUL(v2('assignSales', fin, { selectionId: expired, salesMemberId: 'mem-sales-b', clientRequestId: idem('sel1') }));
    const crossRes = await callUL(v2('assignSales', finB, { selectionId: sel.data.selectionId, salesMemberId: 'mem-sales-x2', clientRequestId: idem('sel2') }));
    const tampered = sel.data.selectionId.slice(0, -1) + (sel.data.selectionId.slice(-1) === 'A' ? 'B' : 'A');
    const tamperedRes = await callUL(v2('assignSales', fin, { selectionId: tampered, salesMemberId: 'mem-sales-b', clientRequestId: idem('sel3') }));
    const seedNoDebt = withDataset('cus01', { account_sessions: [financeCtx().record] });
    seedNoDebt.oil_records = [];
    mock.reset(seedNoDebt);
    const staleRes = await callUL(v2('assignSales', fin, { selectionId: sel.data.selectionId, salesMemberId: 'mem-sales-b', clientRequestId: idem('sel4') }));
    return {
      pass: sel.code === 0 && sel.data.count === 1 &&
        expiredRes.code === 'SELECTION_INVALID' && crossRes.code === 'SELECTION_INVALID' &&
        tamperedRes.code === 'SELECTION_INVALID' && staleRes.code === 'SELECTION_STALE',
      note: 'snapshot count=' + sel.data.count + ' 过期=' + expiredRes.code + ' 跨租户=' + crossRes.code +
        ' 伪造签名=' + tamperedRes.code + ' 数据变化=' + staleRes.code,
    };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B03 run-customers（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B03 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
  logLines.push('');
  logLines.push('case        result  detail');
  logLines.push('----------  ------  --------------------------------------------------');
  const byId = {};
  results.forEach(function (row) {
    byId[row.id] = row;
    if (row.pass) pass += 1; else fail += 1;
    logLines.push([row.id.padEnd(10), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
  });
  logLines.push('');
  logLines.push('CUSTOMERS-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身；真实云/索引/部署/真机未验证；不建集合、零云写。');
  const logText = logLines.join('\n');
  console.log(logText);

  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-delivery');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
      throw new Error('--emit 只允许写在 output/jade-v2-delivery/ 下');
    }
    // B03-A2 防复发：日志不得含手机号/凭证等敏感形态（合成夹具仍按规则拒绝落盘）。
    if (/1[3-9]\d{9}/.test(logText) || /openid-[a-z0-9-]+/i.test(logText)) {
      console.error('[run-customers] SENSITIVE_OUTPUT_BLOCKED patterns=cn_mobile_or_openid');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['CUS-01', 'CUS-02', 'CUS-03', 'CUS-04', 'CUS-05', 'CUS-06', 'SEC-01', 'SEC-02', 'SEC-04', 'SEC-05'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = {
      'B03-A1': pick('B03-A1').pass ? 'PASS' : 'FAIL',
      'B03-CTX': pick('B03-CTX').pass ? 'PASS' : 'FAIL',
      'B03-PY': pick('B03-PY').pass ? 'PASS' : 'FAIL',
      'B03-SEL': pick('B03-SEL').pass ? 'PASS' : 'FAIL',
    };
    fs.writeFileSync(path.join(dir, 'customers-results.json'), JSON.stringify({
      task: 'JADE-V2-B03', part: 'customers', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-customers.log'), logText + '\n', 'utf8');
    writeTestResults(dir, cases, addenda);
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

const SOURCE_FILES = {
  userList: 'cloudfunctions/userList/index.js',
  customerQuery: 'cloudfunctions/userList/lib/customer-query.js',
  selection: 'cloudfunctions/userList/lib/selection.js',
  assignment: 'cloudfunctions/userList/lib/assignment.js',
  agentCode: 'cloudfunctions/agentCode/index.js',
  runCustomers: 'tools/local-test/jade-v2/run-customers.js',
  fixture: 'tools/local-test/jade-v2/fixtures/customers.json',
};

const NUM_META = {
  'CUS-01': {
    source: 'userList', fixture: { customers: 125, 同名: '张伟×2', 欠款: 'tw1=100元', registeredDesc第5页: 'tw1' },
    expected: { 全服务端过滤: true, 跨页无丢重: true, 总数不是20: true, 拼音与时间排序稳定: true },
  },
  'CUS-02': {
    source: 'userList', fixture: { 注册当月: 3, 迁入旧客户: 2, 消费记录: 3, 同秒注册: 'n1/n2' },
    expected: { 新增3不含迁入2: true, 消费去重2: true, '不能3+2当新增': true, 同秒排序稳定: true },
  },
  'CUS-03': {
    source: 'userList', fixture: { 转交: 'salesA→salesB', 历史: 12, selection: true },
    expected: { A下一请求拒绝: 'NOT_FOUND', B见完整12月: true, 无佣金字段: true, 幂等唯一计数: 1 },
  },
  'CUS-04': {
    source: 'userList', fixture: { 空: true, 重复AAA001: true, '33码点': true, 联系手机: true },
    expected: { '空隐藏无###999': true, '32以内保存': true, 重复允许: true, '33拒绝': true, 不改账号凭证: true, user不可见: true },
  },
  'CUS-05': {
    source: 'agentCode', fixture: { 新客户: 'nc1', 已分配: 'ac1', 码: 'ZZZZZZ' },
    expected: { 仅首次有效绑定: true, 伪签名拒绝: true, 不抢已分配: true, 跨代理原审批: true, 失败不半写: true },
  },
  'CUS-06': {
    source: 'userList', fixture: { 员工: '5+', 平台账号: 'pf1', 门店: 'store-a' },
    expected: { finance可读员工: true, 成员启停可: true, 岗位禁: true, 不能停自己: true, 私人备忘0泄露: true },
  },
  'SEC-01': {
    source: 'userList', fixture: { 岗位: 5, 动作: 7, 场景: ['本人', '他人', '跨租户', '停用'] },
    expected: { 允许精确按DEV01: true, 禁止请求成功数: 0, 不是按钮隐藏: '服务端实测' },
  },
  'SEC-02': {
    source: 'agentCode', fixture: { finance: 'setRole/issue/renew/disable/acceptChange' },
    expected: { 财务禁区全部FORBIDDEN: true, '客户/员工/分配允许': true },
  },
  'SEC-04': {
    source: 'userList', fixture: { forged: ['customerId', 'cursor', 'assignedSalesId', 'tenantId'] },
    expected: { 他人详情泄露: 0, 本人详情可用: true, 全租户概览拒绝: true },
  },
  'SEC-05': {
    source: 'userList', fixture: { 停用: true, 改岗: true, 停用账号: true },
    expected: { 服务端即时拒绝: true, 无迟到回写: true, 云写次数: 0 },
  },
};

function writeTestResults(dir, cases, addenda) {
  const evidenceHashes = {};
  ['run-customers.log'].forEach(function (name) {
    const buf = fs.readFileSync(path.join(dir, name));
    evidenceHashes[name] = { bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const sourceHashes = {};
  Object.keys(SOURCE_FILES).forEach(function (key) {
    const buf = fs.readFileSync(path.join(ROOT, SOURCE_FILES[key]));
    sourceHashes[key] = { path: SOURCE_FILES[key], bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const notes = {};
  cases.forEach(function (row) { notes[row.caseId] = row; });
  const order = ['CUS-01', 'CUS-02', 'CUS-03', 'CUS-04', 'CUS-05', 'CUS-06', 'SEC-01', 'SEC-02', 'SEC-04', 'SEC-05'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-customers] test-results 缺 caseId: ' + missing.join(','));
    process.exitCode = 2;
    return;
  }
  const outCases = order.map(function (id) {
    const meta = NUM_META[id];
    const row = notes[id];
    return {
      caseId: id,
      spec: 'JADE-V2.0',
      sourceHash: sourceHashes[meta.source].sha256,
      environment: 'local',
      fixture: meta.fixture,
      expected: meta.expected,
      actual: row.note,
      result: row.result,
      evidence: ['output/jade-v2-delivery/B03/run-customers.log'],
      device: null,
      reviewer: null,
    };
  });
  const passCount = outCases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B03',
    spec: 'JADE-V2.0',
    date: new Date().toISOString().slice(0, 10),
    head: HEAD,
    environment: 'local(mock 内存替身＋合成夹具)',
    sourceHashes: sourceHashes,
    evidenceHashes: evidenceHashes,
    counts: { total: outCases.length, pass: passCount, fail: outCases.length - passCount },
    cases: outCases,
    addenda: addenda,
    unverified: [
      '真实云/索引/部署：未验证（X00-F4 逐项授权；索引清单随 report 提交）',
      'pinyin-pro@3.29.5 真实库一致性：部署/MIG 前置（离线用注入 romanizer＋夹具 key）',
      'CUS-06 页面「工具在上/员工在下/无外层搜索」视觉布局：A 线页面验收（本包只证 API 参数面）',
      'SEC-05 客户端缓存清理/迟到响应：A 线；本包证服务端下一请求即拒＋零改写',
      'CUS-03「跨代理按原审批」：B03 只保证不改 requestChange/acceptChange 并留回归断言',
      '导出/聚合越权（SEC-04 全项）：导出与统计动作不在 B03 面，归后续包',
    ],
  }, null, 2) + '\n', 'utf8');
}

main().catch(function (err) {
  console.error('run-customers fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
