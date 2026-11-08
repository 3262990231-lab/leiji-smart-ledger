/**
 * Record cases: oil amount + money + debt, and the "record on behalf of a customer"
 * path (B3).
 *
 * WHY: B3 is where money enters the system. Two things can go badly wrong here and
 * neither shows up as a crash: a record landing on the WRONG customer, and a
 * customer being able to write their own 收款/欠款. Both are covered below.
 *
 * NOTE ON DUPLICATION: same ~15 line require-hook as the other suites.
 *
 * USAGE: node tools/local-test/run-records.js
 * LIMIT: mock environment. Proves JS logic, NOT real database rules or deploy.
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
const oilRecord = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'index.js'));
const oilRequest = require(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));

const USER1 = 'openid_user1';
const USER2 = 'openid_user2';
const STAFF1 = 'openid_staff1';
const ADMIN = 'openid_admin';
const OFF_USER = 'openid_off_user';

function shopName(openid) {
  return '店-' + String(openid).replace('openid_', '');
}

function user(openid, role, extra) {
  return Object.assign(
    { _id: 'doc_' + openid, _openid: openid, nick_name: shopName(openid), role: role, is_active: true },
    extra || {}
  );
}

function req(id, owner, status) {
  return {
    _id: id,
    _openid: owner,
    user_openid: owner,
    contact_name: shopName(owner),
    amount: 100,
    expect_at: '',
    remark: '',
    status: status,
    handler_openid: '',
    handler_name: '',
    status_logs: [{ status: status, at: 0, by: owner, note: 'seed' }],
    created_at: 1,
    updated_at: 1,
  };
}

const SEED = {
  users: [
    user(USER1, 'user'),
    user(USER2, 'user'),
    user(STAFF1, 'staff'),
    user(ADMIN, 'admin'),
    user(OFF_USER, 'user', { is_active: false }),
  ],
  oil_records: [],
  requests: [
    req('q-accepted', USER2, 'accepted'),
    req('q-pending', USER2, 'pending'),
    req('q-cancelled', USER2, 'cancelled'),
    req('q-done', USER2, 'done'),
  ],
};

const results = [];

/** 第 22 轮：本地用例跑在"tenant_id 回填已完成"的世界里（种子数据补 tenant_id = 磊城，同时回归迁移函数） */
async function resetWithMigrate(seed) {
  mock.reset(seed || {});
  mock.setOpenid(''); // 控制台通道（无 OPENID）→ 迁移不受角色限制
  await require(path.join(ROOT, 'cloudfunctions', 'tenantMigrate', 'index.js')).main({});
}

async function run(id, desc, spec) {
  await resetWithMigrate(spec.seed || SEED);
  mock.setOpenid(spec.actor === undefined ? USER1 : spec.actor);

  let actual;
  try {
    actual = await spec.fn();
  } catch (err) {
    actual = { __threw: String((err && err.message) || err) };
  }

  let verdict;
  try {
    verdict = spec.check(actual, mock.snapshot);
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + ((err && err.message) || err) };
  }

  results.push({ id: id, desc: desc, pass: !!verdict.pass, note: verdict.note });
}

function code(res) {
  return res && res.ok === false ? res.code : 'OK';
}

