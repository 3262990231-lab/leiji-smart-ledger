# 墨玉任务 JADE-03-B01 · B · 统计与客户服务端聚合（`statistics` 四 action）

## 1. 身份、版本、基线

- 角色：B；规格：JADE-1.0（[art-direction](../docs/ui-redesign/art-direction.md)＋[development-plan](../docs/ui-redesign/development-plan.md) DEV-04/05/09/10）；**基线 HEAD=`69c1a936819a9e025b1b203ca18417764f868859`**（工作区干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录）。
- 来由：第三轮（老板「统计」＋「客户」两面）第一包＝[round-01-plan §7](../docs/ui-redesign/round-01-plan.md)「先 B01→X 契约/后端验收→A05」；[DEV-09](../docs/ui-redesign/development-plan.md) 已把 B01 的前置钉为「X00 冻结口径/接口/历史样本」——**本任务书就是那次冻结**。`statistics` 云函数与 `run-jade-statistics.js` 目前**都不存在**（X 已核）。
- 本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/关键约束/验收），逐条确认 §6 的 X 冻结项，X 核对后开工。**

## 2. 本包唯一目标

新建**一个**云函数 `statistics`，实现 DEV-05 契约版本1 的**四个只读 action**：`moneyOverview`、`customerOverview`、`customerRanking`、`customerDetail`，并配一套独立离线测试。

不包含：任何前端（A05 另包）、底栏/路由、`ledgerList`/`userList`/`oilRequest`/`oilRecord` 的改动、共享 mock 与 `selfcheck.ps1`、索引与集合创建、部署、真云联调。**部署与索引由 X 授权后另行处理**，本包不得自行上云。

## 3. 必读

- 本任务书（§6 是冻结契约，冲突时以 §6 为准）；
- [development-plan](../docs/ui-redesign/development-plan.md)：**DEV-04**（4.1 消费与收款分离 / 4.2 有效订单记录 / 4.3 人数 / 4.4 时间精度完整性）、**DEV-05**（5.1 通用格式 / 5.2 moneyOverview / 5.3 customerOverview / 5.4 customerRanking / 5.5 customerDetail / 5.6 完整响应夹具 / 5.7 错误码）、**DEV-09 B01 行**、**DEV-10.1**（S-01…S-12）；
- 只读对齐实现（**不得修改**）：`cloudfunctions/userList/index.js`（欠款算法 `Σ debt_amount − users.debt_settled_total`，含「聚合必须显式 limit」的教训）、`cloudfunctions/oilRequest/index.js`（`totalDebtFor`、租户/角色纪律）、`cloudfunctions/oilRecord/index.js`（字段名与白名单）、`cloudfunctions/ledgerList/index.js`（收支方向/来源/分类常量、确认与作废规则、`crypto` 用法）；
- `tools/local-test/mock-cloud.js`（**只读**：确认哪些算子可用，见 §6-J）、`tools/local-test/run-requests.js`（测试写法样例）、[docs/76](../docs/76-todo.md) 当前状态。

## 4. 文件白名单与禁止项

允许（4 个，逐条）：

| 路径 | 范围 |
| --- | --- |
| `cloudfunctions/statistics/index.js` | **新增**，本包全部服务端实现 |
| `cloudfunctions/statistics/package.json` | **新增**，与现有云函数同格式（`wx-server-sdk` 依赖） |
| `tools/local-test/run-jade-statistics.js` | **新增**，本包独立测试（S-01…S-12 ＋ §5.4 补充） |
| `tasks/delivery-jade-01-b.md` | **末尾追加**「JADE-03-B01」段；原 34292 B 前缀逐字节不变 |

禁止：其余全部——`cloudfunctions/` 下其它函数（含 `oilRequest`/`ledgerList`/`userList`/`oilRecord`）、`tools/local-test/mock-cloud.js` 与 `mock-wx.js`、`tools/selfcheck.ps1`、`project.config.json`、`pages/*`、`components/*`、`styles/*`、`utils/*`、`docs/*`、X 的任务书与旧证据；不提交、**不部署**、不建集合、不改索引、不创建对话、不继续下一包。

## 5. 编号步骤

