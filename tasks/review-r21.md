# 第 21 轮独立审查报告（C）

审查基线：第 21 轮基线 `c9c1f4a` → B 主体 `88b6075` → X 闸门 `c5d3bac` → A 交付 `c141fa9` → X 复验 `918b8a1` / `09078ac`；开审时 `git log --oneline -1` = **`09078ac`**，工作区干净
审查时间：2026-10-02 16:5x
审查范围：① 点「完成」直接弹可填写半屏浮层（B21-1）② 订单长按 → 终止（B21-2，唯一云函数改动 `oilRequest`）③ 跨月跳过空月（B21-3）④ 红线复核

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】0 条**
- **一句话：可放行（代码侧）** —— 三条 + 红线全部独立复现；终止的角色放宽只动了一行判定，`TRANSITIONS` 零改动，B12-5/B12-6 语义原样。唯一口径小差：任务书说 .wxss 有两处改动，实际 diff 只有 `complete-sheet.wxss` 一处（比声明更收敛，如实记录）。真机（第 19/20/21 轮）仍未采集。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain            （空）
$ git log --oneline -1              09078ac X：round-21-a 补记交付复验结论 …
$ git diff --name-status c9c1f4a..HEAD   19 文件，+1617 / −454
$ git diff … | Select-String cloudfunctions   → 只有 cloudfunctions/oilRequest/index.js ✅
$ git diff … | Select-String 'package.json|miniprogram_npm' → ZERO ✅（零第三方库）
$ git diff … | Select-String '\.wxss'  → 只有 components/complete-sheet/complete-sheet.wxss
     （任务书 §一.4 写"两处（含 summary.wxss 一条注释）"，实际 diff 里没有 summary.wxss —— 实际比声明更收敛）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 18/20/128/11/60/41/43/12/7/23 → **363 项 PASS**（+旧 DEFECT=2 → 365，与 X 对上）
  [WARN] shiftList|all, shiftList|add 无页面调用（旧已知）
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh 7 本机仍不存在 → 只复跑 5.1；pwsh 半程采信 X 记录。

$ node tools\local-test\run-pages.js     → PAGE PASS=128  FAIL=0   （123 → 128）
$ node tools\local-test\run-requests.js  → PASS=60  FAIL=0         （58 → 60）
$ node tools\local-test\run-consistency.js → PASS=23  FAIL=0       （22 → 23）
$ Get-FileHash cloudfunctions\oilRequest\index.js → A4D199CC2BDFE0E40DB26E809FABCCE843453D7329F0B209021B1455E73B25E7（45152 B）
  ← 与 X 声称的部署哈希/字节数一致 ✅（本地侧）
