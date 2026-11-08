/**
 * 申报单状态的展示映射。
 *
 * key 由 utils/config.js 的 REQUEST_STATUS 拼成 —— 页面里不写 'pending' 这类裸字符串，
 * 状态值一旦改名，只需要改 config.js 一处（见 docs/10 第 1.3 节代码纪律 1）。
 *
 * 为什么单独一个文件：客户页与工作人员页都要用同一套中文名，
 * 各写一份迟早会出现"同一个状态两个说法"。
 */

const CONFIG = require('./config');

const S = CONFIG.REQUEST_STATUS;
const K = CONFIG.STATE_KEY;

const TEXT = {};
TEXT[S.PENDING] = '待接';
TEXT[S.ACCEPTED] = '已接';
TEXT[S.DONE] = '已完成';
TEXT[S.CANCELLED] = '已取消';
TEXT[S.TERMINATED] = '终止';

/** 状态值 → 中文；不认识的返回原值，绝不返回 undefined（否则页面显示成空白） */
function statusText(status) {
  return TEXT[status] || status || '-';
}

/** 终态：已完成 / 已取消 / 终止。页面上不再给"推进"按钮 */
function isFinalStatus(status) {
  return status === S.DONE || status === S.CANCELLED || status === S.TERMINATED;
}

/**
 * 订单（管理端视角）的状态文案：**已完成**按入账确认拆成 待确认 / 已确认。
 * 客户侧不用这个 —— 客户只看"已完成"（内部确认流程与他无关）。
 */
function orderStatusText(status, confirmed) {
  if (status === S.DONE) return confirmed ? '已确认' : '待确认';
  return statusText(status);
}

/**
 * 订单行的样式（第 6 轮口径）：
 *   底色三档 —— 待确认 = 黄、已确认 = 白、其余（待接/已接/已取消/终止）= 透明；
 *   "要处理"（alert = **未完成 或 实时欠款 > 0**，第 11 轮定稿）→ 标红（文字），**红色优先**。
 * 返回**内联样式字符串**，WXML 直接 `style="{{item.statusStyle}}"`。
 * 色值全部来自 utils/config.js，**页面不写死**（等线 A 收编成类后这里可退役）。
 *
 * ⚠️ 第 12 轮起**订单列表不再用它**（改走 orderCardStyle 的 stateKey 口径，见下）；
 *    这里保留是为了不删没被点名的东西，别再往它上面加新口径。
 */
function orderRowStyle(status, confirmed, alert) {
  const theme = CONFIG.THEME;
  const background =
    status === S.DONE
      ? (confirmed ? theme.statusConfirmed : theme.statusPending)
      : theme.statusPlain;
  return 'background:' + background + ';' + (alert ? 'color:' + theme.statusAlert + ';' : '');
}

/**
 * 订单**卡**的样式（第 7 轮引入，第 12 轮换过一次口径，**第 13 轮按需求方定稿再换一次**）。
 *
 * 第 13 轮（需求方给色 + 三条批注）口径 —— **底色按状态一刀切，欠款只用一条红**：
 *   · 底色只看 `stateKey`：待接 = 浅蓝 · 进行中 = 蓝（比待接深一档） · 待确认 = 黄 · 已确认 = 绿 ·
 *     已取消 / 终止 = 灰（**没有白底那一档了**；五档**统一深色字**，不做白字）；
 *   · 边条**默认和底色同一支主色、深一档且看得见**（灰色的 4.32:1 到绿的 4.56:1）；**只有"和欠款有关"的用红条** ——
 *     `alertDebt`（该客户实时欠款 > 0，云函数算）→ 边条 `debtBar`，盖掉任何状态色；
 *   · 所以"待确认 + 有欠 = 黄底红边"、"已确认 + 有欠 = 绿底红边"、"进行中 + 有欠 = 深蓝底红边"…
 *     一句话：**欠款不动底色，只动那条边**。
 *
 * 返回**内联样式字符串**，WXML 直接 `style="{{item.statusStyle}}"`；
 * 色值全部来自 utils/config.js，**页面不写死**（等线 A 收编成类后这里可退役）。
 *
 * @param stateKey   云函数下发的底色档键（CONFIG.STATE_KEY 六值之一）；缺省时按 status/confirmed 兜底推导
 * @param status     REQUEST_STATUS 的值（只用于**兜底推导**，认不出时按"终止"那档渲染）
 * @param alertDebt  该客户**实时欠款 > 0**（云函数下发；缺省时传 false）
 */
