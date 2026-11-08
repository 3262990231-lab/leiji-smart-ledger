# JADE-03-A05-R4-R4 · X 复验（2026-10-09）

结论：**接收与离线全绿；运行闸门在第 3 步停在 1 处口径冲突——文字数据行金额写 `¥700.00`，标准（R4-R4 §C02「点读和文字数据…每项带人/元」）与 A 自己写的运行断言要求「元」，而 A 的离线 `JS-48` 又钉了 `¥700.00`。判产品侧 1 处待改，不改断言。** 运行闸门后续步骤（04–14、详情两来源两粒度、Q01–Q06 原图）**未跑**。候选未冻结。

## 接收（X 自算）

- A 报告 [delivery-jade-03-a-r4-r4.md](delivery-jade-03-a-r4-r4.md) 16846 B / `d742f3436e6bd9559481265bbc2a26ebae58e9d7f01011d8b3d8bb52f02b841c`，保持原字节。
- 基线 [jade-03-a-r4-r4-baseline.json](jade-03-a-r4-r4-baseline.json)：24 白名单（**19 改 / 5 未改**，未改＝bottom-nav 三件＋ledger-stats.wxml/wxss）＋164 冻结**0 漂移**＋11 输入**0 漂移**；报告 §2 的 24 行字节/SHA 逐项复算 **0 处不符**。

## 离线（X 独立复跑）

PS5.1/pwsh7 selfcheck **FAIL=0/WARN=1**；run-pages **199/0**、run-jade-stats **49/0**、run-jade-user **112/0**、foundation 54/0、progress 66/0、finance 11/0、run-ledger **46/0**、requests 67/0；`git diff --check` EXIT=0。与 A 报数一致。

## 运行闸门（390，devtools）

`cli.bat auto --auto-port 9420` → `node tools/local-test/run-jade-user.js --r4 --simulator`；输出 `%TEMP%/jade-a05-r4-r3-xVglTR`。走到 `03-customer-both` 抛 `双开三线/双轴未闭环`；**清理三事实 `overall=true`**、`pendingClear/pending=0`、无写动作。

实际状态（`result.scenarios[2]`）与断言的逐项对照：

| 断言项 | 要求 | 实测 | 判定 |
| --- | --- | --- | --- |
| 父 mode | `both` | `both` | ✅ |
| 子 mode/innerMode | `both` | `both` | ✅ |
| 轴文案 | 含「左轴」 | `人（左轴）· 元（右轴）` | ✅ |
| 图例 | 3 条 | 消费客户（人·左轴）／新增注册（人·左轴）／消费金额（元·右轴） | ✅ |
| 文字数据每项带人/元 | 含「元」 | 行文＝`消费客户 1 人 · 新增注册 0 人 · 消费金额 ¥0.00` → **无「元」** | ❌ |

## 裁定 R-J04-A05-R4-R4-01（待 A 改，一处）

- 依据：R4-R4 标准 §C02「点读和文字数据只列开启系列，**每项带人/元**」；T2 原始设计文字数据是表头带「（元）」、单元格只放数字（`money()` 不带 ¥）——扁平列表形态下按标准写行内「元」。
- 修法（A，白名单内）：`utils/statistics.js` 的 `textRows` 的 `consumption` 与 `both` 两分支，金额改用与点读同源的口径（`plainMoney(cents) + ' 元'`，即 `700 元`，去 ¥ 与尾零）；同步离线 `JS-48` 的期望字符串（`消费金额 700 元`）。`people` 分支与图例文案不动。
- **不得**改运行断言或运行 runner 来消红；X 不代写 A 的这两处。
- 影响面：仅文字数据行与 `JS-48` 一条期望；不改接口、不改图、不改读数。

## 用户侧 T08 反馈（记录）

需求方看真机后明确「**线不压**」——即用户侧折线未压底栏。据此：模拟器 `12/13-*-nav` 的穿透按**开发者工具渲染差异**记录（X 不把它写成真机实测通过）；T08 的真机判定以用户复看为准，C 审时按此口径陈述。

## 交回

做了什么：接收复算、离线全量复跑、运行闸门一次有界运行、缺陷定位与裁定、用户 T08 反馈入档。

待确认：A 修完这一处后 X **重跑完整运行闸门**（三态真值表六跳、月跨阈值/反滚、详情两来源两粒度、Q01–Q06 原图、T08 底栏带），再谈冻结与 C 审。

