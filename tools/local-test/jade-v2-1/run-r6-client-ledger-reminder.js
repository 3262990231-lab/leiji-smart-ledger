'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const oilEstimate = require(path.join(ROOT, 'cloudfunctions/oilRecord/lib/oil-estimate'));

const tests = [];
function test(id, title, fn) { tests.push({ id, title, fn }); }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function day(value) { return new Date(Date.now() - value * 86400000).toISOString(); }

test('R6-L01', '五次订单估算：容量取最大升数，日均与当前百分比按时间推移', function () {
  const records = [
    { _id: 'o1', actualLitres: 80, recorded_at: day(5.133333), confirmed: true },
    { _id: 'o2', actualLitres: 60, recorded_at: day(4.133333), confirmed: true },
    { _id: 'o3', actualLitres: 60, recorded_at: day(3.133333), confirmed: true },
    { _id: 'o4', actualLitres: 60, recorded_at: day(2.133333), confirmed: true },
    { _id: 'o5', actualLitres: 60, recorded_at: day(1.133333), confirmed: true },
  ];
  const result = oilEstimate.estimate(records, Date.now(), 20);
  assert.equal(result.eligible, true);
  assert.equal(result.capacityLitres, 80);
  assert.equal(result.avgDailyLitres, 60);
  assert.equal(result.remainPercent, 15);
  assert.equal(result.shouldRemind, true);
  return '80L/60L每日/15%';
});

test('R6-L02', '少于5单、零升数、软删与待确认均不参与估算', function () {
  const result = oilEstimate.estimate([
    { _id: 'a', actualLitres: 50, recorded_at: day(4), confirmed: true },
    { _id: 'b', actualLitres: 0, recorded_at: day(3), confirmed: true },
    { _id: 'c', actualLitres: 50, recorded_at: day(2), confirmed: false },
    { _id: 'd', actualLitres: 50, recorded_at: day(1), confirmed: true, deleted: true },
  ], Date.now(), 20);
  assert.equal(result.eligible, false);
  assert.equal(result.sampleSize, 1);
  assert.equal(result.reason, 'NEED_FIVE_ORDERS');
  return '仅1个有效样本';
});

test('R6-L03', '同一时刻不足4天跨度时明确拒绝估算，不伪造百分比', function () {
  const at = day(1.2);
  const result = oilEstimate.estimate(Array.from({ length: 5 }, function (_, i) {
    return { _id: 'same-' + i, actualLitres: 50, recorded_at: at, confirmed: true };
  }), Date.now(), 20);
  assert.equal(result.eligible, false);
  assert.equal(result.reason, 'INSUFFICIENT_TIME');
  return 'INSUFFICIENT_TIME';
});

test('R6-L04', '后台更正最后一单升数后，同一原始记录立即改变估算结果', function () {
  const records = [
    { _id: 'e1', actualLitres: 80, recorded_at: day(5) },
    { _id: 'e2', actualLitres: 60, recorded_at: day(4) },
    { _id: 'e3', actualLitres: 60, recorded_at: day(3) },
    { _id: 'e4', actualLitres: 60, recorded_at: day(2) },
    { _id: 'e5', actualLitres: 60, recorded_at: day(1) },
  ];
  const before = oilEstimate.estimate(records, Date.now(), 20);
  records[4].actualLitres = 100;
  const after = oilEstimate.estimate(records, Date.now(), 20);
  assert.notEqual(before.avgDailyLitres, after.avgDailyLitres);
  assert.notEqual(before.remainPercent, after.remainPercent);
  return before.avgDailyLitres + '→' + after.avgDailyLitres;
});

test('R6-L05', '夜间模式回撤为单一开关：历史system回落浅色，不再监听系统变化', function () {
  const storage = {};
  let systemListenerBound = false;
  global.wx = {
    getStorageSync: function (key) { return storage[key]; },
    setStorageSync: function (key, value) { storage[key] = value; },
    getAppBaseInfo: function () { return { theme: 'dark' }; },
    getSystemInfoSync: function () { return { theme: 'dark' }; },
    onThemeChange: function () { systemListenerBound = true; },
  };
  global.getApp = function () { return { globalData: { openid: 'owner-r6' } }; };
  const statePath = require.resolve(path.join(ROOT, 'utils/session-state.js'));
  delete require.cache[statePath];
  const session = require(statePath);
  storage['theme:v2:owner-r6'] = 'system';
  assert.equal(session.themePreferenceOf('owner-r6'), 'light');
  assert.equal(session.themeOf('owner-r6'), '');
  session.setTheme('system', 'owner-r6');
  assert.equal(session.themePreferenceOf('owner-r6'), 'light');
  assert.equal(session.themeOf('owner-r6'), '');
  assert.equal(systemListenerBound, false);
  session.setTheme('dark', 'owner-r6');
  assert.equal(session.themeOf('owner-r6'), 'night');
  session.setTheme('light', 'owner-r6');
  assert.equal(session.themeOf('owner-r6'), '');
  const mine = read('pages/common/mine/mine.wxml');
  const state = read('utils/session-state.js');
  const app = JSON.parse(read('app.json'));
  assert(mine.includes('夜间模式') && mine.includes('bindchange="onNightChange"'));
  assert(!mine.includes('跟随系统') && !mine.includes('onThemePick'));
  assert(!state.includes('wx.onThemeChange'));
  assert(!Object.prototype.hasOwnProperty.call(app, 'darkmode'));
  assert(!Object.prototype.hasOwnProperty.call(app, 'themeLocation'));
  assert.equal(fs.existsSync(path.join(ROOT, 'theme.json')), false);
  assert(session.systemTheme === undefined);
  delete global.wx;
  delete global.getApp;
  return 'system→light；dark/light开关；零系统监听';
});

