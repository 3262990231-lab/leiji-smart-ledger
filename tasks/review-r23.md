# 第 23 轮独立审查报告（C）

审查基线：第 23 轮后端 `82a22d0` → 显示名/派活 `265ebae` → 前端接线 `dbafb62` → 收口证据 `9da16c9` → b2 `240b81e` → A 样式收口 + 闸门/部署 `146bdaa`；开审时 `git log --oneline -1` = **`146bdaa`**，工作区干净
审查时间：2026-10-02 22:3x
审查范围：① 代理码模型 ② 只读与写库分离 ③ 权限（platform_admin / 换代理 accept 流）④ 前端接线 ⑤ 红线

---

## 结论摘要

- **【必须改】0 条 ／【建议改】2 条 ／【存疑】1 条**
- **一句话：有条件放行（代码侧）** —— 模型、只读/写库分离、权限门、前端接线全部独立复现通过；但两条建议改都是"云函数执法点"层面的真实缺口（bind 可绕过 accept 流程直切代理；issue/renew/disable/seed 四条写路径零行为证据且 mock 根本跑不了）。真机 4 条未采集，按未采集审。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain            （空）
$ git log --oneline -1              146bdaa X+A：第 23 轮 A 样式收口 …
$ git diff --name-status 82a22d0~1..HEAD   34 文件，+2482 / −447
$ 云函数改动 = agentCode（新）+ login（listStores 错误分支 + 显示名莆田）✅（前端提交 dbafb62 零云函数改动属实）
$ 包文件 = 仅 agentCode/package.json（自有清单）；零第三方库；二维码走官方 cloud.openapi.wxacode.getUnlimited ✅

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 29/25/140/11/60/41/43/12/7/26 → 394 PASS（+旧 DEFECT=1 → 395，与 X 对上）
  [WARN] agentCode|seed,issue,renew,disable / login|resolveInvite / shiftList|all,add 无页面入口（后端专用 + 停用，设计使然）
  FAIL=0  WARN=1   exit=0
  ⚠️ 任务书 §二 写的是 WARN=2（agent-code-image 无样式 + 后端动作）—— 开审时 A 样式已收口（146bdaa），
     实测回到 WARN=1 ✅（任务书本身基于 b183e59 的旧状态，如实记录）。
  ⚠️ pwsh 7 本机仍不存在 → 只复跑 5.1；pwsh 半程采信 X 记录。

