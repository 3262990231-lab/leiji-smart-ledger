'use strict';
const session = require('../../../utils/session-state');
Page({
  data: { nightClass: '', loading: false, loadError: '', available: true },
  onLoad() { this.setData({ nightClass: session.themeOf() ? 'jade--night' : '', loading: false, available: true }); },
  onShow() { this.setData({ nightClass: session.themeOf() ? 'jade--night' : '' }); },
  onShareAppMessage() { return { title: '绿创 · 服务与记录', path: '/pages/index/index' }; },
  onUnload() { this._unloaded = true; },
});
