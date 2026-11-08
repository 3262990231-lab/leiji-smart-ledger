# 第 24 轮独立审查报告（C）

审查基线：第 23 轮收口 `146bdaa` → X 启动 `a10e75d` → B 主体 `4b8f69d` → X 闸门 `3f7a396` → X hotfix `daafe90` → A+X 收口 `2a62a9d`；开审时 `git log --oneline -1` = **`2a62a9d`**，工作区干净
审查时间：2026-10-02 23:5x
审查范围：① C 分诊修复（R23-C-01/02/S-01）② 用户管理 v2 ③ 待确认两处确认 ④ 代理码里页 ⑤ 红线 ⑥ §53.5 处置 + 软删一致性 hotfix

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】1 条**
- **一句话：可放行（代码侧）** —— 我上轮三条分诊（R23-C-01/02/S-01）逐条复验**已修复**；六条交付全部独立复现；唯一存疑是 `request_id` 唯一索引仍未做（应用层拦截是读-写非原子，真并发双写仍有理论窗口——X 已自列为"控制台可选加固"）。真机未采集，按未采集审。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain            （空）
$ git log --oneline -1              2a62a9d A+X：第 24 轮收口 …
$ git diff --name-status 146bdaa..HEAD   37 文件，+2329 / −587
$ 云函数改动 = agentCode / login / oilRecord / oilRequest / userList（5 个，全部落在本轮 6 条范围内）
  ⚠️ 任务书 §一.5 的红线句"除 agentCode/userList/login/oilRequest 外无其它云函数改动"漏列了 oilRecord
     —— 实际 diff 里 oilRecord 因第 6 条 hotfix 有改动，属任务书措辞遗漏（第 6 条本身列了），非越界。
$ .wxss 改动 = 恰好 5 处（agent-code 新建 + users/summary/record/requests 各一）✅ 全在线 A 域
$ 包文件 / miniprogram_npm = ZERO ✅（零第三方库）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 38/25/144/11/61/41/43/12/7/26 → 408 PASS（+旧 DEFECT=1 → 409，与 X 对上）
  [WARN] agentCode|seed,issue,renew,disable / login|resolveInvite / shiftList|all,add / userList|setStore 无页面入口（后端专用/停用，设计使然）
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh 7 本机仍不存在 → 只复跑 5.1；pwsh 半程采信 X 记录。

$ 5 云函数本地哈希（与 X §二 声称逐一一致）：
  agentCode 15799 B / 934C28AA4536… ✅   login 15346 B / 4E3FA823E450… ✅
  oilRequest 49003 B / 156DE944C88F… ✅   userList 35088 B / 39A1FFA3FC70… ✅
  oilRecord 21701 B / 7CAA2ACD23DD… ✅
