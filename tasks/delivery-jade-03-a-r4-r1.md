# JADE-03-A05-R4-R1 · A定向修复候选，双selfcheck闸门未通过

## 1. 结论、授权与停止位置

2026-10-08，A完整前端。完成R4-X02/X03/X04的源码修正及X05已冻结的账号本地三筛选，交回**源码＋作者离线候选**，不宣称X复验、视觉完成、C审或发布通过。

- 起点是X接收的当前未提交R4候选，不回滚。开工24文件＋旧报告25/25字节/SHA MATCH；本包实际只修改授权9文件，其中6个生产前端文件、3个离线测试/fixture文件。
- 最终11条命令均实际执行：八套Node用例和diff检查共9条退出0；双解释器selfcheck各退出1。已定位为扫描X现有数组证据的误报，但**硬闸门仍未通过，不将诊断解释成PASS**。
- 原15个非R1授权R4候选逐字节保持，旧报告110036B及SHA保持；新产出只有本报告和tmp/jade-a05-r4-r1目录。原失败历史、X工具/证据、76/77/80、规范、旧锁均不改。
- 本包没有连接/注入微信会话，没有运行--simulator --r4，没有重编译或尝试恢复当前未知session。R4-X01环境/恢复三事实仍未知，交X负责。
- 未提交、未部署、未做云端MATCH/真实权限探测；未派代理、未创建/消息其他对话，未继续下一包。A的作者自测与文件读回不能代替独立复核。

任务依据：R1任务书（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-03-a-r4-r1.md`） §1–10，原R4 §2–9及更新后的G04/G08/G25/L02/L03。收到本明确小包即可实施，不重复等待开工授权。lc-jade-delivery与lc-jade-art用于限定A前端所有权、等价样式/令牌、用户U-09和证据分层；iteration技能的泛化收工建议不覆盖本包“不提交、不部署、不改76”的明确限制。

## 2. 基线、输入与保留证据

本包开工及最终核验HEAD均为 `db77f66b7bfdd2d5c018299be0fa610c63b77a3e`；本包未创建提交。开工记录：start-evidence.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/start-evidence.json`）；最终24文件及旧报告记录：final-evidence.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/final-evidence.json`）。最终9项有变化、其余15项无变化；原报告SHA和五个开工输入均再次核对未变。源稿PDF/HTML本轮只做指纹重核，不重复读图，不以源稿或旧图当微信实图。

| 输入绝对路径 | 字节 | 当前SHA256 |
| --- | ---: | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-03-a-r4-r1.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-03-a-r4-r1.md`） | 7441 | `ee97cbeccaa1b2da2e3db4897a0d14f78d509c491cdc4f0dcce46c5e1271b2be` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-03-a-r4-x-intake.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-03-a-r4-x-intake.json`） | 10789 | `41e46c11cdd4cc40a474d1b220970d965fc29f201a7d51258f6c7ad620ea3b8f` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-03-a-r4-x-review.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-03-a-r4-x-review.md`） | 7035 | `ce8a373b6a2e46f309fe85d5af163fa21d03d9e381e17cad4aa5ef33fac86de7` |
| C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/visual-standard-r4.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/visual-standard-r4.md`） | 24842 | `76f9238b04fac7fc031b31e83148cd8e7598a317200c61f926f8c966b9eba5e0` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-x-review/counterexamples.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-x-review/counterexamples.json`） | 1054 | `4c626ba5bb4ec18bd7c1a266260afbe60a685bacfd44982a78c54074b08b82e0` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-03-a-r4.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-03-a-r4.md`） | 13150 | `b1686076bfcaa3afc1df84ec2a481cc5e7e3ebc0b8ada86cee3977b4cc8b3318` |
| C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/t2-page-standard-index.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/t2-page-standard-index.md`） | 673888 | `27307413718f114e21a380b8caf51aa6f6a77adcc1640f8eda791b3cec1eb768` |
| C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.md`） | 28251 | `f0f3bc29c1a1bb0d0fd93a2c8e68fbc01f9bbcd11343acbdf0823b9f40325a95` |
| C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.md`） | 50253 | `237f611b37be68e3f90926d831a9b5dae7cfad29cd823ecfaf9a6178c85b0cf1` |
| C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/coordination.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/coordination.md`） | 17887 | `9e1722499bfd163ea4a2b7dfa5a79bd2bb140fc16ffdc5acfcacac292927b1a1` |
| C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/error-history.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/error-history.md`） | 50769 | `f9e8485483d5f69cf3378f2ee81f1a61d5c7b8011394be8bb72d0b9bdc6b143d` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-x-review/offline-results.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-x-review/offline-results.json`） | 1776 | `5c398d829b756ca18867f32f652d244c864cd8abdce2e6a7e4450fd132db7804` |
| C:/Users/180423/WeChatProjects/miniprogram-7/output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf`） | 6516285 | `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a` |
| C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/jade-selected-preview.html（本地未公开证据：`C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/jade-selected-preview.html`） | 86400 | `a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1` |

