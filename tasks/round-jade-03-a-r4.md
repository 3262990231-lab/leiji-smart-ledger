# JADE-03-A05-R4 · A · 按 PDF 和最新决定重建统计及统一容器

## 1. 身份、版本、基线

A负责完整前端。规格 JADE-1.0-T2-R4；代码基线 `a95204b`（X已将19个前端/测试文件逐字节恢复为 `437aae5e7da532b272118b61cd2b3f816643f722`，保留R3历史）。后续X规格提交不改变该生产树；以[回滚清单](jade-03-r4-rollback.json)核白名单原值。

本任务由X出具，由用户转交；**先复述四项，再等X核对**。当前没有授权X自动发送、派子智能体或替A实施。R3/R3-R1任务及Q3严格等分/任意断数字的裁定已被本任务替代，不按旧包继续。

既有未跟踪目录：`docs/design-preview/`、`output/`、`tmp/`，含用户/历史产物，不清理、不提交整个目录。X新规范与证据文件是X产出，不归A修改。

## 2. 唯一目标

以R2为代码起点，按[详细标准](../docs/ui-redesign/visual-standard-r4.md)一次交付完整、可逐项复验的前端候选：三页统一胶囊/卡壳/留白，统计抬头期间文字、分段、图表和消费点击正确，客户/详情保持契约。范围为UI-05/07/08/09/23及共享样式回归。

本包不改后端口径、数据、部署；不开发排班、备忘、超管，不宣称R2或R3已视觉通过。

## 3. 必读与原稿定位

工作根：`C:/Users/180423/WeChatProjects/miniprogram-7`。先按AGENTS读76，再读：

- `docs/ui-redesign/visual-standard-r4.md` 全文（U/C/H/K/P/T/G/L编号，**不是只读胶囊七条**）。
- `docs/ui-redesign/t2-page-standard-index.md`：S05/S07/S08/S09/S10/S11/S12/S42/S45–S49；其他场景作为共享样式回归索引。
- `docs/ui-redesign/art-direction.md` ART-02/03/04/05 UI-05/07/08/09、ART-07/09；`development-plan.md` DEV-02/03/04/05/10。
- `docs/ui-redesign/coordination.md` COORD-01至04/06/08；`error-history.md` JH-14/15/16/17/18。
- `output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf` 原图16/20/22/24/26/28/30/90/96/98/100/102/104页及紧随文字页。
- 本白名单当前源码、`utils/statistics.js`、statistics四action真实契约；不能从截图反造字段。

原PDF/源HTML hash必须与R4 §1一致；截图先裁/缩后自读，交付仍用原图。来源缺失要报告，禁止改用旧atlas假装同一稿。

## 4. 逐文件白名单

以下路径均在上述工作根，展开后即绝对路径；只允许这些文件：

| 允许文件 | 允许内容 |
| --- | --- |
| `pages/finance/ledger-stats/ledger-stats.js` | 重建统计视图/切换/受控图表/数据适配，保留云契约与权限 |
| `pages/finance/ledger-stats/ledger-stats.wxml` | 抬头、三卡、模式、图表、文字数据、排行、状态 |
| `pages/finance/ledger-stats/ledger-stats.wxss` | 该页结构；字号集中公共语义层，不破P-56 |
| `pages/finance/ledger-stats/ledger-stats.json` | 已用组件配置；保留页面级下拉、禁止static首帧缓存 |
| `components/customer-trend/customer-trend.js` | 受控mode、全小写事件、正确图形/点读，不发云请求 |
| `components/customer-trend/customer-trend.wxml` | 小切换、图例、读数与文字数据 |
| `components/customer-trend/customer-trend.wxss` | 图面/读数/小切换样式 |
| `components/customer-trend/customer-trend.json` | 仅实际使用组件声明 |
| `pages/finance/summary/summary.wxml` | 三卡与待确认/日组外壳；不变业务事件 |
| `pages/finance/summary/summary.wxss` | 页边距、父布局、首末卡和安全区 |
| `pages/finance/summary/summary.js` | 仅展示格式/样式字符串/长数派生；不改查询、确认、分页与锚定业务 |
| `pages/staff/requests/requests.wxml` | 三卡/搜索/列表外壳，不恢复独立筛选行 |
| `pages/staff/requests/requests.wxss` | 页边距、父布局、首末卡；保留硬角条目 |
| `pages/staff/requests/requests.js` | 仅展示格式/样式字符串/长数派生；不改角色、筛选口径与操作许可 |
| `styles/jade.wxss` | 共用K/P/H/T样式；限定本包语义类，不能全局误伤 |
| `pages/admin/users/users.js` | 既有列表/筛选/申请数量派生，保留分页与全账号口径 |
| `pages/admin/users/users.wxml` | PDF客户行及真实数量，不破身份动作 |
| `pages/admin/users/users.wxss` | 列表/标签结构 |
| `pages/admin/user-detail/user-detail.wxml` | 更新组件事件接线/等价语义类，保持对象与期间 |
| `pages/admin/user-detail/user-detail.wxss` | 去旧类必要结构，字号继续公共层 |
| `utils/statistics.js` | 仅展示格式/图表adapter：元分不混、null不转0 |
| `tools/local-test/run-pages.js` | 新交互/布局行为用例；保留原ID与等价语义表 |
| `tools/local-test/run-jade-stats.js` | 双向切换、父子接线、竞态、图值、窗口与文字同源 |
| `tools/local-test/run-jade-user.js` | 三页实测和shared样式回归、原图场景；不破身份备份/恢复保护 |
| `tasks/delivery-jade-03-a-r4.md`（新建） | 独立R4交付；不重写335830B的旧A报告 |
| `tmp/jade-a05-r4/`（仅本包新增证据） | 原图、测量JSON、运行日志；不改其他tmp/output历史证据 |

