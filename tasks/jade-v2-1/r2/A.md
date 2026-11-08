# R2-A · 员工、菜单、登录、订单与金额图前端

> **当前冻结 R2-A-TEST-RECEIVE-20261016**：§11单文件修订已交回并经X独立复跑接收，正式201/0、七套160/0、双PS EXIT0/FAIL0/WARN2；只关闭本地修订，不是整包验收。A所有源码/测试现冻结（含run-pages.js），没有继续修改或新回执任务；下一步由需求方交独立C做R2-C-I。下方“当前定向修订/允许实施”仅此前阶段，不能据此继续写。见[X接收](../../../output/jade-v2-1/R2/X/A-test-receive-20261016/report.md)及[候选](../../../output/jade-v2-1/R2/X/A-test-receive-20261016/candidate.json)。

> **当前定向修订 R2-AB-TRIAGE-20261016**：X已核实现交回；按§11立即修订 `tools/local-test/run-pages.js`，无需再交同一开工回执。新增准确1路径，所有权63、累计授权39；本阶段实际写集仅该测试文件，原38路径冻结。不得改共享mock或生产代码。完成后交X复验；原2026-10-15实施放行为上一阶段。

## 1. 身份、版本、基线

A，完整前端；规格JADE-V2.1-R2-20261015。使用实际工作区，不回滚到取证HEAD。先提交回执等X核对；新增认证段先C-R2-S＋X接收。B未真实交付前可做契约替身测试，但不能称接口联调完成。

**2026-10-15 明确放行本地实施 · R2-AB-START-20261015**：X已核本轮回执，可现在实施其计划38路径（8 AUTH＋23 UI＋7测试），UI和认证段分别均获准，与B的8路径并行；无需重交回执。准确已激活写集见 [file-locks.json](../../../output/jade-v2-1/R2/X/A-B-start-20261015/file-locks.json)，[X放行](../../../output/jade-v2-1/R2/X/A-B-start-20261015/report.md)。总所有权62条不扩，其余24条先保留，确需改先补具体计划。以下开工回执步骤本轮已完成，后续只按实际新增冲突处理。

C-R2-S已审认证契约仍14907 B / SHA256 `42cc7419b02054493665ecbd26cb3671cc97a33e2df1809871bebb802849792e`。核定ensureContext与callAuth方案；[13项重试裁定](../../../output/jade-v2-1/R2/X/A-B-start-20261015/retry-decisions.md)为本轮明确范围：9项允许、getProfile仅contextToken且sessionToken字段不存在时允许、三个statistics动作已发送后自动重放0。统计仍须预检续期、保留错误/图表并由用户明确重新加载；不以静默禁用充当完成，不改统计后端。R2-A-01已裁定，AUTH原件不变。

## 2. 本轮唯一目标

只实现R2-I01—09中的前端范围，修正确交互与持续登录体验，不改变品牌字号、权限或经营流程。正常员工无法点的根因需真实操作查明，不以mock可调用代替。

## 3. 必读文件及章节

AGENTS；docs/76、78当前；[R2验收报告](../../../docs/ui-redesign/v2.1/r2/acceptance-report.md)E01—04；[UI规范](../../../docs/ui-redesign/v2.1/r2/patch-spec.md)00—06全部；[认证](../../../docs/ui-redesign/v2.1/r2/auth-contract.md)00—08全部（实施须C允许）；[数值](../../../docs/ui-redesign/v2.1/r2/numeric-acceptance.md)N00—32；美术ART00—09、统筹COORD00—08及原V2.1S00。

## 4. 允许与禁止文件

所有权上限是[file-ownership.json](file-ownership.json)的owners.A共63条；当前修订只激活§11的run-pages.js。原§1的38路径为已交付冻结输入，其余24条保留。必须逐条读，不用通配符扩大。未用路径保持；包含13个既有页面/组件四件套、app/session/cloud及7个前端测试（1个新增）。证据只写output/jade-v2-1/R2/A。开工回执已由X留存不可变副本，实施产物仍须明确阶段及前后SHA。

