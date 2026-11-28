/** JADE-03-A05-R4：同源统计，父控指标，原生二维画布，页面级刷新。 */
'use strict';

const { call } = require('../../../utils/cloud');
const { roleOf, landingUrl } = require('../../../utils/nav');
const CONFIG = require('../../../utils/config');
// ART-02 令牌（D3）：图表颜色只从这里取，不回退 CONFIG.ledger 旧盘。
const JADE = CONFIG.THEME.jade;
const session = require('../../../utils/session-state');
const cache = require('../../../utils/cache');
const statistics = require('../../../utils/statistics');
const { formatDateTime } = require('../../../utils/format');
const ledger = require('../../../utils/ledger');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const VIEW_ROUTE = '/pages/finance/ledger-stats/ledger-stats';
// 会话视图状态：期间按 year + month 两段保存（月模式 month=MM，年模式 month=''），
// 并保存滚动位置；不保存 loading/error/canvas 等运行期对象（run-session S-12 的静态契约）。
const VIEW_FIELDS = ['periodType', 'year', 'month', 'mode', 'trendMode', 'scrollTop', 'lastMonths'];
const RANK_PAGE_SIZE = 20;
const RANK_FOLD = 5;
const MODE_MONEY = 'money';
const MODE_CUSTOMER = 'customer';
const AXIS_GAP_PX = 6;
// R3-03：按日柱宽 10、柱占步距 37%（PDF S11-N041..N068 的 10/38.83 档）；步距下限＝10/0.37。
// 按日画布宽＝轴左 38＋n×步距＋右留 8（31 天 ≈ 884.6 > 视口 ≈318 → 图内横滑）。
const MIN_DAY_STEP = 27.05;

const EMPTY_MONEY = { loading: false, failed: false, unready: false, errorText: '', data: null };
const EMPTY_CUSTOMERS = { loading: false, failed: false, unready: false, errorText: '', data: null };

function emptyRanking() {
  return {
    loading: false, failed: false, unready: false, errorText: '', items: [], hasMore: false,
    nextCursor: null, totalText: '0', expanded: false, loadingMore: false,
  };
}

function agentNameOf() {
  const fromSession = session.agentName();
  if (fromSession) return fromSession;
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const attr = app && app.globalData && app.globalData.attribution;
    return session.usableAgentName(attr && attr.tenantName, attr && attr.publicAgentCode);
  } catch (err) {
    return '';
  }
}

function rankVisibleOf(ranking) {
  const items = (ranking && ranking.items) || [];
  return ranking && ranking.expanded ? items : items.slice(0, RANK_FOLD);
}

// A06：V2 composition 为支出组成（coupon＋类目）；金额仅接 statistics 的整数分，未来桶不参与比例尺。
// R3-04：支出按 ART 令牌稳定 key→色（后端 key＝coupon/fuel/stove/reimbursement/other），不画成收入色。
const EXPENSE_COLORS = {
  coupon: JADE.pending,
  transport: JADE.info,
  purchase: JADE.action,
  fuel: JADE.expense,
  loss: JADE.pending,
  reimbursement: JADE.gold,
  travel: JADE.info,
  stove: JADE.gold,
  deposit: JADE.expense,
  oil_barrel: JADE.closed,
  other: JADE.closed,
};
// A06-X②：收入环三项＝实收／券入账／回款与其它（同一响应分项，合计恒等 incomeCents）。
const INCOME_COLORS = { actualReceipts: JADE.action, couponIncome: JADE.gold, otherIncome: JADE.info };
function legendOf(rows, active, colors) {
  const palette = colors || EXPENSE_COLORS;
  return (rows || []).map(function (item, index) {
    return Object.assign({}, item, { index: index, percentText: item.shareText,
      dotStyle: 'background:' + a04Theme.cssColor(palette[item.key] || JADE.closed) + ';', active: index === active });
  });
}
function visibleShareRows(rows) {
  return (rows || []).filter(function (item) { return item.amountCents > 0; });
}
function layoutBars(rows, width, height, monthly, axisLeft) {
  const left = Math.max(38, Number(axisLeft) || 38), bottom = height - 24, top = 8;
  const plot = Math.max(1, width - left);
  const max = Math.ceil(Math.max.apply(null, [1].concat((rows || []).map(function (row) {
    return row.occurred === false ? 0 : Math.max(Number(row.incomeCents) || 0, Number(row.expenseCents) || 0) / 100;
  }))));
  const step = monthly
    ? Math.min(32, plot / Math.max(6, rows.length))
    : Math.max(plot / Math.max(1, rows.length), MIN_DAY_STEP);
  const inset = Math.max(0, (plot - rows.length * step) / 2);
  const bar = Math.min(10, step * 0.37);
  const gap = Math.min(3, Math.max(0, step - 2 * bar));
  const slots = rows.map(function (row, index) {
    const center = left + inset + step * (index + 0.5);
    return { center: center, left: center - bar - gap / 2,
      expenseLeft: center + gap / 2, incomeHeight: row.occurred === false ? 0 : Math.max(0, Number(row.incomeCents) || 0) / 100 / max * (bottom - top),
      expenseHeight: row.occurred === false ? 0 : Math.max(0, Number(row.expenseCents) || 0) / 100 / max * (bottom - top) };
  });
  return { max: max, left: left, top: top, bottom: bottom, barWidth: bar, step: step, inset: inset, slots: slots };
}

function dayOf(bucket) {
  const match = /^\d{4}-\d{2}-(\d{2})$/.exec(String(bucket || ''));
  return match ? String(Number(match[1])) : '';
}

