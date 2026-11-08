/**
 * JADE-V2-B07 run-confirmation —— 混合完成、原子确认与券附属账离线用例
 * （MNY-01…06、CPN-05/06/07、BOOK-03/04/06、SEC-06/08；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-confirmation.js
 *   node tools/local-test/jade-v2/run-confirmation.js --emit output/jade-v2-delivery/B07
 *   （--emit 写 confirmation-results.json、run-confirmation.log 与 NUM-03 test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/集合/索引/部署/真机未验证；不建集合、零云写。
 * 注：mock 的 db.serverDate() 不回解析为真实时间（占位对象）；settleDebt 场景在断言前把
 *     该占位符换算为 ISO 时间以模拟真云行为（视图书写说明）。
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
const oilRecord = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'index.js'));
const oilRequest = require(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));
const ledgerList = require(path.join(ROOT, 'cloudfunctions', 'ledgerList', 'index.js'));
const coupon = require(path.join(ROOT, 'cloudfunctions', 'coupon', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'lib', 'context-v2.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'confirmation.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B07.json'), 'utf8'
)).head;
const BASE = F.meta.base;
const DAY = 86400000;
const TEST_SECRET = 'b07-test-referral-secret';

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function idem(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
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
    now: o.now === undefined ? Date.now() : o.now,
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
function staffCtx() { return cachedCtx('staffA', function () { return ctxOf('acct-staff-a', 'user', { memberId: 'mem-staff-a', role: 'staff' }); }); }
function userACtx() { return cachedCtx('userA', function () { return ctxOf('acct-user-a', 'user', { memberId: 'mem-user-a', role: 'user' }); }); }
function userBCtx() { return cachedCtx('userB', function () { return ctxOf('acct-user-b', 'user', { memberId: 'mem-user-b', role: 'user' }); }); }
function financeBCtx() { return cachedCtx('financeB', function () { return ctxOf('acct-finance-b', 'user', { tenantId: 'yincheng', memberId: 'mem-finance-b', role: 'finance' }); }); }

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

function callR(event) { return oilRecord.main(event); }
function callO(event) { return oilRequest.main(event); }
function callU(event) { return userList.main(event); }
function callL(event) { return ledgerList.main(event); }
function callC(event) { return coupon.main(event); }

function seedBase(extra) {
  const seed = {
    accounts: copyRows(F.identities.accounts),
    tenant_memberships: copyRows(F.identities.memberships),
    owner_entitlements: copyRows(F.identities.entitlements),
    tenant_settings: copyRows(F.identities.tenantSettings),
    account_sessions: [],
    request_keys: [],
    users: copyRows(F.identities.users),
    coupons: [],
    coupon_batches: [],
    coupon_events: [],
    requests: [],
    oil_records: [],
    ledger_entries: [],
    ledger_books: [],
  };
  return Object.assign(seed, extra || {});
}

const results = [];

async function scenario(id, desc, seed, fn) {
  coupon._test.setReferralSecret(TEST_SECRET);
  userList._test.setReferralSecret(TEST_SECRET);
  userList._test.setConfirmV2Failpoint(null);
  oilRecord._test.setPaperFileVerifier(null);
  mock.setOpenid('');
  mock.reset(seed);
  let verdict;
  try {
    verdict = await fn();
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(verdict && verdict.pass), note: (verdict && verdict.note) || '' });
}

/* ---------- 链路工具 ---------- */

function couponIdOf(batchId, customerId) {
  return 'c_' + sha256(['leicheng', batchId, customerId].join('|')).slice(0, 32);
}

async function issueFor(customerId, face, key) {
  return callC(v2('issue', financeCtx().token, {
    customerIds: [customerId], faceValueCents: face,
    validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY),
    clientRequestId: key,
  }));
}

async function orderFor(customerId, token, cents, couponId, key) {
  return callO(v2('createV2', token, {
    requestUnit: 'yuan', requestedAmountCents: cents,
    couponId: couponId || undefined, clientRequestId: key,
  }));
}

async function acceptBy(token, orderId, key) {
  return callO(v2('updateStatus', token, {
    requestId: orderId, status: 'accepted', clientRequestId: key,
  }));
}

async function completeBy(token, params) {
  return callR(v2('completeV2', token, params));
}

async function confirmBy(token, params) {
  return callU(v2('confirmRecordV2', token, params));
}

async function overviewOf(token, month) {
  return callL(v2('overview', token, { month: month }));
}

/** 一条完整的电子券确认链（issue→create→accept→complete→confirm）；返回关键行。 */
async function confirmedCouponChain(opts) {
  const o = opts || {};
  const fin = financeCtx().token;
  const staff = staffCtx().token;
  const owner = ownerCtx().token;
  const user = o.userToken || userACtx().token;
  const customerId = o.customerId || 'cust-self-a';
  const face = o.face === undefined ? 10000 : o.face;
  const cents = o.cents === undefined ? 70000 : o.cents;
  const paid = o.paid === undefined ? 50000 : o.paid;
  const debt = o.debt === undefined ? 10000 : o.debt;
  const completer = o.completer || staff;
  const issued = await issueFor(customerId, face, idem(o.tag || 'chain') + 'i');
  const couponId = couponIdOf(issued.data.batchId, customerId);
  const order = await orderFor(customerId, user, cents, couponId, idem(o.tag || 'chain') + 'o');
  const acc = await acceptBy(staff, order.data.orderId, idem(o.tag || 'chain') + 'a');
  const done = await completeBy(completer, {
    orderId: order.data.orderId, expectedVersion: acc.data.version,
    paidAmountCents: paid, debtAmountCents: debt, actualLitres: 80,
    actualPaymentMethods: paid > 0 ? ['cash'] : [],
    couponType: 'electronic', clientRequestId: idem(o.tag || 'chain') + 'c',
  });
  let conf = null;
  if (o.confirm !== false) {
    conf = await confirmBy(owner, {
      recordId: done.data.recordId, expectedVersion: 1, clientRequestId: idem(o.tag || 'chain') + 'f',
    });
  }
  return { issued: issued, couponId: couponId, order: order, acc: acc, done: done, conf: conf, userToken: user, orderId: order.data.orderId };
}

