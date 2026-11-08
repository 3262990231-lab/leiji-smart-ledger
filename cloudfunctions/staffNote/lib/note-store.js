/**
 * note-store —— B04 私有备忘纯函数（校验/派生/字面搜索/keyset 游标/排序/行构造）。
 *
 * 冻结口径（receipt-B04-start-addendum 裁定 2/4；API-07/DEV-07）：
 *  · 排序：isPinned desc → updatedAt desc → noteId asc；游标 keyset（禁 offset），
 *    绑定 {ownerAccountId, tenantId, queryNormalized, sortVersion:1}，不匹配 → INVALID_PARAM。
 *  · 空 title：取正文首个 \n 之前的第一行**原文**，Array.from 截 50 码点（不回退第二行、不 trim）；
 *  · excerpt：正文前 100 码点原文（含换行、不追加省略号）；
 *  · 正文：按码点 1—5000；空白判定去首尾空白，保存保留原排版。
 * 本模块纯函数：不依赖 wx-server-sdk、不访问数据库、不写日志。
 */

'use strict';

const crypto = require('crypto');

const TITLE_MAX = 50;
const BODY_MAX = 5000;
const EXCERPT_MAX = 100;
const LIST_PAGE_DEFAULT = 20;
const LIST_PAGE_MAX = 100;
const SORT_VERSION = 1;

function codePoints(text) {
  return Array.from(String(text === undefined || text === null ? '' : text));
}

/** 空标题派生：首个 \n 前第一行原文截 50 码点（首行全空白则 title 为空白串，属既定口径）。 */
function deriveTitle(body) {
  const firstLine = String(body === undefined || body === null ? '' : body).split('\n')[0];
  return codePoints(firstLine).slice(0, TITLE_MAX).join('');
}

/** excerpt：正文前 100 码点原文（含换行；不追加省略号）。 */
function excerptOf(body) {
  return codePoints(body).slice(0, EXCERPT_MAX).join('');
}

/** 游标绑定用的归一查询：trim 后原文（不做大小写折叠；字面匹配）。 */
function normalizeQuery(query) {
  return String(query === undefined || query === null ? '' : query).trim();
}

/** 字面搜索：标题或正文包含查询串；空查询命中全部；不做正则、不执行特殊字符。 */
function literalMatch(note, queryNormalized) {
  if (!queryNormalized) return true;
  const title = String(note.title === undefined || note.title === null ? '' : note.title);
  const body = String(note.body === undefined || note.body === null ? '' : note.body);
  return title.indexOf(queryNormalized) !== -1 || body.indexOf(queryNormalized) !== -1;
}

