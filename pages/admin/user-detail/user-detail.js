/**
 * UI-23 客户详情 ＋ UI-25 客户管理（JADE-03-A05）。
 *
 * 顺序（§6-H4）：返回 → 身份 → 期间消费 → 笔数/订单量/当前欠款 → 消费折线 → 资料/近期记录 → 管理入口。
 *   · 数据：`userList.detail`（资料 + 实时欠款 + 最近记录）＋ `statistics.customerDetail`（完整期间统计）；
 *   · 期间由来源带参（统计页排行/趋势 → 同期间；客户列表进入 → 默认本月），**本页不加期间切换控件**；
 *   · `currentDebtCents` 是当前时点值（标「当前」），不属于所选期间；
 *   · UI-25 只保留现有许可五项：结清 / 临时解锁 / 角色 / 停用 / 注销；逐项 jade-dialog 二次确认；
 *     不新增权限、不物理删除、列表页不放一键误触；停用/注销用 R3 danger 预设原句；
 *   · 系统弹层一律不用；管理成功后 markDirty('users')，返回列表时刷新。
 *
 * JADE-V2-A03：主数据切到 userList.customerDetailV2（manager 或当前归属业务员；非可见对象 NOT_FOUND——
 * 转交后整页清姓名，不是只隐藏按钮）；新增“备注编号”弹层（updateCustomerV2）与“分配业务员”入口；
 * 旧 detail/统计作为附加数据源容错（finance/sales 可能无旧权限时仍可看 V2 基本盘，不假造缺失字段）。
 */

'use strict';

const { call } = require('../../../utils/cloud');
const { formatDateTime, formatNumber } = require('../../../utils/format');
const CONFIG = require('../../../utils/config');
const { roleOf, landingUrl } = require('../../../utils/nav');
const cache = require('../../../utils/cache');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const ROLE_OPTIONS = [
  { value: CONFIG.ROLE.USER, label: '客户' },
  { value: CONFIG.ROLE.STAFF, label: '员工' },
  { value: CONFIG.ROLE.FINANCE, label: '财务' },
  { value: CONFIG.ROLE.ADMIN, label: '管理员' },
];

const ROLE_TEXT = {
  [CONFIG.ROLE.USER]: '客户',
  [CONFIG.ROLE.ADMIN]: '管理员',
  [CONFIG.ROLE.STAFF]: '员工',
  [CONFIG.ROLE.FINANCE]: '财务',
  sales: '业务员',
};

const WORKSPACE_TEXT = {
  [CONFIG.ROLE.ADMIN]: '老板工作区',
  [CONFIG.ROLE.FINANCE]: '财务工作区',
  sales: '业务员工作区',
};

function currentRole() {
  const identity = session.currentIdentity();
  return identity ? identity.role : '';
}