旧报告只读且保持：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-03-a-r4.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-03-a-r4.md`），110036B，SHA256 `dc8bed3b87a188df00192a4cafd91961224590352404e595bb23cfd998b9ae8f`。其当轮11/11退出0是历史证据，不适用于当前含X新证据的工作树；本轮当前结果见§6。旧报告当时L02待冻结已被本包U-09明确决定替代，但不回写旧报告。

原图定位仍沿原R4报告：PDF16/20/22/24/26/28/30/90/96/98/100/102/104页及文字页；对应49场景/原图索引保持。本R1不新增微信截图或源图裁剪，实际同状态比较仍欠缺。

## 3. 九个实际改动：旧候选 → 本版

这里的“旧”是X入库的R4候选快照，不是HEAD历史基线。每个旧值与新值均按原始字节取SHA；生成的逐文件diff可复查，不用git整棵历史diff冒充本包增量。

| 实际改动绝对路径 | 旧→新字节 | 旧SHA256 | 本版SHA256 |
| --- | ---: | --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js`） | 33586→34171 | `ead328679e68b23043152cc9ea5f7fc6aff3eae1528ec5a83e9ec1e40593dff4` | `fea74137970e7db9d72326f0e52a7854d3c55fcff9f87c0e53a7e5b375709ac9` |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss`） | 32521→32937 | `f610dea5dd94e3f202ec9f02a49ff8a89e06daf99aaf4107313480c366e34bac` | `7276f825f2cf4aba10ea12d2e31119e6fb9cf38d8b88a6da29c718d1f571aa26` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.js`） | 12993→16342 | `a2e82aa7d2c23eccdc5c5b7a6224c720f323a31b43b2cd038b381a2e6cd44b03` | `3e8961e35ad61a0597adf70bfee74639e00745d74f5daf5d62e66910491a0b7b` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxml（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxml`） | 7495→8681 | `eeed69a5d2bf8bf77205ef6708a631f71803578f59bc0a8fa9242c26d0e9b17f` | `60cf6688bfeca04de47e010406c7a88b2e285f19ea18c80680f1a67fb46524fc` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxss`） | 2706→3035 | `edea299ab09d59edd0857ddd5b8a9fe612351342da06eff65115130c0ecae0f3` | `c5f7102b1b7645bf234a8a361aa0fe46d6577ddc06d0cd10e2dc4ed9fd55d3fa` |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/statistics.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/utils/statistics.js`） | 21763→22333 | `147ff31aadf50a452ea4dd493b02d68a51954ac35c52eaad2d860b83de77d653` | `72e27f1512e48db52d064c23c9c5c39e5c5420aa2946e95fc30222614386b9ec` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js`） | 440160→442206 | `3d3f62d0537c84878a2c2b889d47e4315da3c86460137cb17184faf88bb3939a` | `ea0efe572b3546407a76f56bf00aec634047540d17298dc7d7db11a1c95d1fd4` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js`） | 35947→46444 | `c5234ede1a47e1b502261181f71138275d3a3cfbf8b061ad1187e7855812cf97` | `324a9a6ce910d99a76823ef6e2e517177f467e6082542797cbf295577ccb9336` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js`） | 210574→213533 | `43029f76beae13a81b9ba21ab67823452cb66cff69ea68e4389efd11df9a8af4` | `b33a42cdf7f56e32dd2deb44643db2fc88adf09e05b92e9a54d4e6531be9c19c` |

