# 第 6 轮独立审查报告（C）

审的提交：**`6594c96`**（第 6 轮收口：B 交付五块 + 云函数重部署哈希闭环）；HEAD 即本笔
审查时间：2026-09-29 01:0x
审查范围：① 记账"管理端确认"才入账（`confirmed` 全链路）② 终止（原"停单"）新终态状态机 ③ 订单筛选/排序（服务端）④ 颜色三档 + 红档 ⑤ 手动记账（右下角 FAB）＋ X 的"哈希闭环"声明

---

## 结论摘要

- **【必须改】0 条 ／【建议改】3 条 ／【存疑】1 条**
- **一句话：可放行**（3 条建议改全不阻塞）。五块的高风险点我逐条核过：`confirmed !== false` 的"老数据缺字段=已确认"语义成立、客户端与超限判定三处都带上了确认过滤、"看不到却挨罚"已堵住；终止状态机完整（终态、不可逆转、admin-only、记账拒绝）；筛选排序全在服务端、`from/to` 是闭区间、`order` 白名单无注入、普通用户静默降级；色值单一来源、红档优先实现正确；FAB 与代录路径的权限与"不收 openid"纪律全部成立。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -3
6594c96 第 6 轮收口（B 交付五块）+ 云函数重新部署并哈希闭环 + 派 C 审第 6 轮
331155f X：手动记账改回"要做"（入口=右下角加号）+ "停单"落成订单级终态（一句话可回退）
b87d687 X：第 6 轮需求再更正 —— 微信收款/手动记账撤回；标红口径 + 三处 UI 位置落成任务书

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；八套件 18 / 20 / 66 / 11 / 43 / 41 / 7 / 14 → 220 例
  [PASS] == 6. Secret scan ==（Select-String fallback 仍有效）
  [WARN] shiftList|all, shiftList|add 无页面调用（已知）
  FAIL=0  WARN=1

