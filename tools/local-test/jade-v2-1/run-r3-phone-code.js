'use strict';

/**
 * JADE-V2.1-R3 B02 run-r3-phone-code —— 短信验证码登录离线用例（R3-N18—N24）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2-1/run-r3-phone-code.js
 *   node tools/local-test/jade-v2-1/run-r3-phone-code.js --emit output/jade-v2-1/R3/B/R3-B02
 *
 * LIMIT: 内存替身＋合成夹具＋mock 发送器；真实短信供应商/送达、真实云事务、微信/真机、
 *        独立审查均未验证。N24（真实短信→登录→退出/恢复）标记 BLOCKED。
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mockCloud = require(MOCK);
const originalWXContext = mockCloud.getWXContext.bind(mockCloud);
let wx = { OPENID: 'openid-r3-account-a', APPID: 'r3-phone-test-app', ENV: 'offline-only' };
mockCloud.getWXContext = function () { return Object.assign({}, originalWXContext(), wx); };

const mock = mockCloud.__mock;
const authAccount = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'index.js'));
const phoneCode = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'phone-code.js'));
const smsSender = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'sms-sender.js'));

const ACCOUNT = 'acct_r3_phone_a';
const MEMBER = 'mem_r3_phone_a';
const TENANT = 'leicheng';
const PHONE = '+8613800000000';
const UNREGISTERED = '+8613800000001';
const ACCOUNT_NAME = 'R3 验证码用户';
const DISPLAY_NAME = '测试代理';
const COLLECTIONS = ['accounts', 'tenant_memberships', 'owner_entitlements', 'tenant_settings',
  'account_credentials', 'account_sessions', 'auth_challenges', 'auth_throttle', 'request_keys', 'users'];

const sha256 = text => crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
const key = () => 'r3pc-' + crypto.randomBytes(16).toString('hex');
const targetHash = phone => sha256('auth-target:' + String(phone));
const codeHash = (challengeId, code) => sha256(challengeId + ':' + code);
const throttleId = phone => 'th_' + sha256('send:' + String(phone)).slice(0, 40);
const credentialId = phone => 'cred_phone_' + sha256(phone).slice(0, 32);
const codeOf = res => (res && res.code) || (res && res.ok ? 'OK' : 'UNKNOWN');

function accountRow(status) {
  return {
    _id: ACCOUNT, accountId: ACCOUNT, status: status || 'active', authVersion: 1, securityVersion: 1,
    bindingVersion: 1, initialIdentity: 'user', lastIdentity: 'user', deleted: false,
    personalProfile: { displayName: ACCOUNT_NAME, contactPhone: '' }, personalProfileVersion: 1,
    createdAt: Date.now(), preferences: { theme: 'light', version: 1 },
  };
}

function seed(extra) {
  const base = {
    accounts: [accountRow('active')],
    tenant_memberships: [{
      _id: MEMBER, memberId: MEMBER, accountId: ACCOUNT, tenantId: TENANT, role: 'user',
      isActive: true, version: 1, deleted: false,
    }],
    owner_entitlements: [],
    tenant_settings: [{ _id: TENANT, tenantId: TENANT, tenantDisplayName: DISPLAY_NAME }],
    account_credentials: [{
      _id: credentialId(PHONE), credentialId: credentialId(PHONE), accountId: ACCOUNT,
      kind: 'phone', phoneE164: PHONE, verifiedAt: Date.now(),
    }],
    account_sessions: [],
    auth_challenges: [],
    auth_throttle: [],
    request_keys: [],
    // 客户联系手机号故意等于未注册号码：不得作为登录凭证（N21）。
    users: [{ _id: 'u_r3_phone', accountId: ACCOUNT, _openid: 'legacy-openid', tenant_id: TENANT, role: 'user', is_active: true, deleted: false, phone: UNREGISTERED }],
  };
  return Object.assign(base, extra || {});
}

function reset(extra) {
  wx = { OPENID: 'openid-r3-account-a', APPID: 'r3-phone-test-app', ENV: 'offline-only' };
  mock.reset(seed(extra));
  sent.length = 0;
  authAccount._test.setSmsSender(null);
}

const sent = [];
function setSender() {
  sent.length = 0;
  authAccount._test.setSmsSender(async function (phone, code, purpose) {
    sent.push({ phone: phone, code: code, purpose: purpose });
  });
}

function setHeldSender() {
  sent.length = 0;
  let release;
  const gate = new Promise(function (resolve) { release = resolve; });
  authAccount._test.setSmsSender(async function (phone, code, purpose) {
    sent.push({ phone: phone, code: code, purpose: purpose });
    await gate;
  });
  return { release: release };
}

async function waitFor(predicate, label) {
  for (let i = 0; i < 100; i += 1) {
    if (predicate()) return;
    await new Promise(function (resolve) { setImmediate(resolve); });
  }
  throw new Error('WAIT_TIMEOUT ' + label);
}

function snapAll() {
  const snap = {};
  COLLECTIONS.forEach(function (name) { snap[name] = mock.snapshot(name); });
  return snap;
}

function addChallenge(row) {
  const snap = snapAll();
  snap.auth_challenges = (snap.auth_challenges || []).concat([row]);
  mock.reset(snap);
}

function setThrottle(phone, row) {
  const snap = snapAll();
  const id = throttleId(phone);
  snap.auth_throttle = (snap.auth_throttle || []).filter(function (r) { return r._id !== id; })
    .concat([Object.assign({ _id: id }, row)]);
  mock.reset(snap);
}

const rows = name => mock.snapshot(name);
const challengeOf = id => rows('auth_challenges').filter(function (r) { return r._id === id; })[0];
const call = extra => authAccount.main(Object.assign({ schemaVersion: 2 }, extra));

function sendEvent(phone, purpose, requestId) {
  return call({ action: 'sendCode', phoneE164: phone, purpose: purpose || 'login', clientRequestId: requestId || key() });
}

function loginEvent(phone, challengeId, code, requestId) {
  return call({ action: 'phoneCodeLogin', phoneE164: phone, challengeId: challengeId, code: code, clientRequestId: requestId || key() });
}

async function sendLogin(phone) {
  const res = await sendEvent(phone || PHONE, 'login');
  assert.equal(res.code, 0, 'sendCode should succeed: ' + codeOf(res));
  return res.data.challengeId;
}

function sourceHashNow() {
  return phoneCode.sourceHashOf(phoneCode.sourceScopeOf({
    transportOpenId: wx.OPENID, appId: wx.APPID, environmentId: wx.ENV,
  }));
}

const results = [];
async function test(id, desc, body) {
  try {
    const note = await body();
    results.push({ caseId: id, desc: desc, result: 'PASS', note: String(note === undefined ? '' : note) });
    console.log(id + ' PASS ' + String(note === undefined ? '' : note));
  } catch (err) {
    results.push({ caseId: id, desc: desc, result: 'FAIL', note: String((err && err.message) || err) });
    console.log(id + ' FAIL ' + String((err && err.message) || err));
  }
}

async function main() {
  await test('R3-N18', '供应商未配置：SERVICE_UNAVAILABLE、真实发码0、无挑战/假成功；前端 test 开关无效', async function () {
    reset();
    const res = await sendEvent(PHONE, 'login');
    assert.equal(res.code, 'SERVICE_UNAVAILABLE');
    assert.equal(rows('auth_challenges').length, 0);
    assert.equal(rows('auth_throttle').length, 0);
    assert.equal(sent.length, 0);
    const forged = await call({ action: 'sendCode', phoneE164: PHONE, purpose: 'login', clientRequestId: key(), testMode: true });
    assert.equal(forged.code, 'INVALID_PARAM');
    const cfg = authAccount._test.smsConfig();
    assert.equal(cfg.configured, false);
    assert.equal(cfg.realSendImplemented, false);
    assert.equal(smsSender.loadSender(), null, '本包不得加载真实供应商发送器');
    const secretProbe = {
      SMS_PROVIDER: 'tencent', SMS_SIGN_NAME: 'probe-sign-secret', SMS_TEMPLATE_LOGIN: 'probe-template-secret',
      TENCENT_SECRET_ID: 'probe-id-secret', TENCENT_SECRET_KEY: 'probe-key-secret', TENCENT_SMS_SDK_APP_ID: 'probe-app-secret',
    };
    const described = JSON.stringify(smsSender.describeConfig(secretProbe));
    ['probe-sign-secret', 'probe-template-secret', 'probe-id-secret', 'probe-key-secret', 'probe-app-secret']
      .forEach(function (secret) { assert.equal(described.indexOf(secret), -1, '配置说明不得回显秘密'); });
    return 'SERVICE_UNAVAILABLE；挑战/频控/发送均 0；伪造 testMode 拒绝；真实发送器 null；配置脱敏';
  });

  await test('R3-N19', '6位码/TTL 300000ms/错码 ≤5/第5次后成功0/过期拒绝且计数不回滚', async function () {
    reset();
    setSender();
    const cid = await sendLogin(PHONE);
    const code = sent[0].code;
    assert.equal(phoneCode.isSixDigitCode(code), true);
    const ch = challengeOf(cid);
    assert.equal(ch.attempts, 0);
    assert.equal(ch.used, false);
    assert.equal(ch.code, undefined);
    assert.ok(Number(ch.expiresAt) - Number(ch.createdAt) >= 299000 && Number(ch.expiresAt) - Number(ch.createdAt) <= 301000);
    for (let i = 0; i < 5; i += 1) {
      const wrong = String((Number(code) + 1 + i) % 1000000).padStart(6, '0');
      const res = await loginEvent(PHONE, cid, wrong);
      assert.equal(res.code, 'LOGIN_FAILED', 'wrong #' + (i + 1) + ' -> ' + codeOf(res));
      assert.equal(challengeOf(cid).attempts, i + 1, 'attempts 必须提交后才返回');
    }
    const locked = await loginEvent(PHONE, cid, code);
    assert.equal(locked.code, 'LOGIN_FAILED');
    assert.equal(rows('account_sessions').length, 0);
    reset();
    setSender();
    const cid2 = await sendLogin(PHONE);
    const code2 = sent[0].code;
    const snap = snapAll();
    snap.auth_challenges = snap.auth_challenges.map(function (r) {
      return r._id === cid2 ? Object.assign({}, r, { expiresAt: Date.now() - 1 }) : r;
    });
    mock.reset(snap);
    const expired = await loginEvent(PHONE, cid2, code2);
    assert.equal(expired.code, 'LOGIN_FAILED');
    assert.equal(rows('account_sessions').length, 0);
    return '6位/300s/错码 5 次持久/锁定/过期拒绝；无 session';
  });

  await test('R3-N20', '60s＋上海自然日≤10 跨用途共享；并发预留≤1；同键重放不重发；异载荷冲突', async function () {
    reset();
    setSender();
    const first = await sendEvent(PHONE, 'login', key());
    assert.equal(first.code, 0);
    assert.equal(sent.length, 1);
    const tooSoon = await sendEvent(PHONE, 'login');
    assert.equal(tooSoon.code, 'RETRYABLE');
    assert.ok(tooSoon.retryAfterSeconds >= 1 && tooSoon.retryAfterSeconds <= 60);
    const crossPurpose = await sendEvent(PHONE, 'register');
    assert.equal(crossPurpose.code, 'RETRYABLE', '跨用途必须共享额度');
    const sameKeyId = key();
    reset();
    setSender();
    const a = await sendEvent(PHONE, 'login', sameKeyId);
    assert.equal(a.code, 0);
    const b = await sendEvent(PHONE, 'login', sameKeyId);
    assert.equal(b.code, 0);
    assert.equal(b.data.challengeId, a.data.challengeId);
    assert.equal(sent.length, 1, '同键同载荷不得重复发送');
    const conflict = await sendEvent(PHONE, 'register', sameKeyId);
    assert.equal(conflict.code, 'IDEMPOTENCY_CONFLICT');
    const today = phoneCode.shanghaiDayKey(Date.now());
    setThrottle(PHONE, { lastSentAt: Date.now() - 61000, dayKey: today, dayCount: 10, updatedAt: Date.now() });
    const daily = await sendEvent(PHONE, 'login');
    assert.equal(daily.code, 'RETRYABLE');
    assert.ok(daily.retryAfterSeconds >= 1 && daily.retryAfterSeconds <= 86400);
    setThrottle(PHONE, { lastSentAt: Date.now() - 61000, dayKey: '2000-01-01', dayCount: 10, updatedAt: Date.now() });
    const nextDay = await sendEvent(PHONE, 'login');
    assert.equal(nextDay.code, 0, '自然日变更后额度重置：' + codeOf(nextDay));

    reset();
    const phoneHold = setHeldSender();
    const concurrentPhoneA = sendEvent(PHONE, 'login', key());
    await waitFor(function () { return sent.length === 1; }, 'phone concurrency sender');
    const concurrentPhoneB = sendEvent(PHONE, 'login', key());
    const concurrentPhoneBLate = await concurrentPhoneB;
    assert.equal(concurrentPhoneBLate.code, 'RETRYABLE', '同手机号并发第二个请求必须被额度门拒绝');
    phoneHold.release();
    const concurrentPhoneAEarly = await concurrentPhoneA;
    assert.equal(concurrentPhoneAEarly.code, 0);
    assert.equal(sent.length, 1);
    assert.equal(rows('auth_challenges').length, 1);
    assert.equal(rows('auth_throttle')[0].dayCount, 1);

    reset();
    const requestHold = setHeldSender();
    const concurrentRequestId = key();
    const concurrentRequestA = sendEvent(PHONE, 'login', concurrentRequestId);
    await waitFor(function () { return sent.length === 1; }, 'same-key concurrency sender');
    const concurrentRequestB = sendEvent(PHONE, 'login', concurrentRequestId);
    const concurrentRequestBLate = await concurrentRequestB;
    assert.equal(concurrentRequestBLate.code, 'RETRYABLE', '同键并发只能等待原请求，不得重发');
    requestHold.release();
    const concurrentRequestAEarly = await concurrentRequestA;
    assert.equal(concurrentRequestAEarly.code, 0);
    const concurrentReplay = await sendEvent(PHONE, 'login', concurrentRequestId);
    assert.equal(concurrentReplay.code, 0);
    assert.equal(concurrentReplay.data.challengeId, concurrentRequestAEarly.data.challengeId);
    assert.equal(sent.length, 1);
    assert.equal(rows('auth_challenges').length, 1);

    reset();
    const conflictHold = setHeldSender();
    const conflictRequestId = key();
    const conflictOriginal = sendEvent(PHONE, 'login', conflictRequestId);
    await waitFor(function () { return sent.length === 1; }, 'conflict sender');
    const conflictChanged = sendEvent(UNREGISTERED, 'login', conflictRequestId);
    assert.equal((await conflictChanged).code, 'IDEMPOTENCY_CONFLICT');
    conflictHold.release();
    assert.equal((await conflictOriginal).code, 0);

    reset();
    let failedAttempts = 0;
    authAccount._test.setSmsSender(async function () {
      failedAttempts += 1;
      throw new Error('synthetic-provider-failure');
    });
    const failedKey = key();
    const failed = await sendEvent(PHONE, 'login', failedKey);
    assert.equal(failed.code, 'SERVICE_UNAVAILABLE');
    assert.equal(failedAttempts, 1);
    assert.equal(rows('auth_challenges').length, 1);
    assert.equal(rows('auth_challenges')[0].used, true);
    assert.equal(rows('auth_challenges')[0].deliveryState, 'failed');
    assert.equal(rows('auth_throttle')[0].dayCount, 1, '供应商失败仍占用发送额度');
    const failedReplay = await sendEvent(PHONE, 'login', failedKey);
    assert.equal(failedReplay.code, 'SERVICE_UNAVAILABLE');
    assert.equal(failedAttempts, 1, '同键重放不得重新调用供应商');

    reset();
    const unknownHold = setHeldSender();
    const unknownKey = key();
    const unknownPending = sendEvent(PHONE, 'login', unknownKey);
    await waitFor(function () { return sent.length === 1; }, 'unknown-result sender');
    mock.breakCollection('request_keys');
    unknownHold.release();
    const unknownResult = await unknownPending;
    assert.equal(unknownResult.code, 'RETRYABLE');
    assert.equal(rows('auth_challenges')[0].deliveryState, 'reserved', '最终化未知时挑战不得可验证');
    assert.equal(rows('request_keys')[0].resultState, 'SENDING');
    const preserved = snapAll();
    mock.reset(preserved);
    mock.setOpenid(wx.OPENID);
    const unknownReplay = await sendEvent(PHONE, 'login', unknownKey);
    assert.equal(unknownReplay.code, 'RETRYABLE');
    assert.equal(sent.length, 1, '发送结果未知时不得自动重发');
    return '60s/跨用途共享/并发预留≤1/同键不重发/异载荷冲突/自然日重置/供应商失败与结果未知均不重发';
  });

  await test('R3-N21', '用途/手机号/来源隔离；客户联系手机号不能替代已验证 phone 凭证', async function () {
    reset();
    setSender();
    const regCid = 'chg_r3_reg_' + crypto.randomBytes(6).toString('hex');
    const regCode = '246810';
    addChallenge({
      _id: regCid, purpose: 'register', targetHash: targetHash(PHONE), codeHash: codeHash(regCid, regCode),
      attempts: 0, used: false, createdAt: Date.now(), expiresAt: Date.now() + 300000,
    });
    const wrongPurpose = await loginEvent(PHONE, regCid, regCode);
    assert.equal(wrongPurpose.code, 'LOGIN_FAILED');
    assert.equal(challengeOf(regCid).used, false);
    reset();
    setSender();
    const cid = await sendLogin(PHONE);
    const code = sent[0].code;
    const wrongPhone = await loginEvent(UNREGISTERED, cid, code);
    assert.equal(wrongPhone.code, 'LOGIN_FAILED');
    assert.equal(challengeOf(cid).used, false);
    const oldOpenid = wx.OPENID;
    wx.OPENID = 'openid-other-source';
    const wrongSource = await loginEvent(PHONE, cid, code);
    assert.equal(wrongSource.code, 'LOGIN_FAILED');
    assert.equal(challengeOf(cid).used, false);
    wx.OPENID = oldOpenid;
    const clean = await sendLogin(UNREGISTERED);
    const unregCode = sent[sent.length - 1].code;
    const substitute = await loginEvent(UNREGISTERED, clean, unregCode);
    assert.equal(substitute.code, 'REGISTRATION_REQUIRED');
    assert.equal(rows('accounts').length, 1, '不得据客户联系手机号建号/登录');
    return 'register码作login=拒绝；改手机号/来源=拒绝；联系手机号≠凭证';
  });

  await test('R3-N22', '同码双设备/重复消费≤1；无半签发；明文/秘密持久0', async function () {
    reset();
    setSender();
    const cid = await sendLogin(PHONE);
    const code = sent[0].code;
    const loginKey = key();
    const first = await loginEvent(PHONE, cid, code, loginKey);
    assert.equal(first.code, 0, 'first login: ' + codeOf(first));
    assert.ok(first.data.sessionToken);
    assert.equal(first.data.accountId, ACCOUNT);
    assert.equal(first.data.nextIdentity, 'user');
    assert.equal(first.data.routeState, 'ready');
    assert.equal(first.data.tenant, TENANT);
    assert.equal(first.data.tenantDisplayName, DISPLAY_NAME);
    assert.equal(first.data.sessionExpiresAt, first.data.expiresAt);
    assert.equal(first.data.contextExpiresAt, null);
    assert.ok(first.data.identities.indexOf('user') !== -1);
    const second = await loginEvent(PHONE, cid, code);
    assert.equal(second.code, 'LOGIN_CODE_USED');
    const replay = await loginEvent(PHONE, cid, code, loginKey);
    assert.equal(replay.code, 'LOGIN_CODE_USED');
    assert.equal(rows('account_sessions').length, 1);
    assert.equal(challengeOf(cid).used, true);
    const keyRows = rows('request_keys');
    assert.ok(keyRows.length >= 1);
    const loginKeys = keyRows.filter(function (r) { return r.action === 'phoneCodeLogin'; });
    assert.equal(loginKeys.length, 1);
    assert.equal(loginKeys[0].resultData.outcome, 'SUCCESS');
    assert.equal(loginKeys[0].resultData.sessionToken, undefined);
    assert.ok(JSON.stringify(keyRows).indexOf('sessionToken') === -1);
    assert.ok(JSON.stringify(rows('auth_challenges')).indexOf('"code"') === -1);

    reset();
    setSender();
    const concurrentCid = await sendLogin(PHONE);
    const concurrentCode = sent[0].code;
    const concurrent = await Promise.all([
      loginEvent(PHONE, concurrentCid, concurrentCode),
      loginEvent(PHONE, concurrentCid, concurrentCode),
    ]);
    assert.equal(concurrent.filter(function (r) { return r.code === 0; }).length, 1, '同码并发成功必须恰好 1');
    assert.equal(concurrent.filter(function (r) { return r.code === 'LOGIN_CODE_USED'; }).length, 1, '并发落败方必须看到已使用');
    assert.equal(rows('account_sessions').length, 1);
    assert.equal(challengeOf(concurrentCid).used, true);

    reset();
    setSender();
    const cid2 = await sendLogin(PHONE);
    const code2 = sent[0].code;
    mock.breakCollection('account_sessions');
    const half = await loginEvent(PHONE, cid2, code2);
    assert.equal(half.code, 'RETRYABLE');
    assert.equal(challengeOf(cid2).used, false, 'session 失败必须回滚挑战消费');
    assert.equal(rows('request_keys').filter(function (r) { return r.action === 'phoneCodeLogin'; }).length, 0, '半签发不得残留 phoneCodeLogin 幂等键');
    reset();
    setSender();
    const cid3 = await sendLogin(PHONE);
    const retried = await loginEvent(PHONE, cid3, sent[0].code);
    assert.equal(retried.code, 0);
    assert.equal(rows('account_sessions').length, 1);
    return '首登成功（契约字段齐全）；同码并发成功≤1；二次/同键=LOGIN_CODE_USED；无明文/session 回放；半签发回滚';
  });

  await test('R3-N23', '未注册不泄露存在性且不建号；停用=LOGIN_FAILED；伪造 role/tenant 拒绝', async function () {
    reset();
    setSender();
    const reg = await sendEvent(PHONE, 'login');
    const unreg = await sendEvent(UNREGISTERED, 'login');
    assert.equal(reg.code, 0);
    assert.equal(unreg.code, 0);
    assert.deepEqual(Object.keys(reg.data).sort(), Object.keys(unreg.data).sort(), '发码阶段形态必须一致');
    const unregCode = sent.filter(function (x) { return x.phone === UNREGISTERED; })[0].code;
    const required = await loginEvent(UNREGISTERED, unreg.data.challengeId, unregCode);
    assert.equal(required.code, 'REGISTRATION_REQUIRED');
    assert.equal(rows('accounts').length, 1);
    assert.equal(rows('account_sessions').length, 0);
    reset({ accounts: [accountRow('inactive')] });
    setSender();
    const cid = await sendLogin(PHONE);
    const disabled = await loginEvent(PHONE, cid, sent[0].code);
    assert.equal(disabled.code, 'LOGIN_FAILED');
    assert.equal(rows('account_sessions').length, 0);
    reset();
    setSender();
    const cid2 = await sendLogin(PHONE);
    const forged = await call({
      action: 'phoneCodeLogin', phoneE164: PHONE, challengeId: cid2, code: sent[0].code,
      clientRequestId: key(), role: 'admin', tenantId: TENANT,
    });
    assert.equal(forged.code, 'INVALID_PARAM');
    return '发码形态一致；未注册=REGISTRATION_REQUIRED 不建号；停用=LOGIN_FAILED；伪造身份=INVALID_PARAM';
  });

  results.push({
    caseId: 'R3-N24', desc: '真实短信成功→登录→退出/恢复（真实送达＋服务端核验＋W/CLOUD/D/R）',
    result: 'BLOCKED', note: '真实短信供应商/模板/费用/测试号未授权；无真实送达与真机证据，按规则 BLOCKED 不冒称 PASS',
  });
  console.log('R3-N24 BLOCKED 真实短信/真云/真机未授权（未执行）');

  const pass = results.filter(function (r) { return r.result === 'PASS'; }).length;
  const fail = results.filter(function (r) { return r.result === 'FAIL'; }).length;
  const blocked = results.filter(function (r) { return r.result === 'BLOCKED'; }).length;
  console.log('PHONE-CODE PASS=' + pass + ' FAIL=' + fail + ' BLOCKED=' + blocked + ' MOCK_ONLY; CLOUD/SMS/DEVICE/R NOT VERIFIED');

  const emitIndex = process.argv.indexOf('--emit');
  if (emitIndex !== -1) {
    const dir = path.resolve(process.cwd(), String(process.argv[emitIndex + 1] || ''));
    const allowedRoot = path.join(ROOT, 'output', 'jade-v2-1', 'R3', 'B');
    if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) throw new Error('--emit 只允许写在 output/jade-v2-1/R3/B/ 下');
    fs.mkdirSync(dir, { recursive: true });
    const src = function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
    };
    fs.writeFileSync(path.join(dir, 'phone-code-results.json'), JSON.stringify({
      task: 'R3-B02', spec: 'JADE-V2.1-R3-20261019', date: new Date().toISOString().slice(0, 10),
      environment: 'local(mock-cloud＋合成夹具＋内存 mock 发送器)',
      cases: results,
      counts: { total: results.length, pass: pass, fail: fail, blocked: blocked },
      sources: {
        authAccount: src('cloudfunctions/authAccount/index.js'),
        phoneCode: src('cloudfunctions/authAccount/lib/phone-code.js'),
        smsSender: src('cloudfunctions/authAccount/lib/sms-sender.js'),
        runner: src('tools/local-test/jade-v2-1/run-r3-phone-code.js'),
      },
      smsConfig: smsSender.describeConfig(),
      unverified: [
        '真实短信供应商/模板/费用/测试号：未授权（SERVICE_UNAVAILABLE）',
        '真实云事务/并发/索引：未验证',
        '微信编译/真机/Android/iPhone/独立审查：未执行',
      ],
    }, null, 2) + '\n', 'utf8');
  }
  process.exitCode = fail ? 1 : 0;
}

module.exports = { seed, reset, call, sendEvent, loginEvent, rows, challengeOf, key, PHONE, UNREGISTERED };

if (require.main === module) main().catch(function (err) { console.error('RUNNER_FAILURE ' + ((err && err.message) || err)); process.exitCode = 1; });
