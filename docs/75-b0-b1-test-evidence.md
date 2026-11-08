# 线 B · B0 / B1 测试证据

> ## ⚠️ 署名与独立性说明（**先读这一段**）
>
> 按 `docs/40` 第 4 条铁律，本文**本应由独立的「测试 agent」采集**。
> 实际执行时，`spawn_agent` 派出的 subagent **收不到任务书载荷**
> （症状与 `docs/80` 5.4 记的四次对照实验完全一致：回了话、零产出），
> 因此**下列命令与输出由主控（线 B）亲自采集**。
>
> 结论分两层，别混：
> - **证据本身可靠**：都是原样贴的命令与输出，没有润色。
> - **独立性不达标**：不是第三方采集。**一次真正的独立测试仍然欠着**。
>   （补偿手段见第三节的对抗探针 —— 那是针对性的反证，不是独立审查。）

**采样环境**：Windows，Node.js `v24.21.0`，自检脚本运行于 Windows PowerShell（经 `powershell -NoProfile`）。
**采样时间**：**2026-09-27 22:50 ~ 22:52**。结论只对应该时间点的文件状态（`git status` 见下）。
**没验证的**：微信开发者工具编译、云开发部署、真机 —— 本文件一个字都没证明它们。

---

## 一、文件状态快照（采样时刻）

```
$ git status --porcelain=v1
 M app.json
 M cloudfunctions/login/index.js
 M cloudfunctions/oilRecord/index.js
 M cloudfunctions/shiftList/index.js
 M cloudfunctions/userList/index.js
 M docs/10-tech-design.md
 M docs/71-line-a-verify.md          <- 线 A 的文件，不是线 B 改的
 M pages/admin/users/users.js
 M pages/admin/users/users.wxml
 M pages/user/home/home.js
 M pages/user/home/home.wxml
 M tools/local-test/mock-cloud.js
 M tools/local-test/run-pages.js
 M tools/selfcheck.ps1
 M utils/config.js
?? cloudfunctions/serviceList/
?? docs/73-line-b-worklog.md
?? docs/74-b0-b1-review.md
?? docs/75-b0-b1-test-evidence.md
?? pages/user/service/
?? tasks/line-b-b0-b1-contract.md
?? tools/local-test/run-services.js
```

> `docs/71` 同时被改，是因为**线 A 在另一个对话里并行工作**（它负责 `docs/70/71/80`）。
> 两条线的文件归属不重叠，见 `docs/72` 第 3 节。

---

## 二、离线自检（11 项）

```
$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1

== 1. JS syntax (node --check) ==
  [PASS] checked 23 files, 0 failed

== 2. JSON validity ==
  [PASS] checked 16 files, 0 invalid

== 3. Route files declared in app.json ==
  [PASS] all 6 pages have .js and .wxml
  [WARN] no per-page .wxss (styles must come from app.wxss): 1 pages

== 4. Document references (NN-*.md) ==
  [PASS] all 17 referenced docs exist

== 5. Cloud functions ==
  [PASS] checked 5 functions, all have index.js + exports.main + package.json
  [PASS] no ADMIN_OPENIDS whitelist in cloud functions (admin check single-sourced)

== 6. Secret scan (mini program side) ==
  [PASS] no secret-like strings in pages/ utils/ app.js

== 7. WXML class coverage ==
  [PASS] checked 7 wxml files, every class is defined in some wxss

== 8. project.config.json ==
  [PASS] cloudfunctionRoot = cloudfunctions/

== 9. Local cloud-function cases (mock) ==
  [PASS] privilege/boundary: PASS=17  FAIL=0  DEFECT=3  (total 20)
  [PASS] features: FEATURE PASS=19  FAIL=0  (total 19)
  [PASS] pages: PAGE PASS=19  FAIL=0  (total 19)
  [PASS] services: PASS=10  FAIL=0  DEFECT=0  (total 10)

== 10. Compile-risk static checks (WXML / WXSS / usingComponents) ==
  [PASS] checked 7 wxml files, all tags balanced
  [PASS] checked 7 wxss files, braces balanced
  [PASS] no custom components declared (nothing to check)

== 11. Front-end -> cloud function action mapping ==
  [PASS] checked 9 front-end call actions, every one is implemented
  [WARN] implemented but never called by a page (dead feature?): shiftList|all, shiftList|add

========================================
FAIL=0  WARN=2
RESULT: offline checks passed
Still NOT verified: DevTools compile, cloud deploy, real device,
and the docs/50 cases that need a live cloud environment.
selfcheck EXITCODE=0
```

