/**
 * JADE-01-B00 / R1-P01..P10：本人进度真实游标的独立行为测试。
 * node tools/local-test/run-jade-progress.js
 * 仅内存证据，不连接云端，不证明真实索引、跨类型排序或并发快照。
 * 共享 mock 原文件不改；本进程扩展 in、复合 orderBy、Date 等值和类型隔离范围。
 * 新查询不支持 skip；不认识的命令抛错；所有写操作仍走原 mock 并记录次数。
 */
'use strict';

const assert = require('assert');
const path = require('path');
const Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..');
const MOCK = path.join(__dirname, 'mock-cloud.js');
const sdk = require(MOCK);
const mock = sdk.__mock;
const baseDb = sdk.database();
const originalCollection = baseDb.collection.bind(baseDb);
const originalResolve = Module._resolveFilename;
const originalError = console.error;
const state = { reads: [], writes: 0, diagnostics: [], fail: null, transformPage: null };
const SELF = 'fixture-user-a';
const OTHER = 'fixture-user-b';
const TENANT = 'fixture-tenant-a';
const ELSEWHERE = 'fixture-tenant-b';
const NOW = Date.UTC(2026, 9, 4, 0, 0, 0);
const SECTIONS = { current: ['pending', 'accepted'], history: ['done', 'cancelled', 'terminated'] };

function same(a, b) {
  return a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;
}

function comparable(a, b) {
  return (a instanceof Date && b instanceof Date) ||
    (typeof a === typeof b && (typeof a === 'number' || typeof a === 'string'));
}

function testValue(actual, expected) {
  if (expected && !(expected instanceof Date) && typeof expected === 'object') {
    const keys = Object.keys(expected);
    if (keys.length !== 1) throw new Error('local query: unsupported field command');
    const key = keys[0];
    const value = expected[key];
    if (key === '__and') return value.every((part) => testValue(actual, part));
    if (key === '__or') return value.some((part) => testValue(actual, part));
    if (key === '__in') return value.some((part) => same(actual, part));
    if (key === '__neq') return !same(actual, value);
    if (key === '__lt') return comparable(actual, value) && actual < value;
    if (key === '__lte') return comparable(actual, value) && actual <= value;
    if (key === '__gt') return comparable(actual, value) && actual > value;
    if (key === '__gte') return comparable(actual, value) && actual >= value;
    throw new Error('local query: unsupported field command ' + key);
  }
  return same(actual, expected);
}

function matches(row, condition) {
  if (condition.__and) return condition.__and.every((part) => matches(row, part));
  if (condition.__or) return condition.__or.some((part) => matches(row, part));
  return Object.keys(condition).every((key) => testValue(row[key], condition[key]));
}

class LocalQuery {
  constructor(name) {
    this.name = name;
    this.condition = {};
    this.orders = [];
    this.cap = 20;
  }
  where(condition) { this.condition = condition; return this; }
  orderBy(field, direction) { this.orders.push([field, direction]); return this; }
  limit(cap) {
    assert(Number.isInteger(cap) && cap > 0 && cap <= 1000);
    this.cap = cap;
    return this;
  }
  skip() { throw new Error('local query: keyset must not use skip'); }
  async guard(op) {
    if (state.fail && state.fail.name === this.name && state.fail.op === op) {
      throw new Error('synthetic secret query payload MUST NOT BE LOGGED');
    }
    // 复用共享 mock 的数据库故障机制，不让新查询把失败包装成空结果。
    await originalCollection(this.name).limit(1).get();
  }
  async get() {
    await this.guard('get');
    let rows = mock.snapshot(this.name).filter((row) => matches(row, this.condition));
    // 有序查询不返回缺排序字段行；生产因此还须在 DB 侧检查整个分区的日期。
    if (this.orders.length) {
      rows = rows.filter((row) => this.orders.every(([field]) => row[field] !== undefined));
      rows.sort((a, b) => {
        for (const [field, direction] of this.orders) {
          if (same(a[field], b[field])) continue;
          if (!comparable(a[field], b[field])) throw new Error('local query: mixed sort types');
          const order = a[field] < b[field] ? -1 : 1;
          return direction === 'desc' ? -order : order;
        }
        return 0;
      });
    }
    rows = rows.slice(0, this.cap);
    state.reads.push({ op: 'get', name: this.name, condition: this.condition,
      orders: this.orders.slice(), limit: this.cap, returned: rows.length });
    if (this.name === 'requests' && this.orders.length && state.transformPage) {
      rows = state.transformPage(rows);
    }
    return { data: rows };
  }
  async count() {
    await this.guard('count');
    const total = mock.snapshot(this.name).filter((row) => matches(row, this.condition)).length;
    state.reads.push({ op: 'count', name: this.name, condition: this.condition, total });
    return { total };
  }
  aggregate() { return originalCollection(this.name).aggregate(); }
  async add(options) {
    state.writes += 1;
    return originalCollection(this.name).add(options);
  }
  doc(id) {
    const ref = originalCollection(this.name).doc(id);
    return {
      get: () => ref.get(),
      update: (options) => { state.writes += 1; return ref.update(options); },
      set: (options) => { state.writes += 1; return ref.set(options); },
    };
  }
}

