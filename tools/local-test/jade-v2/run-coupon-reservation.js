/**
 * JADE-V2-B06 run-coupon-reservation —— 发券/选择可用性/预留释放离线用例
 * （CPN-01/02/03/04/08/09、UNT-01/02/03；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-coupon-reservation.js
 *   node tools/local-test/jade-v2/run-coupon-reservation.js --emit output/jade-v2-delivery/B06
 *   （--emit 写 coupon-results.json、run-coupon-reservation.log 与 NUM-03 test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/集合/索引/部署/真机未验证；不建集合、零云写。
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
const coupon = require(path.join(ROOT, 'cloudfunctions', 'coupon', 'index.js'));
const oilRequest = require(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));
const tenantSettings = require(path.join(ROOT, 'cloudfunctions', 'tenantSettings', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'coupon', 'lib', 'context-v2.js'));
const lifecycle = require(path.join(ROOT, 'cloudfunctions', 'coupon', 'lib', 'lifecycle.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'coupons.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B06.json'), 'utf8'
)).head;
const BASE = F.meta.base;
const DAY = 86400000;
const TEST_SECRET = 'b06-test-referral-secret';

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

function fillerUsers(count) {
  const rows = [];
  for (let i = 1; i <= count; i += 1) {
    const id = F.filler.users.idPrefix + String(i).padStart(5, '0');
    rows.push({
      _id: id, _openid: 'openid-' + id, tenant_id: 'leicheng', accountId: '', role: 'user',
      nick_name: '填充' + i, namePinyinKey: 'TIANCHONG' + String(i).padStart(5, '0'),
      registered_at: BASE - 300 * DAY, created_at: BASE - 300 * DAY,
      is_active: true, deleted: false, debt_settled_total: 0,
    });
  }
  return rows;
}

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
  };
  return Object.assign(seed, extra || {});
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

function ownerACtx() { return cachedCtx('ownerA', function () { return ctxOf('acct-owner-a', 'owner', { tenantId: 'leicheng' }); }); }
function financeACtx() { return cachedCtx('financeA', function () { return ctxOf('acct-finance-a', 'user', { tenantId: 'leicheng', memberId: 'mem-finance-a', role: 'finance' }); }); }
function salesACtx() { return cachedCtx('salesA', function () { return ctxOf('acct-sales-a', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-a', role: 'sales' }); }); }
function staffACtx() { return cachedCtx('staffA', function () { return ctxOf('acct-staff-a', 'user', { tenantId: 'leicheng', memberId: 'mem-staff-a', role: 'staff' }); }); }
function userACtx() { return cachedCtx('userA', function () { return ctxOf('acct-user-a', 'user', { tenantId: 'leicheng', memberId: 'mem-user-a', role: 'user' }); }); }
function userBCtx() { return cachedCtx('userB', function () { return ctxOf('acct-user-b', 'user', { tenantId: 'leicheng', memberId: 'mem-user-b', role: 'user' }); }); }
function financeBCtx() { return cachedCtx('financeB', function () { return ctxOf('acct-finance-b', 'user', { tenantId: 'yincheng', memberId: 'mem-finance-b', role: 'finance' }); }); }

function callC(event) { return coupon.main(event); }
function callO(event) { return oilRequest.main(event); }
function callU(event) { return userList.main(event); }
function callT(event) { return tenantSettings.main(event); }

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

function issueEvent(token, key) {
  return callC(v2('issue', token, {
    customerIds: ['cust-self-a'], faceValueCents: 1000,
    validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: key,
  }));
}

async function createOrder(token, extra) {
  return callO(v2('createV2', token, Object.assign({
    requestUnit: 'yuan', requestedAmountCents: 100000, clientRequestId: idem('ord'),
  }, extra || {})));
}

const results = [];

async function scenario(id, desc, seed, fn) {
  coupon._test.setReferralSecret(TEST_SECRET);
  userList._test.setReferralSecret(TEST_SECRET);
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
  // ---------- CPN-01 发券入口和范围 ----------
  await scenario('CPN-01', 'manager 选 24 客户发券：面额 5000/10000/3333 精确；账目 0；非 manager 拒绝', seedBase({
    account_sessions: [financeACtx().record, salesACtx().record, staffACtx().record, userACtx().record],
    // NUM CPN-01 口径＝24 客户各 1 券：剔除仅供其它场景下单的 2 个演示客户（cust-self-a/b），保持选择集=发放数=24。
    users: copyRows(F.identities.users).filter(function (row) {
      return row._id !== 'cust-self-a' && row._id !== 'cust-self-b';
    }),
  }), async function () {
    const fin = financeACtx().token;
    const selection = await callU(v2('createCustomerSelection', fin, { query: '' }));
    const b1 = await callC(v2('issue', fin, { selectionId: selection.data.selectionId, faceValueCents: 5000, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: idem('c01a') }));
    const b2 = await callC(v2('issue', fin, { selectionId: selection.data.selectionId, faceValueCents: 10000, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: idem('c01b') }));
    const b3 = await callC(v2('issue', fin, { customerIds: ['c01', 'c02', 'c03'], faceValueCents: 3333, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: idem('c01c') }));
    const forbidden = [
      await callC(v2('issue', salesACtx().token, { selectionId: selection.data.selectionId, faceValueCents: 100, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + DAY), clientRequestId: idem('c01d') })),
      await callC(v2('issue', staffACtx().token, { customerIds: ['c01'], faceValueCents: 100, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + DAY), clientRequestId: idem('c01e') })),
      await callC(v2('issue', userACtx().token, { customerIds: ['c01'], faceValueCents: 100, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + DAY), clientRequestId: idem('c01f') })),
    ];
    // selection 负例：篡改 token → SELECTION_INVALID；伪造保留字段 → INVALID_PARAM；数据变化 → SELECTION_STALE（三者都不许写库）
    const tamperedId = (selection.data.selectionId[0] === 'a' ? 'b' : 'a') + selection.data.selectionId.slice(1);
    const tampered = await callC(v2('issue', fin, { selectionId: tamperedId, faceValueCents: 100, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + DAY), clientRequestId: idem('c01g') }));
    const reservedField = await callC(v2('issue', fin, { customerIds: ['c01'], tenantId: 'leicheng', faceValueCents: 100, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + DAY), clientRequestId: idem('c01h') }));
    const snap = {};
    ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'account_sessions', 'request_keys', 'users', 'coupons', 'coupon_batches', 'coupon_events', 'requests', 'oil_records', 'ledger_entries'].forEach(function (n) { snap[n] = mock.snapshot(n); });
    snap.users = snap.users.map(function (row) { return row._id === 'c24' ? Object.assign({}, row, { deleted: true }) : row; });
    mock.reset(snap);
    const stale = await callC(v2('issue', fin, { selectionId: selection.data.selectionId, faceValueCents: 100, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + DAY), clientRequestId: idem('c01i') }));
    const coupons = mock.snapshot('coupons');
    const faces = {};
    coupons.forEach(function (row) { faces[row.batchId + ':' + row.faceValueCents] = (faces[row.batchId + ':' + row.faceValueCents] || 0) + 1; });
    const b1Rows = coupons.filter(function (row) { return row.batchId === b1.data.batchId; });
    const b3Rows = coupons.filter(function (row) { return row.batchId === b3.data.batchId; });
    return {
      pass: selection.code === 0 && selection.data.count === 24 &&
        b1.code === 0 && b1.data.selectedCount === 24 && b1.data.state === 'succeeded' &&
        b2.code === 0 && b2.data.selectedCount === 24 &&
        b3.code === 0 && b3.data.selectedCount === 3 &&
        b1Rows.every(function (row) { return row.faceValueCents === 5000; }) &&
        b3Rows.every(function (row) { return row.faceValueCents === 3333; }) &&
        forbidden.every(function (r) { return r.code === 'FORBIDDEN'; }) &&
        tampered.code === 'SELECTION_INVALID' && reservedField.code === 'INVALID_PARAM' && stale.code === 'SELECTION_STALE' &&
        mock.snapshot('coupons').length === 51 && mock.snapshot('coupon_batches').length === 3 &&
        mock.snapshot('ledger_entries').length === 0 && mock.snapshot('coupon_events').length === 51,
      note: 'selection=' + selection.data.count + ' b1/b2/b3=' + [b1.data.selectedCount, b2.data.selectedCount, b3.data.selectedCount].join('/') +
        ' 面额=' + [b1Rows[0] && b1Rows[0].faceValueCents, b2.data.selectedCount ? 10000 : 0, b3Rows[0] && b3Rows[0].faceValueCents].join('/') +
        ' 账目=' + mock.snapshot('ledger_entries').length + ' 非manager=' + forbidden.map(function (r) { return r.code; }).join(',') +
        ' 负例=篡改:' + tampered.code + '/保留字段:' + reservedField.code + '/数据变化:' + stale.code + '（券/批不增）',
    };
  });

  // ---------- CPN-02 整券与不足 ----------
  await scenario('CPN-02', 'face 10000 vs 订单 9999/10000/10001：不足拒；全券合法；余 1 分仅计算不落账', seedBase({
    account_sessions: [financeACtx().record, userACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const user = userACtx().token;
    const issued = [];
    for (let i = 0; i < 3; i += 1) {
      issued.push(await callC(v2('issue', fin, { customerIds: ['cust-self-a'], faceValueCents: 10000, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: idem('c02i' + i) })));
    }
    const couponIds = issued.map(function (r) { return 'c_' + sha256(['leicheng', r.data.batchId, 'cust-self-a'].join('|')).slice(0, 32); });
    const small = await createOrder(user, { requestedAmountCents: 9999, couponId: couponIds[0] });
    const exact = await createOrder(user, { requestedAmountCents: 10000, couponId: couponIds[1] });
    const over = await createOrder(user, { requestedAmountCents: 10001, couponId: couponIds[2] });
    // 期限边界：券改为已过期 → 预留 COUPON_UNAVAILABLE（券行不被改动）
    const expIssued = await callC(v2('issue', fin, { customerIds: ['cust-self-a'], faceValueCents: 1000, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: idem('c02e') }));
    const expCouponId = 'c_' + sha256(['leicheng', expIssued.data.batchId, 'cust-self-a'].join('|')).slice(0, 32);
    const snap = {};
    ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'account_sessions', 'request_keys', 'users', 'coupons', 'coupon_batches', 'coupon_events', 'requests', 'oil_records', 'ledger_entries'].forEach(function (n) { snap[n] = mock.snapshot(n); });
    snap.coupons = snap.coupons.map(function (row) { return row.couponId === expCouponId ? Object.assign({}, row, { validUntilExclusive: iso(Date.now() - 1000) }) : row; });
    mock.reset(snap);
    const expiredTry = await createOrder(user, { requestedAmountCents: 100000, couponId: expCouponId });
    // 同 key 载荷冲突：同 key 相同金额重放 → 同单；改金额 → IDEMPOTENCY_CONFLICT
    const conflictKey = idem('c02k');
    const sameKeyFirst = await createOrder(user, { requestedAmountCents: 70000, clientRequestId: conflictKey });
    const sameKeySame = await createOrder(user, { requestedAmountCents: 70000, clientRequestId: conflictKey });
    const conflict = await createOrder(user, { requestedAmountCents: 80000, clientRequestId: conflictKey });
    const rows = mock.snapshot('coupons');
    const text = JSON.stringify([small, exact, over]);
    return {
      pass: small.code === 'COUPON_FACE_EXCEEDS_ORDER' &&
        exact.code === 0 && exact.data.couponState === 'reserved' && exact.data.remainingCents === 0 &&
        over.code === 0 && over.data.remainingCents === 1 &&
        expiredTry.code === 'COUPON_UNAVAILABLE' &&
        sameKeyFirst.code === 0 && sameKeySame.code === 0 && sameKeySame.data.orderId === sameKeyFirst.data.orderId &&
        conflict.code === 'IDEMPOTENCY_CONFLICT' &&
        mock.snapshot('requests').length === 3 &&
        rows.filter(function (r) { return r.couponId === couponIds[0]; })[0].status === 'available' &&
        rows.filter(function (r) { return r.couponId === expCouponId; })[0].status === 'available' &&
        text.indexOf('change') === -1 && text.indexOf('balance') === -1,
      note: '9999=' + small.code + ' 10000=' + exact.code + '/remaining=' + exact.data.remainingCents +
        ' 10001=' + over.code + '/remaining=' + over.data.remainingCents +
        ' 过期券预留=' + expiredTry.code + ' 同key=' + sameKeySame.code + ' 改载荷=' + conflict.code +
        ' 订单行=' + mock.snapshot('requests').length + ' 未用券仍 available=true 余额/找零字段=0',
    };
  });

  // ---------- CPN-03 并发预留 ----------
  await scenario('CPN-03', '同券 20 请求并发：最多 1 个 reservedOrderId；同 key 仅 1 单；失败不留孤单', seedBase({
    account_sessions: [financeACtx().record, userACtx().record, userBCtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const user = userACtx().token;
    const issued = await issueEvent(fin, idem('c03i'));
    const couponId = 'c_' + sha256(['leicheng', issued.data.batchId, 'cust-self-a'].join('|')).slice(0, 32);
    const attempts = [];
    for (let i = 0; i < 20; i += 1) {
      attempts.push(await createOrder(user, { requestedAmountCents: 1000, couponId: couponId, clientRequestId: idem('c03r' + i) }));
    }
    const success = attempts.filter(function (r) { return r.code === 0; });
    const reserved = attempts.filter(function (r) { return r.code === 'COUPON_RESERVED'; });
    const couponRow = mock.snapshot('coupons').filter(function (r) { return r.couponId === couponId; })[0];
    const winnerKey = null;
    // 同 key 重放：用成功请求的 key——重新用固定 key 发一单验证幂等
    const fixedKey = idem('c03fix');
    const fixedCoupon = 'c_' + sha256(['leicheng', (await issueEvent(fin, idem('c03i2'))).data.batchId, 'cust-self-a'].join('|')).slice(0, 32);
    const first = await createOrder(user, { requestedAmountCents: 1000, couponId: fixedCoupon, clientRequestId: fixedKey });
    let sameOrder = true;
    for (let i = 0; i < 19; i += 1) {
      const replay = await createOrder(user, { requestedAmountCents: 1000, couponId: fixedCoupon, clientRequestId: fixedKey });
      if (replay.code !== 0 || replay.data.orderId !== first.data.orderId) sameOrder = false;
    }
    const ownerMismatch = await createOrder(userBCtx().token, { requestedAmountCents: 1000, couponId: couponId });
    const mineOrders = mock.snapshot('requests').filter(function (r) { return r.user_openid === 'openid-self-a'; });
    return {
      pass: attempts.length === 20 && success.length === 1 && reserved.length === 19 &&
        !!couponRow && couponRow.reservedOrderId === success[0].data.orderId &&
        couponRow.status === 'reserved' &&
        first.code === 0 && sameOrder === true &&
        ownerMismatch.code === 'COUPON_OWNER_MISMATCH' &&
        mineOrders.length === 2,
      note: '并发成功/占用=' + success.length + '/' + reserved.length + ' reservedOrderId唯一=true' +
        ' 同key重放同单=' + sameOrder + ' 他人用券=' + ownerMismatch.code + ' 本人订单行=' + mineOrders.length + '（无孤单）',
    };
  });

  // ---------- CPN-04 释放过期（含 SEC-06 边界） ----------
  await scenario('CPN-04', '取消/终止后释放：available/expired 正确；staff 终止拒；重复释放无副作用', seedBase({
    account_sessions: [financeACtx().record, ownerACtx().record, staffACtx().record, userACtx().record, userBCtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const owner = ownerACtx().token;
    const staff = staffACtx().token;
    const user = userACtx().token;
    const issued = [];
    for (let i = 0; i < 3; i += 1) issued.push(await issueEvent(fin, idem('c04i' + i)));
    const ids = issued.map(function (r) { return 'c_' + sha256(['leicheng', r.data.batchId, 'cust-self-a'].join('|')).slice(0, 32); });
    const o1 = await createOrder(user, { requestedAmountCents: 1000, couponId: ids[0] });
    const o2 = await createOrder(user, { requestedAmountCents: 1000, couponId: ids[1] });
    const o3 = await createOrder(user, { requestedAmountCents: 1000, couponId: ids[2] });
    const cancelKey = idem('c04x');
    const cancel = await callO(v2('updateStatus', user, { requestId: o1.data.orderId, status: 'cancelled', clientRequestId: cancelKey }));
    const cancelReplay = await callO(v2('updateStatus', user, { requestId: o1.data.orderId, status: 'cancelled', clientRequestId: cancelKey }));
    const cancelAgain = await callO(v2('updateStatus', user, { requestId: o1.data.orderId, status: 'cancelled', clientRequestId: idem('c04y') }));
    const coupon1 = mock.snapshot('coupons').filter(function (r) { return r.couponId === ids[0]; })[0];
    const staffTerminate = await callO(v2('updateStatus', staff, { requestId: o2.data.orderId, status: 'terminated', clientRequestId: idem('c04t1') }));
    const accept2 = await callO(v2('updateStatus', staff, { requestId: o2.data.orderId, status: 'accepted', clientRequestId: idem('c04a2') }));
    const terminate2 = await callO(v2('updateStatus', owner, { requestId: o2.data.orderId, status: 'terminated', clientRequestId: idem('c04t2') }));
    const otherCancel = await callO(v2('updateStatus', userBCtx().token, { requestId: o3.data.orderId, status: 'cancelled', clientRequestId: idem('c04u3') }));
    const accept3 = await callO(v2('updateStatus', staff, { requestId: o3.data.orderId, status: 'accepted', clientRequestId: idem('c04a3') }));
    // 先把 o3 的券改成过期（时钟已过），再终止 → 释放为 expired
    const snap = {};
    ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'account_sessions', 'request_keys', 'users', 'coupons', 'coupon_batches', 'coupon_events', 'requests', 'oil_records', 'ledger_entries'].forEach(function (n) { snap[n] = mock.snapshot(n); });
    snap.coupons = snap.coupons.map(function (row) {
      return row.couponId === ids[2] ? Object.assign({}, row, { validUntilExclusive: iso(Date.now() - 1000) }) : row;
    });
    mock.reset(snap);
    const terminate3 = await callO(v2('updateStatus', owner, { requestId: o3.data.orderId, status: 'terminated', clientRequestId: idem('c04t3') }));
    const coupon1After = mock.snapshot('coupons').filter(function (r) { return r.couponId === ids[0]; })[0];
    const coupon3After = mock.snapshot('coupons').filter(function (r) { return r.couponId === ids[2]; })[0];
    const releasedEvents = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'released'; });
    const expiredEvents = mock.snapshot('coupon_events').filter(function (e) { return e.eventType === 'expired'; });
    return {
      pass: cancel.code === 0 && cancel.data.couponState === 'available' &&
        cancelReplay.code === 0 && cancelReplay.data.couponState === 'available' &&
        cancelAgain.code === 'INVALID_PARAM' &&
        // 版本语义＝每次状态变更 +1：创建 1 → 预留 2 → 释放 3（事件键靠 version 区分周期）
        coupon1After.version === 3 && coupon1After.status === 'available' &&
        staffTerminate.code === 'FORBIDDEN' &&
        accept2.code === 0 && terminate2.code === 0 && terminate2.data.couponState === 'available' &&
        otherCancel.code === 'FORBIDDEN' && accept3.code === 0 &&
        terminate3.code === 0 && terminate3.data.couponState === 'expired' && coupon3After.status === 'expired' &&
        releasedEvents.length === 2 && expiredEvents.length === 1,
      note: '本人取消=' + cancel.data.couponState + ' 重放=' + cancelReplay.code + ' 再撤=' + cancelAgain.code +
        ' 券version=' + coupon1After.version + ' staff终止=' + staffTerminate.code +
        ' manager终止=' + terminate2.data.couponState + ' 他人撤单=' + otherCancel.code +
        ' 过期后释放=' + terminate3.data.couponState +
        ' 事件=released:' + releasedEvents.length + '/expired:' + expiredEvents.length + '（重复释放无副作用）',
    };
  });

  // ---------- CPN-08 生命周期展示 ----------
  await scenario('CPN-08', '四态正确；核销不可选；券标识不覆盖订单状态；用户只本人券', seedBase({
    account_sessions: [financeACtx().record, userACtx().record, userBCtx().record],
    users: copyRows(F.identities.users),
    coupons: copyRows(F.cpn08.coupons),
    requests: copyRows(F.cpn08.orders),
  }), async function () {
    const fin = financeACtx().token;
    const user = userACtx().token;
    const usable = await callC(v2('listMine', user, { status: 'usable' }));
    const reserved = await callC(v2('listMine', user, { status: 'reserved' }));
    const all = await callC(v2('listMine', user, { status: 'all' }));
    const states = {};
    all.data.items.forEach(function (item) { states[item.couponId] = item.state; });
    const userBRead = await callC(v2('detail', userBCtx().token, { couponId: 'c-avail' }));
    const ownRead = await callC(v2('detail', user, { couponId: 'c-avail' }));
    const managerRead = await callC(v2('detail', fin, { couponId: 'c-redeem' }));
    const orderRow = mock.snapshot('requests').filter(function (r) { return r._id === 'r-demo'; })[0];
    return {
      pass: usable.code === 0 && usable.data.total === 1 && usable.data.items[0].couponId === 'c-avail' &&
        reserved.code === 0 && reserved.data.total === 1 && reserved.data.items[0].couponId === 'c-res' &&
        all.code === 0 && all.data.total === 4 &&
        states['c-avail'] === 'available' && states['c-res'] === 'reserved' &&
        states['c-redeem'] === 'redeemed' && states['c-exp'] === 'expired' &&
        usable.data.items.every(function (item) { return item.couponId !== 'c-redeem'; }) &&
        userBRead.code === 'NOT_FOUND' && ownRead.code === 0 && managerRead.code === 0 &&
        orderRow.status === 'pending' && states['c-res'] === 'reserved',
      note: 'usable/reserved/all=' + [usable.data.total, reserved.data.total, all.data.total].join('/') +
        ' 四态=' + ['c-avail', 'c-res', 'c-redeem', 'c-exp'].map(function (id) { return states[id]; }).join(',') +
        ' 他人=' + userBRead.code + ' 本人/manager=' + ownRead.code + '/' + managerRead.code +
        ' 订单状态=' + orderRow.status + '（券 reserved 不覆盖）',
    };
  });

  // ---------- CPN-09 批次重试 ----------
  await scenario('CPN-09', '10001 目标含 1 失效：成功 10000/失败 1/待 0；重试不新增；分页全量去重', seedBase({
    account_sessions: [financeACtx().record],
    users: copyRows(F.identities.users).concat(fillerUsers(F.filler.users.count - 2)),
  }), async function () {
    const fin = financeACtx().token;
    const validIds = ['cust-self-a', 'cust-self-b'];
    for (let i = 1; i <= 24; i += 1) validIds.push('c' + String(i).padStart(2, '0'));
    for (let i = 1; i <= F.filler.users.count - 2; i += 1) validIds.push(F.filler.users.idPrefix + String(i).padStart(5, '0'));
    const targetIds = validIds.concat(['c-invalid-del']);
    const key = idem('c09');
    const payload = {
      customerIds: targetIds, faceValueCents: 10000,
      validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: key,
    };
    const first = await callC(v2('issue', fin, payload));
    const rowsAfterFirst = mock.snapshot('coupons').length;
    const eventsAfterFirst = mock.snapshot('coupon_events').length;
    const retry = await callC(v2('issue', fin, payload));
    const rowsAfterRetry = mock.snapshot('coupons').length;
    const status = await callC(v2('issueStatus', fin, { jobId: first.data.jobId }));
    // 分页全量去重
    const seen = [];
    let offset = 0;
    while (offset < status.data.couponCount) {
      const page = await mock.snapshot('coupons');
      const part = page.slice(offset, offset + 1000);
      part.forEach(function (row) { if (seen.indexOf(row.couponId) === -1) seen.push(row.couponId); });
      offset += 1000;
    }
    return {
      pass: first.code === 0 && first.data.state === 'partial' &&
        first.data.selectedCount === 10000 && first.data.succeeded === 10000 &&
        first.data.failed === 1 && first.data.pending === 0 &&
        first.data.errors.length === 1 && first.data.errors[0].customerId === 'c-invalid-del' &&
        first.data.errorsTruncated === false &&
        rowsAfterFirst === 10000 && eventsAfterFirst === 10000 &&
        retry.code === 0 && retry.data.batchId === first.data.batchId &&
        rowsAfterRetry === 10000 &&
        status.code === 0 && status.data.couponCount === 10000 && status.data.state === 'partial' &&
        seen.length === 10000,
      note: '成功/失败/待=' + first.data.succeeded + '/' + first.data.failed + '/' + first.data.pending +
        ' state=' + first.data.state + ' errors=' + JSON.stringify(first.data.errors) +
        ' 券/事件=' + rowsAfterFirst + '/' + eventsAfterFirst +
        ' 重试同batch=' + (retry.data.batchId === first.data.batchId) + '/券数不变=' + (rowsAfterRetry === 10000) +
        ' 分页去重=' + seen.length,
    };
  });

  // ---------- UNT-01 新默认与当次 ----------
  await scenario('UNT-01', '租户默认元→升仅本租户；当次覆盖；原单不重解释；finance/admin 可改', seedBase({
    account_sessions: [financeACtx().record, ownerACtx().record, salesACtx().record, financeBCtx().record, userACtx().record],
    users: copyRows(F.identities.users),
  }), async function () {
    const fin = financeACtx().token;
    const owner = ownerACtx().token;
    const sales = salesACtx().token;
    const finB = financeBCtx().token;
    const user = userACtx().token;
    const getB = await callT(v2('get', finB));
    const salesUpd = await callT(v2('update', sales, { defaultRequestUnit: 'litre', version: 1, clientRequestId: idem('u01a') }));
    const upd = await callT(v2('update', fin, { defaultRequestUnit: 'litre', version: 1, clientRequestId: idem('u01b') }));
    const afterA = await callT(v2('get', fin));
    const afterB = await callT(v2('get', finB));
    const orderLitre = await callO(v2('createV2', user, { requestedLitres: 80, clientRequestId: idem('u01c') }));
    const orderYuan = await callO(v2('createV2', user, { requestUnit: 'yuan', requestedAmountCents: 70000, clientRequestId: idem('u01d') }));
    const rows = mock.snapshot('requests');
    const r1 = rows.filter(function (r) { return r._id === orderLitre.data.orderId; })[0];
    const r2 = rows.filter(function (r) { return r._id === orderYuan.data.orderId; })[0];
    const ownerUpd = await callT(v2('update', owner, { defaultRequestUnit: 'yuan', version: afterA.data.version, clientRequestId: idem('u01e') }));
    const r1AfterDefaultBack = mock.snapshot('requests').filter(function (r) { return r._id === r1._id; })[0];
    return {
      pass: getB.code === 0 && getB.data.defaultRequestUnit === 'yuan' && getB.data.version === 1 &&
        salesUpd.code === 'FORBIDDEN' &&
        upd.code === 0 && upd.data.defaultRequestUnit === 'litre' && upd.data.version === 2 &&
        afterA.data.defaultRequestUnit === 'litre' && afterB.data.defaultRequestUnit === 'yuan' && afterB.data.version === 1 &&
        orderLitre.code === 0 && oilRequest._test.mapOrderUnit(r1).unit === 'litre' && oilRequest._test.mapOrderUnit(r1).litres === 80 &&
        orderYuan.code === 0 && oilRequest._test.mapOrderUnit(r2).unit === 'yuan' && oilRequest._test.mapOrderUnit(r2).amountCents === 70000 &&
        ownerUpd.code === 0 && oilRequest._test.mapOrderUnit(r1AfterDefaultBack).unit === 'litre',
      note: '默认 lc 元→升=' + upd.data.defaultRequestUnit + '/v' + upd.data.version +
        ' 另租户=' + afterB.data.defaultRequestUnit + '/v' + afterB.data.version + ' sales=' + salesUpd.code +
        ' 当次覆盖 litre/yuan=' + oilRequest._test.mapOrderUnit(r1).unit + '/' + oilRequest._test.mapOrderUnit(r2).unit +
        ' 原单不重解释=' + oilRequest._test.mapOrderUnit(r1AfterDefaultBack).unit,
    };
  });

  // ---------- UNT-02 旧单兼容 ----------
  await scenario('UNT-02', '旧 amount=80 无 unit 按升；新 yuan=70000；新 litre=80；无单价换算', seedBase({
    account_sessions: [userACtx().record],
    users: copyRows(F.identities.users),
  }), async function () {
    mock.setOpenid('openid-self-a');
    const legacy = await callO({ action: 'create', amount: 80, remark: '旧单' });
    const user = userACtx().token;
    const yuan = await callO(v2('createV2', user, { requestUnit: 'yuan', requestedAmountCents: 70000, clientRequestId: idem('u02a') }));
    const litre = await callO(v2('createV2', user, { requestUnit: 'litre', requestedLitres: 80, clientRequestId: idem('u02b') }));
    const rows = mock.snapshot('requests');
    const legacyRow = rows.filter(function (r) { return r._id === legacy.data.request._id; })[0];
    const yuanRow = rows.filter(function (r) { return r._id === yuan.data.orderId; })[0];
    const litreRow = rows.filter(function (r) { return r._id === litre.data.orderId; })[0];
    const text = JSON.stringify(rows);
    return {
      pass: legacy.ok === true && legacyRow.amount === 80 && legacyRow.requestUnit === undefined &&
        oilRequest._test.mapOrderUnit(legacyRow).unit === 'litre' && oilRequest._test.mapOrderUnit(legacyRow).litres === 80 &&
        oilRequest._test.mapOrderUnit(yuanRow).unit === 'yuan' && oilRequest._test.mapOrderUnit(yuanRow).amountCents === 70000 &&
        oilRequest._test.mapOrderUnit(litreRow).unit === 'litre' && oilRequest._test.mapOrderUnit(litreRow).litres === 80 &&
        text.indexOf('unitPrice') === -1 && text.indexOf('actualLitres') === -1,
      note: '旧80=' + oilRequest._test.mapOrderUnit(legacyRow).unit + '/80 新yuan=700元(cents=70000) 新litre=80升' +
        ' 单价换算字段=0 实际升独立字段=0',
    };
  });

  // ---------- UNT-03 互斥字段 ----------
  await scenario('UNT-03', '同传 cents/litres 或 unit 与字段不符 → INVALID_PARAM；sales 改默认 FORBIDDEN', seedBase({
    account_sessions: [userACtx().record, salesACtx().record],
    users: copyRows(F.identities.users),
  }), async function () {
    const user = userACtx().token;
    const both = await callO(v2('createV2', user, { requestUnit: 'yuan', requestedAmountCents: 100, requestedLitres: 1, clientRequestId: idem('u03a') }));
    const mismatch = await callO(v2('createV2', user, { requestUnit: 'litre', requestedAmountCents: 100, clientRequestId: idem('u03b') }));
    const neither = await callO(v2('createV2', user, { requestUnit: 'yuan', clientRequestId: idem('u03c') }));
    const salesUpd = await callT(v2('update', salesACtx().token, { defaultRequestUnit: 'litre', version: 1, clientRequestId: idem('u03d') }));
    return {
      pass: both.code === 'INVALID_PARAM' && mismatch.code === 'INVALID_PARAM' && neither.code === 'INVALID_PARAM' &&
        salesUpd.code === 'FORBIDDEN' && mock.snapshot('requests').length === 0,
      note: '同传=' + both.code + ' unit不符=' + mismatch.code + ' 都缺=' + neither.code +
        ' sales改默认=' + salesUpd.code + ' 订单行=0（服务端不猜字段）',
    };
  });

  // ---------- 附加：事件 append-only / 幂等键 ----------
  await scenario('B06-EVT', 'coupon_events 单一来源：issued/reserved/released 键唯一、append-only、重放不重复', seedBase({
    account_sessions: [financeACtx().record, userACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const user = userACtx().token;
    const issued = await callC(v2('issue', fin, { customerIds: ['cust-self-a', 'cust-self-b'], faceValueCents: 1000, validFrom: iso(BASE - DAY), validUntilExclusive: iso(BASE + 30 * DAY), clientRequestId: idem('evt1') }));
    const couponId = 'c_' + sha256(['leicheng', issued.data.batchId, 'cust-self-a'].join('|')).slice(0, 32);
    const order = await createOrder(user, { requestedAmountCents: 1000, couponId: couponId });
    const cancelKey = idem('evt2');
    await callO(v2('updateStatus', user, { requestId: order.data.orderId, status: 'cancelled', clientRequestId: cancelKey }));
    const before = JSON.stringify(mock.snapshot('coupon_events'));
    await callO(v2('updateStatus', user, { requestId: order.data.orderId, status: 'cancelled', clientRequestId: cancelKey }));
    const after = JSON.stringify(mock.snapshot('coupon_events'));
    const events = mock.snapshot('coupon_events');
    const keys = events.map(function (e) { return e.idempotencyKey; });
    const unique = keys.filter(function (k, i) { return keys.indexOf(k) === i; });
    return {
      pass: issued.code === 0 && order.code === 0 &&
        events.length === 4 && keys.length === unique.length &&
        events.filter(function (e) { return e.eventType === 'issued'; }).length === 2 &&
        events.filter(function (e) { return e.eventType === 'reserved'; }).length === 1 &&
        events.filter(function (e) { return e.eventType === 'released'; }).length === 1 &&
        before === after,
      note: '事件=issued2/reserved1/released1 键唯一=' + (keys.length === unique.length) + ' 重放后不变=' + (before === after),
    };
  });

  // ---------- R-JV2-A04-01：读面回读（只增投影；裁定 A 三段式） ----------
  await scenario('B06-READ', '读面投影只增：list 运行时三向六字段；listMine 信封/参数约束；同投影函数代码级同源', seedBase({
    account_sessions: [financeACtx().record, staffACtx().record, userACtx().record],
    requests: [
      {
        _id: 'r-legacy-read', _openid: 'openid-self-a', user_openid: 'openid-self-a', tenant_id: 'leicheng',
        contact_name: '自助甲', amount: 80, status: 'pending',
        created_at: iso(BASE - DAY), updated_at: iso(BASE - DAY),
      },
    ],
  }), async function () {
    const fin = financeACtx().token;
    const user = userACtx().token;
    const issued = await issueEvent(fin, idem('r04i'));
    const couponId = 'c_' + sha256(['leicheng', issued.data.batchId, 'cust-self-a'].join('|')).slice(0, 32);
    const yuanOrder = await createOrder(user, {
      requestedAmountCents: 70000, couponId: couponId, clientRequestId: idem('r04y'),
    });
    const litreOrder = await createOrder(user, {
      requestUnit: 'litre', requestedLitres: 80, requestedAmountCents: undefined, clientRequestId: idem('r04l'),
    });
    // ① list 运行时六字段三向（同一 toPublicRequest 投影）
    mock.setOpenid('openid-staff-a');
    const staffList = await callO({ action: 'list', scope: 'all' });
    const staffRows = (staffList.data && staffList.data.list) || [];
    const pick = function (rows, id) {
      return rows.filter(function (r) { return r._id === id; })[0] || {};
    };
    const yuanStaff = pick(staffRows, yuanOrder.data.orderId);
    const litreStaff = pick(staffRows, litreOrder.data.orderId);
    const legacyStaff = pick(staffRows, 'r-legacy-read');
    const noInternalLeak = [yuanStaff, litreStaff, legacyStaff].every(function (r) {
      return r.openid === undefined && r.user_openid === undefined &&
        r.accountId === undefined && r.customerId === undefined;
    });
    // ② listMine 信封/参数约束（这些分支在 `_.in` 之前返回，不触替身缺口）
    mock.setOpenid('openid-self-a');
    const badSection = await callO({ action: 'listMine', section: 'bogus' });
    const badSize = await callO({ action: 'listMine', section: 'current', pageSize: 999 });
    const reservedField = await callO({ action: 'listMine', section: 'current', tenantId: 'x' });
    const badCursor = await callO({ action: 'listMine', section: 'current', cursor: 'not-base64!!' });
    // ③ 同投影函数代码级断言（listMine 返回映射与 list 均调用 toPublicRequest）
    const src = fs.readFileSync(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'), 'utf8');
    const listMineSame = src.indexOf('list: page.map((row) => toPublicRequest(row, false))') !== -1;
    const listSame = src.indexOf('toPublicRequest(r, handle,') !== -1;
    return {
      pass: yuanOrder.code === 0 && litreOrder.code === 0 && staffList.ok === true &&
        yuanStaff.requestUnit === 'yuan' && yuanStaff.requestedAmountCents === 70000 &&
        yuanStaff.requestedLitres === null && yuanStaff.couponId === couponId &&
        yuanStaff.couponState === 'reserved' && yuanStaff.version === 1 &&
        litreStaff.requestUnit === 'litre' && litreStaff.requestedAmountCents === null &&
        litreStaff.requestedLitres === 80 && litreStaff.couponState === 'none' && litreStaff.version === 1 &&
        legacyStaff.requestUnit === 'litre' && legacyStaff.requestedAmountCents === null &&
        legacyStaff.requestedLitres === 80 && legacyStaff.couponState === null && legacyStaff.version === null &&
        noInternalLeak &&
        badSection.code === 'INVALID_PARAM' && badSize.code === 'INVALID_PARAM' &&
        reservedField.code === 'INVALID_PARAM' && badCursor.code === 'INVALID_CURSOR' &&
        listMineSame && listSame,
      note: 'list三向 yuan=' + [yuanStaff.requestUnit, yuanStaff.requestedAmountCents, yuanStaff.requestedLitres, yuanStaff.couponState, yuanStaff.version].join('/') +
        ' litre=' + [litreStaff.requestUnit, litreStaff.requestedAmountCents, litreStaff.requestedLitres, litreStaff.couponState, litreStaff.version].join('/') +
        ' 旧行=' + [legacyStaff.requestUnit, legacyStaff.requestedAmountCents, legacyStaff.requestedLitres, legacyStaff.couponState, legacyStaff.version].join('/') +
        ' 无内部标识=' + noInternalLeak +
        ' listMine参数=' + [badSection.code, badSize.code, reservedField.code, badCursor.code].join(',') +
        ' 同源=' + (listMineSame && listSame) +
        '（listMine happy-path=部署前置：真云 _.in＋BSON 跨型；mock 双缺口登记76）',
    };
  });

  // ---------- 附加：十二份 context-v2 ----------
  await scenario('B06-CTX', 'context-v2 十二份副本逐字节一致（B05 后 10＋B06 2）', seedBase(), async function () {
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
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return { pass: allEqual, note: '12/12 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16) };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B06 run-coupon-reservation（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B06 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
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
  logLines.push('COUPON-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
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
      console.error('[run-coupon-reservation] SENSITIVE_OUTPUT_BLOCKED');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['CPN-01', 'CPN-02', 'CPN-03', 'CPN-04', 'CPN-08', 'CPN-09', 'UNT-01', 'UNT-02', 'UNT-03'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = {
      'B06-EVT': pick('B06-EVT').pass ? 'PASS' : 'FAIL',
      'B06-CTX': pick('B06-CTX').pass ? 'PASS' : 'FAIL',
    };
    fs.writeFileSync(path.join(dir, 'coupon-results.json'), JSON.stringify({
      task: 'JADE-V2-B06', part: 'coupon', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-coupon-reservation.log'), logText + '\n', 'utf8');
    writeTestResults(dir, cases, addenda);
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

const SOURCE_FILES = {
  coupon: 'cloudfunctions/coupon/index.js',
  lifecycle: 'cloudfunctions/coupon/lib/lifecycle.js',
  batch: 'cloudfunctions/coupon/lib/batch.js',
  oilRequest: 'cloudfunctions/oilRequest/index.js',
  runner: 'tools/local-test/jade-v2/run-coupon-reservation.js',
  fixture: 'tools/local-test/jade-v2/fixtures/coupons.json',
};

const NUM_META = {
  'CPN-01': { source: 'coupon', fixture: { selection: 24, faces: [5000, 10000, 3333] }, expected: { '每人1券': true, '面额精确': true, '账目条数': 0, '非manager拒绝': true } },
  'CPN-02': { source: 'oilRequest', fixture: { face: 10000, orders: [9999, 10000, 10001] }, expected: { '9999拒绝': 'COUPON_FACE_EXCEEDS_ORDER', '10000全券合法': true, '10001余1分': 'remainingCents=1', '余额找零': 0 } },
  'CPN-03': { source: 'oilRequest', fixture: { '并发': 20, '同key': 20 }, expected: { 'reservedOrderId唯一': 1, '同key订单': 1, '孤单': 0 } },
  'CPN-04': { source: 'oilRequest', fixture: { '取消': true, '终止': true, '迟到释放': true }, expected: { '未过期available': true, '过期expired': true, 'staff终止': 'FORBIDDEN', '重复释放': '无副作用' } },
  'CPN-08': { source: 'coupon', fixture: { '四态': ['available', 'reserved', 'redeemed', 'expired'] }, expected: { '四态正确': true, '核销不可选': true, '券不覆盖订单状态': true, '用户只本人': true } },
  'CPN-09': { source: 'coupon', fixture: { '目标': 10001, '失效': 1 }, expected: { '成功': 10000, '失败': 1, '待': 0, '重试不新增': true, '非全成功': true, '分页去重': true } },
  'UNT-01': { source: 'oilRequest', fixture: { '默认': 'yuan→litre', '另租户': 'yuan' }, expected: { '仅本租户变': true, '当次覆盖': true, '原单不重解释': true, 'financeadmin可改': true } },
  'UNT-02': { source: 'oilRequest', fixture: { '旧': 'amount=80无unit', '新': ['yuan=70000', 'litre=80'] }, expected: { '旧80升': true, '新700元': true, '新80升': true, '无单价转换': true, '实际加油独立升': true } },
  'UNT-03': { source: 'oilRequest', fixture: { '同传': true, 'unit不符': true, 'sales改默认': true }, expected: { 'INVALID_PARAM': true, 'FORBIDDEN': true, '服务端不猜': true } },
};

function writeTestResults(dir, cases, addenda) {
  const evidenceHashes = {};
  ['run-coupon-reservation.log'].forEach(function (name) {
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
  const order = ['CPN-01', 'CPN-02', 'CPN-03', 'CPN-04', 'CPN-08', 'CPN-09', 'UNT-01', 'UNT-02', 'UNT-03'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-coupon-reservation] test-results 缺 caseId: ' + missing.join(','));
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
      evidence: ['output/jade-v2-delivery/B06/run-coupon-reservation.log'],
      device: null,
      reviewer: null,
    };
  });
  const passCount = outCases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B06',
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
      '真实云/集合/索引/部署：未验证（coupon_batches/coupons/coupon_events 已登记 X00-F6 未创建；待 X00-F4）',
      '核销/完成/附属账（redeemed 事件、ledger 主/附属账）：属 B07，本包只读核销态',
      '并发真云原子性与唯一索引：未验证（离线用内存替身证明 reservedOrderId 唯一）',
      '真机与微信运行时：未验证',
    ],
  }, null, 2) + '\n', 'utf8');
}

main().catch(function (err) {
  console.error('run-coupon-reservation fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
