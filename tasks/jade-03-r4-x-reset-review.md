# JADE-03-R4 · X · 现状、回滚与逐项标准交付

> 2026-10-08。结论：已按用户选择回到A05-R2代码，R3历史完整保留；R4详细标准和A任务书已落盘。R2、R3都不能称最终视觉通过。X本次没有实施第四版前端。

## 1. 现在是什么状态

| 层级 | 当前事实 | 证据边界 |
| --- | --- | --- |
| 代码 | 回滚提交 `a95204b951d6ea8c999ccc75c3c2e10b4677e451`；19个受影响文件逐字节恢复到 `437aae5e7da532b272118b61cd2b3f816643f722` | 前端/工具成套回退，不是对R2质量重新背书 |
| 历史 | 回滚前HEAD=`fae0add52b9372ad20c1830c55ce0f552d3af127`；R3/R3-R1候选=`ae96a80` | 使用正向恢复提交，没有reset/删除提交；历史报告、规范和原图保留 |
| 视觉 | 用户否决R3/R3-R1；R2同样未过最终验收 | 之前局部脚本PASS不能覆盖用户否决；新规格不等于实现 |
| 后端 | B01 statistics历史已有部署/回读记录，本次未改云函数 | 本轮没有重验云端，不能用本地回滚称云回滚/新部署 |
| 离线 | 双解释器selfcheck=0失败、1既有警告；pages190/0、stats21/0、user107/0 | 恢复R2测试基线；R3的195/27不能沿用作当前结果 |
| 微信/设备/C | 本轮未编译微信、未出新预览、未做页面真云联调、未真机验收、无独立C审 | HTML设计稿测绘仅提取标准，不是微信实现证据 |
| 交付 | [R4逐项标准](../docs/ui-redesign/visual-standard-r4.md)、[49场景索引](../docs/ui-redesign/t2-page-standard-index.md)、[A返修任务书](round-jade-03-a-r4.md) | A/B/C仍为用户独立对话，未自动派发或发送消息 |

用户指定的 `jade-01-p3r3-x-review.md` 是首轮日志脱敏的历史复验，不是A05统计UI验收依据。唯一活待办仍在 [76](../docs/76-todo.md)。

## 2. 用户本轮已经定下的内容

1. 回滚点就是A05-R2 `437aae5`，无需再次询问。
2. 颜色按PDF逐位置核对：墨玉抬头、白卡、青瓷分段、金棕支出；不能只把代码里的色号列为合规而仍用错位置。
3. 期间和粒度放抬头文字 `2026 · 按月` / `2026年10月 · 按日`，没有单独超大年月按钮。金额/客户分段独占一行。
4. 三页顶部三胶囊默认同宽高/字号/圆角/左右留白/gap，长数允许适当变宽，不拆数字、不省略、不缩字。**统计页因大金额抬头可纵向特殊**，这是用户回答「那就统计特殊」；账单/订单位置仍相同。
5. 账单待确认卡与订单搜索卡统一首个大容器规格；日组/订单列表壳体、最后一行内距和屏幕底部留白一致，不贴边。
6. 表头、分组柱、紧凑环形图、客户折线及消费切换均逐项验收。用户说「排班」后具体描述统计排版，本包没有扩大为排班业务改动。

具体值见R4 C/H/K/P/T/G/L编号。原稿不相等而用户要求统一的部分单独标来源，例如首卡114px是X基于原105.25/113.48统一的R4执行值，绝不说PDF原本相同。原PDF所有场景逐节点实值保留在索引，用户覆盖优先。

## 3. 回滚的范围与完整性

持久清单：[jade-03-r4-rollback.json](jade-03-r4-rollback.json)，包含before/target/rollback提交、每个回滚文件的原值与目标字节/SHA256、当前匹配数、日志字节/hash；A本包全部已有白名单文件另列基线指纹。

操作策略：先把19个文件当前字节保存到 `tmp/jade-a05-r4-rollback/before/`，再从目标提交逐文件取原始blob恢复；用SHA256核19/19 MATCH，定向提交19个文件。没有删除未跟踪的 `docs/design-preview/`、`output/`、`tmp/`，没有覆盖A历史报告，也没有回退仍有历史意义的规范与验证器。

```text
git diff 437aae5 a95204b -- pages components styles utils tools/local-test tools/selfcheck.ps1
输出：空（上述生产/测试树与R2相同）
git show --stat a95204b
输出：19 files changed, 1745 insertions(+), 1873 deletions(-)
```

