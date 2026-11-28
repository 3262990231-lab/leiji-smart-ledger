# 墨玉任务 JADE-01-A-P4 · A · 三页可见差异返修（进度失败态／状态文本／日期／超长输入）

## 1. 身份、版本、基线

A执行；规格JADE-1.1/T2；需求方2026-10-05拍板（D1–D4，见§2）。HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。
R3基线与既有未提交差异全部保留：runner `tools/local-test/run-jade-user.js` 115797 B／SHA256 `661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797`；A报告 `tasks/delivery-jade-01-a.md` 140893 B／SHA256 `5250b0fc7a786968156830119a84fe716e08558b6ff9a6a1322702458c652650`（P4追加段不得改动既有字节）；48源码＋58冻结对象沿用R3项目外file-audit.json。
本任务由X出具、需求方转交；先按COORD-03复述目标/文件范围/关键约束/验收，经X核对后才改代码；X核对前只读。

## 2. 唯一目标

按需求方拍板修四处可见差异，一次交回：

1. **进度页失败态**：删两个分区“刷新”与“重试本区”，失败改弹提示（按原因分文案、同因去重）；下拉刷新保持为恢复入口；“加载更多”保留。
2. **进度历史终态文本**：已完成（已确认）→黑色“完成”、已取消→黑色“取消”（PDF第10页样式：无标签底色与边条）。
3. **“我的”历史时间**：去掉“N天前/刚刚”等相对时间，改具体日期（与请求页/进度页一致的`YYYY-MM-DD`）。
4. **数量输入超长可达**：输入很长时自动把光标与末尾滚进可见范围，或显示“内容较长”小提示；**48px字号不变**。

不包含：云函数与任何后端契约、其他页面与小页、详情弹层（UI-12）重排、多宽度/系统大字/真机。

## 3. 必读

`C:/Users/180423/WeChatProjects/miniprogram-7/`下：AGENTS.md；docs/76当前状态（本地未公开证据：`../docs/76-todo.md`）；美术方向（本地未公开证据：`../docs/ui-redesign/art-direction.md`） ART-03 S3（已更新）与UI-02（已更新）；开发计划（本地未公开证据：`../docs/ui-redesign/development-plan.md`） DEV-02/03；统筹（本地未公开证据：`../docs/ui-redesign/coordination.md`） COORD-01至04/06；docs/90坑8（读文件编码）。
源码：`pages/user/progress/progress.js/.wxml/.wxss`、`pages/user/home/home.js`、`pages/user/request/request.js/.wxml`、`styles/jade.wxss`、`tools/local-test/run-jade-user.js`（JU-18/19与视觉段；JU-20不改）、`tools/local-test/mock-wx.js`（`state.toasts`只读参考，不改）。
PDF：`output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf` 第10页（进度历史行右侧黑色“完成/取消”）。

## 4. 文件白名单与禁止项

仅允许改这些文件：

