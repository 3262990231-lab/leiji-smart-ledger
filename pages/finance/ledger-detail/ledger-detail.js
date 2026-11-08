/**
 * 第 13 轮：账目新增 / 详情 / 白名单编辑。
 * JADE-V2-A05：detail/addManual/updateManual/confirmManual 走 V2 信封（schemaVersion 2 +
 * contextToken + bookId），金额分（amountCents）与 clientRequestId 幂等；旧元字段只读兼容。
 */

'use strict';

const { call } = require('../../../utils/cloud');
const { formatDateTime } = require('../../../utils/format');
const cache = require('../../../utils/cache');
const CONFIG = require('../../../utils/config');
const ledger = require('../../../utils/ledger');
const { roleOf, landingUrl } = require('../../../utils/nav');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const OFFSET = 8 * 60 * 60 * 1000;

function pad(value) {
  return String(value).padStart(2, '0');
}

function dateTimeParts(value) {
  const date = value instanceof Date ? value : new Date(value || Date.now());
  const shifted = new Date(date.getTime() + OFFSET);
  return {
    date: shifted.getUTCFullYear() + '-' + pad(shifted.getUTCMonth() + 1) + '-' + pad(shifted.getUTCDate()),
    time: pad(shifted.getUTCHours()) + ':' + pad(shifted.getUTCMinutes()),
  };
}

function shanghaiTimestamp(date, time) {
  return Date.parse(String(date || '') + 'T' + String(time || '00:00') + ':00+08:00');
}

function categoryOptions() {
  return (CONFIG.ledger.categories || []).map(function (item) {
    return { key: item.key, text: item.text };
  });
}

/** A05：V2 信封的 contextToken（与 summary/books/export 同一取法）。 */
function contextTokenOf() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const auth = (app && app.globalData && app.globalData.auth) || {};
    return String(auth.contextToken || '');
  } catch (err) {
    return '';
  }
}

/** JADE-02-A03-R2b（D2）：账目详情 hero 金额 = 千分位、不带 ¥（模板统一补 ¥）。 */
function groupMoney(value) {
  const num = Number(value);
  if (!isFinite(num)) return '0';
  const neg = num < 0;
  const parts = Math.abs(num).toFixed(2).replace(/\.?0+$/, '').split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + parts.join('.');
}

function fieldText(field) {
  const map = {
    direction: '收支类型', category: '用途', amount: '金额', occurred_at: '发生时间',
    store: '门店', remark: '备注',
    paidAmountCents: '实收', debtAmountCents: '原始欠款', actualLitres: '实际加油量',
    actualPaymentMethods: '收款方式', occurredAt: '发生时间', amountCents: '金额', paperEvidence: '纸券证据',
  };
  return map[field] || field || '字段';
}

/** A02-I05：更正草稿差异值的展示文本（金额字段为整数分 → 元）。 */
function amendValueText(field, value) {
  if (value === undefined || value === null || value === '') return '（空）';
  if (['paidAmountCents', 'debtAmountCents', 'amountCents', 'couponAmountCents', 'consumptionCents', 'incomeCents', 'expenseCents', 'faceValueCents'].indexOf(field) !== -1) {
    return '¥' + groupMoney(Number(value) / 100);
  }
  if (field === 'occurredAt' || field === 'occurred_at') return formatDateTime(value);
  if (field === 'category') return (value && (value.text || value.key)) || '（空）';
  if (field === 'direction') return value === 'expense' ? '支出' : '收入';
  if (field === 'actualPaymentMethods') return Array.isArray(value) && value.length ? value.join('、') : '（空）';
  if (field === 'paperEvidence') return value && value.faceValueCents ? '纸券 ¥' + groupMoney(Number(value.faceValueCents) / 100) : '（空）';
  return String(value);
}

