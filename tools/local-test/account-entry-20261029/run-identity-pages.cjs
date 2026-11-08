'use strict';

const assert = require('assert');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '../../..');
const INTENT_KEY = 'auth:identity-resume-intent:v1';
const RESUME_KEY = 'auth:device-resume:v1';
const INTENT_KEYS = ['accountId', 'createdAt', 'phase', 'previousIdentity', 'priorGrantId', 'schemaVersion', 'targetIdentity'];
const results = [];
const tests = [];
const realNow = Date.now;
const test = (id, title, fn) => tests.push({ id, title, fn });
const token = () => crypto.randomBytes(32).toString('base64url');
const hex64 = ch => ch.repeat(64);

function context(identity, over) {
  const now = Date.now();
  const owner = identity === 'owner';
  return Object.assign({
    accountId: 'account-a',
    nextIdentity: identity,
    identity: owner ? 'owner' : 'user',
    role: owner ? 'admin' : 'user',
    tenant: { tenantId: owner ? 'tenant-owner' : 'tenant-user', memberId: owner ? null : 'member-user' },
    tenantDisplayName: owner ? '老板代理' : '客户代理',
    routeState: 'ready',
    bindingVersion: 1,
    contextVersion: 1,
    sessionToken: 'session-' + identity,
    contextToken: token(),
    serverNowMs: now,
    sessionExpiresAt: now + 7200000,
    expiresAt: now + 7200000,
    contextExpiresAt: now + 600000,
  }, over || {});
}

function switchContext(identity, state, grantId, over) {
  return Object.assign(context(identity), {
    contractRevision: '2.1-r4',
    sessionToken: 'switched-' + identity + '-' + token().slice(0, 8),
    identityResume: { state, grantId, selectedIdentity: identity },
  }, over || {});
}

function profilePending(identity, step) {
  const now = Date.now();
  return {
    contractRevision: '2.1-r4',
    accountId: 'account-a',
    bindingVersion: 1,
    selectedIdentity: identity,
    nextIdentity: identity,
    nextStep: step,
    routeState: identity === 'owner' ? 'needsActivation' : 'needsBinding',
    onboardingVersion: 2,
    sessionToken: 'profile-session-' + identity,
    serverNowMs: now,
    expiresAt: now + 7200000,
    sessionExpiresAt: now + 7200000,
    contextExpiresAt: null,
    tenant: null,
    tenantDisplayName: null,
    persistentEnabled: false,
    identity: 'account',
    role: null,
    identityResume: { state: 'profilePending', grantId: null, selectedIdentity: identity },
  };
}

function refreshed(identity, over) {
  const value = context(identity, over);
  delete value.sessionToken;
  return value;
}

function world() {
  const s = {
    app: { globalData: {} },
    storage: new Map(),
    calls: [],
    failGet: new Set(),
    failSet: new Set(),
    failRemove: new Set(),
  };
  global.getApp = () => s.app;
  global.getCurrentPages = () => [];
  global.wx = {
    getStorageSync(key) {
      if (s.failGet.has(key) || s.failGet.has('*')) throw new Error('GET_FAILED:' + key);
      return s.storage.get(key) || '';
    },
    setStorageSync(key, value) {
      if (s.failSet.has(key) || s.failSet.has('*')) throw new Error('SET_FAILED:' + key);
      s.storage.set(key, value);
    },
    removeStorageSync(key) {
      if (s.failRemove.has(key) || s.failRemove.has('*')) throw new Error('REMOVE_FAILED:' + key);
      s.storage.delete(key);
    },
    getStorageInfoSync() { return { keys: [...s.storage.keys()] }; },
    getWindowInfo() { return { windowHeight: 700, windowWidth: 375 }; },
    getSystemInfoSync() { return { windowHeight: 700, windowWidth: 375 }; },
    showLoading() {},
    hideLoading() {},
    showToast() {},
    showModal: () => Promise.resolve({ confirm: false }),
    nextTick: callback => callback(),
    redirectTo() {},
    reLaunch() {},
    navigateTo() {},
    navigateBack() {},
    pageScrollTo() {},
    cloud: {
      callFunction: async payload => {
        s.calls.push({ name: payload.name, data: structuredClone(payload.data) });
        return s.handler(payload.data, payload.name);
      },
    },
  };
  for (const rel of ['utils/session-state.js', 'utils/cloud.js', 'utils/nav.js']) {
    delete require.cache[require.resolve(path.join(ROOT, rel))];
  }
  s.session = require(path.join(ROOT, 'utils/session-state.js'));
  s.session.beginRuntime(s.app);
  s.ok = data => ({ result: { code: 0, data } });
  s.fail = code => ({ result: { code, message: code } });
  s.error = code => Object.assign(new Error(code), { code });
  s.count = action => s.calls.filter(call => call.data.action === action).length;
  s.sequence = () => s.calls.map(call => call.data.action);
  s.grant = (id, identity) => ({
    grantId: id,
    deviceToken: hex64(identity === 'owner' ? 'a' : 'c'),
    revokeSecret: hex64(identity === 'owner' ? 'b' : 'd'),
  });
  s.seed = (identity, grantId) => {
    s.session.applyContext(context(identity));
    if (grantId) s.storage.set(RESUME_KEY, s.grant(grantId, identity));
  };
  s.intent = () => s.storage.get(INTENT_KEY) || null;
  s.putIntent = (identity, previous, grantId) => s.storage.set(INTENT_KEY, {
    schemaVersion: 1,
    accountId: 'account-a',
    targetIdentity: identity,
    previousIdentity: previous,
    priorGrantId: grantId || null,
    phase: 'pending',
    createdAt: Date.now(),
  });
  return s;
}

