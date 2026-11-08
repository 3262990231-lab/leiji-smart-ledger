/**
 * lifecycle —— B06 电子券生命周期纯函数（状态机/四态读模型/释放目标/ID/事件键/批次形态）。
 *
 * 冻结口径（receipt-B06-start D2—D8＋addendum 1—5；API-04 / DEV-04）：
 *   · couponId＝'c_'+sha256(tenantId|batchId|customerId).slice(0,32)（每批次每客户天然 1 张）；
 *   · 四态：available / reserved / redeemed / expired（redeemed 由 B07 写入，本包只读）；
 *   · **reserved 不因时钟过期中断同订单核对**（stateOf 对 reserved 不看时钟）；
 *   · 释放目标：validUntilExclusive > now → available，否则 expired；
 *   · 事件幂等键＝'coupon_events:'+couponId+':'+eventType+':'+(version|orderId)，append-only；
 *   · batch.jobStatus＝{state,succeeded,failed,pending,errors≤100,errorsTruncated}。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const STATE = {
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  REDEEMED: 'redeemed',
  EXPIRED: 'expired',
};

const EVENT = {
  ISSUED: 'issued',
  RESERVED: 'reserved',
  RELEASED: 'released',
  EXPIRED: 'expired',
};

const ERRORS_MAX = 100;

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function couponIdOf(tenantId, batchId, customerId) {
  return 'c_' + sha256([tenantId, batchId, customerId].join('|')).slice(0, 32);
}

function batchIdOf(tenantId, accountId, clientRequestId) {
  return 'b_' + sha256([tenantId, accountId, clientRequestId].join('|')).slice(0, 24);
}

function eventKeyOf(couponId, eventType, discriminator) {
  return 'coupon_events:' + couponId + ':' + eventType + ':' + String(discriminator);
}

function timeOf(value) {
  if (value === undefined || value === null || value === '') return 0;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** 四态读模型：reserved/redeemed 优先；available 才看时钟（reserved 不被过期中断）。 */
function stateOf(coupon, now) {
  if (!coupon) return null;
  if (coupon.status === STATE.REDEEMED) return STATE.REDEEMED;
  if (coupon.status === STATE.RESERVED) return STATE.RESERVED;
  if (coupon.status === STATE.EXPIRED) return STATE.EXPIRED;
  const until = timeOf(coupon.validUntilExclusive);
  if (until && Number(now) >= until) return STATE.EXPIRED;
  return STATE.AVAILABLE;
}

/** 释放目标：未过期回 available；已过期回 expired。 */
function releaseTarget(coupon, now) {
  const until = timeOf(coupon && coupon.validUntilExclusive);
  if (until && Number(now) >= until) return STATE.EXPIRED;
  return STATE.AVAILABLE;
}

/** 可预留判据：仅 available（时钟有效期内）。 */
function canReserve(coupon, now) {
  return stateOf(coupon, now) === STATE.AVAILABLE;
}

/** 可被选择（下单）判据：仅 available；核销态不可再选。 */
function isSelectable(coupon, now) {
  return stateOf(coupon, now) === STATE.AVAILABLE;
}

/** 面额校验：整数分、>0。 */
function validFaceValue(value) {
  const cents = Number(value);
  return Number.isInteger(cents) && cents > 0 ? cents : null;
}

/** 期限校验：validFrom < validUntilExclusive（毫秒）。 */
function validWindow(validFrom, validUntilExclusive) {
  const from = timeOf(validFrom);
  const until = timeOf(validUntilExclusive);
  if (!from || !until || !(from < until)) return null;
  return { from: from, until: until };
}

function buildCouponRow(input) {
  return {
    couponId: String(input.couponId),
    batchId: String(input.batchId),
    tenantId: String(input.tenantId),
    customerId: String(input.customerId),
    faceValueCents: Number(input.faceValueCents),
    validFrom: String(input.validFromIso),
    validUntilExclusive: String(input.validUntilExclusiveIso),
    status: STATE.AVAILABLE,
    reservedOrderId: null,
    reservedAt: null,
    redeemedAt: null,
    version: 1,
    createdAt: String(input.nowIso),
    updatedAt: String(input.nowIso),
  };
}

function buildEventRow(input) {
  return {
    tenantId: String(input.tenantId),
    couponId: String(input.couponId),
    orderId: input.orderId ? String(input.orderId) : null,
    eventType: String(input.eventType),
    actorAccountId: String(input.actorAccountId || ''),
    at: String(input.nowIso),
    idempotencyKey: eventKeyOf(input.couponId, input.eventType, input.discriminator),
  };
}

/** jobStatus：errors ≤100，超出 errorsTruncated:true（计数全量）。 */
function buildJobStatus(succeeded, failed, pending, errors) {
  const list = Array.isArray(errors) ? errors : [];
  const state = succeeded > 0 && failed > 0 ? 'partial'
    : (succeeded > 0 ? 'succeeded' : (failed > 0 ? 'failed' : 'succeeded'));
  return {
    state: pending > 0 ? 'running' : state,
    succeeded: Number(succeeded) || 0,
    failed: Number(failed) || 0,
    pending: Number(pending) || 0,
    errors: list.slice(0, ERRORS_MAX),
    errorsTruncated: list.length > ERRORS_MAX,
  };
}

module.exports = {
  STATE: STATE,
  EVENT: EVENT,
  ERRORS_MAX: ERRORS_MAX,
  sha256: sha256,
  couponIdOf: couponIdOf,
  batchIdOf: batchIdOf,
  eventKeyOf: eventKeyOf,
  timeOf: timeOf,
  stateOf: stateOf,
  releaseTarget: releaseTarget,
  canReserve: canReserve,
  isSelectable: isSelectable,
  validFaceValue: validFaceValue,
  validWindow: validWindow,
  buildCouponRow: buildCouponRow,
  buildEventRow: buildEventRow,
  buildJobStatus: buildJobStatus,
};