async function main() {
  // ---------- 谁能写 ----------
  await run('W-01', 'an unregistered openid cannot write a record', {
    actor: 'openid_stranger',
    fn: () => oilRecord.main({ action: 'add', amount: 10 }),
    check: (res, snap) => ({
      pass: code(res) === 'FORBIDDEN' && snap('oil_records').length === 0,
      note: code(res) + ', rows=' + snap('oil_records').length,
    }),
  });

  await run('W-02', 'a disabled account cannot write a record', {
    actor: OFF_USER,
    fn: () => oilRecord.main({ action: 'add', amount: 10 }),
    check: (res) => ({ pass: code(res) === 'FORBIDDEN', note: code(res) }),
  });

  // ---------- 客户自己记：不能碰钱 ----------
  await run('W-03', 'a customer writing for themselves cannot set 收款/欠款', {
    fn: () => oilRecord.main({ action: 'add', amount: 10, paidAmount: 500, debtAmount: 800, payMethod: 'cash' }),
    check: (res, snap) => {
      const row = snap('oil_records')[0] || {};
      return {
        pass:
          res.ok === true &&
          row.user_openid === USER1 &&
          row.paid_amount === 0 &&
          row.debt_amount === 0 &&
          row.operator_openid === '',
        note: 'owner=' + row.user_openid + ' paid=' + row.paid_amount + ' debt=' + row.debt_amount,
      };
    },
  });

  await run('W-04', 'a customer passing somebody else userId still writes for themselves', {
    fn: () => oilRecord.main({ action: 'add', amount: 10, userId: 'doc_' + USER2 }),
    check: (res, snap) => {
      const row = snap('oil_records')[0] || {};
      return {
        pass: row.user_openid === USER1,
        note: 'owner=' + row.user_openid + ' (expected ' + USER1 + ')',
      };
    },
  });

  // ---------- 工作人员代录 ----------
  await run('W-05', 'staff records against a request: owner comes from the request, not the wire', {
    actor: STAFF1,
    fn: () =>
      oilRecord.main({
        action: 'add',
        requestId: 'q-accepted',
        amount: 120,
        user_openid: USER1, // 伪造字段，必须被忽略
        paidAmount: 300,
        debtAmount: 200,
        payMethod: 'transfer',
      }),
    check: (res, snap) => {
      const row = snap('oil_records')[0] || {};
      return {
        pass:
          res.ok === true &&
          row.user_openid === USER2 &&
          row.operator_openid === STAFF1 &&
          row.request_id === 'q-accepted' &&
          row.paid_amount === 300 &&
          row.debt_amount === 200 &&
          row.pay_method === 'transfer',
        note:
          'owner=' + row.user_openid + ' operator=' + row.operator_openid +
          ' paid=' + row.paid_amount + ' debt=' + row.debt_amount + ' method=' + row.pay_method,
      };
    },
  });

  await run('W-06', 'recording against an accepted request completes it (记账即完成)', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-accepted', amount: 120 }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'q-accepted')[0];
      return {
        pass: res.ok === true && res.data.requestStatus === 'done' && row.status === 'done' && (row.status_logs || []).length === 2,
        note: 'request.status=' + row.status + ' logs=' + (row.status_logs || []).length,
      };
    },
  });

  await run('W-07', 'staff can also record against a customer id (no request id)', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', userId: 'doc_' + USER1, amount: 30, paidAmount: 100, payMethod: 'cash' }),
    check: (res, snap) => {
      const row = snap('oil_records')[0] || {};
      return {
        pass: row.user_openid === USER1 && row.request_id === '' && row.paid_amount === 100,
        note: 'owner=' + row.user_openid + ' request_id=' + JSON.stringify(row.request_id) + ' paid=' + row.paid_amount,
      };
    },
  });

  await run('W-08', 'staff must name a request or a customer', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', amount: 30 }),
    check: (res, snap) => ({
      pass: code(res) === 'INVALID_PARAM' && snap('oil_records').length === 0,
      note: code(res) + ', rows=' + snap('oil_records').length,
    }),
  });

  await run('W-09', 'an unknown request id is NOT_FOUND', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'nope', amount: 30 }),
    check: (res) => ({ pass: code(res) === 'NOT_FOUND', note: code(res) }),
  });

  await run('W-10', 'a PENDING request cannot be recorded against (接单之前不能记账)', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-pending', amount: 30 }),
    check: (res, snap) => ({
      pass: code(res) === 'INVALID_PARAM' && snap('oil_records').length === 0,
      note: code(res) + ', rows=' + snap('oil_records').length,
    }),
  });

  await run('W-11', 'a CANCELLED request cannot be recorded against', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-cancelled', amount: 30 }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  // ---------- 金额校验 ----------
  await run('W-12', 'a negative payment is rejected', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-accepted', amount: 10, paidAmount: -1 }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('W-13', 'paying money without naming a method is rejected', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-accepted', amount: 10, paidAmount: 50 }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('W-14', 'an unknown payment method is rejected', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-accepted', amount: 10, paidAmount: 50, payMethod: 'btc' }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('W-15', 'pure debt (no payment, no method) is allowed', {
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'q-accepted', amount: 10, debtAmount: 200 }),
    check: (res, snap) => {
      const row = snap('oil_records')[0] || {};
      return {
        pass: res.ok === true && row.debt_amount === 200 && row.paid_amount === 0 && row.pay_method === '',
        note: 'debt=' + row.debt_amount + ' pay_method=' + JSON.stringify(row.pay_method),
      };
    },
  });

  // ---------- 返回体 ----------
  await run('W-16', 'the list never carries an openid and does expose the money fields', {
    fn: async () => {
      // 先自己记一笔，再读回来
      await oilRecord.main({ action: 'add', amount: 10 });
      return oilRecord.main({ action: 'list' });
    },
    check: (res) => {
      const row = (res.data && res.data.list && res.data.list[0]) || {};
      const leak = /openid/i.test(JSON.stringify(res));
      return {
        pass: !leak && row.paid_amount === 0 && row.debt_amount === 0,
        note: 'keys=' + Object.keys(row).join(',') + ' leak=' + leak,
      };
    },
  });

  // ---------- 欠款规则（B4：红字口径 / 超限限制 / 结清解除）----------
  // 阈值 2500 元（Y-3：需求方 2026-09-28 定案，在 utils/config.js 的 debt.limit；
  // 云函数 oilRequest 里那份 DEBT_LIMIT 必须同步，两个副本缺一不可）
  const testNow = new Date();
  const currentMonthPaidAt = new Date(testNow.getFullYear(), testNow.getMonth(), 20, 12, 0, 0);
  const previousMonthPaidAt = new Date(testNow.getFullYear(), testNow.getMonth() - 1, 15, 12, 0, 0);
  const DEBT_SEED = {
    users: [user(USER1, 'user'), user(USER2, 'user'), user(STAFF1, 'staff'), user(ADMIN, 'admin')],
    oil_records: [
      // USER1 欠 1000（用于金额口径断言；**没到 2500 的阈值**），USER2 欠 900（还没到）
      { _id: 'd1', user_openid: USER1, amount: 100, debt_amount: 600, paid_amount: 0, recorded_at: new Date('2026-09-20') },
      { _id: 'd2', user_openid: USER1, amount: 100, debt_amount: 400, paid_amount: 0, recorded_at: new Date('2026-09-21') },
      { _id: 'd3', user_openid: USER2, amount: 100, debt_amount: 900, paid_amount: 0, recorded_at: new Date('2026-09-22') },
      { _id: 'd4', user_openid: USER2, amount: 100, debt_amount: 0, paid_amount: 300, recorded_at: currentMonthPaidAt },
      // 上个月的收款：算"本期"时不该被算进来
      { _id: 'd5', user_openid: USER2, amount: 100, debt_amount: 0, paid_amount: 500, recorded_at: previousMonthPaidAt },
    ],
    requests: [],
  };

  // W-18 专用：欠款必须**达到 2500 的阈值**才该被拦。
  // 单独一份种子，不动上面那份"金额口径"种子 —— W-17/20/21/22 的金额断言因此不受影响。
  const DEBT_SEED_OVER = {
    users: DEBT_SEED.users,
    oil_records: [
      { _id: 'o1', user_openid: USER1, amount: 100, debt_amount: 2000, paid_amount: 0, recorded_at: new Date('2026-09-20') },
      { _id: 'o2', user_openid: USER1, amount: 100, debt_amount: 500, paid_amount: 0, recorded_at: new Date('2026-09-21') },
    ],
    requests: [],
  };

  await run('W-17', '累计欠款 = 该客户所有记录的 debt_amount 之和（红字口径）', {
    seed: DEBT_SEED,
    fn: () => oilRecord.main({ action: 'list' }),
    check: (res) => ({ pass: res.data.totalDebt === 1000, note: 'totalDebt=' + res.data.totalDebt }),
  });

  await run('W-18', '欠款达阈值 → 禁止提交新申报（Q-2 的保守默认）', {
    seed: DEBT_SEED_OVER,
    fn: () => oilRequest.main({ action: 'create', amount: 10 }),
    check: (res, snap) => ({
      pass: code(res) === 'FORBIDDEN' && snap('requests').length === 0,
      note: code(res) + ', requests=' + snap('requests').length + ', msg=' + (res.message || ''),
    }),
  });

  await run('W-19', '没到阈值 → 照常申报，并且列表带回自己的欠款额', {
    seed: DEBT_SEED,
    actor: USER2,
    fn: async () => {
      const created = await oilRequest.main({ action: 'create', amount: 10 });
      const listed = await oilRequest.main({ action: 'list' });
      return { created: created, debt: listed.data.totalDebt };
    },
    check: (res) => ({
      pass: res.created.ok === true && res.debt === 900,
      note: 'create=' + code(res.created) + ', totalDebt=' + res.debt,
    }),
  });

  await run('W-20', '管理员标记已结清 → 欠款归零、限制解除（Q-3）', {
    seed: DEBT_SEED,
    actor: ADMIN,
    fn: async () => {
      const settled = await userList.main({ action: 'settleDebt', userId: 'doc_' + USER1 });
      mock.setOpenid(USER1);
      const after = await oilRecord.main({ action: 'list' });
      const created = await oilRequest.main({ action: 'create', amount: 10 });
      return { cleared: settled.data && settled.data.cleared, debt: after.data.totalDebt, created: created };
    },
    check: (res) => ({
      pass: res.cleared === 1000 && res.debt === 0 && res.created.ok === true,
      note: 'cleared=' + res.cleared + ', totalDebt=' + res.debt + ', create=' + code(res.created),
    }),
  });

  await run('W-21', '账面汇总：累计欠款 / 本期收款（按自然月）/ 待接单数', {
    seed: DEBT_SEED,
    actor: ADMIN,
    fn: () => userList.main({ action: 'summary' }),
    check: (res) => ({
      // 累计欠款 1000+900；本期收款只算本月 300，上月 500 不算
      pass: res.data.totalDebt === 1900 && res.data.periodPaid === 300 && res.data.pendingRequests === 0,
      note:
        'totalDebt=' + res.data.totalDebt + ', periodPaid=' + res.data.periodPaid +
        ', pendingRequests=' + res.data.pendingRequests,
    }),
  });

  await run('W-22', '用户列表带上每个客户自己的累计欠款', {
    seed: DEBT_SEED,
    actor: ADMIN,
    fn: () => userList.main({ action: 'list', pageSize: 20 }),
    check: (res) => {
      const debts = {};
      (res.data.list || []).forEach((u) => {
        debts[u.nick_name] = u.total_debt;
      });
      return {
        pass: debts[shopName(USER1)] === 1000 && debts[shopName(USER2)] === 900,
        note: JSON.stringify(debts),
      };
    },
  });

  // ---------- 暂时解开（第 4 轮）：欠款超限的第二种解除方式 ----------
  // 口径：超限（≥2500）时，`users.debt_unlock_until` 未到期 → 放行；到期或没写 → 照拦。
  // 解除动作是 `userList/unlockDebt`（仅 admin），天数由 `DEBT_UNLOCK_DAYS` 决定。
  const DAY_MS = 24 * 60 * 60 * 1000;
  const unlockSeed = function (unlockUntil) {
    return {
      users: [
        user(USER1, 'user', unlockUntil ? { debt_unlock_until: unlockUntil } : {}),
        user(STAFF1, 'staff'),
        user(ADMIN, 'admin'),
      ],
      oil_records: [
        { _id: 'u1', user_openid: USER1, amount: 100, debt_amount: 2500, paid_amount: 0, recorded_at: new Date('2026-09-20') },
      ],
      requests: [],
    };
  };

  await run('W-23', '超限且没解锁 → 拒（第 4 轮：两种解除方式里的"都没用"）', {
    seed: unlockSeed(0),
    fn: () => oilRequest.main({ action: 'create', amount: 10 }),
    check: (res, snap) => ({
      pass: code(res) === 'FORBIDDEN' && snap('requests').length === 0,
      note: code(res) + ', requests=' + snap('requests').length,
    }),
  });

  await run('W-24', '超限但解锁未到期 → 放行', {
    seed: unlockSeed(Date.now() + 10 * DAY_MS),
    fn: () => oilRequest.main({ action: 'create', amount: 10 }),
    check: (res, snap) => ({
      pass: res.ok === true && snap('requests').length === 1,
      note: code(res) + ', requests=' + snap('requests').length,
    }),
  });

  await run('W-25', '解锁已到期 → 又拒（到期自动恢复，不做定时任务）', {
    seed: unlockSeed(Date.now() - 1000),
    fn: () => oilRequest.main({ action: 'create', amount: 10 }),
    check: (res, snap) => ({
      pass: code(res) === 'FORBIDDEN' && snap('requests').length === 0,
      note: code(res) + ', requests=' + snap('requests').length,
    }),
  });

  await run('W-26', '非 admin 调 unlockDebt → FORBIDDEN，字段不许被写', {
    seed: unlockSeed(0),
    actor: STAFF1,
    fn: () => userList.main({ action: 'unlockDebt', userId: 'doc_' + USER1 }),
    check: (res, snap) => {
      const row = snap('users').filter((u) => u._openid === USER1)[0] || {};
      return {
        pass: code(res) === 'FORBIDDEN' && !row.debt_unlock_until,
        note: code(res) + ', until=' + JSON.stringify(row.debt_unlock_until),
      };
    },
  });

  await run('W-27', 'admin 调 unlockDebt → 写 30 天后的到期时间，随后该用户能申报', {
    seed: unlockSeed(0),
    actor: ADMIN,
    fn: async () => {
      const before = Date.now();
      const unlocked = await userList.main({ action: 'unlockDebt', userId: 'doc_' + USER1 });
      mock.setOpenid(USER1);
      const created = await oilRequest.main({ action: 'create', amount: 10 });
      return { before: before, unlocked: unlocked, created: code(created) };
    },
    check: (res, snap) => {
      const row = snap('users').filter((u) => u._openid === USER1)[0] || {};
      const until = Number((res.unlocked && res.unlocked.data && res.unlocked.data.unlockUntil) || 0);
      const days = Math.round((until - res.before) / DAY_MS);
      return {
        pass:
          res.created === 'OK' &&
          days >= 29 && days <= 31 &&
          Number(row.debt_unlock_until) === until,
        note: 'until≈' + days + '天后, create=' + res.created + ', 字段已写=' + (Number(row.debt_unlock_until) === until),
      };
    },
  });

  // ---------- 第 6 轮：结清即作废（需求方 2026-09-29 原话"结清就作废"）----------
  await run('W-29', '解锁中 → 管理员结清 → 解锁窗口被清零，且账清了照常能申报', {
    seed: unlockSeed(Date.now() + 10 * DAY_MS),
    actor: ADMIN,
    fn: async () => {
      const settled = await userList.main({ action: 'settleDebt', userId: 'doc_' + USER1 });
      mock.setOpenid(USER1);
      const created = await oilRequest.main({ action: 'create', amount: 10 });
      return { settled: code(settled), created: code(created) };
    },
    check: (res, snap) => {
      const row = snap('users').filter((u) => u._openid === USER1)[0] || {};
      return {
        pass:
          res.settled === 'OK' &&
          Number(row.debt_unlock_until) === 0 &&
          Number(row.debt_settled_total) === 2500 &&
          res.created === 'OK',
        note:
          'settle=' + res.settled + ', until=' + JSON.stringify(row.debt_unlock_until) +
          ', settledTotal=' + row.debt_settled_total + ', create=' + res.created,
      };
    },
  });

  await run('W-30', '结清后再新欠超限 → 立刻被拦（旧解锁窗口不许复活）', {
    seed: unlockSeed(Date.now() + 10 * DAY_MS),
    actor: ADMIN,
    fn: async () => {
      await userList.main({ action: 'settleDebt', userId: 'doc_' + USER1 });
      const added = await oilRecord.main({ action: 'add', userId: 'doc_' + USER1, amount: 100, debtAmount: 2500 });
      mock.setOpenid(USER1);
      const created = await oilRequest.main({ action: 'create', amount: 10 });
      return { added: code(added), created: code(created) };
    },
    check: (res, snap) => {
      const row = snap('users').filter((u) => u._openid === USER1)[0] || {};
      return {
        pass:
          res.added === 'OK' && res.created === 'FORBIDDEN' &&
          snap('requests').length === 0 && Number(row.debt_unlock_until) === 0,
        note:
          'add=' + res.added + ', create=' + res.created + ', requests=' + snap('requests').length +
          ', until=' + JSON.stringify(row.debt_unlock_until),
      };
    },
  });

  // ---------- 第 6 轮：记账要管理端确认才入账（需求方"所有的订单在管理处确认才能入真正的账"）----------
  const CONFIRM_SEED = {
    users: [user(USER1, 'user'), user(STAFF1, 'staff'), user(ADMIN, 'admin')],
    oil_records: [
      // 工作人员代录的一笔（**待确认**）：欠 800 —— 客户看不到、不进账面、不参与超限
      { _id: 'c1', user_openid: USER1, amount: 50, paid_amount: 0, debt_amount: 800, confirmed: false, operator_openid: STAFF1, request_id: '', recorded_at: new Date('2026-09-25') },
      // 老记录（**没有 confirmed 字段**）：欠 400 —— 必须当成已确认（旧数据兼容）
      { _id: 'c0', user_openid: USER1, amount: 50, paid_amount: 0, debt_amount: 400, request_id: '', recorded_at: new Date('2026-09-24') },
    ],
    requests: [],
  };

  await run('W-31', '待确认的记账不进客户的欠款（红字只算已确认的）', {
    seed: CONFIRM_SEED,
    fn: () => oilRecord.main({ action: 'list' }),
    check: (res) => ({
      pass: res.data.totalDebt === 400 && (res.data.list || []).length === 1,
      note: 'totalDebt=' + res.data.totalDebt + '（期望 400：只有老记录） rows=' + (res.data.list || []).length,
    }),
  });

  await run('W-32', '管理员确认 → 该笔进账面（欠款 400 → 1200）', {
    seed: CONFIRM_SEED,
    actor: ADMIN,
    fn: async () => {
      const confirmed = await userList.main({ action: 'confirmRecord', recordId: 'c1' });
      mock.setOpenid(USER1);
      const after = await oilRecord.main({ action: 'list' });
      return { confirmed: code(confirmed), debt: after.data.totalDebt };
    },
    check: (res, snap) => {
      const row = snap('oil_records').find((r) => r._id === 'c1') || {};
      return {
        pass: res.confirmed === 'OK' && res.debt === 1200 && row.confirmed === true && !!row.confirmed_by_name,
        note: 'confirm=' + res.confirmed + ' totalDebt=' + res.debt + ' field=' + row.confirmed + ' by=' + JSON.stringify(row.confirmed_by_name),
      };
    },
  });

  await run('W-33', '旧数据兼容：没有 confirmed 字段的记录照样进账面（管理端 summary 也认）', {
    seed: CONFIRM_SEED,
    actor: ADMIN,
    fn: () => userList.main({ action: 'summary' }),
    check: (res) => ({
      pass: res.data.totalDebt === 400,
      note: 'summary.totalDebt=' + res.data.totalDebt + '（期望 400：老记录算数、待确认的不算）',
    }),
  });

  await run('W-34', '非管理员调 confirmRecord → FORBIDDEN，记录不许被改', {
    seed: CONFIRM_SEED,
    actor: STAFF1,
    fn: () => userList.main({ action: 'confirmRecord', recordId: 'c1' }),
    check: (res, snap) => {
      const row = snap('oil_records').find((r) => r._id === 'c1') || {};
      return {
        pass: code(res) === 'FORBIDDEN' && row.confirmed === false,
        note: code(res) + ', confirmed=' + row.confirmed,
      };
    },
  });

  await run('W-35', '待确认的欠款不触发超限；确认后累计到位 → 开始拦', {
    seed: {
      users: [user(USER1, 'user'), user(ADMIN, 'admin')],
      oil_records: [
        { _id: 'c2', user_openid: USER1, amount: 100, paid_amount: 0, debt_amount: 2600, confirmed: false, request_id: '', recorded_at: new Date('2026-09-25') },
      ],
      requests: [],
    },
    fn: async () => {
      const before = await oilRequest.main({ action: 'create', amount: 10 });
      mock.setOpenid(ADMIN);
      await userList.main({ action: 'confirmRecord', recordId: 'c2' });
      mock.setOpenid(USER1);
      const after = await oilRequest.main({ action: 'create', amount: 10 });
      return { before: code(before), after: code(after) };
    },
    check: (res, snap) => ({
      pass: res.before === 'OK' && res.after === 'FORBIDDEN' && snap('requests').length === 1,
      note: '未确认时=' + res.before + ' 确认后=' + res.after + ' requests=' + snap('requests').length,
    }),
  });

  await run('W-36', '已终止的申报单不能再记账（终止 = 管理端强制中止）', {
    seed: {
      users: [user(USER1, 'user'), user(STAFF1, 'staff')],
      oil_records: [],
      requests: [Object.assign(req('t1', USER1, 'terminated'), { confirmed: true })],
    },
    actor: STAFF1,
    fn: () => oilRecord.main({ action: 'add', requestId: 't1', amount: 10 }),
    check: (res, snap) => ({
      pass: code(res) === 'INVALID_PARAM' && snap('oil_records').length === 0,
      note: code(res) + ', rows=' + snap('oil_records').length,
    }),
  });

  // ---------- 岗位权限（B-12：finance 的边界）----------
  // 口径（docs/05 Q-5 / docs/72 B7）：财务 = 账面（userList/summary）+ 全部订单（含终态）；
  // **不含用户管理** —— 列表 / 启停 / 结清仍然只给老板。
  const FINANCE1 = 'openid_finance1';
  const OFF_FINANCE = 'openid_off_finance';

  // 四张单：待接 / 已接 / 已完成 / 已取消，用来验证"财务看全部、工作人员只看待处理"
  const SCOPE_SEED = {
    users: [
      user(USER1, 'user'),
      user(STAFF1, 'staff'),
      user(FINANCE1, 'finance'),
      user(OFF_FINANCE, 'finance', { is_active: false }),
      user(ADMIN, 'admin'),
    ],
    oil_records: [],
    requests: [
      req('f-pending', USER1, 'pending'),
      req('f-accepted', USER1, 'accepted'),
      req('f-done', USER1, 'done'),
      req('f-cancelled', USER1, 'cancelled'),
    ],
  };

  await run('F-01', '财务能看账面，但用户管理动作只给老板（停用的财务账号也被拒）', {
    seed: SCOPE_SEED,
    actor: FINANCE1,
    fn: async () => {
      const summary = await userList.main({ action: 'summary' });
      const list = await userList.main({ action: 'list' });
      const settle = await userList.main({ action: 'settleDebt', userId: 'doc_' + USER1 });
      mock.setOpenid(OFF_FINANCE);
      const offSummary = await userList.main({ action: 'summary' });
      return { summary: code(summary), list: code(list), settle: code(settle), off: code(offSummary) };
    },
    check: (res) => ({
      pass:
        res.summary === 'OK' &&
        res.list === 'FORBIDDEN' &&
        res.settle === 'FORBIDDEN' &&
        res.off === 'FORBIDDEN',
      note: 'summary=' + res.summary + ', list=' + res.list + ', settle=' + res.settle + ', offFinance=' + res.off,
    }),
  });

  await run('F-02', '订单可见范围：财务看全部（含终态），工作人员只看待处理', {
    seed: SCOPE_SEED,
    actor: FINANCE1,
    fn: async () => {
      const fin = await oilRequest.main({ action: 'list', scope: 'all' });
      mock.setOpenid(STAFF1);
      const staff = await oilRequest.main({ action: 'list', scope: 'all' });
      return {
        fin: (fin.data.list || []).map((r) => r.status).sort().join('/'),
        staff: (staff.data.list || []).map((r) => r.status).sort().join('/'),
      };
    },
    check: (res) => ({
      pass: res.fin === 'accepted/cancelled/done/pending' && res.staff === 'accepted/pending',
      note: 'finance=' + res.fin + '  staff=' + res.staff,
    }),
  });

  await run('F-03', '财务能接单并留下经手人快照；客户仍不能替别人推进（回归）', {
    seed: SCOPE_SEED,
    actor: FINANCE1,
    fn: async () => {
      const accept = await oilRequest.main({ action: 'updateStatus', requestId: 'f-pending', status: 'accepted' });
      mock.setOpenid(USER1);
      const ownJump = await oilRequest.main({ action: 'updateStatus', requestId: 'f-accepted', status: 'done' });
      return { accept: code(accept), ownJump: code(ownJump) };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'f-pending') || {};
      return {
        pass:
          res.accept === 'OK' &&
          row.status === 'accepted' &&
          row.handler_openid === FINANCE1 &&
          res.ownJump === 'FORBIDDEN',
        note: 'accept=' + res.accept + ', handler=' + (row.handler_openid ? 'set' : 'empty') + ', ownerJump=' + res.ownJump,
      };
    },
  });

  await run('F-04', '财务改预约时间生效且不动状态；普通用户仍被拒', {
    seed: SCOPE_SEED,
    actor: FINANCE1,
    fn: async () => {
      const edited = await oilRequest.main({ action: 'updateExpectAt', requestId: 'f-accepted', expectAt: '明天下午' });
      mock.setOpenid(USER1);
      const denied = await oilRequest.main({ action: 'updateExpectAt', requestId: 'f-accepted', expectAt: '后天' });
      return { edited: code(edited), denied: code(denied) };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'f-accepted') || {};
      return {
        pass:
          res.edited === 'OK' &&
          row.expect_at === '明天下午' &&
          row.status === 'accepted' &&
          res.denied === 'FORBIDDEN',
        note: 'edit=' + res.edited + ', expect=' + row.expect_at + ', status=' + row.status + ', denied=' + res.denied,
      };
    },
  });

  await run('F-05', '财务完成订单：一次写入加油量 + 收款 + 欠款，单子推到已完成', {
    seed: SCOPE_SEED,
    actor: FINANCE1,
    fn: () => oilRecord.main({ action: 'add', requestId: 'f-accepted', amount: 80, paidAmount: 600, debtAmount: 200, payMethod: 'transfer' }),
    check: (res, snap) => {
      const record = snap('oil_records')[0] || {};
      const order = snap('requests').find((r) => r._id === 'f-accepted') || {};
      return {
        pass:
          res.ok === true &&
          record.paid_amount === 600 &&
          record.debt_amount === 200 &&
          record.pay_method === 'transfer' &&
          record.operator_openid === FINANCE1 &&
          order.status === 'done',
        note:
          'paid=' + record.paid_amount + ', debt=' + record.debt_amount + ', method=' + record.pay_method +
          ', order=' + order.status,
      };
    },
  });

  // ---------- R4-C-01：聚合默认只回 20 组（真云行为），25 个客户不能漏算 ----------
  // C 第 4 轮报的【必须改】：userList.debtReport 的两条 group 管道没写 limit，
  // 真云只回前 20 组 → 账面总额漏算、第 21 个之后的"已结清"丢失（欠款被高估）。
  // mock 已模拟"默认 20 组"，所以这条在没修之前**必须是红的**。
  const MANY = [];
  const MANY_RECORDS = [];
  for (let i = 1; i <= 25; i += 1) {
    const oid = 'openid_many_' + (i < 10 ? '0' + i : String(i));
    MANY.push(user(oid, 'user', { debt_settled_total: 10 }));
    MANY_RECORDS.push({
      _id: 'm' + i,
      user_openid: oid,
      amount: 10,
      debt_amount: 100,
      paid_amount: 0,
      recorded_at: new Date('2026-09-25'),
    });
  }
  const MANY_SEED = {
    users: MANY.concat([user(ADMIN, 'admin')]),
    oil_records: MANY_RECORDS,
    requests: [],
  };

  await run('W-28', '25 个客户：聚合不许被"默认 20 组"截断（R4-C-01）', {
    seed: MANY_SEED,
    actor: ADMIN,
    fn: async () => {
      const summary = await userList.main({ action: 'summary' });
      const list = await userList.main({ action: 'list', pageSize: 100 });
      const rows = (list.data && list.data.list) || [];
      const last = rows.filter((x) => x.nick_name === '店-many_25')[0] || {};
      return { totalDebt: summary.data && summary.data.totalDebt, lastDebt: last.total_debt, rows: rows.length };
    },
    check: (res) => ({
      pass: res.totalDebt === 2250 && res.lastDebt === 90 && res.rows === 26,
      note: 'totalDebt=' + res.totalDebt + ' (期望 2250)  第25人=' + res.lastDebt + ' (期望 90)  行数=' + res.rows,
    }),
  });

  let pass = 0;
  let fail = 0;
  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');
  results.forEach(function (r) {
    if (r.pass) pass += 1;
    else fail += 1;
    console.log([r.id.padEnd(5), (r.pass ? 'PASS' : 'FAIL').padEnd(6), r.desc + ' -> ' + r.note].join('  '));
  });

  console.log('');
  console.log('========================================');
  console.log('PASS=' + pass + '  FAIL=' + fail + '  DEFECT=0  (total ' + results.length + ')');
  console.log('LIMIT: mock environment. Proves JS logic, not real DB rules, deploy or the device.');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
