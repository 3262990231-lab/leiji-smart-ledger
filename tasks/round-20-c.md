# 任务书 · 第 20 轮 · 线 C（独立审查）

> 派发：X（2026-10-02）｜**状态：READY（§二 收口信息已填，可审）**
> 你的身份与铁律见 `docs/93-handover-c.md`；你能写：**只写 `tasks/review-r20.md`**，其余只读；**不提交、不部署、不改任何文件**。

## 一、审什么（第 20 轮 4 条）

1. **账面抬头改版**：大数字 = **本月/本年结余**（两态取数正确、切换语义不变）；三小项 = **本月收入 / 本月支出 / 待确认**（顺序、等宽）；
   `annualOverview.balance` 的用法（本轮**不该**有云函数改动）；折叠摘要条「入/出/待」未被误改。
2. **柱状图补月份**：X 轴 **1…12 数字**（32rpx 档、每格居中、不压柱子）；读数带 40px 与中线 0.62 不动。
3. **长按删账单**（本轮唯一云函数改动）：`ledgerList.remove` 的角色白名单（**admin+finance**，用 staff/普通用户做负向对照）、
   **软删除**（记录仍在、`deleted=true`、`deleted_at/deleted_by`）、删除后**当月合计/排行/日卡联动**；`overview/annualOverview/list` 都要排除 `deleted`。
4. **完成改半屏浮层 + 返回键**：列表页与详情页**同源**（`components/complete-sheet/`）；取消/确认/失败重试；
   仍走既有 `oilRecord.add` 代录 + 单据推 `done` 链路；`top-nav` 在 `getCurrentPages().length === 1` 时**不渲染返回键**、有上一页时行为不变。
5. **红线复核**：零第三方库；除 `ledgerList` 外无其它云函数改动；敏感字段白名单不退化；`shortMoney`/单行省略/`fs-32` 口径不变。

## 二、X 收口信息（已填，2026-10-02 15:0x）

- **提交链**：B 主体 **`2b19ab3`**（22 文件，`+1131/-82`）→ X 闸门记录 **`161f6eb`**（`docs/76/77/78/80` + `round-20-a`）
  → A 交付 **`5a462ac`**（3 文件：新建 `components/complete-sheet/complete-sheet.wxss` 3842 B、`summary.wxss` 注释 `+1/-1`、
  `docs/80` §四十八）→ X 复验（本档；随本档一起提交）。基线 = `e038b2b`，本轮**没有**第 5 次改动。
- **双解释器自检**：Windows PowerShell 5.1 与 PowerShell 7 均 **`FAIL=0 / WARN=1`**（唯一 WARN = 历史 `shiftList|all, add` 死 action）；
  10 套件 **357 项结果 / `FAIL=0`**（基线 **343**，只增不减；`DEFECT=2` 为既有待拍板项）。
- **云端**：`ledgerList` 已部署第 20 轮版；部署前回读旧版 `index.js` 24739 B/`8135DA2D…` → 部署后回下载
  **`index.js` 26989 B / `961B327E…`**、`package.json` 189 B / `E13F150A…`，与本地**逐字节 MATCH**。除 `ledgerList` 外无其它云函数改动。
- **真实 `remove`（模拟器真实登录态 → 真云，admin）**：`addManual` 现造一条（id `298b6641…`，¥1 报销）→ `remove` 返回
  `{"ok":true,"data":{"removed":true,…}}` → 当月合计 `2002.23 → 2003.23 → 2002.23` **精确回位** → 重复删回 `NOT_FOUND` → 列表 1→0。
  ⚠️ **未采集**：云端库内该文档 `deleted=true` 的**逐字段回读**（CLI 无特权直读通道）——软删除证据链 = 源码无物删 +
  mock 断言 L-41（记录仍在、`deleted=true`）+ 合计回位 + 重复删 `NOT_FOUND`；请按此口径复核，别当"已回读"。
- **模拟器探针**：X 闸门（抬头两态：`本月结余 ¥8019.8` / 点后 `本年结余 ¥9819`、三小项、真实删账）；
  A 侧 19 条断言 **ALL PASS**（浮层 z=1100 / 遮罩 `rgba(0,0,0,.45)` / 抽屉 540.16px / 按钮 54px / 长按真弹二次确认 /
  栈深=1 无可见返回键 + 栈深=2 正对照）。五张截图在 `%TEMP%\a20\`（`a20-1/2/3/4/5*.png`）。
- **最终 preview**：X 独立重跑 **`CLI_EXITCODE=0` / 274.1 KB / 280724 B**（与 A 自跑数值**逐字节一致**），
  二维码 `%TEMP%\codex-preview-r20-final.jpg`（46667 B）；A 的码 `%TEMP%\codex-preview-r20-a.jpg`。
- **真机**：第 19 / 20 轮的机型 / 系统 / 微信版本与观感**仍未采集**（按 `docs/76` 登记读）。

## 三、怎么审 / 输出

- 自己跑 `tools\selfcheck.ps1` + `node tools/local-test/run-*.js`，与 §二 的数字逐个核对（只增不减）；
  源码级断言自己复算；模拟器复现三条关键行为（抬头两态取数、长按删除联动、栈深=1 无返回键）。
- 报告落 `tasks/review-r20.md`：**结论（N 必须改 / N 建议改 / N 存疑）** → 逐条证据（复现/不复现 + 命令 + 原始输出） → 未验证项。
- 真机结论按 `docs/76` 登记读；没机型/系统/微信版本就写"未采集"。
