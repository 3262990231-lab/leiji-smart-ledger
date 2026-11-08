# 墨玉任务 JADE-02-A03-R2b · A · 样式细节返修单（撤回 R2a“通过”后）

## 1. 来由

需求方 2026-10-05 复核后指出“**不通过，你有按标准审核？这样式细节都不一样**”。X 复核确认：R2a 只核到“结构/大色块/颜色清退”，**没有做细节级核对**（文案、符号、金额格式、尺寸/形态），而 231×495 的缩放截图也放过了细节问题——**撤回 R2a“通过”**，出本退修单。错误档案 **JH-16**。

## 2. 已实锤的细节差异（X 证据）

### D1 双币符 `¥¥`（硬缺陷）

- `summary.wxml:33/34`：`¥{{pendingLatest.paidText}}` / `¥{{pendingLatest.debtText}}`，而 `paidText/debtText` 走 `shortMoney()`（**自带 ¥**，见 `utils/format.js:61`）→ 待确认卡实际渲染 **`¥¥960` / `¥¥240`**（17/18 图与放大裁片均可见；T2 为 `¥960` / `¥240`）。
- 要求：此两处去掉模板里的重复符号（或用不带符号的数值）；并**全仓扫描** `¥{{...}}` 与 `Text` 字段的组合，确认无同类双符号。

### D2 金额格式与 T2 不一致

- T2（07/09）：三统计卡 `128,600 / 42,180 / 86,420`（**千分位、无 ¥**）；日卡流水 `+3,000 / −280`（**符号＋千分位、无 ¥**）；待确认卡为 `¥960 / ¥240`（带符号）。
- 现状：三卡 `¥128600 / ¥42180 / ¥86420`；流水 `+¥3000 / −¥280`（`money()=formatNumber`，无千分位且在模板里补 ¥）。
- 要求：按 T2 逐处对齐符号与千分位口径（账面统计/流水与待确认卡不同）；把选取规则写进报告，避免“同一函数到处用”。

### D3 订单页搜索卡缺“搜索门店或备注”标签

- T2 05/08/10：输入框上方有 `搜索门店或备注` 标签；现状只有 placeholder `输入关键词`。
- 要求：补标签（或按 T2 的层级重排），保留现搜索行为。

### D4 表头代理名缺失（先查取数，再补对照图）

- T2：品牌行 `绿创 · 磊城`；角色副题 `磊城 · 技术人员`。运行实证：`agentName` 为空 → 品牌行/副题只剩“绿创”“技术人员”。
- 要求：①查 `session.agentName()` 取数链（profile/attribution 字段）——若实现缺取数即修；若只是 runner 夹具未给代理名，**把夹具补上代理名**（brand/副题/账面期间副题三处都能出对照图）；②报告里给“夹具补名前/后”的截图或字段证据。

### D5 尺寸/形态细节（A 按 T2 原图量取后逐项改）

以 `tmp/pdfs/jade-acceptance-t2-model/` 的 T2 原图（780px=390pt×2）为准量取，至少覆盖：

- 订单三统计卡：高度/数字字号（现状 76px 高）；
- 订单搜索按钮与 chips：尺寸/圆角（现状 chips 高 44px）；
- “最新待确认”卡标题（字号/字重/颜色）；
- 详情“操作”卡两按钮：宽度比例（T2 等宽；现状不等宽）；
- 底栏：图标风格（T2 线性 vs 现 jade 填充图标）、label/marker 尺寸；
- 卡片圆角/内距/分隔线（按 T2 逐面量）。

交付时必须给 **“T2 量取值 → 实现值 → 改后值”逐项表**，并让 X 能用运行时测量（字号/高度/颜色/文案）逐项复核。

## 3. 白名单与禁止

白名单沿用 A03-R2（八面页面/组件/`utils/config.js` NAV·THEME 视觉区/`styles/jade.wxss`/两个 runner/A 报告追加）；D2/D1 若需动 `utils/format.js`（共用格式化）**先报 X**（该文件不在原白名单）。禁止项不变。

## 4. 验收

