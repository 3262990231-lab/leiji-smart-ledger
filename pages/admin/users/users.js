/**
 * UI-09 老板客户（JADE-03-A05 收口）。
 *
 * 顺序（§6-H1）：品牌 → 搜索 → 账号列表 → 管理工具（代理码、归属申请）。
 *   · 列表只显示已加载页，**不得把列表长度当统计人数**；
 *   · 点击行按 `userId` 进 UI-23（R3 的 dbltap 别名＝单击；本文件保留
 *     `bind:dbltap="onUserDblTap"`——保留 run-jade-user.js JU-105 的原断言语义）；
 *   · 搜索走服务端（userList.list）；三视图仅筛选已加载账号，不改源分页或全角色范围；
 *   · 详情返回保存查询与分页位置（同查询用缓存回显 + 会话滚动位置）；
 *   · 管理工具：代理码入口 + 归属申请（接受/拒绝走 jade 域确认与提示，不用系统弹层）；
 *   · 停用/注销/结清不在本页直接执行（在 UI-25）。
 *
 * JADE-V2-A03（D2）：本页重构为 manager 客户主页——管理工具上移、员工列表下移、去外层搜索
 * （搜索/排序/筛选移入 pages/admin/customer-list）；员工列表走 employeesV2 → staff-detail。
 * manager＝owner(admin) 或 user(role=finance)；归属申请只对 admin 展示。
 */

'use strict';

const { call } = require('../../../utils/cloud');
const CONFIG = require('../../../utils/config');
const { roleOf, landingUrl } = require('../../../utils/nav');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const VIEW_ROUTE = '/pages/admin/users/users';

