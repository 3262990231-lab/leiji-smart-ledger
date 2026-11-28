/**
 * 云函数：coupon —— 电子券发放、选择可用性与预留释放（JADE-V2 B06；API-04 / DEV-04）。
 *
 * 动作（V2 信封）：issue / issueStatus / listMine / detail。
 *   · issue：manager（owner/admin 或 user/finance）；selectionId（B03 签名 token，重解析＋digest 比对）
 *     或明确 customerIds；面额整数分>0；validFrom<validUntilExclusive；batchId=jobId；
 *     每批次每客户确定性 couponId；失效对象计 failed 且不生成券；发券**不记支出**（账务归 B07）。
 *   · issueStatus：manager；返回 jobStatus＋券行计数。
 *   · listMine：仅本人（accounts._id → users.accountId 关联）；usable/reserved/all 四态读模型。
 *   · detail：本人或 manager 本租户；非可见对象统一 NOT_FOUND。
 * 零云写（本包）：不建集合/索引、不部署；coupon_batches/coupons/coupon_events 已登记 X00-F6。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const lifecycle = require('./lib/lifecycle');
const batchLib = require('./lib/batch');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const S = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  users: 'users',
  oil: 'oil_records',
  batches: 'coupon_batches',
  coupons: 'coupons',
  events: 'coupon_events',
};

const C = {
  ACTIONS: ['issue', 'issueStatus', 'listMine', 'detail'],
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  MAX_SCAN_ROWS: 50000,
  LIST_LIMIT_MAX: 100,
};

const MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  SELECTION_INVALID: '选择快照无效或已过期，请重新选择',
  SELECTION_STALE: '选择快照与当前数据不一致，请重新选择',
  SECRET_UNAVAILABLE: '服务暂未配置完成，请稍后重试',
  DATA_SCAN_LIMIT: '数据量超出本版扫描上限',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

// REFERRAL_TOKEN_SECRET（与 B03 selection token 同一运行密钥；不入库、不下发、不进日志）。
let referralSecret = process.env.REFERRAL_TOKEN_SECRET || '';

function publicRequestId() {
  return 'cp-' + crypto.randomBytes(8).toString('hex');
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

function userSelfOf(loaded) {
  const verdict = loaded.verdict;
  if (verdict.identity === 'user' && verdict.role === 'user') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), memberId: String(verdict.memberId || '') };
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

/** 本人在本租户的客户行（accounts._id ↔ users.accountId 映射）。 */
async function ownCustomerOf(self) {
  return await getFirst(S.users, { tenant_id: self.tenantId, accountId: self.accountId, role: 'user' });
}

/** 本租户 users 行（分页 _id 升序；上限 MAX_SCAN_ROWS）。 */
async function fetchTenantUsers(tenantId) {
  const rows = [];
  const pageSize = 500;
  while (rows.length < C.MAX_SCAN_ROWS) {
    const res = await db.collection(S.users)
      .where({ tenant_id: tenantId })
      .orderBy('_id', 'asc').skip(rows.length).limit(pageSize).get();
    const batch = res.data || [];
    batch.forEach(function (row) { rows.push(row); });
    if (batch.length < pageSize) return { rows: rows, complete: true };
  }
  return { rows: rows, complete: false };
}

/** user_openid → 欠款（元）聚合（debt 过滤重解析用；与 B03 同口径）。 */
async function debtMapOf(tenantId) {
  const $ = db.command.aggregate;
  const res = await db.collection(S.oil).aggregate()
    .match({ tenant_id: tenantId, confirmed: db.command.neq(false), deleted: db.command.neq(true) })
    .group({ _id: '$user_openid', debt: $.sum('$debt_amount') })
    .limit(1000)
    .end();
  const out = {};
  (res.list || []).forEach(function (row) {
    if (row._id) out[row._id] = Number(row.debt) || 0;
  });
  return out;
}

