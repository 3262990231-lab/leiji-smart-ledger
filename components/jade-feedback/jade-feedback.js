/**
 * JADE-02-A03-R3：jade 域内 toast / loading 的**纯展示**组件。
 *
 * 属性（全部由页面 feedback-mixin 驱动，组件自己不计时、不 setData）：
 *   toastVisible / toastText / toastKind（info|success|error）
 *   loadingVisible / loadingText
 *
 * 为什么不是 `wx.showToast`：目标稿的提示层要和墨玉页面同一视觉体系（R3 第 10 项），
 * 系统 toast / loading 的样式不受控。行为语义不变（自动消失 / 有遮罩防连点）。
 */
'use strict';

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },
},
  pageLifetimes: { show() { this.refreshTheme(); } },
  lifetimes: { attached() { this.refreshTheme(); } },
  options: {
    addGlobalClass: true,
  },

  properties: {
    toastVisible: { type: Boolean, value: false },
    toastText: { type: String, value: '' },
    toastKind: { type: String, value: 'info' },
    loadingVisible: { type: Boolean, value: false },
    loadingText: { type: String, value: '处理中…' },
  },

  data: {
    // 类名判据常量：WXML 里不写裸字面量（selfcheck 第 7 节类覆盖检查）
    kindError: 'error',
    kindSuccess: 'success',
  },
});
