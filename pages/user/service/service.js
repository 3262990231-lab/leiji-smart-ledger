/** UI-03：有意留空；不请求服务目录或宣传接口。 */
const session = require('../../../utils/session-state');
const swipe = require('../../../utils/swipe');
const VIEW_ROUTE = '/pages/user/service/service';
const { call } = require('../../../utils/cloud');
const { formatNumber } = require('../../../utils/format');

function moneyText(cents) {
  if (!Number.isSafeInteger(Number(cents)) || Number(cents) < 0) return '—';
  return '¥' + formatNumber(Number(cents) / 100);
}

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: {
    loading: false, list: [], hasMore: false, identityReady: false, navRole: '', navActive: 'about',
    agentName: '', errorMessage: '', summaryLoading: false, summaryFailed: false, summaryError: '',
    agentContactText: '绑定后显示', totalConsumptionText: '绑定后查看',
    paidIncludingCouponText: '绑定后查看', outstandingText: '绑定后查看',
  },
  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Number(saved.scrollTop) || 0;
    this._unwatch = session.watchPage(this, () => this.refreshIdentity());
    this.refreshIdentity();
  },
  refreshIdentity() {
    const ready = session.userReady();
    this.setData({ identityReady: ready, browseMode: session.isBrowsing(), navRole: ready || session.isBrowsing() ? 'user' : '', agentName: session.agentName(),
      errorMessage: ready ? '' : session.isBrowsing() ? '' : '请先确认用户身份', loading: false, list: [], hasMore: false,
      ...(ready ? {} : {
        summaryLoading: false, summaryFailed: false, summaryError: '', agentContactText: '绑定后显示',
        totalConsumptionText: '绑定后查看', paidIncludingCouponText: '绑定后查看', outstandingText: '绑定后查看',
      }) });
    if (ready) return this.loadSummary();
    return null;
  },
  onShow() {
    this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    this.refreshIdentity();
    const debtReminder = typeof this.selectComponent === 'function' ? this.selectComponent('#debt-reminder') : null;
    if (debtReminder && session.userReady()) Promise.resolve(debtReminder.maybeShowDaily()).catch(() => null);
  },
  onReady() { session.restorePageScroll(this.pageScrollTop); },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  saveViewState() { session.write(VIEW_ROUTE, { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0) }); },
  onHide() { this.saveViewState(); },
  onUnload() { this.saveViewState(); this._unloaded = true; if (this._unwatch) this._unwatch(); },
  onTouchStart(e) { this.swipeTracker = swipe.createTracker(); swipe.touchStart(this.swipeTracker, e); },
  onTouchEnd(e) { return swipe.navigate(this, swipe.touchEnd(this.swipeTracker, e, this.data.navActive)); },
  onEnter() {
    const target = session.isBrowsing() && session.authState().nextIdentity === 'owner' ? '/pages/account/activation/activation'
      : session.isBrowsing() ? '/pages/account/bind/bind' : '/pages/index/index';
    wx.redirectTo({ url: target });
  },
  loadList() { this.refreshIdentity(); },
  onLoadMore() {},
  onRetrySummary() { return this.loadSummary(); },
  async loadSummary() {
    if (!session.userReady() || this.data.summaryLoading) return;
    const ticket = session.capture();
    const auth = session.authState();
    this.setData({ summaryLoading: true, summaryFailed: false, summaryError: '' });
    try {
      const results = await Promise.all([
        call('tenantSettings', { action: 'get', schemaVersion: 2, contextToken: auth.contextToken }),
        call('oilRecord', { action: 'mySummary', schemaVersion: 2, contextToken: auth.contextToken }),
      ]);
      if (!session.alive(this, ticket)) return;
      const settings = results[0] || {};
      const summary = results[1] || {};
      const safeCents = value => Number.isSafeInteger(Number(value)) && Number(value) >= 0
        ? Number(value) : null;
      const total = safeCents(summary.totalConsumptionCents);
      const paid = safeCents(summary.paidIncludingCouponCents);
      const outstanding = safeCents(summary.outstandingCents);
      if (summary.contractRevision !== '2.2' || total === null || paid === null || outstanding === null) {
        throw new Error('累计账务响应不完整，请重试');
      }
      const resolvedAgentName = session.usableAgentName(settings.tenantDisplayName) || session.agentName() || '';
      if (resolvedAgentName) session.setAgentDisplayName(resolvedAgentName);
      this.setData({
        summaryLoading: false,
        summaryFailed: false,
        agentName: resolvedAgentName,
        agentContactText: typeof settings.agentContactText === 'string' && settings.agentContactText.trim()
          ? settings.agentContactText.trim() : '未设置',
        totalConsumptionText: moneyText(total),
        paidIncludingCouponText: moneyText(paid),
        outstandingText: moneyText(outstanding),
      });
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      this.setData({
        summaryLoading: false,
        summaryFailed: true,
        summaryError: err && err.message || '累计账务暂时无法读取',
        agentContactText: '—',
        totalConsumptionText: '—',
        paidIncludingCouponText: '—',
        outstandingText: '—',
      });
    }
  },
});
