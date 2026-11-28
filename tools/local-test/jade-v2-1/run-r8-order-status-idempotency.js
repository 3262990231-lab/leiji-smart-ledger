'use strict';

const assert = require('assert/strict');
const h = require('./run-membership-sync');
const oilRequest = require('../../../cloudfunctions/oilRequest');

const NOW = Date.parse('2026-11-28T10:00:00+08:00');
const TENANT = 'r8-status-tenant';
const OWNER_OPENID = 'r8-owner-openid';

h.setTime(NOW);

function event(token, fields) {
  return Object.assign({ schemaVersion: 2, contextToken: token }, fields || {});
}

function key(label) {
  return ('r8-status-' + label + '-20261128').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 128);
}

function rows(name) {
  return h.mock.snapshot(name);
}

function orderRow(orderId) {
  return rows('requests').find(function (row) { return row._id === orderId; }) || null;
}

function snapshot(orderId) {
  return JSON.stringify({
    order: rows('requests').find(function (row) { return row._id === orderId; }) || null,
    keys: rows('request_keys'),
  });
}

function fixture(orderId, status, version) {
  const ownerEnt = {
    _id: 'r8-status-ent', accountId: 'r8-owner', tenantId: TENANT,
    state: 'active', version: 1, deleted: false,
  };
  const member = {
    _id: 'r8-mem-user', memberId: 'r8-mem-user', accountId: 'r8-user',
    tenantId: TENANT, role: 'user', isActive: true, version: 1,
  };
  const seed = {
    accounts: [
      h.account('r8-owner', { personalProfile: { displayName: '老板', contactPhone: '' } }),
      h.account('r8-user', { personalProfile: { displayName: '客户', contactPhone: '' } }),
    ],
    users: [
      {
        _id: 'bridge_r8-owner', _openid: OWNER_OPENID, accountId: 'r8-owner',
        tenant_id: TENANT, role: 'admin', is_active: true, nick_name: '老板', deleted: false,
      },
      {
        _id: 'r8-customer', _openid: 'r8-user-openid', accountId: 'r8-user',
        tenant_id: TENANT, role: 'user', is_active: true, nick_name: '客户店', deleted: false,
      },
    ],
    tenant_memberships: [member],
    owner_entitlements: [ownerEnt],
    tenant_settings: [{ _id: TENANT, tenantDisplayName: 'R8 测试代理' }],
    account_sessions: [],
    requests: [{
      _id: orderId,
      tenant_id: TENANT,
      schemaVersion: 2,
      _openid: 'r8-user-openid',
      user_openid: 'r8-user-openid',
      accountId: 'r8-user',
      customerId: 'r8-customer',
      contact_name: '客户店',
      status: status,
      version: version,
      status_logs: [{ status: status, at: new Date(NOW - 1000).toISOString(), by: 'fixture', note: 'seed' }],
      created_at: new Date(NOW - 5000),
      updated_at: new Date(NOW - 1000),
    }],
    oil_records: [],
    request_keys: [],
  };
  seed.tokens = {
    owner: h.context(seed, 'r8-owner', 'owner', null, ownerEnt),
    user: h.context(seed, 'r8-user', 'user', member, null),
  };
  return seed;
}

function activate(seed) {
  const data = structuredClone(seed);
  delete data.tokens;
  h.mock.reset(data);
  h.setWX({ OPENID: '', APPID: 'r8-test', ENV: 'offline-only' });
  return seed.tokens;
}

async function v2(tokens, fields) {
  return oilRequest.main(event(tokens.owner, fields));
}