function orderCardStyle(stateKey, status, alertDebt) {
  const theme = CONFIG.THEME;
  const key = stateKey || stateKeyOf(status, true);

  const palette = {};
  palette[K.PENDING] = [theme.statePendingBg, theme.statePendingText, theme.statePendingBar];
  palette[K.ACCEPTED] = [theme.stateAcceptedBg, theme.stateAcceptedText, theme.stateAcceptedBar];
  palette[K.PENDING_CONFIRM] = [theme.stateConfirmBg, theme.stateConfirmText, theme.stateConfirmBar];
  palette[K.CONFIRMED] = [theme.stateDoneBg, theme.stateDoneText, theme.stateDoneBar];
  palette[K.CANCELLED] = [theme.stateGrayBg, theme.stateGrayText, theme.stateGrayBar];
  palette[K.TERMINATED] = [theme.stateGrayBg, theme.stateGrayText, theme.stateGrayBar];
  // 认不出的档位不许拼出 undefined：退回"终止"那档（灰底深灰字）
  const pair = palette[key] || palette[K.TERMINATED];

  // 边条：**欠款 = 红条**（唯一的红，`debtBar`）；其余跟底色同一支主色（同色系深一档，看得见）
  const edge = alertDebt ? theme.debtBar : pair[2];

  // 文字色整卡下发：五档底都是彩色，灰字压在上面会糊 —— 字号/灰阶的收口在 A 那边
  return (
    'background:' + pair[0] + ';color:' + pair[1] +
    ';border-left:8rpx solid ' + edge + ';'
  );
}

/**
 * stateKey 的**本地兜底推导**：只有当云端还没升级（不下发 stateKey）时才用得上，
 * 保证旧云函数 + 新前端不会白屏。判红仍以云端的 `alertDebt` 为准，页面不自己拿镜像字段判。
 */
function stateKeyOf(status, confirmed) {
  if (status === S.DONE) return confirmed ? K.CONFIRMED : K.PENDING_CONFIRM;
  const byStatus = {};
  byStatus[S.PENDING] = K.PENDING;
  byStatus[S.ACCEPTED] = K.ACCEPTED;
  byStatus[S.CANCELLED] = K.CANCELLED;
  byStatus[S.TERMINATED] = K.TERMINATED;
  return byStatus[status] || K.TERMINATED;
}

/**
 * 底色档 → 左边条颜色（和底色同一支主色、深一档；欠款不走这里，由 alertDebt 统一换成 `debtBar`）。
 * 单独导出是给用例/线 A 核色用，`orderCardStyle` 里直接取调色板的第三个数。
 */
function edgeOf(key) {
  const theme = CONFIG.THEME;
  const byKey = {};
  byKey[K.PENDING] = theme.statePendingBar;
  byKey[K.ACCEPTED] = theme.stateAcceptedBar;
  byKey[K.PENDING_CONFIRM] = theme.stateConfirmBar;
  byKey[K.CONFIRMED] = theme.stateDoneBar;
  byKey[K.CANCELLED] = theme.stateGrayBar;
  byKey[K.TERMINATED] = theme.stateGrayBar;
  // 认不出的档位不返回 undefined（否则拼出 "border-left:8rpx solid undefined"）
  return byKey[key] || theme.stateGrayBar;
}

/**
 * 第 7 轮的"修改记录"（change_logs）→ 中文。
 * 云函数只回英文键（白名单：remark / items / paid_amount / debt_amount），
 * 翻译只留这一份，页面不写裸字符串。
 */
const ORDER_FIELD_TEXT = {};
ORDER_FIELD_TEXT.remark = '备注';
ORDER_FIELD_TEXT.items = '信息项';
ORDER_FIELD_TEXT.paid_amount = '收款';
ORDER_FIELD_TEXT.debt_amount = '欠款';
ORDER_FIELD_TEXT.amount = '用量'; // 第 10 轮：详情页填写区可改加油量（字段级 diff 也用它翻中文）

/** 修改记录的字段名 → 中文；认不出的返回原值，不返回 undefined */
function orderFieldText(field) {
  return ORDER_FIELD_TEXT[field] || field || '-';
}

module.exports = {
  REQUEST_STATUS_TEXT: TEXT,
  statusText: statusText,
  isFinalStatus: isFinalStatus,
  orderStatusText: orderStatusText,
  orderRowStyle: orderRowStyle,
  orderCardStyle: orderCardStyle,
  // 第 12 轮：页面/用例要拿"待确认黄底 + 有欠红边"这类断言时用它们，避免各写一份判据
  stateKeyOf: stateKeyOf,
  edgeOf: edgeOf,
  ORDER_FIELD_TEXT: ORDER_FIELD_TEXT,
  orderFieldText: orderFieldText,
};
