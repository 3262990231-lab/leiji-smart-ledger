'use strict';
const crypto = require('crypto');
const rules = require('./context-v2');
const session = require('./session');
const onboarding = require('./onboarding');
const legacyBridge = require('./legacy-bridge');
const DAY = 86400000, WINDOW = 900000;
const secretPattern = /^[a-f0-9]{64}$/;
function digest(kind, secret) { return rules.hashToken('device-' + kind + ':v1\0' + secret); }
function matches(kind, secret, hash) {
  return typeof secret === 'string' && secretPattern.test(secret) && typeof hash === 'string' && secretPattern.test(hash) &&
    crypto.timingSafeEqual(Buffer.from(digest(kind, secret), 'hex'), Buffer.from(hash, 'hex'));
}
function trusted(wx, requireOpenid) {
  const s = wx || {};
  if (typeof s.APPID !== 'string' || !s.APPID.trim() || typeof s.ENV !== 'string' || !s.ENV.trim() || requireOpenid && (typeof s.OPENID !== 'string' || !s.OPENID.trim())) throw rules.error('UNAUTHORIZED');
  return { transportOpenId: String(s.OPENID || ''), appId: String(s.APPID), environmentId: String(s.ENV), ip: String(s.CLIENTIP || '') };
}
function newId(prefix) { return prefix + crypto.randomBytes(16).toString('hex'); }
async function uniqueSet(tx, collection, id, data) {
  if (await rules.readDoc(tx, collection, id)) throw rules.error('RETRYABLE');
  await tx.collection(collection).doc(id).set({ data });
}
async function tokenRecord(db, token, kind) {
  if (!session.isValidTokenFormat(token)) throw rules.error(kind === 'session' ? 'UNAUTHORIZED' : 'CONTEXT_EXPIRED');
  const rows = await rules.scan(db, 'account_sessions', { kind, tokenHash: rules.hashToken(token) });
  if (rows.length !== 1) throw rules.error(kind === 'session' ? 'UNAUTHORIZED' : 'CONTEXT_EXPIRED');
  return rows[0];
}
async function source(tx, id, wx) {
  const record = await rules.readDoc(tx, 'account_sessions', id);
  const account = record && await rules.readDoc(tx, 'accounts', record.accountId);
  if (!session.verifySessionRecord({ record, account, now: Date.now() }).ok) throw rules.error('UNAUTHORIZED');
  if (wx && record.transportOpenId && record.transportOpenId !== wx.transportOpenId) throw rules.error('UNAUTHORIZED');
  if (wx && (record.appId && record.appId !== wx.appId || record.environmentId && record.environmentId !== wx.environmentId)) throw rules.error('UNAUTHORIZED');
  return { record, account };
}
async function barrier(tx, account) {
  await tx.collection('accounts').doc(account._id).update({ data: { deviceRevision: rules.version(account.deviceRevision) + 1 } });
}
async function revokeGrant(tx, grant, reason, exceptId) {
  const now = Date.now();
  await tx.collection('account_device_grants').doc(grant._id).update({ data: { status: 'revoked', revokedAt: grant.revokedAt || now, revokeReason: grant.revokeReason || reason } });
  for (const id of new Set([grant.sourceSessionId, ...(grant.sessionIds || [])].filter(Boolean))) {
    if (id === exceptId) continue;
    const row = await rules.readDoc(tx, 'account_sessions', id);
    if (row && row.grantId === grant._id) await tx.collection('account_sessions').doc(id).update({ data: { revokedAt: now } });
  }
}
function activeGrant(grant, account, wx) {
  if (!grant || grant.status !== 'active' || grant.revokedAt || !account || account.status !== 'active' || account.deleted ||
      rules.version(account.securityVersion) !== rules.version(grant.securityVersion)) return false;
  return !wx || grant.appId === wx.appId && grant.environmentId === wx.environmentId && grant.transportOpenId === wx.transportOpenId;
}
async function eligible(tx, grant, accountId) {
  if (grant.selectedMemberId) {
    const member = await rules.readDoc(tx, 'tenant_memberships', grant.membershipDocId || grant.selectedMemberId);
    if (!member || member.deleted || member.isActive === false || member.accountId !== accountId || rules.version(member.version) !== grant.membershipVersion || !['user', 'staff', 'sales', 'finance'].includes(member.role)) return false;
  }
  if (grant.entitlementId) {
    const entitlement = await rules.readDoc(tx, 'owner_entitlements', grant.entitlementId);
    if (!entitlement || entitlement.deleted || entitlement.state !== 'active' || entitlement.accountId !== accountId || rules.version(entitlement.version) !== grant.entitlementVersion) return false;
  }
  return true;
}
async function eligibilitySource(db, account) {
  if (!account) throw rules.error('UNAUTHORIZED');
  const [memberships, entitlements] = await Promise.all([
    rules.scan(db, 'tenant_memberships', { accountId: account._id }),
    rules.scan(db, 'owner_entitlements', { accountId: account._id }),
  ]);
  return { memberships, entitlements };
}
async function choice(db, account, identity, memberId, discoveryOnly = false, source) {
  if (!account) throw rules.error('UNAUTHORIZED');
  const loaded = source || await eligibilitySource(db, account);
  const memberships = loaded.memberships;
  const entitlements = loaded.entitlements;
  const members = memberships.filter((m) => m.isActive !== false && !m.deleted && ['user', 'staff', 'sales', 'finance'].includes(m.role));
  const owners = entitlements.filter((e) => e.state === 'active' && !e.deleted);
  if (!discoveryOnly && onboarding.isR4(account) && onboarding.selectedIdentity(account) === null) return { selectedIdentity: null, routeState: null, member: null, entitlement: null };
  let selected = identity || onboarding.selectedIdentity(account);
  if (!['user', 'owner'].includes(selected)) selected = members.length ? 'user' : owners.length ? 'owner' : 'user';
  const candidates = selected === 'user' ? members.filter((m) => !memberId || String(m.memberId || m._id) === memberId) : owners;
  if (candidates.length > 1) throw rules.error('CONTEXT_SCOPE_MISSING');
  const member = selected === 'user' ? candidates[0] : null;
  const entitlement = selected === 'owner' ? candidates[0] : null;
  const routeState = selected === 'user' ? member ? 'ready' : 'needsBinding' : entitlement ? 'ready' : 'needsActivation';
  const result = { selectedIdentity: selected, member, entitlement, routeState };
  return discoveryOnly ? result : onboarding.restrictChoice(account, result);
}
async function recheckChoice(tx, selected, accountId) {
  let member = null, entitlement = null;
  if (selected.member) {
    member = await rules.readDoc(tx, 'tenant_memberships', selected.member._id);
    if (!member || member.deleted || member.isActive === false || member.accountId !== accountId ||
        member.tenantId !== selected.member.tenantId || member.role !== selected.member.role || rules.version(member.version) !== rules.version(selected.member.version)) throw rules.error('CONTEXT_EXPIRED');
  }
  if (selected.entitlement) {
    entitlement = await rules.readDoc(tx, 'owner_entitlements', selected.entitlement._id);
    if (!entitlement || entitlement.deleted || entitlement.state !== 'active' || entitlement.accountId !== accountId ||
        entitlement.tenantId !== selected.entitlement.tenantId || rules.version(entitlement.version) !== rules.version(selected.entitlement.version)) throw rules.error('CONTEXT_EXPIRED');
  }
  return { member, entitlement };
}
function routeResult(account, selected) {
  return { contractRevision: '2.1', accountId: account._id, bindingVersion: rules.version(account.bindingVersion), nextIdentity: selected.selectedIdentity, routeState: selected.routeState };
}
async function enable(db, event, wxContext) {
  const wx = trusted(wxContext, true);
  const initial = await tokenRecord(db, event.sessionToken, 'session');
  const a = await rules.readDoc(db, 'accounts', initial.accountId);
  const selected = initial.identityScope ? null : await choice(db, a);
  const grantId = newId('grant_');
  const deviceToken = crypto.randomBytes(32).toString('hex');
  const revokeSecret = crypto.randomBytes(32).toString('hex');
  if (deviceToken === revokeSecret) throw rules.error('RETRYABLE');
  return db.runTransaction(async (tx) => {
    const { record, account } = await source(tx, initial._id, wx);
    session.assertRegistrationComplete(account);
    onboarding.assertLegacySession(account, record);
    const now = Date.now();
    const old = record.grantId ? await rules.readDoc(tx, 'account_device_grants', record.grantId) : null;
    const restored = record.restoredFromGrant === true && activeGrant(old, account, wx) && await eligible(tx, old, account._id);
    if (!restored && !(Number.isSafeInteger(record.fullAuthenticatedAt) && now >= record.fullAuthenticatedAt && now - record.fullAuthenticatedAt <= 300000)) throw rules.error('UNAUTHORIZED');
    const key = rules.requestKey(account._id, 'enableDeviceResume', event.clientRequestId);
    const idem = await rules.readDoc(tx, 'request_keys', key);
    if (idem) throw rules.error(idem.sourceSessionId !== record._id ? 'IDEMPOTENCY_CONFLICT' : 'DEVICE_TOKEN_DELIVERY_LOST');
    const chosen = record.identityScope ? await require('./context-refresh').checkedScope(tx, record.identityScope, account, now)
      : { ...selected, ...await recheckChoice(tx, selected, account._id) };
    const { member, entitlement } = chosen;
    const identityScope = require('./context-refresh').normalize(session.identityScope(account, chosen));
    const grant = { grantId, accountId: account._id, tokenHash: digest('resume', deviceToken), revokeSecretHash: digest('revoke', revokeSecret),
      transportOpenId: wx.transportOpenId, appId: wx.appId, environmentId: wx.environmentId, securityVersion: rules.version(account.securityVersion),
      selectedIdentity: chosen.selectedIdentity, identityScope, selectedMemberId: member ? String(member.memberId || member._id) : null,
      membershipVersion: member ? rules.version(member.version) : null, membershipDocId: member ? member._id : null, entitlementVersion: entitlement ? rules.version(entitlement.version) : null,
      entitlementId: entitlement ? entitlement._id : null, status: 'active', createdAt: now, activationDeadlineAt: now + DAY,
      firstUsedAt: null, lastUsedAt: null, revokedAt: null, revokeReason: null, sourceSessionId: record._id, sessionIds: [record._id, ...(record.contextIds || [])] };
    await uniqueSet(tx, 'account_device_grants', grantId, grant);
    if (old) await revokeGrant(tx, old, 'source_replaced', record._id);
    await tx.collection('account_sessions').doc(record._id).update({ data: { grantId, transportOpenId: wx.transportOpenId, appId: wx.appId, environmentId: wx.environmentId, identityScope } });
    for (const id of record.contextIds || []) {
      const c = await rules.readDoc(tx, 'account_sessions', id);
      if (c && c.sourceSessionId === record._id && !c.revokedAt) await tx.collection('account_sessions').doc(id).update({ data: { grantId } });
    }
    await barrier(tx, account);
    await tx.collection('accounts').doc(account._id).update({ data: { grantIds: [...new Set([...(account.grantIds || []), grantId])] } });
    await tx.collection('request_keys').doc(key).set({ data: { accountId: account._id, action: 'enableDeviceResume', sourceSessionId: record._id, grantId, issued: true, createdAt: now } });
    return { contractRevision: '2.1', grantId, deviceToken, revokeSecret, enabled: true, activationDeadlineAt: now + DAY };
  });
}
async function sourceLimit(tx, wx, now) {
  if (!wx.ip) return null;
  const id = rules.hashToken('device-source:v1\0' + wx.ip);
  const row = await rules.readDoc(tx, 'auth_throttle', id) || {};
  const recent = (row.events || []).filter((at) => now - at < WINDOW);
  if (recent.length >= 30) return { code: 'RATE_LIMITED', retryAfterSeconds: Math.ceil((recent[0] + WINDOW - now) / 1000) };
  await tx.collection('auth_throttle').doc(id).set({ data: { events: [...recent, now] } });
  return null;
}
async function resume(db, event, wxContext) {
  const wx = trusted(wxContext, true);
  const initial = await rules.readDoc(db, 'account_device_grants', event.grantId);
  const account = initial && await rules.readDoc(db, 'accounts', initial.accountId);
  if (initial) await legacyBridge.assertNoConflict(db, rules, initial.accountId, wx.transportOpenId);
  const result = await db.runTransaction(async (tx) => {
    const now = Date.now();
    const limited = await sourceLimit(tx, wx, now);
    if (limited) return { error: limited };
    const grant = await rules.readDoc(tx, 'account_device_grants', event.grantId);
    const a = grant && await rules.readDoc(tx, 'accounts', grant.accountId);
    if (!grant) return { error: { code: 'DEVICE_GRANT_REVOKED' } };
    session.assertRegistrationComplete(a);
    const failureId = rules.hashToken('device-fail:v1\0' + grant._id + '\0' + wx.transportOpenId + '\0' + wx.appId + '\0' + wx.environmentId);
    const failure = await rules.readDoc(tx, 'auth_throttle', failureId) || {};
    if (failure.lockedUntil > now) return { error: { code: 'RATE_LIMITED', retryAfterSeconds: Math.ceil((failure.lockedUntil - now) / 1000) } };
    if (!activeGrant(grant, a, wx) || !matches('resume', event.deviceToken, grant.tokenHash)) {
      const events = (failure.events || []).filter((at) => now - at < WINDOW).concat(now);
      await tx.collection('auth_throttle').doc(failureId).set({ data: { events, lockedUntil: events.length >= 10 ? now + WINDOW : 0 } });
      return { error: { code: 'DEVICE_GRANT_REVOKED' } };
    }
    if (!initial || !account || grant.selectedIdentity !== initial.selectedIdentity || grant.selectedMemberId !== initial.selectedMemberId || grant.entitlementId !== initial.entitlementId) throw rules.error('RETRYABLE');
    if (grant.firstUsedAt == null && now >= grant.activationDeadlineAt) {
      await revokeGrant(tx, grant, 'unused_expired');
      await barrier(tx, a);
      return { error: { code: 'DEVICE_GRANT_REVOKED' } };
    }
    let member = null, entitlement = null;
    if (grant.selectedMemberId) {
      member = await rules.readDoc(tx, 'tenant_memberships', grant.membershipDocId || grant.selectedMemberId);
      if (!member || member.deleted || member.isActive === false || member.accountId !== a._id || rules.version(member.version) !== grant.membershipVersion || !['user', 'staff', 'sales', 'finance'].includes(member.role)) return { error: { code: 'DEVICE_GRANT_REVOKED' } };
    }
    if (grant.entitlementId) {
      entitlement = await rules.readDoc(tx, 'owner_entitlements', grant.entitlementId);
      if (!entitlement || entitlement.deleted || entitlement.state !== 'active' || entitlement.accountId !== a._id || rules.version(entitlement.version) !== grant.entitlementVersion) return { error: { code: 'DEVICE_GRANT_REVOKED' } };
    }
    let selected;
    try { selected = await require('./context-refresh').grantScope(tx, grant, a, now); }
    catch (e) { if (['CONTEXT_SCOPE_MISSING', 'CONTEXT_EXPIRED'].includes(e.code)) return { error: { code: 'DEVICE_GRANT_REVOKED' } }; throw e; }
    const profilePending = onboarding.isR4(a) &&
      !onboarding.completed(a, selected.selectedIdentity, selected.member || selected.entitlement) &&
      !onboarding.deferred(a, selected.selectedIdentity);
    const successes = (grant.successes || []).filter((at) => now - at < 60000);
    if (successes.length >= 10) return { error: { code: 'RATE_LIMITED', retryAfterSeconds: Math.ceil((successes[0] + 60000 - now) / 1000) } };
    await legacyBridge.sync(tx, rules, legacyBridge.targetFor(a, {
      selectedIdentity: selected.selectedIdentity,
      routeState: selected.routeState,
      member: selected.member,
      entitlement: selected.entitlement,
      openid: wx.transportOpenId,
      profileVersion: rules.version(a.personalProfileVersion),
      now: now,
    }));
    const key = rules.requestKey(a._id, 'resumeDevice', event.clientRequestId);
    const requestHash = rules.hashToken(rules.stable({ grantId: grant._id, tokenHash: digest('resume', event.deviceToken) }));
    const previous = await rules.readDoc(tx, 'request_keys', key);
    if (previous && previous.requestHash !== requestHash) throw rules.error('IDEMPOTENCY_CONFLICT');
    const built = session.buildSessionRecord({ accountId: a._id, transportOpenId: wx.transportOpenId, authVersion: a.authVersion,
      securityVersion: rules.version(a.securityVersion), grantId: grant._id, fullAuthenticatedAt: null,
      appId: wx.appId, environmentId: wx.environmentId, identityScope: selected.scope, now });
    built.record.fullAuthenticatedAt = null;
    built.record.restoredFromGrant = true;
    built.record.sourceSessionId = grant.sourceSessionId;
    if (profilePending) built.record.r4ProfileRequired = true;
    const id = newId('sess_');
    await uniqueSet(tx, 'account_sessions', id, built.record);
    await tx.collection('account_device_grants').doc(grant._id).update({ data: { firstUsedAt: grant.firstUsedAt == null ? now : grant.firstUsedAt, lastUsedAt: now, successes: [...successes, now], sessionIds: [...(grant.sessionIds || []), id] } });
    await tx.collection('auth_throttle').doc(failureId).set({ data: { events: [], lockedUntil: 0 } });
    await barrier(tx, a);
    await tx.collection('request_keys').doc(key).set({ data: { action: 'resumeDevice', accountId: a._id, grantId: grant._id, requestHash, sessionIssued: true, createdAt: now } });
    const route = routeResult(a, selected);
    if (profilePending) {
      return {
        ...route,
        contractRevision: onboarding.REVISION,
        selectedIdentity: selected.selectedIdentity,
        nextStep: selected.selectedIdentity === 'user' ? 'customerProfile' : 'ownerProfile',
        onboardingVersion: rules.version(a.onboarding && a.onboarding.version),
        personalProfileVersion: rules.version(a.personalProfileVersion),
        sessionToken: built.token,
        serverNowMs: now,
        expiresAt: built.record.expiresAt,
        sessionExpiresAt: built.record.expiresAt,
        contextExpiresAt: null,
        contextToken: null,
        tenant: null,
        r4ProfileRequired: true,
        profileReady: false,
        profileDeferred: onboarding.deferred(a, selected.selectedIdentity),
        missingFields: onboarding.missingFields(a, selected.selectedIdentity),
        persistentEnabled: false,
      };
    }
    return { ...route, sessionToken: built.token, expiresAt: built.record.expiresAt, sessionExpiresAt: built.record.expiresAt, contextExpiresAt: null };
  });
  if (result.error) { const e = rules.error(result.error.code); e.retryAfterSeconds = result.error.retryAfterSeconds; throw e; }
  return result;
}
async function logout(db, event, wxContext) {
  if (event.sessionToken !== undefined) {
    let initial;
    try { initial = await tokenRecord(db, event.sessionToken, 'session'); }
    catch (e) {
      if (e.code === 'UNAUTHORIZED' && session.isValidTokenFormat(event.sessionToken)) return { contractRevision: '2.1', revoked: true };
      throw e;
    }
    return db.runTransaction(async (tx) => {
      const row = await rules.readDoc(tx, 'account_sessions', initial._id);
      if (!row) throw rules.error('UNAUTHORIZED');
      const currentAccount = await rules.readDoc(tx, 'accounts', row.accountId);
      if (onboarding.isR4(currentAccount) && row.identityScope === null) {
        const wx = trusted(wxContext, true);
        if (row.transportOpenId !== wx.transportOpenId || row.appId !== wx.appId || row.environmentId !== wx.environmentId) throw rules.error('UNAUTHORIZED');
        if (row.revokedAt) return { contractRevision: '2.1', revoked: true };
        const verified = await source(tx, row._id, wx);
        onboarding.assertSession(verified.account, verified.record, true);
      }
      const grant = row.grantId && await rules.readDoc(tx, 'account_device_grants', row.grantId);
      if (grant) await revokeGrant(tx, grant, 'logout');
      else {
        await tx.collection('account_sessions').doc(row._id).update({ data: { revokedAt: row.revokedAt || Date.now() } });
        for (const id of row.contextIds || []) {
          const c = await rules.readDoc(tx, 'account_sessions', id);
          if (c && c.sourceSessionId === row._id) await tx.collection('account_sessions').doc(id).update({ data: { revokedAt: Date.now() } });
        }
      }
      const a = await rules.readDoc(tx, 'accounts', row.accountId);
      if (a) await barrier(tx, a);
      return { contractRevision: '2.1', revoked: true };
    });
  }
  let wx; try { wx = trusted(wxContext, false); } catch (_) { throw rules.error('DEVICE_REVOKE_FAILED'); }
  const result = await db.runTransaction(async (tx) => {
    const limited = await sourceLimit(tx, wx, Date.now());
    if (limited) return { error: limited };
    const grant = await rules.readDoc(tx, 'account_device_grants', event.grantId);
    if (!grant || grant.appId !== wx.appId || grant.environmentId !== wx.environmentId || !matches('revoke', event.revokeSecret, grant.revokeSecretHash)) return { error: { code: 'DEVICE_REVOKE_FAILED' } };
    await revokeGrant(tx, grant, 'logout');
    // Revoke-only outbox never loads the old account/profile/entitlement. The
    // grant registry is the serialization barrier for all derived tokens.
    return { contractRevision: '2.1', revoked: true };
  });
  if (result.error) { const e = rules.error(result.error.code); e.retryAfterSeconds = result.error.retryAfterSeconds; throw e; }
  return result;
}
async function switchIdentity(db, event, wxContext) {
  const wx = trusted(wxContext, true);
  const initial = await tokenRecord(db, event.sessionToken, 'session');
  await legacyBridge.assertNoConflict(db, rules, initial.accountId, wx.transportOpenId);
  return db.runTransaction(async (tx) => {
    const { record, account } = await source(tx, initial._id, wx);
    session.assertRegistrationComplete(account);
    // source() tolerates missing source fields on legacy records. switchIdentity
    // must fail closed because an unchanged source is part of its authorization.
    if (!record.transportOpenId || !record.appId || !record.environmentId ||
        record.transportOpenId !== wx.transportOpenId || record.appId !== wx.appId || record.environmentId !== wx.environmentId) {
      throw rules.error('UNAUTHORIZED');
    }
    onboarding.assertSession(account, record);
    const grant = record.grantId && await rules.readDoc(tx, 'account_device_grants', record.grantId);
    if (record.grantId && (!grant || grant.accountId !== account._id || !activeGrant(grant, account, wx) || !await eligible(tx, grant, account._id))) {
      throw rules.error('DEVICE_GRANT_REVOKED');
    }
    const selected = await choice(db, account, event.identity);
    const { member, entitlement } = await recheckChoice(tx, selected, account._id);
    const now = Date.now(), nextVersion = rules.version(account.authVersion) + 1;
    const r4Flow = onboarding.isR4(account) || record.contractRevision === onboarding.REVISION;
    const previousOnboarding = account.onboarding || (r4Flow ? onboarding.freshOnboarding() : null);
    const nextOnboarding = previousOnboarding ? { ...previousOnboarding, selectedIdentity: event.identity, version: rules.version(previousOnboarding.version) + 1 } : null;
    const refreshed = { ...account, authVersion: nextVersion, lastIdentity: event.identity, ...(nextOnboarding ? { onboarding: nextOnboarding } : {}) };
    const profilePending = r4Flow && !onboarding.completed(account, event.identity, member || entitlement) &&
      !onboarding.deferred(account, event.identity);
    await legacyBridge.sync(tx, rules, legacyBridge.targetFor(account, {
      selectedIdentity: event.identity,
      routeState: selected.routeState,
      member: member,
      entitlement: entitlement,
      openid: record.transportOpenId,
      profileVersion: rules.version(account.personalProfileVersion),
      now: now,
    }));
    const activeGrantId = record.grantId;
    const identityResume = profilePending
      ? { state: 'profilePending', grantId: grant ? grant._id : null, selectedIdentity: event.identity }
      : grant
        ? { state: 'synchronized', grantId: grant._id, selectedIdentity: event.identity }
        : { state: 'reissueRequired', grantId: null, selectedIdentity: event.identity };
    const built = session.buildSessionRecord({ accountId: account._id, authVersion: nextVersion, securityVersion: rules.version(account.securityVersion), transportOpenId: record.transportOpenId,
      appId: record.appId, environmentId: record.environmentId, identityScope: session.identityScope(account, { ...selected, member, entitlement }),
      grantId: activeGrantId, fullAuthenticatedAt: record.fullAuthenticatedAt, now, contractRevision: onboarding.isR4(account) ? onboarding.REVISION : undefined });
    built.record.identityScope = require('./context-refresh').normalize(built.record.identityScope);
    built.record.fullAuthenticatedAt = record.fullAuthenticatedAt;
    if (r4Flow) built.record.contractRevision = onboarding.REVISION;
    if (profilePending) built.record.r4ProfileRequired = true;
    built.record.restoredFromGrant = record.restoredFromGrant === true;
    const sessionId = newId('sess_'), contextId = newId('ctx_');
    built.record.contextIds = profilePending ? [] : [contextId];
    built.record.sourceSessionId = record.sourceSessionId || record._id;
    const context = profilePending ? null : rules.buildContextRecord({ accountId: account._id, authVersion: nextVersion, securityVersion: rules.version(account.securityVersion), now,
      identity: selected.routeState === 'ready' ? event.identity : 'account', tenantId: member ? member.tenantId : entitlement ? entitlement.tenantId : null,
      memberId: member && String(member.memberId || member._id), role: member ? member.role : entitlement ? 'admin' : null,
      membershipVersion: member && rules.version(member.version), entitlementVersion: entitlement && rules.version(entitlement.version), grantId: activeGrantId, sourceSessionId: sessionId });
    if (context) Object.assign(context.record, { identityScope: built.record.identityScope, transportOpenId: record.transportOpenId, appId: record.appId || '', environmentId: record.environmentId || '' });
    await uniqueSet(tx, 'account_sessions', sessionId, built.record);
    if (!profilePending) await uniqueSet(tx, 'account_sessions', contextId, context.record);
    await tx.collection('account_sessions').doc(record._id).update({ data: { revokedAt: now } });
    await tx.collection('accounts').doc(account._id).update({ data: { authVersion: nextVersion, lastIdentity: event.identity, ...(nextOnboarding ? { onboarding: nextOnboarding } : {}), deviceRevision: rules.version(account.deviceRevision) + 1 } });
    if (grant) await tx.collection('account_device_grants').doc(grant._id).update({ data: { identityScope: built.record.identityScope, selectedIdentity: event.identity, selectedMemberId: member ? String(member.memberId || member._id) : null,
      membershipVersion: member ? rules.version(member.version) : null, membershipDocId: member ? member._id : null, entitlementId: entitlement ? entitlement._id : null, entitlementVersion: entitlement ? rules.version(entitlement.version) : null,
      sessionIds: [...(grant.sessionIds || []), sessionId, ...(profilePending ? [] : [contextId])] } });
    const settings = context && context.record.tenantId && await rules.readDoc(tx, 'tenant_settings', context.record.tenantId);
    if (profilePending) return { ...routeResult(refreshed, selected), contractRevision: onboarding.REVISION, selectedIdentity: event.identity, nextStep: event.identity === 'user' ? 'customerProfile' : 'ownerProfile',
      onboardingVersion: nextOnboarding.version, personalProfileVersion: rules.version(account.personalProfileVersion), sessionToken: built.token, serverNowMs: now,
      expiresAt: built.record.expiresAt, sessionExpiresAt: built.record.expiresAt, contextExpiresAt: null, contextToken: null,
      tenant: null, tenantDisplayName: null, r4ProfileRequired: true, profileReady: false,
      profileDeferred: onboarding.deferred(account, event.identity),
      missingFields: onboarding.missingFields(account, event.identity), persistentEnabled: false, identityResume };
    const r4State = r4Flow ? { contractRevision: onboarding.REVISION, selectedIdentity: event.identity, onboardingVersion: nextOnboarding.version,
      nextStep: selected.routeState === 'ready' ? 'ready' : event.identity === 'user' ? 'bindAgent' : 'activateOwner', serverNowMs: now } : {};
    return { ...routeResult(refreshed, selected), ...r4State, sessionToken: built.token, expiresAt: built.record.expiresAt, sessionExpiresAt: built.record.expiresAt, contextExpiresAt: context.record.expiresAt, contextToken: context.token,
      identity: context.record.identity, role: context.record.role, tenant: context.record.tenantId ? { tenantId: context.record.tenantId, memberId: context.record.memberId } : null,
      tenantDisplayName: rules.tenantDisplayName(settings, context.record.tenantId), contextVersion: nextVersion,
      needsBinding: selected.routeState === 'needsBinding', needsActivation: selected.routeState === 'needsActivation', identityResume };
  });
}
module.exports = { digest, matches, trusted, tokenRecord, source, sourceLimit, activeGrant, revokeGrant, barrier, uniqueSet, eligibilitySource, choice, recheckChoice, routeResult, enable, resume, logout, switchIdentity };
