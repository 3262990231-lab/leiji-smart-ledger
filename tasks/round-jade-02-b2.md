# 墨玉任务 JADE-02-B2 · B · B 小包（staff「预约」筛选＋三统计卡全量计数）

## 1. 身份、版本、基线

- 角色：B；规格：JADE-1.0；**基线 HEAD=`d29e6c1`**（C02 分诊记录提交；工作区干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录）。
- 来由：R3 签发前复核（[76](../docs/76-todo.md) 2026-10-05 条）裁定「staff『预约』卡保持静态、不做点击；预约筛选另排 B 小包（`oilRequest.list` 增 booked 过滤）过闸后再接」；R3 §6.3-3 前置回执「筛选期间统计卡保持上一次『全量可靠』的数字」。C02 分诊后（2026-10-06）本包放行。
- 本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/约束/验收＋§6 语义口径逐条确认），X 核对后开工。**

## 2. 唯一目标

两项、同一包交回：

- **B2-D1 预约筛选**：`oilRequest.list` 增加**派生视图 `booked`**——「有预约时间且尚未走完流程」的单：`expect_at` 非空 **且** `status ∈ {pending, accepted}`。
- **B2-D2 三卡全量计数**：新增**只读 action `stats`**——按租户返回四个全量计数 `{ pending, accepted, booked, pendingConfirm }`，供订单页三统计卡取数（staff＝待接/已接/预约；finance·admin＝待接/已接/待确认）。

不包含：前端改动（A 接线另包）、`ledgerList`/`userList`、列表/详情/状态机既有行为、部署（X 授权后另行）、其它重构。
交付后由 X 过闸（离线复跑＋负例复现）；部署与回读 MATCH 按授权另行。

## 3. 必读

- 本任务书；[docs/76](../docs/76-todo.md) 当前状态；
- [R3 任务书](../tasks/round-jade-02-a-r3.md) §6.3-3（筛选期数字口径）与签发前复核条（预约卡静态裁定）；
- `cloudfunctions/oilRequest/index.js` 全文（尤其 `list` 的 `statusView` 分支、`canHandleOrders`、`LIST_LIMIT*`、`_.or/_.and/_.neq` 既有用法）；
- `pages/staff/requests/requests.js`（**只读**，对齐语义）：`statsOf`（staff: `booked = !!item.expect_at`；finance/admin: `pendingConfirm = done ∧ confirmed===false`）与 `statsReliable`；
- `tools/local-test/run-requests.js`（现有 61 例，原 ID 不得动）；`tasks/delivery-jade-01-b.md`。

## 4. 文件白名单与禁止项

允许：

| 路径 | 范围 |
| --- | --- |
| `cloudfunctions/oilRequest/index.js` | 仅：`list` 增 `booked` 派生视图；新增只读 `action='stats'` |
| `tools/local-test/run-requests.js` | 新增 B2 用例（原 ID 只增不减）；不改共享 mock |
| `tasks/delivery-jade-01-b.md` | 末尾追加「JADE-02-B2」段；原前缀逐字节不变 |

禁止：其余全部——前端（`pages/*`、`components/*`、`styles/*`）、`utils/*`、其它云函数、共享 `mock-cloud.js`/`mock-wx.js`、`selfcheck.ps1`、`project.config.json`、X 文档与旧证据；不提交、**不部署**、不建集合、不改索引、不创建对话、不继续下一包。

## 5. 编号步骤

