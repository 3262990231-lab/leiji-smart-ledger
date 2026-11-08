/**
 * batch —— B06 发券批次纯函数：selection token 校验＋客户范围重解析＋批次/任务形态。
 *
 * 冻结口径（receipt-B06-start D2/D3/D10＋addendum 1/4/5）：
 *   · selectionId 复用 B03 签名 token（域 'b03.selection|'），执行时**重解析**并与 token
 *     的 digest 比对（不一致 → SELECTION_STALE）；租户/过期/签名不符 → SELECTION_INVALID；
 *   · 客户范围规则与 B03 customer-query 逐条一致（未注销、role 缺省或 user、字面搜索、
 *     all/debt/new 过滤、nameAsc/registeredAsc/registeredDesc 排序、include/exclude、digest）；
 *   · jobStatus＝{state,succeeded,failed,pending,errors≤100,errorsTruncated}。
 * 本模块是 B03 解析语义的**忠实移植**（云函数独立打包，不能跨目录 require），由 runner 以
 * “B03 真实建 selection → coupon 重解析”端到端断言两者一致。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const DOMAIN = 'b03.selection|';
const SORT_VERSION = 1;

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64url(text) {
  const padded = String(text).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64');
}

function sign(text, secret) {
  return b64url(crypto.createHmac('sha256', Buffer.from(String(secret), 'utf8'))
    .update(DOMAIN + text, 'utf8').digest().slice(0, 16));
}

/** 校验并解出 B03 selection payload；签名/形状不符 → null。 */
function decodeSelection(token, secret) {
  if (typeof token !== 'string' || token.indexOf('sel_') !== 0) return null;
  const body = token.slice(4);
  const dot = body.lastIndexOf('.');
  if (dot <= 0) return null;
  let text;
  try {
    text = unb64url(body.slice(0, dot)).toString('utf8');
  } catch (err) {
    return null;
  }
  const expected = sign(text, secret);
  const actual = body.slice(dot + 1);
  if (expected.length !== actual.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) return null;
  let payload;
  try {
    payload = JSON.parse(text);
  } catch (err) {
    return null;
  }
  if (!payload || payload.v !== 1) return null;
  return payload;
}

/* ---------- 以下为 B03 customer-query 解析语义的忠实移植 ---------- */

