'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const PLAYWRIGHT = 'C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const tests = [];
const results = [];
const test = (id, title, fn) => tests.push({ id, title, fn });
let browserProbePromise = null;

function browserProbe() {
  if (browserProbePromise) return browserProbePromise;
  browserProbePromise = (async () => {
    const { chromium } = require(PLAYWRIGHT);
    const executablePath = fs.existsSync(CHROME) ? CHROME : EDGE;
    assert(fs.existsSync(executablePath), '浏览器可执行文件不存在');
    const browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--no-sandbox'],
    });
    try {
      const context = await browser.newContext({ locale: 'zh-CN', colorScheme: 'light', serviceWorkers: 'block' });
      await context.route('**/*', route => route.abort());
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const reset = 'html,body{margin:0;width:100%;min-height:100%;} view{display:block;} page-container{display:block;} button,input{font:inherit;}';
      const sheetCss = read('components/login-sheet/login-sheet.wxss');
      const sheetHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${reset}${sheetCss}</style></head><body>
        <page-container style="position:fixed;left:0;right:0;bottom:0;background:transparent">
          <view class="login-sheet"><view class="login-sheet__head"><view class="login-sheet__title">手机号验证</view><button class="login-sheet__close">关闭</button></view>
          <scroll-view class="login-sheet__scroll" style="max-height:420px;height:420px;display:block;overflow:auto"><view class="login-sheet__body">
          <label class="login-sheet__label">手机号</label><input class="login-sheet__input" value="13800138000">
          <label class="login-sheet__label">验证码</label><view class="login-sheet__code-row"><input class="login-sheet__input"><button class="login-sheet__send">获取验证码</button></view>
          <button class="login-sheet__primary">验证并继续</button><view class="login-sheet__links"><button>微信授权</button><button>找回密码</button><button>密码登录</button></view>
          </view></scroll-view></view></page-container></body></html>`;
      const layouts = [];
      for (const width of [320, 375, 390, 430]) {
        await page.setViewportSize({ width, height: 700 });
        await page.setContent(sheetHtml, { waitUntil: 'load' });
        const metrics = await page.evaluate(() => {
          const sheet = document.querySelector('.login-sheet');
          const primary = document.querySelector('.login-sheet__primary');
          const code = document.querySelector('.login-sheet__code-row');
          const input = document.querySelector('.login-sheet__code-row .login-sheet__input');
          const button = document.querySelector('.login-sheet__send');
          const sheetRect = sheet.getBoundingClientRect(), primaryRect = primary.getBoundingClientRect();
          return {
            docOverflow: document.documentElement.scrollWidth - window.innerWidth,
            sheetOverflow: sheet.scrollWidth - sheet.clientWidth,
            primaryLeft: primaryRect.left,
            primaryRight: primaryRect.right,
            primaryHeight: primaryRect.height,
            codeWidth: code.getBoundingClientRect().width,
            inputWidth: input.getBoundingClientRect().width,
            sendWidth: button.getBoundingClientRect().width,
            sheetWidth: sheetRect.width,
          };
        });
        assert(metrics.docOverflow <= 0 && metrics.sheetOverflow <= 0, width + ' 宽横向溢出');
        assert(metrics.primaryLeft >= 0 && metrics.primaryRight <= width, width + ' 宽主按钮越界');
        assert(metrics.primaryHeight >= 54, width + ' 宽主按钮高度不足');
        assert(metrics.inputWidth > 0 && metrics.sendWidth >= 112, width + ' 宽验证码行被压坏');
        layouts.push({ width, ...metrics });
      }
      const jadeCss = read('styles/jade.wxss');
      const securityCss = read('pages/account/security/security.wxss');
      const security = [];
      for (const night of [false, true]) {
        await page.setViewportSize({ width: 390, height: 700 });
        await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${reset}${jadeCss}${securityCss}</style></head>
          <body><view class="jade jade--user jade--layer ae-security ${night ? 'jade--night' : ''}"><view class="page jade-page">
          <view class="jade-account-backbar"><button class="jade-main-link jade-account-back">‹ 返回上一页</button></view>
          <view class="jade-main-hero jade-header">账号安全</view></view></view></body></html>`, { waitUntil: 'load' });
        const style = await page.evaluate(() => {
          const bar = getComputedStyle(document.querySelector('.jade-account-backbar'));
          const button = getComputedStyle(document.querySelector('.jade-account-back'));
          const hero = getComputedStyle(document.querySelector('.jade-main-hero'));
          return { bar: bar.backgroundColor, button: button.color, hero: hero.backgroundColor, minHeight: document.querySelector('.jade-account-back').getBoundingClientRect().height };
        });
        assert.strictEqual(style.bar, style.hero, (night ? '夜间' : '日间') + '返回栏与 hero 断色');
        assert(style.minHeight >= 44, '返回按钮点击区不足 44px');
        security.push({ night, ...style });
      }
      assert.deepStrictEqual(errors, []);
      return { layouts, security, errors };
    } finally {
      await browser.close();
    }
  })();
  return browserProbePromise;
}

