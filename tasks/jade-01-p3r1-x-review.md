# JADE-01 · P3-R1交回：X复验报告

日期：2026-10-05（运行从10月4日23时延续）。角色：X。基线HEAD仍为`7a4217d78f985aea229cabf23605e4222a56b5db`。

**结论：R1交付在授权范围内，48项文件和621项本地检查通过；当前390视口日期已完整显示。普通及完整视觉runner仍失败，P3-A不验收，P3-B不放行。** 剩余问题收为[两文件R2补丁](round-jade-01-a-p3-r2.md)，不重开已经还原的三页主结构。

## 1. 文件与版本

- [A报告](delivery-jade-01-a.md)：114397字节，SHA256 `0a41abdc7e3bc48b7c97de3efd9a6eb88538abbfc4e9229faa74199b337bbdb5`。原95056字节前缀保持完整。
- 当前48/48项字节/hash与A报告相符。相对原P3-A，变更仅`styles/jade.wxss`、`pages/user/request/request.wxml`、`run-jade-foundation.js`、`run-jade-user.js`、`scale-map.js`五份源码/测试，另追加A报告；全部在R1七文件白名单内。home.wxml未改。
- 44份冻结输入/旧证据核验无差异；未改B云函数、旧PDF/HTML、图标、页面JS或共享导航。具体表见文件核对（本地未公开证据：`output/jade-01-p3r1-x-review/evidence/x-gate/file-audit.json`）。
- 当前普通/视觉使用同一个原始runner：84346字节，SHA256 `9e95f07d7b781e5c4b127193f9b1bd25daaa54cbf1698cf025a7843d841a67d2`。A最终两个结果和X复跑均对应当前48项；X临时诊断另标来源和变换，不冒充A原runner。
- 新[快照](jade-01-p3r1-x-snapshot.json)保留当前48项和33份逐字节复制的证据。旧P3-A快照/报告/原图不覆盖。

## 2. 本地复验

| X执行 | 结果 |
| --- | --- |
| `node tools/local-test/run-jade-foundation.js` | 54 PASS，0 FAIL |
| `node tools/local-test/run-jade-progress.js` | 66 PASS，0 FAIL；B原文件未改 |
| `node tools/local-test/run-jade-user.js` | 77 PASS，0 FAIL |
| PowerShell 5.1 / pwsh各执行`tools/selfcheck.ps1` | 均退出0、FAIL=0/WARN=1；原10套件424 PASS＋1旧DEFECT |

合计621个不同用例PASS、0 FAIL、1旧DEFECT；不因跑两个解释器翻倍。日志见快照的x-gate目录。WARN仍为原有未接页面功能清单。未把离线检查作为编译、云或真机证据。

## 3. 当前微信运行结果

以下均是本地微信开发者工具、只读云响应夹具，未提交真实业务写操作。

| 运行 | 实际到达 | 结果和证据 |
| --- | --- | --- |
| A最终普通/视觉 | 分别入口/request reLaunch前后 | 两次均失败、0张图；作者记录的清理逐项true，不能当完整业务流程成功 |
| X一次compile缓存清理＋auto | 源码/运行时17页，窗口390×753变390×844 | CLI两次退出0；仅清compile，不清storage/auth/session。不能据此确定根因 |
| X原runner普通模式 | 入口、request、progress、home及service导航；前6张截图保存 | 在`pages/user/service/service`的`MiniProgram.screenshot`收到empty protocol error；清理reLaunch再超时。整体失败，结果（本地未公开证据：`output/jade-01-p3r1-x-review/evidence/x-normal/runtime-result.json`） |
| X原runner视觉模式 | request的9组节点尺寸、导航、日期、2张截图 | `white-space`返回null，严格断言失败；本次清理所有字段/存储/云方法/pending均true，结果（本地未公开证据：`output/jade-01-p3r1-x-review/evidence/x-visual/runtime-result.json`） |
| X恢复命令 | 识别备份/身份 | 拒绝缺少可识别备份或未知身份，未覆盖未知状态，结果（本地未公开证据：`output/jade-01-p3r1-x-review/evidence/x-recovery/runtime-result.json`） |
| X临时诊断 | 拟进一步探查日期接口；实际在request reLaunch中止 | 导航超时，0张图/0测量；清理同样拒绝未知状态。没有得到替代接口或后续场景通过证据，结果（本地未公开证据：`output/jade-01-p3r1-x-review/evidence/x-diagnostic/runtime-result.json`） |

