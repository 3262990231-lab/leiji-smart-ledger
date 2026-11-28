'use strict';

const assert = require('assert/strict');
const h = require('./run-membership-sync');
const oilRecord = require('../../../cloudfunctions/oilRecord');
const completeV2 = require('../../../cloudfunctions/oilRecord/lib/complete-v2');

const NOW = Date.parse('2026-11-28T11:00:00+08:00');
const TENANT = 'r8-complete-tenant';
const OWNER_OPENID = 'r8-complete-owner-openid';

h.setTime(NOW);

function key(label) {
  return ('r8-complete-' + label + '-20261128').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 128);
}

function rows(name) {
  return h.mock.snapshot(name);
}

function rowOf(name, id) {
  return rows(name).find(function (row) { return row._id === id; }) || null;
}

function event(token, fields) {
  return Object.assign({ schemaVersion: 2, contextToken: token }, fields || {});
}

function world(orderId, options) {
  const o = options || {};
  const ownerEnt = {
    _id: 'r8-complete-ent', accountId: 'r8-complete-owner', tenantId: TENANT,
    state: 'active', version: 1, deleted: false,
  };
  const memberships = [
    { _id: 'r8-complete-user-m', memberId: 'r8-complete-user-m', accountId: 'r8-complete-user',
      tenantId: TENANT, role: 'user', isActive: true, version: 1 },
    { _id: 'r8-complete-finance-m', memberId: 'r8-complete-finance-m', accountId: 'r8-complete-finance',
      tenantId: TENANT, role: 'finance', isActive: true, version: 1 },
    { _id: 'r8-complete-staff-m', memberId: 'r8-complete-staff-m', accountId: 'r8-complete-staff',
      tenantId: TENANT, role: 'staff', isActive: true, version: 1 },
  ];
  const recordId = completeV2.recordIdOf(TENANT, orderId);
  const seed = {
    accounts: [
      h.account('r8-complete-owner', { personalProfile: { displayName: '老板', contactPhone: '' } }),
      h.account('r8-complete-user', { personalProfile: { displayName: '客户', contactPhone: '' } }),
      h.account('r8-complete-finance', { personalProfile: { displayName: '财务', contactPhone: '' } }),
      h.account('r8-complete-staff', { personalProfile: { displayName: '技术', contactPhone: '' } }),
    ],
    users: [
      { _id: 'bridge_r8-complete-owner', _openid: OWNER_OPENID, accountId: 'r8-complete-owner',
        tenant_id: TENANT, role: 'admin', is_active: true, nick_name: '老板', deleted: false },
      { _id: 'r8-complete-customer', _openid: 'r8-complete-user-openid', accountId: 'r8-complete-user',
        tenant_id: TENANT, role: 'user', is_active: true, nick_name: '客户店', deleted: false,
        debt_settled_total: Number(o.debtSettledTotal) || 0 },
      { _id: 'bridge_r8-complete-finance', _openid: 'r8-complete-finance-openid', accountId: 'r8-complete-finance',
        tenant_id: TENANT, role: 'finance', is_active: true, nick_name: '财务', deleted: false },
      { _id: 'bridge_r8-complete-staff', _openid: 'r8-complete-staff-openid', accountId: 'r8-complete-staff',
        tenant_id: TENANT, role: 'staff', is_active: true, nick_name: '技术', deleted: false },
    ],
    tenant_memberships: memberships,
    owner_entitlements: [ownerEnt],
    tenant_settings: [{ _id: TENANT, tenantDisplayName: 'R8 完成测试代理' }],
    account_sessions: [],
    requests: [{
      _id: orderId,
      tenant_id: TENANT,
      schemaVersion: 2,
      _openid: 'r8-complete-user-openid',
      user_openid: 'r8-complete-user-openid',
      accountId: 'r8-complete-user',
      customerId: 'r8-complete-customer',
      contact_name: '客户店',
      requestUnit: 'yuan',
      requestedAmountCents: 70000,
      couponId: o.couponId || null,
      couponState: o.couponState || 'none',
      status: o.status || 'accepted',
      version: Number(o.version) || (o.status === 'done' ? 3 : 2),
      recordId: o.record === false ? null : (o.status === 'done' ? recordId : null),
      status_logs: [{ status: o.status || 'accepted', at: new Date(NOW - 1000).toISOString(), by: 'fixture', note: 'seed' }],
      created_at: new Date(NOW - 5000),
      updated_at: new Date(NOW - 1000),
    }],
    oil_records: [],
    ledger_entries: [],
    coupon_events: [],
    request_keys: [],
    coupons: [],
    ledger_books: [{ _id: 'work:' + TENANT, tenant_id: TENANT, name: '工作账本', deleted: false }],
    ledger_revisions: [],
    stat_aggregates: [],
    customer_contributions: [],
  };

  if (o.record === true || (o.record !== false && o.status === 'done')) {
    seed.oil_records.push({
      _id: recordId,
      tenant_id: TENANT,
      user_openid: 'r8-complete-user-openid',
      customerId: 'r8-complete-customer',
      request_id: orderId,
      bookId: 'work:' + TENANT,
      actualLitres: 80,
      amount: 80,
      receivableAmountCents: 70000,
      paidAmountCents: 66000,
      debtAmountCents: Number(o.debtCents) || 4000,
      paid_amount: 660,
      debt_amount: Number(o.debtCents) || 40,
      couponAmountCents: Number(o.couponCents) || 0,
      couponType: o.recordCouponType || null,
      couponId: o.couponId || null,
      paperEvidence: o.paperEvidence || null,
      linked_entry_id: o.auxEntry ? completeV2.recordIdOf(TENANT, orderId) : null,
      confirmed: true,
      confirmed_at: new Date(NOW - 500).toISOString(),
      confirmed_by_name: '老板',
      recorded_at: new Date(NOW - 500),
      created_at: new Date(NOW - 500),
      updated_at: new Date(NOW - 500),
      version: 1,
      deleted: false,
    });
    if (o.auxEntry) {
      seed.oil_records[0].linked_entry_id = 'coupon-expense:' + recordId;
      seed.ledger_entries.push({
        _id: 'coupon-expense:' + recordId,
        tenant_id: TENANT,
        direction: 'expense',
        source_type: 'coupon',
        category_key: 'coupon',
        category_text: '代金券',
        amountCents: Number(o.couponCents) || 5000,
        coupon_amount_cents: Number(o.couponCents) || 5000,
        recordId: recordId,
        linked_main_record_id: recordId,
        customerId: 'r8-complete-customer',
        bookId: 'work:' + TENANT,
        occurred_at: new Date(NOW - 500).toISOString(),
        confirmed: true,
        confirmed_by_name: '老板',
        remark: '代金券支出',
        version: 1,
        deleted: false,
        created_at: new Date(NOW - 500).toISOString(),
        updated_at: new Date(NOW - 500).toISOString(),
      });
    }
  }

  if (o.couponId) {
    seed.coupons.push({
      _id: o.couponId,
      tenantId: TENANT,
      customerId: 'r8-complete-customer',
      faceValueCents: 5000,
      validUntilExclusive: o.expired
        ? new Date(NOW - 86400000).toISOString()
        : new Date(NOW + 86400000).toISOString(),
      status: o.status === 'done' ? 'redeemed' : 'reserved',
      reservedOrderId: orderId,
      redeemedOrderId: o.status === 'done' ? orderId : null,
      version: 2,
    });
  }

  if (o.extraRecord) {
    seed.oil_records.push(Object.assign({}, seed.oil_records[0] || {
      _id: 'extra-' + orderId, tenant_id: TENANT, user_openid: 'r8-complete-user-openid',
      customerId: 'r8-complete-customer', request_id: orderId, bookId: 'work:' + TENANT,
      paid_amount: 1, debt_amount: 0, recorded_at: new Date(NOW - 500), version: 1, deleted: false,
    }, { _id: 'extra-' + orderId }));
  }

  seed.tokens = {
    owner: h.context(seed, 'r8-complete-owner', 'owner', null, ownerEnt),
    user: h.context(seed, 'r8-complete-user', 'user', memberships[0], null),
    finance: h.context(seed, 'r8-complete-finance', 'user', memberships[1], null),
    staff: h.context(seed, 'r8-complete-staff', 'user', memberships[2], null),
  };
  return { seed: seed, recordId: recordId };
}

