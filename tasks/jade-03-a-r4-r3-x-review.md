# JADE-03-A05-R4-R3 · X 复验（2026-10-08）

结论：**字节接收通过、离线全绿；运行闸门多数量值命中，但 T08 在模拟器未过——客户趋势折线穿进底栏白区（12/13 两张实图，底栏带内 110 个墨迹像素 x43..71）。** 折线拖动无法用合成触摸驱动（未验证）；金额柱图拖动已实证。生产候选仍未提交，无新部署、无真云写入、无 C 审与真机验收。

## 接收

- A 报告 [delivery-jade-03-a-r4-r3.md](delivery-jade-03-a-r4-r3.md) 12137 B / `84b33f39…`，保持原字节。
- 10 白名单＋报告 **11/11 字节与 SHA MATCH**；与 R4-R2 基线交叉，27 文件中 12 处变化＝R4-R2 六件＋本包十件，**白名单外零变化**；11 个冻结文件 **0 漂移**。
- 基线口径更正：基线 JSON 的 `baselineSuites` 原写 192/38/110，实际入包前为 **193/39/111**（含 R4-R2 的 P-197/JS-39/JU-111）；X 已按 A 复述更正该字段（责任记 X）。

## X 热修（测试工具，非生产代码）

`tools/local-test/run-jade-user.js` 两处工具 bug（A 新写的 R4-R3 探针）：

1. `placeChartAtNav` 用 `el.offset()` 取 `height` —— automator 的 `offset()` 只返回 `{left,top}`，宽高须 `size()`；首跑因此在 `overlap=NaN` 停下（不是产品缺陷）。
2. 折线拖动探针补 CanvasTouch 的 `x/y` 入参；顺带把 `.jade-main-hero` 加入量值列表（直接量导航下沿/抬头高，不再靠联立推算）。

有效版 **225925 B / `274c800f9cfd78675cc2b616c1db22a0cfe02682a0c20619f8d7a0b424cb2af7`**；热修后离线 `JADE USER 111/0`。

## 离线（X 独立复跑，非引用 A 日志）

PS5.1/pwsh7 selfcheck **FAIL=0/WARN=1**；run-pages **194/0**、run-jade-stats **45/0**、run-jade-user **111/0**、foundation 54/0、progress 66/0、finance 11/0、ledger 43/0、requests 67/0；`git diff --check` EXIT=0。

## 运行闸门（390，devtools，SDK3.17.3，安全区 top47/bottom810）

命令：`cli.bat auto --project <本项目> --auto-port 9420 --trust-project` → `node tools/local-test/run-jade-user.js --r4 --simulator`。三次有界运行：①工具 bug 停在 11 步（留档 `run1-toolbug-runtime-result.json`）→ 修；②通过 13 图/231 阶段；③补量值通过 13 图/**239 阶段 0 失败**/清理三事实 `overall=true`。原件归档 `tmp/jade-a05-r4-r3/x-runtime/`。

| 规则 | 目标 | 实测 |
| --- | --- | --- |
| R3-01 抬头 | 246.3±2；三胶囊顶距导航下沿 229.3±2 | `.jade-main-hero` top=**103**、height=**246.93**；`.jade-kpi-row` top=331.93 → 距导航下沿 **228.93** ✅ |
| R3-02 文案 | `2026年10月 · 按日/切换日月` | 原图可见 ✅（01/11/13） |
| R3-03 按日柱宽 | 柱宽 10、画布 38+n×27.05+8、图内横滑 | `#moneyBarCanvas` **884.54×140** ✅；拖动选中 -1→**29** ✅；柱宽≈10（0.586 缩放下 5-6px） |
| R3-04 支出环 | 98/70 同规格、可点选 | 源码＋离线 JS-42 ✅；**模拟器未取到该卡实图**（首屏之下）——未取证 |
| R3-05 内字 | 12/15/22 | 离线 JS-43 ✅；231px 缩图不足量字号——未逐项量 |
| R3-06 轴标题＋点读区 | 12px/#203129、五段式只一框 | 离线 JS-44 ✅；实图未覆盖该区域——未取证 |
| R3-07 拖动 | 两图按下→跟随→松手保留 | 金额柱图 ✅（clientX 路径）；**折线 ✗ 合成触摸不产生 CanvasTouch.x**，补 x/y 入参后仍无变化 → 未验证 |
| T08 图表不得压底栏 | 底栏白底/图标/安全区无图表墨迹 | **未过**：12-people-nav、13-consumption-nav 两张实图中折线与轴字穿进底栏带（精确色 110 px，x43..71）；11-money-nav 该滚动位未见墨迹（不构成反例） |

节点事实：`.jade-nav-bar`（cover 分支）与 `.top-nav__spacer` 在 automator DOM 中 **found=false**（原生 cover-view 不在 WebView DOM），底栏带判定用安全区估算值 navTop=738；截图尺寸本次为 **231×495**（缩略图），像素级结论只用精确色统计与放大裁片。

## 交回

做了什么：接收复算、离线全量复跑、两次工具热修、三次有界运行、量值与实图核验、归档。

产出：本报告、接收清单 [jade-03-a-r4-r3-x-intake.json](jade-03-a-r4-r3-x-intake.json)、`tmp/jade-a05-r4-r3/x-runtime/`；76/77/80 同步。

待确认：① T08 折线穿底栏是否真机同样发生（官方维护方口径：开发者工具需 cover-view、真机普通 view 即可覆盖——需真机/用户扫码判定）；② 折线拖动只能在真机或人工手势下验；③ 支出环与点读区实图未取。

下一步：只出二维码交需求方扫码（COORD-10），真机重点看折线是否仍压底栏与折线拖动；若真机同样穿底栏，出定向退修包（不再重复"再试一次"）。活待办只在 76。
