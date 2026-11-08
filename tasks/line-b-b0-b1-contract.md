# 线 B · B0 + B1 契约与派活（2026-09-27 冻结）

> 主控（线 B 主对话）产出。**编写 / 审查 / 测试三个 subagent 都以本文件为准。**
> 派活规则来自 `docs/40`；任务书来自 `docs/72`；开工表与 B0 契约见 `docs/73`。

---

## 0. 总纲（三行）

- **B0** = 收敛 `ADMIN_OPENIDS` 三副本 + 清硬编码角色 + 自检拦截。**代码已落在工作区**，本轮做
  「收尾 + 独立审查 + 独立测试」。
- **B1** = 服务明细（**只读**）：集合 `service_items` + 云函数 `serviceList` + 页面
  `pages/user/service/service`。**不含下单、不含支付。**
- 本轮**不部署云函数、不 git commit、不碰 `project.config.json`、不碰任何 `.wxss`**。

---

## 1. 边界（越界就是事故）

| | 文件 |
| --- | --- |
| ✅ 编写可写 | `cloudfunctions/**`、`pages/**` 的 `.js/.wxml/.json`、`utils/**`、`app.json`、`tools/local-test/**`、`tools/selfcheck.ps1`、`docs/10`、`docs/73` |
| ✅ 审查可写 | **只写** `docs/74-b0-b1-review.md`（其余一律只读） |
| ✅ 测试可写 | **只写** `docs/75-b0-b1-test-evidence.md` 与临时探针目录 `cloudfunctions/__probe_admin/`（用完必须删） |
| ❌ 谁都不许碰 | `project.config.json`、`pages/**/*.wxss`、`docs/70`、`docs/80`、`docs/71`、`docs/72`、`docs/40`、`docs/60`、`AGENTS.md` |

> `.wxss` 归线 A。**新页面因此不建页面级 `.wxss`**：样式全部复用 `app.wxss` 已有类。
> 代价：`tools/selfcheck.ps1` 第 3 项会多一条 WARN（`no per-page .wxss`）。
> 这条 WARN 是**已知且已登记**的，由线 A 补空 `.wxss` 后消失——不许用改 `.wxss` 的方式消掉它。

---

## 2. B0 现状（工作区，未提交）

已完成（`git diff` 可查）：

| 文件 | 改动 |
| --- | --- |
| `cloudfunctions/login/index.js` | 删 `ADMIN_OPENIDS` 常量与两处引用；`login` 直接原样返回 `found.role`；注释更新 |
| `cloudfunctions/shiftList/index.js` | 删 `ADMIN_OPENIDS`；`checkAdmin()` 只查 `users.role === 'admin' && is_active !== false` |
| `cloudfunctions/userList/index.js` | 删 `ADMIN_OPENIDS`；删未使用的 `const _ / const $` |
| `cloudfunctions/oilRecord/index.js` | 删未使用的 `const _` |
| `pages/admin/users/users.wxml` | 删除裸字符串 `'admin'` / `'staff'`，改渲染 `item.roleText` |
| `pages/admin/users/users.js` | 用 `CONFIG.ROLE` 拼出 `ROLE_TEXT`，在列表映射里产出 `roleText` |
| `tools/selfcheck.ps1` | 第 5 项新增子检查：`cloudfunctions/**` 出现 `ADMIN_OPENIDS` → **FAIL**（原为 WARN） |
| `docs/10-tech-design.md` | 角色模型改为「唯一来源＝`users.role`」 |

**B0 收尾（编写本轮要做）**：

1. `utils/config.js` 第 27 行注释还写着"只能在云函数白名单里获得" → 改为
   「只能由云开发控制台把 `users.role` 改成 `admin`」。
2. `docs/73-line-b-worklog.md` 回填「三、B0 实现记录」（改了什么 / 路径 / 字节数）。

---

## 3. B1 契约（**冻结，编写不得偏离**）

