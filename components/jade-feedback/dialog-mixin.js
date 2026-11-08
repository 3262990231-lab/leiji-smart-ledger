/**
 * JADE-02-A03-R3：页面级 jade 确认层（第 10 项 danger / 普通确认 / 可编辑输入）。
 *
 * 用法：
 *   const dialog = require('.../components/jade-feedback/dialog-mixin');
 *   Page(dialog.mix({ data: {...}, async onSomething() {
 *     const res = await this.openDialog({ title: '...', message: '...', confirmText: '确认' });
 *     if (!res.confirm) return;
 *     // res.content = input 模式下的输入值
 *   }}));
 *   页面 WXML 挂：<jade-dialog visible="{{jadeDialog.visible}}" ... bind:confirm bind:cancel />
 *
 * 提供：
 *   openDialog(options)   → Promise<{confirm:boolean, content:string}>
 *   dangerPreset(kind, {subject}) → 三种目标稿预设（terminate / disable / delete）的 options
 *   以及两个事件处理器 onJadeDialogConfirm / onJadeDialogCancel（页面 WXML 直接绑）
 *
 * 与 wx.showModal 的差别：只换呈现层，不改业务分支；`content` 仍是输入框里的字符串。
 */
'use strict';

/** danger 三预设 —— 文案逐字照目标稿（atlas `danger` 页 L2027-2031 / T2 同页）。 */
const DANGER_PRESETS = {
  terminate: {
    danger: true,
    title: '确认终止订单？',
    subject: '老李饭店 · 0928-001',
    message: '停止后续流程，不重写已经发生的账务。',
    confirmText: '确认终止订单',
    cancelText: '先不操作',
  },
  disable: {
    danger: true,
    title: '确认停用账号？',
    subject: '老李饭店',
    message: '账号将不能继续正常使用；历史记录保留。',
    confirmText: '确认停用账号',
    cancelText: '先不操作',
  },
  delete: {
    danger: true,
    title: '确认注销用户？',
    subject: '老李饭店',
    message: '软删除当前用户记录；该微信号之后可重新注册。',
    confirmText: '确认注销用户',
    cancelText: '先不操作',
  },
};

const MIXIN_DATA = {
  jadeDialog: {
    visible: false,
    mode: 'confirm',
    danger: false,
    title: '',
    subject: '',
    message: '',
    confirmText: '确认',
    cancelText: '取消',
    value: '',
    placeholder: '',
    maxlength: -1,
  },
};

/** 三种危险动作的预设；subject 由调用方传实际对象（预设里的“老李饭店…”只是目标稿样例） */
function dangerPreset(kind, options) {
  const base = DANGER_PRESETS[kind] || DANGER_PRESETS.terminate;
  const opts = options || {};
  return Object.assign({}, base, {
    subject: opts.subject || base.subject,
  });
}

/** 打开确认层：resolve 一次 `{confirm, content}`（confirm / cancel / 被下一次 openDialog 顶掉都会收口） */
function openDialog(options) {
  const self = this;
  const opts = options || {};
  if (this.jadeDialogResolve) {
    this.jadeDialogResolve({ confirm: false, content: '' });
    this.jadeDialogResolve = null;
  }
  return new Promise(function (resolve) {
    self.jadeDialogResolve = resolve;
    self.setData({
      jadeDialog: {
        visible: true,
        mode: opts.mode === 'input' ? 'input' : 'confirm',
        danger: opts.danger === true,
        title: opts.title || '',
        subject: opts.subject || '',
        message: opts.message || '',
        confirmText: opts.confirmText || '确认',
        cancelText: opts.cancelText || '取消',
        value: opts.value === null || opts.value === undefined ? '' : String(opts.value),
        placeholder: opts.placeholder || '',
        maxlength: Number(opts.maxlength) > 0 ? Number(opts.maxlength) : -1,
      },
    });
  });
}

function settle(confirm, content) {
  const resolve = this.jadeDialogResolve;
  this.jadeDialogResolve = null;
  this.setData({ 'jadeDialog.visible': false });
  if (resolve) resolve({ confirm: !!confirm, content: String(content || '') });
}

function onJadeDialogConfirm(e) {
  const value = (e && e.detail && e.detail.value !== undefined) ? e.detail.value : '';
  settle.call(this, true, value);
}

function onJadeDialogCancel() {
  settle.call(this, false, '');
}

function mix(definition) {
  const def = definition || {};
  const mixed = Object.assign({}, def);
  mixed.data = Object.assign({}, MIXIN_DATA, def.data || {});
  if (def.data && def.data.jadeDialog) {
    mixed.data.jadeDialog = Object.assign({}, MIXIN_DATA.jadeDialog, def.data.jadeDialog);
  }
  mixed.openDialog = openDialog;
  mixed.dangerPreset = dangerPreset;
  mixed.onJadeDialogConfirm = onJadeDialogConfirm;
  mixed.onJadeDialogCancel = onJadeDialogCancel;
  return mixed;
}

module.exports = {
  data: MIXIN_DATA,
  DANGER_PRESETS: DANGER_PRESETS,
  dangerPreset: dangerPreset,
  openDialog: openDialog,
  onJadeDialogConfirm: onJadeDialogConfirm,
  onJadeDialogCancel: onJadeDialogCancel,
  mix: mix,
};
