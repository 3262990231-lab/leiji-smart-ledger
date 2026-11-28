'use strict';
const rules = require('./context-v2');
const EMPLOYEE_ROLES = Object.freeze(['staff', 'sales', 'finance']);
const PLAN_LIMITS = Object.freeze({ free: 10, premium: 100, supreme: 1000 });

function currentRolesAllowed(input) {
  if (input.action === 'role') {
    return input.allowUserPromotion === true ? EMPLOYEE_ROLES.concat('user') : EMPLOYEE_ROLES;
  }
  return input.employeeOnly ? EMPLOYEE_ROLES : EMPLOYEE_ROLES.concat('user');
}

function targetRolesAllowed(input) {
  return input.allowUserDowngrade === true ? EMPLOYEE_ROLES.concat('user') : EMPLOYEE_ROLES;
}

function effectivePlan(row, now) {
  if (!row || !PLAN_LIMITS[row.planCode]) return null;
  const expired = row.planCode !== 'free' && Number(row.periodEndAt) > 0 && Number(row.periodEndAt) <= now;
  const planCode = expired ? 'free' : row.planCode;
  return {
    planCode: planCode,
    memberLimit: PLAN_LIMITS[planCode],
    activeMemberCount: Number.isSafeInteger(row.activeMemberCount) && row.activeMemberCount >= 0 ? row.activeMemberCount : 0,
    usageVersion: rules.version(row.usageVersion),
  };
}

