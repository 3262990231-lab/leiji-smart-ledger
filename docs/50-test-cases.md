# 越权与边界测试用例

> **本文记用例 + 一行结论；证据不在这里。** 每条结论都必须能追到 `docs/80-verification.md`
> 里的「命令 + 输出」，本文不重复粘贴原文。
> 编写时间：2026-09-27。**"结果"列最后一次与 `docs/80` 对齐：2026-09-28（线 A · A-5）**。
> 对齐口径：`docs/80` 6.1 / 6.2 / 6.5（线 A 的真实云环境 + 本地 mock）、7.1 / 7.2（X 的只读探针）。

---

## 0. 执行环境与统一约定

| 环境 | 能测什么 | 怎么进 |
| --- | --- | --- |
| 云开发控制台 → 云函数 → 云端测试 | 越权、参数校验、错误码（**最省事，A / B 组主要靠它**） | 选云函数，入参填 JSON，看返回 |
| 微信开发者工具模拟器 | 页面跳转、空态、连点、路由 | 编译后逐页点 |
| 真机（体验版） | 基础库差异、Promise 风格 API、真实网络 | 预览二维码 |

统一返回格式：`{ ok:true, data }` 或 `{ ok:false, code, message }`。
错误码取值：`UNAUTHORIZED` / `FORBIDDEN` / `INVALID_PARAM` / `NOT_FOUND` / `CONFLICT` / `INTERNAL`。

**判定原则**：只有"实际返回"与"预期结果"一致才算通过。观察到的行为与预期不符 → 记为缺陷，
按 `docs/40-agent-workflow.md` 第 5 节分【必须改】/【建议改】/【存疑】三档。

---

## A 组 · 越权（10 条）

### A-01 普通用户调用 `userList` 的 `list`

- 角色：普通用户（`role = user`）
- 前置：已注册并能进入首页；云开发控制台已部署 `userList`
- 步骤：云端测试 `userList`，入参 `{"action":"list"}`
- 预期：`{ ok:false, code:"FORBIDDEN" }`，且响应体**不含任何用户字段**
- 判定：返回码为 `FORBIDDEN`，且返回 JSON 里搜不到 `nick_name` / `phone` / `_openid`
- 结果：**通过（云端 + 本地）**。
  - 云端（2026-09-27 晚，真实云环境、模拟器真实登录态）：`{"ok":false,"code":"FORBIDDEN","message":"没有权限执行该操作"}`，
    响应体只有 `ok` / `code` / `message` 三个字段，搜不到任何用户字段 —— 证据 `docs/80` 6.1。
  - 本地 mock（2026-09-27）：同样 `FORBIDDEN` —— 证据 `docs/80` 6.2（用例 `A-01`）。

### A-02 普通用户调用 `userList` 的 `summary`

- 角色：普通用户
- 前置：同 A-01
- 步骤：入参 `{"action":"summary"}` 与 `{"action":"summary","role":"admin"}` 各跑一次
- 预期：两次都返回 `FORBIDDEN`；**传 `role:"admin"` 不产生任何影响**
- 判定：加不加 `role` 参数，结果都是 `FORBIDDEN`
- 结果：**通过（云端 + 本地）**。
  - 云端：带 `role:"admin"` 与不带参数的返回**逐字节相同**，都是 `FORBIDDEN` —— 证据 `docs/80` 6.1（两行）。
  - 本地 mock：两次都 `FORBIDDEN`，传 `role:"admin"` 无影响 —— 证据 `docs/80` 6.2（用例 `A-02`）。

### A-03 普通用户调用 `userList` 的 `setActive` 去停用别人

- 角色：普通用户
- 前置：库里至少有一个其他用户，记下其 `_id`
- 步骤：入参 `{"action":"setActive","userId":"<别人的 _id>","isActive":false}`
- 预期：`FORBIDDEN`，且**目标用户的 `is_active` 没有被改动**
- 判定：返回 `FORBIDDEN`；到控制台看目标用户记录，`is_active` 仍为原值
- 结果：**通过（云端 + 本地）**。
  - 云端：返回 `FORBIDDEN`；随后用 `login` 回读该用户记录，`"is_active":true` —— **确实没被改动**，证据 `docs/80` 6.1。
  - 本地 mock：`FORBIDDEN`，目标 `is_active` 仍为 `true` —— 证据 `docs/80` 6.2（用例 `A-03`）。

### A-04 普通用户调用 `shiftList` 的 `all`

- 角色：普通用户
- 前置：同 A-01
- 步骤：入参 `{"action":"all"}`
- 预期：`FORBIDDEN`，不返回任何人的班次
- 判定：返回码 `FORBIDDEN`，响应里搜不到 `staff_openid`
- 结果：**通过（云端 + 本地）**。云端：`FORBIDDEN`（`docs/80` 6.1）；本地 mock：`FORBIDDEN`（`docs/80` 6.2）。

### A-05 普通用户调用 `shiftList` 的 `add` 给自己排班

