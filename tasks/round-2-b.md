# 任务书 · 第 2 轮 · 线 B（开发）

> 派发：X（2026-09-28 17:2x）｜当前提交：`a9c3df5`（30 个回滚点，工作区干净）
> **整份贴进线 B 的会话即可**。开工前先 `git status`（必须干净）→ `tools/selfcheck.ps1`（`FAIL=0`）。
> 本轮的对外目标：**把"能上报的骨架"做出来** —— 用户第一屏就是加油、财务/老板落地就是账面、字号达标。

---

## 零、你这个会话的边界

| 你能改 | 你不许碰 |
| --- | --- |
| `cloudfunctions/**`、`pages/**` 的 `.js/.wxml/.json`、`utils/**`、`app.json`、`docs/10` | **任何 `.wxss`**（归线 A）、`project.config.json`、`docs/50/70/80`、`docs/76`（归 X） |

> 需要新样式：先在 WXML 里用现成类名（见下）或内联 `style` 顶一下并登记，**别自己写 `.wxss`**。
> **不要派子智能体**（本 provider 载荷必丢，见 `docs/40` §10.1）。要独立审查会由 C 线做。

---

## 一、需求方本轮新拍板的两条口径（**先做这两条**）

需求方 2026-09-28 亲口定：

1. **财务 / 老板的落地页 = 账面页**（`pages/finance/summary/summary`），不再是订单页。
2. **用户底部条第一格 = 加油**（`pages/user/request/request`），不再是「主页」。

**要改的地方**（改完必须补用例）：

- `utils/config.js` 的 `NAV.byRole`：
  - `user` 现在是 `['home','fuel','about']` → 改成 `['fuel','home','about']`（**加油放第一格**，主页保留在后面）；
  - `finance` 现在是 `['order','ledger']` → 改成 `['ledger','order']`；
  - `admin` 现在是 `['order','ledger','user']` → 改成 `['ledger','order','user']`。
- `pages/index/index.js` 的 `homeUrlByRole()`：
  - `finance` → `/pages/finance/summary/summary`
  - `admin` → `/pages/finance/summary/summary`
  - `staff` 仍是 `/pages/staff/requests/requests`；`user`（含认不出的角色值）仍是 `/pages/user/request/request`（这条别动，是上一轮刚定的）。

**验收线**：`node tools\local-test\run-pages.js` 里那几个路由用例（`P-01/P-02/P-03/P-30/P-47/P-48`）改成新期望值并全绿；
新增 1 条用例锁住"财务/老板落地=账面"。

---

## 二、C 线报出来的字号问题（**按 X 的分诊修，明细见 `docs/70` §3.2.1 与 `tasks/review-r1.md`**）

⚠️ **只加现成类名，不许改 `.wxss`**（刻度都在 `app.wxss` 里，够用）。修完每条补一条页面层用例。

| 编号 | 哪里 | 怎么改 |
| --- | --- | --- |
| **C-01【必须改】** | `pages/user/home/home.wxml`（油量 `:86`、余量 `:90`、提醒文案 `:13/:25`、时间与钱数 `:87/:88`、表单标签 `:43/:54/:65`、保存按钮 `:75`） | 油量/余量 → `.fs-40 .fw-700`；提醒文案 → `.muted .fs-32`；表单标签 → `.field__label--lg`；保存按钮 → `.btn--lg` |
| **C-02【必须改】** | 三处**可点**操作字只有 22rpx："撤销"（`pages/user/request/request.wxml`）、"搜索"（`pages/admin/users/users.wxml`）、"启用/停用"（同页） | 换成 `fs-32` 及以上的类 |
| **C-03【建议改】** | 其余低于刻度的位置（对照表在 `tasks/review-r1.md` 的 C-03 一节） | 逐页加类名，口径：正文 ≥ `32rpx`、**关键数字 ≥ 40rpx 且加粗**（出处 `docs/72` B8） |
| **C-05【建议改】** | 直接进入"非本角色"页面时，底部条**一格都不高亮**（`components/bottom-nav/bottom-nav.js`） | 与 `utils/nav.js` 同口径：认不出就退回该角色的第一格并高亮它 |
| **C-06【建议改】** | `bottom-nav.js:70-72` 取 `NAV.items[key]` 后**直接用 `def.label`**，没有兜底；`byRole` 里写个错 key 就抛 `TypeError`（四角色共用组件 = 一处错全体白屏） | 加兜底：未知 key **跳过**（或整条退回 `byRole.user`），**至少不许抛异常**。⚠️ X 已复核：**当前配置没有悬空 key**，这是"守卫缺失"不是现症，别写成"修了一个 bug" |

> **C-04（对比度）与 C 的 S-03（底部条切格丢筛选/滚动）：需求方说"之后再说"，本轮不要动。**

---

## 三、可选（上面做完还有余力）

- **B-17**：欠款计算目前是"全表拉回 JS 求和"→ 改成数据库侧聚合（mock 替身不支持聚合，需要在 `tools/local-test/mock-cloud.js` 里补一个最小实现）。**不急，但这是唯一不需要拍板就能做的功能项。**
- **B-14**（备忘录存储）、**B-5**（白标清单）：仍然挂起，等需求方。

---

## 四、收工前必做

1. `powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1` → **`FAIL=0`**（`WARN` 允许）。
2. `node tools\local-test\run-pages.js` → 全绿，且**用例数比上一轮多**（45 → 至少 47）。
3. 改完 **不要自己提交**：把改动的文件路径交回 X（提交归 X），也别写 `docs/76`。
4. 汇报按固定四行：做了什么 / 产出文件（绝对路径 + 字节数）/ 待确认 / 下一步。

---

## 五、别踩的坑（这份项目特有的）

1. **`record` 页是备忘录**（工作人员随手记的事），跟金额/订单/账面无关 —— 理解错过两次。
2. **工作台页已废弃**（不挂入口、不删文件），别去"修复"它。
3. **别改 `utils/config.js` 里 `debt.limit`**（2500 元是需求方定的，且云函数侧有第二个副本，改一处会红）。
4. 云函数常量与 `utils/config.js` 必须一致 —— 有机器检查：`node tools\local-test\run-consistency.js`。
5. PowerShell 读文件用 `[IO.File]::ReadAllText($p,[Text.Encoding]::UTF8)`（别用 `Get-Content -Raw`）。
