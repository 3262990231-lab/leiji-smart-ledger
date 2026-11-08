# R3-CLOCK：先解除进入阻断，再做原 A01

> **2026-10-20 R3-X13：第十三节六文件补审已由用户授权临时独立C完成并由X接收，44/44块、迁移新增阻断0。** CLOCK本地实现审查收口；下一步仅后续授权部署准备，不再补本项审查。18源/契约不变，生产/测试继续冻结，部署/回读/真实运行另授权，CLK-15/16未验。当前见第十四节，状态只 `docs/76-todo.md`。

本任务将**已证实的时间误判修复**放到阶段1内；原 A01 仍要阶段1手机出口。不能要求“先能进入”才让修这一个进入缺陷。当前状态只[76](../../../docs/76-todo.md)；任务定义不是并行开工许可。

规格：[auth-clock-contract.md](../../../docs/ui-redesign/v2.1/r3/auth-clock-contract.md) CLK-00—07。事实：[原运行报告](../../../output/jade-v2-1/R3/X/entry-check-20261019/report.md)。HEAD `e0d801b72b6178b741bbb2345d4829c5730fbf8d`；实际dirty指纹见[X冻结输入](../../../output/jade-v2-1/R3/X/clock-spec-20261019/before.json)。先核实际文件，不能用HEAD覆盖未提交代码。

## 一、C-R3-S-CLOCK（现在只转交此项）

1. **身份/基线**：独立C，阶段S-CLOCK，不是原R3全部S，也不是实现I。复核X manifest、契约完整SHA、当前源码，首次回执说明任务范围；用户转交本任务并指明本阶段即允许只读审查，不授作者写权。
2. **唯一目标**：判定 CLK-00—07 是否足以修复真实期限误拒且不放宽认证。明确允许/退回与阻断理由，不代作者实现。
3. **必读**：AGENTS、76顶部、统筹COORD-00—05；本任务；CLK全部；原运行报告§2—6；R2认证中期限/来源/撤销/同身份续期；当前session-state、app、context-refresh与session只读。
4. **白名单**：只写 `output/jade-v2-1/R3/C/S-CLOCK/` 的 `security-review.md`、`input-fingerprints.json`、`test-results.json`、`manifest.json`、`evidence/`。生产/规范/其他人的output写权为空。不能运行会覆盖X结果的脚本。
5. **步骤**：①钉输入；②核真实误拒与数值；③逐条核serverNow来源、TTL、服务器强制鉴权、本地调度非安全时钟、前后台、单飞/世代、兼容部署顺序；④独立构造过期/异常/撤权负例或给出未实现说明；⑤按条裁定。
6. **字段与例子**：只新增refresh成功data.serverNowMs整数Unix毫秒；TTL600000/7200000，12h上限不变；RTT2829后调度597171/7197171。拒绝超限1ms，不靠时差宽限。客户端篡改调度不构成服务端授权。
7. **保留**：五岗位/租户/未绑定/退出、写自动重放0、原9+1只读重试；无数据库/短信/部署操作。旧R2/P1和原R3其他候选不自动通过。
8. **核验**：重新计算原函数误拒；独立验证CLK-02—14规格逻辑及可实现性。X探针可读，不直接运行覆盖；若复制到C目录，先修ROOT和输出目录。C-S不要求通过尚不存在的A/B实现测试。报告明确哪些只是规格判断。
9. **交付/停止**：四件＋隔离原始日志；允许时写完整新契约SHA、字节数、批准范围；不写“手机已修”。交X接收后停止，不自动C-I或派A/B。
10. **冲突格式**：`R3-S-CLOCK-编号｜规则/文件:行｜输入｜期望/实际｜风险｜是否阻断｜所需改动`。必要接口变化退X，不自行改契约。

## 二、R3-B00-CLOCK（C允许且X核回执后）

