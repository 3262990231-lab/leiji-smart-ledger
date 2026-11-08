'use strict';

const accountEntry = require('../../../utils/account-entry');
const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');

const USERNAME_ERROR = '用户名需 2—24 位，仅含中文、字母、数字和下划线';
const PASSWORD_ERROR = '密码需 6—64 个字符，请勿在首尾添加无意义空格';
const DISPLAY_NAME_ERROR = '个人称呼需为 1—50 个字';
const CONTACT_PHONE_ERROR = '联系手机请留空或填写 11 位数字';
const USER_PROFILE_ERROR = '门店 / 姓名需为 1—30 个字，门店地址不超过 60 个字';
const OWNER_PROFILE_ERROR = '代理名称需为 1—50 个字';
const SECRET_KEYS = ['password', 'passwordRepeat'];

function lengthOf(value) {
  return Array.from(String(value || '')).length;
}

function trimmed(value) {
  return String(value || '').trim();
}

function routeForStep(step) {
  if (step === 'registerAccount') return '/pages/account/register/register';
  if (step === 'chooseIdentity') return '/pages/account/identity/identity';
  if (step === 'customerProfile' || step === 'ownerProfile') return '/pages/account/onboarding/onboarding';
  if (step === 'bindAgent') return '/pages/account/bind/bind';
  if (step === 'activateOwner') return '/pages/account/activation/activation';
  return '';
}

function unknownCode(error) {
  return !!error && ['NETWORK_ERROR', 'RETRYABLE', 'AUTH_RESULT_UNKNOWN', 'CONTRACT_MISSING'].includes(error.code);
}

