# 任务书 · 第 16 轮 · 线 B（账面/图表/订单页修正 · 开发）

> 派发：X（2026-10-01）｜开工基线：`38d8502`（工作区干净）｜口径出处：本轮方案（需求方已批准）
> 本轮**不改数据模型**；第 17 轮才做多租户。开工前：`git status` 干净 → `selfcheck.ps1` 必须 `FAIL=0`。

## 零、边界

| 你能改 | 你不许碰 |
| --- | --- |
| `pages/**` 的 `.js/.wxml/.json`、`utils/**`、`images/ui/ledger-chart.png`（覆盖）、`docs/10`、`tools/local-test/**` | **任何 `.wxss`**（A）、`cloudfunctions/**`（本轮预计不动）、`docs/50/70/76/80` |

- 不派子智能体；**不要自己提交**；WXML 不许新增字面量 `style="…"`。
- 收工清单硬规矩：**改了对外口径必须同步页头注释**（已三次翻车）。

## 一、主活（B16-1 ~ B16-6）

| # | 做什么 | 口径 |
| --- | --- | --- |
| B16-1 | 换统计图标 | `Copy-Item 'C:\Users\180423\Downloads\，indf\统计查询.png' images/ui/ledger-chart.png`（**覆盖、原样、不重编码**），`ICON.ledgerChart` 路径不变；新 SHA256 报给 X |
| B16-2 | 柱状图去文字 + 点击出数值 | `ledger-stats.js` 的 `drawBars` **删掉 `ctx.fillText`（月份序号）**；绘制时把每根的命中区存起来（CSS 像素：`x / width / 柱顶 y`）；canvas 加 `bindtap="onChartTap"`，命中（柱宽 ±8px）→ `tapIndex = i`，点空白 → `-1`；**数值用覆盖在 canvas 上的 `view` 气泡**（不用 canvas 画字），气泡内容"收 ¥x / 支 ¥y" |
| B16-3 | 月/年用文字切换 | `summary.wxml` 主收入区：**去掉 `icons.switch` 图标**，「本月收入 / 本年收入」这行文字**本身可点**（`bindtap="onToggleIncomeScope"`，行为不变）；排行维度切换与图表模式切换**保持现状**（第 14 轮口径） |
| B16-4 | 进出金额改色 + 不换行 + 缩写 | `utils/format.js` 新增 `shortMoney()`：`<10000` 显示整数元（无小数）、`≥10000` 显示 `x.x万`；日卡头顶**删掉「收 / 支」文字**，只留两个金额（收入绿 / 支出红，类名由 A 定，色值先加进 `THEME`）；明细行金额同样走 `shortMoney` |
| B16-5 | 订单圈重排 | `pages/staff/requests/requests.js` 的 `CIRCLES` 改成 **全部 / 待确认 / 进行中 / 待接 / 筛选**：待接 = `status='pending'`（服务端原始状态，已支持）；「已确认」不再占圈，仍可从「筛选」弹层进入 |
| B16-6 | 日卡不截断 + 滑到底跨月 | ① **先复现**：加用例（一天 N 条、跨页）断言 `days` 里**同一天只有一张卡**；若复现出截断，按证据修（跨页拼接 / 筛选口径 / 样式遮挡）；② `onReachBottom` 里 `hasMore=false` 时**自动加载上一月**：`loadPreviousMonth()` = 用 `shiftMonth(month,-1)` 请求、`mergeEntries` **append**（不 reset）、`month/monthText` 跟着切、`hasMore` 用新月的；设**最早可查月份**下限（配置项，默认 `2026-08`）防无限翻；③ 云函数接口**不改** |

## 二、用例（只增不减；基线 315）

- 图表：`drawBars` 无 `fillText` 调用（源码级断言）＋ 命中测试单测（给 x → 命中第 i 根/空白→-1）。
- 圈排：5 项顺序与新 key；点「待接」发的是 `status=pending`。
- 跨月：`onReachBottom` 在 `hasMore=false` 时请求上一月并 append（不断言 reset）、月份文本跟着变；到下限不再请求。
- 日卡：一天 N 条 + 分页两次加载 → `days` 中该日期只出现一次且条目数 = N。
- 金额：`shortMoney(980)=¥980`、`shortMoney(12345)=¥1.2万`；超长金额的渲染类名带不换行标记。

## 三、收工

`selfcheck FAIL=0`、套件只增不减；改动文件路径交回 X；**别改 `docs/76`**；不要自己提交；四行汇报。