function pickPoint(e) {
  const detail = (e && e.detail) || {};
  const candidates = [
    { x: detail.x, y: detail.y },
    (e && e.touches && e.touches[0]) || {},
    (e && e.changedTouches && e.changedTouches[0]) || {},
  ];
  for (let index = 0; index < candidates.length; index += 1) {
    const x = Number(candidates[index].x);
    const y = Number(candidates[index].y);
    if (isFinite(x) && isFinite(y)) return { x: x, y: y };
  }
  return null;
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  data: {
    navRole: 'admin',
    navActive: 'stats',
    agentName: '',
    workAreaText: '老板工作区',
    identityReady: false,
    forbidden: false,

    periodType: 'month',
    period: '',
    periodText: '',
    periodGran: '按日',
    // R3-02：抬头粒度长文案（只供抬头；卡内说明仍用 periodGran 的「按日/按月」）
    granularityLabel: '按日/切换日月',
    pickerValue: '',
    periodTypes: [{ value: 'month', label: '月度' }, { value: 'year', label: '年度' }],
    modes: [{ value: MODE_MONEY, label: '金额统计' }, { value: MODE_CUSTOMER, label: '客户统计' }],
    mode: MODE_MONEY,
    modeMoney: MODE_MONEY,
    modeCustomer: MODE_CUSTOMER,
    trendMode: 'people',
    customerMetric: 'people',
    headerPeriodText: '', heroLabel: '已确认收支结余', heroValue: '—', heroUnit: '',
    kpis: [], kpiSingle: false, scopeOpen: false, trendDataOpen: false,
    hasRankVisible: false, bookName: '工作账本', bookManual: false,
    barRows: [], barScrollLeft: 0, barCanvasStyle: '', barRangeText: '', barUnit: '元',
    barEmpty: true, barLoadingMore: false, barMoreError: '',

    money: EMPTY_MONEY,
    customers: EMPTY_CUSTOMERS,
    ranking: emptyRanking(),
    rankVisible: [],
    asOfText: '',
    selectedBucket: '',

    // 金额图（柱 + 环）
    barSlots: [],
    activeIndex: -1,
    chartTip: null,
    chartTipStyle: '',
    pieRows: [],
    legend: [],
    hasPieRows: false,
    pieCenterShare: '',
    pieCenterLabel: '',
    pieTip: null,
    activeCategory: -1,
    incomeCaliberFallback: false,
    expenseRows: [],
    expenseLegend: [],
    hasExpenseRows: false,
    expenseActive: -1,
    expenseCenterShare: '',
    expenseCenterLabel: '',
    expensePieTip: null,
  },

  onLoad(options) {
    const restored = session.read(VIEW_ROUTE) || {};
    const periodType = restored.periodType === 'year' ? 'year' : 'month';
    const savedYear = /^\d{4}$/.test(String(restored.year || '')) ? String(restored.year) : '';
    const savedMonth = /^\d{2}$/.test(String(restored.month || '')) ? String(restored.month) : '';
    const restoredPeriod = periodType === 'year'
      ? savedYear
      : (savedYear && savedMonth ? savedYear + '-' + savedMonth : '');
    const period = statistics.normalizePeriod(periodType, restoredPeriod)
      || statistics.currentPeriod(periodType);
    const mode = restored.mode === MODE_CUSTOMER ? MODE_CUSTOMER : MODE_MONEY;
    // R4-R4 C01：旧两态缓存原样兼容；both 可保存/恢复；非法值回 people。
    const trendMode = statistics.normalizeCustomerMode(restored.trendMode);
    this.lastMonths = Object.assign({}, restored.lastMonths || {});
    this.seq = { money: 0, customers: 0, ranking: 0 };
    this.pageScrollTop = Math.max(0, Number(restored.scrollTop) || 0);
    this.setupPeriod(periodType, period);
    this.setData({
      mode: mode,
      trendMode: trendMode,
      customerMetric: trendMode,
      identityReady: true,
    });
    // A06：金额面按当前账本取数（work 由服务端默认；具体 bookId 开工时用 ledgerBook.list 解析）。
    this.bookId = '';
    this.bookName = '工作账本';
    this.bookReady = false;
    this.resolvedSig = '';
    // 深链带参时只覆盖期间展示参数（绝不读 client 传的角色/租户）
    const query = options || {};
    if (query.periodType === 'year' || query.periodType === 'month') {
      const queryPeriod = statistics.normalizePeriod(query.periodType, query.period);
      if (queryPeriod) this.setupPeriod(query.periodType, queryPeriod);
    }
    this.syncPresentation();
    this.identityTicket = session.capture();
    if (!this.guardManager()) return;
    this.loadAll();
  },

  onShow() { this._a04Hidden = false; this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); this.scheduleCharts();
    const role = roleOf('');
    this.setData({
      navRole: role,
      navActive: 'stats',
      agentName: agentNameOf(),
      workAreaText: role === CONFIG.ROLE.ADMIN ? '老板工作区' : '财务工作区',
    });
    if (!this.data.identityReady) return;
    if (this.identityTicket && !session.isCurrent(this.identityTicket)) this.clearSensitive();
    this.identityTicket = session.capture();
    if (!this.guardManager()) return;
    let app = null;
    try { app = getApp(); } catch (err) { app = null; }
    const statsDirty = (app && app.globalData && app.globalData.statsDirty) || cache.isDirty('stats');
    if (statsDirty) {
      if (app && app.globalData) app.globalData.statsDirty = false;
      cache.clearDirty('stats');
      this.leftOnce = false;
      this.loadAll();
      this.restoreScroll();
      return;
    }
    // A06：账本上下文（A05 books 切换）变化 → 金额面按新账本重载；其余模式照旧。
    if (this.data.mode === MODE_MONEY && this.bookReady && this.bookSig() !== this.resolvedSig) {
      this.bookReady = false;
      this.loadMoney();
      return;
    }
    const section = this.data.mode === MODE_CUSTOMER ? this.data.customers : this.data.money;
    if (!section.data && !section.loading && !section.failed) { this.loadAll(); return; }
    if (this.leftOnce) {
      // 从详情/排行返回：保留模式、期间与已取数据，只把滚动位置放回去
      this.leftOnce = false;
      this.restoreScroll();
      return;
    }
    this.restoreScroll();
  },

  onHide() { this._a04Hidden = true; clearTimeout(this._a04DrawTimer); this._a04DrawTimer = null; this.leftOnce = true; this.saveViewState(); },
  onUnload() { this._a04Hidden = true; clearTimeout(this._a04DrawTimer); this._a04DrawTimer = null; this._unloaded = true; this._barGesture = null; this.saveViewState(); this.invalidateRequests(); },

  onPageScroll(e) {
    this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0);
  },

  saveViewState() {
    const period = String(this.data.period || '');
    session.write(VIEW_ROUTE, {
      periodType: this.data.periodType,
      year: period.slice(0, 4),
      month: this.data.periodType === 'month' ? period.slice(5, 7) : '',
      mode: this.data.mode,
      trendMode: this.data.customerMetric,
      lastMonths: this.lastMonths || {},
      scrollTop: Math.max(0, Number(this.pageScrollTop) || 0),
    });
  },

  restoreScroll() {
    if (this.pageScrollTop > 0) session.restorePageScroll(this.pageScrollTop);
  },

  /** A06/API-06：finance 与 admin 都是 manager（服务端 V2 二次复核）；其余身份零请求进无权限态。 */
  guardManager() {
    const role = roleOf('');
    if (role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE) {
      if (this.data.forbidden) this.setData({ forbidden: false });
      return true;
    }
    this.clearSensitive();
    this.setData({ forbidden: true, identityReady: true });
    return false;
  },

  onStateAction() {
    const identity = session.currentIdentity();
    wx.redirectTo({ url: landingUrl(identity ? identity.role : '') });
  },

  setupPeriod(periodType, period) {
    this.lastMonths = this.lastMonths || {};
    if (periodType === 'month') this.lastMonths[period.slice(0, 4)] = period.slice(5, 7);
    this.setData({ periodType: periodType, period: period,
      periodText: statistics.periodText(periodType, period),
      // R3-02：年模式抬头写「2026年」（periodText），不再裸年份；粒度段带「/切换日月」提示。
      headerPeriodText: statistics.periodText(periodType, period),
      periodGran: statistics.granularityText(periodType),
      granularityLabel: periodType === 'year' ? '按月/切换日月' : '按日/切换日月',
      pickerValue: period });
  },

  invalidateRequests() {
    this.seq = this.seq || { money: 0, customers: 0, ranking: 0 };
    Object.keys(this.seq).forEach((key) => { this.seq[key] += 1; });
  },

  clearSensitive() {
    this.invalidateRequests();
    this.moneyYears = {};
    this.setData({ money: EMPTY_MONEY, customers: EMPTY_CUSTOMERS, ranking: emptyRanking(),
      rankVisible: [], hasRankVisible: false,
      pieRows: [], legend: [], hasPieRows: false, pieCenterShare: '', pieCenterLabel: '',
      pieTip: null, activeCategory: -1, incomeCaliberFallback: false,
      expenseRows: [], expenseLegend: [], hasExpenseRows: false, expenseActive: -1,
      expenseCenterShare: '', expenseCenterLabel: '', expensePieTip: null,
      barRows: [], barSlots: [], chartTip: null, selectedBucket: '', asOfText: '' });
    this.syncPresentation();
  },

  syncPresentation() {
    const isCustomer = this.data.mode === MODE_CUSTOMER;
    const view = isCustomer ? this.data.customers.data : this.data.money.data;
    const values = !view ? ['—', '—', '—'] : isCustomer
      ? [view.consumingText, view.newText, statistics.plainMoney(view.consumptionCents)]
      : [statistics.plainMoney(view.incomeCents), statistics.plainMoney(view.expenseCents),
        statistics.plainMoney(view.actualReceiptsCents)];
    const labels = isCustomer ? ['消费客户', '新增注册', '消费合计·元'] : ['入账', '支出', '实际收款'];
    const layout = statistics.kpiLayout(values);
    // A06-X①：hero 必须让「当前哪个账本」可见（金额面按会话当前账本）。
    this.setData({ heroLabel: isCustomer ? '当前在册客户' : ('已确认收支结余 · ' + (this.data.bookName || '工作账本')),
      heroValue: view ? (isCustomer ? view.registeredText : view.balanceText) : '—',
      heroUnit: isCustomer ? '人' : '', kpiSingle: layout.single,
      kpis: values.map(function (value, index) { return { key: labels[index], label: labels[index],
        value: value, minStyle: layout.styles[index] }; }) });
  },

  /** A06：账本签名（A05 books 选本后会话存储的 bookId/name）。 */
  bookSig() {
    const active = ledger.readActiveBook();
    return String(active.bookId || 'work') + '|' + String(active.name || '');
  },

  /**
   * A06-§5.1：moneyOverview 必须带具体 bookId（API-06 现物）——
   * 当前账本为空时用 ledgerBook.list 解析 work 行。清单失败必须保留服务端
   * 错误类型；上下文失效不能伪装成“账本未就绪”。
   */
  async resolveBook() {
    if (this.bookReady && this.bookId) return this.bookId;
    const active = ledger.readActiveBook();
    const token = (getApp().globalData.auth || {}).contextToken;
    const data = await call('ledgerBook', { action: 'list', schemaVersion: 2, contextToken: token });
    const items = (data && data.items) || [];
    let pick = null;
    if (items && items.length) {
      pick = items.filter(function (item) {
        return active.bookId ? String(item.bookId) === String(active.bookId) : item.type === 'work';
      })[0] || items.filter(function (item) { return item.type === 'work'; })[0] || null;
    }
    if (!pick && active.bookId) pick = { bookId: active.bookId, name: active.name, type: active.type };
    this.bookId = pick ? String(pick.bookId || '') : '';
    this.bookName = pick && pick.name ? String(pick.name) : (active.name || '工作账本');
    this.bookManual = !!(pick && pick.type === 'manual');
    this.bookReady = !!this.bookId;
    this.resolvedSig = this.bookSig();
    this.setData({ bookName: this.bookName, bookManual: this.bookManual });
    return this.bookId;
  },

  // 请求仍由页面发出；适配器不发请求。

  loadAll() {
    if (this.data.mode === MODE_CUSTOMER) {
      this.loadCustomers();
      this.loadRanking(true);
      return;
    }
    this.loadMoney();
  },

  async loadMoney() {
    const requestKey = this.data.periodType + '|' + this.data.period + '|' + this.bookSig();
    if (this._moneyLoad && this._moneyLoad.key === requestKey && this._moneyLoad.seq === this.seq.money) return;
    const ticket = session.capture();
    const periodType = this.data.periodType, period = this.data.period, seq = ++this.seq.money;
    this._moneyLoad = { key: requestKey, seq };
    const previous = this.data.money;
    const keep = previous.data && previous.data.periodType === periodType && previous.data.period === period && this.bookSig() === this.resolvedSig;
    const oldYears = this.moneyYears;
    this.moneyYears = {};
    if (keep) this.setData({ money: Object.assign({}, previous, { loading: true, failed: false, unready: false, errorText: '' }), barMoreError: '', barLoadingMore: false });
    else this.setData({ money: { loading: true, failed: false, unready: false, errorText: '', data: null },
      barRows: [], barSlots: [], chartTip: null, activeIndex: -1,
      pieRows: [], legend: [], hasPieRows: false, pieCenterShare: '', pieCenterLabel: '',
      pieTip: null, activeCategory: -1, incomeCaliberFallback: false,
      expenseRows: [], expenseLegend: [], hasExpenseRows: false,
      expenseActive: -1, expenseCenterShare: '', expenseCenterLabel: '', expensePieTip: null,
      barMoreError: '', barLoadingMore: false });
    this.syncPresentation();
    try {
      const bookId = await this.resolveBook();
      if (!this.acceptResponse(seq, 'money', ticket)) return;
      if (!bookId) throw { code: 'LEDGER_BOOK_UNREADY', message: '账本信息未就绪，请重试' };
      const raw = await call('statistics', {
        action: 'moneyOverview', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        periodType: periodType, period: period, bookId: bookId,
      });
      if (!this.acceptResponse(seq, 'money', ticket)) return;
      const view = statistics.adaptMoney(raw);
      if (view.periodType !== periodType || view.period !== period) throw { code: 'DATA_INCONSISTENT' };
      let rows = view.trend;
      if (periodType === 'year') {
        this.moneyYears[period] = view.trend;
        const current = statistics.currentPeriod('month');
        const end = period === current.slice(0, 4)
          ? Math.min(Number(this.lastMonths[period] || current.slice(5)), Number(current.slice(5)))
          : Number(this.lastMonths[period] || '12');
        const endBucket = period + '-' + String(end).padStart(2, '0');
        rows = await this.monthRows(endBucket, 6, seq);
        if (!this.acceptResponse(seq, 'money', ticket)) return;
      }
      // X 裁定②：收入环（实收/券入账/回款与其它）；三项负残差＝不自洽 → 降级「金额口径」块。
      const incomeRows = view.incomeSplitOk ? visibleShareRows(view.incomeSplitRows) : [];
      const expenseRows = view.expenseComposition.filter(function (row) { return row.amountCents > 0; });
      this.setData({ money: { loading: false, failed: false, unready: false, errorText: '', data: view },
        asOfText: formatDateTime(view.asOf),
        pieRows: incomeRows, hasPieRows: incomeRows.length > 0,
        activeCategory: incomeRows.length ? 0 : -1,
        legend: legendOf(incomeRows, incomeRows.length ? 0 : -1, INCOME_COLORS),
        pieCenterShare: incomeRows.length ? incomeRows[0].shareText : '',
        pieCenterLabel: incomeRows.length ? incomeRows[0].label : '',
        incomeCaliberFallback: !view.incomeSplitOk,
        expenseRows: expenseRows, hasExpenseRows: expenseRows.length > 0,
        expenseActive: expenseRows.length ? 0 : -1,
        expenseLegend: legendOf(expenseRows, expenseRows.length ? 0 : -1, EXPENSE_COLORS),
        expenseCenterShare: expenseRows.length ? expenseRows[0].shareText : '',
        expenseCenterLabel: expenseRows.length ? expenseRows[0].label : '' });
      this.syncPresentation();
      this.installBarRows(rows, false);
    } catch (err) {
      if (!this.acceptResponse(seq, 'money', ticket)) return;
      if (this.handleForbidden(err)) return;
      const unready = statistics.codeOf(err) === 'AGGREGATION_INCOMPLETE';
      if (keep) this.moneyYears = oldYears;
      this.setData({ money: { loading: false, failed: !unready, unready: unready,
        errorText: statistics.messageOf(err), data: keep ? previous.data : null } });
      this.syncPresentation();
    } finally {
      if (this._moneyLoad && this._moneyLoad.seq === seq) this._moneyLoad = null;
    }
  },

  async monthRows(endBucket, count, seq) {
    const buckets = Array.from({ length: count }, function (_, index) {
      return statistics.shiftPeriod('month', endBucket, index - count + 1);
    }).filter(bucket => Number(bucket.slice(0, 4)) >= 2000); // 沿statistics服务端YEAR_MIN，不造无限历史。
    const years = buckets.map(function (bucket) { return bucket.slice(0, 4); })
      .filter(function (year, index, all) { return all.indexOf(year) === index; });
    for (const year of years) {
      if (seq !== this.seq.money) return [];
      if (!this.moneyYears[year]) {
        if (!this.bookId) return [];
        const raw = await call('statistics', {
          action: 'moneyOverview', schemaVersion: 2,
          contextToken: (getApp().globalData.auth || {}).contextToken,
          periodType: 'year', period: year, bookId: this.bookId,
        });
        if (seq !== this.seq.money) return [];
        const view = statistics.adaptMoney(raw);
        if (view.periodType !== 'year' || view.period !== year) throw { code: 'DATA_INCONSISTENT' };
        this.moneyYears[year] = view.trend;
      }
    }
    return buckets.map((bucket) => {
      const row = (this.moneyYears[bucket.slice(0, 4)] || []).find(function (item) { return item.bucket === bucket; });
      if (!row) throw { code: 'DATA_INCONSISTENT' };
      return row;
    });
  },

  installBarRows(rows, appended) {
    let width = 375;
    try { width = wx.getSystemInfoSync().windowWidth || width; } catch (err) { /* 离线替身 */ }
    const viewport = Math.max(1, width - 72);
    const monthly = this.data.periodType === 'year';
    // R3-03：按日＝38＋n×27.05＋8（31 天 ≈884.6 > 视口 → 图内横滑）；按月保持视口＋超 6 桶 32/桶。
    const canvasWidth = monthly
      ? viewport + Math.max(0, rows.length - 6) * 32
      : Math.round((38 + rows.length * MIN_DAY_STEP + 8) * 100) / 100;
    const geom = layoutBars(rows, canvasWidth, 140, monthly);
    const key = this.data.periodType + '|' + this.data.period + '|' + this.bookId;
    const reset = key !== this._barPositionKey;
    let scrollLeft = reset ? 0 : Math.max(0, Number(this.barScrollLeft) || 0);
    if (appended && this._barAnchor) {
      const index = rows.findIndex(r => r.bucket === this._barAnchor.bucket);
      if (index >= 0) scrollLeft = geom.left + geom.inset + (index + 0.5) * geom.step - this._barAnchor.offset;
      this._pendingBarAnchor = this._barAnchor;
    }
    scrollLeft = Math.min(Math.max(0, scrollLeft), Math.max(0, canvasWidth - viewport));
    this._barPositionKey = key; this._barCanvasWidth = canvasWidth; this._barViewport = viewport;
    this._barGesture = null; this.barGeom = geom;
    this.barScrollLeft = scrollLeft;
    this.setData({ barRows: rows,
      barSlots: rows.map(function (row, index) { return { index: index, bucket: row.bucket,
        hitStyle: 'left:' + (38 + geom.inset + index * geom.step) + 'px;width:' + geom.step + 'px;' }; }),
      barCanvasStyle: 'width:' + canvasWidth + 'px;',
      barScrollLeft: scrollLeft,
      barRangeText: rows.length ? rows[0].bucket + '至' + rows[rows.length - 1].bucket : '',
      barUnit: monthly ? '万元' : '元',
      barEmpty: !rows.some(function (row) { return row.occurred !== false && (row.incomeCents > 0 || row.expenseCents > 0); }),
      barAtStart: rows.length > 0 && rows[0].bucket <= '2000-01',
      chartTip: null, activeIndex: -1 });
    this.scheduleCharts();
    this.measureBarView();
  },

  onMoneyScroll(e) {
    this.barMovedUntil = Date.now() + 180;
    const left = e && e.detail ? Number(e.detail.scrollLeft) : NaN;
    if (isFinite(left)) { this.barScrollLeft = Math.max(0, left); this.setData({ barScrollLeft: this.barScrollLeft }); }
  },
  onMoneyGestureStart(e) {
    const t = e && e.touches && e.touches[0];
    this._barGesture = t ? { x: t.clientX, y: t.clientY, moved: false, used: false } : null;
  },
  onMoneyGestureMove(e) {
    const g = this._barGesture, t = e && e.touches && e.touches[0];
    if (g && t && Math.abs(t.clientX - g.x) > 10 && Math.abs(t.clientX - g.x) > Math.abs(t.clientY - g.y)) g.moved = true;
  },
  onMoneyGestureEnd() { if (this.barScrollLeft <= 24) this.onMoneyUpper(); },
  onMoneyGestureCancel() { this._barGesture = null; },
  onMoneyUpper() {
    const g = this._barGesture;
    if (!g || !g.moved || g.used) return;
    g.used = true; return this.onMoneyEarlier(true);
  },
  onMoneyEarlierExplicit() { return this.onMoneyEarlier(true); },
  restoreBarAnchor(geom) {
    const anchor = this._pendingBarAnchor;
    if (!anchor) return;
    const i = this.data.barRows.findIndex(r => r.bucket === anchor.bucket);
    if (i >= 0) { this.barScrollLeft = Math.min(Math.max(0, geom.left + geom.inset + (i + 0.5) * geom.step - anchor.offset), Math.max(0, this._barCanvasWidth - this._barViewport));
      this.setData({ barScrollLeft: this.barScrollLeft }); }
    this._pendingBarAnchor = null;
  },

  async onMoneyEarlier(explicit) {
    const ticket = session.capture();
    if (this._unloaded || explicit !== true || this.data.periodType !== 'year' || this.data.barLoadingMore || !this.data.barRows.length || this.data.barAtStart) return;
    const seq = this.seq.money, end = statistics.shiftPeriod('month', this.data.barRows[0].bucket, -1);
    const geom = this.barGeom;
    if (geom) { const i = Math.min(this.data.barRows.length - 1, Math.max(0, Math.floor((this.barScrollLeft - geom.left - geom.inset) / geom.step)));
      this._barAnchor = { bucket: this.data.barRows[i].bucket, offset: geom.left + geom.inset + (i + 0.5) * geom.step - this.barScrollLeft }; }
    this.setData({ barLoadingMore: true, barMoreError: '' });
    try {
      const earlier = await this.monthRows(end, 6, seq);
      if (!this.acceptResponse(seq, 'money', ticket)) return;
      const combined = earlier.concat(this.data.barRows).filter(function (row, index, all) {
        return all.findIndex(function (other) { return other.bucket === row.bucket; }) === index;
      });
      this.installBarRows(combined, true);
      this.setData({ barLoadingMore: false });
    } catch (err) {
      if (!this.acceptResponse(seq, 'money', ticket)) return;
      if (this.handleForbidden(err)) return;
      this.setData({ barLoadingMore: false, barMoreError: statistics.messageOf(err) });
    }
  },

  async loadCustomers() {
    const requestKey = this.data.periodType + '|' + this.data.period;
    if (this._customerLoad && this._customerLoad.key === requestKey && this._customerLoad.seq === this.seq.customers) return;
    const ticket = session.capture();
    const periodType = this.data.periodType;
    const period = this.data.period;
    const seq = ++this.seq.customers;
    this._customerLoad = { key: requestKey, seq };
    const old = this.data.customers.data;
    const previous = old && old.periodType === periodType && old.period === period ? old : null;
    this.setData({ customers: { loading: true, failed: false, unready: false, errorText: '', data: previous }, selectedBucket: '' });
    this.syncPresentation();
    try {
      // A06：客户三动作固定经营 work 范围（不传 bookId；服务端 V2 强制 work）。
      const raw = await call('statistics', {
        action: 'customerOverview', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        periodType: periodType, period: period,
      });
      if (!this.acceptResponse(seq, 'customers', ticket)) return;
      const view = statistics.adaptCustomers(raw);
      if (view.periodType !== periodType || view.period !== period) throw { code: 'DATA_INCONSISTENT' };
      this.setData({
        customers: { loading: false, failed: false, unready: false, errorText: '', data: view },
        asOfText: formatDateTime(view.asOf),
      });
      this.syncPresentation();
    } catch (err) {
      if (!this.acceptResponse(seq, 'customers', ticket)) return;
      if (this.handleForbidden(err)) return;
      const unready = statistics.codeOf(err) === 'AGGREGATION_INCOMPLETE';
      this.setData({
        customers: { loading: false, failed: !unready, unready: unready,
          errorText: statistics.messageOf(err), data: previous },
      });
      this.syncPresentation();
    } finally {
      if (this._customerLoad && this._customerLoad.seq === seq) this._customerLoad = null;
    }
  },

  /** 排行：reset＝回第一页、折叠回前 5（下拉刷新 / 切期间 / CURSOR_EXPIRED 同一条复位路径） */
  async loadRanking(reset, cursor) {
    const requestKey = this.data.periodType + '|' + this.data.period + '|' + String(cursor || '');
    if (this._rankingLoad && this._rankingLoad.key === requestKey && this._rankingLoad.seq === this.seq.ranking) return;
    const ticket = session.capture();
    const periodType = this.data.periodType;
    const period = this.data.period;
    const seq = ++this.seq.ranking;
    this._rankingLoad = { key: requestKey, seq };
    const first = reset !== false;
    const previous = this.data.ranking;
    if (first) {
      this.setData({
          ranking: Object.assign({}, previous, { loading: true, failed: false, errorText: '' }),
      });
    } else {
      this.setData({ 'ranking.loadingMore': true });
    }
    try {
      const raw = await call('statistics', {
        action: 'customerRanking', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        periodType: periodType,
        period: period,
        pageSize: RANK_PAGE_SIZE,
        cursor: first ? null : (cursor || null),
      });
      if (!this.acceptResponse(seq, 'ranking', ticket)) return;
      const view = statistics.adaptRanking(raw);
      if (view.periodType !== periodType || view.period !== period) throw { code: 'DATA_INCONSISTENT' };
      const merged = first ? view.items : (this.data.ranking.items || []).concat(view.items);
      const ranking = {
        loading: false, failed: false, unready: false, errorText: '',
        items: merged, hasMore: view.hasMore, nextCursor: view.nextCursor,
        totalText: view.totalText,
        expanded: first ? false : this.data.ranking.expanded,
        loadingMore: false,
      };
      this.setData({ ranking: ranking, rankVisible: rankVisibleOf(ranking), hasRankVisible: ranking.items.length > 0 });
    } catch (err) {
      if (!this.acceptResponse(seq, 'ranking', ticket)) return;
      if (this.handleForbidden(err)) return;
      if (first) {
        const unready = statistics.codeOf(err) === 'AGGREGATION_INCOMPLETE';
        this.setData({
          ranking: Object.assign({}, previous, { loading: false, failed: !unready, unready: unready,
            errorText: statistics.messageOf(err) }),
        });
      } else {
        this.setData({ 'ranking.loadingMore': false, 'ranking.failed': true, 'ranking.errorText': statistics.messageOf(err) });
        this.jadeToast(statistics.messageOf(err), 'error');
      }
    } finally {
      if (this._rankingLoad && this._rankingLoad.seq === seq) this._rankingLoad = null;
    }
  },

  acceptResponse(seq, section, ticket) {
    if (this._unloaded) return false;
    if (seq !== this.seq[section]) return false;
    if (!session.isCurrent(ticket)) { this.clearSensitive(); return false; }
    return true;
  },

  handleForbidden(err) {
    const code = statistics.codeOf(err);
    if (code === 'CONTEXT_EXPIRED') {
      wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
      return true;
    }
    if (code !== 'FORBIDDEN' && code !== 'UNAUTHENTICATED') return false;
    this.clearSensitive();
    this.setData({ forbidden: true });
    return true;
  },

  // ---------- 交互 ----------

  onPickMode(e) {
    const mode = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.mode) === MODE_CUSTOMER
      ? MODE_CUSTOMER : MODE_MONEY;
    if (mode === this.data.mode) return;
    this.invalidateRequests();
    this.setData({ mode: mode, selectedBucket: '', ranking: emptyRanking(), rankVisible: [], hasRankVisible: false });
    this.syncPresentation();
    if (mode === MODE_CUSTOMER) {
      this.loadCustomers();
      this.loadRanking(true);
    } else {
      this.loadMoney();
    }
  },

  onPickPeriodType(e) {
    const nextType = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.type) === 'year'
      ? 'year' : 'month';
    if (nextType === this.data.periodType) return;
    const year = String(this.data.period).slice(0, 4);
    const sameYear = year === statistics.currentPeriod('year').slice(0, 4);
    const fallback = nextType === 'year'
      ? year
      : (year + '-' + ((this.lastMonths || {})[year] || (sameYear ? statistics.currentPeriod('month').slice(5) : '12')));
    const next = statistics.normalizePeriod(nextType, fallback)
      || statistics.currentPeriod(nextType);
    this.setupPeriod(nextType, next);
    this.reloadCurrentMode(true);
  },

  onToggleGranularity() {
    this.onPickPeriodType({ currentTarget: { dataset: { type: this.data.periodType === 'month' ? 'year' : 'month' } } });
  },

  onPickPeriod(e) {
    const value = String((e && e.detail && e.detail.value) || '');
    const next = statistics.normalizePeriod(this.data.periodType, value);
    if (!next || next === this.data.period) return;
    this.setupPeriod(this.data.periodType, next);
    this.reloadCurrentMode(true);
  },

  onPrevPeriod() { this.shiftPeriod(-1); },
  onNextPeriod() { this.shiftPeriod(1); },

  shiftPeriod(delta) {
    const next = statistics.shiftPeriod(this.data.periodType, this.data.period, delta);
    if (!next || next === this.data.period) return;
    this.setupPeriod(this.data.periodType, next);
    this.reloadCurrentMode(true);
  },

  /** 切期间/切模式后的重载：客户模式连带排行复位（防两版快照混排） */
  reloadCurrentMode(reset) {
    this.invalidateRequests();
    this.setData({ selectedBucket: '', activeIndex: -1, chartTip: null, chartTipStyle: '' });
    if (this.data.mode === MODE_CUSTOMER) {
      this.loadCustomers();
      this.loadRanking(reset !== false);
      return;
    }
    this.loadMoney();
  },

  onRetryMoney() { this.loadMoney(); },
  onRetryCustomers() { this.loadCustomers(); this.loadRanking(true); },
  onRetryRanking() { this.loadRanking(true); },
  onRetryTrend() { this.loadCustomers(); },

  onTrendModeChange(e) {
    // R4-R4 C01：父页是唯一状态源 —— 收到意图后按真值表重算，不信任组件传来的绝对值；
    // 切显示项保留选中日期（只有切期间才清桶）。
    const detail = (e && e.detail) || {};
    const current = statistics.normalizeCustomerMode(this.data.customerMetric);
    const next = detail.series === 'people' || detail.series === 'consumption'
      ? statistics.nextCustomerMode(current, detail.series)
      : statistics.normalizeCustomerMode(detail.mode);
    if (next === current) return;
    this.setData({ customerMetric: next, trendMode: next });
  },

  onTrendPointSelect(e) {
    const bucket = String((e && e.detail && e.detail.bucket) || '');
    const trend = (this.data.customers.data && this.data.customers.data.trend) || [];
    if (trend.some(function (row) { return row.bucket === bucket; })) this.setData({ selectedBucket: bucket });
  },

  onTrendShowData(e) { this.setData({ trendDataOpen: !!(e && e.detail && e.detail.open) }); },
  onToggleScope() { this.setData({ scopeOpen: !this.data.scopeOpen }); },

  onRankTap(e) {
    const detail = (e && e.currentTarget && e.currentTarget.dataset) || {};
    // dataset 在部分基础库/自动化环境会把绑定布尔值序列化为字符串，按真值字符串兼容。
    if (detail.canOpen !== true && detail.canOpen !== 'true') return;
    const customerId = String(detail.customerId || '');
    if (!customerId) return;
    wx.navigateTo({
      url: '/pages/admin/user-detail/user-detail?id=' + encodeURIComponent(customerId)
        + '&periodType=' + this.data.periodType + '&period=' + this.data.period,
    });
  },

  onRankExpand() {
    const ranking = this.data.ranking;
    const next = Object.assign({}, ranking, { expanded: !ranking.expanded });
    this.setData({ ranking: next, rankVisible: rankVisibleOf(next), hasRankVisible: next.items.length > 0 });
  },

  onRankMore() {
    if (this.data.ranking.loadingMore || !this.data.ranking.hasMore) return;
    this.loadRanking(false, this.data.ranking.nextCursor);
  },

  /** 页面级下拉刷新（R5 同款；结束恰一次 stopPullDownRefresh） */
  async onPullDownRefresh() {
    try {
      if (!this.guardManager()) return;
      if (this.data.mode === MODE_CUSTOMER) {
        await Promise.all([this.loadCustomers(), this.loadRanking(true)]);
      } else {
        await this.loadMoney();
      }
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  // ---------- 金额图 ----------

  scheduleCharts() {
    if (this.data.mode !== MODE_MONEY || !this.data.money.data) return;
    // drawCharts 自己已做一帧延后（nextTick/setTimeout），这里不再套第二层延迟 ——
    // 否则测试替身 flushDeferred 要跑两轮，真实端也会多推一帧。
    this.drawCharts();
  },

  drawCharts() {
    if (typeof wx.createSelectorQuery !== 'function') return;
    const page = this;
    const run = function () {
      if (page._a04Hidden || page._unloaded) return;
      page.paintCanvas('#moneyBarCanvas', function (ctx, w, h) { page.drawBars(ctx, w, h); });
      page.paintCanvas('#moneyPieCanvas', function (ctx, w, h) { page.drawPie(ctx, w, h); });
      // R3-04：支出构成同规格环形图；0 支出不画环（hasExpenseRows=false）。
      if (page.data.hasExpenseRows) {
        page.paintCanvas('#expensePieCanvas', function (ctx, w, h) { page.drawPie(ctx, w, h, 'expense'); });
      }
    };
    if (typeof wx.nextTick === 'function') wx.nextTick(run);
    else { clearTimeout(this._a04DrawTimer); this._a04DrawTimer = setTimeout(run, 0); }
  },

  paintCanvas(selector, paint) {
    const page = this;
    wx.createSelectorQuery().in(this)
      .select(selector).fields({ node: true, size: true })
      .exec(function (res) {
        if (page._a04Hidden || page._unloaded) return;
        const info = res && res[0];
        if (!info || !info.node || !info.width || !info.height) return;
        const canvas = info.node;
        const ctx = canvas.getContext('2d');
        const ratio = (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio) || 1;
        canvas.width = info.width * ratio;
        canvas.height = info.height * ratio;
        ctx.scale(ratio, ratio);
        ctx.clearRect(0, 0, info.width, info.height);
        paint.call(page, ctx, info.width, info.height);
      });
  },

  /** R3-07：命中层视口左缘缓存（横向拖动 index 公式用）；布局变化后重测。 */
  measureBarView() {
    if (typeof wx.createSelectorQuery !== 'function') return;
    const page = this;
    wx.createSelectorQuery().in(this).select('.jade-stats-hits')
      .boundingClientRect(function (rect) {
        const left = rect ? Number(rect.left) : NaN;
        if (isFinite(left)) page.barViewLeft = left;
      }).exec();
  },

  rpxToPx(rpx) {
    let windowWidth = 375;
    try {
      windowWidth = (wx.getSystemInfoSync && wx.getSystemInfoSync().windowWidth) || windowWidth;
    } catch (err) { /* 量不到按 375 宽 */ }
    return Math.max(1, Number(rpx) * (Number(windowWidth) || 375) / 750);
  },

  drawBars(ctx, width, height) {
    const rows = this.data.barRows || [];
    const monthly = this.data.periodType === 'year';
    const initial = layoutBars(rows, width, height, monthly);
    ctx.font = '12px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const ticks = [initial.max, initial.max / 2, 0].map(function (value) {
      return statistics.axisTickText(value, monthly ? 10000 : 1);
    });
    // 精度增加后只补轴边留白，不截刻度、不缩字，也不改整数分和柱高比例。
    const labelWidth = Math.max.apply(null, ticks.map(function (text) {
      return typeof ctx.measureText === 'function' ? ctx.measureText(text).width : text.length * 7;
    }));
    const left = Math.max(38, Math.ceil(labelWidth) + 10);
    const geom = left === 38 ? initial : layoutBars(rows, width, height, monthly, left);
    this.barGeom = geom;
    this.restoreBarAnchor(geom); // 按实际轴宽和桶步距二次定位，不用固定补偿。
    ticks.forEach(function (text, index) {
      const y = geom.top + (geom.bottom - geom.top) * index / 2;
      ctx.fillStyle = a04Theme.color(JADE.divider, a04Session.themeOf()); ctx.fillRect(geom.left, y, Math.max(0, width - geom.left), 1);
      ctx.fillStyle = a04Theme.color(JADE.muted, a04Session.themeOf());
      ctx.fillText(text, geom.left - 8, y);
    }, this);
    rows.forEach(function (row, index) {
      if (row.occurred === false) return;
      const slot = geom.slots[index];
      [[slot.left, slot.incomeHeight, a04Theme.color(JADE.action, a04Session.themeOf())], [slot.expenseLeft, slot.expenseHeight, a04Theme.color(JADE.expense, a04Session.themeOf())]].forEach(function (bar) {
        if (!(bar[1] > 0)) return;
        const x = bar[0], y = geom.bottom - bar[1], w = geom.barWidth, h = bar[1], radius = Math.min(3, w / 2, h);
        ctx.fillStyle = bar[2];
        ctx.beginPath(); ctx.moveTo(x, y + radius); ctx.lineTo(x, geom.bottom); ctx.lineTo(x + w, geom.bottom);
        ctx.lineTo(x + w, y + radius); ctx.quadraticCurveTo(x + w, y, x + w - radius, y);
        ctx.lineTo(x + radius, y); ctx.quadraticCurveTo(x, y, x, y + radius); ctx.closePath(); ctx.fill();
      });
    });
    if (this.data.activeIndex >= 0 && geom.slots[this.data.activeIndex]) {
      this.drawGuideLine(ctx, geom.slots[this.data.activeIndex].center, geom.top, geom.bottom);
    }
    ctx.fillStyle = a04Theme.color(JADE.muted, a04Session.themeOf()); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    this.xTickIndexes(rows.length).forEach((index) => {
      const bucket = rows[index].bucket;
      const yearBoundary = index === 0 || bucket.slice(0, 4) !== rows[index - 1].bucket.slice(0, 4);
      const label = this.data.periodType === 'year'
        ? (yearBoundary ? bucket.slice(0, 4) + '/' + Number(bucket.slice(5)) : statistics.bucketLabel(bucket)) : dayOf(bucket);
      ctx.fillText(label,
        geom.slots[index].center, height - AXIS_GAP_PX);
    });
  },

  xTickIndexes(count) {
    if (this.data.periodType === 'year') return Array.from({ length: count }, function (_, index) { return index; });
    const wanted = Math.min(4, count);
    return Array.from({ length: wanted }, function (_, index) {
      return Math.round(index * (count - 1) / Math.max(1, wanted - 1));
    }).filter(function (value, index, all) { return all.indexOf(value) === index; });
  },

  drawGuideLine(ctx, x, fromY, toY) {
    ctx.fillStyle = a04Theme.color(JADE.muted, a04Session.themeOf());
    for (let y = fromY; y < toY; y += 6) ctx.fillRect(x - 0.5, y, 1, Math.min(3, toY - y));
  },

  /** 点击/拖动共用的选中路径：再选同一桶＝取消（只有点击语义会取消）。 */
  selectBarIndex(index) {
    const row = (this.data.barRows || [])[index];
    if (!row) return;
    if (this.data.activeIndex === index) {
      this.setData({ chartTip: null, activeIndex: -1 }); this.scheduleCharts(); return;
    }
    this.setData({ activeIndex: index, chartTip: { index: index,
      title: row.bucket + (row.state ? ' · ' + row.state : ''),
      incomeText: '收入 ' + row.incomeText, expenseText: '支出 ' + row.expenseText } });
    this.scheduleCharts();
  },

  /** R3-07：拖动点读 —— clientX→桶索引；viewLeft（实测）＋scrollLeft（滚动记录）＋轴左/步距（绘制实测）。 */
  barIndexAt(clientX) {
    const rows = this.data.barRows || [];
    if (!rows.length || !isFinite(Number(clientX)) || !isFinite(Number(this.barViewLeft))) return -1;
    const geom = this.barGeom || {};
    const axisLeft = isFinite(Number(geom.left)) ? Number(geom.left) : 38;
    const step = Number(geom.step) > 0 ? Number(geom.step) : MIN_DAY_STEP;
    const scrollLeft = Math.max(0, Number(this.barScrollLeft) || 0);
    const index = Math.floor((Number(clientX) - Number(this.barViewLeft) + scrollLeft - axisLeft) / step);
    return Math.min(rows.length - 1, Math.max(0, index));
  },

  followBarTouch(e) {
    const touch = (e && e.touches && e.touches[0]) || (e && e.changedTouches && e.changedTouches[0]) || {};
    const index = this.barIndexAt(touch.clientX);
    if (index >= 0 && index !== this.data.activeIndex) this.selectBarIndex(index);
  },

  onBarTouchStart(e) { this.followBarTouch(e); },
  onBarTouchMove(e) { this.followBarTouch(e); },
  onBarTouchEnd() { /* 松手保留当前选中桶 */ },

  onBarTap(e) {
    if (Date.now() < (this.barMovedUntil || 0)) return;
    const index = Number(e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.index : NaN);
    if (Number.isInteger(index)) this.selectBarIndex(index);
  },

  drawPie(ctx, width, height, kind) {
    const isExpense = kind === 'expense';
    const rows = (isExpense ? this.data.expenseRows : this.data.pieRows) || [];
    const palette = isExpense ? EXPENSE_COLORS : INCOME_COLORS;
    const geom = ledger.pieLayout(rows.map(function (row) { return { amount: row.amountCents }; }), width, height, 1);
    geom.cx = width / 2; geom.cy = height / 2;
    geom.radius = Math.min(width, height) / 2; geom.innerRadius = geom.radius * 70 / 98;
    if (isExpense) { this.expensePieGeom = geom; this.expensePieSize = { width: width, height: height }; }
    else { this.pieGeom = geom; this.pieSize = { width: width, height: height }; }
    rows.forEach(function (row, index) {
      const slice = geom.slices[index];
      ctx.beginPath(); ctx.arc(geom.cx, geom.cy, geom.radius, slice.start, slice.end);
      ctx.arc(geom.cx, geom.cy, geom.innerRadius, slice.end, slice.start, true);
      ctx.closePath(); ctx.fillStyle = a04Theme.color(palette[row.key] || JADE.closed, a04Session.themeOf()); ctx.fill();
    });
  },

  onPieTap(e) {
    const point = pickPoint(e);
    if (!point) return;
    const size = this.pieSize || { width: 0, height: 0 };
    const inside = point.x >= 0 && point.x <= size.width && point.y >= 0 && point.y <= size.height;
    if (inside || !size.width) {
      this.applyPieHit(point.x, point.y);
      return;
    }
    const page = this;
    wx.createSelectorQuery().select('#moneyPieCanvas')
      .boundingClientRect(function (rect) {
        page.applyPieHit(point.x - (Number(rect && rect.left) || 0), point.y - (Number(rect && rect.top) || 0));
      })
      .exec();
  },

  onLegendTap(e) {
    const index = Number(e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.index : NaN);
    if (Number.isInteger(index)) this.applyPieHitCenter(index);
  },

  applyPieHitCenter(index) {
    const row = (this.data.pieRows || [])[index];
    if (!row) return;
    const close = this.data.activeCategory === index && !!this.data.pieTip;
    this.setData({ activeCategory: index, legend: legendOf(this.data.pieRows, index),
      pieCenterShare: row.shareText, pieCenterLabel: row.label,
      pieTip: close ? null : { title: row.label, text: row.amountText + '（' + row.shareText + '）' } });
    this.scheduleCharts();
  },

  applyPieHit(x, y) {
    const index = ledger.hitPie(this.pieGeom || null, x, y);
    if (index >= 0) this.applyPieHitCenter(index);
    else this.setData({ pieTip: null });
  },

  /** R3-04：支出构成与收入同规格 —— 点环/点行选中同一项，中心与高亮联动（G14）。 */
  onExpensePieTap(e) {
    const point = pickPoint(e);
    if (!point) return;
    const size = this.expensePieSize || { width: 0, height: 0 };
    const inside = point.x >= 0 && point.x <= size.width && point.y >= 0 && point.y <= size.height;
    if (inside || !size.width) {
      this.applyExpenseHit(point.x, point.y);
      return;
    }
    const page = this;
    wx.createSelectorQuery().select('#expensePieCanvas')
      .boundingClientRect(function (rect) {
        page.applyExpenseHit(point.x - (Number(rect && rect.left) || 0), point.y - (Number(rect && rect.top) || 0));
      })
      .exec();
  },

  onExpenseLegendTap(e) {
    const index = Number(e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.index : NaN);
    if (Number.isInteger(index)) this.applyExpenseHitCenter(index);
  },

  applyExpenseHitCenter(index) {
    const row = (this.data.expenseRows || [])[index];
    if (!row) return;
    const close = this.data.expenseActive === index && !!this.data.expensePieTip;
    this.setData({ expenseActive: index, expenseLegend: legendOf(this.data.expenseRows, index, EXPENSE_COLORS),
      expenseCenterShare: row.shareText, expenseCenterLabel: row.label,
      expensePieTip: close ? null : { title: row.label, text: row.amountText + '（' + row.shareText + '）' } });
    this.scheduleCharts();
  },

  applyExpenseHit(x, y) {
    const index = ledger.hitPie(this.expensePieGeom || null, x, y);
    if (index >= 0) this.applyExpenseHitCenter(index);
    else this.setData({ expensePieTip: null });
  },

})));
