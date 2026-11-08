# 任务书 · 第 17 轮 · 线 B（账面 / 年度统计收美 · 开发）

> 派发：X（2026-10-01）｜开工基线：以 `git log --oneline -1` 为准（写任务书时 = `50a6908`，工作区干净）
> 口径出处：`docs/76-todo.md` §八（需求方 2026-10-01 已定稿）｜本轮**预计不动云函数**（第 7 条见 §三）
> 开工前：`git status` 干净 → `tools\selfcheck.ps1` 必须 `FAIL=0`；收工：自检 `FAIL=0`、用例只增不减、四行汇报。

## 零、边界

| 你能改 | 你不许碰 |
| --- | --- |
| `pages/**` 的 `.js/.wxml/.json`、`utils/**`、`tools/local-test/**`、`app.json`、`docs/10` | **任何 `.wxss`**（线 A）、`cloudfunctions/**`、`docs/50/70/76/80` |

- **引库政策（需求方 2026-10-01 追加口径）**：**可以引第三方库来辅助实现**，但**不许影响原有架构** —— ① 不替换 / 不绕过现有自制组件（`components/top-nav`、`components/bottom-nav`）、路由与页面结构；② 不许用库自带 token 全局覆盖适老字号 / 色值（`utils/config.js` 仍是唯一准绳）；③ 依赖必须**局部、可整体移除**；④ 汇报必须写：库名 + 版本 + 许可 + 落盘路径 + 新增字节 + 摘除方法；出现 npm 构建产物（`miniprogram_npm`）或 `project.config.json` 变更 → 交 A 执行并留证据；⑤ 用例只增不减，8 条行为判据（12 命中层 / 不用坐标换算 / 零数据不画柱…）不因引库放宽。推荐"自绘为主、库为辅"。
- 不派子智能体；**不要自己提交**；WXML 不许新增字面量 `style="…"`（只允许数据驱动的 `style="{{…}}"`）。
- 已拍死：**零数据格 = 空白（点击收起气泡）**；气泡金额与全年合计**同用 `shortMoney`**；支出柱色**沿用 `CONFIG.ledger.chartExpenseColor`**（现 `#C77800`，要改也只是改这一处常量）。
- 改了对外口径必须同步页头注释（本项目已三次因注释没跟上翻车）。
- X 已核：`oilRequest` 本地 = 云端（44774 B / `57C359B89027`），**待接的根因不预先假设** → 先做 §一、§二、§四，等 X 闸门的真云回放结论再动 §三。

## 一、年度统计页（B17-1 ~ B17-3）· `pages/finance/ledger-stats/`

| # | 做什么 | 口径（判据） |
| --- | --- | --- |
| B17-1 | **只留图**的结构改造 | ① WXML 删掉卡片标题（`{{chartMode === 'bar' ? '十二个月收支柱状图' : '全年已确认收入用途占比'}}` 那一行）与**两张文字明细卡**（`data-part="month-text-fallback"`、`data-part="category-text-fallback"` 整块删）；② 图表卡里只留：右上角 88rpx 透明切换图标（`tag tag--xl` + `icons.switch`，行为/aria 不变）、canvas、气泡（`ledger-tip`）、`loading` 文案、圆形空态文案；③ canvas **去掉 `bindtap="onChartTap"`**；④ 页面里删掉柱状图坐标命中链路（`onChartTap`、`this.barHits`、页面侧 `ledger.hitBar` 调用）——`utils/ledger.js` 的 `hitBar` 与**它已有的用例保留**（用例只增不减），页面不再调用 |
| B17-2 | **12 个透明命中层** | canvas 上盖一层 `class="ledger-hits"`（`wx:if="{{chartMode === 'bar'}}"`），里面 `wx:for="{{overview.months}}"` 渲染 **12 个** `class="ledger-hit"`：`data-index="{{index}}"`、`data-part="annual-hit"`、`bindtap="onHitTap"`、`aria-label="{{item.label}}收支明细"`；**不用 canvas 坐标换算**，只认 `data-index` |
| B17-3 | 点格出气泡 / 收起 | `onHitTap`：`index` 取 `data-index`；**同格再点 → 收起**；**该月 income、expense 都是 0 → 视为空白 → 收起**；否则显示 `chartTip = { index, incomeText: '收 ' + shortMoney(income), expenseText: '支 ' + shortMoney(expense) }`（**注意 `shortMoney` 自带 `¥`，别再拼 `¥`**）；`chartTipStyle` 按格定位：第 i 格中心 = `((i + 0.5) * 100 / 12).toFixed(4) + '%'`，`transform:translateX(-50%)`；第 1 格改 `left:0`、第 12 格改 `right:0;left:auto`（都不加 `translateX`）防溢出；`top` 贴画布顶部（气泡在该格上方）。清气泡时机：切图模式（两个方向）、切年份、数据重载 |

## 二、年度统计页绘图与金额（B17-4 ~ B17-5）