$ Get-FileHash cloudfunctions\agentCode\index.js → 5348141089E4F0D2486EB9CD147D717C8114D584536BF5B77596B2763E1B33A6（14826 B）✅
$ Get-FileHash cloudfunctions\login\index.js      → BF9C9DB07D13AF18208AEE6A73344490F392D9DF602DCDC12FAD726E0DDF7762（13801 B）✅
```

---

## 二、五条逐条（复现/不复现 + 证据）

### 1️⃣ 代理码模型 —— 复现 ✅

我的探针：`resolve ZZZZZZ → valid/莆田/expiresAt:null`（磊城码无限期 ✅）；`resolve 123456 → valid + 到期日`（随机 6 位默认 30 天，`DEFAULT_DAYS=30`、`nextRandomCode` 全局唯一且**查历史码**不复用 ✅）；`resolve 000000 → NOT_FOUND` ✅；过期码 `EXPIRED`（bind 也拒）✅。
- 一个代理一个码：`issue` 先停旧码再发新码（`agentCode:212-218`）；`agent_codes` 是唯一数据源——函数内不碰 `stores`，旧 `?t=&s=`/选店页前端已停用（`invite.js` `@deprecated` 注释 + `store.js` 一律 redirect）✅。

### 2️⃣ 只读与写库分离 —— 复现 ✅（绑定侧见 R23-C-01）

- **`resolve` 只读**：探针 [1c] 对 resolve 前后 `agent_codes` + `users` 全量快照逐字符一致 ✅；真云走查（`docs/80` §55.4：resolve 前后 login profile 逐字段一致）与我的 mock 结论一致。
- **bind 只在显式确认后调用**：前端 `register.js` 扫码/输入只自动填码 + `resolve`，`bind` 在「确认绑定」按钮上；`invite.js` 注释"写库必须用户点确认"；未确认前 `users.tenant_id` 不变（P 套件 140 项覆盖注册链路 `resolve→register→bind` 顺序）✅。
- 重复绑定幂等：同码再绑 `unchanged:true`（探针 [2]）✅。

### 3️⃣ 权限 —— 大部分复现 ✅（一条缺口 R23-C-01）

- **platform_admin 门**：`issue/renew/disable` 只认 `users.platform_admin === true`（`isPlatformAdmin`）；探针 [3]：普通磊城 admin `issue → FORBIDDEN` ✅；**B0 契约**：全文件零 openid 名单（自检第 5 项 PASS）✅。
- **换代理 accept 流**：探针 [4]：用户 `requestChange` OK → 非目标代理 admin `acceptChange → FORBIDDEN` → 目标代理 admin OK → 最终 `tenant_id=other_agent`；跨代理/不存在/重复处理（`status!=='pending'`）全部拒绝；**历史单据不动**（探针 [5]：oil_records.tenant_id 保持 leicheng）✅。
- `pendingChanges` 只列"发给**我**这家的申请"（`to_tenant_id === me.user.tenant_id`）✅。

### 4️⃣ 前端接线 —— 复现 ✅

- 用户管理码卡只读：`users.js` `loadAgentCode`（status）+ `image` 二维码 + `agentCodeNote`（image 失败按"小程序发布后可用"提示）✅；记录页同源（`record.js` 同一对 status/image）✅。
- 注册/落地：6 位码输入 + `wx.scanCode` 自动填（`register.js:75-90` 试 path/result 双路）+ resolve 只读 + 确认才 bind ✅。
- 主页申请换代理（`home.js:216-226` requestChange）；管理端 `pendingChanges` + 接受/拒绝（`users.js`）✅。
- 选店页与 `s` 解析停用（`store.js` 不调 `listStores/pickStore`、`invite.js` 不再解析 `t_…__s_…`，旧 scene 返回 ''）✅。

### 5️⃣ 红线 —— 通过 ✅

- 零第三方库；二维码走官方 `wxacode.getUnlimited`（scene `c=<code>`、`envVersion:'trial'`、`checkPath:false`）✅。
- 前端提交 `dbafb62` 零云函数改动（云函数改动来自后端轮次 `82a22d0` + b2 `240b81e`，与本轮前端范围一致）✅。
- 敏感白名单：响应无 openid（`pendingChanges` 只回 `_id/nick/from/code`）；`shortMoney/省略号/fs-32` 未退化。
- 用例只增不减：385 → **394 PASS**（+DEFECT=1 = 395）；无删除旧用例。

---

## 明细

### R23-C-01 【建议改】`bind` 不分"首绑/换代理"：已归属用户可用任意有效码**直切代理**，绕过"换代理须目标代理 admin 接受"

- 位置：`cloudfunctions/agentCode/index.js:125-147`。
- 复现（我的探针 [2b]）：用户当前 `tenant_id=leicheng`，直接 `bind('123456')` → **OK，tenant 直接变为 other_agent**，全程无 `requestChange`、无目标 admin 接受。
- 判断：前端首页换代理只走 `requestChange`（接线诚实），但按本项目硬规则 1"前端隐藏按钮不算权限控制"，**换代理的口径必须在云函数侧成立**。当前 `bind` 对"已有归属且目标不同"的用户照写不误——拿到任意有效码的人可以自行切换归属，目标代理的 admin 审核形同虚设。这不是数据泄漏，是业务口径在执法点缺失。
- 期望修法（请 X 拍一个）：① `bind` 加守卫——`me.user.tenant_id` 非空且 ≠ 目标 → 拒绝（提示走申请流程）；或 ② 允许 `bind` 但要求该用户存在 `tenant_change_request.status === 'accepted'` 且目标一致。一行级改动 + 一条负向用例。
- 建议归属：**X 拍口径 → B**。

### R23-C-02 【建议改】`issue/renew/disable/seed` 四条写路径**零行为证据**，且 mock 根本跑不了它们

- 位置：`cloudfunctions/agentCode/index.js:174-253`；`tools/local-test/mock-cloud.js`（无 `db.createCollection`）。
- 复现（我的探针 [3]）：`platform_admin` 调 `issue` → mock 抛 `TypeError: db.createCollection is not a function` → 云函数回 `INTERNAL`。即：任务书 §二说的"请用 mock 独立复现 bind/requestChange/acceptChange/issue/renew/disable 与 seed 幂等"——**issue/renew/disable/seed 在 mock 里无法复现**（前三条都调用 `createCollection`，seed 也调）；真云又因"避免写库"未复跑。所以这四条写路径只有源码级正确性：权限门（我验了 issue 的 FORBIDDEN 分支）、唯一性、30 天默认、续期、停用、seed 幂等**没有任何行为级证据**。
- 期望修法：① mock 补一行 `createCollection`（幂等 no-op 即可）；② `run-cases` 补用例：platform_admin issue 成功（6 位数字、旧码被停、历史码不复用）、renew 延长、disable 后 resolve/bind 拒绝、seed 幂等（二次 seed created:false）、非 platform_admin 全拒。工作量小，收益是四条写路径不再裸奔。
- 建议归属：**B**（mock 一行 + 若干用例）；真云写路径仍可等首次实操时补回读。

### R23-S-01 【存疑】`seed` 的 bootstrap 例外边界：磊城 admin 可给磊城种**任意** 6 位码，不限于 `ZZZZZZ`

- 位置：`cloudfunctions/agentCode/index.js:179-203`。
- 现象：`canSeed` 放行"磊城 admin + tenant=磊城"的 `seed`，且 `code` 参数任意（只要匹配 `CODE_RE`）——bootstrap 例外本身合理（超管只兜底、不铺页面），但边界是"可种磊城的任意码"而不是"只补种 ZZZZZZ 这一条"。若某磊城 admin 误种第二个码，会出现同代理两码并存（与"一个代理一个码"冲突，且 `currentCodeOf` 只取第一条）。
- 期望：X 确认口径——seed 例外**只允许 code === 'ZZZZZZ'**（其他一律走 platform_admin 的 issue），或明确接受现状并写进 `docs/10`。
- 建议归属：**X 拍口径**（低，不阻塞）。

---

## 我没能验证的事（必须写）

1. **真机 4 条**：需求方尚未反馈；机型/系统/微信版本未采集（按任务书要求写"未采集"，不写成通过）。
2. **真云写路径**：bind/requestChange/acceptChange/issue/renew/disable/seed 未在真云复跑（X 为避免写库）；其中 issue/renew/disable/seed 连 mock 都跑不了（R23-C-02）。
3. **二维码真机效果**：`wxacode.getUnlimited` 在小程序**未发布版本**下预期失败（envVersion:'trial' 也受发布状态影响）——"发布后可用"提示是否如实呈现，真机未验。
4. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1。
5. **9 云函数 18/18 回下载**：本地 agentCode 5348141089E4…/14826 B、login BF9C9DB0…/13801 B 与声称一致；云端回下载半程采信 X 记录（`docs/80` §55.3/§57）。
6. **§53.5 双计 ¥900**：X 已结案待拍板，与本轮无关，不审。

---

## 结论

**有条件放行（代码侧）**：0 必须改 / 2 建议改（R23-C-01 bind 执法缺口、R23-C-02 四条写路径零行为证据）/ 1 存疑（R23-S-01 seed 例外边界）。第 23 轮整轮完成由 X 分诊判定。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-02 22:3x
被审基线：`git rev-parse --short HEAD` → **`146bdaa`**
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r23.md`
