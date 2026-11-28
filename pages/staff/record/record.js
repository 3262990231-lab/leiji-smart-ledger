/**
 * 记录 —— **备忘录**（需求方 2026-09-28 明确："记录就是记录，是备忘录"）。
 *
 * 这一页我理解错过两版，把两版都记在这里，免得第三次再错：
 *   ① 第一版：必须带 `requestId` 才能打开的**记账表单** —— 错
 *   ② 第二版：只读的**收款流水台账** —— 也错
 *   ③ 现在：**工作人员自己记的备忘**（随手记点事）—— 对
 *
 * 所以：本页**跟金额、跟订单、跟账面都没有关系**。
 * 金额和备注仍然在**订单页**填（需求方原话："工作人是从订单页提金额和备注"）。
 *
 * JADE-V2-A03：接真 staffNote（本人当前租户；list 走 V2 信封＋contextToken）；
 * 新建/详情在 pages/staff/note-edit；已去账目跳转（旧 onRecordDblTap → 账目详情的接线移除）。
 */

const { call } = require('../../../utils/cloud');
const { roleOf, landingUrl } = require('../../../utils/nav');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');

const VIEW_ROUTE = '/pages/staff/record/record';

function conditionOf(data) {
  return { query: String(data.query || '') };
}

function conditionKey(condition) {
  return JSON.stringify(condition);
}

function listFlags(items, loading, failed) {
  const hasItems = !!(items && items.length);
  return {
    hasItems: hasItems,
    showInitialLoading: !!loading && !hasItems,
    showLoadError: !loading && !!failed && !hasItems,
    showEmpty: !loading && !failed && !hasItems,
  };
}

function mergeRows(current, incoming) {
  const rows = (current || []).slice();
  (incoming || []).forEach(function (item) {
    if (!rows.some(function (row) { return row.noteId === item.noteId; })) rows.push(item);
  });
  return rows;
}

function auth() { const g = getApp().globalData; return (g && g.auth) || {}; }
function toLogin() {
  const g = getApp().globalData;
  if (g.auth) { g.auth.contextToken = ''; g.auth.sessionToken = ''; }
  wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
}

function agentNameOf() {
  const fromSession = session.agentName();
  if (fromSession) return fromSession;
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const attr = app && app.globalData && app.globalData.attribution;
    return session.usableAgentName(attr && attr.tenantName, attr && attr.publicAgentCode);
  } catch (err) {
    return '';
  }
}

function formatUpdatedAt(value) {
  if (value === null || value === undefined || value === '') return '';
  const numeric = Number(value);
  const date = Number.isFinite(numeric) && numeric > 0
    ? new Date(numeric < 100000000000 ? numeric * 1000 : numeric)
    : new Date(String(value));
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hm = String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  return date.getFullYear() === now.getFullYear()
    ? month + '月' + day + '日 ' + hm
    : date.getFullYear() + '年' + month + '月' + day + '日';
}

