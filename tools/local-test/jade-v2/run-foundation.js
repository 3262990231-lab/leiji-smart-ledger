/**
 * JADE-V2-A01 · 五岗位导航与前端上下文基础 —— 离线断言。
 *
 * USAGE:
 *   node tools/local-test/jade-v2/run-foundation.js
 *
 * 逐条对齐本包 caseId：VIS-01/02/03/04/09/12/17、AUTH-03；另含本包新增面：
 * 五岗位能力矩阵、未开通 owner 守卫、X00-F2 信封、夜间令牌守护。
 *
 * 证据层（NUM-00）：本脚本产出的是 **L（静态/本地 mock）** 证据 ——
 * 它读真实源码、跑真实前端模块并计算真实对比度；它**不能**顶替
 * W（微信编译模拟器）、CLOUD（真云）、R（独立 C 审）或 D（真机）。
 * 四宽/五岗位矩阵在 L 层验证的是"源码数值不变式"，不是渲染后的横向溢出测量。
 *
 * EXIT CODE: 0 = 全 PASS，1 = 至少一条 FAIL（FAIL>0 即非零退出）。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');

// ---------- mock 环境（wx / getApp / Component）----------

const state = {
  storage: new Map(),
  navCalls: [],
  cloudHandler: null,
  pages: [],
  app: {
    globalData: {
      openid: '',
      role: '',
      profile: null,
      agentCode: '',
      attribution: null,
      sessionViewState: {},
      cacheDirty: {},
    },
  },
};

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  showLoading() {},
  hideLoading() {},
  showToast() {},
  nextTick(cb) { setTimeout(cb, 0); },
  pageScrollTo() {},
  redirectTo(options) { state.navCalls.push({ type: 'redirectTo', url: options && options.url }); },
  reLaunch(options) { state.navCalls.push({ type: 'reLaunch', url: options && options.url }); },
  navigateBack(options) { state.navCalls.push({ type: 'navigateBack', delta: options && options.delta }); },
  cloud: {
    callFunction(options) {
      if (!state.cloudHandler) return Promise.reject(new Error('mock: cloud handler not set'));
      return Promise.resolve().then(function () { return state.cloudHandler(options); });
    },
  },
};

global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return state.pages; };

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

function load(rel) {
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  return require(full);
}

function loadComponentDef(rel) {
  let def = null;
  global.Component = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  return def;
}

function component(rel, props) {
  const def = loadComponentDef(rel);
  const inst = { data: {}, _observing: false, _events: [] };
  const base = typeof def.data === 'function' ? def.data() : (def.data || {});
  Object.assign(inst.data, base);
  Object.keys(def.properties || {}).forEach(function (key) {
    const p = def.properties[key] || {};
    inst.data[key] = (props && Object.prototype.hasOwnProperty.call(props, key))
      ? props[key] : (p.value !== undefined ? p.value : '');
  });
  inst.setData = function (patch, cb) {
    Object.assign(inst.data, patch || {});
    if (!inst._observing) {
      inst._observing = true;
      try {
        Object.keys(def.observers || {}).forEach(function (fields) { def.observers[fields].call(inst); });
      } finally {
        inst._observing = false;
      }
    }
    if (typeof cb === 'function') cb();
  };
  inst.triggerEvent = function (name, detail) { inst._events.push({ name: name, detail: detail }); };
  Object.keys(def.methods || {}).forEach(function (key) { inst[key] = def.methods[key]; });
  if (def.lifetimes && typeof def.lifetimes.attached === 'function') def.lifetimes.attached.call(inst);
  Object.keys(def.observers || {}).forEach(function (fields) { def.observers[fields].call(inst); });
  return inst;
}

// ---------- 断言与输出 ----------

const results = [];

// 惰性用例：只登记，不在这里启动 —— 由 main 严格串行调用。
// （踩坑：曾在登记时 Promise.resolve().then(fn)，所有用例的同步段在同一批微任务里
//  交错执行，先 await 的用例会被后登记的 setIdentity 插队 → 假 SESSION_CHANGED。）
function test(id, title, fn) {
  return { id: id, title: title, fn: fn };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

function assertEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ' got ' + a);
}

// ---------- CSS 解析 ----------

function cssBlocks(text) {
  const out = [];
  // 先剥注释，避免注释文本被当成选择器（JH-07 同类：解析对象错抓产物）。
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(clean))) {
    const selector = m[1].trim().replace(/\s+/g, ' ');
    const props = {};
    m[2].split(';').forEach(function (decl) {
      const i = decl.indexOf(':');
      if (i !== -1) {
        const k = decl.slice(0, i).trim().toLowerCase();
        const v = decl.slice(i + 1).trim();
        if (k) props[k] = v;
      }
    });
    out.push({ selector: selector, props: props, raw: m[0] });
  }
  return out;
}

/** 准确选择器的最后一条声明；不是DOM级联，不让夜间后代选择器冒充日间规则。 */
function styleOf(file, selector, name) {
  const want = selector.replace(/\s+/g, ' ').trim();
  let value = '';
  cssBlocks(read(file)).forEach(function (b) {
    b.selector.split(',').forEach(function (sel) {
      const s = sel.trim().replace(/\s+/g, ' ');
      if (s === want && b.props[name] !== undefined) value = b.props[name];
    });
  });
  return value;
}

