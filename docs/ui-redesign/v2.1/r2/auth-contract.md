# R2 认证增量契约 · 同身份续期与恢复协调

版本 JADE-V2.1-R2-20261015。性质：X 冻结供独立 C 审查的候选；**尚未独立安全批准，不授予实施**。覆盖旧 [API-A2](../api-contracts.md) 中“resume 后 switchIdentity”的正常恢复路径，其余密钥、退出、绑定、限流及身份隔离保持。审查输出与变更指纹必须登记，不能只凭旧 C01-S 的“通过”开工。

## R2-AUTH-00 目标与非目标

一次正常登录及成功激活恢复资格后，冷启动、后台超过10分钟、短会话自然过期应自动取得当前合法权限；不让用户用点击登录来续短上下文。自然到期不是撤权；撤权、改密、主动退出不能被恢复绕过。

不新增身份、角色、租户工作区、支付、短信供应商；不改 context≤600000ms、session≤7200000ms、单短会话 slidingMax≤43200000ms。不以永久 session 或放宽云函数校验实现持续登录。

## R2-AUTH-01 请求与响应

新增 `authAccount.refreshContext`，严格字段白名单：

```json
{"action":"refreshContext","schemaVersion":2,"sessionToken":"示例占位，不是可用凭证","clientRequestId":"r2-refresh-example-0001"}
```

`clientRequestId`：16—128 ASCII，沿原规则；`schemaVersion` 必须2。禁止客户端传 accountId、identity、role、tenantId、memberId、grantId、contextToken 或微信来源声明决定身份。若公共传输层自动附加这些字段，本动作必须走认证专用传输避免附加，而不是后端静默接受。可信微信 OPENID/APPID/环境来自云上下文。

成功使用既有 `code:0,data` 信封，下例数字为示例Unix毫秒，不是当前日期：

```json
{"code":0,"data":{"contractRevision":"2.1","authRevision":"R2","accountId":"example-account","nextIdentity":"owner","identity":"owner","routeState":"ready","role":"admin","tenant":{"tenantId":"example-tenant","memberId":null},"tenantDisplayName":"示例代理","bindingVersion":1,"contextVersion":4,"contextToken":"只在响应中返回的示例占位","sessionExpiresAt":1800007200000,"contextExpiresAt":1800000600000,"expiresAt":1800007200000,"needsBinding":false,"needsActivation":false}}
```

| 字段 | 类型/含义 |
| --- | --- |
| sessionExpiresAt | 安全整数、Unix毫秒；事务提交后当前短会话实际到期时间，不是设备资格期限 |
| contextExpiresAt | 安全整数、Unix毫秒；新短上下文实际到期；≤签发时刻+600000且≤短会话实际到期 |
| expiresAt | 本动作兼容会话到期别名，等于sessionExpiresAt；现有登录/恢复/切身份动作保留实际会话到期语义，不擅改成context到期 |
| contextToken | 安全随机不透明串，只本次响应；服务器仅存摘要；客户端仅运行内存 |
| nextIdentity | user或owner；来自服务器选定的本会话身份范围 |
| identity | ready时user/owner；needsBinding/needsActivation时account |
| role/tenant | ready时实际role及租户；基础account上下文两者null，不授user/admin |
| contextVersion | 既有authVersion快照；普通续期不递增它 |
| bindingVersion | 既有正整数；未知不能前端自造 |
| routeState | ready / needsBinding / needsActivation，不新增“已绑定浏览”权限 |

`refreshContext` 不换发/回显 sessionToken，前端保留原短会话；若短会话失效才走 resumeDevice 获新短会话。`register/wechatRegister/passwordLogin/wechatLogin/resumeDevice/switchIdentity` 的成功签发响应补 `sessionExpiresAt`；有context时补 `contextExpiresAt`，没有context时为null。保留其旧 `expiresAt` 实际类型和含义；前端不再用它猜两个不同TTL。旧文档ISO示例不能作为把本轮新字段写成字符串的依据。

错误例：

```json
{"code":"CONTEXT_SCOPE_MISSING","message":"当前会话缺少可核验的身份范围，请恢复登录","requestId":"脱敏关联编号","retryable":false}
```

| code | 前端处理 | 禁止行为 |
| --- | --- | --- |
| INVALID_PARAM | 契约错误，报告并停止此请求 | 自动猜身份重发 |
| UNAUTHORIZED | 短会话无效，可尝试已有合法设备资格一次；无材料则登录 | 认为任意鉴权失败均可无限恢复 |
| CONTEXT_SCOPE_MISSING | 旧会话无法唯一核定身份；有材料走resume一次，无材料明确重新认证 | 以accounts.lastIdentity或客户端缓存猜身份 |
| DEVICE_GRANT_REVOKED | 清本机可恢复材料/旧业务态，保留原退出outbox规则；提示资格失效 | fallback微信自动登录、自动新建grant |
| CONTEXT_EXPIRED | 关联资格版本已改变，不换身份续用；允许检查设备恢复资格一次，恢复仍拒绝则停止 | 把已停用成员自动换为老板 |
| RATE_LIMITED | 显示retryAfterSeconds，等到可重试后由用户/后续合法动作重试 | 紧循环或连点发请求 |
| RETRYABLE/NETWORK_ERROR/SERVICE_UNAVAILABLE | 保留恢复材料与错误，明确重试 | 清成“未注册/未登录”、跳页循环 |
| SESSION_CHANGED（客户端） | 丢弃迟到结果，不回写不再发原业务请求 | 把旧账号请求换新账号token继续执行 |

