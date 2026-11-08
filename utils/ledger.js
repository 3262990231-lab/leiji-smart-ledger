/**
 * 账面页的纯展示工具。
 *
 * 所有日期口径固定为亚洲/上海（UTC+8），不依赖手机当前时区；云函数也使用同一算法。
 */

'use strict';

const CONFIG = require('./config');
const { formatNumber, shortMoney } = require('./format');
const session = require('./session-state');

const SHANGHAI_OFFSET = 8 * 60 * 60 * 1000;

function shanghaiParts(value) {
  const raw = value && value.__serverDate ? Date.now() : value;
  const date = raw instanceof Date ? raw : new Date(raw || Date.now());
  const shifted = new Date(date.getTime() + SHANGHAI_OFFSET);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function currentMonth(now) {
  const p = shanghaiParts(now || Date.now());
  return p.year + '-' + pad(p.month);
}

function normalizeMonth(value) {
  const hit = /^(\d{4})-(\d{2})$/.exec(String(value || ''));
  if (!hit) return currentMonth();
  const year = Number(hit[1]);
  const month = Number(hit[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return currentMonth();
  return year + '-' + pad(month);
}

function shiftMonth(value, delta) {
  const normalized = normalizeMonth(value);
  const parts = normalized.split('-');
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1 + Number(delta || 0), 1));
  return date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1);
}

function monthLabel(value) {
  const normalized = normalizeMonth(value);
  const parts = normalized.split('-');
  return Number(parts[0]) + '年' + Number(parts[1]) + '月';
}

/**
 * 月份字符串比较：`'YYYY-MM'` 定长，直接按字典序比就是时间序（第 16 轮翻月下限用）。
 * 认不出的值返回 false —— 宁可挡住"往回翻"，也不要有一次算错就翻进无底洞。
 */
function monthOnOrAfter(value, floor) {
  const month = /^\d{4}-\d{2}$/.test(String(value || '')) ? String(value) : '';
  const base = /^\d{4}-\d{2}$/.test(String(floor || '')) ? String(floor) : '';
  if (!month || !base) return false;
  return month >= base;
}

/**
 * 柱状图命中测试（第 16 轮）：给一个**画布内 CSS 像素**的 x，返回命中的柱子下标，空白返回 -1。
 * 命中区由 `ledger-stats.drawBars` 绘制时记下（`{ x, width }`，一个月的两根柱算一格）。
 *
 * 判定方式：**按这一格的中心取半径** —— `半径 = max(padPx, width / 2)`：
 *   · `width / 2` 保证整根柱子（两根柱整体）一定点得到；
 *   · `padPx`（默认 8）是给手指的余量；
 *   · 一个月格宽约 25~29 CSS 像素，`2 * padPx = 16` 小于格宽 ⇒ **相邻月份不会互相吃掉**，
 *     月与月之间仍然留着能点到"空白"的缝（这是"点空白 → -1"能成立的前提）。
 * 纯函数：不碰 canvas、不碰 this —— 这样这一条能被单测直接钉住。
 */
function hitBar(hits, x, padPx) {
  const list = hits || [];
  const pad = Number(padPx) >= 0 ? Number(padPx) : 0;
  const point = Number(x);
  if (!isFinite(point)) return -1;
  for (let index = 0; index < list.length; index += 1) {
    const hit = list[index] || {};
    const width = Number(hit.width) || 0;
    const center = (Number(hit.x) || 0) + width / 2;
    const radius = Math.max(pad, width / 2);
    if (Math.abs(point - center) <= radius) return index;
  }
  return -1;
}

/** 进入金额/支出金额的**单行**样式（色值来自 THEME；页面与 WXML 都不写色值） */
function amountStyle(color) {
  return 'color:' + color + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
}

/** 第 18 轮 B18-3：只"不换行 + 省略号"（不带色值）—— 六处金额的兜底内联样式 */
function ellipsisStyle() {
  return 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
}

/**
 * 月份分隔行的右侧汇总文案（第 18 轮 B18-1 #2）：`总支出 ¥x ・ 总入账 ¥y`。
 * 没取到这个月的 overview 时返回空串（页面就只显示月份）。
 */
function monthSummaryText(income, expense) {
  return '总支出 ' + shortMoney(expense) + ' ・ 总入账 ' + shortMoney(income);
}