```

---

## 二、六条逐条（复现/不复现 + 证据）

### 1️⃣ C 分诊修复（B24-1）—— 三条全部复现修复 ✅

我的探针：

```
[1] 换码直绑=FORBIDDEN tenant 未变=true 同租户幂等=true        ✅ R23-C-01 已修
[2] seed 非ZZZZZZ=INVALID_PARAM seed ZZZZZZ=OK 再seed幂等 created=false  ✅ R23-S-01 已修
[2b] platform_admin issue: OK code=852005 days=30 6位数字=true 旧ZZZZZZ被停=true ✅
[2c] 非超管 renew=FORBIDDEN                                       ✅
```

- `bind` 加"已有归属且目标不同 → FORBIDDEN（换代理请先发起申请）"（`agentCode:131-138`）；首绑/同租户/幂等未受影响 ✅。
- `seed` 只认 `ZZZZZZ`（其余 INVALID_PARAM）、tenant 固定默认代理、例外只看**调用者自己的租户**（`agentCode:182-203`）✅。
- mock 补 `db.createCollection`（幂等 no-op + lazy 建表）与 `where().update(data)` → `issue/renew/disable/seed` 四条写路径**现在有行为证据**（A-21~A-26 + 我的探针 [2b]/[2c]：6 位数字、30 天、旧码停用、幂等、非超管全拒）✅。

### 2️⃣ 用户管理 v2（B24-2）—— 复现 ✅

- **改角色 = 页面内底部弹层**（`users.js` `roleSheet*`，全程不碰 `wx.showActionSheet`、不连续 `showModal`；点遮罩/取消零请求；保存才 `setRole`）——P-137 新断言"全程不碰原生弹窗" ✅。`wx.showModal` 只剩注销等单次确认（非连弹）✅。
- **待入账整块移除**、**"改归属（门店）"入口撤除**（P-136 新断言"页面无 setStore/listStores 调用链"，云函数动作保留不动）✅。
- **注销**：按钮在停用旁；云函数守卫（自己 FORBIDDEN / 平台超管 FORBIDDEN / 最后一个启用管理员拒绝 / 软删 `deleted+deleted_at+deleted_by_name`，名称快照非 openid / 列表与计数过滤 deleted / 同微信号重新注册恢复原记录且**角色降回"客户"**，`login` 的 `deleted:true` 分支）——我的探针 [5]：`删自己=FORBIDDEN 删平台超管=FORBIDDEN 删普通用户=OK deleted=true by=店ad_lc` ✅。

### 3️⃣ 待确认两处确认 —— 复现 ✅

- 订单页"待确认"圈（`requests.js` statusView 链路）+ 账面"待确认订单"卡（`summary.js` `pendingRecords` 加载）两处都在 ✅。
- `userList.pendingRecords`：**finance 只读放开**（`!isAdmin && !(isFinance && action==='pendingRecords') → FORBIDDEN`），其余动作仍拒——我的探针 [4]：`finance pendingRecords=OK finance confirm=FORBIDDEN finance summary=OK`（summary 是第 12 轮就放行的旧口径，正确）✅。
- `confirmRecord` 仅 admin（探针 [4c] finance FORBIDDEN）；**requestId 路径与 recordId 等价**（探针 [4a]/[4b-fix]：两条路径都 `confirmed=true`）✅；全量、最新在前、不分页（pending 视图放宽到 `LIST_LIMIT_ALERT`，`oilRequest` diff 实据）✅。

### 4️⃣ 代理码里页 —— 复现 ✅

- `pages/admin/agent-code/agent-code` 新页：码文本 / 二维码（`agentCode.image`）/ 时效 / "小程序发布后可用"提示齐全；用户管理页与记录页都改成一**行入口 → 跳里页**（P-139/140 新断言"本页不再调 status/image，数据只在里页取"）✅。
- `images/ui/qr.png`（4101 B）入库并登记 `CONFIG.ICON.qr` ✅（自检第 12 项 24 张命名全过）。

### 5️⃣ 红线 —— 通过 ✅

- 零第三方库；写操作全走云函数（改角色/停用/注销/换代理/确认/记账全部云函数执法）；`.wxss` 恰好 A 的 5 处；敏感白名单（`deleteUser` 只留 `deleted_by_name` 名称快照）；`shortMoney`/省略号/`fs-32` 未退化。
- 用例只增不减：395 → **409**（run-cases 30→39 含 A-21~A-29、pages 140→144、requests 60→61），无删除旧用例。
- **P-136/137/139/140 的"机制替换改写"可接受**：四个用例改写都因机制变更（改归属撤除/原生弹窗改页内弹层/码卡改里页入口），新断言验的是**新机制**且含负向（"无调用链""全程不碰原生弹窗""本页不再调 status/image"），不是把旧断言改宽松的假绿 ✅。

### 6️⃣ §53.5 处置 + 软删一致性 hotfix —— 复现 ✅

我的探针：

```
[A] 未删重复: INVALID_PARAM | 这笔订单已经记过账了，请刷新后查看   ✅ 同 request_id 未删记录拒绝
[B] 已软删补记: OK 共2条                                           ✅ 软删后可补记
```

- `oilRecord.add` 加"同 request_id 的未删记录 → 拒绝"（`oilRecord:262-272`）；`oilRecord.list` / `totalDebtFor`、`oilRequest` 两处欠款聚合、`userList` 的 `debtReport`/`summary`/`pendingRecords`/`confirmRecord` 全部过滤 `deleted`（diff 实据）✅。
- 数据侧：软删 2 条较晚重复记录 → 9 月加油 **1800 → 900**（`docs/80` §59.7 真云回读记录，我无云访问权，采信 X 记录）；重复删同 id = NOT_FOUND。

---

## 明细

### R24-S-01 【存疑】`request_id` 唯一索引仍未做：应用层拦截是"读-写"非原子，真并发双写仍有理论窗口

- 位置：`cloudfunctions/oilRecord/index.js` 的重复拦截（先 `where` 查再 `add`）+ 控制台索引现状（未建）。
- 现象：现修复对"隔 10~12 秒的连续两次点击"（§53.5 事故形态）有效；但两个请求**同时**进入 `add` 时，两个 `where` 都查不到对方 → 两条都写成功。X 已如实自列"`request_id` 唯一索引未做（控制台可选加固）"。
- 判断：接受当前为"已修复事故形态 + 加固可选"；真并发窗口极小（同一操作者双开），但既然事故发生过一次，**建议在控制台补建 `request_id` 唯一索引**（真云 DDL，B/C 无权限，只能 X/需求方做），成本一次操作，收益是这条防线从"尽力而为"变"绝对"。
- 建议归属：**X**（控制台操作，不阻塞）。

---

## 我没能验证的事（必须写）

1. **真机**：机型/系统/微信版本仍未采集；改角色弹层、注销流程、两处确认、代理码里页的真机手感未验（A 的 17 断言 + 7 截图是模拟器侧，X 采信 A 记录、我交叉印证）。
2. **真云写路径**：重复记账拦截 / `bind` 守卫 / `deleteUser` / `register` 恢复 / `confirmRecord` 只有 mock 证据（A-21~A-29 + 我的探针）——X 未在真云复跑（避免写库）。
3. **pwsh 解释器**：本机无 PowerShell 7，只复跑 5.1。
4. **云函数回下载半程**：本地 5 组哈希与 X 声称一致；云端回下载采信 X 记录。
5. **§59.7 真云数字**（9 月 income=900、totalDebt 等）：采信 X 记录。
6. **preview**：317072 B 是 X 记录，我不跑构建。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 1 存疑（R24-S-01 唯一索引可选加固）。第 24 轮整轮完成由 X 分诊判定。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-02 23:5x
被审基线：`git rev-parse --short HEAD` → **`2a62a9d`**
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r24.md`
