/**
 * session —— 会话令牌（JADE-V2 B02，X00-F3 冻结门限）。
 *
 * 设计：token ≥256bit 不透明随机（base64url），服务端只存 sha256 摘要（tokenHash）；
 *   TTL ≤2h、滑动续期上限 12h；改密/停用/切身份/改角色 → authVersion+1，旧会话立即失效（调用方比对）。
 * 边界：不依赖 wx-server-sdk；明文 token 只在签发时返回一次，绝不落库、不进日志。
 */

'use strict';

const crypto = require('crypto');
const contextV2 = require('./context-v2');

const C = {
  TOKEN_BYTES: 32,
  TOKEN_PATTERN: /^[A-Za-z0-9_-]{43}$/,
  TTL_MS: 2 * 60 * 60 * 1000,
  SLIDING_MAX_MS: 12 * 60 * 60 * 1000,
  RENEW_AFTER_MS: 5 * 60 * 1000,
  CODE_UNAUTHORIZED: 'UNAUTHORIZED',
};

function generateToken() {
  return crypto.randomBytes(C.TOKEN_BYTES).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function isValidTokenFormat(token) {
  return typeof token === 'string' && C.TOKEN_PATTERN.test(token);
}

function hashToken(token) {
  return contextV2.hashToken(token);
}

/** 会话记录（写 account_sessions，kind:'session'）。 */
function buildSessionRecord(input) {
  const spec = input || {};
  const now = Number(spec.now);
  if (!Number.isFinite(now)) throw new Error('session: now is required');
  const token = generateToken();
  const ttlMs = Math.min(
    Number.isFinite(Number(spec.ttlMs)) && Number(spec.ttlMs) > 0 ? Number(spec.ttlMs) : C.TTL_MS,
    C.TTL_MS
  );
  return {
    token: token,
    record: {
      kind: 'session',
      tokenHash: hashToken(token),
      accountId: String(spec.accountId || ''),
      transportOpenId: spec.transportOpenId ? String(spec.transportOpenId) : '',
      appId: spec.appId ? String(spec.appId) : '',
      environmentId: spec.environmentId ? String(spec.environmentId) : '',
      identityScope: spec.identityScope || null,
      ...(spec.contractRevision === '2.1-r5' ? { contractRevision: '2.1-r5' } : spec.contractRevision === '2.1-r4' ? { contractRevision: '2.1-r4' } : {}),
      authVersion: Number(spec.authVersion),
      securityVersion: contextV2.version(spec.securityVersion),
      fullAuthenticatedAt: spec.fullAuthenticatedAt == null ? now : spec.fullAuthenticatedAt,
      grantId: spec.grantId || null,
      sourceSessionId: spec.sourceSessionId || null,
      createdAt: now,
      expiresAt: now + ttlMs,
      lastSeenAt: now,
      slidingMaxAt: now + C.SLIDING_MAX_MS,
      revokedAt: null,
    },
  };
}

/** 校验会话记录（账号状态与 authVersion 由调用方带入）。失效统一 UNAUTHORIZED（需重新登录）。 */
function verifySessionRecord(input) {
  const spec = input || {};
  const record = spec.record;
  const now = Number(spec.now);
  const rejected = function () { return { ok: false, code: C.CODE_UNAUTHORIZED }; };
  if (!record || record.kind !== 'session') return rejected();
  if (!Number.isFinite(now)) return rejected();
  if (record.revokedAt) return rejected();
  if (!(Number(record.expiresAt) > now)) return rejected();
  const account = spec.account;
  if (!account || account.status !== 'active' || account.deleted === true) return rejected();
  if (Number(account.authVersion) !== Number(record.authVersion)) return rejected();
  if (contextV2.version(account.securityVersion) !== contextV2.version(record.securityVersion)) return rejected();
  return {
    ok: true,
    accountId: String(record.accountId),
    authVersion: Number(record.authVersion),
    expiresAt: Number(record.expiresAt),
    shouldRenew: now - Number(record.lastSeenAt || 0) > C.RENEW_AFTER_MS && Number(record.expiresAt) < Number(record.slidingMaxAt),
  };
}

/** 滑动续期：只延长到 12h 上限；返回新 expiresAt（调用方落库）。 */
function renewedExpiry(record, now) {
  const cap = Number(record.slidingMaxAt) || 0;
  const next = Math.min(now + C.TTL_MS, cap);
  return Math.max(next, Number(record.expiresAt) || 0);
}

/** Server-selected locator snapshot; never substitutes for current permissions. */
function identityScope(account, selected) {
  const m = selected.member, e = selected.entitlement;
  return {
    selectedIdentity: selected.selectedIdentity, routeState: selected.routeState,
    tenantId: m ? m.tenantId : e ? e.tenantId : null,
    memberId: m ? String(m.memberId || m._id) : null,
    membershipDocId: m ? m._id : null, membershipVersion: m ? contextV2.version(m.version) : null,
    entitlementId: e ? e._id : null, entitlementVersion: e ? contextV2.version(e.version) : null,
    bindingVersion: contextV2.version(account.bindingVersion),
  };
}

function isRegistrationPending(account) {
  return !!account && account.registrationRevision === 1 &&
    !(Number.isSafeInteger(account.registrationCompletedAt) && account.registrationCompletedAt > 0);
}

function assertRegistrationComplete(account) {
  if (isRegistrationPending(account)) throw contextV2.error('UPGRADE_REQUIRED');
  return account;
}

module.exports = {
  constants: C,
  generateToken: generateToken,
  isValidTokenFormat: isValidTokenFormat,
  hashToken: hashToken,
  buildSessionRecord: buildSessionRecord,
  verifySessionRecord: verifySessionRecord,
  renewedExpiry: renewedExpiry,
  identityScope: identityScope,
  isRegistrationPending,
  assertRegistrationComplete,
};