/**
 * 连续流水 → **渲染块**（第 18 轮 B18-1）：每个月前面插一行"月份分隔行"，后面跟该月的日卡。
 *   · 入参 `summaries` = `{ '2026-08': { incomeText, expenseText } }`，缺的月只出月份、不出汇总；
 *   · 每个月**都**有一行分隔（包括第一个月）—— 表头"跟视口"就是靠观察这些分隔行实现的；
 *   · `key` 全局唯一（`month-2026-08` / 日卡沿用 groupByDay 的 dayKey），WXML 直接 wx:key="key"。
 */
function buildStreamBlocks(list, summaries) {
  const days = groupByDay(list);
  const blocks = [];
  let currentMonth = '';
  days.forEach(function (day) {
    const month = String(day.key || '').slice(0, 7);
    if (month !== currentMonth) {
      currentMonth = month;
      const sum = (summaries || {})[month] || null;
      blocks.push({
        type: 'month',
        key: 'month-' + month,
        month: month,
        monthText: month ? monthLabel(month) : '',
        hasSummary: !!sum,
        summaryText: sum ? monthSummaryText(sum.income, sum.expense) : '',
      });
    }
    blocks.push(Object.assign({ type: 'day' }, day));
  });
  return blocks;
}

/**
 * 柱状图几何（第 18 轮 B18-2 建立；第 19 轮 B19-1 中线整体下移）—— **画图与点击用同一套数学**（U-17 的教训：别再量 DOM）。
 * 上下镜像单柱：中线 = `height × CONFIG.ledger.barMidRatio`（**0.62**；第 18 轮是 height / 2），
 * 收入自中线向上、支出自中线向下，比例取 12 个月
 * `max(income, expense)` 的最大值（保底 1），上下各留 `margin` 余量；
 * `amount === 0` 的那一侧**不画**（高度 0，一根都不留）。
 *
 * ⚠️ 第 18 轮 U-19：画布顶部有一条 **读数带**（`CONFIG.ledger.chartReadBandPx = 40`），
 *    气泡固定待在里面 —— 所以**任何一根柱子的顶都不许高过 `mid − 读数带`**
 *    （收入侧 `incomeUsable = mid − 读数带 − 12`，再对每根柱子的高度夹一次上限 `maxBar = mid − 读数带`）。
 * ⚠️ 第 19 轮 B19-1：支出侧**不扣读数带**（带在下半张画布的上方），`expenseUsable = height − mid − 12`。
 * ⚠️ 第 20 轮 B20-2：`options.bottomInset`（px，缺省 0）把**支出侧**可用高度再收掉一条"X 轴标注带" ——
 *    画布底部要写 1…12 的数字，柱子不许压上去；**中线（0.62 × height）与读数带口径一个字没变**。
 * @returns { mid, gap, barWidth, usable(收入侧), incomeUsable, expenseUsable,
 *            slots: [{ index, left, center, incomeHeight, expenseHeight, top }] }
 *          `top` = 该格"较高那根柱"的顶（永远 ≥ 读数带高度）
 */
function barLayout(months, width, height, barWidth, options) {
  const rows = months || [];
  const bar = Math.max(1, Number(barWidth) || 0);
  const gap = Number(width) / 12;
  // 第 19 轮 B19-1：中线由 height/2 改成 height × barMidRatio（整体下移 → 收入柱更高）
  const midRatio = Number(CONFIG.ledger.barMidRatio) > 0 ? Number(CONFIG.ledger.barMidRatio) : 0.5;
  const mid = Number(height) * midRatio;
  const margin = 12; // 上下各留的余量（px）
  const bottomInset = Math.max(0, Number(options && options.bottomInset) || 0); // 第 20 轮：X 轴数字带
  const readBand = Math.max(0, Number(CONFIG.ledger.chartReadBandPx) || 0); // 顶部读数带
  // 两侧可用高度不一样：收入侧（中线上方）要扣读数带，支出侧（中线下方）只用扣下边距
  const incomeUsable = Math.max(20, mid - readBand - margin);
  const expenseUsable = Math.max(20, Number(height) - mid - margin - bottomInset);
  const maxBar = Math.max(0, mid - readBand); // 柱顶不得进读数带 ⇒ 高度上限
  const max = Math.max.apply(null, [1].concat(rows.map(function (item) {
    return Math.max(Number(item.income) || 0, Number(item.expense) || 0);
  })));
  const slots = rows.map(function (item, index) {
    const income = Math.max(0, Number(item.income) || 0);
    const expense = Math.max(0, Number(item.expense) || 0);
    const incomeHeight = income > 0 ? Math.min(maxBar, Math.max(1, incomeUsable * income / max)) : 0;
    const expenseHeight = expense > 0 ? Math.max(1, expenseUsable * expense / max) : 0;
    const taller = Math.max(incomeHeight, expenseHeight);
    return {
      index: index,
      left: index * gap + (gap - bar) / 2,
      center: index * gap + gap / 2,
      incomeHeight: incomeHeight,
      expenseHeight: expenseHeight,
      top: taller > 0 ? mid - taller : mid,
    };
  });
  return {
    mid: mid, gap: gap, barWidth: bar,
    usable: incomeUsable, incomeUsable: incomeUsable, expenseUsable: expenseUsable,
    slots: slots,
  };
}