function timeOf(value) {
  if (value === undefined || value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function isPinnedOf(note) {
  return !!(note && note.isPinned === true);
}

/** 冻结排序：isPinned desc → updatedAt desc → noteId asc（返回 <0 表示 a 排在前）。 */
function compareNotes(a, b) {
  const pa = isPinnedOf(a) ? 1 : 0;
  const pb = isPinnedOf(b) ? 1 : 0;
  if (pa !== pb) return pb - pa;
  const ta = timeOf(a.updatedAt);
  const tb = timeOf(b.updatedAt);
  if (ta !== tb) return tb - ta;
  const ida = String(a.noteId);
  const idb = String(b.noteId);
  return ida < idb ? -1 : (ida > idb ? 1 : 0);
}

function b64url(text) {
  return Buffer.from(String(text), 'utf8').toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64url(text) {
  const padded = String(text).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

function bindingKeyOf(binding) {
  return crypto.createHash('sha256')
    .update([binding.ownerAccountId, binding.tenantId, binding.queryNormalized, String(SORT_VERSION)].join('|'), 'utf8')
    .digest('hex').slice(0, 16);
}

/** 游标：不透明 base64url；载荷 {v:1,k:绑定键,l:[pinned,updatedAtMs,noteId]}。 */
function encodeCursor(binding, note) {
  return b64url(JSON.stringify({
    v: 1,
    k: bindingKeyOf(binding),
    l: [isPinnedOf(note) ? 1 : 0, timeOf(note.updatedAt), String(note.noteId)],
  }));
}

function decodeCursor(cursor, binding) {
  if (typeof cursor !== 'string' || cursor === '') return { ok: false };
  let parsed;
  try {
    parsed = JSON.parse(unb64url(cursor));
  } catch (err) {
    return { ok: false };
  }
  if (!parsed || parsed.v !== 1 || parsed.k !== bindingKeyOf(binding) ||
      !Array.isArray(parsed.l) || parsed.l.length !== 3) {
    return { ok: false };
  }
  return { ok: true, last: { pinned: Number(parsed.l[0]), updatedAt: Number(parsed.l[1]), noteId: String(parsed.l[2]) } };
}

/** 严格位于 keyset 游标之后（用于下一页起点）。 */
function afterCursor(note, last) {
  const pn = isPinnedOf(note) ? 1 : 0;
  if (pn !== last.pinned) return pn < last.pinned;
  const tn = timeOf(note.updatedAt);
  if (tn !== last.updatedAt) return tn < last.updatedAt;
  return String(note.noteId) > String(last.noteId);
}

/**
 * 列表分页（keyset）：
 *   rows    —— 已按 owner+tenant+未删除 过滤后的行；
 *   options —— {query, limit, cursor, binding:{ownerAccountId,tenantId,queryNormalized}}。
 * 返回 {ok, code?, items, total, nextCursor}；游标绑定/形状不符 → INVALID_PARAM。
 */
function paginateNotes(rows, options) {
  const binding = options.binding;
  const queryNormalized = normalizeQuery(options.query);
  const limit = Math.max(1, Math.min(LIST_PAGE_MAX, Number(options.limit) || LIST_PAGE_DEFAULT));
  const matched = rows.filter(function (note) { return literalMatch(note, queryNormalized); })
    .slice().sort(compareNotes);
  let start = 0;
  if (options.cursor) {
    const decoded = decodeCursor(options.cursor, binding);
    if (!decoded.ok) return { ok: false, code: 'INVALID_PARAM' };
    start = matched.findIndex(function (note) { return afterCursor(note, decoded.last); });
    if (start === -1) start = matched.length;
  }
  const items = matched.slice(start, start + limit);
  const nextCursor = (start + limit < matched.length && items.length)
    ? encodeCursor(binding, items[items.length - 1])
    : null;
  return { ok: true, items: items, total: matched.length, nextCursor: nextCursor };
}

/** title 校验：缺省/空串 → 派生；非空 → 码点 ≤50 原样保存（包含全空白串，按既定口径）。 */
function validateTitle(title) {
  if (title === undefined || title === null || title === '') return { ok: true, derive: true };
  const text = String(title);
  if (codePoints(text).length > TITLE_MAX) return { ok: false, code: 'INVALID_PARAM' };
  return { ok: true, derive: false, value: text };
}

/** body 校验：必须为非空字符串；码点 1—5000；去首尾空白后非空；返回原文（保留排版）。 */
function validateBody(body) {
  if (body === undefined || body === null) return { ok: false, code: 'INVALID_PARAM' };
  const text = String(body);
  const points = codePoints(text).length;
  if (points < 1 || points > BODY_MAX) return { ok: false, code: 'INVALID_PARAM' };
  if (text.trim() === '') return { ok: false, code: 'INVALID_PARAM' };
  return { ok: true, value: text };
}

function buildNoteRow(input) {
  const now = String(input.nowIso);
  return {
    noteId: String(input.noteId),
    tenantId: String(input.tenantId),
    ownerAccountId: String(input.ownerAccountId),
    title: String(input.title),
    body: String(input.body),
    isPinned: input.isPinned === true,
    version: 1,
    deleted: false,
    clientRequestId: String(input.clientRequestId || ''),
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  TITLE_MAX: TITLE_MAX,
  BODY_MAX: BODY_MAX,
  EXCERPT_MAX: EXCERPT_MAX,
  SORT_VERSION: SORT_VERSION,
  LIST_PAGE_DEFAULT: LIST_PAGE_DEFAULT,
  LIST_PAGE_MAX: LIST_PAGE_MAX,
  codePoints: codePoints,
  deriveTitle: deriveTitle,
  excerptOf: excerptOf,
  normalizeQuery: normalizeQuery,
  literalMatch: literalMatch,
  compareNotes: compareNotes,
  encodeCursor: encodeCursor,
  decodeCursor: decodeCursor,
  afterCursor: afterCursor,
  paginateNotes: paginateNotes,
  validateTitle: validateTitle,
  validateBody: validateBody,
  buildNoteRow: buildNoteRow,
};
