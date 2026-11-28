# R5 实施任务

## 目标

完成手机号快捷、短信、微信安全关联登录；移除新前端密码入口；支持身份选择后暂不填写资料；把代理绑定、老板开通和资料补齐串成服务端状态机；接入失败关闭的真实短信适配和 0.1 元支付测试接口。

## 写集

- `components/login-sheet/*`
- `pages/account/*`
- `pages/common/profile/*`
- `pages/user/request/*`
- `pages/user/home/*`
- `utils/account-entry.js`
- `utils/cloud.js`
- `utils/session-state.js`
- `cloudfunctions/authAccount/*`
- `cloudfunctions/agentCode/index.js`
- `cloudfunctions/activationService/index.js`
- `cloudfunctions/tenantSettings/index.js`
- `cloudfunctions/oilRequest/index.js`
- `cloudfunctions/oilRecord/index.js`
- `cloudfunctions/paymentService/*`
- `cloudfunctions/paymentCallback/*`
- `tools/local-test/jade-v2-1/*`
- `tools/local-test/run-migration-pages.js`
- `tools/local-test/run-pages.js`
- `docs/ui-redesign/v2.1/r5/*`
- `docs/76-todo.md`
- `docs/80-verification.md`

## 禁止

- 不修改 `miniprogram-7`。
- 不创建或保留后台硬授权入口。
- 不以 mock 支付或未配置短信冒充真实成功。
- 不在未取得商户号、短信配置和真机证据时宣称真实云、真实扣款或真机通过。
