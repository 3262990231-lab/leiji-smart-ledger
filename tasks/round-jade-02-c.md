# 墨玉任务 JADE-02-C · C · 第二轮规格与候选独立审查

## 1. 身份、版本、基线

角色按本文件；规格 JADE-1.0（ART-03 含 2026-10-06 页标题 700 增补）；受审候选＝**第二轮实施候选 JADE-02-C01**；HEAD=`c0ee1c0883a50321c704e2e3c8486e15cb221186`；diff 基线=`4cafba4a2be04fc826926b985847d1f0c98252ee`（首轮候选冻结）。
候选清单：[jade-02-candidate.json](jade-02-candidate.json)（52535 B / `B38F9CA6D525941D85BC3E26F02FD7C6BADB24E81DA4BB94BFF27C12067A9E3C`）：相对首轮冻结共 **71 项变化**（源码/组件/页面/样式/工具/图片 **50 项**＋docs/tasks **21 项**）＋**58 项首轮冻结对象复算**（57 项 0 变化；`tasks/delivery-jade-01-b.md` 按计划只追加）＋A/B 报告 diff＋**22 项静态输入**（reviewInputs）。
本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/禁止项/验收），X 核对后开工**；实时放行以 [docs/76](../docs/76-todo.md) 为准。

## 2. 本轮唯一目标

独立检查第二轮范围（**A03 R1–R5 ＋ B02**）的实现与证据是否满足规范/任务书；规格审与实现审分别结论，不把“计划/复述通过”升级为生产通过，不代替真机与用户终验。

## 3. 必读

- `AGENTS.md`；[docs/76](../docs/76-todo.md)（当前状态与门槛）；
- [art-direction](../docs/ui-redesign/art-direction.md)（含 ART-03 700 增补）、[development-plan](../docs/ui-redesign/development-plan.md)、[coordination](../docs/ui-redesign/coordination.md)、[round-01-plan](../docs/ui-redesign/round-01-plan.md)、[error-history](../docs/ui-redesign/error-history.md)、`docs/10-tech-design.md`；
- 第二轮任务书全家：`tasks/round-jade-02-a.md`、`a-r1`、`a-r2`、`a-r2a`、`a-r2b`、`a-r3`、`a-r3-r1`、`a-r4`、`a-r5`、`round-jade-02-b.md`；
- X 复验记录：`tasks/jade-02-a-x-review.md`、`jade-02-a-x-r1-review.md`、`jade-02-a-x-r2-review.md`；
- A/B 交付报告的**追加段**（`tasks/delivery-jade-01-a.md`、`delivery-jade-01-b.md`）；候选源码与测试；X [docs/80](../docs/80-verification.md) 第二轮附录。不能只采信作者报告。

## 4. 文件白名单与禁止项

唯一可写文件：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-02.md`。
只读现有源码/规范/清单/日志；运行不改变真实数据的检查。**不修改**源码、测试、任务书、76/77/80、其他 C 报告或共享 mock；不提交、不部署、不连真实写路径、不建集合、不创建对话、不派子智能体。
需临时探针时在报告中给出内存命令，执行不落仓库文件、不写真实云数据。

## 5. 编号步骤

1. **核候选**：复算 candidate 的 HEAD、71 项文件字节/SHA256、50/21 分类计数、58 冻结对象（57 项 0 变化＋B 报告前缀 `BC830C73…` 只追加）、22 项输入 hash；`git status` 应干净（仅 `tmp/`、`output/`、`docs/design-preview/` 未跟踪）。任何不符→退回 X 重新冻结。
2. **审 A03 主链**：八面（订单/账面/账单/记一笔/待确认/订单详情/完成/底栏）与 T2 07/09/05/08/10/15/16/17/20/21/22/30/31/32/41 对照；手势合同（按下整条变灰、移出取消、移回仍触发、松开区外不触发、单击进详情、长按只一次）、状态五态（空白/加载/失败/无权限/欠款限制）＋ danger 确认层（三对象文案照目标稿）、账条金额色（收 `#203129`/支 `#896142`/欠红）与数字不折断、三卡 `-17.5px` 压入/硬角/chips 44-15-13-10/选中态 `#2D6A55`、**账单整页滚动＋页面级下拉（R5，含月跟随/预取/到底/到顶 prepend/锚定/返回恢复）**。
3. **审 B02 合同**：finance 只回标量（overview＝month/income/expense/balance/pendingCount；annualOverview＝year/income/expense/balance；summary＝totalDebt/periodPaid/pendingRequests）、admin 过渡全字段、`rankBy`/伪造 `role/tenant` 不生效、`list/detail/pendingRecords` 信封分页软删与权限门未动；`run-jade-finance.js` 11 例；`run-ledger` 7 条改 admin 的 **JADE-02-B02-CONFLICT-01** 裁定（X 追认白名单，责任记 X）；部署证据（2/2 部署、回读 4/4 MATCH、真云 admin smoke）。
4. **独立实跑（不复制 X 数字）**：`powershell`/`pwsh` selfcheck；`run-jade-user`、`run-jade-foundation`、`run-jade-progress`、`run-ledger`、`run-jade-finance`、`run-cases`、`run-features`、`git diff --check`；抽查负例（建议：P-178 到顶正反例、FJ-04 伪造参数、L-42 软删联动、R5 无 `<scroll-view>` 静态守卫）。
5. **核运行/部署证据**：模拟器（R5：首跑 03-progress 截图 automator 超时→全新实例一次有界重试通过，32 图/934 阶段/清理三事实全绿）；预览码（R5 TOTAL 501.3 KB/513330 B）；部署日志与回读文件；真云 smoke（admin：overview 含 rankBy/ranking、annualOverview 含 months/categoryBreakdown、summary 全字段；伪造参数不改变结果）。抽查 `30-ledger-scrolled`/`14-ledger-finance`/`17-pending-finance` 与目标稿对照。
6. **报告**：按“必须改/建议改/存疑”分类，逐条给：规范→文件行号→命令/输入→实际→预期→影响→建议；总结论＝通过/有条件通过/不通过；未验证项单列。

