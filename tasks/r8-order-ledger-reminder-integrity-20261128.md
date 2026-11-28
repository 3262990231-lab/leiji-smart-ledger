# R8 订单账务完整性与油量提醒批处理任务书

> 派发：用户于 2026-11-28 明确要求“所有问题核实并做成任务书”，随后确认实施口径。
> 状态：`LOCAL_IMPLEMENTED / LOCAL_TESTS_PASS / LOCAL_COMMITTED / DEPLOY_NOT_AUTHORIZED / INDEPENDENT_C_NOT_RUN`。
> 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。
> 分支：`codex/migration-appid-20261108`。
> 基线 HEAD：`143b641b6ec149ef4067e1b039019002ed34517c`。
> 工作区已有大量未提交改动，全部属于需求方或其他执行者；本任务只做点名白名单增量，不 reset、不 checkout、不删除他人产出。

## 一、角色、任务 ID 与冻结口径

- X：契约冻结、任务书、文档、指纹、回归整合、复验、经授权部署。
- B01：`oilRequest` 的 V2 状态门与事务内幂等。
- B02：`oilRecord` 的完成幂等、电子券防悬挂、完成单作废冲账。
- B03：`oilReminder` 的每人原子领取、分页续跑与定时批处理。
- A01：前端 V2 信封、版本字段和完成单作废路由。
- C01：独立代码/契约/并发证据审查，不改作者源码。
- A/B/C 均应是需求方分别打开的独立对话；X 不自动派发、创建对话、提交或部署。

用户已冻结以下产品口径：

1. 新 V2 `updateStatus` 禁止 `accepted → done`；旧无 schema 路径继续兼容直接完成。
2. 所有路径都禁止已完成订单通过旧 `updateStatus` 只改状态终止；返回 `CORRECTION_REQUIRED`。
3. 完成单作废必须同步冲账，只允许走新增 `oilRecord.voidCompletedV2`。
4. 冲账方式：原主账单和券附属账软删除并退出统计；保留审计，不物理删除。
5. 电子券：未过期恢复 `available`，已过期恢复 `expired`；纸券不自动恢复。
6. 目标订单已有欠款结清累计时阻止自动作废，返回 `RELATED_DEBT_CONFLICT`，要求人工先处理回款。
7. 油量提醒采用 at-most-once：先领取后发送；极端崩溃下允许漏一次，不再对同一订单重复发送。
8. 提醒档案超过 1000 个时使用游标分批续跑，9:00—9:50 每 10 分钟继续，直到当天扫描完成。

## 二、本轮唯一目标

修复订单状态、账单、电子券、幂等、提醒发送和提醒规模之间的完整性缺口，并把每一项写成可独立复现、可独立验收的事务行为。不得顺手改支付、身份、客户归属、统计口径或无关页面。

## 三、开工必读

- `AGENTS.md`；
- `docs/76-todo.md`；
- `docs/77-handover-x.md`；
- `docs/ui-redesign/coordination.md` COORD-00—08；
- `docs/10-tech-design.md` 订单状态机、账本、软删除与租户章节；
- `docs/ui-redesign/v2/api-contracts.md` API-00、API-04、API-09；
- `docs/ui-redesign/v2.1/api-contracts.md` L1—L3；
- `docs/ui-redesign/v2/decision-register.md`，尤其 `COUPON-VOID`；
- `output/jade-v2-1/business-flow-simulation-20261128/report.md`；
- `output/jade-v2-1/business-flow-simulation-20261128/verification-addendum.md`；
- 各包点名源码和现有测试。

首次接包必须先复述：任务 ID、目标、白名单、禁止项、接口字段、测试闸门、当前阻塞。X 核对回执后才允许写。

## 四、准确写集与单写者

### X 文档与整合