**两条 WARN 为什么留着（不许"顺手消掉"）**：

| WARN | 原因 | 归属 |
| --- | --- | --- |
| `no per-page .wxss: 1 pages` | 新增的 `pages/user/service/` 没有独立 `.wxss`，样式全部复用 `app.wxss` | **线 A 的任务（A4）**。线 B 不许碰 `.wxss`，所以只能报，不能改 |
| `shiftList|all / add` 无页面调用 | 本期不做排班页面（`docs/72` B6），功能保留、加注释说明 | 已知登记项（`docs/70` P-01） |

---

## 三、四个用例套件（逐个跑，记退出码）

```
### node tools/local-test/run-cases.js
  PASS=17  FAIL=0  DEFECT=3  (total 20)
  EXITCODE=0
### node tools/local-test/run-features.js
  FEATURE PASS=19  FAIL=0  (total 19)
  EXITCODE=0
### node tools/local-test/run-pages.js
  PAGE PASS=19  FAIL=0  (total 19)
  EXITCODE=0
### node tools/local-test/run-services.js
  PASS=10  FAIL=0  DEFECT=0  (total 10)
  EXITCODE=0
```

> `DEFECT=3` 是 `docs/80` 5.8 里**等你拍板**的已知缺陷（`is_active` 假开关、
> 给不存在的员工排班），**不是本次改动引入的回归**。它们在本轮前后都是 3 条。
> 页面套件从 16 条涨到 19 条、新增 services 10 条，是本轮 B1 新增的。

### 3.1 `run-services.js` 全文输出（新套件，没有历史可以对比，所以贴全）

```
case   result  detail
-----  ------  ------------------------------------------
S-01   PASS    no OPENID -> UNAUTHORIZED (identity comes from the context only) -> UNAUTHORIZED
S-02   PASS    only items whose is_active is not false are returned -> ids=s1,s3,s4 total=3
S-03   PASS    a missing is_active field counts as active (console-made docs are not lost) -> ids=s1,s3,s4
S-04   PASS    sorted by sort_order ascending (10, 30, 40) -> sort_order=10,30,40
S-05   PASS    pagination: page 1 of 2 per page has hasMore, page 2 does not -> p1=s1,s3 hasMore=true | p2=s4 hasMore=false
S-06   PASS    pageSize is capped at 100 -> pageSize=100
S-07   PASS    an unknown action is rejected (there is no write action at all) -> INVALID_PARAM, rows=4
S-08   PASS    payload exposes no openid and no price/cost field -> keys=_id,name,category,spec,unit,remark,sort_order
S-09   PASS    an empty collection yields an empty page, not an error -> list=0 total=0 hasMore=false
S-10   PASS    reading never mutates the collection (read-only proof) -> rows before=4 after=4

========================================
PASS=10  FAIL=0  DEFECT=0  (total 10)
```

---

## 四、否定结论必须带命令（"没找到"最容易出错）

```
$ rg -n "ADMIN_OPENIDS" cloudfunctions
  (no output) -> 0 hits, rg exit code 1 = not found

$ rg -n "'admin'|'staff'|"admin"|"staff"" pages
  (no output) -> 0 hits
```

> 第二条命令是**故意用引号做正则**，把单引号与双引号两种写法都覆盖到；
> 两条**排除了注释里的文字**会被一起扫到 —— 所以线 B 在写注释时刻意不写这两个字面量，
> 免得检查器被自己的注释喂出假阳性（本轮真踩过一次，见第五节 R-03）。

---

## 五、检查器自己要先被检查（负样本）