## R2-AUTH-02 服务端身份范围与旧会话兼容

在 account_sessions 的 kind=session 记录新增服务器字段 `identityScope`；无新集合，无读查询顺手迁移。

```json
{"identityScope":{"selectedIdentity":"user","routeState":"ready","tenantId":"example-tenant","memberId":"example-member","membershipDocId":"example-document","membershipVersion":3,"entitlementId":null,"entitlementVersion":null,"bindingVersion":1}}
```

该快照用于定位和检测变化，**不代替再次读取权限**。登录/注册签发时从已验证账号及唯一成员/老板资格确定；resume 签发时从已核验grant.selectedIdentity及其关联对象取得；显式切身份时服务器按原流程写入新短会话。基础account范围也保留 selectedIdentity=user/owner 和对应needsBinding/needsActivation；不允许用空租户生成ready。

已有短会话缺字段：只可利用其服务端 `grantId` 所指有效grant，或 `contextIds/sourceSessionId` 指向的同账号、同来源、未撤销上下文记录重建范围；上下文自身可自然过期，但版本、账号、来源关系仍必须核实。存在多义/相互冲突/缺关联则CONTEXT_SCOPE_MISSING；不得根据全局lastIdentity推断正在使用的身份。重建只限被认证的当前会话事务写入，不批量迁移旧users/memberships。

如果会话已有scope而grant/成员/老板资格不一致，拒绝而非覆盖scope。不能把成员转移到另一代理视为正常续期。绑定或开通刚成功需要的权限刷新继续走其原专用完成流程，不以普通续期暗中从account升为经营身份。

## R2-AUTH-03 原子续期与撤销竞态

执行顺序固定：

1. 校验信封/字段/短会话令牌格式，按摘要查唯一会话；可信微信上下文要求非空并校验已记录来源一致。新手机号/微信登录在其原完整认证成功的服务端签发路径记录可信来源；旧短会话来源为空则本动作拒绝CONTEXT_SCOPE_MISSING，有有效grant走一次resume，无grant重新认证。禁止刷新接口根据客户端参数补来源或自行将空值绑定到任意新来源；该兼容边界由 C 必查。
2. 事务内重读session、account、scope所指member/entitlement、关联grant；查账号active、非deleted、revokedAt、authVersion、securityVersion、成员版本/启用/租户及老板资格。沿原共享校验，不新造“超管全部放行”。
3. 同一session滑动到期按原 `renewedExpiry` 规则计算，绝不能超过原slidingMaxAt。事务写成功才将实际新expiry返回；不吞掉更新失败却报新到期时间。
4. 构造新context，沿现有context-v2签发器，不修改分散的权限校验副本。记录sourceSessionId及grantId，关联到可撤销链；grant/session/context 关联更新和摘要写入同事务。
5. 与logout、改密、成员变更共享现有版本/事务冲突屏障。冲突重试后重新校验；撤权已提交后新成功续期0，不能用事务外缓存资格继续签发。
6. `authVersion/securityVersion/lastIdentity` 不因正常refresh/resume增加或改变。显式switchIdentity仍按既有安全流程；不自动调用它获取上下文。设备修订冲突屏障不是authVersion，不能混用。

普通续期不必撤销仍有效的同会话旧context，以免正在进行的合法读突然失败；它们仍受原到期/账号权限/关联grant撤销限制。不得为了省关联数组而遗漏旧context撤销链。C需检查长时间连续续期的关联记录增长、限流与恢复重试；B提交压力证据，若需要新索引/批清理/跨函数副本改动，回X增补，不在本包暗改。

## R2-AUTH-04 幂等与秘密保护

认证令牌签发例外沿API-A3：不能将明文contextToken/sessionToken/deviceToken/revokeSecret写入request_keys、日志、报告、固定夹具。`refreshContext`同键同载荷重试允许重新签发新的短context（旧响应丢失时没有可持久回放明文），同键异短会话返回IDEMPOTENCY_CONFLICT；仅存动作、来源会话ID、请求摘要、签发事实/时间，不存秘密。

重试不增加authVersion，不延长原短会话12h上限，不另签device grant。刷新复用现有device-grant.sourceLimit的可信来源级限制，并在auth_throttle按服务器sessionId隔离记录：滚动60秒内最多成功签发10个context（包含响应丢失后的重签），第11次返回RATE_LIMITED及距最早计入记录移出窗口的retryAfterSeconds，不签新context；成功计数与签发同事务。不能接受客户端IP自证，不共用可由别的session伪造的限流键，不把失败当成功签发。现有恢复限流不改变。若实际SDK不能原子满足上述范围，交X和C修订，不自行取消限制。

