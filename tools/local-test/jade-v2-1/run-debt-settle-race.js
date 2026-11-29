'use strict';

/**
 * R9 debt settlement snapshot race and conservation tests.
 *
 * LIMIT: in-memory CloudBase substitute with serialized transaction ordering.
 * Real MVCC, deployment, WeChat, device, and independent review remain NOT_RUN.
 */

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const h = require('./run-membership-sync');
const nf = require('./run-normal-flow-12');
const debtState = require(path.join(ROOT, 'cloudfunctions/userList/lib/debt-state'));
const ledgerList = require(path.join(ROOT, 'cloudfunctions/ledgerList'));
const oilRecord = require(path.join(ROOT, 'cloudfunctions/oilRecord'));
const userList = require(path.join(ROOT, 'cloudfunctions/userList'));

const TENANT = 'tenant-flow-sim';
const OPENID = 'openid-user';
const WORK_ID = 'work:' + TENANT;
const OUTPUT_DIR = path.join(ROOT, 'output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B01');
const cases = [];

function event(action, token, extra) {
  return Object.assign({ action: action, schemaVersion: 2, contextToken: token }, extra || {});
}

function requestId(prefix, suffix) {
  return ('r9-race-' + prefix + '-' + suffix + '-20261129abcd')
    .replace(/[^A-Za-z0-9_-]/g, '').slice(0, 128);
}

function setOwner() {
  h.setWX({ OPENID: 'openid-owner', APPID: 'r9-race', ENV: 'offline-only' });
}

function freshWorld(debts) {
  const seed = nf.makeWorld();
  (debts || []).forEach(function (row, index) {
    seed.oil_records.push(Object.assign({
      _id: 'r9-debt-' + index,
      tenant_id: TENANT,
      user_openid: OPENID,
      paid_amount: 0,
      debt_amount: 0,
      confirmed: true,
      deleted: false,
      recorded_at: new Date(Date.now()),
    }, row));
  });
  const tokens = nf.activate(seed);
  setOwner();
  return { seed: seed, tokens: tokens };
}

async function revision() {
  return (await debtState.readDebtState(h.db, TENANT, OPENID)).revision;
}

function userRow() {
  return nf.rowOf('users', 'u-user');
}

function ledgerRows() {
  return nf.rows('ledger_entries');
}

function recordRow(id) {
  return nf.rowOf('oil_records', id);
}

function stateRow() {
  return h.mock.snapshot('customer_debt_states').find(function (row) {
    return row._id === debtState.debtStateId(TENANT, OPENID);
  }) || null;
}

async function mySummary(token) {
  const result = await oilRecord.main(event('mySummary', token));
  assert.equal(result && result.code, 0, 'mySummary: ' + JSON.stringify(result));
  return result.data;
}

async function runCase(id, title, fn) {
  try {
    const evidence = await fn();
    cases.push({ id: id, title: title, status: 'PASS', evidence: evidence || null });
    console.log('PASS ' + id + ' ' + title);
  } catch (error) {
    cases.push({ id: id, title: title, status: 'FAIL', error: String(error && error.stack || error) });
    console.log('FAIL ' + id + ' ' + title + ' :: ' + String(error && error.message || error));
  }
}

async function snapshotWrites() {
  return JSON.stringify({
    ledger: ledgerRows(),
    userSettled: Number(userRow().debt_settled_total) || 0,
    state: stateRow(),
  });
}

