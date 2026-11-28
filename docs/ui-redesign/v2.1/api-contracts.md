# V2.1 接口、权限与一致性契约

> **R3候选认证扩展：[R3-AUTH-00—06](r3/auth-contract.md)**。将本次有效上下文与保持登录状态拆开；有效上下文可进入，保持登录失败到目的页提示。sendCode新增login用途及phoneCodeLogin、验证码原子消费与真实发送适配层，全部先独立C-R3-S签新SHA及X核对，不能继承旧C01-S/R2批准。注册/找回/绑定与登录用途隔离，TTL及撤权不放宽；真实短信/云写/部署分别授权。下文与旧R2“保持登录失败必须留登录页”的冲突仅在R3范围失效；历史原件指纹不改，其他契约仍有效。

> **当前候选增量：[R2-AUTH-00—08](r2/auth-contract.md)**。普通恢复改resumeDevice→refreshContext，不再借switchIdentity提高全局版本；新expires字段、服务端scope、前端单飞/重试边界详见该文，须新独立C-R2-S允许及X接收后实施。其余旧A/M/P/L/X契约保留。下文“尚未实现/待复审”为P00/R1当时快照，不说明当前实现状态；本R2规范落盘无生产变更。

基础版本 JADE-V2.1-P00-20261013；安全修订 C01S-R1-20261014（对应 C 的 S-01—S-10，待独立复审）。本文件登记到 docs/10-tech-design.md，补充而非另建技术体系。新增动作尚未实现。本契约需 C01-S 安全核对；核对前不得实施设备续登录。真实短信、云索引、迁移、测试造数、部署分别授权。

## API-0 公共约束与命名

沿 V2 schemaVersion:2、code:0 成功、字符串错误码；前端 utils/cloud 的旧 ok 布尔优先兼容不变。新增补丁响应附 contractRevision:"2.1"，不是把 schemaVersion 改3。金额 *Cents 为安全整数分，旧 paid_amount/debt_amount 仍元且 paid 永远真实收款。时区 Asia/Shanghai、期间左闭右开。字段缺失未知返回 null，不把未知写0。

写动作：clientRequestId 16–128 ASCII、版本 CAS、服务端对象/租户/状态复核。同键同载荷重放原业务结果，异载荷 IDEMPOTENCY_CONFLICT。非法字段拒绝，不静默抛弃。认证凭证签发的重试例外见 API-A，不把明文秘密写入幂等表。

新对象参数统一用 targetMemberId、employeeRef、recordRef 等，不把 V2 保留的 memberId/userId/accountId/role/tenantId 放入请求作为身份。返回可有这些标识；禁止客户端身份声明不等于禁止经权限核验的目标对象引用。唯一允许 identity 的现有 switchIdentity 动作仍为显式选择器，不是授权；register/wechatRegister 用 initialIdentity，不增加通用白名单豁免。

S-08 工程约束：保留身份字段判定使用单一规范源及逐动作允许清单。云函数独立打包可携带同步副本，但不得各自维护不同规则；B01 在现有白名单内交规范源路径、各部署副本指纹和一致性检查。目标字段合法正例、身份声明反例、未知字段反例同时验证。只按运行时传输契约处理 userInfo/tcbContext，不能从中接受客户端自证身份；不得扩大动作白名单掩盖错误。

错误例：

~~~json
{"code":"VERSION_CONFLICT","message":"记录已有更新，请重新核对","requestId":"public-trace","retryable":false}
~~~

网络未知结果时保留同幂等键查结果，不新建键重试业务写。新增错误：DEVICE_GRANT_REVOKED、DEVICE_TOKEN_DELIVERY_LOST、DEVICE_REVOKE_FAILED、BINDING_REQUIRED、MEMBERSHIP_SYNC_REQUIRED、SCOPE_CHANGED、CORRECTION_REQUIRED、AMENDMENT_STALE、RELATED_DEBT_CONFLICT、PAPER_RECHECK_REQUIRED、LINKED_ENTRY_READ_ONLY。不可见业务对象统一 NOT_FOUND；密钥撤销的模糊错误按A3.3，不附他人数据。

## API-A 账号、续登录与绑定

### A1 数据与信任边界

