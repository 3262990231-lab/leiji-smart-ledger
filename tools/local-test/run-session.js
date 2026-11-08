/**
 * 第 13 轮页面会话状态回归。
 *
 * USAGE: node tools/local-test/run-session.js
 * LIMIT: 证明状态键、白名单和页面接线；真机滚动手感仍需设备验证。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

const app = { globalData: { openid: 'openid_a', role: 'user', attribution: { tenantId: 'leicheng' }, sessionViewState: {} } };
global.getApp = function () { return app; };
const scrollCalls = [];
global.wx = {
  nextTick(fn) { fn(); },
  pageScrollTo(options) { scrollCalls.push(options); },
};

const session = require(path.join(ROOT, 'utils', 'session-state.js'));
const results = [];

function check(id, desc, pass, note) {
  results.push({ id: id, desc: desc, pass: !!pass, note: note || '' });
}

function source(relative) {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

session.write('/route-a', { scrollTop: 128, folded: true, keyword: '门店' });
const copy = session.read('/route-a');
copy.scrollTop = 0;
const reread = session.read('/route-a');
check('S-01', '数值与布尔状态原样保存且读取为副本',
  reread.scrollTop === 128 && reread.folded === true && reread.keyword === '门店',
  JSON.stringify(reread));

app.globalData.openid = 'openid_b';
check('S-02', 'openid 与路由共同隔离状态', session.read('/route-a') === null,
  'key=' + session.keyOf('/route-a'));
session.write('/route-a', { scrollTop: 9 });
session.write('/route-b', { scrollTop: 10 });
check('S-03', '同一账号不同路由互不串状态',
  session.read('/route-a').scrollTop === 9 && session.read('/route-b').scrollTop === 10,
  JSON.stringify(app.globalData.sessionViewState));

session.patch('/route-a', { keyword: '新值' });
const patched = session.read('/route-a');
session.clear('/route-a');
check('S-04', 'patch 保留旧字段且 clear 只清当前路由',
  patched.scrollTop === 9 && patched.keyword === '新值' && session.read('/route-a') === null && session.read('/route-b').scrollTop === 10,
  JSON.stringify(patched));

const picked = session.pick({ data: { month: '2026-09', loading: true, error: 'x', form: { amount: 1 } } }, ['month']);
check('S-05', '白名单摘取不保存 loading、错误或未提交表单',
  picked.month === '2026-09' && !Object.prototype.hasOwnProperty.call(picked, 'loading') &&
    !Object.prototype.hasOwnProperty.call(picked, 'error') && !Object.prototype.hasOwnProperty.call(picked, 'form'),
  JSON.stringify(picked));

session.restorePageScroll(321);
check('S-06', '页面滚动恢复无动画并保留数值',
  scrollCalls.length === 1 && scrollCalls[0].scrollTop === 321 && scrollCalls[0].duration === 0,
  JSON.stringify(scrollCalls));

const bottomPages = [
  'pages/user/home/home.js',
  'pages/user/request/request.js',
  'pages/user/service/service.js',
  'pages/staff/record/record.js',
  'pages/staff/requests/requests.js',
  'pages/admin/users/users.js',
  'pages/finance/summary/summary.js',
];
const missingHooks = bottomPages.filter(function (file) {
  const text = source(file);
  return !text.includes("session-state") || !text.includes('saveViewState') || !text.includes('onHide') || !text.includes('onUnload');
});
check('S-07', '七个角色底栏页面全部接入会话状态保存', missingHooks.length === 0,
  missingHooks.length ? missingHooks.join(',') : '7/7');

const requestSource = source('pages/user/request/request.js');
const recordSource = source('pages/staff/record/record.js');
const ordersSource = source('pages/staff/requests/requests.js');
const financeSource = source('pages/finance/summary/summary.js');
const ordersFields = (ordersSource.match(/const VIEW_FIELDS = \[([\s\S]*?)\];/) || [])[1] || '';
const financeFields = (financeSource.match(/const VIEW_FIELDS = \[([\s\S]*?)\];/) || [])[1] || '';
check('S-08', '未提交表单不进入页面状态白名单',
  /session\.write\(VIEW_ROUTE, \{ scrollTop:/.test(requestSource) &&
    /session\.write\(VIEW_ROUTE, \{ scrollTop:/.test(recordSource) &&
    !ordersFields.includes('manualForm') && !ordersFields.includes('manualPay') &&
    !financeFields.includes('loading') && !financeFields.includes('error'),
  'request/record/orders/finance');

const configSource = source('utils/config.js');
const financeWxml = source('pages/finance/summary/summary.wxml');
// 第 18 轮：账面改成"连续列表"后多存一个 baseMonth（列表的最近一个月；表头 month 会跟视口变）
// JADE-02-A03-R3 §6.3-4：折叠摘要条与 statsCollapsed 退场 → 视图字段同步精简（ID 保留、断言改新口径）
// JADE-02-A03-R5 D1：账面改整页滚动 → 会话字段名不变（streamScrollTop＝页面滚动偏移），断言看普通 view 挂点。
const financeCode = financeSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
check('S-09', '账面保留月份（含 baseMonth）与滚动位置（R5：页面级滚动，字段名 streamScrollTop 不变）',
  financeSource.includes("'month', 'baseMonth', 'typeFilter', 'confirmState', 'rankBy', 'rankExpanded'") &&
    financeSource.includes("'streamScrollTop'") && !financeCode.includes("'statsCollapsed'") &&
    financeWxml.includes('class="ledger-stream" data-part="ledger-stream"') &&
    financeWxml.indexOf('<scroll-view') === -1,
  'view-fields(含 baseMonth，去 statsCollapsed) + 普通 view 挂点（整页滚动）');

// R3 §6.3-4/§6.3-7：页面侧折叠机制与 350ms 双击判据退场、流水改单击进详情
// （utils/config.js 的 collapseAtRpx/expandAtRpx/doubleTapMs 键本轮白名单只动 THEME，保留为未用键）
check('S-10', 'R3：页面无折叠/双击判据、流水单击进详情（config 折叠键保留未用）',
  /collapseAtRpx:\s*80/.test(configSource) && /expandAtRpx:\s*36/.test(configSource) &&
    !financeCode.includes('CONFIG.ledger.collapseAtRpx') && !financeCode.includes('statsCollapsed') &&
    !financeCode.includes('CONFIG.ledger.doubleTapMs') &&
    financeCode.includes('onEntryTap(e)') && financeCode.includes('wx.navigateTo'),
  'R3：折叠/双击判据已从页面退场；单击进详情');

check('S-11', '账面月/年收入切换按 openid + route 保存且不把年度响应塞进状态',
  financeFields.includes('incomeScope') && !financeFields.includes('annualIncomeText') &&
    financeSource.includes("restored.incomeScope = restored.incomeScope === 'year' ? 'year' : 'month'"),
  'incomeScope=true annualResponse=false');

const statsSource = source('pages/finance/ledger-stats/ledger-stats.js');
const statsFields = (statsSource.match(/const VIEW_FIELDS = \[([\s\S]*?)\];/) || [])[1] || '';
session.write('/pages/finance/ledger-stats/ledger-stats', { year: '2026', scrollTop: 456 });
const statsSaved = session.read('/pages/finance/ledger-stats/ledger-stats');
// 第 18 轮 B18-4：双图同页 —— 不再有"图形模式"，会话里只留年份与滚动位置
check('S-12', '年度页只保存年份与滚动位置（双图同页，不再存图形模式），不保存加载/错误/Canvas 对象',
  statsFields.includes('year') && statsFields.includes('scrollTop') && !statsFields.includes('chartMode') &&
    !statsFields.includes('loading') && !statsFields.includes('error') && !statsFields.includes('canvas') &&
    statsSaved.year === '2026' && statsSaved.scrollTop === 456,
  JSON.stringify(statsSaved));

session.write('/route?section=current', { scrollTop: 22 });
session.write('/route?section=history', { scrollTop: 33 });
check('S-13', '同一页面不同查询串隔离，不混current/history视图',
  session.read('/route?section=current').scrollTop === 22 && session.read('/route?section=history').scrollTop === 33);
const userKey = session.keyOf('/route-a');
app.globalData.role = 'staff';
check('S-14', '同账号角色变化清旧视图，键包含角色',
  session.read('/route?section=current') === null && session.keyOf('/route-a') !== userKey);
session.write('/route-a', { scrollTop: 44 });
const tenantKey = session.keyOf('/route-a');
app.globalData.attribution = { tenantId: 'other-agent' };
check('S-15', '同账号同角色换租户清旧视图，键包含租户',
  session.read('/route-a') === null && session.keyOf('/route-a') !== tenantKey);
session.write('/route-a', { scrollTop: 55 });
app.globalData.attribution = null;
session.write('/route-a', { scrollTop: 99 });
check('S-16', '未知租户不能读取或写入有效视图',
  session.keyOf('/route-a') === '' && session.read('/route-a') === null && Object.keys(app.globalData.sessionViewState).length === 0);
app.globalData.attribution = { tenantId: 'leicheng' };
session.currentIdentity();
app.globalData.sessionViewState['view:openid_b:/legacy'] = { scrollTop: 77 };
check('S-17', '旧openid-only视图键不被重新读取', session.read('/legacy') === null);
const ticket = session.capture();
app.globalData.role = 'finance';
session.currentIdentity();
app.globalData.role = 'staff';
check('S-18', '身份A→B→A也不能复用旧异步票据', session.isCurrent(ticket) === false);

let pass = 0;
let fail = 0;
console.log('case   result  detail');
console.log('-----  ------  ------------------------------------------');
results.forEach(function (row) {
  if (row.pass) pass += 1;
  else fail += 1;
  console.log([row.id.padEnd(5), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
});
console.log('');
console.log('PAGE PASS=' + pass + '  FAIL=' + fail + '  (total ' + results.length + ')');
console.log('LIMIT: 静态接线与工具逻辑，不代表真机滚动手感。');
process.exitCode = fail > 0 ? 1 : 0;
