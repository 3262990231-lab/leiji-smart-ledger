'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const t = require('./run-r4-entry-auth');
const userList = require(path.join(t.h.ROOT, 'cloudfunctions/userList'));

let pass = 0, fail = 0;
async function test(name, fn) {
  try {
    await fn();
    pass += 1;
    console.log('PASS ' + name);
  } catch (error) {
    fail += 1;
    console.log('FAIL ' + name + ' :: ' + (error && error.stack || error));
  }
}

function quickPhone(phone) {
  t.auth._test.setQuickPhoneResolver(async function () {
    return {
      errCode: 0,
      phoneInfo: {
        purePhoneNumber: phone,
        countryCode: '86',
        watermark: { appid: t.WX.APPID },
      },
    };
  });
}

function loginQuick(phone, token) {
  quickPhone(phone);
  return t.auth.main({
    schemaVersion: 2,
    action: 'loginOrRegister',
    method: 'wechatPhone',
    phoneToken: token || 'quick-phone-token-12345678',
    registrationConsent: t.consent,
    clientRequestId: t.key(),
    entryRevision: 'ae-20261108-v1',
  });
}

function romanizer(name) {
  const map = {
    '安然便利店': ['ANRAN'],
    '百顺车行': ['BAISHUN'],
    '陈记早点': ['CHENJI'],
    '福源物流': ['FUYUAN'],
    '海盛农场': ['HAISHENG'],
    '金禾饭店': ['JINHE'],
    '林氏建材': ['LINSHI'],
    '明达车队': ['MINGDA'],
    '启程汽修': ['QICHENG'],
    '周家超市': ['ZHOUJIA'],
  };
  return map[name] || [name];
}

