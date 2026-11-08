# 任务书 · 第 15 轮 · 线 C（外部独立模型审查）

> 本任务书交给 C 的独立对话，不是子智能体任务。C 只允许写 `tasks/review-r15.md`，其余仓库只读。
> **当前状态（X，2026-10-01）：WAITING。** B `ad2d470` 与 X 云端中间闸门已完成，A 已解锁；
> A、X 最终预览和需求方真机验收尚未完成。在 X 填入最终 SHA 并明确通知前，不得提前开审。

## 一、开工闸门

X 开审时必须提供：

1. 第 14 轮基线 `4e39d28`，第 15 轮 B/A 提交与最终收口 HEAD。
2. 两个 PowerShell 解释器自检、完整套件和定向套件数字。
3. `ledgerList` 部署及回下载文件字节数/SHA256 MATCH；直接集合权限探针结果。
4. 跨分页同日、上海月末/年末、年度 12 月序列、用途圆形统计的云端回读证据。
5. DevTools preview 与需求方真机结论；设备信息未提供必须明确“未采集”。

任一输入缺失可列为【存疑/未验证】，但不能猜测通过。开工前先核 `git status`、`git log` 与
`git diff --name-status 4e39d28..<最终HEAD>`；工作区有来源不明改动就停止报告。

## 二、审查范围

### C15-1：日卡完整性

- `ledgerList.list` 达到 `pageSize` 时是否把末尾自然日补齐，再从下一日继续；单日超页长是否仍完整、无丢行。
- 加载更多合并后，同一天是否只有一张卡，行无重复且按时间倒序。
- 亚洲/上海月末 `23:59:59` 与次月 `00:00:00` 是否严格分月；待确认金额仍不计日卡合计。
- 统计完整/折叠、排行展开、待确认、底部安全区四态下，第一/最后日卡是否可完整看见。

### C15-2：月/年收入与统计权限

- 主数字切年后是否只改变“收入”主数字；本月支出、结余、排行和日卡仍按选中月。
- `annualOverview(year)` 是否只允许 finance/admin 且启用账号；普通用户/staff/停用账号必须拒绝。
- 自然年边界、确认状态、软删除、订单实收、欠款回收、手工收支与金额精度是否和月统计一致。
- 返回体不得泄露 openid、内部唯一键、创建者身份；旧动作/旧数据不能退化。

### C15-3：年度图表

- 排行头动作顺序是否为“图表入口在左、排行切换在右”，且都没有白框/胶囊/小点击区。
- 图标 `ledger-chart.png` 是否与任务书原件字节和 SHA256 一致。
- 柱状图是否固定 12 月、收入/支出可核数、零月保留；圆形图是否为已确认年度收入按用途，金额/百分比相符。
- 空数据、极端金额、单一用途、多个用途下是否不除零、不造假、不溢出；Canvas 失败时文本明细仍可用。
- 新页年份、图表模式、滚动位置及账面 `incomeScope` 是否按 `openid + route` 恢复，账号/路由不串状态。

### C15-4：待确认返回

- 待确认退出是否改用 `CONFIG.ICON.back` / `images/ui/back.png`，而不是 `switch.png`。
- 点击仍调用 `onClosePending` 回已确认流水，不误用页面栈返回；月份、筛选、月/年收入状态保持。
- `aria-label` 和 ≥88×88rpx 透明点击区不能退化。

### C15-5：用例与证据质量

- 既有用例只增不减；不得只改静态断言变绿，至少要有行为级跨分页、年边界、权限和汇总探针。
- mock 的日期/分页/Canvas 行为不能放宽到与真微信云或真机不一致。
- 区分离线、模拟器、云端、preview、真机；缺一层就写缺失，不得互相替代。
- 复查 R14-S-01 状态恢复观察项是否被本轮新增状态字段放大；若出现新证据，单独列问题，不篡改历史报告。

## 三、必须独立运行

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh -NoProfile -File tools\selfcheck.ps1
node tools/local-test/run-ledger.js
node tools/local-test/run-session.js
node tools/local-test/run-pages.js
node tools/local-test/run-cases.js
node tools/local-test/run-consistency.js
git diff --check 4e39d28..<最终HEAD>
```

本机缺某解释器或无云/真机权限时，如实写“未能验证”，不得引用 X 记录冒充自己运行。

## 四、唯一产出

只写：

`C:\Users\180423\WeChatProjects\miniprogram-7\tasks\review-r15.md`

报告包含：基线与 HEAD、命令原始汇总、【必须改/建议改/存疑】、准确文件/行号/复现、未验证项、证据分级。
最后固定四行：做了什么 / 产出绝对路径与字节数 / 待确认 / 下一步。C 不提交、不部署、不改实现，
也不自行宣布第 15 轮完成；结论由 X 分诊。

## 五、X 待填写的开审证据

- B 提交：`ad2d470`（X 已验收；15 文件、`+804/-17`、无 `.wxss` 越界）
- A 提交：`e61a3e6`（X 已验收；3 文件、`+338/-3`：`summary.wxss` / 新增 `ledger-stats.wxss` / `docs/80` §31）
- 最终 HEAD：`e61a3e6`（A 提交即最终；工作区干净）
- 云端回下载哈希：`ledgerList/index.js` 24739 B / `8135DA2DA4560DA3E5A463BD92334AF6BF05CE9D51AE2F7D384244FA85C0F47F`；
  `package.json` 189 B / `E13F150A5E2F01A5E075985ADEE4FA5D789D36DA533A44DD4A7D26333CE4ED4E`；均 MATCH。
- preview / 真机：**X 最终 preview 已生成** —— 包体 **244050 B**，码 `%TEMP%\codex-preview-r15.jpg`（47035 B）；
  **真机验收进行中**（需求方扫码后回填结论；设备信息没有就写"未采集"）
- C 开工通知：`未发出`

> 开审前置：X 两个 PowerShell 解释器复跑均 `FAIL=0 / WARN=1`（313 个结果、无 FAIL）；`ledger-chart.png`
> 3085 B / `416C1418…` 与任务书一致；`back.png` 2948 B。

### 五之二、开审通知（2026-10-01，X 发出）

- **真机状态如实登记**：需求方指示"交 C"时**未回报第 15 轮四项真机结果**（日卡不截断 / 月年切换 / 年度图表 / 待确认返回图标），
  设备信息亦未提供 → 本条按 **"真机未回报"** 记录，**不得**在报告里写成"真机通过"。
- 开审依据：B `ad2d470`（X 已验收）→ A `e61a3e6`（X 已验收）→ X 最终 preview 244050 B（`%TEMP%\codex-preview-r15.jpg`）；
  C 审**代码与证据链**，真机部分照上述状态写进"未能验证"。
