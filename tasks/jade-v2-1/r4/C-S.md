# R4-C-S · R4新认证和资料契约独立安全审查

## 1. 角色、版本、基线

C；JADE-V2.1-R4-20261023。基线见[本轮入口](../../../docs/ui-redesign/v2.1/r4/README.md)与X实际baseline.json；正式接包重新采HEAD+dirty及输入SHA，不恢复覆盖他人文件。

## 2. 唯一目标与门槛

R4新认证和资料契约独立安全审查。用户转交独立C；只读源码/规格，只写本人C/S目录。

## 3. 必读准确章节

AGENTS、docs/76/77、[R4界面UI00—08](../../../docs/ui-redesign/v2.1/r4/patch-spec.md)、[API00—10](../../../docs/ui-redesign/v2.1/r4/auth-contract.md)、[N01—40](../../../docs/ui-redesign/v2.1/r4/numeric-acceptance.md)、[统筹COORD00—08](../../../docs/ui-redesign/coordination.md)，以及本任务列出的具名用例。UI任务另读ART00—09。旧R3认证仅兼容，不继承其批准。

## 4. 准确允许文件与禁止

生产允许文件：无。仅本人证据目录。

证据仅`output/jade-v2-1/R4/C/S/`；所有权见[file-ownership.json](file-ownership.json)。候选写集不是开工令。禁止其他作者输出、已签R3/R2契约、14份context-v2、全局字号app.wxss、真实经营数据、模型配置、自动提交/部署/发短信。遇必须修改白名单外路径先报X，不用“相关文件”扩线。

## 5. 编号步骤

1. 核auth-contract完整SHA及来源版本；读API00—10和实际现有认证/绑定/开通/名称权限。
2. 逐项审N09—17、N22—37，重点新旧入口绕过、唯一凭证、验证码消费、服务端下一步、电话冲突和owner-only。
3. 核混合来源/SDK事务能力、撤销容量P1依赖和正式条款闸门；不可验证写未验证。
4. 给出允许/附条件/不允许及逐项代码/规格定位，签完整SHA；不得修作者代码或把作者PASS当独审。

## 6. 接口、单位与正反例

按API表逐字段；identity=user/owner不等于业务role；nextStep不作权限凭证。资料长度按Unicode码点；时间整数Unix毫秒；所有新版本CAS。正例：验证新手机仅建基础账号，选老板后仍须开通码；反例：前端置profileComplete/role=admin绕过服务器。联系手机改成另一号码不能改变登录凭证；代理名更改不能改变公开码。

## 7. 必须保留

纯文字品牌13px/500、现有字号色号、五岗位导航、账单/券/统计/订单/备忘/代理变更规则、R3自动进入与CLOCK、旧账号兼容、10min/2h/12h、退出/撤权；不隐性关闭R2撤销容量P1。模拟不是真服务，旧证据原件不回写。

## 8. 验收命令与预期

- `只读计算当前auth-contract SHA256；每个API09检查项给结论与依据；不执行真实登录/发码`

用例：N09—17、N22—37的规格安全条件；不是实现PASS。新用例期望FAIL=0；原已知缺证/失败单列，不删除断言。生产包还跑双PowerShell tools/selfcheck.ps1、git diff --check。不能只看EXIT0，保存逐例结果。

## 9. 交付与停止

交report.md、changed-files.json（before/after大小+SHA）、test-results.json、原始stdout/exit、截图原件、manifest.json；不存在的测试路径明确待创建。四行交回：做了什么／绝对路径+字节+SHA／待确认未测／下一步停止。当前包结束不自动接下一包，不自动创建或发送对话。

## 10. 复述与冲突

首次/接口变化先复述目标、文件、禁止、契约、验收、输入SHA及停止点，经X核对才开写锁。问题格式：`R4-包-序号｜文件:行｜期望/实际｜最小复现｜影响N编号｜拟改路径｜是否安全/云权限变化｜等X裁定`。C只审查，X不代A/B生产。

