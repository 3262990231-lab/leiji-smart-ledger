/**
 * JADE-02-A03-R3：同一视觉体系中的**五态块**（R3 第 10 项）。
 *
 * 属性：state（empty|loading|error|forbidden|debt）、title、message、actionText、actionKind、icon（可选）
 * 事件：action（detail `{state}`）—— 由页面决定“刷新 / 重新加载 / 回到我的页面”。
 *
 * 默认文案 = 目标稿原句（atlas `states` 页 L2022-2023）；页面可按页替换**名词**
 * （订单→流水 / 待确认），结构与按钮层级不放宽。
 * 图标：empty / error / forbidden 三态必须有图标（X 同源入库：clipboard-list / state-wifi-off /
 * state-shield-check，30px 显示）；`slot name="icon"` 留给后续替换。
 */
'use strict';

const ICON_EMPTY = '/images/jade/active/clipboard-list.png';
const ICON_ERROR = '/images/jade/active/state-wifi-off.png';
const ICON_FORBIDDEN = '/images/jade/active/state-shield-check.png';

const DEFAULTS = {
  empty: {
    title: '还没有订单',
    message: '有新的补油申报时，会显示在这里。',
    actionText: '刷新',
    actionKind: 'ghost',
    icon: ICON_EMPTY,
    note: '',
  },
  loading: {
    title: '',
    message: '正在读取订单…',
    actionText: '',
    actionKind: '',
    icon: '',
    note: '',
  },
  error: {
    title: '暂时没能加载',
    message: '已填写的内容仍保留，请检查网络后重试。',
    actionText: '重新加载',
    actionKind: 'primary',
    icon: ICON_ERROR,
    note: '',
  },
  forbidden: {
    title: '当前身份无法查看',
    message: '请联系管理员核实权限。',
    actionText: '回到我的页面',
    actionKind: 'primary',
    icon: ICON_FORBIDDEN,
    note: '',
  },
  debt: {
    title: '暂不能提交新申报',
    message: '当前欠款已触发申报限制。请联系管理员核实；本页不提供在线还款。',
    actionText: '',
    actionKind: '',
    icon: '',
    note: '已填写的内容仍保留',
  },
};

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this.refreshTheme(); } },
  options: {
    addGlobalClass: true,
  },

  properties: {
    state: { type: String, value: 'empty' },
    title: { type: String, value: '' },
    message: { type: String, value: '' },
    actionText: { type: String, value: '' },
    actionKind: { type: String, value: '' },
    icon: { type: String, value: '' },
  },

  data: {
    view: Object.assign({ state: 'empty' }, DEFAULTS.empty),
  },

  observers: {
    'state, title, message, actionText, actionKind, icon'() {
      this.resolve();
    },
  },

  lifetimes: {
    attached() { this.refreshTheme();
      this.resolve();
    },
  },

  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    /** 属性 → 展示字段：页面只覆盖它给的，其余用目标稿默认句 */
    resolve() {
      const state = this.data.state || 'empty';
      const base = DEFAULTS[state] || DEFAULTS.empty;
      this.setData({
        view: {
          state: state,
          stateClass: 'jade-state--' + state,
          title: this.data.title || base.title,
          message: this.data.message || base.message,
          actionText: this.data.actionText || base.actionText,
          actionKind: this.data.actionKind || base.actionKind,
          icon: this.data.icon || base.icon,
          note: base.note,
        },
      });
    },

    onAction() {
      this.triggerEvent('action', { state: this.data.state });
    },
  },
});
