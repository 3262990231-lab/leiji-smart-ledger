/**
 * selection —— B03 跨页选择快照（签名 token，无新增集合）。
 *
 * 设计（D9「不建集合/索引、零云写」下的工程解，报告里披露）：
 *   selectionId = 'sel_' + base64url(payload) + '.' + base64url(hmac-sha256 截 16B)
 *   payload = {v:1, tenantId, query, sort, filter, period, include[], exclude[],
 *              digest, count, issuedAt, expiresAt}
 *   digest  = sha256(最终客户 ID 按序 join('\n'))；执行（assignSales）时重解析后比对，
 *             不一致 → SELECTION_STALE（快照语义，二次校验对象范围与有效性）。
 *   密钥域分离：HMAC 消息前缀 'b03.selection|'（与 referral/assignment 域隔离）。
 *   TTL 默认 24h（工程值；随部署授权冻结）。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const SELECTION_TTL_MS = 24 * 60 * 60 * 1000;
const DOMAIN = 'b03.selection|';

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64url(text) {
  const padded = String(text).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64');
}

function sign(payloadText, secret) {
  return b64url(crypto.createHmac('sha256', Buffer.from(String(secret), 'utf8'))
    .update(DOMAIN + payloadText, 'utf8').digest().slice(0, 16));
}

function digestIds(ids) {
  return crypto.createHash('sha256').update(ids.join('\n'), 'utf8').digest('hex');
}

/** 生成 token；secret 缺失时调用方返回 SECRET_UNAVAILABLE（本函数不落库/不写日志）。 */
function encode(payload, secret) {
  const text = JSON.stringify(payload);
  return 'sel_' + b64url(text) + '.' + sign(text, secret);
}

/** 校验并解出 payload；签名不符/形状不对 → null。 */
function decode(token, secret) {
  if (typeof token !== 'string' || token.indexOf('sel_') !== 0) return null;
  const body = token.slice(4);
  const dot = body.lastIndexOf('.');
  if (dot <= 0) return null;
  const text = unb64url(body.slice(0, dot)).toString('utf8');
  const expected = sign(text, secret);
  const actual = body.slice(dot + 1);
  if (expected.length !== actual.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) return null;
  let payload;
  try {
    payload = JSON.parse(text);
  } catch (err) {
    return null;
  }
  if (!payload || payload.v !== 1) return null;
  return payload;
}

/** include/exclude 应用：base ∪ include − exclude（保持 base 顺序，include 追加在后）。 */
function applyIncludeExclude(baseIds, include, exclude) {
  const inc = Array.isArray(include) ? include.map(String) : [];
  const exc = [];
  (Array.isArray(exclude) ? exclude : []).forEach(function (id) {
    if (exc.indexOf(String(id)) === -1) exc.push(String(id));
  });
  const out = [];
  function push(id) {
    if (exc.indexOf(id) !== -1) return;
    if (out.indexOf(id) === -1) out.push(id);
  }
  baseIds.forEach(push);
  inc.forEach(push);
  return out;
}

module.exports = {
  SELECTION_TTL_MS: SELECTION_TTL_MS,
  digestIds: digestIds,
  encode: encode,
  decode: decode,
  applyIncludeExclude: applyIncludeExclude,
};
