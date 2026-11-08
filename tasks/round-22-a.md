# 任务书 · 第 22 轮 · 线 A（选店页 / 归属显示 / 改角色入口样式 + preview）

> 派发：X（2026-10-02）｜**状态：READY（B 的 b / b2 都已交回并过闸，见 §五）**
> 能改：`**/*.wxss`、`project.config.json`、`docs/50/70/80`、DevTools/preview；
> 不许碰云函数、`utils/**`、业务 `.js/.json/.wxml`、`docs/76/77`、`tasks/**`。收工四行汇报。

## A22-1 选店页（`pages/user/store/`，B 已放好 js/json/wxml）

- 门店行：高度 ≥88rpx、字号 ≥36rpx、行间分隔清晰、选中态用主题绿（色值走 `utils/config.js`，别写死）；
- 空态文案（本租户还没有门店）要有，别留白屏；
- 底部安全区 `env(safe-area-inset-bottom)`；一屏一任务，不做多余动画。

## A22-2 归属显示（"归属：磊城 · XX店"）

- 落地页 / 注册页 / 用户页里那行归属文字统一口径：32rpx 灰、单行省略、太长不换行；
- **没扫码时不显示门店、只显示默认租户**（数据由 B 决定，你只做样式兜底：没有值时不留空框）。

## A22-3 用户列表「改角色」入口

- 入口按钮 ≥88rpx 点按区；角色选择（4 档）若是 chips/弹层：每档 ≥88rpx、选中态与现有 `chipOn/chipOff` 口径一致；
- 只有 admin 能看到入口（可见性由 B 的 `wx:if` 决定，你不要在 `.wxss` 里做隐藏逻辑）。

## A22-4 验证与证据

1. `selfcheck`（双解释器）`FAIL=0`；preview `CLI_EXITCODE=0` + 包体字节 + 二维码；跑完 `cli.bat close` 释放 `:9420`。
2. 截图/断言进 `docs/80`「第 22 轮 · A 验证」：① 选店页（有门店 / 空态）；② 归属行；③ 用户列表「改角色」入口 + 选择态；④ 账面往下滚**不再在 9 月就提示「已到最早可查月份」**（地板已放宽到 2026-01，配合 B21-3 跳空月）。
3. 真机结论原样记（机型 / 系统 / 微信版本没有就写"未采集"）。

## 五、闸门证据（X 已填，2026-10-02；A 可开工）

- **B 数据隔离 `e64658d`**：8 个云函数全部部署 + 回下载**逐字节 MATCH**（login 13201 B / oilRecord 20758 / oilRequest 48614 / serviceList 6261 / shiftList 7543 / userList 28160 / ledgerList 30362 / tenantMigrate 5285）；`tenantMigrate` 真跑回填 **38 条**（users 3 / requests 11 / oil_records 5 / ledger_entries 19），**再跑一次 0 条**（幂等）；烟测老数据照常可读。
- **B b2 `3417821`**：`userList` 部署后回读 **30907 B MATCH**；真云把 **001 升成财务**成功（`role:'finance'` 回读一致），改自己 `FORBIDDEN`、非法角色 `INVALID_PARAM`；空月地板 `2026-08 → 2026-01`。
- 双解释器 `FAIL=0 / WARN=2`（新页面 `pages/user/store` 尚无 `.wxss` 是其中一条 —— **就是你要收的**）；10 套件 **385**。
- 开工前确认 HEAD ≥ `3417821`，且工作区里 `.wxss` 只有你自己的改动。