| # | 做什么 | 口径（判据） |
| --- | --- | --- |
| B17-4 | **上下镜像单柱**重写 `drawBars` | ① 每格 1 根柱**居中**：`gap = width / 12`、柱宽 = `26rpx` 换算 px（`wx.getSystemInfoSync().windowWidth / 750`，兜底 375），**不写死 px**；② 中线 = `height / 2`，收入自中线向上（`chartIncomeColor`）、支出自中线向下（`chartExpenseColor`）；③ 纵向比例 = 12 个月 `max(income, expense)` 的最大值（保底 1），上下各留 ≥12px 余量；④ **income、expense 都为 0 的月份两根都不画**（连 1px 都不留）；⑤ **全文件不许再出现 `fillText`**（源码级断言）；`drawCircle` 不改（本来就没文字） |
| B17-5 | **金额口径** | `overviewView` 里全年合计三块（`incomeText / expenseText / balanceText`）改走 `shortMoney`；WXML 三行金额挂 `class="ledger-amount"`（给 A 的"不换行"钩子）；气泡金额同口径（见 B17-3）。月份明细数据字段可保留（不再渲染），别删 `overview.months` 的原始数值 |

## 三、账面页（B17-6 ~ B17-7）· `pages/finance/summary/`

| # | 做什么 | 口径（判据） |
| --- | --- | --- |
| B17-6 | 抬头**整块可点** | `bindtap="onToggleIncomeScope"` 与 `aria-label` 从「本月收入 / 本年收入」那行小字**挪到整块** `class="ledger-primary"`（`data-part="primary-income"` 保留）；**内层不能再留同一 `bindtap`**（防一次点击触发两回 = 什么都不切）；可点高度 ≥88rpx 由 A 的样式保证 |
| B17-7 | **跨月滚动重做**（单月替换 + 整页同月 + 双向） | 见下方细则 |

### B17-7 跨月滚动细则（这是本轮最容易翻车的一条）

**模型**：整个页面按"单月"走 —— 流水列表**只装当前标题那一个月**；标题 / 顶部统计 / 列表**一起换**（走和 `changeMonth` 同一条取数路径：`ledgerList` 的 `overview` + `list`）。**先取数成功再切**，失败保持原月 + `toastError`。

1. 新增 `switchStreamMonth(delta)`：`target = ledger.shiftMonth(this.data.month, delta)`；`delta < 0` 时 `target` 早于 `CONFIG.ledger.earliestMonth` → 直接返回；`delta > 0` 时 `target` 晚于 `ledger.currentMonth()` → 直接返回（上界 = 当前真实月）。
2. 取数：目标月的 `{action:'list', month, type: this.data.typeFilter, confirmState: this.data.confirmState, pageSize}` + `{action:'overview', month, rankBy}`；**两个都成功**才 `setData`（`month / monthText / overview / days / nextCursor / hasMore / streamScrollTop: 0`）+ `saveCache(rawOverview)`；任何一个失败 → 原样不动 + `toastError`。
3. **预取 1 屏**：`onStreamScroll` 里用 `e.detail.scrollHeight - e.detail.scrollTop - H`（H = 流水区高度，`wx.createSelectorQuery().in(this).select('.ledger-stream')` 在 `onReady`/`onShow`/折叠切换后量一次）算"距底距离"：≤ H 时预取**上一月**；`scrollTop ≤ H` 时预取**下一月**（预取 = 静默跑第 2 步的两个请求，存 `this.streamPrefetch = { key, at, overviewRaw, listData }`，key 含 month/type/confirm/rankBy，30s 过期）。边界触发时命中缓存 → 直接切。
4. 触发：`bindscrolltolower`（`onStreamEnd`）：本月还有下一页 → `loadList(false)`；翻完 → `switchStreamMonth(-1)`。新增 `bindscrolltoupper="onStreamTop"` → 用户确实向下滚过（`this.streamMoved`，`scrollTop > 88` 才算）才 `switchStreamMonth(1)`。
5. **防抖**：切换成功后上锁 `this.streamSwitchLock = true`，直到下次 `onStreamScroll` 显示已离开上下边界各 88rpx（`88 < scrollTop < scrollHeight - H - 88`）才解锁；再加 800ms 时间锁兜底（防"切完还贴在边界 → 立刻反向切回"的乒乓）。
6. 文案：`hasMore=false` 且已到 `earliestMonth` → 「已到最早可查月份」；其它月翻完 → 「继续下滑看上一月」（替换现在的「已到底」）；预取未完成就贴到边界 → 保留旧内容 + 「正在加载…」。
7. `changeMonth`（左右箭头 / 月份选择器）保持原样，就是"整页单月切"的权威入口；`loadPreviousMonth` 删除（新函数取代）。

## 四、订单页第 4 圈（B17-8）· `pages/staff/requests/`

