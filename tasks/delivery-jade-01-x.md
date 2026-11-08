# JADE-01 · X阶段验收报告：A01与B00

日期：2026-10-04。HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。规格：JADE-1.1执行补充／JADE-1.0-T2美术。本报告先验收A01/B00代码，再按需求方后续指令导入图标并出A任务补丁；图标导入单独取证，不回写本次代码快照。

## 1. 裁定与边界

**A01公共基础、B00本人分页通过X本地代码复验（G2）。** B00作为A02接入的代码依赖已满足；A02用户页面、真实云联调、视觉验收及整轮完成均不在本次通过范围。

原A首次复述已经X核对；B请求/响应、元/升、权限及原A代码白名单不变。后续材料补丁用于将旧图标复用改成指定图库接入，不要求重复确认同一份首次复述。具体执行顺序以76及图标补丁为准。

本报告是X复验，不是C独立审查。没有提交、部署或真实数据库写入。保留老板＋财务终止、仅老板确认、欠款2500及旧订单状态规则。

## 2. 实际交回与文件核对

| 交付 | X实核结果 |
| --- | --- |
| A报告 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md` | 23986 B；报告列24份源码/测试的字节与SHA256全部匹配，均在原A白名单；本次只交A01 |
| B报告 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-b.md` | 21955 B；后端56760 B、独立测试30136 B均匹配；含报告共3个文件符合原B白名单 |
| 原计划manifest | 11/11不变；没有覆盖原任务书、规划前baseline和开工baseline |
| 开工140文件差异 | 19个文件变化，全部属于A/B交付；其余121个hash不变；新源码/测试另7个，共26份源码/测试 |
| B旧行为 | 移除新私有块与listMine分发后，旧oilRequest正文与HEAD逐字符一致（统一换行）；没有借新action修改旧动作 |
| A原基准 | 152个PAGE ID及12个SESSION ID全部保留；SESSION新增6项。业务CONFIG、旧THEME、管理导航顺序逐对象比较不变 |

本阶段候选使用`tasks/jade-01-a01-b00-candidate.json`及同名前缀`.patch`，含26份源码/测试、2份作者报告的完整路径/字节/hash和开工hash。它只是A01+B00阶段快照，不冒充A02已完成或整轮C候选。新增素材在后续单独manifest登记。

## 3. 代码核对结论

- A双信封：布尔ok优先，否则仅数值0成功；畸形信封、业务失败与网络失败分开。账号、角色或租户变化后旧响应不能交给调用页。
- A导航/缓存：已知会话身份与实际注册路由决定可达入口；未知身份安全空态；尚无progress四件套，因此没有挂死入口。新缓存作用域含账号/角色/租户及页面查询名，旧键失效；离开守卫只是基础能力，页面草稿流程尚待A02。
- A视觉基础：品牌纯文字13px/500，jade样式显式启用，旧管理主题保留；字号检查补px/import/复合选择器并保留原负例。当前导航图标仍是旧位图，不能算新设计图标验收通过。
- B分页：服务端有效user及当前租户限定本人；两分区、20/50页大小、复合keyset、游标锚点重鉴权、客户字段白名单、错误不伪装空成功、零写入副作用均有本地行为证据。旧list仍20条，A02不得用它伪造全量历史。
- B日期保护：纯Date与纯整数毫秒分区的本地样本通过；混型分区拒绝并报INTERNAL。每页三个count的成本、并发误差、SDK类型比较和IN/OR/复合排序及索引仍须真实云验证。此保护不能写成真云可用结论，也不授权修存量数据。

## 4. X实际运行

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
两者 exit=0，FAIL=0/WARN=1。
十套件：40/25/152/11/61/41/43/18/7/26 PASS，另1旧DEFECT；合计425。
文档引用107通过；62 JS、45 JSON、16路由、31组件引用通过。

node tools/local-test/run-jade-foundation.js
JADE FOUNDATION PASS=42 FAIL=0 (total42)，exit=0。

node tools/local-test/run-jade-progress.js
JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY，exit=0。
current/history各21、45、1105条全部翻完；同毫秒111条在1/20/50页大小下ID集合及次序匹配。

去重合计：532 PASS＋1旧DEFECT=533；原419项覆盖保留。
PLAN_MANIFEST=11/11
DELIVERY_A_HASH_BYTES=24/24
DELIVERY_B_HASH_BYTES=2/2
SOURCE_CHANGES_OUTSIDE_DELIVERY=[]
OLD_ACTION_SOURCE=MATCH
CONFIG_BUSINESS_LEGACY_THEME_MANAGEMENT_NAV=MATCH
PAGE_OLD_IDS=152/152；SESSION_OLD_IDS=12/12，CURRENT=18。
```

B报告的WARN=2是A尚在写入时的工作树快照。X在两线停止后的合并版本重跑为WARN=1；旧动态类名警告未再出现。剩余警告组包含尚未被页面调用的listMine和旧映射遗漏，不删除检查、不称零警告。新增run-jade-user尚不存在，未执行或计数。

## 5. 用户指出的图标缺口

需求方提供的底栏截图指的是设计图标本体，不能以“线性风格相近”代替相同素材。原A任务明确要求暂复用旧图标，A未越界；但X最初规划漏列素材接入步骤，此项由X补齐。

随后需求方明确提供`C:/Users/180423/Downloads/jade-icon-library`及项目`output/jade-icon-library/index.html`，要求“在验收报告后导入打任务补丁”。两处库已只读核对312/312一致；14种图标，85个SVG与220个PNG尺寸/透明通道检查通过，70个固定色SVG色值正确；源预览和库内快照hash一致。此核对不等于手机实际渲染或用户最终视觉验收。

图标来源及映射、导入文件和A新增执行要求由后续独立补丁登记。未使用截图压缩副本作为素材；没有重新绘制、染色或覆盖旧位图。

## 6. 尚未完成的层级

| 层级 | 结论 |
| --- | --- |
| A01/B00实现与本地G2 | 通过本报告列明范围 |
| A02用户四页/新增路由/表单及分页闭环 | 尚未实施；B代码依赖已解除 |
| 图标入库/生产组件实际引用 | 本报告先记录代码验收；按随后独立导入及补丁取证 |
| 微信编译/模拟器/预览、系统大字/读屏 | 本次未执行；本地尺寸计算不能替代 |
| 云部署/MATCH/查询/索引/权限联调 | 未执行，仍无相应授权 |
| C独立审查、Android/iPhone真机、最终视觉 | 本轮无独立审查；设备/系统/微信信息未采集 |
| Git提交/发布 | 未执行 |

做了什么：完成A01/B00阶段代码复验，材料接入与产品验收另记。

产出文件路径：本报告及阶段候选/差异；字节数由X最终文件核对登记到80。

待确认：真实环境和最终视觉证据仍缺；没有新的业务规则待拍板。

下一步：按需求方顺序完成图标导入、A补丁与76更新；B本包交回后保持停止，不自动进入下一后端轮。