1. **复述**：目标/文件/关键约束/验收；逐条确认 §6 各项（尤其 A 信封、B 鉴权、E 快照游标、F 完整扫描）。有疑问**报 X**，不自行改口径。
2. **骨架**：`statistics/index.js` 顶部完成 `cloud.init` / `db` / `require('crypto')` / 常量表；`exports.main` 按 §6-A/B/C 做入口校验与错误映射。
3. **源读取层**：一个内部函数把 `oil_records` 按「租户＋未删＋未取消确认＋期间」读成完整集合（§6-D/F）：显式 `skip`/`limit` 循环，直到取满或空页。
4. **四个 action**：按 §6-D 实现 `moneyOverview` / `customerOverview` / `customerRanking` / `customerDetail`；金额一律走 §6-D3 的整数分转换；趋势桶按 §6-C3 补齐。
5. **快照与游标**：按 §6-E 实现 `snapshotVersion` 与不透明游标；跨页版本不一致返回 `CURSOR_EXPIRED`。
6. **反例与边界**：越权（user/staff/finance）、保留字段、停用/注销/无租户、跨租户 `userId`、坏日期/坏金额、超额、超运行限额。
7. **测试**：写 `run-jade-statistics.js`（S-01…S-12 ＋ §5.4 补充），用 `mock-cloud.js` 现有算子；**不得改共享 mock**。
8. 跑 §8 全绿，四行交回；**不部署**。

### 5.4 本包新增用例（编号不得与 S/P/F/N/V 冲突）

除 DEV-10.1 的 S-01…S-12 与 DEV-10.2 的 P-01…P-03（statistics 部分）外，X 点名补充：

- `SB-01`：空 `statistics` 库 → 四个 action 均返回成功信封且全 0/空，不抛异常、不返回 `null` 字段。
- `SB-02`：`periodType`/`period` 非法组合（`2026-9`、`2026-13`、`26`、缺参、非字符串）→ `INVALID_ARGUMENT`，不落到 INTERNAL。
- `SB-03`：保留授权字段（`tenant`/`tenantId`/`tenant_id`/`openid`/`role`/`scope`/`owner`/`ownerOpenid`）逐个出现 → `INVALID_ARGUMENT`；`userId` 在 `customerDetail` 外出现 → `INVALID_ARGUMENT`。
- `SB-04`：同一身份在月内多日多单——月汇总去重成 1 人、日桶可各自计 1；断言「`totalCustomers` ≠ 各日桶人数之和」是正确行为，不是缺陷。
- `SB-05`：`snapshotVersion` 确定性——同一数据两次调用结果相同；改一条影响排行的记录后版本必变；改一条**不影响排行**的记录（如无消费的注册）版本不变（§6-E4）。
- `SB-06`：游标健壮——伪造 base64、篡改 `period`/`tenant`/`offset`、`offset` 越界 → `CURSOR_EXPIRED`，且**不得**因此返回任何行。
- `SB-07`：`customerDetail` 的 `userId` 跨租户/已注销/不存在 → `NOT_FOUND`（三者响应一致，不泄露存在性）。
- `SB-08`：金额异常——`paid_amount` 为 `-1`、`1.005`、`"abc"`、`NaN`、超大（超安全整数）→ `DATA_INCONSISTENT`（**不得**静默当 0 或截断）。
- `SB-09`：完整扫描与上限——夹具造 **250 条**有效记录（远超真云单页上限）时汇总/人数/排行仍完整（证明分页循环真的在跑）；再用另一个夹具把记录数顶到实现自设的硬上限，断言返回 `AGGREGATION_INCOMPLETE` 而**不是**把已读部分当总额返回成功。
- `SB-10`：只读性——四个 action 前后 `users`/`oil_records`/`ledger_entries` 三集合快照逐字节不变（含失败路径）。

## 6. 契约与正反例（**X 冻结，冲突时以本节为准**）

### A. 信封与错误码

- 成功：`{ code: 0, message: 'ok', data: {...} }`（**数字 0**）。
- 失败：`{ code: '<字符串码>', message: '<脱敏短句>', data: null }`。
- 码表只用 DEV-05 §5.7 的八个：`UNAUTHENTICATED` / `FORBIDDEN` / `INVALID_ARGUMENT` / `NOT_FOUND` / `CURSOR_EXPIRED` / `DATA_INCONSISTENT` / `AGGREGATION_INCOMPLETE` / `INTERNAL_ERROR`。**不新增码**。
- 旧云函数继续用 `{ok,data}`，**本包不改它们**；前端适配器已支持两种信封（A01 已扩，旧协议优先按布尔 `ok`）。