- 页面侧**先复现**：点第 4 圈「待接」→ 请求 `oilRequest.list` 带 `status='pending'`（`P-99` 已锁，先跑一遍确认现状）；把**空态文案**改成随圈变化：`pending` → 「没有待接订单」、`inProgress` → 「没有进行中订单」、`pendingConfirm` → 「没有待确认订单」、纯 `all` → 「还没有订单」；有任何时间/关键词/欠款/弹层筛选生效时统一「没有匹配的订单」。
- 补页面用例（见 §五）：点待接 → 发出 `status=pending` ＋ 该圈高亮为 `chipOn` ＋ 空态文案正确 ＋（有数据时）列表按返回渲染。
- **云函数一个都不许动**。X 闸门会先跑真云回放（`scope:'all'` + `status:'pending'`）：若结论是页面侧问题，X 把证据贴给你、你按证据修；若结论指向云函数，等 X 另发指令。

## 五、用例（只增不减；基线：10 套件 **322** 结果，页面 P-01~P-102 / 账本 L-01~L-35）

- **改 `P-100`**（现在是 append 语义，必须重写成新口径）：单月替换（旧月条目被替换、不追加）＋ 标题/统计/列表同月（断言请求参数与 `monthText` 一致）＋ 双向（到底 → 上一月；回顶 → 下一月）＋ 边界（`earliestMonth` / 当前真实月都不再发请求）＋ **预取命中不重复请求** ＋ 取数失败不切标题 ＋ 防抖（贴边界不反复切）。
- **改 `P-101`**：月/年切换的绑定改到整块 `.ledger-primary`，内层**没有**第二个 `bindtap`（源码级断言），aria 文案不变。
- **改 `P-98`**：气泡断言换新语义 —— 12 个命中层、点第 i 格出该月「收 / 支」、**同格再点收起**、**零数据格 = 空白收起**、页面里**不再有** `onChartTap` 坐标换算。
- **新增 `P-103`**：年度页只留图 —— WXML 无「十二个月收支柱状图」标题、无两张文字明细卡；`ledger-hits` 恰好 12 个 `ledger-hit`；canvas 上没有 `bindtap`。
- **新增 `P-104`**：镜像柱几何 —— 12 格均分、柱宽 = 26rpx 换算值、零数据月不产生 `fillRect`、`ledger-stats.js` 全文无 `fillText`。
- **新增 `P-105`**：全年合计三块走 `shortMoney`（<1 万整数 / `¥1万` / `¥1.2万` 三档）＋ 挂 `ledger-amount` 类；气泡文本是 `收 ¥…`（不出现 `¥¥`）。
- **新增 `P-106`**：订单页待接端到端（参数、`circleKey` 高亮 `chipOn`、空态文案、返回数据渲染）。
- 几何若抽到 `utils/ledger.js` 里 → 在 `run-ledger.js` 加 **L-36**（否则并入 P-104）。

## 六、给线 A 的样式钩子（先在汇报里列清，X 过闸后 A 才开工）

| 钩子 | A 要做的 |
| --- | --- |
| `.ledger-hits` / `.ledger-hit` | 绝对定位覆盖 canvas 整块；`display:grid; grid-template-columns:repeat(12,1fr)`；透明、无背景、无边框；层级在 canvas 之上、`.ledger-tip` 之下 |
| `[data-part="annual-chart"]` | 高度 400rpx → **520rpx**；卡片顶行标题已删，重锚"右上角图标"相关选择器（别让旧 `> view:first-child` 规则套到命中层上） |
| `.ledger-amount`（年度页） | `white-space:nowrap`（三块合计不换行） |
| `.ledger-primary` | 整块可点：`min-height:88rpx` + `:active{opacity:.62}`；**删掉 `border-bottom: 2rpx solid currentColor`**（第 92 行那条下划线） |
| `.ledger-metrics` / `.ledger-rank` | 三小项等宽居中、数字不换行；**删掉 `.ledger-rank` 的 `border-top` 横线**（三小项下面那条） |

## 七、收工

- `tools\selfcheck.ps1`（Windows PowerShell 5.1）**`FAIL=0`**；`node tools/local-test/run-*.js` 全绿、**结果数只增不减**。
- 改动文件路径 + 用例前后数量 + `git diff --stat` 交回 X；**别改 `docs/76`**、不要自己提交。
- 四行汇报：做了什么 / 产出文件路径 / 待确认 / 下一步。

## 八、X 闸门结论（2026-10-01，X 填）

- 交付核实：9 文件 `+846 / −253`、零 `.wxss`、零云函数；双解释器 `FAIL=0 / WARN=2`（WARN① 命中层样式等 A、WARN② 旧 `shiftList`）；10 套件 **322 → 326**（页面 98 → 102）。
- 真云回放（admin 登录态，`cli.bat auto` + automator，`%TEMP%\r17-pending-probe.js`）：云端 `list{status:'pending'}` → **ok=true / 1 条 pending**（全部 10 条）；页面点第 4 圈 → `circleKey=pending`、**渲染出该条**、空态「没有待接订单」→ **原始"圈4 无效果"不复现，不派返工**（证据 `docs/80` §三十三）。
- 待你处理的只剩：A 的 `.wxss`（`ledger-hits` / `ledger-hit` / canvas 520rpx / 抬头去线）—— 已交 A。
