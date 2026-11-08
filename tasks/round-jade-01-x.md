# 墨玉任务 JADE-01-X · X · 首轮冻结与复验

## 1. 身份、版本、基线
角色按本文件；规格JADE-1.1执行补充＋JADE-1.0-T2美术；HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。
规划前逐文件状态/字节/hash见[基线清单](jade-01-baseline.json)；最终计划文件hash见[jade-01-plan-manifest.json](jade-01-plan-manifest.json)。二者都不证明实施已完成。
已有差异：AGENTS及00/10/40是新规范入口；71/72/78/79/93是角色入口；76/77是状态/交接；80是历史证据追加。未跟踪的.agents/skills，两份项目技能、ui-redesign、96—99、设计预览、PDF/PNG/output/tmp、导出/检查工具及review-r25均为既有产出；准确路径逐项在清单，不删除/覆盖/打包提交。
本次只交计划；需求方转交后先复述目标/文件/禁止项/单位与验收，X核对前只读。实时放行以C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md为准。

## 2. 本轮唯一目标
把A01/B00/A02变成有真实依赖、可验收且可追溯的一轮，维护门槛和分层证据。不代A/B开发业务，不代C独立审查。

## 3. 必读
- C:/Users/180423/WeChatProjects/miniprogram-7/AGENTS.md及其开工阅读顺序。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md：当前任务与门槛。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/round-01-plan.md：完整首轮契约和范围。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/coordination.md：COORD-01至06。
- C:/Users/180423/WeChatProjects/miniprogram-7/.agents/skills/lc-jade-delivery/SKILL.md。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.md：DEV-00至10，尤其DEV-03/05/09及JADE-1.1补充。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.md：ART-00至09。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/77-handover-x.md及C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-r25.md：历史状态需辨别。

## 4. 文件白名单与禁止项
可写且单一写入者：
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/round-01-plan.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/10-tech-design.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/50-test-cases.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/77-handover-x.md
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/80-verification.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-x.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-b.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-c.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-baseline.json
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-plan-manifest.json
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-candidate.json
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-candidate.patch
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-x.md
本次先交计划及快照；candidate和实施交付报告须真实产出后再建。baseline创建后只读保留，禁止把实施后hash覆盖成开工基线；后续升级另建版本并修任务指针。计划manifest同样定版后不静默覆盖。
后续工具范围仅C:/Users/180423/WeChatProjects/miniprogram-7/tools/selfcheck.ps1第11项action映射：在A实际调用listMine后登记真实映射并纠正pendingRecords旧遗漏，不改变检查强度。此工具本次规划不改。
禁止改A/B源码、C报告、项目配置、其他线历史文件或他人未提交产出。提交/部署执行仍需对应授权，本任务书不是授权替代。

## 5. 编号步骤
1. 读基线、真实代码和C历史报告；核T2视觉确认与未采集项。
2. 核对本次用户“老板＋财务终止”决定；冻结分页及双信封，不再问消费定义。
3. 将A/B复述逐项对照白名单和契约；G0只对已闭合范围放行，在76登记。
4. A01与B00可并行；B交回后核代码/测试/字节/差异，缺输出退回；再放行A02接入。
5. A交回后按同一候选跑回归、微信编译；如获云权限，只部署oilRequest并回下载index.js/package.json逐字节MATCH，再做真实本人分页及越权拒绝。未授权就交清楚的代码结果与云缺口。
6. 生成candidate.json及实际diff：完整HEAD、规格、全部改动/新增文件的绝对路径/字节/hash、基线hash、测试输出索引、环境、未验证项。不得只存一个口头SHA或本地自测结果。
7. 用户转交C；X只复验，不发送跨对话消息。C报告回来按前端/后端/规格分诊给原作者。修复后重新冻结候选，补差异审查。
8. 更新76/80，交需求方做本轮设备体验；未完门槛与代码交付分开。

## 6. 契约与正反例
严格按计划§4。正确：ok:true与code:0各自成功，旧ok:false优先失败；申请100升→只新增本人申请；历史翻页超过20条可到末页。
错误：只隐藏财务统计入口当权限通过；把原20条本地切页称“历史完整”；把C25报告当墨玉审查；先部署B02再让旧前端崩溃。
新统计金额为分、旧订单金额为元；此轮不接statistics/staffNote。终止保持admin+finance，确认仅admin。

## 7. 必须保留
第25轮提交、云MATCH、模拟器和未采集真机分别留档。旧419项覆盖、DEFECT=1、欠款2500、软删除、既有订单状态/确认、代理审批、用户角色来源不变。已有282个脏文件不reset、不清理。

## 8. 验收
基线：双解释器exit0/FAIL0/WARN1；40/25/152/11/61/41/43/12/7/26 PASS，合计418＋DEFECT1=419。
实施时运行双解释器selfcheck（已含十套件）、新增三个jade测试、git diff --check；新增测试文件未创建不得称已通过。解释新增WARN，不能掩盖或降低基准。
按计划§5覆盖F-01/02/03/07/11/12、首轮部分F-10与V项；真实云、微信和设备另列。C的独立报告必须实际存在，且候选hash匹配。

## 9. 交付与停止
交付只认实际文件、绝对路径、字节数及命令/退出码/关键输出；禁止编造通过数。用“做了什么／产出文件路径／待确认／下一步”四行交回X后停止。不提交、不部署、不建集合、不发布、不创建对话、不派子智能体、不改模型配置、不自动接下一包。
X在用户另行授权提交前只保留可审阅差异；不以Git负责人的角色默认获得提交/部署授权。

## 10. 冲突报告
按“编号／HEAD或hash／文件行号／事实与复现命令／冲突规范／已排除项／需要X决定什么”报告。只暂停冲突文件，保留自己的diff，继续不受影响的已授权工作。同一环境故障只再试一次；UNKNOWN不能写PASS。