1. **身份/基线**：B，只本地后端小包。C签当前新SHA＋X接收、B复述＋X签写锁缺一不开工。
2. **唯一目标**：refresh成功响应补同事务 `serverNowMs`；不改签发期限和权限。
3. **必读**：本任务、CLK全部、C批准/附条件、真实运行报告、当前context-refresh和session；旧源码dirty保留。
4. **准确写集**：`cloudfunctions/authAccount/lib/context-refresh.js`；`tools/local-test/jade-v2-1/run-context-refresh.js`；新建 `tools/local-test/jade-v2-1/run-r3-clock-backend.js`。证据只`output/jade-v2-1/R3/B/B00-CLOCK/`。**index.js/device-grant.js/session.js/context-v2副本/前端/集合/配置均禁止修改**。
5. **步骤**：①钉源；②增加缺字段红例；③只改成功响应映射；④覆盖事务重试/失败、滑动末尾、TTL和字段禁入请求；⑤全回归，差异超白名单先停回X。
6. **契约**：使用最终事务已有now，不能事务外Date.now；原返回字段和值不变，不持久化明文/新增表。新增测试字段为合成值，不说历史响应已含serverNowMs。
7. **保留**：来源、幂等、限流、事务、撤权、TTL/12h、无sessionToken返回、authVersion不抬高。不得为规避校验扩大serverNow或修改expiresAt。
8. **测试命令**：`node tools/local-test/jade-v2-1/run-r3-clock-backend.js`（本包待建）；`node tools/local-test/jade-v2-1/run-context-refresh.js`；`node tools/local-test/jade-v2-1/run-account-lifecycle.js`；`node tools/local-test/jade-v2/run-auth.js`。分别记录PASS/FAIL；既有数量不减少、失败0；git diff --check及两套PowerShell selfcheck。不能删负例或把旧失败改为跳过。
9. **交付/停止**：report、changed-files、test-results、manifest＋原始日志；before/after字节及SHA；只声明本地实现。X核后停，不自行部署或B02。上线需独立实现核查/用户授权/完整下载比对。
10. **冲突格式**：`R3-B00-CLOCK-编号｜证据｜需要的额外文件｜原因｜权限或云写影响`。不得顺手改认证其他问题。

## 三、R3-A00-CLOCK（先C批准，再由X签锁；与原A01串行）

1. **身份/基线**：A，阶段1期限采用定点修复。无需等手机已能进入才修本缺陷；仍要C当前SHA、X接收及准确写锁。B响应契约/本地实现由X交接，不能自行修改后端。
2. **唯一目标**：按CLK-02—04消除跨时钟误拒和旧锚点复用，恢复既有正常进入路径。**不提前实施原A01持久失败提示、短信或浮层**。
3. **必读**：本任务、CLK全部、C回执、B新增字段证据；session-state/app/cloud只读；旧R2正确断言与本次真实误拒输入。
4. **准确写集**：原五路径为`utils/session-state.js`、`app.js`；`tools/local-test/jade-v2-1/run-r2-pages.js`、`tools/local-test/jade-v2/run-auth-pages.js`；新建 `tools/local-test/jade-v2-1/run-r3-clock-pages.js`。第八节由X另签五处测试夹具适配，合计十路径，生产仍只有前两项。证据只`output/jade-v2-1/R3/A/A00-CLOCK/`；本次实施新写implementation，不覆盖receipt。**utils/cloud.js、所有页面/样式/后端及十路径以外测试无写权**；新依赖先回X，不自行扩写。
5. **步骤**：①真实函数红例；②加入serverNow同域校验与单次调用计时；③排除raw ExpiresAt与Date.now的有效期/缓存捷径（含pending能力），保留服务器核实；④加内存锚点/生命周期失效与串行重验；⑤跑CLK-01—12/14及原套件；⑥交前后差异。不要全局替换Date.now，限流/请求ID并非本包目标。
6. **字段**：服务器原始期限不改值；本地deadline仅内存。新登录/resume尚无锚点，先用已有session调用refresh，不靠本机时间误清。旧后端缺字段要版本错误，不伪造serverNow。所有正常业务仍由服务端鉴权。
7. **保留**：作用域、世代、单飞、未绑定、退出优先、业务写重放0、正确身份/缓存草稿。新增生命周期只失效计时；初次onLaunch/onShow不可制造第二条恢复链。UI/字号变化0。
8. **测试命令**：`node tools/local-test/jade-v2-1/run-r3-clock-pages.js`（待建）；`node tools/local-test/jade-v2-1/run-r2-pages.js`；`node tools/local-test/jade-v2/run-auth-pages.js`；`node tools/local-test/jade-v2-1/run-account-management-pages.js`；`node tools/local-test/run-pages.js`。新用例逐CLK子场景枚举；其余套件/双PS按全量回归执行并保留日志。旧用例仅可等价补服务端时间和调度夹具，不能删正确断言；超白名单失败提交最小证据，不自行扩写。
9. **交付/停止**：四件＋真实模块红绿/并发/异常日志。A/B交回后X合并一次实现核对和运行复验，不为每个断言另开一轮。没有云部署及CLK-15/16证据不称自动登录可用；A00通过仍不自动开A01/A02。
10. **冲突格式**：`R3-A00-CLOCK-编号｜调用链/文件:行｜输入/期望/实际｜需扩写路径｜是否改变安全或UI语义`。默认停本分支，不自行选容差。