function codeEntryOf(role) {
  return role === 'sales'
    ? { codeEntryTitle: '推广码', codeEntryNote: '给新客户扫你的专属推广码，首次绑定后归属你' }
    : { codeEntryTitle: '代理码', codeEntryNote: '给客户扫码注册，自动归到本代理' };
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: {
    navRole: 'staff',
    navActive: 'record',
    agentName: '',
    codeEntryTitle: '代理码',
    codeEntryNote: '给客户扫码注册，自动归到本代理',
    loading: true,
    forbidden: false,
    failed: false,
    hasItems: false,
    showInitialLoading: true,
    showLoadError: false,
    showEmpty: false,
    errorText: '',
    pageErrorText: '',
    pageErrorCursor: null,
    items: [],
    total: 0,
    nextCursor: null,
    hasMore: false,
    query: '',
  },

  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Math.max(0, Number(saved.scrollTop) || 0);
    this._queryGeneration = 0;
    this._querySnapshot = conditionOf(this.data);
    this._unwatch = session.watchPage(this, () => this.clearIdentity());
    const navRole = roleOf('staff');
    this.setData(Object.assign({ navRole: navRole, agentName: agentNameOf() }, codeEntryOf(navRole)));
    if (!auth().contextToken) { toLogin(); return; }
    this.loadFirst();
  },

  onSessionReady() {
    const navRole = roleOf('staff');
    this.setData(Object.assign({ navRole: navRole, agentName: agentNameOf() }, codeEntryOf(navRole)));
    if (!auth().contextToken) return Promise.resolve(false);
    return this.loadFirst();
  },

  onReady() { session.restorePageScroll(this.pageScrollTop); },

  onShow() {
    const navRole = roleOf('staff');
    this.setData(Object.assign({
      nightClass: a04Theme.pageClass(a04Session.themeOf()),
      navRole: navRole,
      agentName: agentNameOf(),
    }, codeEntryOf(navRole)));
    // 从编辑页返回后刷新：服务端真实保存成功才回列表（失败不提示成功）。
    if (this._loadedOnce) this.loadFirst();
    this._loadedOnce = true;
  },

  onUnload() {
    this._unloaded = true;
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    if (this._unwatch) {
      this._unwatch();
      this._unwatch = null;
    }
  },

  onPageScroll(e) { this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0); },
  onHide() {
    this.saveViewState();
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    this._pageRequesting = false;
  },

  clearIdentity() {
    this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
    this._pageRequesting = false;
    this.setData({
      forbidden: true, loading: false, failed: false, errorText: '',
      items: [], total: 0, nextCursor: null, hasMore: false,
      pageErrorText: '', pageErrorCursor: null,
      hasItems: false, showInitialLoading: false, showLoadError: false, showEmpty: false,
    });
  },

  saveViewState() {
    // 搜索词属未提交表单输入，不进入页面状态白名单（S-08 硬规则）；只保留滚动位置。
    session.write(VIEW_ROUTE, { scrollTop: Math.max(0, Number(this.pageScrollTop) || 0) });
  },

  onOpenAgentCode() {
    wx.navigateTo({ url: '/pages/admin/agent-code/agent-code' });
  },

  onOpenMine() {
    wx.navigateTo({ url: '/pages/common/mine/mine' });
  },

  onNewNote() {
    wx.navigateTo({ url: '/pages/staff/note-edit/note-edit' });
  },

  onOpenNote(e) {
    const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
    const noteId = String(dataset.id || '');
    if (!noteId) return;
    wx.navigateTo({ url: '/pages/staff/note-edit/note-edit?noteId=' + encodeURIComponent(noteId) });
  },

  onKeywordInput(e) { this.setData({ query: e.detail.value }); },
  onSearch() { this.pageScrollTop = 0; this.saveViewState(); this.loadFirst(); },
  onClearSearch() {
    if (!this.data.query) return;
    this.setData({ query: '' });
    this.pageScrollTop = 0;
    this.saveViewState();
    this.loadFirst();
  },
  onEmptyAction() {
    if (this.data.query) return this.onClearSearch();
    return this.onNewNote();
  },
  onStateAction() {
    const identity = session.currentIdentity();
    wx.redirectTo({ url: landingUrl(identity ? identity.role : '') });
  },

  async onPullDownRefresh() {
    try {
      if (auth().contextToken) await this.loadFirst();
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  async loadFirst() {
    const generation = (Number(this._queryGeneration) || 0) + 1;
    this._queryGeneration = generation;
    this._pageRequesting = false;
    const condition = conditionOf(this.data);
    this._querySnapshot = condition;
    this.setData({
      items: [], nextCursor: null, hasMore: false,
      loading: true, forbidden: false, failed: false, errorText: '', pageErrorText: '', pageErrorCursor: null,
      ...listFlags([], true, false),
    });
    return this.loadPageInternal(null, true, generation, condition);
  },

  async loadPage(cursor, reset) {
    if (reset === true) return this.loadFirst();
    const condition = conditionOf(this.data);
    if (!this._querySnapshot || conditionKey(this._querySnapshot) !== conditionKey(condition)) {
      this._querySnapshot = condition;
      this._queryGeneration = (Number(this._queryGeneration) || 0) + 1;
      this._pageRequesting = false;
    }
    return this.loadPageInternal(cursor, false, this._queryGeneration, condition);
  },

  async loadPageInternal(cursor, reset, generation, condition) {
    if (!reset && this._pageRequesting) return;
    if (!reset) this._pageRequesting = true;
    this.setData({ loading: true, failed: false, errorText: '', pageErrorText: '' });
    const ticket = session.capture();
    try {
      const data = await call('staffNote', {
        action: 'list', schemaVersion: 2, contextToken: auth().contextToken,
        query: condition.query, limit: 20, cursor: cursor === null ? undefined : cursor,
      });
      if (!session.alive(this, ticket) || generation !== this._queryGeneration ||
          conditionKey(conditionOf(this.data)) !== conditionKey(condition)) return;
      const items = ((data && data.items) || []).map(function (item) {
        return Object.assign({}, item, {
          titleText: item.title ? String(item.title) : '（无标题）',
          excerptText: item.excerpt ? String(item.excerpt) : '',
          pinnedMark: item.isPinned ? '📌 ' : '',
          updatedText: formatUpdatedAt(item.updatedAt),
        });
      });
      const nextItems = reset ? items : mergeRows(this.data.items, items);
      this.setData({
        loading: false,
        items: nextItems,
        total: Number(data && data.total) || 0,
        nextCursor: (data && data.nextCursor) || null,
        hasMore: !!(data && data.nextCursor),
        pageErrorText: '',
        pageErrorCursor: null,
        ...listFlags(nextItems, false, false),
      });
    } catch (err) {
      if (!session.alive(this, ticket) || generation !== this._queryGeneration ||
          conditionKey(conditionOf(this.data)) !== conditionKey(condition)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED' || code === 'UNAUTHORIZED') { toLogin(); return; }
      if (reset) {
        this.setData({
          loading: false, failed: true, errorText: statistics.messageOf(err),
          pageErrorText: '', pageErrorCursor: null,
          ...listFlags([], false, true),
        });
      } else {
        this.setData({
          loading: false, failed: false, errorText: '',
          pageErrorText: statistics.messageOf(err), pageErrorCursor: cursor,
        });
      }
    } finally {
      if (!reset && generation === this._queryGeneration) this._pageRequesting = false;
    }
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return;
    return this.loadPage(this.data.nextCursor, false);
  },

  onRetryPage() {
    if (this.data.pageErrorCursor === null || this.data.pageErrorCursor === undefined || this.data.loading) return;
    const cursor = this.data.pageErrorCursor;
    this.setData({ pageErrorText: '', pageErrorCursor: null });
    return this.loadPage(cursor, false);
  },
});
