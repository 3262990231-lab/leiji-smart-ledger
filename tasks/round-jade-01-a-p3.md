# JADE-01-A · P3任务补丁：按指定T2 PDF还原视觉

## 1. 身份、版本、基线

A负责完整前端；X于2026-10-04出具并核对。需求方明确否决当前视觉效果，指定 `C:/Users/180423/WeChatProjects/miniprogram-7/output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf` 为视觉验收准则。本补丁版本 `JADE-01-P3-T2-PDF-V1`；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。

PDF105页、6516285字节、SHA256=`7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。完整修前指纹见 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-p3-visual-baseline.json`，包含本白名单29项、当前A47项及17张原图。原A报告70570字节、hash `83913576919963c5679ca515d71517390da5f40b23b1edcef183992d5510c979`；保留历史段。

**X已核对P3-A三页校样的目标及范围，A收到可执行该阶段；P3-B尚未放行。** 同一原包无新后端接口，不重复同一次首次复述；新增范围/业务冲突仍先回X。实时门槛只在76。

## 2. 唯一目标与两段交回

将原稿三种明确不同的版式真正落到微信页面：加油“层叠”、进度“秩序”、我的“专注”，随后将确认过的视觉规律铺到剩余首轮页面。不是再设计一套“类似墨玉”的UI。

- **P3-A当前可执行**：公共导航/基础样式＋UI-01/02/04三页主面＋G3-02空态问题。交微信校样、逻辑尺寸、原图对照和回归后停下；本阶段不重排这些页面内UI-12/13/14弹层。
- **P3-B等待X校样核对**：UI-03/10/11及UI-12/13/14小页/弹层，覆盖整个原首轮9个UI编号。不自动扩到订单/账面/统计/备忘，不因三页通过就宣称剩余页面通过。

## 3. 必读和对应页

先读指定PDF第1—7页的版本、颜色、排版、导航和索引；随后每个页面同时读画面页与说明页：

| UI | 画面/说明页 | 对应原稿结构 |
| --- | --- | --- |
| UI-01 加油 | 8/9 | 深绿抬头＋上叠白卡＋独立最近一单 |
| UI-02 进度 | 10/11 | 白底单层当前/历史行 |
| UI-03 了解我们 | 12/13 | 层叠外框、有意空白 |
| UI-04 我的 | 14/15 | 墨玉提醒主卡、白记录按钮、折叠次级区 |
| UI-10 进入 | 32/33 | 层叠说明与独立进入动作 |
| UI-11 完善资料 | 34/35 | 深绿抬头，基本资料/服务归属/完成三段 |
| UI-12 申报详情 | 36/37 | 白底键值行、状态标签、处理时间线 |
| UI-13 记录加油 | 38/39 | 数量工作面、选填折叠、全宽保存 |
| UI-14 代理归属 | 40/41 | 归属、解析、明确确认三个层次 |

另读 `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-p3-visual-review.md`、`output/jade-01-p3-visual-review/index.html`、原A/P1/P2任务及报告；按原ART/DEV业务安全规则和lc-jade-art/lc-jade-delivery执行。本PDF是需求方最新指定视觉基准，旧A实现和其截图是待修对象，旧T1/其他三方案不能作为目标。

## 4. 文件白名单

精确字节/hash在基线JSON的preReworkFiles。A是以下文件唯一写入者；“A/B”指P3阶段，不是后端角色B。

| 绝对路径 | 可写阶段与范围 |
| --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | A/B，显式jade及三种页面变体，不染旧管理页 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | A/B，仅NAV/THEME视觉值；保留P2注册路由表和其他业务常量 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | A/B，仅jade外观/排版属性，不改角色或离开守卫 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | A/B，仅jade模板与可访问性 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | A/B，仅jade版式，旧模式不变 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | A/B，jade字号/选中样式数据，角色/路由/守卫不变 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | A/B，jade选中短横线/无重复读屏 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxss | A/B，仅jade呈现 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js | A，最近一单的只读展示/既有进度入口，原提交逻辑保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | A，UI-01层叠与字段层次 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss | A，UI-01局部样式 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js | A/B，呈现与已有详情入口；分页协议/顺序/错误处理不变 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml | A仅主页面，B可对齐UI-12 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss | A/B，秩序行及详情变体 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js | A/B，已有身份/资料显示、折叠、申请入口及G3-02诊断/修复；写入协议不变 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | A主页面/空态；B可对齐UI-13/14 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxss | A/B，专注主卡与小页变体 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxml | 仅B，UI-10，不改登录动作 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxss | 仅B，UI-10 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.js | 仅B，代理区展开呈现，不改注册/解析/确认/重试契约 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxml | 仅B，UI-11及绑定呈现 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxss | 仅B，UI-11及绑定呈现 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxml | 仅B，UI-03外框 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxss | 仅B，UI-03外框 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | A/B，保留原48项，增真实样式/组件门槛 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | A/B，保留原62项和模拟器清理，视觉夹具/节点实测/空态互斥 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | A/B，仅本包受影响的呈现断言迁移，原152 ID及负例保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | A/B，仅新增变体的字号解析/语义映射，不关闭旧页审计 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md | A/B，分段追加，当前完整文件表与真实证据 |

