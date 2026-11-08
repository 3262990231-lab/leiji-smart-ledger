# 墨玉任务 JADE-03-A05 · A · 老板「统计」与「客户」两面＋底栏补 4 格

## 1. 身份、版本、基线

- 角色：A；规格：JADE-1.0（[art-direction](../docs/ui-redesign/art-direction.md)＋[development-plan](../docs/ui-redesign/development-plan.md)）；**基线 HEAD=`25dc0b2c65eee17514bcc8487f13a0c0be144476`**（工作区干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录）。
- 前置（X 已完成并留证）：**B01 已冻结 `211ba87` 并部署到 `cloud1-d0gguty1261ae2317`**，回读逐字节 2/2 MATCH，真云 admin 只读 smoke 四个 action 全过（[B01 §13/§14](round-jade-03-b.md)、[80 附录](../docs/80-verification.md)）。**本包不写任何云函数**。
- 本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/关键约束/验收），逐条确认 §6 的 X 冻结点，X 核对后开工。**

## 2. 本包唯一目标

一个包交回四件事：

1. **UI-08 老板统计**：重构 `pages/finance/ledger-stats`，标题/期间 → **金额｜客户 分段开关** → 摘要 → 图表 → 构成或消费排行 → 口径说明；接已部署的 `statistics.moneyOverview` / `customerOverview` / `customerRanking`。
2. **UI-09 老板客户**：`pages/admin/users` 按“品牌→搜索→客户列表→管理工具（代理码、归属申请）”收口；点击**按 `userId`** 进 UI-23。
3. **UI-23 客户详情 ＋ UI-25 客户管理**：`pages/admin/user-detail` 增加期间统计块（`statistics.customerDetail`）与消费折线；管理项**保持现有许可**。
4. **底栏补齐**：老板从 3 格 → **4 格**（账单／订单／统计／客户），达到 ART 的 4/2/2/4。

新增两个共用件：`components/customer-trend`（折线组件）与 `utils/statistics.js`（DEV-05 信封适配层）。

不包含：任何云函数与 `app.json` 改动、财务侧入口或分析、超管建设、发布/部署/索引。

## 3. 必读

- 本任务书（§6 为 X 冻结契约，冲突时以 §6 为准）；
- [art-direction](../docs/ui-redesign/art-direction.md)：**UI-08／UI-09**（主模板）、**ART-07 客户趋势与排行细则 10 条**、**ART-02 令牌**、**ART-03 排版尺寸与交互状态**、ART-06 的 **UI-23／UI-24／UI-25** 行、ART-09 交回要求；
- [development-plan](../docs/ui-redesign/development-plan.md)：**DEV-02** §2.1 的 UI-08/09 行、§2.2 的 UI-23/24/25 行、§2.3 字段显示契约、**§2.4 组件契约（`customer-trend` 与 `utils/statistics.js` 的输入/事件/禁止副作用）**；**DEV-03** 权限/缓存；**DEV-05** 四个 action 的请求/响应/错误码；**DEV-09 A05 行**；**DEV-10.1 S-09**、**DEV-10.3 F-06/F-09/F-10、V-07/V-08/V-11**；
- [coordination](../docs/ui-redesign/coordination.md) COORD-01～04、COORD-06/07；
- 现有实现（**只读对齐**）：`pages/finance/ledger-stats/*`（现有 canvas 画法与 `utils/ledger.js` 的 `barLayout/pieLayout` 可复用）、`pages/admin/users/*`、`pages/admin/user-detail/*`、`components/bottom-nav/*`、`utils/config.js`（NAV 段）、`utils/format.js`、`utils/cloud.js`、`components/jade-state|jade-dialog|jade-feedback`、`utils/session-state.js`；
- [B01 任务书](round-jade-03-b.md) §6（四 action 契约）与 §11/§13/§14（已部署与被验的行为）。

## 4. 文件白名单与禁止项

允许（逐条）：

