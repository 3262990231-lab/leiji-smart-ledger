'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const theme = require('../../../utils/jade-theme');

const PAID_PLANS = Object.freeze([
  { planCode: 'premium', planName: '尊贵会员', priceText: '50 元 / 30 天', memberLimit: 100, blurb: '适合稳定增长的代理团队' },
  { planCode: 'supreme', planName: '至尊会员', priceText: '100 元 / 30 天', memberLimit: 1000, blurb: '适合大团队与多员工协作' },
]);

function compareVersion(left, right) {
  const a = String(left || '').split('.');
  const b = String(right || '').split('.');
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const av = parseInt(a[i] || '0', 10);
    const bv = parseInt(b[i] || '0', 10);
    if (av > bv) return 1;
    if (av < bv) return -1;
  }
  return 0;
}

function systemInfo() {
  try { return wx.getSystemInfoSync(); } catch (_) { return {}; }
}

function paymentSupported() {
  const sys = systemInfo();
  const apiSupported = compareVersion(sys.SDKVersion, '2.19.2') >= 0 ||
    typeof wx.canIUse === 'function' && wx.canIUse('requestVirtualPayment');
  const iosReady = String(sys.platform || '').toLowerCase() !== 'ios' ||
    compareVersion(sys.version, '8.0.68') >= 0;
  return { ok: apiSupported && iosReady, reason: !apiSupported ? '当前微信版本不支持虚拟支付，请升级后再试' : (!iosReady ? 'iOS 需微信 8.0.68 及以上版本' : '') };
}

function loginCode() {
  return new Promise(function (resolve, reject) {
    wx.login({
      timeout: 8000,
      success(res) {
        if (res && res.code) resolve(String(res.code));
        else reject(Object.assign(new Error('微信登录凭证获取失败'), { code: 'LOGIN_CODE_FAILED' }));
      },
      fail() { reject(Object.assign(new Error('微信登录凭证获取失败'), { code: 'LOGIN_CODE_FAILED' })); },
    });
  });
}

function requestVirtualPayment(payData) {
  return new Promise(function (resolve, reject) {
    wx.requestVirtualPayment(Object.assign({}, payData, {
      success(res) { resolve(res || {}); },
      fail(err) {
        const error = Object.assign(new Error('支付未完成'), {
          code: err && Number(err.errCode) === -2 ? 'PAYMENT_CANCELLED' : 'PAYMENT_FAILED',
          upstreamCode: err && Number(err.errCode) || 0,
        });
        reject(error);
      },
    }));
  });
}

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function friendlyPaymentError(err) {
  if (!err) return '支付暂时不可用';
  if (err.code === 'PAYMENT_CANCELLED') return '已取消支付，未扣款';
  if (err.code === 'PAYMENT_NOT_ENABLED') return '会员支付尚未完成平台配置';
  if (err.code === 'PAYMENT_MISMATCH') return '支付金额或商品校验失败，会员未变更';
  if (err.code === 'PLAN_CAPACITY_TOO_LOW') return '当前成员数超过目标额度，不能降级';
  if (err.code === 'SERVICE_UNAVAILABLE' || err.code === 'RETRYABLE') return '支付状态暂时无法确认，请稍后刷新';
  return err.message || '支付暂时不可用';
}

Page({
  data: {
    nightClass: '',
    loading: true,
    errorText: '',
    plan: null,
    plans: PAID_PLANS,
    notice: '',
    paying: false,
    payingPlan: '',
    paySupported: true,
  },

  onShow() {
    this.setData({ nightClass: theme.pageClass(session.themeOf()) });
  },

  onLoad() {
    const support = paymentSupported();
    this.setData({ paySupported: support.ok, notice: support.reason || '' });
    return this.loadPlan();
  },

  onUnload() { this._unloaded = true; },

  async loadPlan() {
    const ticket = session.capture();
    this.setData({ loading: true, errorText: '' });
    try {
      const data = await call('agentCode', {
        action: 'planStatus',
        schemaVersion: 2,
        contextToken: session.authState().contextToken,
      });
      if (!session.alive(this, ticket)) return;
      this.setData({ plan: data && data.plan || null, loading: false });
    } catch (e) {
      if (session.alive(this, ticket)) this.setData({ loading: false, errorText: e.message || '会员状态暂时无法读取' });
    }
  },

  onRetry() { return this.loadPlan(); },

  async onBuy(e) {
    if (this.data.paying) return;
    const planCode = String(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.planCode || '');
    const plan = PAID_PLANS.filter(function (row) { return row.planCode === planCode; })[0];
    if (!plan) return this.setData({ notice: '会员方案不可用' });
    const support = paymentSupported();
    this.setData({ paySupported: support.ok, notice: support.reason || '' });
    if (!support.ok) return;
    this.setData({ paying: true, payingPlan: planCode, notice: '正在创建支付订单…' });
    try {
      const code = await loginCode();
      const order = await call('paymentService', {
        schemaVersion: 2,
        action: 'createMembershipOrder',
        sessionToken: session.authState().sessionToken,
        planCode: planCode,
        loginCode: code,
        clientRequestId: session.requestId(),
      });
      if (!order || !order.payData) throw Object.assign(new Error('支付参数不完整'), { code: 'PAYMENT_FAILED' });
      this.setData({ notice: '支付完成后需等待服务端确认会员权益…' });
      await requestVirtualPayment(order.payData);
      let latest = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (this._unloaded) return;
        try {
          latest = await call('paymentService', {
            schemaVersion: 2,
            action: 'queryMembershipOrder',
            sessionToken: session.authState().sessionToken,
            orderId: order.orderId,
          });
        } catch (queryError) {
          if (attempt === 2) throw queryError;
        }
        if (latest && (latest.status === 'applied' || latest.status === 'paid')) break;
        await sleep(800);
      }
      if (latest && latest.status === 'applied') {
        this.setData({ notice: plan.planName + '已生效，成员额度已更新' });
        await this.loadPlan();
      } else {
        this.setData({ notice: '支付已受理，会员到账确认中；请稍后刷新会员状态' });
      }
    } catch (err) {
      if (!this._unloaded) this.setData({ notice: friendlyPaymentError(err) });
    } finally {
      if (!this._unloaded) this.setData({ paying: false, payingPlan: '' });
    }
  },
});
