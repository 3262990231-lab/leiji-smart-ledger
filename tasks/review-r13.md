# 第 13 轮独立审查报告（C）

审查基线：第 12 轮 `1f8ec70` → 第 13 轮代码候选 **`59e1858`**；HEAD = `1aa8a0a`（`59e1858` 之后只有任务书提交：`git diff 59e1858..HEAD --stat` = `docs/80-verification.md +29` 与 `tasks/round-13-c.md`，无代码）
审查时间：2026-09-30 23:1x
审查范围：`ledgerList` 新云函数（账面统计/日流水/排行/手工账）＋ `oilRecord.updateLedgerMeta` ＋ `userList.settleDebt` 事务化 ＋ `pages/finance/summary` / `ledger-detail` 重做 ＋ 订单列表字段收敛 ＋ `utils/session-state.js` / `utils/ledger.js` ＋ 七个底栏页状态恢复 ＋ 新套件 `run-ledger` / `run-session`

---

## 结论摘要

- **【必须改】0 条 ／【建议改】2 条 ／【存疑】2 条**
- **一句话：有条件放行（代码侧）** —— 权限、事务幂等、时区、统计口径、状态恢复五块我全部独立复现通过；**但按任务书开工闸门，云端（集合/权限/索引/部署/哈希/探针）与真机证据本轮为零**，整轮完成只能由 X 在云端闭环后判定。另外有一条纯环境限制：本机**没有 pwsh（PowerShell 7）**，"两个解释器各跑一次"只完成了 powershell 5.1 那一半。

---

## 一、开工闸门与命令（原始输出）

```powershell
$ git status --short
 M AGENTS.md   M docs/40-agent-workflow.md   M docs/76-todo.md   M docs/90-lessons-learned.md
   ← 任务书 §三已声明：这四份是第 13 轮开工前 X 的未提交规则文档修改，不算本轮代码产出；我只读、未触碰。

$ git log --oneline -3
1aa8a0a docs: add round 13 independent review task
59e1858 feat: implement round 13 ledger and view state
1f8ec70 X：C 第 12 轮报告入库 + 两条建议改落地 …

$ git diff --stat 1f8ec70..59e1858
 42 files changed, 3957 insertions(+), 473 deletions(-)   ← 候选 SHA 存在，范围与任务书一致

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 18 / 20 / 86 / 11 / 58 / 41 / 21 / 10 / 7 / 18（含 DEFECT=2 → 共 292 个结果）
  [WARN] shiftList|all, shiftList|add 无页面调用（与第 13 轮无关）
  FAIL=0  WARN=1    exit=0

$ pwsh -NoProfile -File tools\selfcheck.ps1
  ⚠️ 无法执行：本机没有 pwsh —— C:\Program Files\PowerShell\7\pwsh.exe 不存在、也不在 PATH
  （Get-Command pwsh → CommandNotFoundException）。只跑了 powershell 5.1 一个解释器，如实记录。

$ node tools\local-test\run-ledger.js     → FEATURE PASS=21  FAIL=0  (total 21)
$ node tools\local-test\run-session.js    → PAGE PASS=10  FAIL=0  (total 10)
$ node tools\local-test\run-pages.js      → PAGE PASS=86  FAIL=0  (total 86)
$ node tools\local-test\run-cases.js      → PASS=18  FAIL=0  DEFECT=2
$ node tools\local-test\run-consistency.js→ PASS=18  FAIL=0  UNKNOWN=0
$ git diff --check 1f8ec70 59e1858        → 干净（exit 0）
```

与 X 的候选证据一致（十套件 292 个结果、ledger 21/21、session 10/10、pages 86/86）。

---

## 二、必审项目逐条（我自己的探针 + 行号）

### 4.1 权限与敏感数据 —— 全过

```
$ node <临时目录>/r13probe.js
[1] user=FORBIDDEN staff=FORBIDDEN finance=OK                     ✅ 普通用户/staff 进不了账面
[2] finance 确认手工账=FORBIDDEN; finance 改已确认后 confirmed=false ✅
[2b] admin 修改已确认手工账: confirmed=true                          ✅ 老板修改保持确认
[3] staff updateLedgerMeta=FORBIDDEN; finance 注入 amount=9999/user_openid/confirmed → 全部不生效 ✅
```

