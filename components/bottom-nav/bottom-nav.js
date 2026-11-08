/**
 * 底部固定条（四个角色共用一个组件）。
 *
 * 为什么不用官方 tabBar：四个角色合计 7 个入口页，而 `tabBar.list` 上限是 5，
 * 且它是 app.json 里的静态配置、做不到按角色变化（docs/72 B9 已实抓官方文档核实）。
 *
 * 三条口径（docs/72 B9 / docs/76 B-11）：
 *   1. 图标、颜色、字号、格数**全部在 utils/config.js** —— 这里只搬运，不写死
 *   2. 切换用 `wx.redirectTo`：不堆返回栈（适老友好：返回键永远只有一层）
 *   3. 点当前格**不动**（否则整页重建、列表回到顶部，看着像"闪了一下"）
 */

const CONFIG = require('../../utils/config');
const nav = require('../../utils/nav');
const session = require('../../utils/session-state');

const NAV = CONFIG.NAV;
const THEME = CONFIG.THEME;

/**
 * 把 config 里的尺寸/颜色拼成 style 字符串：结构里因此没有任何字面量。
 *
 * R4-R2：`cover`（jade 分支专用）把固定条切成 cover-view/cover-image 原生覆盖层。
 * 原因：WebView 渲染下 canvas 在原生层，普通 view 的 z-index 盖不住它——统计页滚动到
 * 图表时轴字/折线会画进底栏图标与安全区。cover-view 是官方自定义 tabBar 的推荐做法
 * （framework/ability/custom-tabbar：fixed 底部 cover-view + cover-image）；几何、
 * 色值与 view 分支完全同源。cover-view 不支持单边 border，用 1px 细线节点等价呈现。
 */
