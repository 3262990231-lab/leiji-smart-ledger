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
  await run('S-01', 'no OPENID -> UNAUTHORIZED (identity comes from the context only)', {
    actor: '',
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({ pass: res.ok === false && res.code === 'UNAUTHORIZED', note: res.code }),
  });

  await run('S-02', 'only items whose is_active is not false are returned', {
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => {
      const got = ids(res);
      return {
        pass: res.ok === true && got === 's1,s3,s4' && res.data.total === 3,
        note: 'ids=' + got + ' total=' + res.data.total,
      };
    },
  });

  await run('S-03', 'a missing is_active field counts as active (console-made docs are not lost)', {
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({
      pass: ids(res).indexOf('s4') !== -1,
      note: 'ids=' + ids(res),
    }),
  });

  await run('S-04', 'sorted by sort_order ascending (10, 30, 40)', {
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => {
      const orders = ((res.data && res.data.list) || []).map((x) => x.sort_order).join(',');
      return { pass: orders === '10,30,40', note: 'sort_order=' + orders };
    },
  });

  await run('S-05', 'pagination: page 1 of 2 per page has hasMore, page 2 does not', {
    fn: async () => {
      const p1 = await serviceList.main({ action: 'list', page: 1, pageSize: 2 });
      const p2 = await serviceList.main({ action: 'list', page: 2, pageSize: 2 });
      return { p1: p1, p2: p2 };
    },
    check: (res) => ({
      pass:
        ids(res.p1) === 's1,s3' &&
        res.p1.data.hasMore === true &&
        ids(res.p2) === 's4' &&
        res.p2.data.hasMore === false,
      note: 'p1=' + ids(res.p1) + ' hasMore=' + res.p1.data.hasMore + ' | p2=' + ids(res.p2) + ' hasMore=' + res.p2.data.hasMore,
    }),
  });

  await run('S-06', 'pageSize is capped at 100', {
    fn: () => serviceList.main({ action: 'list', pageSize: 500 }),
    check: (res) => ({ pass: res.data.pageSize === 100, note: 'pageSize=' + res.data.pageSize }),
  });

  await run('S-07', 'an unknown action is rejected (there is no write action at all)', {
    fn: () => serviceList.main({ action: 'add', name: '偷偷加一项' }),
    check: (res, snap) => ({
      pass: res.ok === false && res.code === 'INVALID_PARAM' && snap('service_items').length === 4,
      note: res.code + ', rows=' + snap('service_items').length,
    }),
  });

  await run('S-08', 'payload exposes no openid and no price/cost field', {
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => {
      const keys = Object.keys((res.data.list || [])[0] || {}).join(',');
      const leak = /openid|price|cost|supplier|margin/i.test(keys);
      return { pass: keys.length > 0 && !leak, note: 'keys=' + keys };
    },
  });

  await run('S-09', 'an empty collection yields an empty page, not an error', {
    seed: EMPTY_SEED,
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({
      pass: res.ok === true && res.data.list.length === 0 && res.data.total === 0 && res.data.hasMore === false,
      note: 'list=' + res.data.list.length + ' total=' + res.data.total + ' hasMore=' + res.data.hasMore,
    }),
  });

  await run('S-10', 'reading never mutates the collection (read-only proof)', {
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

  await run('S-11', 'a missing collection is an EMPTY page, not an INTERNAL error', {
    // 本期定位是"介绍位、内容留空"：集合很可能还没在控制台建。
    // 微信云这时会抛 -502005 Db or Table not exist，不能让它变成"服务异常"。
    setup: function () {
      mock.breakCollection('service_items');
    },
    fn: () => serviceList.main({ action: 'list' }),
    check: (res) => ({
      pass:
        res.ok === true &&
        res.data.list.length === 0 &&
        res.data.total === 0 &&
        res.data.hasMore === false,
      note: 'ok=' + res.ok + ' total=' + (res.data && res.data.total),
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
