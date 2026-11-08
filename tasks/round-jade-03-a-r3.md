# 墨玉任务 JADE-03-A05-R3 · A · **删掉旧统计、按 T2 稿整页重写**（三页胶囊统一）

## 0. 这一包要干什么（需求方原话：「把之前的旧统计全删了，不要再用之前的东西改个颜色糊弄我，重写」）

1. **旧统计整页删掉重写。** `pages/finance/ledger-stats/{js,wxml,wxss,json}` 现在的实现**是旧的年度账面统计改了颜色**——它仍 `require('utils/ledger')`（旧 `barLayout/pieLayout` 几何）、仍读 `CONFIG.ledger`（旧图表色盘与镜像柱中线常量）。**这些一律不许再用**：新页不得出现 `utils/ledger`、`CONFIG.ledger`、`barLayout(`、`pieLayout(`、`barMidRatio`。
2. **按 T2 稿做，不按记忆做。** 视觉标准的唯一来源＝`docs/ui-redesign/t2-visual-lock.json`（机械提取：**304 条规则 / 23 个令牌 / 25 个页面**，源 SHA `A831E5BA…` 锁死）。
3. **技术选型（X 冻结，含联网核过的事实）**：**不引图表库，用原生 `<canvas type="2d">` 按 T2 几何自绘**。依据：ECharts 小程序版 `ec-canvas/echarts.js`＝**1,017,477 B**，而当前整包预览才 **542 KB**；本项目小程序端目前**零依赖、零构建**，引库等于包体翻倍并引入 npm 目录。T2 稿本身就是坐标/路径绘制，可 1:1 复刻。
4. **三页胶囊必须一模一样**（需求方点名）：账单（summary）／订单（requests）／统计（ledger-stats）的顶部三胶囊——位置、尺寸、圆角、字号、间距全一致；数字过长允许该颗变宽，但**初始三等分**；胶囊下面**第一块大容器**同规格；**底部不贴边**。
5. **P0 功能缺陷**：客户趋势「消费金额」点不开 → 修。

## 1. 当前实测差距（`node tools/check-t2-lock.cjs` 原始输出，FAIL=14）

```
✗ 三胶囊·容器   .jade-kpi-row    缺（目标 .ja-kpis：display:grid / repeat(3,minmax(0,1fr)) / gap:8px）
✗ 三胶囊·单颗   .jade-kpi        缺（目标 .ja-kpi：padding:14px 10px / border-radius:15px）
✗ 三胶囊·标签   .jade-kpi__label 缺（12px / #5D7066）
✗ 三胶囊·数值   .jade-kpi__value 缺（19px / 500 / margin-top:6px）
✗ 模式切换·轨   .jade-mode       缺（radius:12px / padding:4px / gap:4px / #DFEBE4）
✗ 模式切换·按钮 .jade-mode__item 缺（min-height:44px / radius:9px / 15px / 500）
✗ 小胶囊/筛选   .jade-choice     缺（padding:9px 12px / min-height:44px / radius:10px / 14px）
✓ 面板 .jade-main-panel = T2、✓ 主按钮 .jade-main-primary = T2（这两条别再动）
✗ 账单仍在用 jade-ledger-card；✗ 订单仍在用 jade-stat；✗ 统计仍在用 jade-stats-summary__cell（三页三套）
✗ 统计页仍 require utils/ledger；✗ 仍读 CONFIG.ledger；✗ 仍调 pieLayout()；✗ 仍用 barMidRatio
```

另有两处同源不一致（本包一并修）：页面左右内边距**账单 18px vs 订单 20px**；订单列表面板 `padding-bottom:4px`（不满足尾部预留，贴边）。

## 2. 唯一目标

