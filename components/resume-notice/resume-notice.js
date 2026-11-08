'use strict';
/**
 * R3-A01：保持登录未启用提示（轻量信息行）。
 *
 * 仅在 contextReady 成立且持久恢复未确认（enabling/needsRetry）时显示；
 * 重试只刷新本组件，不跳页、不清草稿、不阻塞页面缓冲。
 */
const session = require('../../utils/session-state');

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  options: { addGlobalClass: true },
  data: { visible: false, text: '', errorText: '', canRetry: false, retrying: false },
  lifetimes: {
    attached() { this.refreshTheme();
      this._unsubscribe = session.subscribeState(() => this.refresh());
      this.refresh();
    },
    detached() {
      if (this._unsubscribe) this._unsubscribe();
      this._unsubscribe = null;
    },
  },
  pageLifetimes: {
    show() { this.refreshTheme();  this.refresh(); },
  },
  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    refresh() {
      const info = session.resumeNotice();
      this.setData({
        visible: info.visible,
        text: info.text,
        errorText: info.errorText,
        canRetry: info.retryAllowed && !this.data.retrying,
      });
    },
    async onRetry() {
      if (this.data.retrying) return;
      this.setData({ retrying: true, canRetry: false });
      try {
        await session.retryPersistentLogin();
      } catch (err) {
        /* 错误经 resumeNotice().errorText 呈现，不吞业务状态。 */
      }
      this.setData({ retrying: false });
      this.refresh();
    },
  },
});
