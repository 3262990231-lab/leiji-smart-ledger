/**
 * Executes the machine-runnable cases from docs/50-test-cases.md against the
 * cloud functions, with wx-server-sdk replaced by ./mock-cloud.js.
 *
 * USAGE:
 *   node tools/local-test/run-cases.js
 *
 * RESULT KINDS
 *   PASS       a "must" case behaved exactly as the project requires
 *   FAIL       a "must" case behaved differently -> a real bug, exit code 1
 *   DEFECT     a "record" case: the DESIRED behaviour is not met. These are the
 *              known open defects (see docs/80-verification.md 5.8); they do not
 *              fail the exit code, but they are printed loudly.
 *
 * LIMITS: the mock is not the WeChat cloud. It proves JS logic, not database
 * security rules. Cases needing real client behaviour are NOT covered here.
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

const cloud = require(MOCK);
const mock = cloud.__mock;

function load(name) {
  return require(path.join(ROOT, 'cloudfunctions', name, 'index.js'));
}

const login = load('login');
const oilRecord = load('oilRecord');
const shiftList = load('shiftList');
const userList = load('userList');
const tenantMigrate = load('tenantMigrate');

const ADMIN = 'openid_admin';
const USER1 = 'openid_user1';
const USER2 = 'openid_user2';
const STAFF1 = 'openid_staff1';
const STAFF2 = 'openid_staff2';

function user(openid, role, extra) {
  return Object.assign(
    { _id: 'doc_' + openid, _openid: openid, nick_name: openid, role: role, is_active: true },
    extra || {}
  );
}

const BASE = {
  users: [user(ADMIN, 'admin'), user(USER1, 'user'), user(USER2, 'user'), user(STAFF1, 'staff')],
  oil_records: [],
  shifts: [],
};

function codeOf(res) {
  return res && res.ok === false ? res.code : 'OK';
}

/**
 * 第 22 轮：本地用例跑在"tenant_id 回填已完成"的世界里 —— reset 之后先跑一遍 tenantMigrate
 * （种子数据补上 tenant_id = 磊城）。这也顺带让迁移函数在每个用例里被跑一次（幂等由专门用例守）。
 */
async function resetWithMigrate(seed) {
  mock.reset(seed || {});
  mock.setOpenid(''); // 控制台通道（无 OPENID）→ 迁移不受角色限制
  await tenantMigrate.main({});
}

const cases = [];
function must(id, desc, spec) {
  cases.push(Object.assign({ id: id, desc: desc, kind: 'must' }, spec));
}
function record(id, desc, spec) {
  cases.push(Object.assign({ id: id, desc: desc, kind: 'record' }, spec));
}

// ---------- A group: privilege escalation ----------
must('A-01', 'non-admin calls userList/list', {
  actor: USER1,
  seed: BASE,
  fn: () => userList.main({ action: 'list' }),
  check: (res) => ({ pass: codeOf(res) === 'FORBIDDEN', note: codeOf(res) }),
});

must('A-02', 'non-admin calls userList/summary (with and without role param)', {
  actor: USER1,
  seed: BASE,
  fn: async () => {
    const a = await userList.main({ action: 'summary' });
    const b = await userList.main({ action: 'summary', role: 'admin' });
    return { codeA: codeOf(a), codeB: codeOf(b) };
  },
  check: (res) => ({ pass: res.codeA === 'FORBIDDEN' && res.codeB === 'FORBIDDEN', note: res.codeA + ' / ' + res.codeB }),
});

must('A-03', 'non-admin calls userList/setActive on another user', {
  actor: USER1,
  seed: BASE,
  fn: () => userList.main({ action: 'setActive', userId: 'doc_' + USER2, isActive: false }),
  check: (res, snap) => {
    const target = snap('users').find((u) => u._openid === USER2);
    return { pass: codeOf(res) === 'FORBIDDEN' && target.is_active === true, note: codeOf(res) + ', target.is_active=' + target.is_active };
  },
});

must('A-04', 'shiftList/all is retired without writing', {
  actor: USER1,
  seed: BASE,
  fn: () => shiftList.main({ action: 'all' }),
  check: (res, snap) => ({
    pass: codeOf(res) === 'FEATURE_RETIRED' && snap('shifts').length === 0,
    note: codeOf(res) + ', shifts=' + snap('shifts').length,
  }),
});

must('A-05', 'shiftList/add is retired for every actor', {
  actor: USER1,
  seed: BASE,
  fn: () => shiftList.main({ action: 'add', staffOpenid: STAFF1, workDate: '2026-10-01', startTime: '09:00', endTime: '12:00' }),
  check: (res, snap) => ({ pass: codeOf(res) === 'FEATURE_RETIRED' && snap('shifts').length === 0, note: codeOf(res) + ', shifts=' + snap('shifts').length }),
});

must('A-06', 'unregistered openid cannot write an oil record', {
  actor: 'openid_ghost',
  seed: BASE,
  fn: () => oilRecord.main({ action: 'add', amount: 10 }),
  check: (res, snap) => ({
    pass: codeOf(res) === 'FORBIDDEN' && snap('oil_records').length === 0,
    note: codeOf(res) + ', records=' + snap('oil_records').length,
  }),
});

must('A-07', 'forged user_openid cannot redirect the write', {
  actor: USER1,
  seed: BASE,
  fn: () => oilRecord.main({ action: 'add', amount: 5, user_openid: USER2 }),
  check: (res, snap) => {
    const row = snap('oil_records')[0];
    return { pass: !!row && row.user_openid === USER1, note: 'stored owner=' + (row ? row.user_openid : 'none') };
  },
});

must('A-08', 'shiftList/mine is retired and preserves existing shifts', {
  actor: STAFF1,
  seed: Object.assign({}, BASE, {
    shifts: [
      { _id: 'sh1', staff_openid: STAFF1, work_date: '2026-10-01', start_time: '09:00', end_time: '12:00' },
      { _id: 'sh2', staff_openid: STAFF2, work_date: '2026-10-01', start_time: '13:00', end_time: '18:00' },
    ],
  }),
  fn: () => shiftList.main({ action: 'mine', staffOpenid: STAFF2 }),
  check: (res, snap) => {
    return { pass: codeOf(res) === 'FEATURE_RETIRED' && snap('shifts').length === 2, note: codeOf(res) + ', rows=' + snap('shifts').length };
  },
});

record('A-10a', 'disabled user can still log in', {
  actor: 'openid_off',
  seed: Object.assign({}, BASE, { users: BASE.users.concat([user('openid_off', 'user', { is_active: false })]) }),
  fn: () => login.main({ action: 'login' }),
  check: (res) => ({ pass: res.ok === false, note: codeOf(res) + ', isRegistered=' + (res.data && res.data.isRegistered) }),
});

record('A-10b', 'disabled user can still write an oil record', {
  actor: 'openid_off',
  seed: Object.assign({}, BASE, { users: BASE.users.concat([user('openid_off', 'user', { is_active: false })]) }),
  fn: () => oilRecord.main({ action: 'add', amount: 10 }),
  check: (res, snap) => ({ pass: res.ok === false, note: codeOf(res) + ', records=' + snap('oil_records').length }),
});

// R2-B-A10A 阳性对照：修复不得把活跃用户一并拒绝。
must('A-10c', 'active user can still log in (positive control for the disabled-user fix)', {
  actor: 'openid_active_a10c',
  seed: Object.assign({}, BASE, { users: BASE.users.concat([user('openid_active_a10c', 'user', { is_active: true })]) }),
  fn: () => login.main({ action: 'login' }),
  check: (res) => ({
    pass: res.ok === true && !!res.data && res.data.isRegistered === true,
    note: 'ok=' + res.ok + ', isRegistered=' + (res.data && res.data.isRegistered),
  }),
});

// ---------- B group: boundaries ----------
must('B-01', 'duplicate register is idempotent', {
  actor: USER1,
  seed: BASE,
  fn: () => login.main({ action: 'register', profile: { nick_name: 'x' } }),
  check: (res, snap) => ({
    pass: res.ok === true && res.data.alreadyRegistered === true && snap('users').filter((u) => u._openid === USER1).length === 1,
    note: 'alreadyRegistered=' + (res.data && res.data.alreadyRegistered),
  }),
});

must('B-02', 'register rejects empty / blank / over-long nick_name', {
  actor: 'openid_new',
  seed: BASE,
  fn: async () => {
    const a = await login.main({ action: 'register', profile: { nick_name: '' } });
    const b = await login.main({ action: 'register', profile: { nick_name: '   ' } });
    const c = await login.main({ action: 'register', profile: { nick_name: 'x'.repeat(31) } });
    return [codeOf(a), codeOf(b), codeOf(c)].join(',');
  },
  check: (res) => ({ pass: res === 'INVALID_PARAM,INVALID_PARAM,INVALID_PARAM', note: res }),
});

must('B-03', 'legacy register upgrades every valid new identity with zero auth writes', {
  actor: 'openid_new',
  seed: BASE,
  fn: async () => {
    const out = [];
    const unchanged = [];
    const tries = [
      { actor: 'p1', phone: '' },
      { actor: 'p2', phone: '13800138000' },
      { actor: 'p3', phone: ' 13900139000 ' },
      { actor: 'p4', phone: '13700137000' },
    ];
    for (const t of tries) {
      const before = JSON.stringify([
        mock.snapshot('users'),
        mock.snapshot('accounts'),
        mock.snapshot('account_credentials'),
        mock.snapshot('account_sessions'),
      ]);
      mock.setOpenid(t.actor);
      const res = await login.main({ action: 'register', profile: { nick_name: 'n', phone: t.phone } });
      out.push(codeOf(res));
      unchanged.push(before === JSON.stringify([
        mock.snapshot('users'),
        mock.snapshot('accounts'),
        mock.snapshot('account_credentials'),
        mock.snapshot('account_sessions'),
      ]));
    }
    return { codes: out.join(','), unchanged: unchanged.join(',') };
  },
  check: (res) => ({
    pass: res.codes === 'UPGRADE_REQUIRED,UPGRADE_REQUIRED,UPGRADE_REQUIRED,UPGRADE_REQUIRED' &&
      res.unchanged === 'true,true,true,true',
    note: 'codes=' + res.codes + ' zeroWrites=' + res.unchanged,
  }),
});

