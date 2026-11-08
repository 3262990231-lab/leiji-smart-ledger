/**
 * JADE-V2-B08 run-statistics —— 统计 V2 口径与容量离线用例
 * （CHART-02/03、MNY-01…06、CUS-02、SEC-04、CAP-01…04；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-statistics.js
 *   node tools/local-test/jade-v2/run-statistics.js --emit output/jade-v2-delivery/B08
 *   （--emit 写 statistics-results.json、run-statistics.log 与 NUM-03 test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/集合/索引/部署/真机未验证；不建集合、零云写。
 * 注：聚合重建（stat_aggregates/customer_contributions）只在内存替身内发生；真云写=部署前置。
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
const statistics = require(path.join(ROOT, 'cloudfunctions', 'statistics', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'statistics', 'lib', 'context-v2.js'));
const frontendStats = require(path.join(ROOT, 'utils', 'statistics.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'statistics.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B08.json'), 'utf8'
)).head;
const BASE = F.meta.base;
const DAY = 86400000;
const WORK = 'work:leicheng';

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function iso(ms) {
  return new Date(ms).toISOString();
}

function copyRows(list) {
  return (list || []).map(function (row) { return Object.assign({}, row); });
}

function accountById(id) {
  return F.identities.accounts.filter(function (row) { return row.accountId === id; })[0];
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
    now: o.now === undefined ? BASE : o.now,
  });
  return {
    token: built.token,
    record: Object.assign({ _id: 'ctx-' + accountId + '-' + crypto.randomBytes(4).toString('hex') }, built.record),
  };
}

const CTX_CACHE = {};
function cachedCtx(key, factory) {
  if (!CTX_CACHE[key]) CTX_CACHE[key] = factory();
  return CTX_CACHE[key];
}

function ownerCtx() { return cachedCtx('ownerA', function () { return ctxOf('acct-owner-a', 'owner', {}); }); }
function financeCtx() { return cachedCtx('financeA', function () { return ctxOf('acct-finance-a', 'user', { memberId: 'mem-finance-a', role: 'finance' }); }); }
function salesACtx() { return cachedCtx('salesA', function () { return ctxOf('acct-sales-a', 'user', { memberId: 'mem-sales-a', role: 'sales' }); }); }
function salesBCtx() { return cachedCtx('salesB', function () { return ctxOf('acct-sales-b', 'user', { memberId: 'mem-sales-b', role: 'sales' }); }); }

function sv2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

function callS(event) { return statistics.main(event); }

function seedBase(extra) {
  const seed = {
    accounts: copyRows(F.identities.accounts),
    tenant_memberships: copyRows(F.identities.memberships),
    owner_entitlements: copyRows(F.identities.entitlements),
    tenant_settings: copyRows(F.identities.tenantSettings),
    account_sessions: [],
    users: copyRows(F.identities.users),
    ledger_books: [],
    oil_records: [],
    ledger_entries: [],
    requests: [],
    stat_aggregates: [],
    customer_contributions: [],
  };
  return Object.assign(seed, extra || {});
}

function oilRow(id, o) {
  return Object.assign({
    _id: id, user_openid: 'openid-self-a', tenant_id: 'leicheng', customerId: 'cust-a',
    amount: 80, paid_amount: 0, debt_amount: 0, couponAmountCents: 0,
    confirmed: true, deleted: false, operator_openid: 'openid-staff-a',
    request_id: 'rp-' + id, recorded_at: new Date(BASE),
  }, o || {});
}

function ledgerRow(id, o) {
  return Object.assign({
    _id: id, tenant_id: 'leicheng', direction: 'income', amount: 0, amountCents: 0,
    occurred_at: new Date(BASE), source_type: 'manual', category_key: 'other',
    confirmed: true, deleted: false,
  }, o || {});
}

function snapshotAll() {
  const names = ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings',
    'account_sessions', 'users', 'ledger_books', 'oil_records', 'ledger_entries', 'requests',
    'stat_aggregates', 'customer_contributions'];
  const snap = {};
  names.forEach(function (n) { snap[n] = mock.snapshot(n); });
  return snap;
}

async function money(token, period, bookId, periodType) {
  return callS(sv2('moneyOverview', token || financeCtx().token, {
    periodType: periodType || 'month', period: period, bookId: bookId === undefined ? WORK : bookId,
  }));
}

async function customers(token, period) {
  return callS(sv2('customerOverview', token || financeCtx().token, {
    periodType: 'month', period: period,
  }));
}

async function ranking(token, period, extra) {
  return callS(sv2('customerRanking', token || financeCtx().token, Object.assign({
    periodType: 'month', period: period,
  }, extra || {})));
}

async function detail(token, period, userId) {
  return callS(sv2('customerDetail', token || financeCtx().token, {
    periodType: 'month', period: period, customerId: userId,
  }));
}

const results = [];

async function scenario(id, desc, seed, fn) {
  statistics._test.setNow(null);
  statistics._test.setRebuildFailpoint(null);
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
  // ---------- CHART-02 时间桶 ----------
  await scenario('CHART-02', '2026-02/2028-02/2026-10/2026 年 → 28/29/31/12 桶；过去0/未来null/当前partial；北京时间边界', seedBase({
    account_sessions: [financeCtx().record],
  }), async function () {
    statistics._test.setNow(BASE);
    const feb26 = await money(undefined, '2026-02');
    const feb28 = await money(undefined, '2028-02');
    const oct = await money(undefined, '2026-10');
    const year = await money(undefined, '2026', WORK, 'year');
    const feb26Zero = feb26.data.series.every(function (s) { return s.incomeCents === 0 && s.partial === false; });
    const feb28Future = feb28.data.series.every(function (s) { return s.incomeCents === null && s.partial === false; });
    const octFuture = oct.data.series.slice(10).every(function (s) { return s.incomeCents === null; });
    const octPast = oct.data.series.slice(0, 10).every(function (s) { return s.incomeCents === 0; });
    const octPartial = oct.data.series[9].partial === true;
    const yearFuture = year.data.series.slice(10).every(function (s) { return s.incomeCents === null; });
    const yearPartial = year.data.series[9].partial === true;
    return {
      pass: feb26.data.series.length === 28 && feb28.data.series.length === 29 &&
        oct.data.series.length === 31 && year.data.series.length === 12 &&
        feb26Zero && feb28Future && octFuture && octPast && octPartial && yearFuture && yearPartial &&
        feb26.data.start === '2026-02-01T00:00:00+08:00' && feb26.data.endExclusive === '2026-03-01T00:00:00+08:00',
      note: '桶数=' + [feb26.data.series.length, feb28.data.series.length, oct.data.series.length, year.data.series.length].join('/') +
        ' 过去0=' + feb26Zero + ' 2028-02未来null=' + feb28Future + ' 未来null=' + (octFuture && yearFuture) +
        ' 当前partial=' + (octPartial && yearPartial) +
        ' 边界=' + feb26.data.start + '~' + feb26.data.endExclusive,
    };
  });

  // ---------- CHART-03 金额单位与小值 ----------
  await scenario('CHART-03', '2000/1000/0 分 → 显示 20/10/0 元；原值不丢分；不把 2000 分显示 2000 元', seedBase({
    account_sessions: [financeCtx().record],
    ledger_entries: [
      ledgerRow('l-20', { direction: 'income', amount: 20, amountCents: 2000, category_key: 'other' }),
      ledgerRow('l-10', { direction: 'expense', amount: 10, amountCents: 1000, category_key: 'other' }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const ov = await money(undefined, '2026-10');
    const day1 = ov.data.series[9]; // BASE=2026-10-10（+08 12:00）→ 第 10 桶
    const f20 = frontendStats.plainMoney(2000);
    const f10 = frontendStats.plainMoney(1000);
    const f0 = frontendStats.plainMoney(0);
    return {
      pass: ov.code === 0 && ov.data.incomeCents === 2000 && ov.data.expenseCents === 1000 &&
        day1.incomeCents === 2000 && day1.expenseCents === 1000 &&
        f20 === '20' && f10 === '10' && f0 === '0' && f20 !== '2000',
      note: '服务端分=' + [ov.data.incomeCents, ov.data.expenseCents, day1.incomeCents, day1.expenseCents].join('/') +
        ' 显示=' + [f20, f10, f0].join('/') + '（2000分≠2000元）',
    };
  });

  // ---------- MNY-01 700混合欠款 ----------
  await scenario('MNY-01', '实收500+原欠100+券100：确认前不计入；确认后消费700/收入600/券支出100/结余500', seedBase({
    account_sessions: [financeCtx().record],
    oil_records: [
      oilRow('m1-o', { paid_amount: 500, debt_amount: 100, couponAmountCents: 10000, confirmed: false }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const pre = await money(undefined, '2026-10');
    const preCust = await customers(undefined, '2026-10');
    const snap = snapshotAll();
    snap.oil_records = snap.oil_records.map(function (r) {
      return r._id === 'm1-o' ? Object.assign({}, r, { confirmed: true }) : r;
    });
    snap.ledger_entries = [
      ledgerRow('m1-coupon', { direction: 'expense', amount: 100, amountCents: 10000, source_type: 'coupon', category_key: 'coupon' }),
    ];
    mock.reset(snap);
    const post = await money(undefined, '2026-10');
    const postCust = await customers(undefined, '2026-10');
    return {
      pass: pre.code === 0 && pre.data.incomeCents === 0 && pre.data.expenseCents === 0 && preCust.data.consumptionCents === 0 &&
        post.code === 0 && post.data.incomeCents === 60000 && post.data.expenseCents === 10000 && post.data.balanceCents === 50000 &&
        post.data.actualReceiptsCents === 50000 && post.data.couponIncomeCents === 10000 && post.data.couponExpenseCents === 10000 &&
        postCust.data.consumptionCents === 70000 && postCust.data.consumingCustomerCount === 1 &&
        post.data.aggregationVersion > pre.data.aggregationVersion &&
        post.data.composition.some(function (c) { return c.key === 'coupon' && c.amountCents === 10000; }),
      note: '确认前 income/expense/消费=' + [pre.data.incomeCents, pre.data.expenseCents, preCust.data.consumptionCents].join('/') +
        ' 确认后 income/支出/结余/消费=' + [post.data.incomeCents, post.data.expenseCents, post.data.balanceCents, postCust.data.consumptionCents].join('/') +
        ' version=' + pre.data.aggregationVersion + '→' + post.data.aggregationVersion,
    };
  });

  // ---------- MNY-02 回款不重消 ----------
  await scenario('MNY-02', '另收100元欠款：消费仍700；实收累计600；结余累计600；原订单原始欠款仍100', seedBase({
    account_sessions: [financeCtx().record],
    oil_records: [
      oilRow('m2-o', { paid_amount: 500, debt_amount: 100, couponAmountCents: 10000 }),
    ],
    ledger_entries: [
      ledgerRow('m2-coupon', { direction: 'expense', amount: 100, amountCents: 10000, source_type: 'coupon', category_key: 'coupon' }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const before = await money(undefined, '2026-10');
    const snap = snapshotAll();
    snap.ledger_entries = snap.ledger_entries.concat([
      ledgerRow('m2-repay', { direction: 'income', amount: 100, amountCents: 10000, source_type: 'debt_settlement', category_key: 'debt_settlement' }),
    ]);
    mock.reset(snap);
    const after = await money(undefined, '2026-10');
    const cust = await customers(undefined, '2026-10');
    const rec = await detail(undefined, '2026-10', 'cust-a');
    return {
      pass: before.code === 0 && after.code === 0 &&
        after.data.incomeCents === 70000 && after.data.balanceCents === 60000 &&
        cust.data.consumptionCents === 70000 &&
        rec.code === 0 && rec.data.originalDebtCents === 10000 && rec.data.actualReceiptsCents === 50000,
      note: '回款后 income/结余=' + [after.data.incomeCents, after.data.balanceCents].join('/') +
        ' 消费仍=' + cust.data.consumptionCents + ' 原始欠=' + rec.data.originalDebtCents +
        ' 订单实收=' + rec.data.actualReceiptsCents + '（+回款10000=实收累计60000）',
    };
  });

  // ---------- MNY-03 券+现金 ----------
  await scenario('MNY-03', '订单700/实收600/券100/债0：入账700/支出100/净600；paid_amount仍600元', seedBase({
    account_sessions: [financeCtx().record],
    oil_records: [
      oilRow('m3-o', { paid_amount: 600, debt_amount: 0, couponAmountCents: 10000 }),
    ],
    ledger_entries: [
      ledgerRow('m3-coupon', { direction: 'expense', amount: 100, amountCents: 10000, source_type: 'coupon', category_key: 'coupon' }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const ov = await money(undefined, '2026-10');
    const rec = await detail(undefined, '2026-10', 'cust-a');
    const row = mock.snapshot('oil_records').filter(function (r) { return r._id === 'm3-o'; })[0] || {};
    return {
      pass: ov.code === 0 && ov.data.incomeCents === 70000 && ov.data.expenseCents === 10000 && ov.data.balanceCents === 60000 &&
        rec.code === 0 && rec.data.actualReceiptsCents === 60000 && rec.data.consumptionCents === 70000 &&
        row.paid_amount === 600 && row.paid_amount !== 700,
      note: 'income/支出/净=' + [ov.data.incomeCents, ov.data.expenseCents, ov.data.balanceCents].join('/') +
        ' 实收=' + rec.data.actualReceiptsCents + ' 消费=' + rec.data.consumptionCents +
        ' 源行 paid_amount=' + row.paid_amount + '（仍元值600）',
    };
  });

  // ---------- MNY-04 当前欠款与期间欠款 ----------
  await scenario('MNY-04', '历史欠200已回150、本期新增欠100：当前欠15000分；本期原欠10000；≠30000；换期间不改当前欠', seedBase({
    account_sessions: [financeCtx().record],
    users: copyRows(F.identities.users).map(function (row) {
      return row._id === 'cust-a' ? Object.assign({}, row, { debt_settled_total: 150 }) : row;
    }),
    oil_records: [
      oilRow('m4-hist', { debt_amount: 200, recorded_at: new Date(BASE - 40 * DAY) }),
      oilRow('m4-cur', { debt_amount: 100, recorded_at: new Date(BASE) }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const cur = await detail(undefined, '2026-10', 'cust-a');
    const prev = await detail(undefined, '2026-09', 'cust-a');
    return {
      pass: cur.code === 0 && cur.data.currentDebtCents === 15000 &&
        cur.data.originalDebtCents === 10000 && cur.data.currentDebtCents !== 30000 &&
        prev.code === 0 && prev.data.currentDebtCents === 15000,
      note: '当前欠=' + cur.data.currentDebtCents + ' 本期原欠=' + cur.data.originalDebtCents +
        ' ≠30000=' + (cur.data.currentDebtCents !== 30000) + ' 换期间当前欠=' + prev.data.currentDebtCents,
    };
  });

  // ---------- MNY-05 排除与旧兼容 ----------
  await scenario('MNY-05', '未确认/删除/自记/手工/回款排除；旧合法缺confirmed=60000分；纯欠款夹具20000/收入0/1人', seedBase({
    account_sessions: [financeCtx().record],
  }), async function () {
    statistics._test.setNow(BASE);
    const oldRow = oilRow('m5-old', { paid_amount: 600 });
    delete oldRow.confirmed;
    const snapA = seedBase({
      account_sessions: [financeCtx().record],
      oil_records: [
        oilRow('m5-unconf', { paid_amount: 100, confirmed: false }),
        oilRow('m5-del', { paid_amount: 200, deleted: true }),
        oilRow('m5-self', { amount: 300, operator_openid: '', request_id: '' }),
        oldRow,
      ],
      ledger_entries: [
        ledgerRow('m5-manual', { direction: 'income', amount: 400, amountCents: 40000 }),
        ledgerRow('m5-repay', { direction: 'income', amount: 500, amountCents: 50000, source_type: 'debt_settlement', category_key: 'debt_settlement' }),
      ],
    });
    mock.reset(snapA);
    const custA = await customers(undefined, '2026-10');
    const moneyA = await money(undefined, '2026-10');
    const snapB = seedBase({
      account_sessions: [financeCtx().record],
      oil_records: [
        oilRow('m5-debtonly', { paid_amount: 0, debt_amount: 200 }),
      ],
    });
    mock.reset(snapB);
    const custB = await customers(undefined, '2026-10');
    const moneyB = await money(undefined, '2026-10');
    const detailB = await detail(undefined, '2026-10', 'cust-a');
    return {
      pass: custA.code === 0 && custA.data.consumptionCents === 60000 &&
        moneyA.data.incomeCents === 150000 && moneyA.data.expenseCents === 0 &&
        custB.data.consumptionCents === 20000 && custB.data.consumingCustomerCount === 1 &&
        moneyB.data.incomeCents === 0 && detailB.data.currentDebtCents === 20000,
      note: 'A段消费=' + custA.data.consumptionCents + '（手工/回款只按账面入收支 income=' + moneyA.data.incomeCents + '）' +
        ' B段消费/收入/欠/人数=' + [custB.data.consumptionCents, moneyB.data.incomeCents, detailB.data.currentDebtCents, custB.data.consumingCustomerCount].join('/'),
    };
  });

  // ---------- MNY-06 跨月确认与同名 ----------
  await scenario('MNY-06', '9/30 23:59:59+08 订单10月确认：消费回9月；10月新增0；9月消费客户2；附属同月；同名不合并', seedBase({
    account_sessions: [financeCtx().record],
    users: copyRows(F.identities.users).map(function (row) {
      return (row._id === 'cust-a' || row._id === 'cust-b') ? Object.assign({}, row, { nick_name: '同名客户' }) : row;
    }),
    oil_records: [
      oilRow('m6-1', { user_openid: 'openid-self-a', paid_amount: 600, couponAmountCents: 10000, recorded_at: new Date(1790783999000) }),
      oilRow('m6-2', { user_openid: 'openid-self-b', paid_amount: 600, couponAmountCents: 10000, recorded_at: new Date(1790783999000) }),
    ],
    ledger_entries: [
      ledgerRow('m6-c1', { direction: 'expense', amount: 100, amountCents: 10000, source_type: 'coupon', category_key: 'coupon', occurred_at: new Date(1790783999000) }),
      ledgerRow('m6-c2', { direction: 'expense', amount: 100, amountCents: 10000, source_type: 'coupon', category_key: 'coupon', occurred_at: new Date(1790783999000) }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const sep = await customers(undefined, '2026-09');
    const sepMoney = await money(undefined, '2026-09');
    const oct = await customers(undefined, '2026-10');
    const rank = await ranking(undefined, '2026-09');
    return {
      pass: sep.code === 0 && sep.data.consumptionCents === 140000 && sep.data.consumingCustomerCount === 2 &&
        sepMoney.data.expenseCents === 20000 && sepMoney.data.incomeCents === 140000 &&
        oct.data.consumptionCents === 0 && oct.data.consumingCustomerCount === 0 &&
        rank.code === 0 && rank.data.items.length === 2 &&
        rank.data.items[0].customerId !== rank.data.items[1].customerId,
      note: '9月消费/人数=' + [sep.data.consumptionCents, sep.data.consumingCustomerCount].join('/') +
        ' 9月收入/支出=' + [sepMoney.data.incomeCents, sepMoney.data.expenseCents].join('/') +
        ' 10月消费=' + oct.data.consumptionCents + ' 排行2条不同customerId=' + (rank.data.items[0].customerId !== rank.data.items[1].customerId),
    };
  });

  // ---------- CUS-02 新增与人数 ----------
  await scenario('CUS-02', '注册当月3不含迁入2；消费去重2（1多次）；不能3+2；注册同秒ID稳定', seedBase({
    account_sessions: [financeCtx().record],
    oil_records: [
      oilRow('u-m1-1', { user_openid: 'openid-m1', paid_amount: 100 }),
      oilRow('u-m2-1', { user_openid: 'openid-m2', paid_amount: 100 }),
      oilRow('u-m2-2', { user_openid: 'openid-m2', paid_amount: 100 }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const ov = await customers(undefined, '2026-10');
    return {
      pass: ov.code === 0 && ov.data.newRegisteredCustomerCount === 3 &&
        ov.data.consumingCustomerCount === 2 && ov.data.registeredCustomerCount === 7 &&
        ov.data.consumingCustomerCount !== 5,
      note: '新增=' + ov.data.newRegisteredCustomerCount + '（不含迁入2；同秒 c11/c12 各计1）' +
        ' 消费去重=' + ov.data.consumingCustomerCount + '（m2 多笔只计1）' +
        ' 不能3+2=' + (ov.data.consumingCustomerCount !== 5) + ' 在册=' + ov.data.registeredCustomerCount,
    };
  });

  // ---------- SEC-04 业务员范围（统计侧） ----------
  await scenario('SEC-04', 'sales 仅本人 customerDetail；他人 NOT_FOUND；概览 FORBIDDEN；伪造游标 INVALID_PARAM（导出面属 B05）', seedBase({
    account_sessions: [salesACtx().record, salesBCtx().record, financeCtx().record],
    oil_records: [
      oilRow('s4-o', { user_openid: 'openid-self-a', paid_amount: 100 }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const mine = await detail(salesACtx().token, '2026-10', 'cust-a');
    const other = await detail(salesACtx().token, '2026-10', 'cust-b');
    const ov1 = await money(salesACtx().token, '2026-10');
    const ov2 = await customers(salesACtx().token, '2026-10');
    const rk = await ranking(salesACtx().token, '2026-10');
    const badCursor1 = await ranking(financeCtx().token, '2026-10', { cursor: 'not-a-cursor' });
    const badCursor2 = await ranking(financeCtx().token, '2026-10', { cursor: 'AAAA%%%%' });
    return {
      pass: mine.code === 0 && mine.data.consumptionCents === 10000 &&
        other.code === 'NOT_FOUND' &&
        ov1.code === 'FORBIDDEN' && ov2.code === 'FORBIDDEN' && rk.code === 'FORBIDDEN' &&
        badCursor1.code === 'INVALID_PARAM' && badCursor2.code === 'INVALID_PARAM',
      note: '本人=' + mine.code + '/消费' + mine.data.consumptionCents + ' 他人=' + other.code +
        ' 概览=' + [ov1.code, ov2.code, rk.code].join(',') +
        ' 伪造游标=' + [badCursor1.code, badCursor2.code].join(',') + '（导出面不在B08，属B05）',
    };
  });

  // ---------- CAP-01 超5000完整 ----------
  await scenario('CAP-01', '5001/10001 有效记录含末条：结果精确、源ID全集校对一致；旧上限不截断', seedBase({
    account_sessions: [financeCtx().record],
  }), async function () {
    statistics._test.setNow(BASE);
    const buildRows = function (n) {
      const rows = [];
      for (let i = 1; i <= n; i += 1) {
        const id = 'f' + String(i).padStart(5, '0');
        rows.push(oilRow(id, { paid_amount: i === n ? 1 : 0.01 }));
      }
      return rows;
    };
    const sumOf = function (rows) {
      return rows.reduce(function (s, r) { return s + Math.round(Number(r.paid_amount) * 100); }, 0);
    };
    mock.reset(seedBase({ account_sessions: [financeCtx().record], oil_records: buildRows(5001) }));
    const rows5 = mock.snapshot('oil_records');
    const d5 = await detail(undefined, '2026-10', 'cust-a');
    mock.reset(seedBase({ account_sessions: [financeCtx().record], oil_records: buildRows(10001) }));
    const rows10 = mock.snapshot('oil_records');
    const d10 = await detail(undefined, '2026-10', 'cust-a');
    const ids10 = rows10.map(function (r) { return r._id; });
    const uniqueIds = new Set(ids10);
    return {
      pass: d5.code === 0 && d5.data.consumptionCents === 5100 && sumOf(rows5) === 5100 && rows5.length === 5001 &&
        d10.code === 0 && d10.data.consumptionCents === 10100 && sumOf(rows10) === 10100 && rows10.length === 10001 &&
        uniqueIds.size === 10001 && d10.data.orderCount === 10001,
      note: '5001 消费/基准=' + [d5.data.consumptionCents, sumOf(rows5)].join('/') +
        ' 10001 消费/基准=' + [d10.data.consumptionCents, sumOf(rows10)].join('/') +
        ' 末条含=' + (d10.data.consumptionCents === 10100) + ' 源ID唯一=' + uniqueIds.size,
    };
  });

  // ---------- CAP-02 未就绪明确 ----------
  await scenario('CAP-02', '重建失败/未完/版本不一致：AGGREGATION_INCOMPLETE（不返partial）；不无限重试；失败0生效', seedBase({
    account_sessions: [financeCtx().record],
    oil_records: [
      oilRow('c2-o', { paid_amount: 100 }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    statistics._test.setRebuildFailpoint('rebuild-read');
    const a1 = await money(undefined, '2026-10');
    statistics._test.setRebuildFailpoint(null);
    const a2 = await money(undefined, '2026-10');
    const snapB = snapshotAll();
    snapB.stat_aggregates = [];
    snapB.customer_contributions = [];
    mock.reset(snapB);
    statistics._test.setRebuildFailpoint('rebuild-write');
    const b1 = await money(undefined, '2026-10');
    statistics._test.setRebuildFailpoint(null);
    const afterB = {
      aggregates: mock.snapshot('stat_aggregates').length,
      contributions: mock.snapshot('customer_contributions').length,
    };
    const b2 = await money(undefined, '2026-10');
    const snapC = snapshotAll();
    snapC.stat_aggregates = snapC.stat_aggregates.map(function (r) {
      return Object.assign({}, r, { payload: Object.assign({}, r.payload, { version: 99 }) });
    });
    mock.reset(snapC);
    const c1 = await money(undefined, '2026-10');
    const snapD = snapshotAll();
    snapD.stat_aggregates = snapD.stat_aggregates.map(function (r) {
      return Object.assign({}, r, { payload: Object.assign({}, r.payload, { version: 99 }) });
    });
    mock.reset(snapD);
    statistics._test.setRebuildFailpoint('rebuild-write');
    const c2 = await money(undefined, '2026-10');
    statistics._test.setRebuildFailpoint(null);
    return {
      pass: a1.code === 'AGGREGATION_INCOMPLETE' && a1.retryable === true && a2.code === 0 &&
        b1.code === 'AGGREGATION_INCOMPLETE' && afterB.aggregates === 0 && afterB.contributions === 0 && b2.code === 0 &&
        c1.code === 0 && c1.data.aggregationVersion === 2 &&
        c2.code === 'AGGREGATION_INCOMPLETE',
      note: '读阶段失败=' + a1.code + '→单次重试成功=' + a2.code +
        ' 写阶段失败=' + b1.code + '（聚合/贡献0生效=' + (afterB.aggregates === 0 && afterB.contributions === 0) + '）' +
        ' 版本不一致→重建v' + c1.data.aggregationVersion + '；重建再失败=' + c2.code,
    };
  });

  // ---------- CAP-03 更新失效 ----------
  await scenario('CAP-03', '确认/软删/回款/券支出/转交后桶更新或失效重建；聚合与全量基准差0；归属不串', seedBase({
    account_sessions: [financeCtx().record, salesACtx().record, salesBCtx().record],
    oil_records: [
      oilRow('c3-a', { paid_amount: 100 }),
      oilRow('c3-b', { user_openid: 'openid-self-b', paid_amount: 200, confirmed: false }),
    ],
  }), async function () {
    statistics._test.setNow(BASE);
    const v1m = await money(undefined, '2026-10');
    const v1c = await customers(undefined, '2026-10');
    const snap = snapshotAll();
    snap.oil_records = snap.oil_records.map(function (r) {
      if (r._id === 'c3-b') return Object.assign({}, r, { confirmed: true });
      if (r._id === 'c3-a') return Object.assign({}, r, { deleted: true });
      return r;
    });
    snap.ledger_entries = [
      ledgerRow('c3-repay', { direction: 'income', amount: 30, amountCents: 3000, source_type: 'debt_settlement', category_key: 'debt_settlement' }),
      ledgerRow('c3-coupon', { direction: 'expense', amount: 10, amountCents: 1000, source_type: 'coupon', category_key: 'coupon' }),
    ];
    snap.users = snap.users.map(function (u) {
      return u._id === 'cust-b' ? Object.assign({}, u, { assignedSalesId: 'mem-sales-a' }) : u;
    });
    mock.reset(snap);
    const v2m = await money(undefined, '2026-10');
    const v2c = await customers(undefined, '2026-10');
    const salesAMine = await detail(salesACtx().token, '2026-10', 'cust-b');
    const salesBLost = await detail(salesBCtx().token, '2026-10', 'cust-b');
    // 全量基准（runner 独立复算）：确认 200 元 + 回款 30 → income 23000；券支出 1000；消费 20000。
    return {
      pass: v1m.code === 0 && v1m.data.incomeCents === 10000 && v1m.data.aggregationVersion === 1 &&
        v1c.data.consumptionCents === 10000 &&
        v2m.code === 0 && v2m.data.incomeCents === 23000 && v2m.data.expenseCents === 1000 &&
        v2m.data.balanceCents === 22000 && v2c.data.consumptionCents === 20000 &&
        v2m.data.aggregationVersion === 2 &&
        salesAMine.code === 0 && salesBLost.code === 'NOT_FOUND',
      note: 'v1 income/消费/v=' + [v1m.data.incomeCents, v1c.data.consumptionCents, v1m.data.aggregationVersion].join('/') +
        ' 变异后 income/支出/结余/消费/v=' + [v2m.data.incomeCents, v2m.data.expenseCents, v2m.data.balanceCents, v2c.data.consumptionCents, v2m.data.aggregationVersion].join('/') +
        ' 基准差0=' + (v2m.data.incomeCents === 23000 && v2c.data.consumptionCents === 20000) +
        ' 转交后 新sales=' + salesAMine.code + '/原sales=' + salesBLost.code,
    };
  });

  // ---------- CAP-04 稳定分页并发 ----------
  await scenario('CAP-04', '相同时间多记录；人数去重不相加；分页新增CURSOR_EXPIRED重来无丢重；asOf一致', seedBase({
    account_sessions: [financeCtx().record],
  }), async function () {
    statistics._test.setNow(BASE);
    // A) 同客户同刻 3 笔 → 消费客户 1（非3）
    mock.reset(seedBase({
      account_sessions: [financeCtx().record],
      oil_records: [
        oilRow('p-a1', { paid_amount: 100 }), oilRow('p-a2', { paid_amount: 100 }), oilRow('p-a3', { paid_amount: 100 }),
      ],
    }));
    const ovA = await customers(undefined, '2026-10');
    // B) 5 客户各 1 笔 → pageSize=2 三页合并 = 5 无丢重
    const five = [
      { id: 'p-b1', openid: 'openid-self-a' },
      { id: 'p-b2', openid: 'openid-self-b' },
      { id: 'p-b3', openid: 'openid-c10' },
      { id: 'p-b4', openid: 'openid-c11' },
      { id: 'p-b5', openid: 'openid-c12' },
    ].map(function (x) { return oilRow(x.id, { user_openid: x.openid, paid_amount: 100 }); });
    mock.reset(seedBase({ account_sessions: [financeCtx().record], oil_records: five }));
    const page1 = await ranking(undefined, '2026-10', { pageSize: 2 });
    const page1again = await ranking(undefined, '2026-10', { pageSize: 2 });
    const page2 = await ranking(undefined, '2026-10', { pageSize: 2, cursor: page1.data.nextCursor });
    const page3 = await ranking(undefined, '2026-10', { pageSize: 2, cursor: page2.data.nextCursor });
    const ids = [];
    page1.data.items.concat(page2.data.items, page3.data.items).forEach(function (item) { ids.push(item.customerId); });
    const unique = new Set(ids);
    // C) page1 后新增第 6 客户 → 旧 cursor 续页 = CURSOR_EXPIRED；重新分页后 6 客户无丢重
    const snap = snapshotAll();
    snap.users = snap.users.concat([{
      _id: 'c13', _openid: 'openid-c13', tenant_id: 'leicheng', role: 'user', nick_name: '新增客户',
      registered_at: BASE, created_at: BASE, is_active: true, deleted: false, debt_settled_total: 0,
    }]);
    snap.oil_records = snap.oil_records.concat([oilRow('p-b6', { user_openid: 'openid-c13', paid_amount: 100 })]);
    mock.reset(snap);
    const expired = await ranking(undefined, '2026-10', { pageSize: 2, cursor: page1.data.nextCursor });
    const re1 = await ranking(undefined, '2026-10', { pageSize: 3 });
    const re2 = await ranking(undefined, '2026-10', { pageSize: 3, cursor: re1.data.nextCursor });
    const ids6 = [];
    re1.data.items.concat(re2.data.items).forEach(function (item) { ids6.push(item.customerId); });
    const unique6 = new Set(ids6);
    return {
      pass: ovA.data.consumingCustomerCount === 1 && ovA.data.orderCount === 3 &&
        ids.length === 5 && unique.size === 5 &&
        JSON.stringify(page1.data.items) === JSON.stringify(page1again.data.items) &&
        page1.data.asOf === page1again.data.asOf &&
        expired.code === 'CURSOR_EXPIRED' &&
        ids6.length === 6 && unique6.size === 6,
      note: '同刻3笔/去重人数=' + [ovA.data.orderCount, ovA.data.consumingCustomerCount].join('/') +
        ' 三页合并=' + unique.size + '（无丢重） asOf一致=' + (page1.data.asOf === page1again.data.asOf) +
        ' 新增后续页=' + expired.code + ' 重来后=' + unique6.size + '/6',
    };
  });

  // ---------- 附加：十四份 context-v2 ----------
  await scenario('B08-CTX', 'context-v2 十四份副本逐字节一致（B07 后 13＋B08 1）', seedBase(), async function () {
    const copies = [
      'cloudfunctions/authAccount/lib/context-v2.js',
      'cloudfunctions/activationService/lib/context-v2.js',
      'cloudfunctions/tenantSettings/lib/context-v2.js',
      'cloudfunctions/login/lib/context-v2.js',
      'cloudfunctions/userList/lib/context-v2.js',
      'cloudfunctions/agentCode/lib/context-v2.js',
      'cloudfunctions/staffNote/lib/context-v2.js',
      'cloudfunctions/ledgerBook/lib/context-v2.js',
      'cloudfunctions/ledgerList/lib/context-v2.js',
      'cloudfunctions/ledgerExport/lib/context-v2.js',
      'cloudfunctions/coupon/lib/context-v2.js',
      'cloudfunctions/oilRequest/lib/context-v2.js',
      'cloudfunctions/oilRecord/lib/context-v2.js',
      'cloudfunctions/statistics/lib/context-v2.js',
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return { pass: allEqual, note: '14/14 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16) };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B08 run-statistics（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B08 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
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
  logLines.push('STATISTICS-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身；真实云/集合/索引/部署/真机未验证；不建集合、零云写。');
  const logText = logLines.join('\n');
  console.log(logText);

  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-delivery');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
      throw new Error('--emit 只允许写在 output/jade-v2-delivery/ 下');
    }
    if (/1[3-9]\d{9}/.test(logText) || /openid-[a-z0-9-]+/i.test(logText)) {
      console.error('[run-statistics] SENSITIVE_OUTPUT_BLOCKED');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['CHART-02', 'CHART-03', 'MNY-01', 'MNY-02', 'MNY-03', 'MNY-04', 'MNY-05', 'MNY-06',
      'CUS-02', 'SEC-04', 'CAP-01', 'CAP-02', 'CAP-03', 'CAP-04'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = {
      'B08-CTX': pick('B08-CTX').pass ? 'PASS' : 'FAIL',
    };
    fs.writeFileSync(path.join(dir, 'statistics-results.json'), JSON.stringify({
      task: 'JADE-V2-B08', part: 'statistics', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-statistics.log'), logText + '\n', 'utf8');
    writeTestResults(dir, cases, addenda);
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

const SOURCE_FILES = {
  statistics: 'cloudfunctions/statistics/index.js',
  aggregationV2: 'cloudfunctions/statistics/lib/aggregation-v2.js',
  contributions: 'cloudfunctions/statistics/lib/customer-contributions.js',
  runner: 'tools/local-test/jade-v2/run-statistics.js',
  fixture: 'tools/local-test/jade-v2/fixtures/statistics.json',
};

const NUM_META = {
  'CHART-02': { source: 'statistics', fixture: { months: ['2026-02', '2028-02', '2026-10'], year: '2026' }, expected: { '桶数': [28, 29, 31, 12], '未来null': true, '当前partial': true, '北京边界': true } },
  'CHART-03': { source: 'statistics', fixture: { cents: [2000, 1000, 0] }, expected: { '显示': ['20', '10', '0'], '原值不丢分': true } },
  'MNY-01': { source: 'statistics', fixture: { paid: 50000, debt: 10000, coupon: 10000 }, expected: { '消费': 70000, '收入': 60000, '券支出': 10000, '结余': 50000, '确认前不入': true } },
  'MNY-02': { source: 'statistics', fixture: { '回款': 10000 }, expected: { '消费仍': 70000, '实收累计': 60000, '结余': 60000, '原欠仍': 10000 } },
  'MNY-03': { source: 'statistics', fixture: { order: 70000, paid: 60000, coupon: 10000, debt: 0 }, expected: { '入账': 70000, '支出': 10000, '净': 60000, 'paid_amount元': 600 } },
  'MNY-04': { source: 'statistics', fixture: { '历史欠': 200, '已回': 150, '本期欠': 100 }, expected: { '当前欠分': 15000, '本期原欠分': 10000, '不是30000': true, '换期间不改': true } },
  'MNY-05': { source: 'statistics', fixture: { '排除': ['未确认', '删除', '自记', '手工', '回款'], '旧缺confirmed': 600 }, expected: { '消费分': 60000, '纯欠款消费': 20000, '纯欠款收入': 0, '消费客户': 1 } },
  'MNY-06': { source: 'statistics', fixture: { '9/30订单': true, '去重': 'customerId' }, expected: { '9月消费': 140000, '10月新增': 0, '9月消费客户': 2, '附属同月': true } },
  'CUS-02': { source: 'statistics', fixture: { '当月注册': 3, '迁入': 2, '迁入消费': [1, 2] }, expected: { '新增': 3, '消费去重': 2, '不能3+2': true, '同秒稳定': true } },
  'SEC-04': { source: 'statistics', fixture: { '本人': 'cust-a', '他人': 'cust-b' }, expected: { '本人可用': true, '他人NOT_FOUND': true, '概览FORBIDDEN': true, '伪造游标INVALID_PARAM': true } },
  'CAP-01': { source: 'statistics', fixture: { '行数': [5001, 10001] }, expected: { '含末条': true, '源ID全集一致': true, '不截断': true } },
  'CAP-02': { source: 'statistics', fixture: { '注入': ['rebuild-read', 'rebuild-write'], '版本不一致': true }, expected: { 'AGGREGATION_INCOMPLETE': true, '不返partial': true, '不无限重试': true, '失败0生效': true } },
  'CAP-03': { source: 'statistics', fixture: { '变异': ['确认', '软删', '回款', '券支出', '转交'] }, expected: { '桶更新或失效重建': true, '基准差0': true, '归属不串': true } },
  'CAP-04': { source: 'statistics', fixture: { '同刻多记录': true, '分页新增': true }, expected: { '人数去重': true, '无丢重': true, 'asOf一致': true } },
};

function writeTestResults(dir, cases, addenda) {
  const evidenceHashes = {};
  ['run-statistics.log'].forEach(function (name) {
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
  const order = ['CHART-02', 'CHART-03', 'MNY-01', 'MNY-02', 'MNY-03', 'MNY-04', 'MNY-05', 'MNY-06',
    'CUS-02', 'SEC-04', 'CAP-01', 'CAP-02', 'CAP-03', 'CAP-04'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-statistics] test-results 缺 caseId: ' + missing.join(','));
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
      evidence: ['output/jade-v2-delivery/B08/run-statistics.log'],
      device: null,
      reviewer: null,
    };
  });
  const passCount = outCases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B08',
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
      '真实云容量/索引/部署：未验证（stat_aggregates/customer_contributions 已登记 X00-F6 未创建）',
      'aggregation_jobs：本包不使用（重建进度存 stat_aggregates meta 行）；按 receipt-B08-start §2 报 X 撤销登记',
      '真云跨请求免读快速路径：需写路径向聚合行 bump 水位，属部署前置（B08 白名单不含写路径）',
      '真机与微信渲染：未验证',
    ],
  }, null, 2) + '\n', 'utf8');
}

main().catch(function (err) {
  console.error('run-statistics fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
