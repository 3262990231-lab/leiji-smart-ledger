'use strict';

const DAY_MS = 24 * 60 * 60 * 1000;
const SAMPLE_SIZE = 5;

function recordTime(row) {
  const value = row && (row.recorded_at || row.occurred_at || row.created_at);
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

function litresOf(row) {
  const raw = row && (row.actualLitres !== undefined && row.actualLitres !== null
    ? row.actualLitres : row.amount);
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function estimate(records, nowMs, warnPercent) {
  const now = Number(nowMs) || Date.now();
  const threshold = Number(warnPercent) >= 0 ? Number(warnPercent) : 20;
  const valid = (Array.isArray(records) ? records : []).filter(function (row) {
    return row && row.deleted !== true && row.confirmed !== false &&
      recordTime(row) > 0 && litresOf(row) > 0;
  }).sort(function (a, b) { return recordTime(a) - recordTime(b); });
  const latestFive = valid.slice(-SAMPLE_SIZE);
  if (latestFive.length < SAMPLE_SIZE) {
    return {
      eligible: false,
      sampleSize: latestFive.length,
      requiredSampleSize: SAMPLE_SIZE,
      reason: 'NEED_FIVE_ORDERS',
      warnPercent: threshold,
      base: null,
    };
  }
  const firstAt = recordTime(latestFive[0]);
  const latestAt = recordTime(latestFive[SAMPLE_SIZE - 1]);
  const elapsedDays = (latestAt - firstAt) / DAY_MS;
  if (!(elapsedDays > 0)) {
    return {
      eligible: false,
      sampleSize: SAMPLE_SIZE,
      requiredSampleSize: SAMPLE_SIZE,
      reason: 'INSUFFICIENT_TIME',
      warnPercent: threshold,
      base: null,
    };
  }
  const capacityLitres = Math.max.apply(null, latestFive.map(litresOf));
  const consumedBetweenOrders = latestFive.slice(1).reduce(function (sum, row) {
    return sum + litresOf(row);
  }, 0);
  const avgDailyLitres = consumedBetweenOrders / elapsedDays;
  const daysSinceLatest = Math.max(0, (now - latestAt) / DAY_MS);
  const remainingLitres = Math.max(0, Math.min(capacityLitres,
    capacityLitres - avgDailyLitres * daysSinceLatest));
  const remainPercent = Math.max(0, Math.min(100, Math.round(remainingLitres / capacityLitres * 100)));
  const latestOrderId = String(latestFive[SAMPLE_SIZE - 1]._id || '');
  return {
    eligible: true,
    sampleSize: SAMPLE_SIZE,
    requiredSampleSize: SAMPLE_SIZE,
    reason: null,
    capacityLitres: Math.round(capacityLitres * 100) / 100,
    avgDailyLitres: Math.round(avgDailyLitres * 100) / 100,
    remainingLitres: Math.round(remainingLitres * 100) / 100,
    remainPercent: remainPercent,
    shouldRemind: remainPercent <= threshold,
    warnPercent: threshold,
    latestOrderId: latestOrderId,
    latestOrderAt: new Date(latestAt).toISOString(),
    eligibleAt: new Date(latestAt).toISOString(),
    promptAt: new Date(latestAt + 14 * DAY_MS).toISOString(),
    asOf: new Date(now).toISOString(),
  };
}

module.exports = {
  DAY_MS: DAY_MS,
  SAMPLE_SIZE: SAMPLE_SIZE,
  estimate: estimate,
  recordTime: recordTime,
  litresOf: litresOf,
};