accounts 新增 initialIdentity、lastIdentity（user/owner），personalProfile、personalProfileVersion、securityVersion（工程缺省1）。身份选择没有授权效果。账号停用、改密、安全撤销推进 securityVersion 并撤所有相关设备资格和 account_sessions 中 kind=session、kind=context 两类记录（含基础 account context 和经营 context）；每次业务校验当前版本，不能等待异步清理才拒绝。普通切身份沿现行 authVersion 撤旧 context/session，但不得误撤合法持久在线资格。恢复必须取得新的短会话和服务端权限，缓存 role 不能授权。
绑定CAS使用accounts.bindingVersion（正整数，旧缺失视为1，不读时补写），API请求统一名expectedBindingVersion。注册、登录、switchIdentity、getContext及getProfile均返回bindingVersion；成功绑定推进1，单独编辑个人资料不改变它。不能要求客户端提交一个任何读取接口都未提供的版本。

新服务端集合 account_device_grants：grantId、accountId、tokenHash、revokeSecretHash、transportOpenId、appId、environmentId、securityVersion、selectedIdentity、selectedMemberId|null、membershipVersion|null、entitlementVersion|null、status(active/revoked)、createdAt、activationDeadlineAt、firstUsedAt|null、lastUsedAt|null、revokedAt、revokeReason。可信 transportOpenId/appId/环境来自云运行上下文，拒绝客户端声明。签发、恢复均要求可信 transportOpenId 非空；恢复与 grant 的 transportOpenId/appId/environmentId 精确匹配。现有 issueSession(account,'') 不得直接签发 grant：enableDeviceResume 必须另取可信非空微信上下文并验证短会话的账号及完整认证来源；短会话已有 transportOpenId 时还须同值。只能称“微信运行上下文绑定”，不能谎称可靠硬件设备指纹。禁止自行收集 IMEI 等标识。

deviceToken 与 revokeSecret 分别独立生成至少256bit安全随机不透明串，本修订编码固定为32个安全随机字节的小写64位hex串（不含前后空白），禁止互相派生、共用值或互作校验后备。服务端仅存 tokenHash/revokeSecretHash：分别以 SHA-256 对 UTF-8 的 `device-resume:v1\0`+deviceToken、`device-revoke:v1\0`+revokeSecret 摘要（`\0`表示一个零字节），固定长度摘要作常量时间比较。revokeSecret 仅授权撤销这一 grant，无恢复/查资料/业务访问能力；即使伪装成 deviceToken 也不得通过恢复校验。新grant的createdAt/activationDeadlineAt/firstUsedAt/lastUsedAt/revokedAt统一服务端Unix毫秒整数（未发生的后三项为null），响应activationDeadlineAt同单位；不改既有session/context expiresAt协议。

客户端仅在独立私有键 auth:device-resume:v1 保存 {grantId,deviceToken,revokeSecret}；auth:logout-outbox:v1 仅保存待撤销的 {grantId,revokeSecret} 列表；auth:logout-intent:v1 只记录退出意愿/本地世代，不含秘密或身份权力。三者不得进入 cache: 业务缓存、页面 data、分享/导出、诊断快照或普通缓存迁移。小程序私有键不等于硬件安全存储。不能保存密码、验证码、长效业务context或角色作为权力。此为 SEC-07 对必要续登录及仅撤销材料的窄例外；日志、报告、云数据库、截图、持久测试夹具均不得出现两种秘密明文，测试秘密只在运行内存生成。短会话≤2h、滑动上限12h、context≤10min不改变。

已首次成功恢复的资格不设固定业务退出期限（需求方要求保持至退出或撤权）；尚未首次恢复的资格有签发后24小时激活期限，见 A3.6。每次恢复仍查当前账号、微信上下文、securityVersion、成员/老板资格。两种秘密均不是经营 API token，不能直接调用 userList/ledger 等。不存在资格即不能获得经营上下文。角色变更/成员启停立即撤该成员上下文与关联设备资格；独立老板资格记录不被删除，仍可重新认证进入其合法老板身份。不能只靠 token 中的旧版本。

### A2 动作表（authAccount，除标注另属函数）