async function vIssue(event, ctx, requestId) {
  const extra = extraParams(event, ['selectionId', 'customerIds', 'faceValueCents', 'validFrom', 'validUntilExclusive', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  const face = lifecycle.validFaceValue(event.faceValueCents);
  if (face === null) return fail('INVALID_PARAM', requestId, false);
  const window = lifecycle.validWindow(event.validFrom, event.validUntilExclusive);
  if (!window) return fail('INVALID_PARAM', requestId, false);
  const hasSelection = typeof event.selectionId === 'string' && event.selectionId !== '';
  const hasIds = Array.isArray(event.customerIds);
  if (hasSelection === hasIds) return fail('INVALID_PARAM', requestId, false);
  const validFromIso = new Date(window.from).toISOString();
  const validUntilIso = new Date(window.until).toISOString();
  const requestHash = sha256Hex('coupon.issue|' + JSON.stringify({
    entry: hasSelection ? 'selection' : 'ids',
    selectionId: hasSelection ? String(event.selectionId) : null,
    customerIds: hasIds ? event.customerIds.map(String).slice().sort() : null,
    faceValueCents: face, validFrom: validFromIso, validUntilExclusive: validUntilIso,
  }));
  const keyId = 'rk_' + sha256Hex([ctx.tenantId, ctx.accountId, 'coupon.issue', event.clientRequestId].join('|')).slice(0, 40);
  const existing = await getDoc(S.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (String(existing.requestHash) !== requestHash) return fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return ok(existing.resultData);
  }
  // 目标客户范围：selection 重解析（digest 比对）；customerIds 直接使用。
  const usersRes = await fetchTenantUsers(ctx.tenantId);
  if (!usersRes.complete) return fail('DATA_SCAN_LIMIT', requestId, false);
  let targetIds = [];
  if (hasSelection) {
    if (!referralSecret) return fail('SECRET_UNAVAILABLE', requestId, true);
    const payload = batchLib.decodeSelection(String(event.selectionId), referralSecret);
    if (!payload || payload.tenantId !== ctx.tenantId || Number(payload.expiresAt) <= Date.now()) {
      return fail('SELECTION_INVALID', requestId, false);
    }
    const debtMap = await debtMapOf(ctx.tenantId);
    const resolved = batchLib.resolveSelection(payload, usersRes.rows, debtMap);
    if (!resolved.ok) return fail(resolved.code, requestId, false);
    if (resolved.digest !== payload.digest) return fail('SELECTION_STALE', requestId, false);
    targetIds = resolved.ids;
  } else {
    event.customerIds.forEach(function (id) {
      const value = String(id);
      if (value && targetIds.indexOf(value) === -1) targetIds.push(value);
    });
    if (!targetIds.length) return fail('INVALID_PARAM', requestId, false);
  }
  const rowById = {};
  usersRes.rows.forEach(function (row) { rowById[String(row._id)] = row; });
  const valid = [];
  const errors = [];
  targetIds.forEach(function (customerId) {
    const row = rowById[customerId];
    const okRow = row && batchLib.isCustomerRow(row) && row.is_active !== false &&
      String(row.tenant_id || '') === ctx.tenantId;
    if (okRow) valid.push(customerId);
    else errors.push({ customerId: customerId, code: 'CUSTOMER_INVALID' });
  });
  const jobStatus = lifecycle.buildJobStatus(valid.length, errors.length, 0, errors);
  const batchId = lifecycle.batchIdOf(ctx.tenantId, ctx.accountId, event.clientRequestId);
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  const batchRow = batchLib.buildBatchRow({
    batchId: batchId, tenantId: ctx.tenantId, faceValueCents: face,
    validFromIso: validFromIso, validUntilExclusiveIso: validUntilIso,
    selectionId: hasSelection ? String(event.selectionId) : null,
    count: valid.length, jobStatus: jobStatus,
    createdByAccountId: ctx.accountId, createdByMemberId: ctx.memberId || ctx.role, nowIso: nowIso,
  });
  await db.collection(S.batches).doc(batchId).set({ data: batchRow });
  for (let i = 0; i < valid.length; i += 1) {
    const customerId = valid[i];
    const couponId = lifecycle.couponIdOf(ctx.tenantId, batchId, customerId);
    const couponRow = lifecycle.buildCouponRow({
      couponId: couponId, batchId: batchId, tenantId: ctx.tenantId, customerId: customerId,
      faceValueCents: face, validFromIso: validFromIso, validUntilExclusiveIso: validUntilIso, nowIso: nowIso,
    });
    await db.collection(S.coupons).doc(couponId).set({ data: couponRow });
    const eventRow = lifecycle.buildEventRow({
      tenantId: ctx.tenantId, couponId: couponId, eventType: lifecycle.EVENT.ISSUED,
      actorAccountId: ctx.accountId, discriminator: 1, nowIso: nowIso,
    });
    await db.collection(S.events).doc(eventRow.idempotencyKey).set({ data: eventRow });
  }
  const resultData = {
    batchId: batchId, jobId: batchId, selectedCount: valid.length,
    state: jobStatus.state, succeeded: jobStatus.succeeded, failed: jobStatus.failed, pending: jobStatus.pending,
    errors: jobStatus.errors, errorsTruncated: jobStatus.errorsTruncated,
  };
  await db.collection(S.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'coupon.issue', tenantId: ctx.tenantId, accountId: ctx.accountId,
      clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: resultData,
      createdAt: nowMs, expiresAt: nowMs + C.REQUEST_KEY_TTL_MS,
    },
  });
  return ok(resultData);
}

