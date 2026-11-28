/**
 * R6 导出日期区间 / 备注图片 / 原生统计图 —— 本地真实 XLSX 专项。
 *
 * LIMIT: 云 SDK 与云存储下载为内存替身；ExcelJS 4.4.0 和 JSZip 生成/读回真实工作簿字节。
 * 不部署、不写真实云、不声称微信或真机通过。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const Module = require('module');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const candidates = [
  path.join(ROOT, 'output', 'jade-v2-1', 'B02', 'runtime', 'node_modules'),
  path.join(ROOT, 'output', 'jade-v2-1', 'r6-client-ledger-reminder-20261124',
    'deploy-20261124-name-debt', 'readback', 'ledgerExport', 'node_modules'),
];
for (let i = 0; i < candidates.length; i += 1) {
  if (fs.existsSync(path.join(candidates[i], 'exceljs')) && fs.existsSync(path.join(candidates[i], 'jszip'))) {
    process.env.NODE_PATH = (process.env.NODE_PATH ? process.env.NODE_PATH + path.delimiter : '') + candidates[i];
    Module._initPaths();
    break;
  }
}

const Excel = require('exceljs');
const JSZip = require('jszip');
const mock = require(MOCK).__mock;
const ledgerExport = require(path.join(ROOT, 'cloudfunctions', 'ledgerExport', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'ledgerBook', 'lib', 'context-v2.js'));
const xlsxExport = require(path.join(ROOT, 'cloudfunctions', 'ledgerExport', 'lib', 'xlsx-export.js'));
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'books.json'), 'utf8'));

const TENANT = 'leicheng';
const BOOK = 'work:' + TENANT;
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl9sAAAAASUVORK5CYII=',
  'base64'
);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function requestId(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
}

function contextOf() {
  const account = fixture.identities.accounts.filter(function (row) { return row.accountId === 'acct-owner-a'; })[0];
  const built = contextV2.buildContextRecord({
    accountId: account.accountId,
    identity: 'owner',
    tenantId: TENANT,
    memberId: null,
    role: null,
    authVersion: account.authVersion,
    now: Date.now(),
  });
  return {
    token: built.token,
    record: Object.assign({ _id: 'ctx-export-range' }, built.record),
  };
}

function seed() {
  const ctx = contextOf();
  const data = {
    accounts: clone(fixture.identities.accounts),
    tenant_memberships: clone(fixture.identities.memberships),
    owner_entitlements: clone(fixture.identities.entitlements),
    account_sessions: [ctx.record],
    request_keys: [],
    users: clone(fixture.identities.users),
    ledger_books: clone(fixture.books),
    ledger_entries: [
      {
        _id: 'range-start', tenant_id: TENANT, bookId: BOOK, direction: 'income',
        category_key: 'other', category_text: '其他', amountCents: 10001, amount: 100.01,
        occurred_at: '2026-10-31T16:00:00.000Z', confirmed: true,
        confirmed_at: '2026-11-01T01:00:00.000Z', source_type: 'manual',
        store_id: 'u-user-a', store_name_snapshot: '测试门店',
        created_by_name: '业务甲', created_by_role: 'sales', category_text: '运输',
        remark: '=1+1', remarkFileIds: ['cloud://img-one'],
        version: 1, deleted: false,
      },
      {
        _id: 'range-end', tenant_id: TENANT, bookId: BOOK, direction: 'expense',
        category_key: 'other', category_text: '其他', amountCents: 20002, amount: 200.02,
        occurred_at: '2026-11-27T15:59:59.999Z', confirmed: true,
        confirmed_at: '2026-11-27T16:10:00.000Z', source_type: 'manual',
        store_name_snapshot: '测试门店', remark: '结束日当天', remarkFileIds: [],
        version: 1, deleted: false,
      },
      {
        _id: 'range-outside', tenant_id: TENANT, bookId: BOOK, direction: 'income',
        category_key: 'other', category_text: '其他', amountCents: 99999, amount: 999.99,
        occurred_at: '2026-11-27T16:00:00.000Z', confirmed: true,
        confirmed_at: '2026-11-28T01:00:00.000Z', source_type: 'manual',
        store_name_snapshot: '测试门店', remark: '范围外', remarkFileIds: [],
        version: 1, deleted: false,
      },
      {
        _id: 'range-pending', tenant_id: TENANT, bookId: BOOK, direction: 'income',
        category_key: 'other', category_text: '其他', amountCents: 30003, amount: 300.03,
        occurred_at: '2026-11-10T02:00:00.000Z', confirmed: false,
        confirmed_at: null, source_type: 'manual', store_name_snapshot: '测试门店',
        remark: '待确认不合计', remarkFileIds: ['cloud://img-two', 'cloud://img-missing'],
        version: 1, deleted: false,
      },
    ],
    oil_records: [{
      _id: 'range-oil', tenant_id: TENANT, user_openid: 'openid-user-a', customerId: 'u-user-a',
      paid_amount: 40, debt_amount: 10, couponAmountCents: 500, receivableAmountCents: 5500,
      amount: 50, recorded_at: '2026-11-05T16:00:00.000Z', confirmed: true,
      confirmed_at: '2026-11-06T01:00:00.000Z', operator_name: '业务甲', operator_role: 'sales',
      category_text: '加油', remark: '订单账单', remarkFileIds: [], deleted: false,
    }],
    export_jobs: [],
  };
  return { data: data, ctx: ctx };
}

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

async function exportRange(extra) {
  const world = seed();
  mock.reset(world.data);
  mock.setFile('cloud://img-one', PNG);
  mock.setFile('cloud://img-two', PNG);
  const created = await ledgerExport.main(v2('create', world.ctx.token, Object.assign({
    bookId: BOOK,
    periodType: 'range',
    startDate: '2026-11-01',
    endDate: '2026-11-27',
    includePending: true,
    includeImages: true,
    clientRequestId: requestId('range'),
  }, extra || {})));
  if (created.code !== 0 || created.data.status !== 'succeeded') return { created: created };
  const status = await ledgerExport.main(v2('status', world.ctx.token, { jobId: created.data.jobId }));
  const download = await ledgerExport.main(v2('download', world.ctx.token, {
    jobId: created.data.jobId,
    downloadToken: status.data.downloadToken,
  }));
  return { created: created, status: status, download: download };
}

const results = [];
let evidenceBuffer = null;
function record(id, pass, detail) {
  results.push({ id: id, pass: !!pass, detail: detail });
}

async function testRangeBounds() {
  const p = ledgerExport._test.periodRange;
  const leap = p('range', '', '2024-02-01', '2024-02-29');
  const invalid = p('range', '', '2026-02-29', '2026-03-01');
  const max = p('range', '', '2026-01-01', '2027-01-01');
  const over = p('range', '', '2026-01-01', '2027-01-02');
  const legacy = p('month', '2026-11');
  record(
    'R6-EXP-RANGE-01',
    leap && leap.startDate === '2024-02-01' && leap.endDate === '2024-02-29' &&
      leap.end - leap.start === 29 * 24 * 60 * 60 * 1000 &&
      invalid === null && max && max.rangeDays === 366 && over === null &&
      legacy && legacy.startDate === '2026-11-01' && legacy.endDate === '2026-11-30',
    '闰日/非法日/366天上限/旧 month'
  );
}

async function testWorkbook() {
  const out = await exportRange();
  if (!out.created || out.created.code !== 0 || out.created.data.status !== 'succeeded') {
    record('R6-EXP-RANGE-02', false, 'create=' + JSON.stringify(out.created));
    return;
  }
  const buffer = Buffer.from(out.download.data.contentBase64, 'base64');
  evidenceBuffer = buffer;
  const workbook = new Excel.Workbook();
  await workbook.xlsx.load(buffer);
  const sheetNames = workbook.worksheets.map(function (sheet) { return sheet.name; }).join(',');
  const counts = out.created.data.rowCounts;
  const detail = workbook.getWorksheet('全部账单明细');
  const summary = workbook.getWorksheet('财务摘要');
  const monthly = workbook.getWorksheet('月度汇总');
  const customers = workbook.getWorksheet('客户往来');
  const operators = workbook.getWorksheet('业务员业绩');
  const categories = workbook.getWorksheet('用途分类汇总');
  const stats = workbook.getWorksheet('统计图');
  const images = workbook.getWorksheet('图片附件');
  const notes = workbook.getWorksheet('数据说明');
  const confirmedSheet = workbook.getWorksheet('已确认');
  const detailHeader = confirmedSheet.getRow(1).values.slice(1).map(function (value) { return String(value || ''); });
  let manualRow = null;
  let oilRow = null;
  confirmedSheet.eachRow(function (row, rowNumber) {
    if (rowNumber === 1) return;
    if (String(row.getCell(2).value) === 'range-start') manualRow = row;
    if (String(row.getCell(2).value) === 'range-oil') oilRow = row;
  });
  function findRow(sheet, predicate) {
    if (!sheet) return null;
    let found = null;
    sheet.eachRow(function (row, rowNumber) {
      if (!found && predicate(row, rowNumber)) found = row;
    });
    return found;
  }
  function findById(sheet, id) {
    return findRow(sheet, function (row) { return String(row.getCell(2).value || '') === id; });
  }
  function findByLabel(sheet, label, column) {
    const col = Number(column) || 1;
    return findRow(sheet, function (row, rowNumber) {
      return rowNumber > 1 && String(row.getCell(col).value || '') === label;
    });
  }
  function metric(label) {
    const row = findByLabel(summary, label, 1);
    return row ? row.getCell(2).value : null;
  }
  const detailRows = [];
  detail.eachRow(function (row, rowNumber) {
    if (rowNumber >= 5) detailRows.push(row);
  });
  const detailIds = detailRows.map(function (row) { return String(row.getCell(2).value || ''); });
  const detailStart = findById(detail, 'range-start');
  const detailOil = findById(detail, 'range-oil');
  const detailPending = findById(detail, 'range-pending');
  const detailEnd = findById(detail, 'range-end');
  const monthlyNovember = findByLabel(monthly, '2026-11', 1);
  const customerA = findByLabel(customers, '客户甲', 1);
  const operatorA = findByLabel(operators, '业务甲', 1);
  const categoryTransport = findRow(categories, function (row, rowNumber) {
    return rowNumber > 1 && row.getCell(1).value === '运输' && row.getCell(2).value === '收入';
  });
  const statsStart = findByLabel(stats, '11-01', 1);
  const statsOil = findByLabel(stats, '11-06', 1);
  const statsEnd = findByLabel(stats, '11-27', 1);
  let formulas = 0;
  workbook.eachSheet(function (sheet) {
    sheet.eachRow(function (row) {
      row.eachCell(function (cell) { if (cell.type === Excel.ValueType.Formula) formulas += 1; });
    });
  });
  const zip = await JSZip.loadAsync(buffer);
  const chartNames = Object.keys(zip.files).filter(function (name) { return /^xl\/charts\/chart\d+\.xml$/.test(name); });
  const mediaNames = Object.keys(zip.files).filter(function (name) { return /^xl\/media\/image\d+\./.test(name); });
  const chartText = chartNames.length ? await zip.file(chartNames[0]).async('string') : '';
  let workbookText = '';
  for (const name of Object.keys(zip.files)) {
    if (/\.xml$/.test(name)) workbookText += await zip.file(name).async('string');
  }
  const detailTimeOk = detailStart && String(detailStart.getCell(3).value) === '2026-11-01 00:00:00';
  const detailPendingOk = detailPending && String(detailPending.getCell(5).value) === '待确认';
  const exactIds = detailIds.slice().sort().join(',') ===
    ['range-end', 'range-oil', 'range-pending', 'range-start'].join(',');
  const totalsOk =
    out.created.data.totals.accountingIncomeCents === 14501 &&
    out.created.data.totals.expenseCents === 20002 &&
    out.created.data.totals.accountingBalanceCents === -5501 &&
    out.created.data.totals.receivableCents === 15501 &&
    out.created.data.totals.receiptCents === 14001 &&
    out.created.data.totals.couponCents === 500 &&
    out.created.data.totals.debtCents === 1000 &&
    out.created.data.totals.customerCount === 1 &&
    out.created.data.totals.operatorCount === 1;
  const summaryOk =
    Number(metric('已确认账单')) === 3 &&
    Number(metric('待确认账单')) === 1 &&
    Number(metric('入账收入(元)')) === 145.01 &&
    Number(metric('支出合计(元)')) === 200.02 &&
    Number(metric('收支结余(元)')) === -55.01 &&
    Number(metric('业务应收(元)')) === 155.01 &&
    Number(metric('实收合计(元)')) === 140.01 &&
    Number(metric('券抵扣(元)')) === 5 &&
    Number(metric('未收欠款(元)')) === 10 &&
    Math.abs(Number(metric('收款率')) - (140.01 / 155.01)) < 0.000001;
  const aggregatesOk =
    !!monthlyNovember &&
    Number(monthlyNovember.getCell(2).value) === 3 &&
    Number(monthlyNovember.getCell(3).value) === 1 &&
    Number(monthlyNovember.getCell(4).value) === 145.01 &&
    Number(monthlyNovember.getCell(5).value) === 200.02 &&
    !!customerA && Number(customerA.getCell(2).value) === 2 &&
    Number(customerA.getCell(3).value) === 0 &&
    Number(customerA.getCell(4).value) === 145.01 &&
    Number(customerA.getCell(6).value) === 155.01 &&
    !!operatorA && Number(operatorA.getCell(3).value) === 2 &&
    Number(operatorA.getCell(4).value) === 0 &&
    Number(operatorA.getCell(5).value) === 145.01 &&
    !!categoryTransport && Number(categoryTransport.getCell(3).value) === 1 &&
    Number(categoryTransport.getCell(5).value) === 100.01;
  const diagnostics = {
    counts: counts.confirmed === 3 && counts.pending === 1 && counts.total === 4,
    sheets: sheetNames === '全部账单明细,财务摘要,月度汇总,客户往来,业务员业绩,用途分类汇总,统计图,图片附件,已确认,待确认原单,待确认更正,数据说明',
    firstSheet: workbook.worksheets[0].name === '全部账单明细',
    detailHeader: detail && String(detail.getCell('A4').value) === '序号' &&
      String(detail.getCell('L4').value) === '业务员/经办人',
    times: detailTimeOk && detailPendingOk && exactIds,
    fields: !!detailStart && String(detailStart.getCell(9).value) === '客户甲' &&
      String(detailStart.getCell(11).value) === '一号店' &&
      String(detailStart.getCell(12).value) === '业务甲',
    amounts: !!detailOil && Number(detailOil.getCell(7).value) === 45 &&
      Number(detailOil.getCell(17).value) === 40,
    totals: totalsOk,
    summary: summaryOk,
    aggregates: aggregatesOk,
    statsValues: !!statsStart && !!statsOil && !!statsEnd &&
      Number(statsStart.getCell(2).value) === 100.01 &&
      Number(statsOil.getCell(2).value) === 45 &&
      Number(statsEnd.getCell(3).value) === 200.02,
    view: detail.autoFilter && detail.views[0].state === 'frozen' &&
      detail.views[0].xSplit === 3 && detail.views[0].ySplit === 4,
    print: String(detail.pageSetup.printArea || '').indexOf('A1:U') === 0,
    rawHeader: detailHeader.indexOf('客户名称') !== -1 && detailHeader.indexOf('业务员/经办人') !== -1,
    rawManual: !!manualRow && manualRow.getCell(22).value === '客户甲' &&
      manualRow.getCell(24).value === '一号店' && manualRow.getCell(25).value === '业务甲',
    rawOil: !!oilRow && Number(oilRow.getCell(30).value) === 55 && Number(oilRow.getCell(31).value) === 10,
    chart: chartNames.length === 1 && chartText.indexOf('统计图') !== -1 &&
      chartText.indexOf('$B$5:$B$31') !== -1,
    images: mediaNames.length === 2 && !!images && images.rowCount === 4,
    privacy: workbookText.indexOf('cloud://') === -1,
  };
  const imagesOk =
    counts.confirmed === 3 && counts.pending === 1 && counts.total === 4 &&
    counts.images === 3 && counts.imagesEmbedded === 2 && counts.imagesMissing === 1 &&
    sheetNames === '全部账单明细,财务摘要,月度汇总,客户往来,业务员业绩,用途分类汇总,统计图,图片附件,已确认,待确认原单,待确认更正,数据说明' &&
    workbook.worksheets[0].name === '全部账单明细' &&
    detail && String(detail.getCell('A4').value) === '序号' &&
    String(detail.getCell('B4').value) === '账单编号' &&
    String(detail.getCell('L4').value) === '业务员/经办人' &&
    detailTimeOk && detailPendingOk && exactIds &&
    !!detailStart && String(detailStart.getCell(9).value) === '客户甲' &&
    String(detailStart.getCell(10).value) === '客户甲' &&
    String(detailStart.getCell(11).value) === '一号店' &&
    String(detailStart.getCell(12).value) === '业务甲' &&
    String(detailStart.getCell(13).value) === '业务员' &&
    Number(detailStart.getCell(7).value) === 100.01 &&
    Number(detailStart.getCell(16).value) === 100.01 &&
    !!detailOil && Number(detailOil.getCell(7).value) === 45 &&
    Number(detailOil.getCell(16).value) === 55 &&
    Number(detailOil.getCell(17).value) === 40 &&
    Number(detailOil.getCell(18).value) === 5 &&
    Number(detailOil.getCell(19).value) === 10 &&
    !!detailEnd && Number(detailEnd.getCell(8).value) === 200.02 &&
    totalsOk && summaryOk && aggregatesOk &&
    !!stats && !!statsStart && Number(statsStart.getCell(2).value) === 100.01 &&
    !!statsOil && Number(statsOil.getCell(2).value) === 45 &&
    !!statsEnd && Number(statsEnd.getCell(3).value) === 200.02 &&
    formulas === 0 && images && images.rowCount === 4 && notes &&
    detail.autoFilter && detail.views[0].state === 'frozen' &&
    detail.views[0].xSplit === 3 && detail.views[0].ySplit === 4 &&
    String(detail.pageSetup.printArea || '').indexOf('A1:U') === 0 &&
    detailHeader.indexOf('客户名称') !== -1 && detailHeader.indexOf('门店名称') !== -1 &&
    detailHeader.indexOf('门店地址') !== -1 && detailHeader.indexOf('业务员/经办人') !== -1 &&
    !!manualRow && manualRow.getCell(22).value === '客户甲' &&
    manualRow.getCell(23).value === '客户甲' && manualRow.getCell(24).value === '一号店' &&
    manualRow.getCell(25).value === '业务甲' && manualRow.getCell(26).value === '业务员' &&
    manualRow.getCell(27).value === '运输' && manualRow.getCell(28).value === '手工账' &&
    Number(manualRow.getCell(30).value) === 100.01 &&
    !!oilRow && oilRow.getCell(22).value === '客户甲' &&
    oilRow.getCell(24).value === '一号店' && oilRow.getCell(25).value === '业务甲' &&
    oilRow.getCell(27).value === '加油' && oilRow.getCell(28).value === '订单账' &&
    Number(oilRow.getCell(30).value) === 55 && Number(oilRow.getCell(31).value) === 10 &&
    chartNames.length === 1 && chartText.indexOf('统计图') !== -1 &&
    chartText.indexOf('$B$5:$B$31') !== -1 && mediaNames.length === 2 &&
    workbookText.indexOf('cloud://') === -1 &&
    out.download.data.fileId === null && out.download.data.storage === 'offline-local';
  record('R6-EXP-RANGE-02', imagesOk,
    '行数=' + JSON.stringify(counts) + ' 表=' + sheetNames +
    ' 图片=' + mediaNames.length + ' 图表=' + chartNames.length + ' 公式=' + formulas +
    ' 明细ID=' + detailIds.join('/') + ' 摘要收入/支出/应收/实收=' +
    [metric('入账收入(元)'), metric('支出合计(元)'), metric('业务应收(元)'), metric('实收合计(元)')].join('/') +
    ' 诊断=' + JSON.stringify(diagnostics) +
    ' 手工=' + (manualRow ? [manualRow.getCell(22).value, manualRow.getCell(23).value, manualRow.getCell(24).value,
      manualRow.getCell(25).value, manualRow.getCell(26).value, manualRow.getCell(27).value,
      manualRow.getCell(28).value, manualRow.getCell(30).value].join('/') : 'null') +
    ' 订单=' + (oilRow ? [oilRow.getCell(22).value, oilRow.getCell(24).value, oilRow.getCell(25).value,
      oilRow.getCell(27).value, oilRow.getCell(28).value, oilRow.getCell(30).value,
      oilRow.getCell(31).value].join('/') : 'null'));
}

async function testInvalidPayloads() {
  const world = seed();
  mock.reset(world.data);
  const over = await ledgerExport.main(v2('create', world.ctx.token, {
    bookId: BOOK, periodType: 'range', startDate: '2026-01-01', endDate: '2027-01-02',
    includePending: true, includeImages: true, clientRequestId: requestId('over'),
  }));
  const conflict = await ledgerExport.main(v2('create', world.ctx.token, {
    bookId: BOOK, periodType: 'range', period: '2026-11',
    startDate: '2026-11-01', endDate: '2026-11-27',
    includePending: true, includeImages: true, clientRequestId: requestId('conflict'),
  }));
  const legacy = await ledgerExport.main(v2('create', world.ctx.token, {
    bookId: BOOK, periodType: 'month', period: '2026-11',
    includePending: true, clientRequestId: requestId('legacy'),
  }));
  record('R6-EXP-RANGE-03',
    over.code === 'INVALID_PARAM' && conflict.code === 'INVALID_PARAM' &&
      legacy.code === 0 && legacy.data.status === 'succeeded',
    '超366=' + over.code + ' 混用period=' + conflict.code + ' 旧month=' + legacy.code);
}

async function testMonthlyChart() {
  const model = xlsxExport.buildWorkbookModel({
    bookId: BOOK, bookName: '工作账本', periodType: 'range',
    period: '2026-01-01_2026-04-30', startDate: '2026-01-01', endDate: '2026-04-30',
    rangeDays: 120, asOf: '2026-04-30T00:00:00.000Z',
    confirmedRows: [{
      id: 'monthly', direction: 'income', amountCents: 12345, confirmed: true,
      source_type: 'manual', occurred_at: '2026-02-10T02:00:00.000Z', remark: '按月',
    }],
    pendingRows: [], amendmentRows: [], imageAssets: { byFileId: new Map() },
  });
  const stats = model.sheets.filter(function (sheet) { return sheet.kind === 'stats'; })[0];
  const labels = stats.rows.slice(4).map(function (row) { return row[0].value; });
  record('R6-EXP-RANGE-04',
    model.chartMeta.monthly === true && model.chartMeta.lastDataRow === 8 &&
      labels.join(',') === '2026-01,2026-02,2026-03,2026-04',
    '120天按自然月=' + labels.join(','));
}

async function testImageLimit() {
  const world = seed();
  world.data.ledger_entries = Array.from({ length: 21 }, function (_, index) {
    const row = clone(world.data.ledger_entries[0]);
    row._id = 'image-limit-' + index;
    row.remarkFileIds = Array.from({ length: 5 }, function (_, imageIndex) {
      return 'cloud://too-many-' + index + '-' + imageIndex;
    });
    return row;
  });
  mock.reset(world.data);
  const created = await ledgerExport.main(v2('create', world.ctx.token, {
    bookId: BOOK, periodType: 'range', startDate: '2026-11-01', endDate: '2026-11-27',
    includePending: true, includeImages: true, clientRequestId: requestId('image-limit'),
  }));
  record('R6-EXP-RANGE-05', created.code === 'IMAGE_LIMIT_EXCEEDED',
    '101张图片→' + created.code + '，未静默截断');
}

async function main() {
  await testRangeBounds();
  await testWorkbook();
  await testInvalidPayloads();
  await testMonthlyChart();
  await testImageLimit();
  let pass = 0;
  results.forEach(function (row) {
    if (row.pass) pass += 1;
    console.log((row.pass ? 'PASS' : 'FAIL') + ' ' + row.id + ' ' + row.detail);
  });
  console.log('EXPORT-RANGE PASS=' + pass + ' FAIL=' + (results.length - pass) + ' TOTAL=' + results.length);
  console.log('LIMIT: 本地 mock 云 + ExcelJS/JSZip 真实工作簿；未部署、未微信、未真机、无独立C。');
  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1 && evidenceBuffer) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
      throw new Error('--emit 只允许写在 output/ 下');
    }
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'verification-range-export.xlsx'), evidenceBuffer);
    fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
      task: 'R6-EXPORT-RANGE-20261127',
      environment: 'local-mock + real-xlsx',
      results: results,
      counts: { total: results.length, pass: pass, fail: results.length - pass },
    }, null, 2) + '\n', 'utf8');
  }
  if (pass !== results.length) process.exitCode = 1;
}

main().catch(function (err) {
  console.error('run-export-range fatal:', String((err && err.stack) || err));
  process.exitCode = 1;
});