// ---------- 对比度（WCAG 2.x）----------

function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function luminance(hex) {
  return hexToRgb(hex).map(function (v) {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }).reduce(function (acc, c, i) { return acc + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

// ---------- 身份夹具 ----------

const session = require(path.join(ROOT, 'utils', 'session-state.js'));
const nav = require(path.join(ROOT, 'utils', 'nav.js'));
const cache = require(path.join(ROOT, 'utils', 'cache.js'));
const cloud = require(path.join(ROOT, 'utils', 'cloud.js'));
const CONFIG = require(path.join(ROOT, 'utils', 'config.js'));

function setIdentity(openid, role, tenant, extra) {
  const g = state.app.globalData;
  g.openid = openid || '';
  g.role = role || '';
  g.profile = openid ? Object.assign({ tenant_id: tenant || '', is_active: true, deleted: false }, extra || {}) : null;
  g.attribution = tenant ? { tenantId: tenant, tenantName: tenant } : null;
  return session.currentIdentity();
}

function deferred() {
  const d = {};
  d.promise = new Promise(function (resolve, reject) { d.resolve = resolve; d.reject = reject; });
  return d;
}

// =====================================================================
// 用例
// =====================================================================

const tests = [];

// ---------- VIS-01 品牌锁定 ----------
tests.push(test('VIS-01', '品牌：纯文字 13px/500，无色块/重复绿/点击动作', function () {
  const css = read('components/brand-mark/brand-mark.wxss');
  assert(/\bfont-size:\s*13px\b/.test(css), 'brand-mark 应为 13px');
  assert(/\bfont-weight:\s*500\b/.test(css), 'brand-mark 应为 500');
  assert(!/\bbackground\s*:/.test(css), '品牌不许有色块');
  const wxml = read('components/brand-mark/brand-mark.wxml');
  assert(!/<image|<button|bindtap|catchtap/.test(wxml), '品牌不许图标/点击动作');
  const brand = component('components/brand-mark/brand-mark.js', {});
  assertEq(brand.data.name, '磊记');
  brand.setData({ agentName: '磊城' });
  assertEq(brand.data.name, '磊记 · 磊城');
  assertEq((brand.data.name.match(/磊记/g) || []).length, 1, '品牌文字只出现一次磊记');
  brand.setData({ tone: 'jade' });
  assert(brand.data.textStyle.indexOf('#FFFFFF') !== -1, '墨玉面字色 #FFFFFF');
  brand.setData({ tone: 'light' });
  assert(brand.data.textStyle.indexOf('#173E32') !== -1, '浅底字色 #173E32');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-nav-title', 'font-size'), '13px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-nav-title', 'font-weight'), '500');
}));

// ---------- VIS-02 四宽与密度 ----------
const WIDTHS = [320, 375, 390, 430];
tests.push(test('VIS-02', '四宽与密度：源码数值不变式 + 四宽矩阵（L 层）', function () {
  const checks = [];
  WIDTHS.forEach(function (width) {
    const notes = [];
    notes.push('manage-input=' + styleOf('styles/jade.wxss', '.jade--manage .jade-main-input', 'font-size'));
    notes.push('user-input=' + styleOf('styles/jade.wxss', '.jade .jade-main-input', 'font-size'));
    notes.push('manage-tap=' + styleOf('styles/jade.wxss', '.jade--manage .jade-tap', 'min-height'));
    notes.push('user-tap=' + styleOf('styles/jade.wxss', '.jade .jade-tap', 'min-height'));
    notes.push('primary=' + styleOf('styles/jade.wxss', '.jade .jade-main-primary', 'min-height'));
    notes.push('user-text=' + styleOf('styles/jade.wxss', '.jade--user', 'font-size'));
    assertEq(styleOf('styles/jade.wxss', '.jade--manage .jade-main-input', 'font-size'), '16px', width + ' 管理输入 ≥16px');
    assertEq(styleOf('styles/jade.wxss', '.jade--manage .jade-tap', 'min-height'), '44px', width + ' 管理热区 ≥44px');
    assertEq(styleOf('styles/jade.wxss', '.jade .jade-tap', 'min-height'), '48px', width + ' 用户热区 ≥48px');
    assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-primary', 'min-height'), '54px', width + ' 主按钮 54px');
    assertEq(styleOf('styles/jade.wxss', '.jade--user', 'font-size'), '18px', width + ' 用户主文字 18px');
    // 长名换行不缩字：品牌组件声明换行，且无 nowrap/ellipsis。
    const brandCss = read('components/brand-mark/brand-mark.wxss');
    assert(/overflow-wrap:\s*anywhere/.test(brandCss) && /word-break:\s*break-word/.test(brandCss), width + ' 长名换行');
    assert(!/nowrap|ellipsis/.test(brandCss), width + ' 不缩字/不省略');
    // 四宽共用同一套逻辑 px：样式表无 @media 分宽度改写。
    assert(read('styles/jade.wxss').indexOf('@media') === -1, width + ' 无宽度条件改写');
    checks.push(width + ':' + notes.join('/'));
  });
  // 底栏热区同源（config，rpx→px 不随宽度改写的前提：固定逻辑 px）。
  assertEq(CONFIG.NAV.jade.userTap, '48px');
  assertEq(CONFIG.NAV.jade.manageTap, '44px');
  return checks;
}));

// ---------- VIS-03 标题与卡 ----------
tests.push(test('VIS-03', '标题与卡：27/700、金线 25×3、左右 18、卡 20/18/14', function () {
  assertEq(styleOf('styles/jade.wxss', '.jade.jade--layer .jade-main-title', 'font-size'), '27px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-title', 'font-weight'), '700');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-gold', 'width'), '25px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-gold', 'height'), '3px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-hero', 'padding'), '10px 18px 34px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-panel', 'padding'), '18px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-panel', 'border-radius'), '20px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-panel', 'margin-bottom'), '14px');
}));

// ---------- VIS-04 三胶囊 ----------
tests.push(test('VIS-04', '三胶囊：82/15/gap8/14×10/重叠18；12/19/500', function () {
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi', 'min-height'), '82px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi', 'border-radius'), '15px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi', 'padding'), '14px 10px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi-row', 'gap'), '8px');
  assertEq(styleOf('styles/jade.wxss', '.jade.jade--layer .jade-main-work', 'margin-top'), '-18px');
  assertEq(styleOf('styles/jade.wxss', '.jade.jade--manage .jade-r4-work', 'margin-top'), '-18px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi__label', 'font-size'), '12px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi__value', 'font-size'), '19px');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-kpi__value', 'font-weight'), '500');
}));