async function vIssueStatus(event, ctx, requestId) {
  const extra = extraParams(event, ['jobId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const jobId = String(event.jobId || '');
  if (!jobId) return fail('INVALID_PARAM', requestId, false);
  const batch = await getDoc(S.batches, jobId);
  if (!batch || String(batch.tenantId) !== ctx.tenantId) return fail('NOT_FOUND', requestId, false);
  const countRes = await db.collection(S.coupons).where({ batchId: jobId }).count();
  return ok({
    jobId: jobId, batchId: String(batch.batchId), state: batch.jobStatus.state,
    succeeded: batch.jobStatus.succeeded, failed: batch.jobStatus.failed, pending: batch.jobStatus.pending,
    errors: batch.jobStatus.errors || [], errorsTruncated: batch.jobStatus.errorsTruncated === true,
    couponCount: Number(countRes.total) || 0,
  });
}

async function vListMine(event, self, requestId) {
  const extra = extraParams(event, ['status', 'limit', 'cursor']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const status = event.status === undefined || event.status === null || event.status === '' ? 'usable' : String(event.status);
  if (['usable', 'reserved', 'all'].indexOf(status) === -1) return fail('INVALID_PARAM', requestId, false);
  const limit = Math.max(1, Math.min(C.LIST_LIMIT_MAX, Number(event.limit) || 20));
  const own = await ownCustomerOf(self);
  if (!own) return ok({ items: [], total: 0, nextCursor: null, serverNow: new Date().toISOString() });
  const rows = [];
  const pageSize = 500;
  let complete = false;
  while (rows.length < C.MAX_SCAN_ROWS) {
    const res = await db.collection(S.coupons)
      .where({ tenantId: self.tenantId, customerId: String(own._id) })
      .orderBy('_id', 'asc').skip(rows.length).limit(pageSize).get();
    const part = res.data || [];
    part.forEach(function (row) { rows.push(row); });
    if (part.length < pageSize) { complete = true; break; }
  }
  if (!complete) return fail('DATA_SCAN_LIMIT', requestId, false);
  const now = Date.now();
  const bindingKey = sha256Hex([self.tenantId, String(own._id), status, '1'].join('|')).slice(0, 16);
  let start = 0;
  if (event.cursor) {
    let cur = null;
    try {
      cur = JSON.parse(Buffer.from(String(event.cursor).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    } catch (err) { cur = null; }
    if (!cur || cur.v !== 1 || cur.k !== bindingKey || typeof cur.l !== 'string') {
      return fail('INVALID_PARAM', requestId, false);
    }
    const idx = rows.findIndex(function (row) { return String(row._id) > cur.l; });
    start = idx === -1 ? rows.length : idx;
  }
  const filtered = rows.filter(function (row) {
    const state = lifecycle.stateOf(row, now);
    if (status === 'usable') return state === lifecycle.STATE.AVAILABLE;
    if (status === 'reserved') return state === lifecycle.STATE.RESERVED;
    return true;
  });
  const pageRows = filtered.slice(start, start + limit);
  const nextCursor = (start + limit < filtered.length && pageRows.length)
    ? Buffer.from(JSON.stringify({ v: 1, k: bindingKey, l: String(pageRows[pageRows.length - 1]._id) }), 'utf8')
      .toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    : null;
  return ok({
    items: pageRows.map(function (row) {
      const state = lifecycle.stateOf(row, now);
      return {
        couponId: String(row.couponId), batchId: String(row.batchId),
        faceValueCents: Number(row.faceValueCents) || 0, state: state,
        validFrom: row.validFrom, validUntilExclusive: row.validUntilExclusive,
        reservedOrderId: state === lifecycle.STATE.RESERVED ? (row.reservedOrderId || null) : null,
      };
    }),
    total: filtered.length,
    nextCursor: nextCursor,
    serverNow: new Date(now).toISOString(),
  });
}

async function vDetail(event, ctx, requestId) {
  const extra = extraParams(event, ['couponId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const couponId = String(event.couponId || '');
  if (!couponId) return fail('INVALID_PARAM', requestId, false);
  const row = await getDoc(S.coupons, couponId);
  if (!row || String(row.tenantId) !== ctx.tenantId) return fail('NOT_FOUND', requestId, false);
  const state = lifecycle.stateOf(row, Date.now());
  return ok({
    couponId: String(row.couponId), batchId: String(row.batchId),
    faceValueCents: Number(row.faceValueCents) || 0, state: state,
    validFrom: row.validFrom, validUntilExclusive: row.validUntilExclusive,
    reservedOrderId: row.reservedOrderId || null,
    redeemedAt: row.redeemedAt || null,
    version: Number(row.version) || 1,
  });
}

exports.main = async function (event = {}) {
  const gate = migrationGate.guard('coupon', event);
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
    const loaded = await loadContext(event.contextToken);
    if (loaded.error) return fail(loaded.error, requestId, false);
    if (action === 'issue' || action === 'issueStatus') {
      const ctx = managerOf(loaded);
      if (!ctx) return fail('FORBIDDEN', requestId, false);
      if (action === 'issue') return await vIssue(event, ctx, requestId);
      return await vIssueStatus(event, ctx, requestId);
    }
    if (action === 'listMine') {
      const self = userSelfOf(loaded);
      if (!self) return fail('FORBIDDEN', requestId, false);
      return await vListMine(event, self, requestId);
    }
    // detail：本人或 manager 本租户
    const manager = managerOf(loaded);
    const self = userSelfOf(loaded);
    if (!manager && !self) return fail('FORBIDDEN', requestId, false);
    let viewCtx;
    if (manager) {
      viewCtx = { tenantId: manager.tenantId, manager: true };
    } else {
      const own = await ownCustomerOf(self);
      viewCtx = { tenantId: self.tenantId, manager: false, customerId: own ? String(own._id) : null };
    }
    const couponId = String(event.couponId || '');
    if (!couponId) return fail('INVALID_PARAM', requestId, false);
    const row = await getDoc(S.coupons, couponId);
    if (!row || String(row.tenantId) !== viewCtx.tenantId) return fail('NOT_FOUND', requestId, false);
    if (!viewCtx.manager && String(row.customerId) !== String(viewCtx.customerId)) {
      return fail('NOT_FOUND', requestId, false);
    }
    const state = lifecycle.stateOf(row, Date.now());
    return ok({
      couponId: String(row.couponId), batchId: String(row.batchId),
      faceValueCents: Number(row.faceValueCents) || 0, state: state,
      validFrom: row.validFrom, validUntilExclusive: row.validUntilExclusive,
      reservedOrderId: row.reservedOrderId || null,
      redeemedAt: row.redeemedAt || null,
      version: Number(row.version) || 1,
    });
  } catch (err) {
    console.error('[coupon] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail('RETRYABLE', requestId, true);
  }
};

exports._test = {
  setReferralSecret: function (value) {
    referralSecret = value === undefined || value === null ? '' : String(value);
  },
  constants: {
    actions: C.ACTIONS.slice(),
    requestKeyTtlMs: C.REQUEST_KEY_TTL_MS,
    maxScanRows: C.MAX_SCAN_ROWS,
    errorsMax: lifecycle.ERRORS_MAX,
  },
  couponIdOf: lifecycle.couponIdOf,
  stateOf: lifecycle.stateOf,
  extraParams: extraParams,
};
