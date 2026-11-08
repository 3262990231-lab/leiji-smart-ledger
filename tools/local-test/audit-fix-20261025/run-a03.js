'use strict';
/**
 * AF-A03 · 四图布局、身份单选、输入态、返回安全区与文案定向用例。
 *
 * L：实际页面/JS/WXML + 现有 session/cloud/nav 与隔离 wx。
 * P：本机 Chrome + 真实仓库 WXSS，渲染仓库结构片段并测量；不是 W/D。
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { fixture, page } = require('../jade-v2-1/run-r3-entry-pages');

const ROOT = path.resolve(__dirname, '../../..');
const EVIDENCE = path.join(ROOT, 'output/audit-fix-20261025/A/A03/implementation/p-layout');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PLAYWRIGHT = 'C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const tests = [], results = [];
const test = (id, layers, scenario, fn) => tests.push({ id, layers, scenario, fn });
const tick = () => new Promise(resolve => setImmediate(resolve));

function countAction(s, action) {
  return s.calls.filter(call => call.data && call.data.action === action).length;
}

function couponFixture(rows, options = {}) {
  const s = fixture('admin');
  const list = rows.map((row, index) => ({
    customerId: row.customerId || ('c-' + index),
    displayName: row.displayName || ('客户' + index),
  }));
  s.modal = { confirm: true };
  s.handler = (data, name) => {
    if (name === 'userList' && data.action === 'customersV2') {
      if (data.query === 'ERR') return s.fail('NETWORK_ERROR');
      if (data.query === 'EMPTY') return s.ok({ items: [], total: 0, nextCursor: null });
      if (data.query === 'OK') return s.ok({ items: list.slice(0, 1), total: 1, nextCursor: null });
      return s.ok({ items: list, total: options.total === undefined ? list.length : options.total, nextCursor: null });
    }
    if (name === 'userList' && data.action === 'createCustomerSelection') {
      return s.ok({
        selectionId: 'selection-a03',
        count: options.total === undefined ? list.length : options.total,
        expiresAt: '2026-11-01T00:00:00+08:00',
      });
    }
    if (name === 'coupon' && data.action === 'issue') {
      return s.ok({
        batchId: 'batch-a03', jobId: 'job-a03', selectedCount: options.total || list.length,
        state: 'done', succeeded: options.total || list.length, failed: 0, pending: 0, errors: [], couponCount: options.total || list.length,
      });
    }
    return s.baseHandler(data);
  };
  return s;
}

async function loadCoupon(rows, options) {
  const s = couponFixture(rows, options);
  const p = page(s, 'pages/admin/coupon-issue/coupon-issue.js');
  await p.ready;
  return { s, p };
}

test('AF-A03-01', { L: 'PASS', P: 'PASS', W: 'NOT_RUN', D: 'NOT_RUN' }, '发券 0/1/51、搜索空/错/结果与可提交状态一致', async () => {
  const zero = await loadCoupon([]);
  assert.strictEqual(zero.p.data.list.length, 0);
  assert.strictEqual(zero.p.data.canIssue, false);
  assert.strictEqual(zero.p.data.issueBlockedReason, '请选择客户');
  await zero.p.onSubmit();
  assert.strictEqual(countAction(zero.s, 'issue'), 0);
  assert(read('pages/admin/coupon-issue/coupon-issue.wxml').includes('disabled="{{!canIssue || submitting}}"'));

  const one = await loadCoupon([{ customerId: 'c1', displayName: '客户一' }]);
  one.p.toggleSelect({ currentTarget: { dataset: { id: 'c1' } } });
  assert.strictEqual(one.p.data.canIssue, true);
  await one.p.onSubmit();
  const oneIssue = one.s.calls.find(call => call.data.action === 'issue');
  assert(oneIssue);
  assert.deepStrictEqual(oneIssue.data.customerIds, ['c1']);
  assert.strictEqual(oneIssue.data.selectionId, undefined);
  assert.strictEqual(oneIssue.data.faceValueCents, 10000);

  const many = await loadCoupon([
    { customerId: 'c1', displayName: '客户一' },
    { customerId: 'c2', displayName: '客户二' },
    { customerId: 'c3', displayName: '客户三' },
  ], { total: 51 });
  await many.p.onSelectAll();
  assert.strictEqual(many.p.data.selectAllCount, 51);
  assert.strictEqual(many.p.data.canIssue, true);
  await many.p.onSubmit();
  const manyIssue = many.s.calls.find(call => call.data.action === 'issue');
  assert.strictEqual(manyIssue.data.selectionId, 'selection-a03');
  assert.strictEqual(manyIssue.data.customerIds, undefined);

  const search = await loadCoupon([{ customerId: 'c1', displayName: '客户一' }]);
  search.p.onKeywordInput({ detail: { value: 'EMPTY' } });
  await search.p.onSearch();
  assert.strictEqual(search.p.data.showEmpty, true);
  assert.strictEqual(search.p.data.canIssue, false);
  search.p.onKeywordInput({ detail: { value: 'ERR' } });
  await search.p.onSearch();
  assert.strictEqual(search.p.data.failed, true);
  assert.strictEqual(search.p.data.canIssue, false);
  assert.strictEqual(search.p.data.issueBlockedReason, '客户读取失败，请先重试');
  search.p.onKeywordInput({ detail: { value: 'OK' } });
  await search.p.onSearch();
  assert.strictEqual(search.p.data.failed, false);
  assert.strictEqual(search.p.data.list.length, 1);
  search.p.toggleSelect({ currentTarget: { dataset: { id: search.p.data.list[0].customerId } } });
  assert.strictEqual(search.p.data.canIssue, true);
  const visual = await runPProbe();
  assert.strictEqual(visual.couponLayouts.every(row => row.panelOpaque && row.titleWithinPanel), true);
});

test('AF-A03-02', { P: 'PASS', W: 'NOT_RUN', D: 'NOT_RUN' }, '320/375/390/430 发券卡与完整日期无横向溢出', async () => {
  const evidence = await runPProbe();
  for (const row of evidence.couponLayouts) {
    assert.strictEqual(row.horizontalOverflow, 0, row.width + ' 横向溢出');
    assert.strictEqual(row.panelOpaque, true, row.width + ' 卡片背景');
    assert.strictEqual(row.titleWithinPanel, true, row.width + ' 标题越出卡片');
    assert.strictEqual(row.dateValuesComplete, true, row.width + ' 日期未完整显示');
    assert(row.insetLeft >= 17.5 && row.insetRight >= 17.5, row.width + ' 页面边距');
  }
});

test('AF-A03-03', { L: 'PASS', P: 'PASS', W: 'NOT_RUN', D: 'NOT_RUN' }, '7 页 18 控件基础类与普通/焦点/错误/禁用四态', async () => {
  const specs = [
    ['pages/account/recover/recover.wxml', 'recoverPhone'],
    ['pages/account/recover/recover.wxml', 'recoverCode'],
    ['pages/account/recover/recover.wxml', 'newPassword'],
    ['pages/account/recover/recover.wxml', 'repeatPassword'],
    ['pages/account/security/security.wxml', 'credentialPhone'],
    ['pages/account/security/security.wxml', 'credentialCode'],
    ['pages/account/bind/bind.wxml', 'bind-code-input'],
    ['pages/account/activation/activation.wxml', 'activationCode'],
    ['pages/account/activation/activation.wxml', 'tenantName'],
    ['pages/account/activation/activation.wxml', 'publicCode'],
    ['pages/staff/note-edit/note-edit.wxml', 'data-field="title"'],
    ['pages/staff/note-edit/note-edit.wxml', 'data-field="body"'],
    ['pages/admin/coupon-issue/coupon-issue.wxml', 'coupon-issue-search'],
    ['pages/admin/coupon-issue/coupon-issue.wxml', 'coupon-issue-face'],
    ['pages/common/profile/profile.wxml', 'shopName'],
    ['pages/common/profile/profile.wxml', 'shopAddress'],
    ['pages/common/profile/profile.wxml', 'shopPhone'],
    ['pages/common/profile/profile.wxml', 'agentName'],
  ];
  assert.strictEqual(specs.length, 18);
  for (const [file, marker] of specs) {
    const source = read(file);
    const tags = [...source.matchAll(/<(?:input|textarea)\b[^>]*>/g)].map(item => item[0]);
    const tag = tags.find(item => item.includes(marker) || item.includes('data-field="' + marker.replace('coupon-issue-', '') + '"'));
    assert(tag, file + ' 缺少控件 ' + marker);
    const cls = (tag.match(/class="([^"]*)"/) || [])[1] || '';
    assert(cls.split(/\s+/).includes('jade-input'), file + ' 缺少 jade-input: ' + marker);
    assert(cls.split(/\s+/).includes('jade-main-input'), file + ' 缺少 jade-main-input: ' + marker);
  }
  const allInputs = specs.map(([file]) => file).filter((file, index, arr) => arr.indexOf(file) === index)
    .flatMap(file => [...read(file).matchAll(/<(?:input|textarea)\b[^>]*class="([^"]*jade-main-input[^"]*)"[^>]*>/g)].map(match => ({ file, cls: match[1] })));
  assert.strictEqual(allInputs.filter(item => !item.cls.split(/\s+/).includes('jade-input')).length, 0, '仍有主输入缺基础边界');

  const noteState = fixture('staff');
  noteState.handler = data => data.action === 'create' ? noteState.fail('NETWORK_ERROR') : noteState.baseHandler(data);
  const notePage = page(noteState, 'pages/staff/note-edit/note-edit.js');
  await notePage.ready;
  await notePage.onInput({ currentTarget: { dataset: { field: 'title' } }, detail: { value: '未提交标题' } });
  await notePage.onInput({ currentTarget: { dataset: { field: 'body' } }, detail: { value: '未提交正文' } });
  await notePage.onSave();
  assert.strictEqual(notePage.data.title, '未提交标题');
  assert.strictEqual(notePage.data.body, '未提交正文');
  assert(notePage.data.errorMessage);

  const evidence = await runPProbe();
  assert.strictEqual(evidence.inputStates.length, 72, '18 控件 × 4 宽');
  for (const row of evidence.inputStates) {
    assert.strictEqual(row.normal.borderStyle, 'solid', row.id + ' 普通边界');
    assert(row.normal.borderWidth > 0, row.id + ' 边界宽度');
    assert.strictEqual(row.normal.boxSizing, 'border-box', row.id + ' box-sizing');
    assert.strictEqual(row.focusSizeStable, true, row.id + ' focus 改变尺寸');
    assert.strictEqual(row.focusOutline, '2px', row.id + ' focus 2px');
    assert.strictEqual(row.errorChanged, true, row.id + ' error 态不可辨');
    assert.strictEqual(row.disabledChanged, true, row.id + ' disabled 态不可辨');
  }
});

test('AF-A03-04', { L: 'PASS', P: 'PASS', W: 'NOT_RUN', D: 'NOT_RUN' }, '身份整卡单选：未选/选一/切换、aria 与继续联动', async () => {
  const s = fixture('user');
  const p = page(s, 'pages/account/identity/identity.js');
  await p.ready;
  assert.strictEqual(p.data.selected, '');
  await p.onContinue();
  assert.strictEqual(s.nav.length, 0);
  p.onPickUser();
  assert.strictEqual(p.data.selected, 'user');
  p.onPickOwner();
  assert.strictEqual(p.data.selected, 'owner');
  p.onPickUser();
  assert.strictEqual(p.data.selected, 'user');
  const wxml = read('pages/account/identity/identity.wxml');
  assert(wxml.includes("identity-card--on"));
  assert(wxml.includes("aria-checked=\"{{selected === 'user'}}\""));
  assert(wxml.includes("aria-checked=\"{{selected === 'owner'}}\""));
  assert(wxml.includes('✓ 已选择'));
  assert(wxml.includes('disabled="{{loading || switching || !selected || errorMessage}}"'));
  assert(!wxml.includes('aria-pressed='));
  const evidence = await runPProbe();
  const cards = evidence.backLayouts[0].identityCards;
  assert.strictEqual(cards.length, 2);
  assert(cards.every(card => card.left >= 17.5 && card.right <= evidence.backLayouts[0].width - 17.5));
  assert.strictEqual(cards.filter(card => card.mark.startsWith('✓')).length, 1);
  assert.strictEqual(new Set(cards.map(card => Math.round(card.titleLeft))).size, 1);
  assert(cards.some(card => card.borderWidth >= 2 && card.selected));
});

test('AF-A03-05', { P: 'PASS', W: 'NOT_RUN', D: 'NOT_RUN' }, '身份/找回/安全返回与绑定次要动作：18px、44px、交叠 0', async () => {
  const evidence = await runPProbe();
  for (const row of evidence.backLayouts) {
    assert(row.accountBack.height >= 44, row.width + ' 找回/安全返回高度');
    assert(row.accountBack.left >= 17.5 && row.accountBack.right <= row.width - 17.5, row.width + ' 返回边距');
    assert(row.accountBack.bottom <= row.accountTop + 0.5, row.width + ' 返回压入 hero');
    assert(row.identityBack.height >= 44, row.width + ' 身份返回高度');
    assert(row.identityBack.top >= row.identityTop - 0.5 && row.identityBack.bottom <= row.identityBottom + 0.5, row.width + ' 身份返回越界');
    assert(row.identityBackWidth >= 44, row.width + ' 身份返回触区');
    assert.strictEqual(row.accountBackColor, 'rgb(32, 49, 41)', row.width + ' 找回/安全返回对比色');
    assert.strictEqual(row.identityBackColor, 'rgb(234, 242, 236)', row.width + ' 身份返回对比色');
  }
  const bindWxml = read('pages/account/bind/bind.wxml');
  const bindCss = read('pages/account/bind/bind.wxss');
  assert(bindWxml.includes('bind-code-entry'));
  assert(bindWxml.includes('bind-scan'));
  assert(bindWxml.includes('bind-skip'));
  assert(bindCss.includes('min-height: 52px'));
  assert(bindCss.includes('min-height: 44px'));
  assert(bindWxml.indexOf('bind-scan') < bindWxml.indexOf('bind-skip'));
});

test('AF-A03-06', { L: 'PASS' }, 'V07 技术词移除，真实业务后果保留', async () => {
  const files = [
    'pages/admin/coupon-issue/coupon-issue.wxml',
    'pages/account/bind/bind.wxml',
    'pages/account/recover/recover.wxml',
    'pages/account/security/security.wxml',
    'pages/account/activation/activation.wxml',
    'pages/common/profile/profile.wxml',
    'pages/staff/note-edit/note-edit.wxml',
  ];
  const text = files.map(read).join('\n');
  for (const banned of ['服务端解析完整范围', '解析只读', '登录凭证手机号', '协议暂不可用', '远端名称', '云端版本', '{{item.code}}']) {
    assert.strictEqual(text.includes(banned), false, '仍暴露技术词：' + banned);
  }
  const coupon = read('pages/admin/coupon-issue/coupon-issue.wxml');
  const bind = read('pages/account/bind/bind.wxml');
  const profile = read('pages/common/profile/profile.wxml');
  assert(coupon.includes('发放后不可撤回'));
  assert(coupon.includes('发券不产生账目'));
  assert(coupon.includes('确认入账在核对流程'));
  assert(bind.includes('确认后绑定该代理'));
  assert(bind.includes('已有归属的变更按申请流程处理'));
  assert(profile.includes('用于登录的手机号'));
  assert(profile.includes('不会改变用于登录的手机号'));
});

async function runPProbe() {
  if (global.__a03PProbe) return global.__a03PProbe;
  fs.mkdirSync(EVIDENCE, { recursive: true });
  const { chromium } = require(PLAYWRIGHT);
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--no-sandbox'],
  });
  const jade = read('styles/jade.wxss');
  const couponCss = read('pages/admin/coupon-issue/coupon-issue.wxss');
  const recoverCss = read('pages/account/recover/recover.wxss');
  const identityCss = read('pages/account/identity/identity.wxss');
  const noteCss = read('pages/staff/note-edit/note-edit.wxss');
  const reset = `html,body{margin:0;width:100%;} view{display:block;} picker{display:block;} button,input,textarea{font:inherit;} input,textarea{outline-offset:0;}`;
  const widths = [320, 375, 390, 430];
  const couponLayouts = [], inputStates = [], backLayouts = [], screenshots = [];
  try {
    const pageBrowser = await browser.newPage({ deviceScaleFactor: 1, locale: 'zh-CN' });
    await pageBrowser.route('**/*', route => {
      if (route.request().url().startsWith('about:')) return route.continue();
      return route.abort();
    });
    for (const width of widths) {
      await pageBrowser.setViewportSize({ width, height: 900 });
      await pageBrowser.setContent(couponHtml(jade + '\n' + couponCss + '\n' + reset));
      const measured = await pageBrowser.evaluate(() => {
        const hero = document.querySelector('.jade-main-hero').getBoundingClientRect();
        const panel = document.querySelector('.jade-ci-panel').getBoundingClientRect();
        const title = document.querySelector('.jade-ci-panel__title').getBoundingClientRect();
        const values = [...document.querySelectorAll('.jade-ci-date__value')];
        return {
          horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
          panelOpaque: getComputedStyle(document.querySelector('.jade-ci-panel')).backgroundColor !== 'rgba(0, 0, 0, 0)',
          titleWithinPanel: title.top >= panel.top && title.bottom <= panel.bottom && title.left >= panel.left && title.right <= panel.right,
          dateValuesComplete: values.every(node => {
            const style = getComputedStyle(node), rect = node.getBoundingClientRect();
            return style.whiteSpace === 'nowrap' && /^\d{4}-\d{2}-\d{2}$/.test(node.textContent.trim())
              && node.scrollWidth <= node.clientWidth + 1 && rect.height <= parseFloat(style.lineHeight || '24') * 1.5;
          }),
          insetLeft: panel.left,
          insetRight: window.innerWidth - panel.right,
          heroBottom: hero.bottom,
          panelTop: panel.top,
        };
      });
      const couponFile = path.join(EVIDENCE, `coupon-${width}.png`);
      await pageBrowser.screenshot({ path: couponFile, fullPage: true });
      screenshots.push(couponFile);
      couponLayouts.push(Object.assign({ width, screenshot: couponFile }, measured));

      await pageBrowser.setContent(inputHtml(jade + '\n' + couponCss + '\n' + noteCss + '\n' + reset));
      const states = await pageBrowser.evaluate(() => [...document.querySelectorAll('[data-probe-control]')].map(el => {
        const id = el.dataset.probeControl;
        const before = el.getBoundingClientRect();
        const normal = getComputedStyle(el);
        const normalData = {
          borderStyle: normal.borderTopStyle,
          borderWidth: parseFloat(normal.borderTopWidth),
          boxSizing: normal.boxSizing,
          background: normal.backgroundColor,
          width: before.width,
          height: before.height,
        };
        el.focus();
        const focused = getComputedStyle(el);
        const after = el.getBoundingClientRect();
        const focusData = {
          focusSizeStable: Math.abs(before.width - after.width) < 0.6 && Math.abs(before.height - after.height) < 0.6,
          focusOutline: focused.outlineWidth,
        };
        el.blur();
        el.classList.add('jade-main-input--error', 'jade-input--error');
        const errorColor = getComputedStyle(el).borderTopColor;
        el.classList.remove('jade-main-input--error', 'jade-input--error');
        el.disabled = true;
        const disabled = getComputedStyle(el);
        const disabledChanged = disabled.backgroundColor !== normalData.background || disabled.color !== normal.color;
        el.disabled = false;
        return Object.assign({ id, normal: normalData, errorChanged: errorColor !== normal.borderTopColor, disabledChanged }, focusData);
      }));
      assert.strictEqual(states.length, 18);
      inputStates.push(...states);
      if (width === 390) {
        const inputFile = path.join(EVIDENCE, 'inputs-390.png');
        await pageBrowser.screenshot({ path: inputFile, fullPage: true });
        screenshots.push(inputFile);
      }

      await pageBrowser.setContent(backHtml(jade + '\n' + recoverCss + '\n' + identityCss + '\n' + reset));
      const back = await pageBrowser.evaluate(() => {
        const rect = selector => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        return {
          width: window.innerWidth,
          accountBack: rect('.jade-account-back'),
          accountTop: rect('.jade-main-hero').top,
          identityBack: rect('.identity-back'),
          identityBackWidth: rect('.identity-back').width,
          accountBackColor: getComputedStyle(document.querySelector('.jade-account-back')).color,
          identityBackColor: getComputedStyle(document.querySelector('.identity-back')).color,
          identityTop: rect('.probe-identity .jade-main-hero').top,
          identityBottom: rect('.probe-identity .jade-main-hero').bottom,
          identityCards: [...document.querySelectorAll('.probe-identity .identity-card')].map(card => {
            const r = card.getBoundingClientRect();
            const title = card.querySelector('.identity-card__title').getBoundingClientRect();
            const style = getComputedStyle(card);
            return {
              selected: card.classList.contains('identity-card--on'),
              mark: String(card.querySelector('.identity-card__mark').textContent || '').trim(),
              borderWidth: parseFloat(style.borderTopWidth),
              left: r.left,
              right: r.right,
              titleLeft: title.left,
            };
          }),
          horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        };
      });
      const backFile = path.join(EVIDENCE, `back-${width}.png`);
      await pageBrowser.screenshot({ path: backFile, fullPage: true });
      screenshots.push(backFile);
      backLayouts.push(Object.assign({ screenshot: backFile }, back));
    }
    await pageBrowser.close();
  } finally {
    await browser.close();
  }
  const evidence = {
    renderer: 'local Chrome headless; repository jade/page WXSS + repository-aligned fragments',
    limitation: 'P only; no WeChat native component, keyboard, accessibility or device behavior.',
    widths,
    couponLayouts,
    inputStates,
    backLayouts,
    screenshots,
  };
  fs.writeFileSync(path.join(EVIDENCE, 'results.json'), JSON.stringify(evidence, null, 2) + '\n');
  global.__a03PProbe = evidence;
  return evidence;
}