| 路径 | 范围 |
| --- | --- |
| `pages/finance/ledger-stats/ledger-stats.{js,wxml,wxss,json}` | UI-08 重构（整页重写允许） |
| `pages/admin/users/users.{js,wxml,wxss,json}` | UI-09 收口 |
| `pages/admin/user-detail/user-detail.{js,wxml,wxss,json}` | UI-23 统计块 ＋ UI-25 管理确认 |
| `components/customer-trend/customer-trend.{js,json,wxml,wxss}` | **新增**，按 DEV-02 §2.4 契约 |
| `utils/statistics.js` | **新增**，DEV-05 信封适配层 |
| `utils/config.js` | **仅 NAV 段**：新增 `stats` 项与 `admin` 四键 |
| `components/bottom-nav/bottom-nav.js` | **仅** admin 标签映射（如确需） |
| `tools/local-test/run-pages.js` | 新增 P-184 起（原 179 例只增不减） |
| `tools/local-test/run-jade-stats.js` | **新增**前端套件（JS-01 起） |
| `tasks/delivery-jade-01-a.md` | 末尾追加「JADE-03-A05」段；原前缀逐字节不变 |

禁止：`cloudfunctions/**`（含 `statistics`）、`app.json`、`project.config.json`、`utils/cloud.js`、`utils/nav.js`、`utils/session-state.js`、`utils/ledger.js`、其它页面与组件、`images/**`（**图标复用既有素材，见 §6-C**）、`tools/local-test/mock-*.js`、`tools/selfcheck.ps1`、`docs/**`、X 的任务书与旧证据；不提交、**不部署**、不建集合、不改索引、不创建对话、不继续下一包。

## 5. 编号步骤

1. **复述**：目标/文件/关键约束/验收；逐条确认 §6。有疑问**报 X**，不自行改口径。
2. **`utils/statistics.js`**：DEV-05 信封解包（成功 `code===0`，失败字符串码透传）、分→元格式化、`null`→「未发生」、日期归 `Asia/Shanghai`；失败**不**当空数据返回。
3. **`components/customer-trend`**：按 §6-E 画折线（人数两线／消费单线），`pointSelect`、`modeChange`、`showData` 事件；组件内**不发请求**、不做跨桶累加。
4. **UI-08 统计页**：期间与模式（金额／客户）分段开关 → 摘要 → 图 → 构成/排行 → 口径说明；接 `moneyOverview`／`customerOverview`／`customerRanking`。
5. **UI-09 客户页**：搜索（按服务端返回，前端不再切一次）+ 列表 + 管理工具入口；行点击按 `userId`。
6. **UI-23/UI-25**：详情接 `customerDetail`；管理项沿用 `userList` 既有 action 与 jade-dialog 确认层。
7. **底栏**：`utils/config.js` NAV 增 `stats` 项 + `admin` 四键；确认 user/staff/finance 三组不变。
8. **测试**：`run-pages.js` 新增 P-184 起；新增 `run-jade-stats.js` 的 JS-01 起。
9. 跑 §8 全绿，四行交回；**不部署**。

## 6. 契约与正反例（**X 冻结，冲突时以本节为准**）

### A. 只用现成接口（本包零云函数改动）

X 已逐个核过，全部**已存在**，无需新增后端：

| 用途 | 接口 |
| --- | --- |
| 统计页金额模式 | `statistics.moneyOverview`（已部署，真云已验） |
| 统计页客户模式摘要/趋势 | `statistics.customerOverview` |
| 消费排行 | `statistics.customerRanking`（`pageSize`/`cursor`/`snapshotVersion`） |
| 客户详情统计 | `statistics.customerDetail` |
| 客户列表 | `userList.list`（现有分页契约） |
| 客户详情资料与记录 | `userList.detail` |
| 管理项 | `userList.setRole / setActive / deleteUser / settleDebt / unlockDebt` |
| 管理工具的归属申请 | `agentCode.pendingChanges / acceptChange / rejectChange` |
| 管理工具的代理码展示 | `agentCode.status`（`image` 按既有“未发布不可用”处理） |