| 文件 | 仅本包差异 | 旧候选对照diff |
| --- | --- | --- |
| pages/finance/ledger-stats/ledger-stats.js | 轴刻度改用独立精度辅助；按12px刻度文字宽度增加轴边留白，不裁数/缩字；不改整数分、桶、期间请求或柱高比例。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages__finance__ledger-stats__ledger-stats.js.diff`） |
| styles/jade.wxss | 详情数值完整等价19px声明；仅新增客户筛选公共14px/令牌颜色限定规则。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/styles__jade.wxss.diff`） |
| pages/admin/users/users.js | all/debt/new已加载视图与选中状态派生、上海本月边界、返回保存、追加/搜索/刷新重算；源分页和角色请求不改。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages__admin__users__users.js.diff`） |
| pages/admin/users/users.wxml | 搜索后/列表前三筛选、已加载/当前匹配提示、visibleList及匹配空态；more移出有行分支。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages__admin__users__users.wxml.diff`） |
| pages/admin/users/users.wxss | 三筛选44px/圆角10/换行及必要间距；不增加页级font。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages__admin__users__users.wxss.diff`） |
| utils/statistics.js | 仅新增并导出axisTickText；formatCents/yuanText/plainMoney和业务adapter原值保留。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/utils__statistics.js.diff`） |
| tools/local-test/run-pages.js | 仅追加P-195/P-196，原190项和执行器逐字保留。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/tools__local-test__run-pages.js.diff`） |
| tools/local-test/run-jade-stats.js | 仅追加JS-32至JS-38，原31项和执行器逐字保留。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/tools__local-test__run-jade-stats.js.diff`） |
| tools/local-test/run-jade-user.js | 追加JU-108至JU-110隔离VM正反例；只读mock先分派action；原107项及备份/清理/所有权守卫保留。 | 完整diff（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/tools__local-test__run-jade-user.js.diff`） |

## 4. 针对性修复与修复前后实证

### 4.1 X02 · 年度万元刻度及非退化轴

原万元轴把元刻度先变成“万元分”并四舍五入，再走固定两位金额器。20元收入/10元支出导致上限、半量和0全显示0。现使用axisTickText只格式化显示轴单位，按量级保留必要小数；原图轴上限仍为可见桶max向上取整并至少1元，不用期间总额、不把数据变0。

真实页面drawBars离线调用记录（不是微信Canvas实测）：

| 输入金额 | 年度轴（万元，上限/半量/0） | 月度轴（元） |
| --- | --- | --- |
| 0元 | 0.0001 / 0.00005 / 0 | 1 / 0.5 / 0 |
| 1分 | 0.0001 / 0.00005 / 0 | 1 / 0.5 / 0 |
| 1元 | 0.0001 / 0.00005 / 0 | 1 / 0.5 / 0 |
| 20元（支出10元） | 0.002 / 0.001 / 0 | 20 / 10 / 0 |
| 10000元 | 1 / 0.5 / 0 | 10,000 / 5,000 / 0 |
| 2345678.9元 | 234.57 / 117.28 / 0 | 2,345,679 / 1,172,839.5 / 0 |

JS-32覆盖年度/月度六档金额，非零刻度严格可区分。全0保留原暂无收支空态与非退化轴；未来occurred=false/null仍不伪画0，精确¥元点读、12px字体和两组向上柱保留。

精度恢复后另发现完整小数/长数可能超过原30px标签定位。JS-38在280×140模拟Canvas、7px/字符测宽条件下先复现：全0年度半量“0.00005”左界为-19。现按真实ctx.measureText（无该API时保守字符估宽）只扩轴边，保持右对齐、12px、至少2px左留白；同用例半量左界=2，柱位仍在绘图区。该离线measureText替身及回退不是实际字体测量，四宽实图必须由X后续核验。不改变原始分、桶、请求、max或柱高数学比例。

修复前stats-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/stats-before.log`）：原31项PASS，新增5项FAIL；轴留白新增反例stats-gutter-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/stats-gutter-before.log`）：37 PASS / 1 FAIL；最终jade-stats-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-stats-final.log`）：38/0。

### 4.2 X03 · 详情新语义类等价恢复

新值类完整恢复：margin-top:8px、font-size:19px、font-weight:600、line-height:1.3、正文色#203129、font-variant-numeric:tabular-nums、white-space:nowrap。标签维持13px/400/1.5/muted #5D7066；更具体的value--debt仍覆盖为#C5221F。无jade-stat__旧类回流、无页级font、无详情全页重构。

P-195在修改前明确失败（原值15px且缺间距等），修复后通过；P-56也保持通过。pages-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages-before.log`）：190 PASS / 2 FAIL；pages-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages-final.log`）：192/0。这是声明和静态级证据，实际computedStyle/窄屏长数仍未采集。

### 4.3 X04 · 只读fixture先按action分派

r4ReadonlyFixture自包含，既供隔离VM离线测试，也作为原runR4Runtime安装函数；离线测试不调用mini、不安装真实mock、不改真实session。