function styles(jade, role, cover) {
  const skin = jade ? NAV.jade : NAV;
  const theme = jade ? a04Theme.getTokens(a04Session.themeOf()) : THEME;
  const height = skin.barHeight;
  const nativeCover = !!(jade && cover);
  return {
    barStyle: 'position:fixed;left:0;right:0;bottom:0;z-index:' + skin.zIndex
      + ';display:flex;background:' + (jade ? theme.surface : NAV.barBg)
      + (jade ? ';box-sizing:border-box;' : ';')
      + 'padding-bottom:env(safe-area-inset-bottom);'
      + (nativeCover ? '' : 'border-top:1rpx solid ' + (jade ? theme.divider : NAV.barBorder) + ';'),
    lineStyle: nativeCover
      ? 'position:absolute;left:0;right:0;top:0;height:1px;background:' + theme.divider + ';'
      : '',
    // 撑高占位：底部条是 fixed 的，不占位的话页面最后一行会被盖住
    spacerStyle: 'height:calc(' + height + ' + env(safe-area-inset-bottom));',
    itemStyle: 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;height:'
      + height + ';min-height:' + (role === CONFIG.ROLE.USER ? NAV.jade.userTap : NAV.jade.manageTap) + ';',
    iconStyle: 'width:' + skin.iconSize + ';height:' + skin.iconSize + ';',
    // cover-view 默认 line-height:1.2；jade 显式 1.55，与 .jade-nav-label 同值
    labelStyle: 'font-size:' + skin.labelSize + ';margin-top:6rpx;' + (jade ? 'line-height:1.55;' : ''),
    markerStyle: jade ? 'position:absolute;bottom:8px;width:' + skin.markerWidth + ';height:' + skin.markerHeight
      + ';border-radius:3px;background:' + theme.action + ';' : '',
  };
}

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  properties: {
    // 页面角色仅核验一致性；真正身份来自已登录会话。
    role: { type: String, value: '' },
    // 当前页对应哪个格（home / fuel / about / order / record / ledger / user）
    active: { type: String, value: '' },
    jade: { type: Boolean, value: false },
    // R4-R2：仅统计页显式开启 —— 该页有 canvas（原生层），固定底栏要用 cover-view 呈现
    cover: { type: Boolean, value: false },
  },

  data: Object.assign({
    items: [],
    // JADE-02-A03-R3（§6.2）：jade 分支的“打开失败”走本地 jade toast（非 jade 分支行为不变）
    jadeToastVisible: false,
    jadeToastText: '',
    jadeToastKind: 'info',
  }, styles()),

  observers: {
    'role, active, jade, cover': function () {
      this.refresh();
    },
  },

  lifetimes: {
    attached: function () { this.refreshTheme();
      this.refresh();
      this.stopIdentityListener = session.subscribe(() => this.refresh());
    },
    detached: function () { if (this.stopIdentityListener) this.stopIdentityListener(); if (this.jadeToastTimer) clearTimeout(this.jadeToastTimer); this.jadeToastTimer = null; },
  },

  pageLifetimes: { show: function () { this.refreshTheme();  this.refresh(); }, hide() { if (this.jadeToastTimer) clearTimeout(this.jadeToastTimer); this.jadeToastTimer = null; this.setData({ jadeToastVisible: false }); } },

  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); this.refresh(); },

    /** jade 分支的本地提示（组件内不引页面 mixin，自己持有一个计时器） */
    showJadeToast: function (text) {
      const self = this;
      if (this.jadeToastTimer) clearTimeout(this.jadeToastTimer);
      this.setData({ jadeToastVisible: true, jadeToastText: String(text || ''), jadeToastKind: 'error' });
      this.jadeToastTimer = setTimeout(function () {
        self.jadeToastTimer = null;
        self.setData({ jadeToastVisible: false });
      }, 1800);
    },

    refresh: function () {
      const role = nav.roleOf();
      const patch = styles(this.data.jade, role, this.data.cover);
      // 页面传参只作一致性核验；不能覆盖实际会话身份。
      patch.items = this.buildItems(role && (!this.data.role || this.data.role === role) ? role : '', this.data.active);
      this.setData(patch);
    },

    /**
     * 这一角色该显示哪些格（C-06 守卫）。
     *
     * `NAV.items` 里没定义的 key **直接跳过** —— 四个角色共用这一条底栏，
     * 配置里写错一个 key 不该把整条栏炸成白屏；`utils/nav.js` 对认不出的角色值
     * 也使用同一注册路由表；身份或配置未知时空栏，不猜测权限。
     */
    resolveKeys: function (role) {
      return nav.availableKeys(role);
    },

    /**
     * 角色 → 格子。字段名被测试锁死（docs/76 B-11 / tasks/line-b-b11-contract.md）：
     * key / label / url / icon / iconActive / selected / style
     *
     * C-05：`active`（当前页属于哪一格）不在本角色的格子里时 —— 比如扫码/分享
     * 直接进了"非本角色"的页面 —— 退回高亮**该角色的第一格**；
     * 比"一格都不亮"更容易让人知道自己在哪（兜底口径与 utils/nav.js 一致）。
     */
    buildItems: function (role, active) {
      const keys = this.resolveKeys(role);
      const highlight = keys.indexOf(active) !== -1 ? active : (keys[0] || '');
      const base = styles(this.data.jade, role).itemStyle;
      return keys.map((key) => {
        // A01：条目定义走 nav.itemOf（config 优先 + 本包扩展），不再直读 NAV.items，
        // 保证 sales「客户」等新键有定义而旧键输出逐字不变。
        const def = nav.itemOf(key);
        if (!def) return null;
        const selected = key === highlight;
        // JADE-02-A03-R2：T2 09/10 老板口径 —— 同页同格换名（不改 key，冻结的导航契约不动）。
        // JADE-V2-A01：财务四导航同样把「用户」键显示为「客户」（ART-05）。
        const label = (role === CONFIG.ROLE.ADMIN && key === 'ledger') ? '账单'
          : ((role === CONFIG.ROLE.ADMIN || role === CONFIG.ROLE.FINANCE) && key === 'user') ? '客户'
          : def.label;
        return {
          key: key,
          label: label,
          url: def.url,
          icon: this.data.jade ? NAV.jade.iconDir + (a04Session.themeOf() ? 'inverse/' : 'inactive/') + nav.jadeIconOf(key) + '.png' : NAV.iconDir + def.icon + '.png',
          iconActive: this.data.jade ? NAV.jade.iconDir + (a04Session.themeOf() ? 'inverse/' : 'active/') + nav.jadeIconOf(key) + '.png' : NAV.iconDir + def.icon + '-active.png',
          selected: selected,
          style: base + 'color:' + (this.data.jade
            ? (selected ? a04Theme.getTokens(a04Session.themeOf()).action : a04Theme.getTokens(a04Session.themeOf()).muted)
            : (selected ? THEME.primary : THEME.inactive)) + ';'
            + (this.data.jade ? 'position:relative;font-weight:' + (selected ? 600 : 400) + ';' : ''),
        };
      }).filter(Boolean);
    },

    onTap: async function (e) {
      this.refresh();
      const key = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key) || '';
      if (!key) return;

      const items = this.data.items || [];
      let hit = null;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].key === key) { hit = items[i]; break; }
      }
      // 找不到、或点的就是**当前页那一格**：什么都不做（不抛错、不重建页面）。
      // ⚠️ C 第 2 轮 R2-C-02 / 第 3 轮 R3-C-01：**不能**判 `hit.selected` —— 兜底高亮时"被选中"的
      // 是角色第一格，它**不是**当前页；拿 selected 去挡会让那一格**点不动**。
      // 要判的是"**当前页那一格**"，也就是下面这句：`hit.key === this.data.active`。
      if (!hit || hit.key === this.data.active) return;

      // A02页面可提供自己的未保存处理；同一入口也供横滑调用。
      const ticket = session.capture();
      let page = null;
      try { const pages = getCurrentPages(); page = pages[pages.length - 1]; } catch (err) { /* 无当前页 */ }
      if (page && typeof page.beforeLeave === 'function' && !await page.beforeLeave()) return;
      if (!session.isCurrent(ticket) || !this.resolveKeys(nav.roleOf()).includes(key)) return;

      wx.redirectTo({
        url: hit.url,
        // 点了不许没反应：万一跳转失败也要看得见
        fail: () => {
          if (this.data.jade) this.showJadeToast('打开失败');
          else wx.showToast({ title: '打开失败', icon: 'none' });
        },
      });
    },
  },
});
