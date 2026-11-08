'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const invite = require('../../../utils/invite');
const nav = require('../../../utils/nav');
Page({
  data: { nightClass: '', loading: false, loaded: false, needsActivation: true, purchaseMode: 'disabled', tenantName: '', publicCode: '',
    submitting: false, errorMessage: '', notice: '', result: null, conflict: false, remoteName: '', pending: false, inputEpochs: [0] },
  onLoad() {
    this._inputEpoch = 0; this._activationCode = '';
    this._unwatch = session.subscribe(() => {
      if (session.capture().generation === this._ownSwitchGeneration) return;
      this._activationCode = ''; this._pending = null;
      this.setData({ tenantName: '', publicCode: '', result: null, loaded: false, pending: false, inputEpochs: [++this._inputEpoch] });
    });
    return this.refreshStatus();
  },
  onShow() { this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' }); },
  onUnload() { this._unloaded = true; this._activationCode = ''; this._pending = null; if (this._unwatch) this._unwatch(); },
  busy() { return this.data.loading || this.data.submitting; },
  async refreshStatus() {
    if (this.busy()) return;
    const ticket = session.capture(); this.setData({ loading: true, loaded: false, errorMessage: '' });
    try {
      const out = await session.ensureContext();
      if (this._unloaded || session.capture().generation !== ticket.generation) return;
      const a = session.authState();
      if (!a.contextToken) { if (out && out.url) wx.redirectTo({ url: out.url }); else nav.entryBridge(this, {}); return; }
      const current = session.capture();
      const v = await call('activationService', { action: 'status', schemaVersion: 2, contextToken: a.contextToken });
      if (!session.alive(this, current)) return;
      if (!v || typeof v.needsActivation !== 'boolean' || !['disabled', 'simulation'].includes(v.purchaseMode)) throw new Error('开通状态协议暂不可用');
      this._r4 = a.contractRevision === '2.1-r4';
      let name = '';
      if (this._r4 && v.needsActivation) {
        const p = await session.readIdentityDrafts();
        if (!session.alive(this, current)) return;
        const owner = p.identities.owner;
        if (p.selectedIdentity !== 'owner' || !owner.profileComplete || !owner.agentDraft || typeof owner.agentDraft.tenantDisplayName !== 'string' || !owner.agentDraft.tenantDisplayName.trim()) throw new Error('老板资料尚未保存，请返回完善');
        name = owner.agentDraft.tenantDisplayName; this._onboardingVersion = p.onboardingVersion;
      }
      this._initialName = name;
      this.setData({ loaded: true, needsActivation: v.needsActivation, purchaseMode: v.purchaseMode, tenantName: name, conflict: false, remoteName: '' });
    } catch (e) { if (!this._unloaded && session.capture().generation === ticket.generation) this.setData({ errorMessage: e.message || '读取开通资料失败，不能提交' }); }
    finally { if (!this._unloaded && session.capture().generation === ticket.generation) this.setData({ loading: false }); }
  },
  onInput(e) {
    if (this.busy() || this.data.result || this.data.pending) return;
    const k = e.currentTarget.dataset.field, value = String(e.detail.value || '');
    if (k === 'activationCode') this._activationCode = value.trim();
    else if (k === 'tenantName') this.setData({ tenantName: value });
    else if (k === 'publicCode') this.setData({ publicCode: value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, invite.CODE_MAX) });
  },
  onRedeem() { return this.redeem(false); },
  onRetryRedeem() { return this.redeem(true); },
  async redeem(retry) {
    if (this.busy() || !this.data.loaded || this.data.result || this.data.conflict) return;
    if (this._pending && !retry) { this.setData({ errorMessage: '上次开通结果未知，请先核对或重试原请求' }); return; }
    const a = session.authState(), name = this.data.tenantName.trim(), publicCode = invite.normalizeCode(this.data.publicCode);
    if (!this._pending) {
      if (!this._activationCode || !name || Array.from(name).length > 50 || !invite.isAgentCode(publicCode)) { this.setData({ errorMessage: '请填开通码、1—50字代理名及6位公开码' }); return; }
      if (this._r4 && (!Number.isSafeInteger(this._onboardingVersion) || this._onboardingVersion < 1)) { this.setData({ errorMessage: '草稿版本未就绪，请重新读取' }); return; }
      this._pending = { action: 'redeemActivation', schemaVersion: 2, contextToken: a.contextToken, activationCode: this._activationCode,
        tenantName: name, publicAgentCode: publicCode, clientRequestId: session.requestId() };
      if (this._r4) this._pending.expectedOnboardingVersion = this._onboardingVersion;
    }
    const ticket = session.capture();
    this.setData({ submitting: true, errorMessage: '', notice: '' });
    try {
      const v = await call('activationService', this._pending);
      if (!session.alive(this, ticket)) return;
      if (!v || typeof v.tenantId !== 'string' || !v.tenantId || this._r4 && (!Number.isSafeInteger(v.onboardingVersion) || v.onboardingVersion < this._onboardingVersion)) throw new Error('开通结果未确认，请核对');
      this._pending = null; this._activationCode = '';
      this.setData({ result: { publicCode: v.publicCode || publicCode }, pending: false, inputEpochs: [++this._inputEpoch], notice: '开通已确认，正在重新核实经营身份' });
    } catch (e) {
      if (session.alive(this, ticket)) {
        if (e.code && !['NETWORK_ERROR', 'RETRYABLE'].includes(e.code)) this._pending = null;
        this.setData({ pending: !!this._pending, conflict: e.code === 'VERSION_CONFLICT', errorMessage: e.message || '开通结果未知，不会自动重发' });
      }
    } finally { if (session.alive(this, ticket)) this.setData({ submitting: false }); }
    if (session.alive(this, ticket) && this.data.result) return this.onEnterBusiness();
  },
  async onCheckVersion() {
    if (this.busy()) return;
    const ticket = session.capture(); this.setData({ loading: true });
    try {
      const v = await session.readIdentityDrafts();
      if (!session.alive(this, ticket)) return;
      const d = v.identities.owner.agentDraft;
      if (!d || typeof d.tenantDisplayName !== 'string') throw new Error('草稿响应不完整');
      this._remoteVersion = v.onboardingVersion; this.setData({ remoteName: d.tenantDisplayName || '未填写' });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ errorMessage: e.message }); }
    finally { if (session.alive(this, ticket)) this.setData({ loading: false }); }
  },
  async onAdoptVersion() {
    if (this.busy() || !this._remoteVersion) return;
    const ticket = session.capture(), answer = await wx.showModal({ title: '核对草稿版本', content: '保留本地名称及公开码，采用已读取的远端版本；不会自动开通。', confirmText: '采用版本' });
    if (!answer.confirm || !session.alive(this, ticket)) return;
    this._onboardingVersion = this._remoteVersion; this._pending = null;
    this.setData({ conflict: false, pending: false, remoteName: '', errorMessage: '已采用远端版本，请重新明确提交' });
  },
  async onEnterBusiness() {
    if (this.busy() || this.data.needsActivation && !this.data.result) return;
    const a = session.authState(), accountId = a.accountId || a.accountRef, generation = session.capture().generation;
    this.setData({ submitting: true, errorMessage: '' });
    this._ownSwitchGeneration = generation + 1;
    try {
      const url = await session.switchAccountIdentity('owner');
      if (!this._unloaded && session.capture().generation === generation + 1 && (session.authState().accountId || session.authState().accountRef) === accountId) wx.redirectTo({ url });
    } catch (e) { if (!this._unloaded && session.capture().generation === generation + 1) this.setData({ errorMessage: '开通状态保留；身份核实未完成：' + e.message }); }
    finally { this._ownSwitchGeneration = null; if (!this._unloaded && session.capture().generation === generation + 1) this.setData({ submitting: false }); }
  },
  beforeLeave() { return session.confirmLeave(this, !this.data.result && !!(this._activationCode || this.data.publicCode || this.data.tenantName !== this._initialName), this.busy()); },
});
