# JADE-01-B / B00 交付 · 本人申请进度分页

日期：2026-10-04。角色：B，仅后端及独立后端测试。规格：JADE-1.1执行补充；美术JADE-1.0-T2。HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。按 `lc-jade-delivery` 执行三文件白名单与交回停止；不追溯修改旧轮次责任。

结论：新增 `oilRequest.listMine` 实现候选和66项内存行为测试已落盘；最终双解释器 exit 0 / FAIL=0 / WARN=2，原十套件418 PASS＋1旧DEFECT=419。待X验收与真实查询/索引验证，不称已部署、A02已接入或整轮完成。本报告不是C独立审查。

## 1. 开工依据、基线和写入边界

本次依据：需求方转交 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-x-start-review.md` 并明确“可开”；首次复述已由X核对。开工时读取76确认A01/B00放行，A02须等B00经X验收。

基线核对实际输出：

```text
tasks/jade-01-start-baseline.json: MATCH=140/140 MISMATCH=
tasks/jade-01-plan-manifest.json: MATCH=11/11 MISMATCH=
HEAD=7a4217d78f985aea229cabf23605e4222a56b5db
```

start-baseline SHA256：`d262d4e52583044df68692b32c5f6365a26043e5e3d41ececbe01b5793db0511`；plan-manifest SHA256：`94ebb43e9bedd4f8bb848af682fb4cea08fa6351cc82ee62a15233d03f534182`。它们未被B编辑。原 `selfcheck.ps1` 修复归X，hash仍匹配开工增量基线。

本包B实际只写以下三文件；字节单位B，报告自身采用六位定宽字节数：

| 绝对路径 | 字节数 | SHA256 |
| --- | ---: | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js | 56760 | `0cbd925cb39aefad8905b631482c283248bfe52d72da39dede54feb91d7a61e6` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-progress.js | 30136 | `c5ad85d35f606f98b9320ae8474c77a1950e88fd95405dce9e671f669fd9a00f` |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-b.md | 021955 | 自身hash由X复核，不写自引用hash |

唯一变更云函数：oilRequest，仅index.js；原49003 B → 56760 B。依赖文件 `C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/package.json` 保持219 B、SHA256 `0efdf4e37ebacd8f5b88962667fe55b5133be663da8f743a9ff4e282595f1a2e`，仍为wx-server-sdk ~2.6.3，不加库。

共享替身 `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/mock-cloud.js` 保持14467 B、SHA256 `3a3779b005a3482d90706c186ea50b1218574fb3068bf449706a44f2bbd83934`。自检脚本保持18855 B、SHA256 `0f71fd6772ef7ef8d08429957547dd5fe0f4edc3fbcf9b98725c4263aad892a7`。

未编辑前端、utils、共享mock、旧测试、selfcheck、76/80或模型配置。执行期间其他线陆续修改前端及其授权测试；工作树总diff不等于B的三文件diff。所有原设计、未跟踪资产、其他线修改均保留；未提交、部署、建集合/索引、修改真实数据、派agent、创建/消息通知其他聊天或自动接下一包。

## 2. 实现与冻结契约

源码定位：`C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js:437` 为新增私有块，489行起专用入口，588行仅新增分发。对原源码进行LF/CRLF统一后，移除新增私有块和这一行分发，与基线Git对象逐字符比较，实际输出：

```text
OLD_ACTION_SOURCE=MATCH (only private block + listMine dispatch added)
DEBT_LIMIT=2500; legacy list limits/state machine/platform rules unchanged
exit=0
```

旧C常量、所有旧动作正文、list的20/100/1000上限、平台机制、2500欠款、admin＋finance终止与仅本人pending取消未修改。新增错误码 `INVALID_CURSOR` 只在新私有分支使用，不扩大旧共享CODE枚举，不通过修改一致性测试制造通过。

完整请求：

```json
{"action":"listMine","section":"history","pageSize":20,"cursor":null}
```

section必填：current=`pending/accepted`；history=`done/cancelled/terminated`。pageSize缺省20，严格整数1—50，不接受字符串、null、布尔或小数。cursor缺省/null为第一页；其余必须是非空、canonical base64url、UTF-8 JSON字符串，最多1024字节，不把空串或坏游标当第一页。

空页实际契约：

```json
{"ok":true,"data":{"schemaVersion":1,"section":"history","list":[],"hasMore":false,"nextCursor":null}}
```

错误仍为 `{ok:false,code,message}`：FORBIDDEN / INVALID_PARAM / INVALID_CURSOR / INTERNAL。每页重新用真实WX OPENID取users：role必须user，deleted不得true，is_active不得false，tenant_id必须非空字符串；无身份、无注册、三内部角色、停用、注销、无tenant均拒绝。新入口先独立分发，不继承旧tenant默认leicheng或平台跨租户权力。

请求出现 `role/openid/userId/owner/ownerOpenid/tenant/tenantId/tenant_id/scope` 任一保留字段即INVALID_PARAM，包括null或作为自有属性的undefined。真正owner及tenant仅取服务端身份；其他未授予身份的附加字段不能改变scope。

查询先在数据库限定真实 `tenant_id + user_openid + status IN(分区)`，再做 `created_at DESC, _id DESC`，仅取 `pageSize+1`；不使用skip，不先截20/1000，不全量拉回JS分页。list复用 `toPublicRequest(row,false)`，数量amount为升，公开字段和状态日志沿用原客户白名单；不返回openid、内部remarks/items/change_logs、内部欠款镜像或他人资料。

游标JSON仅 `{v:1,section,anchorId,anchorCreatedAt}`，创建时间为合法epoch整数毫秒，无openid/tenant，严格检查四个字段、版本、分区、编码、长度和时间范围。续页先在真实本人/tenant/分区下where查锚点，核其创建时间，再以“时间更小，或同时间ID更小”keyset查询。不可访问、不存在、错误分区及时间篡改统一INVALID_CURSOR；合法本人其他锚点仅改变浏览位置，不授予权限。

所有取回行（包括第pageSize+1条）检查排序时间、ID、范围及严格复合次序；数据库错误不吞成空页，原始异常和敏感查询条件不进入新入口日志。仅输出固定诊断码，不记录账号/租户/ID/游标/原始日期。

取消后刷新两区；移动后的current锚点失效。旧create返回`data.request._id`，旧详情`list({requestId})`返回`data.request`，没有另造详情协议。翻页不承诺事务快照；重复游标在数据未变时稳定，后页故障可重试原游标，客户端去重和保留前页由A接入承担。

## 3. 排序日期保护与执行限制

真实新单仍用原create的serverDate写入。官方说明serverDate是写入时转为服务端时间的标记，Date与直接存毫秒并非同一数据库存储效果；本实现据此保留锚点原数据库类型进行比较，不把游标number直接拿去比较Date，也不把未解析serverDate标记猜成Date.now。[CloudBase官方Date说明](https://github.com/TencentCloudBase/node-sdk/blob/master/docs/database/database.md#时间-date)

每页增加三个DB侧count：可信分区总数、合法Date范围数、合法number范围数。它们不拉回全体记录，也不受列表20/1000条的截断影响；用于阻止缺created_at行被有序查询隐藏后返回“完整空页”。小数毫秒及异常取回日期会在行检查时拒绝。

同一可信分区混用Date与number时返回INTERNAL、固定诊断`PARTITION_TIME_MIXED`。这是防止跨类型排序/范围比较导致漏页的保护，不是自动转换或修历史规则；纯Date分区与纯合法毫秒分区均已测试。真实是否存在混型及这种保护的验收由X核查；若需要在混型分区继续成功分页，须X另冻结归一化查询或数据修复方案，本包不静默进行全量扫描、分状态合并、改存量或降级旧20条。

count与get是多次实时查询，不是同一事务快照；并发新建/取消等可能使三个count不一致，当前按INTERNAL提示重试，不返回猜测完整结果。count成本、Date/number类型隔离、SDK ~2.6.3范围条件、多字段orderBy及IN+OR组合的真实可执行性均未被内存替身证明。官方查询操作符支持in/and/or/lt等，仅为语法参考，不是本环境云实证。[CloudBase官方查询操作符](https://docs.cloudbase.net/api-reference/server/node-sdk/database/command)

候选索引说明（仅建议，没有创建）：

| 查询 | 候选字段与核查点 |
| --- | --- |
| 首页与keyset续页 | `tenant_id ASC, user_openid ASC, status ASC, created_at DESC, _id DESC`；核IN两个/三个状态与OR两条keyset路径是否均能使用且保持全局复合排序 |
| 全分区/时间范围count | 同一scope前缀及created_at；核count准确性与成本，无列表limit |
| 可信scope锚点读取 | `_id`既有索引与tenant/user/status复合条件；必要候选`tenant_id/user_openid/_id`；以实际查询计划为准 |

需要X授权后的真实验证：至少21/45条多页、同毫秒ID边界、pageSize1/20/50、两个分区、他人/他租户/停用/迁租户、缺日期及数据库错误不回空成功；观察查询/index需求、延迟和count并发行为。若IN+OR+sort需要分状态查询合并，按计划由X以云证据冻结，不由B静默替换算法。此段只是执行限制说明，不在本报告另建活待办；状态仍归76由X维护。

## 4. 新增测试 · 实际命令、退出码与输出

命令：`node tools/local-test/run-jade-progress.js`。最终exit=0，66个独立行为case；每个参数循环内有多条断言，不把它们另外灌水为case数。初跑63 PASS/1 FAIL是B测试把旧详情`data.request`误读为`data.list`，已只修新测试断言；随后64/64通过，再增加整页末尾与1024字节边界两项，最终66/66。

局部SDK适配仅存在于新增测试进程：基于共享mock的读取快照扩展in、复合排序、Date等值、严格类型范围及调用记录；不识别命令抛错，skip抛错，写仍经共享mock并计数。serverDate在测试内固定模拟落库后Date，未改生产旧create，也未改共享mock。数量及ID集合逐项比完整预期顺序，不只检查返回页数。

最终实际输出如下：

```text
PASS R1-P01-01 本人当前tenant，两分区正确过滤
PASS R1-P01-role-staff 内部角色拒绝且平台白名单不放行
PASS R1-P01-role-finance 内部角色拒绝且平台白名单不放行
PASS R1-P01-role-admin 内部角色拒绝且平台白名单不放行
PASS R1-P01-no-tenant 无当前业务资格拒绝
PASS R1-P01-empty-tenant 无当前业务资格拒绝
PASS R1-P01-blank-tenant 无当前业务资格拒绝
PASS R1-P01-non-string-tenant 无当前业务资格拒绝
PASS R1-P01-inactive 无当前业务资格拒绝
PASS R1-P01-deleted 无当前业务资格拒绝
PASS R1-P01-unknown-role 无当前业务资格拒绝
PASS R1-P01-no-identity 无WX身份与未注册均FORBIDDEN，旧入口仍UNAUTHORIZED
PASS R1-P01-platform-user user平台标记及旧名单不扩大本action范围
PASS R1-P02-role 拒绝保留授权字段，含null/undefined
PASS R1-P02-openid 拒绝保留授权字段，含null/undefined
PASS R1-P02-userId 拒绝保留授权字段，含null/undefined
PASS R1-P02-owner 拒绝保留授权字段，含null/undefined
PASS R1-P02-ownerOpenid 拒绝保留授权字段，含null/undefined
PASS R1-P02-tenant 拒绝保留授权字段，含null/undefined
PASS R1-P02-tenantId 拒绝保留授权字段，含null/undefined
PASS R1-P02-tenant_id 拒绝保留授权字段，含null/undefined
PASS R1-P02-scope 拒绝保留授权字段，含null/undefined
PASS R1-P02-public-fields 客户白名单与状态log剔除身份/内部字段
PASS R1-P03-current 独立空页完整信封
PASS R1-P03-history 独立空页完整信封
PASS R1-P04-current-21 超默认条数/1000条完整遍历 | records=21 unique=21 pages=2 first=20 last=1 orderedIds=MATCH
PASS R1-P04-current-45 超默认条数/1000条完整遍历 | records=45 unique=45 pages=3 first=20 last=5 orderedIds=MATCH
PASS R1-P04-current-1105 超默认条数/1000条完整遍历 | records=1105 unique=1105 pages=56 first=20 last=5 orderedIds=MATCH
PASS R1-P04-history-21 超默认条数/1000条完整遍历 | records=21 unique=21 pages=2 first=20 last=1 orderedIds=MATCH
PASS R1-P04-history-45 超默认条数/1000条完整遍历 | records=45 unique=45 pages=3 first=20 last=5 orderedIds=MATCH
PASS R1-P04-history-1105 超默认条数/1000条完整遍历 | records=1105 unique=1105 pages=56 first=20 last=5 orderedIds=MATCH
PASS R1-P05-tie-1 同毫秒按_id降序稳定跨页 | sameMs=true records=111 unique=111 pages=111 first=1 last=1 orderedIds=MATCH
PASS R1-P05-tie-20 同毫秒按_id降序稳定跨页 | sameMs=true records=111 unique=111 pages=6 first=20 last=11 orderedIds=MATCH
PASS R1-P05-tie-50 同毫秒按_id降序稳定跨页 | sameMs=true records=111 unique=111 pages=3 first=50 last=11 orderedIds=MATCH
PASS R1-P05-number-date 合法毫秒分区兼容，不将毫秒锚点误构造为Date | records=45 unique=45 pages=3 first=20 last=5 orderedIds=MATCH
PASS R1-P05-default-and-replay 缺省20、cursor缺省null；重试游标结果稳定
PASS R1-P05-exact-terminal-page 整页末尾直接结束，没有多请求空尾页
PASS R1-P06-section section必填/严格枚举，无原型键
PASS R1-P06-pageSize pageSize严格整数1..50，拒绝转换和非有限值
PASS R1-P06-cursor-format 坏编码/UTF8/JSON/类型/1024字节上限
PASS R1-P06-cursor-schema 版本/section/ID/时间/额外身份字段严格校验
PASS R1-P06-cursor-max-boundary 1024字节合法游标可用，1025字节仍拒绝
PASS R1-P07-anchor-isolation 他人/他租户/旧无tenant/不存在/错误分区锚点同错误
PASS R1-P07-anchor-time 合法本人锚点仍需核对创建时间
PASS R1-P07-own-position 修改为本人其他锚点只改变浏览位置
PASS R1-P08-create-detail-cancel 沿用旧创建/详情/仅本人pending取消，两区刷新 | 旧create/updateStatus各一次写入；listMine零写入
PASS R1-P08-moved-anchor 取消使current锚点失效，要求刷新两区
PASS R1-P09-inactive 每页重新鉴权，旧游标不能绕过账号变化
PASS R1-P09-deleted 每页重新鉴权，旧游标不能绕过账号变化
PASS R1-P09-role-change 每页重新鉴权，旧游标不能绕过账号变化
PASS R1-P09-no-tenant 每页重新鉴权，旧游标不能绕过账号变化
PASS R1-P09-tenant-change 每页重新鉴权，旧游标不能绕过账号变化
PASS R1-P09-switch-owner 同tenant换账号旧游标同样不可访问
PASS R1-P10-invalid-dates 缺日期/无效Date/字符串/标记/非有限毫秒不回空成功
PASS R1-P10-hidden-bad-date 坏日期位于20/1000条之后也不作完整成功
PASS R1-P10-other-bad-date 他人/其他tenant/另分区坏日期不污染本人分区
PASS R1-P10-mixed-time-types Date/number混型不猜数据库排序、不截断成功
PASS R1-P10-bad-anchor-date 可信锚点日期损坏返回INTERNAL，时间不猜现在
PASS R1-P10-db-users-get 数据库故障INTERNAL，日志与响应无原始错误
PASS R1-P10-db-requests-count 数据库故障INTERNAL，日志与响应无原始错误
PASS R1-P10-db-requests-get 数据库故障INTERNAL，日志与响应无原始错误
PASS R1-P10-later-page-retry 后页读失败不成空末页；同游标恢复重试
PASS R1-P10-lookahead-invalid 第pageSize+1条坏日期也不生成成功游标
PASS R1-P10-order-result SDK结果顺序或信封异常不返回完整成功
PASS R1-P10-readonly-snapshot 新入口成功/失败前后三集合零写、快照不变
PASS R1-P10-old-list 旧list仍20条及原信封，不偷换为分页新协议
JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
```

分组case数：P01=13，P02=10，P03=2，P04=6，P05=6，P06=5，P07=3，P08=2，P09=6，P10=13，总66。两区45条均为20/20/5；1105条均56页、末页5，orderedIds和unique集合全量匹配。pageSize1/20/50同毫秒排序、整页末尾无空尾页、1024字节边界均有独立断言。

## 5. 旧十套件与双解释器自检

最终命令，工作目录均 `C:/Users/180423/WeChatProjects/miniprogram-7`：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node --check cloudfunctions/oilRequest/index.js
node --check tools/local-test/run-jade-progress.js
git diff --check
```