## 6. 契约与正反例

- 正例：admin 真云 overview keys 含 `rankBy/ranking`（过渡兼容）；finance 本地投影无分析字段且旧端可用；伪造 `role/tenant/rankBy` 不改变结果；R5 页面级下拉结束时 `stopPullDownRefresh` 恰一次。
- 反例：把“finance 真云正例未取”写成已通过；把 R5 首跑超时当失败（或反过来抹掉重试记录）；用 X 数字冒充 C 实跑；把 `4cafba4..HEAD` 的 docs/tasks 变更当源码变更；把旧 DEFECT 当新 FAIL。
- 边界（已登记，按现状评）：`ledger-stats` 仍用内嵌 `refresher`＋`pull-ball`（观察项，非本轮缺陷）；`summary.wxml` 空 `style="{{ledgerPageStyle}}"` 死绑定（建议类）；B00 正例/索引/混型/>1000 为第 1 轮遗留。

## 7. 必须保留

只审本候选变化及其必要影响，不擅自扩大为全部历史重构；第 1 轮 C01 结论与缺口不重写；旧 DEFECT 与新 FAIL 分开；不得为达成“零问题”删除存疑或环境缺失项。

## 8. 验收

- 实跑对不上就写实测值；环境不可用就列未验证，**不复制他人数字**。
- `node tools/check-jade-package.cjs` 与 `git diff --check`；候选 hash 逐项复算（可用 `node -e` 内存方式）。
- 抽查 320/375/430 与微信/设备证据覆盖面（本轮无该证据→如实记未采集）。

## 9. 交付与停止

