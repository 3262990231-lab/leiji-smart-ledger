# 墨玉任务 JADE-01-A-P5 · A · P3-B（进入/注册/介绍与 UI-12/13/14 小页收口）

## 1. 身份、版本、基线

A执行；规格JADE-1.1/T2；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。P3-B门槛已由X-V2（三页校样）与X-V3（A-P4复验）解除。
基线指纹：P4后工作区；runner `tools/local-test/run-jade-user.js` 126902 B／SHA256 `373200a2eb2713617fc662c246460753f5973a1bfcf9baadefd70a9e9daed2b0`；A报告 `tasks/delivery-jade-01-a.md` 149954 B／SHA256 `4c375bbe4b04007a8b16cba4626c06b8bf1c43d79e8c9e63f56c3439d43dabed`；T2 PDF 6,516,285 B／`7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。
`project.config.json`刚由X做打包忽略修正（packOptions新增tmp/output/docs/tasks/tools；53e431d9→`5547afb558916c88d0e3fce142587c506ce03bbeb5e3867fa617154f7415abbc`），**本包禁改**。既有未提交差异全部保留；本包只改§4白名单。
本任务由X出具、需求方转交；先按COORD-03复述，经X核对后才改代码。

## 2. 唯一目标

把 P3-B 六面按 T2 PDF 收口到墨玉标准：**UI-10 进入（pages/index）／UI-11 完善资料（pages/register）／UI-03 了解我们（pages/user/service）／UI-12 申报详情弹层／UI-13 记录加油弹层／UI-14 代理归属流程**。
要求：结构与字号对齐PDF（层叠27/600用于UI-10/11、专注24/600用于UI-13、秩序23/600用于UI-12；主按钮≥54、热区≥48）；S1/S3/S4状态齐全；真实角色分流、取消规则、注册/绑定/审批契约与云接口**一律不变**。
不包含：云函数与后端契约、app.*、导航配置、图标素材、UI-19代理码（第4轮A06）、订单/账面/统计/备忘页面、真机与多宽度。

## 3. 必读

项目根`C:/Users/180423/WeChatProjects/miniprogram-7/`内：AGENTS.md；[docs/76](../docs/76-todo.md)；[统筹](../docs/ui-redesign/coordination.md) COORD-01至04/06；[美术](../docs/ui-redesign/art-direction.md) ART-03（S0–S7）、ART-04、ART-05（UI-03/10/11/12/13/14）、ART-06逐项、ART-09；[开发计划](../docs/ui-redesign/development-plan.md) DEV-02（2.2小页映射/字段）、DEV-03（权限）、DEV-09（A02范围）；[首轮计划](../docs/ui-redesign/round-01-plan.md) §4.4/§5；[P3字号表](round-jade-01-a-p3.md) §6；docs/90坑8（文件编码）。
源码：`pages/index/*`、`pages/register/*`、`pages/user/service/*`、`pages/user/progress/*`（仅UI-12弹层）、`pages/user/home/*`（仅UI-13/14弹层）、`utils/invite.js`；测试：`tools/local-test/run-jade-user.js`、`run-jade-foundation.js`、`run-pages.js`、`mock-wx.js`（只读）。
T2 PDF（105页）目标页（前7页为封面/色板/索引，随后每场景2页）：

| 面 | 场景 | 原图/说明页 |
| --- | --- | --- |
| UI-03 了解我们 | S03 | 12/13 |
| UI-10 进入 | S13 | 32/33 |
| UI-11 完善资料 | S14 | 34/35 |
| UI-12 申报详情 | S15 | 36/37 |
| UI-13 记录加油 | S16 | 38/39 |
| UI-14 代理归属 | S17 | 40/41 |

## 4. 文件白名单与禁止项

| 绝对路径 | 范围 |
| --- | --- |
| `pages/index/index.js/.wxml/.wxss/.json` | UI-10；不改login.login契约与角色分流 |
| `pages/register/register.js/.wxml/.wxss/.json` | UI-11；不改register/resolve/bind/requestChange契约 |
| `pages/user/service/service.js/.wxml/.wxss` | UI-03；不新增接口、不造内容 |
| `pages/user/progress/progress.wxml/.wxss` | **仅UI-12弹层**；JS仅在确需呈现字段时改，分页/去重/失败态（P4已验收）不动 |
| `pages/user/home/home.wxml/.wxss` | **仅UI-13/14弹层**；home.js仅在确需呈现字段时改，记录写入协议不变 |
| `utils/invite.js` | 仅当扫码/校验的呈现辅助确需改；解析与校验规则不变 |
| `styles/jade.wxss` | 仅新增本包变体类；色值集中，不散落页面 |
| `tools/local-test/run-jade-user.js` | 仅同步本包断言/截图段；**JU-18/19、P4失败场景与既有ID不得回退** |
| `tools/local-test/run-jade-foundation.js`、`run-pages.js` | 仅当既有断言需同步；原ID与负例保留，数量只增不减 |
| `tasks/delivery-jade-01-a.md` | 末尾追加“P5”段；原149954字节前缀逐字节不变 |

禁止：cloudfunctions、`app.*`、`utils/nav.js`、`utils/status.js`、其他pages/components、`mock-wx.js`、`mock-cloud.js`、`tools/selfcheck.ps1`、`tools/local-test/scale-map.js`（确需改先报X）、`project.config.json`、X文档与旧证据、图标/PDF/源HTML。不提交、不部署、不创建对话、不继续下一包。

## 5. 编号步骤

1. 核基线（HEAD、runner/A报告hash、六面文件现状），逐面读PDF对应页，在报告追加“PDF页→当前差异→文件→预期画面”短表后再动手。
2. UI-10 进入：层叠结构（品牌/短句/进入按钮/授权提示）、标题27/600、按钮≥54、S1“确认身份中…”与S3重试；真实角色分流与“无角色自选”不变；失败保文案。
3. UI-11 完善资料：返回→说明→门店/姓名（1–30）→手机（选填11位）/地址（≤60）/容量（升）→保存；代理码区复用既有核验与“确认才绑定”；名称空就近提示；未保存离开确认；不写示例手机号。
4. UI-03 了解我们：品牌→标题→统一浅色留空面→用户导航；无业务按钮、不请求不存在的接口、不造空数据失败；身份错误按S4。
5. UI-12 申报详情（progress弹层）：状态→数量/期望时间/备注/时间→允许时“取消申请”；仅本人；取消失败保旧状态；返回进度保留现场；不呈现管理确认或跨租户内容。
6. UI-13 记录加油（home弹层）：本次升数/剩余量等原字段→提醒说明→保存；无历史显示首次记录；失败保留；不产生商家订单与消费。
7. UI-14 代理归属（register/home既有流程）：当前归属→扫码/手输→解析结果→**明确确认**绑定/申请变更；扫码只填；变更走requestChange审批；成功刷新session与归属显示。
8. 同步测试（见§8），自测全绿后按COORD-06四行交回。

## 6. 契约与正反例

- 角色：无自选管理员；伪造role/tenant无效；staff/finance/admin不出现用户入口（沿用现有nav）。
- 登录/注册：`login.login/register`、`agentCode.resolve`/`bind`/`requestChange`的签名与错误码不变；手机号可空；同微信可重新注册；解析失败/无效码/过期码文案明确，不预先绑定。
- UI-12：取消仅本人pending，走updateStatus=cancelled；确认后移区；失败保状态；非本人/不存在统一“不可用”，不泄露他人存在性。
- UI-13：`oilRecord.add`字段（amount升、remain空传null、remark）不变；不产生订单、不计入经营消费。
- 排版/令牌：层叠27、秩序23、专注24、正文18–20、主按钮≥54、热区≥48；色值只进`styles/jade.wxss`/既有配置，页面不散落。
- 状态：S1加载不闪烁；S3失败保留输入/旧数据并可重试；S4不泄露正文；空态不伪装失败。

正确：扫码只填码、点“确认注册并绑定”才发生绑定；详情取消失败后仍显示原状态；记录保存失败草稿保留。
错误：把示例手机号写入表单默认值；无码也调用绑定；把解析成功当绑定成功；为对齐视觉改接口字段或权限；删除既有负例。

## 7. 必须保留

P4已验收项不得回退：进度页无“刷新/重试本区”、失败toast分文案去重、下拉恢复、历史终态黑色“完成/取消”、首页具体日期、数量超长“内容较长”。保留：登录分流/注册-绑定-审批契约、取消规则、记录不产单、代理只解析不绑定、返回与离开守卫、S4清身份、分页/去重/异步作废、48px与热区、图标素材、既有测试ID与负例。

## 8. 验收

离线（A必须全跑并交原始输出；X复验重跑）：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1   （exit0、FAIL=0；WARN允许既有1条）
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js   （≥54 PASS/0 FAIL）
node tools/local-test/run-jade-progress.js     （66/0：云契约未动）
node tools/local-test/run-jade-user.js         （≥93 PASS/0 FAIL；新增本包断言并列出变化）
node tools/local-test/run-pages.js             （原152 ID保留、数量不减）
git diff --check
```

新增断言至少覆盖：进入页真实分流与无角色自选；注册必填/选填校验与“确认才绑定”；介绍页留空与S4；详情取消仅本人pending且失败保状态；记录不产单；代理扫码只填/明确确认/审批路径；本包六面字号/热区（层叠27、专注24、按钮≥54、热区≥48）。

微信视觉（X复验执行；A如环境允许先自跑一次）：

```text
node tools/local-test/run-jade-user.js --simulator         （进入/注册/介绍/详情/记录等既有8图；如需为UI-14补图在此段增加并登记）
node tools/local-test/run-jade-user.js --simulator --visual-p3   （三主页面15图不回归）
```

逐面交“PDF页→新原图→逻辑尺寸→差异”，并说明S1/S3/S4的可见状态。未采集照写：真机、320/375/430、系统大字/读屏、键盘遮挡。A自测不是X复验或C审查。

## 9. 交付与停止

交付：白名单内源文件＋`tasks/delivery-jade-01-a.md`追加“P5”段（原149954字节前缀逐字节不变）＋全部命令实际输出；四行格式。发现范围外问题报告X，不自行修。交回后停止，不自动进入下一包。

## 10. 冲突报告

编号／基线hash／文件行号／观察事实／与哪条规范冲突／已排除什么／需要X决定什么。示例：若某面在PDF与现有业务约束冲突（如取消可用状态），保持既有业务约束并在交回中列出差异，不按图臆造新规则。
