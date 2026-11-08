/**
 * JADE-02-A03-R3：页面级 jade toast / loading（第 10 项“八面不再用 wx.showToast / wx.showLoading”）。
 *
 * 用法：
 *   const feedback = require('.../components/jade-feedback/feedback-mixin');
 *   Page(feedback.mix({ data: {...}, onLoad() {...} }));
 *   页面 WXML 挂：<jade-feedback toast-visible="{{jadeToastVisible}}" ... />
 *
 * 页面拿到的四个方法（与任务书 §6.2 一致）：
 *   jadeToast(text, kind?, {duration}?)   底部墨玉提示，到时自动消失（默认 1800ms）
 *   jadeLoading(text?)                    显示遮罩 loading（可嵌套计数）
 *   jadeLoadingHide()                     收起一级 loading
 *   withJadeLoading(text, fn)             包住一段异步动作：开始显示、settle 后自动收起
 *
 * 边界：只改“提示长什么样”，不改调用方的成功 / 失败分支；失败提示由页面把 err.message 传进来。
 */
'use strict';

const DEFAULT_TOAST_MS = 1800;
const DEFAULT_LOADING_TEXT = '处理中…';

/** 页面 data 里必须有的字段（mix() 会自动注入，页面不用手写） */
const MIXIN_DATA = {
  jadeToastVisible: false,
  jadeToastText: '',
  jadeToastKind: 'info',
  jadeLoadingVisible: false,
  jadeLoadingText: DEFAULT_LOADING_TEXT,
};

function jadeToast(text, kind, options) {
  const opts = options || {};
  const self = this;
  const duration = Number(opts.duration) > 0 ? Number(opts.duration) : DEFAULT_TOAST_MS;
  if (this.jadeToastTimer) clearTimeout(this.jadeToastTimer);
  this.setData({
    jadeToastVisible: true,
    jadeToastText: String(text === null || text === undefined ? '' : text),
    jadeToastKind: kind || 'info',
  });
  this.jadeToastTimer = setTimeout(function () {
    self.jadeToastTimer = null;
    self.setData({ jadeToastVisible: false });
  }, duration);
}

function jadeLoading(text) {
  this.jadeLoadingDepth = (Number(this.jadeLoadingDepth) || 0) + 1;
  if (this.jadeLoadingDepth > 1) return;
  this.setData({
    jadeLoadingVisible: true,
    jadeLoadingText: String(text || DEFAULT_LOADING_TEXT),
  });
}

function jadeLoadingHide() {
  this.jadeLoadingDepth = Math.max(0, (Number(this.jadeLoadingDepth) || 0) - 1);
  if (this.jadeLoadingDepth > 0) return;
  this.setData({ jadeLoadingVisible: false });
}

/** 包住一段动作：同步抛错也会收起 loading；返回原 Promise 结果 / 异常（语义不变） */
function withJadeLoading(text, fn) {
  const self = this;
  self.jadeLoading(text);
  let result;
  try {
    result = typeof fn === 'function' ? fn() : undefined;
  } catch (err) {
    self.jadeLoadingHide();
    return Promise.reject(err);
  }
  return Promise.resolve(result).then(function (res) {
    self.jadeLoadingHide();
    return res;
  }, function (err) {
    self.jadeLoadingHide();
    throw err;
  });
}

/** 把 mixin 注入页面定义：data 合并、四个方法挂到顶层（页面自己的方法不动） */
function mix(definition) {
  const def = definition || {};
  const mixed = Object.assign({}, def);
  mixed.data = Object.assign({}, MIXIN_DATA, def.data || {});
  mixed.jadeToast = jadeToast;
  mixed.jadeLoading = jadeLoading;
  mixed.jadeLoadingHide = jadeLoadingHide;
  mixed.withJadeLoading = withJadeLoading;
  return mixed;
}

module.exports = {
  data: MIXIN_DATA,
  jadeToast: jadeToast,
  jadeLoading: jadeLoading,
  jadeLoadingHide: jadeLoadingHide,
  withJadeLoading: withJadeLoading,
  mix: mix,
};
