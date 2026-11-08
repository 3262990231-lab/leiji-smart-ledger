# R4 认证与资料契约候选

版本`JADE-V2.1-R4-20261023`；**待独立C-R4-S审核新SHA，当前不授生产写权**。本契约不改R3/R2冻结原件；schemaVersion仍2，新增contractRevision="2.1-r4"，旧动作响应保持兼容。本轮没有真实云/SDK并发验证。

## API00 核心边界

认证证明账号；资料属于账号或该身份；成员/老板资格决定经营权限。三者不能合一。短上下文600000ms、短会话7200000ms、同会话滑动43200000ms、来源绑定、撤权、退出outbox、CLOCK时间校准、单飞恢复及业务写不自动重放全部保留。

新建号只由服务端可信证明触发，不收role/tenantId/accountId/ownerId自证参数。所有字段白名单拒绝未知字段。tenantDisplayName不是tenantId。密码、验证码、令牌及原始手机号不进日志；账户库中的既有受控凭证保存语义不因日志禁令而被误删。

## API01 新增动作和兼容

| 动作 | 请求（均含schemaVersion:2） | 结果/约束 |
|---|---|---|
| authAccount.sendCode | 旧字段phoneE164,purpose,clientRequestId；新增purpose=`entry`或`bindPhone` | entry专供统一登录/注册；bindPhone必须附本人sessionToken并验证已登录，严禁传目标accountId；旧四用途保持 |
| authAccount.loginOrRegister | method=`phoneCode`时phoneE164/challengeId/code/clientRequestId；method=`wechat`时clientRequestId；可带registrationConsent:{termsVersion,privacyVersion} | 同一入口查找或建基础账号；不返回明文code，不自动合并 |
| authAccount.getOnboarding | 本人sessionToken | 只读返回nextStep、selectedIdentity、共用资料、两个身份完成情况/草稿及版本；无经营权限不返回业务数据 |
| authAccount.selectEntryIdentity | 本人sessionToken,identity=`user`或`owner`,expectedOnboardingVersion,clientRequestId | 仅首次未选身份；后续切换使用现有switchIdentity；意图不等于岗位 |
| authAccount.completeIdentityProfile | 本人sessionToken,identity,personalProfile:{displayName,contactPhone},identityProfile（见API03）,expectedPersonalVersion,expectedOnboardingVersion,clientRequestId | 目标必须等于服务器当前选择；原子保存个人资料及身份草稿/完成标记；不绑定/开通 |
| authAccount.bindPhoneCredential | 本人sessionToken,phoneE164,challengeId,code,clientRequestId | 一次性消费本人bindPhone挑战；不存在凭证才关联本人；已属其他账号拒绝，不合并 |
| tenantSettings.updateAgentProfile | 有效owner contextToken,tenantDisplayName,expectedVersion,clientRequestId | 仅本人有效owner资格当前租户；CAS+幂等+审计，不复用finance可调用的update |

设置密码复用`recoverPassword`的独立recover验证码和安全撤销流程：已验证手机号存在但无密码时允许首次设置；不得从绑定成功响应伪造recover挑战。密码规则为6—64个Unicode码点，允许任意字符、粘贴和密码管理器，不新增强制字符组合。成功后重新认证，不改变旧撤销安全策略。手机号未绑定时先绑定，联系方式本身不能找回。

新客户端遇未知动作/缺r4协议返回“当前版本暂不可用”，不调用旧register绕过。旧phoneCodeLogin遇未注册仍REGISTRATION_REQUIRED；旧wechatLogin仍needsRegistration；旧register保留原验证码+密码流程。新账号兼容旧客户端不得绕过资料/资格门槛：服务器签发业务上下文前检查新账号相应完成状态；老账号资格兼容按API04。

## API02 统一认证：原子性与错误

短信入口仍为大陆11位归一+86，6位码；有效300000ms，错误第5次后不可成功；同号码间隔≥60秒，Asia/Shanghai自然日≤10次，**含所有用途共同计数**。entry与旧login/register/recover/bind及新bindPhone互不通用。真实适配发送成功才进入sent；未配置不创建可验证成功挑战；发送未知不自动重发。挑战绑定可信OPENID/APPID/env来源，时间取服务端。

phoneCode方法在同一事务中核用途/号码/来源/有效期/次数/已消费→唯一凭证查找→账号有效性→若不存在则创建accounts+唯一phone凭证→消费挑战→签短会话和幂等事实。手机号凭证的确定性唯一键与事务冲突屏障沿已有实现，不能仅进程锁。新phone凭证password缺省，无默认密码。微信方法只采用可信小程序来源，事务内查唯一wechat凭证并决定建号；不能仅凭openid存在就放行未批准调用来源。不同方式没有已验证关联时不得按姓名/联系号码自动合并。

