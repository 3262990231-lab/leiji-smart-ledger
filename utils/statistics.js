/**
 * JADE-V2-A06：statistics 四 action 的**前端适配层**（API-06 / schemaVersion 2）。
 *
 * 定位（X 在 A05 §11 补钉过）：
 *   · 请求**不在这里发** —— 四条 `call('statistics', { action: '…' })` 必须字面量落在
 *     `pages/**` 内（selfcheck 第 11 项只扫 pages，适配层做唯一入口会让 WARN 永远消不掉）。
 *   · 本文件只做：信封/schema 校验、分→元展示格式化、未来桶 null→「未发生」、日期归 Asia/Shanghai、
 *     行数据适配；**不改原数据**（全部返回新对象），失败**不**当空数据。
 *   · V2 口径（API-06 原文＋B08 现物）：`schemaVersion:2`、`timezone:"Asia/Shanghai"`、`complete:true`、
 *     `start/endExclusive/asOf` 为 ISO+08:00 字符串、金额一律整数分、`series` 三态（过去 0 / 未来 null /
 *     当前 partial=true）；schema 不符统一抛 `DATA_INCONSISTENT`，绝不回退成 0 或部分合计。
 */

'use strict';

const { formatDateTime } = require('./format');

const TIME_ZONE = 'Asia/Shanghai';
const PERIOD_TYPES = ['month', 'year'];

/**
 * R4-R4 C01：客户趋势显示项三态 —— 父 `customerMetric` / 缓存 `trendMode` / 子 `mode` 同一取值域。
 * people＝只画人数两条线；consumption＝只画消费金额单线；both＝同图三线（左轴人 / 右轴元）。
 */
const CUSTOMER_MODES = ['people', 'consumption', 'both'];

/** 非法值一律回 people（旧缓存只有两态，两态原样合法）。 */
function normalizeCustomerMode(value) {
  const mode = String(value === null || value === undefined ? '' : value);
  return CUSTOMER_MODES.indexOf(mode) === -1 ? 'people' : mode;
}

/**
 * R4-R4 C01 真值表（唯一实现，父页与组件共用）：
 *   people＋点消费→both；consumption＋点人数→both；both＋点人数→consumption；both＋点消费→people；
 *   单开时点自己＝保持（永不空选）。`tapped` 是本次点击的那一系列。
 */
function nextCustomerMode(mode, tapped) {
  const current = normalizeCustomerMode(mode);
  const hit = tapped === 'consumption' ? 'consumption' : (tapped === 'people' ? 'people' : '');
  if (!hit) return current;
  if (current === 'both') return hit === 'people' ? 'consumption' : 'people';
  if (current === hit) return current; // 唯一开启项：点它不清图
  return 'both';                        // 单开点另一个：两项同开
}

/** DEV-05 §5.7 八码的展示文案（页面只把 code 交进来，文案口径收在这里） */
const ERROR_TEXT = {
  UNAUTHENTICATED: '当前账号无法访问',
  FORBIDDEN: '当前账号无法访问',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  INVALID_ARGUMENT: '请求参数有误，请重试',
  NOT_FOUND: '对象不可用',
  CURSOR_EXPIRED: '排行数据已更新',
  DATA_INCONSISTENT: '数据不完整，暂不能显示汇总',
  AGGREGATION_INCOMPLETE: '数据读取未完整，请重试',
  INTERNAL_ERROR: '操作失败，请稍后重试',
  RETRYABLE: '服务暂时不可用，请稍后重试',
  NETWORK_ERROR: '网络异常，请检查网络后重试',
  SESSION_CHANGED: '账号或归属已变化，请重新加载',
};

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function schemaError(message) {
  const err = new Error(message || ERROR_TEXT.DATA_INCONSISTENT);
  err.code = 'DATA_INCONSISTENT';
  return err;
}

/** 错误对象 → DEV-05 码表里的字符串码（认不出按 INTERNAL_ERROR） */
function codeOf(err) {
  const code = err && typeof err.code === 'string' ? err.code : '';
  return code || 'INTERNAL_ERROR';
}

/** 错误对象 → 展示短句（按码表映射，兜底透传云函数脱敏 message） */
function messageOf(err, fallback) {
  const code = codeOf(err);
  if (ERROR_TEXT[code]) return ERROR_TEXT[code];
  if (err && typeof err.message === 'string' && err.message) return err.message;
  return fallback || ERROR_TEXT.INTERNAL_ERROR;
}

