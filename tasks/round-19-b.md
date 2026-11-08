# 任务书 · 第 19 轮 · 线 B（第 18 轮真机复看整改：中线 / 饼图点击 / 表头跟视口 / 上拉加载 / 配色）

> 派发：X（2026-10-02，需求方真机复看 5 条）｜基线：`2372f3a`（干净）｜口径出处：`docs/76` §十
> 能改：`pages/**` 的 `.js/.wxml/.json`、`utils/**`（含 `config.js` 的颜色常量）、`tools/local-test/**`、`docs/10`；
> **不许碰** `.wxss`、`docs/50/70/76/80`、`cloudfunctions/**`。开工前 `selfcheck FAIL=0`；收工 `FAIL=0`、用例只增不减、四行汇报、不要自己提交。

## B19-1 柱状图：**中线整体下移**（需求方第 1 条）

- `utils/ledger.js` 的 `barLayout()`：中线 `mid` 由 `height / 2` 改为 **`height * 0.62`**（比例进 `CONFIG.ledger.barMidRatio`，默认 0.62）。
- 读数带 `chartReadBandPx = 40` 与"零数据不画"不变；收入柱可用高度 = `mid − 40 − 12`（变大 → 柱子更高更好看），支出柱 = `height − mid − 12`（够放小额支出）。
- 用例 **P-120**：`mid ≈ 0.62 × height`；同一份数据下收入柱比改动前高；柱顶仍 ≥ 读数带。

## B19-2 饼图点击无反应（需求方第 2 条）—— 坐标来源要**兜底 + 换算**

真机给的很可能是页面坐标（或放在 `touches` / `changedTouches` 里），现在只认 `detail.x/y`，于是命中恒空。

1. 坐标链：`detail.x/y` → `touches[0].x/y` → `changedTouches[0].x/y`，取第一个有效值。
2. 若坐标不在画布内（`x<0 || x>w || y<0 || y>h`）→ 视为**页面坐标**，减去画布左上角；画布左上角用
   **单独一次** `wx.createSelectorQuery().select('#ledgerPieCanvas').boundingClientRect()` 量（**单独 query，不许链式** —— U-17 的坑），量不到就按画布内处理。
3. 命中失败（圆外/空白）仍收起；命中逻辑、气泡位置与 `hitPie()` 不变。
- 用例 **P-118**：四种输入（`detail` 画布内 / `touches` / `changedTouches` / `detail` 带页面偏移）都要命中同一扇区；点圆外仍收起。

## B19-3 表头跟视口**重做**（需求方第 3 条）—— 不再依赖 IntersectionObserver

真机表现：往下滚看 9 月了，表头还停在 10 月。根因：观察者在分隔行**渲染前**建立、且只在"越界瞬间"回调。

1. **删** `setupMonthObserver` / `onMonthObserver` / `pickHeaderMonth` 这套。
2. 新增 `measureMonthOffsets()`：一次 query 拿
   `selectAll('[data-part="month-separator"]').boundingClientRect()` ＋ `select('.ledger-stream').boundingClientRect()` ＋ `.scrollOffset()`，
   算出每个月分隔行的**内容绝对偏移** `absTop[month] = rect.top − streamRect.top + scrollTop`，缓存到 `this.monthOffsets`。
   调用时机：初始列表渲染后（`wx.nextTick`）、每次追加/上拉后、折叠/展开切换后、`onReady`。
3. `onStreamScroll` 里用 `headerMonth = 最后一个 absTop[month] ≤ scrollTop + 4 的月份`；变了才 `applyHeaderMonth()` ——
   **只 setData 文本/数字**（`month/monthText/overview`），**不许碰 `days` 与 `streamScrollTop`**。
4. 用例 **P-111 改写**：喂 `monthOffsets + scrollTop` 断言表头切换与"不碰 days/scrollTop"；模拟器用**真实滚动事件**再验一次（滚到 9 月分隔行进入视口顶部 → 表头变 9 月；滚回去 → 变 10 月）。

## B19-4 上拉：加载**更新的月份**（需求方第 5 条）—— prepend + 保位置

