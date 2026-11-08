# R2 设备撤销增量契约（B02）· 原子权威撤销＋全入口拒绝＋历史软整理

版本 `JADE-V2.1-R2-B02-20261016`。性质：X 冻结供独立 C-S 审查的**候选**；**未通过前不授予实施、部署、云写、索引与迁移**。本文只覆盖 [auth-contract](auth-contract.md) 未覆盖的 R2-B-02（设备资格撤销与长链容量）；R2-AUTH-00…08 其余条款继续有效，凡与"撤销链/设备修订屏障"实现细节冲突之处，以本契约明确列出的条款为准。方向依据：`output/jade-v2-1/R2/X/A-B-receive-20261016/revocation-decision.md`；设计输入：B `capacity-design-20261016/report.md`、`risk-interface-matrix.md`、`cloud-verification-plan.md`；C 预审：`output/jade-v2-1/R2/C/I/R1-20261016/design-review.md`。

## R2-B02-00 目标、非目标与前置

把"设备资格撤销"从**撤销时枚举并改写整条历史链**（实测 720context/25session＝1492 次文档操作）改为"**单文档原子标记 ＋ 全入口即时拒绝 ＋ 历史软整理**"，要求：

1. logout／换绑的撤销提交是单文档级小事务；
2. 撤销提交后，任何入口不得再凭旧凭证获得新授权或提交新业务写；
3. 关联历史不再无限增长地承担授权职责；
4. 不引入未批准的产品限制（不得新增活跃资格上限、不得强制重新完整认证、不得轮换资格）；
5. 不依赖平台未证事实；凡依赖项进 §10，未证前阻塞。

**不改变**：登录时长/滑窗参数；auth_throttle 与来源限流（session/grant 60 秒 10 次、来源 15 分钟 30 次）；两独立秘密、24h 首激活、outbox 规则；login 旧 OPENID 路径（§04.6）；软整理不物理删除、不自动取得授权。

## R2-B02-01 术语与权威谱系（唯一解析顺序）

- **grant**：`account_device_grants` 记录，是设备级授权的**唯一权威**。
- **直接签发 session**：`context.sourceSessionId` 指向的 session 记录。
- **谱系 session**：`session.sourceSessionId` 链；只用于恢复路径的凭据续接与审计，**不单独构成 context 授权**。
- 固定解析：`context → 直接签发 session（context.sourceSessionId）→ 该 session 当前 session.grantId → grant 文档`。
  - `session.grantId` 是**当前权威归属**；`context.grantId` 降级为签发时快照（审计/迁移诊断用），**不得作为授权或拒绝依据**。
  - 任一环缺失、多义或冲突（grant.accountId ≠ session.accountId ≠ context.accountId、grantId 指向不存在记录等）→ **fail-closed**，返回 `DEVICE_GRANT_UNRESOLVED`。**禁止**用账号、OPENID、lastIdentity 或"唯一存在的 grant"猜定归属。
- 旧数据兼容：无法按上条补齐唯一关系的旧 context，按 fail-closed 处理；客户端走既有"resume 一次→重新签发"恢复路径，禁止静默放行或顺手迁移。

## R2-B02-02 数据模型与字段

不新增集合。`account_device_grants`：

| 字段 | 条款 |
| --- | --- |
| status / revokedAt / revokeReason | 既有；撤销提交时写，revokedAt 保留首值 |
| `revocationRevision` | 新增整数；撤销提交时 +1（审计与缓存失效判定，不参与权限判断） |
| `barrierRevision` | 新增整数；签发与业务提交在各自事务内 +1；只作冲突栅栏与审计 |
| sessionIds / contextIds | **降级为审计/兼容字段**，不再承担授权；新机制**停止追加增长**；任何入口不得以它们缺失/过期作为放行或拒绝的唯一依据 |
| 其余既有字段（accountId、两秘密摘要、transportOpenId/appId/environmentId、securityVersion、selectedIdentity/identityScope、membership*/entitlement*） | 语义不变 |

- session 文档：`grantId`＝当前权威归属（语义升格）；`sourceSessionId` 谱系含义不变。
- context 文档：`grantId`＝快照（语义降级）；`sourceSessionId`＝直接签发 session。
- 索引：候选 (account_sessions: grantId,_id)、(account_sessions: tokenHash,kind)（后者既有）；**本契约不授权创建或修改任何索引**，需以真实云 P0/P1 事实为准另行申请。

## R2-B02-03 撤销语义与线性化点

