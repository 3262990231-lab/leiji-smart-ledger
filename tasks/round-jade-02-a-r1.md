# 墨玉任务 JADE-02-A03-R1 · A · 退修包（详情终止显示 + 订单/账面截图段）

## 1. 身份、基线、来由

- A 执行；本包由 X 依据 [X-V6 复验报告](jade-02-a-x-review.md) 出具，需求方转交。
- 基线：HEAD=`481ee5a` 的**当前工作区**（含 A03 未提交改动：13 文件 + A 报告追加）。**不要回退 A03**，只在本包白名单上叠加。
- 先按 COORD-03 复述（目标/文件范围/禁止项/验收），经 X 核对后才动代码。

## 2. 目标（两项）

### R1 —— 详情页“终止（作废）”显示对齐 admin+finance（缺陷修复）

- 文件：`pages/staff/requests/detail.js`。
- 现状（X 实读 224-229 行）：`canTerminate = internal && isAdmin && (pending||accepted||done)` —— 写死 admin-only。
- 要求：对齐服务端自第 21 轮起的许可与任务书 §5 第 3 步：**admin+finance 可见，staff 不可见**；三状态（pending/accepted/done）不变；“确认入账”仍仅 admin。
- 建议补丁：
  `const canTerminate = internal && (isAdmin || roleOf('staff') === CONFIG.ROLE.FINANCE) && (status === PENDING || status === ACCEPTED || status === DONE);`
- 测试：`tools/local-test/run-pages.js` 更新/新增权限矩阵断言（详情 admin=true、finance=true、staff=false；确认入账仅 admin）；原 ID 与负例保留、数量只增不减。

### R2 —— runner 模拟器段新增订单/账面截图与测量（视觉交付补齐，任务书 §8）

- 文件：`tools/local-test/run-jade-user.js`，**仅模拟器段**（不得改动既有 10 图、P4 失败场景、P5 六面场景与全部既有断言；ID/数量只增不减）。
- 新增截图（`--simulator` 一次跑出并登记到 `result.screenshots`）：
  - 订单列表（staff）＝UI-05；订单详情＝UI-15；完成并记账浮层＝UI-17；
  - 账面/账单＝UI-07；记一笔弹层＝UI-21；待确认视图＝UI-22；账目详情＝UI-20。
- 夹具：`getApp().updateSession({ role:'staff'|'finance'|'admin', ... })` + `cloud.callFunction` 只读夹具（`oilRequest.list`（含 `requestId` 单条）/`listMine`、`ledgerList` `overview/list/detail/pendingItems`）；写动作一律返回拒绝，不得真实写入。
- 测量至少：页面标题字号（订单 27/600、账面/账单 27/600、账目 23/600）；FAB 唯一/52px/末条不遮挡/弹层隐藏；热区（管理 ≥44、返回 ≥48）。
- 登记“图 ↔ T2 PDF 页”映射（订单 16/17、22/23、26/27；账面 20/21、24/25；详情 46/47；编辑 48/49；完成 50/51；账目 66/67；记一笔 68/69；待确认 70/71 等），供 X 逐面对照。
- 交回后由 X 重冻 runner hash 并跑图；A 无需运行 IDE。

## 3. 白名单与禁止项

| 文件 | 范围 |
| --- | --- |
| `pages/staff/requests/detail.js` | 仅 `canTerminate` 一行 + 注释 |
| `tools/local-test/run-pages.js` | 仅同步/新增本包断言 |
| `tools/local-test/run-jade-user.js` | 仅模拟器截图/测量段 + 静态守卫 |
| `tasks/delivery-jade-01-a.md` | 末尾追加“JADE-02-A03-R1”段；原 183845 字节前缀逐字节不变 |

禁止：其余一切（含 A03 已改的其它文件、cloudfunctions、`app.*`、`utils/*`、共享 mock、`selfcheck.ps1`、`scale-map.js`、`project.config.json`、X 文档与旧证据）；不提交、不部署、不创建对话、不继续下一包。

## 4. 自测（A 全跑并交原始输出）

```text
node tools/local-test/run-pages.js        （≥154，0 失败）
node tools/local-test/run-jade-user.js    （≥100，0 失败）
git diff --check
```

## 5. 验收

- X：重跑上述命令 + 重冻 `run-jade-user.js` hash → 跑 `--simulator`（含新图）→ 逐面对照 T2 PDF → 结论写 X 复验报告与 `docs/76`/`docs/80`。
- 未采集照写：真机、320/375/430、系统大字/读屏、键盘、真云。

## 6. 交回

COORD-06 四行格式（做了什么/产出文件路径/待确认/下一步）+ 字节/hash + 原始输出；交回后停止。

## 7. X 核对回执（2026-10-05）

- **复述通过**：基线 HEAD=`481ee5a5d41ada1934d08abcc70d2fcc8b348e43`；四项冻结指纹实测对上——报告 183845 B/`0937fe6fda0ebc5945b163dcc3e9e06417e8c391624ff9635c03a8a7a317ca57`、`run-jade-user.js` 138879 B/`93b11a6de2add3ef31c7eae26272bc0c4962b60c76825cead487f110e62a9c79`、`run-pages.js` 378681 B/`d361cdc5107e0381fd793e6b7951678a3086f7e742fa0cac12f69f471a7ea842`、`detail.js` 28900 B/`db42cda37f7bca354ca0cda66bcae9f226fbfe6e405f19ff36bd25248ea65141`。A 可开工。
- **Q1 截图定案＝10 张**（在 A 拟 9 张上加 1）：`11-orders-staff`、`12-order-detail-staff`、`13-complete-staff`、`14-ledger-finance`、`15-ledger-admin`、`16-ledger-add-finance`、`17-pending-finance`、`18-pending-admin`、`19-ledger-detail-finance`、**`20-order-detail-finance`（R1 修复的“财务详情可见终止（作废）”专项取证，UI-15 财务变体 60/61）**。不做 staff/finance/boss 全三角色矩阵（权限矩阵由 offline 断言覆盖）。
- **Q2 记一笔形态**：按生产真实形态 `ledger-detail?mode=add` 小页出图；“图 ↔ PDF 页”映射表标注 PDF 形态与生产形态差异（DEV-02 已接受）；**不得为对齐 PDF 改结构**（白名单不含结构改动）。
- 其余按复述执行：只加不改（既有 10 图/P4 03a/b/c/P5 六面与全部断言不动）、`cloudFixture.rejected.length===0` 保持有效、写分支单独记 `writeAttempts` 且断言为空、角色用 `updateSession`、清理三事实与备份恢复不新增顶层标记。