两个语法检查及git diff --check均exit=0；Git仅有LF/CRLF提示，无空白错误。GitHEAD未改变。双解释器最终均exit=0，实际关键输出（两者相同）：

```text
[PASS] checked 61 files, 0 failed
[PASS] checked 45 files, 0 invalid
[PASS] all 16 pages have .js and .wxml
[PASS] all 107 referenced docs exist
[PASS] checked 9 functions, all have index.js + exports.main + package.json
[WARN] classes with no style rule: top-nav.wxml:jade--
[PASS] privilege/boundary: PASS=40  FAIL=0  DEFECT=1  (total 41)
[PASS] features: FEATURE PASS=25  FAIL=0  (total 25)
[PASS] pages: PAGE PASS=152  FAIL=0  (total 152)
[PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
[PASS] requests: PASS=61  FAIL=0  DEFECT=0  (total 61)
[PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
[PASS] round-13 ledger: FEATURE PASS=43  FAIL=0  (total 43)
[PASS] round-13 session state: PAGE PASS=12  FAIL=0  (total 12)
[PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
[PASS] config/cloud contracts: PASS=26  FAIL=0  UNKNOWN=0  (total 26)
[PASS] checked 24 wxml files, all tags balanced
[PASS] checked 26 wxss files, braces balanced
[PASS] checked 31 component references, all files present
[PASS] checked 41 front-end call actions, every one is implemented
[WARN] implemented but never called by a page (dead feature?): agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, oilRequest|listMine, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore
[PASS] checked 24 image files, all follow the naming rule
FAIL=0  WARN=2
RESULT: offline checks passed
Still NOT verified: DevTools compile, cloud deploy, real device,
and the docs/50 cases that need a live cloud environment.
```