## 四、X接收与真实出口

C-S-CLOCK只审本小包；原R3其他认证候选仍等待自己的C-S。X核SHA后才接A/B复述和单写锁。B与A准确文件不重叠，但共享契约变化必须停止；原B01诊断、A01/A02/B02不得同时写这些文件。

A/B实现后以实际diff合并独立实现核查。经单独授权部署authAccount并下载全包比对，随后运行新前端：已有资格重新载入→点击0→正确首页→读取1项岗位数据；再按Android/iPhone分层验收。当前手机第一阶段仍未过。真实调试日志先落项目外Temp，测试结束才归档，避免output热编译干扰登录。

**给C的可复制启动句**：

> 使用 $lc-jade-delivery。你是独立 C，只执行 `tasks/jade-v2-1/r3/CLOCK.md` 第一节 C-R3-S-CLOCK。先核 X 的 `output/jade-v2-1/R3/X/clock-spec-20261019/manifest.json` 和当前 `docs/ui-redesign/v2.1/r3/auth-clock-contract.md` 完整SHA；针对真实982ms误拒审同域期限/本地调度/服务器鉴权、并发与兼容。仅写 `output/jade-v2-1/R3/C/S-CLOCK/`，给允许或退回及新SHA，不改作者代码、不部署、不调用真实认证、不自动进入I。原R3短信/浮层和撤销P1不在批准范围。交X后停止。

## 五、X接收C的附条件 · 2026-10-19

本节为本次接收快照，实时锁状态只见76；不是修改已签契约。[X接收报告](../../../output/jade-v2-1/R3/X/clock-C-S-receive-20261019/report.md)已核C五产物、九输入、X原27引用全部一致。C允许对象仅10683B/SHA256 `0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc`，契约原件保持。

- **B00先回执**：按第二节只读复述并钉当前源指纹，写本人 `output/jade-v2-1/R3/B/B00-CLOCK/receipt/`；X核对后才签三个文件的本地写锁。没有回执/锁，不因C允许就自动开始代码修改。
- **A00后续回执**：B交付字段与实际测试后再交A；不与原A01并开，不先动UI。
- **B同采样验证**：CLK-13须区分事务重试的每次now；成功响应与最终成功记录来自同一样本，失败尝试不能拼进返回。由实施后独审复核，当前C-S未声称该实现测试通过。
- **A本地会话期限用途**：`sessionLocalDeadlineMs`仅本地续期调度，不是授权或删除凭证依据；不因本机判断到期就将用户视为退出，已有短会话仍按CLK-03服务端核实。禁止用本地锚点替代服务器权限，不扩展到UI、持久状态拆分或短信。
- **质量出口**：CLK-01—14的实现测试/独审是实施后的出口，不得倒填已过；CLK-15/16没有新实施后证据仍NOT_RUN。部署另授权且全部authAccount文件回读；不拿旧部署记录充本次。

给B直接用[回执提示](../../../output/jade-v2-1/R3/X/clock-C-S-receive-20261019/B-receipt-handoff.md)。本轮不自动发送消息、不派代理、不提交部署。

## 六、B00-CLOCK 本地实施签锁 · 2026-10-20

本节是X收到B回执后的签发记录，实时状态仍只76；上节“先回执”已履行，不要求重复提交。X已实读B的[12029B回执](../../../output/jade-v2-1/R3/B/B00-CLOCK/receipt/report.md)，复核产物、28输入、3目标、393保护路径、201旧证据及14副本一致，并接受其同事务取时、真实回调重试和回滚测试计划。**允许B立即按第二/五/本节本地实施；不授权部署。**

锁号：`R3-B00-CLOCK-START-20261020`。持有人B，X及A/B01/B02均不并写。锁自X的[start-lock.json](../../../output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/start-lock.json)签发起至B交回或X明确收回；契约变化、未授权漂移或必须扩写时先停报X。批准SHA保持 `0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc`（10683B）。

