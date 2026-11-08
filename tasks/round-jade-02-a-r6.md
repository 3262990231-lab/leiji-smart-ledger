# 墨玉任务 JADE-02-A03-R6 · A · staff「预约」卡接线＋三卡切服务端全量

## 1. 身份、版本、基线

- 角色：A；规格：JADE-1.0；**基线 HEAD=`698fccf`**（B2 部署记录提交；工作区干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录）。
- 前置已闭合：**B2 已部署**（冻结 `5156a0a`；回读 2/2 MATCH；真云 smoke 过）——`oilRequest.list` 支持 `status:'booked'`；只读 `action:'stats'` 返回四键全量 `{pending, accepted, booked, pendingConfirm}`（`canHandleOrders` 门、租户内、不叠加筛选）。
- 本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/约束/验收＋§5 取数时机与缓存口径），X 核对后开工。**

## 2. 唯一目标

1. **R6-D1 预约卡接线**：staff「预约」统计卡从静态改为可点——点击＝服务端筛选 `status:'booked'`＋滚到列表全屏位；**再点同一张卡＝取消**回「全部」且不滚动（与待接/已接卡同链，R3 第 5/11 项＋R4-D4）。
2. **R6-D2 三卡数字切服务端全量**：三统计卡数字改用 `oilRequest {action:'stats'}` 的四键（staff＝pending/accepted/booked；finance·admin＝pending/accepted/pendingConfirm）；**筛选期间保持上一次全量值**（R3 §6.3-3），下拉/进入等刷新时机重取；失败保持上次值，不清零、不造假。
3. 本地计数退役：`statsReliable`/本地 `statsOf` 计数值相关分支与缓存字段同步切换（具体删/留口径在复述里定）。

不包含：后端再改（B2 已冻结部署）、其它页面/组件、`utils/config.js`、其它重构、部署（本包纯前端，X 复验后无需部署云函数）。

## 3. 必读

- 本任务书；[B2 任务书 §6/§11/§13](round-jade-02-b2.md)；
- [R3 任务书](round-jade-02-a-r3.md) §2.5/§2.11/§6.3-3（选中态配色、点卡筛选、筛选期数字口径）与 [R4 任务书](round-jade-02-a-r4.md) D4（滚动在重渲染后执行、200ms、取消不滚）；
- `pages/staff/requests/requests.js`（`statsOf:154`、`statStatusValue:622`、`onPickCircle:635`、`loadList:530-568`、缓存读写 `458/472`）；`requests.wxml` 三卡块（29-41 行）；
- `tools/local-test/run-pages.js` P-71（2068-2122，现断言「预约卡静态」）与 P-172/P-173 等 R4 断言；`tools/local-test/run-jade-user.js` 模拟器夹具与断言。

## 4. 文件白名单与禁止项

允许：

| 路径 | 范围 |
| --- | --- |
| `pages/staff/requests/requests.{js,wxml,wxss,json}` | 仅预约卡接线＋stats 取数切换（预计 js 为主；wxml 仅在空态/文案需要时动） |
| `tools/local-test/run-pages.js` | P-71 改写＋新增断言（原 ID 只增不减） |
| `tools/local-test/run-jade-user.js` | 模拟器夹具/断言同步（原 ID 只增不减） |
| `tasks/delivery-jade-01-a.md` | 末尾追加；原前缀逐字节不变 |

禁止：其余全部——`utils/config.js`（**booked 用字面量/本地常量即可，K-16 不动**）、云函数、共享 mock、其它页面与组件、`selfcheck.ps1`、X 文档与旧证据；不提交、不部署、不建对话、不继续下一包。

## 5. 编号步骤