回滚包含 `tools/selfcheck.ps1` 的R2版本：当前不再有R3第13项锁检查。保留的旧checker另行执行为 `FAIL=18/EXIT=1`，照实登记；这些是R2与历史R3映射的差距，既没有悄悄改绿，也不能用旧规则覆盖用户最新要求。

## 4. 重复返修的已确认原因与待运行核验

- X此前把原始CSS提取称为完整视觉门槛，但checker只有9组样式/29项属性和若干结构检查。`filter(...)[0]`只取首条匹配声明，提取器也不保留媒体上下文，不等于浏览器真实级联。它不验证父容器位置、内联值、Canvas或交互，不能推出“全量视觉一致”。
- 共同类名不能证明共同位置：父容器padding、抬头高度、层叠和卡内距均会改变实际几何。本次量了49场景、399控件、2724个可见结构/文字节点，并写入运行时量值的验收矩阵。
- 旧R3-Q3曾以checker要求反驳用户允许长数变宽，并接受断金额；该裁定撤回，以U-04和K09替代。
- R2消费组件源码发 `modeChange`，父宿主绑定 `modechange`；点击后局部 `innerMode` 还会在 `compute()` 读取旧父prop时被写回。Node隔离探针复现“触发消费事件、最终仍people/人/两线图例”，见清单内 `mode-state-probe.json`。**这证明旧状态覆盖分支存在，不独自证明微信全部时序或事件大小写根因**；最终必须微信真实点击闭环验证。旧JS-11只验证发事件，不足以证明可用。

新增 [JH-18](../docs/ui-redesign/error-history.md) 记录这些具体检查缺口；JH-17原失败保留并追加最新处理，不再向用户索要已经给出的具体条目。

## 5. 本轮实际验证

| 命令/取证 | 结果 | 原始记录 |
| --- | --- | --- |
| PowerShell5.1 `tools/selfcheck.ps1` | EXIT=0，FAIL=0/WARN=1 | `tmp/jade-a05-r4-rollback/selfcheck-ps51.log` |
| PowerShell7 `tools/selfcheck.ps1` | EXIT=0，FAIL=0/WARN=1 | `tmp/jade-a05-r4-rollback/selfcheck-ps7.log` |
| `node tools/local-test/run-jade-stats.js` | 21 PASS/0 FAIL | `tmp/jade-a05-r4-rollback/jade-stats.log` |
| `node tools/local-test/run-jade-user.js` | 107 PASS/0 FAIL | `tmp/jade-a05-r4-rollback/jade-user.log` |
| `node tools/check-t2-lock.cjs` | EXIT=1、FAIL=18，历史锁差距如实保留 | `tmp/jade-a05-r4-rollback/old-lock-gap.log` |
| `node tmp/jade-a05-r4-closeout.cjs` | 回滚19/19 MATCH，旧状态覆盖探针复现 | `tasks/jade-03-r4-rollback.json` |
| `node tmp/jade-a05-r4-measure.cjs` | 49场景/399控件/2724节点，离线同源设计稿 | `tmp/jade-a05-r4-pdf/computed-nodes.json` |
| PDF原页渲染＋缩图检查 | 实际目视20/26/28/30/96/98页；105页文字已提取 | `tmp/jade-a05-r4-pdf/`；没有宣称49场景全部人工目视 |
| `git diff --check` | EXIT=0 | 本轮终检命令输出 |

selfcheck内部已跑：cases40/0/1旧DEFECT、features25/0、pages190/0、services11/0、requests67/0、records41/0、ledger43/0、session18/0、probeRetry7/0、consistency27/0。未把旧DEFECT写成回归或已修复。

标准/任务书完成后已再跑双解释器自检，两者EXIT=0、FAIL=0/WARN=1，终检日志及SHA见回滚清单finalEvidence。新文档本地链接12项无缺失，49场景/399控件/2724节点/78规则编号齐全，回滚19/19及A白名单24/24 MATCH。旧checker说明修正后仍FAIL=18，原规则JSON除标题/用途外逐项相同；不得拿规格源HTML截图替代新前端微信验收。

## 6. 交接

本次用户设计选择均已记录，无回滚点或统计高度待确认。A下一步按R4任务书复述目标/文件/契约/验收，交X核对后实施；B本轮无新增任务；C在新候选冻结后独立审查。320/375/430、系统大字、读屏、键盘、安全区、页面真云联调、设备/OS/微信版本仍未采集，不能宣布“一次过”或最终完成。
