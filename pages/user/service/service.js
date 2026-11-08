/** UI-03：有意留空；不请求服务目录或宣传接口。 */
const session = require('../../../utils/session-state');
const swipe = require('../../../utils/swipe');
const VIEW_ROUTE = '/pages/user/service/service';

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: { loading: false, list: [], hasMore: false, identityReady: false, navRole: '', navActive: 'about', agentName: '', errorMessage: '' },
  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Number(saved.scrollTop) || 0;
    this._unwatch = session.watchPage(this, () => this.refreshIdentity());
    this.refreshIdentity();
  },
  refreshIdentity() {
    const ready = session.userReady();
    this.setData({ identityReady: ready, browseMode: session.isBrowsing(), navRole: ready || session.isBrowsing() ? 'user' : '', agentName: session.agentName(),
      errorMessage: ready ? '' : session.isBrowsing() ? '' : '请先确认用户身份', loading: false, list: [], hasMore: false });
  },
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });  this.refreshIdentity(); },
  onReady() { session.restorePageScroll(this.pageScrollTop); },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  saveViewState() { session.write(VIEW_ROUTE, { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0) }); },
  onHide() { this.saveViewState(); },
  onUnload() { this.saveViewState(); this._unloaded = true; if (this._unwatch) this._unwatch(); },
  onTouchStart(e) { this.swipeTracker = swipe.createTracker(); swipe.touchStart(this.swipeTracker, e); },
  onTouchEnd(e) { return swipe.navigate(this, swipe.touchEnd(this.swipeTracker, e, this.data.navActive)); },
  onEnter() { wx.redirectTo({ url: session.isBrowsing() ? '/pages/account/bind/bind' : '/pages/index/index' }); },
  loadList() { this.refreshIdentity(); },
  onLoadMore() {},
});