function world(windowHeight) {
  const s = {
    app: { globalData: {} },
    windowHeight: windowHeight || 700,
    keyboardListeners: [],
    resizeListeners: [],
    storage: new Map(),
    events: [],
  };
  global.getApp = () => s.app;
  global.getCurrentPages = () => [];
  global.wx = {
    getStorageSync(key) { return s.storage.get(key) || ''; },
    setStorageSync(key, value) { s.storage.set(key, value); },
    removeStorageSync(key) { s.storage.delete(key); },
    getStorageInfoSync() { return { keys: [...s.storage.keys()] }; },
    getWindowInfo() { return { windowHeight: s.windowHeight, windowWidth: 375 }; },
    getSystemInfoSync() { return { windowHeight: s.windowHeight, windowWidth: 375 }; },
    onKeyboardHeightChange(fn) { s.keyboardListeners.push(fn); },
    offKeyboardHeightChange(fn) { s.keyboardListeners = s.keyboardListeners.filter(item => item !== fn); },
    onWindowResize(fn) { s.resizeListeners.push(fn); },
    offWindowResize(fn) { s.resizeListeners = s.resizeListeners.filter(item => item !== fn); },
    showLoading() {},
    hideLoading() {},
    showToast() {},
    showModal: () => Promise.resolve({ confirm: false }),
    nextTick: callback => callback(),
    redirectTo() {},
    reLaunch() {},
    navigateTo() {},
    navigateBack() {},
    pageScrollTo() {},
    cloud: { callFunction: async () => ({ result: { code: 0, data: {} } }) },
  };
  for (const rel of ['utils/session-state.js', 'utils/cloud.js', 'utils/nav.js']) {
    delete require.cache[require.resolve(path.join(ROOT, rel))];
  }
  s.session = require(path.join(ROOT, 'utils/session-state.js'));
  s.session.beginRuntime(s.app);
  s.keyboard = height => s.keyboardListeners.slice().forEach(fn => fn({ detail: { height } }));
  s.resize = () => s.resizeListeners.slice().forEach(fn => fn({ size: { windowHeight: s.windowHeight } }));
  s.component = () => {
    let definition;
    global.Component = value => { definition = value; };
    const file = path.join(ROOT, 'components/login-sheet/login-sheet.js');
    delete require.cache[require.resolve(file)];
    require(file);
    const instance = Object.assign({
      data: structuredClone(definition.data),
      triggerEvent(name, data) { s.events.push({ name, data }); },
      setData(patch) { Object.assign(this.data, patch || {}); },
    }, definition.methods);
    instance.__definition = definition;
    definition.lifetimes.attached.call(instance);
    return instance;
  };
  return s;
}

function focus(c, field) {
  c.onInputFocus({ currentTarget: { dataset: { field } } });
}

function blur(c, field) {
  c.onInputBlur({ currentTarget: { dataset: { field } } });
}

