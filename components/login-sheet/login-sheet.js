'use strict';
const session = require('../../utils/session-state');
const cloud = require('../../utils/cloud');
const accountEntry = require('../../utils/account-entry');
// 内存频控跨关层/切方式保留，挑战不放入页面 data/草稿/存储。
const codeWindows = new Map();
const phoneOf = value => /^1\d{10}$/.test(String(value || '').trim()) ? '+86' + String(value).trim() : '';
const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: {
    show() {
      this.refreshTheme();
      if (this.data.visible && !this._dead) {
        this.bindLayoutListeners();
        this.applyKeyboardLayout();
      }
    },
    hide() {
      this.unbindLayoutListeners();
      this.clearLayoutAudit();
      this._keyboardRaw = 0;
      this._focusFields = new Set();
      this._windowWasShrunk = false;
      if (!this._dead) this.setData({ keyboardHeight: 0 });
    },
  },
  options: { addGlobalClass: true },
  data: { visible: false, mode: 'wechat', phone: '', loginId: '', errorMessage: '', notice: '',
    submitting: false, sending: false, retrySeconds: 0, scrollHeight: 560, keyboardHeight: 0,
    termsAvailable: false, consentAccepted: false, secretEpochs: [0], theme: '',
    smsAvailable: false, wechatAvailable: true, passwordAvailable: true },
  lifetimes: {
    attached() {
      this._serial = 0;
      this._dead = false;
      this._keyboardRaw = 0;
      this._secrets = { password: '', code: '' };
      this._secretEpoch = 0;
      this._windowBaseline = 0;
      this._windowWasShrunk = false;
      this._focusFields = new Set();
      this._keyboardBound = false;
      this._windowResizeBound = false;
      this._layoutAuditTimer = null;
      this._onKeyboardChange = event => this.onKeyboard(event);
      this._onWindowResize = () => this.onWindowResize();
      this.refreshTheme();
    },
    detached() {
      this.unbindLayoutListeners();
      this.clearLayoutAudit();
      this.close();
      this._dead = true;
    },
  },
  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    open(notice) {
      if (this._dead || this.data.visible) return;
      this._serial = (this._serial || 0) + 1; this._navigated = false;
      this._keyboardRaw = 0;
      this._focusFields = new Set();
      this._windowBaseline = this.currentWindowHeight() || 700;
      this._windowWasShrunk = false;
      this.clearSecrets();
      this.setData({ visible: true, mode: 'wechat', loginId: '', errorMessage: '', notice: notice || '',
        submitting: !!this._authTransport, consentAccepted: false, termsAvailable: false,
        theme: session.themeOf(session.authState().accountId) });
      this.bindLayoutListeners();
      this.applyKeyboardLayout();
      this.updateCooldown();
      this.loadRegistrationOptions();
      this._timer = setInterval(() => this.updateCooldown(), 1000);
      this.triggerEvent('visibility', { visible: true });
    },
    close() {
      this._serial = (this._serial || 0) + 1;
      this.unbindLayoutListeners();
      this.clearLayoutAudit();
      this._keyboardRaw = 0;
      this._focusFields = new Set();
      this._windowWasShrunk = false;
      this.clearSecrets();
      session.cancelAuthentication(this._authTicket); this._authTicket = null;
      clearInterval(this._timer); this._timer = null;
      if (!this._dead) this.setData({ visible: false, errorMessage: '', submitting: false, consentAccepted: false, keyboardHeight: 0 });
      this.triggerEvent('visibility', { visible: false });
    },
    onContainerLeave() { if (this.data.visible) this.close(); },
    stopTouch() {},
    currentWindowHeight() {
      try {
        const info = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
        return Math.max(0, Number(info && info.windowHeight) || 0);
      } catch (error) {
        return 0;
      }
    },
    bindLayoutListeners() {
      if (this._dead || typeof wx === 'undefined') return;
      if (!this._keyboardBound && typeof wx.onKeyboardHeightChange === 'function' && typeof wx.offKeyboardHeightChange === 'function') {
        wx.onKeyboardHeightChange(this._onKeyboardChange);
        this._keyboardBound = true;
      }
      if (!this._windowResizeBound && typeof wx.onWindowResize === 'function' && typeof wx.offWindowResize === 'function') {
        wx.onWindowResize(this._onWindowResize);
        this._windowResizeBound = true;
      }
    },
    unbindLayoutListeners() {
      if (typeof wx === 'undefined') return;
      if (this._keyboardBound && typeof wx.offKeyboardHeightChange === 'function') {
        wx.offKeyboardHeightChange(this._onKeyboardChange);
      }
      this._keyboardBound = false;
      if (this._windowResizeBound && typeof wx.offWindowResize === 'function') {
        wx.offWindowResize(this._onWindowResize);
      }
      this._windowResizeBound = false;
    },
    applyKeyboardLayout() {
      if (this._dead) return;
      const current = this.currentWindowHeight();
      if (current > 0 && (!this._windowBaseline || this._keyboardRaw === 0 && current >= this._windowBaseline && this._focusFields.size === 0)) {
        this._windowBaseline = current;
      }
      const baseline = Math.max(100, Number(this._windowBaseline) || current || 700);
      const windowLoss = current > 0 ? Math.max(0, baseline - current) : 0;
      if (windowLoss > 0) this._windowWasShrunk = true;
      const keyboardHeight = Math.max(0, Number(this._keyboardRaw) || 0, windowLoss);
      const viewportHeight = Math.max(100, baseline - keyboardHeight);
      this.setData({
        keyboardHeight,
        scrollHeight: Math.max(100, Math.floor(viewportHeight * 0.85) - 72),
      });
    },
    clearLayoutAudit() {
      if (this._layoutAuditTimer) clearTimeout(this._layoutAuditTimer);
      this._layoutAuditTimer = null;
    },
    onWindowResize() {
      if (this._dead) return;
      const current = this.currentWindowHeight();
      if (this._windowWasShrunk && current > 0 && current >= this._windowBaseline) {
        this._keyboardRaw = 0;
        this._windowWasShrunk = false;
      }
      this.applyKeyboardLayout();
    },
    scheduleLayoutAudit(delay) {
      this.clearLayoutAudit();
      this._layoutAuditTimer = setTimeout(() => {
        this._layoutAuditTimer = null;
        if (this._dead || !this.data.visible) return;
        this.applyKeyboardLayout();
      }, Math.max(0, Number(delay) || 100));
    },
    onInputFocus(event) {
      if (!this._focusFields) this._focusFields = new Set();
      const field = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.field || 'input';
      this._focusFields.add(field);
      this.clearLayoutAudit();
    },
    onInputBlur(event) {
      const field = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.field || 'input';
      if (this._focusFields) this._focusFields.delete(field);
      // blur is only a delayed audit trigger; the global keyboard/window sources remain authoritative.
      this.scheduleLayoutAudit(120);
    },
    measure(keyboard) {
      this._keyboardRaw = Math.max(0, Number(keyboard) || 0);
      this.applyKeyboardLayout();
    },
    onKeyboard(e) {
      if (this._dead || !this.data.visible) return;
      this._keyboardRaw = Math.max(0, Number(e && e.detail && e.detail.height) || 0);
      if (this._keyboardRaw > 0) this.clearLayoutAudit();
      this.applyKeyboardLayout();
    },
    updateCooldown() {
      if (this._dead) return;
      const w = codeWindows.get(phoneOf(this.data.phone));
      this.setData({ retrySeconds: w ? Math.max(0, Math.ceil((w.retryAt - Date.now()) / 1000)) : 0 });
    },
    clearSecrets() {
      this._secrets = { password: '', code: '' };
      this._secretEpoch = (this._secretEpoch || 0) + 1;
      if (!this._dead) this.setData({ secretEpochs: [this._secretEpoch] });
    },
    async loadRegistrationOptions() {
      const serial = this._serial;
      try {
        const options = await accountEntry.getRegistrationOptions();
        if (!this.active(serial)) return;
        this._registrationOptions = options;
        const available = options.terms && options.terms.available === true;
        this.setData({ termsAvailable: available,
          smsAvailable: !!(options.methods && options.methods.phoneCode && options.methods.phoneCode.available),
          wechatAvailable: !!(options.methods && options.methods.wechat && options.methods.wechat.available),
          passwordAvailable: true,
          notice: available ? this.data.notice : '正式服务条款暂不可用；已有账号仍可登录' });
      } catch (error) {
        if (!this.active(serial)) return;
        this._registrationOptions = null;
        this.setData({ termsAvailable: false,
          notice: error && error.code === 'CONTRACT_MISSING' ? '注册配置暂不可用；已有账号仍可登录'
            : '新账号注册暂不可用；已有账号仍可登录' });
      }
    },
    onPhoneInput(e) { if (this.data.submitting || this.data.sending) return; this.setData({ phone: e.detail.value, errorMessage: '', notice: '' }); this.updateCooldown(); },
    onLoginIdInput(e) { if (!this.data.submitting) this.setData({ loginId: String(e.detail.value || ''), errorMessage: '' }); },
    onPasswordInput(e) { if (!this.data.submitting) this._secrets.password = String(e.detail.value || ''); },
    onCodeInput(e) { if (!this.data.submitting) this._secrets.code = String(e.detail.value || ''); },
    onConsent(e) {
      const values = e && e.detail && e.detail.value;
      this.setData({ consentAccepted: Array.isArray(values) && values.includes('accepted') });
    },
    setMode(mode) {
      if (!['sms', 'password', 'wechat'].includes(mode) || mode === this.data.mode) return;
      if (mode === 'sms' && !this.data.smsAvailable) {
        this.setData({ errorMessage: '手机号验证码服务尚未开放' });
        return;
      }
      this._serial = (this._serial || 0) + 1;
      session.cancelAuthentication(this._authTicket); this._authTicket = null;
      this._focusFields = new Set();
      this.clearSecrets();
      this.setData({ mode, errorMessage: '', submitting: !!this._authTransport });
      this.scheduleLayoutAudit(100);
      this.updateCooldown();
    },
    onMode(e) { this.setMode(e.currentTarget.dataset.mode); },
    onWechatLogin() { this.setMode('wechat'); return this.onSubmit(); },
    onPasswordLogin() { return this.onSubmit(); },
    async onSendCode() {
      if (!this.data.visible || this.data.sending || this.data.submitting) return;
      const phoneE164 = phoneOf(this.data.phone), serial = this._serial;
      this.updateCooldown();
      if (!phoneE164) { this.setData({ errorMessage: '请输入 11 位手机号' }); return; }
      if (this.data.retrySeconds) return;
      this.setData({ sending: true, errorMessage: '', notice: '' });
      try {
        const r = await cloud.call('authAccount', { schemaVersion: 2, action: 'sendCode', phoneE164, purpose: 'entry', clientRequestId: session.requestId() });
        if (!r || typeof r.challengeId !== 'string' || !r.challengeId || !Number.isSafeInteger(r.retryAfterSeconds) || r.retryAfterSeconds < 1) throw Object.assign(new Error('短信服务响应不完整，暂不可用'), { code: 'CONTRACT_MISSING' });
        // 实际发送已发生，关闭不能撤销供应商请求；只保留内存倒计时。
        codeWindows.set(phoneE164, { challengeId: r.challengeId, retryAt: Date.now() + r.retryAfterSeconds * 1000 });
        if (this.active(serial)) this.setData({ notice: '验证码已发送，请查收' });
      } catch (e) {
        if (Number.isSafeInteger(e.retryAfterSeconds) && e.retryAfterSeconds > 0) codeWindows.set(phoneE164, { retryAt: Date.now() + e.retryAfterSeconds * 1000 });
        if (this.active(serial)) this.setData({ errorMessage: this.errorText(e, '验证码未发送，请稍后重试') });
      } finally {
        if (!this._dead) { this.setData({ sending: false }); this.updateCooldown(); }
      }
    },
    async onSubmit() {
      if (!this.data.visible || this.data.submitting || this.data.sending || this._authTransport) return;
      const mode = this.data.mode, phoneE164 = phoneOf(this.data.phone);
      const password = this._secrets.password || '', code = this._secrets.code || '';
      const registrationConsent = this.data.consentAccepted && this._registrationOptions && this._registrationOptions.terms &&
        this._registrationOptions.terms.available === true
        ? { termsVersion: this._registrationOptions.terms.termsVersion, privacyVersion: this._registrationOptions.terms.privacyVersion }
        : undefined;
      let action = 'loginOrRegister';
      let fields = {
        method: mode === 'wechat' ? 'wechat' : 'phoneCode',
        entryRevision: accountEntry.REVISION,
        clientRequestId: session.requestId(),
      };
      if (registrationConsent) fields.registrationConsent = registrationConsent;
      if (mode === 'password') {
        const loginId = String(this.data.loginId || '').trim();
        const passwordLength = Array.from(password).length;
        if (!loginId) { this.setData({ errorMessage: '请输入用户名或已验证手机号' }); return; }
        if (passwordLength < 6 || passwordLength > 64) { this.clearSecrets(); this.setData({ errorMessage: '密码需 6—64 个字符' }); return; }
        action = 'passwordLogin'; fields = { loginId, password };
      } else if (mode === 'sms') {
        if (!phoneE164) { this.clearSecrets(); this.setData({ errorMessage: '请输入 11 位手机号' }); return; }
        const w = codeWindows.get(phoneE164);
        if (!w || !w.challengeId || !/^\d{6}$/.test(code)) { this.clearSecrets(); this.setData({ errorMessage: '请先获取验证码并输入 6 位验证码' }); return; }
        Object.assign(fields, { phoneE164, challengeId: w.challengeId, code });
      } else if (String(this.data.phone || '').trim() && !phoneE164) {
        this.clearSecrets();
        this.setData({ errorMessage: '联系手机请留空或填写 11 位手机号' });
        return;
      }
      const serial = this._serial;
      this._authTransport = true;
      this.clearSecrets();
      this.setData({ submitting: true, errorMessage: '' });
      try {
        const pending = session.authenticate(action, fields, {
          isActive: () => this.active(serial),
          entryPhoneE164: phoneE164,
        });
        this._authTicket = session.capture();
        const epoch = this._authTicket.generation;
        const outcome = await pending;
        if (!this.active(serial) || session.capture().generation !== epoch) return;
        this._authTicket = null;
        if (outcome.needsRegistration) { this.setData({ errorMessage: '当前服务暂不支持此入口，请稍后重试' }); return; }
        this.showOutcome(outcome);
      } catch (e) {
        if (this.active(serial) && e.code !== 'SESSION_CHANGED') this.setData({ errorMessage: this.errorText(e, '验证失败，请重试') });
      } finally {
        this._authTransport = false;
        if (this.active(serial)) this.setData({ submitting: false });
        else if (!this._dead && this.data.visible) this.setData({ submitting: false });
      }
    },
    active(serial) { return !this._dead && this.data.visible && this._serial === serial; },
    errorText(e, fallback) {
      if (['INVALID_PARAM', 'CONTRACT_MISSING', 'SERVICE_UNAVAILABLE'].includes(e.code)) return '当前服务暂不可用，请稍后重试；不会自动创建或切换账号';
      if (['REGISTRATION_UNAVAILABLE', 'CONSENT_REQUIRED'].includes(e.code)) return '新账号暂不可用：正式服务条款及隐私政策未配置或未同意；已有账号仍可验证登录';
      if (e.code === 'UPGRADE_REQUIRED') return '当前入口已升级，请关闭后重新打开';
      if (e.code === 'LOGIN_FAILED' || e.code === 'AUTH_FAILED') return '用户名、手机号或密码不正确';
      if (e.code === 'AUTH_RESULT_UNKNOWN') return '认证结果尚未确认，请重新验证；本次不会自动重发';
      return accountEntry.errorText(e, fallback);
    },
    showOutcome(outcome) {
      this.clearSecrets();
      this.setData({ notice: outcome && outcome.pendingLogin ? '本次已登录，下次自动登录尚未启用' : '',
        errorMessage: outcome && outcome.error ? outcome.error.message : '' });
      if (outcome && outcome.url && !this._navigated) {
        let currentUrl = '';
        try {
          const pages = getCurrentPages();
          const current = pages && pages[pages.length - 1];
          currentUrl = current && current.route ? '/' + current.route : '';
        } catch (error) { /* Unknown page stack falls through to normal routing. */ }
        if (currentUrl === outcome.url) { this.close(); return; }
        this._navigated = true;
        wx.redirectTo({ url: outcome.url });
      }
    },
    onRecover() { if (this.data.submitting || this.data.sending) return; this.close(); wx.navigateTo({ url: '/pages/account/recover/recover' }); },
    onRegister() {
      if (this.data.submitting || this.data.sending) return;
      this.close();
      wx.navigateTo({ url: '/pages/account/register/register' });
    },
    onTerms() { this.setData({ errorMessage: '正式服务条款及隐私政策未配置，新账号暂不可用；未记录任何同意' }); },
  },
});
