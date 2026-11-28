/**
 * P-clients · sales 客户主界面（JADE-V2-A03）。
 *
 * sales 只读当前归属本人的客户（服务端 customersV2 强制 assignedTo=self）；搜索/排序/筛选/分页全服务端。
 * 客户页只保留本人客户列表；推广码统一从记录页工作工具进入，不重复放置入口。
 */
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');
const { formatDateTime } = require('../../../utils/format');
const { roleOf, landingUrl } = require('../../../utils/nav');

const VIEW_ROUTE = '/pages/sales/customers/customers';
const SORTS = ['nameAsc', 'registeredAsc', 'registeredDesc'];
const FILTERS = ['all', 'debt', 'new'];

function conditionOf(data) {
  return {
    query: String(data.query || ''),
    sort: data.sort,
    filter: data.filter,
    period: statistics.currentPeriod('month'),
  };
}

function conditionKey(condition) {
  return JSON.stringify(condition);
}

function mergeRows(current, incoming) {
  const rows = (current || []).slice();
  (incoming || []).forEach(function (item) {
    if (!rows.some(function (row) { return row.customerId === item.customerId; })) rows.push(item);
  });
  return rows;
}

function auth() { const g = getApp().globalData; return (g && g.auth) || {}; }
function toLogin() {
  const g = getApp().globalData;
  if (g.auth) { g.auth.contextToken = ''; g.auth.sessionToken = ''; }
  wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: {
    navRole: '',
    navActive: 'clients',
    identityReady: false,
    forbidden: false,
    loading: true,
    failed: false,
    errorText: '',
    pageErrorText: '',
    pageErrorCursor: null,
    items: [],
    total: 0,
    nextCursor: null,
    hasMore: false,
    query: '',
    sort: 'nameAsc',
    filter: 'all',
    sortSelected: { nameAsc: true, registeredAsc: false, registeredDesc: false },
    filterSelected: { all: true, debt: false, new: false },
  },

  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Math.max(0, Number(saved.scrollTop) || 0);
    const patch = { identityReady: true };
    if (typeof saved.query === 'string') patch.query = saved.query;
    if (SORTS.indexOf(saved.sort) !== -1) patch.sort = saved.sort;
    if (FILTERS.indexOf(saved.filter) !== -1) patch.filter = saved.filter;
    this.setData(patch);
    this._queryGeneration = 0;
    this._querySnapshot = conditionOf(this.data);
    this._unwatch = session.watchPage(this, () => this.clearIdentity());
    this.refreshChips();
    const role = roleOf('');
    this.setData({ navRole: role });
    if (role !== 'sales') { this.setData({ forbidden: true, loading: false }); return; }
    if (!auth().contextToken) { toLogin(); return; }
    this.loadFirst();
  },

  onSessionReady() {
    const role = roleOf('');
    this.refreshChips();
    this.setData({ navRole: role, forbidden: role !== 'sales', loading: role === 'sales' });
    if (role !== 'sales') return Promise.resolve(false);
    return this.loadFirst();
  },
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    if (this._wasHidden) {
      this._wasHidden = false;
      if (this._needsReloadOnShow && auth().contextToken && roleOf('') === 'sales') {
        this._needsReloadOnShow = false;
        this.loadFirst();
      } else {
        this._needsReloadOnShow = false;
        this.setData({ loading: false });
      }
    }
    const role = roleOf('');
    this.setData({ navRole: role });
    if (role !== 'sales') { this.setData({ forbidden: true, loading: false }); }
  },

  onUnload() {
    this._unloaded = true;
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    if (this._unwatch) {
      this._unwatch();
      this._unwatch = null;
    }
  },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  onHide() {
    this.saveViewState();
    this._needsReloadOnShow = !!this.data.loading || !this.data.items.length;
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    this._pageRequesting = false;
    this._wasHidden = true;
    this.setData({ loading: false });
  },

  clearIdentity() {
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    this._pageRequesting = false;
    this.setData({
      forbidden: true, loading: false, failed: false, errorText: '',
      items: [], total: 0, nextCursor: null, hasMore: false,
      pageErrorText: '', pageErrorCursor: null,
    });
  },

  saveViewState() {
    session.write(VIEW_ROUTE, {
      scrollTop: Math.max(0, Number(this.pageScrollTop) || 0),
      query: this.data.query, sort: this.data.sort, filter: this.data.filter,
    });
  },

  refreshChips() {
    const s = this.data.sort, f = this.data.filter;
    this.setData({
      sortSelected: { nameAsc: s === 'nameAsc', registeredAsc: s === 'registeredAsc', registeredDesc: s === 'registeredDesc' },
      filterSelected: { all: f === 'all', debt: f === 'debt', new: f === 'new' },
    });
  },

  onStateAction() {
    const identity = session.currentIdentity();
    wx.redirectTo({ url: landingUrl(identity ? identity.role : '') });
  },

  async loadFirst() {
    const generation = (Number(this._queryGeneration) || 0) + 1;
    this._queryGeneration = generation;
    this._pageRequesting = false;
    const condition = conditionOf(this.data);
    this._querySnapshot = condition;
    this.setData({
      items: [], nextCursor: null, hasMore: false,
      loading: true, failed: false, errorText: '', pageErrorText: '', pageErrorCursor: null,
    });
    return this.loadPageInternal(null, true, generation, condition);
  },

  async loadPage(cursor, reset) {
    if (reset === true) return this.loadFirst();
    const condition = conditionOf(this.data);
    if (!this._querySnapshot || conditionKey(this._querySnapshot) !== conditionKey(condition)) {
      this._querySnapshot = condition;
      this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
      this._pageRequesting = false;
    }
    return this.loadPageInternal(cursor, false, this._queryGeneration, condition);
  },

  async loadPageInternal(cursor, reset, generation, condition) {
    if (!reset && this._pageRequesting) return;
    if (!reset) this._pageRequesting = true;
    this.setData({ loading: true, failed: false, errorText: '', pageErrorText: '' });
    const ticket = session.capture();
    try {
      const data = await call('userList', {
        action: 'customersV2', schemaVersion: 2, contextToken: auth().contextToken,
        query: condition.query, sort: condition.sort, filter: condition.filter,
        period: condition.period, limit: 20, cursor: cursor === null ? undefined : cursor,
      });
      if (!session.alive(this, ticket) || generation !== this._queryGeneration ||
          conditionKey(conditionOf(this.data)) !== conditionKey(condition)) return;
      const items = ((data && data.items) || []).map(function (item) {
        const cents = Number(item.currentDebtCents) || 0;
        const remark = String(item.remark || '').trim();
        const displayName = String(item.displayName || '').trim();
        const displayTitle = remark || displayName || '未填客户名称';
        return Object.assign({}, item, {
          registeredAtText: item.registeredAt ? formatDateTime(item.registeredAt) : '',
          debtText: cents > 0 ? (cents / 100).toFixed(2) : '',
          displayTitle: displayTitle,
          secondaryText: remark && displayName
            ? displayName + (item.registeredAt ? ' · ' + formatDateTime(item.registeredAt) : '')
            : (item.registeredAt ? formatDateTime(item.registeredAt) : ''),
        });
      });
      this.setData({
        loading: false,
        items: reset ? items : mergeRows(this.data.items, items),
        total: Number(data && data.total) || 0,
        nextCursor: (data && data.nextCursor) || null,
        hasMore: !!(data && data.nextCursor),
        pageErrorText: '',
        pageErrorCursor: null,
      });
      if (reset) session.restorePageScroll(this.pageScrollTop);
    } catch (err) {
      if (!session.alive(this, ticket) || generation !== this._queryGeneration ||
          conditionKey(conditionOf(this.data)) !== conditionKey(condition)) return;
      this.handleError(err, cursor, reset);
    } finally {
      if (!reset && generation === this._queryGeneration) this._pageRequesting = false;
    }
  },

  handleError(err, cursor, reset) {
    const code = statistics.codeOf(err);
    if (code === 'FORBIDDEN' || code === 'UNAUTHENTICATED') {
      this.setData({
        forbidden: true, loading: false, items: [], total: 0,
        nextCursor: null, hasMore: false, pageErrorText: '', pageErrorCursor: null,
      });
      return;
    }
    if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
    if (reset) {
      this.setData({
        loading: false, failed: true, errorText: statistics.messageOf(err),
        pageErrorText: '', pageErrorCursor: null,
      });
    } else {
      this.setData({
        loading: false, failed: false, errorText: '',
        pageErrorText: statistics.messageOf(err), pageErrorCursor: cursor,
      });
    }
  },

  onKeywordInput(e) { this.setData({ query: e.detail.value }); },
  onSearch() { this.pageScrollTop = 0; this.saveViewState(); this.loadFirst(); },
  onClearSearch() { this.setData({ query: '' }); this.loadFirst(); },

  onSortTap(e) {
    const sort = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.sort;
    if (SORTS.indexOf(sort) === -1) return;
    const nextSort = sort === 'nameAsc' ? 'nameAsc'
      : (this.data.sort === 'registeredAsc' ? 'registeredDesc' : 'registeredAsc');
    if (nextSort === this.data.sort) return;
    this.setData({ sort: nextSort });
    this.refreshChips();
    this.saveViewState();
    this.loadFirst();
  },

  onFilterTap(e) {
    const filter = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.filter;
    if (FILTERS.indexOf(filter) === -1 || filter === this.data.filter) return;
    this.setData({ filter: filter });
    this.refreshChips();
    this.saveViewState();
    this.loadFirst();
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return;
    return this.loadPage(this.data.nextCursor, false);
  },

  onRetryPage() {
    if (this.data.pageErrorCursor === null || this.data.pageErrorCursor === undefined || this.data.loading) return;
    const cursor = this.data.pageErrorCursor;
    this.setData({ pageErrorText: '', pageErrorCursor: null });
    return this.loadPage(cursor, false);
  },

  async onPullDownRefresh() {
    try {
      if (auth().contextToken && roleOf('') === 'sales') await this.loadFirst();
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  onOpenDetail(e) {
    const id = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!id) return;
    this.saveViewState();
    wx.navigateTo({ url: '/pages/admin/user-detail/user-detail?id=' + encodeURIComponent(id) });
  },

});
