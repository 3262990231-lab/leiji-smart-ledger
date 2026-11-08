# 任务书 · 第 17 轮 · 线 B 补丁（气泡定位 + 字号，U-17）

> 派发：X（2026-10-01，A 交付后的复验）｜基线：`dc5006d` + A 的 `.wxss`（同一工作区）
> 你只改 **`pages/finance/ledger-stats/ledger-stats.js` 与 `ledger-stats.wxml`**（不许碰 `.wxss`、不许碰云函数）。
> 收工：`selfcheck FAIL=0`、用例只增不减、四行汇报；**不要自己提交**。

## 一、问题（X 用模拟器独立复现，`%TEMP%\r17-tip-probe2.js`，2026-10-01）

点第 10 格（有数据月）后：

```text
chartTipStyle = "position:absolute;left:79.1667%;transform:translateX(-50%);top:290px;"
canvas（页面坐标） T290 ; 卡片（chart-panel） T274  →  画布相对卡片只差 16px
tip.offset   = { left: 251.7, top: 564 }  size = { w: 100.1, h: 32.4 }
tip.style.top = 290px          ← 直接用了"画布的页面绝对坐标"当"卡片内偏移"
tip.amount.fontSize = 14px     ← = 28rpx，低于 32rpx 适老下限
```

结果：气泡贴在**画布底边**（564 ≈ 画布 B560）并越出卡片，而不是"该格上方"（`docs/70` U-17；A 的截图
`%TEMP%\a17-3-tip.png` 同样可见）。根因：`drawChart()` 里
`page.canvasOffsetTop = info.top − panel.top` —— 这版 DevTools 的第二个 `.select('[data-part="chart-panel"]').fields({rect:true})`
取不回面板 rect，`panel.top` 落成 0，于是把 **画布页面坐标 290** 当成卡片内偏移存了下来（应≈16）。

## 二、修法（二选一，但**必须不再依赖"面板 rect"**）

1. **推荐**：给 canvas + `.ledger-hits` + `.ledger-tip` 套一层 `position:relative` 的包装 `view`
   （类名如 `ledger-chart-wrap`，由 A 加样式），气泡的 `top` 直接给固定锚点（如 `top:0` 或 `4rpx` 换算值）——
   与第 17 轮"**不用 canvas 坐标换算**"的精神一致；`canvasOffsetTop` 这条量测整段删掉。
2. 或者：把两次 `fields()` 拆成**两个独立 query**、各自判空后再算差值，并为"面板 rect 拿不到"写兜底
   （兜底值 = 卡片 padding-top 20rpx + 画布 margin-top 12rpx = 32rpx 的 px 换算），**并加用例锁住兜底**。

字号：WXML 里气泡的两个金额 `<text class="ledger-amount" …>` **加 `fs-32`**（刻度类；`.ledger-amount` 只管不换行）。

## 三、验收（X 会用同一支探针复跑）

1. 点第 10 格后：`tip.offset.top` 落在**画布顶边附近**（≈ canvas top ± 8px），`tip.bottom ≤ 卡片 bottom`（不出卡）；
   首/尾格（第 1 / 第 12 格）水平不溢出。
2. `tip.amount` 的 `font-size ≥ 16px`（=32rpx）。
3. `selfcheck`（PowerShell 5.1）**`FAIL=0`**；用例只增不减（建议加 **P-107**：气泡 `top` 来自固定锚点 /
   断言不再出现 `canvasOffsetTop` 这类"画布坐标"变量）。
4. 汇报四行：做了什么 / 产出文件路径 / 待确认 / 下一步。改完由 **A 复测**（A 的 `.ledger-tip` 外观不动）。