禁止：所有云函数、真实数据/规则、`utils/config.js`、app/路由、top-nav/bottom-nav组件、旧报告、76/77/80、规范、旧checker/selfcheck/mock。如果运行时证明缺陷在禁止文件，交具体行号和复现给X扩白名单，不绕过也不顺手修。不引库、不删旧工具目录、不提交、不部署、不创建/消息其他聊天、不继续下一包。

## 5. 执行步骤

1. 复述：目标/准确文件/字段单位与保留行为/验收，特别复述U-04允许长数变宽和U-05仅统计纵向例外。X核对后才写。
2. 先做共同K/P外壳：账单与订单在同宽截图叠比，三卡默认等宽高82、gap8、左右18、重叠18；第一大卡114、圆角20、内距18、间距14；末卡不贴边。用测量数据证明父布局也统一。
3. 做统计抬头/日期文字/金额客户分段。统计大金额39，允许更高抬头；其它共用尺寸不能特殊。年度/按日点击都在抬头副行，无独立大按钮。
4. 做金额图：T2成对向上柱、紧凑98环+右明细；日/月切换读对应桶；月粒度近6月横滚、跨年不漏；正确单位/零/未来/点读；禁止复用镜像柱和旧色盘。
5. 做消费点击：父页受控mode、全小写事件全部宿主同步；用真实微信点击与异步返回证明不会被旧prop/compute覆盖；人数/消费的图例、轴、读数、文字表一起切。
6. 客户页/详情按照L/G23–25；统计单位统一人/元/笔/升；排序、分页、当前欠款时点、历史客户不可跳语义保留。
7. 按R4每个编号交证据表，先静态/本地，再微信同状态原图与运行测量。环境UNKNOWN最多一次有界重试；未采集明确留空，不能编通过。
8. 交回后停止；X复验、C独立审与真机最终验收为后续门槛。

## 6. 契约与正反例

`statistics`使用`{code:0,data,message}`，schemaVersion=1。只允许有效admin当前租户，失败不当0；旧`ledgerList`信封与元不混入新统计。请求写在页面内（selfcheck能扫描）。

```json
{"action":"moneyOverview","periodType":"month","period":"2026-10"}
{"action":"customerOverview","periodType":"year","period":"2026"}
{"action":"customerRanking","periodType":"month","period":"2026-10","pageSize":20,"cursor":null}
{"action":"customerDetail","periodType":"month","period":"2026-10","userId":"example-id"}
```

- moneyOverview读取`incomeCents/expenseCents/balanceCents/pendingCount/trend/incomeComposition/expenseComposition`；trend桶带`bucket/occurred/partial`及三种Cents。
- customerOverview读取`registeredCustomerCount/newRegisteredCustomerCount/consumingCustomerCount/consumptionCents/orderCount/orderVolumeLitres/trend`；registered为当前在册，其他按期间。
- 排行读取`items/totalCustomers/hasMore/nextCursor/snapshotVersion`，items的`userId/displayName/detailAvailable/consumptionCents/orderCount/orderVolumeLitres`保持；CURSOR_EXPIRED清旧列表重拉，不混快照。
- 详情读取相同期间消费、笔数、升数、`currentDebtCents/debtAsOf/trend`，不可用`userList.detail`最近10条代全量。
- 趋势组件输入：`periodType/period/mode(people|consumption)/trend/selectedBucket/loading/error`；输出统一小写`modechange:{mode}`、`pointselect:{bucket}`、`showdata:{open}`，retry保持；组件不请求云、不自算人数总和。
- 正例：订单实收500欠200→消费700；回收200不重复加消费。`1102700`分→大金额`¥11,027.00`/胶囊`11,027`；未来null→未发生；`200223`分→`2,002.23`不拆位。
- 反例：先发10月后切9月，10月迟到覆盖9月；点消费只变按钮颜色；全部0变NaN；用全年度总额画每根日柱；把所有普通支出标红。