// ---------- VIS-09 色与对比 ----------
const ART02 = {
  brand: '#173E32', pressed: '#103027', action: '#2D6A55', page: '#F1F5F2', surface: '#FFFFFF',
  celadon: '#DFEBE4', text: '#203129', muted: '#5D7066', inverseMuted: '#C3D6CA',
  divider: '#D7E2DA', inputBorder: '#84988C', gold: '#B79A63', goldInk: '#80612F', goldBg: '#F4ECDD',
  pending: '#936321', pendingBg: '#FFF1D9', info: '#426B80', infoBg: '#E9F1F5',
  expense: '#896142', debt: '#C5221F', debtBg: '#FCEBEA', closed: '#54665B', closedBg: '#E9EDEB',
};
const NIGHT = {
  page: '#10221B', surface: '#1B342A', celadon: '#29473A', text: '#EAF2EC', muted: '#B4C6BB',
  divider: '#425D4F', border: '#8CA597', action: '#8EC8A8', actionInk: '#102A20',
  gold: '#E2C189', goldBg: '#443B27', pending: '#F0C886', pendingBg: '#493A24',
  info: '#A6CDDF', infoBg: '#243F4A', expense: '#DBAF8A', debt: '#FFABA3', debtBg: '#4C2B2A',
  closed: '#BDCDC2', closedBg: '#31453A',
};

