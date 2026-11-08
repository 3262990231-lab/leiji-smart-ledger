# 任务书 · 第 21 轮 · 线 B（完成直接弹浮层 / 订单长按终止 / 跨月跳过空月）

> 派发：X（2026-10-02，需求方 4 条口径已回）｜基线：`eb581f2`（干净）｜口径出处：`docs/76` §十二
> 能改：`pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.json/.wxml`、`utils/**`、`tools/local-test/**`、`cloudfunctions/oilRequest/**`、`docs/10`
> **不许碰** `.wxss`（A）、`docs/50/70/76/80`。开工前 `selfcheck FAIL=0`；收工 `FAIL=0`、用例只增不减（基线 **357**）、四行汇报、**不要自己提交**。
> ⚠️ 本轮**有云函数改动**（B21-2 放宽终止角色）→ X 闸门要**部署 `oilRequest` + 回下载 `index.js`/`package.json` 逐字节 MATCH**。

## B21-1 点「完成」直接弹半屏浮层（需求方原话"点了完成还是没浮窗"→ 已确认"点完成就该直接弹"）

**现状（X 已在模拟器复现）**：点订单行「完成」→ 页面上只展开**内联表单**；填完点「保存并完成」→ 才弹浮层（只读摘要）→ 再点「确认完成并记账」才提交。三步，需求方在真机看不到浮层。

**改法**

1. **列表页** `pages/staff/requests/requests`：点「完成」（`onComplete`）→ **直接 `sheetVisible = true`**；浮层里**可填**：本次加油量（升，必填）/ 本次收款（元）/ 新增欠款（元）/ 收款方式（chips）/ 备注。
2. **详情页** `pages/staff/requests/detail`：「完成并记账」（`onCompleteFill`）→ 同样**直接开浮层**，把现有 `fill` 表单搬进浮层（详情页的其它只读信息不动）。
3. **组件** `components/complete-sheet/` 升级为"**填写 + 摘要同源**"：
   - 新增属性与事件（名字自定，写进注释）：字段配置 + `bind:input` / `bind:pick` 之类；**组件不发请求、不做业务校验**（分工不变，失败仍由页面驱动留在浮层里）。
   - 保留客户 / 用途两行固定只读信息；金额摘要由页面按**当前输入**实时生成（沿用 `utils/ledger.completeSheetRows` 口径，两页同一份）。
   - 底部按钮文案不变：「取消」/「确认完成并记账」（提交中 loading + 两颗都禁用）。
4. **校验时机**：点「确认完成并记账」时先校验（加油量 > 0；收款 / 欠款 ≥ 0；收款 > 0 必须选收款方式）——
   **不过：toast + 留在浮层**（`visible` 不动）；**过了才提交**，**沿用现有提交体**（`oilRecord.add` 代录 + 单据推 `done` 链路一字不改）。
5. **旧的内联填写卡删掉**（列表页 `card wx:if="{{completingId}}"` 那张、详情页的填写区）——
   **不允许留两个填写入口**；随之清理 `completingId / completeForm / onSaveComplete`（或改名复用，别留死代码）。
6. 用例（只增不减）：列表页点「完成」→ 浮层**直接**可见（`sheetVisible=true` + 根节点铺满）；校验不过留在浮层、零请求；
   通过后的调用链 = `oilRecord.add`；取消零请求；详情页同一条。

## B21-2 订单长按 → 终止（admin + finance）

1. **云函数** `cloudfunctions/oilRequest/index.js`：`updateStatus` 里终止的角色门 `caller.role !== C.ROLE.ADMIN` →
   **放宽到 admin + finance**（需求方 2026-10-02："管理和财务"）；错误文案同步改成「只有管理员和财务能终止订单」。
2. **页面**：订单行（`.order`）加 `bindlongpress` → `wx.showModal` 二次确认（**带上客户 + 当前状态**，确认键「终止」）
   → 调 `oilRequest.updateStatus { requestId, status: 'terminated' }` → 成功后重拉列表 + toast「已终止」；取消**零请求**；失败 toast 原文。
3. ✅ **可终止状态（已拍板 2026-10-02：选 A = 维持现状）**：`pending / accepted / **done**` **都能终止**
   （第 12 轮 B12-5 口径保持不动，用于给录错/反悔的单作废）。**B 不要改 `TRANSITIONS`**；`cancelled / terminated` 仍不可再改。
4. 用例：云函数级 —— admin 能终止 / finance 能终止 / staff 与普通用户 `FORBIDDEN` / `cancelled·terminated` 不能改；
   页面级 —— 长按弹确认、取消零请求、确认后调用 + 刷新。`docs/10` 同步 `updateStatus` 的终止角色口径。

## B21-3 跨月跳过空月（需求方："有空的就不显示，之后或之前"）

**现状**：`appendPreviousMonth()` 触底只追加**恰好上一个月**；`prependNextMonth()` 上拉只 prepend **恰好下一个月**；
空月照样渲染出「2026年X月 总支出 ¥0 ・ 总入账 ¥0」的分隔行。

**改法**

1. **空月判定**：该月 `overview` 的 `income / expense / pending` **全为 0** 视为空月。
   ⚠️ **按 overview 判、不按筛选后的列表判** —— 避免"有账但被当前筛选筛空"的月份被误跳。
2. **往下（追加上一月）**：`appendPreviousMonth` 改**循环**：取上一个月 → 空月：不渲染、继续再取上一个月 →
   直到取到**有数据的月份**，或到达地板 `CONFIG.ledger.earliestMonth`（到地板显示「已到最早可查月份」）。
3. **往上（prepend 下一个月）**：同规则跳过空月，直到有数据的月份或当前真实月。
4. **保护**：每次触发**最多连取 12 个月**（防连点）；预取 `prefetchStreamTail` 按同一规则跳空月。
   **表头跟随 / 滚动锚定 / 位置口径全不动**（第 19 轮那套不许回退）。
5. 用例：① 尾月 9 月、8 月为空 → 触底一次直接落到 7 月（或地板），**不出现 8 月分隔行**；
   ② prepend 侧空月同样跳过；③ 有数据月份仍正常显示、顺序与锚定不变；④ 地板文案正确。

## 交回时要给的

- 四行汇报 + 双解释器 `selfcheck` 数字 + 用例总数（基线 **357**）+ 每条改了哪些文件/关键行号。
- 明确写出「待 X 部署 `oilRequest` 并回下载 MATCH」（本轮唯一云函数改动）。