### B. 鉴权（四个 action 同一条门）

- 无 `OPENID` → `UNAUTHENTICATED`。
- 取 `users` 中该 `_openid` 的记录：查不到 / `role !== 'admin'` / `is_active === false` / `deleted === true` / `tenant_id` 不是非空字符串 → `FORBIDDEN`。
- **`platform_admin` 只从 `users.platform_admin === true` 读**（禁止在云函数里写 openid 名单），且**不豁免** admin 要求与租户要求。
- 所有读一律限当前租户：`tenant_id === caller.tenant_id`；跨租户对象与不存在**返回同一个 `NOT_FOUND`**。
- 日志只打固定诊断码，不打 openid/手机号/金额明细。

### C. 参数

1. 通用：`action` 必填、四枚举之一；`periodType ∈ {month, year}`；`period` 与类型匹配（`YYYY-MM` / `YYYY`，月 01–12），不合法 → `INVALID_ARGUMENT`。
2. `pageSize` 仅 `customerRanking`：默认 20、整数 1–50；`cursor` 首屏 `null`/缺省。
3. 时间固定 `Asia/Shanghai`，区间**左闭右开**；`startAt`/`endAt`/`asOf` 为毫秒。月桶按日补齐 28–31 个，年桶 12 个；过去空桶各项 0；**尚未开始的桶 `occurred:false` 且测量值 `null`**；当前未结束桶 `partial:true`。`complete` 只有完整成功才可为 `true`（缺失 = 失败，不返回）。
4. 成功 `data` 必含 `schemaVersion:1`、`periodType`、`period`、`timeZone:'Asia/Shanghai'`、`startAt`、`endAt`、`asOf`、`complete:true`；新金额字段一律 `Cents` 整数。

### D. 口径（照 DEV-04，X 已核现状）

1. **有效经营订单记录**（数据源 `oil_records`）：`tenant_id` 为当前租户 ∧ `deleted !== true` ∧ `confirmed !== false` ∧ **命中三条候选之一**：`request_id` 非空字符串 ∨ `operator_openid` 非空字符串 ∨ `paid_amount`/`debt_amount` 至少一项 `> 0`。三条都不成立（自用记录）→ 排除。**不得**用「`paid_amount > 0`」当唯一条件（纯欠款单会丢）。
2. **消费额** = `Σ(paid_amount + debt_amount)`，按 `recorded_at` 归期；`debt_amount` 是**该笔原始欠款**，结清不回写。收款（欠款回收）计入收入、**不计入消费**。
3. **元→分**：先把值转字符串，必须匹配 `^\d+(\.\d{1,2})?$`（无负号、最多两位小数）；否则 `DATA_INCONSISTENT`。用字符串整数部分＋两位小数拼出整数分，**不得**用浮点乘 100。汇总必须为安全整数，越界 → `DATA_INCONSISTENT`。
4. **人数**：`registeredCustomerCount` = 查询时该租户 `role:'user'` ∧ `deleted !== true` 的账号数（停用未注销仍在册）；`newRegisteredCustomerCount` = 上述在册客户中 `created_at` 落在期间的；`consumingCustomerCount` = 期间有有效订单记录的内部身份去重数。三者互不替代，趋势各桶独立去重。
5. **`moneyOverview`**：`incomeCents`＝已确认订单实收（`oil_records.paid_amount`，同租户/未删/未取消确认/按 `recorded_at` 归期）＋有效手工收入（`ledger_entries` 中 `direction:'income'` 且非订单来源）＋欠款回收（`source_type:'debt_settlement'`）；`expenseCents`＝`ledger_entries` 中 `direction:'expense'`，沿用既有确认/日期/作废规则；`balanceCents = income − expense`（可负）；`pendingCount`＝既有待确认范围（`done ∧ confirmed===false` 的订单数，沿用 oilRequest 口径），不计入已确认收支。
   - `incomeComposition` 固定三键 `orderReceipt`/`debtRecovery`/`otherIncome`（无数据显示 0，**空列表也不除 0**）；`expenseComposition` **只沿用 `ledgerList` 现有分类**（`fuel`/`stove`/`reimbursement`/`other`，label 用其既有中文），不新设会计分类；未知/缺分类归 `other`。