async function rejected(promise, code) {
  await assert.rejects(promise, error => error && error.code === code);
}

test('AE-ID-01', 'synchronized 只在本地同 grant 时保留材料且不重复 enable', async () => {
  const s = world();
  s.seed('user', 'grant-user');
  const original = structuredClone(s.storage.get(RESUME_KEY));
  s.handler = data => {
    assert.strictEqual(data.action, 'switchIdentity');
    const intent = s.intent();
    assert(intent, '切换请求发出前必须已有 intent');
    assert.deepStrictEqual(Object.keys(intent).sort(), INTENT_KEYS);
    assert(!('sessionToken' in intent) && !('deviceToken' in intent) && !('revokeSecret' in intent));
    return s.ok(switchContext('owner', 'synchronized', 'grant-user'));
  };
  const url = await s.session.switchAccountIdentity('owner');
  assert(url.endsWith('/finance/summary/summary'));
  assert.deepStrictEqual(s.storage.get(RESUME_KEY), original);
  assert.strictEqual(s.intent(), null);
  assert.strictEqual(s.count('switchIdentity'), 1);
  assert.strictEqual(s.count('enableDeviceResume'), 0);
  assert.strictEqual(s.session.authState().nextIdentity, 'owner');
  assert(s.session.contextReady());
});

test('AE-ID-02', 'reissueRequired 先清旧 grant，再 enable/resume/refresh 同账号同身份', async () => {
  const s = world();
  s.seed('user', 'grant-stale');
  const freshGrant = s.grant('grant-new', 'owner');
  let sawOldGrantAtEnable = null;
  s.handler = data => {
    if (data.action === 'switchIdentity') {
      return s.ok(switchContext('owner', 'reissueRequired', null));
    }
    if (data.action === 'enableDeviceResume') {
      sawOldGrantAtEnable = s.storage.get(RESUME_KEY) || null;
      return s.ok(freshGrant);
    }
    if (data.action === 'resumeDevice') {
      assert.deepStrictEqual(s.storage.get(RESUME_KEY), freshGrant);
      return s.ok({ sessionToken: 'resumed-owner', accountId: 'account-a', nextIdentity: 'owner', sessionExpiresAt: Date.now() + 7200000 });
    }
    if (data.action === 'refreshContext') return s.ok(refreshed('owner'));
    throw new Error('unexpected ' + data.action);
  };
  const url = await s.session.switchAccountIdentity('owner');
  assert(url.endsWith('/finance/summary/summary'));
  assert.strictEqual(sawOldGrantAtEnable, null);
  assert.deepStrictEqual(s.storage.get(RESUME_KEY), freshGrant);
  assert.strictEqual(s.intent(), null);
  assert.deepStrictEqual(s.sequence(), ['switchIdentity', 'enableDeviceResume', 'resumeDevice', 'refreshContext']);
  assert.strictEqual(s.session.authState().nextIdentity, 'owner');
  assert.strictEqual(s.session.authState().sessionToken, 'resumed-owner');
  assert(s.session.contextReady());
});