## 7. 必须保留

角色4/2/2/4和深链拒绝；财务无统计；admin确认与admin+finance终止旧权；所有写走既有云函数；软删除、tenant/身份隔离、无敏感日志。单击进入、移出取消、长按不再触发单击；账单整日分页/月分隔/锚定/返回恢复；下拉结束恰一次stopPullDownRefresh；状态组件、原图/会话备份与恢复证据；客户按ID、期间来源和无参默认月。

## 8. 验收与基线

回滚后X实跑：双解释器selfcheck均exit0、FAIL=0/WARN=1；pages190/0（含selfcheck）、consistency27/0；jade-stats21/0；jade-user107/0。旧DEFECT单列，不消掉它冒充修复。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -File tools/selfcheck.ps1
node tools/local-test/run-pages.js
node tools/local-test/run-jade-stats.js
node tools/local-test/run-jade-user.js
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-finance.js
node tools/local-test/run-ledger.js
node tools/local-test/run-requests.js
git diff --check
```

执行前核实脚本存在；历史套件文件名以仓库实际为准，不存在不得写PASS。补足R4 V0–V6；编号H01–H08、K01–K10、P01–P09、T01–T08、G01–G25、L01–L06和C01–C12全部有结果，未跑写未验证。JS-11原来仅断言事件发出，必须新增真实父子状态闭环测试，不能沿用它证明消费按钮可用。

**不再以`check-t2-lock.cjs` PASS当验收**。X负责后续校验工具，A不可修改旧锁来迎合实现。R3独有用例此次随回滚还原，重新实现时须恢复其仍有效的业务语义；取消的严格等分/断数语义不得复活。

## 9. 交付与停止

交`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-03-a-r4.md`：每个文件绝对路径/字节/SHA，逐项目标-实测-原图表，测试命令/退出码，旧ID→新语义，原图路径，未采集项。不得改旧A报告来抹去失败历史。A自测不是C审；X复验也不是用户真机验收。

## 10. 冲突报告

编号/基线/文件行号/用户决定或规范编号/输入步骤/实际与预期/现有证据/建议方案。不能为旧测试保绿而改掉用户决定；遇边界冲突保留diff，停冲突文件，交X裁定。

## X开工核对回执 · 2026-10-08

**结论：四项复述通过，JADE-03-A05-R4实施闸门开启，A可按本任务书开工。** 用户已转交A的复述，本回执即X放行，不再等待第二次确认。只放行当前包，不是实施验收或最终视觉通过。

| 复述项 | X核对 |
| --- | --- |
| 目标 | 与§2/5一致：R2起点、统计重建及三页共用容器；U-04允许长数增宽且不拆位/缩字，U-05仅统计纵向特殊；不扩到后端/排班/备忘/超管 |
| 文件 | 与§4逐项一致：24个既有文件；仅新增指定R4报告和本包证据目录。账单/订单JS只改展示派生；无白名单外修改、提交、部署或派发授权 |
| 契约 | 与§6/7一致：统计整数分/账面元，四action、0/null、期间及分页快照，父控mode和小写事件，角色/权限/租户/手势/锚定保持 |
| 验收 | 78条规则与V0–V6齐列；V0–V5由A实施及自测取证，V6只如实登记独立C审/真机状态，不能自审，也不需要自行派C；未采集不写通过 |

X本次独立实核（非仅采信A口述）：当前HEAD `bd3a40b5a64b56e383e22ee7c178194c2f79dce1`；回滚清单19/19 MATCH、A白名单24/24 MATCH；PDF SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`、HTML SHA256 `a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1`均MATCH。之后X仅提交本回执及状态文档，不改变生产基线。证据：`tmp/jade-a05-r4-rollback/start-gate.json`。

执行沿§5顺序：先K/P共同容器并测父布局，再统计抬头与期间文字、独行金额/客户分段、图表和真实消费切换，最后全包回归交回。颜色逐位置核、抬头金额保留¥和两位小数、胶囊用无¥精简格式，不能因旧测试改回用户已否决行为。遇越界需要按§10报告X；环境未验证如实交回，不伪造通过。
