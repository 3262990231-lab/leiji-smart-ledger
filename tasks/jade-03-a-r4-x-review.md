# JADE-03-A05-R4 · X交回复验 · 未通过

> 2026-10-08。接收A源码候选，**不放行视觉验收、C实施候选或发布**。A报告如实披露0截图/0量值/0真点击和恢复未知；X未把离线PASS改写成微信通过。

## 1. 入库与范围

- A报告：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-03-a-r4.md`，110036 B，SHA256 `dc8bed3b87a188df00192a4cafd91961224590352404e595bb23cfd998b9ae8f`，原样保留。
- 起点HEAD=`568377a16b7d28ca97b2fa990024b364970ab908`；24个白名单文件中21改、3未改；tracked越界0。报告可机械提取的69项文件字节/SHA全部MATCH，包括24源码/测试、6输入及39项证据。49原PNG属于A来源证据，本轮X没有重新看49张图。
- X保存24文件原字节及A报告到 `tmp/jade-a05-r4-x-review/candidate/`；[持久入库清单](jade-03-a-r4-x-intake.json)记录逐项指纹。A代码仍未提交；X之后的文档提交不能称为生产候选冻结。
- 本次仅X复验，无C独立审查。页面真实几何、真点击、真云、真机依然未验证。

## 2. 缺陷与门槛分诊

| 编号 | 级别/层级 | 具体证据与影响 | 处理 |
| --- | --- | --- | --- |
| R4-X01 | P1验收阻断，环境/恢复 | A两次运行后最终0截图/0测量/0真点击；安装过夹具后备份不可见，恢复三事实未知。X只读连接一次失败、获准后的单次复核仍响应超时，未取得当前现场 | 不认定恢复成功；不重放夹具、重启IDE、清缓存或猜身份。保留原会话和失败证据；X后续有界复验前先核环境/所有权 |
| R4-X02 | P2必须改，G04/G08 | `ledger-stats.js:671`用按分格式器把万元刻度先舍入到0.01万元。年模式收入2000分/支出1000分，三刻度实际均为`0`，y=8/62/116，违反可读零/半量/上限；年度全零的备用1元范围也会显示全0 | 刻度按万元展示精度单独处理，动态保留足够小数，保持原数据、万元单位与精确点读，不用改大金额或改柱高掩盖 |
| R4-X03 | P2必须改，G25等价迁移 | `styles/jade.wxss:362`把详情值改为15px/600；R2原`jade-stat__value`为19px/600、margin-top8、1.3、tabular-nums、nowrap。源稿S42/S49值同样是19px。摘旧类不授权缩小数值，当前还丢了原间距/数字规则 | 在新`jade-cd-cell__value`恢复R2原声明的等价效果，字号保持公共层，欠款红保持；不把整个详情页结构因此称为已按PDF全量复刻 |
| R4-X04 | P2必须改，验证工具 | `run-jade-user.js:2541`附近R4 mock在判断action之前读取`d.period.slice`；合法`userList.detail`只有userId，隔离调用实际抛`Cannot read properties of undefined (reading 'slice')`。修好进统计的环境之后，详情链仍会失败 | 按action分派后仅统计四action构造期间桶；旧userList详情走旧契约。未知/写action先只读拒绝，不访问缺省period。补验证器自身正反例 |
| R4-X05 | P2本包缺项，L02 | 三个账号筛选未实现；A原来因时段/范围不明停止此项有依据。**用户本轮已明确：已加载账号内筛选，新注册按本月，明确提示仅筛选已加载** | 冻结到R4 L02及[R4-R1任务书](round-jade-03-a-r4-r1.md)，现有前端范围即可实施，B无新接口任务 |

以上源码/隔离重现与微信观测分开：X02/X04不依赖微信可连接即可重现；X03为声明和原值的确定差异；X01没有足够证据定位为生产编译缺陷，也不能说“无备份等于已恢复”。

补充排除：曾怀疑旧租户summary迟到会清空新租户账号；实际隔离调用完整请求链后，新账号仍为1条，旧summary未写入，**未复现，不列缺陷**。第一次诊断脚本因该假设断言失败，修正X诊断预期后再跑；没有改生产或放宽项目测试。

## 3. X实际复跑

命令由 `node tmp/jade-a05-r4-x-review/offline.cjs`分组执行，11项全部EXIT=0，逐命令日志在同目录、摘要在`offline-results.json`：

| 命令 | 结果 |
| --- | --- |
| powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 | FAIL=0/WARN=1，旧DEFECT1保留 |
| pwsh -NoProfile -File tools/selfcheck.ps1 | FAIL=0/WARN=1，旧DEFECT1保留 |
| node tools/local-test/run-pages.js | 190/0 |
| node tools/local-test/run-jade-stats.js | 31/0 |
| node tools/local-test/run-jade-user.js | 107/0，仅离线 |
| node tools/local-test/run-jade-foundation.js | 54/0 |
| node tools/local-test/run-jade-progress.js | 66/0，MOCK_ONLY |
| node tools/local-test/run-jade-finance.js | 11/0 |
| node tools/local-test/run-ledger.js | 43/0 |
| node tools/local-test/run-requests.js | 67/0 |
| git -c core.autocrlf=false diff --check | 空输出 |

针对性诊断：`node tmp/jade-a05-r4-x-review/counterexamples.cjs`最终EXIT=0，输出证明小额万元刻度退化和详情fixture异常，同时排除旧租户清空猜测；这不是“生产缺陷已修复”。原始及最终JSON都保留。

只读现场：`node tmp/jade-a05-r4-x-review/readonly-runtime.cjs`第一次EXIT=1、连接失败；在本机连接获准后仅一次有界复核EXIT=1、`timeout waiting for automator response`。两次`mutations=[]`，没有调用mock/restore/导航/真实写入。未连接成功不等于IDE未打开，也不证明备份已消失。A的旧现场结果保留在原报告，不冒充X当前观测。

## 4. 已确认的L02具体口径

全部/有欠款/新注册是**现有关键词查询已加载账号数组的视图筛选**，保留全角色账号口径，不添加role限制。新注册为Asia/Shanghai当前自然月起点至下一月起点，且不包含未来时间；异常/缺失created_at不计为新注册。跨月回页/下拉重新计算时段。

有欠款取原列表派生的有效当前欠款`total_debt > 0`，不换统计消费/历史欠款口径。原始已加载list、服务端total/page/hasMore保留；显示视图另派生。即使当前已加载无匹配，只要hasMore仍能继续加载；追加后按同一筛选重算。显示“仅筛选已加载账号”，区分“已加载N人/当前匹配M人”，不伪造全租户筛选总数；搜索词改变时回第1页但保留选中的视图筛选，返回保持筛选/滚动，下拉替换第一页再重算。

这是用户新决定及X明确的前端执行细节；没有新增云契约。旧L03“返回数组”明确指`data.list`，已核`agentCode/index.js:289`返回`ok({list:[...]})`；A按`data.list.length`实现这部分没有接口错误。

## 5. 交接和边界

处置：A当前R4包停止，定向进入[R4-R1](round-jade-03-a-r4-r1.md)修X02–X05；X01运行环境/恢复取证仍由X接回，不能用修好fixture推断旧会话恢复。用户已定筛选无需再问。当前三页视觉仍未验收，消费只证明离线状态闭环；不生成新预览，不部署，不写真实数据，不转C实施验收。

活待办及状态在[76](../docs/76-todo.md)，命令记录在[80](../docs/80-verification.md)。本报告不是另一份活待办。
