# JADE-03-A05-R4-R3 · 统计页量化返修（抬头压缩／按日柱宽／支出构成环／内字归位／可切换提示／拖动点读／客户点读区重做）

> 2026-10-08｜X 签发，待需求方转交 A。用户原话五条：①预览不要推手机只要二维码；②统计表头空间太大、PDF 更靠上；③柱子太细、应显示月份；④收支都做统计＋内字缩小号；⑤按标准量化数值；补充三条：粒度文字改成"按日/切换日月"（按月同理）、2026 后加"年"、点图可按住左右选择、客户统计点读照 S48 截图（删第二个框）。**"默认改按月"已被用户撤回**（"我才发现按日可以切换"）。

## 1. 身份、基线与开工

A 完整前端，X 统筹/复验。起点＝当前 **R4-R2 未提交候选**；HEAD 仍是 `db77f66`，**不能只用 HEAD 判断源码版本**。先核[本包基线](jade-03-a-r4-r3-baseline.json)：10 个白名单文件字节/SHA 与四份输入。R4-R2 的 6 个文件（bottom-nav.js/.wxml、ledger-stats.wxml、三个 runner）**不回退**。无后端、无公开组件接口、无 config 变化；收到本任务可直接按白名单开工，无需重复四项复述。漂移先报告，不覆盖他人修改。

## 2. 唯一目标

按用户反馈把**统计页**量化返修到 PDF 原值：抬头压缩、按日柱加宽可横滑、支出构成做环形图、卡内文字归位、抬头文案可读化、两张图支持按住左右拖动点读、客户点读区照 S48 重做。不改统计口径、请求、后端、权限与部署。

## 3. 必须输入

- [R4 标准](../docs/ui-redesign/visual-standard-r4.md)：§4.1 H02/H03/H05/H06、§5.1 T01–T08、§5.2 G01–G09、§5.3 G10–G15、§5.4 G16–G25，以及本包新增 §5.5。
- [PDF 全场景索引](../docs/ui-redesign/t2-page-standard-index.md) 原值行：S11-N005/N009/N011（抬头）、S11-N034..N068（轴与柱）、S11-N069..N073（图例）、S11-N077..N089（构成行与环心）、S45-N055..N060、S46-N054..N059、S47-N055..N060、S48-N045/N046/N054..N059。
- [统筹 COORD-09/COORD-10](../docs/ui-redesign/coordination.md)：卡住先检索；预览只出二维码（本包新增，X 侧执行）。
- R4-R1 实测原图 `tmp/jade-a05-r4-r1-x-review/preview/raw/money.png`（552×1193＝390×844 逻辑，比例 1.41538）：抬头≈279 高、按日柱实测 3px 宽——这是本包要消掉的两个数。
- history JH-15/16/20（`.length` 恒假、细节漏检、"引用美术标准必须点名具体页"）。

## 4. 准确白名单（10 个已有文件；另加 1 报告＋1 归档）

根：`C:/Users/180423/WeChatProjects/miniprogram-7`。只允许以下文件；未改者记录原 SHA：

| 文件 | 限定用途 |
| --- | --- |
| pages/finance/ledger-stats/ledger-stats.js | 抬头文案字段、按日柱宽/画布/初始滚动、拖动点读、支出环绘制与点选、把 asOfText 传组件；不动请求/口径/单位 |
| pages/finance/ledger-stats/ledger-stats.wxml | 抬头粒度文案绑定、图卡拖动事件、支出环结构、customer-trend 新 prop |
| pages/finance/ledger-stats/ledger-stats.wxss | 期间行热区（padding 12/负 margin 12、删 min-height:44）、支出环布局；不动其他卡几何 |
| components/customer-trend/customer-trend.js | 轴标题、点读区数据（平铺读数行＋说明）、拖动点读；`customerMetric` 受控与小写事件不变 |
| components/customer-trend/customer-trend.wxml | 点读区结构（标签＋选择框＋平铺读数＋查看文字数据＋说明）；删 `.customer-trend__tip` 框 |
| components/customer-trend/customer-trend.wxss | 点读区样式（标签 13、选择框 44/8/#84988C/16、读数行 14/23.8/padding 10 0、说明 13 muted）；图高 212 不变 |
| styles/jade.wxss | 抬头 label margin、趋势图例 12、构成金额 15/400、环心 22；不整体改公共类 |
| tools/local-test/run-jade-stats.js | 新增/改写断言（原 ID 只增不减） |
| tools/local-test/run-pages.js | 新增/改写结构断言（原 ID 只增不减） |
| tools/local-test/run-jade-user.js | 新增/改写运行取证 runner（原 ID 只增不减；输出仍写项目外、恢复守卫原样） |

新增报告 `tasks/delivery-jade-03-a-r4-r3.md` 与归档 `tmp/jade-a05-r4-r3/`。运行时日志/截图先写项目目录外 `jade-a05-r4-r3-*`，**本包 A 不运行微信**（单一所有者＝X）。不得改 X 原件/preview、云函数、config/app/路由、utils 业务代码、账单/订单/客户页、旧报告、76/77/80/规范/selfcheck/旧锁。不提交、不部署、不派代理、不发其他对话。

