# JADE-01-A · P1任务补丁：指定图标接入，再继续A02

## 1. 身份、版本、基线

执行者A，完整前端；X核对与出具。日期2026-10-04，HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。原JADE-1.1接口／JADE-1.0-T2美术不变；本补丁编号`JADE-01-A-P1`，素材库1.0.0。

需求方明确交付下载目录及项目图标库，并要求X“在验收报告后导入打任务补丁”。X已先完成[阶段验收报告](delivery-jade-01-x.md)，A01/B00通过本地G2；随后导入素材。原[任务书](round-jade-01-a.md)、原计划manifest、规划前及开工baseline保持原样。

本补丁是原A包继续指令，只替换“先复用旧图标”的材料约定，不改变API、单位、权限或A源码白名单；原首次复述已由X核对，**A可按本补丁继续，不需要再次等待同一次开工确认**。出现未列文件或接口变化才退X核新变化。当前状态以76为准。

## 2. 唯一目标

将新墨玉组件的图标引用切到需求方提供的精确素材，然后继续原A02用户四页与真实分页协议接入。先完成小范围图标接入和基础回归，再做A02；不把70张图已入库称作页面已采用或视觉验收通过。

## 3. 必读与可信输入

- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md：当前放行与剩余门槛。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a.md：原53个文件及完整A02契约。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-x.md：A01/B00验收范围及未验证项。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a01-b00-candidate.json：28文件阶段hash，配套.patch保留本次交付差异。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-icon-import.json：X导入71文件的完整绝对路径/字节/hash；含70 PNG与1许可证。
- C:/Users/180423/WeChatProjects/miniprogram-7/output/jade-icon-library/index.html、README.md、icons.json：素材总览、语义及用途。source/preview-T2.html.txt仅供读图形来源，不从该HTML复制业务逻辑。
- C:/Users/180423/WeChatProjects/miniprogram-7/docs/ui-redesign/art-direction.md、development-plan.md及两份项目Skill：原适老/双密度/状态/业务约束。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-b.md、cloudfunctions/oilRequest/index.js：只读核对listMine代码及未部署状态。

## 4. 文件范围与单一写入者

图标接入阶段只使用原A白名单中的下列文件：

| 绝对路径 | 本补丁允许的修改 |
| --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 仅NAV/THEME中的墨玉视觉资源映射；原ICON及业务常量保持 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 显式jade模式选择新图标，原模式仍使用旧路径 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 必要的资源绑定；保留文字、可达性和辅助名称 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | jade模式返回图标按深浅底取固定色资源；保留胶囊、返回和草稿守卫 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 绑定对应返回图标；不增加新按钮或静态图标事件 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 补新路径、选中切换、深浅底与旧模式不变的行为断言 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 仅受影响的已有断言；保留全部ID与负例 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md | 保留A01历史段，追加P1/A02实际交付、命令及文件hash |

P1通过本地基础回归后，继续原A任务§4枚举的A02文件；没有新增源文件授权，run-jade-user与progress四件套仍按原任务创建。

**只读材料**：`images/jade/{default,inactive,active,inverse,brand}/`共70 PNG、`licenses/lucide-jade.txt`及整个output/jade-icon-library，精确文件由导入manifest逐项枚举。X已复制完成，A不再次转图、不改色/描边、不覆盖原images/nav与images/ui、不改图标库或manifest。云函数、共享mock/selfcheck、76/80及其他线文件继续禁止。

## 5. 编号步骤

1. 读本补丁和76；确认B00代码hash仍为`0cbd925cb39aefad8905b631482c283248bfe52d72da39dede54feb91d7a61e6`。这不是云版本。核对导入manifest中的源/目标hash，无漂移才继续。
2. 按§6映射改显式jade组件；A01现行图标显示24逻辑px保持，PNG96px只是源分辨率，不拉成96px，不借素材导入改字体、布局或48/44px热区。图库18px是HTML预览记录，本补丁仅替换现有组件材料。
3. 墨玉导航未选中用inactive，选中用active；保留文字高亮与当前页面语义。旧管理页面尚未采用jade时不被全局替换。统计图标入库不能提前建立统计路由。
4. 配套小页返回在浅底用default、深底用inverse；由现有外层按钮提供点击与辅助名称，图片本身不重复读屏。图库没有刷新图标，本补丁不新造刷新图形或修改旧刷新操作。
5. 运行基础套件和受影响PAGE回归，确认新引用均可读、旧组件模式不变；再继续A02。A02使用本地已验的listMine协议，分别处理current/history、后页失败保前页、无效游标刷新、取消移区和新单ID定位。
6. 原申请、注册、个人记录和代理码流程不变；真实二维码由原接口提供，图库qr-code仅工具图示，不替换真实码、失败态或扫码结果。
7. 执行原A02全部回归和可用的微信验证，按实际环境报告；不因后端文件存在就称真云联通，不用旧list的20条降级伪造完整历史。
8. 追加A交付报告后交X停止；不自动进入管理页、统计、备忘后续轮次。

