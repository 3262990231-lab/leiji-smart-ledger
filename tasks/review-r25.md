# 第 25 轮独立审查报告（C）

审查基线：第 24 轮收口 `2a62a9d` → X 启动 `7b0a921` → B 主体 + X 两处补丁 `13690f3` → X 闸门 `8d2781d` → A 样式 `8c34a80` → X 收口 `7a4217d`；开审时 `git log --oneline -1` = **`7a4217d`**，工作区干净
审查时间：2026-10-03 00:5x
审查范围：① tap-feedback 手势 ② 下拉球 ③ 账面混排与一列确认 ④ 订单列表/详情收编 ⑤ 用户里页 `userList.detail` ⑥ 二维码里页 ⑦ 红线

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】0 条**
- **一句话：可放行（代码侧）** —— 七条全部独立复现；X 的两处补丁（旧刷新图标删除、ledgerList 混排 hotfix）都核对到位，其中混排过滤修复我用探针实证（`all` 视图含待确认纯欠款单、`confirmed` 视图不含）。真机（手势动效手感）未采集，按未采集审。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain            （空）
$ git log --oneline -1              7a4217d X：第 25 轮收口 …
$ git diff --name-status 2a62a9d..HEAD   65 文件，+3510 / −801
$ 云函数改动 = userList（+detail）+ ledgerList（混排 hotfix）
  ⚠️ 任务书 §一.7 红线句"除 userList（detail）外无其它云函数改动"又漏列了 ledgerList —— §二 自列了它的
     hash/大小，属措辞遗漏（与前几轮同一模式），非越界，如实记录。
$ 包文件 / miniprogram_npm = ZERO ✅（零第三方库）
$ .wxss 改动全部在线 A 域（11 个 wxss：tap-feedback / pull-ball / user-detail / top-nav / 各页）✅

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 40/25/152/11/61/41/43/12/7/26 → 418 PASS（+旧 DEFECT=1 → 419，与 X 对上）
  [WARN] agentCode|seed,issue,renew,disable / login|resolveInvite / shiftList|all,add / userList|pendingRecords,setStore 无页面入口
     —— userList|pendingRecords 出现在 WARN 里但账面正在用它（第 24 轮接线在 summary.js，自检映射表口径未同步）⚠️ 见"存疑/说明"。
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh 7 本机仍不存在 → 只复跑 5.1；pwsh 半程采信 X 记录。

$ 2 云函数本地哈希（与 X §二 声称一致）：
  userList 37445 B / 4F6AA79E1BBE… ✅   ledgerList 30526 B / 56E10CF25493… ✅
