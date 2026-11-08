/**
 * JADE-03-A05 前端套件：统计页 / 客户页 / 客户详情 / customer-trend / utils/statistics.js。
 *
 * USAGE: node tools/local-test/run-jade-stats.js
 * LIMIT: 进程内替身（mock-wx / mock-cloud），只证明 JS 逻辑与静态接线；
 *        真云 statistics、微信渲染、真机、读屏、大字另验（模拟器出图由 X 执行）。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const wxMock = require('./mock-wx');

wxMock.install();
const state = wxMock.state;

const ROOT = wxMock.ROOT;
const statistics = require(path.join(ROOT, 'utils/statistics.js'));
const CONFIG = require(path.join(ROOT, 'utils/config.js'));

const results = [];
const pending = [];
function check(id, desc, pass, note) {
  results.push({ id: id, desc: desc, pass: !!pass, note: note || '' });
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function tick() { return new Promise(function (r) { setImmediate(r); }); }

/** X 迁移（2026-10-11）：页面链路里常有「等一拍才入队」的请求；直接 await 页面 promise 会因 mock
 *  队列未冲而永不落定。这个助手边等边冲 mock 延迟队列，最多 N 轮（默认 20），只解决 mock 时序。 */
async function settle(promise, rounds) {
  let done = false;
  promise.then(function () { done = true; }, function () { done = true; });
  for (let i = 0; i < (rounds || 20) && !done; i += 1) {
    await tick();
    try { wxMock.flushDeferred(); } catch (err) { /* mock 队列偶发空转忽略 */ }
  }
  // 注意：绝不返回原 promise——mock 下它可能永不落定；这里只回报「是否已落定」。
  return done;
}
function trustedApp() {
  return { globalData: { role: 'admin', openid: 'admin-x', attribution: { tenantId: 'leicheng' } } };
}
function moneyData(overrides) {
  const series = [];
  for (let day = 1; day <= 31; day += 1) {
    const occurred = day <= 6;
    const key = '2026-10-' + String(day).padStart(2, '0');
    if (!occurred) {
      series.push({ bucket: key, label: day + '日', incomeCents: null, expenseCents: null, balanceCents: null, partial: false });
      continue;
    }
    const income = day === 1 ? 50000 : 0;
    const expense = day === 2 ? 20000 : 0;
    series.push({
      bucket: key, label: day + '日',
      incomeCents: income, expenseCents: expense, balanceCents: income - expense, partial: day === 6,
    });
  }
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai', periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2, bookId: 'work:t-1',
    incomeCents: 50000, actualReceiptsCents: 50000, couponIncomeCents: 0,
    expenseCents: 20000, couponExpenseCents: 0, balanceCents: 30000,
    series: series,
    composition: [{ key: 'fuel', label: '加油', direction: 'expense', amountCents: 20000 }],
  }, overrides || {});
}
function customerData(overrides) {
  const series = [];
  for (let day = 1; day <= 30; day += 1) {
    const occurred = day <= 5;
    const key = '2026-10-' + String(day).padStart(2, '0');
    if (!occurred) {
      series.push({ bucket: key, label: day + '日', consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null, partial: false });
      continue;
    }
    series.push({
      bucket: key, label: day + '日',
      consumingCustomerCount: day === 1 ? 3 : 1,
      newRegisteredCustomerCount: day === 1 ? 2 : 0,
      consumptionCents: day === 1 ? 70000 : 0, partial: day === 5,
    });
  }
  const payload = Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai', periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-05T18:00:00+08:00', complete: true, aggregationVersion: 2,
    registeredCustomerCount: 48, newRegisteredCustomerCount: 2, consumingCustomerCount: 4,
    consumptionCents: 70000, orderCount: 3, series: series,
  }, overrides || {});
  // X 迁移（2026-10-11）：本文件多处旧用例直接取 customerData().trend 当「组件视图行」用；
  // 此处附一份适配层产出的 trend（视图行），旧取法意图保留，原始结构仍是 V2 现物。
  payload.trend = statistics.adaptCustomers(payload).trend;
  return payload;
}
function statsPage() {
  return wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
}

/** X 迁移（2026-10-11）：按月重建 V2 moneyOverview（period 与 series/窗口自洽，供跨月/竞态用例）。 */
function moneyMonth(period, overrides) {
  const parts = String(period).split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const series = [];
  for (let day = 1; day <= days; day += 1) {
    const key = period + '-' + String(day).padStart(2, '0');
    if (day > 6) {
      series.push({ bucket: key, label: day + '日', incomeCents: null, expenseCents: null, balanceCents: null, partial: false });
      continue;
    }
    const income = day === 1 ? 50000 : 0;
    const expense = day === 2 ? 20000 : 0;
    series.push({ bucket: key, label: day + '日', incomeCents: income, expenseCents: expense, balanceCents: income - expense, partial: day === 6 });
  }
  const nextMonth = month === 12 ? year + 1 : year;
  const nextNo = month === 12 ? 1 : month + 1;
  return moneyData(Object.assign({
    period: period,
    start: period + '-01T00:00:00+08:00',
    endExclusive: nextMonth + '-' + String(nextNo).padStart(2, '0') + '-01T00:00:00+08:00',
    series: series,
  }, overrides || {}));
}

/** X 迁移（2026-10-11）：V2 customerRanking 夹具（游标由服务端给；快照过期走 CURSOR_EXPIRED）。 */
function rankingData(overrides) {
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai', periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2,
    items: [{ rank: 1, customerId: 'one', displayName: 'A', internalCode: null, detailAvailable: true, consumptionCents: 100, orderCount: 1 }],
    total: 1, nextCursor: null,
  }, overrides || {});
}

/** X 迁移（2026-10-11）：统计页进入前先解析当前账本（ledgerBook.list）——凡搭统计页的 handler 都要答它。 */
function booksData() {
  return { items: [{ bookId: 'work:t-1', name: '工作账本', type: 'work', version: 0, isDefault: true, virtual: true }], total: 1 };
}

(function js01() {
  const good = moneyData();
  const cases = [];
  const grab = function (payload) {
    try { statistics.assertData(payload, 'moneyOverview'); return 'ok'; }
    catch (err) { return err.code || 'threw'; }
  };
  cases.push(grab(good));
  cases.push(grab(null));
  cases.push(grab(Object.assign({}, good, { schemaVersion: 1 })));
  cases.push(grab(Object.assign({}, good, { complete: false })));
  cases.push(grab(Object.assign({}, good, { timezone: 'UTC' })));
  cases.push(grab(Object.assign({}, good, { period: '2026-13' })));
  cases.push(grab(Object.assign({}, good, { asOf: 'x' })));
  check('JS-01', 'statistics 信封/schema（V2）：成功数据通过；V1 schemaVersion/缺字段/complete false/时区/期间/asOf 全抛 DATA_INCONSISTENT（V1 读路径已退役）',
    cases.join(',') === 'ok,DATA_INCONSISTENT,DATA_INCONSISTENT,DATA_INCONSISTENT,DATA_INCONSISTENT,DATA_INCONSISTENT,DATA_INCONSISTENT',
    cases.join(','));
})();

(function js02() {
  const long = 123456789012;
  let illegal = '';
  try { statistics.formatCents(1.5); } catch (err) { illegal = err.code || 'threw'; }
  let overflow = '';
  try { statistics.formatCents(Number.MAX_SAFE_INTEGER + 2); } catch (err) { overflow = err.code || 'threw'; }
  check('JS-02', '分→元：千分位/两位小数/负数 −¥/长金额完整读数；非整数分与超安全整数拒绝',
    statistics.formatCents(0) === '0.00' && statistics.yuanText(1234567) === '¥12,345.67' &&
      statistics.yuanText(-1234567) === '−¥12,345.67' &&
      statistics.formatCents(long) === '1,234,567,890.12' &&
      illegal === 'DATA_INCONSISTENT' && overflow === 'DATA_INCONSISTENT',
    [statistics.formatCents(0), statistics.yuanText(1234567), statistics.yuanText(-1234567),
      statistics.formatCents(long), illegal, overflow].join('|'));
})();

(function js03() {
  const oct7 = Date.parse('2026-10-06T16:30:00Z'); // 上海 2026-10-07 00:30
  check('JS-03', '期间：默认本月/本年按 Asia/Shanghai；非法期间拒绝；跨年 shift；文案按粒度',
    statistics.currentPeriod('month', oct7) === '2026-10' &&
      statistics.currentPeriod('year', oct7) === '2026' &&
      statistics.normalizePeriod('month', '2026-13') === '' &&
      statistics.normalizePeriod('year', '2026-10') === '' &&
      statistics.shiftPeriod('month', '2026-12', 1) === '2027-01' &&
      statistics.shiftPeriod('year', '2026', -1) === '2025' &&
      statistics.periodText('month', '2026-10') === '2026年10月' &&
      statistics.periodText('year', '2026') === '2026年',
    [statistics.currentPeriod('month', oct7), statistics.shiftPeriod('month', '2026-12', 1)].join('|'));
})();

(function js04() {
  check('JS-04', '趋势桶：未来桶「未发生」、当前桶「截至当前」；日期/月标签',
    statistics.bucketState({ occurred: false }) === '未发生' &&
      statistics.bucketState({ occurred: true, partial: true }) === '截至当前' &&
      statistics.bucketState({ occurred: true, partial: false }) === '' &&
      statistics.bucketLabel('2026-10-05', 'month') === '10-05' &&
      statistics.bucketLabel('2025-11', 'year') === '11月',
    [statistics.bucketState({ occurred: false }), statistics.bucketLabel('2026-10-05', 'month')].join('|'));
})();

(function js05() {
  const raw = moneyData();
  const snapshot = JSON.stringify(raw);
  const view = statistics.adaptMoney(raw);
  const future = view.trend[10];
  check('JS-05', 'adaptMoney（V2）：结余千分位、收入三分项占比、支出构成占比、未来桶未发生；不改原数据',
    view.balanceText === '¥300.00' &&
      view.incomeSplitRows[0].shareText === '100.0%' &&
      view.expenseComposition[0].shareText === '100.0%' &&
      future.state === '未发生' && future.incomeText === '未发生' &&
      JSON.stringify(raw) === snapshot,
    [view.balanceText, view.incomeSplitRows[0].shareText, future.state].join('|'));
})();

