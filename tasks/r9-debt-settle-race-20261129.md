# 补丁书 · R9 · 欠款结清并发快照修复

> 派发：需求方于 2026-11-29 要求“按正常流程模拟各种情况 42 遍找 bug，后出一份补丁书”。
> 状态：`LOCAL_IMPLEMENTED / COMMITTED_UPLOADED / DEPLOYED_READBACK_MATCH / REAL_CLOUD_MVCC_NOT_RUN / DEVICE_NOT_RUN / C_NOT_RUN`。
> 项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。
> 分支：`main`。
> 基线 HEAD：`792a891`。
> 工作区：产品源码未改；`docs/70`、`docs/76`、`docs/80` 已有本轮 X 证据登记，实施者不得覆盖、reset 或 checkout。

## 一、角色、任务 ID 与冻结口径

- X：本补丁书、冻结契约、测试整合、文档、复验和经授权部署。
- B01：欠款修订号基础设施与 `settleDebt` CAS。
- B02：所有欠款写路径在同一事务内递增修订号。
- A01：结清冲突的明确提示与刷新，不自动重放写操作。
- C01：独立审查事务覆盖、并发零写、权限、兼容和测试有效性；不修作者源码。
- A/B/C 是需求方分别打开的独立对话；X 不自动派发、提交、部署或创建对话。

冻结产品口径：

1. 欠款公式不变：`max(0, Σ同租户同openid有效已确认 debt_amount - Σ同openid debt_settled_total)`。
2. 结清仍只允许老板执行，仍写一笔已确认“欠款回收”收入并累加 `debt_settled_total`。
3. 结清前读到欠款后，若有任何影响该客户欠款的写入先提交，结清必须失败关闭并零写；不得按旧金额入账。
4. 冲突返回固定错误码 `DEBT_SNAPSHOT_STALE`，可重试；前端只提示刷新，不自动再次提交“标记结清”。
5. 超额结清必须不复存在；结清后新产生的欠款仍必须可见。
6. 不物理删除订单、账单、结清收入或审计记录。
7. 不扩大为在线还款、退款、支付或跨租户修复。

缺陷编号：`R8-DEBT-01 / ADV-DEBT-SETTLE-STALE / P1`。

## 二、本轮唯一目标

修复 `userList.settleDebt` 使用事务外欠款旧快照、事务内只 CAS `debt_settled_total` 的竞争缺陷。42 轮均复现：账单更正先提交后，结清仍按旧欠款写收入与结清累计，导致未来新增欠款被超额抵消。

不得顺手修改搜索、岗位、提醒阈值、支付、会员价格、导出列或无关页面。

## 三、开工必读

- `AGENTS.md`；
- `docs/76-todo.md`；
- `docs/ui-redesign/coordination.md` COORD-00—08；
- `docs/10-tech-design.md`：`users.debt_settled_total`、`userList.settleDebt`、订单/账单状态机和软删除章节；
- `docs/ui-redesign/v2.1/api-contracts.md`：更正、完成、作废和事务幂等章节；
- 本任务书；
- 42 轮机器证据（本地未公开证据：`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/adversarial-42-20261129/report.json`）；
- 42 轮文字报告（本地未公开证据：`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/adversarial-42-20261129/report.md`）；
- 复现脚本（本地未公开证据：`output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/adversarial-12-20261129/probe.js`）。

首次接包必须先复述：任务 ID、目标、白名单、禁止项、冻结字段/错误码、验收命令、阻塞。X 核对回执后才允许写。

## 四、基线证据

本轮实际执行：

- 20 个场景族 × 42 轮 = `840` 条；`798 PASS / 42 BUG / 0 harness error`；
- 42 个 BUG 全部为同一 P1，无其他新缺陷；
- R7 十二组：`12/0`；
- R8 回归：`37/0`；
- 原正常流：`180/180`；
- R5 页面：`15/0`；
- R6 客户账单提醒：`11/0`；
- 会员计划：`8/0`；
- 欠款提醒组件专项 42 轮：`42/0`，含阈值、每日一次、岗位往返和跨日。

