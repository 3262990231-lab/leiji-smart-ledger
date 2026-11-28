# 手机号唯一凭证、验证换绑与虚拟客户

日期：2026-11-17

状态：`IMPLEMENTED_DEPLOYED_PREVIEW_READY_SEED_AUTH_REQUIRED`

## 用户请求

- 不再使用密码，账号安全入口删除。
- 用户名为注册手机号，手机号是唯一登录凭证。
- 个人资料页可修改个人称呼和手机号。
- 手机号修改必须验证，不能自由填写或选填。
- 删除并隐藏迁移账号映射入口。
- 创建 10 个随机虚拟客户，用于排序和代金券测试。

## 实施边界

- 登录产品入口只保留官方手机号快捷验证与既有验证码手机号入口。
- 微信 OpenID 只作为可信云调用来源和会话传输绑定，不再单独创建或认证账号。
- 旧密码/用户名/微信独立登录代码保留为不可达兼容面，不新增使用路径。
- 账号安全、密码找回、迁移映射页面保留文件作审计，但从 `app.json`、注册表和菜单移除。
- 虚拟客户只写固定批次的 `users` 测试行，不创建登录账号、凭证、订单、流水、券或会员。
- 不提交 Git、不发布正式版。

## 验收

- 登录浮层不再出现“微信一键登录/微信授权”。
- 首次资料页不提供自由手机号输入。
- 个人资料页手机号为只读展示；换号按钮是 `open-type="getPhoneNumber"`。
- 换号服务端校验 code、国家区号、watermark AppID 和号码唯一性；成功后撤销旧凭证、旧会话与设备恢复。
- 账号安全、密码找回、迁移映射没有可达路由或菜单入口。
- 10 个虚拟客户固定 ID、当前老板租户、不同名称与注册时间；重复执行零新增。

## 当前证据

- 本地：应用、云函数、入口与页面共 13 套本轮相关测试全绿；双 PowerShell 自检 `FAIL=0 WARN=2`。
- 云端：`authAccount` 与 `userList` 已部署，执行源回下载 30/30 `MATCH`，均为 `Active/Nodejs16.13/3s`。
- 预览：官方编译包 `1,125,552B`，二维码 46,793B/470×470/SHA256 `BDC8E5AB8F3AEB253F4013FF413F965D042138B741ECD5C77050D17880D101EB`。
- 待认证：模拟器当前无会话/contextToken，真实虚拟客户批次尚未写入；需老板手机号登录后运行 `tools/seed-virtual-customers-20261117.ps1 -Execute`。
- 未执行：真机、独立 C、Git 提交和正式发布。

## 2026-11-22 实机绑定修复

- 修复 `ensureContext({force:true})` 对旧计时缓存的错误阻断，以及绑定页对合法 context token 轮换的误判。
- 新增 `OB-16a`：页面打开后轮换 context，提交前必须先重核并绑定一次。
- 回归：绑定 `41/0`、时钟 `105/0`、入口页 `10/0`、用户页 `112/0`、资料页 `66/0`、onboarding `10/0`、标准页 `201/0`。
- 新预览：preview.jpg（本地未公开证据：`output/account-phone-only-20261117/preview-20261121-bindfix-final/preview.jpg`），包 `1,127,446B`，二维码 SHA256 `1629EDF826E9ED6608AC4F543CC6BDF5133394721F9B5509968AA3BCD2BF68A8`。
- 真机绑定、Android/iPhone、独立 C、云端写入和正式发布仍为 `NOT_RUN`。

## 2026-11-22 绑后业务请求上下文修复

