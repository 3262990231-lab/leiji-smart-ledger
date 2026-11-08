# AF-20261025 接口与状态约定

本文件是本轮任务规格，不声明接口已实现。现有响应封装和错误协议保持；下列JSON只描述`data`内部或明确请求字段。C01/C02为拟新增读字段，C09为拟新增公开读取动作，其余为既有契约的调用约束。B01/A01等实施前由X核对本轮范围；资源相关C09/C10/C11由X01补齐来源与版本后定稿。不得修改原已签认证契约来消除差异。

现有V2调用均保留`schemaVersion:2`；业务动作保留合法contextToken；请求编号和SDK注入的既有元数据按原协议处理。简写函数参数只列业务字段，不表示可以省略V2信封。

## C01 客户编辑使用真实原值，未改不写

现有`userList.customerDetailV2({customerId,contextToken})`保持`profile/internalCode/assignedSalesId/version/capabilities`，新增：

```json
{"editableContact":{"shopAddress":"真实的shop_address，允许为空字符串"}}
```

同租户且既有`v2IsManager`为真的老板/财务才返回此对象；业务员仅能读本人对象且此字段为null，跨租户/越对象继续NOT_FOUND。只读不写入地址、不补`store_name`，不增加完整手机号返回。

A01的地址初值只取`editableContact.shopAddress`；新手机输入框初始空，原`phoneMasked`另作现有信息展示。界面不得把掩码、“未填手机号”或门店名当待保存原值。只有真实改变的字段进入`contactFields`；已有`nick_name/phone/shop_address`字段名及`internalCode/version/clientRequestId`保持。只改编号C001时：

```json
{"schemaVersion":2,"action":"updateCustomerV2","contextToken":"既有合法上下文","customerId":"隔离客户ID","internalCode":"C001","version":3,"clientRequestId":"本次唯一键"}
```

不附`contactFields.phone/shop_address`。显式清空地址提交`contactFields:{"shop_address":""}`；未输入新手机号省略phone。当前后端不支持空手机号更新，不能用空字符串清掉原号。电话变更与登录凭证无关。

## C02 本人偏好读取与版本恢复

`authAccount.getContext({contextToken})`增加`preferences`，仅来自已验证上下文的本人accounts：

```json
{"preferences":{"theme":"dark","version":2}}
```

合法theme为light/dark，version为正整数。仅当preferences整体不存在时按既有默认读时投影light/version1，不落库；已有畸形theme/version时返回`preferences:null`表示偏好不可用，保留合法的身份/业务上下文，不让坏偏好阻断R3自动进入。不得把畸形数据默认为version1，也不允许客户端指定其他accountId/tenantId。新增读取不改变现有身份、资格、expiry/CLOCK字段或刷新算法。

A02初始化使用该版本；null时允许本地显示默认主题但禁止偏好保存并提供重新读取。`updatePreferences`仍按真实version提交。VERSION_CONFLICT后读取新值供用户核对，再由用户主动保存；不得猜版本、自增重试或自动覆盖。读写并发按本次账号/身份/请求世代隔离。

## C03 员工分页与分配作业恢复

`employeesV2`每页`limit:50`，消费实际cursor直到结束；前端只选择`role=sales`、`isActive!==false`、`syncState=ready`且memberId非空的成员。旧影子记录、缺memberId、冲突和停用记录不伪造为可分配目标。

`assignSales`只接受现有`customerIds`或`selectionId`二选一，以及`salesMemberId/clientRequestId`和现有contextToken。不得用公开代理码或legacy userId充当salesMemberId。返回jobId/selectedCount；`userList.assignmentStatus({jobId,contextToken})`消费succeeded/failed/pending/itemsErrors。jobId是服务端不透明凭据，不解析伪造。

提交前固定本次请求键和载荷。临时保存最小待处理元数据：账号、租户、身份隔离键，clientRequestId、目标salesMemberId、范围/载荷摘要及恢复该同一请求所需的最小客户ID/selectionId，已有jobId、时间。禁止保存sessionToken/contextToken、手机号、验证码或客户姓名。若只有摘要而无法重构原载荷，不能声称可重试原请求。

