# 墨玉任务 JADE-02-A03-R5 · A · 账面整页滚动＋页面级下拉刷新（真机返修）

## 1. 身份、版本、基线

- 角色：A；规格：JADE-1.0；**基线 HEAD=`050e8a9`**（实测 `ed701d9`＝本任务书提交本身，源码零改动——2026-10-06 X 复述核对确认；R4 复验记录 `6b56897`、R4 候选冻结 `58522d9` 内容不动）。工作区干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录；交付报告 `tasks/delivery-jade-01-a.md` 现 **254586 B / `BACDD35B…`**（X 已复算；原文 245945/`6BE1BC61…` 系 R3-R1 旧值，2026-10-06 更正），本包**只追加**。
- 本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/约束/验收＋§5 D1/D3 的迁移方案），X 核对后开工。**
- 来源：需求方 2026-10-06 真机复看 R4 预览后原话两条——①「这里太拖了，和下一轮一起做」（指账单页下拉刷新浮标「已刷新」）；②「账面我要和订单同款滑动，因为现在的刷新位太怪了」。需求方已回「开」，本包据此出具。

X 只读复核（事实）：

- 订单页＝**页面级滚动**：`pages/staff/requests/requests.json` `"enablePullDownRefresh": true`；`requests.js:591 onPullDownRefresh()`（含 `wx.stopPullDownRefresh` 守卫）、`512 onPageScroll()`、`505 saveViewState()`、`414-416 onReady` 走 `session.restorePageScroll`；无自绘浮标；`.jade-orders-page{min-height:100vh}`（`styles/jade.wxss:196`）。
- 账面/账单页＝**固定高度 flex 容器＋内嵌 scroll-view 的 refresher**：`summary.wxss:7-10 page{height:100%;overflow:hidden}`、`13-19 .ledger-page`（overflow:hidden，高度由 `summary.js:236` `ledgerPageStyle='height:calc(100vh - nav)'` 注入）、`330-338 .ledger-stream`（flex:1＋overflow:hidden）；`summary.wxml:79-95` `<scroll-view … refresher-enabled refresher-default-style="none" bind:refresherrefresh="onPullRefresh" bind:refresherstatuschange="onRefreshStatus">`＋`<pull-ball slot="refresher">`。R4-D3 把 hero 也搬进该滚动区，自绘球就悬在 hero 上方一条——即需求方说的「刷新位怪」。

## 2. 本轮唯一目标

**R5-D1**：账面/账单页（`pages/finance/summary`，默认视图）迁移为与订单页同款的**页面级滚动＋页面级下拉刷新**，并把既有账面行为（表头月跟随、距底预取、整日分页、到顶加载更新的月份、prepend 锚定、返回恢复位置、切换月份回顶）在页面坐标下**等价重建**。第①条「太拖」随自绘浮标一并退场，不单独返修。

不包含：其它重构/新功能；业务、权限、金额、状态口径；用户侧页面；订单页；`pages/finance/ledger-stats`（年度统计仍用内嵌 scroll-view＋pull-ball，本轮**不动**，X 已登记观察项）。

## 3. 必读

- 本任务书；`docs/ui-redesign/art-direction.md` ART-02/03、UI-07/09；
- 目标稿：`tmp/pdfs/jade-acceptance-t2-model/07-finance-ledger.png`、`09-boss-ledger.png`（观感基准：整页滚动、无浮标）；
- 参照实现（**只读，不得改**）：`pages/staff/requests/requests.{json,js}`；
- 现状源文件：`pages/finance/summary/*`；`styles/jade.wxss`；`components/bottom-nav/bottom-nav.wxml`（结构＝撑高 spacer＋固定条，只读）；`utils/session-state.js` 的 `restorePageScroll`（已存在，只读）；
- `docs/76-todo.md` 的「R5待办登记」条。

## 4. 文件白名单与禁止

允许（逐个）：
`pages/finance/summary/summary.{js,wxml,wxss,json}`、`styles/jade.wxss`（仅账面既有规则微调）、`tools/local-test/run-pages.js`、`tools/local-test/run-jade-user.js`、`tasks/delivery-jade-01-a.md`（仅追加）。