1. **重写统计页**（四件套整页换掉）：hero＝「经营统计」＋大数值＋标签＋副标题；下面**三颗大胶囊**；再下是 `.jade-mode`（金额统计/客户统计）；金额模式＝分组柱趋势（收入/支出并排、万元读数行、图例）＋收入构成＋支出构成＋口径折叠；客户模式＝三胶囊（期间消费客户/新增注册/消费合计）＋客户趋势（两条折线，照 T2 几何）＋消费排行（默认前 5＋「查看全部 N 位」按钮）＋「人数与消费口径」折叠。
2. **期间/粒度收成 hero 那行两个小可点块**：「2026年10月」（点选期间）＋「按日」（切按日/按月）；**删掉现在那排独立的「月度｜年度」大按钮**。金额趋势按月＝**近 6 个月、可横向滚动**（数据用整年调用拼装，不加后端参数）。
3. **一套统一类**（`styles/jade.wxss` 新建，值全部取自 lock）：`.jade-kpi-row / .jade-kpi / .jade-kpi__label / .jade-kpi__value / .jade-mode / .jade-mode__item / .jade-choice`；**账单、订单、统计三页全部换用**，删各自旧类。
4. **修 P0**：组件 `customer-trend` 对 `modeChange/pointSelect/showData` **同时抛小写别名**（WXML 绑定是小写），页面绑小写；组件改**受控**——`onModeTap` 只抛事件，不再自己 `setData` 后被父页 `mode` 覆盖。
5. **客户页**：保留全量账号（含员工/管理员），改为 T2 行样式（名称＋副题＋右侧标签：欠 ¥x 红/无欠款/员工蓝）＋筛选胶囊（全部/有欠款/新客户＝本月注册）。

## 3. 文件白名单

| 路径 | 范围 |
| --- | --- |
| `pages/finance/ledger-stats/ledger-stats.{js,wxml,wxss,json}` | **整页重写**（允许全量替换） |
| `styles/jade.wxss` | 新增上述统一类；`.jade-main-work` 内边距统一 18px；不动无关小节 |
| `pages/finance/summary/summary.{wxml,wxss}` | 三胶囊换统一类 |
| `pages/staff/requests/requests.{wxml,wxss}` | 三胶囊换统一类 |
| `components/customer-trend/customer-trend.{js,wxml,wxss}` | 事件修复＋控件/折线照 T2 |
| `pages/admin/users/users.{js,wxml,wxss}` | 筛选胶囊＋标签式行 |
| `tools/local-test/run-jade-stats.js`、`run-pages.js` | 用例（原 ID 只增不减；新 ID 从 JS-22／P-195 起） |
| `tasks/delivery-jade-01-a.md` | 末尾追加；前缀 `2AEF3254…`（306760 B）逐字节不变 |

禁止：云函数、`app.json`、`utils/ledger.js`（**本体别删**，summary/requests/complete-sheet 还在用）、`utils/config.js` 里 `CONFIG.ledger`（同上，别删）、`images/**`、共享 mock、selfcheck、其它页面。不提交、不部署、不接下一包。

## 4. 验收（缺一不可）

1. **`node tools/check-t2-lock.cjs` → PASS**（当前 FAIL=14；含"统计页去旧"四条的机器断言）。X 冻结时把它接进 selfcheck 常驻。
2. 双解释器 `selfcheck` FAIL=0/WARN=1（四条 `statistics|…` 缺席）；`run-consistency` **27/0**（K-27 PASS）。
3. `run-pages` 原 190 例全在位＋新增（P-195 起）；`run-jade-stats` 原 21 例在位＋新增（含消费金额切换、近 6 个月滚动、hero 两块切换、三页同类断言）；其余套件不回退；`git diff --check`=0。
4. 交回附：①`check-t2-lock.cjs` 原始输出；②「T2 目标值 → 实现值 → 改后值」逐条表（覆盖 §1 全部）；③**≥8 张模拟器原图**（统计-金额/统计-客户/客户页/账单/订单，另加消费金额切换前后两张）；④四行＋绝对路径/字节/SHA256。

## 5. 停止条件

- 只交白名单文件；不提交、不部署、不接下一包。
- 任一条与 T2 冲突，**先在复述里报**（附 lock 里的选择器与声明原文），X 裁定后再动手；**不许自行判断"差不多就行"**。

