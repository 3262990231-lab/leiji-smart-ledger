# 任务书 · 第 22 轮 · 线 B（数据隔离：单环境 + tenant 多租户 / 门店码归属）

> 派发：X（2026-10-02，需求方口径见 `docs/76` §十三）｜基线：`9f38bf8`（干净）
> 能改：`pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.json/.wxml`、`utils/**`、`tools/local-test/**`、`cloudfunctions/**`、`docs/10`
> **不许碰** `.wxss`（A）、`docs/50/70/76/80`。开工前 `selfcheck FAIL=0`；收工 `FAIL=0`、用例只增不减（基线 **365**）、四行汇报、**不要自己提交**。
> ⚠️ 本轮**改动全部云函数**（每个读写都要按 tenant 过滤）→ X 闸门要**逐个部署 + 回下载逐字节 MATCH**。

## 需求方口径（2026-10-02，原话要点）

> "对外表现为**一店一码**（谁扫谁的店，客户和店员都不用再选），但**码里同时带 `tenant_id` 和 `store_id`**，
> 隔离靠 tenant、落点靠 store。嫌码太多就先出一租户一码 + 扫码后选店，把门店归属做成**可改字段**，
> 两种能平滑互换 —— 只要码数据结构一开始就留了这两个字段。"

## B22-1 数据模型：tenant 落到每个文档上

1. `users` 增 **`tenant_id`**（必填）与 **`store_id`**（门店归属，**可改字段**）；新注册用户由**码**决定初值。
2. **业务集合**（`requests` / `oil_records` / `ledger_entries`，以及 `shifts` 若在跑）每条写入时都要带
   **`tenant_id`**（**从 caller 继承，前端传的一律不认**）+ 现有 `store_id` 语义不变（= 客户/门店的 `users._id`）。
3. **一次性回填**：现有全部数据 → `tenant_id = 'leicheng'`（磊城）；迁移写成**可重跑的幂等操作**，
   只补字段、不改其它值（跑完给出每个集合补了多少条）。
4. `utils/config.js` 增 `TENANT` 区：默认租户、码前缀等常量（名字自定）。

## B22-2 码：`{tenant_id, store_id}` 两个字段从一开始就带

1. 新增 `stores` 集合：`{ _id, tenant_id, name, code, active, deleted, created_at }`；`code` 唯一、可停用、可换发。
2. 扫码头：小程序码 `scene` 用 `t_<tenantId>__s_<storeId>`（`scene` ≤32 字符、字符集受限 → id 取短码，不许塞中文）；
   普通二维码/分享链接走 `?t=<tenantId>&s=<storeId>` 兜底。**两种入口解析到同一份 `{t, s}`**。
3. 扫码结果只存本地/全局（`app.globalData.invite` 或等价），**注册/登录时交给云函数**；
   云函数（`login` 或新 action）**校验 `{t,s}` 是否存在且 `active`** 再落 `users.tenant_id / store_id`；
   校验不过：**不阻断注册**，落默认租户并在返回里带 `inviteInvalid: true`（前端提示"邀请码无效，已按默认归属"）。
4. **两种模式平滑互换**：`s` 为空 = 一租户一码 → 注册后进"选店"（只列同 tenant 的门店）；
   `s` 非空 = 一店一码 → 直接落点。**后续改店只改 `users.store_id` 一个字段**，不动历史数据。

## B22-3 云函数：读写全部按 tenant 过滤

1. 每个 action 先取 **caller 的 `tenant_id`**（从 `users` 记录读，别信前端），所有查询/聚合加
   `tenant_id == caller.tenant_id` 约束：`login` / `oilRecord` / `oilRequest` / `ledgerList` / `userList` /
   `serviceList` / `shiftList` 全都要过。
2. **跨租户一律当"不存在"**：`NOT_FOUND`（别用 `FORBIDDEN` —— 不泄漏"别的租户有这个 id"）。
3. **平台超管**：`PLATFORM_ADMIN_OPENIDS` 写在**云函数内**（`AGENTS.md` 硬规则 2），命中者可跨租户**只读**；
   默认**留空**（= 全部按租户隔离）。
4. `debtReport()` / 汇总 / 排行这类**全表聚合**逐个加 tenant 约束（最容易漏，逐个点名改）。

## B22-4 前端：扫码 → 归属 → 可改

1. 启动/落地页解析 `scene` 或 `?t=&s=`，存 `{t, s}`（含云函数校验后回显的"店名"）。
2. 显示一行"归属：磊城 · XX店"（文案/样式归 A）；没有码时按默认租户、不落店。
3. 管理端（用户列表）**门店归属可改**：改 `users.store_id` + 留痕，权限 = 本租户 admin（finance 可看不可改）。
4. 一租户一码模式下的"选店"入口：只列同 tenant 的 `active` 门店。

## B22-5 用例（只增不减）

1. 租户隔离：A 租户 admin 拿 B 租户的 `requestId / userId / ledger id` 调读/写 → **`NOT_FOUND` 且不动数据**。
2. 码：`{t,s}` 合法 → 正确落 `tenant_id/store_id`；`s` 非法/停用 → 默认租户 + `inviteInvalid`；`t` 不存在 → 同上。
3. 改店：只改 `users.store_id`；**历史 `requests/oil_records/ledger_entries` 的 `tenant_id`、金额、归属快照都不变**（逐字段断言）。
4. 回填幂等：跑两遍，第二遍 0 改动。
5. 超管名单为空时跨租户一律 `NOT_FOUND`；非空时超管可读、**写操作仍按本租户**。

## 待拍板（X 已按默认写，需求方一句话可改）

1. **门店 = 客户门店**（现 `store_id` 指的就是客户的 `users._id`）—— 本轮沿用，不新造概念。
2. **平台超管默认留空**（要跨租户看数据就给我一个 openid，我写进云函数）。
3. **先做"一店一码"**（对外表现已定），"选店"入口一并留好。

## 交回时要给的

- 四行汇报 + 双解释器 `selfcheck` + 用例总数（基线 365）+ 改了哪些云函数（**逐个列出**，X 要逐个部署回读）。
