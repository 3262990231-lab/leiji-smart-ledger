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
const { injectBarChart } = require('./chart-injector');

const SHEET_MAX_ROWS = 5000;
const UNIT_NOTE = '分列为整数分；元列=分/100（两位小数）；已确认/待确认分表，汇总仅已确认。';

const COLUMNS = [
  '账本', '账目ID', '主记录ID', '关联附属ID', '发生时间', '确认时间', '确认状态', '类型', '对象客户',
  '收入分', '支出分', '实收分', '券分', '原始欠款分', '备注',
  '收入(元)', '支出(元)', '实收(元)', '券(元)', '原始欠款(元)',
  '备注图片数',
  '客户名称', '门店名称', '门店地址', '业务员/经办人', '操作岗位', '用途', '来源',
  '确认人', '本单应收(元)', '本单欠款(元)', '应收分', '欠款分',
];

const FRIENDLY_COLUMNS = [
  '序号', '账单编号', '发生时间', '确认时间', '确认状态', '交易类型',
  '收入(元)', '支出(元)', '客户名称', '门店名称', '门店地址', '业务员/经办人',
  '操作岗位', '来源', '用途', '本单应收(元)', '实收(元)', '券(元)',
  '本单欠款(元)', '备注', '图片数',
];

const DETAIL_WIDTHS = [
  8, 28, 21, 21, 11, 12, 14, 14, 18, 18, 30, 18,
  12, 14, 16, 16, 16, 14, 16, 42, 10,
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

function yuanNumber(cents) {
  return Number(yuanText(cents));
}

function strCell(value) {
  return { type: 'string', value: String(value === undefined || value === null ? '' : value) };
}

function numCell(value) {
  return { type: 'number', value: Number(value) || 0 };
}

function imageIdsOf(entry) {
  const ids = Array.isArray(entry && entry.remarkFileIds) ? entry.remarkFileIds : [];
  return Array.from(new Set(ids.map(function (value) {
    const id = String(value || '').trim();
    return /^cloud:\/\//.test(id) ? id : '';
  }).filter(Boolean)));
}

function shanghaiDateTimeText(value) {
  if (value === undefined || value === null || value === '') return '';
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hour = String(shifted.getUTCHours()).padStart(2, '0');
  const minute = String(shifted.getUTCMinutes()).padStart(2, '0');
  const second = String(shifted.getUTCSeconds()).padStart(2, '0');
  return year + '-' + month + '-' + day + ' ' + hour + ':' + minute + ':' + second;
}

function typeTextOf(entry) {
  if (entry.source_type === 'debt_settlement') return '回款';
  if (entry.source_type === 'coupon') return '代金券';
  if (entry.source_type === 'order' || entry.source === 'oil_record') return '订单';
  return entry.direction === 'expense' ? '支出' : '收入';
}

/**
 * 财务口径：
 *   · 入账收入＝账面金额＋券抵扣（与 ledgerList 总览一致）；
 *   · 订单账实收取 paid_amount；手工账没有独立实收拆分，按账面收入计；
 *   · 应收只统计收入方向，订单优先取显式应收，否则按收入金额；
 *   · 支出方向不重复计入券和应收。
 */
function financeMetrics(entry) {
  const amountCents = centsOf(entry.amountCents);
  const couponCents = centsOf(entry.coupon_amount_cents);
  const isExpense = entry.direction === 'expense';
  const incomeCents = isExpense ? 0 : amountCents + couponCents;
  const expenseCents = isExpense ? amountCents : 0;
  const explicitReceivable = centsOf(entry.receivable_cents);
  const receivableCents = isExpense
    ? 0
    : (explicitReceivable > 0 ? explicitReceivable : incomeCents);
  const receiptCents = isExpense
    ? 0
    : (entry.source === 'oil_record'
      ? centsOf(entry.actual_receipt_cents)
      : incomeCents);
  const debtCents = isExpense ? 0 : Math.max(0, centsOf(entry.debt_cents));
  return {
    amountCents: amountCents,
    incomeCents: incomeCents,
    expenseCents: expenseCents,
    receivableCents: receivableCents,
    receiptCents: receiptCents,
    couponCents: isExpense ? 0 : couponCents,
    debtCents: debtCents,
  };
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
    numCell(imageIdsOf(entry).length),
    strCell(entry.customer_name || ''),
    strCell(entry.store_name || ''),
    strCell(entry.store_address || ''),
    strCell(entry.operator_name || ''),
    strCell(entry.operator_role_text || entry.operator_role || ''),
    strCell(entry.category_text || typeText),
    strCell(entry.source_text || (entry.source === 'oil_record' ? '订单账' : '手工账')),
    strCell(entry.confirmed_by_name || ''),
    numCell(Number(yuanText(centsOf(entry.receivable_cents)))),
    numCell(Number(yuanText(centsOf(entry.debt_cents)))),
    numCell(centsOf(entry.receivable_cents)),
    numCell(centsOf(entry.debt_cents)),
  ];
}