- userList.detail先返回既有user/recent内容，使用既有userList的ok/data成功信封；合法请求只有userId、没有period仍成功。
- 只有statistics.moneyOverview/customerOverview/customerRanking/customerDetail才检查字符串period及year/month格式并构造原桶数据；月份天数使用UTC取值，年度12桶。原fixture值未充当真实云数据。
- 未知action及写action在period解析前记录rejected并返回FIXTURE_READONLY；缺失/非法统计期间返回FIXTURE_INVALID_ARGUMENT；均不TypeError、不回退真实云。
- JU-108/109/110用序列化后的实际被安装函数，在隔离VM检查详情、四统计action月年正例、非法期间，以及statistics.unknown / userList.deleteUser / oilRecord.add / other.detail拒绝；realCalls=0、pending归0。JU-110同时核实际runner安装同一函数，不只检查helper名称存在。
- 原107个用例包括恢复/所有权保护逐字保留；runtimeContext/saveRuntimeSession/cleanupRuntime及原专线保护不动。R4专线除mock安装替换外、其finally恢复段也逐字保留；具体比对见§7。

修改前user-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/user-before.log`）为107 PASS / 3 FAIL，三个新增用例均复现“Cannot read properties of undefined (reading 'slice')”；修改后jade-user-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-user-final.log`）为110/0。修正fixture不能自动解决X01环境或恢复未知，本轮绝无真实session重放。

### 4.4 X05 / U-09 · 全角色已加载账号三视图

UI位置：原搜索区下方、账号列表前；按钮“全部／有欠款／新注册”，值all/debt/new，默认all。44px最小高/宽、公共14px/400、10px圆角、gap8、flex-wrap；选中主绿#2D6A55＋白字，未选青瓷#DFEBE4＋主绿字。沿原jade-main-work边界，没有挤入统计页、改管理工具或新加页级字号。选择状态单独派生并用于class/aria-pressed，避免旧类扫描器把all/new条件字符串当成类名；不改检查器、不补虚假样式。

| 冻结口径 | 本版行为/实证 |
| --- | --- |
| 只筛已加载 | 页面显式“仅筛选已加载账号 · 当前匹配M人”；标题“账号列表（已加载N人）”。M来自visibleList，N来自原list，不等于后端total或统计客户数。 |
| 全部/角色 | 不附加role请求参数或user-only过滤；源数组客户/员工/财务/管理员四角色保留。JS-33全选仍7条，原list引用、total/page/hasMore不变；切筛选零额外云请求。 |
| 有欠款 | 仅当前total_debt有效有限正数；数值1、数值字符串0.01匹配；0/负数/空或非数/布尔true/Infinity不匹配。不用历史欠款、结清额或消费替代。 |
| 新注册 | Date.now当前时刻＋UTC偏移8小时确定上海自然月，再构造[start,nextStart)；要求created_at有限且≤now。毫秒数、Date、可解析日期字符串兼容；无时区ISO按上海解释，ISO非法日历明确拒绝，不溢成下月。缺失/null/无效/未来排除。 |
| 月首/跨年 | JS-34以UTC2026-09-30 16:05（上海10月1日）及UTC12月31日16:05（上海2027年1月1日）验证：start-1不匹配，start/Date/ISO/now匹配，nextMonth及now+1不匹配；另测常规10月20日。 |
| 源分页 | list/total/page/hasMore由原服务端响应保留，另派生visibleList/matchedCount/hasMatchingRows。原关键词服务端请求无新增filter/role云参数；缓存仍保存源列表。 |
| 零匹配继续加载 | 空态“已加载账号中暂无匹配”；hasMore按钮独立放在有行block之外，无匹配仍可点加载更多。JS-35第一页0匹配、hasMore=true；原onLoadMore追加第2页后源2条/匹配1条/page2。 |
| 搜索/清空 | 原输入APIonKeywordInput→onSearch重拉第1页，保留当前筛选，不扫描全表；清空搜索维持原操作并不重置筛选。 |
| 下拉/追加 | 追加成功后按当前筛选重算；下拉先重算当前月，再按原三请求流程替换第一页，stopPullDownRefresh一次。JS-35覆盖成功，JS-37覆盖跨月网络失败：原账号仍1条、匹配清0、筛选new保留。 |
| 返回/滚动 | session中保存keyword/filter/scroll；缓存复显、onShow及新实例onLoad重算。JS-36以上海10月末→11月首回页，new保留、scroll321保留、源账号保留但当月匹配0。 |
| 权限/手势 | 原guardAdmin、身份票、迟到响应、按itemId进入详情、bind:dbltap别名、归属操作许可不改变；失权清空派生数组以免旧内容回显。 |

