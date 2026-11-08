# 任务书 · 第 24 轮 · 线 C（独立审查）

> 派发：X（2026-10-02）｜**状态：READY —— §二 已填；真机未采集，请按未采集审**
> 你的身份与铁律见 `docs/93-handover-c.md`；你能写：**只写 `tasks/review-r24.md`**，其余只读；**不提交、不部署、不改任何文件**。

## 一、审什么（第 24 轮）

1. **C 分诊修复（B24-1）**：`agentCode.bind` 换代理守卫（已归属 + 目标不同 → 拒绝且不改库；首绑/同租户/幂等不受影响）；
   `seed` 只允许 `ZZZZZZ`；mock `createCollection` 幂等 no-op 后 `issue/renew/disable/seed` 四条写路径有行为证据
   （6 位数字、30 天、旧码停用、历史码不复用、幂等、非超管全拒）。
2. **用户管理 v2（B24-2）**：待入账整块移除；改角色改为页面内弹层（**不再 `showActionSheet` + `showModal` 连弹**）；
   注销按钮在停用旁 + 云函数守卫（自己 / 平台超管 / 最后一个管理员 / 列表隐藏 / 同微信号重新注册恢复为"客户"）；
   删除"改归属（门店）"入口。
3. **待确认两处确认**：订单页"待确认"圈与账面"待确认订单"卡都能确认；全量、最新在前、不分页；
   确认按钮仅 admin；`userList.pendingRecords` 对 finance 只读放开、其余动作仍拒；`confirmRecord` 的 `requestId` 路径与 `recordId` 等价。
4. **代理码里页**：`pages/admin/agent-code/agent-code` 由用户管理页与记录页两处进入；码/二维码/时效/"发布后可用"提示齐全；
   `images/ui/qr.png` 入库并登记 `ICON.qr`。
5. **红线**：零第三方库；写操作全走云函数；`.wxss` 只有线 A 的改动；除 `agentCode / userList / login / oilRequest`（仅待确认上限）外无其它云函数改动；
   敏感字段白名单、`shortMoney`/省略号/`fs-32` 不退化；用例只增不减（基线 395）。
6. **§53.5 处置 + 软删一致性 hotfix**：`oilRecord.add` 对同 `request_id` 的未删记录拒绝（软删后可补记）；
   `oilRecord.list` / `totalDebtFor`、`oilRequest` 的两处欠款聚合、`userList` 的 `debtReport`/`summary`/`pendingRecords`/`confirmRecord`
   全部过滤 `deleted`；数据侧只软删了 2 条较晚重复记录（9 月加油 1800→900）。

## 二、X 收口信息（2026-10-02 23:5x 填写）

- **提交链**：`a10e75d`（X 启动）→ `4b8f69d`（B：C 分诊修复 + 用户管理 v2）→ `3f7a396`（X：B 闸门 §59）→
  **A 样式 + X hotfix/验收（本轮收口，以 `git log --oneline -1` 为准）**。
- **闸门（复合工作区）**：双解释器 `FAIL=0 / WARN=1`（唯一 WARN = dead feature：后端动作 + `userList|setStore`）；
  10 套件 **409 / FAIL=0**（基线 395；run-cases 39 含 `A-21~A-29`；`DEFECT=1` 为已知待拍板）。
- **云函数（全部回读 MATCH）**：`agentCode` 15799 B / `934C28AA4536…`、`login` 15346 B / `4E3FA823E450…`、
  `oilRequest` 49003 B / `156DE944C88F…`、`userList` 35088 B / `39A1FFA3FC70…`、`oilRecord` 21701 B / `7CAA2ACD23DD…`（package.json 同 MATCH）。
- **真云只读走查**：§59（`isSelf` / 待确认全量 / `listStores` / `agentCode`）+ §59.7（9 月 `income=900` / `oilRecord.list` 2 条 /
  `totalDebt=0` / `pendingRecords=1` / `userList.summary` `totalDebt=3`、`totalOilRecords=4` / 000 列表欠款 0）。
- **数据修复（§53.5，需求方批准）**：软删 2 条较晚记录 → 9 月加油 **1800 → 900**；重复删同 id = `NOT_FOUND`。
- **preview**：X 复跑 `CLI_EXITCODE=0 / 317072 B`（与 A 的变更记录一致）；二维码 `%TEMP%\codex-preview-r24-x.jpg`。
- **模拟器**：A 的 §60（**17 条断言 ALL PASS** + 7 张截图）；X 未重跑模拟器（采信 A 的断言记录，独立复核了自检与 preview）。
- **未采集 / 未验证**：真机（机型 / 系统 / 微信版本仍缺）；真云写路径（重复记账拦截 / `bind` 守卫 / `deleteUser` / `register` 恢复 /
  `confirmRecord`）只有 mock 证据（`A-21~A-29`）；`request_id` 唯一索引未做（控制台可选加固）。
- 请重点复核：R23-C-01/02/S-01 的修复、注销与换代理守卫、两处确认、软删一致性（`A-27~A-29`）、
  `P-136/137/139/140` 的机制替换改写是否可接受。

## 三、怎么审 / 输出

- 自己跑 `tools\selfcheck.ps1` + `node tools/local-test/run-*.js`，与 §二 逐个核对（只增不减）；源码级断言自己复算；
  模拟器复现：改角色弹层全流程（不触发"操作已取消"）、注销全流程、两处确认、代理码里页。
- 报告落 `tasks/review-r24.md`：结论（N 必须改 / N 建议改 / N 存疑）→ 逐条证据（复现/不复现 + 命令 + 原始输出）→ 未验证项。
- 真机结论按 `docs/76` 登记读；没机型 / 系统 / 微信版本就写"未采集"。
