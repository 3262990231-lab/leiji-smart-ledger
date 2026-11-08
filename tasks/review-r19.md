# 第 19 轮独立审查报告（C）

审查基线：第 18 轮本地收口 `525566c` → 第 19 轮提交链 `5e62a80 → 78fde90 → 069e910 → a9aae70 → 8da0062 → 0d56006 → 4451a6f → aaf8317 → b57abb5`；开审时 `git log --oneline -1` = **`b57abb5`**（X 本地收口），工作区干净
审查时间：2026-10-02 01:5x
审查范围：第 18 轮真机 5 条修复 + 参考图对齐 + 三张微补丁（U-19 读数带 / U-20 折叠条两行 / U-21 折叠抑制 / U-22 琥珀压深 / U-23 闭环锚定）

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】2 条**
- **一句话：可放行（代码侧）** —— 六条定稿全部独立复现；X 要的三个独立判断（92px 污染是否降级真机拍板 / 图例加回是否合参考图 / 深色提示+虚线可读性）我给出明确结论（见 §三）。真机复看（含第 1 项"上拉后有无肉眼可见跳动"）未回报前，观感层不宣布已验证。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain            （空）
$ git log --oneline -1              b57abb5 X：第 19 轮本地收口 …
$ git diff --name-status 525566c..HEAD   19 文件，+1948 / −169
$ git diff 525566c HEAD --name-status | Select-String cloudfunctions   →  ZERO（无云函数改动 ✅ 未部署 ✅）
$ git diff 525566c HEAD --name-status | Select-String 'package.json|miniprogram_npm' → ZERO
$ Select-String 'require(' 非相对路径（summary/ledger-stats）          → 零命中；miniprogram_npm 不存在 → **未引第三方库 ✅**

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 18/20/118/11/58/41/37/12/7/21 → **343 例全 PASS**（另有旧 DEFECT=2）
  [WARN] shiftList|all, shiftList|add 无页面调用（旧已知）
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh 7 本机仍不存在 → 只复跑 5.1；X 记录两个解释器均 FAIL=0 WARN=1（docs/80 §四十六）。

$ node tools\local-test\run-pages.js → PAGE PASS=118  FAIL=0   （第 18 轮 113 → 118；+P-118~122 等 6 条，删 P-111 一条——见 §二.7）
$ node tools\local-test\run-ledger.js → FEATURE PASS=37  FAIL=0
```

---

## 二、六条定稿逐条（复现/不复现 + 证据）

### 1️⃣ 柱状图（中线 0.62 / 柱宽 48 / 12 命中层 / 气泡在读数带内）—— 复现 ✅

- `barLayout`：`mid = height × CONFIG.ledger.barMidRatio(0.62)`（`utils/ledger.js`），收入侧 `incomeUsable = mid − readBand(40) − 12`、支出侧 `expenseUsable = height − mid − 12`；收入柱高度夹在 `maxBar = mid − readBand`。
- 我的探针（338×208 画布，巨收入 + 巨支出数据）：`mid=128.96 = 208×0.62`、**进读数带的柱数 = 0**、巨收入柱顶 = 52 ≥ 40 ✅；P-120 复跑：`mid=148.8（240×0.62）、收入侧可用高 68.0→96.8、柱顶最小=52.0（读数带40）` ✅。
- 柱宽 `chartBarRpx: 48` ✅；命中层 `.ledger-hits`（12 等分透明、`data-index`、无坐标换算）在 `ledger-stats.wxml/wxss` ✅。

### 2️⃣ 圆环 + 引线标签 + 图例 —— 复现 ✅

- `pieLayout`：内径 = 半径 × `chartDonutInnerRatio(0.55)`、`chartDonutGapPx=1` 白缝、`midAngle` + `percentText`；我的探针：`inner/r = 0.55` ✅。
- 引线标签只标前 2 名：`chartLeaderLabelCount: 2` ✅（P 套件里「报销 0.8% / 加油 99.0%」的输出印证）。
- 图例 = 图标 + 名称 + 比例条 + 金额 + `›`，整行可点；**图例与扇区选中态同源**（`legendActive(index)` / `showPieTip` 共用一条路径，`ledger-stats.js:556-582`）—— P-118 复跑输出"图例行=用途 灶具…（选中行 1，再点=null）" ✅。
- 深色提示：`tipSurface #2E3338` + 白字 —— 我复算对比度 **12.75:1**（≥4.5）✅；选中竖直虚线 `chartGuideColor #B6BCC4` 只画在读数带以下（`ledger-stats.js` draw 路径，`chartReadBandPx` 以下才落笔）。