function friendlyRow(entry, sequence) {
  const metrics = financeMetrics(entry);
  return [
    numCell(sequence),
    strCell(entry.id),
    strCell(shanghaiDateTimeText(entry.occurred_at)),
    strCell(shanghaiDateTimeText(entry.confirmed_at)),
    strCell(entry.confirmed === true ? '已确认' : '待确认'),
    strCell(typeTextOf(entry)),
    numCell(yuanNumber(metrics.incomeCents)),
    numCell(yuanNumber(metrics.expenseCents)),
    strCell(entry.customer_name || ''),
    strCell(entry.store_name || entry.store_name_snapshot || ''),
    strCell(entry.store_address || ''),
    strCell(entry.operator_name || ''),
    strCell(entry.operator_role_text || entry.operator_role || ''),
    strCell(entry.source_text || (entry.source === 'oil_record' ? '订单账' : '手工账')),
    strCell(entry.category_text || ''),
    numCell(yuanNumber(metrics.receivableCents)),
    numCell(yuanNumber(metrics.receiptCents)),
    numCell(yuanNumber(metrics.couponCents)),
    numCell(yuanNumber(metrics.debtCents)),
    strCell(entry.remark || ''),
    numCell(imageIdsOf(entry).length),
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

function buildSummaryRows(input, totals, rowCounts) {
  const imageText = rowCounts.images
    ? rowCounts.images + ' 张，已嵌入 ' + rowCounts.imagesEmbedded + ' 张，缺失 ' + rowCounts.imagesMissing + ' 张'
    : '无';
  const collectionRate = totals.receivableCents > 0
    ? totals.receiptCents / totals.receivableCents
    : 0;
  return [
    [strCell('磊记账本 · 财务摘要'), strCell(''), strCell(''), strCell('')],
    [strCell('账本'), strCell(input.bookName || ''), strCell('日期范围'),
      strCell((input.startDate || '') + ' 至 ' + (input.endDate || '') + '（含结束日）')],
    [strCell('生成时间'), strCell(shanghaiDateTimeText(input.asOf)), strCell('金额口径'), strCell('仅已确认账单计入合计；待确认和更正只进入逐笔明细')],
    [strCell(''), strCell(''), strCell(''), strCell('')],
    [strCell('核心指标'), strCell('数值'), strCell('补充'), strCell('说明')],
    [strCell('已确认账单'), numCell(rowCounts.confirmed), strCell('笔'), strCell('可逐笔核对')],
    [strCell('待确认账单'), numCell(rowCounts.pending + rowCounts.amendments), strCell('笔'), strCell('不进入金额合计和统计图')],
    [strCell('入账收入(元)'), numCell(yuanNumber(totals.accountingIncomeCents)), strCell('账面＋券'),
      strCell('与账本总览同口径，收入方向账面金额加券抵扣')],
    [strCell('支出合计(元)'), numCell(yuanNumber(totals.expenseCents)), strCell('账面'), strCell('仅支出方向')],
    [strCell('收支结余(元)'), numCell(yuanNumber(totals.accountingBalanceCents)), strCell('收入－支出'), strCell('管理口径')],
    [strCell('业务应收(元)'), numCell(yuanNumber(totals.receivableCents)), strCell('收入方向'), strCell('订单账为本单应收，手工账按账面收入')],
    [strCell('实收合计(元)'), numCell(yuanNumber(totals.receiptCents)), strCell('现金/转账'), strCell('订单账取实收；手工账无拆分时按账面收入计')],
    [strCell('券抵扣(元)'), numCell(yuanNumber(totals.couponCents)), strCell('非现金'), strCell('与入账收入分列展示')],
    [strCell('未收欠款(元)'), numCell(yuanNumber(totals.debtCents)), strCell('期末快照'), strCell('订单账本单欠款合计')],
    [strCell('收款率'), numCell(collectionRate), strCell('实收÷应收'), strCell('0 表示期间内无应收')],
    [strCell('客户数'), numCell(totals.customerCount), strCell('去重'), strCell('按客户名称去重')],
    [strCell('业务员/经办人数'), numCell(totals.operatorCount), strCell('去重'), strCell('按业务员/经办人名称去重')],
    [strCell('备注图片'), strCell(imageText), strCell(''), strCell('详见“图片附件”，缺失图片逐项列明')],
    [strCell(''), strCell(''), strCell(''), strCell('')],
    [strCell('阅读顺序'), strCell('1'), strCell('全部账单明细'), strCell('先核对每一笔；再按客户、业务员、用途复核')],
    [strCell('统计图口径'), strCell('2'), strCell('已确认账单'), strCell('超过 62 天按自然月，否则按自然日')],
    [strCell('单位说明'), strCell('3'), strCell('人民币/元'), strCell(UNIT_NOTE)],
  ];
}

function emptyGroup(key, meta) {
  return Object.assign({
    key: String(key || ''),
    totalCount: 0,
    confirmedCount: 0,
    pendingCount: 0,
    incomeCents: 0,
    expenseCents: 0,
    receivableCents: 0,
    receiptCents: 0,
    couponCents: 0,
    debtCents: 0,
    lastAt: '',
  }, meta || {});
}

function aggregateEntries(rows, keyOf, metaOf) {
  const byKey = new Map();
  (rows || []).forEach(function (entry) {
    const key = String(keyOf(entry));
    if (!byKey.has(key)) byKey.set(key, emptyGroup(key, metaOf ? metaOf(entry) : null));
    const group = byKey.get(key);
    group.totalCount += 1;
    if (!entry.confirmed) {
      group.pendingCount += 1;
      return;
    }
    group.confirmedCount += 1;
    const metrics = financeMetrics(entry);
    group.incomeCents += metrics.incomeCents;
    group.expenseCents += metrics.expenseCents;
    group.receivableCents += metrics.receivableCents;
    group.receiptCents += metrics.receiptCents;
    group.couponCents += metrics.couponCents;
    group.debtCents += metrics.debtCents;
    const at = timeIso(entry.occurred_at);
    if (at && (!group.lastAt || at > group.lastAt)) group.lastAt = at;
  });
  return Array.from(byKey.values()).sort(function (a, b) {
    const amountDiff = (b.incomeCents + b.expenseCents + b.debtCents) -
      (a.incomeCents + a.expenseCents + a.debtCents);
    if (amountDiff) return amountDiff;
    return a.key.localeCompare(b.key, 'zh-CN');
  });
}

function groupHeaderRow(headers) {
  return headers.map(function (value) { return strCell(value); });
}

function buildMonthlySheet(rows) {
  const groups = aggregateEntries(rows, function (entry) {
    const parts = shanghaiParts(entry.occurred_at);
    return parts ? parts.year + '-' + String(parts.month).padStart(2, '0') : '未知日期';
  });
  return {
    name: '月度汇总',
    kind: 'aggregate',
    headerRow: 1,
    moneyColumns: [4, 5, 6, 7, 8, 9, 10],
    rows: [groupHeaderRow([
      '月份', '已确认笔数', '待确认笔数', '入账收入(元)', '支出(元)',
      '结余(元)', '业务应收(元)', '实收(元)', '券(元)', '欠款(元)',
    ])].concat(groups.map(function (group) {
      return [
        strCell(group.key),
        numCell(group.confirmedCount),
        numCell(group.pendingCount),
        numCell(yuanNumber(group.incomeCents)),
        numCell(yuanNumber(group.expenseCents)),
        numCell(yuanNumber(group.incomeCents - group.expenseCents)),
        numCell(yuanNumber(group.receivableCents)),
        numCell(yuanNumber(group.receiptCents)),
        numCell(yuanNumber(group.couponCents)),
        numCell(yuanNumber(group.debtCents)),
      ];
    })),
  };
}

function buildCustomerSheet(rows) {
  const groups = aggregateEntries(rows, function (entry) {
    return entry.customer_name || '（未填写客户）';
  });
  return {
    name: '客户往来',
    kind: 'aggregate',
    headerRow: 1,
    moneyColumns: [4, 5, 6, 7, 8, 9],
    rows: [groupHeaderRow([
      '客户名称', '已确认笔数', '待确认笔数', '入账收入(元)', '支出(元)',
      '业务应收(元)', '实收(元)', '券(元)', '欠款(元)', '最近发生时间',
    ])].concat(groups.map(function (group) {
      return [
        strCell(group.key),
        numCell(group.confirmedCount),
        numCell(group.pendingCount),
        numCell(yuanNumber(group.incomeCents)),
        numCell(yuanNumber(group.expenseCents)),
        numCell(yuanNumber(group.receivableCents)),
        numCell(yuanNumber(group.receiptCents)),
        numCell(yuanNumber(group.couponCents)),
        numCell(yuanNumber(group.debtCents)),
        strCell(shanghaiDateTimeText(group.lastAt)),
      ];
    })),
  };
}

function buildOperatorSheet(rows) {
  const groups = aggregateEntries(rows, function (entry) {
    return entry.operator_name || '（未填写业务员/经办人）';
  }, function (entry) {
    return { roleText: entry.operator_role_text || entry.operator_role || '' };
  });
  return {
    name: '业务员业绩',
    kind: 'aggregate',
    headerRow: 1,
    moneyColumns: [5, 6, 7, 8, 9, 10],
    rows: [groupHeaderRow([
      '业务员/经办人', '操作岗位', '已确认笔数', '待确认笔数', '入账收入(元)',
      '支出(元)', '业务应收(元)', '实收(元)', '券(元)', '欠款(元)',
    ])].concat(groups.map(function (group) {
      return [
        strCell(group.key),
        strCell(group.roleText || ''),
        numCell(group.confirmedCount),
        numCell(group.pendingCount),
        numCell(yuanNumber(group.incomeCents)),
        numCell(yuanNumber(group.expenseCents)),
        numCell(yuanNumber(group.receivableCents)),
        numCell(yuanNumber(group.receiptCents)),
        numCell(yuanNumber(group.couponCents)),
        numCell(yuanNumber(group.debtCents)),
      ];
    })),
  };
}

function buildCategorySheet(rows) {
  const groups = aggregateEntries(rows, function (entry) {
    return (entry.category_text || '未分类') + '|' +
      (entry.direction === 'expense' ? '支出' : '收入');
  }, function (entry) {
    return {
      categoryText: entry.category_text || '未分类',
      directionText: entry.direction === 'expense' ? '支出' : '收入',
    };
  });
  return {
    name: '用途分类汇总',
    kind: 'aggregate',
    headerRow: 1,
    moneyColumns: [5, 6, 7, 8, 9, 10, 11],
    rows: [groupHeaderRow([
      '用途', '收支方向', '已确认笔数', '待确认笔数', '入账收入(元)',
      '支出(元)', '结余(元)', '业务应收(元)', '实收(元)', '券(元)', '欠款(元)',
    ])].concat(groups.map(function (group) {
      return [
        strCell(group.categoryText),
        strCell(group.directionText),
        numCell(group.confirmedCount),
        numCell(group.pendingCount),
        numCell(yuanNumber(group.incomeCents)),
        numCell(yuanNumber(group.expenseCents)),
        numCell(yuanNumber(group.incomeCents - group.expenseCents)),
        numCell(yuanNumber(group.receivableCents)),
        numCell(yuanNumber(group.receiptCents)),
        numCell(yuanNumber(group.couponCents)),
        numCell(yuanNumber(group.debtCents)),
      ];
    })),
  };
}

function buildDataNotesSheet(input, totals, rowCounts) {
  const rows = [
    [strCell('项目'), strCell('说明')],
    [strCell('报表性质'), strCell('本文件是账本管理报表，不是法定会计报表、会计凭证或纳税申报表。')],
    [strCell('逐笔完整性'), strCell(
      '“全部账单明细”共 ' + rowCounts.total + ' 笔：已确认 ' + rowCounts.confirmed +
      ' 笔、待确认原单 ' + rowCounts.pending + ' 笔、待确认更正 ' + rowCounts.amendments + ' 笔；每个内部账单编号只出现一次。'
    )],
    [strCell('合计范围'), strCell('财务摘要、月度汇总、客户往来、业务员业绩、用途分类汇总和统计图只使用已确认账单。')],
    [strCell('入账收入'), strCell('收入方向账面金额＋券抵扣，与账本总览口径一致。')],
    [strCell('支出'), strCell('支出方向账面金额；支出侧的券附属账不重复加收入。')],
    [strCell('业务应收'), strCell('订单账取“本单应收”；普通手工账没有独立应收拆分时按账面收入计。')],
    [strCell('实收'), strCell('订单账取 paid_amount/实收；普通手工账没有独立实收字段时按账面收入计，不能视作银行流水。')],
    [strCell('欠款'), strCell('订单账本单欠款合计，是生成时点快照，不自动代表后续回款后余额。')],
    [strCell('待确认'), strCell('待确认原单和待确认更正保留在逐笔明细及审计分表，不进入任何金额合计和统计图。')],
    [strCell('图片'), strCell(
      '“图片附件”逐张列出账单编号、时间、客户、门店、经办人、备注和嵌入状态；共 ' +
      rowCounts.images + ' 张，已嵌入 ' + rowCounts.imagesEmbedded + ' 张，缺失 ' + rowCounts.imagesMissing + ' 张。'
    )],
    [strCell('隐藏敏感字段'), strCell('不导出 openid、手机号、cloud fileId、登录令牌或密钥。账单编号仅用于本报表内追溯。')],
    [strCell('公式安全'), strCell('全部用户文本按字符串写入；=、+、-、@ 开头内容不会变成 Excel 公式。')],
    [strCell('日期'), strCell(
      '范围 ' + (input.startDate || '') + ' 至 ' + (input.endDate || '') +
      '，结束日含当天；显示时间统一按 Asia/Shanghai。'
    )],
    [strCell('生成时点'), strCell(shanghaiDateTimeText(input.asOf))],
    [strCell('单位'), strCell(UNIT_NOTE)],
  ];
  return { name: '数据说明', kind: 'notes', headerRow: 1, rows: rows };
}

function shanghaiParts(value) {
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  if (!Number.isFinite(time)) return null;
  const shifted = new Date(time + 8 * 60 * 60 * 1000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function textDate(year, month, day) {
  return String(year) + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

function chartBuckets(confirmedRows, startDate, endDate, rangeDays) {
  const monthly = Number(rangeDays) > 62;
  const buckets = [];
  const byKey = {};
  const startHit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startDate || ''));
  const endHit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endDate || ''));
  if (startHit && endHit) {
    if (monthly) {
      let year = Number(startHit[1]);
      let month = Number(startHit[2]);
      const endYear = Number(endHit[1]);
      const endMonth = Number(endHit[2]);
      while (year < endYear || (year === endYear && month <= endMonth)) {
        const key = year + '-' + String(month).padStart(2, '0');
        const item = { key: key, label: key, incomeCents: 0, expenseCents: 0 };
        byKey[key] = item;
        buckets.push(item);
        month += 1;
        if (month > 12) { month = 1; year += 1; }
      }
    } else {
      let ms = Date.UTC(Number(startHit[1]), Number(startHit[2]) - 1, Number(startHit[3]));
      const endMs = Date.UTC(Number(endHit[1]), Number(endHit[2]) - 1, Number(endHit[3]));
      while (ms <= endMs) {
        const key = new Date(ms).toISOString().slice(0, 10);
        const item = { key: key, label: key.slice(5), incomeCents: 0, expenseCents: 0 };
        byKey[key] = item;
        buckets.push(item);
        ms += 24 * 60 * 60 * 1000;
      }
    }
  }
  confirmedRows.forEach(function (entry) {
    const p = shanghaiParts(entry.occurred_at);
    if (!p) return;
    const key = monthly
      ? p.year + '-' + String(p.month).padStart(2, '0')
      : textDate(p.year, p.month, p.day);
    if (!byKey[key]) {
      byKey[key] = { key: key, label: monthly ? key : key.slice(5), incomeCents: 0, expenseCents: 0 };
      buckets.push(byKey[key]);
    }
    const metrics = financeMetrics(entry);
    byKey[key].expenseCents += metrics.expenseCents;
    byKey[key].incomeCents += metrics.incomeCents;
  });
  buckets.sort(function (a, b) { return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0); });
  return { monthly: monthly, rows: buckets };
}