新账号写`onboardingRevision:1`、共用空资料、两个未完成身份，selectedIdentity=null；不写tenant_memberships、owner_entitlements、users或经营账。注册同意版本必须匹配服务端当前已配置的条款；缺正文配置或不同意不新建号。已存在账号仍可登录，不借新注册条款无端封锁老认证。事务失败无半账号/半凭证/半消费。

认证成功响应丢失：同键再次提交不回放明文session，不重复建号，返回AUTH_RESULT_UNKNOWN；短信用户重新获取entry码，微信用户主动重试新请求；已建立账号下次能找到，不再建第二个。已发认证写自动重放0；幂等事实只能存摘要、accountId和结果分类，不存登录秘密。微信重复请求不无限签会话，按既有限流限制。

| 错误 | 行为 |
|---|---|
| AUTH_FAILED | 统一凭证错误/不可用，不透露停用和账号是否存在；保留手机号 |
| CODE_USED / CODE_EXPIRED | 码已使用/过期；手动重取，不自动发码 |
| RATE_LIMITED | 服务端retryAfterSeconds，不能切方式/用途绕过 |
| REGISTRATION_UNAVAILABLE / CONSENT_REQUIRED | 不能新建号；展示未配置或需要阅读确认，不假登录 |
| AUTH_RESULT_UNKNOWN | 结果未知，说明重新认证；不声称未建号或安全重放成功 |
| PHONE_ALREADY_BOUND | 验证所有权后告知号码不可绑定到当前账号；不泄露另一个账号资料 |
| VERSION_CONFLICT | 保留输入，显式重读/核对，不覆盖 |
| FORBIDDEN / SESSION_CHANGED | 阻止动作并清旧作用域UI；不强制本地role放行 |
| SERVICE_UNAVAILABLE / RETRYABLE | 失败留输入，短信未配置可切微信/密码，不伪造成功 |

## API03 状态与字段

新增`nextStep`仅路由/资料流程指令，不作为权限凭证：`chooseIdentity / customerProfile / ownerProfile / bindAgent / activateOwner / ready`。同响应中保留旧routeState及短会话期限，未完成时只能基础account范围；不得把nextStep=ready当作contextReady。

`getOnboarding`返回示例（非可用凭证）：

```json
{"code":0,"data":{"contractRevision":"2.1-r4","nextStep":"ownerProfile","selectedIdentity":"owner","onboardingVersion":2,"personalProfile":{"displayName":"李先生","contactPhone":""},"personalProfileVersion":1,"identities":{"user":{"profileComplete":true},"owner":{"profileComplete":false}},"identityProfile":{"tenantDisplayName":""}}}
```

新`accounts.onboarding`保存version（从1起）、selectedIdentity、user:{profileCompletedAt|null,serviceDraft:{shopName,shopAddress,contactPhone}}、owner:{profileCompletedAt|null,agentDraft:{tenantDisplayName}}。草稿仅本人读取，不成为租户资料；保存版本同时CAS。时间使用服务端整数Unix毫秒。profileComplete由服务端完成记录和兼容资格计算，客户端不得写布尔值或时间。

个人displayName去首尾空白1—50 Unicode码点；contactPhone空或11位数字。客户shopName去首尾空白1—30码点、shopAddress0—60码点；首次服务联系手机复制本次明确提交的共用联系手机，之后个人/服务号码独立，不能持续自动同步。老板tenantDisplayName去首尾空白1—50码点。超长/未知字段拒绝，不能截断后暗存。资料版本返回旧值+1；重复同键同载荷返回原已确认非秘密结果，不再+1。

已存在共用资料在表单预填；第一切换另身份只填缺少身份字段，不重新手机号证明。若用户改了共用字段，仍显式提交并版本校验。网络结果未知不接受不同载荷复用旧请求键。

## API04 路由、资格与老账号

服务器优先：账号有效→认证有效→目标身份资料状态→绑定/开通资格→业务context。新账号资料未完成只有本人基础范围；不能从旧switchIdentity、refreshContext、getProfile或旧绑定/开通入口绕过。

已有未带onboardingRevision且实际有效membership/owner entitlement的身份按legacy-qualified兼容，不读时补写完成标记、不全员强制注册。缺资格的新身份按新流程完善。旧无资格账号若现有资料满足对应规则可预填，但须用户明确保存确认，不能用姓名猜映射。

