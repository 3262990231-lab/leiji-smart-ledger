# JADE-01-A · P2任务补丁：修复微信入口模块加载

## 1. 身份、版本、基线

执行者A，完整前端。X于2026-10-04核对并签发。补丁号 `JADE-01-A-P2`，对应冲突 `JADE-A02-G3-01`；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。原JADE-1.1、T2美术、API/权限/单位均不变。

这是已授权原包的缺陷修复，**X已完成本问题核对，收到即可按本白名单执行，不重复同一次首次复述**。本补丁不放行新页面、新接口或下一轮。实时门槛只在76；原baseline、计划manifest、A01/B00候选、P1和图库manifest只读保留。

## 2. 唯一目标

解除 `utils/nav.js` 对 `app.json` 的运行时依赖，让真实微信JS环境加载入口与导航；保留注册路由过滤并补能识别该平台差异的检查。随后继续A02原六页模拟器验证，不能只交Node测试通过。

## 3. 必读与事实

- `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a02-x-diagnosis.md`：X实际错误、检查范围及未验证项。
- `C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a.md`、`round-jade-01-a-p1.md`与本人交付 `delivery-jade-01-a.md`：原契约、素材与已实现行为。
- `C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md`、`docs/ui-redesign/coordination.md`及项目 `lc-jade-delivery`/`lc-jade-art` 技能。

X在同一AppID、与工作区相同NAV配置的微信模拟器中实测：config加载成功；nav报 `module 'app.json.js' is not defined, require args is '../app.json'`。入口仅 `__webviewId__`、没有 `onRetry`。因此不能再将此项仅报为DevTools环境故障。

## 4. 文件白名单与修前指纹

下表根目录均为 `C:/Users/180423/WeChatProjects/miniprogram-7/`，不得转交其他作者同时写。仅这5个既有授权文件可改：

| 绝对路径 | 修前字节 | 修前SHA256 | 用途 |
| --- | ---: | --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 1788 | 52dfa518334394740096f590a70f784d098514976fc4de3a2285d9e8f3d9a81c | 去掉JSON运行时导入，保留过滤与签名 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 24679 | 609724fd45a7ed1b493273ec6ef9c95b96b1eaeba48a726844b797508c9390e3 | 添加JS内可用的注册路由表 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 23946 | c4e0a5becb53bb8010d897f1e25d56f0b1c08db3c1ed1b0094a005017674bb70 | JS依赖检查、路由一致性及原负例 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 42549 | 423d838ca5f8226e8450d7e1c7baf2fc976bd403365affcd899f3824e1e42fe3 | 模拟器模块/入口检查与原六页证据 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md | 47182 | de7b8ba610d358170e90c1749047a6133516f55b6ee790e4e113f0e30d598999 | 保留旧段，追加P2实际结果 |

验证截图/日志用原runner生成的新临时目录；不要覆盖X的 `tmp/jade-01-x-a02-blocker/`。`app.json`只读，17页注册不变；其他A源码/页面/样式、B云函数、共享mock、selfcheck、项目配置、图库、X/C文件均不可改。新故障需要扩大范围时回报，不顺手改。

## 5. 执行顺序

1. 核对上表修前hash与工作区；不回滚已有P1/A02。保留X实证为修前失败依据。
2. 在 `CONFIG.NAV.registeredPages` 定义普通JS数组，其内容与当前 `app.json.pages` 一致。app.json仍是页面注册源；使用离线一致性断言避免两表漂移，不在生产运行时require JSON。
3. `availableKeys(role, pages)`默认读取该JS数组，保留调用方显式传路由数组的能力。继续按真实页面路径过滤；无有效角色/路由配置返回安全空栏。不得改NAV.byRole/items、角色来源、landingUrl或P1图标。
4. foundation补平台依赖检查及路由一致性检查，保留原44项和负例；检查至少覆盖入口、top-nav、bottom-nav的相对JS依赖链，能在修前nav上识别JSON导入/不可解析依赖。测试端可使用Node读取app.json；不能只断言某一行字符串已删除。
5. user模拟器分支先只读检查config/nav模块能加载；安装完整云调用fixture后再reLaunch入口，核对实际Page已注册（自身loading/errorMessage数据与onRetry存在）。失败时输出模块错误并停止，别把后续page.data失败当唯一线索。保留超时、finally恢复与清理；不要输出真实身份数据。
6. 完整微信编译后执行原六页夹具验证：进入、注册、加油、进度、我的、介绍。记录页数据与组件、导航四格、P1选中/未选中图片路径及可用截图；空白截图不得记通过。全量业务云调用保持fixture拦截；不能点真实提交、取消或绑定。
7. 实跑下列回归，将新证据、路径/字节/hash、失败修复过程追加报告；交X停止。