| action | 请求字段（公共信封之外） | data 与行为 |
| --- | --- | --- |
| register 扩展 | challengeId,code,password,initialIdentity,clientRequestId | accountId,sessionToken,expiresAt,nextIdentity,routeState；手机验证后注册，不自动创建员工或老板资格 |
| wechatRegister 新增 | initialIdentity,clientRequestId；可信微信上下文 | 原子创建账号及唯一微信绑定，返回同上；已有绑定返回 ACCOUNT_EXISTS 并提示登录，不按姓名合并 |
| passwordLogin/wechatLogin 扩展 | 原字段 | 增加 nextIdentity、routeState；已有账号不强制选身份；微信未注册返回 needsRegistration:true 而非伪成功 |
| enableDeviceResume 新增 | sessionToken,clientRequestId；可信非空微信上下文 | grantId,deviceToken,revokeSecret（两秘密只下发一次）,enabled:true,activationDeadlineAt；完整认证5分钟内或由当前有效grant恢复的会话才可发，不能只凭任意context；尚需首次恢复激活 |
| resumeDevice 新增 | grantId,deviceToken,clientRequestId；可信微信上下文 | 新 sessionToken/expiresAt、nextIdentity、routeState；R2实施后经refreshContext获同身份新上下文，原“再switchIdentity”仅历史；不能返回旧context缓存 |
| logout 扩展 | sessionToken 或 grantId+revokeSecret 二选一；clientRequestId | revoked:true；session分支按服务端会话关联撤当前grant及会话/context；仅撤销密钥分支按A3.3撤指定grant；不接受deviceToken，不退出其他设备除安全撤销 |
| switchIdentity 扩展 | 既有 identity,sessionToken | 新会话/上下文与 routeState、tenantDisplayName；原子更新 lastIdentity 及本设备选择，不能半切 |
| getContext 扩展 | 既有contextToken | tenantDisplayName:string|null、能力、defaultRequestUnit；缺租户不返回伪造名称 |
| agentCode.bindV2 新增 | 基础 accountContextToken 以 contextToken 传、publicCode,referralToken|null,expectedBindingVersion,clientRequestId | memberId,customerId,tenantDisplayName,bindingVersion,requiresContextRefresh:true；绑定成功后刷新身份，不复用旧基础context |

routeState 枚举：ready / needsBinding / needsActivation。browse-unbound 是前端本次运行限制状态，不由后端发 user 权限。未绑定账号需基础 account context 只访问本人资料/绑定；不能隐式绑定 CONFIG 默认代理。
switchIdentity在needsBinding/needsActivation时返回identity=account的有效基础context（不是空token、不是user/admin经营context），使本人资料和bindV2有可用的认证入口。nav可用单独viewMode显示用户四导航，业务session.role仍为空；禁止把展示用导航模式写入身份鉴权。

注册例：

~~~json
{"action":"wechatRegister","schemaVersion":2,"initialIdentity":"owner","clientRequestId":"register-example-0001"}
~~~

~~~json
{"code":0,"data":{"contractRevision":"2.1","accountId":"opaque-a","bindingVersion":1,"sessionToken":"仅示例非可用凭证","expiresAt":"2026-10-13T14:00:00+08:00","nextIdentity":"owner","routeState":"needsActivation"}}
~~~

initialIdentity=owner 不能返回 admin 经营上下文；成功开通后另按已有资格契约进入。登录改密验证码约束沿 X00-F3；供应商未配 SERVICE_UNAVAILABLE，不能假发码成功。

### A3 并发、退出与撤权

1. grant 的 deviceToken/revokeSecret 同一响应只返回一次，两摘要与来源会话关联原子提交；幂等表/错误日志不得存请求或响应秘密。已签发但客户端未收到两秘密完整响应，同键返回 DEVICE_TOKEN_DELIVERY_LOST。客户端保留有效短会话，用新键申请替换此来源会话的旧 grant，旧 grant 原子撤销；替换目标由服务端来源会话/幂等记录定位，不接收客户端账号或“设备ID”，不能按 transportOpenId 批量撤另一设备。原完整认证来源会话、派生短会话及所有 context 均须可按 grantId 追溯；替换时来源会话原子重关联新 grant，旧 grant 的其他派生会话/context失效。不能直接提示保持登录成功。
2. resume 不轮换持久 token，避免丢响应使用户被锁死；重试允许重建短会话但不可延长同一短会话超过原12h上限。服务器对同 grant 并发单飞；同grant+可信微信来源15分钟内10次失败锁15分钟，来源级继续沿X00-F3限流（不接受前端IP自证），成功恢复同grant每60秒最多10次，超限返回RATE_LIMITED/retryAfterSeconds且不写新会话。重试失败不得返回前账号数据；日志只写脱敏grant引用。C需审这一不轮换方案的重放面和限流DoS面，提出替代时由X升版本，不由B私改。
3. 登出先关闭自动恢复、持久记退出意愿并废弃所有在途回写权；把 {grantId,revokeSecret} 追加/去重到仅撤销 outbox，清除 auth:device-resume:v1（包括 deviceToken）及本地会话、草稿、缓存、分页、临时文件引用。在线/离线均先本地退出；退出意愿优先于残留恢复键，进程中断不能重新恢复旧账号。本地存储失败要明确报错并清恢复材料，不能宣称已可靠完成。outbox不存deviceToken/sessionToken/contextToken/账号资料；未完成撤销的其他grant条目不得被新账号覆盖。仅用户主动重新登录且成功后可建立新恢复材料；旧outbox不解除退出意愿。
   - 密钥撤销分支只收 grantId+revokeSecret+clientRequestId（加公共协议字段），不附当前账号session/context；按grantId精确读取，对可信appId/environmentId及独立摘要核验。此分支不要求当前微信/账号仍等于旧账号：只有撤旧grant的能力，不能读取其账号、资料、资格，不能换发任何token。跨账号重试只撤指定旧grant，新账号恢复键/会话不受影响。来源级限流沿X00-F3，不接受前端IP。
   - 同事务撤该grant及其关联kind=session/context，或通过共享grant状态保证所有相关请求立即失效；每次业务请求必须能发现撤销，不能只等过期。已经revoked/unused_expired且密钥正确返回同一revoked:true；无记录、密钥错误、app/环境不匹配统一DEVICE_REVOKE_FAILED，不返回存在性/账号/状态。混入deviceToken/其他身份或同时两种认证方式返回INVALID_ARGUMENT。撤销不受恢复失败锁阻断，不依赖短会话/账号启用状态；resume与logout事务冲突重试时须重验grant，撤销提交后成功恢复/业务访问0。
   - 仅成功撤销后删除对应outbox条目；失败保留最小撤销材料并提示“本机已退出，远端撤销待联网完成”，不能打印秘密、改成恢复调用、清新账号或声称离线已使服务器撤权。撤销摘要随软撤销行保留用于幂等，不以物理TTL删除记录。
