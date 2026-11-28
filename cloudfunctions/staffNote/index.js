/**
 * 云函数：staffNote —— 个人云端备忘（JADE-V2 B04；API-07 / DEV-07）。
 *
 * 动作（V2 信封：schemaVersion:2＋action＋contextToken；写动作 clientRequestId）：
 *   list / detail / create / update / pin / remove。
 * 权限（receipt-B04-start-addendum 裁定 1/3）：
 *   · 仅**本人**（ownerAccountId＝已验证会话 record.accountId）＋**当前租户有效 staff/sales**；
 *   · admin/finance/平台身份无任何特权；非可见对象统一 `NOT_FOUND`（不暴露存在性、不带正文、
 *     不存在/他人/已软删三种情况不区分）；身份层错误先给 `CONTEXT_EXPIRED`；
 *   · 对象一律**按 owner+tenant 起点查询**（不做"先取行再过滤"）。
 * 零云写（本包）：不建集合/索引、不部署；`staff_notes` 已登记（X00-F6 11 项之后追加），
 * 创建与否待 X00-F4 逐项授权。日志只留固定诊断码，不含 title/body/身份标识。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const noteStore = require('./lib/note-store');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

/** 服务端专用集合（X00-F6：staff_notes 已登记；不用 COLLECTION_ 前缀，避免 K-11 客户端集合比对误伤）。 */
const S = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  notes: 'staff_notes',
};

const C = {
  ACTIONS: ['list', 'detail', 'create', 'update', 'pin', 'remove'],
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion',
    'ownerAccountId'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  MAX_SCAN_ROWS: 5000,
  CODE: {
    INVALID_PARAM: 'INVALID_PARAM',
    CONTEXT_EXPIRED: 'CONTEXT_EXPIRED',
    NOT_FOUND: 'NOT_FOUND',
    VERSION_CONFLICT: 'VERSION_CONFLICT',
    IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
    DATA_SCAN_LIMIT: 'DATA_SCAN_LIMIT',
    RETRYABLE: 'RETRYABLE',
  },
};

const MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  NOT_FOUND: '备忘不存在',
  VERSION_CONFLICT: '备忘已在其他设备修改，请选择保留本地或重新载入',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  DATA_SCAN_LIMIT: '数据量超出本版扫描上限，请分片处理',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