## 6. X 回执（2026-10-07 复述核对：**通过，可开工**；四条裁定如下）

**Q1 `run-jade-user.js` 与"删旧类"冲突 —— 裁定 (a)：X 自己改，且已改完。** 该文件不在你白名单，你**不要碰**。X 已完成：

- `JU-103`（`run-jade-user.js:955`）：原断 `requestsW.includes('jade-stat--selected')` → 改断 **`jade-kpi--selected`**；
- `JU-106`（`:1027-1029`）：原三条旧 CSS 断言（`jade-ledger-card__value` nowrap、`jade-stat--selected`/`jade-ledger-card--selected` 反色）→ 改断**统一类**：`.jade-kpi__label` 12px、`.jade-kpi__value` 19px、**`.jade-kpi--selected .jade-kpi__value { color:#FFFFFF }`**（值可换行，故不再断 nowrap）；
- 模拟器路径 **15 处**选择器换成 `.jade-kpi-row`／`.jade-kpi`／`.jade-kpi__value`／`.jade-kpi--selected`（含账面三卡、订单三卡、UI-07/UI-05 量测表）。
- 现状：`run-jade-user` = **105 PASS / 2 FAIL**，两条 FAIL 就是 `JU-103`/`JU-106`——**它们红＝本轮没做完**，这是有意的门槛。
- **旧 CSS 块物理删除**：`styles/jade.wxss` 里 `jade-stat*`／`jade-ledger-card*` 那两组规则（含 `--selected` 反色）随本轮删掉，不留死样式。
- **统一选中态类名＝`.jade-kpi--selected`**（label/value 反色白），三页一致。

**Q2 客户页筛选 vs 后端能力 —— 裁定 (a)：前端本地筛。** X 已核 `cloudfunctions/userList/index.js:222/227`——`list` 每行**已带** `total_debt`（元）与 `created_at`，够本地筛。约束两条：①点「有欠款／新客户」时**先把剩余页拉全**（`page` 递增，最多 10 页），拉全后再筛；②若因上限拉不全，筛选项旁行内提示「仅按已加载 N 条筛选」。口径：「有欠款」＝`total_debt > 0`；「新客户」＝`created_at` 落在**本月**（Asia/Shanghai），与统计页「本月新增注册」同口径，写在筛选行的说明里。**不派 B 包。**

**Q3 三等分 vs 单颗变宽 —— 准你的读法（也是 X 更正自己之前的措辞）**：严格按 lock——`grid-template-columns: repeat(3,minmax(0,1fr))` ＋ 数值 `overflow-wrap: anywhere`（长数字**换行**，不撑宽、不缩字号）。**不做单颗变宽**：手动变宽会破坏跨页一致，且 checker 的 `grid-template-columns` 断言必挂。需求方说的"初始一样"与 lock 一致。

**Q4 近 6 个月跨年拼装 —— 准你的方案，窗口定义钉死如下**：末月＝hero 选定的月（默认当月）；初始窗口＝**含末月往前 6 个月**；数据用 `moneyOverview{periodType:'year', period:YYYY}` 取整年 12 桶后按月切；窗口跨年时**补一次上一年年度调用**再合并；**向左滚动越过窗口左界时再追加更早的 6 个月**（同样年度调用拼装，跨年再补）。客户模式按月＝**当年 12 个月**（T2 preview 口径 `year?12:30`），不横滚。

**§6 用例迁移范围 —— 照准**：`run-pages` 29 例（P-43/90/95/96/98/103/104/105/107/108/113/114/115/116/117/118/124/156/171/172/174/184/185/186/187/190–193）按新结构改写，**原 ID 一个不能少**，逐条给「原语义→新语义→等价/更强」；`run-jade-stats` 的 JS-11/JS-20 改为断言**大小写双发**，JS-18/JS-19 保持四条字面量与 R5／K-27 口径；新增 P-195 起、JS-22 起。
