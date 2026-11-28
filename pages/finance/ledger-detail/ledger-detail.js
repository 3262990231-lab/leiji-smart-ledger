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
const imagePreview = require('../../../utils/image-preview');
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

function categoryOfKey(key, fallbackText) {
  const hit = categoryOptions().filter(function (item) { return item.key === key; })[0];
  if (hit) return { key: hit.key, text: hit.text };
  return { key: 'other', text: String(fallbackText || '') };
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
    store: '门店', remark: '备注', remarkFileIds: '备注图片',
    receivableAmountCents: '本单应收', paidAmountCents: '实收', couponAmountCents: '代金券',
    debtAmountCents: '欠款', actualLitres: '实际加油量',
    actualPaymentMethods: '收款方式', occurredAt: '发生时间', amountCents: '金额', paperEvidence: '纸券证据',
  };
  return map[field] || field || '字段';
}

/** 更正差异值的展示文本（金额字段为整数分 → 元）。 */
function amendValueText(field, value) {
  if (value === undefined || value === null || value === '') return '（空）';
  if (['paidAmountCents', 'debtAmountCents', 'amountCents', 'couponAmountCents', 'consumptionCents', 'incomeCents', 'expenseCents', 'faceValueCents'].indexOf(field) !== -1) {
    return '¥' + groupMoney(Number(value) / 100);
  }
  if (field === 'occurredAt' || field === 'occurred_at') return formatDateTime(value);
  if (field === 'category') return (value && (value.text || value.key)) || '（空）';
  if (field === 'direction') return value === 'expense' ? '支出' : '收入';
  if (field === 'actualPaymentMethods') return Array.isArray(value) && value.length ? value.join('、') : '（空）';
  if (field === 'remarkFileIds') return Array.isArray(value) && value.length ? value.length + ' 张图片' : '无图片';
  if (field === 'paperEvidence') return value && value.faceValueCents ? '纸券 ¥' + groupMoney(Number(value.faceValueCents) / 100) : '（空）';
  return String(value);
}

/** 更正链错误 → 页面可见说明（服务端码逐条对应，不吞错）。 */
function amendErrorText(err) {
  const code = (err && err.code) || '';
  const map = {
    AMENDMENT_STALE: '账目已更新，请重新载入后再更正',
    VERSION_CONFLICT: '账目已在其他设备更新，请重新载入',
    CORRECTION_REQUIRED: '该账目请走更正流程（已确认账不能直接修改）',
    LINKED_ENTRY_READ_ONLY: '该账为附属账，请更正关联主单',
    RELATED_DEBT_CONFLICT: '关联欠款校验未通过，请核对原单',
    PAPER_RECHECK_REQUIRED: '纸券更正需先完成重核（勾选收回并保留照片）',
    IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致，请刷新后重试',
    RETRYABLE: '服务暂时不可用，请稍后重试',
    NOT_FOUND: '账目不存在或不在当前范围',
    DEPRECATED_CORRECTION_FLOW: '旧更正流程已停用，请使用即时更正',
  };
  return map[code] || (err && err.message) || '操作失败，请稍后重试';
}

