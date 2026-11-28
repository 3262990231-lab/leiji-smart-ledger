/**
 * 工作人员 / 财务 / 老板的订单页（第 7 轮改版）。
 *
 * 与客户页的关键差别：这里调 list 时带 `scope: 'all'`。
 * 云函数只对 staff / finance / admin 真的返回全部；普通用户即使手动传这个参数，
 * 也只会拿到自己的单（静默降级，见 cloudfunctions/oilRequest）。
 *
 * 第 7 轮改了什么（需求方批准的《订单页改版 · 先做订单》）；第 8 轮改导航与第二排；
 * **第 13 轮（需求方色彩定稿）起口径变了，以下几条是唯一准绳**：
 *   1. **绿色自定义导航**（`navigationStyle: custom`）：**返回 / 刷新两个图标**
 *      （`images/ui/back.png`、`refresh.png`），**没有「…」**（其余状态都进了「筛选」弹层）；
 *      标题由 `.nav__title` 绝对定位真居中；订单页**没有"确认"按钮**；
 *   2. **第二排就一排 5 个圈**（普通 flex，**不横滑**）：**第 16 轮 B16-5 重排**为
 *      全部 / 待确认 / 进行中 / **待接** / **筛选**（「已确认」不再占圈，改从「筛选」弹层进）；
 *      时间 / 排序 / 搜索**不再常驻**，全在「筛选」弹层里（含一键重置）；
 *   3. **订单卡**直接显示六项：用量(升) / **金额三段（应收 / 已收 / 还欠含历史）** / 客户名+门店地址 / 工作人员 / 上报时间 / 「详情」；
 *      **底色按状态一刀切**（`utils/status.js` 的 `orderCardStyle`，色值全在 `THEME.state*`）：
 *      **待接 = 浅蓝底 · 进行中(已接) = 蓝底 · 待确认 = 黄底 · 已确认 = 绿底 · 已取消/终止 = 灰底**，
 *      **五档统一深色字（不做白字）**；
 *      **边条默认和底色同一支主色、深一档且看得见**；**只有"和欠款有关"的用红条** ——
 *      该客户实时欠款 > 0（`alertDebt`）→ 边条一律 `THEME.debtBar`，盖掉状态色（底色不动，如"进行中 + 有欠 = 蓝底红边"）；
 *      **欠款判据第 12 轮起只看实时欠款**（没欠款的待接单不再标红）；"未完成"是**另一个字段**
 *      （`unfinished`），只决定「欠款·未完成」筛不筛得到 —— 筛出来的单**有红条有不红**，正常；
 *      ⚠️ 页头注释跟着口径改 —— 这条踩过三次（R3-C-01 / R8-C-01 / R11-C-02），改口径必须同步这里；
 *   4. **详情改成独立大页**（`pages/staff/requests/detail`，navigateTo）；
 *      返回时**保留筛选与滚动位置**（onShow 不再无条件重拉，只有详情页改过数据才刷新）；
 *   5. **右下角加号 = 自定义编辑模式**（进入后按钮变"退出"，卡片上的「详情」变「编辑」）；
 *   6. **「管理调整」没了（第 12 轮 B12-4）**：原来那个二选一弹层拆掉 —— "改预约时间"本来就有独立按钮
 *      （卡片上的「改时间」），剩下的"终止订单"直接叫「**终止（作废）**」并加二次确认；只有老板看得到。
 *
 * 口径（云函数侧实现，页面只传参）：
 *   · "进行中" = **只算 accepted**；「筛选」弹层里是其余状态（待接 / 已取消 / 终止）；
 *   · 欠款（红条）由云函数用**实时数据**现算（关 R6-S-01），页面不再自己拿镜像字段判红；
 *   · 「欠款·未完成」筛选是"欠款 **或** 未完成"（语义没变），所以筛出来的单**有红条也有不红的**，正常；
 *   · 终止（作废）**只改状态**：不写 oil_records、不动欠款 —— 已完成（done）也能终止（B12-5/B12-6）；
 *   · **空态文案跟着圈走**（第 17 轮 B17-8）：待接 / 进行中 / 待确认 各有说法，纯「全部」=「还没有订单」，
 *     任何筛选（时间 / 关键词 / 欠款·未完成 / 弹层状态）生效时统一「没有匹配的订单」；
 *   · 金额镜像缺字段 = `—`（不许当 0）。
 *
 * 第 20 轮（B20-4）浮层建成；**第 21 轮（B21-1 / B21-2）口径**：
 *   · **点「完成」= 直接开半屏浮层**（需求方："点了完成还是没浮窗"）——填写（加油量 / 收款 / 欠款 /
 *     收款方式 / 备注）全在浮层里，旧的页内填写卡已删（**全页只有一个填写入口**）；
 *     「确认完成并记账」先校验（不过 → toast + **留在浮层**、零请求），过了才 `oilRecord.add`；
 *     摘要随输入实时重算（`utils/ledger.completeSheetView`，两页同源）；失败留在浮层里 toast 原文。
 *   · **订单行长按 = 终止（作废）**：admin + finance（staff 长按不响应，真拦截在云函数 `updateStatus`）；
 *     二次确认带客户 + 当前状态、确认键「终止」；成功后重拉列表 + toast「已终止」。
 */

const { call } = require('../../../utils/cloud');
const cache = require('../../../utils/cache');
const session = require('../../../utils/session-state');
const { formatDateTime, formatNumber } = require('../../../utils/format');
const {
  statusText,
  isFinalStatus,
  orderStatusText,
  orderCardStyle,
  stateKeyOf,
} = require('../../../utils/status');
const CONFIG = require('../../../utils/config');
const statistics = require('../../../utils/statistics');
const { roleOf, landingUrl } = require('../../../utils/nav');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

/** A02-I07：detailV2 信封的 contextToken（与 ledger-detail/summary 同一取法）。 */
function contextTokenOf() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const auth = (app && app.globalData && app.globalData.auth) || {};
    return String(auth.contextToken || '');
  } catch (err) {
    return '';
  }
}

