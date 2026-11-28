/**
 * P-assign · 分配业务员（JADE-V2-A03）。
 *
 * 选客户（显式 id 集）→ 有效业务员 → 确认（assignSales 200/块）→ assignmentStatus 轮询（jobId 签名复核）。
 * 转交后果按服务端执行：旧业务员下一请求失权、新业务员可见当前代理全历史；失败分项由 itemsErrors 展示。
 * 筛选快照与显式名单严格互斥；未知写只允许原键原载荷手动重试，失效后保留核对阻断。
 */
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');
const CONFIG = require('../../../utils/config');
const { landingUrl } = require('../../../utils/nav');
const feedback = require('../../../components/jade-feedback/feedback-mixin');

const HANDOFF_ROUTE = '/pages/admin/customer-assign/customer-assign#selection';
const PENDING_ROUTE = '/pages/admin/customer-assign/customer-assign#pending';

function auth() { const g = getApp().globalData; return (g && g.auth) || {}; }
function toLogin() {
  const g = getApp().globalData;
  if (g.auth) { g.auth.contextToken = ''; g.auth.sessionToken = ''; }
  wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
}
function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('req' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function stableDigest(customerIds, salesMemberId, selectionId) {
  const text = selectionId ? JSON.stringify({ selectionId: selectionId, salesMemberId: String(salesMemberId || '') }) : JSON.stringify({
    customerIds: customerIds.slice().sort(),
    salesMemberId: String(salesMemberId || ''),
  });
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function managerAllowed() {
  const identity = session.currentIdentity();
  return !!identity && (identity.role === CONFIG.ROLE.ADMIN || identity.role === CONFIG.ROLE.FINANCE);
}
function validSnapshot(value, allowExpired) {
  return typeof value.selectionId === 'string' && !!value.selectionId.trim() &&
    Number.isInteger(value.count) && value.count > 0 && typeof value.expiresAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value.expiresAt) &&
    Number.isFinite(Date.parse(value.expiresAt)) && Number.isFinite(Date.parse(value.expiresAt.slice(0, 19) + 'Z')) &&
    new Date(value.expiresAt.slice(0, 19) + 'Z').toISOString().slice(0, 19) === value.expiresAt.slice(0, 19) &&
    (allowExpired || Date.parse(value.expiresAt) > Date.now());
}
// Records use actual key presence: the unused source key must be absent, even if empty.
function recordSource(value) {
  if (!value || Object.prototype.hasOwnProperty.call(value, 'customerIds') ===
      Object.prototype.hasOwnProperty.call(value, 'selectionId')) return null;
  if (Object.prototype.hasOwnProperty.call(value, 'selectionId')) {
    return validSnapshot(value, true) ? { selectionId: value.selectionId } : null;
  }
  if (!Array.isArray(value.customerIds) || !value.customerIds.length ||
      value.customerIds.some(id => typeof id !== 'string' || !id.trim())) return null;
  const ids = Array.from(new Set(value.customerIds));
  return { customerIds: ids };
}
function pageSource(data) {
  const ids = data.customerIds, token = data.selectionId;
  if (!Array.isArray(ids) || typeof token !== 'string' || (!!ids.length === !!token)) return null;
  if (token) return validSnapshot({ selectionId: token, count: data.customerCount, expiresAt: data.selectionExpiresAt }, true)
    ? { selectionId: token } : null;
  return recordSource({ customerIds: ids });
}
function digestOf(source, target) { return stableDigest(source.customerIds || [], target, source.selectionId); }

function validSales(item) {
  return !!item && item.role === 'sales' && item.isActive !== false &&
    item.syncState === 'ready' && typeof item.memberId === 'string' && item.memberId.length > 0;
}

function salesRows(items) {
  return (items || []).filter(validSales).map(function (item) {
    return { memberId: String(item.memberId), name: item.displayName || item.name || '未填名称' };
  });
}

function mergeSales(current, incoming) {
  const merged = (current || []).slice();
  (incoming || []).forEach(function (item) {
    if (!merged.some(function (row) { return row.memberId === item.memberId; })) merged.push(item);
  });
  return merged;
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    customerIds: [],
    selectionId: '', selectionExpiresAt: '', selectionInvalid: false, reconciliationRequired: false,
    customerCount: 0,
    loading: true,
    failed: false,
    errorText: '',
    forbidden: false,
    salesList: [],
    salesEmpty: false,
    salesNextCursor: null,
    salesHasMore: false,
    salesLoadingMore: false,
    salesPageError: '',
    pickedMemberId: '',
    submitting: false,
    job: null,
    jobText: '',
    done: false,
    jobActive: false,
    unknownWrite: false,
    pendingClientRequestId: '',
    pendingDigest: '',
  },

  onLoad(options) {
    const query = options || {};
    this._salesGeneration = 0;
    this._pollDelayMs = 1000;
    this._unwatch = session.watchPage(this, () => this.clearIdentity());
    if (!auth().contextToken) { toLogin(); return; }
    if (!managerAllowed()) { this.setData({ forbidden: true, loading: false }); return; }
    // An unresolved same-scope operation always wins over any newly offered selection.
    const restored = this.restorePending();
    const handoff = session.read(HANDOFF_ROUTE);
    session.clear(HANDOFF_ROUTE);
    if (!restored) {
      if (query.selection && handoff && handoff.confirmed &&
          handoff.scopeSignature === session.capture().signature && recordSource(handoff)) {
        const source = recordSource(handoff);
        this._selectionCondition = handoff.condition || null;
        this.setData({ customerIds: source.customerIds || [], selectionId: source.selectionId || '',
          customerCount: source.customerIds ? source.customerIds.length : handoff.count,
          selectionExpiresAt: handoff.expiresAt || '' });
      } else if (!query.selection) {
        let ids = [];
        if (query.customerId) ids.push(String(query.customerId));
        if (query.ids) ids = ids.concat(String(query.ids).split(','));
        ids = Array.from(new Set(ids.map(id => String(id || '').trim()).filter(Boolean)));
        this.setData({ customerIds: ids, customerCount: ids.length });
      }
    }
    if (!pageSource(this.data) && !restored) {
      this.setData({ loading: false, failed: true, errorText: '没有可用的已确认选择，请返回客户列表重新选择' }); return;
    }
    this.loadSales(null, true);
    if (restored && restored.jobId && !this.data.reconciliationRequired) {
      const ticket = session.capture();
      this.setData({ submitting: true });
      this.pollJob(restored.jobId, ticket, false).finally(() => {
        if (session.alive(this, ticket)) this.setData({ submitting: false });
      });
    }
  },

  onSessionReady() {
    if (!managerAllowed()) {
      this.setData({ forbidden: true, loading: false });
      return Promise.resolve(false);
    }
    this.setData({ forbidden: false, loading: true, failed: false, errorText: '' });
    return this.restorePending() || this.loadSales(null, true);
  },

  onUnload() {
    this._unloaded = true;
    this._salesGeneration = (Number(this._salesGeneration) || 0) + 1;
    if (this._unwatch) {
      this._unwatch();
      this._unwatch = null;
    }
  },

  clearIdentity() {
    this._salesGeneration = (Number(this._salesGeneration) || 0) + 1;
    this.setData({
      forbidden: true,
      loading: false,
      customerIds: [], selectionId: '', selectionExpiresAt: '', selectionInvalid: false, reconciliationRequired: false,
      customerCount: 0,
      salesList: [],
      salesEmpty: false,
      salesNextCursor: null,
      salesHasMore: false,
      salesLoadingMore: false,
      pickedMemberId: '',
      submitting: false,
      job: null,
      jobText: '',
      done: false,
      jobActive: false,
      unknownWrite: false,
      pendingClientRequestId: '',
      pendingDigest: '',
    });
  },

  onStateAction() {
    const identity = session.currentIdentity();
    wx.redirectTo({ url: landingUrl(identity ? identity.role : '') });
  },

  restorePending() {
    const pending = session.read(PENDING_ROUTE), ticket = session.capture();
    if (!pending || !ticket.signature || pending.scopeSignature !== ticket.signature) return null;
    const source = recordSource(pending);
    const valid = source && typeof pending.salesMemberId === 'string' && !!pending.salesMemberId &&
      typeof pending.clientRequestId === 'string' && !!pending.clientRequestId &&
      digestOf(source, pending.salesMemberId) === pending.payloadDigest;
    const hasJob = typeof pending.jobId === 'string' && !!pending.jobId;
    this._selectionCondition = pending.condition || null;
    this.setData({ customerIds: source && source.customerIds || [], selectionId: source && source.selectionId || '',
      customerCount: source && source.customerIds ? source.customerIds.length : (pending.count || 0),
      selectionExpiresAt: pending.expiresAt || '', pickedMemberId: pending.salesMemberId || '',
      pendingClientRequestId: pending.clientRequestId || '', pendingDigest: pending.payloadDigest || '',
      done: false, jobActive: hasJob, unknownWrite: !hasJob,
      jobText: hasJob ? '已恢复上次分配作业，正在查询进度。' : '上次提交结果未知，请手动重试原请求。' });
    if (!valid || pending.status === 'reconciliation' || (!hasJob && source.selectionId &&
        (!validSnapshot(pending, false) || this.periodChanged()))) {
      this.requireReconciliation(pending);
    } else if (!hasJob) {
      // write-pending may have reached the server before navigation/interruption.
      pending.status = 'unknown'; this.persistPending(pending);
    }
    return pending;
  },

  periodChanged() {
    return !!this._selectionCondition && this._selectionCondition.period !== statistics.currentPeriod('month');
  },

  requireReconciliation(pending) {
    pending.status = 'reconciliation'; pending.updatedAt = Date.now();
    this.persistPending(pending);
    this.setData({ reconciliationRequired: true, unknownWrite: true, jobActive: false,
      jobText: '上次分配结果未知，当前范围已失效或无法安全重试。已保留原请求，须核对原结果；本会话暂停新的分配。' });
  },

  persistPending(pending) {
    session.write(PENDING_ROUTE, pending);
  },

  clearPending() {
    session.clear(PENDING_ROUTE);
    this.setData({ pendingClientRequestId: '', pendingDigest: '' });
  },

  async loadSales(cursor, reset) {
    const isReset = reset === true;
    if (!isReset && this.data.salesLoadingMore) return;
    const generation = isReset
      ? (Number(this._salesGeneration) || 0) + 1
      : (Number(this._salesGeneration) || 1);
    if (isReset) this._salesGeneration = generation;
    if (isReset) {
      this.setData({
        loading: true, failed: false, errorText: '',
        salesList: [], salesEmpty: false, salesNextCursor: null, salesHasMore: false,
        salesLoadingMore: false, salesPageError: '',
      });
    } else {
      this.setData({ salesLoadingMore: true, salesPageError: '' });
    }
    const ticket = session.capture();
    try {
      const data = await call('userList', {
        action: 'employeesV2', schemaVersion: 2, contextToken: auth().contextToken, limit: 50,
        cursor: cursor === null ? undefined : cursor,
      });
      if (!session.alive(this, ticket) || generation !== this._salesGeneration) return;
      const sales = mergeSales(isReset ? [] : this.data.salesList, salesRows(data && data.items));
      const nextCursor = (data && data.nextCursor) || null;
      this.setData({
        loading: false,
        failed: false,
        salesList: sales,
        salesEmpty: sales.length === 0 && !nextCursor,
        salesNextCursor: nextCursor,
        salesHasMore: !!nextCursor,
        salesLoadingMore: false,
        salesPageError: '',
      });
    } catch (err) {
      if (!session.alive(this, ticket) || generation !== this._salesGeneration) return;
      const code = statistics.codeOf(err);
      if (code === 'FORBIDDEN' || code === 'UNAUTHENTICATED') {
        this.setData({ forbidden: true, loading: false, salesLoadingMore: false });
        return;
      }
      if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
      if (isReset) {
        this.setData({ loading: false, failed: true, errorText: statistics.messageOf(err), salesLoadingMore: false });
      } else {
        this.setData({
          loading: false,
          salesLoadingMore: false,
          salesPageError: statistics.messageOf(err),
        });
      }
    }
  },

  onRetry() { this.loadSales(null, true); },
  onLoadMoreSales() {
    if (!this.data.salesHasMore || this.data.salesLoadingMore || this.data.submitting) return;
    return this.loadSales(this.data.salesNextCursor, false);
  },
  onRetrySalesPage() {
    if (!this.data.salesNextCursor || this.data.salesLoadingMore) return;
    return this.loadSales(this.data.salesNextCursor, false);
  },
  onPick(e) {
    if (this.data.submitting || this.data.done || this.data.jobActive || this.data.unknownWrite || this.data.reconciliationRequired) return;
    const memberId = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id) || '');
    if (!this.data.salesList.some(function (item) { return item.memberId === memberId; })) return;
    this.setData({ pickedMemberId: memberId });
  },

  async onConfirm() {
    if (this.data.submitting || this.data.done || this.data.forbidden || !managerAllowed()) return;
    if (this.data.jobActive) return this.onContinueJob();
    if (this.data.reconciliationRequired || this.data.selectionInvalid) return;
    const source = pageSource(this.data);
    if (!source) { this.jadeToast('选择来源无效，请返回列表重新选择', 'error'); return; }
    const oldPending = session.read(PENDING_ROUTE);
    const sameScope = oldPending && oldPending.scopeSignature === session.capture().signature;
    if (sameScope && oldPending.jobId) { this.restorePending(); return this.onContinueJob(); }
    if (sameScope && !this.data.unknownWrite) { this.restorePending(); return; }
    const unknownBefore = !!this.data.unknownWrite;
    if (source.selectionId && (!validSnapshot({ selectionId: source.selectionId,
        count: this.data.customerCount, expiresAt: this.data.selectionExpiresAt }, false) || this.periodChanged())) {
      if (unknownBefore && sameScope) this.requireReconciliation(oldPending);
      else this.invalidateSource('范围已到期或月份已变化，请返回列表重新获取并确认');
      return;
    }
    if (!this.data.pickedMemberId) { this.jadeToast('先选择业务员', 'error'); return; }
    // Unknown retries use the frozen target even when it is outside the currently loaded employee page.
    if (!unknownBefore && !this.data.salesList.some(item => item.memberId === this.data.pickedMemberId)) {
      this.jadeToast('请选择当前列表中的有效业务员', 'error'); return;
    }
    const ticket = session.capture();
    if (!ticket.signature) return;
    const digest = digestOf(source, this.data.pickedMemberId);
    if (unknownBefore && (!sameScope || !oldPending.clientRequestId || !recordSource(oldPending) ||
        oldPending.payloadDigest !== digest || digestOf(recordSource(oldPending), oldPending.salesMemberId) !== digest ||
        oldPending.salesMemberId !== this.data.pickedMemberId || this.data.pendingClientRequestId !== oldPending.clientRequestId)) {
      this.jadeToast('结果未知，只能手动重试原业务员、原来源和原请求键', 'error'); return;
    }
    const clientRequestId = unknownBefore ? oldPending.clientRequestId : newReqId();
    const requestSource = unknownBefore ? recordSource(oldPending) : source;
    const pending = unknownBefore ? Object.assign({}, oldPending) : Object.assign({
      scopeSignature: ticket.signature, clientRequestId: clientRequestId,
      salesMemberId: this.data.pickedMemberId, payloadDigest: digest,
      count: this.data.customerCount, expiresAt: this.data.selectionExpiresAt,
      condition: this._selectionCondition || null, jobId: '', issuedAt: Date.now(),
    }, source);
    pending.status = 'write-pending'; pending.updatedAt = Date.now();
    this.persistPending(pending);
    this.setData({ submitting: true, jobText: '', pendingClientRequestId: clientRequestId,
      pendingDigest: digest, unknownWrite: false, jobActive: false });
    try {
      const res = await call('userList', Object.assign({ action: 'assignSales', schemaVersion: 2,
        contextToken: auth().contextToken, salesMemberId: pending.salesMemberId, clientRequestId: clientRequestId }, requestSource));
      if (!session.alive(this, ticket)) return;
      if (!res || typeof res.jobId !== 'string' || !res.jobId) {
        this.markUnknown(pending); return;
      }
      pending.jobId = res.jobId; pending.status = 'pending'; pending.updatedAt = Date.now();
      this.persistPending(pending);
      this.setData({ jobActive: true, unknownWrite: false });
      await this.pollJob(res.jobId, ticket);
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      const unknown = !code || ['NETWORK_ERROR', 'RETRYABLE', 'SESSION_UNKNOWN', 'CONTEXT_EXPIRED'].indexOf(code) !== -1;
      if (unknownBefore && !unknown) {
        // A retry rejection cannot establish whether the earlier request wrote.
        this.requireReconciliation(pending);
      } else if (unknown) this.markUnknown(pending);
      else {
        this.clearPending();
        this.setData({ unknownWrite: false, jobActive: false });
        if (code === 'SELECTION_INVALID' || code === 'SELECTION_STALE') this.invalidateSource('选择范围已失效，请返回列表重新获取并确认');
      }
      if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
      this.jadeToast(statistics.messageOf(err), 'error');
    } finally {
      if (session.alive(this, ticket)) this.setData({ submitting: false });
    }
  },

  invalidateSource(message) {
    const route = '/pages/admin/customer-list/customer-list';
    const saved = session.read(route);
    if (this.data.selectionId && saved && saved.selection && saved.selection.selectionId === this.data.selectionId) {
      saved.selection = Object.assign({}, saved.selection, { selectionId: '', count: 0, expiresAt: '',
        confirmed: false, invalidatedSourceId: this.data.selectionId });
      session.write(route, saved);
    }
    this.setData({ selectionId: '', customerIds: [], customerCount: 0, selectionInvalid: true, jobText: message });
  },

  markUnknown(pending) {
    pending.status = 'unknown'; pending.updatedAt = Date.now(); this.persistPending(pending);
    this.setData({ unknownWrite: true, jobActive: false,
      jobText: '提交结果未知，请手动重试原请求；不会自动重复分配。' });
  },

  onContinueJob() {
    if (this.data.submitting || this.data.forbidden || !managerAllowed() || !this.data.jobActive) return Promise.resolve();
    const pending = session.read(PENDING_ROUTE);
    if (!pending || !pending.jobId) return Promise.resolve();
    const ticket = session.capture();
    this.setData({ submitting: true, jobText: '正在查询分配进度…' });
    return this.pollJob(pending.jobId, ticket, true).finally(() => {
      if (session.alive(this, ticket)) this.setData({ submitting: false });
    });
  },

  async pollJob(jobId, ticket, manual) {
    try {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const data = await call('userList', {
          action: 'assignmentStatus', schemaVersion: 2, contextToken: auth().contextToken, jobId: jobId,
        });
        if (!session.alive(this, ticket)) return;
        const succeeded = Number(data && data.succeeded) || 0;
        const failed = Number(data && data.failed) || 0;
        const pendingCount = Number(data && data.pending) || 0;
        this.setData({
          job: data || null,
          jobText: '成功 ' + succeeded + ' · 失败 ' + failed + ' · 处理中 ' + pendingCount,
        });
        if (pendingCount === 0) {
          this.clearPending();
          this.setData({ done: true, jobActive: false, unknownWrite: false });
          this.jadeToast(failed > 0 ? '部分转交失败，见明细' : '转交完成', failed > 0 ? 'error' : 'success');
          return;
        }
        if (attempt < 9) {
          await new Promise((resolve) => setTimeout(resolve, Math.max(0, Number(this._pollDelayMs) || 0)));
          if (!session.alive(this, ticket)) return;
        }
      }
      const pending = session.read(PENDING_ROUTE);
      if (pending && pending.jobId === jobId) {
        pending.status = 'pending';
        pending.updatedAt = Date.now();
        this.persistPending(pending);
      }
      this.setData({
        jobActive: true,
        unknownWrite: false,
        jobText: '仍在处理中，可继续查询进度；不会重复发起分配。',
      });
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
      if (code === 'JOB_INVALID') {
        this.clearPending();
        this.setData({
          jobActive: false,
          unknownWrite: false,
          done: false,
          job: null,
          jobText: '原分配作业已失效，请重新发起分配。',
        });
        return;
      }
      this.setData({
        jobActive: true,
        jobText: (manual ? '查询仍未完成，可稍后继续查询。' : '进度读取失败，可手动继续查询。'),
      });
      this.jadeToast(statistics.messageOf(err), 'error');
    }
  },
}));