**反例**：为了拿数据去改云函数、或在前端自己算汇总（人数相加、消费相加当总额）。

### B. 路由与权限

- 统计页与客户页**仅 admin**：staff/finance 深链进入必须被拒（沿用 `utils/nav.js` 的口径 + 页面自身守卫），**不得只靠隐藏入口**；无权限走 `jade-state` 无权限态，不渲染数据。
- 财务导航**不得**出现统计/客户入口（财务仍是 `['ledger','order']`）。
- 底栏目标：`user`4／`staff`2／`finance`2／`admin`**4**（账单／订单／统计／客户）。

### C. 统计页图标（**不新增素材**）

统计项图标直接复用既有图标库里的 **`chart-no-axes-combined`**——`images/jade/{active,brand,default,inactive,inverse}/chart-no-axes-combined.png` **五种色调都已存在**（X 已核）。`utils/config.js` 的 `jade.icons` 增 `stats: 'chart-no-axes-combined'`，`items` 增 `stats: { label:'统计', icon:'stats', url:'/pages/finance/ledger-stats/ledger-stats' }`，`byRole.admin` 改为 `['ledger','order','stats','user']`。**禁止**新画图标、改尺寸、换色调。

### D. UI-08 统计页

1. 区域顺序：标题/期间 → **金额｜客户 分段开关** → 摘要 → 图表 → 构成（金额模式）或消费排行（客户模式）→ 口径说明。
2. 期间：默认本月；月按日、年按月（粒度可见）；返回本页**恢复模式与期间**。
3. **金额模式**：保留现有“结余重点＋收支小计＋收支趋势＋构成”的既定样式（ART-07 第 9 条：不因新增客户图重做其它图）；数据接 `moneyOverview`。**结余必须注明是“收支差额”，不是利润或银行余额。**
4. **`pendingCount` 文案硬约束**：该数字是**当前待确认**（服务端口径＝`requests` 的 `done ∧ confirmed===false`，**不按期间**）——界面文案**不得**写成「本月待确认」「本期待确认」。
5. **客户模式**：在册／消费／新增注册摘要 → **人数｜消费金额 折线开关** → 折线 → 消费排行。无消费时人数与注册**仍要显示**；空期排行为空、**不编排行**。
6. 失败**分区**重试（不整页塌）；期间切换时**旧响应不得覆盖新期间**（沿用 A03 的竞态写法）。
7. **本页滚动与刷新按 R5 同款**（X 裁定）：退场内嵌 `scroll-view` 的 `refresher` 与 `pull-ball`，改**页面级滚动＋页面级下拉刷新**（与 `pages/finance/summary` 一致）；`ledger-stats.json` 增页面级 `enablePullDownRefresh`。理由：本页本轮本就重写，且同一角色下两个页面刷新行为不一致正是 R5 被反馈的问题（76 里本条仍是未闭合观察项）。

### E. 图表（ART-07 全条，逐条可验）

1. 人数图**两条线**：消费客户＝玉绿实线＋圆点；新增注册＝信息蓝虚线＋方点；图例写**完整名称**。
2. 消费图**仅一条**玉绿线，纵轴单位「元」；API 是整数分，**只在展示层格式化**。
3. **人数与金额不同轴**、不双轴混搭。
4. 过去已完整统计的空桶＝`0`；未来桶＝`null` 且显示「未发生」；当前未结束桶显示「截至当前」。**不得**把未来拉成 0、不得插值。
5. 点选/触摸显示：日期、系列、准确值。键盘/无障碍可用日期选择器或数据列表（不要求悬停）。
6. 必须提供「**查看文字数据**」：日期＋每条线的准确值＋单位＋未发生状态；线画不出时数据仍可读。
7. 全部为 0 时用**非退化纵轴**并显示「无消费」，不造波峰；轴文字 ≥12px；小屏最多 **4 个**横轴刻度；长金额保留完整读数；**不用平滑曲线**。
8. 红色只用于欠款语义；**普通低消费客户不得标红**；排行**不加**皇冠/等级/营销奖励。
9. 详情页复用**消费单线**；ID 与期间必须与排行一致（S-09）。

