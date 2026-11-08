# 墨玉任务 JADE-02-B · B · B02 财务服务端收口（角色投影）

## 1. 身份、版本、基线

B执行；规格JADE-1.1；HEAD=`c4e0dc39e36520ba67be948303e5b5f97717ca22`。
**前置闸门（硬）：在X于docs/76发布“A03缺字段兼容通过”之前不得开工**——先按COORD-03复述本任务并回复“**等待闸门**”，X放行后再动代码；不得以任何理由抢跑改后端。
冻结参考：DEV-06 投影矩阵；`cloudfunctions/ledgerList/index.js`、`cloudfunctions/userList/index.js` 现网版本已部署可回读（oilRequest 已于2026-10-05部署回读MATCH，本包不动它）。
本任务由X出具、需求方转交。

## 2. 唯一目标

按 DEV-06 对 `ledgerList`、`userList` 的**每个响应**做服务端角色白名单投影：finance 不再收到分析字段（ranking/months/categoryBreakdown/客户维度/汇总计数等），保留对账必要标量与当前租户业务数据；admin 过渡期保留旧字段（新统计切 `statistics` 后另行清理）。不改前端、不加权限、不放宽终止/确认，不部署。

## 3. 必读

项目根内：AGENTS.md；[docs/76](../docs/76-todo.md)（等闸门状态）；[统筹](../docs/ui-redesign/coordination.md) COORD-01至04/06；[开发计划](../docs/ui-redesign/development-plan.md) DEV-03、**DEV-06**、DEV-10.2；`cloudfunctions/ledgerList/index.js`、`cloudfunctions/userList/index.js` 全文；既有测试 `tools/local-test/run-ledger.js`、`run-cases.js`、`run-features.js`；B 报告 `tasks/delivery-jade-01-b.md`。

## 4. 文件白名单与禁止项

| 绝对路径 | 范围 |
| --- | --- |
| `cloudfunctions/ledgerList/index.js` | overview/annualOverview/list/detail 的角色投影；旧信封与单位不变 |
| `cloudfunctions/userList/index.js` | summary/pendingRecords/list/detail 的角色投影；对象授权不变 |
| `tools/local-test/run-jade-finance.js` | **新增**独立投影/权限用例（进程内最小替身，不改共享mock） |
| `tasks/delivery-jade-01-b.md` | 末尾追加“JADE-02-B02”段；原前缀逐字节不变 |

禁止：生产前端、`app.*`、`utils/*`、`cloudfunctions/oilRequest`、statistics、共享 `mock-cloud.js`/`mock-wx.js`、`selfcheck.ps1`、X文档与旧证据；不提交、**不部署**、不建集合、不改索引（如需索引/真云核实由X另行授权）、不创建对话、不继续下一包。

## 5. 编号步骤

0. 等待闸门（§1）；复述通过后开工。
1. `ledgerList.overview`：finance → 仅原期间标识＋`income/expense/balance/pendingCount` 等对账标量（旧单位元）；**不得返回** ranking、客户分析、图表序列/构成；admin → 原样保留（过渡兼容）。
2. `ledgerList.annualOverview`：finance → 仅 `year/income/expense/balance`；不得返回 `months/categoryBreakdown/ranking` 及客户维度；admin 原样。
3. `userList.summary`：finance → 仅 `totalDebt/periodPaid/pendingRequests`（原单位与口径）；不得返回 `totalUsers/activeUsers/staffCount/customerCount/totalOilRecords` 等分析汇总；admin 原样。
4. `userList.pendingRecords`、`ledgerList.list/detail`：保持当前租户业务数据与原分页信息，不新增客户画像；对象授权与软删过滤不变。
5. 参数面：`rankBy`（及任何分析参数）对finance忽略且不返回排行；伪造 `role/tenant/rankBy` 不改变结果；staff/user 调用这些 action 的既有拒绝不变。
6. 新增 `run-jade-finance.js`：投影正/负例（finance 静默无分析字段、admin 兼容、rankBy 忽略、越权拒绝、单位/分页/软删不退化）。
7. 跑§8全绿，四行交回；**不部署**（部署与回读MATCH由X在另行授权后执行）。

## 6. 契约与正反例

