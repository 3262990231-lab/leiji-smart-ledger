/**
 * P-unit-settings · 默认申报单位（JADE-V2-A07）。
 *
 * 角色：finance,admin（owner 身份或 user/finance）；其他身份无权限态、零数据请求。
 * 区域：当前代理→元/升→历史不变说明→保存。
 *   · 接口：tenantSettings.get/update（version CAS；defaultRequestUnit ∈ yuan/litre）；
 *   · get 返回 null＝尚未设置（按元执行；显示层不把 null 当 0）；首次保存从 version=0 起；
 *   · 保存只影响未来默认申报；历史订单按原单位解释，不按当前默认重解、不做单价换算（UNT-02）；
 *   · VERSION_CONFLICT：保留说明并提供刷新重读版本；FORBIDDEN：显示无权限说明；
 *   · 身份/租户变化清空旧数据，迟到响应不回写（AUTH-03）。
 */
const { call } = require('../../../utils/cloud');
const CONFIG = require('../../../utils/config');
const { roleOf } = require('../../../utils/nav');
const session = require('../../../utils/session-state');

function authBox() {
  const g = getApp().globalData;
  if (!g.auth) {
    g.auth = { sessionToken: '', contextToken: '', contextVersion: 0, accountId: '', accountRef: '', identity: '', identities: [], expiresAt: 0 };
  }
  return g.auth;
}

function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('req' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function nightClassOf() { return session.themeOf() ? 'jade--night' : ''; }

function unitLabelOf(value) { return value === 'litre' ? '升' : '元'; }

/** 选项行由 JS 派生布尔（避免把字符串字面量写进 class）；选中态只驱动既有的 --on 类。 */
function unitRowsOf(unit) {
  return [
    { value: 'yuan', label: '按元', hint: '新申报默认填金额（元）', aria: '按元申报', on: unit !== 'litre' },
    { value: 'litre', label: '按升', hint: '新申报默认填油量（升）', aria: '按升申报', on: unit === 'litre' },
  ];
}

Page({
  data: {
    nightClass: '',
    forbidden: false,
    loading: true,
    loadError: '',
    tenantName: '',
    unit: 'yuan',
    unitRows: unitRowsOf('yuan'),
    storedUnit: null,
    configured: false,
    saving: false,
    saveError: '',
    savedText: '',
  },

  onLoad() {
    this._unwatch = session.watchPage(this, () => {
      this.setData({
        forbidden: false, loading: true, loadError: '', tenantName: '', unit: 'yuan',
        unitRows: unitRowsOf('yuan'),
        storedUnit: null, configured: false, saving: false, saveError: '', savedText: '',
      });
      if (this.guard()) this.loadSettings();
    });
    this.setData({ nightClass: nightClassOf() });
    if (!this.guard()) return;
    this.loadSettings();
  },

  onShow() { this.setData({ nightClass: nightClassOf() }); },

  onUnload() { this._unloaded = true; if (this._unwatch) this._unwatch(); },

  /** 仅 finance/admin 可进；非 manager 深链直接无权限态且不发数据请求。 */
  guard() {
    const role = roleOf('');
    const isManager = role === CONFIG.ROLE.FINANCE || role === CONFIG.ROLE.ADMIN;
    if (isManager) return true;
    this.setData({ forbidden: true, loading: false, loadError: '' });
    return false;
  },

  async loadSettings() {
    if (!this.guard()) return;
    const auth = authBox();
    if (!auth.contextToken) {
      this.setData({ loading: false, loadError: '尚未登录，请先登录' });
      return;
    }
    const ticket = session.capture();
    this.setData({ loading: true, loadError: '', saveError: '', savedText: '' });
    try {
      const data = await call('tenantSettings', { action: 'get', schemaVersion: 2, contextToken: auth.contextToken });
      if (!session.alive(this, ticket) || this._unloaded) return;
      const stored = data && (data.defaultRequestUnit === 'yuan' || data.defaultRequestUnit === 'litre')
        ? data.defaultRequestUnit : null;
      this._version = Number(data && data.version) >= 0 ? Number(data.version) : 0;
      const g = getApp().globalData;
      const tenantName = session.usableAgentName(data && data.tenantDisplayName, data && data.publicAgentCode) ||
        session.usableAgentName(g && g.attribution && g.attribution.tenantName, g && g.attribution && g.attribution.publicAgentCode) ||
        session.agentName();
      this.setData({
        loading: false, storedUnit: stored, unit: stored || 'yuan', unitRows: unitRowsOf(stored || 'yuan'),
        configured: stored !== null, tenantName: tenantName,
      });
    } catch (err) {
      if (!session.alive(this, ticket) || this._unloaded) return;
      if (err.code === 'CONTEXT_EXPIRED' || err.code === 'UNAUTHORIZED') {
        wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
        return;
      }
      this.setData({ loading: false, loadError: err.message || '读取设置失败' });
    }
  },

  onPickUnit(e) {
    if (this.data.saving || this.data.forbidden || this.data.loading) return;
    const value = e && e.currentTarget && e.currentTarget.dataset ? String(e.currentTarget.dataset.value || '') : '';
    if (value !== 'yuan' && value !== 'litre') return;
    this.setData({ unit: value, unitRows: unitRowsOf(value), saveError: '', savedText: '' });
  },

  async onSave() {
    if (this.data.saving || this.data.forbidden || this.data.loading) return;
    if (this.data.unit === this.data.storedUnit) {
      this.setData({ saveError: '', savedText: '当前已经是该默认单位，无需修改。' });
      return;
    }
    const auth = authBox();
    if (!auth.contextToken) {
      this.setData({ saveError: '登录状态已失效，请重新登录' });
      return;
    }
    this.setData({ saving: true, saveError: '', savedText: '' });
    const ticket = session.capture();
    try {
      const data = await call('tenantSettings', { action: 'update', schemaVersion: 2, contextToken: auth.contextToken, defaultRequestUnit: this.data.unit, version: this._version, clientRequestId: newReqId() });
      if (!session.alive(this, ticket)) return;
      this._version = Number(data && data.version) >= 0 ? Number(data.version) : this._version + 1;
      const saved = this.data.unit;
      this.setData({
        saving: false, storedUnit: saved, configured: true,
        savedText: '已保存：未来新申报默认按「' + unitLabelOf(saved) + '」；历史订单不重新解释。',
      });
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      if (err.code === 'CONTEXT_EXPIRED' || err.code === 'UNAUTHORIZED') {
        wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
        return;
      }
      let message = err.message || '保存失败，请重试';
      if (err.code === 'VERSION_CONFLICT') message = '设置已在其他设备修改，请点「刷新设置」后重试';
      if (err.code === 'FORBIDDEN') message = '当前身份无权修改默认单位。';
      this.setData({ saving: false, saveError: message });
    }
  },
});
