'use strict';

const crypto = require('crypto');
const rules = require('./context-v2');

const KEY_PATTERN = /^[a-f0-9]{64}$/i;
let testKey = null;
let testKeyOverride = false;
let fileKey = null;
try {
  fileKey = require('./request-proof-key').key;
} catch (_) {}

function configuredKey() {
  const raw = String(testKeyOverride
    ? testKey
    : process.env.AE_REQUEST_HMAC_KEY || fileKey || '').trim();
  return KEY_PATTERN.test(raw) ? raw.toLowerCase() : null;
}

function configured() {
  return !!configuredKey();
}

function requireConfigured() {
  const key = configuredKey();
  if (!key) throw rules.error('SERVICE_UNAVAILABLE');
  return key;
}

function digest(kind, value) {
  return crypto.createHmac('sha256', requireConfigured())
    .update(String(kind) + '\0' + rules.stable(value))
    .digest('hex');
}

function sourceHash(wx) {
  const source = wx || {};
  return digest('source', {
    openid: String(source.transportOpenId || source.OPENID || ''),
    appId: String(source.appId || source.APPID || ''),
    environmentId: String(source.environmentId || source.ENV || ''),
  });
}

function request(action, source, clientRequestId, payload) {
  requireConfigured();
  const id = 'rq_' + digest('request-id', [action, source, clientRequestId]).slice(0, 40);
  const hash = digest('request-body', { action, source, payload: payload || {} });
  return { id, hash };
}

function secretHash(kind, secret) {
  return digest('secret:' + kind, secret);
}

function matchesSecret(kind, secret, expected) {
  if (typeof secret !== 'string' || typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected)) return false;
  const actual = Buffer.from(secretHash(kind, secret), 'hex');
  const target = Buffer.from(expected, 'hex');
  return actual.length === target.length && crypto.timingSafeEqual(actual, target);
}

function randomSecret() {
  return rules.randomToken(32);
}

function setTestKey(value) {
  testKeyOverride = true;
  testKey = value == null || value === '' ? null : String(value);
}

module.exports = {
  configured,
  requireConfigured,
  digest,
  sourceHash,
  request,
  secretHash,
  matchesSecret,
  randomSecret,
  setTestKey,
};
