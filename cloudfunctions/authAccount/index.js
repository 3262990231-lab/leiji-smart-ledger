/**
 * 云函数：authAccount —— JADE-V2 身份底座与认证动作集（B01 建 getContext；B02 扩至 11 个动作）。
 *
 * 作用：用 contextToken 复核并返回“当前上下文”——身份只从已验证会话取，
 * 客户端传 role/tenantId/ownerId/platform 等身份声明一律 INVALID_PARAM（X00-F2 / 回执 D1）。
 *
 * 边界：
 *   · B02 动作：sendCode（含 R3 login 用途）/ phoneCodeLogin / register / passwordLogin / wechatLogin / recoverPassword / bindWechat /
 *     switchIdentity / logout / updatePreferences / updateProfile（＋B01 的 getContext）。
 *     真实短信供应商未配置 → SERVICE_UNAVAILABLE（只 mock，不调用任何收费通道）。
 *   · getContext/getProfile(contextToken)保持只读；refreshContext仅在事务内续期、签发和关联。
 *   · 上下文签发/校验唯一实现＝lib/context-v2.js（B02 复用不得重写）；能力映射＝lib/account-map.js。
 *   · 日志只打固定诊断码与公开 requestId，不打 openid/手机号/口令/token/校验码（防 JH-11 复发）。
 *
 * 信封（X00-F2）：成功 {code:0,data}；失败 {code:'字符串码',message,requestId,retryable}。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const accountMap = require('./lib/account-map');
const credentials = require('./lib/credentials');
const session = require('./lib/session');
const deviceGrant = require('./lib/device-grant');
const contextRefresh = require('./lib/context-refresh');
const phoneCode = require('./lib/phone-code');
const smsSenderLib = require('./lib/sms-sender');
const onboarding = require('./lib/onboarding');
const entryAuth = require('./lib/entry-auth');
const registration = require('./lib/registration');
const accountSecurity = require('./lib/account-security');
const passwordState = require('./lib/password-state');
const requestProof = require('./lib/request-proof');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const C = {
  // V2 身份域集合：**仅服务端访问**（敏感集合，客户端不直读），因此不并入 utils/config.js 的
  // 客户端集合表，也不使用 COLLECTION_ 前缀（避免 run-consistency K-11 的“客户端集合全等”
  // 契约误比对；真实迁移/云校验另按 API-09 授权执行）。命名冻结建议见 B01 报告 §冲突说明。
  V2_COLLECTIONS: {
    accounts: 'accounts',
    credentials: 'account_credentials',
    memberships: 'tenant_memberships',
    entitlements: 'owner_entitlements',
    sessions: 'account_sessions',
    tenantSettings: 'tenant_settings',
    challenges: 'auth_challenges',
    activationCodes: 'activation_codes',
    throttle: 'auth_throttle',
    requestKeys: 'request_keys',
  },
  SCHEMA_VERSION: 2,
  // 客户端一旦携带这些身份声明，直接 INVALID_PARAM；身份只从已验证会话取。
  RESERVED_FIELDS: contextV2.reservedFields,
  REQUEST_ID_BYTES: 8,
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    INVALID_PARAM: 'INVALID_PARAM',
    CONTEXT_EXPIRED: 'CONTEXT_EXPIRED',
    FORBIDDEN: 'FORBIDDEN',
    NOT_FOUND: 'NOT_FOUND',
    ACCOUNT_EXISTS: 'ACCOUNT_EXISTS',
    SOURCE_ACCOUNT_EXISTS: 'SOURCE_ACCOUNT_EXISTS',
    CONTACT_PHONE_TAKEN: 'CONTACT_PHONE_TAKEN',
    LOGIN_FAILED: 'LOGIN_FAILED',
    USERNAME_INVALID: 'USERNAME_INVALID',
    USERNAME_TAKEN: 'USERNAME_TAKEN',
    UPGRADE_REQUIRED: 'UPGRADE_REQUIRED',
    ALREADY_COMPLETED: 'ALREADY_COMPLETED',
    PASSWORD_ALREADY_SET: 'PASSWORD_ALREADY_SET',
    PASSWORD_NOT_SET: 'PASSWORD_NOT_SET',
    REAUTH_REQUIRED: 'REAUTH_REQUIRED',
    PROOF_EXPIRED: 'PROOF_EXPIRED',
    LOGIN_CODE_USED: 'LOGIN_CODE_USED',
    REGISTRATION_REQUIRED: 'REGISTRATION_REQUIRED',
    WECHAT_BOUND_CONFLICT: 'WECHAT_BOUND_CONFLICT',
    ACCOUNT_LINK_CONFLICT: 'ACCOUNT_LINK_CONFLICT',
    PROFILE_REQUIRED: 'PROFILE_REQUIRED',
    SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
    VERSION_CONFLICT: 'VERSION_CONFLICT',
    IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
    RETRYABLE: 'RETRYABLE',
    INTERNAL: 'INTERNAL',
  },
  REQUEST_UNITS: ['yuan', 'litre'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  PHONE_RE: /^\+[1-9]\d{7,14}$/,
  PURPOSES: ['register', 'recover', 'bind', 'login'],
  CODE_TTL_MS: phoneCode.CODE_TTL_MS,
  CODE_MAX_ATTEMPTS: phoneCode.MAX_ATTEMPTS,
  SEND_INTERVAL_MS: phoneCode.SEND_INTERVAL_MS,
  SEND_DAILY_MAX: phoneCode.SEND_DAILY_MAX,
  DAY_MS: 24 * 60 * 60 * 1000,
  LOGIN_WINDOW_MS: 15 * 60 * 1000,
  LOGIN_ACCOUNT_MAX: 10,
  LOGIN_IP_MAX: 30,
  LOCK_MS: 15 * 60 * 1000,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000, // D1：保留 ≥24h
  THEMES: ['light', 'dark', 'system'],
  TENANT_NAME_MIN: 1,
  TENANT_NAME_MAX: 50,
};

const MESSAGES = {
  UNAUTHORIZED: '登录状态已失效，请重新进入',
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  CONTEXT_SCOPE_MISSING: '当前会话缺少可核验的身份范围，请恢复登录',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在',
  ACCOUNT_EXISTS: '该手机号已完成注册，请直接登录或找回密码',
  SOURCE_ACCOUNT_EXISTS: '当前微信已注册账号，请直接登录',
  CONTACT_PHONE_TAKEN: '该联系手机已注册账号，不能重复注册',
  LOGIN_FAILED: '登录失败，请检查账号或密码',
  USERNAME_INVALID: '用户名格式不正确',
  USERNAME_TAKEN: '用户名已被使用',
  UPGRADE_REQUIRED: '请升级到新版后继续注册',
  ALREADY_COMPLETED: '注册资料已完成',
  PASSWORD_ALREADY_SET: '当前账号已设置密码',
  PASSWORD_NOT_SET: '当前账号尚未设置密码',
  REAUTH_REQUIRED: '请重新核验本人身份',
  PROOF_EXPIRED: '身份核验已失效，请重新核验',
  AUTH_FAILED: '认证失败，请重新验证',
  CODE_USED: '验证码已使用，请重新获取',
  CODE_EXPIRED: '验证码已过期，请重新获取',
  AUTH_RESULT_UNKNOWN: '认证结果未知，请重新认证',
  REGISTRATION_UNAVAILABLE: '注册暂不可用',
  CONSENT_REQUIRED: '请阅读并确认当前条款',
  SESSION_CHANGED: '会话身份已变化，请重新进入',
  PHONE_ALREADY_BOUND: '该号码无法绑定到当前账号，请使用已有登录方式',
  LOGIN_CODE_USED: '当前验证码已使用，请重新获取',
  REGISTRATION_REQUIRED: '该手机号尚未注册',
  WECHAT_BOUND_CONFLICT: '该微信已绑定其他账号',
  ACCOUNT_LINK_CONFLICT: '手机号和微信已属于不同账号，不能自动合并',
  PROFILE_REQUIRED: '请先完善本人资料',
  SERVICE_UNAVAILABLE: '验证服务未配置，请稍后重试',
  VERSION_CONFLICT: '数据已在其他设备修改，请刷新后重试',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  RETRYABLE: '服务暂时不可用，请稍后重试',
  INTERNAL: '服务暂时不可用，请稍后重试',
};

/** 公开追踪号：只含随机十六进制，不含任何身份/数据。 */
function publicRequestId() {
  return 'ctx-' + crypto.randomBytes(C.REQUEST_ID_BYTES).toString('hex');
}

function ok(data) {
  return { code: 0, data: data };
}

function fail(code, requestId, retryable, extra) {
  const payload = {
    code: code,
    message: MESSAGES[code] || MESSAGES.RETRYABLE,
    requestId: requestId,
    retryable: !!retryable,
  };
  if (extra && typeof extra === 'object') Object.assign(payload, extra);
  return payload;
}

async function getDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(function () { return null; });
  return (res && res.data) || null;
}

async function getFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

/** 租户默认申报单位：配置存在且合法才返回，未配置/非法一律 null（不猜）。 */
async function resolveDefaultRequestUnit(tenantId) {
  const settings = await getDoc(C.V2_COLLECTIONS.tenantSettings, tenantId);
  const unit = settings && settings.defaultRequestUnit;
  return C.REQUEST_UNITS.indexOf(unit) === -1 ? null : unit;
}

// ==================== B02 基础工具 ====================

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

/** 验证码目标（手机号）只存摘要（D1）；目标域前缀避免跨用途碰撞。 */
function targetHash(phone) {
  return sha256Hex('auth-target:' + String(phone));
}

function challengeCodeHash(challengeId, code) {
  return sha256Hex(challengeId + ':' + code);
}

function idemDocId(tenantId, accountId, action, clientRequestId) {
  return 'rk_' + sha256Hex([tenantId || '', accountId || '', action, clientRequestId].join('|')).slice(0, 40);
}

function throttleDocId(kind, value) {
  return 'th_' + sha256Hex(kind + ':' + value).slice(0, 40);
}

function nowMs() {
  return Date.now();
}

function validateClientRequestId(event, requestId) {
  if (!contextV2.validRequestId(event.clientRequestId)) {
    return fail(C.CODE.INVALID_PARAM, requestId, false);
  }
  return null;
}

// 短信发送器：配置不完整 → null（SERVICE_UNAVAILABLE，不调用收费通道）。
// 离线测试用 _test.setSmsSender(fn) 注入内存发送器；客户端开关一律无效。
let smsSender = smsSenderLib.loadSender();
let quickPhoneApi = null;
try {
  quickPhoneApi = cloud.openapi && cloud.openapi.phonenumber;
} catch (_) {
  quickPhoneApi = null;
}
entryAuth.setQuickPhoneResolver(
  quickPhoneApi && typeof quickPhoneApi.getPhoneNumber === 'function'
    ? async function (phoneToken, wx) {
      return quickPhoneApi.getPhoneNumber({
        code: phoneToken,
        openid: wx.transportOpenId,
      });
    }
    : null
);

