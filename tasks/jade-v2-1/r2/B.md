# R2-B · 同身份上下文续期与认证安全

> **当前联合候选冻结 R2-A-TEST-RECEIVE-20261016**：A的总页定向修订已由X复验201/0、七套160/0、双PS通过；B8源仍与交付指纹一致，继续冻结，无新生产任务。需求方可将[C任务§11](C.md#11-r2-c-i明确派遣与候选2026-10-16)交独立C。R2-B-02真实容量/撤销事务缺口未关闭，不预设其审查严重性；不沿用历史授权自动云写或部署。

> **当前交回冻结 R2-AB-TRIAGE-20261016**：X已核8源路径/141产物匹配，复跑context24/0；原七套147/0/1既知DEFECT仅按作者证据核对。8路径冻结，R2-B-01转A按A§11修页面测试；不改前端或shared mock。R2-B-02真实SDK容量/事务仍未验证，不自动云写或改认证范围。当前只交回/等待联合版本复验，不沿用下方旧放行继续写代码。

## 1. 身份、版本、基线

B，仅后端及后端测试；JADE-V2.1-R2-20261015。开工必须核C-R2-S对当前auth-contract SHA的明确允许、X接收、B回执经X确认。旧C01-S/R1不够。本任务书本身不是安全放行。

**2026-10-15 明确放行本地实施 · R2-AB-START-20261015**：X已核本轮回执，允许现在按8路径实施，与A已激活38路径并行；无需重交回执。[X放行及限流键核定](../../../output/jade-v2-1/R2/X/A-B-start-20261015/report.md)、[准确单写锁](../../../output/jade-v2-1/R2/X/A-B-start-20261015/file-locks.json)。以下回执步骤本轮已完成，后续只报具体新增冲突；不套旧B01/B02。

C-R2-S已审认证契约保持14907 B / SHA256 `42cc7419b02054493665ecbd26cb3671cc97a33e2df1809871bebb802849792e`。采纳 `sessionKey = "ctxr2_" + SHA256(UTF8("context-refresh-session:v1\0" + verifiedSession._id))`：零字节域分离、64位小写hex摘要、70字符新键；仅服务端核验sessionId参与。现有来源/失败锁公式与语义不变，成功计数同事务及60秒10次仍按AUTH-04。14份context-v2保持只读与漂移0。

## 2. 本轮唯一目标

实现已审的refreshContext及响应期限增量，使正常恢复不走切身份、不推全局authVersion；不放宽角色/租户/撤权。员工后端本批只读查因，未有实际根因和X新增白名单不写。

## 3. 必读文件及章节

AGENTS；docs/76、79；[认证增量](../../../docs/ui-redesign/v2.1/r2/auth-contract.md)AUTH00—08全部；原API-A1—A4、API-M、API-X及现有session/context-v2/device-grant；[数值](../../../docs/ui-redesign/v2.1/r2/numeric-acceptance.md)N00、N14—25、N32；C-R2-S实际报告和审查输入指纹；统筹COORD00—08。

## 4. 允许与禁止文件

准确8条见[file-ownership.json](file-ownership.json) owners.B：authAccount/index.js、lib/session.js、lib/device-grant.js、新增lib/context-refresh.js；run-auth.js、run-identity.js、run-account-lifecycle.js、新run-context-refresh.js。证据只写output/jade-v2-1/R2/B。

禁止前端、userList及employee-query、所有context-v2副本、全局配置、集合/索引实建、种子/迁移、其他线测试和docs76。B需复用context-v2签发/校验，不自行放宽副本；需要改公共校验时先X增补并重审契约。

## 5. 编号实施步骤

1. 提交回执：实际8路径基线、C-S指纹和结论、接口正反例、限流/事务/旧会话兼容方案、测试命令。X核对后才写。
   - C 补明确 R2-S-01：回执固定新增 session 级限流键的域分离命名与公式，唯一来源是服务端核验的 sessionId；现有 `device-source:v1` 来源级和 `device-fail:v1` 失败锁键规则保持。三者不得共用/覆盖计数，禁止客户端自报限流键；按原 AUTH-04 给相互隔离、60秒10次/第11次、事务回滚及并发证据。具体公式由B随回执提出，X核定后实施，不改已审认证条款。
   - C 补明确 R2-S-03：以 [14份context-v2冻结清单](../../../output/jade-v2-1/R2/X/C-S-receive-20261015/context-copies.json)逐文件核开工SHA，并在交付提交 `context-copy-drift.json`，要求每份相对开工基线漂移0。它们均为只读依赖，禁止借“同步副本”越出8路径。若无法复用完成，先提交具体证据与所需路径，由X处理范围及相关重审。
   - 随回执承接 C 的其他实现证据条件：旧会话grant/context关联重建正例及多义/冲突/跨来源拒绝；context到期不超过会话实际到期；连续续期关联增长压力、撤权竞态、秘密值扫描0。实施后逐项交真实本地结果，云SDK/事务未实测仍分列，不以计划或内存替身关闭云层。
2. 为新会话写服务端identityScope和可信来源；旧会话仅按关联grant/context唯一重建，范围不明拒绝，不以lastIdentity猜角色。不能查询时迁移旧员工。
3. 新auth动作严格允许字段，校验可信微信来源；复用现有令牌格式、hash、安全版本、租户对象校验。
4. 事务内重新验session/account/grant/成员/老板资格、签context及关联、更新实际短会话期限/限流记录；同身份不增authVersion/securityVersion，不改lastIdentity、不调用switchIdentity。
5. 沿认证签发秘密保护重试例外，不持久回放明文；刷新限流按契约，业务写幂等不变。恢复与退出/改密竞态要真实可测，不用事务外模拟成功掩盖部分写。
6. 补签发响应sessionExpiresAt/contextExpiresAt，保留旧expiresAt实际语义；getContext不偷偷变写接口。基础account维持本人资料/绑定范围。
   - 同样保留getProfile的contextToken分支只读，不把它接到loadSessionToken的隐含续期写链；sessionToken分支不属于A获准自动重试形态。A对三个statistics动作的自动重放禁止见[X裁定](../../../output/jade-v2-1/R2/X/A-B-start-20261015/retry-decisions.md)，本包不扩写statistics或改其聚合业务。
   - A在其已激活38路径内的并行变化不是未授权漂移；当前8路径仍由B唯一写入。交付时固定实际后端源码SHA、响应兼容表及审计涉及分支，供A/X核联合版本，不能拿中途替身宣称真云联调。
7. 针对R2-N14—25新增精确时钟/并发/限流/回滚/篡改测试，保留旧权限安全用例。用随机内存凭证，不固化秘密。
8. 可只读收集员工能力判定证据，若查到真正错误，按T1报X再定修复范围；不扩大role允许值。
9. 交原始日志、响应字段矩阵及前后指纹，未部署写未部署；停止本包。

## 6. 接口、单位、正反例

请求/完整响应以AUTH01为准；Unix毫秒安全整数，不是秒或ISO串。context600000ms、session7200000ms、滑动43200000ms上限不变；refresh单session60秒最多成功签发10，11次RATE_LIMITED；另沿原来源限制。并发两个合法设备，A刷新不使B失效。无scope/跨来源/跨租户/撤权不能返回ready。

已有签发secret返回例外不得照搬到幂等表存token；业务只读重试由A接，B不替A重放写。测试要证明账户authVersion更新0而不是只搜源码“不含+1”。

## 7. 必须保留

独立revokeSecret、私有恢复材料、24h首次激活、logout outbox、密码/撤权立即失效、业务源权限、未绑定浏览限制、显式切身份原安全语义。财务/业务员/超管边界不扩。旧会话过期不能任意重置createdAt伪造12h续期。

## 8. 验收命令及预期

```text
node tools/local-test/jade-v2-1/run-context-refresh.js --emit output/jade-v2-1/R2/B/local
node tools/local-test/jade-v2-1/run-account-lifecycle.js
node tools/local-test/jade-v2/run-auth.js
node tools/local-test/jade-v2/run-identity.js
node tools/local-test/jade-v2-1/run-membership-sync.js
node tools/local-test/run-cases.js
node tools/local-test/run-features.js
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
git diff --check
```

退出0/FAIL0；既知DEFECT分列。新专项逐子例覆盖N16—23，包含旧实现失败证据；五岗位与双身份scope均测。各改动JS另跑node --check。CLOUD事务/撤权/来源、SDK行为需X核定环境并授权后再做，不以替身通过关闭云层。

## 9. 交付与停止

B目录report.md、changed-files.json、test-results.json、manifest.json、logs；字段兼容表、事务故障/竞态输出、只读员工排查若有。附绝对路径、字节/SHA与未测层。完成交X，不自动部署/造数据/继续其他后端。

## 10. 冲突

无C新契约允许、要改共享context-v2/配置/其他云函数、旧数据不能唯一核身份、需要索引/云迁移，均先报X。不能通过默认老板/默认代理/跳过校验让测试过。按README T1格式给出准确证据和拟扩路径。

## 11. R2-B-03：撤销容量方案证据任务（2026-10-16）

X裁定R2-CI-TRIAGE-20261016，本次仅签发[B容量方案交接](../../../output/jade-v2-1/R2/X/C-I-triage-20261016/B-handoff.md)。B8生产/正式测试全部冻结，只可写B/capacity-design-20261016的新设计、本地诊断和验证计划。R2-B-02继续P1阻断；先明确增长公式、真实SDK证据边界、保持即时撤权的候选方案、准确改动范围和隔离云验证计划，不直接实施分批事务。本任务不改变已审认证契约；涉及安全语义的后续修订须X落新规格并独立C审。完成交回即停，真实云权限仍未授予。

## 12. R2-B-03设计接收及方向裁定（2026-10-16）

X按R2-AB-RECEIVE-20261016核513条输入/源码/产物，独立复制实验7/0及context24/0。选原子权威撤销＋全入口拒绝＋历史软整理为后续契约方向，细节与阶段见[revocation-decision](../../../output/jade-v2-1/R2/X/A-B-receive-20261016/revocation-decision.md)。只清到期历史不足以保证容量；不得自行新增限额。

B03证据任务接收后停止，B8及所有其他生产/测试仍冻结；候选拟改清单不获得写权。R2-B-02继续P1。当前只交C方案预审及既有实现复审；未来X完整新规格须新SHA独立C-S。下一项云验证准备P0元数据，精确环境/归属/有效期和云授权未给，不执行。P1/P2/P3/P4均未签发，不新建探针/集合/worker，不提交部署。