禁止：任意cloudfunctions、app.json/app.wxss、后端测试、聚合run-all、共享配置、旧证据/预览/PDF、docs76或其他线文件。若要修改未列的消费者或全局样式，报具体路径与原因，由X增补后改。原dirty app.js、session-state.js、run-auth-pages.js先钉指纹、保留启动修复。

## 5. 编号实施步骤

1. 开工回执按T1，列本次计划实际修改路径及与原dirty差异。X可只放行非认证UI段，不因此改app/session/cloud恢复行为。
   - 随回执明确 `ensureContext` 最终函数名、认证专用传输入口及其在浏览态的调用链：refreshContext 可续本人 account 范围，不依赖经营业务 allowlist，不递归 ensureContext，不增加任何经营读写权限（C 补明确 R2-S-02）。
   - 随回执提交 `read-retry-audit.md`：AUTH-06 的 **13个认证只读候选动作**逐项列云函数/action、当前源码 SHA/实际行号、完整调用链和是否写业务数据/触发其他副作用；单独列公开 `tenantSettings.publicInfo`，它不算第14个认证重试动作。只查到函数存在或名称像get/list不算无副作用证明。X逐项确认前，不开启对应动作的自动重试；有疑问按默认不重试并报告，不能静默降级后宣称整包完成。
   - 最终交付将该表补到实际实现指纹，附只读最多2次、已发写及未知动作自动重放0、浏览态续本人account/经营拒绝、递归0和切身份迟到丢弃的执行证据，交 C-I 复核。B未交付前的替身只标L层。
2. 真实员工点击跟踪：命中、遮罩、能力、处理器、面板、请求、回写。能操作才绑定执行；其他原因显式反馈。将员工布局/高亮/命中统一，保持原间距字号。
3. 客户工具按6/5固定顺序接现有目的页；独立我的、员工；归属区复用。个人页5项、夜间直接切、兼容settings redirect、删除security重复退出和旧指引。
4. 登录入口/标题统一“登录 / 注册”；保留注册身份→方式，删失效说明。只改文案和布局可属非认证UI，状态/恢复接入属认证段。
5. C-S与X放行后，接B的refreshContext，统一冷启动/onShow/请求ensureContext单飞与已完成结果；区分上下文期限、短会话期限、同身份token更新与真正换身份。保留退出outbox、generation守卫和本次浏览不重问。
6. 可见续登录失败状态、重试、用户主动仅本次进入；不把密码留缓存。按源码确认最小只读重试白名单；认证传输绕自身ensure，不循环。未知动作和已发送写不重放。
   - 按X逐项裁定实现，getProfile不得在失败后移除sessionToken来改分支取得重试资格；显式function/action精确匹配，不推断默认action。允许项仅首次CONTEXT_EXPIRED/UNAUTHORIZED时同范围恢复并重发一次，业务总发送≤2；网络/超时/权限/游标错误不进入该循环。
   - 三统计动作不得经catch后reload或onShow间接重放已失败请求；保留首次发送前的ensureContext、原图表/筛选/滚动及用户重新加载。新增测试证明这三项发送后自动重放0与显式点击才新发1，不改后端聚合链。
   - B实施期间其8路径变化属于并行授权，不套旧回执把它报为越权。B交付并固定源码后，更新getContext/getProfile(context)审计和真实响应兼容；若新副作用与本裁定冲突，暂停对应自动重试并交X，不冒称替身已端到端通过。
7. requests行内按钮按真实模板容器隔离触摸/点击，开弹窗前上锁，成功留列表。遍历所有tap-feedback使用方回归兼容事件与终态长按；不删dbltap蒙混。
8. 金额图仅三个重置点归0；普通重绘保留；用户手势才能左缘加载；prepend按日期锚点，不固定偏移。客户图/圆环不变。
9. 先录旧实现失败，再补实际WXML事件器具、新R2专项及原断言迁移理由。既有正常约束保留，不删测试、不把缺接口禁用算完工。
10. 自测、四宽/真实点击证据按已具备条件完成；未具备层标未执行并交X。输出diff与前后SHA，停包。