/**
 * 饼图几何（第 18 轮 B18-4）—— **画图与点击命中用同一套数学**。
 * 从 12 点方向（-90°）顺时针切，扇区顺序与 `categoryBreakdown` 一致。
 * ⚠️ 第 18 轮 U-19：圆心下移 `CONFIG.ledger.pieCyOffsetPx`，并把半径夹到
 *    `cy − (读数带 + 8)` 以内 —— 圆顶（进而扇形）进不了顶部那条读数带，气泡才不会被盖住。
 * ⚠️ 第 19 轮 B19-6①：改成**圆环**（内径 = 半径 × `chartDonutInnerRatio`），扇区之间留 `chartDonutGapPx` 白缝；
 *    每个扇区多给 `midAngle`（引线标签要从"扇区中线"往外画）与 `percentText`（占比文案）。
 * @returns { cx, cy, radius, innerRadius, total, slices: [{ index, start, end, ratio, midAngle, percentText }] }
 */
function pieLayout(rows, width, height, ratio) {
  const list = rows || [];
  const total = list.reduce(function (sum, item) {
    return sum + Math.max(0, Number(item.amount) || 0);
  }, 0);
  const cx = Number(width) / 2;
  const cy = Number(height) / 2 + Math.max(0, Number(CONFIG.ledger.pieCyOffsetPx) || 0);
  const minTopGap = Math.max(0, Number(CONFIG.ledger.chartReadBandPx) || 0) + 8; // 圆顶离画布顶的硬下限
  const wanted = Math.min(Number(width), Number(height)) *
    (Number(ratio) > 0 ? Number(ratio) : CONFIG.ledger.pieRadiusRatio);
  const radius = Math.max(10, Math.min(wanted, Math.max(10, cy - minTopGap)));
  const innerRatio = Math.max(0, Number(CONFIG.ledger.chartDonutInnerRatio) || 0);
  const innerRadius = radius * innerRatio;
  const slices = [];
  let start = -Math.PI / 2;
  list.forEach(function (item, index) {
    const amount = Math.max(0, Number(item.amount) || 0);
    const end = total > 0 ? start + Math.PI * 2 * amount / total : start;
    const share = total > 0 ? amount / total : 0;
    slices.push({
      index: index,
      start: start,
      end: end,
      ratio: share,
      midAngle: (start + end) / 2,
      percentText: (share * 100).toFixed(1) + '%',
    });
    start = end;
  });
  return {
    cx: cx, cy: cy, radius: radius, innerRadius: innerRadius, total: total, slices: slices,
  };
}

/**
 * 饼图命中：给画布内 CSS 像素 (x, y) → 扇区下标；点在圆外 / 没数据 → -1。
 * 角度按 `pieLayout` 的坐标系（-90° 起、顺时针）归一化后落在 [start, end) 里。
 */
function hitPie(layout, x, y) {
  if (!layout || !(layout.total > 0)) return -1;
  const pointX = Number(x);
  const pointY = Number(y);
  if (!isFinite(pointX) || !isFinite(pointY)) return -1;
  const dx = pointX - layout.cx;
  const dy = pointY - layout.cy;
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance > layout.radius) return -1;
  // 第 19 轮 B19-6①：圆环的**洞**不是扇区（点在洞里 = 点空白 → 收起）
  if (distance < (Number(layout.innerRadius) || 0)) return -1;
  let angle = Math.atan2(dy, dx); // [-π, π]
  const start = -Math.PI / 2;
  // 把角度平移到以 start 为 0 的 [0, 2π)
  while (angle < start) angle += Math.PI * 2;
  while (angle >= start + Math.PI * 2) angle -= Math.PI * 2;
  const slices = layout.slices || [];
  for (let index = 0; index < slices.length; index += 1) {
    const slice = slices[index];
    if (angle >= slice.start && (angle < slice.end || index === slices.length - 1)) return slice.index;
  }
  return -1;
}