async function run() {
  await test('PHONE-ONLY-ENTRY：无私密码/微信独立入口，账号安全与迁移路由不可达', async function () {
    const root = t.h.ROOT;
    const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
    const loginSheet = fs.readFileSync(path.join(root, 'components/login-sheet/login-sheet.wxml'), 'utf8');
    const profile = fs.readFileSync(path.join(root, 'pages/common/profile/profile.wxml'), 'utf8');
    const mine = fs.readFileSync(path.join(root, 'pages/common/mine/mine.wxml'), 'utf8');
    assert(!app.pages.includes('pages/account/security/security'));
    assert(!app.pages.includes('pages/account/recover/recover'));
    assert(!app.pages.includes('pages/admin/migration/migration'));
    assert(!loginSheet.includes('微信一键登录') && !loginSheet.includes('微信授权'));
    assert(loginSheet.includes('手机号是唯一登录凭证'));
    assert(!profile.includes('id="personalPhone"'));
    assert(profile.includes('open-type="getPhoneNumber"'));
    assert(!mine.includes('账号安全') && !mine.includes('迁移账号映射'));
  });

  await test('CHANGE-PHONE：官方 phoneToken 原子换号、撤销旧会话/设备、同请求可安全回读', async function () {
    t.reset();
    const oldPhone = '13800000000', newPhone = '13900000001';
    const oldToken = 'quick-phone-old-12345678', newToken = 'quick-phone-new-12345678';
    const first = await loginQuick(oldPhone, oldToken);
    assert.strictEqual(first.code, 0, JSON.stringify(first));
    const selected = await t.call('selectEntryIdentity', {
      sessionToken: first.data.sessionToken,
      identity: 'user',
      profileMode: 'defer',
      expectedOnboardingVersion: 1,
      clientRequestId: t.key(),
    });
    assert.strictEqual(selected.code, 0, JSON.stringify(selected));
    const grant = await t.call('enableDeviceResume', {
      sessionToken: first.data.sessionToken,
      clientRequestId: t.key(),
    });
    assert.strictEqual(grant.code, 0, JSON.stringify(grant));
    const oldCredentialId = 'cred_phone_' + t.rules.hashToken('+86' + oldPhone).slice(0, 32);
    const newCredentialId = 'cred_phone_' + t.rules.hashToken('+86' + newPhone).slice(0, 32);
    const changeRequestId = t.key();
    quickPhone(newPhone);
    const changed = await t.auth.main({
      schemaVersion: 2,
      action: 'changeLoginPhone',
      sessionToken: first.data.sessionToken,
      phoneToken: newToken,
      clientRequestId: changeRequestId,
    });
    assert.strictEqual(changed.code, 0, JSON.stringify(changed));
    assert.strictEqual(changed.data.changed, true);
    assert.strictEqual(changed.data.requiresReauthentication, true);
    assert.strictEqual(changed.data.maskedCredentialPhone, '+86139****0001');
    const account = t.rows('accounts')[0];
    const oldCredential = t.rows('account_credentials').find(function (row) { return row._id === oldCredentialId; });
    const newCredential = t.rows('account_credentials').find(function (row) { return row._id === newCredentialId; });
    assert.strictEqual(account.phoneCredentialId, newCredentialId);
    assert.strictEqual(account.personalProfile.contactPhone, newPhone);
    assert.strictEqual(oldCredential.deleted, true);
    assert.strictEqual(oldCredential.status, 'revoked');
    assert.strictEqual(newCredential.deleted, false);
    assert.strictEqual(newCredential.status, 'active');
    assert.strictEqual(newCredential.password, undefined);
    assert(t.rows('account_sessions').filter(function (row) {
      return row.accountId === account._id && row.kind === 'session';
    }).every(function (row) { return row.revokedAt; }));
    assert.strictEqual(t.rows('account_device_grants')[0].status, 'revoked');
    const oldSessionRead = await t.call('getOnboarding', { sessionToken: first.data.sessionToken });
    assert.strictEqual(oldSessionRead.code, 'UNAUTHORIZED');
    t.auth._test.setQuickPhoneResolver(async function () {
      throw new Error('REPLAY_MUST_NOT_EXCHANGE_PHONE_TOKEN_AGAIN');
    });
    const replay = await t.auth.main({
      schemaVersion: 2,
      action: 'changeLoginPhone',
      sessionToken: first.data.sessionToken,
      phoneToken: newToken,
      clientRequestId: changeRequestId,
    });
    assert.strictEqual(replay.code, 0, JSON.stringify(replay));
    assert.deepStrictEqual(replay.data, changed.data);
    const oldLogin = await loginQuick(oldPhone, 'quick-phone-old-replay-1234');
    assert.strictEqual(oldLogin.code, 'AUTH_FAILED');
    const fresh = await loginQuick(newPhone, 'quick-phone-new-login-1234');
    assert.strictEqual(fresh.code, 0, JSON.stringify(fresh));
    assert.strictEqual(fresh.data.accountId, account._id);
  });

  await test('VIRTUAL-CUSTOMERS：老板专用固定 10 行，重复执行零新增，无账号/凭证/券副作用', async function () {
    const fixture = t.h.seedEmployees(false);
    const financeMember = fixture.seed.tenant_memberships.find(function (row) { return row.role === 'finance' && row.isActive; });
    const financeToken = t.h.context(fixture.seed, financeMember.accountId, 'user', financeMember, null);
    userList._test.setRomanizer(romanizer);
    t.mock.reset(fixture.seed);
    const payload = {
      schemaVersion: 2,
      action: 'seedVirtualCustomers',
      contextToken: fixture.token,
      clientRequestId: t.key(),
    };
    const first = await userList.main(payload);
    assert.strictEqual(first.code, 0, JSON.stringify(first));
    assert.strictEqual(first.data.created, 10);
    assert.strictEqual(first.data.total, 10);
    const seeded = t.rows('users').filter(function (row) { return row.seedBatchId === 'virtual-customers-20261117'; });
    assert.strictEqual(seeded.length, 10);
    assert(seeded.every(function (row) {
      return row.virtual === true && row.isTestData === true && row.deleted === false &&
        row.role === 'user' && row.is_active === true && row.accountId === null;
    }));
    assert.strictEqual(t.rows('accounts').length, fixture.seed.accounts.length);
    assert.strictEqual(t.rows('account_credentials').length, 0);
    assert.strictEqual(t.rows('coupons').length, 0);
    const before = JSON.stringify(t.rows('users'));
    const second = await userList.main({ ...payload, clientRequestId: t.key() });
    assert.strictEqual(second.code, 0, JSON.stringify(second));
    assert.strictEqual(second.data.created, 0);
    assert.strictEqual(second.data.existing, 10);
    assert.strictEqual(JSON.stringify(t.rows('users')), before);
    const deniedBefore = JSON.stringify(t.rows('users'));
    const denied = await userList.main({ ...payload, contextToken: financeToken, clientRequestId: t.key() });
    assert.strictEqual(denied.code, 'FORBIDDEN');
    assert.strictEqual(JSON.stringify(t.rows('users')), deniedBefore);
    const sorted = await userList.main({
      schemaVersion: 2,
      action: 'customersV2',
      contextToken: fixture.token,
      query: '',
      sort: 'registeredDesc',
      filter: 'all',
      limit: 100,
      cursor: '',
    });
    assert.strictEqual(sorted.code, 0, JSON.stringify(sorted));
    const visible = sorted.data.items.filter(function (row) {
      return first.data.customerIds.includes(row.customerId);
    });
    assert.strictEqual(visible.length, 10);
    assert(visible[0].registeredAt > visible[9].registeredAt);
  });

  console.log('PHONE_ONLY_20261117 PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; cloud/SDK/device/C-review NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

if (require.main === module) run().catch(function (error) {
  console.error('PHONE_ONLY_RUNNER_FAILURE', error);
  process.exitCode = 1;
});
