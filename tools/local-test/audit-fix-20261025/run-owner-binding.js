'use strict';
// X 作者本地行为回归：真实页面/会话封装，隔离传输；不访问云端。
const assert = require('assert');
const { world, page } = require('../jade-v2-1/run-r4-entry-pages');
const BIND = 'pages/account/bind/bind.js';
const OWNER = '/pages/finance/summary/summary';
const tests = [];
const test = (id, title, fn) => tests.push({ id, title, fn });
const turn = () => new Promise(resolve => setImmediate(resolve));
function fixture(identity = 'user', step = 'bindAgent') {
  const s = world();
  s.step = step; s.identity = identity;
  const ready = () => s.step === 'ready';
  s.contextView = () => s.context(s.identity === 'owner' ? 'admin' : 'user', ready() ? {} : {
    nextIdentity: s.identity, identity: 'account', role: null, tenant: null,
    routeState: s.identity === 'owner' ? 'needsActivation' : 'needsBinding',
  });
  s.current = s.view(identity, step, {
    routeState: ready() ? 'ready' : identity === 'owner' ? 'needsActivation' : 'needsBinding',
    identities: {
      user: { profileComplete: step !== 'customerProfile', serviceDraft: { shopName: '已存门店', shopAddress: '已存地址', contactPhone: '' } },
      owner: { profileComplete: identity === 'owner', agentDraft: { tenantDisplayName: '已有代理' } },
    },
  });
  s.session.applyContext({ ...s.contextView(), sessionToken: 'test-short' });
  s.base = (d) => {
    if (d.action === 'getOnboarding') return s.ok(structuredClone(s.current));
    if (d.action === 'refreshContext') return s.ok(s.contextView());
    if (d.action === 'resolve') return s.ok({ valid: true, code: d.code, tenantName: '已识别代理' });
    if (d.action === 'bindV2') return s.ok({ bindingVersion: 2, requiresContextRefresh: true, tenantDisplayName: '已识别代理' });
    if (d.action === 'switchIdentity') {
      s.identity = d.identity; s.step = 'ready';
      return s.ok({ ...s.contextView(), sessionToken: 'switched-short',
        identityResume: { state: 'synchronized', grantId: 'fixture-grant', selectedIdentity: d.identity } });
    }
    return s.fail('SERVICE_UNAVAILABLE');
  };
  s.handler = s.base;
  return s;
}
async function opened(s) { const p = page(s, BIND); await p.ready; return p; }
async function codeReady(p) {
  p.setData({ codeInput: 'ZZZZZZ' });
  await p.resolveCode('ZZZZZZ');
}