交付只认实际文件、绝对路径、字节数及命令/退出码/关键输出；用“做了什么／产出文件路径／待确认／下一步”四行交回 X 后停止。不提交、不部署、不建集合、不发布、不创建对话、不派子智能体、不改模型配置、不自动接下一包。
报告 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-02.md` 每部分标时间、候选 hash、方法、实际命令、三类发现数量、未验证项；审完交 X，不能宣布全项目或生产已通过。

## 10. 冲突报告

按“编号／HEAD 或 hash／文件行号／事实与复现命令／冲突规范／已排除项／需要 X 决定什么”报告。只暂停冲突文件，保留自己的 diff，继续不受影响的已授权工作。同一环境故障只再试一次；UNKNOWN 不能写 PASS。

---

## 11. 实施候选放行（2026-10-06 · X）

- **候选冻结文件**：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-02-candidate.json`（52535 B / `B38F9CA6D525941D85BC3E26F02FD7C6BADB24E81DA4BB94BFF27C12067A9E3C`）。含：HEAD `c0ee1c0…`、相对 `4cafba4` 的 **71 项变化**（源码/组件/页面/样式/工具/图片 50 项＋docs/tasks 21 项，逐项 prior/current 字节与 SHA256）、58 项首轮冻结对象复算（**57 项 0 变化**；`tasks/delivery-jade-01-b.md` 按计划只追加）、A/B 报告 diff、22 项静态输入索引（AGENTS/规范/任务书/X 复验记录/T2 PDF；76/77/80 等易变状态文档不列入冻结 hash）。
- **冻结范围**：A03 R1–R5（订单/账面八面、状态体系＋danger 层、手势合同、账单整页滚动迁移）＋B02（`ledgerList`/`userList` 角色投影，已部署＋回读 4/4 MATCH＋真云 admin smoke 通过）＋配套组件/样式/测试/文档；不含第 3–5 轮与发布。
- **已知缺口（必须写进“没能验证的事”）**：① finance 真云正例未取（无 finance 登录态；本地 FJ-01..04/11 覆盖，云端字节与本地一致）；② 索引/`created_at` 混型/>1000 条未验；③ B00 正例（真实 user 身份分页）未取（第 1 轮遗留）；④ 320/375/430、系统大字/读屏/键盘未采集；⑤ 真机仅需求方两批复看（R3→R5 闭环），无 Android/iPhone 矩阵；⑥ 本轮之前无第二轮 C 报告（本轮即首份）。
- **冻结规则**：C 审期间受审集合（71 项＋58 冻结＋22 输入）不得变动；X 只在 76/77/80 追加状态；一旦发现候选变动，按 §5 步骤 1 退回 X 重新冻结。
- **报告**：唯一可写文件 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-02.md`；按 §8 实跑双解释器 selfcheck 与各套件（不复制 X 数字），并抽查候选源码、运行/部署证据；四行交 X。

---

## 12. 实施候选·增补放行（2026-10-07 · X）

本节**接替 §11 用于第二轮增补审**；§11 已闭合，其结论与报告不再重新打开。

- **§11 闭合事实**：C01 报告 `tasks/review-jade-02.md`（9138 B / `ED7B833B55D36091FBE0DA6A3BF3DD7BCE79A7E7C2E43545100BCF96F9227F69`）已入库分诊（0 必须改／1 建议改已修 `713b2f6`／2 存疑已裁定 `d29e6c1`），**候选冻结随分诊结束**。该报告在本包中**保持逐字节不变**，不得改写、追加或新建同名文件。
- **增补候选（冻结·复冻版）**：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-02-candidate-addendum.json`（**17617 B / `09835D2FCD5186BA7A355B848FC1B94E9D1588C3F01EE5819E524EBA410BBBB4`**）。基线＝C01 候选 HEAD `c0ee1c0883a50321c704e2e3c8486e15cb221186`；HEAD＝`4d5ed28d25d5949ea866d934161591188f687f55`。C01 候选 `tasks/jade-02-candidate.json` 保持原字节（52535 B / `B38F9CA6…`），在本包内作为 `priorCandidate` 并列记录。
- **复冻记录（R-J02-C02-01，2026-10-07 · X 采纳建议改）**：C 指出前一版把 `tasks/round-jade-02-c.md` **同时**放进 `reviewInputs`（冻结旧值 9473 B/`57C59375…`）与 `excludedFromFreeze`（声明不记 hash）——确属自相矛盾（X 冻结后两次编辑任务书使该条目失效）。已从 `reviewInputs` 移除该条目（27 → **26** 项），保留 `excludedFromFreeze`；`supersedes` 字段记录被替代版本（16915 B/`FC8FFE3A…`，冻结提交 `27abdcc`）。**受审集合与其余逐项 hash 未变**（源码 5＋docs/tasks 8＋`c01Drift` 132 项复算结果仍为 8/0）。
- **HEAD 语义（复算前先读）**：candidate 里的 `head=4d5ed28` 是**受审代码状态**；本候选的**冻结提交**在其后（`27abdcc`，只加本清单/任务书/76/77）。C 复算以 candidate 内逐文件字节与 SHA256 为准：`git status` 只应剩 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录；`git rev-parse HEAD` ≠ `4d5ed28` 属预期，**不算漂移**。
- **本包范围**：第二轮增补＝**B2 小包**（`oilRequest.list` 派生视图 `booked`＋只读 `action stats` 四键计数）＋**A03-R6**（staff「预约」卡接线筛选＋三卡数字切服务端 stats）＋配套任务书/报告/证据；不含第 3–5 轮与发布。
- **Δ 清单**：相对 `c0ee1c0` 共 **17 项变化**＝源码 **5**＋docs/tasks **8**＋状态文档 **3**。源码 5 项：`cloudfunctions/oilRequest/index.js`（B2，59629/`8434CE79…`）、`pages/staff/requests/requests.js`（A-R6，51589/`853EA01C…`）、`tools/local-test/run-jade-user.js`（200901/`6A8EFFF2…`）、`tools/local-test/run-pages.js`（454197/`75880870…`）、`tools/local-test/run-requests.js`（64255/`7B9F64F9…`）。
- **状态文档处理（R-J02-S-02 已采纳）**：`docs/76-todo.md`、`docs/77-handover-x.md`、`docs/80-verification.md` 移出冻结 hash，仅在 `stateDocs` 记录冻结时字节；`tasks/round-jade-02-c.md`（本任务书自身）列入 `excludedFromFreeze`，不记 hash、不入受审集合。
- **C01 漂移复算（本包关键新增证据）**：对 C01 已审对象共 **132 项**（50 源码＋58 首轮冻结＋22 输入＋2 报告）逐项复算 → **8 项变化**，逐项都落在本 Δ 内（`disposition=intended-delta`），**`unexpectedCount=0`**。即：C01 结论除本 Δ 涉及的文件外仍然成立，C 无需重审未变的 124 项，但可自行抽查。
- **本包 X 侧已核证据（C 必须独立复跑，不许照抄数字）**：`selfcheck` 双解释器（powershell 5.1 与 pwsh）均 **FAIL=0 / WARN=1**，第 11 项 WARN 明细已无 `oilRequest|stats`；套件 cases 40/0＋1 旧 DEFECT、features 25/0、pages **179/0**、services 11/0、requests **67/0**、records 41/0、ledger 43/0、session 18/0、probe 7/0、contracts 26/0、user **107/0**、foundation 54/0、progress 66/0、finance 11/0；`oilRequest` 本地字节＝已部署云端字节（59629/`8434CE79…`，回读 2/2 MATCH）；报告 A＝271310/`18F6C5C3…`、B＝34292/`7260604F…`。
- **本包必查项（在 C01 结论之外新增）**：
  1. `oilRequest.list` 派生视图 `booked`＝`expect_at` 非空 ∧ `status∈{pending,accepted}`；`C.BOOKED_VIEW` 为独立常量、**未放宽** `C.STATUS_VIEW` 的全等比较（K-16）；租户纪律与 `list` 同源；未知/非法 `status` 仍 `INVALID_PARAM`（未放宽）。
  2. 只读 `action stats` 四键（`pending/accepted/booked/pendingConfirm`）全量计数：`canHandleOrders` 门、租户内、不叠加筛选条件、**零写入**。
  3. A03-R6 接线：预约卡可点→`statStatusValue('booked')='booked'` 并走既有筛选/取消/滚动链（R3 第 5/11＋R4-D4）；筛选期三卡保持上次全量值（R3 §6.3-3）；取数失败保持上次值；`statsReliable` 与本地计数已退役；缓存键含 `statsV:2` 防旧口径回显。
  4. 测试只增不减：`run-requests` 61→**67**（Q-62…Q-67），`run-pages` 新增 P-179…P-183 且原 ID 零缺失，`run-jade-user` v3 增 23c/23d 出图。
  5. 部署与真云：`oilRequest` 1/1 success、回读逐字节 2/2 MATCH、真云 admin 只读 smoke（stats 四键全数值、`booked` 视图 ok、非法状态拒绝）；**staff/finance 真云正例未取**。
