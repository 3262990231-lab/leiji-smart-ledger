# JADE-01-A · A01 公共基础自测交回

日期：2026-10-04。执行身份：A（完整前端），规格 JADE-1.1 / JADE-1.0-T2。
基线 HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`。
开工依据：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-x-start-review.md 与 docs/76 当前 A01 放行；原任务白名单不扩展。

## 1. 结论与分阶段边界

**本报告只交 A01，不是 JADE-01-A 整包完成或产品验收。** 公共基础代码与本地行为检查已落盘，等待 X 复核组件/适配器。A02 页面视觉改造、progress 四件套、真实分页接入、用户闭环测试尚未实施，B00 尚未经 X 验收放行。没有使用任何“已验收/已部署”的 B00 版本。

原十套件 419 项覆盖保留：418 PASS + 1 旧 DEFECT。会话新增 S-13 至 S-18 共 6 项，十套件现在 424 PASS + 1 DEFECT = 425 项。独立执行新增基础套件 JF-01 至 JF-42 共 42 项，全部 PASS。因此本阶段合计 **466 PASS + 1 旧 DEFECT = 467 项，FAIL=0**（重复运行不重复计数）。

双解释器 selfcheck 均 exit=0、FAIL=0/WARN=1；PAGE 152/152；SESSION 18/18；JADE FOUNDATION 42/42；git diff --check exit=0、无输出。A/B 自测不是 C 独立审查，也不证明微信编译、真云或真机。

## 2. 实现内容及接入限制

- 新建纯文字 brand-mark 四件套，完整“磊记 · 真实代理名”，空代理仅“磊记”；13px/500，原字体栈，无图形、底色或点击动作。静态辅助阅读只标一次完整名称，子文字 aria-hidden；实际读屏仍未采集。
- 新建 styles/jade.wxss，通过 app.wxss 首行 import 引入。仅 jade 作用域生效；用户/管理双密度、状态边条、欠款红与普通支出分开。原 fs-* 刻度、旧 THEME 和管理页样式保留。全局字号仍在 app.wxss/import 链，不新添页级字号。
- 顶栏 opt-in 属性 jade/tone/density/showBrand/agentName；保留旧模式、返回栈判断和原胶囊尺寸算法。用户48px、管理44px热区；长代理名允许换行，实际导航高度测量回填占位。墨玉深底只是显式组件属性，不重染旧管理页。
- 底栏 opt-in jade；用户四格配置顺序 fuel/progress/about/home，文案“我的”，复用现有线性位图。**当前 app.json 未登记 progress 且四件套未创建，实际只渲染可达的 fuel/about/home 三格**。工作人员/财务/老板维持 2/2/3，不挂未来统计。可达格源自实际注册路由。
- 导航仅接受全局会话中的账号、已知角色、有效字符串租户；停用/删除身份为空态。页面 role/fallback 只核验一致性，不授予管理资格，服务端仍是最终权限依据。
- cloud.call 保留签名并只返回 data：boolean ok 优先；否则只认数值 code:0；拒绝字符串“0”、空/缺失/数组信封、业务错误与 ok:false+code:0；网络错误单独归类。身份票据阻止换账号/租户/角色后的旧云响应返回。
- cache/session v2 作用域含账号/角色/租户及传入页面名或完整 route/query 字符串。旧键不读；身份变化清理本地页面缓存、非敏感视图、sessionDrafts、脏标记和旧代理码暂存。cache 返回副本，保留30秒新鲜期。新增 capture/isCurrent 供 A02 在处理响应与写缓存时核验。
- app.js 只增加身份清理/原子更新入口，云初始化未改。pages/index/index.js 仅接入原子服务端身份和未知身份重试安全态：防止新的安全落地 URL 让旧入口反复 redirect 自己。不进行 UI-10 视觉改造，不改登录动作、注册流程或绑定协议。
- 顶栏返回/底栏点击/新 swipe.navigate 可调用当前页 beforeLeave；等待确认期间换身份不跳转。**现存用户页尚未实现 beforeLeave 草稿提示，也未切换到 swipe.navigate**，属于 A02，不能将基础守卫测试写成用户全流程验收。
- scale-map 增加递归 import（源码行号可追溯）、px/rpx、多类/后代选择器、CSS优先级及各屏宽 sizePx。保留旧刻度值/最后字号段/页级字体告警与篡改负例；未知字体单位、选择器、条件样式、缺失/越界/循环 import 不静默放行。

未改云函数、管理页面、图片、业务配置、共享 mock、selfcheck、docs/76/80、原任务书或他人交付报告；未提交、部署、建集合/索引、发布、创建聊天、派子智能体或改模型配置。共享工作区中 B 的 oilRequest.listMine 差异不是 A 产出，也不是 B00 已验收的证明。

## 3. 实际产出文件

以下24个源码/测试文件已用 Get-Item 与 Get-FileHash 核实；路径均为绝对路径。报告本身为第25个文件，字节数在聊天交回时给出，避免自引用 hash。

| 绝对路径 | 字节数 | SHA256 |
| --- | ---: | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.js | 2134 | A2385AC236874CADFE74831BEE651B91F5C892CD49594D2EA5BBCF4F79C7B391 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.wxss | 4956 | F4A5E5443229DA96D6CAEE50A8968676E35299F0C66ABA5A8A4FBFA85B9AB2F7 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js | 3762 | 863769094CF23D3CC17EBB1CABFDFD89310B68DC1EE557A69DFE15D27B028BA3 |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 3453 | B2EA14D5B3D6245D93627AE1B7451D84F73661DCAFC4A5EEB721E396FE2624BA |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 24336 | 6C2D9E18B7B620DEEA0E0175AA3BCF50B83F5D33DDA57BAF6E763B1E0668AD38 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 1788 | 52DFA518334394740096F590A70F784D098514976FC4DE3A2285D9E8F3D9A81C |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cloud.js | 2293 | 292B6953743E76EA7B77B92A255E38FB0793F2667364DF763D437964F0D998F2 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cache.js | 3461 | 2ADAB42DD131296BF043C992F1FA43427613BD7650C13730A02F17AC31F12B1A |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/session-state.js | 6537 | 35FEC9FE8F767C1DEAC6852F26FF50A1C26C48A18CD6B0F4025A26A0BCE05555 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/swipe.js | 4492 | 34D90434A4D22D5F578F26E4BA6029A594C702AE8250DBC560D2DE1CCC904819 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.js | 800 | FA6B140C1D95A087DA2747778D76E2C9D7E028C2211F7088EE05E74AA01E927E |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.json | 24 | 3CAC147888C7F1804CA5C8FD5AECA071CC29E1A776C6C7C6D52D823C4F568EF3 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxml | 144 | B68438BAC75CD03B0A71AC11D370C4172ECC191C01C88386747CFF55E698573B |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxss | 260 | D5033DE842EDF66B41D00A49FE27FDD81D2687471C147F879D1B18BDCADB4CE0 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 6356 | 47AAA088D77E3DE713C1B420242AF989467A69A3D9398BF63D36C64787037953 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 899 | AD9B3C80709EC71135F6C1BFE34D8CBFBBEA680C11CAFDDADBFBF76E3F5048E3 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | 5812 | 63376F430A77B76BE50DA7024DCA272AF827F2DA031CB3BB410406E94E630EFA |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.json | 100 | 7A28CE12F7B63BC277DEF87FB0B6935EE395CE4681C64258AC5184D43D757385 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 1629 | 1E5FD7EAE53E151077D7632418BD84771F6472925827C302FCD7D1EC9DE3C38C |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | 2481 | 997371C5C812117C6F15450A9B66D0AC183D521293A418304AA23E153AEBF907 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 21713 | 245355FE5E188B4695304593CC154D3BF8BC352D370046D532CB29DBF0B3931E |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 372590 | 8A783BF4BA124D3166A26659E0061E4880D8B982E03362DFB6B4C1DC7A712723 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js | 8744 | 7E477FA7AC0FDD3B8BD1F8280E296FAA84115E6DEC899C3E6FF4B176183F37AE |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 16289 | 2976CFDA3A129772070F67D2BB6A7E59583D99341594A248D3DB4730BA7A66D1 |

报告路径：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md。

## 4. 原测试迁移表

没有删除或改名原 PAGE ID；只读比对输出：`Existing PAGE test IDs preserved: 152/152 PASS`。原 S-01 至 S-12 全部保留，新增 S-13 至 S-18。

| 原ID | 新断言/夹具与理由 |
| --- | --- |
| P-01/02/03/04/30/49 | 登录夹具补服务端 attribution.tenantId；四个已知角色分流与未注册去注册页断言不变 |
| P-47 | ghost 原“按客户兜底”迁移为零导航、入口停止加载且可见错误；不自我重定向或猜管理身份 |
| P-48 | 七种身份仍全部覆盖；四种已知身份正确导航，ghost/空/大写 ADMIN 三种被明确拒绝，无废弃工作台 |
| P-40/41/42/43/45/53/54/57 | navComponent 夹具拥有真实账号/角色/租户；单个快照结束取消订阅，动态订阅另由 JF-22 实测；原主题、角色格子、高亮/非当前格可点等正反例保留 |
| P-44 | 未知/空身份从旧“fallback给用户/工作人员”迁移为安全空栏；合法全局admin仍优先，页面fallback不授角色 |
| P-54 | typo key仍跳过、不崩溃；整组无有效key改为空栏，不跳到另一个角色 |
| P-58/59 | 补齐用户、staff、finance真实会话夹具；仍验证左右相邻、不循环、短/慢/纵向/非用户不跳转；未注册progress被过滤 |
| P-68/76/79/128/146 | 管理/用户行为夹具补账号租户，避免把“只有role”的未知身份误当有效登录；终止、确认、取消、填单等原业务断言不变 |
| P-80 | 补有效会话；旧 cache:home:o1 断言迁为 cache:v2:[账号,user,leicheng,home]；首屏/新鲜期/置脏请求次数不变 |
| P-82 | 管理顶栏夹具补账号租户，保留刷新事件、上一页返回和合法角色落地；未知身份返回另由 JF-28/40 覆盖 |
| S-01至12 | 初始会话夹具补user+tenant，所有原断言保留 |
| S-13至18 | 新增route/query隔离、同号换角色/租户、未知租户拒绝、旧视图键失效、A→B→A旧票据拒绝 |
| P-50/51/52/55/56 | 未删除或关闭字号检查；旧fs-40篡改对照仍失败，新px/import和双密度反例由JF-34至37补充 |

额外只读配置对比：除NAV/THEME外所有CONFIG字段与HEAD完全一致；去掉新增jade后旧THEME完全一致；staff/finance/admin NAV顺序一致。实际输出：`Business CONFIG + legacy THEME + management NAV unchanged: PASS`。

## 5. 实际命令与输出

以下输出来自本阶段真实命令；所有新组件/作用域文件在检查前已落盘。没有将预览HTML、静态图册或 B 的测试计入 A 的证明。

### windowsPS51

命令：`powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`；exit=0。

```text
== 1. JS syntax (node --check) ==
  [PASS] checked 62 files, 0 failed

== 2. JSON validity ==
  [PASS] checked 45 files, 0 invalid

== 3. Route files declared in app.json ==
  [PASS] all 16 pages have .js and .wxml

== 4. Document references (numbered docs and round task books) ==
  [PASS] all 107 referenced docs exist

== 5. Cloud functions ==
  [PASS] checked 9 functions, all have index.js + exports.main + package.json
  [PASS] no ADMIN_OPENIDS whitelist in cloud functions (admin check single-sourced)

== 6. Secret scan (mini program side) ==
  [PASS] no secret-like strings in pages/ utils/ app.js (rg)

== 7. WXML class coverage ==
  [PASS] checked 24 wxml files, every class is defined in some wxss

== 8. project.config.json ==
  [PASS] cloudfunctionRoot = cloudfunctions/

== 9. Local cloud-function cases (mock) ==
  [PASS] privilege/boundary: PASS=40  FAIL=0  DEFECT=1  (total 41)
  [PASS] features: FEATURE PASS=25  FAIL=0  (total 25)
  [PASS] pages: PAGE PASS=152  FAIL=0  (total 152)
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=61  FAIL=0  DEFECT=0  (total 61)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=43  FAIL=0  (total 43)
  [PASS] round-13 session state: PAGE PASS=18  FAIL=0  (total 18)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=26  FAIL=0  UNKNOWN=0  (total 26)

== 10. Compile-risk static checks (WXML / WXSS / usingComponents) ==
  [PASS] checked 24 wxml files, all tags balanced
  [PASS] checked 26 wxss files, braces balanced
  [PASS] checked 31 component references, all files present

== 11. Front-end -> cloud function action mapping ==
  [PASS] checked 41 front-end call actions, every one is implemented
  [WARN] implemented but never called by a page (dead feature?): agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, oilRequest|listMine, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore

== 12. Image asset naming ==
  [PASS] checked 24 image files, all follow the naming rule

========================================
FAIL=0  WARN=1
RESULT: offline checks passed
Still NOT verified: DevTools compile, cloud deploy, real device,
and the docs/50 cases that need a live cloud environment.
```

### pwsh7

命令：`pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`；exit=0。

```text
== 1. JS syntax (node --check) ==
  [PASS] checked 62 files, 0 failed

== 2. JSON validity ==
  [PASS] checked 45 files, 0 invalid

== 3. Route files declared in app.json ==
  [PASS] all 16 pages have .js and .wxml

== 4. Document references (numbered docs and round task books) ==
  [PASS] all 107 referenced docs exist

== 5. Cloud functions ==
  [PASS] checked 9 functions, all have index.js + exports.main + package.json
  [PASS] no ADMIN_OPENIDS whitelist in cloud functions (admin check single-sourced)

== 6. Secret scan (mini program side) ==
  [PASS] no secret-like strings in pages/ utils/ app.js (rg)

== 7. WXML class coverage ==
  [PASS] checked 24 wxml files, every class is defined in some wxss

== 8. project.config.json ==
  [PASS] cloudfunctionRoot = cloudfunctions/

== 9. Local cloud-function cases (mock) ==
  [PASS] privilege/boundary: PASS=40  FAIL=0  DEFECT=1  (total 41)
  [PASS] features: FEATURE PASS=25  FAIL=0  (total 25)
  [PASS] pages: PAGE PASS=152  FAIL=0  (total 152)
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=61  FAIL=0  DEFECT=0  (total 61)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=43  FAIL=0  (total 43)
  [PASS] round-13 session state: PAGE PASS=18  FAIL=0  (total 18)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=26  FAIL=0  UNKNOWN=0  (total 26)

== 10. Compile-risk static checks (WXML / WXSS / usingComponents) ==
  [PASS] checked 24 wxml files, all tags balanced
  [PASS] checked 26 wxss files, braces balanced
  [PASS] checked 31 component references, all files present

== 11. Front-end -> cloud function action mapping ==
  [PASS] checked 41 front-end call actions, every one is implemented
  [WARN] implemented but never called by a page (dead feature?): agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, oilRequest|listMine, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore

== 12. Image asset naming ==
  [PASS] checked 24 image files, all follow the naming rule

========================================
FAIL=0  WARN=1
RESULT: offline checks passed
Still NOT verified: DevTools compile, cloud deploy, real device,
and the docs/50 cases that need a live cloud environment.
```

### foundation

命令：`node tools/local-test/run-jade-foundation.js`；exit=0。

```text
JF-01 PASS 旧ok:true返回data
JF-02 PASS 旧ok:false即使code=0仍拒绝
JF-03 PASS 数值code:0返回data
JF-04 PASS 字符串code:"0"不是成功
JF-05 PASS 业务错误码原样拒绝
JF-06 PASS 空对象不是成功
JF-07 PASS 缺少信封不是成功
JF-08 PASS 数组畸形信封不是成功
JF-09 PASS boolean ok优先于矛盾code
JF-10 PASS 非boolean ok仅按数值code判定
JF-11 PASS 网络失败单独归类且加载复位
JF-12 PASS 慢响应在换账号后不能交给调用页
JF-13 PASS 同账号换租户也拒绝旧响应
JF-14 PASS 同账号换角色也拒绝旧响应
JF-15 PASS 品牌只显示完整文字，空代理仅磊记
JF-16 PASS 品牌13px/500且深浅底只改变字色，长名不截断
JF-17 PASS 用户四格目标已定义，未登记progress不渲染死入口
JF-18 PASS 工作人员/财务/老板2/2/3，财务无分析，老板不挂统计空页
JF-19 PASS 未知role或tenant无导航，页面fallback不能伪造管理身份
JF-20 PASS 底栏未知key无动作，当前格不重建，其他可达格跳转
JF-21 PASS 底栏用户48px/管理44px热区和底部安全区有实际绑定
JF-22 PASS 身份变化通知真实组件立即清除旧角色入口
JF-23 PASS 底栏未保存守卫拒绝离开，等待期间换身份不跳转
JF-24 PASS 用户横滑遵循可达相邻格，管理与未知身份不响应
JF-25 PASS 横滑跳转也调用未保存守卫且防伪造目标
JF-26 PASS 顶栏墨玉深浅底、胶囊避让、48/44px热区，旧样式仍保持
JF-27 PASS 顶栏长代理名按实际测量高度更新占位
JF-28 PASS 顶栏返回使用同一未保存守卫，未知身份回安全入口
JF-29 PASS 旧缓存/视图键失效；新键含账号角色租户查询作用域
JF-30 PASS 换租户清缓存/草稿/旧代理码/脏标记，不重读旧内容
JF-31 PASS 同账号换角色/账号切换均清缓存，旧请求票据不能写新身份
JF-32 PASS 未知身份不持久化数据，停用/删用户不提供入口
JF-33 PASS 缓存读写为副本，新鲜期/脏标记仍生效
JF-34 PASS 作用域样式不覆盖旧管理页；import与字号源码可追溯
JF-35 PASS 320/375/430的用户/管理双密度px不随屏宽缩水
JF-36 PASS 解析器正确处理后代/多类选择器优先级并在无jade时不泄漏
JF-37 PASS 旧fs-40篡改负例仍拒绝，unsupported字体/条件/import不静默放行
JF-38 PASS 文字前景对比、债务红与普通支出分离，状态不只依赖颜色
JF-39 PASS 系统大字/安全区基础策略无固定文字高度与省略，品牌辅助名称只读一次
JF-40 PASS 登录返回未知角色/租户留入口重试，不自我跳转或进入管理页
JF-41 PASS 登录原子更新真实角色/租户，旧缓存立刻清理后再落地
JF-42 PASS 实际存储枚举清掉旧缓存，但保留非缓存偏好
JADE FOUNDATION PASS=42 FAIL=0 (total 42)
LIMIT: 本地替身与静态字号计算；未证明微信渲染、键盘、系统大字、读屏或真机。
```

### session

命令：`node tools/local-test/run-session.js`；exit=0。

```text
case   result  detail
-----  ------  ------------------------------------------
S-01   PASS    数值与布尔状态原样保存且读取为副本 -> {"scrollTop":128,"folded":true,"keyword":"门店"}
S-02   PASS    openid 与路由共同隔离状态 -> key=view:v2:["openid_b","user","leicheng","/route-a"]
S-03   PASS    同一账号不同路由互不串状态 -> {"view:v2:[\"openid_b\",\"user\",\"leicheng\",\"/route-a\"]":{"scrollTop":9},"view:v2:[\"openid_b\",\"user\",\"leicheng\",\"/route-b\"]":{"scrollTop":10}}
S-04   PASS    patch 保留旧字段且 clear 只清当前路由 -> {"scrollTop":9,"keyword":"新值"}
S-05   PASS    白名单摘取不保存 loading、错误或未提交表单 -> {"month":"2026-09"}
S-06   PASS    页面滚动恢复无动画并保留数值 -> [{"scrollTop":321,"duration":0}]
S-07   PASS    七个角色底栏页面全部接入会话状态保存 -> 7/7
S-08   PASS    未提交表单不进入页面状态白名单 -> request/record/orders/finance
S-09   PASS    账面保留月份（含 baseMonth）筛选排行折叠与独立滚动位置 -> view-fields(含 baseMonth) + scroll-view
S-10   PASS    统计折叠有 80/36rpx 回差且流水双击才进入详情 -> collapse=80 expand=36 doubleTap=350ms
S-11   PASS    账面月/年收入切换按 openid + route 保存且不把年度响应塞进状态 -> incomeScope=true annualResponse=false
S-12   PASS    年度页只保存年份与滚动位置（双图同页，不再存图形模式），不保存加载/错误/Canvas 对象 -> {"year":"2026","scrollTop":456}
S-13   PASS    同一页面不同查询串隔离，不混current/history视图 -> 
S-14   PASS    同账号角色变化清旧视图，键包含角色 -> 
S-15   PASS    同账号同角色换租户清旧视图，键包含租户 -> 
S-16   PASS    未知租户不能读取或写入有效视图 -> 
S-17   PASS    旧openid-only视图键不被重新读取 -> 
S-18   PASS    身份A→B→A也不能复用旧异步票据 -> 

PAGE PASS=18  FAIL=0  (total 18)
LIMIT: 静态接线与工具逻辑，不代表真机滚动手感。
```

### PAGE与差异检查

命令：`node tools/local-test/run-pages.js`；exit=0。

```text
PAGE PASS=152  FAIL=0  (total 152)
LIMIT: mock runtime. Does not render WXML or reproduce dataset coercion.
```

命令：`git -c core.safecrlf=false diff --check`；exit=0；stdout为空。其等价默认命令 `git diff --check` 也已 exit=0，仅有仓库原有LF/CRLF提示。

保留 WARN=1 是“后端已实现但页面未调用”的动作集合告警，不是关闭检查。其中 oilRequest|listMine 是共享工作区 B00 新实现尚未接 A02 的明确阶段状态；其余为基线未接页面动作。早期自检发现 top-nav 动态类名被截为 jade--/manage 的额外告警，已改为真实 JS 密度类绑定，最终 WXML class coverage PASS，WARN由2回到1。

## 6. 未实施/未验证项与X下一步

- B00使用版本：无已通过X的版本，未声称部署/真云可用；不因共享文件出现listMine就接入。
- app.json与用户/注册页面四件套未迁移；唯一页面JS变化是 UI-10入口身份安全态。UI-01至04、UI-10至14的真实视觉/闭环仍留A02，未把公共组件当成九模板或整个用户界面完成。
- C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js 尚未创建/执行；progress尚未创建/登记。整包“新增两套测试、用户四页可达、current/history独立分页、成功按request._id定位、取消移区”等验收仍未满足。
- query慢响应、未保存草稿的页面级即时清理/提示、提交防连点、失败保输入、后页失败保前页、个人记录/归属变更真实接入：尚待A02。基础层只提供作用域键、身份票据和离开守卫入口。
- 本阶段未执行微信开发者工具编译、微信预览或模拟器视觉截图。虽检测到本机CLI存在，没有把存在工具当编译/预览成功。截图原图路径：未采集；没有本轮可引用微信截图。
- 320/375/430仅执行本地px计算与底栏格宽几何检查；长代理名仅组件数据与模拟测量行为检查，**不是实际渲染结论**。键盘、安全区真机布局、系统大字、读屏、实体点击、T2最终视觉：未验证。设备/OS/微信版本：未采集。
- 真云调用、集合权限、索引、下载MATCH、云部署、发布：未执行。C独立审查：无。本报告为A作者自测。
- 按lc-jade-art保留旧管理主题与品牌13px例外；按lc-jade-delivery分阶段交回，不自动接下一包。X需核实本报告文件真实存在与字节数、复核24文件白名单/组件/适配器/原ID迁移，维护唯一待办docs/76及证据docs/80。随后待B00经过X验收、明确A02放行，再由需求方转交继续指令。

本阶段交回后停止；不自动等待或启动A02。

---

# JADE-01-A · P1 / A02 最新交付（2026-10-04）

本节是追加阶段，不替换上方A01历史结论。执行者A，完整前端；按原53文件白名单和P1补丁交回，未进入A03管理页/统计/备忘。本节为作者自测，不是C独立审查或产品最终验收。

## 1. 当前结论与放行依据

- P1指定图标已在显式jade模式采用；A02六个用户/进入/注册页面与progress四件套已落盘。用户实际导航为fuel/progress/about/home，管理2/2/3不变。
- 本地13套件合计597项：596 PASS、0 FAIL、1原DEFECT；不把双解释器重复执行算成新增覆盖。原十套件425项保留，foundation44、B00 progress66、user62。
- 微信自带wcc/wcsc局部编译退出0；**模拟器整包运行/截图检查未通过**，仅取得空白占位截图，不能认定视觉通过、真云分页可用或设备验收。
- HEAD仍为 `7a4217d78f985aea229cabf23605e4222a56b5db`。没有提交、部署、发布、创建对话、发消息、派子智能体、改模型或编辑其他线文件。
- 放行：P1任务（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a-p1.md`）、原A任务（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a.md`）、X阶段核对（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-x.md`）。首次确认已由X核对，本次没有重复等待同一次确认。
- 阶段候选：jade-01-a01-b00-candidate.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a01-b00-candidate.json`），SHA256 `f09139d27bdf58e908c0082c24de00b5d5eaf55df2e57510de8f6af3e469c38c`；开工核28/28。A本节改动是候选之后的合法新差异，旧候选没有被覆盖或冒称最新冻结件。
- 素材：jade-01-icon-import.json（本地未公开证据：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-icon-import.json`），SHA256 `142570cafaf9af03f9fa2738ca656ca81e2f30166ea574e14c0b1bd4e1208668`；开工及交回核源/目标71/71，旧图24/24 SHA一致。previousImages只有sha256，没有bytes；核旧图按它实际枚举的hash字段，不凭缺失bytes报素材漂移。

## 2. 实现与保留的业务边界

P1：config仅NAV/THEME添加固定PNG映射；底栏inactive/active同形切换，“我的”使用user-round，显示尺寸仍24逻辑px；顶栏浅/深底分别default/inverse返回。旧模式、原24图、刷新图、品牌纯文字和静态辅助名称保留。没有绘制新图、CSS滤色或给统计图标挂路由。

UI-10/11：进入页品牌/说明/明确进入按钮，按login真实角色分流；读取中防双点，失败可重试。注册字段仍姓名1–30、可选11位手机、地址≤60、容量升，空值不填演示数据；服务端决定role/tenant。代理码扫码/输入只resolve，确认才register/bind；未注册login也有openid，现改按profile注册状态决定是否先登记。注册成功但bind失败保留资料和码，下次只重试bind。慢resolve、换身份和输入新码不能被旧结果覆盖。

UI-01：申请页只有amount升、原expectAt格式/20字、remark/100字与动作，不再带订单历史或取消。累计欠款仅取oilRecord.list服务端totalDebt；不改变欠款2500云端拦截，不添加“已有进行中禁止申请”。失败留输入，提交期间防双点/改输入。成功按create返回request._id编码跳progress?id=；缺ID或导航失败提示核对，不允许再次提交制造重复单。旧钱仍元，不接Cents。后台欠款拒绝沿原FORBIDDEN及真实说明显示，不虚构新的后端错误码。

UI-02/12：progress四件套与app.json同步登记。current/history独立pageSize20与opaque cursor，严格检查schemaVersion1/section/list/hasMore/nextCursor及分区状态；不解析/构造游标，不回退旧list20条。后页失败保前页与原游标，刷新失败的重试仍从失败的null游标发出；INVALID_CURSOR明确手动刷新，不能静默归第一页。ID去重，末页停止请求，当前/历史互不覆盖。较新查询使旧响应失效；分页FORBIDDEN清身份/两区/详情。新ID详情即使不在第一页仍用原list+requestId请求，NOT_FOUND明确不可用，无管理详情跳转。取消仅已加载本人pending，确认后updateStatus/cancelled；成功刷新两区移区，失败保旧状态，accepted/done/伪造ID无写请求。状态文字+边条不只靠颜色，未知状态“状态待刷新”，缺confirmed按旧兼容。

UI-03：介绍内容有意留空；不请求serviceList、不制造宣传、资质、价格或空数据错误。不删除历史后端接口或旧废弃页。

UI-04/13/14：提醒、记录动作和近期个人记录先于资料/归属。资料可展开，非敏感展开/滚动可恢复；表单不进入视图状态或缓存。记录仍oilRecord.add，amount升、remain空传null/否则数值、remark原字段；不创建订单、不录经营收入、不改提醒算法。申请换代理扫码只填码，明确提交requestChange后pending，目标接受前不改tenant。login原子刷新归属，scope变化清旧记录/草稿并重拉新租户记录；不显示不认识租户的内部ID代替名称。

跨页保护：页面监听账号/role/tenant/失权变化，立即清列表、详情、草稿与旧代理信息；异步响应检查身份票据与各查询序列；卸载后不再更新页面。底栏、横滑、配套页顶栏返回共用beforeLeave；提交中不能离开，未保存内容确认放弃才离开，弹窗异常安全拒绝。记录/归属弹层关闭同样确认，输入有辅助名称，固定弹层接键盘高度和安全区。**这些是本地逻辑与样式接线证据，不宣称系统返回键、真实键盘、大字或读屏实测通过。**

美术与交付技能影响：lc-jade-art限定jade作用域、用户18px正文/40px主数量、48px热区、长文换行、纯文字品牌和次级资料层级；旧管理主题未被重染。lc-jade-delivery限定A完整前端、B文件只读和分阶段交回；76/80由X维护，本次未越权回写。

## 3. 当前文件清单（实际路径、字节、SHA256）

相比JADE开工baseline，共47个A源码/测试文件发生累计变化；其中本P1/A02改动32个，15个A01文件原样保留。本表列当前真实文件，而上方A01表保留当时历史hash。其余5个授权文件没有修改：utils/invite.js、bottom-nav.json/.wxss、register.json、service.json。报告为第48个累计交付文件，自身字节数在聊天交回，不作自引用hash。

| 绝对路径 | 字节 | SHA256 | 本阶段 |
| --- | ---: | --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.js | 2134 | a2385ac236874cadfe74831bee651b91f5c892cd49594d2ea5bbcf4f79c7b391 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.json | 917 | f1e70508c257e9303b4d63e4e61ff49bf618dc398048dd4160e22e9b4c2dc552 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.wxss | 4956 | f4a5e5443229da96d6caee50a8968676e35299f0c66aba5a8a4fbfa85b9ab2f7 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 24679 | 609724fd45a7ed1b493273ec6ef9c95b96b1eaeba48a726844b797508c9390e3 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 1788 | 52dfa518334394740096f590a70f784d098514976fc4de3a2285d9e8f3d9a81c | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cloud.js | 2293 | 292b6953743e76ea7b77b92a255e38fb0793f2667364df763d437964f0d998f2 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cache.js | 3461 | 2adab42dd131296bf043c992f1fa43427613bd7650c13730a02f17ac31f12b1a | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/session-state.js | 8005 | 968b3108ceecb0222b5772b1ffc435937a8d229555463f4880a23c8a2e6366f0 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/swipe.js | 4492 | 34d90434a4d22d5f578f26e4ba6029a594c702ae8250dbc560d2de1ccc904819 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 5129 | d028a999a417d6367f4a67e01a6ffa4f7c98a3e4a57a8e876bb7d48e1032811e | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.js | 800 | fa6b140c1d95a087da2747778d76e2c9d7e028c2211f7088ee05e74aa01e927e | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.json | 24 | 3cac147888c7f1804ca5c8fd5aeca071cc29e1a776c6c7c6d52d823c4f568ef3 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxml | 144 | b68438bac75cd03b0a71ac11d370c4172ecc191c01c88386747cff55e698573b | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxss | 260 | d5033de842edf66b41d00a49fe27fdd81d2687471c147f879d1b18bdcadb4ce0 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 6516 | 4027d7b63643ac3e4404ce8ee8dd2a3a874788de93f0d89a2a1e8aa79c8ff075 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 899 | ad9b3c80709ec71135f6c1bfe34d8cbfbbea680c11cafddadbfbf76e3f5048e3 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | 6075 | 5e840d30e8130843cd22209e76ab8b80773f0c98d54e983abc1e7803078dcec5 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.json | 100 | 7a28ce12f7b63bc277def87fb0b6935ee395ce4681c64258ac5184d43d757385 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 1655 | 303407e5f030e7d8c509421a0cd9516f02ddd49378d80097a5dad6ce17ecd01b | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | 2481 | 997371c5c812117c6f15450a9b66d0ac183d521293a418304aa23e153aebf907 | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js | 4126 | 13c735951f41e7e5d623bd81561fafda46cb2a0c513aa50b6400f421525b5e8b | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.json | 145 | 9a09e3032db0e2f0a21e3ee97998b5ba923a3e338561bcb050afe82665744f5b | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxml | 921 | 7d71845df0abecee666c7da9d48ddb0d27f2cf9dc2c9c3f44f7b825383772ba4 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.js | 8559 | 23ddf7a27b927e7e4d6c0a25ffa5c1a9cd0481544085796beebe29b0cb20c505 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxml | 3567 | cf76a98838580c8a30b98e7bdda8fddd35f0f6c98fba55e34703384ab2b38226 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js | 5165 | 93d412d1d5e3460b1d779be7dd1f561e12a3e48443c5b868c5942006219d2c0a | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.json | 206 | 31d8e967e3fa949b7d8874788c46362730d8807f84c59203d93fcc47d383cad9 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | 2636 | ea01fa38c9c817b34c1ed663dd8f06401c5efb82bc46dfee5e1679f75464f736 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js | 12023 | 28105c26f059ea6aa50af12a38f41323dbedda78d066fdba05aa7e20078e3d09 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.json | 233 | bf157b6cee2b4af69173e7bbdfb0806e9e568faf5fdf967b21d2e2bb0f892089 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | 7310 | 1ac716f71de8f399e9c8485ba2659bcfd1524b081224b850c3f728e17967a4ef | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.js | 1657 | faa3e6f435c7bd55ea0584bfa8e9ded754d4ee9ad081ec5886bb92ade0f7dc18 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxml | 727 | 3a60cb07fc8e1e1f7071937489e750b454aac0b8a20f3efe1bae109a79e6afd1 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js | 9877 | 8c265caea2841c3b55b24aa26285eabe910d4356c0dfcafe2cfe825b49b996f1 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.json | 233 | f2dc6d178ae00c7be6d42d187e87877b667c4a9368e588c1df3e1b3291645135 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml | 5181 | b6087b9c8ab3af6e900579c806cda293626d8f1640c8d92ec4b853100f89346c | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss | 95 | a5575cbf587286dfa2aefe202751fc92c3b3e3585982b349e8c4e46325dd4b01 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 23946 | c4e0a5becb53bb8010d897f1e25d56f0b1c08db3c1ed1b0094a005017674bb70 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 42549 | 423d838ca5f8226e8450d7e1c7baf2fc976bd403365affcd899f3824e1e42fe3 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 371723 | 9c986562eeea7fe1b4d9ac7fab9f6e51e44b924d2aec89d206ab965cca9fff42 | P1/A02 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js | 8744 | 7e477fa7ac0fdd3b8bd1f8280e296faa84115e6dec899c3e6ff4b176183f37ae | A01保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 16289 | 2976cfda3a129772070f67d2bb6a7e59583d99341594a248d3db4730ba7a66d1 | A01保留 |

B只读输入：C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js，56760字节，SHA256 `0cbd925cb39aefad8905b631482c283248bfe52d72da39dede54feb91d7a61e6`；run-jade-progress.js为30136字节，SHA256 `c5ad85d35f606f98b9320ae8474c77a1950e88fd95405dce9e671f669fd9a00f`。候选中B源码/测试/报告3/3不变，其他17份云端baseline文件hash不变；共享原测试/替身10/10、selfcheck的X修订hash不变。原管理页面、project两份配置与旧图片git diff为空。**这仍只是本地版本，不是云版本或下载MATCH。**

## 4. 旧ID迁移与新增覆盖

保留原PAGE152个ID和负例，没有改共享mock/selfcheck、删用例或关闭字号审计。

| 原ID | 本轮等价/扩展断言 | 原因 |
| --- | --- | --- |
| P-08 | 两注册路径相同，改断言同步redirect后无需800ms延时 | 新提交导航防迟到，不靠旧延时 |
| P-10 | 加可信用户/tenant夹具，仍校验remain=null/清表单/重拉 | 未知身份不能写记录 |
| P-17/18/19 | 有意空壳、零serviceList请求/无伪内容、未知身份安全态 | UI-03明确留空，不再目录页 |
| P-21 | create原字段、清表单、按返回ID去progress且无旧列表 | 申请/进展拆页 |
| P-22 | progress上的取消确认放弃仍零写、解除busy | 取消移至本人进展 |
| P-40/53 | 用户四格与兜底高亮；旧组件图标/颜色不变 | 真实progress已登记 |
| P-46 | 八个主导航页注册/使用bottom-nav与可信会话入口 | 增加progress，页面采用userReady |
| P-50 | 我的新语义类实际值40rpx/600、标签/提醒/保存下限不降 | Jade改语义类和600字重 |
| P-52 | 扩至包含progress的12个在用页，原正文/按钮/标题实值下限不降 | 继续覆盖原11页 |
| P-55 | 旧fs-40内存篡改24rpx仍使实值与audit失败 | 新我的不再消费旧类，保留直接旧类负探针；JU-60另测jade篡改 |
| P-58 | 异步守卫后断言，fuel左滑到progress，其余边界不循环 | 四格序与beforeLeave异步 |
| P-62 | 类集合识别不要求整串class相等；原高度/安全区反例保留 | 增加jade-page，不能误报类缺失 |
| P-80 | login夹具含真实isRegistered与tenant，缓存TTL/脏标记断言不变 | 不把空login当合法身份 |
| P-134 | resolve/过期/零bind保持；待确认文案改“将绑定/确认注册并绑定” | 准确说明显式确认 |
| P-141 | 补可信tenant，扫码零请求/提交pending/接受刷新保持；未认识名称显示“目标代理” | 不以内部ID替代用户文案 |
| P-151 | 加可信用户tenant夹具，仍核记录+归属下拉与复位 | 入口保护不容未知夹具 |

foundation JF-17/20/22/24按四格真实可达迁移；JF-17保留移除progress路由后的不可达负例，JF-20仍拒未知/statistics key。JF-43/44新增P1固定色资源、选择切换/24px/浅深返回/旧图与刷新不变。其余原JF-01至42保留。S-01至18不变。

run-jade-user新JU-01至62：进入/身份、原字段/防重/失败草稿、新ID不在首屏仍详情、独立两区/后页重试/无效游标/畸形信封/慢查询/失权、取消移区及拒绝、个人记录/归属/显式绑定、三种离开入口、身份切换、卸载、大字基础静态值、输入辅助标签。JU-17以1027条history夹具连续52次翻页取得1027个唯一ID；这是前端本地夹具，不是云数据库全量实测。B66另覆盖后端授权/游标/同时间稳定及千条样本。

## 5. 实际命令与结果

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-pages.js
node tools/local-test/run-session.js
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-user.js
git -c core.safecrlf=false diff --check
```

最终全部exit0；双解释器均：JS64/JSON50/route17/class25/component33/asset94；FAIL=0 WARN=1。原十套件输出：
```text
privilege/boundary PASS=40 FAIL=0 DEFECT=1 total41
features PASS=25 FAIL=0 total25
pages PAGE PASS=152 FAIL=0 total152
services PASS=11 FAIL=0 DEFECT=0 total11
requests PASS=61 FAIL=0 DEFECT=0 total61
records PASS=41 FAIL=0 DEFECT=0 total41
round-13 ledger FEATURE PASS=43 FAIL=0 total43
round-13 session PAGE PASS=18 FAIL=0 total18
probe retry PASS=7 FAIL=0 total7
config/cloud contracts PASS=26 FAIL=0 UNKNOWN=0 total26
JADE FOUNDATION PASS=44 FAIL=0 total44
JADE_PROGRESS_SUMMARY PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
JADE USER PASS=62 FAIL=0 total62
```

WARN=1是未被当前页面调用的历史后端动作合并提醒（agentCode seed/issue/renew/disable、login.resolveInvite、serviceList.list、shiftList all/add、userList pendingRecords/setStore）；serviceList.list因UI-03留空而不再前端调用，不删除云动作或压低检查。旧DEFECT是原待拍板项，不报新回归。diff--check为空；没有通过改selfcheck让结果变绿。

## 6. 微信局部编译与未通过的模拟器记录

通过项目自带工具尝试本地验证；没有为了验证启用app.json agent.skills、改project配置、上传预览、部署或发布。

1. CLI auto首次默认沙箱报 `EPERM ... User Data/.../Default/.cli`。命令退出0但业务初始化报错，记失败而非PASS。随后仅本机工具缓存/9420检查权限获准，auto返回autoPort9420。
2. 默认权限连接一次失败；有界提升权限后SDK sentinel=3，实际devtools模式iPhone12/13(Pro)，390×844、pixelRatio3、SDK3.17.3、模拟WeChat8.0.5、safeArea.bottom810。它是工具模拟信息，不是物理iPhone型号/系统采集。
3. 可重跑夹具命令：`node tools/local-test/run-jade-user.js --simulator`（需要本机9420权限）。所有cloud调用先替换成仅夹具的处理器，未执行真实写路径。进入页截图后，SDK读取页面报 `page node not found`，命令exit1；未继续到request/progress/home截图，也没有取得有效页面断言。
4. 有界只读定位/重载得到：当前路由pages/index/index，但dataKeys仅`__webviewId__`、只有默认生命周期；重载异常 `Component is not found in path "wx://not-found".`。登记路由包含progress/17页，不能仅凭登记声称脚本或视觉已运行。没有把这个未知原因归咎后端或默认算前端通过。
5. 尝试原生`cli agent tool --name simulator_refresh --args '{}'`被 `agent.skills is empty in app.json` 拒绝（CLI退出0不代表成功）。此配置不在A修改授权内，不启用、不反复盲目刷新。需要X定位工具/编译运行状态。
6. 安全替代：微信内置`wcc.exe -o <临时目录>/checked-wxml.js`对6页+3组件共9份WXML编译，WCC_EXIT=0；`wcsc.exe -o <临时目录>/checked-wxss.js`对app/jade+6页+3组件共11份样式，WCSC_EXIT=0。产物分别88296/10620字节。仅证明局部WXML/WXSS语法/import可编译，不是整包JS加载、模拟器交互或上传构建成功。
7. finally恢复cloud.callFunction并还原测试前会话；独立只读核`fixtureRemoved=true, savedRemoved=true`。未关闭用户IDE，未修改开发者工具/项目模型或配置。

实际截图原图（空白占位，不可作为设计验收素材）：
`C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-Fd49mH/01-enter.png`，5100字节。
按413规范先缩图再一次查看；缩图只是检查副本，不插入交付设计。其他用户页/长名/状态/安全区截图：未采集。

局部编译产物：
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-Fd49mH/checked-wxml.js
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-Fd49mH/checked-wxss.js

## 7. 未验证、冲突交回与停止

**G2本地自测可复核；G3尚未关闭，G4/G5未达。** 微信整包JS/组件加载、四页正常渲染、预览QR、真云listMine本人/越权/索引、任何真实写路径/云部署/下载MATCH均未验证。320/375/430仅实值字号和基础几何，不是三个真实微信视口。长代理名/巨额、系统大字/读屏/焦点、真实键盘/安全区/返回键：未验证。Android/iPhone物理设备型号、OS、微信版本：未采集。C独立审查：无。

交X的冲突记录：`JADE-A02-G3-01`；HEAD及B00 hash见§1/3；入口路径C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js/.wxml及当前模拟器登记pages/index/index；事实/复现命令见§6。与“微信编译/截图”验收目标冲突；已排除模板/样式局部编译错误、缺少progress四件套、B本地hash漂移、素材hash漂移；**未排除整包JS/组件加载问题或工具状态问题**。请求X定位wx://not-found、恢复可用模拟器后复验，不扩大A权限改配置，不把空白截图算通过。

X下一步：核报告真实存在/字节和32个本阶段文件差异，重新冻结最新A候选（不能复用旧A01候选hash）；复核原ID迁移、维护76/80和G3冲突；另行安排C独立审查及真实云/设备。A本包交回后停止，不自动启动管理页或后续轮次。

---

# JADE-01-A · P2 最新交付（2026-10-04）

> 对应任务：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/round-jade-01-a-p2.md；X修前实证：C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-a02-x-diagnosis.md。
> **结论：原JSON模块加载阻塞已在真实微信模拟器解除，六页夹具实跑取得8张非空原图；本地600 PASS/0 FAIL＋1旧DEFECT。截图核验另发现“我的”有记录与空态同屏的冲突，超P2生产文件范围，交X分诊。后续补取遇到自动化超时，新增渲染诊断尚未实跑完成；不宣布最终视觉或整个G3关闭。**

## P2-1 基线、权限与历史保留

执行者A，JADE-1.1执行补充/JADE-1.0-T2美术；HEAD仍为 `7a4217d78f985aea229cabf23605e4222a56b5db`。X已经核对本定向修复范围，没有重复首次审批，也没有扩大接口/业务口径。

开工按任务逐项核5文件，字节/SHA256全部匹配：nav1788、config24679、foundation23946、user42549、原报告47182。原报告修前SHA256为 `de7b8ba610d358170e90c1749047a6133516f55b6ee790e4e113f0e30d598999`。以上A01/P1/A02历史段和表原样保留；这里只追加P2，不将历史596 PASS、旧白屏记录或旧候选改写成新结果。

使用lc-jade-delivery收紧白名单与证据分层，lc-jade-art检查品牌/四格/实际图片/有意空白介绍，wechat-miniprogram-iteration执行双解释器/原用例保留和有界环境重试。通用技能的历史“A仅WXSS”不适用于本轮已明确的A完整前端权限；P2仍只有5个文件可写。

开工只读快照377项；追加本段前只有下述4个源码/测试有变化，另外373项不变。追加报告后本轮写入共5文件，符合P2白名单。原43份A源码/测试、app.json17页、所有页面/组件/样式、B云函数、共享mock/selfcheck、项目配置、图库、任务书、候选/manifest与X/C报告不动。未覆盖tmp/jade-01-x-a02-blocker，没有提交、部署、上传预览、创建/消息通知聊天或派子智能体。

## P2-2 修复与新增平台回归

1. CONFIG.NAV.registeredPages是普通JS数组，按app.json.pages原顺序列17页；app.json仍为注册源且只读，离线测试强制两表完全一致。未新增路由、导航键或身份。
2. nav删除运行时require('../app.json')，availableKeys(role,pages)只在pages为undefined时默认JS表；保留显式传入数组。未知角色、非数组角色/路由配置安全空栏；显式[]/null为空，去掉progress后仍过滤成fuel/about/home。landingUrl、byRole/items、P1图标及角色来源不改。
3. JF-45递归检查入口、top-nav、bottom-nav全部生产相对JS依赖链，解析真实存在的.js，不借Node的JSON支持。JF-46以内存覆写恢复旧nav JSON导入、间接缺失文件、动态require三种负例，均被同一检查拒绝。不是仅检查删除某行字符串。
4. JF-47比较JS表与真实app.json的17页/顺序/唯一性，移除progress和伪造路由负例失败；JF-48测试显式空数组/null、未知角色、缺/错注册表以及默认缺progress过滤。原JF-01至44和PAGE152/SESSION18全部保留，没有关闭字号、换共享mock或降低selfcheck。
5. user的--simulator先只读检查config/nav模块、修后路由表、真实项目AppID，再安装完整cloud.callFunction拦截，之后才加入测试会话并reLaunch。入口需有自身loading/errorMessage及onRetry，且存在渲染根节点才截图，不能将占位页误记通过。
6. 原六页夹具检查补实际顶栏/底栏、四格顺序和实际image.src（选中active/其余inactive），保留分页后页、失效游标、首屏外ID详情、记录弹层、介绍留空、注册输入。SDK实际自定义组件标签是注册路径，CSS选择器转义斜杠定位；不改组件源码/别名。
7. finally恢复原cloud.callFunction与测试前会话，删除夹具/保存字段，并输出三个清理布尔值；结果写在runner新建临时目录。截图核验新疑点后，又追加home数据/渲染检查和JADE-A02-G3-02诊断，但该补充尚未成功执行至home，不能把其断言记为已PASS或已FAIL。

本次4份源码/测试修后指纹：
- C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js：25466字节，SHA256 `2f8babdc23da465bc38015334ee167ec8c8464d454c668aaada76a04a46b7cde`。
- C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js：1935字节，SHA256 `e6cc6fcf7e472a150593d27e9918d28fb0afeb8e02b6b00921d80194b8a9aa40`。
- C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js：27595字节，SHA256 `d03230b52b775a7e1c0c3a677b7823ed2f6ac1fc9de025b2b5126befa57079c2`。
- C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js：49368字节，SHA256 `104995faae7c6648877c39f3bf481f6e7c1c540047e2b948765a9c17bd4dc0a1`。

报告自身完整字节/hash在交回时读取；不在正文制造自引用hash。

## P2-3 最新完整A交付表

此表是当前47份A源码/测试的完整内容清单，不覆盖上方历史表。P2改4份，43份保持P1/A02内容；报告另计第48份交付文件。X若重新冻结候选，应以此表和实际文件复核，不能复用旧A01阶段hash。

| 绝对路径 | 字节 | SHA256 | P2状态 |
| --- | ---: | --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.js | 2134 | a2385ac236874cadfe74831bee651b91f5c892cd49594d2ea5bbcf4f79c7b391 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.json | 917 | f1e70508c257e9303b4d63e4e61ff49bf618dc398048dd4160e22e9b4c2dc552 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.wxss | 4956 | f4a5e5443229da96d6caee50a8968676e35299f0c66aba5a8a4fbfa85b9ab2f7 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 25466 | 2f8babdc23da465bc38015334ee167ec8c8464d454c668aaada76a04a46b7cde | P2 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 1935 | e6cc6fcf7e472a150593d27e9918d28fb0afeb8e02b6b00921d80194b8a9aa40 | P2 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cloud.js | 2293 | 292b6953743e76ea7b77b92a255e38fb0793f2667364df763d437964f0d998f2 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cache.js | 3461 | 2adab42dd131296bf043c992f1fa43427613bd7650c13730a02f17ac31f12b1a | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/session-state.js | 8005 | 968b3108ceecb0222b5772b1ffc435937a8d229555463f4880a23c8a2e6366f0 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/swipe.js | 4492 | 34d90434a4d22d5f578f26e4ba6029a594c702ae8250dbc560d2de1ccc904819 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 5129 | d028a999a417d6367f4a67e01a6ffa4f7c98a3e4a57a8e876bb7d48e1032811e | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.js | 800 | fa6b140c1d95a087da2747778d76e2c9d7e028c2211f7088ee05e74aa01e927e | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.json | 24 | 3cac147888c7f1804ca5c8fd5aeca071cc29e1a776c6c7c6d52d823c4f568ef3 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxml | 144 | b68438bac75cd03b0a71ac11d370c4172ecc191c01c88386747cff55e698573b | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxss | 260 | d5033de842edf66b41d00a49fe27fdd81d2687471c147f879d1b18bdcadb4ce0 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 6516 | 4027d7b63643ac3e4404ce8ee8dd2a3a874788de93f0d89a2a1e8aa79c8ff075 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 899 | ad9b3c80709ec71135f6c1bfe34d8cbfbbea680c11cafddadbfbf76e3f5048e3 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | 6075 | 5e840d30e8130843cd22209e76ab8b80773f0c98d54e983abc1e7803078dcec5 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.json | 100 | 7a28ce12f7b63bc277def87fb0b6935ee395ce4681c64258ac5184d43d757385 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 1655 | 303407e5f030e7d8c509421a0cd9516f02ddd49378d80097a5dad6ce17ecd01b | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | 2481 | 997371c5c812117c6f15450a9b66d0ac183d521293a418304aa23e153aebf907 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js | 4126 | 13c735951f41e7e5d623bd81561fafda46cb2a0c513aa50b6400f421525b5e8b | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.json | 145 | 9a09e3032db0e2f0a21e3ee97998b5ba923a3e338561bcb050afe82665744f5b | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxml | 921 | 7d71845df0abecee666c7da9d48ddb0d27f2cf9dc2c9c3f44f7b825383772ba4 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.js | 8559 | 23ddf7a27b927e7e4d6c0a25ffa5c1a9cd0481544085796beebe29b0cb20c505 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxml | 3567 | cf76a98838580c8a30b98e7bdda8fddd35f0f6c98fba55e34703384ab2b38226 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js | 5165 | 93d412d1d5e3460b1d779be7dd1f561e12a3e48443c5b868c5942006219d2c0a | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.json | 206 | 31d8e967e3fa949b7d8874788c46362730d8807f84c59203d93fcc47d383cad9 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | 2636 | ea01fa38c9c817b34c1ed663dd8f06401c5efb82bc46dfee5e1679f75464f736 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js | 12023 | 28105c26f059ea6aa50af12a38f41323dbedda78d066fdba05aa7e20078e3d09 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.json | 233 | bf157b6cee2b4af69173e7bbdfb0806e9e568faf5fdf967b21d2e2bb0f892089 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | 7310 | 1ac716f71de8f399e9c8485ba2659bcfd1524b081224b850c3f728e17967a4ef | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.js | 1657 | faa3e6f435c7bd55ea0584bfa8e9ded754d4ee9ad081ec5886bb92ade0f7dc18 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxml | 727 | 3a60cb07fc8e1e1f7071937489e750b454aac0b8a20f3efe1bae109a79e6afd1 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js | 9877 | 8c265caea2841c3b55b24aa26285eabe910d4356c0dfcafe2cfe825b49b996f1 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.json | 233 | f2dc6d178ae00c7be6d42d187e87877b667c4a9368e588c1df3e1b3291645135 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml | 5181 | b6087b9c8ab3af6e900579c806cda293626d8f1640c8d92ec4b853100f89346c | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss | 95 | a5575cbf587286dfa2aefe202751fc92c3b3e3585982b349e8c4e46325dd4b01 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 27595 | d03230b52b775a7e1c0c3a677b7823ed2f6ac1fc9de025b2b5126befa57079c2 | P2 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 49368 | 104995faae7c6648877c39f3bf481f6e7c1c540047e2b948765a9c17bd4dc0a1 | P2 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 371723 | 9c986562eeea7fe1b4d9ac7fab9f6e51e44b924d2aec89d206ab965cca9fff42 | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js | 8744 | 7e477fa7ac0fdd3b8bd1f8280e296faa84115e6dec899c3e6ff4b176183f37ae | P1/A02保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 16289 | 2976cfda3a129772070f67d2bb6a7e59583d99341594a248d3db4730ba7a66d1 | P1/A02保留 |

只读B输入仍未部署：
- C:/Users/180423/WeChatProjects/miniprogram-7/cloudfunctions/oilRequest/index.js：56760字节；SHA256 `0cbd925cb39aefad8905b631482c283248bfe52d72da39dede54feb91d7a61e6`。
- C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-progress.js：30136字节；SHA256 `c5ad85d35f606f98b9320ae8474c77a1950e88fd95405dce9e671f669fd9a00f`。
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-b.md：21955字节；SHA256 `bc830c7355534b27c3d135c9acbfaadbd3df1c98a2a01cda1b0db9e2d8a78144`。
B候选3/3、计划manifest11/11复核匹配；图标导入71/71的目标字节/hash与来源字节/hash匹配，旧24图hash保持（旧图manifest无bytes字段，不臆造字节比较）。这是本地文件一致性，不是云端MATCH。

## P2-4 实际本地命令与结果

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
node tools/local-test/run-jade-foundation.js
node tools/local-test/run-jade-progress.js
node tools/local-test/run-jade-user.js
git diff --check
git -c core.safecrlf=false diff --check
```

以上最终均exit0。双解释器最终：JS64、JSON53、17路由、109文档引用、25WXML、27WXSS、33组件引用、94图片，FAIL=0/WARN=1。JSON数量按本次实际扫描记，不以任务数字代替输出。

十套件仍424 PASS＋1旧DEFECT（41/25/152/11/61/41/43/18/7/26）；foundation48 PASS/0 FAIL、B progress66 PASS/0 FAIL/MOCK_ONLY、user62 PASS/0 FAIL。去重为**600 PASS＋1旧DEFECT=601**，新增仅JF-45至48；双解释器不能加倍计数，模拟器也不混入Node用例数。原DEFECT不是新回归。

WARN1仍是历史action映射组：agentCode seed/issue/renew/disable、login.resolveInvite、serviceList.list、shiftList all/add、userList pendingRecords/setStore。没有删除后端动作、关闭检查或以介绍留空补假请求。`git diff --check`exit0，输出LF→CRLF工作区提示，无空白错误；临时safecrlf=false复核也exit0/无输出，未改Git配置。

本轮日志原路径（runner生成的C6xOuv目录）：
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/powershell-selfcheck-final.log
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/pwsh-selfcheck-final.log
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/foundation.log
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/progress.log
- C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/user.log

foundation/progress/user日志来自最后追加渲染诊断前的相同Node用例；追加诊断后的Node foundation48/user62再次exit0，双解释器最终日志覆盖了当前JS语法与原十套件。本地Node用例不执行--simulator中的新诊断。

## P2-5 微信整包与六页实际结果

初次实际命令：
```text
"C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" auto --project "C:/Users/180423/WeChatProjects/miniprogram-7" --auto-port 9420
node tools/local-test/run-jade-user.js --simulator
```

经正常本机缓存/端口审批，首条exit0、autoPort9420；随后真实微信JS模块和Page/组件已加载。不是只跑Node或局部wcc/wcsc，也没有改agent.skills、基础库、glass-easel、lazyCodeLoading或project配置。

首次8I2yj9目录：config/nav加载true，17路由一致，userKeys=fuel/progress/about/home，真实AppID匹配；入口有loading/errorMessage/onRetry且取得非空截图。之后runner用未转义组件别名选择器报“fuel缺少实际顶栏/底栏”，exit1，清理三项true。只读outerWxml显示顶栏/底栏已经真实渲染；实际标签components/top-nav/top-nav，转义后的路径选择器可取得真实组件及data。这是检查定位错误，修runner后重跑，没有误判为组件源码缺失。

C6xOuv目录重跑exit0，实际结果：
```text
SENTINEL=3
MODULE config=true, nav=true; MODULE_GATE_PASSED=true
入口 ownLoading=true, ownErrorMessage=true, hasRetry=true
REQUEST_QUANTITY_FONT=40px
四主页面实际组件可读，NAV_KEYS=fuel,progress,about,home
四页每页4个实际image.src，当前active/其余inactive
PROGRESS_RENDERED_ORDERS=3
history后页累计2条、hasMore=false
new-not-in-first按ID加载详情
INVALID_CURSOR=true且第一页1条仍保留
home remainPercent=18、个人记录list.length=1
介绍list.length=0、注册姓名初始空
SIMULATOR_ASSERTIONS=PASS FIXTURE_ONLY exceptions=0
SIMULATOR_CLEANUP cloudRestored=true, fixtureRemoved=true, savedRemoved=true
```

该成功执行的runner当时48211字节，SHA256 `aa113ba80aaaea9c51d84e264aaa0cc457cf7b7abb054d55d8f00d1e8178490d`。生产nav/config及六页源码此后未改变；当前49368字节runner多了截图新疑点的诊断及SMOKE字样，**后加诊断未完成模拟器运行**，不把旧runner成功hash说成当前整份runner已经全通过。

成功结构化记录：
C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/runtime-result.json。
passed=true、pages=6、screenshots=8、exceptions=[]；cloudFixture.calls共9次，全部为oilRecord.list/oilRequest.listMine/本人详情list/login.login夹具，rejected=[]。未点提交申请、取消、保存记录或绑定，无真实业务云调用。最后回入口再恢复原会话，未关闭用户IDE。

模拟器参数：devtools；iPhone12/13(Pro)模拟、390×844逻辑尺寸、pixelRatio3、SDK3.17.3、模拟WeChat8.0.5、safeArea.bottom810。**不是物理iPhone/OS/真实微信版本的采集。** PNG是工具缩放的231×497输出，不能冒充320/375/430三个真实视口。

## P2-6 原图与截图检查

8张原图均按AGENTS先缩图后各查看一次；缩图只用于作者检查，不作为交付素材。以下均是原图路径：

| 页面/状态 | 原图绝对路径 | 字节 |
| --- | --- | ---: |
| 进入 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/01-enter.png | 22648 |
| 用户加油/空表单 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/02-request.png | 29586 |
| 用户进度/当前2条、历史1条数据 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/03-progress.png | 29656 |
| 首屏外ID详情弹层 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/04-detail.png | 22484 |
| 我的/18%余量、个人记录1条 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/05-home.png | 29272 |
| 记录加油空表单弹层 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/06-record-sheet.png | 26745 |
| 了解我们/有意空白面 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/07-about.png | 12341 |
| 完善资料/原字段空表单 | C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-C6xOuv/08-register.png | 34005 |

可见品牌纯文字、浅/深抬头和非空业务结构，介绍的空内容是设计而非入口占位。没有新增品牌图形、统计入口或二维码假能力。我的截图发现下述空态冲突，因此**不得笼统称8张图“视觉全通过”**。历史区/代理码处于滚动下方，截图未覆盖全部长内容；键盘、系统大字、读屏、安全区触控及长代理名仍未完成验收。

## P2-7 新冲突与有界停止

### JADE-A02-G3-02：个人记录空态与已有记录同屏

- HEAD：`7a4217d78f985aea229cabf23605e4222a56b5db`；文件C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml:22；文件本轮未修改，完整hash见P2-3。
- 事实：C6xOuv/05-home.png在“近期个人用油记录”区同时出现“还没有个人记录”和“加油20升、剩余18升”。同次runner对home.data('list').length实际断言为1并通过。相邻记录行在源码23行起，22行条件为!loading && !recordError && !list.length；与ART-03的S0/S2及F-11分离状态冲突。
- 已排除：原nav加载异常（同次模块/入口/组件通过）；不是B云真实数据（全fixture，9次只读）；P2没有修改home模板/JS/样式，43份A源码/测试保持原hash。**未排除渲染时序、模板依赖更新或工具状态，不能仅凭截图宣布最终根因。**
- 补证：当前user runner新增HOME_RENDER（数据/实际行/空态节点）、home-render.wxml和renderFindings检查；不得伪造该新检查已跑到home。后一次z5FO8M目录在SENTINEL前evaluate出现“timeout waiting for automator response”，exit1；fixtureNeverInstalled=true，未注入测试会话。实际结果C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-z5FO8M/runtime-result.json。
- 环境有界重试：一次cli auto重编译持续停在preparing/Fetching AppID permissions，未返回auto成功；期间另一次runner尝试连接报Failed connecting to ws://127.0.0.1:9420（重编译尚未准备好，不是页面/业务失败）。没有继续盲目重试。核对PID35404命令行确为本任务Node CLI客户端后仅结束它；CLI管道退出0也不当重编译成功，未关闭用户IDE/重装/改配置。
- 所需X裁定：先复核原图与fixture状态，恢复可用自动化后执行当前runner新诊断；若确认模板问题，签发包含home.wxml及对应回归的定向范围。P2只允许nav/config生产修改，A不顺手修22行，不做接口/业务变更。

原JADE-A02-G3-01的JSON模块加载缺陷已得到生产修复与微信模块/六页证据；新冲突和后加诊断环境失败需另行分诊，不能改写成“只有DevTools问题”，也不能将新渲染疑点倒说为旧JSON仍未修复。

## P2-8 未验证与交回停止

G2本地新增平台依赖/路由断言可复核，原入口加载阻塞已在微信验证解除；六页原夹具运行完成，有实际页面、组件与截图，但新增视觉冲突未收口，**整轮G3不宣布关闭**。真实listMine/索引/混型数据、任何真实写路径、云部署/下载MATCH、预览QR、C独立审查、最终视觉与Android/iPhone真机均未完成。设备型号/OS/实际微信版本：未采集。作者自测不是C审。

交X：复核当前47文件和5文件写入边界；登记G3-01修复证据与G3-02新冲突，确认后再冻结新候选/更新76与80；需要额外生产文件则新任务书。A本包停止，不改未获授权home文件，不启动A03，不自动向其他聊天发消息。

## P3-A-0 开工校准（2026-10-04，JADE-01-P3-T2-PDF-V1）

仅执行X已核对的P3-A：共享导航/显式基础变体、UI-01/02/04主页面与G3-02；P3-B未授权。原P2历史段保留，UI-12/13/14弹层模板不重排，app.*、utils/nav.js、后端、素材及X文档只读。

修前核验：HEAD=7a4217d78f985aea229cabf23605e4222a56b5db；基线PDF/源HTML/原图清单/报告4项＋白名单29项＋作者47项＋17张原图共97项，字节与SHA256全部一致。PDF105页/6516285字节/hash 7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a；原报告70570字节/hash 83913576919963c5679ca515d71517390da5f40b23b1edcef183992d5510c979。已读PDF1—15、32—41页文字与三页对应原画面（X核对为PDF原图的reference PNG）；采用PDF、lc-jade-art、lc-jade-delivery及迭代验证技能，字体按任务显式替换旧通用预期。

| 目标PDF页码 | 修前差异 | 本阶段对应文件 | 预期微信画面 |
| --- | --- | --- | --- |
| 8/9，UI-01 | 无上叠、数量框40px、主按钮窄、最近一单缺失 | styles/jade.wxss；request三件套 | 深墨玉hero27/600，白卡上叠18px；数量值48/500、placeholder32、独立升；全宽提交；只读最近一单独立面 |
| 10/11，UI-02 | 白卡嵌彩色卡、每行两个大按钮、标题与时间层级不符 | styles/jade.wxss；progress主模板/局部样式 | 墨玉导航＋白底hero23/600；单层分隔行，数量/期望/状态可扫读，点行进既有详情；独立分页/取消确认不变 |
| 14/15，UI-04 | 青瓷提醒卡、缺独立申请、历史未折叠、空态与记录同屏 | styles/jade.wxss；home三件套 | 真实姓名24/600；深墨玉提醒＋全宽白记录按钮、独立我要加油、历史/资料默认折叠；实际渲染互斥 |
| 4/9/11/15，公共导航 | 底栏16px、无选中短横；jade小页标题仍居中大字 | config视觉值；top/bottom-nav限定jade呈现 | 品牌13/500不变；jade小页左对齐13/500；底栏14、选中600、14×3短横；24px图标为任务允许例外，旧管理模式不变 |

生产差异保留真实状态栏/胶囊/安全区，不制作手机外框或演示页脚，不复制500升/32%为生产默认。先尝试当前runner复现G3-02再定向修复，未知根因不编造；后续所有截图/测量必须来自新临时目录与当前hash。作者检查不等于C审、真机或最终视觉验收，交回停在P3-A。

## P3-A-1 部分交付与当前边界

**本阶段前端实现已落文件，本地回归通过；P3-A视觉验收尚未完成，不申请放行P3-B。** 未取得修后有效微信校样与关键节点测量，不能把原图/旧截图、本地PASS或CLI auto成功当成目标画面已经通过。

- UI-01：显式layer主面，深墨玉抬头/服务小字/25×3金线/27px标题，主工作面上叠18px；空数量值不预填，48px/500输入、32px placeholder类、右侧18px升、52px普通输入与全宽54px主提交。最近一单独立工作面，只用listMine的current/history各首项（pageSize=1、cursor=null）比较created_at及_id降序。空/加载/失败分开，迟到响应、失权和卸载有守卫，原create与欠款拒绝路径未改。
- UI-02：显式order白底主面与23px标题；三行字段集中于白底分隔行，状态色只在小标签/边条，不把整行染色。点行进入原本人详情；原取消按钮留在详情，原二次确认不变，未重排UI-12。独立游标、保前页、无效游标显式刷新、按ID查详情协议仍原样。
- UI-04：显式focus主面、真实姓名24px标题、深墨玉提醒主卡/全宽白记录按钮、独立“我要加油”，历史及资料首次默认折叠，返回恢复展开、身份切换收起。提醒比例取既有返回值，不生产硬编码32%；阈值/最近时间保留在历史展开区，原自用记录及换代理弹层未重排，写参数仍原样。
- 公共：jade底栏14px、选中600/未选中400、14×3选中标记、保留四格与安全区；图标仍24px。jade小页导航改13px/500左对齐，旧管理模式未改。三个底栏钩子仅jade有布局，颜色/尺寸仍来自config；P46限定白名单，不允许任意class或写死颜色/图标。
- 字号审计：P50/51/52、JU59/60按P3语义迁移但原ID保留；主正文18、主按钮18、明确辅助14/15，不把所有节点最低字号降14。原旧刻度/JSON平台依赖/空注册路由负例不删除，新增主按钮辅助类滥用负例、48→10px负例仍拒绝。

本轮实际修改18份源码/测试＋本报告，共19个文件，全部在当前P3-A白名单。修前505文件指纹范围内，其他文件无变化、没有新增源码文件。progress与home从首个jade-overlay开始至文件末尾的UI-12/13/14模板尾段逐字符一致。原作者47项不含此前纯说明的components/bottom-nav/bottom-nav.wxss；本轮该文件有jade布局规则，完整交付集合补列它，**现为48项**，不伪称仍只有47项。

原报告前70570字节的SHA256仍为83913576919963c5679ca515d71517390da5f40b23b1edcef183992d5510c979，P2历史未改。utils/nav.js、app.*、共享mock/selfcheck、项目配置、管理页、B云函数与B报告、X的76/80/候选/基线均未修改。P1源/目标图71×2=142项及旧24图hash复核一致；PDF/源HTML/原图manifest/17张对照图共20项再次一致。没有提交、部署、生成预览、派代理或创建/发送聊天。

## P3-A-2 G3-02复现、定向修复与未证实项

修前使用原user runner（49368字节，104995faae7c6648877c39f3bf481f6e7c1c540047e2b948765a9c17bd4dc0a1）运行node tools/local-test/run-jade-user.js --simulator。当前微信引擎明确复现：

```text
HOME_RENDER={"loading":false,"recordError":"","dataRecords":1,"renderedRecords":1,"emptyRecordLabels":1}
```

实际WXML：C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-u2hy4J/home-render.wxml，3723字节，SHA256=c40d3a399480ef60869664737163522b13653ac8fa164e9fc0143ea520f761ef。该次在捕获home新图前触发旧55秒截止，只留下4张修前页面截图，不算P3校样。超时使旧runner的finally恢复未完成；立即做一次定向清理，实际输出RECOVERY={"cloudRestored":true,"fixtureRemoved":true,"savedRemoved":true}，并执行原会话恢复。该恢复输出没有额外“sessionRestored”布尔核验，不把它写成四项全通过。

定向修复：home使用recordState加载/空/就绪/失败/身份不可用状态；成功时list和recordState一起更新，空态与数据行放同一个wx:if/wx:else互斥分支，不透明隐藏标签。失败保前列表，缓存回显仍保持error，不将失败冒充空；身份切换清空、迟到异步作废。JU69/70/71检查状态/结构/折叠及缓存回显，**这些是Node证据，不是WXML渲染验收**。

已排除旧nav JSON模块加载问题：本次修前有MODULE_GATE_PASSED及实际页面；list1/行1/空态1都来自内存夹具，非真实云。**具体渲染机制（模板条件依赖、时序或工具状态）的最终根因未确认**；修后不能宣称已在微信证明“空态1/行0”和“空态0/行2”。

## P3-A-3 本地命令与结果

```text
node tools/local-test/run-cases.js          PASS=40 FAIL=0 DEFECT=1
node tools/local-test/run-features.js       FEATURE PASS=25 FAIL=0
node tools/local-test/run-pages.js          PAGE PASS=152 FAIL=0
node tools/local-test/run-consistency.js    PASS=26 FAIL=0 UNKNOWN=0
node tools/local-test/run-probe.js          PASS=7 FAIL=0
node tools/local-test/run-requests.js       PASS=61 FAIL=0
node tools/local-test/run-ledger.js         FEATURE PASS=43 FAIL=0
node tools/local-test/run-records.js        PASS=41 FAIL=0
node tools/local-test/run-services.js       PASS=11 FAIL=0
node tools/local-test/run-session.js        PAGE PASS=18 FAIL=0
node tools/local-test/run-jade-foundation.js JADE FOUNDATION PASS=52 FAIL=0
node tools/local-test/run-jade-progress.js   JADE_PROGRESS_SUMMARY PASS=66 FAIL=0
node tools/local-test/run-jade-user.js       JADE USER PASS=71 FAIL=0
```

总计613 PASS、0 FAIL、1旧DEFECT（A-10a已知待拍板，不报作新回归）；原600项均保留，新增JF49—52四项、JU63—71九项。十个原套件424项及唯一旧DEFECT不变。Windows PowerShell与pwsh分别执行tools/selfcheck.ps1，最新结果见补记；git diff --check退出0。全部为离线/替身验证，不证明真云或微信视觉。

曾在中间版本遇到P46的“底栏无class”旧呈现断言与5个缺样式钩子WARN，已改为限定jade钩子并补实际布局规则；不是删除旧ID或修改selfcheck规避。P56旧页字体审计、JSON模块依赖反例、原管理字号仍保持。

## P3-A-4 新微信校样的失败记录（不得混成成功）

新增显式视觉模式node tools/local-test/run-jade-user.js --simulator --visual-p3，仍保留--simulator六页/分页/ID检查，取消边界仍由原Node用例验证。计划夹具覆盖空申请＋最近单、当前1/历史2、32%及2条自记（全部示例夹具）、两折叠、展开完整资料、空/错、长名/大数；拦截全部云调用，拒绝任何真实写动作，最后恢复原云方法及原会话。当前脚本尚未完整跑通，最后一次源码变化后没有重新运行六页模式，不能将“已接线”算完成。

- GrzcQY发现新增等待回调错误：getCurrentPages is not defined。回调在Node宿主执行，已改用公开page.data异步读取；清理cloudRestored/sessionRestored/fixtureRemoved/savedRemoved四项实际true。
- C0BENu在SENTINEL前发生timeout waiting for automator response，fixtureNeverInstalled=true。做了一次有界CLI auto本地重编译，返回autoPort=9420并退出0；这仅证明本地自动化准备，不证明校样。
- lrQdvD与84ZVmf遇到Uncaught Error: An object could not be cloned.。测量尝试由evaluate返回Promise改为回调序列化并通过公开接口读取，但仍失败；三个已注入夹具的失败输出（GrzcQY/lrQdvD/84ZVmf）均实际核验四项清理true。**序列化问题未确认根因，不能统一归咎DevTools，也不能称测量通过。**
- 带阶段标记的QQpG4E再次在SENTINEL前响应超时，fixtureNeverInstalled=true；同类环境故障已有一次重编译重试，停止继续运行时重试。未关闭用户IDE、重装、更改基础库或项目/模型配置。
- 最后仅补了null日期拒绝及缓存error保留的离线回归；当前runner72727字节/hash5765d644c1e92ac2dad77c80dedcb5fa861c058c0a29f1655524179431b5406a，与下表失败尝试所记录runner版本区分。更不能拿P2的C6xOuv成功旧runner/hash冒充现在成功。

| 实际结果JSON绝对路径 | 字节 | SHA256 | 失败原因 | 截图数量 |
| --- | --- | --- | --- | --- |
| C:/Users/180423/AppData/Local/Temp/jade-01-a02-simulator-u2hy4J/runtime-result.json | 4653 | 31f9f9c3f88918a023e73745bef0b536eadfb4782676cdd22be17ebbd1dc8c01 | Connection closed, check if wechat web devTools is still running | 4 |
| C:/Users/180423/AppData/Local/Temp/jade-01-p3-a-visual-GrzcQY/runtime-result.json | 9302 | dc2094615820468835a08dab236e6a8b26b15d7f40a24e4b93006d1393ec9e17 | getCurrentPages is not defined | 0 |
| C:/Users/180423/AppData/Local/Temp/jade-01-p3-a-visual-C0BENu/runtime-result.json | 7985 | 94dbcdab0451d95cbafb91dac9a263ba78df49fc73c2943b1dc706b3135c9c5e | timeout waiting for automator response | 0 |
| C:/Users/180423/AppData/Local/Temp/jade-01-p3-a-visual-lrQdvD/runtime-result.json | 9318 | 1bd1b03064835daae793665d61040e9abde9ba38b8ffc4d5900cc6cb1f53155e | Uncaught Error: An object could not be cloned. | 0 |
| C:/Users/180423/AppData/Local/Temp/jade-01-p3-a-visual-84ZVmf/runtime-result.json | 9318 | fd6f5ddd61f820f6dfc47cc584afca3da69ff091a82239fbbd0be0065bdb96c5 | Uncaught Error: An object could not be cloned. | 0 |
| C:/Users/180423/AppData/Local/Temp/jade-01-p3-a-visual-QQpG4E/runtime-result.json | 7985 | 6b2b9999aa0d80a0fd741e7ef2e2754888c5723d6eccc8d1174481d8c80a9ce2 | timeout waiting for automator response | 0 |

这些结果文件真实存在；除u2hy4J的4张修前图以外，P3视觉模式**有效新截图0张**。当前尚无主按钮内宽比、-18px实际重叠、48px输入、32px原生placeholder、14×3标记或safe-area的新运行测量，所有目标值仅为源码/静态检查。原生placeholder伪节点的直接测量能力也未证实，计划CSS解析值不得冒称实际伪节点字号。

设备信息只来自DevTools：模拟iPhone12/13(Pro)，390×844、pixelRatio3、SDK3.17.3、模拟微信8.0.5、fontSizeSetting16、safeArea bottom810；不属于物理设备。公开SDK未提供已核实的视口修改接口，不mock windowWidth冒充320/375/430渲染：这三宽只有静态字号测试，实际布局/横向溢出未验证。读屏、系统大字、实体键盘/触控、Android/iPhone型号/OS/真实微信版本均未采集。

## P3-A-5 逐项对照状态

| PDF/要点 | 当前状态 | 证据与保留差异 |
| --- | --- | --- |
| 8/9，深抬头/18px层叠/数量/全宽按钮/最近单 | 源码落实，实际画面及尺寸未验证 | CSS及JF50/51、JU63—68；云读协议未新增；没有新图 |
| 10/11，白底单层行/小状态/本人详情 | 源码落实，实际画面未验证 | JS仅加dateText，主WXML换行结构；原分页66项及用户边界保持 |
| 14/15，真实姓名/墨玉卡/白记录按钮/独立申请/折叠 | 源码落实，实际画面未验证 | 回归71项、默认折叠和恢复；阈值/最近时间在历史展开区保留 |
| G3-02，数据行与空态互斥 | 修前真实复现，定向修复待渲染复验 | u2hy4J HOME_RENDER及实际WXML；Node状态/结构不能代替修后渲染 |
| 底栏14px/600/14×3标记 | 配置/样式落实，实际测量未验证 | JF49；图标24px是P3允许的生产例外 |
| 状态栏/胶囊/安全区 | 保留生产适配，未重做伪手机外框 | 原navbar算法、一次底部safe-area及动态占位；未采集触控证据 |
| UI-03/10/11及UI-12/13/14内容重排 | 未执行、未验收 | P3-B未授权；共享导航变化不能代替这些页面通过 |

美术/交付技能促使三个主面使用独立显式结构、字体按语义分层，并保持前端/后端/审查与阶段边界；PDF技能促使画面和结构化说明一起核对，未修改原稿。技能不授予跳过微信校样或C独立审查的权限。

## P3-A-6 完整最新48份源码/测试指纹

| 文件绝对路径 | 字节 | SHA256 | 相对P3修前基线 |
| --- | --- | --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.js | 2134 | a2385ac236874cadfe74831bee651b91f5c892cd49594d2ea5bbcf4f79c7b391 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.json | 917 | f1e70508c257e9303b4d63e4e61ff49bf618dc398048dd4160e22e9b4c2dc552 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.wxss | 4956 | f4a5e5443229da96d6caee50a8968676e35299f0c66aba5a8a4fbfa85b9ab2f7 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 25514 | c852d6b6f392cd991d205ce5d6b8158fb31b56248c1936d18deb89eb79f5c70c | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 1935 | e6cc6fcf7e472a150593d27e9918d28fb0afeb8e02b6b00921d80194b8a9aa40 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cloud.js | 2293 | 292b6953743e76ea7b77b92a255e38fb0793f2667364df763d437964f0d998f2 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cache.js | 3461 | 2adab42dd131296bf043c992f1fa43427613bd7650c13730a02f17ac31f12b1a | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/session-state.js | 8005 | 968b3108ceecb0222b5772b1ffc435937a8d229555463f4880a23c8a2e6366f0 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/swipe.js | 4492 | 34d90434a4d22d5f578f26e4ba6029a594c702ae8250dbc560d2de1ccc904819 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 10813 | 6cedcd804b92c300ac6fcd0c896585c0a34af956217780ffd228b5f94c17b89d | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.js | 800 | fa6b140c1d95a087da2747778d76e2c9d7e028c2211f7088ee05e74aa01e927e | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.json | 24 | 3cac147888c7f1804ca5c8fd5aeca071cc29e1a776c6c7c6d52d823c4f568ef3 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxml | 144 | b68438bac75cd03b0a71ac11d370c4172ecc191c01c88386747cff55e698573b | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxss | 260 | d5033de842edf66b41d00a49fe27fdd81d2687471c147f879d1b18bdcadb4ce0 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 6800 | 83c14d8038122128c493853d671cee852704b924bfc704eb631c94c033d0135d | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 1197 | dec7a4e6c6dfe72be20e3c6b43ed19a7b54c294425452ee1ddfa46a74defc573 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | 6307 | f09f9cef121922ac7194dcb125dc3a16c6024e9f3ae8928f0b7f3ca019162c39 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.json | 100 | 7a28ce12f7b63bc277def87fb0b6935ee395ce4681c64258ac5184d43d757385 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 1659 | 884c9c05ea0a24b9c09a38d913b540d28eae40dd7b21f60711c5cfa6180674a2 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | 2762 | ff0e2901be60b261ccd5f145850e5b2550ffcec5050e93a99ccfc25e51daca94 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js | 4126 | 13c735951f41e7e5d623bd81561fafda46cb2a0c513aa50b6400f421525b5e8b | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.json | 145 | 9a09e3032db0e2f0a21e3ee97998b5ba923a3e338561bcb050afe82665744f5b | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxml | 921 | 7d71845df0abecee666c7da9d48ddb0d27f2cf9dc2c9c3f44f7b825383772ba4 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.js | 8559 | 23ddf7a27b927e7e4d6c0a25ffa5c1a9cd0481544085796beebe29b0cb20c505 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxml | 3567 | cf76a98838580c8a30b98e7bdda8fddd35f0f6c98fba55e34703384ab2b38226 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js | 8012 | cb1340defe8bf35322372148c0fbf5cc2f984d23aba5d91913a9ea2a6fa8f9a1 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.json | 206 | 31d8e967e3fa949b7d8874788c46362730d8807f84c59203d93fcc47d383cad9 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | 4139 | ef4317130cc8772e6878578d81133416dc80d7cbbe4aed02e840826c08ac0369 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js | 12542 | 2231ead1cf78d03a4f01778e7e1748119ddc98dd0965750b75b4c9a5e0f4e83e | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.json | 233 | bf157b6cee2b4af69173e7bbdfb0806e9e568faf5fdf967b21d2e2bb0f892089 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | 8502 | 88cf56b00b3cf512edb1775e576977f9052852034b3fb73b259bc050f61801fa | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.js | 1657 | faa3e6f435c7bd55ea0584bfa8e9ded754d4ee9ad081ec5886bb92ade0f7dc18 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxml | 727 | 3a60cb07fc8e1e1f7071937489e750b454aac0b8a20f3efe1bae109a79e6afd1 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js | 9933 | 2a6395cc47f94400fd4cd43dfdee95c7dcfcc1501288a28d257e0a80e9483024 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.json | 233 | f2dc6d178ae00c7be6d42d187e87877b667c4a9368e588c1df3e1b3291645135 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml | 5039 | e2959488bdc39ea4e7049860768016bbc57f33afb506ddd598b3d2a7608075cd | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss | 95 | a5575cbf587286dfa2aefe202751fc92c3b3e3585982b349e8c4e46325dd4b01 | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 30852 | 831c2d0f3377827e20791427192c1f9eb4a33b247ba9a396b45c133024ca8e05 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 72727 | 5765d644c1e92ac2dad77c80dedcb5fa861c058c0a29f1655524179431b5406a | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 372304 | 0ca1e217628cce8ec1a77c6b684003386e702924599ffe55188ab7ce87c640eb | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js | 8744 | 7e477fa7ac0fdd3b8bd1f8280e296faa84115e6dec899c3e6ff4b176183f37ae | 保持修前值 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 17390 | 326995d71db1c192253cf865a4877391cad57c2cecd051e46729020080f4d846 | 本阶段修改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxss | 903 | e2fcbdcea204c31e23f504af4e5f195a8625a0486464680cb96582516122b85f | 本阶段修改 |

后端旁证（只读）：oilRequest/index.js56760字节/hash0cbd925cb39aefad8905b631482c283248bfe52d72da39dede54feb91d7a61e6；run-jade-progress.js30136字节/hashc5ad85d35f606f98b9320ae8474c77a1950e88fd95405dce9e671f669fd9a00f；B报告21955字节/hashbc830c7355534b27c3d135c9acbfaadbd3df1c98a2a01cda1b0db9e2d8a78144。均保持原值，未部署或声称MATCH。

## P3-A-7 交回与停止

请由X复核18份源码/测试＋本报告的实际文件、指纹及本地输出，并登记G3-02修前复现/修后未验和自动化失败；76/80由X单一写入，A未修改。后续在可用自动化环境下先定位新增runner序列化问题，再采集当前代码的三页校样、节点量测、空/错/长名/大数与各宽边界。**取得有效新图并由X实际逐图核对后才能讨论放行P3-B；现在不请求放行。**

本包本次为部分交付，停止在P3-A；无C独立审查、无最终用户视觉验收、无真云/设备闭环，不提交、不部署、不自派下一轮。

### P3-A最终自检补记

最新源码（user71项）完成后分别执行：

```text
powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
exit=0，FAIL=0 WARN=1，RESULT: offline checks passed
pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1
exit=0，FAIL=0 WARN=1，RESULT: offline checks passed
```

两解释器均：64份JS语法/55份JSON/17页/25份WXML类覆盖与标签/27份WXSS括号/33处组件接线/94图命名通过；原十套件424 PASS＋1旧DEFECT。唯一WARN仍为既有未调用云能力列表：agentCode|seed/issue/renew/disable、login|resolveInvite、serviceList|list、shiftList|all/add、userList|pendingRecords/setStore，不新增缺样式WARN，不将其写成云端已验证。新foundation52/progress66/user71均0 FAIL；git diff --check退出0（已有LF/CRLF转换提示不是内容错误）。

## P3-A-R1 · 2026-10-04 执行与交回

目标：只修作者校样测量/场景切换/恢复，以及最近单日期、两处次级折叠标题；不重做三页主结构，不进入P3-B。按lc-jade-delivery/lc-jade-art及小程序迭代技能分层记录，76/80由X登记。

启动核验：X快照48/48源码、35/35冻结证据一致；原报告95056字节SHA256 `9a885010bbf878ab373e110ed07397b79a8c3f2cd55d03ce1607cbd2626a7367`，本段仅追加。指定T2 PDF6516285字节SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`未变。

| 目标 | 当前差异及R1动作 | 范围 |
| --- | --- | --- |
| PDF8/9 最近一单 | 真实日期作为不拆分单元，允许整块换行，查看进度保留热区 | request.wxml、jade.wxss |
| PDF14/15 两处折叠 | 15px/500且≥52px；正文/主按钮不放宽 | jade.wxss、scale-map及语义负例 |
| 作者微信校样 | 公开Element测量、48项当前hash、逐阶段即时落盘；深拷贝与核验成功后才移除备份 | user runner、foundation测试 |

最小API：首次9420未连接，按任务仅一次CLI auto指定项目启动（exit0），随后sentinel=3/projectMatch=true、无夹具或备份、当前入口页。公开Element.size/offset/style读取成功，逻辑节点宽390；这不代替完整校样通过。以下另记当前修后脚本实跑证据，不借用X截图或旧P2成功。

### R1结论：部分交付，运行门槛未关闭

五份源码/测试发生R1变化，另仅追加本报告；七文件白名单中的home.wxml无需再改，其整文件及首个jade-overlay后的UI-13/14尾段均保持X快照。request/home/progress的JS、app、共享导航、B产出、旧基线、PDF/HTML及35份X证据未改。未提交、未部署、未创建/发送对话、未派子智能体。

实现细节：
- 最近单只调整真实dateText的text呈现：inline-block/nowrap作为完整单元，容器可整块换行，动作区不收缩；仍调用onViewProgress，入口48px，不截日期、不固定示例。
- 两个既有onToggleHistory/onToggleProfile次级按钮15px/500、最小52px；仅这一语义例外。正文和主按钮18px、数量48px、placeholder32px、标题27/23/24和导航14/24px未调整。
- 测量已替换为公开Element.size/offset/style，不使用私有桥接或造HTML截图；但修后运行没有到测量阶段，**不能宣称原序列化根因已确认或已由微信校样验证修复**。
- 两种模式均实时生成48项manifest，含bottom-nav.wxss和当前runner自身hash。每个公开API开始/成功/失败即时写runtime-result.json，主失败与清理分开留存，记录实际route或“未采集”。整体180秒及API15秒/清理10秒限时，不用超时计时器提前断开finally所需连接。
- 会话及受影响cache/agent_code深拷贝仅存受控内存；全云拦截安装后才采用测试身份。清理先卸载业务页、检查pending/pageIdle、在拦截内恢复字段和存储，最后恢复云方法；字段/存储/云均通过才移除备份。已在入口时不重复导航；未知身份不覆盖。失败保留备份的负例和未知身份保护分别为JU-75/77。
- 空/错场景只切换只读夹具响应，使用真实loadRecords/loadLatest，不用替换身份代表业务空数据。home页JS及空/错业务分支本轮未改。

### R1离线最终命令与输出

| 命令 | 输出/exit |
| --- | --- |
| powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 | FAIL=0 WARN=1，exit0；原十套件424 PASS/1旧DEFECT |
| pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1 | FAIL=0 WARN=1，exit0；同一十套件不重复加数 |
| node tools/local-test/run-jade-foundation.js | 54 PASS/0 FAIL，exit0 |
| node tools/local-test/run-jade-progress.js | 66 PASS/0 FAIL，MOCK_ONLY，exit0 |
| node tools/local-test/run-jade-user.js | 77 PASS/0 FAIL，exit0 |
| git diff --check | exit0；既有LF/CRLF提示；另用命令行core.autocrlf=false/core.safecrlf=false去除提示复查exit0，未改Git配置 |

合计**621个不同用例PASS、0 FAIL、1旧DEFECT**，原ID全部保留。新增JF-53/54及JU-72至77。自检实际为64JS/79JSON/17页/26WXML/27WXSS/33组件/94图；JSON/WXML扫描包含X新证据文件，数量变化不是A新增生产页。唯一WARN仍是原未调用云能力清单。

JU-45原断言搜索整个缓存JSON的“33”，会误中Date.now时间戳，本轮实际遇到一次误报。保持原ID和“表单不进入缓存/视图、返回恢复资料与滚动”目标，改为检查cache.data没有form字段/用户输入字符串；不搜索无关的at时间戳。JU-59的日期辅助14px仅限jade-latest-date位于jade-main-note内，主正文同名类仍18px负例。开发中的测试失败（新日期语义未映射、局部单测缺getStorageInfoSync等）先修正后最终回归，未删ID或降低主体门槛。

### R1作者当前hash的微信实跑：失败，不是通过

当前runner：84346字节，SHA256 `9e95f07d7b781e5c4b127193f9b1bd25daaa54cbf1698cf025a7843d841a67d2`。下列最终普通/视觉结果的48项逐项与当前文件一致；P2旧成功、X替代脚本及早期R1结果均不作为当前通过证据。

| 模式与命令 | 结果文件绝对路径 | 字节 / SHA256 / 实际阶段 |
| --- | --- | --- |
| node tools/local-test/run-jade-user.js --simulator（最终） | C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-jVPGNv/runtime-result.json | 15228 / 8fd2efa6cb4ad59dac332abd4a9f24ae84c322baf604be73905e9b0bcb12544c；16阶段，0截图；MiniProgram.reLaunch /pages/index/index，Uncaught [object Object] |
| node tools/local-test/run-jade-user.js --simulator --visual-p3（最终） | C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-visual-1AI0FL/runtime-result.json | 14498 / df3435c9b89487af2c8dc1bd617b7d6c4f0f334e4d0af73460605a42727d4940；15阶段，0截图；MiniProgram.reLaunch /pages/user/request/request，Uncaught [object Object] |
| 同hash普通模式，首次握手超时，保留失败 | C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-lCOsg5/runtime-result.json | 8997 / 7e0fa229a4b1a6ac25306b7f7064ee0f65badbdb224230a8b2815047a73f35dd；2阶段，0截图；MiniProgram.currentPage ，timeout waiting for automator response |

最终普通：实际route=pages/index/index，MiniProgram.reLaunch('/pages/index/index')失败；最终视觉：同一实际route，MiniProgram.reLaunch('/pages/user/request/request')失败。两者exit1、passed=false。源码/运行时JS17页清单、user四格、项目appId匹配、sentinel及systemInfo均通过；这些不是平台导航注册成功的证明。

一次公开wx.reLaunch回调分解探测得到了原文：

    reLaunch:fail can not reLaunch with an unregistered page (pages/index/index), please register it in app.json first

该探测仍停在入口；没有执行真实提交/取消/绑定。它确认入口导航被平台拒绝，**请求页SDK空对象错误是否同一根因未确认**。不能将“模块JS表正确”混同为“平台已注册”，不能擅自改R1外的app/页面JS/project设置。本轮只进行一次指定项目CLI auto启动，未再编译/重装/关闭IDE；最终普通currentPage超时有一次不重启的有界重试，得到上述最终普通失败，随后停止。

最终两次运行均实测：

    cloudRestored=true
    sessionRestored=true
    fixtureRemoved=true
    savedRemoved=true
    pendingClear=true
    storageRestored=true
    storageKeysRestored=true
    backupRetained=false

逐字段布尔值在原JSON，不记录原身份或手机号。最后纯读取标记为hasFixture=false/hasBackup=false/testIdentity=false/roleEmpty=true/identityValid=false，route仍入口；未覆盖真实身份。断开仅发生在清理与落盘后。

早期失败也保留，不补写为成功：
- C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js早期82896字节hash013b46108f40e08d68dda233df56dc1343189084878b636e017f2c98a6481610，在导航及重复入口清理处均失败；C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-mTXMoq/runtime-result.json，13322字节，SHA256 3dc79348ef3a04857a6a79e56d4157e1fa95d040e0f04eb0f4be8861ee49f74b，保留了恢复备份，不能写四项清理true。
- 恢复入口修正后的定向恢复尝试：C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-recovery-uyTnkZ/runtime-result.json，8948字节，SHA256 27fba4ab036f4e18c9119989dbe0260468da103603c455ccd00a28f0e4d4ba58；因没有可识别的本轮备份/身份而拒绝。紧随其后纯标记探测实际已无测试身份、夹具或备份；早期备份消失原因未知，不能用后续空状态补造当次字段恢复通过。
- 后续旧候选KDRUMO/AT4uJ6/WfETmC已恢复成功，但runner hash不同于最终值，只保留诊断历史，不代替最终两个结果。

### R1三页、节点与边界证据缺口

本次采集到模拟iPhone12/13(Pro)、devtools、390×753窗口、pixelRatio3、SDK3.17.3、模拟微信8.0.5、系统字号16；safeArea.bottom=810是屏幕坐标，不误写成753窗口内的边距。没有手工改视口或mock宽度。

| 检查 | R1实际证据层与未验证项 |
| --- | --- |
| UI-01完整日期/进度热区 | WXML/CSS与JF-54静态通过；新节点尺寸/截图未取得 |
| UI-02白底行/分页 | R1未改源文件；66后端替身和原页面用例通过，不拿X图算A新校样 |
| UI-04两个折叠15px/500/52px | JF-53静态通过；新微信计算样式未取得 |
| home有记录2/0、空记录0/1、失败保2/0 | 作者运行未到home；R1新真实渲染节点证据均未采集，G3-02整体未关闭 |
| request最近单empty/error互斥 | 本地分支用例及runner保留；R1新截图/节点未采集 |
| 长门店名/长代理名/大数不遮胶囊和主按钮 | 保留真实夹具读路径及大数输入步骤，运行未到；未验证 |
| 层叠-18px、内宽比1、48px值、导航14×3 | 源码/静态通过；新三页Element测量链未跑到 |
| placeholder伪节点 | 32px仅CSS解析/接线；原生伪节点不能直接测量，且R1截图未取，不能冒称实测 |
| 390/320/375/430与原PNG | 实际窗口只读到390；其余真实窗口未验证。0新原图，故无PNG字节/hash和缩放尺寸可登记；不放大旧231px图代替新图 |
| 真机/大字/读屏/键盘/触控/安全区体验 | Android/iPhone实体设备、OS、真实微信均未采集；无C独立审查、无真云/部署/MATCH |

### R1最新48项完整清单

以下是当前源码/测试，不覆盖旧基线；绝对路径均以当前项目为准。本报告前95056字节仍为原hash `9a885010bbf878ab373e110ed07397b79a8c3f2cd55d03ce1607cbd2626a7367`。五个“R1改”加本报告，共六份实际变化，其余与X启动快照一致；35份X证据hash全保持。

| 绝对路径 | 字节 | SHA256 | R1 |
| --- | --- | --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.js | 2134 | a2385ac236874cadfe74831bee651b91f5c892cd49594d2ea5bbcf4f79c7b391 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.json | 917 | f1e70508c257e9303b4d63e4e61ff49bf618dc398048dd4160e22e9b4c2dc552 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/app.wxss | 4956 | f4a5e5443229da96d6caee50a8968676e35299f0c66aba5a8a4fbfa85b9ab2f7 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js | 25514 | c852d6b6f392cd991d205ce5d6b8158fb31b56248c1936d18deb89eb79f5c70c | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/nav.js | 1935 | e6cc6fcf7e472a150593d27e9918d28fb0afeb8e02b6b00921d80194b8a9aa40 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cloud.js | 2293 | 292b6953743e76ea7b77b92a255e38fb0793f2667364df763d437964f0d998f2 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/cache.js | 3461 | 2adab42dd131296bf043c992f1fa43427613bd7650c13730a02f17ac31f12b1a | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/session-state.js | 8005 | 968b3108ceecb0222b5772b1ffc435937a8d229555463f4880a23c8a2e6366f0 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/utils/swipe.js | 4492 | 34d90434a4d22d5f578f26e4ba6029a594c702ae8250dbc560d2de1ccc904819 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 10967 | 2f83997b9fac78776cf5a6416bb8577ea5d969e49df82e20f0d1e89fdc8f55d7 | 改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.js | 800 | fa6b140c1d95a087da2747778d76e2c9d7e028c2211f7088ee05e74aa01e927e | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.json | 24 | 3cac147888c7f1804ca5c8fd5aeca071cc29e1a776c6c7c6d52d823c4f568ef3 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxml | 144 | b68438bac75cd03b0a71ac11d370c4172ecc191c01c88386747cff55e698573b | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/brand-mark/brand-mark.wxss | 260 | d5033de842edf66b41d00a49fe27fdd81d2687471c147f879d1b18bdcadb4ce0 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js | 6800 | 83c14d8038122128c493853d671cee852704b924bfc704eb631c94c033d0135d | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml | 1197 | dec7a4e6c6dfe72be20e3c6b43ed19a7b54c294425452ee1ddfa46a74defc573 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.js | 6307 | f09f9cef121922ac7194dcb125dc3a16c6024e9f3ae8928f0b7f3ca019162c39 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.json | 100 | 7a28ce12f7b63bc277def87fb0b6935ee395ce4681c64258ac5184d43d757385 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxml | 1659 | 884c9c05ea0a24b9c09a38d913b540d28eae40dd7b21f60711c5cfa6180674a2 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/top-nav/top-nav.wxss | 2762 | ff0e2901be60b261ccd5f145850e5b2550ffcec5050e93a99ccfc25e51daca94 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.js | 4126 | 13c735951f41e7e5d623bd81561fafda46cb2a0c513aa50b6400f421525b5e8b | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.json | 145 | 9a09e3032db0e2f0a21e3ee97998b5ba923a3e338561bcb050afe82665744f5b | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxml | 921 | 7d71845df0abecee666c7da9d48ddb0d27f2cf9dc2c9c3f44f7b825383772ba4 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/index/index.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.js | 8559 | 23ddf7a27b927e7e4d6c0a25ffa5c1a9cd0481544085796beebe29b0cb20c505 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxml | 3567 | cf76a98838580c8a30b98e7bdda8fddd35f0f6c98fba55e34703384ab2b38226 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/register/register.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.js | 8012 | cb1340defe8bf35322372148c0fbf5cc2f984d23aba5d91913a9ea2a6fa8f9a1 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.json | 206 | 31d8e967e3fa949b7d8874788c46362730d8807f84c59203d93fcc47d383cad9 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | 4205 | 82b3a05324d3abd77e21d7f8400a51e1007b020f466b2b2cdda04d46e201ca05 | 改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.js | 12542 | 2231ead1cf78d03a4f01778e7e1748119ddc98dd0965750b75b4c9a5e0f4e83e | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.json | 233 | bf157b6cee2b4af69173e7bbdfb0806e9e568faf5fdf967b21d2e2bb0f892089 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | 8502 | 88cf56b00b3cf512edb1775e576977f9052852034b3fb73b259bc050f61801fa | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.js | 1657 | faa3e6f435c7bd55ea0584bfa8e9ded754d4ee9ad081ec5886bb92ade0f7dc18 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxml | 727 | 3a60cb07fc8e1e1f7071937489e750b454aac0b8a20f3efe1bae109a79e6afd1 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/service/service.wxss | 100 | 6970bf80a095b1549e8e3a38409dc7928630be43abd3a0532d19fa676762d6ec | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.js | 9933 | 2a6395cc47f94400fd4cd43dfdee95c7dcfcc1501288a28d257e0a80e9483024 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.json | 233 | f2dc6d178ae00c7be6d42d187e87877b667c4a9368e588c1df3e1b3291645135 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxml | 5039 | e2959488bdc39ea4e7049860768016bbc57f33afb506ddd598b3d2a7608075cd | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/progress/progress.wxss | 95 | a5575cbf587286dfa2aefe202751fc92c3b3e3585982b349e8c4e46325dd4b01 | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 32544 | b57d04a6278a61e669403cf6b9eea65ab0a6bb12ad00eb3941e923f2b655b206 | 改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 84346 | 9e95f07d7b781e5c4b127193f9b1bd25daaa54cbf1698cf025a7843d841a67d2 | 改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js | 372304 | 0ca1e217628cce8ec1a77c6b684003386e702924599ffe55188ab7ce87c640eb | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js | 8744 | 7e477fa7ac0fdd3b8bd1f8280e296faa84115e6dec899c3e6ff4b176183f37ae | 未改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 17747 | 550024adba235c86959bfc13a738ee5fa99ddb985c893365606b7c60bb147031 | 改 |
| C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxss | 903 | e2fcbdcea204c31e23f504af4e5f195a8625a0486464680cb96582516122b85f | 未改 |

### R1交回和停止

做了什么：完成两处局部呈现及作者runner测量/留证/恢复防护改动，621离线PASS；当前普通/视觉模式均已用同hash实际运行但失败，四项清理实测通过。实现和验收分开，仍是部分交付。
产出文件路径：本报告及上述五份源码/测试；最终两份runtime-result.json的绝对路径/字节/hash见表。
待确认：P3A-R1-05平台导航注册拒绝与源码/JS路由表矛盾，最终根因未知；原测量链修后、空态/长名/大数/多宽度、C/真机均缺证据。未申请改页面JS、app或配置，未宣布问题已修。
下一步：按lc-jade-delivery/COORD-06退回X，核对范围与当前路由阻断并决定后续任务。X登记76/80；P3-A未验收，P3-B继续关闭，A到此停止。

---

# R2追加：校样断言与失败诊断补丁（A · 2026-10-05）

> 本段在原文114397字节之后追加，原内容与顺序未改。文件白名单只有本报告与`tools/local-test/run-jade-user.js`。

## R2-0 起点核对

- 起点与任务书一致：runner 84346字节/SHA256 `9e95f07d7b781e5c4b127193f9b1bd25daaa54cbf1698cf025a7843d841a67d2`；本报告 114397字节/SHA256 `0a41abdc7e3bc48b7c97de3efd9a6eb88538abbfc4e9229faa74199b337bbdb5`（追加前复算一致）。
- 目标稿复核：`C:/Users/180423/WeChatProjects/miniprogram-7/output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf` = 6516285字节，SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`，与冻结值一致，本轮未改。
- 本轮未改生产WXML/WXSS/JS、foundation/scale/progress、app/config/nav、共享mock/selfcheck、项目设置、基础库、云、图标、76/80；未提交、未部署、未派代理、未发跨对话消息。

## R2-1 实际修改（只改runner）

1. **日期测量：先单节点能力探测，再分项证据判定**（JH-10）
   - 删除 `assert.strictEqual(result.latestDate.whiteSpace,'nowrap')` 与 `height<30` 的单点断言，改为 `result.latestDateEvidence=evaluateDateEvidence(dateInput)`，断言落在 verdict 上。
   - 判定输入全部来自实测：完整文本（与页面 data 的 `latest.dateText` 比对并做日期正则）、实测 `font-size`、实测单行几何（`height ≤ 1.9×实测字号`）、日期所属容器几何（按实测框包含关系找到的 `.jade-main-note`，**未取得即 FAIL**）、以及实际源码规则 `readSourceRule('styles/jade.wxss','.jade .jade-latest-date')`（第110行 `display: inline-block; white-space: nowrap;`）。
   - 单节点能力探测：对同一节点逐个探测 7 个属性（white-space/display/line-height/font-size/font-weight/word-break/overflow-wrap），记录 `styleProbe.raw`（null 保留原始 null）、`supported`、`unsupported`；再走第二条公开路径 `wx.createSelectorQuery().fields({computedStyle})`，两层结果分开记在 `latestDate.styleProbe` 与 `latestDate.publicQuery`。
   - 缺失层级写入 `result.unverified`（white-space 运行时字段、placeholder 伪节点、320/375/430、真云真机）。**不伪填 nowrap、不删断言、不放宽字号豁免、不 mock 宽高。**
   - 负例：`evaluateDateEvidence` 对缺文本/截断/带空格/宽或高未取得/字号未取得/拆行(height 43.4)/容器未取得/宽度超容器/源码非nowrap/源码未读取一律 FAIL，只有全项成立才 PASS（新用例 JU-79）。
2. **主失败与清理失败分离**（JH-04/05/06）
   - 阶段项增加 `phase=run|cleanup`；`primaryFailedStage`（首个非清理失败）与 `failedStage`（最后一次）分开，`result.error` 取主失败文本，空消息兜底 `'empty protocol error'`；console 只写清理错误的旧行为已消除。
   - `--cleanup-r1` 恢复模式不再硬写 `saved=true`：先只读观测，没有备份就记 `state:'no-backup-observed'`，不覆盖未知状态。
3. **清理三事实分离**（JH-05）
   - `result.cleanupObservation`＝清理前只读观测（备份/备份轮次/保存会话/保存云方法/夹具/待完成调用/云方法是否已恢复）；`result.cleanupFacts.backupObserved`＝备份确实存在；`result.cleanupFacts.restoreVerified`＝逐字段布尔＋存储值＋存储键＋pending＋SDK方法＋原会话，`overall` 显式；`result.cleanupPostCheck`＋`cleanupFacts.postCleanupResidue`＝清理后独立一次复看残留。
   - `result.sdkMethodRestore` 单独记 SDK 替身恢复，与原会话/存储恢复分开；未安装SDK替身写 `attempted:false` 并给原因。
   - 删除 `result.cleanup||{backupRetained:true}` 默认输出：无观测值时打印 `{"observed":false,"reason":"清理未产生观测值，不用默认值代替"}`。console 增加 `R1_CLEANUP_OBSERVATION`/`R1_CLEANUP_ERROR`/`R1_CLEANUP_POST_CHECK`/`R2_RESULT_SUMMARY`，与 JSON 同源。
   - 未知身份保护不变（`assert(owned,…)` 保留，JU-77 仍通过）；未恢复旧的强制定时 disconnect，仍是先清理落盘再 disconnect。
4. **失败后一次有界最小探针**：`failureProbe()` 只在 catch 里执行一次 `MiniProgram.evaluate`，观察 pageCount/route/夹具待完成/备份/云方法，标注「不重跑夹具、不重编译」；探针走 `soft()`，失败只进 `optionalFailures`，不污染主失败阶段。
5. **证据自带**：每次运行落盘 `source-manifest.json`（当前48项含 runner 自身字节/hash）；结果记 `project{configAppId,observedAppId,match,wsEndpoint,projectPath}`、`sessionBackup`（只记字段名）、`identityTrail`、`scenarios`、`unverified`、`optionalFailures`、`cleanupUnknown`、`stagesDigest`。视觉模式把折叠标题实测尺寸与源码规则写入 `homeFoldTitles`，并给每个场景登记所用身份（空/错只换只读响应，不换身份；长名场景单独登记换身份）。

## R2-2 字节与hash

| 文件 | 前 | 后 |
| --- | --- | --- |
| tools/local-test/run-jade-user.js | 84346 / `9e95f07d…41a67d2` | **109068** / `1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca` |
| tasks/delivery-jade-01-a.md | 114397 / `0a41abdc…37bbdb5` | 见本段末尾「R2-9 字节」 |
| output/pdf/…t2-model.pdf | 6516285 / `7fd86abc…ffb7767a` | 未改（复核一致） |

其余47项源码/测试字节与hash未变（`source-manifest.json` 逐项列出）。

## R2-3 红→绿与离线结果

先写用例再改实现：新增 JU-78～JU-84 后先跑出 **RED＝PASS 77 / FAIL 7**（JU-78 旧whiteSpace断言仍在；JU-79 容器缺失未判FAIL；JU-80 缺清理前观测；JU-81 主失败未落 result.error；JU-82 缺manifest落盘；JU-83/84 三事实缺失）。其中 JU-81/82 起初因源码守卫文本自匹配而假过，已把守卫改为只扫实现段（`runnerImplementationSource`）后确认真红。实现后：

| 命令 | 结果 |
| --- | --- |
| `node tools/local-test/run-jade-user.js` | **PASS=84 FAIL=0 (total 84)**，含新增7条；原77条ID与业务断言保留，JU-76 源码守卫未改 |
| `node tools/local-test/run-jade-foundation.js` | PASS=54 FAIL=0 |
| `node tools/local-test/run-jade-progress.js` | PASS=66 FAIL=0（B原文件未改） |
| `tools/selfcheck.ps1`（PowerShell 5.1） | 退出0，FAIL=0 WARN=1；内部10套件 424 PASS ＋ 1旧DEFECT（privilege40/features25/pages152/services11/requests61/records41/ledger43/session18/probe7/config26） |
| `git diff --check` | 退出0（**注意**：这两个文件在git中未跟踪，该检查实际不覆盖它们；版本对应以字节/hash为准） |

离线合计 424+84+54+66＝**628 PASS ＋ 1旧DEFECT，0 FAIL**（不因跑两个解释器翻倍）。**双解释器两侧均已执行**：先查得本机无 PowerShell 7（`where.exe pwsh` 无结果，harness 的 pwsh 工具实测为 5.1.26100.9444），经用户2026-10-05授权后安装 PowerShell 7.4.6 到 `C:/Users/180423/AppData/Local/Programs/PowerShell/7`（项目外），再跑 `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1`：**退出0、FAIL=0 WARN=1、内部424 PASS＋1旧DEFECT**，与5.1侧逐项一致；两侧控制台输出**逐字节相同**（4824字节/`8868fc0f3ced5adb8fd84448d3c44b17c9e61c1ee98bdbda6067958f871b9930`，pwsh侧复跑两次亦相同，说明该套件输出确定）。安装属用户授权的环境变更，未改任何项目文件。

**绿门复查（交回前最后一次改动之后重跑全套件）**：一次性出现 selfcheck 第4项 `[FAIL] dangling doc references`——根因是 **R2-9 误写了项目外六维契约的文件名**，而该文件按白名单刻意放在项目外，扫描器把它判为悬空引用。删除该文件名后（未新增或删除任何项目文件），两个解释器均恢复 **退出0 / FAIL=0 / WARN=1**，三套件仍为 84/54/66。此条保留，提醒后续：文档引用扫描会检查任务书/报告里出现的文件名，项目外文件不要写进正文。

## R2-4 本次微信运行（普通/视觉各一次，均对应当前runner hash）

| 运行 | 结果目录（项目外） | 实际到达 | 主失败 | 图 |
| --- | --- | --- | --- | --- |
| `--simulator` | `C:/Users/180423/AppData/Local/Temp/dsh-CByckw/jade-01-p3-r1-simulator-vNb4Vm/` | 模块门(17页/user四键)＋入口页断言通过 | `MiniProgram.screenshot` route=`pages/index/index`，`timeout waiting for automator response` | 0 |
| `--simulator --visual-p3` | `C:/Users/180423/AppData/Local/Temp/dsh-CByckw/jade-01-p3-r2-visual-AZ88of/` | 模块门＋夹具＋request-ready＋9组尺寸(`P3_MEASURE=request-empty-form-latest`)＋导航(marker 14×3、label 14px、bar 390×106.67) 通过 | `MiniProgram.screenshot` route=`pages/user/request/request`，`timeout waiting for automator response` | 0 |

两次都以**同一方式**独立记录：`primaryFailedStage`/`failedStage`/`error` 与 `cleanupError` 分开，console 打印 `R2_RESULT_SUMMARY` 与 JSON 完全一致。

- 清理**三事实分开且全绿**（两次相同）：`cleanupObservation`＝备份存在(round `JADE-01-P3-R1`、待完成0)；`cleanupFacts.restoreVerified.overall=true`（7字段＋存储值＋存储键＋pending＋SDK方法＋原会话）；`cleanupPostCheck`＝清理后 backup/savedSession/fixture/云方法全部 false，无残留。`cleanupError=null`，`backupRetained=false`，SDK替身恢复 `attempted:true`。
- 有界最小探针（各一次）：普通＝pageCount1/route index/fixture pending0/备份在；视觉＝pageCount1/route request/同上——**连接仍可用，失败点是 screenshot 这一公开调用**。
- 与R1对比（不合并根因）：R1普通在service页screenshot拿到 `empty protocol error`、清理reLaunch超时、console只留下清理错误；R1视觉截图2张后死在日期断言。本轮两次都在**第一张截图**处超时、0张图，阶段与R1不同，**不能归为同一已确认根因**。
- 环境动作如实登记：为执行验收命令，用 `cli auto` 做了两次有界启动（第一次撞执行上限被杀；第二次 `--trust-project` 成功，CLI 报 `{"autoPort":9420,"requestedAutoPort":9420}`）。期间IDE进程＝19:55既有1个＋新增3个；**未清缓存、未重装、未关闭IDE**。另经用户授权安装 PowerShell 7.4.6（项目外）以补跑 pwsh 侧 selfcheck。协议失败是否与多实例/IDE状态有关**未确认**，交X定向裁定。

结果文件：normal `runtime-result.json` 21971字节/`8ea76af8c8b6c57211adf0991d2630a3a72a3450ded4415f66c34150eaca3731`、`source-manifest.json` 8060字节/`52afff7857655bf6faa5a087a2410f97bf069b8595e83180ec58c3d4f5de567a`；visual `runtime-result.json` 69663字节/`9b29a184c94eb3af39b11e366a7223bbb2834e559fe9216c6d7acc0df30c69ab`、`source-manifest.json` 8075字节/`03bd99c1c267130c5b899bab1afe1c5959c58e1b1c8a7d079f3ba2fbcd0acd9f`；控制台全文 `r2-normal-run.log` 8380字节/`4dee25d734222d166a2c68f1a3554895f130a8b54366bf3e2a0e8115f76e520d`、`r2-visual-run.log` 6896字节/`eb3f628cf364e880aa1367db87a1cf54580106b7439e40a52f732828a3ded699`、`r2-selfcheck-ps51.log` 4824字节/`8868fc0f3ced5adb8fd84448d3c44b17c9e61c1ee98bdbda6067958f871b9930`、`r2-selfcheck-pwsh.log` 与 `r2-selfcheck-pwsh2.log` 同为 4824字节/`8868fc0f…b9930`（均在 `…/Temp/dsh-CByckw/`，项目外；本会话沙箱禁止写项目外其他路径，故未再复制到 `…/Temp/jade-01-p3-r2-*`）。

## R2-5 日期/折叠/空错/长名/宽度矩阵

| 项目 | 本轮实证 | 未到达／未验证 |
| --- | --- | --- |
| 最近单日期 | 离线分项证据＋11类负例通过（JU-78/79）；规则证据 `styles/jade.wxss:110`；R1实测文本`2026-09-28`/14px/71.57×21.70px＋原图仍在 | **运行时** `styleProbe`/`publicQuery`/`evaluateDateEvidence` 未执行：日期块在 `capture('01-request-top')` 之后，本次截图超时未到达（`latestDate=null`） |
| 折叠标题 | 源码15px/500＋min-height52px、离线语义检查通过 | 真实尺寸（`homeFoldTitles`）未到达（在home段） |
| 空/错/长名/大数 | 用例与夹具保留（同一有效身份＋长名身份单独登记） | 本轮未到达；无新图 |
| 390基准 | 逻辑390×844、DPR3、SDK3.17.3、微信8.0.5、safeArea top47（两次一致） | — |
| 320/375/430 | 登记为 `unverifiedWidths`＋`unverified` 字段 | 无已验证的视口切换接口，未采集，未mock宽度 |

## R2-6 JH-04/05/06/09/10 执行了什么

| 条目 | 本轮执行的检查 | 结果 |
| --- | --- | --- |
| JH-04 测量链 | 单节点能力探测先行（7属性逐个＋第二条公开 `wx.createSelectorQuery` 路径），探针失败只进 `optionalFailures`；尺寸/样式/截图分阶段落盘（`stages` 带 phase/route/hint） | 视觉运行到9组尺寸与导航成功；克隆错误未复发；探针项 0 失败 |
| JH-05 清理顺序 | 三事实分离＋SDK替身/原会话分开＋无默认 backupRetained＋先清理落盘再 disconnect | 两次运行三事实全绿、`cleanupError=null`；R1遗留的两处默认/合并写法已消除（JU-80/83/84） |
| JH-06 页面注册 | 模块门记录17页运行时路由并与 `CONFIG.NAV.registeredPages` 比对；不把 `__wxConfig.page` 键数当判据 | 两次均 `MODULE_GATE_PASSED`/`P3_MODULE_GATE=PASS`，入口页与request页实际导航成功 |
| JH-09 证据版本 | `source-manifest.json` 落盘48项含runner自身字节/hash；结果JSON内嵌同清单；旧R1结果与快照未覆盖 | 两次运行runner hash均＝当前 `1e6e917c…`；增量文件数变化已解释（新增 `source-manifest.json` 只在项目外目录） |
| JH-10 white-space | 运行时字段先探测后使用：null 保留原值、层级明确、不参与判定也不伪填；替代证据＝完整文本＋实测字号＋单行几何＋容器对照＋源码规则；负例覆盖缺节点/拆行 | 离线红→绿通过；运行时该块因截图超时未到达（见R2-5），**未把离线证据写成微信实测通过** |

## R2-7 未验证与环境缺口

1. pwsh 缺口已按用户授权补齐（见R2-3）：PowerShell 7.4.6 安装后两侧 selfcheck 结果与输出一致；安装是项目外的环境变更，已登记。
2. 两次微信运行均未取得截图，日期/折叠/空错/长名/多宽度**没有本轮微信实测**；R1旧图与旧数据只作历史。
3. 320/375/430、系统大字、读屏、真机、真云、C独立审查均未做。
4. 失败API最小复现：`MiniProgram.screenshot`（automator 0.12.1 ＋ ws://127.0.0.1:9420）在 route `pages/index/index`（普通）与 `pages/user/request/request`（视觉）均 15s 超时，模型 iPhone 12/13(Pro)、390×844、DPR3、SDK3.17.3；探针证明应用仍响应（getCurrentPages/夹具/备份可读）。
5. 本会话沙箱为 workspace-write：项目外仅 harness 临时目录可写（`…/Temp/dsh-CByckw`），写 `…/Temp/jade-01-p3-r2-*` 被 EPERM 拒绝；证据路径见R2-4。

## R2-8 四行交回

- **做了什么**：按两文件白名单修完日期测量（单节点能力探测＋分项证据＋负例）与失败/清理诊断（主失败与清理失败分离、三事实分离、一次有界探针、证据自带）；离线红→绿 84/0，628 PASS＋1旧DEFECT；两次微信夹具各跑一次并保存当前hash结果，**两次都在 `MiniProgram.screenshot` 超时失败、0张图**，日期分项证据块本次未到达。实现、运行、验收仍是分开的层级。
- **产出文件路径**：`C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js`（109068字节，`1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca`）；`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md`（本报告，字节/hash见R2-9）；运行证据见R2-4的6个绝对路径。
- **待确认**：①（已按授权解决）pwsh 侧 selfcheck 已补齐并与5.1一致；②本轮两次运行都停在 `screenshot` 公开调用超时，与19:55起既有IDE＋本轮2次有界 `cli auto` 的多实例状态是否相关未确认；③日期块在截图之后的执行顺序导致 R2 的运行时日期证据本轮无法采集——**用户2026-10-05已裁决：按任务书§8直接交回，不做额外探针、不重排重跑**，该项留给X在下一包裁定；④无独立C审查。
- **用户本轮裁决（记录）**：①按任务书§8直接交回（不重跑夹具）；②授权安装 PowerShell 7 补跑 pwsh 侧 selfcheck（已执行，见R2-3）；③证据保持项目外临时目录＋报告写绝对路径，不在项目内新增副本。
- **下一步**：交X复验范围/字节/hash与证据，按COORD-06登记76/80；P3-B不放行；A到此停止，不自行清缓存、重装、关闭IDE、重跑夹具或进入新页面。

## R2-9 追加后字节

- 追加前 114397 字节前缀：写盘后复算 SHA256 仍为 `0a41abdc7e3bc48b7c97de3efd9a6eb88538abbfc4e9229faa74199b337bbdb5`（原报告未被改动）。
- R2 段正文（第 114398 字节起、不含本小节）：16853 字节 / SHA256 `ed1d5cb03075d073e64e3fba5e7372220e9a40cade3a430b5135c1d1efd3df3f`。
- 交回文件总字节（含本小节）：132082；本小节含自身字节数属自指，SHA256 请 X 按文件复算。runner 版本以 109068字节/`1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca` 锚定。
- 六维契约（goal/scope/acceptance/failure/priorities/non-goals）由 doublecheck_spec 记录，副本保存在项目外 harness 临时目录；**未在项目内新增文件**，本报告故不写该文件名，避免触发 selfcheck 的文档引用扫描。

---

# R3追加：清理诊断脱敏（A · 2026-10-05）

> 本段在原 132082 字节之后追加，R2 原文与原始失败表述未改，只在 R3-5 追加更正。白名单仍为 runner 与本报告两文件。本包**未运行任何微信夹具/恢复模式/CLI auto/截图**，未清缓存、未重装、未关闭IDE、未安装软件。

## R3-0 起点核对

- runner 109068字节/SHA256 `1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca`；本报告 132082字节/SHA256 `b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d`——均与R3任务书一致。
- 目标T2 PDF 6516285字节/SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a` 未改；其余47项沿用R1快照（X已复核）。

## R3-1 实际修改（只改runner）

1. **夹具身份白名单单一定义**：新增 `FIXTURE_IDENTITIES`（三个固定夹具身份），`owned` 归属检查与清理前观测共用同一份，避免两处漂移；归属比较语义未变。
2. **清理前观测只输出布尔/有限枚举**：删除原先直接返回的原始标识，改为 `identityPresent`（布尔）、`knownFixtureIdentity`（布尔）、`identityMatchesBackup`（布尔，归属比较在小程序侧完成后只返回结论）、`identityState`（有限枚举 `known-fixture`/`unknown`/`unobserved`，未知与未观测分别明确）；`role` 保留为有限枚举。原始标识只在受控内存中参与比较。
3. **场景身份追踪改用固定夹具标签**：视觉模式 `mode()` 返回 `identityLabel`（`normal`/`long-name`/`unknown`/`unobserved`）与 `knownFixtureIdentity`，不再返回当前会话标识；`identityTrail`/`scenarios` 随之只带标签（原 `scenarios.identity` 改为 `identityLabel`）。
4. **按§6保留**：受控内存备份 `_jadeSavedSession`（含 openid 原值，仅在内存）、归属保护断言、恢复逐字段比较（`fields.openid=true` 这类布尔结果不变）、备份/恢复/后查三事实、先清理落盘再断开；未删除业务身份字段、备份数据或恢复逻辑。
5. **未改入口语义**：`--cleanup-r1` 仍调用 `cleanupRuntime(ctx,true,true)`，本轮未动该行。

## R3-2 红→绿

先加 JU-85/JU-86 再改实现：**RED＝PASS 84 / FAIL 2**（JU-85 在 normal 分支的 result 里命中合成标记；JU-86 源码仍直接输出原始标识）。实现后 **PASS 86 / FAIL 0**，原 84 条 ID 与业务语义全部保留。
一处自我修正如实记录：JU-86 初版守卫写成 `!source.includes('openid:a.globalData.openid')`，把§6明确要求**保留**的受控内存备份与夹具登录载荷也判成泄漏（过宽，正是任务书禁止的笼统断言）。已收窄为只针对真正的泄漏构造（观测返回字段与场景追踪返回对象），并补一条「受控内存备份未被误删」的正向断言。

## R3-3 离线验收（实际可执行文件与版本）

日志：`C:/Users/180423/AppData/Local/Temp/dsh-CByckw/r3-offline-verify.log`，1794字节/SHA256 `5365f64235509c47922c847421afb2e436d4050c6bc9abffeef4ae4f3750da25`。

| 执行 | 结果 |
| --- | --- |
| `node tools/local-test/run-jade-user.js` | **PASS=86 FAIL=0 (total 86)**，新增 JU-85/JU-86 |
| `node tools/local-test/run-jade-foundation.js` | PASS=54 FAIL=0 |
| `node tools/local-test/run-jade-progress.js` | PASS=66 FAIL=0 |
| `tools/selfcheck.ps1` — Windows PowerShell **5.1.26100.9444** | 退出0；FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT |
| `tools/selfcheck.ps1` — **PowerShell 7.4.6**（`…/Programs/PowerShell/7/pwsh.exe`） | 退出0；FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT |

合计 **424+86+54+66＝630 个不同用例 PASS、0 FAIL、1旧DEFECT**（R2起点628＋新增2，未减少任何原ID；不因两个解释器重复计数）。
文件卫生（不依赖git diff）：runner 115797字节，CRLF=0、行尾空白行=0、Tab行=0、无BOM，仍为LF。命令名与解释器版本已按§8写实。

## R3-4 脱敏三分支实测（JU-85，合成标记跑真实清理函数）

标记 `SENSITIVE-OPENID-MARKER-7f3a9c41` 作为会话身份注入，分别捕获结果对象、console、flush落盘三面；纯离线、未连微信/未连设备。

| 分支 | 结果/console/flush | 身份与备份事实 |
| --- | --- | --- |
| normal（夹具身份＋归属匹配） | 三面均**不含标记** | identityPresent=true、knownFixtureIdentity=false（合成标记不属夹具白名单）、identityMatchesBackup=true；restoreVerified.overall=true、backupRetained=false |
| unknown（`ownedIdentity=true` 但身份未知） | 三面均**不含标记** | 抛「缺少可识别的本轮备份或身份不匹配；不覆盖未知状态」；identityUntouched=true、backupRetained=true、identityState=unknown |
| no-fixture（已有原会话、未安装夹具） | 三面均**不含标记** | state=fixture-never-installed；identityPresent=true、identityUntouched=true |

即：不改身份与不泄露身份分别被断言；身份保护、未观测/未知区分、恢复判定均未退化。

## R3-5 更正R2表述（不改变实现）

R2-1第2条写「`--cleanup-r1` 恢复模式**不再硬写** `saved=true`」**不准确**：入口调用当前仍是 `cleanupRuntime(ctx,true,true)`（该行本轮未改）。R2 的实际变化只在**函数内部**——先做一次只读观测，观测到没有本轮备份时走 `state:'no-backup-observed'`，不覆盖未知状态、不宣称恢复成功。按X要求只在此更正表述，**不为迎合这句话修改恢复入口语义**。

## R3-6 保留与未验证

- 保留：48项当前manifest（仅 runner 自身字节/hash 变化，其余47项同R1快照）、主失败/清理失败分离、备份/恢复/后查三事实、先清理再断开、未知身份保护、日期分项证据与11类负例、页面业务与权限/欠款/分页/异步守卫；**截图与日期检查顺序未重排**。
- 未验证（本包既定边界）：无新微信图（未运行 `--simulator`/恢复模式/CLI auto/截图）；320/375/430、系统大字、读屏、真机、真云、C独立审查均未做。R2 两次运行结果与 R1 原图仍是各自版本的历史证据，未复制进项目。

## R3-7 文件与字节

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| tools/local-test/run-jade-user.js | **115797** | `661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797` |
| tasks/delivery-jade-01-a.md（本报告，含本段） | 见R3-8 | 见R3-8 |
| 原132082字节前缀 | 132082 | `b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d`（追加后复算未变） |

## R3-8 四行交回

- **做了什么**：按两文件白名单完成清理/场景诊断脱敏并补离线负例：观测与场景追踪只输出布尔/有限枚举，原始标识仅留在受控内存备份与归属判断中；JU-85 用合成标记对 normal/unknown/no-fixture 三分支实测结果、console、flush 三面均无泄漏，身份保护与恢复判定未退化；红→绿有记录（84/2 → 86/0）；630 PASS＋1旧DEFECT；本包未运行任何微信夹具。
- **产出文件路径**：`C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js`（115797字节，`661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797`）；`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md`（本报告，字节/hash见R3-7/R3-8 收尾行）；验证日志 `…/dsh-CByckw/r3-offline-verify.log` 1794字节/`5365f64235509c47922c847421afb2e436d4050c6bc9abffeef4ae4f3750da25`（项目外）。
- **待确认**：①脱敏只覆盖清理/场景诊断；`--simulator` 运行时的 `R1_CLEANUP_OBSERVATION` 现仅含布尔/枚举，行为在微信侧未复跑（本包禁止），如需实证交X安排；②R2 的两次截图失败与多实例IDE关系仍未确认；③无独立C审查。
- **下一步**：交X复验字节/hash与脱敏负例，登记76/80；P3-B不放行；A到此停止，不运行微信、不清缓存、不重装、不关IDE、不进入下一包。

## R3-9 追加后字节

- 原 132082 字节前缀（R2 交回版本，含 R1/R2 全部原文）：追加后复算 SHA256 仍为 `b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d`。
- R3 段正文（第 132083 字节起、不含本小节）：8034 字节 / SHA256 `72f841d4c913c98b0ec6b864fe949644262e483e1cf4153ddfa8ae41de9b2534`。
- 交回文件总字节（含本小节）：140893；本小节含自身字节数属自指，完整文件 SHA256 请 X 按文件复算。runner 锚定 115797字节/`661d08fb2468cdd8fe767019e1b3aeb5c70c75e161ef76aa20164d2ec3060797`。
- 说明：报告原文第281–286行（属R1冻结前缀）存在6处行尾空白，本包按§9保持前缀完整未予改动，仅在此记录；本包新增段无行尾空白、无CRLF。

---

## P4 三页可见差异返修（进度失败态／终态文本／我的日期／超长输入）

日期：2026-10-05。角色：A。任务书 `tasks/round-jade-01-a-p4.md`（X出具、需求方转交）；规格 JADE-1.1/T2；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。复述经X回执核对通过后开工（Q1列表黑字18px/详情保留状态框、Q2阈值trim后≥10字符、Q3去重与视觉包装边界均按回执执行）。基线=R3：48项源码＋58项冻结对象逐项复算一致；本轮相对R3只动白名单内7个文件。

### P4-1 做了什么

1. **进度页失败态**（UI-02）：`progress.wxml` 删两个分区“刷新”按钮、删`{{area.error}}`行内错误视图与“重试本区”按钮；保留“加载更多”（`hasMore && !error`）与空态条件（`loaded && !loading && !error && list.length===0`）。`progress.js` 失败改 `wx.showToast({icon:'none'})`，文案按表：`INVALID_CURSOR`→“分页位置已失效，请下拉刷新”；网络类（`NETWORK_ERROR`/超时码）→“网络暂不可用，请稍后重试”；其他用 `err.message`、空则“加载失败，请下拉重试”；`FORBIDDEN` 沿用整页清身份、不进toast。同因3秒去重＋同一次动作内两区同因只弹一条；`error`/`invalidCursor`/`retryRefresh` 内部状态、双分区游标与保护逻辑全部保留；下拉刷新为恢复入口，不再有任何分区级刷新/重试入口。
2. **进度历史终态**（PDF第10页）：`完成`/`取消`用黑色纯文本——`.jade-progress-state.jade-state-plain`（18px、`#203129`、无底色/边条，X回执口径）；待确认（done且confirmed=false）与终止保留原标签；详情弹层结构不重排、既有状态框保留、文案随同一映射；行尾“›”保留（整行可点与可达性提示）。
3. **“我的”历史时间**：`home.js` 的 `latestText` 与列表 `timeText` 改 `formatDateTime(value).slice(0,10)`，输出 `YYYY-MM-DD`；不再出现“N天前/刚刚/Invalid Date”；空值兜底沿用 `-`。
4. **数量输入超长**：采用策略②——trim 后 ≥10 字符显示辅助小字“内容较长”（判定钩子：数据标志 `quantityLong` ＋ 节点 `#quantityLongHint`，`wx:if="{{quantityLong}}"`），<10 或清空立即消失；48px/500、单位“升”、主按钮与底栏未动。

**JU-18/19 替换关系（不静默删断言）**：页面失败态用例本就在 `run-jade-user.js`（`run-jade-progress.js` 是云契约，未改）。原“只重试失败段／点分区刷新”交互断言删除，触发统一改为下拉刷新 `onPullDownRefresh`；保留并改写的数据层断言＝失败保列表保游标、禁止无声回第一页、失败后用 `null` 游标恢复、`retryRefresh` 防旧后页（JU-20 原样未改）。具体删改：JU-18 删除 `cloudCalls[1].cursor===cloudCalls[2].cursor`（重试失败段同游标）与 `current.loaded===false`，新增两区 `cursor=null`＋`stopPullDownCalls=1`＋一条toast；JU-19 删除 `p.onRefresh(...)` 触发与 `error.includes('刷新')` 细节断言（方法已移除），改为断言 `loadSection(false)` 不再发请求（无第一页静默降级）后下拉恢复。新增 JU-87..JU-93（静态无入口/文案表/去重含注入时钟/终态映射与变体样式/日期格式/超长策略/视觉场景静态守卫）；总数 86→93，只增不减。

**未改**：`run-jade-progress.js`（云契约66用例）、`mock-wx.js`、`mock-cloud.js`、`scale-map.js`、`selfcheck.ps1`、`progress.wxss`、`request.wxss`、其他页面/组件/云函数；无真实写、未提交、未部署。

### P4-2 产出文件（字节/SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/user/progress/progress.js | **11141** | `d14c939cd142a5a4dfd21a2cb8f09b87557b957c8d963a688aa569059d22ee4a` |
| pages/user/progress/progress.wxml | **4495** | `8009de1652c30ebf34a8fbc604e963d3cdbd47393084dc273580fbb612ecf233` |
| styles/jade.wxss | **11101** | `5b47dbb49fef126e1884196dc548c7e7e8613410f356158bc909aaec38fb3448` |
| pages/user/home/home.js | **12589** | `edcde4f7e6029ce9aa4d3c57d8eac4aaf9001d3f8f112fda6c5b79223ae9ad95` |
| pages/user/request/request.js | **8242** | `6d35f04a6f77f6eed735e7beb771a66ed5693e533a75ab668a89510125161508` |
| pages/user/request/request.wxml | **4311** | `08c05a4214f698fd9e823b9f8249040f64dd2906bf1a578e94102f711f6dcc83` |
| tools/local-test/run-jade-user.js | **126791** | `a4a2805dc5a9cf39aed467981d79886b3fd6ca93a069a7aa74e1b680f7013bef`（见P4-6复核） |

48项中其余41项与58项冻结对象逐项字节/hash与R3一致（含 `tasks/delivery-jade-01-a.md` 原前缀、T2 PDF、旧图与B文件）。

### P4-3 命令与原始输出（项目外日志）

日志目录：`C:/Users/180423/AppData/Local/Temp/jade-p4-a-verify/`

| 命令 | 退出码 | 结果 | 日志（字节/SHA256） |
| --- | --- | --- | --- |
| powershell selfcheck | 0 | FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT | selfcheck-windows.log 2392B `f01b0a79255c64b1964d366d9523217a1c45cbdbb0bb6535d79365f3696b1f2` |
| pwsh selfcheck | 0 | FAIL=0 WARN=1；与5.1输出逐字节一致 | selfcheck-pwsh.log 2392B 同上hash |
| node run-jade-foundation.js | 0 | 54 PASS/0 FAIL | run-jade-foundation.log 4089B `c27dca8429f3706e319cffb86da5b50e3a09e9bfa5030e7ccc023e0745f336f5` |
| node run-jade-progress.js | 0 | 66 PASS/0 FAIL（云契约未动） | run-jade-progress.log 5547B `e8060d741b840ff9954170155a1dc61770ce0aca6993f2b54a717e050afeb95a` |
| node run-jade-user.js | 0 | 93 PASS/0 FAIL（86→93） | run-jade-user.log 12350B `4e11eaf18bc3b5fe1b3010a7f6a33943f27bff3b87193e5a53aab1651877c9c5` |
| git diff --check | 0 | 无空白错误（仅既有LF/CRLF提示） | git-diff-check.log 6255B `53b1c4ca73b70437cfd95e0f4e5f7d982aa9619a3fb9a72b978eb7033bd07659` |
| node run-jade-user.js --simulator --visual-p3（A自跑） | 1 | **未采集**：`Failed connecting to ws://127.0.0.1:9420`（IDE未开自动化） | visual-attempt.log 265B `9d7f0b9e8b15e0743eda7e79c7ef198fdc169437d44842af120616ed07b52d01` |

视觉场景（X复验执行）：在 `03-progress` 后新增“失败→提示→去重→下拉恢复”——包装 `wx.showToast` 计数进 `_jadeFixture.toastLog` 且透传原生调用；同因快速两次断言计数=1；截图 `03a-progress-fail-toast`（原生toast在屏、列表保留）/ `03b-progress-fail-state`（无行内错误文字与按钮）/ `03c-progress-recovered`（下拉从null恢复）；场景结束恢复原 `wx.showToast`，随既有清理核验移除日志。原12图与原断言未改，新增3图后共15图。

### P4-4 保留与未验证

- **保留**：双分区独立游标/`hasMore`/末页停止/ID去重/旧响应作废/失权清身份/`retryRefresh`；下拉刷新、四格导航、滑动切页与离开守卫；详情弹层协议（UI-12）不重排；48px/“升”/主按钮内宽比；纯文字品牌与图标素材；无真实云写、无提交/取消/绑定。
- **未验证**（本包边界）：微信编译/预览、真云/真机、320/375/430、系统大字/读屏、多宽度布局；视觉三图与整轮视觉由X复验（A自跑失败已如实记录）；无独立C审查。

### P4-5 四行交回

- **做了什么**：按X核对口径修完四处可见差异（进度失败态改提示+3秒去重+下拉恢复、历史终态黑色“完成/取消”、我的日期改`YYYY-MM-DD`、数量超长“内容较长”提示）；JU-18/19按下拉交互改写、JU-20未改，新增JU-87至JU-93，user套件86→93；双解释器selfcheck exit0/WARN=1、foundation 54/0、progress 66/0、user 93/0、`git diff --check` exit0；实现/离线证据到此，微信视觉未跑。
- **产出文件路径**：见P4-2的7个白名单文件（绝对路径与字节/hash）；本报告追加段；验证日志 `C:/Users/180423/AppData/Local/Temp/jade-p4-a-verify/` 7份（字节/hash见P4-3）。
- **待确认**：①视觉三图与整轮视觉未采集（A环境IDE未开自动化，非代码失败）；②详情弹层按X回执“保留状态框、只随文案”实现，如C有异议请X分诊；③真机/多宽度/大字/读屏未采集；④无独立C审查。
- **下一步**：交X按§8复验（progress用例＋一次视觉）并登记76/80；A到此停止，不提交、不部署、不继续下一包。

### P4-6 追加后字节（自指小节）

- 原 140893 字节前缀（R3 交回版本，含 R1/R2/R3 全部原文）：追加后复算 SHA256 仍为 `5250b0fc7a786968156830119a84fe716e08558b6ff9a6a1322702458c652650`（本轮两次复算一致）。
- P4 段正文（第 140894 字节起、不含本小节）：8331 字节 / SHA256 `0712284c54b56b6d3d4f679e240359c01aa6449aafea57d5155e37f04eefe3d2`。
- 交回文件总字节（含本小节）：149954；本小节含自身字节数属自指，完整文件 SHA256 请 X 按文件复算。
- runner 锚定 126791 字节 / `a4a2805dc5a9cf39aed467981d79886b3fd6ca93a069a7aa74e1b680f7013bef`；7 个白名单文件字节/hash 见 P4-2。
- 本段无 BOM、CRLF=0、无行尾空白。

---

## P5 P3-B六面收口（进入/注册/介绍与UI-12/13/14小页）

日期：2026-10-05。角色：A。任务书 `tasks/round-jade-01-a-p5.md`；规格 JADE-1.1/T2；HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。复述经X核对通过（五问回执：两级标题／UI-10顶栏与品牌／UI-03留空／UI-11文案／UI-14两处映射＋新类只进`styles/jade.wxss`）后开工。基线=R4（P4后工作区）：runner 126902 B/`373200a2eb2713617fc662c246460753f5973a1bfcf9baadefd70a9e9daed2b0`（X-V3热修版）、A报告149954 B/`4c375bbe4b04007a8b16cba4626c06b8bf1c43d79e8c9e63f56c3439d43dabed`、T2 PDF 6516285 B/`7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`、project.config.json 1367 B/`5547afb558916c88d0e3fce142587c506ce03bbeb5e3867fa617154f7415abbc`（本包禁改）；P4六源文件指纹与P4交回一致。

### P5-0 PDF页→当前差异→文件→预期画面（开工前基线）

| PDF页 | 面 | 当前差异（开工前实读） | 文件 | 预期画面（含X核对口径） |
| --- | --- | --- | --- | --- |
| 12/13 | UI-03 了解我们 | 头部只有单标题“了解我们”26/600，无眉题/金色饰线/代理副题；空白面在`jade-content`内 | service.wxml/.js | 墨玉头部（用油服务＋金线＋27/600“了解我们”＋代理副题）；白色留空大卡；四格底栏。生产**不显示**“内容暂留空”四字（ART-05，差异表列明） |
| 32/33 | UI-10 进入 | 顶栏显示品牌无题；hero为“用油记录，更清楚”26；单卡＋按钮“进入”；无卡内品牌行 | index.wxml | 顶栏13/500“进入”且不显brand（无返回栈→无返回箭头，差异表）；hero“磊记”27/600＋“服务与记录，清楚有序”；卡一品牌行13/500“磊记 · 磊城”＋“以微信身份进入，按已有权限显示页面。”；卡二按钮“微信身份进入”54＋“这里不让用户自行选择管理身份。” |
| 34/35 | UI-11 完善资料 | 白底页无墨玉头部；卡内标题26；输入20/48；归属区常显、无默认徽标；按钮“完成注册（默认代理）／确认注册并绑定” | register.wxml/.js | 墨玉头部27/600“完善资料”＋副题；基本资料卡4个18/52输入；服务归属卡（“磊城代理”＋“默认”徽标＋入口“有代理码，确认绑定”）；底部“完成登记”54；展开后：码输入＋“扫码填入”（自动核对，差异表）＋核对结果＋“确认绑定” |
| 36/37 | UI-12 申报详情 | 弹层单标题“申请详情”26；字段顺序/标签不同；无“服务代理”行与“处理进度”分区标题 | progress.wxml/.js（仅加门店名呈现） | 两级头部（返回左＋13/500“申报详情”；23/600标题＋“当前申报 · {门店}”）；状态标签；行：申请油量／预约时间／备注／服务代理；处理进度时间线；pending时取消（失败保状态） |
| 38/39 | UI-13 记录加油 | 弹层单标题“记录加油”26；数量40带框无“升”；剩余/备注常显 | home.wxml/.js（折叠状态） | 两级头部（“记录加油”13/500；“记录一次加油”24/600＋“用于自己的用油提醒”）；48/500数量行＋“升”；“剩余量与备注”折叠（当前剩余/备注18/52）；“保存用油记录”54；不产单不产消费 |
| 40/41 | UI-14 代理归属 | register为常显代理码区；home弹层无“核对结果”与解析步骤 | register.wxml/.js、home.wxml/.js | 两处固定模式：register＝首次绑定、home＝申请更换；生产**不做**模式切换控件（差异表）；S17两级（“服务归属”27/600＋“核对代理后再确认”）；码输入＋“扫码填入”（自动核对，差异表）＋“核对结果”面板＋“确认绑定”／“确认申请变更”；说明句按X指定（register“扫码只填码；没有确认就不绑定。”／home“变更代理须目标管理员接受，历史数据不迁移。”） |

**生产差异（照实列明，不按图臆造）**：①UI-10无返回栈不渲染返回箭头（P3既有口径）；②UI-03生产留空、不显示“内容暂留空”；③register“核对归属”按钮以现有满6位自动核对替代（X回执允许并注明）；④UI-14不做“首次绑定／申请更换”切换控件（两入口固定各自模式）；⑤原型手机外框/状态顶条/演示页脚不进入生产。契约不变清单：`login.login/register`、`agentCode.resolve/bind/requestChange`、取消仅本人pending、`oilRecord.add`（amount升／remain空null／remark）、扫码只填码、确认才写。

（P5-1起为实施与证据段，见文末。）

### P5-1 做了什么（按面）

1. **UI-10 进入**：顶栏改 `title="进入"`、去掉brand；页根加`jade--layer`，头部＝用油服务眉题＋金色饰线＋“磊记”27/600＋“服务与记录，清楚有序”；两白卡（卡一`brand-mark`13/500品牌行＋18px说明“以微信身份进入，按已有权限显示页面。”；卡二“微信身份进入”54/全宽＋“这里不让用户自行选择管理身份。”）；S1“确认身份中…”与S3错误/重试保留；`index.js`仅加`agentName`（取会话显示名，未知只“磊记”；PDF演示值磊城属预览差异），`index.json`注册`brand-mark`；分流契约未动。
2. **UI-11 完善资料**：墨玉头部27/600＋“只登记服务需要的信息”；基本资料卡4字段（门店/姓名必填1–30；手机选填11位；地址≤60；容量升）全部18px/约52高；服务归属卡＝“磊城代理”＋“默认”徽标＋入口“有代理码，确认绑定”（`bindPanelOpen`默认收起，有暂存码时自动展开并只读核对）；展开后：6位码（placeholder“例如 DEMO01”）＋“扫码填入”＋核对结果面板（先核对，再确认／将绑定：X（码））＋“确认绑定”（54、须核对通过）；底部“完成登记”（54）。`resolve/bind/register`契约与错误码未改。
3. **UI-03 了解我们**：墨玉头部（用油服务＋金线＋“了解我们”27/600＋代理副题14）；白色留空大卡`aria-label="了解我们内容暂留空"`；生产不显示“内容暂留空”四字（ART-05）；S4沿用原整页处理；无新接口。
4. **UI-12 申报详情**（progress弹层）：两级头部（返回‹48热区在左＋14/500“申报详情”；下接23/600标题＋“当前申报 · {门店}”）；状态标签（沿用`stateClass`状态框）；明细行＝申请油量／预约时间／备注／服务代理；“处理进度”时间线（状态日志，含时间与备注）；保留申请/更新时间与pending时“取消申请”（仅本人pending、失败保状态）；`progress.js`仅加`profileName`呈现，分页/去重/失败态（P4已验收）未动。
5. **UI-13 记录加油**（home弹层）：两级头部（“记录加油”小标题；24/600“记录一次加油”＋“用于自己的用油提醒”）；数量行48px/500＋“升”（复用主面数量类）；“剩余量与备注”折叠（默认展开、可收起；当前剩余/备注18/52）；“保存用油记录”54；提交仍只`oilRecord.add`（amount升/remain空null/remark），不产单不产消费。
6. **UI-14 代理归属**：register＝首次绑定（见上）；home＝申请更换：弹层两级（“代理归属”／“服务归属”27/600＋“核对代理后再确认”）、当前代理行、码输入＋“扫码填入”、**“核对结果”面板**（先核对，再确认／将提交变更：X（码）／错误原因）、“确认申请变更”（须核对通过）＋“变更代理须目标管理员接受，历史数据不迁移。”。`home.js`新增**只读**`agentCode.resolve`核对（满6位自动、扫码只填码再核对；`requestChange`仍只在显式确认时触发）；两处不新增路由/接口，生产不做“首次绑定/申请更换”切换控件。

**新增/同步断言**：新增 JU-94（六面静态）／JU-95（字号与热区：层叠27、秩序23、专注24、输入18/52、数量48/500、按钮≥54、返回≥48）／JU-96（归属面板默认收起、暂存码自动展开、确认前零bind）／JU-97（满6位才核对、未核对不发requestChange、核对后一次提交）／JU-98（折叠切换、仍只oilRecord.add）／JU-99（门店副题与状态框、取消仅pending）／JU-100（原8图与P4视觉15图不回退、新增09/10补图与resolve夹具）——user 93→100。替换关系（不静默删）：JU-51 旧“扫码零请求、首请求即requestChange”→“扫码只触发只读resolve、确认后requestChange”（保留“不擅自换tenant/等接受”）；JU-87 详情状态类断言由`jade-order`→`jade-progress-state`（意图不变，列表仍`rowStateClass`）；P-50 标签选择器加`jade-main-field-label`（阈值不变）；P-134 确认按钮断言改`'确认绑定'`且旧“确认注册并绑定”不得回来；P-141 扫码断言改为“只读resolve=1、写=0、已核对”，提交链与pending/接受刷新不变。pages 152条ID全保留、数量不减；foundation 54/66条未动。

**新类清单（只加在`styles/jade.wxss`，不改`.jade-title`(26)/`.jade-input`(20/48)等旧默认）**：`jade-section-title`、`jade-enter-note`、`jade-agent-row/-name/-badge/-result/-result-title`、`jade-sheet--page/-work/-head/-back/-kicker/-hero/-title-27/-summary`、`jade-detail-row/-label/-value/-step/-dot/-line/-step-title`。语义锚定：小节/结果题挂`jade-main-caption`，小标题挂`jade-main-note`，弹层内容外层`jade-main-work jade-sheet-work`，使既有语义门槛（正文18、辅助14/15、数量48）继续生效。

### P5-2 门槛未覆盖点与生产差异（报X）

1. **弹层小标题字号**：PDF/P3字号表为小页导航题**13/500**；页面内13px文本低于现有语义门槛的有效底线（JU-59/P-52：页内无语义类文本按16px、可点/按钮按18px；`scale-map.jadeSemanticFloor`未覆盖13px小页题层级）。本包实现为**14/500**（`jade-sheet-kicker`挂在`jade-main-note`语义层），比PDF大1px。**如需严格13/500，请X决定是否扩展语义表/JU-59，A不自行改`scale-map.js`**。
2. UI-12弹层状态标签沿用既有`jade-progress-state`14px状态框（与列表同牌），未按PDF放大重画。
3. register省略PDF的“核对归属”按钮：满6位自动只读核对（X回执已允许并注明）。
4. UI-14生产不做“首次绑定/申请更换”切换控件：register/home两入口固定各自模式。
5. UI-10无返回栈时不渲染返回箭头（P3既有口径）；UI-03不显示演示文案“内容暂留空”；品牌行取真实会话名，未知只显示“磊记”（PDF演示值“磊城”属预览）。
6. 原型手机外框/状态顶条/演示页脚不进入生产。

### P5-3 产出文件（字节/SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/index/index.js | **4199** | `45eb3606f87675b9e34f251bf108f102acefbd66c45559ea5089e52709c649a2` |
| pages/index/index.wxml | **1221** | `c894b1559bec6cb662c20f96e0b58c65f7de3022e1515c2ca8964cda101f70da` |
| pages/index/index.json | **200** | `5d10b3818adc29b018c6b62bbf6a6d21af675c0dadff92102babb53da69c4ff4` |
| pages/register/register.js | **8819** | `9def3177f0901fa7f83cda7c6be473c9b6b67543cb62469948d677424956cabe` |
| pages/register/register.wxml | **5210** | `d25503eb68a84aee347d1096badae7e5cd717c68229f12d2b2c5089d6ee0cef6` |
| pages/user/service/service.wxml | **1037** | `31ccf731ed374568efed5f709f95691bfe6c6a0dce263b0e6dabd69d297408a5` |
| pages/user/progress/progress.js | **11283** | `828e04f637a5c0b5391be2eaec074e79c923fb5f45621d8c64acdb1f113f52f6` |
| pages/user/progress/progress.wxml | **5624** | `8eedc295953b251cc10385bc86fb8eed6abbc81ce69ff38bb41d384e7bde219b` |
| pages/user/home/home.js | **15109** | `e7b22b53a05b10a9e2c84b80e9c16ff6cfeda769b047675b90d802f69fd3886d` |
| pages/user/home/home.wxml | **11354** | `9793e353ddbee86b76a3087135de966006f1b8337b33afaacb6ec201c6c5ce37` |
| styles/jade.wxss | **13587** | `48d52a26598dc1d838a3a35f533df7a17f6aa3e7ac81ad4ed524edda3019e095` |
| tools/local-test/run-jade-user.js | **138879** | `93b11a6de2add3ef31c7eae26272bc0c4962b60c76825cead487f110e62a9c79` |
| tools/local-test/run-pages.js | **373053** | `55da16e0b31a9141cf9ecee51f59d3d129e9d581e62d59c21a65745f1faaf6aa` |

未改动：`pages/index/index.wxss`、`pages/register/register.wxss`、`pages/user/service/service.js`、`pages/user/service/service.json`、`run-jade-foundation.js`、`app.*`、`utils/*`（`invite.js`未需改）、cloudfunctions、`project.config.json`。48项源码/测试相对R3的差异＝P4的7个＋本包9个新改（含run-pages）＝15个；58项冻结对象0变化。

### P5-4 命令与原始输出（项目外日志）

日志目录：`C:/Users/180423/AppData/Local/Temp/jade-p5-a-verify/`

| 命令 | 退出码 | 结果 | 日志（字节/SHA256） |
| --- | --- | --- | --- |
| powershell selfcheck | 0 | FAIL=0 WARN=1；内部424 PASS＋1旧DEFECT；pages 152 | selfcheck-windows.log 2392B `9217e78e5ee78e1feb4ab3175f09b2efd470ee887347c40780948b6b2fbbb357` |
| pwsh selfcheck | 0 | 与5.1输出逐字节一致 | selfcheck-pwsh.log 2392B 同上hash |
| node run-jade-foundation.js | 0 | 54 PASS/0 FAIL | run-jade-foundation.log 4089B `c27dca8429f3706e319cffb86da5b50e3a09e9bfa5030e7ccc023e0745f336f5` |
| node run-jade-progress.js | 0 | 66 PASS/0 FAIL（云契约未动） | run-jade-progress.log 5547B `e8060d741b840ff9954170155a1dc61770ce0aca6993f2b54a717e050afeb95a` |
| node run-pages.js | 0 | 152 PASS/0 FAIL（原ID全保留） | run-pages.log 43841B `bef612bc81bc3f46cac424c9e725805b402c13020450e9f411852a82654cf300` |
| node run-jade-user.js | 0 | 100 PASS/0 FAIL（93→100） | run-jade-user.log 13071B `30c0b3b9f951df835aea315f809a6832eca3f537fbd226fde3e9bc37bf9bdde4` |
| git diff --check | 0 | 无空白错误（仅既有LF/CRLF提示） | git-diff-check.log 6368B `5a05807f6f3435f7c18463275c28370fe1a0ad7fe9f7d67eb0fbdfcc6038350c` |
| node run-jade-user.js --simulator（A自跑） | 1 | **未采集**：`Failed connecting to ws://127.0.0.1:9420`（IDE未开自动化） | visual-normal-attempt.log 268B `acfa9f6f3da97b2e602d427cd54a071b3df2fa241e08017a5d5e3e8b3deb94fc` |
| node run-jade-user.js --simulator --visual-p3（A自跑） | 1 | **未采集**：同上连接失败 | visual-p3-attempt.log 265B `a1df570e83dd29048dac94b0ecbe51a319af685db6ab9e0f4eb9d5620ff55084` |

视觉（X复验执行）：普通模式在既有8图后新增`09-register-bind`（归属面板展开＋只读核对）与`10-home-change`（申请更换弹层＋核对结果），共10图；并对六面加`P5_MEASURE`（进入/注册/介绍/详情/记录/归属的关键节点字号、字重、尺寸、背景）。`--visual-p3` 15图断言未改。

### P5-5 保留与未验证

- **保留**：P4全部已验收项（JU-18/19、失败toast分文案去重、下拉恢复、黑色“完成/取消”、具体日期、超长“内容较长”）；登录分流/注册-绑定-审批契约；取消仅本人pending；记录不产单；扫码只填码；48px/热区；图标素材；S1/S3/S4；异步作废与离开守卫。
- **未验证**（本包边界）：微信编译/预览、六面新原图与逻辑尺寸实测（A侧IDE未开自动化，两种模拟器均未采集，交X复验）、320/375/430、系统大字/读屏、键盘遮挡、真机、真云、C独立审查。

### P5-6 四行交回

- **做了什么**：按T2 PDF与X回执完成P3-B六面（进入/注册/介绍/UI-12/13/14）收口，契约未动；新增JU-94..100、同步JU-51/JU-87与run-pages P-50/P-134/P-141（原ID与负例保留）；离线user 100/0（93→100）、pages 152/0、foundation 54/0、progress 66/0、双解释器selfcheck exit0/WARN=1、`git diff --check` exit0；A侧视觉未采集（IDE未开自动化，如实记录）。
- **产出文件路径**：见P5-3的13个白名单文件（绝对路径与字节/hash）；本报告追加段；日志 `C:/Users/180423/AppData/Local/Temp/jade-p5-a-verify/` 9份（字节/hash见P5-4）。
- **待确认**：①**弹层小标题13→14/500**（语义门槛未覆盖13px页内小标题；如需严格13请X决定扩展门槛，A不自行改`scale-map.js`）；②UI-12状态标签沿用14px框、未按PDF放大；③视觉六面新原图与逻辑尺寸由X复验产出；④真机/多宽度/大字/读屏/键盘未采集；⑤无独立C审查。
- **下一步**：交X按§8复验（离线全套＋普通模式10图＋visual-p3 15图）并登记76/80；A到此停止，不提交、不部署、不继续下一包。
### P5-7 追加后字节（自指小节）

- 原 149954 字节前缀（P4 交回版本，含 R1–P5-0 全部原文）：追加后复算 SHA256 仍为 `4c375bbe4b04007a8b16cba4626c06b8bf1c43d79e8c9e63f56c3439d43dabed`（本轮两次复算一致）。
- P5 段正文（第 149955 字节起、不含本小节）：16693 字节 / SHA256 `7f15d9c3fa05e602c858035bfc149be081f5418a32e7920b81c78b609b9282c0`。
- 交回文件总字节（含本小节）：167508；本小节含自身字节数属自指，完整文件 SHA256 请 X 按文件复算。
- runner 锚定 138879 字节 / `93b11a6de2add3ef31c7eae26272bc0c4962b60c76825cead487f110e62a9c79`；run-pages 373053 字节 / `55da16e0b31a9141cf9ecee51f59d3d129e9d581e62d59c21a65745f1faaf6aa`；13 个白名单文件字节/hash 见 P5-3。
- 本段无 BOM、CRLF=0、无行尾空白；13 个改动文件卫生同核。

---

## JADE-02-A03 订单与账面收口（UI-05/07/15/16/17/20/21/22）

日期：2026-10-05。角色：A。任务书 `tasks/round-jade-02-a.md`；规格 JADE-1.1/T2。基线：任务书写 HEAD=`c4e0dc39e36520ba67be948303e5b5f97717ca22`，实际 HEAD=`ffead75f377025510afebdf7e521bfb94fb46c5e`（X第二轮启动提交）；`git diff --name-only c4e0dc3..ffead75` 仅 `docs/76`、`docs/77`、`tasks/round-jade-02-a.md`、`tasks/round-jade-02-b.md`，**8面源码未变**，工作区干净（仅 tmp/、output/、docs/design-preview/ 未跟踪）。冻结对上：runner 138879B/`93b11a6d…`、A报告167508B/`a49e427a…`、T2 PDF 6516285B/`7fd86abc…`、`project.config.json` 1367B/`5547afb5…`（禁改）；C报告10507B/`ce2f41d5…`（0/0/1 代码侧放行）。

### A03-0 PDF页→当前差异→文件→预期画面（开工前基线）

| PDF页 | 面 | 当前差异（实读） | 文件 | 预期画面 |
| --- | --- | --- | --- | --- |
| 16/17、22/23、26/27 | UI-05 共用订单（staff/finance/boss） | 现页为旧绿主题：彩色大卡列表（`orderCardStyle`），无墨玉层叠头部、无三统计卡、无白底秩序容器；搜索/筛选/分页/动作在 | requests.js/.wxml/.wxss/.json | 墨玉层叠外框（工作区眉题＋金线＋“订单”27/600＋“代理·角色”）；顶部三统计卡（staff＝待接/已接/预约；finance/boss＝待接/已接/待确认）；白卡内搜索＋筛选＋单层条目（客户/状态标签、数量升、期望时间、备注摘要、详情›＋主操作）；底部两格导航；动作权限不变 |
| 20/21、24/25 | UI-07 账面/账单 | 现页有**收入排行＋切换维度＋年度统计图入口**；抬头“月/年结余”大数字＋三小项；无三统计卡与待确认入口卡的PDF布局 | summary.js/.wxml/.wxss/.json | 墨玉层叠头部（财务/老板工作区＋“账面/账单”＋“2026 年 9 月 · 代理”）；三白卡（收入/支出/结余）；待确认入口卡（“尚未计入收支小计”＋N 笔＋›）；日卡白底单层流水；右下唯一 FAB；**删排行/维度切换/年度统计图入口**；年结余标量切换暂保留（缺 `months` 不报错），如X要求连年结余一并去掉再改 |
| 46/47、60/61、76/77 | UI-15 订单详情 | 现页旧绿样式、编辑态内嵌、无墨玉头部与分区卡 | detail.js/.wxml/.wxss/.json | 墨玉头部（工作区眉题＋客户名27/600＋“加油申报·编号”）；状态标签＋字段行（申请油量/预约时间/门店地址/订单备注）；“操作”卡（编辑信息/接单或完成；boss 多“终止订单”按现权限）；“内部备注与信息项”“处理记录”折叠；条件不变 |
| 48/49、62/63、78/79 | UI-16 编辑订单 | 现为**详情内编辑态**（第25轮“详情默认编辑”）；旧表单样式 | detail.* | 保持详情内编辑态（差异表注明PDF为独立小页）；“业务信息”卡（预约时间/加油量/收款/欠款）＋“备注与补充信息”卡（备注/信息项）＋“保存修改”；字段契约不变 |
| 50/51、64/65、80/81 | UI-17 完成并记账 | `complete-sheet` 现为 B21 抽屉、旧样式 | complete-sheet.*、utils/ledger.js | 抽屉内两级（“完成并记账”＋“客户 · 加油”）：实际发生三输入；收款方式三 chip；实收/欠款/合计行；“确认完成并记账”＋提示（staff/finance“提交后等待管理员确认，暂不计入账面合计。”；boss“管理员确认后入账。”）；链路与权限不变 |
| 66/67、84/85 | UI-20 账目详情 | 现页旧样式；编辑/删除/确认/跳单按旧布局 | ledger-detail.* | 墨玉头部（客户名＋“加油 · 订单账 · 已确认”）；金额大字＋发生时间/来源/备注；“修改内容”（用途/备注/保存）；订单账信息条（“订单金额从订单修改…”）＋“打开关联订单”；“修改记录”折叠；软删/确认/跳单限制不变 |
| 68/69、86/87 | UI-21 记一笔 | summary 内既有录入弹层、旧样式 | summary.* | 弹层按PDF：收支分段＋金额（元）＋用途；补充信息（日期/时间/门店/备注）；“保存账目”；默认值来自旧流程、防连点；不新造第二流程 |
| 70/71、88/89 | UI-22 待确认 | summary 内待确认视图旧样式（一列内确认 B25） | summary.* | “最新待确认”卡（状态＋门店/实际油量/实收/欠款红＋看订单；admin“确认入账”）＋“其余待确认”列表（对象/类型·日期/金额）；财务只读、admin可确认、未确认不计收入不变 |

**DEV-06 兼容（本包前端部分）**：`overview.ranking`、`annualOverview.months/categoryBreakdown` 一律按可选读取（`|| []`/缺省）；三小项/结余只由 `income/expense/balance/pendingCount` 标量计算；新增“响应不含分析字段仍可用且小计正确”负例（run-pages）。

**生产差异（照实列明）**：①UI-16 PDF为独立小页，生产保留详情内编辑态（第25轮口径）；②UI-17/21/22 PDF为小页，生产保留完成抽屉/记一笔弹层/待确认视图（DEV-02）；③管理密度按 ART-03（44 热区、16–18 边距）；④原型外框/演示页脚不进生产；⑤订单列表 long-press 终止=admin+finance、详情终止与确认入账按现实现（不扩权）。

（A03-1起为实施与证据段，见文末。）

### A03-1 做了什么（按面）

1. **UI-05 共用订单**：`requests.wxml/.js` 改墨玉层叠外框（品牌条＋工作区眉题＋金线＋“订单”27/600＋“代理·角色”）；白卡搜索行＋“订单列表”白卡；条目改**单层秩序行**（客户名/状态标签；数量升＋期望时间；备注摘要；欠款>0 红字「欠 ¥x」＋红边，判红仍看 `alertDebt`）；筛选圈/搜索/分页/接单完成/详情/长按终止全部保留。生产差异：PDF三统计卡无服务端计数来源→保留筛选圈（不新增接口）；列表金额镜像字段移详情页，**数据未删**（`dueText/paidText/owedText` 等仍在 decorate 输出）。
2. **UI-07 账面/账单**：墨玉层叠外框（账面/账单27/600＋期间·代理）；三卡（收入/支出/结余，结余保留既有“本月/本年”标量切换）；“待确认账目/尚未计入收支小计/N笔”入口卡；日卡流水、待确认混排、下拉球、唯一FAB保留；**删除收入排行、维度切换、年度统计图入口**（ART-05“财务无分析”），删除后无任何分析入口。
3. **UI-15/16 订单详情/编辑**：墨玉外框＋客户名 hero；“状态时间线”→“处理记录”折叠（默认收起，新增 `recordOpen/onToggleRecord`）；其余卡片 jade 化；编辑仍为详情内嵌态（第25轮口径），字段（备注/收款/欠款/信息项）、动作（接单/取消/改时间/追加备注/终止）、保存条与权限全部不变。
4. **UI-17 完成并记账**：`complete-sheet` 增加两级头部（返回‹＋13/500“完成并记账”；27/600 标题）与提交说明“提交后等待管理员确认，暂不计入账面合计。”；字段/收款方式/摘要/校验/提交链路（`oilRecord.add`）不变。
5. **UI-20/21 账目详情/记一笔**：`ledger-detail` 改墨玉外框（客户名或“记一笔”hero＋工作区眉题）；卡片 jade 化；详情/新增字段、软删/确认/跳单限制不变。
6. **UI-22 待确认**：沿用 summary 内待确认连续流＋一列内确认（财务只读、admin可确认、未确认不计收入）；未按PDF拆“最新待确认/其余待确认”两张卡（差异表列明）。
7. **DEV-06 前端第一步**：`overview.ranking`、`annualOverview.months/categoryBreakdown` 全部按可选读取；小计只由 `income/expense/balance/pendingCount` 标量算；新增 **P-157** 负例（响应不含分析字段时账面可用、结余/小计正确、分析入口已撤）。

**测试同步（原ID与负例保留）**：P-73（条目字段改单层，保留金额“—”与次要操作隐藏负例）、P-92/96（排行与年度图入口移除、月份箭头与返回图标保留）、P-94（切年仍对标量结余、月标签）、P-97（挂点去掉 rank-actions）、P-101（整块绑定仍唯一；内层 rank__head 概念随排行移除）、P-114（三卡省略钩子；排行行改“已移除”断言）、P-123（三卡顺序＝收入/支出/结余＋分析入口已撤）；新增 **P-157/158**（DEV-06缺字段负例；八面结构静态：条目单层/无分析区/唯一FAB/详情账目浮层jade在位）。run-pages 152→154，ID 无重复、原 ID 全保留。

### A03-2 门槛与生产差异（报X）

1. **适老门槛 vs 管理密度**：P-51/P-52 要求所有可点文字 ≥36rpx（18px），而 JF-35 固定 `.jade--manage .jade-button` 管理密度 16px（PDF按钮15px）。本包处理：**不用 `jade-button` 承载管理页新可点文字**；订单搜索按钮改用既有 `tag--xl`（18px/88rpx 热区），管理 `.jade-button` 保持16px 不动——两个门槛都不破。
2. UI-05 PDF三统计卡（待接/已接/预约或待确认）无服务端计数来源；**不新增接口**（B02/统计另轮），保留筛选圈承载状态筛选。
3. UI-05 条目按 PDF 精简（金额镜像移详情）；欠款仍以红字＋红边呈现，状态底色/边条与欠款红分离。
4. UI-16/17/21/22 的 PDF 为独立小页；生产按 DEV-02 保留“详情内嵌编辑/完成抽屉/记一笔页/待确认连续流”，结构差异列明。
5. 账面“本年结余”标量切换暂保留（PDF未画）；如X要求一并按PDF删除，请回执。
6. 视觉未采集：A环境 IDE 未开自动化，`--simulator` 连接 9420 失败（如实记录）；订单/账面新截图与逐面对照由X复验产出。

### A03-3 产出文件（字节/SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/staff/requests/requests.js | **44049** | `9ea075dffdcf6c13bfa34da8750ec19beacb110af412cdb2dcbd719655b8925b` |
| pages/staff/requests/requests.wxml | **10031** | `bfe7ffacf286135e28887d4605658225d90c2f56274b5a03b0ae7bd30e7200bf` |
| pages/staff/requests/detail.js | **28900** | `db42cda37f7bca354ca0cda66bcae9f226fbfe6e405f19ff36bd25248ea65141` |
| pages/staff/requests/detail.wxml | **10278** | `3514c074a831a38cf5db0413d87f2ea31ed07111c0fb97e3ac7f4a462713da49` |
| pages/finance/summary/summary.js | **60278** | `365e522ce71089a3ebcf099349dc43790ea33b08103696f65c5a1f898392118a` |
| pages/finance/summary/summary.wxml | **12181** | `e8ee7a483f963b607dcee0e92302bfb2ee72e8034561ffe9569e73c8a0762dcd` |
| pages/finance/summary/summary.wxss | **15917** | `fdfe06fce3e1ff99ac97400dd727c7df52d0349649a56b7cbfd9c3d044beb981` |
| pages/finance/ledger-detail/ledger-detail.js | **11283** | `c05343321b8372b3516ccd511fb9eaee0573f6d5be1748bc395ab2452fd107bf` |
| pages/finance/ledger-detail/ledger-detail.wxml | **6152** | `62ed4894015dd568fb3ed9d9bcc1cb4a434fa5677712357a2e0f3f34e4a262d7` |
| components/complete-sheet/complete-sheet.wxml | **4171** | `b34dcc54f70e3e7bfb03d8e38934c3fb62e8547e4e5fd5c11dd43cf836745817` |
| components/complete-sheet/complete-sheet.wxss | **7262** | `fb8a40e877466d40605d3d214b6ef3b48b5dba8f30bf4e52333e9d2bac3ccc45` |
| styles/jade.wxss | **15109** | `1ec675d670da685bbdcfe1c20cdbc6450f04f7f52ed2725e2deedd4fa676f871` |
| tools/local-test/run-pages.js | **378681** | `d361cdc5107e0381fd793e6b7951678a3086f7e742fa0cac12f69f471a7ea842` |

未改动：`requests.wxss`、`detail.wxss`、`summary.json`、`ledger-detail.json`、`complete-sheet.js/.json`、`utils/ledger.js`、`run-features.js`、`run-jade-*`、`app.*`、cloudfunctions、`project.config.json`。

### A03-4 命令与原始输出（项目外日志）

日志目录：`C:/Users/180423/AppData/Local/Temp/jade-02a-verify/`

| 命令 | 退出码 | 结果 | 日志（字节/SHA256） |
| --- | --- | --- | --- |
| powershell selfcheck | 0 | FAIL=0 WARN=1（既有）；pages 154 | selfcheck-windows.log 2392B `1aabca5b894ded3f3640b5c722d16ccb2c315cc1ce230ed4f943d9a39550d60f` |
| pwsh selfcheck | 0 | 与5.1逐字节一致 | selfcheck-pwsh.log 2392B 同上 |
| node run-pages.js | 0 | **154 PASS/0 FAIL**（152→154） | run-pages.log 44373B `bb9b69a09c4e13fc0ef3a93b65e78e98035509540bf9a2c69f46bc9743276350` |
| node run-features.js | 0 | 25 PASS/0 FAIL | run-features.log 5266B `710aa4a618037dfb3be4f7cf7184cfb97ecd509a07a4c10b80e65612bd3ce0dd` |
| node run-ledger.js | 0 | 43 PASS/0 FAIL | run-ledger.log 9449B `de9563411ab94785e5f9a6f26c3d3a985b7ac4905a476cb086c23c8020eb8756` |
| node run-cases.js | 0 | 40 PASS/0 FAIL/1旧DEFECT | run-cases.log 11636B `85dc372d7727d1c73dfc275056e69d9c1bb73750a4f439fc88a181b4182cbf76` |
| node run-jade-foundation.js | 0 | 54 PASS/0 FAIL | run-jade-foundation.log 4089B `c27dca8429f3706e319cffb86da5b50e3a09e9bfa5030e7ccc023e0745f336f5` |
| node run-jade-progress.js | 0 | 66 PASS/0 FAIL | run-jade-progress.log 5547B `e8060d741b840ff9954170155a1dc61770ce0aca6993f2b54a717e050afeb95a` |
| node run-jade-user.js | 0 | 100 PASS/0 FAIL | run-jade-user.log 13071B `30c0b3b9f951df835aea315f809a6832eca3f537fbd226fde3e9bc37bf9bdde4` |
| git diff --check | 0 | 无空白错误 | git-diff-check.log 1804B `6e3d6e67817b47246604c1424a5270ef3d9ea2660b7fe1369ffbe75011145025` |
| node run-jade-user.js --simulator（A自跑） | 1 | **未采集**：IDE未开自动化（9420 连接失败） | visual-attempt.log 268B `595d282c4dd6de11e1ead3516425579e1cec2444339121d21fccce2a1d29d46c` |

### A03-5 保留与未验证

- **保留**：第25轮交互底座与口径（tap-feedback、pull-ball、删置顶待确认卡、待确认混入流水且日卡合计不含、一列内确认、订单详情默认编辑）；终止=admin+finance（列表长按）/详情按现实现、确认入账=仅admin、`rankBy` 忽略；按日整日分页、详情返回保留筛选；用户侧 P3/P4/P5 成果（100/0 复跑在案）；四格/两格导航未动。
- **未验证**：微信编译/预览、订单与账面新截图及逐面对照（A侧 IDE 未开自动化）、320/375/430、系统大字/读屏、键盘、真机、真云联调、C 独立审查；B02 角色投影未开工（等X“A03缺字段兼容通过”）。

### A03-6 四行交回

- **做了什么**：A03 八面墨玉收口＋DEV-06 缺字段兼容（分析入口移除、标量小计、P-157负例）；run-pages 152→154（同步7条+新增2条，ID全保留、无重复）；离线全绿：selfcheck双解释器 exit0/WARN=1、pages 154/0、features 25/0、ledger 43/0、cases 40/0+1旧DEFECT、foundation 54/0、progress 66/0、user 100/0、`git diff --check` exit0；A侧视觉未采集（IDE未开自动化，如实记录）。
- **产出文件路径**：见 A03-3 的 13 个文件（绝对路径与字节/hash）；本报告追加段；日志 `C:/Users/180423/AppData/Local/Temp/jade-02a-verify/` 11份（字节/hash见 A03-4）。
- **待确认**：①PDF三统计卡无服务端计数→保留筛选圈（不新增接口）；②“本年结余”标量切换暂保留（PDF未画，如X要求删请回执）；③UI-16/17/21/22 生产结构为内嵌编辑/抽屉/连续流（DEV-02），差异已在 A03-2 列明；④适配门槛冲突处理：新可点文字用 `tag--xl` 18px、管理 `jade-button` 保持16px；⑤视觉、真机、多宽度、大字/读屏未采集；⑥无独立C审查。
- **下一步**：交X按 §8 复验（离线全套＋普通模式视觉；X判定“A03缺字段兼容通过”后再放行B02）；A到此停止，不提交、不部署、不继续下一包。
### A03-7 追加后字节（自指小节）

- 原 167508 字节前缀（P5 交回版本，含 R1–A03-0 全部原文）：追加后复算 SHA256 仍为 `a49e427aec556317c320c3ebac75d47807365b82a24beb28077a8ce6616337c0`（本轮两次复算一致）。
- A03 段正文（第 167509 字节起、不含本小节）：15600 字节 / SHA256 `29c39391893e39262d1648d73e9fab7ee0105abb4da933476f0db291db191b06`。
- 交回文件总字节（含本小节）：183845；本小节含自身字节数属自指，完整文件 SHA256 请 X 按文件复算。
- run-pages 锚定 378681 字节 / `d361cdc5107e0381fd793e6b7951678a3086f7e742fa0cac12f69f471a7ea842`；13 个改动文件字节/hash 见 A03-3。
- 本段无 BOM、CRLF=0、无行尾空白。

---

## JADE-02-A03-R1 退修包（详情终止显示 + 订单/账面截图段）

日期：2026-10-05。角色：A。任务书 `tasks/round-jade-02-a-r1.md`（X 依据 V6 复验出具）；基线=HEAD`481ee5a` 工作区（含 A03 未提交改动），本包只叠加白名单。复述经 X 回执「可开工」后执行。

### A03-R1-1 做了什么

1. **R1 终止显示对齐**：`detail.js` 的 `canTerminate` 由写死 admin-only 改为 `internal && (isAdmin || roleOf('staff')===CONFIG.ROLE.FINANCE) && (pending||accepted||done)`（含一行注释）；staff 不显示、admin+finance 显示，三状态与「确认入账仅 admin」不变。
2. **断言**：run-pages 新增 **P-159** 权限矩阵（详情终止 admin/finance/staff=true/true/false；isAdmin、接单矩阵；确认入账仅 admin 的 summary WXML 静态门）→ **155 PASS/0 FAIL**（154→155，ID 无重复、原 ID 全保留）；同步 P-75 详情顶栏断言（jade 属性化，原负例保留）。
3. **R2 模拟器截图段**（`run-jade-user.js` 仅模拟器段）：新增 9 图并登记 `A03_R2_MAPPING`——
   `11-orders-staff`(UI-05/PDF16-17)、`12-order-detail-staff`(UI-15/16，PDF46-49，含默认编辑态)、`13-complete-staff`(UI-17，PDF50-51)、`14-ledger-finance`(UI-07，PDF20-21)、`15-ledger-admin`(UI-07，PDF24-25)、`16-ledger-add-finance`(UI-21，PDF68-69)、`17-pending-finance`(UI-22，PDF70-71)、`18-pending-admin`(UI-22，PDF88-89)、`19-ledger-detail-finance`(UI-20，PDF66-67)。
   测量：订单/账面/账单标题 27px/600 断言；FAB 唯一＋104rpx（52px@375 基准，按运行宽度换算实测）＋流水尾部 `ledger-stream-safe-end` ≥84px；完成浮层返回热区 ≥48；其余节点逐项 `P5_MEASURE` 落盘。
   夹具：只读 `oilRequest.list`（管理列表 3 条：pending/accepted/done待确认）／`oilRequest.list`(requestId 单条，按 id 含 accepted/done 定状态)／既有 `listMine`；`ledgerList overview/annualOverview/list（含 confirmState=pending）/detail/pendingItems`；写动作（create/updateStatus/addManual/confirmRecord/bind 等 14 类）一律返回 `FIXTURE_READONLY` 并记 `writeAttempts`，收尾断言 `rejected=0 && writeAttempts=0`（不污染既有计数）；角色切换用 `updateSession`。
4. **静态守卫**：新增 **JU-101**（九张新图、原 10 图、P4 三图、`writeAttempts/FIXTURE_READONLY`、`A03_R2_MAPPING` 均在位）→ user **101 PASS/0 FAIL**（100→101）。
5. **记录项（交 X 裁定）**：①账目详情 hero 实测 **27/600**（T2 清单为 27/600；任务书 R2 写 23/600）——本包白名单不含 `ledger-detail.*`，未改；②待确认视图的 FAB 可见性原样记录（summary 非本包白名单）；③“记一笔”为 `ledger-detail?mode=add` 小页（A03 已接受的结构差异），映射表按该页登记；④全部新场景未触发任何写动作。

### A03-R1-2 文件与字节/hash

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/staff/requests/detail.js | **29088** | `fcc11ed3805e2df14f140404794938b094adc24bf2fb08bcdf49c2ae87d8724c` |
| tools/local-test/run-pages.js | **381206** | `521c05a9b8e074fc97a6afcb6d972b0b663d722f01a59dfcb7e95b938264e962` |
| tools/local-test/run-jade-user.js | **151462** | `0544334c28daa24c84dce3620a4182972b795b15cf3488fba2d75dcb716dd732` |

未改动：A03 其余 12 个文件、`utils/*`、cloudfunctions、`app.*`、共享 mock、`selfcheck.ps1`、`scale-map.js`、`project.config.json`、X 文档与 76/77/80。

### A03-R1-3 命令与原始输出（项目外日志）

日志目录：`C:/Users/180423/AppData/Local/Temp/jade-02a-r1-verify/`

| 命令 | 退出码 | 结果 | 日志（字节/SHA256） |
| --- | --- | --- | --- |
| node run-pages.js | 0 | **155 PASS/0 FAIL** | run-pages.log 44598B `35c9cdd39aeb94809f5673eec5dad33bb8b593de7fe127d966deb464f2b67ba7` |
| node run-jade-user.js | 0 | **101 PASS/0 FAIL** | run-jade-user.log 13184B `238474b4312eee3930ec75b82b4f466c558d8b26487d93f898606d0774f000d1` |
| powershell selfcheck | 0 | FAIL=0 WARN=1；pages 155 | selfcheck-windows.log 2392B `4fbab564a2ea02d839555df7afc88b83f0f8b191ae2a8f673855fc281b5819eb` |
| pwsh selfcheck | 0 | 与5.1逐字节一致 | selfcheck-pwsh.log 2392B 同上 |
| node run-features.js | 0 | 25/0 | run-features.log 5266B `710aa4a618037dfb3be4f7cf7184cfb97ecd509a07a4c10b80e65612bd3ce0dd` |
| node run-ledger.js | 0 | 43/0 | run-ledger.log 9449B `cbe64dc283c6d5dafff19e80590657ae298e944bbd5b124a6b31fe820bd0df43` |
| node run-cases.js | 0 | 40/0/1旧DEFECT | run-cases.log 11636B `8c05fc7472bee164d15e5906dea73bd449e667b0b634f31f152cbe692d2ce35b` |
| node run-jade-foundation.js | 0 | 54/0 | run-jade-foundation.log 4089B `c27dca8429f3706e319cffb86da5b50e3a09e9bfa5030e7ccc023e0745f336f5` |
| node run-jade-progress.js | 0 | 66/0 | run-jade-progress.log 5547B `e8060d741b840ff9954170155a1dc61770ce0aca6993f2b54a717e050afeb95a` |
| git diff --check | 0 | 无空白错误 | git-diff-check.log 2272B `4a4717cf6cf24d39bcfdc5617a8069ff4a8150f7a469a17a5e87b3f95ff1f445` |
| node run-jade-user.js --simulator（A自跑） | 1 | **未采集**：IDE未开自动化（9420连接失败）；按任务书本项由X执行 | visual-attempt.log 268B `bcab2ea14486af684b84ec811fa190e574fd2cfc631fa6370b0b6d0a2efc09b3` |

### A03-R1-4 四行交回

- **做了什么**：R1 终止显示对齐 admin+finance（staff 不可见，确认入账仍仅 admin）＋P-159 权限矩阵；R2 模拟器段新增 9 张订单/账面图、测量（标题27/600、FAB 104rpx 唯一、尾部≥84、返回≥48）与 PDF 映射，夹具全只读（writeAttempts=0）；JU-101 静态守卫；离线全绿：pages 155/0、user 101/0、selfcheck×2 exit0/WARN=1、features 25/0、ledger 43/0、cases 40/0+1旧DEFECT、foundation 54/0、progress 66/0、`git diff --check` exit0；A 侧 `--simulator` 未采集（IDE 未开自动化，本项由 X 执行）。
- **产出文件路径**：见 A03-R1-2 的 3 个文件（绝对路径与字节/hash）；本报告追加段；日志 `C:/Users/180423/AppData/Local/Temp/jade-02a-r1-verify/` 11 份（字节/hash见 A03-R1-3）。
- **待确认**：①账目详情 hero 实测 27/600（任务书 R2 写 23/600、T2 清单 27/600；白名单不含 ledger-detail，未改）；②待确认视图 FAB 可见性已原样记录（summary 非白名单）；③新图/测量实际渲染由 X 跑 `--simulator` 产出并逐面对照；④真机、320/375/430、系统大字/读屏、键盘、真云未采集；无独立 C 审查。
- **下一步**：交 X 重冻 `run-jade-user.js` hash → 跑 `--simulator`（含 11-19 新图）→ 逐面对照 T2 PDF → 写复验结论；A 到此停止，不提交、不部署、不继续下一包。

### A03-R1-5 追加后字节（自指小节）

- 原 183845 字节前缀（A03 交回版本，含 R1–A03-7 全部原文）：追加后复算 SHA256 仍为 `0937fe6fda0ebc5945b163dcc3e9e06417e8c391624ff9635c03a8a7a317ca57`（本轮两次复算一致）。
- A03-R1 段正文（第 183846 字节起、不含本小节）：6716 字节 / SHA256 `57094ab6d0d7e4a00ae69abff546c265759e01685a6ab7b4c50a244c21b900f0`。
- 交回文件总字节（含本小节）：191398；本小节含自身字节数属自指，完整文件 SHA256 请 X 按文件复算。
- runner 锚定 151462 字节 / `0544334c28daa24c84dce3620a4182972b795b15cf3488fba2d75dcb716dd732`；run-pages 381206 字节 / `521c05a9b8e074fc97a6afcb6d972b0b663d722f01a59dfcb7e95b938264e962`；3 个改动文件字节/hash 见 A03-R1-2。
- 本段无 BOM、CRLF=0、无行尾空白。

---

## A03-R2 交回 · 订单/账面八面按 T2 重做（A · 2026-10-05）

### A03-R2-1 四行交回（COORD-06）

- **做了什么**：按 X 已核对复述（任务书 §7）完成 A03-R2 八面 T2 重做：订单三统计卡＋角色化筛选条＋浅底/4px 左条/状态标签条目＋实心深绿主操作；详情查看态 / 编辑小页 / 完成并记账全页三态；账面白卡三统计＋待确认入口＋按日流水＋深绿 52px FAB；待确认独立小页（最新卡＋其余列表，财务只读、admin 确认）；账目详情修改内容/订单金额从订单修改/修改记录折叠；记一笔字段表单；底栏四宿主启用 jade＋老板「账单/订单/客户」；旧色只在八面页面/组件/样式层面清退（`utils/config.js` 旧键按 X §7.3 保留）。证据层：实现＋离线全绿；**模拟器视觉由 X 重冻 runner 后执行**，A 未跑。
- **产出文件路径**：下方 A03-R2-3 列 19 个改动文件绝对路径/字节/SHA256；本报告末尾追加段。
- **待确认**：①X §7.4 原写“admin 新增 `bill` key”；实核 `run-jade-foundation.js` JF-18 冻结 `admin=['ledger','order','user']`、JF-43 冻结 `CONFIG.NAV.jade.icons` 精确等于 8 项，而该文件不在本包白名单——为同时满足 T2 label 与冻结断言，改为**同 key 角色化 label**（admin：ledger→账单、user→客户），用户可见结果与 §7.4 一致，请 X 确认；②编辑页「加油量」只读（云函数 `updateOrder` 白名单无 amount，新增权限被禁）；③UI-17 全页按 T2 只留三输入（旧备注输入退场，remark 仍以空串提交，备注走编辑页）；④UI-07 年/月结余切换 UI 退场、`annualOverview`/`onToggleIncomeScope` JS 能力保留；⑤真机、320/375/430、系统大字/读屏、键盘、真云、C 独立审查未采集；⑥`--simulator` 未跑（任务书定为 X 重冻后执行）。
- **下一步**：交 X 复核白名单/字节 hash → 重冻 `tools/local-test/run-jade-user.js`（154687B）→ 跑 `--simulator`（22 图，含新增 21-edit、22-boss-orders）→ 逐面对照 T2；A 到此停止，不提交、不部署、不继续下一包。

### A03-R2-2 命令与原始输出

最终一轮（2026-10-05，工作区含本包全部改动；完整日志在 `tmp/jade-a03-r2/final-*.txt`）：

```text
powershell selfcheck (5.1)  EXIT=0
  [PASS] privilege/boundary: PASS=40  FAIL=0  DEFECT=1  (total 41)
  [PASS] features: FEATURE PASS=25  FAIL=0  (total 25)
  [PASS] pages: PAGE PASS=155  FAIL=0  (total 155)
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=61  FAIL=0  DEFECT=0  (total 61)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=43  FAIL=0  (total 43)
  [PASS] round-13 session state: PAGE PASS=18  FAIL=0  (total 18)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=26  FAIL=0  UNKNOWN=0  (total 26)
FAIL=0  WARN=1
RESULT: offline checks passed

pwsh selfcheck  EXIT=0  → 同上 10 行 PASS / FAIL=0 WARN=1 / RESULT: offline checks passed
node run-pages.js  EXIT=0  → PAGE PASS=155  FAIL=0  (total 155)
node run-jade-user.js  EXIT=0  → JADE USER PASS=101 FAIL=0 (total 101)
node run-jade-foundation.js  EXIT=0  → JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-features.js  EXIT=0  → FEATURE PASS=25  FAIL=0  (total 25)
node run-ledger.js  EXIT=0  → FEATURE PASS=43  FAIL=0  (total 43)
node run-cases.js  EXIT=0  → PASS=40  FAIL=0  DEFECT=1  (total 41)（DEFECT=已知待拍板）
node run-jade-progress.js  EXIT=0  → JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
git diff --check  EXIT=0（仅 CRLF 提示，无空白错误）
```

模拟器视觉：**未跑**（IDE 自动化由 X 执行；本轮 A 只同步 runner 的截图/测量段，见 A03-R2-3）。WARN=1 的唯一项是既有“implemented but never called by a page（dead feature?）”清单，与基线一致。

### A03-R2-3 改动/交付文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js` | 7086 | `196FBFD0ACD66A041E5E0F4B42CF9EB12B2DFDACA1911860CFEB9CBD26974F87` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/complete-sheet/complete-sheet.wxml` | 1895 | `795A4CFA52FC0EA6768D80685DC268E798A9AE42819DB8963FE44C17761109DA` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/complete-sheet/complete-sheet.wxss` | 1643 | `4D2241F6C55C09CEDDE8C2412E12DEFC7A475CE057B7D8F82E0FE15E49BA529B` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxml` | 5160 | `ED3CAB3878151F0E1664C6097BAB6B33F14B920D1AED940BEAF841085D6B2202` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.js` | 11801 | `FC0D09D294617221C87FBB31102931CF5000732C97A003E93481595B2B9C0A59` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.wxml` | 8091 | `358C711F8CAAD2D493301DF32A51320A37BF3AA637FFFD0406C0AB050382B272` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.wxss` | 301 | `E26220BAE15C620E0B8FB2FC6DF0139E7E03687658A1D21A6114E12D95A96DC0` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js` | 64545 | `39990A5C673A502E987669FFC06A7B85D3F45CA067E91D6E805E8239A682B42D` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 9212 | `F33B3B3F1E21CA260F2EE4493E20060BA31FF395E2F4221513C00CD0ED30A839` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/record/record.wxml` | 2323 | `137AE0D2ADBD65AFB2DB17B626FC623E3E096EEAA922FC3F21185F1E817B7FF1` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.js` | 30131 | `00E9DD84EFF8350BA770E83C546A6BA7888B7D17D42E4854C4A303E6FE0C0CEA` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.wxml` | 8128 | `821019A21ED1699C5860358B787FF783AEE17CA74715FE3F7185245A34294D69` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js` | 43359 | `F9B8638CB13252DDF4E54E32BFEAF248D8BE8343B06C01E990C69361F6B90767` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.json` | 294 | `25A6CA8B201FA5917FB149DDCBC63C5A9C8276BAB223CE3A0859F59DA0F4BEC5` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml` | 6456 | `9008EEF2C4A3FAEC98A71B71F50BE96A31B7B8A9D197D1DECE86B3BDA0C6F77C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 25380 | `C3EF6BCDEE5412C124D0593835A78282934D4E2244243A1B15804B2987E749A3` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 154687 | `9D7C8F0BDA2C4CC7AC4A78BC7629D82F945AC0BD8951CF900A9560125DF52C15` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 381280 | `A0E203764AD526FB1485CE4BF8508884BF96BF39B67A80650AF60F73E74A7565` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js` | 25514 | `C852D6B6F392CD991D205CE5D6B8158FB31B56248C1936D18DEB89EB79F5C70C` |

新增截图名（runner 内，未跑）：`21-order-edit-staff`、`22-boss-orders`；原有 11–20 名保留并同步到新结构；映射见 `A03_R2_MAPPING`。旧色字面量扫描（八面页面/组件/样式，排除 `utils/config.js` 既有键）：`#7EDA84`/`#C9DDFF`/`#EAF2FF` 0 命中。

### A03-R2-4 run-pages 原 ID 同 ID 断言替换（旧断言 → 新行为）

| ID | 旧断言 | T2 新行为 |
| --- | --- | --- |
| P-27/28/29 | 点完成开半屏浮层、在列表页填写/校验 | 点完成跳 `detail?id=…&mode=complete` 全页；校验/提交在完整页，payload 不变 |
| P-43/P-53/P-57 | admin 键 `ledger,order,user`、label 账面/用户 | 键不变（JF 冻结）；label 按角色=账单/订单/客户 |
| P-51/P-52 | 10 页统一 18px 可点文字/正文门槛 | `jade--manage` 按 ART-03 管理密度（tap/body ≥13px、button ≥16px；热区 44px 另测）；用户侧 P3/P4/P5 门槛不变 |
| P-66 | 订单页无确认入口 | T2 10：老板订单页 admin-only「核对」（requestId→`userList.confirmRecord`）；旧“待入账”块仍下线 |
| P-69 | `data.showFab` 为 false | 订单页 WXML/JS 均无 FAB 标记 |
| P-71/P-99 | 5 圈：全部/待确认/进行中/待接/筛选 | 角色化 chips：staff=全部/待接/已接，finance·admin=+待确认/已确认；旧筛选弹层退场 |
| P-72 | 点「进行中」发 `status=inProgress` | 点「已接」发 `status=accepted`（派生视图等价，服务端参数口径不变） |
| P-73 | `statusStyle/expect_at/remark/alertDebt` 字段 | `rowStyle/barStyle/statusTextStyle/timeLine/lineText/debtText`；浅底+4px 左条 |
| P-75 | 两页都无确认入口 | 订单页 admin 核对 + 详情页无确认入口 |
| P-76 | 详情 WXML 有 onEditExpect/经手人/上报时间 | 预约时间移入 edit 小页表单（JS handler 保留）；详情=申请油量/预约/地址/备注/内部备注/处理记录 |
| P-78 | 筛选弹层装时间/排序/搜索/欠款 | 弹层退场；同组 handler 保留为服务端参数，生效高亮/一键重置保留 |
| P-79 | 详情开浮层填写后提交 | 全页填写后提交；摘要/`oilRecord.add` 字段不变 |
| P-83 | 保存条“处理中…”常显 | 全页“保存中…/确认完成并记账”，防连点由 `sheetSubmitting` 守卫 |
| P-86 | 记一笔分类 chips | 用途=文本输入；命中既有分类文案→该 key，否则 `other`+自定义（≤20，云函数 `categoryOf` 既有能力） |
| P-92/P-96 | 月份箭头、返回已确认流水图标 | hero 期间文字内 month picker；待确认→`summary?view=pending`；排行/年度入口已撤 |
| P-93 | 主操作 `<button class="btn btn--xl">` | `jade-primary-btn`（view），无蓝色内联 |
| P-94/P-123 | 本月/本年结余整块可点 | T2 静态三卡（收入/支出/结余）；`annualOverview`/`onToggleIncomeScope` JS 能力保留、UI 退场 |
| P-101 | 抬头整块 `onToggleIncomeScope` + aria | hero 期间 picker（`bindchange=onPickMonth`）；年/月切换 UI 退场 |
| P-102/P-114 | 日卡头顶收/支合计、六处 nowrap 省略 | 日卡无合计；明细=客户名+分类·来源+右对齐短金额；长金额允许换行/完整值 |
| P-106 | 高亮表达式带 `filterFlag` | `circleKey === item.key` |
| P-126 | 组件 mask/cancel/confirm + 列表页填写 | 组件=页面内表单块（input/pick only）；列表/详情都跳全页；失败留页可重试 |
| P-146 | 订单页无确认入口 | 老板订单页 admin 核对（同 P-66） |
| P-147 | 默认 `all` 混排 + 待确认连续流 | 默认 `confirmed`；待确认独立小页（最新卡+其余）；确认仅 admin |
| P-154 | `editMode` 默认 true、保存条常显 | `mode=view|edit|complete` 三态；FAB/保存条删除 |
| P-158/P-159 | A03 中间态结构 | T2 结构：条目单层/三卡/全页完成；确认入口=订单页核对+待确认页 |

### A03-R2-5 关键约束与差异登记

- 旧色清退只在八面页面/组件/样式与 jade 分支；`utils/config.js` 的 `THEME.primary/statePendingBg/stateAcceptedBg/FAB.bg` 按 X §7.3 保留。`bottom-nav.js:115` 是**非 jade 兼容分支**（四个宿主现全部 `jade={{true}}`，八面不经过它）。
- 底栏：requests/summary/record/users 四宿主加 `jade="{{true}}"`；admin 第 4 格「统计」第 3 轮，未接入；图标复用 book-open/users-round，无新增 `images/` 资产。
- 契约保留：角色/tenant、分与元、字段名、状态机、分页/日组、下拉刷新、确认权/终止权、`oilRecord.add`、`ledgerList.addManual/updateManual`、软删、防连点；未动 cloudfunctions、`utils/ledger.js`、`utils/nav.js`、`components/top-nav`、`mock-*.js`、`selfcheck.ps1`、`project.config.json`。
- 编辑页「加油量」只读（无 amount 更新链路）；完成页按 T2 仅三输入（旧备注输入退场，remark 仍以空串提交）。
- 主账面流水默认只取 `confirmed`（T2 07 无待确认行）；待确认只在小页；`summary` 的 `prependNextMonth/appendPreviousMonth/空月续扫/折叠` 保留。

### A03-R2-6 前缀与自指

- 追加前文件：191398 字节 / SHA256 `29CFF212ADFE6FC9BF29E36A359AC794F2C1823BBA01E917031C7E2404457861`（与 X 复核一致）。本轮为纯追加；追加后复算前 191398 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R2a 退修交回 · D1 其余待确认 ＋ D2 `.length` 审计 ＋ D3 待确认双按钮（A · 2026-10-05）

### R2a-1 四行交回（COORD-06）

- **做了什么**：按 X 退修单完成三项：**D1** “其余待确认”渲染条件改 JS 派生布尔 `hasPendingRest`（不再在模板里判 `pendingRest.length`）；**D2** 全面审计本轮 WXML 的页数据数组 `.length` 点条件，5 处全部改派生布尔（`showListLoading/showListEmpty`、`showDaysLoading/showDaysEmpty`、`req.hasNotes`、`entry.hasLogs`、`hasPendingRest`），`components/complete-sheet` 的 `payOptions.length > 0` 是**组件属性**、X 实运行已证可用，保留；**D3** 老板待确认卡「看订单」（ghost）＋「确认入账」（实心）同一行并排，财务只有“看订单”时保持全宽。runner 新增 D2 正/负两态运行时探针（`D2_PROBE`，含单条待确认负态）与 17/18 图 `cards=2 / items≥1` 断言；run-pages 新增 P-160/P-161，run-jade-user 新增 JU-102。离线全绿；**A 不跑 IDE**，`--simulator` 由 X 重冻后执行。
- **产出文件路径**：见 R2a-4 的 11 个改动文件绝对路径/字节/SHA256；本报告末尾追加段。
- **待确认**：①D1–D3 的**真实运行时两态证据**（17/18 图与 `D2_PROBE`）由 X 跑 `--simulator` 产出；②`showDaysLoading/showListLoading` 的“加载中”态为瞬态，A 侧以 P-160 单元正/负两态覆盖，未出运行截图；③真机、320/375/430、系统大字/读屏、键盘、真云、C 独立审查未采集。
- **下一步**：X 清编译缓存 → 重冻 runner（162101B）→ `--simulator` → 核 17/18 图“其余待确认”卡、D2_PROBE 正/负两态、P-160/P-161/JU-102 复跑；A 到此停止。

### R2a-2 命令与原始输出

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
  [PASS] privilege/boundary: PASS=40  FAIL=0  DEFECT=1  (total 41)
  [PASS] features: FEATURE PASS=25  FAIL=0  (total 25)
  [PASS] pages: PAGE PASS=157  FAIL=0  (total 157)   ← 新增 P-160/P-161，原 155 全保留
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=61  FAIL=0  DEFECT=0  (total 61)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=43  FAIL=0  (total 43)
  [PASS] round-13 session state: PAGE PASS=18  FAIL=0  (total 18)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=26  FAIL=0  UNKNOWN=0  (total 26)

pwsh selfcheck  EXIT=0  → 同上 / FAIL=0 WARN=1 / RESULT: offline checks passed
node run-pages.js  EXIT=0  → PAGE PASS=157  FAIL=0  (total 157)
node run-jade-user.js  EXIT=0  → JADE USER PASS=102 FAIL=0 (total 102)
node run-jade-foundation.js  EXIT=0  → JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-features.js  EXIT=0  → FEATURE PASS=25  FAIL=0  (total 25)
node run-ledger.js  EXIT=0  → FEATURE PASS=43  FAIL=0  (total 43)
node run-cases.js  EXIT=0  → PASS=40  FAIL=0  DEFECT=1  (total 41)（旧 DEFECT）
node run-jade-progress.js  EXIT=0  → JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
git diff --check  EXIT=0（仅 CRLF 提示，无空白错误）
旧色扫描（八面页面/组件/样式） #7EDA84/#C9DDFF/#EAF2FF = 0 命中
```

### R2a-3 D1–D3 改动与 D2 全表证据

**D1（硬缺陷）**：`pages/finance/summary/summary.wxml` 的 `wx:if="{{pendingRest.length}}"` → `wx:if="{{hasPendingRest}}"`；`summary.js` 的 `refreshPendingView()` 同一次 `setData` 写 `hasPendingRest: rows.length > 1`（`pendingRest` 数组本身仍供 `wx:for`）。runner 断言：财务/老板待确认页 `hasPendingRest=true`、`.jade-pending-card=2`、`.jade-pending-item≥1`；单条待确认负态 `hasPendingRest=false`、`cards=1`。

**D2（同族审计，全表）**：

| 位置 | 旧模板条件 | 新派生布尔（JS） | 正/负两态证据（X 跑 runner 产出） | 状态 |
| --- | --- | --- | --- | --- |
| `summary.wxml` 其余待确认卡 | `pendingRest.length` | `hasPendingRest` | 正：`D2_PROBE.pendingFinance={hasPendingRest:true,cards:2,restItems≥1}`；负：`pendingSingle={false,cards:1}` | 已改＋runner 断言 |
| `summary.wxml` 流水加载/空月 | `loading && days.length === 0` / `!loading && days.length === 0` | `showDaysLoading` / `showDaysEmpty`（`dayFlags()`） | 正（空月）：`ledgerEmpty={showDaysEmpty:true,emptyNodes≥1}`；负（有流水）：`ledgerPositive={false,rows≥1}`；加载态：P-160 `dayFlags(true,[])=true/false` | 已改＋runner 探针＋P-160 |
| `requests.wxml` 订单加载/空态 | `loading && list.length === 0` / `!loading && list.length === 0` | `showListLoading` / `showListEmpty`（`listFlags()`） | 正（空）：`ordersEmpty={showListEmpty:true,notes≥1}`；负（有单）：`ordersPositive={false,rows:3}`；加载态：P-160 `listFlags(true,[])=true/false` | 已改＋runner 探针＋P-160 |
| `detail.wxml` 内部备注提示 | `!req.remarks.length && !req.items.length` | `req.hasNotes`（`detailOf`） | 正（有备注）：`detailPositive={hasNotes:true,noteLines≥1}`；负（无备注）：`detailNegative={false,emptyLines≥1}` | 已改＋runner 探针＋P-160 |
| `ledger-detail.wxml` 修改记录卡 | `entry.logs.length` | `entry.hasLogs`（`loadDetail`） | 正：`logsPositive={hasLogs:true,folds≥1}`；负：`logsNegative={false,folds:0}` | 已改＋runner 探针＋P-160 |
| `complete-sheet.wxml` 收款方式 chips | `payOptions.length > 0` | 保留（**组件属性**，非页数据） | A03-R2 X 运行实证 chips 渲染；D1 定位也列明组件属性可用 | 保留＋JU-102 守 |

静态守卫：JU-102 断言 5 处页数据 `.length` 条件全清、派生布尔在 WXML/JS 在位、D3 结构在位、组件属性条件保留。

**D3（T2 对齐）**：`summary.wxml` 老板分支改 `jade-pending-actions` 一行两钮（`看订单` ghost＋`确认入账` 实心），`wx:elif="{{pendingLatest.canOpen}}"` 让财务“看订单”保持全宽；`styles/jade.wxss` 加 `.jade-pending-actions{display:flex;gap:12px}` 与子项 `flex:1 1 0`。权限与文案不变（admin 才渲染确认；真拦截仍在云函数）。runner 断言老板 `actions=1 / buttons=2`；财务页无确认按钮。

### R2a-4 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js` | 66127 | `5C9BA793924DBFDB1FBA2A8CF12971D4A741F3F1EBE6C7E536996F6C55FDC430` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 9520 | `F29EA7300EE002EB30B914985A97A37BDCB31028BC951AD499C211629E0393EA` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js` | 44178 | `95C0D2BBE440181ABC5E9591D740CDF27CB9236C20C89B38EABC1A908482EAD6` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml` | 6427 | `47BA17B70ED495B3DD7604DA5100FC81F355C406C4B65D2660629500E459726A` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.js` | 30331 | `3EF4AA799EB441D846B6AFEB3659E38D6FB1430DA44F1F9C103A9E04F60635DA` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.wxml` | 8101 | `E86C5376E527E18ECAD580FEDC4B7FBD7B123D42E4BBB42AEAC7EDF2FC416630` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.js` | 11960 | `C5E5BAE932E1D7B62CB13D084CDB7F38D985209F057B76B8D0C4EC8F99093E80` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.wxml` | 8087 | `106BA245076034911EC186EEA70DDF538D8C9FABCD2AB5BA45D6C7E397475A1C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 25522 | `4395A76DE5E5B6093DC63C7626C5C9AE1297A58FC9FA85ED44B02AC2BF773D36` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 388582 | `C308FD2C3455B3F3956116D706FA4561522E566C9E6D686069B843985FF08959` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 162101 | `4191050F0A256DFFD696C3E0F55B75E52A779ABF7C6D1EC4E7D37BCD586ABCC9` |

runner 新增/更新：`D2_PROBE` 正/负两态（空单、空月、无备注、无修改记录、单条待确认）、待确认 `cards/items` 断言、老板双按钮 `actions/buttons` 断言；原 11–20 图名与 `A03_R2_MAPPING` 保留，新增 21/22 图不变。

### R2a-5 前缀与自指

- 追加前文件：204045 字节 / SHA256 `A6FCFC01AC9FC3AE99404798CAB5D5E55C0294C4DB2C1D191D5535ACEBEAA40D`（A03-R2 交回版）。本轮为纯追加；追加后复算前 204045 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R2b 细节返修交回 · 文案/符号/金额格式/尺寸形态（A · 2026-10-05）

### R2b-1 四行交回（COORD-06）

- **做了什么**：①D1 待确认卡 `¥¥` 清零（`paidText/debtText` 改为不带 ¥ 的千分位值，模板单 ¥），并全仓扫描 `¥{{…}}` 组合；②D2 金额口径按 T2 逐处对齐：账面统计卡/日流水 = 千分位无 ¥（流水带 +/−）、待确认卡 = ¥＋千分位、完成并记账摘要 = ¥＋千分位、账目详情 hero = ¥＋千分位、订单欠款 = ¥＋千分位；③D3 订单搜索卡补「搜索门店或备注」标签（保留行为）；④D4 查实 `session.agentName()` 只对 user 角色放行（`utils/session-state.js:204`，白名单外），管理端两页改为页面级回退读同一条登录链的 `app.globalData.attribution.tenantName`，runner 夹具代理名由莆田改磊城并加 `AGENT_NAME_PROBE`；⑤D5 按 T2 780px(=390pt×2) 原图量取并逐项改尺寸（表见 R2b-3）。离线全绿；A 不跑 IDE。
- **产出文件路径**：见 R2b-4 的 9 个改动文件绝对路径/字节/SHA256；本报告末尾追加段。
- **待确认**：①`utils/session-state.js` 的 `agentName()` 角色门槛是共享实现缺陷；本轮未改该白名单外文件，只做页面级回退，X 若要求共享修复请另授权；②D5 量取为 780px 原图像素换算（2px=1pt，含 1px 级抗锯齿），改后值由 runner 运行时断言，最终以 X 复测为准；③真机、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清编译缓存 → 重冻 runner（168332B）→ `--simulator` → 17/18 图无 `¥¥`、金额/标签/代理名同屏对照 T2、D5 运行时测量逐项核对；A 到此停止。

### R2b-2 命令与原始输出

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
  [PASS] privilege/boundary: PASS=40  FAIL=0  DEFECT=1  (total 41)
  [PASS] features: FEATURE PASS=25  FAIL=0  (total 25)
  [PASS] pages: PAGE PASS=158  FAIL=0  (total 158)   ← 新增 P-162，原 155 + R2a P-160/161 全保留
  [PASS] services: PASS=11  FAIL=0  DEFECT=0  (total 11)
  [PASS] requests: PASS=61  FAIL=0  DEFECT=0  (total 61)
  [PASS] records: PASS=41  FAIL=0  DEFECT=0  (total 41)
  [PASS] round-13 ledger: FEATURE PASS=43  FAIL=0  (total 43)
  [PASS] round-13 session state: PAGE PASS=18  FAIL=0  (total 18)
  [PASS] probe retry: PASS=7  FAIL=0  DEFECT=0  (total 7)
  [PASS] config/cloud contracts: PASS=26  FAIL=0  UNKNOWN=0  (total 26)

pwsh selfcheck  EXIT=0  → FAIL=0 WARN=1 / RESULT: offline checks passed
node run-pages.js  EXIT=0  → PAGE PASS=158  FAIL=0  (total 158)
node run-jade-user.js  EXIT=0  → JADE USER PASS=102 FAIL=0 (total 102)
node run-jade-foundation.js  EXIT=0  → JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-features.js  EXIT=0  → FEATURE PASS=25  FAIL=0  (total 25)
node run-ledger.js  EXIT=0  → FEATURE PASS=43  FAIL=0  (total 43)
node run-cases.js  EXIT=0  → PASS=40  FAIL=0  DEFECT=1  (total 41)（旧 DEFECT）
node run-jade-progress.js  EXIT=0  → JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
git diff --check  EXIT=0（仅 CRLF 提示，无空白错误）
旧色扫描（八面页面/组件/样式） #7EDA84/#C9DDFF/#EAF2FF = 0 命中
```

### R2b-3 D1–D5 改动与 D5 逐项量取表

**D1（¥¥ 清零）**：`summary.wxml` 待确认卡的两处 `¥{{pendingLatest.paidText/debtText}}` 保留模板单 ¥，`summary.js` 的 `pendingRowOf` 改为 `groupMoney(amount/debt_amount)`（不带 ¥）。全仓 `¥{{…}}` 扫描结论：八面内 5 处组合全部为“模板单 ¥＋无符号字段”（待确认 2、账目 hero 1、订单欠款 1、完成摘要字段已自带 ¥ 且模板不补）；`pages/admin/user-detail` 的 `debtText/settledText/paidText` 走 `formatNumber`（无 ¥）→ 单 ¥正确；`ledger-stats` 走 `shortMoney` 且模板不补 ¥；无其他同类双符号。17/18 图与 DOM 断言：`¥960 / ¥240`。

**D2（金额口径）**：选取规则（写入报告，避免同一函数到处用）——
① 账面/账单统计卡、日流水、账目详情 hero、记一笔摘要：**千分位、不带 ¥**（流水再加 +/−；负号用 −）；
② 待确认卡、完成并记账摘要：**¥＋千分位**；
③ 订单页欠款：**¥＋千分位**；油量升数保持 `formatNumber`。
实现落点：`summary.js` 新增 `groupMoney()`（统计卡/流水/待确认/删除弹窗）、`ledger-detail.js` 新增 `groupMoney()`（hero）、`detail.js` 新增 `groupMoney()`（完成摘要）、`requests.js` 新增 `groupMoney()`（欠款）；`shortMoney`（会缩写成“万”）不再用于这些可见位点。

**D3（搜索标签）**：`requests.wxml` 搜索卡改「标签＋输入行」两层，标签文案 `搜索门店或备注`（`jade-orders-search-label`，13px/#5D7066），placeholder 仍为 `输入关键词`，搜索行为/参数不变。

**D4（代理名）**：根因 = `utils/session-state.js:204 agentName()` 以 `userReady()`（仅 user 角色）为门槛，管理端 staff/finance/admin 恒返回 `''`；该文件不在白名单，未改。页面级修复：`requests.js/summary.js` 新增 `agentNameOf()`——先取 `session.agentName()`，为空则读同一登录链 `getApp().globalData.attribution.tenantName`（登录/绑定写入口见 `pages/index/index.js`、`cloudfunctions/login`）。runner 夹具 `setRole` 代理名 莆田→磊城，并输出字段证据：`AGENT_NAME_PROBE={sessionBefore:'',fixture:'磊城',pageAfter:'磊城',roleLine:'磊城 · 财务'}`、账面 `AGENT_NAME_PROBE_LEDGER={agentName:'磊城',monthText:'…'}`；品牌行/角色副题/账面期间三处均可出对照图。

**D5（T2 量取 → 实现 → 改后；780px=390pt×2，2px=1pt）**：

| 项 | T2 量取值（pt） | 改前实现 | 改后 | 运行时复核钩子 |
| --- | --- | --- | --- | --- |
| 订单三统计卡高度 | 卡片白域 164px≈82（含 1px 抗锯齿，真值 80–82） | 76px（X 实运行） | `padding:15px 14px`＋label 19.5＋`margin-top:8px`＋value 24.7＝82.2 | runner `a03-ui05-orders` 断言 `.jade-stat` 高 82±2 |
| 统计卡数字字号 | 单字墨高 27px=13.5 → font≈19px | 22px | 19px | runner 断言 `.jade-stat__value` fontSize=19px |
| 搜索按钮 | 104×92px＝52×46，圆角≈12px | 48×48/12px | 52×46/12px | runner 断言 `.jade-orders-search-button` 52×46±1.5 |
| 搜索输入框 | 92–96px＝46–48，圆角 12 | 48 | 48（不改） | 记录 `.jade-main-input` 48 |
| 筛选 chips | 高 88px＝44；顶行内缩 11px→圆角为胶囊；2 字宽 112px＝56→左右各 14 | 44px/圆角10/内距16 | 44px/圆角999（胶囊）/内距14 | runner 断言 `.jade-chip` 高 44±1.5＋记录 borderRadius |
| 「最新待确认」标题 | 5 字宽 168px→16.8/字≈17px；墨高 32px；颜色 #203129 | 17px/600/#203129 | 不变（量取一致） | runner 断言 `.jade-section-title` 17px/600/rgb(32,49,41) |
| 详情操作两按钮 | ghost 305px＝152.5、primary 312px＝156（等宽 ±2%）；高 92px＝46；圆角≈30px＝15 | `flex:1 1 0` 但 min-content 可撑差异；高48/圆角12 | `flex:1 1 0;min-width:0`；高46/圆角15 | runner 断言两按钮宽差≤2、高 46±1.5 |
| 底栏图标 | T2 线性图标；现 PNG 实测为描边（active/inactive 墨占比同为 0.294，book-open/clipboard-list 目视线性），24×24 | 24×24 | 不变 | runner 断言底栏 image 24×24 |
| 底栏 label / marker | 14px / 14×3 | 14px / 14×3 | 不变 | runner 断言 label 14px、marker 14×3±1 |
| 卡片圆角 / 内距 / 分隔 | 统计卡圆角≈30px＝15（实现 16 保留）；面板/日卡 20；搜索/操作卡内距≈16–18；页面卡片左边距≈19–20；分隔 1px #D7E2DA | 面板内距16、main-work 16 | 面板内距18；main-work 20；圆角/分隔不变 | runner 记录 `.jade-day-card` borderRadius；X 逐面复核 |

runner 新增运行时测量：`.jade-stat__value`、`.jade-orders-search-label/button`、`.jade-ghost-btn`、`.jade-ledger-card__value`、`.jade-day-card`、`.jade-section-title`、底栏 label/marker/icon；`P-162` 离线钉金额/标签/代理名。

### R2b-4 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js` | 68211 | `D343A2D606D215DC052FAF61A6C5D956A229CF6F0215923F61CB3FBB2433A613` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 9508 | `DD471B6EE4467F7EC1D70B4604A2D5C21172BAADD7704EF808FDD300BFE52249` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js` | 45234 | `6183254C5697B9E3AD011714E349A0D47D71E3889A82D622508799B7CEA23404` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml` | 6639 | `9CE6C8C90A6D2053B1EE4CF573B6CD993B74292CD6A90D2780591B2E812530AC` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.js` | 30746 | `54F553D83C9ACE8BF9F426E958EA080C6CAD14803FFE1DA3823BEFE2AC092315` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.js` | 12354 | `DF3B95697830ACF74AFFAD9841571A32BF152E1C887BB53F01556F4FAD1E2FA4` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 25695 | `72A7B146900E476EEE5EBC346023488A9F8C75A3D80EB4BA0ED48271FFB40460` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 394908 | `40E81A6246CF3C260ADAEFB4D00CC53E1AA51242A81A6BA6B5C5E7128F52CBEA` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 168332 | `D434FE82A56CFEC6C6305C634F42E91FDD2C5C4FA0497B226AAD888AFE3966C6` |

### R2b-5 前缀与自指

- 追加前文件：212875 字节 / SHA256 `2A0F56EA40B79C35FE0C9E04B924E60223FF7E1B62A17002AA8BA5287A5DBFBD`（A03-R2a 交回版；其内部仍完整保留更早的 204045 字节 R2 前缀）。本轮为纯追加；追加后复算前 212875 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R2b-1 定向退修交回 · 搜索按钮宽度（A · 2026-10-05）

### R2b-1-1 四行交回（COORD-06）

- **做了什么**：按 X 复验回执 §6 的唯一退修项修完：删除 `styles/jade.wxss` 旧规则 `.jade--manage .jade-orders-search-button { flex-shrink:0; min-width:72px; margin:0; }`（该 `min-width:72px` 把新规则 `width:52px` 顶到 72）；新规则显式加 `min-width:0`，保持 `width:52px / height:46px / border-radius:12px`。其余 D1–D5 实现与 runner 断言均未动（runner 仍为 X 还原的 168332B/`d434fe82…`）。离线：selfcheck 双解释器 FAIL=0/WARN=1；`run-pages` 158/0；`run-jade-user` 102/0；foundation 54/0；`git diff --check`=0。运行时 `52×46` 由 X 用原版断言复跑确认。
- **产出文件路径**：`C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss`（25620B / `40D5ED64841C7CFA3FB9419762A1C6EDB720C1F59B0AB28382EC7025E726AB35`；R2b-4 表中该行 25695/`72A7B146…` 为交付时值，**以本段为准**）；本报告追加段。
- **待确认**：①搜索按钮 52×46 与 17/18 图由 X 复跑原版 runner 确认；②真机、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清 compile 缓存 → 用原版 runner（168332B/`d434fe82…`）复跑 → 确认 `.jade-orders-search-button=52×46` 且其余 D5 断言全过；A 到此停止。

### R2b-1-2 命令与原始输出

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js     EXIT=0  PAGE PASS=158  FAIL=0  (total 158)
node run-jade-user.js EXIT=0  JADE USER PASS=102 FAIL=0 (total 102)
node run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
git diff --check      EXIT=0（仅 CRLF 提示，无空白错误）
```

### R2b-1-3 改动（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 25620 | `40D5ED64841C7CFA3FB9419762A1C6EDB720C1F59B0AB28382EC7025E726AB35` |

### R2b-1-4 前缀与自指

- 追加前文件：223080 字节 / SHA256 `7E178F572AFEFB5E1BB77BFCE4FB396C5187FFD573F0EA34A5BDD496DCB8FFC3`（R2b 交回版；内部 212875/204045 两级前缀保持）。本轮为纯追加；追加后复算前 223080 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R3 真机返修交回 · 八面（A · 2026-10-05）

### R3-1 四行交回（COORD-06）

- **做了什么**：按 X 回执版任务书（`tasks/round-jade-02-a-r3.md`，13644B / `2AC187BEF1BD8B9903AEF02FD3E317A8C24042D5131466A1CB12D62DF82A439F`，含 §6）完成真机返修 10+1 项：①三统计卡压入墨绿（-17.5px）②订单条目硬角 0 ③删滚动折叠摘要条与 `statsCollapsed` 全部逻辑 ④chips 量取（保留的收支胶囊 44/15/13/10；订单圈排与账面类型胶囊两组退场，见 R3-3）⑤统计卡＝服务端筛选＋滚到列表全屏位、再点取消回“全部”且不滚动（staff「预约」卡静态）⑥金额色（收入 `#203129` / 支出 `#896142` / 欠款才红）＋金额与统计值不再折断 ⑦按压整条灰（删涟漪/抖动；移出取消、移回仍算、区外不触发）⑧单击进详情/触发（`activate`＋兼容别名 `dbltap` 同刻同 payload）⑨长按只触发一次且不再发 activate/dbltap ⑩五态状态块（`jade-state`，含 X 入库三图标）＋danger 确认层（`jade-dialog`）＋toast/loading（`jade-feedback`）。八面系统弹层清零（bottom-nav 仅 jade 分支走本地 jade toast、旧分支行为不变）。证据层：实现＋离线全绿（R3-2）；**模拟器视觉与预览码由 X 执行**，A 未跑；真机/大字/读屏/真云/C 审未采集。
- **产出文件路径**：R3-5 表（38 个文件，含 3 个新组件目录 14 件＋2 个 mixin）；本报告追加段。
- **待确认**：①**白名单外最小改动（1 个文件）**——`tools/local-test/run-session.js` 的 S-09/S-10 两条断言按 §6.3-4/§6.3-7 新口径更新（ID 保留；`statsCollapsed`、页面侧折叠阈值与 350ms 双击判据已随 R3 退场）。该文件不在 §3 白名单，但 §4 要求 selfcheck 全绿、§6.3-4 又要求折叠相关断言随新口径改，故按最小改动执行并在此声明：**请 X 追认或回退**（回退后 `run-session` 将 FAIL=2、selfcheck FAIL=1）。②`utils/config.js` 的 `collapseAtRpx/expandAtRpx/doubleTapMs/anchorAdjustMs` 成为未用键（本轮白名单只允许动 THEME 视觉区，未删；是否清理由 X 定）。③账面/完成页保留胶囊的间距：目标稿实测 14px@2x＝7pt、实现 `margin-right:8px`（差 1px，在既有 ≤1.5px 容差内，未改）。④真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清 compile 缓存 → 重冻 runner → `--simulator` 出图（含新增 `23-orders-stat-selected`、`24-ledger-filter-income`）逐项复验（重叠量/硬角/chips 量取表/账条颜色/单击与长按轨迹/状态样式）→ 出预览码交需求方真机；A 到此停止。

### R3-2 命令与原始输出（原始输出副本：`tmp/jade-a03-r3/*.txt`）

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js           EXIT=0  PAGE PASS=164  FAIL=0  (total 164)    （原 158 ID 全保留 ＋ P-163…P-168 新增）
node run-jade-user.js       EXIT=0  JADE USER PASS=106 FAIL=0 (total 106) （原 102 ＋ JU-103…JU-106 新增）
node run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-features.js        EXIT=0  FEATURE PASS=25  FAIL=0  (total 25)
node run-cases.js           EXIT=0  PASS=40  FAIL=0  DEFECT=1  (total 41)（DEFECT 为既有待拍板项）
node run-ledger.js          EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-session.js         EXIT=0  PAGE PASS=18  FAIL=0  (total 18)
node run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-consistency.js     EXIT=0  PASS=26  FAIL=0  UNKNOWN=0  (total 26)
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

新增/改造用例：run-pages 新增 `P-163`（统计卡筛选＋滚动目标＋再点取消不滚动）、`P-164`（jade-state 五态原句＋两张新图标字节/hash）、`P-165`（danger 三预设原句＋openDialog 收口）、`P-166`（八面无 `wx.show*` 静态扫描＋四页接线/组件注册）、`P-167`（jade.wxss 量值与 THEME 金额色）、`P-168`（五态在各面接线）；`P-25/P-28/P-34/P-65/P-68/P-71/P-76/P-85/P-86/P-90/P-99/P-106/P-109/P-114/P-121/P-123/P-125/P-126/P-128/P-146/P-147/P-149` 断言按新口径改写（ID 全保留）。run-jade-user 新增 `JU-103…JU-106`（chips 退场/折叠退场、三组件与图标、手势契约、量值与令牌），A03-R2 模拟器段同步 R3 断言（重叠 -17.5px、硬角 0px、单卡选中底色 `rgb(45,106,85)`、账条 `rgb(32,49,41)`/`rgb(137,97,66)`、单击进详情、记一笔胶囊 44/15/10）并新增两张截图名（在 A03 段 `11…22` 之后：`23-orders-stat-selected`、`24-ledger-filter-income`）。

### R3-3 第 4 项量取表（目标稿量取值→实现值→改后值）

量取源：T2 目标稿 `tmp/pdfs/jade-acceptance-t2-model/31-finance-ledger-add.png`（记一笔，UI-21）与 `22-staff-complete.png`（完成并记账）；780px＝390pt×2，工具 `tmp/jade-a03-r2/{measure,bbox,crop}.ps1`；裁剪证据 `tmp/jade-a03-r3-chips31b.png`、`tmp/jade-a03-r3-chips22.png`。

| 项目 | 目标稿量取值（实测） | 原实现值 | 改后值 |
| --- | --- | --- | --- |
| 收支/收款胶囊高 | 88px@2x＝**44pt**（bbox y488..575 / y1192..1279 两页一致） | `min-height:44px` | 44px（不变） |
| 胶囊圆角 | 20px@2x＝**10pt**（左缘内缩拟合 r＝20px：dy1→14px、dy4→8px、dy8→4px） | `border-radius:999px` | **10px** |
| 胶囊字号 | **15px**（盒模型：2 字胶囊宽 56pt＝2×15＋2×13） | 14px | **15px** |
| 胶囊内距（左右） | **13px**（同上盒模型；字形墨迹含 ~1.5px 字面边距，实测左内距 16.5pt） | `padding:0 14px` | **`padding:0 13px`** |
| 胶囊行高/换行 | 单行；line-height 1.5 | line-height 1.5 | 不变 |
| 胶囊间距 | 14px@2x＝**7pt** | `margin-right:8px` | 8px（差 1px，未改——见待确认③） |
| 所在位置 | 表单卡内、小节标题下第一行（记一笔「收支与金额」；完成页「收款方式」） | 同 | 同（结构未动） |
| 订单圈排（退场组） | T2 05/08/10 **无 chips 行** | 3/5 格 chips 行（44px） | **整组退场**（筛选收进三统计卡） |
| 账面类型胶囊（退场组） | T2 07/09 **无筛选链** | 13px「筛选」文字链＋弹层 chips | **整条退场**（收入/支出卡承担） |

### R3-4 第 10 项状态清单（目标稿↔实现位置↔实现截图）

| 状态 | 目标稿（atlas `states` L2022-2023 / T2 同页） | 实现位置（文件/类名） | 实现截图 |
| --- | --- | --- | --- |
| ① 空白 | 还没有订单 / 有新的补油申报时，会显示在这里。/「刷新」 | `components/jade-state/jade-state.js` DEFAULTS.empty＋`jade-state__icon/clipboard-list.png`；订单面 `pages/staff/requests/requests.wxml` `state="empty"`（标题跟圈走 B17-8） | X 出图 |
| ② 加载 | 骨架条×3＋正在读取订单… | DEFAULTS.loading（`.jade-state__skeleton-bar`×3）；订单/详情「正在读取订单…」、账面「正在读取流水…」、待确认「正在读取待确认…」、账目「正在读取账目…」 | X 出图 |
| ③ 失败 | 断网图标＋暂时没能加载＋已填写的内容仍保留，请检查网络后重试。/「重新加载」 | DEFAULTS.error（`state-wifi-off.png` 1911B/`CC5C60AA…`）；四页 `state="error"`＋`bind:action`→重载 | X 出图 |
| ④ 无权限 | 盾牌图标＋当前身份无法查看＋请联系管理员核实权限。/「回到我的页面」 | DEFAULTS.forbidden（`state-shield-check.png` 2069B/`A162258E…`）；四页 `state="forbidden"`，「回到我的页面」＝`utils/nav.landingUrl(角色)` | X 出图 |
| ⑤ 欠款限制 | 暂不能提交新申报＋当前欠款已触发申报限制。请联系管理员核实；本页不提供在线还款。＋已填写的内容仍保留 | DEFAULTS.debt（组件内置变体；P-164 钉原句） | **本包不接线**（用户申报页不在白名单；第 3 轮接）→ 无截图 |
| danger 确认层 | 白卡＋红警示块＋「先不操作」＋红色确认键；三预设原句（全角？） | `components/jade-dialog/*`＋`dialog-mixin.dangerPreset`；订单长按终止（对象行＝客户名 · 当前状态）接线于 requests；详情终止接线于 detail | X 出图（建议补 `25-danger-terminate`） |
| 停用 / 注销预设 | 确认停用账号？/确认注销用户？（原句） | `dangerPreset('disable'/'delete')` 内置；**本包不接线**（用户管理/客户页第 3 轮复用） | 无 |
| toast / loading | — | `components/jade-feedback/*`＋`feedback-mixin`（`jadeToast/jadeLoading/jadeLoadingHide/withJadeLoading`）；`components/bottom-nav` jade 分支本地 toast | X 出图 |

五态接线面：订单列表（requests）·账面流水与待确认（summary）·详情/编辑/完成（detail，同路由三态）·账目详情与记一笔（ledger-detail）。

### R3-5 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-state/jade-state.js` | 3304 | `832F70DDFC604A0652B9A1BEB84EDE617513F067B9A63B7262056C681678D68A` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-state/jade-state.json` | 49 | `035503C1A56D8B4B9227CE8BB9145FBD1EF8EC7DCE59E55F9D5D55FB5EB7D566` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-state/jade-state.wxml` | 1966 | `E85DE6DF359FBA698E382D25238880FA58F7373A38A5A1A8A2591E9B6FA9E12C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-state/jade-state.wxss` | 2230 | `BF4A3308AAA8CC98C5A8FF8278BFE8E34D181CA1774F21505A39CF29171517C4` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-dialog/jade-dialog.js` | 1532 | `A0D704E5AAEBE62EE321D1011DD8714649C1A611C12F779DCB9CBFC21767CF85` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-dialog/jade-dialog.json` | 49 | `035503C1A56D8B4B9227CE8BB9145FBD1EF8EC7DCE59E55F9D5D55FB5EB7D566` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-dialog/jade-dialog.wxml` | 1629 | `67F3EF26F4D56524C1F12573A70F539C5435C34577C39DF2D5CEC14B96005951` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-dialog/jade-dialog.wxss` | 2377 | `73E1EC0F4A59114073254BFF303DC4DBFF00638CFA4E1C2246B97BBC7A7C2741` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-feedback/jade-feedback.js` | 1020 | `E5B8B150D6E12C5ACA23A2FF1DDD5BAB81C02B3DA43A8891F686C53E85E7202E` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-feedback/jade-feedback.json` | 49 | `035503C1A56D8B4B9227CE8BB9145FBD1EF8EC7DCE59E55F9D5D55FB5EB7D566` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-feedback/jade-feedback.wxml` | 977 | `0F2B6577B357BE8135CDFDEDC96587814DF70823489EAE8BC525355E68421E20` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-feedback/jade-feedback.wxss` | 1547 | `9513230AEBEA0F74CF6BB201522FF4671D44ABAC96F73898B258AA3F3553D9A5` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-feedback/feedback-mixin.js` | 3440 | `D0E6EF42F851B3D9F47ECA533BE622C4C6DA5C4CE555365CD9AE50066DC7984C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-feedback/dialog-mixin.js` | 4705 | `F00D7D7136334B9DF3D2A9124118A1DB8F1B63AE70DAA72B5644320C852B70DB` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/tap-feedback/tap-feedback.js` | 5100 | `FA1A5F4E20E3295EF06D640B4EB5E33E0CEEE778E802FB881D0B9786BBACF88A` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/tap-feedback/tap-feedback.json` | 49 | `035503C1A56D8B4B9227CE8BB9145FBD1EF8EC7DCE59E55F9D5D55FB5EB7D566` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/tap-feedback/tap-feedback.wxml` | 867 | `4A3B6DC7079CE694F7BD41877DFD2566EF79CDC82493A19EBB63F34760BE0532` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/tap-feedback/tap-feedback.wxss` | 458 | `FFD9DDD83030216B1E0C2FA2BD473B7B24C6AE332A6F80E9D9546EAB0B8EDABB` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js` | 7858 | `A1292C52D9DA28DAEB44A99E24A3E846B39D6351BE60816F89129324F9A9016A` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.json` | 115 | `6F7978C74D1DFE81E1F9A3818C15D317D48EF2CF3F6DAEA291AE9224F59933CE` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml` | 1456 | `80DE24D4941F0E5EC21722215BDA7C1186393485625289944E6CD85FC4D57147` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js` | 48682 | `575AEDD65182D6282CAC18178BEE6348994E957832E77A45C2BA110EF93C3582` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.json` | 471 | `CACC5FF698284B406A3B5F0E2B363DCFE543AC1E1DE397F555A2B9AFA88A2088` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml` | 7779 | `51ABBE36F97819DCACF7126CF88A16FFC5229C46AF14ACF325F30974469A70D9` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.js` | 31577 | `914E4E5A1CA94EA4412415AA61E96A84399E19E1CB9620530CA184601ED18F61` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.json` | 428 | `A6530D686DCED388753AA158A29601D7453361FE56A3BD4A8A8B2E47F7845F22` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/detail.wxml` | 9387 | `B23DDC6BEEF11888C3030A73C9B351FDDEE9DB7F8304F389134D44EA5D1C38B8` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js` | 66411 | `90BCA597429BE314E75BDB95BB4C667AE43969B22A528B3DCDE42D4178DFEC8D` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.json` | 527 | `F894FBA279633BD338B3D9FF1465D6E7CF2BA68547CAD7EB1B9362EB44CB033C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 11067 | `791819DD8079AFD130947702DA1889ADC65C77A60335D58B139D9C4EC8B31BD5` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.js` | 13198 | `FDABB4EFDE6C99BA92E46A038B967BDDCF1B10182A70AE9152D52739114970AA` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.json` | 361 | `EF849CCE1AB114670B1E59E2D6D7A2F201125EFA81FFF0B333C63C6FD275103D` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-detail/ledger-detail.wxml` | 9294 | `DB0E961146D0E92ED25E32464D4FA6EFBB96737CDD515AC1FA90F2DC740EF0BF` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 26417 | `6FA6288D8B7A540907D643F6601928799E023A0D3706A7D1C461665EAC90C845` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/utils/config.js` | 25432 | `81DE26137AA0CD638614F3DDD265E8615D580195E4917BB11CD887B5240B7BBE` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 419765 | `6B772C4CC9418C9CB4700767146F9DACB42E81BE1AA616CA917D31A8FB89DA11` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 179850 | `C6EB8E48452DF91CF497C102E482856602FD12606CB0006CBBCBCE8D9A814B06` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js` | 9429 | `E6C71B9F42BFA4541403813C82CEEC69D4F9BA25EDCB11802CBFE25CB1339A2F` |

（`run-session.js` 为待确认①中的白名单外最小改动文件；X 若回退到 HEAD 版本，其余 37 个文件的字节/hash 不受影响。）

### R3-6 前缀与自指

- 追加前文件：225656 字节 / SHA256 `2DD3B4D9A08A4A9A1F0F4C0059AD625169496206DAECF070083A2AAE1B6E4024`（R2b-1 交回版）。本轮为纯追加；追加后复算前 225656 字节 SHA256 仍为该值（复算命令与结果见 `tmp/jade-a03-r3/prefix-check.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R3-R1 定向退修交回 · jade-state 三态图标（A · 2026-10-06）

### R3R1-1 四行交回（COORD-06）

- **做了什么**：按 X 回执（任务书 §11，选 (a)）只改 `components/jade-state/jade-state.wxml`：删 `<slot name="icon">` 包装、直渲 `<image class="jade-state__icon-img" src="{{view.icon}}" mode="aspectFit" aria-hidden="{{true}}" />`，头部注释同步改「换图标＝页面传 `icon` 属性」并记下根因（本运行时会话下命名 slot 的兜底内容不渲染，实图 25/27/28 只剩空白青瓷块）。`.js / .wxss / .json` 逐字节未动。守卫：`run-jade-user.js` 在既有三场景（`emptyOrders`/图 25、`27-orders-error`、`28-orders-forbidden`）各断言 `.jade-state__icon-img` 存在、30×30（±0.5）、`src` 分别为 `/images/jade/active/clipboard-list.png`、`state-wifi-off.png`、`state-shield-check.png`，原始值带进 `d2.r3States.icons`；`run-pages.js` 新增 `P-169` 静态守卫（无 `<slot`、含裸 image 行、未开 `multipleSlots`、三路径在、类有样式），原 ID 全保留、只增不减。离线：selfcheck 双解释器 FAIL=0/WARN=1；`run-pages` 165/0（原 164＋P-169）；`run-jade-user` 离线 106/0；`git diff --check`=0。**模拟器视觉由 X 重跑**，A 未跑（本单不新出图，25/27/28 三张由 X 复出）。
- **产出文件路径**：见 R3R1-3 表（3 个源码/测试文件＋本报告追加段）。
- **待确认**：①三态重出图（25/27/28 可见对应图标、30×30）由 X 清缓存重跑 `--simulator` 确认；②真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 重跑 `--simulator`（预期 30 图/0 失败/清理三事实全绿）→ 出预览码交需求方真机；A 到此停止，不继续下一包。

### R3R1-2 命令与原始输出（原始输出副本：`tmp/jade-a03-r3/*-r3r1.txt`）

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js           EXIT=0  PAGE PASS=165  FAIL=0  (total 165)    （原 164 ID 全保留 ＋ P-169）
node run-jade-user.js       EXIT=0  JADE USER PASS=106 FAIL=0 (total 106) （离线段；模拟器段由 X 跑）
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

根因与修法（A 只读复现＋X 独立复算）：全仓仅两处 `<slot>`——`tap-feedback.wxml:16` 匿名（渲染正常）、`jade-state.wxml:28` 命名（唯一失败点），且全仓无任何 `multipleSlots` 声明；实图 `27-orders-error.png` 复看为空白青瓷块（文案/按钮正常）。修后 `components/jade-state` 目录已无 `<slot` 命中（`rg "<slot"` 返回 1）。

### R3R1-3 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/jade-state/jade-state.wxml` | 2167 | `C2AEA4FCEC0EBE3AEECCCC56A9BE640A17B977742227D35EF3FE4269F6328FB8` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 421128 | `31FA7F34295538FC3E987094A3F8C908598F872A333A1EA19B062575632D0858` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 186715 | `B4FBC47217CFDF13FE3F07764DC88CC5E8551F02FA3E9BCFF2E63EEC8052FDE0` |

（`jade-state.js` 3304B/`832F70DDFC604A0652B9A1BEB84EDE617513F067B9A63B7262056C681678D68A`、`jade-state.wxss` 2230B/`BF4A3308AAA8CC98C5A8FF8278BFE8E34D181CA1774F21505A39CF29171517C4`、`jade-state.json` 49B/`035503C1A56D8B4B9227CE8BB9145FBD1EF8EC7DCE59E55F9D5D55FB5EB7D566` 逐字节未动，供 X 对照。）

### R3R1-4 前缀与自指

- 追加前文件：241776 字节 / SHA256 `370B57FFC19EA11DC06D29BECBE20B0E256E8ACD54E396F48BB778C56344CDE7`（R3 交回版）。本轮为纯追加；追加后复算前 241776 字节 SHA256 仍为该值（复算记录见 `tmp/jade-a03-r3/prefix-check-r3r1.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R4 真机复看第二批交回 · D1–D7（A · 2026-10-06）

### R4-1 四行交回（COORD-06）

- **做了什么**：按 X 回执版任务书（`tasks/round-jade-02-a-r4.md` 11384B / `995D9F623AEE5CCCF0A4CDDA745FC0683A61F362B42B290C085CC6C38B293D69`，§11 含 D1 全站 700 裁定、白名单增补 foundation、新增 D7）完成 7 项：**D1** `.jade .jade-main-title` 600→700（全站含用户侧；字号 27/23/24/27 不变。`run-jade-foundation` JF-50 与 `run-jade-user` 三处断言（JU-95／订单／账面）同步 700，`.jade-section-title` 17/600 不动；无 `-webkit-text-stroke`）。**D2** `summary.wxss` 的 `.ledger-stats` 加 `margin-top:-17.5px`（hero `padding-bottom:34px` 在位，与订单页同口径）。**D3** 账单分支把 hero＋三卡搬进 `<scroll-view class="ledger-stream">`（紧随 pull-ball），新增 `.ledger-stream-body` 内层承载 12rpx 内距、`.ledger-stream` 改 `padding:0 0 20rpx`、删失效的 `.ledger-page > .jade-main-hero`；待确认分支原位不动；月跟随/锚定/预取/下拉球/返回恢复机制与语义未改，**不新增吸顶月份条**（按回执裁定）。**D4** `onPickCircle` 改 `await this.loadList()` 后再滚、`cardScrollPending` 期间跳过 `session.restorePageScroll`、先置 `this.pageScrollTop=target`、`wx.pageScrollTo({duration:200})`、取消筛选不滚。**D5** `summary.json` 删 `initialRenderingCache`；`restoreStreamScroll()` 改单次写（锚定侧 `applyStreamTop` 的“−1/+1”技巧保留）；另两处 `initialRenderingCache`（ledger-stats/admin-users）按回执保留为观察项。**D6** `.jade.jade--manage .jade-main-eyebrow`／`.jade-main-sub` 加 `font-size:13px;font-weight:400`（`.fs-32` 保留由更具体规则覆盖；用户侧 14px 不动；色仍 `#C3D6CA`）。**D7** `.jade .jade-latest-actions .jade-main-link { text-align: right }`（用户「加油」页「查看进度 ›」右缘对齐卡片 18px 右内距；用户页文件未改）。证据层：实现＋离线全绿（R4-2）；**模拟器出图与预览码由 X 执行**，A 未跑；真机/大字/读屏/真云/C 审未采集。
- **产出文件路径**：R4-4 表（9 个文件）；本报告追加段。
- **待确认**：①改后实图（账单页滚动后／切回前后／点卡前后＋用户页「查看进度」）由 X 重跑 `--simulator` 出；②`ledger-stats.json`／`admin/users.json` 的 `initialRenderingCache` 留观察项；③D3 后“上拉加载更新月份”的触发点变为滚到真正内容顶（hero 完全可见），与订单页下拉语义一致——真机如觉别扭请提新包；④升级后首次进入账单页的恢复位置比旧版少约一个 hero 高（一次性，未写迁移）；⑤真机（需求方复看）、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清 compile 缓存 → `--simulator` 复验（含新增 `30-ledger-scrolled`、`31-user-fuel-link` 与 D2/D3/D4/D5/D6 探针数值）→ 出预览码交需求方；A 到此停止，不接下一包。

### R4-2 命令与原始输出（原始输出副本：`tmp/jade-a03-r4/*.txt`）

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js           EXIT=0  PAGE PASS=171  FAIL=0  (total 171)    （R3 的 164 ＋ P-169 ＋ R4 的 P-170…P-175）
node run-jade-user.js       EXIT=0  JADE USER PASS=107 FAIL=0 (total 107) （R3 的 106 ＋ JU-107；模拟器探针由 X 跑）
node run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)（JF-50 同步 700）
node run-session.js         EXIT=0  PAGE PASS=18  FAIL=0  (total 18)
node run-ledger.js          EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-features.js        EXIT=0  FEATURE PASS=25  FAIL=0  (total 25)
node run-cases.js           EXIT=0  PASS=40  FAIL=0  DEFECT=1  (total 41)
node run-consistency.js     EXIT=0  PASS=26  FAIL=0  UNKNOWN=0  (total 26)
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

断言改造（原 ID 只增不减）：`run-pages` P-163 改为「最后一条 pageScrollTo＝目标位、`duration=200`、只调 1 次、`pageScrollTop` 同步」，新增 P-170（D1 全站 700）／P-171（D2 负边距）／P-172（D3 hero＋三卡在滚动区、`.ledger-stream-body`、旧规则已删）／P-173（D4 await＋pending 跳过 restore＋200ms）／P-174（D5 去静态缓存＋单次恢复＋锚定技巧保留）／P-175（D6 13/400＋D7 右对齐）；`run-jade-user` 同步三处 600→700（JU-95／1604／1735）、新增 JU-107（R4 静态总守卫）与模拟器探针（D2 `.ledger-stats` marginTop、D3 `applyStreamTop(260)` 后 hero 上移≥200px 并出图 `30-ledger-scrolled`、D4 600ms/1200ms 均 >200 且不回弹、D5 重新进入后首帧/+300ms hero 与三卡 Δ≤1px、D6 八面 hero 小字 13/400、D7 右缘 Δ≤2px 并出图 `31-user-fuel-link`）；`run-jade-foundation` JF-50 600→700。

### R4-3 量取表（目标稿量取值 → 改前值 → 改后值）

| 项 | 目标稿/标准 | 改前（R3 冻结 `2a0300d`） | 改后 |
| --- | --- | --- | --- |
| D1 hero 大标题字重 | ART-03 页标题行 700（X 2026-10-06 同步；真机部分 Android/微信字体无 Semibold 字面，600 渲染偏细：目标墨迹 196.2‰ vs 189.7‰） | `.jade .jade-main-title` = 600 | **700**（字号 27/23/24/27 不变；未用描边） |
| D6 hero 小字 | 13px/400/`#C3D6CA`（T2 01/05/07/09/20/31 同款） | `fs-32`＝32rpx≈16.6px | **13px/400**（`.jade--manage` 域八面；色不变） |
| D2 三卡压入量 | ≥17.5px（T2 35px@2x＝17.5pt，与订单页同法） | `.ledger-stats` 无负边距（0） | **`margin-top:-17.5px`**（hero padding-bottom 34px 在位） |
| D7「查看进度 ›」右缘 | 与卡片右内距对齐（≤2px；T2 `01-user-fuel`） | `text-align:left`（文字停在 184×48 盒左侧，距右内距≈80px） | **`text-align:right`**（右缘对齐卡片 18px 右内距） |

改前/改后截图：改前＝X 在 R3 冻结候选（`2a0300d`）出的 30 图＋需求方真机截图；改后＝本包已把 `30-ledger-scrolled`（账单页滚动后）与 `31-user-fuel-link`（用户页「查看进度」）写进 runner，由 X 重跑 `--simulator` 出图；A 未跑模拟器，如实标注。

### R4-4 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 27434 | `3CDD23CB0EBA50B1C05A48E5980F99CFFA95803789CA0FF4B8372C71378B8C90` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxss` | 16414 | `80C2B9F39FCBB776284C9475D38A11EF692F7870B3A2E761451F5CBB64D97719` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 11919 | `852DF7BBA9B8317B1D47ABE525A8180ADEF5EDF3C055043CBDECBA7365DF83CC` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.json` | 490 | `8E99C8CFCAC074161E7C2231A99F9695019CF8437BC40F33BF8F2C719922938D` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js` | 66548 | `E9900868A1BD8E6C9FECBFD5F1BF2543BA3CA98BC104D875D77AABED8408F4DD` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js` | 49322 | `7E4638EB593D91A5A54E13E289FB56E9BA556BF334CE207222EF6631B0A65E63` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 429014 | `3983CC377156523DBA90162388E91C74A236825BC673006C41859094BDEDDB71` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 194797 | `38F7857D9CE75D081227A597F8218206C1822B38EA24122019DBA3781833687F` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js` | 32572 | `C883C456C1A5F4C93A70F6C9506D77E4306DC81775E702405E76FBA23B3521A7` |

（`pages/staff/requests/detail.*` 与 `pages/finance/ledger-detail/*` 在本轮白名单内但**未改动**；`utils/config.js` 未改动。）

### R4-5 前缀与自指

- 追加前文件：245945 字节 / SHA256 `6BE1BC61BBCB4B0F9DC51E16B76AB73C3E54D69F75213A5CB6883048439B816B`（R3-R1 交回版）。本轮为纯追加；追加后复算前 245945 字节 SHA256 仍为该值（复算记录见 `tmp/jade-a03-r4/prefix-check.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R5 交回 · 账面整页滚动＋页面级下拉刷新（A · 2026-10-06）

### R5-1 四行交回（COORD-06）

- **做了什么**：按 X 回执版任务书（16685B / `EB0708BF61D8CBD17C98C2377A1C07D7169BE7AE67D5AC7EF7D95CF81D55333B`，§11 四条钉）把账面/账单默认视图迁移为**整页滚动＋页面级下拉刷新**：`summary.wxml` 的 `<scroll-view class="ledger-stream" …>` → `<view class="ledger-stream" data-part="ledger-stream">`，`refresher-*`/`bindscroll*`/自绘 `<pull-ball>`（「已刷新」）全链路退场，内部顺序不变（hero → `.ledger-stats` → `.ledger-stream-body` → safe-end），`pendingView` 分支 WXML 一字不动；`summary.wxss` 删 `page{height:100%;overflow:hidden}`（改 `page{background:#F1F5F2}`）、`.ledger-page` 改 `position:relative;min-height:100vh;box-sizing:border-box`、`.ledger-stream` 去 `flex/overflow/min-height` 只留 `padding:0 0 20rpx`、删失效的 `.ledger-page > bottom-nav`；`summary.json` 加 `enablePullDownRefresh:true`＋去 `pull-ball` 注册；`summary.js` 删 `ledgerPageStyle`（**`utils/navbar` import 与 `navbar.metrics()` 保留**，供 `navH`）、删 `refreshTriggered/refreshStatus/onRefreshStatus`、新增 `async onPullDownRefresh()`（finally 恰一次 `wx.stopPullDownRefresh`，含失败路径；`onPullRefresh` 保留为内部实现）、`onStreamScroll→onPageScroll`（H＝窗口高；`fromBottom = streamTopDoc+streamContentHeight−S−H`；距底 1 屏预取；距底 ≤50px 翻页/追加带闩锁；≤2px 到顶 prepend；表头喂页面滚动量）、`measureStream` 删除（内容方框＋文档偏移在 `applyMonthOffsets` 每次渲染后**只缓存一次**，`onPageScroll` 不查 selectorQuery）、`applyMonthOffsets` 换算 `sep.top + S − navH`（X 验算口径）、`captureAnchor` 可见带改窗口带（`navH…windowHeight`）、`applyStreamTop→wx.pageScrollTo({duration:0})`、`restoreStreamScroll`→单次 `wx.pageScrollTo`（R4-D5 口径不回退）、回顶/重置路径（`changeMonth`、`onPullRefresh` 重置分支）**同时清零 `data.streamScrollTop` 与 `currentStreamTop`**；本地常量 50/2/100px（不动 `utils/config.js`、不新增文件）。证据层：实现＋离线全绿（R5-2）；**模拟器出图与预览码由 X 执行**，A 未跑；真机/大字/读屏/真云/C 审未采集。
- **产出文件路径**：R5-4 表（7 个文件）；本报告追加段。
- **待确认**：①`--simulator` 复验（账面首屏／滚动后／切回前后＋原生下拉指示器观感）由 X 执行，**原生指示器只以真机为准**；②`pages/finance/ledger-stats`（年度统计）仍用内嵌 scroll-view＋pull-ball，按任务书本轮不动（X 已登记观察项）；③待确认小页随容器规则变为整页可滚（正向差异，X 复验出图核对首屏不回退）；④新 H＝windowHeight 使预取比旧内嵌口径略提前（X 已裁定可接受）；⑤真机（需求方）、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清 compile 缓存 → `--simulator` 出图（账面首屏/滚动后/切回前后）逐项复核 → 出预览码交需求方；A 到此停止，不接下一包。

### R5-2 命令与原始输出（原始输出副本：`tmp/jade-a03-r5/*.txt`）

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js           EXIT=0  PAGE PASS=174  FAIL=0  (total 174)    （R4 的 171 ＋ R5 的 P-176/177/178）
node run-jade-user.js       EXIT=0  JADE USER PASS=107 FAIL=0 (total 107) （JU-107 改按 R5 结构；模拟器探针由 X 跑）
node run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-session.js         EXIT=0  PAGE PASS=18  FAIL=0  (total 18)      （S-09 改按整页滚动口径）
node run-ledger.js          EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-features.js        EXIT=0  FEATURE PASS=25  FAIL=0  (total 25)
node run-cases.js           EXIT=0  PASS=40  FAIL=0  DEFECT=1  (total 41)
node run-consistency.js     EXIT=0  PASS=26  FAIL=0  UNKNOWN=0  (total 26)
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

既有断言改造（原 ID 只增不减）：P-90／P-100／P-109／P-111／P-119／P-121／P-147 的滚动/刷新载体改「`wx.pageScrollTo` 桩＋`onPageScroll` 喂事件」（断言语义不动；P-111 的 query 数 3→2 因 scrollOffset 查询退场）；P-147 改断 `enablePullDownRefresh`／无 `refresher-*`／无 `pull-ball`／`stopPullDownRefresh` 恰 1 次／回顶清零；P-172 改断普通 view 挂点＋无内嵌滚动；P-174 改断恢复单次 `wx.pageScrollTo`；JU-107 同步改按 R5；S-09 改断普通 view 挂点。新增 **P-176**（退场清单静态）、**P-177**（刷新语义：补更新的月份／失败也恰一次 stop／重置回顶清零）、**P-178**（到顶正反例：`streamMoved=true` 触发 prepend、未滚动过不触发）。

### R5-3 迁移对照表（旧锚点 → 新锚点，七项）

| 项 | 旧锚点（改前） | 新锚点（改后） |
| --- | --- | --- |
| 滚动 | `<scroll-view class="ledger-stream" bindscroll="onStreamScroll">`＋固定高容器（`page{height:100%;overflow:hidden}`＋`.ledger-page` 注入高） | `<view class="ledger-stream" data-part="ledger-stream">`＋`page{background}`／`.ledger-page{min-height:100vh}`＋页面级 `onPageScroll(e)` |
| 刷新 | `refresher-enabled`／`bind:refresherrefresh="onPullRefresh"`／`<pull-ball slot="refresher" status>`／`refreshTriggered·refreshStatus`／「已刷新」 | `summary.json enablePullDownRefresh:true`＋`async onPullDownRefresh()`（finally 恰一次 `wx.stopPullDownRefresh`）；usingComponents 去 `pull-ball`；`onPullRefresh` 保留为内部主体 |
| 预取 | `onStreamScroll`：`fromBottom = scrollHeight − top − streamHeight`（内嵌可视高）；`≤H` → `prefetchStreamTail()` | `onPageScroll`：`fromBottom = streamTopDoc + streamContentHeight − S − windowHeight`；`≤H` → `prefetchStreamTail()`（内容总高/文档偏移**缓存**，不每帧查询） |
| 到底 | `bindscrolltolower="onStreamEnd"`（平台默认阈值） | `onPageScroll`：`fromBottom ≤ PAGE_BOTTOM_THRESHOLD_PX(50)` → `onStreamEnd()`；`>PAGE_BOTTOM_REARM_PX(100)` 重新武装（本地常量） |
| 到顶 | `bindscrolltoupper="onStreamTop"` | `onPageScroll`：`S ≤ PAGE_TOP_THRESHOLD_PX(2)` 且 `streamMoved` 且头部月<当前月 → `onStreamTop()` |
| 锚定 | `applyStreamTop`＝setData `streamScrollTop` 两次（先 −1 再 +1）；`captureAnchor` 可见带＝`.ledger-stream` 方框；`measureMonthOffsets` 用容器 `scrollOffset` | `applyStreamTop`＝`wx.pageScrollTo({scrollTop,duration:0})`（单次）；可见带＝窗口带（`navH…windowHeight`）；`offsets[m] = sep.top + S − navH`（`headerMonthFor(S)` 判定不变） |
| 恢复 | `restoreStreamScroll`＝两次 setData（−1/+1）；会话字段 `streamScrollTop` | `restoreStreamScroll`＝单次 `wx.pageScrollTo`（nextTick 落地）；会话字段名不变（值＝页面滚动偏移）；回顶/重置（`changeMonth`、刷新重置）同时清零 `data.streamScrollTop` 与 `currentStreamTop` |

### R5-4 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.js` | 70219 | `DEF8425F8E55F01BEDAE7465FCAB0F65CE416522242ED11A9FC07DDD739521C5` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 11651 | `F5BE93D3F500C98992DA06E52A036E0C6E2377804D6D41BE6CA3F5D5641890E4` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxss` | 16459 | `B1ED4D4CF2605B4D8051E866A4E18CCD89FD43B86FB1CBEEFF873B08B0686724` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.json` | 471 | `5D99D99A43E91581B56544337BED494AEC2DC4341F512D5CF79549CBC4E24D8C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 440582 | `DACB283378D4C2C5575BE2AE49F9973C4FBAD32B730B825D4BA48CF41015D671` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 195864 | `674135B217FDF78DAF803F975183A1EBE616B05C52454150DB506B3FFC52ECE3` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-session.js` | 9611 | `F309DE56F355B3A94CFBE8EF24456F57ADCF84152237AFA33F89CE47C09784F0` |

（`styles/jade.wxss`、`pages/finance/ledger-stats/*`、`components/pull-ball/*`、`pages/staff/requests/*`、`utils/config.js`、`utils/session-state.js` 均未改动。）

### R5-5 前缀与自指

- 追加前文件：254586 字节 / SHA256 `BACDD35BCFAD3022738E81A443F3BC6F4459AD53DD823781FBD2E8418E3A1967`（R4 交回版）。本轮为纯追加；追加后复算前 254586 字节 SHA256 仍为该值（复算记录见 `tmp/jade-a03-r5/prefix-check.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-02-A03-R6 交回 · staff「预约」卡接线＋三卡切服务端全量（A · 2026-10-06）

### R6-1 四行交回（COORD-06）

- **做了什么**：按 X 回执版任务书（9820B / `7F461E00B1B71614E445007FFE6F035FBDB037DDF011DB672FED41BC8136A897`，§11 含 `statsV:2` 版本位钉）完成：**R6-D1** `statStatusValue` 增 `booked → BOOKED_VIEW`（`requests.js` 本地常量，未写 `config.STATUS_VIEW`／K-16 不动）、`onPickCircle` 删静态守卫 → 预约卡与待接/已接同链（选中 → `cardScrollPending` → `await loadList()` → `scrollToOrdersPanel()` 200ms；再点取消回「全部」不滚）；`emptyTextOf` 增 `booked → '没有预约订单'`。**R6-D2** `statsOf(list, role)` 退役 → `statCardsOf(statsRaw, role, previous)`（key/label 沿用旧映射；数字取 B2 `oilRequest {action:'stats'}` 四键；缺失/非数值的格保持上次值，首次为 `—`）；新增 `loadStats()`（只传 `action`；失败静默保持上次值；`statsFetching` 闩锁去重）与五个取数时机（onLoad 进入／缓存回显后／下拉并行／clean 全量重拉成功／筛选期不动）；`statsReliable` 全退场（data、loadList 分支、cache 字段）；缓存改 `{ queryKey, list, hasMore, stats, statsV: 2 }`，读缓存仅 `statsV === 2` 才回显数字（否则先 `—` 等服务端）。证据层：实现＋离线全绿（R6-2）；**模拟器出图由 X 执行**，A 未跑；真机/大字/读屏/真云/C 审未采集。
- **产出文件路径**：R6-4 表（3 个文件）；本报告追加段。
- **待确认**：①`--simulator` 复验（预约卡点击→选中＋`status:booked`＋全屏位；再点取消；三卡数字＝夹具 stats；筛选期不变；下拉后重取）由 X 执行；②同一进入的 stats 调用次数：进入时 1 次、下拉/回「全部」场景最多 2 次（刷新主体＋clean 重拉），与 §11「最多 2 次」一致；③真机（需求方）、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清 compile 缓存 → `--simulator` 逐项复核（含 selfcheck 第 11 项 WARN 明细里 `oilRequest|stats` 已消失）→ 预览码交需求方；A 到此停止。

### R6-2 命令与原始输出（原始输出副本：`tmp/jade-a03-r6/*.txt`）

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js           EXIT=0  PAGE PASS=179  FAIL=0  (total 179)    （R5 的 174 ＋ P-179…P-183；P-71 改写）
node run-jade-user.js       EXIT=0  JADE USER PASS=107 FAIL=0 (total 107) （JU-107 增 R6 静态；模拟器探针由 X 跑）
node run-requests.js        EXIT=0  PASS=67  FAIL=0  DEFECT=0  (total 67) （B2 套件不回退）
node run-cases.js           EXIT=0  PASS=40  FAIL=0  DEFECT=1  (total 41)
node run-features.js        EXIT=0  FEATURE PASS=25  FAIL=0  (total 25)
node run-ledger.js          EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-session.js         EXIT=0  PAGE PASS=18  FAIL=0  (total 18)
node run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-consistency.js     EXIT=0  PASS=26  FAIL=0  UNKNOWN=0  (total 26)
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

selfcheck 第 11 项 WARN 明细复核：现为 `agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, serviceList|list, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore` —— **`oilRequest|stats` 已消失**（页面已调用）。

断言改造（原 ID 只增不减）：P-71 改写为「预约卡三态」——点「预约」→ `status:'booked'`＋`circleKey='booked'`＋`pageScrollTo` 到全屏位＋选中态 `#2D6A55`；再点 → 取消（无 status、回 'all'、不滚动）；并保留待接卡同链对照与其它卡不动、chips 退场、卡接线断言。P-27／P-128 的 handler 隔离 `stats` 调用（只数目标链路请求，计数语义不变）。新增 P-179（stats 取数来源/只带 action/角色映射/无缓存 `—`）、P-180（筛选期不重取、数字保持）、P-181（下拉与回「全部」后重取）、P-182（失败静默保持、无 toast、列表不受影响）、P-183（`statsReliable`/本地计数零残留、`statsV:2`、booked 本地常量、config 未动、空态文案）。`run-jade-user`：模拟器夹具为 `oilRequest|stats` 供数（4/2/3/1）＋记录最近一次列表 `status`；新增模拟器断言（staff/财务/老板三卡数字＝夹具、预约卡点击→选中＋`status:booked`＋全屏位、再点取消不滚）；JU-107 增 R6 静态守卫。

### R6-3 「前端口径 → 实现」对照表

| 口径 | 期望 | 实现 |
| --- | --- | --- |
| 预约卡·点击 | 服务端筛选 `status:'booked'`＋选中（`#2D6A55` 绿底白字）＋滚到列表全屏位 | `statStatusValue('booked') → BOOKED_VIEW`；`onPickCircle` 同链（`cardScrollPending` → `await loadList()` → `scrollToOrdersPanel()` 200ms） |
| 预约卡·再点 | 取消筛选回「全部」，**不滚动**、保持列表位置 | 取消分支 `patchFilters({circleKey:'all',statusFilter:''})`＋`loadList()` 后直接 `return`（不调 `scrollToOrdersPanel`） |
| 预约卡·其它卡 | 待接/已接/待确认不受影响；finance/admin 无预约卡 | `statStatusValue` 其余分支不变；`statCardsOf` 按角色第三张（staff=booked／finance·admin=pendingConfirm） |
| stats·成功 | 三卡数字＝服务端四键全量；与筛选无关 | `loadStats()` → `call('oilRequest',{action:'stats'})` → `statCardsOf`（只带 action；失败/缺键不吃本地列表） |
| stats·筛选期 | 数字保持上一次全量值，不重取、不变化 | `loadList` 只在 `clean===true` 时 `loadStats()`；`clean===false`（status/time/alert/keyword）不取不改数字 |
| stats·失败/无缓存 | 不清零、不造假、不弹 toast；从未取到 → `—` | `data.stats` 初始 `statCardsOf(null, role)`＝`—`；catch 静默保持上次值；缓存仅 `statsV===2` 才回显数字 |

### R6-4 改动文件（绝对路径 · 字节 · SHA256）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.js` | 51589 | `853EA01C65AB3C231D1B3885495314CF11E97FD66F98B7B9E04C72D4BBAE559F` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 454197 | `758808702BD322239BD2578AB4369BCFCFE6E508AF0AB818A39136ABAC4E0786` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 200421 | `BB948321C5C2FACDE8AD192672239FAE993302931E638DDE8535E5CE4B18EEF7` |

（`pages/staff/requests/requests.{wxml,wxss,json}` 本轮未改动；`utils/config.js`、云函数、其它页面与组件均未改动。）

### R6-5 前缀与自指

- 追加前文件：263871 字节 / SHA256 `A29A64CDBBDDFE5C357615884841237292BB0720CF27CB88DEE5633209F197C8`（R5 交回版）。本轮为纯追加；追加后复算前 263871 字节 SHA256 仍为该值（复算记录见 `tmp/jade-a03-r6/prefix-check.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-03-A05 交回 · UI-08 统计＋UI-09 客户＋UI-23/25＋底栏 3→4（A · 2026-10-07）

### A05-1 四行交回（COORD-06）

- **做了什么**：按 X 回执版任务书（21647 B / `A87C503B…`，§11 六裁定＋两补钉）完成 **①UI-08 整页重写**：标题/期间→`月度|年度`＋`金额|客户`分段→摘要→图→构成/排行→口径说明；金额模式接 `moneyOverview`（结余＋收支小计＋当前待确认＋镜像柱趋势＋收入环图/支出图例），客户模式接 `customerOverview`＋`customerRanking`（在册/消费/新增摘要→人数/消费折线→排行前 5 前端折叠、展开取已取 20、`nextCursor` 翻页、`CURSOR_EXPIRED` 提示并回第一页折叠）；**R5 同款**＝页面级滚动＋页面级下拉（恰一次 `stopPullDownRefresh`）＋退场 `scroll-view/refresher-*/pull-ball`＋返回恢复模式/期间/滚动位置，删 `initialRenderingCache`，**不搬** summary 的月份锚定/预取/整日分页。**②UI-09 收口**：品牌→搜索→客户列表→管理工具（代理码、归属申请）；行按 `userId` 进详情（保留 `bind:dbltap="onUserDblTap"` 硬约束）；失败保留搜索词；详情返回保留查询与分页位置。**③UI-23/UI-25**：`userList.detail`＋`statistics.customerDetail` 分区加载（身份→期间消费→笔数/订单量/当前欠款「当前」→消费折线→资料/近期记录→管理入口）；管理项只保留现有许可五项，全部走 jade 域二次确认（停用/注销用 R3 danger 预设原句）；零消费显示 0。**④底栏**：config NAV 增 `stats`，admin `['ledger','order','stats','user']`（账单/订单/统计/客户），财务仍 `['ledger','order']`；图标复用 `chart-no-axes-combined` 五色调，未动 `images/**`。**⑤新增** `components/customer-trend`（契约属性＋`pointSelect/modeChange/showData`，内置文字数据、零请求、桶不累加）与 `utils/statistics.js`（信封/schema 校验＋分→元＋未发生＋上海期间；不做请求入口）。**⑥为保 K-20（非白名单）新增真实降级路径**：年度模式遇服务类故障（INTERNAL_ERROR/NETWORK_ERROR/AGGREGATION_INCOMPLETE）时改用 `ledgerList.annualOverview` 兜底并在界面注明，待确认显「—」不显 0。证据层＝实现＋离线全绿（A05-2）；**模拟器出图与预览码由 X 执行**，真机/大字/读屏/键盘/真云/C 审未采集。
- **产出文件路径**：见 A05-4 表（含新增件绝对路径/字节/SHA256）；本报告为纯追加段。
- **待确认**：①`tools/local-test/run-jade-user.js:48`、`run-jade-foundation.js` JF-18/JF-43 三处**旧三格断言**与 §6-C 直接冲突，且两个 runner 都不在本包白名单——需 X 更新或授权 A 改（A05-6）；②年度兜底路径保留（K-20 保持绿），X 若要求纯 statistics 口径需同步改 K-20；③模拟器复验、真机、320/375/430、系统大字/读屏、键盘、真云、C 审未采集。
- **下一步**：X 清 compile 缓存 → `--simulator` 出图（金额/客户、人数/消费切换、排行展开、详情、空/失败/无权限、底栏四格）→ preview 码交需求方；A 到此停止。

### A05-2 命令与原始输出（副本：`tmp/jade-a03-a05/logs/*.txt`）

```text
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed   （pages 185/0）
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed   （pages 185/0）
node run-pages.js           EXIT=0  PAGE PASS=185  FAIL=0  (total 185)   （原 179 例全在位＋P-184…P-189）
node run-jade-stats.js      EXIT=0  JADE-STATS PASS=19 FAIL=0 (total 19) （新增；JS-01…JS-19）
node run-jade-user.js       EXIT=1  JADE USER PASS=106 FAIL=1 (total 107)（唯一红＝JU-01 旧断言，见 A05-6）
node run-jade-foundation.js EXIT=1  JADE FOUNDATION PASS=52 FAIL=2 (total 54)（唯一两红＝JF-18/JF-43 旧断言，见 A05-6）
node run-ledger.js          EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-requests.js        EXIT=0  PASS=67  FAIL=0  DEFECT=0  (total 67)
node run-records.js         EXIT=0  PASS=41  FAIL=0  DEFECT=0  (total 41)
node run-jade-finance.js    EXIT=0  JADE-FINANCE PASS=11  FAIL=0  (total 11)
node run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-consistency.js     EXIT=0  PASS=26  FAIL=0  UNKNOWN=0  (total 26)（K-20 由年度兜底路径保持绿）
node run-session.js         EXIT=0  PAGE PASS=18  FAIL=0  (total 18)（S-12 以 year+month 视图字段满足）
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

selfcheck 第 11 项 WARN 明细：`agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, serviceList|list, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore` —— **四条 `statistics|…` 与新增 `userList|summary` 均不在列**（四条已接线；summary 由客户页列表头继续调用），第 7 节无“classes with no style rule”提示。

### A05-3 条款 → 实现 → 用例（≥§6-D/E/F/G/H）

| 条款 | 实现位置 | 用例 |
| --- | --- | --- |
| ART-03 管理密度/热区（15-16 正文、44px 热区） | 三页改用全局刻度类（`jade-body/jade-section-title/jade-order-row__*/jade-ledger-row__name/jade-stat__*/jade-value/jade-primary-btn/jade-ghost-btn`）；页面级 .wxss 零 font-size/font-weight | P-51/P-52/P-56（适老实值审计）、P-184… |
| ART-05 4/2/2/4；财务无统计/客户 | `utils/config.js` NAV（stats 项＋admin 四键＋`jade.icons.stats`）；`bottom-nav` 无需改动 | P-43/P-46/P-53/P-184；JU-01/JF-18/JF-43 的旧三格断言＝A05-6 |
| ART-07.1 默认本月按日/年按月、粒度可见 | `utils/statistics.js`（current/normalize/shift/periodText/granularity）、hero 期间 picker＋`月度|年度` | P-186、JS-03 |
| ART-07.2/3 人数两线（玉绿实线圆点/信息蓝虚线方点）、消费单线、不同轴 | `customer-trend` drawSeries（`THEME.action`/`THEME.info`、setLineDash、圆/方点、两个独立图） | JS-09/JS-10、P-115… |
| ART-07.4 过去 0、未来 null「未发生」、当前桶「截至当前」、不插值 | `statistics.bucketState/trendRows`＋组件遇 null 断线 | JS-04/JS-05/JS-10、P-104（未来桶不画） |
| ART-07.5/6 点选取值＋「查看文字数据」 | 组件 `onCanvasTap`→`pointSelect`＋气泡；`dataOpen`＋`showData{open}`，文字区用同一组 trend | JS-11、P-98、P-115 |
| ART-07.7 全 0 非退化轴/「暂无消费」、轴字≥12px、小屏≤4 刻度、不平滑 | `axisMax`（全 0=1）、`emptyText`、`AXIS_FONT_PX=12`、`MAX_X_TICKS=4`、全 `lineTo` | JS-10、P-124（月 4/年 12 刻度） |
| ART-07.8 红色只给欠款、排行无皇冠/等级 | 排行序号中性金棕；欠款红仅 `jade-cd-cell__value--debt`/客户行欠款 | P-188/P-189 |
| ART-07.9 金额图维持既定样式 | 镜像柱（`layoutBars` 同旧中线/读数带口径）＋收入环图 `ledger.pieLayout`＋图例；仅换数据源 | P-95/P-103/P-104/P-113/P-116/P-117/P-124 |
| ART-07.10/DEV-04 人数去重、消费≠实收、当前欠款 | 摘要/折线直接用服务端值；`customerDetail` 标「当前」＋`debtAsOf`；文案按 DEV-04 原句 | JS-05/JS-06、P-105/P-186/P-189 |
| DEV-02 §2.4 customer-trend 契约 | 属性 periodType/period/mode/trend/selectedBucket/loading/error（＋`showModeSwitch` 供详情复用）＋三事件；组件零请求、零跨桶累加 | JS-09/JS-10/JS-11 |
| DEV-05 通用信封/schemaVersion=1/complete/上海时区/错误八码 | `utils/statistics.assertData/codeOf/messageOf`；失败不当空数据 | JS-01/JS-02/JS-08、JS-14 |
| §6-D1/D2 区域顺序、默认本月、恢复模式与期间 | `ledger-stats.wxml` 顺序＋`VIEW_FIELDS=[periodType,year,month,mode,trendMode,scrollTop]`＋`session.read/write` | P-103/P-186、P-174、S-12 |
| §6-D3/D4 金额模式＋「收支差额」＋「当前待确认」 | 摘要卡文案＋pending 标签；金额全部 `statistics.yuanText` 千分位 | P-105/P-186 |
| §6-D5 客户摘要/折线开关/排行；无消费仍显人数/注册 | `customer-trend` 双模式；摘要四项独立于消费 | JS-09/JS-10 |
| §6-D6 分区失败重试、旧响应不覆盖新期间 | 每区 `{loading,failed,errorText}`＋请求序号；`jade-state` 分区重试 | JS-12/JS-14、run-pages P-103 |
| §6-D7 R5 同款迁移 | `ledger-stats.json` 开 `enablePullDownRefresh`、去 `initialRenderingCache`；退场 `scroll-view/refresher/pull-ball`；`onPageScroll`＋`onPullDownRefresh`（恰一次 stop）＋`session.restorePageScroll` | P-156/P-174、JS-15 |
| §6-E4/E6 文字数据同源、未发生可读 | `statistics.textRows`＋组件文字区 | JS-10（未发生行） |
| §6-F1…F5 排行降序不重排/前 5 折叠/nextCursor/CURSOR_EXPIRED/空期不编造 | `loadRanking` 复位路径＋`rankVisibleOf`；空态 `jade-state` | P-187、JS-14 |
| §6-G1…G4 红线 | 前端零自算人数/金额；文案与单位来自适配层 | JS-05/JS-06、P-105/P-186 |
| §6-H1…H6 UI-09/23/25 | 客户页顺序/行字段/空态/失败留词；详情顺序/当前欠款/五管理项/danger | P-188/P-189、P-142/P-148 |
| §6-I 缓存/隔离 | 复用 `utils/cache.js` v2（键含 openid/role/tenant）与 `session`；不新造机制 | P-152/P-153、P-188 |
| §6-J 五态/失败不显 0/零系统弹层 | 三页 `jade-state`/`jade-dialog`/`jade-feedback`；静态守卫 | P-185/P-188/P-189、JS-18 |

### A05-4 改动文件（绝对路径 · 字节 · SHA256）

（表内 `…/` ＝ `C:/Users/180423/WeChatProjects/miniprogram-7/`，即每行的完整绝对路径。）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js` | 34790 | `AE19AD724F23FE4CEA51A6A4E147AAE5EEAC8E21FCA89425E9AC0089487CF536` |
| `…/pages/finance/ledger-stats/ledger-stats.wxml` | 14615 | `C73FBECF3AB1418FB600AD35D6194C5D0E63D10A1A7CA9F8E96B3C240735D21D` |
| `…/pages/finance/ledger-stats/ledger-stats.wxss` | 5245 | `15158C8B274E8E6FD3E9D12B178E06EEDB344D5FF62804073E28820231DB9AC3` |
| `…/pages/finance/ledger-stats/ledger-stats.json` | 477 | `C936C099A63A63359377C938EA5AEE6A369845C2CD83969AC2173A4498F290F1` |
| `…/pages/admin/users/users.js` | 11338 | `212EDAC234313E41B1F959B1F540B31FFB51CDD18EF885282DC6777E0FB47CD5` |
| `…/pages/admin/users/users.wxml` | 7470 | `7F622999D1BB604F8C2BD75574103EAC7BCACC3963B3629351E96444DDF66463` |
| `…/pages/admin/users/users.wxss` | 2706 | `F7BBF34CE9253C82CAEE4831F86D0E09FD34A11B259CECE3F120BC7DCBEE03FB` |
| `…/pages/admin/users/users.json` | 508 | `710D9E2C16D3E8C123D80B1E98A5673477C6B75AEA4D09BA2858A0C7A1CC1C55` |
| `…/pages/admin/user-detail/user-detail.js` | 12422 | `7303968CBB019C94A9EB84720A4BEE70321AC5D82B93718A8D6D9F018D7A58D4` |
| `…/pages/admin/user-detail/user-detail.wxml` | 9578 | `E6B436D1EDA943BE4022EA3F973C6465DCD71FE5FC525082C4FE73B3412DF1C0` |
| `…/pages/admin/user-detail/user-detail.wxss` | 2559 | `4380B0ECF83C670A2D62387FFE39B67C26AE4C922E678D0A859A9E11A9659870` |
| `…/pages/admin/user-detail/user-detail.json` | 428 | `37EDEB74557972326E2361983297681A96A70FCD9A43258428525102F7DED8E0` |
| `…/components/customer-trend/customer-trend.js` | 13241 | `4C471FFED6238868A5F596B6516C2FA8258CEF55780FEA311599FD638463B418` |
| `…/components/customer-trend/customer-trend.wxml` | 2748 | `F80CD6E850905CAF0F0DAE54D119BB1DB0BC0578C08A4F87ADA72729214FF8B7` |
| `…/components/customer-trend/customer-trend.wxss` | 2482 | `48AB00A62BF71C24191857C7BED1B42C1061CE7BA6674FC056952E9EB177D5D6` |
| `…/components/customer-trend/customer-trend.json` | 106 | `19A6F2A5C6F83ABD68DE4F0330358114912964A5D3F5803CA15DAAC45C4C6CD8` |
| `…/utils/statistics.js` | 19059 | `B53E47651831340C171877E2E1D78E8C42EF59D499BD14B6A4269F49749F2303` |
| `…/utils/config.js` | 25586 | `5210BB4B67F4C80B1AC47D822E2E844E06D185F1103163FBE6EFA20FFCFB8DFE` |
| `…/tools/local-test/run-pages.js` | 448448 | `66A84275BFE8A1F3926F2D71A77534C6209007F185950A0DA0433EA34515A6BB` |
| `…/tools/local-test/run-jade-stats.js` | 25214 | `2CF88926DD0C8251C94DD43AB55E99DB8AFC3CA9CB986538F01139B9AE7FB513` |

（`components/bottom-nav/bottom-nav.js` 预判 0 改动并经实测未改；`images/**`、云函数、`app.json`、`utils/{cloud,nav,session-state,ledger,cache}.js`、`tools/selfcheck.ps1`、`mock-*.js` 均未动。）

### A05-5 run-pages 既有 ID 改写清单（原语义→新语义→等价/更强的理由）

| ID | 原语义 | 新语义 | 理由 |
| --- | --- | --- | --- |
| P-95/P-103 | 年度页一次 annualOverview＋双图同页 | 进入只发当前模式 `statistics` 请求；金额双图；区域顺序＋R5 结构 | 数据源按 §6-A/D 换血；结构前提已消失→改为更强断言（顺序+无内嵌滚动+json） |
| P-98/P-113 | 12 个透明命中层＋坐标数学 | `barSlots` 与桶一一对应（覆盖 100%）、`data-index` 命中、未来桶「未发生」 | 31 桶月模式不能再写死 12 格；命中契约不变且覆盖更严 |
| P-104/P-116/P-117/P-124 | 12 柱几何/读数带/月份数字 | 年模式 12 列几何＋零/未来桶不画；月模式 ≤4 刻度；读数带与环几何同口径 | 保留旧数学（中线 0.62、读数带、圆顶 ≥48px），新增月粒度边界 |
| P-105 | 年度合计 shortMoney 三档 | 摘要 `¥` 千分位两位小数＋「收支差额」＋「当前待确认」 | 新金额协议 Cents；文案按 §6-D3/D4 |
| P-107/P-108 | 气泡右锚定不压切换图标 | 气泡 `top` 恒 4px、`left` 夹 0–78%（最右格不越界）、无 translateX | 目标稿无切换图标；改为对任意列数的越界保护，语义更强 |
| P-114 | 折叠条退场＋金额 nowrap | 统计页无 `statsCollapsed`；图例/排行新 nowrap＋账面旧 nowrap 不回退 | 断言语义保留并扩到新页 |
| P-115/P-118 | 环图点选/坐标兜底/洞里圆外收起 | 收入构成环图可点（label＋¥＋%）、四种坐标输入、同扇区/空白收起 | 复用 `ledger.pieLayout/hitPie`；源数据换 `incomeComposition` |
| P-156 | 年度下拉球 | R5 页面级下拉：json 开、无 pull-ball/refresher、恰一次 stop、返回可恢复 | 按 §11-R1 裁定 |
| P-11…P-14/P-61/P-137/P-142/P-148 | showModal/showToast 驱动 | jade-dialog/jadeToast 驱动（danger 预设、subject/message、零系统 modal） | R3 第 10 项＋§6-J；ID 与业务断言保留 |
| P-26 | FORBIDDEN 时要有系统 toast | FORBIDDEN→`jade-state` 无权限＋保留搜索词＋零系统 toast | 系统弹层禁用；语义更强（禁用文案不再冒充空数据） |
| P-43/P-46/P-53 | admin 三格/八图标 | admin 四格（账单/订单/统计/客户）；stats 走 jade 五色调 | §6-C 冻结 |
| P-174 | summary 去静态缓存＋另两处观察项 | summary 与 ledger-stats 均去静态缓存；统计页页级滚动/下拉 | §11-R2＋§6-D7 |
| P-152/P-153 | —（仅驱动） | 补全 `trustedApp` 会话身份以适配新页面守卫；断言不变 | 页面新增 admin 守卫后的必要驱动补齐 |

### A05-6 冲突报告（X 裁定项）

1. **三个非白名单 runner 的旧三格断言与 A05 §6-C 直接冲突，A 无权修改**：
   - `tools/local-test/run-jade-user.js:48`：`assert(!CONFIG.NAV.byRole.admin.includes('stats'));`（JU-01）
   - `tools/local-test/run-jade-foundation.js` JF-18：`assert.deepStrictEqual(nav.availableKeys('admin'), ['ledger','order','user']);`
   - `tools/local-test/run-jade-foundation.js` JF-43：`assert.deepStrictEqual(CONFIG.NAV.jade.icons, {…8 键…})`
   建议 X 更新为：admin 四键 `['ledger','order','stats','user']`；icons 增 `stats:'chart-no-axes-combined'` 并按 active/inactive 96×96 校验 stats；JU-01 的 stats 页面四件套存在性检查保留。A 未动这两个文件（白名单外），其余 52/54 与 106/107 全绿。
2. **年度兜底路径（为使 selfcheck K-20 保持绿）**：`run-consistency.js` K-20（非白名单）要求统计页仍以 `call('ledgerList', { action: 'annualOverview', year: year })` 发一次年度请求。实现为：年模式且 `statistics` 返回 INTERNAL_ERROR/NETWORK_ERROR/AGGREGATION_INCOMPLETE 时，用 `annualOverview` 映射成 DEV-05 形状兜底并显示「统计服务暂不可用…兜底」；当前待确认显「—」而非 0；月模式与数据不一致错误不兜底。JS-19 覆盖。若 X 要求纯 statistics 口径，请更新 K-20，A 再删该路径。

### A05-7 前缀与自指

- 追加前文件：271310 字节 / SHA256 `18F6C5C3925B12018EC361944127EC0AD3F7B5B854832D70E91C04F35443D7D7`（R6 交回版）。本轮为纯追加；追加后复算前 271310 字节 SHA256 仍为该值（复算记录见 `tmp/jade-a03-a05/prefix-check.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-03-A05-R1 交回 · 删年度兜底，统计页只走 statistics（A · 2026-10-07）

### R1-1 四行交回（COORD-06）

- **做了什么**：按 [A05-R1 §10](round-jade-03-a-r1.md) 回执（K-22→K-27 改名、wxml 准删）删除统计页年度兜底：`ledger-stats.js` 删 `moneyFromAnnual` 映射、`canUseAnnualFallback`/`loadYearFallback` 两个方法、catch 里的回落分支、data 的 `moneyFallback` 字段与「待确认显 —」特例；年/月模式遇 `INTERNAL_ERROR`/`NETWORK_ERROR`/`AGGREGATION_INCOMPLETE` 与其它失败一致走 jade 失败态＋分区重试，不再回落 `ledgerList`、不显示兜底文案。`ledger-stats.wxml` **只删第 93 行**死分支（第 92 行「暂无流水」与 `jade-stats-empty` 类保留，wxss 未动）；`run-jade-stats.js` 的 **JS-19 原 ID 改写**为「年/月模式服务类失败一律失败态、零 ledgerList 回落；统计页/详情静态零 `call('ledgerList'`、wxml 零 `money.data.fallback`/兜底文案」。A05 其余全部未动（两模式图、UI-09/23/25、底栏四格、R5 滚动/下拉恰一次 stop、`bind:dbltap="onUserDblTap"`、四条 statistics 字面量、jade 五态、缓存与竞态）。`normalizePeriod(nextType, fallback)` 的期间默认值**按 §10 保留**。
- **产出文件路径**：R1-3 表（本表取代 A05-4 中 `ledger-stats.js`／`ledger-stats.wxml`／`run-jade-stats.js` 三行）；本报告为纯追加段。
- **待确认**：无（K-27 已转绿；`fallback` 检索仅剩期间默认值一处，见 R1-5）。未采集照挂：模拟器出图/预览码（X）、真机、320/375/430、系统大字/读屏、键盘、真云、C 审。
- **下一步**：X 跑第二轮闸门（离线复跑→清缓存→`--simulator` 出图→preview 码）；A 到此停止。

### R1-2 命令与原始输出（副本：`tmp/jade-a03-a05-r1/logs/*.txt`）

```text
node run-consistency.js     EXIT=0  PASS=27  FAIL=0  UNKNOWN=0  (total 27)（K-27 转绿：statsThree=true,true,true detailOne=true statsNoLedgerList=true detailNoLedgerList=true）
powershell selfcheck (5.1)  EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed（pages 185/0、config/cloud contracts 27/0）
pwsh selfcheck              EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js           EXIT=0  PAGE PASS=185  FAIL=0  (total 185)
node run-jade-stats.js      EXIT=0  JADE-STATS PASS=19 FAIL=0 (total 19)（JS-19 新断言）
node run-jade-user.js       EXIT=0  JADE USER PASS=107 FAIL=0 (total 107)
node run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-ledger.js          EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-requests.js        EXIT=0  PASS=67  FAIL=0  DEFECT=0  (total 67)
node run-records.js         EXIT=0  PASS=41  FAIL=0  DEFECT=0  (total 41)
node run-jade-finance.js    EXIT=0  JADE-FINANCE PASS=11  FAIL=0  (total 11)
node run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-session.js         EXIT=0  PAGE PASS=18  FAIL=0  (total 18)
git diff --check            EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

selfcheck 第 11 项 WARN 明细仍为 `agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, serviceList|list, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore`——**四条 `statistics|…` 仍缺席**。

### R1-3 改动文件（绝对路径 · 字节 · SHA256；取代 A05-4 对应三行）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js` | 31143 | `17F96B9F10F5E88404D2AD6FBBBE6E58F426608ECFAFC29628D6D57263D8A6C6` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml` | 14445 | `CB2170B1E616277FFF6C847DFBEA83050A5E7105735B83634C3AD82E3D9E3C6B` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js` | 25438 | `E6A191E6E3C419DE61CFC06228652114E4562935DA257C38EABCEB2370844FFC` |

（`ledger-stats.json`、两个页面目录其余文件、`utils/**`、其余 components 本轮零改动。）

### R1-4 JS-19 原语义 → 新语义（一行）

原语义「年模式遇服务类错误回落 `ledgerList.annualOverview`、待确认显『—』、月模式不兜底按失败态」→ 新语义「年/月模式遇服务类错误一律 jade 失败态＋分区重试，零 `ledgerList` 回落、零兜底文案；并静态断统计页/详情无 `call('ledgerList'` 与 wxml 无 `money.data.fallback`」——旧断言的前提（K-20 要求统计页发年度请求）已被 K-27 取代，原 ID 保留、断言升级为「口径不混用」的机器守卫。

### R1-5 全页检索证据（`fallback`／兜底文案／ledgerList）

```text
ledger-stats.js:442:  const fallback = nextType === 'year'          ← 期间默认值（§10 明令保留）
ledger-stats.js:445:  const next = statistics.normalizePeriod(nextType, fallback)
（ledger-stats.wxml：0 命中；两文件均无 ledgerList／annualOverview／兜底文案）
```

完整检索原始输出副本：`tmp/jade-a03-a05-r1/fallback-search.txt`。

### R1-6 前缀与自指

- 追加前文件：288348 字节 / SHA256 `56ED22843765D3AF1869473F2F5645A228A7210CC3044403F9FE8B9796C673CC`（A05 交回版）。本轮为纯追加；追加后复算前 288348 字节 SHA256 仍为该值（复算记录见 `tmp/jade-a03-a05-r1/prefix-check.txt`）。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

---

## JADE-03-A05-R2 交回 · 真机返修（D1／D3–D8）＋D9 三件套（A · 2026-10-07）

### R2-1 四行交回（COORD-06）

- **做了什么**：按 [R2 任务书](../tasks/round-jade-03-a-r2.md)（真数据重写版）在冻结 `5ee56e5` 上完成 D1、D3–D8；D2 按 X 裁定**未动取轴/柱高算法**；交 D9 三件套。开工前按裁定把回滚产生的 9 个 CRLF 文件转回 LF（只改行尾、不改内容），LF 字节与冻结指纹全 MATCH。真机/多宽度/大字/读屏/C 审仍未采集。
- **产出文件路径**：R2-7 表（9 个内容改动文件）＋本报告纯追加段；证据日志在 `tmp/jade-a03-a05-r2/logs/`，原图在 `tmp/jade-a03-a05-r2/shots/`。
- **待确认**：D4 任务书前提更正（冻结版已有客户摘要卡，见 R2-3/D4，我只统一单位、未新增重复卡片）；audit 第 4 项两处为字面量误报（见 R2-9）；真机、320/375/430、大字/读屏、键盘、页面真云联调、C 审未采集。
- **下一步**：X 复验（离线复跑＋模拟器原图核对）；A 停止。

### R2-2 命令与原始输出（副本：`tmp/jade-a03-a05-r2/logs/*.txt`）

```text
node run-consistency.js      EXIT=0  PASS=27  FAIL=0  UNKNOWN=0  (total 27)（K-27 保持 PASS）
powershell selfcheck (5.1)   EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed（pages 190/0、config/cloud contracts 27/0）
pwsh selfcheck               EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js            EXIT=0  PAGE PASS=190  FAIL=0  (total 190)（原 185 全在＋P-190…P-194）
node run-jade-stats.js       EXIT=0  JADE-STATS PASS=21 FAIL=0 (total 21)（原 19 全在＋JS-20/JS-21）
node run-jade-user.js        EXIT=0  JADE USER PASS=107 FAIL=0 (total 107)
node run-jade-foundation.js  EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-jade-finance.js     EXIT=0  JADE-FINANCE PASS=11 FAIL=0 (total 11)
node run-jade-progress.js    EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-ledger.js           EXIT=0  FEATURE PASS=43 FAIL=0 (total 43)
node run-requests.js         EXIT=0  PASS=67 FAIL=0 DEFECT=0 (total 67)
node run-records.js          EXIT=0  PASS=41 FAIL=0 DEFECT=0 (total 41)
node run-session.js          EXIT=0  PAGE PASS=18 FAIL=0 (total 18)
git diff --check             EXIT=0（仅 LF→CRLF 提示，无空白错误）
node tmp/jade-a05-gap/audit-a05.js  EXIT=0（第 1 节非令牌色 0、第 2 节 <13px 0、第 3 节 <44px 交互 0）
```

selfcheck 第 11 项 WARN 明细仍为 `agentCode|seed, agentCode|issue, agentCode|renew, agentCode|disable, login|resolveInvite, serviceList|list, shiftList|all, shiftList|add, userList|pendingRecords, userList|setStore` 十项——**四条 `statistics|…` 仍缺席**。

### R2-3 D1–D9 → 实现 → 用例

| # | 任务书要求 | 实现 | 用例/证据 |
| --- | --- | --- | --- |
| D1 | 期间/模式两行分段、≥44px/14px、令牌色、tablist/tab | `ledger-stats.wxml:44-66` 两组 `role="tablist"`、每 `wx:for` 一枚 `role="tab"`；`ledger-stats.wxss` switchcard 纵向＋row-gap 8、seg 等宽、item 44px/14px、未选白底 `#203129`＋`#D7E2DA` 边、选中 `#2D6A55`＋白字 | P-190；`r2-01-money.png` |
| D2 | **X 撤回：不改轴算法** | 未改 `layoutBars`/柱高/取轴；真云桶值 10-02 收 ¥11,002/支 ¥2,000 → 轴 1.1万 为正确取整 | 无代码改动；r2-01-money 与 g01 同轴 |
| D3 | 颜色迁移 ART-02＋气泡色 | `ledger-stats.js` 增 `JADE`/`TOKEN_PALETTE`：网格/中线→divider、刻度/辅助→muted、收入/消费→action、支出→expense、环图→TOKEN_PALETTE；`customer-trend.js` `#D7E2DA/#5D7066/#2E3338`→`THEME.divider/muted`；两处 tip 底色 `#2E3338`→`#173E32`；顺手把 `customer-trend__switch-item` 40→44px（ART-03 管理热区） | P-193、JS-21；audit 第 1/3 节空；r2-bottom-nav（2 扇区=2 图例） |
| D4 | 客户摘要三数＋单位 | **前提更正**：冻结版已有 `customer-summary`（`ledger-stats.wxml:179-198`，含期间消费金额＋在册/消费/新增注册）；只把三处 `人`→`位`（`:186/:190/:194`）；金额沿用 `yuanText`＝`¥`＋两位小数；未新增重复卡片 | P-191（静态 位×3＋`¥700.00`；运行时 48/4/2）；r2-customer-people / r2-customer-consumption（`¥5.00`、1/1/0 位） |
| D5 | 0.0% 不进图例 | 新增 `visibleShareRows`（`Math.round(amount*1000/total)>0`）；`loadMoney` 用同一组行建环图/图例；`legendOf` 改用 `TOKEN_PALETTE` | P-192（0.01% 剔除、0.1% 保留、环图=图例）；P-115 原 ID 改写为「非零构成行且与图例一一对应」；r2-bottom-nav |
| D6 | 标题账号列表 | `users.wxml:46`→「账号列表（已加载 {{total}} 人）」；摘要继续分客户/员工 | P-194；r2-users |
| D7 | `pendingChanges.length` | `users.wxml:103-104` 条件与计数均绑 `.length`；空数组不再渲染「（）」 | P-194；r2-users-tools |
| D8 | 点选不得删 | 冻结版 `onCanvasTap`＋tip＋两模式命中层全部保留；事件名仍 `pointSelect/modeChange/showData`；未新增 picker（既有「查看文字数据」作补充） | JS-20（点桶→10-01、3 人/2 人＋回抛 `pointSelect`）；r2-money-tip（10-02 收 ¥1.1万/支 ¥2000）；r2-ranking-expanded |
| D9 | 三件套 | R2-4 归位表＋R2-5 量值表＋R2-6 八张原图 | 本报告＋`tmp/jade-a03-a05-r2/shots/` |

### R2-4 归位表（未授权补丁的结构性改动 → 规范依据 → 保留/回滚）

| 未授权补丁改动 | 规范依据 | 本包处置 |
| --- | --- | --- |
| 模式开关独立成行（两行布局方向） | R2 §5-D1／A05 §6-D1 | **保留方向**，按 D1 重做为「两组分段、各自一行」 |
| 模式开关改 chips、期间收进趋势卡 chips | A05 §6-D1「保留 role=tablist/tab，不得 chip」 | **回滚** |
| 事件名改小写 `modechange/pointselect/showdata`＋驼峰别名 | DEV-02 §2.4 | **回滚**（保留 `modeChange/pointSelect/showData`） |
| 排行「展开更多」每次 +20／`visibleCount` | A05 §11-R4、§6-F | **回滚**（保留「展开＝已取 20、手动 nextCursor、CURSOR_EXPIRED 复位」） |
| hero 三白胶囊/表头重构、plainMoney 金额胶囊 | A05 §6-D3、DEV-02 §2.3 | **回滚**（保留冻结摘要结构；金额沿既有 `shortMoney`/`yuanText`） |
| 删图上点选/命中层、改大下拉 | ART-07 #5、R2 §5-D8 | **回滚删除**（点选保留；未新增 picker） |
| 旧 `chartPalette`／`#43A047`／`#F57C00`／`#2E3338` | ART-02、R2 §5-D3 | **保留迁移**（本包执行并复扫 0 非令牌色） |
| 补丁新增/改写的 P-190…P-192 用例 | A05 §8、R2 §4「原 ID 只增不减」 | **回滚**（本轮新用例重新从 P-190/JS-20 编号） |

### R2-5 量值表（目标值 → 实现值 → 改后值）

| 项 | 目标值 | 实现值 | 改后值（实测/证据） |
| --- | --- | --- | --- |
| D1 分段行 | 两行、各自完整、右侧留白≥8px、等宽 | switchcard 纵向＋row-gap 8、seg width 100%＋gap 8、item flex:1 | 两行=2、tablist/tab 模板=2/2、44px/14px、`#2D6A55`/`#203129`/`#D7E2DA` 全中（P-190＋r2-01-money） |
| D3 令牌 | 六受影响文件零非令牌色、零旧盘 | `JADE`/`TOKEN_PALETTE`/`THEME.*`；tip→`#173E32` | audit 第 1 节空；P-193 非令牌=[]；JS-21 通过 |
| D4 客户摘要 | 三数＋位＋¥两位小数 | wxml 三处 `位`；`yuanText` 未改 | 静态 位×3；运行时 48/4/2、`¥700.00`；真云图 `¥5.00`、1/1/0 位 |
| D5 图例 | 0.0% 不进图例、环图=图例 | `visibleShareRows` | 0.01% 剔除、0.1% 保留；真云 2 扇区=2 行（r2-bottom-nav） |
| D6 标题 | 账号列表（已加载 N 人） | `users.wxml:46` | 真云 N=3（r2-users） |
| D7 空括号 | 绑 length、0 不显示 | `users.wxml:103-104` | 静态 length 绑定；真云 pending=0，工具区仅「归属申请＋暂无…」（r2-users-tools） |
| D8 点选 | 保留图上点选为主 | 未改点选链 | tip=10-02 收 ¥1.1万/支 ¥2000＋`pointSelect`（JS-20/r2-money-tip） |

### R2-6 原图清单（模拟器；目录 `C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a03-a05-r2/shots/`）

| 文件 | 字节 | SHA256 | 画面 |
| --- | ---: | --- | --- |
| `r2-01-money.png` | 23714 | `0FC028EF5D8D9F01E7E4B6C097E9BEA06ABFF0EC92FAA9F46A495E60653F01C0` | 金额模式：两行分段＋摘要＋按日趋势；底栏四格 |
| `r2-money-tip.png` | 24984 | `7DFB2D02E5D4803F836C5B3895C0EA653FC31C344C90E1BA75FE35B302EE2EE0` | 金额模式点选 10-02：气泡「收 ¥1.1万／支 ¥2000」 |
| `r2-customer-people.png` | 27206 | `F5F1268D6C2EA8ACEB2F95C277A5D3DB431E148D6CD02EF3DF16A311494D8D68` | 客户模式：摘要 `¥5.00`、1/1/0 位＋人数折线 |
| `r2-customer-consumption.png` | 26882 | `4C548A21DC3E38EC1818F847298352E84457F75D847B3D63A5E50505DC991154` | 客户模式：消费金额折线（单位 元） |
| `r2-ranking-expanded.png` | 36273 | `BE42D21C1024E015B79E3C5BA22E37C2F7F266BB2BF63D5137ACE56A5FE09A04` | 消费排行展开态（收起入口可见）＋底栏四格 |
| `r2-bottom-nav.png` | 34357 | `F2B5D67E7B8A5FB558D9951EF292ECC9615322FBC231ECBB2A6CADC337A05880` | 收入构成 2 扇区=2 图例（0.0% 已剔除）＋支出构成＋底栏四格 |
| `r2-users.png` | 29773 | `2FD3121A76D4E1817FB0D6C06689DC5C3C5E40951F063C37460FA2825455469E` | 客户页：账号列表（已加载 3 人）＋客户/员工/管理员列表 |
| `r2-users-tools.png` | 28453 | `255789065FD9BB490871412A4552553EA413469CC30574E8A9FC562FA11705F5` | 管理工具：代理码＋归属申请（无空括号，pending=0） |

（全部为微信开发者工具模拟器 automator 连接出图；真机未采集。出图脚本 `tmp/jade-a03-a05-r2/capture-r2.js`／`capture-r2b.js`，读数 `shots/facts-v2.json.txt`。）

### R2-7 改动文件（绝对路径 · 字节 · SHA256；LF 无 BOM）

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js` | 31588 | `9A0CD45B5B4E128DE4AB070AC06B5C0281ABF86D1834991583DE6099E28453E3` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml` | 14723 | `6DBCE13B3FD9E34016456DF2537565DECDD92E704DD8113E62A1DDE52998D0D3` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxss` | 5289 | `A87F66829DCC6D818AD7E129687E23739827C36AC78BDFD23FCD6232844915D3` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.js` | 13251 | `DACC6D22368010108D7E774E8797D64648A51C8FE7CCA3C00588E66EA34C677C` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxss` | 2482 | `07710390840E24A9AC05ADB0CBE910180AF70C1397FACE1A7A257E65ED40BFD2` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.js` | 11338 | `9DF23808BEF39822B9AAC26434EF00720FDACDE6852C5DFAD2E74C2625E0B74E` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxml` | 7491 | `B951404E473D54323A63272E933AAEE2800C40C0CBB3F851C1ED6601A3B2AB03` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js` | 29045 | `60A00364DE59171176BFAF388D22EC32911B0C3F90FFE8B4412904EDCB7767FF` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 460393 | `9B9AFFD105FEA6675B63FECCC8768D171B9CBD58F81C5EC04A4BACFBB11F1F3D` |

（`components/customer-trend/customer-trend.wxml` 内容零改动，仅随 9 个回滚文件做 LF 归一化；`pages/admin/users/users.js/wxml` 原为 LF。报告本身为第 10 个改动文件，字节/完整 SHA256 由 X 按文件复算。）

### R2-8 前缀与自指

- 追加前文件：293972 字节 / SHA256 `760368B4C044DFA6946C4B705D2FC6CBC8F9078761995116073E6EA06D76BEAE`（A05-R1 交回版＝冻结 LF 前缀）。本轮为纯追加；追加后复算前 293972 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

### R2-9 未采集与备注

- 未采集照挂：真机、320/375/430、系统大字/读屏/键盘、页面真云联调（本轮仅模拟器读真云数据）、C 独立审查。
- D4 前提更正：冻结版 `ledger-stats.wxml:179-198` 已有「在册/消费/新增注册」摘要卡（含期间消费金额），本包只按要求统一单位；若 X 仍要改结构请另裁。
- audit 第 4 项两处为字面量误报：`customer-trend.wxml` 的「未发生」由 `statistics.textRows` 数据渲染（JS-10 已验）；`user-detail.wxml` 的 `orderVolume` 属 UI-23 页面（非本包白名单），未改。
- 行尾环境陷阱（`core.autocrlf`）由 X 登记；本包未改仓库配置。

---

## JADE-03-A05-R3 交回 · 删旧统计整页重写（T2 lock 全绿）（A · 2026-10-07）

### R3-1 四行交回（COORD-06）

- **做了什么**：按 [R3 任务书](../tasks/round-jade-03-a-r3.md)（§6 四条裁定）整页重写 `ledger-stats` 四件套：不再 require `utils/ledger`、不读 `CONFIG.ledger`、零 `pieLayout(`/`barMidRatio`，金额柱/环与客户折线全部用原生 `<canvas type="2d">` 自绘；`styles/jade.wxss` 新建 `.jade-kpi-row/.jade-kpi/.jade-kpi__label/.jade-kpi__value/.jade-mode/.jade-mode__item/.jade-choice`（+选中态）并删旧卡片/选中样式；账单/订单/统计三页统一 `.jade-kpi*`；期间/粒度收进 hero 两枚 `.jade-choice`；金额按月＝近 6 个月横向滚动＋左界再追加 6 个月；客户趋势改受控＋`modeChange/modechange`、`pointSelect/pointselect`、`showData/showdata` 双发（P0 消费金额切换）；客户页 T2 行标签＋全部/有欠款/新客户筛选（本地筛、≤10 页、拉不满写「仅按已加载 N 条筛选」）。
- **产出文件路径**：R3-6 表（15 个内容改动文件）＋本报告纯追加段；checker/套件日志在 `tmp/jade-a03-a05-r3/logs/`，原图在 `tmp/jade-a03-a05-r3/shots/`。
- **待确认**：① `user-detail`（不在白名单）仍用 `jade-stat__label/__value`，为不回退自检只保留这两条兼容规则（Q1 的定向例外，见 R3-8）；② `run-session` S-12（不在白名单）要求 `VIEW_FIELDS` 含 `year/scrollTop`，新页保留了同名字段（另存 periodMonth/gran/mode/trendMode）；③ 真机/多宽度/大字/读屏/键盘/页面真云联调/C 审未采集。
- **下一步**：X 复验（checker 原始输出＋离线复跑＋8 张原图）；A 停止。

### R3-2 命令与原始输出（副本：`tmp/jade-a03-a05-r3/logs/*.txt`）

`node tools/check-t2-lock.cjs`（EXIT=0）：

```text
T2 lock 核对（源 A831E5BA，规则 304 条）

✓ 三胶囊·容器  .jade-kpi-row = .ja-kpis
✓ 三胶囊·单颗  .jade-kpi = .ja-kpi
✓ 三胶囊·标签  .jade-kpi__label = .ja-kpi > span
✓ 三胶囊·数值  .jade-kpi__value = .ja-kpi > strong
✓ 模式切换·轨  .jade-mode = .js-mode
✓ 模式切换·按钮  .jade-mode__item = .js-mode button
✓ 小胶囊/筛选  .jade-choice = .ja-choice
✓ 面板  .jade-main-panel = .ja-panel
✓ 主按钮  .jade-main-primary = .ja-btn-primary

跨页一致（wxml 必须用同一套类）
✓ 账单：统一用 jade-kpi
✓ 订单：统一用 jade-kpi
✓ 统计：统一用 jade-kpi

统计页去旧（不得复用旧账面实现）
✓ 未出现 require('../../../utils/ledger')
✓ 未出现 CONFIG.ledger
✓ 未出现 barLayout(
✓ 未出现 pieLayout(
✓ 未出现 barMidRatio

PASS：实现与 T2 lock 一致
```

```text
node run-consistency.js      EXIT=0  PASS=27  FAIL=0  UNKNOWN=0  (total 27)（K-27 PASS）
powershell selfcheck (5.1)   EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed（pages 194/0、config/cloud contracts 27/0）
pwsh selfcheck               EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-pages.js            EXIT=0  PAGE PASS=194  FAIL=0  (total 194)（原 190 全在＋P-195…P-198）
node run-jade-stats.js       EXIT=0  JADE-STATS PASS=25 FAIL=0 (total 25)（原 21 全在＋JS-22…JS-25）
node run-jade-user.js        EXIT=0  JADE USER PASS=107 FAIL=0 (total 107)（JU-103/JU-106 转绿）
node run-jade-foundation.js  EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-jade-finance.js     EXIT=0  JADE-FINANCE PASS=11 FAIL=0 (total 11)
node run-jade-progress.js    EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-ledger.js           EXIT=0  FEATURE PASS=43 FAIL=0 (total 43)
node run-requests.js         EXIT=0  PASS=67 FAIL=0 DEFECT=0 (total 67)
node run-records.js          EXIT=0  PASS=41 FAIL=0 DEFECT=0 (total 41)
node run-session.js          EXIT=0  PAGE PASS=18 FAIL=0 (total 18)
git diff --check             EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

selfcheck 第 11 项 WARN 明细仍为 `agentCode|seed, …, userList|setStore` 十项——**四条 `statistics|…` 仍缺席**。

### R3-3 T2 目标值 → 实现值 → 改后值（覆盖任务书 §1 全部）

| 项 | T2 目标值（lock 原文） | 实现值 | 改后值（checker/实测） |
| --- | --- | --- | --- |
| 三胶囊·容器 | `display:grid`／`grid-template-columns:repeat(3,minmax(0,1fr))`／`gap:8px` | `.jade .jade-kpi-row` 同值 | ✓ `.jade-kpi-row = .ja-kpis` |
| 三胶囊·单颗 | `padding:14px 10px`／`border-radius:15px`／白底 | `.jade .jade-kpi` 同值 | ✓ `.jade-kpi = .ja-kpi` |
| 三胶囊·标签 | `font-size:12px`／`color:#5D7066` | `.jade .jade-kpi__label` 同值 | ✓ 12px/`#5D7066` |
| 三胶囊·数值 | `font-size:19px`／`font-weight:500`／`margin-top:6px`／`overflow-wrap:anywhere` | `.jade .jade-kpi__value` 同值 | ✓ 长数字换行（Q3） |
| 模式切换·轨 | `display:flex`／`radius:12px`／`padding:4px`／`gap:4px`／`#DFEBE4` | `.jade .jade-mode` 同值 | ✓ `.jade-mode = .js-mode` |
| 模式切换·按钮 | `min-height:44px`／`radius:9px`／`15px`／`500` | `.jade .jade-mode__item` 同值＋`--on` 反色 | ✓ `.jade-mode__item = .js-mode button` |
| 小胶囊/筛选 | `padding:9px 12px`／`min-height:44px`／`radius:10px`／`14px`／`#D7E2DA`/`#5D7066` | `.jade .jade-choice` 同值＋`--on` | ✓ `.jade-choice = .ja-choice` |
| 面板/主按钮 | 不动 | `.jade-main-panel`/`.jade-main-primary` 未改 | ✓ 两条保持 |
| 三页统一 | 账单/订单/统计同一套 `.jade-kpi*`，删旧类 | 三页 wxml 均用 `jade-kpi`；旧串 `jade-ledger-card`/`ledger-cards`、`jade-stat `/`jade-stats `、`jade-stats-summary__cell` 归零 | ✓ 跨页三条全绿 |
| 统计页去旧 | 不得 `utils/ledger`/`CONFIG.ledger`/`barLayout(`/`pieLayout(`/`barMidRatio` | 新 JS 用自绘 `drawBars/drawRing`＋`axisMaxWan` | ✓ 五条全绿（仅兼容注释不含禁用串） |
| 页面内边距 | 账单 18px vs 订单 20px → 统一 18px | `.jade.jade--manage .jade-main-work` 改 `0 18px 20px` | ✓ 统一 18px＋底部 20px |
| 订单列表底部 | `padding-bottom:4px` 贴边 → 留白 | `.jade--manage .jade-orders-list-panel` 改 `18px` | ✓ 不贴边 |
| 金额按月 | 近 6 个月、横向滚动、跨年补上一年、左界追加 | `refreshMoneyWindow`＋`extendEarlierWindow`（`MONTH_WINDOW=6`，年度调用拼装） | P-196：6 列 `2026-04..09`→左越界追加到 12 列 `2025-10..2026-09` |
| 客户按月 | 当年 12 个月、不横滚 | `gran=month` 时 `customerOverview{year}` 传组件 | P-197/JS 通过 |
| P0 消费金额 | 组件受控＋小写别名；页面绑小写 | `onModeTap` 只抛双别名；`selectBucket` 抛 `pointSelect/pointselect`；`onToggleData` 抛 `showData/showdata` | JS-11/JS-22 通过；原图 `r3-stats-customer-spend` |

### R3-4 用例迁移（原 ID 只增不减；逐条「原语义→新语义→等价/更强」）

| 原 ID | 原语义（旧页） | 新语义（T2 页） | 等价/更强理由 |
| --- | --- | --- | --- |
| P-95 | 进入只发 moneyOverview；同页双图；无 annualOverview | 只发 moneyOverview 月请求；两画布（柱+环）；零 annualOverview/ledgerList | 直接指向新页数据源；「零旧请求」为更强守卫 |
| P-98/P-107/P-108 | barSlots 命中层＋气泡坐标数学/夹取 | `barColumns`＋按 x 映射 index、读数行、越界 clamp 首末列；无 hitBar/translateX | 保留「点选读数/不越界」语义；读数为新 T2 主路径 |
| P-113 | barSlots 覆盖 100%＋data-index 命中 | 31 个日期桶一一对应＋x→index；无 hitBar | 新结构下覆盖同一语义 |
| P-104/P-124 | 年模式 12 月份份数字＋柱宽/中线 0.62 | 按月近 6 个月 6 列＋3 档轴（`axisMaxWan`）＋横向滚动；零未来桶 | Q4 钉死的新窗口语义；旧中线常量退场 |
| P-105 | 结余/收支/待确认旧摘要＋「当前待确认」 | 三 `.jade-kpi`（收入/支出/当前待确认）＋hero「收支差额」 | 保留格式/文案红线；新增 kpi 结构断言 |
| P-114 | 折叠条退场＋图例/排行 nowrap | 新页无 statsCollapsed；排行/构成 nowrap；kpi 值 `overflow-wrap:anywhere` | 旧 nowrap 换成 T2 锁值语义 |
| P-115/P-117/P-118 | 环图可点/坐标命中/内径比 | 环图与构成行一一对应；0 值不进环图/行；占比≈100%；无 pieLayout/hitPie | 以「同源一致」为更强断言；坐标交互按 T2 收敛 |
| P-116 | 柱顶不压读数带/气泡 top | `axisMaxWan` 按桶值取整、读数行单位万元、无旧读带常量 | 轴与柱高同源；旧带常量退场 |
| P-103/P-156 | 区域顺序/页面级滚动/下拉 | 新区域顺序（hero→kpi→mode→趋势→构成→口径）；json 页面级下拉；横向图表 scroll-view 无 refresher/pull-ball；下拉重取当前模式恰一次 stop | 保留 R5 语义；区分「横向滚动」与「内嵌垂直刷新」 |
| P-186/P-187 | 旧两处分段开关/排行展开+nextCursor | `.jade-mode`＋hero 两枚 `.jade-choice`；排行默认前 5＋「查看全部 N 位」自动拉全；CURSOR_EXPIRED 回第一页折叠；历史客户不可点 | T2 结构；「自动拉全」为新交互，历史/过期复位红线不变 |
| P-190…P-192（R2 段） | R2 两行分段/客户摘要/0 值图例 | 新页模式 `.jade-mode`、客户三 kpi、0 值不进环图/行 | 原 ID 保留、断言升级到 T2 页 |
| P-195…P-198（新） | — | T2 结构/近 6 个月滚动/客户筛选/三页同类 | 覆盖 R3 四条新增验收 |
| JS-11 | 组件 camelCase 事件/内部 setData | 受控：`modeChange/modechange`＋`showData/showdata` 双发；父页未回传前不改 mode | P0 改法；原语义等价＋受控更强 |
| JS-12 | `setupPeriod/loadMoney` 竞态 | `setData({periodMonth})` 后两次 `loadMoney`，后发 2026-09 为准 | 新 API 等价竞态守卫 |
| JS-18/JS-19 | 四条字面量/R5/K-27 | 不变（新页仍四条字面量、json 页面级下拉、零 ledgerList 回落） | 原样保持 |
| JS-20/JS-21 | D8 点选/令牌 | 点选保留＋小写别名；令牌迁移保持 | 原 ID 保留、断言扩到双别名 |
| JS-22…JS-25（新） | — | P0 消费金额切换、近 6 个月滚动、hero 两块、三页同类 | 覆盖 R3 四条新增验收 |

（`run-jade-user` 未改：X 已把 JU-103 改断 `jade-kpi--selected`、JU-106 改断统一类；A 本轮只让它们转绿，107/0。）

### R3-5 原图清单（模拟器；目录 `C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a03-a05-r3/shots/`）

| 文件 | 字节 | SHA256 | 画面 |
| --- | ---: | --- | --- |
| `r3-stats-money.png` | 24369 | `011299B029DD35EB7DEB11D7A4439CD8BA6B98148B9976156B6B59E98F3F7BEC` | 统计-金额：hero 经营统计＋大数值＋两枚 choice＋三 kpi＋.jade-mode＋按日分组柱 |
| `r3-stats-monthly.png` | 25182 | `1DD71C50DE2C24C68B4D461685DD7A4EB6A40D06AFB1E4E684A1F919BB5543D1` | 统计-金额按月：5月—10月·近 6 个月（横向滚动窗口） |
| `r3-stats-customer.png` | 23218 | `9246C526E02C8F9D2AD7264B2186A3B8A11209762E304E6ED1A404A1263ADA4A` | 统计-客户：三 kpi（位/¥）＋客户趋势（人数） |
| `r3-stats-customer-spend.png` | 22521 | `0552F4697CC0BB784450C6797CDAA14A7E440F22B904AF7FB8BB70ECAE9C6169` | 消费金额切换后：受控生效、单位元（P0 实证） |
| `r3-users.png` | 29879 | `4E9DFD3EC25D7FE7170BB9189C0B195D13EEB59D55ADFC100E277A16051EF472` | 客户页：筛选胶囊全部/有欠款/新客户＋T2 行标签 |
| `r3-users-debt.png` | 29399 | `EB6D7A1806D2A8589F904B28F714BC494E62CECAD627CBA17C5FEBD3CB827BB7` | 有欠款筛选态（本地筛） |
| `r3-summary.png` | 27758 | `0C4485A140B68CA032600F3619FEB62246893870B8675AF86C0E90D42AC59C99` | 账单三胶囊统一 `.jade-kpi` |
| `r3-requests.png` | 22831 | `C1C1D33DC7CEDB768466F95E510D5019B9CC57167ACDCD2580EF3D1C1D833B15` | 订单三胶囊统一 `.jade-kpi` |

（全部为微信开发者工具模拟器 automator 连接出图；真机未采集。出图脚本 `tmp/jade-a03-a05-r3/capture-r3.js`，读数 `shots/facts-r3.json.txt`。）

### R3-6 改动文件（绝对路径 · 字节 · SHA256；LF 无 BOM）

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js` | 28426 | `9C63BD995DCEB7249600FADF9BEC5CE11DCB05FC560F15B7DA63235E135867D5` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml` | 9745 | `6DD92DB8EA739DCC0BF49F7F352C16DEAB2614CEACCDEBE0A0553056870337E0` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxss` | 3992 | `286B39B105CA7177759D71A1E8AEED9FEAFB68C0E617E214B83F2935428A2549` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.json` | 262 | `33AACD310D14F876C3396046B8465489FD4EC80E6ADF3FE2DB93309232652587` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 27798 | `EAB9957D91F65638E388CC65D62AB05BDC96FEE6900F26FB05D0BDAA234CDB70` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/summary/summary.wxml` | 11565 | `3EC5972C28D3085C7B57790749D06F709C1619897A3CFFE1B0758036BF13FAAF` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/staff/requests/requests.wxml` | 7777 | `31402539692E2262E4852FD5BE108298DA4E7EBF3F94598C288794608A6A15CC` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.js` | 16350 | `6ACFC22BF5A170D616AA728E3F2A5A151448572F4EC767E4A62C1D2C3A787789` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxml` | 3123 | `3C5E4D16DD32900C8D9B1B18A1DBA4A04043A74A4ED3DC16C2E9FBE9FC49CA68` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/customer-trend/customer-trend.wxss` | 3077 | `1A3F431653E07F3799D8DB739EE64F1369082490862A5911D0F8A4503157E155` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.js` | 14697 | `3A60B67ACFBB1D4CC5966838EDEC80DE21367E1AADF4645578E36B6767D99879` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxml` | 8162 | `9C8A2B23F0EF3742EE555CF3AF62FB4BE336DC27D7D37470866E74FE12BFA2D5` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/users/users.wxss` | 3600 | `8DE33F7753C2AC00C5D27F8F658845A648F1F83AC92C838535FBAB1CD280E862` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js` | 35693 | `8F7E9BF1830F969B17CE48E1F865B67EE31C6F3D59D61D79C72BA89B69D3F563` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 451051 | `8E261544E3AA1E5057BE8E0C1F0E084E7FEF4CF56B65B045B671D1484179F7E4` |

（`pages/finance/summary/summary.wxss`、`pages/staff/requests/requests.wxss` 在白名单内但本轮零改动；报告本身为第 16 个改动文件，字节/完整 SHA256 由 X 按文件复算。）

### R3-7 前缀与自指

- 追加前文件：306760 字节 / SHA256 `2AEF3254880C1D3F55EFC96B1CEEAD31DF39707D9F9162095461820AC539438D`（A05-R2 交回版）。本轮为纯追加；追加后复算前 306760 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

### R3-8 未采集与备注

- **Q1 定向例外**：`styles/jade.wxss` 物理删除了 `jade-stat*`/`jade-ledger-card*` 的卡片与选中规则；但 `pages/admin/user-detail/user-detail.wxml`（不在白名单）仍使用 `jade-stat__label/__value`，全删会让 selfcheck 第 7 项 WARN=2 并造成该页视觉损失。只保留这两条兼容规则（已注释）；其余旧类已删。若 X 要彻底清，需另给 user-detail 白名单迁移。
- **S-12 兼容**：新页 `VIEW_FIELDS=['periodMonth','year','gran','mode','trendMode','scrollTop']`，保留旧 `year/scrollTop` 键以让不在白名单的 `run-session` S-12 不回退；新键不含 loading/error/canvas。
- **Q3 与长数字**：kpi 值按 lock `overflow-wrap:anywhere` 换行（如真云 `¥11,027.00` 折两行），不做单颗变宽。
- **Q2 本地筛**：筛选胶囊在「全量拉到 hasMore=false」后筛；≤10 页仍拉不满时行内写「仅按已加载 N 条筛选」；口径＝`total_debt>0`／本月注册（Asia/Shanghai）。
- 未采集照挂：真机、320/375/430、系统大字/读屏/键盘、页面真云联调（本轮仅模拟器读真云数据）、C 独立审查。

---

## JADE-03-A05-R3-R1 定向退修 · 三页胶囊金额口径（D1）＋ 清 user-detail 旧类（D2）（A · 2026-10-07）

### R3R1-1 四行交回（COORD-06）

- **做了什么**：D1 按 T2 `money()` 口径改三页胶囊金额——统计页新增 `plainMoney(cents)`（千分位、去整数尾零、不带 `¥`），`moneyKpis()` 收入/支出与客户模式「消费合计」改取分字段重排（`incomeCents/expenseCents/consumptionCents`），hero 大数值仍 `¥＋两位`、人数胶囊仍「位」；账单/订单原有展示已是同口径，本轮只补机器断言。D2 清 `user-detail` 旧类：`user-detail.wxml` 摘掉 `jade-stat__label/__value`、`styles/jade.wxss` 旧两条物理删除、wxml 只留 `.jade-cd-cell__*` 页面局部类；同批声明（含 `margin-top:8px`）逐字迁到全局层同名类（落位原因＝P-56 硬门，见 R3R1-3/R3R1-8）。另出客户详情 before/after 对照原图：像素差=48，全部落在状态栏时钟与真时间戳，三格与标签行零差。
- **产出文件路径**：R3R1-6 表（6 个内容改动文件绝对路径/字节/SHA256）；原图见 R3R1-5；checker/套件日志在 `tmp/jade-a03-a05-r3/logs/r3r1-*.txt`；本报告为第 7 个改动文件（纯追加段）。
- **待确认**：D2 的声明落位与任务书 §2.1.1 字面（「照搬进页面局部类」）不同——`run-pages` P-56 硬查「在用页面一律不许出现页级字号」且 `SCALE_PAGES` 含 `pages/admin/user-detail/user-detail.wxml`；字面做法实测 `P-56 FAIL … 在用页级字号=pages/admin/user-detail/user-detail.wxss:26, :66`、`PAGE PASS=194 FAIL=1`（原始输出在 `tmp/jade-a03-a05-r3/logs/r3r1-run-pages-literalD2.txt`）。现方案＝同一批声明、类名换成 `.jade-cd-cell__label/__value`、留在 `styles/jade.wxss` 全局层；check-t2-lock 三条新断言全绿＋P-56 绿＋像素对照零差。若 X/需求方要字面落位，需先给 P-56 的 user-detail 例外或改 `SCALE_PAGES`（均不在本包白名单）。
- **下一步**：X 复验（checker 原始输出＋离线复跑＋三页/详情三张原图）；A 停止——不部署、不提交、不接下一包。

### R3R1-2 命令与原始输出（副本：`tmp/jade-a03-a05-r3/logs/r3r1-*.txt`）

```text
node tools/check-t2-lock.cjs   EXIT=0  PASS：实现与 T2 lock 一致
  ✓ styles/jade.wxss 不含 jade-stat__label / jade-stat__value / jade-ledger-card
  ✓ user-detail.wxml 不再用 jade-stat__*
powershell selfcheck.ps1       EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
pwsh selfcheck.ps1             EXIT=0  FAIL=0  WARN=1  RESULT: offline checks passed
node run-consistency.js        EXIT=0  PASS=27  FAIL=0  UNKNOWN=0  (total 27)（K-27 PASS）
node run-pages.js              EXIT=0  PAGE PASS=195  FAIL=0  (total 195)（原 194 全在＋P-199；P-56 PASS「在用页级字号=无」）
node run-jade-stats.js         EXIT=0  JADE-STATS PASS=27 FAIL=0 (total 27)（原 25 全在＋JS-26、JS-27）
node run-jade-user.js          EXIT=0  JADE USER PASS=107 FAIL=0 (total 107)（X 的文件，本轮零改动）
node run-jade-foundation.js    EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node run-jade-finance.js       EXIT=0  JADE-FINANCE PASS=11 FAIL=0 (total 11)
node run-jade-progress.js      EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node run-jade-statistics.js    EXIT=0  JADE-STATISTICS PASS=27 FAIL=0 (total 27)
node run-cases.js              EXIT=0  PASS=40  FAIL=0  DEFECT=1  (total 41)（DEFECT 为既有待拍板，不计回归）
node run-features.js           EXIT=0  FEATURE PASS=25  FAIL=0  (total 25)
node run-ledger.js             EXIT=0  FEATURE PASS=43  FAIL=0  (total 43)
node run-requests.js           EXIT=0  PASS=67  FAIL=0  DEFECT=0  (total 67)
node run-records.js            EXIT=0  PASS=41  FAIL=0  DEFECT=0  (total 41)
node run-services.js           EXIT=0  PASS=11  FAIL=0  DEFECT=0  (total 11)
node run-session.js            EXIT=0  PAGE PASS=18  FAIL=0  (total 18)
git diff --check               EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

selfcheck 第 11 项 WARN 明细仍是 `agentCode|seed, …, userList|setStore` 十项——**四条 `statistics|…` 仍缺席**。

### R3R1-3 目标值 → 实现值 → 改后值

| 项 | 目标值（任务书／T2 `money()`） | 实现值 | 改后值（实测／读图） |
| --- | --- | --- | --- |
| D1 统计胶囊·收入 | `11,027`（千分位、去整数尾零、不带 `¥`） | `plainMoney(view.incomeCents)`（`ledger-stats.js:67-74`、`:335`） | 真云 `11,027`，第一颗单行（`r3r1-stats-money.png`；放大裁片 `crop-stats-kpi.png`） |
| D1 统计胶囊·支出 | `2,002.23` | `plainMoney(view.expenseCents)`（`:336`） | `2,002.23` 单行 |
| D1 统计 hero | `¥9,024.77`（带 `¥`、两位小数；不动） | `heroValue: view.balanceText`（`:314`，未改） | `¥9,024.77` |
| D1 统计胶囊·待确认/人数 | 计数＋「笔」；人数「位」 | `view.pendingText + ' 笔'`；客户模式 `' 位'` | `1 笔`；详情页与客户页「位」保持 |
| D1 客户模式·消费合计 | `700`（`money()` 口径） | `plainMoney(view.consumptionCents)`（`:506`） | JS-26 夹具 `700`；真云图客户模式三 kpi |
| D1 账单三胶囊 | 同口径 | `summary.js` 既有 `money()`（R3 已是，未改） | `11,027 / 2,002.23 / 9,024.77` 单行（`r3r1-summary.png`） |
| D1 订单三胶囊 | 计数（统一 `.jade-kpi`） | R3 已是，未改 | `1 / 0 / 1` 单行（`r3r1-requests.png`） |
| D2 user-detail 三格 | 摘旧类、视觉零变化 | wxml 去 `jade-stat__*`；声明逐字留 `styles/jade.wxss` 的 `.jade .jade-cd-cell__label/__value`；页级 `.wxss` 无字号 | before/after 像素差=48（仅状态栏时钟＋「当前欠款截至 …19:25→19:26」真时间戳），三格（`0 笔／0 升／¥0.00`）与标签行像素零差 |
| D2 旧类彻底清 | jade.wxss 不含 `jade-stat__label/__value/jade-ledger-card`；user-detail.wxml 不含 `jade-stat__` | 物理删除＋摘类 | check-t2-lock「旧类彻底清」4 条全绿（FAIL=0） |

### R3R1-4 用例迁移（原 ID 只增不减；逐条「原语义→新语义→等价/更强」）

| 原 ID | 原语义 | 新语义 | 等价/更强理由 |
| --- | --- | --- | --- |
| P-105 | 金额摘要千分位两位小数＋「当前待确认」不得写本月/本期 | 三胶囊＝`money()` 口径（无 `¥`、无 `.00` 尾零）＋结余「收支差额」/「当前待确认」红线 | 口径升级到 D1；红线断言更多（无 ¥/去尾零），含原断言 |
| P-191 | 客户三胶囊含「消费合计 ¥700.00」 | 「消费合计 700」（`money()`）＋人数「位」＋hero「当前在册」 | 结构与人数口径不变，金额口径升级 |
| P-199（新） | — | 三页胶囊值无 `¥`、无尾零、长度 ≤9（单行代理）；hero 以 `¥` 开头；订单页用 `jade-kpi` | 覆盖 D1 新增验收 |
| JS-26（新） | — | 页面级：大额夹具 `11,027 / 2,002.23 / hero ¥9,024.77`＋客户 `700 / 48 位`；静态断言 `plainMoney` 三处取数、`moneyKpis` 不引用 `incomeText/expenseText` | 覆盖 D1（含口径与单行） |
| JS-27（新） | — | D2：user-detail.wxml 无 `jade-stat__`；共享样式零旧类；声明迁全局层同名类；user-detail.wxss 页级字号/字重零出现（剥注释后查，同 P-56 口径） | 覆盖 D2（含 P-56 冲突防回归） |
| 其余原 ID（JS-01…JS-25 除去上述、P-01…P-198 除去 P-105/P-191） | 原样 | 原样（本轮未改语义） | 全部在场且 PASS |

### R3R1-5 原图清单（微信开发者工具模拟器 · automator；目录 `C:/Users/180423/WeChatProjects/miniprogram-7/tmp/jade-a03-a05-r3/shots/`）

| 文件 | 字节 | SHA256 | 画面 |
| --- | ---: | --- | --- |
| `r3r1-stats-money.png` | 24326 | `55FA75DB206C45448008DFEA7003BD75B0F0B33A0417A851E7291074DBE977B3` | 统计-金额（真云 2026-10 期）：第一颗胶囊 `11,027` 单行（原坏样例 `¥11,027.0 / 0` 消失）；`2,002.23`、`1 笔`；hero `¥9,024.77` |
| `r3r1-summary.png` | 27745 | `801408AA0C7B28514A2A888096A0AF0E0A898FEE3139DAC9C7F3A96A996ADE89` | 账单三胶囊 `11,027 / 2,002.23 / 9,024.77` 单行 |
| `r3r1-requests.png` | 22802 | `0AEDF2697657D706AADEE0EF215931DEF799DB7F7CCA3050380E92C6CCB355F1` | 订单三胶囊 `1 / 0 / 1` 单行 |
| `r3r1-user-detail-before.png` | 27585 | `B8D1693E5ED65DE34020B60F1A68CBC35EBE19A8F1506DB573BDD80F2904F961` | 客户详情（D2 前＝R3 版式）：三格 `0 笔 / 0 升 / ¥0.00` |
| `r3r1-user-detail-after.png` | 27586 | `8B95B1AA563A95D69EFB135230F5AFBC55CA30194BBC0BD5580A05603EEECD15` | 客户详情（D2 后）：同一客户 `5ff1e872…`，三格与 before 像素零差（差 48px 全在状态栏时钟与真时间戳 19:25→19:26） |

（before 图由临时把 D2 三处还原为 R3 版式后抓取、抓完立即复原；复原后复跑 check-t2-lock PASS、run-pages P-56 PASS、run-jade-stats 27/0。出图脚本 `tmp/jade-a03-a05-r3/capture-d2.js`，读数 `shots/facts-r3r1.json.txt`，对照裁片 `shots/crop-cells-{before,after}.png`、`shots/crop-stats-kpi.png`。真机未采集。）

### R3R1-6 改动文件（绝对路径 · 字节 · SHA256；LF 无 BOM）

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.js` | 28898 | `7FD0D8069D51521B16A33E1B8920664F9A1574E1A83B065E434780142B0DF200` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/user-detail/user-detail.wxml` | 9476 | `12ABC13AA67D3F654E038F53C573848AFFE51CCDE998F363D7AE53C8F62E3767` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/admin/user-detail/user-detail.wxss` | 2562 | `E76E754C08CE5ED127D03D392461B46B4F7D03683389F6AF21677494CC37CC9E` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss` | 27831 | `12CF823E8216281C71CA8A75092010B226CFA5E89F4EEF29F621B5C9DC1380F8` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 453893 | `F1CEEB91CF94338603D4466C69DCB4C3A804BF253D0901AEBF4904DD62895D04` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js` | 39355 | `64AA76B020DD6FDE09869D84940999D4D7A4979B63705AA78ACED1A99E467985` |

（对照 R3 交付：`ledger-stats.js` 28426→28898、`run-pages.js` 451051→453893、`run-jade-stats.js` 35693→39355、`styles/jade.wxss` 27798→27831；`user-detail.{wxml,wxss}` 由 R3 的「未改」变为本轮新增改动。`summary.wxml`＝11565/`3EC5972C…`、`requests.wxml`＝7777/`31402539…` 与 R3 交付一致＝本轮零改动。报告本身为第 7 个改动文件，字节/完整 SHA256 由 X 按文件复算。）

### R3R1-7 前缀与自指

- 追加前文件：323238 字节 / SHA256 `2DE5D303CEB73D4E40D08789DE0C61B75CEA77AD258634A53760C132154DE05D`（A05-R3 交回版）。本轮为纯追加；追加后复算前 323238 字节 SHA256 仍为该值。
- 本段无 BOM、CRLF=0、无行尾空白；交回文件总字节/完整 SHA256 由 X 按文件复算（本段含自身字节数属自指）。

### R3R1-8 未采集与备注

- **D2 落位冲突（唯一偏离，定级：举证）**：任务书 §2.1.1 字面要求把旧声明「照搬进页面局部类」，与 `run-pages` P-56 的既有硬门互斥——P-56 断言 `在用页级字号=无`（注释原文：「R3-C-03：页级 .wxss 的字号不参与解析 —— 在用页面上一律不许出现」），而 `SCALE_PAGES`（run-pages.js:1378）含 `pages/admin/user-detail/user-detail.wxml`，即 user-detail 是「在用页面」。字面做法实测：`P-56 FAIL`（`在用页级字号=pages/admin/user-detail/user-detail.wxss:26, :66`；`PAGE PASS=194 FAIL=1`），与「run-pages 原 ID 只增不减全绿」验收冲突。现取**保门解**：声明逐字（含 `margin-top:8px`）留在全局层、类名换成 `.jade-cd-cell__label/__value`；旧类名物理清除、页面级字号零出现、P-56 与 check-t2-lock 双绿、before/after 像素零差。请 X 定夺是否接受（如需字面落位，请另裁 P-56/`SCALE_PAGES` 例外）。
- `ledger-stats.wxss` 的 `.jade-stats-*` 页级字号（R3 遗留、非在用页面）在 P-56 里只报「提醒」不拦，本轮未动。
- 真实数据口径说明：X 已用真云逐桶探针核实 10-02 收入 ¥11,002.00／支出 ¥2,000.00，D2（R3 版）取轴/柱高算法正确，本轮未动该逻辑。
- 未采集照挂：真机、320/375/430、系统大字/读屏/键盘、C 独立审查；本轮模拟器读数取自真云数据，但真机验收仍未发生。
