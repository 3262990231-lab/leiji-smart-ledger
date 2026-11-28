'use strict';
/**
 * R3-A01 · 有效本次上下文与持续恢复分离 —— L 层页面/协调器专项。
 *
 * 覆盖：R3-N04—09、N17（分角色子场景）；真实 session/cloud/页面/组件源码 + 本地 wx/云替身。
 * 不证明 W 微信模板、CLOUD、R、Android/iPhone；真实短信/部署未执行。
 */
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const token = () => crypto.randomBytes(32).toString('base64url');
const tests = [], results = [];
function test(id, scenario, fn) { tests.push({ id, scenario, fn }); }

const ROUTES = {
  user: '/pages/user/request/request',
  staff: '/pages/staff/requests/requests',
  sales: '/pages/sales/customers/customers',
  finance: '/pages/finance/summary/summary',
  admin: '/pages/finance/summary/summary',
};

function world() {
  const s = { app: { globalData: {} }, storage: new Map(), calls: [], nav: [], handler: null, toasts: [] };
  global.getApp = () => s.app;
  global.getCurrentPages = () => [];
  global.wx = {
    getStorageSync: (k) => s.storage.get(k) || '',
    setStorageSync: (k, v) => s.storage.set(k, v),
    removeStorageSync: (k) => s.storage.delete(k),
    getStorageInfoSync: () => ({ keys: [...s.storage.keys()] }),
    showLoading() {}, hideLoading() {}, showToast: (o) => s.toasts.push(o && o.title),
    showModal: () => Promise.resolve({ confirm: false }), nextTick: (cb) => cb(), pageScrollTo() {},
    redirectTo: (o) => s.nav.push(o.url), navigateTo: (o) => s.nav.push(o.url), reLaunch: (o) => s.nav.push(o.url), navigateBack() {},
    cloud: { callFunction: async (o) => { s.calls.push(o); return s.handler(o); } },
  };
  for (const p of ['utils/session-state.js', 'utils/cloud.js']) delete require.cache[require.resolve(path.join(ROOT, p))];
  s.session = require(path.join(ROOT, 'utils/session-state.js'));
  s.cloud = require(path.join(ROOT, 'utils/cloud.js'));
  s.session.beginRuntime(s.app);
  s.shape = (over = {}) => { const now = Date.now(); return Object.assign({
    accountId: 'r3-account', nextIdentity: 'user', identity: 'user', routeState: 'ready', role: 'staff',
    tenant: { tenantId: 'r3-tenant', memberId: 'r3-member' }, tenantDisplayName: '测试代理',
    bindingVersion: 1, contextVersion: 1, contextToken: token(),
    sessionExpiresAt: now + 3600000, contextExpiresAt: now + 600000, expiresAt: now + 3600000,
  }, over); };
  s.refreshed = (over = {}) => { const now = Date.now(); return Object.assign(s.shape(), {
    serverNowMs: now, sessionExpiresAt: now + 3600000, contextExpiresAt: now + 600000, expiresAt: now + 3600000,
  }, over); };
  s.short = (over = {}) => { const now = Date.now(); return Object.assign({
    contractRevision: '2.1-r5', accountId: 'r3-account', selectedIdentity: 'user', nextIdentity: 'user', nextStep: 'ready', routeState: 'ready',
    personalProfile: { displayName: '测试本人', contactPhone: '13800000000' }, personalProfileVersion: 1, onboardingVersion: 3,
    identities: { user: { profileComplete: true, serviceDraft: { shopName: '测试门店', shopAddress: '', contactPhone: '' } }, owner: { profileComplete: false, agentDraft: { tenantDisplayName: '' } } },
    identityProfile: { shopName: '测试门店', shopAddress: '' }, profileReady: true, profileDeferred: false, missingFields: [],
    sessionToken: token(), serverNowMs: now, sessionExpiresAt: now + 7200000, expiresAt: now + 7200000, contextExpiresAt: null,
    tenant: null, tenantDisplayName: null, persistentEnabled: false,
  }, over); };
  s.ok = (d) => ({ result: { code: 0, data: d } });
  s.fail = (code, extra) => ({ result: Object.assign({ code, message: code, retryable: false }, extra || {}) });
  s.count = (action) => s.calls.filter((c) => c.data.action === action).length;
  s.sequence = () => s.calls.map((c) => c.data.action);
  s.grant = () => s.storage.set('auth:device-resume:v1', {
    grantId: 'r3-grant', deviceToken: crypto.randomBytes(32).toString('hex'), revokeSecret: crypto.randomBytes(32).toString('hex'),
  });
  s.login = (over = {}) => s.session.applyContext(Object.assign(s.shape(), { sessionToken: token() }, over));
  s.handler = (o) => s.ok(o.data.action === 'refreshContext' ? s.refreshed() : {});
  s.count = (action) => s.calls.filter((c) => c.data.action === action).length;
  return s;
}