6. **`customerDetail.currentDebtCents`**＝`max(0, Σ debt_amount(该客户·同租户·未删·confirmed!==false) − users.debt_settled_total)`（与 `oilRequest.totalDebtFor`、`userList` 一致）；`debtAsOf` 标当前时点，**不归属所选期间**。
7. **`orderVolumeLitres`**＝有效订单记录 `amount` 之和，内部以 1/100 升整数累计、输出 `milli/100`；空期 0；非有限值 → `DATA_INCONSISTENT`。

### E. 排行、快照与游标（DEV-05 §5.4 要求「由 B01 任务书明确」——本节即冻结值）

1. 排序：`consumptionCents DESC`，同额时按**内部身份**（`user_openid`，不下发）字符串升序；`rank` 从 1 连续编号，**并列不跳号**。
2. `items[]`：`{rank, userId, displayName, detailAvailable, consumptionCents, orderCount, orderVolumeLitres}`。`userId` = 关联到的**本租户未注销** `users._id`；关联不到 → `userId:null`、`displayName:'历史客户'`、`detailAvailable:false`（**禁止**按 openid 读跨租户/已迁出资料）。
3. `totalCustomers` = 期间去重消费者**完整**数（与第一页无关）；`hasMore`/`nextCursor` 由 `offset + pageSize < totalCustomers` 决定。
4. **`snapshotVersion`**＝对本次排行结果做 `sha256` 十六进制小写全串，输入串为按 §E1 排好序后每行 `内部身份|consumptionCents|orderCount|volumeMilli` 以 `\n` 连接（`require('crypto')`）。**只有排行结果本身**进版本：不影响排行行的数据变化不触发失效（这点必须写进 B 报告）。
5. **游标**＝`base64url(JSON)`，内容仅 `{v:1, tenant, periodType, period, sort:'consumptionCents', offset, snapshotVersion}`；**不接受客户端提供的金额/身份/排名**。服务端每次请求重算快照：`v/tenant/periodType/period/sort` 任一不符、或 `snapshotVersion` 与重算值不等、或 `offset` 非整数或不在 `[0, totalCustomers]` → `CURSOR_EXPIRED`（该次**不返回任何行**）。前端收到即提示已更新并重拉第一页。
6. 「默认只看前 5」是**前端折叠**，服务端始终按 `pageSize` 返回，不得内部截 5。

### F. 完整性与规模

- 服务端必须**扫完整分区**：显式 `skip`/`limit` 循环（单页 ≤ 100）或等价手段，**不得**依赖默认 20/100 条、**不得**写 `.limit(1000)` 当完整结果、**不得**用聚合默认 20 组（既有教训：`group` 后必须显式 `limit`）。
- 超出运行限额时返回 `AGGREGATION_INCOMPLETE`，**不得**把已读部分当总额。
- 源日期为 `Date`/服务端时间对象/毫秒/字符串混型时统一转毫秒并校验；坏日期 → `DATA_INCONSISTENT`，不猜「现在」。
- 本包**不做缓存**（无快照表、无预热）；响应不落库。

### G. 正例 / 反例

- 正例：S-01（实收 500 欠 200，再回收 200 → 消费恒 700、收入 500→700、回款归收款期）；S-03（实收 0 欠 700 的已确认单 → 消费 700、消费者 1、收入 0）；S-05（9 月记录 10 月确认 → 查询时回补 9 月，10 月不重复）。
- 反例：用 `paid_amount > 0` 过滤（丢纯欠款）；把 `debt_amount` 当客户当前欠款相加；把 `ledger_entries` 手工账或 `debt_settlement` 计进客户消费；用前端传入的 `tenant`/`role` 决定租户；游标只放 `offset` 不做版本校验（错版混排）；把聚合默认 20 组当完整；把 `DATA_INCONSISTENT` 悄悄当 0。

### H. 必须保留

其它云函数、前端、共享 mock、`selfcheck.ps1`、`project.config.json` 一律零改动；`oil_records`/`ledger_entries`/`users` **只读**，本包零写入（含失败路径）。

### J. 本地替身可用算子（X 已读 `mock-cloud.js`）