新截图、测量JSON、日志用runner新临时目录并交原路径；A不改X基线/对照图/文档。其他文件均只读，包括app.*、utils/nav.js及P2平台修复、云函数、共享mock、自检脚本、项目配置、旧管理页面、图标、PDF/源HTML及其他作者产出。需要新文件或新增依赖先报X。

## 5. 编号执行步骤

1. 核基线，逐图读PDF，先在报告追加“目标页码→当前差异→对应文件→预期画面”的短表；据本补丁已核对范围开展P3-A。
2. 为layer/order/focus分别实现显式变体；不要让同一个jade-surface把所有页面变成通用圆角卡。先完成共享主按钮宽度和底栏选中标记；全宽只给主动作变体，不把返回/工具按钮一并拉成全宽。
3. UI-01按第8页还原深绿抬头、短饰线、上叠白卡、独立数量行、时间/备注与全宽提交；最近一单放独立工作面，查看进度可达。使用已有listMine只读契约/同身份数据；加载或失败就显示该状态，不能把未取数据当“暂无”。如需要取最新申请，按current/history首项的created_at/_id比较，不新增接口，不假称旧list20条为完整历史。
4. UI-02恢复墨玉顶栏＋白底标题和单层分隔行。主行显示数量/期望/状态，点击行或明确详情入口进入本人详情；完整时间/备注仍在详情可查。允许取消保留且需确认，可放详情或低权重入口；不为每条堆相同两个大按钮。current/history独立分页、后页失败保前页、无效cursor刷新都不变。
5. UI-04恢复真实姓名/门店标题、深墨玉提醒卡、白色“记录一次加油”、独立“我要加油”、历史/资料折叠。无资料/无余量按已有状态显示，不能复制示例32%。复现并解决G3-02；以真实WXML渲染节点确认空态与数据行互斥，不能只通过Node数据长度断言。
6. 运行本地回归、真实微信三页校样及边界场景，交回停在P3-A。X须实际看图、核元素和差异表再放行P3-B；没有有效截图的环境失败只能记未验证。
7. X放行后才做P3-B，逐页按§3落实，不改变小页现有承载/返回上下文和真实业务规则。共享样式同时检查未改页没有溢出；以新增真实截图重验9个UI编号，不拿P3-A三图代替全包。

## 6. 视觉契约、数值和适配

**结构硬门槛**：层叠卡上沿相对抬头底向上18px；秩序页白底单层行、无嵌套色卡；专注页深墨玉提醒主卡＋白色动作。卡与文字左边线统一，主动作宽度等于所在工作面内宽。390逻辑宽作为首个对照基准：层叠/专注外边距约18—20px，秩序约16px、分隔行不额外套卡内距；卡内距按对应原稿。不能机械压进一屏，保留正常滚动。

**按指定PDF替换旧通用字号预期**：

| 项目 | P3规则 |
| --- | --- |
| 品牌 | 固定13px/500，完整原字体，代理动态；不新增徽章 |
| 小页导航栏 | 标题13px/500随返回区左对齐；下行hero标题按下项设置；仅jade模式，不改旧管理栏标题 |
| 页标题 | 层叠27px/600（UI-01/10/11）；秩序23px/600（UI-02/12）；专注24px/600（UI-04/13） |
| 数量输入 | 实际输入值48px/500；空值placeholder32px，右侧“升”独立18px；无普通输入外框，仅数量行下边线。PDF说明页的input实测和源HTML伪元素分别核实 |
| 普通输入/主按钮 | 输入18px、约52px高；主按钮18px、至少54px高、全宽；用户交互热区至少48px |
| 正文与辅助 | 主正文18—20px；辅助描述/日期/状态按对应说明页14—15px，标签分层，不把全部文字统一改小；禁用仍可读 |
| 底栏 | jade标签14px，选中600/玉绿，未选中400/辅助色；选中短横14×3px；四格热区与安全区保留 |
| 图标已知例外 | PDF第4页明确规范20—24px、预览实测18px。生产沿用P1已接入的24px图标与48px热区，列入对照差异表，不更换/重编码素材；此差异不能当缺少选中标记的理由 |
| 色彩 | 墨玉#173E32、动作#2D6A55、页底#F1F5F2、白#FFFFFF、正文#203129；其他颜色按PDF第2/3页。提醒主卡不得替换青瓷；订单正文不整块继承状态色 |

