# R2-C · 独立安全前置与整批实现审查

> **当前明确阶段：R2-C-I（实现），R2-A-TEST-RECEIVE-20261016签发，待需求方转交。** 本阶段不再询问S/I；核[候选指纹](../../../output/jade-v2-1/R2/X/A-test-receive-20261016/candidate.json)后直接执行§11。S审原件保留，本次只读审本轮整批实现/测试，并单列W/CLOUD/D缺层；不是原V2.1 C01-I最终验收完成。

## 1. 身份、版本、阶段

独立C，JADE-V2.1-R2-20261015。需求方每次明确S（契约）或I（实现）；未指定先确认，不自行越阶段。不能由本规范作者或实现作者自称独立C。旧C01-S/R1不覆盖新增refreshContext。

## 2. 本轮唯一目标

S：确定新认证候选契约是否足以安全实施，给允许/退回及逐条依据。I：A/B实际交付后整批审本轮九项和旧回归，不逐个UI小改分轮；与原V2.1 C01-I统筹。S通过不是实现或云验收通过。

## 3. 必读文件及章节

AGENTS、docs/76、R2 README、[auth-contract](../../../docs/ui-redesign/v2.1/r2/auth-contract.md)00—08全部、原API-A1—A4、R2 UI00—06、R2数值N00—32、owners JSON、A/B任务和实际报告。S至少读现行authAccount index/session/device-grant/context-v2、session-state/cloud/app/index真实恢复链；I另外读实际diff、WXML和全共享组件调用方，不只作者摘要。

## 4. 允许与禁止

只写output/jade-v2-1/R2/C下本阶段报告/日志/指纹/结果；owners.C生产路径为空。可运行不写生产的检查。禁止修A/B代码、X规范、待办、旧C证据，禁止自动建云数据或部署。需复现实验脚本写自身目录，不改作者用例制造通过。

## 5. 编号检查

1. 固定实际HEAD/dirty/输入文件SHA，对比X清单。读不全、输入漂移标缺证，不能原样沿用旧批准。
2. S逐条核：身份范围/旧会话/可信来源；TTL与实际响应；同身份不增全局版本；撤权竞态与grant链；签发丢响应/无明文持久化；重签限流/长期关联增长；单飞与已完成错误；只读精确白名单/写不重放；浏览限制/迟到结果。每条写证据及是否阻断。
3. S若不明确则退回具体条款和最小建议，不替X编辑；通过时明确写“允许实施的规格版本和auth-contract SHA”，交X复核。只批这个契约，不声称任何UI已修。
4. I逐项查九项反馈→实际diff→数值case。独立重跑关键反例和A/B专项；检查测试真实模板节点，不添加原模板不存在dataset；旧断言迁移是否削弱安全。
5. I查正常员工实际点击证据，不能把待同步样本代替正常员工；查接单导航0/弹层锁、金额图首次0且不自动加载历史、菜单6/5/5、brand13/500。
6. 核CLOUD、微信、Android/iPhone原始证据与实现SHA，未测分列。作者方法调用、静态截图、自述或旧部署不替实操。
7. 交严重性/规则ID/路径:行/复现/预期实际/建议；同批审查，不为每一行重开轮次；X负责裁定和改规范。

## 6. 数值与接口重点

R2-N01—30全可追溯；S至少覆盖AUTH08全部检查点。两个ExpiresAt为Unix毫秒；10min/2h/12h，正常续期authVersion增量0；已发业务写自动重放0；refresh错误不冒充无账号。财务禁改岗位，不能停用自己或跨租户。

## 7. 必须保留

独立性、原始证据、阶段边界及历史责任；不替用户操作生产数据，不因时间紧免安全前置。不将源文件行号当永恒，引用当次SHA/实际行号。

## 8. 检查命令与预期

S：重跑X probe及三组旧测试可只读核反例；按需写自身契约反例器具；输入hash全部匹配或列出变更。

I：独立运行A/B §8对应专项、全量回归隔离到 `output/jade-v2-1/R2/C/I/full-regression`（须核run-all --output-dir支持）；双PS selfcheck；git diff --check；对实际WXML/消费者做事件矩阵。期望FAIL0且无被隐瞒skip；W/CLOUD/D按实际证据分别裁定，不以L推定。

## 9. 交付与停止

S交C/S/security-review.md、input-fingerprints.json、test-results.json、manifest.json和logs；I交C/I/implementation-review.md及同类附件。每件绝对路径、字节和SHA。四行交回X，不修作者文件、不自宣布整项目关闭，不自动给其他对话发消息。

## 10. 冲突处理

规格有矛盾/源码不同/缺测试环境，明确“需X修订／输入漂移／未验证”，不能默选宽权限分支。任何安全阻断都阻止相关认证实施；不受影响的UI可由X另行判断放行，C不能替X发生产任务。

## 11. R2-C-I明确派遣与候选（2026-10-16）

本次由X签发R2整批实现审查，需求方将本任务转交即为明确I阶段；不重复做S，也不需要作者再交开工回执。A/B本地交付和A定向修订均已收件，X亲跑总页201/0、七套160/0、双PS EXIT0/FAIL0/WARN2。候选不是一个新提交：HEAD仍e0d801b72b6178b741bbb2345d4829c5730fbf8d，加candidate.json逐文件SHA所指未提交工作区。禁止reset/checkout HEAD覆盖启动修复。