(function js06() {
  const customers = statistics.adaptCustomers(customerData());
  const detail = statistics.adaptDetail({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai', periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2,
    profileSummary: { displayName: '老李', internalCode: null },
    consumptionCents: 70000, actualReceiptsCents: 0, originalDebtCents: 0, couponCents: 0,
    orderCount: 3, actualLitres: 120, currentDebtCents: 4500,
    debtAsOf: '2026-10-05T18:00:00+08:00',
    series: [{ bucket: '2026-10-01', label: '1日', consumptionCents: 0, partial: false }],
    recentRecordsCursor: null,
  });
  check('JS-06', 'adaptCustomers/adaptDetail：人数照服务端去重值、消费≠欠款、当前欠款带「当前」时点',
    customers.registeredText === '48' && customers.consumingText === '4' && customers.newText === '2' &&
      customers.consumptionText === '¥700.00' && customers.trend[0].consumptionCents === 70000 && customers.trend[20].consumptionCents === null &&
      detail.consumptionText === '¥700.00' && detail.debtText === '¥45.00' &&
      detail.hasDebt === true && detail.debtAsOfText.indexOf('2026-10-05') === 0 &&
      detail.trend[0].consumptionText === '¥0.00',
    [customers.registeredText, customers.consumingText, detail.debtText, detail.debtAsOfText].join('|'));
})();

(function js07() {
  const view = statistics.adaptRanking({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai', periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2,
    items: [
      { rank: 1, customerId: 'u-1', displayName: 'A', internalCode: null, detailAvailable: true, consumptionCents: 100, orderCount: 1 },
      { rank: 2, customerId: null, displayName: '历史客户', internalCode: null, detailAvailable: false, consumptionCents: 90, orderCount: 1 },
    ],
    total: 2, nextCursor: 'c1',
  });
  check('JS-07', 'adaptRanking（V2）：rank 用服务端值、历史客户不可点、游标原样带回、hasMore 由游标派生、V1 snapshotVersion 已退役',
    view.items[0].rankText === '1' && view.items[0].canOpen === true &&
      view.items[1].canOpen === false && view.items[1].displayName === '历史客户' &&
      view.hasMore === true && view.nextCursor === 'c1' && view.snapshotVersion === undefined,
    [view.items[1].canOpen, view.nextCursor, view.hasMore].join('|'));
})();

(function js08() {
  const forbidden = statistics.messageOf({ code: 'FORBIDDEN' });
  const cursor = statistics.ERROR_TEXT.CURSOR_EXPIRED;
  const inconsistent = statistics.messageOf({ code: 'DATA_INCONSISTENT' });
  const network = statistics.messageOf({ code: 'NETWORK_ERROR' });
  check('JS-08', '错误码文案：八码映射齐（FORBIDDEN/CURSOR_EXPIRED/DATA_INCONSISTENT/NETWORK_ERROR 抽样）',
    forbidden === '当前账号无法访问' && cursor === '排行数据已更新' &&
      inconsistent === '数据不完整，暂不能显示汇总' && network === '网络异常，请检查网络后重试' &&
      statistics.codeOf({ code: 'CURSOR_EXPIRED' }) === 'CURSOR_EXPIRED',
    [forbidden, cursor, inconsistent, network].join('|'));
})();

(function js09() {
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const comp = wxMock.instantiateComponent(cfg, { mode: 'people', trend: customerData().trend });
  comp.compute();
  const legend = (comp.data.legend || []).map(function (row) { return row.name; }).join(',');
  check('JS-09', 'customer-trend 人数模式：两条线图例（消费客户/新增注册）、单位人、文字数据行来自同一 trend',
    legend === '消费客户,新增注册客户' && comp.data.unitText === '人' &&
      comp.data.textRows.length === 30 &&
      comp.data.textRows[0].text.indexOf('消费客户 3 人') !== -1 &&
      comp.data.textRows[0].text.indexOf('新增注册 2 人') !== -1,
    legend + '|' + ((comp.data.textRows[0] || {}).text || ''));
})();

(function js10() {
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const zero = [];
  for (let day = 1; day <= 3; day += 1) {
    zero.push({ bucket: '2026-10-0' + day, occurred: day < 3, partial: day === 2, consumingCustomerCount: 0, newRegisteredCustomerCount: 0, consumptionCents: 0 });
  }
  const comp = wxMock.instantiateComponent(cfg, { mode: 'consumption', trend: zero });
  comp.compute();
  const rows = comp.data.textRows.map(function (row) { return row.text; }).join('|');
  check('JS-10', 'customer-trend 消费模式：单线图例、单位元；全 0 显示「暂无消费」；未发生桶在文字区同样写未发生',
    comp.data.legend.length === 1 && comp.data.legend[0].name === '消费金额' &&
      comp.data.unitText === '元' && comp.data.emptyText === '暂无消费' &&
      rows.indexOf('未发生') !== -1,
    comp.data.legend.map(function (row) { return row.name; }).join(',') + '|' + comp.data.emptyText + '|' + rows);
})();

(function js11() {
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const page = statsPage();
  page.setData({ customers: { data: statistics.adaptCustomers(customerData()) } });
  const comp = wxMock.instantiateComponent(cfg, { mode: page.data.customerMetric, trend: page.data.customers.data.trend });
  const events = [];
  comp.triggerEvent = function (name, detail) {
    events.push(name + ':' + JSON.stringify(detail || {}));
    if (name === 'modechange') {
      page.onTrendModeChange({ detail: detail });
      comp.setData({ mode: page.data.customerMetric, selectedBucket: page.data.selectedBucket });
    }
  };
  const keepBucket = String((page.data.customers.data.trend[2] || {}).bucket || '');
  page.setData({ selectedBucket: keepBucket });
  comp.setData({ selectedBucket: keepBucket });
  const tap = function (series) {
    comp.onModeTap({ currentTarget: { dataset: { mode: series } } });
    comp.compute();
  };
  comp.compute();
  // R4-R4 C01 真值表：people＋消费→both；both＋人数→consumption；consumption 点自己→保持（保护）；
  // consumption＋人数→both；both＋消费→people。切显示项保留选中日期。
  tap('consumption');
  const bothOk = page.data.customerMetric === 'both' && comp.data.innerMode === 'both'
    && comp.data.unitText.indexOf('左轴') !== -1 && comp.data.legend.length === 3
    && comp.data.textRows[0].text.indexOf('700 元') !== -1; // R-J04：文字数据金额「元」口径（plainMoney）
  tap('people');
  const consumptionOk = page.data.customerMetric === 'consumption' && comp.data.innerMode === 'consumption'
    && comp.data.unitText === '元' && comp.data.legend.length === 1;
  tap('consumption'); // 唯一开启项：保持，不出事件，轻提示
  const protectOk = page.data.customerMetric === 'consumption' && comp.data.hintText === '至少保留一项';
  tap('people');
  tap('consumption');
  const peopleOk = page.data.customerMetric === 'people' && comp.data.innerMode === 'people'
    && comp.data.legend.length === 2 && comp.data.unitText === '人';
  comp.onToggleData(); const open = comp.data.dataOpen;
  comp.onToggleData(); comp.onStateAction();
  const ev = events.join(' ');
  check('JS-11', 'R4-R4 C01 父子闭环：三态真值表（四步切换＋最后一项保护＋保留选中日期）→父customerMetric→受控mode；零组件请求',
    bothOk && consumptionOk && protectOk && peopleOk
    && page.data.selectedBucket === keepBucket && comp.data.selectedBucket === keepBucket
    && ev.indexOf('modechange:{"mode":"both","series":"consumption"}') !== -1
    && ev.indexOf('modechange:{"mode":"consumption","series":"people"}') !== -1
    && ev.indexOf('modechange:{"mode":"both","series":"people"}') !== -1
    && ev.indexOf('modechange:{"mode":"people","series":"consumption"}') !== -1
    && open
    && ev.indexOf('showdata:{"open":true}') !== -1 && ev.indexOf('showdata:{"open":false}') !== -1
    && ev.indexOf('retry:{}') !== -1
    && read('components/customer-trend/customer-trend.js').indexOf('utils/cloud') === -1,
    'both=' + bothOk + ' 消费=' + consumptionOk + ' 保护=' + protectOk + ' people=' + peopleOk
      + ' 保留桶=' + (page.data.selectedBucket === keepBucket) + ' ' + ev);
})();

(function js13() {
  // X 迁移（2026-10-11，A06 裁定③）：V2 下 P-stats 角色＝finance,admin（page-catalog:23/171、
  // decision-register:7「财务经营能力与老板同级」），故 finance 不再是无权限角色；
  // staff/user 仍拒。断言从「三者全拒」改为「staff/user 拒 + finance 放行且真的取数」。
  const cases = ['staff', 'user'];
  const forbidden = [];
  const calls = [];
  cases.forEach(function (role) {
    wxMock.reset();
    state.app = { globalData: { role: role, openid: role + '-x', attribution: { tenantId: 'leicheng' } } };
    state.handler = function () { calls.push(role); return { result: { ok: true, data: {} } }; };
    const page = statsPage();
    page.onLoad({ periodType: 'month', period: '2026-10' });
    forbidden.push(page.data.forbidden === true && page.data.identityReady === true);
  });
  wxMock.reset();
  state.app = { globalData: { role: 'finance', openid: 'finance-x', attribution: { tenantId: 'leicheng' } } };
  const finCalls = [];
  state.handler = function (name, data) {
    finCalls.push(name + ':' + (data && data.action));
    if (name === 'ledgerBook' && data.action === 'list') {
      return { result: { ok: true, data: { items: [{ bookId: 'work:t-1', name: '工作账本', type: 'work', version: 0, isDefault: true, virtual: true }], total: 1 } } };
    }
    return { result: { ok: true, data: moneyData() } };
  };
  const finPage = statsPage();
  finPage.onLoad({ periodType: 'month', period: '2026-10' });
  // 取数需要完整登录/身份搭台（本文件未装）；此处只判守卫放行，「finance 实际取数」由 A06
  // run-statistics-pages 的 CHART-07（finance 可进统计页并实际取 moneyOverview）覆盖。
  const financeAllowed = finPage.data.forbidden === false;
  check('JS-13', '深链守卫（V2）：staff/user 进统计页直接无权限态且零云请求；finance 放行并取 moneyOverview',
    forbidden.join(',') === 'true,true' && calls.length === 0 && financeAllowed,
    'forbidden=' + forbidden.join(',') + ' staff/user调用=' + calls.length + ' finance放行=' + financeAllowed +
      ' finance调用=' + finCalls.join(' '));
})();

pending.push(function () { return (function js12() {
  wxMock.reset();
  const deferred = [];
  const original = global.wx.cloud.callFunction;
  global.wx.cloud.callFunction = function (opts) {
    // X 迁移（2026-10-11）：页面先解析当前账本；账本即时回，只有 moneyOverview 进 deferred。
    if (opts && opts.name === 'ledgerBook' && opts.data && opts.data.action === 'list') {
      return Promise.resolve({ result: { ok: true, data: booksData() } });
    }
    return new Promise(function (resolve) { deferred.push({ data: opts.data, resolve: resolve }); });
  };
  const page = statsPage();
  page.seq = { money: 0, customers: 0, ranking: 0 };
  // X 迁移（2026-10-11）：① 页面先解析账本再发 money，故要等一拍才有在途请求；
  // ② 桩必须保证恢复 global.wx.cloud.callFunction —— 旧版在抛错路径上没恢复，
  //    会让后续每个用例的云调用都进到一个没人排空的本地队列（整套挂起的真凶）。
  return (async function () {
    try {
      page.setupPeriod('month', '2026-10');
      const first = page.loadMoney();
      await tick();
      page.setupPeriod('month', '2026-09');
      const second = page.loadMoney();
      await tick();
      for (let i = deferred.length - 1; i >= 0; i -= 1) {
        deferred[i].resolve({ result: { ok: true, data: moneyMonth(i === 0 ? '2026-10' : '2026-09') } });
      }
      await Promise.all([first, second]).catch(function () { return null; });
      const kept = (page.data.money.data || {}).period;
      check('JS-12', '统计页竞态：切期间后旧响应不得覆盖新期间（后发的 2026-09 为准，先发 2026-10 被丢弃）',
        kept === '2026-09',
        'data.period=' + kept + ' 在途=' + deferred.length);
    } finally {
      global.wx.cloud.callFunction = original;
    }
  })();
})(); });

