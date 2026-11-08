/**
 * P-customer-list · 客户列表详情（JADE-V2-A03）。
 *
 * 全服务端过滤/排序/分页（userList.customersV2，V2 信封）——不得本地假全量、假分页（A03-D2）。
 * manager（owner/finance）看全租户；sales 由服务端强制 assignedTo=self（同页复用于本人客户入口）。
 * 显式跨页勾选与服务端筛选快照互斥；快照重建后由用户重新核对人数并确认。
 */
const { call } = require('../../../utils/cloud');
const { formatDateTime } = require('../../../utils/format');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');
const CONFIG = require('../../../utils/config');
const { roleOf, landingUrl } = require('../../../utils/nav');

const VIEW_ROUTE = '/pages/admin/customer-list/customer-list';
const HANDOFF_ROUTE = '/pages/admin/customer-assign/customer-assign#selection';
const SORTS = ['nameAsc', 'registeredAsc', 'registeredDesc'];
const FILTERS = ['all', 'debt', 'new'];

function conditionOf(data) {
  return {
    query: String(data.query || '').trim(),
    sort: data.sort,
    filter: data.filter,
    period: statistics.currentPeriod('month'),
  };
}

function conditionKey(condition) {
  return JSON.stringify(condition);
}

function validExpiry(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value)) && Number.isFinite(Date.parse(value.slice(0, 19) + 'Z')) &&
    new Date(value.slice(0, 19) + 'Z').toISOString().slice(0, 19) === value.slice(0, 19);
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
    navActive: 'user',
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
    selectMode: false,
    selected: {},
    selectedCount: 0,
    canAssign: false, selectionMode: 'explicit', selectionId: '',
    selectionExpiresAt: '', selectionBusy: false, selectionNotice: '',
    included: {}, excluded: {}, selectionConfirmed: false,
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
    this.refreshNav();
    if (!auth().contextToken) { toLogin(); return; }
    this.restoreSelection(saved.selection);
    this.loadFirst();
  },

  onUnload() {
    this.saveViewState();
    this._selectionGeneration = (this._selectionGeneration || 0) + 1;
    this._unloaded = true;
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    if (this._unwatch) {
      this._unwatch();
      this._unwatch = null;
    }
  },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  onHide() {
    if (this.data.selectionBusy) this.invalidateSelection('范围获取已中断，请重新获取');
    this.saveViewState();
    this._needsReloadOnShow = !!this.data.loading || !this.data.items.length;
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    this._pageRequesting = false;
    this._wasHidden = true;
    this.setData({ loading: false });
  },
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    const saved = session.read(VIEW_ROUTE);
    if (saved && saved.selection && saved.selection.invalidatedSourceId &&
        saved.selection.invalidatedSourceId === this.data.selectionId) {
      this.invalidateSelection('选择范围已失效，请重新获取并确认');
    }
    this.checkSelectionCondition();
    if (this._wasHidden) {
      this._wasHidden = false;
      if (this._needsReloadOnShow && auth().contextToken) {
        this._needsReloadOnShow = false;
        this.loadFirst();
      } else {
        this._needsReloadOnShow = false;
        this.setData({ loading: false });
      }
    }
  },

  clearIdentity() {
    this.invalidateSelection('身份已变化，请重新选择', false);
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    this._pageRequesting = false;
    this.setData({
      forbidden: true, loading: false, failed: false, errorText: '',
      items: [], total: 0, nextCursor: null, hasMore: false,
      selected: {}, selectedCount: 0, selectMode: false, canAssign: false, pageErrorText: '', pageErrorCursor: null,
    });
  },

  saveViewState() {
    if (this.data.forbidden || (this._selectionScope && this._selectionScope !== session.capture().signature)) return;
    session.write(VIEW_ROUTE, {
      scrollTop: Math.max(0, Number(this.pageScrollTop) || 0),
      query: this.data.query, sort: this.data.sort, filter: this.data.filter,
      selection: this.selectionState(),
    });
  },

  refreshNav() {
    const role = roleOf('');
    this.setData({ navRole: role, canAssign: role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE });
    if (role !== CONFIG.ROLE.ADMIN && role !== CONFIG.ROLE.FINANCE && role !== 'sales') {
      this.setData({ forbidden: true, loading: false });
    }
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
    this.checkSelectionCondition();
    if (this.data.selectionBusy) {
      this._selectionGeneration = (this._selectionGeneration || 0) + 1;
      this.setData({ selectionBusy: false, selectionId: '', selectedCount: 0,
        selectionConfirmed: false, selectionNotice: '列表已刷新，请重新获取范围' });
    }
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
    this.checkSelectionCondition();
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
      const req = {
        action: 'customersV2', schemaVersion: 2, contextToken: auth().contextToken,
        query: condition.query, sort: condition.sort, filter: condition.filter,
        period: condition.period, limit: 20, cursor: cursor === null ? undefined : cursor,
      };
      const data = await call('userList', req);
      if (!session.alive(this, ticket) || generation !== this._queryGeneration ||
          conditionKey(conditionOf(this.data)) !== conditionKey(condition)) return;
      const items = ((data && data.items) || []).map(function (item) {
        const cents = Number(item.currentDebtCents) || 0;
        return Object.assign({}, item, {
          registeredAtText: item.registeredAt ? formatDateTime(item.registeredAt) : '',
          debtText: cents > 0 ? (cents / 100).toFixed(2) : '',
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
      this.refreshSelectionRows();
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
        loading: false,
        failed: false,
        errorText: '',
        pageErrorText: statistics.messageOf(err),
        pageErrorCursor: cursor,
      });
    }
  },

  onKeywordInput(e) {
    this.setData({ query: e.detail.value });
    this.checkSelectionCondition();
  },
  onSearch() { this.pageScrollTop = 0; this.saveViewState(); this.loadFirst(); },
  onClearSearch() { this.setData({ query: '' }); this.loadFirst(); },

  onSortTap(e) {
    const sort = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.sort;
    if (SORTS.indexOf(sort) === -1 || sort === this.data.sort) return;
    this.setData({ sort: sort });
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
      if (!auth().contextToken) return;
      await this.loadFirst();
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  onOpenDetail(e) {
    if (this.data.selectMode) { this.onToggleSelect(e); return; }
    const id = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!id) return;
    this.saveViewState();
    wx.navigateTo({ url: '/pages/admin/user-detail/user-detail?id=' + encodeURIComponent(id) });
  },

  managerAllowed() {
    const role = roleOf('');
    return !this.data.forbidden && (role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE);
  },

  selectionState() {
    return {
      scope: this._selectionScope || '', condition: this._selectionCondition || null,
      selectMode: this.data.selectMode, mode: this.data.selectionMode,
      selected: this.data.selectionMode === 'explicit' ? this.data.selected : {},
      included: this.data.included, excluded: this.data.excluded,
      selectionId: this.data.selectionId, count: this.data.selectedCount,
      expiresAt: this.data.selectionExpiresAt, confirmed: this.data.selectionConfirmed,
    };
  },

  restoreSelection(saved) {
    if (!saved || saved.scope !== session.capture().signature || !this.managerAllowed() ||
        conditionKey(saved.condition) !== conditionKey(conditionOf(this.data))) return;
    this._selectionScope = saved.scope;
    this._selectionCondition = saved.condition;
    this.setData({ selectMode: !!saved.selectMode, selectionMode: saved.mode === 'snapshot' ? 'snapshot' : 'explicit',
      selected: saved.selected || {}, included: saved.included || {}, excluded: saved.excluded || {},
      selectionId: saved.selectionId || '', selectedCount: saved.count || 0,
      selectionExpiresAt: saved.expiresAt || '', selectionConfirmed: !!saved.confirmed });
    if (this.data.selectionMode === 'snapshot' && !this.snapshotUsable()) this.invalidateSelection('范围已到期，请重新获取');
  },

  invalidateSelection(message, persist) {
    this._selectionGeneration = (this._selectionGeneration || 0) + 1;
    this._selectionCondition = conditionOf(this.data);
    this._selectionScope = session.capture().signature;
    this.setData({ selected: {}, selectedCount: 0, included: {}, excluded: {}, selectionId: '',
      selectionExpiresAt: '', selectionBusy: false, selectionConfirmed: false,
      selectionNotice: message || '' });
    if (persist !== false) this.saveViewState();
  },

  checkSelectionCondition() {
    if (this._selectionCondition && (conditionKey(this._selectionCondition) !== conditionKey(conditionOf(this.data)) ||
        this._selectionScope !== session.capture().signature)) {
      this.invalidateSelection('筛选、月份或身份已变化，请重新选择');
    }
  },

  snapshotUsable() {
    const d = this.data;
    return typeof d.selectionId === 'string' && !!d.selectionId.trim() &&
      Number.isInteger(d.selectedCount) && d.selectedCount > 0 &&
      validExpiry(d.selectionExpiresAt) && Date.parse(d.selectionExpiresAt) > Date.now();
  },

  refreshSelectionRows() {
    if (this.data.selectionMode !== 'snapshot') return;
    const selected = {};
    this.data.items.forEach(item => { if (!this.data.excluded[item.customerId]) selected[item.customerId] = true; });
    this.setData({ selected: selected });
  },

  onToggleSelectMode() {
    if (!this.managerAllowed()) return;
    const mode = !this.data.selectMode;
    this.invalidateSelection('');
    this.setData({ selectMode: mode, selectionMode: 'explicit' });
    this.saveViewState();
  },

  onSelectExplicit() {
    if (!this.managerAllowed()) return;
    this.invalidateSelection('请逐个勾选，跨页保留');
    this.setData({ selectMode: true, selectionMode: 'explicit' });
    this.saveViewState();
  },

  onSelectAllFiltered() {
    if (!this.managerAllowed()) return Promise.resolve();
    this.invalidateSelection('');
    this.setData({ selectMode: true, selectionMode: 'snapshot' });
    if (this._querySnapshot && conditionKey(this._querySnapshot) !== conditionKey(conditionOf(this.data))) this.loadFirst();
    return this.rebuildSelection();
  },

  async rebuildSelection() {
    if (!this.managerAllowed() || this.data.selectionMode !== 'snapshot') return;
    this.checkSelectionCondition();
    const condition = conditionOf(this.data), ticket = session.capture();
    const queryGeneration = this._queryGeneration;
    const generation = (this._selectionGeneration || 0) + 1;
    this._selectionGeneration = generation;
    this._selectionCondition = condition;
    this._selectionScope = ticket.signature;
    this.setData({ selectionId: '', selectedCount: 0, selectionExpiresAt: '', selectionBusy: true,
      selectionConfirmed: false, selectionNotice: '正在重新获取当前范围，请稍候' });
    const current = () => session.alive(this, ticket) && generation === this._selectionGeneration &&
      queryGeneration === this._queryGeneration &&
      conditionKey(condition) === conditionKey(conditionOf(this.data)) && this.data.selectionMode === 'snapshot';
    try {
      const result = await call('userList', Object.assign({ action: 'createCustomerSelection', schemaVersion: 2,
        contextToken: auth().contextToken, include: Object.keys(this.data.included), exclude: Object.keys(this.data.excluded) }, condition));
      if (!current()) return;
      if (!result || typeof result.selectionId !== 'string' || !result.selectionId.trim() ||
          !Number.isInteger(result.count) || result.count < 0 || !validExpiry(result.expiresAt) ||
          Date.parse(result.expiresAt) <= Date.now()) throw new Error('选择范围响应无效，请重新获取');
      this.setData({ selectionId: result.selectionId, selectedCount: result.count,
        selectionExpiresAt: result.expiresAt, selectionBusy: false,
        selectionNotice: result.count === 0 ? '当前范围没有可分配客户' : '选择范围已按当前筛选重新获取，请核对人数' });
      this.refreshSelectionRows();
      this.saveViewState();
    } catch (err) {
      if (!current()) return;
      this.setData({ selectionBusy: false, selectionNotice: statistics.messageOf(err), selectionId: '',
        selectedCount: 0, selectionConfirmed: false });
      if (statistics.codeOf(err) === 'FORBIDDEN' || statistics.codeOf(err) === 'UNAUTHENTICATED') this.clearIdentity();
      if (statistics.codeOf(err) === 'CONTEXT_EXPIRED') toLogin();
      this.saveViewState();
    }
  },

  onToggleSelect(e) {
    if (!this.managerAllowed() || !this.data.selectMode) return;
    this.checkSelectionCondition();
    if (this._querySnapshot && conditionKey(this._querySnapshot) !== conditionKey(conditionOf(this.data))) {
      wx.showToast({ title: '先搜索以更新客户列表', icon: 'none' }); return;
    }
    const id = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!id) return;
    if (this.data.selectionMode === 'snapshot') {
      const included = Object.assign({}, this.data.included), excluded = Object.assign({}, this.data.excluded);
      if (excluded[id]) { delete excluded[id]; included[id] = true; }
      else { delete included[id]; excluded[id] = true; }
      this.setData({ included: included, excluded: excluded });
      this.refreshSelectionRows();
      return this.rebuildSelection();
    }
    const selected = Object.assign({}, this.data.selected);
    if (selected[id]) delete selected[id]; else selected[id] = true;
    this.setData({ selected: selected, selectedCount: Object.keys(selected).length, selectionId: '', selectionConfirmed: false });
    this.saveViewState();
  },

  onAssignSelected() {
    if (!this.managerAllowed()) return;
    this.checkSelectionCondition();
    if (!this.data.selectMode || this.data.selectionBusy) return;
    const ticket = session.capture();
    let source;
    if (this.data.selectionMode === 'snapshot') {
      if (!this.snapshotUsable()) { wx.showToast({ title: '范围无效或已到期，请重新获取', icon: 'none' }); return; }
      source = { selectionId: this.data.selectionId, count: this.data.selectedCount,
        expiresAt: this.data.selectionExpiresAt, condition: this._selectionCondition };
    } else {
      const ids = Object.keys(this.data.selected);
      if (this.data.selectionId || !ids.length) { wx.showToast({ title: '先选择客户', icon: 'none' }); return; }
      source = { customerIds: ids, count: ids.length };
    }
    this.setData({ selectionConfirmed: true });
    session.write(HANDOFF_ROUTE, Object.assign({ scopeSignature: ticket.signature, confirmed: true,
      mode: this.data.selectionMode, issuedAt: Date.now() }, source));
    this.saveViewState();
    wx.navigateTo({ url: '/pages/admin/customer-assign/customer-assign?selection=1' });
  },
});