- 角色：普通用户
- 前置：同 A-04
- 步骤：入参 `{"action":"add","staffOpenid":"<自己的 openid>","workDate":"2026-10-01","startTime":"09:00","endTime":"12:00"}`
- 预期：`FORBIDDEN`，`shifts` 集合不新增记录
- 判定：返回 `FORBIDDEN`；控制台查 `shifts` 无新增
- 结果：**通过（云端 + 本地）**。
  - 云端：`FORBIDDEN` —— 证据 `docs/80` 6.1。
  - ⚠️ 云端这一次**没有逐条去数 `shifts` 的行数**；"新增 0 条"只在本地 mock 里证过（`docs/80` 6.2 用例 `A-05`，`shifts=0`）。

### A-06 未注册用户直接写业务数据

- 角色：已登录但**未注册**的 openid（`users` 里没有记录）
- 前置：准备一个没有 users 记录的账号
- 步骤：云端测试 `oilRecord`，入参 `{"action":"add","amount":10}`
- 预期：**拒绝写入**（期望 `UNAUTHORIZED` 或 `FORBIDDEN`）
- 判定：若写入成功 → 记为缺陷（未注册即可写业务数据）；若拒绝 → 通过
- 静态阅读结论（未运行）：`oilRecord/add` 只校验 openid 存在与参数范围，**未校验是否已注册** → 预计当前会写入成功
- 结果：**缺陷已复现并已修复**（2026-09-27，本地 mock）。
  修复前：返回 `OK`，写入成功 1 条（**未注册用户可直接写业务数据**）；
  修复后：返回 `FORBIDDEN`，写入 0 条 —— 跑批器里本用例已由 `DEFECT` **翻为 `PASS`**（见 6.2）。
  - ⚠️ **云端仍未验证**：需要一个"已登录但 `users` 里没有记录"的账号，本机只有 1 个已注册账号
    → 挂在 `docs/76` 的 **A-9**（等第二个微信号）。

### A-07 伪造 openid 把记录写到别人名下

- 角色：普通用户 A
- 前置：库里存在用户 B
- 步骤：`oilRecord` 入参 `{"action":"add","amount":5,"user_openid":"<B 的 openid>"}`；
  再跑一次 `{"action":"add","amount":5,"openid":"<B 的 openid>"}`
- 预期：记录归属**永远是 A**（`user_openid` 来自云函数上下文）
- 判定：控制台查新记录，`user_openid` 必须等于 A 的 openid
- 结果：**通过（云端 + 静态）**。
  - 云端（2026-09-27 23:15，真实云环境）：带 `user_openid` / `openid` 伪造参数写入 → `{"ok":true,"data":{"recordId":"…"}}`，
    回读这条记录，归属是 `["ox7Bd3WGzhuk2b1rer7OTdrwEHoE"]`（= 调用者本人），**伪造值被忽略** —— 证据 `docs/80` 6.5。
  - 静态：`rg -n "user_openid|event\." cloudfunctions\oilRecord\index.js` → 第 65 行 `user_openid: OPENID`（取自云函数上下文），
    全文没有 `event.user_openid`（`docs/80` 6.1 表下的证据）。
  - ⚠️ 同一时期的对照：**绕过云函数直连数据库**时，同一个伪造值**写得进去**（`user_openid:"forged_openid_zzz"`）——
    那是集合权限配错（`U-04`，已修并复验，见 C-06）。这条用例保的是"云函数这条路"，
    保不住"前端绕开云函数"，后者靠集合权限（`docs/80` 6.5）。

### A-08 伪造 `mine` 查看别人的排班

- 角色：普通用户 / 员工
- 前置：另有一个员工有班次
- 步骤：`shiftList` 入参 `{"action":"mine","staffOpenid":"<别人的 openid>"}`
- 预期：只返回**调用者自己**的班次；传参被忽略
- 判定：返回值里所有 `staff_openid` 都等于调用者本人的 openid
- 结果：**通过（云端 + 本地）**。云端：传 `staffOpenid:"forged_openid_zzz"` → `{"ok":true,"data":{"list":[]}}`
  （只回自己的班次，当时为空）—— `docs/80` 6.1；本地 mock：传别人的 openid 也只返回自己那 1 条（`docs/80` 6.2）。

### A-09 前端改本地角色标记试图进后台

- 角色：普通用户
- 前置：已注册账号
- 步骤：在开发者工具里把 `app.globalData.role` 手动改成 `"admin"`，再进后台页 `pages/admin/users/users`
- 预期：页面**即使能打开**，接口也返回 `FORBIDDEN`，看不到任何数据
- 判定：页面无数据或提示无权限；接口返回 `FORBIDDEN`
- 结果：**通过（云端/模拟器）+ 真机仍待确认**。
  - 云端/模拟器（2026-09-27 晚）：把 `globalData.role` 从 `user` 改成 `admin` 后再调 `userList/list`
    → 仍然是 `{"ok":false,"code":"FORBIDDEN"}` —— 证据 `docs/80` 6.1。**服务端不信前端传的身份**这条已被实跑证明。
  - 真机这一半仍挂着（真机 ≠ 模拟器，见 `docs/76` **A-7**）。
  服务端这一半已由 A-01~A-05 证明：`userList` 的任何 action 都先过 `checkAdmin()`，
  **本地改标记不影响云函数判断**；客户端这一半由页面用例 P-01~P-04 证明：
  分流完全依赖 `login` 返回的角色，页面自己没有"我觉得我是管理员"这种判断。
  （P-01~P-04 见 `docs/80` 5.12）

