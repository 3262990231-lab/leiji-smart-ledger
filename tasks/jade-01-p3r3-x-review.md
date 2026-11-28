# JADE-01 · P3-R3交回：X离线验收

日期：2026-10-05。角色：X；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。

**结论：R3两文件修复包通过X离线验收，JADE-R2-X-01/P1在代码与离线层关闭。** 原始身份不再进入清理/场景诊断，身份保护和恢复检查保留。三页完整视觉及G3仍未验收，P3-B继续关闭；本包没有新的A代码退修项。

## 1. 文件与边界

| 核对对象 | X实核结果 |
| --- | --- |
| `tools/local-test/run-jade-user.js` | 115797字节；SHA256 `661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797` |
| [A报告](delivery-jade-01-a.md) | 140893字节；SHA256 `5250b0fc7a786968156830119a84fe716e08558b6ff9a6a1322702458c652650` |
| 原报告前缀 | 原132082字节完整；SHA256仍为 `b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d` |
| 48项源码/测试 | 相对R2仅runner变化，其余47项不变；另追加报告，符合[R3两文件白名单](round-jade-01-a-p3-r3.md) |
| 冻结输入/证据 | 58项字节/hash一致，含原47项、R2的9份项目外证据、R2 X报告和R3任务书；指定T2 PDF、旧图、B文件保持 |
| A本次离线日志 | `C:/Users/180423/AppData/Local/Temp/dsh-CByckw/r3-offline-verify.log`，1794字节；SHA256 `5365f64235509c47922c847421afb2e436d4050c6bc9abffeef4ae4f3750da25` |

runner无BOM、CRLF或行尾空白。原报告冻结前缀的六处旧行尾空白保持，不借本轮验收修改A报告。X本次仅落验收文档和状态，原始日志/脚本继续留在项目外。

## 2. 独立离线复验

| 执行 | 实际结果 |
| --- | --- |
| foundation | 54 PASS / 0 FAIL |
| progress | 66 PASS / 0 FAIL |
| user | 86 PASS / 0 FAIL；原84个ID与标题逐条保留，新增JU-85/86 |
| Windows PowerShell 5.1.26100.9444 selfcheck | exit0；FAIL=0/WARN=1；内部424 PASS＋1旧DEFECT |
| PowerShell 7.4.6 selfcheck | exit0；FAIL=0/WARN=1；内部同为424 PASS＋1旧DEFECT |

合计**630个不同用例PASS、0 FAIL、1旧DEFECT**，两个解释器不重复计数。X独立执行当前runner中的实际函数，使用合成原身份和未知身份，捕获结果、console与flush；没有连接微信或读取真实身份：

| X额外分支 | 三个输出通道无原始标记 | 保护/恢复结果 |
| --- | --- | --- |
| 未安装夹具、已有原会话 | 通过 | 原会话全部字段保持 |
| 未知身份、已有本轮备份 | 通过 | 明确拒绝覆盖；未知身份不变、备份保留、未恢复云方法 |
| 白名单夹具身份、已安装替身 | 通过 | 恢复原会话全部字段及存储；overall=true，成功后删除备份 |
| 与备份匹配的原身份 | 通过 | overall=true；逐字段`openid`结果仍为布尔true，成功后删除备份 |

另执行实际`mode()`/`noteScenario()`，普通、长名、未知、未观测四种结果仅带固定身份标签及布尔；未知身份不被覆盖，identityTrail/scenarios不含合成原始标记。受控内存备份仍保存恢复所需的原值，未用删备份/删保护来通过脱敏检查。

`--cleanup-r1`仍调用`cleanupRuntime(ctx,true,true)`；A已在R3-5正确更正R2的“不再硬写saved=true”表述。截图与日期检查顺序保持。作者红→绿为其报告记录；X本轮验证的是修后版本，不将作者记录冒充X重现。

X临时验证器首次比较VM内对象与外部对象时，`deepStrictEqual`因跨上下文原型不同报错；对这些纯JSON会话字段归一化后仍逐字段比较，通过。只改项目外X验证器，没有修改A实现或弱化身份/备份检查。该误报记入历史错误JH-07。

## 3. 证据与验收限制

X证据目录：`C:/Users/180423/AppData/Local/Temp/jade-01-x-p3r3-review-LGyM9e/`。核心为`file-audit.json`、`privacy-verification.json`、`local-results.json`和五份离线日志；脚本`audit.cjs`、`run-local.cjs`也在该目录。临时原件若以后缺失，须补采，不能仅凭报告声称仍可访问。

R3要求离线验收，因此**没有微信重跑或新图不是本包退修理由**。R2两次截图超时的原因仍未确认；R1原图、R2运行结果只能归属各自版本，不能代替R3微信或最终UI通过。

剩余验证由X分开安排，活待办仍只维护在[76](../docs/76-todo.md)：

| 未完成门槛 | 后续需要的证据 |
| --- | --- |
| 截图环境 | 单独核对项目/实例与公开截图接口，先取得最小稳定证据再跑整套；沿用有界停止规则，当前不启动探针/CLI/清缓存 |
| 三页视觉与G3 | 指定T2 PDF（本地未公开证据：`output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf`）的同状态对照；日期新探测、折叠尺寸、空错、长名大数及完整流程 |
| 边界和最终确认 | 320/375/430、系统大字、读屏；用户视觉确认与Android/iPhone设备信息、真机交互 |
| 发布前独立证据 | 墨玉C审查、另行授权的云查询/索引及部署/MATCH；本次均未做 |

A本包停止；不签发重复的A代码补丁，不放行P3-B。未提交、部署、安装软件、跨聊天发送或派代理。X离线复验不等于C独立审查。

问题关闭登记在[70](../docs/70-stage-report.md)，命令输出在[80](../docs/80-verification.md)，防复发已更新[历史错误JH-05/07/11](../docs/ui-redesign/error-history.md)。