1. `summary.wxml` 加回 `bindscrolltoupper="onStreamTop"`。
2. 新增 `prependNextMonth()`：目标 = 当前**头部月**的下一月，上界 = `ledger.currentMonth()`；取数（overview + list 首页）→
   `ledger.mergeEntries()` 合并（已含去重/倒序）→ 重建 blocks → **锚定滚动位置**：
   记旧 `scrollHeight`（滚动事件 detail 里有），`setData` 后 `wx.nextTick` 量新 `scrollHeight`，
   令 `streamScrollTop = 当前 scrollTop + (新 − 旧)`（沿用现有"先 −1 再 +1"的触发技巧），**视图不许跳**。
3. `onStreamTop` 只在 `streamMoved`（确实滚动过）且头部月 < 当前真实月时触发；已是最新月 → 顶部提示「已是最新月份」。
4. 用例 **P-119**：prepend 后 `entries` 只增、头部月变新、`scrollTop` 按高度差平移、到当前月不再请求。

## B19-5 统计配色提亮（需求方第 4 条）—— 只改图表色，不动状态/文字色

`utils/config.js` 的 `CONFIG.ledger`：

| 常量 | 现值 | 改为 |
| --- | --- | --- |
| `chartIncomeColor` | `#2E7D32` | **`#43A047`** |
| `chartExpenseColor` | `#C77800` | **`#F57C00`** |
| `chartIncomeActiveColor` | `#1B5E20` | `#2E7D32`（描边仍比填充深一档） |
| `chartExpenseActiveColor` | `#8A4B00` | `#E65100` |
| `chartPalette` | `['#2E7D32','#3D6FD8','#C77800','#6B7280','#1B4FBF','#7EDA84']` | **`['#43A047','#5B8FF9','#F5A623','#9C8FD4','#4DB6AC','#FF8A65']`**（顺序 = 用途固定） |

约束：**状态色 / 欠款红 / 文字色一律不动**（`docs/76` §2.1 是唯一准绳）；扇区之间肉眼可区分；对比度由 A 复核并给数字。

## 收工

- `selfcheck FAIL=0`；10 套件只增不减（基线 **338**）；四行汇报：做了什么 / 产出文件路径 / 待确认 / 下一步。

## B19-6 参考图对齐（需求方 2026-10-02 给的「记账本」统计页截图）

> 口径：这张图是**统计页的视觉基准**。以下 4 条照它做；**不做的**写在最后。

1. **圆环图**（替换实心饼）：`drawCircle` 改**圆环**（内径 = 半径 × **0.55**，扇区之间留 1px 白缝）；片色用 B19-5 的新亮色板。
2. **引线标签（只标前 2 名）**：占比最高的 2 个用途，左右各一个「**用途 xx.x%**」标签（32rpx 深灰），从扇区中线画 1px 浅灰引线；其余用途不给常驻标签（靠图例 + 点击气泡）。
   ⚠️ 这条**取代**"图上不写字"的旧口径（只放开这 2 个标签，别多）。
3. **图例列表**（按参考图加回）：圆环下面 4 行，用途固定顺序 —— 图标 + 名称 + **比例条**（长度 ∝ 占比、同色系）+ **金额** + `›`；**整行可点** = 选中该用途（等同点圆环：高亮扇区 + 出气泡）。名称/金额沿用 `.ledger-ellipsis`。
   ⚠️ **方向反转提示**：这正是第 17 轮你让删的"用途文字明细"的**图形化版**（带比例条、可点，不是纯文字堆）——要删只需说一声。
4. **柱状图加刻度与网格**：左侧 **3 档 Y 轴刻度**（`¥0 / ¥中值 / ¥最大`，32rpx 浅灰）+ 对应 **3 条极浅网格线**；柱填充用浅一档的同色（选中柱加深 = `activeIndex` 那根）；**读数带 40px 与"零数据不画"不变**。
5. **提示框换成深色 + 选中虚线**（样式部分归 A）：白底气泡 → **深色提示**（深灰底、白字、金额用浅绿/浅橙、下方 8px 小三角 tail）；被选中的柱/扇区画一条**竖直虚线**指过去（虚线只画在读数带以下、不碰柱子像素——U-19 的约束不变）。

**不做的两条**：① 参考图里的「每日对比」日维度第二张图（我们的数据是月维度）；② 7 档刻度（画布小 + 适老字号 ≥32rpx，3 档够）。
