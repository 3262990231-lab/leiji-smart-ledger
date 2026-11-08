# 任务书 · 第 7 轮 · 线 B（订单页改版 · 开发）

> 派发：X（2026-09-29 交工版）｜开工基线：`584ae35`（53 个回滚点，工作区干净）
> 本轮主题：**订单页改版（第一阶段：只做订单）** —— 需求方 2026-09-29 批准方案，原话"先做订单的"。
> 本文件**整份贴进线 B 的会话即可**。开工前：`git status` 干净 → `tools/selfcheck.ps1` 必须 `FAIL=0`。
> 旧版任务书里的 R6-C-02 / R6-C-03 **不改了，整体移到第二阶段**（见 §四，原文可 `git show 584ae35:tasks/round-7-b.md`）。

---

## 零、边界（没变）

| 你能改 | 你不许碰 |
| --- | --- |
| `cloudfunctions/**`、`pages/**` 的 `.js/.wxml/.json`、`utils/**`、`app.json`、`docs/10`、`tools/local-test/**` | **任何 `.wxss`**（归线 A）、`project.config.json`、`docs/50/70/76/80` |

> **不要派子智能体**；改完**不要自己提交**（提交归 X）。
> ⚠️ 本轮的 `requests.wxml` 你会重写、线 A 要收编内联样式 —— **同一个文件同一时间只有一个写者**：
> 你先把结构写完并交接，A 再收编；或 A 收编时你停手。顺序由 X 协调，别抢文件。
> 新写的 WXML **不许新增字面量 `style="…"`**（只保留数据驱动的 `style="{{…}}"`），从源头防回潮。

---

## 一、云函数（B 的活）

### B7-1 `oilRequest.list` 参数补全（全部服务端筛）

`status`：既有原始状态 + `pendingConfirm` / `confirmed` + **`inProgress`（= 只算 `accepted`）** + **`all`（= 不筛）**；
`from` / `to`（毫秒）、`order`（asc/desc）、`keyword`（客户名/下单备注）、**`alertOnly`**（兼容旧的 `alert=1`，别把旧参数删掉）。

返回给内部岗位（staff / finance / admin）的每条订单，**补四个字段**：

1. **`paid_amount`**：收款镜像（老订单无镜像 → 返回 `null`，页面显示 `—`，**不许当 0**）；
2. **`items`**：自定义信息项（数组）；
3. **`change_logs`**：修改记录（每条 `{at, by_name, field, from, to}`，**只存名字快照、不存 openid**）；
4. **`shop_address`**：门店地址 —— **实时**从 `users.shop_address` 批量带出（老订单也能显示；注意 mock 不支持 `in`，按现有 `pendingRecords` 的做法批量取 + 内存 map）。

**红档统一实时（关掉 R6-S-01）**：每条订单算 `alert = 未完成 || 该客户实时欠款 > 0 || 该客户 debt_settled_total > 0`
（与用户列表同源：`total_debt` 用聚合现算，减 `debt_settled_total`，兜底 0）。**不回填**老订单镜像、不再用快照判红。
`alertOnly` 筛选按同一口径返回。云函数侧还要把 `debt_amount` 的"缺字段 = null"语义跟 `paid_amount` 对齐。

### B7-2 `requests` 新增字段

- `paid_amount`：`oilRecord.add` 记账完成时，**与现有 `debt_amount` 一起**镜像到单据上；
- `items`、`change_logs`：新字段（初始为空数组/缺省均可，读取时兜底）。

### B7-3 新增 `oilRequest.updateOrder`（自定义编辑）

- **白名单字段**：`remark` / `items` / `paid_amount` / `debt_amount`；
  **传 `status` 一律拒**（`INVALID_PARAM`，且库内 `status` 不变）；其它未知字段静默忽略（同 A-07 口径）。
- 每次保存**对每个真正变化的字段**写一条 `change_logs`：`{at, by_name, field, from, to}`
  （`from`/`to` 的数组类值存 JSON 串；**只存名字快照，不存 openid**）；没变化的字段不写 log。
- 门内先过 `canHandleOrders`（staff / finance / admin 且 `is_active !== false`）；
  **不接受前端传 openid / userId** 来决定身份。
- 校验：`remark ≤ 100`；`items` 数组 ≤ 20 条、`{label ≤ 10, value ≤ 50}`；金额 `0..MONEY_MAX`；
  非法一律 `INVALID_PARAM` 且不落库。
- `change_logs` 只追加、设上限（防单据无限膨胀）。

### B7-4 详情数据