下一步：A 交回补丁 → X 重跑 → 只出二维码（COORD-10）。活待办只在 76。

---

## 补记（2026-10-09）：R-J04 补丁接收 ＋ **完整运行闸门通过**

### 补丁接收（X 自算）

| 文件 | 申报 | 复算 |
| --- | --- | --- |
| utils/statistics.js | 24635 B / `728503e08eff631846b41846f4a7ffe8ea51afd3619f342c493e7c1f3acac99f` | ✅ MATCH |
| tools/local-test/run-jade-stats.js | 74079 B / `bd2ac86d781879ce936ef0fddc717934fbba52d5f9ca0e30a549e0765311e180` | ✅ MATCH |
| tools/local-test/run-jade-user.js（未动） | 232169 B / `06bbb3c1ce4f60b110121b8d7cbeabe050733e7bc2328db24af2391b8da3697b` | ✅ MATCH（与本人上次运行版同源） |
| tasks/delivery-jade-03-a-r4-r4.md（§11 追加） | 18479 B / `36362355ba73ccb6dae68d9f273611cefd72aa0328a103790df2811a710cc7eb` | ✅ MATCH |

冻结核仍 **164/164 零漂移**、输入 **11/11**；代码复核：`textRows` 新增 `consumptionYuanText = plainMoney(cents) + ' 元'`（仅有展示字段时去 `¥` 后补「元」，不反向解析），`people`/`未发生`/`readoutOf` 未动——与裁定边界一致。

离线复跑：pages **199/0**、stats **49/0**、user **112/0**、ledger **46/0**、requests **67/0**（另 foundation 54/0、progress 66/0、finance 11/0、双 selfcheck FAIL=0/WARN=1、diff-check 0）。

### 完整运行闸门（390，devtools）

`cli.bat auto --auto-port 9420` → `run-jade-user.js --r4 --simulator` → **passed=true、15 图、301 阶段 0 失败、清理三事实 overall=true**；原件 `tmp/jade-a05-r4-r4/x-runtime/`（runtime-result.json 183418 B）。

三态真值表全部闭环（父子 mode／单位／图例条数）：

| 场景 | parent | child | 单位 | 图例 | 读数（节选） |
| --- | --- | --- | --- | --- | --- |
| 02 人数 | people | people | 人 | 2 | 消费客户 1 人；新增注册客户 0 人 |
| 03 **双开** | both | both | 人（左轴）· 元（右轴） | 3 | 消费客户 1 人；新增注册 0 人；**消费金额 0 元** |
| 04 消费 | consumption | consumption | 元 | 1 | 消费金额 0 元 |
| 05 刷新后 | consumption | consumption | 元 | 1 | 保持消费 |
| 06 返回人数 | people | people | 人 | 2 | 两线恢复 |
| 07 按年双开 | both | both | 人（左轴）· 元（右轴） | 3 | 2026-01 桶 |
| 08 按年消费 / 09 回按月 | consumption | consumption | 元 | 1 | 年↔月切换保持 |
| 10 详情返回 | consumption | consumption | 元 | 1 | 指标不丢 |
| 11/12/13/14 底栏带 | money / people / both / consumption | 对应 | 对应 | 对应 | 底栏带四态均取到 |

- 文字数据行现在是 `… 消费金额 0 元`（R-J04 修复生效）✅。
- 金额柱图按住拖动 **-1→29** ✅；折线拖动仍因合成触摸不产生 CanvasTouch.x，**未验证**（真机判）。
- **新量值（T08 底栏几何）**：`bottomNavGeometry` = 组件 spacer 实高 **106** → `barTopDerived = 844 − 106 = 738`（**实测推导**，R3 的 738/772 假设就此闭合；`.jade-nav-bar` 自身为原生层仍不在 DOM）。
- T08 层叠：模拟器实图（12-people-nav / 13-both-nav）仍见 canvas 画在 cover-view 之上（带内精确墨迹 10/1 px，4× 裁片可见线与点穿过底栏白区）→ 记为**开发者工具渲染差异**；真机侧以需求方复看「**线不压**」为准，不写成 X 真机实测通过。

未验证照挂：320/375/430、大字/读屏/键盘、折线真实拖动、C 独立审查、用户最终视觉验收。