4. 账号停用/改密/安全撤销：旧grant恢复成功0。岗位变更/停用：旧context业务成功0，关联旧grant恢复成功0；不更改另一独立owner_entitlement。切换身份仅重取权限，不能以securityVersion全局封禁代替。
5. 恢复网络失败显示重试；不可清成“账号不存在”，不可进入ready。凭证被撤销才清恢复材料回登录，不能 fallback 旧微信自动登录绕过退出意愿。
6. 签发时 firstUsedAt=null、lastUsedAt=null、activationDeadlineAt=createdAt+86400000ms，全部服务端时间。客户端安全保存两秘密后立即调用一次resumeDevice完成激活；首次成功恢复与新短会话提交在同一事务写firstUsedAt及lastUsedAt，失败/仅签发/本地保存均不算激活。now>=activationDeadlineAt且firstUsedAt仍null时恢复拒绝DEVICE_GRANT_REVOKED，soft revokeReason=unused_expired；即使清理任务未跑也必须拒绝。firstUsedAt一旦设置不再变化，期限不因重试延后；已经激活的grant不受24小时上限影响。丢首次恢复响应可持原deviceToken重试，不谎报激活失败后签发无界新grant。清理仅将未使用超时行标revoked，批量云清理另授权，不物理删除/不撤其他已用grant。新grant激活未成功前UI不声称“保持登录已启用”，正常短会话登录本身仍可用。

### A4 绑定事务及旧映射

bindV2 从已认证 account 获取所有者，校验公开码实际可用、目标租户存在、账号未有用户归属；有归属走既有变更审批，不直接覆盖。一次事务创建/校验 tenant_memberships(role=user)、客户users.accountId/tenant_id桥、必要权限版本和幂等结果；失败全部回滚。姓名/联系手机相同不能合并，冲突报 MEMBERSHIP_SYNC_REQUIRED。

旧 agentCode.bind 不再成为新客户端唯一绑定写入口；兼容客户端涉及同账号时也必须走同一致性校验或明确要求升级，不能保留只写 users 的旁路。resolve 是读，不创建资格；查询 employees 不自动迁移。干跑只输出脱敏映射及冲突；生产回填另批授权。

B01 须交旧 users.role/tenant_id/accountId 写入口穷举表及逐入口收口证据。跨集合事务、回滚和 users.accountId 唯一索引对“至少两条缺字段旧行、显式null、重复非空accountId”的行为须在授权隔离云环境用实际SDK实测；离线替身不能证明索引行为。具体部署/索引/云写未授权则相应项BLOCKED并交X排入授权验证，不能伪造通过或因此私建索引；缺这层证据不能宣布绑定一致性云验收完成。

## API-M 员工统一对象与完整分页

员工是当前租户 role∈{staff,sales,finance} 的成员，isActive false 仍列出。owner资格与普通user不列。legacy users 确有员工但缺成员映射，加入只读待同步条目；不能用姓名去重，使用明确account/user桥。冲突项单列，不漏掉或自动猜映射。