| 唯一可写路径 | 开工状态 | 开工SHA256 |
| --- | --- | --- |
| `cloudfunctions/authAccount/lib/context-refresh.js` | 14616B，保留现有未跟踪成果 | `7f9476012cbdb1e255212112ca411aa3d1afeecd5bd1849880d3f09a8b8c57dd` |
| `tools/local-test/jade-v2-1/run-context-refresh.js` | 27049B，保留既有用例 | `05addae2c62e00fd6e1267373f73aa7e0360ec40dcbbd66ddc7b8145eef76592` |
| `tools/local-test/jade-v2-1/run-r3-clock-backend.js` | 不存在，仅本包允许新建 | 不适用；不是空文件SHA |

- X只更新76/77/79/80、本任务和file-ownership共六份统筹文件；准确前后见[changed-files](../../../output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/changed-files.json)。B用[protected-at-start](../../../output/jade-v2-1/R3/X/B00-CLOCK-start-20261020/protected-at-start.json)核开工保护状态，避免把X授权更新误报为B越界。此例外只限这六项、只限清单中的新SHA，不泛化为所有文档可漂移；B旧receipt保持不可变。
- 实施证据新写 `output/jade-v2-1/R3/B/B00-CLOCK/implementation/`；不得覆盖receipt、R2/B、C或X产物。运行旧context测试不要带 `--emit`，默认stdout保存本次目录。所有本地测试和双PS按第二节及B回执执行；CLI日志原件和红/绿结果分开，不能先补字段再倒造红例。
- CLK-13须真正重新执行生产事务回调，记录不同T1/T2和提交外T3；最终返回/持久记录同T2，回滚无首轮签发遗留，外部已提交撤权不可被缓存绕过。源尝试限流原拒绝语义保持。离线注入冲突不是云SDK/MVCC验收；C-I后续独立核对。
- 生产仅新增成功响应 `serverNowMs: now`；不新增Date.now采样，不改请求白名单、TTL、session.js、身份权限、集合或明文令牌策略。业务规则/字号/UI变化0。额外依赖或回归失败需要扩文件时，按第二节第10项报X，不能自己扩大范围。
- 交回本包report/changed-files/test-results/manifest及原始日志后停止；A00由X收到B后另行交接，未自动签锁。C-S不是C-I，CLK-15/16仍NOT_RUN；部署、回读和设备验收须后续独立授权/实际证据。不自动进入任何后续包。

## 七、B00本地接收与A00只读交接 · 2026-10-20

本节为X接收快照，实时状态仍见76。[X报告](../../../output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/report.md)已核B114产物、三源码和390包外保护状态，实际复跑四专项72/0、45扩展1253/1、双PS各FAIL0/WARN2；**接收B00限定本地实现，关闭第六节B写锁，冻结三文件，不称整个R3通过**。C批准契约原SHA保持，后端未部署，A尚未改客户端。

1. **B交付依赖冻结**：context-refresh.js=14634B/`5db995caad29680504ca918b9f49e7e2905edd6c16dfb83c8395c75addf511f3`；run-context-refresh.js=27407B/`dbde23acbf623e800e504d047e6e588c165987c6d7c094cde6d06a23c5516ef7`；run-r3-clock-backend.js=20252B/`e39a7351fbe50ceb1a16da33c95f339f84f9233e6c4918b64e4bcf83b8ade98e`。B不得因前次START继续写，不部署或续包。
2. **旧失败分诊**：R3-B00-CLOCK-01仍为正式owner-sync 27/1；X修改前模块重载复现相同UNAUTHORIZED，隔离仅补测试APPID/ENV即28/0，定位为旧可信环境夹具缺项。正式runner未修改、FAIL未消失；这不是本次serverNow字段回归，不阻本包接收及A只读回执，但必须带入联合回归/C-I。修正式夹具另签准确范围，禁止放宽生产trusted校验、修改共享mock或删断言。详情见[分诊](../../../output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/owner-sync-triage.md)。
3. **A现在只交回执**：用户将[A提示](../../../output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/A-receipt-handoff.md)交现有A对话。按第三/五节、CLK-00—07及C-S说明五路径、同域校验、内存锚点、生命周期/单飞/迟到处理、现有夹具如何等价迁移和CLK-01—12/14实现测试。只读当前源码，回执只写 `output/jade-v2-1/R3/A/A00-CLOCK/receipt/`；**不创建测试源文件、不改生产，等X核回执后另签五路径写锁**。候选before与B依赖见[A-receipt-inputs](../../../output/jade-v2-1/R3/X/B00-CLOCK-receive-20261020/A-receipt-inputs.json)。
4. **证据衔接**：本次七份X统筹变更在新changed-files精确列出，protected-current固定当前保护态；旧B/X回执及契约原件不改。A不能将B缺字段红例称为自己的客户端误拒复现，也不能把B的16条子场景当CLK矩阵全部通过。
5. **后续停止点**：A/B交付后一次联合独立C-I复核；真实部署另授权、回读完整authAccount后再运行新客户端和CLK-15/16。原A01有效上下文/持久失败状态拆分、短信/浮层、UI优化和撤销容量P1均不在A00内。

