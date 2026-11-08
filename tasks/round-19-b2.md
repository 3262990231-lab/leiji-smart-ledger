# 任务书 · 第 19 轮 · 线 B 微补丁（U-21 上拉锚定的折叠位移 / U-22 琥珀色卡线）

> 派发：X（2026-10-02，A 交回后复验）｜基线：`069e910` + A 的样式
> 只改 **`pages/finance/summary/summary.js`** 与 **`utils/config.js`**（+ `tools/local-test/run-*.js` 用例）；不许碰 `.wxss`、云函数。
> 收工：`selfcheck FAIL=0`、用例只增不减、四行汇报；不要自己提交。

## 一、U-21：上拉 prepend 时**别让折叠翻转吃掉锚定**（保"位置不跳"的承诺）

A 的实测（`docs/80` §44.5）：prepend 前 `collapsed=false / scrollTop=0`；锚定把 `scrollTop` 推到 977.3（正确，9 月
分隔行没有跳到新月份开头 ✅），但这一步**跨过折叠阈值** → 表头从展开折叠（流水区顶 374→216），屏幕上锚点
仍有 **−100px** 位移。

**改法**：锚定是"程序化改 `streamScrollTop`"，不该触发折叠/展开判定 ——

1. prepend 锚定前记下 `this.anchorAdjust = true`；`setData({streamScrollTop: 新值})` 之后，
   `onStreamScroll` 里**若 `anchorAdjust` 为真：跳过折叠/展开分支**（`statsCollapsed` 保持原值），随后清标记
   （并加 600ms 定时兜底清，防那次 scroll 事件没来）。
2. 期间**表头照常跟随**（`measureMonthOffsets` + `headerMonthFor` 不变）——要跳过的只有"折叠翻转"。
3. 用例 **P-121**：prepend 前后 `statsCollapsed` **不变**、`streamScrollTop` 仍按插入高度平移、
   `.ledger-stream` 顶边不变（模拟器量测：9 月分隔行的屏幕位移 ≤ 4px）。

## 二、U-22：琥珀 `#F5A623` 卡线（画布底 1.97 < 2.0）

`chartPalette[2]` 由 `#F5A623` 改 **`#E89300`**（白底 2.44:1 / 画布底 `#FBFCFD` 2.21:1，都过 2.0 线）。
只改这一个 hex，其余 7 色不动；配色顺序与语义不变。

## 三、收工

- `selfcheck FAIL=0`；10 套件只增不减（基线 **341**）；四行汇报。改完 X 会复跑探针（prepend 前后折叠态与顶边、
  9 月分隔行屏幕位移），再由 A 复测配色/截图。