同日还单独执行以下八套件，全部实际exit=0：

| 命令 | 实际摘要 |
| --- | --- |
| `node tools/local-test/run-cases.js` | PASS=40 FAIL=0 DEFECT=1 (total 41) |
| `node tools/local-test/run-features.js` | FEATURE PASS=25 FAIL=0 (total 25) |
| `node tools/local-test/run-services.js` | PASS=11 FAIL=0 DEFECT=0 (total 11) |
| `node tools/local-test/run-requests.js` | PASS=61 FAIL=0 DEFECT=0 (total 61) |
| `node tools/local-test/run-records.js` | PASS=41 FAIL=0 DEFECT=0 (total 41) |
| `node tools/local-test/run-ledger.js` | FEATURE PASS=43 FAIL=0 (total 43) |
| `node tools/local-test/run-probe.js` | PASS=7 FAIL=0 DEFECT=0 (total 7) |
| `node tools/local-test/run-consistency.js` | PASS=26 FAIL=0 UNKNOWN=0 (total 26) |

旧覆盖总数保持419，不将已知DEFECT算新增失败。新增66项在selfcheck现有十套件之外单独执行，没有擅自修改runner列表。

WARN说明：

- `oilRequest|listMine` 已实现但尚无A02真实接入，新映射与现有未消费动作合并为同一条WARN；符合本包阶段，不删检查或改前端消警。
- `top-nav.wxml:jade--` 出现在同期前端动态类名检查，归A/X核对；B未改该文件或selfcheck，不自行认定已修复或误报。