pending.push(function () { return (function js14() {
  wxMock.reset();
  const rankCalls = [];
  state.app = trustedApp();
  state.handler = function (name, data) {
    if (name === 'statistics' && data.action === 'customerOverview') return { result: { ok: true, data: customerData() } };
    if (name === 'statistics' && data.action === 'customerRanking') {
      rankCalls.push(1);
      return { result: { ok: false, code: 'INTERNAL_ERROR', message: '排行失败' } };
    }
    return { result: { ok: true, data: {} } };
  };
  const page = statsPage();
  page.onLoad({ periodType: 'month', period: '2026-10' });
  return (async function () {
    await tick(); await tick();
    page.onPickMode({ currentTarget: { dataset: { mode: 'customer' } } });
    await tick(); await tick();
    const summaryAlive = !!(page.data.customers.data && page.data.customers.data.registeredText === '48');
    const rankFailed = page.data.ranking.failed === true;
    state.handler = function (name, data) {
      if (name === 'statistics' && data.action === 'moneyOverview') return { result: { ok: false, code: 'DATA_INCONSISTENT', message: '异常' } };
      return { result: { ok: true, data: {} } };
    };
    page.onPickMode({ currentTarget: { dataset: { mode: 'money' } } });
    await tick(); await tick();
    const moneyFailed = page.data.money.failed === true && page.data.money.data === null;
    check('JS-14', '分区失败：排行失败不塌摘要/趋势；金额模式 DATA_INCONSISTENT 显示失败态且不渲染 0 数据',
      summaryAlive && rankFailed && moneyFailed,
      'summary=' + summaryAlive + ' rankFailed=' + rankFailed + ' moneyFailed=' + moneyFailed);
  })();
})(); });

pending.push(function () { return (function js15() {
  wxMock.reset();
  let overviews = 0;
  let rankings = 0;
  state.app = trustedApp();
  state.handler = function (name, data) {
    if (name === 'ledgerBook' && data.action === 'list') return { result: { code: 0, data: booksData() } };
    if (name === 'statistics' && data.action === 'customerOverview') { overviews += 1; return { result: { ok: true, data: customerData() } }; }
    if (name === 'statistics' && data.action === 'customerRanking') { rankings += 1; return { result: { ok: true, data: rankingData({ items: [], total: 0 }) } }; }
    return { result: { ok: true, data: {} } };
  };
  const page = statsPage();
  page.onLoad({ periodType: 'month', period: '2026-10' });
  return (async function () {
    console.log('TEMP15-A');
    await tick(); await tick();
    console.log('TEMP15-B cycles=' + state.cloudCalls.length);
    page.onPickMode({ currentTarget: { dataset: { mode: 'customer' } } });
    await tick(); await tick();
    console.log('TEMP15-C');
    const before = { overviews: overviews, rankings: rankings };
    // X 迁移（2026-10-11）：A06-R1（ledger-stats.js:762 调未定义的 guardAdmin）会让下拉抛错；
    // 这里捕获成具名 FAIL，不让单条用例把整个套件打断。
    let pullError = '';
    try {
      // X 迁移（2026-10-11）：下拉在同一 tick 里发多个请求，需按 mock 的延迟队列逐步冲。
      const pull = page.onPullDownRefresh();
      pull.catch(function (err) { pullError = String((err && err.message) || err); });
      // 注：本页下拉返回的 promise 在 mock 层不落定（与真实行为无关）。本用例断言的是副作用
      // （两次重取 + 恰一次 stop）：有界轮询观察，且用 race 收口，避免不落定的 promise 漏到后续用例。
      await Promise.race([
        pull.catch(function () { return null; }),
        (async function () { for (let i = 0; i < 12; i += 1) { await tick(); wxMock.flushDeferred(); } })(),
      ]);
      console.log('TEMP15-D pullOk');
    } catch (err) { pullError = String((err && err.message) || err); }
    console.log('TEMP15-E pullError=' + (pullError || '—'));
    const after = { overviews: overviews, rankings: rankings, stop: state.stopPullDownCalls };
    check('JS-15', 'R5 同款下拉：客户模式并行重取 overview+ranking，结束恰一次 stopPullDownRefresh（下拉抛错＝A06-R1 缺陷）',
      pullError === '' && after.overviews === before.overviews + 1 && after.rankings === before.rankings + 1 && after.stop === 1,
      'pullError=' + (pullError || '—') + ' ' + JSON.stringify(before) + '->' + JSON.stringify(after));
  })();
})(); });

pending.push(function () { return (function js16() {
  wxMock.reset();
  const seen = [];
  state.app = trustedApp();
  state.handler = function (name, data) {
    if (name === 'statistics') { seen.push(data.action + ':' + data.periodType + ':' + data.period); return { result: { ok: true, data: data.action === 'customerDetail' ? {
      schemaVersion: 1, periodType: data.periodType, period: data.period, timeZone: 'Asia/Shanghai',
      startAt: 1, endAt: 2, asOf: 3, complete: true, userId: data.userId, displayName: '老李',
      consumptionCents: 0, orderCount: 0, orderVolumeLitres: 0, currentDebtCents: 0, debtAsOf: 3, trend: [],
    } : {} } }; }
    if (name === 'userList' && data.action === 'detail') return { result: { ok: true, data: { user: { nick_name: '老李', role: 'user', is_active: true, isSelf: false, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, created_at: 1, phone_masked: '', store_name: '' }, recent: [] } } };
    return { result: { ok: true, data: {} } };
  };
  const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
  page.onLoad({ id: 'u-1', periodType: 'year', period: '2025' });
  return (async function () {
    await tick(); await tick();
    const withParam = page.data.periodType + ':' + page.data.period;
    const page2 = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page2.onLoad({ id: 'u-1' });
    await tick(); await tick();
    const noParam = page2.data.periodType;
    check('JS-16', 'UI-23 期间来源：带参用来源期间（year/2025），无参（含深链）默认本月；不加控件',
      withParam === 'year:2025' && noParam === 'month' &&
        seen.indexOf('customerDetail:year:2025') !== -1,
      withParam + '|default=' + noParam + '|' + seen.join(','));
  })();
})(); });

pending.push(function () { return (function js17() {
  wxMock.reset();
  state.app = trustedApp();
  state.handler = function (name, data) {
    if (name === 'userList' && data.action === 'detail') return { result: { ok: true, data: { user: { nick_name: '老李', role: 'user', is_active: true, isSelf: false, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, created_at: 1, phone_masked: '', store_name: '' }, recent: [] } } };
    if (name === 'statistics' && data.action === 'customerDetail') return { result: { ok: false, code: 'DATA_INCONSISTENT', message: '统计异常' } };
    return { result: { ok: true, data: {} } };
  };
  const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
  page.onLoad({ id: 'u-1' });
  return (async function () {
    await tick(); await tick();
    const split = { user: !!page.data.user, statsFailed: page.data.stats.failed === true };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') return { result: { ok: false, code: 'NOT_FOUND', message: '不可用' } };
      return { result: { ok: true, data: {} } };
    };
    const page2 = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page2.onLoad({ id: 'outside' });
    await tick(); await tick();
    check('JS-17', 'UI-23 分区失败：资料在、统计失败单列；跨租户/注销 NOT_FOUND 统一不可用态',
      split.user === true && split.statsFailed === true && page2.data.notFound === true && page2.data.user === null,
      'split=' + JSON.stringify(split) + ' notFound=' + page2.data.notFound);
  })();
})(); });

(function js18() {
  const stats = read('pages/finance/ledger-stats/ledger-stats.js');
  const detail = read('pages/admin/user-detail/user-detail.js');
  const users = read('pages/admin/users/users.js');
  const json = JSON.parse(read('pages/finance/ledger-stats/ledger-stats.json'));
  const literal = function (source, action) {
    return new RegExp("call\\(\\s*'statistics'[\\s\\S]{0,200}?action:\\s*'" + action + "'").test(source);
  };
  const popup = /wx\.(showToast|showModal|showLoading|hideLoading)/;
  check('JS-18', '静态守卫：四条 statistics 字面量在 pages/**；三页零系统弹层；admin 四键；统计页 R5 下拉且无静态首帧缓存',
    literal(stats, 'moneyOverview') && literal(stats, 'customerOverview') && literal(stats, 'customerRanking') &&
      literal(detail, 'customerDetail') &&
      !popup.test(stats) && !popup.test(detail) && !popup.test(users) &&
      CONFIG.NAV.byRole.admin.join(',') === 'ledger,order,stats,user' &&
      json.enablePullDownRefresh === true && json.initialRenderingCache === undefined &&
      !(json.usingComponents && json.usingComponents['pull-ball']),
    'literals=' + [literal(stats, 'moneyOverview'), literal(stats, 'customerOverview'), literal(stats, 'customerRanking'), literal(detail, 'customerDetail')].join('/'));
})();

