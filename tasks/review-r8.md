# 第 8 轮独立审查报告（C）

审的提交：**`7d04bee`**（第 8 轮订单页第二轮改版 + 修 R7-C-01/C-02）；HEAD = **`f69cbce`**（文档提交，`git diff 7d04bee..HEAD --stat` 只列 `docs/76`、`docs/80`、`tasks/round-8-c.md` —— 与任务书 §五 声明一致）
审查时间：2026-09-29 20:4x
审查范围：导航真居中 + 需求方新图标／第二排 5 圆不横滑／「筛选」弹层 + 一键重置／空态引导 ＋ `R7-C-01`（alertOnly 放宽 limit）与 `R7-C-02`（单条查询统一错误码）两条修复

---

## 结论摘要

- **【必须改】0 条 ／【建议改】1 条 ／【存疑】0 条**
- **一句话：可放行**。八条清单全部独立复现：标题真居中（绝对定位 flex 居中 + `pointer-events:none`，两页同款）、「…」与"更多"从界面上消失（只剩注释残留）、返回/刷新换成 200×200 图标、第二排 5 圆普通 flex 不横滑且 648rpx 放得下、筛选弹层每个条件生效/回显/一键重置且能力不丢、空态圆排常驻 + 引导文案、`R7-C-01` 用我自己造的 >100 条种子复现"100 条之外的红档找得到"、`R7-C-02` 两个错误码已统一为 NOT_FOUND；239 例全绿且无"只改测试变绿"。唯一一条建议改是**注释没跟上实现**（requests 页头注释还写着"…/更多/横向可滑"）。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -3
f69cbce X：第 8 轮收口文档 —— docs/80 §二十一 + docs/76 状态块/§5.4 + round-8-c §五 收口信息
7d04bee 第 8 轮订单页第二轮改版：真居中导航 + 5 圆不横滑 + 筛选弹层 + 空态引导；修 R7-C-01/C-02
299637e X：第 8 轮任务书落文件（A/B/C 三份）+ docs/76 §5.3 派活

$ git diff --stat 7d04bee HEAD
 docs/76-todo.md | 36   docs/80-verification.md | 99   tasks/round-8-c.md | 12
（代码零改动，与任务书声明一致）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；八套件 18 / 20 / 74 / 11 / 52 / 41 / 7 / 16 → 239 例
  [PASS] == 12. Image asset naming == checked 19 image files   ← R7-C-03 已修（images/ui 也进检查了）
  [WARN] shiftList|all, shiftList|add 无页面调用（已知）
  FAIL=0  WARN=1

