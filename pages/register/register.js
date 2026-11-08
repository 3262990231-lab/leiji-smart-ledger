'use strict';
// R4旧资料路径仅合法兼容桥：不再直接调用旧注册/绑定旁路，不消费外部权限参数。
const session = require('../../utils/session-state');
const nav = require('../../utils/nav');
Page({
  data: { waiting: true, errorMessage: '' },
  onLoad() {
    this._unloaded = false;
    if (this._loadStarted) return this._loadPromise;
    this._loadStarted = true;
    this._loadPromise = this.continueEntry();
    return this._loadPromise;
  },
  onUnload() { this._unloaded = true; },
  async continueEntry() {
    if (!session.authState().sessionToken) { this.leave({}); return; }
    const generation = session.capture().generation;
    this.setData({ waiting: true, errorMessage: '' });
    try {
      const out = await session.continueEntry();
      if (!this.active(generation)) return;
      if (out && out.url) this.leave(out.url, generation);
      else this.leave({}, generation);
    } catch (e) {
      if (this.active(generation)) this.setData({ waiting: false, errorMessage: '暂时无法继续进入，请返回安全入口后重试。' });
    }
  },
  active(generation) {
    return !this._unloaded && (!generation || session.capture().generation === generation);
  },
  leave(target, generation) {
    if (!this.active(generation) || this._navigated) return false;
    this._navigated = true;
    if (typeof target === 'string') wx.redirectTo({ url: target });
    else nav.entryBridge(this, target || {});
    return true;
  },
  onRetry() {
    if (this.data.waiting || this._unloaded) return;
    this._loadPromise = this.continueEntry();
    return this._loadPromise;
  },
  onBack() {
    if (this._unloaded) return;
    nav.entryBridge(this, {});
  },
});