async function v2As(token, fields) {
  return oilRequest.main(event(token, fields));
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
  await test('R8-S01-DONE-BYPASS', async function () {
    const seed = fixture('r8-order-bypass', 'accepted', 2);
    const tokens = activate(seed);
    const before = snapshot('r8-order-bypass');
    const result = await v2(tokens, {
      action: 'updateStatus', requestId: 'r8-order-bypass', status: 'done',
      expectedVersion: 2, clientRequestId: key('bypass'),
    });
    assert.equal(result.code, 'INVALID_PARAM');
    assert.equal(snapshot('r8-order-bypass'), before);
  });

  await test('R8-S01-LEGACY-DONE', async function () {
    const seed = fixture('r8-order-legacy', 'accepted', 2);
    activate(seed);
    h.setWX({ OPENID: OWNER_OPENID, APPID: 'r8-test', ENV: 'offline-only' });
    const result = await oilRequest.main({
      action: 'updateStatus', requestId: 'r8-order-legacy', status: 'done', note: '旧客户端完成',
    });
    assert.equal(result.ok, true);
    assert.equal(orderRow('r8-order-legacy').status, 'done');
  });

  await test('R8-S01-DONE-TERMINATE-BOTH', async function () {
    for (const schemaVersion of [2, null]) {
      const id = 'r8-order-done-term-' + String(schemaVersion || 'legacy');
      const seed = fixture(id, 'done', 3);
      const tokens = activate(seed);
      const before = snapshot(id);
      let result;
      if (schemaVersion === 2) {
        result = await v2(tokens, {
          action: 'updateStatus', requestId: id, status: 'terminated',
          expectedVersion: 3, clientRequestId: key('done-term-v2'),
        });
        assert.equal(result.code, 'CORRECTION_REQUIRED');
      } else {
        h.setWX({ OPENID: OWNER_OPENID, APPID: 'r8-test', ENV: 'offline-only' });
        result = await oilRequest.main({ action: 'updateStatus', requestId: id, status: 'terminated' });
        assert.equal(result.code, 'CORRECTION_REQUIRED');
      }
      assert.equal(snapshot(id), before);
    }
  });

  await test('R8-S02-SAME-KEY-REPLAY', async function () {
    const seed = fixture('r8-order-replay', 'accepted', 2);
    const tokens = activate(seed);
    const fields = {
      action: 'updateStatus', requestId: 'r8-order-replay', status: 'terminated',
      expectedVersion: 2, note: '同键重放', clientRequestId: key('same-replay'),
    };
    const first = await v2(tokens, fields);
    const second = await v2(tokens, fields);
    assert.equal(first.code, 0);
    assert.deepEqual(second.data, first.data);
    assert.equal(rows('request_keys').length, 1);
    assert.equal(orderRow('r8-order-replay').status_logs.length, 2);
  });

  await test('R8-S02-SAME-KEY-CONFLICT', async function () {
    const seed = fixture('r8-order-key-conflict', 'accepted', 2);
    const tokens = activate(seed);
    const first = await v2(tokens, {
      action: 'updateStatus', requestId: 'r8-order-key-conflict', status: 'cancelled',
      expectedVersion: 2, clientRequestId: key('same-conflict'),
    });
    assert.equal(first.code, 0);
    const second = await v2(tokens, {
      action: 'updateStatus', requestId: 'r8-order-key-conflict', status: 'terminated',
      expectedVersion: 2, clientRequestId: key('same-conflict'),
    });
    assert.equal(second.code, 'IDEMPOTENCY_CONFLICT');
  });

  await test('R8-S02-DIFFERENT-KEYS-ONE-WINNER', async function () {
    const seed = fixture('r8-order-race', 'accepted', 2);
    const tokens = activate(seed);
    const results = await Promise.all([
      v2(tokens, {
        action: 'updateStatus', requestId: 'r8-order-race', status: 'cancelled',
        expectedVersion: 2, clientRequestId: key('race-cancel'),
      }),
      v2(tokens, {
        action: 'updateStatus', requestId: 'r8-order-race', status: 'terminated',
        expectedVersion: 2, clientRequestId: key('race-terminate'),
      }),
    ]);
    assert.equal(results.filter(function (r) { return r.code === 0; }).length, 1);
    assert.equal(results.filter(function (r) { return r.code === 'VERSION_CONFLICT'; }).length, 1);
    const row = orderRow('r8-order-race');
    assert.equal(row.version, 3);
    assert.equal(row.status_logs.length, 2);
    assert.equal(rows('request_keys').length, 1);
  });

  await test('R8-S02-STALE-VERSION', async function () {
    const seed = fixture('r8-order-stale', 'accepted', 2);
    const tokens = activate(seed);
    const before = snapshot('r8-order-stale');
    const result = await v2(tokens, {
      action: 'updateStatus', requestId: 'r8-order-stale', status: 'terminated',
      expectedVersion: 1, clientRequestId: key('stale'),
    });
    assert.equal(result.code, 'VERSION_CONFLICT');
    assert.equal(snapshot('r8-order-stale'), before);
  });

  await test('R8-S03-CREATE-CONCURRENT-REPLAY', async function () {
    const seed = fixture('r8-create-base', 'pending', 1);
    const tokens = activate(seed);
    const fields = {
      action: 'createV2', requestUnit: 'yuan', requestedAmountCents: 10000,
      expectAt: '', remark: '并发创建', clientRequestId: key('create-replay'),
    };
    const results = await Promise.all([
      v2As(tokens.user, fields),
      v2As(tokens.user, fields),
    ]);
    assert.equal(results.every(function (r) { return r.code === 0; }), true, JSON.stringify(results));
    assert.deepEqual(results[0].data, results[1].data);
    assert.equal(rows('requests').length, 2);
    assert.equal(rows('request_keys').length, 1);
  });

  await test('R8-S03-CREATE-COUPON-REPLAY', async function () {
    const seed = fixture('r8-create-coupon-base', 'pending', 1);
    seed.coupons = [{
      _id: 'r8-create-coupon', tenantId: TENANT, customerId: 'r8-customer',
      faceValueCents: 5000, validUntilExclusive: new Date(NOW + 86400000).toISOString(),
      status: 'available', reservedOrderId: null, version: 1,
    }];
    seed.coupon_events = [];
    const tokens = activate(seed);
    const fields = {
      action: 'createV2', requestUnit: 'yuan', requestedAmountCents: 10000,
      couponId: 'r8-create-coupon', expectAt: '', remark: '带券并发',
      clientRequestId: key('create-coupon-replay'),
    };
    const results = await Promise.all([
      v2As(tokens.user, fields),
      v2As(tokens.user, fields),
    ]);
    assert.equal(results.every(function (r) { return r.code === 0; }), true, JSON.stringify(results));
    assert.deepEqual(results[0].data, results[1].data);
    assert.equal(rows('requests').length, 2);
    assert.equal(rows('coupons').filter(function (r) { return r.status === 'reserved'; }).length, 1);
    assert.equal(rows('coupon_events').length, 1);
    assert.equal(rows('request_keys').length, 1);
  });

  await test('R8-S03-CREATE-DIFFERENT-PAYLOAD', async function () {
    const seed = fixture('r8-create-conflict-base', 'pending', 1);
    const tokens = activate(seed);
    const base = {
      action: 'createV2', requestUnit: 'yuan', expectAt: '', remark: '金额竞争',
      clientRequestId: key('create-conflict'),
    };
    const results = await Promise.all([
      v2As(tokens.user, Object.assign({}, base, { requestedAmountCents: 10000 })),
      v2As(tokens.user, Object.assign({}, base, { requestedAmountCents: 20000 })),
    ]);
    assert.equal(results.filter(function (r) { return r.code === 0; }).length, 1);
    assert.equal(results.filter(function (r) { return r.code === 'IDEMPOTENCY_CONFLICT'; }).length, 1);
    assert.equal(rows('requests').length, 2);
    assert.equal(rows('request_keys').length, 1);
  });

  console.log('R8-ORDER-STATUS PASS=' + pass + ' FAIL=' + fail);
  console.log('MOCK_ONLY; real CloudBase/device/deploy NOT VERIFIED');
  process.exitCode = fail ? 1 : 0;
})().catch(function (err) {
  console.error('RUNNER_FAILURE ' + (err && err.stack || err));
  process.exitCode = 1;
});