const CONTRAST_TEXT_PAIRS = [
  ['text', 'page', 4.5], ['muted', 'surface', 4.5], ['muted', 'page', 4.5],
  ['goldInk', 'goldBg', 4.5], ['pending', 'pendingBg', 4.5], ['info', 'infoBg', 4.5],
  ['expense', 'surface', 4.5], ['debt', 'debtBg', 4.5], ['closed', 'closedBg', 4.5],
  ['inverseMuted', 'brand', 4.5], ['surface', 'action', 4.5], ['surface', 'brand', 4.5],
];
const CONTRAST_GRAPHIC_PAIRS = [
  ['action', 'surface', 3], ['action', 'page', 3], ['debt', 'surface', 3], ['gold', 'brand', 3],
];
const NIGHT_TEXT_PAIRS = [
  ['text', 'page', 4.5], ['muted', 'surface', 4.5], ['muted', 'page', 4.5],
  ['actionInk', 'action', 4.5], ['gold', 'goldBg', 4.5], ['pending', 'pendingBg', 4.5],
  ['info', 'infoBg', 4.5], ['expense', 'surface', 4.5], ['debt', 'debtBg', 4.5],
  ['closed', 'closedBg', 4.5], ['text', 'surface', 4.5], ['action', 'page', 4.5],
];

tests.push(test('VIS-09', '日间色与对比：ART-02 逐通道 + 对比度计算 + 夜间表', function () {
  const notes = [];
  Object.keys(ART02).forEach(function (key) {
    const actual = String(CONFIG.THEME.jade[key] || '').toUpperCase();
    assertEq(actual, ART02[key], 'ART-02 ' + key);
  });
  CONTRAST_TEXT_PAIRS.forEach(function (pair) {
    const value = contrast(ART02[pair[0]], ART02[pair[1]]);
    assert(value >= pair[2], pair[0] + '/' + pair[1] + ' 小字对比 ' + value + ' < ' + pair[2]);
    notes.push(pair[0] + '/' + pair[1] + '=' + value);
  });
  CONTRAST_GRAPHIC_PAIRS.forEach(function (pair) {
    const value = contrast(ART02[pair[0]], ART02[pair[1]]);
    assert(value >= pair[2], pair[0] + '/' + pair[1] + ' 图形对比 ' + value + ' < ' + pair[2]);
    notes.push(pair[0] + '/' + pair[1] + '=' + value + '(图形)');
  });
  // 装饰金不用白底小字：jade-gold 用 goldInk/goldBg；#B79A63 不作 color。
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-gold', 'color'), '#80612F');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-gold', 'background'), '#F4ECDD');
  assertEq(styleOf('styles/jade.wxss', '.jade.jade--night .jade-gold', 'color'), '#E2C189', '夜间金字独立校验');
  assertEq(styleOf('styles/jade.wxss', '.jade--night .jade .jade-gold', 'background'), '#443B27', '夜间后代规则不得污染日间');
  cssBlocks(read('styles/jade.wxss')).forEach(function (b) {
    const color = (b.props.color || '').toUpperCase();
    assert(color !== '#B79A63', '装饰金 #B79A63 不得用作文字色: ' + b.selector);
  });
  // 夜间令牌表逐值落地（ART-03）。
  const nightText = cssBlocks(read('styles/jade.wxss'))
    .filter(function (b) { return b.selector.indexOf('jade--night') !== -1; })
    .map(function (b) { return b.raw; }).join('\n').toUpperCase();
  Object.keys(NIGHT).forEach(function (key) {
    assert(nightText.indexOf(NIGHT[key]) !== -1, 'ART-03 夜表缺 ' + key + '=' + NIGHT[key]);
  });
  NIGHT_TEXT_PAIRS.forEach(function (pair) {
    const value = contrast(NIGHT[pair[0]], NIGHT[pair[1]]);
    assert(value >= pair[2], '夜 ' + pair[0] + '/' + pair[1] + ' 对比 ' + value + ' < ' + pair[2]);
    notes.push('夜' + pair[0] + '/' + pair[1] + '=' + value);
  });
  return notes;
}));

