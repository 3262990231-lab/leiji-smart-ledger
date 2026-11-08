/**
 * xlsx-export —— B05 导出工作簿模型＋最小 XML 序列化缝（不依赖 exceljs）。
 *
 * 冻结口径（receipt-B05-start-addendum 裁定 6 / API-05 / EXP-01…06）：
 *   · 列＝账本/账目ID/主记录ID/关联附属ID/发生时间/确认时间/确认状态/类型/对象客户/
 *     收入分/支出分/实收分/券分/原始欠款分/备注 ＋ 收入(元)/支出(元)/实收(元)/券(元)/原始欠款(元)；
 *   · 已确认/待确认独立工作表；汇总表只含已确认合计；>SHEET_MAX_ROWS 分 sheet 且总数不丢；
 *   · 文本单元格一律 inlineStr（公式单元格 0；`=+-@` 开头原样保留为字符串，不转公式）；
 *   · 分列整数分权威；元列＝分/100（两位小数）；unitNote 说明单位；
 *   · serializeMinimalXml 是"序列化缝"（部署时由 exceljs@4.4.0 生成真实 .xlsx，本包不装库）。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const SHEET_MAX_ROWS = 5000;
const UNIT_NOTE = '分列为整数分；元列=分/100（两位小数）；已确认/待确认分表，汇总仅已确认。';

const COLUMNS = [
  '账本', '账目ID', '主记录ID', '关联附属ID', '发生时间', '确认时间', '确认状态', '类型', '对象客户',
  '收入分', '支出分', '实收分', '券分', '原始欠款分', '备注',
  '收入(元)', '支出(元)', '实收(元)', '券(元)', '原始欠款(元)',
];

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function timeIso(value) {
  if (value === undefined || value === null || value === '') return '';
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  return Number.isFinite(time) ? date.toISOString() : '';
}

function centsOf(value) {
  const cents = Number(value);
  return Number.isFinite(cents) ? Math.round(cents) : 0;
}

function yuanText(cents) {
  return (centsOf(cents) / 100).toFixed(2);
}

function strCell(value) {
  return { type: 'string', value: String(value === undefined || value === null ? '' : value) };
}

function numCell(value) {
  return { type: 'number', value: Number(value) || 0 };
}

/** 单条业务记录 → 工作簿行（单元格数组，顺序＝COLUMNS）。 */
function entryToRow(entry, bookName) {
  const direction = entry.direction === 'expense' ? 'expense' : 'income';
  const amountCents = centsOf(entry.amountCents);
  const couponCents = centsOf(entry.coupon_amount_cents !== undefined ? entry.coupon_amount_cents : (entry.source_type === 'coupon' ? amountCents : 0));
  const actualReceiptCents = centsOf(entry.actual_receipt_cents !== undefined ? entry.actual_receipt_cents : (entry.source === 'oil_record' ? amountCents : 0));
  const originalDebtCents = centsOf(entry.original_debt_cents !== undefined ? entry.original_debt_cents : 0);
  const incomeCents = direction === 'income' ? amountCents : 0;
  const expenseCents = direction === 'expense' ? amountCents : 0;
  const typeText = entry.source_type === 'debt_settlement' ? '回款'
    : (entry.source_type === 'coupon' ? '代金券' : (direction === 'expense' ? '支出' : '收入'));
  return [
    strCell(bookName),
    strCell(entry.id),
    strCell(entry.linked_main_record_id || entry.request_id || ''),
    strCell(entry.linked_entry_id || ''),
    strCell(timeIso(entry.occurred_at)),
    strCell(timeIso(entry.confirmed_at)),
    strCell(entry.confirmed === true ? '已确认' : '待确认'),
    strCell(typeText),
    strCell(entry.store_name_snapshot || ''),
    numCell(incomeCents),
    numCell(expenseCents),
    numCell(actualReceiptCents),
    numCell(couponCents),
    numCell(originalDebtCents),
    strCell(entry.remark || ''),
    numCell(Number(yuanText(incomeCents))),
    numCell(Number(yuanText(expenseCents))),
    numCell(Number(yuanText(actualReceiptCents))),
    numCell(Number(yuanText(couponCents))),
    numCell(Number(yuanText(originalDebtCents))),
  ];
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function nameSheets(kind, label, rows) {
  const chunks = chunk(rows, SHEET_MAX_ROWS);
  if (!chunks.length) return [{ name: label, kind: kind, rows: [] }];
  return chunks.map(function (part, index) {
    return { name: chunks.length > 1 ? label + '-' + (index + 1) : label, kind: kind, rows: part };
  });
}

function buildSummaryRows(totals, rowCounts) {
  return [
    [strCell('口径'), strCell('数值')],
    [strCell('已确认业务行数'), numCell(rowCounts.confirmed)],
    [strCell('待确认业务行数（不合计）'), numCell(rowCounts.pending)],
    [strCell('收入合计(分)'), numCell(totals.incomeCents)],
    [strCell('支出合计(分)'), numCell(totals.expenseCents)],
    [strCell('结余(分)'), numCell(totals.balanceCents)],
    [strCell('单位说明'), strCell(UNIT_NOTE)],
  ];
}

/**
 * 生成工作簿模型：
 *   input = {bookId, bookName, periodType, period, asOf, confirmedRows[], pendingRows[]}
 * 行对象 = {id, direction, amountCents, confirmed, source, source_type, occurred_at, confirmed_at,
 *           store_name_snapshot, remark, request_id?, linked_main_record_id?, linked_entry_id?,
 *           actual_receipt_cents?, coupon_amount_cents?, original_debt_cents?}
 */
function buildWorkbookModel(input) {
  const confirmedRows = (input.confirmedRows || []).slice();
  const pendingRows = (input.pendingRows || []).slice();
  const confirmedSheets = nameSheets('confirmed', '已确认', confirmedRows).map(function (sheet) {
    return { name: sheet.name, kind: sheet.kind, rows: sheet.rows.map(function (entry) { return entryToRow(entry, input.bookName || ''); }) };
  });
  const pendingSheets = nameSheets('pending', '待确认', pendingRows).map(function (sheet) {
    return { name: sheet.name, kind: sheet.kind, rows: sheet.rows.map(function (entry) { return entryToRow(entry, input.bookName || ''); }) };
  });
  pendingSheets.forEach(sheet => { sheet.name = sheet.name.replace('待确认', '待确认原单'); });
  const amendmentRows = (input.amendmentRows || []).slice();
  const amendmentSheets = nameSheets('amendment', '待确认更正', amendmentRows).map(function (sheet) {
    return { name: sheet.name, kind: sheet.kind, rows: sheet.rows.map(entry => entryToRow(Object.assign({}, entry, { confirmed: false }), input.bookName || '')) };
  });
  let incomeCents = 0;
  let expenseCents = 0;
  confirmedRows.forEach(function (entry) {
    const cents = centsOf(entry.amountCents);
    if (entry.direction === 'expense') expenseCents += cents;
    else incomeCents += cents;
  });
  const totals = { incomeCents: incomeCents, expenseCents: expenseCents, balanceCents: incomeCents - expenseCents };
  const rowCounts = { confirmed: confirmedRows.length, pending: pendingRows.length, amendments: amendmentRows.length,
    total: confirmedRows.length + pendingRows.length + amendmentRows.length };
  const idList = confirmedRows.concat(pendingRows, amendmentRows).map(function (entry) { return String(entry.id); });
  const uniqueIds = idList.filter(function (id, index) { return idList.indexOf(id) === index; });
  const summarySheet = { name: '汇总', kind: 'summary', rows: buildSummaryRows(totals, rowCounts) };
  return {
    bookId: String(input.bookId || ''),
    bookName: String(input.bookName || ''),
    periodType: String(input.periodType || ''),
    period: String(input.period || ''),
    asOf: String(input.asOf || ''),
    unitNote: UNIT_NOTE,
    columns: COLUMNS.slice(),
    sheets: confirmedSheets.concat(pendingSheets, amendmentSheets, [summarySheet]),
    totals: totals,
    rowCounts: rowCounts,
    idDigest: sha256(idList.join('\n')),
    uniqueIds: uniqueIds.length,
  };
}

async function serializeXlsx(model) {
  const Excel = require('exceljs'); // 4.4.0 declared in this cloud function's package.json.
  const workbook = new Excel.Workbook();
  workbook.creator = '绿创';
  workbook.created = new Date(model.asOf);
  workbook.modified = new Date(model.asOf);
  workbook.title = model.bookId;
  workbook.subject = JSON.stringify({ period: model.period, asOf: model.asOf, rowCounts: model.rowCounts,
    uniqueIds: model.uniqueIds, idDigest: model.idDigest, unitNote: model.unitNote });
  for (const sheet of model.sheets) {
    const worksheet = workbook.addWorksheet(sheet.name);
    if (sheet.kind !== 'summary') worksheet.addRow(model.columns.slice());
    for (const cells of sheet.rows) {
      const row = worksheet.addRow(cells.map(cell => cell.type === 'number' ? cell.value : String(cell.value)));
      cells.forEach((cell, i) => { if (cell.type !== 'number') row.getCell(i + 1).value = String(cell.value); });
    }
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function xmlEscape(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cellXml(cell) {
  if (cell.type === 'number') {
    return '<c t="n"><v>' + xmlEscape(String(cell.value)) + '</v></c>';
  }
  return '<c t="inlineStr"><is><t xml:space="preserve">' + xmlEscape(cell.value) + '</t></is></c>';
}

/**
 * 最小 XML 序列化缝（仅为离线断言；真实 .xlsx 由 exceljs@4.4.0 在部署后生成）。
 * 结构：<workbook …><sheet name=… kind=…> <row><c …/></row>… </sheet>…</workbook>
 * 保证：文本一律 inlineStr；不出现 <f>（公式单元格 0）。
 */
function serializeMinimalXml(model) {
  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push('<workbook bookId="' + xmlEscape(model.bookId) + '" period="' + xmlEscape(model.period) +
    '" asOf="' + xmlEscape(model.asOf) + '" rowTotal="' + model.rowCounts.total +
    '" confirmed="' + model.rowCounts.confirmed + '" pending="' + model.rowCounts.pending +
    '" uniqueIds="' + model.uniqueIds + '" idDigest="' + xmlEscape(model.idDigest) +
    '" unitNote="' + xmlEscape(model.unitNote) + '">');
  model.sheets.forEach(function (sheet) {
    lines.push('<sheet name="' + xmlEscape(sheet.name) + '" kind="' + xmlEscape(sheet.kind) + '">');
    sheet.rows.forEach(function (row) {
      lines.push('<row>' + row.map(cellXml).join('') + '</row>');
    });
    lines.push('</sheet>');
  });
  lines.push('</workbook>');
  return lines.join('\n');
}

module.exports = {
  SHEET_MAX_ROWS: SHEET_MAX_ROWS,
  UNIT_NOTE: UNIT_NOTE,
  COLUMNS: COLUMNS,
  sha256: sha256,
  yuanText: yuanText,
  entryToRow: entryToRow,
  buildWorkbookModel: buildWorkbookModel,
  serializeMinimalXml: serializeMinimalXml,
  serializeXlsx: serializeXlsx,
};
