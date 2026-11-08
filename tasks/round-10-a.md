# 任务书 · 第 10 轮 · 线 A（造测试订单 + 导航样式 + 提速复核）

> 派发：X（2026-09-29）｜开工基线：`61e1eea`（工作区干净）
> 本轮：**① 造 6 条测试订单（R10-U-02）② 顶部导航组件的 `.wxss`（R10-U-01）③ 复核 B 的提速改造（R10-U-04）**。
> 开工前：`git status` 干净 → `selfcheck.ps1` 必须 `FAIL=0`。

---

## 零、边界

| 你能改 | 你不许碰 |
| --- | --- |
| `components/**/*.wxss`、`pages/**/*.wxss`、`project.config.json`、`docs/50`、`docs/70`、`docs/80` | `cloudfunctions/**`、`pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.wxml/.json`、`utils/**`、`app.json`、`docs/76` |

- 不要派子智能体；不要自己提交。

## 一、A10-1 造 6 条测试订单（R10-U-02，需求方拍板："对"= 订单）

要求（每一步都要**命令 + 原始输出**，写进 `docs/80` 新一节）：

1. **必须走云函数**（项目硬规则：所有写操作走云函数），不许直接往数据库塞；
2. 覆盖 **6 种状态**：`pending`（待接）/ `accepted`（进行中）/ `done` 未确认（待确认）/ `done` 已确认（已完成）/ `cancelled`（已取消）/ `terminated`（终止）；
3. **挂在 `001` 名下**（这样管理端列表能看到、能测接单/完成）；金额与量都填**小数值**（如 100 升 / 200 元），别用测试垃圾数据污染统计口径时就写清"这是测试单"（备注里带 `[测试]` 前缀）；
4. 每条**写完全部回读**（列表/详情各一次），把 `_id` 登记到 `docs/80`（将来要删照单点名）；
5. 脚本放**临时目录**（不入库）；跑完 `cli.bat close`（报 `EPERM` 就如实写）。

## 二、A10-2 顶部导航组件样式

- B 会新建 `components/top-nav/`（`.js/.wxml/.json`），类名表：`top-nav / top-nav__bar / top-nav__back / top-nav__title / top-nav__acts / top-nav__icon`。
- 你写 `components/top-nav/top-nav.wxss`：绿色底由数据绑定（不写死色值）、**标题绝对定位真居中**（照订单页那份抄）、图标 **52rpx**、可点区 **≥88rpx**、与系统胶囊留间距。
- 10 个页面接入后，页面顶部留白（B 给的 spacer）与内容间距由你补齐；**页面级 `.wxss` 一律不许出现 `font-size` / `font-weight`**（P-56 硬查）。

## 三、A10-3 提速复核（R10-U-04）

- 用 mock 计数复核 B 的"缓存命中 → 不重复请求"（自己写临时探针，别改 `tools/local-test/**` 的断言去迁就实现）；
- 真机：四页（`user/home`、`user/request`、`finance/summary`、`admin/users`）**进出两次**的体感 + `initialRenderingCache` 是否生效（页面 json + 观感），如实写进 `docs/80`（机型 + 系统 / 微信版本；缺就写"未采集"）。

## 四、收工前必做

1. `selfcheck.ps1` → `FAIL=0`；`P-50/51/52/55/56`（适老刻度）全绿、用例数只增不减；
2. 改动文件路径交回 X；**别改 `docs/76`**；**不要自己提交**；
3. 汇报固定四行（做了什么 / 产出文件绝对路径 + 字节数 / 待确认 / 下一步）。