const localDb = Object.assign({}, baseDb, {
  command: Object.assign({}, baseDb.command, { in: (values) => ({ __in: values }) }),
  collection: (name) => new LocalQuery(name),
  // 共享替身留下 __serverDate 标记；这里只模拟“云端写入后成为 Date”的结果。
  serverDate: () => new Date(NOW),
});
sdk.database = () => localDb;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};
const oilRequest = require(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'));
Module._resolveFilename = originalResolve;
console.error = (...args) => state.diagnostics.push(args);

function user(extra) {
  return Object.assign({ _id: 'caller', _openid: SELF, role: 'user', tenant_id: TENANT,
    is_active: true, deleted: false, nick_name: '测试门店' }, extra);
}

function row(id, extra) {
  return Object.assign({ _id: id, _openid: SELF, user_openid: SELF, tenant_id: TENANT,
    status: 'done', contact_name: '测试门店', amount: 123, expect_at: '2026-10-06 上午',
    remark: '客户备注', created_at: new Date(NOW), updated_at: new Date(NOW),
    handler_name: '服务人员', handler_openid: 'fixture-handler-secret',
    remarks: [{ text: 'INTERNAL-REMARK' }], paid_amount: 800, debt_amount: 200,
    items: [{ label: 'INTERNAL', value: 'ITEM' }], change_logs: [{ by: SELF }],
    status_logs: [{ status: 'done', at: new Date(NOW), by: SELF, note: '完成' }] }, extra);
}

function sample(count, section, timeFactory) {
  return Array.from({ length: count }, (_, index) => row('r-' + String(index).padStart(6, '0'), {
    status: SECTIONS[section][index % SECTIONS[section].length],
    created_at: timeFactory ? timeFactory(index) : new Date(NOW - Math.floor(index / 3) * 1000),
  })).reverse();
}

function reset(requests = [], callers = [user()]) {
  mock.reset({ users: callers, requests, oil_records: [] });
  mock.setOpenid(SELF);
  oilRequest._test.setPlatformAdmins([]);
  state.reads = [];
  state.writes = 0;
  state.diagnostics = [];
  state.fail = null;
  state.transformPage = null;
}

function request(extra) { return Object.assign({ action: 'listMine', section: 'history' }, extra); }
function encode(cursor) { return Buffer.from(JSON.stringify(cursor)).toString('base64url'); }
function position(id, section = 'history', time = NOW) {
  return encode({ v: 1, section, anchorId: id, anchorCreatedAt: time });
}
function decode(cursor) { return JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')); }
function error(result, code) {
  assert.deepStrictEqual(Object.keys(result).sort(), ['code', 'message', 'ok']);
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.code, code);
  assert.strictEqual(typeof result.message, 'string');
  assert(!JSON.stringify(result).includes('fixture-'));
}
function page(result, section) {
  assert.strictEqual(result.ok, true);
  assert.deepStrictEqual(Object.keys(result).sort(), ['data', 'ok']);
  assert.deepStrictEqual(Object.keys(result.data).sort(),
    ['hasMore', 'list', 'nextCursor', 'schemaVersion', 'section']);
  assert.strictEqual(result.data.schemaVersion, 1);
  assert.strictEqual(result.data.section, section);
  assert(Array.isArray(result.data.list));
  assert.strictEqual(typeof result.data.hasMore, 'boolean');
  assert.strictEqual(result.data.hasMore, result.data.nextCursor !== null);
  return result.data;
}
function dbSnapshot() { return JSON.stringify(['users', 'requests', 'oil_records'].map(mock.snapshot)); }
function assertScopedReads(pageSize) {
  for (const query of state.reads.filter((read) => read.name === 'requests')) {
    const base = query.condition.__and ? query.condition.__and[0] : query.condition;
    assert.strictEqual(base.tenant_id, TENANT);
    assert.strictEqual(base.user_openid, SELF);
    assert(base.status.__in.length >= 2);
    if (query.op === 'get') {
      if (query.orders.length) {
        assert.deepStrictEqual(query.orders, [['created_at', 'desc'], ['_id', 'desc']]);
        assert.strictEqual(query.limit, pageSize + 1);
        assert(query.returned <= pageSize + 1);
      } else {
        assert.strictEqual(query.limit, 1);
        assert.strictEqual(typeof base._id, 'string');
      }
    }
  }
}

async function walk(section, pageSize, expected) {
  const ordered = expected.slice().sort((a, b) => {
    const delta = Number(b.created_at) - Number(a.created_at);
    return delta || (a._id < b._id ? 1 : a._id > b._id ? -1 : 0);
  }).map((item) => item._id);
  const ids = [];
  const sizes = [];
  const cursors = new Set();
  let cursor = null;
  do {
    const data = page(await oilRequest.main(request({ section, pageSize, cursor })), section);
    assert(data.list.length <= pageSize);
    assert(data.list.every((item) => SECTIONS[section].includes(item.status)));
    ids.push(...data.list.map((item) => item._id));
    sizes.push(data.list.length);
    if (data.nextCursor) {
      assert(!cursors.has(data.nextCursor), 'cursor must progress');
      cursors.add(data.nextCursor);
      const payload = decode(data.nextCursor);
      assert.deepStrictEqual(Object.keys(payload).sort(), ['anchorCreatedAt', 'anchorId', 'section', 'v']);
      assert.strictEqual(payload.anchorId, data.list[data.list.length - 1]._id);
      assert.strictEqual(payload.anchorCreatedAt, Number(data.list[data.list.length - 1].created_at));
      assert(!JSON.stringify(payload).includes('fixture-'));
    }
    cursor = data.nextCursor;
    assert(sizes.length <= expected.length + 1, 'page loop must terminate');
  } while (cursor);
  assert.deepStrictEqual(ids, ordered);
  assert.strictEqual(new Set(ids).size, expected.length);
  assert.strictEqual(state.writes, 0);
  assertScopedReads(pageSize);
  return 'records=' + ids.length + ' unique=' + new Set(ids).size + ' pages=' + sizes.length +
    ' first=' + sizes[0] + ' last=' + sizes[sizes.length - 1] + ' orderedIds=MATCH';
}

let pass = 0;
let fail = 0;
async function check(id, label, run) {
  try {
    const note = await run();
    pass += 1;
    console.log('PASS ' + id + ' ' + label + (note ? ' | ' + note : ''));
  } catch (err) {
    fail += 1;
    console.log('FAIL ' + id + ' ' + label + ' | ' + err.message);
  }
}

async function main() {
  await check('R1-P01-01', '本人当前tenant，两分区正确过滤', async () => {
    reset([row('own'), row('active', { status: 'pending' }), row('other', { user_openid: OTHER }),
      row('elsewhere', { tenant_id: ELSEWHERE }), row('legacy', { tenant_id: undefined })]);
    assert.deepStrictEqual(page(await oilRequest.main(request()), 'history').list.map((r) => r._id), ['own']);
    assert.deepStrictEqual(page(await oilRequest.main(request({ section: 'current' })), 'current').list.map((r) => r._id), ['active']);
    assert.strictEqual(state.writes, 0);
    assertScopedReads(20);
  });
  for (const role of ['staff', 'finance', 'admin']) {
    await check('R1-P01-role-' + role, '内部角色拒绝且平台白名单不放行', async () => {
      reset([row('own')], [user({ role, platform_admin: true })]);
      oilRequest._test.setPlatformAdmins([SELF]);
      error(await oilRequest.main(request()), 'FORBIDDEN');
      assert(!state.reads.some((read) => read.name === 'requests'));
    });
  }
  for (const [label, change] of [
    ['no-tenant', { tenant_id: undefined }], ['empty-tenant', { tenant_id: '' }],
    ['blank-tenant', { tenant_id: '  ' }], ['non-string-tenant', { tenant_id: 7 }],
    ['inactive', { is_active: false }], ['deleted', { deleted: true }], ['unknown-role', { role: 'guest' }],
  ]) {
    await check('R1-P01-' + label, '无当前业务资格拒绝', async () => {
      reset([], [user(change)]);
      error(await oilRequest.main(request()), 'FORBIDDEN');
      assert(!state.reads.some((read) => read.name === 'requests'));
    });
  }
  await check('R1-P01-no-identity', '无WX身份与未注册均FORBIDDEN，旧入口仍UNAUTHORIZED', async () => {
    reset(); mock.setOpenid('');
    error(await oilRequest.main(request()), 'FORBIDDEN');
    error(await oilRequest.main({ action: 'list' }), 'UNAUTHORIZED');
    mock.setOpenid(OTHER);
    error(await oilRequest.main(request()), 'FORBIDDEN');
  });
  await check('R1-P01-platform-user', 'user平台标记及旧名单不扩大本action范围', async () => {
    reset([row('own'), row('other', { user_openid: OTHER }), row('other-tenant', { tenant_id: ELSEWHERE })],
      [user({ platform_admin: true })]);
    oilRequest._test.setPlatformAdmins([SELF]);
    assert.deepStrictEqual(page(await oilRequest.main(request()), 'history').list.map((r) => r._id), ['own']);
  });
  for (const key of ['role', 'openid', 'userId', 'owner', 'ownerOpenid', 'tenant', 'tenantId', 'tenant_id', 'scope']) {
    await check('R1-P02-' + key, '拒绝保留授权字段，含null/undefined', async () => {
      for (const value of [OTHER, null, undefined]) {
        reset([row('own')]);
        error(await oilRequest.main(request({ [key]: value })), 'INVALID_PARAM');
        assert(!state.reads.some((read) => read.name === 'requests'));
      }
    });
  }
  await check('R1-P02-public-fields', '客户白名单与状态log剔除身份/内部字段', async () => {
    reset([row('own')]);
    const item = page(await oilRequest.main(request()), 'history').list[0];
    // X 迁移（2026-10-12，A04-01）：订单读面 6 字段经授权并入公开投影
    // （couponId/couponState/requestUnit/requestedAmountCents/requestedLitres/version），仍剔除身份与内部字段。
    assert.deepStrictEqual(Object.keys(item).sort(), ['_id', 'amount', 'confirmed', 'contact_name',
      'couponId', 'couponState', 'created_at', 'expect_at', 'handler_name', 'remark',
      'requestUnit', 'requestedAmountCents', 'requestedLitres', 'status', 'status_logs', 'updated_at', 'version']);
    assert.strictEqual(item.amount, 123);
    assert.strictEqual(item.remark, '客户备注');
    assert.deepStrictEqual(Object.keys(item.status_logs[0]).sort(), ['at', 'note', 'status']);
    assert(!JSON.stringify(item).includes('fixture-'));
    assert(!JSON.stringify(item).includes('INTERNAL'));
  });
  for (const section of ['current', 'history']) {
    await check('R1-P03-' + section, '独立空页完整信封', async () => {
      reset();
      assert.deepStrictEqual(await oilRequest.main(request({ section })), {
        ok: true, data: { schemaVersion: 1, section, list: [], hasMore: false, nextCursor: null },
      });
      assert.strictEqual(state.writes, 0);
    });
  }
  for (const section of ['current', 'history']) {
    for (const count of [21, 45, 1105]) {
      await check('R1-P04-' + section + '-' + count, '超默认条数/1000条完整遍历', async () => {
        const rows = sample(count, section);
        reset(rows.concat([row('other', { user_openid: OTHER }), row('tenant', { tenant_id: ELSEWHERE })]));
        return walk(section, 20, rows);
      });
    }
  }
  for (const pageSize of [1, 20, 50]) {
    await check('R1-P05-tie-' + pageSize, '同毫秒按_id降序稳定跨页', async () => {
      const rows = sample(111, 'history', () => new Date(NOW));
      reset(rows);
      const note = await walk('history', pageSize, rows);
      return 'sameMs=true ' + note;
    });
  }
  await check('R1-P05-number-date', '合法毫秒分区兼容，不将毫秒锚点误构造为Date', async () => {
    const rows = sample(45, 'history', (index) => NOW - Math.floor(index / 3));
    reset(rows);
    return walk('history', 20, rows);
  });
  await check('R1-P05-default-and-replay', '缺省20、cursor缺省null；重试游标结果稳定', async () => {
    reset(sample(45, 'history'));
    const first = page(await oilRequest.main(request()), 'history');
    assert.strictEqual(first.list.length, 20);
    assertScopedReads(20);
    const payload = decode(first.nextCursor);
    assert.strictEqual(payload.v, 1);
    assert.strictEqual(payload.section, 'history');
    const second = await oilRequest.main(request({ cursor: first.nextCursor }));
    assert.deepStrictEqual(await oilRequest.main(request({ cursor: first.nextCursor })), second);
  });
  await check('R1-P05-exact-terminal-page', '整页末尾直接结束，没有多请求空尾页', async () => {
    for (const [section, count, pageSize] of [['current', 40, 20], ['history', 100, 50]]) {
      const rows = sample(count, section);
      reset(rows);
      await walk(section, pageSize, rows);
      assert.strictEqual(state.reads.filter((read) => read.name === 'requests' && read.orders && read.orders.length).length, 2);
    }
  });
  await check('R1-P06-section', 'section必填/严格枚举，无原型键', async () => {
    for (const section of [undefined, null, '', 'all', 'toString', '__proto__', 'CURRENT', 1, {}, []]) {
      reset(); error(await oilRequest.main(request({ section })), 'INVALID_PARAM');
    }
  });
  await check('R1-P06-pageSize', 'pageSize严格整数1..50，拒绝转换和非有限值', async () => {
    for (const pageSize of [0, -1, 51, 1.5, '20', null, true, {}, [], NaN, Infinity]) {
      reset(); error(await oilRequest.main(request({ pageSize })), 'INVALID_PARAM');
    }
  });
  await check('R1-P06-cursor-format', '坏编码/UTF8/JSON/类型/1024字节上限', async () => {
    const valid = position('own');
    const malformed = [0, false, {}, [], '', ' ', '***', valid + '=', 'A',
      Buffer.from([255, 254]).toString('base64url'), Buffer.from('not-json').toString('base64url'),
      encode(null), encode([]), 'A'.repeat(1025)];
    for (const cursor of malformed) {
      reset([row('own')]);
      error(await oilRequest.main(request({ cursor })), 'INVALID_CURSOR');
      assert(!state.reads.some((read) => read.name === 'requests'));
    }
  });
  await check('R1-P06-cursor-schema', '版本/section/ID/时间/额外身份字段严格校验', async () => {
    const valid = { v: 1, section: 'history', anchorId: 'own', anchorCreatedAt: NOW };
    for (const patch of [{ v: 2 }, { v: '1' }, { section: 'current' }, { anchorId: '' }, { anchorId: '  ' },
      { anchorId: 1 }, { anchorCreatedAt: String(NOW) }, { anchorCreatedAt: null },
      { anchorCreatedAt: 1.5 }, { anchorCreatedAt: 8640000000000001 }, { tenant: TENANT }]) {
      reset([row('own')]);
      error(await oilRequest.main(request({ cursor: encode(Object.assign({}, valid, patch)) })), 'INVALID_CURSOR');
    }
    reset([row('own')]);
    error(await oilRequest.main(request({ cursor: encode({ v: 1, section: 'history', anchorId: 'own' }) })), 'INVALID_CURSOR');
  });
  await check('R1-P06-cursor-max-boundary', '1024字节合法游标可用，1025字节仍拒绝', async () => {
    let id = '';
    for (let length = 1; length < 1024; length += 1) {
      const candidate = 'x'.repeat(length);
      if (Buffer.byteLength(position(candidate), 'utf8') === 1024) { id = candidate; break; }
    }
    assert(id, 'fixture must reach cursor boundary');
    reset([row(id)]);
    const data = page(await oilRequest.main(request({ cursor: position(id) })), 'history');
    assert.strictEqual(data.list.length, 0);
    error(await oilRequest.main(request({ cursor: position(id) + 'A' })), 'INVALID_CURSOR');
  });
  await check('R1-P07-anchor-isolation', '他人/他租户/旧无tenant/不存在/错误分区锚点同错误', async () => {
    reset([row('other', { user_openid: OTHER }), row('tenant', { tenant_id: ELSEWHERE }),
      row('legacy', { tenant_id: undefined }), row('current', { status: 'pending' })]);
    const outputs = [];
    for (const id of ['other', 'tenant', 'legacy', 'missing', 'current']) {
      const output = await oilRequest.main(request({ cursor: position(id) }));
      error(output, 'INVALID_CURSOR');
      outputs.push(output);
    }
    outputs.forEach((output) => assert.deepStrictEqual(output, outputs[0]));
    assertScopedReads(20);
  });
  await check('R1-P07-anchor-time', '合法本人锚点仍需核对创建时间', async () => {
    reset([row('own')]);
    error(await oilRequest.main(request({ cursor: position('own', 'history', NOW - 1) })), 'INVALID_CURSOR');
  });
  await check('R1-P07-own-position', '修改为本人其他锚点只改变浏览位置', async () => {
    reset([row('c'), row('b'), row('a')]);
    assert.deepStrictEqual(page(await oilRequest.main(request({ cursor: position('b') })), 'history').list.map((r) => r._id), ['a']);
    assert.strictEqual(state.writes, 0);
  });
  await check('R1-P08-create-detail-cancel', '沿用旧创建/详情/仅本人pending取消，两区刷新', async () => {
    reset();
    const created = await oilRequest.main({ action: 'create', amount: 100, expectAt: '2026-10-06 上午', remark: '新单' });
    assert.strictEqual(created.ok, true);
    const id = created.data.request._id;
    assert.strictEqual(typeof id, 'string');
    const detail = await oilRequest.main({ action: 'list', requestId: id });
    assert.strictEqual(detail.ok, true);
    assert.strictEqual(detail.data.request._id, id);
    assert.deepStrictEqual(page(await oilRequest.main(request({ section: 'current' })), 'current').list.map((r) => r._id), [id]);
    assert.strictEqual(page(await oilRequest.main(request()), 'history').list.length, 0);
    const cancelled = await oilRequest.main({ action: 'updateStatus', requestId: id, status: 'cancelled' });
    assert.strictEqual(cancelled.ok, true);
    assert.strictEqual(page(await oilRequest.main(request({ section: 'current' })), 'current').list.length, 0);
    assert.deepStrictEqual(page(await oilRequest.main(request()), 'history').list.map((r) => r._id), [id]);
    assert.strictEqual(mock.snapshot('requests')[0].status, 'cancelled');
    assert.strictEqual(mock.snapshot('oil_records').length, 0);
    assert.strictEqual(state.writes, 2);
    return '旧create/updateStatus各一次写入；listMine零写入';
  });
  await check('R1-P08-moved-anchor', '取消使current锚点失效，要求刷新两区', async () => {
    reset([row('c', { status: 'pending' }), row('b', { status: 'pending' }), row('a', { status: 'accepted' })]);
    const first = page(await oilRequest.main(request({ section: 'current', pageSize: 1 })), 'current');
    assert.strictEqual((await oilRequest.main({ action: 'updateStatus', requestId: 'c', status: 'cancelled' })).ok, true);
    error(await oilRequest.main(request({ section: 'current', cursor: first.nextCursor })), 'INVALID_CURSOR');
    assert.strictEqual(page(await oilRequest.main(request()), 'history').list[0]._id, 'c');
  });
  for (const [label, patch] of [['inactive', { is_active: false }], ['deleted', { deleted: true }],
    ['role-change', { role: 'staff' }], ['no-tenant', { tenant_id: '' }], ['tenant-change', { tenant_id: ELSEWHERE }]]) {
    await check('R1-P09-' + label, '每页重新鉴权，旧游标不能绕过账号变化', async () => {
      reset(sample(21, 'history'));
      const first = page(await oilRequest.main(request()), 'history');
      await originalCollection('users').doc('caller').update({ data: patch });
      error(await oilRequest.main(request({ cursor: first.nextCursor })),
        label === 'tenant-change' ? 'INVALID_CURSOR' : 'FORBIDDEN');
      assert.strictEqual(state.writes, 0);
    });
  }
  await check('R1-P09-switch-owner', '同tenant换账号旧游标同样不可访问', async () => {
    reset(sample(21, 'history'), [user(), user({ _id: 'other-caller', _openid: OTHER })]);
    const first = page(await oilRequest.main(request()), 'history');
    mock.setOpenid(OTHER);
    error(await oilRequest.main(request({ cursor: first.nextCursor })), 'INVALID_CURSOR');
  });
  await check('R1-P10-invalid-dates', '缺日期/无效Date/字符串/标记/非有限毫秒不回空成功', async () => {
    for (const created_at of [undefined, null, new Date(NaN), '2026-10-04', String(NOW),
      { __serverDate: true }, {}, NaN, Infinity, 8640000000000001, 1.5]) {
      reset([row('broken', { created_at })]);
      error(await oilRequest.main(request()), 'INTERNAL');
      assert.strictEqual(state.writes, 0);
      assert(state.diagnostics.length > 0);
      assert(!JSON.stringify(state.diagnostics).includes('fixture-'));
    }
  });
  await check('R1-P10-hidden-bad-date', '坏日期位于20/1000条之后也不作完整成功', async () => {
    reset(sample(1105, 'history').concat([row('broken', { created_at: undefined })]));
    error(await oilRequest.main(request()), 'INTERNAL');
    assert(!state.reads.some((read) => read.name === 'requests' && read.orders && read.orders.length));
  });
  await check('R1-P10-other-bad-date', '他人/其他tenant/另分区坏日期不污染本人分区', async () => {
    reset([row('own'), row('other', { user_openid: OTHER, created_at: undefined }),
      row('tenant', { tenant_id: ELSEWHERE, created_at: undefined }), row('current', { status: 'pending', created_at: undefined })]);
    assert.strictEqual(page(await oilRequest.main(request()), 'history').list[0]._id, 'own');
  });
  await check('R1-P10-mixed-time-types', 'Date/number混型不猜数据库排序、不截断成功', async () => {
    reset([row('date'), row('number', { created_at: NOW })]);
    error(await oilRequest.main(request()), 'INTERNAL');
    assert(JSON.stringify(state.diagnostics).includes('PARTITION_TIME_MIXED'));
  });
  await check('R1-P10-bad-anchor-date', '可信锚点日期损坏返回INTERNAL，时间不猜现在', async () => {
    reset([row('own', { created_at: undefined })]);
    error(await oilRequest.main(request({ cursor: position('own') })), 'INTERNAL');
    assert(JSON.stringify(state.diagnostics).includes('ANCHOR_TIME_INVALID'));
  });
  for (const [name, op] of [['users', 'get'], ['requests', 'count'], ['requests', 'get']]) {
    await check('R1-P10-db-' + name + '-' + op, '数据库故障INTERNAL，日志与响应无原始错误', async () => {
      reset([row('own')]); state.fail = { name, op };
      error(await oilRequest.main(request()), 'INTERNAL');
      assert(!JSON.stringify(state.diagnostics).includes('synthetic secret'));
      assert.strictEqual(state.writes, 0);
    });
  }
  await check('R1-P10-later-page-retry', '后页读失败不成空末页；同游标恢复重试', async () => {
    reset(sample(45, 'history'));
    const first = page(await oilRequest.main(request()), 'history');
    state.fail = { name: 'requests', op: 'get' };
    error(await oilRequest.main(request({ cursor: first.nextCursor })), 'INTERNAL');
    state.fail = null;
    const second = page(await oilRequest.main(request({ cursor: first.nextCursor })), 'history');
    assert.strictEqual(second.list.length, 20);
    assert(!second.list.some((item) => first.list.some((prior) => prior._id === item._id)));
    assert.strictEqual(state.writes, 0);
  });
  await check('R1-P10-lookahead-invalid', '第pageSize+1条坏日期也不生成成功游标', async () => {
    reset(sample(21, 'history'));
    state.transformPage = (rows) => rows.map((item, index) => index === 20 ? Object.assign({}, item, { created_at: new Date(NaN) }) : item);
    error(await oilRequest.main(request()), 'INTERNAL');
  });
  await check('R1-P10-order-result', 'SDK结果顺序或信封异常不返回完整成功', async () => {
    reset(sample(3, 'history'));
    state.transformPage = (rows) => rows.reverse();
    error(await oilRequest.main(request()), 'INTERNAL');
    reset([row('own')]); state.transformPage = () => undefined;
    error(await oilRequest.main(request()), 'INTERNAL');
    reset([row('own')]); state.transformPage = () => [];
    error(await oilRequest.main(request()), 'INTERNAL');
  });
  await check('R1-P10-readonly-snapshot', '新入口成功/失败前后三集合零写、快照不变', async () => {
    reset(sample(45, 'history'));
    const before = dbSnapshot();
    await walk('history', 20, mock.snapshot('requests'));
    error(await oilRequest.main(request({ owner: OTHER })), 'INVALID_PARAM');
    error(await oilRequest.main(request({ cursor: position('missing') })), 'INVALID_CURSOR');
    assert.strictEqual(dbSnapshot(), before);
    assert.strictEqual(state.writes, 0);
  });
  await check('R1-P10-old-list', '旧list仍20条及原信封，不偷换为分页新协议', async () => {
    reset(sample(45, 'history'));
    const result = await oilRequest.main({ action: 'list' });
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.data.list.length, 20);
    assert(!Object.prototype.hasOwnProperty.call(result.data, 'schemaVersion'));
    assert(!Object.prototype.hasOwnProperty.call(result.data, 'nextCursor'));
    assert.strictEqual(state.writes, 0);
  });
  console.log('JADE_PROGRESS_SUMMARY: PASS=' + pass + ' FAIL=' + fail + ' TOTAL=' + (pass + fail) + ' MOCK_ONLY');
  process.exitCode = fail ? 1 : 0;
}

main().catch((err) => {
  originalError('JADE_PROGRESS_RUNNER_ERROR:', err.message);
  process.exitCode = 1;
}).finally(() => {
  console.error = originalError;
  sdk.database = () => baseDb;
  Module._resolveFilename = originalResolve;
});
