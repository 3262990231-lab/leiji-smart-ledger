/**
 * P-confirm：核对入账（finance/admin；待确认列表或订单详情进入）。
 * JADE-V2-A04。接口：userList.confirmRecordV2（recordId / expectedVersion / paperChecked /
 * clientRequestId）；确认＝同一原子事务内完成记录确认＋电子券核销＋券附属支出＋幂等；
 * 重复请求返回同结果；失败按服务端专用错误码反馈。
 *
 * JADE-V2.1-A02（I05）：读面改 `userList.recordDetailV2`（recordId 直取）——
 * 不再整拉 pendingRecords 找单（N36：不在前 50 条也能直达；错 ID → NOT_FOUND 明确提示）；
 * 版本/券型/券面额/纸券证据全部以服务端读面为准，缺版本时如实禁用并提示，不伪造版本。
 * 核销只在服务端事务内发生，前端无裸核销面。
 */
'use strict';

const { call } = require('../../../utils/cloud');
const { formatDateTime } = require('../../../utils/format');
const CONFIG = require('../../../utils/config');
const { roleOf, landingUrl } = require('../../../utils/nav');
const session = require('../../../utils/session-state');
const cache = require('../../../utils/cache');
const imagePreview = require('../../../utils/image-preview');

const FAIL_TEXT = {
  PAPER_NOT_CHECKED: '请先核对纸券面额与照片，并勾选「已收回原券」',
  PAPER_EVIDENCE_REQUIRED: '纸券证据缺失或无效，请回到完成页补充照片与面额',
  VERSION_CONFLICT: '记录已在其他设备处理或版本已变化，请刷新后重试',
  COUPON_UNAVAILABLE: '电子券状态不可核销，请刷新后重试',
  COUPON_OWNER_MISMATCH: '券与记录归属不一致，已停止确认',
  NOT_FOUND: '记录不存在或已不可见',
  RETRYABLE: '服务暂时不可用，请重试',
};

