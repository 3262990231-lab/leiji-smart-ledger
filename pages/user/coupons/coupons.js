/**
 * P-wallet / P-choose-voucher：我的代金券（wallet）与选券（mode=choose）。
 * JADE-V2-A04；接口 coupon.listMine（usable/reserved/all，仅本人，四态）；
 * 不裸核销、不本地改面额；选择不立即预留，只有 fuel 提交成功才显示预留（CPN-05）。
 */
'use strict';

const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const tenantDisplay = require('../../../utils/tenant-display');

const STATE_TEXT = { available: '可用', reserved: '已预留', redeemed: '已核销', expired: '已过期' };

function pad2(n) { return String(n).padStart(2, '0'); }

/** 分 → 元：整数分定点转换，小数位非 0 才带两位（5000→'50'，3333→'33.33'）。 */
function fmtFace(cents) {
  const n = Math.round(Number(cents) || 0);
  const whole = Math.floor(n / 100);
  const frac = n % 100;
  return frac ? whole + '.' + pad2(frac) : String(whole);
}

/** validUntilExclusive（下一日 00:00）→ 显示用的结束日（含），不做减秒猜测。 */
function validUntilText(iso) {
  const t = Date.parse(String(iso || ''));
  if (!Number.isFinite(t)) return '';
  const d = new Date(t - 1);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: {
    mode: 'wallet',
    amountCents: 0,
    amountText: '',
    identityReady: false,
    errorMessage: '',
    status: 'usable',
    list: [],
    showEmpty: false,
    loading: true,
    failed: false,
    hasMore: false,
    nextCursor: null,
    selectedId: '',
    tabOn: { usable: true, reserved: false, all: false },
    loadingMore: false,
    agentName: '',
  },

  onLoad(options) {
    const mode = options && options.mode === 'choose' ? 'choose' : 'wallet';
    const amountCents = mode === 'choose' ? Math.max(0, Math.round(Number(options && options.amountCents) || 0)) : 0;
    this.setData({
      mode: mode,
      amountCents: amountCents,
      amountText: amountCents > 0 ? fmtFace(amountCents) : '',
      status: 'usable',
      tabOn: { usable: true, reserved: false, all: false },
      agentName: session.agentName(),
    });
    this._unwatch = session.watchPage(this, () => {
      this._seq = (this._seq || 0) + 1;
      this.setData({ identityReady: false, errorMessage: '', status: 'usable', list: [], selectedId: '',
        showEmpty: false, loading: true, failed: false, hasMore: false, nextCursor: null,
        tabOn: { usable: true, reserved: false, all: false }, loadingMore: false });
    });
    this.refreshIdentity();
    return this.load(true);
  },

  onSessionReady() {
    if (!this.refreshIdentity()) return Promise.resolve(false);
    this.refreshAgentDisplay();
    return this.load(true);
  },

  refreshIdentity() {
    const ready = session.userReady();
    this.setData({ identityReady: ready, errorMessage: ready ? '' : '请先确认用户身份后查看代金券' });
    return ready;
  },

  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });  this.refreshIdentity(); this.refreshAgentDisplay(); },
  async refreshAgentDisplay() {
    const ticket = session.capture();
    const name = await tenantDisplay.resolve(session.agentName()).catch(function () { return session.agentName(); });
    if (session.alive(this, ticket)) this.setData({ agentName: name || session.agentName() });
  },

  onUnload() { this._unloaded = true; if (this._unwatch) this._unwatch(); },

  beforeLeave() { return Promise.resolve(true); },

  onEnter() { wx.redirectTo({ url: '/pages/index/index' }); },

  onTab(e) {
    const status = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.status) || '');
    if (['usable', 'reserved', 'all'].indexOf(status) === -1 || status === this.data.status) return;
    this.setData({
      status: status, list: [], selectedId: '',
      tabOn: { usable: status === 'usable', reserved: status === 'reserved', all: status === 'all' },
    });
    return this.load(true);
  },

  onRetry() { return this.load(true); },

  onPullDownRefresh() {
    const self = this;
    return this.load(true).finally(function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    });
  },

  onLoadMore(e) { return this.load(false); },

  async load(refresh) {
    if (!session.userReady()) { this.refreshIdentity(); return; }
    const ticket = session.capture();
    this._seq = (this._seq || 0) + 1;
    const seq = this._seq;
    const cursor = refresh ? null : this.data.nextCursor;
    this.setData(refresh ? { loading: true, failed: false, errorMessage: '' } : { loadingMore: true, failed: false });
    try {
      const data = await call('coupon', {
        action: 'listMine',
        schemaVersion: 2,
        contextToken: session.authState().contextToken,
        status: this.data.status,
        limit: 20,
        cursor: cursor,
      });
      if (!session.alive(this, ticket) || seq !== this._seq) return;
      if (!data || !Array.isArray(data.items) || !Number.isFinite(Number(data.total))
        || !(data.nextCursor === null || typeof data.nextCursor === 'string')
        || data.items.some(function (item) {
          return !item || typeof item.couponId !== 'string' || !item.couponId
            || !Number.isInteger(Number(item.faceValueCents)) || Number(item.faceValueCents) <= 0
            || ['available', 'reserved', 'redeemed', 'expired'].indexOf(String(item.state)) === -1;
        })) {
        throw new Error('代金券数据格式异常，请重试');
      }
      const self = this;
      const page = data.items.map(function (item) { return self.decorate(item); });
      const list = (refresh ? [] : this.data.list).concat(page);
      this.setData({
        list: list,
        loading: false,
        loadingMore: false,
        failed: false,
        showEmpty: list.length === 0,
        hasMore: data.nextCursor !== null,
        nextCursor: data.nextCursor,
      });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._seq) return;
      if (err && err.code === 'FORBIDDEN') { session.updateSession({}); this.refreshIdentity(); return; }
      this.setData({ loading: false, loadingMore: false, failed: true, errorMessage: (err && err.message) || '代金券加载失败，请重试' });
    }
  },

  /** 四态渲染 + choose 模式可用性判定与原因（只用服务端字段，不本地改面额）。 */
  decorate(item) {
    const state = String(item.state);
    const face = Number(item.faceValueCents) || 0;
    const usable = state === 'available' && (this.data.amountCents <= 0 || face <= this.data.amountCents);
    let reason = '';
    if (this.data.mode === 'choose' && !usable) {
      if (state !== 'available') reason = STATE_TEXT[state] + '，不可选';
      else if (this.data.amountCents > 0 && face > this.data.amountCents) reason = '面额超过本单金额，不可用';
    }
    const remain = this.data.mode === 'choose' && usable && this.data.amountCents > 0
      ? this.data.amountCents - face : 0;
    return {
      couponId: String(item.couponId),
      faceValueCents: face,
      faceText: '¥' + fmtFace(face),
      stateText: STATE_TEXT[state] || state,
      stateClass: state === 'available' ? 'jade-coupon-card--on' : 'jade-coupon-card--off',
      validText: validUntilText(item.validUntilExclusive),
      reservedOrderId: item.reservedOrderId ? String(item.reservedOrderId) : '',
      reserved: state === 'reserved' && !!item.reservedOrderId,
      usable: usable,
      reason: reason,
      remainText: remain > 0 ? '本单余 ' + fmtFace(remain) + ' 元需实收或欠款，整张抵扣不找零' : '',
    };
  },

  onPick(e) {
    if (this.data.mode !== 'choose') return;
    const id = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    const row = this.data.list.filter(function (item) { return item.couponId === id; })[0];
    if (!row || !row.usable) return;
    this.setData({ selectedId: this.data.selectedId === id ? '' : id });
  },

  onViewOrder(e) {
    const orderId = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.order) || '');
    if (!orderId) return;
    wx.navigateTo({ url: '/pages/user/progress/progress?id=' + encodeURIComponent(orderId) });
  },

  applyChoice(choice) {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
    const prev = pages.length >= 2 ? pages[pages.length - 2] : null;
    if (prev && typeof prev.setCouponSelection === 'function') {
      prev.setCouponSelection(choice);
      wx.navigateBack({ delta: 1 });
      return true;
    }
    wx.redirectTo({ url: '/pages/user/request/request' });
    return false;
  },

  onConfirmChoose() {
    const id = this.data.selectedId;
    if (!id) { wx.showToast({ title: '请先选择一张券', icon: 'none' }); return; }
    const row = this.data.list.filter(function (item) { return item.couponId === id; })[0];
    if (!row) return;
    this.applyChoice({ couponId: row.couponId, faceValueCents: row.faceValueCents, faceText: row.faceText });
  },

  onUseNone() { this.applyChoice(null); },
});