// ---------- VIS-12 焦点与禁用 ----------
tests.push(test('VIS-12', '焦点与禁用：2px outline 不挤布局；禁用 0 执行；原因可见；返回可用', async function () {
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-input:focus', 'outline'), '2px solid #2D6A55');
  assertEq(styleOf('styles/jade.wxss', '.jade .jade-main-input:focus', 'outline'), '2px solid #2D6A55');
  // 焦点规则不挤布局：:focus 块里只允许 outline / outline-color。
  cssBlocks(read('styles/jade.wxss')).forEach(function (b) {
    if (b.selector.indexOf(':focus') !== -1) {
      Object.keys(b.props).forEach(function (prop) {
        assert(prop === 'outline' || prop === 'outline-color', '焦点规则不得改布局属性: ' + b.selector + ' {' + prop + '}');
      });
    }
  });
  // 禁用/越权动作 0 执行：真实 bottom-nav 守卫（缺失键与非本角色键都不导航）。
  setIdentity('openid_user_a', 'user', 'tenant-alpha');
  state.navCalls = [];
  const bar = component('components/bottom-nav/bottom-nav.js', { jade: true, role: 'user', active: 'fuel' });
  for (const key of ['missing', 'stats', 'ledger']) {
    await bar.onTap({ currentTarget: { dataset: { key: key } } });
  }
  assertEq(state.navCalls.length, 0, '禁用/越权键 0 次导航');
  await bar.onTap({ currentTarget: { dataset: { key: 'about' } } });
  assertEq(state.navCalls.length, 1, '合法键可导航（返回/前进可用）');
  // 权限不足原因可见：jade-state forbidden/debt 默认文案非空。
  const forbidden = component('components/jade-state/jade-state.js', { state: 'forbidden' });
  assert(forbidden.data.view.title && forbidden.data.view.message, '权限文案可见');
  const debt = component('components/jade-state/jade-state.js', { state: 'debt' });
  assert(debt.data.view.note, '欠款限制留有已填写内容说明');
}));

// ---------- VIS-17 空白与未配置 ----------
tests.push(test('VIS-17', '空白与未配置：about 为空、0 虚构宣传/电话、新租户 0 示例数据', function () {
  const serviceWxml = read('pages/user/service/service.wxml');
  const serviceJs = read('pages/user/service/service.js');
  assert(serviceWxml.indexOf('jade-blank') !== -1, '了解我们保留空面板');
  assert(!/电话|热线|400-|欢迎咨询|专业团队|行业领先|好评/.test(serviceWxml), '0 虚构宣传');
  assert(!/phone|tel:/i.test(serviceWxml), 'about 无电话号码出口');
  assert(serviceJs.indexOf('utils/cloud') === -1 && serviceJs.indexOf('cloud.call') === -1, 'about 不请求宣传/服务接口');
  assert(/list:\s*\[\]/.test(serviceJs), 'about 列表初始为空');
  assertEq(CONFIG.company.servicePhone, '', '未配置客服电话时不显示任何入口');
  const files = [
    'pages/user/service/service.js', 'pages/user/service/service.wxml',
    'components/brand-mark/brand-mark.js', 'components/brand-mark/brand-mark.wxml',
    'utils/nav.js', 'utils/cache.js', 'utils/cloud.js', 'utils/session-state.js',
  ];
  files.forEach(function (rel) {
    assert(!/张三|李四|王五|示例客户|演示客户|测试客户/.test(read(rel)), rel + ' 不得内置示例客户/账目');
  });
}));

