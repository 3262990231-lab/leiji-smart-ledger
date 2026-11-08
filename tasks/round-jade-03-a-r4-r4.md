# JADE-03-A05-R4-R4 · A · 五项用户反馈及既有底栏阻断项

> X｜2026-10-09｜需求方转交A；完整前端修复包。规范已按用户确认更新，**不是代码完成通知**。

## 1. 身份、版本、基线

A负责本包前端实现，X负责规格/接收/运行复验，C独立审查。HEAD `db77f66b7bfdd2d5c018299be0fa610c63b77a3e`；起点是**当前R4-R3未提交候选＋X修后的runner**，不是HEAD对应源码，禁止reset/checkout重新回滚。

开工核[本包基线](jade-03-a-r4-r4-baseline.json)全部files和inputs的字节/SHA。已有候选差异以本清单为准保留，不只校验Git提交号。`tools/local-test/run-jade-user.js`必须保留X修复的offset/height与CanvasTouch坐标逻辑。遇漂移说明具体文件，不能覆盖。

本次组件公开mode由两态扩为三态，按COORD-03先复述目标、24文件范围、三态/单位与验收，由X核对差异后实施；不得继续沿用旧PDF互斥定义。

## 2. 唯一目标

解决用户五项反馈：账单顶部期间→月统计无缝接替、月统计不截数字、客户页位置、客户趋势独立开关/双轴共显、客户详情按标准重排；同时闭合仍未通过的T08底栏遮挡。原R3成果和业务契约保留，不改后端/排班/备忘/超管。

## 3. 必须输入

根目录 `C:/Users/180423/WeChatProjects/miniprogram-7`。

- [新执行标准](../docs/ui-redesign/visual-standard-r4-r4.md)：B01/B02、L11表、C01/C02、D01表、Q01–Q06，**本包唯一具体规格**。
- [R4基准](../docs/ui-redesign/visual-standard-r4.md)：U-01–15、颜色C01–12、H/K/P、T08、R3增补；冲突以新执行标准为准。
- [美术ART](../docs/ui-redesign/art-direction.md)：ART-02/03、UI-07/09/23、ART-07；[DEV](../docs/ui-redesign/development-plan.md)：DEV-02/03/04/05，尤其customerDetail当前实际字段与三态组件契约。
- [PDF索引](../docs/ui-redesign/t2-page-standard-index.md)：S12-N011–047；S42-N007–054、N070–099；S49单客年趋势。**不是引用整本PDF让执行者猜位置。**
- [R3 X复验](jade-03-a-r4-r3-x-review.md)和[A原报告](delivery-jade-03-a-r4-r3.md)；前者T08未过及未采集项仍有效。
- [统筹](../docs/ui-redesign/coordination.md)COORD-01至04、09、10；76当前入口。预览只出二维码，不推微信。

## 4. 白名单：24个既有文件＋报告/证据目录

以下路径均相对上述绝对根，只有明确列出的文件可改；未改也列原SHA。

| 既有文件 | 限定用途 |
| --- | --- |
| pages/finance/summary/summary.js | 月统计精确展示派生、期间行接替/占位/锚点计算；分页/缓存业务与云请求原口径保留 |
| pages/finance/summary/summary.wxml | 期间槽位/固定摘要/流内月条；不改待确认、记账和筛选业务 |
| pages/finance/summary/summary.wxss | 新摘要/流内条布局、换行、色值；禁止全页缩字 |
| pages/admin/users/users.js | 资料展示派生、管理摘要展开、清空交互；U-09筛选及请求/分页不变 |
| pages/admin/users/users.wxml | 搜索→管理→列表；筛选入卡、行尾状态/金额、折叠说明 |
| pages/admin/users/users.wxss | 搜索及三卡、行/尾端和长内容几何 |
| pages/admin/user-detail/user-detail.js | 抬头/三卡展示、资料/管理折叠、期间选择/刷新、选中桶；既有管理处理及权限不变 |
| pages/admin/user-detail/user-detail.wxml | 墨玉消费抬头、独立三卡、单线及资料/管理布局 |
| pages/admin/user-detail/user-detail.wxss | 卡壳20/18/14、详情布局、长数适配；字体仍走公共语义类 |
| pages/finance/ledger-stats/ledger-stats.js | customerMetric三态、缓存/返回/刷新兼容；T08必要展示处理 |
| pages/finance/ledger-stats/ledger-stats.wxml | mode传递和T08相关图表结构；保留R3环与日期文案 |
| pages/finance/ledger-stats/ledger-stats.wxss | T08裁切/图层必要规则；保留R3抬头与其他几何 |
| components/customer-trend/customer-trend.js | 三态事件、双轴、各系列绘制/命中/读数、详情单线兼容及T08 |
| components/customer-trend/customer-trend.wxml | 双选按钮、图例/文字数据/真实点击和拖动接线 |
| components/customer-trend/customer-trend.wxss | 双选样式/轴与图例空间/T08；212高不变 |
| components/bottom-nav/bottom-nav.js | 仅T08所需展示/尺寸派生；禁改角色、路由及导航动作 |
| components/bottom-nav/bottom-nav.wxml | 仅T08必要图层结构；四项入口/文字/可达性不变 |
| components/bottom-nav/bottom-nav.wxss | 仅T08遮挡及安全区几何；不能整体放大底栏遮图 |
| styles/jade.wxss | 本包页面语义字号与公共KPI复用，不能全局降字号或改未授权页 |
| utils/statistics.js | 三态文字数据、详情展示派生及精确金额复用；禁止改聚合/消费公式/分单位/响应校验 |
| tools/local-test/run-pages.js | Q01–Q05页面行为与结构回归，保留旧业务测试 |
| tools/local-test/run-jade-stats.js | 三态真值表、双轴映射、缓存/竞态、详情固定单线测试 |
| tools/local-test/run-jade-user.js | Q01–Q06原图/真实交互取证场景；保留恢复守卫和X修复 |
| tools/local-test/run-ledger.js | 月显示小数/月份接替与分页锚定回归，不篡改旧工具全局格式契约 |

