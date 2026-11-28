# 墨玉任务 JADE-01-A · A · 公共基础与用户四页闭环

## 1. 身份、版本、基线
角色按本文件；规格JADE-1.1执行补充＋JADE-1.0-T2美术；HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。
规划前逐文件状态/字节/hash见[基线清单](jade-01-baseline.json)；最终计划文件hash见[jade-01-plan-manifest.json](jade-01-plan-manifest.json)。二者都不证明实施已完成。
已有差异：AGENTS及00/10/40是新规范入口；71/72/78/79/93是角色入口；76/77是状态/交接；80是历史证据追加。未跟踪的.agents/skills，两份项目技能、ui-redesign、96—99、设计预览、PDF/PNG/output/tmp、导出/检查工具及review-r25均为既有产出；准确路径逐项在清单，不删除/覆盖/打包提交。
本次只交计划；需求方转交后先复述目标/文件/禁止项/单位与验收，X核对前只读。实时放行以C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md为准。

A负责完整前端。A01→X核对组件/适配器→待B00过闸→A02；同一A串行。不能因历史“A仅WXSS”拒写本任务明确授权的JS。

## 2. 本轮唯一目标
用户能从真实登录/注册完成申请、进度查看/取消、个人记录，四页清晰可读。主模板UI-01至04，小页UI-10至14；管理整页、统计图、账面和私人备忘留后续。

## 3. 必读
- C:/Users/180423/WeChatProjects/miniprogram-7/AGENTS.md及其开工阅读顺序。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md：当前任务与门槛。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/round-01-plan.md：完整首轮契约和范围。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/coordination.md：COORD-01至06。
- C:/Users/180423/WeChatProjects/miniprogram-7/.agents/skills/lc-jade-delivery/SKILL.md。
- C:/Users/180423/WeChatProjects/miniprogram-7/.agents/skills/lc-jade-art/SKILL.md。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.md：ART-00至06、09，UI-01至04/10至14。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/development-plan.md：DEV-00至03、05.1、09/10。
- 白名单现存源码、C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js及oilRecord/login/agentCode当前动作（只读）。

## 4. 文件白名单与禁止项
下列逐文件可写；只在职责列的范围内改。新增文件必须真实创建四件套，不把目录当无限授权。

| 绝对路径 | 限定 |
| --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.js | 仅会话身份变化清理；不改云环境初始化 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.json | progress路由随四件套一并登记；不新增超管路由 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.wxss | 引入受作用域限制的jade样式；保留旧刻度 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 仅NAV/THEME视觉配置；其余业务常量冻结 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 角色导航/落地；未知身份不从页面fallback推管理权 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cloud.js | 按计划兼容ok/code双协议 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cache.js | 账号/角色/租户隔离和旧键失效 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/session-state.js | 同样隔离；返回保留非敏感视图状态 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/swipe.js | 用户四格顺序/未保存退出；不改管理手势 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/invite.js | 仅会话刷新/清理；不改码解析/绑定协议 |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 新增；颜色、双密度和状态样式 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.js | 新增纯文字组件 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.json | 新增纯文字组件 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxml | 新增纯文字组件 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxss | 新增纯文字组件 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 四格用户导航与可达性；未知身份安全态 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.json | 四格用户导航与可达性；未知身份安全态 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 四格用户导航与可达性；未知身份安全态 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxss | 四格用户导航与可达性；未知身份安全态 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | 品牌/深浅底支持；保留返回/胶囊避让 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.json | 品牌/深浅底支持；保留返回/胶囊避让 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 品牌/深浅底支持；保留返回/胶囊避让 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | 品牌/深浅底支持；保留返回/胶囊避让 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.json | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxml | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxss | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.js | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.json | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxml | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxss | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.json | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.json | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxss | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.js | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.json | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxml | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxss | 本包用户闭环；保留旧接口 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js | 新增；current/history与详情弹层 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.json | 新增；current/history与详情弹层 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml | 新增；current/history与详情弹层 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss | 新增；current/history与详情弹层 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 新增；组件/双协议/身份缓存/密度反例 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 新增；四页闭环/分页失败/表单/返回 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 只迁移受本包影响的视觉/导航/拆页断言，保留ID和负例 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js | 缓存作用域升级对应回归，不删用例 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 扩展新作用域、px、import识别；不得关闭适老检查 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md | 新增交付报告；不回写任务书 |

