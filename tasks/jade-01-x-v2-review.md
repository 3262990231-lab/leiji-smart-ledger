# JADE-01 · X-V2 三页视觉复验结果

日期：2026-10-05；角色：X；任务：[round-jade-01-x-v2.md](round-jade-01-x-v2.md)；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。

**结论：三页（加油/进度/我的）390基准的当前微信实测证据已取得并通过——视觉模式12图/522阶段0失败、普通模式8图/111阶段0失败；两轮清理三事实全绿、备份已删。层叠−18、主按钮内宽比1、48px数量、日期完整单行、折叠标题15px/500且高52px、空态/数据行互斥、长名不遮胶囊与主按钮均有原图＋实测。4项与T2 PDF的可见差异按「规范内生产适配／待需求方裁定」登记（§4），无阻塞性实现缺陷，本包不签发A代码补丁。320/375/430、系统大字、读屏、真云/真机、用户视觉终验与C独立审查仍分开未采集；P3-B维持关闭（§7）。**

## 1. 环境绑定与版本核对

起点：V1 的开发者工具已退出（宿主只读查询 `127.0.0.1:9420` 无监听、进程清单无“微信开发者工具.exe”）。按任务书第2步以准确 `--project` 一次绑定本项目，未清缓存、未改配置：

```text
"C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" auto --project "C:/Users/180423/WeChatProjects/miniprogram-7" --auto-port 9420 --trust-project
-> EXIT=0；√ Using AppID: wx0844ba8848cfeec9；{"autoPort":9420,"requestedAutoPort":9420}
   完整输出=cli-auto.out（528 B）
```

| 核对项 | 结果 |
| --- | --- |
| 运行期 AppID | `project.observedAppId`=`wx0844ba8848cfeec9`＝`project.config.json`，match=true |
| 运行期页面注册表 | 17条路由与`utils/config.js`的`NAV.registeredPages`逐项一致；四格`userKeys=[fuel,progress,about,home]`；底栏labelSize=14px |
| 模拟环境 | devtools，390×844，DPR3，SDK3.17.3，模拟微信8.0.5，系统字号16 |
| runner | 未修改，115797 B，SHA256=`661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797`，与任务书冻结值一致 |
| A报告 | 140893 B，SHA256=`5250b0fc7a786968156830119a84fe716e08558b6ff9a6a1322702458c652650`，原132082字节前缀保持 |
| 源码/冻结指纹 | 48源码＋58冻结＋A报告共107项，对R3项目外`file-audit.json`字节与SHA256全部MATCH（两次运行后复核，ALL_MATCH） |
| T2验收PDF | 6516285 B，SHA256=`7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`，未漂移 |
| HEAD | `7a4217d78f985aea229cabf23605e4222a56b5db`，未提交、未部署 |

本轮为CLI显式绑定＋运行期AppID/路由/实际导航一致；未从IDE读取“当前编译项目路径”字段，不以进程命令行推断目录。截图均为230×497（由390×844逻辑视口缩放输出，`scaled:true`），按AGENTS先缩图后目视，原图保持；缩放图不能外推物理设备视觉通过。

## 2. 两次运行（各一次，未修改runner，未重试）

```text
运行1（视觉，14:08:27→14:08:59，EXIT=0）：
  node tools/local-test/run-jade-user.js --simulator --visual-p3
  -> P3_MODULE_GATE=PASS；P3_VISUAL_ASSERTIONS=PASS
  -> 截图12张；stages total=522（run=514＋probes=8），runFailed=[]，probesFailed=[]
运行2（普通，14:09:08→14:09:38，EXIT=0；运行1通过且清理全绿后才执行）：
  node tools/local-test/run-jade-user.js --simulator
  -> SENTINEL=3；MODULE_GATE_PASSED=true；SIX_PAGES全部routeMatch；PAGING_SECOND_AND_INVALID_CURSOR=PASS
  -> 截图8张；stages total=111，runFailed=[]；SIMULATOR_SMOKE_ASSERTIONS=PASS、exceptions=0、renderFindings=[]
两轮清理三事实（分开记录、均通过）：
  cleanupObservation：backupPresent=true（round=JADE-01-P3-R1）、fixturePending=0、identityMatchesBackup=true
  restoreVerified.overall=true：openid/role/profile/agentCode/attribution/sessionViewState/cacheDirty 7字段＋存储值＋存储键＋pending＋SDK方法＋原会话
  cleanupPostCheck：backup/savedSession/savedCloudCall/fixture/云方法全部false；backupRetained=false；cleanupError=null
```

视觉模式耗时32秒完成（V1两张图约18秒；本次截图未超时，此前故障未复现，根因仍未确认）。运行期云调用全部为夹具：`cloudFixture.rejected=[]`，无真实写、无提交/取消/绑定；所有业务态只换只读响应，不换身份（长名场景单独登记`identityLabel=long-name`）。

## 3. 逐页对照矩阵（T2 PDF第8/9、10/11、14/15页）

