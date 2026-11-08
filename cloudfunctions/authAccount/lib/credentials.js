/**
 * credentials —— 口令哈希（JADE-V2 B02，X00-F3 冻结参数；B01 只交设计，B02 落地）。
 *
 * 参数：PBKDF2-HMAC-SHA256，iterations=600000（B01 实测 600k 冷/热 ≤250ms，按 D2 取 OWASP 现值；
 *   100000 为下限，永不低于）、随机盐 16B、派生键 32B；`{algo,iterations,salt,keylen}` 随哈希存储，
 *   可分辨旧记录、可升级参数。禁止自制算法/明文/可逆；口令永不进日志。
 * 边界：本模块纯函数（除随机源），不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const C = {
  ALGO: 'pbkdf2-sha256',
  ITERATIONS: 600000,
  ITERATIONS_FLOOR: 100000,
  SALT_BYTES: 16,
  KEYLEN: 32,
  PASSWORD_MIN: 6,
  PASSWORD_MAX: 64,
  DIGEST: 'sha256',
};

/** 口令策略：6—64 个 Unicode 码点，允许任意字符（含粘贴/密码管理器）。 */
function validatePassword(password) {
  if (typeof password !== 'string') return { ok: false, reason: 'TYPE' };
  const points = Array.from(password).length;
  if (points < C.PASSWORD_MIN) return { ok: false, reason: 'TOO_SHORT' };
  if (points > C.PASSWORD_MAX) return { ok: false, reason: 'TOO_LONG' };
  return { ok: true, codePoints: points };
}

/** 生成哈希记录（不改库；调用方把返回值合并进 account_credentials）。 */
function hashPassword(password, options) {
  const opts = options || {};
  const iterations = Math.max(C.ITERATIONS_FLOOR, Number(opts.iterations) || C.ITERATIONS);
  const salt = opts.salt ? Buffer.from(String(opts.salt), 'base64') : crypto.randomBytes(C.SALT_BYTES);
  const hash = crypto.pbkdf2Sync(String(password), salt, iterations, C.KEYLEN, C.DIGEST);
  return {
    algo: C.ALGO,
    iterations: iterations,
    salt: salt.toString('base64'),
    keylen: C.KEYLEN,
    hash: hash.toString('base64'),
    createdAt: Number(opts.now) || Date.now(),
  };
}

/** 校验口令：按记录里的参数重算并做恒时比较；记录缺参数 → false（不猜）。 */
function verifyPassword(password, record) {
  if (!record || record.algo !== C.ALGO || typeof record.hash !== 'string' || typeof record.salt !== 'string') {
    return false;
  }
  const iterations = Number(record.iterations);
  if (!Number.isInteger(iterations) || iterations < C.ITERATIONS_FLOOR) return false;
  const expected = Buffer.from(record.hash, 'base64');
  const actual = crypto.pbkdf2Sync(
    String(password),
    Buffer.from(record.salt, 'base64'),
    iterations,
    Number(record.keylen) || C.KEYLEN,
    C.DIGEST
  );
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

module.exports = {
  constants: C,
  validatePassword: validatePassword,
  hashPassword: hashPassword,
  verifyPassword: verifyPassword,
};