**目的**：证明新加的那条判据**会红**，不是永远绿的摆设。
**做法**：往 `cloudfunctions/oilRecord/index.js` 尾部追加一行白名单常量 → 跑自检 → **按字节还原**。

```
before: bytes=4424 sha256=6E78C198AA38FA2AFEA038370AF0AD885923839036636D7006F9C33F0452EC2B
probe injected
    [FAIL] ADMIN_OPENIDS reappeared in 1 function(s) (oilRecord); admin check must stay single-sourced on users.role - see docs/73 B0 contract
  FAIL=1  WARN=1
  RESULT: NOT READY (fix FAIL items)
probe EXITCODE=1
after : bytes=4424 sha256=6E78C198AA38FA2AFEA038370AF0AD885923839036636D7006F9C33F0452EC2B
restored byte-identical: True
```

**结论**：判据会红（`FAIL=1` / 退出码 1），且探针**按字节还原**（前后 SHA256 完全一致）。

---

## 六、B0 对抗探针：白名单删掉以后，权限还守得住吗

`docs/50` 的越权用例覆盖的是"普通用户"，**没有覆盖"被停用的管理员"**——
而那恰好是这次改动动到的那一行。所以另写了一个一次性探针（放在 `%TEMP%`，**不进仓库**）。

```
$ node C:\Users\180423\AppData\Local\Temp\b0-admin-probe.js
B0-P1  PASS  普通用户调 userList/list 必须被拒 -> got=FORBIDDEN expect=FORBIDDEN
B0-P2  PASS  被停用的管理员（role=admin, is_active=false）也必须被拒 -> got=FORBIDDEN expect=FORBIDDEN
B0-P3  PASS  被停用的管理员调 shiftList/all 也必须被拒 -> got=FORBIDDEN expect=FORBIDDEN
B0-P4  PASS  正常管理员（对照组）必须能过 -> got=OK expect=OK
B0-P5  PASS  正常管理员调 shiftList/all（对照组）必须能过 -> got=OK expect=OK
B0-P6  PASS  数据库里没有记录的 openid 必须被拒（白名单删除后没有旁路） -> got=FORBIDDEN expect=FORBIDDEN
B0-P7  PASS  停用管理员的 login 原样返回数据库角色 -> role=admin（应仍是 admin，拦截发生在动作层）
B0-P8  PASS  未注册 openid 的 login 不给任何角色 -> role="" isRegistered=false

B0 probe: FAIL=0
LIMIT: mock environment. Proves JS logic, NOT real database rules or cloud deploy.
EXITCODE=0
```

> P-04/P-05 是**对照组**：只会拒绝不会放行的检查器，等于什么都没测。
> P-07 顺手暴露一个**不是这次引入**的现象：被停用的管理员登录时前端仍会把他送进管理页
> （每个动作都会被云函数拒），属于 `docs/80` 5.8-6「`is_active` 假开关」那一族，**待拍板**。
> 探针文件停在 `%TEMP%`，**没有进仓库**；要不要固化成常驻用例，见 `docs/74` 的【建议改】。

---

## 七、本文件没有验证的东西（**不许当成已完成**）

- ❌ 微信开发者工具**编译** —— 命令行那条路被"服务端口未开启"拦着（`docs/80` 5.5）
- ❌ **云开发部署** —— `serviceList` 是新函数，**尚未部署**，云端此刻没有它
- ❌ **真机**：新页面 `pages/user/service/service` 没在手机上打开过
- ❌ 真实数据库的**权限档位**与索引（`service_items` 的档位还没在控制台设）
- ❌ `docs/50` 里仍需云环境的 4 条用例
- ❌ 端到端主流程（注册 → 申报 → 受理 → 记账 → 汇总）—— B2/B3/B4 还没写，跑不了

---

## 八、B-11（自制底部固定条）测试证据（2026-09-28 01:1x）

**谁采的**：主控（`tests` agent 因并发槽位已满没能派出）。**代码作者是 `line_b_writer_b11`**，
不是主控 —— 所以这批用例不是自审。独立审查另由 `docs/78` 承担（进行中）。

### 8.1 为跑这批用例，替身扩了两处（`tools/local-test/mock-wx.js`）