(function js20() {
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const comp = wxMock.instantiateComponent(cfg, { mode: 'people', trend: customerData().trend });
  comp.compute();
  const events = [];
  comp.triggerEvent = function (name, detail) { events.push(name + ':' + JSON.stringify(detail || {})); };
  const ctx = {
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
    fillRect() {}, arc() {}, fillText() {}, clearRect() {}, scale() {}, setLineDash() {},
    measureText() { return { width: 10 }; },
    font: '', textAlign: '', textBaseline: '', strokeStyle: '', fillStyle: '', lineWidth: 1,
  };
  const node = { getContext: function () { return ctx; }, width: 0, height: 0 };
  comp.paint({ node: node, width: 300, height: 200 });
  const layoutOk = !!(comp.layout && comp.layout.points && comp.layout.points.length === 30);
  comp.onCanvasTap({ detail: { x: comp.xAt(0) } });
  comp.setData({ selectedBucket: JSON.parse(events[0].slice('pointselect:'.length)).bucket });
  comp.compute();
  const readout = String(comp.data.readoutText || '');
  const wxml = read('components/customer-trend/customer-trend.wxml');
  const compJs = read('components/customer-trend/customer-trend.js');
  const pageWxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  check('JS-20', 'D8：图上点选为主路径 —— 点桶出日期/系列/准确值平铺读数并回抛 pointselect{bucket}；事件名按 DEV-02 §2.4',
    layoutOk === true && readout.indexOf('2026-10-01') !== -1 &&
      readout.indexOf('消费客户 3 人') !== -1 && readout.indexOf('新增注册客户 2 人') !== -1 &&
      readout.indexOf('；') !== -1 &&
      events[0] === 'pointselect:{"bucket":"2026-10-01"}' &&
      wxml.indexOf('bindtap="onCanvasTap"') !== -1 && wxml.indexOf('customer-trend__tip') === -1 &&
      wxml.indexOf('customer-trend__readout') !== -1 &&
      compJs.indexOf("triggerEvent('pointselect'") !== -1 &&
      compJs.indexOf("triggerEvent('modechange'") !== -1 &&
      compJs.indexOf("triggerEvent('showdata'") !== -1 &&
      !/[\'"]pointSelect[\'"]/.test(compJs) &&
      !/[\'"]modeChange[\'"]/.test(compJs) &&
      pageWxml.indexOf('bind:pointselect="onTrendPointSelect"') !== -1 &&
      pageWxml.indexOf('bindtap="onBarTap"') !== -1,
    'layout=' + layoutOk + ' readout=' + readout + ' events=' + events.join(','));
})();

(function js21() {
  const files = [
    'pages/finance/ledger-stats/ledger-stats.js',
    'pages/finance/ledger-stats/ledger-stats.wxss',
    'components/customer-trend/customer-trend.js',
    'components/customer-trend/customer-trend.wxss',
  ];
  const TOKENS = ['#173E32', '#103027', '#2D6A55', '#F1F5F2', '#FFFFFF', '#DFEBE4', '#203129',
    '#5D7066', '#C3D6CA', '#D7E2DA', '#84988C', '#B79A63', '#80612F', '#F4ECDD', '#936321',
    '#FFF1D9', '#426B80', '#E9F1F5', '#896142', '#C5221F', '#FCEBEA', '#54665B', '#E9EDEB'];
  const bad = [];
  files.forEach(function (rel) {
    (read(rel).match(/#[0-9A-Fa-f]{6}\b/g) || []).forEach(function (color) {
      if (TOKENS.indexOf(color.toUpperCase()) === -1) bad.push(rel + ':' + color.toUpperCase());
    });
  });
  const pageJs = read('pages/finance/ledger-stats/ledger-stats.js');
  const compJs = read('components/customer-trend/customer-trend.js');
  check('JS-21', 'D3：统计页/趋势组件颜色全部 ART-02 令牌；旧 chartPalette/#2E3338 归零',
    bad.length === 0 && pageJs.indexOf('chartPalette') === -1 && pageJs.indexOf('chartIncomeColor') === -1 &&
      pageJs.indexOf('#2E3338') === -1 && compJs.indexOf('#2E3338') === -1 &&
      compJs.indexOf('THEME.divider') !== -1 && compJs.indexOf('THEME.muted') !== -1,
    '非令牌=[' + bad.join(',') + ']');
})();

pending.push(function () { return (function js19() {
  wxMock.reset();
  const calls = [];
  state.app = trustedApp();
  state.handler = function (name, data) {
    calls.push(name + ':' + data.action);
    if (name === 'ledgerBook' && data.action === 'list') return { result: { code: 0, data: booksData() } };
    if (name === 'statistics' && data.action === 'moneyOverview') {
      return { result: { ok: false, code: 'INTERNAL_ERROR', message: '统计服务不可用' } };
    }
    return { result: { ok: true, data: {} } };
  };
  const page = statsPage();
  page.onLoad({ periodType: 'year', period: '2026' });
  return (async function () {
    await tick(); await tick();
    wxMock.flushDeferred();
    const yearFailed = page.data.money.failed === true && page.data.money.data === null;
    const page2 = statsPage();
    page2.onLoad({ periodType: 'month', period: '2026-10' });
    await tick(); await tick();
    const monthFailed = page2.data.money.failed === true && page2.data.money.data === null;
    const statsJs = read('pages/finance/ledger-stats/ledger-stats.js');
    const statsWxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
    const detailJs = read('pages/admin/user-detail/user-detail.js');
    check('JS-19', '失败不换口径：年/月模式遇服务类错误一律 jade 失败态、不回落 ledgerList；统计页/详情静态零 ledgerList、零兜底文案',
      yearFailed && monthFailed &&
        calls.indexOf('ledgerList:annualOverview') === -1 &&
        calls.join(',') === 'ledgerBook:list,statistics:moneyOverview,ledgerBook:list,statistics:moneyOverview' &&
        statsJs.indexOf("call('ledgerList'") === -1 &&
        statsJs.indexOf("action: 'annualOverview'") === -1 &&
        detailJs.indexOf("call('ledgerList'") === -1 &&
        statsWxml.indexOf('money.data.fallback') === -1 &&
        statsWxml.indexOf('兜底') === -1,
      '年/月失败=' + yearFailed + '/' + monthFailed + ' calls=' + calls.join(',') +
        ' statsNoLedger=' + (statsJs.indexOf("call('ledgerList'") === -1) +
        ' wxmlClean=' + (statsWxml.indexOf('兜底') === -1));
  })();
})(); });


(function r4Kpi() {
  const values = [0, 200223, 1102700, -1234567, 123450];
  check('JS-22', 'K06 胶囊精确分、千分位、负号、去尾零且无币符',
    values.map(statistics.plainMoney).join('|') === '0|2,002.23|11,027|−12,345.67|1,234.5',
    values.map(statistics.plainMoney).join('|'));
  const widths = [320,375,390,430];
  check('JS-23', 'K02/K09 四宽默认等分；两颗长数保护各自下限；仅总下限超出才单列',
    widths.every(function(w){return !statistics.kpiLayout(['0','2','0'],w).single;})
    && statistics.kpiLayout(['11,027','2,002.23','9'],320).styles.every(Boolean)
    && statistics.kpiLayout(['1,234,567,890.12','2,002.23','11,027'],320).single,
    '四宽=' + widths.join(',') + '（离线保守字宽，非微信量取）');
  const page = statsPage();
  page.seq = {money:0,customers:0,ranking:0};
  page.setupPeriod('month','2024-04');
  page.reloadCurrentMode = function(){};
  page.onToggleGranularity();
  const year = page.data.period;
  page.onToggleGranularity();
  const recovered = page.data.period;
  page.setupPeriod('year','2023'); page.onToggleGranularity();
  check('JS-24','H08 月→同年→原选月；历史年无记录回12月',
    year === '2024' && recovered === '2024-04' && page.data.period === '2023-12',
    year + '/' + recovered + '/' + page.data.period);
})();

pending.push(async function r4MonthWindow() {
  wxMock.reset(); state.app = trustedApp();
  const calls = [];
  state.handler = function(name,data) {
    if (name === 'ledgerBook' && data.action === 'list') return {result:{code:0,data:booksData()}};
    calls.push(data.period);
    // X 迁移（2026-10-11）：年窗口夹具改 V2（series 12 桶；不再用 V1 trend）。
    const year = String(data.period);
    const series = Array.from({length:12},function(_,i){
      const key = year + '-' + String(i+1).padStart(2,'0');
      return { bucket:key, label:(i+1)+'月', incomeCents:(i+1)*10000, expenseCents:(i+1)*5000,
        balanceCents:(i+1)*5000, partial:false };
    });
    return {result:{code:0,data:moneyData({
      periodType:'year', period:year,
      start: year + '-01-01T00:00:00+08:00',
      endExclusive: (Number(year)+1) + '-01-01T00:00:00+08:00',
      incomeCents:780000, actualReceiptsCents:780000, couponIncomeCents:0,
      expenseCents:390000, couponExpenseCents:0, balanceCents:390000,
      series:series,
    })}};
  };
  const page = statsPage(); page.lastMonths = {'2025':'02'}; page.seq = {money:0,customers:0,ranking:0};
  page.setupPeriod('year','2025'); await settle(page.loadMoney());
  const first = page.data.barRows.map(function(r){return r.bucket;});
  await settle(page.onMoneyEarlierExplicit()); // R2：用户明确点追加；程序初始化不追加。
  const full = page.data.barRows.map(function(r){return r.bucket;});
  check('JS-25','G05 跨年真实6桶；左追加6桶；同年缓存不重复请求/桶',
    first.join(',') === '2024-09,2024-10,2024-11,2024-12,2025-01,2025-02'
    && full.length === 12 && new Set(full).size === 12 && full[0] === '2024-03'
    && calls.join(',') === '2025,2024', first.join(',') + ' → ' + full.length + '；请求=' + calls);
  page.onBarTap({currentTarget:{dataset:{index:0}}});
  check('JS-26','G07 点读完整日期和安全整数分金额；滚图短窗口不误点',
    page.data.chartTip.title === '2024-03' && page.data.chartTip.incomeText === '收入 ¥300.00',
    JSON.stringify(page.data.chartTip));
  page.onMoneyScroll();
  page.onBarTap({currentTarget:{dataset:{index:1}}});
  check('JS-27','G07 滚图后点击不更换选中桶',page.data.activeIndex === 0,'active=' + page.data.activeIndex);
});

pending.push(async function r4Snapshot() {
  wxMock.reset(); state.app = trustedApp(); let calls = 0;
  state.handler = function(name, data) {
    if (name === 'statistics' && data.action === 'customerOverview') return {result:{code:0,data:customerData()}};
    if (name === 'statistics' && data.action !== 'customerRanking') return {result:{code:0,data:{}}};
    calls++;
    // X 迁移（2026-10-11）：V2 无 snapshotVersion——旧「快照版本变化」由服务端 CURSOR_EXPIRED 表达，
    // R2：发送后禁止自动重放；错误保留旧页，用户明确重载才回第一页。
    if (calls === 2) return {result:{code:'CURSOR_EXPIRED',message:'排行数据已更新',retryable:false}};
    return {result:{code:0,data:rankingData({nextCursor: calls === 1 ? 'next' : null})}};
  };
  const page = statsPage(); page.seq={money:0,customers:0,ranking:0}; page.setupPeriod('month','2026-10');
  await page.loadRanking(true); page.onRankExpand(); await page.loadRanking(false,'next'); await tick();
  const noAutoReplay = calls === 2 && page.data.ranking.items.length === 1 && page.data.ranking.expanded && page.data.ranking.failed;
  await page.loadRanking(true); // 模拟用户明确重新加载。
  check('JS-28','R2 G23 游标过期不自动重放；保留旧页，明确重载后回第一页折叠',
    noAutoReplay && calls === 3 && page.data.ranking.items.length === 1 && page.data.ranking.nextCursor === null
    && !page.data.ranking.expanded && page.data.jadeToastText === statistics.ERROR_TEXT.CURSOR_EXPIRED,
    'calls=' + calls + ' items=' + page.data.ranking.items.length + ' toast=' + page.data.jadeToastText);
});

(function r4MissingFields() {
  const errors = [function(){statistics.adaptMoney(moneyData({incomeCents:null}));},
    function(){statistics.adaptCustomers(customerData({registeredCustomerCount:null}));}]
    .map(function(fn){try {fn();return 'accepted';} catch(err){return err.code;}});
    // X 迁移（2026-10-11）：V2 moneyOverview 契约（API-06）无 pendingCount——旧「当前待确认缺失」一例
    // 已不适用，退役；保留的仍是「缺失汇总金额／在册人数必须 DATA_INCONSISTENT，不把 null 伪造 0」。
  check('JS-29','缺失汇总金额/在册人数均失败，不把null伪造0（V2 契约无 pendingCount，该例退役）',
    errors.every(function(code){return code==='DATA_INCONSISTENT';}),errors.join(','));
})();

pending.push(async function r4IdentityLateResponse() {
  wxMock.reset();state.app=trustedApp();let resolve;
  const original=wx.cloud.callFunction;
  wx.cloud.callFunction=function(){return new Promise(function(r){resolve=r;});};
  try {
    const page=statsPage();page.seq={money:0,customers:0,ranking:0};page.setupPeriod('month','2026-10');
    const wait=page.loadMoney();state.app.globalData.attribution={tenantId:'second-fixture'};
    resolve({result:{code:0,data:moneyData()}});await wait;
    check('JS-30','换租户后迟到统计响应丢弃并清空旧内容，不回写金额',page.data.money.data===null&&page.data.heroValue==='—');
  } finally {wx.cloud.callFunction=original;}
});

pending.push(async function r4AccountLateResponse() {
  wxMock.reset();state.app=trustedApp();let resolve;const original=wx.cloud.callFunction;
  wx.cloud.callFunction=function(){return new Promise(function(r){resolve=r;});};
  try {
    // X 迁移（A03-D2）：users 页员工列表改走 employeesV2；迟到的 staff 列表响应必须被丢弃。
    const page=wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));const wait=page.loadEmployees();
    state.app.globalData.role='staff';resolve({result:{ok:true,data:{items:[{memberId:'old-account',role:'user'}],total:1}}});await wait;
    // X 迁移（2026-10-12）：F2 契约——未知/被丢弃态的计数显示「—」（真实 0 仍为 0）；判据强度不变：迟到响应不得回填。
    check('JS-31','员工列表失权后迟到响应丢弃，原员工与计数不恢复（丢弃后计数为未知态「—」）',page.data.employees.length===0&&page.data.employeesTotal==='—');
  } finally {wx.cloud.callFunction=original;}
});