新增：`tasks/delivery-jade-03-a-r4-r4.md`、`tmp/jade-a05-r4-r4/`内报告附件/离线日志。微信运行日志/截图先写项目外临时目录，恢复完成后归档；**A本包不接管微信，运行所有者为X**。

其余全部禁止：云函数、app/config/路由、top-nav、所有JSON、旧报告、76/77/80及标准、selfcheck/旧checker、utils/ledger.js和format.js、其他页。不提交、不部署、不自行发其他对话/派代理。

## 5. 顺序实施与交付点

1. 列明修前五差异的实际WXML/样式/函数位置，确认B01接替点与页面坐标，不凭截图像素猜逻辑宽。
2. 做B01/B02：页内派生精确月金额，移除这两处年月/金额省略；实现期间槽位→当前月统计接替及反滚。`days`保留业务数据，仅追加展示字段，不改原key/排序/游标。
3. 做L11：客户卡片顺序、搜索尺寸、筛选入卡、管理摘要与行尾金额；保留U-09全部筛选/分页/租户边界。
4. 做C01/C02：先落实三态真值表，再同步父/子/缓存/图/读数/文字数据，新增both；禁止靠一个按钮事件PASS宣称实际可切。
5. 做D01：恢复墨玉消费抬头＋独立三卡；正确期间、单客单线；资料与管理折叠。未提供的期间实收/原始欠款不得算假值，报告明示PDF数据适配差异。
6. 修T08：确认真实图层/裁切关系后定向修；不得隐藏canvas、清空曲线或大幅加底部空白过关。保留底栏四项真实可点。
7. 跑离线全部命令，提交规则→目标→实际的表；微信与设备由X后续填，未采集不得写PASS。

## 6. 固定契约及正反例

- 父`customerMetric`/缓存`trendMode`/子`mode`一致，值people/consumption/both，默认people，非法值回people。全小写事件modechange/pointselect/showdata；不新增服务端请求参数。
- people点消费→both；both点人数→consumption；consumption点人数→both；both点消费→people；people点人数/consumption点消费均保持，永不空选。
- people两个人数系列；consumption一个金额系列；both三条线、左人右元，各自尺度；UI-23固定consumption无开关。图/单位/aria/点读/文字数据同源。
- 统计仍整数分，账单仍元；过去0未来null，纯欠款算消费、回款不重复消费，期间人数不累加日人数。
- 截图样例2002.23支出完整显示为¥2,002.23，不能变¥2002；11027入账显示¥11,027，不能省略成¥1…或改为1.1万。
- userList.detail是资料/当前账户/近期记录，statistics.customerDetail是全期单客统计；不能把近期记录求和当期间金额，不能用消费减当前欠款算实收。

## 7. 必须保留

R3所有已交回成果；U-01–10及本次未覆盖规则；订单/账单/统计顶部KPI默认同规格、长数可增宽、统计纵向例外；第一大卡及底部留白。U-09全角色已加载筛选、上海本月、分页/返回/租户切换保护；四action/schemaVersion=1，tenant/角色守卫，统计缓存隔离与迟到响应丢弃。单击/长按互斥、整日分页和前插锚定；管理员确认/管理员与财务终止；4/2/2/4导航。UI-23来源ID/期间/返回及全部管理确认/软删除/自身保护。R1年度小额刻度、fixture详情分支修复。两轮runtime恢复三事实与X runner修复。

## 8. 验收

A执行并给原始输出/退出码：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-pages.js
node tools/local-test/run-jade-stats.js
node tools/local-test/run-jade-user.js
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-finance.js
node tools/local-test/run-ledger.js
node tools/local-test/run-requests.js
git diff --check
```

R3已记录基线：pages194/stats45/user111/foundation54/progress66/finance11/ledger43/requests67，双selfcheck FAIL0/WARN1。本包未重跑这些套件，引用历史不算新PASS。新增测试覆盖Q01–Q05；旧互斥模式断言按用户新真值表迁移，报告逐ID说明，不能保留相反断言逼实现回退或删失败断言凑绿。

X接回后：先390修前/后同数据量值和Q01–Q06连续原图/真实点击拖动，再320/375/430与系统大字。三态9类边界（六次状态点击＋最后一项保护＋刷新/期间＋返回）逐条核父子mode、系列、左右轴、文字；month跨阈值/跨月/反滚/返回录像。详情两来源/两粒度、客户申请0/正数/匹配0但hasMore。T08模拟器失败不能被离线PASS覆盖；设备/OS/微信版本未采集照挂。

卡住按COORD-09：同问题两次失败或10分钟无新证据，停止盲试，先查官方文档和维护方GitHub，记录链接/适用版本/本地证据，再做一次有依据的验证。微信预览只出二维码，禁auto_preview。

## 9. 交回与停止

新报告必须给24文件改/未改、绝对路径/字节/SHA、冻结文件零漂移、逐Q修前后与命令结果、PDF数据适配差异、所有未采集项。只读复述不算交付；旧A报告不得覆盖。交X后停止，C独立审查及最终视觉判定不由作者宣称。

## 10. 冲突报告

编号／当前文件与SHA／观察事实／对应规则／已排除事项／需要X决定的具体边界。白名单不足、接口字段不足、PDF其他冲突都按此报告；不自行扩后端、不把示例当真实数据。唯一活待办仍在76。