`where/orderBy/skip/limit/get/count/add/update/set/doc`、`aggregate().match().group().limit().end()`（仅 `$.sum`）、`command` 的 `eq/neq/gte/gt/lte/lt/or/and`、`db.RegExp`、`serverDate`、`runTransaction`。
**`_.in` 未实现**（用了会直接抛错）——需要集合条件时用 `_.or`/`_.and` 组合。替身的 `get()` **不模拟真云 20 条默认上限**，所以 §F 的分页循环要靠 `SB-09` 这类显式断言来证明，不能靠「本地没截断」当作已完整。

## 7. 必须保留

九个既有云函数与所有前端文件的现有行为；`oilRequest.listMine` 分页契约；`ledgerList` 的收支与作废规则；`userList` 的欠款/结清算法；既有三集合的字段名与软删/确认语义（缺 `confirmed` 字段 = 旧数据 = 已确认）；权限每次读都重新鉴权，旧游标不能绕过账号/租户变化。

## 8. 验收

- 离线（B 必须全跑，交原始输出）：`powershell` 与 `pwsh` 两解释器跑 `tools\selfcheck.ps1`，**FAIL=0 / WARN=1**（第 11 项会新增 `statistics|...` 的「已实现但无页面调用」明细——**照实收录，不算缺陷**，A05 接线后消失；FAIL 必须为 0）；`node tools/local-test/run-jade-statistics.js` 全绿；`run-cases`/`run-features`/`run-pages`/`run-requests`/`run-jade-user`/`run-ledger`/`run-jade-finance` **不回退**；`git diff --check` 退出码 0。
- 交回附**「DEV-04/05 条款 → 实现位置 → 用例」对照表**（至少覆盖 §6-D1 三条候选分支、纯欠款、自用排除、旧 `confirmed` 缺省、人数三定义、金额三点、上海边界、快照游标）。
- 交付四行＋每个文件的**绝对路径/字节数/SHA256**；报告仅追加。
- X 闸门：离线复跑＋反例复现（越权、保留字段、跨租户、坏金额、游标伪造、只读性）；**部署/索引/真云 smoke 由 X 在授权后另行执行**。

## 9. 交付与停止

只交本包四个文件；交回 X 后停止。不提交、不部署、不建集合、不改索引、不发布、不创建对话、不派子智能体、不自行接 A05。

## 10. 冲突报告

编号／基线 SHA／文件行号／观察事实／与哪条规范冲突／已排除什么／需要 X 决定什么。规格与现状冲突时**先停该点、报 X**，其余不受影响的已授权工作可继续。

## 11. X 回执（2026-10-07 复述核对：**通过，可开工**）

