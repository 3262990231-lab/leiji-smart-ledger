'use strict';
// AE-ID-01..10: isolated in-memory backend contract checks. No cloud/SDK/device claims.
const path = require('path');
const crypto = require('crypto');
const h = require('../jade-v2-1/run-membership-sync');
const auth = require(path.join(h.ROOT, 'cloudfunctions/authAccount'));
const grantLib = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/device-grant'));
const session = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/session'));

const { db, mock, rules, check, account, key, setWX, setTime, snapshot } = h;
const NOW = Date.parse('2026-10-30T12:00:00+08:00');
const DAY = 86400000;
const TRUSTED_A = { OPENID: 'ae-b01-source-a', APPID: 'ae-b01-app', ENV: 'ae-b01-env' };
const ACCOUNT_A = 'v21test:ae-b01:account-a';
const ACCOUNT_B = 'v21test:ae-b01:account-b';
const TENANT_A = 'v21test:ae-b01:tenant-a';
const TENANT_B = 'v21test:ae-b01:tenant-b';
const SNAPSHOT_COLLECTIONS = [
  'users',
  'accounts',
  'tenant_memberships',
  'owner_entitlements',
  'account_sessions',
  'account_device_grants',
  'tenant_settings',
  'request_keys',
  'account_credentials',
];

const snap = (names = SNAPSHOT_COLLECTIONS) => snapshot(names);
const sha256 = value => crypto.createHash('sha256').update(String(value)).digest('hex');
const token32 = label => crypto.createHash('sha256').update('ae-b01:' + label).digest('hex');
const call = (action, fields = {}) => auth.main({ schemaVersion: 2, action, ...fields });
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function onboardingState(selectedIdentity, userComplete, ownerComplete) {
  return {
    version: 1,
    selectedIdentity,
    user: {
      profileCompletedAt: userComplete ? NOW : null,
      serviceDraft: { shopName: '客户门店', shopAddress: '测试地址', contactPhone: '' },
    },
    owner: {
      profileCompletedAt: ownerComplete ? NOW : null,
      agentDraft: { tenantDisplayName: '测试代理' },
    },
  };
}

function makeAccount(id, selectedIdentity, options, extra = {}) {
  const r4 = options.r4 !== false;
  return account(id, {
    initialIdentity: 'user',
    lastIdentity: selectedIdentity,
    deviceRevision: 1,
    personalProfile: { displayName: '测试本人', contactPhone: '' },
    personalProfileVersion: 1,
    preferences: { theme: 'light', version: 1 },
    ...(r4 ? {
      onboardingRevision: 1,
      onboarding: onboardingState(selectedIdentity, options.userComplete !== false, options.ownerComplete !== false),
    } : {}),
    ...extra,
  });
}

