/**
 * 第 20 轮 B20-4 建立；**第 21 轮 B21-1 升级为"填写 + 摘要同源"** ——
 * 完成并记账的**半屏底部浮层**（列表页「完成」与详情页「完成并记账」共用同一个组件）。
 *
 * 样式在 `complete-sheet.wxss`（线 A 写，类名以那里为准）；这里只负责数据与事件：
 *   · 属性：
 *       `visible`（显隐）、`submitting`（提交中：按钮 loading、取消 / 确认都不再触发）、`title`；
 *       `profile` —— **客户 / 用途** 两行**固定只读**信息 `[{ label, value }]`；
 *       `fields`  —— **输入字段配置** `[{ key, label, placeholder, type, value }]`（值由页面持有）；
 *       `payOptions` / `payValue` / `payOn` / `payOff` —— 收款方式 chips（选中态走页面的 chip 样式口径）；
 *       `rows`    —— **金额摘要**行 `[{ label, value }]`，由页面按**当前输入**实时重算。
 *   · 事件：`input`（输入 `{ field, value }`）、`pick`（选收款方式 `{ value }`）、
 *       `cancel`（点遮罩 / 点「取消」）、`confirm`（点「确认完成并记账」）。
 *     **组件不发请求、不做业务校验**：校验在页面（不过就 toast + 保持 `visible`），
 *     提交也由页面驱动 —— 失败留在浮层里 toast 原文，成功后页面自己收起。
 *   · 点抽屉本体用 `catchtap` 吸掉，不会冒到遮罩上变"取消"。
 */

'use strict';

const ledger = require('../../utils/ledger');

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this.refreshTheme(); } },
  options: {
    // 标题 / 字号沿用 app.wxss 的适老刻度类（组件内要能吃到全局类，见 top-nav.wxss 顶注）
    addGlobalClass: true,
  },

  properties: {
    visible: { type: Boolean, value: false },
    submitting: { type: Boolean, value: false },
    title: { type: String, value: '完成并记账' },
    // 客户 / 用途：固定只读，不随输入变
    profile: { type: Array, value: [] },
    // 输入字段：[{ key, label, placeholder, type, value }] —— 值归页面（组件只渲染 + 回抛 input 事件）
    fields: { type: Array, value: [] },
    // 收款方式 chips：值 + 选中态内联样式（色值口径在页面 / config，组件不写死）
    payOptions: { type: Array, value: [] },
    payValue: { type: String, value: '' },
    payOn: { type: String, value: '' },
    payOff: { type: String, value: '' },
    // 金额摘要行：[{ label, value }]（油量 / 收款 / 欠款 / 收款方式 / 备注；随输入实时）
    rows: { type: Array, value: [] },
    // JADE-V2-A04：代金券面板（纯展示；值归页面）
    couponKind: { type: String, value: '' }, // '' | 'electronic' | 'paper'
    allowPaper: { type: Boolean, value: false }, // 无电子券预留时允许切纸券
    paper: { type: Object, value: {} }, // { faceValueText, remark, files:[{fileId}], hasFiles, canAdd, uploading }
  },

  data: {
    // 长金额单行省略（与账面六处同一套兜底口径，不是新规矩）
    ellipsisStyle: ledger.ellipsisStyle(),
    // JH-15：payOptions 为空时 chips 隐藏——WXML 不用数组 .length 条件，改派生布尔。
    hasPayOptions: false,
  },

  lifetimes: {
    attached() { this.refreshTheme();  this.syncPayOptions(); },
  },

  observers: {
    payOptions(options) { this.syncPayOptions(options); },
  },

  methods: {
    refreshTheme() {
      const tokens = a04Theme.getTokens(a04Session.themeOf());
      this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()),
        a04PayOn: 'background:' + tokens.action + ';color:' + tokens.pressed + ';border-color:' + tokens.action + ';',
        a04PayOff: 'background:' + tokens.surface + ';color:' + tokens.text + ';border-color:' + tokens.divider + ';' });
    },

    /** JH-15：由属性（或当前 data）派生 chips 显隐布尔，WXML 只消费布尔。 */
    syncPayOptions(options) {
      const list = Array.isArray(options) ? options : this.data.payOptions;
      const has = Array.isArray(list) && list.length > 0;
      if (has !== this.data.hasPayOptions) this.setData({ hasPayOptions: has });
    },

    /** 输入框：只把 `{field, value}` 回抛给页面（页面负责更新表单 + 重算摘要），组件不校验 */
    onInput(e) {
      const detail = (e && e.detail) || {};
      const field = (e && e.currentTarget && e.currentTarget.dataset)
        ? e.currentTarget.dataset.field : '';
      if (!field) return;
      this.triggerEvent('input', { field: field, value: detail.value });
    },

    /** 收款方式 chip：回抛选中的值（切换 / 取消选中由页面决定） */
    onPickPay(e) {
      const value = (e && e.currentTarget && e.currentTarget.dataset)
        ? (e.currentTarget.dataset.value || '') : '';
      this.triggerEvent('pick', { value: value });
    },

    /** 点遮罩 / 取消按钮：提交中不响应（不打断正在飞的请求） */
    onCancel() {
      if (this.data.submitting) return;
      this.triggerEvent('cancel');
    },

    /** 确认完成并记账：提交中不重复触发（失败后由页面重新给出确认机会） */
    onConfirm() {
      if (this.data.submitting) return;
      this.triggerEvent('confirm');
    },

    /** 抽屉本体的空点击：吸收掉，不许冒到遮罩上去 */
    noop() {},

    /** A04：无券/纸券切换（电子券预留时不出现切换） */
    onPickKind(e) {
      if (this.data.submitting) return;
      const value = (e && e.currentTarget && e.currentTarget.dataset)
        ? (e.currentTarget.dataset.value || '') : '';
      if (['none', 'paper'].indexOf(value) === -1) return;
      this.triggerEvent('kind', { value: value === 'none' ? '' : value });
    },

    /** A04：纸券面额 / 备注输入（只回抛，不做业务校验） */
    onPaperInput(e) {
      const field = (e && e.currentTarget && e.currentTarget.dataset)
        ? e.currentTarget.dataset.field : '';
      if (!field) return;
      this.triggerEvent('paper-input', { field: field, value: (e.detail || {}).value });
    },

    /** A04：添加纸券照片（页面负责 chooseMedia + 云上传，失败保留输入） */
    onPaperAddPhoto() {
      if (this.data.submitting) return;
      this.triggerEvent('paper-photo-add');
    },

    /** A04 补充：点击已上传的纸券缩略图，交给页面打开原生预览。 */
    onPaperPreviewPhoto(e) {
      const index = Math.max(0, Number((e && e.currentTarget && e.currentTarget.dataset || {}).index) || 0);
      this.triggerEvent('paper-photo-preview', { index: index });
    },

    /** A04：移除某张纸券照片 */
    onPaperRemovePhoto(e) {
      const fileId = (e && e.currentTarget && e.currentTarget.dataset)
        ? (e.currentTarget.dataset.fileid || '') : '';
      if (!fileId) return;
      this.triggerEvent('paper-photo-remove', { fileId: fileId });
    },
  },
});