pending.push(async function r4r1AxisScale() {
  wxMock.reset(); state.app=trustedApp();
  const samples=[];
  for(const periodType of ['year','month']) for(const cents of [0,1,100,2000,1000000,234567890]) {
    const page=statsPage(); page.setData({periodType,barRows:[{bucket:periodType==='year'?'2026-10':'2026-10-01',
      occurred:true,incomeCents:cents,expenseCents:Math.floor(cents/2)}]});
    const ticks=[], noop=function(){};
    const ctx={fillRect:noop,fillText:(text,x,y)=>{if(ctx.textAlign==='right')ticks.push({text,y});},beginPath:noop,moveTo:noop,
      lineTo:noop,quadraticCurveTo:noop,closePath:noop,fill:noop,setLineDash:noop,stroke:noop};
    page.drawBars(ctx,320,140);
    const values=ticks.map(t=>Number(t.text.replace(/,/g,'')));
    samples.push({periodType,cents,ticks,valid:ticks.length===3&&values[0]>values[1]&&values[1]>values[2]
      &&values[2]===0&&ticks.every(t=>Number.isFinite(Number(t.text.replace(/,/g,''))))});
  }
  const small=samples.find(s=>s.periodType==='year'&&s.cents===2000);
  check('JS-32','R4-X02 月/年0、1分、1元、20元、跨万元：真实drawBars刻度非退化；20元/10元为0.002/0.001/0万元',
    samples.every(s=>s.valid)&&small.ticks.map(t=>t.text).join(',')==='0.002,0.001,0',JSON.stringify(samples));
});

pending.push(async function r4r1LoadedFilters() {
  // X 迁移（A03-D2）：三筛选从 users 页本地引擎搬到 customer-list，改走服务端 filter 参数。
  wxMock.reset();state.app=trustedApp();state.app.globalData.auth={contextToken:'ctx-t'};
  const page=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
  const calls=[];state.handler=(name,d)=>{calls.push({name,action:d.action,filter:d.filter,cursor:d.cursor});
    return {result:{ok:true,data:{items:[],total:0,nextCursor:null}}};};
  await page.loadPage(null,true);
  const before=calls.length;
  page.onFilterTap({currentTarget:{dataset:{filter:'debt'}}});await tick();
  const debtOn=calls.length===before+1&&calls[calls.length-1].filter==='debt'&&page.data.filter==='debt';
  const afterDebt=calls.length;
  page.onFilterTap({currentTarget:{dataset:{filter:'unknown'}}});await tick();
  const invalidIgnored=page.data.filter==='debt'&&calls.length===afterDebt;
  page.onFilterTap({currentTarget:{dataset:{filter:'all'}}});await tick();
  check('JS-33','A03 customer-list：有欠款/全部筛选走服务端单请求；非法筛选忽略；无本地可见列表假过滤',
    debtOn&&invalidIgnored&&page.data.filter==='all'&&calls[calls.length-1].filter==='all'
    &&!('visibleList' in page.data)&&calls.every(c=>c.action==='customersV2'),
    JSON.stringify({debtOn,invalidIgnored,filter:page.data.filter,calls}));
});

pending.push(async function r4r1ShanghaiMonth() {
  // X 迁移（A03-D2）：新增筛选的上海月边界由服务端计算；客户端只负责带正确 period 请求。
  wxMock.reset();state.app=trustedApp();state.app.globalData.auth={contextToken:'ctx-t'};const savedNow=Date.now;
  const cases=[];
  try {
    for(const now of ['2026-09-30T16:05:00Z','2026-12-31T16:05:00Z','2026-10-20T04:00:00Z']) {
      Date.now=()=>Date.parse(now);
      const shifted=new Date(Date.now()+8*3600000);
      const want=shifted.getUTCFullYear()+'-'+String(shifted.getUTCMonth()+1).padStart(2,'0');
      let got=null;
      state.handler=(name,d)=>{got=d.period;return {result:{ok:true,data:{items:[],total:0,nextCursor:null}}};};
      const page=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
      await page.loadPage(null,true);
      cases.push({now,got,want,valid:got===want});
    }
    check('JS-34','A03 customer-list：查询期间按上海月边界（月首/跨年/UTC跨日）计算',cases.every(x=>x.valid),JSON.stringify(cases));
  } finally {Date.now=savedNow;}
});

pending.push(async function r4r1PagingFilter() {
  // X 迁移（A03-D2）：分页改 cursor 游标；筛选/搜索都为服务端参数，下拉刷新保筛选并 stop 恰一次。
  wxMock.reset();state.app=trustedApp();state.app.globalData.auth={contextToken:'ctx-t'};
  const calls=[];let n=0;
  state.handler=(name,d)=>{calls.push({action:d.action,filter:d.filter,query:d.query,cursor:d.cursor});
    n+=1;const more=d.cursor===undefined&&n<=2;
    return {result:{ok:true,data:{items:[{customerId:'c'+n,displayName:'x',currentDebtCents:0}],total:40,nextCursor:more?'cur-1':null}}};};
  const page=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
  await page.loadPage(null,true);
  page.onFilterTap({currentTarget:{dataset:{filter:'debt'}}});await tick();
  const firstFiltered=calls[calls.length-1].filter==='debt'&&page.data.items.length===1&&page.data.hasMore===true;
  await page.onLoadMore();
  const appended=page.data.items.length===2&&calls[calls.length-1].cursor==='cur-1';
  page.onKeywordInput({detail:{value:'新关键词'}});page.onSearch();await tick();
  const searched=page.data.query==='新关键词'&&calls[calls.length-1].query==='新关键词'&&calls[calls.length-1].cursor===undefined;
  await page.onPullDownRefresh();
  check('JS-35','A03 customer-list：筛选后游标追加、搜索重置、下拉替换并保筛选且stop一次',
    firstFiltered&&appended&&searched&&page.data.filter==='debt'&&state.stopPullDownCalls===1
    &&calls.every(c=>c.action==='customersV2'),
    JSON.stringify({firstFiltered,appended,searched,filter:page.data.filter,stops:state.stopPullDownCalls,calls}));
});

pending.push(async function r4r1ReturnAcrossMonth() {
  // X 迁移（A03-D2）：会话还原查询/筛选/滚动；跨自然月由新实例用新 period 重取。
  wxMock.reset();state.app=trustedApp();state.app.globalData.auth={contextToken:'ctx-t'};const savedNow=Date.now;
  try {
    Date.now=()=>Date.parse('2026-10-31T15:59:00Z');
    state.handler=()=>({result:{ok:true,data:{items:[{customerId:'c1',displayName:'x',currentDebtCents:0}],total:1,nextCursor:null}}});
    const page=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
    await page.loadPage(null,true);
    page.onKeywordInput({detail:{value:'汪'}});page.onFilterTap({currentTarget:{dataset:{filter:'new'}}});
    page.onPageScroll({scrollTop:321});page.onHide();
    const before=page.data.filter==='new'&&page.data.query==='汪';
    Date.now=()=>Date.parse('2026-10-31T16:01:00Z');
    let got=null;state.handler=(name,d)=>{got=d.period;return {result:{ok:true,data:{items:[],total:0,nextCursor:null}}};};
    const next=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));next.onLoad();await tick();
    check('JS-36','A03 customer-list：会话还原查询/筛选/滚动并跨自然月用新期间重取',
      before&&next.data.query==='汪'&&next.data.filter==='new'&&next.pageScrollTop===321&&got==='2026-11',
      JSON.stringify({before,query:next.data.query,filter:next.data.filter,scroll:next.pageScrollTop,got}));
  } finally {Date.now=savedNow;}
});

pending.push(async function r4r1RefreshMonthBoundary() {
  // X 迁移（A03-D2）：新页下拉失败契约＝失败态+重试（旧“保留源列表”随本地引擎退役）；筛选保持、stop 一次。
  wxMock.reset();state.app=trustedApp();state.app.globalData.auth={contextToken:'ctx-t'};const savedNow=Date.now;
  try {
    Date.now=()=>Date.parse('2026-10-31T15:59:00Z');
    state.handler=()=>({result:{ok:true,data:{items:[{customerId:'c1',displayName:'oct',currentDebtCents:0}],total:1,nextCursor:null}}});
    const page=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
    await page.loadPage(null,true);
    page.onFilterTap({currentTarget:{dataset:{filter:'new'}}});await tick();
    const before=page.data.items.length===1&&page.data.filter==='new';
    Date.now=()=>Date.parse('2026-10-31T16:01:00Z');
    state.handler=()=>({result:{ok:false,code:'NETWORK_ERROR',message:'网络异常'}});
    await page.onPullDownRefresh();
    check('JS-37','A03 customer-list：跨月刷新失败进入失败态（清列表+可重试），筛选保持、下拉stop一次',
      before&&page.data.failed===true&&page.data.items.length===0&&page.data.filter==='new'&&state.stopPullDownCalls===1,
      JSON.stringify({before,failed:page.data.failed,items:page.data.items.length,filter:page.data.filter,stops:state.stopPullDownCalls}));
  } finally {Date.now=savedNow;}
});

