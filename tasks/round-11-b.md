# 任务书 · 第 11 轮 · 线 B（补第 10 轮没交的第 ③ 块：顶部导航）

> 派发：X（2026-09-29）｜开工基线：`ddce6bc`（工作区干净）
> **背景**：第 10 轮的 ① 详情页动作、② 进页面提速都交了；**第 ③ 块全页导航没交** ——
> `components/top-nav/` 目前**只有线 A 写的 `top-nav.wxss`**，没有 `.js/.wxml/.json`，也**没有任何页面引用 `top-nav`**。
> 本轮就把这一块补完；口径与 `tasks/round-10-b.md` §三（B10-8~B10-10）**完全一致**，不要另起一套。
> 开工前：`git status` 干净 → `selfcheck.ps1` 必须 `FAIL=0`。

---

## 一、先读两样东西（别跳过）

1. `tasks/round-10-b.md` §三 —— 属性、行为、接入名单的原始口径；
2. `components/top-nav/top-nav.wxss` —— **线 A 已经写好的样式**（含类名表与尺寸）；
   **类名以这个文件为准，不许自己另起一套**。

## 二、要做的事

| # | 做什么 | 口径 |
| --- | --- | --- |
| B11-1 | 新建 `components/top-nav/top-nav.js / .wxml / .json` | 属性：`title`（必填）、`showBack`（默认 false）、`showRefresh`（默认 false）；绿色底走 `CONFIG.THEME.primary`；标题**真居中**；返回 / 刷新用 `images/ui/back.png` / `refresh.png`；状态栏高度与胶囊让位**抽公共**（别从 `requests.js` 复制第二份）；`onBack` = 有上一页 `navigateBack`，否则回落地页 |
| B11-2 | **10 个在用页面接入**（名单 = `tools/local-test/run-pages.js` 的 `SCALE_PAGES`） | 每页 json：`navigationStyle: "custom"` + `usingComponents`；wxml 顶部 `<top-nav>` + 占位；**客户端三页（`user/home`、`user/service`、`user/request`）与 `index` 不装返回箭头**；`workbench` / `schedule`（废弃）**不接** |
| B11-3 | `staff/requests` 与 `staff/requests/detail` 改用组件 | 行为、外观不变（`onRefresh` 仍走各自方法；订单页的真居中 / 无「…」/ 筛选弹层不受影响） |
| B11-4 | 用例（只增不减；现 242 例） | ① 10 页 wxml 都引用 `top-nav`；② 客户端三页**无返回**；③ 废弃两页**未接**；④ 订单页两页行为回归（沿用第 8 轮的断言，别删） |

## 二·补、真机反馈三条（R11-U-01~03，口径见 `docs/76` §七 / §7.1；**需求方 2026-09-29 定稿**）

| # | 做什么 | 口径 |
| --- | --- | --- |
| B11-5 | **红档判据改** | `oilRequest` 的红档（`alertOf`）：红 = 「未完成」或「该客户**实时欠款 > 0**」；**去掉 `debt_settled_total > 0` 这条永久判据**（已结清过的客户不再长期红，**只有结清那一次要**）。`utils/config.js` 的 THEME 注释、`utils/status.js` 的 `orderCardStyle` 同步改口径；**色值一个都不动**（红仍 `#D93025`），呈现走**卡片底色** |
| B11-6 | **「完成」要真反馈** | 详情页「完成并记账」：点击 → loading（按钮禁用 + "处理中…"）→ 成功/失败 toast（失败带云函数原文）→ **回读**详情并置 `ordersDirty`；**不许再出现"外面无反应、里面已取消/已变"** |
| B11-7 | **金额改三段** | 卡片与详情：**应收**（欠的部分用**小字 "+"** 标注）/ **已收** / **还欠**（**含历史**：该客户累计欠款，不只本单）——不再显示"收款 + 欠款"的相加。数据：应收=本单金额、已收=`paid_amount` 镜像、还欠=**实时**累计欠款（`oilRequest` 的实时 map 直接带出） |
| B11-8 | 用例（只增不减） | 红档：结清后**不再红** / **结清那一次仍红** / 未完成仍红（负向对照）；「完成」：loading + 成功 toast + 回读；三段金额：三格齐全 + 无镜像显示 `—`（**不许当 0**） |

## 三、边界 / 收工 / 坑（同第 10 轮）

- 不改 `.wxss`（A 的 `top-nav.wxss` 已就位，缺样式找 A）；不改 `cloudfunctions/**`（本轮没有云函数活）；
  WXML 不许新增字面量 `style="…"`；不要派子智能体；**不要自己提交**。
- 收工：`selfcheck FAIL=0`；`run-pages` 全绿、用例数只增不减；汇报固定四行（做了什么 / 产出文件绝对路径 + 字节数 / 待确认 / 下一步）。