- `AGENTS.md`；
- 本任务书；
- `docs/10-tech-design.md`；
- `docs/76-todo.md`；
- `docs/80-verification.md`；
- `docs/ui-redesign/v2/api-contracts.md`；
- `docs/ui-redesign/v2/decision-register.md`；
- `docs/ui-redesign/v2.1/api-contracts.md`；
- `tools/local-test/jade-v2-1/run-r8-regression.js`（新增）；
- `tools/local-test/jade-v2-1/run-normal-flow-12.js`；
- `tools/local-test/jade-v2-1/run-r7-regression.js`；
- `tools/local-test/run-requests.js`（原写集遗漏；旧 done 终止断言按 R8 契约迁移）；
- `tools/local-test/run-pages.js`（原写集遗漏；旧 done 长按与 V2 上下文夹具按 R8 契约迁移）；
- `tools/local-test/jade-v2-1/run-r6-client-ledger-reminder.js`（定时配置断言迁移）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/**`。

### B01

- `cloudfunctions/oilRequest/index.js`；
- `tools/local-test/jade-v2-1/run-r8-order-status-idempotency.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B01/**`。

### B02

- `cloudfunctions/oilRecord/index.js`；
- `cloudfunctions/oilRecord/lib/complete-v2.js`；
- `tools/local-test/jade-v2-1/run-r8-complete-void.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B02/**`。

### B03

- `cloudfunctions/oilReminder/index.js`；
- `cloudfunctions/oilReminder/config.json`（原写集遗漏，但定时触发实际由该文件承载；本轮为必需修正）；
- `cloudbaserc.json`；
- `tools/local-test/jade-v2-1/run-r8-oil-reminder.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B03/**`。

### A01

- `utils/cloud.js`；
- `pages/staff/requests/detail.js`；
- `pages/staff/requests/requests.js`；
- `pages/user/progress/progress.js`；
- `pages/user/request-detail/request-detail.js`；
- `tools/local-test/jade-v2-1/run-r8-order-pages.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/A01/**`。

### C01

- 只写 `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/C01/**`。

### 禁止

- 不修改未点名的 `.js/.json/.wxml/.wxss/.md`；
- 不修改旧任务书、旧 C 报告、旧批准 SHA；
- 不物理删除订单、账单、券、回款或用户；
- 不改 `MIGRATION_READ_ONLY`、密钥、支付商品和真实数据；
- 不在作者未交回时改同一白名单文件；
- 不以 mock 结果代替真云、微信或真机证据。

## 五、依赖与执行顺序

1. X 重新核对实际工作区、白名单指纹和已有改动，冻结本任务接口。
2. B01 与 B02 可并行；两者文件不重叠。
3. B02 交回后，B03 才能修改提醒档案相关的兼容字段并接管 `oilReminder`。
4. B01、B02 交回后，A01 才能接稳定接口；A01 不自行定义错误码或数据字段。
5. C01 在所有 A/B 包交回后独立审查。C 不参与作者自测。
6. X 最后整合 R8 回归、原 R7、双 PowerShell、定向 diff 和文档；部署另授权。

### 当前基线指纹

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `cloudfunctions/oilRequest/index.js` | 88,537 | `EB734400DE5C4DEDDB28DDB5D3F3C319DE87DE271827A7748361A6F1D49AC411` |
| `cloudfunctions/oilRecord/index.js` | 52,104 | `4978502CA4D83BC0B64BA7D286DA3DBA2562A0F217B2C37AA8006CB1E1351123` |
| `cloudfunctions/oilRecord/lib/complete-v2.js` | 25,771 | `E06F522B99ECE5614A8D0F1F20DA618AB198B4C98425F84DA4CEA51A289DD494` |
| `cloudfunctions/oilReminder/index.js` | 3,894 | `DF109D2C5C77555889327BA16F118A6D5ABD1B166C6F84766AAD0F7557859585` |
| `utils/cloud.js` | 12,391 | `8C54B0350B050E03F537C3A9202BD48F14A76D755044B38C3B924C67E3ED6164` |
| `pages/staff/requests/detail.js` | 53,911 | `5CEC08A52D9852734E0BB9E34C9036A074A1F66229FD25D0DE1C85D94C7CD0C9` |
| `pages/staff/requests/requests.js` | 56,804 | `EE0B20CFDB8674987DCD0D73AB1C6A1EB0B899C98D4FD3D20C415A501E2ED988` |
| `pages/user/progress/progress.js` | 14,554 | `E32E6F226C5A5EB12D525FC3BEF30DD421C3694F327C4F583965246B5956D3F1` |
| `pages/user/request-detail/request-detail.js` | 8,666 | `3B775D875779C0618C90D8D05A92A922F3FCFAABEFC7285BF8638A7776B1FD08` |
| `cloudbaserc.json` | 839 | `1CBE6DC5471BD4B626FA776E285BB59B3642B056798FF73BA2FC5B978A6461C6` |

各包开工时重新计算自身白名单；若与上表不同，先报告漂移，不得覆盖。

## 六、接口与行为契约

### 6.1 `oilRequest.updateStatus`

V2 请求新增必填 `expectedVersion`：

```json
{
  "action": "updateStatus",
  "schemaVersion": 2,
  "contextToken": "opaque",
  "requestId": "order-id",
  "status": "accepted|cancelled|terminated",
  "expectedVersion": 2,
  "note": "最多50码点",
  "clientRequestId": "16-128位"
}
```

- V2 `status=done` 固定返回 `INVALID_PARAM`，消息“完成必须使用完成并记账”；不得进入状态事务。
- 旧无 schema 路径的 `accepted → done` 保留，避免破坏历史客户端。
- 所有路径当前订单为 `done` 且目标为 `terminated` 时返回 `CORRECTION_REQUIRED`，不得先写状态。
- V2 事务内重新读取 `requests`、复核 `expectedVersion`、当前状态和合法迁移，再写 `status/status_logs/version/updated_at`。
- 事务内重读 `request_keys`。同键同载荷返回原结果；同键异载荷返回 `IDEMPOTENCY_CONFLICT`。
- 两个不同请求键的并发状态请求只能有一个从当前版本成功；另一个返回 `VERSION_CONFLICT` 或 `INVALID_PARAM`，版本只递增一次。

### 6.2 `detailV2.capabilities`

- `canTerminate`：manager 且 `status` 为 `pending|accepted`。
- `canVoidCompleted`：manager 且 `status=done`。
- `canAccept`、`canComplete`、`canCorrect` 等既有字段不变。
- 已完成订单必须通过 `canVoidCompleted` 进入冲账动作。

### 6.3 `oilRecord.voidCompletedV2`

请求：

```json
{
  "action": "voidCompletedV2",
  "schemaVersion": 2,
  "contextToken": "opaque",
  "orderId": "order-id",
  "expectedOrderVersion": 3,
  "expectedRecordVersion": 1,
  "note": "管理端终止（作废）",
  "clientRequestId": "16-128位"
}
```

成功：

```json
{
  "code": 0,
  "data": {
    "orderId": "order-id",
    "orderStatus": "terminated",
    "orderVersion": 4,
    "recordId": "record-id",
    "recordVersion": 2,
    "accountingVoided": true,
    "couponState": "available|expired|none|not_electronic",
    "voidedAt": "ISO时间"
  }
}
```

- 仅 admin/finance；其他角色 `FORBIDDEN`。
- 订单必须同租户且 `done`；否则 `NOT_FOUND|ORDER_STATE_CONFLICT`。
- `expectedOrderVersion` 必须匹配当前订单；有关联账单时 `expectedRecordVersion` 必须匹配。
- 恰有 1 条非删除主账单时执行冲账；多于 1 条返回 `RELATED_DEBT_CONFLICT`。
- 没有主账单的旧完成单允许仅终止订单，返回 `accountingVoided=false`。
- 主账单 `debt_amount > 0` 且客户 `debt_settled_total > 0` 时返回 `RELATED_DEBT_CONFLICT`，整个事务零写。
- 订单、主账单、券附属账、电子券状态、审计版本、统计失效标记、幂等结果必须同一事务提交；任一步失败全回滚。
- 同一 `clientRequestId` 同载荷重放返回原结果；异载荷返回 `IDEMPOTENCY_CONFLICT`。
- 不执行真实现金退款或微信退款。

主账单软删除补丁至少包含：

```json
{
  "deleted": true,
  "voided": true,
  "voidedAt": "ISO时间",
  "voidedOrderId": "order-id",
  "voidedByAccountId": "account-id",
  "voidedByName": "姓名快照",
  "voidReason": "最多50码点"
}
```

保留原金额、币种分字段、`confirmed`、`request_id`、客户与券关联供审计。券附属账同样软删除；不得物理删除。

电子券：

- 订单绑定电子券且 `validUntilExclusive > now`：恢复 `available`。
- 已过期：恢复 `expired`。
- 更新 `version+1`，清空 `reservedOrderId`，保留并追加作废/释放审计字段。
- 写 `coupon_events` 的 `released|expired` 事件；幂等键复用新版本。
- 纸券不恢复，只随主账单作废退出统计。

### 6.4 `completeV2` 电子券防悬挂

- 订单存在 `couponId` 且 `couponState=reserved` 时，服务端必须在事务内读取该券。
- 请求未传 `couponType=electronic`、券不属于订单/客户、券不再 reserved：返回 `COUPON_UNAVAILABLE|INVALID_PARAM`，零写。
- 不允许在预留券仍存在时把券额按 0 完成。
- 若券面额大于应收，继续返回 `OVERPAYMENT_NOT_ALLOWED`，不得静默释放券。

### 6.5 三类写动作的幂等

- `oilRequest.createV2`、`oilRequest.updateStatus`、`oilRecord.completeV2`：
  - 允许保留事务外快速读取；
  - 进入业务事务后必须再次读取同 `keyId`；
  - 已存在且未过期时先返回或冲突，不得继续读券、写订单或推进状态；
  - `requestHash` 必须包含全部影响结果的业务字段；
  - 同键同载荷并发调用返回完全相同的成功 `data`。

### 6.6 前端 V2 接入

- `utils/cloud.js` 的 `V2_CONTEXT_ACTIONS` 增加：
  - `oilRequest.updateStatus`
  - `oilRecord.completeV2`
  - `oilRecord.voidCompletedV2`
- 所有 V2 写请求必须带稳定的 `clientRequestId`；同一用户动作重试复用同一键，成功后清空。
- 所有 `updateStatus` 调用必须带读面 `version` 作为 `expectedVersion`。
- 已完成订单“终止（作废）”：
  - 详情页用 `canVoidCompleted` 显示入口，以 `order.version` 和 `recordVersion` 调 `voidCompletedV2`；
  - 列表页长按已完成单时先读 `detailV2` 获取两版本，再调同一动作；
  - 不调用旧状态终止；旧状态终止只用于 pending/accepted。
- 作废确认文案必须写明：会撤销本单消费、实收、欠款和券抵扣；未过期电子券退回；真实现金/微信退款不自动执行。
- 取消、接单、普通终止失败时保留当前页面数据，不伪造状态。

### 6.7 油量提醒每人领取与分页

提醒档案新增内部字段：

```text
attemptedOrderId   string
attemptedAt        number(ms)
attemptOutcome     claimed|sent|failed|unknown
```

运行状态复用 `oil_reminder_profiles` 集合：

```text
_id=oilrem_run_state_v1
kind=run-state
enabled=false
runDateKey=YYYY-MM-DD
leaseUntil=number(ms)
nextProfileId=string|null
completedDate=string|null
lastScanned=number
lastCompletedAt=number
```

- 每次运行先事务获取单实例租约，租约 25 秒。
- 扫描条件：`enabled=true`、`deleted!=true`、`_id > nextProfileId`，按 `_id` 升序，每页 100 条。
- 处理前事务读取档案：若 `attemptedOrderId` 或 `lastNotifiedOrderId` 等于最新订单，直接跳过。
- 模板未配置：只写 `lastError=TEMPLATE_NOT_CONFIGURED`，不领取订单。
- 模板已配置：事务写 `attemptedOrderId/attemptedAt/attemptOutcome=claimed` 后再发送。
- 发送成功：在租约仍属于本运行时写 `lastNotifiedOrderId/lastNotifiedAt/attemptOutcome=sent`。
- 发送失败或结果未知：保留 `attemptedOrderId`，写 `attemptOutcome=failed|unknown` 和脱敏错误码；同一订单不再自动重发。
- 每页完成后持久化 `nextProfileId`；运行超过 15 秒软截止或到达页尾时安全释放租约。
- 当天扫描到页尾后写 `completedDate=YYYY-MM-DD`；当天后续触发直接返回 `alreadyCompleted=true`。
- 新一天从开头扫描；若前一天未完成，先续跑旧游标，直到页尾后再开启新日期批次。
- 定时器改为 `0 */10 9 * * * *`，即每天 09:00—09:50 每 10 分钟触发。函数超时仍保持 20 秒。
- `oilRecord` 创建/更新提醒档案时必须保留新增的尝试字段，用户修改授权或开关不得把它们清空。

## 七、必须保留的原行为

- 旧无 schema 路径的直接完成继续可用；
- pending/accepted 的接单、取消、终止、券释放和角色权限不变；
- 财务与老板均可终止，staff/普通用户仍无权；
- 已确认账的即时更正、券附属账唯一键、软删除与租户隔离不变；
- `paid_amount/debt_amount` 继续保存元镜像，`*Cents` 为整数分权威；
- 消费=实收+原欠+券，入账=实收+券，回款不重复消费；
- 提醒的 5 单、4 天跨度、低余量、第 14 日开放和模板失败关闭规则不变；
- 未过期提醒券不能被并发窗口重复使用；
- 所有列表、详情和统计继续排除 `deleted=true`。

## 八、验收用例与命令

### R8-S01：状态门

- V2 `accepted→done` 返回 `INVALID_PARAM` 且订单/账单零写；
- 旧路径 `accepted→done` 保持历史成功；
- V2/旧路径 `done→terminated` 返回 `CORRECTION_REQUIRED` 且零写；
- `pending/accepted→terminated` 既有行为不变。

### R8-S02：状态并发

- 同键同载荷并发 `updateStatus` 返回同一成功结果；
- 同键异载荷并发一个成功、一个 `IDEMPOTENCY_CONFLICT`；
- 不同键 cancel/terminate 并发只一个成功，最终版本只加 1，日志只含胜者；
- stale `expectedVersion` 返回 `VERSION_CONFLICT` 且零写。

### R8-S03：创建/完成幂等

- 无券、带券的 `createV2` 同键同载荷并发都返回同一结果，订单/券/事件/键均 1 条；
- 同键不同金额并发只一个成功且最终只保留胜者金额；
- `completeV2` 同键同载荷并发都返回同一 `recordId`，账单/订单/键均 1 条；
- 同键不同完成载荷返回 `IDEMPOTENCY_CONFLICT`。

### R8-S04：完成单冲账

- 确认单作废后订单 `terminated`、主账单和券附属账 `deleted=true`、客户消费与欠款归零；
- 券未过期回 available，过期回 expired；纸券保持不可恢复；
- 订单版本和记录版本各加 1；`ledger_revisions`/期间失效存在；
- 后续失败注入在订单、记录、券、附属账、键任一阶段都整体回滚；
- 重放不重复写；不同载荷同键冲突；
- 无主账单旧完成单可终止并返回 `accountingVoided=false`。

### R8-S05：冲账冲突

- `expectedOrderVersion` 不符零写；
- `expectedRecordVersion` 不符零写；
- 多主账单或已有欠款结清累计返回 `RELATED_DEBT_CONFLICT`；
- 非 admin/finance `FORBIDDEN`；
- 跨租户对象统一 `NOT_FOUND`。

### R8-S06：券防悬挂

- 订单券 reserved 且漏传 `couponType`：完成失败，订单仍 accepted，券仍 reserved；
- 券 owner/order/tenant/status 任一不符失败且零写；
- 正常 electronic 完成仍由服务端读券额并有待确认/核销规则；
- 正常 paper 完成不受影响。

### R8-S07：提醒重复与崩溃

- 两个 `oilReminder.main()` 并发，发送桩只收到 1 次；
- 领取后发送前注入崩溃，下一次运行同订单发送 0 次；
- 发送成功但回写前注入崩溃，下一次仍发送 0 次；
- 模板未配置不领取，未来配置模板后仍有机会发送；
- 用户更新提醒设置不清空 attempted 字段。

### R8-S08：提醒分页续跑

- 1001 个有效档案全部被扫描；
- 用测试缝压缩单次时间预算，第一轮返回 `incomplete=true` 和 `nextProfileId`，第二轮从该 ID 后继续；
- 已发客户不重复；
- 同日页尾后 `alreadyCompleted=true`；
- 新一天重置扫描；20 秒函数配置未改。

### R8-S09：页面接线

- `utils/cloud.js` 对三个动作自动附 `schemaVersion/contextToken`；
- 页面调用均含 `expectedVersion` 和稳定 `clientRequestId`；
- done 的终止路由到 `voidCompletedV2`，pending/accepted 走 `updateStatus`；
- 取消、接单、终止双击只产生 1 次业务写；
- 失败/未知不清空输入、不伪造成功、不重复生成新请求键。

### 必须执行的命令

```powershell
node tools/local-test/jade-v2-1/run-r8-order-status-idempotency.js
node tools/local-test/jade-v2-1/run-r8-complete-void.js
node tools/local-test/jade-v2-1/run-r8-oil-reminder.js
node tools/local-test/jade-v2-1/run-r8-order-pages.js
node tools/local-test/jade-v2-1/run-r8-regression.js
node tools/local-test/jade-v2-1/run-r7-regression.js
node tools/local-test/run-requests.js
node tools/local-test/run-records.js
node tools/local-test/jade-v2-1/run-r5-contracts.js
node tools/local-test/jade-v2-1/run-ledger-amendments.js
node tools/local-test/jade-v2-1/run-r6-client-ledger-reminder.js
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh.exe -NoProfile -File tools\selfcheck.ps1
git diff --check
```

所有套件 `FAIL=0/DEFECT=0`；双 PowerShell `FAIL=0/WARN=2`，除非 X 先书面更新基线并解释新增 WARN。新增 R8 用例 ID 不得被删除或降级。

## 九、产出、停止条件与升级闸门

每个包交回固定四行，并至少包含：

- `changed-files.json`：每个文件修改前后字节与 SHA256；
- `report.md`：实现、最小复现、预期/实际、未执行项；
- `test-results.json`：命令、退出码、PASS/FAIL/DEFECT；
- `stdout.log`：原始命令输出；
- 绝对路径、字节数、SHA256。

停止条件：

- 白名单指纹与任务书不一致且无法确认归属；
- 需要在两个并行包写同一文件；
- `request_keys`、订单、账单、券或统计不能在同一事务完成；
- 真云 SDK 不支持所需的 doc-only 读写；
- 需要真实退款、真实短信/订阅发送、生产数据迁移或部署授权；
- 同一问题连续两次失败或 10 分钟无新证据。

交付顺序：

1. B01/B02 作者自测并交回；
2. B03 自测并交回；
3. A01 接稳定接口并交回；
4. C01 独立审查并签明实际 SHA；
5. X 整合 R8/R7/全量回归并更新 76/80；
6. 只有用户另行授权后，才可部署、做隔离真云并发和订阅实发。

未授权时不得：

- 部署云函数；
- 运行会修改真实订单/账单的云写；
- 创建真实订阅发送；
- Git 提交、推送、发布；
- 把 mock/模拟器写成真云或真机通过。

## 十、冲突与不确定汇报

执行者遇到不确定时必须停止相关写入，并按以下格式交回：

```text
做了什么：
产出文件路径：
待确认：
下一步：

