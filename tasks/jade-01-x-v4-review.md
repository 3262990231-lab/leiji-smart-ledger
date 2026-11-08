# JADE-01 · X-V4 复验结果（A-P5／P3-B 六面）

日期：2026-10-05；角色：X；任务书：[round-jade-01-a-p5.md](round-jade-01-a-p5.md)；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。

**结论：A-P5 六面（进入/注册/介绍/申报详情/记录加油/代理归属）在“离线＋普通模式视觉＋逐面对照”通过——普通模式10图、227阶段0失败、六面测量全命中、清理全绿；visual-p3 15图全量回归因本会话自动化通道多次超时**未闭合**（4次有界尝试＋2轮就绪探针后按停止条件交回），登记为待补验证。待裁定项“弹层小标题13→14/500”X裁定接受14/500并登记生产差异（不扩展语义门槛）。**

## 1. 文件与白名单（X 实核）

- 本轮相对 P4 基线只动 13 个白名单文件＋A报告；无白名单外改动；13 文件字节/SHA256 与 A 报告 P5-3 逐项一致：

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/index/index.js | 4199 | `45eb3606f87675b9e34f251bf108f102acefbd66c45559ea5089e52709c649a2` |
| pages/index/index.wxml | 1221 | `c894b1559bec6cb662c20f96e0b58c65f7de3022e1515c2ca8964cda101f70da` |
| pages/index/index.json | 200 | `5d10b3818adc29b018c6b62bbf6a6d21af675c0dadff92102babb53da69c4ff4` |
| pages/register/register.js | 8819 | `9def3177f0901fa7f83cda7c6be473c9b6b67543cb62469948d677424956cabe` |
| pages/register/register.wxml | 5210 | `d25503eb68a84aee347d1096badae7e5cd717c68229f12d2b2c5089d6ee0cef6` |
| pages/user/service/service.wxml | 1037 | `31ccf731ed374568efed5f709f95691bfe6c6a0dce263b0e6dabd69d297408a5` |
| pages/user/progress/progress.js | 11283 | `828e04f637a5c0b5391be2eaec074e79c923fb5f45621d8c64acdb1f113f52f6` |
| pages/user/progress/progress.wxml | 5624 | `8eedc295953b251cc10385bc86fb8eed6abbc81ce69ff38bb41d384e7bde219b` |
| pages/user/home/home.js | 15109 | `e7b22b53a05b10a9e2c84b80e9c16ff6cfeda769b047675b90d802f69fd3886d` |
| pages/user/home/home.wxml | 11354 | `9793e353ddbee86b76a3087135de966006f1b8337b33afaacb6ec201c6c5ce37` |
| styles/jade.wxss | 13587 | `48d52a26598dc1d838a3a35f533df7a17f6aa3e7ac81ad4ed524edda3019e095` |
| tools/local-test/run-jade-user.js | 138879 | `93b11a6de2add3ef31c7eae26272bc0c4962b60c76825cead487f110e62a9c79` |
| tools/local-test/run-pages.js | 373053 | `55da16e0b31a9141cf9ecee51f59d3d129e9d581e62d59c21a65745f1faaf6aa` |

- A报告原 149954 字节前缀保持：SHA256=`4c375bbe4b04007a8b16cba4626c06b8bf1c43d79e8c9e63f56c3439d43dabed`；总 167508 B / `a49e427aec556317c320c3ebac75d47807365b82a24beb28077a8ce6616337c0`。
- `project.config.json` 未被本轮改动（1367 B/`5547afb5…`）；P4 已验收项在代码与断言层未回退（runner 内 JU-18/19、P4 失败场景、P5 新增 JU-94..100 全部在位）。

## 2. 离线复验（X 独立重跑，全绿）

| 命令 | 结果 |
| --- | --- |
| `powershell tools/selfcheck.ps1` | exit0；FAIL=0/WARN=1 |
| `pwsh tools/selfcheck.ps1` | exit0；FAIL=0/WARN=1 |
| `node tools/local-test/run-jade-foundation.js` | 54 PASS / 0 FAIL |
| `node tools/local-test/run-jade-progress.js` | 66 PASS / 0 FAIL（云契约未动） |
| `node tools/local-test/run-pages.js` | 152 PASS / 0 FAIL（原 ID 全保留） |
| `node tools/local-test/run-jade-user.js` | **100 PASS / 0 FAIL**（93→100；JU-94..100 全过） |
| `git diff --check` | exit0，0 whitespace error |