function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('cf' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

/** 分 → 元文本（千分位、去尾零；与完成摘要 groupMoney 同口径）。 */
function groupMoneyCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const abs = Math.abs(n);
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = String(abs % 100).padStart(2, '0').replace(/0+$/, '');
  return (n < 0 ? '−' : '') + whole + (frac ? '.' + frac : '');
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    recordId: '',
    expectedVersion: 0,
    ready: false,
    notice: '',
    forbidden: false,
    loading: true,
    readFailed: false,
    notFound: false,
    record: null,
    paperChecked: false,
    submitting: false,
    errorMessage: '',
    result: null,
  },

  onLoad(options) {
    const opt = options || {};
    const role = roleOf('');
    const isManager = role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE;
    const recordId = opt.recordId ? String(opt.recordId) : '';
    const version = Number(opt.version);
    this.setData({
      recordId: recordId,
      expectedVersion: isManager && Number.isInteger(version) && version >= 1 ? version : 0,
      forbidden: !isManager,
      loading: false,
      notice: isManager && !recordId ? '缺少记录标识，请从待确认列表或订单详情进入。' : '',
      errorMessage: isManager && !recordId ? '无法读取记录，请返回待确认列表或订单详情后重新进入。' : '',
      readFailed: false,
      notFound: false,
      ready: false,
      record: null,
    });
    if (isManager && recordId) return this.loadRecord();
  },

  onStateAction() {
    wx.redirectTo({ url: landingUrl(roleOf('') || '') });
  },

  /**
   * A02-I05/N36：**按 recordId 直取**（userList.recordDetailV2）——
   * 不整拉待确认列表找单；不在前 50 条也能准确打开；错 ID → NOT_FOUND 明确提示，不比对错客户。
   */
  async loadRecord() {
    if (this.data.forbidden || !this.data.recordId) return;
    const ticket = session.capture();
    this._seq = (this._seq || 0) + 1;
    const seq = this._seq;
    this.setData({ loading: true, errorMessage: '', readFailed: false, notFound: false, ready: false, record: null, paperChecked: false });
    try {
      const auth = (typeof getApp === 'function' && getApp().globalData && getApp().globalData.auth) || {};
      const row = await call('userList', {
        action: 'recordDetailV2', schemaVersion: 2, contextToken: auth.contextToken,
        recordId: this.data.recordId,
      });
      if (!session.alive(this, ticket) || seq !== this._seq) return;
      const raw = row || {};
      const version = raw.version === null || raw.version === undefined ? 0 : Number(raw.version);
      const kind = raw.couponType === 'electronic' || raw.couponType === 'paper' ? raw.couponType : '';
      const couponCents = Number.isFinite(Number(raw.couponAmountCents)) ? Number(raw.couponAmountCents) : null;
      const paper = raw.paperEvidence && typeof raw.paperEvidence === 'object'
        ? {
          fileIds: Array.isArray(raw.paperEvidence.fileIds) ? raw.paperEvidence.fileIds.map(String) : [],
          faceValueCents: Number(raw.paperEvidence.faceValueCents) || 0,
          remark: raw.paperEvidence.remark ? String(raw.paperEvidence.remark) : '',
        } : null;
      let couponText = '';
      if (kind === 'electronic') couponText = '电子券 · 服务端核定面额 ¥' + groupMoneyCents(couponCents || 0);
      else if (kind === 'paper') {
        couponText = '纸券 · 面额 ¥' + groupMoneyCents(paper ? paper.faceValueCents : 0) + '，人工核对并收回原券';
      }
      const actualLitres = raw.actualLitres === null || raw.actualLitres === undefined ? null : Number(raw.actualLitres);
      const receivableCents = raw.receivableAmountCents === null || raw.receivableAmountCents === undefined
        ? null : Number(raw.receivableAmountCents);
      this.setData({
        loading: false,
        readFailed: false,
        notFound: false,
        ready: version >= 1,
        expectedVersion: version >= 1 ? version : 0,
        notice: version >= 1 ? '' : '记录缺少版本信息（读面待同步），暂不能确认。',
        record: {
          // 读面没有客户名（契约如此）：核对锚点 = 订单号 + 金额拆分 + 券证据 + 版本。
          orderId: raw.orderId ? String(raw.orderId) : '',
          actualText: actualLitres === null ? '' : String(actualLitres) + ' 升',
          receivableText: Number.isInteger(receivableCents) && receivableCents >= 0
            ? '¥' + groupMoneyCents(receivableCents) : '',
          paidText: '¥' + groupMoneyCents(Math.round(Number(raw.paidAmountCents) || 0)),
          debtText: '¥' + groupMoneyCents(Math.round(Number(raw.debtAmountCents) || 0)),
          consumptionText: '¥' + groupMoneyCents(Math.round(Number(raw.consumptionCents) || 0)),
          couponKind: kind,
          couponText: couponText,
          paperFiles: paper ? paper.fileIds : [],
          paperRemark: paper ? paper.remark : '',
          recordedText: formatDateTime(raw.occurredAt),
        },
      });
    } catch (err) {
      if (!session.alive(this, ticket) || seq !== this._seq) return;
      const code = (err && err.code) || '';
      const notFound = code === 'NOT_FOUND';
      this.setData({
        loading: false,
        ready: false,
        record: null,
        readFailed: !notFound,
        notFound: notFound,
        notice: notFound ? '记录不存在或已不可见，当前对象不可用于核对入账。请返回订单页刷新。' : '',
        errorMessage: notFound ? '' : '待确认记录暂时无法读取，请手动再次读取；当前不能确认入账。',
      });
    }
  },

  onRetryLoad() {
    if (this.data.loading || this.data.forbidden || !this.data.recordId) return;
    return this.loadRecord();
  },

  onPreviewPaper(e) {
    const files = this.data.record && Array.isArray(this.data.record.paperFiles) ? this.data.record.paperFiles : [];
    const index = Math.max(0, Number(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.index) || 0);
    imagePreview.previewImages(files, index, function () {
      wx.showToast({ title: '照片暂时无法完整预览，请稍后重试', icon: 'none' });
    });
  },

  onTogglePaperChecked() {
    if (this.data.submitting || !this.data.ready) return;
    this.setData({ paperChecked: !this.data.paperChecked });
  },

  async onConfirm() {
    if (this.data.forbidden || !this.data.ready || this.data.submitting || this.data.result) return;
    if (this.data.record && this.data.record.couponKind === 'paper' && !this.data.paperChecked) {
      wx.showToast({ title: '请先勾选「已收回原券」', icon: 'none' });
      return;
    }
    if (!this._confirmReqId) this._confirmReqId = newReqId();
    const ticket = session.capture();
    this.setData({ submitting: true, errorMessage: '' });
    try {
      const auth = (typeof getApp === 'function' && getApp().globalData && getApp().globalData.auth) || {};
      const res = await call('userList', {
        action: 'confirmRecordV2',
        schemaVersion: 2,
        contextToken: auth.contextToken,
        recordId: this.data.recordId,
        expectedVersion: this.data.expectedVersion,
        paperChecked: this.data.paperChecked === true,
        clientRequestId: this._confirmReqId,
      });
      if (!session.alive(this, ticket)) return;
      if (!res || res.confirmed !== true || typeof res.recordId !== 'string') {
        throw new Error('确认结果格式异常，请刷新后重试');
      }
      ['summary', 'ledger', 'orders', 'coupons'].forEach(cache.markDirty);
      const app = typeof getApp === 'function' ? getApp() : null;
      if (app && app.globalData) app.globalData.ordersDirty = true;
      this.setData({
        submitting: false,
        result: {
          recordId: res.recordId,
          couponExpenseEntryId: res.couponExpenseEntryId ? String(res.couponExpenseEntryId) : '',
          version: Number(res.version) || 0,
        },
      });
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = (err && err.code) || '';
      this.setData({
        submitting: false,
        // 失败保留勾选状态；按服务端专用错误码给出可操作提示
        errorMessage: FAIL_TEXT[code] || (err && err.message) || '确认失败，请稍后重试',
      });
    }
  },

  onViewEntry() {
    const entryId = this.data.result && this.data.result.couponExpenseEntryId;
    if (!entryId) return;
    wx.navigateTo({
      url: '/pages/finance/ledger-detail/ledger-detail?entryId=' + encodeURIComponent(entryId),
      fail: function () {
        wx.showToast({ title: '暂无法打开关联账目', icon: 'none' });
      },
    });
  },
});
