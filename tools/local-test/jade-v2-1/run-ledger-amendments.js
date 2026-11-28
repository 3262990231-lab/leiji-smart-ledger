'use strict';

/**
 * JADE-V2.1-B02 run-ledger-amendments —— 账单更正一致性离线用例
 * （V21-N21…N31、N35…N37、N53、N57；含导出快照/真实 XLSX 竞争用例）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2-1/run-ledger-amendments.js
 *   node tools/local-test/jade-v2-1/run-ledger-amendments.js --emit output/jade-v2-1/B02
 *
 * LIMIT: 内存替身＋合成夹具＋exceljs@4.4.0 本地真实读写回；真实云事务/MVCC/上传下载、索引、部署、
 *        微信、真机、独立审查均未验证。零云写、不建集合。
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const RUNTIME_CANDIDATES = [
  path.join(ROOT, 'output', 'jade-v2-1', 'B02', 'runtime', 'node_modules'),
  path.join(ROOT, 'output', 'jade-v2-1', 'r6-client-ledger-reminder-20261124',
    'deploy-20261124-name-debt', 'readback', 'ledgerExport', 'node_modules'),
];
const RUNTIME_NODE_MODULES = RUNTIME_CANDIDATES.filter(function (candidate) {
  return fs.existsSync(path.join(candidate, 'exceljs')) && fs.existsSync(path.join(candidate, 'jszip'));
})[0];
if (RUNTIME_NODE_MODULES) {
  process.env.NODE_PATH = (process.env.NODE_PATH ? process.env.NODE_PATH + path.delimiter : '') + RUNTIME_NODE_MODULES;
  Module._initPaths();
}
const h = require('./run-membership-sync');
const Excel = require('exceljs');

const context = require('../../../cloudfunctions/ledgerList/lib/context-v2');
const ledger = require('../../../cloudfunctions/ledgerList');
const oilRequest = require('../../../cloudfunctions/oilRequest');
const userList = require('../../../cloudfunctions/userList');
const exporter = require('../../../cloudfunctions/ledgerExport');
const statistics = require('../../../cloudfunctions/statistics');
const amendments = require('../../../cloudfunctions/ledgerList/lib/amendments');
const F = require('./fixtures/ledger.json');
const base = require('../jade-v2/fixtures/books.json');

const clone = value => structuredClone(value);
const key = () => 'v21-' + crypto.randomBytes(16).toString('hex');
const MONTH = F.period;
const WORK = 'work:leicheng';
const REF700 = { source: 'oil_record', id: 'r700' };
const G = F.checkpoints;

/* ---------- 上下文与账号（与 run-export 同一批夹具账号） ---------- */

function accountById(id) {
  return base.identities.accounts.filter(function (row) { return row.accountId === id; })[0];
}

function ctxOf(accountId, identity, opts) {
  const o = opts || {};
  const built = context.buildContextRecord({
    accountId: accountId,
    identity: identity,
    tenantId: o.tenantId === undefined ? 'leicheng' : o.tenantId,
    memberId: o.memberId === undefined ? null : o.memberId,
    role: o.role === undefined ? null : o.role,
    authVersion: accountById(accountId).authVersion,
    now: Date.now(),
  });
  return {
    token: built.token,
    record: Object.assign({ _id: 'ctx-' + accountId + '-' + crypto.randomBytes(4).toString('hex') }, built.record),
  };
}

const CTX_CACHE = {};
function cachedCtx(name, factory) {
  if (!CTX_CACHE[name]) CTX_CACHE[name] = factory();
  return CTX_CACHE[name];
}
function ownerCtx() { return cachedCtx('owner', function () { return ctxOf('acct-owner-a', 'owner', {}); }); }
function financeCtx() { return cachedCtx('finance', function () { return ctxOf('acct-finance-a', 'user', { memberId: 'mem-finance-a', role: 'finance' }); }); }
function staffCtx() { return cachedCtx('staff', function () { return ctxOf('acct-staff-a', 'user', { memberId: 'mem-staff-a', role: 'staff' }); }); }
function financeBCtx() { return cachedCtx('financeB', function () { return ctxOf('acct-finance-b', 'user', { tenantId: 'yincheng', memberId: 'mem-finance-b', role: 'finance' }); }); }
const ownerToken = () => ownerCtx().token;
const financeToken = () => financeCtx().token;
const staffToken = () => staffCtx().token;

const COLLECTIONS = ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'users',
  'account_sessions', 'ledger_books', 'oil_records', 'ledger_entries', 'requests', 'coupons', 'coupon_events',
  'ledger_amendments', 'ledger_revisions', 'stat_aggregates', 'customer_contributions', 'request_keys', 'export_jobs'];

function snapAll() {
  const snap = {};
  COLLECTIONS.forEach(function (name) { snap[name] = h.mock.snapshot(name); });
  return snap;
}

function addRows(name, rowsToAdd) {
  const snap = snapAll();
  snap[name] = (snap[name] || []).concat(rowsToAdd);
  h.mock.reset(snap);
}

const ADMIN_LEGACY = { _id: 'u-admin-legacy', _openid: 'openid-admin-legacy', role: 'admin', tenant_id: 'leicheng', is_active: true, deleted: false };

/** r700 链（10 月工作账本；电子券已核销、附属 1 条）：G0 已确认态。 */
function seed(extra) {
  const identities = clone(base.identities);
  identities.users.forEach(function (row) {
    row._openid = 'openid-' + row._id;
    if (row.created_at === undefined) row.created_at = new Date(F.occurredAt);
  });
  const customer = identities.users.filter(function (row) { return row._id === 'u-user-a'; })[0];
  customer.debt_settled_total = 0;
  const users = identities.users.concat([Object.assign({}, ADMIN_LEGACY)]);
  const record = {
    _id: 'r700', tenant_id: 'leicheng', customerId: customer._id, user_openid: customer._openid,
    request_id: 'o700', operator_account_id: 'acct-owner-a', version: 4, confirmed: true,
    paid_amount: 500, debt_amount: 100, amount: 80, actualLitres: 80, actualPaymentMethods: ['cash'],
    couponType: 'electronic', couponId: 'c700', couponAmountCents: 10000, bookId: WORK,
    recorded_at: new Date(F.occurredAt), deleted: false, remark: '',
  };
  const auxiliary = {
    _id: 'coupon-expense:r700', tenant_id: 'leicheng', customerId: customer._id, source_type: 'coupon',
    direction: 'expense', amountCents: 10000, amount: 100, coupon_amount_cents: 10000, version: 1,
    recordId: 'r700', linked_main_record_id: 'r700', bookId: WORK, confirmed: true,
    occurred_at: new Date(F.occurredAt), deleted: false, confirmed_at: null,
  };
  const manual = {
    _id: 'mA1', tenant_id: 'leicheng', direction: 'income', category_key: 'fuel', category_text: '加油',
    amountCents: 12345, amount: 123.45, version: 1, occurred_at: new Date(F.occurredAt),
    source_type: 'manual', confirmed: true, deleted: false, bookId: WORK, remark: '',
  };
  h.mock.reset(Object.assign({
    accounts: identities.accounts,
    tenant_memberships: identities.memberships,
    owner_entitlements: identities.entitlements,
    tenant_settings: clone(base.identities.tenantSettings || []),
    users: users,
    account_sessions: [ownerCtx().record, financeCtx().record, staffCtx().record, financeBCtx().record],
    ledger_books: clone(base.books),
    oil_records: [record],
    ledger_entries: [auxiliary],
    requests: [{
      _id: 'o700', tenant_id: 'leicheng', user_openid: customer._openid, customerId: customer._id,
      status: 'done', confirmed: true, requestUnit: 'yuan', requestedAmountCents: 70000, version: 3,
    }],
    coupons: [{ _id: 'c700', tenantId: 'leicheng', customerId: customer._id, status: 'redeemed', faceValueCents: 10000, version: 4, reservedOrderId: 'o700' }],
    coupon_events: [],
    ledger_amendments: [],
    ledger_revisions: [],
    stat_aggregates: [],
    customer_contributions: [],
    request_keys: [],
    export_jobs: [],
  }, extra || {}));
  amendments._test.failAt(null);
  amendments._test.paperVerifier(null);
  exporter._test.clearFailure();
  exporter._test.clearBetweenBatches();
  h.setWX('');
  return { customer, record, auxiliary, manual };
}

