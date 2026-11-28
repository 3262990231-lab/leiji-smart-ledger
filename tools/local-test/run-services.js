/**
 * Service-catalogue cases: the read-only "service items" list (B1, serviceList).
 *
 * WHY ANOTHER SUITE: serviceList is a brand-new cloud function. Without cases it
 * would repeat this project's oldest mistake -- shipping logic nobody ever ran.
 * The pages and the cloud functions each already had a suite; this one covers the
 * newest read path.
 *
 * NOTE ON DUPLICATION: the require-hook below is the same ~15 lines as in
 * run-cases.js / run-features.js. Kept as a copy on purpose this round; a shared
 * tools/local-test/harness.js is worth extracting once a fourth suite appears.
 *
 * USAGE: node tools/local-test/run-services.js
 *
 * LIMIT: mock environment. Proves JS logic, NOT real database rules, indexes,
 * network behaviour, DevTools compilation or the real device.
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
const serviceList = require(path.join(ROOT, 'cloudfunctions', 'serviceList', 'index.js'));

const USER1 = 'openid_user1';

function item(id, name, extra) {
  return Object.assign(
    {
      _id: id,
      name: name,
      category: '',
      spec: '',
      unit: '',
      remark: '',
      sort_order: 0,
      is_active: true,
    },
    extra || {}
  );
}

const SEED = {
  users: [{ _id: 'doc_u1', _openid: USER1, nick_name: 'u1', role: 'user', is_active: true }],
  service_items: [
    item('s3', '柴油', { sort_order: 30 }),
    item('s1', '废油回收', { sort_order: 10, category: '回收', spec: '200L', unit: '桶' }),
    item('s2', '已停用项', { sort_order: 20, is_active: false }),
    // 控制台手工建的老文档可能没有 is_active 字段 -> 按"没写就是启用"处理
    item('s4', '未写启用字段的项', { sort_order: 40, is_active: undefined }),
  ],
};

const EMPTY_SEED = { users: SEED.users, service_items: [] };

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
  if (spec.setup) spec.setup();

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

function ids(res) {
  return ((res && res.data && res.data.list) || []).map((x) => x._id).join(',');
}

async function main() {
  const retired = (res) => !!(res && res.ok === false && res.code === 'FEATURE_RETIRED');
  const retiredAndUnchanged = (res, snap) => ({
    pass: retired(res) && snap('service_items').length === 4,
    note: res.code + ', rows=' + snap('service_items').length,
  });

  await run('S-01', 'service list is retired even without OPENID', {
    actor: '',
    fn: () => serviceList.main({ action: 'list' }),
    check: retiredAndUnchanged,
  });

  await run('S-02', 'retired list returns no data payload', {
    fn: () => serviceList.main({ action: 'list' }),
    check: (res, snap) => ({ pass: retired(res) && !res.data && snap('service_items').length === 4, note: retired(res) + ' data=' + !!res.data }),
  });

  await run('S-03', 'retired list ignores legacy is_active semantics', {
    fn: () => serviceList.main({ action: 'list' }),
    check: retiredAndUnchanged,
  });

  await run('S-04', 'retired list does not sort or scan rows', {
    fn: () => serviceList.main({ action: 'list' }),
    check: retiredAndUnchanged,
  });

  await run('S-05', 'retired list rejects pagination as an unsupported entry', {
    fn: async () => {
      const p1 = await serviceList.main({ action: 'list', page: 1, pageSize: 2 });
      const p2 = await serviceList.main({ action: 'list', page: 2, pageSize: 2 });
      return { p1: p1, p2: p2 };
    },
    check: (res, snap) => ({ pass: retired(res.p1) && retired(res.p2) && snap('service_items').length === 4, note: res.p1.code + ',' + res.p2.code }),
  });

  await run('S-06', 'retired list cannot request a larger page size', {
    fn: () => serviceList.main({ action: 'list', pageSize: 500 }),
    check: retiredAndUnchanged,
  });

  await run('S-07', 'retired service write action is rejected with zero writes', {
    fn: () => serviceList.main({ action: 'add', name: '偷偷加一项' }),
    check: retiredAndUnchanged,
  });

  await run('S-08', 'retired response exposes no catalogue payload or secrets', {
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({ pass: retired(res) && !/price|cost|supplier|margin|openid/i.test(JSON.stringify(res)), note: JSON.stringify(res).slice(0, 90) }),
  });

  await run('S-09', 'retired service does not depend on an empty collection', {
    seed: EMPTY_SEED,
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({ pass: retired(res) && res.data === undefined, note: res.code + ', data=' + !!res.data }),
  });

  await run('S-10', 'all retired calls leave the collection unchanged', {
    fn: async () => {
      // 第 22 轮：对比基准改成"用例开跑前的集合快照" —— 种子在 reset 后会被 tenantMigrate 补 tenant_id，
      // 拿未迁移的 SEED 常量当基准会假报"读操作改了数据"。
      const before = JSON.stringify(mock.snapshot('service_items'));
      await serviceList.main({ action: 'list' });
      await serviceList.main({ action: 'list', page: 2, pageSize: 2 });
      return { before: before };
    },
    check: (res, snap) => {
      const after = JSON.stringify(snap('service_items'));
      return {
        pass: res.before === after,
        note: 'rows before=' + JSON.parse(res.before).length + ' after=' + snap('service_items').length,
      };
    },
  });

  await run('S-11', 'a missing collection still returns FEATURE_RETIRED, not INTERNAL', {
    setup: function () {
      mock.breakCollection('service_items');
    },
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({ pass: retired(res), note: 'ok=' + res.ok + ' code=' + res.code }),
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