P-196覆盖结构/空态/more可达/局部布局，JS-33–37通过实际页面输入API覆盖筛选、角色、日期、分页、搜索/刷新/返回。四宽、大字、真实按钮热区及单击进入详情必须再跑微信，不把上述模拟输入称真点击。

## 5. 更新规范逐项交回及其他边界

| 更新条目 | 本包目标与源码/离线结果 | 微信实测结论 |
| --- | --- | --- |
| G04 / X02 | 动态精度万元刻度＋完整轴边留白；JS-32/38通过，12px源声明保留 | 未采集 |
| G08 | 0/1分非退化轴、未来null原语义保留；原相关用例及JS-32通过 | 未采集 |
| G25 / X03 | 详情新类19px完整等价声明、债红覆盖、P-56/P-195通过；不重构详情 | 未采集 |
| L02 / U-09 / X05 | 已加载三筛选及计数/上海本月/分页/返回完整派生；P-196、JS-33–37通过 | 未采集 |
| L03 | 本包不改变R4 pendingCount从data.list派生及0态；P-194/原JU相关语义保留 | 正/负微信运行未采集 |
| X04（取证实现） | 无period详情/非白名单拒绝/合法月年与非法期间离线通过；保留恢复守卫 | 本包禁止运行 |
| X01（环境/恢复） | 不推断原因，不注入或覆盖未知状态 | 未解决，交X |

UI-05/07共同K/P容器、U-04长数增宽与U-05统计纵向特殊、统计抬头期间文字、独行分段、受控消费mode、小写事件、整数分/账面元、0/null、排行快照、租户/角色/业务写操作均不新增改动。UI-09新增显示筛选，UI-23只恢复原样式等价边界；UI-01及其他页面仅公共样式相关离线回归，不宣称全站视觉复核。原R4全78项表保留在旧报告，其未采集状态没有被本R1局部PASS改写。

## 6. 强制11命令：实际结果与完整输出

