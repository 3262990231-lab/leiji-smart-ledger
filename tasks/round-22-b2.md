# 任务书 · 第 22 轮 · 线 B2（改角色功能 + 空月地板放宽）

> 派发：X（2026-10-02，需求方口径：改角色"做成功能"；老板记账"不用"先待确认）｜基线：`e64658d`（干净）
> 能改：B 的可写清单（`cloudfunctions/**`、`utils/**`、`pages/**` 的 `.js/.wxml/.json`、`tools/local-test/**`、`docs/10`）；
> **不许碰** `.wxss`（A）、`docs/50/70/76/80`。开工前 `selfcheck FAIL=0`；收工 `FAIL=0`、用例只增不减（基线 **380**）、四行汇报、**不要自己提交**。
> ⚠️ 有云函数改动（`userList` 新增 `setRole`）→ X 闸门要**部署 `userList` + 回下载逐字节 MATCH**。

## B22b-1 改角色（需求方 2026-10-02 选"做成功能"）

1. **云函数 `userList` 新增 `setRole`**：入参 `{ userId, role }`
   - **只有本租户 `admin`** 能调（finance / staff / 普通用户一律 `FORBIDDEN`）；
   - `role` 白名单 = `user / staff / finance / admin`，其余 `INVALID_PARAM`；
   - **不能改自己**（防止把自己降权锁死）→ `FORBIDDEN`；
   - 目标必须**同租户**（跨租户 `NOT_FOUND`，与第 22 轮同一口径）；
   - 写入 `role` + `role_changed_at` + `role_changed_by`（**昵称快照，不存 openid**）+ 一条只读留痕。
2. **页面** `pages/admin/users`：用户卡片加「改角色」入口（**仅 admin 可见**）→ 选 4 个角色之一 → 系统 `wx.showModal` 二次确认
   → 调 `setRole` → 成功后刷新 + toast；取消**零请求**。
3. **用例（只增）**：admin 能改到 4 个角色；finance / staff / 普通用户 `FORBIDDEN`；改自己 `FORBIDDEN`；跨租户 `NOT_FOUND`；
   非法 role `INVALID_PARAM`；页面级 —— 入口仅 admin 可见、确认后调用链正确、取消零请求。`docs/10` 同步契约。

## B22b-2 空月地板放宽（真机反馈"已到最早可查月份"）

1. `utils/config.js` 的 `ledger.earliestMonth` 由 **`'2026-08'` 放宽到 `'2026-01'`**（当年 1 月起；跨年后由 X 复核一次）。
2. **跳空月规则不动**（B21-3：空月不渲染、继续往前往后取）；地板文案「已到最早可查月份」不变。
3. 用例：把地板相关断言改到新值（**只增不减**，旧断言改写要在汇报里写明改了哪几条）；ledger / pages 两套跑通。

## 交回时要给的

- 四行汇报 + 双解释器 `selfcheck` + 用例总数（基线 380）+ 明确写出「待 X 部署 `userList` 并回下载 MATCH」。
