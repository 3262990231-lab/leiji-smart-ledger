# 第 7 轮独立审查报告（C）

审的提交：**`b44fe06`**（第 7 轮订单页收口）；HEAD = **`f80dc94`**（文档提交，`git diff b44fe06..HEAD --stat` 只列 `docs/76`、`docs/77`、`docs/80`、`tasks/round-7-c.md` 四个文件 —— 与任务书 §五 声明一致）
审查时间：2026-09-29 18:5x
审查范围：订单页改版（绿导航 / 圆排 / 订单卡 / 详情大页 / 自定义编辑）＋ `oilRequest.list` 参数补全 ＋ 新增 `updateOrder`（白名单 + `change_logs` diff）＋ 红档改实时（关 R6-S-01）

---

## 结论摘要

- **【必须改】0 条 ／【建议改】3 条 ／【存疑】1 条**
- **一句话：可放行**（3 条建议改全部低优先）。清单上的 10 条我全部独立复现：筛选真服务端、"进行中"只回 accepted（负向对照）、`updateOrder` 拒 status 且库内不动、白名单伪造字段零生效、权限双拒、`change_logs` 真实 diff 且无 openid、红档实时同源且不回填老镜像、金额无镜像返回 null、页面结构与 dirty 刷新机制成立、236 例全绿且没发现"只改测试变绿"；部署哈希与本地逐字节一致（云端侧我验不了，如实记录）。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -3
f80dc94 X：第 7 轮收口文档 —— docs/80 §十九 + docs/76 状态块 + docs/77 注记 + C 任务书附收口 SHA
b44fe06 第 7 轮订单页收口：绿色导航 / 圆排 / 订单卡 / 详情大页 / 自定义编辑
efad999 X：docs/77 头部改"HEAD 以 git log 为准"（避免自指 hash 落后）

$ git diff --stat b44fe06 HEAD
 docs/76-todo.md | 16   docs/77-handover-x.md | 6   docs/80-verification.md | 95   tasks/round-7-c.md | 17
（代码零改动，与任务书声明一致）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；八套件 18 / 20 / 72 / 11 / 51 / 41 / 7 / 16 → 236 例
  [WARN] shiftList|all, shiftList|add 无页面调用（已知）
  FAIL=0  WARN=1

