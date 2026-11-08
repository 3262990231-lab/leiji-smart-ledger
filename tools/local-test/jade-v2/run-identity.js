/**
 * JADE-V2-B01 身份底座离线用例运行器（SEC-03 / AUTH-06）。
 *
 * 覆盖：
 *   · SEC-03a 伪造身份声明（role/tenantId/ownerId/platform…）全部 INVALID_PARAM；
 *   · SEC-03b/03c 合法 user(staff)/owner 上下文的 role/capabilities/tenant/defaultRequestUnit；
 *   · SEC-03d 失效矩阵（过期/撤销/authVersion/停用成员/角色变化/停用账号/撤销资格/未知/坏格式）→ CONTEXT_EXPIRED；
 *   · SEC-03e 参数矩阵 → INVALID_PARAM；
 *   · SEC-03f 静态子句：原后台操作未删除、app.json 对 X00 冻结链（基线＋修正案）一致、无新增超管页；
 *   · SEC-03g 平台/财务/老板读他人 note → 0 成功＋NOT_FOUND＋无正文（B04 实现；X 迁移闭环，2026-10-10）；
 *   · AUTH-06 迁移干跑：零写入、逐冲突、不猜合并、总映射对齐、可回退、全掩码；
 *   · 设计实测：PBKDF2-HMAC-SHA256 100k/600k 冷/热耗时（回执 D2）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-identity.js
 *   node tools/local-test/jade-v2/run-identity.js --emit output/jade-v2-delivery/B01
 *   （--emit 只在仓库 output/jade-v2-delivery/ 下写 test-results.json 与 run-identity.log）
 *
 * LIMIT: 内存替身 + 合成夹具；不代表真实云、短信、部署或真机证据。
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
const authAccount = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'context-v2.js'));
const accountMap = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'account-map.js'));
const dryrun = require(path.join(ROOT, 'tools', 'jade-v2-migration-dryrun.js'));

const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'accounts.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B01.json'), 'utf8'
)).head;

function sha256File(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');
}

let sessionSeq = 0;

/** 由合成夹具构造 mock 种子；sessions 为本次场景的上下文记录。 */
function seedWith(sessions) {
  const id = FIXTURE.identity;
  return {
    accounts: id.accounts.map(function (row) { return Object.assign({ _id: row.accountId }, row); }),
    tenant_memberships: id.tenant_memberships.map(function (row) { return Object.assign({ _id: row.memberId }, row); }),
    owner_entitlements: id.owner_entitlements.map(function (row) {
      return Object.assign({ _id: 'ent-' + row.accountId + '-' + row.tenantId }, row);
    }),
    tenant_settings: id.tenant_settings.map(function (row) { return Object.assign({ _id: row.tenantId }, row); }),
    account_sessions: sessions || [],
  };
}

/** 用 context-v2（唯一签发实现）生成上下文；token 明文只在本进程内传递，绝不打印。 */
function makeContext(spec) {
  const built = contextV2.buildContextRecord(spec);
  sessionSeq += 1;
  return { token: built.token, record: Object.assign({ _id: 'sess-' + sessionSeq }, built.record) };
}

function call(event) {
  return authAccount.main(event);
}

const results = [];

function record(id, desc, verdict) {
  results.push({
    id: id,
    desc: desc,
    pass: !!(verdict && verdict.pass),
    blocked: !!(verdict && verdict.blocked),
    note: (verdict && verdict.note) || '',
  });
}