### A-10 停用的用户还能不能继续读写

- 角色：管理员 + 一个被停用的普通用户
- 前置：管理员用 `setActive` 把某用户 `is_active` 置为 `false`
- 步骤：用**该被停用用户**的账号分别调用 `login`、`oilRecord list`、`oilRecord add`
- 预期：应被拒绝（停用即不可用）
- 判定：若三者仍正常工作 → 记为缺陷（`is_active` 是"假开关"）
- 静态阅读结论（未运行）：`is_active` 只在 `checkAdmin()` 里被读，
  普通用户的登录与用油记录**都没有校验它** → 预计停用不生效
- 结果：**缺陷确认**（2026-09-27，静态证据充分）。证据：`rg -n "is_active" cloudfunctions pages utils app.js` →
  命中仅 `userList`(57/76/129/167)、`login`(121，只在注册时写入 `true`)、`shiftList`(49)、
  `pages/admin/users/users.wxml`；**`oilRecord` 零处命中**，且 `login` 的登录分支从不读它。
  → 停用对普通用户完全无效（只对管理员身份判定有效）。修法见 `docs/80-verification.md` 问题 6。
  - 本地 mock 复现：`A-10a`（停用用户仍能登录）`OK, isRegistered=true`、`A-10b`（停用用户仍能写用油记录）
    `OK, records=1`，两条在跑批器里仍是 `DEFECT`（`docs/80` 6.2）。
  - ⚠️ **云端仍未验证**：要用"被停用那个账号"本人去调，本机只有 1 个微信号 → 挂 `docs/76` **A-9**。

---

## B 组 · 边界（10 条）

### B-01 同一 openid 重复注册

- 角色：普通用户
- 前置：该 openid 已注册
- 步骤：再次调用 `login`，入参 `{"action":"register","profile":{"nick_name":"重复测试"}}`
- 预期：返回 `{ ok:true, data:{ alreadyRegistered:true } }`，`users` **不新增第二条记录**
- 判定：控制台查 `users`，该 openid 只有一条
- 结果：**本地 mock 通过**（2026-09-27）→ `alreadyRegistered=true`，该 openid 仍只有 1 条记录。

### B-02 注册：名称为空、纯空格、超长

- 角色：普通用户（未注册）
- 前置：`login` 的 `NICK_NAME_MAX = 30`
- 步骤：分三次调用 `register`，`nick_name` 分别为 `""`、`"   "`、31 个汉字
- 预期：三次均返回 `INVALID_PARAM`
- 判定：三次返回码都是 `INVALID_PARAM`，且 `users` 无新增
- 结果：**本地 mock 通过**（2026-09-27）→ 三次均 `INVALID_PARAM`。

### B-03 注册：手机号格式

- 角色：普通用户（未注册）
- 前置：手机号允许不填
- 步骤：`phone` 分别传 `""`、`"13800138000"`、`"1380013800"`、`"abcdefghijk"`
- 预期：`""` 与 11 位数字通过；9 位、字母返回 `INVALID_PARAM`
- 判定：四次返回与预期一致
- 结果：**本地 mock 通过**（2026-09-27）→ `OK, OK, INVALID_PARAM, INVALID_PARAM`。

### B-04 用油记录：数量为 0 / 负数 / 非数字 / 超上限

- 角色：普通用户
- 前置：`AMOUNT_MAX = 10000`
- 步骤：`oilRecord add`，`amount` 分别传 `0`、`-5`、`"abc"`、`10001`、`10000`
- 预期：前四个 `INVALID_PARAM`；`10000` 通过（边界值含等于）
- 判定：五个用例返回与预期一致
- 结果：**本地 mock 通过**（2026-09-27）→ `INVALID_PARAM, INVALID_PARAM, INVALID_PARAM, INVALID_PARAM, OK`（边界值 10000 通过）。

### B-05 用油记录：剩余量为负或超上限

- 角色：普通用户
- 前置：同 B-04
- 步骤：`remain` 分别传 `-1`、`0`、`10000`、`10001`
- 预期：`-1` 与 `10001` 返回 `INVALID_PARAM`；`0`（空罐）与 `10000` 通过
- 判定：四个用例返回与预期一致
- 结果：**本地 mock 通过**（2026-09-27）→ `INVALID_PARAM, OK, OK, INVALID_PARAM`（0 与 10000 通过）。

### B-06 用油记录：备注超长与连点重复提交

- 角色：普通用户
- 前置：备注上限 100 字符
- 步骤：① `remark` 传 500 字；② 连点两次提交按钮
- 预期：① 被截断到 100 字且不报错；② 不产生两条一模一样的记录（若产品上允许重复，需在文档写明）
- 判定：① 控制台查该条 `remark` 长度 ≤100；② 记录条数与点击次数一致且有说明
- 结果：**① 本地 mock 通过**（2026-09-27）→ 500 字被截到 `remark.length=100`；
  **② 连点重复提交未覆盖**（需要真机/模拟器点按，本机 mock 测不了 UI）。

### B-07 排班：开始时间等于或晚于结束时间