定义 **T ＝ 撤销事务提交时刻**（写 `grant.status='revoked'` 的提交）。以下为可测条款：

1. **撤销路径**（logout 仅撤密钥分支）：验证 revokeSecret（两秘密、统一错误）＋可信 APPID/ENV 后，**单文档小事务**写 grant：status='revoked'、revokedAt、revokeReason、revocationRevision+1。**不再枚举**会话/上下文。outbox 只撤原 grant、不读旧账号资料、不清新账号（不变）。
2. **签发路径**（refreshContext/resumeDevice/switchIdentity/enableDeviceResume 等一切以 grant 为根的签发）：同一事务内先按 §01 解析权威并核 active，提交时对该 grant 写 `barrierRevision+1`。T 后的签发必须失败（`DEVICE_GRANT_REVOKED`）；冲突重试后重新鉴权，重试期间撤销提交则拒绝。
3. **业务写路径**：一切以经营 context 鉴权的业务写事务，必须 (a) 事务内重解析权威（不得用入口快照）并核 active，(b) 同一事务内对该 grant 写 `barrierRevision+1`，与撤销形成**写-写冲突栅栏**。冲突重试必须重新鉴权；重试时撤销已提交 → 业务提交 0。**禁止**以"末尾多读一次"、"客户端 generation"或"提升账号全局版本"替代本栅栏。
4. **只读路径**：保持纯读（不加控制写）。要求：结果形成后、返回前，**新鲜读取**（不得用入口先读的旧快照或事务外缓存）解析权威并核 active；该最终检查发生在 T 之后即拒绝。T 之前完成检查的在途响应不追溯召回，但客户端按 R2-AUTH-05/06 世代丢弃规则处理迟到响应（SESSION_CHANGED），且不得据此获得新授权或提交新业务写。只读重试仍 ≤1 次（合计业务请求 ≤2），**每次重试必须重跑完整最终检查**。
5. **即时性验收（五断言，L 与 P3 均可测）**：①T 后新签发 0；②T 后旧权业务提交 0（含在途冲突重试）；③T 后完成的读取最终检查拒绝；④T 后 enable/resume/switch/改密恢复一律拒绝；⑤不变量：普通撤销不提升 accounts.authVersion/securityVersion/lastIdentity，不误伤其他 grant。
6. **风险声明**：§03.2/03.3 依赖真实 SDK"同文档写-写冲突必被检出且可重试"（§10 P1 待证）。事实不符时本契约回 X 修订；禁止放宽即时性或以人工上限替代。

## R2-B02-04 全入口纪律（覆盖清单与调用规则）

14 份 `lib/context-v2.js` 副本保持逐字节一致（run-consistency 规则不变）。`verifyContextRecord` 增加 `authority` 入参：

- `authority = {status, revokedAt, revocationRevision, accountId, appId, environmentId, transportOpenId, sessionRevoked, lineageOk}`，由调用方在事务内或最终检查点读取 grant 与直接 session 后传入；
- 判定：lineageOk ∧ status='active' ∧ !revokedAt ∧ 归属一致 ∧ 既有账号/成员/资格/版本校验（照旧）；
- **未传 authority 的调用一律拒绝**（`AUTHORITY_REQUIRED`）；login 不消费 gate（§04.6）。

逐调用点（必须全部改造；2026-10-16 实测行号；C-I 逐点核对）：

| # | 文件:行 | 备注 |
| --- | --- | --- |
| 1 | activationService/index.js:109 | |
| 2 | agentCode/index.js:143、278、307 | 三处 |
| 3 | authAccount/index.js:224、414、564 | 含 getProfile/refresh 分支 |
| 4 | authAccount/lib/context-refresh.js:31、84 | checkedScope/签发 |
| 5 | coupon/index.js:108 | |
| 6 | ledgerBook/index.js:102 | |
| 7 | ledgerExport/index.js:170 | |
| 8 | ledgerList/index.js:520；lib/amendments.js:48 | 更正事务 |
| 9 | oilRecord/index.js:295；lib/complete-v2.js:243 | 完成事务 |
| 10 | oilRequest/index.js:718 | |
| 11 | staffNote/index.js:112 | |
| 12 | statistics/index.js:755 | |
| 13 | tenantSettings/index.js:92 | |
| 14 | userList/index.js:172；lib/confirm-v2.js:217；lib/member-write.js:50 | 确认/成员写事务 |

session 校验路径同步升级：authAccount/index.js:254、410；context-refresh.js:107；device-grant.js:31；session.js:71。

