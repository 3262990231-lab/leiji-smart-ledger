# 任务书 · 第 23 轮 · 线 B（代理码前端接线 + 停用旧门店码）

> 派发：X（2026-10-02）｜基线：`82a22d0`（干净）
> **后端已上线并真云验证**：新云函数 `agentCode`（下面 §一 是它的完整接口，别再改它，需要新动作先在汇报里提）。
> 能改：`pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.json/.wxml`、`utils/**`、`tools/local-test/**`、`app.json`、`docs/10`；
> **不许碰** `.wxss`（A）、`cloudfunctions/**`（本轮后端已定稿）、`docs/50/70/76/80`。收工 `FAIL=0`、用例只增不减（基线 **385**）、四行汇报、**不要自己提交**。

## 一、`agentCode` 接口（已部署，逐字节与本地一致）

| action | 入参 | 返回（`data`） |
| --- | --- | --- |
| `resolve` | `{code}` | `{valid, reason:'NOT_FOUND'\|'EXPIRED'\|'', code, tenantId, tenantName, expiresAt}` —— **只读，不写库** |
| `bind` | `{code}` | `{tenantId, tenantName, unchanged}` —— **写 `users.tenant_id` + 留痕**（幂等：同代理返回 `unchanged:true`） |
| `status` | `{}` | `{tenantId, tenantName, code:{code,expiresAt,infinite,expired,daysLeft}}`（本代理当前码；`code=null` 表示还没发） |
| `image` | `{code}` | `{code, image:'data:image/png;base64,…'}`（**未发布版本会失败**，失败要按"待发布"提示，不要报成系统错误） |
| `issue`/`renew`/`disable` | `{tenant?, days?}` | 后端专用（平台超管）；**页面不做按钮** |
| `requestChange` | `{code}` | `{requested:true, toTenantId, toTenantName}`（用户申请换代理） |
| `pendingChanges` | `{}` | `{list:[{id,nick,from,code}]}`（**目标代理 admin** 看申请） |
| `acceptChange`/`rejectChange` | `{userId}` | `{accepted:true,…}` / `{rejected:true}`（**目标代理 admin** 才能处理） |

## 二、要接的四处（B23-1~4）

1. **B23-1 用户管理**（`pages/admin/users`）：顶部"代理码卡"——调 `agentCode.status`；显示**码大字**（`ZZZZZZ`）、
   `无限期` 或 `X 天后到期` / `已过期`、`code=null` 时显示"还没有发码"；有码时调 `agentCode.image` 显示二维码，
   **失败时显示"小程序发布后可用"**（不要把 INTERNAL 弹成系统异常）。**只读，无按钮**。
2. **B23-2 记录**（`pages/staff/record`）：同上一块二维码展示区（只显示码图 + 码文本；取本代理当前码）。
3. **B23-3 注册 / 落地页**（`pages/register`、`pages/index`、以及 `utils/invite.js`）：
   - 输入框收 **6 位码**（数字键盘；允许字母，统一转大写）；`wx.scanCode` 扫码后**自动填**；
   - 输入/扫到后调 `agentCode.resolve`：有效 → 显示"归属：莆田"；无效/过期 → 明确提示原因；
   - **必须用户点「确认绑定」**才调 `agentCode.bind` —— 扫码/输入**绝不允许**自动写库；
   - `utils/invite.js` **停止解析 `s`/门店**（只保留 6 位码的解析与暂存），旧的 `?t=&s=` 一律忽略。
4. **B23-4 用户主页**（`pages/user/home`）：显示当前归属（tenantName）；「申请换代理」→ 输码/扫码 → `requestChange`
   → 显示"等待 XX 代理接受"；被接受后刷新归属。**管理端接受入口**放 `pages/admin/users`：有 `pendingChanges` 时列出
   「昵称 · 来自 X 代理」+「接受 / 拒绝」两个按钮 → `acceptChange` / `rejectChange`（只有目标代理 admin 能看能点）。

## 三、停用旧的"门店码"

- `pages/user/store`（选店页）**撤掉所有入口**（`app.json` 与页面里的跳转），文件保留并在文件头标"第 23 轮起废弃"；
- `pages/register` 里"没落店→选店页"的分支删掉（改为：没有码就按默认代理，不做选店）；
- `utils/invite.js` 的门店相关导出保留但标废弃，别让旧调用报错。

## 四、用例（只增不减）与交回

- 新增用例：`resolve` 无效/过期分支不改数据；`bind` 必须显式调用且幂等；`requestChange` → `pendingChanges` → `acceptChange` 后
  `tenant_id` 变化、历史单据字段不动；非目标代理 admin 调 `acceptChange` = `FORBIDDEN`；选店页入口已撤（pages 用例断言不再跳它）。
- 交回：四行汇报 + 双解释器 `selfcheck` + 用例总数（基线 385）+ 明确写出**未改任何云函数**（后端已定稿）。