运行根：`C:/Users/180423/WeChatProjects/miniprogram-7`。最终一轮开始UTC2026-10-08T08:38:32（北京时间16:38:32），仅离线。命令参数按原R4 §8，不加--simulator、--r4等运行参数。run-offline.cjs（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/run-offline.cjs`）捕获stdout＋stderr原文，不靠裁切摘要宣布通过；总编排exit1是因为两条selfcheck退出1。

| 完整命令 | 实际退出码 | 结果 | 全部输出原件（字节） |
| --- | ---: | --- | --- |
| `powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | 1 | FAIL=1 / WARN=1；usingComponents扫描X结果数组误报；NOT READY | selfcheck-powershell-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/selfcheck-powershell-final.log`）（3145B） |
| `pwsh -NoProfile -File tools/selfcheck.ps1` | 1 | FAIL=1 / WARN=1；同一反例；NOT READY | selfcheck-pwsh-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/selfcheck-pwsh-final.log`）（3198B） |
| `node tools/local-test/run-pages.js` | 0 | PASS=192 / FAIL=0（含P-56、P-195、P-196） | pages-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages-final.log`）（51882B） |
| `node tools/local-test/run-jade-stats.js` | 0 | PASS=38 / FAIL=0（原31＋新增7） | jade-stats-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-stats-final.log`）（10160B） |
| `node tools/local-test/run-jade-user.js` | 0 | PASS=110 / FAIL=0（原107＋新增3；仅离线） | jade-user-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-user-final.log`）（14221B） |
| `node tools/local-test/run-jade-foundation.js` | 0 | PASS=54 / FAIL=0 | jade-foundation-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-foundation-final.log`）（4112B） |
| `node tools/local-test/run-jade-progress.js` | 0 | PASS=66 / FAIL=0，MOCK_ONLY | jade-progress-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-progress-final.log`）（5472B） |
| `node tools/local-test/run-jade-finance.js` | 0 | PASS=11 / FAIL=0 | jade-finance-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/jade-finance-final.log`）（2336B） |
| `node tools/local-test/run-ledger.js` | 0 | PASS=43 / FAIL=0 | ledger-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/ledger-final.log`）（9352B） |
| `node tools/local-test/run-requests.js` | 0 | PASS=67 / FAIL=0 / DEFECT=0 | requests-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/requests-final.log`）（14697B） |
| `git diff --check` | 0 | 退出0；只有既有LF→CRLF提示，无空白错误 | diff-check-final.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/diff-check-final.log`）（2675B） |

执行索引：test-results.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/test-results.json`）包含每条实际开始时间、耗时、退出码/信号、日志路径和字节。第一次完整命令也保留于test-results-full-first.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/test-results-full-first.json`）及*-full-first.log，没有擦除首次FAIL/WARN。

双selfcheck内置用例当前实际为：privilege40 PASS/0 FAIL/1既有DEFECT；features25/0；pages192/0；services11/0；requests67/0；records41/0；ledger43/0；session18/0；probe-retry7/0；config/cloud27/0/UNKNOWN0。DEFECT=1仍单列，不消掉它冒充修复。正式selfcheck当前JS语法167/0、JSON141/0、路由/文档/函数/密钥/图片均通过，WXML43与WXSS43平衡通过；唯一FAIL在§10扫描usingComponents，另1个dead-feature既有WARN。

### 6.1 新边界冲突 R1-A-CONFLICT-01 · selfcheck对X证据数组误报

- 具体文件/行：selfcheck.ps1（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tools/selfcheck.ps1`） 第51、70行递归枚举JSON，只跳node_modules/.git/.cache；第295–307行把$j.usingComponents及其PSObject.Properties当组件声明。
- 触发原件：X offline-results.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-x-review/offline-results.json`），SHA256 `5c398d829b756ca18867f32f652d244c864cd8abdce2e6a7e4450fd132db7804`，根为11记录的System.Object[]。11条记录都没有自身usingComponents属性。
- 可重现步骤：正式双selfcheck；另用probe-selfcheck.ps1（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/probe-selfcheck.ps1`）只读解析上述原件、读取$j.usingComponents并枚举其PSObject.Properties。双解释器诊断均exit0，原件零修改。
- 预期：离线证据数组不是小程序组件配置，不应产生组件缺失错误。实际：PowerShell缺失属性的数组成员展开得到11个null组成的数组，整体为truthy，随后Count/Length/LongLength=11、Rank=1、SyncRoot空白、IsReadOnly=False、IsFixedSize=True、IsSynchronized=False被误当组件路径。
- 正式错误样例：“offline-results.json: 11.js missing”、“1.json missing”、“False.wxml missing”。没有证据表明真实usingComponents依赖缺失；诊断不是通过闸门的替代品。
- 诊断原件：selfcheck-counterexample-powershell.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/selfcheck-counterexample-powershell.json`）、selfcheck-counterexample-pwsh.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/selfcheck-counterexample-pwsh.json`）及对应完整log。与正式两份退出1日志一起提交。
- 边界：selfcheck、X证据/清单/规范均非A白名单，按R4 §10交X处理。**未改检查器、未把X证据移走、未删记录、未新建假11/False组件、未降低测试条件**。建议X决定正确限定配置扫描/验证对象类型等处理，之后再按原11命令重验，不由A越权实施。

### 6.2 复现顺序与作者新测试纠错

| 阶段 | 观测结果 | 原件 |
| --- | --- | --- |
| 新例先行、未修生产：pages | 190 PASS / 2 FAIL，详情等价与筛选结构反例均红 | pages-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages-before.log`） |
| 新例先行、未修生产：stats | 31 PASS / 5 FAIL，小额轴及4组筛选行为红 | stats-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/stats-before.log`） |
| 新例先行、未修fixture：user | 107 PASS / 3 FAIL，均暴露period.slice异常 | user-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/user-before.log`） |
| 第一版修复：pages/user | 192/0、110/0 | pages-first.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/pages-first.log`） / user-first.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/user-first.log`） |
| 第一版修复：stats | 35 PASS / 1 FAIL，JS-35误读新测试计数器字段 | stats-first.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/stats-first.log`） |
| 计数器纠正＋跨月刷新失败用例 | 37/0；未为计数器错误修改生产代码 | stats-second.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/stats-second.log`） |
| 增加轴边裁数反例 | 37 PASS / 1 FAIL，JS-38红 | stats-gutter-before.log（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/stats-gutter-before.log`） |
| 完整首轮 | 9命令退出0；双selfcheck退出1/WARN2 | test-results-full-first.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/test-results-full-first.json`） |
| 最终完整轮 | 9命令退出0；双selfcheck退出1/WARN1；stats38/0 | test-results.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/test-results.json`） |

