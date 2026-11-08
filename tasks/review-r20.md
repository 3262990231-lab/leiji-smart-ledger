# 第 20 轮独立审查报告（C）

审查基线：第 20 轮基线 `e038b2b` → B 主体 `2b19ab3` → X 闸门 `161f6eb` → A 交付 `5a462ac` → X 复验 `0302cec`；开审时 `git log --oneline -1` = **`0302cec`**，工作区干净
审查时间：2026-10-02 15:4x
审查范围：① 账面抬头改版（大数字=结余、三小项）② 柱状图补 1…12 月份 ③ 长按删账单 `ledgerList.remove`（唯一云函数改动）④ 完成改半屏浮层 + 无上一页隐藏返回键 ⑤ 红线复核

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】1 条**
- **一句话：可放行（代码侧）** —— 五条全部独立复现；唯一存疑是 X 自己声明的证据缺口（云端软删除未逐字段回读），证据链其余三环（源码无物删 + mock 断言 + 合计精确回位 + 重复删 NOT_FOUND）我逐环复核过。真机（第 19/20 轮）仍未采集。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain            （空）
$ git log --oneline -1              0302cec X：第 20 轮 A 交付复验通过 …
$ git diff --name-status e038b2b..HEAD   30 文件，+1606 / −114
$ git diff … | Select-String cloudfunctions   → 只有 cloudfunctions/ledgerList/index.js 一行 ✅（其余云函数零改动）
$ git diff … | Select-String 'package.json|miniprogram_npm' → ZERO ✅（零第三方库）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 18/20/123/11/58/41/43/12/7/22 → **355 项 PASS**（另有旧 DEFECT=2 → 合计 357，与 X 的"357 项结果"对上）
  [WARN] shiftList|all, shiftList|add 无页面调用（旧已知）
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh 7 本机仍不存在 → 只复跑 5.1；pwsh 半程采信 X 记录。

$ node tools\local-test\run-ledger.js  → FEATURE PASS=43  FAIL=0   （37 → 43：+L-38~L-43）
$ node tools\local-test\run-pages.js   → PAGE PASS=123  FAIL=0     （118 → 123：+P-123~P-127）
$ Get-FileHash cloudfunctions\ledgerList\index.js → 961B327E82725C4A6501C5FA7E4B4DCA37BC2147E5C32A72907DADC25646DE45（26989 B）
  ← 与 X 声称的部署哈希/字节数一致 ✅（本地侧）