重入先检查仍为同一账号/身份/租户，再查询已知job；10轮pending显示“处理中，可继续查询”，保留job并给手动继续查询。写响应丢失时不自动重放；用户手动重试必须用同键同载荷，服务端负责幂等。换账号/租户/身份不读取旧任务；JOB_INVALID/已完成时清理对应待处理项。已出现itemsErrors必须显示失败数及处理方向，不把部分成功写成全成功。

## C04 查询竞态、分页失败与生命周期

客户工具、业务员客户、私有备忘分别保存查询世代、规范化条件与分页cursor。更新搜索/筛选即增加世代；每个响应校验世代与现有身份票据，旧请求的成功、失败、finally都不能改新查询。离页/换身份同样使旧响应失效。

首屏loading/error/empty互斥；有旧行后的分页错误单独显示在列表末尾，保留cursor与旧行，重试不会重复追加；请求未结束时不能多次发同页。A搜索慢、B搜索快时B必须留在屏幕，不能仅因“身份没变”接收A。无权限不降级成暂无数据。

## C05 密码和验证码反馈

密码以Unicode码点计算12–64，保持现行密码字符规则；33个补充平面字符合法，6个不合法，输入上限须容纳64个补充平面字符。不能只改JS而留下原生maxlength截断。失败、关闭、切方式后按已签规则清秘密并丢弃旧响应。

验证码用途entry/login/recover/bindPhone沿现有动作配置，不复用跨用途/手机号挑战。发送成功才显示发送成功；按返回retryAfterSeconds建立截止时间，前后台切换按剩余时间重算，不能以重进页面绕过服务端频控。SERVICE_UNAVAILABLE明确暂不可发送；恢复入口不自动再发验证码。

## C06 资料与绑定错误的产品状态

个人、门店、代理分别管理loaded/loading/error/conflict；代理失败不能抹掉已经加载的个人资料。VERSION_CONFLICT禁用相应保存，并给中文字段的本地/远端对照和“重新读取资料”动作；读取不会自动保存。

绑定展示区明确区分“代理码已识别”和“绑定未完成”。网络失败可手动重新核对；过期要求新码；NOT_FOUND在没有真实根因前使用“暂时无法完成绑定，请重新核对代理码或联系代理”，不得断言“此代理不存在”。未知错误可显示安全的请求编号，不能展示原始栈或秘密。代理资料读取失败显示“代理资料暂时无法加载”，保留本区读取重试和不可保存态。待真实原因确定后再细化文案。

解析只读、绑定只在主动确认后写入；失败恢复不得自动重放bindV2/save。错误后旧解析名称可作为“上次识别结果”展示但不能冒充绑定完成；只有对当前输入有效且无阻断错误的解析状态才允许确认。

## C07 角色、入口、空态和纸券

中文抬头按真实上下文：owner老板；user+finance财务；user+staff工作人员；user+sales业务员；client客户。保留五岗位既定底部导航4/2/2/4/4和原有对象权限；业务员能读分配客户不等于能管理角色，财务canUpdate客户不等于能改角色/代理。页面按钮和处理器均按已有能力约束，云鉴权保持最终决定。

staff/sales的“我的”入口准确放在记录页代理码之后、搜索之前，按R3入口审计F01–F16逐事件核目标、返回和错误；不是只写一个未挂载的方法。最近记录[]为空态，未授权显示不可查看，错误可重试。纸券缩略图提供点击原图预览和多图当前位置；只用当前记录已授权文件，不枚举云存储，不因裁切缩略图丢失完整票据入口。

## C08 全筛选分配快照

既有`createCustomerSelection`请求字段为query/sort/filter/period/include/exclude，返回selectionId/count/expiresAt；expiresAt按现有接口ISO时间串显示，不混用毫秒。快照执行时二次校验对象范围，SELECTION_STALE/EXPIRED需重新确认范围，不能悄悄回退为当前页或前200条。