test('OB-01', '旧老板直接进入绑定页，核实后回老板页且零绑定', async () => {
  const s = fixture('owner', 'ready'), p = await opened(s);
  assert.strictEqual(s.nav.at(-1)?.url, OWNER);
  assert.strictEqual(s.count('switchIdentity'), 0, '正常恢复不切身份');
  assert.strictEqual(s.count('bindV2'), 0);
  assert.strictEqual(p.data.draftReady, false);
});
test('OB-02', '旧前端版本标记缺失也必须核对客户资料', async () => {
  const s = fixture('user', 'customerProfile'), p = await opened(s);
  assert.strictEqual(s.count('getOnboarding'), 1);
  assert.strictEqual(p.data.draftReady, false);
  await codeReady(p); await p.onConfirm();
  assert.strictEqual(s.count('bindV2'), 0);
  assert(p.data.errorMessage.includes('资料'));
});
test('OB-03', '客户有老板身份时仍保留主动选择的客户分支', async () => {
  const s = fixture(); s.current.identities.owner.profileComplete = true;
  const p = await opened(s);
  assert.strictEqual(p.data.draftReady, true);
  assert.strictEqual(p.data.canSwitchOwner, true);
  assert.strictEqual(s.count('switchIdentity'), 0);
  assert.strictEqual(s.nav.length, 0);
});
test('OB-04', '主动切回老板仅走服务端切换，不重新绑定', async () => {
  const s = fixture(); s.current.identities.owner.profileComplete = true;
  const p = await opened(s); await p.onSwitchOwner();
  assert.strictEqual(s.count('switchIdentity'), 1);
  assert.strictEqual(s.calls.find(c => c.data.action === 'switchIdentity').data.identity, 'owner');
  assert.strictEqual(s.nav.at(-1)?.url, OWNER);
  assert.strictEqual(s.count('bindV2'), 0);
});
test('OB-05', '切老板被服务端拒绝不能按本地昵称或角色进入', async () => {
  const s = fixture(); s.current.identities.owner.profileComplete = true;
  const p = await opened(s);
  s.handler = d => d.action === 'switchIdentity' ? s.fail('FORBIDDEN') : s.base(d);
  await p.onSwitchOwner();
  assert.strictEqual(s.nav.length, 0); assert.strictEqual(p.data.draftReady, false);
  assert(p.data.errorMessage.includes('老板身份核实未完成'));
});
for (const [identity, step, url] of [['user', 'ready', '/pages/user/request/request'], ['owner', 'activateOwner', '/pages/account/activation/activation?setup=1']]) {
  test('OB-06-' + identity, '已有归属或待开通按原身份导航 ' + identity, async () => {
    const s = fixture(identity, step), p = await opened(s);
    assert.strictEqual(s.nav.at(-1)?.url, url); assert.strictEqual(p.data.draftReady, false);
    assert.strictEqual(s.count('bindV2') + s.count('switchIdentity'), 0);
  });
}
test('OB-07', 'nextStep ready本身不能当作老板经营凭证', async () => {
  const s = fixture('owner', 'ready');
  s.handler = d => d.action === 'refreshContext' ? s.fail('UNAUTHORIZED') : s.base(d);
  const p = await opened(s);
  assert.strictEqual(s.nav.length, 0); assert.strictEqual(p.data.draftReady, false);
  assert(p.data.errorMessage); assert.strictEqual(p.data.stateAction, 'login');
});
test('OB-08', '服务端选择身份与本地不一致时停止绑定，不猜客户', async () => {
  const s = fixture(); s.current = s.view('owner', 'ready', { routeState: 'ready' });
  const p = await opened(s); await codeReady(p); await p.onConfirm();
  assert.strictEqual(s.count('bindV2'), 0); assert.strictEqual(s.nav.length, 0);
  assert.strictEqual(p.data.stateAction, 'login');
});
test('OB-09', '资料读取失败不显示空表单或开放绑定，显式重读才恢复', async () => {
  const s = fixture(); s.handler = d => d.action === 'getOnboarding' ? s.fail('NETWORK_ERROR') : s.base(d);
  const p = await opened(s); await p.onConfirm();
  assert.strictEqual(p.data.draftReady, false); assert.strictEqual(s.count('bindV2'), 0);
  s.handler = s.base; await p.onRepairState();
  assert.strictEqual(p.data.draftReady, true); assert.strictEqual(s.count('getOnboarding'), 2);
  assert.strictEqual(p.data.savedShopName, '已存门店');
});
for (const draft of [null, { shopName: '', shopAddress: '', contactPhone: '' }, { shopName: '店', shopAddress: '', contactPhone: '123' }]) {
  test('OB-10-' + (draft === null ? 'missing' : draft.contactPhone ? 'phone' : 'name'), '已完成标记不能替代合法已保存资料', async () => {
    const s = fixture(); s.current.identities.user.serviceDraft = draft;
    const p = await opened(s); await codeReady(p); await p.onConfirm();
    assert.strictEqual(p.data.draftReady, false); assert.strictEqual(s.count('bindV2'), 0);
  });
}
test('OB-11', '旧缺资料账号通过统一入口重新认证，不伪造基础会话', async () => {
  const s = fixture('user', 'customerProfile'), p = await opened(s);
  await p.onRepairState();
  assert.strictEqual(s.nav.at(-1)?.url, '/pages/index/index');
  assert(!s.session.authState().sessionToken);
  assert.strictEqual(s.count('loginOrRegister') + s.count('switchIdentity') + s.count('bindV2'), 0);
  assert.strictEqual(await s.session.ensureContext(), null, '重新验证前不自动恢复原绑定页');
});
test('OB-12', 'R4短基础会话缺资料直接回对应资料页', async () => {
  const s = fixture('user', 'customerProfile');
  await s.auth('user', 'customerProfile'); s.handler = s.base;
  const p = await opened(s); await p.onRepairState();
  assert.strictEqual(s.nav.at(-1)?.url, '/pages/account/onboarding/onboarding');
  assert.strictEqual(s.count('bindV2') + s.count('switchIdentity'), 0);
});
test('OB-13', '客户绑定成功后才取新上下文，提交不携带前端角色', async () => {
  const s = fixture(), p = await opened(s); await codeReady(p); await p.onConfirm();
  assert.strictEqual(s.count('bindV2'), 1); assert.strictEqual(s.count('switchIdentity'), 1);
  assert.strictEqual(p.data.bound, true); assert.strictEqual(p.data.pending, false);
  const sent = s.calls.find(c => c.data.action === 'bindV2').data;
  assert.strictEqual(sent.expectedBindingVersion, 1); assert(!('role' in sent)); assert(!('tenantId' in sent));
  assert.strictEqual(s.nav.at(-1)?.url, '/pages/user/request/request');
});
test('OB-14', '十连点绑定一次，未知结果只允许原键原载荷手工重试', async () => {
  const s = fixture(), p = await opened(s); await codeReady(p);
  let release;
  s.handler = d => d.action === 'bindV2' ? new Promise(r => { release = r; }) : s.base(d);
  const attempts = Array.from({ length: 10 }, () => p.onConfirm()); await turn();
  assert.strictEqual(s.count('bindV2'), 1); release(s.fail('NETWORK_ERROR')); await Promise.all(attempts);
  assert(p.data.pending); assert(p.data.draftReady);
  p.onCodeInput({ detail: { value: 'NEW001' } }); await p.onRepairState(); await p.onSwitchOwner();
  await turn(); assert.strictEqual(s.count('bindV2'), 1); assert.strictEqual(p.data.codeInput, 'ZZZZZZ');
  s.handler = s.base; await p.onConfirm();
  const sends = s.calls.filter(c => c.data.action === 'bindV2');
  assert.strictEqual(sends.length, 2); assert.deepStrictEqual(sends[0].data, sends[1].data);
  assert.strictEqual(p.data.bound, true);
});
test('OB-15', '未知结果后原上下文变化不换key重发', async () => {
  const s = fixture(), p = await opened(s); await codeReady(p);
  s.handler = d => d.action === 'bindV2' ? s.fail('NETWORK_ERROR') : s.base(d);
  await p.onConfirm(); const sent = structuredClone(s.calls.find(c => c.data.action === 'bindV2').data);
  s.session.authState().contextToken = 'changed-token'; await p.onConfirm();
  assert.strictEqual(s.count('bindV2'), 1); assert(p.data.pending); assert.strictEqual(p.data.draftReady, false);
  assert.deepStrictEqual(p._bindPayload, sent);
});
test('OB-16', '绑定成功而身份切换失败，保留已绑定事实不再次绑定', async () => {
  const s = fixture(), p = await opened(s); await codeReady(p);
  s.handler = d => d.action === 'switchIdentity' ? s.fail('NETWORK_ERROR') : s.base(d);
  await p.onConfirm(); assert.strictEqual(p.data.bound, true); assert.strictEqual(p.data.pending, false);
  assert(p.data.errorMessage.includes('绑定已确认')); await p.onConfirm(); assert.strictEqual(s.count('bindV2'), 1);
  s.handler = s.base; await p.onContinueBound(); assert.strictEqual(s.count('bindV2'), 1);
  assert.strictEqual(s.nav.at(-1)?.url, '/pages/user/request/request');
});
test('OB-16a', '页面打开后合法轮换context必须先重核再绑定', async () => {
  const s = fixture(), p = await opened(s); await codeReady(p);
  const stale = s.session.authState().contextToken;
  s.session.authState().contextToken = 'rotated-stale-token';
  let refreshes = 0;
  s.handler = d => {
    if (d.action === 'refreshContext') {
      refreshes += 1;
      return s.ok(s.contextView());
    }
    return s.base(d);
  };
  await p.onConfirm();
  assert.strictEqual(refreshes, 1);
  assert.strictEqual(s.count('bindV2'), 1);
  const sent = s.calls.find(c => c.data.action === 'bindV2').data;
  assert(sent.contextToken && sent.contextToken !== stale && sent.contextToken !== 'rotated-stale-token');
  assert.strictEqual(p.data.bound, true);
  assert.strictEqual(s.nav.at(-1)?.url, '/pages/user/request/request');
});
const errorCases = [
  ['CONTEXT_EXPIRED', '身份已失效'], ['UNAUTHORIZED', '登录状态已失效'], ['FORBIDDEN', '客户资料'],
  ['ONBOARDING_REQUIRED', '完善资料'], ['BINDING_REQUIRED', '已有归属'], ['MEMBERSHIP_SYNC_REQUIRED', '尚未同步'],
  ['INVALID_PARAM', '无效'], ['CODE_EXPIRED', '已过期'], ['NOT_FOUND', '代理资料不可用'],
  ['VERSION_CONFLICT', '其他设备'], ['SERVICE_UNAVAILABLE', '暂不可用'], ['RETRYABLE', '尚未确认'],
];
for (const [code, message] of errorCases) test('OB-17-' + code, '分类提示并保留安全请求编号 ' + code, async () => {
  const s = fixture(), p = await opened(s); await codeReady(p);
  s.handler = d => d.action === 'bindV2' ? { result: { code, message: 'UNTRUSTED_PHONE_12345678901', requestId: 'bind-fixture-01' } } : s.base(d);
  await p.onConfirm(); assert(p.data.errorMessage.includes(message), p.data.errorMessage);
  assert(p.data.errorMessage.includes('bind-fixture-01')); assert(!p.data.errorMessage.includes('UNTRUSTED'));
  assert.strictEqual(s.count('bindV2'), 1); await turn(); assert.strictEqual(s.count('bindV2'), 1);
});
test('OB-18', '不安全请求编号不回显', async () => {
  const s = fixture(), p = await opened(s); await codeReady(p);
  s.handler = () => ({ result: { code: 'FORBIDDEN', requestId: '<script>private</script>' } });
  await p.onConfirm(); assert(!p.data.errorMessage.includes('private')); assert(!p.data.errorMessage.includes('<script>'));
});
test('OB-19', '资料读取迟到/卸载不会启用旧账号绑定', async () => {
  for (const action of ['unload', 'replace']) {
    const s = fixture(); let release;
    s.handler = d => d.action === 'getOnboarding' ? new Promise(r => { release = r; }) : s.base(d);
    const p = page(s, BIND); await turn();
    if (action === 'unload') p.onUnload();
    else { s.session.beginRuntime(s.app); s.app.globalData.auth = { accountId: 'different', sessionToken: 'different' }; }
    release(s.ok(s.current)); await p.ready;
    assert.strictEqual(p.data.draftReady, false); assert.strictEqual(s.nav.length, 0); assert.strictEqual(s.count('bindV2'), 0);
  }
});
for (const persistent of [false, true]) test('OB-20-' + persistent, '老板冷启动/有效续登录保留自动进入 ' + persistent, async () => {
  const s = world();
  if (persistent) s.storage.set('auth:device-resume:v1', { grantId: 'g-test', deviceToken: 'a'.repeat(64) });
  else s.app.globalData.auth = { sessionToken: 'owner-short', accountId: 'r4-account', nextIdentity: 'owner' };
  s.handler = d => d.action === 'resumeDevice' ? s.ok({ accountId: 'r4-account', sessionToken: 'owner-resumed', nextIdentity: 'owner', sessionExpiresAt: Date.now() + 7200000 })
    : d.action === 'refreshContext' ? s.ok(s.context('admin')) : s.fail('SERVICE_UNAVAILABLE');
  const p = page(s, 'pages/index/index.js'); await p.ready;
  assert.strictEqual(s.nav.at(-1)?.url, OWNER); assert.strictEqual(s.count('switchIdentity'), 0); assert.strictEqual(s.count('bindV2'), 0);
});
test('OB-21', '老板恢复失败留在入口提示，手动重试成功才进入', async () => {
  const s = world(); s.app.globalData.auth = { sessionToken: 'owner-short', accountId: 'r4-account', nextIdentity: 'owner' };
  s.handler = () => s.fail('NETWORK_ERROR'); const p = page(s, 'pages/index/index.js'); await p.ready;
  assert.strictEqual(s.nav.length, 0); assert(p.data.errorMessage);
  s.handler = d => d.action === 'refreshContext' ? s.ok(s.context('admin')) : s.fail('SERVICE_UNAVAILABLE');
  await p.routeByRole(true); assert.strictEqual(s.nav.at(-1)?.url, OWNER);
});
for (const selected of ['owner', 'user']) test('OB-22-' + selected, '真实本地后端手机号旧老板资格链 ' + selected, async () => {
  const native = Date.now;
  try {
    const b = require('../jade-v2-1/run-r4-entry-auth');
    const account = b.h.account('offline-legacy-owner', { initialIdentity: 'owner', lastIdentity: selected });
    const entitlement = { _id: 'offline-owner', accountId: account._id, tenantId: 'offline-tenant', state: 'active', version: 1 };
    const credentialId = 'cred_phone_' + b.rules.hashToken(b.phone).slice(0, 32);
    b.reset({ accounts: [account], account_credentials: [{ _id: credentialId, accountId: account._id, kind: 'phone', phoneE164: b.phone }], owner_entitlements: [entitlement] });
    const login = await b.entry(await b.challenge()); assert.strictEqual(login.code, 0);
    const s = world(); s.handler = async (d, name) => {
      assert.strictEqual(name, 'authAccount', '老板分流不应调用代理绑定');
      return { result: await b.auth.main(d) };
    };
    if (selected === 'owner') {
      const context = await b.call('refreshContext', { sessionToken: login.data.sessionToken, clientRequestId: b.key() });
      assert.strictEqual(context.code, 0);
      s.session.applyContext({ ...context.data, sessionToken: login.data.sessionToken });
    } else await s.session.completeLogin(login.data, s.app.globalData.authGeneration);
    const p = await opened(s);
    if (selected === 'user') {
      assert.strictEqual(p.data.draftReady, false); assert.strictEqual(p.data.stateAction, 'profile');
      assert.strictEqual(s.nav.length, 0); assert.strictEqual(p.data.canSwitchOwner, true);
      await p.onSwitchOwner(); assert.strictEqual(s.count('switchIdentity'), 1);
    } else assert.strictEqual(s.count('switchIdentity'), 0);
    assert.strictEqual(s.nav.at(-1)?.url, OWNER);
    assert.deepStrictEqual(b.rows('owner_entitlements'), [entitlement]);
    assert.strictEqual(b.rows('tenant_memberships').length, 0);
    assert(b.rows('users').every(row => row.accountId === account._id && String(row._id).indexOf('bridge_') === 0),
      'only the account compatibility bridge is allowed');
    assert(!b.rows('accounts')[0].onboardingRevision, '不迁移旧账号');
  } finally { Date.now = native; }
});
test('OB-23', '模板隐藏未就绪绑定表单，资料/老板操作实际可达', async () => {
  const fs = require('fs'), path = require('path');
  const text = fs.readFileSync(path.resolve(__dirname, '../../../pages/account/bind/bind.wxml'), 'utf8');
  const nodes = [], stack = [];
  for (const token of text.matchAll(/<\/?[\w-]+\b[^>]*>/g)) {
    const raw = token[0]; if (raw.startsWith('</')) { stack.pop(); continue; }
    const attrs = Object.fromEntries([...raw.matchAll(/([\w:@-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    const n = { attrs, parents: [...stack] }; nodes.push(n); if (!raw.endsWith('/>')) stack.push(n);
  }
  const evalAttr = (v, d) => Function('d', 'with(d){return (' + v.replace(/^\{\{|\}\}$/g, '') + ')}')(d);
  const reachable = (handler, d) => nodes.some(n => n.attrs.bindtap === handler
    && [...n.parents, n].every(x => !x.attrs['wx:if'] || evalAttr(x.attrs['wx:if'], d))
    && (!n.attrs.disabled || !evalAttr(n.attrs.disabled, d)));
  const s = fixture('user', 'customerProfile'); s.current.identities.owner.profileComplete = true;
  const p = await opened(s);
  assert(reachable('onRepairState', p.data)); assert(reachable('onSwitchOwner', p.data));
  assert(!reachable('onConfirm', p.data)); assert(!reachable('onSkip', p.data));
  const t = fixture(), q = await opened(t); await codeReady(q);
  assert(reachable('onConfirm', q.data)); assert(reachable('onSkip', q.data));
  q.setData({ pending: true }); assert(!reachable('onSkip', q.data)); assert(!reachable('onSwitchOwner', q.data));
});
test('OB-24', '重新核对时资料已完成，进入下一步且不重复保存', async () => {
  const s = fixture('user', 'customerProfile');
  await s.auth('user', 'customerProfile'); s.handler = s.base;
  const p = await opened(s);
  s.step = 'bindAgent'; s.current.nextStep = 'bindAgent'; s.current.identities.user.profileComplete = true;
  await p.onRepairState();
  assert.strictEqual(s.nav.at(-1)?.url, '/pages/account/bind/bind');
  assert.strictEqual(s.count('completeIdentityProfile') + s.count('bindV2') + s.count('switchIdentity'), 0);
});

async function run() {
  const results = [];
  for (const t of tests) {
    try { await t.fn(); results.push({ id: t.id, title: t.title, status: 'PASS' }); console.log('PASS ' + t.id + ' ' + t.title); }
    catch (e) { results.push({ id: t.id, title: t.title, status: 'FAIL', error: e.message }); console.log('FAIL ' + t.id + ' ' + t.title + ': ' + e.message); }
  }
  const fail = results.filter(r => r.status === 'FAIL').length;
  console.log(JSON.stringify({ suite: 'owner-binding', pass: results.length - fail, fail, total: results.length, results }));
  process.exitCode = fail ? 1 : 0;
  return results;
}
if (require.main === module) run().catch(e => { console.error(e.stack); process.exitCode = 1; });
module.exports = { run };
