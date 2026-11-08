# JADE-03-A05-R4-R3 · A交回（统计页量化返修：抬头／按日柱宽／支出环／内字／文案／拖动点读／客户点读区）

> 2026-10-08｜A｜起点＝R4-R2 未提交候选（HEAD 仍 `db77f66`）｜只做本包 §2 唯一目标，交 X 后停止。

## 0. 四行交回（COORD-06）

- **做了什么**：核基线（21 文件＝10 白名单＋11 冻结全 MATCH、4 输入 SHA MATCH；无漂移）。按 §5 逐项落地 R3-01…R3-07：抬头压缩（label margin 16/8＋期间行热区 44.15、删 min-height44，离线算式＝**246.3**）、抬头两态文案（`2026年10月 · 按日/切换日月`／`2026年 · 按月/切换日月`，卡内说明仍按日/按月）、按日柱宽 10＋步距≥27.05＋画布 `38+n×27.05+8`＋partial 桶贴右缘（31 天＝884.55 图内横滑）、支出构成改同规格环 98/70＋明细行（点环/点行联动、0 支出不画环）、12/15/16/22 四处内字归位、客户轴标题画进绘图区（人/元＋月份/日期）、点读区五段式（删第二个框、平铺读数行、说明行含 asOfText）、两图按住拖动点读（bind 不 catch、180ms 只挡 tap）。R4-R2 的 6 文件（cover 底栏＋三个 runner）未回退；未改请求/口径/单位/权限/后端。
- **产出文件路径**：本报告 `tasks/delivery-jade-03-a-r4-r3.md`；10 文件绝对路径/字节/SHA256 见 §4；命令日志 `tmp/jade-a05-r4-r3/logs/`。
- **待确认**：① 本包未运行微信/模拟器（单一所有者＝X）：抬头 246.3±2、按日柱宽 10 与横滑、支出环、点读区与**实拖**、320/375/430、大字、R4-R2 三项未验（cover-view 真盖 canvas／底栏四项真点／消费真点击）均待 X 按 §8 量值；② runner 内新增的两处"合成触摸"仅作留证（`trendDragProbe`/`barDragProbe`，soft 不阻断），真实拖动仍以 X 人工复验为准；③ 支出环明细行沿用收入同款 `jade-stats-legend__row`（点选高亮 `--on`），未新增支出专属类。
- **下一步**：X 按任务书 §8 运行修后 runner（390 量值表＋R4-R2 补验＋四宽度/大字），通过后只出二维码；A 停止——不提交、不部署、不接下一包。

## 1. 基线核对（开工第一步，只读）

- `tasks/jade-03-a-r4-r3-baseline.json`：10 白名单＋11 冻结＝**21/21 MATCH**；4 份输入（任务书 13441 B、R4 标准 28174 B、统筹 20603 B、索引 673888 B）SHA 全 MATCH。
- 计数口径说明：JSON 里 `baselineSuites` 记的是 192/38/110（R4-R2 之前的数）。工作区实际含 R4-R2 新增（P-197、JS-39、JU-111）＝**193/39/111**；本包再加 P-198、JS-40…JS-45 后为 **194/45/111**。全部原 ID 在位（只增不减）。

## 2. 逐项实施（规则ID → 目标 → 实现 → 断言/算式）

