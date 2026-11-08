/**
 * assignment —— B03 客户分配/转交（job token ＋ 写入字段构造）。
 *
 * jobId = 'asgn_' + base64url(payload) + '.' + base64url(hmac-sha256 截 16B)
 *   payload = {v:1, tenantId, salesMemberId, selectedCount, failed:[{customerId,code}],
 *              createdAt, expiresAt}
 *   密钥域分离 'b03.assignment|'；assignmentStatus 复核 jobId 签名＋本租户，
 *   并以 users(assignmentJobId===jobId ∧ assignedSalesId===salesMemberId) 现算 succeeded（防伪计数）。
 *   TTL 默认 7 天（工程值；随部署授权冻结）。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const JOB_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DOMAIN = 'b03.assignment|';
const CHUNK_SIZE = 200; // 工程分块 200（API-03 正文）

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

function encodeJob(payload, secret) {
  const text = JSON.stringify(payload);
  return 'asgn_' + b64url(text) + '.' + sign(text, secret);
}

function decodeJob(jobId, secret) {
  if (typeof jobId !== 'string' || jobId.indexOf('asgn_') !== 0) return null;
  const body = jobId.slice(5);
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

/** 单客户分配写入字段（version 用客户视图里的版本 +1；审计只记内部 memberId，不记 openid）。 */
function assignmentFields(view, salesMemberId, jobId, byMemberId, now) {
  return {
    assignedSalesId: String(salesMemberId),
    assignmentVersion: (Number(view && view.version) || 1) + 1,
    assignmentJobId: String(jobId),
    assignedAt: now,
    assignedByMemberId: String(byMemberId || ''),
  };
}

function chunk(list, size) {
  const n = Number(size) || CHUNK_SIZE;
  const out = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

module.exports = {
  JOB_TTL_MS: JOB_TTL_MS,
  CHUNK_SIZE: CHUNK_SIZE,
  encodeJob: encodeJob,
  decodeJob: decodeJob,
  assignmentFields: assignmentFields,
  chunk: chunk,
};
