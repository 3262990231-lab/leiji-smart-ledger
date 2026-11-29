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

const DETAIL_ROUTE = '/pages/admin/user-detail/user-detail';

const ROLE_OPTIONS = [
  { value: CONFIG.ROLE.STAFF, label: '技术人员' },
  { value: 'sales', label: '业务员' },
  { value: CONFIG.ROLE.FINANCE, label: '财务' },
];

const ROLE_TEXT = {
  [CONFIG.ROLE.USER]: '客户',
  [CONFIG.ROLE.ADMIN]: '管理员',
  [CONFIG.ROLE.STAFF]: '技术人员',
  [CONFIG.ROLE.FINANCE]: '财务',
  sales: '业务员',
};

const WORKSPACE_TEXT = {
  [CONFIG.ROLE.ADMIN]: '老板工作区',
  [CONFIG.ROLE.FINANCE]: '财务工作区',
  sales: '业务员工作区',
};

function referenceOilPriceText(fenPerLitre) {
  const fen = Number(fenPerLitre);
  if (!Number.isInteger(fen) || fen <= 0) return '未设置';
  return '¥' + (fen / 100).toFixed(2) + '/升';
}

function parseReferenceOilPrice(text) {
  const value = String(text == null ? '' : text).trim();
  if (value === '') return 0;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(value)) return null;
  const parts = value.split('.');
  const fen = Number(parts[0]) * 100 + Number(((parts[1] || '') + '00').slice(0, 2));
  return Number.isInteger(fen) && fen >= 0 && fen <= 1000000 ? fen : null;
}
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

function phoneSourceTextOf(source) {
  if (source === 'contact') return '客户联系手机';
  if (source === 'personal') return '账号个人联系手机';
  if (source === 'credential') return '已验证登录手机';
  return '';
}