Page({
  data: {
    theme: '',
    loading: true,
    optionsReady: false,
    pendingRegistration: false,
    username: '',
    identity: '',
    displayName: '',
    contactPhone: '',
    entryPhone: false,
    shopName: '',
    shopAddress: '',
    tenantDisplayName: '',
    termsAvailable: false,
    termsText: '',
    privacyText: '',
    consentAccepted: false,
    submitting: false,
    writePending: false,
    inputEpochs: [0],
    errorMessage: '',
    notice: '',
  },

  onLoad() {
    this._secrets = { password: '', passwordRepeat: '' };
    this._inputEpoch = 0;
    this._initial = '';
    this._writeStarted = false;
    this._registrationSucceeded = false;
    this._unwatch = session.subscribe(() => {
      if (this._unloaded) return;
      const auth = session.authState();
      const successfulTransition = this._writeStarted && auth.entryFoundation === true &&
        ['bindAgent', 'activateOwner'].includes(auth.nextStep);
      if (this._registrationSucceeded || successfulTransition) return;
      this.clearSecrets();
      this.setData({
        pendingRegistration: false,
        optionsReady: false,
        username: '',
        identity: '',
        displayName: '',
        contactPhone: '',
        entryPhone: false,
        shopName: '',
        shopAddress: '',
        tenantDisplayName: '',
        consentAccepted: false,
        writePending: false,
        submitting: false,
        errorMessage: '账号状态已变化，请重新进入',
        notice: '',
      });
    });
    return this.initialize();
  },

  onShow() {
    const a = session.authState();
    this.setData({ theme: session.themeOf(a.accountId || a.accountRef) });
    if (this._leaving || this.data.loading || this.data.submitting) return;
    if (a.entryFoundation && a.nextStep && a.nextStep !== 'registerAccount') {
      const next = routeForStep(a.nextStep);
      if (next && next !== '/pages/account/register/register') this.leaveRegistration(next);
    }
  },

  onUnload() {
    this._unloaded = true;
    this.clearSecrets();
    this._registrationOptions = null;
    if (this._unwatch) this._unwatch();
  },

  busy() {
    return this.data.loading || this.data.submitting;
  },

  clearSecrets() {
    this._secrets = { password: '', passwordRepeat: '' };
    this._inputEpoch += 1;
    if (!this._unloaded) this.setData({ inputEpochs: [this._inputEpoch] });
  },

  hasSecrets() {
    return SECRET_KEYS.some(key => !!this._secrets[key]);
  },

  formSignature() {
    return JSON.stringify([
      this.data.username,
      this.data.identity,
      this.data.displayName,
      this.data.contactPhone,
      this.data.shopName,
      this.data.shopAddress,
      this.data.tenantDisplayName,
      this.data.consentAccepted,
    ]);
  },

  dirty() {
    return (!!this._initial && this.formSignature() !== this._initial) || this.hasSecrets();
  },

  async initialize() {
    const ticket = session.capture();
    this.setData({ loading: true, errorMessage: '', notice: '' });
    try {
      const options = await accountEntry.getRegistrationOptions();
      if (this._unloaded || !session.isCurrent(ticket)) return;
      this._registrationOptions = options;
      const terms = options.terms;
      const methods = options.methods;
      const termsAvailable = !!(terms && terms.available === true && terms.termsVersion && terms.privacyVersion &&
        terms.termsText && terms.privacyText);
      const usernameAvailable = !!(methods && methods.username && methods.username.available === true);

      let pendingRegistration = false;
      let initial = {};
      const a = session.authState();
      if (a.sessionToken) {
        if (!a.entryFoundation) {
          this.setData({ loading: false, errorMessage: '当前账号已经完成注册，请返回本人业务页面' });
          return;
        }
        if (a.nextStep !== 'registerAccount') {
          const next = routeForStep(a.nextStep);
          if (next && next !== '/pages/account/register/register') wx.redirectTo({ url: next });
          else this.setData({ loading: false, errorMessage: '当前账号步骤无法继续注册，请返回入口重新验证' });
          return;
        }
        const view = await session.getEntryOnboarding();
        if (this._unloaded || !session.isCurrent(ticket)) return;
        if (view.nextStep !== 'registerAccount') {
          const next = routeForStep(view.nextStep);
          if (next) wx.redirectTo({ url: next });
          return;
        }
        pendingRegistration = true;
        const entryPhone = session.entryPhone();
        const profilePhone = view.personalProfile && view.personalProfile.contactPhone || '';
        initial = {
          displayName: view.personalProfile && view.personalProfile.displayName || '',
          contactPhone: profilePhone || entryPhone,
          entryPhone: !profilePhone && !!entryPhone,
        };
        const remembered = session.authState().registrationConsent;
        if (remembered && remembered.termsVersion === terms.termsVersion &&
            remembered.privacyVersion === terms.privacyVersion) {
          initial.consentAccepted = true;
        }
      }

      const reason = methods && methods.username && methods.username.reason;
      const unavailableText = !termsAvailable
        ? '正式服务条款及隐私政策尚未配置，新账号暂不可用；已有账号仍可登录'
        : !usernameAvailable
          ? (reason === 'PROVIDER_UNAVAILABLE' ? '账号注册服务暂不可用；已有账号仍可登录' : '注册配置尚未就绪，新账号暂不可用')
          : '';
      this.setData(Object.assign({
        loading: false,
        optionsReady: termsAvailable && usernameAvailable,
        pendingRegistration,
        termsAvailable,
        termsText: terms.termsText || '',
        privacyText: terms.privacyText || '',
        errorMessage: unavailableText,
      }, initial));
      this._initial = this.formSignature();
    } catch (error) {
      if (!this._unloaded && session.isCurrent(ticket)) {
        this._registrationOptions = null;
        this.setData({
          loading: false,
          optionsReady: false,
          errorMessage: error && error.code === 'REGISTRATION_UNAVAILABLE'
            ? accountEntry.errorText(error)
            : '注册配置暂不可用，新账号注册关闭；已有账号仍可登录',
        });
      }
    }
  },

  onInput(event) {
    if (this.busy() || this.data.writePending) return;
    const field = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.field;
    const value = String(event && event.detail && event.detail.value || '');
    if (field === 'password' || field === 'passwordRepeat') {
      this._secrets[field] = value;
      return;
    }
    if (!['username', 'displayName', 'contactPhone', 'shopName', 'shopAddress', 'tenantDisplayName'].includes(field)) return;
    this.setData({ [field]: value, errorMessage: '', notice: '' });
  },

  onIdentity(event) {
    if (this.busy() || this.data.writePending) return;
    const identity = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.identity;
    if (!['user', 'owner'].includes(identity)) return;
    this.setData({ identity, errorMessage: '', notice: '' });
  },

  onConsent(event) {
    if (this.busy() || this.data.writePending) return;
    const values = event && event.detail && event.detail.value;
    this.setData({ consentAccepted: Array.isArray(values) && values.includes('accepted'), errorMessage: '' });
  },

  consent() {
    const terms = this._registrationOptions && this._registrationOptions.terms;
    return {
      termsVersion: terms.termsVersion,
      privacyVersion: terms.privacyVersion,
    };
  },

  validate() {
    if (!this.data.optionsReady || !this._registrationOptions) return '注册配置暂不可用，新账号注册关闭';
    const username = trimmed(this.data.username);
    if (!accountEntry.normalizeUsername(username)) return USERNAME_ERROR;
    const password = this._secrets.password || '';
    if (lengthOf(password) < 6 || lengthOf(password) > 64) return PASSWORD_ERROR;
    if (password !== this._secrets.passwordRepeat) return '两次输入的密码不一致';
    if (!['user', 'owner'].includes(this.data.identity)) return '请选择客户或老板身份';
    const displayName = trimmed(this.data.displayName);
    const contactPhone = trimmed(this.data.contactPhone);
    if (!displayName || lengthOf(displayName) > 50) return DISPLAY_NAME_ERROR;
    if (contactPhone && !/^\d{11}$/.test(contactPhone)) return CONTACT_PHONE_ERROR;
    if (this.data.identity === 'user') {
      const shopName = trimmed(this.data.shopName), shopAddress = trimmed(this.data.shopAddress);
      if (!shopName || lengthOf(shopName) > 30 || lengthOf(shopAddress) > 60) return USER_PROFILE_ERROR;
    } else if (!trimmed(this.data.tenantDisplayName) || lengthOf(trimmed(this.data.tenantDisplayName)) > 50) {
      return OWNER_PROFILE_ERROR;
    }
    if (!this.data.consentAccepted) return '请先阅读并同意正式服务条款与隐私政策';
    return '';
  },

  payload() {
    const identity = this.data.identity;
    return {
      username: trimmed(this.data.username),
      password: this._secrets.password,
      identity,
      personalProfile: {
        displayName: trimmed(this.data.displayName),
        contactPhone: trimmed(this.data.contactPhone),
      },
      identityProfile: identity === 'user'
        ? { shopName: trimmed(this.data.shopName), shopAddress: trimmed(this.data.shopAddress) }
        : { tenantDisplayName: trimmed(this.data.tenantDisplayName) },
      registrationConsent: this.consent(),
    };
  },

  leaveRegistration(url) {
    const target = String(url || '');
    if (!target) return false;
    this._leaving = true;
    wx.reLaunch({
      url: target,
      fail: () => wx.redirectTo({ url: target }),
    });
    return true;
  },

  showRegistrationSuccess() {
    if (this._successPromptOpen) return Promise.resolve();
    this._successPromptOpen = true;
    return new Promise(resolve => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this._successPromptOpen = false;
        resolve();
      };
      let request;
      try {
        request = wx.showModal({
          title: '注册成功',
          content: '账号已创建，确认后进入下一步。',
          showCancel: false,
          confirmText: '继续',
          success: done,
          fail: done,
        });
      } catch (error) {
        done();
        return;
      }
      if (request && typeof request.then === 'function') request.then(done, done);
    });
  },

  async leaveRegistrationAfterSuccess(url) {
    const target = String(url || '');
    if (!target || this._unloaded) return false;
    await this.showRegistrationSuccess();
    if (this._unloaded) return false;
    return this.leaveRegistration(target);
  },

  async onSubmit() {
    if (this.busy() || this.data.writePending) return;
    const validation = this.validate();
    if (validation) {
      this.setData({ errorMessage: validation, notice: '' });
      return;
    }
    const ticket = session.capture();
    const input = this.payload();
    this._writeStarted = true;
    this.setData({ submitting: true, writePending: true, errorMessage: '', notice: this.data.pendingRegistration ? '正在完成本人注册…' : '正在创建基础账号…' });
    try {
      const outcome = this.data.pendingRegistration
        ? await accountEntry.completeRegistration(input, this._registrationOptions)
        : await accountEntry.registerUsername(input, this._registrationOptions);
      if (!outcome || !outcome.url) throw Object.assign(new Error('注册后步骤不完整'), { code: 'CONTRACT_MISSING' });
      this._registrationOutcome = outcome;
      this._registrationSucceeded = true;
      this.clearSecrets();
      if (this._unloaded) return;
      await this.leaveRegistrationAfterSuccess(outcome.url);
    } catch (error) {
      if (!this._unloaded) {
        const unknown = unknownCode(error);
        if (unknown) this.clearSecrets();
        const reloadable = this.data.pendingRegistration && ['VERSION_CONFLICT', 'SESSION_CHANGED', 'UNAUTHORIZED', 'NETWORK_ERROR', 'RETRYABLE', 'AUTH_RESULT_UNKNOWN'].includes(error && error.code);
        const failedText = error && error.code === 'USERNAME_TAKEN'
          ? '用户名已被使用。如果这是你刚才提交的账号，请返回登录，用该用户名和密码登录核实'
          : accountEntry.errorText(error, '注册未完成，请核对后重试');
        this.setData({
          submitting: false,
          writePending: !!unknown,
          errorMessage: unknown
            ? (this.data.pendingRegistration
              ? '注册结果尚未确认。请重新读取本人状态核实；本次不会自动重发，也不会恢复已清除的密码。'
              : '注册结果尚未确认。请返回登录并用刚设置的用户名和密码核实；本次不会自动重发，也不会恢复已清除的密码。')
            : failedText,
          notice: reloadable ? '可重新读取账号状态，不会重复提交注册' : '',
        });
      }
    } finally {
      if (!this._unloaded && !this.data.writePending) this.setData({ submitting: false });
      this._writeStarted = false;
    }
  },

  async onReloadState() {
    if (this.busy()) return;
    if (!this.data.pendingRegistration) return this.initialize();
    this.setData({ loading: true, errorMessage: '', notice: '' });
    const ticket = session.capture();
    try {
      const view = await session.getEntryOnboarding();
      if (this._unloaded || !session.isCurrent(ticket)) return;
      if (view.nextStep !== 'registerAccount') {
        const next = routeForStep(view.nextStep);
        if (next) { wx.redirectTo({ url: next }); return; }
      }
      this.setData({ loading: false, writePending: false, submitting: false, errorMessage: '', notice: '账号仍未完成注册，请重新填写并手动提交；不会自动重发' });
      this.clearSecrets();
    } catch (error) {
      if (!this._unloaded && session.isCurrent(ticket)) {
        this.setData({ loading: false, errorMessage: accountEntry.errorText(error, '账号状态暂时无法读取，请重新认证后再核实') });
      }
    }
  },

  async beforeLeave() {
    return session.confirmLeave(this, this.dirty(), this.busy());
  },

  async onBack() {
    if (!await this.beforeLeave()) return;
    this.clearSecrets();
    if (this.data.pendingRegistration) {
      session.cancelAuthentication(session.capture());
      nav.entryBridge(this, {});
      return;
    }
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack({ delta: 1 });
    else nav.entryBridge(this, {});
  },
});