- **基线**：实测 HEAD=`6907352f1590968955e32b5211ce3a75031e6a26`；相对任务书写值 `69c1a93` 的差异＝`docs/76-todo.md`、`docs/77-handover-x.md`、`tasks/round-jade-03-b.md` 三文件（+150/−1，**代码零差异**，X 已核 `git diff --stat 69c1a93..HEAD`）。**按实测 HEAD 实施。** B 的只读核对（`cloudfunctions/statistics/` 与 `run-jade-statistics.js` 均不存在；报告前缀 34292 B/`7260604F…`）与 X 记录一致。
- **Q1 `pendingCount` 期间范围——准**：沿用既有待确认视图、**不按期间**；谓词＝`requests` 集合 `status==='done'` ∧ `confirmed===false`（注意是 **requests**，不是 `oil_records`），**严格本租户**。与 `oilRequest.stats.pendingConfirm` 的唯一差别：那里对 `platform_admin` 放宽租户（`scope.platformAdmin ? [] : [ownTenant(scope)]`），本函数**不放宽**（DEV-05 §5.1「所有 action 要求有效 admin、当前租户」）。**连带硬要求（X 会转达 A05）**：该数字的 UI 文案不得写成「本月/本期」，只能表达「当前待确认」。
- **Q2 畸形金额——准，边界按下述收紧**（逐条评估同租户、`deleted!==true` 的 `oil_records`）：①`confirmed===false`（待确认）的行**整行不参与任何统计**（消费/收入/人数/排行），其金额合法性**不检查**，但必须**显式跳过**（不得当 0、不得当自用排除）；②其余行若 `paid_amount`/`debt_amount`/`amount` **存在**（非 `undefined`/`null`）却不可按 §6-D3 解析（负值、>2 位小数、非数字字符串、非有限、超安全整数）→ `DATA_INCONSISTENT`，**不得**静默当 0 或混作自用排除；③**字段缺失（`undefined`/`null`）不是畸形**，按 0 处理（旧数据缺 `paid_amount`/`debt_amount` 合法）。依据 DEV-04 §4.2。
- **Q3 `expenseComposition` 形态——准**：`incomeComposition` **恒返三键** `orderReceipt`/`debtRecovery`/`otherIncome`（金额可为 0、顺序固定）；`expenseComposition` 只列**非零**分类，无支出＝`[]`，顺序固定 `fuel`/`stove`/`reimbursement`/`other`，label 用 `ledgerList` 既有中文，未知/缺分类归 `other`。这种「一边恒三键、一边可为空数组」的不对称是 §5.6 夹具的既定形态——**B 照做，A05 不得「修正」**。
- **Q4 非 ranking 传 `pageSize`/`cursor`——准**：按 §6-C「仅 customerRanking」收紧为 `INVALID_ARGUMENT`（与 §6-B 保留字段同一严格风格，早暴露前端契约错）。
- **Q5「客户」判据——准**：ranking 关联与 `customerDetail` 对象＝同租户 ∧ `deleted!==true`，**不额外限定 `role`**（§4.2 只要求「关联不到当前租户可访问 users 对象时显示『历史客户』」）；只有 `registeredCustomerCount` 限定 `role:'user'`。`customerDetail` 目标不存在／已注销／跨租户 → **同一个** `NOT_FOUND`。
- **Q6 扫描上限与体积负值——准**：单请求**总读行预算** `MAX_SCAN_ROWS = 5000`（跨集合累计的命名常量），超预算 → `AGGREGATION_INCOMPLETE`；`amount` 负值/非有限 → `DATA_INCONSISTENT`（同金额规则）。**已登记为已知限制**：某租户 `oil_records` 超过 5000 行时，统计页在预聚合落地前会稳定返回 `AGGREGATION_INCOMPLETE`——这是规格要的「不返回部分值」，不是缺陷；预聚合与重建校验按 DEV-04 §4.4 排后续轮次单独出任务书。`SB-09` 的「硬上限夹具」即 **>5000 行**（造 `MAX_SCAN_ROWS+1` 条）。
- **Q7 基线——准**：见上，按 `6907352` 实施。
- **补钉三条（X 已核源码，B 照此实现）**：①`ledger_entries` 侧沿用既有规则＝**`confirmed === true`**（与 `oil_records` 的 `confirmed !== false` **不同**：手工账待确认不进账面）；②`moneyOverview.pendingCount` 取 `requests` 集合；③本包**完全不用 `aggregate`**（纯完整扫描＋JS 累计）——X 同意，且正好绕开替身只支持 `match→group($.sum)` 的限制；但因此 §F「扫完整」**必须**由 `SB-09` 证明，不能靠「本地没截断」。
- 其余照 §5/§8：新增 S-01…S-12＋SB-01…SB-10，原 ID 只增不减；交回四行＋绝对路径/字节数/SHA256＋「DEV-04/05 条款→实现位置→用例」对照表；**不部署、不建集合、不改索引、不提交**。**复述通过、可开工。**

## 12. X 复验结论（2026-10-07：**未通过**，1 必须改 ＋ 1 建议改）

**交回指纹（X 逐文件复算，全 MATCH）**：`cloudfunctions/statistics/index.js` 28874/`6B4C57C88C733EEDB76678DF0F4CB84DA4C6A05B1D3C6F0FA31C1CF5095B322F`；`package.json` 222/`195117DD…`；`tools/local-test/run-jade-statistics.js` 48157/`22438F6A…`；`tasks/delivery-jade-01-b.md` 43655/`E4D5222F…`，**前 34292 B 前缀 `7260604F…` 逐字节保持**。

**离线（X 复跑原始输出）**：`powershell` 与 `pwsh` selfcheck 均 **FAIL=0/WARN=1**（第 11 项新增四条 `statistics|…`，与预告一致）；`run-jade-statistics` **PASS=25 FAIL=0**；`run-cases` 40/0＋1 旧 DEFECT、`features` 25/0、`pages` 179/0、`requests` 67/0、`jade-user` 107/0、`ledger` 43/0、`jade-finance` 11/0 **不回退**；`git diff --check`=0。

