# JADE-V2-PAY00 · 真实开通收费前置决策（受阻，不开发）

## 1. 角色、版本与基线

角色X；任务JADE-V2-PAY00；规格JADE-V2.0；阶段单独闸门。规划基线HEAD db77f66b7bfdd2d5c018299be0fa610c63b77a3e + output/jade-v2-spec/baseline.json未提交指纹。开工须由X更新到已接收前置包的实际工作区hash；不得reset到HEAD。
依赖：X00已交回且X复验通过。本文件是任务规划，未满足依赖/未完成复述核对不允许自行开工。

## 2. 本轮唯一目标

保留真实收费决策闸门，阻止未定条件进入实施。

## 3. 必读文件及准确章节

AGENTS.md、docs/76-todo.md当前入口、docs/77-handover-x.md当前入口、docs/ui-redesign/coordination.md COORD-00—05/07。
规格：DEC03 PAY/COMPLIANCE；API02；DEV08。ART指docs/ui-redesign/art-direction.md；DEV指development-plan.md；PAGE/API/NUM/DEC分别指v2目录page-catalog/api-contracts/numeric-acceptance/decision-register。必须打开对应完整章节，不只看文件名。
使用lc-jade-delivery。历史风险读docs/ui-redesign/error-history.md与本包有关条目，交回说明是否复发。

## 4. 允许文件与禁止文件

仓库绝对根：C:/Users/180423/WeChatProjects/miniprogram-7。以下路径相对根；不存在的属于本包拟新增文件，不能误报已有功能：

- docs/76-todo.md
- docs/ui-redesign/v2/decision-register.md
- output/jade-v2-delivery/PAY00/report.md
- output/jade-v2-delivery/PAY00/changed-files.json
- output/jade-v2-delivery/PAY00/test-results.json

另只允许在output/jade-v2-delivery/PAY00/保存本包原始日志、JSON和原图，不保存秘密或真实客户数据。目录授权只用于证据，不准塞生产源绕白名单。
禁止：除上述外所有文件；尤其未点名生产代码、他人未提交产出、旧预览/PDF/历史证据、模型配置、凭证、真实支付/短信/生产迁移。不可自动Git提交/部署/发布/发消息。发现确需额外文件先报X改任务白名单，不先写。

## 5. 编号步骤

1. 向需求方列价格、期限、支付主体/AppID商户绑定、退款/取消/结果未知处置的明确问题。
2. 授权后核官方接入条件和平台服务性质，不扩为油品交易或券充值；不替用户判断资质。
3. 用户回答和核验完整后，由X另发具体支付任务与独立安全审查；本任务不能写支付云代码。
4. 缺任一决策保持真实支付禁用，完成其余非支付功能不自动解除。

## 6. 接口、字段、单位与正反例

前端支付成功不能发码，必须服务端核验且有重放/通知/退款规则。
准确接口按第3节指定API，不自造前端字段映射。新增金额*Cents为整数分，旧paid_amount/debt_amount仍元；requestUnit区分yuan/litre，旧无单位按升；null不能偷换0。
正例：700元订单券100+实收500+原欠100，消费700/收入600/支出100/结余500。
反例：把券写入paid_amount、回款重复消费、让客户端传role/tenantId获得授权、个人笔记由老板读取，均必须拒绝。

## 7. 必须保留

纯文字品牌13px/500、R4三胶囊与账单滚动、右下唯一记一笔；四角色既有代码含义与新sales并存，不加boss角色。原订单状态机/欠款限额/解锁/审批未被本包显式覆盖的部分不动。旧微信登录、元字段、升字段、旧确认兼容、软删除保持。真实支付禁用，超管不自动放行。A/B自测不冒充C审。

## 8. 验收命令与精确预期

执行git status --short、逐文件SHA256/字节检查；按阶段执行已授权测试，未授权云/设备测试标未验证。

本包caseId（2个，含具体子矩阵）：ACT-01、ACT-03。
所有对应数值见NUM；金额误差0分/越权成功0/幂等唯一计数1/视觉默认±1px。实机和真云证据不能用mock代替。本包受阻：未满足PAY前置不得执行真实收费测试。

## 9. 产出与停止条件

交output/jade-v2-delivery/PAY00/report.md、changed-files.json、test-results.json及原始日志；全部提供绝对路径、字节数、SHA256、被测代码基线。report必须写未执行/受阻/已实现但未部署等分层状态。
完成唯一目标后交X，不继续下一包。出现接口冲突、白名单外修改、权限或金额歧义、连续两次同问题失败、真实费用/迁移条件未满足即停止相关写操作并报告；保留草稿证据，不重置他人工作。X核对产出后才可判完成。

## 10. 向X报告格式

~~~text
任务：JADE-V2-PAY00 / JADE-V2.0
冲突位置：文件绝对路径:行号 + 规范ID
观察：命令、输入、实际输出及证据SHA
应有：字段/单位/权限/数值预期
影响：阻塞哪个动作；已停止什么；其他可继续的范围
请求：需要X确认的一项具体决策或新增白名单
~~~

最终四行：做了什么 / 产出绝对路径+字节+SHA / 待确认与未验证 / 下一步交X停止。
