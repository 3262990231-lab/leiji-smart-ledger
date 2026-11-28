/**
 * JADE-02-A03-R3：jade 确认层（danger / 普通确认 / 可编辑输入）。
 *
 * 属性：visible / mode('confirm'|'input') / danger / title / subject / message /
 *       confirmText / cancelText / value / placeholder / maxlength
 * 事件：confirm（detail `{value}`）/ cancel
 *
 * 组件只做呈现与输入收集；确认 / 取消后的业务分支由页面（dialog-mixin.openDialog）决定。
 */
'use strict';

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this.refreshTheme(); } },
  lifetimes: { attached() { this.refreshTheme(); } },
  options: {
    addGlobalClass: true,
  },

  properties: {
    visible: { type: Boolean, value: false },
    mode: { type: String, value: 'confirm' },
    danger: { type: Boolean, value: false },
    title: { type: String, value: '' },
    subject: { type: String, value: '' },
    message: { type: String, value: '' },
    confirmText: { type: String, value: '确认' },
    cancelText: { type: String, value: '取消' },
    hideCancel: { type: Boolean, value: false },
    value: { type: String, value: '' },
    placeholder: { type: String, value: '' },
    maxlength: { type: Number, value: -1 },
  },

  data: {
    draft: '',
  },

  observers: {
    value(next) {
      this.setData({ draft: String(next === null || next === undefined ? '' : next) });
    },
  },

  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    onInput(e) {
      this.setData({ draft: (e && e.detail && e.detail.value) || '' });
    },

    onConfirm() {
      this.triggerEvent('confirm', { value: this.data.draft });
    },

    onCancel() {
      this.triggerEvent('cancel');
    },

    /** 点白卡本体：吸收掉，不冒到遮罩上变“取消” */
    noop() {},
  },
});
