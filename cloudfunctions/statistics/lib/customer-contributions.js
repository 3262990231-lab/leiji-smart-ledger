/**
 * customer-contributions —— B08 客户级贡献纯函数（customer_contributions 行＋排行输入＋去重人数）。
 *
 * 冻结口径（receipt-B08-start D2/D4；API-06/CUS-02）：
 *   · 消费＝实收＋原始欠款＋券抵扣（DEV-03）；入账＝实收＋券；券支出在账本侧单列；
 *   · 人数一律**稳定客户身份去重**（同秒注册不合并、同名不合并）；
 *   · 贡献行 _id=cc:<tenant>:<book>:<periodType>:<period>:<identity>（租户+账本+期间+客户唯一）。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

/** 累计客户级贡献：orders 为已解析订单（cents=paid+debt+coupon）。 */
function accumulate(orders) {
  const map = new Map();
  (orders || []).forEach(function (order) {
    const identity = String(order.identity);
    let row = map.get(identity);
    if (!row) {
      row = {
        identity: identity,
        consumptionCents: 0,
        actualReceiptsCents: 0,
        originalDebtCents: 0,
        couponCents: 0,
        orderCount: 0,
        volumeMilli: 0,
      };
      map.set(identity, row);
    }
    row.consumptionCents += Number(order.cents) || 0;
    row.actualReceiptsCents += Number(order.paid) || 0;
    row.originalDebtCents += Number(order.debt) || 0;
    row.couponCents += Number(order.coupon) || 0;
    row.orderCount += 1;
    row.volumeMilli += Number(order.milli) || 0;
  });
  return map;
}

function contributionIdOf(tenantId, bookId, periodType, period, identity) {
  return 'cc:' + String(tenantId) + ':' + String(bookId) + ':' + String(periodType) + ':' +
    String(period) + ':' + String(identity);
}

/** 客户贡献行（重建时按租户+账本+期间写入/覆盖）。 */
function buildContributionRows(map, meta) {
  const rows = [];
  map.forEach(function (row) {
    rows.push({
      tenantId: String(meta.tenantId),
      bookId: String(meta.bookId),
      periodType: String(meta.periodType),
      period: String(meta.period),
      aggregationVersion: Number(meta.version),
      customerId: row.identity,
      consumptionCents: row.consumptionCents,
      actualReceiptsCents: row.actualReceiptsCents,
      originalDebtCents: row.originalDebtCents,
      couponCents: row.couponCents,
      orderCount: row.orderCount,
      volumeMilli: row.volumeMilli,
      computedAtMs: Number(meta.computedAtMs),
    });
  });
  rows.sort(function (a, b) { return a.customerId < b.customerId ? -1 : a.customerId > b.customerId ? 1 : 0; });
  return rows;
}

/** 排行：消费降序＋内部身份升序（稳定；同名不合并）。 */
function rankingRowsOf(map) {
  const rows = Array.from(map.values());
  rows.sort(function (a, b) {
    if (b.consumptionCents !== a.consumptionCents) return b.consumptionCents - a.consumptionCents;
    return a.identity < b.identity ? -1 : a.identity > b.identity ? 1 : 0;
  });
  return rows;
}

/** 去重消费人数（Set 大小；不是日数之和、不按名字合并）。 */
function uniqueConsumerCount(orders) {
  const set = new Set();
  (orders || []).forEach(function (order) { set.add(String(order.identity)); });
  return set.size;
}

module.exports = {
  accumulate: accumulate,
  contributionIdOf: contributionIdOf,
  buildContributionRows: buildContributionRows,
  rankingRowsOf: rankingRowsOf,
  uniqueConsumerCount: uniqueConsumerCount,
};