async function scenario(id, desc, fn) {
  let verdict;
  try {
    verdict = await fn();
  } catch (err) {
    verdict = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  record(id, desc, verdict);
}

/** 回执 D2：PBKDF2-HMAC-SHA256 冷/热实测（同机、同进程：首次调用＝冷，第二次＝热）。 */
function measurePbkdf2(iterations) {
  const salt = Buffer.alloc(16, 7);
  const t0 = process.hrtime.bigint();
  crypto.pbkdf2Sync('jade-v2-benchmark-password', salt, iterations, 32, 'sha256');
  const coldMs = Number(process.hrtime.bigint() - t0) / 1e6;
  const t1 = process.hrtime.bigint();
  crypto.pbkdf2Sync('jade-v2-benchmark-password', salt, iterations, 32, 'sha256');
  const warmMs = Number(process.hrtime.bigint() - t1) / 1e6;
  return { iterations: iterations, coldMs: Math.round(coldMs * 10) / 10, warmMs: Math.round(warmMs * 10) / 10 };
}

async function main() {
  // ---------- SEC-03a 伪造身份声明 ----------
  await scenario('SEC-03a', '伪造身份声明全部 INVALID_PARAM', async function () {
    const now = Date.now();
    const ctx = makeContext({
      accountId: 'acct-user-a', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-a-1', role: 'staff', authVersion: 3, now: now,
    });
    mock.reset(seedWith([ctx.record]));
    const fields = authAccount._test.constants.reservedFields;
    const codes = [];
    for (let i = 0; i < fields.length; i += 1) {
      const event = { schemaVersion: 2, action: 'getContext', contextToken: ctx.token };
      event[fields[i]] = 'forged';
      codes.push((await call(event)).code);
    }
    const allRejected = codes.every(function (code) { return code === 'INVALID_PARAM'; });
    return { pass: allRejected, note: fields.length + ' 个字段 → ' + codes.join(',') };
  });

  // ---------- SEC-03b 合法 staff 上下文 ----------
  await scenario('SEC-03b', '合法 staff 上下文返回 role/capabilities/tenant/defaultRequestUnit', async function () {
    const now = Date.now();
    const ctx = makeContext({
      accountId: 'acct-user-a', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-a-1', role: 'staff', authVersion: 3, now: now,
    });
    mock.reset(seedWith([ctx.record]));
    const res = await call({ schemaVersion: 2, action: 'getContext', contextToken: ctx.token });
    const d = res.data || {};
    const caps = d.capabilities || [];
    return {
      pass: res.code === 0 && d.schemaVersion === 2 && d.identity === 'user' && d.role === 'staff' &&
        d.contextVersion === 3 && d.tenant && d.tenant.tenantId === 'leicheng' &&
        d.tenant.memberId === 'mem-a-1' && d.defaultRequestUnit === 'yuan' &&
        caps.indexOf('orders.handle') !== -1 && caps.indexOf('ledger') === -1 && caps.indexOf('role.change') === -1,
      note: 'code=' + res.code + ' role=' + d.role + ' caps=' + caps.join(',') +
        ' unit=' + d.defaultRequestUnit + ' contextVersion=' + d.contextVersion,
    };
  });

  // ---------- SEC-03c 合法 owner 上下文 ----------
  await scenario('SEC-03c', '合法 owner 上下文返回 role=admin 与老板能力表（仍非超管）', async function () {
    const now = Date.now();
    const ctx = makeContext({
      accountId: 'acct-owner-a', identity: 'owner', tenantId: 'leicheng', authVersion: 5, now: now,
    });
    mock.reset(seedWith([ctx.record]));
    const res = await call({ schemaVersion: 2, action: 'getContext', contextToken: ctx.token });
    const d = res.data || {};
    const caps = d.capabilities || [];
    return {
      pass: res.code === 0 && d.identity === 'owner' && d.role === 'admin' &&
        d.tenant && d.tenant.tenantId === 'leicheng' && d.tenant.memberId === null &&
        d.defaultRequestUnit === 'yuan' &&
        caps.indexOf('role.change') !== -1 && caps.indexOf('members.assign') !== -1,
      note: 'code=' + res.code + ' role=' + d.role + ' caps=' + caps.join(',') + ' unit=' + d.defaultRequestUnit,
    };
  });

  // ---------- SEC-03d 失效矩阵 ----------
  await scenario('SEC-03d', '失效矩阵统一 CONTEXT_EXPIRED（含 authVersion 复核）', async function () {
    const now = Date.now();
    const expired = makeContext({
      accountId: 'acct-user-a', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-a-1', role: 'staff', authVersion: 3, now: now - 20 * 60 * 1000,
    });
    const revoked = makeContext({
      accountId: 'acct-user-a', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-a-1', role: 'staff', authVersion: 3, now: now,
    });
    revoked.record.revokedAt = now;
    const staleVersion = makeContext({
      accountId: 'acct-stale-version', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-stale-1', role: 'sales', authVersion: 8, now: now,
    });
    const offMember = makeContext({
      accountId: 'acct-disabled', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-off-1', role: 'user', authVersion: 2, now: now,
    });
    const roleChanged = makeContext({
      accountId: 'acct-user-a', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-a-1', role: 'sales', authVersion: 3, now: now,
    });
    const offAccount = makeContext({
      accountId: 'acct-disabled', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-off-1', role: 'user', authVersion: 2, now: now,
    });
    const revokedEntitlement = makeContext({
      accountId: 'acct-owner-a', identity: 'owner', tenantId: 'leicheng', authVersion: 5, now: now,
    });
    const seed = seedWith([
      expired.record, revoked.record, staleVersion.record, offMember.record,
      roleChanged.record, offAccount.record, revokedEntitlement.record,
    ]);
    seed.owner_entitlements = seed.owner_entitlements.map(function (row) {
      return row.accountId === 'acct-owner-a' ? Object.assign({}, row, { state: 'revoked' }) : row;
    });
    mock.reset(seed);
    const probes = [
      ['expired', expired.token],
      ['revoked', revoked.token],
      ['staleVersion', staleVersion.token],
      ['offMember', offMember.token],
      ['roleChanged', roleChanged.token],
      ['offAccount', offAccount.token],
      ['revokedEntitlement', revokedEntitlement.token],
      ['unknown', contextV2.randomToken(32)],
      ['malformed', 'not-a-valid-token!'],
    ];
    const codes = {};
    for (let i = 0; i < probes.length; i += 1) {
      codes[probes[i][0]] = (await call({
        schemaVersion: 2, action: 'getContext', contextToken: probes[i][1],
      })).code;
    }
    const allExpired = Object.keys(codes).every(function (key) { return codes[key] === 'CONTEXT_EXPIRED'; });
    return { pass: allExpired, note: JSON.stringify(codes) };
  });

  // ---------- SEC-03e 参数矩阵 ----------
  await scenario('SEC-03e', '参数矩阵（缺 token/空串/非字符串/schemaVersion/action/空事件）→ INVALID_PARAM', async function () {
    const now = Date.now();
    const ctx = makeContext({
      accountId: 'acct-user-a', identity: 'user', tenantId: 'leicheng',
      memberId: 'mem-a-1', role: 'staff', authVersion: 3, now: now,
    });
    mock.reset(seedWith([ctx.record]));
    const events = [
      { schemaVersion: 2, action: 'getContext' },
      { schemaVersion: 2, action: 'getContext', contextToken: '' },
      { schemaVersion: 2, action: 'getContext', contextToken: 12345 },
      { schemaVersion: 1, action: 'getContext', contextToken: ctx.token },
      { schemaVersion: '2', action: 'getContext', contextToken: ctx.token },
      { schemaVersion: 2, action: 'otherAction', contextToken: ctx.token },
      null,
    ];
    const codes = [];
    for (let i = 0; i < events.length; i += 1) codes.push((await call(events[i])).code);
    return { pass: codes.every(function (code) { return code === 'INVALID_PARAM'; }), note: codes.join(',') };
  });

  // ---------- SEC-03f 静态子句 ----------
  await scenario('SEC-03f', '静态：原后台操作未删除；无新增空超管页；app.json 对 X00 冻结链一致', async function () {
    const legacy = {
      'cloudfunctions/userList/index.js': ['setRole', 'setStore', 'setActive', 'settleDebt', 'unlockDebt', 'deleteUser', 'confirmRecord'],
      'cloudfunctions/agentCode/index.js': ['resolve', 'bind', 'requestChange', 'acceptChange', 'issue', 'renew', 'disable'],
      'cloudfunctions/oilRequest/index.js': ['updateStatus', 'updateOrder', 'stats', 'listMine'],
      'cloudfunctions/ledgerList/index.js': ['addManual', 'updateManual', 'confirmManual', 'remove', 'overview'],
    };
    const missing = [];
    Object.keys(legacy).forEach(function (file) {
      const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
      legacy[file].forEach(function (action) {
        if (text.indexOf("'" + action + "'") === -1) missing.push(file + ':' + action);
      });
    });
    const appJsonPath = path.join(ROOT, 'app.json');
    const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
    const routes = appJson.pages || [];
    const platformRoutes = routes.filter(function (route) { return /platform|superadmin|platadmin/i.test(route); });
    const baseline = JSON.parse(fs.readFileSync(
      path.join(ROOT, 'output', 'jade-v2-spec', 'baseline.json'), 'utf8'
    ));
    const entry = (baseline.protected || []).filter(function (row) { return /\/app\.json$/.test(row.path); })[0];
    const currentHash = crypto.createHash('sha256').update(fs.readFileSync(appJsonPath)).digest('hex');
    // X 迁移（2026-10-10）：A02 白名单内新增 7 个账号路由后，app.json 冻结走 X00 修正案链
    // （旧哈希→新哈希→完整路由表）；无修正案时回退 X00 原始基线哈希比对。
    // X 迁移（2026-10-10）：app.json 冻结改为修正案链（amendment-01…N 逐环旧→新哈希，末环路由全表比对）。
    const amendmentDir = path.join(ROOT, 'output', 'jade-v2-delivery', 'X00');
    const amendmentFiles = fs.existsSync(amendmentDir)
      ? fs.readdirSync(amendmentDir).filter(function (f) { return /^baseline-appjson-amendment-\d+\.json$/.test(f); })
          .sort(function (a, b) { return parseInt(a.match(/(\d+)/)[1], 10) - parseInt(b.match(/(\d+)/)[1], 10); })
      : [];
    let hashMatch = false;
    let freezeNote = '';
    if (amendmentFiles.length) {
      let expectOld = entry ? entry.sha256 : null;
      let chainOk = true;
      let routesOk = false;
      amendmentFiles.forEach(function (file) {
        const amendment = JSON.parse(fs.readFileSync(path.join(amendmentDir, file), 'utf8'));
        if (!amendment.chain || !amendment.chain.old || amendment.chain.old.sha256 !== expectOld) chainOk = false;
        expectOld = amendment.chain && amendment.chain.new ? amendment.chain.new.sha256 : null;
        routesOk = Array.isArray(amendment.routes) && JSON.stringify(amendment.routes) === JSON.stringify(routes);
      });
      const newOk = expectOld === currentHash;
      hashMatch = chainOk && newOk && routesOk;
      freezeNote = ' 修正案=' + amendmentFiles.length + ' 链=' + chainOk + '/new=' + newOk + '/routes=' + routesOk;
    } else {
      hashMatch = !!entry && entry.sha256 === currentHash;
    }
    return {
      pass: missing.length === 0 && platformRoutes.length === 0 && hashMatch,
      note: '缺动作=' + (missing.join(',') || '无') + ' 超管路由=' + platformRoutes.length +
        ' app.json基线匹配=' + hashMatch + ' 路由数=' + routes.length + freezeNote,
    };
  });

  // ---------- SEC-03g（B04 已交回；X 迁移 2026-10-10）：平台/高权限身份读他人 note 0 成功 ----------
  await scenario('SEC-03g', '平台/财务/老板身份读他人 private note：0 成功、NOT_FOUND、无正文泄露', async function () {
    const notesFixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'notes.json'), 'utf8'));
    const staffNote = require(path.join(ROOT, 'cloudfunctions', 'staffNote', 'index.js'));
    const noteContextV2 = require(path.join(ROOT, 'cloudfunctions', 'staffNote', 'lib', 'context-v2.js'));
    function acct(accountId) {
      return (notesFixture.identities.accounts || []).filter(function (row) { return row.accountId === accountId; })[0] || {};
    }
    function buildCtx(accountId, opts) {
      const o = opts || {};
      const built = noteContextV2.buildContextRecord({
        accountId: accountId,
        identity: o.identity || 'user',
        tenantId: o.tenantId === undefined ? 'leicheng' : o.tenantId,
        memberId: o.memberId === undefined ? null : o.memberId,
        role: o.role === undefined ? null : o.role,
        authVersion: o.authVersion === undefined ? acct(accountId).authVersion : o.authVersion,
        now: Date.now(),
      });
      return { token: built.token, record: Object.assign({ _id: 'sec03g-' + accountId }, built.record) };
    }
    const finance = buildCtx('acct-finance-a', { memberId: 'mem-finance-a', role: 'finance' });
    const owner = buildCtx('acct-owner-a', { identity: 'owner' });
    const platform = buildCtx('acct-platform-u', { memberId: 'mem-platform-u', role: 'user' });
    const seed = {
      accounts: (notesFixture.identities.accounts || []).map(function (row) { return Object.assign({ _id: row.accountId }, row); }),
      tenant_memberships: (notesFixture.identities.memberships || []).map(function (row) { return Object.assign({ _id: row.memberId }, row); }),
      owner_entitlements: (notesFixture.identities.entitlements || []).map(function (row) { return Object.assign({ _id: 'ent-' + row.accountId + '-' + row.tenantId }, row); }),
      account_sessions: [finance.record, owner.record, platform.record],
      request_keys: [],
      staff_notes: [{
        _id: 'sec03g-note', noteId: 'sec03g-note', tenantId: 'leicheng', ownerAccountId: 'acct-staff-a',
        title: 'SEC03G-TITLE', body: 'SENTINEL-BODY-03G', isPinned: false, version: 1, deleted: false,
        clientRequestId: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      }],
    };
    mock.reset(seed);
    function v2(action, token, extra) {
      return Object.assign({ schemaVersion: 2, action: action, contextToken: token }, extra || {});
    }
    const reads = [
      await staffNote.main(v2('detail', finance.token, { noteId: 'sec03g-note' })),
      await staffNote.main(v2('detail', owner.token, { noteId: 'sec03g-note' })),
      await staffNote.main(v2('detail', platform.token, { noteId: 'sec03g-note' })),
      await staffNote.main(v2('list', finance.token, { limit: 20 })),
      await staffNote.main(v2('list', owner.token, { limit: 20 })),
      await staffNote.main(v2('list', platform.token, { limit: 20 })),
    ];
    const blob = JSON.stringify(reads);
    const successCount = reads.filter(function (r) { return r.code === 0; }).length;
    const allNotFound = reads.every(function (r) { return r.code === 'NOT_FOUND'; });
    const noLeak = blob.indexOf('SENTINEL-BODY-03G') === -1 && blob.indexOf('SEC03G-TITLE') === -1;
    return {
      pass: successCount === 0 && allNotFound && noLeak,
      note: '成功数=' + successCount + ' codes=' + reads.map(function (r) { return r.code; }).join(',') + ' 正文泄露=' + !noLeak,
    };
  });

  // ---------- AUTH-06a 干跑计划不变量 ----------
  await scenario('AUTH-06a', '干跑计划：计数对齐/逐冲突/掩码/不合并/零写入', async function () {
    const plan = accountMap.buildDryRunPlan(FIXTURE.legacy.users, FIXTURE.legacy.credentialConflicts);
    const serialized = JSON.stringify(plan);
    const masked = serialized.indexOf('fixture-openid') === -1 && serialized.indexOf('1380000000') === -1;
    const dup = plan.duplicatePhoneGroups[0] || { memberRefs: [] };
    return {
      pass: plan.total === 8 && plan.uniqueOpenidCount === 8 && plan.mappingPairs === 8 &&
        plan.mergeActions === 0 && plan.writeOperations === 0 && masked &&
        plan.duplicatePhoneGroups.length === 1 && dup.merge === 'forbidden' && (dup.memberRefs || []).length === 2 &&
        plan.missingRoleCount === 1 && plan.missingTenantCount === 1 &&
        plan.disabledCount === 1 && plan.platformAdminFlagCount === 1 &&
        plan.mappingConflicts.length === 3 &&
        plan.rollbackSteps.length >= 3 && plan.futureAuthorizedCommands.length >= 3,
      note: 'total=' + plan.total + ' 唯一openid=' + plan.uniqueOpenidCount + ' 冲突=' + plan.mappingConflicts.length +
        ' 重复手机组=' + plan.duplicatePhoneGroups.length + ' 掩码=' + masked + ' 写=' + plan.writeOperations,
    };
  });

  // ---------- AUTH-06b 干跑工具报告 ----------
  await scenario('AUTH-06b', '干跑报告：不变量全过＋静态名单盘点（内容掩码）', async function () {
    const report = dryrun.buildReport(ROOT);
    const inv = report.invariants;
    const invOk = Object.keys(inv).every(function (key) { return inv[key] === true; });
    const inventoryMasked = JSON.stringify(report.staticInventory).indexOf('fixture-openid') === -1;
    return {
      pass: invOk && inventoryMasked && report.writeOperations === 0 &&
        report.counts.total === report.counts.mappingPairs && report.staticInventory.length >= 5,
      note: 'invariants=' + invOk + ' 静态文件=' + report.staticInventory.length +
        ' 写=' + report.writeOperations + ' 映射对齐=' + (report.counts.total === report.counts.mappingPairs),
    };
  });

  // ---------- 设计实测（回执 D2）----------
  const pbkdf2 = [measurePbkdf2(100000), measurePbkdf2(600000)];
  const warm600 = pbkdf2[1].warmMs;
  const recommendedIterations = warm600 <= 250 ? 600000 : 100000;
  const design = {
    pbkdf2: pbkdf2,
    recommendedIterations: recommendedIterations,
    rule: 'X 回执 D2：600k 单次 ≤250ms → 默认 600,000；否则保 100,000 并记录实测值与理由',
    contextTtlMs: contextV2.constants.CONTEXT_TTL_MS,
    sessionTtlMs: contextV2.constants.SESSION_TTL_MS,
    sessionSlidingMaxMs: contextV2.constants.SESSION_SLIDING_MAX_MS,
    tokenBits: contextV2.constants.CONTEXT_TOKEN_BYTES * 8,
    saltBytes: 16,
    keylenBytes: 32,
  };

  // ---------- 汇总输出 ----------
  let pass = 0;
  let fail = 0;
  let blocked = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B01 run-identity（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B01 spec=JADE-V2.0 head=' + HEAD + ' date=2026-10-09');
  logLines.push('');
  logLines.push('case       result   detail');
  logLines.push('---------  -------  --------------------------------------------------');
  const byId = {};
  results.forEach(function (row) {
    byId[row.id] = row;
    let label;
    if (row.blocked) { blocked += 1; label = 'BLOCKED'; }
    else if (row.pass) { pass += 1; label = 'PASS'; }
    else { fail += 1; label = 'FAIL'; }
    logLines.push([row.id.padEnd(9), label.padEnd(7), row.desc + ' -> ' + row.note].join('  '));
  });
  logLines.push('');
  logLines.push('PBKDF2-HMAC-SHA256 实测：');
  pbkdf2.forEach(function (row) {
    logLines.push('- iterations=' + row.iterations + ' cold=' + row.coldMs + 'ms warm=' + row.warmMs + 'ms');
  });
  logLines.push('- 建议默认 iterations=' + recommendedIterations + '（规则：' + design.rule + '）');
  logLines.push('');
  logLines.push('IDENTITY PASS=' + pass + '  FAIL=' + fail + '  BLOCKED=' + blocked + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身＋合成夹具；不代表真实云、短信、部署或真机证据。');
  const logText = logLines.join('\n');
  console.log(logText);

  // ---------- 证据导出 ----------
  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-delivery');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
      throw new Error('--emit 只允许写在 output/jade-v2-delivery/ 下');
    }
    const sourceHashes = {
      indexJs: sha256File('cloudfunctions/authAccount/index.js'),
      contextV2: sha256File('cloudfunctions/authAccount/lib/context-v2.js'),
      accountMap: sha256File('cloudfunctions/authAccount/lib/account-map.js'),
      fixture: sha256File('tools/local-test/jade-v2/fixtures/accounts.json'),
      dryrun: sha256File('tools/jade-v2-migration-dryrun.js'),
    };
    const sub = function (id) {
      const row = byId[id] || {};
      return {
        id: id,
        result: row.blocked ? 'BLOCKED' : (row.pass ? 'PASS' : 'FAIL'),
        note: row.note || '',
      };
    };
    const testResults = {
      task: 'JADE-V2-B01',
      spec: 'JADE-V2.0',
      date: '2026-10-09',
      head: HEAD,
      environment: 'local',
      sourceHashes: sourceHashes,
      cases: [
        {
          caseId: 'SEC-03',
          sourceHash: sourceHashes.indexJs,
          fixture: { forgedFieldCount: authAccount._test.constants.reservedFields.length, contexts: 9 },
          expected: {
            forgedCannotAuthorize: true,
            legacyOpsIntact: true,
            newEmptyPlatformPages: 0,
            platformReadOthersNote: 'BLOCKED(B04)',
          },
          actual: {
            forgedCodes: sub('SEC-03a').note,
            validStaff: sub('SEC-03b').note,
            validOwner: sub('SEC-03c').note,
            invalidMatrix: sub('SEC-03d').note,
            paramMatrix: sub('SEC-03e').note,
            staticChecks: sub('SEC-03f').note,
          },
          result: 'PARTIAL_BLOCKED',
          subClauses: [
            { id: 'SEC-03/伪造不能授权', result: sub('SEC-03a').result, note: sub('SEC-03a').note },
            { id: 'SEC-03/提交合法上下文可用', result: sub('SEC-03b').result + '/' + sub('SEC-03c').result, note: sub('SEC-03b').note },
            { id: 'SEC-03/失效矩阵', result: sub('SEC-03d').result, note: sub('SEC-03d').note },
            { id: 'SEC-03/原后台操作未删除', result: sub('SEC-03f').result, note: sub('SEC-03f').note },
            { id: 'SEC-03/新增空超管页0', result: sub('SEC-03f').result, note: 'app.json 对 X00 基线 hash 一致且无 platform/superadmin 路由' },
            { id: 'SEC-03/平台读他人note0', result: 'BLOCKED', note: '依赖 B04；本包无 note 读取通道；X01 复验' },
          ],
          evidence: ['output/jade-v2-delivery/B01/run-identity.log'],
          device: null,
          reviewer: null,
        },
        {
          caseId: 'AUTH-06',
          sourceHash: sourceHashes.accountMap,
          fixture: { legacyUsers: 8, duplicatePhoneGroups: 1, credentialConflicts: 1, disabled: 1, missingRole: 1, missingTenant: 1, platformAdminFlag: 1 },
          expected: { writeOperations: 0, conflictsListed: 3, mergeActions: 0, mappingAligned: true, rollbackSteps: true, maskedOutput: true },
          actual: { plan: sub('AUTH-06a').note, report: sub('AUTH-06b').note },
          result: sub('AUTH-06a').result === 'PASS' && sub('AUTH-06b').result === 'PASS' ? 'PASS' : 'FAIL',
          evidence: ['output/jade-v2-delivery/B01/migration-dryrun.log', 'output/jade-v2-delivery/B01/run-identity.log'],
          device: null,
          reviewer: null,
        },
      ],
      designEvidence: design,
      blocked: [{ caseId: 'SEC-03', subClause: '平台读他人note0', dependsOn: 'B04', recheck: 'X01' }],
    };
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify(testResults, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-identity.log'), logText + '\n', 'utf8');
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

main().catch(function (err) {
  console.error('run-identity fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
