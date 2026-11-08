# 冻结契约 · AE-20261029-v1

本文是待实现接口，不代表云端已支持。公共 schemaVersion=2、云调用成功/失败包装保持现状。新增动作 contractRevision=`ae-20261029-v1`；共享 R4/旧动作保持原 contractRevision，扩展字段 `entryRevision='ae-20261029-v1'`。白名单拒绝未知业务参数；只沿用现有微信注入字段例外，客户端 accountId/role/tenant/资格无授权效力。

index.js 的动作字段白名单和 identity 例外须同步：新增 identity 输入只限 registerUsername/completeRegistration 的资料选择；不得放宽其他动作的身份声明拒绝规则。所有新安全动作只从本人 session 得到 accountId。

## API-01 身份切换与续登录

switchIdentity 的原输入不改，成功额外返回 `identityResume:{state,grantId,selectedIdentity}`。

| state | 意义 | 前端动作 |
| --- | --- | --- |
| synchronized | 当前会话关联的有效 grant 已在同事务更新，grantId 为该 ID | 本地 ID、账号范围一致才保留材料；不签新 grant |
| reissueRequired | 当前会话没有可供本设备保留的关联 grant，grantId=null | 清旧材料，走既有 enableDeviceResume；不能延长完整认证窗口 |
| profilePending | 所选身份需补资料，grantId=null | 清旧材料，保留受限会话，进对应资料页 |

返回 state 缺失或与身份矛盾为协议错误，不默认 synchronized。服务端不得把任意客户端 grantId 绑定到新会话。来源检查覆盖所有 switchIdentity 分支，包括 legacy；校验同微信来源、AppID、环境和当前 session，测试错误来源零写。

前端新增私有存储标记 `auth:identity-resume-intent:v1`，不含 token：切换发出前先写入待确认标记；失败写标记则不发切换请求。恢复时看到标记禁止使用旧 grant，但当前有效上下文可继续。成功收到 synchronized 且本地材料匹配，或新 grant 激活并 refreshContext 验证同账号同身份后清标记。确定未提交的拒绝才可恢复原安全状态；网络未知保持标记，要求重新验证，不自动重发 switchIdentity。标记/清除失败优先阻止下一次自动恢复，不能悄悄回到客户。

身份选择仍使用 lastIdentity/onboarding.selectedIdentity，事务保持一致。正常 resume 只验证 grant 范围；fresh login 取服务端最后选择，不给前端传“我是老板”权力。不更改其他设备 grant 的身份。保留既有 authVersion/securityVersion 撤销语义和 CLOCK。

## API-02 注册配置

`getRegistrationOptions {schemaVersion:2}`：只读，不建会话、不发短信、不写节流/账号。

返回 `{contractRevision, username:{min:2,max:24,pattern:'^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$',caseSensitive:false}, password:{min:6,max:64}, terms:{available,termsVersion,termsText,privacyVersion,privacyText}, methods:{username,phoneCode,wechat}}`。

methods 每项为 `{available,reason}`；reason 限 `CONFIG_MISSING|TERMS_UNAVAILABLE|PROVIDER_UNAVAILABLE|null`。available 表示服务端配置可用，不证明供应商实发或真机已验。条款不全时 available=false；不回默认样本文字、密钥、环境变量全集或真实凭证。公开条款复用 R4_TERMS/R4_PRIVACY 配置；可信 APPID/ENV 服务端校验，不让客户端覆盖。

## API-03 注册数据和原子性

保留 `onboardingRevision:1`，禁止改成 2 绕过现有 `isR4` 校验。本轮新账号增加 `registrationRevision:1`、`registrationCompletedAt:null|Unix毫秒`；没有 registrationRevision 的老账号不强制新注册。

新增账号级口令记录：`account_credentials/cred_password_<sha256(accountId)前32位>`，kind=password，accountId/password（沿用 credentials.hashPassword 格式）/version/status/createdAt/updatedAt。用户名记录 ID 为 `cred_username_<sha256(normalizedUsername)前32位>`，kind=username，accountId/usernameNormalized/status/createdAt；用户名是登录标识，不是昵称，不写 phone verifiedAt。大小写归一后文档唯一键防并发，用户名一经创建本包不改名。

`registerUsername {username,password,identity,personalProfile,identityProfile,registrationConsent,clientRequestId}`：所有字段必填；personalProfile.contactPhone 可空。用户名先 trim 再校验、转小写；密码不 trim/正规化。身份只 user/owner。个人与身份资料字段、长度按 onboarding.mutate 现规则。后台事务创建账号、用户名映射、账号密码、本人资料/完成标记及受限登录会话；无 membership、owner_entitlement、users 或业务账写入。新 owner 返回 activateOwner，新 user 返回 bindAgent；不会直接 ready。成功data必须显式包含`tenant:null`、`contextExpiresAt:null`且不返回contextToken，前端不得把缺字段当null。

