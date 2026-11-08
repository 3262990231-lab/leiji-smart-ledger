# 线 B · B-11 契约（主控定稿，2026-09-28）

> 契约先行：文件路径、字段名、方法名、用例编号先拍死，再并行派活（`docs/40` §T0）。
> 任何一方发现契约本身有问题，**停下来报主控**，不许自己改契约。

---

## 0. 目标

做一个**自制底部固定条**，四个角色共用同一个组件，只换传进去的数据：

| 角色 | 格数 | 项（顺序固定） |
| --- | --- | --- |
| 用户 user | 3 | 主页 / 加油 / 了解我们 |
| 工作人员 staff | 2 | 订单 / 记录 |
| 财务 finance | 2 | 订单 / 账面 |
| 老板 admin | 3 | 订单 / 账面 / 用户 |

口径来源：`docs/72` B9（方案与图标清单）、`docs/76` Y-7 / Y-8、需求方 2026-09-28 原话
（"工作人员是从订单页提金额和备注；排班是之前设计，现用记录""记录就是记录，是备忘录"）。

**本期只做界面**：不发请求、不碰云函数、不碰权限。

---

## 1. W1 · `utils/config.js` 新增两段（名字、字段名冻结）

```js
  // 主题色（docs/72 B9 第七节，需求方 2026-09-28 定）
  THEME: {
    primary: '#7EDA84',   // 选中态 / 主按钮
    inactive: '#CDCDCD',  // 未选中态
  },

  // 自制底部固定条（docs/72 B9）：图标路径 / 尺寸 / 每角色格数全部集中在这里，
  // 组件与页面只引用常量 —— 以后换图标、换主题色、调字号都只改这一段。
  NAV: {
    iconDir: '/images/nav/',
    iconSize: '56rpx',
    labelSize: '32rpx',   // 适老化：与正文同级；真机嫌大就改这一个数
    barHeight: '120rpx',
    barBg: '#FFFFFF',
    barBorder: '#E5E5E5',
    zIndex: 1000,
    items: {
      home:   { label: '主页',     icon: 'home',   url: '/pages/user/home/home' },
      fuel:   { label: '加油',     icon: 'fuel',   url: '/pages/user/request/request' },
      about:  { label: '了解我们', icon: 'about',  url: '/pages/user/service/service' },
      order:  { label: '订单',     icon: 'order',  url: '/pages/staff/requests/requests' },
      record: { label: '记录',     icon: 'record', url: '/pages/staff/record/record' },
      ledger: { label: '账面',     icon: 'ledger', url: '/pages/finance/summary/summary' },
      user:   { label: '用户',     icon: 'user',   url: '/pages/admin/users/users' },
    },
    byRole: {
      user:    ['home', 'fuel', 'about'],
      staff:   ['order', 'record'],
      finance: ['order', 'ledger'],
      admin:   ['order', 'ledger', 'user'],
    },
  },
```

## 2. W2 · `components/bottom-nav/bottom-nav.js`（组件 API 冻结）

- `properties`：`role`（String，默认 `''`）、`active`（String，默认 `''`）
- `data`：`items`（数组）、`barStyle`、`spacerStyle`、`itemStyle`、`iconStyle`、`labelStyle`（都是字符串）
  - `barStyle` = `position:fixed;left:0;right:0;bottom:0;display:flex;background:{barBg};border-top:1rpx solid {barBorder};padding-bottom:env(safe-area-inset-bottom);z-index:{zIndex};`
  - `spacerStyle` = `height:calc({barHeight} + env(safe-area-inset-bottom));`
  - `itemStyle` = `flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;height:{barHeight};`
  - `iconStyle` = `width:{iconSize};height:{iconSize};`
  - `labelStyle` = `font-size:{labelSize};margin-top:6rpx;`
- `methods.buildItems(role, active)` → 数组；**每一项的字段名冻结**：

```js
{
  key: 'order',
  label: '订单',
  url: '/pages/staff/requests/requests',
  icon: '/images/nav/order.png',          // 未选中图
  iconActive: '/images/nav/order-active.png',
  selected: true,                          // key === active
  style: itemStyle + 'color:' + (selected ? THEME.primary : THEME.inactive) + ';'
}
```

- `methods.refresh()`：读 `this.data.role` / `this.data.active`，`setData` 填 `items` 与全部 style 字符串
- `observers`：`'role, active'` → `this.refresh()`
- `methods.onTap(e)`：
  1. 取 `e.currentTarget.dataset.key`；找不到该项 → 直接 return（不许抛错）
  2. **点当前格**（`selected === true`）→ 直接 return，不跳转
  3. 其它 → `wx.redirectTo({ url })`；`fail` 回调里 `wx.showToast({ title: '打开失败', icon: 'none' })`（点了不许没反应）
- 角色兜底：`byRole[role] || byRole.user`（与 `workbench` 同一口径：认不出就按用户，宁可少给入口）

## 3. W3 · `components/bottom-nav/bottom-nav.wxml` / `.json`

