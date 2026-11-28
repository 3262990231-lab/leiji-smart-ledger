/** JADE-01-A01行为回归。独立本地夹具，不代表微信渲染、真云或设备证据。 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mock = require('./mock-wx');
mock.install();
const state = mock.state;
const ROOT = mock.ROOT;
const CONFIG = require('../../utils/config');
const session = require('../../utils/session-state');
const cache = require('../../utils/cache');
const cloud = require('../../utils/cloud');
const nav = require('../../utils/nav');
const swipe = require('../../utils/swipe');
const scale = require('./scale-map');
const cases = [];
const liveComponents = [];
const originalGetPages = global.getCurrentPages;
const MODULE_ROOTS = ['pages/index/index.js', 'components/top-nav/top-nav.js', 'components/bottom-nav/bottom-nav.js'];
// 逐条走生产相对依赖，而非借Node的JSON模块支持冒充微信可加载。
function wechatDependencyGraph(overrides = {}) {
  const visited = new Set();
  function visit(file) {
    if (visited.has(file)) return;
    assert(file.endsWith('.js'), '微信JS模块不能导入非JS: ' + file);
    assert(fs.existsSync(path.join(ROOT, file)), '依赖不存在: ' + file);
    visited.add(file);
    const source = Object.prototype.hasOwnProperty.call(overrides, file) ? overrides[file] : text(file);
    const imports = [...source.matchAll(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g)];
    assert.strictEqual(imports.length, (source.match(/\brequire\s*\(/g) || []).length, '禁止动态模块依赖: ' + file);
    for (const match of imports) {
      const target = match[2];
      assert(target.startsWith('.'), '依赖必须显式相对路径: ' + file + ' -> ' + target);
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target));
      assert(!resolved.startsWith('../') && !path.posix.isAbsolute(resolved), '依赖越界: ' + resolved);
      visit(path.posix.extname(resolved) ? resolved : resolved + '.js');
    }
  }
  MODULE_ROOTS.forEach(visit);
  return visited;
}
function test(id, desc, fn) { cases.push({ id, desc, fn }); }
function text(file) { return fs.readFileSync(path.join(ROOT, file), 'utf8'); }
function identity(role = 'user', tenant = 'leicheng', openid = 'fixture-account') {
  return session.updateSession({ openid, role, profile: {}, attribution: tenant ? { tenantId: tenant } : null });
}
function component(name, props) {
  const cfg = mock.loadComponent('components/' + name + '/' + name + '.js');
  const comp = mock.instantiateComponent(cfg, props);
  comp.attached(); liveComponents.push({ cfg, comp });
  return comp;
}
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
async function refused(promise, code) { await assert.rejects(promise, err => err.code === code); }

[
  ['JF-01', '旧ok:true返回data', { ok: true, data: { value: 1 } }, null],
  ['JF-02', '旧ok:false即使code=0仍拒绝', { ok: false, code: 0, data: { value: 1 } }, 'INTERNAL'],
  ['JF-03', '数值code:0返回data', { code: 0, data: { value: 1 } }, null],
  ['JF-04', '字符串code:"0"不是成功', { code: '0' }, 'INTERNAL'],
  ['JF-05', '业务错误码原样拒绝', { code: 'FORBIDDEN', message: '无权限' }, 'FORBIDDEN'],
  ['JF-06', '空对象不是成功', {}, 'INTERNAL'],
  ['JF-07', '缺少信封不是成功', undefined, 'INTERNAL'],
  ['JF-08', '数组畸形信封不是成功', [], 'INTERNAL'],
  ['JF-09', 'boolean ok优先于矛盾code', { ok: true, code: 'FORBIDDEN', data: { value: 1 } }, null],
  ['JF-10', '非boolean ok仅按数值code判定', { ok: 'false', code: 0, data: { value: 1 } }, null],
].forEach(([id, desc, envelope, error]) => test(id, desc, async () => {
  state.handler = () => ({ result: envelope });
  const work = cloud.call('fixture', { action: 'read' }, { loading: true });
  if (error) await refused(work, error); else assert.deepStrictEqual(await work, { value: 1 });
  assert.strictEqual(state.loadingShown, 0);
  assert.deepStrictEqual(state.cloudCalls[0], { name: 'fixture', data: { action: 'read' } });
}));
test('JF-11', '网络失败单独归类且加载复位', async () => {
  state.handler = () => { throw new Error('offline'); };
  await refused(cloud.call('fixture', {}, { loading: true }), 'NETWORK_ERROR');
  assert.strictEqual(state.loadingShown, 0);
});
test('JF-12', '慢响应在换账号后不能交给调用页', async () => {
  const wait = deferred(); state.handler = () => wait.promise;
  const work = cloud.call('fixture', {}, { loading: true });
  identity('user', 'leicheng', 'other-account');
  wait.resolve({ result: { ok: true, data: { private: 'old' } } });
  await refused(work, 'SESSION_CHANGED'); assert.strictEqual(state.loadingShown, 0);
});
test('JF-13', '同账号换租户也拒绝旧响应', async () => {
  const wait = deferred(); state.handler = () => wait.promise;
  const work = cloud.call('fixture'); identity('user', 'other-tenant');
  wait.resolve({ result: { code: 0, data: 'old-tenant' } });
  await refused(work, 'SESSION_CHANGED');
});
test('JF-14', '同账号换角色也拒绝旧响应', async () => {
  const wait = deferred(); state.handler = () => wait.promise;
  const work = cloud.call('fixture'); identity('finance');
  wait.resolve({ result: { ok: true, data: 'old-role' } });
  await refused(work, 'SESSION_CHANGED');
});
test('JF-15', '品牌只显示完整文字，空代理仅磊记', () => {
  const brand = component('brand-mark', {});
  assert.strictEqual(brand.data.name, '磊记');
  brand.setData({ agentName: '莆田' }); assert.strictEqual(brand.data.name, '磊记 · 莆田');
  brand.setData({ agentName: 'vxggq5-c72973' }); assert.strictEqual(brand.data.name, '磊记');
  brand.setData({ agentName: '  ' }); assert.strictEqual(brand.data.name, '磊记');
  const src = text('components/brand-mark/brand-mark.wxml');
  assert(!/<image|<button|bindtap|catchtap/.test(src));
  assert(src.includes('aria-label="{{readingName}}"') && src.includes('aria-hidden="{{true}}"'));
});
test('JF-16', '品牌13px/500且深浅底只改变字色，长名不截断', () => {
  const name = '很长的区域代理名称'.repeat(5);
  const brand = component('brand-mark', { agentName: name });
  assert.strictEqual(brand.data.name, '磊记 · ' + name);
  assert(brand.data.textStyle.includes('#173E32'));
  brand.setData({ tone: 'jade' }); assert(brand.data.textStyle.includes('#FFFFFF'));
  const css = text('components/brand-mark/brand-mark.wxss');
  assert(/font-size:\s*13px/.test(css) && /font-weight:\s*500/.test(css));
  assert(!/background\s*:|text-overflow\s*:\s*ellipsis/.test(css));
  assert(/word-break:\s*break-word/.test(css));
});
test('JF-17', '四格实际可达，移除注册路由的负例仍不渲染死入口', () => {
  assert.deepStrictEqual(CONFIG.NAV.byRole.user, ['fuel', 'progress', 'about', 'home']);
  const actual = nav.availableKeys('user');
  assert.deepStrictEqual(actual, ['fuel', 'progress', 'about', 'home']);
  const missingRoutes = require('../../app.json').pages.filter(p => p !== 'pages/user/progress/progress');
  assert.deepStrictEqual(nav.availableKeys('user', missingRoutes), ['fuel', 'about', 'home']);
  const plannedRoutes = require('../../app.json').pages;
  assert.deepStrictEqual(nav.availableKeys('user', plannedRoutes), CONFIG.NAV.byRole.user);
  assert.strictEqual(CONFIG.NAV.items.home.label, '我的');
});
test('JF-18', 'V2 五岗位导航：工作人员2/财务4/老板4（DEC-01 财务经营同级；禁角色/代理由页面层拒绝；JADE-03-A05 起财务含统计与客户）', () => {
  assert.deepStrictEqual(nav.availableKeys('staff'), ['order', 'record']);
  assert.deepStrictEqual(nav.availableKeys('finance'), ['ledger', 'order', 'stats', 'user']);
  assert.deepStrictEqual(nav.availableKeys('admin'), ['ledger', 'order', 'stats', 'user']);
});
test('JF-19', '未知role或tenant无导航，页面fallback不能伪造管理身份', () => {
  identity('ghost'); assert.strictEqual(nav.roleOf('admin'), '');
  assert.strictEqual(component('bottom-nav', { role: 'admin' }).data.items.length, 0);
  identity('admin', ''); assert.strictEqual(nav.roleOf('admin'), '');
  assert.strictEqual(nav.landingUrl(nav.roleOf('admin')), '/pages/index/index');
  identity('user'); assert.strictEqual(component('bottom-nav', { role: 'admin' }).data.items.length, 0);
});
test('JF-20', '底栏未知key无动作，当前格不重建，其他可达格跳转', async () => {
  const bar = component('bottom-nav', { role: 'user', active: 'fuel', jade: true });
  for (const key of ['fuel', 'missing', 'stats']) await bar.onTap({ currentTarget: { dataset: { key } } });
  assert.strictEqual(state.navCalls.length, 0);
  await bar.onTap({ currentTarget: { dataset: { key: 'about' } } });
  assert.deepStrictEqual(state.navCalls, [{ type: 'redirectTo', url: CONFIG.NAV.items.about.url }]);
});
test('JF-21', '底栏用户48px/管理44px热区和底部安全区有实际绑定', () => {
  const bar = component('bottom-nav', { active: 'fuel', jade: true });
  assert(bar.data.items[0].style.includes('min-height:48px'));
  assert(bar.data.spacerStyle.includes('env(safe-area-inset-bottom)'));
  assert(bar.data.barStyle.includes(CONFIG.THEME.jade.surface));
  identity('finance'); bar.setData({ active: 'ledger' });
  assert(bar.data.items[0].style.includes('min-height:44px'));
  for (const width of [320, 375, 430]) {
    assert(width / 4 >= 48); assert(width / 3 >= 44);
  }
});
test('JF-22', '身份变化通知真实组件立即清除旧角色入口', () => {
  const bar = component('bottom-nav', { role: 'user', active: 'fuel', jade: true });
  assert.strictEqual(bar.data.items.length, 4);
  identity('finance'); assert.strictEqual(bar.data.items.length, 0);
  bar.setData({ role: 'finance', active: 'ledger' });
  assert.deepStrictEqual(bar.data.items.map(i => i.key), ['ledger', 'order', 'stats', 'user']);
  identity('finance', ''); assert.strictEqual(bar.data.items.length, 0);
});
test('JF-23', '底栏未保存守卫拒绝离开，等待期间换身份不跳转', async () => {
  const bar = component('bottom-nav', { role: 'user', active: 'fuel', jade: true });
  global.getCurrentPages = () => [{ beforeLeave: async () => false }];
  await bar.onTap({ currentTarget: { dataset: { key: 'home' } } }); assert.strictEqual(state.navCalls.length, 0);
  const wait = deferred(); global.getCurrentPages = () => [{ beforeLeave: () => wait.promise }];
  const work = bar.onTap({ currentTarget: { dataset: { key: 'home' } } });
  identity('user', 'other-tenant'); wait.resolve(true); await work;
  assert.strictEqual(state.navCalls.length, 0);
});
test('JF-24', '用户横滑遵循可达相邻格，管理与未知身份不响应', () => {
  function gesture(key) { const t = swipe.createTracker(); swipe.touchStart(t, { touches: [{ clientX: 300, clientY: 50 }], timeStamp: 1000 }); return swipe.touchEnd(t, { changedTouches: [{ clientX: 180, clientY: 51 }], timeStamp: 1100 }, key); }
  assert.strictEqual(gesture('fuel').targetKey, 'progress'); assert.strictEqual(gesture('progress').targetKey, 'about');
  assert.strictEqual(gesture('home'), null);
  identity('staff'); assert.strictEqual(gesture('fuel'), null);
  identity('user', ''); assert.strictEqual(gesture('fuel'), null);
});
test('JF-25', '横滑跳转也调用未保存守卫且防伪造目标', async () => {
  const target = { targetKey: 'home', url: CONFIG.NAV.items.home.url };
  assert.strictEqual(await swipe.navigate({ beforeLeave: async () => false }, target), false);
  assert.strictEqual(await swipe.navigate(null, { targetKey: 'home', url: '/pages/admin/users/users' }), false);
  assert.strictEqual(state.navCalls.length, 0);
  assert.strictEqual(await swipe.navigate({ beforeLeave: async () => true }, target), true);
  assert.strictEqual(state.navCalls[0].url, target.url);
});
test('JF-26', '顶栏墨玉深浅底、胶囊避让、48/44px热区，旧样式仍保持', () => {
  const top = component('top-nav', { jade: true, tone: 'jade', showBrand: true });
  assert(top.data.navStyle.includes('#173E32') && top.data.navStyle.includes('color:#FFFFFF'));
  assert(top.data.touchStyle.includes('width:48px'));
  assert.strictEqual(top.data.jadeClasses, 'jade jade--user');
  assert(top.data.navBarStyle.includes('padding-right:12px'));
  top.setData({ tone: 'light', density: 'manage' });
  assert.strictEqual(top.data.jadeClasses, 'jade jade--manage');
  assert(top.data.navStyle.includes('background:#FFFFFF') && top.data.touchStyle.includes('width:44px'));
  top.setData({ jade: false }); assert(top.data.navStyle.includes(CONFIG.THEME.primary));
});
test('JF-27', '顶栏长代理名按实际测量高度更新占位', () => {
  const top = component('top-nav', { jade: true, showBrand: true });
  top.createSelectorQuery = () => ({ select() { return this; }, boundingClientRect(fn) { fn({ height: 112 }); return this; }, exec() {} });
  top.setData({ agentName: '代理'.repeat(40) });
  assert.strictEqual(top.data.navSpacerStyle, 'height:112px;');
});
test('JF-28', '顶栏返回使用同一未保存守卫，未知身份回安全入口', async () => {
  const top = component('top-nav', { jade: true, showBack: true });
  global.getCurrentPages = () => [{}, { beforeLeave: async () => false }];
  await top.onBack(); assert.strictEqual(state.back, 0);
  global.getCurrentPages = () => [{}, { beforeLeave: async () => true }];
  await top.onBack(); assert.strictEqual(state.back, 1);
  identity('ghost'); global.getCurrentPages = () => [{}];
  await top.onBack(); assert.strictEqual(state.navCalls[0].url, '/pages/index/index');
});
test('JF-29', '旧缓存/视图键失效；新键含账号角色租户查询作用域', () => {
  state.storage['cache:home:fixture-account'] = { at: Date.now(), data: { old: true } };
  state.app.globalData.sessionViewState['view:fixture-account:/home'] = { old: true };
  assert.strictEqual(cache.read('home'), null); assert.strictEqual(session.read('/home'), null);
  cache.write('/progress?section=current', { list: ['current'] });
  cache.write('/progress?section=history', { list: ['history'] });
  assert.deepStrictEqual(cache.read('/progress?section=current').data.list, ['current']);
  assert.deepStrictEqual(cache.read('/progress?section=history').data.list, ['history']);
  assert(cache.keyOf('home').includes('["fixture-account","user","leicheng","home"]'));
});
test('JF-30', '换租户清缓存/草稿/旧代理码/脏标记，不重读旧内容', () => {
  cache.write('home', { private: 1 }); const key = cache.keyOf('home');
  cache.markDirty('home'); session.write('/home', { scrollTop: 40 });
  state.app.globalData.sessionDrafts = { amount: '100' }; state.app.globalData.agentCode = 'ZZZZZZ';
  state.storage.agent_code = { code: 'ZZZZZZ' };
  identity('user', 'other-tenant');
  assert(!state.storage[key]); assert.strictEqual(cache.read('home'), null);
  assert.strictEqual(session.read('/home'), null); assert.strictEqual(cache.isDirty('home'), false);
  assert.deepStrictEqual(state.app.globalData.sessionDrafts, {});
  assert.strictEqual(state.app.globalData.agentCode, ''); assert(!state.storage.agent_code);
});
test('JF-31', '同账号换角色/账号切换均清缓存，旧请求票据不能写新身份', () => {
  const ticket = cache.capture(); cache.write('home', { private: 1 });
  identity('finance'); assert.strictEqual(cache.read('home'), null);
  cache.write('home', { private: 'old' }, ticket); assert.strictEqual(cache.read('home'), null);
  cache.write('home', { private: 'finance' }); identity('finance', 'leicheng', 'other-account');
  assert.strictEqual(cache.read('home'), null);
});
test('JF-32', '未知身份不持久化数据，停用/删用户不提供入口', () => {
  identity('user', ''); cache.write('home', { old: 1 }); session.write('/home', { old: 1 });
  assert.strictEqual(cache.keyOf('home'), ''); assert.strictEqual(session.read('/home'), null);
  identity(); state.app.globalData.profile.is_active = false; assert.strictEqual(nav.roleOf('admin'), '');
  identity(); state.app.globalData.profile.deleted = true; assert.strictEqual(nav.roleOf('admin'), '');
});
test('JF-33', '缓存读写为副本，新鲜期/脏标记仍生效', () => {
  const data = { list: ['original'] }; cache.write('home', data); data.list[0] = 'changed';
  const copy = cache.read('home'); copy.data.list[0] = 'read-mutation';
  assert.deepStrictEqual(cache.read('home').data.list, ['original']);
  assert.strictEqual(cache.shouldFetch('home'), false); cache.markDirty('home');
  assert.strictEqual(cache.shouldFetch('home'), true); cache.clearDirty('home');
  assert.strictEqual(cache.shouldFetch('home'), false);
  assert.strictEqual(cache.isFresh({ at: Date.now() - cache.TTL_MS - 1 }), false);
});
test('JF-34', '作用域样式不覆盖旧管理页；import与字号源码可追溯', () => {
  const resolver = scale.appResolver(); assert.strictEqual(resolver.audit().ok, true);
  assert(resolver.rules.some(r => r.source.startsWith('styles/jade.wxss:') && r.unit === 'px'));
  const jade = scale.parseRules(text('styles/jade.wxss'), 'styles/jade.wxss');
  assert(jade.every(r => /^\.jade(?:[ .:-]|$)/.test(r.selector)));
  assert.strictEqual(CONFIG.THEME.primary, '#7EDA84');
  assert.strictEqual(resolver.scanWxml('<view class="card"><text>旧正文</text></view>')[1].unit, 'rpx');
});
test('JF-35', '320/375/430的用户/管理双密度px不随屏宽缩水', () => {
  const resolver = scale.appResolver();
  for (const width of [320, 375, 430]) for (const density of ['user', 'manage']) {
    const nodes = resolver.scanWxml('<view class="jade jade--' + density + '"><text class="jade-body">正文</text><text class="jade-value">100</text><button class="jade-button">提交</button></view>', { width });
    assert.strictEqual(nodes[1].sizePx, density === 'user' ? 18 : 16);
    assert.strictEqual(nodes[2].sizePx, density === 'user' ? 40 : 26);
    assert.strictEqual(nodes[3].sizePx, density === 'user' ? 18 : 16);
    assert.strictEqual(nodes[2].weight, 600);
  }
});
test('JF-36', '解析器正确处理后代/多类选择器优先级并在无jade时不泄漏', () => {
  const resolver = scale.createResolver('.jade .jade-body {font-size:18px;} .jade--manage .jade-body {font-size:16px;} .jade-body {font-size:10px;} .jade.jade--user .jade-body {font-weight:600;}');
  assert.strictEqual(resolver.scanWxml('<view class="jade jade--user"><text class="jade-body">字</text></view>')[1].sizePx, 18);
  assert.strictEqual(resolver.scanWxml('<view class="jade jade--user"><text class="jade-body">字</text></view>')[1].weight, 600);
  assert.strictEqual(resolver.scanWxml('<view class="jade--manage"><text class="jade-body">字</text></view>')[1].sizePx, 16);
  assert.strictEqual(resolver.scanWxml('<text class="jade-body">字</text>')[0].sizePx, 10);
});
test('JF-37', '旧fs-40篡改负例仍拒绝，unsupported字体/条件/import不静默放行', () => {
  const app = text('app.wxss');
  assert.strictEqual(scale.createResolver(app.replace(/(\.fs-40\s*\{\s*font-size:\s*)40rpx/, '$124rpx')).audit().ok, false);
  for (const bad of ['\n#unknown {font-size:24px;}', '\n.bad {font-size:1em;}', '\n@media (min-width:1px) {.bad {font-size:10px;}}', '\n@import "missing-jade-fixture.wxss";']) {
    assert.strictEqual(scale.createResolver(app + bad).audit().ok, false);
  }
});
test('JF-38', '文字前景对比、债务红与普通支出分离，状态不只依赖颜色', () => {
  const t = CONFIG.THEME.jade;
  function luminance(hex) { const c = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return c[0] * .2126 + c[1] * .7152 + c[2] * .0722; }
  function ratio(a, b) { const v = [luminance(a), luminance(b)].sort((x, y) => y - x); return (v[0] + .05) / (v[1] + .05); }
  for (const [fg, bg] of [[t.text, t.page], [t.muted, t.surface], [t.surface, t.action], [t.surface, t.brand], [t.debt, t.debtBg], [t.goldInk, t.goldBg]]) assert(ratio(fg, bg) >= 4.5, fg + '/' + bg);
  assert.strictEqual(t.debt, '#C5221F'); assert.notStrictEqual(t.expense, t.debt);
  const css = text('styles/jade.wxss');
  for (const status of ['pending', 'accepted', 'confirmed', 'closed']) assert(new RegExp('\\.jade-' + status + '\\s*\\{[^}]*border-left: 4px').test(css));
});
test('JF-39', '系统大字/安全区基础策略无固定文字高度与省略，品牌辅助名称只读一次', () => {
  const css = text('styles/jade.wxss');
  assert(/\.jade \.jade-button \{[^}]*min-height: 54px/.test(css));
  assert(!/animation\s*:|text-overflow\s*:\s*ellipsis/.test(css));
  assert(css.includes('env(safe-area-inset-bottom)'));
  const brand = text('components/brand-mark/brand-mark.wxml');
  assert.strictEqual((brand.match(/aria-label=/g) || []).length, 1);
});

// R2-CI-TRIAGE-20261016：完整协议隔离负例；不是靠缺期限导致错误的假覆盖。
function r2Context(role, over) {
  const now = Date.now(), selected = role === 'admin' ? 'owner' : 'user';
  return Object.assign({ contractRevision: '2.1', authRevision: 'R2', serverNowMs: now, accountId: 'fixture-account', nextIdentity: selected,
    identity: selected, role, tenant: { tenantId: 'leicheng', memberId: selected === 'owner' ? null : 'fixture-member' },
    tenantDisplayName: '测试代理', contextToken: require('crypto').randomBytes(32).toString('base64url'),
    routeState: 'ready', bindingVersion: 1, contextVersion: 1, sessionExpiresAt: now + 3600000,
    contextExpiresAt: now + 300000, expiresAt: now + 3600000, needsBinding: false, needsActivation: false }, over || {});
}
function r2ShortSession(role) {
  state.app = { globalData: {} }; session.beginRuntime(state.app);
  state.app.globalData.auth = { accountId: 'fixture-account', accountRef: 'fixture-account', nextIdentity: role === 'admin' ? 'owner' : 'user',
    sessionToken: require('crypto').randomBytes(32).toString('base64url'), sessionExpiresAt: Date.now() + 3600000 };
  session.capture(); // 初始化该App的空身份快照；随后放入的草稿才属于被测响应前状态。
}
test('JF-40', '完整R2未知岗位/缺字段/缺租户显式拒绝，五岗位合法且非法响应不覆写旧身份或清草稿', async () => {
  for (const [label, over] of [['missing-field', { contextToken: null }], ['unknown-role', { role: 'ghost' }], ['missing-tenant', { tenant: null }]]) {
    r2ShortSession('user'); const before = JSON.stringify(session.authState()), start = state.cloudCalls.length;
    state.app.globalData.sessionDrafts = { fixture: '保留' };
    state.handler = (name, request) => { assert.strictEqual(name + ':' + request.action, 'authAccount:refreshContext'); return { result: { code: 0, data: r2Context('user', over) } }; };
    const entry = mock.instantiate(mock.loadPage('pages/index/index.js'));
    try {
      await entry.routeByRole(); assert.strictEqual(entry.data.loading, false); assert(entry.data.errorMessage);
      assert.strictEqual(session.contextStatus().error.code, 'CONTRACT_MISSING');
      assert.strictEqual(session.contextStatus().state, 'failedRetryable'); assert.strictEqual(state.navCalls.length, 0);
      assert.strictEqual(JSON.stringify(session.authState()), before); assert.deepStrictEqual(state.app.globalData.sessionDrafts, { fixture: '保留' });
      assert.deepStrictEqual(state.cloudCalls.slice(start).map(c => c.name + ':' + c.data.action), ['authAccount:refreshContext']);
      console.log('TRACE JF-40 ' + label + ' refresh=1 navigation=0 error=' + entry.data.errorMessage);
    } finally { entry.onUnload(); }
  }
  for (const role of ['user', 'staff', 'sales', 'finance', 'admin']) {
    r2ShortSession(role); const start = state.cloudCalls.length, navStart = state.navCalls.length;
    state.handler = (name, request) => { assert.strictEqual(name + ':' + request.action, 'authAccount:refreshContext'); return { result: { code: 0, data: r2Context(role) } }; };
    const entry = mock.instantiate(mock.loadPage('pages/index/index.js'));
    try {
      await entry.routeByRole(); assert.strictEqual(nav.roleOf(), role); assert.strictEqual(session.contextStatus().state, 'ready');
      assert.deepStrictEqual(state.navCalls.slice(navStart).map(c => c.url), [nav.landingUrl(role)]);
      assert.deepStrictEqual(state.cloudCalls.slice(start).map(c => c.data.action), ['refreshContext']);
    } finally { entry.onUnload(); }
  }
  r2ShortSession('user'); session.applyContext(Object.assign(r2Context('user'), { sessionToken: session.authState().sessionToken }));
  state.app.globalData.sessionDrafts = { fixture: '原草稿' }; cache.write('home', { private: 2 }); const key = cache.keyOf('home');
  const before = JSON.stringify(session.authState()), generation = state.app.globalData.authGeneration, who = session.currentIdentity().signature;
  const invalid = Object.assign(r2Context('ghost'), { sessionToken: session.authState().sessionToken });
  assert.throws(() => session.applyContext(invalid), e => e.code === 'CONTRACT_MISSING');
  state.handler = () => ({ result: { code: 0, data: r2Context('ghost') } });
  await refused(session.ensureContext({ force: true }), 'CONTRACT_MISSING');
  assert.strictEqual(JSON.stringify(session.authState()), before); assert.strictEqual(session.currentIdentity().signature, who);
  assert.strictEqual(state.app.globalData.authGeneration, generation); assert.deepStrictEqual(state.app.globalData.sessionDrafts, { fixture: '原草稿' });
  assert.deepStrictEqual(state.storage[key].data, { private: 2 });
});
test('JF-41', '真实登录authenticate→enable→resume→refresh先清旧缓存，更新新账号；同身份续期反而保状态', async () => {
  cache.write('home', { private: 1 }); const oldKey = cache.keyOf('home'); assert(state.storage[oldKey]);
  state.storage['preference:scale'] = 'large';
  const secret = () => require('crypto').randomBytes(32).toString('hex');
  const short = () => ({ contractRevision: '2.1', accountId: 'new-account', nextIdentity: 'user', routeState: 'ready',
    sessionToken: require('crypto').randomBytes(32).toString('base64url'), sessionExpiresAt: Date.now() + 3600000, expiresAt: Date.now() + 3600000 });
  let oldClearedBeforeFirst = false;
  state.handler = (name, request) => {
    assert.strictEqual(name, 'authAccount');
    if (request.action === 'wechatLogin') { oldClearedBeforeFirst = !state.storage[oldKey]; assert(oldClearedBeforeFirst); return { result: { code: 0, data: short() } }; }
    if (request.action === 'enableDeviceResume') return { result: { code: 0, data: { grantId: 'fixture-grant', deviceToken: secret(), revokeSecret: secret(), enabled: true } } };
    if (request.action === 'resumeDevice') return { result: { code: 0, data: short() } };
    assert.strictEqual(request.action, 'refreshContext');
    return { result: { code: 0, data: r2Context('finance', { accountId: 'new-account', tenant: { tenantId: 'new-agent', memberId: 'new-member' }, tenantDisplayName: '新代理' }) } };
  };
  // R4-X：旧login页退役为跳板；本例仍测真实认证协调链的缓存/世代语义。
  // 新浮层调用与交互另由run-r4-entry-pages覆盖，不在桥页保留幽灵方法。
  const login = mock.instantiate(mock.loadPage('pages/index/index.js'));
  try {
    await session.authenticate('wechatLogin', {});
    await login.routeByRole(); assert(oldClearedBeforeFirst); assert(!state.storage[oldKey]);
    assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['wechatLogin', 'enableDeviceResume', 'resumeDevice', 'refreshContext']);
    assert.strictEqual(session.authState().accountId, 'new-account'); assert.strictEqual(nav.roleOf(), 'finance'); assert.strictEqual(session.currentIdentity().tenant, 'new-agent');
    assert.strictEqual(state.navCalls[0].url, '/pages/finance/summary/summary'); assert.strictEqual(state.storage['preference:scale'], 'large');
    cache.write('home', { private: '新账号' }); const newKey = cache.keyOf('home');
    state.app.globalData.sessionDrafts = { fixture: '续期保留' }; state.app.globalData.sessionViewState = { fixture: { page: 2 } };
    const generation = state.app.globalData.authGeneration;
    await session.ensureContext({ force: true });
    assert.strictEqual(state.app.globalData.authGeneration, generation); assert.deepStrictEqual(state.app.globalData.sessionDrafts, { fixture: '续期保留' });
    assert.deepStrictEqual(state.app.globalData.sessionViewState, { fixture: { page: 2 } }); assert(state.storage[newKey]); assert(!state.storage[oldKey]);
    assert.strictEqual(state.storage['preference:scale'], 'large');
    assert.deepStrictEqual(state.cloudCalls.map(c => c.data.action), ['wechatLogin', 'enableDeviceResume', 'resumeDevice', 'refreshContext', 'refreshContext']);
    console.log('TRACE JF-41 actions=wechatLogin,enableDeviceResume,resumeDevice,refreshContext,refreshContext old-cache-before-first=absent same-scope-draft=preserved');
  } finally { login.onUnload(); }
});

test('JF-42', '实际存储枚举清掉旧缓存，但保留非缓存偏好', () => {
  state.storage['cache:legacy-custom:fixture-account'] = { private: 1 };
  state.storage['cache:v2:old-scope'] = { private: 2 };
  state.storage['preference:scale'] = 'large';
  wx.getStorageInfoSync = () => ({ keys: Object.keys(state.storage) });
  try {
    identity('finance');
    assert(!state.storage['cache:legacy-custom:fixture-account']);
    assert(!state.storage['cache:v2:old-scope']);
    assert.strictEqual(state.storage['preference:scale'], 'large');
  } finally { delete wx.getStorageInfoSync; }
});

test('JF-43', 'P1九个墨玉导航映射精确固定色PNG，图标可读且保持22px（JADE-03-A05 增 stats）', () => {
  const icons = { fuel: 'fuel', progress: 'clipboard-list', about: 'sprout', home: 'user-round',
    order: 'clipboard-list', record: 'notebook-pen', ledger: 'book-open', user: 'users-round',
    stats: 'chart-no-axes-combined' };
  assert.deepStrictEqual(CONFIG.NAV.jade.icons, icons);
  for (const name of Object.values(icons)) for (const variant of ['active', 'inactive']) {
    const bytes = fs.readFileSync(path.join(ROOT, 'images/jade', variant, name + '.png'));
    assert.strictEqual(bytes.readUInt32BE(16), 96); assert.strictEqual(bytes.readUInt32BE(20), 96);
  }
  const bar = component('bottom-nav', { active: 'home', jade: true });
  const mine = bar.data.items.find(i => i.key === 'home');
  assert.strictEqual(mine.iconActive, '/images/jade/active/user-round.png');
  assert.strictEqual(mine.icon, '/images/jade/inactive/user-round.png');
  bar.setData({ active: 'fuel' }); assert.strictEqual(bar.data.items.find(i => i.key === 'home').selected, false);
  assert.strictEqual(bar.data.iconStyle, 'width:22px;height:22px;');
});
test('JF-44', 'P1顶栏浅深底返回分别default/inverse，旧返回及刷新不变', () => {
  const top = component('top-nav', { jade: true });
  assert.strictEqual(top.data.icons.back, '/images/jade/default/chevron-left.png');
  top.setData({ tone: 'jade' }); assert.strictEqual(top.data.icons.back, '/images/jade/inverse/chevron-left.png');
  assert.strictEqual(top.data.icons.refresh, CONFIG.ICON.refresh);
  assert.strictEqual(top.data.backIconStyle, 'width:22px;height:22px;');
  top.setData({ jade: false }); assert.deepStrictEqual(top.data.icons, CONFIG.ICON);
  assert.strictEqual(top.data.backIconStyle, '');
  const bar = component('bottom-nav', { active: 'home' });
  assert.strictEqual(bar.data.items.find(i => i.key === 'home').icon, '/images/nav/home.png');
  assert.strictEqual(bar.data.items.find(i => i.key === 'home').iconActive, '/images/nav/home-active.png');
});

test('JF-45', '入口/顶栏/底栏生产依赖链只解析存在的微信JS模块', () => {
  const graph = wechatDependencyGraph();
  for (const root of MODULE_ROOTS) assert(graph.has(root));
  for (const dependency of ['utils/nav.js', 'utils/config.js', 'utils/session-state.js']) assert(graph.has(dependency));
  assert(!graph.has('app.json'));
});

test('JF-46', '旧nav JSON、间接缺失模块和动态导入负例均被依赖链门槛拒绝', () => {
  const source = text('utils/nav.js');
  assert.throws(() => wechatDependencyGraph({ 'utils/nav.js': source + "\nrequire('../app.json');" }), /非JS.*app\.json/);
  assert.throws(() => wechatDependencyGraph({ 'utils/nav.js': source + "\nrequire('./missing-jade-module');" }), /依赖不存在/);
  assert.throws(() => wechatDependencyGraph({ 'utils/nav.js': source + '\nrequire(dynamicPath);' }), /动态模块依赖/);
});

test('JF-47', '运行时JS注册表精确等于 app.json 全部页面，漂移负例失败', () => {
  const pages = JSON.parse(text('app.json')).pages;
  function check(routes) {
    assert(Array.isArray(routes)); assert.strictEqual(routes.length, pages.length);
    assert.strictEqual(new Set(routes).size, routes.length); assert.deepStrictEqual(routes, pages);
  }
  check(CONFIG.NAV.registeredPages);
  assert.throws(() => check(CONFIG.NAV.registeredPages.filter(p => p !== 'pages/user/progress/progress')));
  assert.throws(() => check(CONFIG.NAV.registeredPages.map((p, i) => i === 0 ? 'pages/not-registered/not-registered' : p)));
});

test('JF-48', '显式空/缺路由与无效角色/注册配置安全空栏，不删过滤', () => {
  assert.deepStrictEqual(nav.availableKeys('user', []), []);
  assert.deepStrictEqual(nav.availableKeys('user', null), []);
  assert.deepStrictEqual(nav.availableKeys('unknown'), []);
  const original = CONFIG.NAV.registeredPages;
  try {
    CONFIG.NAV.registeredPages = undefined; assert.deepStrictEqual(nav.availableKeys('user'), []);
    CONFIG.NAV.registeredPages = 'pages/user/progress/progress'; assert.deepStrictEqual(nav.availableKeys('user'), []);
    CONFIG.NAV.registeredPages = original.filter(p => p !== 'pages/user/progress/progress');
    assert.deepStrictEqual(nav.availableKeys('user'), ['fuel', 'about', 'home']);
  } finally { CONFIG.NAV.registeredPages = original; }
});

test('JF-49', 'P3底栏14px、600/400与14×3标记，仅jade分支；旧模式不变', () => {
  const bar = component('bottom-nav', { jade: true, active: 'fuel' });
  assert(bar.data.labelStyle.includes('font-size:14px'));
  assert(bar.data.markerStyle.includes('width:14px;height:3px'));
  assert(bar.data.items[0].style.includes('font-weight:600'));
  assert(bar.data.items[1].style.includes('font-weight:400'));
  assert(text('components/bottom-nav/bottom-nav.wxml').includes('wx:if="{{jade && item.selected}}"'));
  bar.setData({ jade: false }); assert.strictEqual(bar.data.markerStyle, '');
  assert(bar.data.labelStyle.includes('font-size:32rpx')); assert(!bar.data.items[0].style.includes('font-weight:'));
});
test('JF-50', '三种主面标题27/23/24/700（R4-D1 全站加粗），数量48/500、placeholder32；旧jade数字保留40', () => {
  const resolver = scale.appResolver();
  for (const [name, size] of [['request', 27], ['progress', 23], ['home', 24]]) {
    const nodes = resolver.scanWxml(text('pages/user/' + name + '/' + name + '.wxml'));
    const title = nodes.find(n => n.classes.includes('jade-main-title'));
    assert.strictEqual(title.sizePx, size); assert.strictEqual(title.weight, 700);
  }
  const placeholder = resolver.scanWxml('<view class="jade"><text class="jade-main-quantity-placeholder">填写油量</text></view>')[1];
  assert.strictEqual(placeholder.sizePx, 32); assert.strictEqual(placeholder.weight, 400);
  const top = resolver.scanWxml('<view class="jade"><text class="jade-nav-title">小页</text></view>')[1];
  assert.strictEqual(top.sizePx, 13); assert.strictEqual(top.weight, 500);
});
test('JF-51', '主动作全宽、18px上叠、白底秩序、墨玉专注有实际样式而非仅类名', () => {
  const css = text('styles/jade.wxss');
  function rule(selector) { return css.split(selector + ' {')[1].split('}')[0]; }
  assert(rule('.jade .jade-main-primary').includes('width: 100%'));
  assert(rule('.jade.jade--layer .jade-main-work').includes('margin-top: -18px'));
  assert(rule('.jade .jade-order-main').includes('background: #FFFFFF'));
  assert(rule('.jade .jade-focus-card').includes('background: #173E32'));
  assert(rule('.jade .jade-focus-record-button').includes('background: #FFFFFF'));
  assert(!rule('.jade .jade-progress-row').includes('background: #E9F1F5'));
  assert(text('components/top-nav/top-nav.wxss').includes('.top-nav.jade .top-nav__title { position: static;'));
});
test('JF-52', '新语义字号不放宽旧页；正文/主按钮篡小不能借辅助类逃过', () => {
  const resolver = scale.appResolver();
  const nodes = resolver.scanWxml('<view class="jade jade--layer"><view class="jade-main-work"><text class="jade-body">正文</text><text class="jade-main-note">辅助</text><button class="jade-main-note" bindtap="onSubmit">提交</button></view></view>');
  assert.strictEqual(scale.jadeSemanticFloor(nodes[2], 'body'), 18);
  assert.strictEqual(scale.jadeSemanticFloor(nodes[3], 'body'), 14);
  assert.strictEqual(scale.jadeSemanticFloor(nodes[4], 'button'), 18);
  assert(nodes[4].sizePx < scale.jadeSemanticFloor(nodes[4], 'button'));
  assert.strictEqual(scale.jadeSemanticFloor(resolver.scanWxml('<view><text class="jade-main-note">旧页</text></view>')[1], 'body'), null);
});

test('JF-53', 'R1只有两个次级折叠为15/500且52px，主按钮/正文不能借同类放宽', () => {
  const resolver = scale.appResolver(), nodes = resolver.scanWxml(text('pages/user/home/home.wxml'));
  const folds = nodes.filter(n => n.classes.includes('jade-focus-summary'));
  assert.strictEqual(folds.length, 2);
  for (const n of folds) { assert.strictEqual(n.sizePx, 15); assert.strictEqual(n.weight, 500); assert.strictEqual(scale.jadeSemanticFloor(n, 'button'), 15); }
  assert(/\.jade \.jade-focus-summary \{[^}]*min-height: 52px/.test(text('styles/jade.wxss')));
  const hostile = resolver.scanWxml('<view class="jade jade--focus"><view class="jade-main-work"><button class="jade-focus-summary" bindtap="onSubmit">主提交</button><text class="jade-focus-summary">正文</text></view></view>');
  assert.strictEqual(scale.jadeSemanticFloor(hostile[2], 'button'), 18);
  assert.strictEqual(scale.jadeSemanticFloor(hostile[3], 'body'), 18);
  assert(hostile[2].sizePx < 18 && hostile[3].sizePx < 18);
});
test('JF-54', 'R1最近单真实日期整体换行不截断，查看入口不缩热区', () => {
  const xml = text('pages/user/request/request.wxml'), css = text('styles/jade.wxss');
  assert(xml.includes('<text class="jade-latest-date">{{latest.dateText}}</text>'));
  assert(/\.jade \.jade-latest-date \{[^}]*white-space: nowrap/.test(css));
  assert(/\.jade \.jade-main-latest \{[^}]*flex-wrap: wrap/.test(css));
  assert(/\.jade \.jade-latest-actions \{[^}]*flex-shrink: 0/.test(css));
  assert(/\.jade \.jade-main-link \{[^}]*min-height: 48px/.test(css));
  assert(!/\.jade \.jade-latest-date \{[^}]*(?:overflow: hidden|text-overflow|max-width)/.test(css));
});

(async () => {
  let pass = 0; let fail = 0;
  for (const c of cases) {
    mock.reset(); global.getCurrentPages = originalGetPages; identity();
    try { await c.fn(); pass++; console.log(c.id + ' PASS ' + c.desc); }
    catch (err) { fail++; console.log(c.id + ' FAIL ' + c.desc + ' -> ' + err.message); }
    finally { while (liveComponents.length) { const { cfg, comp } = liveComponents.pop(); if (cfg.lifetimes.detached) cfg.lifetimes.detached.call(comp); } }
  }
  console.log('JADE FOUNDATION PASS=' + pass + ' FAIL=' + fail + ' (total ' + cases.length + ')');
  console.log('LIMIT: 本地替身与静态字号计算；未证明微信渲染、键盘、系统大字、读屏或真机。');
  process.exitCode = fail ? 1 : 0;
})();
