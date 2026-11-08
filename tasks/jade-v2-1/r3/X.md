# R3-X01 · 固定现状、根因证据与R3规范/准确任务/数值标准；不把规范完成冒称手机已能进入。

## 1. 角色、版本、基线

X；JADE-V2.1-R3-20261019；HEAD e0d801b72b6178b741bbb2345d4829c5730fbf8d＋[实际开工指纹](../../../output/jade-v2-1/R3/X/baseline.json)。每次正式接包重新采dirty/SHA，不能用HEAD覆盖未提交。门槛：用户已批准R3计划；只规范/本地取证，无A/B生产写权。

## 2. 唯一目标

固定现状、根因证据与R3规范/准确任务/数值标准；不把规范完成冒称手机已能进入。

## 3. 必读准确范围

先读AGENTS、docs/76、docs/77和[本轮入口](../../../docs/ui-redesign/v2.1/r3/README.md)。README全部；acceptance-report E01—05；cloud-checklist CLOUD00—03；auth-contract AUTH00—06；patch-spec UI00—05；numeric N00—31；统筹COORD00—08。

## 4. 允许与禁止文件

[file-ownership](file-ownership.json)的packages.R3-X01是精确清单；允许不等于需要全改，前置没满足只能只读。

```text
AGENTS.md
docs/10-tech-design.md
docs/40-agent-workflow.md
docs/76-todo.md
docs/77-handover-x.md
docs/78-handover-a.md
docs/79-handover-b.md
docs/80-verification.md
docs/ui-redesign/art-direction.md
docs/ui-redesign/development-plan.md
docs/ui-redesign/coordination.md
docs/ui-redesign/v2.1/README.md
docs/ui-redesign/v2.1/api-contracts.md
docs/ui-redesign/v2.1/patch-spec.md
docs/ui-redesign/v2.1/numeric-acceptance.md
docs/ui-redesign/v2/page-catalog.md
tasks/jade-v2-1/README.md
.agents/skills/lc-jade-art/SKILL.md
.agents/skills/lc-jade-art/agents/openai.yaml
.agents/skills/lc-jade-delivery/SKILL.md
.agents/skills/lc-jade-delivery/agents/openai.yaml
docs/ui-redesign/v2.1/r3/README.md
docs/ui-redesign/v2.1/r3/acceptance-report.md
docs/ui-redesign/v2.1/r3/cloud-checklist.md
docs/ui-redesign/v2.1/r3/auth-contract.md
docs/ui-redesign/v2.1/r3/patch-spec.md
docs/ui-redesign/v2.1/r3/function-entry-audit.md
docs/ui-redesign/v2.1/r3/numeric-acceptance.md
tasks/jade-v2-1/r3/README.md
tasks/jade-v2-1/r3/X.md
tasks/jade-v2-1/r3/B01.md
tasks/jade-v2-1/r3/A01.md
tasks/jade-v2-1/r3/A02.md
tasks/jade-v2-1/r3/B02.md
tasks/jade-v2-1/r3/A03.md
tasks/jade-v2-1/r3/C.md
tasks/jade-v2-1/r3/file-ownership.json
```

证据限output/jade-v2-1/R3/X/本包子目录。禁止其他作者、旧R2证据、app.wxss全局字号、context-v2副本/业务权限、真实经营数据、提交部署和自动派发。新增路径需X更新写集，不能使用“相关文件”扩权。

## 5. 编号步骤

1. 保存真实HEAD/dirty及所有受保护输入SHA；保留旧R2冻结契约和输出。
2. 完成只读源码依赖清单及本地反例；云通道不可用如实BLOCKED，不启动会触发认证写的App冒充只读。
3. 落规格/入口/任务/用例/角色写集；记录新认证待C-S。
4. 验证引用/UTF8/所有权及前后漂移，运行既有专项和双PS，保留超时/失败原件。
5. 按根因和实际授权向用户交B01或云处置清单；不自动派发；手机出口没过则停止生产阶段。

## 6. 接口、字段、单位与例子

contextReady与persistenceState分离；OTP新接口仅候选；失败证据不能只有泛化服务不可用文案。 正例：有效context但persistence needsRetry可进入并提示；反例：仅登录返回session而context失败不得进入。任何测试假材料只在内存生成，不作为真实账号。

## 7. 保留行为

纯文字品牌13px/500、墨玉与原字号、五岗位权限、订单/券/欠款/账本规则、退出outbox及受限浏览保持。旧报告/PDF/预览保留。未部署/未发短信/未真机不能写已通过。

## 8. 验收命令与预期

```text
node output/jade-v2-1/R3/X/evidence.cjs inventory
node output/jade-v2-1/R3/X/probes.cjs
node output/jade-v2-1/R3/X/evidence.cjs tests
node output/jade-v2-1/R3/X/evidence.cjs selfchecks
node output/jade-v2-1/R3/X/evidence.cjs validate
node output/jade-v2-1/R3/X/evidence.cjs verify
git diff --check
```

probes的P01旧实现acceptanceMet=false、P02/P03控制通过；退出0表示采证完成。validate错误0、verify未授权漂移0/HEAD不变。tests首次综合自检60秒超时，selfchecks异步重跑保留原日志；脚本不得覆盖已交付证据，后续复验另开自己的证据目录。专项/PS原样记录，不把超时计通过。修改完成另跑git diff --check及双PowerShell selfcheck；首次根因不明确时不得为过测试删除断言。

## 9. 交付与停止

output/jade-v2-1/R3/X/内report、baseline、source-inventory、probes、test-results、validation、changed-files、manifest及原始日志。后续X02仅在用户转交真实证据/授权后按cloud-checklist复验，不自动续包。 固定四行：做了什么／绝对路径+字节+SHA／待确认或未测／下一步。完成本包交回X，不自动接后包；用户独立对话由用户转交。

## 10. 冲突与回执

首次/接口变化先复述：任务ID、目标、文件、禁止、契约/单位、caseId、保护SHA、停止点，等X核对。报告格式：`R3-X-序号｜问题｜文件:行｜期望/实际｜最小复现｜影响用例｜拟改路径｜是否安全/云授权变化｜等待X裁定`。