1. **复述**：目标/文件/约束/验收；逐条确认 §6 的 `booked` 三态语义（空串/缺失/有值）与 `stats` 四键口径；说明 mock 支持的查询算子（⚠️ `run-requests` mock **未实现 `in`**，见 `oilRequest:783` 注释——请用既有已被 mock 覆盖的算子组合）。
2. **B2-D1**：`list` 的 `statusView` 分支新增 `booked`——叠加 `expect_at ≠ ''`（与前端 `!!item.expect_at` 等价；**缺失与空串都按未预约**）与 `status ∈ {pending, accepted}`；其余派生视图（`pendingConfirm`/`confirmed`/`inProgress`/`all`）、原始状态、时间/关键词/alertOnly、排序、分页 limit、staff「只见待处理」内存过滤、信封全部不动；非法 status 仍 `INVALID_PARAM`。
3. **B2-D2**：`action === 'stats'`——`canHandleOrders` 门（staff/finance/admin，停用一律 FORBIDDEN；普通用户 FORBIDDEN）；租户内计数四键：`pending = count(status=pending)`、`accepted = count(status=accepted)`、`booked = count(expect_at≠'' ∧ status∈{pending,accepted})`、`pendingConfirm = count(status=done ∧ confirmed===false)`；**不叠加时间/关键词/alertOnly 等筛选**（全量口径）；只读、无 PII、失败走既有错误码。
4. **测试**（`run-requests.js` 新增，原 61 例不动）：
   - booked 正/负例：pending+有预约 入；accepted+有预约 入；`expect_at:''`、缺失字段、done/cancelled/terminated 出；
   - booked 与时间/关键词/其它状态参数叠加时语义正确；非法 `status` 仍 INVALID_PARAM；
   - stats 四键数值（含空库=全 0）；staff/finance/admin 同构；普通用户/停用 FORBIDDEN；租户隔离（跨租户不计入）；stats 不改变 list/分页。
5. 跑 §8 全绿，四行交回；**不部署**。

## 6. 契约与正反例（X 已核现状）

- **`booked` 语义（X 定）**：`expect_at` 非空 **且** 状态 ∈ {pending, accepted}。依据：前端占位口径＝`!!item.expect_at`（`requests.js:168`），且 staff 列表本就**只见 pending/accepted**（`oilRequest:785-789`）——服务端定义与当前 staff 所见完全一致；finance/admin 若传 `status:'booked'` 同式。
- **`stats` 语义（X 定）**：全量（与筛选无关）、租户内、四键同构返回；前端按角色取三（staff 取 pending/accepted/booked；finance·admin 取 pending/accepted/pendingConfirm）。筛选期间数字保持上一次全量值由前端负责（R3 §6.3-3），服务端不缓存。
- 正例：staff 点「预约」→ 列表只出「未完成的预约单」，与 `stats.booked` 同口径；finance/admin 的待确认计数 = `done ∧ confirmed===false` 全量。
- 反例：把空串/缺失 `expect_at` 算进预约；用 `_.in` 拼查询（mock 未实现）；`stats` 受时间/关键词影响；`stats` 里带客户名/手机号等 PII；为兼容旧参数削掉既有筛选。

## 7. 必须保留

`list` 全部既有分支与参数（含 `listMine` 不动）、状态机与写路径、`updateExpectAt` 终态拦截、权限门与租户隔离、信封 `{ok,data}`/`{ok:false,code,message}`、软删/分页语义、日志脱敏；`oilRequest` 其它 action 零改动。

## 8. 验收

- 离线（B 必须全跑并交原始输出）：`powershell`/`pwsh` selfcheck FAIL=0/WARN=1；`run-requests` 原 ID 全保留＋新增 0 失败；`run-cases`/`run-features`/`run-pages` 不回退；`git diff --check`=0；报告仅追加、原前缀逐字节保持。
- 交回附**「前端口径 → 服务端实现」对照表**（booked 三态：空串/缺失/有值；stats 四键），四行＋字节/hash＋原始输出。
- X 闸门：离线复跑＋booked 三态负例复现；部署/回读 MATCH/真云只读 smoke 按授权另行。
- 后续（不在本包）：X 出 A 接线小包——staff「预约」卡可点（筛选＋选中态）＋三卡数字切 `stats` 全量（保留 R3 §6.3-3 筛选期口径）。

## 9. 交付与停止

COORD-06 四行＋字节/hash＋原始输出；只交本包，交回后停止。不提交、不部署、不建集合、不发布、不创建对话、不派子智能体、不继续下一包。

## 10. 冲突报告

编号／基线 hash／文件行号／观察事实／与哪条规范冲突／已排除什么／需要 X 决定什么。发现范围外问题只报告，不自行修。

## 11. X 回执（2026-10-06 复述核对：通过，可开工）