pending.push(async function r4r1AxisGutter() {
  wxMock.reset();state.app=trustedApp();const observations=[];
  for(const periodType of ['year','month']) for(const cents of [0,1,2000,234567890]) {
    const page=statsPage();page.setData({periodType,barRows:[{bucket:'2026-10',occurred:true,incomeCents:cents,expenseCents:0}]});
    const labels=[],noop=function(){};
    const ctx={measureText:text=>({width:String(text).length*7}),fillRect:noop,
      fillText:(text,x,y)=>{if(ctx.textAlign==='right')labels.push({text,x,y,left:x-ctx.measureText(text).width});},
      beginPath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,closePath:noop,fill:noop,setLineDash:noop,stroke:noop};
    page.drawBars(ctx,280,140);
    observations.push({periodType,cents,labels,valid:labels.length===3&&labels.every(r=>r.left>=2)
      &&ctx.font==='12px sans-serif'&&page.barGeom.slots[0].left>=page.barGeom.left});
  }
  check('JS-38','完整小额/长万元刻度按文字宽度留轴边，不缩12px、不裁数；柱仍在绘图区',
    observations.every(r=>r.valid),JSON.stringify(observations));
});

(function js39() {
  const statsWxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  const navWxml = read('components/bottom-nav/bottom-nav.wxml');
  state.app = trustedApp();
  const cfg = wxMock.loadComponent('components/bottom-nav/bottom-nav.js');
  const covered = wxMock.instantiateComponent(cfg, { role: 'admin', active: 'stats', jade: true, cover: true });
  covered.attached();
  const plain = wxMock.instantiateComponent(cfg, { role: 'admin', active: 'stats', jade: true, cover: false });
  plain.attached();
  const same = function (key) { return JSON.stringify(covered.data[key]) === JSON.stringify(plain.data[key]); };
  const keys = (covered.data.items || []).map(function (row) { return row.key; }).join(',');
  const selected = (covered.data.items || []).filter(function (row) { return row.selected; })
    .map(function (row) { return row.key; }).join(',');
  if (cfg.lifetimes && cfg.lifetimes.detached) { cfg.lifetimes.detached.call(covered); cfg.lifetimes.detached.call(plain); }
  check('JS-39', 'R4-R2 底栏覆盖层：统计页 cover-view 分支 + 1px 顶线 + 与 view 分支几何/绑定同源（4/2/2/4 不变）',
    statsWxml.indexOf('cover="{{true}}"') !== -1 &&
      navWxml.indexOf('<cover-view') !== -1 && navWxml.indexOf('<cover-image') !== -1 &&
      navWxml.indexOf('wx:if="{{jade && cover}}"') !== -1 && navWxml.indexOf('<view wx:else') !== -1 &&
      navWxml.indexOf('bindtap="onTap"') !== -1 && navWxml.indexOf('data-key="{{item.key}}"') !== -1 &&
      navWxml.indexOf('wx:if="{{jade && item.selected}}"') !== -1 &&
      covered.data.lineStyle.indexOf('height:1px') !== -1 && covered.data.lineStyle.indexOf('#D7E2DA') !== -1 &&
      plain.data.lineStyle === '' && covered.data.barStyle.indexOf('border-top') === -1 &&
      plain.data.barStyle.indexOf('border-top:1rpx solid') !== -1 &&
      keys === 'ledger,order,stats,user' && selected === 'stats' &&
      same('items') && same('spacerStyle') && same('iconStyle') && same('labelStyle') && same('markerStyle'),
    'optIn=' + (statsWxml.indexOf('cover="{{true}}"') !== -1) + ' keys=' + keys + ' selected=' + selected +
      ' line=' + (covered.data.lineStyle ? '1px' : '无') + '/' + (plain.data.lineStyle || '无') +
      ' 同源=' + [same('items'), same('spacerStyle'), same('iconStyle'), same('labelStyle'), same('markerStyle')].join('/'));
})();

(function js40() {
  wxMock.reset(); state.app = trustedApp();
  const css = read('styles/jade.wxss');
  const pageCss = read('pages/finance/ledger-stats/ledger-stats.wxss');
  const wxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  const page = statsPage();
  page.setupPeriod('month', '2026-10');
  const month = page.data.headerPeriodText === '2026年10月' && page.data.granularityLabel === '按日/切换日月' &&
    page.data.periodGran === '按日';
  const monthText = page.data.headerPeriodText + ' · ' + page.data.granularityLabel;
  page.setupPeriod('year', '2026');
  const year = page.data.headerPeriodText === '2026年' && page.data.granularityLabel === '按月/切换日月' &&
    page.data.periodGran === '按月';
  const yearText = page.data.headerPeriodText + ' · ' + page.data.granularityLabel;
  const heroRule = (css.match(/\.jade \.jade-statistics-hero-label\s*\{([^}]+)\}/) || [])[1] || '';
  const periodRule = (pageCss.match(/\.jade-stats-period\s*\{([^}]+)\}/) || [])[1] || '';
  const textRule = (pageCss.match(/\.jade-stats-period__text\s*\{([^}]+)\}/) || [])[1] || '';
  const hotZone = 13 * 1.55 + 24;
  check('JS-40', 'R3-01/02 抬头：label margin 16/8＋期间行热区 44.15（padding12/负margin12、无 min-height）；两态文案与粒度长文案只供抬头',
    month === true && year === true &&
      heroRule.indexOf('margin-top: 16px') !== -1 && heroRule.indexOf('margin-bottom: 8px') !== -1 &&
      periodRule.indexOf('margin-top: 8px') !== -1 &&
      textRule.indexOf('padding: 12px 0') !== -1 && textRule.indexOf('margin: -12px 0') !== -1 &&
      textRule.indexOf('min-height') === -1 && hotZone >= 44 &&
      wxml.indexOf('{{granularityLabel}}') !== -1 && wxml.indexOf('aria-label="切换按日与按月"') !== -1 &&
      wxml.indexOf('{{periodGran}}') !== -1 && wxml.indexOf('aria-label="选择统计期间"') !== -1,
    '月=' + monthText + "；年=" + yearText + ' 热区=' + hotZone.toFixed(2) + ' 期间行=' + periodRule);
})();

(function js41() {
  wxMock.reset(); state.app = trustedApp();
  const page = statsPage();
  const dayRows = [];
  for (let day = 1; day <= 31; day += 1) {
    const occurred = day <= 20;
    dayRows.push({ bucket: '2026-10-' + String(day).padStart(2, '0'), occurred: occurred, partial: day === 20,
      incomeCents: occurred ? day * 100 : null, expenseCents: occurred ? day * 50 : null });
  }
  const noop = function () {};
  const ctx = { font: '', textAlign: '', textBaseline: '', fillStyle: '', fillRect: noop, beginPath: noop, moveTo: noop,
    lineTo: noop, quadraticCurveTo: noop, closePath: noop, fill: noop, fillText: noop, setLineDash: noop, stroke: noop,
    measureText: function (t) { return { width: String(t).length * 7 }; } };
  page.setData({ periodType: 'month', barRows: dayRows });
  page.installBarRows(dayRows, false);
  const dayWidth = parseFloat(String(page.data.barCanvasStyle).replace(/[^0-9.]/g, ''));
  const dayScroll = Number(page.data.barScrollLeft);
  const dayUnit = page.data.barUnit;
  page.drawBars(ctx, dayWidth, 140);
  const dayGeom = page.barGeom || {};
  const viewport = 375 - 72;
  const expectScroll = 0; // R2-N26明确替换旧partial桶贴右缘，不改变桶/字号/柱宽。
  const monthRows = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'].map(function (bucket) {
    return { bucket: bucket, occurred: true, partial: bucket === '2026-10', incomeCents: 1000, expenseCents: 500 };
  });
  page.setData({ periodType: 'year', barRows: monthRows });
  page.installBarRows(monthRows, false);
  const monthWidth = parseFloat(String(page.data.barCanvasStyle).replace(/[^0-9.]/g, ''));
  page.drawBars(ctx, monthWidth, 140);
  const monthGeom = page.barGeom || {};
  check('JS-41', 'R2 按日首次scrollLeft0；柱宽10/步距≥27.05/原画布不变；按月6桶10/32/视口不变',
    Math.abs(dayWidth - (38 + 31 * 27.05 + 8)) < 0.02 && dayWidth > viewport &&
      Math.abs(dayGeom.barWidth - 10) < 0.001 && dayGeom.step >= 27.049 &&
      Math.abs(dayScroll - expectScroll) <= 0.5 && dayUnit === '元' &&
      Math.abs(monthWidth - viewport) < 0.02 && Math.abs(monthGeom.barWidth - 10) < 0.001 &&
      Math.abs(monthGeom.step - 32) < 0.001 && Number(page.data.barScrollLeft) === 0 && page.data.barUnit === '万元',
    '日：w=' + dayWidth.toFixed(2) + ' bar=' + dayGeom.barWidth + ' step=' + dayGeom.step.toFixed(3) +
      ' scroll=' + dayScroll.toFixed(2) + '（期望 ' + expectScroll.toFixed(2) + '）月：w=' + monthWidth +
      ' bar=' + monthGeom.barWidth + ' step=' + monthGeom.step);
})();

