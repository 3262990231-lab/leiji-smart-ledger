# 任务书 · 第 17 轮 · 线 A（账面 / 年度统计收美 · 样式与验证收口）

> 派发：X（2026-10-01）｜**开工前提：X 过闸通知**（B 交付 + 双解释器自检 + 真云回放结论）
> 你能改：`project.config.json`、`**/*.wxss`、`docs/50/70/80`、DevTools/preview；**不许碰**：云函数、`utils/**`、业务 `.js/.json`、`docs/76/77/79`、`tasks/**`（只读）
> 收工：`selfcheck FAIL=0`、preview `CLI_EXITCODE=0`、证据进 `docs/80`、四行汇报。

## 一、年度统计页样式（A17-1）· `pages/finance/ledger-stats/ledger-stats.wxss`

| # | 事项 | 判据 |
| --- | --- | --- |
| A17-1 | canvas 加高到 **520rpx** | `[data-part="annual-chart"]` 的 `height: 400rpx` → `520rpx`；宽度仍 100%、圆角/浅底保留 |
| A17-2 | **12 格透明命中层** | 新增 `.ledger-hits`（`position:absolute; inset:0; display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); z-index:2; background:transparent`）与 `.ledger-hit`（`background:transparent; border:0`，无 padding/margin，保证每格真 1/12 宽）；`.ledger-tip` 保持 `z-index:3`、`pointer-events:none` 不动 |
| A17-3 | 卡片顶行**只剩图标** | B 已删标题行 —— 旧规则 `[data-part="chart-panel"] > view:first-child {...}` 必须**重锚或删除**，不能让命中层/画布吃到那条 `min-height:88rpx / padding-right:104rpx`；右上角 88rpx 透明点击区（`.tag--xl`）保持**无白框、无阴影、无胶囊**（crop 截图给证据） |
| A17-4 | 金额不换行 | 年度页三块合计的 `.ledger-amount` 补 `white-space:nowrap`（字数长时允许缩字号由你定，但不许换行、不许撑破卡片） |

## 二、账面页抬头样式（A17-2）· `pages/finance/summary/summary.wxss`

| # | 事项 | 判据 |
| --- | --- | --- |
| A17-5 | **删下划线** | 删掉 `.ledger-primary > .ledger-rank__head > view:first-child` 的 `border-bottom: 2rpx solid currentColor`（第 92 行那条）；同一条规则里的 `min-height:88rpx` + 居中保留 |
| A17-6 | 整块可点 | `.ledger-primary` 自己补 `min-height:88rpx` + `:active{opacity:.62}`（B 已把 `bindtap` 挪到整块；样式上要让人看得出能点，但**不许再出现任何横线/下划线**） |
| A17-7 | **删三小项下面的横线** | 删掉 `.ledger-rank` 的 `border-top: 1rpx solid rgba(31,35,41,0.1)`（三小项下面那条分隔线）；`.ledger-metrics` 三格等宽居中（`repeat(3,minmax(0,1fr))` 保持）、金额数字 `nowrap` |
| A17-8 | 复核 | 折叠摘要条（`入 / 出 / 待`）与展开态的抬头区，**两张截图都不许出现横线/下划线的观感**；若真机截图显示另有来源，按「抬头区域不得出现任何横线」清干净并说明出处 |

## 三、订单页与其余（A17-9）

- 第 4 圈「待接」若 X 的真云回放结论指向**触控/布局**（如圈被压扁、点击区被盖），按证据调 `.circle` / `.circles` 的 `.wxss`；否则不动。
- 若 B 报告新增样式钩子（看 B 的汇报表），一律在本轮一并落地。
- **若 B 引了第三方库**：由你执行 npm 构建（如 `miniprogram_npm`）/ `project.config.json` 变更，并把**包体字节增量、构建步骤、License 落盘路径**写进 `docs/80`；库不许改变现有自制组件与适老字号体系。

## 四、验证与收口（A17-10）

**开工前提已满足**：B 已交工、X 闸门已过（双解释器 `FAIL=0 / WARN=2`，10 套件 326；真云回放「待接」不复现，证据 `docs/80` §三十三）。当前唯一的 WARN 就是 `ledger-hits` / `ledger-hit` 还没有样式 —— 那是你这一步的活。

1. `tools\selfcheck.ps1`（Windows PowerShell 5.1）**`FAIL=0`**；`tools\local-test\run-*.js` 全绿（数字报给 X）。
2. DevTools：`cli.bat preview` → **`CLI_EXITCODE=0`** + 包体字节数；截图至少 5 张（写进 `docs/80`）：
   ① 年度页柱状图（含 520rpx 画布 + 右上角图标）；② 年度页圆形图（无文字明细）；③ 点某格的气泡 + 再点收起；④ 账面抬头展开态（无横线、整块可点）；⑤ 订单页点第 4 圈「待接」后的高亮 + 空态/列表。
3. **preview 必查（第 17 轮新增）**：① 命中层是 **12 等分**、每格点击都出对应月份气泡（首尾格不溢出）；② **内容不满一屏的月份，进页面不许自己切月**（列表短时 `scrolltolower` 可能误触发 —— 若复现，记进 `docs/80` 交 X，由 B 补"确实滚过才切"的守卫，你不要改 `.js`）；③ 抬头展开/折叠两态都不出现横线，三小项等宽。
4. `docs/80` 追加「第 17 轮 · A 验证」小节（命令 + 原始输出 + 未验证项）；`docs/50` 如需同步用例结果就同步；新问题先登记 `docs/70`。
5. 真机结论：需求方反馈原样记录；**机型 / 系统 / 微信版本没有就写"未采集"**，不许写成"真机通过"。
6. 四行汇报：做了什么 / 产出文件路径（含字节数）/ 待确认 / 下一步。

## 五、B 补丁后的复测（A17-11，2026-10-01 追加）

B 已修 U-17（气泡 `top` 改**固定锚点 0**、锚点容器 `ledger-chart-wrap`、金额挂 `fs-32`）；X 已用探针独立复测通过：
`tip.offset.top=290` = 画布顶（画布 T290）、`font-size=16px`（=32rpx）、同格再点收起 ✅（证据 `docs/80` §三十六）。

你要做两件小事：

1. **收类规则**：给 `pages/finance/ledger-stats/ledger-stats.wxss` 补
   `.ledger-chart-wrap { position: relative; }`（B 目前是数据驱动内联样式顶着，类名没规则 → `selfcheck` 第 7 项
   WARN「`ledger-chart-wrap` 无样式」）。补完两个解释器都应回到 **`FAIL=0 / WARN=1`**。
   ⚠️ **不要动 `.ledger-hits` 的 `top:32rpx`**（它相对卡片定位，跟包装层无关）。
2. **复测 + 证据**：`cli.bat auto` 打开年度页点第 10 格截图（气泡贴画布顶、不越出卡片）；`selfcheck` 两个解释器的数字；
   `cli.bat preview` 的 `CLI_EXITCODE` + 包体字节 —— 三样追加进 `docs/80`，跑完 `cli.bat close` 释放 `:9420`。
