/**
 * aggregation-v2 —— B08 统计 V2 版本化聚合纯函数。
 *
 * 冻结口径（receipt-B08-start D3/D4/D5＋addendum 裁定 1；API-06）：
 *   · 版本化聚合：`stat_aggregates` meta 行承载 {aggregationVersion, sourceDigest, computedAtMs, payload}；
 *     源摘要（oil/ledger/users 三集合稳定拼接 hash）变化 → 失效重建（版本+1）；
 *     摘要不变且窗口内 → 复用（reuse）；窗口过期但摘要不变 → 刷新 computedAtMs（refresh，不重写桶）；
 *   · 有界扫描：重建读源的显式预算 SCAN_BUDGET（不得无界；超出 → AGGREGATION_INCOMPLETE，不返 partial）；
 *   · 时间桶：月 28/29/31、年 12；过去 0、未来 null、当前 partial=true（桶状态由调用方按 asOf 判定）。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const V2 = {
  SCAN_BUDGET: 20000,      // 重建扫描显式上界（CAP-01：5001/10001 完整；超限=AGGREGATION_INCOMPLETE）
  CACHE_TTL_MS: 60000,     // 聚合复用窗口（版本化聚合命中判定）
  AGGREGATION_VERSION: 2,  // 契约版本（响应 aggregationVersion 内的契约号之一）
  SOURCE_DIGEST_FIELDS: {
    oil: ['_id', 'paid_amount', 'debt_amount', 'couponAmountCents', 'amount', 'recorded_at', 'confirmed', 'deleted'],
    ledger: ['_id', 'direction', 'amount', 'amountCents', 'occurred_at', 'source_type', 'category_key', 'confirmed', 'deleted', 'bookId'],
    users: ['_id', 'assignedSalesId', 'debt_settled_total', 'deleted', 'is_active', 'created_at', 'role'],
  },
};

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function fieldText(value) {
  if (value === undefined || value === null) return '';
  if (value instanceof Date) return String(value.getTime());
  if (typeof value === 'object') {
    if (value.__serverDate === true) return 'serverDate';
    return JSON.stringify(value);
  }
  return String(value);
}

/** 单集合稳定摘要：按 _id 排序、固定字段顺序拼接（任何行任何关键字段变化 → digest 变化）。 */
function digestOfCollection(rows, fields) {
  const lines = (rows || []).map(function (row) {
    return fields.map(function (f) { return fieldText(row[f]); }).join('|');
  });
  lines.sort();
  return sha256(lines.join('\n'));
}

/** 三集合源摘要；all 为三者的组合摘要（meta.sourceDigest 存 all）。 */
function sourceDigest(input) {
  const oil = digestOfCollection(input.oilRows, V2.SOURCE_DIGEST_FIELDS.oil);
  const ledger = digestOfCollection(input.ledgerRows, V2.SOURCE_DIGEST_FIELDS.ledger);
  const users = digestOfCollection(input.userRows, V2.SOURCE_DIGEST_FIELDS.users);
  return { oil: oil, ledger: ledger, users: users, all: sha256([oil, ledger, users].join('|')) };
}

/**
 * 版本决策：
 *   rebuild —— meta 缺失/摘要变化/版本不一致 → 重扫重算并覆盖（version=旧+1）；
 *   refresh —— 摘要一致但 computedAtMs 超出复用窗口 → 重扫（校验）后仅刷 computedAtMs；
 *   reuse   —— 摘要一致且在窗口内 → 直接用 meta.payload，不重扫。
 */
function decideVersion(meta, digestAll, nowMs) {
  const version = Number(meta && meta.aggregationVersion) || 0;
  const versionConsistent = !meta || !meta.payload ||
    Number(meta.payload.version) === version;
  if (!meta || String(meta.sourceDigest || '') !== String(digestAll) || !versionConsistent) {
    return { mode: 'rebuild', version: version + 1, changed: true };
  }
  if ((Number(nowMs) - Number(meta.computedAtMs || 0)) > V2.CACHE_TTL_MS) {
    return { mode: 'refresh', version: version, changed: false };
  }
  return { mode: 'reuse', version: version, changed: false };
}

/** meta 行（stat_aggregates；_id=agg:<tenant>:<book>:<periodType>:<period>）。 */
function metaIdOf(tenantId, bookId, periodType, period) {
  return 'agg:' + String(tenantId) + ':' + String(bookId) + ':' + String(periodType) + ':' + String(period);
}

function buildMetaRow(input) {
  return {
    tenantId: String(input.tenantId),
    bookId: String(input.bookId),
    periodType: String(input.periodType),
    period: String(input.period),
    aggregationVersion: Number(input.version),
    sourceDigest: String(input.digest),
    computedAtMs: Number(input.computedAtMs),
    asOf: Number(input.asOf),
    payload: input.payload, // 桶数据＋合计＋贡献摘要（客户级行见 customer-contributions.js）
  };
}

/** 桶状态：过去/当前/未来（CAP/CHART 口径：过去 0、未来 null、当前 partial=true）。 */
function bucketStateV2(bucket, asOf) {
  const occurred = bucket.startMs <= Number(asOf);
  return { occurred: occurred, partial: occurred && Number(asOf) < bucket.endMs };
}

module.exports = {
  V2: V2,
  sha256: sha256,
  sourceDigest: sourceDigest,
  decideVersion: decideVersion,
  metaIdOf: metaIdOf,
  buildMetaRow: buildMetaRow,
  bucketStateV2: bucketStateV2,
};