function publicRequestId() {
  return 'note-' + crypto.randomBytes(8).toString('hex');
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

function normalizeField(value) {
  return value === undefined || value === null ? null : String(value);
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

/** 仅本人有效 staff/sales；其余（admin/finance/平台/user）一律由调用方转 NOT_FOUND。 */
function memberOf(loaded) {
  const verdict = loaded.verdict;
  if (verdict.identity !== 'user') return null;
  if (verdict.role !== 'staff' && verdict.role !== 'sales') return null;
  return {
    ownerAccountId: String(loaded.record.accountId),
    tenantId: String(verdict.tenantId),
    memberId: String(verdict.memberId || ''),
    role: String(verdict.role),
  };
}

function extraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

/** 对象层：owner+tenant+未删除 起点查询（不先取行再过滤）。 */
async function scopedNote(noteId, ctx) {
  if (!noteId) return null;
  return await getFirst(S.notes, {
    _id: String(noteId),
    ownerAccountId: ctx.ownerAccountId,
    tenantId: ctx.tenantId,
    deleted: db.command.neq(true),
  });
}

/** 本人在本租户的全部未删除备忘（分页稳定 _id 升序；上限 MAX_SCAN_ROWS）。 */
async function listOwnerRows(ctx) {
  const rows = [];
  const pageSize = 100;
  let complete = false;
  while (rows.length < C.MAX_SCAN_ROWS) {
    const res = await db.collection(S.notes)
      .where({ ownerAccountId: ctx.ownerAccountId, tenantId: ctx.tenantId, deleted: db.command.neq(true) })
      .orderBy('_id', 'asc').skip(rows.length).limit(pageSize).get();
    const batch = res.data || [];
    batch.forEach(function (row) { rows.push(row); });
    if (batch.length < pageSize) { complete = true; break; }
  }
  return { rows: rows, complete: complete };
}

function requestKeyId(action, ctx, clientRequestId) {
  return 'rk_' + sha256Hex([ctx.tenantId, ctx.ownerAccountId, 'staffNote.' + action, clientRequestId].join('|')).slice(0, 40);
}

/** 幂等键读取：{state:'none'|'replay'|'conflict', resultData?}。 */
async function readRequestKey(keyId, requestHash) {
  const existing = await getDoc(S.requestKeys, keyId);
  if (!existing || Number(existing.expiresAt) <= Date.now()) return { state: 'none' };
  if (String(existing.requestHash) !== String(requestHash)) return { state: 'conflict' };
  return { state: 'replay', resultData: existing.resultData };
}

async function writeRequestKey(keyId, action, ctx, clientRequestId, requestHash, resultData) {
  const now = Date.now();
  await db.collection(S.requestKeys).doc(keyId).set({
    data: {
      key: keyId,
      action: 'staffNote.' + action,
      tenantId: ctx.tenantId,
      accountId: ctx.ownerAccountId,
      clientRequestId: clientRequestId,
      requestHash: requestHash,
      resultData: resultData,
      createdAt: now,
      expiresAt: now + C.REQUEST_KEY_TTL_MS,
    },
  });
}

function listItemOf(note) {
  return {
    noteId: String(note.noteId),
    title: String(note.title === undefined || note.title === null ? '' : note.title),
    excerpt: noteStore.excerptOf(note.body),
    isPinned: note.isPinned === true,
    version: Number(note.version) || 1,
    updatedAt: note.updatedAt,
  };
}

function detailOf(note) {
  return {
    noteId: String(note.noteId),
    title: String(note.title === undefined || note.title === null ? '' : note.title),
    body: String(note.body === undefined || note.body === null ? '' : note.body),
    isPinned: note.isPinned === true,
    version: Number(note.version) || 1,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };
}

async function vList(event, ctx, requestId) {
  const extra = extraParams(event, ['query', 'limit', 'cursor']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const rowsRes = await listOwnerRows(ctx);
  if (!rowsRes.complete) return fail('DATA_SCAN_LIMIT', requestId, false);
  const queryNormalized = noteStore.normalizeQuery(event.query);
  const page = noteStore.paginateNotes(rowsRes.rows, {
    query: event.query,
    limit: event.limit,
    cursor: event.cursor,
    binding: { ownerAccountId: ctx.ownerAccountId, tenantId: ctx.tenantId, queryNormalized: queryNormalized },
  });
  if (!page.ok) return fail(page.code, requestId, false);
  return ok({
    items: page.items.map(listItemOf),
    total: page.total,
    nextCursor: page.nextCursor,
  });
}

async function vDetail(event, ctx, requestId) {
  const extra = extraParams(event, ['noteId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const noteId = String(event.noteId || '');
  if (!noteId) return fail('INVALID_PARAM', requestId, false);
  const note = await scopedNote(noteId, ctx);
  if (!note) return fail('NOT_FOUND', requestId, false);
  return ok(detailOf(note));
}

async function vCreate(event, ctx, requestId) {
  const extra = extraParams(event, ['title', 'body', 'isPinned', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  if (event.isPinned !== undefined && typeof event.isPinned !== 'boolean') {
    return fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = sha256Hex('staffNote.create|' + JSON.stringify({
    title: normalizeField(event.title), body: normalizeField(event.body), isPinned: event.isPinned === true,
  }));
  const keyId = requestKeyId('create', ctx, event.clientRequestId);
  const keyState = await readRequestKey(keyId, requestHash);
  if (keyState.state === 'conflict') return fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return ok(keyState.resultData);
  const bodyCheck = noteStore.validateBody(event.body);
  if (!bodyCheck.ok) return fail(bodyCheck.code, requestId, false);
  const titleCheck = noteStore.validateTitle(event.title);
  if (!titleCheck.ok) return fail(titleCheck.code, requestId, false);
  const title = titleCheck.derive ? noteStore.deriveTitle(bodyCheck.value) : titleCheck.value;
  const noteId = 'note_' + sha256Hex([ctx.tenantId, ctx.ownerAccountId, event.clientRequestId].join('|')).slice(0, 32);
  const nowIso = new Date().toISOString();
  const existingNote = await getDoc(S.notes, noteId);
  if (!existingNote) {
    const row = noteStore.buildNoteRow({
      noteId: noteId, tenantId: ctx.tenantId, ownerAccountId: ctx.ownerAccountId,
      title: title, body: bodyCheck.value, isPinned: event.isPinned === true,
      clientRequestId: event.clientRequestId, nowIso: nowIso,
    });
    await db.collection(S.notes).doc(noteId).set({ data: row });
  } else if (String(existingNote.ownerAccountId) !== ctx.ownerAccountId || String(existingNote.tenantId) !== ctx.tenantId) {
    // 确定性 ID 理论上不会撞；真撞了也不复用他人行。
    return fail('RETRYABLE', requestId, true);
  }
  const resultData = { noteId: noteId, version: 1, savedAt: nowIso };
  await writeRequestKey(keyId, 'create', ctx, event.clientRequestId, requestHash, resultData);
  return ok(resultData);
}

async function vUpdate(event, ctx, requestId) {
  const extra = extraParams(event, ['noteId', 'title', 'body', 'expectedVersion', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const noteId = String(event.noteId || '');
  const expectedVersion = Number(event.expectedVersion);
  if (!noteId) return fail('INVALID_PARAM', requestId, false);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = sha256Hex('staffNote.update|' + JSON.stringify({
    noteId: noteId, title: normalizeField(event.title), body: normalizeField(event.body), expectedVersion: expectedVersion,
  }));
  const keyId = requestKeyId('update', ctx, event.clientRequestId);
  const keyState = await readRequestKey(keyId, requestHash);
  if (keyState.state === 'conflict') return fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return ok(keyState.resultData);
  const note = await scopedNote(noteId, ctx);
  if (!note) return fail('NOT_FOUND', requestId, false);
  if ((Number(note.version) || 1) !== expectedVersion) return fail('VERSION_CONFLICT', requestId, false);
  let nextBody = String(note.body === undefined || note.body === null ? '' : note.body);
  if (event.body !== undefined) {
    const bodyCheck = noteStore.validateBody(event.body);
    if (!bodyCheck.ok) return fail(bodyCheck.code, requestId, false);
    nextBody = bodyCheck.value;
  }
  let nextTitle = String(note.title === undefined || note.title === null ? '' : note.title);
  if (event.title !== undefined) {
    const titleCheck = noteStore.validateTitle(event.title);
    if (!titleCheck.ok) return fail(titleCheck.code, requestId, false);
    nextTitle = titleCheck.derive ? noteStore.deriveTitle(nextBody) : titleCheck.value;
  }
  const nowIso = new Date().toISOString();
  await db.collection(S.notes).doc(noteId).update({
    data: {
      title: nextTitle,
      body: nextBody,
      version: expectedVersion + 1,
      updatedAt: nowIso,
    },
  });
  const resultData = { noteId: noteId, version: expectedVersion + 1, savedAt: nowIso };
  await writeRequestKey(keyId, 'update', ctx, event.clientRequestId, requestHash, resultData);
  return ok(resultData);
}

async function vPin(event, ctx, requestId) {
  const extra = extraParams(event, ['noteId', 'isPinned', 'expectedVersion', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const noteId = String(event.noteId || '');
  const expectedVersion = Number(event.expectedVersion);
  if (!noteId) return fail('INVALID_PARAM', requestId, false);
  if (typeof event.isPinned !== 'boolean') return fail('INVALID_PARAM', requestId, false);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = sha256Hex('staffNote.pin|' + JSON.stringify({
    noteId: noteId, isPinned: event.isPinned, expectedVersion: expectedVersion,
  }));
  const keyId = requestKeyId('pin', ctx, event.clientRequestId);
  const keyState = await readRequestKey(keyId, requestHash);
  if (keyState.state === 'conflict') return fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return ok(keyState.resultData);
  const note = await scopedNote(noteId, ctx);
  if (!note) return fail('NOT_FOUND', requestId, false);
  if ((Number(note.version) || 1) !== expectedVersion) return fail('VERSION_CONFLICT', requestId, false);
  const nowIso = new Date().toISOString();
  await db.collection(S.notes).doc(noteId).update({
    data: { isPinned: event.isPinned, version: expectedVersion + 1, updatedAt: nowIso },
  });
  const resultData = { noteId: noteId, isPinned: event.isPinned, version: expectedVersion + 1, savedAt: nowIso };
  await writeRequestKey(keyId, 'pin', ctx, event.clientRequestId, requestHash, resultData);
  return ok(resultData);
}

async function vRemove(event, ctx, requestId) {
  const extra = extraParams(event, ['noteId', 'expectedVersion', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const noteId = String(event.noteId || '');
  const expectedVersion = Number(event.expectedVersion);
  if (!noteId) return fail('INVALID_PARAM', requestId, false);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  const requestHash = sha256Hex('staffNote.remove|' + JSON.stringify({
    noteId: noteId, expectedVersion: expectedVersion,
  }));
  const keyId = requestKeyId('remove', ctx, event.clientRequestId);
  const keyState = await readRequestKey(keyId, requestHash);
  if (keyState.state === 'conflict') return fail('IDEMPOTENCY_CONFLICT', requestId, false);
  if (keyState.state === 'replay') return ok(keyState.resultData);
  const note = await scopedNote(noteId, ctx);
  if (!note) return fail('NOT_FOUND', requestId, false);
  if ((Number(note.version) || 1) !== expectedVersion) return fail('VERSION_CONFLICT', requestId, false);
  const nowIso = new Date().toISOString();
  await db.collection(S.notes).doc(noteId).update({
    data: { deleted: true, version: expectedVersion + 1, updatedAt: nowIso, deletedAt: nowIso },
  });
  const resultData = { noteId: noteId, deleted: true, version: expectedVersion + 1 };
  await writeRequestKey(keyId, 'remove', ctx, event.clientRequestId, requestHash, resultData);
  return ok(resultData);
}

exports.main = async function (event = {}) {
  const gate = migrationGate.guard('staffNote', event);
  if (gate) return gate;
  const requestId = publicRequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < C.RESERVED.length; i += 1) {
      if (event[C.RESERVED[i]] !== undefined) return fail('INVALID_PARAM', requestId, false);
    }
    const action = String(event.action || '');
    if (C.ACTIONS.indexOf(action) === -1) return fail('INVALID_PARAM', requestId, false);
    // 身份层先于对象层：无效/过期/撤销 context → CONTEXT_EXPIRED；身份层不得报 NOT_FOUND。
    const loaded = await loadContext(event.contextToken);
    if (loaded.error) return fail(loaded.error, requestId, false);
    const ctx = memberOf(loaded);
    // 非本人有效 staff/sales（含 admin/finance/平台/user）→ 一律 NOT_FOUND（不暴露存在性）。
    if (!ctx) return fail('NOT_FOUND', requestId, false);
    if (action === 'list') return await vList(event, ctx, requestId);
    if (action === 'detail') return await vDetail(event, ctx, requestId);
    if (action === 'create') return await vCreate(event, ctx, requestId);
    if (action === 'update') return await vUpdate(event, ctx, requestId);
    if (action === 'pin') return await vPin(event, ctx, requestId);
    if (action === 'remove') return await vRemove(event, ctx, requestId);
    return fail('INVALID_PARAM', requestId, false);
  } catch (err) {
    // 只留固定诊断码；不打印 title/body/身份标识。
    console.error('[staffNote] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail('RETRYABLE', requestId, true);
  }
};

// 测试专用缝（生产不调用）：note-store 常量只读镜像，便于 runner 断言。
exports._test = {
  constants: {
    actions: C.ACTIONS.slice(),
    maxScanRows: C.MAX_SCAN_ROWS,
    titleMax: noteStore.TITLE_MAX,
    bodyMax: noteStore.BODY_MAX,
    excerptMax: noteStore.EXCERPT_MAX,
    sortVersion: noteStore.SORT_VERSION,
  },
  extraParams: extraParams,
};
