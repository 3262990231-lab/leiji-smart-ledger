# JADE-03-A05-R4-R1 · X复验（2026-10-08）

结论：R1四项定向修改的源码及离线复验通过；R4整体视觉未通过。后续补齐5个带四格底栏的不同状态原图，发现统计Canvas覆盖底栏，进入R4-R2。消费真点击、四宽度及默认/长数同状态原图未完成。下方早期取图失败保留为历史，最新结果见末尾补充复验。生产候选仍未提交，无新部署、真云写入、C审或真机验收。

## 接收与边界

- A原报告：[delivery-jade-03-a-r4-r1.md](delivery-jade-03-a-r4-r1.md)，39894B，SHA256 e44b1f7f0973f4fede37393d925f57aa1b7b54feab6ce0a17ec2137eed928fb0，保持原字节。
- 接收84/84字节与SHA校验MATCH；相对R4的24文件，恰好9项改变、15项未变。X终检24源码和A报告无漂移；原件快照及完整指纹见[接收清单](jade-03-a-r4-r1-x-intake.json)。
- X未代A修改前端或后端；另修X自己的selfcheck组件扫描误报，并更新本报告、76/77/80及history。没有派代理、发送其他对话、提交或部署。

## 四项复验

| 项目 | X核对 | 结论边界 |
| --- | --- | --- |
| 小额年度轴 | axisTickText动态精度；20元/10元不再全部显示0；轴边距按12px文本实测 | 源码与JS-32起的边界用例通过，微信年度图未采集 |
| 详情样式 | jade-cd-cell__value恢复19px/600、margin-top8px、tabular-nums及nowrap；标签13px和欠款红保留 | 等价迁移源码通过，微信大字未采集 |
| 只读fixture | 先按action分派userList.detail；仅统计四action解析period；未知/写动作拒绝，不回落真实云 | 合法详情及拒绝反例离线通过；本次X未安装夹具 |
| 客户三筛选 | 当前关键词已加载列表内筛选，上海本月且排除未来/无效日期，显式“仅筛选已加载账号”；保留源分页、加载更多与返回状态 | P-195/196等用例通过，真实客户页点击未采集 |

## X验证器修正

上轮X自己的offline-results.json又使用顶层数组，触发PowerShell成员枚举，伪造11/1/False组件路径。A双selfcheck失败并交X是正确处理。原始失败证据未改。

tools/selfcheck.ps1仅修组件扫描：只识别根对象自身usingComponents，拒绝无效映射或非字符串路径；保留插件例外和组件三文件存在性检查。PS5.1/7各10个正反例全部匹配，真实缺组件仍失败。X新JSON均用根对象。见history JH-07及checker-before/after原件。

指定11条命令全部EXIT0：pages192、stats38、user110、foundation54、progress66、finance11、ledger43、requests67均FAIL0；双解释器selfcheck FAIL0/WARN1；git diff --check EXIT0。完整日志在 ../tmp/jade-a05-r4-r1-x-review/，没有用离线通过替代视觉。

## 取图与用户纠正

