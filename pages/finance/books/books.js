/**
 * JADE-V2-A05 · P-books「我的账本」（finance/admin）。
 *
 * 数据只走 `ledgerBook.list` / `ledgerBook.create`（V2 信封：schemaVersion 2 + contextToken）。
 *   · 选中账本 = 写会话级当前账本（utils/ledger.js readActiveBook/writeActiveBook）并标脏；
 *     summary 下次 onShow 检测到变更 → 清旧游标/旧在途、整页重载（BOOK-01/BOOK-05）；
 *   · work 是虚拟工作账本（B05 裁定：不落库、无删/改型）；新建由服务端固定 manual；
 *   · name 1—30 码点，重名 `BOOK_NAME_EXISTS` 时保留输入（重新打开输入层、原值带回）；
 *   · 本页不挂悬浮「记一笔」，也不出现订单型入口（手工账本不接收订单）。
 */

'use strict';

const { call } = require('../../../utils/cloud');
const cache = require('../../../utils/cache');
const ledger = require('../../../utils/ledger');
const { roleOf, landingUrl } = require('../../../utils/nav');
const CONFIG = require('../../../utils/config');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

function contextTokenOf() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const auth = (app && app.globalData && app.globalData.auth) || {};
    return String(auth.contextToken || '');
  } catch (err) {
    return '';
  }
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  data: {
    loading: true,
    loadFailed: false,
    loadForbidden: false,
    books: [],
    hasBooks: false,
    currentBookId: '',
    creating: false,
    navRole: 'finance',
    workAreaText: '财务工作区',
  },

  onLoad() {
    const role = roleOf('finance');
    this.setData({
      navRole: role,
      workAreaText: role === CONFIG.ROLE.ADMIN ? '老板工作区' : '财务工作区',
    });
  },

  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    this.loadBooks();
  },

  onPullDownRefresh() {
    const done = function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    };
    const result = this.loadBooks();
    if (result && typeof result.then === 'function') result.then(done, done);
    else done();
  },

  async loadBooks() {
    this.setData({ loading: true, loadFailed: false, loadForbidden: false });
    try {
      const data = await call('ledgerBook', {
        action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
      });
      const current = ledger.readActiveBook();
      const books = ((data && data.items) || []).map(function (item) {
        const type = item.type === 'manual' ? 'manual' : 'work';
        const bookId = String(item.bookId || '');
        return {
          bookId: bookId,
          name: String(item.name || '') || (type === 'work' ? '工作账本' : '手工账本'),
          type: type,
          isWork: type === 'work',
          current: current.bookId ? bookId === String(current.bookId) : type === 'work',
          badgeText: type === 'work' ? '工作' : '手工',
          subtitle: type === 'work'
            ? '关联经营账本 · 订单自动入账'
            : '共享手工账本 · 仅手工记录',
        };
      });
      this.setData({
        loading: false,
        books: books,
        hasBooks: books.length > 0, // 派生布尔：glass-easel 模板不判数组 `.length`
        currentBookId: current.bookId || '',
      });
    } catch (err) {
      const code = (err && err.code) || '';
      const forbidden = code === CONFIG.CODE.FORBIDDEN || code === CONFIG.CODE.UNAUTHORIZED ||
        code === 'CONTEXT_EXPIRED';
      this.setData({ loading: false, loadFailed: !forbidden, loadForbidden: forbidden });
    }
  },

  onStateAction(e) {
    const state = (e && e.detail && e.detail.state) || '';
    if (state === 'forbidden') {
      wx.reLaunch({ url: landingUrl(this.data.navRole || CONFIG.ROLE.FINANCE) });
      return;
    }
    this.loadBooks();
  },

  markLedgerDirty() {
    cache.markDirty('ledger');
    cache.markDirty('summary');
    try {
      const app = getApp();
      if (app && app.globalData) app.globalData.ledgerDirty = true;
    } catch (err) {
      /* 无 App 上下文时靠 cache 脏标记兜底 */
    }
  },

  /**
   * 选择账本：写当前账本 + 标脏 → 回账面。
   *   · 从 summary 进来 → 原路返回（summary onShow 按新账本整页重载）；
   *   · 从客户管理工具等其他来源进来 → 直接去账面（P-books「选择→ledger」）。
   */
  onPickBook(e) {
    const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
    const bookId = String(dataset.id || '');
    const book = (this.data.books || []).filter(function (item) {
      return item.bookId === bookId;
    })[0];
    if (!book) return;
    ledger.writeActiveBook({ bookId: book.bookId, name: book.name, type: book.type });
    this.markLedgerDirty();
    this.setData({ currentBookId: book.bookId });
    this.jadeToast('已切换到「' + book.name + '」', 'success');
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
    const prev = pages.length > 1 ? pages[pages.length - 2] : null;
    const prevRoute = prev && typeof prev.route === 'string' ? prev.route : '';
    if (prevRoute === 'pages/finance/summary/summary' && typeof wx.navigateBack === 'function') {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.redirectTo({ url: '/pages/finance/summary/summary' });
  },

  /** 新建账本（输入层）：1—30 码点；重名留输入；成功后选中并留在本页。 */
  async onOpenNew() {
    if (this.data.creating) return;
    let preset = '';
    let presetError = '';
    for (;;) {
      const res = await this.openDialog({
        mode: 'input',
        title: '新建账本',
        subject: presetError || '手工账本在代理内共享，不接收订单。',
        message: presetError ? '这个名称已经有了，换一个。' : '名称 1—30 个字。',
        confirmText: '新建',
        value: preset,
        placeholder: '账本名称',
        maxlength: 30,
      });
      if (!res.confirm) return;
      const name = String(res.content || '').trim();
      const points = Array.from(name).length;
      if (points < 1 || points > 30) {
        preset = name;
        presetError = '名称需为 1—30 个字';
        continue;
      }
      this.setData({ creating: true });
      try {
        const data = await call('ledgerBook', {
          action: 'create', schemaVersion: 2, contextToken: contextTokenOf(),
          name: name, clientRequestId: ledger.newRequestId('booknew'),
        });
        const createdId = String((data && data.bookId) || '');
        if (!createdId) {
          // 服务端未返回 bookId：不猜测、不落本地假账本
          this.setData({ creating: false });
          this.jadeToast('创建结果不完整，请刷新后重试', 'error');
          return;
        }
        const created = {
          bookId: createdId,
          name: String((data && data.name) || name),
          type: 'manual',
        };
        ledger.writeActiveBook(created);
        this.markLedgerDirty();
        this.setData({ creating: false, currentBookId: created.bookId });
        this.jadeToast('已创建并切换', 'success');
        await this.loadBooks();
        return;
      } catch (err) {
        this.setData({ creating: false });
        if (err && err.code === 'BOOK_NAME_EXISTS') {
          preset = name;
          presetError = '已有同名账本';
          continue;
        }
        this.jadeToast((err && err.message) || '创建失败，请稍后重试', 'error');
        return;
      }
    }
  },

  /** 导出入口：默认当前账本（export 页内仍可换账本）。 */
  onOpenExport() {
    const currentId = this.data.currentBookId;
    const books = this.data.books || [];
    const book = books.filter(function (item) { return item.bookId === currentId; })[0] ||
      books.filter(function (item) { return item.current; })[0] || null;
    const query = [];
    if (book && book.bookId) query.push('bookId=' + encodeURIComponent(book.bookId));
    if (book && book.name) query.push('bookName=' + encodeURIComponent(book.name));
    wx.navigateTo({
      url: '/pages/finance/export/export' + (query.length ? '?' + query.join('&') : ''),
    });
  },
})));