## 八、A00回执接收与限定本地写锁 · 2026-10-20

本节是R3-X07接收/签发快照，实时状态只76。第七节只读回执已履行，X已实核A的[18449B回执](../../../output/jade-v2-1/R3/A/A00-CLOCK/receipt/report.md)，30项输入/3产物、原五候选及保护引用均一致，另实际重跑两个旧真实客户端误拒样例；**接受回执并允许直接本地实施，不要求再交相同回执**。X核对不替代后续独立C-I，不是客户端已实现。

锁号`R3-A00-CLOCK-START-20261020`，持有人A；精确before见[start-lock](../../../output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/start-lock.json)，逐项裁定见[X报告](../../../output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/report.md)。批准契约仍10683B/`0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc`，不修改接口或安全规则，无须把未变化契约重复送S。B三源保持第七节冻结值。

### 8.1 R3-A00-CLOCK-01裁定：只扩五处测试夹具

X已查实际调用链，以下是严格新响应采用造成的**静态适配需求，尚非新实现正式FAIL**。允许在实际需要时最小修改；不得为填满白名单强制全改。

| 新增可写测试路径 | 精确适配范围 | 必保断言 |
| --- | --- | --- |
| `tools/local-test/run-pages.js` | `idxChain`的refresh成功分支，单次同域取now补`serverNowMs`和两期限/别名；不改resume响应契约 | 原201项、角色分流、非法routeState、单飞与导航次数 |
| `tools/local-test/jade-v2-1/run-account-management-pages.js` | `world`认证替身的refresh投影；不得给其他认证动作擅加服务端字段 | 原26项、退出/撤权/资料、身份及幂等结果 |
| `tools/local-test/run-jade-foundation.js` | `r2Context`及JF-40/41所需合法refresh前置；非法响应补齐无关字段以命中原目标 | 原54项、未知岗位/缺租户/缺字段拒绝、五岗位成功、同身份草稿保留 |
| `tools/local-test/run-jade-user.js` | JU-03的合法refresh响应和必要计时夹具 | 原112项、发送屏障/finally、失败缓存、显式重试及准确次数 |
| `tools/local-test/jade-v2/run-customer-note-pages.js` | 员工能力矩阵的无锚点身份前置；通过真实`ensureContext`建立合法锚点，或提供可见的认证替身分支 | 原17项、七组岗位×能力×同步状态交集；非法写0，合法改岗1/回读1 |

合计**2生产＋8测试=10路径**，包括第三节原三测试。旧owner-sync的27/1不在此扩写中；共享mock、聚合器、cloud.js和所有后端/页面/样式继续禁止。生产校验不得为了旧夹具加默认serverNow或放宽期限。

请求序列原则：认证准备可以独立计数，但必须保留“准备＋实际操作”的完整动作日志，同时断言准备阶段写0/普通身份切换0；不能过滤未知请求后只留下想要的业务列表。若预建锚点，需要真正refresh，不暴露测试后门/直接注入私有锚点。负例仍需证明拒绝原因正确，不得变成所有负例都因缺时间字段失败。

### 8.2 接受的实施办法与补明确