- `ledgerList`：`canUseLedger` = finance/admin 且 `is_active !== false`（`:63-66`）；`confirmManual` 只给 admin（`:522`）；`updateManual` 里 `!isAdmin → patch.confirmed=false`（`:511-516`）。
- `oilRecord.updateLedgerMeta`：白名单只有 `category_key/category_text/remark`（`:316-383`），金额/油量/归属/确认一律不读。
- 敏感下发：`toOilEntry`/`toManualEntry` 不含 openid；`change_logs` 只带 `by_name/by_role`；`created_by_openid` 只存库不下发。我的探针 [6] 全响应 `/openid/i` 零命中。
- 无物理删除：ledger 只有 `deleted` 软标记（列表过滤 `deleted !== true`，`ledgerList:152`），没有任何 remove 入口。

### 4.2 统计与时间 —— 全过

```
[5]  2026-09: start=2026-08-31T16:00:00.000Z end=2026-09-30T16:00:00.000Z ✅ 上海时区自然月
[5b] 2026-01 跨年: start=2025-12-31T16:00:00.000Z end=2026-01-31T16:00:00.000Z ✅
[6]  统计: income=300 expense=0 pending=2 ranking=1条 openid泄漏=false ✅ 待确认不进统计/排行
[6b] confirmed 视图: 只有已确认单；纯欠款已确认单（paid=0）不显示 ✅
```

- 口径：订单实收 = `paid_amount`（欠款不计发生月收入，`toOilEntry:171`）；欠款回收在 `settleDebt` 生成独立收入（category 欠款回收）；手工收支 = `ledger_entries`；未关联门店 = `store_id` 为空 → `storeText` 兜底"未关联门店"（`:158-161`）；旧 `oil_records` 缺 `category_key` → 回退"加油"（`:169-170`）；金额全程**整数分**累计（`moneyCents/centsMoney`，无浮点累计）；`fetchAll` 按 500/页循环（`:119-132`），无默认分页截断。

### 4.3 结清事务与幂等 —— 代码层全过（真云未验，见 R13-S-01）

```
[4]  结清800: ok=true ledgerCreated=true ledger数=1 settled=800 ✅
[4b] 收入流水: direction=income category=欠款回收 amount=800 confirmed=true
     settlement_key=debt_doc_openid_u1_80000 ✅
[4c] 重复结清: cleared=0 idempotent=true ledger数=1 ✅ 不重复生成收入
```

- `db.runTransaction` 内完成"写欠款回收收入（`ledger_entries`）+ 抬 `debt_settled_total` + 清解锁"（`userList:298-376`）；回调先**重读**用户校验 `settled` 未变，变了就 `{stale:true}` 按幂等返回（`userList:323-329`）。
- 幂等键 = 文档 id `debt_<用户id>_<结清后总额分>`：同一笔重试落同一条账（确定性）；`settledAfter` 单调递增，正常结清不会撞 id。
- mock 的 `runTransaction`：全量快照 + 回调抛错即回滚 + 正常返回即提交（`mock-cloud.js:373-390`）—— 与 node-sdk 语义一致，但**不模拟真实写锁/并发冲突**（见"未能验证"）。

### 4.4 编辑与留痕 —— 全过

- finance 改**已确认**手工账 → 重新待确认（探针 [2]）；admin 改 → 保持确认（探针 [2b]）；确认动作 admin-only。
- 订单账（oil_record）只能改用途/备注（`updateLedgerMeta` 白名单）；**不改变原确认状态**（探针 [3] 注入 `confirmed:false` 不生效）；金额/油量/收款/欠款改法仍是回订单详情（详情页 `fill` 区走 `oilRecord.add` / `updateOrder`，未动）。
- `ledger_change_logs` / `change_logs`：字段级 diff + `by_name/by_role`，无 openid；上限 200 丢最老；无物理删除入口。

### 4.5 页面与状态恢复 —— 全过

- 订单列表卡片：门店地址（`shopText` 带头像行）+ 状态 + 用量/应收（欠部小字"+"）/已收/实时累计欠款 + 主操作/详情；**工作人员、上报时间、业务项已从卡片移除**（`requests.wxml` diff 实据）；取消/改预约/追加备注/终止迁入详情，权限与二次确认未倒退（`detail.js` `canCancel/canEditExpect/canAddRemark` 门 + showModal + 服务端状态机兜底）。
- 七个底栏页全部接线 `session-state`（users/summary/record/requests/home/request/service，grep 实据）；键 = `view:<openid>:<route>`（`session-state.js:25-27`）—— 换账号/换页不串；`pick()` 只摘点名字段（summary 的 VIEW_FIELDS = month/typeFilter/confirmState/rankBy/rankExpanded/statsCollapsed/streamScrollTop —— **无 loading/错误/表单**）。
- 恢复顺序：`onLoad` 先 `session.read` 回视图 → `hydrateAndMaybeFetch` 缓存先渲染 → `cache.shouldFetch`（30 秒 TTL，`cache.js:20`）或 dirty 才发请求（`summary.js:129-160`）；`onRefresh` 只 markDirty + loadAll，**不重置筛选与滚动**；`restoreStreamScroll` 用 nextTick + `top-1→top` 两段式恢复。
- 折叠回差：`collapseAtRpx 80 / expandAtRpx 36`（`config.js`），rpx→px 换算后比较（`summary.js:114-121`）；排行默认 3 行、可展开（`overviewView` slice(0,3)）；双击进详情：同 `id+source` 且 `≤350ms`（`summary.js:313-325`，超时失效）；FAB `bottom:calc(180rpx + env(safe-area-inset-bottom))` 避让底栏（`summary.js:70-75`）；`redirectTo` 后状态在 `app.globalData` 里，不随页面销毁（S 套件覆盖）。

