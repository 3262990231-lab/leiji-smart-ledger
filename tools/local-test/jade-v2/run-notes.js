/**
 * JADE-V2-B04 run-notes —— 私有备忘离线用例（SEC-08、NOTE-01…06；NUM 原文口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-notes.js
 *   node tools/local-test/jade-v2/run-notes.js --emit output/jade-v2-delivery/B04
 *   （--emit 只允许写仓库 output/jade-v2-delivery/ 下：notes-results.json、run-notes.log、
 *     以及按 NUM-03 逐 ID 回填的 test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/集合/索引/部署/真机未验证；不建集合、零云写。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK).__mock;
const staffNote = require(path.join(ROOT, 'cloudfunctions', 'staffNote', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'staffNote', 'lib', 'context-v2.js'));
const noteStore = require(path.join(ROOT, 'cloudfunctions', 'staffNote', 'lib', 'note-store.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'notes.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B04.json'), 'utf8'
)).head;

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function idem(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
}

function copyRows(list) {
  return (list || []).map(function (row) { return Object.assign({}, row); });
}

function accountById(id) {
  return F.identities.accounts.filter(function (row) { return row.accountId === id; })[0];
}

function seedBase(extra) {
  const seed = {
    accounts: copyRows(F.identities.accounts),
    tenant_memberships: copyRows(F.identities.memberships),
    owner_entitlements: copyRows(F.identities.entitlements),
    account_sessions: [],
    request_keys: [],
    users: copyRows(F.identities.users),
    staff_notes: [],
  };
  return Object.assign(seed, extra || {});
}

function withNotes(list, extra) {
  const seed = seedBase(extra);
  // mock 以 _id 定位文档；夹具行注入 _id=noteId（生产行长这样）。
  seed.staff_notes = copyRows(list).map(function (row) {
    return row._id ? row : Object.assign({ _id: row.noteId }, row);
  });
  return seed;
}

function ctxOf(accountId, identity, opts) {
  const o = opts || {};
  const built = contextV2.buildContextRecord({
    accountId: accountId,
    identity: identity,
    tenantId: o.tenantId === undefined ? 'leicheng' : o.tenantId,
    memberId: o.memberId === undefined ? null : o.memberId,
    role: o.role === undefined ? null : o.role,
    authVersion: o.authVersion === undefined ? accountById(accountId).authVersion : o.authVersion,
    now: o.now === undefined ? Date.now() : o.now,
  });
  return {
    token: built.token,
    record: Object.assign({ _id: 'ctx-' + accountId + '-' + crypto.randomBytes(4).toString('hex') }, built.record),
  };
}

const CTX_CACHE = {};
function cachedCtx(key, factory) {
  if (!CTX_CACHE[key]) CTX_CACHE[key] = factory();
  return CTX_CACHE[key];
}

function staffACtx() { return cachedCtx('staffA', function () { return ctxOf('acct-staff-a', 'user', { tenantId: 'leicheng', memberId: 'mem-staff-a', role: 'staff' }); }); }
function staffBCtx() { return cachedCtx('staffB', function () { return ctxOf('acct-staff-b', 'user', { tenantId: 'leicheng', memberId: 'mem-staff-b', role: 'staff' }); }); }
function salesACtx() { return cachedCtx('salesA', function () { return ctxOf('acct-sales-a', 'user', { tenantId: 'leicheng', memberId: 'mem-sales-a', role: 'sales' }); }); }
function financeCtx() { return cachedCtx('finance', function () { return ctxOf('acct-finance-a', 'user', { tenantId: 'leicheng', memberId: 'mem-finance-a', role: 'finance' }); }); }
function ownerCtx() { return cachedCtx('owner', function () { return ctxOf('acct-owner-a', 'owner', { tenantId: 'leicheng' }); }); }
function platformCtx() { return cachedCtx('platformU', function () { return ctxOf('acct-platform-u', 'user', { tenantId: 'leicheng', memberId: 'mem-platform-u', role: 'user' }); }); }
function staffT2Ctx() { return cachedCtx('staffT2', function () { return ctxOf('acct-staff-t2', 'user', { tenantId: 'yincheng', memberId: 'mem-staff-t2', role: 'staff' }); }); }
function multiLCCtx() { return cachedCtx('multiLC', function () { return ctxOf('acct-multi', 'user', { tenantId: 'leicheng', memberId: 'mem-multi-lc', role: 'staff' }); }); }
function multiYCCtx() { return cachedCtx('multiYC', function () { return ctxOf('acct-multi', 'user', { tenantId: 'yincheng', memberId: 'mem-multi-yc', role: 'staff' }); }); }

function callN(event) {
  return staffNote.main(event);
}

function v2(action, token, extra) {
  return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
}

async function pageAll(token, extra, pageSize) {
  const all = [];
  let cursor = null;
  let total = null;
  for (let i = 0; i < 50; i += 1) {
    const res = await callN(v2('list', token, Object.assign({ limit: pageSize || 20, cursor: cursor }, extra || {})));
    if (res.code !== 0) return { code: res.code, items: all, total: total };
    total = res.data.total;
    res.data.items.forEach(function (item) { all.push(item); });
    cursor = res.data.nextCursor;
    if (!cursor) break;
  }
  return { code: 0, items: all, total: total };
}

const results = [];

async function scenario(id, desc, seed, fn) {
  mock.reset(seed);
  let verdict;
  try {
    verdict = await fn();
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(verdict && verdict.pass), note: (verdict && verdict.note) || '' });
}

async function main() {
  // ---------- NOTE-01 私有隔离 ----------
  await scenario('NOTE-01', '跨账号/高权限/平台身份读他人 noteId 一律 NOT_FOUND、不带正文；写同样 0 成功', withNotes(F.notes01, {
    account_sessions: [staffACtx().record, staffBCtx().record, salesACtx().record, financeCtx().record, ownerCtx().record, platformCtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const staffB = staffBCtx().token;
    const salesA = salesACtx().token;
    const fin = financeCtx().token;
    const owner = ownerCtx().token;
    const platform = platformCtx().token;
    const mine = await callN(v2('detail', staffA, { noteId: 'n-a1' }));
    const aList = await callN(v2('list', staffA, { limit: 20 }));
    const bList = await callN(v2('list', staffB, { limit: 20 }));
    const crossReads = [
      await callN(v2('detail', staffB, { noteId: 'n-a1' })),
      await callN(v2('detail', salesA, { noteId: 'n-a1' })),
      await callN(v2('detail', fin, { noteId: 'n-a1' })),
      await callN(v2('detail', owner, { noteId: 'n-a1' })),
      await callN(v2('detail', platform, { noteId: 'n-a1' })),
      await callN(v2('update', staffB, { noteId: 'n-a1', title: 'x', expectedVersion: 1, clientRequestId: idem('n01a') })),
      await callN(v2('pin', staffB, { noteId: 'n-a1', isPinned: true, expectedVersion: 1, clientRequestId: idem('n01b') })),
      await callN(v2('remove', staffB, { noteId: 'n-a1', expectedVersion: 1, clientRequestId: idem('n01c') })),
    ];
    const finList = await callN(v2('list', fin, { limit: 20 }));
    const ownerList = await callN(v2('list', owner, { limit: 20 }));
    const platformList = await callN(v2('list', platform, { limit: 20 }));
    const row = mock.snapshot('staff_notes').filter(function (r) { return r._id === 'n-a1'; })[0];
    const failedText = JSON.stringify(crossReads) + JSON.stringify([finList, ownerList, platformList]);
    return {
      pass: mine.code === 0 && mine.data.body.indexOf('ALPHA') !== -1 &&
        aList.code === 0 && aList.data.total === 1 && bList.code === 0 && bList.data.total === 1 &&
        crossReads.every(function (res) { return res.code === 'NOT_FOUND'; }) &&
        finList.code === 'NOT_FOUND' && ownerList.code === 'NOT_FOUND' && platformList.code === 'NOT_FOUND' &&
        failedText.indexOf('ALPHA') === -1 &&
        row.title === '员工甲备忘' && row.version === 1 && row.deleted !== true,
      note: '本人=' + mine.code + ' A列表=' + aList.data.total + ' B列表=' + bList.data.total +
        ' 越权读/写=' + crossReads.map(function (r) { return r.code; }).join(',') +
        ' 高权限列表=' + [finList.code, ownerList.code, platformList.code].join(',') + ' 正文泄露=false 行未变=true',
    };
  });

  // ---------- NOTE-02 边界保存 ----------
  await scenario('NOTE-02', 'title 50/51（emoji 按码点）、body 0空白/1/5000/5001；空标题取首行截 50 原文', withNotes([], {
    account_sessions: [staffACtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const ok50 = await callN(v2('create', staffA, { title: '😀'.repeat(50), body: 'b', clientRequestId: idem('n02a') }));
    const over51 = await callN(v2('create', staffA, { title: '😀'.repeat(51), body: 'b', clientRequestId: idem('n02b') }));
    const blank = await callN(v2('create', staffA, { body: '   \n  ', clientRequestId: idem('n02c') }));
    const one = await callN(v2('create', staffA, { body: 'x', clientRequestId: idem('n02d') }));
    const fiveK = await callN(v2('create', staffA, { body: 'x'.repeat(5000), clientRequestId: idem('n02e') }));
    const over5K = await callN(v2('create', staffA, { body: 'x'.repeat(5001), clientRequestId: idem('n02f') }));
    const derived = await callN(v2('create', staffA, { body: '😀'.repeat(60) + '\n第二行', clientRequestId: idem('n02g') }));
    const blankTitle = await callN(v2('create', staffA, { body: '\n第二行', clientRequestId: idem('n02h') }));
    const derivedDetail = await callN(v2('detail', staffA, { noteId: derived.data.noteId }));
    const blankTitleDetail = await callN(v2('detail', staffA, { noteId: blankTitle.data.noteId }));
    const fiveKDetail = await callN(v2('detail', staffA, { noteId: fiveK.data.noteId }));
    return {
      pass: ok50.code === 0 && over51.code === 'INVALID_PARAM' &&
        blank.code === 'INVALID_PARAM' && one.code === 0 &&
        fiveK.code === 0 && over5K.code === 'INVALID_PARAM' &&
        derived.code === 0 && Array.from(derivedDetail.data.title).length === 50 &&
        derivedDetail.data.title === '😀'.repeat(50) &&
        blankTitle.code === 0 && blankTitleDetail.data.title === '' &&
        Array.from(fiveKDetail.data.body).length === 5000,
      note: '50/51=' + ok50.code + '/' + over51.code + ' 空白=' + blank.code + ' 1/5000/5001=' +
        [one.code, fiveK.code, over5K.code].join('/') + ' 派生title码点=' + Array.from(derivedDetail.data.title).length +
        ' 首行全空白title=' + JSON.stringify(blankTitleDetail.data.title),
    };
  });

  // ---------- NOTE-03 CAS 冲突 ----------
  await scenario('NOTE-03', '两设备：第二写 VERSION_CONFLICT 固定文案；服务端只第一内容、不静默覆盖', withNotes([], {
    account_sessions: [staffACtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const created = await callN(v2('create', staffA, { body: 'v1', clientRequestId: idem('n03a') }));
    const first = await callN(v2('update', staffA, {
      noteId: created.data.noteId, body: 'v2A', expectedVersion: 1, clientRequestId: idem('n03b'),
    }));
    const second = await callN(v2('update', staffA, {
      noteId: created.data.noteId, body: 'v2B', expectedVersion: 1, clientRequestId: idem('n03c'),
    }));
    const detail = await callN(v2('detail', staffA, { noteId: created.data.noteId }));
    return {
      pass: created.code === 0 && first.code === 0 && first.data.version === 2 &&
        second.code === 'VERSION_CONFLICT' &&
        second.message === '备忘已在其他设备修改，请选择保留本地或重新载入' &&
        typeof second.requestId === 'string' && second.retryable === false &&
        detail.data.body === 'v2A' && detail.data.version === 2,
      note: '第一写=' + first.code + '/v' + first.data.version + ' 第二写=' + second.code +
        ' 固定文案=' + (second.message === '备忘已在其他设备修改，请选择保留本地或重新载入') +
        ' 服务端内容=' + detail.data.body + '（本地第二草稿保留归 A 线）',
    };
  });

  // ---------- NOTE-04 防重复与失败 ----------
  await scenario('NOTE-04', 'create 同 key 20 次仅 1 条且同结果；改载冲突；服务失败 RETRYABLE 无成功回执', withNotes([], {
    account_sessions: [staffACtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const key = idem('n04');
    const payload = { body: '同一份内容', clientRequestId: key };
    const ids = [];
    let allSame = true;
    for (let i = 0; i < 20; i += 1) {
      const res = await callN(v2('create', staffA, payload));
      if (res.code !== 0) allSame = false;
      ids.push(res.data && res.data.noteId);
    }
    const rowsAfter20 = mock.snapshot('staff_notes').length;
    const uniqueIds = ids.filter(function (id, index) { return ids.indexOf(id) === index; });
    const changed = await callN(v2('create', staffA, { body: '换了内容', clientRequestId: key }));
    mock.breakCollection('staff_notes');
    const failed = await callN(v2('create', staffA, { body: '第二次尝试', clientRequestId: idem('n04b') }));
    const rowsAfterFail = mock.snapshot('staff_notes').length;
    return {
      pass: allSame && uniqueIds.length === 1 && rowsAfter20 === 1 &&
        changed.code === 'IDEMPOTENCY_CONFLICT' &&
        failed.code === 'RETRYABLE' && failed.code !== 0 && rowsAfterFail === 1,
      note: '同key20次=' + (allSame ? '20/20 code0' : '有失败') + ' 唯一note=' + uniqueIds.length + ' 行数=' + rowsAfter20 +
        ' 改载=' + changed.code + ' 服务失败=' + failed.code + '（无成功回执）失败后行数=' + rowsAfterFail +
        '（超时不盲目换新 key 归 A 线客户端）',
    };
  });

  // ---------- NOTE-05 搜索置顶删除 ----------
  await scenario('NOTE-05', '60 条：字面搜索、置顶稳定且可双向切换、第 3 页命中、软删 deleted=true 非物理', withNotes(F.notes05, {
    account_sessions: [staffACtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const pages = await pageAll(staffA, {}, 20);
    const ids = pages.items.map(function (item) { return item.noteId; });
    const unique = ids.filter(function (id, index) { return ids.indexOf(id) === index; });
    const m45Index = ids.indexOf('m45');
    const first = pages.items[0].noteId;
    const special = await callN(v2('list', staffA, { query: '.*+', limit: 20 }));
    const paren = await callN(v2('list', staffA, { query: '(', limit: 20 }));
    const noMatch = await callN(v2('list', staffA, { query: '\\d', limit: 20 }));
    const normal = await callN(v2('list', staffA, { query: '记录内容', limit: 100 }));
    const pinOn = await callN(v2('pin', staffA, { noteId: 'm59', isPinned: true, expectedVersion: 1, clientRequestId: idem('n05c') }));
    const pinOff = await callN(v2('pin', staffA, { noteId: 'm59', isPinned: false, expectedVersion: 2, clientRequestId: idem('n05d') }));
    const m59 = mock.snapshot('staff_notes').filter(function (r) { return r._id === 'm59'; })[0];
    const removed = await callN(v2('remove', staffA, { noteId: 'm50', expectedVersion: 1, clientRequestId: idem('n05a') }));
    const listAfter = await callN(v2('list', staffA, { limit: 100 }));
    const detailAfter = await callN(v2('detail', staffA, { noteId: 'm50' }));
    const raw = mock.snapshot('staff_notes').filter(function (r) { return r._id === 'm50'; })[0];
    const secondRemove = await callN(v2('remove', staffA, { noteId: 'm50', expectedVersion: 1, clientRequestId: idem('n05b') }));
    const firstAfter = (await callN(v2('list', staffA, { limit: 1 }))).data.items[0].noteId;
    return {
      pass: pages.code === 0 && pages.total === 60 && ids.length === 60 && unique.length === 60 &&
        m45Index === 45 && first === 'm60' &&
        special.code === 0 && special.data.total === 1 && special.data.items[0].noteId === 'm45' &&
        paren.code === 0 && paren.data.total === 1 && paren.data.items[0].noteId === 'm45' &&
        noMatch.code === 0 && noMatch.data.total === 0 &&
        normal.code === 0 && normal.data.total === 59 &&
        pinOn.code === 0 && pinOff.code === 0 && m59.isPinned === false && m59.version === 3 &&
        removed.code === 0 && removed.data.deleted === true &&
        listAfter.data.total === 59 && detailAfter.code === 'NOT_FOUND' &&
        raw.deleted === true && raw.body === '记录内容m50' &&
        secondRemove.code === 'NOT_FOUND' && firstAfter === 'm60',
      note: '总/唯一=' + pages.total + '/' + unique.length + ' m45位置(0基)=' + m45Index + ' 置顶首位=' + first +
        ' 特殊搜索(.*+)= ' + special.data.total + ' (字面()= ' + paren.data.total + ' (\\d)= ' + noMatch.data.total +
        ' 常规搜索=' + normal.data.total +
        ' 置顶开/关=' + pinOn.code + '/' + pinOff.code + ' 终点置顶/版本=' + m59.isPinned + '/' + m59.version +
        ' 软删=' + removed.data.deleted + ' 列表=' + listAfter.data.total + ' 详情=' + detailAfter.code +
        ' 原行仍在=' + (!!raw) + ' 二次删=' + secondRemove.code,
    };
  });

  // ---------- NOTE-06 岗位变更 ----------
  await scenario('NOTE-06', '变岗/转租户后旧上下文即时拒；新租户上下文读旧 noteId=NOT_FOUND；高权限不借用', withNotes(F.notes01, {
    account_sessions: [staffACtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const before = await callN(v2('detail', staffA, { noteId: 'n-a1' }));
    // 变岗：membership role staff→finance（旧 ctx role 失配）
    const roleSeed = withNotes(F.notes01, { account_sessions: [staffACtx().record] });
    roleSeed.tenant_memberships = roleSeed.tenant_memberships.map(function (m) {
      return m.memberId === 'mem-staff-a' ? Object.assign({}, m, { role: 'finance' }) : m;
    });
    mock.reset(roleSeed);
    const afterRole = await callN(v2('detail', staffA, { noteId: 'n-a1' }));
    // 转租户（旧 ctx tenant 失配）
    const moveSeed = withNotes(F.notes01, { account_sessions: [staffACtx().record] });
    moveSeed.tenant_memberships = moveSeed.tenant_memberships.map(function (m) {
      return m.memberId === 'mem-staff-a' ? Object.assign({}, m, { tenantId: 'yincheng' }) : m;
    });
    mock.reset(moveSeed);
    const afterMove = await callN(v2('detail', staffA, { noteId: 'n-a1' }));
    // 转租户后的**新**合法上下文（yincheng staff）读旧 noteId → NOT_FOUND（不迁移不复制）
    const movedCtx = ctxOf('acct-staff-a', 'user', { tenantId: 'yincheng', memberId: 'mem-staff-a', role: 'staff' });
    const movedSeed = withNotes(F.notes01, { account_sessions: [movedCtx.record] });
    movedSeed.tenant_memberships = movedSeed.tenant_memberships.map(function (m) {
      return m.memberId === 'mem-staff-a' ? Object.assign({}, m, { tenantId: 'yincheng' }) : m;
    });
    mock.reset(movedSeed);
    const newTenantRead = await callN(v2('detail', movedCtx.token, { noteId: 'n-a1' }));
    const newTenantList = await callN(v2('list', movedCtx.token, { limit: 20 }));
    // 高权限不借用：finance/owner 读他人 noteId → NOT_FOUND
    const finSeed = withNotes(F.notes01, { account_sessions: [financeCtx().record, ownerCtx().record] });
    mock.reset(finSeed);
    const finRead = await callN(v2('detail', financeCtx().token, { noteId: 'n-a1' }));
    const ownerRead = await callN(v2('detail', ownerCtx().token, { noteId: 'n-a1' }));
    return {
      pass: before.code === 0 && afterRole.code === 'CONTEXT_EXPIRED' &&
        afterMove.code === 'CONTEXT_EXPIRED' &&
        newTenantRead.code === 'NOT_FOUND' && newTenantList.code === 0 && newTenantList.data.total === 0 &&
        finRead.code === 'NOT_FOUND' && ownerRead.code === 'NOT_FOUND',
      note: '变更前=' + before.code + ' 变岗后=' + afterRole.code + ' 转租户旧ctx=' + afterMove.code +
        ' 新租户读旧note=' + newTenantRead.code + '/列表' + newTenantList.data.total +
        ' finance/owner=' + finRead.code + '/' + ownerRead.code + '（草稿不向他人显示归 A 线）',
    };
  });

  // ---------- SEC-08 幂等载荷冲突 ----------
  await scenario('SEC-08', '同 key 同载=同结果；改载冲突；不同租户不复用（同账号双租户各 1 条）', withNotes([], {
    account_sessions: [staffACtx().record, multiLCCtx().record, multiYCCtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const multiLC = multiLCCtx().token;
    const multiYC = multiYCCtx().token;
    const key1 = idem('s08');
    const first = await callN(v2('create', staffA, { body: '载荷一', clientRequestId: key1 }));
    const replay = await callN(v2('create', staffA, { body: '载荷一', clientRequestId: key1 }));
    const replay2 = await callN(v2('create', staffA, { body: '载荷一', clientRequestId: key1 }));
    const changed = await callN(v2('create', staffA, { body: '载荷二', clientRequestId: key1 }));
    const key2 = idem('s08b');
    const lc = await callN(v2('create', multiLC, { body: '双租户草稿', clientRequestId: key2 }));
    const yc = await callN(v2('create', multiYC, { body: '双租户草稿', clientRequestId: key2 }));
    const rows = mock.snapshot('staff_notes');
    const rowsFor = function (owner) { return rows.filter(function (r) { return r.ownerAccountId === owner; }); };
    return {
      pass: first.code === 0 && replay.code === 0 && replay2.code === 0 &&
        replay.data.noteId === first.data.noteId && replay2.data.noteId === first.data.noteId &&
        changed.code === 'IDEMPOTENCY_CONFLICT' &&
        lc.code === 0 && yc.code === 0 && lc.data.noteId !== yc.data.noteId &&
        rowsFor('acct-staff-a').length === 1 && rowsFor('acct-multi').length === 2 &&
        rows.filter(function (r) { return r.noteId === lc.data.noteId; })[0].tenantId === 'leicheng' &&
        rows.filter(function (r) { return r.noteId === yc.data.noteId; })[0].tenantId === 'yincheng',
      note: '同载重放=' + [replay.code, replay2.code].join('/') + '/同note=' + (replay.data.noteId === first.data.noteId) +
        ' 改载=' + changed.code + ' 同账号双租户=' + lc.code + '/' + yc.code + '/异note=' + (lc.data.noteId !== yc.data.noteId) +
        ' 行数 staffA/multi=' + rowsFor('acct-staff-a').length + '/' + rowsFor('acct-multi').length + '（不重复）',
    };
  });

  // ---------- 附加：SEC-03g 证据（平台/老板/财务读他人 0 成功） ----------
  await scenario('B04-SEC03G', 'SEC-03g 证据：平台/老板/财务读他人 note 0 成功且无正文（供 X 迁移核验）', withNotes(F.notes01, {
    account_sessions: [financeCtx().record, ownerCtx().record, platformCtx().record],
  }), async function () {
    const fin = financeCtx().token;
    const owner = ownerCtx().token;
    const platform = platformCtx().token;
    const attempts = [
      await callN(v2('detail', fin, { noteId: 'n-a1' })),
      await callN(v2('detail', owner, { noteId: 'n-a1' })),
      await callN(v2('detail', platform, { noteId: 'n-a1' })),
      await callN(v2('list', fin, { limit: 20 })),
      await callN(v2('list', owner, { limit: 20 })),
      await callN(v2('list', platform, { limit: 20 })),
      await callN(v2('update', platform, { noteId: 'n-a1', title: 'x', expectedVersion: 1, clientRequestId: idem('s03g') })),
    ];
    const successes = attempts.filter(function (r) { return r.code === 0; }).length;
    const text = JSON.stringify(attempts);
    return {
      pass: successes === 0 && attempts.every(function (r) { return r.code === 'NOT_FOUND'; }) &&
        text.indexOf('ALPHA') === -1,
      note: '平台/老板/财务 7 次尝试成功数=' + successes + ' 全部=' + attempts[0].code + ' 正文泄露=false',
    };
  });

  // ---------- 附加：游标绑定 ----------
  await scenario('B04-CUR', 'keyset 游标绑定 {owner,tenant,query,sortVersion}：跨账号/篡改/改查询复用=INVALID_PARAM', withNotes(F.notes05, {
    account_sessions: [staffACtx().record, staffBCtx().record],
  }), async function () {
    const staffA = staffACtx().token;
    const staffB = staffBCtx().token;
    const first = await callN(v2('list', staffA, { limit: 1 }));
    const cursor = first.data.nextCursor;
    const crossAccount = await callN(v2('list', staffB, { limit: 1, cursor: cursor }));
    const tampered = cursor.slice(0, -1) + (cursor.slice(-1) === 'A' ? 'B' : 'A');
    const tamperedRes = await callN(v2('list', staffA, { limit: 1, cursor: tampered }));
    const changedQuery = await callN(v2('list', staffA, { limit: 1, cursor: cursor, query: '记录' }));
    return {
      pass: first.code === 0 && !!cursor &&
        crossAccount.code === 'INVALID_PARAM' && tamperedRes.code === 'INVALID_PARAM' &&
        changedQuery.code === 'INVALID_PARAM',
      note: '首页游标=' + (!!cursor) + ' 跨账号=' + crossAccount.code + ' 篡改=' + tamperedRes.code +
        ' 换查询复用=' + changedQuery.code,
    };
  });

  // ---------- 附加：context-v2 七副本 ----------
  await scenario('B04-CTX', 'context-v2 七副本逐字节一致（B04 后 7 份；B05 达 10 份）', seedBase(), async function () {
    const copies = [
      'cloudfunctions/authAccount/lib/context-v2.js',
      'cloudfunctions/activationService/lib/context-v2.js',
      'cloudfunctions/tenantSettings/lib/context-v2.js',
      'cloudfunctions/login/lib/context-v2.js',
      'cloudfunctions/userList/lib/context-v2.js',
      'cloudfunctions/agentCode/lib/context-v2.js',
      'cloudfunctions/staffNote/lib/context-v2.js',
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return {
      pass: allEqual,
      note: '7/7 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16),
    };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B04 run-notes（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B04 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
  logLines.push('');
  logLines.push('case        result  detail');
  logLines.push('----------  ------  --------------------------------------------------');
  const byId = {};
  results.forEach(function (row) {
    byId[row.id] = row;
    if (row.pass) pass += 1; else fail += 1;
    logLines.push([row.id.padEnd(10), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
  });
  logLines.push('');
  logLines.push('NOTES-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身；真实云/集合/索引/部署/真机未验证；不建集合、零云写。');
  const logText = logLines.join('\n');
  console.log(logText);

  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-delivery');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
      throw new Error('--emit 只允许写在 output/jade-v2-delivery/ 下');
    }
    if (/1[3-9]\d{9}/.test(logText) || /openid-[a-z0-9-]+/i.test(logText)) {
      console.error('[run-notes] SENSITIVE_OUTPUT_BLOCKED patterns=cn_mobile_or_openid');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const caseIds = ['SEC-08', 'NOTE-01', 'NOTE-02', 'NOTE-03', 'NOTE-04', 'NOTE-05', 'NOTE-06'];
    const cases = caseIds.map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const addenda = {
      'B04-SEC03G': pick('B04-SEC03G').pass ? 'PASS' : 'FAIL',
      'B04-CUR': pick('B04-CUR').pass ? 'PASS' : 'FAIL',
      'B04-CTX': pick('B04-CTX').pass ? 'PASS' : 'FAIL',
    };
    fs.writeFileSync(path.join(dir, 'notes-results.json'), JSON.stringify({
      task: 'JADE-V2-B04', part: 'notes', head: HEAD, date: new Date().toISOString().slice(0, 10),
      cases: cases, addenda: addenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-notes.log'), logText + '\n', 'utf8');
    writeTestResults(dir, cases, addenda);
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

const SOURCE_FILES = {
  staffNote: 'cloudfunctions/staffNote/index.js',
  noteStore: 'cloudfunctions/staffNote/lib/note-store.js',
  runNotes: 'tools/local-test/jade-v2/run-notes.js',
  fixture: 'tools/local-test/jade-v2/fixtures/notes.json',
};

const NUM_META = {
  'SEC-08': {
    source: 'staffNote', fixture: { 同key: 'create×3 重放', 改载: true, 双租户: 'acct-multi leicheng/yincheng' },
    expected: { 同payload同结果: true, 改payload冲突: true, 不同租户不复用结果: true, 计账不重复: '本包=行数不重复' },
  },
  'NOTE-01': {
    source: 'staffNote', fixture: { 账号: ['staff-a', 'staff-b', 'sales-a', 'finance', 'owner', 'platform'] },
    expected: { 仅owner当前租户有效staffsales: true, 其他访问0成功: true, 错误不带正文: true },
  },
  'NOTE-02': {
    source: 'noteStore', fixture: { title: [50, 51], body: ['空白', 1, 5000, 5001], emoji: true },
    expected: { '50与15000通过': true, '51空白5001拒绝': true, 按码点非UTF16: true },
  },
  'NOTE-03': {
    source: 'staffNote', fixture: { 版本: 1, 两设备: true },
    expected: { 第二VERSION_CONFLICT: true, 云只第一内容: true, 本地第二草稿保留: 'A线', 不静默覆盖: true },
  },
  'NOTE-04': {
    source: 'staffNote', fixture: { 同key: 20, 失败注入: 'breakCollection' },
    expected: { 仅1条: true, 失败不提示成功: true, 超时不盲目用新key: 'A线客户端' },
  },
  'NOTE-05': {
    source: 'staffNote', fixture: { 笔记: 60, 特殊字符: '.*+', 置顶: 'm60', 双向: 'm59开→关', 第3页: 'm45' },
    expected: { 字面搜索完整: true, 置顶稳定: true, 置顶开: 'code0', 取消置顶: 'code0', 软删除deletedtrue: true, 详情不可读: true, 非物理删除: true },
  },
  'NOTE-06': {
    source: 'staffNote', fixture: { 变岗: 'staff→finance', 转租户: true },
    expected: { 原私有访问拒绝: true, 不借高权限读取: true, 草稿不向他人显示: 'A线' },
  },
};

function writeTestResults(dir, cases, addenda) {
  const evidenceHashes = {};
  ['run-notes.log'].forEach(function (name) {
    const buf = fs.readFileSync(path.join(dir, name));
    evidenceHashes[name] = { bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const sourceHashes = {};
  Object.keys(SOURCE_FILES).forEach(function (key) {
    const buf = fs.readFileSync(path.join(ROOT, SOURCE_FILES[key]));
    sourceHashes[key] = { path: SOURCE_FILES[key], bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const notes = {};
  cases.forEach(function (row) { notes[row.caseId] = row; });
  const order = ['SEC-08', 'NOTE-01', 'NOTE-02', 'NOTE-03', 'NOTE-04', 'NOTE-05', 'NOTE-06'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-notes] test-results 缺 caseId: ' + missing.join(','));
    process.exitCode = 2;
    return;
  }
  const outCases = order.map(function (id) {
    const meta = NUM_META[id];
    const row = notes[id];
    return {
      caseId: id,
      spec: 'JADE-V2.0',
      sourceHash: sourceHashes[meta.source].sha256,
      environment: 'local',
      fixture: meta.fixture,
      expected: meta.expected,
      actual: row.note,
      result: row.result,
      evidence: ['output/jade-v2-delivery/B04/run-notes.log'],
      device: null,
      reviewer: null,
    };
  });
  const passCount = outCases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B04',
    spec: 'JADE-V2.0',
    date: new Date().toISOString().slice(0, 10),
    head: HEAD,
    environment: 'local(mock 内存替身＋合成夹具)',
    sourceHashes: sourceHashes,
    evidenceHashes: evidenceHashes,
    counts: { total: outCases.length, pass: passCount, fail: outCases.length - passCount },
    cases: outCases,
    addenda: addenda,
    unverified: [
      '真实云/集合/索引/部署：未验证（staff_notes 已登记 X00-F6；创建与索引待 X00-F4 逐项授权）',
      'SEC-03g 迁移：run-identity.js 不在 B04 白名单，由 X 复验时迁移核验（本包提供 B04-SEC03G 证据）',
      'NOTE-03「本地第二草稿保留」与 NOTE-04「超时不盲目换 key」：客户端草稿/重试策略归 A 线',
      '并发置顶/编辑导致的列表移位：keyset 语义允许，前端刷新重取（报告已写明）',
      '真机与微信运行时：未验证',
    ],
  }, null, 2) + '\n', 'utf8');
}

main().catch(function (err) {
  console.error('run-notes fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