## 3. 普通模式视觉（X，通过）

**环境事故与处置**：首跑时 IDE 仍持有 16:56 的旧编译（截图是旧入口页、P5_MEASURE `found:false`，随后 request 截图超时）。X 只清**指定项目 compile 缓存**一次（未动 storage/auth/session）并 `auto` 重编译，重跑通过：

```text
node tools/local-test/run-jade-user.js --simulator
-> SIMULATOR_SMOKE_ASSERTIONS=PASS；SIMULATOR_RENDER_FINDINGS=[]
-> 10张原图；stages=227、runFailed=[]；清理三事实全绿（含jadeCacheKeys/sessionDrafts/agentCodeInfo等扩展字段）
-> EXIT=0（17:35:45→17:37:53）
```

六面测量（`P5_MEASURE`，公开 Element.size/style）：

| 面 | 图 | 实测 |
| --- | --- | --- |
| UI-10 进入 | 01-enter.png | `.jade-main-title` 354×35.09、27px/600；`.jade-main-primary` 318×54、18px、`rgb(45,106,85)` |
| UI-11 完善资料 | 08-register.png | 标题27/600；`#name` 318×52、18px；主按钮318×54 |
| UI-03 了解我们 | 07-about.png | 标题27/600；留空面`.jade-blank` 354×280、白底 |
| UI-12 申报详情 | 04-detail.png | `#detailSheetTitle` 23px/600；`.jade-sheet-back` 48×48；`.jade-detail-row` 18px、高57.46 |
| UI-13 记录加油 | 06-record-sheet.png | `#recordSheetTitle` 24px/600；`#recordAmount` 286×68、48px/500；`.jade-sheet-summary` 314×52、18px/600；返回48×48 |
| UI-14 代理归属 | 09-register-bind.png / 10-home-change.png | `#agentCode` 318×52、18px；`.jade-agent-result` 318×73.7、18px；`#changeSheetTitle` 27px/600；`#changeCode` 314×52；返回48×48 |

10 图字节/hash（`jade-01-p3-r1-simulator-DXr98a/`）：

| 图 | 字节 | SHA256 |
| --- | --- | --- |
| 01-enter.png | 15423 | ab20f057fe511bdfec0f24e38a0ff8f9e523287e35d553572b0e7df208fbd822 |
| 02-request.png | 22128 | d2dec4cc09888abbe67c4dc6b286a79f5b1c6c657c41d2b2de60466fa5f6387a |
| 03-progress.png | 19094 | d918e2aba91544db7d14589c604bf0266debe4aa3d9a686eebfca099c7d9174 |
| 04-detail.png | 18972 | 54dd23741178c55636f0e48c2e8a018a098c8d5f0db95670d0322a5c6f8e6a01 |
| 05-home.png | 25878 | a1726ae7fdfd0e07db658196f2b709ed089943f72fd516bf7f3c9e8ffce277f5 |
| 06-record-sheet.png | 23349 | 9f4b3711845f7e280d680df3b7e3c334195cf5ba7094c9397961a78ddc3a70e3 |
| 07-about.png | 12457 | af74e0d9984fe102c869fb326949077dccceeb0cc4856455f95cfb4e0b80df6a |
| 08-register.png | 22127 | 07dc37ad4e4a58bb54264f045cf2f3d430eeb847552181c08f2e974779654ffe |
| 09-register-bind.png | 22127 | 07dc37ad4e4a58bb54264f045cf2f3d430eeb847552181c08f2e974779654ffe |
| 10-home-change.png | 24392 | 590dc2273e32a6b304809b9b993549c78ca51c9f83b952fe3581bd2af500fb9b |

逐面目视对照 T2 PDF（S13/S14/S03/S15/S16/S17）：结构、两级头部、字号/热区与文案均对上；进入页“无返回箭头”（首页无返回栈）、介绍页留空不显示“内容暂留空”、注册/变更用真实租户名（莆田）而非演示“磊城”均为已登记生产差异。
证据边界（如实记录，不判缺陷）：08/09 两张图字节相同——归属面板位于折叠下方，两次截图视口一致，UI-14-register-bind 以节点测量与离线断言为准；06-record-sheet 只入图到“备注”卡，底部“保存用油记录”按钮在视口外（按钮存在性由 JU-95/JU-98 覆盖）。