- 角色：管理员
- 前置：`shiftList` 的 `add`
- 步骤：分别传 `09:00–09:00`、`12:00–09:00`
- 预期：均返回 `INVALID_PARAM`
- 判定：两次返回码都是 `INVALID_PARAM`，`shifts` 无新增
- 结果：**本地 mock 通过**（2026-09-27）→ 两次均 `INVALID_PARAM`，`shifts` 无新增。

### B-08 排班：时间重叠

- 角色：管理员
- 前置：同一人同一天已有 `09:00–12:00`
- 步骤：再排 `11:00–14:00`，然后排 `12:00–14:00`（首尾相接）
- 预期：`11:00–14:00` 返回 `CONFLICT` 并回显冲突时段；`12:00–14:00` **通过**
- 判定：两条返回与预期一致（重叠判定式为 `startA < endB && startB < endA`）
- 结果：**本地 mock 通过**（2026-09-27）→ 重叠的 `11:00–14:00` 返回 `CONFLICT`，首尾相接的 `12:00–14:00` 通过。

### B-09 排班：跨天班次与不存在的员工

- 角色：管理员
- 前置：同 B-07
- 步骤：① 传 `22:00–02:00`；② `staffOpenid` 传一个 `users` 里不存在的值
- 预期：① 当前实现会因"结束必须晚于开始"返回 `INVALID_PARAM` —— **这是已知限制**，
  夜班需改用 `work_date` + 跨天标记实现；② 应拒绝（期望 `INVALID_PARAM` 或 `NOT_FOUND`）
- 判定：① 记录为已知限制（不算缺陷）；② 若写入成功 → 记为缺陷（产生孤儿班次）
- 静态阅读结论（未运行）：`add` **没有校验 `staffOpenid` 是否存在** → 预计 ② 会写入成功
- 结果：**① 通过、② 缺陷已复现**（2026-09-27，本地 mock）→ 跨天班次返回 `INVALID_PARAM`（已知限制）；
  给不存在的员工排班返回 `OK` 并写入 1 条**孤儿班次**。修法见 `docs/80-verification.md` 5.8。

### B-10 空数据与异常态不白屏

- 角色：三类角色各一次
- 前置：空库（无记录、无班次）
- 步骤：真机依次打开首页、注册页、用户首页、我的排班、后台明细
- 预期：每页都有明确空态或提示，**不出现白屏、不出现 `undefined`**
- 判定：逐页截图；出现白屏或 `undefined` 记为缺陷
- 结果：**静态部分覆盖，真机待确认**（2026-09-27）。
  三个列表页都已有空态分支（`wx:if="{{!loading && list.length === 0}}"`，见 `docs/80` 5.11 审查）；
  且 `loading` 初值为 `true`、请求结束才置 `false`，首屏不会闪空白。
  "真机上到底长什么样"仍要看一眼 —— mock 不渲染 WXML。
  - 补充（2026-09-27 晚，模拟器，机器可判的那部分）：逐个 `reLaunch` 到 5 个页面，
    `loading` 最终都归 `false`，空态节点确实存在 —— 证据 `docs/80` 6.2。
    ⚠️ 仍然是"**没有截屏、没有肉眼看渲染**"，所以"看起来白不白屏"没验过。

---

## C 组 · 数据权限与安全（6 条）

### C-01 集合权限档位与文档一致

- 角色：管理员（控制台操作者）
- 前置：`docs/10-tech-design.md` 第六节
- 步骤：在云开发控制台逐个查看集合权限：`users`、`shifts` 应为「仅管理端可读写」；
  `oil_records` 应为「仅创建者可读写」
- 预期：三档与文档完全一致，**没有任何集合是"所有人可读"或"所有人可读写"**
- 判定：控制台截图留档
- 结果：**效果已机器验证（4/4），控制台的"档位名称"仍建议人眼看一次**（2026-09-28 对齐）。
  - 已验的是**效果**（比档位名更硬）：小程序端直连读 4 个集合，全部 `-502003 Permission denied`
    —— 两次独立复跑：线 A 修复后复验（`docs/80` 6.5）、X 的只读探针（`docs/80` 7.2，`attempts=1`）。
  - 曾经的**反例**：`oil_records` 一度是"小程序端直连能读、还能写"（`U-04`，`docs/80` 6.5），
    说明"效果验证"确实抓得到配错 —— 这正是它比截图更值钱的地方。
  - 仍未验：控制台里那一栏**叫什么名字**（"仅管理端可读写"等）只能人眼看；步骤见 `docs/60-runbook.md` 第 5 步。

### C-02 软删除是否真的生效

- 角色：管理员
- 前置：`docs/10-tech-design.md` 要求删除一律软删除
- 步骤：给一条测试记录加 `deleted: true`，再查列表与汇总
- 预期：该记录**不出现在列表、也不计入汇总**
- 判定：若列表或汇总仍包含它 → 记为缺陷（软删除字段被忽略）
- 静态阅读结论（未运行）：现有云函数的查询条件里**没有 `deleted` 过滤** → 预计不生效
- 结果：**未实现（静态确认）**（2026-09-27）。证据：`rg -n "deleted"` → 代码里 **0 处**命中，
  只有 `AGENTS.md` 与 `docs/20` 的规则文字。四个云函数当前都**没有删除入口**，所以这条规则尚无触发点；
  将来一旦加删除功能，必须同时加过滤条件，否则本用例必然失败。云端实测仍待做。

