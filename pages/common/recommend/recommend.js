'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
Page({
  data: { nightClass: '', loading: false, loadError: '', available: true, publicAgentCode: '', sharePath: '/pages/index/index' },
  onLoad() {
    this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' });
    this.loadShareCode();
  },
  onShow() {
    this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' });
    if (!this.data.publicAgentCode) this.loadShareCode();
  },
  async loadShareCode() {
    const identity = session.currentIdentity();
    const auth = session.authState();
    if (!identity || identity.role !== 'admin' || !auth.contextToken) return;
    try {
      const data = await call('tenantSettings', {
        action: 'get', schemaVersion: 2, contextToken: auth.contextToken,
      });
      const code = data && /^[A-Z0-9]{6}$/.test(String(data.publicAgentCode || ''))
        ? String(data.publicAgentCode).toUpperCase() : '';
      this.setData({
        publicAgentCode: code,
        sharePath: code ? '/pages/index/index?c=' + code : '/pages/index/index',
        available: !!code,
        loadError: code ? '' : '代理码暂不可用，分享后需对方手动填写代理码。',
      });
    } catch (err) {
      this.setData({ available: false, loadError: '代理码暂不可用，分享后需对方手动填写代理码。' });
    }
  },
  onShareAppMessage() {
    const code = this.data.publicAgentCode;
    return {
      title: code ? '磊记 · 服务与记录（代理码 ' + code + '）' : '磊记 · 服务与记录',
      path: code ? '/pages/index/index?c=' + code : '/pages/index/index',
    };
  },
  onUnload() { this._unloaded = true; },
});
