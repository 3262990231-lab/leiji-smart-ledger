/** UI-04/13/14：个人提醒、个人加油记录与归属。不是订单或收入录入。 */
const { call, toastError } = require('../../../utils/cloud');
const { formatDateTime, formatNumber } = require('../../../utils/format');
const CONFIG = require('../../../utils/config');
const swipe = require('../../../utils/swipe');
const cache = require('../../../utils/cache');
const session = require('../../../utils/session-state');
const invite = require('../../../utils/invite');
const VIEW_ROUTE = '/pages/user/home/home';
const formOf = () => ({ amount: '', remain: '', remark: '' });
const emptyChangeCode = () => ({ checked: false, valid: false, reason: '', code: '', tenantName: '' });
function codeErrorTextOf(reason) {
  if (reason === 'EXPIRED') return '这个码已过期，请找代理要新码';
  if (reason === 'NOT_FOUND') return '没有这个码，请核对后重填';
  return '这个码现在不能用，请核对后重填';
}
function moneyText(item) {
  const parts = [];
  if (Number(item.paid_amount) > 0) parts.push('收 ' + formatNumber(item.paid_amount) + ' 元');
  if (Number(item.debt_amount) > 0) parts.push('欠 ' + formatNumber(item.debt_amount) + ' 元');
  return parts.join(' · ');
}

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: { loading: true, identityReady: false, errorMessage: '', recordError: '', attributionError: '',
    shouldRemind: false, remainPercent: null, warnPercent: CONFIG.oil.warnPercent, latestText: '', debtText: '',
    list: [], recordState: 'loading', historyExpanded: false, showForm: false, form: formOf(), submitting: false, navRole: '', navActive: 'home',
    agentName: '', profileName: '', profileAddress: '', profileExpanded: false, keyboardHeight: 0, tenantText: '', changeState: '', pendingToText: '',
    changeForm: { show: false, code: '' }, changeSubmitting: false, recordMoreOpen: true,
    changeResolved: emptyChangeCode(), changeResolving: false, changeErrorText: '', couponText: '' },
  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Number(saved.scrollTop) || 0;
    this.setData({ profileExpanded: !!saved.profileExpanded, historyExpanded: !!saved.historyExpanded });
    this._unwatch = session.watchPage(this, () => {
      this._recordSeq = (this._recordSeq || 0) + 1;
      this._attrSeq = (this._attrSeq || 0) + 1;
      this.setData({ identityReady: false, loading: false, recordState: 'unavailable', historyExpanded: false, navRole: '', list: [], form: formOf(), showForm: false,
        agentName: '', tenantText: '', profileName: '', profileAddress: '', debtText: '', latestText: '',
        remainPercent: null, shouldRemind: false, changeState: '', pendingToText: '', profileExpanded: false, keyboardHeight: 0,
        changeForm: { show: false, code: '' }, submitting: false, changeSubmitting: false, recordMoreOpen: true,
        changeResolved: emptyChangeCode(), changeResolving: false, changeErrorText: '',
        couponText: '',
        recordError: '', attributionError: '', errorMessage: '身份或归属已变化，请重新进入' });
    });
    this.refreshIdentity();
    return this.hydrateAndMaybeFetch();
  },
  refreshIdentity() {
    const ready = session.userReady();
    const g = getApp().globalData;
    this.setData({ identityReady: ready, browseMode: session.isBrowsing(), navRole: ready || session.isBrowsing() ? 'user' : '', agentName: session.agentName(),
      profileName: ready && g.profile ? g.profile.nick_name || '' : '',
      profileAddress: ready && g.profile ? g.profile.shop_address || '' : '',
      errorMessage: ready ? '' : session.isBrowsing() ? '绑定后查看业务记录' : '请先确认用户身份后查看个人记录' });
    return ready;
  },
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    this.refreshIdentity();
    if (this.firstShow === undefined) { this.firstShow = false; return Promise.all([this.refreshAttribution(), this.loadCoupons()]); }
    return Promise.all([this.refreshAttribution(), this.hydrateAndMaybeFetch(), this.loadCoupons()]);
  },
  onReady() { session.restorePageScroll(this.pageScrollTop); },
  async onPullDownRefresh() {
    try { await Promise.all([this.loadRecords(), this.refreshAttribution(), this.loadCoupons()]); } finally { wx.stopPullDownRefresh(); }
  },
  hydrateAndMaybeFetch() {
    if (!session.userReady()) { this.setData({ loading: false, recordState: 'unavailable' }); return; }
    const entry = cache.read('home');
    if (entry) this.setData(Object.assign({}, entry.data, { loading: false,
      recordState: this.data.recordError ? 'error' : entry.data.list && entry.data.list.length ? 'ready' : 'empty' }));
    return cache.shouldFetch('home') ? this.loadRecords() : session.restorePageScroll(this.pageScrollTop);
  },
  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  saveViewState() { session.write(VIEW_ROUTE, { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0), profileExpanded: this.data.profileExpanded, historyExpanded: this.data.historyExpanded }); },
  onToggleProfile() { this.setData({ profileExpanded: !this.data.profileExpanded }); },
  onToggleHistory() { if (session.requireBinding()) return; this.setData({ historyExpanded: !this.data.historyExpanded }); },
  onToggleRecordMore() { if (!this.data.submitting) this.setData({ recordMoreOpen: !this.data.recordMoreOpen }); },
  onKeyboardHeight(e) { this.setData({ keyboardHeight: Math.max(0, Number(e.detail.height) || 0) }); },
  onHide() { this.saveViewState(); },
  onUnload() { this.saveViewState(); this._unloaded = true; if (this._unwatch) this._unwatch(); },
  beforeLeave() {
    return session.confirmLeave(this, Object.values(this.data.form).some(v => String(v).trim()) || !!this.data.changeForm.code,
      this.data.submitting || this.data.changeSubmitting);
  },
  onTouchStart(e) {
    if (this.data.showForm || this.data.changeForm.show) { this.swipeTracker = null; return; }
    this.swipeTracker = swipe.createTracker(); swipe.touchStart(this.swipeTracker, e);
  },
  onTouchEnd(e) { return swipe.navigate(this, swipe.touchEnd(this.swipeTracker, e, this.data.navActive)); },
  onOpenProfile() { wx.navigateTo({ url: '/pages/common/profile/profile' }); },
  onOpenContact() { wx.navigateTo({ url: '/pages/common/contact/contact' }); },
  onEnter() { wx.redirectTo({ url: session.isBrowsing() ? '/pages/account/bind/bind' : '/pages/index/index' }); },

  /** 「我的代金券」入口（VIS-16：入口在历史记录下；可用券 0/1/多张分态）。 */
  async loadCoupons() {
    if (!session.userReady()) return;
    const ticket = session.capture();
    const seq = this._couponSeq = (this._couponSeq || 0) + 1;
    try {
      const data = await call('coupon', { action: 'listMine', status: 'usable', limit: 1, cursor: null });
      if (!session.alive(this, ticket) || seq !== this._couponSeq) return;
      if (!data || !Number.isFinite(Number(data.total))) throw new Error('代金券数量格式异常');
      const total = Number(data.total);
      this.setData({ couponText: total === 0 ? '暂无可用券' : '可用 ' + total + ' 张' });
    } catch (err) {
      if (session.alive(this, ticket) && seq === this._couponSeq) this.setData({ couponText: '点击查看' });
    }
  },

  onOpenCoupons() {
    if (session.requireBinding()) return;
    if (!session.userReady()) { this.refreshIdentity(); return; }
    wx.navigateTo({ url: '/pages/user/coupons/coupons' });
  },

  /** 设置入口（page-catalog P-mine：设置→manager-mine）；只加入口，不改本页既有逻辑。 */
  onOpenSettings() {
    if (!session.userReady()) { this.refreshIdentity(); return; }
    wx.navigateTo({ url: '/pages/common/mine/mine' });
  },

  async loadRecords() {
    if (!session.userReady()) return;
    const ticket = session.capture();
    const seq = this._recordSeq = (this._recordSeq || 0) + 1;
    this.setData({ loading: true, recordState: 'loading', recordError: '' });
    try {
      const data = await call('oilRecord', { action: 'list' });
      if (!session.alive(this, ticket) || seq !== this._recordSeq) return;
      if (!Array.isArray(data.list)) throw new Error('个人记录格式异常，请重试');
      const view = { loading: false, recordState: data.list.length ? 'ready' : 'empty', shouldRemind: !!data.shouldRemind,
        remainPercent: data.remainPercent === undefined ? null : data.remainPercent,
        warnPercent: data.warnPercent || CONFIG.oil.warnPercent, latestText: data.latest ? formatDateTime(data.latest.recorded_at).slice(0, 10) : '',
        debtText: Number(data.totalDebt) > 0 ? formatNumber(data.totalDebt) : '',
        list: data.list.map(item => ({ _id: item._id, amountText: formatNumber(item.amount),
          remainText: item.remain === null || item.remain === undefined ? '-' : formatNumber(item.remain),
          timeText: formatDateTime(item.recorded_at).slice(0, 10), moneyText: moneyText(item) })) };
      this.setData(view); cache.write('home', view, ticket); cache.clearDirty('home');
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._recordSeq) return;
      if (err.code === 'FORBIDDEN') { session.updateSession({}); return; }
      this.setData({ loading: false, recordState: 'error', recordError: err.message || '记录加载失败，请重试' }); toastError(err);
    }
  },
  async onToggleForm() {
    if (session.requireBinding()) return;
    if (!this.data.showForm) { if (session.userReady()) this.setData({ showForm: true }); return; }
    if (!await session.confirmLeave(this, Object.values(this.data.form).some(v => String(v).trim()), this.data.submitting)) return;
    this.setData({ showForm: false, form: formOf(), keyboardHeight: 0 });
  },
  onOpenServices() { return swipe.navigate(this, { targetKey: 'about', url: '/pages/user/service/service' }); },
  onOpenRequest() { return swipe.navigate(this, { targetKey: 'fuel', url: '/pages/user/request/request' }); },
  async refreshAttribution() {
    if (!session.userReady()) return;
    const ticket = session.capture();
    const seq = this._attrSeq = (this._attrSeq || 0) + 1;
    try {
      const data = await call('login', { action: 'login' });
      if (!session.alive(this, ticket) || seq !== this._attrSeq) return;
      if (!data || !data.isRegistered) { session.updateSession({}); return; }
      const identity = session.updateSession(data);
      if (!identity || identity.role !== CONFIG.ROLE.USER) { this.refreshIdentity(); return; }
      // 作用域变化会同步清空旧内容；新内容只来自这次服务端身份，重新拉新租户个人记录。
      this.refreshIdentity();
      const req = data.profile && data.profile.tenant_change_request || {};
      const pending = req.status === 'pending';
      this.setData({ tenantText: session.agentName(), agentName: session.agentName(),
        changeState: pending ? 'pending' : '', attributionError: '',
        pendingToText: pending ? (CONFIG.TENANT.names[req.to_tenant_id] || '目标代理') : '' });
      if (!session.isCurrent(ticket)) await this.loadRecords();
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._attrSeq) return;
      if (err.code === 'FORBIDDEN') { session.updateSession({}); return; }
      this.setData({ attributionError: '归属未能刷新，请重试' });
    }
  },
  async onToggleChangeForm() {
    if (!this.data.changeForm.show) { if (session.userReady()) this.setData({ 'changeForm.show': true }); return; }
    if (!await session.confirmLeave(this, !!this.data.changeForm.code, this.data.changeSubmitting)) return;
    this.setData({ changeForm: { show: false, code: '' }, keyboardHeight: 0 });
  },
  onChangeCodeInput(e) {
    if (this.data.changeSubmitting) return null;
    this._changeResolveSeq = (this._changeResolveSeq || 0) + 1;
    const raw = String(e.detail.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, invite.CODE_MAX);
    this.setData({ 'changeForm.code': raw, changeResolved: emptyChangeCode(), changeErrorText: '', changeResolving: false });
    if (raw.length === invite.CODE_MAX) return this.resolveChangeCode(raw);
    return null;
  },
  async resolveChangeCode(code) {
    if (!session.userReady()) return null;
    const ticket = session.capture();
    const seq = this._changeResolveSeq = (this._changeResolveSeq || 0) + 1;
    this.setData({ changeResolving: true });
    try {
      const data = await call('agentCode', { action: 'resolve', code });
      if (!session.alive(this, ticket) || seq !== this._changeResolveSeq || this.data.changeForm.code !== code) return null;
      const resolved = { checked: true, valid: !!data.valid, reason: data.reason || '', code: data.code || code, tenantName: data.tenantName || '' };
      this.setData({ changeResolved: resolved, changeErrorText: resolved.valid ? '' : codeErrorTextOf(resolved.reason) });
      return resolved;
    } catch (err) {
      if (session.alive(this, ticket) && seq === this._changeResolveSeq) {
        this.setData({ changeResolved: emptyChangeCode(), changeErrorText: '核对失败，请重新输入或扫码重试' }); toastError(err);
      }
      return null;
    } finally { if (session.alive(this, ticket) && seq === this._changeResolveSeq) this.setData({ changeResolving: false }); }
  },
  onScanChangeCode() {
    if (this.data.changeSubmitting || !session.userReady()) return;
    if (typeof wx.scanCode !== 'function') { wx.showToast({ title: '当前环境不支持扫码，请手动输入', icon: 'none' }); return; }
    const ticket = session.capture();
    wx.scanCode({ onlyFromCamera: false, scanType: ['qrCode', 'barCode'], success: res => {
      if (!session.alive(this, ticket)) return;
      const code = invite.parseAgentCode(res && (res.path || res.result) || '');
      if (!code) { wx.showToast({ title: '没认出代理码，请手动输入', icon: 'none' }); return; }
      this.onChangeCodeInput({ detail: { value: code } });
    }, fail: () => {} });
  },
  async onSubmitChange() {
    if (this.data.changeSubmitting || this.data.submitting) return;
    const code = invite.normalizeCode(this.data.changeForm.code);
    if (!invite.isAgentCode(code)) { wx.showToast({ title: '请先填 6 位代理码', icon: 'none' }); return; }
    if (!session.userReady()) return;
    const ticket = session.capture();
    this.setData({ changeSubmitting: true });
    try {
      let resolved = this.data.changeResolved;
      if (!resolved.checked || !resolved.valid || resolved.code !== code) resolved = await this.resolveChangeCode(code);
      if (!session.alive(this, ticket)) return;
      if (!resolved || !resolved.valid) { wx.showToast({ title: codeErrorTextOf(resolved && resolved.reason), icon: 'none' }); return; }
      const data = await call('agentCode', { action: 'requestChange', code }, { loading: true, loadingText: '提交中' });
      if (!session.alive(this, ticket)) return;
      wx.showToast({ title: '已提交，等对方接受', icon: 'success' });
      this.setData({ changeForm: { show: false, code: '' }, changeResolved: emptyChangeCode(), changeErrorText: '', changeState: 'pending',
        pendingToText: CONFIG.TENANT.names[data.toTenantId] || data.toTenantName || '目标代理' });
      cache.markDirty('home');
    } catch (err) { if (session.alive(this, ticket)) toastError(err); }
    finally { if (session.alive(this, ticket)) this.setData({ changeSubmitting: false }); }
  },
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    if (!this.data.submitting && ['amount', 'remain', 'remark'].includes(field)) this.setData({ ['form.' + field]: e.detail.value });
  },
  async onSubmitRecord() {
    if (session.requireBinding()) return;
    if (this.data.submitting || this.data.changeSubmitting) return;
    const form = Object.assign({}, this.data.form);
    const amount = Number(form.amount);
    const remain = form.remain === '' ? null : Number(form.remain);
    if (!Number.isFinite(amount) || !(amount > 0)) { wx.showToast({ title: '请填写本次加油量', icon: 'none' }); return; }
    if (remain !== null && (!Number.isFinite(remain) || remain < 0)) { wx.showToast({ title: '余量应为非负数', icon: 'none' }); return; }
    if (!this.data.identityReady || !session.userReady()) { wx.showToast({ title: '请先确认用户身份', icon: 'none' }); return; }
    const ticket = session.capture();
    this.setData({ submitting: true });
    try {
      await call('oilRecord', { action: 'add', amount, remain, remark: form.remark }, { loading: true, loadingText: '保存中' });
      if (!session.alive(this, ticket)) return;
      this.setData({ form: formOf(), showForm: false, keyboardHeight: 0 });
      wx.showToast({ title: '已记录', icon: 'success' });
      ['home', 'summary', 'ledger'].forEach(cache.markDirty);
      await this.loadRecords();
    } catch (err) { if (session.alive(this, ticket)) toastError(err); }
    finally { if (session.alive(this, ticket)) this.setData({ submitting: false }); }
  },
  stopTouch() {},
});