/** A02-I05：更正链错误 → 页面可见说明（服务端码逐条对应，不吞错）。 */
function amendErrorText(err) {
  const code = (err && err.code) || '';
  const map = {
    AMENDMENT_STALE: '账目已更新，请重新载入后对照再试',
    VERSION_CONFLICT: '更正草稿已在其他设备变化，请重新载入',
    CORRECTION_REQUIRED: '该账目请走更正流程（已确认账不能直接修改）',
    LINKED_ENTRY_READ_ONLY: '该账为附属账，请更正关联主单',
    RELATED_DEBT_CONFLICT: '关联欠款校验未通过，请核对原单',
    PAPER_RECHECK_REQUIRED: '纸券更正需先完成重核（勾选收回并保留照片）',
    IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致，请刷新后重试',
    RETRYABLE: '服务暂时不可用，请稍后重试',
    NOT_FOUND: '账目不存在或不在当前范围',
  };
  return map[code] || (err && err.message) || '操作失败，请稍后重试';
}

function markLedgerDirty() {
  cache.markDirty('ledger');
  cache.markDirty('summary');
  try {
    const app = getApp();
    if (app && app.globalData) app.globalData.ledgerDirty = true;
  } catch (err) {
    /* 返回后 30 秒新鲜期仍会兜底 */
  }
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    navTitle: '账目详情',
    workAreaText: '财务工作区',
    mode: 'detail',
    source: '',
    id: '',
    // A05：当前账本（add 模式显式带上；detail 模式用于跨账本对象校验与展示）
    bookId: '',
    bookName: '',
    loading: true,
    // R3 第 10 项：账目面 = loading / error / forbidden 三态（jade-state）
    loadFailed: false,
    loadForbidden: false,
    saving: false,
    entry: null,
    allowed: { edit: false, fields: [], confirm: false },
    isManual: false,
    isOrder: false,
    canEditAll: false,
    categoryOptions: categoryOptions(),
    form: {
      direction: 'expense',
      categoryKey: 'other',
      categoryText: '',
      amount: '',
      occurredDate: '',
      occurredTime: '',
      storeId: '',
      storeName: '',
      remark: '',
      paidYuan: '',
      debtYuan: '',
      litres: '',
    },
    storeKeyword: '',
    storeResults: [],
    logsOpen: false,
    isCoupon: false,
    related: null,
    hasRelated: false,
    // ===== A02-I05：统一修改/更正/核对（B02 amendments；view/edit/review 同一布局） =====
    capabilities: null,
    recordRef: null,
    activeAmendment: null,
    recordVersion: 0,
    amendOpen: false,
    amendMode: '',
    amendReason: '',
    amendError: '',
    amendNotice: '',
    amendBusy: false,
    amendPaperChecked: false,
    reviewDiffs: null,
    reviewMeta: null,
    chevronIcon: '/images/jade/default/chevron-right.png',
    chipOn: 'background:' + CONFIG.THEME.jade.action + ';color:' + CONFIG.THEME.jade.surface + ';border-color:' + CONFIG.THEME.jade.action + ';',
    chipOff: 'background:' + CONFIG.THEME.jade.surface + ';color:' + CONFIG.THEME.jade.text + ';border-color:' + CONFIG.THEME.jade.divider + ';',
  },

  onLoad(options) {
    const mode = options && options.mode === 'add' ? 'add' : 'detail';
    const parts = dateTimeParts(Date.now());
    const bookId = String((options && options.bookId) || '');
    const bookName = String((options && options.bookName) || '') ||
      (bookId ? '手工账本' : '工作账本');
    this.setData({
      workAreaText: roleOf('finance') === CONFIG.ROLE.ADMIN ? '老板工作区' : '财务工作区',
      bookId: bookId,
      bookName: bookName,
    });
    if (mode === 'add') {
      this.setData({
        navTitle: '记一笔',
        mode: 'add',
        loading: false,
        isManual: true,
        canEditAll: true,
        allowed: { edit: true, fields: ['direction', 'category', 'amount', 'occurred_at', 'store', 'remark'], confirm: false },
        'form.occurredDate': parts.date,
        'form.occurredTime': parts.time,
      });
      return;
    }
    const source = String((options && options.source) || '');
    const id = String((options && options.id) || '');
    this.setData({ source: source, id: id });
    if (!id || (source !== 'oil_record' && source !== 'ledger_entry')) {
      this.setData({ loading: false });
      this.jadeToast('账目标识不正确', 'error');
      return;
    }
    this.loadDetail();
  },

  /** A05：账本参数 —— 只有拿到具体 bookId 才下发（空值让服务端落到 work）。 */
  bookField() {
    return this.data.bookId ? { bookId: this.data.bookId } : {};
  },

  /**
   * A05：clientRequestId 复用池 —— 同一逻辑动作失败重试复用同一个键（服务端幂等），
   * 成功后清掉；每次页面实例内独立。
   */
  takeRequestId(scope) {
    if (!this._reqIds) this._reqIds = {};
    if (!this._reqIds[scope]) this._reqIds[scope] = ledger.newRequestId(scope.replace(/[^A-Za-z0-9]/g, ''));
    return this._reqIds[scope];
  },

  clearRequestId(scope) {
    if (this._reqIds) delete this._reqIds[scope];
  },

  /** 第 25 轮 B25-10：本页没有 scroll-view —— 下拉刷新走页面级兜底 */
  onPullDownRefresh() {
    const done = function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    };
    const result = this.loadDetail();
    if (result && typeof result.then === 'function') result.then(done, done);
    else done();
  },

  async loadDetail() {
    this.setData({ loading: true, loadFailed: false, loadForbidden: false });
    try {
      const data = await call('ledgerList', Object.assign({
        action: 'detail', schemaVersion: 2, contextToken: contextTokenOf(),
      }, this.bookField(), { source: this.data.source, id: this.data.id }));
      const entry = data.entry || {};
      const parts = dateTimeParts(entry.occurred_at);
      const logs = (entry.change_logs || []).slice().reverse().map(function (log) {
        return {
          fieldText: fieldText(log.field),
          atText: formatDateTime(log.at),
          byText: log.by_name || '',
          from: log.from === undefined || log.from === null ? '（空）' : String(log.from),
          to: log.to === undefined || log.to === null ? '（空）' : String(log.to),
        };
      });
      // A05 BOOK-04：主账 ↔ 券附属互跳（同租户/同账本由服务端保证；前端只按关联 ID 导航）。
      // A02-I05：服务端 linkedMainRef 优先（券附属/独立欠款 → 主单更正入口）；旧字段回退保留。
      const linkedMainRef = data.linkedMainRef || null;
      const related = linkedMainRef
        ? { source: linkedMainRef.source, id: String(linkedMainRef.id), label: '主订单账' }
        : (entry.linked_entry_id
          ? { source: 'ledger_entry', id: String(entry.linked_entry_id), label: '券附属账' }
          : (entry.linked_main_record_id
            ? { source: 'oil_record', id: String(entry.linked_main_record_id), label: '主订单账' }
            : null));
      const view = Object.assign({}, entry, {
        amountText: groupMoney(
          entry.amountCents !== undefined && entry.amountCents !== null
            ? Number(entry.amountCents) / 100
            : (Number(entry.amount) || 0)
        ),
        couponText: Number(entry.coupon_amount_cents) > 0
          ? groupMoney(Number(entry.coupon_amount_cents) / 100)
          : '',
        hasCoupon: Number(entry.coupon_amount_cents) > 0,
        debtText: Number(entry.debt_amount) > 0 ? groupMoney(Number(entry.debt_amount)) : '',
        hasDebt: Number(entry.debt_amount) > 0,
        occurredText: formatDateTime(entry.occurred_at),
        directionText: entry.direction === 'expense' ? '支出' : '收入',
        confirmedText: entry.confirmed ? '已确认' : '待确认',
        sourceText: entry.source === 'oil_record'
          ? '订单自动账'
          : (entry.source_type === 'debt_settlement' ? '欠款结清自动账' : '手工账'),
        logs: logs,
        // JADE-02-A03-R2a（D2）：修改记录是否有内容 —— glass-easel 模板不判页数据数组 `.length`。
        hasLogs: logs.length > 0,
        isCoupon: entry.source_type === 'coupon',
        related: related,
        hasRelated: !!related,
      });
      const isManual = entry.source === 'ledger_entry' && entry.source_type === 'manual';
      const bookId = String(data.bookId || this.data.bookId || '');
      this.setData({
        loading: false,
        entry: view,
        bookId: bookId,
        bookName: this.data.bookName || (bookId ? '手工账本' : '工作账本'),
        allowed: data.allowed || { edit: false, fields: [], confirm: false },
        capabilities: data.capabilities || null,
        recordRef: data.recordRef || { source: this.data.source, id: this.data.id },
        activeAmendment: data.activeAmendment || null,
        recordVersion: Number(data.version) > 0 ? Number(data.version) : 0,
        allowedFieldsHas: (function (fields) {
          const o = {};
          (fields || []).forEach(function (f) { o[f] = true; });
          return o;
        })(data.allowed && data.allowed.fields),
        isManual: isManual,
        isOrder: entry.source === 'oil_record',
        canEditAll: isManual && !!(data.allowed && data.allowed.edit),
        isCoupon: entry.source_type === 'coupon',
        form: {
          direction: entry.direction || 'income',
          categoryKey: entry.category_key || 'fuel',
          categoryText: entry.category_text || '',
          amount: entry.amountCents !== undefined && entry.amountCents !== null
            ? ledger.centsToYuanText(entry.amountCents)
            : String(Number(entry.amount) || 0),
          occurredDate: parts.date,
          occurredTime: parts.time,
          storeId: entry.store_id || '',
          storeName: entry.store_name_snapshot === '未关联门店' ? '' : (entry.store_name_snapshot || ''),
          remark: entry.remark || '',
          paidYuan: entry.paid_amount === undefined || entry.paid_amount === null ? '' : String(entry.paid_amount),
          debtYuan: entry.debt_amount === undefined || entry.debt_amount === null ? '' : String(entry.debt_amount),
          litres: entry.oil_amount === undefined || entry.oil_amount === null ? '' : String(entry.oil_amount),
        },
      });
    } catch (err) {
      const code = (err && err.code) || '';
      const forbidden = code === CONFIG.CODE.FORBIDDEN || code === CONFIG.CODE.UNAUTHORIZED;
      this.setData({ loading: false, loadFailed: !forbidden, loadForbidden: forbidden });
    }
  },

  /** R3 第 10 项：账目状态块动作 —— 失败重载 / 无权限回本角色落地页 */
  onLoadStateAction(e) {
    const state = (e && e.detail && e.detail.state) || '';
    if (state === 'forbidden') {
      wx.reLaunch({ url: landingUrl(this.data.navRole || CONFIG.ROLE.FINANCE) });
      return;
    }
    this.loadDetail();
  },

  onDirection(e) {
    this.setData({ 'form.direction': e.currentTarget.dataset.value || 'expense' });
  },

  onCategory(e) {
    const key = e.currentTarget.dataset.key || 'other';
    this.setData({ 'form.categoryKey': key });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    if (!field) return;
    this.setData({ ['form.' + field]: e.detail.value });
  },

  onDate(e) {
    this.setData({ 'form.occurredDate': e.detail.value });
  },

  onTime(e) {
    this.setData({ 'form.occurredTime': e.detail.value });
  },

  onStoreKeyword(e) {
    this.setData({ storeKeyword: e.detail.value });
  },

  async onSearchStore() {
    try {
      const data = await call('ledgerList', {
        action: 'stores', keyword: String(this.data.storeKeyword || '').trim(),
      });
      this.setData({ storeResults: data.list || [] });
      if (!(data.list || []).length) this.jadeToast('没找到门店', 'info');
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    }
  },

  onPickStore(e) {
    this.setData({
      'form.storeId': e.currentTarget.dataset.id || '',
      'form.storeName': e.currentTarget.dataset.name || '',
      storeResults: [],
      storeKeyword: '',
    });
  },

  onClearStore() {
    this.setData({ 'form.storeId': '', 'form.storeName': '', storeResults: [] });
  },

  /** T2 30/39：修改记录折叠（默认收起）。 */
  onToggleLogs() {
    this.setData({ logsOpen: !this.data.logsOpen });
  },

  validatedPayload() {
    const form = this.data.form;
    // T2 31/40：用途 = 文本输入；命中既有分类文案就落该分类，否则落 other + 自定义文案
    // （云函数 categoryOf 支持 other + ≤20 字自定义，权限与白名单不变）。
    const custom = String(form.categoryText || '').trim();
    if (!custom) {
      this.jadeToast('请填写用途', 'info');
      return null;
    }
    if (custom === '其他') {
      this.jadeToast('请填写具体用途', 'info');
      return null;
    }
    const hit = categoryOptions().filter(function (item) { return item.text === custom; })[0];
    const categoryKey = hit ? hit.key : 'other';
    const categoryText = hit ? hit.text : custom;
    if (this.data.isOrder) {
      return {
        categoryKey: categoryKey,
        categoryText: categoryText,
        remark: String(form.remark || '').trim(),
      };
    }
    // A05：金额以整数分为权威（十进制精确转换，禁止 100 倍浮点混乱）。
    const amountCents = ledger.yuanTextToCents(form.amount);
    if (amountCents === null) {
      this.jadeToast('请填写正确金额', 'info');
      return null;
    }
    const occurredAt = shanghaiTimestamp(form.occurredDate, form.occurredTime);
    if (!Number.isFinite(occurredAt)) {
      this.jadeToast('发生时间不正确', 'info');
      return null;
    }
    return {
      direction: form.direction,
      categoryKey: categoryKey,
      categoryText: categoryText,
      amountCents: amountCents,
      occurredAt: occurredAt,
      storeId: form.storeId || '',
      remark: String(form.remark || '').trim(),
    };
  },

  async onSave() {
    if (this.data.saving) return;
    const payload = this.validatedPayload();
    if (!payload) return;
    this.setData({ saving: true });
    try {
      const self = this;
      if (this.data.mode === 'add') {
        await this.withJadeLoading('保存中', function () {
          return call('ledgerList', Object.assign({
            action: 'addManual', schemaVersion: 2, contextToken: contextTokenOf(),
            clientRequestId: self.takeRequestId('add'),
          }, self.bookField(), payload));
        });
        this.clearRequestId('add');
        markLedgerDirty();
        this.jadeToast('已记一笔', 'success');
        setTimeout(function () { wx.navigateBack({ delta: 1 }); }, 300);
        return;
      }
      await this.withJadeLoading('保存中', function () {
        if (self.data.isOrder) {
          return call('oilRecord', {
            action: 'updateLedgerMeta',
            recordId: self.data.id,
            categoryKey: payload.categoryKey,
            categoryText: payload.categoryText,
            remark: payload.remark,
          });
        }
        return call('ledgerList', Object.assign({
          action: 'updateManual', schemaVersion: 2, contextToken: contextTokenOf(),
          id: self.data.id,
          clientRequestId: self.takeRequestId('edit' + self.data.id),
        }, self.bookField(), payload));
      });
      this.clearRequestId('edit' + this.data.id);
      markLedgerDirty();
      this.jadeToast('已保存', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ saving: false });
    }
  },

  async onConfirm() {
    if (this.data.saving || !(this.data.allowed && this.data.allowed.confirm)) return;
    const res = await this.openDialog({
      title: '确认入账',
      message: '确认这笔账已经核对无误吗？确认后会立即进入月统计和日流水。',
      confirmText: '确认入账',
    });
    if (!res.confirm) return;
    this.setData({ saving: true });
    try {
      const self = this;
      await this.withJadeLoading('', function () {
        if (self.data.isOrder) return call('userList', { action: 'confirmRecord', recordId: self.data.id });
        return call('ledgerList', Object.assign({
          action: 'confirmManual', schemaVersion: 2, contextToken: contextTokenOf(),
          id: self.data.id,
          clientRequestId: self.takeRequestId('confirm' + self.data.id),
        }, self.bookField()));
      });
      this.clearRequestId('confirm' + this.data.id);
      markLedgerDirty();
      this.jadeToast('已确认入账', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ saving: false });
    }
  },

  onOpenOrder() {
    const requestId = this.data.entry && this.data.entry.request_id;
    if (!requestId) return;
    wx.navigateTo({ url: '/pages/staff/requests/detail?id=' + requestId });
  },

  /** A05 BOOK-04：主账 ↔ 券附属账互跳（同账本；服务端按 bookId 再校验）。 */
  onOpenRelated(e) {
    const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
    const source = String(dataset.source || '');
    const id = String(dataset.id || '');
    if (!id || (source !== 'oil_record' && source !== 'ledger_entry')) return;
    const extra = this.data.bookId ? '&bookId=' + encodeURIComponent(this.data.bookId) : '';
    wx.navigateTo({
      url: '/pages/finance/ledger-detail/ledger-detail?source=' + source + '&id=' + id + extra,
    });
  },

  /* ===================== A02-I05：统一修改/更正/核对（view/edit/review 同一布局） ===================== */

  /** 能力对象（来自 ledgerList.detail.capabilities；缺省=全禁，不猜权限）。 */
  amendCap() { return this.data.capabilities || {}; },

  /** 主入口：待确认→修改；已确认→更正/查看草稿；券附属/关联账→更正关联主单。 */
  onOpenAmend() {
    if (this.data.amendOpen) return;
    const cap = this.amendCap();
    if (cap.canConfirmAmendment) return this.loadAmendment();
    if (cap.editViaMain && this.data.entry && this.data.entry.related) {
      return this.onOpenRelated({ currentTarget: { dataset: { source: this.data.entry.related.source, id: this.data.entry.related.id } } });
    }
    if (cap.canEditPending) return this.enterAmend('pending');
    if (cap.canCreateAmendment) return this.enterAmend('amend');
  },

  enterAmend(mode) {
    if (this.data.amendBusy) return;
    this._amendBase = JSON.parse(JSON.stringify(this.data.form || {}));
    this.setData({
      amendOpen: true, amendMode: mode, amendReason: '', amendError: '', amendNotice: '',
      amendPaperChecked: false, reviewDiffs: null, reviewMeta: null,
    });
  },

  onCloseAmend() {
    if (this.data.amendBusy) return;
    this.setData({ amendOpen: false, amendError: '', reviewDiffs: null, reviewMeta: null });
  },

  onAmendReason(e) { this.setData({ amendReason: String((e && e.detail && e.detail.value) || '') }); },
  onAmendPaperToggle() { this.setData({ amendPaperChecked: !this.data.amendPaperChecked }); },

  /** 按 allowedFields 只发**变更字段**（以进入编辑时快照为基准）；金额转整数分。 */
  buildAmendPatch() {
    const fields = (this.data.allowed && this.data.allowed.fields) || [];
    const form = this.data.form || {};
    const base = this._amendBase || {};
    const patch = {};
    const has = function (f) { return fields.indexOf(f) !== -1; };
    const yuanToCents = function (text) {
      const num = Number(String(text === undefined || text === null ? '' : text).trim());
      if (!isFinite(num) || num < 0) return null;
      return Math.round(num * 100);
    };
    const changed = function (f) { return String(form[f] === undefined ? '' : form[f]) !== String(base[f] === undefined ? '' : base[f]); };
    if (this.data.isOrder) {
      if (has('paidAmountCents') && changed('paidYuan')) {
        const c = yuanToCents(form.paidYuan);
        if (c === null) return { error: '实收金额格式不正确' };
        patch.paidAmountCents = c;
      }
      if (has('debtAmountCents') && changed('debtYuan')) {
        const c = yuanToCents(form.debtYuan);
        if (c === null) return { error: '欠款金额格式不正确' };
        patch.debtAmountCents = c;
      }
      if (has('actualLitres') && changed('litres')) {
        const l = Number(form.litres);
        if (!isFinite(l) || l <= 0 || l > 1000000) return { error: '实际加油量格式不正确' };
        patch.actualLitres = l;
      }
    } else {
      if (has('direction') && form.direction !== base.direction) patch.direction = form.direction;
      if (has('category') && (form.categoryKey !== base.categoryKey || form.categoryText !== base.categoryText)) {
        const text = String(form.categoryText || ledger.categoryText(form.categoryKey) || '').trim();
        patch.category = { key: form.categoryKey, text: text || '其它' };
      }
      if (has('amountCents') && changed('amount')) {
        const c = yuanToCents(form.amount);
        if (c === null || c <= 0) return { error: '金额格式不正确' };
        patch.amountCents = c;
      }
    }
    if (has('occurredAt') && (form.occurredDate !== base.occurredDate || form.occurredTime !== base.occurredTime)) {
      patch.occurredAt = new Date(form.occurredDate + 'T' + (form.occurredTime || '00:00') + ':00+08:00').toISOString();
    }
    if (has('remark') && String(form.remark || '') !== String(base.remark || '')) patch.remark = String(form.remark || '');
    return { patch: patch };
  },

  /** 保存：待确认→updatePendingV2（仍待确认）；已确认→create/updateAmendment（草稿）→进 review。 */
  async onSaveAmend() {
    if (this.data.amendBusy) return;
    const built = this.buildAmendPatch();
    if (built.error) { this.setData({ amendError: built.error }); return; }
    const patch = built.patch || {};
    if (!Object.keys(patch).length) { this.setData({ amendError: '没有需要保存的修改' }); return; }
    const reason = String(this.data.amendReason || '').trim();
    if (this.data.amendMode === 'amend' && !reason) { this.setData({ amendError: '请填写更正原因' }); return; }
    this.setData({ amendBusy: true, amendError: '' });
    const self = this;
    try {
      if (this.data.amendMode === 'pending') {
        await this.withJadeLoading('保存中', function () {
          return call('ledgerList', {
            action: 'updatePendingV2', schemaVersion: 2, contextToken: contextTokenOf(),
            clientRequestId: self.takeRequestId('amend' + self.data.id),
            bookId: self.data.bookId, recordRef: self.data.recordRef,
            expectedVersion: self.data.recordVersion, patch: patch,
          });
        });
        this.setData({ amendOpen: false, amendNotice: '已保存；尚未入账，可在核对后确认入账。' });
        this.loadDetail();
        return;
      }
      const draft = this.data.activeAmendment;
      const res = draft
        ? await this.withJadeLoading('保存中', function () {
            return call('ledgerList', {
              action: 'updateAmendment', schemaVersion: 2, contextToken: contextTokenOf(),
              clientRequestId: self.takeRequestId('amend' + draft.amendmentId),
              amendmentId: draft.amendmentId, expectedDraftVersion: draft.draftVersion, patch: patch, reason: reason,
            });
          })
        : await this.withJadeLoading('保存中', function () {
            return call('ledgerList', {
              action: 'createAmendment', schemaVersion: 2, contextToken: contextTokenOf(),
              clientRequestId: self.takeRequestId('amend' + self.data.id),
              bookId: self.data.bookId, recordRef: self.data.recordRef,
              expectedRecordVersion: self.data.recordVersion, patch: patch, reason: reason,
            });
          });
      this.setData({
        amendOpen: false, amendNotice: '草稿已保存，原账仍生效；请核对新旧差异后确认。',
        activeAmendment: { amendmentId: res.amendmentId, draftVersion: res.draftVersion, status: 'draft' },
      });
      await this.loadAmendment();
    } catch (err) {
      this.setData({ amendError: amendErrorText(err) });
    } finally {
      this.setData({ amendBusy: false });
    }
  },

  /** 核对（review）：旧/新逐字段差异 + 纸券重核 + 确认生效 / 撤回草稿。 */
  async loadAmendment() {
    const draft = this.data.activeAmendment;
    if (!draft || !draft.amendmentId) return;
    this.setData({ amendBusy: true, amendError: '' });
    try {
      const data = await call('ledgerList', {
        action: 'getAmendment', schemaVersion: 2, contextToken: contextTokenOf(), amendmentId: draft.amendmentId,
      });
      const diffs = (data.diffs || []).map(function (d) {
        return { field: d.field, fieldText: fieldText(d.field), beforeText: amendValueText(d.field, d.before), afterText: amendValueText(d.field, d.proposed) };
      });
      this.setData({
        reviewDiffs: diffs,
        reviewMeta: {
          status: data.status, draftVersion: data.draftVersion, reason: data.reason || '',
          paperRecheckRequired: data.paperRecheckRequired === true, baseRecordVersion: data.baseRecordVersion,
        },
      });
    } catch (err) {
      this.setData({ amendError: amendErrorText(err) });
    } finally {
      this.setData({ amendBusy: false });
    }
  },

  async onConfirmAmend() {
    if (this.data.amendBusy) return;
    const review = this.data.reviewMeta, draft = this.data.activeAmendment;
    if (!review || !draft) return;
    if (review.paperRecheckRequired && !this.data.amendPaperChecked) {
      this.setData({ amendError: '纸券更正需先完成重核（收回原券、照片齐全）' });
      return;
    }
    const res = await this.openDialog({
      title: '确认更正生效', message: '确认后立即生效并更新统计；原记录保留版本历史。', confirmText: '确认生效',
    });
    if (!res.confirm) return;
    this.setData({ amendBusy: true, amendError: '' });
    const self = this;
    try {
      await this.withJadeLoading('确认中', function () {
        return call('ledgerList', {
          action: 'confirmAmendment', schemaVersion: 2, contextToken: contextTokenOf(),
          clientRequestId: self.takeRequestId('amc' + draft.amendmentId), amendmentId: draft.amendmentId,
          expectedDraftVersion: review.draftVersion, expectedRecordVersion: review.baseRecordVersion,
          paperChecked: self.data.amendPaperChecked === true,
        });
      });
      markLedgerDirty();
      this.jadeToast('更正已生效', 'success');
      this.setData({ amendOpen: false, reviewDiffs: null, reviewMeta: null, activeAmendment: null, amendPaperChecked: false, amendNotice: '更正已生效；统计与关联账已更新。' });
      this.loadDetail();
    } catch (err) {
      this.setData({ amendError: amendErrorText(err) });
    } finally {
      this.setData({ amendBusy: false });
    }
  },

  async onWithdrawAmend() {
    if (this.data.amendBusy) return;
    const review = this.data.reviewMeta, draft = this.data.activeAmendment;
    if (!review || !draft) return;
    const res = await this.openDialog({
      title: '撤回更正草稿', message: '撤回只影响草稿，不改变已生效账目；可重新发起更正。', confirmText: '撤回草稿', danger: true,
    });
    if (!res.confirm) return;
    this.setData({ amendBusy: true, amendError: '' });
    const self = this;
    try {
      await this.withJadeLoading('撤回中', function () {
        return call('ledgerList', {
          action: 'withdrawAmendment', schemaVersion: 2, contextToken: contextTokenOf(),
          clientRequestId: self.takeRequestId('amw' + draft.amendmentId), amendmentId: draft.amendmentId,
          expectedDraftVersion: review.draftVersion,
        });
      });
      this.setData({ amendOpen: false, reviewDiffs: null, reviewMeta: null, activeAmendment: null, amendNotice: '草稿已撤回，原账不变。' });
      this.loadDetail();
    } catch (err) {
      this.setData({ amendError: amendErrorText(err) });
    } finally {
      this.setData({ amendBusy: false });
    }
  },
})));