staff/finance/sales仍属user身份，有效岗位资格不要求客户shopName，不改成user角色；未停用的独立owner资格不因用户岗位停用被删除。切换身份仍原事务撤旧上下文/提高对应安全版本/清缓存；目标资料未完善时给基础范围及nextStep。返回原身份必须重新走服务端切换，不能恢复前端缓存context。正常续登录不得重新询问已完成身份，仍共享原恢复协调，保持登录失败提示不阻有效业务。

## API05 绑定与开通衔接

agentCode.bindV2沿原公开码解析/确认/绑定版本/推广归属规则；仅对R4新普通客户要求资料完成，在原绑定事务内读取serviceDraft并写本人users服务资料及membership，不新建第二条账号；失败全部回滚。未绑定受限浏览仍0经营读写，不拿草稿生成虚假user权限。

activationService.redeem沿原开通码和公开码唯一性、幂等、资格检查；R4新owner先资料完成。代理名称预填自草稿，开通提交允许同一owner明确修改名称并核版本；创建租户时规范字段tenantDisplayName取已确认值。不重复创建已开通代理，不增加真实支付，不把填写名称当开通成功。

## API06 老板代理资料

`tenantSettings.get`对合法owner增加agentProfileVersion（旧缺值仅逻辑默认1，不读时迁移）和canEditAgentProfile；其他岗位编辑能力false。`updateAgentProfile`只有有效owner identity+本人active entitlement；不能套用finance可更新申报单位的canManage。

事务内重核账号/资格/租户、比expectedVersion、检查request key、仅更新tenantDisplayName+agentProfileVersion+updatedAt及审计。相同名称可返回unchanged=true且不重复审计；真正修改版本+1。名字无需全平台唯一，公开代理码唯一性不变。禁止覆盖defaultRequestUnit或其他tenant_settings字段。个人保存调用该动作次数0。

成功后失效当前账号旧名称缓存并重新读取权威上下文/摘要；其他会话下一次权威读取展示新名称，不承诺实时推送。无权读取不泄露原名；CAS失败保留用户输入。

## API07 绑定手机与密码

bindPhone挑战在发码时绑定本人accountId、可信来源、号码摘要、用途及当前安全版本；账号停用/会话撤销后不可消费。验证成功只添加当前账号的phone凭证，不改联系号码/归属/角色；已有本人同号码返回已绑定，其他账号占用拒绝，不转移凭证。绑定成功推进凭证/安全版本并按原撤销规则失效旧资格，要求重新认证；事务失败不能残留关联。发送仍跨用途共享额度。

新账号没有密码不等于空密码合法。passwordLogin保持统一失败语义；设置/重置密码均需recover新证明，不从联系方式猜号码。微信账号没有登录手机号时明确先绑定；改业务手机不会改变找回手机号。

## API08 发布与依赖闸门

先C-R4-S完整SHA+X接收，再B01/B02、A01/A02按准确锁；14份context-v2现有校验不扩大或削弱。本次新增流程应由服务端资格选择与业务context签发闸门拦截；若必须改共享校验/新增集合索引，B停止并向X提出准确新增写集与新C-S，不顺手修改副本。

真实短信/主体/模板/费用/测试号码、正式协议版本、微信官方API参数核对、云SDK事务证据、部署回读、真机另行授权/补证。R2撤销容量P1继续阻整项目全绿；新功能不得声称已解决。新客户端仅在匹配R4服务端就绪后启用，不能先发UI让旧服务端报成功。

## API09 C-S与C-I必查

单手机号/微信并发建号唯一；错误计数提交；响应丢失无明文重放；验证码跨用途/账号/来源拒绝；正式同意与新建号闸门；新/旧路径均不能绕资料与资格；老员工兼容；两个身份草稿隔离；联系号不成凭证；手机占用不合并；绑定/开通原子衔接；名称保存owner-only且CAS；退出/停用/迟到响应；私密日志0；既有TTL/撤销容量不扩权。C读实际差异与原始测试，作者自检不是独立审查。

## API10 请求/响应冻结样例

下列仅契约占位，`SESSION_SAMPLE`/`CONTEXT_SAMPLE`/挑战ID不可用于真实调用。clientRequestId由客户端单次意图生成，同键不同载荷拒绝。示例没有密码或真实验证码秘密；字段类型不得从占位文本推导为固定值。

### 统一认证

```json
{"action":"sendCode","schemaVersion":2,"purpose":"entry","phoneE164":"+8613800138000","clientRequestId":"sample-send-01"}
```

发送成功沿原sendCode响应的challengeId、到期和重试字段；未配置返回SERVICE_UNAVAILABLE，不输出验证码。新方法请求：