## 6. 精确素材契约与正反例

目录固定`/images/jade/`。导航路径格式`/images/jade/{inactive|active}/{图标名}.png`，不得用CSS滤色把旧位图伪装成指定源。

| 生产键／用途 | 图标名 | 当前实施边界 |
| --- | --- | --- |
| fuel／加油 | fuel | A02用户导航 |
| progress／进度 | clipboard-list | A02四件套与路由同步落地 |
| about／了解我们 | sprout | A02用户导航 |
| home／我的 | user-round | A02用户导航；不用旧home房屋图形 |
| order／订单 | clipboard-list | 公共jade映射可备好；管理页面接入属于A03 |
| record／记录 | notebook-pen | 公共映射；私有备忘属于后续轮次 |
| ledger／账面、账单 | book-open | 公共映射；财务/老板页面接入属于A03 |
| user／客户 | users-round | 公共映射；完整客户改版属于A05 |
| 将来统计 | chart-no-axes-combined | 仅素材准备；不加当前角色导航键/路由 |
| 返回 | chevron-left | default浅底／inverse深底 |
| 行内进入 | chevron-right | 有语义需要时依原A02范围使用，不单独造点击热区 |
| 搜索 | search | 原A02没有新增全局搜索授权 |
| 写备忘／置顶 | plus／pin | 后续备忘包；pin无独立事件，未置顶不显示 |
| 二维码图示 | qr-code | 仅图示；真实码仍由既有agentCode接口返回 |

五套固定色：default `#203129`、inactive `#5D7066`、active `#2D6A55`、inverse `#FFFFFF`、brand `#173E32`。底栏active/inactive对应同一几何图形。SVG留在素材库作来源，小程序使用已导入PNG，不直接移植Web的SVG DOM或sprite。

正确：用户“我的”使用active/user-round.png；切到进度后“我的”换inactive/user-round.png。错误：改用users-round表示个人，或因为拥有统计图标就给老板挂未实现的统计入口。品牌继续纯文字；“＋记一笔”继续全角加号文字，不换plus.png。

## 7. 必须保留

原旧图标24文件、旧组件模式、管理角色顺序、字体刻度与适老负例、API/元/升/欠款2500/终止与确认规则全部保留。当前目标仍是首轮4/2/2/3，最终4/2/2/4在后续统计完成后落地。

本补丁只授权原A包继续，B00作者保持停工；A不补后端，不修历史混型数据，不执行部署。

## 8. 验收

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-user.js
git diff --check
```

最后一份用户闭环测试是A02交回条件，P1单独检查时未创建就明确未跑。当前基准为532 PASS＋1旧DEFECT=533（十套件425、foundation42、progress66）；允许新增真实用例，不删除旧ID或降低检查。P1须验证jade选中/未选中及四用户图标路径、未知身份空栏、未注册页面不可达、旧模式路径不变、深底返回可见且图片不重复读屏。导入71文件hash必须保持。

页面视觉对照素材库和T2规范：320/375/430、选中切换、长文字、键盘/安全区、系统大字/读屏；微信编译、截图、真实云和真机各自写证据层级。无截图不能把文字/哈希检查说成视觉通过；无真云不能把mock说成线上可用。

## 9. 交付与停止

追加原A报告，明确引用本P1、阶段候选与图标导入manifest；逐项列实际改动路径/字节/hash、原ID迁移、实际命令及未验证项。A01原报告段保留为历史；A02是新的交付阶段，后续由X重新冻结候选。按四行交回，不提交、不部署、不改模型、不创建或消息通知其他聊天。

## 10. 冲突报告

素材hash不匹配、缺文件、需要未列新图标/新文件、原业务契约冲突：只暂停受影响部分，给X“编号／文件行／预期源hash／实际／建议”；不得自行重画、生成替代图或扩大scope。当前本补丁已核材料与映射，不以同一首次复述为由再次循环等待。
