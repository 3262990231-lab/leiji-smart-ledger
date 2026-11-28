const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
/** UI-02/12：两区独立游标，只由云端筛出本人记录，不用旧list降级分页。 */
const { call, toastError } = require('../../../utils/cloud');
const { formatDateTime, formatNumber } = require('../../../utils/format');
const { orderStatusText } = require('../../../utils/status');
const CONFIG = require('../../../utils/config');
const session = require('../../../utils/session-state');
const cache = require('../../../utils/cache');
const swipe = require('../../../utils/swipe');
const tenantDisplay = require('../../../utils/tenant-display');
const VIEW_ROUTE = '/pages/user/progress/progress';
const S = CONFIG.REQUEST_STATUS;
const sections = ['current', 'history'];
const TOAST_WINDOW_MS = 3000;
const NETWORK_CODES = ['NETWORK_ERROR', 'ETIMEDOUT', 'TIMEOUT', 'ESOCKETTIMEDOUT'];
const blank = name => ({ name, list: [], loading: false, loaded: false, error: '', hasMore: false, nextCursor: null, invalidCursor: false, retryRefresh: false, empty: false });

function newReqId(prefix) {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ((prefix || 'pc') + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function stableActionId(page, slot, signature) {
  page._r8CancelKeys = page._r8CancelKeys || {};
  const previous = page._r8CancelKeys[slot];
  if (!previous || previous.signature !== signature) {
    page._r8CancelKeys[slot] = { signature: signature, id: newReqId('pc') };
  }
  return page._r8CancelKeys[slot].id;
}

/** 分 → 元文本（千分位、去尾零；与订单完成摘要 groupMoney 同口径）。 */
function groupedFromCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const abs = Math.abs(n);
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = String(abs % 100).padStart(2, '0').replace(/0+$/, '');
  return (n < 0 ? '−' : '') + whole + (frac ? '.' + frac : '');
}

function decorate(item) {
  const status = item.status;
  const confirmedDone = status === S.DONE && item.confirmed !== false;
  const stateClass = status === S.PENDING || (status === S.DONE && item.confirmed === false) ? 'jade-pending'
    : status === S.ACCEPTED ? 'jade-accepted' : status === S.DONE ? 'jade-confirmed' : 'jade-closed';
  // R-JV2-A04-01 读面投影：requestUnit 缺省 litre；旧行 requestedLitres=amount；null≠0（缺失不补 0）。
  const unit = item.requestUnit === 'yuan' ? 'yuan' : 'litre';
  const cents = Number(item.requestedAmountCents);
  const litres = Number(item.requestedLitres);
  const amountText = unit === 'yuan'
    ? (item.requestedAmountCents === null || item.requestedAmountCents === undefined || !Number.isFinite(cents)
      ? '' : '¥' + groupedFromCents(cents))
    : (item.requestedLitres === null || item.requestedLitres === undefined || !Number.isFinite(litres)
      ? '' : formatNumber(litres));
  const unitSuffix = amountText && unit === 'litre' ? ' 升' : '';
  // 独立券标识（不覆盖订单状态；cancelled/terminated 不猜券去向——快照只随确认事务更新）。
  const couponState = item.couponState === 'reserved' || item.couponState === 'redeemed' ? item.couponState : '';
  let couponTag = '';
  if (couponState === 'reserved' && (status === S.PENDING || status === S.ACCEPTED)) couponTag = '券已预留';
  else if (status === S.DONE && couponState === 'reserved') couponTag = '券待核销';
  else if (status === S.DONE && couponState === 'redeemed') couponTag = '券已核销';
  return Object.assign({}, item, { amountText: amountText, unitSuffix: unitSuffix, couponTag: couponTag, timeText: formatDateTime(item.created_at), dateText: formatDateTime(item.created_at).slice(0, 10),
    updatedText: formatDateTime(item.updated_at || item.created_at),
    statusText: confirmedDone ? '完成' : status === S.CANCELLED ? '取消'
      : Object.values(S).includes(status) ? orderStatusText(status, item.confirmed !== false) : '状态待刷新',
    canCancel: status === S.PENDING, stateClass,
    rowStateClass: confirmedDone || status === S.CANCELLED ? 'jade-state-plain' : stateClass });
}
function validPage(data, section, cursor) {
  return data && data.schemaVersion === 1 && data.section === section && Array.isArray(data.list)
    && data.list.length <= 20 && data.list.every(item => item && typeof item._id === 'string' && item._id
      && (section === 'current' ? [S.PENDING, S.ACCEPTED] : [S.DONE, S.CANCELLED, S.TERMINATED]).includes(item.status))
    && typeof data.hasMore === 'boolean' && (data.hasMore
      ? data.list.length > 0 && typeof data.nextCursor === 'string' && !!data.nextCursor && data.nextCursor !== cursor
      : data.nextCursor === null);
}
Page({
  data: { identityReady: false, navRole: '', navActive: 'progress', agentName: '', profileName: '', errorMessage: '',
    current: blank('current'), history: blank('history'), detailVisible: false, detailLoading: false, detailError: '', detail: null,
    detailId: '', cancelSubmitting: false },
  onLoad(options) {
    this._seq = { current: 0, history: 0, detail: 0 };
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Number(saved.scrollTop) || 0;
    this._unwatch = session.watchPage(this, () => this.clearIdentity());
    if (!this.refreshIdentity()) return;
    const work = [this.refreshSections()];
    if (options && typeof options.id === 'string' && options.id) work.push(this.openDetail(options.id));
    return Promise.all(work);
  },
  clearIdentity() {
    sections.concat('detail').forEach(key => { this.sequences()[key]++; });
    this.setData({ current: blank('current'), history: blank('history'), identityReady: false, navRole: '', agentName: '', profileName: '',
      detail: null, detailId: '', detailVisible: false, detailLoading: false, detailError: '', cancelSubmitting: false,
      errorMessage: '身份或归属已变化，请重新进入' });
  },
  sequences() { if (!this._seq) this._seq = { current: 0, history: 0, detail: 0 }; return this._seq; },
  refreshIdentity() {
    const ready = session.userReady();
    this.setData({ identityReady: ready, browseMode: session.isBrowsing(), navRole: ready || session.isBrowsing() ? 'user' : '', agentName: session.agentName(),
      profileName: ready && getApp().globalData.profile ? getApp().globalData.profile.nick_name || '' : '',
      errorMessage: ready ? '' : session.isBrowsing() ? '绑定后查看进度' : '请先确认用户身份后查看进展' });
    return ready;
  },
  onSessionReady() {
    if (!this.refreshIdentity()) return Promise.resolve(false);
    this.refreshAgentDisplay();
    return this.refreshSections();
  },
  onShow() {
    this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    this.refreshIdentity();
    this.refreshAgentDisplay();
    const debtReminder = typeof this.selectComponent === 'function' ? this.selectComponent('#debt-reminder') : null;
    if (debtReminder && session.userReady()) Promise.resolve(debtReminder.maybeShowDaily()).catch(() => null);
  },
  async refreshAgentDisplay() {
    const ticket = session.capture();
    const name = await tenantDisplay.resolve(session.agentName()).catch(function () { return session.agentName(); });
    if (!session.alive(this, ticket)) return;
    this.setData({ agentName: name || session.agentName() });
  },
  onReady() { session.restorePageScroll(this.pageScrollTop); },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  saveViewState() { session.write(VIEW_ROUTE, { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0) }); },
  onHide() { this.saveViewState(); },
  onUnload() { this.saveViewState(); this._unloaded = true; if (this._unwatch) this._unwatch(); },
  beforeLeave() { return Promise.resolve(!this.data.cancelSubmitting); },
  onTouchStart(e) { if (this.data.detailVisible) { this.swipeTracker = null; return; } this.swipeTracker = swipe.createTracker(); swipe.touchStart(this.swipeTracker, e); },
  onTouchEnd(e) { return swipe.navigate(this, swipe.touchEnd(this.swipeTracker, e, this.data.navActive)); },
  onEnter() {
    const target = session.isBrowsing() && session.authState().nextIdentity === 'owner' ? '/pages/account/activation/activation'
      : session.isBrowsing() ? '/pages/account/bind/bind' : '/pages/index/index';
    wx.redirectTo({ url: target });
  },
  onApply() { return swipe.navigate(this, { targetKey: 'fuel', url: CONFIG.NAV.items.fuel.url }); },
  actionToken() { this._actionSeq = (this._actionSeq || 0) + 1; this._actionFailToast = null; return 'act-' + this._actionSeq; },
  failText(err) {
    const code = err && err.code;
    if (code === 'INVALID_CURSOR') return '分页位置已失效，请下拉刷新';
    if (NETWORK_CODES.includes(code)) return '网络暂不可用，请稍后重试';
    return (err && err.message) || '加载失败，请下拉重试';
  },
  showFailToast(text, actionToken) {
    const now = Date.now();
    const last = this._lastFailToast;
    if (last && last.text === text && now - last.at < TOAST_WINDOW_MS) return;
    const scoped = this._actionFailToast;
    if (actionToken && scoped && scoped.token === actionToken && scoped.text === text) return;
    this._lastFailToast = { text, at: now };
    if (actionToken) this._actionFailToast = { token: actionToken, text };
    wx.showToast({ title: text, icon: 'none' });
  },
  refreshSections() { const token = this.actionToken(); return Promise.all(sections.map(key => this.loadSection(key, true, token))); },
  async onPullDownRefresh() { try { await this.refreshSections(); } finally { wx.stopPullDownRefresh(); } },
  onLoadMore(e) { return this.loadSection(e.currentTarget.dataset.section, false, this.actionToken()); },
  async loadSection(section, refresh, actionToken) {
    if (!sections.includes(section) || !session.userReady()) return;
    const old = this.data[section];
    if (!refresh && (old.loading || old.invalidCursor || (old.loaded && !old.hasMore && !old.error))) return;
    refresh = !!refresh || !!old.retryRefresh;
    const cursor = refresh || !old.loaded ? null : old.nextCursor;
    const ticket = session.capture();
    const seq = ++this.sequences()[section];
    this.setData({ [section + '.loading']: true, [section + '.error']: '', [section + '.invalidCursor']: false });
    try {
      const data = await call('oilRequest', { action: 'listMine', section, pageSize: 20, cursor });
      if (!session.alive(this, ticket) || seq !== this.sequences()[section]) return;
      if (!validPage(data, section, cursor)) throw new Error('进展数据格式异常，请重试或刷新');
      const seen = new Set();
      const list = (refresh ? [] : old.list).concat(data.list.map(decorate)).filter(item => {
        if (seen.has(item._id)) return false; seen.add(item._id); return true;
      });
      this.setData({ [section]: { name: section, list, loading: false, loaded: true, error: '', hasMore: data.hasMore,
        nextCursor: data.nextCursor, invalidCursor: false, retryRefresh: false, empty: list.length === 0 } });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this.sequences()[section]) return;
      if (err.code === 'FORBIDDEN') { session.updateSession({}); this.clearIdentity(); this.setData({ errorMessage: '没有查看权限，请重新确认身份' }); return; }
      const text = this.failText(err);
      this.setData({ [section + '.loading']: false, [section + '.error']: text,
        [section + '.invalidCursor']: err.code === 'INVALID_CURSOR', [section + '.retryRefresh']: !!refresh });
      this.showFailToast(text, actionToken);
    }
  },
  /** P-progress（A04）：详情→独立申报详情页；返回保留本页筛选与位置（页面实例在栈内）。 */
  onDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: '/pages/user/request-detail/request-detail?id=' + encodeURIComponent(id) });
  },
  async openDetail(id) {
    if (typeof id !== 'string' || !id || !session.userReady()) return;
    const ticket = session.capture();
    const seq = ++this.sequences().detail;
    this.setData({ detailVisible: true, detailLoading: true, detailError: '', detail: null, detailId: id });
    try {
      const data = await call('oilRequest', { action: 'list', requestId: id });
      if (!session.alive(this, ticket) || seq !== this.sequences().detail) return;
      if (!data.request || data.request._id !== id) throw new Error('未找到该申请，请刷新进展');
      const detail = decorate(data.request);
      detail.logs = (Array.isArray(detail.status_logs) ? detail.status_logs : []).map(log => ({
        text: orderStatusText(log.status, detail.confirmed !== false), timeText: formatDateTime(log.at), note: log.note || '' }));
      this.setData({ detail, detailLoading: false });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this.sequences().detail) return;
      if (err.code === 'FORBIDDEN') { session.updateSession({}); this.clearIdentity(); this.setData({ errorMessage: '没有查看权限，请重新确认身份' }); return; }
      this.setData({ detailLoading: false, detailError: err.code === 'NOT_FOUND' ? '申请不存在或已不可查看，请关闭后刷新进展' : err.message || '详情加载失败，请重试' });
    }
  },
  onRetryDetail() { return this.openDetail(this.data.detailId); },
  onCloseDetail() { if (this.data.cancelSubmitting) return; this.sequences().detail++; this.setData({ detailVisible: false, detail: null, detailId: '', detailLoading: false, detailError: '' }); },
  stopTouch() {},
  async onCancel(e) {
    const id = e.currentTarget.dataset.id;
    const row = [this.data.detail].concat(this.data.current.list).find(item => item && item._id === id);
    if (!row || row.status !== S.PENDING || this.data.cancelSubmitting || !session.userReady()) return;
    const ticket = session.capture();
    this.setData({ cancelSubmitting: true });
    try {
      const result = await wx.showModal({ title: '撤销申报', content: '确认取消这条尚未被接单的申请？', confirmText: '确认撤销' });
      if (!result.confirm || !session.alive(this, ticket)) return;
      const expectedVersion = Number(row.version) || 1;
      const clientRequestId = stableActionId(this, id, [id, S.CANCELLED, expectedVersion].join('|'));
      await call('oilRequest', {
        action: 'updateStatus',
        requestId: id,
        status: S.CANCELLED,
        expectedVersion: expectedVersion,
        clientRequestId: clientRequestId,
      }, { loading: true });
      if (this._r8CancelKeys) delete this._r8CancelKeys[id];
      if (!session.alive(this, ticket)) return;
      ['request', 'progress', 'summary', 'ledger'].forEach(cache.markDirty);
      wx.showToast({ title: '已撤销', icon: 'success' });
      if (this.data.detailId === id) { this.sequences().detail++; this.setData({ detailVisible: false, detail: null, detailId: '', detailLoading: false }); }
      await this.refreshSections();
    } catch (err) {
      if (session.alive(this, ticket)) { toastError(err); if (['INVALID_PARAM', 'NOT_FOUND'].includes(err.code)) await this.refreshSections(); }
    } finally { if (session.alive(this, ticket)) this.setData({ cancelSubmitting: false }); }
  },
});