// 云函数单实例内的短临界区：保证本地替身下发送预留在并发调用间仍串行；
// 跨实例的最终一致性仍由数据库事务 + 同一 throttle/request_keys 文档写冲突保证。
const processLocks = new Map();
function withProcessLock(key, task) {
  const previous = processLocks.get(key) || Promise.resolve();
  const run = previous.catch(function () {}).then(task);
  const tail = run.catch(function () {});
  processLocks.set(key, tail);
  return run.finally(function () {
    if (processLocks.get(key) === tail) processLocks.delete(key);
  });
}

function withProcessLocks(keys, task) {
  const ordered = Array.from(new Set(keys || [])).sort();
  return ordered.reduceRight(function (next, key) {
    return function () { return withProcessLock(key, next); };
  }, task)();
}

async function idemGate(action, accountId, tenantId, clientRequestId, payload) {
  const id = idemDocId(tenantId, accountId, action, clientRequestId);
  const hash = sha256Hex(action + '|' + JSON.stringify(payload));
  const existing = await getDoc(C.V2_COLLECTIONS.requestKeys, id);
  if (existing && Number(existing.expiresAt) > nowMs()) {
    if (existing.requestHash !== hash) return { kind: 'conflict', id: id, hash: hash };
    return { kind: 'replay', data: existing.resultData, id: id, hash: hash };
  }
  return { kind: 'new', id: id, hash: hash };
}

async function idemStore(gate, action, accountId, tenantId, clientRequestId, data) {
  if (!gate || gate.kind !== 'new') return;
  const now = nowMs();
  await db.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).set({
    data: {
      key: gate.id,
      action: action,
      accountId: accountId || '',
      tenantId: tenantId || '',
      clientRequestId: clientRequestId,
      requestHash: gate.hash,
      resultData: data,
      createdAt: now,
      expiresAt: now + C.REQUEST_KEY_TTL_MS, // D1：保留 ≥24h
    },
  });
}

/** 载入上下文（getContext 与各动作共用；失效统一 CONTEXT_EXPIRED）。 */
async function loadContextRecord(token) {
  if (typeof token !== 'string' || token === '') return { ok: false, code: C.CODE.INVALID_PARAM };
  if (!contextV2.isValidTokenFormat(token)) return { ok: false, code: C.CODE.CONTEXT_EXPIRED };
  const record = await getFirst(C.V2_COLLECTIONS.sessions, {
    kind: 'context',
    tokenHash: contextV2.hashToken(token),
  });
  if (!record) return { ok: false, code: C.CODE.CONTEXT_EXPIRED };
  const account = await getDoc(C.V2_COLLECTIONS.accounts, record.accountId);
  const membership = record.identity === contextV2.constants.IDENTITY_USER
    ? await getFirst(C.V2_COLLECTIONS.memberships, { memberId: record.memberId })
    : null;
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record,
    account: account,
    membership: membership,
    entitlement: entitlement,
    now: nowMs(),
  });
  if (!verdict.ok) return { ok: false, code: verdict.code };
  session.assertRegistrationComplete(account);
  onboarding.assertContext(account, record.identity);
  return { ok: true, record: record, account: account, membership: membership, entitlement: entitlement, verdict: verdict };
}

/** 经营动作上下文：身份必须是 user/owner；基础账号上下文（D3）一律 FORBIDDEN。 */
async function requireBusinessContext(event, requestId) {
  const loaded = await loadContextRecord(event.contextToken);
  if (!loaded.ok) return { error: fail(loaded.code, requestId, false) };
  if (loaded.verdict.identity === contextV2.constants.IDENTITY_ACCOUNT) {
    return { error: fail(C.CODE.FORBIDDEN, requestId, false) };
  }
  return loaded;
}

async function loadSessionToken(token) {
  if (typeof token !== 'string' || token === '') return { ok: false, code: C.CODE.INVALID_PARAM };
  if (!session.isValidTokenFormat(token)) return { ok: false, code: C.CODE.UNAUTHORIZED };
  const record = await getFirst(C.V2_COLLECTIONS.sessions, {
    kind: 'session',
    tokenHash: session.hashToken(token),
  });
  if (!record) return { ok: false, code: C.CODE.UNAUTHORIZED };
  const account = await getDoc(C.V2_COLLECTIONS.accounts, record.accountId);
  const verdict = session.verifySessionRecord({ record: record, account: account, now: nowMs() });
  if (!verdict.ok) return { ok: false, code: verdict.code };
  session.assertRegistrationComplete(account);
  if (onboarding.isR4(account) || record.contractRevision === onboarding.REVISION) {
    const wx = deviceGrant.trusted(cloud.getWXContext(), true);
    if (record.transportOpenId !== wx.transportOpenId || record.appId !== wx.appId || record.environmentId !== wx.environmentId) throw contextV2.error('UNAUTHORIZED');
  }
  onboarding.assertLegacySession(account, record);
  if (verdict.shouldRenew) {
    await db.collection(C.V2_COLLECTIONS.sessions).doc(record._id).update({
      data: { lastSeenAt: nowMs(), expiresAt: session.renewedExpiry(record, nowMs()) },
    }).catch(function () { /* 续期失败不阻断本次请求 */ });
  }
  return { ok: true, record: record, account: account, verdict: verdict };
}

async function issueSessionInTx(tx, account, wx, selected) {
  const fresh = await contextV2.readDoc(tx, 'accounts', account._id);
  if (!fresh || fresh.status !== 'active' || fresh.deleted || fresh.authVersion !== account.authVersion) throw contextV2.error('UNAUTHORIZED');
  session.assertRegistrationComplete(fresh);
  if (onboarding.isR4(fresh) && onboarding.selectedIdentity(fresh) === null) throw contextV2.error('LOGIN_FAILED');
  const qualification = await deviceGrant.recheckChoice(tx, selected, fresh._id);
  const route = onboarding.restrictChoice(fresh, { ...selected, ...qualification });
  const built = session.buildSessionRecord({ accountId: fresh._id, transportOpenId: wx.transportOpenId, appId: wx.appId, environmentId: wx.environmentId,
    identityScope: contextRefresh.normalize(session.identityScope(fresh, route)), authVersion: fresh.authVersion, securityVersion: contextV2.version(fresh.securityVersion), now: nowMs() });
  const id = 'sess_' + crypto.randomBytes(16).toString('hex');
  await deviceGrant.uniqueSet(tx, 'account_sessions', id, built.record);
  await deviceGrant.barrier(tx, fresh);
  return { token: built.token, sessionId: id, expiresAt: built.record.expiresAt, route: deviceGrant.routeResult(fresh, route), selected: route, account: fresh };
}

async function issueSession(account, wx) {
  const selected = await deviceGrant.choice(db, account);
  return db.runTransaction(async (tx) => {
    const issued = await issueSessionInTx(tx, account, wx, selected);
    return { token: issued.token, sessionId: issued.sessionId, expiresAt: issued.expiresAt, route: issued.route };
  });
}

async function issueContext(spec) {
  const built = contextV2.buildContextRecord(Object.assign({}, spec, { now: nowMs() }));
  const id = 'ctx_' + crypto.randomBytes(10).toString('hex');
  await db.collection(C.V2_COLLECTIONS.sessions).doc(id).set({ data: built.record });
  return { token: built.token, contextId: id, expiresAt: built.record.expiresAt };
}

async function identitiesOf(accountId) {
  const identities = ['user'];
  const entitlement = await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: accountId, state: 'active' });
  if (entitlement) identities.push('owner');
  return identities;
}

/** 切身份/改密/停用：撤销该账号名下所有 context（会话另由 revokeAll 处理）。 */
async function revokeContexts(accountId, at) {
  await db.collection(C.V2_COLLECTIONS.sessions)
    .where({ accountId: accountId, kind: 'context' })
    .update({ data: { revokedAt: at } });
}

async function revokeAll(accountId, at) {
  await db.collection(C.V2_COLLECTIONS.sessions)
    .where({ accountId: accountId })
    .update({ data: { revokedAt: at } });
}

async function consumeChallenge(challengeId, purpose, code, expectedTargetHash, requestId) {
  if (typeof challengeId !== 'string' || !challengeId || !/^\d{6}$/.test(String(code))) {
    return { error: fail(C.CODE.INVALID_PARAM, requestId, false) };
  }
  const challenge = await getDoc(C.V2_COLLECTIONS.challenges, challengeId);
  if (!challenge || challenge.purpose !== purpose || challenge.used === true) {
    return { error: fail(C.CODE.INVALID_PARAM, requestId, false) };
  }
  if (!(Number(challenge.expiresAt) > nowMs())) return { error: fail(C.CODE.INVALID_PARAM, requestId, false) };
  if (Number(challenge.attempts) >= C.CODE_MAX_ATTEMPTS) return { error: fail(C.CODE.INVALID_PARAM, requestId, false) };
  if (expectedTargetHash && challenge.targetHash !== expectedTargetHash) {
    return { error: fail(C.CODE.INVALID_PARAM, requestId, false) };
  }
  if (challenge.codeHash !== challengeCodeHash(challengeId, code)) {
    await db.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({
      data: { attempts: Number(challenge.attempts || 0) + 1 },
    });
    return { error: fail(C.CODE.INVALID_PARAM, requestId, false) };
  }
  return { challenge: challenge };
}

async function markChallengeUsed(challengeId) {
  await db.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({
    data: { used: true, usedAt: nowMs() },
  });
}

/** sendCode 频控状态：同目标 60s 间隔 + Asia/Shanghai 自然日 ≤10（跨用途共享；R3-CS-N3）。 */
function sendGateState(row, now) {
  row = row || {};
  const last = Number(row.lastSentAt) || 0;
  const dayKey = phoneCode.shanghaiDayKey(now);
  const sameDay = row.dayKey === dayKey;
  const dayCount = sameDay ? Number(row.dayCount) || 0 : 0;
  if (last > 0 && now - last < C.SEND_INTERVAL_MS) {
    return { ok: false, retryAfterSeconds: Math.ceil((C.SEND_INTERVAL_MS - (now - last)) / 1000) };
  }
  if (dayCount >= C.SEND_DAILY_MAX) {
    return { ok: false, retryAfterSeconds: Math.ceil(phoneCode.msUntilNextShanghaiDay(now) / 1000) };
  }
  return { ok: true, dayKey: dayKey, dayCount: dayCount };
}

async function throttleLocked(id) {
  const row = await getDoc(C.V2_COLLECTIONS.throttle, id);
  if (!row) return { locked: false };
  const now = nowMs();
  if (Number(row.lockedUntil) > now) {
    return { locked: true, retryAfterSeconds: Math.ceil((Number(row.lockedUntil) - now) / 1000) };
  }
  return { locked: false, row: row };
}

