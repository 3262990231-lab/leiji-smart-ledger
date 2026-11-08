/**
 * P-issue / P-issue-result：发放代金券（finance/admin；clients 工具或 client-detail 进入）。
 * JADE-V2-A04。接口：userList.createCustomerSelection（跨页全选的服务端解析）+
 * coupon.issue（selectionId 或明确 customerIds）+ coupon.issueStatus（结果刷新/重试）。
 * 口径：范围与总票面显式；成功/失败/待处理三态分别显示；0 成功不写"发放成功"；
 * 重试只对失败对象（不重发成功项）；发券不产生账目（账务归 B07 确认链）。
 */
'use strict';

const { call } = require('../../../utils/cloud');
const CONFIG = require('../../../utils/config');
const { roleOf, landingUrl } = require('../../../utils/nav');
const session = require('../../../utils/session-state');
const cache = require('../../../utils/cache');

function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('ci' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function pad2(n) { return String(n).padStart(2, '0'); }

/** 分 → 元文本（整数分定点；小数位为 0 不带两位）。 */
function fmtCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const whole = Math.floor(n / 100);
  const frac = n % 100;
  const wholeText = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac ? wholeText + '.' + pad2(frac) : wholeText;
}

/** 元输入（允许两位小数）→ 整数分；非法返回 null。 */
function parseYuanToCents(text) {
  const s = String(text == null ? '' : text).trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const parts = s.split('.');
  const whole = Number(parts[0]);
  const frac = Number((parts[1] || '') + '00'.slice(0, 2 - (parts[1] || '').length));
  const cents = whole * 100 + frac;
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function dateOnly(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

function issueErrorText(code) {
  const map = {
    CUSTOMER_INVALID: '客户资料不完整，请先补充资料',
    CUSTOMER_NOT_FOUND: '客户已不可用，请刷新后重试',
    FORBIDDEN: '当前账号无权发放，请返回管理入口',
    RETRYABLE: '服务暂时不可用，请稍后重试',
  };
  return map[code] || '本次发放未完成，请刷新后重试';
}

/** UI 结束日（含）→ exclusive（下一日 00:00 本地）；start 日 → 当日 00:00。 */
function dayStartIso(dateText) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateText || ''));
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
  return Number.isFinite(d.getTime()) ? d.toISOString() : '';
}