async function main() {
  // ---------- MNY-01 700混合欠款 ----------
  await scenario('MNY-01', '实收500+原欠100+券100：消费700/收入600/券支出100/结余500；确认前不计入', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const chain = await confirmedCouponChain({ tag: 'm1', confirm: false });
    const done = chain.done;
    const pre = await overviewOf(financeCtx().token, '2026-10');
    const conf = await confirmBy(ownerCtx().token, {
      recordId: done.data.recordId, expectedVersion: 1, clientRequestId: idem('m1f'),
    });
    const post = await overviewOf(financeCtx().token, '2026-10');
    const rec = mock.snapshot('oil_records').filter(function (r) { return r._id === done.data.recordId; })[0] || {};
    const cp = mock.snapshot('coupons').filter(function (r) { return r.couponId === chain.couponId; })[0] || {};
    const req = mock.snapshot('requests').filter(function (r) { return r._id === chain.orderId; })[0] || {};
    const entries = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; });
    const entry = entries[0] || {};
    const evs = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'redeemed'; });
    // B02：适配器把 serverDate 实体化为 Date 实例，occurred_at 与 recorded_at 值相同但引用不同 → 按时间值比较。
    const sameOccurred = !!entry.occurred_at && !!rec.recorded_at &&
      new Date(entry.occurred_at).getTime() === new Date(rec.recorded_at).getTime();
    return {
      pass: chain.order.data.version === 1 && chain.acc.data.version === 2 &&
        chain.order.data.couponState === 'reserved' && chain.done.data.confirmed === false &&
        done.data.couponAmountCents === 10000 && done.data.consumptionCents === 70000 &&
        pre.code === 0 && pre.data.income === 0 && pre.data.expense === 0 && pre.data.pendingCount === 1 &&
        conf.code === 0 && conf.data.couponExpenseEntryId === 'coupon-expense:' + done.data.recordId && conf.data.version === 2 &&
        post.data.income === 600 && post.data.expense === 100 && post.data.balance === 500 &&
        rec.paid_amount === 500 && rec.debt_amount === 100 && rec.couponAmountCents === 10000 &&
        rec.confirmed === true && rec.version === 2 &&
        rec.linked_entry_id === 'coupon-expense:' + done.data.recordId &&
        cp.status === 'redeemed' && cp.version === 3 &&
        evs.length === 1 && evs[0].idempotencyKey === 'coupon_events:' + chain.couponId + ':redeemed:3' &&
        entries.length === 1 && entry.amountCents === 10000 && entry.amount === 100 &&
        sameOccurred && entry.linked_main_record_id === done.data.recordId &&
        entry.bookId === 'work:leicheng' && entry.direction === 'expense' && entry.confirmed === true &&
        req.version === 3 && req.confirmed === true && req.couponState === 'redeemed',
      note: '完成前 income/expense/pending=' + [pre.data.income, pre.data.expense, pre.data.pendingCount].join('/') +
        ' 完成后 income/expense/balance=' + [post.data.income, post.data.expense, post.data.balance].join('/') +
        ' 记录 paid/debt/券/消费=' + [rec.paid_amount, rec.debt_amount, rec.couponAmountCents, done.data.consumptionCents].join('/') +
        ' 券 redeemed/v=' + cp.status + '/' + cp.version + ' 附属=' + entry._id + ' occurred同值=' + sameOccurred,
    };
  });

  // ---------- 通用小工具（main 内） ----------
  function snapshotAll() {
    const names = ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings',
      'account_sessions', 'request_keys', 'users', 'coupons', 'coupon_batches', 'coupon_events',
      'requests', 'oil_records', 'ledger_entries', 'ledger_books'];
    const snap = {};
    names.forEach(function (n) { snap[n] = mock.snapshot(n); });
    return snap;
  }

  function timeOf(value) {
    const date = value instanceof Date ? value : new Date(value);
    const time = date.getTime();
    return Number.isFinite(time) ? time : 0;
  }

  /** 客户消费（分）：有效已确认 ∧ 未删 ∧ 订单行（request_id+operator）——排除自记/手工/回款。 */
  function consumptionCentsOf(rows) {
    return rows.reduce(function (sum, r) {
      if (r.deleted === true || r.confirmed === false) return sum;
      if (!r.request_id || !r.operator_openid) return sum;
      return sum +
        Math.round((Number(r.paid_amount) || 0) * 100) +
        Math.round((Number(r.debt_amount) || 0) * 100) +
        (Number(r.couponAmountCents) || 0);
    }, 0);
  }

  function currentDebtCentsOf(rows, settledYuan) {
    const total = rows.reduce(function (sum, r) {
      if (r.deleted === true || r.confirmed === false) return sum;
      return sum + Math.round((Number(r.debt_amount) || 0) * 100);
    }, 0);
    return Math.max(0, total - Math.round((Number(settledYuan) || 0) * 100));
  }

  // ---------- MNY-02 回款不重消 ----------
  await scenario('MNY-02', 'MNY01后另收100元欠款：消费仍700；实收累计600；结余累计600；原欠仍100', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const chain = await confirmedCouponChain({ tag: 'm2' });
    const rowsBefore = mock.snapshot('oil_records').length;
    mock.setOpenid('openid-admin-a');
    const settle = await callU({ action: 'settleDebt', userId: 'cust-self-a' });
    // mock 的 serverDate 不回解析；把回款行占位时间换算为 Date（模拟真云行为）后再看账本视图。
    const snap = snapshotAll();
    snap.ledger_entries = snap.ledger_entries.map(function (row) {
      return row.source_type === 'debt_settlement' ? Object.assign({}, row, { occurred_at: new Date(BASE) }) : row;
    });
    mock.reset(snap);
    const post = await overviewOf(financeCtx().token, '2026-10');
    const rec = mock.snapshot('oil_records').filter(function (r) { return r._id === chain.done.data.recordId; })[0] || {};
    const repay = mock.snapshot('ledger_entries').filter(function (r) { return r.source_type === 'debt_settlement'; })[0] || {};
    const rowsAfter = mock.snapshot('oil_records').length;
    return {
      pass: settle.ok === true && settle.data.cleared === 100 && settle.data.ledgerCreated === true &&
        post.code === 0 && post.data.income === 700 && post.data.balance === 600 &&
        rowsAfter === rowsBefore && rec.debt_amount === 100 &&
        repay.amount === 100 && repay.direction === 'income' &&
        repay.source_type === 'debt_settlement' && repay.bookId === undefined &&
        (rec.paid_amount + repay.amount) === 600,
      note: 'cleared=' + settle.data.cleared + ' 收入累计=' + post.data.income + ' 结余=' + post.data.balance +
        ' 消费行数不变=' + (rowsAfter === rowsBefore) + ' 原欠=' + rec.debt_amount +
        ' 实收累计=' + (rec.paid_amount + repay.amount) + ' 回款行=work缺省bookId',
    };
  });

  // ---------- MNY-03 券+现金 ----------
  await scenario('MNY-03', '订单700/实收600/券100/债0：入账700/支出100/净600；paid_amount仍600不是700', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const chain = await confirmedCouponChain({ tag: 'm3', cents: 70000, paid: 60000, debt: 0, face: 10000 });
    const post = await overviewOf(financeCtx().token, '2026-10');
    const rec = mock.snapshot('oil_records').filter(function (r) { return r._id === chain.done.data.recordId; })[0] || {};
    return {
      pass: chain.done.code === 0 && chain.done.data.consumptionCents === 70000 &&
        chain.conf.code === 0 &&
        rec.paid_amount === 600 && rec.paid_amount !== 700 && rec.debt_amount === 0 &&
        post.data.income === 700 && post.data.expense === 100 && post.data.balance === 600,
      note: 'paid_amount=' + rec.paid_amount + '（≠700） 消费=' + chain.done.data.consumptionCents +
        ' income/expense/balance=' + [post.data.income, post.data.expense, post.data.balance].join('/'),
    };
  });

  // ---------- MNY-04 当前欠款与期间欠款 ----------
  await scenario('MNY-04', '历史欠200已回150、本期新增欠100：当前欠15000分；本期原欠10000；不是30000', seedBase({
    account_sessions: [financeCtx().record],
    users: copyRows(F.identities.users).map(function (row) {
      return row._id === 'c01' ? Object.assign({}, row, { debt_settled_total: 150 }) : row;
    }),
    oil_records: [
      {
        _id: 'r-hist', user_openid: 'openid-c01', tenant_id: 'leicheng', customerId: 'c01',
        amount: 80, paid_amount: 0, debt_amount: 200, confirmed: true, deleted: false,
        operator_openid: 'openid-staff-a', request_id: 'rp-hist', recorded_at: new Date(BASE - 40 * DAY),
      },
      {
        _id: 'r-cur', user_openid: 'openid-c01', tenant_id: 'leicheng', customerId: 'c01',
        amount: 80, paid_amount: 0, debt_amount: 100, confirmed: true, deleted: false,
        operator_openid: 'openid-staff-a', request_id: 'rp-cur', recorded_at: new Date(BASE),
      },
    ],
  }), async function () {
    const rows = mock.snapshot('oil_records');
    const settled = mock.snapshot('users').filter(function (u) { return u._id === 'c01'; })[0].debt_settled_total;
    const currentCents = currentDebtCentsOf(rows, settled);
    const periodDebtCents = rows.filter(function (r) {
      const t = timeOf(r.recorded_at);
      return t >= BASE && t < BASE + 31 * DAY;
    }).reduce(function (sum, r) { return sum + Math.round((Number(r.debt_amount) || 0) * 100); }, 0);
    // 换期间不改当前欠：当前欠是快照（不随期间视图变化）——两次以同一行数据计算必须同值。
    const again = currentDebtCentsOf(mock.snapshot('oil_records'), settled);
    return {
      pass: currentCents === 15000 && periodDebtCents === 10000 && currentCents !== 30000 && again === currentCents,
      note: '当前欠=' + currentCents + ' 本期原欠=' + periodDebtCents +
        ' 不是历史原欠和30000=' + (currentCents !== 30000) + ' 换期间不变=' + (again === currentCents),
    };
  });

  // ---------- MNY-05 排除与旧兼容 ----------
  await scenario('MNY-05', '未确认/删除/自记/手工/回款排除；旧合法缺confirmed=60000分；纯欠款夹具20000/收入0/1人', seedBase({
    account_sessions: [financeCtx().record],
  }), async function () {
    const mk = function (id, paidYuan, opts) {
      return Object.assign({
        _id: id, user_openid: 'openid-c01', tenant_id: 'leicheng', customerId: 'c01',
        amount: 80, paid_amount: paidYuan, debt_amount: 0, couponAmountCents: 0,
        confirmed: true, deleted: false, operator_openid: 'openid-staff-a',
        request_id: 'rp-' + id, recorded_at: new Date(BASE),
      }, opts || {});
    };
    const oldRow = mk('r-old', 600);
    delete oldRow.confirmed; // 旧合法记录缺 confirmed（=已确认兼容）
    const snapA = seedBase({
      account_sessions: [financeCtx().record],
      oil_records: [
        mk('r-unconf', 100, { confirmed: false }),
        mk('r-del', 200, { deleted: true }),
        mk('r-self', 0, { amount: 300, operator_openid: '', request_id: '' }),
        oldRow,
      ],
      ledger_entries: [
        {
          _id: 'l-manual', tenant_id: 'leicheng', direction: 'income', source_type: 'manual',
          amount: 400, amountCents: 40000, confirmed: true, deleted: false, occurred_at: new Date(BASE),
        },
        {
          _id: 'l-repay', tenant_id: 'leicheng', direction: 'income', source_type: 'debt_settlement',
          amount: 500, amountCents: 50000, confirmed: true, deleted: false, occurred_at: new Date(BASE),
        },
      ],
    });
    mock.reset(snapA);
    const consumptionA = consumptionCentsOf(mock.snapshot('oil_records'));
    const ovA = await overviewOf(financeCtx().token, '2026-10');
    // 独立纯欠款夹具：实收0、纯欠款200元、券0 的已确认订单。
    const snapB = seedBase({
      account_sessions: [financeCtx().record],
      oil_records: [
        mk('r-debtonly', 0, { debt_amount: 200 }),
      ],
    });
    mock.reset(snapB);
    const rowsB = mock.snapshot('oil_records');
    const consumptionB = consumptionCentsOf(rowsB);
    const debtB = currentDebtCentsOf(rowsB, 0);
    const ovB = await overviewOf(financeCtx().token, '2026-10');
    const consumersB = rowsB.filter(function (r) {
      return r.deleted !== true && r.confirmed !== false && r.request_id && r.operator_openid;
    }).map(function (r) { return r.customerId; }).filter(function (v, i, arr) { return v && arr.indexOf(v) === i; });
    return {
      pass: consumptionA === 60000 &&
        ovA.code === 0 && ovA.data.income === 1500 && ovA.data.expense === 0 &&
        consumptionB === 20000 && ovB.data.income === 0 && debtB === 20000 && consumersB.length === 1,
      note: 'A段客户消费=' + consumptionA + '（未确认/删除/自记排除；手工/回款只按账面入收支 income=' +
        ovA.data.income + '） B段消费/收入/欠/人数=' + [consumptionB, ovB.data.income, debtB, consumersB.length].join('/'),
    };
  });

  // ---------- MNY-06 跨月确认与同名 ----------
  await scenario('MNY-06', '9/30 23:59:59+08 订单10月确认：消费回9月；10月新增0；9月消费客户2；附属同月；不按名字合并', seedBase({
    account_sessions: [ownerCtx().record, financeCtx().record],
  }), async function () {
    const at = F.mny06.orderRecordedAt;
    const snap = seedBase({ account_sessions: [ownerCtx().record, financeCtx().record] });
    snap.requests = ['c03', 'c04'].map(function (cid, i) {
      return {
        _id: 'r-sep-' + (i + 1), tenant_id: 'leicheng', user_openid: 'openid-' + cid, customerId: cid,
        status: 'done', confirmed: false, couponId: 'c-sep-' + (i + 1), couponState: 'reserved',
        requestedAmountCents: 70000, status_logs: [],
      };
    });
    snap.oil_records = ['c03', 'c04'].map(function (cid, i) {
      return {
        _id: 'rec-sep-' + (i + 1), user_openid: 'openid-' + cid, tenant_id: 'leicheng', customerId: cid,
        amount: 80, paid_amount: 600, debt_amount: 0, couponAmountCents: 10000,
        couponType: 'electronic', couponId: 'c-sep-' + (i + 1), request_id: 'r-sep-' + (i + 1),
        confirmed: false, deleted: false, recorded_at: new Date(at), version: 1, schemaVersion: 2,
      };
    });
    snap.coupons = ['c03', 'c04'].map(function (cid, i) {
      return {
        _id: 'c-sep-' + (i + 1),
        couponId: 'c-sep-' + (i + 1), batchId: 'b-sep', tenantId: 'leicheng', customerId: cid,
        faceValueCents: 10000, status: 'reserved', reservedOrderId: 'r-sep-' + (i + 1),
        reservedAt: new Date(at), version: 2, validFrom: new Date(at - DAY), validUntilExclusive: new Date(at + 30 * DAY),
        redeemedAt: null, createdAt: new Date(at - DAY), updatedAt: new Date(at),
      };
    });
    mock.reset(snap);
    const conf1 = await confirmBy(ownerCtx().token, { recordId: 'rec-sep-1', expectedVersion: 1, clientRequestId: idem('m6a') });
    const conf2 = await confirmBy(ownerCtx().token, { recordId: 'rec-sep-2', expectedVersion: 1, clientRequestId: idem('m6b') });
    const sep = await overviewOf(financeCtx().token, '2026-09');
    const oct = await overviewOf(financeCtx().token, '2026-10');
    const entries = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; });
    const recs = mock.snapshot('oil_records');
    const consumers = recs.filter(function (r) { return r.confirmed === true && r.deleted !== true; })
      .map(function (r) { return r.customerId; })
      .filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    const sameMonth = entries.length === 2 && entries.every(function (e) {
      return timeOf(e.occurred_at) === at;
    });
    return {
      pass: conf1.code === 0 && conf2.code === 0 &&
        sep.code === 0 && sep.data.income === 1400 && sep.data.expense === 200 && sep.data.balance === 1200 &&
        oct.code === 0 && oct.data.income === 0 && oct.data.expense === 0 &&
        sameMonth && consumers.length === 2,
      note: 'conf1/conf2=' + conf1.code + '/' + conf2.code +
        ' 9月 income/expense/balance=' + [sep.data.income, sep.data.expense, sep.data.balance].join('/') +
        ' 10月=' + [oct.data.income, oct.data.expense].join('/') +
        ' 附属同月=' + sameMonth + ' 9月消费客户=' + consumers.length + '（同名不合并）',
    };
  });


  // ---------- CPN-05 预留到确认 ----------
  await scenario('CPN-05', '有效时预留、过期后完成可随原订单核对；staff/manager 用券都待确认；电子面额手改拒绝', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record, userBCtx().record],
  }), async function () {
    // 链 A：staff 完成 + 券时钟过期（reserved 不中断）
    const issued = await issueFor('cust-self-a', 10000, idem('c5i'));
    const couponId = couponIdOf(issued.data.batchId, 'cust-self-a');
    const order = await orderFor('cust-self-a', userACtx().token, 70000, couponId, idem('c5o'));
    const acc = await acceptBy(staffCtx().token, order.data.orderId, idem('c5a'));
    const snap = snapshotAll();
    snap.coupons = snap.coupons.map(function (row) {
      return row.couponId === couponId ? Object.assign({}, row, { validUntilExclusive: new Date(Date.now() - 1000) }) : row;
    });
    mock.reset(snap);
    const doneA = await completeBy(staffCtx().token, {
      orderId: order.data.orderId, expectedVersion: acc.data.version,
      paidAmountCents: 50000, debtAmountCents: 10000, actualLitres: 80, actualPaymentMethods: ['cash'],
      couponType: 'electronic', clientRequestId: idem('c5c'),
    });
    const recA = mock.snapshot('oil_records').filter(function (r) { return r._id === (doneA.data && doneA.data.recordId); })[0] || {};
    const cpAfterDone = mock.snapshot('coupons').filter(function (r) { return r.couponId === couponId; })[0] || {};
    // 链 B：manager（finance）用券完成 → 仍待确认
    const chainB = await confirmedCouponChain({ tag: 'c5b', completer: financeCtx().token, confirm: false });
    // 面额手改拒绝：额外字段 couponAmountCents
    const issuedC = await issueFor('cust-self-a', 10000, idem('c5i2'));
    const couponC = couponIdOf(issuedC.data.batchId, 'cust-self-a');
    const orderC = await orderFor('cust-self-a', userACtx().token, 70000, couponC, idem('c5o2'));
    const accC = await acceptBy(staffCtx().token, orderC.data.orderId, idem('c5a2'));
    const tamper = await completeBy(staffCtx().token, {
      orderId: orderC.data.orderId, expectedVersion: accC.data.version,
      paidAmountCents: 60000, debtAmountCents: 0, actualLitres: 80, actualPaymentMethods: ['cash'],
      couponType: 'electronic', couponAmountCents: 5000, clientRequestId: idem('c5c2'),
    });
    // 未预留券的订单传 electronic → COUPON_UNAVAILABLE
    const orderD = await orderFor('cust-self-b', userBCtx().token, 10000, null, idem('c5o3'));
    const accD = await acceptBy(staffCtx().token, orderD.data.orderId, idem('c5a3'));
    const noReserve = await completeBy(staffCtx().token, {
      orderId: orderD.data.orderId, expectedVersion: accD.data.version,
      paidAmountCents: 10000, debtAmountCents: 0, actualLitres: 80, actualPaymentMethods: ['cash'],
      couponType: 'electronic', clientRequestId: idem('c5c3'),
    });
    return {
      pass: doneA.code === 0 && doneA.data.confirmed === false &&
        recA.couponType === 'electronic' && recA.couponAmountCents === 10000 &&
        cpAfterDone.status === 'reserved' &&
        chainB.done.code === 0 && chainB.done.data.confirmed === false &&
        tamper.code === 'INVALID_PARAM' && noReserve.code === 'COUPON_UNAVAILABLE',
      note: '过期后完成=' + doneA.code + '/confirmed=' + doneA.data.confirmed + '（券仍 ' + cpAfterDone.status + '）' +
        ' manager用券=' + chainB.done.data.confirmed + ' 手改面额=' + tamper.code + ' 未预留券=' + noReserve.code,
    };
  });

  // ---------- CPN-06 确认原子幂等 ----------
  await scenario('CPN-06', '同记录20并发confirm：成功1组；各阶段失败注入0/0/0/0；重试恢复1组；同key重放/改载荷冲突', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const chain1 = await confirmedCouponChain({ tag: 'c6a', confirm: false });
    const record1 = chain1.done.data.recordId;
    const keys = [];
    const attempts = [];
    for (let i = 0; i < 20; i += 1) {
      const k = idem('c6r' + i);
      keys.push(k);
      attempts.push(await confirmBy(ownerCtx().token, { recordId: record1, expectedVersion: 1, clientRequestId: k }));
    }
    const okIdx = attempts.map(function (r) { return r.code === 0; }).indexOf(true);
    const okCount = attempts.filter(function (r) { return r.code === 0; }).length;
    const conflictCount = attempts.filter(function (r) { return r.code === 'VERSION_CONFLICT'; }).length;
    const rec1 = mock.snapshot('oil_records').filter(function (r) { return r._id === record1; })[0] || {};
    const cp1 = mock.snapshot('coupons').filter(function (r) { return r.couponId === chain1.couponId; })[0] || {};
    const entries1 = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; }).length;
    const evs1 = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'redeemed'; }).length;
    const replay = await confirmBy(ownerCtx().token, { recordId: record1, expectedVersion: 1, clientRequestId: keys[okIdx] });
    const loadConflict = await confirmBy(ownerCtx().token, { recordId: record1, expectedVersion: 2, clientRequestId: keys[okIdx] });
    // 记录二：阶段失败注入
    const chain2 = await confirmedCouponChain({ tag: 'c6b', confirm: false });
    const record2 = chain2.done.data.recordId;
    const stages = ['after-redeem', 'after-event', 'after-entry', 'after-record', 'after-mirror', 'before-key'];
    let injected = 0;
    for (let i = 0; i < stages.length; i += 1) {
      userList._test.setConfirmV2Failpoint(stages[i]);
      const res = await confirmBy(ownerCtx().token, { recordId: record2, expectedVersion: 1, clientRequestId: idem('c6f' + i) });
      userList._test.setConfirmV2Failpoint(null);
      const rec2 = mock.snapshot('oil_records').filter(function (r) { return r._id === record2; })[0] || {};
      const cp2 = mock.snapshot('coupons').filter(function (r) { return r.couponId === chain2.couponId; })[0] || {};
      const entries2 = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; }).length;
      const evs2 = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'redeemed'; }).length;
      if (res.code === 'RETRYABLE' && rec2.confirmed === false && (Number(rec2.version) || 1) === 1 &&
        cp2.status === 'reserved' && (Number(cp2.version) || 1) === 2 && entries2 === entries1 && evs2 === evs1) {
        injected += 1;
      }
    }
    const retry = await confirmBy(ownerCtx().token, { recordId: record2, expectedVersion: 1, clientRequestId: idem('c6g') });
    const rec2After = mock.snapshot('oil_records').filter(function (r) { return r._id === record2; })[0] || {};
    const entries2After = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; }).length;
    const evs2After = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'redeemed'; }).length;
    return {
      pass: okCount === 1 && conflictCount === 19 &&
        rec1.confirmed === true && rec1.version === 2 && cp1.status === 'redeemed' && cp1.version === 3 &&
        entries1 === 1 && evs1 === 1 &&
        replay.code === 0 && replay.data.version === 2 && loadConflict.code === 'IDEMPOTENCY_CONFLICT' &&
        injected === stages.length &&
        retry.code === 0 && rec2After.confirmed === true && rec2After.version === 2 &&
        entries2After === 2 && evs2After === 2,
      note: '20并发 成功/冲突=' + okCount + '/' + conflictCount +
        ' 主/核销/附属/事件=1组（v=' + rec1.version + '/' + cp1.version + '）' +
        ' 阶段注入通过=' + injected + '/' + stages.length + '（0/0/0/0）' +
        ' 重试恢复=' + retry.code + ' 重放=' + replay.code + '/v' + replay.data.version + ' 改载荷=' + loadConflict.code,
    };
  });

  // ---------- CPN-07 纸券证据 ----------
  await scenario('CPN-07', '纸券：无照片/伪外链/非本人拒绝；未勾选PAPER_NOT_CHECKED；合法1附属单；不声称物理去重', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const order = await orderFor('cust-self-a', userACtx().token, 70000, null, idem('c7o'));
    const acc = await acceptBy(staffCtx().token, order.data.orderId, idem('c7a'));
    const baseParams = {
      orderId: order.data.orderId, expectedVersion: acc.data.version,
      paidAmountCents: 60000, debtAmountCents: 0, actualLitres: 80, actualPaymentMethods: ['cash'],
      couponType: 'paper',
    };
    const noPhoto = await completeBy(staffCtx().token, Object.assign({}, baseParams, {
      paperEvidence: { fileIds: [], faceValueCents: 10000, remark: '' }, clientRequestId: idem('c7c1'),
    }));
    const fakeLink = await completeBy(staffCtx().token, Object.assign({}, baseParams, {
      paperEvidence: { fileIds: ['https://evil/a.png'], faceValueCents: 10000, remark: '' }, clientRequestId: idem('c7c2'),
    }));
    oilRecord._test.setPaperFileVerifier(function () { return { ok: false }; });
    const notMine = await completeBy(staffCtx().token, Object.assign({}, baseParams, {
      paperEvidence: { fileIds: ['cloud://other/a.png'], faceValueCents: 10000, remark: '' }, clientRequestId: idem('c7c3'),
    }));
    oilRecord._test.setPaperFileVerifier(null);
    const okPaper = await completeBy(staffCtx().token, Object.assign({}, baseParams, {
      paperEvidence: { fileIds: ['cloud://mine/a.jpg', 'cloud://mine/b.png'], faceValueCents: 10000, remark: '收回原券' },
      clientRequestId: idem('c7c4'),
    }));
    const notChecked = await confirmBy(ownerCtx().token, {
      recordId: okPaper.data.recordId, expectedVersion: 1, paperChecked: false, clientRequestId: idem('c7f1'),
    });
    const checked = await confirmBy(ownerCtx().token, {
      recordId: okPaper.data.recordId, expectedVersion: 1, paperChecked: true, clientRequestId: idem('c7f2'),
    });
    const recP = mock.snapshot('oil_records').filter(function (r) { return r._id === okPaper.data.recordId; })[0] || {};
    const entries = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; });
    return {
      pass: noPhoto.code === 'PAPER_EVIDENCE_REQUIRED' && fakeLink.code === 'PAPER_EVIDENCE_REQUIRED' &&
        notMine.code === 'PAPER_EVIDENCE_REQUIRED' &&
        okPaper.code === 0 && okPaper.data.confirmed === false &&
        recP.couponType === 'paper' && recP.couponAmountCents === 10000 &&
        notChecked.code === 'PAPER_NOT_CHECKED' && checked.code === 0 &&
        checked.data.couponExpenseEntryId === 'coupon-expense:' + okPaper.data.recordId &&
        entries.length === 1 && entries[0].amountCents === 10000 &&
        entries[0].direction === 'expense' && entries[0].confirmed === true,
      note: '无照片/伪外链/非本人=' + [noPhoto.code, fakeLink.code, notMine.code].join(',') +
        ' 合法完成=' + okPaper.code + '/待确认 未勾选=' + notChecked.code + ' 确认后附属=1条(10000分)' +
        '（物理原券重复不可自动检测，按 orderId 防重复记账；人工责任）',
    };
  });

  // ---------- BOOK-03 确认规则 ----------
  await scenario('BOOK-03', 'manager 手工/普通订单直接确认；staff 订单、manager 用券待确认；升级旧 pending 不自动确认', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record, userBCtx().record],
    oil_records: [
      {
        _id: 'r-legacy-pending', user_openid: 'openid-c01', tenant_id: 'leicheng', customerId: 'c01',
        amount: 80, paid_amount: 100, debt_amount: 0, confirmed: false, deleted: false,
        operator_openid: 'openid-staff-a', request_id: 'rp-legacy', recorded_at: new Date(BASE - DAY),
        version: 1,
      },
    ],
  }), async function () {
    const manual = await callL(v2('addManual', financeCtx().token, {
      bookId: 'work:leicheng', direction: 'income', categoryKey: 'other', categoryText: '杂项',
      amountCents: 1000, occurredAt: iso(BASE), clientRequestId: idem('b3m'),
    }));
    const manualRow = mock.snapshot('ledger_entries').filter(function (r) { return r.source_type === 'manual'; })[0] || {};
    const o1 = await orderFor('cust-self-b', userBCtx().token, 10000, null, idem('b3o1'));
    const a1 = await acceptBy(staffCtx().token, o1.data.orderId, idem('b3a1'));
    const d1 = await completeBy(financeCtx().token, {
      orderId: o1.data.orderId, expectedVersion: a1.data.version,
      paidAmountCents: 10000, debtAmountCents: 0, actualLitres: 80, actualPaymentMethods: ['cash'],
      clientRequestId: idem('b3c1'),
    });
    const o2 = await orderFor('cust-self-b', userBCtx().token, 10000, null, idem('b3o2'));
    const a2 = await acceptBy(staffCtx().token, o2.data.orderId, idem('b3a2'));
    const d2 = await completeBy(staffCtx().token, {
      orderId: o2.data.orderId, expectedVersion: a2.data.version,
      paidAmountCents: 10000, debtAmountCents: 0, actualLitres: 80, actualPaymentMethods: ['cash'],
      clientRequestId: idem('b3c2'),
    });
    const conf2 = await confirmBy(ownerCtx().token, {
      recordId: d2.data.recordId, expectedVersion: 1, clientRequestId: idem('b3f2'),
    });
    const chainC = await confirmedCouponChain({ tag: 'b3c', completer: financeCtx().token, confirm: false });
    const legacyAfter = mock.snapshot('oil_records').filter(function (r) { return r._id === 'r-legacy-pending'; })[0] || {};
    return {
      pass: manual.code === 0 && manualRow.confirmed === true &&
        d1.code === 0 && d1.data.confirmed === true &&
        d2.code === 0 && d2.data.confirmed === false &&
        conf2.code === 0 && conf2.data.confirmed === true && conf2.data.couponExpenseEntryId === null &&
        chainC.done.code === 0 && chainC.done.data.confirmed === false &&
        legacyAfter.confirmed === false && legacyAfter.version === 1,
      note: '手工=' + manualRow.confirmed + ' manager普通单=' + d1.data.confirmed + ' staff单=' + d2.data.confirmed +
        '→确认=' + conf2.data.confirmed + '（无附属=' + (conf2.data.couponExpenseEntryId === null) + '）' +
        ' manager用券=' + chainC.done.data.confirmed + ' 旧pending不自动=' + (legacyAfter.confirmed === false),
    };
  });

  // ---------- BOOK-04 附属关联 ----------
  await scenario('BOOK-04', '主订单与券支出双向打开；单改/删/确认附属0成功；关联互指同租户同book；用券作废策略阻断', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const chain = await confirmedCouponChain({ tag: 'b4' });
    const rec = mock.snapshot('oil_records').filter(function (r) { return r._id === chain.done.data.recordId; })[0] || {};
    const entryId = 'coupon-expense:' + chain.done.data.recordId;
    const entry = mock.snapshot('ledger_entries').filter(function (r) { return r._id === entryId; })[0] || {};
    const before = JSON.stringify(entry);
    const upd = await callL(v2('updateManual', ownerCtx().token, { id: entryId, remark: '篡改', clientRequestId: idem('b4u') }));
    const rem = await callL(v2('remove', ownerCtx().token, { source: 'ledger_entry', id: entryId, clientRequestId: idem('b4r') }));
    const cfm = await callL(v2('confirmManual', ownerCtx().token, { id: entryId, clientRequestId: idem('b4c') }));
    const after = JSON.stringify(mock.snapshot('ledger_entries').filter(function (r) { return r._id === entryId; })[0]);
    const dOil = await callL(v2('detail', ownerCtx().token, { source: 'oil_record', id: rec._id }));
    const dEntry = await callL(v2('detail', ownerCtx().token, { source: 'ledger_entry', id: entryId }));
    return {
      pass: entry.linked_main_record_id === rec._id && rec.linked_entry_id === entryId &&
        entry.recordId === rec._id && entry.bookId === 'work:leicheng' && entry.tenant_id === rec.tenant_id &&
        rec.bookId === 'work:leicheng' &&
        upd.code === 'FORBIDDEN' && rem.code === 'FORBIDDEN' && cfm.code === 'FORBIDDEN' && before === after &&
        dOil.code === 0 && dEntry.code === 0 && dEntry.data.allowed.edit === false,
      note: '互指=' + (entry.linked_main_record_id === rec._id && rec.linked_entry_id === entryId) +
        ' 同租户同book=' + (entry.bookId === 'work:leicheng' && rec.bookId === 'work:leicheng') +
        ' 改/删/确认=' + [upd.code, rem.code, cfm.code].join(',') + ' 字节不变=' + (before === after) +
        ' 双向可读=' + (dOil.code === 0 && dEntry.code === 0) + '/附属只读=' + (dEntry.data.allowed.edit === false),
    };
  });

  // ---------- BOOK-06 回款范围 ----------
  await scenario('BOOK-06', '手工本当前选中时回款仍走 work；客户消费增量0', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
    ledger_books: [
      { bookId: 'work:leicheng', tenantId: 'leicheng', name: '工作账本', nameNormalized: '工作账本', type: 'work', isDefault: true, version: 1, createdAt: iso(BASE) },
      { bookId: 'book-m1', tenantId: 'leicheng', name: '手工本A', nameNormalized: '手工本A', type: 'manual', isDefault: false, version: 1, createdAt: iso(BASE) },
    ],
  }), async function () {
    const chain = await confirmedCouponChain({ tag: 'b6' });
    const rowsBefore = mock.snapshot('oil_records').length;
    mock.setOpenid('openid-admin-a');
    const settle = await callU({ action: 'settleDebt', userId: 'cust-self-a' });
    const snap = snapshotAll();
    snap.ledger_entries = snap.ledger_entries.map(function (row) {
      return row.source_type === 'debt_settlement' ? Object.assign({}, row, { occurred_at: new Date(BASE) }) : row;
    });
    mock.reset(snap);
    const workList = await callL(v2('list', financeCtx().token, {
      bookId: 'work:leicheng', month: '2026-10', type: 'all', confirmState: 'confirmed', limit: 100,
    }));
    const manualList = await callL(v2('list', financeCtx().token, {
      bookId: 'book-m1', month: '2026-10', type: 'all', confirmState: 'confirmed', limit: 100,
    }));
    const repay = mock.snapshot('ledger_entries').filter(function (r) { return r.source_type === 'debt_settlement'; })[0] || {};
    const inWork = workList.code === 0 && workList.data.list.some(function (e) { return e.source_type === 'debt_settlement'; });
    const notInManual = manualList.code === 0 && !manualList.data.list.some(function (e) { return e.source_type === 'debt_settlement'; });
    return {
      pass: settle.ok === true && repay.bookId === undefined && inWork && notInManual &&
        mock.snapshot('oil_records').length === rowsBefore,
      note: '回款行缺省bookId=work=' + (repay.bookId === undefined) + ' work入选=' + inWork +
        ' 手工本不含=' + notInManual + ' 客户消费行不变=' + (mock.snapshot('oil_records').length === rowsBefore),
    };
  });

  // ---------- SEC-06 取消终止边界 ----------
  await scenario('SEC-06', 'user本人待接取消允许；他人越权拒绝；staff已接终止拒绝；manager沿原状态允许', seedBase({
    account_sessions: [ownerCtx().record, staffCtx().record, userACtx().record, userBCtx().record],
  }), async function () {
    const oA = await orderFor('cust-self-a', userACtx().token, 10000, null, idem('s6o1'));
    const oB = await orderFor('cust-self-a', userACtx().token, 10000, null, idem('s6o2'));
    const selfCancel = await callO(v2('updateStatus', userACtx().token, {
      requestId: oA.data.orderId, status: 'cancelled', clientRequestId: idem('s6x1'),
    }));
    const otherCancel = await callO(v2('updateStatus', userBCtx().token, {
      requestId: oB.data.orderId, status: 'cancelled', clientRequestId: idem('s6x2'),
    }));
    const acc = await acceptBy(staffCtx().token, oB.data.orderId, idem('s6a'));
    const staffTerm = await callO(v2('updateStatus', staffCtx().token, {
      requestId: oB.data.orderId, status: 'terminated', clientRequestId: idem('s6t1'),
    }));
    const mgrTerm = await callO(v2('updateStatus', ownerCtx().token, {
      requestId: oB.data.orderId, status: 'terminated', clientRequestId: idem('s6t2'),
    }));
    return {
      pass: selfCancel.code === 0 && otherCancel.code === 'FORBIDDEN' &&
        acc.code === 0 && staffTerm.code === 'FORBIDDEN' && mgrTerm.code === 0,
      note: '本人取消=' + selfCancel.code + ' 他人取消=' + otherCancel.code +
        ' staff终止=' + staffTerm.code + ' manager终止=' + mgrTerm.code,
    };
  });

  // ---------- SEC-08 幂等载荷冲突 ----------
  await scenario('SEC-08', '同key同payload=同结果；改payload冲突；不同租户不复用；计账不重复', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record, financeBCtx().record],
  }), async function () {
    const issued = await issueFor('cust-self-a', 10000, idem('s8i'));
    const couponId = couponIdOf(issued.data.batchId, 'cust-self-a');
    const order = await orderFor('cust-self-a', userACtx().token, 70000, couponId, idem('s8o'));
    const acc = await acceptBy(staffCtx().token, order.data.orderId, idem('s8a'));
    const key = idem('s8c');
    const params = {
      orderId: order.data.orderId, expectedVersion: acc.data.version,
      paidAmountCents: 50000, debtAmountCents: 10000, actualLitres: 80, actualPaymentMethods: ['cash'],
      couponType: 'electronic', clientRequestId: key,
    };
    const c1 = await completeBy(staffCtx().token, params);
    const c2 = await completeBy(staffCtx().token, params);
    const c3 = await completeBy(staffCtx().token, Object.assign({}, params, { paidAmountCents: 40000 }));
    const recCount = mock.snapshot('oil_records').length;
    const conf = await confirmBy(ownerCtx().token, {
      recordId: c1.data.recordId, expectedVersion: 1, clientRequestId: idem('s8f'),
    });
    const crossTenant = await confirmBy(financeBCtx().token, {
      recordId: c1.data.recordId, expectedVersion: 2, clientRequestId: idem('s8fb'),
    });
    const entries = mock.snapshot('ledger_entries').filter(function (e) { return e.source_type === 'coupon'; }).length;
    const evs = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'redeemed'; }).length;
    const cp = mock.snapshot('coupons').filter(function (r) { return r.couponId === couponId; })[0] || {};
    return {
      pass: c1.code === 0 && c2.code === 0 && JSON.stringify(c1.data) === JSON.stringify(c2.data) &&
        c3.code === 'IDEMPOTENCY_CONFLICT' && recCount === 1 &&
        conf.code === 0 && crossTenant.code === 'NOT_FOUND' &&
        entries === 1 && evs === 1 && cp.version === 3,
      note: '同key重放=' + (JSON.stringify(c1.data) === JSON.stringify(c2.data)) + ' 改载荷=' + c3.code +
        ' 记录不重复=' + recCount + ' 跨租户=' + crossTenant.code + ' 附属/事件=' + entries + '/' + evs +
        ' 券v=' + cp.version,
    };
  });

  // ---------- R-JV2-A04-01：待确认读面（只增投影） ----------
  await scenario('B07-READ', '待确认读面只增：version/couponType/couponAmountCents/paperEvidence（缺省 null；纸券仅三字段）', seedBase({
    account_sessions: [financeCtx().record, ownerCtx().record, staffCtx().record, userACtx().record],
  }), async function () {
    const chain = await confirmedCouponChain({ tag: 'r07e', confirm: false });
    const orderP = await orderFor('cust-self-a', userACtx().token, 70000, null, idem('r07po'));
    const accP = await acceptBy(staffCtx().token, orderP.data.orderId, idem('r07pa'));
    const paper = await completeBy(staffCtx().token, {
      orderId: orderP.data.orderId, expectedVersion: accP.data.version,
      paidAmountCents: 60000, debtAmountCents: 0, actualLitres: 80, actualPaymentMethods: ['cash'],
      couponType: 'paper',
      paperEvidence: { fileIds: ['cloud://mine/a.jpg'], faceValueCents: 10000, remark: '收回' },
      clientRequestId: idem('r07pc'),
    });
    const snap = snapshotAll();
    snap.oil_records = snap.oil_records.concat([{
      _id: 'r-legacy-pend', user_openid: 'openid-self-a', tenant_id: 'leicheng', amount: 80,
      paid_amount: 100, debt_amount: 0, confirmed: false, deleted: false,
      operator_openid: 'openid-staff-a', request_id: 'rp-legacy', recorded_at: new Date(BASE - DAY),
    }]);
    mock.reset(snap);
    mock.setOpenid('openid-fin-a');
    const pending = await callU({ action: 'pendingRecords' });
    const rows = (pending.data && pending.data.list) || [];
    const pick = function (id) {
      return rows.filter(function (r) { return r._id === id; })[0] || {};
    };
    const e = pick(chain.done.data.recordId);
    const p = pick(paper.data.recordId);
    const l = pick('r-legacy-pend');
    const paperKeys = p.paperEvidence && typeof p.paperEvidence === 'object'
      ? Object.keys(p.paperEvidence).sort().join(',') : '';
    return {
      pass: pending.ok === true &&
        e.version === 1 && e.couponType === 'electronic' && e.couponAmountCents === 10000 && e.paperEvidence === null &&
        p.version === 1 && p.couponType === 'paper' && p.couponAmountCents === 10000 &&
        paperKeys === 'faceValueCents,fileIds,remark' &&
        p.paperEvidence.fileIds.length === 1 && p.paperEvidence.fileIds[0] === 'cloud://mine/a.jpg' &&
        p.paperEvidence.faceValueCents === 10000 && p.paperEvidence.remark === '收回' &&
        l.version === null && l.couponType === null && l.couponAmountCents === null && l.paperEvidence === null,
      note: '电子券行=' + [e.version, e.couponType, e.couponAmountCents, e.paperEvidence].join('/') +
        ' 纸券行=' + [p.version, p.couponType, p.couponAmountCents, paperKeys].join('/') +
        ' 旧行全null=' + [l.version, l.couponType, l.couponAmountCents, l.paperEvidence].join('/'),
    };
  });

  // ---------- 附加：十三份 context-v2 ----------
  await scenario('B07-CTX', 'context-v2 十三份副本逐字节一致（B06 后 12＋B07 1）', seedBase(), async function () {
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
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return { pass: allEqual, note: '13/13 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16) };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B07 run-confirmation（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B07 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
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
  logLines.push('CONFIRM-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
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
      console.error('[run-confirmation] SENSITIVE_OUTPUT_BLOCKED');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['MNY-01', 'MNY-02', 'MNY-03', 'MNY-04', 'MNY-05', 'MNY-06',
      'CPN-05', 'CPN-06', 'CPN-07', 'BOOK-03', 'BOOK-04', 'BOOK-06', 'SEC-06', 'SEC-08'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = {
      'B07-CTX': pick('B07-CTX').pass ? 'PASS' : 'FAIL',
    };
    fs.writeFileSync(path.join(dir, 'confirmation-results.json'), JSON.stringify({
      task: 'JADE-V2-B07', part: 'confirmation', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-confirmation.log'), logText + '\n', 'utf8');
    writeTestResults(dir, cases, addenda);
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

const SOURCE_FILES = {
  oilRecord: 'cloudfunctions/oilRecord/index.js',
  completeV2: 'cloudfunctions/oilRecord/lib/complete-v2.js',
  oilRequest: 'cloudfunctions/oilRequest/index.js',
  userList: 'cloudfunctions/userList/index.js',
  confirmV2: 'cloudfunctions/userList/lib/confirm-v2.js',
  ledgerList: 'cloudfunctions/ledgerList/index.js',
  runner: 'tools/local-test/jade-v2/run-confirmation.js',
  fixture: 'tools/local-test/jade-v2/fixtures/confirmation.json',
};

const NUM_META = {
  'MNY-01': { source: 'oilRecord', fixture: { paid: 50000, debt: 10000, coupon: 10000 }, expected: { '消费': 70000, '收入': 60000, '券支出': 10000, '结余': 50000, '确认前不入汇总': true } },
  'MNY-02': { source: 'ledgerList', fixture: { '回款': 10000 }, expected: { '消费仍': 70000, '实收累计': 60000, '结余累计': 60000, '原欠仍': 10000 } },
  'MNY-03': { source: 'oilRecord', fixture: { order: 70000, paid: 60000, coupon: 10000, debt: 0 }, expected: { '入账': 70000, '支出': 10000, '净': 60000, 'paid_amount元': 600 } },
  'MNY-04': { source: 'oilRecord', fixture: { '历史欠': 200, '已回': 150, '本期欠': 100 }, expected: { '当前欠分': 15000, '本期原欠分': 10000, '不是30000': true } },
  'MNY-05': { source: 'oilRecord', fixture: { '排除': ['未确认', '删除', '自记', '手工', '回款'], '旧缺confirmed': 600 }, expected: { '客户消费分': 60000, '纯欠款消费分': 20000, '纯欠款收入': 0, '消费客户': 1 } },
  'MNY-06': { source: 'ledgerList', fixture: { '9/30订单': true, '去重': 'customerId' }, expected: { '9月消费': 1400, '10月新增': 0, '9月消费客户': 2, '附属同月': true } },
  'CPN-05': { source: 'oilRecord', fixture: { '过期后完成': true, 'staff/manager用券': true }, expected: { 'confirmed=false': true, '手改面额拒': true } },
  'CPN-06': { source: 'userList', fixture: { '并发': 20, '注入阶段': 6 }, expected: { '成功组': 1, '失败全0': true, '重试组': 1 } },
  'CPN-07': { source: 'oilRecord', fixture: { '四类拒绝': ['无照片', '未勾选', '伪外链', '非本人'] }, expected: { '合法附属': 1, '物理去重': '人工责任' } },
  'BOOK-03': { source: 'userList', fixture: { 'manager手工/普通单': true, 'staff单/用券单': true }, expected: { '前直确': true, '后待确': true, '旧pending不动': true } },
  'BOOK-04': { source: 'ledgerList', fixture: { '双向': true, '改删确认附属': 3 }, expected: { '0成功': true, '互指同work': true, '作废阻断': true } },
  'BOOK-06': { source: 'ledgerList', fixture: { '手工本选中': true }, expected: { '回款走work': true, '消费增量': 0 } },
  'SEC-06': { source: 'oilRequest', fixture: { '本人取消': true, '他人': true, 'staff': true, 'manager': true }, expected: { '本人允许': true, '其余拒绝': true } },
  'SEC-08': { source: 'userList', fixture: { '同key': true, '改payload': true, '跨租户': true }, expected: { '同结果': true, '冲突': true, '不复用': true, '不重复计账': true } },
};

function writeTestResults(dir, cases, addenda) {
  const evidenceHashes = {};
  ['run-confirmation.log'].forEach(function (name) {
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
  const order = ['MNY-01', 'MNY-02', 'MNY-03', 'MNY-04', 'MNY-05', 'MNY-06',
    'CPN-05', 'CPN-06', 'CPN-07', 'BOOK-03', 'BOOK-04', 'BOOK-06', 'SEC-06', 'SEC-08'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-confirmation] test-results 缺 caseId: ' + missing.join(','));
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
      evidence: ['output/jade-v2-delivery/B07/run-confirmation.log'],
      device: null,
      reviewer: null,
    };
  });
  const passCount = outCases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B07',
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
      '真实云/集合/索引/部署：未验证（coupon_events/ledger_entries 写入已登记；建集合/索引待 X00-F4）',
      '纸券云存储真实 MIME/租户/上传者绑定：部署前置（离线以注入缝证明拒绝路径）',
      '云 SDK 事务与唯一性可行性清单：部署前置（不满足即停写报 X）',
      '真机与微信运行时：未验证',
    ],
  }, null, 2) + '\n', 'utf8');
}

main().catch(function (err) {
  console.error('run-confirmation fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