function page(s, file) {
  let def;
  global.Page = (d) => { def = d; };
  const p = path.join(ROOT, file);
  delete require.cache[require.resolve(p)];
  require(p);
  const inst = Object.assign({}, def, { data: structuredClone(def.data || {}), _unloaded: false });
  inst.setData = (patch) => { for (const [k, v] of Object.entries(patch || {})) {
    const parts = k.split('.'); let o = inst.data;
    for (const name of parts.slice(0, -1)) o = o[name] || (o[name] = {});
    o[parts.at(-1)] = v;
  } };
  if (typeof def.onLoad === 'function') def.onLoad.call(inst, {});
  return inst;
}

function component(s, file, props) {
  let def;
  global.Component = (d) => { def = d; };
  const p = path.join(ROOT, file);
  delete require.cache[require.resolve(p)];
  require(p);
  const inst = { data: Object.assign(structuredClone(def.data || {}), props || {}) };
  inst.setData = (patch) => { Object.assign(inst.data, patch || {}); };
  Object.assign(inst, def.methods || {});
  if (def.lifetimes && def.lifetimes.attached) def.lifetimes.attached.call(inst);
  inst.__def = def;
  return inst;
}

// R5：实际浮层手机号快捷验证；保留有效 context/持久失败语义。
function loginSheet(s) {
  const p = component(s, 'components/login-sheet/login-sheet.js');
  p.triggerEvent = () => {};
  p.setData({ visible: true, mode: 'wechatPhone', phone: '13800138000', termsAvailable: true, consentAccepted: true });
  return p;
}

// ---------- R3-N04 五岗位冷启动 ----------
test('R3-N04', '五岗位/双身份冷启动：合法材料自动进入、点击0、身份选择0、错误范围0', async () => {
  for (const [role, nextIdentity, identity] of [
    ['user', 'user', 'user'], ['staff', 'user', 'user'], ['sales', 'user', 'user'],
    ['finance', 'owner', 'owner'], ['admin', 'owner', 'owner'],
  ]) {
    const s = world(); s.grant();
    s.handler = (o) => {
      if (o.data.action === 'resumeDevice') return s.ok(Object.assign(s.shape({ role, nextIdentity, identity }), { sessionToken: token() }));
      if (o.data.action === 'refreshContext') return s.ok(s.refreshed({ role, nextIdentity, identity }));
      return s.ok({});
    };
    const idx = page(s, 'pages/index/index.js');
    await new Promise((r) => setImmediate(r));
    await new Promise((r) => setImmediate(r));
    assert.deepStrictEqual(s.nav, [ROUTES[role]], role + ' 落地正确且仅 1 次');
    assert.strictEqual(s.count('resumeDevice'), 1, role + ' resume 1');
    assert.strictEqual(s.count('refreshContext'), 1, role + ' refresh 1');
    assert.strictEqual(s.count('switchIdentity'), 0, role + ' 不切身份');
    assert.strictEqual(s.session.contextReady(), true, role + ' contextReady');
    assert.strictEqual(s.session.persistenceStatus().state, 'active', role + ' persistence active');
    assert.strictEqual(idx.data.loading, true, '页面未进入登录兜底');
  }
  // 错误范围：账号/租户/身份/成员任一变化均不进入
  for (const [label, over] of [
    ['account', { accountId: 'account-B' }],
    ['tenant', { tenant: { tenantId: 'other-tenant', memberId: 'r3-member' } }],
    ['role', { role: 'admin' }],
    ['member', { tenant: { tenantId: 'r3-tenant', memberId: 'other-member' } }],
  ]) {
    const sx = world();
    sx.app.globalData.auth = { sessionToken: 'old-session', accountId: 'account-A', nextIdentity: 'user',
      identity: 'user', role: 'staff', tenant: { tenantId: 'r3-tenant', memberId: 'r3-member' }, contextVersion: 1, bindingVersion: 1 };
    sx.handler = (o) => o.data.action === 'refreshContext' ? sx.ok(sx.refreshed(over)) : sx.ok({});
    await assert.rejects(() => sx.session.ensureContext(), (e) => e.code === 'SESSION_CHANGED', label + ' 变化必须拒绝');
    assert.strictEqual(sx.session.contextReady(), false, label + ' 不落地');
  }
});