### 3️⃣ 饼图点击（坐标兜底链 + 页面坐标换算）—— 复现 ✅

- `pickPoint`：`detail → touches → changedTouches`（`ledger-stats.js:507-522`）；`onPieTap`：画布内坐标直接命中；落在画布外 → **单独一次** `boundingClientRect` 量左上角再减（`onPieTap`/`measurePieRect`，不链式）✅。
- 我自己造了页面坐标输入：`hitPie` 对"画布内点"与"页面点 − rect.left/top"结果一致（先修正了我探针里一处算术笔误：直接取圆心 = 洞 → 正确返回 −1 收起；带偏移点命中扇区 0）✅。P-118 复跑：**四种输入（detail 画布内 / touches / changedTouches / detail 页面坐标）命中同一扇区，洞与圆外均收起，query 计数 = 1（页面坐标路径才多一次量 rect）** ✅。

### 4️⃣ 跨月（触底追加 / 表头跟视口 / 上拉 prepend 闭环）—— 复现 ✅

- **触底追加**：`onStreamEnd → prefetchStreamTail`（30s TTL + 失败 TTL + pending 去重），`mergeEntries` 追加**不 reset、不跳顶、不切标题**；`earliestMonth` 到界显示"已到最早可查月份"（`summary.js:451`）✅。
- **表头跟视口**：`measureMonthOffsets` 三条**独立 query**（类名选择器，真机教训写入注释），`absTop = 分隔行 top − 流水区 top + scrollTop`；`headerMonthFor` = 最后一个 `offset ≤ scrollTop + 4px` 的月；**全文 `IntersectionObserver` 只出现在注释里（2 处），代码零使用** ✅。
- **上拉 prepend**：`onStreamScroll` 里 `scrollTop > streamMovedPx(8px)` 才置 `streamMoved`（进页 scrollTop≈0 不触发）；`prependNextMonth`：目标 = 头部月 +1、上界 `currentMonth()`（"已是最新月份"）、失败原样不动、`beginAnchorAdjust()`（600ms 窗内不翻转折叠）。
- **U-23 闭环锚定**：`captureAnchor`（首个可见分隔行，退路日卡，带 index/count）→ `anchorLoop`（新下标 = 原下标 + 个数差；`nextTick+120ms` 每轮；`|Δ|≤1px` 收口、**最多 2 轮**、收不住返回 `ok:false` 如实报差值）。复跑输出：P-119（prepend 后 scrollTop 120→260 补回、闭环 `{"rounds":1,"delta":0,"ok":true}`）、P-122 ①（**抬头卡分帧长高 +92.3px 的构造场景，闭环仍收敛 delta≈−5.7e-14**）、P-122 ②（每次量漂 30px → `{"rounds":2,"delta":30,"ok":false}` 如实回报不硬凑）✅。

### 5️⃣ 金额省略六处 + 配色提亮 —— 复现 ✅

- 六处省略：`.ledger-ellipsis`（叶子）/`.ledger-ellipsis-box`（容器 `min-width:0`）成对出现，折叠条三格、抬头三小项、日卡、年度页、气泡、排行逐一有 `min-width:0` 落点（grep 24 处命中分布在对应区块）；折叠条两行（U-20）`grid-template-columns: repeat(3, minmax(0,1fr))`，注释写明"两行后每格 ≈234rpx，`¥1234567.8`（104px）放得下" ✅。
- 配色：`chartPalette` 整体提亮；琥珀 **`#E89300`**（U-22）。我复算 8 色对比度：白底 **2.31~3.30**、画布底 `#FBFCFD` **2.25~3.22**，全部 ≥2.0；琥珀 2.44/2.38 ✅。
- `shortMoney` 三档实测（仓库 `utils/format.js`）：`9999→¥9999 / 10000→¥1万 / 12345→¥1.2万 / 125000→¥12.5万 / 99999→¥10万`；气泡文案单次调用（`showPieTip` 一处拼 `shortMoney(amount)`），**无 `¥¥` 叠前缀** ✅。

