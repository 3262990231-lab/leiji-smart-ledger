/**
 * 工作台（四个角色共用）。【**已废弃 —— 2026-09-28**】
 *
 * ⚠️ **需求方 2026-09-28 定向：不做工作台。** 现在 `pages/index/index.js` 的跳转是：
 *    用户 → 加油页（`pages/user/request/request`）；工作人员 / 财务 / 老板 → 订单页
 *    （`pages/staff/requests/requests`）。**没有任何角色再落到这一页。**
 *
 * 处理方式（照 `AGENTS.md` 的"不删未被点名的东西"）：
 *   - **文件保留**，页面还能单独打开（老截图/老链接不会白屏）；
 *   - **不挂任何入口**，不要再往这里加功能、加菜单；
 *   - 下面这段原始设计说明保留作背景，别再照着它改需求。
 *
 * ---- 以下是原始设计说明 ----
 *
 * 为什么只做一个页面：需求方要做**适老化** —— 入口少、字大、一屏一个主要动作。
 * 四个角色各维护一个首页，改一次文案要改四处；集中在这里，只改 MENUS 一张表。
 *
 * ⚠️ **本期只做界面**（docs/72 范围变更）：这里**不做权限判断**。
 * 隐藏按钮只是体验，真正的拦截仍然在云函数里（AGENTS.md 硬规则 1、2）。
 */

const { call } = require('../../utils/cloud');
const CONFIG = require('../../utils/config');

const R = CONFIG.ROLE;

/**
 * 角色 → 大按钮。数量口径（docs/05 Q-5 + Y-7，2026-09-28 更正）：
 * 用户 3 / 工作人员 **2（订单 + 记录）** / 财务 2 / 老板 3。
 * ⚠️ 工作人员那格原来写的是 1（只有订单），需求方 2026-09-28 亲口补了「记录」——
 * Y-7 已经把这条钉死，别再改回 1。
 */
const MENUS = {};
MENUS[R.USER] = [
  { label: '我要加油', desc: '快没油了点这里', url: '/pages/user/request/request', primary: true },
  { label: '了解我们', desc: '公司介绍', url: '/pages/user/service/service' },
  { label: '我的记录', desc: '用油记录与余量', url: '/pages/user/home/home' },
];
MENUS[R.STAFF] = [
  { label: '我的订单', desc: '待处理的补油申报', url: '/pages/staff/requests/requests', primary: true },
  // 「记录」是**备忘录**（需求方 2026-09-28 明确）：工作人员自己随手记点事。
  // 它跟金额、跟订单、跟账面都无关；**工作人员没有账面**（账面只有财务和老板有）。
  { label: '记录', desc: '随手记个备忘', url: '/pages/staff/record/record' },
];
MENUS[R.FINANCE] = [
  { label: '订单', desc: '全部补油申报', url: '/pages/staff/requests/requests', primary: true },
  { label: '账面', desc: '收款与欠款汇总', url: '/pages/finance/summary/summary' },
];
MENUS[R.ADMIN] = [
  { label: '订单', desc: '全部补油申报', url: '/pages/staff/requests/requests', primary: true },
  { label: '账面', desc: '收款与欠款汇总', url: '/pages/finance/summary/summary' },
  { label: '用户', desc: '客户名单与管理', url: '/pages/admin/users/users' },
];

const TITLES = {};
TITLES[R.USER] = '补油服务';
TITLES[R.STAFF] = '我的工作台';
TITLES[R.FINANCE] = '财务工作台';
TITLES[R.ADMIN] = '管理工作台';

Page({
  data: {
    loading: true,
    title: '工作台',
    menus: [],
    errorMessage: '',
  },

  onShow() {
    const app = getApp();
    const role = (app.globalData && app.globalData.role) || '';
    if (role) {
      this.applyRole(role);
      return;
    }
    // 直接打开本页（例如从分享进入）时全局状态是空的：自己问一次身份，
    // 而不是显示一个空白的页面。
    this.resolveRole();
  },

  async resolveRole() {
    try {
      const data = await call('login', { action: 'login' });
      const app = getApp();
      app.globalData.openid = data.openid;
      app.globalData.role = data.role;
      app.globalData.profile = data.profile;

      if (!data.isRegistered) {
        wx.redirectTo({ url: '/pages/register/register' });
        return;
      }
      this.applyRole(data.role);
    } catch (err) {
      // 失败要给出口（重试），不能停在一个说不出话的页面上
      this.setData({ loading: false, errorMessage: (err && err.message) || '加载失败' });
    }
  },

  applyRole(role) {
    this.setData({
      loading: false,
      errorMessage: '',
      role: role,
      title: TITLES[role] || '工作台',
      // 认不出的角色值按"用户"处理：宁可少给入口，也不给出他可能没权限的入口
      menus: MENUS[role] || MENUS[R.USER],
    });
  },

  onTap(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    wx.navigateTo({ url: url });
  },

  onRetry() {
    this.setData({ loading: true, errorMessage: '' });
    this.resolveRole();
  },
});