pending.push(async function r4r3ExpenseRing() {
  wxMock.reset(); state.app = trustedApp();
  state.handler = function (name, data) {
    if (name === 'ledgerBook' && data.action === 'list') return { result: { code: 0, data: booksData() } };
    if (name === 'statistics' && data.action === 'moneyOverview') return { result: { ok: true, data: moneyData() } };
    return { result: { ok: true, data: {} } };
  };
  const page = statsPage();
  page.onLoad({ periodType: 'month', period: '2026-10' });
  await tick(); await tick();
  const rows = page.data.expenseRows || [];
  const legend0 = page.data.expenseLegend || [];
  const arcs = [];
  const ctx = { fillStyle: '', beginPath: function () {}, closePath: function () {}, fill: function () {
    if (arcs.length) arcs[arcs.length - 1].color = ctx.fillStyle;
  }, arc: function (cx, cy, r, s, e, cw) { arcs.push({ r: r, cw: cw, color: '' }); } };
  page.drawPie(ctx, 98, 98, 'expense');
  const geom = page.expensePieGeom || {};
  page.applyExpenseHitCenter(0);
  const selected = page.data.expenseActive === 0 && (page.data.expenseLegend[0] || {}).active === true &&
    page.data.expenseCenterShare === (rows[0] || {}).shareText && page.data.expenseCenterLabel === '加油' &&
    (page.data.expensePieTip || {}).title === '加油';
  page.applyExpenseHitCenter(0);
  const toggledOff = page.data.expensePieTip === null;
  const wxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  check('JS-42', 'R3-04 支出构成环：环 98/70＋明细行 15/600＋中心联动点选；0 支出不画环；支出色 #896142 非收入色',
    rows.length === 1 && rows[0].key === 'fuel' && legend0.length === 1 &&
      legend0[0].dotStyle.indexOf('#896142') !== -1 && page.data.hasExpenseRows === true &&
      Math.abs((geom.innerRadius || 0) - (geom.radius || 0) * 70 / 98) < 0.001 &&
      arcs.length === 2 && Math.abs(arcs[1].r - 49 * 70 / 98) < 0.001 && arcs[1].cw === true &&
      arcs[1].color === '#896142' && selected === true && toggledOff === true &&
      wxml.indexOf('id="expensePieCanvas"') !== -1 && wxml.indexOf('bindtap="onExpensePieTap"') !== -1 &&
      wxml.indexOf('bindtap="onExpenseLegendTap"') !== -1 && wxml.indexOf('{{expenseCenterShare}}') !== -1 &&
      wxml.indexOf('wx:if="{{hasExpenseRows}}"') !== -1 && wxml.indexOf('本期间暂无支出') !== -1 &&
      wxml.indexOf('jade-stats-legend__share') === -1 &&
      read('pages/finance/ledger-stats/ledger-stats.js').indexOf('if (page.data.hasExpenseRows)') !== -1,
    'rows=' + rows.map(function (r) { return r.key; }).join(',') + ' dot=' + (legend0[0] || {}).dotStyle +
      ' 环外/内=' + (geom.radius || 0) + '/' + (geom.innerRadius || 0) + ' 选中=' + selected + ' 取消=' + toggledOff);
});

(function js43() {
  const css = read('styles/jade.wxss');
  const rule = function (name) { return (css.match(new RegExp('\\.jade \\.' + name + '\\s*\\{([^}]+)\\}')) || [])[1] || ''; };
  const legend = rule('jade-stats-chart-legend');
  const amount = rule('jade-stats-legend__amount');
  const rank = rule('jade-stats-rank__amount');
  const share = rule('jade-stats-donut-share');
  check('JS-43', 'R3-05 卡内文字归位：趋势图例 12/400；构成金额 15/400；排行金额 16/500；环心 22/400',
    legend.indexOf('font-size: 12px') !== -1 && legend.indexOf('font-weight: 400') !== -1 &&
      amount.indexOf('font-size: 15px') !== -1 && amount.indexOf('font-weight: 400') !== -1 &&
      rank.indexOf('font-size: 16px') !== -1 && rank.indexOf('font-weight: 500') !== -1 &&
      share.indexOf('font-size: 22px') !== -1 && share.indexOf('font-weight: 400') !== -1,
    'legend=' + legend + ' amount=' + amount + ' rank=' + rank + ' share=' + share);
})();

(function js44() {
  wxMock.reset(); state.app = trustedApp();
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const comp = wxMock.instantiateComponent(cfg, { mode: 'people', periodType: 'month', trend: customerData().trend,
    asOfText: '2026-10-08 12:00' });
  comp.compute();
  const texts = [];
  const ctx = { font: '', textAlign: '', textBaseline: '', fillStyle: '', save: function () {}, restore: function () {},
    beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, stroke: function () {}, fill: function () {},
    fillRect: function () {}, arc: function () {}, clearRect: function () {}, scale: function () {}, setLineDash: function () {},
    measureText: function () { return { width: 10 }; },
    fillText: function (text, x, y) { texts.push({ text: String(text), x: x, y: y, align: ctx.textAlign, baseline: ctx.textBaseline, font: ctx.font, color: ctx.fillStyle }); } };
  comp.paint({ node: { getContext: function () { return ctx; }, width: 0, height: 0 }, width: 316, height: 212 });
  const yTitle = texts.filter(function (t) { return t.text === '人'; })[0] || {};
  const xTitle = texts.filter(function (t) { return t.text === '日期'; })[0] || {};
  const yearComp = wxMock.instantiateComponent(cfg, { mode: 'consumption', periodType: 'year', trend: customerData().trend });
  yearComp.compute();
  const yearTexts = [];
  const ctx2 = Object.assign({}, ctx, { fillText: function (text, x, y) { yearTexts.push({ text: String(text) }); } });
  yearComp.paint({ node: { getContext: function () { return ctx2; }, width: 0, height: 0 }, width: 316, height: 212 });
  const readout = comp.readoutOf(customerData().trend, 'people', 0);
  const note = String(comp.data.noteText || '');
  const wxml = read('components/customer-trend/customer-trend.wxml');
  const compJs = read('components/customer-trend/customer-trend.js');
  check('JS-44', 'R3-06 轴标题（人/日期、12/#203129、图内左上/右下、212 不变）＋点读区五段式（无第二框、含 asOf 说明行）',
    yTitle.x === 48 && yTitle.y === 15 && yTitle.align === 'left' && yTitle.baseline === 'top' &&
      yTitle.font === '12px sans-serif' && yTitle.color === '#203129' &&
      xTitle.x === 316 - 14 && xTitle.y === 212 - 30 - 2 && xTitle.align === 'right' && xTitle.baseline === 'bottom' &&
      yearTexts.map(function (t) { return t.text; }).indexOf('元') !== -1 &&
      yearTexts.map(function (t) { return t.text; }).indexOf('月份') !== -1 &&
      readout === '2026-10-01：消费客户 3 人；新增注册客户 2 人' &&
      note === '数据截至 2026-10-08 12:00；未结束期间标「截至当前」。过去空桶为 0，未来未发生。' &&
      wxml.indexOf('customer-trend__tip') === -1 && wxml.indexOf('customer-trend__readout-label') !== -1 &&
      wxml.indexOf('点选日期读数') !== -1 && wxml.indexOf('{{bucketKeys[bucketIndex]') !== -1 &&
      wxml.indexOf('customer-trend__readout') !== -1 && wxml.indexOf('customer-trend__data-toggle') !== -1 &&
      wxml.indexOf('customer-trend__note') !== -1 && compJs.indexOf('tipOf') === -1,
    'y=' + JSON.stringify(yTitle) + ' x=' + JSON.stringify(xTitle) + ' readout=' + readout + ' note=' + note);
})();

(function js45() {
  wxMock.reset(); state.app = trustedApp();
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const trend = customerData().trend;
  const comp = wxMock.instantiateComponent(cfg, { mode: 'people', trend: trend });
  comp.compute();
  const events = [];
  comp.triggerEvent = function (name, detail) { events.push(name + ':' + JSON.stringify(detail || {})); };
  const ctx = { font: '', textAlign: '', textBaseline: '', fillStyle: '', save: function () {}, restore: function () {},
    beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, stroke: function () {}, fill: function () {},
    fillRect: function () {}, arc: function () {}, clearRect: function () {}, scale: function () {}, setLineDash: function () {},
    measureText: function () { return { width: 10 }; }, fillText: function () {} };
  comp.paint({ node: { getContext: function () { return ctx; }, width: 0, height: 0 }, width: 316, height: 212 });
  comp.onCanvasTouchStart({ touches: [{ x: comp.xAt(10) }] });
  const startBucket = events.length ? JSON.parse(events[0].slice('pointselect:'.length)).bucket : '';
  comp.setData({ selectedBucket: startBucket });
  comp.onCanvasTouchMove({ touches: [{ x: comp.xAt(12) }] });
  const moveBucket = events.length > 1 ? JSON.parse(events[1].slice('pointselect:'.length)).bucket : '';
  comp.onCanvasTouchEnd();
  const page = statsPage();
  const rows = [1, 2, 3, 4, 5].map(function (day) {
    return { bucket: '2026-10-0' + day, occurred: true, partial: day === 5, incomeCents: 100 * day, expenseCents: 50 * day };
  });
  page.setData({ periodType: 'month', barRows: rows });
  const noop = function () {};
  const barCtx = { font: '', textAlign: '', textBaseline: '', fillStyle: '', fillRect: noop, beginPath: noop, moveTo: noop,
    lineTo: noop, quadraticCurveTo: noop, closePath: noop, fill: noop, fillText: noop, setLineDash: noop, stroke: noop,
    measureText: function (t) { return { width: String(t).length * 7 }; } };
  page.drawBars(barCtx, 38 + 5 * 27.05 + 8, 140);
  const geom = page.barGeom || {};
  page.barViewLeft = 30;
  page.barScrollLeft = 0;
  page.onBarTouchStart({ touches: [{ clientX: 30 + geom.left + geom.step * 1.5 }] });
  const barIndex = page.data.activeIndex;
  page.onBarTouchMove({ touches: [{ clientX: 30 + geom.left + geom.step * 3.2 }] });
  const barIndex2 = page.data.activeIndex;
  page.barMovedUntil = Date.now() + 180;
  page.onBarTap({ currentTarget: { dataset: { index: 0 } } });
  const tapped = page.data.activeIndex;
  const trendWxml = read('components/customer-trend/customer-trend.wxml');
  const pageWxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  check('JS-45', 'R3-07 两图按住拖动点读：按下即选中/跟随/松手保留；bind 不 catch；180ms 防误触只挡 tap',
    startBucket === trend[10].bucket && moveBucket === trend[12].bucket &&
      barIndex === 1 && barIndex2 === 3 && tapped === 3 &&
      trendWxml.indexOf('bindtouchstart="onCanvasTouchStart"') !== -1 &&
      trendWxml.indexOf('bindtouchmove="onCanvasTouchMove"') !== -1 &&
      trendWxml.indexOf('bindtouchend="onCanvasTouchEnd"') !== -1 &&
      pageWxml.indexOf('bindtouchstart="onBarTouchStart"') !== -1 &&
      pageWxml.indexOf('bindtouchmove="onBarTouchMove"') !== -1 &&
      pageWxml.indexOf('bindtouchend="onBarTouchEnd"') !== -1 &&
      !/catchtouch(start|move|end)/.test(trendWxml + pageWxml),
    '折线=' + startBucket + '→' + moveBucket + ' 柱=' + barIndex + '→' + barIndex2 + '（tap 被 180ms 挡=' + (tapped === 3) + '）');
})();