function dayKey(value) {
  const p = shanghaiParts(value);
  return p.year + '-' + pad(p.month) + '-' + pad(p.day);
}

function dayLabel(value, now) {
  const key = dayKey(value);
  const today = dayKey(now || Date.now());
  const p = shanghaiParts(value);
  return p.month + '月' + p.day + '日' + (key === today ? ' 今天' : '');
}

function timeLabel(value) {
  const p = shanghaiParts(value);
  return pad(p.hour) + ':' + pad(p.minute);
}

function categoryIcon(key) {
  const list = (CONFIG.ledger && CONFIG.ledger.categories) || [];
  const hit = list.filter(function (item) { return item.key === key; })[0];
  return (hit && hit.icon) || '其';
}

/** 用途键 → 中文文案（与 config.ledger.categories 同源；认不出的键按"其他"兜底）。 */
function categoryText(key) {
  const list = (CONFIG.ledger && CONFIG.ledger.categories) || [];
  const hit = list.filter(function (item) { return item.key === key; })[0];
  return (hit && hit.text) || '其他';
}

/**
 * 空值判定：'' / null / undefined 都算"没填"（摘要显示 `—`，**不许把空当 0**）。
 * 0 是填过的值（`shortMoney(0)` → `¥0`），不在这里拦。
 */
function blankValue(value) {
  return value === '' || value === null || value === undefined;
}

/**
 * 第 21 轮 B21-1：完成并记账**半屏浮层**的「客户 / 用途」两行**固定只读信息**（不随输入变）。
 * 列表页与详情页共用同一份，保证"两页同源"。
 */
function completeSheetProfile(info) {
  const data = info || {};
  return [
    { label: '客户', value: String(data.customer || '').trim() || '未填' },
    { label: '用途', value: categoryText(data.categoryKey || 'fuel') },
  ];
}

/**
 * 第 21 轮 B21-1：完成浮层的**金额摘要**行 —— 由页面按**浮层里的当前输入**实时重算，组件只渲染。
 *   · 金额走 `shortMoney`（账单侧口径）、油量走 `formatNumber`（与订单卡"用量"一致）；
 *   · 没填的字段显示 `—`；备注缺 → 无；收款方式缺 → `—`。
 */
function completeSheetSummary(info) {
  const data = info || {};
  const payMethod = String(data.payMethodText || '').trim();
  const remark = String(data.remark || '').trim();
  return [
    { label: '油量', value: blankValue(data.volume) ? '—' : formatNumber(data.volume) + ' 升' },
    { label: '收款', value: blankValue(data.paid) ? '—' : shortMoney(data.paid) },
    { label: '欠款', value: blankValue(data.debt) ? '—' : shortMoney(data.debt) },
    { label: '收款方式', value: payMethod || '—' },
    { label: '备注', value: remark || '无' },
  ];
}

/**
 * 第 20 轮建立、第 21 轮沿用：**一次取全 7 行**的整表口径（客户 / 用途 + 金额摘要）。
 * ⚠️ 第 21 轮起，页面开浮层走 `completeSheetView`（分块渲染：profile 固定在上、summary 随输入实时），
 *    这个整表函数留给契约 / 用例，以及将来"需要一次性摘要"的地方，守住同一套顺序与格式。
 */
function completeSheetRows(info) {
  return completeSheetProfile(info).concat(completeSheetSummary(info));
}

/**
 * 第 21 轮 B21-1：完成浮层的**输入字段配置**（`[{ key, label, placeholder, type, value }]`）。
 * 值来自页面持有的表单对象；组件只负责渲染 + 把输入回抛给页面（`input` 事件），
 * **组件不做业务校验、不发请求** —— 校验与提交都在页面（失败还留在浮层里）。
 */
