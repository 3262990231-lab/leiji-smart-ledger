/**
 * JADE-V2-B02 run-activation —— 开通/租户设置离线用例（ACT-01…04、UNT-01；X 裁定①真实行口径）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-activation.js
 *   node tools/local-test/jade-v2/run-activation.js --emit output/jade-v2-delivery/B02
 *   （--emit 写 activation-results.json、run-activation.log；若同目录已有 run-auth.js 的
 *     auth-results.json，则合并出 test-results.json（14 caseId 逐条按 NUM-03 格式回填）。）
 *
 * LIMIT: 内存替身＋合成夹具；真实云事务/索引/短信/支付/真机未验证；不部署、不建集合、不建索引。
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
const activationService = require(path.join(ROOT, 'cloudfunctions', 'activationService', 'index.js'));
const tenantSettings = require(path.join(ROOT, 'cloudfunctions', 'tenantSettings', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'context-v2.js'));
const redeem = require(path.join(ROOT, 'cloudfunctions', 'activationService', 'lib', 'redeem.js'));
const accountMap = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'account-map.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'auth.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B02.json'), 'utf8'
)).head;
const TODAY = new Date().toISOString().slice(0, 10);

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function accountById(id) {
  return F.accounts.filter(function (row) { return row.accountId === id; })[0];
}

/** 开通码种子只存摘要 _id（与 redeem.js 的落库口径一致，夹具不含明文 code 字段）。 */
function codeRows(list) {
  return list.map(function (row) {
    return { _id: redeem.activationCodeHash(row.code), state: row.state, issuedBy: 'test' };
  });
}

function seedBase(extra) {
  const seed = {
    accounts: F.accounts.map(function (row) { return Object.assign({ _id: row.accountId }, row); }),
    tenant_memberships: F.memberships.map(function (row) { return Object.assign({ _id: row.memberId }, row); }),
    owner_entitlements: F.entitlements.map(function (row) { return Object.assign({ _id: 'ent_' + row.accountId }, row); }),
    tenant_settings: F.tenantSettings.map(function (row) { return Object.assign({ _id: row.tenantId }, row); }),
    account_sessions: [],
    activation_codes: codeRows(F.activationCodes),
    agent_codes: [],
    ledger_books: [],
    request_keys: [],
    users: [],
    oil_records: [],
    coupons: [],
  };
  return Object.assign(seed, extra || {});
}

function baseContextFor(accountId) {
  const built = contextV2.buildContextRecord({
    accountId: accountId, identity: 'account',
    authVersion: accountById(accountId).authVersion, now: Date.now(),
  });
  return { token: built.token, record: Object.assign({ _id: 'ctx-base-' + accountId }, built.record) };
}

function userContextFor(accountId, memberId, role, tenantId) {
  const built = contextV2.buildContextRecord({
    accountId: accountId, identity: 'user', tenantId: tenantId, memberId: memberId, role: role,
    authVersion: accountById(accountId).authVersion, now: Date.now(),
  });
  return { token: built.token, record: Object.assign({ _id: 'ctx-user-' + accountId }, built.record) };
}

function ownerContextFor(accountId, tenantId) {
  const built = contextV2.buildContextRecord({
    accountId: accountId, identity: 'owner', tenantId: tenantId,
    authVersion: accountById(accountId).authVersion, now: Date.now(),
  });
  return { token: built.token, record: Object.assign({ _id: 'ctx-owner-' + accountId }, built.record) };
}

const TRACKED = ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'account_sessions',
  'activation_codes', 'agent_codes', 'ledger_books', 'request_keys', 'users', 'oil_records', 'coupons'];

/** 快照式增量重置：当前全库 + additions 作为新种子（多步流程中追加行，如开通后签发 owner 上下文）。 */
function reseedAdditive(additions) {
  const seed = {};
  TRACKED.forEach(function (name) { seed[name] = mock.snapshot(name); });
  Object.keys(additions || {}).forEach(function (name) {
    seed[name] = (seed[name] || []).concat(additions[name]);
  });
  mock.reset(seed);
}

function callActivation(event) {
  return activationService.main(event);
}

function callTenant(event) {
  return tenantSettings.main(event);
}

function idem(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
}

function rowsFor(name, tenantId) {
  return mock.snapshot(name).filter(function (row) {
    return (row.tenantId !== undefined ? row.tenantId : row.tenant_id) === tenantId;
  });
}

function codeState(code) {
  const row = mock.snapshot('activation_codes').filter(function (r) {
    return r._id === redeem.activationCodeHash(code);
  })[0];
  return row ? row.state : 'missing';
}

