# 任务书 · 第 23 轮 b2 · 线 B —— `login.listStores` 补显式错误分支

> 派发：X（2026-10-02）｜**状态：READY**｜基线：`b183e59` 之后（以 `git log -1` 为准）
> 背景：A 在 `docs/80` §54.5 发现真云 `login|listStores` 报 INTERNAL；X 当轮真云复验**现状已恢复**
> （`[{id:'f8411664…', name:'莆田测试', code:''}]`，集合与记录都在）。**本任务不是修当前故障，是补健壮性**：
> 集合缺失 / 查询失败时不许伪装成"本租户没有门店"，也不许落进笼统的「服务异常，请稍后重试」。
> 能改：`cloudfunctions/login/index.js`、`tools/local-test/**`、`docs/10`（接口口径一行）。
> 不许碰：`.wxss`（A 的线）、其它云函数、`docs/76/80`。收工 `FAIL=0`、用例只增不减（基线 **394**）、四行汇报、**不要自己提交、不要部署**。

## 一、要做什么（B23b-1）

`login.listStores`（`cloudfunctions/login/index.js`，约 286-296 行）的 `db.collection('stores')…get()` 是该函数里唯一没有 `.catch()` 的查询。要求：

1. 查询失败（集合不存在 / 不可读等）时**返回明确的失败**（`fail(...)`，带自己的 code + message）；
   **不要**落进外层通用 catch 的 INTERNAL「服务异常」，也不要静默 `ok({list:[]})`。
   code / 文案你定，但必须在 `docs/10` 的 `login` 接口表对应行写清楚：`查询失败 → <CODE> <message>`，
   与「正常但本租户没有门店 → `ok({list:[]})`」保持可区分。
2. 正常路径零行为变化：有门店回 `[{id, name, code}]`；无门店回空列表；未注册仍回 `{list:[]}`（现状）。
3. 补用例（`tools/local-test/**`，只增）：mock 里让 `stores` 查询**抛错** → 断言返回明确失败（≠ 空列表、≠ 笼统 INTERNAL）；
   正常 / 空集合两条路径不回归。
4. 自检第 5 项（云函数不许写 openid 管理员名单）必须仍 `FAIL=0`；`cloudfunctions/**` 只改 `login/index.js` 一个文件。

## 二、交回

四行汇报 + 双解释器 `selfcheck` + 用例总数（基线 394）+ 明确写出"未部署、未提交"。