**输入与校验**：读取[X接收报告](../../../output/jade-v2-1/R2/X/A-test-receive-20261016/report.md)、[X迁移核对](../../../output/jade-v2-1/R2/X/A-test-receive-20261016/audit.md)、[候选](../../../output/jade-v2-1/R2/X/A-test-receive-20261016/candidate.json)和本包manifest。candidate的sourceFiles/specAndTasks/evidenceInputs为本次固定输入；informationalDocs是协调状态参考，不把后续状态更新当生产漂移。先重算固定输入，差异具体列明，不能用旧C-S批准替代实现审。旧A/旧X清单中的run-pages旧SHA是获准迁移前像，当前该文件以test-revision及本次candidate的003e4358…为准，不能把这项已批准替换误报为未知漂移。原认证契约14907 B/42cc7419b02054493665ecbd26cb3671cc97a33e2df1809871bebb802849792e保持。

**审查覆盖**：按原§5—8一次审R2九项/30用例、A31原实现+B7实际改变源+1个正式总页测试修订及共同依赖；测试器具本身在受审集中。A的diff-vs-head含三件已有启动修复，须结合implementation/source-changes.json、X原baseline与受保护三件说明区分；B before/changed-files以及A新runner-before/diff均保留。不得把HEAD diff全部算新R2写入，也不得漏掉新文件。

重点核：同身份续期/两期限/旧会话重建、撤权及grant关联增长、单飞/已完成错误/迟到结果、浏览权限、9+1只读白名单逐动作副作用与三个statistics已发0重放、原始WXML节点/全部tap-feedback消费者、员工命中/能力理由、接单弹层锁和导航0、菜单6/5/5与品牌13px/500、金额图0及手势加载历史边界。把A新201用例中的精确请求计数/负例和原断言迁移也纳入独立核验，不能只看PASS总数。

**已知缺证待裁定**：R2-B-02的长链720context/25session撤销需1492文档操作；人工40上限注入回滚不等于云SDK可提交。核当前实现是否已存在可复现阻断、或需真实容量/冲突/撤销后拒绝证据；分别裁定严重性与影响，不按X数字预设非阻断。员工真实实点、微信运行/W视觉、真实云/索引/SDK、Android/iPhone均无本轮新证据，逐项标未验证而不是0/PASS。允许先完成能读能跑的实现审，不因缺云环境跳过源码/本地检查；这些缺层仍阻止整包验收。原V2.1 C01-I最终结论未在本次代签，涉及旧14项仅列影响和后续联合缺口。

**输出隔离与命令**（只写output/jade-v2-1/R2/C/I，存在历史文件先另建子目录保护）：

```text
node tools/local-test/jade-v2/run-all.js --output-dir output/jade-v2-1/R2/C/I/full-regression
node tools/local-test/jade-v2-1/run-r2-pages.js
node tools/local-test/jade-v2-1/run-context-refresh.js
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
git diff --check
```

X已源码确认run-all支持--output-dir；它目前是旧30套/90目标汇总，未列两份新R2 runner，必须另外运行并映射R2-N01—30，不能靠旧90覆盖冒称R2全覆盖。新R2 runner不要传指向A/B目录的--emit；用stdout/stderr原始日志保存到C/I，不运行会覆盖X01的无参run-all，也不跑A/B evidence/seal来改作者产物。自己的补充反例器具只写C/I。真实云/SDK/索引/设备操作仍未由本次签发授权，不读写真实账号数据。

交回implementation-review.md、input-fingerprints.json、test-results.json、manifest.json及原始日志；每条问题含规则ID、当前源行/SHA、复现、预期/实际、严重性与影响层。审查结果明确“实现层阻断几项/未验证几层”，不能写整包已验收。完成即交X，不改A/B/X产物、不自提交、部署、发消息或续审其他包。

## 12. R2-C-I交回接收：证据补正与复审分开（2026-10-16）

X按R2-CI-TRIAGE-20261016核759/759固定输入及C清单22/22，独立复跑30套819/8；发现C间接五日志指纹不符与聚合漏计。接收已完成部分审查及阻断结论，不认定全覆盖完成。详细[C补正交接](../../../output/jade-v2-1/R2/X/C-I-triage-20261016/C-handoff.md)仅允许写I/correction-20261016；原I原件保留。可依据封存日志/源码诊断补正数据和分类，不在A四文件活动修改期间采样完整候选。

R2-XCI-01未知岗位自跳转与R2-B-02仍阻断；其余旧用例失败经X分诊有夹具/时序/模板原因，交A修订后再独立核。9+1逐动作调用链副作用、W/云/设备及原C01-I缺层不代签。下一轮实现复审尚未签发，待A/B交回由X钉新候选后另转交，不能据§11旧candidate自动续审或修作者文件。

## 13. R2-C-I-R1明确派遣（2026-10-16）

X按R2-AB-RECEIVE-20261016接收A四文件与B设计，核到原补正目录7直接引用及30日志指纹。现明确签发[C-I-R1交接](../../../output/jade-v2-1/R2/X/A-B-receive-20261016/C-I-R1-handoff.md)，需求方转交即可按I-R1执行，不重复开工回执。新[candidate](../../../output/jade-v2-1/R2/X/A-B-receive-20261016/candidate.json)替代旧候选作固定输入；HEAD未变，四个A新SHA获准，不reset。A/B生产/正式测试全部冻结。

当前实现复审与B容量设计意见分别交implementation-review/design-review，输出仅C/I/R1-20261016，不覆盖I或correction。补齐9+1完整副作用、三统计0自动重放、实际事件与消费者及原矩阵；未知环境分层保留。设计方向选择不等于新契约或实现批准，本任务不自动变为C-S；R2-B-02继续P1直到新机制与真实容量/并发证据具备。VIS-11需要真实码/素材证据，不伪造静态覆盖。完成交X，不云写、不提交部署。