辅助审计查找标记和PowerShell诊断哈希调用也有作者工具纠错，完整说明见evidence-tool-corrections.md（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/evidence-tool-corrections.md`）。不隐藏新用例错误，也不把修测试计数器说成业务修复。

## 7. 原用例语义、文件保护与未改候选指纹

source-audit.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/source-audit.json`）记录12/12比对通过。除原ID集合无缺失，还直接比较X候选源片段：

- pages原190项前缀、原执行器逐字保留，仅在执行器前追加P-195/P-196。
- stats原31项前缀、原执行器逐字保留，仅追加JS-32–38。
- user原107项（含恢复/隐私/身份竞态）前缀逐字保留；runtimeContext/备份/清理/所有权和原专线逐字保留；R4专线除安装mock函数一处替换外，其余包括finally逐字保留。
- 开工输入5项当前字节/SHA未变；生成9个旧候选→当前diff供X逐项审阅。git diff --no-index在有差异时退出1是正常取diff，不写成失败或测试PASS。

词法ID清单：pages190→192、stats31→38、user文件内110→113。user的词法数包含3个其他测试引用，实际执行数是107→110；不把词法数量冒充执行数量。

| 新ID | 新增语义 | 证据 |
| --- | --- | --- |
| P-195 | 完整19px等价声明、标签/欠款覆盖、无旧类/无页级font | pages-final.log，作者静态 |
| P-196 | 三筛选位置/44/14/r10/换行、范围文案、空匹配more独立可达 | pages-final.log，作者静态 |
| JS-32 | 实际drawBars小额/0/跨万元的月年非退化刻度 | jade-stats-final.log，模拟Canvas |
| JS-33 | 实际loadList＋筛选API：正欠款边界、全角色、源分页不变、零额外请求/选中状态 | jade-stats-final.log |
| JS-34 | 上海月首、跨年、UTC跨日、Date/数值/ISO、缺失/无效/未来 | jade-stats-final.log |
| JS-35 | 0匹配加载更多、追加重算、输入搜索回1页、下拉保筛选/stop一次 | jade-stats-final.log |
| JS-36 | 回页跨月重算、新实例还原筛选与滚动 | jade-stats-final.log |
| JS-37 | 跨月刷新网络失败时也重算已加载匹配 | jade-stats-final.log |
| JS-38 | 测宽条件下完整刻度不越画布左界，字体不缩、柱仍在绘图区 | jade-stats-final.log |
| JU-108 | 无period合法详情信封与user/recent成功 | jade-user-final.log，隔离VM |
| JU-109 | 未知/写动作先只读拒绝、无TypeError/真实云回退 | jade-user-final.log，隔离VM |
| JU-110 | 四统计action合法年/月、缺失/非法period、实际安装同一函数 | jade-user-final.log，隔离VM |

15个非R1授权R4文件当前值与X入库旧值全MATCH（这是候选未改，不是视觉通过）：

