# 墨玉 JADE-02-C 独立审查报告

审查范围：规格 JADE-1.0（ART-03 含 2026-10-06 页标题 700 增补）；第二轮实施候选 **JADE-02-C01**。
冻结：HEAD `c0ee1c0883a50321c704e2e3c8486e15cb221186`；diff 基线 `4cafba4a2be04fc826926b985847d1f0c98252ee`；候选清单 `tasks/jade-02-candidate.json`（52535 B / `B38F9CA6D525941D85BC3E26F02FD7C6BADB24E81DA4BB94BFF27C12067A9E3C`，本机复算一致）。
开审时实际 HEAD = `e1bb15e`（X 放行提交：仅 76/77/候选 JSON/任务书 4 文件，受审集合未动）。
审查者未参与受审文件编写；唯一可写 = 本报告。时间：2026-10-06。

---

## 一、方法

- 候选完整性：node 独立复算——50 项 sourceFiles 当前字节/SHA256、21 项 docsFiles、58 项 frozen、2 份报告、22 项 reviewInputs；changed 集合与 sourceFilesChanged/frozenChangedPaths 对照；A/B 报告"只追加"前缀校验。
- prior 复核：`git cat-file blob` 原始字节（不经 git archive——本机 `core.autocrlf=true` 会让 archive 产物 LF→CRLF 膨胀，实测 +760 字节，属环境伪影）对 baseline `4cafba4` 抽样 6 项，逐项与清单 prior 比对。
- 实现：独立实读 B02 diff（ledgerList/userList）、A03 关键源码（tap-feedback/request/detail/summary/jade.wxss）；实跑全部套件、`git diff --check`、`check-jade-package.cjs`。

### 候选完整性（命令 + 输出）

```
候选文件自身  52535 B / B38F9CA6…   ✅ 与任务书一致
head          c0ee1c0…             ✅
sourceFiles(50) 当前值             ✅ 0 失配
docsFiles(21)                      ✅ 19 项一致；76/77 两项为 X 放行提交"状态行插入"（见 R-J02-S-02）
frozen(58)                         ✅ 57 不变项（仓库内文件全部一致）；唯一变化项 delivery-jade-01-b.md 前缀成立（prior BC830C73… 为当前文件前缀）
   ⚠️ frozen 里 56 项 output/ 与 %TEMP% 证据路径本机已不存在（临时目录清理），无法复算（R-J02-S-01）
report(2)                          ✅ A/B 报告当前值一致；changed 项 prior 前缀成立
reviewInputs(22)                   ✅ 0 失配
prior vs baseline(4cafba4) 抽样    ✅ 6/6：ledgerList 30526/56E10CF2…、userList 37445/4F6AA79E…、
                                     summary.js 59798/B48461C8…、requests.js 43618/B0B7B449…、
                                     jade.wxss 13587/48D52A26…、run-pages.js 373053/55DA16E0…
```

### 独立实跑（不复制 X 数字）

```
powershell -NoProfile … tools\selfcheck.ps1   FAIL=0 WARN=1 exit=0（十套件 40/25/174/11/61/41/43/18/7/26 = 446 PASS + 旧 DEFECT=1；pages 152→174 为 A03 新增）
  ⚠️ pwsh（PowerShell 7）本机不存在，只复跑 5.1；pwsh 半程采信 X 记录。
run-jade-finance   JADE-FINANCE PASS=11 FAIL=0        （B02 新套件）
run-ledger         FEATURE PASS=43 FAIL=0             （CONFLICT-01 热修后 43/0，与 X 记录一致）
run-jade-user      JADE USER PASS=107 FAIL=0          （100 → 107）
run-jade-foundation PASS=54 FAIL=0
run-jade-progress  PASS=66 FAIL=0 MOCK_ONLY
run-cases          PASS=40 FAIL=0 DEFECT=1（旧已知）
run-features       FEATURE PASS=25 FAIL=0
git diff --check 4cafba4 c0ee1c0   exit=2  ⚠️ 见 R-J02-C-01
check-jade-package.cjs              exit=0
```

负例抽查：P-178（R5 到顶正反例：滚动过 prepend、未滚动零请求）✅；FJ-04（finance 伪造 role/tenant/rankBy：投影键恰 5 项/汇总恰 3 项、不串租户）✅；L-42（软删联动 + 重复删 NOT_FOUND）✅。

---

## 二、规格审结论

范围（A03 R1–R5 八面 + B02 财务服务端收口）、单写者、B02 兼容闸门、验收命令均与 round-01-plan §7 第二轮目标一致；需求方"保留 admin+finance 终止、仅 admin 确认"口径未回退；ART-03 页标题 700 增补已落文件。**规格足以执行。**

## 三、B02 合同（ledgerList/userList 角色投影）—— 复现 ✅

- `ledgerList.overview`：finance 只回 `{month, income, expense, balance, pendingCount}`；`rankBy/ranking` 仅 admin（`ledgerList:466-478`）✅。
- `annualOverview`：finance → `{year, income, expense, balance}`；admin → 全字段（months/categoryBreakdown 过渡保留）✅。
- `userList.summary`：finance → `{totalDebt, periodPaid, pendingRequests}`；admin → 全字段 ✅。
- `list/detail/pendingRecords` 未动（diff 无涉及其它 action）✅；伪造 role/tenant/rankBy 无效（FJ-04 实证 + 真云 smoke X 记录）✅。
- CONFLICT-01：`run-ledger.js` 白名单追认 + 7 条切 `actor:ADMIN`（ID/总数 43 不变、语义不变），责任记 X——裁定合理，我复跑 43/0 印证 ✅。
- 部署证据：2/2 success + 回读 4/4 MATCH + 真云 admin smoke（X 记录；本地 hash 与部署后值一致：ledgerList 31619/9FB1DDF3…、userList 38080/35F58882…）✅。