function exclusiveIso(endDateText) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endDateText || ''));
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1, 0, 0, 0, 0);
  return Number.isFinite(d.getTime()) ? d.toISOString() : '';
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  data: {
    mode: 'issue',
    forbidden: false,
    loading: true,
    failed: false,
    errorMessage: '',
    agentName: '',
    query: '',
    list: [],
    showEmpty: false,
    total: 0,
    hasMore: false,
    nextCursor: null,
    loadingMore: false,
    selected: {},
    selectedCount: 0,
    selectAllMode: false,
    selectAllCount: 0,
    selectingAll: false,
    canIssue: false,
    issueBlockedReason: '请选择客户',
    faceKey: '10000',
    faceOn: { f5000: false, f10000: true, fCustom: false },
    faceCustom: '',
    faceCents: 10000,
    faceText: '100',
    validFromText: '',
    validEndText: '',
    totalFaceText: '0',
    submitting: false,
    // result 模式
    jobId: '',
    job: null,
    retrying: false,
    retryNote: '',
  },

  onLoad(options) {
    const opt = options || {};
    const role = roleOf('');
    const isManager = role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE;
    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 29);
    this.validFromIso = dayStartIso(dateOnly(today));
    this.validUntilIso = exclusiveIso(dateOnly(end));
    this.setData({
      agentName: session.agentName(),
      validFromText: dateOnly(today),
      validEndText: dateOnly(end),
      canIssue: false,
      issueBlockedReason: '正在读取客户，请稍候',
    });
    if (!isManager) {
      this.setData({ forbidden: true, loading: false });
      return;
    }
    if (opt.mode === 'result' && opt.jobId) {
      this.setData({ mode: 'result', jobId: String(opt.jobId) });
      return this.loadStatus(true);
    }
    return this.loadList(true);
  },

  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) });
    if (!this.data.forbidden && this.data.mode === 'issue' && this.firstShow !== undefined) this.loadList(true);
    this.firstShow = false;
  },

  onStateAction() {
    const role = roleOf('');
    wx.redirectTo({ url: landingUrl(role || '') });
  },

  onPullDownRefresh() {
    const work = this.data.mode === 'result' ? this.loadStatus(true) : this.loadList(true);
    return work.finally(function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    });
  },

  onKeywordInput(e) { this.setData({ query: String((e && e.detail && e.detail.value) || '') }); },
  onSearch() {
    this._selection = null;
    this.setData({ selectAllMode: false, selectAllCount: 0, canIssue: false, issueBlockedReason: '正在读取客户，请稍候' });
    return this.loadList(true);
  },
  onLoadMore() { return this.loadList(false); },

  async loadList(refresh) {
    if (this.data.forbidden) return;
    const ticket = session.capture();
    this._listSeq = (this._listSeq || 0) + 1;
    const seq = this._listSeq;
    this.setData(refresh ? { loading: true, failed: false, showEmpty: false } : { loadingMore: true });
    this.refreshIssueState();
    try {
      const data = await call('userList', {
        action: 'customersV2', schemaVersion: 2,
        contextToken: this.contextToken(),
        query: this.data.query, sort: 'nameAsc', filter: 'all',
        limit: 50, cursor: refresh ? null : this.data.nextCursor,
      });
      if (!session.alive(this, ticket) || seq !== this._listSeq) return;
      if (!data || !Array.isArray(data.items) || !Number.isFinite(Number(data.total))) {
        throw new Error('客户列表格式异常，请重试');
      }
      const page = data.items.map(function (item) {
        return { customerId: String(item.customerId || ''), name: item.displayName || '未填名称' };
      }).filter(function (item) { return !!item.customerId; });
      const list = (refresh ? [] : this.data.list).concat(page);
      const seen = {};
      const dedup = list.filter(function (item) {
        if (seen[item.customerId]) return false;
        seen[item.customerId] = true;
        return true;
      });
      this.setData({
        list: dedup, total: Number(data.total) || dedup.length,
        showEmpty: dedup.length === 0,
        hasMore: data.nextCursor !== null && !!data.nextCursor,
        nextCursor: data.nextCursor === null ? null : String(data.nextCursor),
        loading: false, loadingMore: false, failed: false,
      });
      this.refreshTotals();
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._listSeq) return;
      if (err && err.code === 'FORBIDDEN') { this.setData({ forbidden: true, loading: false }); return; }
      this.setData({
        loading: false, loadingMore: false, failed: true, showEmpty: false,
        errorMessage: '客户名单暂时无法读取，请重试',
      });
      this.refreshIssueState();
    }
  },

  contextToken() {
    const app = typeof getApp === 'function' ? getApp() : null;
    return (app && app.globalData && app.globalData.auth && app.globalData.auth.contextToken) || '';
  },

  toggleSelect(e) {
    const id = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!id) return;
    const selected = Object.assign({}, this.data.selected);
    if (selected[id]) delete selected[id]; else selected[id] = true;
    this._selection = null;
    this.setData({ selected: selected, selectAllMode: false, selectAllCount: 0 });
    this.refreshTotals();
  },

  async onSelectAll() {
    if (this.data.forbidden) return;
    if (this.data.selectAllMode) {
      this._selection = null;
      this.setData({ selectAllMode: false, selectAllCount: 0, selected: {} });
      this.refreshTotals();
      return;
    }
    if (this.data.loading || this.data.loadingMore || this.data.failed || this.data.selectingAll) return;
    this.setData({ selectingAll: true });
    this.refreshIssueState();
    try {
      const data = await call('userList', {
        action: 'createCustomerSelection', schemaVersion: 2,
        contextToken: this.contextToken(),
        query: this.data.query, sort: 'nameAsc', filter: 'all',
      });
      if (!data || typeof data.selectionId !== 'string' || !data.selectionId || !Number.isFinite(Number(data.count))) {
        throw new Error('选择快照格式异常，请重试');
      }
      this._selection = { selectionId: data.selectionId, count: Number(data.count), expiresAt: data.expiresAt };
      this.setData({ selectingAll: false, selectAllMode: true, selectAllCount: Number(data.count), selected: {} });
      this.refreshTotals();
    } catch (err) {
      this.setData({ selectingAll: false });
      this.refreshIssueState();
      wx.showToast({ title: '暂时无法选择全部筛选结果，请重试', icon: 'none' });
    }
  },

  refreshTotals() {
    const count = this.targetCount();
    const face = Number(this.data.faceCents) || 0;
    const totalFace = count * face;
    this.setData({
      selectedCount: Object.keys(this.data.selected).length,
      totalFaceText: fmtCents(totalFace),
    });
    this.refreshIssueState();
  },

  refreshIssueState() {
    const count = this.targetCount();
    const face = Number(this.data.faceCents) || 0;
    let reason = '';
    if (this.data.loading) reason = '正在读取客户，请稍候';
    else if (this.data.loadingMore) reason = '正在加载更多客户，请稍候';
    else if (this.data.selectingAll) reason = '正在选择全部筛选结果，请稍候';
    else if (this.data.failed) reason = '客户读取失败，请先重试';
    else if (count <= 0) reason = this.data.selectAllMode ? '当前筛选没有客户' : '请选择客户';
    else if (face <= 0) reason = '请填写正确的面额';
    else if (!this.validFromIso || !this.validUntilIso || !(Date.parse(this.validFromIso) < Date.parse(this.validUntilIso))) reason = '请检查有效期';
    else if (this.data.submitting) reason = '正在发放，请稍候';
    this.setData({ canIssue: !reason, issueBlockedReason: reason });
  },

  targetCount() {
    return this.data.selectAllMode ? Number(this.data.selectAllCount) || 0 : Object.keys(this.data.selected).length;
  },

  onFaceTap(e) {
    const value = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.value) || '');
    if (['5000', '10000', 'custom'].indexOf(value) === -1) return;
    if (value === 'custom') {
      this.setData({ faceKey: 'custom', faceOn: { f5000: false, f10000: false, fCustom: true } });
      this.applyCustomFace(this.data.faceCustom);
      return;
    }
    this.setData({
      faceKey: value,
      faceOn: { f5000: value === '5000', f10000: value === '10000', fCustom: false },
      faceCents: Number(value),
      faceText: fmtCents(Number(value)),
    });
    this.refreshTotals();
  },

  onFaceInput(e) {
    const text = String((e && e.detail && e.detail.value) || '');
    this.setData({ faceCustom: text });
    this.applyCustomFace(text);
  },

  applyCustomFace(text) {
    const cents = parseYuanToCents(text);
    if (cents === null) { this.setData({ faceCents: 0, faceText: '' }); this.refreshTotals(); return; }
    this.setData({ faceCents: cents, faceText: fmtCents(cents) });
    this.refreshTotals();
  },

  onPickFrom(e) {
    const value = String((e && e.detail && e.detail.value) || '');
    if (!value) return;
    const iso = dayStartIso(value);
    if (!iso) return;
    this.validFromIso = iso;
    this.setData({ validFromText: value });
    this.refreshIssueState();
  },

  onPickEnd(e) {
    const value = String((e && e.detail && e.detail.value) || '');
    if (!value) return;
    const iso = exclusiveIso(value);
    if (!iso) return;
    this.validUntilIso = iso;
    this.setData({ validEndText: value });
    this.refreshIssueState();
  },

  async onSubmit() {
    if (this.data.submitting || this.data.forbidden) return;
    this.refreshIssueState();
    if (!this.data.canIssue) {
      wx.showToast({ title: this.data.issueBlockedReason || '当前条件不可发放，请核对', icon: 'none' });
      return;
    }
    const face = Number(this.data.faceCents) || 0;
    if (face <= 0) { wx.showToast({ title: '请填写正确的面额', icon: 'none' }); return; }
    const count = this.targetCount();
    if (count <= 0) { wx.showToast({ title: this.data.selectAllMode ? '当前筛选没有客户' : '请先选择客户', icon: 'none' }); return; }
    if (!this.validFromIso || !this.validUntilIso || !(Date.parse(this.validFromIso) < Date.parse(this.validUntilIso))) {
      wx.showToast({ title: '请检查有效期', icon: 'none' }); return;
    }
    const span = '¥' + this.data.faceText + ' × ' + count + ' 人 = 总票面 ¥' + this.data.totalFaceText;
    const modal = await wx.showModal({
      title: '确认发放代金券',
      content: span + '\n有效期：' + this.data.validFromText + ' 至 ' + this.data.validEndText + '（含）\n发放后不可撤回，请核对范围。',
      confirmText: '确认发放',
    });
    if (!modal.confirm) return;
    if (!this._issueReqId) this._issueReqId = newReqId();
    const payload = {
      action: 'issue', schemaVersion: 2,
      contextToken: this.contextToken(),
      faceValueCents: face,
      validFrom: this.validFromIso,
      validUntilExclusive: this.validUntilIso,
      clientRequestId: this._issueReqId,
    };
    this.setData({ submitting: true });
    this.refreshIssueState();
    try {
      const res = this.data.selectAllMode && this._selection
        ? await call('coupon', {
          action: 'issue', schemaVersion: 2, contextToken: this.contextToken(),
          faceValueCents: face, validFrom: this.validFromIso, validUntilExclusive: this.validUntilIso,
          clientRequestId: this._issueReqId, selectionId: this._selection.selectionId,
        })
        : await call('coupon', {
          action: 'issue', schemaVersion: 2, contextToken: this.contextToken(),
          faceValueCents: face, validFrom: this.validFromIso, validUntilExclusive: this.validUntilIso,
          clientRequestId: this._issueReqId, customerIds: Object.keys(this.data.selected),
        });
      if (!res) throw new Error('空响应');
      if (typeof res.jobId !== 'string' || !res.jobId) throw new Error('发放结果格式异常，请到结果页刷新');
      cache.markDirty('coupons');
      this._issueReqId = '';
      this.setData({
        mode: 'result',
        jobId: res.jobId,
        job: this.decorateJob(res),
        retryNote: '',
      });
    } catch (err) {
      wx.showToast({ title: issueErrorText(err && err.code), icon: 'none' });
    } finally {
      this.setData({ submitting: false });
      this.refreshIssueState();
    }
  },

  async loadStatus(refresh) {
    if (!this.data.jobId) return;
    const ticket = session.capture();
    this._statusSeq = (this._statusSeq || 0) + 1;
    const seq = this._statusSeq;
    if (refresh) this.setData({ failed: false });
    try {
      const res = await call('coupon', {
        action: 'issueStatus', schemaVersion: 2,
        contextToken: this.contextToken(), jobId: this.data.jobId,
      });
      if (!session.alive(this, ticket) || seq !== this._statusSeq) return;
      if (!res || typeof res.jobId !== 'string') throw new Error('任务状态格式异常，请重试');
      this.setData({ job: this.decorateJob(res), failed: false });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._statusSeq) return;
      this.setData({ failed: true, errorMessage: '发放结果暂时无法读取，请重试' });
    }
  },

  onRefreshStatus() { return this.loadStatus(true); },

  decorateJob(res) {
    const succeeded = Number(res.succeeded) || 0;
    const failed = Number(res.failed) || 0;
    const pending = Number(res.pending) || 0;
    const errorItems = Array.isArray(res.errors) ? res.errors : [];
    const failedIds = errorItems.map(function (item) { return String((item && item.customerId) || ''); })
      .filter(function (id) { return !!id; })
      .filter(function (id, idx, arr) { return arr.indexOf(id) === idx; });
    let headline = '';
    if (succeeded > 0 && failed === 0 && pending === 0) headline = '全部发放成功';
    else if (succeeded > 0) headline = '部分发放成功，请处理失败对象';
    else headline = '本次没有成功发放，请查看失败原因';
    if (pending > 0) headline = succeeded > 0 ? '发放进行中（部分已成功）' : '发放处理中，请稍后刷新';
    return {
      jobId: String(res.jobId),
      state: String(res.state || ''),
      succeeded: succeeded,
      failed: failed,
      pending: pending,
      headline: headline,
      errors: errorItems.slice(0, 20).map(function (item) {
        return {
          customerId: String((item && item.customerId) || ''),
          errorText: issueErrorText(String((item && item.code) || '')),
        };
      }),
      errorsTruncated: res.errorsTruncated === true,
      couponCount: Number(res.couponCount) || 0,
      hasErrors: errorItems.length > 0,
      hasFailedIds: failedIds.length > 0,
      failedIds: failedIds,
    };
  },

  async onRetryFailed() {
    const job = this.data.job;
    if (!job || this.data.retrying || !job.failedIds.length) return;
    const modal = await wx.showModal({
      title: '重试失败对象',
      content: '仅对 ' + job.failedIds.length + ' 个失败客户重新发放，不重发已成功对象。',
      confirmText: '重试',
    });
    if (!modal.confirm) return;
    const payload = {
      action: 'issue', schemaVersion: 2,
      contextToken: this.contextToken(),
      faceValueCents: Number(this.data.faceCents) || 0,
      validFrom: this.validFromIso,
      validUntilExclusive: this.validUntilIso,
      customerIds: job.failedIds,
      clientRequestId: newReqId(),
    };
    if (!(payload.faceValueCents > 0)) { wx.showToast({ title: '面额缺失，请重新发起', icon: 'none' }); return; }
    this.setData({ retrying: true });
    try {
      const res = await call('coupon', payload);
      if (!res || typeof res.jobId !== 'string') throw new Error('重试结果格式异常');
      this.setData({
        mode: 'result',
        jobId: res.jobId,
        job: this.decorateJob(res),
        retryNote: '已仅重试失败对象 ' + job.failedIds.length + ' 人（新批次 ' + String(res.batchId || res.jobId) + '）',
      });
    } catch (err) {
      wx.showToast({ title: '本次重试未完成，请稍后刷新结果', icon: 'none' });
    } finally {
      this.setData({ retrying: false });
    }
  },

  onBackToIssue() {
    this.setData({ mode: 'issue', selected: {}, selectAllMode: false, selectAllCount: 0, retryNote: '' });
    this.refreshTotals();
    return this.loadList(true);
  },
});
