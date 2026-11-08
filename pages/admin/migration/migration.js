'use strict';

const theme = require('../../../utils/jade-theme');
const session = require('../../../utils/session-state');
const { call } = require('../../../utils/cloud');

function matchQuery(row, query) {
  if (!query) return true;
  const q = String(query).trim().toLowerCase();
  if (!q) return true;
  return [row.displayName, row.phoneMasked, row.role, row.tenantId, row.accountId]
    .some(function (value) { return String(value || '').toLowerCase().indexOf(q) !== -1; });
}

Page({
  data: {
    nightClass: '',
    loading: true,
    errorMessage: '',
    busy: false,
    query: '',
    legacy: [],
    accounts: [],
    visibleLegacy: [],
    visibleAccounts: [],
    selectedLegacy: null,
    selectedAccount: null,
    counts: null,
    lastResult: null,
  },

  onLoad() {
    this.setData({ nightClass: theme.pageClass(session.themeOf()) });
    return this.load();
  },

  onUnload() {
    this._unloaded = true;
  },

  async load() {
    this.setData({ loading: true, errorMessage: '' });
    try {
      await session.ensureContext();
      const token = session.authState().contextToken;
      if (!token) throw new Error('请先登录老板账号');
      const data = await call('migrationAdmin', {
        action: 'list',
        schemaVersion: 2,
        contextToken: token,
      });
      if (this._unloaded) return;
      const legacy = Array.isArray(data.legacy) ? data.legacy : [];
      const accounts = Array.isArray(data.accounts) ? data.accounts : [];
      this.setData({
        loading: false,
        legacy: legacy,
        accounts: accounts,
        visibleLegacy: legacy.filter(function (row) { return !row.mapped && !row.deleted; }),
        visibleAccounts: accounts.filter(function (row) { return !row.mapped; }),
        counts: data.counts || null,
      });
    } catch (err) {
      if (!this._unloaded) {
        this.setData({
          loading: false,
          errorMessage: err.message || '迁移数据读取失败，请重试',
        });
      }
    }
  },

  onRetry() {
    return this.load();
  },

  onQueryInput(e) {
    const query = String(e.detail && e.detail.value || '');
    this.setData({
      query: query,
      visibleLegacy: this.data.legacy.filter(function (row) {
        return !row.mapped && !row.deleted && matchQuery(row, query);
      }),
      visibleAccounts: this.data.accounts.filter(function (row) {
        return !row.mapped && matchQuery(row, query);
      }),
    });
  },

  onSelectLegacy(e) {
    const id = String(e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id || '');
    const row = this.data.legacy.find(function (item) { return item.legacyUserId === id; }) || null;
    this.setData({ selectedLegacy: row, lastResult: null });
  },

  onSelectAccount(e) {
    const id = String(e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id || '');
    const row = this.data.accounts.find(function (item) { return item.accountId === id; }) || null;
    this.setData({ selectedAccount: row, lastResult: null });
  },

  async onBind() {
    if (this.data.busy) return;
    const legacy = this.data.selectedLegacy;
    const account = this.data.selectedAccount;
    if (!legacy || !account) {
      this.setData({ errorMessage: '请分别选择一个未映射旧客户和一个未映射新账号' });
      return;
    }
    const token = session.authState().contextToken;
    if (!token) {
      this.setData({ errorMessage: '登录已失效，请重新登录' });
      return;
    }
    this.setData({ busy: true, errorMessage: '', lastResult: null });
    try {
      const result = await call('migrationAdmin', {
        action: 'bindLegacy',
        schemaVersion: 2,
        contextToken: token,
        legacyUserId: legacy.legacyUserId,
        newAccountId: account.accountId,
        expectedUserVersion: legacy.version,
        expectedAccountVersion: account.version,
        clientRequestId: session.requestId(),
      });
      if (this._unloaded) return;
      this.setData({ busy: false, lastResult: result, selectedLegacy: null, selectedAccount: null });
      await this.load();
    } catch (err) {
      if (!this._unloaded) {
        this.setData({ busy: false, errorMessage: err.message || '绑定失败，请重新读取后重试' });
      }
    }
  },
});