const ROLE_TEXT = {
  [CONFIG.ROLE.ADMIN]: '管理员',
  [CONFIG.ROLE.USER]: '客户',
  [CONFIG.ROLE.STAFF]: '技术人员',
  [CONFIG.ROLE.FINANCE]: '财务',
  sales: '业务员',
};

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


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  data: {
    navRole: 'admin',
    navActive: 'user',
    agentName: '',
    workAreaText: '老板工作区',
    identityReady: false,
    forbidden: false,

    loading: true,
    failed: false,
    errorText: '',
    isAdminRole: false,
    employees: [], hasEmployees: false, isEmpty: false, hasNext: false, showSyncWarning: false, employeesCursor: null, employeesScopeVersion: '',
    employeesTotal: '—',
    employeesLoading: false,
    employeesFailed: false,
    icons: CONFIG.ICON,
    pendingChanges: [],
    pendingCount: 0,
    pendingLoading: false,
    pendingFailed: false,
    pendingError: '',
    pendingOpen: false,
    operatingId: '',
  },

  onLoad() {
    const saved = session.read(VIEW_ROUTE) || {};
    this.pageScrollTop = Math.max(0, Number(saved.scrollTop) || 0);
    this.setData({ identityReady: true, pendingOpen: !!saved.pendingOpen });
    this.identityTicket = session.capture();
    if (!this.guardManager()) return;
    this.loadAll();
  },

  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    this._employeeNavLock = false;
    const role = roleOf('');
    this.setData({
      navRole: role,
      navActive: 'user',
      agentName: agentNameOf(),
      workAreaText: role === CONFIG.ROLE.FINANCE ? '财务工作区' : '老板工作区',
    });
    if (!this.data.identityReady) return;
    const identityChanged = this.identityTicket && !session.isCurrent(this.identityTicket);
    if (identityChanged) this.clearView();
    this.identityTicket = session.capture();
    if (!this.guardManager()) return;
    if (identityChanged || getApp().globalData.employeeScopeDirty) { getApp().globalData.employeeScopeDirty = false; this.loadAll(); return; }
    session.restorePageScroll(this.pageScrollTop);
  },

  onHide() { this.saveViewState(); },
  onUnload() { this.saveViewState(); this._closed = true; },

  onPageScroll(e) {
    this.pageScrollTop = Math.max(0, Number(e && e.scrollTop) || 0);
  },

  saveViewState() {
    session.write(VIEW_ROUTE, {
      scrollTop: Math.max(0, Number(this.pageScrollTop) || 0),
      pendingOpen: !!this.data.pendingOpen,
    });
  },

  /** manager＝admin 或 finance；其他身份深链直接无权限态且不发数据请求 */
  guardManager() {
    const role = roleOf('');
    const isManager = role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE;
    this.setData({ isAdminRole: role === CONFIG.ROLE.ADMIN });
    if (isManager) {
      if (this.data.forbidden) this.setData({ forbidden: false });
      return true;
    }
    this.clearView();
    this.setData({ forbidden: true, loading: false, identityReady: true });
    return false;
  },

  clearView() {
    this.setData({ employees: [], employeesTotal: '—', employeesLoading: false, employeesFailed: false,
      pendingChanges: [], pendingCount: 0, pendingLoading: false, loading: false });
  },

  acceptAccountResponse(ticket) {
    if (this._closed) return false;
    if (!session.isCurrent(ticket)) { this.clearView(); return false; }
    return true;
  },

  onStateAction() {
    const identity = session.currentIdentity();
    wx.redirectTo({ url: landingUrl(identity ? identity.role : '') });
  },

  /** A03：管理工具（客户列表/归属申请/代理码）＋员工列表（employeesV2）一次加载 */
  loadAll() {
    this.loadEmployees();
    if (this.data.isAdminRole) this.loadPendingChanges();
    else this.setData({ pendingChanges: [], pendingCount: 0, pendingLoading: false });
  },

  async loadEmployees(more) {
    if (this.data.employeesLoading) return;
    const append = more === true;
    if (append && !this.data.hasNext) return;
    const ticket = session.capture();
    this.setData({ employeesLoading: true, employeesFailed: false, errorText: '', loading: false });
    try {
      const data = await call('userList', { action: 'employeesV2', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken, limit: 20, cursor: append ? this.data.employeesCursor : null });
      if (!this.acceptAccountResponse(ticket)) return;
      if (!data || data.complete !== true || !Array.isArray(data.items) || !Number.isSafeInteger(data.total) || !data.scopeVersion) throw new Error('员工分页响应不完整');
      if (append && data.scopeVersion !== this.data.employeesScopeVersion) throw Object.assign(new Error('员工范围已变化，请刷新'), { code: 'SCOPE_CHANGED' });
      const rows = data.items.map(item => {
        if (!item.employeeRef || !['member', 'legacy'].includes(item.employeeRef.kind) || !item.employeeRef.id) throw new Error('员工引用缺失');
        return Object.assign({}, item, { rowKey: JSON.stringify(item.employeeRef), name: item.displayName || '未填名称', roleText: ROLE_TEXT[item.role] || '',
          statusText: item.syncState !== 'ready' ? '待同步' : item.isActive === false ? '已停用' : '正常',
          statusClass: item.isActive === false ? 'jade-customers-status--off' : 'jade-customers-status--normal' });
      });
      const employees = append ? this.data.employees.concat(rows) : rows;
      if (new Set(employees.map(e => e.rowKey)).size !== employees.length) throw new Error('员工分页出现重复，请刷新');
      this.setData({ employees, employeesTotal: data.total, employeesLoading: false, employeesFailed: false,
        hasEmployees: employees.length > 0, isEmpty: data.total === 0, hasNext: !!data.nextCursor,
        employeesCursor: data.nextCursor || null, employeesScopeVersion: data.scopeVersion,
        showSyncWarning: employees.some(e => e.syncState !== 'ready') });
    } catch (err) {
      if (!this.acceptAccountResponse(ticket)) return;
      if (err.code === 'SCOPE_CHANGED') this.setData({ employees: [], hasEmployees: false, isEmpty: false, hasNext: false, employeesCursor: null, employeesScopeVersion: '' });
      // X02-F2：刷新失败不显示旧数量（列表区由失败态覆盖、不渲染旧行）。
      this.setData({ employeesLoading: false, employeesFailed: true, employeesTotal: '—', errorText: err.message || '员工读取失败，请重试' });
    }
  },
  onMoreEmployees() { return this.loadEmployees(true); },

  onRetryEmployees() { this.loadEmployees(); },

  /** R4-R4 L11：归属申请摘要行展开/收起卡内现有列表（接受/拒绝与二次确认不变）。 */
  onTogglePendingChanges() {
    if (this.data.forbidden || !this.data.isAdminRole) return;
    this.setData({ pendingOpen: !this.data.pendingOpen });
  },

  async loadPendingChanges() {
    const ticket = session.capture();
    this.setData({ pendingLoading: true, pendingFailed: false, pendingError: '' });
    try {
      const data = await call('agentCode', { action: 'pendingChanges' });
      if (!this.acceptAccountResponse(ticket)) return;
      this.setData({
        pendingLoading: false,
        pendingCount: Array.isArray(data.list) ? data.list.length : 0,
        pendingChanges: (data.list || []).map(function (item) {
          return {
            id: item.id,
            nick: item.nick || '未填名称',
            from: item.from || '',
            code: item.code || '',
          };
        }),
      });
    } catch (err) {
      // 无权限就空着（本页核心是客户列表，不被工具区失败拖垮）
      if (!this.acceptAccountResponse(ticket)) return;
      this.setData({ pendingLoading: false, pendingFailed: true, pendingError: err.message || '归属申请读取失败，请重试' });
    }
  },

  /** 工具行：客户列表（搜索/排序/筛选/分页在子页，A03-D2 去外层搜索） */
  onOpenCustomerList() {
    wx.navigateTo({ url: '/pages/admin/customer-list/customer-list' });
  },
  onOpenCouponIssue() { wx.navigateTo({ url: '/pages/admin/coupon-issue/coupon-issue' }); },
  onOpenBooks() { wx.navigateTo({ url: '/pages/finance/books/books' }); },
  onOpenUnitSettings() { wx.navigateTo({ url: '/pages/common/unit-settings/unit-settings' }); },

  /** 页面级下拉刷新（结束恰一次 stopPullDownRefresh） */
  async onPullDownRefresh() {
    try {
      if (!this.guardManager()) return;
      this.loadAll();
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  /** 员工行点击（保留 R3 dbltap 绑名）→ 员工详情 */
  onUserDblTap(e) {
    if (this._employeeNavLock || this.data.employeesLoading || this._closed) return;
    const rowKey = String(e && e.detail && e.detail.itemId || '');
    const row = this.data.employees.find(item => item.rowKey === rowKey);
    if (!row) return;
    this._employeeNavLock = true;
    wx.navigateTo({ url: '/pages/admin/staff-detail/staff-detail?employeeRef=' + encodeURIComponent(JSON.stringify(row.employeeRef)),
      fail: () => { this._employeeNavLock = false; } });
  },

  onOpenAgentCode() {
    wx.navigateTo({ url: '/pages/admin/agent-code/agent-code' });
  },

  /** 管理工具区：我的设置（manager-mine；page-catalog :189 manager→…/manager-mine）。 */
  onOpenManagerMine() {
    wx.navigateTo({ url: '/pages/common/mine/mine' });
  },

  async onAcceptChange(e) {
    if (roleOf('') !== CONFIG.ROLE.ADMIN) return;
    const { id, nick } = e.currentTarget.dataset;
    if (!id || this.data.operatingId) return;
    const res = await this.openDialog({
      title: '接受换代理？',
      subject: nick || '该用户',
      message: '接受后对方的归属立即变更，历史单据不动。',
      confirmText: '确认接受',
      cancelText: '先不操作',
    });
    if (!res.confirm) return;
    this.setData({ operatingId: id });
    try {
      await this.withJadeLoading('处理中', function () {
        return call('agentCode', { action: 'acceptChange', userId: id });
      });
      this.jadeToast('已接受', 'success');
      this.loadEmployees();
      this.loadPendingChanges();
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ operatingId: '' });
    }
  },

  async onRejectChange(e) {
    if (roleOf('') !== CONFIG.ROLE.ADMIN) return;
    const { id, nick } = e.currentTarget.dataset;
    if (!id || this.data.operatingId) return;
    const res = await this.openDialog({
      title: '拒绝换代理？',
      subject: nick || '该用户',
      message: '拒绝后对方归属不变，申请标记为已拒绝。',
      confirmText: '确认拒绝',
      cancelText: '先不操作',
    });
    if (!res.confirm) return;
    this.setData({ operatingId: id });
    try {
      await this.withJadeLoading('处理中', function () {
        return call('agentCode', { action: 'rejectChange', userId: id });
      });
      this.jadeToast('已拒绝', 'success');
      this.loadPendingChanges();
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ operatingId: '' });
    }
  },
})));
