# 墨玉定向退修 JADE-02-A03-R3-R1 · A · jade-state 三态图标不渲染

## 1. 身份、版本、基线

角色：A；规格：JADE-1.0；基线：HEAD=`fec27c5`＋同批 X 提交（X 复验记录、runner 热修入库）。
R3 交付报告=`tasks/delivery-jade-01-a.md` 241776 B/`370B57FF…`；X 热修后的有效 runner=`tools/local-test/run-jade-user.js` 185303 B/`3e89df9e63d1f97efa08a7e877ec713f080834725c6480c0463823383f6cd9b0`（已随本单入库，你在这版上继续改）。
本单由 X 在 R3 模拟器复验后出具；需求方转交。先按 COORD-03 复述（目标/文件/约束/验收），X 核对后开工。

**需求方口径（2026-10-05，X 转记）**：状态块“先无图标”是需求方当时对 A 提问的答复（A 按此未画图标，**不算违规**）；现需求方确认**要图标**——三枚素材由 X 从设计图标库（Lucide 1.8.0 同源）提取并入库：`images/jade/active/clipboard-list.png`（库内导出，X 自渲染逐像素一致）、`images/jade/active/state-wifi-off.png`、`images/jade/active/state-shield-check.png`（后者两枚 96×96/#2D6A55）。本单任务＝**让图标渲染出来＋加守卫**，不是重画素材。

## 2. 本轮唯一目标

修复 `components/jade-state` 五态块在 **empty / error / forbidden 三态图标不渲染**（图标块只剩空白青瓷底），并补运行时＋静态守卫。
不包含：任何其他 R3 项返工、任何其他文件、任何业务/权限/金额口径。

## 3. X 复现已确认的证据（A 需自行复现并给根因）

- 模拟器 30 图目录：`C:/Users/180423/AppData/Local/Temp/jade-01-p3-r1-simulator-JcHlKM/`
  - `25-orders-empty.png`：订单空态 → 图标块为**空白青瓷圆角块**（无 clipboard-list 图形）；
  - `27-orders-error.png`：失败态 → 空白（无 wifi-off 图形）；
  - `28-orders-forbidden.png`：无权限态 → 空白（无 shield-check 图形）。
- 同批导航栏图标（同一 `images/jade/active/*.png` 路径模式）渲染正常 → 不是图片文件缺失或路径风格问题。
- 容器 `.jade-state__icon`（青瓷底、圆角）渲染正常，标题/说明/按钮占位正常 → 问题在**图标节点没有渲染**。
- 初判（A 须复现确认）：`jade-state.wxml` 用 `<slot name="icon">` 包住 `<image>`，而组件未声明 `options.multipleSlots: true`；本运行时会话（glass-easel）下命名 slot 的兜底内容不渲染。

## 4. 文件白名单与禁止

允许：

- `components/jade-state/jade-state.wxml`、`components/jade-state/jade-state.js`（按所选修法最小改；`.wxss`/`.json` 仅确有必要时）
- `tools/local-test/run-jade-user.js`（加运行时守卫；以 X 热修版 `3e89df9e…` 为基）
- `tools/local-test/run-pages.js`（加一条静态守卫）
- `tasks/delivery-jade-01-a.md`（仅追加）

禁止：其余全部（其他 R3 文件、`utils/config.js`、`styles/jade.wxss`、summary/requests/detail/ledger-detail、cloudfunctions、共享 mock、X 文档与旧证据）；不提交、不部署、不建对话、不继续下一包。

## 5. 编号步骤

1. 在模拟器复现三态空白（三张图在 §3 目录），给出根因判断（可用正/反例：临时启用 `multipleSlots` 或用裸 `<image>` 各验一次，诊断改动须逐字节还原并留档）。
2. 修（推荐 a）：
   - (a) 删除 `<slot name="icon">` 包装，直接渲染 `<image class="jade-state__icon-img" src="{{view.icon}}" mode="aspectFit" />`；“后续可换图标”的扩展点改为页面传 `icon` 属性即可；
   - (b) 或 `jade-state.js` 的 `options` 增加 `multipleSlots: true` 并保留 named slot。
3. 守卫：
   - runner：在既有 `emptyOrders / 27-orders-error / 28-orders-forbidden` 三个场景各断言 `.jade-state__icon-img` 存在、`size≈30×30`、`src` 为对应三图之一；
   - run-pages：静态断言所选修法（裸 image，或 `multipleSlots: true` 已声明），防止回归。
4. 离线：双解释器 selfcheck FAIL=0/WARN=1；`run-pages` 原 ID 全保留且只增；`run-jade-user` 离线 0 失败；`git diff --check`=0。
5. 交回四行＋字节/hash＋三态重出说明；X 重跑 `--simulator`（预期 30 图/0 失败/清理三事实全绿、25/27/28 三态有图形）后出预览码。

