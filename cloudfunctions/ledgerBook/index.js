/**
 * 云函数：ledgerBook —— 共享多账本（JADE-V2 B05；API-05 / DEV-05）。
 *
 * 动作（V2 信封）：list / create。
 *   · list：manager（owner/admin 或 user/finance）当前租户全部账本；work 行缺失的老租户返回
 *     **虚拟 work 条目**（`virtual:true`、`bookId:'work:'+tenantId`），不落库、不读时回填。
 *   · create：name 1—30 码点、同租户重名 `BOOK_NAME_EXISTS`、type 服务端固定 `manual`；
 *     结果所有 manager 可见；clientRequestId 幂等（request_keys）。
 * 零云写（本包）：不建集合/索引、不部署；`ledger_books` 已在 X00-F6 登记（B02 初始化 work）。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

/** 服务端专用集合（不用 COLLECTION_ 前缀，避免 K-11 客户端集合比对误伤）。 */
const S = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  books: 'ledger_books',
};

const C = {
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  NAME_MAX: 30,
  WORK_NAME: '工作账本',
};

const MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  BOOK_NAME_EXISTS: '已有同名账本',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

function publicRequestId() {
  return 'lb-' + crypto.randomBytes(8).toString('hex');
}

function ok(data) {
  return { code: 0, data: data };
}

function fail(code, requestId, retryable, message) {
  return {
    code: code,
    message: message || MESSAGES[code] || MESSAGES.RETRYABLE,
    requestId: requestId,
    retryable: !!retryable,
  };
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function codePoints(text) {
  return Array.from(String(text === undefined || text === null ? '' : text));
}

function normalizeBookName(name) {
  return String(name || '').trim().toLowerCase();
}

async function getDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(function () { return null; });
  return (res && res.data) || null;
}

async function getFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

async function loadContext(token) {
  if (typeof token !== 'string' || token === '') return { error: 'INVALID_PARAM' };
  if (!contextV2.isValidTokenFormat(token)) return { error: 'CONTEXT_EXPIRED' };
  const record = await getFirst(S.sessions, { kind: 'context', tokenHash: contextV2.hashToken(token) });
  if (!record) return { error: 'CONTEXT_EXPIRED' };
  const account = await getDoc(S.accounts, record.accountId);
  const membership = record.identity === contextV2.constants.IDENTITY_USER
    ? await getFirst(S.memberships, { memberId: record.memberId })
    : null;
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await getFirst(S.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record, account: account, membership: membership, entitlement: entitlement, now: Date.now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  return { record: record, verdict: verdict };
}

function managerOf(loaded) {
  const verdict = loaded.verdict;
  if (verdict.identity === 'owner') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), memberId: '', role: 'admin' };
  }
  if (verdict.identity === 'user' && verdict.role === 'finance') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), memberId: String(verdict.memberId || ''), role: 'finance' };
  }
  return null;
}

function extraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

function bookView(row) {
  return {
    bookId: String(row.bookId),
    name: String(row.name || ''),
    type: String(row.type || 'manual'),
    version: Number(row.version) || 1,
    isDefault: row.isDefault === true,
    virtual: row.virtual === true,
  };
}

async function vList(event, ctx, requestId) {
  const extra = extraParams(event, []);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const res = await db.collection(S.books).where({ tenantId: ctx.tenantId }).orderBy('_id', 'asc').limit(1000).get();
  const items = [];
  let hasWork = false;
  (res.data || []).forEach(function (row) {
    if (String(row.bookId) === 'work:' + ctx.tenantId) hasWork = true;
    items.push(bookView(row));
  });
  if (!hasWork) {
    items.unshift({
      bookId: 'work:' + ctx.tenantId,
      name: C.WORK_NAME,
      type: 'work',
      version: 0,
      isDefault: true,
      virtual: true,
    });
  }
  items.sort(function (a, b) {
    const wa = a.type === 'work' ? 0 : 1;
    const wb = b.type === 'work' ? 0 : 1;
    if (wa !== wb) return wa - wb;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  return ok({ items: items, total: items.length });
}

async function vCreate(event, ctx, requestId) {
  const extra = extraParams(event, ['name', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  const name = String(event.name === undefined || event.name === null ? '' : event.name).trim();
  const points = codePoints(name).length;
  if (points < 1 || points > C.NAME_MAX) return fail('INVALID_PARAM', requestId, false);
  const nameNormalized = normalizeBookName(name);
  const requestHash = sha256Hex('ledgerBook.create|' + JSON.stringify({ name: name, nameNormalized: nameNormalized }));
  const keyId = 'rk_' + sha256Hex([ctx.tenantId, ctx.accountId, 'ledgerBook.create', event.clientRequestId].join('|')).slice(0, 40);
  const existing = await getDoc(S.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (String(existing.requestHash) !== requestHash) return fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return ok(existing.resultData);
  }
  const clash = await getFirst(S.books, { tenantId: ctx.tenantId, nameNormalized: nameNormalized });
  if (clash || nameNormalized === normalizeBookName(C.WORK_NAME)) return fail('BOOK_NAME_EXISTS', requestId, false);
  const bookId = 'book_' + sha256Hex([ctx.tenantId, nameNormalized, event.clientRequestId].join('|')).slice(0, 24);
  const nowIso = new Date().toISOString();
  await db.collection(S.books).doc(bookId).set({
    data: {
      bookId: bookId,
      tenantId: ctx.tenantId,
      name: name,
      nameNormalized: nameNormalized,
      type: 'manual',
      isDefault: false,
      version: 1,
      createdAt: nowIso,
      createdByMemberId: ctx.memberId || ctx.role,
      createdByAccountId: ctx.accountId,
    },
  });
  const resultData = { bookId: bookId, name: name, type: 'manual', version: 1, isDefault: false };
  await db.collection(S.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'ledgerBook.create', tenantId: ctx.tenantId, accountId: ctx.accountId,
      clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: resultData,
      createdAt: Date.now(), expiresAt: Date.now() + C.REQUEST_KEY_TTL_MS,
    },
  });
  return ok(resultData);
}

exports.main = async function (event = {}) {
  const gate = migrationGate.guard('ledgerBook', event);
  if (gate) return gate;
  const requestId = publicRequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < C.RESERVED.length; i += 1) {
      if (event[C.RESERVED[i]] !== undefined) return fail('INVALID_PARAM', requestId, false);
    }
    const action = String(event.action || '');
    if (action !== 'list' && action !== 'create') return fail('INVALID_PARAM', requestId, false);
    const loaded = await loadContext(event.contextToken);
    if (loaded.error) return fail(loaded.error, requestId, false);
    const ctx = managerOf(loaded);
    if (!ctx) return fail('FORBIDDEN', requestId, false);
    if (action === 'list') return await vList(event, ctx, requestId);
    return await vCreate(event, ctx, requestId);
  } catch (err) {
    console.error('[ledgerBook] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail('RETRYABLE', requestId, true);
  }
};

exports._test = {
  constants: { nameMax: C.NAME_MAX, workName: C.WORK_NAME, requestKeyTtlMs: C.REQUEST_KEY_TTL_MS },
};
