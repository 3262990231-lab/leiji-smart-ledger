/**
 * JADE-V2-B08 聚合重建干跑（dry-run）——只做内存模型，不触数据库。
 *
 * 证明：
 *   1) 五类写动作（确认/软删/回款/券支出/转交）都会改变源摘要 → 触发失效重建（版本+1）；
 *   2) 重建产出的客户贡献合计与源行全量独立复算误差 = 0 分；
 *   3) 计划写入 = stat_aggregates 1 行 + customer_contributions N 行（本干跑只打印计划）；
 *   4) writeOperations = 0（本进程不 require mock、不调用 db）。
 *
 * USAGE: node tools/jade-v2-aggregation-dryrun.js
 */

'use strict';

const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const agg = require(path.join(ROOT, 'cloudfunctions', 'statistics', 'lib', 'aggregation-v2.js'));
const cc = require(path.join(ROOT, 'cloudfunctions', 'statistics', 'lib', 'customer-contributions.js'));

const NOW = 1791604800000;

function clone(rows) {
  return (rows || []).map(function (row) { return Object.assign({}, row); });
}

function baseSources() {
  return {
    oilRows: [
      {
        _id: 'o1', user_openid: 'openid-a', tenant_id: 'leicheng', paid_amount: 500, debt_amount: 100,
        couponAmountCents: 10000, amount: 80, confirmed: true, deleted: false,
        operator_openid: 'openid-staff', request_id: 'rp1', recorded_at: new Date(NOW),
      },
      {
        _id: 'o2', user_openid: 'openid-b', tenant_id: 'leicheng', paid_amount: 200, debt_amount: 0,
        couponAmountCents: 0, amount: 80, confirmed: false, deleted: false,
        operator_openid: 'openid-staff', request_id: 'rp2', recorded_at: new Date(NOW),
      },
    ],
    ledgerRows: [
      {
        _id: 'l1', tenant_id: 'leicheng', direction: 'expense', amount: 100, amountCents: 10000,
        occurred_at: new Date(NOW), source_type: 'coupon', category_key: 'coupon', confirmed: true, deleted: false,
      },
    ],
    userRows: [
      { _id: 'cust-a', _openid: 'openid-a', tenant_id: 'leicheng', role: 'user', deleted: false, assignedSalesId: 'mem-sales-a' },
      { _id: 'cust-b', _openid: 'openid-b', tenant_id: 'leicheng', role: 'user', deleted: false, assignedSalesId: 'mem-sales-b' },
    ],
  };
}

function rebuildOf(sources) {
  const orders = [];
  sources.oilRows.forEach(function (row) {
    if (row.confirmed === false || row.deleted === true) return;
    const paid = Math.round(Number(row.paid_amount) * 100);
    const debt = Math.round(Number(row.debt_amount) * 100);
    const coupon = Number(row.couponAmountCents) || 0;
    orders.push({ identity: row.user_openid, paid: paid, debt: debt, coupon: coupon, cents: paid + debt + coupon, milli: 8000 });
  });
  const map = cc.accumulate(orders);
  const rows = cc.buildContributionRows(map, {
    tenantId: 'leicheng', bookId: 'work:leicheng', periodType: 'month', period: '2026-10',
    version: 2, computedAtMs: NOW,
  });
  // 独立复算（不经过 accumulate）：直接对源行求和消费
  const expected = sources.oilRows.reduce(function (sum, row) {
    if (row.confirmed === false || row.deleted === true) return sum;
    return sum + Math.round(Number(row.paid_amount) * 100) + Math.round(Number(row.debt_amount) * 100) +
      (Number(row.couponAmountCents) || 0);
  }, 0);
  const actual = Array.from(map.values()).reduce(function (sum, row) { return sum + row.consumptionCents; }, 0);
  return { rows: rows, expectedCents: expected, actualCents: actual, diffCents: expected - actual };
}

function scenario(name, mutate) {
  const before = baseSources();
  const after = mutate(baseSources());
  const digestBefore = agg.sourceDigest(before);
  const digestAfter = agg.sourceDigest(after);
  const meta = {
    aggregationVersion: 1, sourceDigest: digestBefore.all, computedAtMs: NOW,
    payload: { version: 1 },
  };
  const decision = agg.decideVersion(meta, digestAfter.all, NOW + 1);
  const rebuilt = rebuildOf(after);
  return {
    name: name,
    digestChanged: digestBefore.all !== digestAfter.all,
    mode: decision.mode,
    version: decision.version,
    plannedMetaWrites: decision.mode === 'rebuild' ? 1 : 0,
    plannedContributionWrites: rebuilt.rows.length,
    diffCents: rebuilt.diffCents,
  };
}

function main() {
  const changeScenarios = [
    scenario('confirm', function (s) { s.oilRows[1].confirmed = true; return s; }),
    scenario('softDelete', function (s) { s.oilRows[1].deleted = true; return s; }),
    scenario('repayment', function (s) {
      s.ledgerRows = s.ledgerRows.concat([{
        _id: 'l2', tenant_id: 'leicheng', direction: 'income', amount: 100, amountCents: 10000,
        occurred_at: new Date(NOW), source_type: 'debt_settlement', category_key: 'debt_settlement',
        confirmed: true, deleted: false,
      }]);
      return s;
    }),
    scenario('couponExpense', function (s) {
      s.ledgerRows = s.ledgerRows.concat([{
        _id: 'l3', tenant_id: 'leicheng', direction: 'expense', amount: 10, amountCents: 1000,
        occurred_at: new Date(NOW), source_type: 'coupon', category_key: 'coupon',
        confirmed: true, deleted: false,
      }]);
      return s;
    }),
    scenario('transfer', function (s) { s.userRows[0].assignedSalesId = 'mem-sales-b'; return s; }),
  ];

  let allPass = true;
  console.log('# JADE-V2-B08 聚合重建干跑（内存模型；不触数据库）');
  console.log('fixture=synthetic sourceRows=' +
    (baseSources().oilRows.length + baseSources().ledgerRows.length + baseSources().userRows.length));
  console.log('');
  changeScenarios.forEach(function (s) {
    const ok = s.digestChanged && s.mode === 'rebuild' && s.version === 2 && s.diffCents === 0 &&
      s.plannedMetaWrites === 1 && s.plannedContributionWrites > 0;
    if (!ok) allPass = false;
    console.log('- ' + s.name + ': digestChanged=' + s.digestChanged + ' mode=' + s.mode +
      ' version=1→' + s.version + ' plannedMetaWrites=' + s.plannedMetaWrites +
      ' plannedContributionWrites=' + s.plannedContributionWrites + ' diffCents=' + s.diffCents);
  });
  const steady = (function () {
    const s = baseSources();
    const digest = agg.sourceDigest(s).all;
    const decision = agg.decideVersion({ aggregationVersion: 1, sourceDigest: digest, computedAtMs: NOW, payload: { version: 1 } }, digest, NOW + 1);
    return decision.mode;
  })();
  console.log('- steadyState: mode=' + steady + '（源未变，窗口内复用，不重写）');
  if (steady !== 'reuse') allPass = false;
  console.log('');
  console.log('writeOperations = 0（本干跑不 require mock、不调用 db；写入计划仅供部署前执行）');
  console.log('allPass = ' + allPass);
  process.exitCode = allPass ? 0 : 1;
}

main();
