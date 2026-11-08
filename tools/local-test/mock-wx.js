/**
 * Minimal stand-in for the mini program runtime (Page / App / wx.*) so that page
 * logic can be executed on this machine.
 *
 * WHY: the cloud functions already have two suites, but the PAGE layer -- role
 * routing, form validation, double-tap guards, button behaviour -- had never been
 * exercised. Those bugs look like "tapped it and nothing happened".
 *
 * WHAT THIS IS NOT: it is not the WeChat runtime. It does not render WXML, does
 * not run the layout engine, and does not reproduce dataset type coercion
 * exactly. It tests the JS inside the page objects.
 *
 * USAGE (from run-pages.js):
 *   const wxMock = require('./mock-wx');
 *   wxMock.install();
 *   const cfg = wxMock.loadPage('pages/index/index.js');
 *   const page = wxMock.instantiate(cfg);
 */

'use strict';

const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

const state = {
  captured: [],
  components: [],
  redirects: [],
  navCalls: [],
  toasts: [],
  back: 0,
  modalCount: 0,
  modalConfirm: true,
  modalContent: '',
  // 第 20 轮 B20-3：长按删账要核"弹窗文案里有没有金额 + 用途" —— 把最近一次 showModal 的完整参数记下来
  modalOptions: null,
  actionSheetCount: 0,
  actionSheetItems: [],
  actionSheetIndex: -1, // -1 = 用户取消
  storage: {},          // wx.getStorageSync / setStorageSync 的替身（第 10 轮缓存要用）
  pageStackLength: 1,   // getCurrentPages() 的替身（第 11 轮顶部导航"有没有上一页"要用）
  cloudCalls: [],
  handler: null,
  deferred: [],
  app: { globalData: {} },
  loadingShown: 0,
  // 第 23 轮：wx.scanCode 替身。scanResult 为 null 表示用户取消（走 fail）；
  // 用例设 `{ path: 'pages/index/index?scene=c%3DZZZZZZ' }` 或 `{ result: 'ZZZZZZ' }`。
  scanResult: null,
  scanCalls: 0,
  // 第 25 轮：tap-feedback 轻震动 / 页面级下拉刷新
  vibrateCalls: 0,
  stopPullDownCalls: 0,
};

function reset() {
  state.captured = [];
  state.components = [];
  state.redirects = [];
  state.navCalls = [];
  state.toasts = [];
  state.back = 0;
  state.modalCount = 0;
  state.modalConfirm = true;
  state.modalContent = '';
  state.modalOptions = null;
  state.actionSheetCount = 0;
  state.actionSheetItems = [];
  state.actionSheetIndex = -1;
  state.storage = {};
  state.pageStackLength = 1;
  state.cloudCalls = [];
  state.handler = null;
  state.deferred = [];
  state.app = { globalData: {} };
  state.loadingShown = 0;
  state.scanResult = null;
  state.scanCalls = 0;
  state.vibrateCalls = 0;
  state.stopPullDownCalls = 0;
}

function install() {
  global.Page = function (cfg) { state.captured.push(cfg); };
  global.Component = function (cfg) { state.components.push(cfg); };
  global.App = function (cfg) { state.appConfig = cfg; };
  global.getApp = function () { return state.app; };
  // 真机上 getCurrentPages() 是**全局函数**（不是 wx.* 的方法）——组件判"有没有上一页"要用它
  global.getCurrentPages = function () {
    const n = Math.max(0, Number(state.pageStackLength) || 1);
    const out = [];
    for (let i = 0; i < n; i += 1) out.push({});
    return out;
  };

  // X 迁移（2026-10-11）：原先只把 setTimeout 回调排队，必须由用例显式 flushDeferred() 才执行——
  // 页面里任何基于定时器的链路（toast 收起、防抖、导航延时）在未显式 flush 的用例里永不落定，
  // 表现为「整套静默退出 / 用例挂起」。现在队列保留（显式 flush 依然有效），但每个宏任务自动排空一次，
  // 与真实定时器语义一致。
  const realImmediate = global.setImmediate;
  let autoFlushScheduled = false;
  global.setTimeout = function (fn) {
    state.deferred.push(fn);
    if (!autoFlushScheduled) {
      autoFlushScheduled = true;
      realImmediate(function () {
        autoFlushScheduled = false;
        flushDeferred();
      });
    }
    return 0;
  };
  global.clearTimeout = function () {};

  global.wx = {
    showToast: function (o) { state.toasts.push((o && o.title) || ''); },
    showLoading: function () { state.loadingShown += 1; },
    hideLoading: function () { state.loadingShown -= 1; },
    redirectTo: function (o) {
      state.redirects.push(o.url);
      state.navCalls.push({ type: 'redirectTo', url: o.url });
    },
    navigateTo: function (o) {
      state.redirects.push(o.url);
      state.navCalls.push({ type: 'navigateTo', url: o.url });
    },
    reLaunch: function (o) {
      state.redirects.push(o.url);
      state.navCalls.push({ type: 'reLaunch', url: o.url });
      state.pageStackLength = 1;
    },
    // 记账页保存成功后要回上一页（受理页的 onShow 会重新拉列表）
    navigateBack: function () { state.back += 1; },
    // editable 的 showModal（基础库 2.17.1+）会把用户输入放在 res.content 里，
    // 页面用它来改预约时间；替身同样要回这个字段，否则测不出"改了什么"。
    showModal: async function (o) {
      state.modalCount += 1;
      state.modalOptions = o || null;
      if (state.modalConfirm === 'throw') throw new Error('showModal failed');
      return {
        confirm: state.modalConfirm === true,
        content: state.modalContent !== '' ? state.modalContent : ((o && o.content) || ''),
      };
    },
    // showActionSheet：默认"取消"（-1）；用例设 state.actionSheetIndex 来选第几项。
    showActionSheet: async function (o) {
      state.actionSheetCount += 1;
      state.actionSheetItems = ((o && o.itemList) || []).slice();
      return { tapIndex: state.actionSheetIndex };
    },
    // 本地存储替身（第 10 轮页面缓存）：只支持同步版，够用
    getStorageSync: function (key) {
      return Object.prototype.hasOwnProperty.call(state.storage, key) ? state.storage[key] : '';
    },
    setStorageSync: function (key, value) {
      state.storage[key] = value;
    },
    removeStorageSync: function (key) {
      delete state.storage[key];
    },
    getCurrentPages: function () {
      const n = Math.max(0, Number(state.pageStackLength) || 1);
      const out = [];
      for (let i = 0; i < n; i += 1) out.push({});
      return out;
    },
    // 扫码替身（第 23 轮）：只回结果，不做相机；取消时走 fail
    scanCode: function (o) {
      state.scanCalls += 1;
      if (state.scanResult) {
        if (o && typeof o.success === 'function') o.success(state.scanResult);
        return;
      }
      if (o && typeof o.fail === 'function') o.fail({ errMsg: 'scanCode:fail cancel' });
    },
    // 第 25 轮：tap-feedback 的轻震动（只记账）与页面级下拉刷新的复位
    vibrateShort: function () { state.vibrateCalls += 1; },
    stopPullDownRefresh: function () { state.stopPullDownCalls += 1; },
    cloud: {
      // app.onLaunch 会 wx.cloud.init({env})（第 22 轮用例要跑启动解析）
      init: function () {},
      callFunction: async function (o) {
        state.cloudCalls.push({ name: o.name, data: o.data });
        if (typeof state.handler === 'function') return state.handler(o.name, o.data);
        return { result: { ok: true, data: {} } };
      },
    },
  };
}

