# R6 代理码套餐、自动发码与成员额度任务书

日期：2026-11-16

## 目标

- 老板首次选择身份后自助建立独立代理，不再要求一次性开通码。
- 服务端自动生成唯一、稳定 6 位代理码。
- 免费版上限 10 个有效成员；客户、员工、业务员、财务共用一个名额池。
- 客户绑定第 11 个成员时返回 `AGENT_MEMBER_LIMIT_REACHED`，页面显示黄色提示。
- 代理码页显示等级、已用/上限和升级入口；套餐页先展示尊贵 50 元/30 天/100 人与至尊 100 元/30 天/1000 人。
- 真实会员收费本轮关闭；旧 0.1 元测试支付不产生会员资格。

## 接口冻结

### activationService.bootstrapOwner

请求：`{schemaVersion:2, action:'bootstrapOwner', contextToken, clientRequestId}`

响应：`{tenantId, entitlement:{state:'active'}, publicCode, planCode:'free', memberLimit:10, activeMemberCount:0, workBookId, nextIdentity:'owner'}`

要求：

- 只接受有效基础账号 context，且账号已选老板并完成或暂缓老板资料。
- 单事务创建 owner entitlement、tenant settings、工作账本、免费订阅和代理码。
- 同一 `clientRequestId` 幂等；账号已有有效 owner entitlement 时返回其现有结果。
- 公开码只由服务端 `crypto` 生成，升级、续费、到期均不换码。

### agentCode.planStatus

请求：`{schemaVersion:2, action:'planStatus', contextToken}`

响应：代理码视图、`planCode`、`planName`、`memberLimit`、`activeMemberCount`、`remaining`、`periodEndAt`、`upgradeAvailable:false`。

仅 owner/admin 可读。

### agentCode.bindV2

在现有事务中增加：

- 读 `tenant_subscriptions/{tenantId}`；
- 校验当前有效限额；
- 成功创建成员时同事务将 `activeMemberCount+1`；
- 超限返回 `AGENT_MEMBER_LIMIT_REACHED`，零业务写。

老租户无订阅行时返回 `AGENT_SUBSCRIPTION_REQUIRED`，不得静默按 0 人计算。

### userList 成员恢复/停用

- inactive/deleted → active：占一个额度并检查上限。
- active → inactive/deleted：释放一个额度。
- 仅调角色不改变额度。
- 重放同键不得重复增减。

## 前端入口

- 老板首次注册的入口引导在 `session-state.continueEntry` 内自动执行 bootstrap、切换 owner、进入代理码页。
- `/pages/account/activation/activation` 保留作历史兼容，不再作为新老板主流程；若被深链进入，只显示自动初始化或重定向。
- 代理码页新增等级卡和“升级会员”入口。
- 新页面 `/pages/admin/agent-plan/agent-plan` 展示两种付费会员；本轮按钮显示“暂不可购买”。
- 绑定页对 `AGENT_MEMBER_LIMIT_REACHED` 使用黄色提示，不用红色错误和系统 toast。

## 数据

- `tenant_subscriptions`：`planCode, status, memberLimit, activeMemberCount, usageVersion, periodStartAt, periodEndAt, version, updatedAt`。
- 免费版 `planCode='free'`, `memberLimit=10`, `status='active'`, `periodEndAt=null`。
- `agent_codes` 继续使用 `tenant_id, code, active, expires_at`，新增 `generatedAt, generationSource='bootstrap'`。

## 准确写集

- `cloudfunctions/activationService/index.js`
- `cloudfunctions/activationService/lib/redeem.js`
- `cloudfunctions/agentCode/index.js`
- `cloudfunctions/agentCode/lib/migration-gate.js`
- `cloudfunctions/userList/index.js`
- `cloudfunctions/userList/lib/member-write.js`
- `utils/session-state.js`
- `utils/config.js`
- `pages/admin/agent-code/agent-code.js`
- `pages/admin/agent-code/agent-code.wxml`
- `pages/admin/agent-code/agent-code.wxss`
- `pages/admin/agent-plan/agent-plan.js`
- `pages/admin/agent-plan/agent-plan.wxml`
- `pages/admin/agent-plan/agent-plan.wxss`
- `pages/admin/agent-plan/agent-plan.json`
- `pages/account/bind/bind.js`
- `pages/account/bind/bind.wxml`
- `pages/account/bind/bind.wxss`
- `pages/account/activation/activation.js`
- `pages/account/activation/activation.wxml`
- `app.json`
- `tools/local-test/jade-v2-1/run-r6-agent-plan.js`
- `tools/local-test/jade-v2-1/run-r5-entry.js`
- `tools/local-test/jade-v2-1/run-r4-entry-pages.js`
- `tools/local-test/jade-v2-1/run-r4-onboarding.js`
- `tools/local-test/jade-v2-1/run-membership-sync.js`
- `tools/local-test/jade-v2-1/run-r4-profile-pages.js`
- `tools/local-test/jade-v2-1/run-r4-profile-backend.js`
- `tools/local-test/jade-v2-1/run-account-lifecycle.js`
- `tools/local-test/audit-fix-20261025/run-owner-binding.js`
- `tools/local-test/jade-v2/run-auth-pages.js`
- `tools/local-test/jade-v2-1/run-account-management-pages.js`
- `tools/local-test/run-pages.js`
- `tools/local-test/audit-fix-20261025/run-a04.js`
- `tools/local-test/jade-v2/run-settings-pages.js`
- `tools/probe-collections.js`
- `tools/local-test/run-probe.js`
- `docs/76-todo.md`
- `docs/80-verification.md`
- `output/account-entry-20261029/R6-20261116/**`

## 验收

- 老板 defer/fill 两条首次注册路径均自动建立免费代理并进入代理码页。
- 码格式、唯一、同请求幂等、重复调用不重复建租户。
- 免费版第 10 个成员成功，第 11 个被拒；并发下不超 10。
- 停止成员释放额度，恢复成员占额；角色变化不重复占额。
- 升级不换码；旧开通码页无新主流程入口。
- 双 PowerShell 自检不新增 FAIL；全部相关 runner 通过。
- `activationService`、`agentCode`、`userList` 部署后回读源文件 MATCH；未取得的真机证据写 `NOT_RUN`。

## 边界

- 本轮不启用真实会员购买、自动续费、退款或 iOS 虚拟支付。
- 不做独立 C 审时明确写“本轮无独立审查”。
- 不提交 Git、不发布正式版、不删除旧数据。
