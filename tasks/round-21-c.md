# 任务书 · 第 21 轮 · 线 C（独立审查）

> 派发：X（2026-10-02）｜**状态：READY（§二 收口信息已填，可审）**
> 你的身份与铁律见 `docs/93-handover-c.md`；你能写：**只写 `tasks/review-r21.md`**，其余只读；**不提交、不部署、不改任何文件**。

## 一、审什么（第 21 轮 3 条）

1. **点「完成」直接弹半屏浮层（B21-1）**：列表页点「完成」与详情页点「完成并记账」都**直接开浮层**（无中间表单）；
   浮层里可填「本次加油量（升）/ 本次收款（元）/ 新增欠款（元）/ 收款方式 / 备注」；摘要随输入**实时重算**（两页同源）；
   校验不过**留在浮层**、零请求；通过后仍走既有 `oilRecord.add` 代录 + 单据推 `done`；**旧内联表单已删、无第二入口**。
2. **订单长按 → 终止（B21-2）**：`oilRequest.updateStatus` 的终止角色 = **admin + finance**（staff / 普通用户 `FORBIDDEN`）；
   可终止状态维持 B12-5 = `pending / accepted / **done**`（`cancelled / terminated` 不可再改，**`TRANSITIONS` 不许被改动**）；
   终止**只写** `status + status_logs`，**不写 `oil_records`、不动 `paid/debt` 镜像、不给经手人**；页面长按 → 二次确认 → 刷新。
3. **跨月跳过空月（B21-3）**：空月判定 = 该月 `overview` 的 `income/expense/pendingCount` **全 0**（**不按筛选后的列表判**）；
   往下追加上一月、上拉 prepend 下一个月都跳过空月；单次触发最多连取 **12** 个月（`CONFIG.ledger.emptyMonthWalkMax`）+ 续扫游标；
   取数失败**保持现状**、不跳；表头跟随 / 滚动锚定口径不得回退。
4. **红线复核**：零第三方库；除 `oilRequest` 外无其它云函数改动；`.wxss` 只有 A 的两处（`complete-sheet.wxss`、`summary.wxss` 一条注释）；
   敏感字段白名单 / `shortMoney` / 单行省略 / `fs-32` 口径不退化。

## 二、X 收口信息（已填，2026-10-02 16:2x）

- **提交链**：B 主体 **`88b6075`**（14 文件，`+1232/-444`）→ X 闸门 **`c5d3bac`** → A 交付 **`c141fa9`**
  （2 文件：`components/complete-sheet/complete-sheet.wxss` 3842→6570 B、`docs/80` §五十一）→ X 复验（本档，随本档提交）。基线 = `c9c1f4a`。
- **双解释器自检**：Windows PowerShell 5.1 与 PowerShell 7 均 **`FAIL=0 / WARN=1`**（唯一 WARN = 历史 `shiftList|all, add` 死 action）；
  10 套件 **365 项结果 / `FAIL=0`**（基线 **357**，只增不减：pages 128 / requests 60 / consistency 23；`DEFECT=2` 既有）。
- **云端**：`oilRequest` 已部署；部署前回读旧版 `index.js` 44774 B/`57C359B8…` → 部署后回下载
  **`index.js` 45152 B / `A4D199CC…`**、`package.json` 219 B，与本地**逐字节 MATCH**。除它之外无其它云函数改动。
- **真云走查（长按 → 终止）**：现造测试单 `f84116646abf6371013a241e0f028d87`（pending，备注「R21终止测试·可删」）→
  走页面 `onOrderLongPress`（探针把 `wx.showModal` 换成 Promise 桩）→ 弹窗文案已捕获（"作废后不再作数：不入账…也不能恢复"）→
  回读 **`status=terminated`、`status_logs=2`、`handler_name=''`**（不盖经手人）。⚠️ 该测试单仍以「终止」留在云端（可辨识、可删）。
- **模拟器实测**：X 闸门 —— 点「完成」**直接**开浮层（`sheetVisible=true`、390×844、字段齐全、取消零残留）；
  A 侧 20 条断言 ALL PASS（字段行/输入 ≥88rpx、金额右对齐、chips ≥88rpx、按钮完整落视口、校验失败留浮层零请求、
  分隔行 ⊆ 有账月份、地板 2026-08 未被渲染）。截图 4 张在 `%TEMP%\a21\`。
- **最终 preview**：X 独立重跑 **`CLI_EXITCODE=0` / 277.2 KB / 283889 B**（与 A 自跑**逐字节一致**），
  二维码 `%TEMP%\codex-preview-r21-final.jpg`（47104 B）。
- **真机**：第 19/20/21 轮的机型 / 系统 / 微信版本**仍未采集**；空月跳过与浮层键盘遮挡的真机手感未看。

## 三、怎么审 / 输出

- 自己跑 `tools\selfcheck.ps1` + `node tools/local-test/run-*.js`，与 §二 数字逐个核对（只增不减）；源码级断言自己复算；
  模拟器复现三条关键行为（点「完成」直接开浮层 + 校验失败留浮层；长按弹确认；跨月跳过空月）。
- 报告落 `tasks/review-r21.md`：**结论（N 必须改 / N 建议改 / N 存疑）** → 逐条证据（复现/不复现 + 命令 + 原始输出） → 未验证项。
- 真机结论按 `docs/76` 登记读；没机型 / 系统 / 微信版本就写"未采集"。