**X 独立复验（不读 B 的用例文件，自建夹具与期望值）**：`tmp/jade-03-b01-x-verify/x-verify-statistics.js`（tmp 工具，不入库）→ **11 PASS / 1 FAIL**。已通过：DEV-04 固定例、构成表形态（恒三键 vs 非零数组）、趋势与总额一致、人数三定义（含停用/注销/角色/跨租户）、排行 rank 连续与两页不重不跳、响应不含内部身份、游标篡改 `CURSOR_EXPIRED`、详情三态同码 `NOT_FOUND`、越权/保留字段/非 ranking 参数、坏金额五种、只读性（四集合逐字节不变）、期间外不计入。

### R-J03-B01-01【必须改】`currentDebtCents` 单位混用（分 − 元）

- 位置：`cloudfunctions/statistics/index.js:629-631`——`(oil.debtByIdentity[identity] || 0)` 是**分**，`Number(target.debt_settled_total)` 是**元**，直接相减。
- 单位证据：`cloudfunctions/userList/index.js:521/532/580`（`settledAfter = settledBefore + cleared`，`cleared` 来自 `debt_amount` 的元聚合，回收账目 `amount: cleared` 同为元）与 `cloudfunctions/oilRequest/index.js:240-254`（`totalDebtFor`＝元 − 元）。
- 复现（X）：客户 `debt_amount` 合计 300 元、`debt_settled_total` 100 元 → 期望 `currentDebtCents = 20000`，**实测 29900**（30000 − 100，把 100 元当成分）。
- 修法：`debt_settled_total` 同样走 §6-D3 的元→分字符串定点转换后再相减，即 `Math.max(0, ΣdebtCents − settledCents)`；并补一条**结清额非 0** 的用例（现有用例显然只用了 0，才没暴露）。
- 影响：只在「该客户有结清记录」时出现，偏差随结清额放大，表现为**当前欠款偏低**。

### R-J03-B01-02【建议改】`scanRows` 跨页无稳定排序

- 位置：`cloudfunctions/statistics/index.js:251`——`where(...).skip(offset).limit(C.SCAN_PAGE).get()` 循环里没有 `orderBy`。
- 同仓先例：`cloudfunctions/ledgerList/index.js:189-200` 的 `fetchAll(collection, where, orderField)` 对 `oil_records`/`ledger_entries` 的扫描**带** `orderBy(orderField,'desc')`。
- 风险：跨页扫描期间集合发生变化时，无排序的 skip/limit 可能**重复或漏读**；本函数漏读即等于金额少算，与 DEV-04 §4.4「不得把部分汇总称完整」直接冲突。
- **未复现**（静态替身数据不变，本地不暴露），属代码审读发现。修法一行：加 `.orderBy('_id','asc')`（唯一稳定键），并补一条「分页不重不漏」断言。

**接受不改**：`detailView` 用 `doc(userId).get()` 读到跨租户对象后即判 `NOT_FOUND`（不向客户端泄露存在性）；`rankingView`/`detailView` 一律经 `user_openid` 关联，响应与日志不含内部身份——均符合 §6-B/§6-E。

**冻结状态**：本包**未冻结、未提交（代码）、未部署**。B 修完 R-J03-B01-01（建议同包一并修 R-J03-B01-02）后交回，X 复跑同一条命令集全绿，才冻结并进入部署授权流程。

## 13. X 复验（第二轮 2026-10-07：**通过**，已随本次提交冻结；未部署）

