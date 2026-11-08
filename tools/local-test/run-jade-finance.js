/**
 * JADE-02-B02 财务旧接口角色投影用例（B 包独立套件，不并入 selfcheck 十套件）。
 *
 * 验收对象（DEV-06 / DEV-10.2 P-01…P-05、F-08）：
 *   · ledgerList.overview      finance → 仅 month/income/expense/balance/pendingCount，无 ranking/rankBy
 *   · ledgerList.annualOverview finance → 仅 year/income/expense/balance，无 months/categoryBreakdown
 *   · userList.summary         finance → 仅 totalDebt/periodPaid/pendingRequests，无人数/员工/记录数汇总
 *   · admin 过渡兼容：旧字段原样保留（旧客户端不崩）；staff/user/停用 finance 既有拒绝不变
 *   · 伪造 role/tenant/rankBy 不改变结果、不串租户；list/detail/pendingRecords 分页与软删不回退
 *
 * USAGE: node tools/local-test/run-jade-finance.js
 * LIMIT: 进程内内存替身（复用未改动的 mock-cloud.js），只证明 JS 业务逻辑；
 *        真数据库权限、索引、部署、真云联调与真机另验。
 */

'use strict';

const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..');
const MOCK = path.join(__dirname, 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK).__mock;
const ledgerList = require(path.join(ROOT, 'cloudfunctions', 'ledgerList', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));

const T = 'leicheng';
const FOREIGN = 'other-tenant';
const CUSTOMER = 'openid_customer';
const STAFF = 'openid_staff';
const FINANCE = 'openid_finance';
const ADMIN = 'openid_admin';
const GHOST = 'openid_ghost';
const OUTSIDER = 'openid_foreign';

function user(openid, role, extra) {
  return Object.assign({
    _id: 'doc_' + openid,
    _openid: openid,
    // 夹具显示名去掉 openid 前缀：断言"响应不得含 openid"才不会被夹具自己的字符串假命中。
    nick_name: role + '-' + String(openid).replace(/^openid_/, ''),
    role: role,
    is_active: true,
    debt_settled_total: 0,
    tenant_id: T,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  }, extra || {});
}

function at(day, hour) {
  return new Date('2026-09-' + String(day).padStart(2, '0') + 'T' + String(hour || 4).padStart(2, '0') + ':00:00.000Z');
}

// 与 userList.debtReport 的 monthStart() 同一算法：本自然月一小时内的一笔实收，用于"本期收款"。
const MONTH_START = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
const THIS_MONTH_PAID_AT = new Date(MONTH_START.getTime() + 60 * 60 * 1000);

