'use strict';
const crypto = require('crypto');
const rules = require('./context-v2');
const session = require('./session');
const device = require('./device-grant');
const onboarding = require('./onboarding');
const legacyBridge = require('./legacy-bridge');
const scopeKeys = ['selectedIdentity', 'routeState', 'tenantId', 'memberId', 'membershipDocId', 'membershipVersion', 'entitlementId', 'entitlementVersion', 'bindingVersion'];
const positive = n => Number.isSafeInteger(n) && n > 0;
const nonempty = s => typeof s === 'string' && !!s.trim();
function normalize(scope) {
  if (!scope || scopeKeys.some(k => !Object.prototype.hasOwnProperty.call(scope, k)) ||
      Object.keys(scope).some(k => !scopeKeys.includes(k)) || !['user', 'owner'].includes(scope.selectedIdentity) || !positive(scope.bindingVersion)) throw rules.error('CONTEXT_SCOPE_MISSING');
  const s = Object.fromEntries(scopeKeys.map(k => [k, scope[k]]));
  if (s.routeState === 'ready') {
    if (!nonempty(s.tenantId)) throw rules.error('CONTEXT_SCOPE_MISSING');
    if (s.selectedIdentity === 'user' ? !nonempty(s.memberId) || !nonempty(s.membershipDocId) || !positive(s.membershipVersion) || s.entitlementId !== null || s.entitlementVersion !== null
      : !nonempty(s.entitlementId) || !positive(s.entitlementVersion) || s.memberId !== null || s.membershipDocId !== null || s.membershipVersion !== null) throw rules.error('CONTEXT_SCOPE_MISSING');
  } else if (s.routeState !== (s.selectedIdentity === 'user' ? 'needsBinding' : 'needsActivation') ||
      ['tenantId', 'memberId', 'membershipDocId', 'membershipVersion', 'entitlementId', 'entitlementVersion'].some(k => s[k] !== null)) throw rules.error('CONTEXT_SCOPE_MISSING');
  return s;
}
const equal = (a, b) => rules.stable(normalize(a)) === rules.stable(normalize(b));
async function checkedScope(tx, input, account, now = Date.now(), options) {
  const scope = normalize(input);
  if (scope.bindingVersion !== rules.version(account.bindingVersion)) throw rules.error('CONTEXT_EXPIRED');
  if (options && options.allowProfilePending && scope.routeState !== 'ready') {
    if (onboarding.isR4(account) && onboarding.selectedIdentity(account) !== scope.selectedIdentity) {
      throw rules.error('SESSION_CHANGED');
    }
    return { scope, member: null, entitlement: null, selectedIdentity: scope.selectedIdentity, routeState: scope.routeState };
  }
  onboarding.assertContext(account, input && input.selectedIdentity);
  const member = scope.membershipDocId ? await rules.readDoc(tx, 'tenant_memberships', scope.membershipDocId) : null;
  const entitlement = scope.entitlementId ? await rules.readDoc(tx, 'owner_entitlements', scope.entitlementId) : null;
  const identity = scope.routeState === 'ready' ? scope.selectedIdentity : 'account';
  const record = { kind: 'context', accountId: account._id, identity, role: member ? member.role : entitlement ? 'admin' : null,
    tenantId: scope.tenantId, memberId: scope.memberId, membershipVersion: scope.membershipVersion, entitlementVersion: scope.entitlementVersion,
    authVersion: account.authVersion, securityVersion: rules.version(account.securityVersion), expiresAt: now + 1 };
  if (!rules.verifyContextRecord({ record, account, membership: member, entitlement, now }).ok) throw rules.error('CONTEXT_EXPIRED');
  return { scope, member, entitlement, selectedIdentity: scope.selectedIdentity, routeState: scope.routeState };
}
async function grantScope(tx, grant, account, now = Date.now()) {
  if (!grant || grant.accountId !== account._id || !['user', 'owner'].includes(grant.selectedIdentity)) throw rules.error('CONTEXT_SCOPE_MISSING');
  let scope = grant.identityScope;
  if (!scope) {
    const member = grant.selectedMemberId ? await rules.readDoc(tx, 'tenant_memberships', grant.membershipDocId || grant.selectedMemberId) : null;
    const entitlement = grant.entitlementId ? await rules.readDoc(tx, 'owner_entitlements', grant.entitlementId) : null;
    if (grant.selectedMemberId && !member || grant.entitlementId && !entitlement) throw rules.error('CONTEXT_EXPIRED');
    scope = session.identityScope(account, { selectedIdentity: grant.selectedIdentity, member, entitlement,
      routeState: grant.selectedIdentity === 'user' ? member ? 'ready' : 'needsBinding' : entitlement ? 'ready' : 'needsActivation' });
  }
  scope = normalize(scope);
  if (scope.selectedIdentity !== grant.selectedIdentity || scope.memberId !== (grant.selectedMemberId || null) ||
      scope.membershipDocId !== (grant.membershipDocId || grant.selectedMemberId || null) ||
      scope.membershipVersion !== (grant.membershipVersion == null ? null : grant.membershipVersion) ||
      scope.entitlementId !== (grant.entitlementId || null) || scope.entitlementVersion !== (grant.entitlementVersion == null ? null : grant.entitlementVersion)) throw rules.error('CONTEXT_EXPIRED');
  return checkedScope(tx, scope, account, now, { allowProfilePending: true });
}
async function legacyInputs(db, initial) {
  if (initial.identityScope) return null;
  // Discovery only. Every referenced document is re-read in the transaction;
  // account/session barriers serialize qualification changes and new issuance.
  const contexts = await rules.scan(db, 'account_sessions', { kind: 'context', sourceSessionId: initial._id });
  return { contextIds: [...new Set([...(initial.contextIds || []), ...contexts.map(c => c._id)])],
    members: await rules.scan(db, 'tenant_memberships', { accountId: initial.accountId }),
    owners: await rules.scan(db, 'owner_entitlements', { accountId: initial.accountId }) };
}
async function reconstruct(tx, record, account, grant, discovered, wx, now) {
  const scopes = [];
  if (grant) scopes.push((await grantScope(tx, grant, account, now)).scope);
  for (const id of new Set([...(record.contextIds || []), ...(discovered ? discovered.contextIds : [])])) {
    const c = await rules.readDoc(tx, 'account_sessions', id);
    if (!c || c.kind !== 'context' || c.revokedAt || c.accountId !== account._id || c.sourceSessionId !== record._id ||
        c.authVersion !== account.authVersion || rules.version(c.securityVersion) !== rules.version(account.securityVersion) ||
        (c.grantId || null) !== (record.grantId || null) || c.transportOpenId && c.transportOpenId !== wx.transportOpenId ||
        c.appId && c.appId !== wx.appId || c.environmentId && c.environmentId !== wx.environmentId) throw rules.error('CONTEXT_SCOPE_MISSING');
    let candidate;
    if (c.identityScope) candidate = normalize(c.identityScope);
    else if (c.identity === 'account' && grant) candidate = (await grantScope(tx, grant, account, now)).scope;
    else {
      const matches = c.identity === 'user' ? (discovered && discovered.members || []).filter(m => String(m.memberId || m._id) === c.memberId && m.tenantId === c.tenantId)
        : c.identity === 'owner' ? (discovered && discovered.owners || []).filter(e => e.tenantId === c.tenantId) : [];
      if (matches.length !== 1) throw rules.error('CONTEXT_SCOPE_MISSING');
      const isUser = c.identity === 'user';
      const object = await rules.readDoc(tx, isUser ? 'tenant_memberships' : 'owner_entitlements', matches[0]._id);
      candidate = session.identityScope(account, { selectedIdentity: c.identity, routeState: 'ready', member: isUser ? object : null, entitlement: isUser ? null : object });
    }
    const selected = await checkedScope(tx, candidate, account, now);
    const membership = selected.member, entitlement = selected.entitlement;
    // Natural context expiry is allowed only for reconstruction. All other
    // canonical permission checks still run, using a non-expired validation copy.
    if (!rules.verifyContextRecord({ record: { ...c, expiresAt: now + 1 }, account, membership, entitlement, now }).ok ||
        (candidate.routeState === 'ready' ? c.identity !== candidate.selectedIdentity : c.identity !== 'account')) throw rules.error('CONTEXT_SCOPE_MISSING');
    scopes.push(candidate);
  }
  if (!scopes.length || scopes.some(s => !equal(s, scopes[0]))) throw rules.error('CONTEXT_SCOPE_MISSING');
  return normalize(scopes[0]);
}
function sessionKey(id) { return 'ctxr2_' + rules.hashToken('context-refresh-session:v1\0' + id); }
async function refresh(db, event, wxContext) {
  const wx = device.trusted(wxContext, true);
  const initial = await device.tokenRecord(db, event.sessionToken, 'session');
  await legacyBridge.assertNoConflict(db, rules, initial.accountId, wx.transportOpenId);
  const discovered = await legacyInputs(db, initial);
  const result = await db.runTransaction(async tx => {
    const now = Date.now();
    const limited = await device.sourceLimit(tx, wx, now);
    if (limited) return { error: limited };
    // Preserve the existing source-attempt policy on logical refusals, while
    // any issuance/write failure still aborts the whole transaction. The
    // preparation phase below performs document reads only.
    const prepared = await (async () => {
    const record = await rules.readDoc(tx, 'account_sessions', initial._id);
    const account = record && await rules.readDoc(tx, 'accounts', record.accountId);
    if (!record || record.accountId !== initial.accountId || record.tokenHash !== rules.hashToken(event.sessionToken) ||
        !session.verifySessionRecord({ record, account, now }).ok || !Number.isSafeInteger(record.createdAt) ||
        !Number.isSafeInteger(record.slidingMaxAt) || record.slidingMaxAt > record.createdAt + session.constants.SLIDING_MAX_MS ||
        !Number.isSafeInteger(record.expiresAt) || record.expiresAt > record.slidingMaxAt || now >= record.slidingMaxAt) throw rules.error('UNAUTHORIZED');
    session.assertRegistrationComplete(account);
    if (!nonempty(record.transportOpenId)) throw rules.error('CONTEXT_SCOPE_MISSING');
    // Legacy sessions may lack app/environment columns; do not bind or rewrite
    // them on refresh. Their recorded nonempty transport source must still match.
    if (record.transportOpenId !== wx.transportOpenId || record.appId && record.appId !== wx.appId || record.environmentId && record.environmentId !== wx.environmentId) throw rules.error('UNAUTHORIZED');
    onboarding.assertLegacySession(account, record);
    const grant = record.grantId ? await rules.readDoc(tx, 'account_device_grants', record.grantId) : null;
    if (record.grantId && (!device.activeGrant(grant, account, wx) || grant.accountId !== account._id ||
        grant.sourceSessionId !== record._id && !(grant.sessionIds || []).includes(record._id) ||
        grant.firstUsedAt == null && now >= grant.activationDeadlineAt)) throw rules.error('DEVICE_GRANT_REVOKED');
    let scope;
    if (record.identityScope) scope = normalize(record.identityScope);
    else {
      try { scope = await reconstruct(tx, record, account, grant, discovered, wx, now); }
      catch (e) { if (['CONTEXT_EXPIRED', 'CONTEXT_SCOPE_MISSING'].includes(e.code)) throw rules.error('CONTEXT_SCOPE_MISSING'); throw e; }
    }
    const selected = await checkedScope(tx, scope, account, now);
    if (grant && !equal(scope, (await grantScope(tx, grant, account, now)).scope)) throw rules.error('CONTEXT_EXPIRED');
    await legacyBridge.sync(tx, rules, legacyBridge.targetFor(account, {
      selectedIdentity: selected.selectedIdentity,
      routeState: selected.routeState,
      member: selected.member,
      entitlement: selected.entitlement,
      openid: wx.transportOpenId,
      profileVersion: rules.version(account.personalProfileVersion),
      now: now,
    }));
    const key = rules.requestKey(account._id, 'refreshContext', event.clientRequestId);
    const requestHash = rules.hashToken(rules.stable({ action: 'refreshContext', schemaVersion: 2, sourceSessionId: record._id }));
    const previous = await rules.readDoc(tx, 'request_keys', key);
    if (previous && (previous.requestHash !== requestHash || previous.sourceSessionId !== record._id)) throw rules.error('IDEMPOTENCY_CONFLICT');
    const throttleId = sessionKey(record._id), throttle = await rules.readDoc(tx, 'auth_throttle', throttleId) || {};
    const recent = (throttle.events || []).filter(at => now - at < 60000);
    if (recent.length >= 10) { const e = rules.error('RATE_LIMITED'); e.retryAfterSeconds = Math.ceil((recent[0] + 60000 - now) / 1000); throw e; }
    const sessionExpiresAt = session.renewedExpiry(record, now);
    const context = rules.buildContextRecord({ accountId: account._id, authVersion: account.authVersion, securityVersion: rules.version(account.securityVersion),
      identity: scope.routeState === 'ready' ? scope.selectedIdentity : 'account', tenantId: scope.tenantId, memberId: scope.memberId,
      role: selected.member ? selected.member.role : selected.entitlement ? 'admin' : null,
      membershipVersion: scope.membershipVersion, entitlementVersion: scope.entitlementVersion, grantId: record.grantId, sourceSessionId: record._id,
      ttlMs: Math.min(rules.constants.CONTEXT_TTL_MS, sessionExpiresAt - now), now });
    Object.assign(context.record, { identityScope: scope, transportOpenId: wx.transportOpenId, appId: wx.appId, environmentId: wx.environmentId });
    const contextId = 'ctx_' + crypto.randomBytes(16).toString('hex');
    const settings = scope.tenantId ? await rules.readDoc(tx, 'tenant_settings', scope.tenantId) : null;
    return { record, account, grant, scope, selected, key, requestHash, throttleId, recent, sessionExpiresAt, context, contextId, settings };
    })().catch(e => {
      if (['UNAUTHORIZED', 'CONTEXT_SCOPE_MISSING', 'CONTEXT_EXPIRED', 'DEVICE_GRANT_REVOKED', 'IDEMPOTENCY_CONFLICT', 'RATE_LIMITED', 'FORBIDDEN', 'SESSION_CHANGED', 'UPGRADE_REQUIRED'].includes(e.code)) return { error: { code: e.code, retryAfterSeconds: e.retryAfterSeconds } };
      throw e;
    });
    if (prepared.error) return prepared;
    const { record, account, grant, scope, selected, key, requestHash, throttleId, recent, sessionExpiresAt, context, contextId, settings } = prepared;
    await device.uniqueSet(tx, 'account_sessions', contextId, context.record);
    await tx.collection('account_sessions').doc(record._id).update({ data: { identityScope: scope, expiresAt: sessionExpiresAt, lastSeenAt: now, contextIds: [...new Set([...(record.contextIds || []), ...(discovered ? discovered.contextIds : []), contextId])] } });
    if (grant) await tx.collection('account_device_grants').doc(grant._id).update({ data: { sessionIds: [...new Set([...(grant.sessionIds || []), record._id, ...(record.contextIds || []), ...(discovered ? discovered.contextIds : []), contextId])] } });
    await tx.collection('auth_throttle').doc(throttleId).set({ data: { kind: 'context-refresh-session', sourceSessionId: record._id, events: [...recent, now] } });
    await tx.collection('request_keys').doc(key).set({ data: { action: 'refreshContext', accountId: account._id, sourceSessionId: record._id, requestHash, contextIssued: true, createdAt: now } });
    await device.barrier(tx, account);
    return { ...device.routeResult(account, selected), authRevision: 'R2', identity: context.record.identity, role: context.record.role,
      tenant: scope.tenantId ? { tenantId: scope.tenantId, memberId: scope.memberId } : null, tenantDisplayName: rules.tenantDisplayName(settings, scope.tenantId),
      contextVersion: account.authVersion, serverNowMs: now, contextToken: context.token, sessionExpiresAt, contextExpiresAt: context.record.expiresAt, expiresAt: sessionExpiresAt,
      needsBinding: scope.routeState === 'needsBinding', needsActivation: scope.routeState === 'needsActivation' };
  });
  if (result.error) { const e = rules.error(result.error.code); e.retryAfterSeconds = result.error.retryAfterSeconds; throw e; }
  return result;
}
module.exports = { refresh, checkedScope, grantScope, normalize, equal, sessionKey };
