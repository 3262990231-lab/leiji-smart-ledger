# 墨玉任务 JADE-01-B · B · 用户进度真实分页

## 1. 身份、版本、基线
角色按本文件；规格JADE-1.1执行补充＋JADE-1.0-T2美术；HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。
规划前逐文件状态/字节/hash见[基线清单](jade-01-baseline.json)；最终计划文件hash见[jade-01-plan-manifest.json](jade-01-plan-manifest.json)。二者都不证明实施已完成。
已有差异：AGENTS及00/10/40是新规范入口；71/72/78/79/93是角色入口；76/77是状态/交接；80是历史证据追加。未跟踪的.agents/skills，两份项目技能、ui-redesign、96—99、设计预览、PDF/PNG/output/tmp、导出/检查工具及review-r25均为既有产出；准确路径逐项在清单，不删除/覆盖/打包提交。
本次只交计划；需求方转交后先复述目标/文件/禁止项/单位与验收，X核对前只读。实时放行以C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md为准。

本包B00是从UI-02/F-02验收反推的必要补齐：现有本人list只有20条，源码无分页。不是已实现B01统计或B03备忘。

## 2. 本轮唯一目标
新增oilRequest.listMine只读分页，使用户能看到完整本人当前/历史申请；不改变任何写操作和旧list响应。

## 3. 必读
- C:/Users/180423/WeChatProjects/miniprogram-7/AGENTS.md及其开工阅读顺序。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md：当前任务与门槛。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/round-01-plan.md：完整首轮契约和范围。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/coordination.md：COORD-01至06。
- C:/Users/180423/WeChatProjects/miniprogram-7/.agents/skills/lc-jade-delivery/SKILL.md。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.md：DEV-00/01/02/03/09/10。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/10-tech-design.md：requests、oilRequest、身份/tenant、软删除相关契约。
- C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js、C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-requests.js、C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/mock-cloud.js：只读既有规则和测试。

## 4. 文件白名单与禁止项
只允许写：
- C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js：新增listMine及其私有辅助，不改旧action行为。
- C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-progress.js：新增独立行为测试；局部替身仅用于新查询能力。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-b.md：新增交付与索引说明。
package.json依赖保持，不加库；不改前端、utils、共享mock、旧测试、selfcheck、76/80、模型配置；不部署、不建集合/索引、不改真实记录。

## 5. 编号步骤
1. 复述计划§4.3的完整请求/响应/错误和样本；X核对后实现。
2. 新action在自身入口重新校验有效user、非deleted、is_active、当前tenant；不承袭旧platform跨租户兜底。拒绝保留授权字段。
3. 固定current/history状态集合；服务端本人+tenant条件后做created_at DESC,_id DESC复合keyset，pageSize+1判末页，不能先截20/1000再分组。
4. 构造/校验游标并在可信scope内查锚点，不含openid/tenant。失败统一不可用码，不泄露别人对象存在性。排序日期合法性失败报告脱敏异常，不返回截断成功。
5. 用现有客户toPublicRequest白名单返回；不从内部处理分支取客户不该看到的字段。不增加写库/修历史数据。
6. 独立测试覆盖下表，原十套件重跑；给出索引查询说明与尚未做的云端验证。

## 6. 契约与正反例
完整定义固定为C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/round-01-plan.md§4.3，不另定list分页字段。
请求：`{action:'listMine',section:'history',pageSize:20,cursor:null}`；默认20、最大50；current=pending/accepted，history=done/cancelled/terminated。
响应：`{ok:true,data:{schemaVersion:1,section:'history',list:[],hasMore:false,nextCursor:null}}`；非空list复用现有客户字段（_id、amount升、expect_at、remark、status、公开时间等）。错误`{ok:false,code,message}`，code为FORBIDDEN/INVALID_PARAM/INVALID_CURSOR/INTERNAL；旧create等继续原有信封。
游标v/section/anchorId/anchorCreatedAt，base64url、最多1024字节；先校验格式及参数，再在可信本人/tenant下找anchor核时间。无签名不意味着信任游标授权；它只能选本人翻页位置。无效/跨用户/跨租户锚点同码。
正例：45条history、20/20/5，末页hasMore=false、无重漏；1105条在有序全翻后条数/ID集合相同；同created_at按_id稳定。
反例：把其他用户cursor套入可读其数据；current混done；staff借listMine读全部；将旧limit改1000就声称支持完整历史。

## 7. 必须保留
旧list（含管理筛选/详情）及create/updateStatus/updateExpectAt/备注/编辑所有行为不变；DEBT_LIMIT=2500；终止admin+finance且原状态；仅本人pending可取消；confirm和原记录来源口径不变。新只读action不扩大旧平台权限，不修旧平台机制。

## 8. 验收
基线418 PASS＋1旧DEFECT=419；REQUEST61，旧cases40＋1DEFECT。运行双解释器selfcheck（含十套件）及`node tools/local-test/run-jade-progress.js`、`git diff --check`；FAIL0/exit0，报告真实新增用例数。新action尚未被A调用时新增映射WARN需说明，不删除检查。

| ID | 必测 |
| --- | --- |
| R1-P01 | user仅本人同tenant；其他三角色/无身份/无tenant/停用/注销拒绝 |
| R1-P02 | role/owner/openid/tenant/scope等伪造保留字段拒绝，无字段泄漏 |
| R1-P03 | 空current/history分别返回正确空页 |
| R1-P04 | 21/45/1105条完整翻页；total ID集合无重漏，不是默认页数 |
| R1-P05 | 同毫秒多条依_id排序跨页稳定；pageSize1/20/50 |
| R1-P06 | section/size非法，游标坏编码/过长/版本/section不符 |
| R1-P07 | 其他用户/租户/不存在锚点统一INVALID_CURSOR，不输出身份 |
| R1-P08 | 新单创建后按返回ID可通过原detail取到，取消后两区刷新归属正确 |
| R1-P09 | 翻页期间账号停用/迁租户，旧游标不绕过新校验 |
| R1-P10 | 日期异常/数据库失败不回空成功；旧action回归、零写入副作用 |

内存替身不证明CloudBase查询/索引/并发语义。授权真云后由X验证真实同时间边界与越权、逐文件MATCH；无真云保持未验证。

## 9. 交付与停止
提交给X的报告包含本包三个文件的绝对路径/字节数、基线/差异、每项用例实际输出、云函数清单仅oilRequest、候选索引字段与执行限制。代码未部署必须明写。
交付只认实际文件、绝对路径、字节数及命令/退出码/关键输出；禁止编造通过数。用“做了什么／产出文件路径／待确认／下一步”四行交回X后停止。不提交、不部署、不建集合、不发布、不创建对话、不派子智能体、不改模型配置、不自动接下一包。

## 10. 冲突报告
按“编号／HEAD或hash／文件行号／事实与复现命令／冲突规范／已排除项／需要X决定什么”报告。只暂停冲突文件，保留自己的diff，继续不受影响的已授权工作。同一环境故障只再试一次；UNKNOWN不能写PASS。

