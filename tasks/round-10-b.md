# 任务书 · 第 10 轮 · 线 B（详情页动作 + 进页面提速 + 全页顶部导航）

> 派发：X（2026-09-29）｜开工基线：`61e1eea`（工作区干净）
> 需求方拍板：**导航 = 10 个在用页面统一绿色条、客户端页不装返回箭头（"行"）**；测试数据由 A 造**订单**（"对"）；
> 新增第五条：**进行中订单的详情里能填金额和量**。
> 本文件整份贴进线 B 的会话即可。开工前：`git status` 干净 → `selfcheck.ps1` 必须 `FAIL=0`。

---

## 零、边界（没变）

| 你能改 | 你不许碰 |
| --- | --- |
| `cloudfunctions/**`、`pages/**` 的 `.js/.wxml/.json`、`components/**` 的 `.js/.wxml/.json`、`utils/**`、`app.json`、`docs/10`、`tools/local-test/**` | **任何 `.wxss`**（归 A）、`project.config.json`、`docs/50/70/76/80` |

- 不要派子智能体；**不要自己提交**；WXML 不许新增字面量 `style="…"`。
- 三块活的顺序：**① 详情页动作 → ② 进页面提速 → ③ 导航组件**（越靠前业务价值越高；做不完如实报）。

## 一、详情页动作（R10-U-03 / R10-U-05，最高优先）

| # | 做什么 | 口径 |
| --- | --- | --- |
| B10-1 | **「接单」按钮** | 详情页里 `status === pending` **且**调用者是 staff / finance / admin 且未停用 → 显示「接单」→ 走现有 `oilRequest.updateStatus`（`pending → accepted`）；成功回读刷新 + 置 `app.globalData.ordersDirty = true`；其它状态 / 普通用户不显示 |
| B10-2 | **进行中「填写区」**（不用先进编辑模式） | `status === accepted` 时详情页直接显示：**加油量（升）/ 收款 / 欠款 / 收款方式 / 备注** 五项输入（初值取现有镜像，缺字段留空不填 0） |
| B10-3 | **两个动作** | 「**保存**」→ `updateOrder`（白名单，见 B10-4）；「**完成并记账**」→ 复用**列表页同一套完成流程**（`oilRecord.add` 代录 + 状态 `done`，别新写第二条路径）；两者都要二次确认（`wx.showModal`） |
| B10-4 | **云函数放开 `amount`** | `oilRequest.updateOrder` 白名单加 `amount`（加油量）：校验 **`0 < amount ≤ AMOUNT_MAX`**（新增常量，和 `utils/config.js` 的 `order.*` 同款两份副本 + `run-consistency.js` 契约）；字段级 diff 照旧写 `change_logs`（`field: 'amount'`）；**仍拒 `status`**；`utils/status.js` 的 `orderFieldText` 加 `amount → '用量'` |

## 二、进页面提速（R10-U-04；官方依据见 `docs/76` §6.1）

| # | 做什么 | 口径 |
| --- | --- | --- |
| B10-5 | **缓存先渲染 + 新鲜期 + 脏标记** | 四页：`user/home`、`user/request`（客户）、`finance/summary`、`admin/users`。`onShow` → 先 `wx.getStorageSync('cache:<页>:<openid>')` 立即 `setData` → 再判断 **30 秒新鲜期 / 脏标记**，都过才发请求；写操作（记账 / 接单 / 结清 / 停启用 / 完成）后置脏 |
| B10-6 | **请求提前 + data 瘦身** | 首屏请求从 `onShow`/`onReady` 提前到 **`onLoad`**（页面参数就绪即发）；列表项只把**渲染要用的字段**放进 `data`（别塞原始大对象） |
| B10-7 | **`initialRenderingCache`** | 先给 `finance/summary` + `admin/users` 两个页面 json 加 `"initialRenderingCache": "static"`（基础库 2.11.1+，我们 3.17.3）；其它页**先不动** |

> `staff/requests` 已有 dirty 口径，**照它抄**，别新发明一套；缓存键名与脏标记都写进 `docs/10` 一小节。

## 三、全页顶部导航（R10-U-01）

| # | 做什么 | 口径 |
| --- | --- | --- |
| B10-8 | **新组件 `components/top-nav/`**（你写 `.js/.wxml/.json`） | 属性：`title`（必填）、`showBack`（默认 `false`）、`showRefresh`（默认 `false`）；绿色底（`CONFIG.THEME.primary`）、标题**真居中**（复用订单页那套绝对定位）、返回 / 刷新用 `images/ui/back.png` / `refresh.png`；状态栏高度与胶囊让位从**现有 `requests.js` 的算法抽到公共处**（别复制两份）；`onBack` = 有上一页就 `navigateBack`，否则回落地页 |
| B10-9 | **接入清单（10 个在用页面）** | 以 `tools/local-test/run-pages.js` 的 `SCALE_PAGES` 为准：`index`、`register`、`user/home`、`user/service`、`user/request`、`staff/requests`、`staff/requests/detail`、`staff/record`、`finance/summary`、`admin/users`；**客户端三页（user/home · user/service · user/request）与 index 不装返回箭头**；`workbench` / `schedule`（废弃页）**不接**。每页 json 加 `navigationStyle: "custom"` + `usingComponents`，wxml 顶部放 `<top-nav>` + 占位 |
| B10-10 | **订单页两页改用它** | `staff/requests` / `staff/requests/detail` 改用新组件（行为、样式效果不变；`onRefresh` 仍走各自方法） |

## 四、用例（只增不减；现八套件 239 例、页面 74、申报 52）

- 页面用例：接单按钮**只在 pending + 内部岗位**出现；填写区只在 accepted；保存只发白名单四件 + `amount`；完成走**完成流程**（不是 updateOrder）；缓存命中**不重复请求**（用 `state.cloudCalls` 计数）；脏标记**强制刷新**；10 页 wxml 都引用了 `top-nav`。
- 云函数用例：`updateOrder` 的 `amount`（白名单通过 / 越界拒 / 未变不写 log / `status` 仍拒）。

## 五、收工前必做

1. `selfcheck.ps1` → `FAIL=0`；八套件只增不减；`run-pages` / `run-requests` 全绿；
2. 改动文件路径交回 X；**别改 `docs/76`**；**不要自己提交**；
3. 汇报固定四行：做了什么 / 产出文件（绝对路径 + 字节数）/ 待确认 / 下一步。

## 六、坑

1. `mock-cloud.js` 不支持 `in`；聚合**必须 `.limit()`**；缓存要按 **openid** 分键（换号别串数据）。
2. 读文件用 `[IO.File]::ReadAllText($p,[Text.Encoding]::UTF8)`；脚本里不出现非 ASCII。
3. `DEFECT=2` 是已知待拍板；工作台 / 排班页废弃，**别接导航**。