function tenantCounts(tenantId) {
  return {
    entitlementsForTenant: mock.snapshot('owner_entitlements').filter(function (r) { return r.tenantId === tenantId; }).length,
    tenantSettingsRows: rowsFor('tenant_settings', tenantId).length,
    workBooks: rowsFor('ledger_books', tenantId).length,
    agentCodes: mock.snapshot('agent_codes').filter(function (r) { return r.tenant_id === tenantId; }).length,
    requestKeys: mock.snapshot('request_keys').length,
  };
}

const results = [];

async function scenario(id, desc, seed, fn) {
  activationService._test.enableSimulation(false);
  activationService._test.clearFailNextTransaction();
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
  // ---------- ACT-01 购买锁定（离线可证面）----------
  await scenario('ACT-01', '生产 purchaseMode=disabled 且不编价格；模拟明确标注 simulation；paid:true 不能授权', seedBase(), async function () {
    const ctx = baseContextFor('acct-noowner');
    mock.reset(seedBase({ account_sessions: [ctx.record] }));
    const production = await callActivation({ schemaVersion: 2, action: 'status', contextToken: ctx.token });
    const priceKeys = Object.keys(production.data || {}).filter(function (k) { return /price|amount|paid|cost|fee/i.test(k); });
    activationService._test.enableSimulation(true);
    const simulated = await callActivation({ schemaVersion: 2, action: 'status', contextToken: ctx.token });
    activationService._test.enableSimulation(false);
    const paid = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctx.token,
      activationCode: 'ACT-TEST-0001', tenantName: '合成开通租户', publicAgentCode: 'PAID01',
      clientRequestId: idem('a01'), paid: true,
    });
    const after = await callActivation({ schemaVersion: 2, action: 'status', contextToken: ctx.token });
    return {
      pass: production.code === 0 && production.data.purchaseMode === 'disabled' &&
        production.data.needsActivation === true && priceKeys.length === 0 &&
        simulated.code === 0 && simulated.data.purchaseMode === 'simulation' &&
        paid.code === 'INVALID_PARAM' && after.code === 0 && after.data.needsActivation === true &&
        mock.snapshot('owner_entitlements').length === F.entitlements.length,
      note: '生产=' + production.data.purchaseMode + ' 价格字段=' + priceKeys.length + ' 模拟=' + simulated.data.purchaseMode +
        ' paid=' + paid.code + ' 未授权仍待开通=' + after.data.needsActivation +
        '（真实收费/发码流程属 PAY 闸门，本包未实现）',
    };
  });

  // ---------- ACT-02 开通唯一（真实行：1 资格/1 租户/1 work）----------
  await scenario('ACT-02', '开通唯一：真实行 1资格/1租户/1work；同码/同公开码冲突不半创建；同key重放原结果', seedBase(), async function () {
    const ctxA = baseContextFor('acct-noowner');
    const ctxB = baseContextFor('acct-plain-a');
    mock.reset(seedBase({
      account_sessions: [ctxA.record, ctxB.record],
      activation_codes: codeRows([
        { code: 'ACT-TEST-0001', state: 'issued' }, { code: 'ACT-TEST-0002', state: 'issued' },
        { code: 'ACT-TEST-0003', state: 'issued' }, { code: 'ACT-TEST-0004', state: 'issued' },
      ]),
    }));
    const key = idem('a02');
    const first = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctxA.token,
      activationCode: 'ACT-TEST-0001', tenantName: '青禾合成租户', publicAgentCode: 'NEWG01', clientRequestId: key,
    });
    const tA = first.data.tenantId;
    const book = rowsFor('ledger_books', tA)[0];
    const tsRow = rowsFor('tenant_settings', tA)[0];
    const bookOk = !!book && book._id === 'work:' + tA && book.tenantId === tA && book.name === '工作账本' &&
      book.type === 'work' && book.isDefault === true && book.version === 1;
    const tsOk = !!tsRow && tsRow._id === tA && tsRow.tenantId === tA;
    const entA = mock.snapshot('owner_entitlements').filter(function (r) { return r.accountId === 'acct-noowner'; });
    const counts1 = tenantCounts(tA);
    counts1.globalEntitlements = mock.snapshot('owner_entitlements').length;
    const replay = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctxA.token,
      activationCode: 'ACT-TEST-0001', tenantName: '青禾合成租户', publicAgentCode: 'NEWG01', clientRequestId: key,
    });
    const counts2 = tenantCounts(tA);
    counts2.globalEntitlements = mock.snapshot('owner_entitlements').length;
    const sameCodeB = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctxB.token,
      activationCode: 'ACT-TEST-0001', tenantName: '合成租户乙', publicAgentCode: 'NEWG02', clientRequestId: idem('a02b'),
    });
    const samePublicB = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctxB.token,
      activationCode: 'ACT-TEST-0002', tenantName: '合成租户乙', publicAgentCode: 'NEWG01', clientRequestId: idem('a02c'),
    });
    const counts3 = tenantCounts(tA);
    counts3.globalEntitlements = mock.snapshot('owner_entitlements').length;
    const entB = mock.snapshot('owner_entitlements').filter(function (r) { return r.accountId === 'acct-plain-a'; });
    return {
      pass: first.code === 0 && first.data.nextIdentity === 'owner' && !!tA &&
        entA.length === 1 && codeState('ACT-TEST-0001') === 'used' && bookOk && tsOk &&
        counts1.globalEntitlements === F.entitlements.length + 1 && counts1.tenantSettingsRows === 1 &&
        counts1.workBooks === 1 && counts1.agentCodes === 1 && counts1.requestKeys === 1 &&
        replay.code === 0 && replay.data.tenantId === tA && replay.data.workBookId === 'work:' + tA &&
        JSON.stringify(counts2) === JSON.stringify(counts1) &&
        sameCodeB.code === 'ACTIVATION_CODE_USED' && samePublicB.code === 'AGENT_CODE_TAKEN' &&
        codeState('ACT-TEST-0002') === 'issued' && entB.length === 0 &&
        JSON.stringify(counts3) === JSON.stringify(counts1),
      note: '真实行=1资格/' + counts1.tenantSettingsRows + '租户标识/' + counts1.workBooks + 'work 行(' + (book ? book._id : 'missing') + ')' +
        ' 同key重放=' + replay.code + '/同tenant=' + (replay.data.tenantId === tA) + ' 行数不变=' + (JSON.stringify(counts2) === JSON.stringify(counts1)) +
        ' 同码他账号=' + sameCodeB.code + ' 同公开码他账号=' + samePublicB.code + '（码2 仍 issued=' + (codeState('ACT-TEST-0002') === 'issued') + '）',
    };
  });

  // ---------- 失败注入全 0（裁定①保留负例；验证写后回滚而非空转）----------
  await scenario('B02-TX0', '事务失败注入：写后回滚全 0、码仍 issued；同 key 重试成功且幂等 1 次', seedBase(), async function () {
    const ctx = baseContextFor('acct-plain-a');
    mock.reset(seedBase({
      account_sessions: [ctx.record],
      activation_codes: codeRows([{ code: 'ACT-TEST-0005', state: 'issued' }]),
    }));
    const key = idem('tx0');
    const event = {
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctx.token,
      activationCode: 'ACT-TEST-0005', tenantName: '回滚合成租户', publicAgentCode: 'NEWG05', clientRequestId: key,
    };
    activationService._test.failNextTransaction();
    const failed = await callActivation(event);
    const afterFail = {
      entitlements: mock.snapshot('owner_entitlements').length,
      tenantSettings: mock.snapshot('tenant_settings').length,
      workBooks: mock.snapshot('ledger_books').length,
      agentCodes: mock.snapshot('agent_codes').length,
      requestKeys: mock.snapshot('request_keys').length,
      codeState: codeState('ACT-TEST-0005'),
    };
    const retry = await callActivation(event);
    const t = retry.code === 0 ? retry.data.tenantId : '';
    const afterRetry = tenantCounts(t);
    const replay = await callActivation(event);
    const afterReplay = tenantCounts(t);
    return {
      pass: failed.code === 'RETRYABLE' && failed.retryable === true &&
        afterFail.entitlements === F.entitlements.length && afterFail.tenantSettings === F.tenantSettings.length &&
        afterFail.workBooks === 0 && afterFail.agentCodes === 0 && afterFail.requestKeys === 0 &&
        afterFail.codeState === 'issued' &&
        retry.code === 0 && afterRetry.tenantSettingsRows === 1 && afterRetry.workBooks === 1 &&
        afterRetry.entitlementsForTenant === 1 && afterRetry.agentCodes === 1 && afterRetry.requestKeys === 1 &&
        replay.code === 0 && replay.data.tenantId === t && JSON.stringify(afterReplay) === JSON.stringify(afterRetry),
      note: '失败=' + failed.code + '/retryable=' + failed.retryable + ' 失败后 资格/租户/账本/公开码/幂等键=' +
        [afterFail.entitlements - F.entitlements.length, afterFail.tenantSettings - F.tenantSettings.length,
          afterFail.workBooks, afterFail.agentCodes, afterFail.requestKeys].join('/') +
        ' 码=' + afterFail.codeState + ' 重试=' + retry.code + ' 重试后 1/1/1/1/1=' +
        [afterRetry.tenantSettingsRows, afterRetry.workBooks, afterRetry.entitlementsForTenant, afterRetry.agentCodes, afterRetry.requestKeys].join('/') +
        ' 同key重放同tenant=' + (replay.data.tenantId === t) + ' 行数不变=' + (JSON.stringify(afterReplay) === JSON.stringify(afterRetry)),
    };
  });

  // ---------- ACT-03 凭证区分 ----------
  await scenario('ACT-03', '公开码/开通码字段互认拒绝；paid 不能授权；开通码不进响应/库/日志明文', seedBase(), async function () {
    const ctx = baseContextFor('acct-noowner');
    mock.reset(seedBase({ account_sessions: [ctx.record] }));
    const swapped1 = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctx.token,
      activationCode: 'NEWG01', tenantName: '合成租户', publicAgentCode: 'NEWG02', clientRequestId: idem('a03a'),
    });
    const swapped2 = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctx.token,
      activationCode: 'ACT-TEST-0001', tenantName: '合成租户', publicAgentCode: 'ACT-TEST-0001', clientRequestId: idem('a03b'),
    });
    const paid = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctx.token,
      activationCode: 'ACT-TEST-0001', tenantName: '合成租户', publicAgentCode: 'NEWG02',
      clientRequestId: idem('a03c'), paid: true,
    });
    const ok = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctx.token,
      activationCode: 'ACT-TEST-0002', tenantName: '合成租户丙', publicAgentCode: 'NEWG02', clientRequestId: idem('a03d'),
    });
    const storeText = JSON.stringify({
      requestKeys: mock.snapshot('request_keys'),
      newTenantSettings: mock.snapshot('tenant_settings').filter(function (r) { return r.tenantId !== 'leicheng' && r.tenantId !== 'yincheng'; }),
      ledgerBooks: mock.snapshot('ledger_books'),
      agentCodes: mock.snapshot('agent_codes'),
    });
    const respText = JSON.stringify(ok);
    const serviceText = fs.readFileSync(path.join(ROOT, 'cloudfunctions', 'activationService', 'index.js'), 'utf8');
    const logs = serviceText.match(/console\.(log|error|warn)\([\s\S]*?\);/g) || [];
    const logLeak = logs.some(function (line) { return /activationCode/i.test(line); });
    const plaintextLeak = respText.indexOf('ACT-TEST-0002') !== -1 || storeText.indexOf('ACT-TEST-0002') !== -1 || logLeak;
    return {
      pass: swapped1.code === 'ACTIVATION_CODE_INVALID' && swapped2.code === 'INVALID_PARAM' &&
        paid.code === 'INVALID_PARAM' && ok.code === 0 && plaintextLeak === false,
      note: '公开码→开通码字段=' + swapped1.code + ' 开通码→公开码字段=' + swapped2.code + ' paid=' + paid.code +
        ' 合法开通=' + ok.code + ' 明文进响应/库/日志=' + plaintextLeak +
        '（private码绑定字段与二维码属代理绑定包，本包无该动作面）',
    };
  });

  // ---------- ACT-04 新代理空态 ----------
  await scenario('ACT-04', '开通后进入 owner；新租户客户/账目/券全 0 不继承演示数据；原用户归属不被覆盖', seedBase(), async function () {
    const ctxU = userContextFor('acct-plain-a', 'mem-plain-a', 'user', 'leicheng');
    mock.reset(seedBase({
      account_sessions: [ctxU.record],
      users: [{ _id: 'u-demo', tenant_id: 'leicheng', role: 'user', nick_name: '合成演示客户' }],
      oil_records: [{ _id: 'r-demo', tenant_id: 'leicheng', amount: 80 }],
      coupons: [{ _id: 'cp-demo', tenant_id: 'leicheng', state: 'active' }],
    }));
    const memberBefore = JSON.stringify(mock.snapshot('tenant_memberships').filter(function (r) { return r._id === 'mem-plain-a'; })[0]);
    const redeemRes = await callActivation({
      schemaVersion: 2, action: 'redeemActivation', contextToken: ctxU.token,
      activationCode: 'ACT-TEST-0001', tenantName: '合成新代理', publicAgentCode: 'NEWG04', clientRequestId: idem('a04'),
    });
    const t = redeemRes.code === 0 ? redeemRes.data.tenantId : '';
    const memberAfter = JSON.stringify(mock.snapshot('tenant_memberships').filter(function (r) { return r._id === 'mem-plain-a'; })[0]);
    const newTenantEmpty = ['users', 'oil_records', 'coupons'].every(function (n) { return rowsFor(n, t).length === 0; });
    const workBooks = rowsFor('ledger_books', t).length;
    const demoKept = rowsFor('users', 'leicheng').length === 1 && rowsFor('oil_records', 'leicheng').length === 1 &&
      rowsFor('coupons', 'leicheng').length === 1;
    const ownerCtx = ownerContextFor('acct-plain-a', t);
    reseedAdditive({ account_sessions: [Object.assign({ _id: 'ctx-owner-new' }, ownerCtx.record)] });
    const ownerStatus = await callActivation({ schemaVersion: 2, action: 'status', contextToken: ownerCtx.token });
    const userStillValid = await callTenant({ schemaVersion: 2, action: 'get', contextToken: ctxU.token });
    return {
      pass: redeemRes.code === 0 && redeemRes.data.nextIdentity === 'owner' &&
        newTenantEmpty && workBooks === 1 && demoKept &&
        memberBefore === memberAfter && memberAfter.indexOf('leicheng') !== -1 &&
        ownerStatus.code === 0 && ownerStatus.data.needsActivation === false &&
        !!ownerStatus.data.entitlement && ownerStatus.data.entitlement.tenantId === t &&
        userStillValid.code === 0 && userStillValid.data.tenant.tenantId === 'leicheng',
      note: '开通=' + redeemRes.code + ' nextIdentity=' + redeemRes.data.nextIdentity +
        ' 新租户 客户/账目/券=' + ['users', 'oil_records', 'coupons'].map(function (n) { return rowsFor(n, t).length; }).join('/') +
        ' work 行=' + workBooks + ' 原成员行逐字节不变=' + (memberBefore === memberAfter) +
        ' owner 待开通=' + ownerStatus.data.needsActivation + ' 原 user 上下文租户=' + userStillValid.data.tenant.tenantId,
    };
  });

  // ---------- UNT-01 新默认与当次 ----------
  await scenario('UNT-01', '租户默认 元→升 仅本租户；finance/admin 可改、sales/基础上下文 FORBIDDEN；CAS+幂等', seedBase(), async function () {
    const ctxFin = userContextFor('acct-finance-a', 'mem-finance-a', 'finance', 'leicheng');
    const ctxSales = userContextFor('acct-sales-a', 'mem-sales-a', 'sales', 'leicheng');
    const ctxOwner = ownerContextFor('acct-owner-a', 'leicheng');
    const ctxOwnerB = ownerContextFor('acct-owner-b', 'yincheng');
    const ctxBase = baseContextFor('acct-plain-a');
    mock.reset(seedBase({
      account_sessions: [ctxFin.record, ctxSales.record, ctxOwner.record, ctxOwnerB.record, ctxBase.record],
    }));
    const before = await callTenant({ schemaVersion: 2, action: 'get', contextToken: ctxFin.token });
    const key = idem('unt01');
    const updateEvent = {
      schemaVersion: 2, action: 'update', contextToken: ctxFin.token,
      defaultRequestUnit: 'litre', version: before.data.version, clientRequestId: key,
    };
    const upd = await callTenant(updateEvent);
    const replay = await callTenant(updateEvent);
    const afterA = await callTenant({ schemaVersion: 2, action: 'get', contextToken: ctxFin.token });
    const afterB = await callTenant({ schemaVersion: 2, action: 'get', contextToken: ctxOwnerB.token });
    const salesUpd = await callTenant({
      schemaVersion: 2, action: 'update', contextToken: ctxSales.token,
      defaultRequestUnit: 'litre', version: afterA.data.version, clientRequestId: idem('unt01s'),
    });
    const ownerUpd = await callTenant({
      schemaVersion: 2, action: 'update', contextToken: ctxOwner.token,
      defaultRequestUnit: 'yuan', version: afterA.data.version, clientRequestId: idem('unt01o'),
    });
    const stale = await callTenant({
      schemaVersion: 2, action: 'update', contextToken: ctxFin.token,
      defaultRequestUnit: 'litre', version: before.data.version, clientRequestId: idem('unt01x'),
    });
    const badUnit = await callTenant({
      schemaVersion: 2, action: 'update', contextToken: ctxFin.token,
      defaultRequestUnit: 'ton', version: ownerUpd.data ? ownerUpd.data.version : 3, clientRequestId: idem('unt01y'),
    });
    const baseGet = await callTenant({ schemaVersion: 2, action: 'get', contextToken: ctxBase.token });
    const lei = mock.snapshot('tenant_settings').filter(function (r) { return r.tenantId === 'leicheng'; })[0];
    const yin = mock.snapshot('tenant_settings').filter(function (r) { return r.tenantId === 'yincheng'; })[0];
    return {
      pass: before.code === 0 && before.data.defaultRequestUnit === 'yuan' && before.data.version === 1 &&
        upd.code === 0 && upd.data.defaultRequestUnit === 'litre' && upd.data.version === 2 &&
        replay.code === 0 && replay.data.version === 2 && replay.data.defaultRequestUnit === 'litre' &&
        afterA.data.defaultRequestUnit === 'litre' && afterA.data.version === 2 &&
        afterB.code === 0 && afterB.data.defaultRequestUnit === 'yuan' && afterB.data.version === 1 &&
        salesUpd.code === 'FORBIDDEN' &&
        ownerUpd.code === 0 && ownerUpd.data.defaultRequestUnit === 'yuan' && ownerUpd.data.version === 3 &&
        stale.code === 'VERSION_CONFLICT' && badUnit.code === 'INVALID_PARAM' && baseGet.code === 'FORBIDDEN' &&
        lei.defaultRequestUnit === 'yuan' && lei.version === 3 && yin.defaultRequestUnit === 'yuan' && yin.version === 1,
      note: '默认 元→升=' + before.data.defaultRequestUnit + '→' + afterA.data.defaultRequestUnit +
        ' v' + before.data.version + '→v' + afterA.data.version + ' 另租户=' + afterB.data.defaultRequestUnit + '/v' + afterB.data.version +
        ' sales=' + salesUpd.code + ' admin=' + ownerUpd.code + ' 幂等重放v=' + replay.data.version +
        ' CAS冲突=' + stale.code + ' 非法单位=' + badUnit.code + ' 基础上下文=' + baseGet.code +
        '（当次覆盖/原单不重解释属订单写入包，本包未验证）',
    };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B02 run-activation（离线 / mock / 合成夹具；X 裁定①真实行口径）');
  logLines.push('task=JADE-V2-B02 spec=JADE-V2.0 head=' + HEAD + ' date=' + TODAY);
  logLines.push('');
  logLines.push('case      result  detail');
  logLines.push('--------  ------  --------------------------------------------------');
  const byId = {};
  results.forEach(function (row) {
    byId[row.id] = row;
    if (row.pass) pass += 1; else fail += 1;
    logLines.push([row.id.padEnd(8), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
  });
  logLines.push('');
  logLines.push('ACT-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身；真实云事务/索引/支付/真机未验证；未部署、未建集合、未建索引。');
  const logText = logLines.join('\n');
  console.log(logText);

  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-delivery');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
      throw new Error('--emit 只允许写在 output/jade-v2-delivery/ 下');
    }
    const scan = accountMap.scanSensitive(logText);
    if (!scan.clean) {
      console.error('[run-activation] SENSITIVE_OUTPUT_BLOCKED patterns=' + scan.hits.join(','));
      process.exitCode = 2;
      return;
    }
    if (logText.indexOf('ACT-TEST-') !== -1) {
      console.error('[run-activation] ACTIVATION_CODE_PLAINTEXT_IN_LOG');
      process.exitCode = 2;
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const actCases = ['ACT-01', 'ACT-02', 'ACT-03', 'ACT-04', 'UNT-01'].map(function (id) {
      return { caseId: id, result: pick(id).pass ? 'PASS' : 'FAIL', note: pick(id).note };
    });
    const actAddenda = { 'B02-TX0': pick('B02-TX0').pass ? 'PASS' : 'FAIL' };
    fs.writeFileSync(path.join(dir, 'activation-results.json'), JSON.stringify({
      task: 'JADE-V2-B02', part: 'activation', head: HEAD, date: TODAY,
      cases: actCases, addenda: actAddenda,
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-activation.log'), logText + '\n', 'utf8');
    if (!mergeTestResults(dir, actCases, actAddenda)) return;
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

/** 被测源码清单（sourceHashes 用；相对仓库根）。 */
const SOURCE_FILES = {
  authAccount: 'cloudfunctions/authAccount/index.js',
  accountMap: 'cloudfunctions/authAccount/lib/account-map.js',
  activationService: 'cloudfunctions/activationService/index.js',
  tenantSettings: 'cloudfunctions/tenantSettings/index.js',
  runAuth: 'tools/local-test/jade-v2/run-auth.js',
  runActivation: 'tools/local-test/jade-v2/run-activation.js',
  fixture: 'tools/local-test/jade-v2/fixtures/auth.json',
};

/** NUM-03 逐条回填：fixture＝合成输入要点；expected＝NUM 原文口径；evidence＝主证据日志。 */
const NUM_META = {
  'SEC-05': {
    source: 'authAccount',
    fixture: { 场景: '会话有效时改岗（authVersion 1→2）与成员停用后复用旧 context', 账号: 'acct-staff-a' },
    expected: { 改岗后旧context: 'CONTEXT_EXPIRED', 停用后旧context: 'CONTEXT_EXPIRED', 服务端即时拒绝: true, 不要等UI刷新: true },
    evidence: 'run-auth.log',
  },
  'SEC-07': {
    source: 'authAccount',
    fixture: { 场景: '失败/成功请求含电话/口令/code/token；扫 3 个新云函数日志语句＋内存快照', 静态文件: ['authAccount', 'tenantSettings', 'activationService'] },
    expected: { 敏感明文日志: 0, 口令明文落库: false, 令牌明文落库: false },
    evidence: 'run-auth.log',
  },
  'SEC-08': {
    source: 'authAccount',
    fixture: { 场景: 'sendCode 同用户同 action 同 key：同载重放与改载', purpose: 'register' },
    expected: { 同载: '原 challenge 且不重复发', 改载: 'IDEMPOTENCY_CONFLICT' },
    evidence: 'run-auth.log',
  },
  'AUTH-01': {
    source: 'authAccount',
    fixture: { 场景: 'user/staff/sales/finance 四岗切换＋未开通 owner 切 owner', 账号: ['acct-user-a', 'acct-staff-a', 'acct-sales-a', 'acct-finance-a', 'acct-noowner'] },
    expected: { 四岗分流: 'role=user/staff/sales/finance', '未开通owner': 'needsActivation=true 且只拿基础账号上下文', 基础上下文调经营: 'FORBIDDEN' },
    evidence: 'run-auth.log',
  },
  'AUTH-02': {
    source: 'authAccount',
    fixture: { 场景: '错码/过期/错5次/60s 重发/弱密码11位/超长65位/重复注册/一次找回' },
    expected: { '全部按API-01拒绝': true, 验证一次成功不可重放: true, 'password 6—64边界': true, 不泄露账号存在: true },
    evidence: 'run-auth.log',
  },
  'AUTH-03': {
    source: 'authAccount',
    fixture: { 场景: 'user→owner→finance 与两账号（leicheng/yincheng）切换；logout 撤销', 账号: ['acct-user-a', 'acct-owner-b'] },
    expected: { 旧context: 'CONTEXT_EXPIRED', 新context: 'code=0', 两租户不串: 'yincheng', 客户端缓存隔离: '归属A线未验证' },
    evidence: 'run-auth.log',
  },
  'AUTH-04': {
    source: 'authAccount',
    fixture: { 场景: 'bindWechat 成功/重复/冲突（同 openid 盗绑）；同名同联系手机；改联系 phone' },
    expected: { 不自动合并: 'ACCOUNT_EXISTS 且账号数不变', 凭证登录不变: true, 已绑定冲突: 'WECHAT_BOUND_CONFLICT' },
    evidence: 'run-auth.log',
  },
  'AUTH-05': {
    source: 'authAccount',
    fixture: { 场景: '改密后复用旧 session/context；logout 两次；快照查明文' },
    expected: { 旧会话: 'UNAUTHORIZED', logout幂等: true, 凭证明文落库: false },
    evidence: 'run-auth.log',
  },
  'AUTH-06': {
    source: 'accountMap',
    fixture: { 场景: '迁移干跑：旧 openid/重复联系手机/映射冲突/停用账号；note 注入手机号反例', legacyUsers: 8 },
    expected: { 写操作: 0, 冲突单列: 3, 无猜合并: true, 总映射对齐: true, note模板化: true, 掩码: 'hmac-sha256-64bit' },
    evidence: 'run-auth.log',
  },
  'ACT-01': {
    source: 'activationService',
    fixture: { 场景: 'status 生产/模拟；paid:true 伪造；未授权账号', 账号: 'acct-noowner' },
    expected: { 生产: 'purchaseMode=disabled 且无价格编数', 模拟: 'purchaseMode=simulation', 'paid:true不能授权': 'INVALID_PARAM' },
    evidence: 'run-activation.log',
  },
  'ACT-02': {
    source: 'activationService',
    fixture: { 场景: '同 code 两账号；同公开码；同 key 重放；真实行计数', tenantName: '青禾合成租户', publicAgentCode: 'NEWG01' },
    expected: { 最多: '1资格+1租户+1work', 重复返回原结果: true, 冲突明确不半创建: true },
    evidence: 'run-activation.log',
  },
  'ACT-03': {
    source: 'activationService',
    fixture: { 场景: '公开码放开通码字段；开通码放公开码字段；paid:true；合法开通后查响应/库/日志明文' },
    expected: { 两类码字段: '不互认', 支付不能授权: true, 开通码不公开: '不进响应/库/日志' },
    evidence: 'run-activation.log',
  },
  'ACT-04': {
    source: 'activationService',
    fixture: { 场景: '原用户身份另有代理（mem-plain-a/leicheng）＋demo 客户/账目/券后开通新代理', 演示行: ['users', 'oil_records', 'coupons'] },
    expected: { 开通成功: 'nextIdentity=owner', 新代理: '客户/账目/券=0 不继承演示数据', 原用户归属: '不被覆盖' },
    evidence: 'run-activation.log',
  },
  'UNT-01': {
    source: 'tenantSettings',
    fixture: { 场景: '租户A/B 默认元；finance 改升；sales/基础上下文反例；admin 改回；CAS/幂等', 单位: ['yuan', 'litre'] },
    expected: { 仅本租户未来默认变: true, 当次选择有效: '属订单写入包', 原单不重解释: '属订单写入包', 'finance/admin可改': true },
    evidence: 'run-activation.log',
  },
};

/** 合并 run-auth 与 run-activation 为 14 caseId 的 test-results.json（NUM-03 格式）。 */
function mergeTestResults(dir, actCases, actAddenda) {
  const authPath = path.join(dir, 'auth-results.json');
  if (!fs.existsSync(authPath)) {
    console.error('[run-activation] 未找到 auth-results.json；先运行 run-auth.js --emit 同目录后再合并 test-results.json');
    process.exitCode = 2;
    return false;
  }
  const auth = JSON.parse(fs.readFileSync(authPath, 'utf8'));
  const evidenceHashes = {};
  ['run-auth.log', 'run-activation.log'].forEach(function (name) {
    const buf = fs.readFileSync(path.join(dir, name));
    evidenceHashes[name] = { bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const sourceHashes = {};
  Object.keys(SOURCE_FILES).forEach(function (key) {
    const buf = fs.readFileSync(path.join(ROOT, SOURCE_FILES[key]));
    sourceHashes[key] = { path: SOURCE_FILES[key], bytes: buf.length, sha256: sha256(buf.toString('utf8')) };
  });
  const notes = {};
  auth.cases.concat(actCases).forEach(function (row) { notes[row.caseId] = row; });
  const order = ['SEC-05', 'SEC-07', 'SEC-08', 'AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05',
    'AUTH-06', 'ACT-01', 'ACT-02', 'ACT-03', 'ACT-04', 'UNT-01'];
  const missing = order.filter(function (id) { return !notes[id]; });
  if (missing.length) {
    console.error('[run-activation] test-results 缺 caseId: ' + missing.join(','));
    process.exitCode = 2;
    return false;
  }
  const cases = order.map(function (id) {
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
      evidence: ['output/jade-v2-delivery/B02/' + meta.evidence],
      device: null,
      reviewer: null,
    };
  });
  const passCount = cases.filter(function (c) { return c.result === 'PASS'; }).length;
  fs.writeFileSync(path.join(dir, 'test-results.json'), JSON.stringify({
    task: 'JADE-V2-B02',
    spec: 'JADE-V2.0',
    date: TODAY,
    head: HEAD,
    environment: 'local(mock 内存替身＋合成夹具)',
    sourceHashes: sourceHashes,
    evidenceHashes: evidenceHashes,
    counts: { total: cases.length, pass: passCount, fail: cases.length - passCount },
    cases: cases,
    addenda: Object.assign({}, auth.addenda, actAddenda),
    unverified: [
      '真实云事务原子性/集合/索引：未验证（未授权、未部署）——策略：X 复验后按 X00-F4 逐项授权再谈 MIG',
      '真实短信/微信通道：未验证（mock sender / 合成 openid）',
      'SEC-07 云侧日志与数据库权限：未验证（仅静态扫描＋内存快照）',
      'AUTH-01 导航 4/2/2/4 与 AUTH-03 客户端缓存/迟到写回：未验证（归 A 线）',
      'ACT-01 真实收费/发码流程：未实现（PAY 闸门）',
      'ACT-03 private 码绑定字段/二维码：无本包动作面（代理绑定包）',
      'UNT-01 当次覆盖/原单不重解释：属订单写入包，未验证',
      '双 PS selfcheck 与旧套件结果见 report.md 及 output/jade-v2-delivery/B02 自检日志',
    ],
  }, null, 2) + '\n', 'utf8');
  return true;
}

main().catch(function (err) {
  console.error('run-activation fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
