# 任务书 · 第 14 轮 · 线 B（手工账写入修复 / 图标接线）

> 本任务书交给 B 的独立对话，不是子智能体任务。B 不修改任何 `.wxss`。
> 第 14 轮前代码基线：`533a971`；实际开工前先核 `git status` 与 `git log -1`。
> **完成状态（X，2026-10-01）**：B 已交付 `ed540f3`；X 本地 301 项无 FAIL，`ledgerList` 已部署并回下载 MATCH，真云连续四笔成功。B 本轮停止，等待新任务书。

## 一、开工闸门

1. 读 `AGENTS.md`、`docs/76-todo.md`、`docs/10-tech-design.md`、`docs/79-handover-b.md`。
2. 工作区若有来源不明修改，停下报告；不得覆盖。
3. 跑 `powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1`，记录基线数字。
4. 本轮不改 `.wxss`、`docs/50`、`docs/70`、`docs/76`、`docs/80`。

## 二、B14-1：修复第二笔手工账必失败

### 已复现事实

真实云端 admin 调用：

```text
ledgerList.addManual(income, stove, 0.01, 2026-10-01)
-> transportOk=true, ok=false, code=INTERNAL
-> message=服务异常，请稍后重试, created=false
```

回读：2026-09 有 `ledger_entry/manual=1`，2026-10 有 0 条手工账。当前 schema 把
`settlement_key` 定义为“手工账没有”，但部署时按任务书建成唯一索引。CloudBase 官方索引规则明确：
唯一索引字段不存在时值按 `null` 处理，不允许两条记录都缺字段：
<https://docs.cloudbase.net/database/data-index>。

### 定稿修法

- 新增手工账时，由云函数生成唯一、ASCII、无 openid 的内部键，写入 `settlement_key`。
- 手工键格式固定 `manual_<随机唯一段>`，总长不超过 80；使用 Node 内建安全随机源，不引入 npm 依赖。
- 欠款回收继续使用现有确定性 `debt_<userId>_<累计分>`，不得破坏 R13 幂等。
- `updateManual` 绝不修改既有 key；旧手工账没有 key 仍能读、改、确认。
- 列表 / 详情继续不下发 `settlement_key`、openid 或内部创建者。
- 更新 `docs/10-tech-design.md`：该字段改成“内部唯一键；手工账为随机 manual key，欠款回收为确定性 debt key”。
- 不靠前端生成 key，不允许 event 注入 / 覆盖 key。

### 用例

- 连续调用两次 `addManual` 均成功；两条 key 非空、不同、均为 `manual_` 前缀。
- event 伪造 `settlement_key` 不生效。
- 旧缺 key 手工账仍可 detail / update / confirm。
- 欠款结清两次仍只产生一条 `debt_` 收入。
- 云函数异常日志可保留错误码，但返回前端不得下发堆栈、openid 或数据库内部详情。

## 三、B14-2：复制并接入图标

必须复制原 PNG，禁止使用缩图副本：

| 源文件 | 目标文件 | 字节 | SHA256 |
| --- | --- | ---: | --- |
| `C:\Users\180423\Downloads\，indf\切换 (1).png` | `images/ui/switch.png` | 3524 | `3A11CDB0B3AD06AEC25005F468AF2CE6C3376DE244BD4E1D2E9EAFFF80607720` |
| `C:\Users\180423\Downloads\，indf\切换器左.png` | `images/ui/month-prev.png` | 2423 | `F8F5E8C7E625D91CCED07B25045936A842BD642DA3A08EC1AE1B2D6DE942460B` |
| `C:\Users\180423\Downloads\，indf\切换器右.png` | `images/ui/month-next.png` | 2384 | `A2C516A3AE662A1641B5692D4A042211B7CF12C58C5B24EFAA1E012ACE6A4684` |

接线要求：

- 完整统计区的上月 / 下月：删除可见字符 `‹` / `›`，改用左右图标。
- 折叠摘要条也补同一组左右图标，月份本身仍可点击直接选择。
- 收入排行标题显示当前维度（“收入排行 · 用途”或“收入排行 · 门店”）；切换动作只显示 `switch.png`，不再出现“切换”文字。
- 待确认列表返回已确认流水：保留“待确认账目”作为状态标题，动作只显示 `switch.png`，不再显示“返回已确认流水”。
- “全部 / 收入 / 支出”是三个明确筛选值，继续保留文字；“展开 / 收起”是披露动作，也继续保留文字。本轮不要滥用切换图标。
- 图标节点提供明确 `aria-label` / 可访问名称；点击事件和状态缓存口径不变。
- 只增加稳定 class，不写内联颜色 / 尺寸；样式交给 A。

## 四、B14-3：保持按钮结构统一

检查本轮涉及页面的主操作都继续使用 `.btn` + 尺寸类；不得新增蓝色内联样式。颜色由 A 在全局 WXSS 统一处理。

## 五、门槛与交付

- 既有测试只增不减；至少新增手工账唯一键、伪造 key、旧数据兼容、图标接线和无文字箭头的用例。
- 两个 PowerShell 解释器能用时都跑；`FAIL=0` 才交付。
- `git diff --check` 干净；定向提交，不用 `git add -A`。
- 不部署、不造真实云数据；把提交 SHA 交 X。
- 固定四行报告，并给出所有产出绝对路径和字节数。

## 六、禁止项

- 不修改任何 `.wxss`。
- 不把唯一索引删掉来掩盖代码问题。
- 不让前端决定内部 key。
- 不物理删除既有手工账或测试数据。
- 不自行宣布第 14 轮完成。