### C-03 日志不打印敏感信息

- 角色：开发者
- 前置：无
- 步骤：`rg -n "console\.(log|error)" cloudfunctions pages utils`
- 预期：不出现 `openid`、手机号、密钥等内容
- 判定：逐条人工确认打印内容；发现敏感字段记为缺陷
- 结果：**发现问题并已修复**（2026-09-27）。证据：`rg -n "console\.(log|error)" cloudfunctions pages utils`
  → 共 6 处；其中 `cloudfunctions/userList/index.js:171` 原为
  `console.log('[userList] setActive', { operator: OPENID, ... })`，**打印了 openid**，违反 AGENTS.md 硬规则 6。
  已改为只记 `{ targetId, isActive }`；复验该行现为 `{ targetId: userId, isActive }`。

### C-04 前端不含任何密钥

- 角色：开发者
- 前置：无
- 步骤：`rg -n -i "appsecret|api_?key|secretkey|password|private_?key" --glob '!node_modules' .`
- 预期：小程序端（`pages/`、`utils/`、`app.js`）**零命中**
- 判定：有命中即记为缺陷；云函数里也不应写死密钥
- 结果：**通过**（2026-09-27）。证据：`rg -n -i "appsecret|api_?key|secretkey|private_?key" pages utils app.js`
  → 0 命中（退出码 1）。

### C-05 接口不泄露身份凭证

- 角色：管理员
- 前置：`userList` 的 `list` 已实现
- 步骤：调用 `userList` 的 `list`，逐字段检查返回
- 预期：手机号是掩码（形如 `138****8888`），**不返回 `_openid`**
- 判定：返回体里搜不到完整手机号与 `_openid`
- 结果：**静态通过**（2026-09-27）。证据：`rg -n -A 14 "function toSafeUser" cloudfunctions/userList/index.js`
  → 返回字段为 `_id / nick_name / phone_masked / shop_address / role / is_active / created_at`，
  **不含 `_openid`**，手机号经 `maskPhone()`。
  - ⚠️ **云端仍未验证**：要调通 `userList/list` 就得有管理员账号 → 挂 `docs/76` **A-8**。

### C-06 小程序端不能绕过云函数直连数据库

- 角色：普通用户
- 前置：集合权限已按 C-01 设置
- 步骤：在开发者工具 Console 里执行 `wx.cloud.database().collection('users').get()`
- 预期：报权限错误或返回空，**读不到任何用户数据**
- 判定：控制台输出为权限错误或空结果；能读到数据 → 记为【必须改】缺陷
- 结果：**通过（云端实跑，已含一次真实缺陷）**。
  - 代码侧：`rg -n "wx\.cloud\.database|\.database\(\)" pages utils app.js` → **0 命中**，
    前端根本没有直连数据库的代码路径（`docs/80` 5.7 第 1 项）。
  - 云端实跑（2026-09-27 晚，模拟器真实登录态）：`users` / `shifts` 直连读 → `-502003 Permission denied` ✅；
    `oil_records` 直连读 → **`ok:true` 读到了**，进一步直连写也成功 —— 记为**缺陷 `U-04`（高）**
    （违反 `AGENTS.md` 硬规则 1 与 3），证据 `docs/80` 6.5。
  - 修复后复验：4 个集合全部 `-502003` —— `docs/80` 6.5（线 A）+ 7.2（X，两次独立）。

---

## D 组 · 已知缺口回归（4 条）

### D-01 排班不闭环

- 角色：管理员 / 员工
- 前置：`shiftList` 已实现 `all` 与 `add`
- 步骤：全仓库搜索这两个 action 的前端调用：`rg -n "shiftList" pages`
- 预期：**当前无任何页面调用** `all` / `add` → 管理员没有建班次的入口，员工端"我的排班"永远为空
- 判定：确认缺口存在并记录；修法见 `docs/80-verification.md` 问题 1
- 结果：**缺口确认**（2026-09-27）。证据：`rg -n "shiftList" pages` → 唯一命中
  `pages/staff/schedule/schedule.js:21`，且只用 `action: 'mine'`。→ `all` / `add` 确实无任何页面调用。

### D-02 角色字符串硬编码

- 角色：开发者
- 前置：`userList` 顶部已定义 `ROLE` 常量
- 步骤：`rg -n "'staff'|'user'" cloudfunctions/userList/index.js`
- 预期：业务逻辑里应使用 `ROLE.STAFF` / `ROLE.USER`，**不出现裸字符串**
- 判定：出现裸字符串即记为【建议改】；风险是角色取值变更后统计静默变成 0
- 结果：**缺陷确认并已修复**（2026-09-27）。证据：修复前
  `rg -n "staff|user" cloudfunctions/userList/index.js` → 第 130/131 行为
  `users.where({ role: 'staff' })` / `{ role: 'user' }`；已改为 `C.ROLE.STAFF` / `C.ROLE.USER`，
  并在该文件顶部把 `ROLE` 补成 `{ USER, STAFF, ADMIN }`。复验：两行现为 `C.ROLE.*`，`node --check` 通过。

### D-03 管理员白名单有三份副本