test('AE-UI-01', '键盘收起后 bottom 与残留偏移归零，主按钮仍位于内部滚动区', () => {
  const s = world(700), c = s.component();
  c.open();
  assert.strictEqual(s.keyboardListeners.length, 1);
  focus(c, 'phone');
  s.keyboard(300);
  assert.strictEqual(c.data.keyboardHeight, 300);
  console.log('TRACE AE-A01-XR01 eventShape=detail.height directRaised=' + c.data.keyboardHeight);
  assert(c.data.scrollHeight > 0 && c.data.scrollHeight < 300);
  s.keyboard(0);
  assert.strictEqual(c.data.keyboardHeight, 0);
  console.log('TRACE AE-A01-XR01 eventShape=detail.height directCleared=' + c.data.keyboardHeight);
  assert(c.data.scrollHeight > 400);
  const wxml = read('components/login-sheet/login-sheet.wxml');
  assert(wxml.includes('bottom:{{keyboardHeight}}px'));
  assert(wxml.indexOf('bindtap="onSubmit"') > wxml.indexOf('<scroll-view'));
  assert(wxml.indexOf('bindtap="onSubmit"') < wxml.indexOf('</scroll-view>'));
  c.close();

  const restore = world(700), restored = restore.component();
  restored.open();
  focus(restored, 'phone');
  restore.windowHeight = 400;
  restore.resize();
  restore.keyboard(300);
  assert.strictEqual(restored.data.keyboardHeight, 300);
  restore.windowHeight = 700;
  restore.resize(); // No height=0 event: window restoration is the authoritative end signal.
  assert.strictEqual(restored.data.keyboardHeight, 0);
  console.log('TRACE AE-A01-XR02 raised=300 afterWindowRestore=' + restored.data.keyboardHeight + ' keyboardZeroEvent=0');
  restored.close();
});

test('AE-UI-02', '窗口与键盘只取一次最大遮挡，切输入/方式不双重上移', async () => {
  const s = world(700), c = s.component();
  c.open();
  focus(c, 'phone');
  s.windowHeight = 420;
  s.keyboard(280);
  assert.strictEqual(c.data.keyboardHeight, 280);
  blur(c, 'phone');
  focus(c, 'password');
  s.keyboard(280);
  assert.strictEqual(c.data.keyboardHeight, 280, '同一键盘高度不能累计成 560');
  console.log('TRACE AE-A01-XR03 detailHeight=280 repeated=' + c.data.keyboardHeight);
  s.keyboard(0);
  assert.strictEqual(c.data.keyboardHeight, 280, '窗口仍缩小时保留窗口遮挡');
  s.windowHeight = 700;
  s.resize();
  assert.strictEqual(c.data.keyboardHeight, 0);
  c.close();

  const mode = world(700), switching = mode.component();
  switching.open();
  focus(switching, 'password');
  mode.keyboard(280);
  assert.strictEqual(switching.data.keyboardHeight, 280);
  switching.setMode('wechat');
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.strictEqual(switching.data.keyboardHeight, 280, '仍打开的键盘必须保持原高度');
  console.log('TRACE AE-A01-XR03 afterModeSwitch=' + switching.data.keyboardHeight);
  mode.keyboard(0);
  assert.strictEqual(switching.data.keyboardHeight, 0);
  switching.close();
});

test('AE-UI-03', 'show/hide/detach 按原函数引用成对监听释放并清残留计时器', () => {
  const s = world(700), c = s.component(), definition = c.__definition;
  c.open();
  assert.strictEqual(s.keyboardListeners.length, 1);
  assert.strictEqual(s.resizeListeners.length, 1);
  const keyboardFn = s.keyboardListeners[0], resizeFn = s.resizeListeners[0];
  assert.strictEqual(c._onKeyboardChange, keyboardFn);
  assert.strictEqual(c._onWindowResize, resizeFn);
  s.windowHeight = 420;
  s.resize();
  assert.strictEqual(c.data.keyboardHeight, 280);
  definition.pageLifetimes.hide.call(c);
  assert.strictEqual(s.keyboardListeners.length, 0);
  assert.strictEqual(s.resizeListeners.length, 0);
  assert.strictEqual(c.data.keyboardHeight, 0);
  definition.pageLifetimes.show.call(c);
  assert.strictEqual(s.keyboardListeners.length, 1);
  assert.strictEqual(s.resizeListeners.length, 1);
  for (let index = 0; index < 5; index += 1) {
    c.close();
    assert.strictEqual(s.keyboardListeners.length, 0);
    assert.strictEqual(s.resizeListeners.length, 0);
    c.open();
    assert.strictEqual(s.keyboardListeners.length, 1);
    assert.strictEqual(s.resizeListeners.length, 1);
    assert.strictEqual(c.data.keyboardHeight, 0);
  }
  blur(c, 'phone');
  assert(c._layoutAuditTimer);
  definition.lifetimes.detached.call(c);
  assert.strictEqual(s.keyboardListeners.length, 0);
  assert.strictEqual(s.resizeListeners.length, 0);
  assert.strictEqual(c._layoutAuditTimer, null);
});