```

---

## 二、七条逐条（复现/不复现 + 证据）

### 1️⃣ tap-feedback 手势 —— 复现 ✅

- 组件实现（`components/tap-feedback/tap-feedback.js`）：单击（位移 <10px）→ 涟漪 + `press`（页面**无导航处理**）；双击（<300ms）→ `dbltap`；长按（≥500ms、未移动）→ `wx.vibrateShort` + 抖动 + `longpress`（**不依赖选中态**，原逻辑由页面挂在 `bind:longpress` 上）；移动 >10px 取消长按计时；长按后 `lastTapAt=0` 不参与双击判定；`disabled` 只透传 `press`；行内按钮 `catchtap + data-tap-stop` → `isTapStop` 跳过手势。
- 接线：users（`dbltap` → 里页）、summary（`dbltap` → 详情、`longpress` → 删除确认）、record（`dbltap`）、requests（`dbltap` → 详情、`longpress` → 终止）——四页都只响应双击/长按，单击只有涟漪 ✅。P-149 行为级覆盖（单击 press/双击 dbltap/长按震动/disabled/tap-stop）✅。

### 2️⃣ 下拉球 —— 复现 ✅

- `components/pull-ball`：5 态文案（idle/pulling/canRefresh/refreshing/done），未知状态回退 idle，组件不发请求；账面 scroll-view `refresher` + `refreshTriggered`（下拉刷新到**当月标准视图**，`topText` 重置——"已是最新月份"文案已从刷新路径摘除，P-147 覆盖）；其它数据页各自刷新；无 scroll-view 页面接页面级 `onPullDownRefresh` 兜底（P-151：home/账目详情；P-156：年度统计页复位 annualOverview）✅。

### 3️⃣ 账面混排与一列确认 —— 复现 ✅（含 X 补丁 A-31）

- 置顶待确认卡已删；`serverConfirmState()` 默认视图 = **'all'（混排）**，'pending' 筛选视图仍可从"待确认"三小项进入（`summary.js:413-414/108`）✅。
- **混排 hotfix 实证**（我的探针）：`list('2026-10','all') → ids=o2,o1（2 条，含待确认纯欠款单 o1）`；`list(…,'confirmed') → ids=o2（只 1 条）`——`entry.confirmed &&` 条件（`ledgerList:494`）精确修复"待确认在混排里凭空消失"，且已确认纯欠款单仍按"无现金流"排除 ✅。
- 日卡合计仍不含待确认（`groupByDay` 的 `confirmed !== false` 过滤未动）；备注行始终占位（`summary.wxml:203`）；**一列内确认仅 admin**：`onConfirmEntry`（`summary.js:556-574`）有 `isAdmin` 守卫 + `confirmingId` 防连点 + 云函数 `confirmRecord` 执法（第 24 轮已验 finance FORBIDDEN）✅。

### 4️⃣ 订单列表/详情 —— 复现 ✅

- 列表：无确认入口（`requests.wxml` 无 `confirmRecord` 调用链，圈位只剩筛选）；**无返回键**（`<top-nav show-back="{{false}}" />`）✅。
- 详情：FAB 已删（wxml 无 fab 钩子）、`editMode: true` 默认开启、保存条常显（P-154）✅。

### 5️⃣ 用户里页 `userList.detail` —— 复现 ✅

我的探针：

```
[1] finance=FORBIDDEN 普通用户=FORBIDDEN admin=OK 不存在=NOT_FOUND ✅
[1b] 脱敏 phone=138****8000 recent=10条 openid泄漏=false              ✅
[1c] 跨租户=NOT_FOUND                                                 ✅
```

- 权限在入口统一门（`userList:292`：非 admin 且非 finance-pendingRecords 一律 FORBIDDEN）→ detail **admin only**；同租户、未删才可看，跨租户/不存在一律 NOT_FOUND（不给存在性探针）✅。
- 脱敏：`phone_masked`（3+****+4，与 X 真云走查的 `000****0001` 同格式）；响应无 openid；最近 10 条（`limit(10)`、过滤 deleted、按 recorded_at 倒序）✅。
- 行双击进里页（P-152/153：双击→detail、资料/欠款/脱敏/isSelf 映射）✅；行内操作已收编（P-148：无操作按钮）✅。

### 6️⃣ 二维码里页 —— 复现 ✅

- 无大按钮（wxml 无 btn 类）；`onLoad` 自动加载；`onPageTap` 点按刷新 + `onPullDownRefresh` 下拉刷新（`agent-code.js:22/35`）✅。

### 7️⃣ 红线 —— 通过 ✅（一处措辞遗漏 + 一处 WARN 口径）

- 零第三方库；`.wxss` 只在 A 域；敏感白名单不退化（detail 脱敏 + 无 openid + 最近 10 条上限）；用例只增不减：409 → **419**（run-cases 39→41 含 A-30/A-31、run-pages 144→152 含 P-146~P-156），无删除旧用例（P-136/137/139/140 上一轮的机制改写本轮未再动）。
- `docs/95-ui-design-references.md` 入库 + skill 引用：diff 里它只是新增文档，**未改动既有文档口径**（docs/10 的改动是 userList.detail 与 ledgerList 混排的字段级同步，非口径变更）✅。

---

## 说明（非问题，如实记录）

1. **任务书 §一.7 措辞**：红线句漏列 `ledgerList`（§二 自己列了它的哈希与"混排 hotfix"）——与前几轮同一模式，实际改动 = userList + ledgerList 两个，均在本轮范围内。
2. **自检 WARN 口径**：`userList|pendingRecords` 出现在"无页面入口"WARN 里，但账面页正在调用它（第 24 轮接线 `summary.js`）——自检第 11 项的前端映射表没跟第 24 轮接线同步。不是功能问题，但这条 WARN 会让"唯一 WARN = dead feature"的说法失真，建议 X 修一下映射表（纯自检侧）。
3. 我上轮的 R24-S-01（`request_id` 唯一索引未建）本轮无改动，仍按 X 的"控制台可选加固"挂账。

---

## 我没能验证的事（必须写）

1. **真机**：机型/系统/微信版本仍未采集；双击节奏（300ms）、长按抖动（300ms）、涟漪（320ms）、下拉球的**动效手感**与真机触控时序未验（组件用 touchend 合成双击/长按，真机上与系统手势/滚动可能有细微差异——A 的原始断言脚本未交，X 只做静态+快照级复验）。
2. **模拟器截图**：X 代跑 6 张截图 + 快照断言 ALL PASS 是 X 记录；我以 P-146~P-156 mock 级 + 源码复算交叉印证，未跑 `cli.bat auto`。
3. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1。
4. **云函数回下载半程**：本地 userList/ledgerList 哈希与 X 声称一致；云端回下载采信 X 记录。
5. **真云只读走查数字**（detail(001) 脱敏 `000****0001`/欠款 3/最近 1 条、混排 16 条含待确认 1 条）：采信 X 记录，我的 mock 探针结论与其一致。
6. **preview**：330623 B 是 X 记录，我不跑构建。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 0 存疑。第 25 轮整轮完成由 X 分诊判定。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-03 00:5x
被审基线：`git rev-parse --short HEAD` → **`7a4217d`**
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r25.md`