设备恢复继续原两独立秘密、24h首次激活、仅撤销outbox、丢签发响应重试例外；R2不放宽其格式和来源要求。新上下文签发不提供完整认证时间，不能把resume/refresh冒充刚输入密码，从而绕过新敏感操作的完整认证闸门。

## R2-AUTH-05 前端统一状态机

由 `utils/session-state.js` 单一维护，app、入口页、utils/cloud 不另开恢复逻辑。内部状态至少区分idle、pending、ready、failedRetryable、signedOut，并保留本世代已完成result/error。世代变化清理旧结果；仅丢Promise、把restoreAttempted当空成功不合格。

入口 `ensureContext`（内部函数，最终命名由A在回执固定）检查：退出意愿优先 → 同世代在途Promise复用 → 有效context剩余>30000ms可用 → 有效短会话refresh → 短会话已过期/无效且有合法材料resume再refresh → 明确失败/无材料。刚登录、冷启动、onShow和业务预检共用，最多一条链在途。失败缓存可被晚打开入口读到；仅明确重试或新的有效状态转移清除。

无contextExpiresAt的旧客户端内存视为需核验，不把sessionExpiresAt当context有效期限。时钟漂移不得延长服务端权力；即使本地认为未到期，服务端过期仍按只读重试规则；业务结果以服务端为准。

认证底层传输必须绕开自身ensureContext，防止refresh→cloud→refresh递归。`logout`仅撤销分支、登录/注册/发码/找回等原认证路径不被统一业务续期误拦。未绑定浏览允许续本人的account范围，但业务allowlist不扩大，onShow不把本次浏览重置为重复询问。

同身份刷新token不等于切身份：保持账号/identity/member/tenant相同的页面、草稿和分页，仍更新内存token和deadline；真正退出/切身份/撤权递增世代、清旧上下文，所有迟到响应丢弃。不得将一次token更换误报SESSION_CHANGED导致每10分钟所有请求丢失。

## R2-AUTH-06 只读重试与业务写保护

业务传输前捕获账号/身份/租户/成员和世代，等待ensureContext后再核一致，使用新token；不得使用调用参数中已经失效的旧token覆盖新token。恢复期间切身份则原请求以SESSION_CHANGED结束。

只读重试明确白名单（本轮最小覆盖）：authAccount.getContext/getProfile；userList.employeesV2/employeeDetailV2/list；oilRequest.list/stats/detailV2；statistics.moneyOverview/customerOverview/customerRanking；ledgerBook.list；agentCode.pendingChanges。每个必须经源码确认无业务副作用。新条目由A列源证据、X确认后加入；不能按名称以get/list开头自动判断。公开tenantSettings.publicInfo不需强绑经营上下文。

只读第一次遇CONTEXT_EXPIRED/UNAUTHORIZED，可恢复一次，成功且身份范围未变重发一次；第二次失败显式反馈，合计业务请求≤2。网络传输错误不被当作鉴权过期紧循环。所有其他动作默认非自动重试。

已发出接单、完成、核对、记账、改岗位、启停、发券、更正、偏好保存等业务写，自动重放次数固定0；网络超时结果未知不自动改成失败重发。保留表单和原clientRequestId，先查询对象状态/操作结果再由用户确认下一步。预检时尚未发出的写可以在同身份恢复后首次发送1次，不得把这种首次发送记录为“重放”。原接口没有幂等键的写不在R2顺手改业务契约，仍禁止自动重发。

## R2-AUTH-07 续登录启用失败的可见性

账号密码/微信登录成功但enable/首次激活失败与“登录失败”分开。当前登录页保留成功短会话和错误；不给自动redirect。显示“重试保持登录”，以及有效短会话下次级“仅本次进入”；后者必须用户主动点击。成功激活后正常自动进入。没有完整返回材料不能显示“保持登录已开启”。

有已保存grant材料但首次resume响应丢失，先用原材料重试；enable签发响应丢失沿旧DEVICE_TOKEN_DELIVERY_LOST规则。存储错误按原安全契约处理，不能只藏一个toast。不得把密码保留在data/缓存以供后台重登。

## R2-AUTH-08 C前置核对与实施出口

独立C-S必须逐条核：服务端身份来源及旧会话兼容、可信微信边界、两期限与12h、无全局版本提升、撤销竞态、无明文持久化、并发限流/重签增长、浏览限制、只读白名单/写不重放、客户端世代和错误缓存。每项给PASS/需修/未覆盖；任何安全阻断未解除不得实施认证段。

本文件的设计取舍不是C结论。C提出变更先由X升修订并重钉指纹，A/B不能自行偏离。实现后B交新旧客户端响应兼容证据、A交真实模板/状态事件证据，C-I整批检查，X再做授权云/微信/双平台验证。旧批准和旧部署不自动覆盖新动作。
