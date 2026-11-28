'use strict';
const rules = require('./context-v2');
const session = require('./session');
const REVISION = '2.1-r5';
const identities = ['user', 'owner'];
const validVersion = n => Number.isSafeInteger(n) && n > 0;
const isR4 = a => !!a && a.onboardingRevision === 1;
function annotateStage(error, stage) {
  if (error && !error.statCode) {
    const raw = error.errCode != null ? error.errCode : error.code;
    const suffix = typeof raw === 'number' && Number.isFinite(raw) ? String(raw)
      : typeof raw === 'string' && /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(raw) ? raw.toUpperCase() : '';
    error.statCode = stage + (suffix ? '_' + suffix : '');
  }
  return error;
}
function replaceData(record, patch) {
  const data = { ...(record || {}), ...(patch || {}) };
  delete data._id;
  delete data._openid;
  return data;
}
function freshOnboarding() {
  return { version: 1, selectedIdentity: null,
    user: { profileCompletedAt: null, profileDeferredAt: null, serviceDraft: { shopName: '', shopAddress: '', contactPhone: '' } },
    owner: { profileCompletedAt: null, profileDeferredAt: null, agentDraft: { tenantDisplayName: '' } } };
}
function selectedIdentity(a) {
  return isR4(a) ? a.onboarding && a.onboarding.selectedIdentity : a.onboarding && a.onboarding.selectedIdentity || a.lastIdentity || a.initialIdentity || null;
}
function completed(a, identity, qualified) {
  const at = a.onboarding && a.onboarding[identity] && a.onboarding[identity].profileCompletedAt;
  return Number.isSafeInteger(at) && at > 0 || !isR4(a) && !!qualified;
}
function deferred(a, identity) {
  const at = a && a.onboarding && a.onboarding[identity] && a.onboarding[identity].profileDeferredAt;
  return Number.isSafeInteger(at) && at > 0;
}
function missingFields(a, identity) {
  const b = a && a.onboarding || freshOnboarding();
  const personal = a && a.personalProfile || { displayName: '', contactPhone: '' };
  const out = [];
  if (!String(personal.displayName || '').trim()) out.push('displayName');
  if (identity === 'user') {
    const draft = b.user && b.user.serviceDraft || {};
    if (!String(draft.shopName || '').trim()) out.push('shopName');
  } else if (identity === 'owner') {
    const draft = b.owner && b.owner.agentDraft || {};
    if (!String(draft.tenantDisplayName || '').trim()) out.push('tenantDisplayName');
  }
  return out;
}
function restrictChoice(a, choice) {
  if (!isR4(a)) return choice;
  if (selectedIdentity(a) === null) return { selectedIdentity: null, routeState: null, member: null, entitlement: null };
  if (!identities.includes(selectedIdentity(a))) throw rules.error('FORBIDDEN');
  if (!completed(a, choice.selectedIdentity, choice.member || choice.entitlement) && !deferred(a, choice.selectedIdentity)) return {
    selectedIdentity: choice.selectedIdentity, routeState: choice.selectedIdentity === 'user' ? 'needsBinding' : 'needsActivation', member: null, entitlement: null };
  return choice;
}
// This is a narrow, marked short-session exception, not a relaxed normalize().
function assertSession(a, r, allowUnselected = false) {
  if (!isR4(a)) return;
  if (!validVersion(a.authVersion) || !validVersion(a.securityVersion) || !validVersion(r.authVersion) || !validVersion(r.securityVersion) ||
      !a.onboarding || !validVersion(a.onboarding.version) || !validVersion(a.personalProfileVersion)) throw rules.error('UNAUTHORIZED');
  const selected = selectedIdentity(a);
  if (r.identityScope === null && (r.contractRevision === REVISION || r.contractRevision === '2.1-r4')) {
    if (selected !== null) throw rules.error('SESSION_CHANGED');
    if (allowUnselected && r.kind === 'session' && !r.grantId && !r.restoredFromGrant) return;
    throw rules.error('FORBIDDEN');
  }
  if (selected === null || !identities.includes(selected)) throw rules.error('FORBIDDEN');
  const scope = require('./context-refresh').normalize(r.identityScope);
  if (scope.selectedIdentity !== selected) throw rules.error('SESSION_CHANGED');
}
function assertContext(a, identity) {
  if (!isR4(a)) return;
  const selected = selectedIdentity(a);
  if (!identities.includes(selected) || identity && identity !== 'account' && identity !== selected ||
      !completed(a, selected, false) && !deferred(a, selected)) throw rules.error('FORBIDDEN');
}
function assertLegacySession(a, r) {
  assertSession(a, r); assertContext(a);
  if (r.r4ProfileRequired && !completed(a, r.identityScope && r.identityScope.selectedIdentity, false) &&
      !deferred(a, r.identityScope && r.identityScope.selectedIdentity)) throw rules.error('FORBIDDEN');
}
function baseChoice(identity) { return { selectedIdentity: identity, routeState: identity === 'user' ? 'needsBinding' : 'needsActivation', member: null, entitlement: null }; }
function exactObject(o, fields) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).length !== fields.length || fields.some(k => !Object.prototype.hasOwnProperty.call(o, k)) || Object.keys(o).some(k => !fields.includes(k))) throw rules.error('INVALID_PARAM');
}
function text(value, max, required) {
  if (typeof value !== 'string') throw rules.error('INVALID_PARAM');
  const s = value.trim();
  if (required && !s || Array.from(s).length > max) throw rules.error('INVALID_PARAM');
  return s;
}
async function load(db, event, wxContext) {
  const device = require('./device-grant'), wx = device.trusted(wxContext, true);
  const initial = await device.tokenRecord(db, event.sessionToken, 'session');
  return { initial, wx };
}
async function authenticate(tx, loaded, token) {
  const device = require('./device-grant');
  const { record, account } = await device.source(tx, loaded.initial._id, loaded.wx);
  if (record.tokenHash !== rules.hashToken(token) || record.accountId !== loaded.initial.accountId ||
      record.transportOpenId !== loaded.wx.transportOpenId || record.appId !== loaded.wx.appId || record.environmentId !== loaded.wx.environmentId) throw rules.error('UNAUTHORIZED');
  if (record.grantId) {
    const g = await rules.readDoc(tx, 'account_device_grants', record.grantId);
    if (!device.activeGrant(g, account, loaded.wx) || g.accountId !== account._id) throw rules.error('DEVICE_GRANT_REVOKED');
  }
  assertSession(account, record, true);
  // Unmarked/malformed null scopes are never onboarding authority.
  if (!isR4(account) || record.identityScope !== null) require('./context-refresh').normalize(record.identityScope);
  return { record, account };
}
async function discover(db, account) {
  const device = require('./device-grant');
  const source = await device.eligibilitySource(db, account);
  return {
    user: await device.choice(db, account, 'user', null, true, source),
    owner: await device.choice(db, account, 'owner', null, true, source),
  };
}
async function state(tx, a, choices) {
  const device = require('./device-grant'), b = a.onboarding || freshOnboarding();
  const selected = selectedIdentity(a) || (!isR4(a) ? choices.user.routeState === 'ready' ? 'user' : choices.owner.routeState === 'ready' ? 'owner' : null : null), info = {}, checked = {};
  for (const identity of identities) {
    checked[identity] = { ...choices[identity], ...await device.recheckChoice(tx, choices[identity], a._id) };
    const profileComplete = completed(a, identity, checked[identity].member || checked[identity].entitlement);
    info[identity] = { profileComplete, profileDeferred: !profileComplete && deferred(a, identity), missingFields: missingFields(a, identity),
      ...(identity === 'user' ? { serviceDraft: b.user && b.user.serviceDraft || freshOnboarding().user.serviceDraft }
        : { agentDraft: b.owner && b.owner.agentDraft || freshOnboarding().owner.agentDraft }) };
  }
  const choice = identities.includes(selected) ? checked[selected] : null;
  const complete = !!(choice && info[selected].profileComplete), isDeferred = !!(choice && info[selected].profileDeferred);
  const ready = complete && choice.routeState === 'ready';
  return { contractRevision: REVISION, selectedIdentity: selected, nextIdentity: selected,
    nextStep: !selected ? 'chooseIdentity' : !complete && !isDeferred ? selected === 'user' ? 'customerProfile' : 'ownerProfile'
      : choice && choice.routeState === 'ready' ? 'ready' : selected === 'user' ? 'bindAgent' : 'activateOwner',
    routeState: !selected ? null : ready ? 'ready' : selected === 'user' ? 'needsBinding' : 'needsActivation',
    personalProfile: a.personalProfile || { displayName: '', contactPhone: '' }, personalProfileVersion: rules.version(a.personalProfileVersion),
    onboardingVersion: rules.version(b.version), identities: info, profileReady: complete, profileDeferred: isDeferred,
    missingFields: selected ? info[selected].missingFields.slice() : [],
    identityProfile: !selected ? null : selected === 'user' ? b.user && b.user.serviceDraft || freshOnboarding().user.serviceDraft : b.owner && b.owner.agentDraft || freshOnboarding().owner.agentDraft };
}
async function get(db, event, wx) {
  const loaded = await load(db, event, wx), a = await rules.readDoc(db, 'accounts', loaded.initial.accountId);
  if (!a) throw rules.error('UNAUTHORIZED');
  const choices = await discover(db, a);
  return db.runTransaction(async tx => {
    const current = await authenticate(tx, loaded, event.sessionToken);
    const currentState = await state(tx, current.account, choices);
    if (!session.isRegistrationPending(current.account)) return currentState;
    return {
      ...currentState,
      selectedIdentity: null,
      nextIdentity: null,
      nextStep: 'registerAccount',
      routeState: null,
      identityProfile: null,
      registrationRevision: 1,
      registrationCompletedAt: null,
    };
  });
}
async function mutate(db, event, wx, complete) {
  if (!identities.includes(event.identity) || !rules.validRequestId(event.clientRequestId) || !validVersion(event.expectedOnboardingVersion) || complete && !validVersion(event.expectedPersonalVersion)) throw rules.error('INVALID_PARAM');
  if (!complete && event.profileMode !== undefined && !['fill', 'defer'].includes(event.profileMode)) throw rules.error('INVALID_PARAM');
  const profileMode = complete ? 'fill' : event.profileMode || 'fill';
  let personal, draft;
  if (complete) {
    exactObject(event.personalProfile, ['displayName', 'contactPhone']);
    personal = { displayName: text(event.personalProfile.displayName, 50, true), contactPhone: text(event.personalProfile.contactPhone, 11, false) };
    if (personal.contactPhone && !/^\d{11}$/.test(personal.contactPhone)) throw rules.error('INVALID_PARAM');
    const user = event.identity === 'user';
    exactObject(event.identityProfile, user ? ['shopName', 'shopAddress'] : ['tenantDisplayName']);
    draft = user ? { shopName: text(event.identityProfile.shopName, 30, true), shopAddress: text(event.identityProfile.shopAddress, 60, false), contactPhone: personal.contactPhone }
      : { tenantDisplayName: text(event.identityProfile.tenantDisplayName, 50, true) };
  }
  let loaded;
  try {
    loaded = await load(db, event, wx);
  } catch (error) {
    throw annotateStage(error, 'ONBOARDING_LOAD_FAILED');
  }
  const fastInitial = !complete && loaded.initial.contractRevision === REVISION && loaded.initial.identityScope === null;
  let choices = null;
  if (!fastInitial) {
    let account;
    try {
      account = await rules.readDoc(db, 'accounts', loaded.initial.accountId);
    } catch (error) {
      throw annotateStage(error, 'ONBOARDING_ACCOUNT_READ_FAILED');
    }
    if (!account) throw rules.error('UNAUTHORIZED');
    try {
      choices = await discover(db, account);
    } catch (error) {
      throw annotateStage(error, 'ONBOARDING_DISCOVER_FAILED');
    }
  }
  const action = complete ? 'completeIdentityProfile' : 'selectEntryIdentity';
  const key = rules.requestKey(loaded.initial.accountId, action, event.clientRequestId);
  const requestHash = rules.hashToken(rules.stable({ identity: event.identity, expectedOnboardingVersion: event.expectedOnboardingVersion, profileMode,
    ...(complete ? { expectedPersonalVersion: event.expectedPersonalVersion, personal, draft } : {}) }));
  let transactionStage = 'AUTH';
  try {
    return await db.runTransaction(async tx => {
    transactionStage = 'AUTH';
    const { account, record } = await authenticate(tx, loaded, event.sessionToken);
    session.assertRegistrationComplete(account);
    if (fastInitial && !isR4(account)) throw rules.error('RETRYABLE');
    transactionStage = 'REQUEST_KEY_READ';
    const old = await rules.readDoc(tx, 'request_keys', key);
    if (old) {
      if (old.requestHash !== requestHash || old.sourceSessionId !== record._id) throw rules.error('IDEMPOTENCY_CONFLICT');
      return old.resultData;
    }
    const b = account.onboarding || freshOnboarding();
    if (rules.version(b.version) !== event.expectedOnboardingVersion || complete && rules.version(account.personalProfileVersion) !== event.expectedPersonalVersion) throw rules.error('VERSION_CONFLICT');
    if (complete ? selectedIdentity(account) !== event.identity : selectedIdentity(account) !== null || !isR4(account)) throw rules.error('FORBIDDEN');
    const now = Date.now();
    const next = { ...b, version: event.expectedOnboardingVersion + 1, selectedIdentity: event.identity };
    const patch = { onboarding: next, lastIdentity: event.identity, updatedAt: now };
    if (complete) {
      if (event.identity === 'user' && completed(account, 'user', false)) draft = { ...draft, contactPhone: b.user.serviceDraft.contactPhone };
      next[event.identity] = { ...b[event.identity], profileCompletedAt: now, profileDeferredAt: null,
        ...(event.identity === 'user' ? { serviceDraft: draft } : { agentDraft: draft }) };
      patch.personalProfile = personal; patch.personalProfileVersion = event.expectedPersonalVersion + 1;
    } else {
      next[event.identity] = { ...b[event.identity], profileDeferredAt: profileMode === 'defer' ? now : null };
      const identityScope = require('./context-refresh').normalize(session.identityScope(account, baseChoice(event.identity)));
      transactionStage = 'SESSION_WRITE';
      await tx.collection('account_sessions').doc(record._id).set({ data: replaceData(record, { identityScope }) });
    }
    transactionStage = 'ACCOUNT_WRITE';
    await tx.collection('accounts').doc(account._id).update({ data: patch });
    const effectiveChoices = choices || { user: baseChoice('user'), owner: baseChoice('owner') };
    transactionStage = 'STATE_BUILD';
    const resultData = await state(tx, { ...account, ...patch }, effectiveChoices);
    transactionStage = 'REQUEST_KEY_WRITE';
    await tx.collection('request_keys').doc(key).set({ data: { action, accountId: account._id, sourceSessionId: record._id, requestHash, resultData, createdAt: now } });
    return resultData;
    });
  } catch (error) {
    throw annotateStage(error, 'ONBOARDING_TX_' + transactionStage + '_FAILED');
  }
}
async function securitySource(tx, loaded, token) {
  const current = await authenticate(tx, loaded, token);
  session.assertRegistrationComplete(current.account);
  if (isR4(current.account) && selectedIdentity(current.account) === null) throw rules.error('FORBIDDEN');
  return current;
}
module.exports = { load, securitySource, REVISION, freshOnboarding, selectedIdentity, isR4, completed, deferred, missingFields, restrictChoice, assertSession, assertContext, assertLegacySession,
  baseChoice, discover, state, get, select: (db, e, wx) => mutate(db, e, wx, false), complete: (db, e, wx) => mutate(db, e, wx, true) };