测试迁移注记：既有代码中直接调用 `verifyContextRecord` 的测试仅 `tools/local-test/jade-v2-1/run-context-refresh.js`（已在本写集）；其余套件经 mock 驱动云函数，不直接依赖该签名。实施期的夹具/工具迁移由 X 按既有先例（R-V21-A01-01）统一办理，不改动 B 的写集边界。

**禁止**：新增第 15 份副本；按动作名（get/list 前缀）或"调用方自证"自动判定放行。

## R2-B02-05 换绑（enable）、密码/成员撤权与多设备隔离

1. **enable 换绑 O(1)**：创建新 grant；源 session.grantId 改指新 grant（1 写）；旧 grant 标记 revoked（1 写，其派生 session 随权威链全部失效）；**删除对源 context 的逐条改绑循环**——context 依直接 session 的**当前** grant 自动随新 grant。旧派生设备与旧启用材料不得复活；不得以 context.grantId 快照（旧值）误拒已换绑源的 context。
2. **密码/成员撤权**：保持现有权威版本轴（authVersion/securityVersion/membershipVersion/entitlementVersion）＋成员写事务，各 gate 的版本校验即时拒绝；**不依赖**撤销时枚举整链；owner 独立资格不删除；成员停用不等于账号封禁。是否保留事务内枚举属实现细节，但正确性必须不依赖它（C-I 验证）。
3. **多设备隔离**：撤销/换绑只影响指定 grant；其他活跃 grant 的恢复、续期、业务不受影响；禁止用账号级全局封禁或扩大 accounts.deviceRevision 语义代替单设备撤销。

## R2-B02-06 软整理作业（另行授权，不构成正确性依赖）

- 撤销与拒绝的**正确性不依赖**整理完成；整理只做审计/存储收敛，失败不影响权限结果。
- 未来若单独授权：outside-TX keyset 发现候选 → 每批 inside-TX 重核（grant 仍 revoked；token 的直接源**当前**仍属该撤销域——以当前 session.grantId 判定，防误伤已换绑源）→ 软标记；游标与本批同事务提交；崩溃重跑幂等；不物理删除；不恢复资格；批大小以真实预算定（示例值不是 SDK 上限）。
- 本契约**不授权**创建 grantCleanup 函数、不授权任何清理写与索引。

## R2-B02-07 发布顺序、混合部署与回滚

1. **Wave 1（检查侧先行）**：部署 14 副本＋各消费入口＋lib 的 authority 消费、最终检查与 barrier 写；撤销仍走旧枚举路径（更强）。共存要求：旧机制撤销的链（grant.status 已 revoked）在新检查下同样拒绝。
2. **Wave 2（启用新撤销）**：Wave 1 验证后，切换 logout 为 §03.1 小事务；enable 切 O(1) 换绑；停止 sessionIds/contextIds 追加。
3. **回滚禁令**：禁止回滚到无检查版本（Wave 0）；Wave 2 可回 Wave 1（旧撤销仍先写 grant.status，检查侧持续生效）。旧函数存在期间不得提前开启新撤销。
4. **旧数据**：按 §01 fail-closed；存量盘点/覆盖属 P2/P3，另行授权；不得以存量不明为由放行，也不得顺手迁移。

## R2-B02-08 纯度与重试重算（9+1）

- 本契约下 9+1 动作保持**纯读**（无控制写）；新增的 grant/直接 session 读取不改变"零写"属性。
- 重试语义增项：每次重试必须重跑完整最终检查（§03.4），失败码按 §09 映射。
- **C-I 实现后必须重新逐点核 9+1 零写**；若任一动作最终需要控制写/租约，该动作即时退出只读白名单，重试裁定由 X 重新签发，原批准不继承。
- 白名单外动作自动重放仍固定 0（R2-AUTH-06 不变）。

## R2-B02-09 失败码与客户端处理

| code | 触发 | 前端处理 | 禁止行为 |
| --- | --- | --- | --- |
| DEVICE_GRANT_REVOKED（既有码） | T 后或权威解析到已撤销 grant | 清本机可恢复材料与旧业务态（保留 outbox）；提示资格失效 | fallback 微信静默登录；自动新建 grant |
| DEVICE_GRANT_UNRESOLVED（新增） | 谱系缺失/多义/冲突 fail-closed | 有材料可 resume 一次；仍失败→明确重新完整认证 | 猜归属放行；按账号/OPENID 绑任意 grant |
| AUTHORITY_REQUIRED（新增，内部契约错误） | 调用点未传 authority | 视为实现缺陷 fail-closed 拒绝；按 RETRYABLE 呈现 | 提供绕过；以默认 active 兼容 |
| CONTEXT_EXPIRED / UNAUTHORIZED / RATE_LIMITED / RETRYABLE / SESSION_CHANGED | 沿用 R2-AUTH-01 错误表 | 不变 | 不变 |