function markLedgerDirty() {
  cache.markDirty('ledger');
  cache.markDirty('summary');
  cache.markDirty('stats');
  try {
    const app = getApp();
    if (app && app.globalData) {
      app.globalData.ledgerDirty = true;
      app.globalData.statsDirty = true;
    }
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
      remarkFileIds: [],
      paidYuan: '',
      debtYuan: '',
      litres: '',
    },
    remarkFiles: [],
    remarkUploading: false,
    storeKeyword: '',
    storeResults: [],
    logsOpen: false,
    isCoupon: false,
    related: null,
    hasRelated: false,
    // ===== 统一即时修改/更正（不生成草稿，不进入二次核对页） =====
    capabilities: null,
    recordRef: null,
    recordVersion: 0,
    amendOpen: false,
    amendMode: '',
    amendError: '',
    amendNotice: '',
    amendBusy: false,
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
      const entry = Object.assign({}, data.view || {}, data.entry || {});
      const paidCentsForReceivable = Number.isSafeInteger(Number(entry.paidAmountCents))
        ? Number(entry.paidAmountCents)
        : (entry.amountCents !== undefined && entry.amountCents !== null
          ? Math.round(Number(entry.amountCents) || 0)
          : Math.round((Number(entry.amount) || 0) * 100));
      const debtCentsForReceivable = Math.round((Number(entry.debt_amount) || 0) * 100);
      const couponCentsForReceivable = Number(entry.coupon_amount_cents) || Number(entry.couponAmountCents) || 0;
      const explicitReceivable = Number(entry.receivableAmountCents);
      const splitReceivable = paidCentsForReceivable + debtCentsForReceivable + couponCentsForReceivable;
      if (entry.source === 'oil_record' && (!(explicitReceivable > 0) || explicitReceivable < splitReceivable) && splitReceivable > 0) {
        entry.receivableAmountCents = splitReceivable;
      }
      const parts = dateTimeParts(entry.occurred_at);
      const logs = (entry.change_logs || []).slice().reverse().map(function (log) {
        const roleText = log.by_role === 'admin' ? '老板' : log.by_role === 'finance' ? '财务' : '';
        const byName = log.by_name || '内部人员';
        return {
          fieldText: fieldText(log.field),
          atText: formatDateTime(log.at),
          byText: roleText ? byName + '（' + roleText + '）' : byName,
          from: amendValueText(log.field, log.from),
          to: amendValueText(log.field, log.to),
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
        receivableText: groupMoney(
          entry.receivableAmountCents !== undefined && entry.receivableAmountCents !== null
            ? Number(entry.receivableAmountCents) / 100
            : (Number(entry.paid_amount) || 0) + (Number(entry.debt_amount) || 0)
        ),
        hasReceivable: entry.source === 'oil_record' || entry.request_id,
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
      const allowedFields = Array.isArray(data.allowedFields) ? data.allowedFields.slice()
        : (data.allowed && Array.isArray(data.allowed.fields) ? data.allowed.fields.slice() : []);
      const capabilities = data.capabilities || {
        canCorrect: allowedFields.length > 0,
        canEditPending: allowedFields.length > 0 && !entry.confirmed,
        canCreateAmendment: false,
        canConfirm: allowedFields.length > 0 && !entry.confirmed,
        canConfirmAmendment: false,
        canWithdrawAmendment: false,
        editViaMain: !!linkedMainRef,
        reason: allowedFields.length > 0 ? null : 'RELATED_DEBT_CONFLICT',
      };
      const allowed = data.allowed || {
        edit: allowedFields.length > 0,
        fields: allowedFields,
        confirm: capabilities.canConfirm === true,
      };
      const isManual = entry.source === 'ledger_entry' && entry.source_type === 'manual';
      const category = categoryOfKey(entry.category_key, entry.category_text);
      const remarkFileIds = Array.isArray(entry.remarkFileIds)
        ? entry.remarkFileIds.map(String).filter(function (id) { return /^cloud:\/\//.test(id); }).slice(0, 5)
        : [];
      const bookId = String(data.bookId || this.data.bookId || '');
      this.setData({
        loading: false,
        entry: view,
        bookId: bookId,
        bookName: this.data.bookName || (bookId ? '手工账本' : '工作账本'),
        allowed: allowed,
        capabilities: capabilities,
        recordRef: data.recordRef || { source: this.data.source, id: this.data.id },
        recordVersion: Number(data.version) > 0 ? Number(data.version) : 0,
        allowedFieldsHas: (function (fields) {
          const o = {};
          (fields || []).forEach(function (f) { o[f] = true; });
          return o;
        })(allowed.fields),
        isManual: isManual,
        isOrder: entry.source === 'oil_record',
        canEditAll: isManual && !!(data.allowed && data.allowed.edit),
        isCoupon: entry.source_type === 'coupon',
        remarkFiles: remarkFileIds.map(function (fileId) { return { key: fileId, fileId: fileId, preview: fileId, local: '' }; }),
        form: {
          direction: entry.direction || 'income',
          categoryKey: category.key,
          categoryText: category.text,
          amount: entry.amountCents !== undefined && entry.amountCents !== null
            ? ledger.centsToYuanText(entry.amountCents)
            : String(Number(entry.amount) || 0),
          occurredDate: parts.date,
          occurredTime: parts.time,
          storeId: entry.store_id || '',
          storeName: entry.store_name_snapshot === '未关联门店' ? '' : (entry.store_name_snapshot || ''),
          remark: entry.remark || '',
          remarkFileIds: remarkFileIds,
          paidYuan: entry.paid_amount === undefined || entry.paid_amount === null ? '' : String(entry.paid_amount),
          debtYuan: entry.debt_amount === undefined || entry.debt_amount === null ? '' : String(entry.debt_amount),
          receivableYuan: entry.receivableAmountCents !== undefined && entry.receivableAmountCents !== null
            ? ledger.centsToYuanText(entry.receivableAmountCents)
            : String((Number(entry.paid_amount) || 0) + (Number(entry.debt_amount) || 0)),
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
    const option = categoryOptions().filter(function (item) { return item.key === key; })[0];
    if (!option) return;
    const patch = { 'form.categoryKey': key };
    if (key !== 'other') patch['form.categoryText'] = option.text;
    if (key === 'other' && categoryOptions().some(function (item) {
      return item.key !== 'other' && item.text === String(this.data.form.categoryText || '');
    }.bind(this))) patch['form.categoryText'] = '';
    this.setData(patch);
  },

  async onChooseRemarkImages() {
    if (this.data.remarkUploading) return;
    const files = this.data.remarkFiles || [];
    if (files.length >= 5) { this.jadeToast('最多附加 5 张图片', 'info'); return; }
    if (!wx.chooseMedia) { this.jadeToast('当前环境不支持选择图片', 'error'); return; }
    try {
      const result = await wx.chooseMedia({ count: 5 - files.length, mediaType: ['image'] });
      const picked = ((result && result.tempFiles) || []).map(function (item, index) {
        return {
          fileId: '',
          preview: String(item.tempFilePath || ''),
          local: String(item.tempFilePath || ''),
          key: 'local-' + Date.now() + '-' + index,
        };
      }).filter(function (item) { return item.local; });
      if (!picked.length) return;
      this.setData({ remarkFiles: files.concat(picked).slice(0, 5) });
    } catch (err) {
      if (!(err && err.errMsg && /cancel/i.test(err.errMsg))) this.jadeToast('选择图片失败，请重试', 'error');
    }
  },

  onRemoveRemarkImage(e) {
    if (this.data.remarkUploading) return;
    const index = Number(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.index);
    if (!Number.isInteger(index) || index < 0) return;
    const files = (this.data.remarkFiles || []).slice();
    files.splice(index, 1);
    this.setData({
      remarkFiles: files,
      'form.remarkFileIds': files.map(function (item) { return item.fileId || ''; }).filter(Boolean),
    });
  },

  onPreviewRemarkImage(e) {
    const files = this.data.remarkFiles || [];
    const index = Number(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.index) || 0;
    const urls = files.map(function (item) { return item.local || item.preview || item.fileId; }).filter(Boolean);
    imagePreview.previewImages(urls, index, function () {
      this.jadeToast('图片预览失败', 'error');
    }.bind(this));
  },

  async uploadRemarkFiles() {
    const files = (this.data.remarkFiles || []).slice();
    if (!files.length) {
      this.setData({ 'form.remarkFileIds': [] });
      return [];
    }
    if (!(wx.cloud && wx.cloud.uploadFile)) throw new Error('当前环境不支持图片上传');
    this.setData({ remarkUploading: true });
    try {
      for (let i = 0; i < files.length; i += 1) {
        if (files[i].fileId) continue;
        const local = String(files[i].local || files[i].preview || '');
        if (!local) throw new Error('图片本地文件已失效，请重新选择');
        const ext = /\.png$/i.test(local) ? 'png' : 'jpg';
        const uploaded = await wx.cloud.uploadFile({
          cloudPath: 'ledger-remarks/' + Date.now() + '-' + Math.random().toString(36).slice(2, 10) + '.' + ext,
          filePath: local,
        });
        if (!uploaded || !uploaded.fileID) throw new Error('图片上传失败');
        files[i] = Object.assign({}, files[i], { fileId: String(uploaded.fileID), preview: String(uploaded.fileID), local: '' });
      }
      const ids = files.map(function (item) { return String(item.fileId || ''); }).filter(Boolean).slice(0, 5);
      this.setData({ remarkFiles: files, 'form.remarkFileIds': ids, remarkUploading: false });
      return ids;
    } catch (err) {
      this.setData({ remarkFiles: files, remarkUploading: false });
      throw err;
    }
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
    // 用途 = 固定快捷项 + other 自定义文案；数据库继续保存 key 和文字快照。
    const selected = categoryOptions().filter(function (item) { return item.key === form.categoryKey; })[0];
    if (!selected) {
      this.jadeToast('请选择用途', 'info');
      return null;
    }
    const custom = String(form.categoryText || '').trim();
    if (selected.key === 'other' && (!custom || custom === '其他')) {
      this.jadeToast('请填写具体用途', 'info');
      return null;
    }
    if (selected.key === 'other' && Array.from(custom).length > 20) {
      this.jadeToast('自定义用途最多20字', 'info');
      return null;
    }
    const categoryKey = selected.key;
    const categoryText = selected.key === 'other' ? custom : selected.text;
    if (this.data.isOrder) {
      return {
        categoryKey: categoryKey,
        categoryText: categoryText,
        remark: String(form.remark || '').trim(),
        remarkFileIds: (form.remarkFileIds || []).slice(0, 5),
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
      remarkFileIds: (form.remarkFileIds || []).slice(0, 5),
    };
  },

  async onSave() {
    if (this.data.saving) return;
    this.setData({ saving: true });
    try {
      await this.uploadRemarkFiles();
      const payload = this.validatedPayload();
      if (!payload) return;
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

  /* ===================== 即时修改/更正（无草稿、无核对页） ===================== */

  /** 能力对象（来自 ledgerList.detail.capabilities；缺省=全禁，不猜权限）。 */
  amendCap() { return this.data.capabilities || {}; },

  /** 可改账直接进入即时编辑；券附属/独立欠款仍跳到关联主单。 */
  onOpenAmend() {
    if (this.data.amendOpen) return;
    const cap = this.amendCap();
    if (cap.editViaMain && this.data.entry && this.data.entry.related) {
      return this.onOpenRelated({ currentTarget: { dataset: { source: this.data.entry.related.source, id: this.data.entry.related.id } } });
    }
    if (cap.canCorrect || cap.canEditPending) return this.enterAmend('correct');
  },

  enterAmend(mode) {
    if (this.data.amendBusy) return;
    this._amendBase = JSON.parse(JSON.stringify(this.data.form || {}));
    this.setData({ amendOpen: true, amendMode: mode || 'correct', amendError: '', amendNotice: '' });
  },

  onCloseAmend() {
    if (this.data.amendBusy) return;
    this.setData({ amendOpen: false, amendError: '' });
  },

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
    if (has('category') && (form.categoryKey !== base.categoryKey || form.categoryText !== base.categoryText)) {
      const selected = categoryOptions().filter(function (item) { return item.key === form.categoryKey; })[0];
      const text = selected && selected.key !== 'other' ? selected.text : String(form.categoryText || '').trim();
      if (!selected || !text || (selected.key === 'other' && text === '其他')) return { error: '请选择具体用途' };
      if (Array.from(text).length > 20) return { error: '用途最多20字' };
      patch.category = { key: selected.key, text: text };
    }
    if (this.data.isOrder) {
      if (has('receivableAmountCents') && changed('receivableYuan')) {
        const c = yuanToCents(form.receivableYuan);
        if (c === null || c <= 0) return { error: '应收金额格式不正确' };
        patch.receivableAmountCents = c;
      }
      if (has('paidAmountCents') && changed('paidYuan')) {
        const c = yuanToCents(form.paidYuan);
        if (c === null) return { error: '实收金额格式不正确' };
        patch.paidAmountCents = c;
      }
      if (has('actualLitres') && changed('litres')) {
        const l = Number(form.litres);
        if (!isFinite(l) || l <= 0 || l > 1000000) return { error: '实际加油量格式不正确' };
        patch.actualLitres = l;
      }
    } else {
      if (has('direction') && form.direction !== base.direction) patch.direction = form.direction;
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
    if (has('remarkFileIds') && JSON.stringify(form.remarkFileIds || []) !== JSON.stringify(base.remarkFileIds || [])) {
      patch.remarkFileIds = (form.remarkFileIds || []).slice(0, 5);
    }
    return { patch: patch };
  },

  /** 纸券证据/面额变化时才弹一次防误触重核；确认后仍直接入账。 */
  async confirmPaperCorrectionIfNeeded(patch) {
    if (!this.data.entry || this.data.entry.couponType !== 'paper' ||
      !Object.prototype.hasOwnProperty.call(patch, 'paperEvidence')) return true;
    const res = await this.openDialog({
      title: '核对纸券后立即生效',
      message: '纸券面额：' + amendValueText('paperEvidence', this.data.entry.paperEvidence) +
        ' → ' + amendValueText('paperEvidence', patch.paperEvidence) +
        '\n请收回原券，确认新面额与照片一致。',
      confirmText: '已重核并更正',
    });
    return !!res.confirm;
  },

  /** 保存即更正：服务端在同一事务更新原账、镜像、关联账、统计失效和审计。 */
  async onSaveAmend() {
    if (this.data.amendBusy) return;
    this.setData({ amendBusy: true, amendError: '' });
    const self = this;
    try {
      await this.uploadRemarkFiles();
      const built = this.buildAmendPatch();
      if (built.error) { this.setData({ amendError: built.error }); return; }
      const patch = built.patch || {};
      if (!Object.keys(patch).length) { this.setData({ amendError: '没有需要保存的修改' }); return; }
      if (!(await this.confirmPaperCorrectionIfNeeded(patch))) return;
      const reqScope = 'amend' + this.data.id;
      const res = await this.withJadeLoading('保存中', function () {
        return call('ledgerList', {
          action: 'correctRecord', schemaVersion: 2, contextToken: contextTokenOf(),
          clientRequestId: self.takeRequestId(reqScope),
          bookId: self.data.bookId, recordRef: self.data.recordRef,
          expectedVersion: self.data.recordVersion, patch: patch,
          paperChecked: self.data.entry && self.data.entry.couponType === 'paper' &&
            Object.prototype.hasOwnProperty.call(patch, 'paperEvidence'),
        });
      });
      this.clearRequestId(reqScope);
      markLedgerDirty();
      const pending = res && res.confirmed === false;
      this.jadeToast(pending ? '修改已保存' : '更正已生效', 'success');
      this.setData({
        amendOpen: false, amendNotice: pending
          ? '修改已保存；该账仍待确认，统计与关联数据会按新值刷新。'
          : '更正已生效；账单、统计、客户消费与欠款已按新值更新。',
      });
      await this.loadDetail();
    } catch (err) {
      this.setData({ amendError: amendErrorText(err) });
    } finally {
      this.setData({ amendBusy: false });
    }
  },

})));
