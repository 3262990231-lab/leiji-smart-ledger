/**
 * JADE-V2-B05 run-export —— 全量 XLSX 导出离线用例（EXP-01…06；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-export.js
 *   node tools/local-test/jade-v2/run-export.js --emit output/jade-v2-delivery/B05
 *   （--emit 写 export-results.json、run-export.log；并与同目录 books-results.json 合并出
 *     13 caseId 的 test-results.json（BOOK-01…06、EXP-01…06、SEC-01））
 *
 * LIMIT: 内存替身＋合成夹具＋最小 XML 序列化缝；真实 .xlsx 可打开与 exceljs@4.4.0 一致性
 *        ＝部署前置（本包不装库）；不建集合、零云写。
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

const mock = require(MOCK).__mock;
// B02：exceljs@4.4.0 本地运行时装在本包 runtime（云上由 ledgerExport/package.json 依赖解析）；
// 离线读回与生产代码走同一解析（NODE_PATH 注入 + Module._initPaths）。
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
const Excel = require('exceljs');
const ledgerExport = require(path.join(ROOT, 'cloudfunctions', 'ledgerExport', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'ledgerBook', 'lib', 'context-v2.js'));
const xlsxExport = require(path.join(ROOT, 'cloudfunctions', 'ledgerExport', 'lib', 'xlsx-export.js'));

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

function pad5(n) {
  let s = String(n);
  while (s.length < 5) s = '0' + s;
  return s;
}

function expFillerRows() {
  const rows = [];
  for (let i = 1; i <= F.exp.filler.count; i += 1) {
    rows.push({
      _id: F.exp.filler.idPrefix + pad5(i),
      tenant_id: 'leicheng',
      bookId: 'work:leicheng',
      direction: 'income',
      category_key: 'fuel',
      category_text: '加油',
      amountCents: F.exp.filler.amountCents,
      amount: Number((F.exp.filler.amountCents / 100).toFixed(2)),
      occurred_at: F.meta.base,
      confirmed: true,
      source_type: 'manual',
      version: 1,
      deleted: false,
      settlement_key: 'sk-' + F.exp.filler.idPrefix + pad5(i),
      store_name_snapshot: '',
      remark: F.exp.filler.remark,
    });
  }
  return rows;
}

function expSeed(extra) {
  const seed = seedBase(extra);
  seed.ledger_entries = copyRows(F.exp.confirmed).concat(expFillerRows()).concat(copyRows(F.exp.pending));
  seed.oil_records = copyRows(F.exp.oilRecords);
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

function financeACtx() { return cachedCtx('financeA', function () { return ctxOf('acct-finance-a', 'user', { tenantId: 'leicheng', memberId: 'mem-finance-a', role: 'finance' }); }); }
function ownerACtx() { return cachedCtx('ownerA', function () { return ctxOf('acct-owner-a', 'owner', { tenantId: 'leicheng' }); }); }
function salesACtx() { return cachedCtx('salesA', function () { return ctxOf('acct-sales-a', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-a', role: 'sales' }); }); }
function staffACtx() { return cachedCtx('staffA', function () { return ctxOf('acct-staff-a', 'user', { tenantId: 'leicheng', memberId: 'mem-staff-a', role: 'staff' }); }); }
function userXCtx() { return cachedCtx('userX', function () { return ctxOf('acct-user-x', 'user', { tenantId: 'leicheng', memberId: 'mem-user-x', role: 'user' }); }); }
function financeBCtx() { return cachedCtx('financeB', function () { return ctxOf('acct-finance-b', 'user', { tenantId: 'yincheng', memberId: 'mem-finance-b', role: 'finance' }); }); }

function callX(event) {
  return ledgerExport.main(event);
}

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

/**
 * B02：真实 XLSX 读回（exceljs 4.4.0）。subject JSON 承接 rowCounts/uniqueIds/idDigest 元数据；
 * 工作簿分区名：全部账单明细* / 财务摘要 / 统计图 / 已确认* / 待确认原单* / 待确认更正*。
 */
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
  const rows = [];
  wb.eachSheet(function (ws) {
    const kind = sheetKindOf(ws.name);
    ws.eachRow(function (row) {
      const cells = [];
      for (let c = 1; c <= 20; c += 1) {
        const cell = row.getCell(c);
        let value = cell.value;
        let type = cell.type;
        if (value && typeof value === 'object' && value.richText) {
          value = value.richText.map(function (t) { return t.text; }).join('');
          type = Excel.ValueType.String;
        }
        cells.push({ type: type, value: value });
      }
      rows.push({ sheet: ws.name, kind: kind, cells: cells });
    });
  });
  return rows;
}