禁止：其余全部——`pages/finance/ledger-stats/*`、`components/pull-ball/*`（保留给 ledger-stats）、`pages/staff/requests/*`、`utils/config.js`、`utils/session-state.js`、`utils/ledger.js`、cloudfunctions、共享 mock（`mock-wx.js`/`mock-cloud.js`）、`selfcheck.ps1`、`project.config.json`、`images/`、`app.json`/`app.wxss`、X 文档与旧证据；不提交、不部署、不建对话、不继续下一包。

白名单外一发即停：若迁移必须动 `utils/config.js`（新增阈值常量）或新增文件，先报 X。

## 5. 编号步骤

1. **复述**：目标/文件/约束/验收；D1 说清容器与页面高度方案（`page{}`、`.ledger-page`、`ledgerPageStyle` 三者怎么处置）；D3 说清页面坐标下的取数公式（H、内容总高、到底阈值、到顶阈值）与锚定/恢复改法。
2. **D1 页面级滚动（结构迁移）**
   - `summary.wxml` 默认分支：`<scroll-view class="ledger-stream" …>` → `<view class="ledger-stream" data-part="ledger-stream">`；删 `<pull-ball slot="refresher">` 与全部 `refresher-*`/`scroll-*`/`bindscroll*` 绑定；内部顺序不变（hero → `.ledger-stats` → `.ledger-stream-body` → safe-end）；`pendingView`（UI-22 待确认小页）**一字不动**。
   - `summary.wxss`：`page{height:100%;overflow:hidden}`、`.ledger-page` 固定高/overflow、`.ledger-stream{flex:1;overflow:hidden}` 这一组「固定容器＋内嵌滚动」规则按页面级滚动重做（可参照 `.jade-orders-page{min-height:100vh;box-sizing:border-box}`）；`.ledger-stream`/`.ledger-stream-body`/safe-end 的类名与 `data-part` 保留（P-97 挂点）。
   - `summary.js`：`ledgerPageStyle`（`236/249/260`）二选一——删除，或仅保留导航让位用途（如 padding-top）；复述里定。
   - 验收点：整页一起滚，向上滚 hero 随内容滑出（等价 R4-D3 观感）；固定底栏（spacer＋fixed bar）与 FAB 正常、内容不被遮挡。
3. **D2 页面级下拉刷新（退场自绘浮标）**
   - `summary.json`：加 `"enablePullDownRefresh": true`（与 `requests.json` 同序）；`usingComponents` 删 `"pull-ball"`。
   - `summary.js`：新增 `onPullDownRefresh()`，口径同 `requests.js:591`（刷新 promise 完成/失败后都 `wx.stopPullDownRefresh()`，带 `typeof` 守卫）；刷新主体沿用旧 `onPullRefresh` 语义（`842-857`）：头部月 < 当前月 → `prependNextMonth()`；否则 `month=current` 重置当月标准视图。
   - 删除：`refreshTriggered`/`refreshStatus`（`228-229`）、`onRefreshStatus`（`860`）、wxml 全部 `refresher-*` 与自绘球链路（「已刷新」文案随之退场）。
4. **D3 行为等价重建（页面坐标）**
   - `onStreamScroll`（`959`）→ `onPageScroll(e)`：记 `this.currentStreamTop`＝页面滚动偏移；`streamMoved` 门槛（`967`，阈值 `CONFIG.ledger.streamMovedPx`）与表头跟随（`headerMonthFor`）保留。
   - 预取/到底：`fromBottom = 内容总高 − scrollTop − H`；`H`＝窗口可视高、内容总高＝`.ledger-stream`（普通 view）`boundingClientRect().height`；`fromBottom ≤ H` → `prefetchStreamTail()`；`fromBottom ≤ 到底阈值` → `onStreamEnd` 等效（先翻页、翻完追加、不 reset）。
   - 到顶：`scrollTop ≤ 上拉阈值（建议 0–2px）`且 `streamMoved` 且非 `appendBusy` → `onStreamTop` 等效（`prependNextMonth`）；`head ≥ 当前月` 直接不做（`1204-1210` 口径）。
   - 表头跟随：`measureMonthOffsets` 的换算改为页面坐标（`pageScrollTop` 参与），`headerMonthFor` 判定不变（最后一条 `absTop ≤ scrollTop + 4`）。
   - 锚定：`applyStreamTop`（`438-445`）改走 `wx.pageScrollTo({scrollTop, duration:0})`（`typeof` 守卫）；`anchorLoop`（`457-479`）机制与收口（|Δ|≤1px、最多 2 轮）不变——prepend 后同一锚点元素屏幕位移不得漂。
   - 返回恢复：`restoreStreamScroll`（`1374-1384`）改走 `wx.pageScrollTo`，**只写一次**（R4-D5 口径不许回退）；`saveViewState`（`1386-1394`）会话字段名保持 `streamScrollTop`（值＝页面滚动偏移），旧会话可继续恢复；`changeMonth` 回顶＝`pageScrollTo(0)`。
   - 注释同步：`summary.js` 头部与相关方法的「scroll-view/下拉球」表述改为页面级口径（文档不许和实现打架）。
