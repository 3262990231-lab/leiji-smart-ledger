# R5 认证与开通接口契约

版本：`2.1-r5`；入口修订：`ae-20261108-v1`。

## authAccount.getRegistrationOptions

返回条款配置和 `methods.wechatPhone`、`methods.phoneCode`、`methods.wechat`。新前端不要求用户名和密码；旧字段仅供历史后端兼容。

## authAccount.loginOrRegister

公共字段：`schemaVersion:2`、`action`、`method`、`clientRequestId`、可选 `registrationConsent`、`entryRevision`。

- `method="wechatPhone"`：必须提供一次性 `phoneToken`。
- `method="phoneCode"`：提供 `phoneE164`、`challengeId`、`code`。
- `method="wechat"`：只使用可信 `getWXContext()`，不接受前端 OpenID。

服务端同时解析当前微信凭证和已验证手机凭证：

- 两者属于同一账号：登录。
- 仅一个凭证已有账号：将未占用的另一凭证安全关联到该账号。
- 两个凭证属于不同账号：`ACCOUNT_LINK_CONFLICT`，零合并。
- 两者均无账号：在单个事务创建基础账号；基础账号立即具备身份选择资格，不再进入用户名密码注册。

## authAccount.selectEntryIdentity

请求增加 `profileMode:"fill"|"defer"`。同一次事务保存首次身份及资料模式；`defer` 记录 `profileDeferredAt` 并允许下一步进入 `bindAgent` 或 `activateOwner`。

## authAccount.getOnboarding

在 R4 响应上新增：

- `profileReady:boolean`
- `profileDeferred:boolean`
- `missingFields:string[]`

完成状态只从服务端完成时间、资料字段和合法历史资格计算。

## 业务资料闸门

资料待完善客户允许进入受限业务页面，但 `oilRequest.createV2`、`oilRecord.add` 等业务写入返回 `PROFILE_REQUIRED`。客户端据此跳转 `/pages/common/profile/profile?required=1`。

## 支付测试

- `paymentService.createOwnerTestOrder({sessionToken,clientRequestId})`：固定 10 分；不接受金额、商户号、OpenID。
- `paymentService.queryTestOrder({sessionToken,orderId})`：主动查单。
- `paymentCallback`：按订单号、金额、OpenID、支付状态幂等核验。
- 支付成功不写 `owner_entitlements`；老板资格仍只由有效激活码事务创建。

## 错误

新增 `ACCOUNT_LINK_CONFLICT`、`PROFILE_REQUIRED`、`PAYMENT_NOT_ENABLED`。日志不得包含手机号、OpenID、令牌、验证码或支付密钥。
