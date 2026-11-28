# 交接文件 · 线 B（新墨玉后端；旧开发任务留档）

> **R4候选任务（2026-10-23）**：[新认证候选](ui-redesign/v2.1/r4/auth-contract.md)、[B01](../tasks/jade-v2-1/r4/B01.md)、[B02](../tasks/jade-v2-1/r4/B02.md)。当前不得开工；必须独立C-S新SHA、X接收和准确文件锁。B01做entry认证/原子建基础账号/nextStep，B02做身份资料/绑定衔接/本人手机号绑定/老板显示名；B02等待B01释放共享文件。旧phoneCodeLogin的未知账号语义不变，禁止直接改写R3已签契约。部署、短信、迁移、建集合另授权；状态只76。

> **R3-B00-CLOCK本地交回已接收，三文件写锁关闭（2026-10-20，R3-X06）**：X报告（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/report.md`）、owner-sync分诊（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/owner-sync-triage.md`）。X复跑专项72/0、扩展1253/1，三源及包外指纹一致，接收最小同事务时间字段。旧owner-sync正式27/1仍挂；仅隔离补可信APPID/ENV后28/0不算正式修好，额外测试文件尚未授写。B停止，三源冻结给A回执及后续C-I，不继续B01/B02、不部署。下方START为已履行历史许可，不再授权写入；状态只76。

> **R3-B00-CLOCK-START-20261020：回执已核，三文件本地实施已放行。** 按[CLOCK第二/五/六节](../tasks/jade-v2-1/r3/CLOCK.md)及X实施提示（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/B-implementation-handoff.md`）直接开工，无需再交相同回执。只改 `cloudfunctions/authAccount/lib/context-refresh.js`、`tools/local-test/jade-v2-1/run-context-refresh.js`、新建 `tools/local-test/jade-v2-1/run-r3-clock-backend.js`；只补refresh成功响应的同事务serverNowMs及隔离测试，不改TTL/session/index/前端。唯一有效写锁与before（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/start-lock.json`）及开工保护指纹（本地未公开证据：`output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/protected-at-start.json`）已吸收X六文档更新；旧receipt不可变。先真实模块红例再绿例，CLK-13区分重试T1/T2/事务外取时，测试证据只写 `output/jade-v2-1/R3/B/B00-CLOCK/implementation/`，旧R2 `--emit`禁用。交回后停止；不部署、不调用真实认证、不进B01/B02。下方未放行与旧放行为对应历史批次，不能扩大本锁。状态只76。

> **R3候选后端任务（2026-10-19）**：[B01根因/最小修复](../tasks/jade-v2-1/r3/B01.md)、[B02短信登录](../tasks/jade-v2-1/r3/B02.md)、[新认证契约](ui-redesign/v2.1/r3/auth-contract.md)。B01先获当前失败证据及X定向回执；B02须独立C-R3-S新SHA允许、X核对且B01文件锁释放。当前未签发生产/云写权。无证据不归咎网络，不为缺集合放宽客户端权限；真实短信/收费/部署另授权。旧R2撤销容量P1不合并进R3；下方旧批准不覆盖新契约。

> **当前 R2-AB-RECEIVE-20261016：R2-B-03设计接收，B继续停止源码修改。** 方案裁定（本地未公开证据：`output/jade-v2-1/R2/X/A-B-receive-20261016/revocation-decision.md`）选择原子权威撤销＋全入口拒绝＋软整理方向，先交C预审并准备P0事实；当前没有新契约/生产/云权限。R2-B-02仍P1，B拟改路径仅候选，不能直接分批改revokedAt或开新guard/worker。

> **2026-10-16交回已核、源码冻结 R2-AB-TRIAGE-20261016**：B8源码/141产物/14输入匹配；X复跑context24/0。原页面101/100为源码变化期间采样，当前正式191/10；R2-B-01转A按A§11处理，B不改前端/shared mock。R2-B-02真实云长链撤销容量仍未验，是联合放行前缺口。X报告（本地未公开证据：`output/jade-v2-1/R2/X/triage-20261016/report.md`）。8路径冻结待联合版本/C-I，不自动部署或云写；下方旧实施放行不再作为继续修改的依据。