must('B-04', 'oil amount rejects 0 / negative / non-numeric / over max, accepts max', {
  actor: USER1,
  seed: BASE,
  fn: async () => {
    const out = [];
    for (const amount of [0, -5, 'abc', 10001, 10000]) {
      const res = await oilRecord.main({ action: 'add', amount: amount });
      out.push(codeOf(res));
    }
    return out.join(',');
  },
  check: (res) => ({ pass: res === 'INVALID_PARAM,INVALID_PARAM,INVALID_PARAM,INVALID_PARAM,OK', note: res }),
});

must('B-05', 'oil remain rejects negative / over max, accepts 0 and max', {
  actor: USER1,
  seed: BASE,
  fn: async () => {
    const out = [];
    for (const remain of [-1, 0, 10000, 10001]) {
      const res = await oilRecord.main({ action: 'add', amount: 1, remain: remain });
      out.push(codeOf(res));
    }
    return out.join(',');
  },
  check: (res) => ({ pass: res === 'INVALID_PARAM,OK,OK,INVALID_PARAM', note: res }),
});

must('B-06', 'oil remark is truncated to 100 chars', {
  actor: USER1,
  seed: BASE,
  fn: () => oilRecord.main({ action: 'add', amount: 1, remark: 'x'.repeat(500) }),
  check: (res, snap) => {
    const row = snap('oil_records')[0];
    return { pass: !!row && row.remark.length === 100, note: 'remark.length=' + (row ? row.remark.length : 'none') };
  },
});

must('B-07', 'retired shift add rejects malformed ranges with zero writes', {
  actor: ADMIN,
  seed: BASE,
  fn: async () => {
    const a = await shiftList.main({ action: 'add', staffOpenid: STAFF1, workDate: '2026-10-02', startTime: '09:00', endTime: '09:00' });
    const b = await shiftList.main({ action: 'add', staffOpenid: STAFF1, workDate: '2026-10-02', startTime: '12:00', endTime: '09:00' });
    return codeOf(a) + ',' + codeOf(b);
  },
  check: (res, snap) => ({ pass: res === 'FEATURE_RETIRED,FEATURE_RETIRED' && snap('shifts').length === 0, note: res + ', shifts=' + snap('shifts').length }),
});

must('B-08', 'retired shift add cannot create overlap or back-to-back rows', {
  actor: ADMIN,
  seed: Object.assign({}, BASE, {
    shifts: [{ _id: 'sh1', staff_openid: STAFF1, work_date: '2026-10-03', start_time: '09:00', end_time: '12:00' }],
  }),
  fn: async () => {
    const a = await shiftList.main({ action: 'add', staffOpenid: STAFF1, workDate: '2026-10-03', startTime: '11:00', endTime: '14:00' });
    const b = await shiftList.main({ action: 'add', staffOpenid: STAFF1, workDate: '2026-10-03', startTime: '12:00', endTime: '14:00' });
    return codeOf(a) + ',' + codeOf(b);
  },
  check: (res, snap) => ({ pass: res === 'FEATURE_RETIRED,FEATURE_RETIRED' && snap('shifts').length === 1, note: res + ', shifts=' + snap('shifts').length }),
});

must('B-09a', 'retired shift add rejects a cross-midnight range', {
  actor: ADMIN,
  seed: BASE,
  fn: () => shiftList.main({ action: 'add', staffOpenid: STAFF1, workDate: '2026-10-04', startTime: '22:00', endTime: '02:00' }),
  check: (res, snap) => ({ pass: codeOf(res) === 'FEATURE_RETIRED' && snap('shifts').length === 0, note: codeOf(res) + ', shifts=' + snap('shifts').length }),
});

record('B-09b', 'shift add for a non-existent staff member', {
  actor: ADMIN,
  seed: BASE,
  fn: () => shiftList.main({ action: 'add', staffOpenid: 'openid_ghost', workDate: '2026-10-05', startTime: '09:00', endTime: '12:00' }),
  check: (res, snap) => ({ pass: res.ok === false, note: codeOf(res) + ', orphan shifts=' + snap('shifts').length }),
});

// ---------- 第 22 轮：tenant 多租户隔离（B22-3 / B22-5）----------
const T_A = 'leicheng';
const T_B = 'yincheng';
const B_USER = 'openid_b_user';
const B_ADMIN = 'openid_b_admin';
const LEDGER_AT = new Date('2026-10-01T04:00:00.000Z');

function tUser(openid, tenant, role, extra) {
  return Object.assign(user(openid, role), tenant ? { tenant_id: tenant } : {}, extra || {});
}

/** 两个租户各一套数据；id 都可猜，专门用来验证"跨租户 = 不存在" */
function tenantSeed() {
  return {
    users: [
      tUser(USER1, T_A, 'user'),
      tUser(STAFF1, T_A, 'staff'),
      tUser(ADMIN, T_A, 'admin'),
      tUser(B_USER, T_B, 'user'),
      tUser(B_ADMIN, T_B, 'admin'),
    ],
    requests: [
      { _id: 'req-a', _openid: USER1, user_openid: USER1, contact_name: 'A店', amount: 10, expect_at: '', remark: '', status: 'pending', handler_openid: '', handler_name: '', status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_A },
      { _id: 'req-b', _openid: B_USER, user_openid: B_USER, contact_name: 'B店', amount: 99, expect_at: '', remark: '', status: 'pending', handler_openid: '', handler_name: '', status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_B },
    ],
    oil_records: [
      { _id: 'rec-a', user_openid: USER1, amount: 10, paid_amount: 100, debt_amount: 0, confirmed: true, recorded_at: LEDGER_AT, tenant_id: T_A },
      { _id: 'rec-b', user_openid: B_USER, amount: 9, paid_amount: 900, debt_amount: 0, confirmed: true, recorded_at: LEDGER_AT, tenant_id: T_B },
    ],
    ledger_entries: [
      { _id: 'led-a', direction: 'income', category_key: 'fuel', category_text: '加油', amount: 100, occurred_at: LEDGER_AT, store_id: '', store_name_snapshot: '未关联门店', remark: '', source_type: 'manual', confirmed: true, deleted: false, change_logs: [], tenant_id: T_A },
      { _id: 'led-b', direction: 'income', category_key: 'fuel', category_text: '加油', amount: 900, occurred_at: LEDGER_AT, store_id: '', store_name_snapshot: '未关联门店', remark: '', source_type: 'manual', confirmed: true, deleted: false, change_logs: [], tenant_id: T_B },
    ],
    service_items: [
      { _id: 'item-a', name: 'A内容', sort_order: 1, is_active: true, tenant_id: T_A },
      { _id: 'item-b', name: 'B内容', sort_order: 1, is_active: true, tenant_id: T_B },
    ],
    stores: [
      { _id: 'doc_' + ADMIN, tenant_id: T_A, name: 'A一号店', code: 'a1', active: true, deleted: false },
      { _id: 'doc_' + B_ADMIN, tenant_id: T_B, name: 'B一号店', code: 'b1', active: true, deleted: false },
    ],
  };
}

const oilRequest = load('oilRequest');
const ledgerList = load('ledgerList');
const serviceList = load('serviceList');

must('A-11', '第22轮：跨租户的单据/账目/用户一律当"不存在"（NOT_FOUND），且数据一个字没动', {
  actor: ADMIN,
  seed: tenantSeed(),
  fn: async () => {
    const before = JSON.stringify(mock.snapshot('requests'));
    const codes = [
      codeOf(await oilRequest.main({ action: 'list', requestId: 'req-b', scope: 'all' })),
      codeOf(await oilRequest.main({ action: 'updateStatus', requestId: 'req-b', status: 'accepted' })),
      codeOf(await userList.main({ action: 'setActive', userId: 'doc_' + B_USER, isActive: false })),
      codeOf(await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'led-b' })),
      codeOf(await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'led-b' })),
      codeOf(await ledgerList.main({ action: 'updateManual', id: 'led-b', amount: 5 })),
      codeOf(await oilRecord.main({ action: 'updateLedgerMeta', recordId: 'rec-b', categoryKey: 'fuel' })),
    ].join(',');
    return { codes: codes, unchanged: before === JSON.stringify(mock.snapshot('requests')) };
  },
  check: (res, snap) => ({
    pass:
      res.codes === 'NOT_FOUND,NOT_FOUND,NOT_FOUND,NOT_FOUND,NOT_FOUND,NOT_FOUND,NOT_FOUND' &&
      res.unchanged === true &&
      (snap('ledger_entries').find((r) => r._id === 'led-b') || {}).deleted === false,
    note: '七个动作=' + res.codes + ' 单据未变=' + res.unchanged,
  }),
});

must('A-12', '第22轮：列表 / 汇总只看本租户（订单、账面、用户、介绍位都不串租户）', {
  actor: ADMIN,
  seed: tenantSeed(),
  fn: async () => {
    const orders = await oilRequest.main({ action: 'list', scope: 'all' });
    const overview = await ledgerList.main({ action: 'overview', month: '2026-10' });
    const flow = await ledgerList.main({ action: 'list', month: '2026-10' });
    const users = await userList.main({ action: 'list' });
    const summary = await userList.main({ action: 'summary' });
    const services = await serviceList.main({ action: 'list' });
    return {
      orderIds: (orders.data.list || []).map((r) => r._id).join(','),
      income: overview.data.income,
      flowIds: (flow.data.list || []).map((r) => r.id).join(','),
      userIds: (users.data.list || []).map((r) => r._id).sort().join(','),
      totalUsers: summary.data.totalUsers,
      serviceRetired: services.ok === false && services.code === 'FEATURE_RETIRED',
    };
  },
  check: (res) => ({
    pass:
      // 月收入 200 = 订单账 rec-a（已收 100）+ 手工账 led-a（100）；两者都在账面流水里（订单账也要入账）
      res.orderIds === 'req-a' && res.income === 200 && res.flowIds === 'rec-a,led-a' &&
      res.userIds === ['doc_' + USER1, 'doc_' + STAFF1, 'doc_' + ADMIN].sort().join(',') &&
      res.totalUsers === 3 && res.serviceRetired === true,
    note: '订单=' + res.orderIds + ' 月收入=' + res.income + ' 流水=' + res.flowIds +
      ' 用户=' + res.userIds + '（汇总 ' + res.totalUsers + '）介绍位已退役=' + res.serviceRetired,
  }),
});