```

---

## 二、五条定稿逐条（复现/不复现 + 证据）

### 1️⃣ 账面抬头改版（大数字=结余）—— 复现 ✅

- 本月态：`¥{{overview.balanceText}}`（= 本月收入 − 本月支出，`overviewView.balanceText`）；本年态：`annualBalanceText = shortMoney(annualOverview.balance)`（`summary.js:497-498/556-557`）—— **`annualOverview.balance` 自第 15 轮就在响应里，本轮只加了前端字段，云函数零改动**（diff 实据：唯一云函数改动是 `remove`）✅。
- 三小项顺序与等宽：`本月收入 / 本月支出 / 待确认`（`summary.wxml:59-69`，`.ledger-metrics` 三格 `repeat(3,minmax(0,1fr))` 未动）✅。
- 折叠摘要条「入 / 出 / 待」未被误改（`summary.wxml:106-108` 仍是 `入 ¥… / 出 ¥… / 待 N`）✅；切换语义不变（整块 `.ledger-primary` 可点、aria 文案随态）✅。
- P-123 复跑印证（大数字两态取 balance、三小项、折叠条与排行入口不动）。

### 2️⃣ 柱状图补 1…12 月份 —— 复现 ✅

- `barLayout` 新增 `options.bottomInset`：**支出侧**可用高度扣掉 X 轴标注带（`utils/ledger.js` 注释写明"柱子不许压上去"）；中线 `0.62 × height` 与读数带 `40px` **一个常量没动**（`config.js` 本轮零改动）✅。
- 画法：`ctx.fillText(String(index + 1), slot.center, height − axisGapPx)`（`ledger-stats.js:389`）—— 12 个数字、每格居中、底带内，色走 `CONFIG.ledger.chartAxisTextColor`（32rpx 档刻度色）✅。P-124 复跑：`12 个数字、每格居中、字号 ≥32rpx 档、色走 config、柱子不压数字、中线 0.62 不变` ✅。

### 3️⃣ 长按删账单 `ledgerList.remove` —— 复现 ✅（本轮唯一云函数改动）

我的探针：

```
[1] staff=FORBIDDEN user=FORBIDDEN                          ✅ 负向对照
[2] finance 删: ok=true removed=true 记录仍在=true deleted=true deleted_by=店fi deleted_at=true 响应泄漏=false ✅
[3] 删除前收入=400 支出=50 → 删除后收入=300 支出=50 年收入=300 ✅ 当月合计/年合计联动
[3b] list 条数=2（油单+剩余手工账）  detail=NOT_FOUND  重复删=NOT_FOUND ✅
[4] 删掉的订单账 detail=NOT_FOUND（无存在性探针）✅
```

- 角色门在函数入口（finance/admin 且启用；staff/普通用户/停用号 FORBIDDEN，L-38/L-39 双印证）。
- **软删除**：只写 `deleted/deleted_at/deleted_by`（名称快照，非 openid），金额等字段保留、记录不物理删（L-40："条数=5 还是 5 条、金额字段保留=150"）；响应 `{removed,source,id}` 无敏感字段。
- **联动**：`overview / annualOverview / list / detail` 全部排除 deleted（月读取本来过滤 + detail 双分支本轮补齐；L-41/L-42/L-43 覆盖合计 −150、排行消失、日卡合计 −120）；重复删 / 不存在 → NOT_FOUND（"不幂等、如实报错"，注释写明）✅。

### 4️⃣ 完成改半屏浮层 + 无上一页隐藏返回键 —— 复现 ✅

- **两页同源**：`components/complete-sheet/`（js/wxml/json + A 的 wxss），列表页 `onSaveComplete` 与详情页 `onCompleteFill` 都改为"校验 → 打开浮层 → 确认才发 `oilRecord.add`"；摘要行用同一份 `utils/ledger.completeSheetRows()`（客户/用途/油量/收款/欠款/收款方式/备注，顺序与金额口径固定）✅。
- 组件**只发事件不发请求**：`cancel`（遮罩/取消）/`confirm`；`submitting` 时两键都不响应；面板 `catchtap` 吸掉防误取消；**失败留在浮层里**（页面不改 `sheetVisible`，toast 云函数原文，可再点确认重试）；成功后页面自己收起 + 既有刷新链不变 ✅（P-126 覆盖两页打开→取消→确认→失败重试同源）。
- 链路未变：仍走 `oilRecord.add` 代录（requestId 定位）+ 云函数推 `done` —— 未动云函数 ✅。
- **返回键**：`top-nav` 新增 `canBack = getCurrentPages().length > 1`（`attached` + `pageLifetimes.show` 双时机刷新），wxml `wx:if="{{showBack && canBack}}"` —— 栈深=1 不渲染、栈深>1 行为不变（P-127 正反两向）✅。

### 5️⃣ 红线复核 —— 通过 ✅

- 零第三方库（无 package.json/miniprogram_npm/非相对 require）；除 `ledgerList` 外无云函数改动；`remove` 响应与 `deleted_by` 均无 openid；`shortMoney`/单行省略（`.ledger-ellipsis*` + `min-width:0`）/`fs-32` 口径本轮零改动（diff 无 config 相关行）。
- 用例只增不减：十套件 343 → **355 PASS**（+12：ledger 37→43、pages 118→123、contracts 21→22），删除行排查：无被删的旧用例/断言。

---

## 明细

### R20-S-01 【存疑】云端软删除的"逐字段回读"缺失（X 已如实声明，证据链其余三环成立）

- 位置：`cloudfunctions/ledgerList/index.js` 的 `remove`；证据口径见 `docs/80` §四十八与任务书 §二。
- 现象：真实云端删除的验证链 = ① 源码无物理删（我复核 diff）② mock 断言 L-40/L-41（记录仍在、三字段落库、合计回位）③ 真实环境"合计 2002.23 → 2003.23 → 2002.23 精确回位 + 重复删 NOT_FOUND"。**缺的一环**是"云端库内该文档 `deleted=true` + `deleted_at/deleted_by` 的逐字段回读"（X 自声明：CLI 无特权直读通道）。
- 判断：这四环拼起来足以支撑"软删除生效"的结论，但**没有逐字段回读** = 不能写成"云端软删已回读验证"。X 的写法（如实标"未采集、别当已回读"）是正确的；我按同一口径记录。
- 期望：不必为它新造云函数 action；下次有特权通道（如控制台导出）时补一次回读即可；在那之前本条维持"未验证"状态。
- 建议归属：**A/X**（记录性补验，不阻塞）。

---

## 我没能验证的事（必须写）

1. **真机**：第 19 / 20 轮的机型 / 系统 / 微信版本与观感仍未采集（长按手感、浮层遮罩、返回键观感、1…12 数字真机字号）——按 `docs/76` 登记读，不升格。
2. **模拟器端到端**：X 的 19 条断言 ALL PASS 与三张截图是 X/A 记录，我未跑 `cli.bat auto`（只读线）；以 mock 级 P/L 套件 + 源码复算交叉印证。
3. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1。
4. **云端软删逐字段回读**（R20-S-01）与部署哈希的"回下载半程"（本地 961B327E…/26989 B 对上）。
5. **preview**：280724 B 是 X 记录（与 A 自跑逐字节一致的说法），我不跑构建。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 1 存疑（R20-S-01 云端逐字段回读缺口，X 已如实记录）。第 20 轮整轮完成由 X 分诊判定。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-02 15:4x
被审基线：`git rev-parse --short HEAD` → **`0302cec`**
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r20.md`