| userList action | 请求 | 返回／限制 |
| --- | --- | --- |
| employeesV2 扩展 | limit默认20上限50,cursor|null | items,total,nextCursor,scopeVersion,complete:true；有序全范围，非扫描1000截断 |
| employeeDetailV2 新增 | employeeRef:{kind:"member",id} 或 {kind:"legacy",id} | employeeRef,memberId|null,displayName,role,isActive,syncState,version,capabilities；精确读ID |
| setEmployeeRoleV2 新增 | targetMemberId,newRole,expectedVersion,clientRequestId | version,newRole,scopeVersion；仅admin且newRole仅staff/sales/finance |
| setEmployeeActiveV2 新增 | targetMemberId,isActive,expectedVersion,clientRequestId | version,isActive,scopeVersion；admin/finance，禁止停用当前成员 |

返回条目示例：

~~~json
{"employeeRef":{"kind":"member","id":"m-staff-01"},"memberId":"m-staff-01","displayName":"测试工作人员","role":"staff","isActive":true,"syncState":"ready","version":3,"capabilities":{"canChangeRole":true,"canSetActive":true}}
~~~

待同步项 memberId=null、syncState=legacy-unmapped，写能力false并给reason；不把legacy ID传作memberId。服务端返回操作标识，不暴露登录凭证。普通成员姓名读取账号个人资料，旧明确桥接可回退旧姓名但不据此合并。

分页：scopeVersion固定一次遍历；顺序按来源稳定键和对象ID（明确先member后legacy，源内ID升序），双源可恢复游标由服务端签名绑定租户/筛选/scopeVersion。翻页遇源变化 SCOPE_CHANGED，引导从头刷新，不返回伪完整total。待同步去重和total需完整扫描/物化索引，超过1000仍完整；未就绪明确失败，不静默截断。不能在手机端合并几页算总数。

写时在一个事务内改成员、唯一桥接旧users.role/is_active、版本、范围版本、审计和权限撤销材料。桥缺失/多义拒绝 MEMBERSHIP_SYNC_REQUIRED，不部分改。旧 setRole/setActive 对已映射账号也必须调用共同写入逻辑；未映射只能明确待同步，不能继续写旧表制造分叉。管理员可把已有唯一账号与成员的普通客户从 user 升级为 staff/sales/finance，也可在技术人员详情把经营岗位降回 user；两种方向都保留同一主体和历史账务、更新活跃成员名额并撤销旧会话/设备资格，响应返回 memberId。admin 仍只由老板资格开通。财务改岗位/代理/owner资格拒绝；停用只作用该成员，不把accounts.status改封禁。

各云函数的 context-v2 副本必须复核当前资格/角色，不能只改 authAccount 一个副本。公共协议由 B01 单写，B02后续不得另造权限豁免。索引计划：tenant_memberships tenantId+role+_id、users tenant_id+role+_id；按实际字段命名核实，不默认云索引已存在。

## API-P 三种资料与公开配置

| 动作 | 字段／版本／结果 |
| --- | --- |
| authAccount.getProfile 新增 | session或有效基础/经营context（二选一）；返回 personalProfile:{displayName,contactPhone},personalProfileVersion,serviceProfile|null,serviceProfileVersion|null,maskedCredentialPhone|null,tenantDisplayName|null；本人范围 |
| authAccount.updatePersonalProfile 新增 | displayName,contactPhone,expectedVersion,clientRequestId；姓名1–50码点，联系手机空或现行11位数字；只写accounts个人资料和版本 |
| authAccount.updateServiceProfile 新增 | shopName,shopAddress,contactPhone,expectedVersion,clientRequestId；仅当前user本人已绑定；长度沿旧资料校验，不改账号个人资料/凭证/代理 |
| authAccount.updateProfile 兼容 | 旧动作只在明确客户服务范围适配updateServiceProfile；老板不能再被新页面送到这个旧动作 |
| tenantSettings.publicInfo 新增 | schemaVersion/action，无租户身份参数；仅返回 contactEmail:"zzj5635@163.com",contactPhone:null；匿名/未绑定可读，禁止返回内部设置 |

个人资料保存必须CAS；加载失败不能保存全空覆盖。customer管理动作仍只能改其服务资料。登录账号的 verifiedPhone 与联系手机完全独立。

统一显示名来自 tenant_settings.tenantDisplayName。服务端可兼容读取旧开通事务中实际保存的名称字段和已确认的服务器名称映射，但不回退tenantId；不存在返回null。名称写入仅原admin代理管理权限，finance和个人资料不能写。新开通写规范字段；旧补齐需要干跑与授权，不在getContext读时迁移。

agentCode 真实码接口原权限保持；新增明确 refresh 展示行为复用取码接口，不能把刷新等同变更 publicCode。普通分享不用接口；专属推广仍原sales动作，不通过 publicInfo 泄露推广签名。

## API-L 账单更正与能力

