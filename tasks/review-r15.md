# 第 15 轮独立审查报告（C）

审查基线：第 14 轮 `4e39d28` → B `ad2d470` → A `e61a3e6`（最终 HEAD；开审时 `git log --oneline -1` = `ca50807`，`git diff e61a3e6..HEAD` 无代码 → 代码基线 = `e61a3e6`）
审查时间：2026-10-01 19:3x
审查范围：① 日卡完整性（completeDayPage 跨页不拆日）② 月/年收入切换与 `annualOverview` 权限 ③ 年度图表新页（柱状/圆形 + Canvas 兜底）④ 待确认返回改 back 图标 ⑤ 用例与证据质量（含 R14-S-01 观察项复查）

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】0 条**
- **一句话：可放行（代码侧）** —— C15-1~C15-5 我全部独立复现通过；证据链分级检查通过（云端中间闸门记录完整且本地哈希逐字节对上、月末/年末真云边界缺口已被 X 如实标注"未冒充"、真机按"未回报"登记）。**但第 15 轮真机四项未回报、云端边界无真实边界数据**，这两层仍缺，整轮完成由 X 分诊判定。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain          （空）
$ git log --oneline -1            ca50807 X：第 15 轮 C 开审通知发出 …
$ git diff --stat 4e39d28..e61a3e6   26 files, +1751 / −110（B 15 文件 + A 3 文件，无越界）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 18/20/93/11/58/41/32/12/7/21（含 DEFECT=2 → 315 个结果）
  [WARN] shiftList|all, shiftList|add 无页面调用（旧已知）
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh（PowerShell 7）本机仍不存在 → 只跑了 5.1；X 记录两个解释器均 FAIL=0 WARN=1（docs/80 §31.1），我无法复跑 pwsh 一半。
  ⚠️ 数字口径注：X 写"313 个结果"，我复跑合计 315（= 313 + 旧有 DEFECT=2 单独计）；套件本身全部 PASS，各套件数只增不减（见 C15-5）。

$ node tools\local-test\run-ledger.js    → FEATURE PASS=32  FAIL=0   （第 14 轮 26 → +6：L-27~L-31 等）
$ node tools\local-test\run-pages.js     → PAGE PASS=93  FAIL=0     （89 → +4：P-94~P-97）
$ node tools\local-test\run-session.js   → PAGE PASS=12  FAIL=0     （10 → +2：S-11/S-12）
$ node tools\local-test\run-cases.js     → PASS=18  FAIL=0  DEFECT=2
$ node tools\local-test\run-consistency.js → PASS=21  FAIL=0       （19 → +2：K-20/K-21）
$ git diff --check 4e39d28 e61a3e6        → 干净（exit 0）
$ Get-FileHash cloudfunctions\ledgerList\index.js → 8135DA2DA4560DA3E5A463BD92334AF6BF05CE9D51AE2F7D384244FA85C0F47F（24739 B）
  ← 与任务书 §五 声称的云端哈希/字节数一致 ✅；ledger-chart.png → 416C1418…（3085 B）一致 ✅