function activate(seed) {
  const data = structuredClone(seed);
  delete data.tokens;
  h.mock.reset(data);
  h.setWX({ OPENID: '', APPID: 'r8-test', ENV: 'offline-only' });
  return seed.tokens;
}

function completeFields(orderId, label, changes) {
  return Object.assign({
    action: 'completeV2',
    orderId: orderId,
    expectedVersion: 2,
    receivableAmountCents: 70000,
    paidAmountCents: 66000,
    actualLitres: 80,
    actualPaymentMethods: ['cash'],
    clientRequestId: key('complete-' + label),
  }, changes || {});
}

function voidFields(orderId, label, changes) {
  return Object.assign({
    action: 'voidCompletedV2',
    orderId: orderId,
    expectedOrderVersion: 3,
    expectedRecordVersion: 1,
    note: '完成单冲账',
    clientRequestId: key('void-' + label),
  }, changes || {});
}

function fullSnapshot(names) {
  return JSON.stringify((names || [
    'requests', 'oil_records', 'ledger_entries', 'coupons', 'coupon_events',
    'request_keys', 'ledger_revisions', 'stat_aggregates',
  ]).map(function (name) { return rows(name); }));
}

let pass = 0;
let fail = 0;

async function test(id, fn) {
  try {
    await fn();
    pass += 1;
    console.log(id + ' PASS');
  } catch (err) {
    fail += 1;
    console.log(id + ' FAIL ' + (err && err.message || err));
  }
}