function isAdminOperator(page) {
  const role = currentRole();
  if (role) return role === CONFIG.ROLE.ADMIN;
  // 旧页面单测/兼容入口直接实例化处理器时没有完整会话；正式 onLoad 后 identityReady=true
  // 会关闭此兜底。云函数仍是最终权限边界。
  return !!page && page.data.identityReady !== true;
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    identityReady: false,
    forbidden: false,
    notFound: false,

    loading: true,
    failed: false,
    errorText: '',
    workspaceLabel: '客户工作区',
    canManageAccess: false,
    id: '',
    user: null,
    recent: [],
    recentState: 'idle',
    recentError: '',

    periodType: 'month',
    period: '',
    periodText: '',
    // R4-R4 D01：期间两项（44/15/圆角10/gap7）——文案写真实所选期间，不能历史期写「本月」。
    monthChipText: '',
    yearChipText: '',
    monthChoiceClass: '',
    yearChoiceClass: '',
    // R4-R4 D01：趋势选中桶由页面持有并回传组件（点上图/选择器都走 pointselect）。
    selectedBucket: '',
    stats: { loading: false, failed: false, unready: false, errorText: '', data: null },

    // R4-R4 D01：客户资料/客户管理折叠，默认收起（52 高折叠行）。
    profileOpen: false,
    manageOpen: false,

    // A03：customerDetailV2 主数据与“备注编号”弹层
    v2: null,
    codeSheetShow: false,
    codeSaving: false,
    codeError: '',
    codeInput: '',
    contactNick: '',
    contactPhone: '',
    phoneMasked: '',
    contactAddress: '',

    roleOptions: ROLE_OPTIONS,
    roleSheetShow: false,
    roleSheetPick: '',
    roleSaving: false,
    operating: false,
    unlockDays: CONFIG.debt.unlockDays,
  },

  onLoad(options) {
    const query = options || {};
    const id = String(query.id || '');
    const periodType = query.periodType === 'year' ? 'year' : 'month';
    const period = statistics.normalizePeriod(periodType, query.period)
      || statistics.currentPeriod(periodType);
    // 期间两项：月档保留最近一次月期间（来源带 month 用它；带 year 则回当前月）。
    this.lastMonthPeriod = periodType === 'month' ? period : statistics.currentPeriod('month');
    this._detailGeneration = 0;
    this._unwatch = session.watchPage(this, () => this.clearIdentity());
    this.setData({
      id: id,
      periodType: periodType,
      period: period,
      periodText: statistics.periodText(periodType, period),
      identityReady: true,
    });
    this.refreshPeriodChips();
    if (!id) {
      this.setData({ loading: false, notFound: true });
      return;
    }
    if (!this.guardVisible()) return;
    this.loadAll();
  },

  onUnload() {
    this._unloaded = true;
    this._detailGeneration = (Number(this._detailGeneration) || 0) + 1;
    if (this._unwatch) {
      this._unwatch();
      this._unwatch = null;
    }
  },

  clearIdentity() {
    this._detailGeneration = (Number(this._detailGeneration) || 0) + 1;
    this._editableAddressOriginal = '';
    this.setData({
      forbidden: true,
      loading: false,
      failed: false,
      notFound: false,
      user: null,
      v2: null,
      recent: [],
      recentState: 'idle',
      recentError: '',
      contactNick: '',
      contactPhone: '',
      phoneMasked: '',
      contactAddress: '',
      canManageAccess: false,
      hasManageActions: false,
      codeSheetShow: false,
      roleSheetShow: false,
    });
  },

  /** 页面级下拉刷新（结束恰一次 stopPullDownRefresh） */
  async onPullDownRefresh() {
    try {
      if (!this.data.id) return;
      if (!this.guardVisible()) return;
      await this.loadAll();
    } finally {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    }
  },

  /** A03：manager（admin/finance）与 sales 可进；能否写由服务端 capabilities 决定 */
  guardVisible() {
    const role = roleOf('');
    const canManageAccess = role === CONFIG.ROLE.ADMIN;
    this.setData({
      workspaceLabel: WORKSPACE_TEXT[role] || '客户工作区',
      canManageAccess: canManageAccess,
    });
    if (role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE || role === 'sales') return true;
    this.setData({ forbidden: true, loading: false, identityReady: true });
    return false;
  },

  onStateAction() {
    const identity = session.currentIdentity();
    wx.redirectTo({ url: landingUrl(identity ? identity.role : '') });
  },

  onBackToCustomers() {
    wx.navigateBack({ delta: 1 });
  },

  loadAll() {
    return this.loadV2().then((ok) => {
      if (!ok) return null;
      return Promise.all([this.loadDetail(), this.loadStats()]);
    });
  },

  /** A03 主数据：customerDetailV2（NOT_FOUND＝清姓名整页拒绝；转交后旧缓存姓名不得保留） */
  async loadV2() {
    if (!this.data.id) return false;
    this.setData({ loading: true, failed: false, errorText: '', recentError: '' });
    const ticket = session.capture();
    try {
      const v = await call('userList', {
        action: 'customerDetailV2', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken, customerId: this.data.id,
      });
      if (!session.alive(this, ticket)) return false;
      const profile = (v && v.profile) || {};
      const editable = v && v.editableContact;
      const shopAddress = editable && typeof editable.shopAddress === 'string'
        ? editable.shopAddress
        : '';
      const canUpdate = !!(v && v.capabilities && v.capabilities.canUpdate);
      const canAssign = !!(v && v.capabilities && v.capabilities.canAssign);
      const isAdmin = isAdminOperator(this);
      this._editableAddressOriginal = shopAddress;
      this.setData({
        loading: false, failed: false, notFound: false, forbidden: false, v2: v,
        phoneMasked: profile.phoneMasked || '',
        recentState: this.data.recent.length ? 'ready' : 'loading',
        user: Object.assign({}, this.data.user || {}, {
          nick_name: profile.displayName || ((this.data.user && this.data.user.nick_name) || ''),
          phoneText: profile.phoneMasked || '未填手机号',
          createdText: profile.registeredAt ? formatDateTime(profile.registeredAt)
            : ((this.data.user && this.data.user.createdText) || ''),
          storeText: (this.data.user && this.data.user.storeText) || '未落店',
          internalCode: v && v.internalCode ? String(v.internalCode) : '',
          customerVersion: Number(v && v.version) || 1,
          canUpdate: canUpdate,
          canAssign: canAssign,
          canSettle: false,
          canUnlock: false,
          assignedSalesId: (v && v.assignedSalesId) || '',
        }),
        hasManageActions: isAdmin || canUpdate || canAssign,
      });
      return true;
    } catch (err) {
      if (!session.alive(this, ticket)) return false;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED' || code === 'UNAUTHORIZED') {
        wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
        return false;
      }
      if (code === 'FORBIDDEN' || code === 'UNAUTHENTICATED') {
        this.setData({ forbidden: true, loading: false, user: null, recent: [] });
        return false;
      }
      if (code === 'NOT_FOUND') {
        this.setData({ loading: false, notFound: true, user: null, recent: [] });
        return false;
      }
      this.setData({ loading: false, failed: true, errorText: statistics.messageOf(err) });
      return false;
    }
  },

  async loadDetail() {
    if (!this.data.id) return;
    const generation = (Number(this._detailGeneration) || 0) + 1;
    this._detailGeneration = generation;
    const ticket = session.capture();
    this.setData({ loading: true, failed: false, errorText: '', recentState: 'loading', recentError: '' });
    try {
      const data = await call('userList', { action: 'detail', userId: this.data.id });
      if (!session.alive(this, ticket) || generation !== this._detailGeneration) return;
      const raw = data.user || {};
      const debt = Number(raw.total_debt) || 0;
      const settled = Number(raw.debt_settled_total) || 0;
      const unlockUntil = Number(raw.debt_unlock_until) || 0;
      const unlocked = unlockUntil > Date.now();
      const isAdmin = isAdminOperator(this);
      // A03：旧明细重建 user 时必须保留 customerDetailV2 的权威字段（编号/版本/能力/展示名）。
      const v2 = this.data.v2;
      const v2Fields = v2 ? {
        nick_name: (v2.profile && v2.profile.displayName) || raw.nick_name,
        phoneText: (v2.profile && v2.profile.phoneMasked) || raw.phone_masked || '未填手机号',
        internalCode: v2.internalCode ? String(v2.internalCode) : '',
        customerVersion: Number(v2.version) || 1,
        canUpdate: !!(v2.capabilities && v2.capabilities.canUpdate),
        canAssign: !!(v2.capabilities && v2.capabilities.canAssign),
        assignedSalesId: (v2 && v2.assignedSalesId) || '',
      } : {};
      const recent = (data.recent || []).map(function (item) {
        // R4-R4 D01：右端金额只在真实字段可用时显示（不把升当元、不仿填样例）；
        // 欠款为原始值 >0 才提示，不把 0 硬塞成一行。
        const paidRaw = item.paid_amount;
        const hasPaid = paidRaw !== null && paidRaw !== undefined && paidRaw !== ''
          && Number.isFinite(Number(paidRaw));
        const debtValue = Number(item.debt_amount);
        return {
          id: item.id,
          categoryText: item.category_text || '加油',
          timeText: formatDateTime(item.recorded_at),
          amountText: formatNumber(item.amount),
          paidText: formatNumber(item.paid_amount),
          debtText: formatNumber(item.debt_amount),
          hasPaid: hasPaid,
          paidYuanText: hasPaid ? '¥' + formatNumber(Number(paidRaw)) : '',
          hasDebt: Number.isFinite(debtValue) && debtValue > 0,
          confirmedText: item.confirmed === false ? '待确认' : '已确认',
        };
      });
      const canUpdate = !!(v2 && v2.capabilities && v2.capabilities.canUpdate);
      const canAssign = !!(v2 && v2.capabilities && v2.capabilities.canAssign);
      this.setData({
        loading: false,
        failed: false,
        notFound: false,
        forbidden: false,
        user: Object.assign({}, raw, {
          roleText: ROLE_TEXT[raw.role] || '',
          phoneText: raw.phone_masked || '未填手机号',
          storeText: raw.store_name || '未落店',
          createdText: formatDateTime(raw.created_at),
          activeText: raw.is_active === false ? '已停用' : '已启用',
          debtText: formatNumber(debt),
          settledText: formatNumber(settled),
          canSettle: isAdmin && debt > 0,
          canUnlock: isAdmin && debt >= CONFIG.debt.limit && !unlocked,
          unlockText: unlocked ? '已临时解锁至 ' + formatDateTime(unlockUntil) : '',
        }, v2Fields),
        recent: recent,
        recentState: recent.length ? 'ready' : 'empty',
        recentError: '',
        hasManageActions: isAdmin || canUpdate || canAssign,
      });
    } catch (err) {
      if (!session.alive(this, ticket) || generation !== this._detailGeneration) return;
      const code = statistics.codeOf(err);
      if (code === 'FORBIDDEN' || code === 'UNAUTHENTICATED') {
        // A03：finance/sales 可能无旧 detail 权限——V2 主数据已在则不整页拒绝，仅缺最近记录。
        if (!this.data.v2) this.setData({ forbidden: true, loading: false });
        else this.setData({ loading: false, recent: [], recentState: 'forbidden', recentError: '' });
        return;
      }
      if (code === 'NOT_FOUND') {
        this.setData({ loading: false, notFound: true, user: null, recent: [] });
        return;
      }
      this.setData({
        loading: false,
        failed: !this.data.v2,
        errorText: this.data.v2 ? '' : statistics.messageOf(err),
        recent: [],
        recentState: this.data.v2 ? 'error' : 'idle',
        recentError: this.data.v2 ? statistics.messageOf(err) : '',
      });
    }
  },

  async loadStats() {
    if (!this.data.id) return;
    this.setData({ stats: { loading: true, failed: false, unready: false, errorText: '', data: null } });
    try {
      // A06：V2 customerDetail（参数名 customerId；sales 仅本人归属由服务端判定）。
      const raw = await call('statistics', {
        action: 'customerDetail', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        periodType: this.data.periodType,
        period: this.data.period,
        customerId: this.data.id,
      });
      const view = statistics.adaptDetail(raw);
      this.setData({ stats: { loading: false, failed: false, unready: false, errorText: '', data: view } });
    } catch (err) {
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED') {
        wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
        return;
      }
      if (code === 'FORBIDDEN' || code === 'UNAUTHENTICATED') {
        if (!this.data.v2) this.setData({ forbidden: true, 'stats.loading': false });
        else this.setData({ 'stats.loading': false, stats: { loading: false, failed: false, errorText: '', data: null } });
        return;
      }
      if (code === 'NOT_FOUND') {
        this.setData({ notFound: true, stats: { loading: false, failed: false, errorText: '', data: null } });
        return;
      }
      const unready = code === 'AGGREGATION_INCOMPLETE';
      this.setData({
        stats: { loading: false, failed: !unready, unready: unready,
          errorText: statistics.messageOf(err), data: null },
      });
    }
  },

  onRetryDetail() {
    if (this.data.v2) this.loadDetail();
    else this.loadAll();
  },
  onRetryStats() { this.loadStats(); },

  /** R4-R4 D01：期间两项文案 —— 月档「YYYY年M月 · 按日」、年档「YYYY年 · 按月」，不写「本月」。 */
  refreshPeriodChips() {
    const monthPeriod = this.data.periodType === 'month'
      ? this.data.period
      : (this.lastMonthPeriod || statistics.currentPeriod('month'));
    const yearPeriod = this.data.periodType === 'year'
      ? this.data.period
      : (String(this.data.period || '').slice(0, 4) || statistics.currentPeriod('year'));
    this.setData({
      monthChipText: statistics.periodText('month', monthPeriod) + ' · 按日',
      yearChipText: statistics.periodText('year', yearPeriod) + ' · 按月',
      // class 绑定走预计算字段（不在 class 属性里写 'month'/'year' 字面量，避免类名误扫）。
      monthChoiceClass: this.data.periodType === 'month' ? 'jade-cd-choice--on' : '',
      yearChoiceClass: this.data.periodType === 'year' ? 'jade-cd-choice--on' : '',
    });
  },

  /**
   * R4-R4 D01：月/年两项切换 —— 复用 customerDetail、同一 userId；资料卡与返回来源不动。
   * 从排行带参进入时以来源期间优先（onLoad 已落），本方法只在用户主动点击时改口径。
   */
  onPickPeriodType(e) {
    const nextType = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.type) === 'year'
      ? 'year' : 'month';
    if (nextType === this.data.periodType) return;
    const fallback = nextType === 'year'
      ? (String(this.data.period || '').slice(0, 4) || statistics.currentPeriod('year'))
      : (this.lastMonthPeriod || statistics.currentPeriod('month'));
    const period = statistics.normalizePeriod(nextType, fallback) || statistics.currentPeriod(nextType);
    if (nextType === 'month') this.lastMonthPeriod = period;
    this.setData({
      periodType: nextType,
      period: period,
      periodText: statistics.periodText(nextType, period),
      selectedBucket: '', // 切期间清无效桶（R4-R4 C01）
    });
    this.refreshPeriodChips();
    this.loadStats();
  },

  onToggleProfile() { this.setData({ profileOpen: !this.data.profileOpen }); },
  onToggleManage() { this.setData({ manageOpen: !this.data.manageOpen }); },

  // ---------- A03：备注编号弹层（updateCustomerV2）与分配入口 ----------

  onOpenCodeSheet() {
    if (this.data.operating || !this.data.user || !this.data.user.canUpdate) return;
    const u = this.data.user || {};
    const address = typeof this._editableAddressOriginal === 'string' ? this._editableAddressOriginal : '';
    this.setData({
      codeSheetShow: true,
      codeInput: u.internalCode || '',
      contactNick: u.nick_name || '',
      contactPhone: '',
      phoneMasked: u.phoneText || this.data.phoneMasked || '',
      contactAddress: address,
      codeError: '',
    });
  },

  onCodeInput(e) {
    if (this.data.codeSaving) return;
    const field = e.currentTarget.dataset.field;
    if (['codeInput', 'contactNick', 'contactPhone', 'contactAddress'].indexOf(field) === -1) return;
    this.setData({ [field]: e.detail.value });
  },

  onCodeSheetClose() {
    if (this.data.codeSaving) return;
    this.setData({ codeSheetShow: false, codeError: '' });
  },

  async onCodeSave() {
    if (this.data.codeSaving || !this.data.v2 || !this.data.user || !this.data.user.canUpdate) return;
    const user = this.data.user || {};
    const codeText = String(this.data.codeInput || '');
    if (Array.from(codeText).length > 32) { this.setData({ codeError: '内部编号最多 32 字' }); return; }
    const nickInput = String(this.data.contactNick || '');
    const nick = nickInput.trim();
    if (nick && Array.from(nick).length > 50) { this.setData({ codeError: '名称最多 50 字' }); return; }
    const phone = String(this.data.contactPhone || '').trim();
    if (phone && phone.length > 20) { this.setData({ codeError: '联系手机最多 20 位' }); return; }
    const addressInput = String(this.data.contactAddress || '');
    const address = addressInput.trim();
    if (Array.from(address).length > 100) { this.setData({ codeError: '地址最多 100 字' }); return; }
    const contact = {};
    if (nick && nickInput !== String(user.nick_name || '')) contact.nick_name = nick;
    if (phone) contact.phone = phone;
    const originalAddress = typeof this._editableAddressOriginal === 'string' ? this._editableAddressOriginal : '';
    if (addressInput !== originalAddress) contact.shop_address = address;
    const originalCode = String(user.internalCode || '');
    if (codeText === originalCode && !Object.keys(contact).length) {
      this.setData({ codeSheetShow: false, codeError: '' });
      return;
    }
    this.setData({ codeSaving: true, codeError: '' });
    const ticket = session.capture();
    try {
      let rand = '';
      for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
      const reqId = ('req' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
      const payload = {
        action: 'updateCustomerV2', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        customerId: this.data.id,
        internalCode: codeText === '' ? null : codeText,
        version: Number(user.customerVersion) || 1, clientRequestId: reqId,
      };
      if (Object.keys(contact).length) payload.contactFields = contact;
      await call('userList', payload);
      if (!session.alive(this, ticket)) return;
      this._editableAddressOriginal = address;
      this.jadeToast('已保存', 'success');
      this.setData({ codeSheetShow: false });
      await this.loadAll();
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'VERSION_CONFLICT') {
        this.setData({ codeError: statistics.messageOf(err) || '数据已在其他设备修改，请刷新后重试' });
        return;
      }
      if (code === 'CONTEXT_EXPIRED') { wx.redirectTo({ url: '/pages/account/login/login?reason=expired' }); return; }
      this.setData({ codeError: statistics.messageOf(err) });
    } finally {
      if (session.alive(this, ticket)) this.setData({ codeSaving: false });
    }
  },

  onOpenAssign() {
    if (!this.data.user || !this.data.user.canAssign || !this.data.id) return;
    wx.navigateTo({ url: '/pages/admin/customer-assign/customer-assign?customerId=' + encodeURIComponent(this.data.id) });
  },

  /** R4-R4 D01：趋势点选桶回写（只在桶仍在本期 trend 里时收）。 */
  onTrendPointSelect(e) {
    const bucket = String((e && e.detail && e.detail.bucket) || '');
    const trend = (this.data.stats.data && this.data.stats.data.trend) || [];
    if (trend.some(function (row) { return row.bucket === bucket; })) this.setData({ selectedBucket: bucket });
  },

  // ---------- UI-25：管理项（全部走 jade 域二次确认） ----------

  guardSelf() {
    if (this.data.user && this.data.user.isSelf) {
      this.jadeToast('不能对自己操作', 'error');
      return true;
    }
    return false;
  },

  guardManageAccess() {
    if (!isAdminOperator(this) || (currentRole() && !this.data.canManageAccess)) {
      this.jadeToast('当前身份无权执行该操作', 'error');
      return true;
    }
    return false;
  },

  markUsersDirty() { cache.markDirty('users'); },

  onOpenRoleSheet() {
    if (this.data.operating || this.guardManageAccess() || this.guardSelf()) return;
    this.setData({
      roleSheetShow: true,
      roleSheetPick: (this.data.user && this.data.user.role) || '',
    });
  },

  onRolePick(e) {
    this.setData({ roleSheetPick: e.currentTarget.dataset.value || '' });
  },

  onRoleSheetClose() {
    if (this.data.roleSaving) return;
    this.setData({ roleSheetShow: false });
  },

  noop() {},

  async onRoleSave() {
    const role = this.data.roleSheetPick;
    if (!role || this.data.roleSaving || this.guardManageAccess() || this.guardSelf()) return;
    if (!ROLE_OPTIONS.some(function (item) { return item.value === role; })) return;
    this.setData({ roleSaving: true, operating: true });
    try {
      await this.withJadeLoading('保存中', () => call(
        'userList',
        { action: 'setRole', userId: this.data.id, role: role }
      ));
      this.jadeToast('已改角色', 'success');
      this.markUsersDirty();
      this.setData({ roleSheetShow: false, roleSheetPick: '' });
      await this.loadDetail();
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ roleSaving: false, operating: false });
    }
  },

  async onToggleActive() {
    const user = this.data.user || {};
    if (this.data.operating || this.guardManageAccess() || this.guardSelf()) return;
    const nextActive = user.is_active === false;
    const res = await this.openDialog(nextActive
      ? {
        title: '确认启用账号？',
        subject: user.nick_name || '该用户',
        message: '启用后该账号可以继续正常使用。',
        confirmText: '确认启用',
        cancelText: '先不操作',
      }
      : this.dangerPreset('disable', { subject: user.nick_name || '该用户' }));
    if (!res.confirm) return;
    this.setData({ operating: true });
    try {
      await this.withJadeLoading(nextActive ? '启用中' : '停用中', () => call(
        'userList',
        { action: 'setActive', userId: this.data.id, isActive: nextActive }
      ));
      this.jadeToast(nextActive ? '已启用' : '已停用', 'success');
      this.markUsersDirty();
      await this.loadDetail();
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ operating: false });
    }
  },

  async onDelete() {
    const user = this.data.user || {};
    if (this.data.operating || this.guardManageAccess() || this.guardSelf()) return;
    const res = await this.openDialog(this.dangerPreset('delete', { subject: user.nick_name || '该用户' }));
    if (!res.confirm) return;
    this.setData({ operating: true });
    try {
      await this.withJadeLoading('注销中', () => call(
        'userList',
        { action: 'deleteUser', userId: this.data.id }
      ));
      this.markUsersDirty();
      this.jadeToast('已注销', 'success');
      wx.navigateBack({ delta: 1 });
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ operating: false });
    }
  },

  async onSettle() {
    const user = this.data.user || {};
    if (this.data.operating || this.guardManageAccess() || this.guardSelf()) return;
    const res = await this.openDialog({
      title: '确认标记结清？',
      subject: user.nick_name || '该用户',
      message: '确认「' + (user.nick_name || '该用户') + '」的欠款 ¥' + (user.debtText || '0') + ' 已经结清吗？结清不回写历史消费。',
      confirmText: '确认结清',
      cancelText: '先不操作',
      danger: true,
    });
    if (!res.confirm) return;
    this.setData({ operating: true });
    try {
      await this.withJadeLoading('结清中', () => call(
        'userList',
        { action: 'settleDebt', userId: this.data.id }
      ));
      this.jadeToast('已标记结清', 'success');
      this.markUsersDirty();
      await this.loadAll();
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ operating: false });
    }
  },

  async onUnlock() {
    const user = this.data.user || {};
    if (this.data.operating || this.guardManageAccess() || this.guardSelf()) return;
    const res = await this.openDialog({
      title: '临时解开 ' + this.data.unlockDays + ' 天？',
      subject: user.nick_name || '该用户',
      message: '确认给「' + (user.nick_name || '该用户') + '」临时解开 ' + this.data.unlockDays + ' 天吗？欠款仍在账上。',
      confirmText: '确认解开',
      cancelText: '先不操作',
    });
    if (!res.confirm) return;
    this.setData({ operating: true });
    try {
      await this.withJadeLoading('处理中', () => call(
        'userList',
        { action: 'unlockDebt', userId: this.data.id }
      ));
      this.jadeToast('已临时解开', 'success');
      this.markUsersDirty();
      await this.loadAll();
    } catch (err) {
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      this.setData({ operating: false });
    }
  },
})));
