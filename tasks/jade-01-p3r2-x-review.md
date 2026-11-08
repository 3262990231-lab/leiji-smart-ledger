# JADE-01 · P3-R2交回：X复验与定向退修

日期：2026-10-05。角色：X；HEAD仍为`7a4217d78f985aea229cabf23605e4222a56b5db`。

**结论：两文件范围、版本和628项既有离线检查通过，但R2新增的清理日志会输出原始openid，违反AGENTS硬规则。X已用纯合成身份离线复现，R2不验收。** [R3](round-jade-01-a-p3-r3.md)仅修日志脱敏和交付表述；本轮不再运行微信夹具，P3-B继续关闭。

## 1. 范围与版本

| 核对对象 | 当前事实 |
| --- | --- |
| `tools/local-test/run-jade-user.js` | 109068字节，SHA256 `1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca` |
| [A报告](delivery-jade-01-a.md) | 132082字节，SHA256 `b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d`；原114397字节前缀完整 |
| 源码/测试48项 | 相对[R1快照](jade-01-p3r1-x-snapshot.json)，仅runner变化，其余47项不变；另追加A报告，符合两文件白名单 |
| 冻结输入和旧证据 | 本次核47项，无hash差异；指定PDF、旧图、B文件及前序X产出保持 |
| A原始证据9份 | 字节/hash全部与R2报告一致；两个运行结果和两个manifest各含当前48项，console摘要与JSON的主失败/清理结论一致 |

原始证据保持项目外路径，不在项目内复制。X文件核验和离线日志也存放于：
`C:/Users/180423/AppData/Local/Temp/jade-01-x-p3r2-review-cVcFjy/`。
核心文件为`file-audit.json`、`privacy-regression.json`、`local-results.json`，含原始文件指纹及验证输出；临时文件若以后缺失，须补采，不能仅凭本报告声称原件仍可访问。

## 2. X独立离线复验

| 执行 | 实际结果 |
| --- | --- |
| foundation | 54 PASS / 0 FAIL |
| progress | 66 PASS / 0 FAIL |
| user | 84 PASS / 0 FAIL；原77个ID与标题均保留，新增JU-78至84 |
| Windows PowerShell 5.1.26100.9444自检 | exit0；FAIL=0/WARN=1；内部424 PASS＋1旧DEFECT |
| PowerShell 7.4.6自检 | exit0；FAIL=0/WARN=1；内部同为424 PASS＋1旧DEFECT |

合计628个不同用例PASS、0 FAIL、1旧DEFECT，不重复计算两个解释器。以下新增问题由X额外执行真实函数的合成身份用例发现，不在原84项覆盖内，因此不能只凭全绿放行。

环境如实区分：X还确认Codex自带PowerShell 7.6.5可用；A另装7.4.6当前也存在。A报告记载安装经用户授权；“某通道PATH未找到pwsh”不等于全机不存在PowerShell 7。X本轮未安装或改动运行环境。

## 3. 必须修复：清理诊断写出原始openid

编号：**JADE-R2-X-01，P1**。位置：当前runner第772–778行和第853行。依据：AGENTS硬规则6、R2任务§6要求日志只保留字段/布尔诊断。

清理前观测直接从`getApp().globalData.openid`取出原值，赋给`result.cleanupObservation`；随后`flush()`将其写入JSON，`R1_CLEANUP_OBSERVATION`又打印到控制台。这一步发生在身份归属检查之前。即使本轮未安装夹具、或未知身份受到保护不被覆盖，原标识仍可能写入日志。

X从当前文件提取实际`cleanupRuntime`，仅使用Node VM和合成身份执行`cleanupRuntime(ctx,false,false)`，没有连接微信、读取真实身份或改业务数据。结果：

```text
productionDeviceConnected=false；realIdentityUsed=false
rawIdentifierInResult=true
rawIdentifierInConsole=true
rawIdentifierInFlush=true
identityUnchanged=true
```

这证明“不改身份”和“不泄露身份”是两个独立检查。本次A两份现存微信结果中的该字段都是已知测试身份；**未发现这两份文件含真实openid，不扩大成已发生真实泄露**。但代码失败分支违反明确规则，必须修。

修复应在小程序侧仅返回`identityPresent`、`knownFixtureIdentity`、`identityMatchesBackup`等布尔或有限枚举；真实标识只在受控内存中用于判断/恢复。场景追踪使用明确夹具标签，不复制当前会话的原始标识。不能删掉身份保护、恢复字段比较或整个诊断来使测试通过。

## 4. R2已改善的内容及运行缺口

日期检查已改为完整文本、实测字号/单行几何、容器和源码声明分项判断；缺节点、拆行等11类负例已过。清理分开记录备份观测、逐项恢复和后查状态；默认`backupRetained:true`已去除。两份留存结果均记录清理overall=true，且主失败与清理状态分别落盘。X核对了源码、原文件和日志一致性，未重跑微信，不能把这些改称本轮X设备实测。

| A当前运行 | 核到的阶段 | 仍未验证 |
| --- | --- | --- |
| 普通模式 | 入口/模块门通过，第一张`MiniProgram.screenshot`超时，0图；清理记录全true | 后续六页完整流程 |
| 视觉模式 | request-ready、9组尺寸及导航通过，第一张screenshot超时，0图；清理记录全true | 日期新探测位于截图之后未执行；折叠、空错、长名大数、后续图均未到达 |

A结果路径：`C:/Users/180423/AppData/Local/Temp/dsh-CByckw/jade-01-p3-r1-simulator-vNb4Vm/runtime-result.json`及`C:/Users/180423/AppData/Local/Temp/dsh-CByckw/jade-01-p3-r2-visual-AZ88of/runtime-result.json`。两份source-manifest和5份日志也由X核实，共9份。

两次第一张截图失败与R1的失败阶段不同；多实例是否相关未确认。报告记载用户要求直接交回、不额外探针/重排重跑，X本轮据此不再启动微信/CLI/截图。390有本轮节点尺寸；320/375/430、系统大字、读屏、真机、真云及C审查仍未验证。旧R1原图只能作其原版本证据。

## 5. 交付表述与下包

R2报告称`--cleanup-r1`“不再硬写saved=true”，但当前第1308行仍是`cleanupRuntime(ctx,true,true)`。实际变化在清理函数内部的观测/无备份分支。R3在报告末尾追加更正即可；不要为了迎合这句话顺手改变恢复入口语义。

[R3两文件补丁](round-jade-01-a-p3-r3.md)已经X核对：只修日志脱敏及相应离线负例、追加交付更正；不重排场景、不重跑微信、不改三页生产。截图环境与后续视觉矩阵留在[76](../docs/76-todo.md)，由X另定验证安排，不再让A循环重试相同环境。

本次问题登记入[70](../docs/70-stage-report.md)；复发与防复发规则更新[历史错误](../docs/ui-redesign/error-history.md)。X没有改A代码或报告，没有提交/部署/跨对话发送/派代理；本轮无独立C审查。
