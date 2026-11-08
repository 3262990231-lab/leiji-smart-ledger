/**
 * 全页顶部导航（第 11 轮 B11-1）。
 *
 * 样式在 `top-nav.wxss`（线 A 写的，类名以那里为准）；这里只负责数据与行为：
 *   · 属性：`title`（必填）、`showBack`（默认 false）、`showRefresh`（默认 false）；
 *   · 绿色底走 `CONFIG.THEME.primary`；标题**真居中**（`.top-nav__title` 绝对定位，见 wxss）；
 *   · 状态栏高度与胶囊让位来自 `utils/navbar.js` 的**唯一一份**算法（不再从订单页复制）；
 *   · 返回（第 20 轮 B20-4 收紧）：`showBack` 只是"允许渲染"，**没有上一页时不渲染返回键** ——
 *     `canBack = getCurrentPages().length > 1`（扫码 / 分享直接进订单页、详情页时左上角不再有返回）；
 *     真点返回时：有上一页就 `navigateBack`，否则回**角色落地页**（`utils/nav.js` 的 `landingUrl`）；
 *   · 刷新：只 `triggerEvent('refresh')` —— 具体拉什么由页面决定（订单页仍走各自 `onRefresh`）。
 */

'use strict';

const CONFIG = require('../../utils/config');
const navbar = require('../../utils/navbar');
const { roleOf, landingUrl } = require('../../utils/nav');
const session = require('../../utils/session-state');

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  options: {
    // 标题字号走 app.wxss 的适老刻度类（组件内要能吃到全局类，见 top-nav.wxss 顶注）
    addGlobalClass: true,
  },

  properties: {
    title: { type: String, value: '' },
    showBack: { type: Boolean, value: false },
    showRefresh: { type: Boolean, value: false },
    jade: { type: Boolean, value: false },
    tone: { type: String, value: 'light' },
    density: { type: String, value: 'user' },
    showBrand: { type: Boolean, value: false },
    agentName: { type: String, value: '' },
    variant: { type: String, value: '' },
  },

  data: Object.assign({ icons: CONFIG.ICON, canBack: false, touchStyle: '', brandStyle: '', jadeClasses: '', backIconStyle: '' }, navbar.styles()),

  observers: {
    'jade, tone, density, showBrand, canBack, agentName, variant': function () { this.refreshStyles(); },
  },

  lifetimes: {
    attached() { this.showTheme();
      this.refreshCanBack();
      this.refreshStyles();
    },
    detached() { this.hideTheme(); },
  },

  // 页面每次显示都再判一次：组件 attached 只跑一次，而"被别的页压过又回来"的栈深可能变过。
  pageLifetimes: {
    show() { this.showTheme();
      this.refreshCanBack();
      this.refreshStyles();
    },
    hide() { this.hideTheme(); },
  },

  methods: {
    showTheme() {
      this._a04Visible = true;
      try { const pages = getCurrentPages(); this._a04Owner = pages[pages.length - 1]; } catch (e) { this._a04Owner = null; }
      this.refreshTheme();
    },
    hideTheme() { this._a04Visible = false; this._a04Generation = (this._a04Generation || 0) + 1; },
    isThemeVisible() {
      if (!this._a04Visible || !this._a04Owner) return false;
      try { const pages = getCurrentPages(); return pages[pages.length - 1] === this._a04Owner; } catch (e) { return false; }
    },
    applySystemForeground(background) {
      if (!this.isThemeVisible()) return;
      const colors = a04Theme.navigationColors(background);
      if (!colors) return;
      const generation = this._a04Generation = (this._a04Generation || 0) + 1;
      if (typeof wx === 'undefined' || typeof wx.setNavigationBarColor !== 'function'
        || (typeof wx.canIUse === 'function' && !wx.canIUse('setNavigationBarColor'))) {
        this._a04NavStatus = 'UNSUPPORTED'; return;
      }
      this._a04NavStatus = 'PENDING';
      const settle = status => { if (this.isThemeVisible() && generation === this._a04Generation) this._a04NavStatus = status; };
      try { wx.setNavigationBarColor(Object.assign({}, colors, { animation: { duration: 0, timingFunc: 'linear' },
        success: () => settle('APPLIED'), fail: () => settle('FAILED') })); }
      catch (e) { settle('FAILED'); }
    },
    refreshTheme() {
      const mode = a04Session.themeOf();
      this.setData({ a04NightClass: a04Theme.pageClass(mode) });
      // Existing bound pages use either theme or nightClass. Refresh their
      // display fields on return, without replacing any page lifecycle/loader.
      if (this.isThemeVisible() && this._a04Owner.data && typeof this._a04Owner.setData === 'function') {
        const owner = this._a04Owner, patch = {};
        if (Object.prototype.hasOwnProperty.call(owner.data, 'theme') && owner.data.theme !== mode) patch.theme = mode;
        if (Object.prototype.hasOwnProperty.call(owner.data, 'nightClass') && owner.data.nightClass !== a04Theme.pageClass(mode)) patch.nightClass = a04Theme.pageClass(mode);
        if (Object.keys(patch).length) owner.setData(patch);
      }
      this.refreshStyles();
    },

    refreshStyles() {
      const metrics = navbar.metrics();
      if (!this.data.jade) {
        const styles = navbar.styles(metrics);
        this.setData(Object.assign({ icons: CONFIG.ICON, touchStyle: '', brandStyle: '', jadeClasses: '', backIconStyle: '' }, styles));
        const background = /background(?:-color)?:\s*(#[a-f\d]{6})/i.exec(styles.navStyle || '');
        if (background) this.applySystemForeground(background[1]);
        return;
      }
      const manage = this.data.density === 'manage';
      const touch = manage ? 44 : 48;
      const bar = Math.max(metrics.bar, manage ? 48 : 56);
      const theme = a04Theme.getTokens(a04Session.themeOf());
      const dark = this.data.tone === 'jade';
      const inset = ['layer', 'focus'].includes(this.data.variant) ? 18 : 16;
      const left = this.data.showBack && this.data.canBack ? touch : inset;
      // 品牌容器可以换行，不与胶囊/刷新/返回热区重叠。
      this.setData({
        jadeClasses: 'jade jade--' + (manage ? 'manage' : 'user'),
        icons: Object.assign({}, CONFIG.ICON, { back: theme.backIcons[(dark || a04Session.themeOf()) ? 'jade' : 'light'] }),
        backIconStyle: 'width:' + CONFIG.NAV.jade.iconSize + ';height:' + CONFIG.NAV.jade.iconSize + ';',
        navStyle: 'padding-top:' + metrics.statusBar + 'px;background:' + (dark ? theme.brand : theme.surface)
          + ';color:' + (dark ? '#FFFFFF' : theme.text) + ';z-index:30;',
        navBarStyle: 'min-height:' + bar + 'px;padding-right:' + metrics.rightPad + 'px;'
          + (this.data.variant === 'focus' ? 'border-top:3px solid ' + theme.gold + ';' : ''),
        navSpacerStyle: 'height:' + (metrics.statusBar + bar) + 'px;',
        navActionStyle: 'padding-right:0;',
        touchStyle: 'width:' + touch + 'px;min-width:' + touch + 'px;height:' + touch + 'px;padding-left:0;',
        brandStyle: 'padding-left:' + (left === inset ? inset : 0) + 'px;max-width:calc(100% - '
          + (left + (this.data.showRefresh ? touch : 0)) + 'px);',
      });
      this.applySystemForeground(dark ? theme.brand : theme.surface);
      // 长代理名换行后用实际条高更新占位；只读布局，不改变返回/胶囊算法。
      const measure = () => {
        if (this._a04Visible === false) return;
        if (typeof this.createSelectorQuery !== 'function') return;
        this.createSelectorQuery().select('.top-nav').boundingClientRect(rect => {
          if (this._a04Visible === false) return;
          if (rect && Number.isFinite(rect.height) && rect.height > 0) {
            this.setData({ navSpacerStyle: 'height:' + rect.height + 'px;' });
          }
        }).exec();
      };
      if (typeof wx.nextTick === 'function') wx.nextTick(measure);
      else measure();
    },
    /**
     * 第 20 轮 B20-4：`show-back="{{true}}"` 只代表"这一页允许有返回"，
     * **真有没有上一页**由这里判 —— 栈深 > 1 才渲染返回键；判不出来按"没有上一页"处理。
     */
    refreshCanBack() {
      let stack = 1;
      try {
        stack = typeof getCurrentPages === 'function' ? getCurrentPages().length : 1;
      } catch (err) {
        stack = 1;
      }
      const canBack = Number(stack) > 1;
      if (canBack !== this.data.canBack) this.setData({ canBack: canBack });
    },

    /** 有上一页就返回；没有（扫码/分享直接进）就回落地页 —— 不回退出小程序 */
    async onBack() {
      const ticket = session.capture();
      let page = null;
      try { const pages = getCurrentPages(); page = pages[pages.length - 1]; } catch (err) { /* 无栈 */ }
      if (page && typeof page.beforeLeave === 'function' && !await page.beforeLeave()) return;
      if (!session.isCurrent(ticket)) return;
      let stack = 0;
      try {
        stack = typeof getCurrentPages === 'function' ? getCurrentPages().length : 0;
      } catch (err) {
        stack = 0;
      }
      if (stack > 1) {
        wx.navigateBack({ delta: 1 });
        return;
      }
      wx.redirectTo({ url: landingUrl(roleOf(CONFIG.ROLE.USER)) });
    },

    /** 刷新：交给页面（同一个组件被 10 个页面用，各自刷各自的数据） */
    onRefresh() {
      this.triggerEvent('refresh');
    },
  },
});
