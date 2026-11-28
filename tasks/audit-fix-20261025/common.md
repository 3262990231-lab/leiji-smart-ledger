# AF-20261025 共用执行规则

本轮只把三次审计转成可执行任务书。产品修复尚未实施；没有派发、提交、部署或真实短信。任务书包含准确写集和验收标准，实施由对应包的新开工令承接。已有本包有效授权时直接执行，不重复索要同一批准。唯一实时状态仍是 [docs/76](../../docs/76-todo.md)。

## 1. 输入与基线

- 首次功能审计（本地未公开证据：`output/project-audit-20261025/report.md`）：BUG-01至04、UI-01至04、GAP-01至03、51套原始测试。
- 用户四图补核（本地未公开证据：`output/project-ui-audit-20261025/report.md`）：UI-S01至11。原图是用户提供的画面证据，不是本代理完成设备全流程的证据。
- 42页全量补核（本地未公开证据：`output/project-full-audit-20261025/report.md`）及逐页矩阵（本地未公开证据：`output/project-full-audit-20261025/page-matrix.md`）：F01至08、U01至05、GAP-04；F04只有事件序列模拟，原生是否双触发待核。
- 规划时387文件基线（本地未公开证据：`output/audit-fix-20261025/X/plan/baseline.json`）、原件保护指纹（本地未公开证据：`output/audit-fix-20261025/X/plan/preservation.json`）。HEAD只是提交基点，实际工作区含未提交成果；不得用checkout/reset恢复到HEAD。
- 现行 [R4所有权](../jade-v2-1/r4/file-ownership.json)及已签 [R4认证契约](../../docs/ui-redesign/v2.1/r4/auth-contract.md)保留。本轮 [所有权清单](file-ownership.json)是候选文件清单，`activeLocks=[]`，不替代开工令。

## 2. 开工、交接与冲突

1. 读AGENTS、docs/76、docs/77、本包及其明确引用，核对当前dirty、前包已接收产物和本包锁。原审计行号是定位提示，实施前以当前文件确认。
2. 仅第一次/接口改变时一次性复述目标、具体路径、禁止、接口和caseId。X核对后生成本包开工令，记录当前前像SHA、实际接收的前包SHA、批准的准确写集。新包不能借旧R4批准启动。
3. 本轮可以先接收P1链B01→A01，不等短信/条款资源。后包基于前包结果继续，不能复制旧审计源码覆盖新修复。
4. 同一路径不得同时写。[依赖图](README.md)和机器清单声明全部共享路径的先后顺序。相同作者的两个包也不能并行改同文件。任何额外文件需求先列准确路径与原因交X。
5. 作者自测后交X；C由用户已有的独立对话承接，不能以作者/本主控自检冒充独立审查。不自动发消息、创建对话或派子代理。
6. 容量P1走其既定独立任务和主体前置；新UI包不修认证撤销算法，不把个人主体当企业测试前置已满足。

## 3. 证据与状态

| 层 | 含义 | 可以证明什么 |
|---|---|---|
| DOC | 文件、接口、白名单核对 | 任务可转交、依赖和路径成立 |
| L | 实际模块与内存SDK/隔离传输 | 本地输入、逻辑、对象权限和返回结构 |
| P | 浏览器样式探针或独立预览 | 指定渲染器的布局；不等于微信显示 |
| W | 微信开发者工具编译/模拟器 | 小程序加载、原生组件与交互的相应部分 |
| D | Android/iPhone真实设备 | 当次包、设备、操作条件下的行为 |
| CLOUD | 明确授权的目标环境 | 本次真实调用/配置/部署回读结果 |
| C | 独立对话审查 | 明确候选SHA和审查范围的独立结论 |

执行状态为PASS、FAIL、NOT_RUN、BLOCKED。事实尚无证据写UNKNOWN；资源缺失写INPUT_REQUIRED，并逐字段列明。`EXIT0`不替代FAIL计数，DOC/L/P/W/D/CLOUD互不替代。一个caseId含多层时逐层记录，例如L=PASS、D=NOT_RUN，不给一个掩盖缺测的总PASS。

代理资料/绑定失败：本地缺`tenant_settings`能复现同现象，真实云根因仍UNKNOWN。先修用户可理解的失败和读取恢复；只有取得同一目标环境的真实返回及资料证据才可关根因。禁止自动补集合、造资料或放宽鉴权。部分所谓“读取”入口包含认证刷新副作用，执行真实核验前需识别，不以只读名称扩大操作授权。

## 4. 回归基线与命令

原审计基线：51个无参runner，48个EXIT0；另外3个已定位为夹具/旧断言/中止问题。`owner-sync`27/1；`jade-user`102/10；`settings`前6例通过、AUTH-04失败后余5例未运行。三参数信封books 9/0、statistics 15/0、customers 14/0。双PowerShell各FAIL0/WARN2；VIS-11未完成。以上是原审计结果，不是本任务书制作时重新跑过。

各包新runner由本包创建；尚不存在时不得记PASS。对高影响的资料写入、权限、幂等和异步状态，用实际模块/内存SDK做有反例的测试；不为简单文案、间距写复刻实现的单元测试，视觉项用指定截图/布局测量验收。

源码修改后的必要检查：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
git diff --check
```

云函数包同时按仓库要求运行`node tools/local-test/run-cases.js`、`node tools/local-test/run-features.js`、`node tools/local-test/run-pages.js`，并跑本包第8节定向套件；原已知DEFECT保留原因，不算新回归。必要脚本缺失、命令中止和FAIL都记录。最终X02按原测试清单（本地未公开证据：`output/project-audit-20261025/test-results.json`）逐项复跑51套，另跑三个参数场景；新增定向套件在此之外追加，不偷换成“总共仍51套”。

```powershell
node tools/local-test/jade-v2/run-cloud-envelope.js books
node tools/local-test/jade-v2/run-cloud-envelope.js statistics
node tools/local-test/jade-v2/run-cloud-envelope.js customers
```

旧审计`diagnose.cjs`的部分断言以“缺陷仍存在”为PASS，只作复现参考。修复后写相反的业务期望到新runner，不改旧日志或用旧脚本全绿要求把bug改回来。

本轮文件核对命令：`node output/audit-fix-20261025/X/plan/verify-plan.cjs`。加`--check-baseline`只供修复前确认原源码未动；产品修复开始后不能拿旧387文件相等作为通过条件。

## 5. 交付格式

每包只写自身证据目录，提交report.md、changed-files.json、test-results.json、manifest.json及原stdout/exit日志。manifest至少含相对路径、字节数、SHA-256；changed-files记录前后值，新增文件前像为null。报告标出实际基线、上游输入、真实改动、逐caseId各层状态、剩余缺口和停止点。

写JSON时示例中的值必须换成实测值，不能复制为验收结果：

```json
{"caseId":"AF-A01-01","layer":"L","status":"NOT_RUN","command":null,"log":null,"candidateSha256":null,"reason":"任务书目标用例，尚未实施"}
```

X核对文件确实存在和字节/SHA后接收。完成只交回，不自动续包。修改范围外dirty保留；发现其他问题登记交X，不顺手扩大修复。