1. **复述**：目标/文件/约束/验收；给出 `loadStats` 的取数时机（初始/缓存回显/下拉/全量重拉/筛选期不动）、失败与无缓存时的呈现（不造假数字）、P-71 改写方案、空态文案方案。
2. **R6-D1**：`statStatusValue` 增 `booked → 'booked'`；`onPickCircle` 去掉 `if (key === 'booked') return;`——预约卡与待接/已接卡走同一条链（选中→筛选＋`cardScrollPending`＋200ms 全屏位；再点取消不滚）；选中态沿用现有 `jade-stat--selected` 条件（`statusFilter && item.key === circleKey`，配色白底深字→`#2D6A55` 绿底白字）；空态文案与其它卡同口径（如走「没有匹配的订单」或补「没有预约订单」，复述里定）。
3. **R6-D2**：新增 `loadStats()`——`call('oilRequest', { action: 'stats' })` → 按角色映射三卡（label/key 沿用 `statsOf` 现有映射；数字取服务端四键）；调用时机＝初次加载/缓存回显后/下拉刷新/clean（无 status·time·alert·keyword）全量重拉成功时；**筛选期不重取、显示上次值**；失败保持上次值并安静处理（不打断列表）。
4. **缓存与会话**：`cache.write('orders', {... stats ...})` 与读取回显同步为服务端 stats；`statsReliable` 字段与相关分支退役（复述里定删除或改名；确保无残留引用）。
5. **测试**：`run-pages` P-71 改写（预约卡点击→发 `status:'booked'` 请求＋选中＋滚动；再点→取消不发状态、不滚动）；新增断言覆盖：stats 取数来自 `oilRequest|stats`、筛选期数字保持、下拉后重取、失败保持上次值；`run-jade-user` 模拟器夹具为 `oilRequest|stats` 提供数字并断言三卡渲染与预约卡点击/取消；**原 ID 全保留、只增不减**。
6. 跑 §8 全绿后交回；模拟器出图由 X 执行。

## 6. 契约与正反例

- 正例：staff 点「预约」→ 列表只出「未完成的预约单」（与 B2 `booked` 口径一致）、卡片选中为 `#2D6A55` 绿底白字、滚到列表全屏位；再点回「全部」不滚；三卡数字与筛选无关（恒为全量）、下拉刷新后重取；selfcheck 第 11 项 WARN 明细中的 `oilRequest|stats` **消失**（页面已调用）。
- 反例：预约卡仍静态或无选中态；数字仍由本地已加载列表计数（`statsOf`）得出；筛选点击把数字变「…」或变化（违反 R3 §6.3-3）；stats 失败时清零/造假；把 `booked` 写进 `config.STATUS_VIEW`（本包不需要，且 K-16 有约束）。
- 边界：finance/admin 页同一文件——其卡片（待接/已接/待确认）同样切服务端 stats；无「预约」卡（`statsOf` 角色分支不变）。

## 7. 必须保留

R3 全部（手势合同、状态体系＋danger、账条色、硬角、chips 退场与精选态、单击进详情、长按一次）、R4-D4 滚动口径与 D1/D2/D5/D6/D7、搜索/时间/弹层筛选、缓存与会话语义、固定底栏/FAB、`selfcheck` 既有用例语义。

## 8. 验收

- 离线：`powershell`/`pwsh` selfcheck FAIL=0/WARN=1；`run-pages` 原 ID 0 缺失只增；`run-jade-user` 离线 0 失败；`run-cases`/`run-features`/`run-ledger`/`run-requests` 不回退；`git diff --check`=0；报告仅追加。
- 新增/改写断言：P-71（预约卡交互全链）＋ stats 取数/筛选期保持/失败保持（ID 新起）。
- X 模拟器复验：预约卡点击→选中＋筛选请求＋全屏位；再点取消；三卡数字=夹具 stats；筛选期数字不变；下拉后 stats 重取；WARN 明细核验。
- 未采集照写：真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审。

## 9. 交付与停止

COORD-06 四行＋字节/hash＋原始输出＋「前端口径→实现」对照表（预约卡三态：点击/再点/其它卡不动；stats 三态：成功/失败/筛选期）；交回后停止，不提交、不部署、不建对话、不继续下一包。

## 10. 冲突报告

编号／基线 hash／文件行号／观察事实／与哪条规范冲突／已排除什么／需要 X 决定什么。

## 11. X 回执（2026-10-06 复述核对：通过，可开工）