// Both legacy and V2 adapters call this exact transaction. Candidate queries are
// outside; transaction operations are doc-only as required by the real SDK.
async function write(db, input) {
  const s = input;
  const changingRole = s.action === 'role';
  if (changingRole && !targetRolesAllowed(s).includes(s.newRole)) throw rules.error('INVALID_PARAM');
  if (!changingRole && typeof s.isActive !== 'boolean') throw rules.error('INVALID_PARAM');
  let member = s.targetMemberId ? await rules.readDoc(db, 'tenant_memberships', s.targetMemberId) : null;
  if (s.targetMemberId && !member) {
    const matches = await rules.scan(db, 'tenant_memberships', { memberId: s.targetMemberId });
    if (matches.length === 1) member = matches[0];
    else throw rules.error('NOT_FOUND');
  }
  const legacy = s.targetUserId ? await rules.readDoc(db, 'users', s.targetUserId) : null;
  if ((member && member.tenantId !== s.tenantId) || (legacy && legacy.tenant_id !== s.tenantId)) throw rules.error('NOT_FOUND');
  const accountId = member ? member.accountId : legacy && legacy.accountId;
  if (!accountId) throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
  const bridges = await rules.scan(db, 'users', { accountId });
  const memberships = await rules.scan(db, 'tenant_memberships', { accountId, tenantId: s.tenantId });
  if (bridges.length !== 1 || bridges[0].tenant_id !== s.tenantId || memberships.length !== 1 ||
      (member && memberships[0]._id !== member._id) || (legacy && bridges[0]._id !== legacy._id)) throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
  const target = memberships[0], user = bridges[0];
  if (!currentRolesAllowed(s).includes(target.role) || target.deleted || user.deleted || target.role !== user.role ||
      (target.isActive !== false) !== (user.is_active !== false)) throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
  const sessions = await rules.scan(db, 'account_sessions', { accountId });
  const grants = await rules.scan(db, 'account_device_grants', { accountId });
  const idemId = s.clientRequestId && rules.requestKey(s.actorAccountId || s.actorUserId, 'employee-' + s.action, s.clientRequestId);
  const payloadHash = rules.hashToken(rules.stable({ target: target._id, action: s.action, newRole: s.newRole || null, isActive: s.isActive == null ? null : s.isActive, expectedVersion: s.expectedVersion == null ? null : s.expectedVersion }));
  return db.runTransaction(async (tx) => {
    // Reauthenticate trusted operator, not a client-supplied role string.
    let actorName = '', actorRole = '', actorMemberId = null;
    if (s.actorUserId) {
      const actor = await rules.readDoc(tx, 'users', s.actorUserId);
      if (!actor || actor.deleted || actor.is_active === false || actor.tenant_id !== s.tenantId) throw rules.error('FORBIDDEN');
      if (actor.accountId) {
        const operatorAccount = await rules.readDoc(tx, 'accounts', actor.accountId);
        if (!operatorAccount || operatorAccount.status !== 'active' || operatorAccount.deleted) throw rules.error('FORBIDDEN');
      }
      actorName = actor.nick_name || ''; actorRole = actor.role;
      if (actor._id === user._id && (changingRole || s.isActive === false)) throw rules.error(changingRole ? 'FORBIDDEN' : 'INVALID_PARAM');
    } else {
      const context = await rules.readDoc(tx, 'account_sessions', s.contextId);
      const actor = context && await rules.readDoc(tx, 'accounts', context.accountId);
      const am = context && context.memberId ? await rules.readDoc(tx, 'tenant_memberships', s.actorMemberDocId || context.memberId) : null;
      const oe = context && context.identity === 'owner' ? await rules.readDoc(tx, 'owner_entitlements', s.entitlementId) : null;
      const verdict = rules.verifyContextRecord({ record: context, account: actor, membership: am, entitlement: oe, now: Date.now() });
      if (!verdict.ok || verdict.tenantId !== s.tenantId) throw rules.error('CONTEXT_EXPIRED');
      actorRole = verdict.role; actorMemberId = verdict.memberId;
      actorName = actor.personalProfile && actor.personalProfile.displayName || '';
      if (target._id === actorMemberId && (changingRole || s.isActive === false)) throw rules.error('FORBIDDEN');
    }
    if (changingRole ? actorRole !== 'admin' : !['admin', 'finance'].includes(actorRole)) throw rules.error('FORBIDDEN');
    if (!changingRole && target.role === 'user' && actorRole !== 'admin') throw rules.error('FORBIDDEN');
    if (idemId) {
      const old = await rules.readDoc(tx, 'request_keys', idemId);
      if (old) { if (old.requestHash !== payloadHash) throw rules.error('IDEMPOTENCY_CONFLICT'); return old.resultData; }
    }
    const m = await rules.readDoc(tx, 'tenant_memberships', target._id);
    const u = await rules.readDoc(tx, 'users', user._id);
    const a = await rules.readDoc(tx, 'accounts', accountId);
    if (!m || !u || !a || a.deleted || a.status !== 'active' || m.deleted || u.deleted ||
        m.accountId !== accountId || u.accountId !== accountId || m.tenantId !== s.tenantId || u.tenant_id !== s.tenantId ||
        m.role !== u.role || !currentRolesAllowed(s).includes(m.role) || (m.isActive !== false) !== (u.is_active !== false)) throw rules.error('MEMBERSHIP_SYNC_REQUIRED');
    if (s.expectedVersion != null && s.expectedVersion !== rules.version(m.version)) throw rules.error('VERSION_CONFLICT');
    const settings = await rules.readDoc(tx, 'tenant_settings', s.tenantId);
    const changed = changingRole ? m.role !== s.newRole : (m.isActive !== false) !== s.isActive;
    const membershipActivated = !changingRole && s.isActive === true && m.isActive === false;
    const membershipDeactivated = !changingRole && s.isActive === false && m.isActive !== false;
    const roleAddsEmployee = changingRole && !EMPLOYEE_ROLES.includes(m.role) && EMPLOYEE_ROLES.includes(s.newRole) &&
      m.isActive !== false && u.is_active !== false;
    const roleRemovesEmployee = changingRole && EMPLOYEE_ROLES.includes(m.role) && s.newRole === 'user' &&
      m.isActive !== false && u.is_active !== false;
    let subscription = null, subscriptionPlan = null, nextMemberCount = null;
    if (changed && (membershipActivated || membershipDeactivated || roleAddsEmployee || roleRemovesEmployee)) {
      subscription = await rules.readDoc(tx, 'tenant_subscriptions', s.tenantId);
      subscriptionPlan = effectivePlan(subscription, Date.now());
      if (!subscriptionPlan) throw rules.error('AGENT_SUBSCRIPTION_REQUIRED');
      if ((membershipActivated || roleAddsEmployee) && subscriptionPlan.activeMemberCount >= subscriptionPlan.memberLimit) throw rules.error('AGENT_MEMBER_LIMIT_REACHED');
      nextMemberCount = roleRemovesEmployee || membershipDeactivated
        ? Math.max(0, subscriptionPlan.activeMemberCount - 1)
        : subscriptionPlan.activeMemberCount + 1;
    }
    const version = rules.version(m.version) + (changed ? 1 : 0);
    const scopeVersion = rules.version(settings && settings.employeeScopeVersion) + (changed ? 1 : 0);
    const now = Date.now();
    if (changed) {
      const audit = { from: changingRole ? m.role : m.isActive !== false, to: changingRole ? s.newRole : s.isActive, at: now, by_name: actorName, by_role: actorRole };
      const md = { version, updatedAt: now, audit: (m.audit || []).concat([{ action: s.action, ...audit }]).slice(-50) };
      const ud = { version: rules.version(u.version) + 1, updated_at: now };
      if (changingRole) Object.assign(md, { role: s.newRole }), Object.assign(ud, { role: s.newRole, role_changed_at: now, role_changed_by: actorName, role_change_logs: (u.role_change_logs || []).concat([audit]).slice(-50) });
      else Object.assign(md, { isActive: s.isActive }), Object.assign(ud, { is_active: s.isActive });
      await tx.collection('tenant_memberships').doc(m._id).update({ data: md });
      await tx.collection('users').doc(u._id).update({ data: ud });
      // This shared account write is the serialization barrier for grant issuance.
      await tx.collection('accounts').doc(accountId).update({ data: { authVersion: rules.version(a.authVersion) + 1, permissionRevision: rules.version(a.permissionRevision) + 1 } });
      if (settings) await tx.collection('tenant_settings').doc(s.tenantId).update({ data: { employeeScopeVersion: scopeVersion } });
      else await tx.collection('tenant_settings').doc(s.tenantId).set({ data: { employeeScopeVersion: scopeVersion } });
      if (subscription && nextMemberCount !== null) await tx.collection('tenant_subscriptions').doc(s.tenantId).update({ data: {
        activeMemberCount: nextMemberCount,
        usageVersion: subscriptionPlan.usageVersion + 1,
        updatedAt: now,
      } });
      const memberId = String(m.memberId || m._id);
      for (const g of grants.filter((g) => g.selectedMemberId === memberId)) {
        const fresh = await rules.readDoc(tx, 'account_device_grants', g._id);
        if (fresh && fresh.selectedMemberId === memberId) await tx.collection('account_device_grants').doc(g._id).update({ data: { status: 'revoked', revokedAt: now, revokeReason: 'membership_changed' } });
      }
      for (const row of sessions) {
        const fresh = await rules.readDoc(tx, 'account_sessions', row._id);
        if (fresh && (fresh.memberId === memberId || grants.some((g) => g._id === fresh.grantId && g.selectedMemberId === memberId))) await tx.collection('account_sessions').doc(row._id).update({ data: { revokedAt: now } });
      }
    }
    const result = { contractRevision: '2.1', memberId: String(m.memberId || m._id), version, scopeVersion, changed };
    if (changingRole) Object.assign(result, { newRole: s.newRole, role: s.newRole }); else result.isActive = s.isActive;
    if (idemId) await tx.collection('request_keys').doc(idemId).set({ data: { accountId: s.actorAccountId, action: 'employee-' + s.action, requestHash: payloadHash, resultData: result, createdAt: now } });
    return result;
  });
}
module.exports = { write, EMPLOYEE_ROLES, PLAN_LIMITS, effectivePlan };