5. **D4 测试与守卫更新（原 ID 只增不减）**
   - `run-pages.js`：
     - P-147（约 7000–7101 行；现断言 `pull-ball slot="refresher"`/`refresher-enabled`/jsonHook pull-ball/`onRefreshStatus`）改断新口径：`enablePullDownRefresh===true`、无 `refresher-*`、无 `pull-ball`、有 `onPullDownRefresh`＋`stopPullDownRefresh` 守卫——ID 保留。
     - 虚拟滚动 harness（约 3640–3750、4287–4440、4984–5260）与 P-111（4357 表头跟视口）、P-119（4984 prepend）、P-121（5137 锚定）：载体从「setData `streamScrollTop`＋`onStreamScroll`」改为「`wx.pageScrollTo` 桩＋`onPageScroll` 喂事件」；断言语义（表头切换/prepend 后 entries 只增/锚点≤4px）不动。
     - P-150（7278 pull-ball 组件五态）、P-156（7509 ledger-stats）、P-97（3405 挂点）**不动**。
   - `run-jade-user.js`：
     - JU-102 内 R4-D3/D5 静态守卫（约 1030–1052 行）按新结构改写（无 `<scroll-view`/`refresher-`/`pull-ball`；json 有 `enablePullDownRefresh`；js 有 `onPageScroll`/`onPullDownRefresh`/`wx.pageScrollTo` 守卫；恢复单次写语义保留）。
     - 模拟器探针（约 1799–1890 行）：D2 压入 17.5px、D3 hero 上移、D5 切回 Δ≤1 的语义保持；`applyStreamTop` 保留方法名（内部改 pageScrollTo），探针尽量少改。
   - 新增断言（ID 新起）：账面默认分支无「已刷新」字面量；`onPullDownRefresh` 后 `stopPullDownRefresh` 恰 1 次；`streamMoved=true` 时 `onPageScroll({scrollTop:0})` 触发 prepend、未滚动过不触发（负例）。
6. 跑离线全绿后交回；模拟器出图与预览码由 X 执行。

## 6. 契约与正反例（X 已取现状）

- **现制（改前）**：`summary.json` 无 `enablePullDownRefresh`、usingComponents 含 `pull-ball`；`summary.wxml:79-95` scroll-view＋`refresher-*`＋`pull-ball slot="refresher"`（203 行闭合）；`summary.js` `228-229 refreshTriggered/refreshStatus`、`842 onPullRefresh`、`860 onRefreshStatus`、`959 onStreamScroll`、`981 onStreamEnd`、`1204 onStreamTop`、`1374 restoreStreamScroll`；`summary.wxss:7-10/13-19/330-338`；`summary.js:236 ledgerPageStyle`。
- **参照（订单页）**：`requests.json:4 enablePullDownRefresh`；`requests.js:512 onPageScroll`、`591 onPullDownRefresh`、`505 saveViewState`、`414-416 onReady`＋`session.restorePageScroll`；`.jade-orders-page{min-height:100vh}`（`styles/jade.wxss:196`）。
- **正反例**：
  1. 滚动——正例：整页一起滚、hero 随滚滑出、只有一条系统滚动条；反例：仍是内嵌滚动区（头部钉住、只有流水在滚）。
  2. 刷新——正例：下拉出现**系统原生**指示器，无自绘球、无「已刷新」；反例：`refresher-*`/pull-ball 仍在，或文案残留。
  3. 行为等价——正例：月跟随、距底 1 屏预取、到底翻页/追加、到顶 prepend 且锚定 |Δ|≤1px、返回恢复 Δ≤1px，全部可复现；反例：迁移后丢任一条、或恢复路径回退成「先 −1 再 +1」。
  4. 刷新语义——正例：头部月 < 当前月 → 补更新的月份；否则重置当月标准视图，指示器随后收起；反例：下拉无动作、重复取数或指示器不收。