期间真实失败同样保留：首轮双解释器在前端修改中得到pages134 PASS/18 FAIL，session在`run-session.js:35`读null时报错；Windows PowerShell因此exit1中止，pwsh执行到末尾FAIL=2/WARN=1、exit1。B没有修改这些文件。为了定位回归影响，用`node -e`的只读fs/Module加载钩子从固定基线Git对象加载前端，逐份SHA256确认与start-baseline匹配；保留当前B云函数，无落盘、无覆盖或checkout：

```text
PAGE PASS=152  FAIL=0  (total 152)
FROZEN_FRONTEND_HASH_MATCH=95; B oilRequest=current; NO_FILES_WRITTEN
exit=0
PAGE PASS=12  FAIL=0  (total 12)
FROZEN_SESSION_HASH_MATCH=1; NO_FILES_WRITTEN
exit=0
```

上述隔离结果只用于诊断，不冒充工作树G2通过。随后其他线对授权前端测试作适配，当前工作树页面独立重跑exit0/PASS152，最终双解释器十套件真实恢复419/FAIL0。最终该次自检所见 `run-pages.js` SHA256=`b8809107b47116dd5939a086eee2461d4bee4495cb8b4f79859f6dde7353d932`，`run-session.js` SHA256=`a9321276fcd7a95cfd3fcccc30745136e1b74705d65d014b0cf1bb082b582c57`；这两项不是B产出。其他线持续修改意味着X验收时应重新采集候选hash和全树检查，不能把开工140/140称为交付全树140/140。

## 6. 分层状态与交回

| 层级 | 本次证据 |
| --- | --- |
| B实现 | 三白名单文件落盘；旧动作源码不变；66项新行为测试通过 |
| 本地全树回归 | 最终双解释器exit0/FAIL0/WARN2；418 PASS＋1旧DEFECT；仅所检查时点 |
| Git提交 | 未提交；HEAD未改变 |
| 云部署/下载MATCH | 未部署、未下载，不能称MATCH；后续部署范围仅oilRequest/index.js＋原package.json |
| 真实DB查询/索引 | 未验证，未创建集合/索引；混型、count成本及并发需X核查 |
| A02真实前端接入 | B未做；仍须X验收后由A接入 |
| 微信编译/模拟器/preview | B本包未执行 |
| C独立审查 | 本包无独立审查；B自测不等于C |
| Android/iPhone真机 | 未采集设备、系统及微信版本，不写通过 |

交回格式：

做了什么：新增本人current/history只读keyset分页、严格身份/tenant/游标/日期保护；66项自测通过，原419覆盖保留。

产出文件路径：本报告§1的三个绝对路径及字节数；源码与测试hash可复核，未打包混入其他线产出。

待确认：X复核两条WARN、日期存储/混型保护、实际组合查询与候选索引；云/微信/独立C/真机仍未验证。

下一步：交X验收、冻结实现候选并按授权安排后续真实验证和A02；B到此停止，不自动继续其他包。

---

# JADE-02-B02（B · 财务服务端收口：角色投影）

日期：2026-10-06。角色：B，仅后端及独立后端测试。规格：JADE-1.1。任务书 `tasks/round-jade-02-b.md`。
基线：任务书 §1 写 `c4e0dc39e36520ba67be948303e5b5f97717ca22`；实跑 HEAD=`781d6b4`（A03-R1…R5 已收口）。
开工依据：docs/76 第 16 行（X-V6）已发布“缺字段兼容通过、B02 解锁”；先按 COORD-03 复述、未部署、未连真云。

## 1. 实现内容（白名单三文件）

| 文件 | 改动 | 交付 bytes / SHA256 |
| --- | --- | --- |
| `cloudfunctions/ledgerList/index.js` | overview/annualOverview 服务端角色投影 | 31619 / `9FB1DDF3EEA70F46F7AF894DF8C23E90A298433BE761297E8DEA3B4CCD27714C` |
| `cloudfunctions/userList/index.js` | summary 服务端角色投影 | 38080 / `35F588828216335B504ECDD6B04245749D460CDE7EEDB61BF94608751E9663AF` |
| `tools/local-test/run-jade-finance.js` | 新增独立投影/权限套件（复用未改动的 mock-cloud.js，不并入 selfcheck 十套件） | 19848 / `04BFAC2DB59197AD935EBA2A82E796328E8EE5A4B3C5AEA2F4966420F2B8B005` |

基线核对：`git diff --stat c4e0dc39 781d6b4 -- cloudfunctions/ledgerList/index.js cloudfunctions/userList/index.js tasks/delivery-jade-01-b.md tools/local-test/mock-cloud.js` **输出为空**（本白名单代码零差异，差异只在 A03 的 4 个前端 runner）。共享 mock 未改：`mock-cloud.js` 14467 B / `3A3779B005A3482D90706C186EA50B1218574FB3068BF449706A44F2BBD83934`。

投影契约（DEV-06，单位仍为“元”）：

- finance/overview → 仅 `month/income/expense/balance/pendingCount`，无 `ranking/rankBy`；
- finance/annualOverview → 仅 `year/income/expense/balance`，无 `months/categoryBreakdown`；
- finance/summary → 仅 `totalDebt/periodPaid/pendingRequests`，无 `totalUsers/activeUsers/staffCount/customerCount/totalOilRecords`；
- admin 过渡期旧字段原样保留；`rankBy` 对 finance 忽略且不返回排行；伪造 `role/tenant/rankBy` 不改变结果；
- `list/detail/pendingRecords` 形状与分页/软删过滤不变；`confirmRecord` 仍仅 admin，`pendingRecords` 仍 finance 只读。

## 2. 原始输出（本地离线）

```text
node tools/local-test/run-jade-finance.js
JADE-FINANCE PASS=11  FAIL=0  (total 11)   exit=0

  FJ-01 finance/overview 只回对账标量（无 ranking/rankBy）[P-04]      PASS
  FJ-02 finance/annualOverview 只回年度标量（无 months/categoryBreakdown）[P-04]  PASS
  FJ-03 finance/summary 只回账面三项（无人数/员工/记录数汇总）[P-04]   PASS
  FJ-04 finance 伪造 role/tenant/rankBy 不改变投影、不串租户 [P-02/P-04]  PASS
  FJ-05 admin/overview 旧字段过渡兼容（rankBy/ranking 原样保留）       PASS
  FJ-06 admin/annualOverview 旧字段过渡兼容（12 月＋构成）             PASS
  FJ-07 admin/summary 旧汇总字段过渡兼容（人数/员工/记录数保留）       PASS
  FJ-08 staff/user 直接调用既有拒绝不变 [P-01]                        PASS
  FJ-09 停用 finance 仍被拒绝 [P-03]                                  PASS
  FJ-10 finance/pendingRecords 只读且无分析字段；confirmRecord 仍拒绝 [P-05/F-08]  PASS
  FJ-11 finance/list、detail 保持租户业务数据、分页与软删过滤          PASS

node tools/local-test/run-cases.js     → PASS=40  FAIL=0  DEFECT=1 (total 41)  exit=0
node tools/local-test/run-features.js  → FEATURE PASS=25  FAIL=0 (total 25)    exit=0
node tools/local-test/run-ledger.js    → FEATURE PASS=36  FAIL=7 (total 43)    exit=1
  FAIL：L-04 / L-05 / L-20 / L-29 / L-30 / L-41 / L-42（原因见 §3）
powershell selfcheck → 12 项中 11 项 PASS；唯一 FAIL＝第 9 项“round-13 ledger suite reported FAIL: FEATURE PASS=36 FAIL=7”；
pwsh selfcheck       → 同上（两解释器均 FAIL=1 WARN=1、exit=1；其余 11 个自检项全绿，含 pages 174/0、requests 61/0、records 41/0）
git diff --check → exit=0
```