## 5. 编号实施步骤（全部数字取自 PDF 索引，不得凭观感改）

**R3-01 抬头压缩**（H05/H06＋S11-N005/N009/N011）

- `styles/jade.wxss`：`.jade .jade-statistics-hero-label` margin-top 18→**16**，并补 margin-bottom **8**（与数值 margin-top 7 折叠后＝8）；字号 13/400 保留（R4-D6 真机覆盖，PDF 原为 12）。
- `ledger-stats.wxss`：`.jade-stats-period` margin-top 4→**8**；`.jade-stats-period__text` 删 `min-height:44px`，改 `padding:12px 0; margin:-12px 0;`（热区高＝20.15+24＝**44.15**，布局仍 20.15）。
- 目标（390）：导航下沿→抬头下沿 **246.3±2**（＝PDF 243.17＋两条 13px 小字增量 3.1）；三胶囊顶距导航下沿 **229.3±2**（PDF 226.17）。当前实测约 279 → 本项消掉 ≈33px。
- 反例：靠删期间行、缩字号、减卡片内距过关，一律 FAIL。

**R3-02 抬头文案**（用户原话字面）

- 月模式期间文字 `2026年10月`，粒度段 `按日/切换日月`；年模式期间文字 **`2026年`**（改用 `statistics.periodText('year', period)`，不再是裸 `2026`），粒度段 `按月/切换日月`。
- 新增字段（如 `granularityLabel`）**只供抬头**；`utils/statistics.js` 的 `granularityText` 保持 `按日/按月`，卡内说明（`{{periodText}} · {{periodGran}}`）不动。
- 粒度热区 aria-label 改「切换按日与按月」；日期热区保持「选择统计期间」；两热区不互相覆盖。

**R3-03 按日柱宽与画布**（G03/G06）

- 新增常量 `MIN_DAY_STEP = 27.05`（＝10/0.37）；`layoutBars` 非按月分支 `step = Math.max(plot / rows.length, MIN_DAY_STEP)`，柱宽仍 `Math.min(10, step*0.37)`（得 **10**）。
- 按日 `canvasWidth = 38 + rows.length * MIN_DAY_STEP + 8`（31 天 ≈ 884.6 > 视口 278 → **图内横滑**）；按月维持 6 桶柱宽 10/组间 9/组内 3、万元、末月＝当前月、可左滑补更早 6 个月（G05）。
- 按日初始 `barScrollLeft`＝让**最后发生桶**（partial 优先）贴视口右缘：`clamp(left + index*step + step - viewport, 0, canvasWidth - viewport)`；跨月查看历史月时取该月末日。
- 横轴刻度仍 ≤4；轴刻度 12px muted、网格 divider 1px、月/日标签 12px。

**R3-04 支出构成环**（U-10、G10–G14）

- 与收入构成**同结构同规格**：环外径 98／内径 70（`ledger.pieLayout` + `innerRadius = r*70/98`），中心显示所选非零项 `shareText`（如 `42%`）＋短分类名 12px；右侧明细行：分类名 15/600、金额右对齐、行上下 12、divider。
- 数据＝`money.data.expenseComposition` 非零项（已有 filter），**不得发明数据**；点环与点行选中同一项、中心与高亮联动（G14）；0 支出显示「本期间暂无支出」且**不画环**（G12）。
- 颜色：支出按 ART 令牌稳定 key→色（`#896142` 等），不得把支出画成收入色。

**R3-05 卡内文字归位**（S11-N069/N079/N085）

- `styles/jade.wxss`：把 `.jade-stats-chart-legend` 从 13px 组拆出为 **12px/400**；把 `.jade-stats-legend__amount` 从与 `.jade-stats-rank__amount` 的共用规则拆出为 **15px/400**（排行金额保持 16/500，G23）；`.jade-stats-donut-share` 23→**22/400**。
- 其余字号与几何不动（卡标题 17/600、说明 13、胶囊 12/19）。

**R3-06 客户趋势轴标题＋点读区重做**（S45–S49 原值；用户截图）

- 轴标题（canvas 内绘制，12px／`#203129`）：y 轴单位「元/人」画在绘图区左上（`textAlign='left'`, `textBaseline='top'`, `x=PAD_LEFT`, `y=PAD_TOP+1`）；x 轴「月份/日期」画在绘图区内部右下（`textAlign='right'`, `textBaseline='bottom'`, `x=width-PAD_RIGHT`, `y=height-PAD_BOTTOM-2`）——图面高 212 不变、不新增一行。图例、4 刻度、212 高、点选线/点保留。
- 点读区结构（自上而下）：①标签「点选日期读数」**13px/400/#203129**；②选择框只显示桶原文（`2026-10`／`2026-10-08`）：高 **44**、圆角 **8**、边框 1px **#84988C**、内距 8、文字 **16px/400**；③**平铺读数行**（无框、无边框）**14px/400/行高 23.8、padding 10 0**，格式 `{桶}（{状态}）：{系列} {值} {单位}`（人数模式两个系列用「；」分隔，如 `2026-10：消费客户 8 人；新增注册客户 5 人`；未发生写「未发生」，状态沿用 `bucketState` 的「截至当前」）；④「查看文字数据」14px／`#2D6A55`／热区 ≥44；⑤说明行 **13px/400/#5D7066、margin-top 10**：`数据截至 {asOfText}；未结束期间标「截至当前」。过去空桶为 0，未来未发生。`（页面把现有 `asOfText` 作为新 prop 传入）。
- **删掉第 2 个带边框的框**（`.customer-trend__tip` 及其行渲染）；金额图的读数块不动。

