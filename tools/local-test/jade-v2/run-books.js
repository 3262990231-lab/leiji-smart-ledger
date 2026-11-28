/**
 * JADE-V2-B05 run-books —— 共享多账本离线用例（BOOK-01…06、SEC-01；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-books.js
 *   node tools/local-test/jade-v2/run-books.js --emit output/jade-v2-delivery/B05
 *   （--emit 写 books-results.json、run-books.log；run-export.js --emit 合并出 13 caseId test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/集合/索引/部署/真机未验证；不建集合、零云写。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const childProcess = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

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

const mock = require(MOCK).__mock;
const ledgerBook = require(path.join(ROOT, 'cloudfunctions', 'ledgerBook', 'index.js'));
const ledgerList = require(path.join(ROOT, 'cloudfunctions', 'ledgerList', 'index.js'));
const ledgerExport = require(path.join(ROOT, 'cloudfunctions', 'ledgerExport', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'ledgerBook', 'lib', 'context-v2.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'books.json'), 'utf8'));
let HEAD = 'working-tree';
const BASELINE_B05 = path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B05.json');
if (fs.existsSync(BASELINE_B05)) {
  HEAD = JSON.parse(fs.readFileSync(BASELINE_B05, 'utf8')).head;
} else {
  try {
    HEAD = childProcess.execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch (err) {
    HEAD = 'working-tree';
  }
}
const MONTH = F.meta.period;

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function idem(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
}

function copyRows(list) {
  return (list || []).map(function (row) { return Object.assign({}, row); });
}

function accountById(id) {
  return F.identities.accounts.filter(function (row) { return row.accountId === id; })[0];
}

function seedBase(extra) {
  const seed = {
    accounts: copyRows(F.identities.accounts),
    tenant_memberships: copyRows(F.identities.memberships),
    owner_entitlements: copyRows(F.identities.entitlements),
    account_sessions: [],
    request_keys: [],
    users: copyRows(F.identities.users),
    ledger_books: copyRows(F.books),
    ledger_entries: [],
    oil_records: [],
    export_jobs: [],
  };
  return Object.assign(seed, extra || {});
}

function withCase(tags, extra) {
  const list = Array.isArray(tags) ? tags : [tags];
  const seed = seedBase(extra);
  seed.ledger_entries = F.ledgerEntries.filter(function (row) { return list.indexOf(row.caseTag) !== -1; }).map(function (row) { return Object.assign({}, row); });
  seed.oil_records = F.oilRecords.filter(function (row) { return list.indexOf(row.caseTag) !== -1; }).map(function (row) { return Object.assign({}, row); });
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

const CTX_CACHE = {};
function cachedCtx(key, factory) {
  if (!CTX_CACHE[key]) CTX_CACHE[key] = factory();
  return CTX_CACHE[key];
}

function ownerACtx() { return cachedCtx('ownerA', function () { return ctxOf('acct-owner-a', 'owner', { tenantId: 'leicheng' }); }); }
function financeACtx() { return cachedCtx('financeA', function () { return ctxOf('acct-finance-a', 'user', { tenantId: 'leicheng', memberId: 'mem-finance-a', role: 'finance' }); }); }
function salesACtx() { return cachedCtx('salesA', function () { return ctxOf('acct-sales-a', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-a', role: 'sales' }); }); }
function staffACtx() { return cachedCtx('staffA', function () { return ctxOf('acct-staff-a', 'user', { tenantId: 'leicheng', memberId: 'mem-staff-a', role: 'staff' }); }); }
function ownerBCtx() { return cachedCtx('ownerB', function () { return ctxOf('acct-owner-b', 'owner', { tenantId: 'yincheng' }); }); }
function financeBCtx() { return cachedCtx('financeB', function () { return ctxOf('acct-finance-b', 'user', { tenantId: 'yincheng', memberId: 'mem-finance-b', role: 'finance' }); }); }
function userXCtx() { return cachedCtx('userX', function () { return ctxOf('acct-user-x', 'user', { tenantId: 'leicheng', memberId: 'mem-user-x', role: 'user' }); }); }

function callB(event) { return ledgerBook.main(event); }
function callL(event) { return ledgerList.main(event); }
function callX(event) { return ledgerExport.main(event); }

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

function idsOf(list) {
  return (list || []).map(function (item) { return String(item.id); });
}

const results = [];

async function scenario(id, desc, seed, fn) {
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
  // ---------- BOOK-01 隔离与切换 ----------
  await scenario('BOOK-01', 'work/manualA/manualB/另一代理：列表与汇总不串；伪 book/跨租户 book 拒绝', withCase(['BOOK-01'], {
    account_sessions: [financeACtx().record, financeBCtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const finB = financeBCtx().token;
    const work = await callL(v2('list', finA, { bookId: 'work:leicheng', month: MONTH, confirmState: 'all', limit: 200 }));
    const ma = await callL(v2('list', finA, { bookId: 'manual-a', month: MONTH, confirmState: 'all', limit: 200 }));
    const mb = await callL(v2('list', finA, { bookId: 'manual-b', month: MONTH, confirmState: 'all', limit: 200 }));
    const fake = await callL(v2('list', finA, { bookId: 'manual-fake', month: MONTH }));
    const cross = await callL(v2('list', finA, { bookId: 'work:yincheng', month: MONTH }));
    const workB = await callL(v2('list', finB, { bookId: 'work:yincheng', month: MONTH, confirmState: 'all', limit: 200 }));
    const manualX = await callL(v2('list', finB, { bookId: 'manual-x', month: MONTH, confirmState: 'all', limit: 200 }));
    const ovWork = await callL(v2('overview', finA, { bookId: 'work:leicheng', month: MONTH }));
    const ovMA = await callL(v2('overview', finA, { bookId: 'manual-a', month: MONTH }));
    return {
      pass: work.code === 0 && idsOf(work.data.list).join(',') === 'e-w1' &&
        ma.code === 0 && idsOf(ma.data.list).join(',') === 'e-ma1' &&
        mb.code === 0 && idsOf(mb.data.list).join(',') === 'e-mb1' &&
        fake.code === 'NOT_FOUND' && cross.code === 'NOT_FOUND' &&
        workB.code === 0 && idsOf(workB.data.list).join(',') === 'e-y1' &&
        manualX.code === 0 && idsOf(manualX.data.list).join(',') === 'e-my1' &&
        ovWork.code === 0 && ovWork.data.income === 200 && ovMA.code === 0 && ovMA.data.income === 100,
      note: 'work=' + idsOf(work.data.list) + ' A=' + idsOf(ma.data.list) + ' B=' + idsOf(mb.data.list) +
        ' 伪book=' + fake.code + ' 跨租户=' + cross.code + ' 乙work=' + idsOf(workB.data.list) + '/X=' + idsOf(manualX.data.list) +
        ' 汇总 work/A=' + ovWork.data.income + '/' + ovMA.data.income,
    };
  });

  // ---------- BOOK-02 共享与类型 ----------
  await scenario('BOOK-02', 'finance 建手工本、admin 读同一本；同名拒绝；订单仅 work、手工本自动订单行 0', withCase(['BOOK-02'], {
    account_sessions: [financeACtx().record, ownerACtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const owner = ownerACtx().token;
    const created = await callB(v2('list', finA, {}));
    const create = await callB(v2('create', finA, { name: '手工账本C', clientRequestId: idem('b02a') }));
    const ownerList = await callB(v2('list', owner, {}));
    const dup = await callB(v2('create', finA, { name: '手工账本C', clientRequestId: idem('b02b') }));
    const workList = await callL(v2('list', finA, { bookId: 'work:leicheng', month: MONTH, confirmState: 'all', limit: 200 }));
    const cList = await callL(v2('list', finA, { bookId: create.data.bookId, month: MONTH, confirmState: 'all', limit: 200 }));
    const workSources = (workList.data.list || []).map(function (item) { return item.source; });
    const cSources = (cList.data.list || []).map(function (item) { return item.source; });
    return {
      pass: created.code === 0 && created.data.total >= 4 &&
        create.code === 0 && create.data.type === 'manual' &&
        ownerList.code === 0 && ownerList.data.items.filter(function (b) { return b.bookId === create.data.bookId; }).length === 1 &&
        dup.code === 'BOOK_NAME_EXISTS' &&
        workList.code === 0 && workSources.indexOf('oil_record') !== -1 &&
        cList.code === 0 && cList.data.list.length === 0 && cSources.indexOf('oil_record') === -1,
      note: 'create=' + create.code + '/type=' + create.data.type + ' admin同见=' +
        (ownerList.data.items.filter(function (b) { return b.bookId === create.data.bookId; }).length === 1) +
        ' 同名=' + dup.code + ' work含订单=' + (workSources.indexOf('oil_record') !== -1) +
        ' 手工本订单行=' + cSources.length,
    };
  });

  // ---------- BOOK-03 确认规则（手工本；订单/用券归 B07） ----------
  await scenario('BOOK-03', 'manager 普通手工直接确认；旧 pending 不自动确认；finance 可确认手工账', withCase(['BOOK-03'], {
    account_sessions: [financeACtx().record, ownerACtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const owner = ownerACtx().token;
    const addFin = await callL(v2('addManual', finA, {
      bookId: 'manual-a', direction: 'income', categoryKey: 'fuel', amountCents: 1234,
      occurredAt: new Date(F.meta.base).toISOString(), clientRequestId: idem('b03a'),
    }));
    const addOwner = await callL(v2('addManual', owner, {
      bookId: 'work:leicheng', direction: 'expense', categoryKey: 'other', categoryText: '测试', amountCents: 500,
      occurredAt: new Date(F.meta.base).toISOString(), clientRequestId: idem('b03b'),
    }));
    // 账单页“记一笔”在工作账本默认路径不会携带 bookId；服务端必须稳定落到 work。
    const addDefault = await callL(v2('addManual', owner, {
      direction: 'income', categoryKey: 'fuel', amountCents: 1,
      occurredAt: new Date(F.meta.base).toISOString(), clientRequestId: idem('b03-default-work'),
    }));
    const beforeConfirm = mock.snapshot('ledger_entries').filter(function (r) { return r._id === 'e-pending'; })[0];
    const listA = await callL(v2('list', finA, { bookId: 'manual-a', month: MONTH, confirmState: 'all', limit: 200 }));
    const rawPending = mock.snapshot('ledger_entries').filter(function (r) { return r._id === 'e-pending'; })[0];
    const confirm = await callL(v2('confirmManual', finA, { id: 'e-pending', bookId: 'manual-a', clientRequestId: idem('b03c') }));
    const afterConfirm = mock.snapshot('ledger_entries').filter(function (r) { return r._id === 'e-pending'; })[0];
    const addedRow = mock.snapshot('ledger_entries').filter(function (r) { return r._id === addFin.data.id; })[0];
    const defaultRow = addDefault.code === 0
      ? mock.snapshot('ledger_entries').filter(function (r) { return r._id === addDefault.data.id; })[0]
      : null;
    return {
      pass: addFin.code === 0 && addFin.data.confirmed === true &&
        addOwner.code === 0 && addOwner.data.confirmed === true &&
        addDefault.code === 0 && defaultRow && defaultRow.bookId === 'work:leicheng' &&
        beforeConfirm.confirmed === false && rawPending.confirmed === false &&
        listA.code === 0 &&
        confirm.code === 0 && confirm.data.confirmed === true &&
        afterConfirm.confirmed === true && afterConfirm.version === 2 &&
        addedRow.amountCents === 1234 && addedRow.amount === 12.34 && addedRow.bookId === 'manual-a',
      note: 'finance录入=' + addFin.data.confirmed + ' admin录入=' + addOwner.data.confirmed +
        ' 默认工作账本=' + addDefault.code + '/' + (defaultRow && defaultRow.bookId) +
        ' 旧pending列出后仍未确认=' + (rawPending.confirmed === false) + ' finance确认=' + confirm.code +
        ' 双写=' + addedRow.amountCents + '/' + addedRow.amount + '（订单/用券归 B07）',
    };
  });

  // ---------- BOOK-04 附属关联（券支出不可单改/删） ----------
  await scenario('BOOK-04', '主订单与券支出双向打开；单改/删附属 0 成功；关联同租户同 book', withCase(['BOOK-04'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const main = await callL(v2('detail', finA, { source: 'oil_record', id: 'o-main' }));
    const coupon = await callL(v2('detail', finA, { source: 'ledger_entry', id: 'e-coupon', bookId: 'work:leicheng' }));
    const couponWrongBook = await callL(v2('detail', finA, { source: 'ledger_entry', id: 'e-coupon', bookId: 'manual-a' }));
    const edit = await callL(v2('updateManual', finA, { id: 'e-coupon', amountCents: 1, clientRequestId: idem('b04a') }));
    const remove = await callL(v2('remove', finA, { id: 'e-coupon', source: 'ledger_entry', clientRequestId: idem('b04b') }));
    const row = mock.snapshot('ledger_entries').filter(function (r) { return r._id === 'e-coupon'; })[0];
    return {
      pass: main.code === 0 && main.data.entry.linked_entry_id === 'e-coupon' && main.data.bookId === 'work:leicheng' &&
        coupon.code === 0 && coupon.data.entry.linked_main_record_id === 'o-main' &&
        coupon.data.entry.coupon_amount_cents === 10000 &&
        couponWrongBook.code === 'NOT_FOUND' &&
        edit.code === 'FORBIDDEN' && remove.code === 'FORBIDDEN' &&
        row.deleted !== true && row.amountCents === 10000,
      note: '主→附属=' + main.data.entry.linked_entry_id + ' 附属→主=' + coupon.data.entry.linked_main_record_id +
        ' 券分=' + coupon.data.entry.coupon_amount_cents +
        ' 错book=' + couponWrongBook.code + ' 单改=' + edit.code + ' 单删=' + remove.code + ' 行未变=' + (row.deleted !== true),
    };
  });

  // ---------- BOOK-05 旧账本兼容 ----------
  await scenario('BOOK-05', '100 条旧无 bookId 只在 work；查询不回填；手工本只有 1 条', withCase(['BOOK-05'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const seed = mock.snapshot('ledger_entries');
    seed.push(Object.assign({}, F.ledgerEntries.filter(function (r) { return r._id === 'e-ma1'; })[0]));
    const reseed = seedBase({ account_sessions: [financeACtx().record] });
    reseed.ledger_entries = seed;
    mock.reset(reseed);
    const before = JSON.stringify(mock.snapshot('ledger_entries').filter(function (r) { return r.bookId === undefined; }));
    const work = await callL(v2('list', finA, { bookId: 'work:leicheng', month: MONTH, confirmState: 'all', limit: 200 }));
    const ma = await callL(v2('list', finA, { bookId: 'manual-a', month: MONTH, confirmState: 'all', limit: 200 }));
    const after = JSON.stringify(mock.snapshot('ledger_entries').filter(function (r) { return r.bookId === undefined; }));
    const oldIds = work.data.list ? work.data.list.filter(function (item) { return item.id.indexOf('old-') === 0; }) : [];
    return {
      pass: work.code === 0 && oldIds.length === 100 && work.data.list.length === 100 &&
        ma.code === 0 && ma.data.total === 1 && ma.data.list[0].id === 'e-ma1' &&
        before === after,
      note: 'work旧账=' + oldIds.length + '/100 手工本=' + ma.data.total + '/e-ma1 查询后无回填=' + (before === after),
    };
  });

  // ---------- BOOK-06 回款范围 ----------
  await scenario('BOOK-06', '手工本选中时回款仍在 work；客户消费增量 0（数据不迁移）', withCase(['BOOK-06', 'BOOK-04'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const seed = mock.snapshot('ledger_entries');
    seed.push(Object.assign({}, F.ledgerEntries.filter(function (r) { return r._id === 'e-ma1'; })[0]));
    const reseed = seedBase({ account_sessions: [financeACtx().record] });
    reseed.ledger_entries = seed;
    reseed.oil_records = mock.snapshot('oil_records');
    mock.reset(reseed);
    const beforeOil = JSON.stringify(mock.snapshot('oil_records'));
    const beforeCount = mock.snapshot('ledger_entries').length;
    const work = await callL(v2('overview', finA, { bookId: 'work:leicheng', month: MONTH }));
    const ma = await callL(v2('overview', finA, { bookId: 'manual-a', month: MONTH }));
    const afterOil = JSON.stringify(mock.snapshot('oil_records'));
    const afterCount = mock.snapshot('ledger_entries').length;
    return {
      pass: work.code === 0 && work.data.income === 800 &&
        ma.code === 0 && ma.data.income === 100 &&
        beforeOil === afterOil && beforeCount === afterCount,
      note: 'work收入=' + work.data.income + '（含回款100+订单700）手工本收入=' + ma.data.income +
        ' oil不变=' + (beforeOil === afterOil) + ' 行数不变=' + (beforeCount === afterCount) + '（消费增量 0）',
    };
  });

  // ---------- SEC-01 子矩阵 ----------
  await scenario('SEC-01', '三函数全动作×角色/跨租户：禁止请求服务端成功数 0', withCase(['BOOK-01', 'BOOK-04'], {
    account_sessions: [ownerACtx().record, financeACtx().record, salesACtx().record, staffACtx().record, userXCtx().record, financeBCtx().record],
  }), async function () {
    const owner = ownerACtx().token;
    const finA = financeACtx().token;
    const finB = financeBCtx().token;
    const forbidden = [];
    const forbiddenTokens = [salesACtx().token, staffACtx().token, userXCtx().token];
    for (let i = 0; i < forbiddenTokens.length; i += 1) {
      const token = forbiddenTokens[i];
      forbidden.push(await callB(v2('list', token, {})));
      forbidden.push(await callB(v2('create', token, { name: '越权本', clientRequestId: idem('s01a') })));
      forbidden.push(await callL(v2('list', token, { bookId: 'work:leicheng', month: MONTH })));
      forbidden.push(await callL(v2('overview', token, { bookId: 'work:leicheng', month: MONTH })));
      forbidden.push(await callL(v2('detail', token, { source: 'oil_record', id: 'o-main' })));
      forbidden.push(await callX(v2('create', token, { bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: idem('s01b') })));
      forbidden.push(await callX(v2('status', token, { jobId: 'job_x' })));
      forbidden.push(await callX(v2('download', token, { jobId: 'job_x', downloadToken: 'dl_x' })));
    }
    const crossTenant = [
      await callL(v2('list', finB, { bookId: 'work:leicheng', month: MONTH })),
      await callL(v2('overview', finB, { bookId: 'manual-a', month: MONTH })),
      await callX(v2('create', finB, { bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: idem('s01c') })),
    ];
    const allowed = [
      await callB(v2('list', owner, {})),
      await callB(v2('list', finA, {})),
      await callL(v2('list', finA, { bookId: 'work:leicheng', month: MONTH, confirmState: 'all' })),
      await callX(v2('create', finA, { bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: idem('s01d') })),
    ];
    const forbiddenSuccess = forbidden.filter(function (r) { return r.code === 0; }).length;
    const crossSuccess = crossTenant.filter(function (r) { return r.code === 0; }).length;
    return {
      pass: forbiddenSuccess === 0 && forbidden.every(function (r) { return r.code === 'FORBIDDEN'; }) &&
        crossTenant.every(function (r) { return r.code === 'NOT_FOUND'; }) &&
        allowed.every(function (r) { return r.code === 0; }) && crossSuccess === 0,
      note: '禁飞区成功数=' + forbiddenSuccess + '/' + forbidden.length + ' 跨租户=' +
        crossTenant.map(function (r) { return r.code; }).join(',') + ' 允许面=' + allowed.map(function (r) { return r.code; }).join(','),
    };
  });

  // ---------- 附加：十份 context-v2 ----------
  await scenario('B05-CTX', 'context-v2 十份副本逐字节一致（B04 后 7＋B05 3）', seedBase(), async function () {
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
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return {
      pass: allEqual,
      note: '10/10 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16),
    };
  });

  // ---------- 附加：旧信封回归 ----------
  await scenario('B05-LEGACY', '旧信封逐字节语义：旧 list/overview 字段不变；V2 双写后旧读金额不漂移', withCase(['BOOK-01', 'BOOK-03'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const finA = financeACtx().token;
    const add = await callL(v2('addManual', finA, {
      bookId: 'work:leicheng', direction: 'income', categoryKey: 'fuel', amountCents: 1,
      occurredAt: new Date(F.meta.base).toISOString(), clientRequestId: idem('lg1'),
    }));
    mock.setOpenid('openid-fin-a');
    const legacyList = await callL({ action: 'list', month: MONTH, confirmState: 'all', pageSize: 200 });
    const legacyOverview = await callL({ action: 'overview', month: MONTH });
    const legacyAdd = await callL({
      action: 'addManual', direction: 'income', categoryKey: 'fuel', amount: 2.34,
      occurredAt: new Date(F.meta.base).toISOString(),
    });
    const v2Row = mock.snapshot('ledger_entries').filter(function (r) { return r._id === add.data.id; })[0];
    const legacyRow = mock.snapshot('ledger_entries').filter(function (r) { return r._id === legacyAdd.data.id; })[0];
    const legacyItem = (legacyList.data.list || []).filter(function (item) { return item.id === add.data.id; })[0];
    return {
      pass: add.code === 0 && legacyList.ok === true && legacyList.code === undefined &&
        typeof legacyList.data.month === 'string' && Array.isArray(legacyList.data.list) &&
        legacyOverview.ok === true && typeof legacyOverview.data.income === 'number' &&
        legacyAdd.ok === true && legacyAdd.data.confirmed === false &&
        v2Row.amountCents === 1 && v2Row.amount === 0.01 &&
        legacyRow.amount === 2.34 && legacyRow.confirmed === false &&
        legacyItem.amount === 0.01,
      note: '旧list信封=' + (legacyList.ok === true && legacyList.code === undefined) + ' 旧overview=' + legacyOverview.ok +
        ' V2行=' + v2Row.amountCents + '/' + v2Row.amount + ' 旧读该行=' + legacyItem.amount +
        ' 旧addManual=' + legacyAdd.data.confirmed + '（finance 旧口径仍待确认）',
    };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B05 run-books（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B05 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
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
  logLines.push('BOOKS-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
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
      console.error('[run-books] SENSITIVE_OUTPUT_BLOCKED');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['BOOK-01', 'BOOK-02', 'BOOK-03', 'BOOK-04', 'BOOK-05', 'BOOK-06', 'SEC-01'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = {
      'B05-CTX': pick('B05-CTX').pass ? 'PASS' : 'FAIL',
      'B05-LEGACY': pick('B05-LEGACY').pass ? 'PASS' : 'FAIL',
    };
    fs.writeFileSync(path.join(dir, 'books-results.json'), JSON.stringify({
      task: 'JADE-V2-B05', part: 'books', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-books.log'), logText + '\n', 'utf8');
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

main().catch(function (err) {
  console.error('run-books fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