// ---------- AUTH-03 缓存与身份隔离（客户端侧子句） ----------
tests.push(test('AUTH-03', '缓存隔离：分页/选券/草稿/临时文件不跨账号；迟到写回 0；theme 按账号', async function () {
  setIdentity('openid_a', 'user', 'tenant-alpha');
  const ticketA = session.capture();
  session.write('/pages/user/request/request', { scrollTop: 120, state: 'A-view' });
  cache.write('home', { list: ['A-item'] }, ticketA);
  state.app.globalData.sessionDrafts.voucher = { couponId: 'A-coupon' };
  state.app.globalData.jadeTempFiles.photo = 'wxfile://A-photo';
  session.setTheme('night');
  assertEq(session.themeOf(), 'night', 'A 设置夜间');
  assert(session.keyOf('/pages/user/request/request').indexOf('openid_a') !== -1, '视图键按账号');

  // 在途请求由 A 发起，响应前切到 B。
  const pendingDeferred = deferred();
  state.cloudHandler = function () { return pendingDeferred.promise; };
  const pending = cloud.call('login', {}, {}).then(function () { return 'RESOLVED'; }, function (err) { return err.code; });

  setIdentity('openid_b', 'user', 'tenant-beta');
  // B 读不到 A 的分页/详情、缓存、草稿、临时文件。
  assert(session.read('/pages/user/request/request') === null, 'B 读不到 A 视图状态');
  assert(cache.read('home') === null, 'B 读不到 A 页缓存');
  assertEq(Object.keys(state.app.globalData.sessionDrafts).length, 0, '切身份清草稿/选券');
  assertEq(Object.keys(state.app.globalData.jadeTempFiles).length, 0, '切身份清临时文件登记');
  assertEq(session.themeOf(), '', 'B 不继承 A 的 theme');
  assertEq(session.themeOf('openid_a'), 'night', 'A 的 theme 仍按账号保留（重登再读）');
  // A 的本地缓存键已被清（不跨账号残留）。
  // 注意 `theme:v2:<openid>` 是按账号偏好，属于设计内保留，不算残留。
  const leftovers = Array.from(state.storage.keys()).filter(function (k) {
    return k.indexOf('openid_a') !== -1 && k.indexOf('theme:') !== 0;
  });
  assertEq(leftovers, [], 'A 的缓存键不残留');
  // 迟到写回 0：A 的旧票据切身份后写不进 B 的缓存。
  cache.write('home', { list: ['A-late'] }, ticketA);
  assert(cache.read('home') === null, '迟到写回 0');
  // 迟到响应：不给页面、归类 SESSION_CHANGED。
  pendingDeferred.resolve({ result: { ok: true, data: { secret: 'A-data' } } });
  assertEq(await pending, 'SESSION_CHANGED', '迟到响应拒绝转交');
  // 回 A：theme 仍按 A 的偏好。
  setIdentity('openid_a', 'user', 'tenant-alpha');
  assertEq(session.themeOf(), 'night', '重登 A 再读 theme');
}));

// ---------- F-NAV-01 五岗位能力矩阵 ----------
tests.push(test('F-NAV-01', '五岗位能力导航 4/2/2/4/4；过滤未注册；未开通 owner 不进经营页', function () {
  const MATRIX = { user: 4, staff: 2, sales: 2, finance: 4, admin: 4 };
  Object.keys(MATRIX).forEach(function (role) {
    assertEq(nav.targetKeysOf(role).length, MATRIX[role], role + ' 能力目标数');
  });
  assertEq(nav.targetKeysOf('boss'), [], '不存在 boss 角色');
  // 实际可达（当前注册表）。
  assertEq(nav.availableKeys('user'), ['fuel', 'progress', 'about', 'home']);
  assertEq(nav.availableKeys('staff'), ['order', 'record']);
  assertEq(nav.availableKeys('sales'), ['clients', 'record'], 'A03 注册客户页后 sales＝客户+记录');
  assertEq(nav.availableKeys('finance'), ['ledger', 'order', 'stats', 'user']);
  assertEq(nav.availableKeys('admin'), ['ledger', 'order', 'stats', 'user']);
  assertEq(nav.availableKeys('unknown'), []);
  assertEq(nav.availableKeys('sales', ['pages/staff/record/record']), ['record']);
  assertEq(nav.availableKeys('sales', []), []);
  // 未开通 owner：无有效会话上下文（无租户）不得回经营页。
  setIdentity('openid_owner_pending', 'admin', '');
  assertEq(nav.roleOf(), '', '未开通 owner 身份无效');
  assertEq(nav.landingUrl('admin'), '/pages/index/index', '未开通不进经营页');
  assertEq(nav.landingUrl('finance'), '/pages/index/index', '未登录财务不进经营页');
  // 有效财务会话回账面；无会话回安全入口。
  setIdentity('openid_fin', 'finance', 'tenant-alpha');
  assertEq(nav.landingUrl('finance'), '/pages/finance/summary/summary');
  setIdentity('', '', '');
  assertEq(nav.landingUrl(''), '/pages/index/index');
}));

