'use strict';

const f = require('./backend-fixtures.cjs');

async function run() {
  let pass = 0;
  let fail = 0;

  async function test(id, fn) {
    try {
      await fn();
      pass++;
      console.log(id + ' PASS');
    } catch (error) {
      fail++;
      console.log(id + ' FAIL ' + (error && error.message ? error.message : 'UNKNOWN'));
    }
  }

  await test('AE-REG-01', async function () {
    f.reset();
    const options = await f.call('getRegistrationOptions');
    f.check(options.code === 0, 'OPTIONS');
    f.check(options.data.methods.username.available && options.data.methods.username.reason === null,
      'USERNAME_METHOD:' + JSON.stringify(options.data && options.data.methods));
    f.check(options.data.methods.wechat.available && options.data.methods.wechat.reason === null, 'WECHAT_METHOD');
    f.check(!options.data.methods.phoneCode.available && options.data.methods.phoneCode.reason === 'PROVIDER_UNAVAILABLE', 'SMS_NOT_CLAIMED');
    for (const extra of [{ accountId: 'foreign' }, { role: 'admin' }, { tenantId: 'foreign' }]) {
      const denied = await f.call('getRegistrationOptions', extra);
      f.check(denied.code === 'INVALID_PARAM', 'STRICT_FIELDS');
    }
    const result = await f.directUsernameRegistration({ identity: 'user' });
    f.check(result.code === 0 && result.data.completed === true, 'REGISTER');
    f.check(result.data.tenant === null && result.data.contextExpiresAt === null &&
      result.data.contextToken === undefined && result.data.expiresAt === result.data.sessionExpiresAt,
      'REGISTER_RESPONSE_SHAPE');
    f.check(f.rows('accounts').length === 1 && f.rows('accounts')[0].registrationCompletedAt === f.NOW, 'ACCOUNT_COMPLETE');
    f.check(!f.rows('account_credentials').some(function (row) {
      return row.kind === 'phone' || row.kind === 'wechat';
    }), 'NO_IMPLICIT_CREDENTIAL');
    f.check(f.rows('users').length === 0 && f.rows('tenant_memberships').length === 0 &&
      f.rows('owner_entitlements').length === 0, 'NO_BUSINESS_WRITE');
  });

  await test('AE-REG-02', async function () {
    f.reset();
    const pending = await f.wechatPending();
    f.check(pending.code === 0 && pending.data.nextStep === 'registerAccount', 'PENDING_VIEW');
    f.check(!pending.data.contextToken && pending.data.routeState === null && pending.data.persistentEnabled === false, 'NO_CONTEXT_OR_GRANT');
    f.check(f.rows('account_device_grants').length === 0 &&
      f.rows('account_sessions').every(function (row) { return row.kind === 'session'; }), 'NO_DEVICE_GRANT_OR_CONTEXT');
    const onboarding = await f.call('getOnboarding', { sessionToken: pending.data.sessionToken });
    f.check(onboarding.code === 0 && onboarding.data.nextStep === 'registerAccount', 'ONBOARDING_READ');
    const completed = await f.completePending(pending.data, { identity: 'user' });
    f.check(completed.code === 0 && completed.data.completed === true && completed.data.requiresContextRefresh === true,
      'COMPLETE:' + JSON.stringify(completed));
    f.check(f.rows('accounts')[0].registrationRevision === 1 &&
      Number.isSafeInteger(f.rows('accounts')[0].registrationCompletedAt), 'COMPLETION_MARKER');
  });

  await test('AE-REG-03', async function () {
    f.reset();
    const pending = await f.phonePending();
    f.check(pending.result.code === 0 && pending.result.data.nextStep === 'registerAccount', 'PHONE_PENDING');
    f.check(!pending.result.data.contextToken && pending.result.data.persistentEnabled === false, 'NO_FALSE_SMS_PASS');
    const before = f.snapshot();
    const legacyWithoutProtocol = await f.call('loginOrRegister', {
      method: 'phoneCode',
      phoneE164: pending.proof.phoneE164,
      challengeId: pending.proof.challengeId,
      code: pending.proof.code,
      registrationConsent: f.CONSENT,
      clientRequestId: f.key('legacy-phone'),
    });
    f.check(legacyWithoutProtocol.code === 'UPGRADE_REQUIRED' && f.snapshot() === before, 'OLD_CLIENT_GATE');
  });

  await test('AE-REG-04', async function () {
    const fixture = f.legacyFixture({ credential: f.wechatCredential('legacy-account-04') });
    fixture.account._id = 'legacy-account-04';
    fixture.account.accountId = 'legacy-account-04';
    fixture.credential.accountId = 'legacy-account-04';
    fixture.session.accountId = 'legacy-account-04';
    f.reset(fixture.seed);
    const before = f.snapshot();
    const result = await f.call('getAccountSecurityState', { sessionToken: fixture.sessionToken });
    f.check(result.code === 0 && result.data.usernameSet === false && result.data.passwordSet === false, 'LEGACY_STATE');
    const onboarding = await f.call('getOnboarding', { sessionToken: fixture.sessionToken });
    f.check(onboarding.code === 0 && onboarding.data.nextStep !== 'registerAccount', 'NO_FORCED_REGISTRATION');
    f.check(f.snapshot() === before && !Object.prototype.hasOwnProperty.call(f.rows('accounts')[0], 'registrationRevision'), 'READ_ONLY_COMPAT');
  });

  await test('AE-REG-05', async function () {
    f.reset();
    const base = 'Test_user';
    const results = await Promise.all([
      f.directUsernameRegistration({ username: base, clientRequestId: f.key('username-a') }),
      f.directUsernameRegistration({ username: base.toLowerCase(), clientRequestId: f.key('username-b') }),
    ]);
    f.check(results.filter(function (row) { return row.code === 0; }).length === 1, 'ONE_WINNER');
    f.check(results.some(function (row) { return row.code === 'USERNAME_TAKEN'; }), 'EXPLICIT_TAKEN');
    f.check(f.rows('accounts').length === 1 &&
      f.rows('account_credentials').filter(function (row) { return row.kind === 'username'; }).length === 1, 'UNIQUE_MAPPING');
  });

  await test('AE-REG-06', async function () {
    f.reset();
    for (const bad of ['A', 'A' + 'b'.repeat(24), 'abc!', '<script>', 'abc def']) {
      const result = await f.directUsernameRegistration({ username: bad });
      f.check(result.code === 'USERNAME_INVALID', 'USERNAME_BOUNDARY');
    }
    for (const badPassword of ['A'.repeat(5), 'A'.repeat(65)]) {
      const result = await f.directUsernameRegistration({ password: badPassword });
      f.check(result.code === 'INVALID_PARAM', 'PASSWORD_BOUNDARY');
    }
    f.check(f.rows('accounts').length === 0 && f.rows('account_credentials').length === 0, 'NO_BOUNDARY_WRITE');
    const raw = ' 1234 ';
    for (const good of ['张三', '12测试_User']) {
      f.reset();
      const registered = await f.directUsernameRegistration({ username: good, password: raw });
      f.check(registered.code === 0, 'USERNAME_ALLOWED');
    }
    const account = f.rows('accounts')[0];
    const usernameRow = f.rows('account_credentials').find(function (row) { return row.kind === 'username'; });
    f.check(!!usernameRow, 'USERNAME_BOUND');
    const login = await f.call('passwordLogin', { loginId: usernameRow.usernameNormalized, password: raw });
    f.check(login.code === 0, 'EXACT_PASSWORD_LOGIN');
    const trimmed = await f.call('passwordLogin', { loginId: usernameRow.usernameNormalized, password: raw.trim() });
    f.check(trimmed.code === 'LOGIN_FAILED', 'TRIMMED_PASSWORD_REJECTED');
    f.check(account.registrationRevision === 1, 'ACCOUNT_INTACT');
  });

  await test('AE-REG-18', async function () {
    f.reset();
    const username = 'AeReuse_User';
    const first = await f.directUsernameRegistration({ username });
    f.check(first.code === 0, 'FIRST_REGISTER');
    const oldAccountId = first.data.accountId;
    const usernameRow = f.rows('account_credentials').find(function (row) {
      return row.kind === 'username' && row.usernameNormalized === username.toLowerCase();
    });
    f.check(!!usernameRow && usernameRow.accountId === oldAccountId, 'FIRST_USERNAME_BOUND');
    await f.db.collection('account_credentials').doc(usernameRow._id).update({
      data: { deleted: true, status: 'revoked', deletedAt: f.NOW + 1 },
    });
    const sourceRows = f.rows('account_credentials').filter(function (row) {
      return row.kind === 'registration_source' && row.accountId === oldAccountId;
    });
    f.check(sourceRows.length === 1, 'FIRST_SOURCE_BOUND');
    for (const sourceRow of sourceRows) {
      await f.db.collection('account_credentials').doc(sourceRow._id).update({
        data: { deleted: true, status: 'revoked', deletedAt: f.NOW + 1 },
      });
    }
    await f.db.collection('accounts').doc(oldAccountId).update({
      data: { deleted: true, status: 'disabled', deletedAt: f.NOW + 1 },
    });
    const second = await f.directUsernameRegistration({ username });
    f.check(second.code === 0 && second.data.accountId !== oldAccountId, 'REUSE_DELETED_USERNAME');
    const rebound = f.rows('account_credentials').find(function (row) {
      return row.kind === 'username' && row.usernameNormalized === username.toLowerCase();
    });
    f.check(!!rebound && rebound.accountId === second.data.accountId && rebound.deleted !== true &&
      rebound.status === 'active', 'REBOUND_ACTIVE_USERNAME');
  });

  await test('AE-REG-07', async function () {
    for (const collection of ['accounts', 'account_credentials', 'account_sessions', 'request_keys']) {
      f.reset();
      const before = f.snapshot();
      f.h.failNext(collection);
      const result = await f.directUsernameRegistration({ clientRequestId: f.key('rollback-' + collection) });
      f.check(result.code === 'RETRYABLE', 'INJECTED_FAILURE:' + collection);
      f.check(f.snapshot() === before, 'ROLLBACK:' + collection);
    }
  });

  await test('AE-REG-08', async function () {
    f.reset();
    const request = {
      username: f.username('idem'),
      password: f.password('idem'),
      ...f.profile('user'),
      registrationConsent: f.CONSENT,
      clientRequestId: f.key('shared-request'),
    };
    const first = await f.call('registerUsername', request);
    const replay = await f.call('registerUsername', request);
    const conflict = await f.call('registerUsername', { ...request, identity: 'owner', identityProfile: { tenantDisplayName: '其他代理' } });
    f.check(first.code === 0 && replay.code === 'AUTH_RESULT_UNKNOWN' && conflict.code === 'IDEMPOTENCY_CONFLICT', 'REPLAY_SEMANTICS');
    f.check(f.rows('accounts').length === 1, 'NO_DUPLICATE');
    f.reset();
    const unknownRequest = {
      username: f.username('lost'),
      password: f.password('lost'),
      ...f.profile('user'),
      registrationConsent: f.CONSENT,
      clientRequestId: f.key('lost-request'),
    };
    const before = f.snapshot();
    f.h.failNext('request_keys');
    f.check((await f.call('registerUsername', unknownRequest)).code === 'RETRYABLE', 'WRITE_RESULT_FAILURE');
    f.check(f.snapshot() === before, 'FAILURE_FULL_ROLLBACK');
    f.check((await f.call('registerUsername', unknownRequest)).code === 0, 'SAME_KEY_RETRY_AFTER_ROLLBACK');
    f.check(f.rows('accounts').length === 1, 'RETRY_ONE_ACCOUNT');
  });

  await test('AE-REG-09', async function () {
    f.reset();
    const first = await f.wechatPending();
    const second = await f.wechatPending();
    f.check(first.code === 0 && second.code === 0, 'REAUTH');
    f.check(first.data.accountId === second.data.accountId && f.rows('accounts').length === 1, 'SAME_PENDING');
    const completed = await f.completePending(second.data, { identity: 'owner' });
    f.check(completed.code === 0, 'COMPLETE:' + JSON.stringify(completed));
    f.check(f.rows('accounts').length === 1 && f.rows('account_credentials').filter(function (row) {
      return row.kind === 'password';
    }).length === 1, 'NO_DUPLICATE_REGISTRATION');
  });

  await test('AE-REG-10', async function () {
    f.reset();
    const oldClient = await f.call('loginOrRegister', {
      method: 'wechat',
      registrationConsent: f.CONSENT,
      clientRequestId: f.key('old-client'),
    });
    f.check(oldClient.code === 'UPGRADE_REQUIRED' && f.rows('accounts').length === 0, 'OLD_LOGIN_GATE');
    const pending = await f.wechatPending();
    const pendingSession = f.rows('account_sessions').find(function (row) { return row.kind === 'session'; });
    const oldWechatRegister = await f.call('wechatRegister', {
      initialIdentity: 'user',
      clientRequestId: f.key('old-wechat-register'),
    });
    f.check(oldWechatRegister.code === 'UPGRADE_REQUIRED', 'OLD_WECHAT_CREATE_GATE');
    const oldCloudRegister = await f.loginCall({
      action: 'register',
      profile: { nick_name: '旧注册', phone: '13900000000' },
    });
    f.check(oldCloudRegister.code === 'UPGRADE_REQUIRED' && f.rows('users').length === 0, 'OLD_USERS_CREATE_GATE');
    const ctx = f.context(pending.data && f.rows('accounts')[0]);
    await f.db.collection('account_sessions').doc(ctx.record._id).set({ data: ctx.record });
    const checks = await Promise.all([
      f.call('refreshContext', { sessionToken: pending.data.sessionToken, clientRequestId: f.key('refresh-gate') }),
      f.call('enableDeviceResume', { sessionToken: pending.data.sessionToken, clientRequestId: f.key('grant-gate') }),
      f.call('switchIdentity', { sessionToken: pending.data.sessionToken, identity: 'user', clientRequestId: f.key('switch-gate') }),
      f.call('getContext', { contextToken: ctx.token }),
      f.call('selectEntryIdentity', {
        sessionToken: pending.data.sessionToken,
        identity: 'user',
        expectedOnboardingVersion: 1,
        clientRequestId: f.key('select-gate'),
      }),
      f.call('completeIdentityProfile', {
        sessionToken: pending.data.sessionToken,
        identity: 'user',
        personalProfile: { displayName: '绕过', contactPhone: '' },
        identityProfile: { shopName: '绕过店', shopAddress: '' },
        expectedPersonalVersion: 1,
        expectedOnboardingVersion: 1,
        clientRequestId: f.key('profile-gate'),
      }),
    ]);
    f.check(checks.every(function (row) { return row.code === 'UPGRADE_REQUIRED'; }), 'SESSION_CONTEXT_GATES');
    const grant = f.deviceGrant(f.rows('accounts')[0], pendingSession._id, 'user');
    await f.db.collection('account_device_grants').doc(grant.row._id).set({ data: grant.row });
    const resumed = await f.call('resumeDevice', {
      grantId: grant.row._id,
      deviceToken: grant.resumeToken,
      clientRequestId: f.key('resume-gate'),
    });
    f.check(resumed.code === 'UPGRADE_REQUIRED', 'RESUME_GATE');
  });

  await test('AE-REG-11', async function () {
    f.reset();
    f.auth._test.setHmacKey(null);
    const missingKeyOptions = await f.call('getRegistrationOptions');
    f.check(missingKeyOptions.code === 0 && !missingKeyOptions.data.methods.username.available &&
      missingKeyOptions.data.methods.username.reason === 'CONFIG_MISSING', 'HMAC_OPTION_UNAVAILABLE');
    const beforeMissingKey = f.snapshot();
    f.check((await f.directUsernameRegistration()).code === 'SERVICE_UNAVAILABLE' && f.snapshot() === beforeMissingKey, 'HMAC_FAIL_CLOSED');
    f.auth._test.setHmacKey(f.HMAC_KEY);
    f.auth._test.setEntryConfig({ ...f.CONFIG, termsText: '' });
    const options = await f.call('getRegistrationOptions');
    f.check(options.code === 0 && !options.data.terms.available &&
      !options.data.methods.username.available && options.data.methods.username.reason === 'TERMS_UNAVAILABLE',
      'OPTIONS_UNAVAILABLE:' + JSON.stringify(options));
    const before = f.snapshot();
    f.check((await f.directUsernameRegistration()).code === 'REGISTRATION_UNAVAILABLE', 'NO_TERMS_CREATE');
    f.check(f.snapshot() === before, 'NO_TERMS_WRITE');
    f.auth._test.setEntryConfig(f.CONFIG);
    const wrongConsent = await f.call('registerUsername', {
      username: f.username('consent'),
      password: f.password('consent'),
      ...f.profile('user'),
      registrationConsent: { termsVersion: 'old', privacyVersion: f.CONSENT.privacyVersion },
      clientRequestId: f.key('wrong-consent'),
    });
    f.check(wrongConsent.code === 'CONSENT_REQUIRED' && f.rows('accounts').length === 0, 'CONSENT_GATE');
    const legacy = f.legacyFixture({ phoneE164: f.phone(11), legacyPassword: f.password('legacy') });
    legacy.seed.account_credentials.push(f.canonicalCredential(legacy.account._id, f.password('legacy')));
    f.reset(legacy.seed);
    f.auth._test.setEntryConfig({ ...f.CONFIG, termsText: '' });
    const login = await f.call('passwordLogin', { phoneE164: f.phone(11), password: f.password('legacy') });
    f.check(login.code === 0, 'LEGACY_LOGIN_UNBLOCKED');
  });

  await test('AE-REG-12', async function () {
    f.reset();
    const contact = '13911112222';
    const result = await f.directUsernameRegistration({ contactPhone: contact });
    f.check(result.code === 0, 'CONTACT_REGISTER');
    const state = await f.call('getAccountSecurityState', { sessionToken: result.data.sessionToken });
    f.check(state.code === 0 && state.data.phoneCredentialBound === false && state.data.maskedCredentialPhone === null, 'CONTACT_NOT_PHONE');
    f.check(!f.rows('account_credentials').some(function (row) { return row.kind === 'phone'; }), 'NO_PHONE_CREDENTIAL');
    const login = await f.call('passwordLogin', { loginId: contact, password: f.password('unused') });
    f.check(login.code === 'LOGIN_FAILED', 'CONTACT_NOT_LOGIN');
  });

  await test('AE-REG-13', async function () {
    f.reset();
    const result = await f.directUsernameRegistration({ identity: 'owner' });
    f.check(result.code === 0 && result.data.selectedIdentity === 'owner' && result.data.nextStep === 'activateOwner', 'OWNER_ROUTE');
    f.check(f.rows('owner_entitlements').length === 0 && f.rows('tenant_memberships').length === 0 &&
      f.rows('users').length === 0, 'NO_OWNER_GRANT');
    const account = f.rows('accounts')[0];
    f.check(account.onboarding.selectedIdentity === 'owner' &&
      account.onboarding.owner.profileCompletedAt === f.NOW, 'PROFILE_ONLY');
  });

  await test('AE-REG-14', async function () {
    f.reset();
    const pending = await f.wechatPending();
    const wrongVersion = await f.completePending(pending.data, {
      identity: 'user',
      expectedOnboardingVersion: 99,
      clientRequestId: f.key('wrong-cas'),
    });
    f.check(wrongVersion.code === 'VERSION_CONFLICT' && f.rows('account_credentials').every(function (row) {
      return row.kind !== 'password';
    }), 'CAS_REFUSES:' + JSON.stringify(wrongVersion));
    const firstUser = f.username('cas-a');
    const secondUser = f.username('cas-b');
    const results = await Promise.all([
      f.completePending(pending.data, { identity: 'user', username: firstUser, clientRequestId: f.key('cas-a') }),
      f.completePending(pending.data, { identity: 'owner', username: secondUser, clientRequestId: f.key('cas-b') }),
    ]);
    f.check(results.filter(function (row) { return row.code === 0; }).length === 1, 'ONE_COMMIT');
    f.check(f.rows('account_credentials').filter(function (row) {
      return row.kind === 'password' || row.kind === 'username';
    }).length === 2, 'NO_OVERWRITE');
    f.check(f.rows('accounts').length === 1, 'ONE_ACCOUNT');
  });

  await test('AE-REG-15', async function () {
    f.reset();
    f.check((await f.call('registerUsername', {
      username: '',
      password: f.password('empty-user'),
      ...f.profile('user'),
      registrationConsent: f.CONSENT,
      clientRequestId: f.key('empty-username'),
    })).code === 'USERNAME_INVALID', 'USERNAME_REQUIRED');
    f.check((await f.directUsernameRegistration({ password: '' })).code === 'INVALID_PARAM', 'PASSWORD_REQUIRED');
    const pending = await f.wechatPending();
    f.check((await f.call('completeRegistration', {
      sessionToken: pending.data.sessionToken,
      username: '',
      password: '',
      ...f.profile('user'),
      registrationConsent: f.CONSENT,
      expectedOnboardingVersion: 1,
      expectedPersonalVersion: 1,
      clientRequestId: f.key('missing-complete'),
    })).code === 'USERNAME_INVALID', 'COMPLETE_REQUIRED');
    const persisted = JSON.stringify([
      f.rows('request_keys'),
      f.rows('auth_challenges'),
      f.rows('account_sessions'),
    ]);
    f.check(!persisted.includes(pending.data.sessionToken) &&
      !persisted.includes(f.password('empty-user')) &&
      !persisted.includes(f.password('idem')), 'NO_DRAFT_OR_SECRET_STORAGE');
    f.check(f.rows('accounts').every(function (row) { return !row.registrationCompletedAt; }), 'NOT_COMPLETED');
  });

  await test('AE-REG-16', async function () {
    f.reset();
    const contact = '13933334444';
    const first = await f.directUsernameRegistration({ username: f.username('same-contact-a'), contactPhone: contact });
    f.setWX({ ...f.WX, OPENID: 'ae-b02-same-contact-source' });
    const second = await f.directUsernameRegistration({ username: f.username('same-contact-b'), contactPhone: contact });
    f.check(first.code === 0 && second.code === 'CONTACT_PHONE_TAKEN', 'CONTACT_DUPLICATE_REJECTED:' + first.code + '/' + second.code);
    f.check(f.rows('accounts').length === 1, 'NO_SECOND_ACCOUNT');
    f.check(f.rows('account_sessions').every(function (row) {
      return row.accountId === first.data.accountId;
    }), 'NO_SECOND_SESSION');
  });

  console.log('PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/SMS/DEVICE/C-review NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

run().catch(function () {
  console.error('AE_REGISTRATION_RUNNER_FAILURE');
  process.exitCode = 1;
});