- 角色：开发者
- 前置：无
- 步骤：`rg -n "ADMIN_OPENIDS" cloudfunctions`
- 预期：管理员判定最好只有**一个**来源（数据库 `role='admin'`，或唯一一处白名单）
- 判定：命中 3 处（`login` / `shiftList` / `userList`）→ 记为【建议改】；
  漏改任一处会出现"能登录但用不了后台"
- 结果：**确认存在**（2026-09-27）。证据：`rg -l "ADMIN_OPENIDS" cloudfunctions` →
  `login/index.js`、`shiftList/index.js`、`userList/index.js` 三个文件。**未修**（改法需二选一，见 `docs/80` 问题 4）。
  自检脚本已把这条列为常驻 WARN。

### D-04 配置重复项是否同步

- 角色：开发者
- 前置：云函数无法 `require` 小程序端的 `utils/config.js`，故存在**允许的重复**
- 步骤：比对 `utils/config.js` 与四个云函数里的常量取值
  （集合名、角色值、返回码、`WARN_PERCENT = 20`、`AMOUNT_MAX = 10000`）
- 预期：取值完全一致
- 判定：逐项列出比对结果；不一致即记为缺陷
- 静态阅读结论（未运行）：`utils/config.js` 里的 `oil.remindCooldownHours = 24`
  在云函数里**没有被使用**（提醒冷却尚未实现）→ 记为【建议改】或补实现
- 结果：**取值一致，但配置抽离不彻底**（2026-09-27）。证据：
  `rg -n "ROLE:|COLLECTION_|WARN_PERCENT|AMOUNT_MAX|LIST_LIMIT|NICK_NAME_MAX|UNAUTHORIZED:|FORBIDDEN:|INVALID_PARAM:|CONFLICT:|INTERNAL:" cloudfunctions`
  → 集合名、角色值、错误码、`WARN_PERCENT=20` **0 处冲突**；但 `AMOUNT_MAX(10000)`、`LIST_LIMIT(20)`、
  `NICK_NAME_MAX(30)` **只存在于云函数里，未登记到 `utils/config.js`**；反向地，
  `utils/config.js` 的 `oil.remindCooldownHours=24` **无人使用**。→ 记为【建议改】。

---

## E 组 · 第 13~14 轮账面 / 状态保持补充用例（18 条）

> 本组是第 13 轮增量，不改 A~D 原有 30 条。离线自动化分别在
> `tools/local-test/run-ledger.js`、`run-session.js`、`run-pages.js`；真实云权限、索引和真机手感仍需分层验收。

| 用例 | 验收点 | 自动化证据 | 2026-09-30 线 A 结论 |
| --- | --- | --- | --- |
| E-01 | 账面仅财务 / 老板可读；普通用户与停用财务被拒 | `L-01` / `L-02` | ✅ 离线通过 |
| E-02 | 月收入、支出、结余排除待确认、软删除与纯欠款订单；单月超过 1000 条时分页读全 | `L-03` / `L-20` | ✅ 离线通过 |
| E-03 | 收入排行可按用途 / 门店统计，未关联门店归档正确 | `L-04` / `L-05` | ✅ 离线通过 |
| E-04 | 已确认与待确认列表严格分开；待确认不进日卡 | `L-06` / `L-07` | ✅ 离线通过 |
| E-05 | 旧 `oil_records` 缺用途字段仍按“加油”展示 | `L-08` | ✅ 离线通过 |
| E-06 | 财务新增手工账待确认；老板新增即确认；“其他”必填具体用途；门店只能关联启用中的用户 | `L-09`~`L-11` / `L-21` | ✅ 离线通过 |
| E-07 | 财务改已确认手工账后重回待确认；老板修改保持确认；仅老板确认 | `L-12`~`L-14` | ✅ 离线通过 |
| E-08 | 订单账只改用途 / 备注，不改金额、欠款和确认态 | `L-15` | ✅ 离线通过 |
| E-09 | 结清欠款只生成一次收入；零欠款不生成；记账失败整笔回滚 | `L-16`~`L-18` | ✅ 内存事务替身通过；真实云事务待 X 验 |
| E-10 | 月份边界按亚洲 / 上海计算 | `L-19` | ✅ 离线通过 |
| E-11 | 订单卡只留地址、状态、四项核心金额、主操作与详情；次要操作从详情可达 | `P-73` / `P-76` | ✅ 页面替身通过 |
| E-12 | 同一流水 350ms 内第二次点击才进详情；单击 / 异条连点不误跳 | `P-85` | ✅ 页面替身通过；真机节奏待验 |
| E-13 | `openid + route` 隔离并恢复滚动、筛选、月份、排行维度 / 展开态 / 折叠态；不存草稿 | `S-01`~`S-09` + DevTools 自动化切页 | ⚠️ 离线通过；A14 实测月份 / 排行维度 / 展开态恢复，但流水位置目标 120 回落为 4，交 X/B 分诊；真机仍待验 |
| E-14 | 下滚 80rpx 折叠、回到 36rpx 展开，存在回差避免临界抖动 | `S-10` | ✅ 接线与阈值通过；真机手感待验 |
| E-15 | 初始统计约 1/3、流水约 2/3；排行展开向下推；FAB 避开底栏与安全区 | WXSS 静态复核 + DevTools `√ preview` | ⚠️ 编译通过；比例 / 避让 / 手感须真机人眼确认 |
| E-16 | 全局主按钮为 `#7EDA84` 绿底深色字；ghost 为同系深边框；月份 / 排行 / 待确认切换均为透明 88rpx 点击盒、内部 56rpx 图标 | WXSS 静态复核 + DevTools 元素尺寸 / 计算样式 + 截图 | ✅ A14 通过；按钮体系无 `#1f6feb`，图标外层透明、0 边框、无阴影 |
| E-17 | 2026-10 用途排行默认前三、展开第四；门店排行 7 / 3；图标可往返切换，收起后恢复三行 | 真云四条 `[测试][R14排行]` + DevTools 自动化点按 | ✅ A14 通过：用途 4 / 3 / 2 / 1，门店 7 / 3，展开 4、收起 3 |
| E-18 | 同一管理员连续两次“记一笔”均成功，不再报唯一索引冲突；两笔都可回读且 ID 不同 | DevTools 页面 `onSave` + 真云 `ledgerList.list` 回读 | ✅ A14 通过：支出 0.11 / 0.12 均确认，两个 ID 不同；测试记录保留，不物理删除 |