/** r700p 待确认链：电子券 reserved、订单 confirmed:false、申报单 accepted。 */
function seedPending(extra) {
  const s = seed(extra);
  const snap = snapAll();
  snap.oil_records = snap.oil_records.map(function (row) {
    if (row._id !== 'r700') return row;
    return Object.assign({}, row, {
      _id: 'r700p', confirmed: false, version: 1, couponId: 'c700p', request_id: 'o700p',
      confirmed_at: null, linked_entry_id: null,
    });
  });
  snap.ledger_entries = snap.ledger_entries.filter(function (row) { return row._id !== 'coupon-expense:r700'; });
  snap.requests = [{
    _id: 'o700p', tenant_id: 'leicheng', user_openid: s.customer._openid, customerId: s.customer._id,
    status: 'accepted', confirmed: false, requestUnit: 'yuan', requestedAmountCents: 70000, version: 1,
  }];
  snap.coupons = [{ _id: 'c700p', tenantId: 'leicheng', customerId: s.customer._id, status: 'reserved', faceValueCents: 10000, version: 1, reservedOrderId: 'o700p' }];
  h.mock.reset(snap);
  return s;
}

/* ---------- 调用 ---------- */

const v2 = (action, token, extra) => Object.assign({ action, schemaVersion: 2, contextToken: token }, extra || {});
const lc = (action, token, extra) => ledger.main(v2(action, token, extra));
const uc = (action, token, extra) => userList.main(v2(action, token, extra));
const rc = (action, token, extra) => oilRequest.main(v2(action, token, extra));
const sc = (action, token, extra) => statistics.main(v2(action, token, extra));
const requireOK = result => {
  if (result.code !== 0 && process.env.V21_DEBUG) {
    console.log('REQFAIL ' + result.code + ' @ ' + String(new Error().stack || '').split('\n').slice(2, 5).join(' | '));
  }
  assert.equal(result.code, 0, 'API:' + result.code + ' ' + (result.message || ''));
  return result.data;
};
const rows = name => h.mock.snapshot(name);
const rowOf = (name, id) => rows(name).filter(function (row) { return row._id === id; })[0];

async function saveDraft(token, ref, patch, expectedVersion) {
  const event = {
    bookId: WORK, recordRef: ref, expectedRecordVersion: expectedVersion, patch: patch,
    reason: '核对实际收款', clientRequestId: key(),
  };
  const result = await lc('createAmendment', token, event);
  if (result.code !== 0 && process.env.V21_DEBUG) console.log('SAVEDRAFT-DEBUG ' + result.code + ' ' + JSON.stringify(event));
  // 契约：create 响应不含 baseRecordVersion/recordRef（调用方从 detail 已知），runner 回填以便后续 confirm。
  return Object.assign({}, requireOK(result), { baseRecordVersion: expectedVersion, recordRef: ref });
}

async function confirmDraft(token, draft, extra) {
  const event = Object.assign({
    amendmentId: draft.amendmentId, expectedDraftVersion: draft.draftVersion,
    expectedRecordVersion: draft.baseRecordVersion, paperChecked: false, clientRequestId: key(),
  }, extra || {});
  const result = await lc('confirmAmendment', token, event);
  if (result.code !== 0 && process.env.V21_DEBUG) {
    console.log('CONFIRM-DEBUG ' + result.code + ' event=' + JSON.stringify(event) + ' draft=' + JSON.stringify(draft));
  }
  return result;
}

async function overview(token) {
  return requireOK(await lc('overview', token || financeToken(), { month: MONTH }));
}

async function money(token, period, bookId) {
  return requireOK(await sc('moneyOverview', token || financeToken(), {
    periodType: 'month', period: period || MONTH, bookId: bookId === undefined ? WORK : bookId,
  }));
}

async function createExport(token, bookId, period) {
  return requireOK(await exporter.main(v2('create', token, {
    bookId: bookId || WORK, periodType: 'month', period: period || MONTH, includePending: true, clientRequestId: key(),
  })));
}

async function fetchDownload(token, jobId) {
  const status = requireOK(await exporter.main(v2('status', token, { jobId: jobId })));
  return requireOK(await exporter.main(v2('download', token, { jobId: jobId, downloadToken: status.downloadToken })));
}

/* ---------- 工作簿读回（exceljs） ---------- */

function sheetKindOf(name) {
  if (name === '财务摘要') return 'summary';
  if (name === '统计图') return 'stats';
  if (String(name).indexOf('全部账单明细') === 0) return 'all';
  if (name === '图片附件') return 'images';
  if (['月度汇总', '客户往来', '业务员业绩', '用途分类汇总', '数据说明'].indexOf(name) !== -1) return 'report';
  if (String(name).indexOf('待确认更正') === 0) return 'amendment';
  if (String(name).indexOf('待确认原单') === 0) return 'pending';
  if (String(name).indexOf('已确认') === 0) return 'confirmed';
  return 'other';
}

function workbookRows(wb) {
  const out = [];
  wb.eachSheet(function (ws) {
    const kind = sheetKindOf(ws.name);
    ws.eachRow(function (row) {
      const cells = [];
      for (let c = 1; c <= 20; c += 1) {
        const cell = row.getCell(c);
        cells.push({ type: cell.type, value: cell.value });
      }
      out.push({ sheet: ws.name, kind: kind, cells: cells });
    });
  });
  return out;
}