CONFLICT:
- 任务 ID：
- 文件/字段：
- 实际指纹或响应：
- 与契约冲突点：
- 已执行的安全只读检查：
- 需要 X 或需求方决定的一个问题：
```

不得用“其他同理”“补齐相关逻辑”“自行优化”扩大范围，也不得把未验证项写成通过。

## 十一、本地执行结果（2026-11-28）

- B01/B02/B03/A01 已完成本地实现；X 已整合 R8 总回归、正常流、R7、R5/R6、旧请求/记录与页面套件。
- R8 总回归（四套专项）为 `PASS=37 FAIL=0`；`run-normal-flow-12` 为 `180/180`；R7 为 `12/12`。
- `run-requests` 为 `67/0/0`，`run-records` 为 `41/0/0`，R5 合同 `17/0`，R6 `11/0`，ledger amendments `17/0`，页面 `203/0`。
- PowerShell 5.1 与 PowerShell 7 自检均为 `FAIL=0 / WARN=2`；`git diff --check` 无空白错误，仅有既有 LF/CRLF 提示。
- 未执行：真实 CloudBase MVCC/事务竞争、部署与回下载 MATCH、定时器真实重叠、订阅消息实发、微信编译/模拟器、Android/iPhone、独立 C 审查、推送与正式发布。
- 本任务由同一执行者承担 A/B/X；C01 目录如存在只属于内部自审记录，不构成独立审查。