/**
 * 登录失败计数（X00-F3：同账号 15min/10 次、同 IP 15min/30 次 → 锁 15min）。
 * 返回达到上限时的 retryAfterSeconds（0 = 尚未锁定）。
 */
async function throttleFail(id, limit, windowMs) {
  const now = nowMs();
  const row = (await getDoc(C.V2_COLLECTIONS.throttle, id)) || {};
  let windowStart = Number(row.windowStart) || 0;
  let count = Number(row.count) || 0;
  if (!windowStart || now - windowStart >= windowMs) {
    windowStart = now;
    count = 0;
  }
  count += 1;
  const locked = count >= limit;
  await db.collection(C.V2_COLLECTIONS.throttle).doc(id).set({
    data: {
      windowStart: windowStart,
      count: count,
      lockedUntil: locked ? now + C.LOCK_MS : 0,
      updatedAt: now,
    },
  });
  return locked ? Math.ceil(C.LOCK_MS / 1000) : 0;
}

async function throttleReset(id) {
  await db.collection(C.V2_COLLECTIONS.throttle).doc(id).set({
    data: { windowStart: 0, count: 0, lockedUntil: 0, updatedAt: nowMs() },
  });
}

async function profileAuth(event) {
  if ((event.sessionToken !== undefined) === (event.contextToken !== undefined)) throw contextV2.error('INVALID_PARAM');
  const loaded = event.sessionToken !== undefined ? await loadSessionToken(event.sessionToken) : await loadContextRecord(event.contextToken);
  if (!loaded.ok) throw contextV2.error(loaded.code);
  return loaded;
}
async function profileRecheck(tx, loaded) {
  const r = await contextV2.readDoc(tx, 'account_sessions', loaded.record._id);
  const a = r && await contextV2.readDoc(tx, 'accounts', r.accountId);
  if (r && r.kind === 'session') {
    if (!session.verifySessionRecord({ record: r, account: a, now: nowMs() }).ok) throw contextV2.error('UNAUTHORIZED');
    onboarding.assertLegacySession(a, r);
  } else {
    const m = loaded.membership && await contextV2.readDoc(tx, 'tenant_memberships', loaded.membership._id);
    const e = loaded.entitlement && await contextV2.readDoc(tx, 'owner_entitlements', loaded.entitlement._id);
    if (!contextV2.verifyContextRecord({ record: r, account: a, membership: m, entitlement: e, now: nowMs() }).ok) throw contextV2.error('CONTEXT_EXPIRED');
    onboarding.assertContext(a, r.identity);
  }
  return a;
}
async function serviceRow(loaded) {
  if (!loaded.verdict || loaded.verdict.identity !== 'user' || loaded.verdict.role !== 'user') return null;
  const rows = await contextV2.scan(db, 'users', { accountId: loaded.account._id, tenant_id: loaded.verdict.tenantId });
  if (rows.length !== 1 || rows[0].deleted) throw contextV2.error('MEMBERSHIP_SYNC_REQUIRED');
  return rows[0];
}
async function activePhoneCredential(accountId) {
  const rows = await contextV2.scan(db, 'account_credentials', { accountId, kind: 'phone' });
  const active = rows.filter(function (row) {
    return row && row.accountId === accountId && row.kind === 'phone' && row.deleted !== true &&
      (!row.status || row.status === 'active') && /^\+86\d{11}$/.test(row.phoneE164 || '');
  });
  if (active.length > 1) throw contextV2.error('RETRYABLE');
  return active[0] || null;
}
async function getProfile(event) {
  const loaded = await profileAuth(event);
  const a = loaded.account;
  if (loaded.record.kind === 'session') {
    const selected = await deviceGrant.choice(db, a);
    loaded.verdict = { identity: selected.routeState === 'ready' ? selected.selectedIdentity : 'account',
      tenantId: selected.member ? selected.member.tenantId : selected.entitlement ? selected.entitlement.tenantId : null, role: selected.member ? selected.member.role : selected.entitlement ? 'admin' : null };
  }
  const user = await serviceRow(loaded);
  const cred = await activePhoneCredential(a._id);
  const tenantId = loaded.verdict && loaded.verdict.tenantId;
  const settings = tenantId && await contextV2.readDoc(db, 'tenant_settings', tenantId);
  const selected = onboarding.selectedIdentity(a);
  const profileReady = selected ? onboarding.completed(a, selected, user || loaded.entitlement) : false;
  const phoneText = cred ? String(cred.phoneE164).replace(/^\+86/, '') : '';
  const storedPersonal = a.personalProfile || { displayName: '', contactPhone: '' };
  const personalProfile = { ...storedPersonal, contactPhone: phoneText || storedPersonal.contactPhone || '' };
  return { contractRevision: '2.1', bindingVersion: contextV2.version(a.bindingVersion),
    personalProfile: personalProfile, personalProfileVersion: contextV2.version(a.personalProfileVersion),
    serviceProfile: user ? { shopName: user.nick_name || '', shopAddress: user.shop_address || '', contactPhone: user.phone || '' } : null,
    serviceProfileVersion: user ? contextV2.version(user.profile_version) : null,
    maskedCredentialPhone: phoneText.length === 11 ? phoneText.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : null,
    tenantDisplayName: contextV2.tenantDisplayName(settings, tenantId),
    profileReady, profileDeferred: selected ? onboarding.deferred(a, selected) : false,
    missingFields: selected ? onboarding.missingFields(a, selected) : [] };
}
async function updateProfileV21(event) {
  const personal = event.action === 'updatePersonalProfile', legacy = event.action === 'updateProfile';
  const loaded = await profileAuth(event);
  if (onboarding.isR4(loaded.account) && onboarding.selectedIdentity(loaded.account) === null) throw contextV2.error('FORBIDDEN');
  if (personal && event.contactPhone !== undefined) throw contextV2.error('INVALID_PARAM');
  const user = await serviceRow(loaded);
  if (!personal && !user) throw contextV2.error('FORBIDDEN');
  const expected = legacy ? event.version : event.expectedVersion;
  if (!contextV2.validRequestId(event.clientRequestId) || !Number.isSafeInteger(expected) || expected < 1) throw contextV2.error('INVALID_PARAM');
  const patch = {};
  const fields = personal ? [['displayName', 50, true]] : [[legacy ? 'nickName' : 'shopName', 30, true], ['shopAddress', 60, false], ['contactPhone', 11, false]];
  for (const [key, max, required] of fields) {
    if (legacy && event[key] === undefined) continue;
    if (typeof event[key] !== 'string') throw contextV2.error('INVALID_PARAM');
    const value = event[key].trim();
    if (required && !value || Array.from(value).length > max || key === 'contactPhone' && value && !/^\d{11}$/.test(value)) throw contextV2.error('INVALID_PARAM');
    patch[key] = value;
  }
  const key = contextV2.requestKey(loaded.account._id, event.action, event.clientRequestId);
  const requestHash = contextV2.hashToken(contextV2.stable({ patch, expected }));
  return db.runTransaction(async (tx) => {
    const a = await profileRecheck(tx, loaded);
    const old = await contextV2.readDoc(tx, 'request_keys', key);
    if (old) { if (old.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT'); return old.resultData; }
    let result;
    if (personal) {
      if (contextV2.version(a.personalProfileVersion) !== expected) throw contextV2.error('VERSION_CONFLICT');
      const currentPersonal = a.personalProfile || { displayName: '', contactPhone: '' };
      const personalProfile = { ...currentPersonal, displayName: patch.displayName };
      await tx.collection('accounts').doc(a._id).update({ data: { personalProfile, personalProfileVersion: expected + 1, updatedAt: nowMs() } });
      result = { contractRevision: '2.1', personalProfile, personalProfileVersion: expected + 1, version: expected + 1 };
    } else {
      const u = await contextV2.readDoc(tx, 'users', user._id);
      if (!u || u.deleted || u.accountId !== a._id || u.tenant_id !== loaded.verdict.tenantId || u.role !== 'user') throw contextV2.error('MEMBERSHIP_SYNC_REQUIRED');
      if (contextV2.version(u.profile_version) !== expected) throw contextV2.error('VERSION_CONFLICT');
      const data = { profile_version: expected + 1, updated_at: nowMs() };
      if (patch.shopName !== undefined || patch.nickName !== undefined) data.nick_name = patch.shopName === undefined ? patch.nickName : patch.shopName;
      if (patch.shopAddress !== undefined) data.shop_address = patch.shopAddress;
      if (patch.contactPhone !== undefined) data.phone = patch.contactPhone;
      await tx.collection('users').doc(u._id).update({ data });
      const profile = { nick_name: data.nick_name === undefined ? u.nick_name || '' : data.nick_name, shop_address: data.shop_address === undefined ? u.shop_address || '' : data.shop_address, contactPhone: data.phone === undefined ? u.phone || '' : data.phone };
      result = { contractRevision: '2.1', serviceProfile: { shopName: profile.nick_name, shopAddress: profile.shop_address, contactPhone: profile.contactPhone }, serviceProfileVersion: expected + 1, profile, version: expected + 1 };
    }
    const selected = onboarding.selectedIdentity(a), currentUser = user ? await contextV2.readDoc(tx, 'users', user._id) : null;
    const personalNow = personal ? result.personalProfile : a.personalProfile || {};
    const ownerDraft = a.onboarding && a.onboarding.owner && a.onboarding.owner.agentDraft || {};
    const serviceReady = selected === 'user' ? !!(currentUser && !currentUser.deleted && String(currentUser.nick_name || '').trim())
      : selected === 'owner' && !!String(ownerDraft.tenantDisplayName || '').trim();
    if ((selected === 'user' || selected === 'owner') && String(personalNow.displayName || '').trim() && serviceReady) {
      const currentOnboarding = a.onboarding || onboarding.freshOnboarding();
      const nextOnboarding = { ...currentOnboarding, version: contextV2.version(currentOnboarding.version) + 1,
        [selected]: { ...currentOnboarding[selected], profileCompletedAt: nowMs(), profileDeferredAt: null } };
      await tx.collection('accounts').doc(a._id).update({ data: { onboarding: nextOnboarding, updatedAt: nowMs() } });
      if (selected === 'user') await tx.collection('users').doc(currentUser._id).update({ data: { profile_status: 'active', updated_at: nowMs() } });
      result.profileReady = true; result.profileDeferred = false; result.missingFields = [];
    } else if (selected === 'user' || selected === 'owner') {
      result.profileReady = false; result.profileDeferred = onboarding.deferred(a, selected);
      result.missingFields = onboarding.missingFields(a, selected);
    }
    await tx.collection('request_keys').doc(key).set({ data: { action: event.action, accountId: a._id, requestHash, resultData: result, createdAt: nowMs() } });
    return result;
  });
}

// Read the own phone verifier, never contact data or a trial password login.
function hasPasswordVerifier(record) {
  const c = credentials.constants;
  if (!record || record.algo !== c.ALGO || !Number.isSafeInteger(record.iterations) || record.iterations < c.ITERATIONS_FLOOR ||
      record.keylen !== c.KEYLEN || typeof record.salt !== 'string' || typeof record.hash !== 'string') return false;
  const salt = Buffer.from(record.salt, 'base64'), hash = Buffer.from(record.hash, 'base64');
  return salt.length === c.SALT_BYTES && hash.length === c.KEYLEN && salt.toString('base64') === record.salt && hash.toString('base64') === record.hash;
}
async function getSecurityState(event) {
  const loaded = await onboarding.load(db, event, cloud.getWXContext());
  // SDK transactions are document-only; discover IDs first, then recheck every
  // credential and the full session/account/security source inside the read tx.
  const candidates = await contextV2.scan(db, 'account_credentials', { accountId: loaded.initial.accountId, kind: 'phone' });
  return db.runTransaction(async tx => {
    const { account } = await onboarding.securitySource(tx, loaded, event.sessionToken), effective = [];
    for (const candidate of candidates) {
      const cred = await contextV2.readDoc(tx, 'account_credentials', candidate._id);
      if (cred && cred.accountId === account._id && cred.kind === 'phone' && !cred.deleted && (!cred.status || cred.status === 'active') &&
          typeof cred.phoneE164 === 'string' && /^\+86\d{11}$/.test(cred.phoneE164)) effective.push(cred);
    }
    if (effective.length > 1) throw contextV2.error('RETRYABLE');
    const cred = effective[0];
    return { contractRevision: '2.1-r5', phoneCredentialBound: !!cred, passwordSet: !!cred && hasPasswordVerifier(cred.password),
      maskedCredentialPhone: cred ? cred.phoneE164.replace(/^(\+86\d{3})\d{4}(\d{4})$/, '$1****$2') : null };
  });
}

function passwordLoginIdentifier(event) {
  const hasLoginId = event.loginId !== undefined;
  const hasPhone = event.phoneE164 !== undefined;
  if (hasLoginId === hasPhone || typeof event.password !== 'string') return null;
  if (hasLoginId) return passwordState.normalizeLoginId(event.loginId);
  const phone = typeof event.phoneE164 === 'string' ? event.phoneE164 : '';
  if (!C.PHONE_RE.test(phone)) return null;
  return { kind: 'phone', phoneE164: phone, credentialId: passwordState.phoneRecordId(phone) };
}

async function recordPasswordLoginFailure(throttleKey, requestId) {
  let retry = await throttleFail(throttleDocId('login-acct', throttleKey), C.LOGIN_ACCOUNT_MAX, C.LOGIN_WINDOW_MS);
  const clientIp = String((cloud.getWXContext() || {}).CLIENTIP || '');
  if (clientIp) {
    const ipRetry = await throttleFail(throttleDocId('login-ip', clientIp), C.LOGIN_IP_MAX, C.LOGIN_WINDOW_MS);
    if (ipRetry > 0) retry = ipRetry;
  }
  return fail(C.CODE.LOGIN_FAILED, requestId, retry > 0, retry > 0 ? { retryAfterSeconds: retry } : null);
}

exports.main = async function (event) {
  const requestId = publicRequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      return fail(C.CODE.INVALID_PARAM, requestId, false);
    }
    if (event.schemaVersion !== C.SCHEMA_VERSION) return fail(C.CODE.INVALID_PARAM, requestId, false);
    const action = event.action;
    const fields = {
      getContext: ['contextToken'],
      getRegistrationOptions: [],
      registerUsername: ['username', 'password', 'identity', 'personalProfile', 'identityProfile', 'registrationConsent', 'clientRequestId'],
      completeRegistration: ['sessionToken', 'username', 'password', 'identity', 'personalProfile', 'identityProfile', 'registrationConsent',
        'expectedOnboardingVersion', 'expectedPersonalVersion', 'clientRequestId'],
      getAccountSecurityState: ['sessionToken'],
      verifyAccountControl: ['sessionToken', 'purpose', 'method', 'currentPassword', 'challengeId', 'code', 'newPhoneE164', 'clientRequestId'],
      setAccountPassword: ['sessionToken', 'newPassword', 'proofId', 'proofToken', 'clientRequestId', 'username'],
      changeAccountPassword: ['sessionToken', 'currentPassword', 'newPassword', 'clientRequestId'],
      replaceLoginPhone: ['sessionToken', 'newPhoneE164', 'proofId', 'proofToken', 'challengeId', 'code', 'clientRequestId'],
      sendCode: ['phoneE164', 'purpose', 'clientRequestId', 'sessionToken', 'newPhoneE164', 'proofId', 'proofToken'],
      bindPhoneCredential: ['sessionToken', 'phoneE164', 'challengeId', 'code', 'clientRequestId'],
      changeLoginPhone: ['sessionToken', 'phoneToken', 'clientRequestId'],
      refreshContext: ['sessionToken', 'clientRequestId'],
      loginOrRegister: ['method', 'phoneE164', 'challengeId', 'code', 'phoneToken', 'registrationConsent', 'clientRequestId', 'entryRevision'],
      getOnboarding: ['sessionToken'], getSecurityState: ['sessionToken'],
      selectEntryIdentity: ['sessionToken', 'identity', 'profileMode', 'expectedOnboardingVersion', 'clientRequestId'],
      completeIdentityProfile: ['sessionToken', 'identity', 'personalProfile', 'identityProfile', 'expectedPersonalVersion', 'expectedOnboardingVersion', 'clientRequestId'],
      register: ['phoneE164', 'challengeId', 'code', 'password', 'initialIdentity', 'clientRequestId'],
      phoneCodeLogin: ['phoneE164', 'challengeId', 'code', 'clientRequestId'],
      wechatRegister: ['initialIdentity', 'clientRequestId'], passwordLogin: ['phoneE164', 'loginId', 'password'], wechatLogin: [],
      recoverPassword: ['phoneE164', 'challengeId', 'code', 'newPassword', 'clientRequestId'],
      bindWechat: ['contextToken', 'challengeId', 'code', 'clientRequestId'],
      switchIdentity: ['identity', 'sessionToken', 'clientRequestId'],
      enableDeviceResume: ['sessionToken', 'clientRequestId'], resumeDevice: ['grantId', 'deviceToken', 'clientRequestId'],
      logout: ['sessionToken', 'grantId', 'revokeSecret', 'clientRequestId'],
      getProfile: ['sessionToken', 'contextToken'],
      updatePersonalProfile: ['sessionToken', 'contextToken', 'displayName', 'contactPhone', 'expectedVersion', 'clientRequestId'],
      updateServiceProfile: ['contextToken', 'shopName', 'shopAddress', 'contactPhone', 'expectedVersion', 'clientRequestId'],
      updateProfile: ['contextToken', 'nickName', 'shopAddress', 'contactPhone', 'version', 'clientRequestId'],
      updatePreferences: ['contextToken', 'theme', 'version', 'clientRequestId'],
    };
    const identitySelectors = ['switchIdentity', 'selectEntryIdentity', 'completeIdentityProfile', 'registerUsername', 'completeRegistration'];
    if (!fields[action] || contextV2.invalidFields(event, fields[action], identitySelectors.includes(action) ? ['identity'] : []).length) return fail(action === 'logout' ? 'INVALID_ARGUMENT' : 'INVALID_PARAM', requestId, false);
    if ([
      'registerUsername', 'completeRegistration', 'passwordLogin', 'wechatLogin', 'recoverPassword',
      'register', 'wechatRegister', 'bindWechat'
    ].includes(action)) return fail(C.CODE.SERVICE_UNAVAILABLE, requestId, false);
    if (action === 'getRegistrationOptions') return ok(registration.getRegistrationOptions(cloud.getWXContext(), {
      phoneCode: !!smsSender,
      wechatPhone: entryAuth.quickPhoneConfig().configured,
    }));
    if (action === 'registerUsername') return ok(await registration.registerUsername(db, event, cloud.getWXContext()));
    if (action === 'completeRegistration') return ok(await registration.completeRegistration(db, event, cloud.getWXContext()));
    if (action === 'getAccountSecurityState') return ok(await accountSecurity.getAccountSecurityState(db, event, cloud.getWXContext()));
    if (action === 'verifyAccountControl') return ok(await accountSecurity.verifyAccountControl(db, event, cloud.getWXContext()));
    if (action === 'setAccountPassword') return ok(await accountSecurity.setAccountPassword(db, event, cloud.getWXContext()));
    if (action === 'changeAccountPassword') return ok(await accountSecurity.changeAccountPassword(db, event, cloud.getWXContext()));
    if (action === 'replaceLoginPhone') return ok(await accountSecurity.replaceLoginPhone(db, event, cloud.getWXContext()));
    if (action === 'loginOrRegister') return ok(await entryAuth.login(db, event, cloud.getWXContext()));
    if (action === 'bindPhoneCredential') return ok(await entryAuth.bindPhone(db, event, cloud.getWXContext()));
    if (action === 'changeLoginPhone') return ok(await entryAuth.changeLoginPhone(db, event, cloud.getWXContext()));
    if (action === 'getOnboarding') return ok(await onboarding.get(db, event, cloud.getWXContext()));
    if (action === 'getSecurityState') return ok(await getSecurityState(event));
    if (action === 'selectEntryIdentity') return ok(await onboarding.select(db, event, cloud.getWXContext()));
    if (action === 'completeIdentityProfile') return ok(await onboarding.complete(db, event, cloud.getWXContext()));
    if (action === 'refreshContext') {
      if (!contextV2.validRequestId(event.clientRequestId) || typeof event.sessionToken !== 'string' || !event.sessionToken) return fail('INVALID_PARAM', requestId, false);
      return ok(await contextRefresh.refresh(db, event, cloud.getWXContext()));
    }
    if (action === 'enableDeviceResume' || action === 'resumeDevice' || action === 'logout') {
      if (!contextV2.validRequestId(event.clientRequestId)) return fail('INVALID_PARAM', requestId, false);
      if (action === 'enableDeviceResume') return ok(await deviceGrant.enable(db, event, cloud.getWXContext()));
      if (action === 'resumeDevice') {
        if (typeof event.grantId !== 'string' || !event.grantId || typeof event.deviceToken !== 'string') return fail('INVALID_PARAM', requestId, false);
        return ok(await deviceGrant.resume(db, event, cloud.getWXContext()));
      }
      const sessionBranch = typeof event.sessionToken === 'string' && !!event.sessionToken;
      const secretBranch = typeof event.grantId === 'string' && !!event.grantId && typeof event.revokeSecret === 'string';
      if (sessionBranch === secretBranch || sessionBranch && (event.grantId !== undefined || event.revokeSecret !== undefined) || secretBranch && event.sessionToken !== undefined) return fail('INVALID_ARGUMENT', requestId, false);
      return ok(await deviceGrant.logout(db, event, cloud.getWXContext()));
    }
    if (action === 'switchIdentity') {
      if (!['user', 'owner'].includes(event.identity) || !contextV2.validRequestId(event.clientRequestId)) return fail('INVALID_PARAM', requestId, false);
      return ok(await deviceGrant.switchIdentity(db, event, cloud.getWXContext()));
    }
    if (action === 'getProfile') return ok(await getProfile(event));
    if (action === 'updatePersonalProfile' || action === 'updateServiceProfile' || action === 'updateProfile') return ok(await updateProfileV21(event));
    // 伪造身份声明：身份只从已验证会话取，出现即拒；switchIdentity 的 identity 是唯一合法入参。
    const allowedIdentityField = action === 'switchIdentity' ? ['identity'] : [];
    const reserved = C.RESERVED_FIELDS.some(function (key) {
      return allowedIdentityField.indexOf(key) === -1 && event[key] !== undefined;
    });
    if (reserved) return fail(C.CODE.INVALID_PARAM, requestId, false);

    // 用字面量比较：selfcheck 第 11 项按 `action === '…'` 静态收集“已实现 action”，
    // 常量引用会漏登记，A 接线后会被误报“调了未实现的 action”。
    if (action === 'getContext') {
      const token = event.contextToken;
      // 缺字段/非字符串/空串＝客户端契约错误；格式不对的字符串＝找不到任何上下文（不泄露区别）。
      if (typeof token !== 'string' || token === '') return fail(C.CODE.INVALID_PARAM, requestId, false);
      if (!contextV2.isValidTokenFormat(token)) return fail(C.CODE.CONTEXT_EXPIRED, requestId, false);

      const record = await getFirst(C.V2_COLLECTIONS.sessions, {
        kind: 'context',
        tokenHash: contextV2.hashToken(token),
      });
      if (!record) return fail(C.CODE.CONTEXT_EXPIRED, requestId, false);

      const account = await getDoc(C.V2_COLLECTIONS.accounts, record.accountId);
      session.assertRegistrationComplete(account);
      const membership = record.identity === contextV2.constants.IDENTITY_USER
        ? await getFirst(C.V2_COLLECTIONS.memberships, { memberId: record.memberId })
        : null;
      const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
        ? await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
        : null;

      const verdict = contextV2.verifyContextRecord({
        record: record,
        account: account,
        membership: membership,
        entitlement: entitlement,
        now: Date.now(),
      });
      if (!verdict.ok) return fail(verdict.code, requestId, false);
      onboarding.assertContext(account, record.identity);

      const isBaseContext = verdict.identity === contextV2.constants.IDENTITY_ACCOUNT;
      const defaultRequestUnit = isBaseContext ? null : await resolveDefaultRequestUnit(verdict.tenantId);
      // Project only the own stored preference. Missing is not malformed; bad
      // legacy values must not invent a CAS version or invalidate the context.
      const storedPreferences = account.preferences;
      const preferences = storedPreferences === undefined ? { theme: 'light', version: 1 }
        : storedPreferences && typeof storedPreferences === 'object' && !Array.isArray(storedPreferences) &&
          C.THEMES.includes(storedPreferences.theme) && Number.isInteger(storedPreferences.version) && storedPreferences.version > 0
          ? { theme: storedPreferences.theme, version: storedPreferences.version } : null;
      return ok({
        schemaVersion: C.SCHEMA_VERSION,
        contextVersion: verdict.authVersion,
        identity: verdict.identity,
        role: verdict.role,
        capabilities: accountMap.capabilitiesFor(verdict.identity, verdict.role),
        tenant: isBaseContext ? null : { tenantId: verdict.tenantId, memberId: verdict.memberId || null },
        defaultRequestUnit: defaultRequestUnit,
        contractRevision: '2.1', bindingVersion: contextV2.version(account.bindingVersion),
        tenantDisplayName: isBaseContext ? null : contextV2.tenantDisplayName(await getDoc(C.V2_COLLECTIONS.tenantSettings, verdict.tenantId), verdict.tenantId),
        preferences: preferences,
      });
    }

    // ---------- sendCode（写：验证码挑战；供应商未配置 → SERVICE_UNAVAILABLE）----------
    if (action === 'sendCode') {
      const bad = validateClientRequestId(event, requestId);
      if (bad) return bad;
      if ([accountSecurity.SECURITY_REAUTH, accountSecurity.CHANGE_PHONE_CODE].includes(event.purpose)) {
        return ok(await accountSecurity.sendSecurityCode(db, event, cloud.getWXContext(), smsSender));
      }
      if (['newPhoneE164', 'proofId', 'proofToken'].some(function (key) { return event[key] !== undefined; })) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const phone = String(event.phoneE164 || '');
      const purpose = String(event.purpose || '');
      if (!C.PHONE_RE.test(phone)) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const binding = purpose === phoneCode.BIND_PHONE_PURPOSE;
      if (C.PURPOSES.indexOf(purpose) === -1 && purpose !== phoneCode.ENTRY_PURPOSE && !binding) return fail(C.CODE.INVALID_PARAM, requestId, false);
      if (binding ? typeof event.sessionToken !== 'string' || !event.sessionToken || !/^\+86\d{11}$/.test(phone) : event.sessionToken !== undefined) return fail(C.CODE.INVALID_PARAM, requestId, false);
      if (purpose === phoneCode.ENTRY_PURPOSE && !/^\+86\d{11}$/.test(phone)) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const bindScope = binding ? await entryAuth.bindingSource(db, event, cloud.getWXContext()) : null;
      if (!smsSender) return fail(C.CODE.SERVICE_UNAVAILABLE, requestId, false);
      // login 用途绑定可信微信来源范围（OPENID/APPID/环境只取运行时上下文，不接受请求补充）。
      const sourceHash = binding ? phoneCode.sourceHashOf(phoneCode.sourceScopeOf(bindScope.loaded.wx)) : purpose === 'login' || purpose === phoneCode.ENTRY_PURPOSE
        ? phoneCode.sourceHashOf(phoneCode.sourceScopeOf(purpose === phoneCode.ENTRY_PURPOSE ? entryAuth.trustedSource(cloud.getWXContext()) : deviceGrant.trusted(cloud.getWXContext(), true)))
        : null;
      const gatePayload = { phone: phone, purpose: purpose };
      if (purpose === 'login' || purpose === phoneCode.ENTRY_PURPOSE) gatePayload.sourceHash = sourceHash;
      if (bindScope) Object.assign(gatePayload, { sourceHash, accountId: bindScope.accountId, sourceSessionId: bindScope.sourceSessionId, authVersion: bindScope.authVersion, securityVersion: bindScope.securityVersion });
      const gate = await idemGate('sendCode', bindScope ? bindScope.accountId : '', '', event.clientRequestId, gatePayload);
      if (gate.kind === 'conflict') return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
      const throttleId = throttleDocId('send', phone);
      const lockKeys = ['sendCode-phone:' + phone, 'sendCode-request:' + gate.id];
      const reserved = await withProcessLocks(lockKeys, function () {
        return db.runTransaction(async function (tx) {
          const now = nowMs();
          if (bindScope) await entryAuth.recheckBindingSource(tx, bindScope, event.sessionToken);
          const previous = await contextV2.readDoc(tx, C.V2_COLLECTIONS.requestKeys, gate.id);
          if (previous && Number(previous.expiresAt) > now) {
            if (previous.requestHash !== gate.hash) throw contextV2.error('IDEMPOTENCY_CONFLICT');
            if (previous.resultState === 'SUCCESS' || (!previous.resultState && previous.resultData && previous.resultData.challengeId)) {
              return { kind: 'replay', data: previous.resultData };
            }
            if (previous.resultState === 'FAILED') {
              return { kind: 'failed', code: previous.resultData && previous.resultData.code || C.CODE.SERVICE_UNAVAILABLE };
            }
            // SENDING / 未知旧状态都不重发；客户端用同一键重取最终结果。
            return { kind: 'pending', retryAfterSeconds: 1 };
          }
          const row = await contextV2.readDoc(tx, C.V2_COLLECTIONS.throttle, throttleId);
          const sendState = sendGateState(row, now);
          if (!sendState.ok) return { kind: 'limited', retryAfterSeconds: sendState.retryAfterSeconds };
          const challengeId = 'chg_' + crypto.randomBytes(10).toString('hex');
          const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
          await tx.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).set({
            data: {
              purpose: purpose,
              targetHash: targetHash(phone),
              codeHash: challengeCodeHash(challengeId, code),
              attempts: 0,
              used: false,
              deliveryState: 'reserved',
              sourceHash: sourceHash,
              ...(bindScope ? { accountId: bindScope.accountId, sourceSessionId: bindScope.sourceSessionId, authVersion: bindScope.authVersion, securityVersion: bindScope.securityVersion } : {}),
              createdAt: now,
              updatedAt: now,
              expiresAt: now + C.CODE_TTL_MS,
            },
          });
          // 额度与挑战同事务预留；供应商失败也保留此次占用，不能借失败重试绕过限流。
          await tx.collection(C.V2_COLLECTIONS.throttle).doc(throttleId).set({
            data: { lastSentAt: now, dayKey: sendState.dayKey, dayCount: sendState.dayCount + 1, updatedAt: now },
          });
          await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).set({
            data: {
              key: gate.id,
              action: 'sendCode',
              accountId: bindScope ? bindScope.accountId : '',
              tenantId: '',
              clientRequestId: event.clientRequestId,
              requestHash: gate.hash,
              resultState: 'SENDING',
              resultData: { state: 'SENDING' },
              challengeId: challengeId,
              createdAt: now,
              expiresAt: now + C.REQUEST_KEY_TTL_MS,
            },
          });
          return { kind: 'reserved', challengeId: challengeId, code: code };
        });
      });
      if (reserved.kind === 'pending') {
        return fail(C.CODE.RETRYABLE, requestId, true, { retryAfterSeconds: reserved.retryAfterSeconds });
      }
      if (reserved.kind === 'limited') {
        return fail(C.CODE.RETRYABLE, requestId, true, { retryAfterSeconds: reserved.retryAfterSeconds });
      }
      if (reserved.kind === 'failed') return fail(reserved.code, requestId, false);
      if (reserved.kind === 'replay') return ok(reserved.data);

      const data = { challengeId: reserved.challengeId, retryAfterSeconds: Math.ceil(C.SEND_INTERVAL_MS / 1000) };
      try {
        await smsSender(phone, reserved.code, purpose);
      } catch (err) {
        await withProcessLocks(lockKeys, function () {
          return db.runTransaction(async function (tx) {
            const now = nowMs();
            const requestKey = await contextV2.readDoc(tx, C.V2_COLLECTIONS.requestKeys, gate.id);
            const challenge = await contextV2.readDoc(tx, C.V2_COLLECTIONS.challenges, reserved.challengeId);
            if (requestKey && requestKey.requestHash === gate.hash && requestKey.challengeId === reserved.challengeId) {
              await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).update({
                data: {
                  resultState: 'FAILED',
                  resultData: { code: C.CODE.SERVICE_UNAVAILABLE },
                  completedAt: now,
                },
              });
            }
            if (challenge && challenge.deliveryState === 'reserved') {
              await tx.collection(C.V2_COLLECTIONS.challenges).doc(reserved.challengeId).update({
                data: {
                  used: true,
                  usedAt: now,
                  deliveryState: 'failed',
                  failedAt: now,
                  failureCode: 'PROVIDER_UNAVAILABLE',
                  updatedAt: now,
                },
              });
            }
          });
        }).catch(function () { /* 预留状态本身已不可验证；仍返回供应商失败，不谎报发送成功。 */ });
        return fail(C.CODE.SERVICE_UNAVAILABLE, requestId, false);
      }
      let finalized;
      try {
        finalized = await withProcessLocks(lockKeys, function () {
          return db.runTransaction(async function (tx) {
            const now = nowMs();
            if (bindScope) await entryAuth.recheckBindingSource(tx, bindScope, event.sessionToken);
            const requestKey = await contextV2.readDoc(tx, C.V2_COLLECTIONS.requestKeys, gate.id);
            const challenge = await contextV2.readDoc(tx, C.V2_COLLECTIONS.challenges, reserved.challengeId);
            if (!requestKey || requestKey.requestHash !== gate.hash || requestKey.challengeId !== reserved.challengeId ||
                requestKey.resultState !== 'SENDING' || !challenge || challenge.used === true || challenge.deliveryState !== 'reserved') {
              return { ok: false };
            }
            await tx.collection(C.V2_COLLECTIONS.challenges).doc(reserved.challengeId).update({
              data: { deliveryState: 'sent', sentAt: now, updatedAt: now },
            });
            await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).update({
              data: { resultState: 'SUCCESS', resultData: data, completedAt: now },
            });
            return { ok: true };
          });
        });
      } catch (err) {
        // 供应商已接收但本地最终化未知：不回放新秘密，不创建第二个挑战。
        return fail(C.CODE.RETRYABLE, requestId, true, { retryAfterSeconds: 1 });
      }
      if (!finalized || finalized.ok !== true) {
        return fail(C.CODE.RETRYABLE, requestId, true, { retryAfterSeconds: 1 });
      }
      return ok(data);
    }

    // ---------- phoneCodeLogin（短信验证码登录：用途/来源/额度隔离，单次原子消费）----------
    if (action === 'phoneCodeLogin') {
      const bad = validateClientRequestId(event, requestId);
      if (bad) return bad;
      const phone = String(event.phoneE164 || '');
      const challengeId = String(event.challengeId || '');
      const code = String(event.code || '');
      if (!C.PHONE_RE.test(phone) || !challengeId || !phoneCode.isSixDigitCode(code)) {
        return fail(C.CODE.INVALID_PARAM, requestId, false);
      }
      const wx = deviceGrant.trusted(cloud.getWXContext(), true);
      const sourceHash = phoneCode.sourceHashOf(phoneCode.sourceScopeOf(wx));
      const credentialId = 'cred_phone_' + sha256Hex(phone).slice(0, 32);
      const credential = await getDoc(C.V2_COLLECTIONS.credentials, credentialId);
      const knownAccount = credential && credential.kind === 'phone' && credential.phoneE164 === phone && credential.accountId
        ? await getDoc(C.V2_COLLECTIONS.accounts, credential.accountId)
        : null;
      const selected = knownAccount ? await deviceGrant.choice(db, knownAccount) : null;
      const gate = await idemGate('phoneCodeLogin', '', '', event.clientRequestId, {
        phone: phone, challengeId: challengeId, codeDigest: challengeCodeHash(challengeId, code), sourceHash: sourceHash,
      });
      if (gate.kind === 'conflict') return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
      if (gate.kind === 'replay') {
        const outcome = gate.data && gate.data.outcome;
        if (outcome === 'SUCCESS') return fail(C.CODE.LOGIN_CODE_USED, requestId, false);
        if (outcome === 'REGISTRATION_REQUIRED') return fail(C.CODE.REGISTRATION_REQUIRED, requestId, false);
        return fail(C.CODE.LOGIN_FAILED, requestId, false);
      }
      const loginLockKeys = ['phoneCodeLogin-challenge:' + challengeId, 'phoneCodeLogin-request:' + gate.id];
      const outcome = await withProcessLocks(loginLockKeys, function () {
        return db.runTransaction(async function (tx) {
          const now = nowMs();
          const existingKey = await contextV2.readDoc(tx, C.V2_COLLECTIONS.requestKeys, gate.id);
          if (existingKey && Number(existingKey.expiresAt) > now) {
            if (existingKey.requestHash !== gate.hash) throw contextV2.error('IDEMPOTENCY_CONFLICT');
            const replayOutcome = existingKey.resultData && existingKey.resultData.outcome;
            if (replayOutcome === 'SUCCESS') return { kind: 'LOGIN_CODE_USED' };
            if (replayOutcome === 'REGISTRATION_REQUIRED') return { kind: 'REGISTRATION_REQUIRED' };
            return { kind: 'LOGIN_FAILED' };
          }
          const challenge = await contextV2.readDoc(tx, C.V2_COLLECTIONS.challenges, challengeId);
          if (!challenge || challenge.purpose !== 'login') return { kind: 'LOGIN_FAILED' };
          if (challenge.used === true) return { kind: 'LOGIN_CODE_USED' };
          if (challenge.deliveryState !== 'sent' || !(Number(challenge.expiresAt) > now) || Number(challenge.attempts) >= C.CODE_MAX_ATTEMPTS ||
              challenge.targetHash !== targetHash(phone) || challenge.sourceHash !== sourceHash) {
            return { kind: 'LOGIN_FAILED' };
          }
          if (challenge.codeHash !== challengeCodeHash(challengeId, code)) {
            // 错码计数必须在事务提交后返回错误，不能 throw 回滚计数。
            await tx.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({
              data: { attempts: Number(challenge.attempts || 0) + 1, lastFailedAt: now },
            });
            return { kind: 'LOGIN_FAILED' };
          }
          const consume = { used: true, usedAt: now, consumedBy: 'phoneCodeLogin' };
          const liveCredential = await contextV2.readDoc(tx, C.V2_COLLECTIONS.credentials, credentialId);
          if (!liveCredential || liveCredential.kind !== 'phone' || liveCredential.phoneE164 !== phone) {
            await tx.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({ data: consume });
            await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).set({ data: {
            key: gate.id, action: 'phoneCodeLogin', accountId: '', tenantId: '',
            clientRequestId: event.clientRequestId, requestHash: gate.hash,
              resultState: 'REGISTRATION_REQUIRED', resultData: { outcome: 'REGISTRATION_REQUIRED' },
              createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS,
            } });
            return { kind: 'REGISTRATION_REQUIRED' };
          }
          if (!knownAccount || liveCredential.accountId !== knownAccount._id) {
            await tx.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({ data: consume });
            await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).set({ data: {
            key: gate.id, action: 'phoneCodeLogin', accountId: '', tenantId: '',
            clientRequestId: event.clientRequestId, requestHash: gate.hash,
              resultState: 'LOGIN_FAILED', resultData: { outcome: 'LOGIN_FAILED' },
              createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS,
            } });
            return { kind: 'LOGIN_FAILED' };
          }
          const liveAccount = await contextV2.readDoc(tx, C.V2_COLLECTIONS.accounts, knownAccount._id);
          if (!liveAccount || liveAccount.status !== 'active' || liveAccount.deleted === true ||
              Number(liveAccount.authVersion) !== Number(knownAccount.authVersion)) {
            await tx.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({ data: consume });
            await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).set({ data: {
            key: gate.id, action: 'phoneCodeLogin', accountId: '', tenantId: '',
            clientRequestId: event.clientRequestId, requestHash: gate.hash,
              resultState: 'LOGIN_FAILED', resultData: { outcome: 'LOGIN_FAILED' },
              createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS,
            } });
            return { kind: 'LOGIN_FAILED' };
          }
          const issued = await issueSessionInTx(tx, knownAccount, wx, selected);
          await tx.collection(C.V2_COLLECTIONS.challenges).doc(challengeId).update({ data: consume });
          await tx.collection(C.V2_COLLECTIONS.requestKeys).doc(gate.id).set({ data: {
            key: gate.id, action: 'phoneCodeLogin', accountId: '', tenantId: '',
            clientRequestId: event.clientRequestId, requestHash: gate.hash,
            resultState: 'SUCCESS', resultData: { outcome: 'SUCCESS' }, createdAt: now, expiresAt: now + C.REQUEST_KEY_TTL_MS,
          } });
          return { kind: 'SUCCESS', account: issued.account, route: issued.route, token: issued.token, expiresAt: issued.expiresAt, chosen: issued.selected };
        });
      });
      if (outcome.kind === 'SUCCESS') {
        const tenantId = outcome.chosen.member ? outcome.chosen.member.tenantId : outcome.chosen.entitlement ? outcome.chosen.entitlement.tenantId : null;
        const settings = tenantId ? await getDoc(C.V2_COLLECTIONS.tenantSettings, tenantId) : null;
        return ok(Object.assign({}, outcome.route, {
          tenant: tenantId,
          tenantDisplayName: tenantId ? contextV2.tenantDisplayName(settings, tenantId) : null,
          sessionToken: outcome.token,
          expiresAt: outcome.expiresAt,
          sessionExpiresAt: outcome.expiresAt,
          contextExpiresAt: null,
          identities: await identitiesOf(outcome.account._id),
        }));
      }
      if (outcome.kind === 'REGISTRATION_REQUIRED') return fail(C.CODE.REGISTRATION_REQUIRED, requestId, false);
      if (outcome.kind === 'LOGIN_CODE_USED') return fail(C.CODE.LOGIN_CODE_USED, requestId, false);
      return fail(C.CODE.LOGIN_FAILED, requestId, false);
    }

    // ---------- register: account/credential/challenge/session/idempotency commit together ----------
    if (action === 'register' || action === 'wechatRegister') {
      if (!contextV2.validRequestId(event.clientRequestId) || !['user', 'owner'].includes(event.initialIdentity)) return fail('INVALID_PARAM', requestId, false);
      const phone = String(event.phoneE164 || '');
      const wx = deviceGrant.trusted(cloud.getWXContext(), true);
      const openid = action === 'wechatRegister' ? wx.transportOpenId : '';
      if (action === 'wechatRegister' && !openid) return fail('UNAUTHORIZED', requestId, false);
      if (action === 'register' && (!C.PHONE_RE.test(phone) || !credentials.validatePassword(event.password).ok)) return fail('INVALID_PARAM', requestId, false);
      const credentialId = action === 'register' ? 'cred_phone_' + sha256Hex(phone).slice(0, 32) : 'cred_wechat_' + sha256Hex(openid).slice(0, 32);
      const existingCredential = await getDoc(C.V2_COLLECTIONS.credentials, credentialId);
      const existingAccount = existingCredential && await getDoc(C.V2_COLLECTIONS.accounts, existingCredential.accountId);
      if (!existingCredential || !existingAccount || session.isRegistrationPending(existingAccount)) return fail('UPGRADE_REQUIRED', requestId, false);
      const key = contextV2.requestKey(credentialId, action, event.clientRequestId);
      // Only digests in request_keys, never passwords, verification codes or tokens.
      const requestHash = contextV2.hashToken(contextV2.stable({ action, credentialId, initialIdentity: event.initialIdentity, challengeId: event.challengeId || null, passwordDigest: event.password ? sha256Hex(event.password) : null, codeDigest: event.code ? sha256Hex(event.code) : null }));
      const previous = await contextV2.readDoc(db, 'request_keys', key);
      if (!previous && action === 'register') {
        const checked = await consumeChallenge(String(event.challengeId || ''), 'register', String(event.code || ''), targetHash(phone), requestId);
        if (checked.error) return checked.error;
      }
      const passwordHash = action === 'register' ? credentials.hashPassword(event.password, { now: nowMs() }) : null;
      const created = await db.runTransaction(async (tx) => {
        const old = await contextV2.readDoc(tx, 'request_keys', key);
        let account, replayed = false;
        if (old) {
          if (old.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT');
          account = await contextV2.readDoc(tx, 'accounts', old.accountId); replayed = true;
          if (!account || account.deleted || account.status !== 'active') throw contextV2.error('UNAUTHORIZED');
        } else {
          if (await contextV2.readDoc(tx, 'account_credentials', credentialId)) throw contextV2.error('ACCOUNT_EXISTS');
          const now = nowMs(), accountId = 'acct_' + crypto.randomBytes(16).toString('hex');
          account = { _id: accountId, accountId, status: 'active', authVersion: 1, securityVersion: 1, bindingVersion: 1, initialIdentity: event.initialIdentity, lastIdentity: event.initialIdentity,
            personalProfile: { displayName: '', contactPhone: '' }, personalProfileVersion: 1, createdAt: now, preferences: { theme: 'light', version: 1 } };
          const data = { ...account }; delete data._id;
          await deviceGrant.uniqueSet(tx, 'accounts', accountId, data);
          const credential = { credentialId, accountId, kind: action === 'register' ? 'phone' : 'wechat', verifiedAt: now };
          if (action === 'register') {
            const challenge = await contextV2.readDoc(tx, 'auth_challenges', event.challengeId);
            if (!challenge || challenge.used || challenge.purpose !== 'register' || challenge.expiresAt <= now || challenge.attempts >= C.CODE_MAX_ATTEMPTS ||
                challenge.targetHash !== targetHash(phone) || challenge.codeHash !== challengeCodeHash(event.challengeId, event.code)) throw contextV2.error('INVALID_PARAM');
            credential.phoneE164 = phone; credential.password = passwordHash;
            await tx.collection('auth_challenges').doc(event.challengeId).update({ data: { used: true, usedAt: now } });
          } else credential.wechatOpenId = openid;
          await deviceGrant.uniqueSet(tx, 'account_credentials', credentialId, credential);
          await tx.collection('request_keys').doc(key).set({ data: { accountId, action, requestHash, createdAt: now } });
        }
        const selected = await deviceGrant.choice(db, account);
        const qualification = await deviceGrant.recheckChoice(tx, selected, account._id);
        const route = { ...selected, ...qualification };
        const built = session.buildSessionRecord({ accountId: account._id, authVersion: account.authVersion, securityVersion: contextV2.version(account.securityVersion), transportOpenId: wx.transportOpenId,
          appId: wx.appId, environmentId: wx.environmentId, identityScope: contextRefresh.normalize(session.identityScope(account, route)), now: nowMs() });
        await deviceGrant.uniqueSet(tx, 'account_sessions', 'sess_' + crypto.randomBytes(16).toString('hex'), built.record);
        await deviceGrant.barrier(tx, account);
        return { account, token: built.token, expiresAt: built.record.expiresAt, replayed, route };
      });
      return ok({ ...deviceGrant.routeResult(created.account, created.route), sessionToken: created.token, expiresAt: created.expiresAt, sessionExpiresAt: created.expiresAt, contextExpiresAt: null, identities: await identitiesOf(created.account._id), replayed: created.replayed });
    }

    // ---------- passwordLogin（统一 LOGIN_FAILED；双维度限流）----------
    if (action === 'passwordLogin') {
      const identifier = passwordLoginIdentifier(event);
      if (!identifier) return recordPasswordLoginFailure('invalid-input', requestId);
      const wx = deviceGrant.trusted(cloud.getWXContext(), true);
      const credential = await getDoc(C.V2_COLLECTIONS.credentials, identifier.credentialId);
      const account = credential && await getDoc(C.V2_COLLECTIONS.accounts, credential.accountId);
      const throttleKey = account ? account._id : 'unknown:' + identifier.credentialId;
      const accountKey = throttleDocId('login-acct', throttleKey);
      const locked = await throttleLocked(accountKey);
      if (locked.locked) {
        return fail(C.CODE.LOGIN_FAILED, requestId, true, { retryAfterSeconds: locked.retryAfterSeconds });
      }
      if (!credential || !account || account.status !== 'active' || account.deleted ||
          credential.deleted || credential.status && credential.status !== 'active' ||
          credential.kind !== identifier.kind ||
          identifier.kind === 'phone' && credential.phoneE164 !== identifier.phoneE164 ||
          identifier.kind === 'username' && credential.usernameNormalized !== identifier.normalizedUsername) {
        return recordPasswordLoginFailure(throttleKey, requestId);
      }
      if (session.isRegistrationPending(account)) return fail(C.CODE.UPGRADE_REQUIRED, requestId, false);
      const selected = await deviceGrant.choice(db, account);
      const outcome = await db.runTransaction(async function (tx) {
        const currentCredential = await contextV2.readDoc(tx, C.V2_COLLECTIONS.credentials, identifier.credentialId);
        const currentAccount = currentCredential && await contextV2.readDoc(tx, C.V2_COLLECTIONS.accounts, currentCredential.accountId);
        if (!currentCredential || !currentAccount || currentAccount.status !== 'active' || currentAccount.deleted ||
            currentCredential.deleted || currentCredential.status && currentCredential.status !== 'active' ||
            currentCredential.kind !== identifier.kind) return { invalid: true };
        if (session.isRegistrationPending(currentAccount)) return { upgrade: true };
        const canonical = await passwordState.readCanonical(tx, currentAccount._id);
        if (canonical) {
          if (!passwordState.verifyVerifier(event.password, canonical.password)) return { invalid: true };
        } else {
          if (identifier.kind !== 'phone' || currentCredential.phoneE164 !== identifier.phoneE164 ||
              !passwordState.verifyVerifier(event.password, currentCredential.password)) return { invalid: true };
          await passwordState.createCanonicalInTx(tx, currentAccount._id, event.password, Date.now());
          await tx.collection(C.V2_COLLECTIONS.credentials).doc(identifier.credentialId).update({
            data: { legacyPasswordRevokedAt: Date.now(), updatedAt: Date.now() },
          });
        }
        const issued = await issueSessionInTx(tx, currentAccount, wx, selected);
        return { issued, account: currentAccount };
      });
      if (outcome.invalid) return recordPasswordLoginFailure(throttleKey, requestId);
      if (outcome.upgrade) return fail(C.CODE.UPGRADE_REQUIRED, requestId, false);
      await throttleReset(accountKey);
      const issued = outcome.issued;
      return ok({
        sessionToken: issued.token,
        ...issued.route,
        identities: await identitiesOf(outcome.account._id),
        expiresAt: issued.expiresAt,
        sessionExpiresAt: issued.expiresAt, contextExpiresAt: null,
      });
    }

    // ---------- wechatLogin（可信上下文；未映射 → needsProfile）----------
    if (action === 'wechatLogin') {
      const openid = (cloud.getWXContext() || {}).OPENID;
      if (!openid) return fail(C.CODE.UNAUTHORIZED, requestId, false);
      const credentialId = 'cred_wechat_' + sha256Hex(openid).slice(0, 32);
      const credential = await getDoc(C.V2_COLLECTIONS.credentials, credentialId);
      if (!credential) return ok({ contractRevision: '2.1', needsRegistration: true, needsProfile: true });
      const account = await getDoc(C.V2_COLLECTIONS.accounts, credential.accountId);
      if (!account || account.status !== 'active') return fail(C.CODE.UNAUTHORIZED, requestId, false);
      const issued = await issueSession(account, deviceGrant.trusted(cloud.getWXContext(), true));
      return ok({
        sessionToken: issued.token,
        ...issued.route,
        identities: await identitiesOf(account._id),
        expiresAt: issued.expiresAt,
        sessionExpiresAt: issued.expiresAt, contextExpiresAt: null,
      });
    }

    // ---------- recoverPassword（一次性；撤全部旧会话/上下文；不泄露账号存在）----------
    if (action === 'recoverPassword') {
      const bad = validateClientRequestId(event, requestId);
      if (bad) return bad;
      const phone = String(event.phoneE164 || '');
      const policy = credentials.validatePassword(event.newPassword);
      if (!C.PHONE_RE.test(phone) || !policy.ok) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const gate = await idemGate('recoverPassword', '', '', event.clientRequestId, {
        phone: phone, challengeId: String(event.challengeId || ''), code: String(event.code || ''), passwordDigest: sha256Hex(event.newPassword),
      });
      if (gate.kind === 'conflict') return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
      if (gate.kind === 'replay') return ok(gate.data);
      const checked = await consumeChallenge(String(event.challengeId || ''), 'recover', String(event.code || ''), targetHash(phone), requestId);
      if (checked.error) return checked.error;
      const credentialId = 'cred_phone_' + sha256Hex(phone).slice(0, 32);
      const credential = await getDoc(C.V2_COLLECTIONS.credentials, credentialId);
      const sessionRows = credential ? await contextV2.scan(db, 'account_sessions', { accountId: credential.accountId }) : [];
      const grantRows = credential ? await contextV2.scan(db, 'account_device_grants', { accountId: credential.accountId }) : [];
      const data = await db.runTransaction(async (tx) => {
        const oldKey = await contextV2.readDoc(tx, 'request_keys', gate.id);
        if (oldKey) { if (oldKey.requestHash !== gate.hash) throw contextV2.error('IDEMPOTENCY_CONFLICT'); return oldKey.resultData; }
        const challenge = await contextV2.readDoc(tx, 'auth_challenges', checked.challenge._id);
        if (!challenge || challenge.used || challenge.expiresAt <= nowMs() || challenge.attempts >= C.CODE_MAX_ATTEMPTS || challenge.codeHash !== challengeCodeHash(challenge._id, event.code)) throw contextV2.error('INVALID_PARAM');
        const cred = await contextV2.readDoc(tx, 'account_credentials', credentialId);
        if (cred) {
          const a = await contextV2.readDoc(tx, 'accounts', cred.accountId);
          if (a) {
            session.assertRegistrationComplete(a);
            await passwordState.replaceCanonicalInTx(tx, a._id, event.newPassword, nowMs());
            // The phone credential keeps its identity function, never a second
            // authoritative password verifier after canonical migration.
            await tx.collection('account_credentials').doc(credentialId).update({
              data: { password: null, legacyPasswordRevokedAt: nowMs(), updatedAt: nowMs() },
            });
            await tx.collection('accounts').doc(a._id).update({ data: { authVersion: contextV2.version(a.authVersion) + 1, securityVersion: contextV2.version(a.securityVersion) + 1, updatedAt: nowMs() } });
            for (const id of new Set([...(a.grantIds || []), ...grantRows.map((g) => g._id)])) {
              const g = await contextV2.readDoc(tx, 'account_device_grants', id);
              if (g && g.accountId === a._id) await deviceGrant.revokeGrant(tx, g, 'password_changed');
            }
            for (const row of sessionRows) {
              const fresh = await contextV2.readDoc(tx, 'account_sessions', row._id);
              if (fresh && fresh.accountId === a._id) await tx.collection('account_sessions').doc(row._id).update({ data: { revokedAt: nowMs() } });
            }
          }
        }
        await tx.collection('auth_challenges').doc(challenge._id).update({ data: { used: true, usedAt: nowMs() } });
        const result = { reset: true, contractRevision: '2.1' };
        await tx.collection('request_keys').doc(gate.id).set({ data: { action: 'recoverPassword', requestHash: gate.hash, resultData: result, createdAt: nowMs(), expiresAt: nowMs() + C.REQUEST_KEY_TTL_MS } });
        return result;
      });
      return ok(data);
    }

    // ---------- bindWechat（已登录 + 一次性所有权挑战；不合并、不抢绑）----------
    if (action === 'bindWechat') {
      const bad = validateClientRequestId(event, requestId);
      if (bad) return bad;
      const loaded = await requireBusinessContext(event, requestId);
      if (loaded.error) return loaded.error;
      const openid = (cloud.getWXContext() || {}).OPENID;
      if (!openid) return fail(C.CODE.UNAUTHORIZED, requestId, false);
      const account = loaded.account;
      const gate = await idemGate('bindWechat', account._id, loaded.verdict.tenantId, event.clientRequestId, {
        challengeId: String(event.challengeId || ''), code: String(event.code || ''),
      });
      if (gate.kind === 'conflict') return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
      if (gate.kind === 'replay') return ok(gate.data);
      const phoneCred = await getFirst(C.V2_COLLECTIONS.credentials, { accountId: account._id, kind: 'phone' });
      if (!phoneCred) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const checked = await consumeChallenge(String(event.challengeId || ''), 'bind', String(event.code || ''), targetHash(phoneCred.phoneE164), requestId);
      if (checked.error) return checked.error;
      const wechatId = 'cred_wechat_' + sha256Hex(openid).slice(0, 32);
      const data = await db.runTransaction(async (tx) => {
        const a = await profileRecheck(tx, loaded);
        const idem = await contextV2.readDoc(tx, 'request_keys', gate.id);
        if (idem) { if (idem.requestHash !== gate.hash) throw contextV2.error('IDEMPOTENCY_CONFLICT'); return idem.resultData; }
        const challenge = await contextV2.readDoc(tx, 'auth_challenges', checked.challenge._id);
        const pc = await contextV2.readDoc(tx, 'account_credentials', phoneCred._id);
        if (!challenge || challenge.used || challenge.expiresAt <= nowMs() || challenge.attempts >= C.CODE_MAX_ATTEMPTS || challenge.codeHash !== challengeCodeHash(challenge._id, event.code) || !pc || pc.accountId !== a._id || challenge.targetHash !== targetHash(pc.phoneE164)) throw contextV2.error('INVALID_PARAM');
        const bound = await contextV2.readDoc(tx, 'account_credentials', wechatId);
        if (bound && bound.accountId !== a._id) throw contextV2.error('WECHAT_BOUND_CONFLICT');
        if (!bound) await tx.collection('account_credentials').doc(wechatId).set({ data: { credentialId: wechatId, accountId: a._id, kind: 'wechat', wechatOpenId: openid, verifiedAt: nowMs() } });
        await tx.collection('auth_challenges').doc(challenge._id).update({ data: { used: true, usedAt: nowMs() } });
        const result = { bound: true };
        await tx.collection('request_keys').doc(gate.id).set({ data: { action: 'bindWechat', accountId: a._id, requestHash: gate.hash, resultData: result, createdAt: nowMs(), expiresAt: nowMs() + C.REQUEST_KEY_TTL_MS } });
        return result;
      });
      return ok(data);
    }

    // switchIdentity / logout are handled above by the atomic V2.1 service.

    // ---------- updatePreferences（账号级；CAS 版本；基础上下文可用）----------
    if (action === 'updatePreferences') {
      const bad = validateClientRequestId(event, requestId);
      if (bad) return bad;
      const loaded = await loadContextRecord(event.contextToken);
      if (!loaded.ok) return fail(loaded.code, requestId, false);
      const theme = String(event.theme || '');
      const expectedVersion = Number(event.version);
      if (C.THEMES.indexOf(theme) === -1) return fail(C.CODE.INVALID_PARAM, requestId, false);
      if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const account = loaded.account;
      const gate = await idemGate('updatePreferences', account._id, '', event.clientRequestId, {
        theme: theme, version: expectedVersion,
      });
      if (gate.kind === 'conflict') return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
      if (gate.kind === 'replay') return ok(gate.data);
      const preferences = account.preferences || { theme: 'light', version: 1 };
      if (Number(preferences.version) !== expectedVersion) return fail(C.CODE.VERSION_CONFLICT, requestId, false);
      const next = { theme: theme, version: expectedVersion + 1 };
      await db.collection(C.V2_COLLECTIONS.accounts).doc(account._id).update({
        data: { preferences: next, updatedAt: nowMs() },
      });
      const data = { preferences: next, version: next.version };
      await idemStore(gate, 'updatePreferences', account._id, '', event.clientRequestId, data);
      return ok(data);
    }

    // Legacy updateProfile already delegates to updateProfileV21 above.

    return fail(C.CODE.INVALID_PARAM, requestId, false);
  } catch (err) {
    if (err && ['UNAUTHORIZED', 'CONTEXT_EXPIRED', 'CONTEXT_SCOPE_MISSING', 'INVALID_PARAM', 'INVALID_ARGUMENT', 'ACCOUNT_EXISTS', 'SOURCE_ACCOUNT_EXISTS', 'CONTACT_PHONE_TAKEN', 'LOGIN_FAILED', 'LOGIN_CODE_USED', 'REGISTRATION_REQUIRED', 'WECHAT_BOUND_CONFLICT', 'ACCOUNT_LINK_CONFLICT', 'DEVICE_TOKEN_DELIVERY_LOST', 'DEVICE_GRANT_REVOKED', 'DEVICE_REVOKE_FAILED', 'RATE_LIMITED', 'MEMBERSHIP_SYNC_REQUIRED', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT', 'FORBIDDEN', 'NOT_FOUND', 'AUTH_FAILED', 'CODE_USED', 'CODE_EXPIRED', 'AUTH_RESULT_UNKNOWN', 'REGISTRATION_UNAVAILABLE', 'CONSENT_REQUIRED', 'SESSION_CHANGED', 'USERNAME_INVALID', 'USERNAME_TAKEN', 'UPGRADE_REQUIRED', 'ALREADY_COMPLETED', 'PASSWORD_ALREADY_SET', 'PASSWORD_NOT_SET', 'REAUTH_REQUIRED', 'PROOF_EXPIRED', 'SERVICE_UNAVAILABLE', 'PROFILE_REQUIRED'].includes(err.code)) return fail(err.code, requestId, err.code === 'RATE_LIMITED', err.retryAfterSeconds ? { retryAfterSeconds: err.retryAfterSeconds } : null);
    if (err && err.code === 'PHONE_ALREADY_BOUND') return fail(err.code, requestId, false);
    // 固定诊断码 + 公开 requestId；不打异常细节、不打身份/数据（JH-11）。
    if (err && err.statCode) {
      console.error('[authAccount] 执行失败', { code: err.statCode, requestId: requestId });
      return fail(C.CODE.RETRYABLE, requestId, true, { diagnostic: err.statCode });
    }
    console.error('[authAccount] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail(C.CODE.RETRYABLE, requestId, true);
  }
};

// 本地用例专用：仅暴露只读常量，供离线测试核对冻结门限；不改变生产行为。
exports._test = {
  setEntryConfig: entryAuth.setTestConfig,
  setQuickPhoneResolver: entryAuth.setQuickPhoneResolver,
  setHmacKey: requestProof.setTestKey,
  constants: {
    schemaVersion: C.SCHEMA_VERSION,
    reservedFields: C.RESERVED_FIELDS.slice(),
    requestUnits: C.REQUEST_UNITS.slice(),
    themes: C.THEMES.slice(),
    purposes: C.PURPOSES.slice(),
    codeTtlMs: C.CODE_TTL_MS,
    codeMaxAttempts: C.CODE_MAX_ATTEMPTS,
    sendIntervalMs: C.SEND_INTERVAL_MS,
    sendDailyMax: C.SEND_DAILY_MAX,
    requestKeyTtlMs: C.REQUEST_KEY_TTL_MS,
    loginAccountMax: C.LOGIN_ACCOUNT_MAX,
    loginWindowMs: C.LOGIN_WINDOW_MS,
    lockMs: C.LOCK_MS,
  },
  /** 只供离线用例注入验证码发送器（捕获 code 在内存中）；生产未配置 → SERVICE_UNAVAILABLE。 */
  setSmsSender: function (fn) {
    smsSender = typeof fn === 'function' ? fn : null;
  },
  /** 脱敏配置状态（只回键名/布尔，不回秘密值）。 */
  smsConfig: function () {
    return smsSenderLib.describeConfig();
  },
};