### L1 类型、关联与权限

ledgerList.detail 沿既有 source=oil_record/ledger_entry + id + bookId，返回补充 recordRef:{source,id}、version、confirmed、allowedFields、capabilities、linkedMainRef|null。统一 view 金额为实收/欠款/券/消费/收入/支出分。

| 记录 | 待确认可改字段 | 已确认可更正字段 | 不可改 |
| --- | --- | --- | --- |
| 订单主记录 | paidAmountCents,debtAmountCents,actualLitres,actualPaymentMethods,occurredAt,remark,paperEvidence（纸券） | 同左，需关联欠款合法；电子面额只读 | 租户/客户/订单/账本来源/已核销电子券id及面额/申报原单位 |
| 普通手工账 | direction,category,amountCents,occurredAt,remark | 同左，保存即更正 | 租户/账本/source_type |
| 独立欠款账 | 通过已验证主单定位，否则明确关联待处理 | 通过主单更正 | 不独立伪造新客户或断链 |
| 回款账 | amountCents,occurredAt,remark及原允许收款方式 | 同左，须同步结清累计 | 欠款客户/来源关联/跨账本迁移 |
| 券附属支出 | 跳关联主单 | 跳关联主单；纸券可按重核改面额，电子不可 | 单改金额、删除、重核销、自动恢复券 |

manager(admin/finance)按租户/账本可修改或更正，不扩staff确认权。`capabilities.canCorrect` 是唯一更正入口；待确认账另保留 `canEditPending`/`canConfirm`。旧 `canCreateAmendment` 等字段只为旧客户端兼容并固定 false。前端显示按能力，后端每次再算。

### L2 动作与示例（ledgerList，写均带context、schema2、clientRequestId）

| action | 请求字段 | 成功 data |
| --- | --- | --- |
| correctRecord | bookId,recordRef,expectedVersion,patch,paperChecked? | recordRef,recordVersion,confirmed,changedFields,appliedAt；保存即修改原账 |
| updatePendingV2 | bookId,recordRef,expectedVersion,patch | 旧兼容入口；新客户端不再调用 |
| createAmendment / updateAmendment / confirmAmendment / withdrawAmendment | 旧字段 | 历史兼容；新客户端、详情、导出均不展示或调用 |
| userList.recordDetailV2 | recordId | 按ID返回核对所需主单/券/照片/版本/能力，不从pending列表查 |
| oilRequest.detailV2 | orderId | 订单原单位、recordRef|null、金额拆分及按状态能力；权限沿既有对象范围 |

更正示例（原700元订单，原版本4）：

~~~json
{"action":"correctRecord","schemaVersion":2,"contextToken":"opaque","bookId":"work:test-v21","recordRef":{"source":"oil_record","id":"r700"},"expectedVersion":4,"patch":{"paidAmountCents":55000},"paperChecked":false,"clientRequestId":"amend-r700-save-0001"}
~~~

~~~json
{"code":0,"data":{"contractRevision":"2.1","recordRef":{"source":"oil_record","id":"r700"},"recordVersion":5,"confirmed":true,"changedFields":["paidAmountCents","debtAmountCents"],"appliedAt":1760000000000}}
~~~

`patch` 非空且仅含该类型 `allowedFields`；更正原因由服务端固定为“立即更正”，不接受客户端自由文本。记录已被其他写入改变则 `AMENDMENT_STALE`，不自动把新旧 patch 叠加。纸券证据或面额实际变化时必须 `paperChecked:true`，前端只显示一次不以持久草稿承载的重核确认；其他字段更正不再二次确认。

### L3 存储、原子性、导出

历史 `ledger_amendments` 行保留作迁移证据，状态 `draft` 的旧草稿不再出现在详情或导出，由后续即时更正命中时标为 `superseded`，绝不自动应用。`ledger_revisions` 是不可变主审计：每次金融写入保存前后快照、操作账号、显示名、角色、时间、动作和幂等键；访问限同租户 manager。

一次 `correctRecord` 原子单元至少含：校验原版本 →主记录及可读修改记录 →当前可见账关联投影 →欠款结清累计 →券附属唯一行 →前后 revision →幂等结果 →原/新期间聚合失效标记。任一步失败全部未生效。统计重建可异步，但失效标记不能丢；不返回旧聚合伪装最新。禁止以多次 await 冒充事务。

电子券不在更正确认时再次redeem，不新增第二条coupon-expense:<recordId>，不重新开放已核销券。纸券面额改变必须现有照片/新照片可核验且paperChecked重新确认；照片所有权按原租户/上传者规则。不能自动识别同一纸券重复提交。