## 四、A03 主链抽查 —— 复现 ✅（视觉像素级细节按截图证据采信，未逐张目视）

- 手势合同：tap-feedback 10px 位移容差、长按 500ms **只发一次**、移出取消/移回仍触发（touch 生命周期实现）、单击进详情（press 不导航、dbltap 导航）✅。
- 状态五态：request.js `loading/unavailable/empty/ready` + FORBIDDEN 整页清身份 + 欠款限制文案（debtText）✅。
- danger 层：三对象（终止/删除/撤销）统一预设，对象行 = 客户名·当前状态，白卡 + 红警示块 + "先不操作 / 执行"（`requests.js:1096-1098`、`summary.js:1372-1380`）✅。
- 账条金额色：收 `#203129` / 支 `#896142`（`jade.wxss:41-42`，欠红沿用账务红）✅；三卡 chips 热区 44px（管理）/48px（用户）、层级 44-15-13-10 语义类、选中 `#2D6A55` ✅。
- R5 账单整页滚动：summary 原 scroll-view refresher 全链路退场、页面级下拉 `finally` 中 `stopPullDownRefresh` 恰一次（`summary.js:855-861`）✅；月跟随/预取/到顶 prepend/锚定由 P-178 与既有 R1-P 系列守。

---

## 发现

### 【必须改】0 条

### 【建议改】1 条

**R-J02-C-01**：`git diff --check 4cafba4..c0ee1c0` 退出码 2 —— 两处空白问题。
- 规范：任务书 §8 验收含 `git diff --check`；期望干净。
- 实际：`docs/76-todo.md:908: new blank line at EOF`、`tasks/round-jade-02-b.md:71: trailing whitespace`。
- 影响：纯 docs/tasks 侧外观问题，不影响代码与测试；但验收命令之一非零，需修后重跑才算"全门绿"。
- 建议：X/B 清理两处空白（一行级），重跑 `git diff --check 4cafba4..HEAD` 至 exit=0。归 X（76）与 X/B（任务书）。

### 【存疑】2 条

**R-J02-S-01**：frozen(58) 中 56 项证据路径（output/ 与 %TEMP% 下的 runtime/截图）本机已不存在，无法复算"57 项 0 变化"的临时文件部分。
- 事实：仓库内 frozen 文件全部一致（含唯一变化项的前缀校验）；56 项临时证据路径因系统清理失效。
- 判断：临时证据文件本就不应长期存在，X 在 frozenAt 时点记录了值，其失效属预期——不影响候选本身；如实记"未能复算"，建议后续把证据快照留在 output/ 仓库目录而非 %TEMP%。

**R-J02-S-02**：docs/76、77 的冻结值（c0ee1c0 时点）与当前值不满足字节前缀——放行提交 e1bb15e 在文件中间插入状态行（非尾部追加）。
- 事实：候选 JSON 的 inputPolicy 已声明 76/77/80 为易变状态文档不列入冻结 hash，但 docsFiles(21) 又含其冻结值；放行提交动了它们。
- 判断：属 X 的"只追加状态"许可范围（行级插入而非修改语义），源码 50 项与其余冻结对象零漂移——记录性，无需返工；建议 X 下一轮把 76/77/80 从 docsFiles 移出（与 inputPolicy 一致）。

---

## 没能验证的事（按任务书 §11 已知缺口 + 环境限制）

1. finance 真云正例未取（无 finance 登录态；本地 FJ-01..04/11 覆盖，云端字节与本地一致）。
2. 索引 / `created_at` 混型 / >1000 条未验；B00 正例（真实 user 身份分页）未取（第 1 轮遗留）。
3. 320/375/430、系统大字/读屏/键盘未采集；真机仅需求方两批复看（R3→R5 闭环），无 Android/iPhone 矩阵。
4. pwsh 7 本机不存在，只复跑 5.1。
5. 模拟器 32 图/934 阶段（R5，首跑超时→全新实例一次重试通过）与预览 501.3 KB/513330 B 是 X 记录，我不跑 cli 构建。
6. 截图（30-ledger-scrolled/14-ledger-finance/17-pending-finance 及三卡 -17.5px 压入/硬角等像素级细节）未逐张目视，按"截图只证明对应画面"采信 X/A 记录。

---

## 结论

**有条件通过（代码侧）**：0 必须改 / 1 建议改（R-J02-C-01 两处 docs 空白）/ 2 存疑（R-J02-S-01/02，均为记录性）。不宣布生产通过；真云 finance 正例、多宽度与真机矩阵、用户终验仍缺。分诊与放行由 X 判定。

审查者：独立审查 agent（C 线），未参与受审文件编写。
基线：`git rev-parse HEAD` = `e1bb15e`（候选冻结 HEAD = `c0ee1c0`，放行提交仅 4 个非受审文件）。