$ node tools\local-test\run-requests.js  → PASS=51  FAIL=0
$ node tools\local-test\run-pages.js     → PAGE PASS=72  FAIL=0
```

与 X 给的基线（`FAIL=0 WARN=1`、236 例）一致。审查开始时 `git status --porcelain` 为空。

---

## 二、清单逐条（每条 = 我自己实跑的命令 + 输出）

### 1️⃣~5️⃣ 服务端筛选 / diff / 拒状态 / 白名单 / 权限 —— 我用项目自带 mock 自写探针复现（未改任何文件）

```
$ node <临时目录>/r7probe.js   ← 复用 run-requests 的加载器（wx-server-sdk → mock-cloud）
[1] inProgress ids=p2 (期望只有 p2)                              ✅ pending/done 没混进来（负向对照）
[2] status 传参 -> code=INVALID_PARAM 库内status=done remark=老备注 ✅ 先拒后读库，库内一字未动
[3] changed=4 logs=remark:旧>新 | items:[...]>[...] | paid_amount:>300 | debt_amount:>0 by_name=店st openid泄漏=false ✅
[4] 伪造字段 -> user_openid=openid_u1 handler_name="" confirmed=true created_at=1000 ✅ 白名单零生效
[5] 权限 -> user=FORBIDDEN offStaff=FORBIDDEN 库内remark=""      ✅ 普通用户/停用号双拒，库内没动
[7] 单条越权 -> 别人的单=FORBIDDEN 不存在=NOT_FOUND             ⚠️ 两个码可区分 → 见 R7-C-02
```

- **五种参数服务端生效**：`status`（含派生视图）→ `parts` 数组；`from/to` → `_.gte/_.lte`（闭区间）；`order` → 白名单 `asc/desc`（`oilRequest:477`，无注入）；`keyword` → 转义正则；`alertOnly`（兼容旧 `alert=1`）→ 实时 `alertOf` 内存筛。全部在服务端，页面只发参数。
- **"进行中" = 只算 accepted**：`parts.push({ status: ACCEPTED })`（`oilRequest:437-439`），Q-44（seed 里放 pending/done，断言只回 accepted）与我的探针 [1] 双重确认。
- **diff 真实**：`remark/items/paid_amount/debt_amount` 四字段各自比较"存库形态"后才写 log（`from→to` + `by_name` 名字快照）；没传的字段不动（Q-46 断言 `logs.length===3` 且 `debt_amount` 未变）；`change_logs` 只追加、上限 200 丢最老；**全文扫 `/openid/i` 无泄漏**（Q-46 + 我的探针 [3] 双重确认）。
- **拒状态**：`event.status` 非空 → `INVALID_PARAM` 且**先拒再读库**（`oilRequest` 注释写明"保证被拒时库内一定没动"）—— Q-45 + 探针 [2] 确认。
- **白名单**：`user_openid/handler_name/confirmed/created_at/userId` 传了也不读（Q-47 + 探针 [4]）。
- **权限**：`canHandleOrders`（role ∈ staff/finance/admin 且 `is_active !== false`）挡 `updateOrder`；普通用户 `scope:'all'` 静默降级为 `{user_openid: OPENID}` 没被破坏（Q-48 + 探针 [5]）。

### 6️⃣ 红档统一实时（关 R6-S-01）—— 同源成立，不回填确认

```
[6]  结清800(实时欠款=0) -> 订单行alert=true 用户行settled=800（两边同源都红）✅
[6b] 老订单镜像被回填?=false 无镜像返回=null/null            ✅ 不回填、返回 null
```

- 订单红档 = `isUnfinished || 客户实时欠款>0 || debt_settled_total>0`（`alertOf`），实时欠款 = 已确认记账和 − settled（与 `userList.debtReport` **同一公式**）；用户列表红条 = `total_debt>0 || debt_settled_total>0` —— 两处口径同源（Q-49 的"结清后仍红 + 不回填"负向对照 + 我的探针 [6] 的"改 settled 两边同步红"双重确认）。
- **老订单无镜像也红**（靠实时数据），且 `paid_amount/debt_amount` 缺字段返回 **null**（`moneyMirror`，`''` 显式不转 0）—— "没镜像"≠"0"，页面显示 `—`（P-73 + Q-49 断言 `mirrorNull===true`）。

### 7️⃣ 金额语义

- 卡片金额 = 收款 + 欠款（两份镜像一起写，`oilRecord:283-288` 第 7 轮补的 `paid_amount`）；无镜像 → `null` → `—`（`utils/status.js` 的 `orderFieldText` + P-73）。✅ 不把"没镜像"当 0。

### 8️⃣ 页面结构与行为

- **订单页没有"确认"按钮**：`pages/staff/requests` 全页 grep `onConfirm` **零命中**（确认入账在 admin 用户页，第 6 轮设计没动）；P-75 点名断言。
- **详情大页**：`navigateTo /pages/staff/requests/detail`（`app.json` 已注册）；详情页**没有任何改状态入口**（grep `updateStatus/onAdvance/onCancel/onTerminate` 零命中）；保存只发白名单四件（P-76）。
- **返回保留筛选**：`requests.js:279-297` —— onShow 不再无条件重拉，只有 `app.globalData.ordersDirty === true`（详情页保存后置位）才 `loadList()`；筛选状态在 `this.data.*` 里天然保留（P-74）。
- **FAB = 自定义编辑开关**：进模式后按钮变"退出"（P-69/P-76）；编辑模式里没有状态入口（同上一行）。
- **绿色自定义导航**：`requests.json` / `detail.json` 都 `"navigationStyle": "custom"`，导航条高度从 `NAV.statusBar/bar/rightPad` 取（config 驱动，`requests.js:268-269`）。

### 9️⃣ 用例与门槛 —— 只增不减，没发现"只改测试变绿"

- 236 例（基线 220 → +16：页面 66→72、申报 43→51、契约 14→16），`FAIL=0` 全绿（我复跑过三件套）。
- 新增 Q-44~Q-51 / P-71~P-76 / K-15/K-16 我逐条读过：都是**行为级断言**（mock 落库 + 快照回读 + 负向对照），不是字符串复制实现。
- "只改测试变绿"排查：diff 里被删的旧用例（P-64 第 6 轮订单详情、P-69 手动记一笔、Q-42 旧镜像筛选）都是**旧 UI 被新 UI 替换后的正常重写**；**适老刻度三件套（P-50/51/52/55/56）原样保留**且从 9 页扩到 10 页（详情大页也进体检）；Q-42 换口径后**依然有负向对照**（f3 老订单无镜像、靠实时欠款进档）。没有发现断言被放水。

### 🔟 部署哈希闭环 —— 本地侧逐字节对上；云端侧我验不了

```
本地 SHA256（Get-FileHash）：
oilRequest/index.js     746145B1B416…  (35976 B)   ← 与 X 声称的 746145B1B416 / 35976B 一致 ✅
oilRequest/package.json 0EFDF4E37EBA…  (219 B)     ← 与 0EFDF4E37EBA / 219B 一致 ✅
oilRecord/index.js      53717A2C6DEC…  (14704 B)   ← 与 53717A2C6DEC / 14704B 一致 ✅
oilRecord/package.json  1AE1B21DF599…  (188 B)     ← 与 1AE1B21DF599 / 188B 一致 ✅
```

→ X 声称的哈希**就是本地文件的哈希**（声称自洽）；"云端回下载与之一致"这一半我没有云访问权、不能复验，按规矩写进"未能验证"。

---

## 明细

### R7-C-01 【建议改】`alertOnly`/红档筛选在 `.limit(100)` **之后**才在内存里筛 —— "欠款/未完成"视图只覆盖最近 100 条未过滤订单

- 位置：`cloudfunctions/oilRequest/index.js:479-484`（先 `.limit(LIST_LIMIT_STAFF=100)` 取回）→ `:500-506`（`realtimeCustomerMap` 现算后 `list.filter(__alert)`）
- 现象：第 6 轮的 `alert=1` 是 DB 侧 `_.or` **先筛后限**；本轮改成内存后筛，于是**先按 created_at 倒序截断到 100 条、再挑红档** —— 更早的红档订单永远进不了这个视图（staff 的历史视图同样有 100 条窗口，那是老的已登记待办，但 alertOnly 是这条路径新引入的）。
- 证据：`oilRequest:483` 的 `.limit(...)` 在 `:503-505` 的 filter 之前（我逐行读过）；Q-42 的 seed 只有 5 条单，测不出截断。
- 期望：① 至少在代码注释/`docs/76` 写明"欠款/未完成最多覆盖最近 100 条"；② 后续把实时欠款并进查询或给该视图单独放宽 limit。
- 建议归属：**B**（低优先，不阻塞上线）。

### R7-C-02 【建议改】单条查询的"存在性探针"：别人的单 = FORBIDDEN、不存在 = NOT_FOUND，两个码可区分

- 位置：`cloudfunctions/oilRequest/index.js`（`wantId` 分支：`!handle && row.user_openid !== OPENID` → FORBIDDEN；查不到 → NOT_FOUND）
- 现象：普通用户可用两种错误码探测某个 `requestId` 是否存在（存在但别人的 → FORBIDDEN；不存在 → NOT_FOUND）。列表用的是"静默降级、不暴露探测信号"的纪律（`oilRequest:397-398` 注释），单条查询与它不一致。
- 证据：我的探针 `[7] 单条越权 -> 别人的单=FORBIDDEN 不存在=NOT_FOUND`。
- 期望：统一返回码（建议统一 `FORBIDDEN`，或对非本人一律 `NOT_FOUND`）—— 一行改动。
- 建议归属：**B**（低优先）。

### R7-C-03 【建议改】selfcheck 第 12 项只查了 14 张 nav 图，新增 `images/ui/` 的 3 张没进检查

- 位置：`tools/selfcheck.ps1` 第 12 项（本轮输出 `checked 14 image files`，而 `images/` 下实际已有 **17** 张：`nav/` 14 + `ui/` 3）
- 现象：`images/ui/edit-type.png` / `filter.png` / `tool.png` 本轮恰好都合规（小写+连字符），但检查范围没跟上 —— 将来有人往 `images/ui/` 放一张 `My Icon.png`，自检不会红。
- 期望：第 12 项改成扫整个 `images/` 递归（或显式列出 `nav` + `ui` 两个子目录）。
- 建议归属：**A** 或 **X**（自检脚本域）。

### R7-S-01 【存疑】每次内部 `list` 都现算一次 `realtimeCustomerMap`（1 个聚合 + 1 个全量 users 查询），规模与性能口径未定

- 位置：`cloudfunctions/oilRequest/index.js` `realtimeCustomerMap()`（`users.limit(1000)` + 聚合）
- 现象：内部岗位每次打开/刷新订单列表（含详情单条）都多打 2 个查询；`users` 超 1000 时地址/结清信息会缺人（显示空）。当前客户规模无碍，但"多少单/多少用户会变慢、要不要缓存"没人拍过。
- 期望：知会 X —— 可以在 `docs/76` 挂一条"订单量起来后，红档实时 map 需要缓存或并查询"的观察项，不用现在改。
- 建议归属：**X**（知会，不动作）。

---

## 我没能验证的事（必须写）

1. **云端部署行为**：哈希的"云端回下载一致"这一半无法复验（无云环境访问、C 线不跑部署工具）；本地侧哈希与字节数与 X 声称完全一致（见 2️⃣ 第 10 条）。
2. **真机**：绿色自定义导航的状态栏高度适配（`NAV.statusBar`）、圆排横滑、详情大页返回位置、FAB 与"退出"按钮的观感 —— 全部无真机结论。
3. **云函数运行时行为**：全部结论来自静态阅读 + mock 套件（236 例绿）。
4. **`updateOrder` 的并发**：两个管理员同时编辑同一单 → 后写覆盖前写（无乐观锁），change_logs 各自追加 —— 属预期简化，未验、口径也没拍。
5. **`alertOnly` 截断（R7-C-01）的实测**：需要 >100 条订单的真实/种子数据才看得见，本地套件 seed 规模太小；我只做了代码路径判断。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-29 18:5x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`f80dc94`**（代码基线 = `b44fe06`，已用 `git diff --stat` 核实两者代码一致）
工作区状态：审查开始时 `git status --porcelain` 为空；收工时只多出本报告 `tasks/review-r7.md`