test('AE-ID-03', 'profilePending 清 grant、保留受限短会话并进入对应客户资料', async () => {
  const s = world();
  s.seed('owner', 'grant-owner');
  s.handler = data => {
    assert.strictEqual(data.action, 'switchIdentity');
    return s.ok(profilePending('user', 'customerProfile'));
  };
  const url = await s.session.switchAccountIdentity('user');
  assert(url.endsWith('/account/onboarding/onboarding'));
  assert.strictEqual(s.storage.has(RESUME_KEY), false);
  assert(s.intent(), '待补资料尚未激活新 grant，intent 必须保持');
  assert.strictEqual(s.session.authState().entryFoundation, true);
  assert.strictEqual(s.session.authState().selectedIdentity, 'user');
  assert.strictEqual(s.session.authState().nextStep, 'customerProfile');
  assert.strictEqual(s.session.contextReady(), false);
  assert.strictEqual(s.session.resumeNotice().state, 'identityPending');
  assert.strictEqual(s.count('enableDeviceResume'), 0);
});

test('AE-ID-04', 'intent 写失败零切换；新 grant 写失败保留有效上下文并禁旧 grant', async () => {
  for (const failure of ['set', 'readback']) {
    const a = world();
    a.seed('user', 'grant-user');
    if (failure === 'set') a.failSet.add(INTENT_KEY);
    else a.failGet.add(INTENT_KEY);
    a.handler = () => { throw new Error('switch must not be called'); };
    await rejected(a.session.switchAccountIdentity('owner'), 'LOCAL_STORAGE_ERROR');
    assert.strictEqual(a.count('switchIdentity'), 0);
    assert(a.session.contextReady());
    assert.strictEqual(a.session.authState().nextIdentity, 'user');
    assert.deepStrictEqual(a.storage.get(RESUME_KEY), a.grant('grant-user', 'user'));
  }

  const b = world();
  b.seed('user', 'grant-stale');
  b.handler = data => {
    if (data.action === 'switchIdentity') return b.ok(switchContext('owner', 'reissueRequired', null));
    if (data.action === 'enableDeviceResume') return b.ok(b.grant('grant-new', 'owner'));
    throw new Error('unexpected ' + data.action);
  };
  b.failSet.add(RESUME_KEY);
  const url = await b.session.switchAccountIdentity('owner');
  assert(url.endsWith('/finance/summary/summary'));
  assert.strictEqual(b.storage.has(RESUME_KEY), false);
  assert(b.intent());
  assert(b.session.contextReady());
  assert.strictEqual(b.session.authState().nextIdentity, 'owner');
  assert.strictEqual(b.session.resumeNotice().state, 'identityPending');
  assert.notStrictEqual(b.session.authState().nextIdentity, 'user');
});

test('AE-ID-05', '网络未知保持 intent、恢复原上下文且 switch 不自动重放', async () => {
  const s = world();
  s.seed('user', 'grant-user');
  s.handler = data => {
    assert.strictEqual(data.action, 'switchIdentity');
    throw s.error('NETWORK_ERROR');
  };
  await rejected(s.session.switchAccountIdentity('owner'), 'NETWORK_ERROR');
  assert.strictEqual(s.count('switchIdentity'), 1);
  assert(s.intent());
  assert(s.session.contextReady());
  assert.strictEqual(s.session.authState().nextIdentity, 'user');
  assert.strictEqual(s.session.resumeNotice().state, 'identityPending');

  s.app = { globalData: {} };
  global.getApp = () => s.app;
  s.session.beginRuntime(s.app);
  const before = s.calls.length;
  const cold = await s.session.ensureContext();
  assert.strictEqual(cold.identityPending, true);
  assert.strictEqual(s.calls.length, before);
  assert.strictEqual(s.count('resumeDevice'), 0);
  assert.strictEqual(s.session.contextReady(), false);

  let pageDefinition;
  global.Page = value => { pageDefinition = value; };
  const pageFile = path.join(ROOT, 'pages/index/index.js');
  delete require.cache[require.resolve(pageFile)];
  require(pageFile);
  let opened = null;
  const sheet = { open(notice) { opened = notice; } };
  const page = Object.assign({}, pageDefinition, {
    data: structuredClone(pageDefinition.data),
    setData(patch) { Object.assign(this.data, patch || {}); },
    selectComponent() { return sheet; },
  });
  await page.routeByRole();
  assert(page.data.errorMessage.includes('身份切换尚未确认'));
  assert.strictEqual(page.data.keepLoginNotice, false);
  await page.onRetry();
  assert(opened && opened.includes('身份切换尚未确认'));
});

