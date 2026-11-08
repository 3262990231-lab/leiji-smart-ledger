# 任务书 · 第 19 轮 · 线 B 微补丁 2（U-23：上拉锚定改**屏幕坐标闭环校正**）

> 派发：X（2026-10-02，微补丁 1 复验后）｜基线：当前工作区（微补丁 1 已提交）
> 只改 **`pages/finance/summary/summary.js`**（+ `run-pages.js` 用例）；不许碰 `.wxss`、云函数。
> 收工：`selfcheck FAIL=0`、用例只增不减、四行汇报；不要自己提交。

## 一、问题（X 实测，`docs/80` §四十五）

微补丁 1 已经把**折叠翻转**抑制住了（`collapsed` 全程 false ✅），但"位置不跳"还差 **113.5px**：

```text
前: streamTop=374.2  9月分隔行屏幕 top=427.2   scrollTop=0
后: streamTop=466.5  9月分隔行屏幕 top=540.7   scrollTop=977.47
```

分解：① **抬头统计卡换月后变高 +92.3px**（10 月与 9 月的排行行数不同，卡片高度跟着变）把流水区整体推下去；
② 锚定用"末尾哨兵底边高度差"算补偿，差值里混进了 `loadingMore` 占位行的出现/消失（约 21px）。
两笔都不该由"猜高度"去补 —— 直接**按屏幕坐标闭环量**。

## 二、改法：锚定 = 屏幕坐标闭环（最多 2 轮迭代，|Δ| ≤ 1px）

1. prepend 前记锚点：优先取**当前视口里第一个可见的月份分隔行**（没有就取第一张日卡）的屏幕 `top`（`boundingClientRect`），
   记作 `anchorTop` 和 `anchorSel`（用**类选择器 + 索引**定位，属性选择器在这版取不到 —— 见 U-17 的坑）。
2. prepend 完成（`days` setData + 表头/统计尘埃落定 + `loadingMore` 收掉）后，再量**同一个锚点元素**的屏幕 `top`，
   差值 `d = topAfter − anchorTop`；`streamScrollTop = streamScrollTop + d`（沿用"先 −1 再 +1"的触发技巧），`beginAnchorAdjust()` 照旧。
3. `wx.nextTick` + 120ms 后再量一次：若 `|d| > 1` 且迭代 < 2，再补一次；仍差 > 4px 就在汇报里如实写（别硬凑）。
4. 锚点元素在 prepend 后若被"月份分隔行的插入"挤掉了（比如它本身就是 9 月分隔行，而现在前面多了 10 月），
   **按"元素引用"量**（`selectAll('.ledger-month-sep')[i]` 用**插入后的索引**：原索引 + 新增月份数）——别用 "first"。
5. 其余口径一个字不改（折叠抑制窗、表头跟随、失败保持现状、`earliestMonth`/当前月边界）。

## 三、用例与验收

- 新增 **P-122**：prepend 的闭环锚定 —— 断言"锚点元素 prepend 前后屏幕 top 差 ≤ 1px"（用页面注入的量测桩），
  并断言迭代次数 ≤ 2、失败时如实返回差值。
- X 会用 `%TEMP%\r19b2-probe.js` 的同一场景复跑：**展开态 + 顶部 → prepend**，要求
  `collapsed` 不变、`9 月分隔行` 屏幕 top 差 **≤ 4px**、`streamTop` 变化由闭环吸收（不要求 streamTop 不变）。
- 现有 P-121 不许删（只增不减）。