function buildStatsRows(input, confirmedRows) {
  const chart = chartBuckets(confirmedRows, input.startDate, input.endDate, input.rangeDays);
  const rows = [
    [strCell('财务统计图'), strCell((input.startDate || '') + ' 至 ' + (input.endDate || '') + '（含结束日）')],
    [strCell('聚合粒度'), strCell(chart.monthly ? '自然月' : '自然日')],
    [],
    [strCell(chart.monthly ? '月份' : '日期'), strCell('入账收入(元)'), strCell('支出(元)'), strCell('结余(元)')],
  ];
  chart.rows.forEach(function (bucket) {
    rows.push([
      strCell(bucket.label),
      numCell(Number(yuanText(bucket.incomeCents))),
      numCell(Number(yuanText(bucket.expenseCents))),
      numCell(Number(yuanText(bucket.incomeCents - bucket.expenseCents))),
    ]);
  });
  return {
    rows: rows,
    monthly: chart.monthly,
    headerRow: 4,
    firstDataRow: 5,
    lastDataRow: 4 + chart.rows.length,
    labelSkip: Math.max(1, Math.ceil(chart.rows.length / 9)),
  };
}

function buildImageSheet(rows, imageAssets) {
  const imageItems = [];
  const headers = ['序号', '账单编号', '发生时间', '客户名称', '门店名称', '业务员/经办人', '备注', '图片序号', '嵌入状态', '预览'];
  (rows || []).forEach(function (entry) {
    const ids = imageIdsOf(entry);
    ids.forEach(function (fileId, index) {
      const asset = imageAssets && imageAssets.byFileId ? imageAssets.byFileId.get(fileId) : null;
      imageItems.push({
        fileId: fileId,
        rowId: String(entry.id || ''),
        typeText: typeTextOf(entry),
        occurredAt: entry.occurred_at,
        customerName: entry.customer_name || '',
        storeName: entry.store_name || entry.store_name_snapshot || '',
        operatorName: entry.operator_name || '',
        remark: entry.remark || entry.imageRemark || '',
        imageIndex: index + 1,
        embedded: !!(asset && asset.buffer),
        extension: asset && asset.extension ? asset.extension : '',
        buffer: asset && asset.buffer ? asset.buffer : null,
        workbookRow: imageItems.length + 2,
      });
    });
  });
  const out = [headers.map(function (value) { return strCell(value); })];
  imageItems.forEach(function (item, index) {
    out.push([
      strCell(index + 1),
      strCell(item.rowId),
      strCell(timeIso(item.occurredAt)),
      strCell(item.customerName),
      strCell(item.storeName),
      strCell(item.operatorName),
      strCell(item.remark),
      strCell(item.imageIndex),
      strCell(item.embedded ? '已嵌入' : '缺失，无法读取'),
      strCell(''),
    ]);
  });
  if (!imageItems.length) {
    out.push([strCell('无备注图片'), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell(''), strCell('')]);
  }
  return { name: '图片附件', kind: 'images', rows: out, imageItems: imageItems };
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
  const amendmentRows = (input.amendmentRows || []).slice();
  const confirmedSheets = nameSheets('confirmed', '已确认', confirmedRows).map(function (sheet) {
    return { name: sheet.name, kind: sheet.kind, rows: sheet.rows.map(function (entry) { return entryToRow(entry, input.bookName || ''); }) };
  });
  const pendingSheets = nameSheets('pending', '待确认', pendingRows).map(function (sheet) {
    return { name: sheet.name, kind: sheet.kind, rows: sheet.rows.map(function (entry) { return entryToRow(entry, input.bookName || ''); }) };
  });
  pendingSheets.forEach(sheet => { sheet.name = sheet.name.replace('待确认', '待确认原单'); });
  const amendmentSheets = nameSheets('amendment', '待确认更正', amendmentRows).map(function (sheet) {
    return { name: sheet.name, kind: sheet.kind, rows: sheet.rows.map(entry => entryToRow(Object.assign({}, entry, { confirmed: false }), input.bookName || '')) };
  });
  let incomeCents = 0;
  let expenseCents = 0;
  let accountingIncomeCents = 0;
  let receivableCents = 0;
  let receiptCents = 0;
  let couponCents = 0;
  let debtCents = 0;
  confirmedRows.forEach(function (entry) {
    const metrics = financeMetrics(entry);
    if (entry.direction === 'expense') incomeCents += 0;
    else incomeCents += centsOf(entry.amountCents);
    expenseCents += metrics.expenseCents;
    accountingIncomeCents += metrics.incomeCents;
    receivableCents += metrics.receivableCents;
    receiptCents += metrics.receiptCents;
    couponCents += metrics.couponCents;
    debtCents += metrics.debtCents;
  });
  const customerKeys = Array.from(new Set(confirmedRows.map(function (entry) {
    return entry.customer_name || '';
  }).filter(Boolean)));
  const operatorKeys = Array.from(new Set(confirmedRows.map(function (entry) {
    return entry.operator_name || '';
  }).filter(Boolean)));
  const totals = {
    // 旧响应字段保持原口径，避免破坏既有调用；新增 management 字段供财务报表使用。
    incomeCents: incomeCents,
    expenseCents: expenseCents,
    balanceCents: incomeCents - expenseCents,
    accountingIncomeCents: accountingIncomeCents,
    accountingBalanceCents: accountingIncomeCents - expenseCents,
    receivableCents: receivableCents,
    receiptCents: receiptCents,
    couponCents: couponCents,
    debtCents: debtCents,
    customerCount: customerKeys.length,
    operatorCount: operatorKeys.length,
  };
  const imageSheet = buildImageSheet(confirmedRows.concat(pendingRows, amendmentRows), input.imageAssets);
  const imagesEmbedded = imageSheet.imageItems.filter(function (item) { return item.embedded; }).length;
  const imagesMissing = imageSheet.imageItems.length - imagesEmbedded;
  const rowCounts = {
    confirmed: confirmedRows.length,
    pending: pendingRows.length,
    amendments: amendmentRows.length,
    total: confirmedRows.length + pendingRows.length + amendmentRows.length,
    images: imageSheet.imageItems.length,
    imagesEmbedded: imagesEmbedded,
    imagesMissing: imagesMissing,
  };
  const idList = confirmedRows.concat(pendingRows, amendmentRows).map(function (entry) { return String(entry.id); });
  const uniqueIds = idList.filter(function (id, index) { return idList.indexOf(id) === index; });
  const allRows = confirmedRows.concat(pendingRows, amendmentRows).sort(function (a, b) {
    const at = new Date(a.occurred_at).getTime();
    const bt = new Date(b.occurred_at).getTime();
    return at - bt || (String(a.id) < String(b.id) ? -1 : 1);
  });
  const allParts = chunk(allRows, SHEET_MAX_ROWS);
  if (!allParts.length) allParts.push([]);
  const allSheets = allParts.map(function (part, sheetIndex) {
    return {
      name: allParts.length > 1 ? '全部账单明细-' + (sheetIndex + 1) : '全部账单明细',
      kind: 'all',
      headerRow: 4,
      rows: part.map(function (entry, rowIndex) {
        return friendlyRow(entry, sheetIndex * SHEET_MAX_ROWS + rowIndex + 1);
      }),
    };
  });
  const summarySheet = {
    name: '财务摘要',
    kind: 'summary',
    headerRow: 5,
    rows: buildSummaryRows(input, totals, rowCounts),
  };
  const monthlySheet = buildMonthlySheet(allRows);
  const customerSheet = buildCustomerSheet(allRows);
  const operatorSheet = buildOperatorSheet(allRows);
  const categorySheet = buildCategorySheet(allRows);
  const stats = buildStatsRows(input, confirmedRows);
  const statsSheet = { name: '统计图', kind: 'stats', rows: stats.rows };
  const notesSheet = buildDataNotesSheet(input, totals, rowCounts);
  return {
    bookId: String(input.bookId || ''),
    bookName: String(input.bookName || ''),
    periodType: String(input.periodType || ''),
    period: String(input.period || ''),
    startDate: String(input.startDate || ''),
    endDate: String(input.endDate || ''),
    rangeDays: Number(input.rangeDays) || 0,
    includeImages: input.includeImages === true,
    asOf: String(input.asOf || ''),
    unitNote: UNIT_NOTE,
    columns: COLUMNS.slice(),
    sheets: allSheets.concat(
      [summarySheet, monthlySheet, customerSheet, operatorSheet, categorySheet, statsSheet, imageSheet],
      confirmedSheets,
      pendingSheets,
      amendmentSheets,
      [notesSheet]
    ),
    totals: totals,
    rowCounts: rowCounts,
    idDigest: sha256(idList.join('\n')),
    uniqueIds: uniqueIds.length,
    imageItems: imageSheet.imageItems,
    chartMeta: {
      sheetName: '统计图',
      headerRow: stats.headerRow,
      firstDataRow: stats.firstDataRow,
      lastDataRow: stats.lastDataRow,
      monthly: stats.monthly,
      labelSkip: stats.labelSkip,
    },
  };
}