### 3.1 集合 `service_items`（新建，需求方在云开发控制台建）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 主键 |
| `name` | string | 是 | 服务 / 油品名称 |
| `category` | string | 否 | 分类，默认 `''` |
| `spec` | string | 否 | 规格，默认 `''` |
| `unit` | string | 否 | 单位，默认 `''` |
| `remark` | string | 否 | 备注，默认 `''` |
| `sort_order` | number | 否 | 排序，小者在前，默认 `9999` |
| `is_active` | boolean | 是 | 默认 `true`；`false` 的项不下发 |
| `created_at` | date | 是 | 创建时间 |
| `updated_at` | date | 否 | 更新时间 |

- **不放 `price` 字段**：A3-2「要不要展示价格」未定，默认不展示 —— 结构里不放，
  从根上杜绝"填了就被展示"。定了要价格再单独加，写进 `docs/10`。
- **权限档位**：与 `users` / `shifts` 一致，选小程序端最严的那一档（仅云函数可读写）。
- **维护方式**：管理员在云开发控制台直接维护（同 B6 排班口径，本轮不做管理界面）。

### 3.2 云函数 `serviceList`（新建）

```
路径：cloudfunctions/serviceList/index.js + package.json
入参：{ action: 'list', page?, pageSize? }      // action 缺省即 'list'
出参：{ ok:true, data:{ list, total, page, pageSize, hasMore } }
```

| 规则 | 值 |
| --- | --- |
| 权限 | **只要有 OPENID 就能读**（不要求已注册、不要求角色）——只读、无敏感字段 |
| 过滤 | 只返回 `is_active !== false` |
| 排序 | `sort_order` 升序，**单字段**（保证 mock 可测） |
| 分页 | `page` ≥ 1 默认 1；`pageSize` 默认 20、上限 100（与 `userList` 同口径） |
| 错误码 | 无 OPENID → `UNAUTHORIZED`；未知 action → `INVALID_PARAM`；异常 → `INTERNAL` |
| 日志 | 只打 action，**不打 openid**（`AGENTS.md` 硬规则 6） |
| 写动作 | **一个都没有**（无 add / update / remove） |

### 3.3 页面 `pages/user/service/service`

- 文件：`service.js` / `service.wxml` / `service.json`（**不建 `.wxss`**）
- `service.json`：`{"navigationBarTitleText": "服务明细"}`
- `data`：`{ loading, list, total, page, pageSize, hasMore }`
- `onShow` → 调 `serviceList`；`loading` 显「正在加载…」；空显「暂无服务明细」；失败走 `toastError`
- 渲染字段：`name`、`spec`、`unit`、`category`、`remark`；**不显示价格**
- 样式：只用 `app.wxss` 已定义的类（`page`/`card`/`card__title`/`row`/`row__label`/`row__value`/`muted`/`empty`/`tag`）
- 列表行里**不得出现** `_openid` / `openid`

### 3.4 入口

- `app.json` 的 `pages` 增加 `"pages/user/service/service"`（**最后一步再加**，避免中途自检红）
- `pages/user/home/home.wxml` 增加入口按钮；`home.js` 增加 `onOpenServices()` →
  `wx.navigateTo({ url: '/pages/user/service/service' })`

### 3.5 `utils/config.js`

- `COLLECTION` 增加 `SERVICE_ITEMS: 'service_items'`
- 修 `ROLE.ADMIN` 注释（见 2 节 B0 收尾第 1 条）

### 3.6 测试与自检

- **新增套件** `tools/local-test/run-services.js`（自包含 require-hook，照抄 `run-features.js` 的写法；
  **本轮不抽 `harness.js`**，理由写进文件头）。用例 ≥ 8 条，至少覆盖：
  1. 无 OPENID → `UNAUTHORIZED`
  2. 只返回 `is_active !== false`
  3. 按 `sort_order` 升序
  4. 分页 `skip` / `hasMore` 正确
  5. `pageSize` 上限 100 生效
  6. 未知 action → `INVALID_PARAM`
  7. 返回值不含 `_openid`、不含价格字段
  8. 空集合 → `list=[]`、`total=0`
- 套件末行必须是 `PASS=n  FAIL=n  DEFECT=n  (total n)` —— `selfcheck.ps1` 第 9 项用
  `^(PASS=|FEATURE PASS=|PAGE PASS=)` 抓摘要，这个前缀能被抓到，**不用改正则**。