- **基线**：实测 HEAD=`91fadd5`（＝任务书写的 `698fccf` ＋ A-R6 任务书提交本身：3 文件 +71 行、源码零差异）——A 复述里「实测 HEAD 即 698fccf」应按此更正；按现 HEAD 实施。
- **报告前缀更正**：本包追加前＝**263871 B / `A29A64CDBBDDFE5C357615884841237292BB0720CF27CB88DEE5633209F197C8`**（A 复述里的 254586 是 R5 追加前旧值）；本包追加后按 **263871** 前缀逐字节复算。
- **`loadStats` 五时机＋筛选期不动——准**：①onLoad；②缓存回显后后台重取；③下拉并行；④clean 全量重拉成功；⑤筛选期不取（R3 §6.3-3）；`statsFetching` 闩锁去重接受（同一进入最多 2 次 stats 调用属预期，复验时会核调用次数）。
- **`—` 呈现——准，加一钉**：`data.stats` 初始与从未取到时显示 `—`（不假 0）、失败保持上次值——准；**缓存里的 stats 需能区分新旧格式**（建议 `cache.write('orders', { ..., stats, statsV: 2 })`，读缓存时 `statsV === 2` 才回显数字，否则先 `—` 等服务端返回）——避免旧本地计数口径的缓存数字短暂回显。
- **`statsReliable` 直接删除——准**：代码/测试零残留（P-183 静态守卫覆盖）；docs 历史记录里的字样保留属正常，不算残留。
- **映射与命名——准**：`statCardsOf(statsRaw, role)` 沿用现有 key/label；`statsOf` 名退役；响应四键缺失/非数值→该格保持上次值（不填 0/NaN）。
- **R6-D1——准**：`statStatusValue` 增 `booked → BOOKED_VIEW`（`requests.js` 本地常量；**不写 config.STATUS_VIEW、K-16 不动**）；去掉静态守卫后走同一条链（选中→`cardScrollPending`→`await loadList()`→`scrollToOrdersPanel()`；再点取消不滚）；选中态条件不动。
- **空态文案——准**：`emptyTextOf` 增 `booked → '没有预约订单'`（纯筛选态仍「没有匹配的订单」）。
- **测试口径——准**：P-71 改写（预约卡三态：点击/再点/其它卡不动）；新增 P-179…P-183（**P-179..P-183 已核为空号**）；`run-jade-user` 模拟器夹具为 `oilRequest|stats` 供数并断言三卡渲染/点击取消/筛选期不变/下拉重取；原 ID 全保留。
- 交回：四行＋字节/hash＋原始输出＋「前端口径→实现」对照表（预约卡三态＋stats 三态）；**复述通过、可开工。**

## 12. X 复验结论（2026-10-07：通过，预览码已出）

- 指纹：requests.js 51589/`853EA01C…`、run-pages 454197/`75880870…`、run-jade-user（A 交付）200421/`BB948321…`、报告 271310/`18F6C5C3…`（前 263871 前缀 `A29A64CD…` 保持）。
- **X 热修（runner 1 处）**：A 把财务三卡 stats 断言误放**账面页**（无 `stats` 字段）→ 模拟器 #1 `.map` TypeError 中止；删除该块（财务映射由离线 P-71/P-179 覆盖、管理端三卡在 `bossOrders` 段断言）。有效 runner＝200372/`97FF73AF554EF65207C7795A5A8D33510B69B4DE22E61EAE3F840967974B9D74`。
- 离线：selfcheck 双解释器 FAIL=0/WARN=1（pages 179/0、requests 67/0、cases 40/0+1DEFECT、features 25/0）；user 107/0；foundation 54/0；progress 66/0；diff-check 0；第 11 项 WARN 明细 `oilRequest|stats` 消失。
- 模拟器：#1 中止（上址，17 图，清理全绿）→ #2 全新实例**通过**：32 图/951 阶段 0 失败/清理三事实全绿；staff 4/2/3、boss 4/2/1、`r6Booked` 点击/取消全链；筛选期保持与下拉重取由 P-180/P-181 离线实证。
- 冻结：`91b06aa`（4 文件，+456/−74）。预览码：TOTAL 501.7 KB/513756 B；QR=`C:\Users\180423\AppData\Local\Temp\jade-02a-r6-x-verify\preview-jade-r6.jpg` 46944 B/`2BAD24F1…`（470×470）。
- 未采集照挂：真机（需求方复看）、320/375/430、大字/读屏、键盘、真云、C 审。
- 补充实图（2026-10-07）：需求方「没有可看的数据」→ 探针（真云 admin 12 单、stats 1/0/1）＋staff-only 说明；runner v3（200901/`6A8EFFF2…`）补 `23c`（列表全屏位）/`23d`（预约卡 `#2D6A55` 选中态）两图，34 图/956 阶段通过；应用代码未动（仍=冻结 `91b06aa`）。