| 新增 | 作用 |
| --- | --- |
| `global.Component` 捕获 + `loadComponent()` / `instantiateComponent()` | 让组件 JS 也能在 Node 里跑（属性默认值、`methods`、`lifetimes.attached`、`observers`） |
| `state.navCalls = [{ type, url }]` | 区分 `redirectTo` / `navigateTo`；原 `state.redirects` 保留，老用例不动 |

### 8.2 命令与原始输出

```
$ node tools/local-test/run-pages.js
P-40   PASS    bottom-nav: customer gets home/fuel/about with the theme colours from config -> keys=home,fuel,about selected=1,0,0 icon=/images/nav/home.png//images/nav/home-active.png theme=#7EDA84/#CDCDCD
P-41   PASS    bottom-nav: staff has exactly 订单 + 记录 and never sees 账面/用户/加油 -> keys=order,record selected=record record->/pages/staff/record/record
P-42   PASS    bottom-nav: finance has 订单 + 账面, no record and no user management -> keys=order,ledger ledger->/pages/finance/summary/summary
P-43   PASS    bottom-nav: admin has 订单 + 账面 + 用户 management -> keys=order,ledger,user user->/pages/admin/users/users
P-44   PASS    bottom-nav: unknown/empty role falls back to the customer tabs without throwing -> empty=home,fuel,about unknown=home,fuel,about roleOf=admin/staff/user
P-45   PASS    bottom-nav: tapping another tab uses redirectTo; tapping the current tab does nothing -> current-tap=0 calls=[{"type":"redirectTo","url":"/pages/user/service/service"}] threw=false
P-46   PASS    all seven nav pages declare + render bottom-nav, and the component hardcodes nothing -> pages=ok colour=false icon=false class=false missingIcons=none
PAGE PASS=43  FAIL=0  (total 43)
```

```
$ node tools/local-test/run-cases.js      -> PASS=18  FAIL=0  DEFECT=2  (total 20)
$ node tools/local-test/run-features.js   -> FEATURE PASS=19  FAIL=0  (total 19)
$ node tools/local-test/run-pages.js      -> PAGE PASS=43  FAIL=0  (total 43)
$ node tools/local-test/run-services.js   -> PASS=11  FAIL=0  DEFECT=0  (total 11)
$ node tools/local-test/run-requests.js   -> PASS=30  FAIL=0  DEFECT=0  (total 30)
$ node tools/local-test/run-records.js    -> PASS=16  FAIL=0  DEFECT=0  (total 16)
```

`DEFECT=2` 是 `docs/80` 5.8 里等需求方拍板的老缺陷（`A-10a` 停用账号仍能登录、`B-09b` 给不存在的员工排班），不是本轮回归。

### 8.3 负样本（在 `%TEMP%` 的仓库副本里做，真仓库零写入）

把副本的 `utils/config.js` 里 `byRole.staff` 从 `['order','record']` 改成 `['order','ledger']`：

```
INJECTED
P-41   FAIL    bottom-nav: staff has exactly 订单 + 记录 ... -> keys=order,ledger ...
PAGE PASS=42  FAIL=1  (total 43)
exit=1
CLEANED C:\Users\180423\AppData\Local\Temp\b11-neg-36820
```

证明 P-41 不是恒真断言。副本用完即删；真仓库未被修改。

### 8.4 这一批**没有**验证的

- ❌ 真机渲染：底部条的实际高度、`env(safe-area-inset-bottom)` 在 iPhone 上的表现
- ❌ 微信开发者工具**编译**（命令行那条路被"服务端口未开启"拦着）
- ❌ 组件在真机上 `observers` 的触发时序（替身只模拟了最简单的路径）
- ❌ 字体/图标在 320px 窄屏上会不会挤（`labelSize` 32rpx、三格）

---

## 变更记录

- 2026-09-27 建立：B0 + B1 的命令与输出，含负样本与对抗探针。
- 2026-09-28 01:1x（主控）：追加第八节 —— B-11 底部固定条用例 P-40~P-46（页面套件 36 → 43）、
  `mock-wx.js` 的组件替身、以及"改坏副本必红"的负样本证据。
