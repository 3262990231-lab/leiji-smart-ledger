# JADE-01 · X-V3 复验结果（A-P4交回）

日期：2026-10-05；角色：X；任务书：[round-jade-01-a-p4.md](round-jade-01-a-p4.md)；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。

**结论：A-P4 四处返修经 X 复验通过（离线全套＋390基准微信视觉）；D1–D4 全部取得实证，P3-B 门槛解除。** 复验中命中一处 runner“恢复核验布尔取反”的测试工具缺陷（首次视觉运行在场景末尾假失败），X 已做一行的定向热修并重跑通过；属测试工具修复，非生产缺陷。未采集项（真机、320/375/430、系统大字/读屏、真云、C审、用户终验）保持不变。

## 1. 文件与白名单（X 实核）

- 相对 P4 起点，工作区只动了 8 个文件：7 个白名单文件＋A报告；48项源码/测试清单对 R3 `file-audit.json` 逐项比较，**变化项恰为**：`styles/jade.wxss`、`pages/user/progress/progress.js/.wxml`、`pages/user/home/home.js`、`pages/user/request/request.js/.wxml`、`tools/local-test/run-jade-user.js`——无白名单外改动。
- 7 文件字节/SHA256 与 A 报告 P4-2 表**逐项一致**（126791 → 见 §2 热修后 126902）：

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/user/progress/progress.js | 11141 | `d14c939cd142a5a4dfd21a2cb8f09b87557b957c8d963a688aa569059d22ee4a` |
| pages/user/progress/progress.wxml | 4495 | `8009de1652c30ebf34a8fbc604e963d3cdbd47393084dc273580fbb612ecf233` |
| styles/jade.wxss | 11101 | `5b47dbb49fef126e1884196dc548c7e7e8613410f356158bc909aaec38fb3448` |
| pages/user/home/home.js | 12589 | `edcde4f7e6029ce9aa4d3c57d8eac4aaf9001d3f8f112fda6c5b79223ae9ad95` |
| pages/user/request/request.js | 8242 | `6d35f04a6f77f6eed735e7beb771a66ed5693e533a75ab668a89510125161508` |
| pages/user/request/request.wxml | 4311 | `08c05a4214f698fd9e823b9f8249040f64dd2906bf1a578e94102f711f6dcc83` |
| tools/local-test/run-jade-user.js（A交付） | 126791 | `a4a2805dc5a9cf39aed467981d79886b3fd6ca93a069a7aa74e1b680f7013bef` |
| tools/local-test/run-jade-user.js（X热修后，本包有效版） | **126902** | `373200a2eb2713617fc662c246460753f5973a1bfcf9baadefd70a9e9daed2b0` |

- A 报告原 140893 字节前缀逐字节保持：SHA256=`5250b0fc7a786968156830119a84fe716e08558b6ff9a6a1322702458c652650`；总文件 149954 B / `4c375bbe4b04007a8b16cba4626c06b8bf1c43d79e8c9e63f56c3439d43dabed`。
- 代码要点复核：`failText` 按原因分文案；`showFailToast` 同因3秒窗口＋同动作 token 去重；`decorate` 终态映射“完成/取消”并给 `rowStateClass='jade-state-plain'`；样式 `.jade .jade-progress-state.jade-state-plain{ padding:0;border-left:0;background:transparent;color:#203129;font-size:18px }`；`home.js` 两处改 `formatDateTime(...).slice(0,10)`；`request.js` `quantityLong=trim≥10`；WXML 已无“刷新/重试本区/`{{area.error}}`”，保留“加载更多”与空态互斥；JU-18/19 改下拉触发并保留数据层断言、**JU-20 原文未动**。

## 2. X热修记录（测试工具，一行级）