## 6. 接口与正反例

refreshContext只传schemaVersion2/sessionToken/clientRequestId；不传角色/代理。新两个ExpiresAt为Unix毫秒，context≤10min不是2h。正常refresh不触发清草稿的身份变更；logout迟到结果不恢复旧账号。接单文字点按的期望是confirm1/nav0，不能用parent假dataset让测试假过。员工capability=false不得前端强设true。

## 7. 必须保留

纯文字13px/500及原字号/配色，已做启动初始化修复，原订单手势滚动和终态四0，财务禁改岗位/代理，旧单单位/券/记账/更正不变，schemaVersion2与旧ok兼容。设置路由不删除。

## 8. 验收命令及预期

```text
node tools/local-test/jade-v2-1/run-r2-pages.js --emit output/jade-v2-1/R2/A/local
node tools/local-test/jade-v2/run-auth-pages.js
node tools/local-test/jade-v2-1/run-account-management-pages.js
node tools/local-test/jade-v2-1/run-interaction-events.js
node tools/local-test/jade-v2/run-settings-pages.js
node tools/local-test/jade-v2/run-statistics-pages.js
node tools/local-test/run-jade-stats.js
node tools/local-test/run-pages.js
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
git diff --check
```

所有运行退出0、失败0；旧已知DEFECT保留明示，不转成新PASS。新套逐子场景映射N01—17、N21/23—30；后端部分引用B证据不能伪造。因新契约合理替代旧switchIdentity断言要写迁移表并保持安全强度。未经允许文件测试红先报X，不自己改未放行文件；run-pages.js仅按§11定向增补，其他写权不随之扩大。W/D按手机单实点，需新包环境时由X核定授权。

## 9. 交付与停止

output/jade-v2-1/R2/A内 report.md、changed-files.json、test-results.json、manifest.json、logs、原始视觉/事件证据；每文件绝对路径/字节/SHA，caseId和缺层。完成当前包交回，不自提交/部署/续包，不自称C审。

## 10. 不确定与冲突

依README T1格式报X。特别停止：员工真实capability错误但要改云函数、模板消费者需扩写集、认证与C冻结版本冲突、需要扩大夜间主题或角色权限。可以继续不受影响且已放行部分，不能静默补规则。

## 11. R2-A-02定向修订与复验（2026-10-16）

X裁定 R2-AB-TRIAGE-20261016：接收材料真实、源码31/31与产物45/45匹配；正式总页仍191/10，双PS各FAIL1/WARN2。只批准测试迁移，不认定整包通过。原交回四件已保存在X的receipts/A，本轮另存A自己的修订目录，保留旧失败日志；如更新顶层报告，明确本阶段和前后清单。

准确新增写权只有 `tools/local-test/run-pages.js`（原文件存在，SHA见[本轮单写锁](../../../output/jade-v2-1/R2/X/triage-20261016/file-locks.json)）；`mock-wx.js`、`selfcheck.ps1`、原A38和B8均冻结。X内存诊断不修改正式runner，不可直接当正式验收结果。开始时校验冻结源及待修改runner SHA；匹配即可实施，不需重问。若发生非已知漂移或发现生产缺陷，提交具体反例交X，不能通过放松断言掩盖。

