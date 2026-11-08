# 任务书 · 第 24 轮 · 线 B（C 分诊修复 + 用户管理 v2）

> 派发：X（2026-10-02）｜基线：`146bdaa`（干净，交付前以 `git log --oneline -1` 为准）
> 来源：需求方 7 条界面反馈（2026-10-02）+ C 报告 `tasks/review-r23.md` 分诊（`docs/70` §3.8）。
> 能改：`cloudfunctions/**`、`pages/**` 的 `.js/.json/.wxml`、`components/**` 的 `.js/.json/.wxml`、`utils/**`、
> `tools/local-test/**`、`app.json`、`docs/10`、`images/ui/qr.png`（新图标入库）。
> **不许碰**：`**/*.wxss`（线 A）、`docs/70/76/77/80`、`tasks/**`、`project.config.json`。
> 收工：双解释器 `FAIL=0`、用例只增不减（基线 **395**）、四行汇报、**不要自己提交、不要部署**。

---

## 第一批：B24-1 · C 报告分诊修复（3 条）

### B24-1.1 `agentCode.bind` 加"换代理"守卫（R23-C-01）

- 现状：已归属用户拿任意有效码直调 `bind` 就能切代理，绕过"换代理须目标代理 admin 接受"。
- 改法（定死）：`bind` 里读当前调用者 `me.user.tenant_id`；
  - **已有归属且 ≠ 目标租户** → `fail(C.CODE.FORBIDDEN, '换代理请先发起申请，由目标代理管理员接受')`，**不改任何库**；
  - 无归属（首绑）或同租户 → 维持原逻辑（写 `tenant_id`、留痕、同码幂等 `unchanged:true`）。
- 用例（`run-cases.js` 或 `run-features.js`，按套件原有风格挑一个，只增）：① 已归属直绑不同代理 → `FORBIDDEN` 且 `users.tenant_id` 不变；
  ② 首绑（tenant 为空）→ OK；③ 同码重绑 → `unchanged:true`。

### B24-1.2 `seed` 例外收紧（R23-S-01，X 已拍板）

- `seed` 的 bootstrap 例外**只允许 `code === 'ZZZZZZ'`**（磊城码）；传其它 code → `fail(C.CODE.INVALID_PARAM, 'seed 仅用于磊城 ZZZZZZ')`。
- `docs/10` §4.9 的 `seed` 行写清这条边界（"一个代理一个码"，历史码不复用）。
- 用例：① 磊城 admin `seed ZZZZZZ` → created；二次 → 幂等 `created:false`；② 磊城 admin `seed 123456` → `INVALID_PARAM`；③ 非 platform_admin → `FORBIDDEN`。

### B24-1.3 mock 补 `db.createCollection` + 四条写路径用例（R23-C-02）

- `tools/local-test/mock-cloud.js`：给 `db` 补 `createCollection`（**幂等 no-op**；按 `agentCode/index.js` 里的调用方式对齐真云语义——
  已存在时真云会抛错、代码里有 `catch` 忽略，mock 直接 no-op 即可）。补完先自证：`platform_admin issue` 在 mock 里不再 `TypeError`。
- `run-cases.js` 新增（只增）：
  - `issue`：platform_admin 成功 → 码为 6 位数字、`expires_at` ≈ 30 天后、同租户旧码被停用、历史码不复用；
  - `renew`：到期日延长；`disable`：之后 `resolve`/`bind` 均拒绝；
  - `seed`：二次 seed 幂等（`created:false`）；
  - 非 platform_admin 调 `issue/renew/disable` → `FORBIDDEN`。

---

## 第二批：B24-2 · 用户管理 v2（需求方 1–4 + 改角色报错）

### B24-2.1 用户管理页瘦身（`pages/admin/users/`）

1. **删除整块"待入账"**：wxml 卡片、`users.js` 的 `pending` data / `loadPending` / `onConfirmRecord` / 调用点 / 缓存字段全部移除。
2. **代理码大卡改成一行入口**：入口行点击 `wx.navigateTo({ url: '/pages/admin/agent-code/agent-code' })`；
   `users.js` 里的 `loadAgentCode / loadAgentCodeImage` 与 `agentCode*` data 一并移除（改由里页自己取数）。
3. **删除"改归属（门店）"入口**：wxml 按钮、`onChangeStore / loadStores / onPickStore` 调用链移除；
   云函数 `login.pickStore / listStores` **保留不动**（只撤页面入口）。
4. **改角色改成页面内底部弹层**（修"操作已取消"）：
   - 根因：`wx.showActionSheet` 关闭后立刻 `wx.showModal`，第二次原生弹窗在真机失败 → catch 成"操作已取消"，云函数从未被调到。
   - 新交互：点"改角色"→ 打开自绘底部弹层（4 档角色行，当前角色高亮）→ 选中 → 点"保存"→ 调 `userList.setRole`
     （loading + 成功后 toast/刷新/关闭；点遮罩或"取消"→ 关闭、零请求）；**全程不调用 `wx.showActionSheet` / 连续 `wx.showModal`**。
   - 弹层结构由你写（复用现有筛选弹层的 mask/sheet 类名口径），样式由线 A 补。
