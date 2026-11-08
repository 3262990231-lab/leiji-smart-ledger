# R2-B-A10a · 定向修复：停用账号不得登录

任务ID `R2-B-A10A-20261017`。性质：原 R2 任务书之外的缺陷闭合小包；**不改认证契约、不改接口结构、不涉云部署**。唯一实时状态见 [docs/76](../../../docs/76-todo.md)。

## 1. 背景与证据（X 已核）

- `node tools/local-test/run-cases.js` 当前 **PASS=40 / FAIL=0 / DEFECT=1**，唯一 DEFECT=`A-10a disabled user can still log in`（`ok=true, isRegistered=true`）。
- `cloudfunctions/login/index.js` 的 `action === 'login'` 分支（约 :255–300）只判 `!found` 与 `found.deleted === true`，**没有检查 `found.is_active === false`**，随后直接返回 `isRegistered:true`、`role`、`profile`、`attribution`。
- 该 action 仍是活入口：`pages/user/home/home.js:158`（归属刷新）与 `pages/workbench/workbench.js:83`（角色分发）都在调用。
- 停用按钮写的是 `users.is_active` 与 `tenant_memberships.isActive`（`cloudfunctions/userList/lib/member-write.js:79`），并撤销该成员设备资格（同文件 :89）；`pickStore` 分支已有 `is_active === false → FORBIDDEN '账号已停用，请联系管理员'`（`login/index.js:368`）可作一致性先例。
- **主认证链已覆盖**：`authAccount` 的 `checkedScope → verifyContextRecord` 会因 `membership.isActive === false` 拒绝；`run-auth.js` 的 `SEC-05` 已实测“停用后旧 context 立即 CONTEXT_EXPIRED”。本包只补 legacy `login` 分支，**不重做认证**。

## 2. 唯一目标

停用账号（`users.is_active === false`）经任何**活入口**都不得获得登录态、角色或归属信息；正常账号与已注销账号的现有语义不变。

## 3. 准确写集（B 唯一写者）

1. `cloudfunctions/login/index.js` —— 仅在 `action === 'login'` 分支、`found.deleted === true` 判断之后，新增：
   `if (found.is_active === false) return fail(C.CODE.FORBIDDEN, '账号已停用，请联系管理员');`
   不改 `register` / `pickStore` / 其他分支，不改返回结构。
2. `tools/local-test/run-cases.js` —— `A-10a` 转 PASS；**新增 `A-10c` 阳性对照**：`is_active:true` 用户登录仍 `ok=true, isRegistered=true`（防“一律拒绝”式修复）；原有 41 个 caseId 只增不减，不改判据。
3. `output/jade-v2-1/R2/B/a10a-20261017/` —— `report.md`、`changed-files.json`（前后 bytes/SHA）、`test-results.json`、`commands.log`、`manifest.json`。

## 4. 禁止

`authAccount/**`、`utils/session-state.js`、`utils/cloud.js`、`cloudfunctions/*/lib/context-v2.js`、`userList/**`、任何页面/样式、其他测试套件、索引/集合/迁移/部署/云写/提交。若发现“停用”实际走的是另一个字段或另一条入口，**停手回 X**，不得自行扩面。

## 5. 语义与边界

- 停用：返回 `{ok:false, code:'FORBIDDEN', message:'账号已停用，请联系管理员'}`；不得携带 `role/profile/attribution`，不签发任何会话/上下文。
- 已注销（`deleted:true`）：保持 `isRegistered:false`（送注册页）语义，不变。
- 活跃用户：返回结构与字段不变。
- 前端已能处理 FORBIDDEN（home 清 session：`home.js` catch；workbench 显错：`workbench.js` catch），**本包不改页面**。
- 不发送消息、不清数据、不写 users 行。

## 6. 流程

先只读复述：任务ID/规格版本、实际 HEAD＋dirty、两文件准确路径与现 SHA、接口语义、保留行为、用例与命令、停止条件；**X 核对后开工**。完成交回即停，不续包。

## 7. 用例与命令

```text
node tools/local-test/run-cases.js
  → 期望 PASS≥42  FAIL=0  DEFECT=0（A-10a PASS、A-10c PASS、A-10b 仍 PASS）
node tools/local-test/jade-v2/run-auth.js
  → 期望全绿（SEC-05 已覆盖 authAccount 停用路径，不改）
Windows PowerShell 5.1 与 pwsh：tools/selfcheck.ps1
  → 各 EXIT0 / FAIL=0 / WARN2（WARN 明细照旧，不得消警告）
git diff --check
  → EXIT0
```

原始 stdout/stderr/退出码存本包 `logs/`，不覆盖任何既有证据；双 PS 不累加重复用例。

## 8. 验收线

- `run-cases`：**DEFECT=0**，A-10a/A-10c 双绿，原 ID 只增不减。
- 源码净变化**仅** `login/index.js` 与 `run-cases.js` 两文件（外加本包证据目录）。
- `run-auth`、双 PS selfcheck、diff-check 全绿；无页面/样式/认证结构改动。
- 不提交、不部署、不云写。

## 9. 四行交回

做了什么／产出文件绝对路径＋字节＋SHA／待确认／下一步。未执行层写“未执行”，不写通过。