| 规则 | 目标（任务书/索引） | 实现（文件·节点） | 离线证据 |
| --- | --- | --- | --- |
| R3-01 抬头压缩 | 导航下沿→抬头下沿 **246.3±2**；三胶囊顶 229.3±2；期间行热区 ≥44、布局仍 20.15 | `styles/jade.wxss` `.jade-statistics-hero-label` margin 18→**16**＋**8**；`ledger-stats.wxss` `.jade-stats-period` margin-top 4→**8**、`.jade-stats-period__text` 删 min-height44、补 `padding:12px 0; margin:-12px 0` | 算式＝10＋(20.15+8)＋18＋35.1＋(16+20.15)＋(8+48.75)＋(8+20.15)＋34＝**246.30**；热区＝13×1.55＋24＝**44.15**；JS-40/P-198 断言 CSS 四值 |
| R3-02 抬头文案 | 月 `2026年10月 · 按日/切换日月`；年 `2026年 · 按月/切换日月`（粒度长文案只供抬头） | `ledger-stats.js` `setupPeriod`：`headerPeriodText=statistics.periodText(...)`、新增 `granularityLabel`；`ledger-stats.wxml` 粒度热区绑 `{{granularityLabel}}`、aria「切换按日与按月」 | JS-40/P-198：两态字符串精确匹配；`periodGran` 仍「按日/按月」且卡内说明 `{{periodText}} · {{periodGran}}` 未动 |
| R3-03 按日柱宽 | 柱宽 **10**／步距 **27.05**／画布 `38+n×27.05+8`／partial 桶贴右缘／刻度 ≤4 | `ledger-stats.js` 新增 `MIN_DAY_STEP=27.05`；`layoutBars` 非按月 `step=max(plot/n, 27.05)`；`installBarRows` 按日画布与初始 `barScrollLeft` 公式 | JS-41：31 天画布 **884.55**（>视口303）、`barWidth=10`、`step=27.308`、初始滚动 **281.16**（=38+20×step−303 夹取）；按月 6 桶 w=303/bar=10/step=32/scroll=0 |
| R3-04 支出环 | 与收入同规格 98/70＋中心 shareText＋12px 短名＋明细行 15/600·12 行距·divider；点环/点行联动；0 支出不画环 | `ledger-stats.js` `EXPENSE_COLORS`（fuel→#896142 等 ART 令牌）、`expenseRows/expenseLegend/expenseActive/expenseCenter*/expensePieTip`、`drawPie(kind)`、`onExpensePieTap/onExpenseLegendTap/applyExpenseHit*`；`ledger-stats.wxml` 支出块改 `jade-stats-composition`＋`#expensePieCanvas` | JS-42：环 49/35（=98/70）、fill=**#896142**、点选→中心「加油/100%」＋高亮、再点取消、`wx:if="{{hasExpenseRows}}"`＋「本期间暂无支出」、wxml 无旧 `jade-stats-legend__share` |
| R3-05 内字归位 | 趋势图例 **12/400**；构成金额 **15/400**；排行金额 **16/500**；环心 **22/400** | `styles/jade.wxss` 从 13px 组拆出 `.jade-stats-chart-legend`；`.jade-stats-legend__amount` 与 `.jade-stats-rank__amount` 拆开；`.jade-stats-donut-share` 23→22 | JS-43 逐条断言四值 |
| R3-06 轴标题＋点读区 | 轴标题 12/#203129 画在绘图区左上/右下、图高 212 不变；点读区五段式、只保留一个框 | `customer-trend.js` paint 内画「人/元」「月份/日期」；`bucketKeys/readoutText/noteText`＋`readoutOf/noteOf`；wxml 删 `.customer-trend__tip`、改标签＋选择框＋平铺读数＋说明；wxss 新样式并删 tip 规则 | JS-44：人@ (48,15) left/top、日期@ (302,180) right/bottom、font 12/#203129；读数 `2026-10-01：消费客户 3 人；新增注册客户 2 人`；说明＝`数据截至 2026-10-08 12:00；未结束期间标「截至当前」。过去空桶为 0，未来未发生。`；wxml 无 tip 且 JS 无 `tipOf` |
| R3-07 拖动点读 | 两图按下→跟随→松手保留；一次一桶；bind 不 catch；180ms 只挡 tap | `customer-trend.*` canvas 三 touch 事件＋`nearestBucketOf`；`ledger-stats.*` `.jade-stats-hits` 三事件＋`barIndexAt`（clientX−viewLeft＋scrollLeft−axisLeft）/step、`measureBarView` 缓存、`onMoneyScroll` 记 scrollLeft、`selectBarIndex` | JS-45：折线 2026-10-11→2026-10-13；柱 idx 1→3；随后 tap 被 180ms 挡住（activeIndex 不变）；两侧 wxml 无 `catchtouch*` |

## 3. 命令与原始输出（副本 `tmp/jade-a05-r4-r3/logs/`）

```text
powershell tools/selfcheck.ps1               EXIT=0  FAIL=0  WARN=1
pwsh tools/selfcheck.ps1                     EXIT=0  FAIL=0  WARN=1
node tools/local-test/run-pages.js           EXIT=0  PAGE PASS=194  FAIL=0  (total 194)（193＋P-198）
node tools/local-test/run-jade-stats.js      EXIT=0  JADE-STATS PASS=45 FAIL=0 (total 45)（39＋JS-40…JS-45；JS-20 改写）
node tools/local-test/run-jade-user.js       EXIT=0  JADE USER PASS=111 FAIL=0 (total 111)（runner 改写，ID 不减）
node tools/local-test/run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node tools/local-test/run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node tools/local-test/run-jade-finance.js    EXIT=0  JADE-FINANCE PASS=11 FAIL=0 (total 11)
node tools/local-test/run-ledger.js          EXIT=0  FEATURE PASS=43 FAIL=0 (total 43)
node tools/local-test/run-requests.js        EXIT=0  PASS=67 FAIL=0 DEFECT=0 (total 67)
git diff --check                             EXIT=0（曾捕获 customer-trend.wxss 尾部空行，已修后复跑 0）
```

