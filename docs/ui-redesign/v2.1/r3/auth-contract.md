# R3 认证增量候选 · 本次进入与持续恢复分离

版本`JADE-V2.1-R3-20261019`。**候选规范，未开展本轮独立C-S；不授生产写权。** 旧R2 AUTH及撤销契约的批准不覆盖本文件。C对实际完整SHA签名，X接收后仅解锁指定包。公用schemaVersion仍2，成功code=0；未覆盖语义沿V2.1/R2及X的9+1只读重试裁定。

## AUTH-00 不变项与替换

只替换R2-AUTH-07的“保持登录失败必留登录页”和相应前端状态；新增短信验证码登录。上下文≤600000ms、短会话≤7200000ms、同会话滑动≤43200000ms；设备资格来源绑定、撤权、退出outbox、明文秘密禁入云库/日志/报告保持。

不修改R2-B-02容量/权威撤销方案，不扩14个context-v2副本或其他业务云函数；该P1未关闭。财务/老板/业务员权限不变；新OTP只是一种完整账号认证方法，不授岗位/老板资格。

## AUTH-01 客户端两个状态

由session-state唯一协调，不由各页各自恢复。对外给页面的非秘密结果：

| 字段 | 约束 |
| --- | --- |
| contextReady | 仅服务端已核验并应用的有效context为true；既可为ready经营范围，也可为needsBinding/needsActivation基础account范围 |
| routeState/url | 与该context对应；范围缺失/冲突时url为空，不拿lastIdentity猜权限 |
| persistenceState | unavailable / enabling / needsRetry / active；active须已有完整安全存储材料且首次resume已确认成功，不因一次refresh失败倒改为未激活 |
| persistenceError | 仅安全code、message、requestId、retryAfterSeconds；不得携带token或原始error |

业务是否可以发送由有效context及routeState决定，不以persistenceState单独阻止。旧pendingLogin暂留兼容时，只能表达“尚未完成进入所需认证”，不得使已有contextReady页面回登录；A必须枚举全部旧调用方并交兼容测试。

## AUTH-02 登录/恢复流程

1. 无合法恢复材料、主动退出或已撤权：只显示登录/注册入口，不静默调用wechatLogin绕过退出。
2. 有上下文且剩余>30秒：立即按权限进入；仅需显示的持久恢复失败状态不阻止业务。
3. 需续期时：单飞refresh；短会话失效且有合法材料才resume→refresh。同世代只有一条上下文恢复链，所有等待者共享完成结果/错误。
4. 新完整登录成功后保持原安全签发/激活顺序，最多一次有界启用链。保持登录启用失败，但当前同账号同身份短会话仍可用时，独立尝试refresh；只有服务端成功核验才自动进入。不能用前端sessionExpiresAt或登录成功字样代替核验。
5. enable/resume/refresh不得互相递归；启用链与恢复链串行协调，不能把尚未确认的grant关联与旧context并行发业务。enable的替换/丢响应策略沿原API-A3，不新开无限签发。
6. SESSION_CHANGED、撤权/退出/停用明确拒绝优先，不允许以“仅本次”降级绕过。临时网络/存储/服务失败可保留状态；仍有效会话须再由refresh核实。无法核实就留当前入口重试。
7. 页面成功跳转仅一次。首页保持登录重试成功只更新提示/本人资料状态，不重复导航、清分页或丢草稿；不得每次onShow自动重签。显式重试尊重retryAfterSeconds及完整认证5分钟限制，超出则要求重新认证，不永久扩大enable权限。

提示固定为“本次已登录，下次自动登录尚未启用”。该提示仅在contextReady成立且持久恢复尚未确认时使用；未绑定/未开通显示在相应落地页，不虚报经营权限。业务context失败用“暂时无法进入，请重试”，与凭证错误分开。

冷启动如只剩不可恢复的材料，本次短会话并不能跨进程凭空恢复；明确提示重新认证，不能声称已经实现保持至退出。普通续期不提高authVersion；用户切身份仍走原显式流程。已发业务写重放0；只读只沿9项＋限定getProfile白名单，statistics三动作仍禁止发出后自动重放。

## AUTH-03 sendCode的login用途

```json
{"action":"sendCode","schemaVersion":2,"phoneE164":"+8613800000000","purpose":"login","clientRequestId":"r3-send-example-0001"}
```

号码仅示例。客户端首版沿当前中国大陆11位输入规范归一为+86；服务端沿既有E.164格式校验，不擅自开放国际短信。严格请求字段白名单，不接受role/tenant/account声明。

- 6位随机数字，5分钟服务端有效期；错码累计最多5次，第5次后本挑战不再成功；同手机号60秒发送间隔、Asia/Shanghai自然日最多10次，跨用途共享额度，不能换用途绕过。
- login挑战另记录可信微信来源范围摘要（OPENID/APPID/环境来自getWXContext），验证时同范围；不可由请求补来源。已有其他用途挑战兼容规则不扩权。
- 代码仅发送时内存存在，持久存沿现有challengeCodeHash摘要；绝不将code、短信正文含验证码、手机号明文写进日志/幂等结果。
- 同键同载荷不重复发送，异载荷IDEMPOTENCY_CONFLICT；并发发送额度/挑战预留必须原子。发送结果未知时不自动再次发相同短信，明确可用的等待/重取流程；供应商失败不得返回“已发送”。
- 供应商缺配置时SERVICE_UNAVAILABLE，挑战不得处于可验证的已发送状态；已预留失败挑战标记不可用并记录非敏感原因。不要通过取消限流规避缺auth_throttle。
- 已存在和不存在账号在发码阶段返回相同形态；不让sendCode成为手机号账号枚举接口。