```

---

## 二、三条 + 红线逐条（复现/不复现 + 证据）

### 1️⃣ 点「完成」直接弹可填写半屏浮层（B21-1）—— 复现 ✅

- **旧内联表单已删**：`detail.wxml` 的"填写本单"整块（加油量/收款/欠款/备注四个 field + 注释）全部删除行（diff `-` 实据）；页面只剩浮层一个入口，无第二入口 ✅。
- **浮层升级为填写 + 摘要同源**：`complete-sheet` 新增 `profile`（客户/用途固定只读）+ `fields`（本次加油量/本次收款/新增欠款/备注，值由页面持有）+ 收款方式 chips + `rows` 金额摘要；组件只回抛 `input`/`pick` 事件、**不发请求、不做业务校验**（`complete-sheet.js` 注释与实现一致）✅。
- **两页同源**：`utils/ledger.completeSheetView / Profile / Summary / Fields` 一套口径，列表页与详情页都走它（`refreshCompleteSheet` 在每次 input/pick 后重算摘要 = 实时）✅。
- **校验不过留浮层、零请求**：校验在页面（不过 → toast + `sheetVisible` 不动）；成功才 `oilRecord.add` 代录 + 推 `done`；失败留在浮层 toast 原文可重试 ✅。
- **"空"与"0"区分**：`blankValue`（''/null/undefined → 摘要显示 `—`），`0` 是填过的值（`¥0`）—— 不把空当 0 ✅。
- X 模拟器实测（点「完成」直接 `sheetVisible=true`、字段齐全、取消零残留）与 A 的 20 条断言在 `docs/80` §五十一；我以 P-126（r20 版）升级后的新用例 P-12x 套件 + 源码复算交叉印证。

### 2️⃣ 订单长按 → 终止（B21-2）—— 复现 ✅（本轮唯一云函数改动）

我的探针：

```
[1] staff=FORBIDDEN user=FORBIDDEN                        ✅ 负向对照
[2] finance 终止: ok=true status=terminated status_logs=2  ✅
[2b] oil_records 条数 1→1 金额未动=true handler 未盖=true   ✅ 只写 status+status_logs
[3] done→终止=OK  cancelled→终止=INVALID_PARAM  terminated→终止=INVALID_PARAM ✅ B12-5 状态机原样
```

- 云函数改动 = **只有一行判定**：`terminated` 的角色门从"仅 admin"放宽为 `admin + finance`（`oilRequest:694-710`），staff/普通用户仍在同一行挡住；**`TRANSITIONS` 零改动**（diff 里只有注释提及）—— pending/accepted/done 可终止、cancelled/terminated 不可再改（B12-5）✅。
- **写范围**：patch 只有 `status + status_logs + updated_at`；不写 `oil_records`、不动 `paid/debt` 镜像、不给经手人（探针 [2b]：油单金额原值、`handler_name` 未盖）—— B12-6 原样 ✅。
- 页面：长按（`bindlongpress`）→ 二次确认（带客户 + 状态、确认键「终止」）→ `updateStatus` → 重拉 + toast；staff 长按不响应（P-128 双覆盖）✅。真云走查（`docs/80` §五十一：`status=terminated、status_logs=2、handler_name=''`）与我的 mock 探针一致。

### 3️⃣ 跨月跳过空月（B21-3）—— 复现 ✅

- **空月判定 = 该月 overview 的 `income/expense/pendingCount` 全 0**（`isEmptyMonth`，`summary.js:806-812`）；**不按筛选后的列表判**（注释点名"有账但被筛空的月份不许跳"）；**取不到数据（null）不是空月** → 调用方保持现状 ✅。
- 往下追加、往上 prepend、尾巴预取**同一条规则**：循环 `takeStreamMonth/fetchStreamMonth` 跳过空月直到有数据的月 / 地板 `earliestMonth` / 当前真实月；单次最多连取 `CONFIG.ledger.emptyMonthWalkMax`（12，`utils/config.js` 实测存在）✅。
- **续扫游标**：撞单次上限记 `appendWalkFrom/prependWalkFrom`（下次触底/上拉从停下的月继续，含合法性校验：≥地板且比尾旧 / ≤当前月且比头新）；成功、到界、列表 reset 都清游标 ✅。
- **取数失败保持现状**：`failed → data=null → 不 setData 列表、不往下跳`；到地板才给"已到最早可查月份"、到顶才给"已是最新月份"（上限截断不谎报边界文案）✅。
- 表头跟随（B19-3 `measureMonthOffsets/headerMonthFor`）与上拉锚定（U-23 `captureAnchor/anchorLoop`）**口径零改动**；prepend 的锚点仍在循环前记一次（空月只多取数、不插内容，锚点数学不受影响）✅。另顺手修了 r19 一个老坑（`captureAnchor` 里 `stream` 为 null 时 `Number(stream.bottom)` 会抛——按"量不到就返回 null"口径改对，注释写明）✅。

### 4️⃣ 红线复核 —— 通过 ✅

- 零第三方库；除 `oilRequest` 外无云函数改动；`.wxss` 实际只动 `complete-sheet.wxss` 一处（A 域）。
- 终止不写敏感字段、响应无 openid；`shortMoney` / 单行省略 / `fs-32` 口径未退化（本轮 diff 无相关改动）。
- 用例只增不减：363 PASS（+旧 DEFECT=2 = 365），pages 123→128、requests 58→60、consistency 22→23，其余持平；无被删除的旧用例/断言（diff 删除行均为旧内联表单的移除，属口径替换）。

---

## 我没能验证的事（必须写）

1. **真机**：第 19/20/21 轮机型/系统/微信版本仍未采集；空月跳过手感、浮层键盘遮挡、长按节奏、chips 点按均无真机结论（X 已按"未采集"登记）。
2. **模拟器端到端**：X/A 的探针（20 条断言、4 张截图、真云走查）是他们的记录；我未跑 `cli.bat auto`，以 mock 套件 + 源码复算 + 自己的 probe 交叉印证。
3. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1。
4. **部署回下载半程**：本地 `oilRequest` 哈希 45152 B / `A4D199CC…` 与 X 声称一致；云端回下载采信 X 记录。
5. **preview**：283889 B 是 X 记录（与 A 自跑一致的说法），我不跑构建。
6. **空月跳过的真云数据场景**：当前云端 2026-08~10 均有数据，"连续空月超 12 个 + 续扫游标"只在 mock/用例层验证（P-129 等），真云无对应数据形态。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 0 存疑。第 21 轮整轮完成由 X 分诊判定。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-02 16:5x
被审基线：`git rev-parse --short HEAD` → **`09078ac`**
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r21.md`
