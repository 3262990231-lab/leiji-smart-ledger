# 墨玉任务 JADE-03-A05-R1 · A · 退修：删年度兜底，统计页只走 `statistics`

## 1. 身份、版本、基线

- 角色：A；规格：JADE-1.0；基线＝**工作区当前状态**（你的 A05 交付未提交 ＋ X 本轮已改的三个 runner 与新增断言 **K-27**）。
- 来由：A05 交回后 X 跑闸门——**除一项外全绿**（`run-pages` 185/0、`run-jade-stats` 19/0、其余八套件不回退、selfcheck 第 11 项四条 `statistics|…` WARN **已消失**＝接线属实）。唯一阻断项＝你在报告里主动交底的那条**年度兜底路径**。
- 本任务由 X 出具、需求方转交。**先复述（本包很小，复述三行即可），X 核对后开工。**

## 2. 唯一目标

删除 `pages/finance/ledger-stats/ledger-stats.js` 的**年度兜底路径**：年模式遇到 `statistics` 的服务类错误（`INTERNAL_ERROR`／`NETWORK_ERROR`／`AGGREGATION_INCOMPLETE`）时**不再**回落 `ledgerList.annualOverview`，一律走 jade 失败态＋分区重试。

**为什么要删（X 的裁定理由，不是风格偏好）**

1. 该兜底**只为让 K-20 保持绿而存在**。K-20 的原前提是「统计页＝账面年度页的调用方」——本轮把统计页数据源换成 `statistics` 后，这个前提**已被设计改掉**。X 已重写 K-20（只守「云函数实现＋**账面页**仍在调用＋docs/10 契约行」），旧前提不再需要这条兜底。
2. 统计页与账面页是**两套实现算同一指标**：回落等于在同一页面上混口径——正常时看不出来，出事时反而给用户一组来源不同的数字。
3. DEV-05 指定 `statistics` 为该页**唯一**数据源；本项目的既有口径是「失败不伪装成功」，而不是「失败换一套口径顶上」。

## 3. 必读

- 本任务书；[A05 任务书](round-jade-03-a.md) §6-G（口径红线）、§6-J（空态与失败）；
- `tools/local-test/run-consistency.js` 里的 **K-27**（X 本轮新增，就是本条退修的机器守卫）。

> **编号更正（2026-10-07 · X）**：本退修单首版把该断言写成 K-22——那是**撞号**（K-22 已被 `ledgerList.remove` 契约占用）。A 在复述中指出，X 已改名为 **K-27**（现有最大为 K-26），并同步任务书与 76/77/80。**这是 X 的错，感谢指正。**

## 4. 文件白名单与禁止项

| 路径 | 范围 |
| --- | --- |
| `pages/finance/ledger-stats/ledger-stats.js` | 删兜底分支及其映射/文案/字段 |
| `pages/finance/ledger-stats/ledger-stats.wxml` | **仅删第 93 行**那一条 `wx:if="{{money.data.fallback}}"` 死分支（X 已授权，见 §10） |
| `tools/local-test/run-jade-stats.js` | **JS-19 改写**（原 ID 保留，不删例） |
| `tasks/delivery-jade-01-a.md` | 末尾追加「JADE-03-A05-R1」段；前 288348 B 前缀 `56ED2284…` 逐字节不变 |

禁止：其余全部（含 `ledger-stats.wxss`／`ledger-stats.json`）。不提交、不部署、不建集合、不改索引、不接下一包。

## 5. 编号步骤

1. 复述三行（目标／文件／验收）。
2. 删掉兜底分支、把 `annualOverview` 映射成 DEV-05 形状的适配代码、界面「兜底」说明与「待确认显 —」的特例（该特例只服务兜底）。
3. 自查：`ledger-stats.js` 中**不得**再出现 `call('ledgerList'` 或 `action: 'annualOverview'`。
4. `run-jade-stats.js` 的 **JS-19 改写**：原 ID 保留，断言改为「年模式 + 服务类失败 → 走失败态（jade 失败分区），**不回落旧口径**、不显示兜底文案」。
5. 跑 §6 全绿，四行交回。