## 3. 冲突 JADE-02-B02-CONFLICT-01（需 X 裁定；B 未越权改）

- 文件/行号：`tools/local-test/run-ledger.js` L-04(:148)、L-05(:159)、L-20(:349)、L-29(:520)、L-30(:536)、L-41(:868)、L-42(:891)。
- 观察事实：这 7 条默认身份是 **finance**，断言 B02 按 DEV-06 移除的分析字段——排行（L-04/L-05/L-20/L-41/L-42）与年报 `months/categoryBreakdown`（L-29/L-30）。实测输出：`[]`、`checker threw: Cannot read properties of undefined (reading '0')`、`top=balance,expense,income,year`、`排行=`（空）等。
- 冲突：任务书 §8 要求 `run-ledger.js` 0 失败且 selfcheck exit0，但 §4 白名单未含该文件（B 不得改）；**行为变更与旧断言在当前白名单内不可同时满足**。
- 已排除：`run-cases.js`/`run-features.js` 的 finance 相关断言（A-24 finance summary 可读、F-13 admin 汇总）实测全绿，不受投影影响；两个云函数与报告在 `c4e0dc39→781d6b4` 间零差异，红点不是基线漂移。
- 建议（最小、原 ID 全保留、总数 43 不减）：白名单增列 `tools/local-test/run-ledger.js`，把 7 条切到 `actor: ADMIN`（L-20 的 seed 与 annualSeed 各补一个 admin 用户），继续覆盖“admin 旧端兼容”；finance 负例已由新套件 FJ-01/FJ-02/FJ-03/FJ-04/FJ-11 承接。未获批准前未动该文件。
- 需要 X 决定：是否增列白名单并按上述最小改法同步；若不同意为，请给出替代口径（例如改为在本包运行结果中登记 7 条为“预期变更”）。

## 4. 分层状态与交回

| 层级 | 本次证据 |
| --- | --- |
| B 实现 | 两云函数投影落盘、新套件 11/0；源码 hash 见 §1 |
| 本地回归 | run-cases / run-features 0 失败；run-ledger 7 红＝§3 冲突；selfcheck 其余 11 项全绿 |
| Git 提交 | 未提交；HEAD 未改变 |
| 云部署/回读 MATCH | 未部署、未下载（任务书边界；部署与回读由 X 另行授权） |
| 真云/索引 | 未验证 |
| 微信编译/模拟器 | B 本包未执行 |
| C 独立审查 | 无（B 自测不等于 C） |
| Android/iPhone 真机 | 未采集 |

交回格式：

做了什么：按 DEV-06 完成 ledgerList/userList 服务端角色投影＋11 项独立投影/权限用例；run-cases/run-features 绿，run-ledger 7 条旧 finance 分析断言待 X 白名单裁定。

产出文件路径：见 §1 三文件（绝对路径在项目根 `C:/Users/180423/WeChatProjects/miniprogram-7/` 下）；命令与完整输出见 §2/§3，本段为交付报告追加。

待确认：JADE-02-B02-CONFLICT-01（是否增列 run-ledger.js 并切 7 条到 admin）；部署/回读/真云/滚动发布授权仍由 X 掌握。

下一步：交 X 复验并裁定冲突；B 停止，不部署、不继续下一包。

---

# JADE-02-B2（B · staff「预约」筛选＋三统计卡全量计数）

日期：2026-10-06。角色：B，仅后端及独立后端测试。任务书 `tasks/round-jade-02-b2.md`；规格 JADE-1.0。
基线：任务书写 `d29e6c1`；X 回执确认按实测 `6177765`（＝任务书提交本身，源码零差异）执行；开工时 HEAD=`e1da218`（X 回执提交：docs/76/77＋任务书三文件，代码零差异）。先复述、X 核对通过后开工；**未部署、未连真云**。

## 1. 实现内容（白名单两文件）

| 文件 | 改动 | 交付 bytes / SHA256 |
| --- | --- | --- |
| `cloudfunctions/oilRequest/index.js` | `list` 增派生视图 `booked`；新增只读 `action='stats'` | 59629 / `8434CE79AECFD576D8E190E45D5A48A690AAE0526A43E44659338F3BF193803E` |
| `tools/local-test/run-requests.js` | 新增 Q-62…Q-67；原 61 ID 逐字不动 | 64255 / `7B9F64F93906B9FC50CED49C3765558F21891CED94144794B3C6873AAA2A956D` |

共享 `mock-cloud.js` / `mock-wx.js` 未改（`git status` 仅上述两文件＋既有三个未跟踪产物目录）。

关键设计（X 复核确认）：

- `C.BOOKED_VIEW = 'booked'` 为独立常量，**不并入 `C.STATUS_VIEW`** —— K-16 对 `config.STATUS_VIEW` 与 oilRequest `STATUS_VIEW` 全等比较，`utils/config.js` 不在本包白名单；A 接线需要时由 X 同包改两处 + K-16 描述。
- `bookedConditions()` 单一定义：list 的 booked 视图与 `stats.booked` 共用，防口径漂移。条件＝`expect_at: _.gt('')`（真云 $gt 同型比较：空串 false、**缺失字段不命中**；`_.neq('')` 会把缺失当命中，故不用）＋ `_.or([{status:pending},{status:accepted}])`（mock 未实现 `_.in`，or 已被关键词搜索覆盖）。
- `stats`：`canHandleOrders` 门（staff/finance/admin 且未停用）；租户纪律与 list 一致（平台超管名单默认空＝严格本租户）；四键全量、**不叠加** from/to/keyword/alertOnly；只读、无 PII、失败走既有错误码。

## 2. 前端口径 → 服务端实现对照表