当前欠款按现行结清算法计算。更正原欠款若小于已归属回款，或更正回款导致负欠款/超额回款，拒绝 RELATED_DEBT_CONFLICT，只返回可见的待处理关联ID与差额，不自动退款、调账或删除。多笔回款均在同一客户/关联范围核对；并发回款与更正不能双扣。

旧 updateManual/updateLedgerMeta/updateRecord 等所有能改已确认金额/时间的入口不得绕过更正；确认单返回 CORRECTION_REQUIRED 并指向 `correctRecord`，未确认按同一即时路径兼容。

跨月更正同时失效旧、新月/年、客户贡献和排行；时间依recorded_at/occurredAt既有含义不混确认时间。新导出只读已确认与待确认原账，不再生成“待确认更正”分区；汇总仅生效账。文件已有的asOf快照永不被后续更正漂移：仅asOf过滤不能处理原地update，需不可变revision或导出时物化完整快照。必须证明翻页过程中更正仍读取同版本；原文件SHA不变，新文件金额0分误差。

延续B05-R1：export_jobs行expiresAt是24小时保留截止；响应downloadToken/tokenExpiresAt是15分钟访问截止；不得混用。响应兼容旧expiresAt含义依现行适配，新增测试把两个字段分开。

## API-X 索引、部署与审查出口

新增集合均仅服务端，不能为绕过客户端一致性检查写入utils/config。设备资格索引冻结语义：grantId为确定性文档定位键，tokenHash全体唯一、revokeSecretHash全体唯一（两个独立域的非空摘要，已撤销行仍保留），账号+status、transport+grant、status+firstUsedAt+activationDeadlineAt用于未激活清理。revokeSecretHash不是恢复查询后备；撤销先定位grantId再校验摘要。新增集合不得出现只有tokenHash没有revokeSecretHash的半行；若已存在此类行先阻塞迁移而非将deviceToken充作撤销秘密。历史 amendments 仍按租户+book+record+status 可读；新即时更正不依赖活动草稿唯一性。revisions租户+record+version唯一。users.accountId唯一索引必须单列旧缺字段/null兼容试验，未经实测不能推断支持稀疏/条件唯一。由B提交准确名称/字段/类型/旧缺字段风险，X登记并另行授权云创建；过期资格逻辑拒绝与软清理不使用会物理删行的TTL索引。

C01-S至少核对：可信微信上下文、持久在线秘密存储例外、退出断网outbox、恢复重放/丢响应/并发、短会话时限、securityVersion与authVersion分离、成员撤权与owner独立、参数保留字段、绑定原子性、敏感日志。发现阻断只出报告，由X改规格；C不改实现。旧AUTH、MIG、PAY、PLATFORM、COMPLIANCE和退券退款闸门继续有效。

S-10/N57：B01交自动扫描命令、范围、退出码及只含脱敏定位的输出，覆盖日志、报告、持久夹具及新grant/outbox路径；发现密码、验证码、deviceToken、revokeSecret、短token、原始openid、真实手机号泄露数必须0。运行内存生成测试秘密并验证故意泄露样本可被扫描器检出；故意泄露样本只在内存，不写交付文件。关键字本身不是秘密值，不能删掉字段名让扫描假绿。已产出截图需单列OCR/人工隐私复核，不能把文本扫描说成像素检查；B01无截图则注明不适用。实际云/设备层未测继续列未验证。

## API-R6 客户兼容行、账单附件与用油提醒

### R6.1 客户读取与批量动作

`userList.customersV2/customerDetailV2/list` 先按 `tenant_id + _openid` 归并兼容客户行。参考油价取最新有效值，写入时传播到同 openid 全部兼容行；当前欠款为同 openid 全部有效欠款合计减该客户结清合计，最低为0，不回写历史订单原始欠款。

`customerDetailV2.recentActivity` 合并已完成用油记录与结清记录，按时间倒序；只返回当前客户本人、当前门店/代理范围内的字段，不含 openid、手机号或内部账号标识。门店老板显示来自真实 owner entitlement 的账号称呼，不用门店名称冒充。

`userList.bulkCustomerAction` 支持：

| 动作 | 请求 | 权限 |
| --- | --- | --- |
| 设置参考油价 | `action=setReferenceOilPrice`、`customerIds`、`referenceOilPriceFenPerLitre` 0..1000000整数、`clientRequestId` | admin/finance |
| 停用 | `action=setActive`、`customerIds`、`isActive=false`、`clientRequestId` | 仅admin |

批量写必须保持幂等，并在同一事务内同步兼容客户行、成员状态（停用）、参考价与审计。财务停用必须返回`FORBIDDEN`且零写。

### R6.2 账单用途与备注图片