- 离线：selfcheck 双解释器 FAIL=0/WARN=1、`run-pages` 原 ID 全保留且数量只增不减、`run-jade-user` 0 失败、`git diff --check`=0。
- X：清 compile 缓存→重冻 runner→`--simulator`；按 D5 表逐项量取核对；17/18 图不得再出现 `¥¥`；金额格式/标签/代理名同屏对照 T2。
- 未采集照写：真机、320/375/430、系统大字/读屏、键盘、真云、C 审。

## 5. 交回

COORD-06 四行＋字节/hash＋原始输出＋D5 逐项表；交回后停止。

## 6. X 复验回执（2026-10-05）——**基本通过；1 处定向退修（搜索按钮宽度）**

**已核通过**：

- 9 个改动文件字节/SHA256 与 R2b-4 逐项一致；报告 223080 B，原 212875 B 前缀 `2a0f56ea…` 纯追加。
- 离线：selfcheck 双解释器 FAIL=0/WARN=1；`run-pages` **158/0**（静态 ID 151→152，0 缺失，+P-162）；`run-jade-user` 102/0；`git diff --check`=0。
- 运行时（清 compile 缓存＋全新实例；“诊断跑”输出 `jade-01-p3-r1-simulator-t5XdOs`，752 阶段全过）：**D1** `¥960 / ¥240`（无 `¥¥`）、**D2** `128,600 / 42,180 / 86,420` 与 `+3,000 / −280`、**D3** “搜索门店或备注”标签、**D4** `AGENT_NAME_PROBE={sessionBefore:'',fixture:'磊城',pageAfter:'磊城',roleLine:'磊城 · 技术人员'}` 全对；**D5 其余项**（统计卡 82、数字 19px、chips 44 胶囊、行主按钮 46、待确认标题、详情双按钮等宽）全过；22 图/清理三事实全绿。

**唯一未过（定向退修 R2b-1）**：

- `D5 搜索按钮=72×46`，要求 **52×46**。
- 根因（X 实测）：`styles/jade.wxss:191` 旧规则 `.jade--manage .jade-orders-search-button { min-width: 72px }` 未被清理；新规则只有 `width:52px`，`min-width:72px` 仍生效把宽度顶到 72。
- 修法：删除该旧 `min-width`（或在新规则显式 `min-width:0`）；其余不动。

**说明**：X 为一次摸清后续断言，曾临时软化该断言做诊断跑，随后已把 runner **逐字节还原**（168332 B/`d434fe82a56cfec6c6305c634f42e91fdd2c5c4fa0497b226aad888afe3966c6`）；A 修完交回后 X 用原版断言复跑确认 52×46。

## 7. X 复验回执 · R2b-1（2026-10-05）——**全绿；预览码已出**

- 指纹：`styles/jade.wxss`＝25620 B/`40d5ed64841c7cfa3fb9419762a1c6edb720c1f59b0ab28382ec7025e726ab35`（与 R2b-1-3 一致）；报告 225656 B、原 223080 B 前缀 `7e178f57afefb5e1bb77bfce4fb396c5187ffd573f0ea34a5bdd496dcb8ffc3` 纯追加；实读 `jade.wxss:208`：旧 `min-width:72px` 已删、新规则含 `min-width:0`。
- 离线：selfcheck 双解释器 FAIL=0/WARN=1、`run-pages` 158/0、`run-jade-user` 102/0、`git diff --check`=0。
- 运行时（清 compile 缓存＋全新实例）：**22 图 / 752 阶段 0 失败 / exceptions=0 / renderFindings=[] / 清理三事实全绿 / passed=true**；**原版断言全过（含 `.jade-orders-search-button=52×46±1.5`）**；`AGENT_NAME_PROBE={sessionBefore:'',fixture:'磊城',pageAfter:'磊城',roleLine:'磊城 · 技术人员'}`。输出：`jade-01-p3-r1-simulator-yawOFY`。
- 预览码：`cli.bat preview --project … --qr-format image --qr-output …` → `√ preview`；TOTAL **480.5 KB / 492030 B**；QR＝`C:\Users\180423\AppData\Local\Temp\jade-02a-r2b1-x-verify\preview-jade-r2b1.jpg`（47022 B/`e1b52dbd1848ec13…`）。
- 结论：R2b/R2b-1 细节返修**通过**；提交候选冻结=`e2c80ae`（14 文件，+488/−54；tmp/output/design-preview 未入库）。