function isNullish(value) {
  return value === null || value === undefined;
}

function finiteNumberOrNull(value) {
  if (isNullish(value)) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function safeCents(value, field) {
  if (isNullish(value) || value === '') throw schemaError('金额字段缺失：' + (field || 'cents'));
  const num = Number(value);
  if (!Number.isSafeInteger(num)) throw schemaError('金额字段异常：' + (field || 'cents'));
  return num;
}

/** ISO 时间串（V2：`start/endExclusive/asOf`）→ 毫秒；非法抛 DATA_INCONSISTENT。 */
function isoMs(value, field) {
  const ms = Date.parse(String(value === null || value === undefined ? '' : value));
  if (!Number.isFinite(ms)) throw schemaError(field + ' 非法');
  return ms;
}

/**
 * 校验 API-06 V2 信封：成功 data 必须 `schemaVersion:2`、`complete:true`、
 * `timezone:"Asia/Shanghai"`、`currency:"CNY"`、期间合法、ISO 时间可解析、`aggregationVersion` 正整数。
 * 失败（含 complete:false）抛 DATA_INCONSISTENT，绝不回退成空数据交给页面渲染 0。
 */
function assertData(data, action) {
  if (!isPlainObject(data)) throw schemaError('响应缺少 data（' + action + '）');
  if (data.schemaVersion !== 2) throw schemaError('schemaVersion 不是 2（' + action + '）');
  if (data.complete !== true) throw schemaError('complete 不是 true（' + action + '）');
  if (data.timezone !== TIME_ZONE) throw schemaError('timezone 不是 ' + TIME_ZONE);
  if (data.currency !== 'CNY') throw schemaError('currency 不是 CNY');
  if (PERIOD_TYPES.indexOf(data.periodType) === -1) throw schemaError('periodType 非法');
  if (!normalizePeriod(data.periodType, data.period)) throw schemaError('period 非法');
  isoMs(data.start, 'start');
  isoMs(data.endExclusive, 'endExclusive');
  isoMs(data.asOf, 'asOf');
  if (!Number.isSafeInteger(Number(data.aggregationVersion)) || Number(data.aggregationVersion) < 1) {
    throw schemaError('aggregationVersion 非法');
  }
  return data;
}

// ---------- 期间（上海时区；不依赖手机时区） ----------

function shanghaiNow(nowMs) {
  const stamp = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const shifted = new Date(stamp + 8 * 60 * 60 * 1000);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1 };
}

function pad2(value) {
  return value < 10 ? '0' + value : String(value);
}

/** 默认期间：本月 / 本年（Asia/Shanghai） */
function currentPeriod(periodType, nowMs) {
  const parts = shanghaiNow(nowMs);
  return periodType === 'year' ? String(parts.year) : parts.year + '-' + pad2(parts.month);
}

/** `YYYY-MM` / `YYYY` 校验并归一；非法返回 ''（不猜） */
function normalizePeriod(periodType, value) {
  const text = String(value === null || value === undefined ? '' : value).trim();
  if (periodType === 'year') return /^\d{4}$/.test(text) ? text : '';
  if (periodType === 'month') {
    const match = /^(\d{4})-(\d{2})$/.exec(text);
    if (!match) return '';
    const month = Number(match[2]);
    return month >= 1 && month <= 12 ? text : '';
  }
  return '';
}

/** 上一期 / 下一期（delta 单位＝一个粒度；跨年按自然年） */
function shiftPeriod(periodType, period, delta) {
  const step = Number(delta) || 0;
  if (periodType === 'year') {
    const year = Number(period);
    if (!Number.isInteger(year)) return '';
    return String(year + step);
  }
  const match = /^(\d{4})-(\d{2})$/.exec(String(period || ''));
  if (!match) return '';
  const index = Number(match[1]) * 12 + (Number(match[2]) - 1) + step;
  return Math.floor(index / 12) + '-' + pad2((index % 12) + 1);
}

function periodText(periodType, period) {
  if (periodType === 'year') return String(period || '') + '年';
  const match = /^(\d{4})-(\d{2})$/.exec(String(period || ''));
  return match ? match[1] + '年' + Number(match[2]) + '月' : String(period || '');
}

function granularityText(periodType) {
  return periodType === 'year' ? '按月' : '按日';
}