// ---------- R3-N05 启用/存储失败 + 有效 context ----------
test('R3-N05', '启用/存储失败但 context 有效：自动进入 1 次、提示持续、重试不跳页、假成功 0', async () => {
  const s = world();
  s.handler = (o) => {
    if (o.data.action === 'loginOrRegister') return s.ok(s.short());
    if (o.data.action === 'enableDeviceResume') return s.fail('SERVICE_UNAVAILABLE');
    if (o.data.action === 'refreshContext') return s.ok(s.refreshed());
    return s.ok({});
  };
  const p = loginSheet(s);
  await p.onQuickPhone({ detail: { code: 'r3-phone-code' } });
  assert.strictEqual(s.nav.length, 1, '有效 context 自动进入 1 次');
  assert.strictEqual(s.nav[0], ROUTES.staff, '进入目的页（提示由目的页承载）');
  assert.strictEqual(p._quickPhoneToken, '', '手机号授权令牌清除');
  assert.strictEqual(s.session.contextReady(), true, 'contextReady');
  assert.strictEqual(s.session.persistenceStatus().state, 'needsRetry', 'persistence needsRetry');
  assert.strictEqual(s.session.authState().sessionToken === undefined, false, '短会话仍在');

  const notice = component(s, 'components/resume-notice/resume-notice.js');
  assert.strictEqual(notice.data.visible, true, '目的页提示可见');
  assert(notice.data.text.includes('本次已登录，下次自动登录尚未启用'), '提示文案');
  assert.strictEqual(notice.data.canRetry, true, '可重试');

  // 重试成功：active、提示消失、导航不变
  s.handler = (o) => {
    if (o.data.action === 'enableDeviceResume') return s.ok({ grantId: 'g-1', deviceToken: crypto.randomBytes(32).toString('hex'), revokeSecret: crypto.randomBytes(32).toString('hex') });
    if (o.data.action === 'resumeDevice') return s.ok(Object.assign(s.shape(), { sessionToken: token() }));
    if (o.data.action === 'refreshContext') return s.ok(s.refreshed());
    return s.ok({});
  };
  await notice.onRetry();
  assert.strictEqual(s.session.persistenceStatus().state, 'active', '重试后 active');
  assert.strictEqual(notice.data.visible, false, '提示消失');
  assert.strictEqual(s.nav.length, 1, '重试不跳页');

  // 存储失败但 context 有效：同样自动进入且无半写材料
  const s2 = world();
  let allowStore = false;
  const realSet = wx.setStorageSync;
  s2.handler = (o) => {
    if (o.data.action === 'loginOrRegister') return s2.ok(s2.short());
    if (o.data.action === 'enableDeviceResume') return s2.ok({ grantId: 'g-2', deviceToken: crypto.randomBytes(32).toString('hex'), revokeSecret: crypto.randomBytes(32).toString('hex') });
    if (o.data.action === 'refreshContext') return s2.ok(s2.refreshed());
    return s2.ok({});
  };
  wx.setStorageSync = (k, v) => { if (!allowStore) throw new Error('storage'); realSet(k, v); };
  const p2 = loginSheet(s2);
  await p2.onQuickPhone({ detail: { code: 'r3-phone-code-storage' } });
  wx.setStorageSync = realSet;
  assert.strictEqual(s2.nav.length, 1, '存储失败仍按有效 context 进入 1 次');
  assert(!s2.storage.has('auth:device-resume:v1'), '无半写材料');
  assert.strictEqual(s2.session.persistenceStatus().state, 'needsRetry', '存储失败 needsRetry');
});