## R2-B02-10 依赖事实（P0/P1）与验证矩阵

**P0（≤40 元数据请求、0 业务文档读写；需需求方指定隔离环境＋企业测试 appid 归属＋明确授权）**：真实部署 SDK 版本与锁文件、事务 API 形态、计数口径（读/写/唯一文档）、提交与回滚语义、冲突/隔离级别。

**P1（另行批准）**：小样本实测——①同文档写-写冲突必被检出；②冲突重试可控可观测；③回滚前后值一致；④计数口径落地；⑤回调重试次数可界定。首个容量拒绝即停。**不得**把公开文档数字当生产上限。

**阻塞关系**：①②未证前，§03.2/03.3 与 §07 Wave 2 不实施；P2（720/25 形状）、P3（即时撤权矩阵）、P4（软清理）沿用 B `cloud-verification-plan.md` 边界，均未授权。P3 用例形状直接引用该草案 §4（写先提交/revoke 先提交/在途读取/并发/跨设备/跨账号 outbox/丢响应/崩溃/换绑旧格式/密码成员）＋本契约 §03.5 五断言。

## R2-B02-11 精确写集（拟申请；C-S 通过并重钉 SHA 后由 X 签发单写锁才生效）

| 组 | 文件 |
| --- | --- |
| 14 副本 | `cloudfunctions/{activationService,agentCode,authAccount,coupon,ledgerBook,ledgerExport,ledgerList,login,oilRecord,oilRequest,staffNote,statistics,tenantSettings,userList}/lib/context-v2.js` |
| 消费入口 | `cloudfunctions/{activationService,agentCode,authAccount,coupon,ledgerBook,ledgerExport,ledgerList,oilRecord,oilRequest,staffNote,statistics,tenantSettings,userList}/index.js` |
| auth 库 | `cloudfunctions/authAccount/lib/{session,device-grant,context-refresh}.js` |
| 业务事务库 | `cloudfunctions/ledgerList/lib/amendments.js`、`cloudfunctions/oilRecord/lib/complete-v2.js`、`cloudfunctions/userList/lib/confirm-v2.js`、`cloudfunctions/userList/lib/member-write.js`（B 复述必须穷举**全部**形成事务的业务库；缺一退回） |
| 测试 | `tools/local-test/jade-v2/run-auth.js`、`tools/local-test/jade-v2-1/run-account-lifecycle.js`、`tools/local-test/jade-v2-1/run-context-refresh.js`、新增 `tools/local-test/jade-v2-1/run-grant-revocation.js` |

**显式排除（本契约不授权）**：`login/index.js` 权限语义与旧 OPENID 迁移（如需，另立契约）；`cloudfunctions/grantCleanup/*`；`cloudfunctions/r2CapacityProbe/*`；索引/集合创建；任何前端页面改动（前端错误呈现如需调整，另包）；部署与云写。

## R2-B02-12 C-S 验收清单与停止点

C-S 逐条给出 PASS/需修/未覆盖（每项附源指纹/行号/证据）：

1. 权威谱系唯一性、快照降级与 fail-closed 边界（含旧数据）；
2. 线性化点 T 与五条即时性断言的完整性与可测性；
3. 写-写冲突栅栏的充分性（签发、业务写、在途读/写），及对未证 SDK 语义的依赖是否被正确圈定为阻塞项；
4. 9+1 纯度维持与重试重算条款；
5. enable 换绑 O(1) 不复活旧派生、不误拒换绑源（worker 用"当前 grant"判定）；
6. 密码/成员撤权即时性与 owner 资格保护；
7. 多设备隔离与"不提升全局版本"不变量；
8. Wave 1/Wave 2 发布顺序与回滚禁令；
9. 失败码/客户端处理（DEVICE_GRANT_UNRESOLVED 不猜归属）；
10. 写集完整性（含业务事务库穷举要求）与排除项合理性；
11. 未引入未批准的产品限制与平台假设。

**停止点**：C-S 交 X → X 核对并完成修订、重钉新 SHA 与单写锁 → 才可签发 B 实施包；P0/P1 授权前保持 R2-B-02 = P1。本契约本身不授权任何实现、提交、部署、云写、索引或迁移。