| 未改文件绝对路径 | 字节 | SHA256（旧值＝当前） |
| --- | ---: | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml`） | 11100 | `8c5864469b1a1a1ea9b433c513fc4d0d1f072cc157ad0ab863ee81b8b35e6d8a` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxss`） | 4048 | `4c883ff2dbc1adb44a423856dd1552bcc2cfed1df4bb63fd57a2198dfd0e981b` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.json`） | 477 | `c936c099a63a63359377c938ea5aee6a369845c2cd83969ac2173a4498f290f1` |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.js`） | 15096 | `acbf01bd73c132db94b6861cf92ed32c9e67f2fd4226f7770e81ff38cf404ce6` |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxml（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxml`） | 2994 | `7fdec4a2b833962ea11d86d8eb0f1dd53c015202f2b80afba1cbbe863707d719` |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxss`） | 2742 | `20e39cdf6427317c08044121a3721ab0b4e0e3c73029d96d0609f67c143f4970` |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.json`） | 106 | `19a6f2a5c6f83abd68de4f0330358114912964a5d3f5803ca15daac45c4c6cd8` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml`） | 11705 | `c7aa10715d2f8bc66f916f405e1e91a64e6bdd9e39225f61c6e12f13a19e62fc` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxss`） | 16414 | `7038650993ed7899d88108ff9f564276546f3a1595880991f31755e02fd2a2aa` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js`） | 70374 | `23630f527e0ec914550107e14436f20177704487b46404b9dfdb8bf0c53890c6` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml`） | 7822 | `4cfc98234941f91b30f6fea26c3fede5d12befe1a87d3156da09fa8e5ea1262e` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxss`） | 6946 | `abf9c2dd4cb4e2a021ed8d5002b552b93b75bb8f9e6ba2904188fd5b2c7b2b1d` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js`） | 52031 | `5fa79acc4b997900494bf3f7cf13bb4cc787130803d90f0214721439959740a9` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/user-detail/user-detail.wxml（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/user-detail/user-detail.wxml`） | 9502 | `5ad91be9df795a267879f13469505b17e7bd14425dd1085e21ce49d1d0664625` |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/user-detail/user-detail.wxss（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/user-detail/user-detail.wxss`） | 2562 | `e76e754c08ce5ed127d03d392461b46b4f7d03683389f6af21677494cc37cc9e` |

## 8. 未采集/未验证矩阵（不降低V1–V6）

| 门槛/项目 | 本R1证据 | 未完成与责任 |
| --- | --- | --- |
| V0 来源/边界 | 原稿两hash MATCH、旧候选/报告核对、9个授权增量、15文件未变 | 仅源码来源与范围，不是UI验收 |
| V1 共享几何 | 原离线几何语义保持；新筛选布局、轴留白离线例通过 | 320/375/390/430的实际三页默认/长数、首末卡/导航、44热区与四宽筛选均未采集，X安全取证 |
| V2 颜色/字体 | 19px等价声明、14px筛选令牌、12px轴源代码，P-56等通过 | 微信computedStyle、Canvas实际字体/颜色、继承与内联覆盖、大字模式未采集 |
| V3 真点击 | 作者模拟真实输入API、父子旧例、隔离fixture通过 | 微信年/月/粒度、消费切换、点图/展开/排行/返回、三筛选/more/详情、申请正负态未采集 |
| V4 同状态原图 | PDF/HTML指纹重核，旧原图路径不改 | 本R1微信截图0张，运行测量0条；同状态差异判定未验证，不用HTML/源稿顶替 |
| V5 全回归 | 全11命令实跑，9退出0，原语义保留 | 双selfcheck退出1仍为闸门冲突，X处理后必须重跑，不以其余PASS抵销 |
| V6 C独立审 | 本轮未安排，无独立C报告 | A不自审；X复验也不是C审，需后续独立C |
| 真机 | 未采集 | 设备型号/OS/微信版本/大字设置/物理点击与显示均未采集，用户后续验收 |
| 云端 | 未执行 | 无部署/云MATCH/真实越权探测新证据 |
| 会话恢复三事实 | NOT_RUN，禁止注入/恢复未知session | backupObserved、restoreVerified、postCleanupResidue不能本轮确认，仍由X处理X01 |

历史R4 runtime原件：历史runtime-result.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4/jade-a05-r4-runtime-73JsIF/runtime-result.json`）。旧报告记录：曾备份/安装后reLaunch超时；后续未再观测到备份，backupObserved=null、restoreVerified=null、postCleanupResidue=unknown、cleanupPostCheck=null。这些是历史观测，不是当前会话现场状态，也不能据此认定已经完整恢复或确定超时原因。本包未重读/操作实际微信现场。

## 9. 产出原件与交接

全部本包证据文件的绝对路径/字节/SHA见artifact-inventory.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1/artifact-inventory.json`），索引本身12153B、SHA256 `f821d4fdfe6ad164afdad123bbb8158c5ea0779f772a9cb29a63a5c7a7bc9c8a`。包含最终11份完整日志、修复前/首次修复/首次完整日志、双解释器只读反例、启动/最终指纹、12项语义审计、9份差异和辅助脚本。索引不列它自身以免自引用，不列本报告自身指纹；报告自身字节/SHA在最终读回后对话提供。没有删除旧失败证据、没有替换原R4报告。

X下一步：先接收9项增量并独立确认文件存在/字节/SHA及15项未改；处理R1-A-CONFLICT-01且保持原硬闸门，再核X01当前微信环境与恢复所有权。确认安全后自行取微信四宽/颜色/真点击/恢复三事实，不直接覆盖不明session；之后才重新冻结候选交C及用户真机。A完成本包交回即停止，不自动继续、提交或部署。

做了什么：定向修复X02–X05，保留其余候选与原证据；全套命令实际结果已登记。
产出文件路径：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-03-a-r4-r1.md；字节/SHA以交回读回为准。
待确认：双selfcheck闸门冲突、X01会话/恢复、微信视觉/四宽/真点击、独立C与用户设备验收。
下一步：交X独立复验和安全取证，A停止在本包。

