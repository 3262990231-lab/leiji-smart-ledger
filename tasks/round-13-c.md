# 任务书 · 第 13 轮 · 线 C（外部独立模型审查）

> 这是一份给**独立 C 模型 / 独立会话**的 Markdown 任务书，不是子智能体派发。
> C 只读仓库，只允许新增或覆盖 `tasks/review-r13.md`；不改代码、不改既有文档、不提交、不部署。

## 一、开工闸门

- 仓库：`C:\Users\180423\WeChatProjects\miniprogram-7`
- 第 12 轮基线：`1f8ec70`
- 第 13 轮代码候选：`59e1858`
- 当前状态：本地代码、自检和 DevTools 预览已完成；`ledger_entries` 集合、最严权限、索引、三云函数部署、回下载哈希和第 13 轮真机尚未闭环。
- **只有 X 明确说“云端闭环完成，可以开审”后，C 才开始最终审查。** 若收到本任务书时仍没有云端证据，只能把对应项写成“存疑 / 未验证”，不得推测通过。

开工先核：

```powershell
cd C:\Users\180423\WeChatProjects\miniprogram-7
git status --short
git log --oneline -3
git diff --stat 1f8ec70..59e1858
```

若候选 SHA 不存在、工作区出现来源不明的代码修改，或 X 给出的最终派审 SHA 与本任务书不一致，先停止并向 X 报告，不要自行猜测审查范围。

## 二、需求口径

1. 订单列表仅保留完整门店地址、状态、用量、应收、已收、实时累计欠款、当前主操作和详情；工作人员、上报时间、自定义业务项及所有次要操作移入详情。
2. 所有角色的底栏页按 `openid + route` 保存会话级滚动与选择状态；不保存弹窗、错误、loading 或未提交表单；30 秒新鲜期与脏标记不能擅自重置筛选。
3. 账面初始约为顶部 1/3 统计、底部 2/3 按日流水；下滚超过约 80rpx 折叠统计，回顶展开并有回差；排行默认三行，可按用途 / 门店切换并展开。
4. 日卡显示当日收入 / 支出；流水显示用途、时间、备注、正负金额；双击同一条才进详情；右下角“记一笔”避让底栏。
5. 手工账可编辑；订单账只可改用途和备注。财务改已确认手工账后重新待确认，老板修改保持确认；订单账用途 / 备注修改不改变确认状态。
6. 已确认订单的 `paid_amount` 计加油收入；订单欠款不在发生月计收入，实际结清时按结清额计当月收入；待确认账不进统计、日卡或排行。
7. 本项目不做在线交易；所有写操作走云函数；权限只能由云函数根据服务端身份决定；删除只软删除。

## 三、审查范围

以 `git diff --name-status 1f8ec70..59e1858` 为代码范围，重点文件：

- `cloudfunctions/ledgerList/**`
- `cloudfunctions/oilRecord/index.js`
- `cloudfunctions/userList/index.js`
- `pages/finance/summary/**`
- `pages/finance/ledger-detail/**`
- `pages/staff/requests/**`
- `utils/session-state.js`、`utils/ledger.js`、`utils/config.js`
- 七个在用底栏页面的状态恢复接线
- `tools/local-test/run-ledger.js`、`run-session.js`、`run-pages.js`、`mock-cloud.js`

`AGENTS.md`、`docs/40-agent-workflow.md`、`docs/76-todo.md`、`docs/90-lessons-learned.md` 是第 13 轮开工前已有的未提交规则文档修改，不得误算成第 13 轮代码产出，也不得覆盖。

## 四、必审项目

### 4.1 权限与敏感数据

- 普通用户和 staff 不能读写账面；finance 不能确认手工账；admin 身份不能由前端参数伪造。
- `ledger_entries` 仅管理端可读写；前端不得直读；列表 / 详情不能下发 openid、内部创建者等敏感身份。
- `oilRecord.updateLedgerMeta` 只能改用途和备注；不得借 patch 改金额、油量、归属、确认状态。
- 所有写动作均检查角色与 `is_active`；不得通过隐藏按钮代替后端权限。

### 4.2 统计与时间

- 亚洲 / 上海自然月边界，尤其核跨月、月初、月末和 UTC 转换。
- 订单实收、手工收入、手工支出、结余、待确认、日卡、用途排行、门店排行口径一致。
- 未关联门店的手工收入归“未关联门店”；旧 `oil_records` 缺少用途新字段时回退“加油”。
- 大于 1000 条时不能因默认分页静默截断；金额计算避免浮点累计误差。

### 4.3 结清事务与幂等

