# 任务书 · 第 20 轮 · 线 B（抬头改版 / 柱子月份 / 长按删账单 / 完成改半屏 + 返回键）

> 派发：X（2026-10-02，需求方 4 条 + 三条口径已确认）｜基线：`99ea020`（干净）｜口径出处：`docs/76` §十一
> 能改：`pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.json/.wxml`、`utils/**`、`tools/local-test/**`、`cloudfunctions/ledgerList/**`、`docs/10`
> **不许碰** `.wxss`（A）、`docs/50/70/76/80`。开工前 `selfcheck FAIL=0`；收工 `FAIL=0`、用例只增不减（基线 **343**）、四行汇报、不要自己提交。
> ⚠️ 本轮**有云函数改动**（B20-3）→ X 闸门要**部署 + 回下载 MATCH**。

## B20-1 账面抬头改版（需求方第 1 条，口径已确认）

1. **大数字那格**：原本 `本月收入 / 本年收入` → 改 **`本月结余 / 本年结余`**；点击切换（`onToggleIncomeScope`）语义不变，
   `aria-label` 跟着改；数值取 `overview.balanceText` / 新增的 `annualBalanceText`。
2. **本年结余的数据**：`ledgerList.annualOverview` **已经返回 `balance`**（X 已核）——把 `loadAnnualIncome` 一并取回并落 `annualBalanceText`（`shortMoney`）。
3. **三小项**：从「本月支出 / 本月结余 / 待确认」改成 **「本月收入 / 本月支出 / 待确认」**（等宽、居中、金额单行省略口径不变）。
4. **折叠摘要条**保持「入 / 出 / 待」不动（顺序与三小项一致，不用改）。
5. 用例：P-123 —— 抬头大数字是结余（本月/本年两个 scope 的取数正确）、三小项标签与顺序正确、排行/待确认入口行为不变。

## B20-2 柱状图补月份（需求方第 2 条）

1. `drawBars` 在**画布底部**加 X 轴标注：**12 个数字 1…12**（`font-size` = 32rpx 换算 px，色 `CONFIG.ledger.chartAxisTextColor`），
   每格居中；底部再留 6px 余量。
2. **为什么不用「x月」**（写进注释）：每格 62.5rpx，两字标签要 ≈64rpx 放不下 —— 只标数字；月份全称在气泡里已有（「10月」）。
3. 读数带、中线 0.62、零数据不画、选中虚线口径全不变；用例 P-124：12 个刻度、位置居中、字号 ≥32rpx 档、不压柱子。

## B20-3 长按删账单（需求方第 3 条，口径已确认：**admin + finance**，待确认与已确认**都能删**）

1. **云函数 `ledgerList` 新增 action `remove`**：入参 `{source, id}`；角色必须是 `admin` 或 `finance`（其余 `FORBIDDEN`）；
   **软删除**：该条记录写 `{deleted: true, deleted_at, deleted_by}`（**不物理删**，字段保留）；找不到/已删 → `NOT_FOUND`（口径与其它动作一致）。
   `annualOverview` / `overview` / `list` 的口径天然排除 `deleted`（沿用现有合并逻辑）；若现有合并没排除，补上并加用例。
2. **账面页交互**：流水明细行（`.ledger-entry`）加 `bindlongpress` → `wx.showModal` 二次确认（文案带**金额 + 用途**，确认键「删除」）
   → 调 `remove` → 成功后**重拉当月**（overview + list）并 toast「已删除」；取消不发请求；失败 toast 原文。
3. 用例：Q-xx（云函数级）权限（staff/普通用户被拒）、软删除（记录仍在、`deleted=true`）、**删除后当月合计/排行/日卡联动**；
   页面级 P-125（长按→确认→调用→刷新；取消不调用）；契约 `run-consistency` 若有白名单要同步。
4. `docs/10` 同步：`ledgerList.remove` 的契约（角色、软删除字段、回包）。

## B20-4 完成改半屏浮层 + 返回键（需求方第 4 条，口径已确认）

1. **新组件 `components/complete-sheet/`**（js/json/wxml；样式归 A）：**半屏底部浮层** —— 遮罩（点遮罩 = 取消）+ 底部抽屉
   （高度约 60~70vh，顶部圆角、可滚动）；内容 = **完成确认摘要**（客户 / 用途 / 油量 / 收款 / 欠款 / 收款方式 / 备注，只读，
   金额走 `shortMoney`）+ 底部两颗大按钮「取消」「确认完成并记账」（≥88rpx）。
2. **替换两处 `wx.showModal` 的完成确认**：`pages/staff/requests/requests.js`（列表页「完成」）与 `pages/staff/requests/detail.js`
   （「完成并记账」`onCompleteFill`）都改成"打开同一个半屏浮层 → 确认后才提交"；提交中按钮 loading、失败留在浮层里并 toast 原文，
   成功后浮层收起 + 现有刷新/回读逻辑不变。
3. **返回键**：`components/top-nav` 加 `canBack = getCurrentPages().length > 1` —— `show-back="{{true}}"` 但**没有上一页时不渲染返回键**
   （订单页/详情页直接进入时左上角不再有返回；落地页兜底逻辑保留给"有上一页"的场景）。⚠️ 这是**组件级**规则，所有用 top-nav 的页面都生效。
4. 用例：P-126（半屏浮层的打开/取消/确认/失败重试、两页同源）、P-127（栈深=1 不渲染返回键、栈深>1 渲染）。

## 收工

- `selfcheck FAIL=0`；10 套件只增不减；**云函数改动要在汇报里单列**（X 会部署 + 回下载比对 MATCH）。
