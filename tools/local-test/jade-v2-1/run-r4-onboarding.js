'use strict';
// Imported fixture is a test runner in the same explicit write set, not a new harness.
const t = require('./run-r4-entry-auth');
const { h, auth, db, rules, mock, check, rows, key, call, snapshot, reset, newAccount, onboarding, WX, NOW, setWX, setTime } = t;
const select = (token, identity = 'user', version = 1, k = key()) => call('selectEntryIdentity', { sessionToken: token, identity, expectedOnboardingVersion: version, clientRequestId: k });
const personal = { displayName: '  测试名字😀  ', contactPhone: '13900000000' };
const userProfile = { shopName: ' 离线店名 ', shopAddress: '' };
const complete = (token, identity = 'user', pv = 1, ov = 2, k = key(), extra = {}) => call('completeIdentityProfile', {
  sessionToken: token, identity, personalProfile: personal, identityProfile: identity === 'user' ? userProfile : { tenantDisplayName: '测试代理' },
  expectedPersonalVersion: pv, expectedOnboardingVersion: ov, clientRequestId: k, ...extra });
async function chosen(identity = 'user') { const a = await newAccount(); const r = await select(a.sessionToken, identity); check(r.code === 0, 'CHOOSE:' + r.code); return a; }
async function run() {
  let pass = 0, fail = 0;
  const test = async (id, fn) => { try { await fn(); pass++; console.log(id + ' PASS'); } catch (e) { fail++; console.log(id + ' FAIL ' + e.message); } };
  await test('R1-02-NULL-MARKER-ACCOUNT-SOURCE-REVOCATION', async () => {
    for (const variant of ['unmarked', 'missingScope', 'brokenScope', 'oldAccount', 'disabled', 'revoked', 'authVersion', 'securityVersion', 'openid', 'appid', 'env']) {
      reset(); const a = await newAccount(), s = rows('account_sessions')[0], account = rows('accounts')[0];
      if (variant === 'unmarked') await db.collection('account_sessions').doc(s._id).update({ data: { contractRevision: 'old' } });
      if (variant === 'missingScope') {
        // Shared mock.set merges, unlike replacement set. Seed the actual missing field.
        const seed = Object.fromEntries(t.NAMES.map(n => [n, rows(n)])); delete seed.account_sessions[0].identityScope; mock.reset(seed);
      }
      if (variant === 'brokenScope') await db.collection('account_sessions').doc(s._id).update({ data: { identityScope: { selectedIdentity: 'user' } } });
      if (variant === 'oldAccount') await db.collection('accounts').doc(account._id).update({ data: { onboardingRevision: 0 } });
      if (variant === 'disabled') await db.collection('accounts').doc(account._id).update({ data: { status: 'disabled' } });
      if (variant === 'revoked') await db.collection('account_sessions').doc(s._id).update({ data: { revokedAt: NOW } });
      if (['authVersion', 'securityVersion'].includes(variant)) await db.collection('accounts').doc(account._id).update({ data: { [variant]: 2 } });
      if (['openid', 'appid', 'env'].includes(variant)) setWX({ ...WX, [variant === 'openid' ? 'OPENID' : variant === 'appid' ? 'APPID' : 'ENV']: 'wrong' });
      const before = snapshot(); check((await call('getOnboarding', { sessionToken: a.sessionToken })).code !== 0, 'NO_EXEMPTION:' + variant); check(snapshot() === before, 'READONLY_REJECT:' + variant);
    }
    reset(); const a = await newAccount(); setTime(NOW + 7200000); check((await select(a.sessionToken)).code === 'UNAUTHORIZED', 'EXACT_SESSION_EXPIRY');
  });
  await test('R1-03-ALL-OLD-EXITS-REFUSE-UNSELECTED', async () => {
    reset(); const a = await newAccount(), token = a.sessionToken;
    const before = snapshot(); check((await call('getOnboarding', { sessionToken: token })).code === 0 && snapshot() === before, 'GET_ONBOARDING_READONLY');
    for (const [action, fields] of [
      ['getProfile', { sessionToken: token }], ['refreshContext', { sessionToken: token, clientRequestId: key() }],
      ['switchIdentity', { sessionToken: token, identity: 'user', clientRequestId: key() }], ['enableDeviceResume', { sessionToken: token, clientRequestId: key() }],
      ['updatePersonalProfile', { sessionToken: token, displayName: '伪绕过', contactPhone: '', expectedVersion: 1, clientRequestId: key() }],
    ]) check((await call(action, fields)).code === 'FORBIDDEN', 'UNSELECTED_EXIT:' + action);
    // Synthetic stale/old artifacts must not reopen a default user or business scope.
    const account = rows('accounts')[0], base = onboarding.baseChoice('user');
    const b = rules.buildContextRecord({ accountId: account._id, authVersion: 1, securityVersion: 1, identity: 'account', now: NOW });
    await db.collection('account_sessions').doc('forged-old-context').set({ data: b.record });
    check((await call('getContext', { contextToken: b.token })).code === 'FORBIDDEN', 'GET_CONTEXT_UNSELECTED');
    const device = require(h.ROOT + '/cloudfunctions/authAccount/lib/device-grant');
    const deviceToken = 'a'.repeat(64), scope = h.session.identityScope(account, base);
    await db.collection('account_device_grants').doc('forged-old-grant').set({ data: { accountId: account._id, status: 'active', securityVersion: 1,
      appId: WX.APPID, environmentId: WX.ENV, transportOpenId: WX.OPENID, tokenHash: device.digest('resume', deviceToken),
      selectedIdentity: 'user', identityScope: scope, firstUsedAt: NOW, activationDeadlineAt: NOW + 86400000, sourceSessionId: rows('account_sessions')[0]._id } });
    check((await call('resumeDevice', { grantId: 'forged-old-grant', deviceToken, clientRequestId: key() })).code !== 0, 'RESUME_NO_DEFAULT');
    check((await call('wechatLogin')).code !== 0, 'OLD_WECHAT_NO_NULL_SESSION');
    const p = await t.challenge('login'); check((await call('phoneCodeLogin', { ...p, clientRequestId: key() })).code !== 0, 'OLD_LOGIN_NO_NULL_SESSION');
    check(rows('account_sessions').filter(s => s.kind === 'session').length === 1 && rows('account_device_grants').length === 1, 'NO_NEW_ISSUANCE');
    check((await call('logout', { sessionToken: token, clientRequestId: key() })).code === 0, 'BASIC_LOGOUT');
    check((await call('logout', { sessionToken: token, clientRequestId: key() })).code === 0, 'BASIC_LOGOUT_IDEMPOTENT');
  });
  await test('R1-04-SELECT-CAS-IDEM-STALE-SESSION-NO-TTL-EXTENSION', async () => {
    reset(); const a = await newAccount('phoneCode'), second = await t.entry(await t.challenge()), s = rows('account_sessions')[0], k = key();
    setTime(NOW + 1000); const r = await select(a.sessionToken, 'user', 1, k); check(r.code === 0 && r.data.nextStep === 'customerProfile' && r.data.onboardingVersion === 2, 'SELECT');
    const after = rows('account_sessions').find(x => x._id === s._id); check(after.expiresAt === s.expiresAt && after.slidingMaxAt === s.slidingMaxAt && after.identityScope.selectedIdentity === 'user', 'SCOPE_AND_TTL');
    const before = snapshot(); check((await select(a.sessionToken, 'user', 1, k)).code === 0 && snapshot() === before, 'SELECT_IDEM_NO_WRITE');
    check((await select(a.sessionToken, 'owner', 1, k)).code === 'IDEMPOTENCY_CONFLICT', 'SELECT_PAYLOAD_CONFLICT');
    check((await call('getOnboarding', { sessionToken: second.data.sessionToken })).code === 'SESSION_CHANGED', 'OTHER_NULL_SESSION_STALE');
    check((await select(a.sessionToken, 'owner', 2)).code === 'FORBIDDEN', 'CANNOT_RESELECT_OTHER');
    for (const collection of ['accounts', 'account_sessions', 'request_keys']) {
      reset(); const a = await newAccount(), before = snapshot(); h.failNext(collection); check((await select(a.sessionToken)).code === 'RETRYABLE' && snapshot() === before, 'SELECT_ROLLBACK:' + collection);
    }
    reset(); const c = await newAccount(); const competing = await Promise.all([select(c.sessionToken, 'user'), select(c.sessionToken, 'owner')]);
    check(competing.filter(r => r.code === 0).length === 1 && rows('accounts')[0].onboarding.version === 2, 'DIFFERENT_IDENTITIES_ONE_WINNER');
  });
  await test('R5-SESSION-SCOPE-WRITE-REPLACES-WITH-SET', async () => {
    reset(); const a = await newAccount(), original = db.runTransaction;
    const writes = [];
    db.runTransaction = callback => original.call(db, tx => callback({
      collection(name) {
        const collection = tx.collection(name);
        if (name !== 'account_sessions') return collection;
        return {
          doc(id) {
            const ref = collection.doc(id);
            return {
              get: options => ref.get(options),
              set: options => { writes.push(options.data); return ref.set(options); },
              update: () => Promise.reject(Object.assign(new Error('SYNTHETIC_SESSION_UPDATE_REJECTED'), { errCode: -999999 })),
            };
          },
        };
      },
    }));
    try {
      const r = await select(a.sessionToken);
      check(r.code === 0 && r.data.nextStep === 'customerProfile', 'SET_PATH_SELECT');
      check(writes.length === 1 && writes[0].identityScope.selectedIdentity === 'user', 'SET_PATH_SCOPE');
      check(!Object.prototype.hasOwnProperty.call(writes[0], '_id') && !Object.prototype.hasOwnProperty.call(writes[0], '_openid'), 'SET_PATH_SYSTEM_FIELDS');
    } finally { db.runTransaction = original; }
  });
  await test('R1-05-N18-N19-N27-PROFILE-GATE-CONTACT-INDEPENDENCE', async () => {
    for (const identity of ['user', 'owner']) {
      reset(); const a = await chosen(identity);
      for (const action of ['refreshContext', 'enableDeviceResume', 'getProfile']) check((await call(action, { sessionToken: a.sessionToken, ...(action === 'getProfile' ? {} : { clientRequestId: key() }) })).code === 'FORBIDDEN', 'INCOMPLETE:' + action);
      const c = await complete(a.sessionToken, identity); check(c.code === 0 && c.data.nextStep === (identity === 'user' ? 'bindAgent' : 'activateOwner'), 'COMPLETED_STILL_UNQUALIFIED');
      check(c.data.personalProfileVersion === 2 && c.data.onboardingVersion === 3 && c.data.identities[identity].profileComplete, 'BOTH_PLUS_ONE');
      check(c.data.personalProfile.displayName === personal.displayName.trim() && rows('users').length === 0 && rows('tenant_memberships').length === 0 && rows('owner_entitlements').length === 0, 'PROFILE_NOT_QUALIFICATION');
      const refresh = await call('refreshContext', { sessionToken: a.sessionToken, clientRequestId: key() }); check(refresh.code === 0 && refresh.data.identity === 'account' && refresh.data.role === null, 'BASE_ONLY_AFTER_PROFILE');
      const credBefore = JSON.stringify(rows('account_credentials'));
      check((await call('updatePersonalProfile', { sessionToken: a.sessionToken, displayName: '新共用名', expectedVersion: 2, clientRequestId: key() })).code === 0, 'PERSONAL_EDIT');
      check(JSON.stringify(rows('account_credentials')) === credBefore, 'CONTACT_NOT_CREDENTIAL');
      if (identity === 'user') check(rows('accounts')[0].onboarding.user.serviceDraft.contactPhone === personal.contactPhone, 'DRAFT_CONTACT_UNCHANGED');
    }
  });
  await test('N30-DUAL-CAS-MATRIX-IDEM-ROLLBACK-CONCURRENCY', async () => {
    reset(); const a = await chosen(), account = rows('accounts')[0];
    await db.collection('accounts').doc(account._id).update({ data: { personalProfileVersion: 7, onboarding: { ...account.onboarding, version: 11 } } });
    for (const [pv, ov] of [[6, 11], [7, 10], [6, 10]]) { const before = snapshot(); check((await complete(a.sessionToken, 'user', pv, ov)).code === 'VERSION_CONFLICT' && snapshot() === before, 'CAS:' + pv + '/' + ov); }
    const k = key(), r = await complete(a.sessionToken, 'user', 7, 11, k); check(r.code === 0 && r.data.personalProfileVersion === 8 && r.data.onboardingVersion === 12, 'CAS:7/11->8/12');
    let before = snapshot(); check((await complete(a.sessionToken, 'user', 7, 11, k)).code === 0 && snapshot() === before, 'COMPLETE_IDEM_NO_PLUS');
    check((await complete(a.sessionToken, 'user', 8, 12, k)).code === 'IDEMPOTENCY_CONFLICT', 'IDEM_VERSIONS_PART_OF_PAYLOAD');
    for (const collection of ['accounts', 'request_keys']) { reset(); const a = await chosen(), before = snapshot(); h.failNext(collection); check((await complete(a.sessionToken)).code === 'RETRYABLE' && snapshot() === before, 'DUAL_ROLLBACK:' + collection); }
    reset(); const c = await chosen(); const concurrent = await Promise.all([complete(c.sessionToken), complete(c.sessionToken, 'user', 1, 2, key(), { personalProfile: { ...personal, displayName: '并发另一人' } })]);
    check(concurrent.filter(r => r.code === 0).length === 1 && concurrent.some(r => r.code === 'VERSION_CONFLICT'), 'SAME_VERSIONS_AT_MOST_ONE');
    // Recheck authentication even for a saved idempotent result.
    reset(); const d = await chosen(), id = key(); check((await complete(d.sessionToken, 'user', 1, 2, id)).code === 0, 'AUTH_FIRST_SETUP');
    const s = rows('account_sessions')[0]; await db.collection('account_sessions').doc(s._id).update({ data: { revokedAt: NOW } });
    check((await complete(d.sessionToken, 'user', 1, 2, id)).code === 'UNAUTHORIZED', 'NO_IDEM_AUTH_BYPASS');
  });
  await test('N19-STRICT-NESTED-FIELDS-UNICODE-BOUNDARIES', async () => {
    reset(); const a = await chosen();
    const invalid = [
      { personalProfile: { ...personal, role: 'admin' } }, { personalProfile: { ...personal, displayName: ' ' } }, { personalProfile: { ...personal, displayName: '😀'.repeat(51) } },
      { personalProfile: { ...personal, contactPhone: '+8613900000000' } }, { identityProfile: { ...userProfile, profileComplete: true } }, { identityProfile: { ...userProfile, contactPhone: '' } },
      { identityProfile: { shopName: '😀'.repeat(31), shopAddress: '' } }, { identityProfile: { shopName: '店', shopAddress: '😀'.repeat(61) } }, { identityProfile: { tenantDisplayName: '不能混字段' } },
      { expectedPersonalVersion: 0 }, { expectedOnboardingVersion: 1.5 }, { profileCompletedAt: NOW },
    ];
    for (const extra of invalid) { const before = snapshot(); check((await complete(a.sessionToken, 'user', 1, 2, key(), extra)).code === 'INVALID_PARAM', 'VALIDATION'); check(snapshot() === before, 'VALIDATION_NO_WRITES'); }
    check((await complete(a.sessionToken, 'user', 1, 2, key(), { personalProfile: { displayName: '😀'.repeat(50), contactPhone: '' }, identityProfile: { shopName: '😀'.repeat(30), shopAddress: '😀'.repeat(60) } })).code === 0, 'CODEPOINT_BOUNDARIES');
    reset(); const b = await chosen('owner'); check((await complete(b.sessionToken, 'owner', 1, 2, key(), { identityProfile: { tenantDisplayName: '😀'.repeat(51) } })).code === 'INVALID_PARAM', 'OWNER_NAME_BOUNDARY');
    check((await complete(b.sessionToken, 'owner', 1, 2, key(), { identityProfile: { tenantDisplayName: '代理', shopName: '拒绝' } })).code === 'INVALID_PARAM', 'OWNER_NO_SHOP');
  });
  await test('N22-LEGACY-FIVE-ROLES-READONLY-COMPATIBILITY', async () => {
    for (const role of ['user', 'staff', 'sales', 'finance', 'admin']) {
      const a = h.account('legacy-' + role, { initialIdentity: role === 'admin' ? 'owner' : 'user', lastIdentity: role === 'admin' ? 'owner' : 'user' });
      const member = { _id: 'member-' + role, memberId: 'member-' + role, accountId: a._id, tenantId: 'offline-tenant', role, isActive: true, version: 1 };
      const owner = { _id: 'owner-' + role, accountId: a._id, tenantId: 'offline-tenant', state: 'active', version: 1 };
      const credId = 'cred_wechat_' + rules.hashToken(WX.OPENID).slice(0, 32);
      const phoneCred = 'cred_phone_' + rules.hashToken(t.phone).slice(0, 32);
      reset({ accounts: [a], account_credentials: [{ _id: credId, accountId: a._id, kind: 'wechat', wechatOpenId: WX.OPENID },
          { _id: phoneCred, accountId: a._id, kind: 'phone', phoneE164: t.phone }],
        tenant_memberships: role === 'admin' ? [] : [member], owner_entitlements: role === 'admin' ? [owner] : [] });
      const r = await t.entry(await t.challenge()); check(r.code === 0 && r.data.nextStep === 'ready', 'LEGACY_READY:' + role);
      const before = snapshot(); const view = await call('getOnboarding', { sessionToken: r.data.sessionToken }); check(view.code === 0 && view.data.nextStep === 'ready' && before === snapshot(), 'LEGACY_NO_READ_MIGRATION');
      const c = await call('refreshContext', { sessionToken: r.data.sessionToken, clientRequestId: key() }); check(c.code === 0 && c.data.role === role, 'ROLE_NOT_COERCED:' + role);
      check(!rows('accounts')[0].onboardingRevision && !rows('accounts')[0].onboarding, 'NO_LEGACY_BACKFILL');
    }
  });
  await test('N23-SWITCH-TARGET-PENDING-REVOKES-OLD-CONTEXT', async () => {
    reset(); const a = await chosen(); check((await complete(a.sessionToken)).code === 0, 'COMPLETE_FIRST');
    const old = await call('refreshContext', { sessionToken: a.sessionToken, clientRequestId: key() }); check(old.code === 0, 'OLD_CONTEXT');
    const issued = await call('enableDeviceResume', { sessionToken: a.sessionToken, clientRequestId: key() });
    check(issued.code === 0 && issued.data.grantId, 'PENDING_RESUME_GRANT');
    const r = await call('switchIdentity', { sessionToken: a.sessionToken, identity: 'owner', clientRequestId: key() });
    check(r.code === 0 && r.data.nextStep === 'ownerProfile' && !r.data.contextToken && r.data.contextExpiresAt === null &&
      r.data.persistentEnabled === false && r.data.r4ProfileRequired === true &&
      Number.isSafeInteger(r.data.personalProfileVersion) && r.data.identityResume.state === 'profilePending' &&
      r.data.identityResume.grantId === issued.data.grantId, 'PENDING_NO_CONTEXT');
    check((await call('getContext', { contextToken: old.data.contextToken })).code === 'CONTEXT_EXPIRED', 'OLD_CONTEXT_INVALID');
    const grantRow = rows('account_device_grants').find((row) => row.grantId === issued.data.grantId);
    check(grantRow && grantRow.status === 'active' && grantRow.selectedIdentity === 'owner' &&
      grantRow.identityScope.routeState === 'needsActivation', 'PENDING_GRANT_ACTIVE');
    const resumed = await call('resumeDevice', { grantId: issued.data.grantId, deviceToken: issued.data.deviceToken, clientRequestId: key() });
    check(resumed.code === 0 && resumed.data.nextIdentity === 'owner' && resumed.data.nextStep === 'ownerProfile' &&
      resumed.data.r4ProfileRequired === true && resumed.data.contextToken === null &&
      resumed.data.contextExpiresAt === null && Number.isSafeInteger(resumed.data.personalProfileVersion), 'PENDING_RESUME_PROFILE:' + resumed.code);
    check((await call('refreshContext', { sessionToken: r.data.sessionToken, clientRequestId: key() })).code === 'FORBIDDEN', 'SWITCH_CANNOT_BYPASS');
    const back = await call('switchIdentity', { sessionToken: r.data.sessionToken, identity: 'user', clientRequestId: key() }); check(back.code === 0 && !!back.data.contextToken, 'SWITCH_BACK_SERVER_ONLY');
  });
  await test('N20-N21-BOTH-IDENTITIES-ONCE-RESTART-AND-RETURN', async () => {
    for (const first of ['user', 'owner']) {
      reset(); const a = await chosen(first), second = first === 'user' ? 'owner' : 'user';
      check((await complete(a.sessionToken, first)).code === 0, 'FIRST_COMPLETE');
      const firstCompletedAt = rows('accounts')[0].onboarding[first].profileCompletedAt;
      const sw = await call('switchIdentity', { sessionToken: a.sessionToken, identity: second, clientRequestId: key() });
      check(sw.code === 0 && sw.data.nextStep === (second === 'user' ? 'customerProfile' : 'ownerProfile'), 'SECOND_PROFILE');
      // Simulated process/storage interruption: rebuild all documents, no automatic creation.
      const saved = Object.fromEntries(t.NAMES.map(n => [n, rows(n)])); mock.reset(saved);
      const view = await call('getOnboarding', { sessionToken: sw.data.sessionToken }); check(view.code === 0 && view.data.personalProfile.displayName === personal.displayName.trim(), 'RESTART_SHARED_PROFILE');
      setTime(NOW + 1000); check((await complete(sw.data.sessionToken, second, 2, 4)).code === 0, 'SECOND_COMPLETE');
      const back = await call('switchIdentity', { sessionToken: sw.data.sessionToken, identity: first, clientRequestId: key() }); check(back.code === 0 && ['bindAgent', 'activateOwner'].includes(back.data.nextStep), 'FIRST_NO_REFILL');
      const again = await call('switchIdentity', { sessionToken: back.data.sessionToken, identity: second, clientRequestId: key() }); check(again.code === 0 && ['bindAgent', 'activateOwner'].includes(again.data.nextStep), 'SECOND_NO_REFILL');
      check(rows('accounts').length === 1 && rows('accounts')[0].personalProfileVersion === 3 && rows('accounts')[0].onboarding[first].profileCompletedAt === firstCompletedAt, 'NO_RECREATE_OR_REFILL');
    }
  });
  console.log('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/SMS/SDK/DEVICE/C-review NOT_RUN'); process.exitCode = fail ? 1 : 0;
}
if (require.main === module) run().catch(() => { console.error('R4_ONBOARDING_RUNNER_FAILURE'); process.exitCode = 1; });