- 现象：首次视觉运行（A交付版 runner）在 `03c` 之后抛 `SIMULATOR_ERROR=场景结束未恢复原wx.showToast`，`EXIT=1`，仅得6图。
- 根因：恢复核验的布尔取反——`ok=wx.showToast===f.origShowToast` 在**包装仍生效时**必然为 false，再执行恢复；因此恢复动作已执行，断言仍必假。非“未恢复”。
- 热修：该 evaluate 改为先记录 `original`、判定 `wrapped=(typeof origShowToast==='function'&&wx.showToast!==origShowToast)`，恢复后返回 `wrapped&&wx.showToast===original`；保留透传调用与 `wx.showToast=f.origShowToast` 恢复语句（JU-93 静态守卫仍过）。热修后离线 `run-jade-user.js` 93 PASS/0 FAIL 复跑通过。
- 证据：失败运行原件保留于 X_OUTPUT 的 `jade-01-p3-r2-visual-GH3EKo/`（6图，`runtime-result.json` 140033 B / `d99bb921d3dd4a8ca30ee0e94811fc0f9c8346d3b6b3a50ea92f301f9fa3c1c5`）。

## 3. 离线复验（X 独立重跑）

| 命令 | 结果 |
| --- | --- |
| `powershell tools/selfcheck.ps1`（5.1.26100.9444） | exit0；FAIL=0/WARN=1（既有 dead-feature） |
| `pwsh tools/selfcheck.ps1` | exit0；FAIL=0/WARN=1 |
| `node tools/local-test/run-jade-foundation.js` | 54 PASS / 0 FAIL |
| `node tools/local-test/run-jade-progress.js` | 66 PASS / 0 FAIL（云契约未动） |
| `node tools/local-test/run-jade-user.js` | **93 PASS / 0 FAIL**（86→93；JU-87..93 新用例全过；热修后再跑同结果） |
| `git diff --check` | exit0，0 whitespace error |

## 4. 视觉复验（390基准，X执行）

环境：起点 9420 无监听（与 A 自跑失败记录一致）→ CLI auto 第1次挂在 `preparing/Fetching AppID permissions`（>4.5分钟无 `autoPort`，EXIT=-1），只结束该 CLI 客户端（PID 27708＋子进程 4644，未碰 IDE），**一次有界重试**成功（EXIT=0、`{"autoPort":9420}`、AppID `wx0844ba8848cfeec9`，12秒）。

运行2（热修后 runner 126902/`373200a2…`）：**P3_VISUAL_ASSERTIONS=PASS**；15图；stages=539（run531＋probes8），runFailed=[]；清理三事实全绿、`backupRetained=false`；projectMatch=true。

| 验证点 | 证据 |
| --- | --- |
| D1 失败态 | `03a`原生toast“分页位置已失效，请下拉刷新”＋列表保留；`03b`无行内错误文字/无“刷新/重试本区”按钮、列表保留；`03c`下拉从 null 游标恢复。`p4Scene={toastLog:["分页位置已失效，请下拉刷新"]（两次下拉34ms内仅1条）,toolsAfterFail:[],restoredOriginalToast:true}` |
| D2 终态文本 | `03-progress`：历史行右侧黑色“完成/取消”纯文本、无标签底色与边条（对照 T2 PDF 第10页）；当前行“已接”标签保留 |
| D3 我的日期 | `05/06`：历史行与“最近记录”均 `YYYY-MM-DD`（2026-09-28/2026-09-21），无“N天前” |
| D4 超长输入 | `11`：`1234567890.5` 场景出现“内容较长”小提示，48px/500 不变、不遮“升”/主按钮/底栏 |
| 原页面不回归 | 12张原图全部重新采集，断言（层叠−18、内宽比1、48px、日期单行、折叠52px、空错互斥等）全过 |

未跑/未验：普通 `--simulator` 模式（本包未要求）；真机、320/375/430、系统大字/读屏、真云、C独立审查、用户最终视觉确认。

## 5. 原件索引（仓库外）

根目录：`C:/Users/180423/AppData/Local/Temp/jade-01-x-v3/`。

