/**
 * context-v2 —— JADE-V2 上下文令牌的**唯一**签发/校验实现（B01 冻结；B02 复用，不得重写）。
 *
 * 设计边界（X00-F3 / B01 开工回执 D1）：
 *   · 不透明随机 token ≥256bit，明文只下发一次；服务端只存 sha256 摘要（tokenHash）。
 *   · contextToken TTL ≤10min；每次请求由调用方复核 authVersion / 租户 / 角色 / 成员资格。
 *   · 改密 / 停用 / 切身份 / 角色变更 ⇒ accounts.authVersion+1 ⇒ 旧 context 立即失效。
 *   · 本模块是纯函数（除随机源），不依赖 wx-server-sdk、不访问数据库、不写日志——可离线测试，
 *     也保证 B02 的会话/上下文签发与 B01 的校验是同一份实现。
 *   · 任何日志、错误与返回值都不得包含 token 明文（token 只从 buildContextRecord 返回一次）。
 */

'use strict';

const crypto = require('crypto');

const C = {
  SCHEMA_VERSION: 2,
  // X00-F3：contextToken TTL ≤10min（本值是上限，调用方可取更短）。
  CONTEXT_TTL_MS: 10 * 60 * 1000,
  CONTEXT_TOKEN_BYTES: 32, // ≥256bit
  CONTEXT_TOKEN_LENGTH: 43, // 32B base64url（无 padding）
  TOKEN_PATTERN: /^[A-Za-z0-9_-]{43}$/,
  // 会话设计值（B02 实施；本包只落上下文，不落会话 action）。
  SESSION_TOKEN_BYTES: 32,
  SESSION_TTL_MS: 2 * 60 * 60 * 1000,
  SESSION_SLIDING_MAX_MS: 12 * 60 * 60 * 1000,
  IDENTITY_USER: 'user',
  IDENTITY_OWNER: 'owner',
  // 基础账号上下文（B02/D3）：无 tenantId/role、capabilities:[]，只服务开通页；不得被任何经营动作接受。
  IDENTITY_ACCOUNT: 'account',
  ACCOUNT_STATUS_ACTIVE: 'active',
  CODE_CONTEXT_EXPIRED: 'CONTEXT_EXPIRED',
};

/** 不透明随机 token（base64url，无 padding）。只用于签发即时返回；落库一律走 hashToken。 */
function randomToken(bytes) {
  return crypto.randomBytes(bytes || C.CONTEXT_TOKEN_BYTES).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** 服务端存储/检索用的 token 摘要（sha256 十六进制小写全串）。 */
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token), 'utf8').digest('hex');
}

function isValidTokenFormat(token) {
  return typeof token === 'string' && C.TOKEN_PATTERN.test(token);
}

/**
 * 签发上下文记录。
 * input: {accountId, identity('user'|'owner'), tenantId, memberId?, role?, authVersion, now, ttlMs?}
 * 返回 {token, record}；record 由调用方写入 account_sessions（kind:'context'），
 * 明文 token 只在本次返回值里出现一次，绝不落库、绝不进日志。
 */
function buildContextRecord(input) {
  const spec = input || {};
  const now = Number(spec.now);
  if (!Number.isFinite(now)) throw new Error('context-v2: now is required');
  const requested = Number(spec.ttlMs);
  const ttlMs = Math.min(Number.isFinite(requested) && requested > 0 ? requested : C.CONTEXT_TTL_MS, C.CONTEXT_TTL_MS);
  const identity = [C.IDENTITY_USER, C.IDENTITY_OWNER, C.IDENTITY_ACCOUNT].indexOf(spec.identity) === -1
    ? C.IDENTITY_USER
    : spec.identity;
  const isAccount = identity === C.IDENTITY_ACCOUNT;
  const token = randomToken(C.CONTEXT_TOKEN_BYTES);
  const record = {
    kind: 'context',
    tokenHash: hashToken(token),
    accountId: String(spec.accountId || ''),
    identity: identity,
    tenantId: isAccount ? null : String(spec.tenantId || ''),
    memberId: isAccount ? null : (spec.memberId ? String(spec.memberId) : null),
    role: isAccount ? null : (spec.role ? String(spec.role) : (identity === C.IDENTITY_OWNER ? 'admin' : '')),
    authVersion: Number(spec.authVersion),
    securityVersion: version(spec.securityVersion),
    membershipVersion: spec.membershipVersion == null ? null : version(spec.membershipVersion),
    entitlementVersion: spec.entitlementVersion == null ? null : version(spec.entitlementVersion),
    grantId: spec.grantId || null,
    sourceSessionId: spec.sourceSessionId || null,
    createdAt: now,
    expiresAt: now + ttlMs,
    revokedAt: null,
  };
  return { token: token, record: record };
}

/**
 * 校验上下文记录（纯函数，调用方负责按 tokenHash 取回 record 及其关联行）：
 *   account（accounts 行）、membership（identity='user' 必给）、entitlement（identity='owner' 必给）。
 * 返回 {ok:true, identity, role, tenantId, memberId, authVersion, expiresAt}
 *   或 {ok:false, code:'CONTEXT_EXPIRED'}——所有失效原因统一同码，不泄露内部区别。
 */