5. **注销按钮**：放在"停用"旁，点击 → **单个** `wx.showModal` 二次确认（文案含"注销后不能登录、历史单据保留"）→ `userList.deleteUser`。
6. **自己那一行**：给行数据加 `isSelf`；自己的"改角色 / 停用 / 注销"渲染成禁用态并提示"不能对自己操作"（云函数守卫保持不动）。

### B24-2.2 待确认订单 · 两处确认（口径已定：全量、最新在前、不分页）

1. **云函数 `userList.pendingRecords`**：
   - **放开 finance 只读**：finance 角色调用 `pendingRecords` 正常返回，其余 `userList` 动作对 finance 维持 `FORBIDDEN`；
   - **全量**：去掉 `C.PENDING_LIMIT` 截断（改为 `LIST_LIMIT`/1000 上限即可），保持 `recorded_at` 倒序（最新在前）。
2. **云函数 `userList.confirmRecord`**：新增 `requestId` 入参支持——`recordId` 优先；只有 `requestId` 时按
   `request_id` 在同租户未删记录里找 `confirmed:false` 的那条再走原确认逻辑（找不到 → `NOT_FOUND`）。
3. **订单页**（`pages/staff/requests/`）："待确认"圈的每张卡加"确认入账"按钮（**仅 admin 渲染**）；点击 → 二次确认 → 
   `userList.confirmRecord({ requestId: item._id })` → 成功后刷新列表并清 `orders` 缓存。
4. **账面页**（`pages/finance/summary/`）：新增"待确认订单（N）"卡（admin + finance 可见）：
   - 数据 `userList.pendingRecords`（全量、最新在前）；
   - 行内容：客户名 / 油量 / 收 / 欠 / 时间 / 录入人 / 备注（有才显示）；
   - "确认"按钮**仅 admin 渲染** → `confirmRecord({ recordId: item._id })`；确认后刷新本卡 + 统计三小项；
   - 无数据 → 空态"没有待确认的记账"。
5. **`oilRequest list` 待确认视图**：服务端对待确认（`status=done + confirmed=false`）不再按员工上限截断（用 1000 上限）。

### B24-2.3 代理码/二维码里页（两处入口）

1. **新页面 `pages/admin/agent-code/agent-code`**（4 文件，`app.json` 注册）：
   - `js`：`onLoad` 调 `agentCode.status` → 有码再调 `image`；失败按"小程序发布后可用"提示；提供刷新；
   - `wxml`：`<top-nav title="代理码" show-back="{{true}}" />` + 码大字（`fs-56` 以上）/ 时效 / 大二维码（占位提示同上）/
     说明文案（"给客户扫码注册，自动归到本代理"）+ 刷新按钮；样式类名与线 A 对齐（`.agent-code-image` 等）；
   - `json` 参照 `pages/staff/record/record.json` 的导航配置。
2. **用户管理页入口**：B24-2.1 已含；**记录页入口**：把 `pages/staff/record/` 的码卡改成入口行/按钮，
   点击跳里页；删掉 `record.js` 里 `status/image` 调用（数据只在里页取）。
3. **图标入库**：把 `C:\Users\180423\Downloads\，indf\二维码.png`（2026-10-02 21:55）拷为 `images/ui/qr.png`
   （ASCII 小写连字符命名，自检第 12 项会核）；`utils/config.js` 的 `ICON` 加 `qr: '/images/ui/qr.png'`；两处入口用它。

### B24-2.4 注销用户 + 重新注册（云函数 `userList` + `login`）

1. **`userList.deleteUser`**（新 action，admin only）：
   - 目标必须同租户且未删，否则 `NOT_FOUND`；
   - 拒绝：**自己**（`FORBIDDEN '不能注销自己'`）、`platform_admin===true`（`FORBIDDEN`）、
     目标为启用中 admin 且本租户启用中 admin 总数 ≤ 1（`INVALID_PARAM '至少保留一个管理员'`）；
   - 写：`deleted:true`、`is_active:false`、`deleted_at`、`deleted_by_name`（昵称快照，不写 openid）、`updated_at`；
   - 返回 `{ deleted: true }`。
2. **列表与统计过滤**：`userList.list` / `summary` 的 `users` 查询加 `deleted: _.neq(true)`（注销后不再出现在列表与计数里）。
3. **重新注册**（`cloudfunctions/login/index.js` 的 `register` 分支）：existing 查询命中 `deleted:true` 的记录时走**恢复**：
   `deleted:false`、`is_active:true`、`role:'user'`、`tenant_id` 按本次解析归属、`store_id:''`、`updated_at`，
   然后按正常注册返回 profile（同微信号可重新注册，权限降回客户）。
4. `docs/10` 同步：`deleteUser` 的守卫与"注销后重新注册"语义。

---

## 用例与交回

- 新增用例（只增，编号顺延）：B24-1 的 3 组 + B24-1.3 的四条写路径 + B24-2.2 的 `requestId` 确认/待确认全量 +
  B24-2.4 的注销 5 条（非 admin 拒 / 自己拒 / 最后 admin 拒 / 列表隐藏 / 重新注册恢复）。
- 交回四行：做了什么 / 产出文件路径 / 待确认 / 下一步；附双解释器 `selfcheck` 输出与用例总数；写明"未提交、未部署、未碰 `.wxss`"。