// ---------- R3-N06 context 失败 ----------
test('R3-N06', 'context 失败/来源失效：经营进入 0、可重试、仅本次不能绕过、凭证不误清', async () => {
  const s = world(); s.grant(); s.login({ contextExpiresAt: 0 });
  const grant = s.storage.get('auth:device-resume:v1');
  s.handler = (o) => ['refreshContext', 'resumeDevice'].includes(o.data.action) ? s.fail('UNAUTHORIZED') : s.ok({});
  const out = await s.session.ensureContext().catch((e) => ({ error: e }));
  assert(out.error && out.error.code === 'UNAUTHORIZED', '失败可见');
  assert.strictEqual(s.session.contextReady(), false, '无 context 不放行');
  assert.strictEqual(s.storage.get('auth:device-resume:v1'), grant, '凭证不误清');
  assert.strictEqual(s.session.contextStatus().url, '', '无业务 url');
  // 旧“仅本次进入”不再有 UI 通道
  assert(!read('pages/account/login/login.wxml').includes('仅本次进入'), '登录页无绕过入口');
  assert(read('components/resume-notice/resume-notice.wxml').includes('重试保持登录'), '重试入口在');
  // 临时失败后可显式重试成功
  s.handler = (o) => o.data.action === 'refreshContext' ? s.ok(s.refreshed()) : s.ok({});
  const ok = await s.session.ensureContext({ retry: true });
  assert(ok.url, '显式重试成功进入');
});

// ---------- R3-N07 并发/迟到/重放 ----------
test('R3-N07', '20 并发单飞、旧世代迟到 0 回写、读重试≤1、业务写重放 0', async () => {
  const s = world(); s.grant();
  s.handler = (o) => {
    if (o.data.action === 'resumeDevice') return s.ok(Object.assign(s.shape(), { sessionToken: token() }));
    if (o.data.action === 'refreshContext') return s.ok(s.refreshed());
    return s.ok({});
  };
  const outs = await Promise.all(Array.from({ length: 20 }, () => s.session.ensureContext()));
  assert(outs.every((o) => o && o.url), '全部成功');
  assert.strictEqual(s.count('resumeDevice'), 1, 'resume 单飞');
  assert.strictEqual(s.count('refreshContext'), 1, 'refresh 单飞');

  // 旧世代迟到
  const s2 = world(); s2.login({ contextExpiresAt: 0 });
  let release;
  s2.handler = () => new Promise((r) => { release = () => r(s2.ok(s2.refreshed())); });
  const pending = s2.cloud.call('oilRequest', { action: 'list' });
  for (let i = 0; i < 8 && !release; i++) await Promise.resolve();
  s2.session.beginRuntime(s2.app);
  release();
  await assert.rejects(() => pending, (e) => e.code === 'SESSION_CHANGED');
  assert.strictEqual(s2.count('list'), 0, '迟到读不发');
  assert.strictEqual(s2.session.contextReady(), false, '旧世代不回写');

  // 读重试 1 次；业务写不重放
  const s3 = world(); s3.login(); await s3.session.ensureContext();
  s3.handler = (o) => o.data.action === 'refreshContext' ? s3.ok(s3.refreshed()) : s3.fail('CONTEXT_EXPIRED');
  await assert.rejects(() => s3.cloud.call('oilRequest', { action: 'list' }));
  assert.strictEqual(s3.count('list'), 2, '读最多两发');
  const s4 = world(); s4.login(); await s4.session.ensureContext();
  s4.handler = (o) => o.data.action === 'refreshContext' ? s4.ok(s4.refreshed()) : s4.fail('CONTEXT_EXPIRED');
  await assert.rejects(() => s4.cloud.call('oilRequest', { action: 'updateStatus', clientRequestId: 'write-key' }));
  assert.strictEqual(s4.count('updateStatus'), 1, '业务写重放 0');
});

