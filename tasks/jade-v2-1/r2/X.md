# R2-X · 规格冻结、复验与接收

## 1. 身份、版本、基线

X；JADE-V2.1-R2-20261015。本次用户授权的是本轮计划落地，遵守X职责不越入A/B。取证HEAD=e0d801b72b6178b741bbb2345d4829c5730fbf8d，实际工作区取[baseline](../../../output/jade-v2-1/R2/X/baseline.json)。后续接收重新计算基线，不以HEAD覆盖dirty。

## 2. 本轮唯一目标

把九项用户反馈映射为可执行/可验收的增量规格、认证契约和四线任务书，保存实际复验及文件指纹。当前出口是规范包，不是生产问题已修复。

## 3. 必读文件及章节

AGENTS开工/硬规则/协作；docs/76当前、77当前、10技术版本登记；[R2入口](../../../docs/ui-redesign/v2.1/r2/README.md)全部；R2验收报告E01—04、patch-spec UI00—06、auth-contract AUTH00—08、numeric N00—32；统筹COORD00—08；原API-A/M/P的未替换部分。

## 4. 允许与禁止

准确30路径见[file-ownership.json](file-ownership.json)的owners.X；只能增量改规范、任务、入口、Skill；证据只写output/jade-v2-1/R2/X。禁止生产源码/既有测试/其他批次产物、云数据、部署、迁移、提交、发布。A/B/C独立对话不能工具自动派发。保护原三件dirty启动修复；不能把既有docs76/77/80未提交记录清掉。

## 5. 编号步骤

1. 冻结实际HEAD、dirty和保护指纹，声明无法读取的目录，不能将权限失败隐去。
2. 复跑原三组测试，保存stdout/stderr/退出码；补四个真实模块反例；区分员工真实点击未复现。
3. 落九项映射、菜单、30用例、认证请求响应/错误/并发/重试、A/B准确路径、C-S/I入口。旧冲突段明确标历史，不删除证据。
4. 同步技术/美术/开发/协作和Skill路由，Skill不复制整本规格；入口引用可解析。
5. 双PS自检、Skill校验、引用/权限交集/UTF8检查；逐个保存原始结果。作者自检不得写C已审。
6. 输出前后清单与SHA，检查非白名单漂移和HEAD不变；更新docs76/77/80后再出最终manifest。
7. 交回C-S任务给需求方；不自动发送，不实施认证。后续用户交回C/A/B材料时另做接收，不靠本包预先签通过。

## 6. 接口与数字

新认证契约是待C审候选，普通续期authVersion增量0、10min/2h/12h不变；只读最多重试1、已发写自动重放0。菜单admin6、finance5；原测试52绿与四反例失败不得混在同一“全绿”总数。

## 7. 必须保留

旧14项/七包/21包历史、PDF/PNG/预览、独立C缺层及原云权限闸门；品牌13px/500、全部原字号。员工后端不凭未确认根因扩面。

## 8. 验收命令及预期

```text
node output/jade-v2-1/R2/X/evidence.cjs tests
node output/jade-v2-1/R2/X/probes.cjs
node output/jade-v2-1/R2/X/validate.cjs
node output/jade-v2-1/R2/X/evidence.cjs verify
git diff --check
```

tests：三组52/0，双PS退出0（WARN如实记）。probes：原实现四条acceptanceMet=false，退出0表示采集完成；实施后不可继续把红证当绿。validate：引用、编码、所有权交集和路径检查0错误；verify：未经允许漂移0、HEAD不变。Skill官方校验命令及实际解释器写日志，不用手工frontmatter检查冒充官方通过。

## 9. 交付及停止

R2规范5份、任务5份＋所有权JSON、更新入口/Skill、X report/manifest/changed-files/baseline/原始日志。四行：做了什么／产出绝对路径+字节+SHA／待确认或未测／下一步。规范完成即停在C-S待转交，不代A/B编程。

## 10. 冲突上报

X无法替用户决定扩大业务或授权云操作。认证新问题交C建议后修订版本，员工未知根因留未验证；其他依T1格式记录，不悄改范围或编造环境成功。