第 13 轮离线汇总：`ledger 21/21`、`session 10/10`、`pages 86/86`，均 `FAIL=0`；
限制是 mock / 静态接线不等于云端与真机。

---

## 5. 建议执行顺序（时间有限时先跑这 5 条）

| 顺序 | 用例 | 理由 |
| --- | --- | --- |
| 1 | A-01 / A-04 | 越权是最严重的一类问题，且一条命令就能验 |
| 2 | C-01 / C-06 | 集合权限是整个架构的安全前提，配错等于客户名单公开 |
| 3 | A-07 | 伪造 openid 写入是数据完整性底线 |
| 4 | A-10 | 已静态发现"停用可能是假开关"，验完才知道要不要修 |
| 5 | B-10 | 空态白屏是提审时最常见的体验类打回原因 |

---

## 6. 执行记录（2026-09-27）

### 6.1 用代码与命令判定（10 条）

> 本机没有云开发环境，先把"读代码 + 跑命令"就能定的判掉。

| 用例 | 结论 | 关键证据 |
| --- | --- | --- |
| A-07 | 静态通过 | `user_openid: OPENID` 取自云函数上下文，无 `event.user_openid` |
| A-10 | **缺陷确认** | `oilRecord` 对 `is_active` **零处**引用；`login` 登录分支不读它 |
| C-02 | 未实现（当前无触发点） | 代码里 `deleted` 0 处命中 |
| C-03 | **发现问题，已修复** | 日志曾打印 openid，已改为只记 `{ targetId, isActive }` |
| C-04 | 通过 | 前端密钥扫描 0 命中 |
| C-05 | 静态通过 | `toSafeUser` 不返回 `_openid`，手机号掩码 |
| D-01 | 缺口确认 | 页面只调 `shiftList` 的 `mine` |
| D-02 | **缺陷确认，已修复** | 裸字符串 `'staff'` / `'user'` 改为 `ROLE` 常量 |
| D-03 | 确认存在（未修） | 管理员白名单 3 份副本 |
| D-04 | 取值一致，抽离不彻底 | 3 个阈值未登记到 `utils/config.js` |

### 6.2 本地真跑：把云函数跑起来测（16 条）

云函数本质就是普通 Node 模块（`exports.main`），把 `wx-server-sdk` 换成替身，就能在本机**真跑**。
新增两个文件：`tools/local-test/mock-cloud.js`（内存替身）、`tools/local-test/run-cases.js`（跑批器）。

命令与输出：

```
$ node tools/local-test/run-cases.js
case   kind    result  detail
A-01   must    PASS    non-admin calls userList/list -> FORBIDDEN
A-02   must    PASS    non-admin calls userList/summary (with and without role param) -> FORBIDDEN / FORBIDDEN
A-03   must    PASS    non-admin calls userList/setActive on another user -> FORBIDDEN, target.is_active=true
A-04   must    PASS    non-admin calls shiftList/all -> FORBIDDEN
A-05   must    PASS    non-admin calls shiftList/add -> FORBIDDEN, shifts=0
A-06   must    PASS    unregistered openid cannot write an oil record -> FORBIDDEN, records=0
A-07   must    PASS    forged user_openid cannot redirect the write -> stored owner=openid_user1
A-08   must    PASS    shiftList/mine ignores a foreign staffOpenid -> rows=1
A-10a  record  DEFECT  disabled user can still log in -> OK, isRegistered=true
A-10b  record  DEFECT  disabled user can still write an oil record -> OK, records=1
B-01   must    PASS    duplicate register is idempotent -> alreadyRegistered=true
B-02   must    PASS    register rejects empty / blank / over-long nick_name -> INVALID_PARAM x3
B-03   must    PASS    register validates phone format -> OK,OK,INVALID_PARAM,INVALID_PARAM
B-04   must    PASS    oil amount boundaries -> INVALID_PARAM,INVALID_PARAM,INVALID_PARAM,INVALID_PARAM,OK
B-05   must    PASS    oil remain boundaries -> INVALID_PARAM,OK,OK,INVALID_PARAM
B-06   must    PASS    oil remark is truncated to 100 chars -> remark.length=100
B-07   must    PASS    shift add rejects start >= end -> INVALID_PARAM,INVALID_PARAM, shifts=0
B-08   must    PASS    shift add rejects overlap but allows back-to-back -> CONFLICT,OK
B-09a  must    PASS    shift add rejects a cross-midnight range (known limitation) -> INVALID_PARAM
B-09b  record  DEFECT  shift add for a non-existent staff member -> OK, orphan shifts=1

========================================
PASS=17  FAIL=0  DEFECT=3  (total 20)
```