A05接“选择全部筛选结果”，显示服务端count；手动include/exclude跨页保留且有明确计数。分配仍在customerIds与selectionId之间二选一。后端分块200是处理单位，不是业务总量上限；不能把前端200上限包装成“已支持全部”。本地51/201条验证不证明真实大租户容量，真实容量限额另列证据。发券已有全筛选契约保持，本包不借客户分配任务重写券后端。

## C09 正式政策公开读面（新增候选）

新增`authAccount.getRegistrationPolicy`；客户端请求`{schemaVersion:2,action:"getRegistrationPolicy"}`，除原协议公共信封/SDK注入元数据外无业务参数，不要求已登录，不接受accountId/tenantId/role/appId/env/contextToken/sessionToken等额外字段。`utils/cloud`在AUTH_DIRECT和浏览态允许列表中只加入此准确公开动作，保留其他门槛；未登录/基础账号/待绑定/业务上下文均可读，不能放宽所有authAccount调用。

返回沿现行云函数envelope，data固定：

```json
{"contractRevision":"2.1-r4-af1","available":true,"terms":{"version":"正式版本","text":"正式服务条款正文"},"privacy":{"version":"正式版本","text":"正式隐私正文"}}
```

正文或版本任一缺失/无效，成功读取配置的data返回`available:false, terms:null, privacy:null`；真实读取异常走现有失败封装。只能取与entry-auth建号校验同一配置来源的R4_TERMS_VERSION/TEXT与R4_PRIVACY_VERSION/TEXT，不能前端硬编码另一本。公开读不创建账号、不签发会话、不发验证码、不改变频控，不返回来源AppID/环境/供应商/密钥/内部模板。X01冻结正式正文与版本SHA后实施；正文内容是否合适由需求方/责任方确认，任务书不代拟为已批准的法律文本。

## C10 真实短信发送器（待X01资源定稿）

现有消费签名为`await smsSender(phone, code, purpose)`。`loadSender()`返回该异步函数或null；只有供应商明确接受本次短信且响应字段验证通过才resolve，拒绝、缺字段、超时或未知结果一律reject。HTTP 200不等于短信发送成功；“接受发送”也不等于手机已送达。错误不得带回完整手机号、验证码、密钥或原始供应商响应。

保持现有sendCode的先预留挑战/频控/请求键→发送→落结果顺序。reject使该挑战不可用并沿现有SERVICE_UNAVAILABLE收口；同键重试不二次发送；未知超时不能当成功、不自动换键。保留现有来源绑定、5分钟挑战、次数限制、用途隔离、事务与消费规则。

当前模块识别tencent/mock但真实loadSender恒null，不得因测试注入可运行就宣称实现。X01需确定供应商、SDK精确版本、签名/各用途模板及参数顺序、区域、超时、成功/失败字段；如果单一SMS_TEMPLATE_LOGIN不能覆盖各用途，先明确配置映射再实现。既有密钥配置仅云端环境变量，任务资料只写配置键/是否齐备；不存密钥值、不自动安装未知依赖或购买服务。真实测试发送是单独操作范围，不包含在本轮任务书制作授权中。

## C11 真实阅读同意与旧账号兼容

同意默认未选，与已加载的terms.version/privacy.version绑定；正文加载失败不能视为同意。正文可读、可返回；关闭浮窗或服务版本变化应清掉过期同意。用户主动勾选后，微信/短信entry请求才附：

```json
{"registrationConsent":{"termsVersion":"已展示且用户同意的版本","privacyVersion":"已展示且用户同意的版本"}}
```

仅两键，不添加accepted、客户端时间、正文或身份权限。passwordLogin不夹带该字段。已有账号按现有服务端规则可登录，前端不能强制所有登录先同意而破坏已签行为；新账号CONSENT_REQUIRED后引导阅读同意并再次主动操作，不自动重发认证/注册或复用已清验证码。是否新号由服务端决定，不新增泄露手机号注册状态的探测接口。

新增政策读取和发送适配若保持上述既有认证语义，按本轮C01核新增范围；若实际改变认证/信任边界，X记录具体差异与新SHA，再安排必要的独立定向审查。不得笼统重开历史已接收R4审查，也不得用旧签名覆盖新语义。