```json
{"action":"loginOrRegister","schemaVersion":2,"method":"phoneCode","phoneE164":"+8613800138000","challengeId":"CHALLENGE_SAMPLE","code":"CODE_SAMPLE","clientRequestId":"sample-entry-01","registrationConsent":{"termsVersion":"CONFIGURED_VERSION","privacyVersion":"CONFIGURED_VERSION"}}
```

微信请求同action/schemaVersion，method="wechat"，只保留clientRequestId及可选registrationConsent；禁止phoneE164/challengeId/code及前端openid。已有账号不需要通过registrationConsent强制补同意；新建号必须服务端配置及验证版本。认证成功沿R3会话响应（serverNowMs、sessionToken、sessionExpiresAt和原保持登录结果），增加以下非秘密部分：

```json
{"contractRevision":"2.1-r4","nextStep":"chooseIdentity","selectedIdentity":null,"onboardingVersion":1,"personalProfileVersion":1,"identities":{"user":{"profileComplete":false},"owner":{"profileComplete":false}}}
```

这是data增量，不是完整凭证响应。只有业务资格和资料均合法才可沿原契约返回contextReady/contextToken；新基础账号不返回经营context。

### 初次选择及身份保存

```json
{"action":"selectEntryIdentity","schemaVersion":2,"sessionToken":"SESSION_SAMPLE","identity":"user","expectedOnboardingVersion":1,"clientRequestId":"sample-select-01"}
```

成功data复用getOnboarding结构，nextStep=customerProfile、selectedIdentity=user、onboardingVersion=2。重复同键不再加版本；首次选择后再次选另一身份必须使用switchIdentity而非滥用此动作。

```json
{"action":"completeIdentityProfile","schemaVersion":2,"sessionToken":"SESSION_SAMPLE","identity":"user","personalProfile":{"displayName":"李先生","contactPhone":"13800138000"},"identityProfile":{"shopName":"老李饭店","shopAddress":"迎宾路18号"},"expectedPersonalVersion":1,"expectedOnboardingVersion":2,"clientRequestId":"sample-profile-01"}
```

客户identityProfile只收shopName/shopAddress，服务联系手机由本次personalProfile.contactPhone明确复制一次。老板identityProfile只收tenantDisplayName（例如“磊城”），不收shopName。成功data复用getOnboarding结构：两个CAS版本各+1；当前身份profileComplete=true；用户未绑定nextStep=bindAgent，老板未开通nextStep=activateOwner。服务端生成的完成时间不能在请求中提交。

后续共用与客户资料继续使用原updatePersonalProfile/updateServiceProfile（getProfile响应版本字段和原载荷不变），不复用completeIdentityProfile去覆盖已有租户资料。getOnboarding不得把其他账号草稿拼进响应。

### 独立代理名称保存

```json
{"action":"updateAgentProfile","schemaVersion":2,"contextToken":"CONTEXT_SAMPLE","tenantDisplayName":"磊城服务","expectedVersion":1,"clientRequestId":"sample-agent-name-01"}
```

由tenantSettings接收；不带tenantId/ownerId/role，当前租户由可信context决定。成功示例：

```json
{"code":0,"data":{"tenantDisplayName":"磊城服务","agentProfileVersion":2,"unchanged":false}}
```

同名无变更返回unchanged=true、版本仍1；不得把“已保存个人资料”当作代理改名完成。

### 手机凭证绑定

sendCode用途bindPhone并携带本人sessionToken；完成请求：

```json
{"action":"bindPhoneCredential","schemaVersion":2,"sessionToken":"SESSION_SAMPLE","phoneE164":"+8613800138000","challengeId":"BIND_PHONE_CHALLENGE_SAMPLE","code":"CODE_SAMPLE","clientRequestId":"sample-bind-phone-01"}
```

成功data={bound:true,requiresReauthentication:true}，不携带新的经营凭证；前端清旧上下文，回登录浮层。会话撤销后同键重试不得凭已失效session读取敏感结果；重新认证后由账号安全状态核对。已有本人同号码只作无变更确认，不转移凭证；密码设置还须新的recover验证码。

### 错误载荷

沿现有统一错误封装，code为对应字符串，requestId用于排障但不含秘密，retryable仅网络/瞬时失败可true。例如：

```json
{"code":"VERSION_CONFLICT","message":"资料已在其他设备更新，请核对后重试","requestId":"sample-trace","retryable":false}
```

冲突不能附另一账号数据。客户端保留当前输入；主动重新读取后显示本地/远端差异，确认前不自动重提。AUTH_FAILED使用统一文案，不通过未认证响应暴露账号是否存在或停用；已认证读取本人状态才可按原规则提示停用。