function isDataRow(r) {
  return r.cells[1] && r.cells[1].value !== '账目ID';
}

function rowCountsByKind(wb) {
  const counts = { confirmed: 0, pending: 0, amendment: 0, summary: 0 };
  workbookRows(wb).forEach(function (r) {
    if (!isDataRow(r)) return;
    if (!Object.prototype.hasOwnProperty.call(counts, r.kind)) return;
    counts[r.kind] += 1;
  });
  return counts;
}

function rowsByKind(wb, kind) {
  return workbookRows(wb).filter(function (r) { return r.kind === kind && isDataRow(r); });
}

function rowByKey(wb, key) {
  const rows = rowsByKind(wb, 'confirmed');
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i].cells[1] && String(rows[i].cells[1].value) === key) return rows[i].cells;
  }
  return null;
}

function metaOf(wb) {
  return JSON.parse(wb.subject || '{}');
}

async function readWorkbook(response) {
  if (!response || response.code !== 0 || !response.data || !response.data.contentBase64) return null;
  const wb = new Excel.Workbook();
  await wb.xlsx.load(Buffer.from(response.data.contentBase64, 'base64'));
  return wb;
}

function expectedExpTotals() {
  let income = 5000000; // exp-main 油单实收 50000 元
  let expense = 0;
  F.exp.confirmed.forEach(function (row) {
    if (row.direction === 'expense') expense += row.amountCents;
    else income += row.amountCents;
  });
  income += F.exp.filler.count * F.exp.filler.amountCents;
  return { incomeCents: income, expenseCents: expense, balanceCents: income - expense };
}

function expectedAllIdsSorted() {
  // collectRows 先按 (occurred_at, id) 排好，再按 confirmed/pending 过滤 → 顺序＝两组各自升序拼接。
  const confirmedIds = ['exp-main'];
  F.exp.confirmed.forEach(function (row) { confirmedIds.push(row._id); });
  for (let i = 1; i <= F.exp.filler.count; i += 1) confirmedIds.push(F.exp.filler.idPrefix + pad5(i));
  confirmedIds.sort();
  const pendingIds = F.exp.pending.map(function (row) { return row._id; }).sort();
  return confirmedIds.concat(pendingIds);
}

const results = [];

async function scenario(id, desc, seed, fn) {
  mock.reset(seed);
  ledgerExport._test.clearFailure();
  let verdict;
  try {
    verdict = await fn();
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(verdict && verdict.pass), note: (verdict && verdict.note) || '' });
}

async function createJob(token, extra) {
  return await callX(v2('create', token, Object.assign({
    bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: idem('exp'),
  }, extra || {})));
}

