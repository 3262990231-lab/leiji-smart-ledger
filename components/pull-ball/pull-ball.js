/**
 * 第 25 轮 B25-2：**下拉球**组件。
 *
 * 只渲染球 + 文案；状态由页面从 `refresherstatuschange` 透传：
 *   idle / pulling → 下拉刷新；canRefresh → 松手刷新；refreshing → 正在刷新…；done → 已刷新。
 * 图案与动画在 `pull-ball.wxss`（线 A）；组件不发请求、不碰 scroll-view。
 */

'use strict';

const TEXT = {
  idle: '下拉刷新',
  pulling: '下拉刷新',
  canRefresh: '松手刷新',
  refreshing: '正在刷新…',
  done: '已刷新',
};

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this.refreshTheme(); } },
  options: {
    addGlobalClass: true,
  },

  properties: {
    status: { type: String, value: 'idle' },
  },

  data: {
    text: TEXT.idle,
  },

  observers: {
    status() {
      // 读 this.data.status（WeChat 会把新值当参数传，但读 data 两种运行时都成立）
      this.setData({ text: this.textOf(this.data.status) });
    },
  },

  lifetimes: {
    attached() { this.refreshTheme();
      this.setData({ text: this.textOf(this.data.status) });
    },
  },

  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    /** status → 文案；认不出的状态退回 idle（不抛错） */
    textOf(status) {
      return TEXT[status] || TEXT.idle;
    },
  },
});