1. **P-01/02/03/30/48/49**：idxChain迁为resumeDevice→refreshContext；resume给sessionExpiresAt，refresh无sessionToken且给两个合法Unix毫秒期限。P-48/49每个角色使用独立App运行态，保留全导航历史检查；冷启动不是在旧auth上换handler。守住四角色落地、工作台命中0、P-04安全入口和P-47确因非法routeState拒绝；不能让协议缺字段导致负例假通过。新增或加强断言证明正常恢复switchIdentity调用0，fresh会话不重复resume。
2. **P-05**：预期可见且准确保留网络错误，loading=false、失败跳转0；显式重试后正常落地。增加晚到入口读取同一失败且不偷偷重发的断言；无message时兜底仍须可见，不把所有错误改成空或只断言字符串存在。
3. **P-126**：在列表loadList引发的loadStats完成后才切换全局handler到详情夹具；明确两个页面请求边界，保留组件事件、零请求校验、首次失败completeV2=1、用户重试累计=2、失败不回退/成功回退1。不得过滤意外写请求来凑次数，不改shared mock时间语义。
4. **P-142**：使用有效完整manager夹具，employeesV2返回合法complete/items/total/scopeVersion，等待acceptChange触发的后续读取完成再计数；保留取消零请求、两个写动作各一次、确认文案与刷新≥2。补缺租户/非管理员（含finance）不弹管理确认且写0的负例，不放宽roleOf或改生产守卫。
5. **P-187**：按X既定statistics已发送后自动重放0迁移。记录失败前后真实调用数、cursor、图表/排行数据和展开态；失败后保留7行及展开态、可见错误、调用数不增。仅显式onRetryRanking新发1次且cursor=null、回第一页5条折叠；再由用户展开/加载更多验证7+2=9，历史不可点、空期不造行不变。不得把预期14行当正确，不恢复自动重拉。

正式run-pages所有原201 caseId必须保留（可增加，不能删/跳过/改成已知缺陷）；迁移前后对照和断言理由落文件。先单跑总页至FAIL0，再跑§8七套前端（原160项不得减少）、双PS和git diff --check。新一轮日志另存，不覆盖历史证据；所有实际执行命令、stdout/stderr、退出码及保护指纹入清单。WARN如实保留：row-class外部类静态检查、既有动作静态识别；不改selfcheck消警告。

交回时将read-retry-audit的getContext/getProfile(context)按冻结B8源码重核并标实际SHA，明确目前仍是本地替身/源证据，不能写成真云联调；本轮不增云/设备权限。成功条件是正式页面≥201/0、七套不回归、双PS退出0/FAIL0、冻结38+8及共享mock漂移0；这些只是本地修订出口。员工实点、W/CLOUD/D和C-I缺层保留。

## 13. R2-A-03：C-I退回后的四文件定向修订（2026-10-16）

X裁定R2-CI-TRIAGE-20261016，详细可执行任务为[A修订交接](../../../output/jade-v2-1/R2/X/C-I-triage-20261016/A-handoff.md)，原始失败与因果证据见[failure-matrix](../../../output/jade-v2-1/R2/X/C-I-triage-20261016/failure-matrix.md)，准确基线与单写权见[file-locks](../../../output/jade-v2-1/R2/X/C-I-triage-20261016/file-locks.json)。本条优先于§11/12已完成的run-pages迁移及冻结状态。

只解锁utils/session-state.js和三份测试run-jade-foundation.js、run-jade-user.js、jade-v2/run-customer-note-pages.js；其中session仅修完整ready响应未知岗位未被拒绝导致自跳转的R2-XCI-01。其余路径继续冻结。对应原8失败按交接逐项迁移且保留安全意图；不只是改测试凑绿。基线匹配即可执行，不重复同包开工回执；超界或新安全语义先报X。完成交回A/ci-revision-20261016，不提交/部署/续包。

## 14. R2-A-03本地接收与冻结（2026-10-16）

X按R2-AB-RECEIVE-20261016核四文件前后及531条收件、847保护项，独立全量30套827/0、三套183/0、R235/0、context24/0、双PS EXIT0/FAIL0/WARN2，完整未知岗位负例已拒绝。详见[X接收](../../../output/jade-v2-1/R2/X/A-B-receive-20261016/report.md)和[audit](../../../output/jade-v2-1/R2/X/A-B-receive-20261016/audit.md)。本地闭环不代表C/微信/云/设备验收；VIS-11缺覆盖使聚合EXIT1仍保留。§13四路径活动写权收回，全部A生产/正式测试冻结，不继续修改。下一步[C-I-R1](../../../output/jade-v2-1/R2/X/A-B-receive-20261016/C-I-R1-handoff.md)独立核新候选；本条不授予A新任务。
