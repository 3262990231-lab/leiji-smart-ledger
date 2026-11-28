'use strict';

const COLLECTION = 'users';
const VERSION = 1;
const ROLES = ['admin', 'user', 'staff', 'sales', 'finance'];

function bridgeId(accountId) {
  const value = String(accountId || '');
  if (!value) throw new Error('INVALID_ACCOUNT_ID');
  return /^[A-Za-z0-9_-]{8,68}$/.test(value)
    ? 'bridge_' + value
    : 'bridge_' + require('crypto').createHash('sha256').update(value).digest('hex').slice(0, 40);
}

function live(rows) {
  return (rows || []).filter(function (row) { return row && row.deleted !== true; });
}

/**
 * The bridge is a projection of the currently selected V2 identity, never an
 * authorization source. Fail closed if another live legacy row already claims
 * this account or OpenID, because silently merging identities is unsafe.
 */
async function assertNoConflict(db, rules, accountId, openid) {
  const id = bridgeId(accountId);
  const byAccount = live(await rules.scan(db, COLLECTION, { accountId: String(accountId) }));
  if (byAccount.some(function (row) { return row._id !== id; })) {
    throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
  }
  if (typeof openid === 'string' && openid) {
    const byOpenid = live(await rules.scan(db, COLLECTION, { _openid: openid }));
    if (byOpenid.some(function (row) {
      return row._id !== id || String(row.accountId || '') !== String(accountId);
    })) {
      throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
    }
  }
  return id;
}

function normalText(value, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  return Array.from(text).slice(0, max).join('');
}

function targetFor(account, input) {
  const identity = input.selectedIdentity === 'owner' ? 'owner' : 'user';
  const active = input.routeState === 'ready';
  const personal = account && account.personalProfile || {};
  const onboarding = account && account.onboarding || {};
  const member = input.member || null;
  const entitlement = input.entitlement || null;
  if (identity === 'owner') {
    const draft = onboarding.owner && onboarding.owner.agentDraft || {};
    return {
      accountId: account._id,
      openid: input.openid,
      activeIdentity: 'owner',
      tenantId: active && entitlement ? entitlement.tenantId : null,
      role: 'admin',
      active: active,
      nickName: personal.displayName || draft.tenantDisplayName || '',
      phone: personal.contactPhone || '',
      shopAddress: draft.tenantDisplayName || '',
      profileStatus: input.profileStatus,
      profileVersion: input.profileVersion,
      now: input.now,
    };
  }
  const draft = onboarding.user && onboarding.user.serviceDraft || {};
  return {
    accountId: account._id,
    openid: input.openid,
    activeIdentity: 'user',
    tenantId: active && member ? member.tenantId : null,
    role: active && member ? member.role : 'user',
    active: active,
    nickName: draft.shopName || personal.displayName || '',
    phone: draft.contactPhone || personal.contactPhone || '',
    shopAddress: draft.shopAddress || '',
    profileStatus: input.profileStatus,
    profileVersion: input.profileVersion,
    now: input.now,
  };
}

function core(input, current) {
  const active = input.active !== false;
  const identity = input.activeIdentity === 'owner' ? 'owner' : 'user';
  const sameIdentity = !!current && current.activeIdentity === identity;
  const tenantId = active && typeof input.tenantId === 'string' && input.tenantId.trim()
    ? input.tenantId.trim() : null;
  const role = ROLES.includes(input.role) ? input.role : 'user';
  if (active && !tenantId) throw new Error('ACTIVE_BRIDGE_REQUIRES_TENANT');
  const result = {
    legacyBridge: true,
    bridgeVersion: VERSION,
    accountId: String(input.accountId),
    activeIdentity: identity,
    tenant_id: tenantId,
    role: active ? role : 'user',
    active: active,
    is_active: active,
    deleted: false,
    nick_name: normalText(input.nickName, 50) || sameIdentity && normalText(current.nick_name, 50) || '',
    phone: normalText(input.phone, 32) || sameIdentity && normalText(current.phone, 32) || '',
    shop_address: normalText(input.shopAddress, 80) || sameIdentity && normalText(current.shop_address, 80) || '',
    profile_status: input.profileStatus === 'pending' ? 'pending' : active ? 'active' : 'pending',
    profile_version: Number.isSafeInteger(input.profileVersion) && input.profileVersion > 0
      ? input.profileVersion
      : current && Number.isSafeInteger(current.profile_version) && current.profile_version > 0
        ? current.profile_version : 1,
    source: 'jade_v2_identity_bridge',
  };
  const openid = typeof input.openid === 'string' && input.openid
    ? input.openid : current && typeof current._openid === 'string' ? current._openid : '';
  if (openid) result._openid = openid;
  ['assignedSalesId', 'assignedAt', 'assignedVia', 'tenant_bound_code', 'tenant_change_logs'].forEach(function (key) {
    if (input[key] !== undefined) result[key] = input[key];
    else if (current && current[key] !== undefined) result[key] = current[key];
  });
  return result;
}

function same(current, next) {
  if (!current || current.deleted === true || current.legacyBridge !== true) return false;
  return Object.keys(next).every(function (key) {
    if (key === '_openid') return (current[key] || '') === (next[key] || '');
    return JSON.stringify(current[key]) === JSON.stringify(next[key]);
  });
}

async function sync(tx, rules, input) {
  const id = bridgeId(input.accountId);
  const current = await rules.readDoc(tx, COLLECTION, id);
  if (current && current.deleted !== true && current.legacyBridge !== true) {
    throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
  }
  const next = core(input, current);
  if (same(current, next)) return { bridgeId: id, changed: false, row: current };
  const now = Number.isSafeInteger(input.now) && input.now > 0 ? input.now : Date.now();
  next.version = current && Number.isSafeInteger(current.version) ? current.version + 1 : 1;
  next.created_at = current && current.created_at != null ? current.created_at : now;
  next.updated_at = now;
  await tx.collection(COLLECTION).doc(id).set({ data: next });
  return { bridgeId: id, changed: true, row: next };
}

module.exports = {
  COLLECTION,
  bridgeId,
  assertNoConflict,
  targetFor,
  sync,
};