（另跑不回退抽查：run-cases 40/0/DEFECT=1 既有、run-features 25/0、run-records 41/0、run-services 11/0、run-session 18/0、run-jade-statistics 27/0。）

## 4. 10 文件指纹（本包全部改动，LF 无 BOM）＋冻结校验

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js` | 41006 | `ac349cd6313d49059f07a103890cf3fd163be4a50bb823935f18eda8fb02bbaf` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml` | 12177 | `8a5d5d09f2f6f44e75a136c0ab890f336a1898df9bf5ea84d01b2aba942f1eff` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxss` | 4226 | `af46f2d3659b7ab532d53cc17856071d5bc804122ebeba5496b21a2364622044` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.js` | 17315 | `0f90f24339d00bda1ced1564233c3b80b301dbfe07a01b7f5593eef265422f7f` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxml` | 3221 | `a829b941e206988bee5c4ee8e8b88a4fcd95e667a410b0c4c64647859e269470` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxss` | 2981 | `c2040b0e9eb6a9fb68ce4980ed193e50dcd6b9abcbe22877510cbc385504736a` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 33139 | `dddd15a8e35200c7016f69bd1d31913d3d83d22bc8fdd0f94fbc83a7e3afad94` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js` | 64000 | `55531523dc22b4581b43bda220f4d0c37aa75b9585a0d63875a379effad24064` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 446976 | `0142c113d78a85b70f1fe2d1362435c2c5968867e36fbdffd4cb4c22056fcb14` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 225504 | `450e0f73ca1531476650ec3ba10fbf259b96a28e05d2aa82f978a9eab091ea0e` |

**冻结校验**：11 个 allowed=false 文件全部与基线逐字节 MATCH（ledger-stats.json、customer-trend.json、bottom-nav.js/wxml/wxss（R4-R2 成果保留）、utils/statistics.js、utils/config.js、summary.js、requests.js、users.js、user-detail.wxml）；**0 DRIFT**；4 份输入 SHA 未变。

**用例迁移（原 ID 只增不减）**：JS-20 改写——语义从「气泡 tip」迁移到「平铺读数行＋无第二框」，断言点桶后读数含 `2026-10-01／消费客户 3 人／新增注册客户 2 人`，等价且更贴 R3-G21；JU-111 的描述与前缀断言随 runner 前缀更新为 `jade-a05-r4-r3-`；其余原 ID 原样。新增 P-198、JS-40（R3-01/02）、JS-41（R3-03）、JS-42（R3-04）、JS-43（R3-05）、JS-44（R3-06）、JS-45（R3-07）。

## 5. runner（run-jade-user.js，A 只准备不运行）

- 前缀/输出：`jade-a05-r4-r3-*`，仍写系统临时目录并在 runtimeContext 拒绝项目内路径；恢复守卫（saveRuntimeSession/cleanupRuntime/三事实/异常收集/180s 期限）原样。
- 点读断言改 `readoutText`（原 `tip`）；新增两处**合成触摸**soft 留证：`06b-people-drag`（折线按下→移动→松手，记录 before/after 读数）与 `11b-money-drag`（柱图命中层同法，记录 activeIndex before/after），明确标注"真实拖动待 X 人工复验"。
- 步骤留痕、data-mode 目标、同 SHA 失效、三态底栏原图（11/12/13）与覆盖层探针沿用 R4-R2。

## 6. 未采集与边界

- 未采集：微信编译/模拟器实跑（本包不启动）、390 抬头实测与柱宽实图、支出环实图、实拖验证与纵滚不断、320/375/430、大字/读屏/键盘、真机/OS/微信版本、C 独立审查、用户最终视觉验收。
- 边界：本包未动请求/口径/单位/权限/后端与账单订单客户页；`utils/statistics.js` 未改（`granularityText` 仍按日/按月）；`styles/jade.wxss` 只改本包点名的四条规则；支出环沿用收入同款行/中心类，未新增支出专属类名。
- 已知取舍：金额图与客户图的拖动点读在微信侧的真实表现（尤其 canvas 触摸坐标与横滑并存）以 X 实拖为准；若合成触摸在工具链下不可用，按"脚本失败≠产品失败"记录，不据此改业务。

## 7. 停止

源码与离线交回 X 后停止：不提交、不部署、不派代理、不发其他对话、不接下一包。
