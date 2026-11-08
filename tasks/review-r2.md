# 第 2 轮独立审查报告（C）

审的提交：本轮代码改动在 **`b2e64f6`**（第 2 轮 A/B 产出收口）；当前 HEAD = **`e38de79`**（`75067f4` / `e38de79` 两条只加文档，代码与 `b2e64f6` 相同 —— 我已用 diff 核实）
审查时间：2026-09-28 21:5x
审查范围：两条新口径（财务/老板落地=账面、用户第一格=加油）＋ 第 1 轮 `C-01/C-02/C-03/C-05/C-06` 五条修复 ＋ 新增 6 条页面用例（`P-49`~`P-54`）＋ 14 个文件的回归面 ＋ 验 A 的一句话（`99fe94c..e85679a` 代码零改动）

---

## 结论摘要

- **【必须改】0 条 ／【建议改】4 条 ／【存疑】1 条**
- **一句话：可放行**（带 4 条建议改，全部可排队不阻塞）。第 1 轮报的 5 条修复我**逐条独立复现为"已修"**；两条拍板口径落地正确、高亮与落地页一致、未注册分支没被碰坏；6 条新用例里有 3 条真行为测试、3 条是"类名层"字符串测试 —— 局限明确（已在 round-3-b 的计划里，本报告补上具体漏洞清单）。唯一新发现的行为级问题是 C-05 修复的副作用：**兜底高亮的那一格点击无效**（R2-C-02）。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -6
e38de79 X：第 3 轮 A/B 任务书（B 先把适老测试做实）+ docs/76 下一步刷新
75067f4 X：派 C 审第 2 轮（任务书 tasks/round-2-c.md）
02037c6 X：真机首轮反馈入账（A-7 部分完成）+ 一页纸上报材料 docs/94
82e867e docs/76：第 2 轮收口后的状态刷新（最新提交 / A-7 新码 / 第 3 轮下一步）
b2e64f6 第 2 轮 A/B 产出收口：两条口径落地 + C-01/02/03/05/06 修复 + A 的独立复核（页面套件 45 → 51）
e85679a X：第 2 轮拍板落地 + A/B 任务书（可整份贴）

$ git show --stat b2e64f6
 14 files changed, 517 insertions(+), 75 deletions(-)