test('AE-ID-06', '不同账号完整登录清除旧 grant/intent，不继承租户和成员', async () => {
  const s = world();
  s.seed('owner', 'grant-a');
  s.putIntent('owner', 'user', 'grant-a');
  const tenantB = { tenantId: 'tenant-b', memberId: 'member-b' };
  const bGrant = s.grant('grant-b', 'user');
  s.handler = data => {
    if (data.action === 'passwordLogin') {
      return s.ok({ contractRevision: '2.1', accountId: 'account-b', nextIdentity: 'user', sessionToken: 'login-b', expiresAt: Date.now() + 7200000 });
    }
    if (data.action === 'enableDeviceResume') return s.ok(bGrant);
    if (data.action === 'resumeDevice') return s.ok({ sessionToken: 'resume-b', accountId: 'account-b', nextIdentity: 'user', sessionExpiresAt: Date.now() + 7200000 });
    if (data.action === 'refreshContext') {
      return s.ok(refreshed('user', { accountId: 'account-b', tenant: tenantB, tenantDisplayName: '乙代理' }));
    }
    throw new Error('unexpected ' + data.action);
  };
  await s.session.authenticate('passwordLogin', { loginId: 'fixture', password: 'Passw0rd!2345' });
  assert.strictEqual(s.intent(), null);
  assert.deepStrictEqual(s.storage.get(RESUME_KEY), bGrant);
  assert.strictEqual(s.session.authState().accountId, 'account-b');
  assert.strictEqual(s.session.authState().tenant.tenantId, 'tenant-b');
  assert.strictEqual(s.session.authState().tenant.memberId, 'member-b');
  assert(!JSON.stringify(s.session.authState()).includes('tenant-owner'));
});

test('AE-ID-07', '明确拒绝不猜客户；缺失、越界或矛盾 identityResume 统一协议错误', async () => {
  const denied = world();
  denied.seed('user', 'grant-user');
  denied.handler = () => { throw denied.error('UNAUTHORIZED'); };
  await rejected(denied.session.switchAccountIdentity('owner'), 'UNAUTHORIZED');
  assert.strictEqual(denied.intent(), null);
  assert.strictEqual(denied.session.authState().nextIdentity, 'user');
  assert(denied.session.contextReady());
  assert.strictEqual(denied.count('switchIdentity'), 1);

  for (const mutate of [
    value => { delete value.identityResume; },
    value => { value.identityResume.extra = true; },
    value => { value.identityResume.selectedIdentity = 'user'; },
  ]) {
    const s = world();
    s.seed('user', 'grant-user');
    s.handler = () => {
      const value = switchContext('owner', 'synchronized', 'grant-user');
      mutate(value);
      return s.ok(value);
    };
    await rejected(s.session.switchAccountIdentity('owner'), 'CONTRACT_MISSING');
    assert(s.intent());
    assert.notStrictEqual(s.session.authState().nextIdentity, 'owner');
    assert.strictEqual(s.count('enableDeviceResume'), 0);
  }
});

test('AE-ID-08', '设备范围失效只重认证，不改写其他设备或自动二次切换', async () => {
  const s = world();
  s.seed('user', 'grant-device-a');
  const otherDevice = { grantId: 'grant-device-b', deviceToken: 'other-device-token' };
  s.storage.set('test:other-device:v1', otherDevice);
  s.handler = data => {
    if (data.action === 'switchIdentity') return s.ok(switchContext('owner', 'reissueRequired', null));
    if (data.action === 'enableDeviceResume') return s.fail('REAUTH_REQUIRED');
    throw new Error('unexpected ' + data.action);
  };
  const url = await s.session.switchAccountIdentity('owner');
  assert(url.endsWith('/finance/summary/summary'));
  assert.strictEqual(s.count('switchIdentity'), 1);
  assert.strictEqual(s.count('enableDeviceResume'), 1);
  assert.strictEqual(s.count('resumeDevice'), 0);
  assert.strictEqual(s.session.authState().nextIdentity, 'owner');
  assert.strictEqual(s.session.persistenceStatus().state, 'needsRetry');
  assert(s.intent());
  assert.deepStrictEqual(s.storage.get('test:other-device:v1'), otherDevice);
});