function addDevice(seed, spec) {
  const sessionId = spec.sessionId;
  const selected = spec.identity || 'user';
  const member = selected === 'user' ? spec.member : null;
  const entitlement = selected === 'owner' ? spec.entitlement : null;
  const scope = session.identityScope(spec.account, {
    selectedIdentity: selected,
    routeState: 'ready',
    member,
    entitlement,
  });
  const built = session.buildSessionRecord({
    accountId: spec.account._id,
    authVersion: spec.account.authVersion,
    securityVersion: spec.account.securityVersion,
    transportOpenId: spec.source.OPENID,
    appId: spec.source.APPID,
    environmentId: spec.source.ENV,
    identityScope: scope,
    fullAuthenticatedAt: spec.fullAuthenticatedAt == null ? NOW : spec.fullAuthenticatedAt,
    contractRevision: spec.r4 ? '2.1-r4' : undefined,
    grantId: spec.grant === false ? null : spec.grantId,
    now: NOW,
  });
  built.record._id = sessionId;
  if (spec.sessionSourceOverrides) {
    if (Object.prototype.hasOwnProperty.call(spec.sessionSourceOverrides, 'transportOpenId')) {
      built.record.transportOpenId = spec.sessionSourceOverrides.transportOpenId;
    }
    if (Object.prototype.hasOwnProperty.call(spec.sessionSourceOverrides, 'appId')) {
      built.record.appId = spec.sessionSourceOverrides.appId;
    }
    if (Object.prototype.hasOwnProperty.call(spec.sessionSourceOverrides, 'environmentId')) {
      built.record.environmentId = spec.sessionSourceOverrides.environmentId;
    }
  }
  seed.account_sessions.push(built.record);
  if (spec.grant === false) return { token: built.token, sessionId, record: built.record, grant: null };

  const deviceToken = token32(spec.grantId + ':resume');
  const revokeSecret = token32(spec.grantId + ':revoke');
  const grant = {
    _id: spec.grantId,
    grantId: spec.grantId,
    accountId: spec.account._id,
    tokenHash: grantLib.digest('resume', deviceToken),
    revokeSecretHash: grantLib.digest('revoke', revokeSecret),
    transportOpenId: spec.source.OPENID,
    appId: spec.source.APPID,
    environmentId: spec.source.ENV,
    securityVersion: rules.version(spec.account.securityVersion),
    selectedIdentity: selected,
    identityScope: scope,
    selectedMemberId: member ? String(member.memberId || member._id) : null,
    membershipVersion: member ? rules.version(member.version) : null,
    membershipDocId: member ? member._id : null,
    entitlementVersion: entitlement ? rules.version(entitlement.version) : null,
    entitlementId: entitlement ? entitlement._id : null,
    status: 'active',
    createdAt: NOW,
    activationDeadlineAt: NOW + DAY,
    firstUsedAt: NOW,
    lastUsedAt: NOW,
    revokedAt: null,
    revokeReason: null,
    sourceSessionId: sessionId,
    sessionIds: [sessionId],
  };
  seed.account_device_grants.push(grant);
  return { token: built.token, sessionId, record: built.record, grant, deviceToken, revokeSecret };
}

function fixture(options = {}) {
  const r4 = options.r4 !== false;
  const source = options.source || TRUSTED_A;
  const tenantId = options.tenantId || TENANT_A;
  const acc = makeAccount(options.accountId || ACCOUNT_A, options.selectedIdentity || 'user', { ...options, r4 }, options.accountExtra);
  const member = {
    _id: 'v21test:ae-b01:member-a',
    memberId: 'v21test:ae-b01:member-a',
    accountId: acc._id,
    tenantId,
    role: 'user',
    isActive: true,
    version: 1,
  };
  const entitlement = {
    _id: 'v21test:ae-b01:owner-a',
    accountId: acc._id,
    tenantId,
    state: 'active',
    version: 1,
  };
  const seed = {
    users: [],
    accounts: [acc],
    tenant_memberships: [member],
    owner_entitlements: options.ownerEntitlement === false ? [] : [entitlement],
    account_sessions: [],
    account_device_grants: [],
    tenant_settings: [{ _id: tenantId, tenantDisplayName: '测试代理', version: 1 }],
    request_keys: [],
    account_credentials: [],
  };
  const current = addDevice(seed, {
    account: acc,
    source,
    r4,
    sessionId: options.sessionId || 'v21test:ae-b01:session-a',
    grantId: options.grantId || 'grant_ae_b01_a',
    grant: options.linkGrant !== false,
    identity: options.selectedIdentity || 'user',
    member,
    entitlement,
    fullAuthenticatedAt: options.fullAuthenticatedAt,
    sessionSourceOverrides: options.sessionSourceOverrides,
  });

  if (options.ambiguousUserMembers) {
    seed.tenant_memberships.push({
      _id: 'v21test:ae-b01:member-a-second',
      memberId: 'v21test:ae-b01:member-a-second',
      accountId: acc._id,
      tenantId,
      role: 'user',
      isActive: true,
      version: 1,
    });
  }

  if (options.oldGrant) {
    const old = addDevice(seed, {
      account: acc,
      source,
      r4,
      sessionId: 'v21test:ae-b01:old-session',
      grantId: 'grant_ae_b01_old_local',
      identity: 'user',
      member,
      entitlement,
    });
    current.oldGrant = old.grant;
  }

  if (options.secondDevice) {
    const second = addDevice(seed, {
      account: acc,
      source,
      r4,
      sessionId: 'v21test:ae-b01:session-b',
      grantId: 'grant_ae_b01_b',
      identity: 'user',
      member,
      entitlement,
    });
    current.secondDevice = second;
  }

  if (options.secondAccount) {
    const other = makeAccount(ACCOUNT_B, 'user', { r4: false });
    const otherMember = {
      _id: 'v21test:ae-b01:member-b',
      memberId: 'v21test:ae-b01:member-b',
      accountId: other._id,
      tenantId: TENANT_B,
      role: 'user',
      isActive: true,
      version: 1,
    };
    seed.accounts.push(other);
    seed.tenant_memberships.push(otherMember);
    seed.tenant_settings.push({ _id: TENANT_B, tenantDisplayName: '其他代理', version: 1 });
    const otherDevice = addDevice(seed, {
      account: other,
      source,
      r4: false,
      sessionId: 'v21test:ae-b01:session-other',
      grantId: 'grant_ae_b01_other',
      identity: 'user',
      member: otherMember,
      entitlement: null,
    });
    current.otherAccount = other;
    current.otherDevice = otherDevice;
  }

  if (options.wechatCredential) {
    const credentialId = 'cred_wechat_' + sha256(source.OPENID).slice(0, 32);
    seed.account_credentials.push({
      _id: credentialId,
      credentialId,
      accountId: acc._id,
      kind: 'wechat',
      wechatOpenId: source.OPENID,
      verifiedAt: NOW,
    });
  }

  mock.reset(seed);
  setTime(NOW);
  setWX(options.runtime || source);
  return { seed, account: acc, member, entitlement, source, ...current };
}