- **已知缺口（必须写进“没能验证的事”）**：① finance 真云正例未取；② staff 真云正例未取（R6 后 staff 三卡/预约卡仅本地夹具＋模拟器）；③ 索引/`created_at` 混型/>1000 条未验；④ B00 正例（真实 user 身份分页）未取；⑤ 320/375/430、系统大字/读屏/键盘未采集；⑥ R6 真机未采集（R3→R5 已由需求方复看闭环，无 Android/iPhone 矩阵）；⑦ 真云现存 2 张测试单系 X 按需求方授权所造，**不属于候选内容**，勿当作验收数据。
- **冻结规则**：C 审期间本包受审集合不得变动——即本 Δ 的**源码 5 项＋docs/tasks 8 项**，加上 `c01Drift` 复算的 **132 项**（其中 8 项即本 Δ、允许变化；其余 **124 项必须保持不变**，任何一处变化都算候选漂移）；X 只在 76/77/80 追加状态；一旦发现候选变动，按 §5 步骤 1 退回 X 重新冻结。
- **报告**：唯一可写文件＝`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-02-addendum.md`（**不写** `tasks/review-jade-02.md`）。按 §8 实跑双解释器 selfcheck 与各套件、逐项复算本包 hash、抽查增量源码与部署证据；四行交 X。
- **保留项**：只审本 Δ 及其必要影响；§7「必须保留」与 §10「冲突报告」对本节同样生效。