X先漏查中文进程，又未核旧后台退出就称新实例，用户明确指出“你又没关原来的，写进history里！”。责任与复发门槛已入[history JH-06](../docs/ui-redesign/error-history.md#jh-06页面清单存在运行时导航却报未注册)。

17:20:42退出证据：remainingProcesses=0、remainingOldListeners=0、oldMainAlive=false。随后新主进程47720于17:21:33启动，项目打开成功。Codex连接已获用户允许。未清storage/身份或真实数据。旧轮次会话恢复未知不追认。

已用微信原生截图接口取得下列原图；缩图只用于X目视，未替代原件：

| 原图 | 字节/像素 | 内容与限制 |
| --- | --- | --- |
| 账单（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/01-bill.png`） | 70301B / 552×1193 | 财务工作区账面，顶部三胶囊及待确认卡；底栏未呈现，未作为整页验收通过 |
| 订单（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/02-orders.png`） | 70471B / 498×1079 | 技术人员订单页；底栏未呈现，截图像素宽度不同，不能直接证明三页统一 |
| 统计权限诊断（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/03-statistics.png`） | 29664B / 552×1193 | 当前身份无法查看；不算统计内容图 |

取图后只读观测role=null、identityPresent=false，四类fixture/backup标记均false、pageCount=1。计划使用已测试的只读fixture补统计，但新一次cli auto卡在AppID准备，随后只读runtime_info连接中止；分别停止本轮客户端33284、33548，不继续循环重试。尚未安装fixture、未运行消费点击，不能说统计图或恢复已通过；后续先核通道，不再把CLI auto当编译成功。

## 交回

做了什么：独立接收与源码/离线复验；修X验证器假红；按用户要求记旧实例错误并取得两张内容图。

产出：本报告、接收清单、76/77/80/history；原始证据目录为 C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a05-r4-r1-x-review/。

待确认：无新增业务口径问题；视觉、统计图、消费点击、C和真机均未通过。

下一步：仅以[76当前入口](../docs/76-todo.md)管理后续工作；本报告不另建活待办。


## 补充复验：完整底栏与五页预览（2026-10-08 18:00后归档）

此前“统计未取得”是早期失败现场；本次已补齐5个不同状态的390逻辑宽度原图，见交互预览（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/index.html`）。均为隔离老板只读夹具，无真实云写入；完整底栏四项渲染文字实测“账单订单统计客户”。金额/客户实际点击通过，消费状态仅程序调用展示，**消费真点击仍未通过**。

新实证阻断 R4-R1-X06（T08）：金额轴字、客户人数/消费线条覆盖底栏图标/文字及安全区，三类原图均可见。不得将此候选签为视觉通过；已发[R4-R2任务书](round-jade-03-a-r4-r2.md)，不直接代A改生产。

第一轮新原生接口截图文件虽5张，但客户/消费两图与金额图同SHA，实际mode仍money，已排除为重复场景。后续按data-mode=customer确认目标属性并点击，mode=customer且截图SHA不同，客户入口有效。消费跨组件选择器返回no such element；不把自动化选择器错误当成生产消费按钮已坏。消费状态展示明确程序调用，不假报G18通过。

运行过程先写项目内JSON时发生systemInfo/备份附近超时及route回index；改为项目外输出后可稳定完成注入、导航、截图和恢复。这是相关观察，未做破坏性A/B复现，不能宣称已解释全部历史超时。取证中X错误地反复尝试序列化，且未及时查GitHub，已入history与COORD-09。

两次项目外正式取图的恢复均逐项true：原12个globalData字段、storage值与键集合、云方法、pending=0、备份/夹具清除及独立后查。旧A轮次完整恢复仍未知，不追认。最后本机SDK3.17.3，logical390×844，原PNG552×1193。

GitHub/官方资料：已查看微信[官方组件API类型](https://github.com/wechat-miniprogram/api-typings/blob/master/types/wx/lib.wx.component.d.ts)、[官方组件测试框架选择器示例](https://github.com/wechat-miniprogram/j-component)。官方开发文档抓取失败；未找到与本项目全部超时直接对应的官方Issue，不引用社区猜测作为根因。准确编译组件路径另由已安装miniprogram-automator SDK与本轮实测确认。

当前有效原图：

- 账单（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/raw/bill.png`）：77903B，SHA256 5e35dfc1faca3e06a9732104250e9ef2f90ec8bc57bd063bef76c0322d053b19；四格底栏已显示；只读模拟数据
- 订单（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/raw/orders.png`）：63249B，SHA256 67ba0455a584669d862c080034e38526082ad2f645fce8709dc9d459a468c4d6；四格底栏已显示；只读模拟数据
- 金额统计（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/raw/money.png`）：65493B，SHA256 b3b927f63209b1a7265d904dfb30323471afea03f02a2016cf359abc13b65feb；图表文字越过底栏：已证实待修
- 客户人数（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/raw/people.png`）：68703B，SHA256 5d1b5326c7b28d5073dee6a7db5d195f723172bd391c5dc9ca0802a31041b510；实际点击客户统计进入；图线覆盖底栏待修
- 消费金额（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/raw/consumption.png`）：67808B，SHA256 8e9d3100e7e1bf78ee3e1b5fe80f37d9597c03051083b775e038a73615445f30；程序调用切到消费状态，仅展示；真实消费点击仍未验证

代码、离线、真实截图、C、真机仍分层。R1四项源码/离线结论保持；新增视觉阻断及后续责任只进76。
