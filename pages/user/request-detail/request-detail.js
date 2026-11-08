/**
 * P-request-detail：申报详情（user；progress / mine 进入）。
 * JADE-V2-A04。接口：oilRequest.list（旧单条读）+ oilRequest.updateStatus
 * （schemaVersion:2 分流 V2 处理器，本人待接取消与券释放同一事务）。
 *
 * 接口缺口（按任务书 §10 已报 X，待裁定）：旧读链未下发 V2 字段
 * （requestUnit / requestedAmountCents / requestedLitres / couponId / couponState / version），
 * 本页对缺失字段**如实不渲染、不伪造**；数量行仅在旧升数据存在时显示。
 */
'use strict';

const { call } = require('../../../utils/cloud');
const { formatDateTime, formatNumber } = require('../../../utils/format');
const { orderStatusText } = require('../../../utils/status');
const CONFIG = require('../../../utils/config');
const session = require('../../../utils/session-state');
const cache = require('../../../utils/cache');

const VIEW_ROUTE = '/pages/user/request-detail/request-detail';

/** 分 → 元文本（千分位、去尾零；与订单完成摘要 groupMoney 同口径）。 */
function groupedFromCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const abs = Math.abs(n);
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = String(abs % 100).padStart(2, '0').replace(/0+$/, '');
  return (n < 0 ? '−' : '') + whole + (frac ? '.' + frac : '');
}

function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('rd' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: {
    id: '',
    identityReady: false,
    loading: true,
    failed: false,
    errorMessage: '',
    req: null,
    canCancel: false,
    cancelSubmitting: false,
    agentName: '',
  },

  onLoad(options) {
    const id = options && options.id ? String(options.id) : '';
    this.setData({ id: id, agentName: session.agentName() });
    this.refreshIdentity();
    if (!id) {
      this.setData({ loading: false, failed: true, errorMessage: '缺少申报标识' });
      return;
    }
    return this.load();
  },

  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });  this.refreshIdentity(); },

  beforeLeave() { return Promise.resolve(!this.data.cancelSubmitting); },

  refreshIdentity() {
    const ready = session.userReady();
    this.setData({ identityReady: ready, errorMessage: ready ? '' : '请先确认用户身份后查看申报详情' });
    return ready;
  },

  onEnter() { wx.redirectTo({ url: '/pages/index/index' }); },

  onRetry() { return this.load(); },

  async load() {
    if (!session.userReady()) { this.refreshIdentity(); return; }
    const ticket = session.capture();
    this._seq = (this._seq || 0) + 1;
    const seq = this._seq;
    this.setData({ loading: true, failed: false });
    try {
      const data = await call('oilRequest', { action: 'list', requestId: this.data.id });
      if (!session.alive(this, ticket) || seq !== this._seq) return;
      const raw = data && data.request;
      if (!raw || raw._id !== this.data.id) throw new Error('未找到该申报，请返回刷新进展');
      const confirmedDone = raw.status === CONFIG.REQUEST_STATUS.DONE && raw.confirmed !== false;
      // R-JV2-A04-01 读面投影：requestUnit 缺省 litre；旧行 requestedLitres=amount；null≠0。
      const unit = raw.requestUnit === 'yuan' ? 'yuan' : 'litre';
      const cents = Number(raw.requestedAmountCents);
      const litres = Number(raw.requestedLitres);
      const quantityText = unit === 'yuan'
        ? (raw.requestedAmountCents === null || raw.requestedAmountCents === undefined || !Number.isFinite(cents)
          ? '' : '¥' + groupedFromCents(cents))
        : (raw.requestedLitres === null || raw.requestedLitres === undefined || !Number.isFinite(litres)
          ? '' : formatNumber(litres) + ' 升');
      const couponState = raw.couponState === 'reserved' || raw.couponState === 'redeemed' ? raw.couponState : '';
      let couponText = '';
      if (couponState === 'reserved' && (raw.status === CONFIG.REQUEST_STATUS.PENDING || raw.status === CONFIG.REQUEST_STATUS.ACCEPTED)) {
        couponText = '电子券 · 已预留（面额以服务端核定为准）';
      } else if (raw.status === CONFIG.REQUEST_STATUS.DONE && couponState === 'reserved') {
        couponText = '电子券 · 待核销';
      } else if (raw.status === CONFIG.REQUEST_STATUS.DONE && couponState === 'redeemed') {
        couponText = '电子券 · 已核销';
      }
      this.setData({
        loading: false,
        failed: false,
        req: {
          id: raw._id,
          contactName: raw.contact_name || '',
          status: raw.status,
          statusText: confirmedDone ? '完成' : orderStatusText(raw.status, raw.confirmed !== false),
          confirmed: raw.confirmed !== false,
          quantityText: quantityText,
          couponText: couponText,
          expectAt: raw.expect_at || '',
          remark: raw.remark || '',
          handlerName: raw.handler_name || '',
          createdText: formatDateTime(raw.created_at),
          updatedText: formatDateTime(raw.updated_at || raw.created_at),
          hasTimeline: (Array.isArray(raw.status_logs) ? raw.status_logs.length : 0) > 0,
          timeline: (Array.isArray(raw.status_logs) ? raw.status_logs : []).map(function (log) {
            return {
              atText: formatDateTime(log.at),
              statusText: orderStatusText(log.status, raw.confirmed !== false),
              note: log.note || '',
            };
          }),
        },
        canCancel: raw.status === CONFIG.REQUEST_STATUS.PENDING,
      });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._seq) return;
      if (err && err.code === 'FORBIDDEN') { session.updateSession({}); this.refreshIdentity(); return; }
      this.setData({ loading: false, failed: true, canCancel: false, errorMessage: (err && err.message) || '申报详情加载失败，请重试' });
    }
  },

  async onCancel() {
    if (this.data.cancelSubmitting || !this.data.req || this.data.req.status !== CONFIG.REQUEST_STATUS.PENDING) return;
    const ticket = session.capture();
    const res = await wx.showModal({
      title: '撤销申报',
      content: '确认取消这条尚未被接单的申请？预留的代金券会同时释放。',
      confirmText: '确认撤销',
    });
    if (!res.confirm || !session.alive(this, ticket)) return;
    if (!this._cancelReqId) this._cancelReqId = newReqId();
    this.setData({ cancelSubmitting: true });
    try {
      const auth = (typeof getApp === 'function' && getApp().globalData && getApp().globalData.auth) || {};
      await call('oilRequest', {
        action: 'updateStatus',
        schemaVersion: 2,
        contextToken: auth.contextToken,
        requestId: this.data.id,
        status: CONFIG.REQUEST_STATUS.CANCELLED,
        note: '客户撤销',
        clientRequestId: this._cancelReqId,
      });
      if (!session.alive(this, ticket)) return;
      ['request', 'progress', 'summary', 'ledger'].forEach(cache.markDirty);
      wx.showToast({ title: '已撤销', icon: 'success' });
      this._cancelReqId = '';
      await this.load();
    } catch (err) {
      if (session.alive(this, ticket)) {
        wx.showToast({ title: (err && err.message) || '操作失败，请稍后重试', icon: 'none' });
        if (err && (err.code === 'INVALID_PARAM' || err.code === 'NOT_FOUND')) await this.load();
      }
    } finally {
      if (session.alive(this, ticket)) this.setData({ cancelSubmitting: false });
    }
  },
});