- `cli-auto.out`（426 B；第1次挂起，EXIT=-1，停在 Fetching AppID permissions）、`cli-auto-2.out`（457 B；EXIT=0，autoPort 9420）。
- 离线日志：`selfcheck-ps51.log`/`selfcheck-pwsh.log`（各2384 B，同为`308707c5…`）、`foundation.log`（4081 B，`e40f1122…`）、`progress.log`（5539 B，`f06f1769…`）、`user.log`与`user-after-hotfix.log`（各12342 B，同为`89d92b56…`）、`selfcheck-ps51-after-hotfix.log`（2384 B，`308707c5…`）、`git-diff-check.log`（6247 B，`9a289f6e…`）。
- 视觉运行2目录 `jade-01-p3-r2-visual-0YQ98K/`：`runtime-result.json` 235525 B（`5cf0eaf0f184081ae5f1aac81412df8f710a41f779ccdd06387f18ed4529e3b6`）、`source-manifest.json` 8076 B（`5440738d…`）、15图：

| 图 | 字节 | SHA256 |
| --- | --- | --- |
| 01-request-top.png | 23088 | f5dd119f835774b19522441789effc818c12b5652cfb5a8c3684541e471b317a |
| 02-request-bottom.png | 24933 | 6be6d212d8f47ba428b70dd54dea3df2891e51ba18a760ff8febab0a1b0f2b97 |
| 03-progress.png | 19942 | 51c2adc3c175ae282e52d711c6d5a24eddd24d8dbf107f7cd45c14c2b4248f97 |
| 03a-progress-fail-toast.png | 21946 | dea63630a486e793726f486901a15d47b9bc4f9f4914f59150881568a48e46c4 |
| 03b-progress-fail-state.png | 19901 | ad53292d8c56371fa9c8033cfd198e678a7087ec8bb7d6e0842c238efd3a276e |
| 03c-progress-recovered.png | 19510 | 167e0915ff1fbcd367542ea35a8ce376def95a82b7f49e5412bc9e63d1637d46 |
| 04-home-folded.png | 23916 | 375a37819693038f4b837321af4fcaad35bfb7b2d102754a9ffc155e8982e8fc |
| 05-home-history.png | 29028 | 4f9b6138347db29ffea201b0f533b3ba44d78d8b8dce1646c80b8c97e5a8e0df |
| 06-home-profile.png | 28298 | 233e1e777e2f87e8f3481d864d092f4c56e1640438ba0f895a2e8a0f421f6fa2 |
| 07-home-error.png | 29112 | 743505bb88fc2a72baf9b3a1a660a63db74e864533d0dab34af9d579fb2cb5a9 |
| 08-home-empty.png | 24366 | edf4085b64cee24636183ed7982e4d780050e98195d4b0817e9c10072647f837 |
| 09-request-empty.png | 26664 | 53e4d1c0b18a98a1692f47a247328931d627d56880250a60f4496a97ffe53261 |
| 10-request-error.png | 28439 | 60796389ea1a8cffae3820d17adfdff0295e589efd7822b033be984b3f382946 |
| 11-request-long-big.png | 40104 | f8d6d7a61ce1970f8358e1b46b28e5110a574dc0f665c2d4678d26f2762d490f |
| 12-request-long-bottom.png | 33067 | 338fb0e55ab28e9c24a883805c7dcf808de372e24d0861808ba1ebea07a9f56e |

- 视觉运行1（失败留档）目录 `jade-01-p3-r2-visual-GH3EKo/`：6图＋`runtime-result.json`（140033 B，`d99bb921…`），错误=恢复核验取反（见§2）。

## 6. 裁定与下一步

- A-P4 复验通过；runner 有效版本=`126902 B/373200a2…`（含X热修）。修正后未再动生产文件；旧证据、B文件、PDF、图标未变。
- **P3-B 门槛解除**（76/77同步）：进入/注册/介绍及详情/记录/代理小页可进入下一包；由需求方安排后X出任务书，不自动开工。
- 未提交、未部署；开发者工具保持开启、9420继续监听；真机/多宽度/大字/读屏/真云/C审/用户终验仍未采集。
