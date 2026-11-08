/**
 * 云函数：ledgerExport —— 账本 XLSX 导出（JADE-V2 B05；API-05 / DEV-05）。
 *
 * 动作（全 V2 信封）：create / status / download。
 *   · create：manager（owner/admin 或 user/finance）＋显式 bookId/periodType/period；
 *     任务持久化 `export_jobs`（X00-F6 已登记未创建）；离线同步完成并返回 queued→succeeded/failed 的终态。
 *   · status：授权 manager 每次刷新 downloadToken（15 分钟、**单活**：刷新即令旧令牌失效）；
 *     明文令牌只在 status 响应出现一次，库里只存 sha256 哈希。
 *     B05-R1（API-05）：成功响应补 `asOf`（job.asOf 快照时点；字段恒在，缺失给 null）与
 *     `expiresAt` 别名（=tokenExpiresAt＝**令牌 15 分钟**），`tokenExpiresAt` 保留兼容。
 *     ⚠️ job 行自身的 `expiresAt` 是 **24h 文件保留**，与响应 `expiresAt` 不是一回事（见 vStatus）。
 *   · download：每次再授权（当前 context 必须是本租户有效 manager）；令牌过期 `TOKEN_EXPIRED`，
 *     重新调 status 取新令牌；响应不含任何公开 URL（永久公开 URL 0 个）。
 * B02-R（R-V21-B02-01）：固定版本边界＋物化完整快照＋真实 XLSX。
 *   · 采集前读 `stat_aggregates` 的 ledgerScopeVersion（所有账目写入口同事务推进）；keyset 分页采集
 *     三类行（已确认/待确认原单/待确认更正），封存事务再次核对范围版本；变化则**有界重试**，仍变化整次拒绝，
 *     绝不返回混合版本；封存快照（文件字节分块）与 job 行同事务写入，写入前不可见。
 *   · 文件字节＝exceljs@4.4.0 真实工作簿（不合成 fileId；无真实 uploadFile 的离线运行以
 *     `storage:'offline-local'`、`fileId:null` 明确标注，不冒充云文件）；真实上传完成才标 succeeded。
 *   · job.asOf＝固定边界时刻；job.expiresAt＝24h 文件保留；响应 tokenExpiresAt/expiresAt＝15 分钟令牌（B05-R1 不变）。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const xlsxExport = require('./lib/xlsx-export');
const exportJobs = require('./lib/export-jobs');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const S = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  books: 'ledger_books',
  jobs: 'export_jobs',
  oil: 'oil_records',
  ledger: 'ledger_entries',
  amendments: 'ledger_amendments',
  aggregates: 'stat_aggregates',
};

const C = {
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  MAX_SCAN_ROWS: 50000,
  BATCH_SIZE: 1000,
  PAGE_SIZE: 500,
  CHUNK_CHARS: 180000,
  MAX_FILE_B64: 7200000,
  SNAPSHOT_ATTEMPTS: 2,
};

const MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  NOT_READY: '导出尚未完成',
  TOKEN_INVALID: '下载授权无效，请刷新后重试',
  TOKEN_EXPIRED: '下载授权已过期，请刷新后重试',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  DATA_SCAN_LIMIT: '数据量超出本版扫描上限',
  SCOPE_CHANGED: '数据正在变更，请稍后重试',
  UPLOAD_FAILED: '文件上传失败，请稍后重试',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

let failNextBatchAt = 0; // 仅 _test：采集分页批次从 1 起，命中即整次失败（不落部分快照）
let batchHook21 = null; // 仅 _test：页间钩子（翻页竞争用例用；生产不设置）

function publicRequestId() {
  return 'lx-' + crypto.randomBytes(8).toString('hex');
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

function pad(value) {
  return String(value).padStart(2, '0');
}

/** 与 ledgerList 同口径的沪时区边界（左闭右开）。 */
function periodRange(periodType, period) {
  if (periodType === 'month') {
    const hit = /^(\d{4})-(\d{2})$/.exec(String(period || ''));
    if (!hit) return null;
    const year = Number(hit[1]);
    const month = Number(hit[2]);
    if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
    return {
      key: year + '-' + pad(month),
      start: Date.UTC(year, month - 1, 1) - 8 * 60 * 60 * 1000,
      end: Date.UTC(year, month, 1) - 8 * 60 * 60 * 1000,
    };
  }
  if (periodType === 'year') {
    const hit = /^(\d{4})$/.exec(String(period || ''));
    if (!hit) return null;
    const year = Number(hit[1]);
    if (year < 2000 || year > 2100) return null;
    return {
      key: String(year),
      start: Date.UTC(year, 0, 1) - 8 * 60 * 60 * 1000,
      end: Date.UTC(year + 1, 0, 1) - 8 * 60 * 60 * 1000,
    };
  }
  return null;
}