function loadPage(relativePath) {
  state.captured = [];
  const full = path.join(ROOT, relativePath);
  delete require.cache[require.resolve(full)];
  require(full);
  if (state.captured.length !== 1) {
    throw new Error('expected exactly one Page() in ' + relativePath + ', got ' + state.captured.length);
  }
  return state.captured[0];
}

/**
 * Load a custom-component file the same way loadPage() loads a page.
 * Requires exactly one Component() call (B-11: components/bottom-nav/bottom-nav.js).
 */
function loadComponent(relativePath) {
  state.components = [];
  const full = path.join(ROOT, relativePath);
  delete require.cache[require.resolve(full)];
  require(full);
  if (state.components.length !== 1) {
    throw new Error('expected exactly one Component() in ' + relativePath + ', got ' + state.components.length);
  }
  return state.components[0];
}

function setPath(target, key, value) {
  if (key.indexOf('.') === -1) { target[key] = value; return; }
  const parts = key.split('.');
  let cur = target;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!cur[parts[i]]) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function instantiate(cfg) {
  const page = {};
  Object.keys(cfg).forEach(function (key) { page[key] = cfg[key]; });
  page.data = JSON.parse(JSON.stringify(cfg.data || {}));
  page.setData = function (patch) {
    Object.keys(patch || {}).forEach(function (k) { setPath(page.data, k, patch[k]); });
  };
  return page;
}

/**
 * Instantiate a captured Component() config.
 *
 * Supported: properties (defaults merged into data), data, methods, lifetimes.attached
 * (exposed as component.attached()) and simple observers ('role, active' style).
 * NOT supported: WXML, slots, behaviors, multi-component parent/child bindings.
 */
function instantiateComponent(cfg, props) {
  const comp = {};
  const propDefs = cfg.properties || {};
  const defaults = {};
  Object.keys(propDefs).forEach(function (key) {
    const def = propDefs[key];
    defaults[key] = def && typeof def === 'object' && Object.prototype.hasOwnProperty.call(def, 'value') ? def.value : undefined;
  });

  Object.keys(cfg.methods || {}).forEach(function (key) { comp[key] = cfg.methods[key]; });

  comp.data = JSON.parse(JSON.stringify(cfg.data || {}));
  Object.assign(comp.data, defaults, props || {});
  comp.data = JSON.parse(JSON.stringify(comp.data));

  comp.properties = {};
  Object.keys(propDefs).forEach(function (key) { comp.properties[key] = comp.data[key]; });

  comp.setData = function (patch) {
    Object.keys(patch || {}).forEach(function (key) { setPath(comp.data, key, patch[key]); });
    Object.keys(cfg.observers || {}).forEach(function (expr) {
      const keys = expr.split(',').map(function (s) { return s.trim(); });
      const hit = keys.some(function (k) { return Object.prototype.hasOwnProperty.call(patch || {}, k); });
      if (hit) cfg.observers[expr].call(comp);
    });
  };
  comp.triggerEvent = function () {};
  comp.attached = function () {
    if (cfg.lifetimes && cfg.lifetimes.attached) cfg.lifetimes.attached.call(comp);
  };
  return comp;
}

function flushDeferred() {
  const pending = state.deferred.slice();
  state.deferred = [];
  pending.forEach(function (fn) { fn(); });
  return pending.length;
}

module.exports = {
  ROOT: ROOT,
  state: state,
  reset: reset,
  install: install,
  loadPage: loadPage,
  loadComponent: loadComponent,
  instantiate: instantiate,
  instantiateComponent: instantiateComponent,
  flushDeferred: flushDeferred,
};