1. 接受A回执第5—6节同域严格校验、每次真实refresh的发送/收到采样、私有内存锚点、计时世代与串行运输方案；按CLK全部实现。982ms不作宽限，不改服务器TTL。`sessionLocalDeadlineMs`只调度；无锚点已有短会话先服务端核实，不能用本机时间删凭证。
2. 允许内部导出名称`contextTimingOnHide`、`contextTimingOnShow`，仅在session-state/app和测试内使用，不新增云接口/页面能力。onHide不退出、不清草稿；onShow等旧运输结束再至多一次新核实；首轮launch/show合并。所有等待方有明确成功/失败/失效收尾，不可死锁或让旧finally清新flight。
3. 保留pending失败状态的现有UI规则，仅修canEnterOnce的计时误判和最终服务器核实；有效上下文与保持登录失败的状态拆分仍是原A01，不在本锁。
4. A实施前先保存未改真实函数红证；新专项必须驱动实际session/app/cloud模块。覆盖CLK-01—12/14，CLK-13引用B同采样而非冒充A/C已验。前台核实与恢复发出链、9+1只读重试、已发业务写重放0均保留完整序列。
5. 实施后原七套基线为463/0（201/26/54/112/17/35/18，引用R3-X06原日志），各套原场景ID/正确断言数量不减；新CLK单列。正式全量、双PS、源码语法及diff-check留新日志，owner-sync/VIS-11按原实际缺口单列，不改成SKIP或验收通过。

### 8.3 交回与保护

A按[直接实施提示](../../../output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/A-implementation-handoff.md)执行，证据只新写`A/A00-CLOCK/implementation/`。锁至A交回或X收回结束；契约/冻结源未知漂移、必须扩写或改变安全/UI语义时停对应分支报X。开工保护用[protected-at-start](../../../output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/protected-at-start.json)；X本次六项统筹变更仅以[changed-files](../../../output/jade-v2-1/R3/X/A00-CLOCK-start-20261020/changed-files.json)的新SHA为例外，不能改旧回执或泛化文档漂移。

## 九、A00实施接收、F1七测试定向适配 · 2026-10-20

本节为R3-X08签发记录，不另建实时待办。[X报告](../../../output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/report.md)实核A124产物/10源及1487去重引用，实跑CLOCK105/0、45命令1185/69、双PS各EXIT1/FAIL1/WARN2。**收材料，不通过验收；关闭第八节十路径锁，冻结所有生产和未列测试。**

X接受A报告的02/03/04为定向测试适配需求，签发`R3-A00-CLOCK-F1-START-20261020`。准确范围、十项任务、例子和命令以[给A的退修任务](../../../output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/A-fixture-repair-handoff.md)和[新锁](../../../output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/start-lock.json)为准：

1. `tools/local-test/run-pages.js`：仅P-143/P-145认证/运行期准备及完整调用序列，不全局重写其他场景。
2. `tools/local-test/jade-v2/run-customer-note-pages.js`：本套setAuth/resetWorld/各例认证准备及CUS-06七组合实际执行。
3. `tools/local-test/jade-v2/run-coupon-pages.js`：本套认证准备与完整序列。
4. `tools/local-test/jade-v2/run-ledger-pages.js`：同上，保留全部账务断言。
5. `tools/local-test/jade-v2/run-settings-pages.js`：本套认证准备与完整序列。
6. `tools/local-test/jade-v2/run-statistics-pages.js`：本套认证准备与完整序列，统计口径不变。
7. `tools/local-test/jade-v2-1/run-interaction-events.js`：事件发生前的合法认证准备，不改真实模板或添加虚构dataset。

七套原291场景/正确断言保留；不凭`count`没减少就声称语义未弱化。新专项105/0、旧七套463/0以及45命令、聚合、双PS都须正式回归并保留原始输出。X观察定位出缺认证响应/运行期污染，P-143隔离仅重置即转绿；**其余后续断言是否通过仍待实际修订，不把68个FAIL预先豁免为夹具问题**。合法前置下仍有产品失败，报X申请精确生产分诊，不准自改冻结源。

准许A核新指纹后直接执行，不重交相同回执；产物只新写`output/jade-v2-1/R3/A/A00-CLOCK/fixtures-r1/`。以本轮[protected-at-start](../../../output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/protected-at-start.json)为开工保护，六份X统筹更新仅按[changed-files](../../../output/jade-v2-1/R3/X/A00-CLOCK-triage-20261020/changed-files.json)精确例外。原A/B/C/X证据不可覆盖。生产/共享mock/owner-sync/聚合器不授写权；不会因为是测试文件就无限扩写。

批准契约10683B/`0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc`原件不变，无须重复C-S，不等于C-I通过。F1交回后X再签联合实现审查；未授权部署/真实认证/真机，CLK-15/16仍NOT_RUN。原A01、短信、浮层与撤销P1不在本轮。

X本轮不代A实现、不发消息、不运行真实认证、不部署；本地实现、独立C-I、部署回读、微信及双平台均待后续各自证据。A交回后再核实际差异和测试，不自行续A01/A02或做浮层。

