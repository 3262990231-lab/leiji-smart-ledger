/**
 * JADE-V2-B02 run-auth —— 认证/身份上下文/安全离线用例（SEC-05/07/08、AUTH-01…06、A1–A5）。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-auth.js
 *   node tools/local-test/jade-v2/run-auth.js --emit output/jade-v2-delivery/B02
 *   （--emit 只允许写仓库 output/jade-v2-delivery/ 下：auth-results.json、run-auth.log，
 *     并与其后运行的 run-activation.js 合并出 test-results.json）
 *
 * LIMIT: 内存替身＋合成夹具；真实云/短信/微信/真机未验证。A2/A3/A5 完成后仍需 X 复验才谈 MIG。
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

const mockCloud = require(MOCK);
const originalWXContext = mockCloud.getWXContext.bind(mockCloud);
// Test-owned trusted runtime envelope; never accept these values from event.
mockCloud.getWXContext = () => ({ ...originalWXContext(), APPID: 'r2test-auth-app', ENV: 'offline-only' });
const mock = mockCloud.__mock;
const phoneTransportOpenId = crypto.randomBytes(24).toString('hex');
const authAccount = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'context-v2.js'));
const sessionLib = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'session.js'));
const credentials = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'credentials.js'));
const phoneCodeLib = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'phone-code.js'));
const accountMap = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'account-map.js'));
const dryrun = require(path.join(ROOT, 'tools', 'jade-v2-migration-dryrun.js'));
const redeem = require(path.join(ROOT, 'cloudfunctions', 'activationService', 'lib', 'redeem.js'));

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'auth.json'), 'utf8'));
const HEAD = JSON.parse(fs.readFileSync(
  path.join(ROOT, 'output', 'jade-v2-delivery', 'X00', 'baseline-B02.json'), 'utf8'
)).head;

const TEST_PASSWORD = 'Passw0rd-Long-01';
const NEW_PASSWORD = 'Passw0rd-Long-02';
const AE_CONFIG = {
  appId: 'r2test-auth-app', environmentId: 'offline-only',
  termsVersion: 'r2-ae-terms', privacyVersion: 'r2-ae-privacy',
  termsText: '离线测试条款', privacyText: '离线测试隐私',
};
const AE_CONSENT = { termsVersion: AE_CONFIG.termsVersion, privacyVersion: AE_CONFIG.privacyVersion };
const AE_REVISION = 'ae-20261029-v1';
authAccount._test.setEntryConfig(AE_CONFIG);
authAccount._test.setHmacKey(crypto.randomBytes(32).toString('hex'));

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function accountById(id) {
  return F.accounts.filter(function (row) { return row.accountId === id; })[0];
}

function seedBase(extra) {
  const seed = {
    accounts: F.accounts.map(function (row) { return Object.assign({ _id: row.accountId }, row); }),
    tenant_memberships: F.memberships.map(function (row) { return Object.assign({ _id: row.memberId }, row); }),
    owner_entitlements: F.entitlements.map(function (row) { return Object.assign({ _id: 'ent_' + row.accountId }, row); }),
    tenant_settings: F.tenantSettings.map(function (row) { return Object.assign({ _id: row.tenantId }, row); }),
    account_credentials: [],
    account_sessions: [],
    auth_challenges: [],
    auth_throttle: [],
    request_keys: [],
    activation_codes: F.activationCodes.map(function (row) {
      return { _id: redeem.activationCodeHash(row.code), code: row.code, state: row.state, issuedBy: row.issuedBy };
    }),
    users: F.legacy.users.map(function (row, index) { return Object.assign({ _id: 'u' + index }, row); }),
  };
  return Object.assign(seed, extra || {});
}

function sessionRecordFor(accountId, authVersion, openid) {
  const sourceOpenId = openid || originalWXContext().OPENID || phoneTransportOpenId;
  const account = accountById(accountId);
  const built = sessionLib.buildSessionRecord({
    accountId: accountId,
    transportOpenId: sourceOpenId,
    appId: 'r2test-auth-app',
    environmentId: 'offline-only',
    authVersion: authVersion === undefined ? account.authVersion : authVersion,
    securityVersion: account.securityVersion,
    now: Date.now(),
  });
  return { token: built.token, record: Object.assign({ _id: 'sess_' + accountId + '_' + Math.random().toString(16).slice(2, 8) }, built.record) };
}

function contextRecordFor(accountId, identity, opts) {
  const o = opts || {};
  const built = contextV2.buildContextRecord({
    accountId: accountId,
    identity: identity,
    tenantId: o.tenantId === undefined ? 'leicheng' : o.tenantId,
    memberId: o.memberId === undefined ? null : o.memberId,
    role: o.role === undefined ? null : o.role,
    authVersion: o.authVersion === undefined ? accountById(accountId).authVersion : o.authVersion,
    now: o.now === undefined ? Date.now() : o.now,
    ttlMs: o.ttlMs,
  });
  return { token: built.token, record: Object.assign({ _id: 'ctx_' + accountId + '_' + Math.random().toString(16).slice(2, 8) }, built.record) };
}

function challengeRow(id, purpose, phone, code, opts) {
  const o = opts || {};
  return {
    _id: id,
    purpose: purpose,
    targetHash: sha256('auth-target:' + phone),
    codeHash: sha256(id + ':' + code),
    attempts: o.attempts || 0,
    used: !!o.used,
    createdAt: Date.now() - 10000,
    expiresAt: o.expiresAt === undefined ? Date.now() + 5 * 60 * 1000 : o.expiresAt,
  };
}
function entryChallengeRow(id, phone, code, opts) {
  const row = challengeRow(id, 'entry', phone, code, opts);
  row.deliveryState = 'sent';
  row.sourceHash = phoneCodeLib.sourceHashOf(phoneCodeLib.sourceScopeOf({
    transportOpenId: originalWXContext().OPENID || phoneTransportOpenId,
    appId: 'r2test-auth-app',
    environmentId: 'offline-only',
  }));
  return row;
}
function aeProfile(identity, label) {
  return {
    identity,
    personalProfile: { displayName: '新版本人-' + label, contactPhone: '' },
    identityProfile: identity === 'owner'
      ? { tenantDisplayName: '新版代理-' + label }
      : { shopName: '新版门店-' + label, shopAddress: '' },
  };
}

function credentialRow(accountId, phone, password) {
  return {
    _id: 'cred_phone_' + sha256(phone).slice(0, 32),
    credentialId: 'cred_phone_' + sha256(phone).slice(0, 32),
    accountId: accountId,
    kind: 'phone',
    phoneE164: phone,
    password: credentials.hashPassword(password, { now: Date.now() }),
    verifiedAt: Date.now(),
  };
}

function call(event) {
  // V2.1 registration requires an explicit initial view; preserve all old
  // password/challenge/duplicate-account negatives with a legal user choice.
  if (event.action === 'register' && event.initialIdentity === undefined) event = Object.assign({ initialIdentity: 'user' }, event);
  // mock.reset clears OPENID too. These legacy phone cases test passwords and
  // challenges, not a missing runtime source; R2's dedicated suite covers that
  // refusal explicitly without this helper. No event-derived source is used.
  if (['register', 'loginOrRegister', 'passwordLogin', 'switchIdentity', 'enableDeviceResume', 'resumeDevice', 'logout', 'refreshContext'].includes(event.action) &&
      !originalWXContext().OPENID) mock.setOpenid(phoneTransportOpenId);
  if (event.action === 'sendCode' && ['entry', 'login'].includes(event.purpose) &&
      !originalWXContext().OPENID) mock.setOpenid(phoneTransportOpenId);
  return authAccount.main(event);
}

function idem(tag) {
  return 'req-' + tag + '-' + crypto.randomBytes(6).toString('hex');
}

let smsBox = null;
function captureSms() {
  smsBox = { sent: [] };
  authAccount._test.setSmsSender(function (phone, code, purpose) {
    smsBox.sent.push({ phone: phone, code: code, purpose: purpose });
  });
  return smsBox;
}

const results = [];

async function scenario(id, desc, seed, fn) {
  authAccount._test.setSmsSender(null);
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
  // ---------- A1 财务能力表（C00-F1）----------
  await scenario('B02-A1', 'finance 具备 members.assign、不具改角色/代理（能力表 fail-closed）', seedBase(), async function () {
    const finance = accountMap.capabilitiesFor('user', 'finance');
    const accountCaps = accountMap.capabilitiesFor('account', null);
    const sales = accountMap.capabilitiesFor('user', 'sales');
    return {
      pass: finance.indexOf('members.assign') !== -1 &&
        finance.indexOf('role.change') === -1 && finance.indexOf('agent.change') === -1 &&
        sales.indexOf('members.assign') === -1 && accountCaps.length === 0,
      note: 'finance=' + finance.join(',') + ' | account=' + accountCaps.length + ' sales含assign=' + (sales.indexOf('members.assign') !== -1),
    };
  });

  // ---------- A4 保留字段补 identity/authVersion ----------
  await scenario('B02-A4', 'identity/authVersion 伪造成 getContext → INVALID_PARAM（15 项全拒）', seedBase(), async function () {
    const ctx = contextRecordFor('acct-user-a', 'user', { memberId: 'mem-user-a', role: 'user', tenantId: 'leicheng' });
    mock.snapshot('account_sessions');
    mock.reset(seedBase({ account_sessions: [ctx.record] }));
    const fields = authAccount._test.constants.reservedFields;
    const codes = [];
    for (let i = 0; i < fields.length; i += 1) {
      const event = { schemaVersion: 2, action: 'getContext', contextToken: ctx.token };
      event[fields[i]] = 'forged';
      codes.push((await call(event)).code);
    }
    return {
      pass: fields.length === 15 && codes.every(function (c) { return c === 'INVALID_PARAM'; }),
      note: '字段数=' + fields.length + ' codes=' + codes.join(','),
    };
  });

  // ---------- A5 双来源计数（含负例）----------
  await scenario('B02-A5', 'mappingPairs 改双来源计数：裁剪候选必须 FAIL（非恒真）', seedBase(), async function () {
    const legacy = dryrunLegacyUsers();
    const okPlan = accountMap.buildDryRunPlan(legacy, []);
    const cutPlan = accountMap.buildDryRunPlan(legacy, [], { select: function (user, index) { return index !== 0; } });
    return {
      pass: okPlan.total === okPlan.mappingPairs && okPlan.mappingAligned === true &&
        cutPlan.total === legacy.length && cutPlan.mappingPairs === legacy.length - 1 &&
        cutPlan.mappingAligned === false && cutPlan.unmappedCount === 1,
      note: '默认 total/pairs=' + okPlan.total + '/' + okPlan.mappingPairs + ' 裁剪后=' +
        cutPlan.total + '/' + cutPlan.mappingPairs + ' aligned=' + cutPlan.mappingAligned,
    };
  });

  // ---------- A2 note 白名单化 + 敏感扫描 ----------
  await scenario('B02-A2', 'note 模板化＋conflictId 白名单＋输出敏感扫描可拒绝（固定掩码密钥，确定性重放）', seedBase(), async function () {
    const plan = accountMap.buildDryRunPlan([], [{
      conflictId: 'Cred-X!', kind: 'credential_phone_taken',
      phone: '13900001234', note: '冲突：手机 13900001234 已被占用',
    }], { maskKey: 'b02-a2-scan-key' });
    const serialized = JSON.stringify(plan);
    const note = (plan.mappingConflicts[0] || {}).note || '';
    const scanLeak = accountMap.scanSensitive(serialized);
    const scanMobile = accountMap.scanSensitive('联系 13900001234');
    const scanId = accountMap.scanSensitive('证件 110101199001011234');
    const scanEmail = accountMap.scanSensitive('a@b.com');
    const scanLong = accountMap.scanSensitive('流水号 1234567890123456');
    // R-JV2-B02-01：掩码引用 `h#<hex16>` 不参与敏感匹配（曾经的假阳性根因）。
    const scanMaskMobile = accountMap.scanSensitive('h#15205336802abcde');
    const scanMaskLong = accountMap.scanSensitive('h#1234567890123456');
    const report = dryrun.buildReport(ROOT, { maskKey: 'b02-a2-scan-key' });
    const reportScan = accountMap.scanSensitive(dryrun.renderText(report) + JSON.stringify(report));
    return {
      pass: plan.mappingConflicts[0].conflictId === 'unlisted-conflict-0' &&
        note === accountMap.NOTE_TEMPLATES.credential_phone_taken &&
        serialized.indexOf('13900001234') === -1 && serialized.indexOf('Cred-X') === -1 &&
        scanLeak.clean === true &&
        scanMobile.hits.indexOf('cn_mobile') !== -1 && scanId.hits.indexOf('id_card') !== -1 &&
        scanEmail.hits.indexOf('email') !== -1 && scanLong.hits.indexOf('long_digits') !== -1 &&
        scanMaskMobile.clean === true && scanMaskLong.clean === true &&
        reportScan.clean === true && report.invariants.notesWhitelisted === true,
      note: 'note=' + note + ' id=' + plan.mappingConflicts[0].conflictId + ' 输出扫描=' + scanLeak.clean +
        ' 注入命中=' + scanMobile.hits.join(',') + ' 掩码引用豁免=' + scanMaskMobile.clean + '/' + scanMaskLong.clean +
        ' 报告扫描=' + reportScan.clean,
    };
  });

  // ---------- A3 HMAC 掩码 ≥64bit ----------
  await scenario('B02-A3', 'maskRef=HMAC-SHA256(运行密钥)截断 64bit：同键稳定、跨键不可链接、不可靶向还原', seedBase(), async function () {
    const keyA = accountMap.createMasker('key-A');
    const keyB = accountMap.createMasker('key-B');
    const phone = '13800000042';
    const refA1 = keyA.mask(phone);
    const refA2 = keyA.mask(phone);
    const refB = keyB.mask(phone);
    let legacyHits = 0;
    for (let i = 0; i < 1000; i += 1) {
      const candidate = '13800000' + String(i).padStart(4, '0');
      if ('h#' + sha256(candidate).slice(0, 16) === refA1) legacyHits += 1;
    }
    return {
      pass: refA1 === refA2 && refA1 !== refB && refA1.length === 18 &&
        refA1.indexOf('h#') === 0 && legacyHits === 0,
      note: '长度=' + refA1.length + ' 同键稳定=' + (refA1 === refA2) + ' 跨键不同=' + (refA1 !== refB) +
        ' 靶向枚举命中=' + legacyHits,
    };
  });

  // ---------- 四份 context-v2 逐字节一致（X 补充回执：不同步必须 FAIL）----------
  await scenario('B02-CTX', 'context-v2 四份副本逐字节一致（run-auth 断言 SHA256 全等）', seedBase(), async function () {
    const copies = [
      'cloudfunctions/authAccount/lib/context-v2.js',
      'cloudfunctions/activationService/lib/context-v2.js',
      'cloudfunctions/tenantSettings/lib/context-v2.js',
      'cloudfunctions/login/lib/context-v2.js',
    ];
    const rows = copies.map(function (rel) {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { rel: rel, bytes: buf.length, sha: sha256(buf.toString('utf8')) };
    });
    const first = rows[0];
    const allEqual = rows.every(function (row) { return row.sha === first.sha && row.bytes === first.bytes; });
    return {
      pass: allEqual,
      note: '4/4 一致=' + allEqual + ' bytes=' + first.bytes + ' sha=' + first.sha.slice(0, 16) +
        ' 副本=' + rows.map(function (row) { return row.rel.split('/')[1] + ':' + row.sha.slice(0, 8); }).join(','),
    };
  });

  function dryrunLegacyUsers() {
    const fixture = JSON.parse(fs.readFileSync(dryrun.FIXTURE_PATH, 'utf8'));
    return fixture.legacy.users;
  }

  // ---------- SEC-05 停用/改岗即时撤权 ----------
  await scenario('SEC-05', '停用/改岗后旧 context 立即 CONTEXT_EXPIRED（fail-closed）', seedBase(), async function () {
    const s1 = sessionRecordFor('acct-staff-a', 1);
    mock.reset(seedBase({ account_sessions: [s1.record] }));
    const sid = { schemaVersion: 2, action: 'switchIdentity', sessionToken: s1.token, identity: 'user', clientRequestId: idem('sw') };
    const switched = await call(sid);
    const ctx1 = switched.data.contextToken;
    const ctxRow = mock.snapshot('account_sessions').filter(function (row) { return row.kind === 'context'; })[0];
    // V2.1 switch already advances authVersion. A later role change must
    // advance from that actual version, not reset it to the same value.
    const seed2 = seedBase({ account_sessions: [Object.assign({}, ctxRow)] });
    seed2.accounts = seed2.accounts.map(function (a) { return a._id === 'acct-staff-a' ? Object.assign({}, a, { authVersion: ctxRow.authVersion + 1 }) : a; });
    mock.reset(seed2);
    const afterRoleChange = await call({ schemaVersion: 2, action: 'getContext', contextToken: ctx1 });
    const ctx2 = contextRecordFor('acct-staff-a', 'user', { memberId: 'mem-staff-a', role: 'staff', tenantId: 'leicheng', authVersion: 2 });
    const seed3 = seedBase();
    seed3.accounts = seed3.accounts.map(function (a) { return a._id === 'acct-staff-a' ? Object.assign({}, a, { authVersion: 2 }) : a; });
    seed3.tenant_memberships = seed3.tenant_memberships.map(function (m) { return m._id === 'mem-staff-a' ? Object.assign({}, m, { isActive: false }) : m; });
    seed3.account_sessions = [ctx2.record];
    mock.reset(seed3);
    const afterDisable = await call({ schemaVersion: 2, action: 'getContext', contextToken: ctx2.token });
    return {
      pass: switched.code === 0 && afterRoleChange.code === 'CONTEXT_EXPIRED' &&
        afterDisable.code === 'CONTEXT_EXPIRED',
      note: '改岗后=' + afterRoleChange.code + ' 停用后=' + afterDisable.code,
    };
  });

  // ---------- SEC-07 日志与存储（静态面）----------
  await scenario('SEC-07', '新代码日志不含敏感字段；口令/令牌不明文落库（静态+快照）', seedBase(), async function () {
    const files = ['cloudfunctions/authAccount/index.js', 'cloudfunctions/tenantSettings/index.js', 'cloudfunctions/activationService/index.js'];
    const violations = [];
    files.forEach(function (file) {
      const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
      const logs = text.match(/console\.(log|error|warn)\([\s\S]*?\);/g) || [];
      logs.forEach(function (line) {
        if (/openid|phoneE164|\.password|sessionToken|contextToken|activationCode|challengeId|clientRequestId/i.test(line)) {
          violations.push(file);
        }
      });
    });
    const phone = F.phones.plain;
    const cred = credentialRow('acct-user-a', phone, TEST_PASSWORD);
    mock.reset(seedBase({ account_credentials: [cred] }));
    const login = await call({ schemaVersion: 2, action: 'passwordLogin', phoneE164: phone, password: TEST_PASSWORD });
    const snapshotText = JSON.stringify({ c: mock.snapshot('account_credentials'), s: mock.snapshot('account_sessions') });
    const regText = JSON.stringify(login.data || {});
    return {
      pass: violations.length === 0 &&
        snapshotText.indexOf(TEST_PASSWORD) === -1 &&
        snapshotText.indexOf(login.data.sessionToken) === -1 &&
        regText.indexOf('password') === -1 && regText.indexOf('salt') === -1 &&
        login.code === 0,
      note: '日志违规=' + violations.length + ' 明文口令落库=' + (snapshotText.indexOf(TEST_PASSWORD) !== -1) +
        ' 令牌落库=' + (snapshotText.indexOf(login.data.sessionToken) !== -1) + '（云侧日志/权限未验证）',
    };
  });

  // ---------- SEC-08 幂等载荷冲突 ----------
  await scenario('SEC-08', 'sendCode 同键同载重放=原 challenge 且不重复发；改载=IDEMPOTENCY_CONFLICT', seedBase(), async function () {
    const box = captureSms();
    const phone = F.phones.plain;
    const key = idem('send');
    const first = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: phone, purpose: 'register', clientRequestId: key });
    const replay = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: phone, purpose: 'register', clientRequestId: key });
    const changed = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: F.phones.bind, purpose: 'register', clientRequestId: key });
    return {
      pass: first.code === 0 && replay.code === 0 &&
        replay.data.challengeId === first.data.challengeId &&
        box.sent.length === 1 &&
        mock.snapshot('auth_challenges').length === 1 &&
        changed.code === 'IDEMPOTENCY_CONFLICT',
      note: 'challenge 同=' + (replay.data.challengeId === first.data.challengeId) +
        ' 发送次数=' + box.sent.length + ' 改载=' + changed.code,
    };
  });

  // ---------- R3-B02 兼容：login 用途、可信来源、phone 凭证、未注册不建号 ----------
  await scenario('R3-B02-COMPAT', 'login 发码绑定可信来源；challenge 无明文；未注册只提示注册', seedBase({
    account_credentials: [credentialRow('acct-user-a', F.phones.plain, TEST_PASSWORD)],
  }), async function () {
    mock.setOpenid(phoneTransportOpenId);
    const box = captureSms();
    const loginSend = await call({
      schemaVersion: 2, action: 'sendCode', phoneE164: F.phones.plain, purpose: 'login', clientRequestId: idem('r3-login'),
    });
    const challenge = loginSend.code === 0
      ? mock.snapshot('auth_challenges').find(function (row) { return row._id === loginSend.data.challengeId; })
      : null;
    const unregSend = await call({
      schemaVersion: 2, action: 'sendCode', phoneE164: F.phones.bind, purpose: 'login', clientRequestId: idem('r3-unreg'),
    });
    const unregSms = box.sent.find(function (row) { return row.phone === F.phones.bind; });
    const unregLogin = unregSend.code === 0 && unregSms
      ? await call({
        schemaVersion: 2, action: 'phoneCodeLogin', phoneE164: F.phones.bind,
        challengeId: unregSend.data.challengeId, code: unregSms.code, clientRequestId: idem('r3-unreg-login'),
      })
      : null;
    const persistent = JSON.stringify({ challenge: challenge, requestKeys: mock.snapshot('request_keys') });
    return {
      pass: loginSend.code === 0 && !!challenge &&
        /^[a-f0-9]{64}$/.test(String(challenge.sourceHash || '')) &&
        challenge.code === undefined && challenge.deliveryState === 'sent' &&
        unregSend.code === 0 && unregLogin && unregLogin.code === 'REGISTRATION_REQUIRED' &&
        mock.snapshot('account_credentials').length === 1 && mock.snapshot('account_sessions').length === 0 &&
        box.sent.every(function (row) { return persistent.indexOf('"' + row.code + '"') === -1; }),
      note: 'login发码=' + loginSend.code + ' sourceHash64=' + /^[a-f0-9]{64}$/.test(String(challenge && challenge.sourceHash || '')) +
        ' delivery=' + (challenge && challenge.deliveryState) + ' 未注册=' + (unregLogin && unregLogin.code) +
        ' 新建号=0 快速明文0',
    };
  });

  // ---------- AUTH-01 双身份分流与基础上下文 ----------
  await scenario('AUTH-01', 'user/staff/sales/finance 分流；未开通 owner 只拿基础上下文且被经营动作拒', seedBase(), async function () {
    const roles = [
      ['acct-user-a', 'mem-user-a', 'user'],
      ['acct-staff-a', 'mem-staff-a', 'staff'],
      ['acct-sales-a', 'mem-sales-a', 'sales'],
      ['acct-finance-a', 'mem-finance-a', 'finance'],
    ];
    const roleResults = [];
    for (let i = 0; i < roles.length; i += 1) {
      const accountId = roles[i][0];
      const s = sessionRecordFor(accountId);
      mock.reset(seedBase({ account_sessions: [s.record] }));
      const sw = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: s.token, identity: 'user', clientRequestId: idem('sw' + i) });
      const ctx = await call({ schemaVersion: 2, action: 'getContext', contextToken: sw.data.contextToken });
      roleResults.push(sw.code === 0 && ctx.code === 0 && ctx.data.role === roles[i][2]);
    }
    const ownerSession = sessionRecordFor('acct-owner-a');
    mock.reset(seedBase({ account_sessions: [ownerSession.record] }));
    const ownerSwitch = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: ownerSession.token, identity: 'owner', clientRequestId: idem('swowner') });
    const ownerCtx = await call({ schemaVersion: 2, action: 'getContext', contextToken: ownerSwitch.data.contextToken });
    const noOwnerSession = sessionRecordFor('acct-noowner');
    mock.reset(seedBase({ account_sessions: [noOwnerSession.record] }));
    const noOwnerSwitch = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: noOwnerSession.token, identity: 'owner', clientRequestId: idem('swnoowner') });
    const baseCtx = await call({ schemaVersion: 2, action: 'getContext', contextToken: noOwnerSwitch.data.contextToken });
    const baseUpdate = await require(path.join(ROOT, 'cloudfunctions', 'tenantSettings', 'index.js')).main({
      schemaVersion: 2, action: 'get', contextToken: noOwnerSwitch.data.contextToken,
    });
    const switchForFinance = sessionRecordFor('acct-finance-a');
    mock.reset(seedBase({ account_sessions: [switchForFinance.record] }));
    const finSwitch = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: switchForFinance.token, identity: 'user', clientRequestId: idem('swfin') });
    const finCtx = await call({ schemaVersion: 2, action: 'getContext', contextToken: finSwitch.data.contextToken });
    return {
      pass: roleResults.every(function (x) { return x === true; }) &&
        ownerSwitch.code === 0 && ownerSwitch.data.needsActivation === false && ownerCtx.data.role === 'admin' &&
        noOwnerSwitch.code === 0 && noOwnerSwitch.data.needsActivation === true &&
        baseCtx.code === 0 && baseCtx.data.identity === 'account' && baseCtx.data.role === null && baseCtx.data.capabilities.length === 0 &&
        finCtx.data.capabilities.indexOf('members.assign') !== -1 &&
        baseUpdate.code === 'FORBIDDEN',
      note: '四岗=' + roleResults.join(',') + ' owner=' + ownerCtx.data.role + ' 未开通=' + noOwnerSwitch.data.needsActivation +
        ' 基础上下文=' + baseCtx.data.identity + '/caps' + baseCtx.data.capabilities.length + ' 基础上下文调经营=' + baseUpdate.code,
    };
  });

  // ---------- AUTH-02 注册/找回验证全链 ----------
  await scenario('AUTH-02', '注册/找回：错码/过期/错5次/60s/弱长密码/重复注册/一次找回', seedBase(), async function () {
    const box = captureSms();
    const phone = F.phones.recover;
    const sent = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: phone, purpose: 'entry', clientRequestId: idem('a02a') });
    const realCode = box.sent[0].code;
    const wrongCode = realCode === '000000' ? '000001' : '000000';
    const wrong = await call({
      schemaVersion: 2, action: 'loginOrRegister', method: 'phoneCode', phoneE164: phone, challengeId: sent.data.challengeId,
      code: wrongCode, registrationConsent: AE_CONSENT, clientRequestId: idem('a02b'), entryRevision: AE_REVISION,
    });
    const weak = await call({
      schemaVersion: 2, action: 'registerUsername', username: 'AeWeak_User',
      password: 'short', ...aeProfile('user', 'weak'),
      registrationConsent: AE_CONSENT, clientRequestId: idem('a02c'),
    });
    const long = await call({
      schemaVersion: 2, action: 'registerUsername', username: 'AeLong_User',
      password: 'x'.repeat(65), ...aeProfile('user', 'long'),
      registrationConsent: AE_CONSENT, clientRequestId: idem('a02d'),
    });
    const pending = await call({
      schemaVersion: 2, action: 'loginOrRegister', method: 'phoneCode', phoneE164: phone, challengeId: sent.data.challengeId,
      code: realCode, registrationConsent: AE_CONSENT, clientRequestId: idem('a02e'), entryRevision: AE_REVISION,
    });
    const complete = await call({
      schemaVersion: 2, action: 'completeRegistration', sessionToken: pending.data && pending.data.sessionToken,
      username: 'AeRecover_User', password: TEST_PASSWORD, ...aeProfile('user', 'recover'),
      registrationConsent: AE_CONSENT, expectedOnboardingVersion: 1, expectedPersonalVersion: 1,
      clientRequestId: idem('a02e-complete'),
    });
    // 60s 内重发（新 clientRequestId）
    const resend = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: phone, purpose: 'entry', clientRequestId: idem('a02f') });
    // 同 phone 再注册（直接种 challenge，避开频控）→ ACCOUNT_EXISTS
    const dupChallenge = challengeRow('chg_dup', 'register', phone, '123456');
    const createdAccount = mock.snapshot('accounts').find(function (row) { return row._id === pending.data.accountId; });
    const createdPhone = mock.snapshot('account_credentials').find(function (row) { return row.kind === 'phone'; });
    mock.reset(seedBase({
      accounts: F.accounts.map(function (a) { return Object.assign({ _id: a.accountId }, a); })
        .filter(function (a) { return a._id !== createdAccount._id; }).concat([createdAccount]),
      account_credentials: [createdPhone],
      auth_challenges: [dupChallenge],
    }));
    const dup = await call({
      schemaVersion: 2, action: 'register', phoneE164: phone, challengeId: 'chg_dup',
      code: '123456', password: TEST_PASSWORD, clientRequestId: idem('a02g'),
    });
    // 错 5 次 + 过期码（直接种 challenge）
    const fiveChallenge = entryChallengeRow('chg_five', phone, '222222');
    mock.reset(seedBase({ auth_challenges: [fiveChallenge] }));
    for (let i = 0; i < 5; i += 1) {
      await call({
        schemaVersion: 2, action: 'loginOrRegister', method: 'phoneCode', phoneE164: phone, challengeId: 'chg_five',
        code: '000000', registrationConsent: AE_CONSENT, clientRequestId: idem('a02h' + i), entryRevision: AE_REVISION,
      });
    }
    const sixth = await call({
      schemaVersion: 2, action: 'loginOrRegister', method: 'phoneCode', phoneE164: phone, challengeId: 'chg_five',
      code: '222222', registrationConsent: AE_CONSENT, clientRequestId: idem('a02i'), entryRevision: AE_REVISION,
    });
    const expired = entryChallengeRow('chg_exp', phone, '333333', { expiresAt: Date.now() - 1000 });
    mock.reset(seedBase({ auth_challenges: [expired] }));
    const expiredRes = await call({
      schemaVersion: 2, action: 'loginOrRegister', method: 'phoneCode', phoneE164: phone, challengeId: 'chg_exp',
      code: '333333', registrationConsent: AE_CONSENT, clientRequestId: idem('a02j'), entryRevision: AE_REVISION,
    });
    // 正确找回：种凭证 + recover challenge
    const recChallenge = challengeRow('chg_rec', 'recover', phone, '444444');
    mock.reset(seedBase({
      account_credentials: [credentialRow('acct-user-a', phone, TEST_PASSWORD)],
      auth_challenges: [recChallenge],
    }));
    const recover = await call({
      schemaVersion: 2, action: 'recoverPassword', phoneE164: phone, challengeId: 'chg_rec',
      code: '444444', newPassword: NEW_PASSWORD, clientRequestId: idem('a02k'),
    });
    const oldLogin = await call({ schemaVersion: 2, action: 'passwordLogin', phoneE164: phone, password: TEST_PASSWORD });
    const newLogin = await call({ schemaVersion: 2, action: 'passwordLogin', phoneE164: phone, password: NEW_PASSWORD });
    // 不泄露存在：对无凭证号码找回同样 reset:true
    const ghostChallenge = challengeRow('chg_ghost', 'recover', F.phones.bind, '555555');
    mock.reset(seedBase({ auth_challenges: [ghostChallenge] }));
    const ghost = await call({
      schemaVersion: 2, action: 'recoverPassword', phoneE164: F.phones.bind, challengeId: 'chg_ghost',
      code: '555555', newPassword: NEW_PASSWORD, clientRequestId: idem('a02l'),
    });
    return {
      pass: sent.code === 0 && wrong.code === 'AUTH_FAILED' && weak.code === 'INVALID_PARAM' &&
        long.code === 'INVALID_PARAM' && pending.code === 0 && complete.code === 0 && complete.data.completed === true &&
        resend.code === 'RETRYABLE' && resend.retryAfterSeconds > 0 &&
        dup.code === 'ACCOUNT_EXISTS' &&
        sixth.code === 'AUTH_FAILED' && expiredRes.code === 'CODE_EXPIRED' &&
        recover.code === 0 && recover.data.reset === true &&
        oldLogin.code === 'LOGIN_FAILED' && newLogin.code === 0 && ghost.data.reset === true,
      note: '错码=' + wrong.code + ' 弱=' + weak.code + ' 长=' + long.code + ' 注册=' + complete.code +
        ' 60s=' + resend.code + '/' + resend.retryAfterSeconds + ' 重复=' + dup.code + ' 错5次=' + sixth.code +
        ' 过期=' + expiredRes.code + ' 找回=' + recover.code + ' 旧密码=' + oldLogin.code + ' 新密码=' + newLogin.code,
    };
  });

  // ---------- AUTH-03 缓存隔离（服务端可证部分）----------
  await scenario('AUTH-03', '切身份/退出立即撤旧 context；两账号上下文不串租户（客户端缓存未验证）', seedBase(), async function () {
    const sa = sessionRecordFor('acct-user-a');
    mock.reset(seedBase({ account_sessions: [sa.record] }));
    const sw1 = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: sa.token, identity: 'user', clientRequestId: idem('c1') });
    const sw2 = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: sw1.data.sessionToken, identity: 'user', clientRequestId: idem('c2') });
    const oldCtx = await call({ schemaVersion: 2, action: 'getContext', contextToken: sw1.data.contextToken });
    const newCtx = await call({ schemaVersion: 2, action: 'getContext', contextToken: sw2.data.contextToken });
    const sb = sessionRecordFor('acct-owner-b');
    mock.reset(seedBase({ account_sessions: [sb.record] }));
    const swb = await call({ schemaVersion: 2, action: 'switchIdentity', sessionToken: sb.token, identity: 'owner', clientRequestId: idem('c3') });
    const ctxB = await call({ schemaVersion: 2, action: 'getContext', contextToken: swb.data.contextToken });
    const logout = await call({ schemaVersion: 2, action: 'logout', sessionToken: sa.token, clientRequestId: idem('c4') });
    return {
      pass: sw1.code === 0 && sw2.code === 0 && oldCtx.code === 'CONTEXT_EXPIRED' && newCtx.code === 0 &&
        ctxB.code === 0 && ctxB.data.tenant.tenantId === 'yincheng' && logout.code === 0 && logout.data.revoked === true,
      note: '旧context=' + oldCtx.code + ' 新context=' + newCtx.code + ' B租户=' + ctxB.data.tenant.tenantId +
        ' logout=' + logout.data.revoked + '（客户端缓存隔离归 A 线，未验证）',
    };
  });

  // ---------- AUTH-04 账号绑定与不合并 ----------
  await scenario('AUTH-04', 'bindWechat 成功/重复/冲突；同 phone 不合并；改联系 phone 不动凭证', seedBase(), async function () {
    const phone = F.phones.plain;
    const box = captureSms();
    const credA = credentialRow('acct-user-a', phone, TEST_PASSWORD);
    const credB = credentialRow('acct-owner-a', F.phones.bind, TEST_PASSWORD);
    const ctx = contextRecordFor('acct-user-a', 'user', { memberId: 'mem-user-a', role: 'user', tenantId: 'leicheng' });
    const ctxOwner = contextRecordFor('acct-owner-a', 'owner', { tenantId: 'leicheng', role: 'admin', authVersion: 5 });
    mock.reset(seedBase({
      account_credentials: [credA, credB],
      account_sessions: [ctx.record, ctxOwner.record],
      auth_challenges: [challengeRow('chg_bind2', 'bind', phone, '121212')],
    }));
    const sent = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: phone, purpose: 'bind', clientRequestId: idem('b1') });
    const code1 = box.sent[0].code;
    mock.setOpenid('fixture-b02-openid-a');
    const bind1 = await call({
      schemaVersion: 2, action: 'bindWechat', contextToken: ctx.token, challengeId: sent.data.challengeId,
      code: code1, clientRequestId: idem('b2'),
    });
    // 重复绑定：直接种第二枚挑战（避开 60s 频控）+ 已绑定同一 openid → bound:true 且不新增凭证行
    const bind2 = await call({
      schemaVersion: 2, action: 'bindWechat', contextToken: ctx.token, challengeId: 'chg_bind2',
      code: '121212', clientRequestId: idem('b4'),
    });
    const wechatCreds = mock.snapshot('account_credentials').filter(function (c) { return c.kind === 'wechat'; });
    // 冲突：owner-a 的绑定挑战 + 同一 openid
    const sent3 = await call({ schemaVersion: 2, action: 'sendCode', phoneE164: F.phones.bind, purpose: 'bind', clientRequestId: idem('b5') });
    const code3 = box.sent[1].code;
    const conflict = await call({
      schemaVersion: 2, action: 'bindWechat', contextToken: ctxOwner.token, challengeId: sent3.data.challengeId,
      code: code3, clientRequestId: idem('b6'),
    });
    // 同 phone 注册不合并
    const dupChallenge = challengeRow('chg_dup2', 'register', phone, '666666');
    mock.reset(seedBase({ account_credentials: [credentialRow('acct-user-a', phone, TEST_PASSWORD)], auth_challenges: [dupChallenge] }));
    const accountsBefore = mock.snapshot('accounts').length;
    const dup = await call({
      schemaVersion: 2, action: 'register', phoneE164: phone, challengeId: 'chg_dup2',
      code: '666666', password: TEST_PASSWORD, clientRequestId: idem('b7'),
    });
    const accountsAfter = mock.snapshot('accounts').length;
    // 改联系 phone 不改凭证：走用户上下文 updateProfile
    const userCtx = contextRecordFor('acct-user-a', 'user', { memberId: 'mem-user-a', role: 'user', tenantId: 'leicheng' });
    mock.reset(seedBase({ account_credentials: [credentialRow('acct-user-a', phone, TEST_PASSWORD)], account_sessions: [userCtx.record] }));
    const profile = await call({
      schemaVersion: 2, action: 'updateProfile', contextToken: userCtx.token,
      contactPhone: '13900000011', version: 1, clientRequestId: idem('b8'),
    });
    const userRow = mock.snapshot('users')[0];
    const loginStill = await call({ schemaVersion: 2, action: 'passwordLogin', phoneE164: phone, password: TEST_PASSWORD });
    return {
      pass: bind1.code === 0 && bind1.data.bound === true &&
        bind2.code === 0 && wechatCreds.length === 1 &&
        conflict.code === 'WECHAT_BOUND_CONFLICT' &&
        dup.code === 'ACCOUNT_EXISTS' && accountsBefore === accountsAfter &&
        profile.code === 0 && userRow.phone === '13900000011' && loginStill.code === 0,
      note: '绑定=' + bind1.code + ' 重复后凭证行=' + wechatCreds.length + ' 冲突=' + conflict.code +
        ' 重复注册=' + dup.code + ' 联系phone=' +
        String(userRow.phone).replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') + ' 凭证登录=' + loginStill.code,
    };
  });

  // ---------- AUTH-05 会话撤销 ----------
  await scenario('AUTH-05', '改密撤旧会话；logout 幂等；口令/令牌不明文落库', seedBase(), async function () {
    const phone = F.phones.recover;
    const cred = credentialRow('acct-user-a', phone, TEST_PASSWORD);
    mock.reset(seedBase({ account_credentials: [cred] }));
    const login = await call({ schemaVersion: 2, action: 'passwordLogin', phoneE164: phone, password: TEST_PASSWORD });
    const sessionToken = login.data.sessionToken;
    const recChallenge = challengeRow('chg_rec2', 'recover', phone, '777777');
    mock.reset(seedBase({
      accounts: F.accounts.map(function (a) {
        const row = Object.assign({ _id: a.accountId }, a);
        return a.accountId === 'acct-user-a' ? Object.assign(row, { authVersion: 4 }) : row;
      }),
      account_credentials: [cred],
      account_sessions: [],
      auth_challenges: [recChallenge],
    }));
    // 重新登录（authVersion 4）
    const login2 = await call({ schemaVersion: 2, action: 'passwordLogin', phoneE164: phone, password: TEST_PASSWORD });
    const recover = await call({
      schemaVersion: 2, action: 'recoverPassword', phoneE164: phone, challengeId: 'chg_rec2',
      code: '777777', newPassword: NEW_PASSWORD, clientRequestId: idem('d1'),
    });
    const oldSessionUse = await call({
      schemaVersion: 2, action: 'switchIdentity', sessionToken: login2.data.sessionToken,
      identity: 'user', clientRequestId: idem('d2'),
    });
    const logout1 = await call({ schemaVersion: 2, action: 'logout', sessionToken: sessionToken, clientRequestId: idem('d3') });
    const logout2 = await call({ schemaVersion: 2, action: 'logout', sessionToken: sessionToken, clientRequestId: idem('d4') });
    const snapshotText = JSON.stringify({ c: mock.snapshot('account_credentials'), s: mock.snapshot('account_sessions') });
    return {
      pass: login.code === 0 && recover.code === 0 && recover.data.reset === true &&
        oldSessionUse.code === 'UNAUTHORIZED' &&
        logout1.code === 0 && logout2.code === 0 && logout1.data.revoked === true && logout2.data.revoked === true &&
        snapshotText.indexOf(TEST_PASSWORD) === -1 && snapshotText.indexOf(sessionToken) === -1 &&
        snapshotText.indexOf(login2.data.sessionToken) === -1,
      note: '改密后旧会话=' + oldSessionUse.code + ' logout×2=' + logout1.data.revoked + '/' + logout2.data.revoked +
        ' 明文口令=' + (snapshotText.indexOf(TEST_PASSWORD) !== -1) + ' 明文令牌=' +
        (snapshotText.indexOf(sessionToken) !== -1 || snapshotText.indexOf(login2.data.sessionToken) !== -1),
    };
  });

  // ---------- AUTH-06 干跑修复复验（A2/A3/A5 合照）----------
  await scenario('AUTH-06', 'AUTH-06 修复复验：note 模板化/掩码 64bit HMAC/双来源计数', seedBase(), async function () {
    const legacy = dryrunLegacyUsers();
    const plan = accountMap.buildDryRunPlan(legacy, [], { maskKey: 'auth06-key' });
    const cut = accountMap.buildDryRunPlan(legacy, [], { select: function () { return false; } });
    const templates = Object.keys(accountMap.NOTE_TEMPLATES).map(function (k) { return accountMap.NOTE_TEMPLATES[k]; });
    const notesOk = plan.mappingConflicts.every(function (c) { return templates.indexOf(c.note) !== -1; });
    return {
      pass: plan.mappingAligned === true && plan.maskMode === 'hmac-sha256-64bit' &&
        plan.notePolicy === 'whitelist-templates' && notesOk &&
        cut.mappingPairs === 0 && cut.total === legacy.length && cut.mappingAligned === false &&
        accountMap.scanSensitive(JSON.stringify(plan)).clean === true,
      note: 'aligned=' + plan.mappingAligned + ' mask=' + plan.maskMode + '/keyId' + plan.maskKeyId +
        ' notes=' + notesOk + ' 裁剪负例 aligned=' + cut.mappingAligned,
    };
  });

  // ---------- 汇总 ----------
  let pass = 0;
  let fail = 0;
  const logLines = [];
  logLines.push('# JADE-V2-B02 run-auth（离线 / mock / 合成夹具）');
  logLines.push('task=JADE-V2-B02 spec=JADE-V2.0 head=' + HEAD + ' date=' + new Date().toISOString().slice(0, 10));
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
  logLines.push('AUTH-RUN PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
  logLines.push('LIMIT: 内存替身；真实云/短信/微信/真机未验证；A2/A3/A5 仍待 X 复验。');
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
      console.error('[run-auth] SENSITIVE_OUTPUT_BLOCKED patterns=' + scan.hits.join(','));
      process.exitCode = 2;
      return;
    }
    const pick = function (id) { return byId[id] || { pass: false, note: 'missing' }; };
    const cases = [
      { caseId: 'SEC-05', result: pick('SEC-05').pass ? 'PASS' : 'FAIL', note: pick('SEC-05').note },
      { caseId: 'SEC-07', result: pick('SEC-07').pass ? 'PASS' : 'FAIL', note: pick('SEC-07').note },
      { caseId: 'SEC-08', result: pick('SEC-08').pass ? 'PASS' : 'FAIL', note: pick('SEC-08').note },
      { caseId: 'AUTH-01', result: pick('AUTH-01').pass ? 'PASS' : 'FAIL', note: pick('AUTH-01').note },
      { caseId: 'AUTH-02', result: pick('AUTH-02').pass ? 'PASS' : 'FAIL', note: pick('AUTH-02').note },
      { caseId: 'AUTH-03', result: pick('AUTH-03').pass ? 'PASS' : 'FAIL', note: pick('AUTH-03').note },
      { caseId: 'AUTH-04', result: pick('AUTH-04').pass ? 'PASS' : 'FAIL', note: pick('AUTH-04').note },
      { caseId: 'AUTH-05', result: pick('AUTH-05').pass ? 'PASS' : 'FAIL', note: pick('AUTH-05').note },
      { caseId: 'AUTH-06', result: pick('AUTH-06').pass ? 'PASS' : 'FAIL', note: pick('AUTH-06').note },
    ];
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'auth-results.json'), JSON.stringify({
      task: 'JADE-V2-B02', part: 'auth', head: HEAD, cases: cases,
      addenda: {
        'B02-A1': pick('B02-A1').pass ? 'PASS' : 'FAIL',
        'B02-A2': pick('B02-A2').pass ? 'PASS' : 'FAIL',
        'B02-A3': pick('B02-A3').pass ? 'PASS' : 'FAIL',
        'B02-A4': pick('B02-A4').pass ? 'PASS' : 'FAIL',
        'B02-A5': pick('B02-A5').pass ? 'PASS' : 'FAIL',
        'B02-CTX': pick('B02-CTX').pass ? 'PASS' : 'FAIL',
        'R3-B02-COMPAT': pick('R3-B02-COMPAT').pass ? 'PASS' : 'FAIL',
      },
    }, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'run-auth.log'), logText + '\n', 'utf8');
  }

  process.exitCode = fail > 0 ? 1 : 0;
}

main().catch(function (err) {
  console.error('run-auth fatal:', String((err && err.message) || err));
  process.exitCode = 1;
});
