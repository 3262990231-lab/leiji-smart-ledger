/**
 * JADE-03-B01 statistics 契约用例：S-01…S-12 + SB-01…SB-10 + P-01…P-03（statistics 部分）。
 *
 * 覆盖（任务书 §6/§8/§11）：
 *   · DEV-04 口径：三条候选分支、纯欠款、自用排除、旧 confirmed 缺省、消费/收入分离、人数三定义；
 *   · 金额：元→分字符串定点；畸形（负值/多位小数/非数字/非有限/超安全）→ DATA_INCONSISTENT；
 *     缺失（undefined/null）按 0；confirmed===false 行整行跳过且不检查金额；
 *   · 时间：Asia/Shanghai 左闭右开、混型日期、过去 0 / 未来 null；
 *   · 排行快照与游标：sha256 版本、base64url 游标、篡改/版本变化 → CURSOR_EXPIRED 不返回行；
 *   · 完整性：显式 skip/limit 扫描；250 条多页、MAX_SCAN_ROWS=5000 边界与 5001 条 AGGREGATION_INCOMPLETE；
 *   · 权限：只给有效 admin 当前租户；user/staff/finance/停用/注销/无租户/未注册全拒；保留字段 INVALID_ARGUMENT。
 *
 * USAGE: node tools/local-test/run-jade-statistics.js
 * LIMIT: 内存替身（复用未改动的 mock-cloud.js），不代表真数据库权限、索引、部署或真机。
 */

'use strict';

const path = require('path');
const Module = require('module');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const MOCK = path.join(__dirname, 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK).__mock;
const statistics = require(path.join(ROOT, 'cloudfunctions', 'statistics', 'index.js'));

const T = 'leicheng';
const T2 = 'yincheng';
const ADMIN = 'openid_admin';
const STAFF = 'openid_staff';
const FINANCE = 'openid_finance';
const USER_A = 'openid_a';
const USER_B = 'openid_b';
const USER_C = 'openid_c';

