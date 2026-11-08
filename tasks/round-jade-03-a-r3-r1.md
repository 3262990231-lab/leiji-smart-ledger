# 墨玉任务 JADE-03-A05-R3-R1 · A · 定向退修：胶囊金额格式 ＋ 彻底清 user-detail 旧类

## 0. 结论与证据

R3 闸门：**其余全绿、只此一项**。X 实拍（`tmp/jade-a03-a05-r3/shots/r3-stats-money.png`）+ 目视：

- 统计页三胶囊第一颗显示成 **`¥11,027.0` 换行 `0`** —— **数字中间被断开**，不能交付。
- 账单页同位置显示 `11,027`（一行）——同一套类、不同页两种观感，等于又是"三页不一致"。

根因：`jade-kpi__value` 按 lock 用 `overflow-wrap:anywhere`，而我们的金额格式是 **`¥` ＋两位小数**（`¥11,027.00`，10 字符），在 1/3 宽度里放不下 → 断行。

## 1. 唯一目标（照 T2 的 `money()` 口径改，不是我想出来的）

T2 稿里胶囊数值用的是 `money()`＝**千分位、去掉整数尾零、不带 `¥`**（例：`128,600`／`42,180`／`399,396`），`¥` 只出现在 **hero 大数值**上。

- 胶囊数值：`11027.00 → 11,027`；`2002.23 → 2,002.23`；**不带 `¥`**；整数不带 `.00`。
- hero 大数值保持 `¥9,024.77`（带 `¥`、保留两位）——**hero 不动**。
- 人数类胶囊保持 `位`（如 `1 位`）。
- 目的：三胶囊数值**单行放下**，不再出现 `¥11,027.0` / `0` 这种断行。

## 2. 文件白名单

| 路径 | 范围 |
| --- | --- |
| `pages/finance/ledger-stats/ledger-stats.js` | 胶囊数值取数改为 `money()` 口径（千分位/去尾零/无 ¥） |
| `pages/finance/summary/summary.wxml`（如需） | 账单三胶囊同样是这口径；若它已是一行且无尾零，**可不动** |
| `pages/staff/requests/requests.wxml`（如需） | 订单三胶囊同理 |
| `pages/admin/user-detail/user-detail.{wxml,wxss}` | **D2**：摘掉 `jade-stat__label/__value`，把值照搬进页面局部类 |
| `styles/jade.wxss` | **D2**：删掉为 user-detail 留的 `.jade-stat__label`／`.jade-stat__value` 两条兼容规则 |
| `tools/local-test/run-jade-stats.js`、`run-pages.js` | 新增断言（原 ID 只增不减） |
| `tasks/delivery-jade-01-a.md` | 末尾追加；前缀 `2DE5D303…`（323238 B）逐字节不变 |

禁止：其余全部。不提交、不部署、不接下一包。

## 2.1 D2【新增】彻底清 user-detail 旧类（需求方已拍板「清」）

- 现状：`pages/admin/user-detail/user-detail.wxml:49-58` 的三格（消费笔数／订单加油量／当前欠款）写着 `class="jade-cd-cell__label jade-stat__label"` / `jade-cd-cell__value jade-stat__value`；**字号与颜色目前靠共享的旧类撑着**（页面局部类只有 `margin-bottom:2px` / `margin-top:2px`）。共享样式里因此留着两条兼容规则。
- 要求（**视觉零变化**，只是把归属改对）：
  1. 把旧类那几条声明**照搬**进页面局部类：`.jade-cd-cell__label` 补 `font-size:13px; line-height:1.5; color:#5D7066;`；`.jade-cd-cell__value` 补 `font-size:19px; font-weight:600; line-height:1.3; color:#203129; font-variant-numeric:tabular-nums; white-space:nowrap;`（`--debt` 红 `#C5221F` 保留）。
  2. wxml 里**摘掉** `jade-stat__label`／`jade-stat__value` 两个类，只留页面局部类。
  3. `styles/jade.wxss` 删掉 `.jade .jade-stat__label` 与 `.jade .jade-stat__value` 两条规则。
- 机器断言（X 已加进 `check-t2-lock.cjs` 的「旧类彻底清」一节）：`styles/jade.wxss` 不含 `jade-stat__label`／`jade-stat__value`／`jade-ledger-card`；`user-detail.wxml` 不含 `jade-stat__`。**当前这三条全红（FAIL=3），清完必须全绿。**

## 3. 验收

- 新增/改写用例断言：**三页胶囊数值不含 `¥`、不含 `.00` 尾零、且不含换行**（断言渲染文本为单行且等于 `money()` 口径）。
- 三页各出一张原图（统计-金额 / 账单 / 订单），**第一颗胶囊数字必须一行**。
- `node tools/check-t2-lock.cjs` **PASS**（含新增的「旧类彻底清」三条：jade.wxss 不含 `jade-stat__label/__value/jade-ledger-card`、user-detail.wxml 不含 `jade-stat__`）；双解释器 selfcheck FAIL=0/WARN=1；`run-consistency` 27/0；`run-jade-user` 107/0；`run-pages`／`run-jade-stats` 原 ID 只增不减、全绿；`git diff --check`=0。
- 另附**客户详情页一张原图**，证明三格（消费笔数／订单加油量／当前欠款）与改前**视觉一致**。
- 四行交回＋改动文件绝对路径/字节/SHA256。