function completeSheetFields(form) {
  const source = form || {};
  const valueOf = function (key) {
    const value = source[key];
    return value === undefined || value === null ? '' : String(value);
  };
  return [
    { key: 'amount', label: '本次加油量（升）', placeholder: '必填', type: 'digit', value: valueOf('amount') },
    { key: 'paid', label: '本次收款（元）', placeholder: '不收就留空', type: 'digit', value: valueOf('paid') },
    { key: 'debt', label: '新增欠款（元）', placeholder: '不欠就留空', type: 'digit', value: valueOf('debt') },
    { key: 'remark', label: '备注', placeholder: '选填', type: 'text', value: valueOf('remark') },
  ];
}

/**
 * 第 21 轮 B21-1：完成浮层"**填写 + 摘要同源**"的三块数据（两页共用同一份口径）：
 *   `{ fields（输入配置，带当前值）, profile（客户 / 用途 固定行）, summary（金额摘要，随输入实时） }`
 * 页面每次打开浮层 / 每次收到 input、pick 事件都重算一次 —— 浮层里看到的摘要就是马上要提交的内容。
 */
function completeSheetView(info) {
  const data = info || {};
  return {
    profile: completeSheetProfile(data),
    summary: completeSheetSummary(data),
    fields: completeSheetFields(data.form),
  };
}

function decorateEntry(raw) {
  const direction = raw.direction === 'expense' ? 'expense' : 'income';
  const amount = Math.max(0, Number(raw.amount) || 0);
  const categoryKey = raw.category_key || 'fuel';
  const categoryText = raw.category_text || (categoryKey === 'fuel' ? '加油' : '其他');
  const colors = CONFIG.THEME;
  return Object.assign({}, raw, {
    direction: direction,
    amount: amount,
    category_key: categoryKey,
    category_text: categoryText,
    iconText: categoryIcon(categoryKey),
    timeText: timeLabel(raw.occurred_at),
    // 第 16 轮：明细行金额改**短金额**（≥1 万写 x.x万），超长也不换行、不撑破一行
    amountText: (direction === 'expense' ? '−' : '+') + shortMoney(amount),
    amountStyle: amountStyle(direction === 'expense' ? colors.ledgerExpenseText : colors.ledgerIncomeText),
    storeText: raw.store_name_snapshot || '未关联门店',
    remarkText: raw.remark || '',
    pendingText: raw.confirmed === false ? '待确认' : '',
    // 第 25 轮 B25-5.2：待确认行照旧是黄色标签（色值来自 config，页面不写死）
    pendingStyle: raw.confirmed === false ? 'background:' + CONFIG.THEME.statusPending + ';' : '',
  });
}

function groupByDay(list) {
  const days = [];
  const map = {};
  (list || []).map(decorateEntry).forEach(function (item) {
    const key = dayKey(item.occurred_at);
    let day = map[key];
    if (!day) {
      day = {
        key: key,
        dateText: dayLabel(item.occurred_at),
        income: 0,
        expense: 0,
        incomeText: shortMoney(0),
        expenseText: shortMoney(0),
        entries: [],
      };
      map[key] = day;
      days.push(day);
    }
    day.entries.push(item);
    // 待确认账可以在“待确认”视图里列出，但不能进入日卡收支合计。
    // 顶部统计与排行在云函数侧同样只统计 confirmed，三处口径保持一致。
    if (item.confirmed !== false) {
      if (item.direction === 'expense') day.expense += item.amount;
      else day.income += item.amount;
    }
    // 第 16 轮：日卡头顶的两个金额也走短金额（去掉"收 / 支"文字后要单行放得下）
    day.incomeText = shortMoney(day.income);
    day.expenseText = shortMoney(day.expense);
  });
  days.forEach(function (day) {
    day.incomeStyle = amountStyle(CONFIG.THEME.ledgerIncomeText);
    day.expenseStyle = amountStyle(CONFIG.THEME.ledgerExpenseText);
  });
  return days;
}

/** 分页追加时按来源 + id 去重并恢复稳定倒序，跨页同日会自然合并到同一日卡。 */
function mergeEntries(current, incoming) {
  const seen = {};
  return (current || []).concat(incoming || []).filter(function (entry) {
    const key = String(entry.source || '') + ':' + String(entry.id || '');
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  }).sort(function (a, b) {
    return new Date(b.occurred_at || 0).getTime() - new Date(a.occurred_at || 0).getTime();
  });
}

/**
 * ===== JADE-V2-A05：共享账本就是/导出共用纯函数 =====
 */

