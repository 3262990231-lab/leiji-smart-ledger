'use strict';

const accountEntry = require('../../../utils/account-entry');
const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');

const SECRET_FIELDS = ['currentPassword', 'newPassword', 'passwordRepeat', 'controlCode', 'setPasswordCode', 'changePhoneCode'];
const UNKNOWN_CODES = ['NETWORK_ERROR', 'RETRYABLE', 'AUTH_RESULT_UNKNOWN'];

function lengthOf(value) {
  return Array.from(String(value || '')).length;
}

function unknown(error) {
  return !!error && UNKNOWN_CODES.includes(error.code);
}

Page({
  data: {
    theme: '',
    loading: false,
    loaded: false,
    reauthRequired: false,
    panel: 'overview',
    username: '',
    usernameSet: false,
    passwordSet: false,
    phoneCredentialBound: false,
    credentialDisplay: '',
    allowedProofMethods: [],
    canUseWechat: false,
    canUsePhoneCode: false,
    canUsePassword: false,
    usernameDraft: '',
    newPhone: '',
    controlMethod: '',
    setPasswordMethod: '',
    proofReady: false,
    changeCodeReady: false,
    sending: false,
    submitting: false,
    retrySeconds: 0,
    inputEpochs: [0],
    errorMessage: '',
    notice: '',
  },

  onLoad() {
    this._secrets = {
      currentPassword: '',
      newPassword: '',
      passwordRepeat: '',
      controlCode: '',
      setPasswordCode: '',
      changePhoneCode: '',
    };
    this._inputEpoch = 0;
    this._proof = null;
    this._controlChallenge = null;
    this._changeChallenge = null;
    this._resendAt = 0;
    this._panelStarted = false;
    this._unwatch = session.subscribe(() => {
      if (this._unloaded) return;
      this.clearPrivateSecurity();
      this.setData({
        loaded: false,
        reauthRequired: true,
        panel: 'overview',
        username: '',
        usernameSet: false,
        passwordSet: false,
        phoneCredentialBound: false,
        credentialDisplay: '',
        allowedProofMethods: [],
        errorMessage: '账号身份已变化，请重新认证后读取本人状态',
        notice: '',
      });
    });
    return this.loadState();
  },

  onShow() {
    const a = session.authState();
    this.setData({ theme: session.themeOf(a.accountId || a.accountRef) });
    this.startCountdown();
  },

  onHide() {
    this.stopCountdown();
    this.clearPrivateSecurity();
  },

  onUnload() {
    this._unloaded = true;
    this.stopCountdown();
    this.clearPrivateSecurity();
    if (this._unwatch) this._unwatch();
  },

  busy() {
    return this.data.loading || this.data.sending || this.data.submitting;
  },

  clearSecrets() {
    this._secrets = {
      currentPassword: '',
      newPassword: '',
      passwordRepeat: '',
      controlCode: '',
      setPasswordCode: '',
      changePhoneCode: '',
    };
    this._inputEpoch += 1;
    if (!this._unloaded) this.setData({ inputEpochs: [this._inputEpoch] });
  },

  clearPrivateSecurity() {
    this._proof = null;
    this._controlChallenge = null;
    this._changeChallenge = null;
    this._resendAt = 0;
    this.clearSecrets();
    if (!this._unloaded) {
      this.setData({
        proofReady: false,
        changeCodeReady: false,
        challengeReady: false,
        retrySeconds: 0,
      });
    }
  },

  hasSecrets() {
    return SECRET_FIELDS.some(key => !!this._secrets[key]);
  },

  dirty() {
    return this._panelStarted || this.hasSecrets() || !!this._proof;
  },

  secondsLeft() {
    return this._resendAt ? Math.max(0, Math.ceil((this._resendAt - Date.now()) / 1000)) : 0;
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

  setResend(seconds) {
    const value = Number(seconds);
    if (!Number.isSafeInteger(value) || value < 1) return;
    this._resendAt = Date.now() + value * 1000;
    this.startCountdown();
  },

  async loadState() {
    if (this.busy()) return;
    const auth = session.authState();
    if (auth.entryFoundation === true) {
      if (!['user', 'owner'].includes(auth.selectedIdentity)) {
        wx.redirectTo({ url: '/pages/account/identity/identity' });
        return;
      }
      if (['customerProfile', 'ownerProfile'].includes(auth.nextStep)) {
        wx.redirectTo({ url: '/pages/account/onboarding/onboarding' });
        return;
      }
    }
    const ticket = session.capture();
    this.setData({ loading: true, loaded: false, errorMessage: '', notice: '', reauthRequired: false });
    try {
      const state = await accountEntry.getAccountSecurityState();
      if (this._unloaded || !session.alive(this, ticket)) return;
      const methods = Array.from(new Set((state.allowedProofMethods || []).filter(method => ['password', 'wechat', 'phoneCode'].includes(method))));
      this.setData({
        loading: false,
        loaded: true,
        username: state.username || '',
        usernameSet: state.usernameSet,
        passwordSet: state.passwordSet,
        phoneCredentialBound: state.phoneCredentialBound,
        credentialDisplay: state.maskedCredentialPhone || '',
        allowedProofMethods: methods,
        canUseWechat: methods.includes('wechat'),
        canUsePhoneCode: methods.includes('phoneCode'),
        canUsePassword: methods.includes('password'),
      });
    } catch (error) {
      if (!this._unloaded && session.alive(this, ticket)) {
        const needsLogin = ['UNAUTHORIZED', 'REAUTH_REQUIRED', 'SESSION_CHANGED', 'ONBOARDING_REQUIRED'].includes(error && error.code);
        this.setData({
          loading: false,
          loaded: false,
          reauthRequired: needsLogin,
          errorMessage: needsLogin
            ? '登录状态已失效，请重新认证后读取本人账号安全状态'
            : accountEntry.errorText(error, '账号安全状态暂不可用，请稍后重新读取'),
        });
      }
    }
  },

  resetPanel(panel) {
    this.clearPrivateSecurity();
    this._panelStarted = false;
    this.setData({
      panel,
      controlMethod: '',
      setPasswordMethod: '',
      usernameDraft: '',
      newPhone: '',
      proofReady: false,
      changeCodeReady: false,
      sending: false,
      submitting: false,
      errorMessage: '',
      notice: '',
    });
  },

  onOpenSetPassword() {
    if (!this.busy() && this.data.loaded && !this.data.passwordSet) this.resetPanel('setPassword');
  },

  onOpenChangePassword() {
    if (!this.busy() && this.data.loaded && this.data.passwordSet) this.resetPanel('changePassword');
  },

  onOpenPhone() {
    if (!this.busy() && this.data.loaded) this.resetPanel('phone');
  },

  onOverview() {
    if (!this.busy()) this.resetPanel('overview');
  },

  onInput(event) {
    if (this.busy()) return;
    const field = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.field;
    const value = String(event && event.detail && event.detail.value || '');
    if (field === 'usernameDraft' || field === 'newPhone') {
      this._panelStarted = true;
      this.setData({ [field]: value, errorMessage: '', notice: '' });
      return;
    }
    if (!SECRET_FIELDS.includes(field)) return;
    this._panelStarted = true;
    this._secrets[field] = value;
    this.setData({ errorMessage: '', notice: '' });
  },

  onSelectControlMethod(event) {
    if (this.busy()) return;
    const method = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.method;
    if (!['password', 'wechat', 'phoneCode'].includes(method) || !this.data.allowedProofMethods.includes(method)) return;
    this._panelStarted = true;
    this._proof = null;
    this._controlChallenge = null;
    this._changeChallenge = null;
    this.clearSecrets();
    this.setData({ controlMethod: method, proofReady: false, changeCodeReady: false, errorMessage: '', notice: '' });
  },

  onSelectSetPasswordMethod(event) {
    if (this.busy()) return;
    const method = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.method;
    if (!['wechat', 'phoneCode'].includes(method) || !this.data.allowedProofMethods.includes(method)) return;
    this._panelStarted = true;
    this._proof = null;
    this._controlChallenge = null;
    this.clearSecrets();
    this.setData({ setPasswordMethod: method, proofReady: false, errorMessage: '', notice: '' });
  },

  async sendCode(purpose) {
    if (this.busy()) return false;
    if (this.updateCountdown() > 0) {
      this.setData({ errorMessage: '请等待 ' + this.data.retrySeconds + ' 秒后再获取验证码' });
      return false;
    }
    const ticket = session.capture();
    this.setData({ sending: true, errorMessage: '', notice: '' });
    try {
      let fields = { purpose };
      if (purpose === 'changePhone') {
        const phone = accountEntry.phoneE164(this.data.newPhone);
        if (!phone) throw Object.assign(new Error('请输入11位新手机号'), { code: 'INVALID_PARAM' });
        if (!this._proof || this._proof.purpose !== 'changePhone' || this._proof.newPhoneE164 !== phone) {
          throw Object.assign(new Error('请先核验当前账号控制权'), { code: 'REAUTH_REQUIRED' });
        }
        fields = Object.assign(fields, {
          newPhoneE164: phone,
          proofId: this._proof.proofId,
          proofToken: this._proof.proofToken,
        });
      }
      const result = await accountEntry.sendSecurityCode(fields);
      if (this._unloaded || !session.alive(this, ticket)) return false;
      if (purpose === 'securityReauth') this._controlChallenge = result.challengeId;
      else this._changeChallenge = { id: result.challengeId, phone: fields.newPhoneE164 };
      this.setResend(result.retryAfterSeconds);
      this.setData({
        sending: false,
        changeCodeReady: purpose === 'changePhone',
        errorMessage: '',
        notice: purpose === 'securityReauth'
          ? '验证码已发送到当前验证手机号；不会自动补发'
          : '新手机验证码已发送；不会自动补发',
      });
      return true;
    } catch (error) {
      if (!this._unloaded && session.alive(this, ticket)) {
        if (error && error.retryAfterSeconds) this.setResend(error.retryAfterSeconds);
        this.setData({
          sending: false,
          errorMessage: error && error.code === 'SERVICE_UNAVAILABLE'
            ? '短信服务暂不可用，没有伪造发送；请稍后手动重试'
            : accountEntry.errorText(error, '验证码未发送，请稍后手动重试；不会自动补发'),
        });
      }
      return false;
    }
  },

  onSendControlCode() {
    if (this.data.controlMethod !== 'phoneCode') return;
    return this.sendCode('securityReauth');
  },

  async verifySetPassword() {
    if (this.busy() || this.data.proofReady) return;
    const method = this.data.setPasswordMethod;
    if (!['wechat', 'phoneCode'].includes(method)) {
      this.setData({ errorMessage: '请选择微信或原验证手机号完成本人核验' });
      return;
    }
    const fields = { purpose: 'setPassword', method };
    if (method === 'phoneCode') {
      if (!this._controlChallenge || !/^\d{6}$/.test(this._secrets.setPasswordCode || '')) {
        this.setData({ errorMessage: '请先获取原手机验证码并填写6位码' });
        return;
      }
      fields.challengeId = this._controlChallenge;
      fields.code = this._secrets.setPasswordCode;
    }
    const ticket = session.capture();
    this.setData({ submitting: true, errorMessage: '', notice: '' });
    try {
      const proof = await accountEntry.verifyAccountControl(fields);
      if (this._unloaded || !session.alive(this, ticket)) return;
      this._proof = proof;
      this.clearSecrets();
      this.setData({ submitting: false, proofReady: true, notice: '本人核验已完成；请设置新的登录密码。证明仅在当前页面内存有效' });
    } catch (error) {
      if (!this._unloaded && session.alive(this, ticket)) {
        this.setData({ submitting: false, errorMessage: accountEntry.errorText(error, '本人核验未通过，请重新核对') });
      }
    }
  },

  onVerifySetPasswordCode() { return this.verifySetPassword(); },
  onUseWechatProof() { return this.verifySetPassword(); },

  async submitSetPassword() {
    if (this.busy()) return;
    if (!this._proof || !this.data.proofReady) {
      this.setData({ errorMessage: '请先完成本人核验' });
      return;
    }
    const password = this._secrets.newPassword || '';
    if (lengthOf(password) < 6 || lengthOf(password) > 64) {
      this.setData({ errorMessage: '新密码需为 6—64 个字符' });
      return;
    }
    if (password !== this._secrets.passwordRepeat) {
      this.setData({ errorMessage: '两次输入的新密码不一致' });
      return;
    }
    const username = this.data.usernameDraft.trim();
    if (!this.data.usernameSet && !this.data.phoneCredentialBound && !username) {
      this.setData({ errorMessage: '当前账号没有验证手机号，请同时设置唯一用户名' });
      return;
    }
    if (username && !accountEntry.normalizeUsername(username)) {
      this.setData({ errorMessage: '用户名需 2—24 位，仅含中文、字母、数字和下划线' });
      return;
    }
    const fields = {
      newPassword: password,
      proofId: this._proof.proofId,
      proofToken: this._proof.proofToken,
    };
    if (!this.data.usernameSet && username) fields.username = username;
    return this.runSecurityWrite('setAccountPassword', fields, '密码已设置');
  },

  async verifyPhoneControl() {
    if (this.busy() || this.data.proofReady) return;
    const phone = accountEntry.phoneE164(this.data.newPhone);
    if (!phone) {
      this.setData({ errorMessage: '请输入11位新手机号' });
      return;
    }
    const method = this.data.controlMethod;
    if (!['password', 'wechat', 'phoneCode'].includes(method)) {
      this.setData({ errorMessage: '请选择当前账号可用的一种核验方式' });
      return;
    }
    const fields = { purpose: 'changePhone', method, newPhoneE164: phone };
    if (method === 'password') {
      if (!this._secrets.currentPassword) {
        this.setData({ errorMessage: '请输入当前登录密码' });
        return;
      }
      fields.currentPassword = this._secrets.currentPassword;
    } else if (method === 'phoneCode') {
      if (!this._controlChallenge || !/^\d{6}$/.test(this._secrets.controlCode || '')) {
        this.setData({ errorMessage: '请先获取原验证手机码并填写6位码' });
        return;
      }
      fields.challengeId = this._controlChallenge;
      fields.code = this._secrets.controlCode;
    }
    const ticket = session.capture();
    this.setData({ submitting: true, errorMessage: '', notice: '' });
    try {
      const proof = await accountEntry.verifyAccountControl(fields);
      if (this._unloaded || !session.alive(this, ticket)) return;
      this._proof = Object.assign({ purpose: 'changePhone', newPhoneE164: phone, method }, proof);
      this.clearSecrets();
      this.setData({ submitting: false, proofReady: true, changeCodeReady: false, notice: '当前账号控制权已核验；请获取新手机验证码' });
    } catch (error) {
      if (!this._unloaded && session.alive(this, ticket)) {
        this.setData({ submitting: false, errorMessage: accountEntry.errorText(error, '当前账号核验未通过，请重新核对') });
      }
    }
  },

  onVerifyPhoneControl() { return this.verifyPhoneControl(); },

  onSendChangeCode() {
    if (!this.data.proofReady) {
      this.setData({ errorMessage: '请先核验当前账号控制权' });
      return;
    }
    return this.sendCode('changePhone');
  },

  async submitReplacePhone() {
    if (this.busy()) return;
    const phone = accountEntry.phoneE164(this.data.newPhone);
    if (!phone || !this._proof || this._proof.purpose !== 'changePhone' || this._proof.newPhoneE164 !== phone) {
      this.setData({ errorMessage: '新手机号或账号控制证明不完整，请重新核验' });
      return;
    }
    if (!this._changeChallenge || this._changeChallenge.phone !== phone || !/^\d{6}$/.test(this._secrets.changePhoneCode || '')) {
      this.setData({ errorMessage: '请获取新手机验证码并填写6位码' });
      return;
    }
    return this.runSecurityWrite('replaceLoginPhone', {
      newPhoneE164: phone,
      proofId: this._proof.proofId,
      proofToken: this._proof.proofToken,
      challengeId: this._changeChallenge.id,
      code: this._secrets.changePhoneCode,
    }, '验证手机号已更新');
  },

  async submitChangePassword() {
    if (this.busy()) return;
    const current = this._secrets.currentPassword || '';
    const password = this._secrets.newPassword || '';
    if (!current) {
      this.setData({ errorMessage: '请输入当前登录密码' });
      return;
    }
    if (lengthOf(password) < 6 || lengthOf(password) > 64) {
      this.setData({ errorMessage: '新密码需为 6—64 个字符' });
      return;
    }
    if (current === password) {
      this.setData({ errorMessage: '新密码不能与当前密码相同' });
      return;
    }
    if (password !== this._secrets.passwordRepeat) {
      this.setData({ errorMessage: '两次输入的新密码不一致' });
      return;
    }
    return this.runSecurityWrite('changeAccountPassword', { currentPassword: current, newPassword: password }, '登录密码已修改');
  },

  async runSecurityWrite(action, fields, successText) {
    if (this.data.reauthRequired) {
      this.clearPrivateSecurity();
      this.setData({ submitting: false, errorMessage: '请先重新认证并读取账号状态' });
      return;
    }
    const ticket = session.capture();
    this.clearSecrets();
    this.setData({ submitting: true, errorMessage: '', notice: '' });
    try {
      let result;
      if (action === 'setAccountPassword') result = await accountEntry.setAccountPassword(fields);
      else if (action === 'changeAccountPassword') result = await accountEntry.changeAccountPassword(fields);
      else if (action === 'replaceLoginPhone') result = await accountEntry.replaceLoginPhone(fields);
      else throw Object.assign(new Error('不支持的安全操作'), { code: 'INVALID_PARAM' });
      if (this._unloaded) return;
      const unchanged = result && result.changed === false && result.unchanged === true;
      this.clearPrivateSecurity();
      this.setData({ submitting: false, loaded: false, notice: unchanged ? '该手机号已是当前验证手机号，没有重复变更' : successText });
      if (!unchanged && result.requiresReauthentication) this.reauthenticate('安全操作已确认，请使用新凭证重新认证');
      else await this.loadState();
    } catch (error) {
      if (!this._unloaded && session.alive(this, ticket)) {
        const needsReauth = unknown(error) || ['UNAUTHORIZED', 'REAUTH_REQUIRED', 'SESSION_CHANGED'].includes(error && error.code);
        this.clearPrivateSecurity();
        if (needsReauth) {
          this.setData({
            submitting: false,
            loaded: false,
            reauthRequired: true,
            errorMessage: unknown(error)
              ? '操作结果尚未确认。请重新认证后读取本人账号状态；本次不会自动重发，也不会恢复已清除的秘密'
              : '安全操作未能在当前会话确认，请重新认证后读取本人状态',
          });
        } else {
          this.setData({ submitting: false, errorMessage: accountEntry.errorText(error, '安全操作未完成，请核对后重试') });
        }
      }
    }
  },

  reauthenticate(message) {
    if (this.busy()) return;
    this.clearPrivateSecurity();
    let localError = null;
    try { session.forgetRevokedAuthentication(); } catch (error) { localError = error; }
    if (message) wx.showToast({ title: message, icon: 'none' });
    if (localError) wx.showToast({ title: '远端已变更，本机清理异常；请重新认证', icon: 'none' });
    nav.entryBridge(this, { reason: 'expired' });
  },

  onReauthenticate() { this.reauthenticate(); },

  async beforeLeave() {
    return session.confirmLeave(this, this.dirty(), this.busy());
  },

  async onBack() {
    if (!await this.beforeLeave()) return;
    this.clearPrivateSecurity();
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else nav.entryBridge(this, {});
  },
});