$ node tools\local-test\run-requests.js  → PASS=43  FAIL=0
$ node tools\local-test\run-records.js   → PASS=41  FAIL=0
$ node tools\local-test\run-pages.js     → PAGE PASS=66  FAIL=0
```

与 X 给的基线（`FAIL=0 WARN=1`、220 例）一致。`git status --porcelain` 审查开始时为空。

---

## 二、逐块核对（任务书 1️⃣~6️⃣）

### 1️⃣ "确认入账"全链路 —— 语义、可见性、权限、幂等都对（4 处过滤都带上了）

| 检查点 | 结论 | 证据 |
| --- | --- | --- |
| **缺字段 = 已确认**（老数据兼容） | ✅ | 三处过滤都是 `confirmed: _.neq(false)`：`oilRecord.list`、`oilRecord.totalDebtFor`、`oilRequest.totalDebtFor`、`userList.debtReport`（账面三段之一）。Mongo `$ne:false` **匹配缺字段的文档**（mock 的 `isMatch` 同样：`doc[key] !== false` 对 `undefined` 为真）—— 两边语义一致 |
| **客户端看不到待确认** | ✅ | `oilRecord.list`（客户"我的记录/余量"）带 `confirmed: _.neq(false)`；未确认显式写 `false`（`oilRecord:260`） |
| **超限只算已确认**（"看不到却挨罚"堵住） | ✅ | `oilRequest.totalDebtFor`、`oilRecord.totalDebtFor`、`userList.debtReport` 全部 `neq(false)` |
| **autoConfirmed 判定** | ✅ | `const autoConfirmed = !operator \|\| caller.role === ADMIN`（`oilRecord:247`）→ 客户自记（无 operator）**已确认**（立即可见）；staff/finance 代录 **待确认**；**老板本人录的直接已确认**。普通用户传 `userId` 走不到代录分支（`if (operator)` 才进，`oilRecord:173`），**绕不过去** |
| **confirmRecord 权限** | ✅ | `userList` 的 `if (!isAdmin) return FORBIDDEN` 门在 `:208`，`pendingRecords`（`:354`）与 `confirmRecord`（`:384`）都在门后 —— **只给 admin**；`finance` 过不了（F-01 口径一致） |
| **幂等性** | ✅（有一处小瑕疵见下） | 重复确认**不会重复计数**（欠款是算出来的，flag 翻转不产生新行）；但会**覆盖 `confirmed_at`**，第一次确认的时间被冲掉 —— 审计细节，建议"已确认就跳过写时间"（一行），不单独成条 |
| **镜像订单状态** | ✅ | `confirmRecord` 把 `request.confirmed` 置 true（`userList` 内，带 `requestUpdated` 回执）；记账完成时也镜像 `confirmed` + `debt_amount`（`oilRecord:283-285`） |
| **结清作废解锁窗口**（R4-S-01 落地） | ✅ | `settleDebt` 现在把 `debt_unlock_until: 0`（`userList:301-307` 附近 diff），与 895a851 定案一致 |

### 2️⃣ "终止"状态机 —— 完整，无缺口

- **终态**：`TRANSITIONS[TERMINATED] = []`（`oilRequest` 状态机），`done/cancelled/terminated` 三个终态并列 —— **done 不能被终止**（`TRANSITIONS[DONE] = []`）✅
- **可达路径**：`pending → terminated`、`accepted → terminated` 都成立（`TRANSITIONS` 表）✅
- **谁能终止**：`if (status === TERMINATED && caller.role !== ADMIN) FORBIDDEN`（`oilRequest:438`）—— **只给老板**；客户端与 staff/finance 都过不去 ✅
- **客户撤单不受影响**：`isOwnerCancel = isOwner && status===CANCELLED && req.status===PENDING`（`oilRequest:430-431`）—— 客户只能撤"自己还没被受理的单"，与"终止"语义（管理端强制中止）**分开** ✅
- **软语义**：终止只改 `status` + 留痕 `status_logs`，**没有物理删** ✅；终止后的单**不能再记账**（`oilRecord:196-198`）✅

### 3️⃣ 筛选 / 排序 —— 服务端做，参数干净

- **服务端筛**：`parts` 数组 → `_.and(parts)` → `where()`（`oilRequest` 的 list 分支），**不是拉回来前端过滤** ✅
- **时间区间 = 闭区间**：`_.gte(from)` / `_.lte(to)`，两端都含。页面换算（`requests.js:71-79`）：今天 = `[当天零点, 当天零点+DAY-1]`（= 23:59:59.999），7 天 = `[今天-6天, 今天末]`，本月 = `[1号零点, 今天末]`，自定义 = `dayStart/dayEnd`。全部是**绝对毫秒时间戳**（`new Date(y,m,d).getTime()`）—— 跨月/跨年/时区都不会漏（本地零点换算成 epoch 后，服务端按 epoch 比较）✅
- **排序无注入**：`String(event.order||'')==='asc' ? 'asc' : 'desc'` —— 白名单，传别的值一律 desc ✅
- **越权**：普通用户 `scope:'all'` → `parts[0] = { user_openid: OPENID }` 静默降级（`wantAll && handle` 才放全量）✅；传 `status/from/to/order` 都只影响他自己的单 ✅
- **关键词**：先转义再 `db.RegExp`（`oilRequest` list），服务端过滤；`userList` 的用户搜索同样转义且**admin 门内**（按昵称或手机号搜，结果仍脱敏下发）✅

### 4️⃣ 颜色三档 + 红档 —— 单一来源，红优先成立

- **色值单一来源**：`THEME.statusPending/statusConfirmed/statusPlain/statusAlert` 全在 `utils/config.js:35-42`；`chipOn` 用 `THEME.primary`；`utils/status.js` 的 `orderRowStyle` 从 config 取色 —— 页面与 WXSS **零色值字面量**（我扫过 `7EDA84/D93025/FFF4E5` 只出现在 config 与既有 app.wxss 类里）✅
- **一张表**：三档底色在 `orderRowStyle` 单点实现（done → confirmed ? 白 : 黄；其余透明），加状态只改 `utils/status.js` 一处 ✅
- **红档优先级**：`decorate` 里 `alert = unfinished || debt_amount > 0`（未完成 = 待接/已接/完成但未确认）；`orderRowStyle` 对 alert 行加 `color:statusAlert` —— **内联色覆盖类色 → 红优先于黄/白/透明** ✅；用户列表行另有 `border-left:8rpx solid statusAlert`（`users.js` `rowStyle`，`debt>0 || settled>0`）✅
- **口径锚定**：K-13（terminated 枚举）/ K-14（CONFIRM_VIEW 两端一致）都进了机器检查（契约套件 14/14）✅

### 5️⃣ 手动记账（右下角 FAB）—— 入口与代录路径都对

- **FAB 只在内部岗位可见**：`showFab: role !== CONFIG.ROLE.USER`（`requests.js:182`），`role` 来自 `roleOf('staff')` —— 空/未知角色兜底成 user → **不显示** ✅（即便显示了，云函数照样拒，隐藏 ≠ 权限）✅
- **位置/尺寸/配色全从 config.FAB 取**（`size 104rpx / right 32 / bottom 180 / plusSize 60 / bg / fg`，`requests.js:160-167` + wxml `style="{{fab.*}}"`），页面不写死 ✅
- **代录路径**：`oilRecord.add` 只认 `requestId`（申报单 id）或 `userId`（用户文档 id），**不收 openid** —— 全仓 `event.openid / event.user_openid` **ZERO 命中**；`targetOpenid` 一律来自 DB 查回 ✅
- **谁能录**：`operator = canRecordForCustomer(caller)`（staff/finance/admin）；收款/欠款/方式只有 operator 分支能写（`oilRecord:221-239`），**普通用户填不了钱**（传了也不读）✅
- **落账确认**：内部岗位录的默认 `confirmed:false` 待确认，**老板本人录的直接已确认**（同第 1️⃣ 块）✅

### 6️⃣ X 的"哈希闭环"声明 —— 无法独立复验（如实）

`docs/76` 记的 `oilRecord 99235E8A / oilRequest D04D44C5 / userList 1A6A8988` 与 `git show --stat 6594c96` 的三个函数改动**对得上**（本笔确实改了这三个函数），但"云端回下载与本地逐字节一致"这一句**我没有云环境访问权、C 线也不跑部署工具，不能自己验** —— 已按要求写进"我没能验证的事"，留给 A 下轮云端对账时复验。

---

## 明细

### R6-C-01 【建议改】页面内联样式"回潮"：5 处字面量 `style="display:flex;flex-wrap:wrap;"`，A-13 收口口径与 `docs/80` 的记录都过期了

- 位置：`pages/staff/requests/requests.wxml:13 / 24 / 35 / 44 / 266`（字面量）；另有数据驱动的 `style="{{item.statusStyle}}"`（`:73`）、`style="{{item.style}}"`（`users.wxml:10` 待入账黄底）、`style="{{item.rowStyle}}"`（`users.wxml:69` 红条）、FAB 的 `style="{{fab.*}}"`（`requests.wxml:279`）。
- 现象：`docs/80` §八 的"页面侧内联样式 97 → 0"是 A-13 的收口结论，本轮 B 写 WXML 时**重新引入了字面量内联样式**（布局类，`display:flex;flex-wrap:wrap` 完全可以是一个类）。数据驱动的 `style="{{…}}"` 与底部条同构（值来自 config/status.js，可接受），但字面量那 5 处应当收编。
- 期望：字面量布局样式落成类（归 **A** 的 `.wxss`，同 A-13 手法）；`docs/80` 补一行"第 6 轮新增数据驱动 style 绑定 N 处 + 字面量 5 处待收编"，别让"97→0"变成误导。
- 建议归属：**A**（收编）+ **X**（记录）。

### R6-C-02 【建议改】财务打开用户页时，"待入账"卡片把"没权限"显示成"没有待确认的记账"

- 位置：`pages/admin/users/users.js:67-81`（`loadPending` 的 `catch` 直接 `setData({ pending: [] })`）；`cloudfunctions/userList/index.js:354`（`pendingRecords` 对 finance 返回 `FORBIDDEN`，因为它在 `:208` 的 admin 门后）
- 现象：`summary` 对 finance 放行 → 财务可以打开用户页 → `loadPending` 被拒 → 卡片显示"**没有待确认的记账**"。这是把"没权限"显示成"没数据" —— 和当年 `docs/70` U-02（"没有匹配的用户"）同一类，那一次后来专门修过。
- 期望：像 `loadList` 的 `forbidden` 标记一样，给 `pendingRecords` 加个"无权限"态（或前端只在 `role === admin` 时渲染这张卡，反正隐藏≠权限、拦截在云函数）。
- 建议归属：**B**（前端一处）。

### R6-C-03 【建议改】"待入账"列表固定 50 条、无分页无总数 —— 待确认超过 50 条时，最旧的永远看不见

- 位置：`cloudfunctions/userList/index.js` `PENDING_LIMIT: 50`（`:38`）+ `pendingRecords` 的 `.limit(50)`；`users.js` 的卡片标题只有 `待入账（{{pending.length}}）`。
- 现象：`pending.length` 是"本次拉到的条数"而非"总数"；一旦待确认堆积超过 50 条，**最旧的记录永远不出现在确认界面** → 永远待确认 → 客户侧永远看不见那笔账。
- 期望：`pendingRecords` 回一个 `total`（`.count()` 一次），卡片显示"待入账（共 N 条，显示最近 50）"；或至少补"还有 N 条没显示"的提示。
- 建议归属：**B**（云函数一行 + 页面一行，低优先）。

### R6-S-01 【存疑】订单红档的"欠相关"用的是**完成时镜像快照**，两处红档的数据源不同

- 位置：`pages/staff/requests/requests.js:89`（`alert = unfinished || Number(item.debt_amount) > 0`，`debt_amount` 是记账完成时镜像到订单上的快照）；`pages/admin/users/users.js`（用户列表红条用 `debt > 0 || settled > 0`，**实时**数据）。
- 现象：① 第 6 轮**之前完成的老订单没有镜像字段** → 永远不进红档；② "该单完成时欠款为 0、之后才欠"的单 → 也不红，而它的用户行是红的。订单红档（快照）与用户列表红条（实时）是**两个口径**。
- 期望：请 X 确认"欠相关（含已清零/已结清）标红"针对**订单**是否要覆盖老数据（要不要一次性回填镜像），以及两处口径不一致是否有意。若只是"先上线、老单不补"，请在 `docs/05`/`docs/76` 记一笔，别让 A 下轮当成 bug 报。
- 建议归属：**先 X 定口径**。

---

## 我没能验证的事（必须写）

1. **云端哈希闭环**：`99235E8A / D04D44C5 / 1A6A8988` 只能确认"本笔改了这三个函数、记录成对"，**云端回下载比对我无法复验**（无云环境访问、C 线不跑部署工具）。留给 A 下轮。
2. **真机**：FAB 位置/尺寸观感（`bottom:180rpx` 会不会压到内容）、筛选条换行排版、三档色与红档在真机上的观感、终止/确认两条新流程的真机走查 —— 全部无真机结论。
3. **云函数运行时行为**：全部结论来自静态阅读 + mock 套件（220 例绿）；未部署、未调真实环境。
4. **老数据画像**：`oil_records` / `requests` 里老数据的 `confirmed` 缺失比例、`debt_amount` 镜像缺失面（R6-S-01）—— 离线查不了，请 A 云端对账时顺带统计。
5. **`pendingRecords` 的 `users.limit(1000)`**：若用户总数将来超过 1000，名字映射会缺人（显示"未知客户"）—— 当前规模无碍，留个记号。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-29 01:0x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`6594c96`**
工作区状态：审查开始时 `git status --porcelain` 为空；收工时只多出本报告 `tasks/review-r6.md`