当前基线指纹：

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `cloudfunctions/userList/index.js` | 115,351 | `1DFB5930A8F787B210CD963635273B9E5247F72ECBDEB4EDE4D8E74BC7A9138D` |
| `cloudfunctions/oilRecord/index.js` | 68,030 | `AAD46B2156EFCF662891B8333673E15F88AFCECDF261D17388C6B4E9B4C19B5D` |
| `cloudfunctions/oilRecord/lib/complete-v2.js` | 25,927 | `AD760EF62D1796630269BD2A123C68026A2F0514C2362C448D45A0D248C50909` |
| `cloudfunctions/ledgerList/index.js` | 64,593 | `2237F2E64CC7749347900E48854A540183C9C27C19078F528BDA323634A2DDC4` |
| `cloudfunctions/ledgerList/lib/amendments.js` | 43,985 | `356E7B08BD6D6A385DA3E58967CD507C8D75CF53C9B8D9949935B00A4965A2C5` |
| `tools/local-test/jade-v2-1/run-r7-regression.js` | 6,464 | `FDFEA467C4677B200404A9D84D8DA7F11666A0BA642BA93B99E8E517FDAD4666` |
| `tools/local-test/jade-v2-1/run-r8-regression.js` | 2,972 | `6AF3B53B36A978A2FAC2984D59F679766337787468E140A7F441BB68F6B303A0` |

## 五、接口冻结

### 5.1 新私有集合

集合名：`customer_debt_states`

- 仅云函数管理端访问，客户端权限必须是最严档；
- 文档 id：`debtstate_` + `sha256(tenantId + "\0" + userOpenid).slice(0, 40)`；
- 字段：
  - `tenantId: string`
  - `userOpenid: string`
  - `revision: integer >= 1`
  - `updatedAt: number`，Unix 毫秒
  - `lastAction: string`，只允许内部动作名，不写手机号、openid明文到日志
- 同租户同 openid 只有一条；
- 不新增客户端读接口，不新增导出表。

### 5.2 修订号辅助合同

各云函数因独立部署不能跨目录引用，可各自新增同内容的 `lib/debt-state.js`：

```js
debtStateId(tenantId, userOpenid) -> string
readDebtState(db, tenantId, userOpenid) -> { revision: integer } // 缺失按 0
touchDebtState(tx, tenantId, userOpenid, nowMs, action) -> nextRevision
```

`touchDebtState` 必须在改变欠款数据的同一事务内执行：

1. 事务内按确定性 id 读取；
2. 缺失则写 `revision=1`；
3. 存在则写 `revision=旧值+1`；
4. 不得在事务成功后再异步补写修订号。

### 5.3 `userList.settleDebt`

请求字段不变：`{ action, userId, contextToken? }`。

事务外：

1. 读取目标用户和同 openid 兼容行；
2. `debtReport(scope)` 得到 `cleared`；
3. 读取 `customer_debt_states` 得到 `expectedRevision`，缺失按 0；
4. 读取 `settledBefore`。

事务内必须：

1. 重读目标用户；
2. 重读 `customer_debt_states`；
3. 同时校验 `debt_settled_total === settledBefore` 和 `revision === expectedRevision`；
4. 任一不等返回 `DEBT_SNAPSHOT_STALE`，整个事务零写；
5. 通过后才写欠款回收收入和更新 `debt_settled_total`、`debt_unlock_until`；
6. 同一事务内把欠款修订号 +1；
7. 事务失败时收入、累计额、修订号全部回滚。

响应保持兼容，并新增：

```json
{
  "ok": false,
  "code": "DEBT_SNAPSHOT_STALE",
  "message": "欠款刚刚发生变化，请刷新后重试",
  "retryable": true
}
```

成功响应可增加 `debtRevision`，不得删除原 `cleared`、`ledgerCreated`、`ledgerId`、`idempotent`。

## 六、所有欠款写路径必须递增修订号

“欠款写路径”指改变同租户同 openid 任一有效已确认账单的 `debt_amount`、`receivableAmountCents`、`paid_amount`、`confirmed`、`deleted`，或改变该 openid 的 `debt_settled_total`。

### 6.1 `userList`

- `settleDebt`：写结清收入/累计额时递增；
- legacy `confirmRecord`：待确认转已确认且 debt 大于 0 时递增；
- `v2ConfirmRecordV2` / `confirm-v2.js`：`confirmed:false → true` 时递增；
- 任何新增/兼容的待确认确认动作若改变欠款计数，必须递增。

### 6.2 `oilRecord`

