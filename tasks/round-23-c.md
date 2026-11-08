# 任务书 · 第 23 轮 · 线 C（独立审查）—— §二 收口信息待填

> 派发：X（2026-10-02）｜**状态：READY —— §二 已由 X 填好；真机 4 条「未采集」，请按未采集审**
> 你的身份与铁律见 `docs/93-handover-c.md`；你能写：**只写 `tasks/review-r23.md`**，其余只读；**不提交、不部署、不改任何文件**。

## 一、审什么（第 23 轮：代理码）

1. **代理码模型**：一个代理一个码；磊城 = `ZZZZZZ`（`expires_at` 空 = 无限期）；其他代理是随机 **6 位数字**、默认 30 天；
   码**全局唯一且不复用历史码**；`agent_codes` 是唯一数据源（旧 `stores` / `?t=&s=` / 选店页已停用）。
2. **只读与写库分离**：`resolve` 只读不写；`bind` 必须由用户显式点确认才调用；未确认前 `users.tenant_id` 不变；重复绑定幂等。
3. **权限**：发放/续期/停用只认 `users.platform_admin === true`（**B0 契约：云函数里不许写 openid 名单**，自检第 5 项守）；
   换代理：`requestChange` 由用户发起，`acceptChange/rejectChange` 只有**目标代理的 admin** 能调，跨代理 `NOT_FOUND/FORBIDDEN`，历史单据字段不动。
4. **前端接线**：用户管理码卡只读（`status` + `image`，image 失败按"小程序发布后可用"提示）；记录页二维码同源；
   注册/落地 6 位码输入 + 扫码自动填 + 确认才绑定；主页申请换代理 + 管理端接受/拒绝；选店页入口与 `s` 解析已停用。
5. **红线**：零第三方库（码图走官方 `wxacode.getUnlimited`）；本轮**不改任何云函数**（`dbafb62` 只动前端与用例）；
   敏感字段白名单 / `shortMoney` / 省略号 / `fs-32` 口径不退化。

## 二、X 收口信息（2026-10-02 22:0x 填写）

- **提交链**：`82a22d0`（后端 agentCode）→ `265ebae`（显示名"莆田" + 派活）→ `3291a64`（任务书）→
  `dbafb62`（前端接线 19 文件，**零云函数改动**）→ `b183e59`（本任务书框架）。
- **闸门**（在 `b183e59` 上当轮复跑）：Windows PowerShell 5.1 与 pwsh 7 `selfcheck` 均 **`FAIL=0 / WARN=2`**；
  10 套件 **394 结果 / FAIL=0**（基线 385，只增 9；`run-cases` 内 `DEFECT=1` 为已知待拍板）。
  两条 WARN = ① `agent-code-image` 无样式规则（**A 样式未做**，已派 `tasks/round-23-a.md`，**本审请按"样式未收口"审，不要把 WARN 当通过**）；
  ② 后端专用动作无页面入口（设计使然，不返工）。
- **云函数**：9 个（`agentCode / login / oilRecord / oilRequest / serviceList / shiftList / userList / ledgerList / tenantMigrate`）
  × `index.js` + `package.json` 全部回下载**逐字节 MATCH**（18/18）；`agentCode/index.js` **14826 B / `5348141089E4…`**。原始表见 `docs/80` §55.3。
- **真云只读走查**（模拟器登录态 = 000 / admin / `platform_admin:true`）：`resolve ZZZZZZ` → `valid/莆田/expiresAt:null`；
  `resolve 000000` → `NOT_FOUND`；`status` → `ZZZZZZ / infinite`；**resolve 前后 `login` profile 逐字段一致**（只读证据）；
  `login|listStores` 现状 OK（`[{id:'f8411664…', name:'莆田测试', code:''}]`，§54.5 的 INTERNAL 已消失）。原始输出见 `docs/80` §55.4。
- **未在真云复跑（避免写库）**：`bind` / `requestChange` / `acceptChange` / `issue` / `renew` / `disable` 与 seed 幂等；
  请用 mock 独立复现，真云写路径按"未验证"记账。
- **preview**：`307186 B`，二维码 `%TEMP%\codex-preview-r23-final.jpg`（46602 B，2026-10-02 21:03）；
  注意：这是 A 样式未做时的包体，A 交付后会重出（`round-23-a.md`）。
- **真机结论：未采集** —— 需求方尚未反馈；机型 / 系统 / 微信版本也未采集。请按"未采集"审，**不要写成通过**。
- 附：`docs/80` §53.5 已由 X 结案（同一 request_id 被完成两次，9 月加油收入 1800 应为 900，账面多计 ¥900；
  未动数据，处置待拍板）——与本轮代理码无关，不阻塞本审。

## 三、怎么审 / 输出

- 自己跑 `tools\selfcheck.ps1` + `node tools/local-test/run-*.js`，与 §二 逐个核对（只增不减）；源码级断言自己复算；
  模拟器复现三条：`resolve` 不改库、`bind` 才写库、换代理必须目标代理 admin 接受。
- 报告落 `tasks/review-r23.md`：结论（N 必须改 / N 建议改 / N 存疑）→ 逐条证据（复现/不复现 + 命令 + 原始输出）→ 未验证项。
- 真机结论按 `docs/76` 登记读；没机型 / 系统 / 微信版本就写"未采集"。