> **当前R2本地实施已放行（R2-AB-START-20261015）**：X放行（本地未公开证据：`output/jade-v2-1/R2/X/A-B-start-20261015/report.md`）已核回执及ctxr2_域分离公式，按[R2-B任务](../tasks/jade-v2-1/r2/B.md)立即实施准确8路径，与A已激活38路径并行，无需重交回执。原来源/失败锁语义不改，14份context-v2只读/漂移0；getContext与getProfile(context)保持只读。员工/统计后端不扩写，交本地测试/压力/安全证据后停包，不提交部署、迁移或造数；状态只76。

> **当前放行 A01-B02-START-20261014**：X已核B02开工回执及R-V21-B02-01，允许现在按[B02 §1](../tasks/jade-v2-1/B02.md)实施并与A01并行，不重交回执。21路径不扩，userList/index.js归B02，B01其他37路径冻结；不可变revision/固定边界/完整快照方向获准，内部设计写入B02报告，需证明翻页一致且不拿最小XML或合成fileId当真实导出成功。云能力缺证保持未验，若实际SDK/范围不满足再报具体冲突；完成B02交回、不部署。X放行（本地未公开证据：`output/jade-v2-1/P00/A01-B02-start-20261014/report.md`）。下方等待为历史。

> **2026-10-14 · A01-B02-ISSUE-20261014**：B01本地交回已由X复核，[B02](../tasks/jade-v2-1/B02.md)已签发开工回执阶段。X将userList/index.js从B01移交B02预留单写，其余B01的37路径冻结。先只读核21路径（17现存/4待建）和实际B01基线并交开工回执，X核对后可与A01并行；当前未放行B02写代码。签发记录/基线（本地未公开证据：`output/jade-v2-1/P00/A01-B02-issue-20261014/report.md`）。保留B01成员/资料契约，云写、索引、迁移、部署及提交均不在签发内。

> **当前V2.1后端入口**：[B01账号成员](../tasks/jade-v2-1/B01.md)、[B02账单更正](../tasks/jade-v2-1/B02.md)，[API-A/M/P/L](ui-redesign/v2.1/api-contracts.md)。B01前须C01-S安全契约审查及X核对，未过不实现续登录。两包共享userList串行；设备凭证非长效业务会话，更正确认必须原子且导出快照不可变。旧21包不重开；云写/短信/迁移/部署另批，状态只76。

> **JADE-V2.0 当前B入口**：[B01—B08任务](../tasks/jade-v2/README.md)，[API-00—09](ui-redesign/v2/api-contracts.md)，[统筹COORD-06](ui-redesign/coordination.md)。B只后端与测试；新*Cents/旧元、券原子确认、财务白名单、sales对象权限、私有备忘先冻契约。B01/C00安全前置未过不接生产凭证；真实支付/短信/迁移按闸门，不自部署。旧前端B所有权仅历史。

> **新墨玉任务（2026-10-04起）**：B只负责云函数/数据/权限/统计/索引与后端测试，不再拥有全部前端。读 [统筹](ui-redesign/coordination.md) COORD-01至05及X明确任务书；启动提示词用COORD-05的B段。前端归A。**下文第20轮允许文件和提示词仅历史，不是新任务授权。** 未获授权不部署/建集合；真实状态只见76。

> 快照：2026-10-02 03:0x｜**第 20 轮当前活**：`tasks/round-20-b.md`（B20-1~4，**含云函数改动**）｜开工基线：`19b0ab0`（干净）。
> B 是用户单独打开的独立对话，不是 X 的子智能体。

## 开场提示词

```text
先读 AGENTS.md、docs/76-todo.md、docs/10-tech-design.md、docs/79-handover-b.md、tasks/round-20-b.md。
你是线 B：开发。第 20 轮开始 —— 按 tasks/round-20-b.md 做 B20-1~B20-4，只改允许文件，不要动 .wxss。
本轮唯一云函数改动是 ledgerList 新增 remove（权限 admin+finance、软删除）；部署由 X 做，你只交代码 + 用例。
不要自己提交；收工四行汇报，并把"云函数改动"单列出来。
```