function ms(iso) {
  return Date.parse(iso);
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function user(openid, role, extra) {
  return Object.assign({
    _id: 'doc-' + openid,
    _openid: openid,
    nick_name: '客户' + String(openid).replace(/^openid_/, '').toUpperCase(),
    role: role,
    is_active: true,
    tenant_id: T,
    created_at: ms('2025-01-01T00:00:00Z'),
  }, extra || {});
}

const ADMIN_ROW = user(ADMIN, 'admin');

function order(id, openid, extra) {
  return Object.assign({
    _id: id,
    _openid: openid,
    user_openid: openid,
    tenant_id: T,
    amount: 0,
    paid_amount: 0,
    debt_amount: 0,
    request_id: 'req-' + id,
    operator_openid: STAFF,
    confirmed: true,
    deleted: false,
    recorded_at: ms('2026-09-10T04:00:00Z'),
  }, extra || {});
}

function ledger(id, extra) {
  return Object.assign({
    _id: id,
    tenant_id: T,
    direction: 'income',
    source_type: 'manual',
    category_key: 'other',
    amount: 0,
    occurred_at: ms('2026-09-10T04:00:00Z'),
    confirmed: true,
    deleted: false,
  }, extra || {});
}

function seedOf(users, oil, ledgerEntries, requests) {
  return {
    users: users,
    oil_records: oil || [],
    ledger_entries: ledgerEntries || [],
    requests: requests || [],
  };
}

function enc(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function dec(text) {
  return JSON.parse(Buffer.from(String(text).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

function codeOf(res) {
  return res && res.code;
}

function dataOf(res) {
  return res && res.code === 0 ? res.data : {};
}

function call(event) {
  return statistics.main(event);
}

const results = [];

async function run(id, desc, seed, actor, fn, check) {
  mock.reset(seed);
  mock.setOpenid(actor);
  let actual;
  try {
    actual = await fn();
  } catch (err) {
    actual = { __threw: String((err && err.message) || err) };
  }
  let verdict;
  try {
    verdict = check(actual, mock.snapshot);
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(verdict && verdict.pass), note: (verdict && verdict.note) || '' });
}

async function main() {
  // ===================== S 组：DEV-10.1 金额/统计 =====================

  await run('S-01', '消费与收款分离：实收500欠200→消费恒700；回收200归收款期', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [order('s01-o', USER_A, { paid_amount: 500, debt_amount: 200, recorded_at: ms('2026-09-05T04:00:00Z') })],
    [ledger('s01-l', {
      direction: 'income', source_type: 'debt_settlement', category_key: 'debt_settlement',
      amount: 200, occurred_at: ms('2026-10-02T04:00:00Z'),
    })]
  ), ADMIN, async () => {
    const sep = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    const oct = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-10' });
    const custSep = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const custOct = await call({ action: 'customerOverview', periodType: 'month', period: '2026-10' });
    return { sep: sep, oct: oct, custSep: custSep, custOct: custOct };
  }, (res) => {
    const sep = dataOf(res.sep);
    const oct = dataOf(res.oct);
    const cs = dataOf(res.custSep);
    const co = dataOf(res.custOct);
    const sepComp = (sep.incomeComposition || []).map((x) => x.key + ':' + x.amountCents).join(',');
    const octRecovery = ((oct.incomeComposition || [])[1] || {}).amountCents;
    return {
      pass: res.sep.code === 0 && res.oct.code === 0 &&
        sep.incomeCents === 50000 && sep.expenseCents === 0 && sep.balanceCents === 50000 &&
        sepComp === 'orderReceipt:50000,debtRecovery:0,otherIncome:0' &&
        oct.incomeCents === 20000 && octRecovery === 20000 &&
        cs.consumptionCents === 70000 && cs.consumingCustomerCount === 1 && cs.orderCount === 1 &&
        co.consumptionCents === 0 && co.orderCount === 0,
      note: '9月收入=' + sep.incomeCents + ' 10月收入=' + oct.incomeCents + ' 构成=' + sepComp +
        ' 9月消费=' + cs.consumptionCents + ' 10月消费=' + co.consumptionCents,
    };
  });

  await run('S-02', '同名两客户：排行两行、人数2、详情各自正确', seedOf(
    [ADMIN_ROW, user(USER_A, 'user', { nick_name: '同名' }), user(USER_B, 'user', { nick_name: '同名' })],
    [
      order('s02-a', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('s02-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const rank = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' });
    const items = (rank.data || {}).items || [];
    const d1 = await call({
      action: 'customerDetail', periodType: 'month', period: '2026-09', userId: (items[0] || {}).userId,
    });
    const d2 = await call({
      action: 'customerDetail', periodType: 'month', period: '2026-09', userId: (items[1] || {}).userId,
    });
    return { rank: rank, d1: d1, d2: d2 };
  }, (res) => {
    const rankData = res.rank.data || {};
    const items = rankData.items || [];
    const d1 = dataOf(res.d1);
    const d2 = dataOf(res.d2);
    return {
      pass: res.rank.code === 0 && items.length === 2 && rankData.totalCustomers === 2 &&
        items[0].rank === 1 && items[0].consumptionCents === 30000 &&
        items[1].rank === 2 && items[1].consumptionCents === 20000 &&
        items[0].displayName === '同名' && items[1].displayName === '同名' &&
        items[0].userId !== items[1].userId &&
        d1.consumptionCents === 30000 && d2.consumptionCents === 20000 &&
        d1.userId === items[0].userId && d2.userId === items[1].userId,
      note: 'items=' + items.map((x) => x.rank + ':' + x.consumptionCents + ':' + x.userId).join(' | '),
    };
  });

  await run('S-03', '实收0欠700的已确认纯欠款单：消费700、消费者1、收入0', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [order('s03-o', USER_A, { paid_amount: 0, debt_amount: 700, recorded_at: ms('2026-09-05T04:00:00Z') })]
  ), ADMIN, async () => {
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const rank = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' });
    return { money: money, cust: cust, rank: rank };
  }, (res) => {
    const money = dataOf(res.money);
    const cust = dataOf(res.cust);
    const item = ((res.rank.data || {}).items || [])[0] || {};
    return {
      pass: res.money.code === 0 && money.incomeCents === 0 && money.balanceCents === 0 &&
        cust.consumptionCents === 70000 && cust.consumingCustomerCount === 1 && cust.orderCount === 1 &&
        item.consumptionCents === 70000 && item.orderCount === 1,
      note: '收入=' + money.incomeCents + ' 消费=' + cust.consumptionCents + ' 笔数=' + cust.orderCount,
    };
  });

  await run('S-04', '同一人不同日多单：日桶各1、月去重仍1；金额/笔数全计', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [
      order('s04-a', USER_A, { paid_amount: 100, recorded_at: ms('2026-09-03T04:00:00Z') }),
      order('s04-b', USER_A, { paid_amount: 50, recorded_at: ms('2026-09-10T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const buckets = ((cust.data || {}).trend || []).map((x) => x.consumingCustomerCount);
    return { cust: cust, dailySum: buckets[2] + buckets[9] };
  }, (res) => {
    const cust = dataOf(res.cust);
    return {
      pass: res.cust.code === 0 && cust.consumingCustomerCount === 1 && cust.consumptionCents === 15000 &&
        cust.orderCount === 2 && res.dailySum === 2 && cust.consumingCustomerCount !== res.dailySum,
      note: '月去重=' + cust.consumingCustomerCount + ' 两日桶之和=' + res.dailySum + '（不等才是正确口径）',
    };
  });

  await run('S-05', '9月记录10月确认：未确认不计；确认后回补9月、10月不重复', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [order('s05-o', USER_A, { paid_amount: 400, confirmed: false, recorded_at: ms('2026-09-20T04:00:00Z') })]
  ), ADMIN, async () => {
    const before = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    mock.reset(seedOf(
      [ADMIN_ROW, user(USER_A, 'user')],
      [order('s05-o', USER_A, { paid_amount: 400, confirmed: true, recorded_at: ms('2026-09-20T04:00:00Z') })]
    ));
    mock.setOpenid(ADMIN);
    const after = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    const oct = await call({ action: 'customerOverview', periodType: 'month', period: '2026-10' });
    return { before: before, after: after, money: money, oct: oct };
  }, (res) => {
    const before = dataOf(res.before);
    const after = dataOf(res.after);
    const money = dataOf(res.money);
    const oct = dataOf(res.oct);
    return {
      pass: before.consumptionCents === 0 && before.orderCount === 0 &&
        after.consumptionCents === 40000 && after.orderCount === 1 &&
        money.incomeCents === 40000 && oct.consumptionCents === 0 && oct.orderCount === 0,
      note: '确认前=' + before.consumptionCents + ' 确认后9月=' + after.consumptionCents +
        ' 9月收入=' + money.incomeCents + ' 10月消费=' + oct.consumptionCents,
    };
  });

  await run('S-06', 'confirmed:false / 软删排除；旧 confirmed 缺省保留；自用记录排除', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    (function () {
      const old = order('s06-old', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-15T04:00:00Z') });
      delete old.confirmed; // 旧数据缺 confirmed = 已确认
      return [
        order('s06-false', USER_A, { paid_amount: 100, confirmed: false }),
        order('s06-deleted', USER_A, { paid_amount: 200, deleted: true }),
        old,
        order('s06-self', USER_A, { amount: 50, request_id: '', operator_openid: '' }),
      ];
    })()
  ), ADMIN, async () => {
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    return { cust: cust, money: money };
  }, (res) => {
    const cust = dataOf(res.cust);
    const money = dataOf(res.money);
    return {
      pass: res.cust.code === 0 && cust.consumptionCents === 30000 && cust.orderCount === 1 &&
        cust.orderVolumeLitres === 0 && money.incomeCents === 30000,
      note: '消费=' + cust.consumptionCents + ' 笔数=' + cust.orderCount +
        ' 体积=' + cust.orderVolumeLitres + '（自用 50L 不计）收入=' + money.incomeCents,
    };
  });

  await run('S-07', '空月/年：过去全 0、未来 null；当前桶 partial', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [], []
  ), ADMIN, async () => {
    const pastMonth = await call({ action: 'moneyOverview', periodType: 'month', period: '2020-01' });
    const futureMonth = await call({ action: 'moneyOverview', periodType: 'month', period: '2099-12' });
    const pastYear = await call({ action: 'customerOverview', periodType: 'year', period: '2020' });
    const futureYear = await call({ action: 'customerOverview', periodType: 'year', period: '2099' });
    const shifted = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const currentPeriod = shifted.getUTCFullYear() + '-' + pad2(shifted.getUTCMonth() + 1);
    const current = await call({ action: 'moneyOverview', periodType: 'month', period: currentPeriod });
    return {
      pastMonth: pastMonth,
      futureMonth: futureMonth,
      pastYear: pastYear,
      futureYear: futureYear,
      current: current,
      todayIndex: shifted.getUTCDate() - 1,
    };
  }, (res) => {
    const pm = dataOf(res.pastMonth).trend || [];
    const fm = dataOf(res.futureMonth).trend || [];
    const py = dataOf(res.pastYear).trend || [];
    const fy = dataOf(res.futureYear).trend || [];
    const cur = dataOf(res.current).trend || [];
    const today = cur[res.todayIndex] || {};
    const tomorrow = cur[res.todayIndex + 1];
    const pastOk = pm.length === 31 && pm.every((b) => b.occurred === true && b.partial === false && b.incomeCents === 0);
    const futureOk = fm.length === 31 && fm.every((b) => b.occurred === false && b.incomeCents === null && b.balanceCents === null);
    const pastYearOk = py.length === 12 && py.every((b) => b.occurred === true && b.consumingCustomerCount === 0 && b.consumptionCents === 0);
    const futureYearOk = fy.length === 12 && fy.every((b) => b.occurred === false && b.consumingCustomerCount === null && b.consumptionCents === null);
    const currentOk = today.occurred === true && today.partial === true &&
      (!tomorrow || (tomorrow.occurred === false && tomorrow.incomeCents === null));
    return {
      pass: res.pastMonth.code === 0 && res.futureMonth.code === 0 && res.pastYear.code === 0 &&
        res.futureYear.code === 0 && res.current.code === 0 &&
        pastOk && futureOk && pastYearOk && futureYearOk && currentOk,
      note: '过去月=' + pm.length + '桶全0 未来月=' + fm.length + '桶null 过去年=' + py.length +
        ' 未来年=' + fy.length + ' 当前桶 partial=' + today.partial + ' 明日 occurred=' + (tomorrow && tomorrow.occurred),
    };
  });

  await run('S-08', '1001 条多页完整：汇总/人数/排行无截断', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    (function () {
      const rows = [];
      for (let i = 0; i < 1001; i += 1) {
        rows.push(order('s08-' + i, USER_A, {
          paid_amount: 1, amount: 1, recorded_at: ms('2026-09-15T04:00:00Z'),
        }));
      }
      return rows;
    })()
  ), ADMIN, async () => {
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    const rank = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 50 });
    return { cust: cust, money: money, rank: rank };
  }, (res) => {
    const cust = dataOf(res.cust);
    const money = dataOf(res.money);
    const rankData = res.rank.data || {};
    const item = (rankData.items || [])[0] || {};
    return {
      pass: res.cust.code === 0 && cust.consumptionCents === 100100 && cust.orderCount === 1001 &&
        cust.orderVolumeLitres === 1001 && cust.consumingCustomerCount === 1 &&
        money.incomeCents === 100100 && rankData.totalCustomers === 1 && item.orderCount === 1001,
      note: '消费=' + cust.consumptionCents + ' 笔数=' + cust.orderCount + ' 体积=' + cust.orderVolumeLitres +
        ' 人数=' + cust.consumingCustomerCount + ' 排行笔数=' + item.orderCount,
    };
  });

  await run('S-09', '排行第二客户→详情→返回：userId/期间一致、版本稳定', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user'), user(USER_C, 'user')],
    [
      order('s09-a', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('s09-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
      order('s09-c', USER_C, { paid_amount: 100, recorded_at: ms('2026-09-07T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const p1 = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1 });
    const p2 = await call({
      action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1,
      cursor: (p1.data || {}).nextCursor,
    });
    const secondUserId = (((p2.data || {}).items || [])[0] || {}).userId;
    const detail = await call({
      action: 'customerDetail', periodType: 'month', period: '2026-09', userId: secondUserId,
    });
    const p1again = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1 });
    return { p1: p1, p2: p2, detail: detail, p1again: p1again };
  }, (res) => {
    const p1 = res.p1.data || {};
    const p2 = res.p2.data || {};
    const first = (p1.items || [])[0] || {};
    const second = (p2.items || [])[0] || {};
    const detail = dataOf(res.detail);
    const again = res.p1again.data || {};
    return {
      pass: res.p1.code === 0 && res.p2.code === 0 && res.detail.code === 0 &&
        first.rank === 1 && first.userId === 'doc-' + USER_A && p1.hasMore === true &&
        second.rank === 2 && second.userId === 'doc-' + USER_B && second.consumptionCents === 20000 &&
        detail.userId === second.userId && detail.consumptionCents === 20000 &&
        (detail.trend[5] || {}).consumptionCents === 20000 &&
        (((again.items || [])[0]) || {}).userId === first.userId &&
        p1.snapshotVersion === p2.snapshotVersion && p2.snapshotVersion === again.snapshotVersion,
      note: '第一页=' + first.rank + ':' + first.userId + ' 第二页=' + second.rank + ':' + second.userId +
        ' 详情消费=' + detail.consumptionCents + ' 版本一致=' +
        (p1.snapshotVersion === p2.snapshotVersion && p2.snapshotVersion === again.snapshotVersion),
    };
  });

  await run('S-10', '迁出/注销显示历史客户；注册按原 created_at；不跨租户读资料', seedOf(
    [
      ADMIN_ROW,
      user(USER_A, 'user'),
      user(USER_B, 'user', { tenant_id: T2 }),
      user(USER_C, 'user', { deleted: true }),
      user('openid_d', 'user', { nick_name: '新注册丁', created_at: ms('2026-09-08T04:00:00Z') }),
    ],
    [
      order('s10-a', USER_A, { paid_amount: 100, recorded_at: ms('2026-09-03T04:00:00Z') }),
      order('s10-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-04T04:00:00Z') }),
      order('s10-c', USER_C, { paid_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const rank = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' });
    return { cust: cust, rank: rank };
  }, (res) => {
    const cust = dataOf(res.cust);
    const items = ((res.rank.data || {}).items || []);
    const byAmount = {};
    items.forEach((item) => { byAmount[item.consumptionCents] = item; });
    const migrated = byAmount[20000] || {};
    const deleted = byAmount[30000] || {};
    const local = byAmount[10000] || {};
    return {
      pass: res.cust.code === 0 && cust.registeredCustomerCount === 2 &&
        cust.newRegisteredCustomerCount === 1 && cust.consumptionCents === 60000 &&
        cust.consumingCustomerCount === 3 &&
        migrated.userId === null && migrated.displayName === '历史客户' && migrated.detailAvailable === false &&
        deleted.userId === null && deleted.displayName === '历史客户' && deleted.detailAvailable === false &&
        local.userId === 'doc-' + USER_A && local.detailAvailable === true,
      note: '在册=' + cust.registeredCustomerCount + ' 新增=' + cust.newRegisteredCustomerCount +
        ' 消费=' + cust.consumptionCents + ' 迁出=' + migrated.userId + ' 注销=' + deleted.userId +
        ' 本地=' + local.userId,
    };
  });

  await run('S-11', '上海月界左闭右开；Date/毫秒/字符串混型', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [
      order('s11-before', USER_A, { paid_amount: 111, recorded_at: ms('2026-08-31T15:59:59Z') }),
      order('s11-start', USER_A, { paid_amount: 200, recorded_at: ms('2026-08-31T16:00:00Z') }),
      order('s11-end', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-30T16:00:00Z') }),
      order('s11-date', USER_A, { paid_amount: 400, recorded_at: new Date('2026-09-15T04:00:00Z') }),
      order('s11-string', USER_A, { paid_amount: 500, recorded_at: '2026-09-20T04:00:00.000Z' }),
    ]
  ), ADMIN, async () => {
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    return { money: money, cust: cust };
  }, (res) => {
    const money = dataOf(res.money);
    const cust = dataOf(res.cust);
    return {
      pass: res.money.code === 0 &&
        money.startAt === ms('2026-08-31T16:00:00Z') && money.endAt === ms('2026-09-30T16:00:00Z') &&
        money.incomeCents === 110000 && cust.consumptionCents === 110000 && cust.orderCount === 3,
      note: 'startAt=' + money.startAt + ' endAt=' + money.endAt + ' 收入=' + money.incomeCents +
        ' 消费=' + cust.consumptionCents + ' 笔数=' + cust.orderCount + '（界前111/界后300已排除）',
    };
  });

  await run('S-12', '回款/手工账不进消费、进收入；重复游标稳定；版本变化→CURSOR_EXPIRED', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user')],
    [
      order('s12-a', USER_A, { paid_amount: 700, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('s12-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
    ],
    [
      ledger('s12-manual', { amount: 500, occurred_at: ms('2026-09-07T04:00:00Z') }),
      ledger('s12-recover', {
        source_type: 'debt_settlement', category_key: 'debt_settlement',
        amount: 300, occurred_at: ms('2026-09-08T04:00:00Z'),
      }),
      ledger('s12-expense', { direction: 'expense', category_key: 'stove', amount: 100, occurred_at: ms('2026-09-09T04:00:00Z') }),
      ledger('s12-unconf', { amount: 999, confirmed: false }),
      ledger('s12-deleted', { amount: 999, deleted: true }),
    ],
    [
      { _id: 'req-p', tenant_id: T, status: 'done', confirmed: false },
      { _id: 'req-ok', tenant_id: T, status: 'done', confirmed: true },
      { _id: 'req-pending', tenant_id: T, status: 'pending', confirmed: false },
    ]
  ), ADMIN, async () => {
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const p1 = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1 });
    const cursor = (p1.data || {}).nextCursor;
    const p2a = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1, cursor: cursor });
    const p2b = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1, cursor: cursor });
    mock.reset(seedOf(
      [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user')],
      [
        order('s12-a', USER_A, { paid_amount: 800, recorded_at: ms('2026-09-05T04:00:00Z') }),
        order('s12-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
      ]
    ));
    mock.setOpenid(ADMIN);
    const stale = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1, cursor: cursor });
    return { money: money, cust: cust, p1: p1, p2a: p2a, p2b: p2b, stale: stale };
  }, (res) => {
    const money = dataOf(res.money);
    const cust = dataOf(res.cust);
    const comp = (money.incomeComposition || []).map((x) => x.key + ':' + x.amountCents).join(',');
    const expComp = (money.expenseComposition || []).map((x) => x.key + ':' + x.amountCents).join(',');
    const p2a = ((res.p2a.data || {}).items || [])[0] || {};
    const p2b = ((res.p2b.data || {}).items || [])[0] || {};
    return {
      pass: res.money.code === 0 && money.incomeCents === 170000 && money.expenseCents === 10000 &&
        money.balanceCents === 160000 && money.pendingCount === 1 &&
        comp === 'orderReceipt:90000,debtRecovery:30000,otherIncome:50000' && expComp === 'stove:10000' &&
        cust.consumptionCents === 90000 &&
        p2a.rank === 2 && p2b.rank === 2 && p2a.userId === p2b.userId &&
        res.stale.code === 'CURSOR_EXPIRED' && res.stale.data === null,
      note: '收入=' + money.incomeCents + ' 支出=' + money.expenseCents + ' 待确认=' + money.pendingCount +
        ' 构成=' + comp + ' 消费=' + cust.consumptionCents + ' 重复游标一致=' + (p2a.userId === p2b.userId) +
        ' 旧游标=' + res.stale.code,
    };
  });

  // ===================== SB 组：本包补充边界 =====================

  await run('SB-01', '空 statistics 库：四个 action 成功且全 0/空、不返回 null 字段', seedOf(
    [ADMIN_ROW, user(USER_A, 'user', { created_at: ms('2010-01-01T00:00:00Z') })],
    [], [], []
  ), ADMIN, async () => {
    const money = await call({ action: 'moneyOverview', periodType: 'month', period: '2020-01' });
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2020-01' });
    const rank = await call({ action: 'customerRanking', periodType: 'month', period: '2020-01' });
    const detail = await call({
      action: 'customerDetail', periodType: 'month', period: '2020-01', userId: 'doc-' + USER_A,
    });
    return { money: money, cust: cust, rank: rank, detail: detail };
  }, (res) => {
    const money = dataOf(res.money);
    const cust = dataOf(res.cust);
    const rank = dataOf(res.rank);
    const detail = dataOf(res.detail);
    const emptyVersion = crypto.createHash('sha256').update('', 'utf8').digest('hex');
    const moneyTrendOk = (money.trend || []).length === 31 &&
      (money.trend || []).every((b) => b.occurred === true && b.incomeCents === 0 && b.expenseCents === 0 && b.balanceCents === 0);
    return {
      pass: res.money.code === 0 && res.cust.code === 0 && res.rank.code === 0 && res.detail.code === 0 &&
        money.incomeCents === 0 && money.expenseCents === 0 && money.balanceCents === 0 && money.pendingCount === 0 &&
        money.complete === true && moneyTrendOk &&
        (money.incomeComposition || []).length === 3 &&
        (money.incomeComposition || []).every((x) => x.amountCents === 0) &&
        (money.expenseComposition || []).length === 0 &&
        cust.registeredCustomerCount === 1 && cust.newRegisteredCustomerCount === 0 &&
        cust.consumingCustomerCount === 0 && cust.consumptionCents === 0 && cust.orderCount === 0 &&
        (cust.trend || [])[0].consumingCustomerCount === 0 &&
        (rank.items || []).length === 0 && rank.totalCustomers === 0 && rank.hasMore === false &&
        rank.nextCursor === null && rank.snapshotVersion === emptyVersion &&
        detail.consumptionCents === 0 && detail.orderCount === 0 && detail.currentDebtCents === 0 &&
        (detail.trend || [])[0].consumptionCents === 0 && typeof detail.debtAsOf === 'number',
      note: 'money 键=' + Object.keys(money).join(',') + ' rank 空version=' + rank.snapshotVersion,
    };
  });

  await run('SB-02', 'periodType/period 非法组合一律 INVALID_ARGUMENT', seedOf(
    [ADMIN_ROW], [], []
  ), ADMIN, async () => {
    const inputs = [
      { periodType: 'month', period: '2026-9' },
      { periodType: 'month', period: '2026-13' },
      { periodType: 'year', period: '26' },
      { periodType: 'month', period: 202609 },
      { periodType: 'month' },
      { periodType: 'month', period: null },
      { periodType: 'year', period: '2026-09' },
      { periodType: 'month', period: '2026-09-01' },
    ];
    const codes = [];
    for (let i = 0; i < inputs.length; i += 1) {
      const res = await call(Object.assign({ action: 'moneyOverview' }, inputs[i]));
      codes.push(res.code);
    }
    return { codes: codes };
  }, (res) => ({
    pass: res.codes.every((code) => code === 'INVALID_ARGUMENT') && res.codes.indexOf('INTERNAL_ERROR') === -1,
    note: res.codes.join(','),
  }));

  await run('SB-03', '保留授权字段/跨 action 参数一律 INVALID_ARGUMENT', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')], [], []
  ), ADMIN, async () => {
    const keys = ['tenant', 'tenantId', 'tenant_id', 'openid', 'role', 'scope', 'owner', 'ownerOpenid'];
    const codes = [];
    for (let i = 0; i < keys.length; i += 1) {
      const extra = {};
      extra[keys[i]] = 'forged';
      const res = await call(Object.assign({ action: 'moneyOverview', periodType: 'month', period: '2026-09' }, extra));
      codes.push(res.code);
    }
    const base = { periodType: 'month', period: '2026-09' };
    codes.push((await call(Object.assign({ action: 'moneyOverview' }, base, { userId: 'doc-' + USER_A }))).code);
    codes.push((await call(Object.assign({ action: 'customerOverview' }, base, { userId: 'doc-' + USER_A }))).code);
    codes.push((await call(Object.assign({ action: 'moneyOverview' }, base, { pageSize: 5 }))).code);
    codes.push((await call(Object.assign({ action: 'customerOverview' }, base, { cursor: 'x' }))).code);
    return { codes: codes };
  }, (res) => ({
    pass: res.codes.length === 12 && res.codes.every((code) => code === 'INVALID_ARGUMENT'),
    note: res.codes.join(','),
  }));

  await run('SB-04', '月去重与日桶：totalCustomers ≠ 各日桶人数之和（正确行为）', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [
      order('sb04-a', USER_A, { paid_amount: 100, recorded_at: ms('2026-09-02T04:00:00Z') }),
      order('sb04-b', USER_A, { paid_amount: 100, recorded_at: ms('2026-09-12T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const trend = (cust.data || {}).trend || [];
    return { cust: cust, dailySum: trend[1].consumingCustomerCount + trend[11].consumingCustomerCount };
  }, (res) => {
    const cust = dataOf(res.cust);
    return {
      pass: res.cust.code === 0 && cust.consumingCustomerCount === 1 && res.dailySum === 2,
      note: '月=' + cust.consumingCustomerCount + ' 日桶之和=' + res.dailySum,
    };
  });

  await run('SB-05', 'snapshotVersion 确定性：数据同→同；影响排行→变；只加无消费注册→不变', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user')],
    [
      order('sb05-a', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('sb05-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const v1 = ((await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' })).data || {}).snapshotVersion;
    const v2 = ((await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' })).data || {}).snapshotVersion;
    mock.reset(seedOf(
      [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user')],
      [
        order('sb05-a', USER_A, { paid_amount: 350, recorded_at: ms('2026-09-05T04:00:00Z') }),
        order('sb05-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
      ]
    ));
    mock.setOpenid(ADMIN);
    const v3 = ((await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' })).data || {}).snapshotVersion;
    mock.reset(seedOf(
      [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user'), user(USER_C, 'user')],
      [
        order('sb05-a', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
        order('sb05-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
      ]
    ));
    mock.setOpenid(ADMIN);
    const v4 = ((await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' })).data || {}).snapshotVersion;
    return { v1: v1, v2: v2, v3: v3, v4: v4 };
  }, (res) => ({
    pass: /^[0-9a-f]{64}$/.test(res.v1 || '') && res.v1 === res.v2 && res.v3 !== res.v1 && res.v4 === res.v1,
    note: 'v1=' + String(res.v1).slice(0, 12) + ' v1==v2=' + (res.v1 === res.v2) +
      ' 改排行后变化=' + (res.v3 !== res.v1) + ' 加无消费注册不变=' + (res.v4 === res.v1),
  }));

  await run('SB-06', '游标健壮：伪造/篡改/越界 → CURSOR_EXPIRED 且不返回行；合法与末页正常', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user'), user(USER_C, 'user')],
    [
      order('sb06-a', USER_A, { paid_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('sb06-b', USER_B, { paid_amount: 200, recorded_at: ms('2026-09-06T04:00:00Z') }),
      order('sb06-c', USER_C, { paid_amount: 100, recorded_at: ms('2026-09-07T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const p1 = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1 });
    const cursor = (p1.data || {}).nextCursor;
    const decoded = dec(cursor);
    const variants = {
      garbage: 'zzz!not-base64',
      wrongShape: enc({ v: 1 }),
      badPeriod: enc(Object.assign({}, decoded, { period: '2026-10' })),
      badTenant: enc(Object.assign({}, decoded, { tenant: T2 })),
      offsetHigh: enc(Object.assign({}, decoded, { offset: 99 })),
      offsetNegative: enc(Object.assign({}, decoded, { offset: -1 })),
      offsetFraction: enc(Object.assign({}, decoded, { offset: 1.5 })),
      badVersion: enc(Object.assign({}, decoded, { snapshotVersion: 'deadbeef' })),
    };
    const rejected = {};
    const keys = Object.keys(variants);
    for (let i = 0; i < keys.length; i += 1) {
      const res = await call({
        action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1, cursor: variants[keys[i]],
      });
      rejected[keys[i]] = { code: res.code, dataNull: res.data === null };
    }
    const valid = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1, cursor: cursor });
    const atEnd = await call({
      action: 'customerRanking', periodType: 'month', period: '2026-09', pageSize: 1,
      cursor: enc(Object.assign({}, decoded, { offset: 3 })),
    });
    return { rejected: rejected, valid: valid, atEnd: atEnd };
  }, (res) => {
    const allRejected = Object.keys(res.rejected).every(function (key) {
      return res.rejected[key].code === 'CURSOR_EXPIRED' && res.rejected[key].dataNull === true;
    });
    const validItem = ((res.valid.data || {}).items || [])[0] || {};
    const endData = res.atEnd.data || {};
    return {
      pass: allRejected &&
        res.valid.code === 0 && validItem.rank === 2 && validItem.consumptionCents === 20000 &&
        res.atEnd.code === 0 && (endData.items || []).length === 0 && endData.hasMore === false,
      note: '拒绝=' + Object.keys(res.rejected).join(',') + ' 合法第二页 rank=' + validItem.rank +
        ' 末页空=' + ((endData.items || []).length === 0),
    };
  });

  await run('SB-07', 'customerDetail：跨租户/不存在/已注销 → 同一个 NOT_FOUND', seedOf(
    [
      ADMIN_ROW,
      user(USER_A, 'user'),
      user('openid_x', 'user', { tenant_id: T2 }),
      user('openid_gone', 'user', { deleted: true }),
    ],
    [], []
  ), ADMIN, async () => {
    const base = { action: 'customerDetail', periodType: 'month', period: '2026-09' };
    const cross = await call(Object.assign({}, base, { userId: 'doc-openid_x' }));
    const missing = await call(Object.assign({}, base, { userId: 'doc-missing' }));
    const gone = await call(Object.assign({}, base, { userId: 'doc-openid_gone' }));
    return { cross: cross, missing: missing, gone: gone };
  }, (res) => ({
    pass: res.cross.code === 'NOT_FOUND' && res.missing.code === 'NOT_FOUND' && res.gone.code === 'NOT_FOUND' &&
      res.cross.message === res.missing.message && res.missing.message === res.gone.message &&
      res.cross.data === null && res.missing.data === null && res.gone.data === null,
    note: '跨租户/不存在/注销=' + res.cross.code + '/' + res.missing.code + '/' + res.gone.code +
      ' 文案一致=' + (res.cross.message === res.missing.message && res.missing.message === res.gone.message),
  }));

  await run('SB-08', '金额异常→DATA_INCONSISTENT；缺失字段≠畸形；amount 负值/非有限同样拒', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    [order('sb08-base', USER_A, { paid_amount: 0, recorded_at: ms('2026-09-10T04:00:00Z') })]
  ), ADMIN, async () => {
    const inputs = [
      ['negative', -1],
      ['threeDecimals', 1.005],
      ['text', 'abc'],
      ['nan', NaN],
      ['overflow', 1e21],
    ];
    const codes = {};
    for (let i = 0; i < inputs.length; i += 1) {
      const row = order('sb08-' + inputs[i][0], USER_A, {
        paid_amount: inputs[i][1], recorded_at: ms('2026-09-10T04:00:00Z'),
      });
      mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], [row]));
      mock.setOpenid(ADMIN);
      codes[inputs[i][0]] = (await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' })).code;
    }
    // 缺失字段（undefined）不是畸形：按 0，订单仍按 request_id 计一笔
    const missing = order('sb08-missing', USER_A, { recorded_at: ms('2026-09-10T04:00:00Z') });
    delete missing.paid_amount;
    delete missing.debt_amount;
    mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], [missing]));
    mock.setOpenid(ADMIN);
    const missingRes = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    // amount 负值 / 非有限
    mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], [
      order('sb08-vol-neg', USER_A, { paid_amount: 100, amount: -1, recorded_at: ms('2026-09-10T04:00:00Z') }),
    ]));
    mock.setOpenid(ADMIN);
    const volumeNeg = (await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' })).code;
    mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], [
      order('sb08-vol-nan', USER_A, { paid_amount: 100, amount: NaN, recorded_at: ms('2026-09-10T04:00:00Z') }),
    ]));
    mock.setOpenid(ADMIN);
    const volumeNan = (await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' })).code;
    return { codes: codes, missingRes: missingRes, volume: [volumeNeg, volumeNan] };
  }, (res) => {
    const allBad = ['negative', 'threeDecimals', 'text', 'nan', 'overflow']
      .every((key) => res.codes[key] === 'DATA_INCONSISTENT');
    const missing = dataOf(res.missingRes);
    return {
      pass: allBad && res.missingRes.code === 0 && missing.consumptionCents === 0 && missing.orderCount === 1 &&
        res.volume[0] === 'DATA_INCONSISTENT' && res.volume[1] === 'DATA_INCONSISTENT',
      note: '畸形=' + JSON.stringify(res.codes) + ' 缺失=code ' + res.missingRes.code +
        '/消费 ' + missing.consumptionCents + '/笔数 ' + missing.orderCount + ' 体积=' + res.volume.join(','),
    };
  });

  await run('SB-09', '完整扫描：250 条多页全量；5000 条临界成功；5001 条 AGGREGATION_INCOMPLETE', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')], [], []
  ), ADMIN, async () => {
    function makeRows(count) {
      const rows = [];
      for (let i = 0; i < count; i += 1) {
        rows.push(order('sb09-' + count + '-' + i, USER_A, {
          paid_amount: 1, amount: 1, recorded_at: ms('2026-09-15T04:00:00Z'),
        }));
      }
      return rows;
    }
    mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], makeRows(250)));
    mock.setOpenid(ADMIN);
    const many = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], makeRows(5000)));
    mock.setOpenid(ADMIN);
    const atCap = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    mock.reset(seedOf([ADMIN_ROW, user(USER_A, 'user')], makeRows(5001)));
    mock.setOpenid(ADMIN);
    const overCap = await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    return { many: many, atCap: atCap, overCap: overCap };
  }, (res) => {
    const many = dataOf(res.many);
    const atCap = dataOf(res.atCap);
    return {
      pass: res.many.code === 0 && many.consumptionCents === 25000 && many.orderCount === 250 &&
        many.orderVolumeLitres === 250 &&
        res.atCap.code === 0 && atCap.incomeCents === 500000 &&
        res.overCap.code === 'AGGREGATION_INCOMPLETE' && res.overCap.data === null,
      note: '250 条=' + many.orderCount + ' 5000 条收入=' + atCap.incomeCents +
        ' 5001 条=' + res.overCap.code,
    };
  });

  await run('SB-10', '只读性：四个 action 与失败路径前后三集合逐字节不变', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user(USER_B, 'user')],
    [
      order('sb10-a', USER_A, { paid_amount: 100, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('sb10-b', USER_B, { paid_amount: 200, debt_amount: 50, recorded_at: ms('2026-09-06T04:00:00Z') }),
    ],
    [ledger('sb10-l', { amount: 300, occurred_at: ms('2026-09-07T04:00:00Z') })],
    [{ _id: 'sb10-req', tenant_id: T, status: 'done', confirmed: false }]
  ), ADMIN, async () => {
    function snap() {
      return JSON.stringify({
        users: mock.snapshot('users'),
        oil: mock.snapshot('oil_records'),
        ledger: mock.snapshot('ledger_entries'),
        requests: mock.snapshot('requests'),
      });
    }
    const before = snap();
    await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' });
    await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' });
    await call({ action: 'customerDetail', periodType: 'month', period: '2026-09', userId: 'doc-' + USER_A });
    await call({ action: 'moneyOverview', periodType: 'month', period: '2026-13' });
    await call({ action: 'customerDetail', periodType: 'month', period: '2026-09', userId: 'doc-missing' });
    const after = snap();
    return { same: before === after };
  }, (res) => ({
    pass: res.same === true,
    note: '三集合+requests 前后逐字节一致=' + res.same,
  }));

  await run('SB-11', 'currentDebtCents 单位对齐：欠300元−结清100元=20000分；结清超额→0', seedOf(
    [
      ADMIN_ROW,
      user(USER_A, 'user', { debt_settled_total: 100 }),
      user(USER_B, 'user', { debt_settled_total: 80 }),
    ],
    [
      order('sb11-a', USER_A, { paid_amount: 0, debt_amount: 300, recorded_at: ms('2026-09-05T04:00:00Z') }),
      order('sb11-b', USER_B, { paid_amount: 0, debt_amount: 50, recorded_at: ms('2026-09-06T04:00:00Z') }),
    ]
  ), ADMIN, async () => {
    const detailA = await call({
      action: 'customerDetail', periodType: 'month', period: '2026-09', userId: 'doc-' + USER_A,
    });
    const detailB = await call({
      action: 'customerDetail', periodType: 'month', period: '2026-09', userId: 'doc-' + USER_B,
    });
    return { detailA: detailA, detailB: detailB };
  }, (res) => {
    const a = dataOf(res.detailA);
    const b = dataOf(res.detailB);
    return {
      pass: res.detailA.code === 0 && res.detailB.code === 0 &&
        a.currentDebtCents === 20000 && b.currentDebtCents === 0,
      note: 'A(300−100元)=' + a.currentDebtCents + ' B(50−80元,下限0)=' + b.currentDebtCents,
    };
  });

  await run('SB-12', '分页不重不漏：250 条不同金额跨 3 页扫描，总额与笔数精确', seedOf(
    [ADMIN_ROW, user(USER_A, 'user')],
    (function () {
      const rows = [];
      for (let i = 0; i < 250; i += 1) {
        rows.push(order('sb12-' + String(i).padStart(3, '0'), USER_A, {
          paid_amount: i + 1, amount: 0, recorded_at: ms('2026-09-15T04:00:00Z'),
        }));
      }
      return rows;
    })()
  ), ADMIN, async () => {
    const cust = await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' });
    const rank = await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' });
    return { cust: cust, rank: rank };
  }, (res) => {
    const cust = dataOf(res.cust);
    const item = (((res.rank.data || {}).items) || [])[0] || {};
    // 1..250 元 → 31375 元 → 3137500 分；任何跨页重复/漏读都会改变总额或笔数。
    return {
      pass: res.cust.code === 0 && cust.orderCount === 250 && cust.consumptionCents === 3137500 &&
        item.orderCount === 250 && item.consumptionCents === 3137500,
      note: '笔数=' + cust.orderCount + ' 总额=' + cust.consumptionCents + ' 排行=' +
        item.orderCount + '/' + item.consumptionCents,
    };
  });

  // ===================== P 组：DEV-10.2（statistics 部分） =====================

  await run('P-01', 'user/staff/finance 直调四 action 全拒（非隐藏入口）', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user(STAFF, 'staff'), user(FINANCE, 'finance')], [], []
  ), USER_A, async () => {
    const actors = [USER_A, STAFF, FINANCE];
    const codes = [];
    for (let i = 0; i < actors.length; i += 1) {
      mock.setOpenid(actors[i]);
      codes.push((await call({ action: 'moneyOverview', periodType: 'month', period: '2026-09' })).code);
      codes.push((await call({ action: 'customerOverview', periodType: 'month', period: '2026-09' })).code);
      codes.push((await call({ action: 'customerRanking', periodType: 'month', period: '2026-09' })).code);
      codes.push((await call({
        action: 'customerDetail', periodType: 'month', period: '2026-09', userId: 'doc-' + USER_A,
      })).code);
    }
    return { codes: codes };
  }, (res) => ({
    pass: res.codes.length === 12 && res.codes.every((code) => code === 'FORBIDDEN'),
    note: res.codes.join(','),
  }));

  await run('P-02', '伪造 role/tenant 与跨租户 userId：INVALID_ARGUMENT / 统一 NOT_FOUND', seedOf(
    [ADMIN_ROW, user(USER_A, 'user'), user('openid_x', 'user', { tenant_id: T2 })], [], []
  ), ADMIN, async () => {
    const base = { periodType: 'month', period: '2026-09' };
    const forgedRole = await call(Object.assign({ action: 'moneyOverview' }, base, { role: 'admin' }));
    const forgedTenant = await call(Object.assign({ action: 'moneyOverview' }, base, { tenantId: T2 }));
    const cross = await call(Object.assign({ action: 'customerDetail' }, base, { userId: 'doc-openid_x' }));
    const missing = await call(Object.assign({ action: 'customerDetail' }, base, { userId: 'doc-missing' }));
    return { forgedRole: forgedRole, forgedTenant: forgedTenant, cross: cross, missing: missing };
  }, (res) => ({
    pass: res.forgedRole.code === 'INVALID_ARGUMENT' && res.forgedTenant.code === 'INVALID_ARGUMENT' &&
      res.cross.code === 'NOT_FOUND' && res.missing.code === 'NOT_FOUND' &&
      res.cross.message === res.missing.message && res.cross.data === null,
    note: '伪造=' + res.forgedRole.code + '/' + res.forgedTenant.code +
      ' 跨租户/不存在=' + res.cross.code + '/' + res.missing.code,
  }));

  await run('P-03', '停用/注销/无租户/未注册的 admin 一律 FORBIDDEN', seedOf(
    [
      ADMIN_ROW,
      user('openid_admin_off', 'admin', { is_active: false }),
      user('openid_admin_deleted', 'admin', { deleted: true }),
      user('openid_admin_notenant', 'admin', { tenant_id: '' }),
    ],
    [], []
  ), ADMIN, async () => {
    const base = { action: 'moneyOverview', periodType: 'month', period: '2026-09' };
    const codes = [];
    codes.push((await call(base)).code);
    mock.setOpenid('openid_admin_off');
    codes.push((await call(base)).code);
    mock.setOpenid('openid_admin_deleted');
    codes.push((await call(base)).code);
    mock.setOpenid('openid_admin_notenant');
    codes.push((await call(base)).code);
    mock.setOpenid('openid_ghost');
    codes.push((await call(base)).code);
    return { codes: codes };
  }, (res) => ({
    pass: res.codes.slice(1).every((code) => code === 'FORBIDDEN') && res.codes[0] !== 'FORBIDDEN',
    note: '有效admin=' + res.codes[0] + ' 其余=' + res.codes.slice(1).join(','),
  }));

  let pass = 0;
  let fail = 0;
  console.log('case    result  detail');
  console.log('-----   ------  ------------------------------------------');
  results.forEach(function (row) {
    if (row.pass) pass += 1;
    else fail += 1;
    console.log([row.id.padEnd(6), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
  });
  console.log('');
  console.log('JADE-STATISTICS PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  console.log('LIMIT: 内存替身（复用未改动的 mock-cloud.js），不代表真数据库权限、索引、部署或真机。');
  process.exitCode = fail > 0 ? 1 : 0;
}

main().catch(function (err) {
  console.error(err);
  process.exitCode = 1;
});
