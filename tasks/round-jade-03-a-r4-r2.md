# JADE-03-A05-R4-R2 · A图表与固定底栏修复

## 1. 身份、基线和开工

A完整前端，X统筹/复验。起点为当前R4-R1未提交候选；HEAD仍为db77f66，不能只用HEAD判断源码版本。先核[本包基线](jade-03-a-r4-r2-baseline.json)的27个候选文件SHA与报告/规范输入。保持R2正向回滚历史，不再回滚、不重做R1四项修复。原R4开工授权延续至此定向包，无后端或公开组件接口变化；收到本任务可直接在白名单内开工，无需重复等四项复述回执。漂移先报告，不覆盖他人修改。

## 2. 唯一目标

修复统计Canvas绘制内容覆盖固定底栏的已证实视觉缺陷，保留正确的图形与滚动；让下一次微信复验能稳定取得完整底栏和真实消费点击证据。不是再次重画统计，也不是把自动化选择器失败当成已确认的消费业务缺陷。

## 3. 必须输入

[R4标准](../docs/ui-redesign/visual-standard-r4.md)T08/G16–G25/V1–V6、[R1 X复验](jade-03-a-r4-r1-x-review.md)、原图预览（本地未公开证据：`tmp/jade-a05-r4-r1-x-review/preview/index.html`）、其manifest.json、[统筹COORD-09](../docs/ui-redesign/coordination.md#coord-09-卡住先检索再定向验证2026-10-08)、history JH-06/07/20。完整原图为552×1193，实际逻辑390×844，SDK3.17.3；不可拿像素552当逻辑视口。

## 4. 准确白名单

根：C:/Users/180423/WeChatProjects/miniprogram-7。只允许以下13个已有文件；按需改，未改者记录原SHA：

| 绝对根下的文件 | 限定用途 |
| --- | --- |
| pages/finance/ledger-stats/ledger-stats.js | Canvas布局/绘制/销毁的必要修正，不改统计单位和请求口径 |
| pages/finance/ledger-stats/ledger-stats.wxml | 图表容器、层叠/安全裁切与测量节点；期间/卡片布局保持 |
| pages/finance/ledger-stats/ledger-stats.wxss | 本页Canvas与固定底栏关系，保持原几何/字号 |
| components/customer-trend/customer-trend.js | 同一绘制问题的必要修正；消费受控契约保留 |
| components/customer-trend/customer-trend.wxml | 客户图容器及定位/测量节点，保留真实点击目标 |
| components/customer-trend/customer-trend.wxss | 人数/消费两图层叠与裁切；图高212不变 |
| components/bottom-nav/bottom-nav.js | 仅styles布局生成；禁止改role、items、权限、路由、onTap和会话订阅 |
| components/bottom-nav/bottom-nav.wxml | 仅保证固定导航可见/可点的呈现结构；保留全部绑定和4/2/2/4 |
| components/bottom-nav/bottom-nav.wxss | 仅必要层叠与安全区；不可整套改导航外观 |
| styles/jade.wxss | 仅受影响图表/底栏的必要样式，不改公共K/P胶囊规格、颜色及字号 |
| tools/local-test/run-pages.js | 保留旧语义的层叠/导航/交互回归 |
| tools/local-test/run-jade-stats.js | 必要绘制和消费状态回归；不以字符串存在冒充微信点击 |
| tools/local-test/run-jade-user.js | 运行证据路径/步骤标签/选择器与状态校验；完整恢复守卫必须保留 |

仅新增报告 tasks/delivery-jade-03-a-r4-r2.md 与归档目录 tmp/jade-a05-r4-r2/。运行时日志/截图先写项目目录外的系统临时目录 jade-a05-r4-r2-*，恢复核验结束后才复制归档，原字节SHA保持。不得修改X原件和preview、云函数、config/app/路由、utils业务代码、账单订单生产页、客户筛选/详情、旧报告、76/77/80/规范/selfcheck/旧锁。不提交、不部署、不派代理、不发其他对话。

## 5. 编号实施步骤

1. R2-01：先读原图定位。金额图0/1/11/21/31等轴字出现在底栏图标区域；客户人数/消费曲线穿过底栏乃至安全区。只认这项现象为已证实，Canvas原生层/层叠上下文/裁剪谁是根因须用具体节点和对照证明。
2. R2-02：修正绘制与固定导航的层级/裁剪。底栏白底、四项图标/文字/选中短线与安全区上方不得有任何图表像素；滚动前、中、后均成立。不能靠隐藏图表、清空数据、扩大空白把图推离底栏、缩小字体或删掉导航来过关。
3. R2-03：保留图表交互。金额/客户切换使用准确data-mode目标，不用未经核对的nth-child。客户消费控制仍父页customerMetric单源、子mode受控、小写事件；X已实际点击进入客户模式，但消费按钮的自动化查询失败，尚不能判生产点击失败。没有独立反例不重写业务逻辑。
4. R2-04：修取证runner：输出目录必须在项目外，路径校验拒绝项目子目录；每步标明API+选择器/动作+route+前后模式。截图前等待实际预期状态；模式不同却同SHA的图标为无效，不记“场景已覆盖”。不能以tap返回成功代替父/子mode、单位和读数变化。
5. R2-05：运行阶段单一所有者。A本包先完成源码与离线交回；当前模拟器/原生CLI由X负责取证，A不并发启动或注入。A可准备修后的runner但本包不自行重开/清缓存/强写会话。X接回后按§8运行，若后续明确交给A运行，先核空身份/本轮备份归属，完整只读拦截后再建立测试会话。

## 6. 固定契约与正反例

统计四action安全整数分、旧账单元、0/null、期间/时区/分页快照/竞态保持。底栏仍由实际会话决定4/2/2/4；未知身份不伪造菜单，finance无统计。不能为截图修改真实账号权限。

正例：老板金额/人数/消费图滚至底栏时，图在不透明底栏背后，四项仍可点，当前项准确。反例：轴字穿过“订单/统计”文字、曲线压在Home指示区、用透明度藏图、导航可见但被Canvas拦截点击，均FAIL。

消费验证顺序：真点消费→元/单线/正确读数与文字数据→刷新保持→点桶→切年/月→切回人数（人/两线）→排行详情→返回保持。程序直接调onTrendModeChange仅作状态展示，不计真点击。

## 7. 必须保留

U-01至09与78条R4规则保持；三页胶囊默认几何相同、长数允许增宽、统计仅抬头纵向例外；账单订单首个大卡和底部留白保持。R1年度小额刻度、详情19px等价迁移、fixture详情分支和本地三筛选不得回退。页面/组件公开属性、事件名、业务权限不变。

## 8. 验收与责任分层

A离线：原11命令全部给输出及退出码——PS5.1/7 selfcheck；run-pages/run-jade-stats/run-jade-user（离线）/run-jade-foundation/run-jade-progress/run-jade-finance/run-ledger/run-requests；git diff --check。接收基线pages192/stats38/user110/foundation54/progress66/finance11/ledger43/requests67，双selfcheck FAIL0/WARN1。不得删除旧测试来保持数字。

X微信：390先复现并修后对照金额/人数/消费三图在首屏及滚动至底栏状态；底栏四项逐一点，核route与选中项。补真实消费完整链，恢复三事实逐项核对，拒绝写动作计数0。随后完成320/375/390/430真实几何和默认/长数同状态图。无环境/设备数据就明确未采集，不把preview当真机验收。整体仍须V0–V6、C独立审和用户最终视觉验收。

## 9. 交付和停止

独立新报告列13文件实际差异、绝对路径/字节/SHA、修前后证据、所有命令、未改27冻结文件校验、runtime未采集项；附项目外原始输出与归档SHA对应。交X后停止，不自行处理下一轮。活待办只在76，报告只记录事实。

## 10. 卡住和边界冲突

遵守COORD-09：同问题连续两次失败或累计10分钟无新证据，先停止当前尝试，查官方文档及GitHub维护方源码/Issues，记录链接、适用版本、与本地证据的关系，再做一次有依据的验证；不能继续换端口、重启、序列化形式碰运气。找不到对应材料写明未找到，不编根因。白名单不够时交具体差异给X，不自行扩大。