（components/bottom-nav/bottom-nav.js | 25 +、utils/config.js | 8 +、
  pages/** 7 个 wxml + 1 个 js、pages/index/index.js | 11 +、
  tools/local-test/run-pages.js | 245 行、docs/80 | 207 行）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；8 个套件全过（越权 18 / 功能 19 / 页面 51 / 服务 11 /
         申报 30 / 记录 27 / 探针重试 7 / 配置契约 11）
  [PASS] == 6. Secret scan == → "no secret-like strings（Select-String fallback, no rg）"
  [WARN] implemented but never called by a page: shiftList|all, shiftList|add
  FAIL=0  WARN=1     RESULT: offline checks passed

$ node tools\local-test\run-pages.js
  PAGE PASS=51  FAIL=0  (total 51)
```

与 X 给的基线对照一致（`FAIL=0 WARN=1`、`PAGE 51`）。第 6 项现在**真的跑了**（Select-String 兜底已生效，C-07 的修复我看到了输出）。

---

## 二、第 1 轮结论逐条复验（我自己跑的，不信注释）

| 编号 | 结论 | 我的证据（当前文件 + 我实跑的命令） |
| --- | --- | --- |
| **C-01 已修** | ✅ | `pages/user/home/home.wxml:86` `class="fs-40 fw-700"`（油量）、`:90` `row__value fs-40 fw-700`（余量）、`:13/:25/:87/:88` `muted fs-32`、`:43/:54/:65` `field__label--lg`、`:75` `btn--lg`、`:82` `card__title fs-40`、`:83` `empty fs-32` —— 独立读取当前文件逐行核实（非看 diff）；全仓扫描"低于刻度的类"：**活动页面 0 处**（只剩已废弃的 `pages/staff/schedule` 有 2 处裸 `card__title` 和 1 处裸 `.btn`，不在任何用户路径上，按规矩不报） |
| **C-02 已修** | ✅ | `pages/user/request/request.wxml:66` `tag tag--off tag--xl`（撤销）；`pages/admin/users/users.wxml:41` `tag tag--xl`（搜索）、`:62` `tag tag--xl …`（启用/停用）—— 三处可点字全部 ≥36rpx |
| **C-03 已修** | ✅ | `users.wxml:25/31` `card__title fs-40`、`:26` `muted fs-32`、`:44/45` `empty fs-32`、`:49` `fs-32`（昵称行）、`:51` `tag--lg`（角色标签）、`:53` `muted fs-32`、`:55` `fs-40 debt`（欠款，关键数字达标）、`:27/81` `btn--lg/btn--md`；`service.wxml:16` `tag--lg`、`:23` `btn--md`；`request.wxml:67` `muted fs-32`；**顺带把 `index` / `register` 两个首屏页也修了**（`card__title fs-40`、`field__label--lg`×4、`btn--lg`、`muted fs-32`）—— 超出任务书最低要求 |
| **C-05 已修** | ✅ | 我自己的 mock 复现（未改文件）：`globalRole=admin + active=record → keys=[ledger,order,user] highlighted=[ledger]`；`user@ledger → [fuel]`；`staff@fuel → [order]` —— 不再是"一格都不亮" |
| **C-06 已修** | ✅ | 内存篡改 `NAV.byRole.user=['home','typo']` → `keys=[home]`（**跳过、不抛**）；`finance=['typo','nope']` → `keys=[fuel,home,about]`（整条兜底到用户格）。第 1 轮同样的手法当时是 `THREW: TypeError` |
| C-04 / S-03 | —— | 需求方"之后再说 / 先不管"，任务书明令不报 |
| C-07 / C-08 | —— | X 在 `a9c3df5` 已修：自检第 6 项有 Select-String 兜底（我本轮跑到了 `[PASS]`）；`docs/72` 三处旧口径加了作废标记。**但还有漏网的**（见 R2-C-03） |

---

## 三、两条新口径的核对（重点找漏网之鱼）

**落地正确：**

```
utils/config.js:57-62   user:['fuel','home','about']  finance:['ledger','order']  admin:['ledger','order','user']
pages/index/index.js:56-61  finance/admin → /pages/finance/summary/summary；staff → orders；user(含脏值) → request
```

**一致性连起来看（落地页 ↔ 底部条 ↔ 高亮，全对上）：**

| 角色 | index 落地页 | 该页 navRole→ 实际 keys | navActive | 高亮 |
| --- | --- | --- | --- | --- |
| finance | summary | [ledger,order] | ledger | ledger ✅ |
| admin | summary | [ledger,order,user] | ledger | ledger ✅ |
| staff | requests | [order,record] | order | order ✅ |
| user | request | [fuel,home,about] | fuel | fuel ✅ |

**硬编码落地页全仓扫描（`Get-ChildItem pages -Recurse *.js | Select-String '/pages/…'`）：**

- 命中 `user/home/home` 的只有 `pages/register/register.js:71`（注册成功后跳**主页**）—— 与"用户第一页=加油"不一致，但注册后落地口径文档里**没定义过**，且被 `P-08` 用例锁着 → 记 R2-S-01【存疑】，不判错。
- `users.js:113`（管理员"去受理"→订单页）、`home.js:86`（去加油）、`schedule.js:28` / `workbench.js` 均为废弃页或合理动作，不是漏网。
- `components/bottom-nav`、`utils/nav.js` 里**没有**硬编码旧顺序（`nav.js` 的兜底只认 `byRole`，跟着配置走）。

**未注册分支：** `P-04` PASS（`isRegistered=false → /pages/register/register`）；`register.js` 本轮 diff 只有 `.wxml` 加类名，`.js` 一行没动 → 分支没被碰坏。

---

## 四、6 条新用例是不是"真测试"（本轮重点，逐条定性）

| 用例 | 断的是什么 | 定性 |
| --- | --- | --- |
| P-49 | mock 页面上真的跑 `routeByRole()`，断**实际 redirect 字符串**（4 个角色） | ✅ **真测试**（行为层） |
| P-53 | mock 组件上跑 `attached()`，断 **data.items 的真实 selected** | ✅ **真测试**（行为层） |
| P-54 | 内存篡改 `CONFIG.NAV.byRole` 后跑组件，断"**不抛 + 跳过 + 兜底**"，`finally` 还原 | ✅ **真测试**（且是负向手法，与我第 1 轮的复现手法一致） |
| P-50 / 51 / 52 | 读 **WXML 源文件字符串**，断类名（`fs-40` 出现次数、`tag--xl` 是否在标签片段里、`muted/empty` 是否都带 `fs-*`） | ⚠️ **类名层测试**，能守住"类名附着"，**看不见字号数值** |

**P-50/51/52 的四个具体局限（每条都有证据）：**

1. **不验 `app.wxss` 的数值**：`Select-String tools\local-test\*.js '40rpx|32rpx|font-size'` → 除了 `P-50` 的描述文字里出现"40rpx"字样，**没有任何断言引用 rpx 数值**。把 `app.wxss:127 .fs-40 { font-size: 40rpx }` 改回 `24rpx`，三条用例照样全绿 —— 而第 1 轮报的恰恰是"实际生效字号偏小"。
2. **`weakBodyCount` 名单不全**（`run-pages.js:1023-1027` 只认 `muted`/`empty`）：裸 `card__title`（30rpx）、裸 `.btn`（30rpx）、裸 `row__label`（继承 28rpx）**不在被检名单里**。目前活动页面这几种裸类为 0（我扫过），但将来有人加一张裸 `card__title` 的卡，测试不会红。
3. **P-50 的 `fs40 >= 3` 是"文件里出现次数"**（`run-pages.js:1051`）：`fs-40` 写在注释里也计数；把油量的 `fs-40` 删掉、另给某个标题加一个，仍能凑够 3。
4. **没有负向对照**：这些用例从来没"红过"。P-54 证明了自己的有效性（篡改→断言变红→还原），P-50/51/52 拿不出同等的自我证明。

**建设性替代（同意 round-3-b 的方向，补具体做法）：**

- 把"类名 → 字号"做成**可查询的数据源**：从 `app.wxss` 现解析（只支持本项目实际用的两种选择器：元素 `page`、单类 `.fs-*`，复合选择器直接报错而不是静默跳过），断言两点：① 每个页面用到的每个刻度类都解析出 rpx 值且 ≥ 下限（正文 32、关键数字 40）；② `app.wxss` 的刻度行与解析结果一致（单一数据源，改哪边都红）。
- 加一条**负向对照**：测试框架里临时把某类改小一档 → 断言必须红 → 还原（照抄 P-54 的手法即可）。
- **保留**现在的类名层断言作为第二层：它守"类名有没有附着到正确元素"，解析层守"附着上去的东西到底多大"——两层各管一半，缺一层都会漏。

> 📌 **审查期间的事实注记**：我在收工前跑 `git status` 时，工作区出现了未跟踪文件 `tools/local-test/scale-map.js`（21:47 建立，9298 字节）。粗读其头部：正是上面说的"从 `app.wxss` 现解析字号刻度 + 元素实际字号解析器"，方向正确。**它不是本轮的产物，也不是我建的**（我只写报告）；按轮次协议我不碰它、不把它计入本轮结论，只在这里向 X 报告它的存在，收口时请 X 决定它的去留（看起来是 round-3-b 的先行工作）。

---

## 五、回归面（14 个文件）

- **4 个 `.js` 逐一用 `git diff --unified=0 e85679a b2e64f6` 核对**：
  - `users.js` / `summary.js` / `requests.js`：**只有注释行**改动（"账面 + 订单"顺序说明同步），无逻辑改动 ✅
  - `index.js`：只有 `homeUrlByRole()` 一处逻辑改动（正是拍板要求）✅
  - `config.js`：`byRole` 三个数组重排 + 两行注释 ✅
  - `bottom-nav.js`：+25 行（`resolveKeys` 守卫 + `highlight` 兜底），与任务书要求一致 ✅
- **没加错类**：selfcheck 第 7 项（"每个用到的类都能在某个 wxss 里找到"）PASS；第 10 项（标签/花括号/组件引用配平）PASS；我另扫：活动页面 0 处裸 `card__title` / 裸 `.btn` / 裸 `field__label`。
- **页面侧内联 `style=` 仍为 0**（只剩 `components/bottom-nav` 那 5 处 `style="{{…}}"` 配置驱动，按设计保留）。
- **五层小结**：事实（diff 与当前文件逐行核对）/ 一致（口径与 `docs/76` B-20 拍板一致）/ 完整（守卫、兜底、空态都在）/ 安全（本轮不涉及权限面，前端仍零角色传参）/ 可读（注释同步到位，`resolveKeys` 的注释把"C-06 守卫"标清楚了）。

---

## 明细

### R2-C-01 【建议改】类名层测试看不见字号数值（补数据源 + 负向对照）

- 位置：`tools/local-test/run-pages.js:1012-1114`（`P-50/P-51/P-52` 及 `weakBodyCount` 等 helper）
- 现象：断的是 WXML 源文件里的**类名字符串**，不断"实际生效的字号"；`app.wxss` 把 `.fs-40` 改回 24rpx 用例仍绿。
- 证据：`Select-String tools\local-test\*.js '40rpx|32rpx|font-size'` → 只有 P-50 的**描述文字**含 "40rpx"，0 条断言引用数值；`weakBodyCount`（`run-pages.js:1023-1027`）只认 `muted|empty`；`P-50` 用 `src.match(/fs-40/g).length >= 3`（`:1051`）。
- 期望：按第四节的建设性替代落地（数据源 + 负向对照 + 保留类名层）；round-3-b 已排此项，本报告确认方向并补漏洞清单。
- 建议归属：**B**（测试文件归 B）。落地后请 A 复跑并补一条"改小一格 → 红"的负向记录进 `docs/80`。

### R2-C-02 【建议改】C-05 兜底高亮的"第一格"点不动（选中态 ≠ 当前页，点击守卫误伤）

- 位置：`components/bottom-nav/bottom-nav.js:89`（`highlight = … ? active : keys[0]`）＋ `:93`（`selected = key === highlight`）＋ `:116`（`if (!hit || hit.selected) return;`）
- 现象：进"非本角色"页面时，兜底高亮的格子被标成 `selected`；`onTap` 用 `hit.selected` 判断"点的就是当前格"→ 直接 return。但用户**并不在**那个格子的页面上 —— 于是最显眼、唯一亮着的那个格子**点了没反应**。
- 证据（我的 mock 复现，未改文件）：

  ```
  $ node -e "…wxMock…nav('admin','record') → onTap({key:'ledger'})…"
  keys=[ledger,order,user] highlighted=ledger
  tap highlighted cell ledger -> navCalls=0      ← 点了没反应
  tap non-highlighted order  -> navCalls=1 url=/pages/staff/requests/requests
  ```
- 期望：点击守卫改判"是否当前页"，而不是"是否高亮" —— `if (!hit || hit.key === this.data.active) return;`。这样高亮仍是"兜底视觉"，点击行为回到正常。
- 建议归属：**B**（一行改动 + 给 P-53 补一个"点兜底高亮格能跳转"的断言）。

### R2-C-03 【建议改】`docs/10` 的路由表与 5.1 入口行还是旧口径（优先修：docs/10 是"唯一技术准绳"）

- 位置与现象：
  - `docs/10-tech-design.md:420`：路由表写"已注册→用户进「加油」、**工作人员/财务/老板进「订单」**" —— 与第 2 轮拍板（财务/老板落地=账面）**矛盾**；
  - `docs/10-tech-design.md:436-439`：5.1 入口行——user 写"我要加油 · 了解我们 · 我的记录"（底部条实际是**加油 · 主页 · 了解我们**，且第 2 轮把加油挪到了第一格）；finance/admin 写"订单 · 账面（· 用户）"（实际**账面打头**）。表头已在 `a9c3df5` 改成"底部条"，但三行内容还是旧顺序/旧名字。
- 证据：`docs/10:420`、`docs/10:436-439` 原文（我逐字读过）；对照 `utils/config.js:57-62` 与 `pages/index/index.js:56-61`。
- 期望：路由表一行、5.1 三行同步成第 2 轮拍板后的口径；顺带把 `docs/76`「当前状态」表也刷新（`:16` 最后更新还写着 13:2x；`:19` 离线自检还写着"页面 45"，实际 51 / WARN=1 —— 见 R2-C-04）。
- 建议归属：**X**（文档维护线）。

### R2-C-04 【建议改】`docs/76`「当前状态」表两行过期

- 位置：`docs/76-todo.md:16`（最后更新 13:2x）、`:19`（离线自检：页面 **45**、采样 13:2x）
- 现象：`b2e64f6` 收口后页面套件已 45 → 51，`WARN` 维持 1，`82e867e` 只更新了"最新提交"一行，"最后更新"与"离线自检"两行没跟上。
- 证据：本报告开头的 selfcheck / run-pages 输出（`FAIL=0 WARN=1`、`PAGE 51`）；`docs/76:18-19` 原文。
- 期望：收口时两行一起刷新（含采样时间与"页面 51"）。
- 建议归属：**X**。

### R2-S-01 【存疑】注册成功后的落地页是「主页」，与"用户第一页=加油"口径的关系没定义过

- 位置：`pages/register/register.js:71` `wx.redirectTo({ url: '/pages/user/home/home' })`；被 `P-08`（`run-pages.js:138-153`）锁死为"注册成功跳用户首页"。
- 现象：新用户注册完落在**主页**（看用油提示/记油量），而每天打开小程序时落在**加油页**。两种口径哪个对，`docs/76` / `docs/10` 里**没有**关于"注册后去哪"的条目；本轮任务书也只要求核对"未注册分支没被碰坏"（确实没碰坏），没拍这条。
- 证据：`register.js:71` 原文；`docs/10:420` 只定义 `index` 的分流，`:422` 对 register 只写"填写资料完成注册"；`docs/80:420` 把"800ms 后跳用户首页"记为现状。
- 期望：请 X 找需求方要一句（或者干脆拍"注册后也去加油页，与第一屏一致"）。改起来是一行 + 一个用例期望值。
- 建议归属：**先 X 定口径 → 再派 B**。

---

## 我没能验证的事（必须写）

1. **DevTools 编译 / preview**：没跑。本机 `cli.bat` 存在，但 `netstat` 里 `:9420` 无监听；我只读，不跑构建。`docs/80` §8 的 `CLI_EXITCODE=0 / 101743 Byte` 是历史记录，本轮无新编译结论。
2. **真机四项**：A-7 目前是"部分完成"（需求方口述"大号可以了还行"，四项未逐项确认）。这是**已知项**（任务书说不报），但我如实记录：字号观感、safe-area、textarea 键盘遮挡、5 秒找到"我要加油"，我这边都没有条件验。
3. **云函数运行时行为**：只做静态阅读，未部署、未调真实环境。
4. **负向对照的有效性**：P-50/51/52 至今没红过；我能证明"它们看不见 rpx 数值"（R2-C-01 的证据），不能替它们证明"改小字号它们会红"—— 那正是负向对照要补的。
5. **工作区正在被人写**：审查期间出现未跟踪文件 `tools/local-test/scale-map.js`（非我所建）。我的所有结论取自 HEAD 干净副本 + 我实跑命令；该文件如何与本轮结论交互（会不会让自检变红、会不会跟 P-50/51/52 打架）**我没验**，因为它不在被审基线里。
6. **对比度（C-04）与 `redirectTo` 代价（S-03）**：需求方挂起，不验证、不评论。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-28 21:5x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`e38de79`**（代码基线 = `b2e64f6`）
工作区状态：审查开始时 `git status --porcelain` 为空；收工时除本文件外，多出一个**非我所建**的未跟踪文件 `tools/local-test/scale-map.js`（见 R2-C-01 的事实注记），请 X 收口时一并处理

**交付时刻的工作区快照（21:50，供 X 收口用）**：另一条线（据 `docs/76:24` 是 round-3-b 的 B）在 21:48-21:49 开始改工作区 —— `pages/admin/users/users.wxml`、`pages/staff/record/record.wxml`、`pages/staff/requests/requests.wxml`、`pages/user/service/service.wxml`（各 ±2 行）与 `tools/local-test/run-pages.js`（+211/-76）。这些改动**不在本轮被审基线里，也不是我的**，我只记录、不碰、不评。收工前最后一遍绿门（跑在混合了他人 WIP 的工作区上）：`selfcheck FAIL=0 WARN=1`；`run-cases 18/18 · run-features 19/19 · run-pages 53/53 · run-consistency 11/11`，**全绿**（页面套件从本报告正文的 51 涨到 53，是那条线新加的用例，与本轮结论无关）。本报告正文的 51/51 与全部行号取自 HEAD 干净基线。