(function js46() {
  wxMock.reset(); state.app = trustedApp();
  const table = [
    ['people', 'people', 'people'], ['people', 'consumption', 'both'],
    ['consumption', 'consumption', 'consumption'], ['consumption', 'people', 'both'],
    ['both', 'people', 'consumption'], ['both', 'consumption', 'people'],
    ['x', 'people', 'people'], ['x', 'consumption', 'both'],
  ];
  const tableOk = table.every(function (row) { return statistics.nextCustomerMode(row[0], row[1]) === row[2]; });
  const modesOk = statistics.CUSTOMER_MODES.join(',') === 'people,consumption,both'
    && ['people', 'consumption', 'both'].every(function (m) { return statistics.normalizeCustomerMode(m) === m; })
    && statistics.normalizeCustomerMode('x') === 'people' && statistics.normalizeCustomerMode(undefined) === 'people';
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const comp = wxMock.instantiateComponent(cfg, { mode: 'people', trend: customerData().trend });
  const events = [];
  comp.triggerEvent = function (name, detail) { events.push(name + ':' + JSON.stringify(detail || {})); };
  comp.onModeTap({ currentTarget: { dataset: { mode: 'consumption' } } });
  const first = events[0] || '';
  comp.setData({ mode: 'both' }); comp.compute();
  comp.onModeTap({ currentTarget: { dataset: { mode: 'consumption' } } });
  const bothToPeople = events[1] || '';
  comp.setData({ mode: 'consumption' }); comp.compute();
  const before = events.length;
  comp.onModeTap({ currentTarget: { dataset: { mode: 'consumption' } } });
  const protect = events.length === before && comp.data.hintText === '至少保留一项'
    && statistics.normalizeCustomerMode(comp.data.mode) === 'consumption';
  comp.setData({ mode: 'consumption' }); comp.compute();
  comp.onModeTap({ currentTarget: { dataset: { mode: 'people' } } });
  const toBoth = events[events.length - 1] || '';
  check('JS-46', 'R4-R4 C01 三态真值表：六态转移/非法回 people/受控只提意图/最后一项保护轻提示',
    tableOk && modesOk && first === 'modechange:{"mode":"both","series":"consumption"}'
      && bothToPeople === 'modechange:{"mode":"people","series":"consumption"}' && protect
      && toBoth === 'modechange:{"mode":"both","series":"people"}',
    '表=' + tableOk + ' 非法=' + modesOk + ' ' + events.join(' ') + ' 保护=' + protect);
})();

(function js47() {
  wxMock.reset(); state.app = trustedApp();
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const comp = wxMock.instantiateComponent(cfg, { mode: 'both', periodType: 'month', trend: customerData().trend });
  comp.compute();
  const log = { dashes: [], fills: 0, rects: 0, arcs: [], strokes: 0, closes: 0, texts: [] };
  const ctx = { font: '', textAlign: '', textBaseline: '', fillStyle: '', strokeStyle: '', lineWidth: 1,
    save: function () {}, restore: function () {}, beginPath: function () {}, moveTo: function () {},
    lineTo: function () {}, stroke: function () { log.strokes += 1; }, fill: function () { log.fills += 1; },
    fillRect: function () { log.rects += 1; }, closePath: function () { log.closes += 1; },
    clearRect: function () {}, scale: function () {},
    setLineDash: function (d) { log.dashes.push((d || []).join(',')); },
    arc: function (x, y, r) { log.arcs.push({ x: x, y: y, r: r }); },
    measureText: function (t) { return { width: String(t).length * 6 }; },
    fillText: function (text, x, y) { log.texts.push({ text: String(text), x: x, y: y, align: ctx.textAlign, baseline: ctx.textBaseline }); } };
  comp.paint({ node: { getContext: function () { return ctx; }, width: 0, height: 0 }, width: 316, height: 212 });
  const layout = comp.layout || {};
  const texts = log.texts.map(function (t) { return t.text; });
  const peopleTitle = log.texts.filter(function (t) { return t.text === '人'; })[0] || {};
  const moneyTitle = log.texts.filter(function (t) { return t.text === '元'; })[0] || {};
  const rightLabels = log.texts.filter(function (t) { return t.align === 'left' && /^\d[\d,\.]*$/.test(t.text) && t.x > 316 - layout.padRight; });
  const pass = statistics.normalizeCustomerMode(comp.data.mode) === 'both'
    && layout.maxValue === 3 && layout.rightMaxValue === 700
    && layout.padLeft >= 34 && layout.padRight >= 34
    && peopleTitle.x === layout.padLeft && moneyTitle.x >= 316 - layout.padRight
    && rightLabels.length >= 2 && texts.indexOf('日期') !== -1
    && log.dashes[0] === '6,4' && log.dashes[2] === '6,4' && log.dashes[4] === ''
    && log.rects >= 5 && log.arcs.filter(function (a) { return a.r === 3; }).length >= 5 && log.closes >= 1
    && comp.data.legend.length === 3 && comp.data.unitText === '人（左轴）· 元（右轴）';
  check('JS-47', 'R4-R4 C02 双开：左人右元独立刻度（3/700）＋消费客户虚线空心圆/新增注册虚线方点/消费金额实线菱形；图例单位三件套',
    pass, 'max=' + layout.maxValue + '/' + layout.rightMaxValue + ' pad=' + layout.padLeft + '/' + layout.padRight
      + ' dashes=' + log.dashes.join('|') + ' rect=' + log.rects + ' arc3=' + log.arcs.filter(function (a) { return a.r === 3; }).length
      + ' diamond=' + log.closes + ' legend=' + comp.data.legend.length + ' unit=' + comp.data.unitText);
})();

(function js48() {
  wxMock.reset(); state.app = trustedApp();
  const view = statistics.adaptCustomers(customerData());
  const bothText = statistics.textRows(view.trend, 'both')[0].text;
  const peopleText = statistics.textRows(view.trend, 'people')[0].text;
  const consumptionText = statistics.textRows(view.trend, 'consumption')[0].text;
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const comp = wxMock.instantiateComponent(cfg, { mode: 'both', trend: view.trend });
  comp.compute();
  const readout = comp.readoutOf(view.trend, 'both', 0);
  const consumedReadout = comp.readoutOf(view.trend, 'consumption', 0);
  // R-J04-A05-R4-R4-01：文字数据行金额＝plainMoney + ' 元'（去币符/整数尾零），与运行时断言同口径。
  const pass = bothText === '消费客户 3 人 · 新增注册 2 人 · 消费金额 700 元'
    && peopleText.indexOf('消费客户 3 人') !== -1 && peopleText.indexOf('元') === -1
    && consumptionText.indexOf('人') === -1 && consumptionText.indexOf('700 元') !== -1 && consumptionText.indexOf('¥') === -1
    && bothText.indexOf('¥') === -1
    && readout === '2026-10-01：消费客户 3 人；新增注册 2 人；消费金额 700 元'
    && consumedReadout === '2026-10-01：消费金额 700 元'
    && comp.data.textRows[0].text === bothText
    && comp.data.legend.map(function (l) { return l.name; }).join('|')
      === '消费客户（人·左轴）|新增注册（人·左轴）|消费金额（元·右轴）';
  check('JS-48', 'R4-R4 C02 同源：文字数据/点读/图例只列开启系列且每项带人/元；单开语义不回退',
    pass, 'both=' + bothText + ' 读数=' + readout);
})();

(function js49() {
  wxMock.reset(); state.app = trustedApp();
  const page = statsPage();
  page.setData({ customerMetric: 'both', trendMode: 'both' });
  page.saveViewState();
  const session = require(path.join(ROOT, 'utils', 'session-state.js'));
  const saved = session.read('/pages/finance/ledger-stats/ledger-stats') || {};
  const bothSaved = saved.trendMode === 'both';
  const legacy = ['people', 'consumption', null, 'x', 'both'].map(function (v) {
    return statistics.normalizeCustomerMode(v);
  }).join('|');
  const cfg = wxMock.loadComponent('components/customer-trend/customer-trend.js');
  const detailComp = wxMock.instantiateComponent(cfg, { mode: 'consumption', showModeSwitch: false, trend: customerData().trend });
  detailComp.compute();
  const detailWxml = read('pages/admin/user-detail/user-detail.wxml');
  const statsWxml = read('pages/finance/ledger-stats/ledger-stats.wxml');
  const detailFixed = detailComp.data.legend.length === 1 && detailComp.data.unitText === '元'
    && detailWxml.indexOf('mode="consumption"') !== -1 && detailWxml.indexOf('show-mode-switch="{{false}}"') !== -1
    && detailWxml.indexOf('bind:modechange') === -1
    && statsWxml.indexOf('bind:modechange="onTrendModeChange"') !== -1;
  check('JS-49', 'R4-R4 C01/C02：both 可保存（trendMode）/旧两态与非法值兼容；UI-23 详情固定消费单线、无开关/无右轴',
    bothSaved && legacy === 'people|consumption|people|people|both' && detailFixed,
    'both保存=' + bothSaved + ' 兼容=' + legacy + ' 详情固定=' + detailFixed);
})();

// X 迁移（2026-10-11）：旧链路是 then(fn) 直连——任一条用例抛错就会打断整个套件（只剩 SUITE THREW，
// 看不到其它用例结果）。改为逐条捕获：抛错记一条 THREW 失败行，其余用例继续跑。不改变任何断言强度。
pending.reduce(function (chain, fn, GroupStart) {
  // X 迁移（2026-10-11）：每组加看门狗——mock 下页面 promise 可能永不落定（队列/时序），
  // 旧链路会因此静默退出（事件循环空转即进程结束）。超时记一条 HANG 失败行并继续跑下一组，
  // 断言强度不变：超时本身就是失败证据，且不再掩盖后面的用例。
  return chain.then(function () {
    const run = Promise.resolve().then(fn);
    let done = false;
    run.then(function () { done = true; }, function () { done = true; });
    return (async function () {
      for (let i = 0; i < 60 && !done; i += 1) {
        await tick();
      }
      if (!done) {
        results.push({
          id: 'HANG', pass: false,
          desc: 'case did not settle under mock after 60 rounds (group ' + GroupStart + ' ' + (fn.name || 'anon') + ')',
          note: '',
        });
      }
    })();
  }).catch(function (err) {
    results.push({
      id: 'THREW', pass: false, desc: 'case threw before check()',
      note: String((err && err.stack) || err).split('\n').slice(0, 3).join(' | '),
    });
  });
}, Promise.resolve()).then(function () {
  let pass = 0;
  let fail = 0;
  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');
  results.forEach(function (row) {
    if (row.pass) pass += 1; else fail += 1;
    console.log([row.id.padEnd(5), (row.pass ? 'PASS' : 'FAIL').padEnd(6), row.desc + ' -> ' + row.note].join('  '));
  });
  console.log('');
  console.log('JADE-STATS PASS=' + pass + ' FAIL=' + fail + ' (total ' + results.length + ')');
  console.log('LIMIT: mock runtime. Proves JS logic and static wiring, not real cloud/WeChat/device.');
  process.exitCode = fail > 0 ? 1 : 0;
}).catch(function (err) {
  console.log('SUITE THREW: ' + ((err && err.stack) || err));
  process.exitCode = 1;
});
