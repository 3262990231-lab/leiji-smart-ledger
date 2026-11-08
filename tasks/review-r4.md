# 第 4 轮独立审查报告（C）

审的提交：**`cbee226`**（修滑动死区）＋ 其上一笔 **`9357193`**（第 4 轮收口）＝ 本轮代码全集；当前 HEAD = **`c693704`**（只多一条文档提交，`git diff cbee226 c693704 -- pages components utils tools cloudfunctions app.wxss app.json` 空输出）
审查时间：2026-09-28 23:4x
审查范围：欠款"临时解锁一个月"（`unlockDebt` / `debt_unlock_until`）／ B-17 数据库侧聚合（`oilRecord` / `oilRequest` / `userList` + mock 聚合管道）／ 手势滑动 + `.page--swipe` 死区修复 ／ 新 UI 口径（主页最右）／ X 的两句声明（云端哈希闭环、P-62 负向对照）

---

## 结论摘要

- **【必须改】1 条 ／【建议改】3 条 ／【存疑】1 条**
- **一句话：带条件放行** —— 临时解锁的判定顺序、到期边界、权限与"不碰不该碰的"全部核对正确，滑动判定 13 组复现全对、死区修复与负向对照都成立；**但 B-17 的两条 group 聚合管道没有 `.limit()`，真云上聚合默认只回 20 组**，客户超过 20 个时账面总额会静默漏算、结清金额可能被高估 —— 这是"本地全绿、上云才炸"的那类问题（R4-C-01，必须改）。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -6
c693704 X：滑动通过入账 + 第 5 轮派活（A 云上收口 / C 补审第 4 轮 / B 待命）
cbee226 修滑动死区（需求方报："中间不能划俩边"）+ 管理端一起查过
4fa8d0f X：云函数重新部署并闭环 + 需求方两条口头处置入账
9357193 第 4 轮收口：主页最右 + 滑动切换、欠款"临时解锁一个月"、B-17 聚合落地（187 例全绿）
866d51e X：第 4 轮拍板入账 + 上网学习的方案结论 + A/B 任务书
b44d576 X：C 第 3 轮审查入库 + A 的第 3 轮交付入库 + 修 R3-C-01/C-02

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；8 个套件全过（越权 18 / 功能 19 / 页面 59 / 服务 11 /
         申报 30 / 记录 32 / 探针重试 7 / 配置契约 12）→ 188 例
  [PASS] == 6. Secret scan ==（Select-String fallback 仍有效）
  [WARN] shiftList|all, shiftList|add 无页面调用（已知）
  FAIL=0  WARN=1

$ node tools\local-test\run-pages.js
  PAGE PASS=59  FAIL=0  (total 59)
