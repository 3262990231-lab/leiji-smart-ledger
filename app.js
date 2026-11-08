const CONFIG = require('./utils/config');
const invite = require('./utils/invite');
const session = require('./utils/session-state');

App({
  // 全局状态：登录后把用户信息放这里，页面通过 getApp().globalData 取
  globalData: {
    openid: '',
    role: '',
    profile: null,
    // 第 23 轮：扫到的**代理码（6 位）**（没有码 = ''，按默认代理）；确认绑定前只用于 resolve（只读）
    agentCode: '',
    // 云函数回显的归属信息 `{tenantId, tenantName}`（登录 / 绑定 / 换代理后更新）
    attribution: null,
    // 会话级视图状态：redirectTo 切页后保留滚动/筛选；退出小程序即清空。
    sessionViewState: {},
    // 页面数据缓存的脏标记；真正的数据仍按 openid 写入 30 秒缓存。
    cacheDirty: {},
  },

  // A01：入口/归属刷新可原子采用服务端会话；不改变云初始化或角色来源。
  updateSession(payload) {
    return session.updateSession(payload);
  },

  onShow() {
    session.currentIdentity();
    session.flushLogoutOutbox().catch(() => { /* No secret/error payload in diagnostics. */ });
    if (wx.cloud) this.globalData.startupAuth = session.contextTimingOnShow().then(result => ({ result }), error => ({ error }));
  },

  onHide() {
    session.contextTimingOnHide();
  },

  onLaunch(options) {
    // A01-R1（R-V21-X01-01）：云初始化必须最先完成 —— 其后任何一步（会话引导/代理码/恢复链）
    // 出错都不得让 wx.cloud 停留在未初始化态。真机反馈：onLaunch 在云初始化前中断时，
    // 之后所有云调用都报 “Cloud API isn't enabled”。
    const cloudReady = !!wx.cloud;
    if (cloudReady) {
      wx.cloud.init({
        // 留空表示使用默认环境；多环境时在 utils/config.js 里填 env id
        env: CONFIG.cloudEnv || undefined,
        traceUser: true,
      });
    } else {
      // 基础库过低时云开发不可用，明确提示而不是静默失败
      console.error('当前基础库版本过低，云开发不可用，请在开发者工具中调整基础库版本');
    }

    // A01-R1：把 App 实例交给会话层作 getApp() 时序兜底（真机 onLaunch 早期 getApp() 可能
    // 尚不可用；此前 beginRuntime 会对 null 赋值并中断 onLaunch）。
    session.beginRuntime(this);

    // 第 23 轮：启动即解析**代理码**（小程序码 scene = `c=<code>`；普通链接 `?c=<code>`），
    // 暂存到 globalData + 本地 —— 扫码/输入只自动填码，**写库必须用户点「确认绑定」**。
    // ⚠️ 旧的 `?t=&s=`（门店码）在这里被有意忽略（第 23 轮起停用）。
    try {
      const parsed = invite.inviteFromLaunch(options);
      if (parsed) invite.saveInvite(parsed);
    } catch (err) {
      // 解析失败按"没有码"处理，绝不能挡住小程序启动
      console.error('[app] 解析代理码失败', err && err.message);
    }

    if (!cloudReady) return;
    // Index joins the same single-flight chain; no automatic legacy WeChat login fallback.
    this.globalData.startupAuth = session.ensureContext().then(result => ({ result }), error => ({ error }));
  },
});