**R3-07 按住左右拖动点读**（两张图一致；G07：不误点、不阻断纵滚）

- 客户折线：canvas 加 `bindtouchstart/bindtouchmove/bindtouchend`，复用"按 x 取最近桶"算法，按下即选中、跟随更新、松手保留；`bind` 不 `catch`。
- 金额柱图：在 `.jade-stats-hits` 容器加同名三事件；索引＝`floor((touchClientX - viewLeft + scrollLeft - axisLeft) / step)` 并 clamp 到 `[0, rows-1]`；`viewLeft` 在 `installBarRows` 后用 `boundingClientRect` 缓存；`onMoneyScroll` 记录 `e.detail.scrollLeft`；按日横滑态下"滚动＋选中跟随"并存；原 `barMovedUntil` 180ms 防误触只约束 `bindtap`。
- 反例：一次点选产生多个选中桶、拖动被 `catch` 吞掉导致整页不能滚、用像素反推金额，均 FAIL。

**R3-08（X 侧，不属于 A）**：X 在 `coordination.md` 增 **COORD-10 预览只出二维码**（只用 `create_preview_qrcode --qr-format image`，禁用 `auto_preview`），并记 76/77/80。

## 6. 固定契约与正反例

- 请求/口径/单位不动：仍只用 `statistics.moneyOverview / customerOverview / customerRanking`；`customerMetric` 父页单源、子 mode 受控、小写事件 `modechange/pointselect/showdata`；`pendingCount` 不按期间；`currentDebt` 标当前。
- 正例：按日 31 桶柱宽 10、可横滑、初始定位到最后发生桶；按月 6 桶柱宽 10/组间 9/组内 3；抬头 246.3；支出环与收入环同规格且可点选联动；点读区只有一个框。
- 反例：把 31 天压回一屏、缩字号、隐藏图表、删刻度、把支出环画成假数据、把两个框改成无标注文本框、把粒度长文案塞进卡内说明，均 FAIL。

## 7. 必须保留

U-01–09 与 78 条 R4 规则保持；三页胶囊默认几何相同、长数允许增宽、统计仅抬头纵向例外；账单/订单首大卡与底部留白；R4-R1 的年度小额刻度、详情 19px 等价迁移、fixture 详情分支、客户三筛选；R4-R2 的 cover-view 底栏（仅统计页 opt-in）与 runner 项目外输出/恢复守卫。页面/组件公开属性、事件名、业务权限不变。

## 8. 验收与责任分层

A 离线：11 条命令全部给输出与退出码——PS5.1/pwsh7 selfcheck；run-pages／run-jade-stats／run-jade-user（离线）／run-jade-foundation／run-jade-progress／run-jade-finance／run-ledger／run-requests；`git diff --check`。接收基线 pages192/stats38/user110/foundation54/progress66/finance11/ledger43/requests67，双 selfcheck FAIL0/WARN1；**原 ID 只增不减**，新增断言覆盖 R3-01…R3-07（抬头几何、期间热区 ≥44、抬头两态文案、按日柱宽 10＋画布溢出、按月 6 桶几何、支出环结构、12/15/22 三处字号、轴标题、点读区无第二框与读数行格式、三处 touch 绑定）。

X 微信（390）：逐项 `规则ID→目标→实测` 量值表；对照 R4-R1 原图核对抬头高度与柱宽两类差别；实拖验证（按下→跟随→松手保留、纵滚不断）；补 R4-R2 未验项（cover-view 是否真盖 canvas、底栏四项真点、消费真点击链）；再跑 320/375/430 与大字；取证写项目外、恢复三事实核验。通过后**只出二维码**交需求方。

V0–V6、C 独立审查与用户最终视觉验收仍按原规则分别记录。

## 9. 交付和停止

独立新报告列 10 文件实际差异、绝对路径/字节/SHA、修前后证据、全部命令与退出码、未改冻结文件校验、runtime 未采集项。交 X 后停止：不提交、不部署、不派代理、不接下一包。活待办只在 76。

## 10. 卡住和边界冲突

遵守 COORD-09：同一问题连续两次失败或累计 10 分钟无新证据 → 停止当前尝试，先查官方文档与 GitHub 维护方源码/Issues，记录链接、版本与本地证据关系，再做一次有依据的验证；不换端口/重启/序列化碰运气。白名单不够时交具体差异给 X，不自行扩大。