### F. 消费排行

1. 金额降序；同额按服务端返回顺序（内部稳定身份）排列，**前端不得自行重排断点**；`rank` 直接用服务端值（连续）。
2. 点行 → UI-23，携带 **`userId` ＋ 当前期间**（**不得按姓名定位**）。
3. 「第一页只显示前 5」是**前端折叠**：服务端始终按 `pageSize=20` 返回；用户展开后继续用 `nextCursor` 翻页，直到 `hasMore=false`。
4. 收到 `CURSOR_EXPIRED` → 提示「排行数据已更新」并**从第一页重取**；**不得**把两版快照混排。
5. 空期：排行空态，不编造占位行。

### G. 口径红线（照 DEV-04／DEV-05）

1. **人数**：摘要与折线的人数都用服务端去重值；**禁止把各日/各月桶人数相加当期间总人数**。
2. **消费 ≠ 实收**：客户消费含原始欠款，金额模式里的收入是实收；两者不得互相顶替或相加。
3. 详情里的 `currentDebtCents` 是**当前时点**欠款（`debtAsOf`），**不属于**所选期间；标签必须写明“当前”。
4. 所有 `*Cents` 字段只在展示层除 100；旧接口的“元”字段不要与新 `Cents` 混算。

### H. UI-09 / UI-23 / UI-25

1. UI-09 顺序：品牌 → 搜索 → 客户列表 → 管理工具（代理码、归属申请）。每行：名称＋脱敏身份辅助＋当前欠款/账号状态；金额放不下则换行。
2. 空态「暂无客户」；搜索可清空；**读取失败保留搜索词**；详情返回**保存查询与分页位置**。
3. **列表分页与统计总人数分开**：列表只显示已加载页，不得把列表长度当人数。
4. UI-23 顺序：返回 → 身份 → 期间消费 → 笔数/订单量/当前欠款 → 消费折线 → 资料/近期记录 → 管理入口。零消费显示 0（不空轴）；对象迁出/注销时**不读取外租户资料**（统一不可用）。
5. UI-25 只保留**现有许可**的项（结清/临时解锁/停用/角色/注销），逐项二次确认（复用 `jade-dialog` 的 danger 层）；**不新增任何权限、不做物理删除、列表上不放一键误触**。
6. 停用、注销、结清**不在列表页直接执行**，必须进 UI-25 二次确认。

### I. 缓存与竞态

统计页的模式/期间、客户页的搜索与分页位置按既有 jade 缓存键规范按**账号＋角色＋租户**隔离；换账号/角色/租户立即清（复用 A01/A02 既有机制，不新造一套）。

### J. 空态与失败

加载/失败/无权限/空 复用 `jade-state` 五态；**失败不得渲染 0 冒充成功**；空期间摘要显示 0＋「暂无流水」（客户页为「暂无客户」）；系统 toast/modal 一律不用（沿用 R3 的 jade 域弹层）。

### K. 正例 / 反例

- 正例：切到客户模式 → 人数图两线；把某日点开显示「2026-10-05 消费客户 3 人」；点排行第 2 行 → 详情显示同一期间的消费与笔数；返回回到原模式、原期间、原滚动位置。
- 反例：把 31 天的消费人数相加当“本月消费客户数”；把 `pendingCount` 写成「本月待确认」；排行用前端自己按金额重排导致同额跳动；期间切到 2026-09 后旧的 2026-10 响应把图覆盖；财务导航出现「统计」；为拿数据改 `statistics` 云函数。

## 7. 必须保留