must('A-13', '第22轮：写入的 tenant_id 从 caller 继承 —— 前端伪造 tenant_id 一律不认', {
  actor: USER1,
  seed: tenantSeed(),
  fn: async () => {
    await oilRequest.main({ action: 'create', amount: 5, tenant_id: T_B });
    const mine = mock.snapshot('requests').filter((r) => r._id !== 'req-a' && r._id !== 'req-b');
    mock.setOpenid(STAFF1);
    await oilRecord.main({ action: 'add', userId: 'doc_' + USER1, amount: 3, paidAmount: 30, payMethod: 'cash' });
    const records = mock.snapshot('oil_records').filter((r) => r._id !== 'rec-a' && r._id !== 'rec-b');
    return {
      count: mine.length + records.length,
      requestTenants: mine.map((r) => r.tenant_id).join(','),
      recordTenants: records.map((r) => r.tenant_id).join(','),
    };
  },
  check: (res) => ({
    pass: res.count === 2 && res.requestTenants === T_A && res.recordTenants === T_A,
    note: '新建单据租户=' + res.requestTenants + ' 新建记录租户=' + res.recordTenants,
  }),
});

must('A-14', '第22轮：平台超管名单默认空 → 跨租户照旧 NOT_FOUND；注入后只读放行、写仍按本租户', {
  actor: ADMIN,
  seed: tenantSeed(),
  fn: async () => {
    const dryDetail = await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'led-b' });
    const dryOne = await oilRequest.main({ action: 'list', requestId: 'req-b', scope: 'all' });
    // 注入平台超管名单（本地用例专用钩子；生产不调用）→ 命中者可跨租户**读**
    ledgerList._test.setPlatformAdmins([ADMIN]);
    oilRequest._test.setPlatformAdmins([ADMIN]);
    const read = await ledgerList.main({ action: 'detail', source: 'ledger_entry', id: 'led-b' });
    const readOne = await oilRequest.main({ action: 'list', requestId: 'req-b', scope: 'all' });
    const write = await ledgerList.main({ action: 'remove', source: 'ledger_entry', id: 'led-b' });
    const move = await oilRequest.main({ action: 'updateStatus', requestId: 'req-b', status: 'accepted' });
    ledgerList._test.setPlatformAdmins([]);
    oilRequest._test.setPlatformAdmins([]);
    return {
      dry: codeOf(dryDetail) + ',' + codeOf(dryOne),
      read: codeOf(read) + ',' + codeOf(readOne),
      write: codeOf(write) + ',' + codeOf(move),
      readAmount: read.ok ? read.data.entry.amount : 0,
      readShop: readOne.ok ? readOne.data.request.contact_name : '',
    };
  },
  check: (res) => ({
    pass:
      res.dry === 'NOT_FOUND,NOT_FOUND' &&
      res.read === 'OK,OK' && res.readAmount === 900 && res.readShop === 'B店' &&
      res.write === 'NOT_FOUND,NOT_FOUND',
    note: '默认名单=' + res.dry + ' 注入后读=' + res.read + '（B 账 ' + res.readAmount + ' / ' + res.readShop + '）写=' + res.write,
  }),
});

/** 迁移前的世界：故意一条 tenant_id 都没有（A-15 用；**不走 resetWithMigrate**） */
const LEGACY_SEED = {
  users: [tUser(USER1, '', 'user'), { _id: 'doc_legacy', _openid: 'openid_legacy', nick_name: '老数据', role: 'user', is_active: true }],
  requests: [{ _id: 'legacy-req', user_openid: USER1, contact_name: '老店', amount: 7, status: 'pending', created_at: 1 }],
  oil_records: [{ _id: 'legacy-rec', user_openid: USER1, amount: 6, paid_amount: 60, debt_amount: 6, confirmed: true }],
  ledger_entries: [{ _id: 'legacy-led', direction: 'income', category_key: 'fuel', category_text: '加油', amount: 60, source_type: 'manual', confirmed: true, deleted: false }],
  stores: [],
};

must('A-15', '第22轮：tenantMigrate 幂等 —— 第一遍只补 tenant_id、第二遍 0 改动；其它字段不被动过', {
  actor: '',
  seed: LEGACY_SEED,
  fn: async () => {
    // ⚠️ 这个用例要的是"迁移前的世界"，所以**不能用 resetWithMigrate**：手工 reset
    mock.reset(LEGACY_SEED);
    mock.setOpenid('');
    const before = JSON.parse(JSON.stringify(mock.snapshot('requests')[0]));
    const first = await tenantMigrate.main({});
    const second = await tenantMigrate.main({});
    const after = JSON.parse(JSON.stringify(mock.snapshot('requests')[0]));
    const rows = mock.snapshot('users').concat(mock.snapshot('requests')).concat(mock.snapshot('oil_records')).concat(mock.snapshot('ledger_entries'));
    // 除了 tenant_id，其余字段逐字段相同（含金额与归属快照）
    delete before.tenant_id;
    delete after.tenant_id;
    return {
      firstTotal: first.data.totalPatched,
      firstUsers: first.data.report.users.patched,
      secondTotal: second.data.totalPatched,
      missing: rows.filter((r) => !r.tenant_id).length,
      foreign: rows.filter((r) => r.tenant_id && r.tenant_id !== T_A).length,
      sameOtherFields: JSON.stringify(before) === JSON.stringify(after),
      tenants: rows.map((r) => r.tenant_id).filter((v) => v !== T_A).length,
    };
  },
  check: (res) => ({
    pass:
      // 迁移前共 5 条没有 tenant_id（2 用户 + 1 单 + 1 记录 + 1 手工账）
      res.firstTotal === 5 && res.firstUsers === 2 && res.secondTotal === 0 &&
      res.missing === 0 && res.tenants === 0 && res.sameOtherFields === true,
    note: '第一遍补 ' + res.firstTotal + ' 条（users ' + res.firstUsers + '）第二遍 ' + res.secondTotal +
      ' 条；仍缺=' + res.missing + ' 非磊城=' + res.tenants + ' 其它字段未动=' + res.sameOtherFields,
  }),
});

// ---------- 第 22 轮 B2：改角色（B22b-1）----------
/** 改角色专用种子：A 租户里有客户/员工/财务/老板，B 租户有一个客户（跨租户用） */
function roleSeed() {
  return {
    users: [
      Object.assign(tUser(USER1, T_A, 'user'), { nick_name: '老李' }),
      Object.assign(tUser(STAFF1, T_A, 'staff'), { nick_name: '员工甲' }),
      Object.assign(tUser('openid_finance_a', T_A, 'finance'), { nick_name: '财务甲' }),
      Object.assign(tUser(ADMIN, T_A, 'admin'), { nick_name: '王老板' }),
      Object.assign(tUser(B_USER, T_B, 'user'), { nick_name: 'B用户' }),
      Object.assign(tUser('openid_role_target', T_A, 'staff'), { accountId: 'role-account', version: 1 }),
      Object.assign(tUser('openid_role_customer', T_A, 'user'), { nick_name: '待转员工客户', accountId: 'role-customer-account', version: 1 }),
    ],
    accounts: [
      { _id: 'role-account', status: 'active', authVersion: 1, securityVersion: 1 },
      { _id: 'role-customer-account', status: 'active', authVersion: 1, securityVersion: 1, permissionRevision: 1 },
    ],
    tenant_memberships: [
      { _id: 'role-member', memberId: 'role-member', accountId: 'role-account', tenantId: T_A, role: 'staff', isActive: true, version: 1 },
      { _id: 'role-customer-member', memberId: 'role-customer-member', accountId: 'role-customer-account', tenantId: T_A, role: 'user', isActive: true, version: 1 },
    ],
    owner_entitlements: [{ _id: 'role-owner', accountId: 'role-account', tenantId: T_B, status: 'active', version: 1 }],
    tenant_settings: [{ _id: T_A, employeeScopeVersion: 1 }],
    tenant_subscriptions: [{ _id: T_A, planCode: 'free', activeMemberCount: 0, periodEndAt: 0, usageVersion: 1 }],
    requests: [], oil_records: [], ledger_entries: [], service_items: [], stores: [],
  };
}