## 6. 契约与正反例

目标稿＝`docs/design-preview/jade-design-atlas.html` states 页（L2021-2023，T2 同页）：

- empty=`clipboard-list`、error=`wifi-off`、forbidden=`shield-check`；30px 线性图标 `#2D6A55`，青瓷圆角块（padding 17px / 圆角 22px）。

正例：三态实图中可见对应图形（与 X 入库三图一致）。
反例：空白图标块、错图标、用文字/emoji 顶替图标。

## 7. 必须保留

五态文案（含 `当前欠款已触发申报限制。请联系管理员核实；本页不提供在线还款。` 原句）、`action` 事件、debt 变体（本包不接页）、其余 R3 成果、X runner 热修行为（radiusEvidence 双通道“不伪填”、状态场景、滚动量/取消不滚动断言、`listError/listForbidden` 夹具）。

## 8. 验收

- `powershell`/`pwsh` `tools\selfcheck.ps1`：FAIL=0/WARN=1；`run-pages` 原 ID 0 缺失；`git diff --check`=0。
- X：清缓存 → `--simulator`：30 图/0 失败/清理三事实全绿；`25/27/28` 三态可见对应图标 → 出预览码交需求方真机。
- 未采集照写：真机（需求方）、320/375/430、系统大字/读屏、键盘、真云、C 审。

## 9. 交付与停止

COORD-06 四行＋字节/hash＋三态重出证据；只交本单，交回后停止。

## 10. 冲突报告

编号/基线/文件行号/观察事实/与哪条规范冲突/已排除什么/需要 X 决定什么。

## 11. X 回执（2026-10-05 复述核对：通过，可开工）

- 基线三件套与工作区状态由 X 复核一致（HEAD=`e9ee4af`、runner 185303 B/`3e89df9e…`、报告 241776 B/`370B57FF…`、三态实图目录 33 文件）。
- A 的根因证据 X 已独立复算：全仓仅两处 `<slot>`（`tap-feedback.wxml:16` 匿名、渲染正常；`jade-state.wxml:28` 命名、唯一失败点），且全仓无 `multipleSlots` 声明——命名 slot 兜底不渲染的判定成立，无需再做诊断性实跑。
- **① 选 (a)**：只动 `components/jade-state/jade-state.wxml`（删 `<slot name="icon">` 包装、直渲 `<image class="jade-state__icon-img" src="{{view.icon}}" mode="aspectFit" />`；扩展点＝页面传 `icon` 属性）。`.js/.wxss/.json` 不动；头部注释同步改“页面传 icon 属性替换”。理由：确定性最高，不依赖另一套未在本仓验证过的运行时开关。
- **② 守卫落点准**：runner 在 `emptyOrders`（图 25）/`27-orders-error`/`28-orders-forbidden` 三场景断言 `.jade-state__icon-img` 存在、`size≈30×30`（±0.5）、`src` 分别等于 `clipboard-list.png` / `state-wifi-off.png` / `state-shield-check.png`，原始值带进 `d2.r3States`；只断这三态（debt/loading 无图标属设计）。`run-pages` 加**新 ID** 静态守卫：`jade-state.wxml` 无 `<slot` 且含裸 `<image class="jade-state__icon-img" src="{{view.icon}}"`；原 ID 全保留、只增不减。
- 修后由 X 清缓存重跑 `--simulator`（预期 30 图/0 失败/清理全绿、25/27/28 三态可见图标）并出预览码；作者自测不代替该运行时证据。

## 12. X 复验结论（2026-10-06：通过）

- 指纹：`jade-state.wxml` 2167 B/`C2AEA4FC…`；`.js/.wxss/.json` 逐字节未动；报告 245945 B/`6BE1BC61…`（前 241776 B 前缀 `370B57FF…` 保持）。
- 离线：selfcheck 双解释器 FAIL=0/WARN=1；run-pages 165/0；run-jade-user 离线 106/0。
- 模拟器：3 次有界尝试（X 工具层热修 2 处：`R2_PRIMARY_ERROR` 打印、图标节点改“组件实例内查询”）→ **30 图/817 阶段 0 失败/清理三事实全绿**；icons 原始值＝三路径 30×30 全对（`d2.r3States.icons`）。
- 冻结：提交 `2a0300d`（38 文件）；有效 runner 187298 B/`67B4653D4C3238724035FD4699A072DFF3108314C3608DA02E984C3B91C6CD82`。
- 预览码：TOTAL 516.9 KB/529319 B；QR=`C:\Users\180423\AppData\Local\Temp\jade-02a-r3r1-x-verify\preview-jade-r3.jpg` 47898 B/`c30fc80e…`（470×470）。
