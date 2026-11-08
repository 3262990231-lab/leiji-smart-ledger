# 任务书 · 第 25 轮 · 线 B（交互底座 + 账单/订单/用户页改造）

> 派发：X（2026-10-02）｜基线：`2a62a9d`（干净，交付前以 `git log --oneline -1` 为准）
> 来源：需求方第 25 轮 10 条（2026-10-02）+ C 报告 `tasks/review-r24.md`（可放行）。
> 能改：`components/**`（`.js/.json/.wxml`）、`pages/**`（`.js/.json/.wxml`）、`utils/**`、`tools/local-test/**`、`app.json`、`docs/10`、
> `cloudfunctions/userList/index.js`（新增 detail）。
> **不许碰**：`**/*.wxss`（线 A）、`docs/70/76/77/80`、`tasks/**`、其它云函数。
> 收工：双解释器 `FAIL=0`、用例只增不减（基线 **409**）、四行汇报、**不要自己提交、不要部署**。

---

## 一、交互底座（两个新组件，样式归线 A）

### B25-1 `components/tap-feedback/`（列表行手势反馈）

包住列表行，替掉原来的 `bindtap` / `bindlongpress`：

- **单击**（`touchend` 位移 < 10px）：记录触点坐标 → 组件内涟漪动画（从点击处扩散灰色）+ 行进入"选中感"（灰）视觉；
  **只做效果，不触发进入、不触发业务**。
- **双击**（两次单击间隔 < 300ms）：`triggerEvent('dbltap')`，页面用它进入详情/里页。
- **长按**（按住 ≥500ms）：`wx.vibrateShort({ type: 'light' })` + 组件内抖动动画 + `triggerEvent('longpress')`；
  **不依赖选中态、不改变原长按功能**（订单终止/账单删除仍是页面原逻辑）。
- 行内按钮/标签用 `catchtap` 的照旧不冒泡；组件提供 `disabled` 属性（禁用手势时透传单击）。
- 属性：`index`/`item-id`（透传给事件）、`disabled`；事件：`bind:dbltap`、`bind:longpress`、`bind:press`（可选单击透传）。

### B25-2 `components/pull-ball/`（下拉球）

- 只渲染"球"本身，放在 `slot="refresher"`；属性 `status`：`idle|pulling|canRefresh|refreshing|done`，
  文案："下拉刷新 / 松手刷新 / 正在刷新… / 已刷新"（图案占位，A 美化）。
- 页面用法（B 负责改各页 `scroll-view`）：
  `refresher-enabled="{{true}}"`、`refresher-default-style="none"`、`refresher-triggered="{{refreshTriggered}}"`、
  `bind:refresherrefresh="onPullRefresh"`、`bind:refresherstatuschange="onRefreshStatus"`，
  并放 `<pull-ball slot="refresher" status="{{refreshStatus}}" />`。
- 页面 `onPullRefresh` 完成后把 `refreshTriggered=false`；状态由 `refresherstatuschange` 驱动。
- 无 `scroll-view` 的页面先用页面级 `enablePullDownRefresh + onPullDownRefresh` 兜底（样式统一后置）。

---

## 二、页面改造

### B25-3 订单列表（`pages/staff/requests/`）

1. **删"确认入账"**：wxml 按钮、`canConfirmRecord`、`onConfirmRecord` 全部移除（确认只在账面一列/详情）。
2. `show-back` 改 `{{false}}`（订单页是底栏常态页，不再有返回键）；去掉 `show-refresh`。
3. 订单卡套 `tap-feedback`：双击 → 详情；长按 → 原终止逻辑。
4. `scroll-view` 接下拉球（`onRefresh` 复用原刷新）。

### B25-4 订单详情（`pages/staff/requests/detail`）

1. **删右下角 `＋` FAB**（`showFab`、fab 相关 data/style、`onFab` 一并移除）。
2. `editMode` **默认 true**（进页即可改；保存条常显）；`&edit=1` 参数保留兼容但不再必需；不再提供"退出编辑"。
3. 去掉 `show-refresh`，改下拉球。

### B25-5 账面（`pages/finance/summary/`）

1. **删置顶"待确认订单（N）"卡**：`data-part="pending-orders"` 卡片、`pendingRecords` data、`loadPendingRecords` 与调用全部移除。
2. **待确认混入日常流水**：`ledgerList.list` 默认视图（`confirmState='confirmed'`）改为返回 **已确认 + 待确认**；
   待确认行照旧显示黄色"待确认"标签；日卡合计仍不含待确认（保持第 13 轮口径）。`pending` 视图仍只显示待确认。