test('R6-L06', '客户列表整行选择、右侧索引与批量动作接线', function () {
  const xml = read('pages/admin/customer-list/customer-list.wxml');
  const js = read('pages/admin/customer-list/customer-list.js');
  const css = read('pages/admin/customer-list/customer-list.wxss');
  assert(xml.includes('disabled="{{selectMode}}"') && xml.includes('bind:press="onRowPress"'));
  assert(xml.includes('onIndexTouchMove') && xml.includes('item.letter') && js.includes("concat('#')"));
  assert(xml.includes('onBulkReferencePrice') && xml.includes('onBulkDeactivate'));
  assert(!xml.includes('catchtouchstart="onSelectTouch"'));
  assert(/\.jcl-check-hit \{[^}]*width: 72px[^}]*min-height: 80px[^}]*justify-content: flex-end/.test(css));
  assert(/\.jcl-check \{[^}]*width: 30px; height: 30px; margin-right: 0; border: 1px solid #84988C/.test(css));
  assert(css.includes('.jcl-row-shell { display: block; width: 100%; }'));
  assert(xml.includes('row-class="jcl-row {{index === 0 ?') && xml.includes("'jcl-row--first' : ''"));
  assert(css.includes('.jcl-row--first { margin-top: 0; }'));
  assert(js.includes("action: 'bulkCustomerAction'") && js.includes("operation === 'deactivate'"));
  return '整行press/灰框占满卡宽/30px右贴边/A-Z/#/批量API';
});

test('R6-L07', '账单用途快选、图片附件、资料折叠、分享码和代金券文案静态在位', function () {
  const ledger = read('pages/finance/ledger-detail/ledger-detail.wxml');
  const profile = read('pages/common/profile/profile.wxml');
  const recommend = read('pages/common/recommend/recommend.js');
  const coupons = read('pages/user/coupons/coupons.wxml');
  const home = read('pages/user/home/home.wxml');
  const dialog = read('components/jade-dialog/jade-dialog.js');
  assert(ledger.includes('onChooseRemarkImages') && ledger.includes('remarkFiles.length < 5'));
  ['运输', '进货', '加油', '损耗', '报销', '差旅', '灶具', '押金', '油桶', '其他'].forEach(function (label) {
    assert(read('utils/config.js').includes("text: '" + label + "'"), label + ' quick pick missing');
  });
  assert(profile.includes('profileSections.personal') && profile.includes('profileSections.business') &&
    profile.includes('profileSections.security'));
  assert(recommend.includes("'/pages/index/index?c=' + code"));
  assert(coupons.indexOf('发放来源：公司/门店发放，不能充值') === -1);
  assert(home.indexOf('历史记录下查看券与预留状态；核销只在财务确认后发生。') === -1,
    '首页代金券卡不应保留说明小字');
  assert(dialog.includes('hideCancel: { type: Boolean'));
  return '用途10项/5图/三段折叠/分享码/无券副题/hideCancel';
});

test('R6-L08', '文档和提醒配置：START/HISTORY存在，oilReminder有09:00—09:50分页触发与模板失败关闭', function () {
  assert(fs.existsSync(path.join(ROOT, 'START.md')));
  assert(fs.existsSync(path.join(ROOT, 'HISTORY.md')));
  const config = JSON.parse(read('cloudfunctions/oilReminder/config.json'));
  assert.equal(config.triggers[0].type, 'timer');
  assert.equal(config.triggers[0].config, '0 */10 9 * * * *');
  const reminder = read('cloudfunctions/oilReminder/index.js');
  assert(reminder.includes('OIL_REMINDER_TEMPLATE_ID'));
  assert(reminder.includes('TEMPLATE_NOT_CONFIGURED'));
  assert(reminder.includes("lastNotifiedOrderId"));
  return 'START/HISTORY/09:00-09:50每10分钟/模板fail-closed/每单一次';
});