1. 财务/老板的**账面（`pages/finance/summary`）行为与“财务无分析”**不变；账面 FAB 唯一且不遮挡（52px、右 16px、导航上沿 +16px）。
2. UI-05 订单页、用户侧四页、记录页等**零改动**。
3. `userList` / `agentCode` 的**既有权限**（F-09：结清、解锁、角色、停用、注销限制不变），超管不新增提权。
4. R3 的手势合同：单击进详情、长按原功能、无涟漪抖动；R3 的 jade 组件（state/dialog/feedback）保持复用不改接口。
5. 底栏 `user`/`staff`/`finance` 三组键与顺序**不变**；`utils/nav.js` 的安全空态行为不变。
6. 老金额（元）与新 `Cents` 不混用；`shortMoney`/`formatNumber` 等既有格式化函数按现有语义使用。

## 8. 验收

- 离线（A 必须全跑并交原始输出）：`powershell` 与 `pwsh` 两解释器 `tools\selfcheck.ps1` **FAIL=0 / WARN=1**——**接线后第 11 项 WARN 明细里那四条 `statistics|moneyOverview`／`customerOverview`／`customerRanking`／`customerDetail` 必须消失**（这是本包“真的接上了”的机器证据之一）；`run-pages` 原 179 例全在位＋新增 P-184 起全过；`run-jade-stats` 全绿；`run-jade-user` 107/0、`run-ledger` 43/0、`run-requests` 67/0、`run-records` 41/0、`run-jade-finance` 11/0、`run-jade-foundation` 54/0、`run-jade-progress` 66/0 **不回退**；`git diff --check`=0。
- 交回附**「ART/DEV 条款 → 实现位置 → 用例」对照表**（至少覆盖 §6-D/E/F/G/H 每条）＋每个文件的绝对路径/字节数/SHA256；报告仅追加。
- X 闸门：离线复跑 ＋ 模拟器出图（金额模式、客户模式、人数/消费切换、排行展开到第二页、详情、空期、失败态、无权限态、底栏四格）＋ preview 码交需求方复看。
- 未采集照挂：真机、320/375/430、系统大字/读屏、键盘、C 独立审查。

## 9. 交付与停止

只交本包白名单文件；交回 X 后停止。不提交、不部署、不建集合、不改索引、不发布、不创建对话、不派子智能体、不自行接 A06。

## 10. 冲突报告

编号／基线 SHA／文件行号／观察事实／与哪条规范冲突／已排除什么／需要 X 决定什么。规格与现状冲突时**先停该点、报 X**，其余不受影响的已授权工作可继续。

## 11. X 回执（2026-10-07 复述核对：**通过，可开工**；6 处裁定如下）