## 4. visual-p3 全量回归（**未闭合**，环境缺口）

| 尝试 | 结果 | 失败点 |
| --- | --- | --- |
| #1 `IOmnvL` | 7/15 图后失败 | 05-home-history 之后截图超时（home） |
| #2 `5psFmE` | 8/15 图后失败 | 06-home-profile 截图超时（home） |
| #3 `iVNy3m`（close+重开项目后） | 3/15 图后失败 | 03a 截图超时（progress） |
| #4 `E1tWV4`（quit+全新实例） | 0 图 | `MiniProgram.currentPage` 超时（实例未就绪） |

随后 rebind `auto` 成功但两次只读就绪探针仍失败：`NOT_READY:timeout waiting for automator response`，最后为 `Cannot destructure property 'rawPath' of 't.getPageMetaByWebviewId(...)' as it is null`（`probe-final.log`）——判定该 IDE 实例自动化通道已僵死，按“不循环重试”停止（截图为 225×483 的退化会话；#1/#2 中 03a/03b/03c 三图 hash 相同，截图管道疑似返回陈旧帧，不作为结论证据）。
**已获得的可用回归证据**：尝试 #2 的连续 8 图（01/02/03/03a/03b/03c/04/05）与执行到的全部断言通过（含 P4 失败toast/去重/恢复场景与 home 折叠/展开），progress 主面与 home 主面未见回退；缺 06-12 图（home资料/空/错、request空/错、长名大数）。
**补跑指引**：另起会话/另起 IDE 实例，`cli.bat auto --project <仓库> --auto-port 9420 --trust-project` 就绪探针通过后，跑一次 `node tools/local-test/run-jade-user.js --simulator --visual-p3`（预期 15 图、539 阶段 0 失败）；已登记 76 待办。

## 5. 裁定

1. **弹层小标题 13→14/500**：接受 14/500。理由：13px 低于现有页内文本语义门槛（JU-59/P-52），且整页顶栏的 13/500 已由 `.jade-nav-title` 保留；不扩展 `scale-map`/JU-59。差异表登记（PDF 13/500 vs 生产 14/500）。
2. **A-P5 六面**：通过（离线＋普通模式10图＋逐面对照）。
3. **visual-p3 全量回归**：未闭合（环境缺口），登记补跑；不影响本包六面判定，但不得写成“15图已回归”。
4. A 的 P5-2 #2–#6（状态标签沿用14px框、自动核对替代“核对归属”按钮、不做模式切换、无返回箭头、介绍留空）确认有效，保留为生产差异。

## 6. 原件索引（仓库外）

根目录：`C:/Users/180423/AppData/Local/Temp/jade-01-x-v4/`。

- 运行目录：`jade-01-p3-r1-simulator-DXr98a/`（普通通过，runtime-result.json 103568 B/`672822a1…`）、`jade-01-p3-r1-simulator-IGFFoc/`（旧编译首跑失败留档，29925 B/`854670e4…`）、`jade-01-p3-r2-visual-IOmnvL/`（189389 B/`7c720f60…`）、`5psFmE/`（191134 B/`bd84a74c…`）、`iVNy3m/`（135879 B/`0b73e733…`）、`E1tWV4/`（9470 B/`ac61ec2d…`）。
- 日志（字节/hash16）：selfcheck-ps51/pwsh 各2384/`48980182…`、foundation 4081/`e40f1122…`、progress 5539/`f06f1769…`、pages 43833/`a056fa23…`、user 13063/`6e8e80f0…`、git-diff-check 6360/`2a0e23a5…`、runner-normal-2 11706/`d45847dc…`、runner-visual×4（`e3fa4107…`/`74552321…`/`d607be16…`/`c7fffc93…`）、cache-clean 407/`e84bf1bb…`、auto-after-cache 457/`66bfafea…`、close 332/`1ec70f7d…`、auto-after-close 392/`0906e26d…`、quit 331/`2867f751…`、auto-fresh 529/`1fa54d69…`、auto-rebind 457/`e166a730…`、probe-final 109/`d809d5dc…`。

## 7. 未验证（保持不采集）

真机、320/375/430、系统大字/读屏、键盘遮挡、真云/部署、C独立审查、用户最终视觉确认；visual-p3 的 06-12 图。A-P5 后未提交、未部署。
