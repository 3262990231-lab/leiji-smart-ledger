const a04Theme = require('../../../utils/jade-theme');
'use strict';
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
function roleLabel(identity, role) {
  if (identity === 'owner' || role === 'admin') return '老板';
  if (role === 'finance') return '财务';
  if (role === 'staff') return '工作人员';
  if (role === 'sales') return '业务员';
  if (identity === 'client' || role === 'client') return '客户';
  if (identity === 'user') return '用户';
  return '基础账号';
}
Page({
  refreshTheme() {
    this.setData({ nightClass: a04Theme.pageClass(session.themeOf()) });
    if (typeof this.selectAllComponents !== 'function') return;
    for (const name of ['top-nav','bottom-nav','brand-mark','jade-state','jade-dialog','jade-feedback','tap-feedback','complete-sheet','customer-trend','login-sheet','resume-notice','pull-ball']) {
      for (const component of this.selectAllComponents(name)) if (typeof component.refreshTheme === 'function') component.refreshTheme();
    }
  },

  data: { nightClass: '', loading: true, loadError: '', identityText: '', roleText: '', tenantText: '',
    isManager: false, isOwner: false, night: false, themeReadable: false, saveBusy: false, saveError: '' },
  onLoad() {
    this._version = null;
    this._unwatch = session.watchPage(this, () => { this._version = null; this._themePending = null;
      this._needsReload = true;
      this.setData({ loading: true, identityText: '', tenantText: '', roleText: '', night: !!session.themeOf(),
        nightClass: session.themeOf() ? 'jade--night' : '', themeReadable: false, saveBusy: false, saveError: '' }); });
    return this.loadContext();
  },
  onShow() { this.setData({ night: !!session.themeOf(), nightClass: session.themeOf() ? 'jade--night' : '' }); if (this._needsReload) { this._needsReload = false; return this.loadContext(); } },
  onUnload() { this._unloaded = true; if (this._unwatch) this._unwatch(); },
  async loadContext() {
    const ticket = session.capture(); this.setData({ loading: true, loadError: '' });
    try {
      await session.ensureContext();
      if (!session.alive(this, ticket)) return;
      const auth = session.authState();
      if (!auth.contextToken) throw new Error('尚未登录，请先登录');
      const data = await call('authAccount', { action: 'getContext', schemaVersion: 2, contextToken: auth.contextToken });
      if (!session.alive(this, ticket)) return;
      if (!data || data.schemaVersion !== 2) throw new Error('账号上下文不完整，请重新读取');
      const preferences = data.preferences;
      const readable = !!preferences && typeof preferences === 'object' && !Array.isArray(preferences)
        && ['dark', 'light'].includes(preferences.theme) && Number.isSafeInteger(preferences.version) && preferences.version >= 1;
      if (readable) {
        this._version = preferences.version;
        session.setTheme(preferences.theme === 'dark' ? 'night' : 'light'); this.refreshTheme();
      } else {
        this._version = null;
        session.setTheme('light'); this.refreshTheme();
      }
      const night = readable && preferences.theme === 'dark';
      this.setData({
        loading: false,
        loadError: '',
        identityText: roleLabel(data.identity, data.role),
        roleText: '',
        isManager: data.identity === 'owner' || data.role === 'finance',
        isOwner: data.identity === 'owner',
        tenantText: data.tenantDisplayName || (data.tenant && data.tenant.tenantId ? '代理名称未设置' : session.agentName()),
        themeReadable: readable,
        night,
        nightClass: night ? 'jade--night' : '',
        saveError: readable ? '' : '云端偏好暂不可用，当前仅显示默认主题；不会自动覆盖，请重新读取。',
      });
    } catch (e) { if (session.alive(this, ticket)) this.setData({ loading: false, loadError: e.message || '读取账号失败，请重试' }); }
  },
  async onRetry() { try { await session.ensureContext({ retry: true }); return this.loadContext(); }
    catch (e) { if (!this._unloaded) this.setData({ loading: false, loadError: e.message }); } },
  onRetryPreferences() { if (!this.data.saveBusy) return this.loadContext(); },
  onOpenProfile() { wx.navigateTo({ url: '/pages/common/profile/profile' }); },
  onOpenMigration() { wx.navigateTo({ url: '/pages/admin/migration/migration' }); },
  onOpenSecurity() { wx.navigateTo({ url: '/pages/account/security/security' }); },
  onOpenContact() { wx.navigateTo({ url: '/pages/common/contact/contact' }); },
  onOpenRecommend() { wx.navigateTo({ url: '/pages/common/recommend/recommend' }); },
  async onNightChange(e) {
    if (this.data.saveBusy) return;
    if (!this.data.themeReadable || !Number.isSafeInteger(this._version)) {
      this.setData({ saveError: '偏好尚未成功读取，请先重新读取；当前不会猜测版本或覆盖云端设置。' });
      return;
    }
    const next = !!(e && e.detail && e.detail.value), previous = this.data.night;
    if (next === previous) return;
    if (this._themePending && this._themePending.next !== next) { this.setData({ saveError: '上次保存结果未确认，请先核对原设置' }); return; }
    const ticket = session.capture(), a = session.authState();
    if (!a.contextToken) { this.setData({ night: previous, saveError: '请先登录后再改设置' }); return; }
    const pending = this._themePending || { next, version: this._version, key: session.requestId() };
    this._themePending = pending; this.setData({ saveBusy: true, saveError: '' });
    try {
      const result = await call('authAccount', { action: 'updatePreferences', schemaVersion: 2, contextToken: a.contextToken,
        theme: next ? 'dark' : 'light', version: pending.version, clientRequestId: pending.key });
      if (!session.alive(this, ticket)) return;
      this._version = Number(result && result.version) || pending.version + 1;
      session.setTheme(next ? 'night' : 'light'); this.refreshTheme(); this._themePending = null;
      this.setData({ night: next, nightClass: next ? 'jade--night' : '', themeReadable: true, saveBusy: false, saveError: '' });
    } catch (e) {
      if (!session.alive(this, ticket)) return;
      if (e.code === 'VERSION_CONFLICT') {
        this._themePending = null;
        await this.loadContext();
        if (!this._unloaded) this.setData({ saveBusy: false, saveError: '设置已在其他设备修改，已重新读取当前设置；如仍需修改，请再次主动操作。' });
        return;
      }
      if (!['NETWORK_ERROR', 'RETRYABLE'].includes(e.code)) this._themePending = null;
      this.setData({ night: previous, saveBusy: false, saveError: e.message || '保存失败，请重试' });
    }
  },
});