test('R6-L09', '代理名称服务端统一拒绝六位代理码并优先采用真实备用名称', function () {
  const copies = [
    'activationService', 'agentCode', 'authAccount', 'coupon', 'ledgerBook',
    'ledgerExport', 'ledgerList', 'login', 'migrationAdmin', 'oilRecord',
    'oilRequest', 'staffNote', 'statistics', 'tenantSettings', 'userList',
  ];
  copies.forEach(function (name) {
    const rules = require(path.join(ROOT, 'cloudfunctions', name, 'lib', 'context-v2.js'));
    assert.equal(rules.tenantDisplayName({ tenantDisplayName: 'ABC123', tenantName: '真实代理' }, 'tenant-x'), '真实代理', name);
    assert.equal(rules.tenantDisplayName({ tenantDisplayName: 'ABC123', tenantName: 'ABC123' }, 'tenant-x'), null, name);
    assert.equal(rules.tenantDisplayName({ tenantDisplayName: 'vxggq5-c72973' }, 'vxggq5-c72973'), null, name + ' internal tenant id');
    assert.equal(rules.tenantDisplayName({ tenantDisplayName: 'vxggq5-c72973', tenantName: '真实代理' }, 'vxggq5-c72973'), '真实代理', name + ' fallback name');
  });
  return '15/15副本：公开码与内部tenantId不冒充名称，真实备用名称优先';
});

test('R6-L10', '身份切换采用新上下文时，代理码再次被会话层拒绝且不进入页面名称', function () {
  const storage = {};
  global.wx = {
    getStorageSync: function (key) { return storage[key]; },
    setStorageSync: function (key, value) { storage[key] = value; },
    removeStorageSync: function (key) { delete storage[key]; },
    getStorageInfoSync: function () { return { keys: Object.keys(storage) }; },
  };
  const app = { globalData: {} };
  global.getApp = function () { return app; };
  const statePath = require.resolve(path.join(ROOT, 'utils/session-state.js'));
  delete require.cache[statePath];
  const session = require(statePath);
  session.beginRuntime(app);
  const now = Date.now();
  session.applyContext({
    sessionToken: 'session-switch',
    contextToken: 'context-switch',
    accountId: 'account-switch',
    accountRef: 'account-switch',
    identity: 'user',
    role: 'user',
    routeState: 'ready',
    nextIdentity: 'user',
    tenant: { tenantId: 'vxggq5-c72973', memberId: 'member-switch' },
    tenantDisplayName: 'vxggq5-c72973',
    bindingVersion: 1,
    contextVersion: 2,
    expiresAt: now + 3600000,
    sessionExpiresAt: now + 3600000,
    contextExpiresAt: now + 300000,
  });
  assert.equal(app.globalData.attribution.tenantDisplayName, '');
  assert.equal(app.globalData.attribution.tenantName, '');
  assert.notEqual(session.agentName(), 'vxggq5-c72973');
  assert.equal(session.agentName(), '代理名称未设置');
  assert.equal(session.looksLikeAgentCode('vxggq5-c72973', '', 'vxggq5-c72973'), true);
  delete global.wx;
  delete global.getApp;
  return 'switchIdentity→内部tenantId：会话字段清空，页面名称不泄漏';
});

test('R6-L11', '可发布品牌统一为磊记：页面配置、品牌组件、服务/分享、法律文本与导出作者无旧名', function () {
  const oldBrand = '\u7EFF\u521B';
  const runtimeFiles = [
    'app.json',
    'utils/config.js',
    'components/brand-mark/brand-mark.js',
    'pages/index/index.wxml',
    'pages/index/index.json',
    'pages/user/service/service.wxml',
    'pages/common/recommend/recommend.js',
    'pages/admin/agent-code/agent-code.js',
    'cloudfunctions/authAccount/lib/legal-docs.js',
    'cloudfunctions/ledgerExport/lib/xlsx-export.js',
    'cloudfunctions/paymentService/index.js',
  ];
  runtimeFiles.forEach(function (rel) {
    const source = read(rel);
    assert(source.includes('磊记'), rel + ' 缺新品牌名');
    assert(!source.includes(oldBrand), rel + ' 仍含旧品牌名');
  });
  assert(read('components/brand-mark/brand-mark.js').includes("data: { name: '磊记', readingName: '磊记'"));
  const app = JSON.parse(read('app.json'));
  assert.equal(app.window.navigationBarTitleText, '磊记磊城');
  return runtimeFiles.length + '个可发布文件：磊记统一，旧名0';
});

async function main() {
  let pass = 0;
  let fail = 0;
  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');
  for (const item of tests) {
    try {
      const note = await item.fn();
      pass += 1;
      console.log('[PASS] ' + item.id + ' ' + item.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail += 1;
      console.log('[FAIL] ' + item.id + ' ' + item.title + ' -- ' + ((err && err.message) || err));
    }
  }
  console.log('');
  console.log('R6-CLIENT-LEDGER-REMINDER PASS=' + pass + ' FAIL=' + fail + ' (total ' + tests.length + ')');
  console.log('LIMIT: pure/static/mock only; cloud, WeChat, Android/iPhone and independent review are NOT_RUN.');
  process.exitCode = fail ? 1 : 0;
}

main();