### 6️⃣ 无引库 / 无云函数 —— 复现 ✅

- 无云函数改动（ZERO）、未部署（X 记录与 diff 一致）；无 `package.json`/`miniprogram_npm` 改动、无非相对 `require` —— **未引第三方库** ✅。

### 7️⃣ 用例质量（只增不减 / 无翻面改绿）—— 通过 ✅

- 十套件 338 → **343**（页面 113→118：+P-118~122 等 6 条、**删 P-111 一条**）。P-111 是第 18 轮"IntersectionObserver 表头"用例 —— 第 19 轮把机制换成滚动位移后**机制本身已删**，旧用例失去对象，被 P-11x/P-118~122 的行为级新用例替代 —— 属口径替换，**不是删旧变绿**（我逐条核对过删除行只有这一条，且替换覆盖了原断言面）。
- 新用例全是行为级（P-118 四输入坐标、P-119/121/122 prepend 与闭环、P-120 几何），P-122 甚至自带负向（"量不准如实报"）。

---

## 三、X 要我独立复核的三个判断

1. **"92px 污染 → 降级真机拍板"是否接受** —— **接受，且有新证据支撑**：P-122 ① 复现了同一类时序（抬头卡分帧长高 **+92.3px**）并证明闭环仍收敛到 `delta≈0`；X 记录的那次 92px 是"`setData` 强造前置状态"的非用户路径（`docs/80` §四十六已如实备案"不判缺陷"）。所以机制侧证据充分，**真机复看第 1 项（上拉后有无肉眼可见跳动）仍是必须的观感拍板**——结论回来前不宣布这一项完成。
2. **图例列表加回是否符合参考图** —— 结构层一致（图标+名称+比例条+金额+`›`、整行可点、与扇区选中同源、深色提示 #2E3338、选中竖直虚线），与任务书第 2 条完全对齐；**与需求方参考图的逐像素观感**属真机/截图层，未验。
3. **深色提示 + 竖直虚线可读性** —— 提示文字对比度 12.75:1（我复算）无问题；选中虚线 `#B6BCC4` 是引导线（非文字组件，对比度 ~1.6:1 偏淡），作为"选中态辅助线"属刻意弱化——真机观感未验，若需求方觉得太淡只需调 `chartGuideColor` 一个常量。

---

## 我没能验证的事（必须写）

1. **真机**：第 19 轮真机复看**未回报**（第 1 项"上拉后有无肉眼可见跳动"＋ 圆环/引线/图例/点选/表头跟手/配色/中线）；机型/系统/微信版本**未采集**。preview 272363 B 是 X 的 CLI 记录，不替代真机。
2. **模拟器端到端**：X 的 `cli.bat auto` 记录（mid=205.84、0.135px、报销 0.8%/加油 99.0%、重叠 0）我未独立重跑（C 只读、不跑 DevTools）；我以 P-118~122 的 mock 级复跑 + 源码级复算交叉印证。
3. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1；pwsh 半程采信 X 记录。
4. **图例/虚线/深色提示的真机观感**（判断 ②③ 的观感半程）。
5. **`earliestMonth` / 当前真实月两侧边界的手感、长列表性能**（X 在 §三"未验"里自列，我同样无数据）。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 2 存疑（R19-S-01 真机拍板未回、R19-S-02 图例/虚线观感未验）。第 19 轮整轮完成由 X 分诊判定。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-02 01:5x
被审基线：`git rev-parse --short HEAD` → **`b57abb5`**
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r19.md`