test('AE-UI-06', '安全页日/夜返回栏连续，44px 点击区和 WXML 结构不变', async () => {
  const css = read('pages/account/security/security.wxss');
  const wxml = read('pages/account/security/security.wxml');
  assert(css.includes('background: #173E32'));
  assert(css.includes('background: #10221B'));
  assert(css.includes('min-height: 44px'));
  assert(css.includes('color: #FFFFFF'));
  assert(css.includes('color: #EAF2EC'));
  assert(wxml.includes('class="jade-account-backbar"'));
  assert(wxml.includes('class="jade-main-link jade-account-back"'));
  assert(wxml.indexOf('jade-account-backbar') < wxml.indexOf('jade-main-hero jade-header'));
  const probe = await browserProbe();
  assert.strictEqual(probe.security.length, 2);
});

test('AE-UI-07', '320/375/390/430 宽与键盘高度下滚动区为正且主控件不缩字', async () => {
  const css = read('components/login-sheet/login-sheet.wxss');
  assert(css.includes('width:100%'));
  assert(css.includes('min-width:0'));
  assert(css.includes('flex:1;width:0'));
  assert(css.includes('font-size:16px'));
  assert(css.includes('min-height:54px'));
  for (const width of [320, 375, 390, 430]) {
    const inner = width - 32;
    assert(inner > 112 + 8, width + ' 宽应容纳验证码按钮与输入框');
    assert(80 <= inner, width + ' 宽应容纳次级链接最小宽度');
    assert(css.includes('flex-wrap:nowrap'));
  }
  const probe = await browserProbe();
  assert.deepStrictEqual(probe.layouts.map(item => item.width), [320, 375, 390, 430]);
  const s = world(700), c = s.component();
  c.open();
  s.windowHeight = 380;
  s.keyboard(300);
  assert(c.data.scrollHeight >= 100);
  assert.strictEqual(c.data.keyboardHeight, 320);
  c.close();
});

test('AE-UI-04/05/08', '注册 IA、统一字段和注册可用状态文案延期 A02', () => {
  results.push({ id: 'AE-UI-04', status: 'DEFERRED_TO_A02', layer: 'L' });
  results.push({ id: 'AE-UI-05', status: 'DEFERRED_TO_A02', layer: 'L' });
  results.push({ id: 'AE-UI-08', status: 'DEFERRED_TO_A02', layer: 'L' });
  console.log('DEFERRED AE-UI-04 DEFERRED_TO_A02');
  console.log('DEFERRED AE-UI-05 DEFERRED_TO_A02');
  console.log('DEFERRED AE-UI-08 DEFERRED_TO_A02');
});

async function run() {
  for (const item of tests) {
    try {
      await item.fn();
      if (!['AE-UI-04/05/08'].includes(item.id)) {
        results.push({
          id: item.id,
          title: item.title,
          status: 'PASS',
          layer: 'L',
          browser: ['AE-UI-06', 'AE-UI-07'].includes(item.id) ? 'PASS_LAYOUT_ONLY' : 'NOT_RUN',
        });
        console.log('PASS ' + item.id + ' ' + item.title);
      }
    } catch (error) {
      results.push({ id: item.id, title: item.title, status: 'FAIL', layer: 'L', error: error.stack });
      console.log('FAIL ' + item.id + ' ' + item.title + ' :: ' + error.stack);
    }
  }
  const required = ['AE-UI-01', 'AE-UI-02', 'AE-UI-03', 'AE-UI-06', 'AE-UI-07'];
  const missing = required.filter(id => !results.some(result => result.id === id));
  if (missing.length) {
    results.push({ id: 'CASE_COVERAGE', status: 'FAIL', error: 'missing=' + missing.join(',') });
    console.log('FAIL CASE_COVERAGE missing=' + missing.join(','));
  }
  const fail = results.filter(result => result.status === 'FAIL').length;
  const pass = results.filter(result => result.status === 'PASS').length;
  console.log(JSON.stringify({ suite: 'account-entry-keyboard-pages', layer: 'L_STATIC', pass, fail, results }));
  console.log('PASS=' + pass + ' FAIL=' + fail + ' DEFERRED_TO_A02=3; P=PASS_LAYOUT_ONLY_UI06_UI07_ELSE_NOT_RUN; W/ANDROID/IPHONE=NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

run().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});

