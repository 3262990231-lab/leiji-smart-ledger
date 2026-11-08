'use strict';
/**
 * R3 功能入口 L 层复核（AF-A02-11 使用记录页“我的”入口）。
 *
 * 加载真实 record/mine/profile 页面与现有 session/cloud/nav 模块，只使用隔离 wx
 * 与内存响应。不是 W 微信原生点击、CLOUD、C-I 或 Android/iPhone 证据。
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const base = require('./run-r4-entry-pages');

const ROOT = path.resolve(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const tests = [], results = [];
const test = (id, scenario, fn) => tests.push({ id, scenario, fn });
const turn = () => new Promise(resolve => setImmediate(resolve));

function page(s, rel, query = {}, load = true) {
  let definition;
  global.Page = value => { definition = value; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  const instance = Object.assign({}, definition, {
    data: structuredClone(definition.data || {}),
    _unloaded: false,
  });
  instance.setData = patch => {
    for (const [key, value] of Object.entries(patch || {})) {
      const parts = key.split('.');
      let cursor = instance.data;
      for (const part of parts.slice(0, -1)) cursor = cursor[part] || (cursor[part] = {});
      cursor[parts[parts.length - 1]] = value;
    }
  };
  if (load && typeof instance.onLoad === 'function') instance.ready = Promise.resolve(instance.onLoad(query));
  return instance;
}

function fixture(role) {
  const s = base.world();
  s.role = role;
  s.toasts = [];
  global.wx.showToast = options => s.toasts.push(options && options.title);
  global.wx.stopPullDownRefresh = () => {};
  s.preferences = { theme: 'light', version: 2 };
  s.profile = {
    personalProfile: { displayName: '本人称呼', contactPhone: '' },
    personalProfileVersion: 1,
    serviceProfile: role === 'user' ? { shopName: '客户门店', shopAddress: '', contactPhone: '' } : null,
    serviceProfileVersion: role === 'user' ? 1 : null,
    maskedCredentialPhone: null,
    tenantDisplayName: '测试代理',
  };
  s.contextView = (selectedRole = role, extra = {}) => s.context(selectedRole, Object.assign({
    schemaVersion: 2,
    tenantDisplayName: '测试代理',
    preferences: structuredClone(s.preferences),
  }, extra));
  s.session.applyContext(Object.assign(s.contextView(), { sessionToken: 'r3-entry-session' }));
  s.baseHandler = d => {
    if (d.action === 'refreshContext') return s.ok(Object.assign(s.contextView(role), { serverNowMs: Date.now() }));
    if (d.action === 'getContext') return s.ok(s.contextView(role));
    if (d.action === 'getProfile') return s.ok(structuredClone(s.profile));
    if (d.action === 'getSecurityState') return s.ok({ contractRevision: '2.1-r4', phoneCredentialBound: false, passwordSet: false, maskedCredentialPhone: null });
    if (d.action === 'list') return s.ok({ items: [], total: 0, nextCursor: null });
    return s.fail('SERVICE_UNAVAILABLE');
  };
  s.handler = s.baseHandler;
  return s;
}

test('R3-F03/N25-L', 'staff/sales 记录页真实“我的”入口位于代理码后、备忘搜索前，返回保留页面输入', async () => {
  const wxml = read('pages/staff/record/record.wxml');
  const agent = wxml.indexOf('data-part="record-agent-code"');
  const mine = wxml.indexOf('data-part="record-mine"');
  const search = wxml.indexOf('搜索本人备忘');
  assert(agent >= 0 && mine > agent && search > mine, '入口顺序必须为代理码 → 我的 → 备忘搜索');
  assert(wxml.includes('bindtap="onOpenMine"'));
  assert(!wxml.includes('data-part="record-mine"') || (wxml.match(/<bottom-nav\b/g) || []).length === 1);
  for (const role of ['staff', 'sales']) {
    const s = fixture(role);
    const p = page(s, 'pages/staff/record/record.js');
    await p.ready;
    p.setData({ query: '保留的备忘搜索', items: [{ noteId: 'n1', titleText: '本页状态' }] });
    const navBefore = s.nav.length;
    await p.onOpenMine();
    assert.strictEqual(s.nav.length, navBefore + 1);
    assert.deepStrictEqual(s.nav.at(-1), { type: 'push', url: '/pages/common/mine/mine' });
    assert.strictEqual(p.data.query, '保留的备忘搜索');
    assert.strictEqual(p.data.items[0].noteId, 'n1');
  }
});

test('R3-F03/N25-L', '记录页无有效上下文回登录入口，不渲染伪造个人入口数据', async () => {
  const s = base.world();
  s.handler = () => s.ok({ items: [], total: 0, nextCursor: null });
  s.pages = [];
  const p = page(s, 'pages/staff/record/record.js');
  await p.ready;
  assert.strictEqual(s.nav.at(-1).type, 'redirect');
  assert(s.nav.at(-1).url.startsWith('/pages/account/login/login'));
  assert.strictEqual(p.data.items.length, 0);
});

test('R3-F11/F12/N25-N26-L', '“我的”恰五项个人菜单；资料底部才有切身份/退出，单位设置不进入个人菜单', async () => {
  const mineWxml = read('pages/common/mine/mine.wxml');
  for (const label of ['个人资料', '夜间模式', '账号安全', '联系我们', '推荐程序']) assert(mineWxml.includes(label), '缺少个人菜单 ' + label);
  assert(mineWxml.includes('bindchange="onNightChange"'), '第五项夜间模式必须是独立开关');
  assert(!mineWxml.includes('unit-settings'), '代理单位不得进入个人菜单');
  assert(!mineWxml.includes('onOpenIdentity') && !mineWxml.includes('onLogout'), '切身份/退出只能放在个人资料页底部');
  const profile = read('pages/common/profile/profile.wxml');
  assert(profile.includes('用于登录的手机号'), 'V07 登录手机号说明必须存在');
  assert(profile.indexOf('bindtap="onOpenIdentity"') < profile.indexOf('bindtap="onLogout"'));
});

test('R3-F11-L', '五岗位共用我的可打开五项真实目的页；错误读面有可见重试', async () => {
  const s = fixture('staff');
  const p = page(s, 'pages/common/mine/mine.js');
  await p.ready;
  assert.strictEqual(p.data.loading, false);
  const start = s.nav.length;
  p.onOpenProfile();
  p.onOpenSecurity();
  p.onOpenContact();
  p.onOpenRecommend();
  assert.deepStrictEqual(s.nav.slice(start).map(item => item.url), [
    '/pages/common/profile/profile',
    '/pages/account/security/security',
    '/pages/common/contact/contact',
    '/pages/common/recommend/recommend',
  ]);

  const bad = fixture('staff');
  bad.handler = d => d.action === 'refreshContext'
    ? bad.ok(Object.assign(bad.contextView(), { serverNowMs: Date.now() }))
    : bad.fail('NETWORK_ERROR');
  const q = page(bad, 'pages/common/mine/mine.js');
  await q.ready;
  assert(q.data.loadError);
  assert(read('pages/common/mine/mine.wxml').includes('bind:action="onRetry"'));
});

test('R3-F03/F11/F12/N25-L', '五岗位底部导航保持 4/2/2/4/4，记录页入口不增 BottomNav 格数', () => {
  const s = fixture('staff');
  const counts = Object.fromEntries(['user', 'staff', 'sales', 'finance', 'admin'].map(role => [role, s.navApi.availableKeys(role).length]));
  assert.deepStrictEqual(counts, { user: 4, staff: 2, sales: 2, finance: 4, admin: 4 });
  const config = require(path.join(ROOT, 'utils/config'));
  assert.deepStrictEqual(config.NAV.byRole.staff, ['order', 'record']);
  assert.deepStrictEqual(s.navApi.targetKeysOf('sales'), ['clients', 'record']);
});

test('R3-F12-L', '登录状态与切身份/退出只在资料底部；记录/我的不重复入口', () => {
  const record = read('pages/staff/record/record.wxml');
  const mine = read('pages/common/mine/mine.wxml');
  const profile = read('pages/common/profile/profile.wxml');
  for (const source of [record, mine]) {
    assert(!source.includes('bindtap="onOpenIdentity"'));
    assert(!source.includes('bindtap="onLogout"'));
  }
  assert.strictEqual((profile.match(/bindtap="onOpenIdentity"/g) || []).length, 1);
  assert.strictEqual((profile.match(/bindtap="onLogout"/g) || []).length, 1);
  const credentialIndex = profile.indexOf('用于登录的手机号');
  const identityIndex = profile.indexOf('bindtap="onOpenIdentity"');
  assert(credentialIndex >= 0 && identityIndex >= 0 && credentialIndex < identityIndex, '登录手机号说明必须存在且在切换身份之前');
  assert(profile.indexOf('bindtap="onOpenIdentity"') < profile.indexOf('bindtap="onLogout"'));
});

async function run() {
  for (const item of tests) {
    try {
      await item.fn();
      results.push({ id: item.id, scenario: item.scenario, status: 'PASS', layer: 'L' });
    } catch (error) {
      results.push({ id: item.id, scenario: item.scenario, status: 'FAIL', layer: 'L', error: error.stack });
    }
  }
  const fail = results.filter(item => item.status === 'FAIL').length;
  for (const item of results) console.log(item.status + ' ' + item.id + ' ' + item.scenario + (item.error ? ' :: ' + item.error : ''));
  console.log('R3_ENTRY_PAGES PASS=' + (results.length - fail) + ' FAIL=' + fail + ' W=NOT_RUN D=NOT_RUN C=NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

if (require.main === module) run().catch(error => { console.error(error.stack); process.exitCode = 1; });

module.exports = { fixture, page, run, results };