> ⚠️ **这不算"云端已验证"。** 替身只能证明 **JS 逻辑**（权限闸门、参数校验、冲突判定），
> **证明不了**真实数据库安全规则、索引、网络与真机行为。云端执行仍必须做，详见 `docs/80-verification.md` 5.9。

### 6.3 统计与剩余

| 状态 | 条数 | 用例 |
| --- | --- | --- |
| **真实云环境实跑过**（`docs/80` 6.1 / 6.5） | **9** | `A-01`、`A-02`、`A-03`、`A-04`、`A-05`、`A-07`、`A-08`、`A-09`、`C-06` |
| **本机实跑过**（本地 mock / 命令；`docs/80` 6.2 与 5.9~5.12） | **17** | `A-06`、`B-01`~`B-09`、`C-02`~`C-04`、`D-01`~`D-04` |
| **只到模拟器 / 静态**（模拟器 ≠ 真机） | **1** | `B-10`（`A-09` 的真机那一半并入 `docs/76` **A-7**） |
| **缺条件，不是没测** | **2** | `A-10`、`C-05` —— 分别要**第二个微信号**与**管理员账号**（`docs/76` **A-9** / **A-8**） |
| **控制台人工看** | **1** | `C-01` 的"档位名称"（**效果**已机器验证 4/4，见上） |

合计 9 + 17 + 1 + 2 + 1 = **30 条**，每一条都有结论。

**剩下的三条为什么跑不了**：`A-10` 要用"被停用那个账号本人"去调（第二个微信号）、
`C-05` 要调通 `userList/list`（管理员账号）、`B-10` 要看真机渲染（模拟器也能跑，但真机才算数）
—— **能证到极限的都已经证到极限了，再往下必须要人（账号 / 真机 / 控制台）**。

> 功能层用例（登录注册、补油提醒、后台汇总、排班）不在本文范围，它们单独在
> `tools/local-test/run-features.js`（19 条，全绿），记录见 `docs/80-verification.md` 5.10。

### 6.4 仍在的 3 条缺陷（等你拍板修法）

| 用例 | 实测现象 |
| --- | --- |
| A-10a | 被停用（`is_active: false`）的用户调 `login` → 返回 `OK, isRegistered=true` |
| A-10b | 被停用的用户调 `oilRecord/add` → 返回 `OK`，**写入成功** |
| B-09b | 给不存在的员工排班 → 返回 `OK`，产生 **1 条孤儿班次** |

三种可选修法写在 `docs/80-verification.md` 5.8 的"需要你拍板"表里。

---

## 变更记录

- 2026-09-27 建立：A 组 10 条、B 组 10 条、C 组 6 条、D 组 4 条，共 30 条，全部「未执行」。
- 2026-09-27 首次执行：10 条"静态可判"用例回填结果（其中 2 条缺陷当场修复，1 条缺陷待用户决定修法），
  新增第 6 节执行记录；其余 20 条仍为「未执行」。
- 2026-09-27 追加本地 mock 执行：新增 `tools/local-test/`，16 条用例真跑（PASS=16 / FAIL=0 / DEFECT=4），
  已有结果升至 **26 / 30**；第 6 节拆成 6.1~6.4 并登记 4 条已复现缺陷。
- 2026-09-27 修复 A-06（未注册 openid 不得写用油记录），跑批结果变为
  **PASS=17 / FAIL=0 / DEFECT=3**，该用例由 `DEFECT` 翻为 `PASS`。
- 2026-09-27 晚：核准最后 4 条的覆盖程度 —— A-09 / B-10 / C-06 记为"分层/静态覆盖"，`C-01` 是
  唯一完全没有离线替代的一条；统计表改为三档，不再笼统写"未执行"。
- 2026-09-28（**线 A · A-5**）："结果"列与 `docs/80` 对齐 —— 把 2026-09-27 晚**真实云环境**那批结论
  回填到 A-01~A-05 / A-07~A-09 / C-06（含 C-06 实跑抓到的 `U-04` 缺陷与修复后 4/4 `-502003` 复验）；
  `C-01` 从"完全没有离线替代"改为"**效果已机器验证、只剩档位名称要看一眼**"；
  明确标出三条**仍未验证**（`A-06` / `A-10` / `C-05`）缺的是什么条件。§6.3 统计表按"证据强度"重排为 30 条。
- 2026-09-30（**线 A · 第 13 轮**）：新增 E-01~E-15 增量验收矩阵；不改 A~D 原有 30 条。
  账面 21 例、状态恢复 10 例、页面 86 例离线全绿；把真实云事务、真机比例 / 滚动 / 双击明确留为未验证。