// ---------- F-NAV-02 底栏渲染（五岗位） ----------
tests.push(test('F-NAV-02', '底栏渲染：finance 4 格（账面/订单/统计/客户）、admin 账单/客户、sales 2 格（客户+记录）', function () {
  setIdentity('openid_fin', 'finance', 'tenant-alpha');
  const finBar = component('components/bottom-nav/bottom-nav.js', { jade: true, role: 'finance', active: 'ledger' });
  assertEq(finBar.data.items.map(function (i) { return i.key; }), ['ledger', 'order', 'stats', 'user']);
  assertEq(finBar.data.items.map(function (i) { return i.label; }), ['账面', '订单', '统计', '客户']);
  assert(finBar.data.items[0].style.indexOf('min-height:44px') !== -1, '管理 44px 热区');

  setIdentity('openid_admin', 'admin', 'tenant-alpha');
  const adminBar = component('components/bottom-nav/bottom-nav.js', { jade: true, role: 'admin', active: 'ledger' });
  assertEq(adminBar.data.items.map(function (i) { return i.key; }), ['ledger', 'order', 'stats', 'user']);
  assertEq(adminBar.data.items.map(function (i) { return i.label; }), ['账单', '订单', '统计', '客户']);

  setIdentity('openid_sales', 'sales', 'tenant-alpha');
  const salesBar = component('components/bottom-nav/bottom-nav.js', { jade: true, role: 'sales', active: 'record' });
  assertEq(salesBar.data.items.map(function (i) { return i.key; }), ['clients', 'record']);
  assertEq(salesBar.data.items.map(function (i) { return i.label; }), ['客户', '记录']);

  setIdentity('openid_user_a', 'user', 'tenant-alpha');
  const userBar = component('components/bottom-nav/bottom-nav.js', { jade: true, role: 'user', active: 'fuel' });
  assertEq(userBar.data.items.map(function (i) { return i.key; }), ['fuel', 'progress', 'about', 'home']);
  // 底栏热区与图标结构仍同源（渲染时读 config + nav 扩展表）。
  // ⚠️ 断言必须在对应实例创建后立即做：身份一变，旧实例按设计立即清空旧角色入口。
  assert(userBar.data.items[0].style.indexOf('min-height:48px') !== -1, '用户 48px 热区');
}));

// ---------- F-ENV-01 信封兼容（X00-F2） ----------
tests.push(test('F-ENV-01', '信封：旧 ok 优先 / code:0 成功 / 字符串码不当成功 / requestId·retryable', async function () {
  // 新信封成功：code:0。
  state.cloudHandler = function () { return { result: { code: 0, data: { schemaVersion: 2 } } }; };
  const modern = await cloud.call('demo', {}, {});
  assertEq(modern.schemaVersion, 2);
  // 旧 ok 优先：ok:true 即使带字符串 code 也是成功（旧动作原名原信封）。
  state.cloudHandler = function () { return { result: { ok: true, code: 'LEGACY', data: { legacy: 1 } } }; };
  const legacyOk = await cloud.call('demo', {}, {});
  assertEq(legacyOk.legacy, 1);
  // 旧 ok 优先：ok:false 即使 code:0 也是失败。
  state.cloudHandler = function () { return { result: { ok: false, code: 0, message: '旧失败' } }; };
  const legacyFail = await cloud.call('demo', {}, {}).then(function () { return ''; }, function (err) { return err; });
  assert(legacyFail && legacyFail.message === '旧失败', '旧 ok:false 必须失败');
  // 错误字符串码不得当成功，且 requestId/retryable 透传。
  state.cloudHandler = function () {
    return { result: { code: 'FORBIDDEN', message: '当前身份无权访问', requestId: 'trace-1', retryable: false } };
  };
  const forbidden = await cloud.call('demo', {}, {}).then(function () { return null; }, function (err) { return err; });
  assert(forbidden && forbidden.code === 'FORBIDDEN', '字符串码不得当成功');
  assertEq(forbidden.requestId, 'trace-1');
  assertEq(forbidden.retryable, false);
  // 网络层错误归一。
  state.cloudHandler = function () { throw new Error('offline'); };
  const netErr = await cloud.call('demo', {}, {}).then(function () { return null; }, function (err) { return err; });
  assertEq(netErr && netErr.code, 'NETWORK_ERROR');
}));