3. **待确认一列内直接确认**：`confirmState==='pending'` 的行加"确认"按钮（仅 admin 渲染，
   `userList.confirmRecord({ recordId: entry.id })`，成功后重拉；非 admin 不渲染）。
4. 流水行套 `tap-feedback`：双击 → `ledger-detail`；长按 → 原删除确认逻辑不动。
5. **备注行始终渲染**（去掉 `wx:if`，空备注留一行占位高度）。
6. **下拉球**：`onPullRefresh` → 头部月 < 当前月时 `prependNextMonth()`（加载更新月份）；
   头部月 == 当前月时 `loadList(true)` **重置为当月标准视图**；删除 `topText` / "已是最新月份"逻辑
   （`endText` 的"已到最早可查月份"保留）。
7. `＋ 记一笔` FAB **保留不动**。

### B25-6 用户管理（`pages/admin/users/`）

1. 用户行套 `tap-feedback`：双击 → `pages/admin/user-detail/user-detail?id=<_id>`；单击=涟漪。
2. **行内操作收编**：行内只留角色标签 / 状态 / 欠款 / `›`；改角色、停用、注销、结清、临时解锁全部移到新里页
   （`roleSheet*` 弹层与相关 data 从本页移除）。
3. 保留"换代理申请"卡；接下拉球。

### B25-7 新页面 `pages/admin/user-detail/user-detail`（4 文件，`app.json` 注册）

- 入参 `id`（users._id）。
- 数据走新云函数动作 `userList.detail`（见 B25-11）：资料 + 实时欠款 + 最近 10 条记录。
- 页面展示：昵称 / 手机（脱敏）/ 归属 / 角色 / 状态 / 注册时间 / 实时欠款 / 已结清金额 / 最近记录（时间、金额、待确认标签）。
- 操作（复用现有 `userList` action，全部带二次确认）：
  - 改角色（4 档，页内底部弹层，复用 P-137 的交互口径）；
  - 启用/停用（`setActive`）；注销（`deleteUser`，单 modal）；结清（`settleDebt`）；临时解锁（`unlockDebt`，仅超限时）。
- 进页自动加载 + 下拉球；返回用 `top-nav show-back`。

### B25-8 记录页（`pages/staff/record/`）

- 流水/记录行套 `tap-feedback`（双击 → `ledger-detail`）；接下拉球。

### B25-9 二维码里页（`pages/admin/agent-code/`）

- 删"刷新"大按钮；进页自动加载不变；**点击页面任意处刷新**（`bindtap` + 500ms 防抖）＋下拉球；
  `image` 失败仍按"小程序发布后可用"提示。

### B25-10 其它数据页下拉球

- `pages/finance/ledger-stats`、`pages/finance/ledger-detail`、`pages/user/home`：接下拉球（无 `scroll-view` 的用页面级兜底）。

---

## 三、云函数与用例

### B25-11 `userList.detail`（新 action，admin）

- 入参 `{ userId }`；同租户、未删，否则 `NOT_FOUND`。
- 返回：`{ user:{ nick_name, phone_masked, role, is_active, store_name, created_at, total_debt, debt_settled_total, debt_unlock_until },
  recent:[ 最近 10 条 oil_records：id / amount / paid_amount / debt_amount / confirmed / recorded_at / category_text ] }`；
  不下发 openid；跨租户当不存在。

### B25-12 用例（只增，编号顺延）

- `tap-feedback`：单击只出涟漪不进入、双击进入、长按不依赖选中且原功能不变（订单卡 / 流水行 / 用户行 / 记录页行各一条）。
- 订单页无确认入口（`P-146` 改写为新口径）。
- 待确认混排（默认流水含 pending、日卡合计不含）、一列内确认按钮仅 admin、备注行始终渲染（空备注占位）。
- 下拉球：账面下拉 prepend 更新月份、到当月重置标准视图、无"已是最新月份"文案；其它页下拉触发各自刷新。
- 用户详情里页：`userList.detail` 权限/脱敏/最近 10 条；双击行进入；行内不再有旧操作按钮。
- 订单详情：FAB 已删、`editMode` 默认 true；二维码页无大按钮、点按/下拉刷新。

---

## 四、交回

四行汇报 + 双解释器 `selfcheck` + 用例总数（基线 409）+ 明确"未提交、未部署、未碰 `.wxss`"。