| 页面/状态 | 原图（证据目录内） | 实测关键值 | 判定 |
| --- | --- | --- | --- |
| UI-01 加油·空表单＋最近一单 | `01-request-top.png`、`02-request-bottom.png` | 层叠`overlap=-18`；主按钮318×54全内宽比1；`#requestAmount` 48px/500；placeholder类`jade-main-quantity-placeholder`按源码解析32px；日期文本`2026-09-28`、14px、71.57×21.70px、单行高/字号1.55、容器122×43.4、源码`styles/jade.wxss:110` nowrap → `verdict=PASS` | 通过 |
| UI-01 最近单空态/失败 | `09-request-empty.png`、`10-request-error.png` | 空态与失败互斥（空=提示＋查看进度；失败=原数据保留＋「重试最近一单」）；只换只读响应、不换身份 | 通过 |
| UI-01 长名/大数 | `11-request-long-big.png`、`12-request-long-bottom.png` | 长代理名换行不压胶囊；数量数据完整`1234567890.5`；输入290×68@48px；未遮挡单位与主按钮；未提交写操作 | 通过（静置可见性见D4） |
| UI-02 进度·当前1条＋历史2条 | `03-progress.png` | 3行单层白底行（行358×84.36、背景透明、分隔0.67px，白面`.jade-order-main`）；状态标签14px：已接单 rgb(233,241,245)/rgb(66,107,128)、已确认 rgb(223,235,228)/rgb(45,106,85)、已取消 rgb(233,237,235)/rgb(84,102,91)；本人详情在普通模式`04-detail.png`取得 | 通过 |
| UI-04 我的·正常/展开 | `04-home-folded.png`、`05-home-history.png`、`06-home-profile.png` | 提醒主卡rgb(23,62,50)＋白色记录按钮rgb(255,255,255)；主按钮内宽比1；折叠标题2×52px、15px/500（源码`styles/jade.wxss:140`）；历史展开row2/empty0；资料含归属与“申请换代理” | 通过 |
| UI-04 我的·空/失败 | `08-home-empty.png`、`07-home-error.png` | 空态展开：数据行0/空态1；失败：数据行2/空态0且保留列表；`homeRender`断言互斥通过（截图含瞬时toast，见Obs-1） | 通过 |
| 导航与图标 | 各原图内含 | 选中短横14×3、标签14px、选中600、四格图标按角色active/inactive（普通模式组件门）；图标24px/48px热区沿用P1已验收口径，本包未重复量测 | 通过（口径沿用） |

三页错误态覆盖：请求页与我的页有原图；进度页错误态本包未单独取图（runner未含该场景），见§5未验证。

## 4. 与T2 PDF的可见差异登记（按通过/生产适配/明确偏差/未验证分类）

| 编号 | 差异 | 证据 | 分类 |
| --- | --- | --- | --- |
| D1 | 进度页两个分区各有“刷新”入口，PDF无 | `03-progress.png`；`pages/user/progress/progress.wxml:15` | 规范内生产适配：ART-02/UI-02要求“分页失败只重试该段”、INVALID_CURSOR需显式刷新，属保留能力 |
| D2 | 状态呈现：PDF为右侧纯文本“完成/取消”；实现为14px状态标签（已确认/已取消）＋行尾“›”进本人详情 | PDF第10页原图；`03-progress.png`；`styles/jade.wxss:126-130` | 规范内生产适配：ART-02状态词表为“已确认/已取消”，PDF原型词形未同步；待用户视觉知悉 |
| D3 | 时间显示：请求页/进度页为`YYYY-MM-DD`、我的历史为相对“7天前”；PDF为“9月28日” | `02/03/05`原图；PDF第8/10/14页 | 待需求方裁定：规范未冻结日期格式；建议按老用户可读性统一（若要改，属A定向微调） |
| D4 | 12字符受控大数在48px下超出290px输入宽，静置截图只见前11字符 | `11/12`原图；`#requestAmount` 290×68@48px；数据完整断言通过 | 未验证可达策略（低影响）：输入可编辑、未遮挡单位/按钮；未取得滚动后完整显示实证 |
| Obs-1 | `07/08`截图含深色瞬时toast（文案为夹具错误“夹具：网络暂不可用，请重试”，`utils/cloud.js:62-65`，2500ms），07捕获时显示并延续到08捕获；可见文字叠加/重影，成因未确认 | `07-home-error.png`、`08-home-empty.png` | 观察项：空/失败状态本身以断言（2/2/0、0/0/1）与WXML dump为准；不据此判生产缺陷、不签补丁 |
| Obs-2 | `white-space`运行时字段仍返回null；第二条公开路径`wx.createSelectorQuery computedStyle`返回`An object could not be cloned.`（JH-04在软探针路径复发） | `02`原图；`latestDate.styleProbe/publicQuery` | 未取得字段如实保留null不伪填；日期判定改由文本＋字号＋单行几何＋源码规则支撑，`verdict=PASS` |

## 5. 未验证（保持不采集）