test('AE-ID-09', '完整认证窗口过期时如实要求重认证，不延长 session/context', async () => {
  const s = world();
  s.seed('user', 'grant-stale');
  let switched = null;
  s.handler = data => {
    if (data.action === 'switchIdentity') {
      switched = switchContext('owner', 'reissueRequired', null);
      switched.contextExpiresAt = switched.serverNowMs + 120000;
      switched.sessionExpiresAt = switched.expiresAt = switched.serverNowMs + 600000;
      return s.ok(switched);
    }
    if (data.action === 'enableDeviceResume') return s.fail('REAUTH_REQUIRED');
    throw new Error('unexpected refresh/retry ' + data.action);
  };
  await s.session.switchAccountIdentity('owner');
  assert.strictEqual(s.count('switchIdentity'), 1);
  assert.strictEqual(s.count('enableDeviceResume'), 1);
  assert.strictEqual(s.count('refreshContext'), 0);
  assert.strictEqual(s.session.authState().sessionExpiresAt, switched.sessionExpiresAt);
  assert.strictEqual(s.session.authState().contextExpiresAt, switched.contextExpiresAt);
  assert(s.intent());
});

test('AE-ID-10', '老板资料待补只走老板资料，清 grant 且不产生业务 context', async () => {
  const s = world();
  s.seed('user', 'grant-user');
  s.handler = data => {
    assert.strictEqual(data.action, 'switchIdentity');
    return s.ok(profilePending('owner', 'ownerProfile'));
  };
  const url = await s.session.switchAccountIdentity('owner');
  assert(url.endsWith('/account/onboarding/onboarding'));
  assert.strictEqual(s.storage.has(RESUME_KEY), false);
  assert(s.intent());
  assert.strictEqual(s.session.authState().selectedIdentity, 'owner');
  assert.strictEqual(s.session.authState().nextStep, 'ownerProfile');
  assert.strictEqual(s.session.contextReady(), false);
  assert.notStrictEqual(s.session.authState().nextStep, 'customerProfile');

  const freshGrant = s.grant('grant-owner-new', 'owner');
  s.handler = data => {
    if (data.action === 'enableDeviceResume') return s.ok(freshGrant);
    if (data.action === 'resumeDevice') {
      return s.ok({ sessionToken: 'owner-resumed', accountId: 'account-a', nextIdentity: 'owner', sessionExpiresAt: Date.now() + 7200000 });
    }
    if (data.action === 'refreshContext') return s.ok(refreshed('owner'));
    throw new Error('unexpected ' + data.action);
  };
  s.session.authState().nextStep = 'ready';
  const continued = await s.session.continueEntry();
  assert(continued.url.endsWith('/finance/summary/summary'));
  assert.strictEqual(s.intent(), null);
  assert.deepStrictEqual(s.storage.get(RESUME_KEY), freshGrant);
  assert(s.session.contextReady());
});

async function run() {
  for (const item of tests) {
    try {
      await item.fn();
      results.push({ id: item.id, title: item.title, status: 'PASS', layer: 'L' });
      console.log('PASS ' + item.id + ' ' + item.title);
    } catch (error) {
      results.push({ id: item.id, title: item.title, status: 'FAIL', layer: 'L', error: error.stack });
      console.log('FAIL ' + item.id + ' ' + item.title + ' :: ' + error.stack);
    } finally {
      Date.now = realNow;
    }
  }
  const missing = Array.from({ length: 10 }, (_, index) => 'AE-ID-' + String(index + 1).padStart(2, '0'))
    .filter(id => !results.some(result => result.id === id));
  if (missing.length) {
    results.push({ id: 'CASE_COVERAGE', status: 'FAIL', error: 'missing=' + missing.join(',') });
    console.log('FAIL CASE_COVERAGE missing=' + missing.join(','));
  }
  const fail = results.filter(result => result.status === 'FAIL').length;
  console.log(JSON.stringify({ suite: 'account-entry-identity-pages', layer: 'L', pass: results.length - fail, fail, results }));
  console.log('PASS=' + (results.length - fail) + ' FAIL=' + fail + ' CASES=' + (results.length - fail) + '/10; W/ANDROID/IPHONE/CLOUD/C=NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

run().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});