本动作核对可信平台来源，但不需要用户点微信授权，不自动创建微信/手机登录凭证。无条款或不同意零账号创建。受服务端来源维度 10次/分钟和可信 IP 30次/15分钟限制（无 IP 仍执行来源限流）。不存在任何昵称白名单、固定验证码或生产 test 开关。

request_keys 的键按可信来源+动作+clientRequestId；请求摘要绑定全部提交字段，秘密仅写 HMAC 摘要。新增仅服务端 `AE_REQUEST_HMAC_KEY`（32字节随机秘密，64位十六进制）；不得复用用户密码、固定源码常量或客户端参数。缺配置则新注册/安全写返回 SERVICE_UNAVAILABLE，旧登录不受此新配置影响。禁止对低熵验证码/密码单独存可离线枚举的无盐摘要。同键不同载荷冲突；成功重复请求不重新创建、不重发 token，返回 AUTH_RESULT_UNKNOWN 并提示用已设用户名密码登录核实。事务重试重新采样服务端时间，未知结果自动重放 0。轮换该键必须记录请求键过渡策略，不能将旧键不同摘要当新请求重复执行；本包不执行轮换。

## API-04 微信/SMS 新用户完成注册

loginOrRegister 对本轮新账号保留既有已验证凭证与基础账号创建过程，并写 API-03 的注册未完成标记。资料/凭证未完整时 nextStep=registerAccount，routeState=null，contextToken 不返回，设备授权不签。已经完成的账号及没有新标记的老账号沿现行状态进入。

新前端请求附 entryRevision；旧客户端仍可登录老账号，不能创建或放行本轮未完成账号：新建/未完成分支未声明新协议则 `UPGRADE_REQUIRED`，不得回退 register/wechatRegister 创建不带标记的新号。所有旧建号动作要有同样闸门；普通业务函数签发/校验上下文前也不能放过本轮 pending 标记。仅修改 authAccount 不能证明全入口已封闭：B02 须盘点其他签发入口；若发现必须改 authAccount 白名单外的权限复制模块，停相关实现向 X 报准确路径，不擅自扩 14 份副本。

`completeRegistration {sessionToken,username,password,identity,personalProfile,identityProfile,registrationConsent,expectedOnboardingVersion,expectedPersonalVersion,clientRequestId}`：仅本人新 pending 账号；与源 session/微信/AppID/环境/认证版本绑定；CAS 校验当前资料版本，事务创建用户名和账号密码、完成当前身份资料及 registrationCompletedAt。重复同键只回非秘密提交状态，原受限 session 可继续经 getOnboarding 读取下一步；不得要求客户端因丢响应换 key 创建新账号。

成功 `{contractRevision,completed:true,nextStep,onboardingVersion,personalProfileVersion,requiresContextRefresh:true}`。完成事务同时提升账号authVersion，并把当前合法受限session的版本及identityScope更新为所选身份的账户范围；不签业务context，不延长原expiresAt/fullAuthenticatedAt，不把null scope留给后续getOnboarding；其他旧pending会话失效。当前token不变且不进入request_keys，重复合法同键可读非秘密提交结果。使用原有资料流程继续绑定/激活，不凭此成功字段授予经营能力。完成后需重新读取服务端状态；不能把原 pending session 的缓存当业务 context。新账号中途退出通过原验证凭证再次认证回同一 pending 记录；不得按联系方式查找合并。已完成账号不同键再调用完成动作返回 ALREADY_COMPLETED，不能覆盖现有密码/资料。

## API-05 登录与兼容口令

passwordLogin 增加 `loginId`，与旧 `phoneE164` 二选一；旧 phoneE164 请求语义保持。loginId 若满足用户名规则按用户名查找；11位国内号码或+86格式按验证手机查找。昵称不是登录名。

先检查凭证 active/未删除、账号有效，再取账号级口令；账号级口令一旦存在，无论校验是否通过都禁止回退旧手机 password。只有无账号级记录时，允许既有 active 手机 credential.password 验证，成功后在版本重验事务中懒迁移到唯一账号级记录，不做全库迁移。recoverPassword/首次设密/改密全部调用同一口令写入逻辑，旧 hash 不再有效。不得把两个标识对应成两套密码。

用户名/手机/账号映射检查与口令失败统一 LOGIN_FAILED；沿用账号 10次/15分钟、IP 30次/15分钟限制，用户名与手机别名不得绕过同账号限流。不存在账号采用等价口令工作量，不记录用户输入。账号级口令损坏/格式不支持明确失败，不降级旧 hash。

## API-06 安全状态和核验