- `tools/selfcheck.ps1` 第 9 项的套件数组**只加一行**，把 `run-services.js` 挂进去
  （标签 `services`）。第 5 项的 `ADMIN_OPENIDS` 拦截逻辑**不许动**。
- **页面用例**：往 `tools/local-test/run-pages.js` **追加**（不许改现有用例）：
  `P-17` 加载成功 → 列表渲染 + 请求参数正确；
  `P-18` 空集合 → 空态标记；
  `P-19` 云函数报错 → `toastError` 且 `loading=false`。

### 3.7 文档同步

- `docs/10-tech-design.md`：§3 加 `3.4 集合 service_items`；§4 加 `4.5 serviceList`；
  §5 路由表加一行；§6 权限表加 `service_items` 一行。
- `docs/73-line-b-worklog.md`：回填 §3（B0），新增 §4（B1 契约冻结副本）、§5（B1 实现记录），
  把原「四、证据索引」移成最后一节 §6，**内容保持「待填」**，由主控最后回填。

---

## 4. 三个角色

### 4.1 编写（writer）

- **写**：第 2 节 B0 收尾 + 第 3 节全部。
- **顺序**：先写 `cloudfunctions/serviceList/**`，再写页面三件套，再改 `home.*`，
  **最后**才改 `app.json`，**最后**才跑自检与套件。
- 完成标准：`node tools/local-test/run-services.js` 有摘要行且 `FAIL=0`；
  `powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1` → `FAIL=0`。
- **不许**自己宣布"没问题"——那是审查与测试的活。
- 汇报四行 + 每个产出文件的**绝对路径与字节数**。

### 4.2 审查（reviewer，只读）

- 产出 **只写一个文件**：`docs/74-b0-b1-review.md`。
- 审两批：**B0 改动**（第 2 节表格里的文件，看 `git diff <file>`）与 **B1 新代码**。
- 按 `docs/40` 第 5 节五层查（事实 / 一致 / 完整 / 安全 / 可读），输出三档
  【必须改】【建议改】【存疑】。
- **必须**逐项对照 3.1~3.7 的契约：字段名、错误码、上限值、权限口径、是否漏了入口。
- 记录**审查时每个文件的 SHA256**（证据：`Get-FileHash -Algorithm SHA256`），
  因为编写可能同时在改文件 —— 结论要能对得上时间点。
- **不许**改任何代码文件；发现问题写成报告，不写成补丁。

### 4.3 测试（tester，只跑验证）

- 产出 **只写一个文件**：`docs/75-b0-b1-test-evidence.md`。
- **只认命令 + 原始输出**，不许写"已验证"三个字当结论。
- 必跑：
  1. `powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1`（记录 `FAIL=`/`WARN=`/退出码）
  2. 四个套件：`run-cases.js`、`run-features.js`、`run-pages.js`、`run-services.js`
  3. `rg -n "ADMIN_OPENIDS" cloudfunctions`（否定结论必须给命令）
  4. **负样本验证**：造临时探针 `cloudfunctions/__probe_admin/{index.js,package.json}`，
     里面塞 `ADMIN_OPENIDS`，跑自检 → **必须 FAIL**；删掉探针 → 再跑 → 必须恢复 `FAIL=0`。
     两段输出都要贴，并注明探针已删除（`Test-Path` 复核）。
- 每条结论标注**采样时间点**与 `git status --porcelain` 快照。
- 必须写明边界：mock 只证明 JS 逻辑，**不证明真实数据库权限、不证明编译、不证明真机**。

---

## 5. 汇报格式（固定四行，缺一不可）

```
1. 做了什么：
2. 产出文件：<绝对路径>（字节数）
3. 待确认：
4. 下一步：
```

> 本项目真实教训（`docs/90` 坑 3、坑 7）：子 agent 曾经"礼貌地空转"——回了话但没产出文件。
> **只认文件，不认话。**

---

## 6. 变更记录

- 2026-09-27 建立，冻结 B0 收尾项与 B1 全部契约。