function couponHtml(css) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
  <view class="jade jade--manage jade-coupon-issue">
    <view class="jade-main-hero jade-header"><view class="jade-main-eyebrow">代金券</view><view class="jade-main-title">发放代金券</view></view>
    <view class="jade-main-work">
      <view class="jade-ci-panel">
        <view class="jade-ci-panel__title jade-section-title">选择客户（已选 0 人）</view>
        <view class="jade-ci-search"><input class="jade-input jade-main-input" value=""><view class="jade-button">搜索</view></view>
        <view class="jade-main-link">选择全部筛选结果（共 51 人）</view>
      </view>
      <view class="jade-ci-panel"><view class="jade-ci-panel__title jade-section-title">面额</view><view class="jade-ci-face"><view class="jade-ci-face__chip">50 元</view><view class="jade-ci-face__chip jade-ci-face__chip--on">100 元</view><view class="jade-ci-face__chip">自定义</view></view></view>
      <view class="jade-ci-panel"><view class="jade-ci-panel__title jade-section-title">有效期</view><view class="jade-ci-date">
        <picker class="jade-ci-date__picker"><view class="jade-ci-date__box"><text class="jade-ci-date__label">开始日期</text><text class="jade-ci-date__value">2026-10-25</text></view></picker>
        <picker class="jade-ci-date__picker"><view class="jade-ci-date__box"><text class="jade-ci-date__label">结束日期（含当天）</text><text class="jade-ci-date__value">2026-11-23</text></view></picker>
      </view><view class="jade-main-note jade-ci-date__note">日期完整显示；结束日期含当天。</view></view>
      <view class="jade-ci-panel"><view class="jade-ci-summary__total">总票面 ¥0</view><button class="jade-primary-btn jade-button jade-primary-btn--block" disabled>确认发放</button></view>
    </view>
  </view></body></html>`;
}

function inputHtml(css) {
  const userIds = ['recoverPhone', 'recoverCode', 'newPassword', 'repeatPassword', 'credentialPhone', 'credentialCode',
    'bind-code-input', 'activationCode', 'tenantName', 'publicCode', 'note-title', 'note-body', 'shopName', 'shopAddress', 'shopPhone', 'agentName'];
  const inputs = userIds.map(id => id === 'note-body'
    ? `<textarea class="jade-input jade-main-input jne-body" data-probe-control="${id}">正文</textarea>`
    : `<input class="jade-input jade-main-input" id="${id}" data-probe-control="${id}" value="测试值">`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
    <view class="jade jade--user"><view class="jade-main-work"><view class="jade-main-panel">${inputs}</view></view></view>
    <view class="jade jade--manage jade-coupon-issue"><view class="jade-main-work"><view class="jade-ci-panel">
      <input class="jade-input jade-main-input" data-probe-control="coupon-issue-search" value="搜索">
      <input class="jade-input jade-main-input" data-probe-control="coupon-issue-face" value="100">
    </view></view></view>
  </body></html>`;
}