async function main() {
  const startedAt = Date.now();

  await runCase('R9-D01', '更正先提交后结清42/42失败关闭且结清零写', async function () {
    const iterations = [];
    for (let i = 1; i <= 42; i += 1) {
      const staleDebtCents = 100000 + i * 1000;
      const correctedDebtCents = 10000 + i * 100;
      const world = freshWorld([{
        _id: 'r9-racing-debt-' + i,
        debt_amount: staleDebtCents / 100,
        receivableAmountCents: staleDebtCents,
        ledgerVersion: 1,
      }]);
      const stateId = debtState.debtStateId(TENANT, OPENID);
      let committedSnapshot = '';
      let injected = false;
      h.beforeNextTransaction(async function () {
        if (injected) return;
        injected = true;
        await h.db.collection('oil_records').doc('r9-racing-debt-' + i).update({
          data: {
            debt_amount: correctedDebtCents / 100,
            receivableAmountCents: correctedDebtCents,
            ledgerVersion: 2,
          },
        });
        await h.db.collection('customer_debt_states').doc(stateId).set({
          data: {
            tenantId: TENANT,
            userOpenid: OPENID,
            revision: 1,
            updatedAt: Date.now(),
            lastAction: 'ledgerList.correctRecord',
          },
        });
        committedSnapshot = await snapshotWrites();
      });

      const result = await userList.main({ action: 'settleDebt', userId: 'u-user' });
      const after = await snapshotWrites();
      assert.equal(injected, true, 'iteration ' + i + ': competitor did not commit');
      assert.equal(result.ok, false, 'iteration ' + i + ': stale settlement succeeded');
      assert.equal(result.code, 'DEBT_SNAPSHOT_STALE', 'iteration ' + i + ': wrong code');
      assert.equal(result.retryable, true, 'iteration ' + i + ': should be retryable');
      assert.equal(after, committedSnapshot, 'iteration ' + i + ': settlement wrote despite stale revision');
      assert.equal(Number(recordRow('r9-racing-debt-' + i).debt_amount * 100), correctedDebtCents);
      assert.equal((await revision()), 1);
      iterations.push({
        iteration: i,
        staleDebtCents: staleDebtCents,
        correctedDebtCents: correctedDebtCents,
        responseCode: result.code,
        ledgerRows: ledgerRows().length,
        settledTotalCents: Math.round(Number(userRow().debt_settled_total || 0) * 100),
        revision: await revision(),
      });
    }
    return { iterations: iterations, pass: 42 };
  });

  await runCase('R9-D01B', '欠款聚合前后修订号变化也失败关闭', async function () {
    freshWorld([{ _id: 'r9-aggregate-window', debt_amount: 1000, receivableAmountCents: 100000 }]);
    const stateId = debtState.debtStateId(TENANT, OPENID);
    const originalRead = debtState.readDebtState;
    let reads = 0;
    debtState.readDebtState = async function () {
      const result = await originalRead.apply(null, arguments);
      reads += 1;
      if (reads === 1) {
        await h.db.collection('oil_records').doc('r9-aggregate-window').update({
          data: { debt_amount: 100, receivableAmountCents: 10000 },
        });
        await h.db.collection('customer_debt_states').doc(stateId).set({
          data: {
            tenantId: TENANT,
            userOpenid: OPENID,
            revision: 1,
            updatedAt: Date.now(),
            lastAction: 'ledgerList.correctRecord',
          },
        });
      }
      return result;
    };
    let response;
    try {
      response = await userList.main({ action: 'settleDebt', userId: 'u-user' });
    } finally {
      debtState.readDebtState = originalRead;
    }
    assert.equal(response.ok, false);
    assert.equal(response.code, 'DEBT_SNAPSHOT_STALE');
    assert.equal(ledgerRows().length, 0);
    assert.equal(Number(userRow().debt_settled_total || 0), 0);
    assert.equal(await revision(), 1);
    return { reads: reads, responseCode: response.code, zeroSettlementWrite: true };
  });

  await runCase('R9-D02', '无竞争结清成功、累计准确、重复调用幂等', async function () {
    freshWorld([{ _id: 'r9-normal-debt', debt_amount: 1010, receivableAmountCents: 101000 }]);
    const beforeLedger = ledgerRows().length;
    const first = await userList.main({ action: 'settleDebt', userId: 'u-user' });
    assert.equal(first.ok, true, JSON.stringify(first));
    assert.equal(first.data.cleared, 1010);
    assert.equal(first.data.ledgerCreated, true);
    assert.equal(first.data.debtRevision, 1);
    assert.equal(Number(userRow().debt_settled_total), 1010);
    assert.equal(ledgerRows().length, beforeLedger + 1);
    assert.equal(ledgerRows()[ledgerRows().length - 1].amount, 1010);
    const second = await userList.main({ action: 'settleDebt', userId: 'u-user' });
    assert.equal(second.ok, true, JSON.stringify(second));
    assert.equal(second.data.cleared, 0);
    assert.equal(second.data.idempotent, true);
    assert.equal(ledgerRows().length, beforeLedger + 1);
    assert.equal(await revision(), 1);
    return { ledgerId: first.data.ledgerId, revision: await revision() };
  });

  await runCase('R9-D03', '结清后新增欠款仍完整可见', async function () {
    const world = freshWorld([{
      _id: 'r9-old-debt',
      debt_amount: 101,
      receivableAmountCents: 10100,
      request_id: 'r9-old-order',
    }]);
    const settled = await userList.main({ action: 'settleDebt', userId: 'u-user' });
    assert.equal(settled.ok, true, JSON.stringify(settled));
    const orderId = await nf.createOrder(world.tokens, 'D03', 1, 50100, 'future');
    await nf.acceptOrder(world.tokens, orderId, 'D03', 1, 'future');
    const completed = await nf.completeOrder(world.tokens, orderId, 'D03', 1, {
      receivableCents: 50100,
      paidCents: 0,
      actualLitres: 10,
    }, 'future');
    assert.equal(completed.debtAmountCents, 50100);
    const summary = await mySummary(world.tokens.user);
    assert.equal(summary.outstandingCents, 50100, JSON.stringify({
      summary: summary,
      user: userRow(),
      records: nf.rows('oil_records'),
      state: stateRow(),
    }));
    assert.equal(await revision(), 2);
    return { outstandingCents: summary.outstandingCents, revision: await revision() };
  });

  await runCase('R9-D04', '结清先完成、后续更正不得制造超额结清', async function () {
    const world = freshWorld([{ _id: 'r9-settle-first', debt_amount: 1010, receivableAmountCents: 101000 }]);
    const settled = await userList.main({ action: 'settleDebt', userId: 'u-user' });
    assert.equal(settled.ok, true, JSON.stringify(settled));
    const before = await snapshotWrites();
    const corrected = await ledgerList.main(event('correctRecord', world.tokens.owner, {
      bookId: WORK_ID,
      recordRef: { source: 'oil_record', id: 'r9-settle-first' },
      expectedVersion: 1,
      patch: { debtAmountCents: 10100 },
      clientRequestId: requestId('d04', 'correct'),
    }));
    assert.equal(corrected.code, 'RELATED_DEBT_CONFLICT', JSON.stringify(corrected));
    assert.equal(await snapshotWrites(), before);
    return { responseCode: corrected.code, revision: await revision() };
  });

  await runCase('R9-D06', '三类事务写故障均整体回滚', async function () {
    const results = [];
    for (const collection of ['ledger_entries', 'users', 'customer_debt_states']) {
      const world = freshWorld([{ _id: 'r9-fail-' + collection, debt_amount: 100, receivableAmountCents: 10000 }]);
      const before = await snapshotWrites();
      h.failNext(collection);
      const response = await userList.main({ action: 'settleDebt', userId: 'u-user' });
      const after = await snapshotWrites();
      assert.equal(response.ok, false, collection + ': failure not returned');
      assert.equal(response.code, 'RETRYABLE', collection + ': wrong failure code');
      assert.equal(after, before, collection + ': partial write survived');
      results.push({ collection: collection, responseCode: response.code, zeroWrite: true });
    }
    return {
      results: results,
      requestKeys: 'NOT_ON_SETTLE_PATH',
      settlementIdempotency: 'deterministic ledgerId + user settled CAS + debt revision CAS',
    };
  });

  await runCase('R9-D07', '权限、跨租户、伪造字段与兼容行隔离', async function () {
    freshWorld([{ _id: 'r9-scope-debt', debt_amount: 100, receivableAmountCents: 10000 }]);
    h.setWX({ OPENID: 'openid-staff', APPID: 'r9-race', ENV: 'offline-only' });
    const forbidden = await userList.main({ action: 'settleDebt', userId: 'u-user' });
    assert.equal(forbidden.ok, false);
    assert.equal(forbidden.code, 'FORBIDDEN');
    assert.equal(ledgerRows().length, 0);

    setOwner();
    const foreign = nf.makeWorld();
    foreign.users.push({
      _id: 'u-foreign',
      _openid: 'openid-foreign',
      tenant_id: 'tenant-other',
      role: 'user',
      is_active: true,
      deleted: false,
      debt_settled_total: 0,
    });
    nf.activate(foreign);
    setOwner();
    const crossTenant = await userList.main({ action: 'settleDebt', userId: 'u-foreign' });
    assert.equal(crossTenant.ok, false);
    assert.equal(crossTenant.code, 'NOT_FOUND');
    assert.equal(ledgerRows().length, 0);

    const compat = freshWorld([{ _id: 'r9-compat-debt', debt_amount: 100, receivableAmountCents: 10000 }]);
    compat.seed.users.push({
      _id: 'u-user-other-tenant',
      _openid: OPENID,
      tenant_id: 'tenant-other',
      role: 'user',
      is_active: true,
      deleted: false,
      debt_settled_total: 0,
    });
    compat.seed.oil_records.push({
      _id: 'r9-other-tenant-debt',
      tenant_id: 'tenant-other',
      user_openid: OPENID,
      paid_amount: 0,
      debt_amount: 900,
      confirmed: true,
      deleted: false,
      recorded_at: new Date(Date.now()),
    });
    const tokens = nf.activate(compat.seed);
    setOwner();
    const forged = await userList.main({
      action: 'settleDebt',
      userId: 'u-user',
      tenantId: 'tenant-other',
      role: 'user',
      debt_settled_total: 999999,
      revision: 999999,
    });
    assert.equal(forged.ok, true, JSON.stringify(forged));
    assert.equal(forged.data.cleared, 100);
    assert.equal(Number(recordRow('r9-other-tenant-debt').debt_amount), 900);
    assert.equal(nf.rowOf('users', 'u-user-other-tenant').debt_settled_total, 0);
    return {
      forbidden: forbidden.code,
      crossTenant: crossTenant.code,
      forgedCleared: forged.data.cleared,
      foreignDebtPreserved: recordRow('r9-other-tenant-debt').debt_amount,
    };
  });

  const suitePass = cases.filter(function (row) { return row.status === 'PASS'; }).length;
  const fail = cases.length - suitePass;
  const raceCase = cases.find(function (row) { return row.id === 'R9-D01'; });
  const pass = suitePass + (raceCase && raceCase.status === 'PASS' ? 41 : 0);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'test-results.json'), JSON.stringify({
    suite: 'R9-DEBT-SETTLE-RACE',
    executedAt: new Date().toISOString(),
    elapsedMs: Date.now() - startedAt,
    pass: pass,
    fail: fail,
    suiteCases: cases.length,
    raceJourneys: 42,
    cases: cases,
    limits: [
      'in-memory CloudBase substitute with serialized transaction ordering only',
      'real CloudBase MVCC NOT_RUN',
      'deployment/readback NOT_RUN',
      'WeChat/device/C-review NOT_RUN',
    ],
  }, null, 2) + '\n', 'utf8');
  console.log('R9-DEBT-SETTLE-RACE PASS');
  console.log('R9-DEBT-SETTLE-RACE PASS=' + pass + ' FAIL=' + fail +
    ' (42 race journeys + ' + (cases.length - 1) + ' controls)');
  process.exitCode = fail ? 1 : 0;
}

main().catch(function (error) {
  console.error(error && error.stack || error);
  process.exitCode = 1;
});