| 前端（`pages/staff/requests/requests.js`） | 服务端（`oilRequest`） | 结果 |
| --- | --- | --- |
| `booked`：`!!item.expect_at`（statsOf；仅对已加载列表、整页取完才可靠） | `expect_at: _.gt('')`＝有值；空串/缺失均不命中 | 三态一致：**有值入；`''` 出；缺失出** |
| staff 所见＝pending/accepted（`oilRequest` staff 内存过滤） | 叠加 `status ∈ {pending, accepted}` | staff 列表与 `stats.booked` 同口径 |
| `statsOf`：staff→pending/accepted/booked；finance·admin→pending/accepted/pendingConfirm | `stats` 四键同构全量返回 | 前端按角色取三 |
| pendingConfirm：`status===done && confirmed===false` | `{status:done, confirmed:false}` count | 一致（缺 confirmed 不算待确认） |
| R3 §6.3-3：筛选期间保持上一次“全量可靠”数字 | 服务端不缓存、不受筛选参数影响 | 展示归前端负责 |

## 3. 原始输出（本地离线）

```text
node tools/local-test/run-requests.js → PASS=67  FAIL=0  DEFECT=0  (total 67)   exit=0
  原 Q-01…Q-61 全部在位（逐条 PASS）；新增六条实际输出：
  Q-62  B2-D1：booked 三态 -> staff=[bk-pending,bk-accepted] admin=[bk-pending,bk-accepted]（空串/缺失/终态均出）
  Q-63  B2-D1：booked 与时间/关键词/alertOnly 叠加 -> 时间=[bk-b,bk-a] 关键词=[bk-b] 欠款·未完成=[bk-b,bk-a,bk-d]
  Q-64  B2-D1：非法 status -> INVALID_PARAM
  Q-65  B2-D2：stats 四键 -> staff={"pending":2,"accepted":1,"booked":2,"pendingConfirm":2} finance=同 admin=同 空库={"pending":0,"accepted":0,"booked":0,"pendingConfirm":0}
  Q-66  B2-D2：拒绝矩阵 -> FORBIDDEN,FORBIDDEN,FORBIDDEN,FORBIDDEN,UNAUTHORIZED
  Q-67  B2-D2：租户隔离且不改变 list -> list=[t-p,t-d→t-p,t-d] stats={"pending":1,"accepted":0,"booked":1,"pendingConfirm":1}

node tools/local-test/run-cases.js    → PASS=40  FAIL=0  DEFECT=1  (total 41)   exit=0
node tools/local-test/run-features.js → FEATURE PASS=25  FAIL=0  (total 25)    exit=0
node tools/local-test/run-pages.js    → PAGE PASS=174  FAIL=0  (total 174)     exit=0
git diff --check → exit=0

powershell selfcheck → FAIL=0  WARN=1，requests 67/0，exit=0
pwsh selfcheck       → FAIL=0  WARN=1，requests 67/0，exit=0
第 11 项 WARN 明细按预告新增 oilRequest|stats（A 接线前无页面调用；仍为 1 条聚合 WARN）
```

## 4. 分层状态与交回

| 层级 | 本次证据 |
| --- | --- |
| B 实现 | `booked` 视图＋`stats` 四键落盘；runner 67/0 |
| 本地回归 | run-cases / run-features / run-pages / 双解释器 selfcheck 全绿（WARN=1） |
| Git 提交 | 未提交；HEAD 未改变 |
| 云部署/回读 MATCH | 未部署、未下载（任务书边界；X 过闸后按授权另行） |
| 真云 smoke | 未执行 |
| C 独立审查 | 无（B 自测不等于 C） |
| 微信编译/模拟器/真机 | 未执行 |

交回格式：

做了什么：按 X 核定口径完成 `oilRequest.list` 的 `booked` 派生视图＋只读 `stats` 四键全量计数；`run-requests` 67/0（原 61 ID 全保留），其余套件与双解释器自检全绿，未部署。

产出文件路径：见 §1 两文件（绝对路径在项目根 `C:/Users/180423/WeChatProjects/miniprogram-7/` 下）；命令与输出见 §3；本段为交付报告追加。

待确认：无阻塞；请 X 过闸（离线复跑＋booked 三态负例复现），部署/回读/真云 smoke 另行授权。

下一步：交 X 复验；B 停止，不部署、不继续下一包。

---

# JADE-03-B01（B · statistics 云函数：DEV-05 契约版本1 四 action）

日期：2026-10-07。角色：B，仅后端及独立后端测试。任务书 `tasks/round-jade-03-b.md`（§11 回执：复述通过、可开工）；规格 JADE-1.0（DEV-04/05/09/10.1/10.2）。
基线：任务书写 `69c1a93`；X 回执更正为实测 `6907352f1590968955e32b5211ce3a75031e6a26`（差异仅 docs/76、docs/77、任务书三文件，代码零差异）；开工时 HEAD=`198c70e`（X 回执提交，同样只动文档）。**未部署、未建集合、未改索引、未提交。**

## 1. 实现内容（白名单四文件）

| 文件 | 说明 | bytes / SHA256 |
| --- | --- | --- |
| `cloudfunctions/statistics/index.js` | **新增**：四 action、新信封、admin 门、完整扫描、快照游标 | 28874 / `6B4C57C88C733EEDB76678DF0F4CB84DA4C6A05B1D3C6F0FA31C1CF5095B322F` |
| `cloudfunctions/statistics/package.json` | **新增**：`wx-server-sdk ~2.6.3`（与既有云函数同格式） | 222 / `195117DDF488E406AE29C7343CC92D2E96205715175E9174D37B469470FEABFA` |
| `tools/local-test/run-jade-statistics.js` | **新增**：S-01…S-12＋SB-01…SB-10＋P-01…P-03 共 25 例 | 48157 / `22438F6A891FA81962B1F7C445C2120484E2AFCC01F61772F540CCAD33B9F47B` |
| `tasks/delivery-jade-01-b.md` | 本段追加；原 34292 B 前缀逐字节不变（guard=`7260604F…`） | 见下方实测 |

关键实现点（任务书 §6/§11）：