// ---------- F-NIGHT-01 夜间块只色 + 覆盖完整 ----------
tests.push(test('F-NIGHT-01', '夜间内容只变颜色；背景层不入流/不挡点击；日间深字覆盖（静态前提）', function () {
  const blocks = cssBlocks(read('styles/jade.wxss'));
  const nightBlocks = blocks.filter(function (b) { return b.selector.indexOf('jade--night') !== -1; });
  assert(nightBlocks.length > 0, '夜块存在');
  const banned = ['font-size', 'font-weight', 'line-height', 'padding', 'margin', 'width', 'height',
    'border-radius', 'display', 'position', 'gap', 'flex', 'min-height', 'max-width', 'border-width'];
  const backgroundSelectors = ['.jade.jade--night::before', '.jade--night.a04-page::before'];
  let backgroundLayers = 0;
  nightBlocks.forEach(function (b) {
    const selectors = b.selector.split(',').map(s => s.trim());
    if (selectors.some(s => backgroundSelectors.includes(s))) {
      assertEq(selectors.slice().sort(), backgroundSelectors.slice().sort(), '背景例外只覆盖两个具名伪元素');
      const required = { content: '""', position: 'fixed', left: '0', right: '0', top: '0', bottom: '0',
        background: '#10221B', 'z-index': '-1', 'pointer-events': 'none' };
      assertEq(Object.keys(b.props).sort(), Object.keys(required).sort(), '背景层不得增加布局/字体属性');
      Object.keys(required).forEach(key => assertEq(b.props[key], required[key], '背景层 ' + key));
      backgroundLayers++;
      return;
    }
    Object.keys(b.props).forEach(function (prop) {
      assert(banned.indexOf(prop) === -1, '夜块出现布局/字号属性: ' + b.selector + ' {' + prop + '}');
    });
  });
  assertEq(backgroundLayers, 1, '背景层例外恰好一块；内容规则仍受全部限制');
  // 覆盖完整性：日间显式 color #203129 / #5D7066 的类在夜块必须出现。
  const nightText = nightBlocks.map(function (b) { return b.selector; }).join(' , ');
  const suspects = new Set();
  blocks.forEach(function (b) {
    if (b.selector.indexOf('jade--night') !== -1) return;
    const color = (b.props.color || '').toLowerCase();
    if (color !== '#203129' && color !== '#5d7066') return;
    (b.selector.match(/\.[a-z0-9-]+/gi) || []).forEach(function (cls) {
      const name = cls.slice(1);
      if (name === 'jade' || name.indexOf('jade--') === 0) return;
      suspects.add(name);
    });
  });
  const missing = Array.from(suspects).filter(function (name) { return nightText.indexOf('.' + name) === -1; });
  assertEq(missing, [], '夜间缺覆盖类');
}));

// ---------- 跑 ----------
(async function main() {
  console.log('== JADE-V2-A01 run-foundation（L 层：静态/本地 mock）==');
  for (const t of tests) {
    try {
      const out = await t.fn();
      const note = Array.isArray(out) ? out.join(' ') : (typeof out === 'string' ? out : '');
      results.push({ id: t.id, title: t.title, ok: true, note: note });
    } catch (err) {
      results.push({ id: t.id, title: t.title, ok: false, note: String((err && err.message) || err) });
    }
  }
  let pass = 0;
  let fail = 0;
  results.forEach(function (r) {
    if (r.ok) { pass += 1; console.log('[PASS] ' + r.id + ' ' + r.title + (r.note ? ' -- ' + r.note : '')); }
    else { fail += 1; console.log('[FAIL] ' + r.id + ' ' + r.title + ' -- ' + r.note); }
  });
  console.log('NAV_TARGET=' + ['user', 'staff', 'sales', 'finance', 'admin']
    .map(function (role) { return role + ':' + nav.targetKeysOf(role).length; }).join(','));
  console.log('SUMMARY total=' + results.length + ' pass=' + pass + ' fail=' + fail);
  process.exit(fail > 0 ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
