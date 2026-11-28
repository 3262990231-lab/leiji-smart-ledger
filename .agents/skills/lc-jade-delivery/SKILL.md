---
name: lc-jade-delivery
description: "用于磊记当前项目 miniprogram-9 的 JADE X/A/B/C统筹、契约冻结及分阶段验收；miniprogram-7 仅为历史与迁移来源，保护生产授权边界。"
---

# 磊记墨玉交付统筹

## 当前项目

- 当前唯一目标：`C:\Users\180423\WeChatProjects\miniprogram-9`。
- 开发者工具项目：`leicheng-ledger-migration`；AppID：`wx18411c8100c8cf95`；云环境：`cloud1-d0g54l5o1508c879f`。
- 旧 Markdown、任务书或本 Skill 下文若出现 `miniprogram-7`，只按历史/迁移来源理解；不得据旧路径开发、预览或部署。实际状态只以本项目 `docs/76-todo.md` 为准。

## 入口

当前增量为JADE-V2.1-R4-20261023。先读[R4入口](../../../docs/ui-redesign/v2.1/r4/README.md)、[九包任务](../../../tasks/jade-v2-1/r4/README.md)、[准确写集](../../../tasks/jade-v2-1/r4/file-ownership.json)和当前角色任务十项。X01规范/X样稿→A00接收补齐/用户确认→C-S新契约/X核对→B01/B02与A01/A02按依赖→C-I→X02。X只做明确授权规范/预览，旧生产锁不继承。实时阶段只docs/76；下方R3/R2/七包仅补未被替代范围，不自动重开。

通用必读AGENTS、[唯一待办76](../../../docs/76-todo.md)、[V2.1入口](../../../docs/ui-redesign/v2.1/README.md)与当前任务及其准确写集。只有历史P00任务才读[七包索引](../../../tasks/jade-v2-1/README.md)和[旧写集](../../../tasks/jade-v2-1/file-ownership.json)，不得将其作为R4锁。识别身份、版本、实际工作区指纹和文件锁；无任务书仅用户授权规划/检查，不猜任务开发。旧V2的[差异闸门](../../../docs/ui-redesign/v2/decision-register.md)未替代部分仍有效。

完整读[统筹](../../../docs/ui-redesign/coordination.md) COORD-00—08。首次或接口变化先复述目标/白名单/禁止/单位/验收，X核对后实现。A/B/C是用户独立对话，不自动派子智能体。

## 按角色加载

- R4：X读R4全部规格及本包任务；A读[R4页面](../../../docs/ui-redesign/v2.1/r4/patch-spec.md)与任务列出的API节；B读[R4新契约](../../../docs/ui-redesign/v2.1/r4/auth-contract.md)及兼容边界；C先明确S/I，签明所审SHA并独立核查。统一[40项标准](../../../docs/ui-redesign/v2.1/r4/numeric-acceptance.md)分层记录。新建号只是基础账号，不等于绑定/开通/经营权限；身份完成标记只能服务端计算；联系手机与登录凭证分离；代理显示名仅本人老板独立保存。

- R3：X读[现状取证](../../../docs/ui-redesign/v2.1/r3/acceptance-report.md)、[云核验单](../../../docs/ui-redesign/v2.1/r3/cloud-checklist.md)及本轮规格；A按A01/A02/A03读页面、入口和相应认证章节；B按B01/B02读[新认证](../../../docs/ui-redesign/v2.1/r3/auth-contract.md)与已证实根因；C先明确S或I，只写本人证据。统一[R3-N01—30](../../../docs/ui-redesign/v2.1/r3/numeric-acceptance.md)，不以旧测试通过代替新需求满足。
- R2：X读本轮五份增量规范；A读R2-UI-00—06与R2-AUTH-00—08；B读R2-AUTH全部及旧API-A/M；C按当前S/I阶段检查当前指纹。用例[R2-N01—30](../../../docs/ui-redesign/v2.1/r2/numeric-acceptance.md)，旧58项历史不倒填。A/B/C仍用户独立对话，X不代生产、不自动派发。