// ---------- 金额（只在展示层除 100） ----------

function groupThousands(text) {
  return String(text).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 整数分 → '12,345.60'（完整读数，不截断；负数带 −） */
function formatCents(cents) {
  const num = safeCents(cents, 'formatCents');
  const sign = num < 0 ? '−' : '';
  const abs = Math.abs(num);
  const yuan = Math.floor(abs / 100);
  return sign + groupThousands(yuan) + '.' + pad2(abs % 100);
}

/** 整数分 → '¥12,345.60'（负数：'−¥12,345.60'） */
function yuanText(cents) {
  const num = safeCents(cents, 'yuanText');
  if (num < 0) return '−¥' + formatCents(Math.abs(num));
  return '¥' + formatCents(num);
}

/** 图轴展示独立于货币两位小数；value是绘图区元刻度，divisor仅转换显示单位。 */
function axisTickText(value, divisor) {
  const shown = Number(value) / Number(divisor || 1);
  if (!Number.isFinite(shown) || shown < 0) return '—';
  if (shown === 0) return '0';
  const precision = Math.min(10, Math.max(2, Math.ceil(-Math.log10(shown)) + 2));
  const parts = shown.toFixed(precision).replace(/\.?0+$/, '').split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

/** R4 K06：胶囊精确金额；不同于抬头的币符和固定两位小数。 */
function plainMoney(cents) {
  return formatCents(cents).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

/** 三页同一长数布局规则。原始单位由调用方转换，本函数只量取展示文字。
 * 默认等分；仅值的真实字宽超过默认内容宽时分配余量；总下限放不下才单列。
 * 无离屏 Canvas 的旧运行时采用保守字宽，不把估算当运行测量证据。
 */
function kpiLayout(values, windowWidth) {
  let width = Number(windowWidth) || 375;
  let measure = null;
  try {
    if (!windowWidth && typeof wx !== 'undefined' && wx.getSystemInfoSync) {
      width = Number(wx.getSystemInfoSync().windowWidth) || width;
    }
    if (typeof wx !== 'undefined' && wx.createOffscreenCanvas) {
      const context = wx.createOffscreenCanvas({ type: '2d', width: 1, height: 1 }).getContext('2d');
      context.font = '500 19px sans-serif';
      measure = function (value) { return context.measureText(value).width; };
    }
  } catch (err) { /* 旧运行时保守布局；不影响原始金额 */ }
  const usable = Math.max(0, width - 52);
  const minimums = (values || []).map(function (value) {
    const text = String(value === null || value === undefined ? '—' : value);
    return Math.ceil((measure ? measure(text) : Array.from(text).reduce(function (sum, char) {
      return sum + (/[,\.]/.test(char) ? 5.5 : /[\d]/.test(char) ? 10.6 : 19);
    }, 0)) + 20);
  });
  const single = minimums.reduce(function (sum, value) { return sum + value; }, 0) > usable;
  const widened = minimums.some(function (minimum) { return minimum > usable / 3; });
  return {
    single: single,
    measured: !!measure,
    styles: minimums.map(function (minimum) {
      return single || !widened ? '' : 'min-width:' + minimum + 'px;';
    }),
  };
}

/** 收支趋势用：正数 '+¥x'、负数 '−¥x'、0 '¥0.00' */
function signedYuanText(cents) {
  const num = safeCents(cents, 'signedYuanText');
  if (num > 0) return '+¥' + formatCents(num);
  if (num < 0) return '−¥' + formatCents(Math.abs(num));
  return '¥0.00';
}

/** 展示用百分比（0/0 时给 0%，不除零） */
function shareText(amountCents, totalCents) {
  const total = Number(totalCents);
  if (!Number.isFinite(total) || total <= 0) return '0.0%';
  const percent = (Number(amountCents) || 0) * 100 / total;
  return percent > 0 && percent < 0.1 ? '<0.1%' : percent.toFixed(1) + '%';
}

// ---------- 趋势桶 ----------

/** `YYYY-MM-DD` → '10-05'；`YYYY-MM` → '10月'（横轴/文字数据两用） */
function bucketLabel(bucket, periodType) {
  const text = String(bucket || '');
  const day = /^\d{4}-(\d{2})-(\d{2})$/.exec(text);
  if (day) return day[1] + '-' + day[2];
  const month = /^\d{4}-(\d{2})$/.exec(text);
  if (month) return Number(month[1]) + '月';
  return text;
}

/** 未发生 / 截至当前 / 正常（''） */
function bucketState(point) {
  const row = point || {};
  if (row.occurred === false) return '未发生';
  if (row.partial === true) return '截至当前';
  return '';
}

function trendValueText(valueCents) {
  if (isNullish(valueCents)) return '未发生';
  return yuanText(valueCents);
}

// ---------- 四 action 的适配（V2：series 三态 = 过去 0 / 未来 null / 当前 partial） ----------

function compositionRows(list, totalCents) {
  const rows = Array.isArray(list) ? list : [];
  return rows.map(function (item) {
    const amountCents = safeCents(item && item.amountCents, 'composition.amountCents');
    return {
      key: String((item && item.key) || ''),
      label: String((item && item.label) || ''),
      direction: item && item.direction === 'income' ? 'income' : 'expense',
      amountCents: amountCents,
      amountText: yuanText(amountCents),
      shareText: shareText(amountCents, totalCents),
    };
  });
}

/** 非负安全整数（人数/笔数）；缺失或畸形抛 DATA_INCONSISTENT。 */
function safeCount(value, field) {
  if (isNullish(value)) throw schemaError('计数字段缺失：' + (field || 'count'));
  const num = Number(value);
  if (!Number.isSafeInteger(num) || num < 0) throw schemaError('计数字段异常：' + (field || 'count'));
  return num;
}

/** 行标签优先用服务端 label（如「1日」「10月」），缺失才按 bucket 兜底。 */
function rowLabel(point, periodType) {
  const label = point && point.label !== undefined && point.label !== null ? String(point.label) : '';
  return label || bucketLabel(point && point.bucket, periodType);
}

function moneyTrendRows(series) {
  const rows = Array.isArray(series) ? series : [];
  return rows.map(function (point) {
    const row = point || {};
    const occurred = !isNullish(row.incomeCents) || !isNullish(row.expenseCents);
    if (!occurred) {
      return {
        bucket: String(row.bucket || ''), label: rowLabel(row, 'month'),
        occurred: false, partial: false, state: '未发生',
        incomeCents: null, expenseCents: null, balanceCents: null,
        incomeText: '未发生', expenseText: '未发生',
      };
    }
    const incomeCents = safeCents(row.incomeCents, 'series.incomeCents');
    const expenseCents = safeCents(row.expenseCents, 'series.expenseCents');
    const balanceCents = isNullish(row.balanceCents) ? incomeCents - expenseCents : safeCents(row.balanceCents, 'series.balanceCents');
    return {
      bucket: String(row.bucket || ''), label: rowLabel(row, 'month'),
      occurred: true, partial: row.partial === true,
      state: row.partial === true ? '截至当前' : '',
      incomeCents: incomeCents, expenseCents: expenseCents, balanceCents: balanceCents,
      incomeText: yuanText(incomeCents), expenseText: yuanText(expenseCents),
    };
  });
}

/**
 * moneyOverview → 页面视图（API-06 V2）：整数分原值给画布，文案只做展示；
 * 入账（incomeCents）＝实收＋券入账＋欠款回收＋其它；实际收款（actualReceiptsCents）为期间订单实收。
 */
function adaptMoney(raw) {
  const data = assertData(raw, 'moneyOverview');
  const incomeCents = safeCents(data.incomeCents, 'incomeCents');
  const actualReceiptsCents = safeCents(data.actualReceiptsCents, 'actualReceiptsCents');
  const couponIncomeCents = safeCents(data.couponIncomeCents, 'couponIncomeCents');
  const expenseCents = safeCents(data.expenseCents, 'expenseCents');
  const couponExpenseCents = safeCents(data.couponExpenseCents, 'couponExpenseCents');
  const balanceCents = safeCents(data.balanceCents, 'balanceCents');
  const composition = Array.isArray(data.composition) ? data.composition : [];
  // X 裁定②：收入环用同一响应分项 —— 实收／券入账／残差＝incomeCents−前两者（命名「回款与其它」）。
  // 三项为整数分精确恒等式（合计≡incomeCents，0 分误差）；残差为负＝响应不自洽 → incomeSplitOk=false，
  // 页面降级为「金额口径」块，不编数、不画环。
  const otherIncomeCents = incomeCents - actualReceiptsCents - couponIncomeCents;
  const incomeSplitRows = [
    { key: 'actualReceipts', label: '实际收款', amountCents: actualReceiptsCents },
    { key: 'couponIncome', label: '券入账', amountCents: couponIncomeCents },
    { key: 'otherIncome', label: '回款与其它', amountCents: otherIncomeCents },
  ].map(function (row) {
    return {
      key: row.key,
      label: row.label,
      amountCents: row.amountCents,
      amountText: row.amountCents > 0
        ? yuanText(row.amountCents)
        : (row.amountCents === 0 ? yuanText(0) : '—'),
      shareText: row.amountCents > 0 ? shareText(row.amountCents, incomeCents) : '0.0%',
    };
  });
  const incomeSplitOk = otherIncomeCents >= 0 &&
    (actualReceiptsCents + couponIncomeCents + otherIncomeCents) === incomeCents;
  return {
    periodType: data.periodType,
    period: data.period,
    startMs: isoMs(data.start, 'start'),
    endMs: isoMs(data.endExclusive, 'endExclusive'),
    asOf: isoMs(data.asOf, 'asOf'),
    bookId: String(data.bookId || ''),
    incomeCents: incomeCents,
    incomeText: yuanText(incomeCents),
    actualReceiptsCents: actualReceiptsCents,
    actualReceiptsText: yuanText(actualReceiptsCents),
    couponIncomeCents: couponIncomeCents,
    couponIncomeText: yuanText(couponIncomeCents),
    expenseCents: expenseCents,
    expenseText: yuanText(expenseCents),
    couponExpenseCents: couponExpenseCents,
    couponExpenseText: yuanText(couponExpenseCents),
    balanceCents: balanceCents,
    balanceText: yuanText(balanceCents),
    balanceNegative: balanceCents < 0,
    otherIncomeCents: otherIncomeCents,
    incomeSplitOk: incomeSplitOk,
    incomeSplitRows: incomeSplitRows,
    trend: moneyTrendRows(data.series),
    incomeComposition: compositionRows(composition.filter(function (item) {
      return item && item.direction === 'income';
    }), incomeCents),
    expenseComposition: compositionRows(composition.filter(function (item) {
      return !item || item.direction !== 'income';
    }), expenseCents),
    hasIncome: incomeCents > 0,
    hasExpense: expenseCents > 0,
  };
}

function customerTrendRows(series) {
  const rows = Array.isArray(series) ? series : [];
  return rows.map(function (point) {
    const row = point || {};
    const occurred = !isNullish(row.consumingCustomerCount) || !isNullish(row.newRegisteredCustomerCount) ||
      !isNullish(row.consumptionCents);
    if (!occurred) {
      return {
        bucket: String(row.bucket || ''), label: rowLabel(row, null),
        occurred: false, partial: false, state: '未发生',
        consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null,
        consumingText: '未发生', newText: '未发生', consumptionText: '未发生',
      };
    }
    const consuming = safeCount(row.consumingCustomerCount, 'series.consumingCustomerCount');
    const registered = safeCount(row.newRegisteredCustomerCount, 'series.newRegisteredCustomerCount');
    const consumptionCents = safeCents(row.consumptionCents, 'series.consumptionCents');
    return {
      bucket: String(row.bucket || ''), label: rowLabel(row, null),
      occurred: true, partial: row.partial === true,
      state: row.partial === true ? '截至当前' : '',
      consumingCustomerCount: consuming,
      newRegisteredCustomerCount: registered,
      consumptionCents: consumptionCents,
      consumingText: String(consuming),
      newText: String(registered),
      consumptionText: yuanText(consumptionCents),
    };
  });
}

/** customerDetail.series → 单客消费折线行（只有消费金额一条线）。 */
function detailTrendRows(series) {
  const rows = Array.isArray(series) ? series : [];
  return rows.map(function (point) {
    const row = point || {};
    const occurred = !isNullish(row.consumptionCents);
    if (!occurred) {
      return {
        bucket: String(row.bucket || ''), label: rowLabel(row, null),
        occurred: false, partial: false, state: '未发生',
        consumptionCents: null, consumptionText: '未发生',
      };
    }
    const consumptionCents = safeCents(row.consumptionCents, 'series.consumptionCents');
    return {
      bucket: String(row.bucket || ''), label: rowLabel(row, null),
      occurred: true, partial: row.partial === true,
      state: row.partial === true ? '截至当前' : '',
      consumptionCents: consumptionCents,
      consumptionText: yuanText(consumptionCents),
    };
  });
}

function countText(value) {
  if (isNullish(value) || value === '') return '—';
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? String(Math.floor(num)) : '—';
}

/** customerOverview → 页面视图（V2：同一组序列供人数/消费切换；整月去重人数由服务端提供，不相加桶） */
function adaptCustomers(raw) {
  const data = assertData(raw, 'customerOverview');
  ['registeredCustomerCount', 'consumingCustomerCount', 'newRegisteredCustomerCount', 'orderCount'].forEach(function (field) {
    if (isNullish(data[field]) || !Number.isSafeInteger(Number(data[field])) || Number(data[field]) < 0) throw schemaError(field + ' 非法');
  });
  const consumptionCents = safeCents(data.consumptionCents, 'consumptionCents');
  return {
    periodType: data.periodType,
    period: data.period,
    asOf: isoMs(data.asOf, 'asOf'),
    registeredCustomerCount: Number(data.registeredCustomerCount) || 0,
    consumingCustomerCount: Number(data.consumingCustomerCount) || 0,
    newRegisteredCustomerCount: Number(data.newRegisteredCustomerCount) || 0,
    registeredText: countText(data.registeredCustomerCount),
    consumingText: countText(data.consumingCustomerCount),
    newText: countText(data.newRegisteredCustomerCount),
    consumptionCents: consumptionCents,
    consumptionText: yuanText(consumptionCents),
    orderCount: Number(data.orderCount) || 0,
    orderCountText: countText(data.orderCount),
    trend: customerTrendRows(data.series),
  };
}

function rankingItems(list) {
  const rows = Array.isArray(list) ? list : [];
  return rows.map(function (item) {
    const raw = item || {};
    const customerId = raw.customerId === null || raw.customerId === undefined ? '' : String(raw.customerId);
    const detailAvailable = raw.detailAvailable === true;
    const consumptionCents = safeCents(raw.consumptionCents, 'ranking.consumptionCents');
    return {
      rank: Number(raw.rank) || 0,
      rankText: String(Number(raw.rank) || 0),
      customerId: customerId,
      displayName: String(raw.displayName || '历史客户'),
      detailAvailable: detailAvailable,
      canOpen: detailAvailable && !!customerId,
      consumptionCents: consumptionCents,
      consumptionText: yuanText(consumptionCents),
      orderCount: Number(raw.orderCount) || 0,
      orderCountText: countText(raw.orderCount),
    };
  });
}

/** customerRanking → 页面视图（V2：cursor 原样带回；快照过期由服务端 CURSOR_EXPIRED 表达） */
function adaptRanking(raw) {
  const data = assertData(raw, 'customerRanking');
  return {
    periodType: data.periodType,
    period: data.period,
    asOf: isoMs(data.asOf, 'asOf'),
    items: rankingItems(data.items),
    totalText: countText(data.total),
    hasMore: data.nextCursor !== null && data.nextCursor !== undefined && data.nextCursor !== '',
    nextCursor: data.nextCursor === null || data.nextCursor === undefined ? null : String(data.nextCursor),
  };
}

/** customerDetail → 页面视图（V2：当前欠款标「当前」，不归所选期间；期间拆分全部用服务端字段） */
function adaptDetail(raw) {
  const data = assertData(raw, 'customerDetail');
  const consumptionCents = safeCents(data.consumptionCents, 'consumptionCents');
  const actualReceiptsCents = safeCents(data.actualReceiptsCents, 'actualReceiptsCents');
  const originalDebtCents = safeCents(data.originalDebtCents, 'originalDebtCents');
  const couponCents = safeCents(data.couponCents, 'couponCents');
  const debtCents = safeCents(data.currentDebtCents, 'currentDebtCents');
  const volume = Number(data.actualLitres);
  const profile = data.profileSummary && typeof data.profileSummary === 'object' ? data.profileSummary : {};
  return {
    displayName: String(profile.displayName || ''),
    internalCode: profile.internalCode === null || profile.internalCode === undefined ? '' : String(profile.internalCode),
    periodType: data.periodType,
    period: data.period,
    asOf: isoMs(data.asOf, 'asOf'),
    asOfText: formatDateTime(data.asOf),
    consumptionCents: consumptionCents,
    consumptionText: yuanText(consumptionCents),
    actualReceiptsCents: actualReceiptsCents,
    actualReceiptsText: yuanText(actualReceiptsCents),
    originalDebtCents: originalDebtCents,
    originalDebtText: yuanText(originalDebtCents),
    couponCents: couponCents,
    couponText: yuanText(couponCents),
    hasCoupon: couponCents > 0,
    orderCount: Number(data.orderCount) || 0,
    orderCountText: countText(data.orderCount),
    volumeLitres: Number.isFinite(volume) ? volume : 0,
    volumeText: Number.isInteger(volume) ? String(volume) : (Number.isFinite(volume) ? volume.toFixed(1) : '0'),
    currentDebtCents: debtCents,
    debtText: yuanText(debtCents),
    hasDebt: debtCents > 0,
    debtAsOfText: formatDateTime(data.debtAsOf),
    trend: detailTrendRows(data.series),
  };
}

/** 文字数据行（组件「查看文字数据」与无障碍数据列表共用） */
function textRows(trend, mode) {
  const rows = Array.isArray(trend) ? trend : [];
  return rows.map(function (point) {
    const label = point.label || bucketLabel(point.bucket, null);
    const state = point.state || bucketState(point);
    if (state === '未发生') return { label: label, text: '未发生' };
    // 组件兼容：页面传适配后的 *Text 字段；直接喂原始桶（counts/Cents）也给出读数，不显示 '—'
    const consumingText = point.consumingText !== undefined
      ? point.consumingText
      : (!isNullish(point.consumingCustomerCount) && Number.isFinite(Number(point.consumingCustomerCount)) ? String(point.consumingCustomerCount) : '—');
    const newText = point.newText !== undefined
      ? point.newText
      : (!isNullish(point.newRegisteredCustomerCount) && Number.isFinite(Number(point.newRegisteredCustomerCount)) ? String(point.newRegisteredCustomerCount) : '—');
    // 运行闸门 R-J04-A05-R4-R4-01：文字数据行的金额统一「元」口径
    // —— plainMoney（去币符、去整数尾零）+ ' 元'；不再沿用适配层带 ¥ 的 consumptionText。
    // 兼容只给展示字段的调用方：去掉 ¥ 后补「元」，不反向解析金额。
    const consumptionYuanText = (function () {
      if (!isNullish(point.consumptionCents) && Number.isFinite(Number(point.consumptionCents))) {
        return plainMoney(Number(point.consumptionCents)) + ' 元';
      }
      const fallback = String(point.consumptionText === undefined ? '' : point.consumptionText)
        .replace(/¥/g, '').trim();
      if (!fallback) return '—';
      return /元/.test(fallback) ? fallback : fallback + ' 元';
    })();
    if (mode === 'consumption') {
      return { label: label, text: consumptionYuanText + (state ? '（' + state + '）' : '') };
    }
    if (mode === 'both') {
      return {
        label: label,
        text: '消费客户 ' + (consumingText || '—') + ' 人 · 新增注册 ' + (newText || '—') + ' 人 · 消费金额 '
          + consumptionYuanText + (state ? '（' + state + '）' : ''),
      };
    }
    return {
      label: label,
      text: '消费客户 ' + (consumingText || '—') + ' 人 · 新增注册 ' + (newText || '—') + ' 人'
        + (state ? '（' + state + '）' : ''),
    };
  });
}

module.exports = {
  TIME_ZONE: TIME_ZONE,
  ERROR_TEXT: ERROR_TEXT,
  CUSTOMER_MODES: CUSTOMER_MODES,
  normalizeCustomerMode: normalizeCustomerMode,
  nextCustomerMode: nextCustomerMode,
  codeOf: codeOf,
  messageOf: messageOf,
  assertData: assertData,
  currentPeriod: currentPeriod,
  normalizePeriod: normalizePeriod,
  shiftPeriod: shiftPeriod,
  periodText: periodText,
  granularityText: granularityText,
  formatCents: formatCents,
  plainMoney: plainMoney,
  axisTickText: axisTickText,
  kpiLayout: kpiLayout,
  yuanText: yuanText,
  signedYuanText: signedYuanText,
  shareText: shareText,
  bucketLabel: bucketLabel,
  bucketState: bucketState,
  trendValueText: trendValueText,
  adaptMoney: adaptMoney,
  adaptCustomers: adaptCustomers,
  adaptRanking: adaptRanking,
  adaptDetail: adaptDetail,
  textRows: textRows,
};