function switchIdentity(f, identity = 'owner', label = 'switch') {
  return call('switchIdentity', {
    sessionToken: f.token,
    identity,
    clientRequestId: key('ae-b01-' + label + '-' + crypto.randomBytes(6).toString('hex')),
  });
}

function assertResume(result, state, grantId, selectedIdentity) {
  const resume = result.data && result.data.identityResume;
  check(!!resume, 'IDENTITY_RESUME_MISSING');
  check(resume.state === state, 'IDENTITY_RESUME_STATE:' + resume.state);
  check(resume.grantId === grantId, 'IDENTITY_RESUME_GRANT_ID');
  check(resume.selectedIdentity === selectedIdentity, 'IDENTITY_RESUME_IDENTITY');
}

function logAeId07Probe(label, result, before) {
  const zeroWrite = snap() === before;
  const identityResumePresent = !!(result && result.data && result.data.identityResume);
  console.log(
    'AE-ID-07 PROBE ' + label +
    ' code=' + String(result && result.code) +
    ' zeroWrite=' + zeroWrite +
    ' identityResume=' + identityResumePresent
  );
  return { zeroWrite, identityResumePresent };
}

async function run() {
  let pass = 0;
  let fail = 0;
  const cases = new Set();

  async function test(id, fn) {
    cases.add(id);
    try {
      await fn();
      pass++;
      console.log(id + ' PASS');
    } catch (error) {
      fail++;
      console.log(id + ' FAIL ' + String(error && error.message || error));
    }
  }

  await test('AE-ID-01', async () => {
    const f = fixture({ linkGrant: true });
    const r = await switchIdentity(f, 'owner', 'sync');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'synchronized', 'grant_ae_b01_a', 'owner');
    const storedAccount = mock.snapshot('accounts').find(row => row._id === f.account._id);
    const storedGrant = mock.snapshot('account_device_grants').find(row => row._id === 'grant_ae_b01_a');
    check(storedAccount.lastIdentity === 'owner', 'ACCOUNT_LAST_IDENTITY');
    check(storedAccount.onboarding.selectedIdentity === 'owner' && storedAccount.onboarding.version === 2, 'ONBOARDING_SYNC');
    check(storedGrant.selectedIdentity === 'owner' && storedGrant.entitlementId === f.entitlement._id, 'GRANT_SYNC');
    check(mock.snapshot('account_device_grants').length === 1, 'NEW_GRANT_CREATED');
    const newSession = mock.snapshot('account_sessions').find(row => row.tokenHash === session.hashToken(r.data.sessionToken));
    check(newSession && newSession.grantId === 'grant_ae_b01_a', 'CURRENT_SESSION_GRANT');
  });

  await test('AE-ID-02', async () => {
    const f = fixture({ linkGrant: false, oldGrant: true });
    const oldBefore = JSON.stringify(mock.snapshot('account_device_grants').find(row => row._id === f.oldGrant._id));
    const grantCount = mock.snapshot('account_device_grants').length;
    const r = await switchIdentity(f, 'owner', 'reissue');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'reissueRequired', null, 'owner');
    check(mock.snapshot('account_device_grants').length === grantCount, 'GRANT_COUNT_CHANGED');
    check(JSON.stringify(mock.snapshot('account_device_grants').find(row => row._id === f.oldGrant._id)) === oldBefore, 'OLD_GRANT_CHANGED');
    const newSession = mock.snapshot('account_sessions').find(row => row.tokenHash === session.hashToken(r.data.sessionToken));
    check(newSession && newSession.grantId === null, 'REISSUE_SIGNED_GRANT');
  });

  await test('AE-ID-03', async () => {
    const f = fixture({ selectedIdentity: 'owner', userComplete: false, ownerComplete: true });
    const r = await switchIdentity(f, 'user', 'user-profile-pending');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'profilePending', null, 'user');
    check(r.data.nextStep === 'customerProfile' && r.data.contextToken === undefined, 'CUSTOMER_PROFILE_ROUTE');
    check(mock.snapshot('account_device_grants').find(row => row._id === 'grant_ae_b01_a').status === 'revoked', 'CURRENT_GRANT_NOT_REVOKED');
  });

  await test('AE-ID-04', async () => {
    for (const collection of ['accounts', 'account_device_grants']) {
      const f = fixture({ linkGrant: true });
      const before = snap();
      h.failNext(collection);
      const r = await switchIdentity(f, 'owner', 'rollback-' + collection);
      check(r.code === 'RETRYABLE', 'ROLLBACK_CODE:' + collection + ':' + r.code);
      check(snap() === before, 'ROLLBACK_WRITE:' + collection);
    }
    const f = fixture({ linkGrant: true });
    const success = await switchIdentity(f, 'owner', 'rollback-success');
    check(success.code === 0, 'SUCCESS_AFTER_ROLLBACK');
    assertResume(success, 'synchronized', 'grant_ae_b01_a', 'owner');
    console.log('AE-ID-04 LOCAL_STORAGE_MARKER DEFERRED_TO_A01');
  });

  await test('AE-ID-05', async () => {
    const f = fixture({ linkGrant: true });
    const first = await switchIdentity(f, 'owner', 'unknown-result');
    check(first.code === 0, 'FIRST_CODE:' + first.code);
    assertResume(first, 'synchronized', 'grant_ae_b01_a', 'owner');
    const afterCommit = snap();
    const retry = await switchIdentity(f, 'owner', 'unknown-result-retry');
    check(retry.code !== 0, 'REVOKED_SESSION_RETRY_SUCCEEDED');
    check(snap() === afterCommit, 'RETRY_WROTE_STATE');
    console.log('AE-ID-05 FRONTEND_NO_AUTO_REPLAY DEFERRED_TO_A01');
  });

  await test('AE-ID-06', async () => {
    const f = fixture({ linkGrant: true, secondAccount: true });
    const otherAccountBefore = JSON.stringify(mock.snapshot('accounts').find(row => row._id === ACCOUNT_B));
    const otherGrantBefore = JSON.stringify(mock.snapshot('account_device_grants').find(row => row._id === 'grant_ae_b01_other'));
    const r = await switchIdentity(f, 'owner', 'cross-account');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'synchronized', 'grant_ae_b01_a', 'owner');
    check(JSON.stringify(mock.snapshot('accounts').find(row => row._id === ACCOUNT_B)) === otherAccountBefore, 'OTHER_ACCOUNT_CHANGED');
    check(JSON.stringify(mock.snapshot('account_device_grants').find(row => row._id === 'grant_ae_b01_other')) === otherGrantBefore, 'OTHER_ACCOUNT_GRANT_CHANGED');
  });

  await test('AE-ID-07', async () => {
    const failures = [];
    const verify = (condition, label) => {
      if (!condition) failures.push(label);
    };
    for (const r4 of [true, false]) {
      for (const field of ['OPENID', 'APPID', 'ENV']) {
        const f = fixture({ r4, linkGrant: true });
        setWX({ ...f.source, [field]: 'different-' + field });
        const before = snap();
        const r = await switchIdentity(f, 'owner', 'source-' + r4 + '-' + field);
        const probe = logAeId07Probe('unambiguous-r4-' + r4 + '-' + field, r, before);
        verify(r.code === 'UNAUTHORIZED', 'SOURCE_CODE:' + r4 + ':' + field + ':' + r.code);
        verify(probe.zeroWrite, 'SOURCE_WRITE:' + r4 + ':' + field);
        verify(!probe.identityResumePresent, 'SOURCE_RESUME:' + r4 + ':' + field);
      }
    }
    for (const r4 of [true, false]) {
      for (const field of ['OPENID', 'APPID', 'ENV']) {
        const f = fixture({ r4, selectedIdentity: 'owner', linkGrant: true, ambiguousUserMembers: true });
        setWX({ ...f.source, [field]: 'ambiguous-' + field });
        const before = snap();
        const r = await switchIdentity(f, 'user', 'ambiguous-' + r4 + '-' + field);
        const probe = logAeId07Probe('ambiguous-r4-' + r4 + '-' + field, r, before);
        verify(r.code === 'UNAUTHORIZED', 'AMBIGUOUS_SOURCE_CODE:' + r4 + ':' + field + ':' + r.code);
        verify(probe.zeroWrite, 'AMBIGUOUS_SOURCE_WRITE:' + r4 + ':' + field);
        verify(!probe.identityResumePresent, 'AMBIGUOUS_SOURCE_RESUME:' + r4 + ':' + field);
      }
    }
    for (const missing of ['transportOpenId', 'appId', 'environmentId']) {
      const f = fixture({ r4: false, linkGrant: true, sessionSourceOverrides: { [missing]: '' } });
      const before = snap();
      const r = await switchIdentity(f, 'owner', 'missing-' + missing);
      const probe = logAeId07Probe('missing-' + missing, r, before);
      verify(r.code === 'UNAUTHORIZED', 'MISSING_SOURCE:' + missing + ':' + r.code);
      verify(probe.zeroWrite, 'MISSING_SOURCE_WRITE:' + missing);
      verify(!probe.identityResumePresent, 'MISSING_SOURCE_RESUME:' + missing);
    }
    for (const variant of ['revoked', 'deleted', 'missing']) {
      const f = fixture({
        selectedIdentity: 'owner',
        ownerComplete: true,
        linkGrant: true,
        ownerEntitlement: variant !== 'missing',
      });
      if (variant === 'revoked') {
        await db.collection('owner_entitlements').doc(f.entitlement._id).update({ data: { state: 'revoked' } });
      }
      if (variant === 'deleted') {
        await db.collection('owner_entitlements').doc(f.entitlement._id).update({ data: { deleted: true } });
      }
      const before = snap();
      const r = await switchIdentity(f, 'owner', 'owner-entitlement-' + variant);
      const probe = logAeId07Probe('owner-entitlement-' + variant, r, before);
      verify(r.code === 'DEVICE_GRANT_REVOKED', 'OWNER_ENTITLEMENT_CODE:' + variant + ':' + r.code);
      verify(probe.zeroWrite, 'OWNER_ENTITLEMENT_WRITE:' + variant);
      verify(!probe.identityResumePresent, 'OWNER_ENTITLEMENT_RESUME:' + variant);
    }
    const normal = fixture({ selectedIdentity: 'user', ownerComplete: true, linkGrant: false, ownerEntitlement: false });
    const normalBefore = snap();
    const r = await switchIdentity(normal, 'owner', 'never-qualified-owner');
    const probe = logAeId07Probe('never-qualified-owner', r, normalBefore);
    verify(r.code === 0, 'NEVER_QUALIFIED_CODE:' + r.code);
    verify(!!r.data && r.data.nextStep === 'activateOwner' && r.data.identity === 'account' && r.data.role === null && r.data.tenant === null, 'NEVER_QUALIFIED_ROUTE');
    try { assertResume(r, 'reissueRequired', null, 'owner'); } catch (error) { failures.push(error.message); }
    verify(mock.snapshot('owner_entitlements').length === 0, 'NEVER_QUALIFIED_ENTITLEMENT_WRITTEN');
    verify(probe.identityResumePresent === true, 'NEVER_QUALIFIED_SUCCESS_RESUME');
    check(failures.length === 0, failures.join('|'));
  });

  await test('AE-ID-08', async () => {
    const f = fixture({ linkGrant: true, secondDevice: true });
    const secondGrantBefore = JSON.stringify(mock.snapshot('account_device_grants').find(row => row._id === 'grant_ae_b01_b'));
    const r = await switchIdentity(f, 'owner', 'two-device');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'synchronized', 'grant_ae_b01_a', 'owner');
    check(JSON.stringify(mock.snapshot('account_device_grants').find(row => row._id === 'grant_ae_b01_b')) === secondGrantBefore, 'SECOND_DEVICE_GRANT_CHANGED');
    const secondSession = mock.snapshot('account_sessions').find(row => row._id === 'v21test:ae-b01:session-b');
    const currentAccount = mock.snapshot('accounts').find(row => row._id === f.account._id);
    check(secondSession.authVersion !== currentAccount.authVersion, 'SECOND_DEVICE_SESSION_NOT_INVALIDATED');
  });

  await test('AE-ID-09', async () => {
    const f = fixture({ linkGrant: false, fullAuthenticatedAt: NOW - 600000 });
    const r = await switchIdentity(f, 'owner', 'full-auth-window');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'reissueRequired', null, 'owner');
    const newSession = mock.snapshot('account_sessions').find(row => row.tokenHash === session.hashToken(r.data.sessionToken));
    check(newSession.fullAuthenticatedAt === NOW - 600000, 'FULL_AUTH_EXTENDED');
    check(newSession.grantId === null && mock.snapshot('account_device_grants').length === 0, 'WINDOW_SIGNED_GRANT');
  });

  await test('AE-ID-10', async () => {
    const f = fixture({ ownerComplete: false, userComplete: true, wechatCredential: true });
    const r = await switchIdentity(f, 'owner', 'owner-profile-pending');
    check(r.code === 0, 'SWITCH_CODE:' + r.code);
    assertResume(r, 'profilePending', null, 'owner');
    check(r.data.nextStep === 'ownerProfile' && r.data.contextToken === undefined, 'OWNER_PROFILE_ROUTE');
    check(mock.snapshot('accounts').find(row => row._id === f.account._id).lastIdentity === 'owner', 'LAST_IDENTITY_NOT_OWNER');
    const login = await call('wechatLogin');
    check(login.code === 0 && login.data.nextIdentity === 'owner' && login.data.routeState === 'needsActivation', 'NEW_DEVICE_LAST_IDENTITY');
    check(login.data.contextExpiresAt === null && !login.data.contextToken, 'NEW_DEVICE_BUSINESS_CONTEXT');
  });

  const required = Array.from({ length: 10 }, (_, i) => 'AE-ID-' + String(i + 1).padStart(2, '0'));
  const missing = required.filter(id => !cases.has(id));
  if (missing.length) {
    fail++;
    console.log('CASE_COVERAGE FAIL missing=' + missing.join(','));
  }
  console.log(`PASS=${pass} FAIL=${fail} CASES=${cases.size}/10 MOCK_ONLY; cloud/SDK/device/C-review NOT_RUN`);
  process.exitCode = fail ? 1 : 0;
}

run().catch(error => {
  console.error('RUNNER_FAILURE ' + String(error && error.message || error));
  process.exitCode = 1;
});