- legacy `add`：直接创建已确认欠款时递增；
- legacy `updateRecord`：修改 paid/debt/receivable/confirmed/deleted 时递增；
- `completeV2`：写确认账单及订单欠款镜像时递增；
- `voidCompletedV2`：软删除主账或改变欠款时递增；
- `updateLedgerMeta` 只改分类/备注时不得递增；若未来允许改金额，必须改走更正并递增。

### 6.3 `ledgerList`

- `correctRecord`：金额、应收、实收、欠款、确认态或客户归属变化时递增；
- `updatePendingV2`：确认态或未来欠款计数变化时递增；
- legacy `remove` 软删除订单账时递增；
- 手工收入/支出、纯用途、纯备注不递增；
- 结清累计被同步调整的更正，也必须同一事务递增。

实施者不得用“其他同理”带过。必须逐 action 列出接线点，并在测试中断言每个路径至少使修订号 +1。

## 七、准确写集与单写者

### X

- `tasks/r9-debt-settle-race-20261129.md`（本文件）；
- `docs/10-tech-design.md`；
- `docs/76-todo.md`；
- `docs/80-verification.md`；
- `tools/local-test/jade-v2-1/run-r7-regression.js`；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/**`。

### B01

- `cloudfunctions/userList/index.js`；
- `cloudfunctions/userList/lib/debt-state.js`（新增）；
- `cloudfunctions/userList/lib/confirm-v2.js`；
- `tools/local-test/jade-v2-1/run-debt-settle-race.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B01/**`。

### B02

- `cloudfunctions/oilRecord/index.js`；
- `cloudfunctions/oilRecord/lib/complete-v2.js`；
- `cloudfunctions/oilRecord/lib/debt-state.js`（新增）；
- `cloudfunctions/ledgerList/index.js`；
- `cloudfunctions/ledgerList/lib/amendments.js`；
- `cloudfunctions/ledgerList/lib/debt-state.js`（新增）；
- `tools/local-test/jade-v2-1/run-debt-touch-matrix.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/B02/**`。

### A01

- `pages/admin/user-detail/user-detail.js`；
- `tools/local-test/jade-v2-1/run-debt-settle-pages.js`（新增）；
- `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/A01/**`。

### C01

- 只写 `output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/C01/**`。

### 禁止

- 不修改未点名文件；
- 不修改 `tools/local-test/mock-cloud.js` 来掩盖真实事务缺失；
- 不改欠款阈值、每日一次逻辑、支付、会员额度、代理码和导出列；
- 不物理删除、不批量修真实欠款、不自动迁移历史金额；
- 不在未建集合、只部署部分函数或未回读 MATCH 时宣称修复完成；
- 不以 42 轮 mock 通过代替真云、微信或真机证据。

## 八、依赖与执行顺序

1. X 冻结本任务和基线，B01/B02 首次只交只读回执。
2. B01 与 B02 文件不重叠，可并行；两者都完成前不得单独部署。
3. A01 等 B01 稳定错误码后接入页面提示。
4. C01 在各包交回后独立审查；作者自测不算 C。
5. X 整合新专项、R7/R8、原正常流、42 轮和文档。
6. 生产部署另需用户授权；顺序严格为建集合并设 ADMINONLY → 三函数同批部署 → 逐函数回下载 MATCH → 真云隔离租户并发验证。

## 九、用例与验收

### R9-D01 原缺陷 42 轮

- 旧欠款 1010 元；
- 更正先提交为 101 元；
- 结清基于旧报告发起；
- 期望 `DEBT_SNAPSHOT_STALE`；
- `ledger_entries`、`debt_settled_total`、修订号由本次结清产生的写入均为 0；
- 更正结果完整保留；
- 42/42 均不得再返回成功。

### R9-D02 无竞争正常结清

- 欠款 1010 元，无并发；
- 期望成功，收入 1010 元、累计 1010 元、修订号 +1；
- 重复调用返回幂等结果，不重复生成收入。

### R9-D03 结清后新增欠款

- 结清 101 元后又新增 501 元；
- 期望当前欠款 501 元，不得被历史超额结清抵消。

### R9-D04 结清先完成、更正后到

- 结清 1010 元先提交；
- 更正为 101 元随后执行；
- 期望更正按现有 `RELATED_DEBT_CONFLICT`/债务计划规则失败关闭或得到非负一致结果；
- 不得出现 `settled > debt` 后再新增欠款却显示 0。

### R9-D05 写路径修订号矩阵

每个路径执行一次并断言修订号 +1：

- `completeV2`；
- `voidCompletedV2`；
- `correctRecord` 改实收；
- `correctRecord` 改应收/欠款；
- `confirmRecordV2`；
- legacy `confirmRecord`；
- legacy `oilRecord.updateRecord`；
- legacy `oilRecord.add` 有欠款；
- `ledgerList.remove` 订单账。

纯分类、纯备注、纯升数不得递增。

### R9-D06 故障与回滚

对 `ledger_entries`、用户行、修订号文档、`request_keys` 分别注入一次写失败：

- 返回可重试错误；
- 收入、累计、修订号、结清键全部零写；
- 不留下半成功。

### R9-D07 权限与租户

- 非老板调用 `settleDebt`：`FORBIDDEN`；
- 跨租户 userId：`NOT_FOUND`；
- 同 openid 多兼容行：只归并本租户；
- 客户端伪造 tenantId/role/debt_settled_total/revision：`INVALID_PARAM` 或忽略，不影响授权。

### R9-D08 页面

- 收到 `DEBT_SNAPSHOT_STALE`：提示“欠款刚刚发生变化，请刷新后重试”；
- 不出现“已标记结清”；
- 不自动再次提交；
- 自动重载详情，按钮可用；
- 普通成功路径和原权限提示不回归。

### R9-D09 回归闸门

- 新 `run-debt-settle-race`：至少 `42 PASS / 0 FAIL`；
- 新 `run-debt-touch-matrix`：全部现有债务写路径 `PASS / 0 FAIL`；
- 新 `run-debt-settle-pages`：`PASS / 0 FAIL`；
- `run-r7-regression`：`12/0` 且 G05 纳入新专项；
- `run-r8-regression`：`37/0`；
- `run-normal-flow-12`：`180/0`；
- 42 轮总仿真：`840/0`；
- 相关旧套件 `run-ledger`、`run-records`、`run-requests`、`run-features`、`run-pages` 不得新增 FAIL；
- `git ls-files '*.js'` 后逐文件 `node --check`，0 失败；
- `git diff --check` 退出 0。

PowerShell 5.1 与 PowerShell 7 的 `tools/selfcheck.ps1` 都必须有完成结果。若目录遍历再次超过 5 分钟，停止该项并写 `SELFCHECK=NOT_COMPLETED`，不得伪造通过。

## 十、必须保留

- 欠款公式和 1000/2500 元阈值；
- 结清只给老板；
- 结清收入类别、确认态、确定性和自动账行为；
- 软删除和审计；
- 旧响应字段；
- 同 openid 兼容行归并；
- 现有订单、提醒、会员和代理码行为。

## 十一、交付物

每个实施包至少交回：

- `changed-files.json`：修改前后字节、SHA256；
- `report.md`；
- `test-results.json`；
- 原始 stdout 日志；
- 绝对路径、字节数、SHA256；
- 四行汇报。

固定四行：

```text
做了什么：
产出文件路径：
待确认：
下一步：
```

## 十二、停止条件

- 任一债务写路径没有事务内递增修订号：停止，不得部署。
- `customer_debt_states` 未创建、权限不是最严：部署阻塞。
- 只部署 `userList` 而未部署 `oilRecord/ledgerList`：视为半修复，禁止上线。
- 并发测试仍可写出超额结清或未来欠款异常归零：修复不成立。
- 需要修改未点名文件、迁移真实金额或删除数据：停止并交回 X/需求方。

## 十三、待确认与边界

- 真实 CloudBase 是否允许三个函数共同写 `customer_debt_states`：云端代码回读已确认三函数包含同一修订号实现，但真实租户隔离 MVCC 并发写仍为 `REAL_CLOUD_MVCC_NOT_RUN`。
- 新集合创建和权限已经完成：`customer_debt_states` 创建请求 `71470dd6-50f4-4d16-8ba8-9d4c97584911`；`ADMINONLY` 设置请求 `d784a191-7fc2-4ca7-8bd9-42ada2af3703`；客户端直连返回 `DATABASE_PERMISSION_DENIED`。
- 部署：`userList 11/11 MATCH`、`oilRecord 7/7 MATCH`、`ledgerList 6/6 MATCH`，三函数均 `Active/Nodejs16.13`；`userList` 首次因云端 `Updating` 失败，随后重试成功。
- 真实云并发业务写、微信页面/Android/iPhone 真机、独立 C、正式发布仍 `NOT_RUN`。
- 独立 C 审查：本轮未执行。
