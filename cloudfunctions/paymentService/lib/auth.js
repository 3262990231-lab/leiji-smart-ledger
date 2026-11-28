'use strict';

const crypto = require('crypto');

function hash(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function tokenFormat(token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token);
}

function trusted(cloud) {
  const source = cloud.getWXContext() || {};
  return { openid: String(source.OPENID || ''), appid: String(source.APPID || ''), env: String(source.ENV || ''), ip: String(source.CLIENTIP || '') };
}

async function loadSession(db, token, cloud) {
  if (!tokenFormat(token)) return { error: 'UNAUTHORIZED' };
  const wx = trusted(cloud);
  if (!wx.openid || !wx.appid || !wx.env) return { error: 'UNAUTHORIZED' };
  const found = await db.collection('account_sessions').where({ kind: 'session', tokenHash: hash(token) }).limit(1).get();
  const record = found && found.data && found.data[0];
  if (!record || record.revokedAt || !Number.isSafeInteger(record.expiresAt) || record.expiresAt <= Date.now()) return { error: 'UNAUTHORIZED' };
  if (record.transportOpenId !== wx.openid || record.appId !== wx.appid || record.environmentId !== wx.env) return { error: 'UNAUTHORIZED' };
  const account = await db.collection('accounts').doc(record.accountId).get().catch(function () { return null; });
  const a = account && account.data;
  if (!a || a.deleted || a.status !== 'active' || Number(record.authVersion) !== Number(a.authVersion) ||
      Number(record.securityVersion) !== Number(a.securityVersion || 1)) return { error: 'UNAUTHORIZED' };
  if (!a.onboarding || a.onboarding.selectedIdentity !== 'owner') return { error: 'FORBIDDEN' };
  return { record: record, account: a, wx: wx };
}

module.exports = { hash: hash, tokenFormat: tokenFormat, trusted: trusted, loadSession: loadSession };