- 修复加油页、券页和首页券数量使用空/旧 `contextToken` 或缺少 V2 信封的问题；V2 请求统一取当前会话 token。
- 保留只读请求在明确 `CONTEXT_EXPIRED/UNAUTHORIZED` 后单飞刷新并重发一次；写请求与未知结果不自动重放。
- 按官方文档和成熟开源实现核对刷新/重试模式，见 参考简报（本地未公开证据：`output/account-phone-only-20261117/research/reference-brief.md`）。
- 回归：绑定 `41/0`、券页 `20/0`（含 9999 元输入）、时钟 `106/0`、标准页 `201/0`、用户页 `112/0`、资料页 `66/0`、onboarding `10/0`、账号生命周期 `17/0`；合计 `573/0`；双 PowerShell `FAIL=0 WARN=2`。
- 最新预览：preview.jpg（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-context-fix/preview.jpg`），包 `1,127,422B`，二维码 `46,595B/470×470`，SHA256 `EE29E931AC96D84716CD34420C864737C6CDDADC33901777CA8DF48AC1480B78`。
- 真机业务流、云端写入、Android/iPhone、独立 C、Git 和正式发布仍为 `NOT_RUN`。

## 2026-11-22 第二轮：V2 信封兜底与无券文案

- 线上 `coupon` 5/5、`oilRequest` 4/4 源文件与本地 MATCH；测试账号客户桥接、会员关系和有效 user context 均存在，但 `request_keys` 没有 `oilRequest.createV2`。
- 修复统一传输层：点名 V2 动作自动补 `schemaVersion:2`，有短会话时注入当前非空 token；无 token 时停止发送。
- 首页无券显示“无”；选券页显示“可用券：无”；钱包空态显示“无”。
- 回归合计 `573/0`；双 PowerShell `FAIL=0 WARN=2`。
- 最终预览：preview.jpg（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-v2-envelope-final/preview.jpg`），包 `1,128,170B`，二维码 `47,261B/470×470`，SHA256 `9B38F2106241E87BE17021EDF5BEC7F7AA4CA907F4231F0A8DFF614FC06002E0`。
- 真机业务流、云端写入、Android/iPhone、独立 C、Git 和正式发布仍为 `NOT_RUN`。

## 2026-11-22 第三轮：微信传输字段白名单

- 真因：云端 V2 字段校验未忽略微信注入的 `userInfo/tcbContext`，真机请求在进入业务事务前返回 `INVALID_PARAM`；本地 mock 没有这两个字段，故此前未复现。
- 修复 `coupon`、`oilRequest`、`oilRecord`、`staffNote`、`ledgerExport`；仅忽略这两个微信传输对象，不放松客户端身份和未知字段校验。
- 专项 `run-transport-allowlist`：`5/0`；核心用例 `42/0`；功能用例 `25/0`。
- 部署与回读：五个函数均成功、`Active/Nodejs16.13/3s`，源回下载 `26/26 MATCH`。
- 真云只读探针：注入 `userInfo/tcbContext` 后，`coupon.listMine` 与 `oilRequest.createV2` 均返回 `CONTEXT_EXPIRED`；伪造 `role=admin` 仍 `INVALID_PARAM`。
- 状态：`DEPLOYED_ACTIVE_READBACK_MATCH_REAL_PROBE_PASS_PENDING_DEVICE`。
- 部署后预览：preview.jpg（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-transport-deploy/preview.jpg`），包 `1,128,170B`，二维码 `46,850B/470×470`，SHA256 `3CBB2CB4FC83B3EC5B8E567A32D1A63634A54A351FDDC9D9A5FC639E7CA566BF`。

## 2026-11-22 自动续登录冷启动回载

- 真云显示 `10:38:20/21` 已成功 resumeDevice + refreshContext，grant 保持 active；不是设备凭证失效。
- 修复 `watchPage`：冷启动空身份恢复为有效身份时自动清理并回载，不再提示手动重新进入；真实身份范围变化仍重置页面。
- 首页、进展、加油、券、申报详情、个人资料、设置和角色/管理页已接入 `onSessionReady` 回载。
- 回归合计 `574/0`，设置页另 `12/0`。
- 新预览：preview.jpg（本地未公开证据：`output/account-phone-only-20261117/preview-20261122-auto-resume/preview.jpg`），包 `1,131,099B`，二维码 `47,739B/470×470`，SHA256 `6720AE705327CEF5C7E0DC9A35C96255DDB8B604F91D33F273DCBD4DD9A50707`。
- Android/iPhone 长空闲冷启动、独立 C、Git 和正式发布仍为 `NOT_RUN`。

完整报告见 output/account-phone-only-20261117/report.md（本地未公开证据：`output/account-phone-only-20261117/report.md`）。