$ node tools\local-test\run-pages.js     → PAGE PASS=74  FAIL=0
$ node tools\local-test\run-requests.js  → PASS=52  FAIL=0
```

与 X 给的基线（`FAIL=0 WARN=1`、239 例 = 236+3）一致。审查开始时 `git status --porcelain` 为空。

---

## 二、清单逐条（每条 = 我自己实跑的命令 / 代码行号）

### 1️⃣ 导航 —— 真居中、无「…」、图标就位

- **真居中（量）**：`.nav__title { position:absolute; left:0; right:0; top:0; bottom:0; display:flex; align-items:center; justify-content:center; pointer-events:none; z-index:1 }`（`requests.wxss:48-59`、`detail.wxss:40-52` 同款），返回/刷新 `z-index:2` 压在上层 —— 标题居中与两侧按钮宽度**无关**（第 7 轮的 `flex:1 + text-align:center` 会被两侧按钮挤偏，这正是本轮改掉的东西）。
- **「…」没了**：wxml 里 `onOpenMore`/「…」节点已删（diff 实据）；全页 grep `…|onOpenMore` 只剩**注释**里的旧字样（见 R8-C-01）。
- **图标**：`<image src="{{icons.back/refresh}}">`（两页同款），`icons = CONFIG.ICON`（`requests.js:208` / `detail.js:137`），`ICON.back=/images/ui/back.png`、`ICON.refresh=/images/ui/refresh.png`（`config.js:148-150`）；文件实测 **200×200**（IHDR）、back=2948B / refresh=3532B —— 与提交说明"原样拷贝"的字节数一致。

### 2️⃣ 第二排 —— 5 圆、不横滑、放得下（给数字）

- **不再横滑**：`<scroll-view scroll-x enable-flex>` 已换成普通 `<view class="circles">`（diff 实据）；`.circles { display:flex; flex-wrap:nowrap; justify-content:space-between; padding:20rpx 24rpx 4rpx }`，`.circle { flex:0 0 120rpx; width:120rpx; height:120rpx }`（`requests.wxss:81-98`）。
- **放得下**：5×120rpx + 两侧 padding 48rpx = **648rpx < 750rpx**，一屏排满不需滑动（提交说明里"≈702rpx"是把间隙也算了，方向一致）。
- **5 项齐全**：全部 / 已确认 / 待确认 / 进行中 / **筛选**（`requests.js:60-66` CIRCLES 表）。
- **筛选圈高亮**：`(item.filterFlag ? (filterActive || circleKey===item.key) : (circleKey===item.key))`（`requests.wxml:24`）；`filterActive` 由 `patchFilters()` 统计算（时间非 all / 正序 / 关键词 / 欠款·未完成 / 其余状态任一非默认 → true，`requests.js:407-429`）。

### 3️⃣ 筛选弹层 —— 条件齐全、回显、一键重置、能力不丢

- 弹层内容（`requests.wxml:55-116`）：状态（其余=待接/已取消/终止）＋ 欠款·未完成（= 第 6 轮"一键找出要处理的单"）＋ 时间（含自定义 picker）＋ 排序 ＋ 搜索 ＋ **手动记一笔** ＋ **重置**。
- 每个条件各自生效且**回显**（chipOn 绑定当前值）；重置 `onResetFilters` 把五类筛选 + circleKey 一次归位并重拉（`requests.js:433-447`）。
- 行为级用例 P-78：驱动页面逐项操作、断言每次发出的云函数参数（`from/to/order/keyword/alertOnly/status`）+ `filterActive` + 重置后参数归位 —— 全 PASS。

### 4️⃣ 空态 —— 圆排常驻 + 引导

- 圆排（`<view class="circles">`）不在任何 `wx:if` 里 → 列表空也常驻；空态两行：`没有匹配的订单`（`requests.wxml:125`）＋ `点「筛选」换个条件看看`（`:126`）。

### 5️⃣ R7-C-01 修复 —— 我自己的负向对照（>100 条种子）

```
$ node <临时目录>/r8probe.js   ← 复用 run-requests 的加载器，种子 = 100 条非红档 + 1 条排在最外的红档
[B] alertOnly 命中=["old-alert"]  alert别名 命中=["old-alert"]   ✅ 100 条之外的红档找得到
```

- 实现：`.limit(handle && wantAll ? (alertOnly ? C.LIST_LIMIT_ALERT(1000) : C.LIST_LIMIT_STAFF(100)) : 20)`（`oilRequest:487-493`），注释写明"这只是这一个视图的取舍，数据再大要换分页/预计算"。
- 配套 Q-52（seed 100+1 的负向对照）与我的探针**双重复现**；旧 `alert=1` 别名走同一路径（我的探针 [B] 第二行）。

### 6️⃣ R7-C-02 修复 —— 两个错误码已统一

```
[A] 别人的单=NOT_FOUND 不存在=NOT_FOUND    ✅ 一致（存在性探针关闭）
```

- 实现：`!handle && row.user_openid !== OPENID` → `NOT_FOUND '申报单不存在'`（`oilRequest:409-414`），注释写明原因；内部岗位不受影响（有权看全部，缺单仍是正常 NOT_FOUND）。

### 7️⃣ 用例与门槛 —— 只增不减，无"只改测试变绿"

- 239 例（236 → +3：P-77 / P-78 / Q-52），`FAIL=0` 全绿（我复跑 pages 74/74、requests 52/52）。
- 新三例都是行为级：P-77 验 ICON 路径 + 文件存在；P-78 验弹层参数与高亮/重置；Q-52 是负向对照（100 条窗口）。P-71/P-75 按第 8 轮口径重写（P-75 追加"右侧只剩刷新、无「…」"），**没有放水**；其余旧用例未动。
- R7-C-03（图片扫描范围）本轮已修：自检第 12 项 `checked 19 image files`（第 7 轮是 14）。

### 8️⃣ 部署哈希 —— 本地侧对上；云端侧如实记

```
Get-FileHash cloudfunctions\oilRequest\index.js  → 369001A1EE7AB1CB3B8A8A683C9DCDE7663E66CF6F9C6D7799E6F0D78E3D3AB1 (36983 B)
  ← 与 §五 声称的 369001A1EE7A / 36983B 一致 ✅；oilRecord 两个文件本轮未改（53717A2C6DEC / 1AE1B21DF599 与第 7 轮一致）✅