async function main() {
  // ---------- EXP-01 真实文件全量 ----------
  await scenario('EXP-01', '10001 已确认＋7 待确认：业务行 10008 不漏重；分区；汇总只 10001；关系可追', expSeed({
    account_sessions: [financeACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const created = await createJob(fin);
    const status = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const download = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status.data.downloadToken }));
    const wb = await readWorkbook(download);
    const meta = wb ? metaOf(wb) : {};
    const counts = wb ? rowCountsByKind(wb) : { confirmed: 0, pending: 0, amendment: 0, summary: 0 };
    const confirmedSheets = wb ? wb.worksheets.filter(function (ws) { return sheetKindOf(ws.name) === 'confirmed'; }).length : 0;
    const expectedDigest = sha256(expectedAllIdsSorted().join('\n'));
    const mainRow = wb ? rowByKey(wb, 'exp-main') : null;
    const couponRow = wb ? rowByKey(wb, 'exp-coupon') : null;
    return {
      pass: created.code === 0 && created.data.status === 'succeeded' && created.data.storage === 'offline-local' &&
        created.data.rowCounts.confirmed === 10001 && created.data.rowCounts.pending === 7 && created.data.rowCounts.total === 10008 &&
        download.code === 0 && !!wb && download.data.storage === 'offline-local' && download.data.fileId === null &&
        counts.confirmed === 10001 && counts.pending === 7 &&
        confirmedSheets === 3 &&
        meta.rowCounts && meta.rowCounts.total === 10008 && meta.uniqueIds === 10008 &&
        meta.idDigest === expectedDigest &&
        !!mainRow && mainRow[3].value === 'exp-coupon' &&
        !!couponRow && couponRow[2].value === 'exp-main',
      note: '行数 确认/待确认/总=' + created.data.rowCounts.confirmed + '/' + created.data.rowCounts.pending + '/' + created.data.rowCounts.total +
        ' 工作表=确认' + confirmedSheets + '张 待确认原单' + counts.pending + '行 汇总' + counts.summary + '行' +
        ' uniqueIds=' + meta.uniqueIds + ' digest一致=' + (meta.idDigest === expectedDigest) +
        ' 主→券=' + (mainRow && mainRow[3].value) + ' 券→主=' + (couponRow && couponRow[2].value) + ' storage=' + download.data.storage,
    };
  });

  // ---------- EXP-02 精度和口径 ----------
  await scenario('EXP-02', '0.01/0.10/3333.33：分列 1/10/333333、元列一致；券非现金；回款专属类型；待确认不合计', expSeed({
    account_sessions: [financeACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const created = await createJob(fin);
    const status = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const download = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status.data.downloadToken }));
    const wb = await readWorkbook(download);
    const p1 = wb ? rowByKey(wb, 'exp-p1') : null;
    const p2 = wb ? rowByKey(wb, 'exp-p2') : null;
    const p3 = wb ? rowByKey(wb, 'exp-p3') : null;
    const coupon = wb ? rowByKey(wb, 'exp-coupon') : null;
    const debt = wb ? rowByKey(wb, 'exp-debt') : null;
    const expected = expectedExpTotals();
    return {
      pass: created.code === 0 && !!wb &&
        !!p1 && p1[9].value === 1 && p1[15].value === 0.01 &&
        !!p2 && p2[9].value === 10 && p2[15].value === 0.1 &&
        !!p3 && p3[9].value === 333333 && p3[15].value === 3333.33 &&
        !!coupon && coupon[10].value === 10000 && coupon[12].value === 10000 && coupon[11].value === 0 &&
        coupon[7].value === '代金券' &&
        !!debt && debt[7].value === '回款' &&
        created.data.totals.incomeCents === expected.incomeCents &&
        created.data.totals.expenseCents === expected.expenseCents &&
        created.data.totals.balanceCents === expected.balanceCents,
      note: '分列 p1/p2/p3=' + [p1 && p1[9].value, p2 && p2[9].value, p3 && p3[9].value].join('/') +
        ' 元列=' + [p1 && p1[15].value, p2 && p2[15].value, p3 && p3[15].value].join('/') +
        ' 券分/实收分=' + (coupon && coupon[12].value) + '/' + (coupon && coupon[11].value) +
        ' 类型 券/回款=' + (coupon && coupon[7].value) + '/' + (debt && debt[7].value) +
        ' 合计 收/支/余=' + created.data.totals.incomeCents + '/' + created.data.totals.expenseCents + '/' + created.data.totals.balanceCents +
        '（＝预期 ' + expected.incomeCents + '/' + expected.expenseCents + '/' + expected.balanceCents + '，待确认不合计）',
    };
  });

  // ---------- EXP-03 越权与过期 ----------
  await scenario('EXP-03', 'sales/另一租户拒绝；令牌单活刷新；15 分钟过期；撤财务资格即时拒；无公开 URL', withCase(['BOOK-01'], {
    account_sessions: [financeACtx().record, salesACtx().record, staffACtx().record, userXCtx().record, financeBCtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const forbidden = [
      await createJob(salesACtx().token),
      await createJob(staffACtx().token),
      await createJob(userXCtx().token),
      await createJob(financeBCtx().token, { bookId: 'work:leicheng' }),
    ];
    const created = await createJob(fin);
    const status1 = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const status2 = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const oldToken = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status1.data.downloadToken }));
    const newToken = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status2.data.downloadToken }));
    await ledgerExport._test.expireJobToken(created.data.jobId);
    const expired = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status2.data.downloadToken }));
    const status3 = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const refreshed = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status3.data.downloadToken }));
    // 撤财务资格：快照重放后改 membership 角色，旧 context 立即拒
    const snap = {};
    ['accounts', 'tenant_memberships', 'owner_entitlements', 'account_sessions', 'request_keys', 'users', 'ledger_books', 'ledger_entries', 'oil_records', 'export_jobs'].forEach(function (name) {
      snap[name] = mock.snapshot(name);
    });
    snap.tenant_memberships = snap.tenant_memberships.map(function (m) {
      return m.memberId === 'mem-finance-a' ? Object.assign({}, m, { role: 'staff' }) : m;
    });
    mock.reset(snap);
    const revoked = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const allText = JSON.stringify([forbidden, status1, status2, oldToken, newToken, expired, status3, refreshed, revoked]);
    return {
      pass: forbidden.every(function (r) { return r.code === 'FORBIDDEN' || r.code === 'NOT_FOUND'; }) &&
        forbidden[0].code === 'FORBIDDEN' && forbidden[3].code === 'NOT_FOUND' &&
        created.code === 0 && oldToken.code === 'TOKEN_INVALID' && newToken.code === 0 &&
        expired.code === 'TOKEN_EXPIRED' && status3.code === 0 && refreshed.code === 0 &&
        revoked.code === 'CONTEXT_EXPIRED' &&
        allText.indexOf('http://') === -1 && allText.indexOf('https://') === -1,
      note: '越权=' + forbidden.map(function (r) { return r.code; }).join(',') +
        ' 旧令牌=' + oldToken.code + ' 新令牌=' + newToken.code + ' 过期=' + expired.code +
        ' 刷新后再下载=' + refreshed.code + ' 撤权=' + revoked.code + ' 公开URL=0',
    };
  });

  // ---------- EXP-04 快照与分页 ----------
  await scenario('EXP-04', 'asOf 一致快照：生成后新增/软删不改文件；声明行数＝唯一业务行数', withCase(['BOOK-01'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const created = await createJob(fin);
    const status = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const beforeDownload = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status.data.downloadToken }));
    const originalSha = created.data.sha256;
    const originalCounts = created.data.rowCounts;
    const snap = {};
    ['accounts', 'tenant_memberships', 'owner_entitlements', 'account_sessions', 'request_keys', 'users', 'ledger_books', 'ledger_entries', 'oil_records', 'export_jobs'].forEach(function (name) {
      snap[name] = mock.snapshot(name);
    });
    for (let i = 1; i <= 5; i += 1) {
      snap.ledger_entries.push({
        _id: 'post-new-' + i, tenant_id: 'leicheng', bookId: 'work:leicheng', direction: 'income',
        category_key: 'fuel', category_text: '加油', amountCents: 999, amount: 9.99,
        occurred_at: F.meta.base, confirmed: true, source_type: 'manual', version: 1, deleted: false,
        settlement_key: 'sk-post-' + i, store_name_snapshot: '', remark: 'after-asOf',
      });
    }
    snap.ledger_entries = snap.ledger_entries.map(function (row, index) {
      if (index < 3 && row.caseTag === 'BOOK-01') return Object.assign({}, row, { deleted: true });
      return row;
    });
    mock.reset(snap);
    const afterDownload = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status.data.downloadToken }));
    const wb = await readWorkbook(afterDownload);
    const ids = wb ? rowsByKind(wb, 'confirmed').map(function (r) { return String(r.cells[1].value); }) : [];
    const meta = wb ? metaOf(wb) : {};
    return {
      pass: created.code === 0 && beforeDownload.code === 0 && !!wb &&
        afterDownload.code === 0 && afterDownload.data.sha256 === originalSha &&
        afterDownload.data.rowCounts.total === originalCounts.total &&
        JSON.stringify(afterDownload.data.rowCounts) === JSON.stringify(originalCounts) &&
        ids.indexOf('post-new-1') === -1 && ids.indexOf('post-new-5') === -1 &&
        ids.length === originalCounts.confirmed &&
        meta.uniqueIds === originalCounts.total,
      note: 'sha不变=' + (afterDownload.data.sha256 === originalSha) + ' 行数不变=' + (JSON.stringify(afterDownload.data.rowCounts) === JSON.stringify(originalCounts)) +
        '（' + originalCounts.total + '）新增不可见=' + (ids.indexOf('post-new-1') === -1) + ' 唯一ID=' + meta.uniqueIds,
    };
  });

  // ---------- EXP-05 公式注入 ----------
  await scenario('EXP-05', '备注 =HYPERLINK/+CMD/-1+2/@SUM：全部字符串单元格；公式单元格 0；不外链', (function () {
    const seed = seedBase({ account_sessions: [financeACtx().record] });
    seed.ledger_entries = copyRows(F.exp.confirmed).filter(function (row) { return row._id.indexOf('exp-note-') === 0; });
    return seed;
  })(), async function () {
    const fin = financeACtx().token;
    const created = await createJob(fin);
    const status = await callX(v2('status', fin, { jobId: created.data.jobId }));
    const download = await callX(v2('download', fin, { jobId: created.data.jobId, downloadToken: status.data.downloadToken }));
    const wb = await readWorkbook(download);
    let formulaCount = 0;
    if (wb) {
      wb.eachSheet(function (ws) {
        ws.eachRow(function (row) {
          row.eachCell(function (cell) { if (cell.type === Excel.ValueType.Formula) formulaCount += 1; });
        });
      });
    }
    const noteCellIsString = function (needle) {
      if (!wb) return false;
      return workbookRows(wb).some(function (r) {
        return r.cells[14] && String(r.cells[14].value) === needle && r.cells[14].type === Excel.ValueType.String;
      });
    };
    const hyper = wb ? rowByKey(wb, 'exp-note-hyperlink') : null;
    const plus = wb ? rowByKey(wb, 'exp-note-plus') : null;
    const minus = wb ? rowByKey(wb, 'exp-note-minus') : null;
    const at = wb ? rowByKey(wb, 'exp-note-at') : null;
    return {
      pass: created.code === 0 && download.code === 0 && !!wb &&
        formulaCount === 0 &&
        noteCellIsString('HYPERLINK("http://evil.example")') &&
        noteCellIsString('+CMD') &&
        noteCellIsString('-1+2') &&
        noteCellIsString('@SUM(A1:A2)') &&
        !!hyper && !!plus && !!minus && !!at,
      note: '公式单元格=' + formulaCount +
        ' 四条风险备注均字符串单元格=' + ['HYPERLINK("http://evil.example")', '+CMD', '-1+2', '@SUM(A1:A2)'].every(noteCellIsString),
    };
  });

  // ---------- EXP-06 失败恢复 ----------
  await scenario('EXP-06', '第批失败不返回伪文件；同 key 重试不重复行；空账本仅表头；分 sheet 总数不丢', withCase(['BOOK-01'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const key = idem('exp06');
    ledgerExport._test.failNextBatch(1);
    const failed = await callX(v2('create', fin, { bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: key }));
    const failedStatus = await callX(v2('status', fin, { jobId: failed.data.jobId }));
    const failedDownload = await callX(v2('download', fin, { jobId: failed.data.jobId, downloadToken: 'dl_none' }));
    ledgerExport._test.clearFailure();
    const retried = await callX(v2('create', fin, { bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: key }));
    const retryStatus = await callX(v2('status', fin, { jobId: retried.data.jobId }));
    const retryDownload = await callX(v2('download', fin, { jobId: retried.data.jobId, downloadToken: retryStatus.data.downloadToken }));
    const retryWb = await readWorkbook(retryDownload);
    const retryMeta = retryWb ? metaOf(retryWb) : {};
    const empty = await callX(v2('create', fin, { bookId: 'manual-empty', periodType: 'month', period: MONTH, clientRequestId: idem('exp06b') }));
    const emptyStatus = await callX(v2('status', fin, { jobId: empty.data.jobId }));
    const emptyDownload = await callX(v2('download', fin, { jobId: empty.data.jobId, downloadToken: emptyStatus.data.downloadToken }));
    const emptyWb = await readWorkbook(emptyDownload);
    const emptyCounts = emptyWb ? rowCountsByKind(emptyWb) : { confirmed: 0, pending: 0, amendment: 0, summary: 0 };
    return {
      pass: failed.code === 0 && failed.data.status === 'failed' && failed.data.error === 'EXPORT_BATCH_FAILED' &&
        !failed.data.sha256 && !failed.data.fileName &&
        failedStatus.code === 0 && failedStatus.data.status === 'failed' && failedStatus.data.downloadToken === undefined &&
        failedDownload.code === 'NOT_READY' &&
        retried.code === 0 && retried.data.status === 'succeeded' &&
        retryDownload.code === 0 && !!retryWb && retryMeta.uniqueIds === retried.data.rowCounts.total &&
        empty.code === 0 && empty.data.rowCounts.total === 0 &&
        emptyDownload.code === 0 && !!emptyWb && emptyCounts.confirmed === 0,
      note: '失败=' + failed.data.status + '/' + failed.data.error + ' 无伪文件=' + (!failed.data.fileName) +
        ' 失败无令牌=' + (failedStatus.data.downloadToken === undefined) + ' 下载=' + failedDownload.code +
        ' 重试=' + retried.data.status + '/唯一ID=' + retryMeta.uniqueIds +
        ' 空本=' + empty.data.rowCounts.total + ' 空本业务行=' + emptyCounts.confirmed,
    };
  });

  // ---------- 附加：十份 context-v2（跨 runner 复验） ----------
  await scenario('B05-CTX2', 'context-v2 十份副本逐字节一致（run-export 侧复验）', seedBase(), async function () {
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
    return { pass: allEqual, note: '10/10 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16) };
  });

  // ---------- B05-R1（X 裁定 2026-10-11）：status 成功补 asOf/expiresAt；非成功不投影 ----------
  await scenario('B05-R1', 'status 成功：asOf=job.asOf 且 ISO；expiresAt=tokenExpiresAt（15min）且≠job.expiresAt（24h 文件保留）；缺 asOf→null 恒在；queued/failed 不投影', withCase(['BOOK-01'], {
    account_sessions: [financeACtx().record],
  }), async function () {
    const fin = financeACtx().token;
    const has = function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); };
    const isoRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
    const snapAll = function () {
      const snap = {};
      ['accounts', 'tenant_memberships', 'owner_entitlements', 'account_sessions', 'request_keys', 'users', 'ledger_books', 'ledger_entries', 'oil_records', 'export_jobs'].forEach(function (name) {
        snap[name] = mock.snapshot(name);
      });
      return snap;
    };
    // 1) 成功：asOf=job.asOf（ISO）；expiresAt=tokenExpiresAt（令牌 15min），tokenExpiresAt 保留
    const created = await createJob(fin);
    const jobId = created.data.jobId;
    const jobRow = mock.snapshot('export_jobs').filter(function (row) { return row._id === jobId; })[0];
    const status = await callX(v2('status', fin, { jobId: jobId }));
    const tokenMs = Date.parse(String(status.data.expiresAt));
    const ttl = ledgerExport._test.constants.tokenTtlMs;
    const nowMs = Date.now();
    // 2) 成功但 job 缺 asOf → 字段恒在、值为 null（不读当前时间伪造）
    const snapNoAsOf = snapAll();
    snapNoAsOf.export_jobs = snapNoAsOf.export_jobs.map(function (row) {
      if (row._id !== jobId) return row;
      const copy = Object.assign({}, row);
      delete copy.asOf;
      return copy;
    });
    mock.reset(snapNoAsOf);
    const statusNoAsOf = await callX(v2('status', fin, { jobId: jobId }));
    // 3) queued（job 自带 asOf）→ 响应不投影这两个字段
    const snapQueued = snapAll();
    snapQueued.export_jobs = snapQueued.export_jobs.concat([{
      _id: 'job_b05r1_queued', tenantId: 'leicheng', asOf: '2026-10-11T00:00:00.000Z',
      status: 'queued', rowCounts: null, error: null,
    }]);
    mock.reset(snapQueued);
    const queued = await callX(v2('status', fin, { jobId: 'job_b05r1_queued' }));
    // 4) failed（vCreate 同样写入 asOf）→ 响应不投影
    ledgerExport._test.failNextBatch(1);
    const failedCreated = await callX(v2('create', fin, { bookId: 'work:leicheng', periodType: 'month', period: MONTH, clientRequestId: idem('b05r1') }));
    ledgerExport._test.clearFailure();
    const failedStatus = await callX(v2('status', fin, { jobId: failedCreated.data.jobId }));
    return {
      pass: created.code === 0 && status.code === 0 && !!jobRow &&
        has(status.data, 'asOf') && isoRe.test(String(status.data.asOf)) && status.data.asOf === jobRow.asOf &&
        has(status.data, 'tokenExpiresAt') && has(status.data, 'expiresAt') &&
        status.data.expiresAt === status.data.tokenExpiresAt && isoRe.test(String(status.data.expiresAt)) &&
        tokenMs > nowMs - 1000 && tokenMs <= nowMs + ttl + 60000 &&
        tokenMs !== Number(jobRow.expiresAt) &&
        !!status.data.downloadToken && status.data.sha256 === created.data.sha256 &&
        statusNoAsOf.code === 0 && has(statusNoAsOf.data, 'asOf') && statusNoAsOf.data.asOf === null && has(statusNoAsOf.data, 'expiresAt') &&
        queued.code === 0 && queued.data.status === 'queued' && !has(queued.data, 'asOf') && !has(queued.data, 'expiresAt') &&
        failedCreated.code === 0 && failedCreated.data.status === 'failed' &&
        failedStatus.code === 0 && failedStatus.data.status === 'failed' && !has(failedStatus.data, 'asOf') && !has(failedStatus.data, 'expiresAt'),
      note: '成功 asOf=ISO ' + isoRe.test(String(status.data.asOf)) + ' 且=job.asOf ' + (status.data.asOf === jobRow.asOf) +
        '；expiresAt=tokenExpiresAt ' + (status.data.expiresAt === status.data.tokenExpiresAt) + '（距now≈' + Math.round((tokenMs - nowMs) / 60000) + 'min）且≠job.expiresAt(24h) ' + (tokenMs !== Number(jobRow.expiresAt)) +
        '；缺asOf→null 恒在 ' + (has(statusNoAsOf.data, 'asOf') && statusNoAsOf.data.asOf === null && has(statusNoAsOf.data, 'expiresAt')) +
        '；queued 无字段 ' + (!has(queued.data, 'asOf') && !has(queued.data, 'expiresAt')) + '（status=' + queued.data.status + '）' +
        '；failed 无字段 ' + (!has(failedStatus.data, 'asOf') && !has(failedStatus.data, 'expiresAt')) + '（status=' + failedStatus.data.status + '）',
    };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B05 run-export（离线 / mock / 合成夹具 / 真实 XLSX：exceljs@4.4.0 本地生成＋读回）');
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
  logLines.push('EXPORT-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身＋exceljs 真实字节（本地读回）；真云上传/下载、微信、真机、独立审查未验证；不建集合、零云写。');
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
      console.error('[run-export] SENSITIVE_OUTPUT_BLOCKED');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['EXP-01', 'EXP-02', 'EXP-03', 'EXP-04', 'EXP-05', 'EXP-06'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = { 'B05-CTX2': pick('B05-CTX2').pass ? 'PASS' : 'FAIL', 'B05-R1': pick('B05-R1').pass ? 'PASS' : 'FAIL' };
    fs.writeFileSync(path.join(dir, 'export-results.json'), JSON.stringify({
      task: 'JADE-V2-B05', part: 'export', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-export.log'), logText + '\n', 'utf8');
    if (!mergeTestResults(dir, cases, addenda)) return;
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

const SOURCE_FILES = {
  ledgerBook: 'cloudfunctions/ledgerBook/index.js',
  ledgerList: 'cloudfunctions/ledgerList/index.js',
  ledgerExport: 'cloudfunctions/ledgerExport/index.js',
  xlsxExport: 'cloudfunctions/ledgerExport/lib/xlsx-export.js',
  chartInjector: 'cloudfunctions/ledgerExport/lib/chart-injector.js',
  exportJobs: 'cloudfunctions/ledgerExport/lib/export-jobs.js',
  runBooks: 'tools/local-test/jade-v2/run-books.js',
  runExport: 'tools/local-test/jade-v2/run-export.js',
  fixture: 'tools/local-test/jade-v2/fixtures/books.json',
};

const NUM_META = {
  'BOOK-01': { source: 'ledgerList', fixture: { books: ['work', 'manualA', 'manualB', 'yincheng'] }, expected: { 各列表汇总不串: true, 伪book拒绝: true, 旧请求不污染新本: true } },
  'BOOK-02': { source: 'ledgerBook', fixture: { finance创建: '手工账本C' }, expected: { 双方同一本: true, 订单仅work: true, 手工本自动订单行0: true, 同名拒绝: true } },
  'BOOK-03': { source: 'ledgerList', fixture: { manager手工: true, 旧pending: 1 }, expected: { manager直接确认: true, 旧pending不自动确认: true, '订单用券归B07': true } },
  'BOOK-04': { source: 'ledgerList', fixture: { 主订单: 'o-main', 券附属: 'e-coupon' }, expected: { 双向关联: true, 附属改删0成功: true, 同tenant同book: true } },
  'BOOK-05': { source: 'ledgerList', fixture: { 旧无bookId: 100, 新手工本: 1 }, expected: { 旧100只在work: true, 查询不回填: true, 新本只有1条: true } },
  'BOOK-06': { source: 'ledgerList', fixture: { 手工本选中: true, 回款: 'e-debt' }, expected: { 回款仍走work: true, 客户消费增量0: true } },
  'SEC-01': { source: 'ledgerExport', fixture: { 角色: ['sales', 'staff', 'user', 'finance跨租户'], 动作: '三函数全动作' }, expected: { 禁止请求成功数: 0, 非按钮隐藏: '服务端实测' } },
  'EXP-01': { source: 'xlsxExport', fixture: { 已确认: 10001, 待确认: 7, 含券附属: true }, expected: { 业务行: 10008, 分区: true, 汇总只: 10001, 关系可追: true } },
  'EXP-02': { source: 'xlsxExport', fixture: { 分: [1, 10, 333333], 券: 10000, 回款: 50000 }, expected: { 分列精确: true, 元列一致: true, 券非现金: true, 待确认不合计: true } },
  'EXP-03': { source: 'ledgerExport', fixture: { 越权: ['sales', 'staff', 'user', '另一租户'], 过期: '15分钟' }, expected: { 全部拒绝: true, 永久公开URL: 0, 刷新后可下载: true } },
  'EXP-04': { source: 'ledgerExport', fixture: { 生成后新增5: true, 软删3: true }, expected: { asOf一致快照: true, 声明行数实际一致: true, 不混版本: true } },
  'EXP-05': { source: 'xlsxExport', fixture: { 备注: ['HYPERLINK', '+CMD', '-1+2', '@SUM'] }, expected: { 字符串单元格: true, 公式单元格: 0, 不外链: true } },
  'EXP-06': { source: 'ledgerExport', fixture: { 第批失败: true, 空账本: true, 大容量: '10001+7' }, expected: { 恢复不重复行: true, 失败不返回伪文件: true, 空本业务0: true, 分sheet总数不丢: true } },
};

function mergeTestResults(dir, expCases, expAddenda) {
  const booksPath = path.join(dir, 'books-results.json');
  if (!fs.existsSync(booksPath)) {
    console.error('[run-export] 未找到 books-results.json；先运行 run-books.js --emit 同目录后再合并 test-results.json');
    process.exitCode = 2;
    return false;
  }
  const books = JSON.parse(fs.readFileSync(booksPath, 'utf8'));
  const evidenceHashes = {};
  ['run-books.log', 'run-export.log'].forEach(function (name) {
    const buf = fs.readFileSync(path.join(dir, name));
    evidenceHashes[name] = { bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const sourceHashes = {};
  Object.keys(SOURCE_FILES).forEach(function (key) {
    const buf = fs.readFileSync(path.join(ROOT, SOURCE_FILES[key]));
    sourceHashes[key] = { path: SOURCE_FILES[key], bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const notes = {};
  books.cases.concat(expCases).forEach(function (row) { notes[row.caseId] = row; });
  const order = ['BOOK-01', 'BOOK-02', 'BOOK-03', 'BOOK-04', 'BOOK-05', 'BOOK-06', 'EXP-01', 'EXP-02', 'EXP-03', 'EXP-04', 'EXP-05', 'EXP-06', 'SEC-01'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-export] test-results 缺 caseId: ' + missing.join(','));
    process.exitCode = 2;
    return false;
  }
  const outCases = order.map(function (id) {
    const meta = NUM_META[id];
    const row = notes[id];
    const evidence = ['BOOK-01', 'BOOK-02', 'BOOK-03', 'BOOK-04', 'BOOK-05', 'BOOK-06', 'SEC-01'].indexOf(id) !== -1
      ? 'run-books.log' : 'run-export.log';
    return {
      caseId: id,
      spec: 'JADE-V2.0',
      sourceHash: sourceHashes[meta.source].sha256,
      environment: 'local',
      fixture: meta.fixture,
      expected: meta.expected,
      actual: row.note,
      result: row.result,
      evidence: ['output/jade-v2-delivery/B05/' + evidence],
      device: null,
      reviewer: null,
    };
  });
  const passCount = outCases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B05',
    spec: 'JADE-V2.0',
    date: new Date().toISOString().slice(0, 10),
    head: HEAD,
    environment: 'local(mock 内存替身＋合成夹具＋最小 XML 序列化缝)',
    sourceHashes: sourceHashes,
    evidenceHashes: evidenceHashes,
    counts: { total: outCases.length, pass: passCount, fail: outCases.length - passCount },
    cases: outCases,
    addenda: Object.assign({}, books.addenda, expAddenda),
    unverified: [
      '真实云/集合/索引/部署：未验证（export_jobs 已登记 X00-F6 未创建；创建与索引待 X00-F4 逐项授权）',
      '真实 .xlsx 可打开与 exceljs@4.4.0 一致性：部署前置（本包不装库，离线用最小 XML 序列化缝）',
      'job 行清理策略：令牌/文件 24h 失效、job 行保留 7 天（部署前 X 冻结）',
      'BOOK-03 订单/用券确认：属 B07（oilRecord.completeV2/userList.confirmRecordV2），B05 不越白名单',
      '真机与微信运行时：未验证',
    ],
  }, null, 2) + '\n', 'utf8');
  return true;
}

main().catch(function (err) {
  console.error('run-export fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
