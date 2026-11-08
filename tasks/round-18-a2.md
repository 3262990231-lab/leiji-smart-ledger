# 任务书 · 第 18 轮 · 线 A 微补丁（U-20：折叠条金额被省略到看不见 + 两张画布加高）

> 派发：X（2026-10-01）｜基线：`ea3a1b0` + 你刚交的样式（`FAIL=0 / WARN=1` 已确认）
> 只改 **`pages/finance/summary/summary.wxss` 与 `pages/finance/ledger-stats/ledger-stats.wxss`** + `docs/80`；不许碰 `.js/.wxml`、云函数。
> 收工：`selfcheck FAIL=0`、preview `CLI_EXITCODE=0`、四行汇报。

## 一、U-20：折叠摘要条改**两行**（图 4 那三格现在只剩「入 ¥…」）

现状：单行只有 53.3px/格，「入 ¥1800」字宽 64px → 省略号从 `¥` 后就开始，**数字全看不见**。
算术上单行塞不下（月份列最少 362rpx + 三格各 127rpx = 743rpx > 可用 702rpx）。

**改法（纯 `.wxss`）**：`.ledger-summary` 改两行 ——

- `grid-template-columns: repeat(3, minmax(0, 1fr))`；
- `.ledger-month-row { grid-column: 1 / -1; }`（月份行整行居中，箭头/选择器样式不变）；
- 三个格各自 `min-width:0` + 单行省略（`.ledger-ellipsis` 已有）；
- 总高尽量压：月份行 `min-height:56rpx`、金额行 `min-height:72rpx`，**整条 ≤ 140rpx**；
- 每格可用宽 ≈ 702/3 = 234rpx ≈ **117px**：`入 ¥1800`（64px）必须完整可见；`¥1234567.8`（104px）也放得下。

**验收**：种长金额（`incomeText=1800`、`expenseText=1234567.8`）截图 —— 「入 ¥1800 / 出 ¥1234567.8 / 待 3」**数字都看得见**（只有更长的才省略），行高不再折行；截图进 `docs/80`。

## 二、两张画布加高（配合 B 的"读数带"微补丁）

- `[data-part="annual-chart"]`：520rpx → **640rpx**；
- `[data-part="annual-pie"]`：480rpx → **560rpx**；
- `.ledger-hits` 与柱状画布的**联动数**要一起改（`top:32rpx / height:640rpx`，别忘注释里的联动提醒）；
- 饼图卡的留白与两卡间距按现有规则顺延，别挤在一起。

**验收**：preview `CLI_EXITCODE=0` + 包体字节；补三张截图（折叠条两行 + 双图整页 + 点柱/点扇区后**气泡数字完整可读**）进 `docs/80`。