function baseSeed() {
  return {
    users: [
      user(CUSTOMER, 'user', { shop_address: '测试路 8 号' }),
      user(STAFF, 'staff'),
      user(FINANCE, 'finance'),
      user(ADMIN, 'admin'),
      user(GHOST, 'user', { deleted: true, is_active: false }),
      user(OUTSIDER, 'user', { tenant_id: FOREIGN, shop_address: '外地路 1 号' }),
    ],
    requests: [
      { _id: 'req-p1', status: 'pending', tenant_id: T },
      { _id: 'req-p2', status: 'pending', tenant_id: T },
      { _id: 'req-done', status: 'done', tenant_id: T },
      { _id: 'req-foreign', status: 'pending', tenant_id: FOREIGN },
    ],
    oil_records: [
      { _id: 'o-paid', user_openid: CUSTOMER, amount: 20, paid_amount: 200, debt_amount: 0, confirmed: true, recorded_at: at(5, 4), remark: '', tenant_id: T },
      { _id: 'o-partial', user_openid: CUSTOMER, amount: 10, paid_amount: 100, debt_amount: 50, confirmed: true, recorded_at: at(6, 5), category_key: 'fuel', category_text: '加油', remark: '', tenant_id: T },
      { _id: 'o-debt', user_openid: CUSTOMER, amount: 8, paid_amount: 0, debt_amount: 80, confirmed: true, recorded_at: at(7, 6), remark: '', tenant_id: T },
      { _id: 'o-pending', user_openid: CUSTOMER, amount: 6, paid_amount: 60, debt_amount: 20, confirmed: false, recorded_at: at(8, 7), remark: '', tenant_id: T },
      { _id: 'o-monthpaid', user_openid: CUSTOMER, amount: 3, paid_amount: 77, debt_amount: 0, confirmed: true, recorded_at: THIS_MONTH_PAID_AT, remark: '', tenant_id: T },
      { _id: 'foreign-oil', user_openid: OUTSIDER, amount: 9, paid_amount: 999, debt_amount: 500, confirmed: true, recorded_at: at(5, 4), remark: '', tenant_id: FOREIGN },
    ],
    ledger_entries: [
      {
        _id: 'm-income', direction: 'income', category_key: 'stove', category_text: '灶具', amount: 150,
        occurred_at: at(10, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: false, change_logs: [], tenant_id: T,
      },
      {
        _id: 'm-expense', direction: 'expense', category_key: 'reimbursement', category_text: '报销', amount: 70,
        occurred_at: at(11, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: false, change_logs: [], tenant_id: T,
      },
      {
        _id: 'm-pending', direction: 'income', category_key: 'other', category_text: '配件', amount: 90,
        occurred_at: at(12, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: false, deleted: false, change_logs: [], tenant_id: T,
      },
      {
        _id: 'm-settlement', direction: 'income', category_key: 'debt_settlement', category_text: '欠款回收', amount: 80,
        occurred_at: at(13, 4), store_id: 'doc_' + CUSTOMER, store_name_snapshot: '测试路 8 号', remark: '欠款结清',
        source_type: 'debt_settlement', confirmed: true, deleted: false, change_logs: [], tenant_id: T,
      },
      {
        _id: 'm-deleted', direction: 'income', category_key: 'other', category_text: '不应统计', amount: 999,
        occurred_at: at(14, 4), store_id: '', store_name_snapshot: '未关联门店', remark: '',
        source_type: 'manual', confirmed: true, deleted: true, change_logs: [], tenant_id: T,
      },
    ],
  };
}

function yearSeed() {
  return {
    users: [user(FINANCE, 'finance'), user(CUSTOMER, 'user', { shop_address: '测试路 8 号' }), user(ADMIN, 'admin')],
    requests: [],
    oil_records: [
      { _id: 'year-oil-old', user_openid: CUSTOMER, paid_amount: 10.01, debt_amount: 5, confirmed: true, recorded_at: new Date('2026-12-31T15:59:59.000Z'), tenant_id: T },
      { _id: 'next-year', user_openid: CUSTOMER, paid_amount: 99, confirmed: true, recorded_at: new Date('2026-12-31T16:00:00.000Z'), tenant_id: T },
      { _id: 'foreign-year', user_openid: OUTSIDER, paid_amount: 999, confirmed: true, recorded_at: new Date('2026-05-01T00:00:00.000Z'), tenant_id: FOREIGN },
    ],
    ledger_entries: [
      { _id: 'year-income', direction: 'income', category_text: '灶具', amount: 20.02, occurred_at: new Date('2026-01-01T00:00:00.000Z'), confirmed: true, deleted: false, tenant_id: T },
      { _id: 'year-expense', direction: 'expense', category_text: '报销', amount: 3.03, occurred_at: new Date('2026-05-01T00:00:00.000Z'), confirmed: true, deleted: false, tenant_id: T },
      { _id: 'year-pending', direction: 'income', category_text: '配件', amount: 100, occurred_at: new Date('2026-06-01T00:00:00.000Z'), confirmed: false, deleted: false, tenant_id: T },
      { _id: 'year-deleted', direction: 'income', category_text: '删除', amount: 100, occurred_at: new Date('2026-07-01T00:00:00.000Z'), confirmed: true, deleted: true, tenant_id: T },
    ],
  };
}

function disabledFinanceSeed() {
  const seed = baseSeed();
  seed.users = seed.users.map(function (row) {
    return row._openid === FINANCE ? Object.assign({}, row, { is_active: false }) : row;
  });
  return seed;
}

const results = [];

async function scenario(id, desc, seed, actor, fn, verify) {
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
    verdict = verify(actual, mock.snapshot);
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(verdict && verdict.pass), note: (verdict && verdict.note) || '' });
}

async function main() {
  await scenario('FJ-01', 'finance/overview 只回对账标量（无 ranking/rankBy）[P-04]', baseSeed(), FINANCE,
    () => ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'category' }),
    (res) => {
      const d = (res && res.data) || {};
      const keys = Object.keys(d).sort().join(',');
      return {
        pass: res.ok === true && keys === 'balance,expense,income,month,pendingCount' &&
          d.income === 530 && d.expense === 70 && d.balance === 460 && d.pendingCount === 2 &&
          d.ranking === undefined && d.rankBy === undefined,
        note: 'ok=' + res.ok + ' keys=' + keys + ' 收入=' + d.income + ' 支出=' + d.expense +
          ' 结余=' + d.balance + ' 待确认=' + d.pendingCount,
      };
    });

  await scenario('FJ-02', 'finance/annualOverview 只回年度标量（无 months/categoryBreakdown）[P-04]', yearSeed(), FINANCE,
    () => ledgerList.main({ action: 'annualOverview', year: '2026' }),
    (res) => {
      const d = (res && res.data) || {};
      const keys = Object.keys(d).sort().join(',');
      return {
        pass: res.ok === true && keys === 'balance,expense,income,year' &&
          d.year === '2026' && d.income === 30.03 && d.expense === 3.03 && d.balance === 27 &&
          d.months === undefined && d.categoryBreakdown === undefined,
        note: 'ok=' + res.ok + ' keys=' + keys + ' 年收入=' + d.income + ' 年支出=' + d.expense + ' 结余=' + d.balance,
      };
    });

  await scenario('FJ-03', 'finance/summary 只回账面三项（无人数/员工/记录数汇总）[P-04]', baseSeed(), FINANCE,
    () => userList.main({ action: 'summary' }),
    (res) => {
      const d = (res && res.data) || {};
      const keys = Object.keys(d).sort().join(',');
      return {
        pass: res.ok === true && keys === 'pendingRequests,periodPaid,totalDebt' &&
          d.totalDebt === 130 && d.periodPaid === 77 && d.pendingRequests === 2 &&
          d.totalUsers === undefined && d.activeUsers === undefined && d.staffCount === undefined &&
          d.customerCount === undefined && d.totalOilRecords === undefined,
        note: 'ok=' + res.ok + ' keys=' + keys + ' 欠款=' + d.totalDebt + ' 本期收款=' + d.periodPaid + ' 待接=' + d.pendingRequests,
      };
    });

  await scenario('FJ-04', 'finance 伪造 role/tenant/rankBy 不改变投影、不串租户 [P-02/P-04]', baseSeed(), FINANCE,
    async () => {
      const clean = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const forged = await ledgerList.main({
        action: 'overview', month: '2026-09', rankBy: 'store',
        role: 'admin', tenantId: FOREIGN, userId: 'doc_' + ADMIN,
      });
      const summary = await userList.main({ action: 'summary', role: 'admin', tenantId: FOREIGN });
      return { clean: clean, forged: forged, summary: summary };
    },
    (res) => {
      const cleanKeys = Object.keys((res.clean && res.clean.data) || {}).sort().join(',');
      const forgedKeys = Object.keys((res.forged && res.forged.data) || {}).sort().join(',');
      const summaryKeys = Object.keys((res.summary && res.summary.data) || {}).sort().join(',');
      return {
        pass: res.clean.ok === true && res.forged.ok === true && res.summary.ok === true &&
          cleanKeys === 'balance,expense,income,month,pendingCount' && forgedKeys === cleanKeys &&
          res.forged.data.income === 530 && res.forged.data.balance === 460 &&
          res.forged.data.ranking === undefined && res.forged.data.rankBy === undefined &&
          summaryKeys === 'pendingRequests,periodPaid,totalDebt' &&
          res.summary.data.totalDebt === 130 && res.summary.data.periodPaid === 77,
        note: '投影键=' + forgedKeys + ' 收入=' + res.forged.data.income +
          '（伪造 tenant 未混入外地 999/500） 汇总键=' + summaryKeys + ' 欠款=' + res.summary.data.totalDebt,
      };
    });

  await scenario('FJ-05', 'admin/overview 旧字段过渡兼容（rankBy/ranking 原样保留）', baseSeed(), ADMIN,
    async () => {
      const byCategory = await ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'category' });
      const byStore = await ledgerList.main({ action: 'overview', month: '2026-09', rankBy: 'store' });
      return { byCategory: byCategory, byStore: byStore };
    },
    (res) => {
      const d = (res.byCategory && res.byCategory.data) || {};
      const keys = Object.keys(d).sort().join(',');
      const cat = (d.ranking || []).map((row) => row.label + ':' + row.amount).join('|');
      const store = (((res.byStore || {}).data || {}).ranking || []).map((row) => row.label + ':' + row.amount).join('|');
      return {
        pass: res.byCategory.ok === true &&
          keys === 'balance,expense,income,month,pendingCount,rankBy,ranking' &&
          d.income === 530 && d.rankBy === 'category' &&
          cat === '加油:300|灶具:150|欠款回收:80' &&
          res.byStore.ok === true && res.byStore.data.rankBy === 'store' &&
          store === '测试路 8 号:380|未关联门店:150',
        note: 'keys=' + keys + ' 用途=' + cat + ' 门店=' + store,
      };
    });

  await scenario('FJ-06', 'admin/annualOverview 旧字段过渡兼容（12 月＋构成）', yearSeed(), ADMIN,
    () => ledgerList.main({ action: 'annualOverview', year: '2026' }),
    (res) => {
      const d = (res && res.data) || {};
      const keys = Object.keys(d).sort().join(',');
      const months = d.months || [];
      const december = months[11] || {};
      const categories = (d.categoryBreakdown || []).map((row) => row.label + ':' + row.amount).join('|');
      return {
        pass: res.ok === true && keys === 'balance,categoryBreakdown,expense,income,months,year' &&
          months.length === 12 && december.income === 10.01 &&
          d.income === 30.03 && d.expense === 3.03 && d.balance === 27 &&
          categories === '灶具:20.02|加油:10.01',
        note: 'keys=' + keys + ' 月数=' + months.length + ' 12月收入=' + december.income + ' 构成=' + categories,
      };
    });

  await scenario('FJ-07', 'admin/summary 旧汇总字段过渡兼容（人数/员工/记录数保留）', baseSeed(), ADMIN,
    () => userList.main({ action: 'summary' }),
    (res) => {
      const d = (res && res.data) || {};
      const keys = Object.keys(d).sort().join(',');
      return {
        pass: res.ok === true &&
          keys === 'activeUsers,customerCount,pendingRequests,periodPaid,staffCount,totalDebt,totalOilRecords,totalUsers' &&
          d.totalUsers === 4 && d.activeUsers === 4 && d.staffCount === 1 && d.customerCount === 1 &&
          d.totalOilRecords === 5 && d.totalDebt === 130 && d.periodPaid === 77 && d.pendingRequests === 2,
        note: 'keys=' + keys + ' 用户=' + d.totalUsers + ' 启用=' + d.activeUsers + ' 员工=' + d.staffCount +
          ' 客户=' + d.customerCount + ' 记录=' + d.totalOilRecords + ' 欠款=' + d.totalDebt,
      };
    });

  await scenario('FJ-08', 'staff/user 直接调用既有拒绝不变 [P-01]', baseSeed(), STAFF,
    async () => {
      const staffOverview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const staffAnnual = await ledgerList.main({ action: 'annualOverview', year: '2026' });
      const staffSummary = await userList.main({ action: 'summary' });
      mock.setOpenid(CUSTOMER);
      const userOverview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const userSummary = await userList.main({ action: 'summary' });
      return { codes: [staffOverview.code, staffAnnual.code, staffSummary.code, userOverview.code, userSummary.code] };
    },
    (res) => ({
      pass: res.codes.join(',') === 'FORBIDDEN,FORBIDDEN,FORBIDDEN,FORBIDDEN,FORBIDDEN',
      note: res.codes.join(','),
    }));

  await scenario('FJ-09', '停用 finance 仍被拒绝 [P-03]', disabledFinanceSeed(), FINANCE,
    async () => {
      const overview = await ledgerList.main({ action: 'overview', month: '2026-09' });
      const summary = await userList.main({ action: 'summary' });
      return { codes: [overview.code, summary.code] };
    },
    (res) => ({
      pass: res.codes.join(',') === 'FORBIDDEN,FORBIDDEN',
      note: res.codes.join(','),
    }));

  await scenario('FJ-10', 'finance/pendingRecords 只读且无分析字段；confirmRecord 仍拒绝 [P-05/F-08]', baseSeed(), FINANCE,
    async () => {
      const pending = await userList.main({ action: 'pendingRecords' });
      const denied = await userList.main({ action: 'confirmRecord', recordId: 'o-pending' });
      return { pending: pending, denied: denied };
    },
    (res, snapshot) => {
      const d = (res.pending && res.pending.data) || {};
      const list = d.list || [];
      const ids = list.map((row) => row._id).join(',');
      const keys = Object.keys(d).sort().join(',');
      const row = snapshot('oil_records').filter((item) => item._id === 'o-pending')[0] || {};
      return {
        pass: res.pending.ok === true && res.denied.ok === false && res.denied.code === 'FORBIDDEN' &&
          list.length === 1 && ids === 'o-pending' && keys === 'list,total' &&
          !/openid/i.test(JSON.stringify(list)) && row.confirmed === false,
        note: '待确认=[' + ids + '] keys=' + keys + ' confirm=' + res.denied.code +
          ' 仍未确认=' + (row.confirmed === false),
      };
    });

  await scenario('FJ-11', 'finance/list、detail 保持租户业务数据、分页与软删过滤', baseSeed(), FINANCE,
    async () => {
      const list = await ledgerList.main({ action: 'list', month: '2026-09' });
      const income = await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'm-income' });
      const deleted = await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'm-deleted' });
      return { list: list, income: income, deleted: deleted };
    },
    (res) => {
      const d = (res.list && res.list.data) || {};
      const ids = (d.list || []).map((row) => row.id).join(',');
      const keys = Object.keys(d).sort().join(',');
      return {
        pass: res.list.ok === true && keys === 'hasMore,list,month,nextCursor' &&
          d.hasMore === false && d.nextCursor === '' &&
          ids.indexOf('m-settlement') !== -1 && ids.indexOf('o-paid') !== -1 &&
          ids.indexOf('m-deleted') === -1 && ids.indexOf('o-pending') === -1 && ids.indexOf('o-debt') === -1 &&
          res.income.ok === true && res.income.data.entry.amount === 150 &&
          res.deleted.ok === false && res.deleted.code === 'NOT_FOUND',
        note: '流水键=' + keys + ' 含=[' + ids + '] 已删 detail=' + res.deleted.code,
      };
    });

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
  console.log('JADE-FINANCE PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  console.log('LIMIT: 内存替身（复用未改动的 mock-cloud.js），不代表真数据库权限、索引、部署或真机。');
  process.exitCode = fail > 0 ? 1 : 0;
}

main().catch(function (err) {
  console.error(err);
  process.exitCode = 1;
});
