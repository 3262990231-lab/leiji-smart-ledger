# 任务书 · 第 13 轮 · 线 B（订单压缩 / 页面状态 / 记账本账面）

> 基线：`1f8ec70`；开工先跑 `tools/selfcheck.ps1`，期望 `FAIL=0 / WARN=1 / PASS=253`。
> 只写本任务书点名的代码、WXML、JSON、云函数、`utils/**`、`tools/local-test/**` 与 `docs/10-tech-design.md`；**任何 `.wxss` 都不许改**。

## 一、文件所有权

- 云端：新增 `cloudfunctions/ledgerList/**`；修改 `cloudfunctions/oilRecord/index.js`、`cloudfunctions/userList/index.js`。
- 页面：修改订单列表/详情与全部在用底栏页面的 `.js/.wxml/.json`；新增 `pages/finance/ledger-detail/`（不写 `.wxss`）。
- 公共：`app.json`、`utils/config.js`、`utils/cache.js`，可新增 `utils/view-state.js`。
- 测试：`tools/local-test/**`；用例只增不减。
- 契约：`docs/10-tech-design.md`。
- 禁止：`.wxss`、`project.config.json`、`docs/50/70/76/80`、`tasks/review-r13.md`。

## 二、订单列表压缩

1. 卡头用 `shop_address`；缺失时回退 `contact_name`，再回退“未填门店”。
2. 列表只显示状态、用量、应收、已收、实时累计欠款；删除门店重复行、工作人员、上报时间和业务项。
3. 操作区只留当前主操作（接单/完成）和详情。
4. 把取消、改预约时间、追加备注、终止（作废）完整搬进详情页；云端权限和状态机不变。
5. 列表完成表单能力保留；不能因压缩卡片丢失现有接单、完成、记账路径。

## 三、页面状态保持

1. 新增会话级视图状态层，键必须含 `openid + route`；不能串号。
2. 在所有在用底栏页面保存/恢复滚动位置和页面选择：用户三页、工作人员订单/记录、财务账面/订单、老板账面/订单/用户。
3. 订单额外保存状态圈、时间、排序、搜索、自定义日期和筛选高亮；账面额外保存月份、收支类型、排行维度、排行展开与统计折叠。
4. 不保存弹窗、loading/error/saving 或未提交表单。
5. `redirectTo` 不改；页面先恢复缓存和视图，再按 30 秒 TTL/dirty 判断请求。数据刷新不得重置视图。
6. 账面流水滚动超过约 80rpx折叠统计区，回到顶部恢复；加回差避免抖动。

## 四、数据与云函数

### 4.1 `ledger_entries`

字段：`direction`、`category_key`、`category_text`、`amount`、`occurred_at`、`store_id`、`store_name_snapshot`、`remark`、`source_type`、`confirmed`、`confirmed_at`、`confirmed_by_name`、`deleted`、`change_logs`、创建/更新时间、内部创建者身份。预设用途：加油/灶具/报销/其他；其他必须带自定义文本。

### 4.2 新云函数 `ledgerList`

- `overview(month, rankBy)`：本月收入/支出/结余、待确认笔数、按用途或门店的收入排行。
- `list(month, type, confirmState, cursor)`：合并已确认 `oil_records` 与 `ledger_entries`；倒序、字段白名单、不下发 openid。
- `detail(source, id)`。
- `addManual(payload)`：finance 新增待确认，admin 新增自动确认。
- `updateManual(id, patch)`：finance/admin 可改；finance 改已确认记录后重新待确认，admin 改后保持确认；写差异留痕。
- `confirmManual(id)`：仅 admin。
- 所有动作先查调用者角色与 `is_active`；普通用户/staff 均拒绝账面管理动作。

### 4.3 旧账兼容与结清

- 已确认 `oil_records.paid_amount` = 加油收入；欠款不在订单月份算收入。
- `oilRecord` 增加账面用途/备注受限更新；finance/admin 可调，只能改账面用途和备注，绝不改金额/油量/归属/确认状态。
- `userList.settleDebt` 成功结清时，按本次实际结清额生成一笔已确认 `debt_settlement` 收入，发生时间为结清时间、门店自动关联。
- 结清必须幂等：零欠款不生成；重复调用不重复生成；客户端超时后回读仍得到唯一结果。
- 待确认账不进入统计、日卡或排行；旧 `oil_records` 没有新字段时按“加油”展示。
- 月份边界按 Asia/Shanghai 自然月。

## 五、账面页面

1. 顶部初始约 1/3：月份、本月收入、本月支出、本月结余、可点击的待确认数、收入排行。
2. 排行默认用途，可切门店；前三行 + 展开/收起，展开向下推流水。
3. 统计区折叠后保留月份/收入/支出/待确认数；流水区域随之增高。
4. 下部约 2/3 为独立滚动区：全部/收入/支出；按日卡片；卡头日收入/支出；行内用途、时间、备注、正负金额。
5. 同一行 350ms 内双击才进详情；单击不得误跳。
6. 右下角 FAB“记一笔”打开详情页新增模式；避让交给 A 的 `.wxss`。
7. 待确认数字切换到待确认列表；admin 可从详情确认，finance 只能查看。
8. 新详情页：手工账全字段可改；订单账只改用途/备注，并提供返回订单详情修改金额的入口。

### WXML 类名契约（交给 A）

至少固定：`ledger-page / ledger-stats / ledger-stats--collapsed / ledger-month / ledger-metrics / ledger-rank / ledger-rank__row / ledger-scroll / ledger-day / ledger-day__head / ledger-entry / ledger-entry__icon / ledger-entry__main / ledger-entry__amount / ledger-fab / ledger-detail`。可以新增，但不得在 WXML 写色值或字号字面量。

## 六、用例与收工

- 页面：订单字段/按钮收缩、详情操作可达、状态恢复不串号、账面折叠回差、排行三行展开、双击、FAB、编辑权限。
- 云端：角色越权、月边界、合并日卡、用途/门店排行、待确认排除、finance 编辑重新待确认、admin 编辑保持确认、订单账受限更新、旧数据兼容、结清收入幂等。
- 契约：前端 action 全实现；集合/角色/分类常量副本一致。
- 运行完整自检，必须 `FAIL=0`；给出八套件新计数。

固定四行汇报：做了什么 / 产出文件绝对路径与字节数 / 待确认 / 下一步。不得自行宣布整轮完成。
