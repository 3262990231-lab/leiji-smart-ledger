'use strict';

const DAY_MS = 24 * 60 * 60 * 1000;
const PLANS = Object.freeze({
  premium: Object.freeze({ planCode: 'premium', planName: '尊贵会员', priceCents: 5000, durationDays: 30, memberLimit: 100 }),
  supreme: Object.freeze({ planCode: 'supreme', planName: '至尊会员', priceCents: 10000, durationDays: 30, memberLimit: 1000 }),
});

function error(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

function planOf(planCode) {
  return PLANS[String(planCode || '')] || null;
}

function applyMembershipToSubscription(subscription, order, nowMs) {
  if (!subscription) throw error('SUBSCRIPTION_NOT_FOUND');
  const plan = planOf(order && order.planCode);
  if (!plan || Number(order.amountCents) !== plan.priceCents ||
      String(order.purpose || '') !== 'membership_' + plan.planCode) {
    throw error('ORDER_PLAN_MISMATCH');
  }
  const now = Number(nowMs);
  const activeCount = Number.isSafeInteger(subscription.activeMemberCount) && subscription.activeMemberCount >= 0
    ? subscription.activeMemberCount : 0;
  if (activeCount > plan.memberLimit) throw error('PLAN_CAPACITY_TOO_LOW');
  const currentCode = String(subscription.planCode || 'free');
  const currentEnd = Number(subscription.periodEndAt) || 0;
  const currentPaidActive = currentCode !== 'free' && currentEnd > now;
  const extensionBase = currentPaidActive ? currentEnd : now;
  return {
    tenantId: String(subscription.tenantId || ''),
    planCode: plan.planCode,
    planName: plan.planName,
    priceCents: plan.priceCents,
    durationDays: plan.durationDays,
    memberLimit: plan.memberLimit,
    activeMemberCount: activeCount,
    usageVersion: Math.max(1, Number(subscription.usageVersion) || 1) + 1,
    status: 'active',
    periodStartAt: now,
    periodEndAt: extensionBase + plan.durationDays * DAY_MS,
    version: Math.max(1, Number(subscription.version) || 1) + 1,
    previousPlanCode: currentCode,
    lastOrderId: String(order._id || order.orderId || ''),
    lastPaidAt: now,
    createdAt: Number(subscription.createdAt) || now,
    updatedAt: now,
  };
}

module.exports = {
  PLANS: PLANS,
  planOf: planOf,
  applyMembershipToSubscription: applyMembershipToSubscription,
};