function backHtml(css) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
    <view class="jade jade--user"><view class="page"><view class="jade-account-backbar"><button class="jade-main-link jade-account-back">‹ 返回上一页</button></view>
      <view class="jade-main-hero jade-header"><view class="jade-main-title">设置 / 找回密码</view><view class="jade-main-note">安全说明</view></view></view></view>
    <view class="jade jade--user probe-identity"><view class="page"><view class="jade-main-hero jade-header">
      <button class="jade-main-link identity-back">‹ 返回入口</button><view class="jade-main-title">选择使用身份</view><view class="jade-main-note">以后可以切换，无需重新注册</view>
    </view><view class="jade-main-work"><view class="identity-options">
      <view class="jade-main-panel identity-card identity-card--on"><view class="identity-card__head"><view class="identity-card__title">客户</view><view class="identity-card__mark">✓ 已选择</view></view><view class="jade-main-note identity-card__note">用油申报与查看进度</view></view>
      <view class="jade-main-panel identity-card"><view class="identity-card__head"><view class="identity-card__title">老板</view><view class="identity-card__mark">未选择</view></view><view class="jade-main-note identity-card__note">管理代理业务；选择不等于已开通经营</view></view>
    </view></view></view></view>
  </body></html>`;
}

async function run() {
  for (const item of tests) {
    try {
      await item.fn();
      results.push({ id: item.id, status: 'PASS', layers: item.layers, scenario: item.scenario });
    } catch (error) {
      results.push({ id: item.id, status: 'FAIL', layers: item.layers, scenario: item.scenario, error: error.stack });
    }
  }
  const fail = results.filter(item => item.status === 'FAIL').length;
  for (const item of results) console.log(item.status + ' ' + item.id + ' ' + item.scenario + (item.error ? ' :: ' + item.error : ''));
  for (const item of results) console.log('LAYERS ' + item.id + ' ' + JSON.stringify(item.layers));
  console.log('AF_A03 PASS=' + (results.length - fail) + ' FAIL=' + fail + ' CASE_IDS=' + results.length);
  console.log('AF-A03-02 W=NOT_RUN D=NOT_RUN');
  console.log('AF-A03-03 W=NOT_RUN D=NOT_RUN');
  console.log('AF-A03-04 W=NOT_RUN D=NOT_RUN');
  console.log('AF-A03-05 W=NOT_RUN D=NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

if (require.main === module) run().catch(error => { console.error(error.stack); process.exitCode = 1; });

module.exports = { run, results, runPProbe };