## 7. 必须保留

R4 交付全部（D1 标题 700 / D2 三卡 -17.5px 压入 / D3 头部随滚滑出（现由页面滚动承载）/ D4 点卡滚动 200ms / D5 切回不抽动 / D6 hero 小字 13px / D7 查看进度右对齐）、R3 交付 11 项（状态体系＋danger 确认层、单击手势、长按一次、系统弹层清零等）、品牌 13/500、4/2/2/4 导航、三卡筛选选中态（`#2D6A55`）、日卡/月分隔/待确认小页/底栏/FAB。

## 8. 验收

- 离线：`powershell`/`pwsh` selfcheck FAIL=0/WARN=1；`run-pages` 原 ID 0 缺失只增、FAIL=0；`run-jade-user` 离线 0 失败；`git diff --check`=0；报告只追加、前缀逐字节保持。
- 交互断言（离线/模拟器）：①`onPullDownRefresh` → `wx.stopPullDownRefresh` 恰 1 次且列表重取；②到顶 prepend 锚定 |Δ|≤4px（目标 ≤1px）；③返回恢复位置一致；④无 `refresher-*`/`pull-ball`/「已刷新」残留；⑤`applyStreamTop` 后 hero 屏幕 top 明显上移（整页滚动）。
- X：清缓存 → `--simulator` 出图（账面首屏 / 滚动后 / 切回前后）→ 逐项复核 → 出预览码交需求方真机（**原生下拉指示器观感只以真机为准**）。
- 未采集照写：真机（需求方）、320/375/430、系统大字/读屏、键盘、真云、C 审。

## 9. 交付与停止

COORD-06 四行＋字节/hash＋原始输出＋**迁移对照表**（旧锚点→新锚点：滚动/刷新/预取/到底/到顶/锚定/恢复 七项各一行）；只交本包，交回后停止。

## 10. 冲突报告

编号/基线/文件行号/观察事实/与哪条规范冲突/已排除什么/需要 X 决定什么。

## 11. X 回执（2026-10-06 复述核对：通过，可开工）

- **基线**：实测 HEAD=`ed701d9`（＝任务书写的 `050e8a9` ＋本任务书提交本身：`docs/76`＋2、`docs/77`＋1、本任务书＋95，源码零改动）——X 确认。
- **两处更正均成立，§1 已由 X 更正**：交付报告现值 **254586 B / `BACDD35BCFAD3022738E81A443F3BC6F4459AD53DD823781FBD2E8418E3A1967`**（X 复算与 A 一致）；本包追加后按 **254586** 前缀逐字节复算。
- **D1 通过**，含裁定：
  - 删 `ledgerPageStyle` 字段与 `onLoad` 中为它计算的 `pageStyle`（`236/249/260`）；**`utils/navbar` 的 import 与 `navbar.metrics()` 保留**——D3 表头换算需要 `navH`。A 复述中「`navbar` 引用删除」与 D3「`navH=navbar.metrics()`」互相矛盾，**按本条为准**；交付前自检不得留未定义引用。
  - `captureAnchor` 可见带改为窗口带（`navH ≤ top < windowHeight`）：**准**（普通 view 的方框覆盖整篇内容，不改会恒锚第一条分隔行）。
  - `pendingView` 随容器规则变为整页可滚：**准，属正向差异**；加一条验收——待确认小页首屏观感不得回退（hero／最新卡／其余卡／无底栏无 FAB），X 复验出图核对。
  - 死规则随手清理（如 `.ledger-page > bottom-nav` 在非 flex 容器下失效）不算白名单外。
