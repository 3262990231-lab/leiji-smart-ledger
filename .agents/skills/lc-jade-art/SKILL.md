---
name: lc-jade-art
description: "用于磊记当前项目 miniprogram-9 的 JADE 页面、登录浮窗、身份资料与视觉验收；miniprogram-7 仅为历史与迁移来源，不授予生产或后端写权。"
---

# 磊记墨玉美术执行

## 当前项目

- 当前唯一目标：`C:\Users\180423\WeChatProjects\miniprogram-9`。
- 开发者工具项目：`leicheng-ledger-migration`；AppID：`wx18411c8100c8cf95`；云环境：`cloud1-d0g54l5o1508c879f`。
- 旧 Markdown、任务书或本 Skill 下文若出现 `miniprogram-7`，只按历史/迁移来源理解；当前预览、源码、部署和真机验收都在项目 9。

## 范围

先确认仓库、任务ID、X/A/B/C身份、规格版本与白名单。当前增量JADE-V2.1-R4-20261023；未涉及部分沿R3/R2/V2.1/V2基础。无生产任务书只做用户明确授权的设计、规范或只读检查，不从Skill推导开发授权。

## 必读路由

R4任务先读[R4入口](../../../docs/ui-redesign/v2.1/r4/README.md)、[页面R4-UI-00—08](../../../docs/ui-redesign/v2.1/r4/patch-spec.md)、[40项数值验收](../../../docs/ui-redesign/v2.1/r4/numeric-acceptance.md)和[R4任务/准确写集](../../../tasks/jade-v2-1/r4/README.md)。有接口时读[R4认证与资料](../../../docs/ui-redesign/v2.1/r4/auth-contract.md)相应API节；不能以旧R3已审原件放行新接口。只加载任务需要的历史章节，不无差别加载下方全部历史路由。

R4必查：唯一入口直接开手机号浮窗；微信授权/找回密码/密码登录固定次序；先认证后自动创建基础账号，再独立选身份及首次资料；另一身份第一次补填、以后不重复。共用联系资料不改凭证，代理资料独立保存且仅老板可写，员工不被要求填门店。保留原13px/500纯文字品牌、全部既定字号，禁止色块。四宽溢出0、背景误触0、同时浮窗≤1。预览全部模拟，不发短信或真实保存；X样稿不是A交付/C审；用户确认新SHA后才输出新PDF或考虑生产。

R3任务先读[R3入口](../../../docs/ui-redesign/v2.1/r3/README.md)、[页面R3-UI-00—05](../../../docs/ui-redesign/v2.1/r3/patch-spec.md)、[入口位置](../../../docs/ui-redesign/v2.1/r3/function-entry-audit.md)、[R3-N数值](../../../docs/ui-redesign/v2.1/r3/numeric-acceptance.md)及[当前任务/写集](../../../tasks/jade-v2-1/r3/README.md)。恢复与登录另读[R3认证契约](../../../docs/ui-redesign/v2.1/r3/auth-contract.md)，先新C-R3-S及X核对，旧批准不继承。

R2未替代项按任务读取[R2页面](../../../docs/ui-redesign/v2.1/r2/patch-spec.md)及[R2数值](../../../docs/ui-redesign/v2.1/r2/numeric-acceptance.md)，不能据旧任务自动开工。下面历史路由只补未覆盖项。