## 6. 固定契约与正反例

- `registeredPages`仅是运行时路由白名单，不授予身份。未知角色仍空栏；服务端权限来源不变。
- Node校验必须比较 `CONFIG.NAV.registeredPages` 与真实 `app.json.pages`；不要从NAV目标反推“所有目标已注册”。
- 正例：当前用户四格 `fuel/progress/about/home` 全可达；显式去掉progress注册路由后只剩 `fuel/about/home`；显式空数组不得显示四格。
- 负例：删掉过滤、try/catch后无声空栏、前端动态解析JSON、给JSON文件伪装JS后不做注册一致性检查、使用未公开运行时全局配置，均不作为本次修复。
- 工作人员2格、财务2格、老板现有3格不变；不新增统计入口。品牌、字号、图标尺寸、触区及旧组件模式不变。

## 7. 必须保留

P1的指定70 PNG＋许可、旧24图及导入manifest不动。所有云规则及业务口径保留：老板＋财务终止、仅老板确认、欠款2500、软删除、已有订单生命周期和代理审批。A02的会话隔离、异步作废、双区分页/游标、错误保留表单、显式确认和离开守卫不退化。

原报告的A01/P1/A02历史hash保持，不将其改写成新结果；新段列本次5文件中实际改动及最新完整交付表。B输入和未触及文件继续核hash。

## 8. 验收与命令

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-user.js
node tools/local-test/run-jade-user.js --simulator
git diff --check
```

修前X实跑基准：旧十套件424 PASS＋1旧DEFECT；foundation44、progress66、user62，共596 PASS＋1旧DEFECT=597。新增用例另计，保留既有ID、负例与检查强度，WARN1按实际内容记录。

修复需同时满足：①生产相对依赖可由微信JS模块加载；②JS路由表与17页注册一致及缺路由负例通过；③微信整包重编译后入口有自身数据/方法，顶栏/底栏实际可读，原六页模拟器检查完成，相关模块异常消失；④fixture恢复与会话清理有实际输出。Node通过与局部wcc/wcsc成功不能替代③。

模拟器仅证明当前夹具运行。真实listMine云联调、索引/混型数据、C审、最终视觉及Android/iPhone设备均另验；不把模拟器系统信息当真机信息。

## 9. 交回与停止

按“做了什么／产出文件路径／待确认／下一步”四行交回；附报告绝对路径与真实字节数、修后文件SHA256、实际命令/退出码、截图/日志原路径、未验证项。X复验后才重新冻结整轮候选。

不提交、不部署、不改模型或项目配置、不创建/消息通知其他聊天、不派子智能体、不接后续轮次。原首次复述已核对，本P2也是X已核对的定向修复范围。

## 10. 冲突与环境处理

若失败，报告编号/当前hash/文件行/实际命令与错误/排除项/所需裁定；只停冲突部分。若端口因沙盒受限，走正常本机访问审批，不能把连接失败误记业务错误。同一环境故障有界重试，不重装、不切基础库、不改glass-easel/lazyCodeLoading或开启agent.skills。

修nav后仍有新错误就交回新的证据；不提前宣布其余页面已无问题。本次不存在新的业务决策问题，不重复询问已确认口径。