/** 元输入（最多两位小数）→ 整数分；非法/超 1,000,000 元/≤0 返回 null（与旧 MONEY_MAX 同口径）。 */
function yuanTextToCents(text) {
  const s = String(text === undefined || text === null ? '' : text).trim();
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(s)) return null;
  const parts = s.split('.');
  const cents = Number(parts[0]) * 100 + Number(((parts[1] || '') + '00').slice(0, 2));
  const maxCents = Number(CONFIG.record && CONFIG.record.moneyMax) > 0
    ? Number(CONFIG.record.moneyMax) * 100 : 100000000;
  return Number.isSafeInteger(cents) && cents > 0 && cents <= maxCents ? cents : null;
}

/** 整数分 → 元输入框文本（最少必要小数位：50000 → '500'，333333 → '3333.33'）。 */
function centsToYuanText(cents) {
  const value = Math.max(0, Math.round(Number(cents) || 0));
  const yuan = Math.floor(value / 100);
  const rest = value % 100;
  if (rest === 0) return String(yuan);
  if (rest % 10 === 0) return yuan + '.' + (rest / 10);
  return yuan + '.' + (rest < 10 ? '0' + rest : String(rest));
}

/** 整数分 → 展示金额（¥＋千分位＋两位小数，hero/汇总口径；负数保留符号）。 */
function centsMoneyText(cents) {
  const value = Math.round(Number(cents) || 0);
  const neg = value < 0;
  const abs = Math.abs(value);
  const yuan = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const rest = abs % 100;
  return (neg ? '-' : '') + '¥' + yuan + '.' + (rest < 10 ? '0' + rest : String(rest));
}

/** V2 写动作的 clientRequestId：16—128 位 ASCII（[A-Za-z0-9_-]），同页重试请复用同一个。 */
function newRequestId(tag) {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return (String(tag || 'req') + Date.now().toString(36) + rand)
    .replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
}

/**
 * A05：当前账本（跨 summary / books / export / ledger-detail 共用的会话级存储）。
 * 归属会话键（账号+角色+租户）——切身份由 session 清理，旧账本不会带到新身份；
 * `bookId:''` 表示"服务端默认工作账本"（老账号/老客户端兼容路径）。
 */
const BOOK_VIEW_ROUTE = 'ledger:active-book';

function normalizeBook(raw) {
  const data = raw || {};
  const type = data.type === 'manual' ? 'manual' : 'work';
  const bookId = typeof data.bookId === 'string' ? data.bookId : '';
  const name = String(data.name || '').trim() ||
    (type === 'manual' ? '手工账本' : '工作账本');
  return { bookId: bookId, name: name, type: type };
}

function readActiveBook() {
  return normalizeBook(session.read(BOOK_VIEW_ROUTE));
}

function writeActiveBook(book) {
  const normalized = normalizeBook(book);
  session.write(BOOK_VIEW_ROUTE, normalized);
  return normalized;
}

function isWorkBook(book) {
  return !book || book.type !== 'manual';
}

module.exports = {
  currentMonth: currentMonth,
  normalizeMonth: normalizeMonth,
  shiftMonth: shiftMonth,
  monthLabel: monthLabel,
  dayKey: dayKey,
  dayLabel: dayLabel,
  timeLabel: timeLabel,
  monthOnOrAfter: monthOnOrAfter,
  hitBar: hitBar,
  amountStyle: amountStyle,
  ellipsisStyle: ellipsisStyle,
  monthSummaryText: monthSummaryText,
  buildStreamBlocks: buildStreamBlocks,
  barLayout: barLayout,
  pieLayout: pieLayout,
  hitPie: hitPie,
  decorateEntry: decorateEntry,
  categoryText: categoryText,
  completeSheetRows: completeSheetRows,
  completeSheetProfile: completeSheetProfile,
  completeSheetSummary: completeSheetSummary,
  completeSheetFields: completeSheetFields,
  completeSheetView: completeSheetView,
  mergeEntries: mergeEntries,
  groupByDay: groupByDay,
  yuanTextToCents: yuanTextToCents,
  centsToYuanText: centsToYuanText,
  centsMoneyText: centsMoneyText,
  newRequestId: newRequestId,
  normalizeBook: normalizeBook,
  readActiveBook: readActiveBook,
  writeActiveBook: writeActiveBook,
  isWorkBook: isWorkBook,
};
