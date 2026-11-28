/**
 * ⚠️ **第 23 轮起废弃（需求方 2026-10-02：代理码取代门店码）** ——
 *   · 本页**已从 `app.json` 摘掉、无任何入口**（同 `pages/workbench` / `pages/staff/schedule` 的处理：
 *     文件保留、不挂入口、不删未点名的东西）；
 *   · 注册流程不再跳这里（第 23 轮：没有码就按默认代理，不做选店）；
 *   · 依赖的 `login.listStores` / `login.pickStore` 后端仍在（未删），但页面层不再调用。
 *
 * 第 22 轮 B22-4.4：**选店页**（一租户一码模式）。
 *
 * 什么时候会进来：注册时只扫到"一租户一码"（`s` 为空）或没有落店 —— 注册完先选店再进加油页。
 * 数据只走 `login.listStores`（服务端只回**同租户**的启用门店）/`login.pickStore`（只认本租户门店）。
 * 门店为空时不留白屏：直接回加油页并给一句提示（门店归属之后可由管理员在用户列表改）。
 */

const { call, toastError } = require('../../../utils/cloud');
const CONFIG = require('../../../utils/config');

Page({
  data: {
    loading: true,
    list: [],
    tenantText: '',
    submitting: false,
  },

  onLoad() {
    this.loadStores();
  },

  async loadStores() {
    try {
      const data = await call('login', { action: 'listStores' });
      const list = (data.list || []).map((item) => ({
        id: item.id,
        name: item.name || '未命名门店',
        code: item.code || '',
      }));
      this.setData({
        loading: false,
        list: list,
        tenantText: (session.usableAgentName(data.tenantName) || '代理名称未设置') + (list.length ? '' : '（暂无可选门店）'),
      });
      if (!list.length) {
        wx.showToast({ title: '本租户还没有可选门店', icon: 'none' });
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/user/request/request' });
        }, 800);
      }
    } catch (err) {
      this.setData({ loading: false });
      toastError(err);
    }
  },

  async onPick(e) {
    const { id, name } = e.currentTarget.dataset;
    if (!id || this.data.submitting) return;
    let confirmRes;
    try {
      confirmRes = await wx.showModal({
        title: '选择门店',
        content: '确认归属到「' + (name || '该门店') + '」吗？之后也可以让管理员改。',
        confirmText: '确认选店',
      });
    } catch (err) {
      wx.showToast({ title: '操作已取消', icon: 'none' });
      return;
    }
    if (!confirmRes.confirm) return;

    this.setData({ submitting: true });
    try {
      const data = await call('login', { action: 'pickStore', storeId: id }, { loading: true, loadingText: '保存中' });
      const app = getApp();
      if (app && app.globalData) app.globalData.attribution = data.attribution || null;
      wx.showToast({ title: '已选定门店', icon: 'success' });
      setTimeout(() => {
        // 选完直接进用户的落地页（口径：用户第一页就是加油）
        wx.redirectTo({ url: '/pages/user/request/request' });
      }, 800);
    } catch (err) {
      toastError(err);
    } finally {
      this.setData({ submitting: false });
    }
  },

  onSkip() {
    wx.redirectTo({ url: '/pages/user/request/request' });
  },
});