`list` 支持 **`requestId`**（单条查询；服务端鉴权同 list：普通用户只能取自己的）。详情页靠它拉新数据。

---

## 二、页面（B 的活）

1. `requests.json`：`navigationStyle: custom`（底部条组件照旧保留）。
2. `requests.wxml`：绿色自定义导航（返回 / 更多 … / 刷新）+ 第二排圆排（5 圈 + 时间 / 排序 / 搜索）
   + 订单卡（六项字段 + 「详情」按钮）+ 右下角加号/退出。
3. `requests.js`：
   - 默认筛选 = **全部**；"进行中" = `inProgress`（只回 `accepted`）；
   - 圆排第 5 个"更多"打开其余状态（**待接 / 已取消 / 终止**），建议同时给"欠款·未完成"一档
     （需求方此前要求"管理系统一键找出"，删掉会丢能力；放同一个弹层里，成本一行）；
   - 时间（今天 / 近 7 天 / 本月 / 自定义）、排序（倒序 ⇄ 正序）、搜索照旧走**服务端参数**；
   - **从详情返回时保留筛选与滚动位置**：`onShow` 不要无条件重拉（页面实例还在），
     详情页改过数据才置 dirty 标记，回列表时按标记决定是否刷新；
   - 订单页**不放"确认入账"**（那是第二阶段账面页的事）。
4. 新页 `pages/staff/requests/detail`（`.js / .wxml / .json`；`.wxss` 归 A）：
   用量 / 收款 / 欠款 / 状态时间线 / 订单备注 / 自定义信息项 / 修改记录（字段级 diff）/ 经手人；
   编辑模式（加号进入）可改 ① 备注 ② 信息项增删 ③ 收款 / 欠款金额 → 走 `updateOrder`；
   **编辑模式里改不了状态、也没有任何"确认入账"操作**。
5. `app.json`：注册 `pages/staff/requests/detail`。
6. 图标：`images/ui/` 放进对照表里的 `filter.png / tool.png / edit-type.png`（源：`C:\Users\180423\Downloads\，indf\`，
   文件名必须 ASCII 小写；`utils/config.js` 登记）。没有放大镜就继续用文字"搜索"。

---

## 三、用例（只增不减）

- **页面 6 条**（编号先查再占，现最大 `P-70`）：
  ① 圆排默认态与切换；② "进行中"只回 `accepted`；③ 卡片六项字段齐全（含 `—` 语义）；
  ④ 点「详情」走 `navigateTo` 大页、返回保留筛选；⑤ 订单页**没有**确认按钮；
  ⑥ 自定义模式下改备注 / 信息项 / 金额各写一条 diff，**改状态被拒**。
- **云函数 4 条**（现最大 `Q-43`）：`updateOrder` 白名单（`status` 被拒）/ diff 内容正确（旧值→新值 + 名字快照）/
  不接受前端 openid / 非内部岗位不能编辑。
- 可选但推荐：把 `detail.wxml` 加进 `run-pages.js` 的 `SCALE_PAGES` 适老体检（加就自己保证过门，
  `P-52` 的 `pages === 9` 同步改 10；用例总数不变）。

---

## 四、第二阶段（本轮不做，边界先写死）

**账面页**：保留现有**大总结**（累计欠款大红字 + 账面行）不动，在其下方新增「待确认」区
（按订单列出，财务/老板逐个"确认入账"，幂等，复用 `userList.confirmRecord`）+ 右下角加号 = 手动补录一笔
（复用 `oilRecord.add` 代录路径）；管理端用户页的"待入账"卡片撤掉；**R6-C-02**（权限/空态措辞）与
**R6-C-03**（显示"共 N 条"）改在账面页落地 —— 全部下一阶段，本轮一行都别动。

---

## 五、收工前必做

1. `selfcheck FAIL=0`；八套件用例数**只增不减**（现在 220）；`run-pages` 全绿。
2. 两条分开报；没做完的写清剩哪条；**改完不要自己提交**；`docs/76` 别动。
3. 部署与哈希闭环归 X；部署后 `--remote-npm-install` 不能省（`cli.bat cloud functions deploy ...`）。

## 六、坑（照旧）

1. `mock-cloud.js` 的聚合会模拟真云"默认只回 20 组" → 新写的聚合**必须 `.limit()`**。
2. 读文件用 `[IO.File]::ReadAllText($p,[Text.Encoding]::UTF8)`；脚本里不出现非 ASCII。
3. `record` 页是备忘录；工作台 / 排班页已废弃。