## 十、F1接收与C-R3-I-CLOCK联合实现审查 · 2026-10-20

本节为R3-X09交接快照，实时状态只76。[X报告](../../../output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/report.md)实核A177产物/7测试/11冻结源、1751去重引用无漂移，实际复跑七套291/0、原七套463/0、CLOCK105/0、45条1253/1、聚合30子套829/0、双PS各FAIL0/WARN2。68新增失败归零；原ID/标题和895assert行保留，P-143/P-145原check及非目标页面测试逐字相同；EXP-02/03异步读取归属纠正明确留C复核。owner-sync旧1FAIL、VIS-11缺覆盖导致聚合EXIT1仍保留。

**关闭第九节F1七测试锁，A/B所有生产和测试冻结；准许将[C-I十项任务](../../../output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/C-I-CLOCK-handoff.md)交现有独立C对话。** 用户转交即指定本次只读实现审查；核输入完全匹配后直接审，无需重复S或等生产写权。X未自动派代理/发消息。

- 候选：[candidate.json](../../../output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/candidate.json)，B00＋A00＋F1并集18路径（3生产＋15测试），包括前像链和只读依赖；两份经F1替代的A旧测试after仅作历史。
- 批准契约仍10683B/`0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc`。本次不是短信/浮层契约批准，不改变TTL、session.js、集合或角色。
- C只写 `output/jade-v2-1/R3/C/I-CLOCK/` 的review、input-fingerprints、test-results、manifest及evidence；所有作者源码/规范/旧产物只读，不修代码。
- 必查CLK-01—14、最终事务同采样、同域严格校验、调度与前后台单飞、撤权迟到、旧后端兼容及全部夹具迁移语义；不得只据作者/X完成报告签字。具体十项、数值和命令见上述任务。
- [protected-candidate](../../../output/jade-v2-1/R3/X/A00-CLOCK-F1-receive-20261020/protected-candidate.json)是C开工/交回保护值；X本次六份统筹变化只按changed-files精确例外，不授权其他文件漂移。
- 当前独立C-I、部署/回读、CLK-15/16均NOT_RUN。C交回后X再核；部署另授权，真实云/模拟器和Android/iPhone分别采证。原A01状态拆分/短信/浮层/撤销P1不因本地通过关闭。

## 十一、C-I接收与C-R3-I-CLOCK-R1定向补证 · 2026-10-20

本节为R3-X10接收快照，当前状态只76。[X报告](../../../output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/report.md)实核C36产物/18源码、1884引用无漂移，C十四套独立日志689/0与退出码0成立。**独立C-I已开展，但尚未完整交付；X暂不采纳完整放行，不把缺证称作生产新缺陷。**

原45条枚举只包含C已交的13条，另clock105/0不在45中，缺32条可验独立结果。run-all的git EPERM为环境限制；owner-sync是错误目录MODULE_NOT_FOUND，正确路径为`tools/local-test/jade-v2/run-owner-sync.js`。X本轮正确路径实跑27/1、四个F1遗漏套件70/0，但X结果不得充作C补证。

仅补三项：X10-E01执行记录；E02全部测试迁移差异语义、CUS-06七组合、EXP-02/03读取归属及CLK-02数值分层；E03逐文件开工/收工保护核验。`git diff --check`不证明内容零漂移。详细十项及准确命令见[C-R1补件任务](../../../output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/C-I-CLOCK-R1-handoff.md)与[32命令JSON](../../../output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/missing-commands.json)。

用户转交即指定本次只读补件；输入匹配直接执行，不重复开工回执。C仅新写`output/jade-v2-1/R3/C/I-CLOCK-R1/`，原I-CLOCK/S-CLOCK全只读；旧14套无需重跑，可按指纹引用。原18源码候选与10683B/0bb180ed46d8b59d4256eeb662783a05b3739d43c9ca98a6a997f122ec8050cc契约均不变；不重做S，不授A/B生产或测试写权。

开工/收工保护使用本次[protected-at-handoff](../../../output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/protected-at-handoff.json)，X六统筹过渡只按[changed-files](../../../output/jade-v2-1/R3/X/C-I-CLOCK-receive-20261020/changed-files.json)后SHA认可。不改旧候选/保护/审查文件，不运行覆盖他线输出的脚本。补件交X后再判断部署准备；当前部署/真实认证/CLK-15/16仍无新授权或通过证据。

## 十二、C-R1接收与同轮最小澄清 · 2026-10-20