| 绝对路径 | 范围 |
| --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js` | 失败弹提示/去重、状态与日期文案；保留分页协议与保护逻辑 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml` | 删“刷新”“重试本区”与行内错误渲染；保留“加载更多”与空态互斥 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss` | 仅本页局部类（如需）；不得散落新色值 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 仅新增“历史终态文本”变体（黑色#203129、无底色/边条），不染旧管理页 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js` | 时间文案改具体日期（`formatDateTime(...).slice(0,10)`）；其余不动 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js` | 超长输入的提示/可见策略状态；提交与校验逻辑不变 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml` | 数量行提示节点或selection绑定；结构不重排 |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss` | 仅提示样式（如需） |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | JU-18/19失败态用例（JU-20不改）＋视觉失败/去重/下拉恢复场景＋visual mock支持invalidCursor |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js` | 仅当样式门槛/断言需同步（保留原ID与负例） |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 仅当既有用户页断言需同步（保留原ID与负例） |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md` | 末尾追加“P4”段；原140893字节前缀逐字节不变 |

禁止：cloudfunctions、app.*、utils/nav.js、utils/status.js、其他pages/components、`mock-cloud.js`、`mock-wx.js`、`tools/selfcheck.ps1`、`tools/local-test/scale-map.js`（确需改先报X）、X文档与旧证据、图标/PDF/源HTML。不提交、不部署、不创建对话、不继续下一包。

> 说明：`tools/local-test/run-jade-progress.js`是**云函数契约**用例（R1-P01..P10）；本包云契约不变，**不改它**（需求方2026-10-05确认）。页面失败态用例实际在`run-jade-user.js`：**JU-18/19**把“点分区重试/分区刷新”的触发改成**下拉刷新**，“只重试失败段”按新交互改写或删除，保留“失败保数据、禁止无声回第一页、失败后用null游标重试”数据层断言；**JU-20无触发依赖，不改**。交回中写明这一对应关系。

## 5. 编号步骤

1. 读§3，复述四处改动与§6契约；核基线hash与48项manifest。
2. `progress.wxml`：删两处“刷新”按钮、`{{area.error}}`行内错误视图与“重试本区”按钮；保留“加载更多”（`hasMore && !error`）与空态条件（`loaded && !loading && !error && list.length===0`）；不新增其他入口。
3. `progress.js`：分区加载失败不再靠行内文案表达，改`wx.showToast({icon:'none'})`，按§6文案表分原因、同因去重；保留`error`/`invalidCursor`/`retryRefresh`内部状态与“失败保列表保游标、旧响应作废、失权清身份”逻辑；`onPullDownRefresh`保持。
4. 进度历史终态：`完成`/`取消`用黑色纯文本（无标签底色/边条；样式放`styles/jade.wxss`新变体，色值#203129）；无PDF样例的状态（待确认/终止等）保留现有标签；详情弹层结构不重排（文案随同一映射）。
5. `home.js`：`timeText`与`latestText`改具体日期（`formatDateTime(value).slice(0, 10)`，空值兜底沿用现状，不得出现“Invalid Date”）；不再输出“N天前”。
6. 数量输入：二选一实现并在交回说明——①自动保持光标/末尾可见（给出运行时证据）；②显示“内容较长”小提示（静置即可见、不抢主字号、不遮挡“升”/主按钮/底栏）。48px/500不变。
7. `run-jade-user.js`：**JU-18/19**触发改下拉刷新——“只重试失败段”按新交互改写或删除，数据层断言（失败保数据、禁止无声回第一页、失败后用null游标重试）保留；**JU-20不改**；新增断言（见§8）；视觉模式在`03-progress`后加“失败→提示→去重→下拉恢复”场景，mock需支持`invalidCursor`；随后场景状态恢复，不影响既有12图断言。
8. 跑§8命令，按COORD-06四行交回，附绝对路径/字节数与实际输出。

## 6. 契约与正反例

**失败提示文案表（页面固定文案，不直接透传夹具/技术文案）**：

| 原因 | 文案 |
| --- | --- |
| `INVALID_CURSOR` | 分页位置已失效，请下拉刷新 |
| 网络类（`NETWORK_ERROR`/请求超时） | 网络暂不可用，请稍后重试 |
| 其他 | `err.message` 非空则用之，否则“加载失败，请下拉重试” |
| `FORBIDDEN` | 沿用现有整页处理（清身份＋“没有查看权限，请重新确认身份”＋重新进入），不进toast |

**去重**：同一原因文案在3秒内只弹一次；同一次动作（进入/下拉/加载更多）内两个分区同因失败只弹一条；不同原因各自可弹。

**状态文本**：已完成（confirmed）→“完成”、已取消→“取消”，黑色#203129、无底色/边条、整行仍可点进UI-12并保留aria-label；待确认/终止等保留现有标签样式。

**日期**：具体日期`YYYY-MM-DD`（如`2026-09-28`），与请求页/进度页一致；不得出现“N天前/刚刚/Invalid Date”。

**超长输入**：策略①或②任一满足即通过；字号48px/500不变；不遮挡“升”、主按钮、底部导航。

正确：失败→一条toast→列表与游标保留→下拉刷新恢复到成功态；历史行显示黑色“完成”；我的历史显示`2026-09-28`；12字符大数出现提示或末尾可见。
错误：重新引入“刷新/重试本区”入口；失败清空列表或渲染成“还没有申请”；同因连弹多条；把48px改小；为通过检查伪造空态；触发任何真实写操作。

## 7. 必须保留

双分区独立游标与`hasMore`/末页停止/ID去重/旧响应作废/失权清身份；`retryRefresh`防“刷新失败后错误追加旧后页”；取消仅pending且走updateStatus（详情内）；下拉刷新、四格导航、滑动切页与离开守卫；详情弹层协议（UI-12）不重排；48px/“升”单位/主按钮内宽比；纯文字品牌、图标素材不动；无真实云写、无提交/取消/绑定。

## 8. 验收

离线（A必须全跑并交原始输出）：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1   （exit0、FAIL=0；WARN允许既有1条）
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js   （样式门槛同步后仍0失败）
node tools/local-test/run-jade-progress.js     （66 PASS／0 FAIL：云契约未被改动）
node tools/local-test/run-jade-user.js         （JU-18/19更新、JU-20不改；总数只增不减，列出变化）
git diff --check
```

新增/更新断言至少覆盖：

- 进度页无“刷新”“重试本区”节点与`{{area.error}}`行内错误渲染（WXML静态＋离线行为）。
- 失败toast文案按原因、同因3秒去重（`state.toasts`计数）。
- 保留数据层断言：失败保数据、禁止无声回第一页、失败后用`null`游标重试；下拉（`onPullDownRefresh`）从`cursor=null`刷新恢复；不再自动降级第一页。
- 历史行状态文本“完成/取消”且无标签底/边条；待确认/终止保持标签。
- “我的”`timeText`/`latestText`为`YYYY-MM-DD`（无“天前”）。
- 数量输入超长策略的可判定断言（②：提示节点/数据标志；①：selection到尾的运行时值）。

视觉（X复验阶段执行；A如环境允许可先自跑一次，失败如实交回）：

```text
node tools/local-test/run-jade-user.js --simulator --visual-p3
```

要求产出：失败提示截图、失败态截图（无行内错误文字与按钮、列表保留）、下拉恢复截图；原三页12图不回归；“我的”日期与历史“完成/取消”可见；大数场景11/12能看出策略生效。
未采集照写：真机、320/375/430、系统大字/读屏。A自测不是X复验，更不是C审查。

## 9. 交付与停止

交付：白名单内源文件＋`tasks/delivery-jade-01-a.md`追加“P4”段（既有前缀逐字节不变）＋全部命令实际输出；四行格式（做了什么/产出文件路径/待确认/下一步）。发现范围外问题报告X，不自行修。交回后停止，不自动继续下一包。

## 10. 冲突报告

编号／基线hash／文件行号／观察事实／与哪条规范或本文契约冲突／已排除什么／需要X决定什么。示例：JU-18/19的“只重试失败段”断言可按新交互改写或删除，但“失败保数据、禁止无声回第一页、失败后用null游标重试”必须保留；任何删除/替换在交回中列明，不静默删断言。
