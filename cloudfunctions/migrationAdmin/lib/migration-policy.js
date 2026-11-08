'use strict';

const ALLOWED_ROLES = ['user', 'staff', 'sales', 'finance', 'admin'];
const BIND_FIELDS = [
  'schemaVersion',
  'action',
  'contextToken',
  'legacyUserId',
  'newAccountId',
  'expectedUserVersion',
  'expectedAccountVersion',
  'clientRequestId',
  'userInfo',
  'tcbContext',
];

function validId(value, max) {
  return typeof value === 'string' && value.length > 0 && value.length <= max &&
    /^[A-Za-z0-9:_-]+$/.test(value);
}

function validClientRequestId(value) {
  return typeof value === 'string' && /^[\x20-\x7e]{16,128}$/.test(value);
}

function normalizeBind(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return { ok: false, code: 'INVALID_PARAM' };
  const extra = Object.keys(event).filter(function (key) { return BIND_FIELDS.indexOf(key) === -1; });
  if (extra.length || event.schemaVersion !== 2 || event.action !== 'bindLegacy') {
    return { ok: false, code: 'INVALID_PARAM' };
  }
  if (!validId(event.legacyUserId, 160) || !validId(event.newAccountId, 160) ||
      !Number.isSafeInteger(event.expectedUserVersion) || event.expectedUserVersion < 1 ||
      !Number.isSafeInteger(event.expectedAccountVersion) || event.expectedAccountVersion < 1 ||
      !validClientRequestId(event.clientRequestId) ||
      typeof event.contextToken !== 'string' || event.contextToken.length !== 43) {
    return { ok: false, code: 'INVALID_PARAM' };
  }
  return {
    ok: true,
    value: {
      contextToken: event.contextToken,
      legacyUserId: event.legacyUserId,
      newAccountId: event.newAccountId,
      expectedUserVersion: event.expectedUserVersion,
      expectedAccountVersion: event.expectedAccountVersion,
      clientRequestId: event.clientRequestId,
    },
  };
}

function rolePlan(legacyUser, fallbackTenant) {
  const row = legacyUser || {};
  const tenantId = String(row.tenant_id || fallbackTenant || '').trim();
  const role = String(row.role || '').trim();
  if (!tenantId || ALLOWED_ROLES.indexOf(role) === -1) return { ok: false, code: 'INVALID_LEGACY_ROLE' };
  if (role === 'admin') {
    return { ok: true, tenantId: tenantId, identity: 'owner', role: 'admin', memberId: null };
  }
  return { ok: true, tenantId: tenantId, identity: 'user', role: role, memberId: String(row._id || '') };
}

function maskPhone(value) {
  const phone = String(value || '').replace(/\s+/g, '');
  if (!/^\d{7,15}$/.test(phone)) return '';
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}

function legacyCandidate(row) {
  const source = row || {};
  return {
    legacyUserId: String(source._id || ''),
    displayName: String(source.nick_name || source.name || '未命名客户'),
    role: String(source.role || ''),
    tenantId: String(source.tenant_id || ''),
    phoneMasked: maskPhone(source.phone),
    accountId: source.accountId ? String(source.accountId) : null,
    mapped: !!source.accountId,
    version: Number.isSafeInteger(source.version) && source.version > 0 ? source.version : 1,
    deleted: source.deleted === true,
  };
}

function accountCandidate(row) {
  const source = row || {};
  const profile = source.personalProfile && typeof source.personalProfile === 'object' ? source.personalProfile : {};
  return {
    accountId: String(source._id || ''),
    displayName: String(profile.displayName || source.displayName || '未命名账号'),
    phoneMasked: maskPhone(profile.contactPhone),
    status: String(source.status || ''),
    version: Number.isSafeInteger(source.permissionRevision) && source.permissionRevision > 0
      ? source.permissionRevision
      : 1,
  };
}

module.exports = {
  ALLOWED_ROLES: ALLOWED_ROLES,
  normalizeBind: normalizeBind,
  rolePlan: rolePlan,
  maskPhone: maskPhone,
  legacyCandidate: legacyCandidate,
  accountCandidate: accountCandidate,
  validClientRequestId: validClientRequestId,
};