```

"云端回下载 4/4 MATCH"这一半我没有云访问权、不能复验（见"未能验证"）。

---

## 明细

### R8-C-01 【建议改】requests 页的**文件头与若干注释还是第 7 轮口径**（"…/更多/横向可滑"），与实现脱节

- 位置与现象：
  - `pages/staff/requests/requests.js:9-10` 文件头："**绿色自定义导航**：返回 / 更多 … / 刷新"、"**第二排圆形功能排**（横向可滑）：5 个圈（… / 更多）" —— 本轮已改成"返回/刷新图标、无「…」、5 圆不横滑、第 5 圈叫筛选"；
  - `requests.js:53-54`："更多（其余状态）…前四格的 value 直接就是 status 参数" —— 第 5 圈已是「筛选」，面板装的是全部筛选而非"其余状态"；
  - `requests.wxml:6` 页头注释："返回 / 更多 … / 刷新" ——「…」已删；
  - `requests.js:67 / 258 / 577-579` 几处"「更多」面板"——面板 key 仍叫 `more`（内部命名），但用户可见的叫「筛选」，注释至少该说明"key=more 是内部名"。
- 期望：把这几段注释同步成第 8 轮口径（一行一段的事）。这是 R3-C-01 同类的"注释与代码打架"，下一个人照着文件头注释会以为第二排还能横滑。
- 建议归属：**B**（注释归作者域；X 顺手改也行）。

---

## 我没能验证的事（必须写）

1. **云端部署行为**：`4/4 MATCH` 的"回下载"这一半无法复验（无云环境访问、C 线不跑部署工具）；本地侧哈希与字节数与 §五 完全一致（见清单 8️⃣）。
2. **真机**：导航**真居中**在真机上的观感（需求方 iQOO Neo9 的反馈路径）、5 个圆一排的间距、筛选弹层与空态排版 —— 本轮真机验收未做（预览码 `%TEMP%\codex-preview-r8.jpg` 159083 B 已出，待需求方看）。
3. **图标"原样拷贝、未重编码"**：文件字节数与提交说明一致（2948B/3532B）、尺寸 200×200 实测，但"与需求方原文件逐字节一致"我无法比对（手上没有需求方的原始文件）。
4. **云函数运行时行为**：全部结论来自静态阅读 + mock 套件（239 例绿）。
5. **R7-C-01 的"放宽到 1000"在真实数据量下的表现**：mock 里 101 条种子能过；真实环境 1000+ 订单时该视图的性能与截断边界仍无结论（代码注释自己也写了"数据再大要换分页/预计算"）。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-29 20:4x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`f69cbce`**（代码基线 = `7d04bee`，已用 `git diff --stat` 核实两者代码一致）
工作区状态：审查开始时 `git status --porcelain` 为空；收工时只多出本报告 `tasks/review-r8.md`
