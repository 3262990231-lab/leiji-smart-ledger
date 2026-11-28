# X 复验 · JADE-02-A03-R2（订单/账面八面按 T2 重做）——两轮：第一轮判退修；**R2a 后通过（代码侧）**

- 复验：X｜2026-10-05
- 对象：[A03-R2 任务书](round-jade-02-a-r2.md)（含 §7 回执）与 [A03-R2a 退修单](round-jade-02-a-r2a.md)；A 报告末尾“A03-R2”“A03-R2a”两段
- 基线：HEAD `28542af`（R2 第一轮复验记录）；工作区含 A R2/R2a 全部改动
- 结论：**R2a 后通过（离线＋真实运行时＋22 图逐面）**；A03（含 R1/R2/R2a）代码侧闭合，提交候选冻结

## 一、两轮过程

1. **第一轮（R2 交回）**：出图 22 图/518 阶段 0 失败/清理三事实全绿；逐面 montage 10/12 面对齐；但抓出 **D1**（待确认页“其余”卡因 `wx:if="{{pendingRest.length}}"` 在 glass-easel 运行时恒假而永不渲染）、**D2**（同族 `.length` 条件审计）、**D3**（老板待确认双按钮应并排）→ 判**未通过**，出 R2a 退修单；错误档案 JH-15。（记录：`28542af`）
2. **第二轮（R2a 交回）**：D1–D3 修复；X 清 compile 缓存 → 全新实例 → `--simulator` 全绿；逐面对照通过 → **通过**。

## 二、R2a 指纹核对（X 实测）

- 11 个改动文件字节/SHA256 与 A 报告 R2a-4 逐项一致（mismatch=0）：summary.js 66127/`5c9ba793…`、summary.wxml 9520/`f29ea730…`、requests.js 44178/`95c0d2bb…`、requests.wxml 6427/`47ba17b7…`、detail.js 30331/`3ef4aa79…`、detail.wxml 8101/`e86c5376…`、ledger-detail.js 11960/`c5e5bae9…`、ledger-detail.wxml 8087/`106ba245…`、jade.wxss 25522/`4395a76d…`、run-pages.js 388582/`c308fd2c…`、run-jade-user.js 162101/`4191050f…`。
- A 报告：总 212875 B；**原 204045 B 前缀 SHA256=`a6fcfc01ac9fc3ae99404798cab5d5e55c0294c4db2c1d191d5535acebeaa40d` 逐字节保持**（=R2 交回版全文件 hash；纯追加）。
- runner 冻结：**162101 B / `4191050f0a256dffd696c3e0f55b75e52a779abf7c6d1ec4e7d37bcd586abcc9`**（A 交付原样；本轮 X 未再热修——第一轮 X 的 `.jade-fab` 热修已在 A 的基线内）。

## 三、离线复跑（X）

| 命令 | 结果 |
| --- | --- |
| powershell / pwsh selfcheck | 均 exit0 / FAIL=0 / WARN=1 |
| node run-pages.js | **157 PASS / 0 FAIL**；静态 ID 149→151，**0 缺失、0 重复**，新增恰为 `P-160`/`P-161` |
| node run-jade-user.js | **102 PASS / 0 FAIL**（新增 `JU-102`：页数据 `.length` 全清/派生布尔在位/老板双按钮并排） |
| git diff --check | exit0 |
| 旧色扫描（八面页面/组件/样式） | `#7EDA84`/`#C9DDFF`/`#EAF2FF` **0 命中** |

## 四、真实运行时复验（390 模拟器，清缓存＋全新实例）