// ---------- R3-N08 后台/边界/同身份续期 ----------
test('R3-N08', 'hide/show 后单次核实；30s 边界；同身份续期 authVersion 增量 0', async () => {
  const s = world(); let now = 1792421625343;
  const realNow = Date.now; Date.now = () => now;
  try {
    s.login({ contextExpiresAt: 0 });
    s.handler = (o) => {
      if (o.data.action === 'refreshContext') return s.ok(s.refreshed({ serverNowMs: now, sessionExpiresAt: now + 3600000, contextExpiresAt: now + 600000, expiresAt: now + 3600000 }));
      return s.ok({});
    };
    await s.session.ensureContext();
    const generation = s.app.globalData.authGeneration;
    s.session.contextTimingOnHide();
    await s.session.contextTimingOnShow();
    assert.strictEqual(s.count('refreshContext') >= 1, true, 'hide/show 后核实');
    assert.strictEqual(s.app.globalData.authGeneration, generation, '同身份续期不抬 authVersion');
    assert.strictEqual(s.session.contextReady(), true, '仍就绪');
    // 30s 边界
    const before = s.count('refreshContext');
    now += 600000 - 30001;
    await s.session.ensureContext();
    assert.strictEqual(s.count('refreshContext'), before, '30001 不刷新');
    now += 1;
    await s.session.ensureContext();
    assert.strictEqual(s.count('refreshContext'), before + 1, '30000 刷新');
  } finally { Date.now = realNow; }
});

// ---------- R3-N09 退出/撤权/双设备 outbox ----------
test('R3-N09', '退出清 context/材料/outbox 优先；不静默 wechatLogin；新账号不被旧 outbox 误清', async () => {
  const s = world();
  s.login();
  await s.session.ensureContext();
  s.storage.set('auth:device-resume:v1', { grantId: 'g-old', deviceToken: crypto.randomBytes(32).toString('hex'), revokeSecret: crypto.randomBytes(32).toString('hex') });
  s.handler = (o) => s.ok({});
  const out = await s.session.logoutAccount();
  assert.strictEqual(s.session.contextReady(), false, '退出后无 context');
  assert.strictEqual(s.session.persistenceStatus().state, 'unavailable', '退出后 persistence unavailable');
  assert(!s.storage.has('auth:device-resume:v1'), '恢复材料清除');
  assert.strictEqual(s.count('wechatLogin'), 0, '不静默微信登录');
  // 新账号登录：旧 outbox 不误清新材料
  s.handler = (o) => {
    if (o.data.action === 'loginOrRegister') return s.ok(s.short());
    if (o.data.action === 'enableDeviceResume') return s.ok({ grantId: 'g-new', deviceToken: crypto.randomBytes(32).toString('hex'), revokeSecret: crypto.randomBytes(32).toString('hex') });
    if (o.data.action === 'resumeDevice') return s.ok(Object.assign(s.shape(), { sessionToken: token() }));
    if (o.data.action === 'refreshContext') return s.ok(s.refreshed());
    return s.ok({});
  };
  const p = loginSheet(s);
  await p.onQuickPhone({ detail: { code: 'r3-phone-code-new-account' } });
  const material = s.storage.get('auth:device-resume:v1');
  assert(material && material.grantId === 'g-new', '新账号材料在位');
  // 成员停用/撤权：refresh 明确拒绝 → 无 context、材料保留待重新认证
  const s2 = world(); s2.grant(); s2.login({ contextExpiresAt: 0 });
  const grant2 = s2.storage.get('auth:device-resume:v1');
  s2.handler = (o) => ['refreshContext', 'resumeDevice'].includes(o.data.action) ? s2.fail('MEMBER_DISABLED') : s2.ok({});
  await assert.rejects(() => s2.session.ensureContext(), (e) => e.code === 'MEMBER_DISABLED');
  assert.strictEqual(s2.session.contextReady(), false, '停用不进入');
  assert.strictEqual(s2.storage.get('auth:device-resume:v1'), grant2, '材料保留（不半清）');
});

