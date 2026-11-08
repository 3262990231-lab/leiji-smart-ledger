# 墨玉任务 JADE-02-A · A · A03 订单与账面收口（UI-05/07/15/16/17/20/21/22）

## 1. 身份、版本、基线

A执行；规格JADE-1.1/T2；HEAD=`c4e0dc39e36520ba67be948303e5b5f97717ca22`（首轮已提交：`4cafba4` 候选＋`c4e0dc3` 收口记录；C 报告 `tasks/review-jade-01.md` 0/0/1 代码侧放行）。基线=提交后工作区（干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录保留）。
相关冻结：T2 PDF 6,516,285 B／`7fd86abc…`；runner `tools/local-test/run-jade-user.js` 138879 B／`93b11a6d…`（**基线**；若按§4修改其模拟器截图/测量段，交回时报告新字节/hash，由X在兼容闸门处一并重新冻结）；`project.config.json` 1367 B／`5547afb5…`（本包禁改）。
本任务由X出具、需求方转交；先按COORD-03复述，经X核对后才改代码。

## 2. 唯一目标

把订单与账面八面按 T2 PDF 收口到墨玉：**UI-05 共用订单、UI-07 财务账面/老板账单、UI-15 订单详情、UI-16 编辑订单、UI-17 完成并记账、UI-20 账目详情、UI-21 记一笔、UI-22 待确认**；并完成 DEV-06 的第一步——**旧账面能处理分析字段缺失、且不依赖分析数组计算小计**（为 B02 角色投影铺路；前端不得新增分析入口）。
不包含：云函数（B02 另包）、app.*/导航配置、统计/客户页（第3轮）、真机与多宽度。

## 3. 必读

项目根`C:/Users/180423/WeChatProjects/miniprogram-7/`内：AGENTS.md；[docs/76](../docs/76-todo.md)；[统筹](../docs/ui-redesign/coordination.md) COORD-01至04/06；[美术](../docs/ui-redesign/art-direction.md) ART-03（S0–S7）、ART-05（UI-05/07）、ART-06（UI-15/16/17/20/21/22）、ART-09；[开发计划](../docs/ui-redesign/development-plan.md) DEV-02（映射/字段）、DEV-03（权限）、**DEV-06（兼容收口顺序）**、DEV-10.3（F-04/05/08、V-05/06）；[首轮计划](../docs/ui-redesign/round-01-plan.md) §7 第2轮；[P3字号表](round-jade-01-a-p3.md) §6；docs/90坑8。
源码：`pages/staff/requests/{requests,detail}.*`、`pages/finance/summary/summary.*`、`pages/finance/ledger-detail/ledger-detail.*`、`components/complete-sheet/*`、`utils/ledger.js`；只读参考 `utils/status.js`、`utils/config.js`（FAB/THEME）。
测试：`tools/local-test/run-pages.js`（约399处订单/账面相引用）、`run-features.js`、`run-ledger.js`、`run-cases.js`。
T2 PDF 目标页（前7页为封面/色板/索引，每场景2页）：UI-05=S05 16/17（staff）、S08 22/23（finance）、S10 26/27（boss）；UI-07=S07 20/21、S09 24/25；UI-15=S20 46/47、S27 60/61、S35 76/77；UI-16=S21 48/49、S28 62/63、S36 78/79；UI-17=S22 50/51、S29 64/65、S37 80/81；UI-20=S30 66/67、S39 84/85；UI-21=S31 68/69、S40 86/87；UI-22=S32 70/71、S41 88/89。

## 4. 文件白名单与禁止项

| 绝对路径 | 范围 |
| --- | --- |
| `pages/staff/requests/requests.js/.wxml/.wxss/.json` | UI-05：墨玉外框＋秩序条目；搜索/筛选/分页/动作不退化 |
| `pages/staff/requests/detail.js/.wxml/.wxss/.json` | UI-15/16/17：详情/编辑/完成入口；权限与确认权不变 |
| `pages/finance/summary/summary.js/.wxml/.wxss/.json` | UI-07/21/22：账面/账单＋记一笔＋待确认；**移除排行/分析区**；缺字段容错 |
| `pages/finance/ledger-detail/ledger-detail.js/.wxml/.wxss/.json` | UI-20：账目详情；软删/确认限制不变 |
| `components/complete-sheet/complete-sheet.js/.wxml/.wxss/.json` | UI-17：完成记账浮层；提交链路不变 |
| `utils/ledger.js` | 完成记账口径/缺字段容错；不新增分析计算 |
| `styles/jade.wxss` | 仅新增本包变体类（管理密度44/16–18边距；令牌不散落） |
| `tools/local-test/run-pages.js` | 同步本包断言；**原ID与负例保留、数量只增不减** |
| `tools/local-test/run-features.js` | **仅当**后台汇总断言需同步（保留原ID/负例） |
| `tools/local-test/run-jade-user.js` | **仅模拟器段**新增订单/账面截图与测量（含为新图登记的静态守卫用例）；不得改动既有10图、P4失败场景、P5六面场景与全部既有断言；ID/数量只增不减。改动后X重冻runner hash |
| `tasks/delivery-jade-01-a.md` | 末尾追加“JADE-02-A03”段；原167508字节前缀逐字节不变 |

禁止：cloudfunctions、`app.*`、`utils/nav.js`、`utils/status.js`、其他pages/components、共享mock、`selfcheck.ps1`、`scale-map.js`（确需改先报X）、`project.config.json`、用户侧四页（P4/P5成果）、X文档与旧证据；不提交、不部署、不创建对话、不继续下一包。

## 5. 编号步骤

