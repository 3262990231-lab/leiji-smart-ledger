'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');
Page({
  data: { nightClass: '', phone: '', sending: false, submitting: false, challengeReady: false, retrySeconds: 0, inputEpochs: [0], errorMessage: '', notice: '' },
  onLoad() {
    const current = session.authState();
    if (current.sessionToken && current.entryFoundation && current.nextStep === 'registerAccount') {
      wx.redirectTo({ url: '/pages/account/register/register' });
      return;
    }
    this._proof = {}; this._inputEpoch = 0; this._resendWindows = new Map();
    const pages = getCurrentPages(); this._fromSecurity = pages.length > 1 && pages[pages.length - 2].route === 'pages/account/security/security';
    this._unwatch = session.subscribe(() => {
      this._challenge = null; this._resendWindows.clear(); this.stopCountdown(); this.clearSecrets();
      this.setData({ phone: '', challengeReady: false, retrySeconds: 0, errorMessage: '身份已变化，请重新进入' });
    });
  },
  onShow() {
    this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' });
    this.startCountdown();
  },
  onHide() { this.stopCountdown(); },
  onUnload() {
    this._unloaded = true; this._proof = {}; this._challenge = null; this.stopCountdown();
    if (this._unwatch) this._unwatch();
  },
  busy() { return this.data.sending || this.data.submitting; },
  clearSecrets() { this._proof = {}; this.setData({ inputEpochs: [++this._inputEpoch] }); },
  windowKey() { return 'recover'; },
  secondsLeft() {
    const deadline = this._resendWindows.get(this.windowKey());
    return deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0;
  },
  updateCountdown() {
    if (this._unloaded) return 0;
    const seconds = this.secondsLeft();
    if (seconds !== this.data.retrySeconds) this.setData({ retrySeconds: seconds });
    if (!seconds) this.stopCountdown();
    return seconds;
  },
  startCountdown() {
    this.updateCountdown();
    if (this.data.retrySeconds > 0 && !this._countdownTimer) {
      this._countdownTimer = setInterval(() => this.updateCountdown(), 1000);
      if (this._countdownTimer && typeof this._countdownTimer.unref === 'function') this._countdownTimer.unref();
    }
  },
  stopCountdown() {
    if (this._countdownTimer) clearInterval(this._countdownTimer);
    this._countdownTimer = null;
  },
  setResend(phone, seconds) {
    const value = Number(seconds);
    if (!Number.isSafeInteger(value) || value < 1) return;
    this._resendWindows.set(this.windowKey(phone), Date.now() + value * 1000);
    this.startCountdown();
  },
  sendErrorText(e) {
    const code = e && e.code;
    if (code === 'SERVICE_UNAVAILABLE') return '短信服务暂不可用，请稍后再试；不会自动补发';
    if (code === 'RATE_LIMITED' || code === 'RETRYABLE') return '发送过于频繁或服务暂时不可用，请按剩余时间后再试';
    if (code === 'NETWORK_ERROR') return '发送结果尚未确认，不会自动补发；请按剩余时间核对后再试';
    return '验证码未发送，请稍后重试；不会自动补发';
  },
  onInput(e) {
    if (this.busy()) return;
    const key = e.currentTarget.dataset.field;
    if (key === 'phone') {
      this._challenge = null; this.clearSecrets();
      this.setData({ phone: String(e.detail.value || ''), challengeReady: false, notice: '', errorMessage: '' });
      this.startCountdown();
    }
    else if (['code', 'newPassword', 'repeat'].includes(key)) this._proof[key] = String(e.detail.value || '');
  },
  async onSendCode() {
    if (this.busy()) return;
    if (!/^1\d{10}$/.test(this.data.phone)) { this.setData({ errorMessage: '请输入11位登录手机号' }); return; }
    const remaining = this.updateCountdown();
    if (remaining > 0) { this.setData({ errorMessage: '发送过于频繁，请等待 ' + remaining + ' 秒后再试' }); return; }
    const ticket = session.capture(), phone = '+86' + this.data.phone;
    this._challenge = null; this.clearSecrets(); this.setData({ sending: true, challengeReady: false, errorMessage: '', notice: '' });
    try {
      const v = await call('authAccount', { action: 'sendCode', schemaVersion: 2, phoneE164: phone, purpose: 'recover', clientRequestId: session.requestId() });
      if (!session.alive(this, ticket)) return;
      if (!v || typeof v.challengeId !== 'string' || !v.challengeId || !Number.isSafeInteger(v.retryAfterSeconds) || v.retryAfterSeconds < 1) {
        throw Object.assign(new Error('发送结果不完整'), { code: 'CONTRACT_MISSING' });
      }
      this._challenge = { id: v.challengeId, phone, purpose: 'recover' };
      this.setResend(phone, v.retryAfterSeconds);
      this.setData({ challengeReady: true, notice: '验证码已发送，仅用于设置 / 重置密码' });
    } catch (e) {
      if (session.alive(this, ticket)) {
        if (e.retryAfterSeconds) this.setResend(phone, e.retryAfterSeconds);
        this.setData({ errorMessage: this.sendErrorText(e) });
      }
    }
    finally { if (session.alive(this, ticket)) this.setData({ sending: false }); }
  },
  async onSubmit() {
    if (this.busy()) return;
    const p = this._proof, challenge = this._challenge;
    if (!challenge || challenge.phone !== '+86' + this.data.phone || !/^\d{6}$/.test(p.code || '')) { this.setData({ errorMessage: '请重新获取找回验证码并填写6位码' }); return; }
    const length = Array.from(p.newPassword || '').length;
    if (length < 6 || length > 64 || p.newPassword !== p.repeat) { this.setData({ errorMessage: '密码须6—64个字符，且两次输入一致' }); return; }
    const payload = { action: 'recoverPassword', schemaVersion: 2, phoneE164: challenge.phone, challengeId: challenge.id,
      code: p.code, newPassword: p.newPassword, clientRequestId: session.requestId() };
    const ticket = session.capture(); this.clearSecrets(); this.setData({ submitting: true, errorMessage: '', notice: '' });
    try {
      const v = await call('authAccount', payload);
      if (!session.alive(this, ticket)) return;
      if (!v || v.reset !== true) throw new Error('重置结果未确认，请重新认证核对');
      this._challenge = null;
      try { session.forgetRevokedAuthentication(); } catch (e) { wx.showToast({ title: '重置已确认，本机清理异常，请重新认证', icon: 'none' }); }
      nav.entryBridge(this, { reason: 'expired' });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ errorMessage: e.message || '重置结果未知，请重新认证核对，不会自动重发' }); }
    finally { if (session.alive(this, ticket)) this.setData({ submitting: false }); }
  },
  beforeLeave() { return session.confirmLeave(this, !!(this.data.phone || Object.values(this._proof).some(Boolean)), this.busy()); },
  async onBack() {
    if (!await this.beforeLeave()) return;
    this.clearSecrets();
    if (this._fromSecurity) wx.navigateBack({ delta: 1 });
    else nav.entryBridge(this, {});
  },
});