## 6. 验收

- `node tools/local-test/run-consistency.js` → **27 PASS / 0 FAIL，其中 K-27 必须转绿**（当前它是唯一 FAIL，原因就是这条兜底；K-22＝`ledgerList.remove` 契约本来就是 PASS，别误动）。
- 双解释器 `selfcheck` → **FAIL=0 / WARN=1**，且第 11 项`statistics|…` 四条明细**仍然缺席**。
- `run-pages` 185/0、`run-jade-stats` 全绿、`run-jade-user` 107/0、`run-jade-foundation` 54/0、`run-ledger` 43/0、`run-requests` 67/0、`run-records` 41/0、`run-jade-finance` 11/0、`run-jade-progress` 66/0、`run-session` 18/0 **不回退**；`git diff --check`=0。
- 交回：四行＋改动文件绝对路径/字节数/SHA256＋报告纯追加（前缀 `56ED2284…` 保持）＋JS-19「原语义→新语义」一行说明。

## 7. 必须保留

A05 已通过的全部内容不动：UI-08 两模式与图、UI-09/23/25、底栏四格、R5 同款滚动与下拉（**结束仍恰一次 `stopPullDownRefresh`**）、`bind:dbltap="onUserDblTap"`、四条 `statistics` 字面量调用、jade 五态与零系统弹层、缓存隔离与竞态丢弃。

## 8. 交付与停止

只交 §4 三个文件；交回 X 后停止，不部署、不提交、不接下一包。

## 9. 冲突报告

若你认为删掉后某条既有断言（非 K-27）会失去覆盖，**报 X**，不要自行改白名单外的文件。X 已在本轮更新 `run-jade-user.js` JU-01（升级为「有入口必须有页面」）、`run-jade-foundation.js` JF-18（admin 四键）与 JF-43（九图标）、`run-consistency.js` K-20（去掉统计页要求）——这四处与本退修无关，你不需要动。

## 10. X 回执（待 A 复述后填写）

### 10.1 复述核对（2026-10-07：**通过，可开工**）

- **基线**：实测 HEAD=`fafc8d8`（X 四处 runner 更新与 K-27 已提交）；工作区＝A05 的 20 件未提交交付，与 A 的备案一致。当前 `run-consistency` 实测 **26 PASS / 1 FAIL（total 27）**，唯一 FAIL＝**K-27**（`statsNoLedgerList=false`），与 A 报的一致。
- **三行复述**：目标（只删年度兜底）、文件范围、验收——均与 §2/§4/§6 一致，照准。

### 10.2 裁定：`ledger-stats.wxml:93` 死分支——**准删，白名单已加该文件**

- 裁定：**扩白名单**，把 `pages/finance/ledger-stats/ledger-stats.wxml` 加进本包，**只删第 93 行**整行。
- 理由：①删掉 JS 后该 `wx:if` 绑定的是永不可能为真的字段，属**死分支**（本项目对同类问题有先例：C02 曾把 `summary.wxml` 的空绑定列为建议改）；②该行是**你自己本轮写下的文案**（「本页按年度账目兜底」），留着会与删兜底后的行为直接矛盾——用户永远看不到它，但读代码的人会以为还有兜底路径；③它是本页的同一交付件，不涉及跨线文件。
- **不许连带删的两处**：①`class="jade-stats-empty"` **保留**——第 92 行的「暂无流水」空态仍在用它，wxss 不动；②`ledger-stats.js` 里 `normalizePeriod(nextType, fallback)` 的局部变量 `fallback` 是**期间默认值**，与年度兜底无关，**不要删**。交回时请在报告里给一条全页检索证据：除上述期间默认值外，`ledger-stats.{js,wxml}` 中不再出现 `fallback`／兜底文案。

### 10.3 编号更正（X 的错，A 已指出）

本退修单首版把新断言写成 **K-22**——撞号（K-22 已被 `ledgerList.remove` 契约占用）。A 在复述中指出；X 已改名 **K-27** 并同步任务书与 76/77/80。验收时以 **K-27** 为准（K-22 本来就是 PASS，不要动它）。
