'use strict';

// R4-B01 added entry; R4-B02 adds authenticated bindPhone (never interchangeable).
const ENTRY_PURPOSE = 'entry';
const BIND_PHONE_PURPOSE = 'bindPhone';

/**
 * phone-code —— R3 短信验证码登录的纯函数（无 SDK/数据库依赖）。
 *
 * 冻结契约：docs/ui-redesign/v2.1/r3/auth-contract.md（10147 B / 9a52e2be…）
 *   · 6 位码、5 分钟服务端有效期、错码最多 5 次；
 *   · 同手机号 60s 间隔；Asia/Shanghai 自然日 ≤10、跨用途共享（R3-CS-N3）；
 *   · login 挑战绑定可信微信来源范围摘要（OPENID/APPID/环境，来自 getWXContext）。
 */

const crypto = require('crypto');

const CODE_LENGTH = 6;
const CODE_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const SEND_INTERVAL_MS = 60 * 1000;
const SEND_DAILY_MAX = 10;
const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

/** 可信运行时来源范围（由 deviceGrant.trusted 产出）：openid 必填，appid/env 必须非空。 */
function sourceScopeOf(trusted) {
  const s = trusted || {};
  const openid = typeof s.transportOpenId === 'string' ? s.transportOpenId.trim() : '';
  const appId = typeof s.appId === 'string' ? s.appId.trim() : '';
  const environmentId = typeof s.environmentId === 'string' ? s.environmentId.trim() : '';
  if (!openid || !appId || !environmentId) {
    const err = new Error('SOURCE_SCOPE_REQUIRED');
    err.code = 'UNAUTHORIZED';
    throw err;
  }
  return { openid: openid, appId: appId, environmentId: environmentId };
}

/** login 挑战来源摘要（不含明文）；验证时以同一函数重算比较。 */
function sourceHashOf(scope) {
  return sha256Hex('login-source:v1|' + [scope.openid, scope.appId, scope.environmentId].join('|'));
}

/** Asia/Shanghai 自然日键：YYYY-MM-DD。 */
function shanghaiDayKey(ms) {
  const shifted = new Date(Number(ms) + SHANGHAI_OFFSET_MS);
  if (!Number.isFinite(shifted.getTime())) return '';
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

/** 距下一个上海自然日 00:00 的毫秒数（用于每日额度的 retryAfterSeconds）。 */
function msUntilNextShanghaiDay(ms) {
  const now = Number(ms);
  const shifted = now + SHANGHAI_OFFSET_MS;
  const nextShifted = (Math.floor(shifted / 86400000) + 1) * 86400000;
  return Math.max(1, nextShifted - SHANGHAI_OFFSET_MS - now);
}

function isSixDigitCode(code) {
  return /^\d{6}$/.test(String(code));
}

module.exports = {
  ENTRY_PURPOSE,
  BIND_PHONE_PURPOSE,
  CODE_LENGTH: CODE_LENGTH,
  CODE_TTL_MS: CODE_TTL_MS,
  MAX_ATTEMPTS: MAX_ATTEMPTS,
  SEND_INTERVAL_MS: SEND_INTERVAL_MS,
  SEND_DAILY_MAX: SEND_DAILY_MAX,
  sha256Hex: sha256Hex,
  sourceScopeOf: sourceScopeOf,
  sourceHashOf: sourceHashOf,
  shanghaiDayKey: shanghaiDayKey,
  msUntilNextShanghaiDay: msUntilNextShanghaiDay,
  isSixDigitCode: isSixDigitCode,
};