禁止cloudfunctions、管理页面、图标位图、配置中的业务值、mock-cloud/mock-wx/selfcheck、76/80、他人报告与未列文件。测试辅助缺能力先报X，不私改共享替身。新图标首轮复用现有线性资源＋准确文字标签，不借机生成品牌图形。

## 5. 编号步骤
1. 复述并获X核对，确认本轮尚未全部达到4/2/2/4；不得挂统计死入口。
2. A01做brand-mark、jade作用域样式、双密度、底栏与安全区；用户48px热区，管理44px，brand例外13px/500。
3. 扩展cloud双协议，隔离cache/session并清旧身份数据；未知role/tenant不得以当前页面角色为可信身份。
4. 保留旧fs-*负例并扩展scale-map识别新样式。不得为新CSS通过而移除字号审计或关闭断言。
5. B00未交回前可完成组件/页面本地夹具。X验B00后拆progress：current/history独立分页、详情弹层、失败保前页；由create返回ID定位，不假设新单已在第一页。
6. 申请页只处理申请；我的前置提醒/个人记录；介绍留空；注册与归属保旧字段与确认流程。未保存离开覆盖导航、横滑和返回。
7. S0—S7分别验证；异步旧响应不能覆盖新身份/查询；提交中防连点，失败不清草稿。
8. 新增两份行为测试并适配旧测试的受影响断言；按UI/角色/状态收微信证据，未获环境就明确未验证。

## 6. 契约与正反例
计划§4是本包完整接口，不另造字段。brand：agentName=''→磊记；='莆田'→磊记 · 莆田，tone只改字色。
cloud：旧ok:true返回data；新code:0返回data；code:'0'/FORBIDDEN/空对象失败；旧ok:false不能被另一个code:0救成成功。
listMine请求section=current或history、pageSize20、cursor=null/前次nextCursor；ok成功返回schemaVersion/section/list/hasMore/nextCursor。旧create返回data.request._id，旧detail请求list+requestId，取消pending走updateStatus+cancelled。错误码按计划§4.3就近处理。
旧钱是元，amount是升；不接新统计Cents。正确：后页失败保已加载数据并重试原游标；错误：截断20条后显示“全部加载完”。
导航首轮4/2/2/3：用户fuel/progress/about/home，工作人员order/record，财务ledger/order，老板ledger/order/user。标签“我的”，未来老板统计未接通不露入口。

## 7. 必须保留
登录只认服务端身份；欠款>=2500的既有拦截由云端判断；不添加“有进行中订单禁止申请”；本人仅取消pending；记录加油不是订单；扫码只解析、确认才绑定；变更审批不变。旧终止/确认、手势组件、整日账目不在本包改动。
同账号换角色或tenant必须清除旧内容；无身份时不给管理入口。brand的静态辅助阅读只读一次名称。

## 8. 验收
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-user.js
git diff --check
```
基线十套件418 PASS＋1 DEFECT=419，PAGE152/SESSION12；覆盖不减，新增两套真实非空FAIL0。原测试可按明确变更迁移，但记录原ID→新断言和理由。
行为必测：双信封8种成功/拒绝/畸形/网络组合；未知身份、同账号换tenant/role、慢响应；四导航往返；create失败留输入/成功定位；current/history第二页/末页/失败重试/取消移区；个人记录与代理流程。
视觉测320/375/430、长代理名、48px热区、键盘/安全区、系统大字和读屏。没有微信/设备证据就写未验证，不将替身或截图当真机。引用F-01/02/03/07/11/12，V-01/02/03/04/09/10/12，仅本包覆盖面。

## 9. 交付与停止
源码和测试逐个列绝对路径/字节数；报告唯一写到C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md，含测试迁移表、实际命令输出、截图原图路径、使用的B00版本及未测项。
交付只认实际文件、绝对路径、字节数及命令/退出码/关键输出；禁止编造通过数。用“做了什么／产出文件路径／待确认／下一步”四行交回X后停止。不提交、不部署、不建集合、不发布、不创建对话、不派子智能体、不改模型配置、不自动接下一包。

## 10. 冲突报告
按“编号／HEAD或hash／文件行号／事实与复现命令／冲突规范／已排除项／需要X决定什么”报告。只暂停冲突文件，保留自己的diff，继续不受影响的已授权工作。同一环境故障只再试一次；UNKNOWN不能写PASS。