### 4.6 用例质量与兼容 —— 只增不减，一处副本缺对账（R13-C-01）

- 套件总数 253 → **292**，且旧套件**无一减少**（requests 58=58、records 41=41、contracts 18=18、cases 18=18）；新增 run-ledger 21 / run-session 10、pages 80→86。
- 旧接口兼容：`userList.summary` 保留（未删）；旧 `oil_records` 缺新字段回退"加油"（4.2）；前端 action 映射自检第 11 项 27/27 全实现；集合名副本由 K-11 自动覆盖（含 ledger_entries）。
- mock 与真 SDK：事务/聚合/指令均按已核对的形态实现，未发现为变绿而放宽的地方（详见"未能验证"的反向说明）。

### 4.7 云端与真机证据 —— 本轮为零，全部"未验证"

按任务书开工闸门："只有 X 明确说云端闭环完成，C 才做最终审查；没有云端证据就只能写存疑/未验证"。现状：

| 项 | 状态 |
| --- | --- |
| `ledger_entries` 集合已创建、权限仅管理端 | **未验证**（无控制台/探针证据） |
| 集合索引已建 | **未验证** |
| `ledgerList` / `oilRecord` / `userList` 部署成功 + 回下载哈希与本地一致 | **未验证**（本地可算哈希，但无云端回下载） |
| 直接数据库探针覆盖 `ledger_entries` 并返回权限拒绝 | **未验证**（云函数测试/mock 不能替代） |
| 第 13 轮真机（设备/系统/微信版本 + 操作结果） | **未验证**（DevTools 预览 `√ preview` 属 X 的候选证据，我不能当真机） |

---

## 明细

### R13-C-01 【建议改】账面"用途分类"两份副本没有机器对账（集合名有 K-11 覆盖，分类没有）

- 位置：`cloudfunctions/ledgerList/index.js:26-32`（`C.CATEGORY`：fuel/stove/reimbursement/other/debt_settlement）↔ `utils/config.js` 的 `ledger.categories`（fuel/stove/reimbursement/other）。
- 现象：任务书 4.6 要求"用途分类副本一致"；现有 `run-consistency` 18 条里没有这一对（K-11 只覆盖集合名、K-14/18 覆盖视图与状态键）。将来前端加一类而云函数没加，前端发 `stove2` → 云函数一律 `INVALID_PARAM`（"用途不正确"），故障静默且无用例拦。
- 期望：加一条 K-19（或并入现有循环）：`ledgerList` 的 `C.CATEGORY` 键集合 == `config.ledger.categories` 键集合（`debt_settlement` 单独排除，它是服务端专用）。
- 建议归属：**B**（低优先，不阻塞）。

### R13-C-02 【建议改】"待确认不进日卡"在"待确认"筛选视图下不成立 —— 口径需要一句话

- 位置：`utils/ledger.js` 的 `groupByDay`（`:100-126`，不区分 `confirmed`）＋ `pages/finance/summary/summary.js`（`days = groupByDay(this.entries)`，entries 按 `confirmState` 过滤而来）。
- 现象：默认（已确认）视图日卡合规；但用户切到"待确认"视图时，日卡的收入/支出合计就是待确认金额 —— 与任务书 §二.6"待确认账不进统计、日卡或排行"字面冲突（统计与排行在云函数侧永远排除待确认 ✓，只有日卡是客户端按当前筛选算的）。
- 期望：两种口径选一个，请 X 拍：① "任何视图的日卡合计都只算已确认"（`groupByDay` 加一行 `if (item.confirmed === false) 只进列表不计合计`）；② "待确认视图的日卡=待确认合计，是有意设计"（在 `docs/76` 记一笔）。当前实现 = ②。
- 建议归属：**先 X 定口径 → B**（一行）。

