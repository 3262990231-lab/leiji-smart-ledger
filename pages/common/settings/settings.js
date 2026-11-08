'use strict';
// R2兼容旧路由：一次redirect，不新压栈。夜间保存已迁到“我的”。
const session = require('../../../utils/session-state');
Page({
  data: { loading: true, loadError: '' },
  onLoad() { return this.routeToMine(); },
  onUnload() { this._unloaded = true; },
  async routeToMine(retry) {
    if (this._routing || this._redirected) return;
    this._routing = true; this.setData({ loading: true, loadError: '' });
    try {
      const out = await session.ensureContext({ retry: retry === true });
      if (this._unloaded) return;
      this._redirected = true;
      wx.redirectTo({ url: out && out.url && !out.pendingLogin ? '/pages/common/mine/mine' : '/pages/account/login/login',
        fail: () => { this._redirected = false; if (!this._unloaded) this.setData({ loading: false, loadError: '页面打开失败，请重试' }); } });
    } catch (e) { if (!this._unloaded) this.setData({ loading: false, loadError: e.message || '恢复登录失败，请重试' }); }
    finally { this._routing = false; }
  },
  onRetry() { return this.routeToMine(true); },
});