输出：`C:\Users\180423\AppData\Local\Temp\jade-01-p3-r1-simulator-e4VCaL\`（22 PNG + runtime-result.json 241710 B/`8daf970d…`）

- **22 图 / 566 阶段 0 失败 / exceptions=0 / renderFindings=[] / 清理三事实全绿 / backupRetained=false / passed=true**。
- **D2_PROBE 正/负两态全对**：
  - `pendingFinance={hasPendingRest:true,cards:2,restItems:1}`；`pendingSingle={hasPendingRest:false,cards:1}`（D1 正负双证）
  - `pendingAdmin={hasPendingRest:true,cards:2,actions:1,buttons:2}`（D3：两钮同一 actions 行）
  - `ordersPositive={showListEmpty:false,rows:3}` / `ordersEmpty={showListEmpty:true,notes:1}`
  - `ledgerPositive={showDaysEmpty:false,rows:3}` / `ledgerEmpty={showDaysEmpty:true,emptyNodes:1}`
  - `detailPositive={hasNotes:true,noteLines:1}` / `detailNegative={hasNotes:false,emptyLines:1}`
  - `logsPositive={hasLogs:true,folds:1}` / `logsNegative={hasLogs:false,folds:0}`；`completePayOptions=3`（组件属性条件保留）
- 关键图（字节/前16 hash）：17-pending-finance 19885/`e309d5ae…`；18-pending-admin 20860/`a106fad4…`；11-orders-staff 22032/`82a7bfcb…`；12-order-detail-staff 23047/`27f4979f…`；19-ledger-detail-finance 19972/`7845b603…`；21-order-edit-staff 20270/`6dce5166…`；22-boss-orders 22648/`e20eef10…`。

## 五、逐面对照（与 T2 源图并排）

| 图 | 结论 |
| --- | --- |
| 17-pending-finance | **“其余待确认”卡实际渲染**（阿陈面馆 +¥960 订单账·9月28日）；结构与 T2 32 一致 |
| 18-pending-admin | “其余”卡在；**看订单／确认入账同一行并排**；结构与 T2 41 一致 |
| 11 / 12 | 无回归；12 的“内部备注与信息项”按 `hasNotes=true` 正常显示（小王…到店前先联系） |
| 19 | 无回归；`hasLogs=true/folds=1` 覆盖修改记录折叠（首屏外，运行时探针补证） |
| 其余 8 面 | 沿用第一轮 montage 结论（与 T2 对齐），R2a 未触碰其结构 |

## 六、登记与限制

- D1–D3 关闭依据：代码（派生布尔/双钮容器）＋离线（P-160/161、JU-102）＋真实运行时（D2_PROBE 正负两态、22 图）。
- 首屏外内容（如 19 的“订单金额从订单修改/修改记录”折叠、13 的合计行）未逐屏滚动取图；以运行时探针/静态断言补证，如需逐屏图由后续全矩阵轮补。
- 未验证照挂：真机、320/375/430、系统大字/读屏、键盘、真云、C 独立审查（第 2 轮）、用户最终视觉确认。
- 提交冻结：`51258e0`（24 文件，+2102/−1813；定向 add，未含 tmp/output/design-preview）。

## 七、更正（2026-10-05，需求方复核后）——**撤回本报告“通过”结论**

需求方复核后指出“**不通过，你有按标准审核？这样式细节都不一样**”。X 复核确认：本报告只核到“结构/大色块/旧色清退/关键测量”，**没有做细节级核对**（文案、符号、金额格式、尺寸/形态），把“结构对齐”当成“样式通过”；231×495 的缩放截图也放过了细节问题。**撤回“通过”**，出 [A03-R2b](round-jade-02-a-r2b.md)，错误档案 **JH-16**。

已实锤的细节差异（详见 R2b）：

- **D1 双币符**：待确认卡渲染 `¥¥960 / ¥¥240`（`shortMoney` 自带 ¥，模板又补一个）；T2 为 `¥960 / ¥240`。
- **D2 金额格式**：T2 三卡 `128,600`（千分位、无 ¥）、流水 `+3,000 / −280`；现状 `¥128600`、`+¥3000 / −¥280`。
- **D3** 订单页缺 T2 的“搜索门店或备注”标签；**D4** 表头缺代理名（`磊记 · 磊城` / `磊城 · 技术人员`）；**D5** 统计卡高度、chips/搜索按钮尺寸、待确认标题、操作卡按钮等宽、底栏图标风格等需按 T2 原图逐项量取对齐。

更正后状态：A03-R2a **不通过**；候选 `51258e0` 保留为“未过细节验收的候选”；返修见 R2b。