// ---------- R3-N17 未绑定浏览/落地/提示 ----------
test('R3-N17', '未绑定/开通落地不误进业务；提示不跳页；重复询问 0、下次启动 1', async () => {
  // 未绑定 context 自动进入绑定页
  const s = world(); s.grant();
  s.handler = (o) => {
    if (o.data.action === 'resumeDevice') return s.ok(Object.assign(s.shape({ routeState: 'needsBinding', identity: 'account', role: null, tenant: null, nextIdentity: 'user' }), { sessionToken: token() }));
    if (o.data.action === 'refreshContext') return s.ok(s.refreshed({ routeState: 'needsBinding', identity: 'account', role: null, tenant: null, nextIdentity: 'user' }));
    return s.ok({});
  };
  const idx = page(s, 'pages/index/index.js');
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  assert.deepStrictEqual(s.nav, ['/pages/user/request/request'], '未绑定落地客户页受限浏览');
  assert.strictEqual(s.session.isBrowsing(), true, '浏览范围不升级业务权限');
  // 持久失败提示：重试不导航
  s.app.globalData.pendingLogin = { enableKey: 'k', grantSaved: false, error: new Error('SERVICE_UNAVAILABLE') };
  s.session.applyContext(Object.assign(s.shape({ routeState: 'needsBinding', identity: 'account', role: null, tenant: null, nextIdentity: 'user' }), { sessionToken: token() }));
  const notice = component(s, 'components/resume-notice/resume-notice.js');
  assert.strictEqual(notice.data.visible, true, '绑定页提示可见');
  const navBefore = s.nav.length;
  s.handler = () => s.ok({});
  await notice.onRetry();
  assert.strictEqual(s.nav.length, navBefore, '重试不跳业务');

  // 未绑定浏览提示：同轮只一次；beginRuntime（下次启动）后可再次提示
  const s2 = world();
  s2.login({ identity: 'account', routeState: 'needsBinding', role: null, tenant: null });
  s2.session.browseUnbound();
  s2.session.requireBinding();
  assert.strictEqual(s2.app.globalData.bindingPrompted, true, '本次已提示');
  await new Promise((r) => setImmediate(r));
  const modals = [];
  // 同轮第二次不重复弹窗（bindingPrompted 保持）
  s2.session.requireBinding();
  assert.strictEqual(s2.app.globalData.bindingPrompted, true, '同轮不重置');
  s2.session.beginRuntime(s2.app);
  assert.strictEqual(s2.app.globalData.bindingPrompted, false, '下次启动可再提示');
  // 未绑定经营读写 0
  s2.login({ identity: 'account', routeState: 'needsBinding', role: null, tenant: null });
  s2.session.browseUnbound();
  await assert.rejects(() => s2.cloud.call('oilRequest', { action: 'list' }), (e) => e.code === 'BINDING_REQUIRED');
  assert.strictEqual(s2.count('list'), 0, '浏览模式经营读 0');
});

// ---------- 六落地页+资料挂载/文案 ----------
test('R3-N05/N17', 'resume-notice 仅挂六落地页+资料；旧路由无“仅本次进入”', () => {
  const pages = ['pages/user/request/request', 'pages/staff/requests/requests', 'pages/sales/customers/customers',
    'pages/finance/summary/summary', 'pages/account/bind/bind', 'pages/account/activation/activation', 'pages/common/profile/profile'];
  for (const f of pages) {
    const json = JSON.parse(read(f + '.json'));
    assert(json.usingComponents && json.usingComponents['resume-notice'] === '/components/resume-notice/resume-notice', f + ' json');
    assert(read(f + '.wxml').includes('<resume-notice'), f + ' wxml');
  }
  assert(!read('pages/account/login/login.wxml').includes('仅本次进入'), '旧登录页无仅本次进入');
  assert(read('components/resume-notice/resume-notice.wxml').includes('重试保持登录'), '重试入口在');
});

(async () => {
  for (const t of tests) {
    try { await t.fn(); results.push({ id: t.id, scenario: t.scenario, status: 'PASS', layer: 'L' }); }
    catch (e) { results.push({ id: t.id, scenario: t.scenario, status: 'FAIL', layer: 'L', error: String(e.message).slice(0, 400) }); }
  }
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const report = { suite: 'R3-A01-session-pages', layer: 'L', pass: results.length - failed, fail: failed, results,
    unverified: ['W', 'CLOUD', 'R', 'D-A', 'D-I'] };
  const at = process.argv.indexOf('--emit');
  if (at >= 0) {
    const dir = path.resolve(ROOT, process.argv[at + 1] || '');
    assert(dir.startsWith(path.join(ROOT, 'output', 'jade-v2-1', 'R3', 'A') + path.sep));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'r3-session-pages.json'), JSON.stringify(report, null, 2) + '\n');
  }
  results.forEach((r) => console.log(r.status + ' ' + r.id + ' ' + r.scenario + (r.error ? ' :: ' + r.error : '')));
  console.log('TOTAL PASS=' + report.pass + ' FAIL=' + failed);
  process.exitCode = failed ? 1 : 0;
})();
