/**
 * 格式化工具。
 * 时间字段统一在"显示时"格式化，存库一律存 Date（由云函数的 db.serverDate() 生成）。
 */

/** 补零：9 → '09' */
function pad(num) {
  return num < 10 ? '0' + num : String(num);
}

/**
 * 日期 → 'YYYY-MM-DD HH:mm'
 * 注意：云数据库返回的时间是 Date 对象；如果出现字符串，说明该字段不是时间类型，需要检查写入逻辑。
 */
function formatDateTime(value) {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '-';

  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    ' ' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  );
}

/** 天前/小时前：列表里比完整时间更好读 */
function fromNow(value) {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '-';

  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return diffMinutes + ' 分钟前';
  if (diffMinutes < 60 * 24) return Math.floor(diffMinutes / 60) + ' 小时前';
  return Math.floor(diffMinutes / 1440) + ' 天前';
}

/** 数字保留一位小数，用于升数显示 */
function formatNumber(value) {
  const num = Number(value);
  if (isNaN(num)) return '0';
  return num % 1 === 0 ? String(num) : num.toFixed(1);
}

/**
 * 账面专用的**短金额**（第 16 轮需求方口径：日卡头顶两个金额要单行放得下）：
 *   · **不到 1 万** → 整数元、不带小数：980 → `¥980`、9999 → `¥9999`；
 *   · **1 万及以上** → `x.x 万`：12345 → `¥1.2万`、123456 → `¥12.3万`；
 *   · 整万不带多余的 `.0`：10000 → `¥1万`（写 `1.0万` 读起来更累，适老优先）。
 * ⚠️ 只用于**账面展示**（日卡头顶 / 明细行）；订单页的金额仍走 formatNumber（那里要精确到分角）。
 * 负数只是兜底（账面金额本身不该为负）：符号在 ¥ 前面。
 */
function shortMoney(value) {
  const num = Number(value);
  if (!isFinite(num)) return '¥0';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs < 10000) return sign + '¥' + String(Math.round(abs));
  return sign + '¥' + (abs / 10000).toFixed(1).replace(/\.0$/, '') + '万';
}

module.exports = { formatDateTime, fromNow, formatNumber, shortMoney };