- **信封**：成功 `{code:0,message:'ok',data}`；失败 `{code:'<字符串码>',message,data:null}`；只用 DEV-05 八码；旧云函数零改动。
- **鉴权**：有效 admin ＝ `role==='admin'` ∧ `is_active!==false` ∧ `deleted!==true` ∧ `tenant_id` 非空字符串；`platform_admin` 不豁免、不放宽租户；所有读严格本租户；跨租户/不存在同一个 `NOT_FOUND`；日志只打固定诊断码。
- **源筛选（§6-D1/§11-Q2）**：查询即限 `tenant_id`＋`deleted!==true`＋`confirmed!==false`，JS 内再显式跳过 `confirmed===false`；三条候选（`request_id` 非空 ∨ `operator_openid` 非空 ∨ paid/debt 任一项>0）；自用记录排除；金额/体积「存在（非 undefined/null）却不可解析」→ `DATA_INCONSISTENT`，缺失按 0。
- **金额与体积**：元→分走字符串定点（`^\d+(\.\d{1,2})?$`，禁浮点乘 100）；体积 1/100 升整数、输出 `milli/100`；汇总全安全整数。
- **完整扫描（§6-F）**：显式 `skip/limit`（单页 100），跨集合累计总预算 `MAX_SCAN_ROWS=5000`，超预算 → `AGGREGATION_INCOMPLETE`（不返回部分值）；**完全不用 aggregate**。
- **排行（§6-E）**：`consumptionCents DESC`＋内部身份 ASC；`snapshotVersion=sha256(排序后「身份|消费分|笔数|volumeMilli」\n 连接)`；游标＝`base64url({v:1,tenant,periodType,period,sort,offset,snapshotVersion})`，每次重算比对，任何不符 → `CURSOR_EXPIRED` 且不返回行；默认 5 归前端折叠。
- **补钉三条**：ledger 侧 `confirmed===true`（与 oil_records 的 `!==false` 不同）；`pendingCount` 取 `requests`（done∧confirmed===false，不按期间、严格本租户）；零 `aggregate`。
- A05 前瞻：`customerDetail` 写了**显式 `action === 'customerDetail'` 分支**（不是兜底），否则 selfcheck 第 11 项识别不到该 action，A05 接线后会误报「调了未实现的 action」。

**已知限制（X 已登记，非缺陷）**：某租户 `oil_records` 超过 5000 行时，统计页稳定返回 `AGGREGATION_INCOMPLETE`；预聚合与重建校验按 DEV-04 §4.4 排后续轮次单独出任务书。

## 2. 「DEV-04/05 条款 → 实现位置 → 用例」对照表

| 条款 | 实现位置（`cloudfunctions/statistics/index.js`） | 用例 |
| --- | --- | --- |
| §6-D1 三条候选分支 | `readOilRecords`：`isOrder`（request_id/operator_openid/金额>0） | S-03（纯欠款）、S-06（自用排除） |
| §4.2 自用记录排除 | 同上 `if (!isOrder) continue` | S-06 |
| §6-D2 消费＝Σ(paid+debt)、按 recorded_at 归期 | `readOilRecords`＋`bucketIndexFor` | S-01/S-03/S-04/S-05 |
| §4.2 旧 `confirmed` 缺省＝已确认 | 查询 `confirmed:_.neq(false)` | S-06 |
| §6-D3 元→分字符串定点 | `moneyCents` | S-01/S-11/SB-08 |
| §11-Q2 待确认整行跳过、缺失≠畸形、存在即校验 | `readOilRecords` 的跳过与校验顺序 | SB-08 |
| §6-D4 人数三定义 | `customerView`（registered/new/consuming 各自计算） | S-04/S-10/SB-04 |
| §6-D5 收入三项/支出分类/pendingCount | `moneyView`＋`countPendingRequests`（requests） | S-01/S-12 |
| §6-D6 `currentDebtCents` | `detailView`（`debtByIdentity − debt_settled_total`，下限 0） | S-02/SB-01 |
| §6-D7 体积 milli/100 | `volumeMilli`＋各 view | S-06/S-08/SB-08 |
| §6-C 上海时区/桶/未来 null | `parsePeriod`／`bucketState` | S-07/S-11 |
| §6-E 排序/版本/游标 | `buildRankingRows`／`snapshotVersionOf`／`decodeCursor` | S-09/SB-05/SB-06 |
| §6-F 完整扫描与上限 | `scanRows`（`MAX_SCAN_ROWS=5000`） | S-08（1001 条）/SB-09（250、5000、5001） |
| §6-B 鉴权（含 platform_admin 不豁免） | `isEffectiveAdmin`＋入口 | P-01/P-02/P-03、SB-07 |
| §6-A 信封与码表 | `ok`/`fail`＋catch 映射 | SB-01/SB-02/SB-07/SB-09 |
| §6-H 只读性 | 全部读路径零写入 | SB-10 |

## 3. 原始输出（本地离线）

```text
node tools/local-test/run-jade-statistics.js → JADE-STATISTICS PASS=25  FAIL=0  (total 25)  exit=0
  逐例要点：S-01 消费700/收入500→700；S-02 同名两行2人详情各300/200；
  S-03 纯欠款消费700收入0；S-04 月1≠日桶和2；S-05 确认前后0→40000、10月0；
  S-06 排除false/软删/自用50L、保留旧缺confirmed=300；S-07 过去0/未来null/当前partial；
  S-08 1001条完整（100100分/1001笔/1001L）；S-09 第二页→详情→返回版本一致；
  S-10 在册2新增1消费60000消耗3（迁出/注销=历史客户）；S-11 上海边界＋Date/毫秒/字符串混型；
  S-12 收入170000支出10000待确认1、重复游标一致、改排行后 CURSOR_EXPIRED；
  SB-01 空库四 action 全0/空（空版本=e3b0c44…b855）；SB-02/03 非法期间与保留字段全 INVALID_ARGUMENT；
  SB-04 月1≠日桶和2；SB-05 v1==v2、改排行变、加无消费注册不变；
  SB-06 garbage/wrongShape/badPeriod/badTenant/offsetHigh|Negative|Fraction/badVersion 全 CURSOR_EXPIRED 且 data=null，合法第二页 rank2、末页空；
  SB-07 跨租户/不存在/注销统一 NOT_FOUND；SB-08 五类畸形金额全 DATA_INCONSISTENT、缺失字段 code0/消费0/笔数1、amount 负值|NaN 拒；
  SB-09 250条完整、5000条收入500000、5001条 AGGREGATION_INCOMPLETE(data=null)；
  SB-10 四 action＋失败路径前后 users/oil_records/ledger_entries/requests 逐字节不变；
  P-01 user/staff/finance 12 次全 FORBIDDEN；P-02 伪造 INVALID_ARGUMENT、跨租户/不存在同 NOT_FOUND；
  P-03 停用/注销/无租户/未注册 admin 全 FORBIDDEN。

node tools/local-test/run-cases.js    → PASS=40  FAIL=0  DEFECT=1 (total 41)   exit=0
node tools/local-test/run-features.js → FEATURE PASS=25  FAIL=0 (total 25)    exit=0
node tools/local-test/run-pages.js    → PAGE PASS=179  FAIL=0 (total 179)     exit=0
node tools/local-test/run-requests.js → PASS=67  FAIL=0 (total 67)            exit=0
node tools/local-test/run-jade-user.js→ JADE USER PASS=107 FAIL=0 (total 107) exit=0
node tools/local-test/run-ledger.js   → FEATURE PASS=43  FAIL=0 (total 43)    exit=0
node tools/local-test/run-jade-finance.js → JADE-FINANCE PASS=11 FAIL=0 (total 11) exit=0
git diff --check → exit=0

powershell selfcheck → FAIL=0  WARN=1，exit=0
pwsh selfcheck       → FAIL=0  WARN=1，exit=0
第 11 项 WARN 明细按预告新增 statistics|moneyOverview / customerOverview / customerRanking / customerDetail
（四个 action 均已实现、A05 接线前无页面调用；仍为 1 条聚合 WARN，不算缺陷）
```