1. 核基线（HEAD/冻结指纹/当前四页状态），逐面对照PDF页表在报告补“PDF页→当前差异→文件→预期画面”短表后再动手。
2. UI-05 订单页：外框墨玉层叠＋白底单层秩序条目（客户名/状态标签；数量/期望时间；地址或备注摘要；详情＋当前主操作）；搜索/状态筛选/分页保留；状态色与欠款红分离；不堆多层卡片。
3. UI-15/16/17：详情→编辑→完成，按PDF半屏/小页结构；`接单`（pending）、`完成`（accepted）、`终止`（admin+finance）、`确认入账`（仅admin）条件与二次确认保持不变；完成记账仍走既有 `oilRecord.add` 关联链路。**修正前端权限显示缺口**：现 `detail.js` 的 `canTerminate` 写死 `isAdmin`，而云端自第21轮起为 admin+finance——按服务端允许状态（pending/accepted/done）把前端对齐为 **admin+finance**（staff 不可见）；三角色文案差异按实际权限呈现（老板完成页“管理员确认后入账。”、staff/finance“提交后等待管理员确认…”），不新增/缩减服务端许可。
4. UI-07 账面/账单：品牌→期间结余→收入/支出/待确认小计→期间筛选→待确认入口→按日流水→右下**唯一**“＋记一笔”（52px、右16、导航上16、安全区只算一次、列表尾预留≥84px、开弹层即隐藏）；**删除收入排行与年度统计图入口**（“财务无分析”，老板去统计页）；**抬头“本月/本年结余”切换保留**，但本年结余仅用 `annualOverview.balance` 纯标量（缺 `months/categoryBreakdown/ranking` 不报错、不渲染年度图）；角色文案：财务“账面”、老板“账单”。
5. UI-20/21/22：账目详情（订单账跳原订单、手工账编辑/软删/确认按原许可）、记一笔（收支/金额/分类/日期/备注、默认值来自旧流程、防连点）、待确认（财务只读、admin可确认；未确认不计收入）。
6. DEV-06 兼容：`overview.ranking`、`annualOverview.months/categoryBreakdown`、`userList.summary` 分析计数等**一律按可选字段读取**（`|| []`/缺省），小计只由标量 `income/expense/balance/pendingCount` 计算；新增“响应不含分析字段仍可用且小计正确”的负例。
7. 同步测试（§8），自测全绿后按COORD-06四行交回。

## 6. 契约与正反例

- 权限（DEV-03/DEV-06，均不变）：staff/finance/admin 的订单读取与既有动作按现规则；**终止=admin+finance**；**确认入账=仅admin**；`rankBy` 财务参数忽略且不返回排行；伪造 `role/rankBy` 不改变结果。
- 分页：按日整日分页、待确认混排与“日卡合计不含待确认”契约不退化；详情返回保留筛选/期间/位置。
- 金额：本包仍用旧单位“元”的字段；显示货币符号/分组/负结余；不把分/元混用；不新增统计字段。
- 年视图：保留本年结余**标量**切换（DEV-06 已为 finance 保留该标量），删除排行与年度统计图入口；反例=用 `months/ranking` 驱动版面、或保留统计图入口冒充“财务无分析”。
- 正例：finance 的 overview 只给标量也能渲染三小项与日流水；admin 旧端字段完整兼容。
- 反例：为对齐视觉新增排行/分析入口；把缺 ranking 当失败或空白页；改确认/终止权限；删除既有负例。

## 7. 必须保留

第25轮交互底座与口径：tap-feedback（单击/双击/长按契约）、pull-ball、账面“删置顶待确认卡＋待确认混入流水（日卡合计仍不含）＋一列内确认＋备注占位”、订单“删确认入口/删返回键/详情默认编辑”、绿色主题与状态/欠款分色；F-04/05/08、V-05/06；用户侧 P3/P4/P5 已验收成果（含失败toast/黑色完成取消/具体日期/内容较长）不回退；四格与两格导航不动。

## 8. 验收

离线（A必须全跑并交原始输出；X复验重跑）：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1   （exit0、FAIL=0；WARN允许既有）
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-pages.js      （原152 ID保留、数量只增不减、0失败）
node tools/local-test/run-jade-foundation.js / run-jade-progress.js / run-jade-user.js  （不回归：54/66/100）
node tools/local-test/run-features.js / run-ledger.js / run-cases.js    （0失败）
git diff --check
```

新增断言至少覆盖：分析字段缺失负例（overview/annualOverview 无 ranking/months 时页面可用、小计正确）；FAB 唯一/52px/末条不遮挡/弹层隐藏；终止=admin+finance、确认=仅admin、`rankBy` 忽略；按日分页与待确认混排不退化；订单条目单层与状态/欠款分色。
微信视觉（X复验执行；A环境允许先自跑一次）：`--simulator` 现有10图不回归；A在模拟器段为订单/账面新增截图（订单列表/详情/完成、账面/账目详情/记一笔/待确认）并登记，X逐面对照PDF页表。
未采集照写：真机、320/375/430、系统大字/读屏、键盘。

## 9. 交付与停止

交付：白名单内源文件＋`tasks/delivery-jade-01-a.md`追加“JADE-02-A03”段（原前缀逐字节不变）＋全部命令实际输出；四行格式。发现范围外问题报告X（尤其云函数字段实际形状），不自行修。交回后停止，不自动进入下一包。

## 10. 冲突报告

编号／基线hash／文件行号／观察事实／与哪条规范冲突／已排除什么／需要X决定什么。示例：若某分析字段实际仍被旧逻辑强依赖，先按DEV-06兼容原则改前端并在交回列明，不能以“后端先改”倒序开工。
