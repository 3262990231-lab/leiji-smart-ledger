# 账号全量重置任务书

日期：2026-11-16

状态：`RESET_DEPLOYED_DOWNLOAD_MATCH_PREVIEW_PENDING_USER`

## 用户指令

> 清空目前账号信息，全部重新注册。旧数据只备份，先不管不考虑迁入

本指令覆盖此前“迁移旧业务、逐个映射旧客户、保留旧账号”的路线，也覆盖 R6 任务书中“不删除旧数据”的历史边界。

## 目标环境

- AppID：`wx18411c8100c8cf95`
- 云环境：`cloud1-d0g54l5o1508c879f`
- 工作目录：`C:\Users\180423\WeChatProjects\miniprogram-9`

## 本轮要做

1. 只读盘点目标环境全部已知集合和行数。
2. 将目标环境当前数据完整导出到本地 `output/account-reset-20261116/`，生成逐文件字节数、SHA256 和总清单。
3. 在备份完成后，按项目硬规则软删除账号、认证、租户资格、旧迁移记录和旧业务数据；不物理删除文档、不删除集合、不改索引。
4. `account_credentials` 的软删除记录增加本轮一次性重用标记，使同一微信/手机号可在新认证中创建全新账号；旧账号仍保留为 `deleted:true`。
5. 关闭已经废弃的迁移只读行为，使新账号可以正常选择身份、创建代理并写入业务。
6. 运行相关本地用例和双 PowerShell 自检。
7. 部署本轮变更云函数并回下载逐字节比较。
8. 生成最新微信预览码，交需求方重新走注册、选择身份和老板开通；真机与云端新账号写入另按实际结果记录。
9. 将旧迁移管理入口固定为失败关闭。

## 准确写集

- `tasks/account-reset-20261116.md`
- `output/account-reset-20261116/**`
- `cloudfunctions/authAccount/lib/entry-auth.js`
- `cloudfunctions/*/lib/migration-gate.js`
- `cloudfunctions/migrationAdmin/index.js`
- `tools/local-test/jade-v2-1/run-r4-entry-auth.js`
- `tools/local-test/run-migration-gate.js`
- `docs/76-todo.md`
- `docs/80-verification.md`
- `docs/99-migration-20261108.md`

## 禁止

- 不物理删除集合或文档。
- 不迁入、恢复或重新映射旧业务数据。
- 不修改无关页面、权限算法、生产支付开关、短信供应商配置或真机验收记录。
- 不自动提交 Git、发布正式版或把预览码当正式发布。
- 不把本地 mock、部署 MATCH 或预览生成写成真机/真实业务通过。

## 验收

- 备份清单存在，所有目标集合均有读取状态、行数、文件 SHA256；备份完成前不得执行清空。
- 账号、认证、租户资格、旧迁移记录和业务集合现有文档均为 `deleted:true`；集合结构保留。
- 旧账号不能继续使用旧会话；同一微信/手机号重新认证时创建新 `accountId`，不复用旧资格或旧业务归属。
- `MIGRATION_READ_ONLY` 不再阻断新账号的正常业务写入。
- 相关用例 `FAIL=0`；双 PowerShell 自检不新增 FAIL。
- 所有变更云函数部署后回下载 MATCH。
- 新预览二维码生成后，由需求方重新注册；真实账号、Android/iPhone 和完整业务链以实际返回另行记录。
