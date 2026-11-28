/**
 * customer-query —— B03 客户查询纯函数（搜索/过滤/排序/游标/拼音键）。
 *
 * 冻结口径（X receipt-B03-start-addendum 裁定3；与 API-03/DEV-06 对齐）：
 *   · buildPinyinKey(name, romanizer)：romanizer(name)（数组）→ join('') → toUpperCase()
 *     → replace(/[^A-Z0-9]/g,'') → slice(0,64)；空名/纯符号名结果 ''（不造假键）。
 *   · 默认 romanizer＝pinyin-pro@3.29.5 的 pinyin(input,{toneType:'none',type:'array'})（懒加载；
 *     本模块不 require 真库：离线由夹具注入，真实安装随部署授权）。
 *   · 排序：nameAsc →（namePinyinKey, customerId）；registeredAsc/registeredDesc →
 *     （registeredAt, customerId）——注册时间相同时以 customerId 稳定，禁止 locale 临时排序。
 *   · 游标：不透明 base64url(JSON)，绑定 {sort,filter,period,query,scopeKey}＋最后一项的排序元组；
 *     参数不符/形状不对 → 调用方返回 INVALID_PARAM。
 * 本模块纯函数：不依赖 wx-server-sdk、不访问数据库、不写日志。
 */

'use strict';

function toCodePoints(text) {
  return Array.from(String(text === undefined || text === null ? '' : text));
}

/** 懒加载真库（部署后存在）；离线测试一律注入 romanizer，不触发这里。 */
function defaultRomanizer(name) {
  let lib;
  try {
    lib = require('pinyin-pro');
  } catch (err) {
    throw new Error('PINYIN_LIB_UNAVAILABLE');
  }
  return lib.pinyin(String(name), { toneType: 'none', type: 'array' });
}

/** 冻结算法；romanizer 缺省时用 pinyin-pro（部署前提），可注入替换（离线）。 */
function buildPinyinKey(name, romanizer) {
  const raw = String(name === undefined || name === null ? '' : name);
  if (raw.trim() === '') return '';
  const fn = typeof romanizer === 'function' ? romanizer : defaultRomanizer;
  const parts = fn(raw);
  const joined = Array.isArray(parts) ? parts.join('') : String(parts || '');
  return joined.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 64);
}