```

与 X 给的基线（`FAIL=0 WARN=1`、`PAGE 59`）一致。

---

## 二、逐项核对（任务书 1️⃣~5️⃣）

### 1️⃣ 欠款"临时解锁一个月"—— 逻辑对，但我从"结清×解锁"组合里挖出一个口径空洞（R4-S-01）

**判定顺序（`cloudfunctions/oilRequest/index.js` 新增段，我逐行读过）**：

```
我的欠款 myDebt = totalDebtFor(OPENID, caller.debt_settled_total)   ← 结清走"求和 − 已结清"，min 0
if (myDebt >= 2500) {
  if (unlockUntilMs(caller) <= Date.now()) → 拒          ← 没解锁/已到期：拦
} 否则放行                                              ← 解锁未到期：放
```

- **两种解除没搞混**：结清在 `totalDebtFor` 的减法里，解锁在时间判定里，两条路径互不干扰；`W-23`（超限没解锁拒）/`W-24`（解锁放行）/`W-25`（到期又拒）三条用例全绿。
- **到期边界明确**：`unlockUntilMs(caller) <= Date.now()` —— **正好等于 `now` 的那一刻算到期**（拦）。这是有明确归属的边界，不是"差一毫秒不确定"。
- **权限**：`unlockDebt` 在 `userList/index.js:197` 的 `if (!isAdmin) return FORBIDDEN` 门后面（`list / setActive / settleDebt / unlockDebt` 都在这个门里）→ **只给 admin**；`finance` 过不了（`F-01` 绿：财务看得见账面、碰不了用户管理动作）。
- **没动不该动的**：`unlockDebt` 只写 `debt_unlock_until` + `debt_unlock_at` + `updated_at`（`userList:319-328`），**不碰流水、不改 `debt_settled_total`**（diff 逐行核对）。
- **天数来源**：`utils/config.js` 的 `debt.unlockDays: 30` ↔ 云函数 `DEBT_UNLOCK_DAYS: 30` 两个副本，有 **K-12** 机器对账（一致性套件 12 条全绿）；页面用 `{{unlockDays}}`，文案不写死数字（`users.wxml:78-87`）。按钮只在 `debt >= limit 且未在解锁期` 时出现（`users.js` `canUnlock`），已解锁显示"已临时解锁至 X"。
- **挖到一个口径空洞 → R4-S-01【存疑】**：`settleDebt` **不清空 `debt_unlock_until`**（`userList:284-291` 只更新 settled 两个字段）。于是"解锁期 30 天内先结清、后来又欠到 ≥2500"的用户，**仍处解锁状态**、照样能申报。代码行为自洽（两种解除独立生效），但 `docs/76` / `docs/05` **没写这个组合怎么算** —— 需求方要的是"结清即重置解锁"还是"解锁窗口独立跑"，没人拍过。

### 2️⃣ B-17 聚合等价性 —— 算法等价，但**没有 `.limit()`，真云默认截断 20 组（R4-C-01，必须改）**

**等价性核对（逐个比对旧 JS 求和 vs 新管道）：**

| 处 | 旧 | 新 | 等价？ |
| --- | --- | --- | --- |
| `oilRecord.totalDebtFor` | 拉回 ≤1000 条 JS 求和 | `match(user_openid).group(_id:null, $sum)` | ✅ 等价，且**去掉了 1000 条上限**（更好）；`_id:null` 单行，不受截断影响 |
| `oilRequest.totalDebtFor` | 同上 | 同上 | ✅ 同上 |
| `userList.debtReport` ①每客户欠款和 | 全表拉回 JS 累加 | `group(_id:'$user_openid', $sum)` | ⚠️ 算法等价，**但结果行数 = 有流水的客户数 → 超 20 组会被真云截断** |
| `userList.debtReport` ②每客户已结清合计 | 全表拉回 JS 累加 | `group(_id:'$_openid', $sum)` | ⚠️ 同上，**结果行数 = 用户总数 → 超 20 组被截断** |
| `userList.debtReport` ③本月收款 | 只算 `recorded_at instanceof Date && >= 月初` | `match(recorded_at >= 月初).group(_id:null, $sum)` | ✅ 等价（`gte` 含月初那一天；`_id:null` 单行）。`debt_amount` 全部以 `Number()` 写入（`oilRecord:98`），`$sum` 无字符串分歧 |
| mock 支持面 | —— | 生产用到的算子只有 `match(含 eq/gte)` + `group($sum)`，mock 的 `isMatch` 支持 `eq/neq/gte`、`Aggregate` 只认 `match→group→$sum`（不认识就**抛错**） | ✅ 生产**没有**用到 mock 不支持的算子（我逐个 pipeline 核过） |

**R4-C-01 的完整证据链**：

1. 生产代码三处聚合管道**都没有 `.limit()`**（全仓 `Select-String '\.aggregate'` → `userList:99/103/107`、`oilRecord:123`、`oilRequest:126`，后接 `match/group/end`，无一调 `Aggregate.limit`）。
2. 真云的默认上限：微信官方社区的专文标题即《[云函数端Aggregate聚合操作limit默认20条限制](https://fuwu.weixin.qq.com/community/develop/article/doc/000624c67c8b48611dba2b12058c13)》；CloudBase 手册明确写"**聚合则在小程序端和云函数端默认都为20条**（自定义没有上限…）"（[w3cschool·云开发数据库性能与优化](https://m.w3cschool.cn/cloudbasehandbookpro/cloudbasehandbookpro-v6fn389p.html)）。两个独立来源一致。
3. 本地 mock 的 `Aggregate.end()`（`tools/local-test/mock-cloud.js:115-162`）**不模拟这个默认 20 上限** → 本地永远全绿，坑只在上云后出现。
4. `docs/05:109` 里 X 把调研的"端上限 20 / 云函数端 1000"理解成"与我们 `LIST_LIMIT:20` / `SCAN_LIMIT:1000` 对得上" —— 但 `SCAN_LIMIT` 是**普通查询**的上限，**聚合的默认 20 没有被任何代码接住**。

- 影响面（不是只有账面页）：`debtReport` 是 `summary`、`settleDebt`、用户列表 `total_debt` 三处的共同底座。**欠款客户 >20 个时**：① 账面总额、用户列表欠款**漏算**（只回前 20 组）；② 更糟的是 `settledRes` 被截断后，第 21 个之后的用户 `settled` 取不到 → 他们**已结清的金额被丢掉** → 欠款**高估**、甚至"结清"操作算出来的 `cleared` 也是错的（`settleDebt` 用同一个 `byUser`）。
- 期望：`debtRes` / `settledRes` 两条管道各加 `.limit(1000)`（**零风险**：即便默认上限传闻不实，显式 limit 也无害）；同时建议 mock 的 `Aggregate` 把"默认 20 条"也模拟出来（否则这类坑永远测不到）；**round-5 A 的"云端聚合 = 本地求和"对账必须用 >20 个欠款客户的数据对**，用两三个账号对账会误绿。
- 建议归属：**B**（改代码 + mock）。⚠️ 改完必须重新部署（云端现在跑的是旧版，`docs/76:20` 记着）。

### 3️⃣ 滑动 + 死区修复 —— 判定全对，负向对照属实，还剩一条刘海机型的横向死区

**我的复现（`utils/swipe.js` × 内存事件，13 组，未改文件）**：

```
fuel 左滑100px      -> about -> /pages/user/service/service   ✅
about 左滑 / 右滑   -> home / fuel                            ✅
home 右滑           -> about                                  ✅
home 左滑 / fuel 右滑（边界）-> (none) 不循环                 ✅
位移69px            -> (none)（<70）                          ✅
竖滑为主(横70/纵200)-> (none)（1.5 倍率挡住）                 ✅
600ms               -> (none)（>500ms）                       ✅
斜滑 横100/纵66     -> 跳（66×1.5=99 ≤ 100）                  ✅  边界值归属明确
斜滑 横100/纵67     -> (none)（67×1.5=100.5 > 100）           ✅
admin 在 fuel 页滑  -> (none)（角色守卫）                     ✅
空角色              -> 跳（兜底 user，与全局口径一致）        ✅
```

三条阈值**只写在 `utils/swipe.js` 顶部一处**（70 / 1.5 / 500，任务书说"阈值是不是只有一处" → 是，且 `1.5→1.8` 的下一轮调整就是改一个常量）。接线只在 **3 个 user 页**（`onTouchStart/onTouchEnd`），非 user 页面零接线。

**死区修复**：`.page--swipe { min-height: calc(100vh - 120rpx) }`（`app.wxss:24-38`）—— 三页根容器都带该类（`home/request/service.wxml:2`）；`120rpx` = `NAV.barHeight`（我复算：`height=120 bar=120`）。**P-62 负向对照我自己复现了**（内存副本去掉中间页的类）：

```
真文件:            pass=true  missing=[] height=120 bar=120
去掉中间页的类:     pass=false missing=[pages/user/service/service]   ← 红，且点名到页
```

X 的这句声明**属实**。

**但还挑出一条残留死区 → R4-C-02【建议改】**：`min-height` 只减了 `120rpx`，**没减 `env(safe-area-inset-bottom)`**。底部条的真实顶边在 `100vh - 120rpx - safe-area`（`bottom-nav.js` 的 `padding-bottom: env(safe-area-inset-bottom)`），而滑动容器底边在 `100vh - 120rpx` —— 带 home indicator 的机型（iPhone X 及以后，safe-area ≈ 34pt ≈ 68rpx）上，两者之间有一条 **safe-area 高的横向条带**：不在容器里（touchstart 不触发）、也不在底部条上。P-62 的正则只抓数字（`([0-9]+)rpx`），`env()` 缺了它不红。修法：`calc(100vh - 120rpx - env(safe-area-inset-bottom))`，并让 P-62 把 `env(safe-area-inset-bottom)` 一起断。归 **A**（`.wxss`）+ B（用例）。

### 4️⃣ 新 UI 口径

- `utils/config.js:61`：`user: ['fuel', 'about', 'home']` —— **主页最右、加油第一格** ✅（注释引了需求方原话"我希望主页在最右边"）。
- 非 user 页面（记账/订单/账面/用户）**没有** `onTouchStart/onTouchEnd` 接线（我全仓扫过，只有 3 个 user 页有）→ 不会响应滑动 ✅。
- `index.js` 本轮**没被碰**（`9357193`/`cbee226` 的 28 个文件里没有它）；`P-49`（finance/admin→账面、staff→订单、user→加油）在 59 例套件里 PASS，我另跑过套件 ✅。

### 5️⃣ X 的两句声明

1. **"云函数部署后回下载哈希与本地逐字节一致"**（`docs/76:20`，`2D5E8BB1`/`7D8F4D85`/`97FD4B7A`）：记录本身写得不含糊（有部署前旧哈希、部署后新哈希、`--remote-npm-install` 参数）。**但这一句我无法独立复验** —— 我没有云环境访问权、C 线也不跑部署工具；本地能做的只有"确认三个函数名的本地代码与 `git show` 一致、记录成对存在"。真实性留给 round-5 A 的云端对账。→ 写进"我没能验证"。
2. **"P-62 负向对照做过：去掉中间页的类 → 红；恢复 → 绿"**：**我复现了，属实**（见第三节，红且点名到页）。

---

## 明细

### R4-C-01 【必须改】`userList.debtReport` 两条 group 聚合管道没有 `.limit()`，真云默认只回 20 组

- 位置：`cloudfunctions/userList/index.js:99-101`（`debtRes`）、`:103-105`（`settledRes`）
- 现象 / 证据：见第二节第 2️⃣ 的完整证据链（生产无 `.limit()`、两个外部来源、mock 不模拟上限、`docs/05:109` 的误对）。
- 期望：两条管道加 `.limit(1000)`；mock 的 `Aggregate.end()` 模拟"默认 20"；round-5 云端对账用 >20 欠款客户的数据。
- 建议归属：**B**（改完需重新部署，云端当前还是旧版）。

### R4-C-02 【建议改】`.page--swipe` 没减 safe-area，刘海机型底部有一条 safe-area 高的横向滑动死区

- 位置：`app.wxss:24-38`（`.page--swipe`）、`components/bottom-nav/bottom-nav.js:24`（`padding-bottom: env(safe-area-inset-bottom)`）
- 现象 / 证据：容器底边 = `100vh − 120rpx`，底部条顶边 = `100vh − 120rpx − safe-area` → 中间 gap 高 = safe-area（≈68rpx @ iPhone X）；`P-62` 只断数字、不断 `env()`。
- 期望：`min-height: calc(100vh - 120rpx - env(safe-area-inset-bottom))`；P-62 加断 `env(safe-area-inset-bottom)`。
- 建议归属：**A**（`.wxss`）+ **B**（用例）。

### R4-C-03 【建议改】两处注释小错（一行的事，但会误导下一个维护者）

- 位置与现象：① `app.wxss:33` 注释写"用例 `P-61` 会对着 config 核这个数" —— 实际核这个数的是 **P-62**（P-61 是"临时解锁按钮"用例，见 `run-pages.js:1417`）；② `utils/config.js:120` 注释写"天数只写这一处" —— 实际有**两个副本**（`config.debt.unlockDays` ↔ `userList` 的 `DEBT_UNLOCK_DAYS`），靠 K-12 对账。
- 期望：① P-61 → P-62；② "天数只写这一处" → "天数两份副本，K-12 在看（云函数独立打包读不到 config）"。
- 建议归属：**X**（文档/注释，谁顺手谁改）。

### R4-S-01 【存疑】"结清过又新欠"组合：解锁窗口跨结清继续有效，口径没人拍过

- 位置：`cloudfunctions/userList/index.js:284-291`（`settleDebt` 不碰 `debt_unlock_until`）、`cloudfunctions/oilRequest/index.js`（只查 `unlockUntilMs`）
- 现象：解锁期 30 天内"结清 → 又欠到 ≥2500"的用户仍处解锁态、可继续申报。代码行为自洽（结清走减法、解锁走时间，互不干扰），但这是"两种解除"叠加的边界组合，`docs/76`/`docs/05` 无口径。
- 期望：请 X 找需求方要一句 —— "结清要不要同时清掉未到期的解锁"。两种答法都是一行改动（要么 `settleDebt` 顺手清 `debt_unlock_until`，要么维持现状并在 `docs/05` Q-3 记一笔）。
- 建议归属：**先 X 定口径 → 再派 B**。

---

## 我没能验证的事（必须写）

1. **云端哈希闭环**：`docs/76:20` 的"回下载比对一致"我无法独立复验（无云环境访问、C 线不跑部署工具）。只能确认记录成对、参数写明。留给 round-5 A。
2. **聚合 20 组截断的实测**：我只有两个外部来源 + 代码事实（无 `.limit()`），**没有 21+ 用户的真实环境跑一遍**。R4-C-01 的修法（`.limit(1000)`）在任何解释下都零风险，所以按【必须改】报，但"真云实测"请 A 在对账时补。
3. **真机滑动**：死区修复后需要需求方**再划一次**（中间页左右两侧、屏幕下半部、刘海机型的底部条带）——`cbee226` 的提交说明自己也写了"真机待复验"。我无真机。
4. **滑动与表单输入的冲突**：加油页的输入框横滑误触（页内注释说靠阈值压住），以及弹键盘时的表现 —— 离线判不了，归真机。
5. **云函数运行时行为**：全部结论来自静态阅读 + mock 套件；未部署、未调真实环境。
6. **财务数据的历史一致性**：B-17 上线后老数据（B3 之前可能存在的非数字 `debt_amount`？我核过写入路径全是 `Number()`，但**存量数据**我没法离线查）→ 请 A 在云端对账时顺带扫一眼 `debt_amount` 的类型分布。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-28 23:4x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`c693704`**（代码基线 = `cbee226`，已用 diff 核实两者代码一致）
工作区状态：审查开始时 `git status --porcelain` 为空；收工时只多出本报告 `tasks/review-r4.md`