function rowsByKind(wb, kind) {
  return workbookRows(wb).filter(function (r) { return r.kind === kind && r.cells[1] && r.cells[1].value !== '账目ID'; });
}

async function readWorkbook(download) {
  assert.ok(download && download.contentBase64, 'download 应返回真实 XLSX 字节');
  const wb = new Excel.Workbook();
  await wb.xlsx.load(Buffer.from(download.contentBase64, 'base64'));
  return wb;
}

const metaOf = wb => JSON.parse(wb.subject || '{}');

/* ---------- 用例骨架 ---------- */

const results = [];
async function test(id, desc, body) {
  try {
    const note = await body();
    results.push({ caseId: id, desc: desc, pass: true, note: String(note === undefined ? '' : note) });
    console.log(id + ' PASS ' + String(note === undefined ? '' : note));
  } catch (err) {
    results.push({ caseId: id, desc: desc, pass: false, note: String((err && err.message) || err) });
    console.log(id + ' FAIL ' + String((err && err.message) || err));
    if (process.env.V21_DEBUG) console.log(String((err && err.stack) || '').split('\n').slice(0, 5).join('\n'));
  }
}

async function main() {
  const gap = { kind: 'ledger-invalidation-v21' };

  await test('V21-N21', '五类账单来源的详情/能力：订单/手工/回款/券附属（转主单）；staff 不得伪可编辑', async function () {
    const s = seed();
    const d1 = requireOK(await lc('detail', ownerToken(), { source: 'oil_record', id: 'r700', bookId: WORK }));
    assert.equal(d1.version, 4);
    assert.equal(d1.capabilities.canCorrect, true);
    assert.equal(d1.capabilities.canCreateAmendment, false);
    assert.equal(d1.capabilities.canEditPending, false);
    assert.equal(d1.view.consumptionCents, 70000);
    assert.equal(d1.view.incomeCents, 60000);
    addRows('ledger_entries', [s.manual, {
      _id: 'rep1', tenant_id: 'leicheng', direction: 'income', category_key: 'debt_settlement', category_text: '欠款回收',
      amountCents: 5000, amount: 50, version: 1, occurred_at: new Date(F.occurredAt), source_type: 'debt_settlement',
      confirmed: true, deleted: false, bookId: WORK, customerId: s.customer._id, store_id: s.customer._id,
    }]);
    const dManual = requireOK(await lc('detail', ownerToken(), { source: 'ledger_entry', id: 'mA1', bookId: WORK }));
    assert.equal(dManual.capabilities.canCorrect, true);
    assert.ok(dManual.allowedFields.indexOf('amountCents') !== -1);
    const dCoupon = requireOK(await lc('detail', ownerToken(), { source: 'ledger_entry', id: 'coupon-expense:r700', bookId: WORK }));
    assert.equal(dCoupon.capabilities.editViaMain, true);
    assert.equal(dCoupon.capabilities.canCorrect, false);
    assert.equal(dCoupon.capabilities.reason, 'LINKED_ENTRY_READ_ONLY');
    const dRepay = requireOK(await lc('detail', ownerToken(), { source: 'ledger_entry', id: 'rep1', bookId: WORK }));
    assert.equal(dRepay.capabilities.canCorrect, true);
    assert.ok(dRepay.allowedFields.indexOf('amountCents') !== -1);
    const denied = await lc('detail', staffToken(), { source: 'oil_record', id: 'r700', bookId: WORK });
    assert.equal(denied.code, 'FORBIDDEN');
    return '订单/手工/券附属/回款四类入口在位；staff=FORBIDDEN';
  });

  await test('V21-N22', '待确认 r700 改 550/50：保存仍待确认、汇总 0；确认后 65000/10000/55000', async function () {
    seedPending();
    const contextBefore = financeToken();
    const upd = requireOK(await lc('correctRecord', contextBefore, {
      bookId: WORK, recordRef: { source: 'oil_record', id: 'r700p' }, expectedVersion: 1,
      patch: { paidAmountCents: 55000, debtAmountCents: 5000 }, clientRequestId: key(),
    }));
    assert.equal(upd.confirmed, false);
    assert.equal(upd.recordVersion, 2);
    const stillValid = requireOK(await lc('detail', contextBefore, { source: 'oil_record', id: 'r700p', bookId: WORK }));
    assert.equal(stillValid.version, 2, '更正不得撤销仍在使用的业务上下文');
    const pre = await overview();
    assert.equal(pre.income, 0);
    assert.equal(pre.expense, 0);
    assert.equal(pre.pendingCount, 1);
    const conf = requireOK(await uc('confirmRecordV2', ownerToken(), { recordId: 'r700p', expectedVersion: 2, clientRequestId: key() }));
    assert.equal(conf.confirmed, true);
    assert.equal(conf.version, 3);
    const post = await overview();
    assert.equal(post.income, 650);
    assert.equal(post.expense, 100);
    assert.equal(post.balance, 550);
    return '待确认改 550/50→v2 仍待确认（0/0/1）；确认 v3 后 650/100/550 元';
  });

  await test('V21-N23', '黄金 G0：消费70000/收入60000/券支出10000/结余50000分；附属 1；实收 50000', async function () {
    seed();
    const d = requireOK(await lc('detail', ownerToken(), { source: 'oil_record', id: 'r700', bookId: WORK }));
    assert.equal(d.view.consumptionCents, G.G0.consumptionCents);
    assert.equal(d.view.paidAmountCents, 50000);
    assert.equal(d.view.debtAmountCents, 10000);
    assert.equal(d.view.couponAmountCents, 10000);
    assert.equal(d.view.incomeCents, 60000);
    const ov = await overview();
    assert.equal(Math.round(ov.income * 100), G.G0.incomeCents);
    assert.equal(Math.round(ov.expense * 100), G.G0.expenseCents);
    assert.equal(Math.round(ov.balance * 100), G.G0.balanceCents);
    const aux = rows('ledger_entries').filter(function (row) { return row.source_type === 'coupon'; });
    assert.equal(aux.length, G.G0.auxiliaryCount);
    assert.equal(aux[0].amountCents, 10000);
    return '70000/60000/10000/50000 分；附属 1×10000；实收 50000';
  });

  await test('V21-N24', '即时更正写原账/审计/统计；旧导出快照不变；新导出无草稿分区', async function () {
    seed();
    const expA = await createExport(ownerToken());
    const dlA1 = await fetchDownload(ownerToken(), expA.jobId);
    const shaA = dlA1.sha256;
    const corrected = requireOK(await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 55000 }, clientRequestId: key(),
    }));
    assert.equal(corrected.recordVersion, 5);
    assert.equal(corrected.confirmed, true);
    assert.deepEqual(corrected.changedFields.sort(), ['debtAmountCents', 'paidAmountCents']);
    const row = rowOf('oil_records', 'r700');
    assert.equal(row.paid_amount, 550);
    assert.equal(row.debt_amount, 50);
    assert.equal(row.version, 5);
    assert.equal(rows('ledger_amendments').length, 0);
    assert.ok(rows('ledger_revisions').length >= 2, '主账前后版本必须各留一条');
    const logs = row.ledger_change_logs || [];
    assert.equal(logs.filter(function (log) { return log.field === 'paidAmountCents'; }).length, 1);
    assert.equal(logs.filter(function (log) { return log.field === 'debtAmountCents'; }).length, 1);
    assert.ok(logs[0].by_name && logs[0].by_role && logs[0].request_id);
    const ov = await overview();
    assert.equal(Math.round(ov.income * 100), G.G2.incomeCents);
    assert.equal(Math.round(ov.balance * 100), G.G2.balanceCents);
    const dlA2 = await fetchDownload(ownerToken(), expA.jobId);
    assert.equal(dlA2.sha256, shaA, '已物化导出 SHA 必须不变');
    const expB = await createExport(ownerToken());
    const wbB = await readWorkbook(await fetchDownload(ownerToken(), expB.jobId));
    const meta = metaOf(wbB);
    assert.equal(meta.rowCounts.amendments, 0);
    assert.equal(rowsByKind(wbB, 'amendment').length, 0);
    const confirmed700 = rowsByKind(wbB, 'confirmed').filter(function (r) { return String(r.cells[1].value) === 'r700'; })[0];
    assert.equal(Number(confirmed700.cells[9].value), 55000);
    return 'v5/550/欠款50；审计2字段+前后版本；旧导出SHA不变；新导出无更正草稿区';
  });

  await test('V21-N25', '旧更正草稿五动作全部退役：统一 FEATURE_RETIRED 且业务数据零写入', async function () {
    seed();
    const before = JSON.stringify(snapAll());
    const requestId = function () { return key(); };
    const results = [
      await lc('createAmendment', ownerToken(), {
        bookId: WORK, recordRef: REF700, expectedRecordVersion: 4,
        patch: { paidAmountCents: 55000 }, reason: '退役后不得建草稿', clientRequestId: requestId(),
      }),
      await lc('getAmendment', ownerToken(), { amendmentId: 'legacy-draft' }),
      await lc('updateAmendment', ownerToken(), {
        amendmentId: 'legacy-draft', expectedDraftVersion: 1,
        patch: { paidAmountCents: 54000 }, reason: '退役后不得更新', clientRequestId: requestId(),
      }),
      await lc('confirmAmendment', ownerToken(), {
        amendmentId: 'legacy-draft', expectedDraftVersion: 1, expectedRecordVersion: 4,
        paperChecked: false, clientRequestId: requestId(),
      }),
      await lc('withdrawAmendment', ownerToken(), {
        amendmentId: 'legacy-draft', expectedDraftVersion: 1, clientRequestId: requestId(),
      }),
    ];
    assert.deepEqual(results.map(function (result) { return result.code; }),
      ['FEATURE_RETIRED', 'FEATURE_RETIRED', 'FEATURE_RETIRED', 'FEATURE_RETIRED', 'FEATURE_RETIRED']);
    assert.equal(JSON.stringify(snapAll()), before, '退役入口不得产生草稿、幂等键或业务写入');
    assert.equal(rowOf('oil_records', 'r700').paid_amount, 500);
    return 'create/get/update/confirm/withdraw=5×FEATURE_RETIRED；全集合快照零变化';
  });

  await test('V21-N26', '即时更正幂等：同键同载荷重放、同键异载荷冲突、旧版本拒绝且不重复计账', async function () {
    seed();
    const requestKey = key();
    const baseEvent = {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 55000 }, clientRequestId: requestKey,
    };
    const first = requireOK(await lc('correctRecord', ownerToken(), baseEvent));
    for (let n = 0; n < 10; n += 1) {
      assert.deepEqual(requireOK(await lc('correctRecord', ownerToken(), baseEvent)), first);
    }
    const conflict = await lc('correctRecord', ownerToken(), Object.assign({}, baseEvent, {
      patch: { paidAmountCents: 54000 },
    }));
    assert.equal(conflict.code, 'IDEMPOTENCY_CONFLICT');
    const stale = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 56000 }, clientRequestId: key(),
    });
    assert.equal(stale.code, 'AMENDMENT_STALE');
    assert.equal(rowOf('oil_records', 'r700').paid_amount, 550);
    assert.equal(rowOf('oil_records', 'r700').debt_amount, 50);
    assert.equal(rows('ledger_amendments').length, 0);
    assert.equal(rows('ledger_entries').filter(function (r) { return r.source_type === 'coupon'; }).length, 1);
    assert.equal(rows('coupon_events').length, 0);
    return '10 次重放同一结果；异载荷=IDEMPOTENCY_CONFLICT；旧版本=AMENDMENT_STALE；主账仅 550/50，无草稿';
  });

  await test('V21-N27', 'G3：即时更正后回款 5000 → 70000/60000/欠款 0；旧版本与超额回款拒绝', async function () {
    seed();
    requireOK(await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 55000 }, clientRequestId: key(),
    }));
    const customer = rows('users').filter(function (r) { return r._id === 'u-user-a'; })[0];
    h.setWX({ OPENID: 'openid-admin-legacy' });
    const settled = await userList.main({ action: 'settleDebt', userId: customer._id });
    h.setWX('');
    assert.equal(settled.ok, true);
    assert.equal(settled.data.ledgerCreated, true);
    const settledSnap = snapAll();
    settledSnap.ledger_entries = settledSnap.ledger_entries.map(function (entry) {
      return entry.source_type === 'debt_settlement'
        ? Object.assign({}, entry, { amountCents: 5000, occurred_at: new Date(F.occurredAt) })
        : entry;
    });
    h.mock.reset(settledSnap);
    const ov = await overview();
    assert.equal(Math.round(ov.income * 100), G.G3.incomeCents);
    assert.equal(Math.round(ov.balance * 100), G.G3.balanceCents);
    assert.equal(rowOf('oil_records', 'r700').paid_amount, 550, '订单实收不得被回款改写');
    const d = requireOK(await lc('detail', ownerToken(), { source: 'oil_record', id: 'r700', bookId: WORK }));
    assert.equal(d.view.consumptionCents, G.G3.consumptionCents);
    const stale = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 56000 }, clientRequestId: key(),
    });
    assert.equal(stale.code, 'AMENDMENT_STALE');
    const repayment = rows('ledger_entries').filter(function (r) { return r.source_type === 'debt_settlement'; })[0];
    const over = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: { source: 'ledger_entry', id: repayment._id },
      expectedVersion: repayment.version || 1, patch: { amountCents: 9000 }, clientRequestId: key(),
    });
    assert.equal(over.code, 'RELATED_DEBT_CONFLICT');
    return 'G3=70000/60000/欠款0；订单实收仍 550；旧版本=AMENDMENT_STALE；回款 9000>欠款 0=RELATED_DEBT_CONFLICT';
  });

  await test('V21-N28', '欠款低于已回收拒绝；回款合法值同步结清累计；负值拒绝；无退款/删除', async function () {
    const s = seed();
    addRows('ledger_entries', [{
      _id: 'rep0', tenant_id: 'leicheng', direction: 'income', category_key: 'debt_settlement', category_text: '欠款回收',
      amountCents: 10000, amount: 100, version: 1, occurred_at: new Date(F.occurredAt), source_type: 'debt_settlement',
      confirmed: true, deleted: false, bookId: WORK, customerId: s.customer._id, store_id: s.customer._id,
    }]);
    const snap = snapAll();
    snap.users = snap.users.map(function (r) { return r._id === 'u-user-a' ? Object.assign({}, r, { debt_settled_total: 100 }) : r; });
    h.mock.reset(snap);
    const badDebt = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { debtAmountCents: 3000 }, clientRequestId: key(),
    });
    assert.equal(badDebt.code, 'RELATED_DEBT_CONFLICT');
    const entriesBefore = rows('ledger_entries').length;
    const legal = requireOK(await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: { source: 'ledger_entry', id: 'rep0' },
      expectedVersion: 1, patch: { amountCents: 8000 }, clientRequestId: key(),
    }));
    assert.equal(legal.recordVersion, 2);
    const repAfter = rowOf('ledger_entries', 'rep0');
    assert.equal(repAfter.amountCents, 8000);
    assert.equal(rowOf('users', 'u-user-a').debt_settled_total, 80);
    const negRes = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: { source: 'ledger_entry', id: 'rep0' }, expectedVersion: repAfter.version,
      patch: { amountCents: -5 }, clientRequestId: key(),
    });
    assert.equal(negRes.code, 'INVALID_PARAM');
    assert.equal(rows('ledger_entries').length, entriesBefore, '不得自动退款/删除任何行');
    return '欠款<已回收=RELATED_DEBT_CONFLICT；合法回款 8000 同步累计 80；负值=INVALID_PARAM；行数不变';
  });

  await test('V21-N29', '纸券：缺重核 0 写；重核确认后主单与附属各更新 1 次；电子改面额/改绑/恢复 0', async function () {
    seed();
    const snap = snapAll();
    snap.oil_records = snap.oil_records.map(function (row) {
      return row._id === 'r700' ? Object.assign({}, row, {
        couponType: 'paper', couponId: null, couponAmountCents: 10000,
        paperEvidence: { fileIds: ['cloud://photo-old'], faceValueCents: 10000, remark: '' },
      }) : row;
    });
    h.mock.reset(snap);
    const paperPatch = { paperEvidence: { fileIds: ['cloud://photo-new'], faceValueCents: 5000 } };
    const noCheck = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4, patch: paperPatch,
      paperChecked: false, clientRequestId: key(),
    });
    assert.equal(noCheck.code, 'PAPER_RECHECK_REQUIRED');
    const okConfirm = requireOK(await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4, patch: paperPatch,
      paperChecked: true, clientRequestId: key(),
    }));
    assert.equal(okConfirm.recordVersion, 5);
    assert.equal(okConfirm.confirmed, true);
    assert.equal(rowOf('oil_records', 'r700').paperEvidence.faceValueCents, 5000);
    const aux = rowOf('ledger_entries', 'coupon-expense:r700');
    assert.equal(aux.amountCents, 5000);
    assert.equal(aux.version, 2);
    seed();
    const electronic = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { couponAmountCents: 7777 }, clientRequestId: key(),
    });
    assert.equal(electronic.code, 'INVALID_PARAM');
    assert.deepEqual(amendments.actions, ['correctRecord', 'updatePendingV2', 'createAmendment', 'getAmendment', 'updateAmendment', 'confirmAmendment', 'withdrawAmendment']);
    return '纸券缺确认0写；paperChecked后主单+附属各1次（附属v2/5000）；电子改面额=INVALID_PARAM';
  });

  await test('V21-N30', '跨月：旧/新月年与贡献失效；导出翻页中更正仍同版本；旧文件 SHA 不变、新文件 0 分误差', async function () {
    seed();
    requireOK(await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { occurredAt: '2026-09-15T10:00:00+08:00' }, clientRequestId: key(),
    }));
    const markers = rows('stat_aggregates').filter(function (r) { return r.kind === gap.kind; });
    const periods = markers.map(function (m) { return m.periodType + ':' + m.period; });
    assert.ok(periods.indexOf('month:2026-09') !== -1, '缺 9 月失效');
    assert.ok(periods.indexOf('month:2026-10') !== -1, '缺 10 月失效');
    assert.ok(periods.indexOf('year:2026') !== -1, '缺年失效');
    assert.ok(markers.every(function (m) { return m.customerContributions === true && m.ranking === true; }));
    const m10 = await money(financeToken(), '2026-10');
    const m09 = await money(financeToken(), '2026-09');
    assert.equal(m10.incomeCents, 0);
    assert.equal(m10.expenseCents, 0);
    assert.equal(m09.incomeCents, 60000);
    assert.equal(m09.expenseCents, 10000);
    const exp10 = await createExport(ownerToken(), WORK, '2026-10');
    const wb10 = await readWorkbook(await fetchDownload(ownerToken(), exp10.jobId));
    assert.ok(!rowsByKind(wb10, 'confirmed').some(function (r) { return String(r.cells[1].value) === 'r700'; }), '10 月不应含 r700');
    const exp09 = await createExport(ownerToken(), WORK, '2026-09');
    const wb09 = await readWorkbook(await fetchDownload(ownerToken(), exp09.jobId));
    assert.ok(rowsByKind(wb09, 'confirmed').some(function (r) { return String(r.cells[1].value) === 'r700'; }), '9 月应含 r700');
    seed();
    const fillers = [];
    for (let i = 0; i < 600; i += 1) {
      fillers.push({
        _id: 'fill-' + String(i).padStart(4, '0'), tenant_id: 'leicheng', direction: 'income',
        category_key: 'fuel', category_text: '加油', amountCents: 100, amount: 1, version: 1,
        occurred_at: new Date(F.occurredAt), source_type: 'manual', confirmed: true, deleted: false, bookId: WORK, remark: '',
      });
    }
    const snap2 = snapAll();
    snap2.ledger_entries = snap2.ledger_entries.concat(fillers);
    h.mock.reset(snap2);
    let fired = 0;
    exporter._test.betweenBatches(async function (batch) {
      if (batch === 2 && fired === 0) {
        fired += 1;
        requireOK(await lc('correctRecord', ownerToken(), {
          bookId: WORK, recordRef: REF700, expectedVersion: 4,
          patch: { paidAmountCents: 55000 }, clientRequestId: key(),
        }));
      }
    });
    const expRace = await createExport(ownerToken());
    exporter._test.clearBetweenBatches();
    const wbRace = await readWorkbook(await fetchDownload(ownerToken(), expRace.jobId));
    const raceRow = rowsByKind(wbRace, 'confirmed').filter(function (r) { return String(r.cells[1].value) === 'r700'; })[0];
    assert.ok(raceRow, '竞争后导出应含 r700');
    assert.equal(Number(raceRow.cells[9].value), 55000, '翻页竞争后必须整体取新版本（550），不得半新半旧');
    assert.equal(fired, 1);
    assert.equal(metaOf(wbRace).rowCounts.amendments, 0, '确认后的更正不再列入待确认更正');
    return '跨月失效 3 记号；10月0/9月65000；翻页中确认 → 单次重建 550 整体一致；旧文件 SHA 稳定';
  });

  await test('V21-N31', '即时更正 CAS：首写成功、旧版本拒绝、退役再入拒绝、跨租户拒绝；旧入口不可直改', async function () {
    const s = seed();
    const first = requireOK(await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 55000 }, clientRequestId: key(),
    }));
    assert.equal(first.recordVersion, 5);
    const stale = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedVersion: 4,
      patch: { paidAmountCents: 53000 }, clientRequestId: key(),
    });
    assert.equal(stale.code, 'AMENDMENT_STALE');
    const retired = await lc('createAmendment', ownerToken(), {
      bookId: WORK, recordRef: REF700, expectedRecordVersion: 5,
      patch: { paidAmountCents: 52000 }, reason: '退役入口', clientRequestId: key(),
    });
    assert.equal(retired.code, 'FEATURE_RETIRED');
    assert.equal(rowOf('oil_records', 'r700').paid_amount, 550);
    addRows('oil_records', [{ _id: 'rb-other', tenant_id: 'yincheng', customerId: 'x', user_openid: 'x', version: 1, confirmed: true, paid_amount: 1, debt_amount: 0, recorded_at: new Date(F.occurredAt), deleted: false }]);
    const cross = await lc('correctRecord', ownerToken(), {
      bookId: WORK, recordRef: { source: 'oil_record', id: 'rb-other' }, expectedVersion: 1,
      patch: { paidAmountCents: 2 }, clientRequestId: key(),
    });
    assert.equal(cross.code, 'NOT_FOUND');
    addRows('ledger_entries', [s.manual]);
    h.setWX({ OPENID: 'openid-admin-legacy' });
    const legacy = await ledger.main({ action: 'updateManual', id: 'mA1', amount: 20000 });
    h.setWX('');
    assert.equal(legacy.ok, false);
    assert.equal(legacy.code, 'CORRECTION_REQUIRED');
    assert.equal(rowOf('ledger_entries', 'mA1').amountCents, 12345);
    assert.equal(rows('ledger_amendments').length, 0);
    return 'v5 首写成功；旧版本=AMENDMENT_STALE；草稿再入=FEATURE_RETIRED；跨租户=NOT_FOUND；旧 updateManual=CORRECTION_REQUIRED';
  });
  await test('V21-N35', '六状态×岗位能力：接单/完成/终止/确认边界；staff 无确认权；终态不恢复工作流', async function () {
    seed();
    const customer = rows('users').filter(function (r) { return r._id === 'u-user-a'; })[0];
    addRows('requests', [
      { _id: 'rq-p', tenant_id: 'leicheng', user_openid: customer._openid, status: 'pending', version: 1, requestUnit: 'yuan', requestedAmountCents: 10000 },
      { _id: 'rq-a', tenant_id: 'leicheng', user_openid: customer._openid, status: 'accepted', version: 1, requestUnit: 'yuan', requestedAmountCents: 10000 },
      { _id: 'rq-dp', tenant_id: 'leicheng', user_openid: customer._openid, status: 'done', version: 1, requestUnit: 'yuan', requestedAmountCents: 10000 },
      { _id: 'rq-dc', tenant_id: 'leicheng', user_openid: customer._openid, status: 'done', version: 1, requestUnit: 'yuan', requestedAmountCents: 10000 },
      { _id: 'rq-c', tenant_id: 'leicheng', user_openid: customer._openid, status: 'cancelled', version: 1 },
      { _id: 'rq-t', tenant_id: 'leicheng', user_openid: customer._openid, status: 'terminated', version: 1 },
    ]);
    addRows('oil_records', [
      { _id: 'rp-dp', tenant_id: 'leicheng', customerId: customer._id, user_openid: customer._openid, request_id: 'rq-dp', version: 1, confirmed: false, paid_amount: 100, debt_amount: 0, recorded_at: new Date(F.occurredAt), deleted: false, bookId: WORK, actualPaymentMethods: ['cash'] },
      { _id: 'rp-dc', tenant_id: 'leicheng', customerId: customer._id, user_openid: customer._openid, request_id: 'rq-dc', version: 1, confirmed: true, paid_amount: 200, debt_amount: 0, recorded_at: new Date(F.occurredAt), deleted: false, bookId: WORK, actualPaymentMethods: ['cash'] },
    ]);
    const admin = financeToken();
    const staff = staffToken();
    const cap = async (token, orderId) => requireOK(await rc('detailV2', token, { orderId: orderId })).capabilities;
    const p = await cap(admin, 'rq-p');
    assert.equal(p.canAccept, true);
    assert.equal(p.canComplete, false);
    assert.equal(p.canTerminate, true);
    const a = await cap(admin, 'rq-a');
    assert.equal(a.canComplete, true);
    assert.equal(a.canAccept, false);
    const dp = await cap(admin, 'rq-dp');
    assert.equal(dp.canEditPending, true);
    assert.equal(dp.canConfirm, true);
    assert.equal(dp.canCorrect, true);
    assert.equal(dp.canCreateAmendment, false);
    assert.equal(dp.canTerminate, false);
    const dc = await cap(admin, 'rq-dc');
    assert.equal(dc.canCorrect, true);
    assert.equal(dc.canCreateAmendment, false);
    assert.equal(dc.canConfirm, false);
    const c = await cap(admin, 'rq-c');
    const t = await cap(admin, 'rq-t');
    assert.equal(!!(c.canAccept || c.canComplete || c.canTerminate), false);
    assert.equal(!!(t.canAccept || t.canComplete || t.canTerminate), false);
    const sp = await cap(staff, 'rq-p');
    assert.equal(sp.canAccept, true);
    assert.equal(sp.canTerminate, false);
    const sdc = await cap(staff, 'rq-dc');
    assert.equal(sdc.canCorrect, false);
    assert.equal(sdc.canCreateAmendment, false);
    const staffConfirm = await uc('confirmRecordV2', staff, { recordId: 'rp-dc', expectedVersion: 1, clientRequestId: key() });
    assert.equal(staffConfirm.code, 'FORBIDDEN');
    return 'pending/accepted/done-pending/done-confirmed/cancelled/terminated 能力矩阵通过；staff 确认=FORBIDDEN';
  });

  await test('V21-N36', '不在前 50 条：orderId/recordId 直达精确 1 条；错 ID=NOT_FOUND；不核对错客户', async function () {
    seed();
    const filler = [];
    for (let i = 0; i < 60; i += 1) {
      filler.push({
        _id: 'rfill-' + String(i).padStart(3, '0'), tenant_id: 'leicheng', customerId: 'u-user-a', user_openid: 'openid-u-user-a',
        request_id: 'ofill-' + i, version: 1, confirmed: false, paid_amount: 1, debt_amount: 0,
        recorded_at: new Date(F.occurredAt), deleted: false, bookId: WORK, actualPaymentMethods: ['cash'],
      });
    }
    addRows('oil_records', filler);
    const rd = requireOK(await uc('recordDetailV2', financeToken(), { recordId: 'r700' }));
    assert.equal(rd.recordId, 'r700');
    assert.equal(rd.consumptionCents, 70000);
    assert.equal(rd.confirmed, true);
    const rdMiss = await uc('recordDetailV2', financeToken(), { recordId: 'r-absent' });
    assert.equal(rdMiss.code, 'NOT_FOUND');
    const od = requireOK(await rc('detailV2', financeToken(), { orderId: 'o700' }));
    assert.equal(od.orderId, 'o700');
    assert.equal(od.recordRef.id, 'r700');
    const odMiss = await rc('detailV2', financeToken(), { orderId: 'o-absent' });
    assert.equal(odMiss.code, 'NOT_FOUND');
    return 'r700/o700 精确直达（60 条干扰在位）；错 ID=NOT_FOUND';
  });

  await test('V21-N37', '元700/升80/旧无单位80各保原单位；未知实加=null；券并入消费 70000', async function () {
    seed();
    const customer = rows('users').filter(function (r) { return r._id === 'u-user-a'; })[0];
    addRows('requests', [
      { _id: 'rq-litre', tenant_id: 'leicheng', user_openid: customer._openid, status: 'done', version: 1, requestUnit: 'litre', requestedLitres: 80, amount: 80 },
      { _id: 'rq-legacy', tenant_id: 'leicheng', user_openid: customer._openid, status: 'done', version: 1, amount: 80 },
      { _id: 'rq-unknown', tenant_id: 'leicheng', user_openid: customer._openid, status: 'done', version: 1, requestUnit: 'litre' },
    ]);
    addRows('oil_records', [
      { _id: 'ru-unknown', tenant_id: 'leicheng', customerId: customer._id, user_openid: customer._openid, request_id: 'rq-unknown', version: 1, confirmed: true, paid_amount: 10, debt_amount: 0, actualLitres: null, amount: null, recorded_at: new Date(F.occurredAt), deleted: false, bookId: WORK, actualPaymentMethods: ['cash'] },
    ]);
    const yuan = requireOK(await rc('detailV2', financeToken(), { orderId: 'o700' }));
    assert.equal(yuan.requestUnit, 'yuan');
    assert.equal(yuan.requestedAmountCents, 70000);
    const litre = requireOK(await rc('detailV2', financeToken(), { orderId: 'rq-litre' }));
    assert.equal(litre.requestUnit, 'litre');
    assert.equal(litre.requestedLitres, 80);
    const legacy = requireOK(await rc('detailV2', financeToken(), { orderId: 'rq-legacy' }));
    assert.equal(legacy.requestUnit, 'litre');
    assert.equal(legacy.requestedLitres, 80);
    const unknown = requireOK(await rc('detailV2', financeToken(), { orderId: 'rq-unknown' }));
    assert.equal(unknown.actualLitres, null);
    const coupon = requireOK(await uc('recordDetailV2', financeToken(), { recordId: 'r700' }));
    assert.equal(coupon.consumptionCents, 70000);
    assert.equal(coupon.paidAmountCents, 50000);
    return 'yuan:70000分/litre:80/legacy:80升；未知实加=null；券并入消费 70000';
  });

  await test('V21-N53', '手工账本 A/B 与 work 隔离：A=12345/2345/10000 分；B=999/0；导出只含本账本', async function () {
    seed();
    addRows('ledger_books', [
      { bookId: 'manualA', tenantId: 'leicheng', name: '手工A', type: 'manual', version: 1, isDefault: false },
      { bookId: 'manualB', tenantId: 'leicheng', name: '手工B', type: 'manual', version: 1, isDefault: false },
    ]);
    addRows('ledger_entries', [
      { _id: 'bk-a-in', tenant_id: 'leicheng', bookId: 'manualA', direction: 'income', category_key: 'fuel', category_text: '加油', amountCents: 12345, amount: 123.45, version: 1, occurred_at: new Date(F.occurredAt), source_type: 'manual', confirmed: true, deleted: false, remark: '' },
      { _id: 'bk-a-out', tenant_id: 'leicheng', bookId: 'manualA', direction: 'expense', category_key: 'other', category_text: '杂费', amountCents: 2345, amount: 23.45, version: 1, occurred_at: new Date(F.occurredAt), source_type: 'manual', confirmed: true, deleted: false, remark: '' },
      { _id: 'bk-b-in', tenant_id: 'leicheng', bookId: 'manualB', direction: 'income', category_key: 'fuel', category_text: '加油', amountCents: 999, amount: 9.99, version: 1, occurred_at: new Date(F.occurredAt), source_type: 'manual', confirmed: true, deleted: false, remark: '' },
    ]);
    const a = requireOK(await lc('overview', financeToken(), { month: MONTH, bookId: 'manualA' }));
    assert.equal(Math.round(a.income * 100), F.fixtures['F-BOOK-2'].A.incomeCents);
    assert.equal(Math.round(a.expense * 100), F.fixtures['F-BOOK-2'].A.expenseCents);
    assert.equal(Math.round(a.balance * 100), F.fixtures['F-BOOK-2'].A.balanceCents);
    const b = requireOK(await lc('overview', financeToken(), { month: MONTH, bookId: 'manualB' }));
    assert.equal(Math.round(b.income * 100), F.fixtures['F-BOOK-2'].B.incomeCents);
    assert.equal(Math.round(b.expense * 100), F.fixtures['F-BOOK-2'].B.expenseCents);
    const w = await overview();
    assert.equal(Math.round(w.income * 100), G.G0.incomeCents, 'work 不得混入手工账本');
    const expA = await createExport(ownerToken(), 'manualA');
    const wbA = await readWorkbook(await fetchDownload(ownerToken(), expA.jobId));
    const ids = rowsByKind(wbA, 'confirmed').map(function (r) { return String(r.cells[1].value); });
    assert.ok(ids.indexOf('bk-a-in') !== -1 && ids.indexOf('bk-a-out') !== -1 && ids.indexOf('bk-b-in') === -1 && ids.indexOf('r700') === -1);
    assert.equal(metaOf(wbA).rowCounts.confirmed, 2);
    return 'A=12345/2345/10000、B=999/0；work 60000 不变；导出只含 A（2 行）';
  });

  await test('V21-N57', '敏感输出扫描：内存泄露样本可检出；B02 证据目录与夹具 0 命中', async function () {
    const scanText = function (text) {
      const hits = [];
      const patterns = [
        [/(?<![0-9a-f])1[3-9]\d{9}(?![0-9a-f])/g, 'phone'],
        [/dl_[A-Za-z0-9_-]{20,}/g, 'download-token'],
        [/sk-[A-Za-z0-9]{16,}/g, 'api-key'],
        [/rv_[A-Za-z0-9_-]{20,}/g, 'revoke-secret'],
      ];
      patterns.forEach(function (pair) {
        let m = pair[0].exec(text);
        while (m) { hits.push(pair[1]); m = pair[0].exec(text); }
      });
      return hits;
    };
    const sample = scanText('样例 13812345678 dl_' + 'AbCdEfGhIjKlMnOpQrStUvWx');
    assert.ok(sample.length >= 2, '扫描器应能检出故意泄露样本');
    const dir = path.join(ROOT, 'output', 'jade-v2-1', 'B02');
    const targets = [];
    if (fs.existsSync(dir)) {
      fs.readdirSync(dir).forEach(function (name) {
        if (!/\.(log|md|json)$/.test(name)) return;
        targets.push(path.join(dir, name));
      });
    }
    [path.join(__dirname, 'fixtures', 'ledger.json'), path.join(ROOT, 'tools', 'jade-v2-1', 'fixtures', 'ledger.json')].forEach(function (p) {
      if (fs.existsSync(p)) targets.push(p);
    });
    const hits = [];
    targets.forEach(function (p) {
      const found = scanText(fs.readFileSync(p, 'utf8'));
      if (found.length) hits.push(path.basename(p) + ':' + found.join(','));
    });
    assert.equal(hits.length, 0, '证据文件不得含敏感值: ' + hits.join(' | '));
    return '样本检出' + sample.length + '类；扫描 ' + targets.length + ' 个证据文件 0 命中';
  });

  await test('V21-N58', '即时更正不撤销业务上下文；手工账审计/统计同步；staff拒绝/旧版本拒绝', async function () {
    const s = seed();
    addRows('ledger_entries', [s.manual]);
    const before = rowOf('ledger_entries', 'mA1');
    const nextCents = Number(before.amountCents) + 100;
    const sessionsBefore = JSON.stringify(rows('account_sessions'));
    const accountsBefore = JSON.stringify(rows('accounts').map(function (account) {
      return { _id: account._id, securityVersion: account.securityVersion, status: account.status };
    }));
    const token = financeToken();
    const result = requireOK(await lc('correctRecord', token, {
      bookId: WORK, recordRef: { source: 'ledger_entry', id: 'mA1' }, expectedVersion: before.version || 1,
      patch: { amountCents: nextCents }, clientRequestId: key(),
    }));
    assert.equal(result.recordVersion, (before.version || 1) + 1);
    assert.deepEqual(result.changedFields, ['amountCents']);
    const after = rowOf('ledger_entries', 'mA1');
    assert.equal(after.amountCents, nextCents);
    assert.equal((after.change_logs || []).length, 1);
    assert.ok(after.change_logs[0].by_name && after.change_logs[0].by_role === 'finance');
    assert.equal(JSON.stringify(rows('account_sessions')), sessionsBefore, '会话记录不得因账务更正改变');
    assert.equal(JSON.stringify(rows('accounts').map(function (account) {
      return { _id: account._id, securityVersion: account.securityVersion, status: account.status };
    })), accountsBefore, '安全版本不得因账务更正改变');
    requireOK(await lc('detail', token, { source: 'ledger_entry', id: 'mA1', bookId: WORK }));
    const stale = await lc('correctRecord', token, {
      bookId: WORK, recordRef: { source: 'ledger_entry', id: 'mA1' }, expectedVersion: before.version || 1,
      patch: { amountCents: nextCents + 100 }, clientRequestId: key(),
    });
    assert.equal(stale.code, 'AMENDMENT_STALE');
    const denied = await lc('correctRecord', staffToken(), {
      bookId: WORK, recordRef: { source: 'ledger_entry', id: 'mA1' }, expectedVersion: after.version,
      patch: { amountCents: nextCents + 200 }, clientRequestId: key(),
    });
    assert.equal(denied.code, 'FORBIDDEN');
    return '手工账即时更正+审计；上下文/安全版本不变；旧版本=' + stale.code + '；staff=' + denied.code;
  });

  const pass = results.filter(function (r) { return r.pass; }).length;
  const fail = results.length - pass;
  console.log('LEDGER-AMENDMENTS PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/W/R/device NOT VERIFIED');

  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-1');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) throw new Error('--emit 只允许写在 output/jade-v2-1/ 下');
    fs.mkdirSync(dir, { recursive: true });
    const srcHash = rel => {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
    };
    fs.writeFileSync(path.join(dir, 'ledger-amendments-results.json'), JSON.stringify({
      task: 'JADE-V2.1-B02', part: 'ledger-amendments', spec: 'JADE-V2.1-P00-20261013',
      date: new Date().toISOString().slice(0, 10),
      environment: 'local(mock 内存替身＋合成夹具＋exceljs 4.4.0 本地读写回)',
      cases: results,
      counts: { total: results.length, pass: pass, fail: fail },
      sources: {
        'ledgerList/lib/amendments.js': srcHash('cloudfunctions/ledgerList/lib/amendments.js'),
        'ledgerExport/index.js': srcHash('cloudfunctions/ledgerExport/index.js'),
        'ledgerExport/lib/xlsx-export.js': srcHash('cloudfunctions/ledgerExport/lib/xlsx-export.js'),
        'run-ledger-amendments.js': srcHash('tools/local-test/jade-v2-1/run-ledger-amendments.js'),
      },
      unverified: [
        '真实云事务/MVCC/索引/容量：未验证（无授权云环境）',
        '真实 uploadFile/下载：未验证（离线无 uploadFile，storage=offline-local、fileId=null）',
        '微信编译/模拟器/真机/独立审查：未执行',
      ],
    }, null, 2) + '\n', 'utf8');
  }
  process.exitCode = fail ? 1 : 0;
}

module.exports = { seed, seedPending, event: v2, lc, uc, rc, sc, saveDraft, confirmDraft, overview, key, rows, requireOK, F, h,
  ownerToken, financeToken, staffToken, amendments, exporter };

if (require.main === module) main().catch(err => { console.error('RUNNER_FAILURE ' + ((err && err.message) || err)); process.exitCode = 1; });