1. 先读[V2.1入口](../../../docs/ui-redesign/v2.1/README.md)、[补丁规范](../../../docs/ui-redesign/v2.1/patch-spec.md)S00及本包涉及的S节；[七包任务](../../../tasks/jade-v2-1/README.md)与精确白名单。旧[V2总入口](../../../docs/ui-redesign/v2/README.md)/[差异登记](../../../docs/ui-redesign/v2/decision-register.md)仅补未覆盖项，不重开旧21包。
2. 完整读 [美术方向](../../../docs/ui-redesign/art-direction.md) ART-00—09；在[页面目录](../../../docs/ui-redesign/v2/page-catalog.md)读PAGE-00/01及任务涉及的P-id各节。
3. 读[数值验收](../../../docs/ui-redesign/v2/numeric-acceptance.md) NUM-00/03和任务列出的VIS/CHART及业务caseId；不得把目标值当已测值。
4. 有数据/按钮时读[开发计划](../../../docs/ui-redesign/development-plan.md) DEV-01—03及对应业务节；读[接口](../../../docs/ui-redesign/v2/api-contracts.md) API-00及本页动作所属节。
5. 实施前读[统筹](../../../docs/ui-redesign/coordination.md) COORD-00—05及当前任务十项，先复述再经X核对。
6. 补丁任务另读[V2.1数值验收](../../../docs/ui-redesign/v2.1/numeric-acceptance.md)N00和指定N01—58、[接口](../../../docs/ui-redesign/v2.1/api-contracts.md)API-0及对应A/M/P/L节；旧页面冲突以V2.1为准。无任务不加载全部历史审查输出。

## 必查

- R3先完成真实进入，再自动进入，再预览确认浮层，最后入口核验；当前阶段没通过就交回，不先做外观冒充修复。
- 有效业务上下文自动进入；保持登录失败在目的页及资料可见提示并可重试，不要求点“仅本次进入”。无上下文仍阻止进入，不用本地角色放行。
- 登录 / 注册唯一入口，底部浮层默认短信验证，小字切密码/微信；一次只显示一种表单。白底圆角20px、左右16px、输入≥16px、热区≥44px、安全区/键盘可达；预览经用户确认才能生产。
- 手机号可跨方式保留，密码/验证码与不适用错误清空；短信未配置明确不可用，预览不发真请求；旧路由兼容不循环。
- 工作人员/业务员记录内“我的”不占新底栏；入口按角色/文字/目的页/权限/结果/返回六项实点记录。截图、方法调用或路由存在不等于功能可用。
- R2员工行排版/高亮/命中同容器，边界偏差≤1px、热区≥44px；长名不缩字；正常详情实际点击有证据，不用“待同步”猜原因或前端硬赋能力。
- R2经营工具admin6/finance5固定顺序，独立“我的”5个人项；默认单位不混个人，身份切换/退出只在个人资料底部；旧settings兼容跳转。
- 登录入口“登录 / 注册”，合法恢复无手动入口闪现；R2启用失败留登录页已由R3目的页提示替换。接单只确认且详情导航0，真实模板容器阻断触摸不靠虚构dataset。
- R2金额图首次/换期间/换账本scrollLeft=0；初始化历史追加0；点读重绘不抢位置，主动左缘追加按日期锚点；不改客户图/圆环/金额口径。

- 纯文字“磊记 · 代理名”，原字体13px/500；无色块、图标、重复绿或额外品牌点击。
- user/staff/sales/finance/admin导航数量4/2/2/4/4。财务允许统计和客户，但不能改岗位/代理；业务员只本人客户。了解我们留空。
- 用户大字、管理紧凑；新功能不能挤小已定字号。三胶囊、账单滚动、右下唯一记一笔及安全区按ART数值。
- 状态、券、欠款独立；支出不全用红。客户图people/consumption/both三态，双开左人右元，不能全关。点/拖/选择/文字同源。
- 模拟照片/码/核销/登录/导出不证明真实能力。预览已登记差异优先按业务标准修生产，不直接照图赋权。
- 夜间只换令牌，超管只预留边界，不挂空白页、不万能放行。
- V2.1月条贴边0px/圆角0/无浮影、内部18px；终态长按四个0、详情单次1层；修改/更正统一UI但原账在草稿期不变。登录/注册、资料底部切身份退出、受限浏览不伪造user权限。
- 工具QR装饰可删但真码保留；普通转发不依赖sales推广；个人/门店分区，代理名不显示tenantId；邮箱zzj5635@163.com可换行不缩字。

## 交回

交页面ID、绝对路径、字节数、SHA、逐项量测和未验证层；四行格式见COORD-03。冲突报X，不自行补规则。作者自测不是C审，未做真机写未采集。完成本包停止，不自行开下一包、发消息、部署或改模型。
