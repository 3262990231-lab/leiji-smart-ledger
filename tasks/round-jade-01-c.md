# 墨玉任务 JADE-01-C · C · 首轮规格与候选独立审查

## 1. 身份、版本、基线
角色按本文件；规格JADE-1.1执行补充＋JADE-1.0-T2美术；HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。
规划前逐文件状态/字节/hash见[基线清单](jade-01-baseline.json)；最终计划文件hash见[jade-01-plan-manifest.json](jade-01-plan-manifest.json)。二者都不证明实施已完成。
已有差异：AGENTS及00/10/40是新规范入口；71/72/78/79/93是角色入口；76/77是状态/交接；80是历史证据追加。未跟踪的.agents/skills，两份项目技能、ui-redesign、96—99、设计预览、PDF/PNG/output/tmp、导出/检查工具及review-r25均为既有产出；准确路径逐项在清单，不删除/覆盖/打包提交。
本次只交计划；需求方转交后先复述目标/文件/禁止项/单位与验收，X核对前只读。实时放行以C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md为准。

C必须未参与受审文件编写。当前可审的是计划包：hash固定在jade-01-plan-manifest.json；已有生产代码以jade-01-baseline.json核实。当前不存在首轮实施候选，不得写实现已通过。
实施交回后的审查由X在76另行放行，使用新建C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-candidate.json及实际diff；缺少该文件/哈希不符就只报告无法审实现，不以HEAD替代未提交候选。

## 2. 本轮唯一目标
独立检查“范围/契约是否足以执行；后来实际候选是否满足该范围”。规格审查和实现审查分别写结论，不把计划审通过升级为生产通过。

## 3. 必读
- C:/Users/180423/WeChatProjects/miniprogram-7/AGENTS.md及其开工阅读顺序。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md：当前任务与门槛。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/round-01-plan.md：完整首轮契约和范围。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/coordination.md：COORD-01至06。
- C:/Users/180423/WeChatProjects/miniprogram-7/.agents/skills/lc-jade-delivery/SKILL.md。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.mdDEV-00至03、05.1、09/10。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.mdART-00至06、09。
- 四份任务书、计划清单；实施审再读候选源码、A/B交付证据、X80记录，不能只采信作者报告。

## 4. 文件白名单与禁止项
唯一可写文件：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-01.md。
只读现有源码/规范/清单，运行不改变真实数据的检查；不要修改临时共享脚本、代码、测试、76/80、其他C报告。不提交、不部署、不创建对话、不派子智能体。
可在报告中建议修订，但不能直接改规范或实施修复；需临时探针时在报告给出内存命令，执行不落仓库文件、不写真实云数据。

## 5. 编号步骤
1. 核plan-manifest全部字节/hash。规格审检查首轮目标、路径存在/计划新建标识、单写者、协议与请求例、验收是否可执行。
2. 核当前源代码确实ok信封、本人list20条、3/2/2/3及未实现新能力；核需求方保留财务终止的决定已同步，不据旧错误格回退。
3. 计划审可先交报告第一部分后停。它不放行T2视觉、不代表作者之外的设备验收。
4. 收到X明确候选放行后，再核candidate的HEAD、全部源码/测试/规格hash和diff；候选中途变动立即退回X重新冻结。
5. 独立检查与运行首轮UI/F/R1-P用例；额外负例验证分页、跨身份缓存、双信封错误、表单离开、字号审计不会漏新类。
6. 报告第二部分逐条给规范→源文件行→输入/命令→实际→预期→影响；按必须改/建议改/存疑分类，由X分诊原作者修复。

## 6. 契约与正反例
只按计划§4，重点：ok:false优先拒绝、字符串'0'不成功；本人progress分区/复合游标/20+与1000+；云端成功才清表单；brand纯文字13px/500。
阶段导航首轮4/2/2/3有明确分阶段范围，最终4/2/2/4仍待第3轮；不得误报完整最终导航已验。暂不实现统计/notes不是首轮遗漏，但预览不能拿来伪称已实现。
正例：跨tenant锚点与不存在同错误，旧用户列表/状态机回归保留。反例：作者自测当C报告、用review-r25替代本轮、原20条切成两屏冒充分页。

