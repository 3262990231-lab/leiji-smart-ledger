/**
 * export-jobs —— B05/B02 导出任务（export_jobs 行构造/令牌/状态/不可变文件分块）。
 *
 * 冻结口径（receipt-B05-start-addendum 裁定 5 / API-05）：
 *   · job 字段：{jobId,tenantId,bookId,periodType,period,asOf,status,rowCounts,totals,sha256,
 *     fileRef,downloadTokenHash,tokenExpiresAt,expiresAt(=24h),createdAt,updatedAt,error}；
 *   · 只存 downloadTokenHash；明文令牌只在 status 响应出现一次；status 刷新令牌时旧令牌立即失效（单活）；
 *   · 令牌 15 分钟；文件保留上限 24h；job 行保留期 7 天（清理策略随实现提交，部署前 X 冻结）。
 * B02 增补（R-V21-B02-01）：
 *   · 固定版本边界＋物化快照：`scopeVersion` 记录采集前的 ledgerScopeVersion；
 *     文件字节以 base64 分块写入 `${jobId}:f<i>`（封存事务内与 job 行同事务写入，封存前不可见）；
 *   · `uploadState`：pending/uploaded/failed/not-uploaded-offline（无真实 uploadFile 的离线替身明确标注）；
 *   · `asOf`/`expiresAt`/`tokenExpiresAt` 语义与 B05-R1 一致，不改。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const TOKEN_TTL_MS = 15 * 60 * 1000;
const FILE_TTL_MS = 24 * 60 * 60 * 1000;
const JOB_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function buildJobId(tenantId, bookId, periodType, period, clientRequestId) {
  return 'job_' + sha256([tenantId, bookId, periodType, period, clientRequestId].join('|')).slice(0, 32);
}

function newToken() {
  const token = 'dl_' + crypto.randomBytes(24).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return { token: token, hash: sha256(token) };
}

function buildJobRow(input) {
  const now = Number(input.nowMs);
  return {
    jobId: String(input.jobId),
    tenantId: String(input.tenantId),
    bookId: String(input.bookId),
    bookName: String(input.bookName || ''),
    periodType: String(input.periodType),
    period: String(input.period),
    startDate: input.startDate ? String(input.startDate) : '',
    endDate: input.endDate ? String(input.endDate) : '',
    rangeDays: Number(input.rangeDays) || 0,
    includeImages: input.includeImages === true,
    asOf: String(input.asOfIso),
    status: String(input.status || 'succeeded'),
    rowCounts: input.rowCounts,
    totals: input.totals,
    sha256: String(input.sha256 || ''),
    fileRef: input.fileRef || null,
    scopeVersion: Number(input.scopeVersion) || 0,
    uploadState: String(input.uploadState || 'none'),
    sealedAt: now,
    downloadTokenHash: null,
    tokenExpiresAt: 0,
    expiresAt: now + FILE_TTL_MS,
    createdAt: now,
    updatedAt: now,
    error: input.error || null,
  };
}

/** 文件分块文档定位键：`${jobId}:f<i>`（与 job 行同集合、同租户；封存事务内写入）。 */
function chunkIdOf(jobId, index) {
  return String(jobId) + ':f' + String(index);
}

/** base64 定长切块（按字符切，拼接后逐字节还原）。 */
function splitBase64(base64, chunkChars) {
  const size = Math.max(1, Number(chunkChars) || 0);
  const out = [];
  for (let i = 0; i < base64.length; i += size) out.push(base64.slice(i, i + size));
  return out.length ? out : [''];
}

module.exports = {
  TOKEN_TTL_MS: TOKEN_TTL_MS,
  FILE_TTL_MS: FILE_TTL_MS,
  JOB_RETENTION_MS: JOB_RETENTION_MS,
  sha256: sha256,
  buildJobId: buildJobId,
  newToken: newToken,
  buildJobRow: buildJobRow,
  chunkIdOf: chunkIdOf,
  splitBase64: splitBase64,
};