这份PDF是用户后续明确指定的视觉依据；上表显式替代原P1/A02的通用26px标题、40px数量、16px底栏等呈现预期，不改旧管理模式或业务约束。JU-59/60等按语义迁移，保留原ID和篡改为10px仍失败的负例，不用“全节点最低字号降到14”规避正文检查。

**生产必需的差异**：真实系统状态栏、胶囊和安全区不可伪造；原型手机外框和演示页脚不进入生产。首页没有返回栈时不复制一个无效返回箭头。代理/用户名/业务值取真实身份，未知状态写原因；实例500升/32%只允许测试夹具。原有可取消/编辑/绑定能力保留，视觉文本不授予管理权；PDF中的演示入口不能扩大后端许可。

正确：同款白卡层叠，真实代理名；无历史时同一最近一单工作面显示真实空态；长名换行但不换字体。错误：截图换色冒充小程序、生成新的HTML假页面当微信实现、把所有主按钮做窄胶囊、用彩色订单大卡替代白底秩序行、把空态字藏成透明来伪装互斥。

## 7. 必须保留

P2 JS注册路由表/平台依赖检查、四格角色分流、未知身份空态、会话切换清理与异步作废、未保存离开确认、键盘/安全区、双区分页和跨页ID详情均不退化。品牌原字、图标71文件和旧24图保持。老板＋财务终止、仅老板确认、欠款2500、软删除与代理审批规则不变；B云函数和其他管理页不动。

## 8. 验收与证据要求

修前作者基准600 PASS＋1旧DEFECT：原十套件424 PASS＋1DEFECT，foundation48、progress66、user62；X本次独立重跑foundation48/user62。A每阶段交回运行：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-user.js
node tools/local-test/run-jade-user.js --simulator
git diff --check
```

可在既有user runner增加明确的视觉夹具模式，保留原边界场景。P3-A基准：加油空表单＋最近一单、进度当前1条及历史2条、我的有余量/2条历史及折叠状态；另测无记录、错误、长名、大数。仅内存夹具，不点真实提交/取消/绑定；最后恢复云调用与原会话并实际输出清理结果。

每张图交“PDF页码/UI/角色/状态/逻辑尺寸/系统字号/当前代码hash/原图路径”。附关键节点实测：主按钮内宽比、层叠负间距、背景色、输入值与placeholder字号、选中横线、底栏安全区、home空态/行数互斥。优先导出至少390像素宽原图；若工具仍缩放为231px输出，标明缩放并附逻辑测量，不能放大插值冒充高清，也不能仅凭JS data断言算视觉通过。

390基准逐图对照，320/375/430补边界；长内容用滚动后截图覆盖全部工作面。无法自动验证的读屏、系统大字、实体键盘/触控写未采集。差异表逐项填已修/保留的生产适配/未验证；无有效截图不得请求X放行P3-B。

## 9. 交付和停止

追加原A报告：先P3-A，后获X放行才追加P3-B；报告附完整最新47份源码/测试清单（若实际集合变化按真实范围说明）、本阶段修改及字节/hash、截图原路径和测量/命令输出。P3-B放行前由X另冻结P3-A交付指纹，不覆盖本次修前基线。历史P2成功runner hash与当前runner不得混写。

按“做了什么／产出文件路径及字节／待确认／下一步”交回原X。作者看过截图不等于用户最终视觉验收，不等于C独立审查。禁止提交、部署、改项目/模型配置、创建/发送聊天、派子智能体或转入下一轮。

## 10. 冲突报告

新问题写编号、修前hash、具体PDF页/条款、代码行、复现命令/原图、已排除项与所需决定。G3-02已有证据允许在本白名单查修，但不能先编根因。原图要求与实际系统约束冲突时交明确差异，不用“微信做不到”笼统跳过；同一环境故障仅一次有界重试，不改基础库/运行框架或重装掩盖代码问题。
