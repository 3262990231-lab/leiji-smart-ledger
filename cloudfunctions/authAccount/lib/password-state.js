'use strict';

const crypto = require('crypto');
const rules = require('./context-v2');
const credentials = require('./credentials');

const USERNAME_PATTERN = /^[0-9A-Za-z_\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]{2,24}$/;

function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function normalizeUsername(value) {
  if (typeof value !== 'string') throw rules.error('USERNAME_INVALID');
  const trimmed = value.trim();
  if (!USERNAME_PATTERN.test(trimmed)) throw rules.error('USERNAME_INVALID');
  return trimmed.toLowerCase();
}

function passwordRecordId(accountId) {
  return 'cred_password_' + sha256(accountId).slice(0, 32);
}

function usernameRecordId(normalizedUsername) {
  return 'cred_username_' + sha256(normalizedUsername).slice(0, 32);
}

function phoneRecordId(phoneE164) {
  return 'cred_phone_' + sha256(phoneE164).slice(0, 32);
}

function wechatRecordId(openid) {
  return 'cred_wechat_' + sha256(openid).slice(0, 32);
}

function normalizeLoginId(value) {
  if (typeof value !== 'string') return null;
  const raw = value.trim();
  if (/^\+86\d{11}$/.test(raw)) return { kind: 'phone', phoneE164: raw, credentialId: phoneRecordId(raw) };
  if (/^1\d{10}$/.test(raw)) {
    const phoneE164 = '+86' + raw;
    return { kind: 'phone', phoneE164, credentialId: phoneRecordId(phoneE164) };
  }
  try {
    const normalizedUsername = normalizeUsername(raw);
    return { kind: 'username', normalizedUsername, credentialId: usernameRecordId(normalizedUsername) };
  } catch (_) {
    return null;
  }
}

function validPasswordVerifier(record) {
  const c = credentials.constants;
  if (!record || record.algo !== c.ALGO || !Number.isSafeInteger(record.iterations) || record.iterations < c.ITERATIONS_FLOOR ||
      record.keylen !== c.KEYLEN || typeof record.salt !== 'string' || typeof record.hash !== 'string') return false;
  const salt = Buffer.from(record.salt, 'base64');
  const hash = Buffer.from(record.hash, 'base64');
  return salt.length === c.SALT_BYTES && hash.length === c.KEYLEN &&
    salt.toString('base64') === record.salt && hash.toString('base64') === record.hash;
}

function validateNewPassword(password) {
  const policy = credentials.validatePassword(password);
  if (!policy.ok) throw rules.error('INVALID_PARAM');
  return password;
}

function hashNewPassword(password, now) {
  validateNewPassword(password);
  return credentials.hashPassword(password, { now });
}

function verifyVerifier(password, record) {
  return validPasswordVerifier(record) && credentials.verifyPassword(password, record);
}

async function readCanonical(database, accountId) {
  const record = await rules.readDoc(database, 'account_credentials', passwordRecordId(accountId));
  if (!record || record.accountId !== accountId || record.kind !== 'password' || record.deleted === true ||
      record.status && record.status !== 'active') return null;
  return record;
}

async function readUsername(database, normalizedUsername) {
  const record = await rules.readDoc(database, 'account_credentials', usernameRecordId(normalizedUsername));
  if (!record || record.kind !== 'username' || record.deleted === true || record.status && record.status !== 'active') return null;
  return record;
}

async function usernameForAccount(database, accountId) {
  const rows = await rules.scan(database, 'account_credentials', { accountId, kind: 'username' });
  const active = rows.filter(row => !row.deleted && (!row.status || row.status === 'active'));
  if (active.length > 1) throw rules.error('RETRYABLE');
  return active[0] || null;
}

async function phoneCredentialsForAccount(database, accountId) {
  const rows = await rules.scan(database, 'account_credentials', { accountId, kind: 'phone' });
  return rows.filter(row => !row.deleted && (!row.status || row.status === 'active') &&
    typeof row.phoneE164 === 'string' && /^\+86\d{11}$/.test(row.phoneE164));
}

function createCanonicalInTx(tx, accountId, password, now) {
  const id = passwordRecordId(accountId);
  return rules.readDoc(tx, 'account_credentials', id).then(function (old) {
    if (old && !old.deleted && (!old.status || old.status === 'active')) throw rules.error('PASSWORD_ALREADY_SET');
    const passwordHash = hashNewPassword(password, now);
    return tx.collection('account_credentials').doc(id).set({
      data: {
        credentialId: id,
        accountId,
        kind: 'password',
        password: passwordHash,
        version: 1,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
    });
  });
}

function replaceCanonicalInTx(tx, accountId, password, now) {
  const id = passwordRecordId(accountId);
  const passwordHash = hashNewPassword(password, now);
  return tx.collection('account_credentials').doc(id).set({
    data: {
      credentialId: id,
      accountId,
      kind: 'password',
      password: passwordHash,
      version: 1,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
  });
}

function createUsernameInTx(tx, accountId, normalizedUsername, now) {
  const id = usernameRecordId(normalizedUsername);
  return rules.readDoc(tx, 'account_credentials', id).then(function (old) {
    if (old && !old.deleted && (!old.status || old.status === 'active')) {
      if (old.accountId === accountId) return old;
      throw rules.error('USERNAME_TAKEN');
    }
    return tx.collection('account_credentials').doc(id).set({
      data: {
        credentialId: id,
        accountId,
        kind: 'username',
        usernameNormalized: normalizedUsername,
        status: 'active',
        deleted: false,
        deletedAt: null,
        revokedAt: null,
        revokeReason: null,
        createdAt: now,
        updatedAt: now,
      },
    });
  });
}

module.exports = {
  USERNAME_PATTERN,
  normalizeUsername,
  normalizeLoginId,
  passwordRecordId,
  usernameRecordId,
  phoneRecordId,
  wechatRecordId,
  validPasswordVerifier,
  validateNewPassword,
  hashNewPassword,
  verifyVerifier,
  readCanonical,
  readUsername,
  usernameForAccount,
  phoneCredentialsForAccount,
  createCanonicalInTx,
  replaceCanonicalInTx,
  createUsernameInTx,
};