function recentActivityOf(items) {
  return (Array.isArray(items) ? items : []).map(function (item) {
    const settlement = item.kind === 'debt_settlement';
    const paidCents = Number(item.paidCents) || 0;
    const debtCents = Number(item.debtCents) || 0;
    const amountCents = Number(item.amountCents) || 0;
    const actualLitres = Number(item.actualLitres);
    return {
      id: String(item.id || ''),
      kind: settlement ? 'debt_settlement' : 'oil_record',
      isSettlement: settlement,
      categoryText: item.categoryText || (settlement ? '欠款结清' : '加油'),
      timeText: item.occurredAt ? formatDateTime(item.occurredAt) : '',
      amountText: settlement ? '¥' + formatNumber(amountCents / 100) : formatNumber(Number.isFinite(actualLitres) ? actualLitres : 0),
      unitText: settlement ? '' : '升',
      paidText: paidCents > 0 ? formatNumber(paidCents / 100) : '',
      debtText: debtCents > 0 ? formatNumber(debtCents / 100) : '',
      hasPaid: paidCents > 0,
      paidYuanText: paidCents > 0 ? '¥' + formatNumber(paidCents / 100) : '',
      hasDebt: debtCents > 0,
      confirmedText: settlement ? '已结清' : (item.confirmed === false ? '待确认' : '已确认'),
      actorText: item.actorName ? '经办：' + String(item.actorName) : '',
    };
  });
}

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  onShow() {
    this.setData({
      nightClass: a04Theme.pageClass(a04Session.themeOf()),
      keyboardHeight: 0,
      sheetMaskStyle: '',
    });
  },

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
    referenceSheetShow: false,
    referenceSaving: false,
    referenceError: '',
    referenceInput: '',
    phoneSourceText: '',
    keyboardHeight: 0,
    sheetMaskStyle: '',
    noteSheetShow: false,
    noteInput: '',
    noteSaving: false,
    noteError: '',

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
    const saved = session.read(DETAIL_ROUTE) || {};
    this._drafts = saved.drafts && saved.drafts[id] && typeof saved.drafts[id] === 'object'
      ? saved.drafts[id] : {};
    this._keyboardHandler = (res) => {
      const height = Math.max(0, Number(res && res.height) || 0);
      this.setData({ keyboardHeight: height, sheetMaskStyle: height ? 'padding-bottom:' + height + 'px;' : '' });
    };
    if (typeof wx.onKeyboardHeightChange === 'function') wx.onKeyboardHeightChange(this._keyboardHandler);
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

  onSessionReady() {
    this.setData({ identityReady: true, forbidden: false, failed: false, errorText: '' });
    if (!this.data.id || !this.guardVisible()) return Promise.resolve(false);
    return this.loadAll();
  },

  onUnload() {
    this._unloaded = true;
    if (this._nameTapTimer) clearTimeout(this._nameTapTimer);
    this._nameTapTimer = null;
    this._detailGeneration = (Number(this._detailGeneration) || 0) + 1;
    if (this._unwatch) {
      this._unwatch();
      this._unwatch = null;
    }
    this.persistDrafts();
    if (this._keyboardHandler && typeof wx.offKeyboardHeightChange === 'function') {
      wx.offKeyboardHeightChange(this._keyboardHandler);
    }
  },

  onHide() {
    if ((this.data.codeSheetShow || this.data.noteSheetShow) && typeof wx.hideKeyboard === 'function') wx.hideKeyboard();
    this.persistDrafts();
  },

  persistDrafts() {
    if (!this.data.id || !this._drafts) return;
    const current = session.read(DETAIL_ROUTE) || {};
    const drafts = Object.assign({}, current.drafts || {});
    drafts[this.data.id] = this._drafts;
    session.write(DETAIL_ROUTE, Object.assign({}, current, { drafts: drafts }));
  },

  clearIdentity() {
    this._detailGeneration = (Number(this._detailGeneration) || 0) + 1;
    this._editableAddressOriginal = '';
    this._drafts = {};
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
      referenceSheetShow: false,
      referenceSaving: false,
      referenceError: '',
      referenceInput: '',
      phoneSourceText: '',
      keyboardHeight: 0,
      sheetMaskStyle: '',
      noteSheetShow: false,
      noteInput: '',
      noteError: '',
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
      const canUpdateReferenceOilPrice = !!(v && v.capabilities && v.capabilities.canUpdateReferenceOilPrice);
      const referenceOilPriceFenPerLitre = v && Number.isInteger(Number(v.referenceOilPriceFenPerLitre))
        ? Number(v.referenceOilPriceFenPerLitre) : 0;
      const isAdmin = isAdminOperator(this);
      const recent = recentActivityOf(v && v.recentActivity);
      this._editableAddressOriginal = shopAddress;
      this.setData({
        loading: false, failed: false, notFound: false, forbidden: false, v2: v,
        phoneMasked: profile.phoneMasked || '',
        recent: recent,
        recentState: recent.length ? 'ready' : 'loading',
        user: Object.assign({}, this.data.user || {}, {
          nick_name: profile.displayName || ((this.data.user && this.data.user.nick_name) || ''),
          phoneText: profile.phoneMasked || '未填手机号',
          phoneSourceText: phoneSourceTextOf(profile.phoneSource),
          createdText: profile.registeredAt ? formatDateTime(profile.registeredAt)
            : ((this.data.user && this.data.user.createdText) || ''),
          ownerName: profile.ownerName || '资料未同步',
          shopName: profile.shopName || profile.displayName || '',
          shopAddress: profile.shopAddress || '',
          internalCode: v && v.internalCode ? String(v.internalCode) : '',
          customerVersion: Number(v && v.version) || 1,
          canUpdate: canUpdate,
          canAssign: canAssign,
          canUpdateReferenceOilPrice: canUpdateReferenceOilPrice,
          referenceOilPriceFenPerLitre: referenceOilPriceFenPerLitre,
          referenceOilPriceText: referenceOilPriceText(referenceOilPriceFenPerLitre),
          canSettle: false,
          canUnlock: false,
          assignedSalesId: (v && v.assignedSalesId) || '',
        }),
        hasManageActions: isAdmin || canUpdate || canAssign || canUpdateReferenceOilPrice,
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
        phoneSourceText: phoneSourceTextOf(v2.profile && v2.profile.phoneSource),
        ownerName: (v2.profile && v2.profile.ownerName) || '资料未同步',
        shopName: (v2.profile && v2.profile.shopName) || (v2.profile && v2.profile.displayName) || '',
        shopAddress: (v2.profile && v2.profile.shopAddress) || '',
        internalCode: v2.internalCode ? String(v2.internalCode) : '',
        customerVersion: Number(v2.version) || 1,
        canUpdate: !!(v2.capabilities && v2.capabilities.canUpdate),
        canAssign: !!(v2.capabilities && v2.capabilities.canAssign),
        canUpdateReferenceOilPrice: !!(v2.capabilities && v2.capabilities.canUpdateReferenceOilPrice),
        referenceOilPriceFenPerLitre: Number.isInteger(Number(v2.referenceOilPriceFenPerLitre))
          ? Number(v2.referenceOilPriceFenPerLitre) : 0,
        referenceOilPriceText: referenceOilPriceText(v2.referenceOilPriceFenPerLitre),
        assignedSalesId: (v2 && v2.assignedSalesId) || '',
      } : {};
      const recent = v2 && Array.isArray(v2.recentActivity) ? recentActivityOf(v2.recentActivity) : (data.recent || []).map(function (item) {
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
        else {
          const activity = recentActivityOf(this.data.v2.recentActivity);
          this.setData({
            loading: false,
            recent: activity,
            recentState: activity.length ? 'ready' : 'empty',
            recentError: '',
          });
        }
        return;
      }
      if (code === 'NOT_FOUND') {
        this.setData({ loading: false, notFound: true, user: null, recent: [] });
        return;
      }
      const fallbackActivity = this.data.v2 ? recentActivityOf(this.data.v2.recentActivity) : [];
      this.setData({
        loading: false,
        failed: !this.data.v2,
        errorText: this.data.v2 ? '' : statistics.messageOf(err),
        recent: fallbackActivity,
        recentState: this.data.v2 ? (fallbackActivity.length ? 'ready' : 'error') : 'idle',
        recentError: this.data.v2 && !fallbackActivity.length ? statistics.messageOf(err) : '',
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
    const draft = this._drafts && this._drafts.code && typeof this._drafts.code === 'object'
      ? this._drafts.code : null;
    this.setData({
      codeSheetShow: true,
      codeInput: draft && typeof draft.codeInput === 'string' ? draft.codeInput : (u.internalCode || ''),
      contactNick: draft && typeof draft.contactNick === 'string' ? draft.contactNick : (u.nick_name || ''),
      contactPhone: draft && typeof draft.contactPhone === 'string' ? draft.contactPhone : '',
      phoneMasked: u.phoneText || this.data.phoneMasked || '',
      contactAddress: draft && typeof draft.contactAddress === 'string' ? draft.contactAddress : address,
      codeError: '',
    });
  },

  onCodeInput(e) {
    if (this.data.codeSaving) return;
    const field = e.currentTarget.dataset.field;
    if (['codeInput', 'contactNick', 'contactPhone', 'contactAddress'].indexOf(field) === -1) return;
    this.setData({ [field]: e.detail.value });
    this._drafts = this._drafts || {};
    this._drafts.code = Object.assign({}, this._drafts.code || {}, { [field]: e.detail.value });
    this.persistDrafts();
  },

  onCustomerNameTap() {
    if (!this.data.user || !this.data.user.canUpdate) return;
    const now = Date.now();
    const threshold = Number(CONFIG.ledger && CONFIG.ledger.doubleTapMs) || 350;
    if (this._nameTapAt && now - this._nameTapAt <= threshold) {
      this._nameTapAt = 0;
      if (this._nameTapTimer) clearTimeout(this._nameTapTimer);
      this._nameTapTimer = null;
      this.onOpenQuickNote();
      return;
    }
    this._nameTapAt = now;
    if (this._nameTapTimer) clearTimeout(this._nameTapTimer);
    this._nameTapTimer = setTimeout(() => { this._nameTapAt = 0; this._nameTapTimer = null; }, threshold);
  },

  onOpenQuickNote() {
    if (this.data.operating || !this.data.user || !this.data.user.canUpdate) return;
    const draft = this._drafts && this._drafts.note && typeof this._drafts.note === 'object'
      ? this._drafts.note : null;
    this.setData({
      noteSheetShow: true,
      noteInput: draft && typeof draft.noteInput === 'string' ? draft.noteInput : (this.data.user.internalCode || ''),
      noteError: '',
    });
  },

  onQuickNoteInput(e) {
    const value = String((e && e.detail && e.detail.value) || '');
    this.setData({ noteInput: value });
    this._drafts = this._drafts || {};
    this._drafts.note = { noteInput: value };
    this.persistDrafts();
  },

  onQuickNoteClose() {
    if (this.data.noteSaving) return;
    if (typeof wx.hideKeyboard === 'function') wx.hideKeyboard();
    this.setData({ noteSheetShow: false, noteError: '', keyboardHeight: 0, sheetMaskStyle: '' });
  },

  async onQuickNoteSave() {
    if (this.data.noteSaving || !this.data.user || !this.data.user.canUpdate) return;
    const text = String(this.data.noteInput || '');
    if (Array.from(text).length > 32) { this.setData({ noteError: '备注最多 32 字' }); return; }
    if (text === String(this.data.user.internalCode || '')) {
      if (this._drafts) delete this._drafts.note;
      this.persistDrafts();
      this.onQuickNoteClose();
      return;
    }
    this.setData({ noteSaving: true, noteError: '' });
    const ticket = session.capture();
    try {
      await call('userList', {
        action: 'updateCustomerV2', schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        customerId: this.data.id,
        internalCode: text === '' ? null : text,
        version: Number(this.data.user.customerVersion) || 1,
        clientRequestId: session.requestId(),
      });
      if (!session.alive(this, ticket)) return;
      if (this._drafts) delete this._drafts.note;
      this.persistDrafts();
      this.markUsersDirty();
      this.jadeToast('备注已保存', 'success');
      if (typeof wx.hideKeyboard === 'function') wx.hideKeyboard();
      this.setData({ noteSheetShow: false, keyboardHeight: 0, sheetMaskStyle: '' });
      await this.loadAll();
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED') { wx.redirectTo({ url: '/pages/account/login/login?reason=expired' }); return; }
      this.setData({ noteError: statistics.messageOf(err) });
    } finally {
      if (session.alive(this, ticket)) this.setData({ noteSaving: false });
    }
  },

  onCodeSheetClose() {
    if (this.data.codeSaving) return;
    if (typeof wx.hideKeyboard === 'function') wx.hideKeyboard();
    this.setData({ codeSheetShow: false, codeError: '', keyboardHeight: 0, sheetMaskStyle: '' });
  },

  onOpenReferenceSheet() {
    if (this.data.operating || !this.data.user || !this.data.user.canUpdateReferenceOilPrice) return;
    const fen = Number(this.data.user.referenceOilPriceFenPerLitre) || 0;
    this.setData({
      referenceSheetShow: true,
      referenceSaving: false,
      referenceError: '',
      referenceInput: fen > 0 ? (fen / 100).toFixed(2) : '',
    });
  },

  onReferenceInput(e) {
    if (this.data.referenceSaving) return;
    this.setData({ referenceInput: String((e && e.detail && e.detail.value) || '') });
  },

  onReferenceSheetClose() {
    if (this.data.referenceSaving) return;
    this.setData({ referenceSheetShow: false, referenceError: '' });
  },

  async onReferenceSave() {
    if (this.data.referenceSaving || !this.data.v2 || !this.data.user ||
        !this.data.user.canUpdateReferenceOilPrice) return;
    const fen = parseReferenceOilPrice(this.data.referenceInput);
    if (fen === null) {
      this.setData({ referenceError: '请输入每升金额，最多两位小数' });
      return;
    }
    if (fen === Number(this.data.user.referenceOilPriceFenPerLitre || 0)) {
      this.setData({ referenceSheetShow: false, referenceError: '' });
      return;
    }
    this.setData({ referenceSaving: true, referenceError: '' });
    const ticket = session.capture();
    try {
      let rand = '';
      for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
      const reqId = ('ref' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
      await call('userList', {
        action: 'updateReferenceOilPriceV2',
        schemaVersion: 2,
        contextToken: (getApp().globalData.auth || {}).contextToken,
        customerId: this.data.id,
        referenceOilPriceFenPerLitre: fen,
        version: Number(this.data.user.customerVersion) || 1,
        clientRequestId: reqId,
      });
      if (!session.alive(this, ticket)) return;
      this.jadeToast('参考油价已保存', 'success');
      this.setData({ referenceSheetShow: false });
      await this.loadAll();
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED' || code === 'UNAUTHORIZED') {
        wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
        return;
      }
      this.setData({ referenceError: statistics.messageOf(err) || '保存失败，请重试' });
    } finally {
      if (session.alive(this, ticket)) this.setData({ referenceSaving: false });
    }
  },

  async onCodeSave() {
    if (this.data.codeSaving || !this.data.v2 || !this.data.user || !this.data.user.canUpdate) return;
    const user = this.data.user || {};
    const codeText = String(this.data.codeInput || '');
    if (Array.from(codeText).length > 32) { this.setData({ codeError: '备注最多 32 字' }); return; }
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
      if (this._drafts) delete this._drafts.code;
      this.persistDrafts();
      if (typeof wx.hideKeyboard === 'function') wx.hideKeyboard();
      this.setData({ codeSheetShow: false, codeError: '', keyboardHeight: 0, sheetMaskStyle: '' });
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
      if (this._drafts) delete this._drafts.code;
      this.persistDrafts();
      this.jadeToast('已保存', 'success');
      if (typeof wx.hideKeyboard === 'function') wx.hideKeyboard();
      this.setData({ codeSheetShow: false, keyboardHeight: 0, sheetMaskStyle: '' });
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
    const currentRole = this.data.user && this.data.user.role;
    const picked = ROLE_OPTIONS.some(function (item) { return item.value === currentRole; }) ? currentRole : '';
    this.setData({
      roleSheetShow: true,
      roleSheetPick: picked,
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
      const result = await this.withJadeLoading('保存中', () => call(
        'userList',
        { action: 'setRole', userId: this.data.id, role: role }
      ));
      this.jadeToast('已改岗位', 'success');
      this.markUsersDirty();
      this.setData({ roleSheetShow: false, roleSheetPick: '' });
      const memberId = result && result.memberId;
      if (memberId) {
        const ref = encodeURIComponent(JSON.stringify({ kind: 'member', id: String(memberId) }));
        wx.redirectTo({ url: '/pages/admin/staff-detail/staff-detail?employeeRef=' + ref });
      } else {
        await this.loadDetail();
      }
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
      if (statistics.codeOf(err) === 'DEBT_SNAPSHOT_STALE') {
        this.jadeToast('欠款刚刚发生变化，请刷新后重试', 'error');
        await this.loadAll();
        return;
      }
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
