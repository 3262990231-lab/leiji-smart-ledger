/**
 * Request cases: the oil-request state machine and its privilege boundary (B2).
 *
 * WHY THESE CASES EXIST: B2 is the first feature with a **writable order-like object**.
 * Everything dangerous lives here: who may create, who may see whose row, who may
 * move a state, and which moves are forbidden. "Looks right" is not evidence.
 *
 * NOTE ON DUPLICATION: same ~15 line require-hook as the other suites (see
 * run-services.js for why it is not extracted yet).
 *
 * USAGE: node tools/local-test/run-requests.js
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
const oilRequest = require(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));

const S = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DONE: 'done',
  CANCELLED: 'cancelled',
  TERMINATED: 'terminated', // 第 6 轮：管理端强制中止（原叫"停单"）
};

const USER1 = 'openid_user1';
const USER2 = 'openid_user2';
const STAFF1 = 'openid_staff1';
const FINANCE = 'openid_finance';
const ADMIN = 'openid_admin';
const OFF_USER = 'openid_off_user';
const OFF_STAFF = 'openid_off_staff';

/** 门店名：故意不含 'openid' 字样，否则 Q-13 的"不许泄漏 openid"检查会被测试数据自己喂出假阳性 */
function shopName(openid) {
  return '店-' + String(openid).replace('openid_', '');
}

function user(openid, role, extra) {
  return Object.assign(
    { _id: 'doc_' + openid, _openid: openid, nick_name: shopName(openid), role: role, is_active: true },
    extra || {}
  );
}

function req(id, owner, status, extra) {
  return Object.assign(
    {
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
    },
    extra || {}
  );
}

const USERS = [
  user(USER1, 'user'),
  user(USER2, 'user'),
  user(STAFF1, 'staff'),
  user(ADMIN, 'admin'),
  user(OFF_USER, 'user', { is_active: false }),
  user(OFF_STAFF, 'staff', { is_active: false }),
];