function newReqId(prefix) {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ((prefix || 'or') + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function stableActionId(page, slot, signature, prefix) {
  page._r8ActionIds = page._r8ActionIds || {};
  const previous = page._r8ActionIds[slot];
  if (!previous || previous.signature !== signature) {
    page._r8ActionIds[slot] = { signature: signature, id: newReqId(prefix) };
  }
  return page._r8ActionIds[slot].id;
}

function clearActionId(page, slot) {
  if (page._r8ActionIds) delete page._r8ActionIds[slot];
}

const S = CONFIG.REQUEST_STATUS;
const VIEW = CONFIG.CONFIRM_VIEW;
const VIEW_ROUTE = '/pages/staff/requests/requests';
const VIEW_FIELDS = [
  'circleKey', 'statusFilter', 'timeFilter', 'customFrom', 'customTo',
  'order', 'alertOnly', 'keyword', 'filterActive',
];

/**
 * 下一站：点一下按钮该推到哪个状态。
 * 与云函数的 TRANSITIONS 是同一张表的两半 —— 这里只决定"按钮显示什么"，
 * 真正的合法性判断在云函数，前端这份写错也越不了权。
 */
const NEXT = {};
NEXT[S.PENDING] = { value: S.ACCEPTED, label: '接单' };
// 已接的单不再"点一下就完成"：完成要**在本页填**加油量 / 收款 / 欠款 / 备注
// （需求方 2026-09-28 定：钱和备注从**订单页**提，不跳去别的页面）。
// 所以这里不给 next，只给 canComplete 展开一张页内表单。

/**
 * 第二排的 5 个圈（**第 16 轮 B16-5 重排**）：
 *   全部（默认）/ 待确认 / **进行中（只算 accepted）** / **待接** / **筛选**（其余状态 + 全部筛选都在这个弹层里）。
 * 前四格的 value 直接就是 `oilRequest.list` 的 status 参数；"筛选"是弹层开关，不是查询值。
 * ⚠️ 「已确认」**不再占圈**（第 16 轮需求方口径），改从「筛选」弹层进 —— 它待在 `MORE_FILTERS` 里。
 * ⚠️ 「待接」用的是 `status='pending'`（服务端本来就支持的原始状态），不是派生视图。
 */
const CIRCLE_ALL = 'all';

/**
 * JADE-02-A03-R2：T2 实图的筛选条按角色分两套 ——
 *   · staff（05）      = 全部 / 待接 / 已接（只留可操作状态）；
 *   · finance·admin（08/10）= 全部 / 待接 / 已接 / 待确认 / 已确认（全状态）。
 * 值直接就是 `oilRequest.list` 的 status / confirmView 参数（派生视图由云函数算）。
 */
const CIRCLES_STAFF = [
  { key: CIRCLE_ALL, value: '', label: '全部' },
  { key: 'pending', value: S.PENDING, label: statusText(S.PENDING) },
  { key: 'accepted', value: S.ACCEPTED, label: statusText(S.ACCEPTED) },
];
const CIRCLES_MANAGE = [
  { key: CIRCLE_ALL, value: '', label: '全部' },
  { key: 'pending', value: S.PENDING, label: statusText(S.PENDING) },
  { key: 'accepted', value: S.ACCEPTED, label: statusText(S.ACCEPTED) },
  { key: 'pendingConfirm', value: VIEW.PENDING_CONFIRM, label: orderStatusText(S.DONE, false) },
  { key: 'confirmed', value: VIEW.CONFIRMED, label: orderStatusText(S.DONE, true) },
];

/** 兼容旧用例/旧页面引用的圆排常量（默认 = staff 三格；运行时按角色换 `data.circles`）。 */
const CIRCLES = CIRCLES_STAFF;
const MORE_FILTERS = [
  { value: VIEW.CONFIRMED, label: orderStatusText(S.DONE, true) },
  { value: S.CANCELLED, label: statusText(S.CANCELLED) },
  { value: S.TERMINATED, label: statusText(S.TERMINATED) },
];

/** JADE-02-A03-R2：T2 统计卡的颜色/底色档（ART-02 令牌，写在页面里只做映射，色值全取 THEME.jade）。 */
const JADE = CONFIG.THEME.jade;
const JADE_SEARCH_ICON = '/images/jade/default/search.png';
const JADE_CHEVRON_ICON = '/images/jade/default/chevron-right.png';

/** 状态档 → T2 行的浅底 / 4px 左条 / 状态文字色（欠款>0 时左条换红，底色不动）。 */
function jadeToneOf(stateKey, alertDebt) {
  let bg = a04Theme.cssColor(JADE.pendingBg);
  let bar = a04Theme.cssColor(JADE.pending);
  if (stateKey === 'accepted') { bg = a04Theme.cssColor(JADE.infoBg); bar = a04Theme.cssColor(JADE.info); }
  else if (stateKey === 'confirmed') { bg = a04Theme.cssColor(JADE.celadon); bar = a04Theme.cssColor(JADE.action); }
  else if (stateKey === 'cancelled' || stateKey === 'terminated') { bg = a04Theme.cssColor(JADE.closedBg); bar = a04Theme.cssColor(JADE.closed); }
  return {
    bg: bg,
    bar: alertDebt ? a04Theme.cssColor(JADE.debt) : bar,
    ink: (stateKey === 'accepted') ? a04Theme.cssColor(JADE.info)
      : (stateKey === 'confirmed') ? a04Theme.cssColor(JADE.action)
        : (stateKey === 'cancelled' || stateKey === 'terminated') ? a04Theme.cssColor(JADE.closed) : a04Theme.cssColor(JADE.pending),
  };
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

/** T2 行的时间：进行中显示期望时间；已完成显示「M月D日 HH:mm」。 */
function shortDateTime(value) {
  const date = value instanceof Date ? value : new Date(Number(value));
  if (isNaN(date.getTime())) return '';
  return (date.getMonth() + 1) + '月' + date.getDate() + '日 ' +
    pad2(date.getHours()) + ':' + pad2(date.getMinutes());
}

/**
 * R6-D2：三统计卡 = **服务端全量**（B2 `oilRequest {action:'stats'}` 四键）。
 *   键/标签沿用旧映射：staff = 待接/已接/预约；finance·admin = 待接/已接/待确认（T2 08/10）。
 *   数字只认服务端四键；**缺失/非数值的那一格保持上一次的值**（首次没有历史值 → `—`，不填 0）。
 *   本地按列表计数（旧 `statsOf`）退役 —— 筛选期数字不再随列表变化（R3 §6.3-3）。
 */
function statCardsOf(statsRaw, role, previous) {
  const prev = Array.isArray(previous) ? previous : [];
  const valueOf = function (key) {
    if (statsRaw && typeof statsRaw === 'object') {
      const raw = statsRaw[key];
      if (raw !== null && raw !== undefined && raw !== '' && isFinite(Number(raw))) return Number(raw);
    }
    const hit = prev.filter(function (card) { return card && card.key === key; })[0];
    return hit && hit.value !== undefined ? hit.value : '—';
  };
  const cards = [
    { key: 'pending', label: statusText(S.PENDING) },
    { key: 'accepted', label: statusText(S.ACCEPTED) },
  ];
  if (role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE) {
    cards.push({ key: 'pendingConfirm', label: orderStatusText(S.DONE, false) });
  } else {
    cards.push({ key: 'booked', label: '预约' });
  }
  const layout = statistics.kpiLayout(cards.map(function (item) {
    return String(valueOf(item.key)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }));
  return cards.map(function (card) {
    const value = valueOf(card.key);
    const valueText = typeof value === 'number' ? String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : value;
    return { key: card.key, label: card.label, value: value, valueText: valueText,
      kpiSingle: layout.single, minStyle: layout.styles[cards.indexOf(card)] };
  });
}

/**
 * R6-D1：staff「预约」视图（B2 起 `oilRequest.list` 认 `status:'booked'`）。
 * 用本文件本地常量即可 —— **不写进 `config.STATUS_VIEW`**（K-16 的等值比较不动）。
 */
const BOOKED_VIEW = 'booked';

/**
 * 空态文案（第 17 轮 B17-8）：**跟着圈走**，不再一律"没有匹配的订单"。
 *   · 有任何筛选生效（时间 / 关键词 / 欠款·未完成 / 弹层里的状态）→ 「没有匹配的订单」；
 *   · 否则按当前圈：待接 / 进行中 / 待确认 各有各的说法；纯「全部」→「还没有订单」。
 */
function emptyTextOf(circleKey, filterActive) {
  if (filterActive) return '没有匹配的订单';
  if (circleKey === 'pending') return '没有待接订单';
  if (circleKey === 'accepted') return '没有已接订单';
  if (circleKey === 'pendingConfirm') return '没有待确认订单';
  if (circleKey === 'confirmed') return '没有已确认订单';
  if (circleKey === 'booked') return '没有预约订单'; // R6-D1：预约卡接线后的空态（与其它卡同句式）
  return '还没有订单';
}

/** 时间档：把"今天/近7天/本月/自定义"换算成 from/to（毫秒），筛选在服务端做 */
const TIME_FILTERS = [
  { value: 'all', label: '全部时间' },
  { value: 'today', label: '今天' },
  { value: '7d', label: '近 7 天' },
  { value: 'month', label: '本月' },
  { value: 'custom', label: '自定义' },
];

/** 日期字符串 'YYYY-MM-DD' → 当天 0 点 / 当天 23:59:59.999 的毫秒时间戳 */
function dayStart(text) {
  const parts = String(text || '').split('-');
  if (parts.length !== 3) return 0;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
}
function dayEnd(text) {
  const start = dayStart(text);
  return start ? start + 24 * 60 * 60 * 1000 - 1 : 0;
}

/** 时间档 → { from, to } */
function timeRange(key, customFrom, customTo) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const DAY = 24 * 60 * 60 * 1000;
  if (key === 'today') return { from: today, to: today + DAY - 1 };
  if (key === '7d') return { from: today - 6 * DAY, to: today + DAY - 1 };
  if (key === 'month') return { from: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), to: today + DAY - 1 };
  if (key === 'custom') return { from: dayStart(customFrom), to: dayEnd(customTo) };
  return { from: 0, to: 0 };
}

function timeLabelOf(value) {
  const hit = TIME_FILTERS.filter(function (t) { return t.value === value; })[0];
  return (hit && hit.label) || '全部时间';
}

/** 这一条订单算不算"未完成"（第 6 轮口径；判红现在由云函数做，这里只用于文案） */
function isUnfinished(item) {
  if (item.status === S.PENDING || item.status === S.ACCEPTED) return true;
  return item.status === S.DONE && item.confirmed === false;
}

/** 金额镜像 → 显示串：缺字段 = `—`（**不许当 0**，第 7 轮需求方口径） */
/** JADE-02-A03-R2b（D2）：订单页欠款金额 = 千分位、模板统一补 ¥。 */
function groupMoney(value) {
  const num = Number(value);
  if (!isFinite(num)) return '0';
  const neg = num < 0;
  const parts = Math.abs(num).toFixed(2).replace(/\.?0+$/, '').split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + parts.join('.');
}

function moneyText(value) {
  if (value === null || value === undefined || value === '') return '—';
  return groupMoney(Number(value));
}

/** R-JV2-A04-01：申报数量视图（yuan→¥金额千分位定点；litre/旧行→升数；null≠0）。 */
function volumeTextOf(item) {
  if (item.requestUnit === 'yuan') {
    const n = Number(item.requestedAmountCents);
    return item.requestedAmountCents === null || item.requestedAmountCents === undefined || !Number.isFinite(n)
      ? '—' : '¥' + groupMoney(n / 100);
  }
  const litres = item.requestedLitres !== null && item.requestedLitres !== undefined
    ? Number(item.requestedLitres) : Number(item.amount);
  return Number.isFinite(litres) ? formatNumber(litres) : '—';
}

/** A04：独立券标识（不覆盖订单状态；终态不猜券去向——快照只随确认事务更新）。 */
function couponTagOf(item) {
  const cs = item.couponState;
  if (cs !== 'reserved' && cs !== 'redeemed') return '';
  if (item.status === S.PENDING || item.status === S.ACCEPTED) return cs === 'reserved' ? '券已预留' : '';
  if (item.status === S.DONE) return cs === 'redeemed' ? '券已核销' : '券待核销';
  return '';
}

function decorate(item) {
  const next = NEXT[item.status] || null;
  // 第 6 轮口径：内部视图里"已完成"按确认状态显示成 待确认 / 已确认。
  const confirmed = item.confirmed !== false;
  // 第 12 轮（B12-1/B12-3）：红档 = **该客户实时欠款 > 0**（云函数用实时数据算好，
  // `alertDebt` 是新字段名，`alert` 是第 7~11 轮的老名 —— 两个都在就取新的，只有老的就用老的，兼容不发新版云函数的窗口）。
  const alertDebt = item.alertDebt === undefined ? !!item.alert : !!item.alertDebt;
  // 卡片底色档由云函数下发 `stateKey`（一档 = 一个状态）；旧云函数没这个字段时本地兜底推导
  // （只影响底色，不影响判红）
  const stateKey = item.stateKey || stateKeyOf(item.status, confirmed);
  const paid = item.paid_amount === null || item.paid_amount === undefined ? null : Number(item.paid_amount);
  const debt = item.debt_amount === null || item.debt_amount === undefined ? null : Number(item.debt_amount);
  const moneyKnown = paid !== null || debt !== null;
  const isDone = item.status === S.DONE;
  const tone = jadeToneOf(stateKey, alertDebt);
  // T2 行的摘要行：进行中显示备注/门店补充；已完成显示账目状态（欠款红字由 WXML 单独渲染）。
  const lineText = isDone
    ? (confirmed ? '账目已确认' : '已完成，待核对')
    : (item.remark || '');
  const timeLine = (item.status === S.PENDING || item.status === S.ACCEPTED)
    ? (item.expect_at || '未填写期望时间')
    : shortDateTime(item.updated_at || item.created_at);

  return Object.assign({}, item, {
    statusText: orderStatusText(item.status, confirmed),
    // A02-I06：终态（已取消/已终止）行在组件层静默长按（不发震动/longpress、松开不跳详情）。
    terminal: item.status === S.CANCELLED || item.status === S.TERMINATED,
    statusStyle: orderCardStyle(stateKey, item.status, alertDebt),
    stateKey: stateKey,
    alertDebt: alertDebt,
    alert: alertDebt, // 老字段名继续带（页面与旧用例读它）
    // 第 12 轮 B12-2：「未完成」是独立字段（云函数下发）；判红不用它，只有筛选/文案用它
    unfinished: item.unfinished === undefined ? isUnfinished(item) : !!item.unfinished,
    timeText: formatDateTime(item.created_at),
    // 第 13 轮：用量与金额必须分开；amount 是油量，paid/debt 才组成应收。
    volumeText: volumeTextOf(item),
    unitText: item.requestUnit === 'yuan' ? '' : '升',
    couponTag: couponTagOf(item),
    // 第 11 轮：金额改三段 —— 应收（= 收款 + 欠款，欠的那部分用小字 "+X" 标注）/ 已收 / 还欠（含历史）
    amountText: moneyKnown ? formatNumber((paid || 0) + (debt || 0)) : '—', // = 应收
    dueText: moneyKnown ? formatNumber((paid || 0) + (debt || 0)) : '—',
    duePlusText: debt !== null && debt > 0 ? '+' + formatNumber(debt) : '',
    paidText: moneyText(paid),
    debtText: moneyText(debt),
    owedText: formatNumber(Number(item.owner_debt) || 0), // 实时累计欠款（含历史）
    // 第 13 轮：完整地址优先；缺地址回退门店/联系人名称；两者都空才显示固定兜底。
    shopText: item.shop_address || item.contact_name || '未填门店',
    handlerText: item.handler_name || '未受理',
    statusClass: item.status === S.PENDING ? 'tag--warn' : item.status === S.CANCELLED ? 'tag--off' : '',
    // ===== JADE-02-A03-R2：T2 单层条目（浅底 + 4px 左条 + 状态色文字）=====
    rowStyle: 'background:' + tone.bg + ';',
    barStyle: 'background:' + tone.bar + ';',
    statusTextStyle: 'color:' + tone.ink + ';',
    lineText: lineText,
    timeLine: timeLine,
    showDebtLine: !confirmed && debt !== null && debt > 0,
    nextValue: next ? next.value : '',
    nextLabel: next ? next.label : '',
    // 终态不给"撤销"，也不给"推进"
    canCancel: !isFinalStatus(item.status),
    // 预约时间随时可改（业务员打完电话协商后要改），但终态的单不改
    canEditExpect: !isFinalStatus(item.status),
    // 已接的单：可以完成（在本页展开表单）
    canComplete: item.status === S.ACCEPTED,
    // 第 12 轮 B12-5：「终止（作废）」= 待接 / 已接 / **已完成**都能终止；已取消、已终止不再给
    // （是否老板由页面的 isAdmin 再筛一层 —— 隐藏 ≠ 权限，真拦截在云函数）
    canTerminate: item.status === S.PENDING || item.status === S.ACCEPTED || item.status === S.DONE,
  });
}

/**
 * JADE-02-A03-R2b（D4）：session.agentName() 只对 user 角色放行（utils/session-state.js 在白名单外），
 * 管理端订单/账面从同一条登录链的 app.globalData.attribution.tenantName 取代理显示名；
 * 身份/租户有效性仍由 session 负责，页面只做展示回退。
 */
function agentNameOf() {
  const fromSession = session.agentName();
  if (fromSession) return fromSession;
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const attr = app && app.globalData && app.globalData.attribution;
    return session.usableAgentName(attr && attr.tenantName, attr && attr.publicAgentCode);
  } catch (err) {
    return '';
  }
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  data: {
    // ===== T2 页头 =====
    navTitle: '订单',
    agentName: '',
    workAreaText: '',
    roleLine: '',

    // ===== T2 筛选条（角色化：staff 三格 / finance·admin 五格）=====
    circles: CIRCLES_STAFF,
    moreFilters: MORE_FILTERS,
    timeFilters: TIME_FILTERS,
    circleKey: CIRCLE_ALL,
    // 展开的面板：'' | 'more' | 'time' | 'search'（一次只开一个）
    panel: '',
    timeLabel: '全部时间',
    // 第 8 轮 B8-7：任一筛选（时间/排序/关键词/欠款·未完成/其余状态）非默认 → 「筛选」圈高亮
    filterActive: false,
    // 第 17 轮 B17-8：空列表时的文案，跟着圈 / 筛选走（见 emptyTextOf）
    emptyText: '还没有订单',

    // ===== 查询条件（全部走服务端参数）=====
    statusFilter: '',
    timeFilter: 'all',
    customFrom: '',
    customTo: '',
    order: 'desc',
    alertOnly: false,
    keyword: '',
    // 选中 / 未选中（色值来自 THEME.jade；T2 = 深绿实底 / 白底描边）
    // JADE-02-A03-R3：统计卡选中态 —— 默认白底深字 / 选中 action 绿底白字
    // （底色与描边由 THEME.jade.action 拼；选中后的文字反色在 styles/jade.wxss）
    statOn: 'background:' + JADE.action + ';border-color:' + JADE.action + ';',
    statOff: 'background:' + JADE.surface + ';border-color:' + JADE.surface + ';',
    searchIcon: JADE_SEARCH_ICON,
    chevronIcon: JADE_CHEVRON_ICON,

    // ===== 列表 =====
    loading: true,
    list: [],
    // JADE-02-A03-R2a（D2）：glass-easel 下页数据数组 `.length` 点条件不可靠；加载/空态用派生布尔。
    showListLoading: true,
    showListEmpty: false,
    operatingId: '',
    hasMore: false,
    // T2 顶部三统计卡：只在不筛选且整页取完（hasMore=false）时显示真实数字，
    // 否则显示「…」——不许把部分/筛选后的计数当全量（X 回执 §7.2）。
    // R6-D2：服务端全量数字未取到前显示 `—`（不假 0）；取到后由 loadStats 写入
    stats: statCardsOf(null, 'staff'),
    // R3 第 10 项：列表失败 / 无权限两态（加载 / 空态继续用 showListLoading / showListEmpty 派生布尔）
    listFailed: false,
    listForbidden: false,
    emptyMessage: '有新的补油申报时，会显示在这里。',

    saving: false,

    // 底部固定条（B-11）：工作人员看「订单 + 记录」，财务/老板看「账面 + 订单(+用户)」
    navRole: 'staff',
    navActive: 'order',
    // 订单侧「终止（作废）」：第 6 轮叫「管理调整」、第 12 轮 B12-4 改名；
    // **第 21 轮 B21-2** 终止角色放宽到 admin + finance，页面入口 = 订单行**长按** ——
    // `canTerminate` 只决定长按响不响应（前端隐藏 ≠ 权限，真拦截在云函数 updateStatus 里）。
    isAdmin: false,
    canManageRecords: false,
    canTerminate: false,
    // 手动记一笔（第 6 轮 §5.4；第 7 轮入口从 FAB 挪到面板、第 8 轮面板改名「筛选」—— 能力不丢）
    manualOpen: false,
    manualUser: null,
    manualKeyword: '',
    manualResults: [],
    manualForm: { amount: '', paid: '', debt: '', remark: '' },
    manualPay: '',
  },

  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Math.max(0, Number(saved.scrollTop) || 0);
    this.applyRole();
    this.setData(session.pick({ data: saved }, VIEW_FIELDS));
    this.hydrateAndMaybeFetch();
  },

  onReady() {
    session.restorePageScroll(this.pageScrollTop);
  },

  /**
   * 第 7 轮：**从详情页返回要保留筛选与滚动位置**。
   * 页面实例还在（navigateTo 不销毁），所以 onShow 不再无条件重拉；
   * 只有详情页真的改过数据（它会把 app.globalData.ordersDirty 置 true）才刷新。
   */
  onShow() { const tokens = a04Theme.getTokens(a04Session.themeOf()); this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()), statOn: 'background:' + tokens.action + ';border-color:' + tokens.action + ';', statOff: 'background:' + tokens.surface + ';border-color:' + tokens.surface + ';' });
    // A02-I08：返回来源解锁单次导航（成功进入详情后锁保持，回到本页再解锁）。
    this._detailNavigating = false;
    // A02-I05：核对入口同样单一在途锁，返回本页解锁。
    this._confirmNavigating = false;
    this.applyRole();

    let app = null;
    try {
      app = typeof getApp === 'function' ? getApp() : null;
    } catch (err) {
      app = null;
    }
    if (app && app.globalData && app.globalData.ordersDirty) {
      app.globalData.ordersDirty = false;
      cache.markDirty('orders');
      this.loadList();
    }
  },

  /**
   * 角色化页头 + 筛选条 + 统计卡（T2 05/08/10）。
   * onLoad 要在 hydrate 之前先跑一次，否则 finance/admin 会先按 staff 三格建统计。
   */
  applyRole() {
    const role = roleOf('staff');
    const roleLabel = role === CONFIG.ROLE.ADMIN ? '老板' : role === CONFIG.ROLE.FINANCE ? '财务' : '技术人员';
    const agent = agentNameOf();
    const isAdmin = role === CONFIG.ROLE.ADMIN;
    const manage = isAdmin || role === CONFIG.ROLE.FINANCE;
    this.setData({
      navRole: role || CONFIG.ROLE.STAFF,
      navActive: 'order',
      agentName: agent,
      workAreaText: roleLabel + '工作区',
      roleLine: agent ? agent + ' · ' + roleLabel : roleLabel,
      isAdmin: isAdmin,
      canManageRecords: isAdmin || role === CONFIG.ROLE.FINANCE,
      canTerminate: isAdmin || role === CONFIG.ROLE.FINANCE,
      circles: manage ? CIRCLES_MANAGE : CIRCLES_STAFF,
      stats: statCardsOf(this.statsRaw || null, role, this.data.stats),
    });
  },

  /** 缓存先渲染；筛选签名不一致时不拿旧筛选的数据冒充当前结果。 */
  hydrateAndMaybeFetch() {
    const queryKey = this.queryKey();
    const entry = cache.read('orders');
    if (entry && entry.data && entry.data.queryKey === queryKey) {
      const cachedList = entry.data.list || [];
      this.setData(Object.assign({
        loading: false,
        list: cachedList,
        hasMore: !!entry.data.hasMore,
        // R6-D2（X 钉）：缓存里的 stats 必须带版本位 statsV===2 才回显数字，
        // 否则先显示 `—` 等服务端返回（避免旧本地计数口径的缓存数字短暂回显）。
        stats: statCardsOf(this.statsRaw || null, this.data.navRole,
          entry.data.statsV === 2 ? entry.data.stats : null),
        emptyText: emptyTextOf(this.data.circleKey, this.data.filterActive),
      }, this.listFlags(false, cachedList)));
      session.restorePageScroll(this.pageScrollTop);
    }
    // R6-D2 时机①②：进入页面（含缓存回显后）后台重取一次全量 stats（静默、不 await）。
    this.loadStats();
    if (!entry || !entry.data || entry.data.queryKey !== queryKey || cache.shouldFetch('orders')) {
      this.loadList();
    }
  },

  /** D2：订单加载 / 空态派生布尔（页数据数组 `.length` 在 glass-easel 模板不可靠）。 */
  listFlags(loading, list) {
    const rows = Array.isArray(list) ? list : (this.data.list || []);
    const busy = loading === undefined ? !!this.data.loading : !!loading;
    return {
      showListLoading: busy && rows.length === 0,
      showListEmpty: !busy && rows.length === 0,
    };
  },

  queryKey() {
    return JSON.stringify({
      status: this.data.statusFilter,
      time: this.data.timeFilter,
      from: this.data.customFrom,
      to: this.data.customTo,
      order: this.data.order,
      alert: this.data.alertOnly,
      keyword: String(this.data.keyword || '').trim(),
    });
  },

  saveViewState() {
    session.write(VIEW_ROUTE, Object.assign(
      { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0) },
      session.pick(this, VIEW_FIELDS)
    ));
  },

  onPageScroll(e) {
    this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0);
  },

  onHide() {
    this.saveViewState();
  },

  onUnload() {
    this._unloaded = true;
    this._operationLock = false;
    this.saveViewState();
    this._detailNavigating = false;
    this._confirmNavigating = false;
  },

  async loadList() {
    this.setData(Object.assign(
      { loading: true, listFailed: false, listForbidden: false },
      this.listFlags(true, this.data.list)
    ));
    try {
      const params = { action: 'list', scope: 'all' };
      if (this.data.statusFilter) params.status = this.data.statusFilter;
      const range = timeRange(this.data.timeFilter, this.data.customFrom, this.data.customTo);
      if (range.from) params.from = range.from;
      if (range.to) params.to = range.to;
      if (this.data.order === 'asc') params.order = 'asc';
      if (this.data.alertOnly) params.alertOnly = '1';
      if (this.data.keyword.trim()) params.keyword = this.data.keyword.trim();
      const data = await call('oilRequest', params);
      const hasMore = !!data.hasMore;
      // R6-D2：clean = 无 status / 无时间 / 无欠款筛选 / 无关键词 —— 只有「全量列表重拉成功」才顺带重取 stats；
      // 筛选期（clean=false）数字保持上一次全量值（R3 §6.3-3），既不算本地计数也不重取。
      const clean = this.data.statusFilter === '' &&
        this.data.timeFilter === 'all' &&
        this.data.alertOnly !== true &&
        !String(this.data.keyword || '').trim();
      const list = (data.list || []).map(decorate).map(function (item) {
        return Object.assign({}, item, {
          canConfirm: item.status === S.DONE && item.confirmed === false,
        });
      });
      this.setData(Object.assign({
        loading: false,
        list: list,
        hasMore: hasMore,
        // 第 17 轮 B17-8：空态文案跟圈 / 筛选走（兜底再算一遍，别依赖上一次 patchFilters）
        emptyText: emptyTextOf(this.data.circleKey, this.data.filterActive),
        emptyMessage: (!this.data.filterActive && this.data.circleKey === CIRCLE_ALL)
          ? '有新的补油申报时，会显示在这里。' : '',
      }, this.listFlags(false, list)));
      cache.write('orders', {
        queryKey: this.queryKey(), list: list, hasMore: hasMore,
        stats: this.data.stats, statsV: 2,
      });
      cache.clearDirty('orders');
      // R6-D2 时机④：clean 全量重拉成功 → 后台重取全量 stats（静默、不 await；失败保持上次值）
      if (clean) this.loadStats();
      // R4-D4：点统计卡触发的重载不在这里恢复旧位置（由 scrollToOrdersPanel 接管）。
      if (!this.cardScrollPending) session.restorePageScroll(this.pageScrollTop);
    } catch (err) {
      // R3 第 10 项：失败 / 无权限态由页面状态块承担，不再弹系统 toast
      const code = (err && err.code) || '';
      const forbidden = code === CONFIG.CODE.FORBIDDEN || code === CONFIG.CODE.UNAUTHORIZED;
      this.setData(Object.assign({
        loading: false,
        listFailed: !forbidden,
        listForbidden: forbidden,
      }, this.listFlags(false, this.data.list)));
    }
  },

  /** 刷新（自定义导航栏右侧） */
  onRefresh() {
    this.loadList();
  },

  /**
   * R6-D2：三统计卡数字＝服务端全量（B2 `oilRequest {action:'stats'}` 四键：pending/accepted/booked/pendingConfirm）。
   *   · **只传 `action`** —— 不带 status / 时间 / 关键词 / 分页参数（全量与筛选无关）；
   *   · 失败静默：保持上一次数字（从未取到时仍为 `—`），不弹 toast、不打断列表；
   *   · `statsFetching` 闩锁：在飞不重发（同一次进入最多 2 次：进入时缓存回显后一次 + clean 全量重拉一次）。
   */
  async loadStats() {
    if (this.statsFetching) return;
    this.statsFetching = true;
    try {
      const raw = await call('oilRequest', { action: 'stats' });
      this.statsRaw = raw && typeof raw === 'object' ? raw : {};
      this.setData({ stats: statCardsOf(this.statsRaw, this.data.navRole, this.data.stats) });
    } catch (err) {
      /* R6-D2：失败保持上次值（无历史值时仍显示 `—`），不打扰用户 */
    } finally {
      this.statsFetching = false;
    }
  },

  /** 第 25 轮 B25-3：本页没有 scroll-view —— 下拉刷新走页面级兜底 */
  onPullDownRefresh() {
    // R6-D2 时机③：下拉刷新与列表并行重取全量 stats（静默；失败保持上次值）
    this.loadStats();
    const done = function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    };
    const result = this.loadList();
    if (result && typeof result.then === 'function') result.then(done, done);
    else done();
  },

  /**
   * R3 第 8 项：**单击**订单卡 → 详情（`tap-feedback` 的 activate；长按仍走 onOrderLongPress）。
   * 旧“双击进详情”退场；`dbltap` 只作为兼容别名发给未改造使用页，本页只吃 activate。
   * A02-I08：行空白 / “详情”文字 / 箭头三入口统一走 openOrderDetail（单一在途锁）。
   */
  onOrderTap(e) {
    const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
    return this.openOrderDetail(e && e.detail && e.detail.itemId || dataset.id);
  },

  /**
   * A02-I08 单次导航：行/文字/箭头共用单一在途锁。
   * 失败立即解锁可重试；成功进入后保持锁（连点 10 次只加 1 层），
   * 返回来源由 onShow 解锁；onUnload 清理。
   */
  openOrderDetail(id, mode) {
    const target = String(id || '');
    if (!target || this._unloaded || this._detailNavigating || this._operationLock || this.data.operatingId || this.data.jadeDialog && this.data.jadeDialog.visible) return;
    this._detailNavigating = true;
    wx.navigateTo({
      url: '/pages/staff/requests/detail?id=' + encodeURIComponent(target) + (mode ? '&mode=' + mode : ''),
      fail: () => { this._detailNavigating = false; },
    });
  },

  /** 返回（自定义导航栏左侧；从别的页跳进来时退回去，直接进来则回首页） */
  onBack() {
    wx.navigateBack({
      delta: 1,
      fail() {
        wx.redirectTo({ url: '/pages/index/index' });
      },
    });
  },

  /** R3 第 5/11 项：统计卡 key → 服务端 status 参数（与 `oilRequest.list` 现有取值一致） */
  statStatusValue(key) {
    if (key === 'pending') return S.PENDING;
    if (key === 'accepted') return S.ACCEPTED;
    if (key === 'pendingConfirm') return VIEW.PENDING_CONFIRM;
    if (key === 'booked') return BOOKED_VIEW; // R6-D1：staff「预约」卡 → 服务端 booked 视图（B2）
    return '';
  },

  /**
   * T2 三统计卡 = 唯一筛选入口（R3 第 5/11 项 ＋ R6-D1）：
   *   点“待接 / 已接 / 待确认 / 预约” → 服务端筛选 + 滚到列表全屏位；
   *   **再点同一张卡 = 取消筛选**，回“全部”且**不滚动**（保持列表位置）；
   *   （R6-D1：staff「预约」卡自 B2 起可点，走 `status:'booked'` 同一条链。）
   */
  async onPickCircle(e) {
    const key = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key) || CIRCLE_ALL;
    const value = this.statStatusValue(key);
    if (!value) return;
    if (this.data.circleKey === key && this.data.statusFilter === value) {
      this.patchFilters({ circleKey: CIRCLE_ALL, statusFilter: '', panel: '' });
      this.cardScrollPending = true; // 取消筛选不执行loadList的程序位置恢复。
      try { return await this.loadList(); } finally { this.cardScrollPending = false; }
    }
    this.patchFilters({ circleKey: key, statusFilter: value, panel: '' });
    // R4-D4：滚动必须在**筛选数据重渲染完成之后**再量目标位；且 loadList 末尾的位置恢复
    // 会给旧位置补一次 pageScrollTo —— 用 cardScrollPending 让它这一趟跳过，避免把滚动抢回去。
    this.cardScrollPending = true;
    await this.loadList();
    this.cardScrollPending = false;
    this.scrollToOrdersPanel();
  },

  /** 自定义导航高度（状态栏 + 44px 标题栏）：列表“全屏位”= 面板上沿对齐导航下沿 */
  navHeightPx() {
    let statusBar = 0;
    try {
      const info = typeof wx.getSystemInfoSync === 'function' ? wx.getSystemInfoSync() : null;
      statusBar = Math.max(0, Number(info && info.statusBarHeight) || 0);
    } catch (err) {
      statusBar = 0;
    }
    return statusBar + 44;
  },

  /** 滚到 `.jade-orders-list-panel` 全屏位（nav 下沿）；量不到就什么都不做（R4-D4：200ms 可见动画） */
  scrollToOrdersPanel() {
    const self = this;
    if (typeof wx.createSelectorQuery !== 'function') return;
    const query = wx.createSelectorQuery();
    query.select('.jade-orders-list-panel').boundingClientRect(function (rect) {
      if (!rect) return;
      const top = Math.max(0, (Number(rect.top) || 0) + (Number(self.pageScrollTop) || 0) - self.navHeightPx());
      // 先记住新位置：后续任何位置恢复都以它为准，1.2s 内不会回弹到旧位。
      self.pageScrollTop = top;
      if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ scrollTop: top, duration: 200 });
    }).exec();
  },

  /** R3 第 10 项：状态块动作 —— 空态“刷新”/ 失败态“重新加载”/ 无权限态“回到我的页面” */
  onListStateAction(e) {
    const state = (e && e.detail && e.detail.state) || '';
    if (state === 'forbidden') {
      wx.reLaunch({ url: landingUrl(this.data.navRole || CONFIG.ROLE.STAFF) });
      return;
    }
    this.loadList();
  },

  /** 「筛选」弹层里的状态档（待接 / 已取消 / 终止）—— 服务端过滤 */
  onPickStatus(e) {
    const value = e.currentTarget.dataset.value || '';
    if (value === this.data.statusFilter) {
      this.setData({ panel: '' });
      return;
    }
    const hit = (this.data.circles || []).filter(function (c) { return c.value === value; })[0];
    this.patchFilters({ statusFilter: value, circleKey: hit ? hit.key : CIRCLE_ALL, panel: '' });
    this.loadList();
  },

  onPickTime(e) {
    const value = e.currentTarget.dataset.value || 'all';
    this.patchFilters({ timeFilter: value, timeLabel: timeLabelOf(value) });
    if (value !== 'custom') {
      this.setData({ panel: '' });
      this.loadList();
    }
  },

  /** 自定义区间：两个日期 picker，改任一头都刷新 */
  onPickCustom(e) {
    const field = e.currentTarget.dataset.field;
    if (!field) return;
    this.patchFilters({ [field]: e.detail.value, timeFilter: 'custom', timeLabel: '自定义' });
    this.loadList();
  },

  /** 排序：时间倒序 ⇄ 时间正序 */
  onToggleOrder() {
    this.patchFilters({ order: this.data.order === 'asc' ? 'desc' : 'asc' });
    this.loadList();
  },

  /** 快捷筛选（在「筛选」弹层里）：欠款·未完成。判红口径与卡片一致（云函数实时算） */
  onToggleAlert() {
    this.patchFilters({ alertOnly: !this.data.alertOnly, panel: '' });
    this.loadList();
  },

  onKeywordInput(e) {
    this.patchFilters({ keyword: e.detail.value });
  },

  onSearchKeyword() {
    this.setData({ panel: '' });
    this.loadList();
  },

  /**
   * 第 8 轮 B8-7：把"筛选生效了吗"算出来 —— 时间 / 排序 / 关键词 / 欠款·未完成 / 其余状态
   * 任一非默认 → 「筛选」圈高亮。所有筛选改动都走这里，避免漏算。
   */
  patchFilters(patch) {
    const next = Object.assign(
      {
        statusFilter: this.data.statusFilter,
        timeFilter: this.data.timeFilter,
        order: this.data.order,
        keyword: this.data.keyword,
        alertOnly: this.data.alertOnly,
      },
      patch || {}
    );
    const active =
      next.timeFilter !== 'all' ||
      next.order === 'asc' ||
      String(next.keyword || '').trim() !== '' ||
      next.alertOnly === true;
    // 空态文案跟着"圈 + 是否筛选"走（B17-8）：圈可能在这一步同时被改（比如点「待接」）
    const circleKey = patch && patch.circleKey ? patch.circleKey : this.data.circleKey;
    this.setData(Object.assign({
      filterActive: active,
      emptyText: emptyTextOf(circleKey, active),
      emptyMessage: (!active && circleKey === CIRCLE_ALL) ? '有新的补油申报时，会显示在这里。' : '',
    }, patch || {}));
  },

  /** 一键重置（B8 弹层要求）：回到 全部状态 / 无时间 / 倒序 / 无关键词 / 无欠款筛选 */
  onResetFilters() {
    this.patchFilters({
      statusFilter: '',
      timeFilter: 'all',
      customFrom: '',
      customTo: '',
      order: 'desc',
      alertOnly: false,
      keyword: '',
      circleKey: CIRCLE_ALL,
    });
    this.pageScrollTop = 0;
    session.clear(VIEW_ROUTE);
    if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    this.loadList();
  },

  /** 「详情」= 独立大页；次要操作与自定义业务项统一放在详情里。 */
  onDetail(e) {
    const id = e.currentTarget.dataset.id;
    return this.openOrderDetail(id);
  },

  /** 推进到下一站（受理 / 完成） */
  async onAdvance(e) {
    const { id, status } = e.currentTarget.dataset;
    if (this._uncertainStatus && this._uncertainStatus.id === id) {
      await this.loadList();
      const row = this.data.list.find(r => r._id === id);
      if (row) { this._uncertainStatus = null; this.jadeToast('当前状态已核对，请核对列表后再确认操作', 'info'); }
      else this.jadeToast('上次操作结果尚未核对，请刷新后确认', 'error');
      return;
    }
    await this.updateStatus(id, status, '确认推进这条申报单吗？');
  },
  /**
   * JADE-02-A03-R2（T2 22）：点「完成」= 进**全页**完成并记账（detail?mode=complete），
   * 不再在本页开半屏抽屉。校验 / `oilRecord.add` / 权限全部沿用详情页那条链路。
   */
  onComplete(e) {
    const { id } = e.currentTarget.dataset;
    return this.openOrderDetail(id, 'complete');
  },

  /**
   * A04→A02：订单页「核对」→ P-confirm 页。
   * A02-I05/N36：按 orderId 直取 `oilRequest.detailV2` 拿 recordRef/recordVersion ——
   * 不再整拉 `userList.pendingRecords` 在前 50 条里找单；recordId 一定在，找不到就明确提示。
   * 角色 = manager（admin/finance），与 confirmRecordV2 服务端权限一致（前端隐藏 ≠ 权限）。
   */
  async onConfirmRecord(e) {
    const { id } = e.currentTarget.dataset;
    if (!id || this.data.operatingId || this._confirmNavigating) return;
    const role = roleOf('staff');
    if (role !== CONFIG.ROLE.ADMIN && role !== CONFIG.ROLE.FINANCE) return;
    this._confirmNavigating = true;
    try {
      const data = await call('oilRequest', {
        action: 'detailV2', schemaVersion: 2, contextToken: contextTokenOf(), orderId: String(id),
      });
      const ref = data && data.recordRef;
      if (!ref || !ref.id) {
        this._confirmNavigating = false;
        this.jadeToast('该订单还没有待确认账目，请下拉刷新', 'info');
        return;
      }
      const version = Number.isInteger(Number(data.recordVersion)) && Number(data.recordVersion) >= 1
        ? Number(data.recordVersion) : 1;
      const self = this;
      wx.navigateTo({
        url: '/pages/finance/confirm/confirm?recordId=' + encodeURIComponent(String(ref.id)) + '&version=' + version,
        fail: function () { self._confirmNavigating = false; },
      });
    } catch (err) {
      this._confirmNavigating = false;
      this.jadeToast((err && err.message) || '待确认记录读取失败，请重试', 'error');
    }
  },

  /** 取消（工作人员可以代客户取消，如电话通知） */
  async onCancel(e) {
    const id = e.currentTarget.dataset.id;
    await this.updateStatus(id, S.CANCELLED, '确认取消这条申报单吗？取消后不能恢复。');
  },

  /**
   * 「终止（作废）」（第 12 轮 B12-4 改名；第 6 轮那版叫「管理调整」，是个二选一弹层）：
   *   ① 改名 + **二次确认**，文案说清"作废、不入账"（需求方第 12 轮口径）；
   *   ② 原来弹层里的"改预约时间"没丢 —— 卡片上的「改时间」本来就是独立按钮（onEditExpect）；
   *   ③ 作废 = 这张单不再作数：**不写 oil_records、不加欠款**，**已完成（done）的也能作废**（B12-5/B12-6）；
   *   ④ 只有老板看得到这个入口；真正的拦截在云函数（别人手动发请求会被 FORBIDDEN 挡掉）。
   */
  async onTerminate(e) {
    const { id, name } = e.currentTarget.dataset;
    if (!id || this.data.operatingId) return;
    return this.updateStatus(
      id,
      S.TERMINATED,
      '',
      '管理端终止（作废）',
      { danger: true, dangerKind: 'terminate', subject: (name || '未填门店') + ' · 未知状态', successText: '已终止' }
    );
  },

  /**
   * 第 21 轮 B21-2：订单行**长按 → 终止（作废）**（需求方 2026-10-02："订单也加长按终止"）。
   *   · 角色 = **admin + finance**（`canTerminate`；staff / 普通用户长按不响应）——
   *     真正的拦截仍在云函数 `oilRequest.updateStatus`（前端隐藏 ≠ 权限）；
   *   · 二次确认**带上客户 + 当前状态**，确认键「终止」；取消 / 弹窗失败 → **零请求**；
   *   · 成功后重拉列表 + toast「已终止」；失败 toast 云函数原文；
   *   · 可终止状态维持第 12 轮 B12-5：pending / accepted / **done** 都能作废（cancelled / terminated 不行）。
   */
  async onOrderLongPress(e) {
    if (!this.data.canTerminate || this.data.operatingId) return;
    const { id, name, status } = e.currentTarget.dataset;
    if (!id) return;
    await this.updateStatus(
      id,
      S.TERMINATED,
      '',
      '管理端终止（作废）',
      {
        danger: true,
        dangerKind: 'terminate',
        subject: (name || '未填门店') + ' · ' + (status || '未知状态'),
        successText: '已终止',
      }
    );
  },

  // ===== 手动记一笔（第 6 轮 §5.4；第 7 轮入口挪到面板、第 8 轮叫「筛选」，方法名与流程没变）=====

  /** 「筛选」弹层 → 手动记一笔 */
  onOpenManual() {
    this.setData({
      panel: '',
      manualOpen: true,
      manualUser: null,
      manualKeyword: '',
      manualResults: [],
      manualForm: { amount: '', paid: '', debt: '', remark: '' },
      manualPay: '',
    });
  },

  onManualClose() {
    this.setData({ manualOpen: false });
  },

  onManualKeyword(e) {
    this.setData({ manualKeyword: e.detail.value });
  },

  /** 搜客户：名称 / 手机号都行（走 userList.list 的服务端搜索） */
  async onManualSearch() {
    const keyword = this.data.manualKeyword.trim();
    if (!keyword) {
      this.jadeToast('请输入客户名或手机号', 'info');
      return;
    }
    try {
      const data = await this.withJadeLoading('', function () {
        return call('userList', { action: 'list', keyword: keyword, pageSize: 10 });
      });
      const results = (data.list || []).map(function (u) {
        return { _id: u._id, nick_name: u.nick_name, phone_masked: u.phone_masked || '' };
      });
      this.setData({ manualResults: results });
      if (!results.length) this.jadeToast('没找到这个客户', 'info');
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    }
  },

  onPickCustomer(e) {
    const { id, name } = e.currentTarget.dataset;
    if (!id) return;
    this.setData({ manualUser: { _id: id, nick_name: name }, manualResults: [] });
  },

  onManualInput(e) {
    this.setData({ ['manualForm.' + e.currentTarget.dataset.field]: e.detail.value });
  },

  onManualPay(e) {
    const value = e.currentTarget.dataset.value || '';
    this.setData({ manualPay: this.data.manualPay === value ? '' : value });
  },

  /**
   * 保存手动记的一笔：走 oilRecord.add 的**代录路径**（userId 定位客户，前端不传 openid）。
   * 入账状态由云函数定：老板录的直接确认，工作人员/财务录的先落"待确认"。
   */
  async onSaveManual() {
    if (this.data.saving) return;
    const user = this.data.manualUser;
    if (!user) {
      this.jadeToast('先选客户', 'info');
      return;
    }
    const form = this.data.manualForm;
    const amount = Number(form.amount);
    if (!(amount > 0)) {
      this.jadeToast('请填写加油量', 'info');
      return;
    }
    const paid = form.paid === '' ? 0 : Number(form.paid);
    const debt = form.debt === '' ? 0 : Number(form.debt);
    if (!(paid >= 0) || !(debt >= 0)) {
      this.jadeToast('收款与欠款不能是负数', 'info');
      return;
    }
    if (paid > 0 && !this.data.manualPay) {
      this.jadeToast('请选择收款方式', 'info');
      return;
    }

    this.setData({ saving: true });
    try {
      const payload = {
        action: 'add',
        userId: user._id,
        amount: amount,
        paidAmount: paid,
        debtAmount: debt,
        payMethod: this.data.manualPay,
        remark: form.remark,
      };
      const res = await this.withJadeLoading('保存中', function () {
        return call('oilRecord', payload);
      });
      this.jadeToast(res && res.confirmed === false ? '已记账，待管理端确认' : '已记账并确认', 'success');
      this.setData({ manualOpen: false });
      this.loadList();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ saving: false });
    }
  },

  /**
   * 改预约时间。
   * 需求方口径：业务员没空时会打电话与商户协商 → **改时间是这个流程的必需品**
   * （docs/05 A3-4）。改时间**不动状态**。
   */
  async onEditExpect(e) {
    const { id, expect } = e.currentTarget.dataset;
    if (!id || this.data.operatingId) return;

    const res = await this.openDialog({
      mode: 'input',
      title: '修改预约时间',
      message: '改时间不动状态；留空不保存。',
      value: expect || '',
      placeholder: '例如 明天上午 / 周三下午',
      confirmText: '保存',
      maxlength: 50,
    });
    if (!res.confirm) return;

    const next = String(res.content || '').trim();
    if (!next) {
      this.jadeToast('预约时间不能为空', 'info');
      return;
    }
    if (next === (expect || '')) {
      // 没改就别发请求：省一次网络往返，也避免留下一条无意义的更新时间
      this.jadeToast('预约时间没有变化', 'info');
      return;
    }

    this.setData({ operatingId: id });
    try {
      await this.withJadeLoading('', function () {
        return call('oilRequest', { action: 'updateExpectAt', requestId: id, expectAt: next });
      });
      this.jadeToast('已更新', 'success');
      this.loadList();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ operatingId: '' });
    }
  },

  /**
   * 给订单加备注（第 6 轮 · 需求方 2026-09-29："所有的订单要有备注功能"）。
   * 追加式：不覆盖客户下单时的那条 remark；**任何状态都能加**（含已完成/已取消/已终止）。
   */
  async onAddRemark(e) {
    const { id, name } = e.currentTarget.dataset;
    if (!id || this.data.operatingId) return;

    const res = await this.openDialog({
      mode: 'input',
      title: '给订单加备注' + (name ? ' · ' + name : ''),
      message: '追加式：不覆盖客户下单时的那条备注。',
      value: '',
      placeholder: '例如：客户说下午三点后再送',
      confirmText: '保存',
      maxlength: CONFIG.request.remarkMax,
    });
    if (!res.confirm) return;

    const text = String(res.content || '').trim();
    if (!text) {
      this.jadeToast('备注不能为空', 'info');
      return;
    }

    this.setData({ operatingId: id });
    try {
      await this.withJadeLoading('', function () {
        return call('oilRequest', { action: 'updateRemark', requestId: id, remark: text });
      });
      this.jadeToast('已加备注', 'success');
      this.loadList();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ operatingId: '' });
    }
  },

  /**
   * 推状态。content = 二次确认文案；note = 写进 status_logs 的说明（可空，≤50 字，云函数会截）；
   * `options.confirmText` / `options.successText` = 覆盖默认的「确认」/「已更新」
   * （第 21 轮 B21-2 长按终止用「终止」/「已终止」）。
   */
  async updateStatus(id, status, content, note, options) {
    if (!id || !status || this.data.operatingId || this._operationLock || this._unloaded) return;
    const row = this.data.list.find(function (item) { return item && item._id === id; });
    if (!row) {
      this.jadeToast('订单已变化，请刷新后再操作', 'info');
      return;
    }
    this._operationLock = true;
    this.setData({ operatingId: id });
    const ticket = session.capture();
    const opts = options || {};
    const voidCompleted = status === S.TERMINATED && row.status === S.DONE;

    // R3 第 10 项：危险动作走目标稿 danger 预设（对象行 = 客户名 · 当前状态）；
    // 普通确认（接单 / 取消）走白卡确认层。取消 / 点遮罩 → 零请求。
    try {
    let confirmOptions;
    if (opts.danger) {
      confirmOptions = this.dangerPreset(opts.dangerKind || 'terminate', { subject: opts.subject });
      if (voidCompleted) {
        confirmOptions.title = '确认作废完成单并冲账？';
        confirmOptions.message = '会撤销本单消费、实收、欠款和券抵扣；未过期电子券退回；真实现金/微信退款不自动执行。';
        confirmOptions.confirmText = '确认冲账作废';
      }
    } else {
      confirmOptions = { title: '请确认', message: content, confirmText: opts.confirmText || '确认' };
    }
    const confirmRes = await this.openDialog(confirmOptions);
    if (!confirmRes.confirm || !session.alive(this, ticket)) return;

    this.setData({ operatingId: id });
      let requestKey;
      if (voidCompleted) {
        const detail = await call('oilRequest', {
          action: 'detailV2', schemaVersion: 2, contextToken: contextTokenOf(), orderId: String(id),
        });
        if (!detail || !detail.capabilities || detail.capabilities.canVoidCompleted !== true ||
            detail.status !== S.DONE) {
          throw Object.assign(new Error('完成单状态已变化，请刷新后重试'), { code: 'VERSION_CONFLICT' });
        }
        const expectedOrderVersion = Number(detail.version) || 1;
        const expectedRecordVersion = Number(detail.recordVersion);
        requestKey = stableActionId(
          this,
          'void:' + id,
          [id, 'voidCompletedV2', expectedOrderVersion, expectedRecordVersion].join('|'),
          'vd'
        );
        const payload = {
          action: 'voidCompletedV2',
          orderId: String(id),
          expectedOrderVersion: expectedOrderVersion,
          note: note || '管理端终止（作废）',
          clientRequestId: requestKey,
        };
        if (Number.isInteger(expectedRecordVersion) && expectedRecordVersion >= 1) {
          payload.expectedRecordVersion = expectedRecordVersion;
        }
        await this.withJadeLoading('', function () { return call('oilRecord', payload); });
        clearActionId(this, 'void:' + id);
      } else {
        const expectedVersion = Number(row.version) || 1;
        requestKey = stableActionId(
          this,
          'status:' + id,
          [id, status, expectedVersion].join('|'),
          'st'
        );
        const params = {
          action: 'updateStatus',
          requestId: id,
          status: status,
          expectedVersion: expectedVersion,
          clientRequestId: requestKey,
        };
        if (note) params.note = note;
        await this.withJadeLoading('', function () { return call('oilRequest', params); });
        clearActionId(this, 'status:' + id);
      }
      if (!session.alive(this, ticket)) return;
      this.jadeToast(opts.successText || '已更新', 'success');
      this.loadList();
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      if (['NETWORK_ERROR', 'RETRYABLE'].includes(err.code)) this._uncertainStatus = { id, status };
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this._operationLock = false;
      if (!this._unloaded) this.setData({ operatingId: '' });
    }
  },
})));