## 7. 必须保留
只审本包变化及其必要影响，不擅自扩大为全部历史重构。旧DEFECT与新FAIL分开；旧C25报告属于当时基线，设备未采集不变。不能为了达成“零问题”删除存疑或无环境项。

## 8. 验收
规格阶段：逐文件存在/hash/相对链接/白名单/十项章节检查，运行`node tools/check-jade-package.cjs`与`git diff --check`；定稿时规范检查188项，但该检查器没有自动检查本计划全部内容，C仍需实读。
实现阶段：双解释器selfcheck（十套件历史418 PASS＋1 DEFECT），新增run-jade-foundation/run-jade-user/run-jade-progress三套；真正运行才写结果。任何环境不在本机可用时列未验证，不复制X数字冒充C实跑。
抽查320/375/430及实际微信/设备证据覆盖面；截图缩小只供判读，原图路径留在报告。云权限和物理设备无法验证就保持缺口。

## 9. 交付与停止
交付只认实际文件、绝对路径、字节数及命令/退出码/关键输出；禁止编造通过数。用“做了什么／产出文件路径／待确认／下一步”四行交回X后停止。不提交、不部署、不建集合、不发布、不创建对话、不派子智能体、不改模型配置、不自动接下一包。
报告C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-01.md每部分标时间、规格、SHA/hash、方法、实际命令、三类发现数量、未验证项；审完交X，不能宣布全项目或生产已通过。

## 10. 冲突报告
按“编号／HEAD或hash／文件行号／事实与复现命令／冲突规范／已排除项／需要X决定什么”报告。只暂停冲突文件，保留自己的diff，继续不受影响的已授权工作。同一环境故障只再试一次；UNKNOWN不能写PASS。

---

## 11. 实施候选放行（2026-10-05 · X）

**规格部分照旧可审；本次同时放行实施候选**——请按§1与§5步骤4–6执行（实现审查），并保持§4唯一可写文件不变。

- **候选冻结文件**：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-candidate.json`（43476 B）。含：HEAD、48项源码/测试当前字节/SHA256与相对R3的差异清单（**15项**）、58项冻结对象、A报告前缀与当前、规范/PDF/报告输入索引29项（reviewInputs；只含静态受审输入，76/77/80等易变状态文档不列入冻结hash）。
- **冻结范围**：首轮 X00/A01/P1/P3-A/P3-B/P4/P5 全部前端与测试 ＋ B00 `listMine` 本地实现（**未部署**）。相对R3只有15个源码/测试文件变化；58项冻结对象0变化；A报告只追加、原149954字节前缀逐字节保持（`4c375bbe…`）。
- **已知缺口（必须写进“没能验证的事”）**：① visual-p3 15图全量回归未闭合（X-V4环境超时，4次有界尝试后停止，已登记补跑）；② B00未部署、无真云联调；③ 无真机/320/375/430/系统大字/读屏/键盘证据；④ 用户最终视觉确认未做；⑤ 本轮之前无墨玉C报告。
- **冻结规则**：C审期间受审集合（48+58＋规范＋任务书＋PDF＋A报告）不得变动；X只在76/77/80追加状态；一旦发现候选变动，按§5步骤4退回X重新冻结。
- **报告**：唯一可写文件 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/review-jade-01.md`；按§8验收实跑双解释器selfcheck与`run-jade-foundation/progress/user/pages`（不复制X数字），并抽查P3/P4/P5实现与证据（失败toast分文案与3秒去重、历史终态黑色“完成/取消”、我的具体日期、超长“内容较长”、六面结构/字号/热区、登录/注册/绑定/取消/记录契约未变）。
- **交回**：四行格式交X；X分诊后交原作者修复，C不直接改代码、不提交、不部署。