`ledgerList.detail` 的 `allowedFields` 允许订单账修改 `categoryKey/categoryText/remark/remarkFileIds`；`source_type`、订单、客户、租户、账本和券关联保持只读。10个快捷用途为：运输、进货、加油、损耗、报销、差旅、灶具、押金、油桶、其他；“其他”可带1..20码点自定义用途。

`remarkFileIds` 最多5项，每项必须为 `cloud://`；伪外链、非字符串或超过5项返回`INVALID_PARAM`且零写。保存仅更新原账、修改记录和统计失效，不改订单金额、欠款或`source_type`。

### R6.3 用油估算与提醒

有效订单为已完成、已确认、未软删且有正加油量。最近5个有效订单估算：

- `capacityLitres = max(actualLitres of 5)`
- `dailyLitres = sum(actualLitres[2..5]) / days(firstOrder -> fifthOrder)`
- `remainLitres = capacityLitres - dailyLitres × days(fifthOrder -> now)`
- `remainPercent = clamp(round(remainLitres / capacityLitres × 100), 0..100)`

少于5单、时间跨度不足以计算日均、或有效容量不大于0时返回明确的不可估算状态，不伪造百分比。后台更正实际升数后，同一原始订单重新参与估算。

`oilRecord.list` 返回 `oilEstimate:{eligible,remainPercent,averageDailyLitres,referenceOnly,...}` 与 `oilReminder:{promptReached,enabled,templateConfigured,templateId,authorizationState,...}`。第5个有效订单后的第14个上海自然日才提示；用户必须主动点击，前端才调用`wx.requestSubscribeMessage`。

`oilRecord.updateOilReminder` 只写服务端 `oil_reminder_profiles`，不接受客户端指定openid/tenantId。`oilReminder`为定时函数，每日09:00扫描`enabled=true`且未删除的profile；同一`latestOrderId`只发送一次。模板变量固定为`thing1/number2/thing3`，`OIL_REMINDER_TEMPLATE_ID`缺失时失败关闭，不发消息。

### R6.4 展示与偏好

- 主题偏好二态：`light/dark`，由“我的”页单一夜间开关写入；历史`system`值读取时回落`light`，不再监听`wx.onThemeChange`，只换颜色不重建页面。
- 老板分享路径：公开码有效时为`/pages/index/index?c=<publicAgentCode>`；其他角色保持裸路径。分享本身不自动绑定，接收方仍需主动确认。
- 客户排行详情`data-can-open` 兼容布尔`true`和字符串`"true"`；只有合法`customerId`可导航。

## API-R8 订单状态、完成单冲账与提醒批处理（2026-11-28）

### R8.1 `oilRequest.updateStatus`

V2请求新增必填`expectedVersion`。V2禁止`accepted → done`，完成必须走`oilRecord.completeV2`；旧无schema路径的直接完成兼容保留。所有路径的`done → terminated`固定返回`CORRECTION_REQUIRED`，不得只改状态。事务内重读订单、版本、状态和`request_keys`；不同请求键并发状态变更只能一个成功，同键异载荷返回`IDEMPOTENCY_CONFLICT`。

`oilRequest.detailV2.capabilities`继续以`pending/accepted`的`canTerminate`表示普通终止，并新增`canVoidCompleted`表示完成单冲账入口。

### R8.2 `oilRecord.voidCompletedV2`

请求：`orderId,expectedOrderVersion,expectedRecordVersion,note,clientRequestId`。仅admin/finance，订单必须同租户且为`done`。同一事务完成：

- 订单写`terminated`、版本+1和状态日志；
- 唯一关联主账单与券附属账软删除，保留原金额、确认状态和审计；
- 未过期电子券恢复`available`、过期恢复`expired`，纸券不恢复；
- 主账单退出消费、实收、欠款和统计，写revision/期间失效；
- 幂等结果同事务提交。

已有欠款结清累计、多主账单、版本不符、跨租户或券关联冲突时拒绝且零写。接口不执行真实现金/微信退款。成功返回`orderStatus,orderVersion,recordId,recordVersion,accountingVoided,couponState,voidedAt`。

### R8.3 油量提醒

提醒档案新增内部`attemptedOrderId/attemptedAt/attemptOutcome`。每次发送前先在事务中领取；同一订单领取后，并发或崩溃恢复均不再重发，采用at-most-once。模板未配置时不领取。

`oilReminder`使用`oilrem_run_state_v1`单实例租约、100条keyset分页和15秒软截止；定时器为`0 */10 9 * * * *`，09:00—09:50续跑直到当天扫描完成。扫描不得使用固定`limit(1000)`静默截断。