只执行了一次缓存清理和auto；本轮不再继续重编译、重装或夹具重跑。`__wxConfig.page`键数在成功导航后仍为0，不能作页面是否注册的决定性判据。导航、截图、样式断言是不同失败阶段，当前不能归为一个已确认的环境原因。

**收工恢复边界**：X最后调用公开SDK恢复本轮安装的cloud.callFunction替身，接口返回成功；随后只读确认三种已知测试身份、fixture、backup、savedSession、savedCloud均不存在，见最终检查（本地未公开证据：`output/jade-01-p3r1-x-review/evidence/x-gate/runtime-final-cleanup.json`）。这只能证明最终观察状态，不追溯证明普通模式或X诊断中断时原会话逐字段完全恢复。默认日志`backupRetained:true`也不能作为备份实际存在的证据。

## 4. 视觉对照和缺口

目标仍为用户指定T2模型可读PDF（本地未公开证据：`output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf`），105页，SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。当前原图对照（本地未公开证据：`output/jade-01-p3r1-x-review/index.html`）含3张目标图、4张当前R1校样；这4张已按AGENTS缩图后逐张检查，报告引用原始PNG。

设备信息：模拟iPhone12/13(Pro)，逻辑390×844、DPR3、SDK3.17.3、模拟微信8.0.5、fontSizeSetting16；SDK原图231×497，如实标缩放。物理设备未采集。

| 项目 | 本轮实证 | 未完成的部分 |
| --- | --- | --- |
| UI-01层叠/输入/按钮 | −18px；数量48px；输入52px；主按钮318×54px、18px；外边距18px | placeholder32px仍是实际接线CSS解析＋目视，非直接伪节点测量 |
| 最近单日期 | `2026-09-28`完整，14px，71.57×21.70px；原图单行，无孤立末尾数字 | `white-space`接口null；320/375/430未验证，不能宣称所有宽度关闭 |
| 底栏 | 标签14px、选中标记14×3；24px图标既有显式例外不改 | 多宽度、安全区、真实手指触控仍需对应证据 |
| UI-02进度 | 当前R1普通夹具3条渲染、分页/失效游标检查已过；目视白底行和层次保留 | 当前完整视觉模式尚未走到该页测量，不能搬旧数据充本次 |
| UI-04我的 | 普通夹具数据1/实际行1/空态0；深卡白按钮和主结构仍在 | 折叠标题源码15px/500、离线语义通过；修后实际高度、空数据0/1、错误保2行/空态0、长名大数还未齐证 |

## 5. 历史错误维护与下一闸门

按用户要求建立[历史错误与防复发](../docs/ui-redesign/error-history.md)，已登记10类实际问题；同类复发追加原条，未知原因明确标注。`docs/90-lessons-learned.md`接入该文件，沿用现有开工必读链；X维护，A/B/C交证据，不另设活待办。

[R2](round-jade-01-a-p3-r2.md)仅开放当前runner和A报告：修日期测量证据、失败/清理日志真实性，补当前版本完整场景。X已核对范围，用户转交后可执行。若根因涉及生产文件或外部环境操作，先交准确证据给X裁定，不自行扩大。P3-B、B开发、C候选、部署/真云/MATCH、真机均未放行或未验证。当前动作只在[76](../docs/76-todo.md)。

X本轮未改A生产/测试/报告，未提交、部署、发送跨聊天消息或派子智能体。本次是X复验，无独立C审查；X自身诊断和文档也不称已受独立审查。