function verifyContextRecord(input) {
  const spec = input || {};
  const record = spec.record;
  const now = Number(spec.now);
  const expired = function () { return { ok: false, code: C.CODE_CONTEXT_EXPIRED }; };
  if (!record || record.kind !== 'context') return expired();
  if (!Number.isFinite(now)) return expired();
  if (record.revokedAt) return expired();
  if (!(Number(record.expiresAt) > now)) return expired();

  const account = spec.account;
  if (!account || account.status !== C.ACCOUNT_STATUS_ACTIVE || account.deleted === true) return expired();
  // 改密 / 停用 / 切身份 / 角色变更都会把 authVersion 抬 1 → 旧 context 在这里失效。
  if (Number(account.authVersion) !== Number(record.authVersion)) return expired();
  if (version(account.securityVersion) !== version(record.securityVersion)) return expired();

  if (record.identity === C.IDENTITY_ACCOUNT) {
    // 基础账号上下文：只证明“账号有效且 authVersion 未变”，不带任何租户/角色信息。
    return {
      ok: true,
      identity: C.IDENTITY_ACCOUNT,
      role: null,
      tenantId: null,
      memberId: null,
      authVersion: Number(record.authVersion),
      expiresAt: Number(record.expiresAt),
    };
  }

  if (record.identity === C.IDENTITY_OWNER) {
    const entitlement = spec.entitlement;
    if (!entitlement || entitlement.state !== 'active' ||
        String(entitlement.accountId) !== String(record.accountId) ||
        String(entitlement.tenantId) !== String(record.tenantId) || entitlement.deleted === true ||
        (record.entitlementVersion != null && version(record.entitlementVersion) !== version(entitlement.version))) return expired();
    return {
      ok: true,
      identity: C.IDENTITY_OWNER,
      role: 'admin',
      tenantId: record.tenantId,
      memberId: null,
      authVersion: Number(record.authVersion),
      expiresAt: Number(record.expiresAt),
    };
  }

  if (record.identity === C.IDENTITY_USER) {
    const membership = spec.membership;
    const allowedRoles = ['user', 'staff', 'sales', 'finance'];
    if (!membership || membership.isActive === false || membership.deleted === true ||
        String(membership.accountId) !== String(record.accountId) ||
        String(membership.tenantId) !== String(record.tenantId) ||
        String(membership.memberId || membership._id) !== String(record.memberId) ||
        (record.membershipVersion != null && version(record.membershipVersion) !== version(membership.version)) ||
        allowedRoles.indexOf(membership.role) === -1 ||
        membership.role !== record.role) return expired();
    return {
      ok: true,
      identity: C.IDENTITY_USER,
      role: membership.role,
      tenantId: record.tenantId,
      memberId: record.memberId,
      authVersion: Number(record.authVersion),
      expiresAt: Number(record.expiresAt),
    };
  }

  return expired();
}

// Canonical S-08 rule source. Independent cloud bundles carry byte-identical copies.
const reservedFields = Object.freeze(['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform',
  'platform_admin', 'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion']);
function invalidFields(event, allowed, selectors) {
  const permit = ['action', 'schemaVersion', 'requestId', 'userInfo', 'tcbContext'].concat(allowed || []);
  return Object.keys(event || {}).filter((key) =>
    (reservedFields.includes(key) && !(selectors || []).includes(key)) || !permit.includes(key));
}
function version(value) { return Number.isSafeInteger(value) && value > 0 ? value : 1; }
function error(code) { const e = new Error(code); e.code = code; return e; }
async function readDoc(database, collection, id) {
  if (!id) return null;
  try { return (await database.collection(collection).doc(String(id)).get()).data || null; }
  catch (e) {
    if (e && (e.code === 'DATABASE_DOCUMENT_NOT_EXIST' || /document.*not exist|document.*not found/i.test(e.message || ''))) return null;
    throw e;
  }
}
// Keyset scan: no 1000-row truncation, and no unsupported transaction.where API.
async function scan(database, collection, where) {
  const rows = []; let last = '';
  while (true) {
    const parts = Object.assign({}, where || {});
    if (last) parts._id = database.command.gt(last);
    const page = (await database.collection(collection).where(parts).orderBy('_id', 'asc').limit(100).get()).data || [];
    if (!page.length) break;
    rows.push(...page);
    const next = String(page[page.length - 1]._id);
    if (next <= last) throw error('SCOPE_CHANGED');
    last = next;
    if (page.length < 100) break;
  }
  return rows;
}
function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
function requestKey(accountId, action, key) { return hashToken(stable([accountId, action, key])); }
function validRequestId(key) { return typeof key === 'string' && /^[\x20-\x7e]{16,128}$/.test(key); }
function isAgentIdentifier(value, tenantId) {
  const text = String(value || '').trim().toUpperCase();
  if (!text) return false;
  if (tenantId && text === String(tenantId || '').trim().toUpperCase()) return true;
  return /^[A-Z0-9]{6}$/.test(text) ||
    /^[A-Z0-9]{6}-[A-Z0-9]{6}$/.test(text) ||
    /^(?:T|S)_[A-Z0-9_-]+$/.test(text);
}
function tenantDisplayName(settings, tenantId) {
  const s = settings || {};
  const candidates = [s.tenantDisplayName, s.tenantName, s.name];
  for (const value of candidates) {
    const name = typeof value === 'string' ? value.trim() : '';
    if (name && !isAgentIdentifier(name, tenantId)) return name;
  }
  return tenantId === 'leicheng' ? '莆田' : null;
}

module.exports = {
  reservedFields, invalidFields, version, error, readDoc, scan, stable, requestKey, validRequestId, tenantDisplayName,
  constants: C,
  randomToken: randomToken,
  hashToken: hashToken,
  isValidTokenFormat: isValidTokenFormat,
  buildContextRecord: buildContextRecord,
  verifyContextRecord: verifyContextRecord,
};