- **D2 通过**，补硬钉：**回顶/重置路径必须同时清零 `data.streamScrollTop`**——`restoreStreamScroll`（`1374`）读的是它，且 `hydrateAndMaybeFetch`（`549`）、`loadOverview`（`677`）、`loadList`（`824`）三处都会调用；只清 `pageScrollTop` 会在旧值非零时把位置拉回。适用 `changeMonth` 与 `onPullRefresh` 重置分支（旧口径 `850` 行即 `streamScrollTop:0`）。`onPullDownRefresh` 用 `finally` 恰一次 `stopPullDownRefresh`（含失败路径）、`onPullRefresh` 保留为内部实现（测试在调）——均准。
- **D3 通过**，含裁定与两枚补钉：
  - 本地常量 50/2px、不动 `utils/config.js`、不新增文件：**准**（连带差异②）。
  - 表头换算 `offsets[m]=sepRect.top+S−navH`（`headerMonthFor` 判定不变）：X 验算与旧口径等价（旧＝分隔行触到滚动区顶，新＝触到导航下沿），**准**。
  - **补钉 1**：内容总高**不得在每次 `onPageScroll` 里发 selectorQuery**——onReady／onShow／每次 `days` 更新后（`nextTick` 或节流）量一次并缓存，`onPageScroll` 只用缓存；缓存为 0 时跳过到底/预取判断（不猜）。
  - **补钉 2**：到顶 prepend 与页面级下拉刷新在「头部月<当前月」语义重叠——`appendBusy`／`head≥当前月` 守卫保留即可；X 复验加探针确认不双触发、原生指示器不卡。另：新 H＝windowHeight（旧 H≈内嵌滚动区可视高，少 nav＋底栏），预取会略提前——**可接受差异**，验收按「距底一屏内可复现预取」判定。
  - 恢复单次写（R4-D5 口径）、锚定 |Δ|≤1px／最多 2 轮、`applyStreamTop→wx.pageScrollTo`（typeof 守卫）——准。
- **D4 通过**：P-147 改新口径；P-111／P-119／P-121 及虚拟滚动 harness 载体改「`wx.pageScrollTo` 桩＋`onPageScroll` 喂事件」，断言语义不动；P-150／P-156／P-97 不动；JU-102 与模拟器探针按新结构改写；新增三条（无「已刷新」字面量、`stopPullDownRefresh` 恰 1 次、到顶触发正反例）；原 ID 只增不减。
- 验收/交回照 §8/§9：四行＋字节/hash＋原始输出＋迁移对照表（七项）。**复述通过、可开工。**

## 12. X 复验结论（2026-10-06：通过，预览码已出）

- 指纹：8 文件全对（summary.js 70219/`DEF8425F…`、summary.wxml 11651/`F5BE93D3…`、summary.wxss 16459/`B1ED4D4C…`、summary.json 471/`5D99D99A…`、run-pages 440582/`DACB2833…`、run-jade-user 195864/`674135B2…`、run-session 9611/`F309DE56…`）；报告 263871/`A29A64CD…`，前 254586 前缀 `BACDD35B…` 保持。
- 离线：selfcheck 双解释器 FAIL=0/WARN=1；pages 174/0；user 107/0；foundation 54/0；progress 66/0；consistency 26/0；diff-check 0。
- 模拟器：首跑 03-progress 截图 automator 超时（4 图后中止、清理全绿）→ 全新实例一次有界重试**通过**：32 图/934 阶段 0 失败/清理三事实全绿；R5-D1 实证（heroTop 103→−157；r4Return Δ0；无 refresher/pull-ball/「已刷新」；stopPullDownRefresh 三路径恰一次；到顶正反例）。
- 追认：`run-session.js` 白名单漏列（责任记 X）——S-09 最小适配，ID 保留。
- 冻结：`ad13941`（8 文件，+505/−194）。预览码：TOTAL 501.3 KB/513330 B；QR=`C:\Users\180423\AppData\Local\Temp\jade-02a-r5-x-verify\preview-jade-r5.jpg` 47064 B/`2F572917…`（470×470）。
- 已知项：原生下拉指示器观感以真机为准；ledger-stats 内嵌刷新观察项；`summary.wxml` 遗留空 `style="{{ledgerPageStyle}}"` 死绑定建议下轮顺手清。

## 13. 需求方真机复看（2026-10-06）：通过

- 需求方扫 R5 预览码（TOTAL 501.3 KB/513330 B；QR 47064 B/`2F572917…`，470×470）真机复看→**通过**：整页滚动、页面级原生下拉指示器均认可；原两条（「太拖」「刷新位怪」）关闭。
- **R5 代码侧（冻结 `ad13941`；X 记录 `28786e2`）＋真机侧双闭合。**
- 未采集照挂：320/375/430、系统大字/读屏、键盘、真云、C 审。