function timeOf(value) {
  if (value === undefined || value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function centsOf(row) {
  if (row && row.amountCents !== undefined && row.amountCents !== null && Number.isFinite(Number(row.amountCents))) {
    return Math.round(Number(row.amountCents));
  }
  return Math.round((Number(row && row.amount) || 0) * 100);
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
    return key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

async function resolveBook(tenantId, rawBookId) {
  const bookId = String(rawBookId || '');
  if (!bookId) return null;
  if (bookId === 'work:' + tenantId) {
    const row = await getFirst(S.books, { bookId: bookId, tenantId: tenantId });
    return { bookId: bookId, name: (row && row.name) || '工作账本' };
  }
  const row = await getFirst(S.books, { bookId: bookId, tenantId: tenantId });
  if (!row) return null;
  return { bookId: bookId, name: String(row.name || '') };
}

/** 与 LEDGER21 适配器同源派生（不得漂移）：'ls21_' + sha256(tenantId)[0..40)。 */
function scopeDocId(tenantId) {
  return 'ls21_' + sha256Hex(tenantId).slice(0, 40);
}

async function readScopeVersion(database, tenantId) {
  const res = await (database || db).collection(S.aggregates).doc(scopeDocId(tenantId)).get().catch(function () { return null; });
  return Number(res && res.data && res.data.ledgerScopeVersion) || 0;
}

/** 待确认更正行（草稿 proposed → 工作簿"待确认更正"分区；只读标记，不影响汇总）。 */
function amendmentRow(draft) {
  const source = draft.recordRef && draft.recordRef.source;
  const proposed = draft.proposed || {};
  const isOil = source === 'oil_record';
  const direction = isOil ? 'income' : (proposed.direction === 'expense' ? 'expense' : 'income');
  const amountCents = isOil ? Math.round(Number(proposed.incomeCents) || 0) : Math.round(Number(proposed.amountCents) || 0);
  return {
    id: String((draft.recordRef && draft.recordRef.id) || draft.amendmentId),
    source: source || '',
    source_type: 'amendment',
    direction: direction,
    amountCents: amountCents,
    confirmed: false,
    occurred_at: proposed.occurredAt || (draft.before && draft.before.occurredAt) || null,
    confirmed_at: null,
    store_name_snapshot: '',
    remark: '更正草稿（' + draft.amendmentId + '）：' + String(draft.reason || ''),
    request_id: '',
    linked_main_record_id: String((draft.recordRef && draft.recordRef.id) || ''),
    linked_entry_id: null,
    actual_receipt_cents: 0,
    coupon_amount_cents: isOil ? Math.round(Number(proposed.couponAmountCents) || 0) : 0,
    original_debt_cents: isOil ? Math.round(Number(proposed.debtAmountCents) || 0) : 0,
    amendment_id: draft.amendmentId,
  };
}

/**
 * 固定版本边界采集：keyset（_id 升序）分页读取三类来源；页间可触发 _test 钩子与失败注入；
 * 超 MAX_SCAN_ROWS → null（DATA_SCAN_LIMIT）。调用方必须在采集前后核对 ledgerScopeVersion 同值。
 */
async function collectFixedRows(tenantId, bookId, range, state) {
  async function scan(collectionName, baseWhere) {
    const rows = [];
    let last = '';
    while (true) {
      const where = Object.assign({}, baseWhere);
      if (last) where._id = db.command.gt(last);
      const res = await db.collection(collectionName).where(where).orderBy('_id', 'asc').limit(C.PAGE_SIZE).get();
      const batch = res.data || [];
      rows.push.apply(rows, batch);
      state.batch += 1;
      if (batchHook21) await batchHook21(state.batch);
      if (failNextBatchAt && state.batch === failNextBatchAt) throw new Error('EXPORT_BATCH_FAILED');
      if (rows.length > C.MAX_SCAN_ROWS) return null;
      if (batch.length < C.PAGE_SIZE) return rows;
      const next = String(batch[batch.length - 1]._id);
      if (next <= last) return null;
      last = next;
    }
  }
  const oilRows = await scan(S.oil, { tenant_id: tenantId, deleted: db.command.neq(true) });
  if (oilRows === null) return { error: 'DATA_SCAN_LIMIT' };
  const ledgerRows = await scan(S.ledger, { tenant_id: tenantId, deleted: db.command.neq(true) });
  if (ledgerRows === null) return { error: 'DATA_SCAN_LIMIT' };
  const draftRows = await scan(S.amendments, { tenantId: tenantId, bookId: bookId, status: 'draft' });
  if (draftRows === null) return { error: 'DATA_SCAN_LIMIT' };
  const confirmed = [];
  const pending = [];
  oilRows.forEach(function (record) {
    const ts = timeOf(record.recorded_at);
    if (!(ts >= range.start && ts < range.end)) return;
    if (bookId !== 'work:' + tenantId) return;
    const entry = oilEntryRow(record);
    (entry.confirmed ? confirmed : pending).push(entry);
  });
  ledgerRows.forEach(function (entry) {
    const ts = timeOf(entry.occurred_at);
    if (!(ts >= range.start && ts < range.end)) return;
    const entryBook = entry.bookId ? String(entry.bookId) : 'work:' + tenantId;
    if (entryBook !== bookId) return;
    const row = ledgerEntryRow(entry);
    (row.confirmed ? confirmed : pending).push(row);
  });
  const amendments = [];
  draftRows.forEach(function (draft) {
    const inRange = function (ts) { return ts >= range.start && ts < range.end; };
    const proposedMs = timeOf(draft.proposed && draft.proposed.occurredAt);
    const beforeMs = timeOf(draft.before && draft.before.occurredAt);
    if (!inRange(proposedMs) && !inRange(beforeMs)) return;
    amendments.push(amendmentRow(draft));
  });
  const byTime = function (a, b) { return timeOf(a.occurred_at) - timeOf(b.occurred_at) || (a.id < b.id ? -1 : 1); };
  confirmed.sort(byTime);
  pending.sort(byTime);
  amendments.sort(byTime);
  return { confirmed: confirmed, pending: pending, amendments: amendments };
}

/** 读取已封存文件分块 → base64；缺失/跨租户 → null（不返回部分文件）。 */
async function loadFileBase64(jobId, tenantId, chunkCount) {
  const parts = [];
  for (let i = 0; i < Number(chunkCount || 0); i += 1) {
    const doc = await getDoc(S.jobs, exportJobs.chunkIdOf(jobId, i));
    if (!doc || typeof doc.base64 !== 'string' || String(doc.tenantId) !== String(tenantId) || Number(doc.index) !== i) return null;
    parts.push(doc.base64);
  }
  return parts.length ? parts.join('') : null;
}

function oilEntryRow(record) {
  const paidCents = Math.round((Number(record.paid_amount) || 0) * 100);
  return {
    id: String(record._id),
    source: 'oil_record',
    source_type: 'order',
    direction: 'income',
    amountCents: paidCents,
    confirmed: record.confirmed !== false,
    occurred_at: record.recorded_at,
    confirmed_at: record.confirmed_at || null,
    store_name_snapshot: record.store_name_snapshot || '',
    remark: record.remark || '',
    request_id: record.request_id || '',
    linked_main_record_id: String(record._id),
    linked_entry_id: record.linked_entry_id || null,
    actual_receipt_cents: paidCents,
    coupon_amount_cents: Math.round(Number(record.couponAmountCents) || 0),
    original_debt_cents: Math.round((Number(record.debt_amount) || 0) * 100),
  };
}

function ledgerEntryRow(entry) {
  return {
    id: String(entry._id),
    source: 'ledger_entry',
    source_type: entry.source_type || 'manual',
    direction: entry.direction === 'expense' ? 'expense' : 'income',
    amountCents: centsOf(entry),
    confirmed: entry.confirmed === true,
    occurred_at: entry.occurred_at,
    confirmed_at: entry.confirmed_at || null,
    store_name_snapshot: entry.store_name_snapshot || '',
    remark: entry.remark || '',
    request_id: '',
    linked_main_record_id: entry.linked_main_record_id || null,
    linked_entry_id: entry.linked_entry_id || null,
    actual_receipt_cents: 0,
    coupon_amount_cents: Number(entry.coupon_amount_cents) || (entry.source_type === 'coupon' ? centsOf(entry) : 0),
    original_debt_cents: 0,
  };
}

async function writeFailedJob(jobId, ctx, book, periodType, range, asOfIso, errorCode) {
  const jobRow = exportJobs.buildJobRow({
    jobId: jobId, tenantId: ctx.tenantId, bookId: book.bookId, bookName: book.name,
    periodType: periodType, period: range.key, asOfIso: asOfIso, nowMs: Date.now(), status: 'failed',
    rowCounts: null, totals: null, sha256: '', fileRef: null, error: errorCode,
  });
  await db.collection(S.jobs).doc(jobId).set({ data: jobRow });
  return { contractRevision: '2.1', jobId: jobId, status: 'failed', error: errorCode };
}

async function storeRequestKey(keyId, ctx, clientRequestId, requestHash, response) {
  await db.collection(S.requestKeys).doc(keyId).set({
    data: {
      key: keyId, action: 'ledgerExport.create', tenantId: ctx.tenantId, accountId: ctx.accountId,
      clientRequestId: clientRequestId, requestHash: requestHash, resultData: response,
      createdAt: Date.now(), expiresAt: Date.now() + C.REQUEST_KEY_TTL_MS,
    },
  });
}

/** 真实上传收口：仅实际 uploadFile 返回 fileID 才标 succeeded；失败保留封存快照供同键重试。 */
async function finishUpload(job, ctx, requestId, keyId, requestHash, clientRequestId) {
  if (typeof cloud.uploadFile !== 'function') {
    const failed = { contractRevision: '2.1', jobId: job.jobId, status: 'failed', error: 'UPLOAD_FAILED' };
    await storeRequestKey(keyId, ctx, clientRequestId, requestHash, failed);
    return ok(failed);
  }
  const ref = job.fileRef || {};
  const base64 = await loadFileBase64(job.jobId, ctx.tenantId, ref.chunkCount);
  if (base64 === null) return fail('RETRYABLE', requestId, true);
  try {
    const uploaded = await cloud.uploadFile({
      cloudPath: 'ledger-export/' + ctx.tenantId + '/' + job.jobId + '.xlsx',
      fileContent: Buffer.from(base64, 'base64'),
    });
    const fileId = uploaded && (uploaded.fileID || uploaded.fileId);
    if (!fileId) throw new Error('UPLOAD_NO_FILE_ID');
    await db.collection(S.jobs).doc(job.jobId).update({
      data: {
        status: 'succeeded', uploadState: 'uploaded', updatedAt: Date.now(),
        fileRef: Object.assign({}, ref, { fileId: fileId, storage: 'cloud' }),
      },
    });
    const response = {
      contractRevision: '2.1', jobId: job.jobId, status: 'succeeded', rowCounts: job.rowCounts,
      totals: job.totals, sha256: job.sha256, fileName: ref.fileName, storage: 'cloud',
    };
    await storeRequestKey(keyId, ctx, clientRequestId, requestHash, response);
    return ok(response);
  } catch (uploadError) {
    await db.collection(S.jobs).doc(job.jobId).update({
      data: { status: 'failed', uploadState: 'failed', error: 'UPLOAD_FAILED', updatedAt: Date.now() },
    });
    const failed = { contractRevision: '2.1', jobId: job.jobId, status: 'failed', error: 'UPLOAD_FAILED' };
    await storeRequestKey(keyId, ctx, clientRequestId, requestHash, failed);
    return ok(failed);
  }
}

async function vCreate(event, ctx, requestId) {
  const extra = extraParams(event, ['bookId', 'periodType', 'period', 'includePending', 'clientRequestId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return fail('INVALID_PARAM', requestId, false);
  }
  if (event.includePending !== undefined && event.includePending !== true) {
    return fail('INVALID_PARAM', requestId, false);
  }
  const bookId = String(event.bookId || '');
  if (!bookId) return fail('INVALID_PARAM', requestId, false);
  const periodType = String(event.periodType || '');
  const range = periodRange(periodType, event.period);
  if (!range) return fail('INVALID_PARAM', requestId, false);
  const book = await resolveBook(ctx.tenantId, bookId);
  if (!book) return fail('NOT_FOUND', requestId, false);
  const requestHash = sha256Hex('ledgerExport.create|' + JSON.stringify({
    bookId: book.bookId, periodType: periodType, period: range.key, includePending: true,
  }));
  const keyId = 'rk_' + sha256Hex([ctx.tenantId, ctx.accountId, 'ledgerExport.create', event.clientRequestId].join('|')).slice(0, 40);
  const existingKey = await getDoc(S.requestKeys, keyId);
  if (existingKey && Number(existingKey.expiresAt) > Date.now()) {
    if (String(existingKey.requestHash) !== requestHash) return fail('IDEMPOTENCY_CONFLICT', requestId, false);
    if (existingKey.resultData && existingKey.resultData.status === 'succeeded') {
      return ok(existingKey.resultData);
    }
    // 上一次失败：同 key 重试走重建（恢复不重复行），不返回失败缓存。
  }
  const jobId = exportJobs.buildJobId(ctx.tenantId, book.bookId, periodType, range.key, event.clientRequestId);
  const fileName = 'ledger_' + range.key + '_' + book.bookId.replace(/[^A-Za-z0-9_-]/g, '_') + '.xlsx';
  // 已封存但上传失败的快照：同键只重试上传（快照与旧文件不变），不重扫当前账。
  const priorJob = await getDoc(S.jobs, jobId);
  if (priorJob && priorJob.sealedAt && priorJob.status === 'failed' && priorJob.uploadState === 'failed') {
    return await finishUpload(priorJob, ctx, requestId, keyId, requestHash, event.clientRequestId);
  }
  let response = null;
  let attempt = 0;
  while (attempt < C.SNAPSHOT_ATTEMPTS && !response) {
    attempt += 1;
    const state = { batch: 0 };
    const scopeVersion = await readScopeVersion(db, ctx.tenantId);
    const asOfIso = new Date().toISOString(); // 固定边界：范围版本读取后、任何分页前
    let collected;
    try {
      collected = await collectFixedRows(ctx.tenantId, book.bookId, range, state);
    } catch (batchError) {
      failNextBatchAt = 0;
      const failed = await writeFailedJob(jobId, ctx, book, periodType, range, asOfIso, 'EXPORT_BATCH_FAILED');
      await storeRequestKey(keyId, ctx, event.clientRequestId, requestHash, failed);
      return ok(failed);
    }
    failNextBatchAt = 0;
    if (collected.error) return fail(collected.error, requestId, false);
    let model = null;
    let bytes = null;
    try {
      model = xlsxExport.buildWorkbookModel({
        bookId: book.bookId, bookName: book.name, periodType: periodType, period: range.key,
        asOf: asOfIso, confirmedRows: collected.confirmed, pendingRows: collected.pending, amendmentRows: collected.amendments,
      });
      bytes = await xlsxExport.serializeXlsx(model);
    } catch (xlsxError) {
      const failed = await writeFailedJob(jobId, ctx, book, periodType, range, asOfIso, 'XLSX_FAILED');
      await storeRequestKey(keyId, ctx, event.clientRequestId, requestHash, failed);
      return ok(failed);
    }
    const base64 = bytes.toString('base64');
    if (base64.length > C.MAX_FILE_B64) return fail('DATA_SCAN_LIMIT', requestId, false);
    const fileSha = crypto.createHash('sha256').update(bytes).digest('hex');
    const chunks = exportJobs.splitBase64(base64, C.CHUNK_CHARS);
    const cloudUpload = typeof cloud.uploadFile === 'function';
    const storage = cloudUpload ? 'pending-upload' : 'offline-local';
    let sealedJob = null;
    let scopeChanged = false;
    try {
      await db.runTransaction(async function (tx) {
        const current = await readScopeVersion(tx, ctx.tenantId);
        if (current !== scopeVersion) {
          const conflict = new Error('SCOPE_CHANGED');
          conflict.__scopeChanged = true;
          throw conflict;
        }
        for (let i = 0; i < chunks.length; i += 1) {
          await tx.collection(S.jobs).doc(exportJobs.chunkIdOf(jobId, i)).set({
            data: { jobId: jobId, tenantId: ctx.tenantId, kind: 'export-file-chunk', index: i, base64: chunks[i], createdAt: Date.now() },
          });
        }
        sealedJob = exportJobs.buildJobRow({
          jobId: jobId, tenantId: ctx.tenantId, bookId: book.bookId, bookName: book.name,
          periodType: periodType, period: range.key, asOfIso: asOfIso, nowMs: Date.now(),
          status: cloudUpload ? 'running' : 'succeeded',
          rowCounts: model.rowCounts, totals: model.totals, sha256: fileSha,
          fileRef: { fileId: null, fileName: fileName, storage: storage, bytes: bytes.length, sha256: fileSha, chunkCount: chunks.length, createdAt: asOfIso },
          scopeVersion: scopeVersion, uploadState: cloudUpload ? 'pending' : 'not-uploaded-offline',
        });
        await tx.collection(S.jobs).doc(jobId).set({ data: sealedJob });
      });
    } catch (txError) {
      if (txError && txError.__scopeChanged) scopeChanged = true;
      else throw txError;
    }
    if (scopeChanged) continue; // 有界重试：重新取边界与采集
    if (cloudUpload) {
      return await finishUpload(sealedJob, ctx, requestId, keyId, requestHash, event.clientRequestId);
    }
    response = {
      contractRevision: '2.1', jobId: jobId, status: 'succeeded', rowCounts: model.rowCounts,
      totals: model.totals, sha256: fileSha, fileName: fileName, storage: 'offline-local',
    };
  }
  if (!response) {
    // 有界重试仍遇版本变化：整次拒绝，不返回混合数据（同键可重试）。
    return fail('SCOPE_CHANGED', requestId, true);
  }
  await storeRequestKey(keyId, ctx, event.clientRequestId, requestHash, response);
  return ok(response);
}

/**
 * ⚠️ expiresAt 语义锁定（X 裁定 2026-10-11 / B05-R1），禁止互认：
 *   · job 行的 `expiresAt`（export-jobs.js buildJobRow）＝**文件保留**上限 24 小时（FILE_TTL_MS）；
 *   · 本响应 / API-05 的 `expiresAt`＝**本次下载令牌过期时刻**（TOKEN_TTL_MS＝15 分钟），与 `tokenExpiresAt` 同值。
 *   本函数不得读 `job.expiresAt` 来回答响应 `expiresAt`，两者也不得互换或合并。
 */
async function vStatus(event, ctx, requestId) {
  const extra = extraParams(event, ['jobId']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const jobId = String(event.jobId || '');
  if (!jobId) return fail('INVALID_PARAM', requestId, false);
  const job = await getDoc(S.jobs, jobId);
  if (!job || String(job.tenantId) !== ctx.tenantId) return fail('NOT_FOUND', requestId, false);
  if (job.status !== 'succeeded') {
    // 非成功（queued/running/failed）：契约只约束成功响应，不投影 asOf/expiresAt（保持原样）。
    return ok({ jobId: jobId, status: job.status, error: job.error || null, rowCounts: job.rowCounts || null });
  }
  const token = exportJobs.newToken();
  const tokenExpiresAt = Date.now() + exportJobs.TOKEN_TTL_MS;
  await db.collection(S.jobs).doc(jobId).update({
    data: { downloadTokenHash: token.hash, tokenExpiresAt: tokenExpiresAt, updatedAt: Date.now() },
  });
  const tokenExpiresIso = new Date(tokenExpiresAt).toISOString();
  return ok({
    contractRevision: '2.1',
    jobId: jobId,
    status: 'succeeded',
    fileName: job.fileRef && job.fileRef.fileName,
    fileId: job.fileRef && job.fileRef.fileId,
    storage: (job.fileRef && job.fileRef.storage) || 'cloud',
    uploadState: job.uploadState || '',
    rowCounts: job.rowCounts,
    totals: job.totals,
    sha256: job.sha256,
    downloadToken: token.token,
    // 旧字段保留（A05 端 `tokenExpiresAt || expiresAt` 兼容）。
    tokenExpiresAt: tokenExpiresIso,
    // API-05 别名：＝令牌过期（15 分钟）；**不是** job 行的 24h 文件保留。
    expiresAt: tokenExpiresIso,
    // 快照时点：vCreate 写入 job 文档的 `asOf`（buildJobRow 入参名 asOfIso）；字段恒在，缺失给 null，不读当前时间伪造。
    asOf: (job.asOf === undefined || job.asOf === null || job.asOf === '') ? null : String(job.asOf),
  });
}

async function vDownload(event, ctx, requestId) {
  const extra = extraParams(event, ['jobId', 'downloadToken']);
  if (extra.length) return fail('INVALID_PARAM', requestId, false);
  const jobId = String(event.jobId || '');
  const token = String(event.downloadToken || '');
  if (!jobId || !token) return fail('INVALID_PARAM', requestId, false);
  const job = await getDoc(S.jobs, jobId);
  if (!job || String(job.tenantId) !== ctx.tenantId) return fail('NOT_FOUND', requestId, false);
  if (job.status !== 'succeeded') return fail('NOT_READY', requestId, false);
  const tokenHash = sha256Hex(token);
  if (!job.downloadTokenHash || String(job.downloadTokenHash) !== tokenHash) {
    return fail('TOKEN_INVALID', requestId, false);
  }
  if (Number(job.tokenExpiresAt) <= Date.now()) return fail('TOKEN_EXPIRED', requestId, false);
  const ref = job.fileRef || {};
  let contentBase64 = null;
  if (ref.storage === 'cloud') {
    if (typeof cloud.downloadFile !== 'function') return fail('RETRYABLE', requestId, true);
    const downloaded = await cloud.downloadFile({ fileID: ref.fileId }).catch(function () { return null; });
    const content = downloaded && downloaded.fileContent;
    if (!content) return fail('RETRYABLE', requestId, true);
    contentBase64 = Buffer.from(content).toString('base64');
  } else {
    contentBase64 = await loadFileBase64(jobId, ctx.tenantId, Number(ref.chunkCount) || 0);
    if (contentBase64 === null) return fail('RETRYABLE', requestId, true);
  }
  return ok({
    contractRevision: '2.1',
    jobId: jobId,
    fileName: ref.fileName,
    fileId: ref.fileId || null,
    storage: ref.storage || 'cloud',
    rowCounts: job.rowCounts,
    totals: job.totals,
    sha256: job.sha256,
    contentBase64: contentBase64,
  });
}

exports.main = async function (event = {}) {
  const gate = migrationGate.guard('ledgerExport', event);
  if (gate) return gate;
  const requestId = publicRequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < C.RESERVED.length; i += 1) {
      if (event[C.RESERVED[i]] !== undefined) return fail('INVALID_PARAM', requestId, false);
    }
    const action = String(event.action || '');
    if (['create', 'status', 'download'].indexOf(action) === -1) return fail('INVALID_PARAM', requestId, false);
    const loaded = await loadContext(event.contextToken);
    if (loaded.error) return fail(loaded.error, requestId, false);
    const ctx = managerOf(loaded);
    if (!ctx) return fail('FORBIDDEN', requestId, false);
    if (action === 'create') return await vCreate(event, ctx, requestId);
    if (action === 'status') return await vStatus(event, ctx, requestId);
    return await vDownload(event, ctx, requestId);
  } catch (err) {
    console.error('[ledgerExport] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail('RETRYABLE', requestId, true);
  }
};

// 测试专用缝（生产不调用）。
exports._test = {
  failNextBatch: function (n) {
    failNextBatchAt = Number(n) || 1;
  },
  clearFailure: function () {
    failNextBatchAt = 0;
  },
  betweenBatches: function (fn) {
    batchHook21 = typeof fn === 'function' ? fn : null;
  },
  clearBetweenBatches: function () {
    batchHook21 = null;
  },
  expireJobToken: async function (jobId) {
    await db.collection(S.jobs).doc(String(jobId)).update({ data: { tokenExpiresAt: Date.now() - 1 } });
  },
  constants: {
    tokenTtlMs: exportJobs.TOKEN_TTL_MS,
    fileTtlMs: exportJobs.FILE_TTL_MS,
    jobRetentionMs: exportJobs.JOB_RETENTION_MS,
    batchSize: C.BATCH_SIZE,
    maxScanRows: C.MAX_SCAN_ROWS,
    pageSize: C.PAGE_SIZE,
    chunkChars: C.CHUNK_CHARS,
    maxFileB64: C.MAX_FILE_B64,
    snapshotAttempts: C.SNAPSHOT_ATTEMPTS,
  },
};