- `settleDebt` 必须在同一事务内完成“写欠款回收收入 + 结清用户欠款”，任一步失败均不得留下半成功。
- 重复结清、零欠款、客户端超时重试、并发调用均不得重复生成收入。
- 幂等键、事务 API 调用格式和 mock 行为必须与锁定的 `wx-server-sdk@2.6.3 / @cloudbase/node-sdk@2.9.1` 一致，不能只因 mock 放宽而变绿。

### 4.4 编辑与留痕

- finance 修改已确认手工账后回到待确认；admin 修改保持已确认；admin 才能确认。
- 订单账修改用途 / 备注不改变原确认状态；金额、油量、收款、欠款必须回订单详情修改。
- `change_logs` 只记录必要差异，不得泄露 openid 等敏感身份；无物理删除入口。

### 4.5 页面与状态恢复

- 订单列表确实隐藏工作人员、上报时间和业务项；取消、改预约、追加备注、终止均可在详情完成，权限和二次确认未倒退。
- 七个在用底栏页面的状态键都含 `openid + route`，不同账号、不同页面不串状态。
- 恢复顺序是缓存 / 视图优先，再按 30 秒 TTL 和 dirty 决定刷新；刷新不重置筛选和滚动。
- 账面折叠阈值与展开阈值存在回差；排行默认三行；展开向下推；双击判定必须同一 id 且超时后失效。
- 页面销毁或底栏 `redirectTo` 后仍能恢复；弹窗、loading、错误和未提交表单不被保存。

### 4.6 用例质量与兼容

- 旧接口仍可用，旧 `oil_records` 正常展示。
- 对照 `1f8ec70` 核用例只增不减；不得通过删除用例、弱化断言、让 mock 偏离真 SDK 来制造全绿。
- 检查前端声明的 action 均由云函数实现；集合名、角色名、用途分类副本一致。

### 4.7 云端与真机证据

- 必须看到 `ledger_entries` 已创建、权限为仅管理端可读写、索引已建。
- 必须看到 `ledgerList`、`oilRecord`、`userList` 部署成功，并有回下载文件大小 / SHA256 与本地一致证据。
- 必须看到直接数据库探针覆盖 `ledger_entries` 并返回权限拒绝；云函数测试不能替代直接集合探针。
- 第 13 轮真机若没有设备、系统、微信版本和操作结果，明确写“未验证 / 未采集”，不能拿 DevTools 预览或第 12 轮真机口述替代。

## 五、必须独立运行

两个 PowerShell 解释器各跑一次：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh -NoProfile -File tools\selfcheck.ps1
```

再单跑关键套件，保留原始汇总：

```powershell
node tools/local-test/run-ledger.js
node tools/local-test/run-session.js
node tools/local-test/run-pages.js
node tools/local-test/run-cases.js
node tools/local-test/run-consistency.js
git diff --check 1f8ec70..59e1858
```

X 的候选证据仅供对照，不能代替 C 独立复跑：

- 两个解释器：`FAIL=0 / WARN=1`
- 10 套件：292 个结果，`FAIL=0`，其中旧有 `DEFECT=2`
- 账面 `21/21`、状态恢复 `10/10`、页面 `86/86`
- DevTools 预览：`√ preview`；X 最终包 `215833 B`
- 唯一 WARN：旧排班 action `shiftList|all/add` 无页面入口，与第 13 轮无关

若复跑结果不同，以 C 的原始输出为准并给出复现路径。

## 六、产出格式

只写：

`C:\Users\180423\WeChatProjects\miniprogram-7\tasks\review-r13.md`

报告必须包含：

1. 审查 SHA、工作区状态、命令与原始汇总。
2. 【必须改】、【建议改】、【存疑】三档；没有也写“0 条”。
3. 每条问题给唯一编号、严重度、文件与准确行号、触发条件、复现命令 / 输出、影响、最小修复建议。
4. 单列“云端证据”和“真机证据”，严格区分已验证 / 离线 / 预览 / 未验证。
5. 检查是否存在“只改测试变绿”、mock 与真 SDK 偏离、旧用例减少。
6. 最后给“可放行 / 不可放行 / 有条件放行”，但整轮完成只由 X 判定。

固定四行回报：

```text
做了什么：
产出文件路径与字节数：
待确认：
下一步：
```

## 七、禁止事项

- 不改任何实现来让测试通过。
- 不部署、不建集合、不改权限、不造云端数据。
- 不把 mock、静态扫描、DevTools 预览写成真实云或真机通过。
- 不自行宣布第 13 轮完成。