## 4. 分层状态与交回

| 层级 | 本次证据 |
| --- | --- |
| B 实现 | 四 action＋信封＋鉴权＋完整扫描＋快照游标落盘；独立套件 25/0 |
| 本地回归 | 既有七套件无回退；双解释器 selfcheck FAIL=0/WARN=1；diff-check=0 |
| Git 提交 | 未提交；工作区仅本包三个新文件（未跟踪）＋既有三个产物目录 |
| 云部署/回读 MATCH | 未部署、未下载（任务书边界；X 授权后另行） |
| 真云 smoke/索引 | 未执行、未建集合、未改索引 |
| C 独立审查 | 无（B 自测不等于 C） |
| 微信编译/模拟器/真机 | 未执行 |

交回格式：

做了什么：按 DEV-05 契约版本1 新建 `statistics` 云函数（四个只读 action）＋ 25 例独立用例全绿；双解释器 selfcheck FAIL=0/WARN=1（第 11 项按预告收录四个 statistics WARN）；未部署、未建集合、未改索引、未提交。

产出文件路径：见 §1 三新文件（绝对路径在项目根 `C:/Users/180423/WeChatProjects/miniprogram-7/` 下）＋本报告追加段；字节数/SHA256 见 §1。

待确认：无阻塞；请 X 过闸（离线复跑＋越权/保留字段/跨租户/坏金额/游标伪造/只读性反例复现）；部署/索引/真云 smoke 按授权另行。

下一步：交 X 复验；B 停止，不部署、不继续下一包（不自行接 A05）。

---

# JADE-03-B01-R1（B · 退修：R-J03-B01-01 必须改 + R-J03-B01-02 建议改）

日期：2026-10-07。依据：X 复验 `7839354`（1 必须改＋1 建议改；证据＝X 独立夹具 `tmp/jade-03-b01-x-verify/x-verify-statistics.js` 与 docs/80 附录）。本段为报告追加，前 43655 B 前缀逐字节不变（guard=`E4D5222F…` ✔）。

## 1. 修改内容

**R-J03-B01-01【必须改】`currentDebtCents` 分/元混用 —— 已修**

- 原实现：`oil.debtByIdentity[identity]`（累计已是**分**）减 `Number(target.debt_settled_total)`（users 字段是**元**）→ 结清额被当作分。
- 修法（`cloudfunctions/statistics/index.js` `detailView`）：`settledCents = moneyCents(target.debt_settled_total, 'SETTLED')`（§6-D3 字符串定点）→ `currentDebtCents = Math.max(0, ΣdebtCents − settledCents)`；settled 缺失（undefined/null）仍按 0，畸形值按既定规则 `DATA_INCONSISTENT`。
- 回归用例 `SB-11`：欠 300 元 − 结清 100 元 → **20000 分**（修前为 29900）；欠 50 元 − 结清 80 元 → 下限 0。

**R-J03-B01-02【建议改】`scanRows` 跨页无稳定排序 —— 同包已修**

- `scanRows` 查询改为 `.where(...).orderBy('_id', 'asc').skip(offset).limit(C.SCAN_PAGE)`，与 `ledgerList.fetchAll` 的稳定翻页先例一致；跨页期间集合变化时避免重复/漏读。
- 回归用例 `SB-12`：250 条**金额各不相同**（1..250 元）跨 3 页扫描，总额必须恰为 **3137500 分**、笔数 250 —— 任何跨页重复或漏读都会改变总额或笔数。

## 2. 新指纹（退修后）

| 文件 | bytes / SHA256 |
| --- | --- |
| `cloudfunctions/statistics/index.js` | 29191 / `26AB1A6B7DA7D51EAAAA74D36615A8BDD84E54D57DD071840BB72C1EADE14C5D` |
| `cloudfunctions/statistics/package.json` | 222 / `195117DDF488E406AE29C7343CC92D2E96205715175E9174D37B469470FEABFA`（未改） |
| `tools/local-test/run-jade-statistics.js` | 50614 / `CC0D64152DA4D17C79704F38B2A3E0F9A064A6295C7166434C5A31B798FBAD1D` |
| `tasks/delivery-jade-01-b.md` | 本段追加；原 43655 B 前缀 `E4D5222F…` 逐字节保持 |

## 3. 原始输出（退修后全量复跑）

```text
node tools/local-test/run-jade-statistics.js → JADE-STATISTICS PASS=27  FAIL=0  (total 27)  exit=0
  原 25 例逐条保留全绿；新增：
  SB-11 currentDebtCents 单位对齐：A(300−100元)=20000 B(50−80元,下限0)=0 → PASS
  SB-12 分页不重不漏：250 条不同金额 → 笔数=250 总额=3137500 排行=250/3137500 → PASS

run-cases.js        EXIT=0 :: PASS=40  FAIL=0  DEFECT=1  (total 41)
run-features.js     EXIT=0 :: FEATURE PASS=25  FAIL=0  (total 25)
run-requests.js     EXIT=0 :: PASS=67  FAIL=0  DEFECT=0  (total 67)
run-pages.js        EXIT=0 :: PAGE PASS=179  FAIL=0  (total 179)
run-jade-user.js    EXIT=0 :: JADE USER PASS=107 FAIL=0  (total 107)
run-ledger.js       EXIT=0 :: FEATURE PASS=43  FAIL=0  (total 43)
run-jade-finance.js EXIT=0 :: JADE-FINANCE PASS=11 FAIL=0  (total 11)
git diff --check → exit=0

powershell selfcheck → FAIL=0  WARN=1，exit=0
pwsh selfcheck       → FAIL=0  WARN=1，exit=0
```

## 4. 交回（四行）

做了什么：按 X 复验意见完成两项退修——`currentDebtCents` 分/元单位对齐（§6-D3 定点转换）＋`scanRows` 加 `_id` 升序稳定翻页；新增 SB-11/SB-12 回归用例；套件 27/27，全套件与双解释器 selfcheck 全绿；未部署、未建集合、未改索引、未提交。

产出文件路径：见 §2 四文件（绝对路径在项目根 `C:/Users/180423/WeChatProjects/miniprogram-7/` 下）。

待确认：无阻塞；请 X 复跑同一命令集（含 X 的独立夹具）确认全绿后冻结；部署/索引/真云 smoke 按授权另行。

下一步：交 X 复验；B 停止，不部署、不继续下一包（不自行接 A05）。
