'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
Page({
  data: { nightClass: '', loading: true, loadError: '', configured: false, email: '' },
  onLoad() {
    this._unwatch = session.watchPage(this, () => { this.setData({ email: '', configured: false }); this.loadContact(); });
    return this.loadContact();
  },
  onShow() { this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' }); },
  onUnload() { this._unloaded = true; if (this._unwatch) this._unwatch(); },
  async loadContact() {
    const ticket = session.capture(); this.setData({ loading: true, loadError: '' });
    try {
      const data = await call('tenantSettings', { action: 'publicInfo', schemaVersion: 2 });
      if (!session.alive(this, ticket)) return;
      if (!data || data.contactEmail !== 'zzj5635@163.com') throw new Error('联系配置暂不可用，请重试');
      this.setData({ loading: false, configured: true, email: data.contactEmail });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ loading: false, loadError: e.message || '读取失败，请重试' }); }
  },
  onCopyEmail() {
    if (!this.data.configured || !this.data.email) return;
    wx.setClipboardData({ data: this.data.email, success: () => { if (!this._unloaded) wx.showToast({ title: '邮箱已复制', icon: 'success' }); },
      fail: () => { if (!this._unloaded) this.setData({ loadError: '复制失败，请重试' }); } });
  },
});