async function serializeXlsx(model) {
  const Excel = require('exceljs'); // 4.4.0 declared in this cloud function's package.json.
  const workbook = new Excel.Workbook();
  workbook.creator = '磊记';
  workbook.created = new Date(model.asOf);
  workbook.modified = new Date(model.asOf);
  workbook.title = model.bookId;
  workbook.subject = JSON.stringify({
    period: model.period, startDate: model.startDate, endDate: model.endDate,
    asOf: model.asOf, rowCounts: model.rowCounts, uniqueIds: model.uniqueIds,
    idDigest: model.idDigest, unitNote: model.unitNote, totals: model.totals,
  });
  workbook.views = [{
    x: 0, y: 0, width: 10000, height: 20000,
    firstSheet: 0, activeTab: 0, visibility: 'visible',
  }];
  const imageIdsByFileId = new Map();

  function addCells(worksheet, cells) {
    if (!cells || !cells.length) {
      worksheet.addRow([]);
      return null;
    }
    const row = worksheet.addRow(cells.map(function (cell) {
      return cell.type === 'number' ? cell.value : String(cell.value);
    }));
    cells.forEach(function (cell, index) {
      if (cell.type !== 'number') row.getCell(index + 1).value = String(cell.value);
    });
    return row;
  }

  function styleHeader(row, columnCount) {
    row.height = 26;
    for (let index = 1; index <= columnCount; index += 1) {
      const cell = row.getCell(index);
      cell.font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6E4A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    }
  }

  function setWidths(worksheet, widths) {
    widths.forEach(function (width, index) {
      worksheet.getColumn(index + 1).width = width;
    });
  }

  function configurePrint(worksheet, orientation, lastRow, lastCol, printTitlesRow) {
    worksheet.pageSetup.paperSize = 9;
    worksheet.pageSetup.orientation = orientation;
    worksheet.pageSetup.fitToPage = true;
    worksheet.pageSetup.fitToWidth = 1;
    worksheet.pageSetup.fitToHeight = 0;
    worksheet.pageSetup.margins = {
      left: 0.35, right: 0.35, top: 0.55, bottom: 0.55, header: 0.2, footer: 0.2,
    };
    worksheet.pageSetup.printArea = 'A1:' + columnName(lastCol) + Math.max(1, lastRow);
    if (printTitlesRow) worksheet.pageSetup.printTitlesRow = printTitlesRow;
    worksheet.headerFooter.oddFooter = '&L磊记账本&C' + worksheet.name + '&R第 &P 页 / 共 &N 页';
  }

  function columnName(number) {
    let value = Math.max(1, Number(number) || 1);
    let out = '';
    while (value > 0) {
      const digit = (value - 1) % 26;
      out = String.fromCharCode(65 + digit) + out;
      value = Math.floor((value - 1) / 26);
    }
    return out;
  }

  for (const sheet of model.sheets) {
    const worksheet = workbook.addWorksheet(sheet.name, {
      properties: { tabColor: { argb: sheet.kind === 'all' ? 'FF1F6E4A' : 'FF6B7D73' } },
    });
    worksheet.views = [{ showGridLines: false, zoomScale: 90 }];

    if (sheet.kind === 'all') {
      worksheet.mergeCells(1, 1, 1, FRIENDLY_COLUMNS.length);
      worksheet.mergeCells(2, 1, 2, FRIENDLY_COLUMNS.length);
      worksheet.getCell('A1').value = '全部账单明细';
      worksheet.getCell('A1').font = { name: 'Microsoft YaHei', size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF173F34' } };
      worksheet.getCell('A1').alignment = { vertical: 'middle' };
      worksheet.getRow(1).height = 34;
      worksheet.getCell('A2').value = '账本：' + model.bookName + '　期间：' + model.startDate + ' 至 ' + model.endDate +
        '（含结束日）　共 ' + model.rowCounts.total + ' 笔：已确认 ' + model.rowCounts.confirmed +
        ' 笔、待确认 ' + (model.rowCounts.pending + model.rowCounts.amendments) +
        ' 笔。先按每笔核对，再查看“财务摘要”和维度汇总。';
      worksheet.getCell('A2').font = { name: 'Microsoft YaHei', size: 10, color: { argb: 'FF355348' } };
      worksheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF3EE' } };
      worksheet.getCell('A2').alignment = { vertical: 'middle', wrapText: true };
      worksheet.getRow(2).height = 30;
      worksheet.getRow(3).height = 4;
      const header = worksheet.addRow(FRIENDLY_COLUMNS.slice());
      styleHeader(header, FRIENDLY_COLUMNS.length);
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      setWidths(worksheet, DETAIL_WIDTHS);
      const firstDataRow = 5;
      const lastDataRow = Math.max(4, sheet.rows.length + 4);
      for (let rowNo = firstDataRow; rowNo <= lastDataRow; rowNo += 1) {
        const row = worksheet.getRow(rowNo);
        const status = String(row.getCell(5).value || '');
        for (let col = 1; col <= FRIENDLY_COLUMNS.length; col += 1) {
          const cell = row.getCell(col);
          cell.font = { name: 'Microsoft YaHei', size: 9, color: { argb: 'FF273C33' } };
          cell.alignment = { vertical: 'top', wrapText: col === 11 || col === 20 };
          cell.border = { bottom: { style: 'hair', color: { argb: 'FFD7E2DC' } } };
          if ((rowNo - firstDataRow) % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7FAF8' } };
          }
        }
        if (status === '待确认') {
          for (let col = 1; col <= FRIENDLY_COLUMNS.length; col += 1) {
            row.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF4CE' } };
          }
          row.getCell(5).font = { name: 'Microsoft YaHei', size: 9, bold: true, color: { argb: 'FF8A5A00' } };
        }
        [7, 8, 16, 17, 18, 19].forEach(function (col) { row.getCell(col).numFmt = '#,##0.00;[Red]-#,##0.00;0.00'; });
        row.getCell(21).numFmt = '0';
      }
      worksheet.autoFilter = 'A4:U4';
      worksheet.views = [{
        state: 'frozen', xSplit: 3, ySplit: 4, topLeftCell: 'D5',
        activeCell: 'A5', showGridLines: false, zoomScale: 90,
      }];
      configurePrint(worksheet, 'landscape', lastDataRow, FRIENDLY_COLUMNS.length, '4:4');
    } else if (sheet.kind === 'summary') {
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      worksheet.mergeCells('A1:D1');
      worksheet.getCell('A1').font = { name: 'Microsoft YaHei', size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF173F34' } };
      worksheet.getCell('A1').alignment = { vertical: 'middle' };
      worksheet.getRow(1).height = 34;
      worksheet.getRow(2).height = 24;
      worksheet.getRow(3).height = 30;
      for (let rowNo = 2; rowNo <= 3; rowNo += 1) {
        [1, 3].forEach(function (col) {
          worksheet.getCell(rowNo, col).font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FF355348' } };
        });
        [2, 4].forEach(function (col) {
          worksheet.getCell(rowNo, col).font = { name: 'Microsoft YaHei', size: 10, color: { argb: 'FF273C33' } };
          worksheet.getCell(rowNo, col).alignment = { vertical: 'middle', wrapText: true };
        });
      }
      styleHeader(worksheet.getRow(5), 4);
      for (let rowNo = 6; rowNo <= sheet.rows.length; rowNo += 1) {
        const label = String(worksheet.getCell(rowNo, 1).value || '');
        worksheet.getCell(rowNo, 1).font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FF355348' } };
        for (let col = 2; col <= 4; col += 1) {
          worksheet.getCell(rowNo, col).font = { name: 'Microsoft YaHei', size: 10, color: { argb: 'FF273C33' } };
          worksheet.getCell(rowNo, col).alignment = { vertical: 'middle', wrapText: true };
        }
        if (label.indexOf('(元)') !== -1) worksheet.getCell(rowNo, 2).numFmt = '#,##0.00;[Red]-#,##0.00;0.00';
        if (label === '收款率') worksheet.getCell(rowNo, 2).numFmt = '0.0%';
      }
      worksheet.views = [{ state: 'frozen', ySplit: 5, showGridLines: false, zoomScale: 95 }];
      setWidths(worksheet, [30, 24, 22, 78]);
      configurePrint(worksheet, 'portrait', sheet.rows.length, 4, '');
    } else if (sheet.kind === 'aggregate') {
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      styleHeader(worksheet.getRow(1), sheet.rows[0] ? sheet.rows[0].length : 0);
      const lastRow = Math.max(1, sheet.rows.length);
      const lastCol = sheet.rows[0] ? sheet.rows[0].length : 1;
      for (let rowNo = 2; rowNo <= lastRow; rowNo += 1) {
        const row = worksheet.getRow(rowNo);
        for (let col = 1; col <= lastCol; col += 1) {
          const cell = row.getCell(col);
          cell.font = { name: 'Microsoft YaHei', size: 9, color: { argb: 'FF273C33' } };
          cell.alignment = { vertical: 'middle', wrapText: col <= 2 };
          cell.border = { bottom: { style: 'hair', color: { argb: 'FFD7E2DC' } } };
          if (rowNo % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7FAF8' } };
        }
        (sheet.moneyColumns || []).forEach(function (col) {
          row.getCell(col).numFmt = '#,##0.00;[Red]-#,##0.00;0.00';
        });
      }
      setWidths(worksheet, Array.from({ length: lastCol }, function (_, index) {
        return index === 0 ? 24 : (index === 1 ? 18 : 17);
      }));
      worksheet.autoFilter = 'A1:' + columnName(lastCol) + '1';
      worksheet.views = [{ state: 'frozen', ySplit: 1, showGridLines: false, zoomScale: 92 }];
      configurePrint(worksheet, 'landscape', lastRow, lastCol, '1:1');
    } else if (sheet.kind === 'stats') {
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      worksheet.mergeCells('A1:D1');
      worksheet.mergeCells('A2:D2');
      worksheet.getCell('A1').font = { name: 'Microsoft YaHei', size: 17, bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF173F34' } };
      worksheet.getCell('A1').alignment = { vertical: 'middle' };
      worksheet.getCell('A2').font = { name: 'Microsoft YaHei', size: 10, color: { argb: 'FF355348' } };
      worksheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF3EE' } };
      worksheet.getRow(1).height = 32;
      worksheet.getRow(2).height = 24;
      worksheet.getColumn(1).width = 18;
      worksheet.getColumn(2).width = 18;
      worksheet.getColumn(3).width = 18;
      worksheet.getColumn(4).width = 18;
      worksheet.getCell('A3').value = '收入与支出趋势';
      worksheet.getCell('A3').font = { name: 'Microsoft YaHei', size: 12, bold: true, color: { argb: 'FF355348' } };
      styleHeader(worksheet.getRow(4), 4);
      const last = Math.max(5, model.chartMeta.lastDataRow);
      for (let rowNo = 5; rowNo <= last; rowNo += 1) {
        worksheet.getRow(rowNo).alignment = { vertical: 'middle' };
        [2, 3, 4].forEach(function (col) {
          worksheet.getRow(rowNo).getCell(col).numFmt = '#,##0.00;[Red]-#,##0.00;0.00';
        });
      }
      worksheet.autoFilter = 'A4:D4';
      worksheet.views = [{ state: 'frozen', ySplit: 4, showGridLines: false, zoomScale: 92 }];
      configurePrint(worksheet, 'landscape', Math.max(last, 5), 4, '4:4');
    } else if (sheet.kind === 'images') {
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      setWidths(worksheet, [8, 28, 21, 18, 18, 18, 42, 10, 22, 18]);
      styleHeader(worksheet.getRow(1), 10);
      worksheet.autoFilter = 'A1:J1';
      sheet.imageItems.forEach(function (item) {
        const row = worksheet.getRow(item.workbookRow);
        row.getCell(7).alignment = { vertical: 'middle', wrapText: true };
        row.getCell(9).alignment = { vertical: 'middle', wrapText: true };
        if (!item.embedded) {
          row.getCell(9).font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FFB42318' } };
          return;
        }
        let imageId = imageIdsByFileId.get(item.fileId);
        if (!imageId) {
          imageId = workbook.addImage({ buffer: item.buffer, extension: item.extension });
          imageIdsByFileId.set(item.fileId, imageId);
        }
        worksheet.addImage(imageId, {
          tl: { col: 9, row: item.workbookRow - 1 },
          ext: { width: 112, height: 84 },
          editAs: 'oneCell',
        });
        row.height = 72;
      });
      worksheet.views = [{ state: 'frozen', ySplit: 1, showGridLines: false, zoomScale: 90 }];
      configurePrint(worksheet, 'landscape', Math.max(1, sheet.rows.length), 10, '1:1');
    } else if (sheet.kind === 'notes') {
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      styleHeader(worksheet.getRow(1), 2);
      const lastRow = Math.max(1, sheet.rows.length);
      for (let rowNo = 2; rowNo <= lastRow; rowNo += 1) {
        worksheet.getCell(rowNo, 1).font = { name: 'Microsoft YaHei', size: 9, bold: true, color: { argb: 'FF355348' } };
        worksheet.getCell(rowNo, 2).font = { name: 'Microsoft YaHei', size: 9, color: { argb: 'FF273C33' } };
        worksheet.getCell(rowNo, 1).alignment = { vertical: 'top', wrapText: true };
        worksheet.getCell(rowNo, 2).alignment = { vertical: 'top', wrapText: true };
        worksheet.getRow(rowNo).height = 34;
      }
      setWidths(worksheet, [26, 110]);
      worksheet.autoFilter = 'A1:B1';
      worksheet.views = [{ state: 'frozen', ySplit: 1, showGridLines: false, zoomScale: 90 }];
      configurePrint(worksheet, 'portrait', lastRow, 2, '1:1');
    } else {
      worksheet.addRow(model.columns.slice());
      sheet.rows.forEach(function (cells) { addCells(worksheet, cells); });
      styleHeader(worksheet.getRow(1), model.columns.length);
      worksheet.autoFilter = 'A1:AG1';
      const widths = [
        16, 26, 24, 18, 22, 22, 12, 12, 20, 13, 13, 13, 13, 15, 36, 14, 14, 14, 14, 16, 14,
        18, 18, 30, 18, 12, 14, 14, 16, 16, 16, 14, 14,
      ];
      setWidths(worksheet, widths);
      [10, 11, 12, 13, 14, 21, 32, 33].forEach(function (col) { worksheet.getColumn(col).numFmt = '0'; });
      [16, 17, 18, 19, 20, 30, 31].forEach(function (col) { worksheet.getColumn(col).numFmt = '#,##0.00;[Red]-#,##0.00;0.00'; });
      worksheet.views = [{ state: 'frozen', xSplit: 5, ySplit: 1, showGridLines: false, zoomScale: 88 }];
      configurePrint(worksheet, 'landscape', Math.max(1, sheet.rows.length + 1), model.columns.length, '1:1');
    }
  }
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return await injectBarChart(buffer, {
    sheetName: model.chartMeta.sheetName,
    headerRow: model.chartMeta.headerRow,
    firstDataRow: model.chartMeta.firstDataRow,
    lastDataRow: model.chartMeta.lastDataRow,
    title: model.chartMeta.monthly ? '按月收入与支出' : '按日收入与支出',
    labelSkip: model.chartMeta.labelSkip,
    categoriesColumn: 'A',
    series: [
      { title: '入账收入(元)', column: 'B', color: '1F6E4A' },
      { title: '支出(元)', column: 'C', color: 'C46A2D' },
    ],
  });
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
  FRIENDLY_COLUMNS: FRIENDLY_COLUMNS,
  sha256: sha256,
  yuanText: yuanText,
  financeMetrics: financeMetrics,
  entryToRow: entryToRow,
  buildWorkbookModel: buildWorkbookModel,
  serializeMinimalXml: serializeMinimalXml,
  serializeXlsx: serializeXlsx,
};