- X：读[开发计划](../../../docs/ui-redesign/development-plan.md)DEV-00—10和V2.1六份规范；冻结接口/范围/阻塞，状态只76，证据80；P00不代A/B实施。
- A：读DEV-01—03/09/10、[美术](../../../docs/ui-redesign/art-direction.md)、[页面目录](../../../docs/ui-redesign/v2/page-catalog.md)公共与本页各节；仅本包完整前端。
- B：读DEV-00/01/03与本包业务节；读[接口](../../../docs/ui-redesign/v2/api-contracts.md) API-00/09及本包节，保留旧字段与确认兼容；只后端/后端测试。
- C：读本包目标规格、实际diff/原始证据，独立复现，只写报告。C00契约审不等于C01实现审。
- 全角色读[数值验收](../../../docs/ui-redesign/v2/numeric-acceptance.md) NUM-00/03及任务caseId；旧证据不得冒用。
- 补丁各角色按任务§3加载[V2.1 API](../../../docs/ui-redesign/v2.1/api-contracts.md)、[页面补丁](../../../docs/ui-redesign/v2.1/patch-spec.md)、[58项数值](../../../docs/ui-redesign/v2.1/numeric-acceptance.md)、[数据计划](../../../docs/ui-redesign/v2.1/test-data-plan.md)对应节，不无差别加载历史输出。C01-S审安全契约，C01-I整批审实现，均不可由作者自检代替。

## 硬闸门

R4必须独立C-S审核新SHA并由X接收；旧R3签名原件不改、旧API语义不改。entry/bindPhone验证码用途隔离、事务唯一/幂等/CAS/可信调用来源必须审查；失败或响应未知不得伪造注册成功。旧合法岗位兼容，不强制老员工补门店。先认证再选身份；原“未知账号必须独立注册”仅旧接口保留，新接口按R4。预览待用户确认；PDF确认后生成；生产锁默认关闭，X自测不冒充A/C。未执行的云/短信/双平台验收一律未执行。

R3现状先固定源码/预览/AppID/环境/部署版本；历史缺集合只线索，查当前日志和依赖，不开放客户端权限。无调试连接不自动启动会触发认证写入的App；云写、部署、真实短信/费用各自授权。新认证须C-R3-S签新SHA及X接收，旧R2批准不能沿用。

R3有效上下文与保持登录两状态分离：有效上下文自动进入；保持登录失败到目的页/资料提示，无上下文不放行。启用窗口过期需重新证明身份，不延长窗口或静默伪造成功。短信login用途隔离、服务端限流、一次消费、登录手机号不匹配客户联系资料；发送成功必须来自真实适配层。先手机进入出口，再自动进入，再预览确认；未验层保持未验。旧R2“失败留登录页”被R3替换，撤销容量P1仍单列。

R2 refreshContext新增契约须独立C-R2-S对新SHA允许及X核对，旧C01-S不继承；A非认证UI与认证段分别放行。正常恢复不借switchIdentity提高authVersion；context10分钟、session2小时/滑动12小时不变，新ExpiresAt整数Unix毫秒。恢复单飞且保留结果/错误；只读至多重试一次，已发业务写自动重放0。保护app/session/auth-pages原未提交启动修复；无实际员工能力缺陷证据不改后端或做迁移。

消费=实收+原始欠款+券；入账=实收+券；券附属支出=券。回款不重复消费，paid_amount仍真实收款元，新*Cents整数分。全部用券单待确认，核销/主账/附属账原子幂等。
财务经营同级但禁角色/代理；sales对象级归属即时校验；备忘仅本人staff/sales，老板/超管不继承。
新账本只手工且代理内共享；旧单位缺失仍升。账号凭证与客户联系资料分离。
真实支付/短信/生产迁移等DEC-03闸门未满足不得放行。超管未来建设不万能授权。
接口先冻、单文件单写者；完成本包即交回，不擅自续包。
V2.1设备续登录先C01-S通过和X核对，短会话不能永久化；未绑定浏览无经营上下文。成员读写同步并即时撤权，不删除独立老板资格。已确认账只可草稿→再核对→原子生效，券不重复核销，导出快照不漂移。测试数据独立代理、默认干跑，实际环境/账号/apply/清理仍逐项授权。旧21包不重开。

## 交付与限制

按COORD-03四行附绝对路径/字节/SHA/日志；实现、提交、部署、云MATCH、独审、双平台真机分开。不把mock/预览成功算生产能力。
不自动创建对话、发消息、派代理、提交、部署、发布或修改模型配置。Skill和任务目录不是这些动作的授权。