- **基线**：实测 HEAD=`6177765`（＝任务书写的 `d29e6c1` ＋ B2 任务书提交本身：3 文件 +76 行、源码零差异）——按现 HEAD 实施。
- **Q1 `booked` 常量落点——准**：本包用独立 `C.BOOKED_VIEW='booked'`（`list` 分支可等值比较），**不动 `C.STATUS_VIEW`、`utils/config.js`、`run-consistency.js`**。X 已核 K-16 确按 `config.STATUS_VIEW` 与 oilRequest `STATUS_VIEW` **全等**比较（`run-consistency.js:189-193`）——B 的分析成立。A 接线包**不强制**把 booked 并入 `config.STATUS_VIEW`（预约视图仅订单页使用，A 可用字面量/本地常量）；如 A 包确需统一，由 X 在 A 任务书里同包改两处并同步 K-16 描述。
- **Q2 `stats` 租户口径——准**：与 `list` 同一条租户读纪律（同一 `scope` 来源；`PLATFORM_ADMINS` 默认空→严格本租户；未来注入名单时与 list 行为对齐）；响应不带租户字段。
- **Q3 WARN 报备——接受**：新增 `stats` 会进 selfcheck 第 11 项 WARN 明细（`oilRequest|stats`，A 接线前无页面调用）；FAIL=0/WARN=1 不变——照实收录，不算缺陷；A 接线后自动消失。
- **实现口径复核（X 已读源码）**：`_.gt('')`——mock `__gt` 为 `actual > ''`（缺失字段 `undefined > ''`＝false、空串 false），真云 `$gt` 同型；`_.neq('')` 在 mock 与真云都会把**缺失**当命中——**B 的取舍正确**；`_.or`/嵌套 `_.and` mock 已覆盖（`mock-cloud.js:82-89`）、`_.in` 未覆盖——用 `_.or` 正确。`booked` 与 `stats` 共用同一条件构造器——准（抽成一个本地函数即可，不需新增文件）。
- 其余照 §5/§8：Q-62…Q-67 新 ID、原 61 例不动；交回四行＋字节/hash＋原始输出＋对照表；**不部署**。**复述通过、可开工。**

## 12. X 复验结论（2026-10-06：通过，未部署）

- 指纹：oilRequest 59629/`8434CE79…`、run-requests 64255/`7B9F64F9…`、报告 34292/`7260604F…`（前 28724 前缀 `7FF188DB…` 保持）。
- 离线（X 复跑）：run-requests **67/0**（原 Q-01…Q-61 全在位＋Q-62…Q-67 全过）；selfcheck 双解释器 FAIL=0/WARN=1；git diff --check 0。
- 口径复核：`booked` 三态与前端 `!!item.expect_at` 等价；`stats` 四键、`canHandleOrders` 门、租户纪律同 list、不叠加筛选——均与 §11 回执一致；`C.BOOKED_VIEW` 独立、K-16 保持。
- WARN：第 11 项新增 `oilRequest|stats`（A 接线后消失）——照实收录，不算缺陷。
- 冻结：`5156a0a`（3 文件，+290）。**未部署**：部署/回读 MATCH/真云 smoke 待需求方授权；过闸后 X 出 A 接线小包（预约卡可点＋选中态、三卡数字切服务端全量，保留 R3 §6.3-3）。

## 13. X 部署与真云 smoke（2026-10-06：已部署，需求方授权）

- 部署：`cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names oilRequest --remote-npm-install` → **success 1/1**（packSize 20.3 KB，一把过）。
- 回读逐字节：**2/2 MATCH**——index.js 59629/`8434CE79…`、package.json 219/`0EFDF4E3…`（before：56760/`0CBD925C…`）。
- 真云只读 smoke（admin）：login role=admin；`stats` ok 四键全数值；`list status='booked'` ok（listLen=1、状态=pending、allActive/allBooked=true）；非法状态 INVALID_PARAM。原始日志 `C:\Users\180423\AppData\Local\Temp\jade-b2-x-verify\real-cloud-smoke.log`。
- 未采集：staff/finance 真云正例（无登录态；本地 Q-62…Q-67 覆盖）；索引；模拟器/微信编译；C 审范围未定；多宽度/大字/读屏/真机。
- 后续：A 接线小包（预约卡可点＋选中态；三卡数字切 `stats` 全量）——接线后 selfcheck 第 11 项 WARN 明细 `oilRequest|stats` 消失。