- 320/375/430：公开SDK无已验证的模拟器视口切换接口，不mock宽度；runner `boundary.unverifiedWidths=[320,375,430]`。
- 系统大字、读屏、键盘、物理设备（Android/iPhone）与真实系统返回键。
- 真云/真实数据、部署与MATCH、发布；进度页错误态单图；placeholder伪节点直接测量（32px为CSS解析＋截图目视）。
- 用户最终视觉确认、C独立审查（本报告是X复验，不是C审查）。

## 6. 原件索引（仓库外，未复制进仓库）

根目录：`C:/Users/180423/AppData/Local/Temp/jade-01-x-v2-c4e91d/`。

视觉运行目录`jade-01-p3-r2-visual-cXchvL/`：

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| 01-request-top.png | 27582 | 21efcf7ed378953caf8d9392280e3fba2bf530e48fc0ba5f7fd58cdfef9afa26 |
| 02-request-bottom.png | 27552 | 0f70716dca191fe50a436a3870a4029e01583f940304c6ea09367199d6c1e11f |
| 03-progress.png | 23902 | feab2b6c81097a50d9196bfa8799e60b4c7b613c61494814e9ffe434944386fd |
| 04-home-folded.png | 28217 | a7f172b88d1da3925c2b4b155e54e7597028ae3b9def2ea24768ff74d04b56ff |
| 05-home-history.png | 30482 | 4309a605d1db9e93237a2c32793adf36eebe1b1aa2e2e7a460512076d819a046 |
| 06-home-profile.png | 30508 | 4771b8e8a981b9c6cf709cc5aa59adc188d1705b32db7f5b821c6e29114118e7 |
| 07-home-error.png | 34529 | 193d31b6ed9116355f0006d82d6d5b37c7759a77bd12a2d79bf9c94b04af40ce |
| 08-home-empty.png | 29628 | a7bd208e90cd723b454bc970e3d885cb4e5bfc1102fd319ae03e79b82cf0fa6d |
| 09-request-empty.png | 28772 | 24dea205b07deedd6409b9a4f4b43be90c3a60ece281c8622cf75b3d7d726470 |
| 10-request-error.png | 30671 | 93fdfef3f75631110933e8b3ee54047989df3f8635389425a53fa7c40dac6a1d |
| 11-request-long-big.png | 40574 | ddddc0a88177f8d063a25e1a0ee87953abc76907f20c1154940149895210d79b |
| 12-request-long-bottom.png | 35561 | 34c1eb49a90f378d49dffb0c35197dab4b2d09be9c20d5aff85f2003c33a3361 |
| home-ready-render.wxml | 5089 | f5ac92b785716f399ddb53a061717ce3baadcece43613f81cb5ab3318fb1de49 |
| home-empty-render.wxml | 4679 | 3e06cb3a9a15ce477af9c247a792855abe97cb8382081e1ee0f03f679f340642 |
| runtime-result.json | 227211 | 7fbc7091f0214a81aaf503b77f59445b8aca1149739c21636b218f9ea9dbf384 |
| source-manifest.json | 8075 | 480e52822f927d35bd5fff6d664f3ed4b2c073ec01e4b894ad2db7af4c310ea0 |

普通运行目录`jade-01-p3-r1-simulator-O9lez5/`：8张原图（01-enter/02-request/03-progress/04-detail/05-home/06-record-sheet/07-about/08-register）、`home-render.wxml`、`runtime-result.json`（58775 B，SHA256=`49ff64b74fda0069261e517261947116ba64963e030eb776ca5cca2bd1cd5263`）、`source-manifest.json`（8060 B，SHA256=`edb49a8595de1fbf02b6e2df8c4bacd9609f432ea9cb0c9f4a9f8a61c3a01af1`）。

日志与绑定输出：`cli-auto.out`（528 B，SHA256=`6098daa38cf4f0460421e84e1bf4dc1d9c6857ed81d187b39353418a7c269d43`）、`runner-console-raw.log`（13474 B）、`runner-console-normal.log`（8023 B）。

复验命令（X，只读）：对R3 `file-audit.json`的48源码＋58冻结＋A报告逐项比较字节与SHA256 → `CHECKED=107`、`ALL_MATCH`；`git rev-parse HEAD`＝`7a4217d…`；T2 PDF字节/hash未漂移。未重复运行630项离线全套（本包无代码改动）。

## 7. 放行裁定与下一步

- 三页390基准：**X复验通过**（上表证据层）；此前“完整视觉/G3未通过”的缺口本次只关闭了“三页390基准原图＋节点实测”这一段。
- P3-B：**维持关闭**。76门槛为“X核对前三页校样后放行”，本次校样已通过；但D3/D4为需求方可见差异，按用户本轮指示P3-B继续关闭，待需求方对D3（时间格式）/D4（大数可达）裁定后由X放行：无异议即直接放行P3-B；要求按PDF回改则先签发A定向微调包，改后局部复验再放行。
- A/B本包无新开发任务；不因本包新建对话、派代理、提交、部署或改模型配置。开发者工具按任务书禁令保持开启、9420继续监听；未再清缓存、未关其他实例。
- 未采集仍如实：320/375/430、系统大字、读屏、真云/真机、用户最终视觉确认、C审查。X本报告是作者复验，不冒称独立审查。