## 第 20 轮目标

1. **账面抬头改版**：大数字那格改 **本月/本年结余**（切换跟结余，`annualOverview.balance` 已返回，不用改云函数）；
   三小项 = **本月收入 / 本月支出 / 待确认**；折叠摘要条不动。
2. **柱状图补月份**：X 轴标 **1…12 数字**（32rpx、浅灰、每格居中；格宽 62.5rpx 放不下"x月"）；读数带/中线/零数据口径不变。
3. **长按删账单**：云函数 `ledgerList` 新增 **`remove`**（`{source,id}`；角色 **admin+finance**；**软删除** `deleted:true` + `deleted_at/deleted_by`；
   找不到/已删 → `NOT_FOUND`）；账面页长按行 → `wx.showModal` 二次确认（带金额+用途）→ 成功后**重拉当月** + toast。
4. **完成改半屏 + 返回键**：新组件 `components/complete-sheet/`（**js/json/wxml 归你，.wxss 归 A**），
   列表页「完成」与详情页「完成并记账」**共用同一浮层**（摘要 + 取消/确认完成并记账；失败留在浮层）；
   `components/top-nav` 加 `canBack = getCurrentPages().length > 1`：**没有上一页时不渲染返回键**。

## 锁定口径与接口

- `ledgerList.remove`：白名单 `['admin','finance']`；软删除字段 `deleted / deleted_at / deleted_by`；**不物理删**；
  其余动作的合并口径必须排除 `deleted`（若现有合并没排除，补上并加用例）。**这是本轮唯一云函数改动**。
- `annualOverview(year)` 已返回 `income / expense / balance / months[12] / categoryBreakdown` → "本年结余"直接取 `balance`。
- 柱子数字：1…12（**不用"x月"**，两字标签 64rpx > 每格 62.5rpx）；月份全称仍在气泡里（如「10月」）。
- 半屏浮层组件名 `components/complete-sheet/`；`top-nav` 的 `canBack` 规则对所有页面生效（订单页/详情页立即受益）。
- 敏感/精度口径不变：`shortMoney`、金额单行省略、`fs-32` 适老字号、日志不打印敏感信息。

## 文件所有权

| 可以写 | 不许写 |
| --- | --- |
| `pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.json/.wxml`、`utils/**`、`cloudfunctions/ledgerList/**`、`tools/local-test/**`、`docs/10-tech-design.md` | 所有 `.wxss`（含新组件样式）、`project.config.json`、`docs/50/70/76/80`、任务书、C 报告 |

## 交付门槛

- 用例只增不减（基线 **343**）；`selfcheck`（Windows PowerShell 5.1）`FAIL=0`；`git diff --check` 干净。
- 必须覆盖：`remove` 的角色拒绝（staff/普通用户）、软删除（记录仍在、`deleted=true`）、删除后**当月合计/排行/日卡联动**；
  页面级长按→确认→刷新（取消不调用）；半屏浮层的打开/取消/确认/失败重试（两页同源）；`canBack` 栈深=1 不渲染返回键。
- **不部署、不造云数据**：部署与真云回读由 X 在闸门做；交回后停止，等 X 分诊，再由 A 接手样式。

## 交付

固定四行报告：做了什么 / 产出绝对路径与字节数 / 待确认 / 下一步。附 `git diff --stat`、套件前后数字、
**云函数改动清单**（哪个文件、加了什么 action、权限口径）。

## 上轮归档

- 第 19 轮 B 交付（`78fde90` + 微补丁 `0d56006`/`aaf8317`）：中线 0.62、饼图坐标兜底、表头改滚动位移、上拉 prepend、
  配色提亮、圆环+引线标签+图例+刻度+深色提示、U-23 屏幕坐标闭环锚定。
- 第 19 轮 C 审查：`tasks/review-r19.md`（0/0/2 可放行）；两条观察项不阻塞。

## 变更记录

- 2026-10-02 03:0x：第 20 轮派活（`tasks/round-20-b.md`）；建立本交接。
- 2026-10-02 01:2x：第 19 轮 B 补丁 2（U-23）过 X 复验；C 放行。