### R13-S-01 【存疑】`settleDebt` 的事务路径只有 mock 证据：真云的 `runTransaction` 调用格式、写锁与并发幂等均未实跑

- 位置：`cloudfunctions/userList/index.js:322-376`（`db.runTransaction` + 事务内 `.doc(id).set({平铺字段})`）。
- 现象：`db.runTransaction` 与事务内 `.set()` 的平铺字段格式与官方 CloudBase node-sdk 文档示例一致（[事务操作 | CloudBase 文档](https://docs.cloudbase.net/database/transaction)）；mock 也按"快照 + 自动提交/回滚"实现了同形接口。**但**：mock 是单线程内存，无法模拟真实写锁冲突；真云（wx-server-sdk@2.6.3 / @cloudbase/node-sdk@2.9.1）的这条路径**从未被调用过**（云函数未部署、集合未建）。"并发两次结清不重复"在本地只能以"顺序重试"近似验证。
- 期望：云端闭环后，A 第一件事跑一次**真实结清**并回读 `ledger_entries`（数量、金额、settlement_key、users.debt_settled_total 四样对得上）；再加一次**双开并发结清**的实测。在那之前，本条不算"已验证"。
- 建议归属：**A**（云端验证项）。

### R13-S-02 【存疑】订单账"确认"存在两个入口：`ledgerList.detail` 下发 `confirm:true`，但前端走的是 `userList.confirmRecord`

- 位置：`cloudfunctions/ledgerList/index.js:368`（oil_record 的 `allowed.confirm = isAdmin && !entry.confirmed`）↔ `pages/finance/ledger-detail/ledger-detail.js:312`（实际调 `userList.confirmRecord`）；`ledgerList.confirmManual` 对非 manual 一律 FORBIDDEN（`:528`）。
- 现象：当前前端接线正确（油账确认走 `confirmRecord`，手工账走 `confirmManual`），没有现症；但 `detail` 下发的 `confirm:true` 若被未来维护者理解成"调 `ledgerList.confirmManual` 就能确认"，会拿到 FORBIDDEN 且查不出原因（两套确认语义并存、接口名相似）。
- 期望：在 `ledgerList.detail` 的 oil 分支注释里钉一句"确认请走 `userList.confirmRecord`，本接口不提供"；或干脆不下发 `confirm` 给 oil 分支（前端已有自己的入口）。
- 建议归属：**B**（注释/收敛，低优先）。

---

## 我没能验证的事（必须写）

1. **云端全部**：`ledger_entries` 集合与权限、索引、三云函数部署、回下载哈希、直接集合探针（权限拒绝）—— 任务书开工闸门明示未闭环，全部"未验证"，不推测。
2. **真机**：折叠回差手感、双击节奏、状态恢复、日卡/排行排版 —— 无设备/系统/微信版本证据；DevTools 预览不算真机。
3. **pwsh 解释器**：本机无 PowerShell 7（`C:\Program Files\PowerShell\7\pwsh.exe` 不存在、不在 PATH），"两个解释器各跑一次"只完成 powershell 5.1（FAIL=0 WARN=1）。请 X 在装有 pwsh 的机器上补跑一次，或把口径改成"本机只有 5.1"。
4. **事务真云行为**（R13-S-01）：mock 无写锁/并发，`runTransaction` 调用格式虽有官方文档佐证，未实跑。
5. **工作区四份未提交规则文档**（AGENTS.md / docs/40 / docs/76 / docs/90）：为 X 的第 13 轮前修改，我不审查、不触碰、不计入本轮产出 —— 但它们会影响自检第 4 项的口径，收口时请 X 一并提交。
6. **`settleDebt` 并发双开**、**>1000 条流水的真实分页**：mock 只能近似。

---

## 结论

**有条件放行（代码侧）**：本轮 3957 行代码里，权限/白名单/事务幂等/时区/统计口径/状态恢复没有找到【必须改】级问题；2 条建议改（K 检查补一对、日卡口径一句话）不阻塞。**但云端与真机证据为零**，按任务书闸门，第 13 轮整轮完成由 X 在云端闭环（集合/权限/索引/部署/哈希/探针）后判定，C 不代为宣布。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-30 23:1x
被审基线：`git rev-parse --short HEAD` → **`1aa8a0a`**（代码基线 = `59e1858`，已核实）
工作区状态：审查开始时 4 份未提交规则文档（X 域）；收工时仅多出本报告 `tasks/review-r13.md`