function timeOf(value) {
  if (value === undefined || value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function isCustomerRow(row) {
  if (!row || row.deleted === true) return false;
  const role = row.role === undefined || row.role === null || row.role === '' ? 'user' : String(row.role);
  return role === 'user';
}

function buildView(row) {
  return {
    customerId: String(row._id),
    displayName: String(row.nick_name === undefined || row.nick_name === null ? '' : row.nick_name),
    namePinyinKey: String(row.namePinyinKey || ''),
    registeredAt: timeOf(row.registered_at !== undefined ? row.registered_at : row.created_at),
  };
}

function matchQuery(view, query) {
  const q = String(query === undefined || query === null ? '' : query).trim();
  if (!q) return true;
  if (view.displayName.indexOf(q) !== -1) return true;
  const normKey = q.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return normKey !== '' && view.namePinyinKey.indexOf(normKey) !== -1;
}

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

function filterPass(view, filter, period, currentDebtCents) {
  const f = filter === undefined || filter === null || filter === '' ? 'all' : String(filter);
  if (['all', 'debt', 'new'].indexOf(f) === -1) return { ok: false };
  if (f === 'all') return { ok: true, keep: true };
  if (f === 'debt') return { ok: true, keep: Number(currentDebtCents) > 0 };
  const bounds = periodBounds(period);
  if (!bounds) return { ok: false };
  return { ok: true, keep: view.registeredAt >= bounds.start && view.registeredAt < bounds.endExclusive };
}

const SORTS = ['nameAsc', 'registeredAsc', 'registeredDesc'];

function sortKeyOf(view, sort) {
  if (sort === 'nameAsc') return view.namePinyinKey;
  return String(view.registeredAt).padStart(15, '0');
}

function compareViews(a, b, sort) {
  const ka = sortKeyOf(a, sort);
  const kb = sortKeyOf(b, sort);
  if (ka !== kb) return (ka < kb ? -1 : 1) * (sort === 'registeredDesc' ? -1 : 1);
  return a.customerId < b.customerId ? -1 : (a.customerId > b.customerId ? 1 : 0);
}

function applyIncludeExclude(baseIds, include, exclude) {
  const inc = Array.isArray(include) ? include.map(String) : [];
  const exc = [];
  (Array.isArray(exclude) ? exclude : []).forEach(function (id) {
    if (exc.indexOf(String(id)) === -1) exc.push(String(id));
  });
  const out = [];
  function push(id) {
    if (exc.indexOf(id) !== -1) return;
    if (out.indexOf(id) === -1) out.push(id);
  }
  baseIds.forEach(push);
  inc.forEach(push);
  return out;
}

function digestIds(ids) {
  return sha256(ids.join('\n'));
}

/**
 * 重解析 selection payload → {ok, code?, ids, digest}。
 *   rows    —— 本租户 users 行（未过滤）；
 *   debtMap —— user_openid → 当前欠款（元）的 map（debt 筛选用）。
 */
function resolveSelection(payload, rows, debtMap) {
  const sort = String(payload.sort || 'nameAsc');
  if (SORTS.indexOf(sort) === -1) return { ok: false, code: 'SELECTION_INVALID' };
  const filter = String(payload.filter || 'all');
  if (['all', 'debt', 'new'].indexOf(filter) === -1) return { ok: false, code: 'SELECTION_INVALID' };
  const period = payload.period ? String(payload.period) : '';
  if (filter === 'new' && !periodBounds(period)) return { ok: false, code: 'SELECTION_INVALID' };
  const query = String(payload.query || '');
  const views = [];
  (rows || []).forEach(function (row) {
    if (!isCustomerRow(row)) return;
    const view = buildView(row);
    if (!matchQuery(view, query)) return;
    const debtCents = Math.max(0, Math.round(((Number(debtMap[row._openid]) || 0) - (Number(row.debt_settled_total) || 0)) * 100));
    const verdict = filterPass(view, filter, period, debtCents);
    if (!verdict.ok) return;
    if (verdict.keep) views.push(view);
  });
  views.sort(function (a, b) { return compareViews(a, b, sort); });
  const ids = applyIncludeExclude(views.map(function (view) { return view.customerId; }), payload.include, payload.exclude);
  return { ok: true, ids: ids, digest: digestIds(ids) };
}

/** 批次行构造。 */
function buildBatchRow(input) {
  return {
    batchId: String(input.batchId),
    tenantId: String(input.tenantId),
    faceValueCents: Number(input.faceValueCents),
    validFrom: String(input.validFromIso),
    validUntilExclusive: String(input.validUntilExclusiveIso),
    selectionId: input.selectionId ? String(input.selectionId) : null,
    count: Number(input.count) || 0,
    jobStatus: input.jobStatus,
    createdByAccountId: String(input.createdByAccountId || ''),
    createdByMemberId: String(input.createdByMemberId || ''),
    createdAt: String(input.nowIso),
    updatedAt: String(input.nowIso),
  };
}

module.exports = {
  DOMAIN: DOMAIN,
  SORT_VERSION: SORT_VERSION,
  sha256: sha256,
  decodeSelection: decodeSelection,
  timeOf: timeOf,
  isCustomerRow: isCustomerRow,
  buildView: buildView,
  matchQuery: matchQuery,
  periodBounds: periodBounds,
  filterPass: filterPass,
  SORTS: SORTS,
  sortKeyOf: sortKeyOf,
  compareViews: compareViews,
  applyIncludeExclude: applyIncludeExclude,
  digestIds: digestIds,
  resolveSelection: resolveSelection,
  buildBatchRow: buildBatchRow,
};
