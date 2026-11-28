'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');
const OPTIONS = [
  { value: 'user', label: '客户' },
  { value: 'staff', label: '技术人员' },
  { value: 'sales', label: '业务员' },
  { value: 'finance', label: '财务' },
];
const LABELS = { user: '客户', staff: '技术人员', sales: '业务员', finance: '财务' };

const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: { employeeRef: null, loading: true, notFound: false, failed: false, errorText: '', forbidden: false, member: null,
    roleText: '', dutyText: '', isAdmin: false, isManagerRole: false, canOperate: false, canChangeRole: false, canSetActive: false,
    operateHint: '', roleHint: '', activeHint: '', roleOptions: OPTIONS, roleSheetShow: false, roleSheetPick: '', operating: false },
  onLoad(options) {
    const current = session.currentIdentity(), role = current && current.role;
    this.setData({ isAdmin: role === 'admin', isManagerRole: role === 'admin' || role === 'finance' });
    this._unwatch = session.watchPage(this, () => this.setData({ member: null, canOperate: false, canChangeRole: false, canSetActive: false, forbidden: true, operating: false, roleSheetShow: false }));
    if (!this.data.isManagerRole) { this.setData({ forbidden: true, loading: false }); return; }
    let ref;
    try { ref = JSON.parse(options && options.employeeRef || 'null'); }
    catch (e) { try { ref = JSON.parse(decodeURIComponent(options.employeeRef)); } catch (ignored) {} }
    if (!ref || !['member', 'legacy'].includes(ref.kind) || typeof ref.id !== 'string' || !ref.id || Object.keys(ref).some(k => !['kind', 'id'].includes(k))) { this.setData({ loading: false, notFound: true }); return; }
    this.setData({ employeeRef: ref }); return this.loadAll();
  },
  onSessionReady() {
    const current = session.currentIdentity(), role = current && current.role;
    const isManagerRole = role === 'admin' || role === 'finance';
    this.setData({ isAdmin: role === 'admin', isManagerRole, forbidden: !isManagerRole, loading: isManagerRole });
    if (!isManagerRole || !this.data.employeeRef) return Promise.resolve(false);
    return this.loadAll();
  },
  onUnload() { this._unloaded = true; if (this._unwatch) this._unwatch(); },
  onBackToCustomers() { wx.navigateBack({ delta: 1 }); },
  onStateAction() { this.onBackToCustomers(); },
  async loadAll() {
    const ticket = session.capture(); this.setData({ loading: true, failed: false, errorText: '' });
    try {
      const row = await call('userList', { action: 'employeeDetailV2', schemaVersion: 2,
        contextToken: session.authState().contextToken, employeeRef: this.data.employeeRef });
      if (!session.alive(this, ticket)) return;
      if (!row || !row.capabilities || !Number.isSafeInteger(row.version)) throw new Error('员工能力或版本缺失');
      const canChangeRole = row.capabilities.canChangeRole === true && this.data.isAdmin && row.syncState === 'ready';
      const canSetActive = row.capabilities.canSetActive === true && row.syncState === 'ready';
      const self = !!row.memberId && row.memberId === (session.authState().tenant || {}).memberId;
      const syncHint = '成员信息待同步，暂不能修改';
      const roleHint = row.syncState !== 'ready' ? syncHint : !this.data.isAdmin ? '仅老板可修改岗位' : self ? '不能修改自己的成员岗位' : '当前成员岗位不可修改';
      const activeHint = row.syncState !== 'ready' ? syncHint : self ? '不能停用自己' : '当前身份不能启停该成员';
      this.setData({ member: row, loading: false, notFound: false, roleText: LABELS[row.role] || '', dutyText: '本代理经营成员；不改变独立老板资格。',
        canChangeRole, canSetActive, canOperate: canChangeRole || canSetActive,
        roleHint, activeHint, operateHint: row.syncState !== 'ready' ? syncHint : '操作仅影响本代理成员资格，不封禁平台账号。' });
    } catch (e) {
      if (!session.alive(this, ticket)) return;
      this.setData({ loading: false, failed: e.code !== 'NOT_FOUND', notFound: e.code === 'NOT_FOUND', errorText: e.message || '员工读取失败，请重试' });
    }
  },
  onRetry() { return this.loadAll(); },
  onOpenRoleSheet() {
    if (this.data.loading || !this.data.canChangeRole || this.data.operating || this._activeDialog) return;
    this.setData({ roleSheetShow: true, roleSheetPick: this.data.member.role });
  },
  onRolePick(e) { if (!this.data.operating) this.setData({ roleSheetPick: e.currentTarget.dataset.value }); },
  onRoleSheetClose() { if (!this.data.operating) this.setData({ roleSheetShow: false }); },
  noop() {},
  async operate(action, patch) {
    if (this.data.operating || !this.data.member || !this.data.member.memberId) return;
    const ticket = session.capture(), member = this.data.member;
    const signature = JSON.stringify({ action, patch, version: member.version });
    if (this._operation && this._operation.signature !== signature) { this.jadeToast('请先核对上次操作结果', 'error'); return; }
    this._operation = this._operation || { signature, key: session.requestId() };
    this.setData({ operating: true });
    this.jadeLoading(action === 'setEmployeeRoleV2' ? '保存中' : '处理中');
    try {
      const result = await call('userList', Object.assign({ action, schemaVersion: 2, contextToken: session.authState().contextToken,
        targetMemberId: member.memberId, expectedVersion: member.version, clientRequestId: this._operation.key }, patch));
      if (!session.alive(this, ticket)) return;
      this._operation = null; getApp().globalData.employeeScopeDirty = true;
      this.setData({ roleSheetShow: false });
      if (action === 'setEmployeeRoleV2' && patch.newRole === 'user') {
        this.jadeToast('已改为客户', 'success');
        wx.redirectTo({ url: '/pages/admin/customer-list/customer-list' });
        return result;
      }
      this.jadeToast('已保存', 'success');
      await this.loadAll();
      return result;
    } catch (e) {
      if (session.alive(this, ticket)) {
        if (e.code && !['NETWORK_ERROR', 'RETRYABLE'].includes(e.code)) this._operation = null;
        this.setData({ errorText: e.code === 'VERSION_CONFLICT' ? '成员信息已有变化，请重新读取后核对；本次选择已保留' : e.message || '保存失败，请重试' });
        this.jadeToast(e.code === 'MEMBERSHIP_SYNC_REQUIRED' ? '待同步，请联系管理员处理' : this.data.errorText, 'error');
      }
    } finally {
      if (session.alive(this, ticket)) {
        this.jadeLoadingHide();
        this.setData({ operating: false });
      }
    }
  },
  onRoleSave() {
    if (!this.data.canChangeRole || !OPTIONS.some(x => x.value === this.data.roleSheetPick)) return;
    return this.operate('setEmployeeRoleV2', { newRole: this.data.roleSheetPick });
  },
  async onToggleActive() {
    if (this.data.loading || !this.data.canSetActive || this.data.operating || this._activeDialog) return;
    this._activeDialog = true;
    const ticket = session.capture(), active = this.data.member.isActive === false;
    try {
      const answer = await this.openDialog({ title: active ? '启用该成员？' : '停用该成员？', subject: this.data.member.displayName || '该成员', danger: !active,
        message: '仅改变本代理成员资格，不封禁平台账号或删除独立老板资格。', confirmText: '确认', cancelText: '取消' });
      if (!answer.confirm || !session.alive(this, ticket) || !this.data.canSetActive) return;
      return await this.operate('setEmployeeActiveV2', { isActive: active });
    } finally { this._activeDialog = false; }
  },
})));