本节为R3-X11接收快照，实时状态只76。[X报告](../../../output/jade-v2-1/R3/X/C-I-CLOCK-R1-receive-20261020/report.md)实核32新命令669/1＋13复用584/0＝45条1253/1；E01关闭，无需重复执行。clock105/0另列，聚合EPERM仍NOT_COMPLETED。

剩余并非新产品缺陷：E02缺12个实际修改测试文件的独立差异语义说明，原报告EXP请求方向/套件、CLK常量来源要改正；E03所报43项未附明细，X当前对同保护清单1905项复算为0，须交原始记录或明确撤回；C原manifest遗漏33个exit，原件已验，可在新清单引用。

仅原C按[最小澄清单](../../../output/jade-v2-1/R3/X/C-I-CLOCK-R1-receive-20261020/C-R1-addendum-handoff.md)新写`output/jade-v2-1/R3/C/I-CLOCK-R1-addendum/`。用户转交后核输入直接补，不重交回执、不新开开发包；默认新增功能测试0次，不要求逐行重审68项，使用既有独立日志。开收工核[本次保护清单](../../../output/jade-v2-1/R3/X/C-I-CLOCK-R1-receive-20261020/protected-at-handoff.json)，不补造旧时点。原I/R1/S/A/B/X资料一律只读。

18源码与契约SHA不变；所有生产/测试锁继续关闭。允许只读整理部署材料，但完整部署前证据门禁未关闭，不代表授权部署；CLK-15/16、原R3后续、owner-sync与VIS-11仍按实际层级保留。X不代C补独立语义结论、不自动发消息。

## 十三、ADDENDUM接收与剩余差异核验 · 2026-10-20

R3-X12收件快照，实际状态只76。[报告](../../../output/jade-v2-1/R3/X/C-I-CLOCK-addendum-receive-20261020/report.md)实核C新16产物/33复用exit、18候选匹配，1987保护当前漂移0；旧快照6项正是X11已批准治理变更。12份真实diff hunk全部匹配。两处引用更正、43项及归因撤回、归档补项接收，旧件不改。

独立语义审查仍有限：C说明部分只按代表hunk抽读；R2新增认证准备、次数/边界断言及其他共享机制不能用计数和概括确定“不会假绿”。不撤销已完成生产安全核验和测试结果，不认定新产品缺陷，也不把X收件当C补审。

下一步收窄为[六文件44个实际差异块](../../../output/jade-v2-1/R3/X/C-I-CLOCK-addendum-receive-20261020/remaining-review.md)，只核必要原断言与调用链，重复公共机制可对照，不必重复大表。等待需求方指定原C或临时独立审查者；指定后仅新目录`output/jade-v2-1/R3/C/I-CLOCK-targeted/`，所有旧产物只读。未指定不派发、不新开对话；默认功能测试0次，不重做S、不重跑45套或68场景。

ADDENDUM交回目录冻结。生产/测试写锁不变；完整部署前门禁仍未关闭，部署与CLK-15/16另授权/采证，原R3后续不会自动通过。

## 十四、用户授权临时补审接收 · 2026-10-20

R3-X13收件快照，实时状态只76。[授权及X接收](../../../output/jade-v2-1/R3/X/targeted-review-20261020/report.md)、[独立C报告](../../../output/jade-v2-1/R3/C/I-CLOCK-targeted/review.md)。本次需求方明确允许一名临时只读审查代理，仅解除第十三节等待指定状态，不继承到常设A/B/C派发或部署。

六文件44/44实际差异块已逐项核原断言及必要调用链，迁移新增阻断0。C开收工2015/0，18源/契约不变；X实核14文件、31引用、diff及44条定位全部匹配，完整读报告/逐块记录后接收。C/X新功能测试均0，复用原六日志107/0不计新执行。第十三节剩余语义缺口关闭，接受CLOCK“允许进入后续授权部署准备（附条件）”，不再重复整包审查。

N35九具名单元、N38手工节点非模板/真机、空动作轨迹不能单独证明负例充分等证据边界保留。原owner-sync、VIS-11、完整R3认证与撤销容量P1不关闭。临时C产物冻结，已停止；全局生产/测试锁仍false。

部署必须另行确认目标环境、完整authAccount包及授权，部署后回读整个包核对；CLK-15/16按原要求另采运行/双平台证据。此次没有云端操作，不声明已解除手机进入阻断或原R3自动进入/短信/浮层已完成。