- 信封与单位：沿用现有 `{ok:true,data}`／`{ok:false,code,message}` 与“元”口径；不新增/改名对账字段。
- 正例：finance 调 overview 得到无 ranking 的标量且前端（A03）可用；admin 旧端字段完整。
- 反例：finance 仍收到 ranking 或汇总计数；为“兼容”削掉 admin 字段导致旧端崩溃（属发布门禁，报告X）；用 `rankBy` 改变返回。
- 日志：不打印 openid/手机号/密钥；投影失败返回既有错误码，不静默降级为分析内容。

## 7. 必须保留

旧客户端（admin）兼容；软删过滤与分页；确认入账=仅admin、终止=admin+finance；租户/对象授权；日志脱敏；`oilRequest` 与新 `statistics` 不在本包范围。

## 8. 验收

离线（B必须全跑并交原始输出）：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1   （exit0、FAIL=0）
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-finance.js    （新增，投影/权限用例0失败）
node tools/local-test/run-ledger.js / run-cases.js / run-features.js     （0失败：旧能力不退化）
git diff --check
```

边界：**不部署、不连真云**；真实云联调、部署与回读MATCH、发布影响登记由X在授权后执行；滚动发布风险（若旧客户端依赖被移除字段）由X记入76。

## 9. 交付与停止

交付：白名单文件＋`tasks/delivery-jade-01-b.md`追加“JADE-02-B02”段＋全部命令实际输出；四行格式。发现范围外问题报告X，不自行修。交回后停止。

## 10. 冲突报告

编号／基线hash／文件行号／观察事实／与哪条规范冲突／已排除什么／需要X决定什么。示例：若某字段被前端（A03前）实际依赖，先报告X确认闸门状态；不得以“全删”替代白名单投影。

## 11. X 复验结论与冲突裁定（2026-10-06：代码侧通过，未部署）

- 指纹：ledgerList 31619/`9FB1DDF3…`、userList 38080/`35F58882…`、run-jade-finance 19848/`04BFAC2D…`、报告 28724/`7FF188DB…`（前 21955 前缀 `BC830C73…` 保持）。
- 离线：run-jade-finance 11/0；run-ledger 43/0（热修后）；selfcheck 双解释器 FAIL=0/WARN=1；git diff --check 0。
- **JADE-02-B02-CONFLICT-01 裁定＝批准 B 建议**：白名单增列 `tools/local-test/run-ledger.js`（§4 漏列，责任记 X）；L-04/L-05/L-20/L-29/L-30/L-41/L-42 切 `actor: ADMIN`（L-20 与 annualSeed 各补 admin；L-42 `deleted_by` 期望随 actor 改 `admin-name`）；原 ID/总数 43、断言语义不变；finance 负例由 FJ-01..04/11 承接。X 已按 runner 热修惯例落地（run-ledger 53799/`2F25E144…`）。
- 前端集成（只读）：`summary.js overviewView` 对 `raw.ranking` 有 `|| []` 兜底；`ledger-stats` 对 `months/categoryBreakdown` 有 `Array.isArray`/`||` 兜底（finance 深链仅空图，导航仅老板可见）；`userList.summary` 唯一消费者＝`pages/admin/users`。
- 冻结：`8e79f4f`（5 文件，+505/−15）。**未部署**：部署/回读 MATCH/真云 smoke/滚动发布待需求方授权。
- 未验证照挂：真云/索引、微信编译/模拟器、C 审、多宽度/大字/读屏/真机。

## 12. X 部署与真云 smoke（2026-10-06：已部署，需求方授权）

- 部署：`cli.bat cloud functions deploy --env cloud1-d0gguty1261ae2317 --names ledgerList userList --remote-npm-install` → **success 2/2**（一把过）。
- 回读逐字节：**4/4 MATCH**——ledgerList/index.js 31619/`9FB1DDF3…`、userList/index.js 38080/`35F58882…`、package.json 189/`E13F150A…`、220/`9D0288C5…`（before：30526/`56E10CF2…`、37445/`4F6AA79E…`）。
- 真云只读 smoke（admin 登录态）：login role=admin；overview keys=[balance,expense,income,month,pendingCount,rankBy,ranking]；伪造 role/tenant 不改变结果；annualOverview 含 months/categoryBreakdown；list 信封＋5 条；summary 全字段。全部只读、无写云端、无 PII；原始日志 `C:\Users\180423\AppData\Local\Temp\jade-b02-x-verify\real-cloud-smoke.log`。
- 未采集：finance 真云正例（无 finance 登录态；投影由 FJ-01..04/11 覆盖，云端字节与本地一致）、索引/混型/>1000 条、C 审、模拟器/微信编译、多宽度/大字/读屏/真机。