// B01-R02: only roleSeed / A-16 / A-17 and these dedicated snapshots change.
function roleSnapshot() {
  return JSON.stringify(['users', 'accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'tenant_subscriptions', 'account_sessions', 'account_device_grants', 'request_keys'].map((n) => mock.snapshot(n)));
}

must('A-16', 'V2.1：旧改岗入口同步唯一成员桥、版本、范围及审计，缺桥/多义/非法岗位零写入', {
  actor: ADMIN,
  seed: roleSeed(),
  fn: async () => {
    const steps = [];
    const owners = JSON.stringify(mock.snapshot('owner_entitlements'));
    const roles = ['sales', 'finance', 'staff'];
    for (let i = 0; i < roles.length; i += 1) {
      const res = await userList.main({ action: 'setRole', userId: 'doc_openid_role_target', role: roles[i] });
      steps.push(codeOf(res));
      const u = mock.snapshot('users').find((r) => r._id === 'doc_openid_role_target');
      const m = mock.snapshot('tenant_memberships').find((r) => r._id === 'role-member');
      if (u.role !== roles[i] || m.role !== roles[i] || u.version !== i + 2 || m.version !== i + 2) steps.push('SYNC_FAILED');
    }
    const row = mock.snapshot('users').find((u) => u._id === 'doc_openid_role_target') || {};
    const logs = row.role_change_logs || [];
    const denied = [];
    for (const role of ['admin', 'owner', 'user']) {
      const before = roleSnapshot();
      denied.push(codeOf(await userList.main({ action: 'setRole', userId: row._id, role })) === 'INVALID_PARAM' && roleSnapshot() === before);
    }
    // A known legacy employee without a bridge must not be repaired on write.
    let before = roleSnapshot();
    denied.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_' + STAFF1, role: 'sales' })) === 'MEMBERSHIP_SYNC_REQUIRED' && roleSnapshot() === before);
    await cloud.database().collection('users').doc('role-duplicate').set({ data: { accountId: 'role-account', tenant_id: T_A, role: 'staff', is_active: true } });
    before = roleSnapshot();
    denied.push(codeOf(await userList.main({ action: 'setRole', userId: row._id, role: 'sales' })) === 'MEMBERSHIP_SYNC_REQUIRED' && roleSnapshot() === before);
    return {
      steps: steps.join(','),
      role: row.role,
      changedBy: row.role_changed_by,
      hasAt: !!row.role_changed_at,
      logs: logs.length,
      firstFrom: (logs[0] || {}).from,
      lastTo: (logs[logs.length - 1] || {}).to,
      noOpenid: JSON.stringify(logs).indexOf('openid') === -1,
      pairs: logs.map((r) => r.from + '>' + r.to).join(','),
      scope: (mock.snapshot('tenant_settings').find((r) => r._id === T_A) || {}).employeeScopeVersion,
      denied: denied.every(Boolean),
      ownerUnchanged: owners === JSON.stringify(mock.snapshot('owner_entitlements')),
    };
  },
  check: (res) => ({
    pass:
      res.steps === 'OK,OK,OK' && res.role === 'staff' &&
      res.changedBy === '王老板' && res.hasAt === true &&
      res.logs === 3 && res.pairs === 'staff>sales,sales>finance,finance>staff' && res.noOpenid === true &&
      res.scope === 4 && res.denied && res.ownerUnchanged,
    note: '共同事务=' + res.steps + ' 范围版本=' + res.scope + ' 拒绝零写=' + res.denied + ' owner独立=' + res.ownerUnchanged + ' 改角色人（快照）=' + res.changedBy +
      ' 留痕=' + res.logs + ' 条（' + res.firstFrom + '→…→' + res.lastTo + '）含 openid=' + (res.noOpenid === false),
  }),
});

must('A-32', '客户转员工：同一 users/account/member 行升级岗位，计名额、撤会话并返回员工 memberId', {
  actor: ADMIN,
  seed: roleSeed(),
  fn: async () => {
    const beforeAccount = mock.snapshot('accounts').find((r) => r._id === 'role-customer-account') || {};
    const res = await userList.main({ action: 'setRole', userId: 'doc_openid_role_customer', role: 'sales' });
    const user = mock.snapshot('users').find((r) => r._id === 'doc_openid_role_customer') || {};
    const member = mock.snapshot('tenant_memberships').find((r) => r._id === 'role-customer-member') || {};
    const account = mock.snapshot('accounts').find((r) => r._id === 'role-customer-account') || {};
    const subscription = mock.snapshot('tenant_subscriptions').find((r) => r._id === T_A) || {};
    return {
      code: codeOf(res), memberId: res && res.data && res.data.memberId,
      userRole: user.role, memberRole: member.role,
      userVersion: user.version, memberVersion: member.version,
      accountRevision: account.permissionRevision,
      beforeRevision: beforeAccount.permissionRevision,
      memberCount: subscription.activeMemberCount,
      audit: (user.role_change_logs || []).map((r) => r.from + '>' + r.to).join(','),
    };
  },
  check: (res) => ({
    pass: res.code === 'OK' && res.memberId === 'role-customer-member' &&
      res.userRole === 'sales' && res.memberRole === 'sales' &&
      res.userVersion === 2 && res.memberVersion === 2 &&
      res.beforeRevision === 1 && res.accountRevision === 2 &&
      res.memberCount === 1 && res.audit === 'user>sales',
    note: 'code=' + res.code + ' member=' + res.memberId + ' roles=' + res.userRole + '/' + res.memberRole +
      ' versions=' + res.userVersion + '/' + res.memberVersion + ' permission=' + res.beforeRevision + '→' + res.accountRevision +
      ' 名额=' + res.memberCount + ' 审计=' + res.audit,
  }),
});

must('A-33', '停用客户转员工：岗位同步但不提前计活跃员工名额', {
  actor: ADMIN,
  seed: roleSeed(),
  fn: async () => {
    await cloud.database().collection('users').doc('doc_openid_role_customer').update({ data: { is_active: false } });
    await cloud.database().collection('tenant_memberships').doc('role-customer-member').update({ data: { isActive: false } });
    const res = await userList.main({ action: 'setRole', userId: 'doc_openid_role_customer', role: 'staff' });
    const user = mock.snapshot('users').find((r) => r._id === 'doc_openid_role_customer') || {};
    const member = mock.snapshot('tenant_memberships').find((r) => r._id === 'role-customer-member') || {};
    const subscription = mock.snapshot('tenant_subscriptions').find((r) => r._id === T_A) || {};
    return {
      code: codeOf(res), userRole: user.role, memberRole: member.role,
      userActive: user.is_active, memberActive: member.isActive,
      memberCount: subscription.activeMemberCount,
    };
  },
  check: (res) => ({
    pass: res.code === 'OK' && res.userRole === 'staff' && res.memberRole === 'staff' &&
      res.userActive === false && res.memberActive === false && res.memberCount === 0,
    note: 'code=' + res.code + ' roles=' + res.userRole + '/' + res.memberRole +
      ' active=' + res.userActive + '/' + res.memberActive + ' 名额=' + res.memberCount,
  }),
});

must('A-17', '第22轮 B2：改角色的拒绝矩阵 —— finance / staff / 普通用户 / 自己 / 非法 role / 跨租户', {
  actor: 'openid_finance_a',
  seed: roleSeed(),
  fn: async () => {
    const codes = [];
    const before = roleSnapshot();
    codes.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_openid_role_target', role: 'sales' })));
    mock.setOpenid(STAFF1);
    codes.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_openid_role_target', role: 'sales' })));
    mock.setOpenid(USER1);
    codes.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_openid_role_target', role: 'sales' })));
    mock.setOpenid(ADMIN);
    codes.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_' + ADMIN, role: 'staff' })));
    codes.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_' + USER1, role: 'root' })));
    codes.push(codeOf(await userList.main({ action: 'setRole', userId: 'doc_' + B_USER, role: 'staff' })));
    const row = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    const bRow = mock.snapshot('users').find((u) => u._openid === B_USER) || {};
    return { codes: codes.join(','), userRole: row.role, bRole: bRow.role, unchanged: roleSnapshot() === before };
  },
  check: (res) => ({
    pass:
      res.codes === 'FORBIDDEN,FORBIDDEN,FORBIDDEN,FORBIDDEN,INVALID_PARAM,NOT_FOUND' &&
      res.userRole === 'user' && res.bRole === 'user' && res.unchanged,
    note: '财务/员工/客户/改自己/非法值/跨租户=' + res.codes +
      ' 目标角色未变=' + res.userRole + ' 跨租户目标未变=' + res.bRole,
  }),
});

// ---------- 第 23 轮：代理码 agentCode（只读 resolve / 显式 bind / 换代理需目标 admin 接受）----------
const agentCode = load('agentCode');

function agentSeed() {
  const past = new Date(Date.now() - 86400000);
  const future = new Date(Date.now() + 10 * 86400000);
  return {
    users: [
      Object.assign(tUser(USER1, T_A, 'user'), { nick_name: '老李' }),
      Object.assign(tUser(STAFF1, T_A, 'staff'), { nick_name: '员工甲' }),
      Object.assign(tUser(ADMIN, T_A, 'admin'), { nick_name: '磊城老板' }),
      Object.assign(tUser(B_USER, T_B, 'user'), { nick_name: 'B用户' }),
      Object.assign(tUser(B_ADMIN, T_B, 'admin'), { nick_name: 'B老板' }),
    ],
    agent_codes: [
      { _id: 'c1', tenant_id: T_A, code: 'AAAAAA', active: true, expires_at: null },
      { _id: 'c2', tenant_id: T_B, code: 'BBBBBB', active: true, expires_at: future },
      { _id: 'c3', tenant_id: T_B, code: 'CCCCCC', active: true, expires_at: past },
    ],
    requests: [{ _id: 'req-a', _openid: USER1, user_openid: USER1, contact_name: 'A店', amount: 10, status: 'pending', status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_A }],
    oil_records: [{ _id: 'rec-a', user_openid: USER1, amount: 10, paid_amount: 100, debt_amount: 0, confirmed: true, tenant_id: T_A }],
    ledger_entries: [{ _id: 'led-a', direction: 'income', category_key: 'fuel', category_text: '加油', amount: 100, source_type: 'manual', confirmed: true, deleted: false, tenant_id: T_A }],
    service_items: [], stores: [],
  };
}

must('A-18', '第23轮：代理码 resolve 只读 —— 有效/过期/不存在三个分支都不改任何数据', {
  actor: USER1,
  seed: agentSeed(),
  fn: async () => {
    const before = JSON.stringify([mock.snapshot('users'), mock.snapshot('agent_codes')]);
    const good = await agentCode.main({ action: 'resolve', code: 'AAAAAA' });
    const expired = await agentCode.main({ action: 'resolve', code: 'CCCCCC' });
    const missing = await agentCode.main({ action: 'resolve', code: 'ZZZ999' });
    const lower = await agentCode.main({ action: 'resolve', code: 'aaaaaa' });
    const after = JSON.stringify([mock.snapshot('users'), mock.snapshot('agent_codes')]);
    return {
      codes: [
        good.data.valid, good.data.tenantName, good.data.expiresAt,
        expired.data.valid, expired.data.reason,
        missing.data.valid, missing.data.reason,
        lower.data.valid,
      ].join('|'),
      unchanged: before === after,
    };
  },
  check: (res) => ({
    pass:
      // 无限期码没有 expires_at → 回 null（join 后显示为空串）
      res.codes === 'true|莆田||false|EXPIRED|false|NOT_FOUND|true' && res.unchanged === true,
    note: '有效/过期/不存在/小写= ' + res.codes + ' 数据未变=' + res.unchanged,
  }),
});

must('A-19', '第23轮：代理码 bind 必须显式调用（不调就不写）+ 幂等（同代理第二次 unchanged:true 且不加留痕）', {
  actor: USER1,
  seed: agentSeed(),
  fn: async () => {
    // 第 24 轮 B24-1.1 起"已归属直绑别家"由守卫拒绝（A-21 守）；这条继续守"显式 bind + 幂等"，
    // 所以先把该用户设成**首绑**（无归属），语义不变。
    const unboundSeed = agentSeed();
    unboundSeed.users = unboundSeed.users.map((u) =>
      u._openid === USER1 ? Object.assign({}, u, { tenant_id: '' }) : u
    );
    mock.reset(unboundSeed);
    mock.setOpenid(USER1);
    // ① 只看不绑：什么都不能变
    const beforeRow = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    // ② 显式 bind 到 B 代理
    const first = await agentCode.main({ action: 'bind', code: 'BBBBBB' });
    const row1 = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    // ③ 再绑一次（幂等）
    const second = await agentCode.main({ action: 'bind', code: 'BBBBBB' });
    const row2 = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    // ④ 过期 / 不存在要被拒，且不再动数据
    const expired = await agentCode.main({ action: 'bind', code: 'CCCCCC' });
    const missing = await agentCode.main({ action: 'bind', code: 'ZZZ999' });
    const row3 = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    return {
      beforeTenant: beforeRow.tenant_id,
      firstChanged: first.data.unchanged,
      tenant1: row1.tenant_id,
      boundCode: row1.tenant_bound_code,
      logs1: (row1.tenant_change_logs || []).length,
      secondUnchanged: second.data.unchanged,
      logs2: (row2.tenant_change_logs || []).length,
      expiredCode: codeOf(expired),
      missingCode: codeOf(missing),
      staysB: row3.tenant_id,
    };
  },
  check: (res) => ({
    pass:
      res.beforeTenant === '' && res.firstChanged === false &&
      res.tenant1 === T_B && res.boundCode === 'BBBBBB' && res.logs1 === 1 &&
      res.secondUnchanged === true && res.logs2 === 1 &&
      res.expiredCode === 'INVALID_PARAM' && res.missingCode === 'INVALID_PARAM' && res.staysB === T_B,
    note: '只看不绑（无归属）=' + res.beforeTenant + ' → bind=' + res.tenant1 + '（' + res.boundCode + '，留痕 ' + res.logs1 +
      '）再绑=' + res.secondUnchanged + '（留痕 ' + res.logs2 + '）过期/不存在=' + res.expiredCode + '/' + res.missingCode +
      ' 最终=' + res.staysB,
  }),
});

must('A-20', '第23轮：换代理链路 —— 申请只挂 pending；目标代理 admin 接受才改 tenant_id；非目标 admin FORBIDDEN；历史单据不动', {
  actor: USER1,
  seed: agentSeed(),
  fn: async () => {
    const historyBefore = JSON.stringify([mock.snapshot('requests'), mock.snapshot('oil_records'), mock.snapshot('ledger_entries')]);
    const req = await agentCode.main({ action: 'requestChange', code: 'BBBBBB' });
    const afterReq = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    // 目标代理（B）的 admin 看得到申请
    mock.setOpenid(B_ADMIN);
    const pending = await agentCode.main({ action: 'pendingChanges' });
    // 非目标代理（A）的 admin 处理 → FORBIDDEN
    mock.setOpenid(ADMIN);
    const foreign = await agentCode.main({ action: 'acceptChange', userId: 'doc_' + USER1 });
    // 目标代理 admin 接受
    mock.setOpenid(B_ADMIN);
    const accepted = await agentCode.main({ action: 'acceptChange', userId: 'doc_' + USER1 });
    const after = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    const historyAfter = JSON.stringify([mock.snapshot('requests'), mock.snapshot('oil_records'), mock.snapshot('ledger_entries')]);
    return {
      requested: req.data.requested,
      toName: req.data.toTenantName,
      stillOld: afterReq.tenant_id,
      pendingCount: (pending.data.list || []).length,
      pendingNick: (pending.data.list[0] || {}).nick,
      pendingFrom: (pending.data.list[0] || {}).from,
      foreign: codeOf(foreign),
      accepted: accepted.data.accepted,
      newTenant: after.tenant_id,
      reqStatus: (after.tenant_change_request || {}).status,
      historySame: historyBefore === historyAfter,
    };
  },
  check: (res) => ({
    pass:
      res.requested === true && res.toName === '银城' && res.stillOld === T_A &&
      res.pendingCount === 1 && res.pendingNick === '老李' && res.pendingFrom === '莆田' &&
      res.foreign === 'FORBIDDEN' && res.accepted === true && res.newTenant === T_B &&
      res.reqStatus === 'accepted' && res.historySame === true,
    note: '申请：' + res.requested + '→' + res.toName + '（此时仍=' + res.stillOld + '）待处理=' + res.pendingCount +
      '（' + res.pendingNick + ' · 来自 ' + res.pendingFrom + '）非目标 admin=' + res.foreign +
      ' 接受后=' + res.newTenant + '（' + res.reqStatus + '）历史未变=' + res.historySame,
  }),
});

// ---------- 第 24 轮：C 分诊修复（bind 守卫 / seed 边界 / 四条写路径 / 注销与待确认）----------
const PLATFORM = 'openid_platform';
const UNBOUND = 'openid_new_unbound';

/** 平台超管 + 一个还没有归属的用户（首绑 / 停用后 bind 用） */
function agentAdminSeed() {
  const seed = agentSeed();
  seed.users.push(
    Object.assign(tUser(PLATFORM, T_A, 'admin'), { nick_name: '平台', platform_admin: true }),
    Object.assign(tUser(UNBOUND, '', 'user'), { nick_name: '新客' })
  );
  return seed;
}

function deleteSeed() {
  return {
    users: [
      Object.assign(tUser(ADMIN, T_A, 'admin'), { nick_name: '磊城老板' }),
      Object.assign(tUser('openid_admin2', T_A, 'admin'), { nick_name: '二老板' }),
      Object.assign(tUser(USER1, T_A, 'user'), { nick_name: '老李' }),
      Object.assign(tUser(USER2, T_A, 'user'), { nick_name: '老张' }),
      Object.assign(tUser('openid_padmin', T_A, 'admin'), { nick_name: '平台甲', platform_admin: true }),
    ],
    requests: [], oil_records: [], ledger_entries: [], service_items: [], stores: [],
  };
}

function pendingSeed() {
  const oil_records = [];
  for (let i = 0; i < 60; i += 1) {
    oil_records.push({
      _id: 'pr-' + i, user_openid: USER1, amount: i + 1, paid_amount: 0, debt_amount: 0,
      confirmed: false, recorded_at: new Date(2026, 8, 1, 0, 0, i), tenant_id: T_A,
    });
  }
  oil_records.push({
    _id: 'pr-b', user_openid: USER1, amount: 9, paid_amount: 0, debt_amount: 0,
    confirmed: false, recorded_at: new Date(2026, 8, 2), tenant_id: T_B,
  });
  return {
    users: [tUser('openid_finance_a', T_A, 'finance'), tUser(ADMIN, T_A, 'admin'), tUser(USER1, T_A, 'user')],
    oil_records: oil_records, requests: [], ledger_entries: [], service_items: [], stores: [],
  };
}

function confirmSeed() {
  return {
    users: [tUser(ADMIN, T_A, 'admin'), tUser(USER1, T_A, 'user'), tUser(B_USER, T_B, 'user')],
    requests: [
      { _id: 'req-1', _openid: USER1, user_openid: USER1, contact_name: 'A店', amount: 10, status: 'done', confirmed: false, status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_A },
      { _id: 'req-9', _openid: B_USER, user_openid: B_USER, contact_name: 'B店', amount: 9, status: 'done', confirmed: false, status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_B },
    ],
    oil_records: [
      { _id: 'r1', user_openid: USER1, request_id: 'req-1', amount: 10, paid_amount: 100, debt_amount: 0, confirmed: false, recorded_at: new Date(2026, 8, 1, 0, 0, 1), tenant_id: T_A },
      { _id: 'r2', user_openid: USER1, request_id: 'req-1', amount: 10, paid_amount: 100, debt_amount: 0, confirmed: false, recorded_at: new Date(2026, 8, 1, 0, 0, 2), tenant_id: T_A },
      { _id: 'r3', user_openid: USER1, request_id: 'req-2', amount: 5, paid_amount: 50, debt_amount: 0, confirmed: true, recorded_at: new Date(2026, 8, 1, 0, 0, 3), tenant_id: T_A },
      { _id: 'rb', user_openid: B_USER, request_id: 'req-9', amount: 9, paid_amount: 90, debt_amount: 0, confirmed: false, recorded_at: new Date(2026, 8, 1, 0, 0, 4), tenant_id: T_B },
    ],
    ledger_entries: [], service_items: [], stores: [],
  };
}

/** 第 24 轮 §53.5 热修：同一申报单的重复记账 / 软删后补记 */
function dupSeed() {
  return {
    users: [tUser(ADMIN, T_A, 'admin'), tUser(USER1, T_A, 'user')],
    requests: [
      { _id: 'req-dup', _openid: USER1, user_openid: USER1, contact_name: '重复测试', amount: 10, status: 'done', confirmed: true, status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_A },
      { _id: 'req-ok', _openid: USER1, user_openid: USER1, contact_name: '正常测试', amount: 5, status: 'accepted', confirmed: false, status_logs: [], created_at: 2, updated_at: 2, tenant_id: T_A },
    ],
    oil_records: [
      { _id: 'o-dup-1', user_openid: USER1, request_id: 'req-dup', amount: 10, paid_amount: 100, debt_amount: 0, confirmed: true, recorded_at: new Date(2026, 8, 1, 0, 0, 1), tenant_id: T_A },
    ],
    ledger_entries: [], service_items: [], stores: [],
  };
}

must('A-21', '第24轮 B24-1.1：bind 换代理守卫 —— 已归属直绑别家=FORBIDDEN 且数据零变化；首绑 / 同码幂等保持原逻辑', {
  actor: USER1,
  seed: agentSeed(),
  fn: async () => {
    // ① 已有归属（T_A）→ 直接 bind T_B 的码：必须拒绝，且用户文档逐字节不变
    const before = JSON.stringify(mock.snapshot('users').find((u) => u._openid === USER1) || {});
    const blocked = await agentCode.main({ action: 'bind', code: 'BBBBBB' });
    const afterRow = mock.snapshot('users').find((u) => u._openid === USER1) || {};
    const unchanged = before === JSON.stringify(afterRow);

    // ② 首绑（tenant 为空）→ OK 并写库 + 留痕
    const seed = agentAdminSeed();
    mock.reset(seed);
    mock.setOpenid(UNBOUND);
    const first = await agentCode.main({ action: 'bind', code: 'BBBBBB' });
    const firstRow = mock.snapshot('users').find((u) => u._openid === UNBOUND) || {};

    // ③ 同码重绑 → unchanged:true，且不追加留痕
    const again = await agentCode.main({ action: 'bind', code: 'BBBBBB' });
    const againRow = mock.snapshot('users').find((u) => u._openid === UNBOUND) || {};
    return {
      blocked: [blocked.ok, blocked.code, blocked.message].join('|'),
      blockedTenant: afterRow.tenant_id,
      unchanged: unchanged,
      first: [first.ok, first.data.tenantId, firstRow.tenant_id].join('|'),
      logs1: (firstRow.tenant_change_logs || []).length,
      again: again.data && again.data.unchanged,
      logs2: (againRow.tenant_change_logs || []).length,
    };
  },
  check: (res) => ({
    pass:
      res.blocked === 'false|FORBIDDEN|换代理请先发起申请，由目标代理管理员接受' &&
      res.blockedTenant === T_A && res.unchanged === true &&
      res.first === 'true|' + T_B + '|' + T_B && res.logs1 === 1 &&
      res.again === true && res.logs2 === 1,
    note: '直绑别家=' + res.blocked + '（tenant 仍=' + res.blockedTenant + ' 零变化=' + res.unchanged + '）' +
      ' 首绑=' + res.first + '（留痕 ' + res.logs1 + '）同码重绑 unchanged=' + res.again + '（留痕 ' + res.logs2 + '）',
  }),
});

must('A-22', '第24轮 B24-1.2：seed 例外只允许磊城 admin 补种 ZZZZZZ（其它 code=INVALID_PARAM；非例外身份=FORBIDDEN）', {
  actor: ADMIN,
  seed: agentAdminSeed(),
  fn: async () => {
    // ① 磊城 admin：ZZZZZZ 可种、二次幂等
    const first = await agentCode.main({ action: 'seed', code: 'ZZZZZZ' });
    const second = await agentCode.main({ action: 'seed', code: 'ZZZZZZ' });
    const rows = mock.snapshot('agent_codes').filter((c) => c.code === 'ZZZZZZ');
    // ② 磊城 admin 种别的 code → INVALID_PARAM，且不落库
    const other = await agentCode.main({ action: 'seed', code: '123456' });
    const otherRows = mock.snapshot('agent_codes').filter((c) => c.code === '123456');
    // ③ 非例外身份（普通用户 / 别家 admin）→ FORBIDDEN
    mock.setOpenid(USER1);
    const asUser = await agentCode.main({ action: 'seed', code: 'ZZZZZZ' });
    mock.setOpenid(B_ADMIN);
    const asOtherAdmin = await agentCode.main({ action: 'seed', code: 'ZZZZZZ' });
    return {
      first: [first.ok, first.data.created, first.data.code].join('|'),
      second: [second.ok, second.data.created].join('|'),
      rows: rows.length + '|' + (rows[0] || {}).tenant_id + '|' + ((rows[0] || {}).expires_at === null ? 'null' : 'set'),
      other: other.ok === false ? other.code : 'OK',
      otherRows: otherRows.length,
      asUser: asUser.ok === false ? asUser.code : 'OK',
      asOtherAdmin: asOtherAdmin.ok === false ? asOtherAdmin.code : 'OK',
    };
  },
  check: (res) => ({
    pass:
      res.first === 'true|true|ZZZZZZ' && res.second === 'true|false' &&
      res.rows === '1|' + T_A + '|null' && res.other === 'INVALID_PARAM' && res.otherRows === 0 &&
      res.asUser === 'FORBIDDEN' && res.asOtherAdmin === 'FORBIDDEN',
    note: '首种=' + res.first + ' 二次=' + res.second + ' 行=' + res.rows +
      ' 乱码=' + res.other + '（落库 ' + res.otherRows + '）普通用户=' + res.asUser + ' 别家 admin=' + res.asOtherAdmin,
  }),
});

must('A-23', '第24轮 B24-1.3：issue/renew/disable 写路径 —— 6位数字/30天/旧码停用/历史不复用、续期、停用后 resolve+bind 双拒、非超管全拒', {
  actor: PLATFORM,
  seed: agentAdminSeed(),
  fn: async () => {
    const history = mock.snapshot('agent_codes').map((c) => c.code);
    // ① issue：默认 30 天、6 位数字、旧码停用、新码不在历史里
    const issued = await agentCode.main({ action: 'issue', tenant: T_B });
    const code = issued.data.code;
    const issuedRow = mock.snapshot('agent_codes').find((c) => c.code === code) || {};
    const oldRow = mock.snapshot('agent_codes').find((c) => c.code === 'BBBBBB') || {};
    const issueDays = (new Date(issuedRow.expires_at).getTime() - Date.now()) / 86400000;
    // ② renew：同一码续到 10 天
    const renewed = await agentCode.main({ action: 'renew', tenant: T_B, days: 10 });
    const renewedRow = mock.snapshot('agent_codes').find((c) => c.code === code) || {};
    const renewDays = (new Date(renewedRow.expires_at).getTime() - Date.now()) / 86400000;
    const beforeDisable = await agentCode.main({ action: 'resolve', code: code });
    // ③ disable：resolve 拒、bind 拒
    const disabled = await agentCode.main({ action: 'disable', tenant: T_B });
    const afterDisable = await agentCode.main({ action: 'resolve', code: code });
    mock.setOpenid(UNBOUND);
    const bindAfter = await agentCode.main({ action: 'bind', code: code });
    // ④ 非平台超管：issue / renew / disable 全拒
    mock.setOpenid(ADMIN);
    const r1 = await agentCode.main({ action: 'issue' });
    const r2 = await agentCode.main({ action: 'renew' });
    const r3 = await agentCode.main({ action: 'disable' });
    return {
      code: code, isDigits: /^\d{6}$/.test(String(code)), issueDays: Math.round(issueDays * 10) / 10,
      oldDisabled: oldRow.active === false, notReused: history.indexOf(code) === -1,
      renewedCode: renewed.data.code === code, renewDays: Math.round(renewDays * 10) / 10,
      beforeValid: beforeDisable.data.valid, disabled: disabled.data.disabled,
      afterValid: afterDisable.data.valid, bindAfter: bindAfter.ok === false ? bindAfter.code : 'OK',
      rejects: [r1.code, r2.code, r3.code].join(','),
    };
  },
  check: (res) => ({
    pass:
      res.isDigits === true && res.issueDays >= 29.9 && res.issueDays <= 30.1 &&
      res.oldDisabled === true && res.notReused === true &&
      res.renewedCode === true && res.renewDays >= 9.9 && res.renewDays <= 10.1 &&
      res.beforeValid === true && res.disabled === true && res.afterValid === false && res.bindAfter === 'INVALID_PARAM' &&
      res.rejects === 'FORBIDDEN,FORBIDDEN,FORBIDDEN',
    note: 'issue=' + res.code + '（数字=' + res.isDigits + ' ' + res.issueDays + ' 天 旧码停=' + res.oldDisabled +
      ' 不复用=' + res.notReused + '）renew=' + res.renewDays + ' 天（同码=' + res.renewedCode + '）' +
      ' disable：resolve ' + res.beforeValid + '→' + res.afterValid + ' bind=' + res.bindAfter +
      ' 非超管=' + res.rejects,
  }),
});

must('A-24', '第24轮 B24-2.2：pendingRecords 放开 finance 只读 + 全量（60 条不再截 50）+ 最新在前 + 不串租户；finance 仍不能 confirm', {
  actor: 'openid_finance_a',
  seed: pendingSeed(),
  fn: async () => {
    const res = await userList.main({ action: 'pendingRecords' });
    const list = (res.data && res.data.list) || [];
    const denied = await userList.main({ action: 'confirmRecord', recordId: 'pr-0' });
    const summary = await userList.main({ action: 'summary' });
    return {
      ok: res.ok, count: list.length, first: (list[0] || {})._id, last: (list[list.length - 1] || {})._id,
      hasCrossTenant: list.some((r) => r._id === 'pr-b'),
      denied: denied.ok === false ? denied.code : 'OK',
      summary: summary.ok === true,
    };
  },
  check: (res) => ({
    pass:
      res.ok === true && res.count === 60 && res.first === 'pr-59' && res.last === 'pr-0' &&
      res.hasCrossTenant === false && res.denied === 'FORBIDDEN' && res.summary === true,
    note: '条数=' + res.count + ' 最新=' + res.first + ' 最早=' + res.last + ' 串租户=' + res.hasCrossTenant +
      ' finance confirm=' + res.denied + ' summary 可读=' + res.summary,
  }),
});

must('A-25', '第24轮 B24-2.2：confirmRecord 支持 requestId —— recordId 优先、按 request_id 找未确认、find不到/跨租户=NOT_FOUND、单镜像确认', {
  actor: ADMIN,
  seed: confirmSeed(),
  fn: async () => {
    // ① recordId 优先：坏 requestId 不影响按 recordId 确认（r3 已确认，幂等）
    const byId = await userList.main({ action: 'confirmRecord', recordId: 'r3', requestId: 'req-9' });
    const rbAfterId = mock.snapshot('oil_records').find((r) => r._id === 'rb') || {};
    // ② 只有 requestId：req-1 里最新未确认 = r2
    const byReq = await userList.main({ action: 'confirmRecord', requestId: 'req-1' });
    const r1 = mock.snapshot('oil_records').find((r) => r._id === 'r1') || {};
    const r2 = mock.snapshot('oil_records').find((r) => r._id === 'r2') || {};
    // ③ 再确认一次 → r1；第三次 → NOT_FOUND
    const byReq2 = await userList.main({ action: 'confirmRecord', requestId: 'req-1' });
    const r1b = mock.snapshot('oil_records').find((r) => r._id === 'r1') || {};
    const byReq3 = await userList.main({ action: 'confirmRecord', requestId: 'req-1' });
    // ④ 跨租户 requestId → NOT_FOUND，rb 一个字不动
    const cross = await userList.main({ action: 'confirmRecord', requestId: 'req-9' });
    const rb = mock.snapshot('oil_records').find((r) => r._id === 'rb') || {};
    const req1 = mock.snapshot('requests').find((r) => r._id === 'req-1') || {};
    return {
      byId: byId.ok === true, rbAfterId: rbAfterId.confirmed,
      byReq: byReq.ok === true, r2Confirmed: r2.confirmed, r1Before: r1.confirmed,
      byReq2: byReq2.ok === true, r1After: r1b.confirmed,
      byReq3: byReq3.ok === false ? byReq3.code : 'OK',
      cross: cross.ok === false ? cross.code : 'OK', rbConfirmed: rb.confirmed,
      reqConfirmed: req1.confirmed,
    };
  },
  check: (res) => ({
    pass:
      res.byId === true && res.rbAfterId === false &&
      res.byReq === true && res.r2Confirmed === true && res.r1Before === false &&
      res.byReq2 === true && res.r1After === true &&
      res.byReq3 === 'NOT_FOUND' && res.cross === 'NOT_FOUND' && res.rbConfirmed === false &&
      res.reqConfirmed === true,
    note: 'recordId 优先=' + res.byId + '（跨租户 rb 未动=' + (res.rbAfterId === false) + '）' +
      ' requestId 第一次→r2（' + res.r2Confirmed + '）第二次→r1（' + res.r1After + '）第三次=' + res.byReq3 +
      ' 跨租户=' + res.cross + ' 单镜像=' + res.reqConfirmed,
  }),
});

must('A-26', '第24轮 B24-2.4＋AE-B02：注销四道守卫、软删除与隐藏不变；deleted legacy 不被旧 register 恢复或新建', {
  actor: USER1,
  seed: deleteSeed(),
  fn: async () => {
    // ① 非 admin 拒
    const asUser = await userList.main({ action: 'deleteUser', userId: 'doc_' + USER2 });
    // ② 自己拒（本租户有 2 个启用 admin，最后管理员守卫不触发）
    mock.setOpenid(ADMIN);
    const asSelf = await userList.main({ action: 'deleteUser', userId: 'doc_' + ADMIN });
    // ③ 平台超管拒
    const asPlatform = await userList.main({ action: 'deleteUser', userId: 'doc_openid_padmin' });
    // ④ 最后管理员拒（该租户只剩一个 admin）
    mock.reset({ users: [tUser(ADMIN, T_A, 'admin')], requests: [], oil_records: [], ledger_entries: [], service_items: [], stores: [] });
    mock.setOpenid(ADMIN);
    const lastAdmin = await userList.main({ action: 'deleteUser', userId: 'doc_' + ADMIN });
    // ⑤ 正常注销 USER2：软删除 + 快照留痕
    mock.reset(deleteSeed());
    mock.setOpenid(ADMIN);
    const del = await userList.main({ action: 'deleteUser', userId: 'doc_' + USER2 });
    const row = mock.snapshot('users').find((u) => u._openid === USER2) || {};
    const list = await userList.main({ action: 'list' });
    const ids = ((list.data && list.data.list) || []).map((u) => u._id);
    const summary = await userList.main({ action: 'summary' });
    // ⑥ 同微信号重新注册：login 先按未注册回；旧 register 只升级，不恢复/不新建
    mock.setOpenid(USER2);
    const loginRes = await login.main({ action: 'login' });
    const beforeRegister = JSON.stringify([
      mock.snapshot('users'),
      mock.snapshot('accounts'),
      mock.snapshot('account_credentials'),
      mock.snapshot('account_sessions'),
    ]);
    const reg = await login.main({ action: 'register', profile: { nick_name: '老张回归' } });
    const restored = mock.snapshot('users').find((u) => u._openid === USER2) || {};
    const afterRegister = JSON.stringify([
      mock.snapshot('users'),
      mock.snapshot('accounts'),
      mock.snapshot('account_credentials'),
      mock.snapshot('account_sessions'),
    ]);
    return {
      asUser: asUser.ok === false ? asUser.code : 'OK',
      asSelf: asSelf.ok === false ? asSelf.code + '|' + asSelf.message : 'OK',
      asPlatform: asPlatform.ok === false ? asPlatform.code : 'OK',
      lastAdmin: lastAdmin.ok === false ? lastAdmin.code + '|' + lastAdmin.message : 'OK',
      del: del.ok === true && del.data.deleted === true,
      soft: [row.deleted, row.is_active, !!row.deleted_at, row.deleted_by_name].join('|'),
      listHidden: ids.indexOf('doc_' + USER2) === -1,
      summaryTotal: summary.data && summary.data.totalUsers,
      loginRegistered: loginRes.data && loginRes.data.isRegistered,
      registerCode: reg.ok === false ? reg.code : 'OK',
      registerZeroWrite: beforeRegister === afterRegister,
      deletedRows: mock.snapshot('users').filter((u) => u._openid === USER2).length,
      restored: [restored.deleted, restored.is_active, restored.role, restored.tenant_id, restored.store_id, restored.nick_name].join('|'),
    };
  },
  check: (res) => ({
    pass:
      res.asUser === 'FORBIDDEN' &&
      res.asSelf === 'FORBIDDEN|不能注销自己' &&
      res.asPlatform === 'FORBIDDEN' &&
      res.lastAdmin === 'INVALID_PARAM|至少保留一个管理员' &&
      res.del === true && res.soft === 'true|false|true|磊城老板' &&
      res.listHidden === true && res.summaryTotal === 4 &&
      res.loginRegistered === false && res.registerCode === 'UPGRADE_REQUIRED' &&
      res.registerZeroWrite === true && res.deletedRows === 1 &&
      res.restored === 'true|false|user|' + T_A + '||老张',
    note: '非admin=' + res.asUser + ' 自己=' + res.asSelf + ' 平台=' + res.asPlatform + ' 最后admin=' + res.lastAdmin +
      ' 注销=' + res.del + ' 字段=' + res.soft + ' 列表隐藏=' + res.listHidden + '（统计=' + res.summaryTotal + '）' +
      ' login 未注册=' + (res.loginRegistered === false) + ' 旧register=' + res.registerCode +
      ' 零写=' + res.registerZeroWrite + ' deleted行=' + res.deletedRows + ' → ' + res.restored,
  }),
});

must('A-27', '第24轮 §53.5 热修：同一申报单只允许一笔未删记录 —— 重复记账被拒不双计；软删后可补记；别的单不受影响', {
  actor: ADMIN,
  seed: dupSeed(),
  fn: async () => {
    // ① 同一 requestId 重复记 → 拒绝，记录数与金额不动
    const dup = await oilRecord.main({ action: 'add', requestId: 'req-dup', amount: 10, paidAmount: 100, payMethod: 'cash', debtAmount: 0, remark: '重复' });
    const afterDup = mock.snapshot('oil_records').filter((r) => r.request_id === 'req-dup');
    // ② 把已有记录软删 → 允许补记（删除即作废）
    const soft = dupSeed();
    soft.oil_records[0].deleted = true;
    mock.reset(soft);
    mock.setOpenid(ADMIN);
    const reAdd = await oilRecord.main({ action: 'add', requestId: 'req-dup', amount: 10, paidAmount: 100, payMethod: 'cash', debtAmount: 0, remark: '补记' });
    const afterRe = mock.snapshot('oil_records').filter((r) => r.request_id === 'req-dup');
    // ③ 另一张单正常记账（不误伤）
    const okAdd = await oilRecord.main({ action: 'add', requestId: 'req-ok', amount: 5, paidAmount: 50, payMethod: 'cash', debtAmount: 0 });
    return {
      dupCode: dup.ok === false ? dup.code : 'OK',
      dupCount: afterDup.length,
      reAdd: reAdd.ok === true,
      reCount: afterRe.length,
      reNewNotDeleted: afterRe.filter((r) => r.deleted !== true).length,
      okAdd: okAdd.ok === true,
    };
  },
  check: (res) => ({
    pass:
      res.dupCode === 'INVALID_PARAM' && res.dupCount === 1 &&
      res.reAdd === true && res.reCount === 2 && res.reNewNotDeleted === 1 &&
      res.okAdd === true,
    note: '重复=' + res.dupCode + '（同单未删记录=' + res.dupCount + '）软删后补记=' + res.reAdd +
      '（共 ' + res.reCount + ' 条 / 未删 ' + res.reNewNotDeleted + '）新单=' + res.okAdd,
  }),
});

/** 第 24 轮 hotfix：软删一致性 —— 客户端 / 订单页 */
function softDelClientSeed() {
  return {
    users: [tUser(ADMIN, T_A, 'admin'), tUser(USER1, T_A, 'user'), tUser(USER2, T_A, 'user')],
    requests: [
      { _id: 'req-open', _openid: USER1, user_openid: USER1, contact_name: '软删测试店', amount: 10, status: 'pending', confirmed: false, status_logs: [], created_at: 1, updated_at: 1, tenant_id: T_A },
      { _id: 'req-open2', _openid: USER2, user_openid: USER2, contact_name: '仅软删红档店', amount: 7, status: 'pending', confirmed: false, status_logs: [], created_at: 2, updated_at: 2, tenant_id: T_A },
    ],
    oil_records: [
      { _id: 'ol-live', user_openid: USER1, request_id: 'req-live', amount: 10, paid_amount: 0, debt_amount: 100, confirmed: true, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'ol-del', user_openid: USER1, request_id: 'req-del', amount: 20, paid_amount: 200, debt_amount: 300, confirmed: true, deleted: true, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'admin-del', user_openid: ADMIN, request_id: '', amount: 5, paid_amount: 0, debt_amount: 50, confirmed: true, deleted: true, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'o2-del', user_openid: USER2, request_id: 'req-del2', amount: 7, paid_amount: 0, debt_amount: 300, confirmed: true, deleted: true, recorded_at: new Date(), tenant_id: T_A },
    ],
    ledger_entries: [], service_items: [], stores: [],
  };
}

must('A-28', '第24轮 hotfix：软删一致性（客户端 / 订单页）—— 客户列表与欠款、订单页实时欠款与红档都不含 deleted 记录', {
  actor: USER1,
  seed: softDelClientSeed(),
  fn: async () => {
    const oil = await oilRecord.main({ action: 'list' });
    const listIds = (oil.data && oil.data.list || []).map((r) => r._id);
    const oilDebt = oil.data && oil.data.totalDebt;
    mock.setOpenid(ADMIN);
    const orders = await oilRequest.main({ action: 'list', scope: 'all' });
    const req = (orders.data && orders.data.list || []).filter((r) => r._id === 'req-open')[0] || {};
    const req2 = (orders.data && orders.data.list || []).filter((r) => r._id === 'req-open2')[0] || {};
    const mine = await oilRequest.main({ action: 'list' });
    return {
      listCount: listIds.length,
      hasDeleted: listIds.indexOf('ol-del') !== -1,
      oilDebt: oilDebt,
      reqAlert: req.alert,
      reqAlert2: req2.alert,
      selfTotalDebt: mine.data && mine.data.totalDebt,
    };
  },
  check: (res) => ({
    pass: res.listCount === 1 && res.hasDeleted === false && res.oilDebt === 100 &&
      res.reqAlert === true && res.reqAlert2 === false && res.selfTotalDebt === 0,
    note: '客户列表=' + res.listCount + '（含已删=' + res.hasDeleted + '）欠款=' + res.oilDebt +
      ' 红档(live欠款)=' + res.reqAlert + ' 红档(仅软删)=' + res.reqAlert2 + ' 订单页自欠=' + res.selfTotalDebt,
  }),
});

/** 第 24 轮 hotfix：软删一致性 —— 管理端 */
function softDelAdminSeed() {
  return {
    users: [tUser(ADMIN, T_A, 'admin'), tUser(USER1, T_A, 'user')],
    requests: [],
    oil_records: [
      { _id: 'ul-live', user_openid: USER1, request_id: 'req-ul', amount: 10, paid_amount: 0, debt_amount: 100, confirmed: true, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'ul-del', user_openid: USER1, request_id: 'req-ud', amount: 20, paid_amount: 200, debt_amount: 300, confirmed: true, deleted: true, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'up-live', user_openid: USER1, request_id: 'req-up', amount: 3, paid_amount: 0, debt_amount: 0, confirmed: false, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'up-del', user_openid: USER1, request_id: 'req-upd', amount: 4, paid_amount: 0, debt_amount: 0, confirmed: false, deleted: true, recorded_at: new Date(), tenant_id: T_A },
    ],
    ledger_entries: [], service_items: [], stores: [],
  };
}

must('A-29', '第24轮 hotfix：软删一致性（管理端）—— 汇总欠款/本期收款/记录数、待确认列表、确认动作都不含已删记录', {
  actor: ADMIN,
  seed: softDelAdminSeed(),
  fn: async () => {
    const summary = await userList.main({ action: 'summary' });
    const pending = await userList.main({ action: 'pendingRecords' });
    const del = await userList.main({ action: 'confirmRecord', recordId: 'ul-del' });
    const live = await userList.main({ action: 'confirmRecord', recordId: 'up-live' });
    const list = await userList.main({ action: 'list' });
    const row = (list.data && list.data.list || []).filter((u) => u._id === 'doc_' + USER1)[0] || {};
    return {
      totalDebt: summary.data && summary.data.totalDebt,
      periodPaid: summary.data && summary.data.periodPaid,
      totalRecords: summary.data && summary.data.totalOilRecords,
      pendingIds: (pending.data && pending.data.list || []).map((r) => r._id).join(','),
      delCode: del.ok === false ? del.code : 'OK',
      liveOk: live.ok === true,
      rowDebt: row.total_debt,
    };
  },
  check: (res) => ({
    pass: res.totalDebt === 100 && res.periodPaid === 0 && res.totalRecords === 2 &&
      res.pendingIds === 'up-live' && res.delCode === 'NOT_FOUND' && res.liveOk === true && res.rowDebt === 100,
    note: '欠款=' + res.totalDebt + ' 本期收款=' + res.periodPaid + ' 记录数=' + res.totalRecords +
      ' 待确认=[' + res.pendingIds + '] 确认已删=' + res.delCode + ' 确认未删=' + res.liveOk + ' 列表欠款=' + res.rowDebt,
  }),
});

// ---------- 第 25 轮：用户详情（B25-11）----------
function detailSeed() {
  const records = [];
  for (let i = 0; i < 12; i += 1) {
    records.push({
      _id: 'd-' + i, user_openid: USER1, amount: 10, paid_amount: 100, debt_amount: 5,
      confirmed: i !== 0, recorded_at: new Date(2026, 8, 1, 0, 0, i), tenant_id: T_A,
      category_text: '加油',
    });
  }
  return {
    users: [
      tUser(ADMIN, T_A, 'admin'),
      Object.assign(tUser(USER1, T_A, 'user'), { nick_name: '老李', phone: '13800138000', debt_settled_total: 10 }),
      tUser('openid_finance_a', T_A, 'finance'),
      tUser(B_USER, T_B, 'user'),
      Object.assign(tUser('openid_deleted', T_A, 'user'), { deleted: true, is_active: false }),
    ],
    oil_records: records, requests: [], ledger_entries: [], service_items: [], stores: [],
  };
}

must('A-30', '第25轮 B25-11：userList.detail —— admin 同租户才可看；脱敏无 openid、实时欠款、最近 10 条倒序；finance/跨租户/已删/缺参均拒', {
  actor: ADMIN,
  seed: detailSeed(),
  fn: async () => {
    const res = await userList.main({ action: 'detail', userId: 'doc_' + USER1 });
    const data = res.data || {};
    const user = data.user || {};
    const recent = data.recent || [];
    const noOpenid = JSON.stringify(data).indexOf('openid') === -1;
    mock.setOpenid('openid_finance_a');
    const asFinance = await userList.main({ action: 'detail', userId: 'doc_' + USER1 });
    mock.setOpenid(ADMIN);
    const cross = await userList.main({ action: 'detail', userId: 'doc_' + B_USER });
    const deleted = await userList.main({ action: 'detail', userId: 'doc_openid_deleted' });
    const missing = await userList.main({ action: 'detail' });
    return {
      ok: res.ok,
      user: [user.nick_name, user.phone_masked, user.role, user.is_active, user.total_debt, user.debt_settled_total].join('|'),
      recentCount: recent.length,
      first: (recent[0] || {}).id,
      last: (recent[recent.length - 1] || {}).id,
      firstFields: [recent[0] && recent[0].amount, recent[0] && recent[0].confirmed, recent[0] && recent[0].category_text].join('|'),
      noOpenid: noOpenid,
      finance: codeOf(asFinance), cross: codeOf(cross), deleted: codeOf(deleted), missing: codeOf(missing),
    };
  },
  check: (res) => ({
    pass:
      res.ok === true && res.user === '老李|138****8000|user|true|45|10' &&
      res.recentCount === 10 && res.first === 'd-11' && res.last === 'd-2' && res.firstFields === '10|true|加油' &&
      res.noOpenid === true &&
      res.finance === 'FORBIDDEN' && res.cross === 'NOT_FOUND' && res.deleted === 'NOT_FOUND' && res.missing === 'INVALID_PARAM',
    note: '资料=' + res.user + ' 最近=' + res.recentCount + '（' + res.first + '→' + res.last +
      ' 首条金额/确认/用途=' + res.firstFields + '）无 openid=' + res.noOpenid +
      ' finance/cross/deleted/missing=' + [res.finance, res.cross, res.deleted, res.missing].join('/'),
  }),
});

/** 第 25 轮 hotfix：账面混排视图（all）对待确认纯欠款单的取舍 */
function mixedSeed() {
  return {
    users: [tUser(ADMIN, T_A, 'admin'), tUser(USER1, T_A, 'user')],
    requests: [],
    oil_records: [
      { _id: 'pend-owe', user_openid: USER1, request_id: 'req-po', amount: 10, paid_amount: 0, debt_amount: 100, confirmed: false, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'conf-owe', user_openid: USER1, request_id: 'req-co', amount: 10, paid_amount: 0, debt_amount: 50, confirmed: true, recorded_at: new Date(), tenant_id: T_A },
      { _id: 'conf-paid', user_openid: USER1, request_id: 'req-cp', amount: 10, paid_amount: 30, debt_amount: 0, confirmed: true, recorded_at: new Date(), tenant_id: T_A },
    ],
    ledger_entries: [], service_items: [], stores: [],
  };
}

must('A-31', '第25轮 hotfix：账面混排保留待确认的纯欠款单、排除已确认的纯欠款单；pending 视图只含待确认', {
  actor: ADMIN,
  seed: mixedSeed(),
  fn: async () => {
    const shifted = new Date(Date.now() + 8 * 3600 * 1000);
    const month = shifted.getUTCFullYear() + '-' + String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const all = await ledgerList.main({ action: 'list', month: month, confirmState: 'all' });
    const pending = await ledgerList.main({ action: 'list', month: month, confirmState: 'pending' });
    const ids = (r) => ((r.data && r.data.list) || []).map((e) => e.id).sort().join(',');
    return { month: month, allIds: ids(all), pendingIds: ids(pending) };
  },
  check: (res) => ({
    pass: res.allIds === 'conf-paid,pend-owe' && res.pendingIds === 'pend-owe',
    note: 'month=' + res.month + ' all=[' + res.allIds + '] pending=[' + res.pendingIds + ']',
  }),
});

// ---------- runner ----------
async function main() {
  let pass = 0;
  let fail = 0;
  let defect = 0;

  console.log('case   kind    result  detail');
  console.log('-----  ------  ------  ------------------------------------------');

  for (const c of cases) {
    await resetWithMigrate(c.seed || {});
    mock.setOpenid(c.actor || '');
    let actual;
    try {
      actual = await c.fn();
    } catch (err) {
      actual = { __threw: String((err && err.message) || err) };
    }
    let verdict;
    try {
      verdict = c.check(actual, mock.snapshot);
    } catch (err) {
      verdict = { pass: false, note: 'checker threw: ' + ((err && err.message) || err) };
    }

    let label;
    if (verdict.pass) {
      label = 'PASS';
      pass += 1;
    } else if (c.kind === 'must') {
      label = 'FAIL';
      fail += 1;
    } else {
      label = 'DEFECT';
      defect += 1;
    }
    console.log([c.id.padEnd(5), c.kind.padEnd(6), label.padEnd(6), c.desc + ' -> ' + verdict.note].join('  '));
  }

  console.log('');
  console.log('========================================');
  console.log('PASS=' + pass + '  FAIL=' + fail + '  DEFECT=' + defect + '  (total ' + cases.length + ')');
  console.log('DEFECT = known open issues awaiting a decision, see docs/80-verification.md 5.8');
  console.log('NOT covered here: real database rules, real network, UI behaviour, cloud deploy.');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