const SEED = {
  users: USERS,
  requests: [
    req('r1', USER1, S.PENDING, { created_at: 3 }),
    req('r2', USER2, S.PENDING, { created_at: 2 }),
    req('r3', USER1, S.DONE, { created_at: 1 }),
    req('r4', USER1, S.ACCEPTED, { created_at: 4 }),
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
  // 允许用例自带种子（spec.seed）；不写就用默认 SEED —— 与 run-records / run-features 同款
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
  // ---------- 入口与创建 ----------
  await run('Q-01', 'no OPENID -> UNAUTHORIZED', {
    actor: '',
    fn: () => oilRequest.main({ action: 'create', amount: 100 }),
    check: (res) => ({ pass: code(res) === 'UNAUTHORIZED', note: code(res) }),
  });

  await run('Q-02', 'an unregistered openid cannot create a request', {
    actor: 'openid_stranger',
    fn: () => oilRequest.main({ action: 'create', amount: 100 }),
    check: (res, snap) => ({
      pass: code(res) === 'FORBIDDEN' && snap('requests').length === 4,
      note: code(res) + ', rows=' + snap('requests').length,
    }),
  });

  await run('Q-03', 'a forged user_openid is ignored (row belongs to the caller)', {
    fn: () => oilRequest.main({ action: 'create', amount: 50, user_openid: USER2, _openid: USER2 }),
    check: (res, snap) => {
      const mine = snap('requests').filter((r) => r.amount === 50);
      return {
        pass: mine.length === 1 && mine[0].user_openid === USER1,
        note: 'created owner=' + (mine[0] && mine[0].user_openid),
      };
    },
  });

  await run('Q-04', 'amount must be > 0', {
    fn: () => oilRequest.main({ action: 'create', amount: 0 }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('Q-05', 'amount is capped at 10000', {
    fn: () => oilRequest.main({ action: 'create', amount: 10001 }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('Q-06', 'an over-long remark is rejected', {
    fn: () => oilRequest.main({ action: 'create', amount: 10, remark: 'x'.repeat(101) }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('Q-07', 'a disabled account cannot create', {
    actor: OFF_USER,
    fn: () => oilRequest.main({ action: 'create', amount: 10 }),
    check: (res) => ({ pass: code(res) === 'FORBIDDEN', note: code(res) }),
  });

  // ---------- 查询范围 ----------
  await run('Q-08', 'list returns only my own rows', {
    fn: () => oilRequest.main({ action: 'list' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).join(',');
      return { pass: ids === 'r4,r1,r3', note: 'ids=' + ids + ' scope=' + res.data.scope };
    },
  });

  await run('Q-09', 'a plain user passing scope:all still gets only their own rows', {
    fn: () => oilRequest.main({ action: 'list', scope: 'all' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).join(',');
      return { pass: ids === 'r4,r1,r3' && res.data.scope === 'mine', note: 'ids=' + ids + ' scope=' + res.data.scope };
    },
  });

  await run('Q-10', 'staff with scope:all sees only the OPEN orders (Q-5: 工作人员 = 待处理订单)', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'list', scope: 'all' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).sort().join(',');
      // r3 是 done、r4 是 accepted、r1/r2 是 pending —— 前三者里只有终态被挡掉
      return {
        pass: ids === 'r1,r2,r4' && res.data.scope === 'all',
        note: 'ids=' + ids + ' (r3=done 应被挡掉)',
      };
    },
  });

  await run('Q-30', 'the boss (admin) DOES see finished rows as well', {
    actor: ADMIN,
    fn: () => oilRequest.main({ action: 'list', scope: 'all' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).sort().join(',');
      return { pass: ids === 'r1,r2,r3,r4', note: 'ids=' + ids };
    },
  });

  await run('Q-11', 'staff can filter by status', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'list', scope: 'all', status: S.PENDING }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).sort().join(',');
      return { pass: ids === 'r1,r2', note: 'ids=' + ids };
    },
  });

  await run('Q-12', 'an unknown status filter is rejected', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'list', scope: 'all', status: 'whatever' }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('Q-13', 'the payload never carries an openid', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'list', scope: 'all' }),
    check: (res) => {
      const text = JSON.stringify(res);
      const leak = /openid/i.test(text);
      return { pass: !leak, note: 'keys=' + Object.keys((res.data.list || [])[0] || {}).join(',') };
    },
  });

  // ---------- 状态机 ----------
  await run('Q-14', 'a user may cancel their own pending request', {
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.CANCELLED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return { pass: res.ok === true && row.status === S.CANCELLED, note: 'status=' + row.status };
    },
  });

  await run('Q-15', 'a user may NOT cancel once it has been accepted', {
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r4', status: S.CANCELLED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r4')[0];
      // r4 是 USER1 自己的单，但状态已是 accepted —— 客户撤销只允许发生在 pending
      return {
        pass: code(res) === 'FORBIDDEN' && row.status === S.ACCEPTED,
        note: code(res) + ', status=' + row.status,
      };
    },
  });

  await run('Q-16', 'a user may not touch somebody else row', {
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r2', status: S.CANCELLED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r2')[0];
      return { pass: code(res) === 'FORBIDDEN' && row.status === S.PENDING, note: code(res) + ', status=' + row.status };
    },
  });

  await run('Q-17', 'a plain user cannot accept a request (advance is staff-only)', {
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.ACCEPTED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return { pass: code(res) === 'FORBIDDEN' && row.status === S.PENDING, note: code(res) + ', status=' + row.status };
    },
  });

  await run('Q-18', 'staff walks the happy path pending -> accepted -> done (only four states exist)', {
    actor: STAFF1,
    fn: async () => {
      const a = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.ACCEPTED });
      const b = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.DONE });
      return { a: a, b: b };
    },
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return {
        pass: row.status === S.DONE && res.a.ok && res.b.ok,
        note: 'final=' + row.status + ' logs=' + (row.status_logs || []).length + ' handler=' + row.handler_name,
      };
    },
  });

  await run('Q-19', 'the first staff member to touch it is recorded as the handler', {
    actor: STAFF1,
    fn: async () => {
      await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.ACCEPTED });
      // 第二个工作人员再推一次，经手人不应被覆盖
      mock.setOpenid(ADMIN);
      await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.DONE });
      return {};
    },
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return {
        pass: row.handler_name === shopName(STAFF1),
        note: 'handler=' + row.handler_name + ' status=' + row.status,
      };
    },
  });

  await run('Q-20', 'a status may not be skipped (pending -> done)', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.DONE }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return { pass: code(res) === 'INVALID_PARAM' && row.status === S.PENDING, note: code(res) + ', status=' + row.status };
    },
  });

  await run('Q-21', 'a terminal status cannot be reverted (done -> accepted)', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r3', status: S.ACCEPTED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r3')[0];
      return { pass: code(res) === 'INVALID_PARAM' && row.status === S.DONE, note: code(res) + ', status=' + row.status };
    },
  });

  await run('Q-25', 'the removed fifth state is gone: "delivering" is not a valid target', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: 'delivering' }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return { pass: code(res) === 'INVALID_PARAM' && row.status === S.PENDING, note: code(res) + ', status=' + row.status };
    },
  });

  // ---------- 预约时间（字段，不是状态） ----------
  await run('Q-26', 'a plain user cannot change the appointment time', {
    fn: () => oilRequest.main({ action: 'updateExpectAt', requestId: 'r1', expectAt: '明天上午' }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return {
        pass: code(res) === 'FORBIDDEN' && row.expect_at === '',
        note: code(res) + ', expect_at=' + JSON.stringify(row.expect_at),
      };
    },
  });

  await run('Q-27', 'staff changes the appointment time WITHOUT touching the status', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateExpectAt', requestId: 'r1', expectAt: '周三下午' }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return {
        pass: code(res) === 'OK' && row.expect_at === '周三下午' && row.status === S.PENDING,
        note: 'expect_at=' + JSON.stringify(row.expect_at) + ' status=' + row.status,
      };
    },
  });

  await run('Q-28', 'an over-long appointment time is rejected', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateExpectAt', requestId: 'r1', expectAt: 'x'.repeat(21) }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('Q-29', 'a finished request cannot have its appointment time changed', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateExpectAt', requestId: 'r3', expectAt: '下周一' }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r3')[0];
      return {
        pass: code(res) === 'INVALID_PARAM' && row.expect_at === '',
        note: code(res) + ', expect_at=' + JSON.stringify(row.expect_at),
      };
    },
  });

  await run('Q-22', 'staff may cancel a pending request', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r2', status: S.CANCELLED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r2')[0];
      return { pass: res.ok === true && row.status === S.CANCELLED, note: 'status=' + row.status };
    },
  });

  await run('Q-23', 'a disabled staff member cannot accept anything', {
    actor: OFF_STAFF,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.ACCEPTED }),
    check: (res, snap) => {
      const row = snap('requests').filter((r) => r._id === 'r1')[0];
      return { pass: code(res) === 'FORBIDDEN' && row.status === S.PENDING, note: code(res) + ', status=' + row.status };
    },
  });

  await run('Q-24', 'a missing request id is NOT_FOUND, not a silent success', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'nope', status: S.ACCEPTED }),
    check: (res) => ({ pass: code(res) === 'NOT_FOUND', note: code(res) }),
  });

  // ---------- 订单备注（第 6 轮：需求方 2026-09-29"所有的订单要有备注功能"）----------
  await run('Q-31', 'staff adds an order remark: appended, with a name snapshot and no openid in the reply', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateRemark', requestId: 'r1', remark: '客户说下午三点后送' }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      const notes = row.remarks || [];
      const leaked = /openid/i.test(JSON.stringify(res));
      return {
        pass:
          res.ok === true &&
          notes.length === 1 &&
          notes[0].text === '客户说下午三点后送' &&
          notes[0].by_name === shopName(STAFF1) &&
          !leaked,
        note:
          'notes=' + notes.length + ', by=' + ((notes[0] || {}).by_name || '') +
          ', leak=' + leaked,
      };
    },
  });

  await run('Q-32', 'the customer cannot add an order remark (internal only), and nothing is written', {
    fn: () => oilRequest.main({ action: 'updateRemark', requestId: 'r1', remark: '我自己加' }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      return {
        pass: code(res) === 'FORBIDDEN' && !(row.remarks && row.remarks.length),
        note: code(res) + ', notes=' + ((row.remarks || []).length),
      };
    },
  });

  await run('Q-33', 'an empty remark is INVALID_PARAM and writes nothing', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateRemark', requestId: 'r1', remark: '   ' }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      return {
        pass: code(res) === 'INVALID_PARAM' && !(row.remarks && row.remarks.length),
        note: code(res) + ', notes=' + ((row.remarks || []).length),
      };
    },
  });

  await run('Q-34', 'a finished order can still take a remark ("all orders")', {
    actor: ADMIN,
    fn: () => oilRequest.main({ action: 'updateRemark', requestId: 'r3', remark: '结账时客户提过' }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r3') || {};
      return {
        pass: res.ok === true && (row.remarks || []).length === 1 && row.status === S.DONE,
        note: 'notes=' + ((row.remarks || []).length) + ', status=' + row.status,
      };
    },
  });

  await run('Q-35', 'remarks are internal-only: staff sees them in the list, the customer does not', {
    actor: STAFF1,
    fn: async () => {
      await oilRequest.main({ action: 'updateRemark', requestId: 'r1', remark: '内部备注' });
      const staffList = await oilRequest.main({ action: 'list', scope: 'all' });
      mock.setOpenid(USER1);
      const myList = await oilRequest.main({ action: 'list' });
      const staffRow = (staffList.data.list || []).find((r) => r._id === 'r1') || {};
      const myRow = (myList.data.list || []).find((r) => r._id === 'r1') || {};
      return {
        staffHas: Array.isArray(staffRow.remarks) && staffRow.remarks.length === 1,
        customerHas: Object.prototype.hasOwnProperty.call(myRow, 'remarks'),
      };
    },
    check: (res) => ({
      pass: res.staffHas === true && res.customerHas === false,
      note: 'staff=' + res.staffHas + ', customer=' + res.customerHas,
    }),
  });

  await run('Q-36', '所有订单可查询：管理端按客户名 / 下单备注搜索（服务端过滤，不拉全表）', {
    fn: async () => {
      // USER1 新报一单，带上下单备注（关键词命中的目标）
      await oilRequest.main({ action: 'create', amount: 11, remark: '灶台边上那桶' });
      mock.setOpenid(ADMIN);
      const byName = await oilRequest.main({ action: 'list', scope: 'all', keyword: 'user1' });
      const byRemark = await oilRequest.main({ action: 'list', scope: 'all', keyword: '灶台' });
      const none = await oilRequest.main({ action: 'list', scope: 'all', keyword: '查无此词' });
      const ids = (byName.data.list || []).map((r) => r._id);
      return {
        nameCount: ids.length,
        nameHasR1: ids.indexOf('r1') !== -1,
        remarkCount: (byRemark.data.list || []).length,
        noneCount: (none.data.list || []).length,
      };
    },
    check: (res) => ({
      pass: res.nameCount === 4 && res.nameHasR1 && res.remarkCount === 1 && res.noneCount === 0,
      note:
        '按客户名=' + res.nameCount + '条(含r1=' + res.nameHasR1 + ') 按备注=' + res.remarkCount +
        '条 查不到=' + res.noneCount + '条',
    }),
  });

  // ---------- 终止（第 6 轮：管理端强制中止；需求方把"停单"改叫"终止"）----------
  await run('Q-37', 'admin terminates a pending order: 终态 + 留痕', {
    actor: ADMIN,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.TERMINATED }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      const logs = row.status_logs || [];
      return {
        pass:
          res.ok === true && row.status === S.TERMINATED &&
          logs.length === 2 && logs[1].status === S.TERMINATED,
        note: 'status=' + row.status + ', logs=' + logs.length,
      };
    },
  });

  await run('Q-38', 'staff cannot terminate (admin only) and nothing changes', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.TERMINATED }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      return {
        pass: code(res) === 'FORBIDDEN' && row.status === S.PENDING,
        note: code(res) + ', status=' + row.status,
      };
    },
  });

  await run('Q-39', 'terminated is final: no further transitions, and the customer cannot revert it', {
    actor: ADMIN,
    fn: async () => {
      const first = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.TERMINATED });
      const second = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.ACCEPTED });
      mock.setOpenid(USER1);
      const third = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.CANCELLED });
      return { first: code(first), second: code(second), third: code(third) };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      return {
        pass: res.first === 'OK' && res.second === 'INVALID_PARAM' && res.third === 'INVALID_PARAM' && row.status === S.TERMINATED,
        note: '终止=' + res.first + ' 再推进=' + res.second + ' 客户撤单=' + res.third + ' status=' + row.status,
      };
    },
  });

  // ---------- 第 6 轮：订单管理筛选（派生状态视图 / 时间区间 / 排序 / 欠款·未完成快捷）----------
  const FILTER_SEED = {
    users: USERS,
    requests: [
      req('f1', USER1, S.PENDING, { created_at: 1000 }),
      req('f2', USER1, S.DONE, { created_at: 2000, confirmed: false }),
      req('f3', USER1, S.DONE, { created_at: 3000, confirmed: true }),
      req('f4', USER1, S.DONE, { created_at: 4000, debt_amount: 500 }), // 缺 confirmed = 已确认，但欠款 > 0
      req('f5', USER1, S.CANCELLED, { created_at: 5000, confirmed: true }),
    ],
  };

  await run('Q-40', '状态筛选认派生视图：待确认 = done+未确认；已确认 = done+已确认', {
    actor: ADMIN,
    seed: FILTER_SEED,
    fn: async () => {
      const pendingConfirm = await oilRequest.main({ action: 'list', scope: 'all', status: 'pendingConfirm' });
      const confirmed = await oilRequest.main({ action: 'list', scope: 'all', status: 'confirmed' });
      return {
        pendingConfirm: (pendingConfirm.data.list || []).map((r) => r._id).join(','),
        confirmed: (confirmed.data.list || []).map((r) => r._id).sort().join(','),
      };
    },
    check: (res) => ({
      pass: res.pendingConfirm === 'f2' && res.confirmed === 'f3,f4',
      note: '待确认=' + res.pendingConfirm + ' 已确认=' + res.confirmed,
    }),
  });

  await run('Q-41', '时间区间筛选按 created_at 收窄（from / to，毫秒时间戳）', {
    actor: ADMIN,
    seed: FILTER_SEED,
    fn: () => oilRequest.main({ action: 'list', scope: 'all', from: 2000, to: 4000 }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).join(',');
      return { pass: ids === 'f4,f3,f2', note: 'ids=' + ids + '（倒序）' };
    },
  });

  // 第 7 轮改口径（需求方批准：**红档统一实时、不回填老镜像**）：
  // 原来这条按单据上的 `debt_amount` 镜像筛；现在改成"实时欠款"，所以 f4 必须**没有镜像**、
  // 靠 oil_records 里的流水才标红 —— 这样才真的在测实时口径，而不是测镜像。
  await run('Q-42', '"欠款/未完成"快捷筛选（第 7 轮实时口径）：未完成 或 客户实时欠款 > 0，镜像不参与判红', {
    actor: ADMIN,
    seed: {
      users: USERS,
      requests: [
        req('f1', USER1, S.PENDING, { created_at: 1000 }),
        req('f2', USER1, S.DONE, { created_at: 2000, confirmed: false }),
        // f3：老订单 —— 自己**一个镜像字段都没有**，但客户实时有 500 元欠款 → 必须进档
        //     （这正是 R6-S-01 要修的：以前拿单据镜像判红，这种老单永远不会红）
        req('f3', USER1, S.DONE, { created_at: 3000, confirmed: true }),
        // f4 / f5 是**另一个客户**的单：没有欠款、已完成/已取消 → 不该进档
        req('f4', USER2, S.DONE, { created_at: 4000, confirmed: true }),
        req('f5', USER2, S.CANCELLED, { created_at: 5000, confirmed: true }),
      ],
      oil_records: [
        { _id: 'rec_f3', user_openid: USER1, amount: 10, paid_amount: 0, debt_amount: 500, confirmed: true },
      ],
    },
    fn: () => oilRequest.main({ action: 'list', scope: 'all', alertOnly: '1' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).sort().join(',');
      return {
        pass: ids === 'f1,f2,f3',
        note: 'ids=' + ids + '（f3 无镜像、靠实时欠款进档；f4/f5 的客户没欠款、不进档）',
      };
    },
  });

  await run('Q-43', '排序：默认时间倒序，order=asc 时正序', {
    actor: ADMIN,
    seed: FILTER_SEED,
    fn: async () => {
      const desc = await oilRequest.main({ action: 'list', scope: 'all' });
      const asc = await oilRequest.main({ action: 'list', scope: 'all', order: 'asc' });
      return {
        desc: (desc.data.list || []).map((r) => r._id).join(','),
        asc: (asc.data.list || []).map((r) => r._id).join(','),
      };
    },
    check: (res) => ({
      pass: res.desc === 'f5,f4,f3,f2,f1' && res.asc === 'f1,f2,f3,f4,f5',
      note: '倒序=' + res.desc + ' 正序=' + res.asc,
    }),
  });

  // ---------- 第 7 轮（订单页改版）：进行中视图 / 实时红档 / 自定义编辑 diff ----------
  /** 第 7 轮种子里的一单：带备注、信息项与两份金额镜像，供 updateOrder 的 diff 用 */
  function editableReq(id, owner, status, extra) {
    return req(id, owner, status, Object.assign({
      remark: '老备注',
      items: [{ label: '桶号', value: 'A-1' }],
      paid_amount: 300,
      debt_amount: 200,
      change_logs: [],
    }, extra || {}));
  }

  const EDIT_SEED = {
    users: USERS,
    requests: [
      editableReq('e1', USER1, S.DONE, { created_at: 1000, confirmed: true }),
      req('e2', USER1, S.ACCEPTED, { created_at: 2000 }),
      req('e3', USER2, S.PENDING, { created_at: 3000 }),
    ],
  };

  await run('Q-44', '"进行中" = 只回 accepted（pending / done 一个都不许混进来）', {
    actor: ADMIN,
    seed: EDIT_SEED,
    fn: () => oilRequest.main({ action: 'list', scope: 'all', status: 'inProgress' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id).join(',');
      return { pass: ids === 'e2', note: 'ids=' + ids + '（e1=done、e3=pending 都被挡）' };
    },
  });

  await run('Q-45', 'updateOrder 白名单：传 status 一律 INVALID_PARAM，且库内状态与备注都不动', {
    actor: STAFF1,
    seed: EDIT_SEED,
    fn: () =>
      oilRequest.main({
        action: 'updateOrder',
        requestId: 'e1',
        status: S.PENDING,
        remark: '想顺手把状态也改了',
      }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'e1') || {};
      return {
        pass: code(res) === 'INVALID_PARAM' && row.status === S.DONE && row.remark === '老备注',
        note: code(res) + ', status=' + row.status + ', remark=' + JSON.stringify(row.remark),
      };
    },
  });

  await run('Q-46', 'updateOrder 的 diff 真实：改了几样就写几条（旧值→新值 + 名字快照），没传的字段不动、没有 openid', {
    actor: STAFF1,
    seed: EDIT_SEED,
    fn: () =>
      oilRequest.main({
        action: 'updateOrder',
        requestId: 'e1',
        remark: '新备注',
        items: [{ label: '桶号', value: 'B-2' }],
        paidAmount: 500,
        // debtAmount 故意不传 → 这一项不改、也不写 log
      }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'e1') || {};
      const logs = row.change_logs || [];
      const fields = logs.map((l) => l.field).join(',');
      const remarkLog = logs.filter((l) => l.field === 'remark')[0] || {};
      const leaked = /openid/i.test(JSON.stringify(res));
      return {
        pass:
          res.ok === true &&
          logs.length === 3 &&
          fields === 'remark,items,paid_amount' &&
          remarkLog.from === '老备注' &&
          remarkLog.to === '新备注' &&
          remarkLog.by_name === shopName(STAFF1) &&
          row.paid_amount === 500 &&
          row.debt_amount === 200 &&
          leaked === false,
        note:
          'logs=' + logs.length + '(' + fields + ') remark ' + remarkLog.from + '→' + remarkLog.to +
          ' by=' + remarkLog.by_name + ' 收款=' + row.paid_amount +
          ' 欠款(未传,不变)=' + row.debt_amount + ' openid泄漏=' + leaked,
      };
    },
  });

  await run('Q-47', 'updateOrder 不接受前端身份 / 伪造字段：user_openid·handler_name·confirmed·created_at 全部不生效', {
    actor: STAFF1,
    seed: EDIT_SEED,
    fn: () =>
      oilRequest.main({
        action: 'updateOrder',
        requestId: 'e1',
        remark: '换个人试试',
        user_openid: USER2,
        handler_name: '我是老板',
        confirmed: false,
        created_at: 999,
        userId: 'doc_' + USER2,
      }),
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'e1') || {};
      const log = (row.change_logs || [])[0] || {};
      return {
        pass:
          res.ok === true &&
          row.remark === '换个人试试' &&
          row.user_openid === USER1 &&
          row.handler_name === '' &&
          row.confirmed === true &&
          row.created_at === 1000 &&
          log.by_name === shopName(STAFF1),
        note:
          '备注=' + JSON.stringify(row.remark) + ' 归属还是本人=' + (row.user_openid === USER1) +
          ' handler=' + JSON.stringify(row.handler_name) + ' confirmed=' + row.confirmed +
          ' created_at=' + row.created_at + ' log.by=' + log.by_name,
      };
    },
  });

  await run('Q-48', '非内部岗位不能编辑订单：普通用户 / 停用的工作人员都被拒，且库内一个字都没动', {
    actor: USER1,
    seed: EDIT_SEED,
    fn: async () => {
      const asUser = await oilRequest.main({ action: 'updateOrder', requestId: 'e1', remark: '我自己改' });
      mock.setOpenid(OFF_STAFF);
      const asOffStaff = await oilRequest.main({ action: 'updateOrder', requestId: 'e1', remark: '停用号改' });
      return { asUser: code(asUser), asOffStaff: code(asOffStaff) };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'e1') || {};
      return {
        pass:
          res.asUser === 'FORBIDDEN' &&
          res.asOffStaff === 'FORBIDDEN' &&
          row.remark === '老备注' &&
          (row.change_logs || []).length === 0,
        note:
          '普通用户=' + res.asUser + ' 停用号=' + res.asOffStaff +
          ' 备注=' + JSON.stringify(row.remark) + ' logs=' + (row.change_logs || []).length,
      };
    },
  });

  await run('Q-49', '红档统一实时（关 R6-S-01）：无镜像的老订单也按实时欠款标红；**结清后不再红**（第 11 轮口径）；不回填镜像', {
    actor: ADMIN,
    seed: {
      users: USERS,
      requests: [
        req('g1', USER1, S.DONE, { created_at: 1000, confirmed: true }), // 老订单：两份镜像都没有
        req('g2', USER2, S.DONE, { created_at: 2000, confirmed: true }), // USER2 没有欠款 → 不红
      ],
      oil_records: [
        { _id: 'rec_g1', user_openid: USER1, amount: 10, paid_amount: 0, debt_amount: 800, confirmed: true },
      ],
    },
    fn: async () => {
      const first = await oilRequest.main({ action: 'list', scope: 'all' });
      const pick = (list, id) => (list.data.list || []).find((r) => r._id === id) || {};
      const g1 = pick(first, 'g1');
      const g2 = pick(first, 'g2');

      // 负向对照：把 USER1 的"已结清"抬到 800 → 实时欠款归零
      // ⚠️ 第 11 轮（需求方 2026-09-29 定稿）：已结清过的客户**不再长期红**（老判据 `settled > 0` 已删）
      const settledUsers = USERS.map((u) =>
        u._openid === USER1 ? Object.assign({}, u, { debt_settled_total: 800 }) : u
      );
      await resetWithMigrate({
        users: settledUsers,
        requests: [
          req('g1', USER1, S.DONE, { created_at: 1000, confirmed: true }),
          req('g2', USER2, S.DONE, { created_at: 2000, confirmed: true }),
        ],
        oil_records: [
          { _id: 'rec_g1', user_openid: USER1, amount: 10, paid_amount: 0, debt_amount: 800, confirmed: true },
        ],
      });
      mock.setOpenid(ADMIN);
      const second = await oilRequest.main({ action: 'list', scope: 'all' });
      const settledG1 = pick(second, 'g1');

      const stored = mock.snapshot('requests').find((r) => r._id === 'g1') || {};
      return {
        alertWithDebt: g1.alert === true,
        otherCustomerAlert: g2.alert === true,
        alertAfterSettled: settledG1.alert === true, // 期望 false（见下）
        mirrorNull: g1.paid_amount === null && g1.debt_amount === null,
        backfilled:
          Object.prototype.hasOwnProperty.call(stored, 'paid_amount') ||
          Object.prototype.hasOwnProperty.call(stored, 'debt_amount'),
      };
    },
    check: (res) => ({
      pass:
        res.alertWithDebt === true &&
        res.otherCustomerAlert === false &&
        res.alertAfterSettled === false &&
        res.mirrorNull === true &&
        res.backfilled === false,
      note:
        '有欠款标红=' + res.alertWithDebt + ' 别人不红=' + res.otherCustomerAlert +
        ' 已清零仍红=' + res.alertAfterSettled + ' 无镜像返回null=' + res.mirrorNull +
        ' 库内被回填=' + res.backfilled,
    }),
  });

  await run('Q-50', 'updateOrder 没变化就不写库：同值再存一次 changed=0、change_logs 不增加', {
    actor: STAFF1,
    seed: EDIT_SEED,
    fn: async () => {
      const first = await oilRequest.main({ action: 'updateOrder', requestId: 'e1', remark: '新备注' });
      const second = await oilRequest.main({
        action: 'updateOrder',
        requestId: 'e1',
        remark: '新备注',
        items: [{ label: '桶号', value: 'A-1' }],
        paidAmount: 300,
        debtAmount: 200,
      });
      const row = mock.snapshot('requests').find((r) => r._id === 'e1') || {};
      return {
        first: first.data.changed,
        second: second.data.changed,
        logs: (row.change_logs || []).length,
      };
    },
    check: (res) => ({
      pass: res.first === 1 && res.second === 0 && res.logs === 1,
      note: '第一次 changed=' + res.first + ' 第二次=' + res.second + ' logs=' + res.logs,
    }),
  });

  await run('Q-51', '详情页的单条查询：requestId 只回一条；普通用户对"别人的单 / 不存在"**返回同一个码**（第 8 轮 B8-10）', {
    actor: ADMIN,
    seed: EDIT_SEED,
    fn: async () => {
      const mine = await oilRequest.main({ action: 'list', requestId: 'e1', scope: 'all' });
      const missing = await oilRequest.main({ action: 'list', requestId: 'nope', scope: 'all' });
      mock.setOpenid(USER1);
      const others = await oilRequest.main({ action: 'list', requestId: 'e3' });
      const own = await oilRequest.main({ action: 'list', requestId: 'e1' });
      return {
        id: (mine.data.request || {})._id,
        hasItems: Array.isArray((mine.data.request || {}).items),
        missing: code(missing),
        others: code(others),
        own: code(own),
      };
    },
    check: (res) => ({
      pass:
        res.id === 'e1' &&
        res.hasItems === true &&
        res.missing === 'NOT_FOUND' &&
        // 第 8 轮 B8-10：可区分"存在但无权"= 存在性探针 → 两个码必须一致
        res.others === 'NOT_FOUND' &&
        res.own === 'OK',
      note:
        '单条=' + res.id + ' 信息项=' + res.hasItems + ' 不存在=' + res.missing +
        ' 取别人的=' + res.others + ' 取自己的=' + res.own,
    }),
  });

  await run('Q-52', 'B8-9：欠款·未完成视图不许被「最近 100 条」截断（红档在 100 条之外也要找得到）', {
    actor: ADMIN,
    seed: (function () {
      const many = [];
      // 最近 100 条：已完成且已确认、无欠款 → **不是**红档
      for (let i = 0; i < 100; i += 1) {
        many.push(req('n' + i, USER1, S.DONE, { created_at: 1000 + i, confirmed: true }));
      }
      // 最老的一条：待接（未完成）→ **是**红档，但排在 100 条之外
      many.push(req('old-alert', USER1, S.PENDING, { created_at: 1 }));
      return { users: USERS, requests: many };
    })(),
    fn: () => oilRequest.main({ action: 'list', scope: 'all', alertOnly: '1' }),
    check: (res) => {
      const ids = (res.data.list || []).map((r) => r._id);
      return {
        pass: ids.length === 1 && ids[0] === 'old-alert',
        note: '命中=' + JSON.stringify(ids) + '（期望只有最老那条 old-alert）',
      };
    },
  });

  await run('Q-53', '第10轮：updateOrder 放开 amount（白名单通过 / 越界拒 / 未变不写 log / status 仍拒）', {
    actor: STAFF1,
    seed: { users: USERS, requests: [req('a1', USER1, S.ACCEPTED, { amount: 100 })] },
    fn: async () => {
      const first = await oilRequest.main({ action: 'updateOrder', requestId: 'a1', amount: 150 });
      const zero = await oilRequest.main({ action: 'updateOrder', requestId: 'a1', amount: 0 });
      const big = await oilRequest.main({ action: 'updateOrder', requestId: 'a1', amount: 10001 });
      const same = await oilRequest.main({ action: 'updateOrder', requestId: 'a1', amount: 150 });
      // 带 status 的请求必须在**读库之前**被拒（保证库内没动），amount 也不许跟着生效
      const withStatus = await oilRequest.main({ action: 'updateOrder', requestId: 'a1', amount: 160, status: S.DONE });
      return {
        first: code(first), changed: first.data && first.data.changed,
        zero: code(zero), big: code(big),
        sameChanged: same.data && same.data.changed,
        withStatus: code(withStatus),
      };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'a1') || {};
      const logs = (row.change_logs || []).filter((l) => l.field === 'amount');
      return {
        pass:
          res.first === 'OK' && res.changed === 1 &&
          res.zero === 'INVALID_PARAM' && res.big === 'INVALID_PARAM' &&
          res.sameChanged === 0 && res.withStatus === 'INVALID_PARAM' &&
          Number(row.amount) === 150 && logs.length === 1,
        note:
          '改量=' + res.changed + ' 越界=' + res.zero + '/' + res.big + ' 未变=' + res.sameChanged +
          ' 带status=' + res.withStatus + ' amount=' + row.amount + ' 条数=1条？' + (logs.length === 1),
      };
    },
  });

  // 第 12 轮 B12-1 换了判据：红**只看实时欠款**。这条用例原来的第三句"未完成仍红"已作废
  // （见 Q-55），保留它是因为"结清那一刻红、结清之后立刻不红"这条链路还得有人守。
  await run('Q-54', '第12轮红档判据：红只看该客户实时欠款 > 0；结清后（欠款归零）当场就不再红', {
    actor: ADMIN,
    seed: {
      users: [user(USER1, 'user'), user(ADMIN, 'admin')],
      oil_records: [
        { _id: 'rec1', user_openid: USER1, amount: 100, paid_amount: 0, debt_amount: 500, recorded_at: new Date('2026-09-20') },
      ],
      requests: [
        // 两条都是**同一个客户**（USER1）的单：他欠 500，所以两条都红（红是"人"的属性，不是单的）
        req('p1', USER1, S.PENDING, { created_at: 3 }),
        req('d1o', USER1, S.DONE, { created_at: 2, confirmed: true }),
      ],
    },
    fn: async () => {
      const before = await oilRequest.main({ action: 'list', scope: 'all' });
      const beforeAlerts = (before.data.list || [])
        .map((r) => r._id + ':' + (r.alert ? 'RED' : '-'))
        .sort()
        .join(',');
      await userList.main({ action: 'settleDebt', userId: 'doc_' + USER1 });
      const after = await oilRequest.main({ action: 'list', scope: 'all' });
      const afterAlerts = (after.data.list || [])
        .map((r) => r._id + ':' + (r.alert ? 'RED' : '-'))
        .sort()
        .join(',');
      return { before: beforeAlerts, after: afterAlerts };
    },
    check: (res) => ({
      pass:
        res.before === 'd1o:RED,p1:RED' &&
        res.after === 'd1o:-,p1:-',
      note:
        '结清前=' + res.before + '（客户欠 500 → 两条都红）｜ 结清后=' + res.after +
        '（欠款归零 → 两条一起不红，含待接的 p1："未完成"不再等于红）',
    }),
  });

  // ---------- 第 12 轮：红档与"未完成"解耦（B12-1 / B12-2 / B12-3）----------
  /**
   * 这条用例是第 12 轮反馈的**负向对照**："已结清的还在红 / 没欠款的待接单也在红"。
   * 四种单放在一起看：红只跟"这个人欠不欠钱"有关，`unfinished` 是另一个字段，
   * 「欠款·未完成」筛选 = 欠款 **或** 未完成（语义没变，所以筛出来的有红有不红）。
   */
  await run('Q-55', 'B12-1/B12-2：没欠款的待接单不红；有欠款的红且仍能被"欠款·未完成"筛到；未完成走独立字段', {
    actor: ADMIN,
    seed: {
      users: [user(USER1, 'user'), user(USER2, 'user'), user(ADMIN, 'admin')],
      oil_records: [
        // 只有 USER2 欠钱：300 元
        { _id: 'rec2', user_openid: USER2, amount: 100, paid_amount: 0, debt_amount: 300, recorded_at: new Date('2026-09-20') },
      ],
      requests: [
        req('p-clean', USER1, S.PENDING, { created_at: 4 }),             // 待接、客户不欠 → **不红**
        req('p-debt', USER2, S.PENDING, { created_at: 3 }),              // 待接、客户欠 300 → 红
        req('d-pc', USER1, S.DONE, { created_at: 2, confirmed: false }), // 待确认、不欠 → 不红
        req('d-ok', USER1, S.DONE, { created_at: 1, confirmed: true }),  // 已确认、不欠 → 不红
      ],
    },
    fn: async () => {
      const all = await oilRequest.main({ action: 'list', scope: 'all' });
      const rows = (all.data.list || [])
        .map((r) => [r._id, r.alert ? 'RED' : '-', r.unfinished ? 'U' : '-', r.stateKey].join(':'))
        .sort()
        .join(' | ');
      const red = await oilRequest.main({ action: 'list', scope: 'all', alertOnly: '1' });
      const redIds = (red.data.list || []).map((r) => r._id).sort().join(',');
      return { rows: rows, redIds: redIds };
    },
    check: (res) => ({
      // 第 13 轮：底色档改成"一档 = 一个状态"，所以待接的两条（不欠 / 欠）**同为 pending 档** ——
      // 欠款只体现在 alert 上（边条红），不再改底色
      pass:
        res.rows ===
          'd-ok:-:-:confirmed | d-pc:-:U:pendingConfirm | p-clean:-:U:pending | p-debt:RED:U:pending' &&
        res.redIds === 'd-pc,p-clean,p-debt',
      note:
        '四档(id:红:未完成:stateKey)=' + res.rows + ' ｜ 欠款·未完成视图=' + res.redIds +
        '（期望 d-pc,p-clean,p-debt = 欠款 **或** 未完成；其中 p-clean 在列表里**不红**、' +
        'p-debt 红但底色档仍是"待接"）',
    }),
  });

  // B12-7 ⑤：冲突态的 stateKey —— 已完成 + 有欠款时，底色跟"确认档"走，红靠 alertDebt 叠上去
  await run('Q-56', '第13轮底色档：底色只跟状态走（六档），欠款不改底色 —— 已完成 + 有欠仍是 confirmed / pendingConfirm', {
    actor: ADMIN,
    seed: {
      users: [user(USER2, 'user'), user(ADMIN, 'admin')],
      oil_records: [
        { _id: 'rec2', user_openid: USER2, amount: 100, paid_amount: 0, debt_amount: 300, recorded_at: new Date('2026-09-20') },
      ],
      requests: [
        req('p1', USER2, S.PENDING, { created_at: 4 }),
        req('a1', USER2, S.ACCEPTED, { created_at: 3 }),
        req('dc', USER2, S.DONE, { created_at: 2, confirmed: true }),
        req('dp', USER2, S.DONE, { created_at: 1, confirmed: false }),
      ],
    },
    fn: async () => {
      const all = await oilRequest.main({ action: 'list', scope: 'all' });
      return {
        rows: (all.data.list || [])
          .map((r) => [r._id, r.stateKey, r.alertDebt ? 'RED' : '-', 'alert' + (r.alert ? 'RED' : '-')].join(':'))
          .sort()
          .join(' | '),
      };
    },
    check: (res) => ({
      pass:
        res.rows ===
          'a1:accepted:RED:alertRED | dc:confirmed:RED:alertRED | dp:pendingConfirm:RED:alertRED | p1:pending:RED:alertRED',
      note:
        'id:stateKey:alertDebt:alert = ' + res.rows +
        '（四条底色档 = 各自的状态；都被标红 alertDebt，所以边条都是红的 —— ' +
        'dc=绿底红边、dp=黄底红边、a1=深蓝底红边、p1=浅蓝底红边）',
    }),
  });

  // B12-4 ~ B12-6：终止 = 作废（已完成也能作废；不记账、不动欠款、不再能恢复）
  await run('Q-57', 'B12-5/B12-6：已完成可终止（作废）；终止只改状态 + 留痕，不写记账、不动欠款与镜像', {
    actor: ADMIN,
    seed: {
      users: [user(USER1, 'user'), user(ADMIN, 'admin')],
      oil_records: [
        { _id: 'rec1', user_openid: USER1, amount: 100, paid_amount: 300, debt_amount: 200, recorded_at: new Date('2026-09-20') },
      ],
      requests: [
        req('d1', USER1, S.DONE, { created_at: 3, confirmed: true, paid_amount: 300, debt_amount: 200 }),
        req('c1', USER1, S.CANCELLED, { created_at: 2 }),
        req('t1', USER1, S.TERMINATED, { created_at: 1 }),
      ],
    },
    fn: async () => {
      const done = await oilRequest.main({
        action: 'updateStatus', requestId: 'd1', status: S.TERMINATED, note: '管理端终止（作废）',
      });
      const again = await oilRequest.main({ action: 'updateStatus', requestId: 'd1', status: S.TERMINATED });
      const cancelled = await oilRequest.main({ action: 'updateStatus', requestId: 'c1', status: S.TERMINATED });
      const terminated = await oilRequest.main({ action: 'updateStatus', requestId: 't1', status: S.TERMINATED });
      const row = (done.data && done.data.request) || {};
      const logs = row.status_logs || [];
      return {
        dtype: code(done),
        again: code(again), cancelled: code(cancelled), terminated: code(terminated),
        status: row.status,
        paid: row.paid_amount, debt: row.debt_amount, owed: row.owner_debt,
        stateKey: row.stateKey, alertDebt: row.alertDebt,
        handler: row.handler_name, logs: logs.length,
        lastNote: (logs[logs.length - 1] || {}).note,
      };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'd1') || {};
      const records = snap('oil_records');
      const last = (row.status_logs || [])[(row.status_logs || []).length - 1] || {};
      return {
        pass:
          res.dtype === 'OK' && res.status === 'terminated' &&
          res.paid === 300 && res.debt === 200 && res.owed === 200 &&
          // 第 13 轮：底色档一档 = 一个状态，作废后就是"终止"档（灰底）；欠款只体现在 alertDebt（红条）
          res.alertDebt === true && res.stateKey === 'terminated' &&
          res.handler === '' && res.logs === 2 && res.lastNote === '管理端终止（作废）' &&
          // 已取消 / 已终止的单不能被再终止
          res.cancelled === 'INVALID_PARAM' && res.terminated === 'INVALID_PARAM' &&
          // 云端那两条不能变：状态只落到 status，oil_records 一条都不许多
          row.status === 'terminated' && last.status === 'terminated' &&
          records.length === 1 && Number(records[0].debt_amount) === 200,
        note:
          '已完成的单终止=' + res.dtype + ' → status=' + res.status + ' 镜像(收/欠)=' + res.paid + '/' + res.debt +
          ' 客户实时欠款=' + res.owed + ' stateKey=' + res.stateKey + '/' + res.alertDebt +
          ' 经手人="' + res.handler + '" 留痕=' + res.logs + '条（末条="' + res.lastNote + '"）' +
          ' ｜ 已取消再终止=' + res.cancelled + ' 已终止再终止=' + res.terminated +
          ' ｜ oil_records=' + records.length + '条（不许新增）',
      };
    },
  });

  // B12-5 的**回归守卫**：放开 done → terminated 之后，"终态数组为空"那一招不能再被当终态判据用。
  await run('Q-58', 'B12-5 回归守卫：放开"已完成可终止"之后，工作人员视图不许混进已完成、已完成仍不能改预约时间、非老板不能终止', {
    actor: STAFF1,
    seed: {
      users: [user(USER1, 'user'), user(STAFF1, 'staff'), user(ADMIN, 'admin')],
      requests: [
        req('r-p', USER1, S.PENDING, { created_at: 3 }),
        req('r-a', USER1, S.ACCEPTED, { created_at: 2 }),
        req('r-d', USER1, S.DONE, { created_at: 1, confirmed: true }),
      ],
    },
    fn: async () => {
      const list = await oilRequest.main({ action: 'list', scope: 'all' });
      const ids = (list.data.list || []).map((r) => r._id).sort().join(',');
      const term = await oilRequest.main({ action: 'updateStatus', requestId: 'r-d', status: S.TERMINATED });
      const expect = await oilRequest.main({ action: 'updateExpectAt', requestId: 'r-d', expectAt: '明天上午' });
      return { ids: ids, term: code(term), expect: code(expect) };
    },
    check: (res) => ({
      pass: res.ids === 'r-a,r-p' && res.term === 'FORBIDDEN' && res.expect === 'INVALID_PARAM',
      note:
        '工作人员视图=' + res.ids + '（期望 r-a,r-p：done 必须仍被挡）｜ 工作人员终止=' + res.term +
        '（staff 仍被拒；第 21 轮起终止 = admin + finance）｜ 已完成的单改预约时间=' + res.expect + '（终态仍不许改时间）',
    }),
  });

  // ---------- 第 21 轮 B21-2：终止角色由"仅 admin"放宽到 admin + finance ----------
  await run('Q-59', 'B21-2：财务能终止（待接 / 已完成都能作废；留痕、不记账、不盖经手人）', {
    actor: FINANCE,
    seed: {
      users: [user(USER1, 'user'), user(FINANCE, 'finance'), user(ADMIN, 'admin')],
      requests: [
        req('f-p', USER1, S.PENDING, { created_at: 2 }),
        req('f-d', USER1, S.DONE, { created_at: 1, confirmed: true, paid_amount: 100, debt_amount: 50 }),
      ],
    },
    fn: async () => {
      const pending = await oilRequest.main({
        action: 'updateStatus', requestId: 'f-p', status: S.TERMINATED, note: '管理端终止（作废）',
      });
      const done = await oilRequest.main({ action: 'updateStatus', requestId: 'f-d', status: S.TERMINATED });
      return { pending: pending, done: done };
    },
    check: (res, snap) => {
      const rows = snap('requests');
      const p = rows.find((r) => r._id === 'f-p') || {};
      const d = rows.find((r) => r._id === 'f-d') || {};
      const dLogs = d.status_logs || [];
      return {
        pass: code(res.pending) === 'OK' && code(res.done) === 'OK' &&
          p.status === S.TERMINATED && d.status === S.TERMINATED &&
          // 作废 = 只改状态 + 留痕：金额镜像与欠款一个字不动、也不盖经手人
          d.paid_amount === 100 && d.debt_amount === 50 && !d.handler_openid &&
          dLogs.length === 2 && dLogs[1].status === S.TERMINATED,
        note: '财务终止：待接=' + code(res.pending) + ' 已完成=' + code(res.done) +
          ' ｜ 镜像(收/欠)=' + d.paid_amount + '/' + d.debt_amount +
          ' 经手人="' + (d.handler_openid || '') + '" 留痕=' + dLogs.length + ' 条',
      };
    },
  });

  await run('Q-60', 'B21-2：staff 与普通用户终止仍被拒；staff 的错误文案已同步为「只有管理员和财务能终止订单」', {
    actor: STAFF1,
    fn: async () => {
      const staff = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.TERMINATED });
      mock.setOpenid(USER1);
      const customer = await oilRequest.main({ action: 'updateStatus', requestId: 'r1', status: S.TERMINATED });
      return { staff: staff, customer: customer };
    },
    check: (res, snap) => {
      const row = snap('requests').find((r) => r._id === 'r1') || {};
      return {
        pass: code(res.staff) === 'FORBIDDEN' &&
          res.staff.message === '只有管理员和财务能终止订单' &&
          code(res.customer) === 'FORBIDDEN' && row.status === S.PENDING,
        note: 'staff=' + code(res.staff) + '（"' + res.staff.message + '"）普通用户=' + code(res.customer) +
          ' 单子还是=' + row.status,
      };
    },
  });

  await run('Q-61', '第24轮 B24-2.2：oilRequest list 的"待确认"视图不再卡员工上限 100（用 1000 上限）；默认视图仍保持原上限', {
    actor: ADMIN,
    seed: (function () {
      const requests = [];
      for (let i = 1; i <= 120; i += 1) {
        requests.push(req('pc-' + i, USER1, S.DONE, { created_at: i, confirmed: false }));
      }
      requests.push(req('pc-yes', USER1, S.DONE, { created_at: 121, confirmed: true }));
      return { users: USERS, requests: requests };
    })(),
    fn: async () => {
      const pending = await oilRequest.main({ action: 'list', scope: 'all', status: 'pendingConfirm' });
      const all = await oilRequest.main({ action: 'list', scope: 'all' });
      return {
        pendingCount: (pending.data.list || []).length,
        pendingAllUnconfirmed: (pending.data.list || []).every((r) => r.confirmed === false),
        defaultCount: (all.data.list || []).length,
      };
    },
    check: (res) => ({
      pass: res.pendingCount === 120 && res.pendingAllUnconfirmed === true && res.defaultCount === 100,
      note: '待确认视图=' + res.pendingCount + '（全未确认=' + res.pendingAllUnconfirmed + '）默认视图=' + res.defaultCount,
    }),
  });

  // ---------- JADE-02-B2：预约视图 + 三卡全量计数（Q-62…Q-67，原 61 例不动） ----------

  await run('Q-62', 'B2-D1：booked 三态 —— 有值且待接/已接才入；空串与缺失都出；终态出', {
    actor: STAFF1,
    seed: {
      users: USERS.concat([user(FINANCE, 'finance')]),
      requests: (function () {
        const missing = req('bk-missing', USER1, S.PENDING, { created_at: 4 });
        delete missing.expect_at;
        return [
          req('bk-pending', USER1, S.PENDING, { expect_at: '周三下午', created_at: 7 }),
          req('bk-accepted', USER1, S.ACCEPTED, { expect_at: '周四', created_at: 6 }),
          req('bk-empty', USER1, S.PENDING, { expect_at: '', created_at: 5 }),
          missing,
          req('bk-done', USER1, S.DONE, { expect_at: '周五', created_at: 3 }),
          req('bk-cancelled', USER1, S.CANCELLED, { expect_at: '周六', created_at: 2 }),
          req('bk-terminated', USER1, S.TERMINATED, { expect_at: '周日', created_at: 1 }),
        ];
      })(),
    },
    fn: async () => {
      const staff = await oilRequest.main({ action: 'list', scope: 'all', status: 'booked' });
      mock.setOpenid(ADMIN);
      const admin = await oilRequest.main({ action: 'list', scope: 'all', status: 'booked' });
      return {
        ok: staff.ok === true && admin.ok === true,
        staffIds: ((staff.data || {}).list || []).map((r) => r._id),
        adminIds: ((admin.data || {}).list || []).map((r) => r._id),
      };
    },
    check: (res) => ({
      pass: res.ok === true && res.staffIds.join(',') === 'bk-pending,bk-accepted' &&
        res.adminIds.join(',') === 'bk-pending,bk-accepted',
      note: 'staff=[' + res.staffIds.join(',') + '] admin=[' + res.adminIds.join(',') + ']（空串/缺失/终态均出）',
    }),
  });

  await run('Q-63', 'B2-D1：booked 与时间/关键词/alertOnly 叠加语义正确', {
    actor: STAFF1,
    seed: {
      users: USERS,
      requests: [
        req('bk-a', USER1, S.PENDING, { expect_at: '周三', created_at: 100 }),
        req('bk-b', USER2, S.PENDING, { expect_at: '周四', created_at: 200, remark: 'special-sauce' }),
        req('bk-c', USER1, S.ACCEPTED, { expect_at: '', created_at: 300 }),
        req('bk-d', USER1, S.PENDING, { expect_at: '周五', created_at: 50 }),
      ],
    },
    fn: async () => {
      const range = await oilRequest.main({ action: 'list', scope: 'all', status: 'booked', from: 60, to: 250 });
      const keyword = await oilRequest.main({ action: 'list', scope: 'all', status: 'booked', keyword: 'special-sauce' });
      const alertOnly = await oilRequest.main({ action: 'list', scope: 'all', status: 'booked', alertOnly: '1' });
      return {
        rangeIds: ((range.data || {}).list || []).map((r) => r._id),
        keywordIds: ((keyword.data || {}).list || []).map((r) => r._id),
        alertIds: ((alertOnly.data || {}).list || []).map((r) => r._id),
      };
    },
    check: (res) => ({
      pass: res.rangeIds.join(',') === 'bk-b,bk-a' && res.keywordIds.join(',') === 'bk-b' &&
        res.alertIds.join(',') === 'bk-b,bk-a,bk-d',
      note: '时间=[' + res.rangeIds.join(',') + '] 关键词=[' + res.keywordIds.join(',') +
        '] 欠款·未完成=[' + res.alertIds.join(',') + ']',
    }),
  });

  await run('Q-64', 'B2-D1：非法 status 仍 INVALID_PARAM（booked 没把校验放宽）', {
    actor: STAFF1,
    fn: () => oilRequest.main({ action: 'list', scope: 'all', status: 'booking' }),
    check: (res) => ({ pass: code(res) === 'INVALID_PARAM', note: code(res) }),
  });

  await run('Q-65', 'B2-D2：stats 四键全量（staff/finance/admin 同构；空库全 0）', {
    actor: STAFF1,
    seed: {
      users: USERS.concat([user(FINANCE, 'finance')]),
      requests: [
        req('st-p1', USER1, S.PENDING, { expect_at: '周三' }),
        req('st-p2', USER2, S.PENDING, {}),
        req('st-a1', USER1, S.ACCEPTED, { expect_at: '周四' }),
        req('st-d1', USER1, S.DONE, { confirmed: false }),
        req('st-d2', USER2, S.DONE, { confirmed: false }),
        req('st-d3', USER1, S.DONE, { confirmed: true }),
        req('st-x', USER1, S.CANCELLED, {}),
      ],
    },
    fn: async () => {
      const staff = await oilRequest.main({ action: 'stats' });
      mock.setOpenid(FINANCE);
      const finance = await oilRequest.main({ action: 'stats' });
      mock.setOpenid(ADMIN);
      const admin = await oilRequest.main({ action: 'stats' });
      mock.reset({ users: USERS, requests: [] });
      mock.setOpenid(STAFF1);
      const empty = await oilRequest.main({ action: 'stats' });
      return { staff: staff, finance: finance, admin: admin, empty: empty };
    },
    check: (res) => {
      const want = JSON.stringify({ pending: 2, accepted: 1, booked: 2, pendingConfirm: 2 });
      const zero = JSON.stringify({ pending: 0, accepted: 0, booked: 0, pendingConfirm: 0 });
      return {
        pass: res.staff.ok === true && res.finance.ok === true && res.admin.ok === true && res.empty.ok === true &&
          JSON.stringify(res.staff.data) === want && JSON.stringify(res.finance.data) === want &&
          JSON.stringify(res.admin.data) === want && JSON.stringify(res.empty.data) === zero,
        note: 'staff=' + JSON.stringify(res.staff.data) + ' finance=' + JSON.stringify(res.finance.data) +
          ' admin=' + JSON.stringify(res.admin.data) + ' 空库=' + JSON.stringify(res.empty.data),
      };
    },
  });

  await run('Q-66', 'B2-D2：stats 拒绝矩阵 —— 普通用户 / 停用员工 / 停用财务 / 未注册 / 无身份', {
    actor: USER1,
    seed: {
      users: USERS.concat([user('openid_off_finance', 'finance', { is_active: false })]),
      requests: [req('st-x', USER1, S.PENDING, {})],
    },
    fn: async () => {
      const asUser = await oilRequest.main({ action: 'stats' });
      mock.setOpenid(OFF_STAFF);
      const offStaff = await oilRequest.main({ action: 'stats' });
      mock.setOpenid('openid_off_finance');
      const offFinance = await oilRequest.main({ action: 'stats' });
      mock.setOpenid('openid_stranger');
      const stranger = await oilRequest.main({ action: 'stats' });
      mock.setOpenid('');
      const nobody = await oilRequest.main({ action: 'stats' });
      return { codes: [code(asUser), code(offStaff), code(offFinance), code(stranger), code(nobody)] };
    },
    check: (res) => ({
      pass: res.codes.join(',') === 'FORBIDDEN,FORBIDDEN,FORBIDDEN,FORBIDDEN,UNAUTHORIZED',
      note: res.codes.join(','),
    }),
  });

  await run('Q-67', 'B2-D2：stats 租户隔离（跨租户不计入）且不改变 list 输出', {
    actor: ADMIN,
    seed: {
      users: USERS,
      requests: [
        req('t-p', USER1, S.PENDING, { expect_at: '周三', created_at: 10, tenant_id: 'leicheng' }),
        req('t-d', USER1, S.DONE, { confirmed: false, created_at: 9, tenant_id: 'leicheng' }),
        req('f-p1', USER2, S.PENDING, { expect_at: '周一', created_at: 8, tenant_id: 'yincheng' }),
        req('f-p2', USER2, S.PENDING, { expect_at: '周二', created_at: 7, tenant_id: 'yincheng' }),
        req('f-d', USER2, S.DONE, { confirmed: false, created_at: 6, tenant_id: 'yincheng' }),
      ],
    },
    fn: async () => {
      const before = await oilRequest.main({ action: 'list', scope: 'all' });
      const stats = await oilRequest.main({ action: 'stats' });
      const after = await oilRequest.main({ action: 'list', scope: 'all' });
      return {
        beforeIds: ((before.data || {}).list || []).map((r) => r._id),
        afterIds: ((after.data || {}).list || []).map((r) => r._id),
        beforeDebt: before.data && before.data.totalDebt,
        afterDebt: after.data && after.data.totalDebt,
        stats: stats,
      };
    },
    check: (res) => ({
      pass: res.beforeIds.join(',') === 't-p,t-d' && res.afterIds.join(',') === 't-p,t-d' &&
        res.beforeDebt === res.afterDebt &&
        JSON.stringify(res.stats.data) === JSON.stringify({ pending: 1, accepted: 0, booked: 1, pendingConfirm: 1 }),
      note: 'list=[' + res.beforeIds.join(',') + '→' + res.afterIds.join(',') + '] stats=' + JSON.stringify(res.stats.data),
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