(async function main() {
  await test('R8-S03-COMPLETE-REPLAY', async function () {
    const f = world('r8-complete-replay', {});
    const tokens = activate(f.seed);
    const fields = completeFields('r8-complete-replay', 'replay');
    const results = await Promise.all([
      oilRecord.main(event(tokens.owner, fields)),
      oilRecord.main(event(tokens.owner, fields)),
    ]);
    assert.equal(results.every(function (row) { return row.code === 0; }), true, JSON.stringify(results));
    assert.deepEqual(results[0].data, results[1].data);
    assert.equal(rows('oil_records').length, 1);
    assert.equal(rows('request_keys').length, 1);
    assert.equal(rowOf('requests', 'r8-complete-replay').status, 'done');
  });

  await test('R8-S03-COMPLETE-CONFLICT', async function () {
    const f = world('r8-complete-conflict', {});
    const tokens = activate(f.seed);
    const results = await Promise.all([
      oilRecord.main(event(tokens.owner, completeFields('r8-complete-conflict', 'conflict'))),
      oilRecord.main(event(tokens.owner, completeFields('r8-complete-conflict', 'conflict', {
        receivableAmountCents: 71000,
      }))),
    ]);
    assert.equal(results.filter(function (row) { return row.code === 0; }).length, 1);
    assert.equal(results.filter(function (row) { return row.code === 'IDEMPOTENCY_CONFLICT'; }).length, 1);
    assert.equal(rows('oil_records').length, 1);
  });

  await test('R8-S06-COUPON-OMISSION-ZERO-WRITE', async function () {
    const f = world('r8-coupon-omit', {
      couponId: 'r8-coupon-omit-card', couponState: 'reserved', couponCents: 5000,
    });
    const tokens = activate(f.seed);
    const before = fullSnapshot();
    const result = await oilRecord.main(event(tokens.owner, completeFields('r8-coupon-omit', 'omit')));
    assert.equal(result.code, 'COUPON_UNAVAILABLE');
    assert.equal(fullSnapshot(), before);
    assert.equal(rowOf('requests', 'r8-coupon-omit').status, 'accepted');
    assert.equal(rowOf('coupons', 'r8-coupon-omit-card').status, 'reserved');
  });

  await test('R8-S06-COUPON-RELATION-MISMATCH', async function () {
    const variants = [
      ['tenant', 'COUPON_UNAVAILABLE', function (coupon) { coupon.tenantId = 'other-tenant'; }],
      ['owner', 'COUPON_OWNER_MISMATCH', function (coupon) { coupon.customerId = 'other-customer'; }],
      ['order', 'COUPON_UNAVAILABLE', function (coupon) { coupon.reservedOrderId = 'other-order'; }],
      ['status', 'COUPON_UNAVAILABLE', function (coupon) { coupon.status = 'available'; }],
    ];
    for (const row of variants) {
      const id = 'r8-coupon-mismatch-' + row[0];
      const card = 'card-' + row[0];
      const f = world(id, {
        couponId: card, couponState: 'reserved', couponCents: 5000,
      });
      row[2](f.seed.coupons[0]);
      const tokens = activate(f.seed);
      const before = fullSnapshot();
      const result = await oilRecord.main(event(tokens.owner, completeFields(id, 'mismatch-' + row[0], {
        couponType: 'electronic',
      })));
      assert.equal(result.code, row[1], row[0] + ': ' + JSON.stringify(result));
      assert.equal(fullSnapshot(), before, row[0]);
    }
  });

  await test('R8-S04-ELECTRONIC-VOID', async function () {
    const f = world('r8-void-electronic', {
      status: 'done', record: true, auxEntry: true, couponId: 'r8-void-electronic-card',
      couponState: 'redeemed', couponCents: 5000, debtCents: 4000,
    });
    const tokens = activate(f.seed);
    const result = await oilRecord.main(event(tokens.owner, voidFields('r8-void-electronic', 'electronic')));
    assert.equal(result.code, 0, JSON.stringify(result));
    assert.equal(result.data.orderStatus, 'terminated');
    assert.equal(result.data.orderVersion, 4);
    assert.equal(result.data.recordVersion, 2);
    assert.equal(result.data.accountingVoided, true);
    assert.equal(result.data.couponState, 'available');
    const main = rowOf('oil_records', f.recordId);
    const aux = rowOf('ledger_entries', 'coupon-expense:' + f.recordId);
    const coupon = rowOf('coupons', 'r8-void-electronic-card');
    assert.equal(main.deleted, true);
    assert.equal(main.voided, true);
    assert.equal(aux.deleted, true);
    assert.equal(coupon.status, 'available');
    assert.equal(coupon.reservedOrderId, null);
    assert.equal(coupon.version, 3);
    assert.equal(rows('coupon_events').some(function (row) {
      return row.orderId === 'r8-void-electronic' && row.eventType === 'released';
    }), true);
    assert.equal(rows('ledger_revisions').length >= 4, true);
    assert.equal(rows('stat_aggregates').some(function (row) {
      return row.kind === 'ledger-invalidation-v21';
    }), true);
    const summary = await oilRecord.main(event(tokens.user, { action: 'mySummary' }));
    assert.equal(summary.code, 0);
    assert.equal(summary.data.totalConsumptionCents, 0);
    assert.equal(summary.data.outstandingCents, 0);
  });

  await test('R8-S04-EXPIRED-COUPON', async function () {
    const f = world('r8-void-expired', {
      status: 'done', record: true, auxEntry: true, couponId: 'r8-void-expired-card',
      couponState: 'redeemed', couponCents: 5000, expired: true,
    });
    const tokens = activate(f.seed);
    const result = await oilRecord.main(event(tokens.owner, voidFields('r8-void-expired', 'expired')));
    assert.equal(result.code, 0, JSON.stringify(result));
    assert.equal(result.data.couponState, 'expired');
    assert.equal(rowOf('coupons', 'r8-void-expired-card').status, 'expired');
    assert.equal(rows('coupon_events').some(function (row) { return row.eventType === 'expired'; }), true);
  });

  await test('R8-S04-PAPER-NOT-RESTORED', async function () {
    const f = world('r8-void-paper', {
      status: 'done', record: true, recordCouponType: 'paper', couponCents: 5000,
      paperEvidence: { fileIds: ['cloud://r8/paper.jpg'], faceValueCents: 5000, remark: '' },
    });
    const tokens = activate(f.seed);
    const result = await oilRecord.main(event(tokens.owner, voidFields('r8-void-paper', 'paper')));
    assert.equal(result.code, 0, JSON.stringify(result));
    assert.equal(result.data.couponState, 'not_electronic');
    assert.equal(rows('coupons').length, 0);
    assert.equal(rows('coupon_events').length, 0);
  });

  await test('R8-S04-NO-RECORD-OLD-DONE', async function () {
    const f = world('r8-void-no-record', { status: 'done', record: false });
    const tokens = activate(f.seed);
    const result = await oilRecord.main(event(tokens.owner, voidFields('r8-void-no-record', 'no-record', {
      expectedRecordVersion: null,
    })));
    assert.equal(result.code, 0, JSON.stringify(result));
    assert.equal(result.data.accountingVoided, false);
    assert.equal(result.data.recordId, null);
    assert.equal(rowOf('requests', 'r8-void-no-record').status, 'terminated');
  });

  await test('R8-S05-VERSION-CONFLICT', async function () {
    for (const field of ['expectedOrderVersion', 'expectedRecordVersion']) {
      const id = 'r8-void-version-' + field;
      const f = world(id, { status: 'done', record: true });
      const tokens = activate(f.seed);
      const before = fullSnapshot();
      const changes = {};
      changes[field] = 999;
      const result = await oilRecord.main(event(tokens.owner, voidFields(id, field, changes)));
      assert.equal(result.code, 'VERSION_CONFLICT');
      assert.equal(fullSnapshot(), before);
    }
  });

  await test('R8-S05-MULTI-RECORD-AND-DEBT', async function () {
    for (const variant of ['multi', 'debt']) {
      const id = 'r8-void-' + variant;
      const f = world(id, {
        status: 'done', record: true, debtCents: variant === 'debt' ? 4000 : 0,
        extraRecord: variant === 'multi', debtSettledTotal: variant === 'debt' ? 100 : 0,
      });
      const tokens = activate(f.seed);
      const before = fullSnapshot();
      const result = await oilRecord.main(event(tokens.owner, voidFields(id, variant)));
      assert.equal(result.code, 'RELATED_DEBT_CONFLICT');
      assert.equal(fullSnapshot(), before);
    }
  });

  await test('R8-S05-PERMISSION-CROSS-TENANT', async function () {
    const id = 'r8-void-permission';
    const f = world(id, { status: 'done', record: true });
    const tokens = activate(f.seed);
    assert.equal((await oilRecord.main(event(tokens.staff, voidFields(id, 'staff')))).code, 'FORBIDDEN');
    h.db.collection('requests').doc(id).update({ data: { tenant_id: 'different-tenant' } });
    const cross = await oilRecord.main(event(tokens.owner, voidFields(id, 'cross')));
    assert.equal(cross.code, 'NOT_FOUND');
  });

  await test('R8-S04-REPLAY-AND-CONFLICT', async function () {
    const id = 'r8-void-replay';
    const f = world(id, { status: 'done', record: true });
    const tokens = activate(f.seed);
    const fields = voidFields(id, 'replay');
    const first = await oilRecord.main(event(tokens.owner, fields));
    const replay = await oilRecord.main(event(tokens.owner, fields));
    const conflict = await oilRecord.main(event(tokens.owner, Object.assign({}, fields, { note: '不同载荷' })));
    assert.equal(first.code, 0);
    assert.deepEqual(replay.data, first.data);
    assert.equal(conflict.code, 'IDEMPOTENCY_CONFLICT');
    assert.equal(rows('request_keys').length, 1);
  });

  await test('R8-S04-ROLLBACK-ALL-STAGES', async function () {
    for (const collection of ['requests', 'oil_records', 'ledger_entries', 'coupons', 'request_keys']) {
      const id = 'r8-void-rollback-' + collection;
      const f = world(id, {
        status: 'done', record: true, auxEntry: true, couponId: 'card-' + collection,
        couponState: 'redeemed', couponCents: 5000,
      });
      const tokens = activate(f.seed);
      const before = fullSnapshot();
      h.failNext(collection);
      const result = await oilRecord.main(event(tokens.owner, voidFields(id, 'rollback-' + collection)));
      assert.equal(result.code, 'RETRYABLE', collection + ': ' + JSON.stringify(result));
      assert.equal(fullSnapshot(), before, collection);
    }
  });

  console.log('R8-COMPLETE-VOID PASS=' + pass + ' FAIL=' + fail);
  console.log('MOCK_ONLY; real CloudBase/device/deploy NOT VERIFIED');
  process.exitCode = fail ? 1 : 0;
})().catch(function (err) {
  console.error('RUNNER_FAILURE ' + (err && err.stack || err));
  process.exitCode = 1;
});