- **基线**：实测 HEAD=`eff9186a…`＝任务书写值 `25dc0b2` ＋本任务书提交本身（`eff9186` 只加任务书＋76/77 各 1 行，**代码零差异**）→ **以 `eff9186` 为开工点**，与 A 的备案一致。
- **A 的只读复核（X 逐项复算，全部 MATCH）**：任务书 16692/`9DB9DDE7…`；ART 27686/`517EFAD5…`；DEV 49734/`CA95DD46…`；交回报告 271310/`18F6C5C3…`；`components/customer-trend` 与 `utils/statistics.js` 确实不存在；`chart-no-axes-combined.png` 五色调在库（active 839 B）；`utils/config.js`（25432/`81DE2613…`）现为 admin `['ledger','order','user']` 且无 `stats` 项；`ledger-stats.json`（246/`81C329E4…`）确含 `initialRenderingCache:"static"` 与 `pull-ball` 引用；`selfcheck` 现 FAIL=0/WARN=1 且四条 `statistics|…` 明细俱在；`run-pages` 179/0。
- **R1（R5 迁移范围）——准**。本任务书所说的「R5 同款」＝**只要**四件事：①页面级滚动（退场内嵌 `scroll-view` 及其 `refresher-*`）；②页面级下拉（`ledger-stats.json` 开 `enablePullDownRefresh`，`onPullDownRefresh` 结束**恰一次** `stopPullDownRefresh`）；③退场自绘 `pull-ball`（含 `usingComponents` 里的引用与 `refreshStatus` 等残余字段，**不得留死引用**）；④返回恢复滚动位置。**不迁** summary 的月份锚定/预取/`streamScrollTop`/`measureStream`/整日分页——那是流水页专属，本页无流水。附注：`pull-ball` 在本包之后**无任何页面引用**（summary 已在 R5 退场），本包**不删组件文件**，是否物理删除由 X 后续裁定（已登记 76）。
- **R2（`initialRenderingCache`）——准，删**。与 R4-D5 同源的实证口径（静态首帧缓存造成回页抽动），本页本轮重写、风险相同；属同文件白名单，允许。页面标题按 UI-08 改为「统计」（`navigationStyle` 为 custom，实际由 top-nav 承载）。
- **R3（「查看文字数据」归属）——准**：组件内置折叠区＋`showData:{open}` 事件，页面不重复渲染文字表。**约束**：文字区数据必须来自服务端返回的**同一组 `trend`**（不得前端重算或补齐），未发生桶在文字区同样显示「未发生」。
- **R4（排行折叠语义）——准**：展开＝先展示已取的 20 条；已到底则不显示「加载更多」；继续翻页走手动按钮＋`nextCursor`；**下拉刷新或切期间＝丢弃已翻页、回第一页、折叠回前 5**（防混版）；`CURSOR_EXPIRED` 走同一条复位路径。
- **R5（UI-23 期间来源）——准，不加控件**：由来源带参（统计页排行/趋势 → 同 `periodType`/`period`；从客户列表进入 → 默认本月）；详情内**不新增期间切换控件**（§6 未授权，且 S-09 要求详情与排行期间一致）。无参（含深链）时默认本月。
- **R6（run-pages 既有断言改写清单）——准，但必须满足三个条件**：①**原 ID 一个都不能少**，只改驱动/断言，禁止删例；②报告里每一条给出「原断言语义 → 新断言语义 → 等价/更强的理由」；③旧断言的**结构前提**若已不存在（例：P-103 的「12 个命中层」属旧图结构），必须在新结构下写出**不弱于**原语义的断言，不得因“结构变了”直接放空。清单（A 已列，X 逐条抽查认可）：年度页专用 15 例（P-95/98/103/104/105/107/108/113/114/115/116/117/118/124/156）；jade 域弹层驱动改写 8 例（P-11/12/13/14/26/61/137/148，其中 P-137 的 4 档 role 弹层结构**保留**、只把断言迁到 jade 域）；P-70（用户行标红语义不变，选择器随新行布局调整）。新 ID 从 **P-184** 起（现最大 P-183）。
- **硬约束（X 已核源码，不是 A 的猜测）**：`pages/admin/users/users.wxml` 必须保留 `bind:dbltap="onUserDblTap"`——依据 `tools/local-test/run-jade-user.js:1008` 的静态断言，而**该文件不在 A05 白名单**，本包不得改它；R3 的 `dbltap` 别名即「单击进详情」，语义达标。同理 `pages/staff/record/record.wxml` 的 `bind:dbltap="onRecordDblTap"` 本包不动。
- **补钉（A 的 selfcheck 推论——X 已核 `selfcheck.ps1` 第 11 项实现，**按 A 的方案执行**）**：该项用正则 `call\(\s*'([A-Za-z]+)'.{0,200}?action:\s*'([A-Za-z]+)'` **只扫 `pages/**`**，再对「云函数已实现但页面从未调用」报 WARN。所以四条 `statistics` 请求必须写成**字面量**（`call('statistics', { action: 'moneyOverview', … })`，且 `action` 字面量要落在 `call('statistics'` 之后 200 字符以内），**不能**写成 `call('statistics', { action: someVar })`；`utils/statistics.js` 只做解包/格式化/适配，**不做唯一请求入口**。这条是本包「真的接上了」的机器证据。
- §6 逐条确认（A §5）与自测计划（P-184…P-189、`run-jade-stats` 从 JS-01 起）**照准**。**复述通过、可开工。**