成功data沿现有`challengeId,retryAfterSeconds`；不返回验证码。新增发送状态/原子策略由B在本候选范围实现并交C核，不得改注册/找回/绑定规则来降低要求。

## AUTH-04 phoneCodeLogin

```json
{"action":"phoneCodeLogin","schemaVersion":2,"phoneE164":"+8613800000000","challengeId":"示例非有效挑战","code":"000000","clientRequestId":"r3-login-example-0001"}
```

严格只收上列字段；禁止附contextToken/sessionToken/身份/租户。session-state通过认证底层传输发送，不进入业务ensureContext递归。

事务内：核login用途、手机号摘要、可信来源、未消费/未过期/未锁及验证码摘要 → 读取唯一已验证phone凭证及active账号 → 使用既有服务器身份选择及issueSession等价的范围校验 → 消费挑战、签发带来源与identityScope的短会话、幂等事实及冲突屏障同事务提交。签发秘密只在成功响应返回，云端仅摘要。

错码计数必须在事务结果提交后返回错误，不能throw回滚计数；并发同码最多一笔成功。有效码但账号停用统一LOGIN_FAILED，不发session；仅凭客户服务手机号、同名门店或未验证资料不能登录/合并。

返回沿现有登录：accountId、sessionToken、nextIdentity、routeState、tenant、tenantDisplayName、bindingVersion、sessionExpiresAt、contextExpiresAt(null)、expiresAt兼容别名。routeState未绑定/未开通仍为基础账号，不伪造role。成功后客户端使用AUTH-02同一协调链，不为OTP再建一套登录体系。

验证码正确但无账号：消费本挑战，返回`REGISTRATION_REQUIRED`，不创建账号、成员、老板资格或认证session。前端提示“该手机号尚未注册”，用户主动进入原客户/老板→手机/微信注册流程；login挑战不能直接当register挑战，重新按register用途验证。只有证明号码所有权后可给该提示。

重复消费或成功响应丢失后同键再发：返回`LOGIN_CODE_USED`，不重签、不回放明文session；提示重新获取验证码，客户端不得自动重放已发phoneCodeLogin。异载荷同键返回IDEMPOTENCY_CONFLICT。会话生成/消费中任一步失败不得半成功；失败挑战计数与成功消费语义分别测试。

| 错误 | 页面行为 |
| --- | --- |
| LOGIN_FAILED | 验证未通过或账号不可登录，保留手机号，不透露账号状态 |
| LOGIN_CODE_USED | 当前验证码已使用，请重新获取；不自动发送 |
| REGISTRATION_REQUIRED | 显示注册入口，不自动建号或跳身份选择 |
| RATE_LIMITED /带retryAfterSeconds的限流错误 | 倒计时以服务端为准，按钮禁重入 |
| SERVICE_UNAVAILABLE | 短信暂不可用，可切密码/微信；不假装发送成功 |
| RETRYABLE / NETWORK_ERROR | 显示结果未知或服务失败；认证写不自动重放，敏感输入不持久化 |

## AUTH-05 服务与兼容

默认腾讯云短信，适配器在云函数服务端；应用ID、签名、模板、凭证由受控服务端配置读取，不进前端、报告或Git。真实发码前核主体、签名模板、套餐/费用和授权测试手机号；本轮不自动申请/购买。[官方说明](https://cloud.tencent.com/document/product/382/13444/)

旧passwordLogin/wechatLogin/register/recover/switchIdentity响应保持兼容；旧登录路由只是前端兼容页，不删云动作。新客户端遇未部署phoneCodeLogin不得退回假发码或当成功；明确功能尚不可用。旧客户端仍可按原入口进入，不能以本包顺便强制迁移全部账号。

不新增跨租户能力；未绑定浏览业务读写0；账号退出仍清私有恢复材料/草稿并保留仅撤销outbox。测试与生产SMS适配明确隔离，不允许客户端传testRole、固定通用验证码或测试开关控制供应商。

## AUTH-06 C-S及C-I清单

C-S逐项核：本次/持久状态分离不绕权限；启用与刷新竞态；原来源/grant/退出语义；TTL/世代/单飞；新增OTP用途/来源/号码权威；并发错码/消费/幂等；未知响应无重放；发送额度与供应商未知结果；日志秘密0；原9+1只读规则；R2-B-02未隐性扩面。

新SHA获允许＋X核对后才能签指定A/B回执；签名变化重新审。C-I读取实际源/差异/原始结果，不只复述作者PASS；未获得云/SDK事务/双平台证据的项保留未验证，不能把本规范自检写成独立审查。