```

---

## 二、C15-1~C15-5 逐条（我的探针 + 行号）

### C15-1 日卡完整性 —— 全过

```
$ node <临时目录>/r15probe.js
[1] 一天 3 条 / pageSize=2 → 第1页=a3,a2,a1（整日不拆）next=3 第2页=b1 ✅
[2] 上海 10-31 23:59:59 属当月=true；11-01 00:00:00 属当月=false ✅
[5] mergeEntries 去重合并：y,x,z（跨页重复被去、时间倒序）✅
```

- `completeDayPage`（`ledgerList:177-194`）：页码落在自然日中间时**把该日补完再翻页**；单日超页长整日返回、无丢行；旧数字 cursor 格式保留（旧动作不退化）。客户端 `ledger.mergeEntries` 按 `source:id` 去重 + 重排倒序（`utils/ledger.js:133-146`）—— 同一天永远只有一张卡。
- 待确认不计日卡合计：`groupByDay` 第 13 轮已加的 `confirmed !== false` 过滤仍在（未退化）。四态可见性（完整/折叠/排行展开/待确认/安全区）由 A 的模拟器断言覆盖（`docs/80` §31.2：日卡不截断、切月无残留、底部安全区），preview 包 244050 B 已出但**不是真机结论**。

### C15-2 月/年收入与统计权限 —— 全过

```
[3] annualOverview: user=FORBIDDEN staff=FORBIDDEN 停用财务=FORBIDDEN 启用财务=OK ✅
[4] 12月=12；1月收入=100 支出=50；2月=60；3月=500；12月零月保留=true ✅
[4b] 年收入=660（500+100+60）；分类=[加油600,灶具60] —— 待确认999与软删70均不计 ✅
[4c] 响应泄漏 openid/manual_/debt_ = false ✅
```

- `annualOverview(year)` 在 `canUseLedger` 门后（finance/admin 且启用，`ledgerList:63-66` 的守卫对所有 action 生效）✅。
- 切年只换主数字：页面 `incomeScope` 只替换"¥{{annualIncomeText}}"（`summary.wxml` 主收入位）；本月支出/结余/排行/日卡仍走月口径（`overview` 未动，P-94 断言"其余统计仍是月口径"）✅。
- 年界：`yearRange` 上海时区、2000-2100 校验（`ledgerList:96-107`）；软删过滤统一（`monthRows` 对 oil/ledger 双过滤 `deleted !== true`，`ledgerList:163-165`）；订单实收/欠款回收/手工收支/分单位累计与月统计同一套函数（`annualOverview` 复用 `mergedEntries`）✅。

### C15-3 年度图表 —— 全过

- 排行头动作顺序：**图表入口在左、排行切换在右**（`summary.wxml` rank-actions 内 `ledgerChart` 在前、`switch` 在后）；两者都是 `.ledger-rank__head > .tag` 那套 **88×88rpx、transparent、无边框/阴影** 的点击盒（第 14 轮样式未退化；A 模拟器断言 `45×45px + rgba(0,0,0,0)`，`docs/80` §31.2）✅。
- `ledger-chart.png`：3085 B / `416C1418…` 与任务书一致 ✅（我独立复算）。
- 柱状图固定 12 月、零月保留（`drawBars` 遍历 12 个月、`max` 兜底 1 不除零）；收入/支出双柱可核数；圆形图 = **已确认年度收入按用途**（服务端 `categoryBreakdown` 只累加 confirmed income，`ledgerList:337-346`），百分比 `round(amount*1000/income)/10` 且 `income<=0` 时不除零（`ledger-stats.js:78-82`）；空数据/单用途/多用途/极端金额均不造假不溢出（空则圆图直接 return、柱图全零、文字明细照常渲染）✅。
- **Canvas 失败兜底**：文字明细（12 月表 + 分类表）在 WXML 里无条件渲染，`drawChart` 任何失败都静默 return（`ledger-stats.js:152-158`）—— 图表挂了明细仍可用 ✅。
- 状态恢复：新页 `year/chartMode/scrollTop`、账面 `incomeScope` 都进 `VIEW_FIELDS`（key = `view:openid:route`），S-11/S-12 断言"年度响应不塞进状态、不保存 loading/错误/Canvas 对象" ✅。

### C15-4 待确认返回 —— 全过

- 图标换成 `CONFIG.ICON.back`（`images/ui/back.png`，2948 B）而不是 `switch.png`（`summary.wxml` diff 实据）✅。
- 点击仍绑 `onClosePending`（回已确认流水的数据切换，**不是** `navigateBack` 页面栈返回）✅；月份/筛选/月-年收入状态在 `data` 与 `VIEW_FIELDS` 里原样保留 ✅。
- `aria-label`（"返回已确认流水"）与 88×88 透明点击盒未退化（P-96 锁接线与图标）✅。

### C15-5 用例与证据质量 —— 通过

- 只增不减：ledger 26→32、pages 89→93、session 10→12、contracts 19→21，其余持平；新增全是行为级（L-27 跨页整日、L-28 上海月末 23:59:59/00:00、L-29 年界与分单位、L-30 白名单无泄漏、L-31 三种身份拒绝、P-94~97、S-11/12、K-20/21），**不是只改静态断言**。
- mock 未放宽：日期/分页/权限行为与第 13/14 轮同源实现，没有为变绿改宽松。
- 证据分层：离线（两解释器 X 记录 + 我复跑 5.1）/ 模拟器（A 的 cli auto + automator，只读断言）/ 云端（X 中间闸门：哈希 MATCH、5/5 权限探针、`pageSize=1` 同日 7 条完整分页、`annualOverview(2026)` 12 月白名单回读）/ preview（244050 B）/ 真机（**未回报**）—— 各层分开记录，未见互相冒充；尤其 `docs/80:2818-2819` 明写"当前真实数据没有恰落在月末/年末边界的专用记录，因此上海月末/年末极限值仍只由行为级本地用例覆盖，**未冒充真云边界证据**" —— 这是本轮证据链最诚实的一处 ✅。
- **R14-S-01 复查**：本轮新增状态字段 `incomeScope`（进 VIEW_FIELDS）与年度页独立 route 状态（year/chartMode/scrollTop）；`annualIncomeText/annualYear` **没有**进 session（S-11 专门锁这条），年度响应不会污染账面恢复。未发现 R14-S-01（切页滚动位置恢复）被放大的新证据 —— 观察项维持原状，不篡改历史报告；若真机回报阶段再出现位置异常，按 R14-S-01 的既定预案（打日志定位）处理。

---

## 我没能验证的事（必须写）

1. **真机**：需求方指示"交 C"时**未回报第 15 轮四项真机结果**（日卡不截断 / 月年切换 / 年度图表 / 待确认返回图标），设备信息未提供 —— 按任务书 §五之二写"**真机未回报**"，**不是**"真机通过"。preview 244050 B 不能替代。
2. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1；pwsh 一半依赖 X 在 `docs/80` §31.1 的记录。
3. **云端半程**：`ledgerList` 哈希与字节数本地复算与声称一致（8135DA2DA456…/24739B），但"回下载 MATCH"这一半无云访问权，采信 X 记录。
4. **上海月末/年末的真云边界**：X 已如实标注当前云端没有落在边界的真实数据、仅本地行为用例覆盖 —— 这一缺口仍然开着，建议上线后第一次跨月/跨年时做一次真云回读（一行数据的事）。
5. **Canvas 窄屏/大字体下 12 月标签是否互压**：A 在 `docs/80` §31.5 自列"未做窄屏截图判读" —— 维持未验。
6. **R13-S-01（真实欠款结清事务 + 双开并发）**：仍欠（与第 15 轮无关，记档）。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 0 存疑。第 15 轮整轮完成由 X 分诊判定（真机四项随时可补验）。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-01 19:3x
被审基线：`git rev-parse --short HEAD` → **`ca50807`**（代码基线 = `e61a3e6`，已核实）
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r15.md`