- **退修交回指纹（X 逐文件复算，全 MATCH）**：`cloudfunctions/statistics/index.js` **29191**/`26AB1A6B7DA7D51EAAAA74D36615A8BDD84E54D57DD071840BB72C1EADE14C5D`；`cloudfunctions/statistics/package.json` 222/`195117DD…`（未改）；`tools/local-test/run-jade-statistics.js` **50614**/`CC0D64152DA4D17C79704F38B2A3E0F9A064A6295C7166434C5A31B798FBAD1D`；`tasks/delivery-jade-01-b.md` **47494**/`B158EABB…`，**前 43655 B 前缀 `E4D5222F…` 逐字节保持**。
- **两处退修实证（X 读源码，不止看回话）**：①`currentDebtCents` 先 `moneyCents(target.debt_settled_total,'SETTLED')` 再相减（`index.js:632`），并顺带继承「畸形结清额 → `DATA_INCONSISTENT`」；②`scanRows` 已加 `.orderBy('_id','asc')`（`index.js:252`）。全文件单位再审：只剩 `moneyCents` 的 ×100 与体积 milli 的 ×100/÷100，**无第二处混用**。
- **X 独立夹具（同一套、未改动）**：`tmp/jade-03-b01-x-verify/x-verify-statistics.js` → **12 PASS / 0 FAIL**（上轮唯一红灯 X-07 转绿，其余 11 项无回退）。
- **B 套件**：`JADE-STATISTICS PASS=27 FAIL=0`（原 25 例逐条保留＋SB-11 结清额非 0／下限 0、SB-12 250 条跨页 3137500 分）。
- **离线**：`powershell` 与 `pwsh` selfcheck **FAIL=0/WARN=1**；`run-cases` 40/0＋1 旧 DEFECT、`features` 25/0、`pages` 179/0、`requests` 67/0、`jade-user` 107/0、`ledger` 43/0、`jade-finance` 11/0；`git diff --check`=0。
- **冻结**：本次提交即 **JADE-03-B01 候选冻结**（4 文件）。**未部署、未建集合、未改索引**；部署＋回读 MATCH＋真云 smoke 待需求方授权后由 X 执行。
- **未采集照挂**：真云正例（admin 四 action 真跑）、索引与性能、>5000 行时真云 `AGGREGATION_INCOMPLETE` 表现、A05 前端接线、320/375/430、系统大字/读屏/键盘、真机、C 独立审查。

## 14. X 部署＋回读 MATCH＋真云 smoke（2026-10-07：**已完成**，需求方授权「部署」）

- **部署**：`cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names statistics --remote-npm-install`。第 1 次被腾讯云挡（`FailedOperation.UpdateFunctionCode`：函数处于 Creating）、第 2 次 `ECONNRESET`、第 3 次 CLI 长时间无输出后最终返回 `timeout waiting for function to deploy`（**本地等待超时**，未再重试）——**但代码实际已上传成功**，由回下载证实。**首次创建新函数时「建完即抢传代码」是已知时序坑**，记在 [80 附录](../docs/80-verification.md)。
- **回读逐字节（2/2 MATCH）**：`statistics/index.js` local=cloud=**29191**/`26AB1A6B7DA7…`；`package.json` local=cloud=**222**/`195117DDF488…`；下载目录含 `node_modules` → `--remote-npm-install` 生效。**云端自此＝冻结版 `211ba87`。**
- **真云只读 smoke（admin，四 action 全跑，无写云端、无 PII）**：外层信封 `[code,data,message]` 生效；`moneyOverview` 2026-10 = income 1102700／expense 200223／balance 902477（自洽）、pendingCount 1、trend 31 桶、收入构成三键合计=总额、支出构成只列非零（`reimbursement`）；`customerOverview` = registered 1／new 0／consuming 1／500 分／1 笔／1 升，Σ桶=总额；`customerRanking` = totalCustomers 1、rank 连续、`snapshotVersion` 64 hex、响应无身份泄露；`customerDetail` 消费与排行首项一致、`debtAsOf===asOf`；**反例五连全对**（保留字段／坏期间／未知 action／垃圾游标／非-ranking 参数 → `INVALID_ARGUMENT`×4＋`CURSOR_EXPIRED`，data 全 null）。
- **旁证**：`userList.list` 角色分布 total=3 `{user:1,staff:1,admin:1}`、deleted=0 → `registeredCustomerCount=1` 与数据相符（租户账号构成较 2026-10-02 记录有变化，属数据变化非缺陷）。
- **未采集**：>1000 条/索引与性能、>5000 行真云 `AGGREGATION_INCOMPLETE` 表现、staff/finance 真云反例（无登录态）、A05 前端接线、320/375/430、大字/读屏/键盘、真机、C 独立审查。
- **下一步**：X 出 A05 任务书（老板「统计」＋「客户」两面＋底栏补到 4 格）；A05 接线前，selfcheck 第 11 项会持续报四条 `statistics|…`「无页面调用」明细，属预期。