- `.json`：`{ "component": true }`
- `.wxml`：**零 `class` 属性、零颜色/字号字面量**（样式全部走 data 里的 style 字符串）
  - 结构 = 撑高占位的 `spacer`（`style="{{spacerStyle}}"`）+ `position:fixed` 的条（`style="{{barStyle}}"`）
  - 每项 `wx:for="{{items}}" wx:key="key"`，`style="{{item.style}}"`，`data-key="{{item.key}}"`，`bindtap="onTap"`
  - 图标 `<image src="{{item.selected ? item.iconActive : item.icon}}" style="{{iconStyle}}" />`，文字 `<view style="{{labelStyle}}">{{item.label}}</view>`
  - **不新建 `.wxss`**（`.wxss` 不归线 B；少了它，自检第 7 项的 WARN 也不会涨，因为零 class）

## 4. W5 · 七个页面接入（只改这三处，别的不许动）

| 页面 | navRole 兜底 | navActive |
| --- | --- | --- |
| `pages/user/home/home` | user | home |
| `pages/user/request/request` | user | fuel |
| `pages/user/service/service` | user | about |
| `pages/staff/requests/requests` | staff | order |
| `pages/staff/record/record` | staff | record |
| `pages/finance/summary/summary` | finance | ledger |
| `pages/admin/users/users` | admin | user |

每个页面改三处：

1. `.json` 加 `"usingComponents": { "bottom-nav": "/components/bottom-nav/bottom-nav" }`（**保留原有键**）
2. `.js` 加 `navRole` / `navActive` 到 data，并在 `onShow` 里
   `this.setData({ navRole: (getApp().globalData && getApp().globalData.role) || '<兜底>' })`
   （**已有 onShow 的页面：合并进去，不许覆盖原逻辑**）
3. `.wxml` 末尾（根 `view` 内最后一个子节点）加 `<bottom-nav role="{{navRole}}" active="{{navActive}}" />`

顺手修一处过期文案：`pages/staff/record/record.json` 的标题仍是「完成并记账」→ 改成「记录」。

## 5. 禁止事项（越界就是事故）

- 不改 `project.config.json`（线 A 地盘）、不改任何 `pages/**/*.wxss`、**不新建任何 `.wxss`**
- 不改 `app.json`（组件不需要注册；页面已全在）
- 不改 `tools/**`（测试文件归测试 agent）、不改 `docs/76`（主控维护）、不改 `cloudfunctions/**`
- 组件与 WXML 里不出现写死的图标路径 / 颜色 / 字号

## 6. 完成标准

1. 上面每个文件都存在且符合第 1~4 节
2. `powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1` → `FAIL=0`（WARN 不许超过 2）
3. 六个套件复跑：越权 / 功能 / 页面 / 服务 / 申报 / 记录，`FAIL=0`
4. 汇报四行 + 每个产出文件的**绝对路径与字节数**，外加 `git status --short` 原文

## 7. 测试要点（测试 agent 用，编号冻结）

新增用例 `P-40` ~ `P-46`（现有最大是 P-37，不许占用别号）：

| 编号 | 断言 |
| --- | --- |
| P-40 | user → 3 项，key 顺序 `home,fuel,about`，url 与 `images/nav/*.png` 路径正确 |
| P-41 | staff → **2 项** `order,record`，**不含** `ledger` / `user` / `fuel` |
| P-42 | finance → 2 项 `order,ledger`，不含 `user` / `record` |
| P-43 | admin → 3 项 `order,ledger,user` |
| P-44 | 空角色 / 未知角色 → 兜底 user 的 3 项，不抛错 |
| P-45 | 点击：点当前格 → **零跳转**；点别格 → 调用的必须是 **`redirectTo`**（不是 `navigateTo`）且 url 正确 |
| P-46 | 七个页面真的接上了：每个 `.json` 有 `usingComponents.bottom-nav`、每个 `.wxml` 有 `<bottom-nav`、每个 `.js` 传了 `navRole`/`navActive` |

负样本纪律（`docs/40` §6.3）：至少做一次"故意改坏 → 必须红 → 按字节还原（SHA256 一致）"，
例如把 `byRole.staff` 临时塞进 `'ledger'`，P-41 必须 FAIL。

`mock-wx.js` 需要新增：`global.Component` 捕获、`loadComponent()`、`instantiateComponent()`，
并把导航调用记成 `state.navCalls = [{ type, url }]`（区分 `redirectTo` / `navigateTo`；
保留原 `state.redirects` 兼容老用例）。

## 8. 审查要点（审查 agent 用）

按 `docs/40` §5 五层（事实 / 一致 / 完整 / 安全 / 可读）出结论，分【必须改】/【建议改】/【存疑】三档。
另外必须核实两条事实：

1. `docs/76` 变更记录里曾声称「新增独立审查（当时写的是一份 77 号审查文档）」——**那份文件从未产出**。
   这条声称**已由主控删掉**（2026-09-28 01:2x），改成 `docs/76` 的一条待办。
   > ⚠️ 顺带一条硬规则：**不要在文档里写没落盘的文件名** —— 自检第 4 项分不清"引用"和"提到"，
   > 连"那个文件不存在"这种句子都会让自检报 dangling（本轮真踩过，FAIL=1）。
2. 上一批未提交改动（`pages/staff/record/` 备忘录化、订单页内联完成表单、排班页标废弃）
   是否符合 `docs/05`、`docs/10` 5.3、`docs/72`、`docs/76` 的口径。

## 9. 汇报格式（四行，不许省）

```
1. 做了什么：
2. 产出文件：<绝对路径>（字节数）
3. 待确认：
4. 下一步：
```