新增 `getAccountSecurityState {sessionToken}` 返回 `{contractRevision, username:null|string, usernameSet:boolean, passwordSet:boolean, phoneCredentialBound:boolean, maskedCredentialPhone:null|string, securityVersion:int, allowedProofMethods:('password'|'wechat'|'phoneCode')[]}`。密码与手机独立；不返回全号、hash、token、OPENID。旧 getSecurityState 的字段组合保持 phone-only 兼容，新 UI 不再依赖它。

`verifyAccountControl {sessionToken,purpose,method,currentPassword?,challengeId?,code?,newPhoneE164?,clientRequestId}`：purpose 仅 setPassword/changePhone；changePhone 必须带目标新号；method 三选一。password 验证当前账号唯一口令；wechat 必须可信微信来源正好匹配当前账号的 active 微信凭证（仅有 OPENID 或仅设备续登录不足）；phoneCode 只能验证当前账号原验证手机号的 securityReauth 挑战。非分支字段拒绝。

成功 `{contractRevision,proofId,proofToken,expiresAt}`；proofToken 为随机秘密，仅回一次。auth_challenges 保存 proof 哈希及 accountId/sourceSessionId/sourceHash/purpose/newPhoneTargetHash/认证与安全版本/5分钟期限/未消费状态。持久化只存 hash，不写明文 proof；不能拿该 proof 当普通 session 或 context。同请求丢响应不补发旧秘密，返回 AUTH_RESULT_UNKNOWN，用户需主动重新核验。核验失败采用同账号和来源频控。

sendCode 新增两个严格隔离用途：securityReauth（带本人 sessionToken，手机号由服务端取原有效凭证，不接客户端目标号）；changePhone（本人 sessionToken+newPhoneE164+proofId/proofToken，必须匹配 changePhone 目标）。均复用现有6位码/5分钟/最多5次错误/60秒间隔/上海自然日跨用途合计10次，不假发短信。changePhone 验证码与 entry/bindPhone/register/recover/bind/login 均不得互换。

## API-07 安全写动作

| 动作 | 必填输入（除公共 schemaVersion） | 前置 |
| --- | --- | --- |
| setAccountPassword | sessionToken,newPassword,proofId,proofToken,clientRequestId；无验证手机且无用户名时 username 必填 | 当前没有账号或旧手机密码；proof purpose=setPassword，微信/旧验证手机核验 |
| changeAccountPassword | sessionToken,currentPassword,newPassword,clientRequestId | 当前密码验证通过；新密码与旧密码不同 |
| replaceLoginPhone | sessionToken,newPhoneE164,proofId,proofToken,challengeId,code,clientRequestId | 当前账号 proof 与新号挑战均通过；也用于无手机账号的首次绑定 |

事务重读 source/session/account/securityVersion、证明状态、目标凭证、CAS；把密码或手机变更与证明消费、认证及安全版本递增、幂等非秘密结果放在同事务。首设密码如附 username 同时保证唯一。目标凭证关联其他账号或已有撤销记录不自动回收；返回 PHONE_ALREADY_BOUND。新号等于本人当前有效号返回 unchanged，不进行假换绑。

成功 `{contractRevision,changed:true,requiresReauthentication:true,securityVersion}`。版本递增是立即失效的权威门槛，不能依赖“枚举到前100条会话”来假称全撤销。在现有 helper 范围内分页发现、事务重验；清理状态和权威撤销分开报告，不宣称历史全项目容量 P1 已关闭。

响应未知时自动重发 0，不能拿被撤销旧 session 换 key 重试。UI 回认证入口，用用户已提交的新密码/原绑定微信/已验证新手机主动重新认证后读取安全状态；密码由用户重新输入，不恢复保存的秘密。幂等历史结果查询也必须本人新合法认证，不能让任意知道 requestId 的调用者读取结果。

## API-08 错误、配置与保留

新增错误：USERNAME_INVALID、USERNAME_TAKEN、UPGRADE_REQUIRED、ALREADY_COMPLETED、PASSWORD_ALREADY_SET、PASSWORD_NOT_SET、REAUTH_REQUIRED、PROOF_EXPIRED。保留 INVALID_PARAM、AUTH_FAILED、LOGIN_FAILED、CONSENT_REQUIRED、REGISTRATION_UNAVAILABLE、PHONE_ALREADY_BOUND、SESSION_CHANGED、VERSION_CONFLICT、IDEMPOTENCY_CONFLICT、RATE_LIMITED、AUTH_RESULT_UNKNOWN。错误保留安全 requestId；不得透出原始异常、手机号、数据库查询或堆栈。

协议中的 expiresAt/serverNowMs/acceptedAt 均整数 Unix 毫秒；retryAfterSeconds 为正整数秒；版本为正整数。密码/手机号服务不可用不解除后端校验。所有业务角色、老板资格、绑定规则、条款同意真实性及000数据保留。更多新文件/接口/集合必须回 X 修正文档及写集，不在实现中自行扩展。