function timeOf(value) {
  if (value === undefined || value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** 原注册时间：registered_at 优先，回落 created_at（迁入不改这两个字段）。 */
function registeredAtOf(row) {
  return timeOf(row && (row.registered_at !== undefined ? row.registered_at : row.created_at));
}

/** 客户行判定：未注销、role 缺省或 user（员工走 employeesV2，不混进客户列表）。 */
function isCustomerRow(row) {
  if (!row || row.deleted === true) return false;
  const role = row.role === undefined || row.role === null || row.role === '' ? 'user' : String(row.role);
  return role === 'user';
}

/** 归一化客户视图（排序/过滤/搜索只认这些字段；不读 openid）。 */
function buildView(row) {
  const internalCode = row.internalCode === undefined || row.internalCode === null || row.internalCode === '' ? null : String(row.internalCode);
  return {
    customerId: String(row._id),
    displayName: String(row.nick_name === undefined || row.nick_name === null ? '' : row.nick_name),
    namePinyinKey: String(row.namePinyinKey || ''),
    remark: internalCode,
    remarkPinyinKey: String(row.remarkPinyinKey || ''),
    registeredAt: registeredAtOf(row),
    internalCode: internalCode,
    assignedSalesId: row.assignedSalesId ? String(row.assignedSalesId) : null,
    phone: row.phone ? String(row.phone) : '',
    referenceOilPriceFenPerLitre: Number.isInteger(Number(row.referenceOilPriceFenPerLitre)) &&
      Number(row.referenceOilPriceFenPerLitre) >= 0 && Number(row.referenceOilPriceFenPerLitre) <= 1000000
      ? Number(row.referenceOilPriceFenPerLitre) : null,
    version: Number(row.customerVersion !== undefined ? row.customerVersion : (row.profile_version || 1)) || 1,
  };
}

/** 字面搜索：名称包含或拼音键包含（query 的 ASCII 部分大写后比对；不做正则/locale）。 */
function matchQuery(view, query) {
  const q = String(query === undefined || query === null ? '' : query).trim();
  if (!q) return true;
  if (view.displayName.indexOf(q) !== -1) return true;
  if (view.remark && view.remark.indexOf(q) !== -1) return true;
  const normKey = q.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return normKey !== '' && (view.namePinyinKey.indexOf(normKey) !== -1 ||
    String(view.remarkPinyinKey || '').indexOf(normKey) !== -1);
}

/** 期间边界（Asia/Shanghai 语义下的自然月/年左闭右开；period: 'YYYY-MM' 或 'YYYY'）。 */
function periodBounds(period) {
  const text = String(period === undefined || period === null ? '' : period).trim();
  let m = /^(\d{4})-(\d{2})$/.exec(text);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    if (month < 1 || month > 12) return null;
    return { start: Date.UTC(year, month - 1, 1), endExclusive: Date.UTC(year, month, 1) };
  }
  m = /^(\d{4})$/.exec(text);
  if (m) {
    const year = Number(m[1]);
    return { start: Date.UTC(year, 0, 1), endExclusive: Date.UTC(year + 1, 0, 1) };
  }
  return null;
}

function inPeriod(ts, bounds) {
  return ts >= bounds.start && ts < bounds.endExclusive;
}

/**
 * 过滤：
 *   all  → 全部客户；debt → 当前欠款 > 0；new → 原注册时间落在 period 内（period 必填）。
 * 返回 { ok, code?, keep }。
 */
function filterPass(view, filter, period, currentDebtCents) {
  const f = filter === undefined || filter === null || filter === '' ? 'all' : String(filter);
  if (['all', 'debt', 'new'].indexOf(f) === -1) return { ok: false, code: 'INVALID_PARAM' };
  if (f === 'all') return { ok: true, keep: true };
  if (f === 'debt') return { ok: true, keep: Number(currentDebtCents) > 0 };
  const bounds = periodBounds(period);
  if (!bounds) return { ok: false, code: 'INVALID_PARAM' };
  return { ok: true, keep: inPeriod(view.registeredAt, bounds) };
}

const SORTS = ['nameAsc', 'registeredAsc', 'registeredDesc'];

/** 排序键（用于比较与游标定位）。 */
function sortKeyOf(view, sort) {
  if (sort === 'nameAsc') return view.remarkPinyinKey || view.namePinyinKey;
  return String(view.registeredAt).padStart(15, '0');
}

function compareViews(a, b, sort) {
  const ka = sortKeyOf(a, sort);
  const kb = sortKeyOf(b, sort);
  if (ka !== kb) return (ka < kb ? -1 : 1) * (sort === 'registeredDesc' ? -1 : 1);
  return a.customerId < b.customerId ? -1 : (a.customerId > b.customerId ? 1 : 0);
}

function b64urlEncode(text) {
  return Buffer.from(String(text), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(text) {
  const padded = String(text).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

/** 游标编码：绑定请求参数＋最后一项排序元组。 */
function encodeCursor(binding, sort, view) {
  return b64urlEncode(JSON.stringify({
    v: 1,
    s: sort,
    f: binding.filter,
    p: binding.period || '',
    q: binding.query || '',
    k: binding.scopeKey,
    l: [sortKeyOf(view, sort), view.customerId],
  }));
}

/** 游标解码＋绑定校验；失败返回 { ok:false }。 */
function decodeCursor(cursor, binding, sort) {
  if (typeof cursor !== 'string' || cursor === '') return { ok: false };
  let parsed;
  try {
    parsed = JSON.parse(b64urlDecode(cursor));
  } catch (err) {
    return { ok: false };
  }
  if (!parsed || parsed.v !== 1 || parsed.s !== sort ||
      parsed.f !== binding.filter || (parsed.p || '') !== (binding.period || '') ||
      (parsed.q || '') !== (binding.query || '') || parsed.k !== binding.scopeKey ||
      !Array.isArray(parsed.l) || parsed.l.length !== 2) {
    return { ok: false };
  }
  return { ok: true, lastKey: String(parsed.l[0]), lastId: String(parsed.l[1]) };
}

/**
 * 稳定分页：views 已按 sort 排好；cursor 指向"上一页最后一项"。
 * 返回 { ok, code?, items, total, nextCursor }。
 */
function paginate(views, limit, cursor, binding, sort) {
  const size = Math.max(1, Math.min(100, Number(limit) || 20));
  let start = 0;
  if (cursor) {
    const decoded = decodeCursor(cursor, binding, sort);
    if (!decoded.ok) return { ok: false, code: 'INVALID_PARAM' };
    const lastKey = decoded.lastKey;
    const lastId = decoded.lastId;
    start = views.findIndex(function (view) {
      const key = sortKeyOf(view, sort);
      if (key !== lastKey) return sort === 'registeredDesc' ? key < lastKey : key > lastKey;
      return view.customerId > lastId;
    });
    if (start === -1) start = views.length;
  }
  const items = views.slice(start, start + size);
  const nextCursor = start + size < views.length
    ? encodeCursor(binding, sort, views[start + size - 1])
    : null;
  return { ok: true, items: items, total: views.length, nextCursor: nextCursor };
}

module.exports = {
  toCodePoints: toCodePoints,
  buildPinyinKey: buildPinyinKey,
  defaultRomanizer: defaultRomanizer,
  registeredAtOf: registeredAtOf,
  isCustomerRow: isCustomerRow,
  buildView: buildView,
  matchQuery: matchQuery,
  periodBounds: periodBounds,
  inPeriod: inPeriod,
  filterPass: filterPass,
  SORTS: SORTS,
  sortKeyOf: sortKeyOf,
  compareViews: compareViews,
  encodeCursor: encodeCursor,
  decodeCursor: decodeCursor,
  paginate: paginate,
};
