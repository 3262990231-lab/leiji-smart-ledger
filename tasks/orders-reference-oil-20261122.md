# 订单完成、图片预览、应收金额与参考油价（2026-11-22）

## 目标

一次修复四项已点名问题，不重排页面、不改全局视觉：

1. `oilRecord.completeV2` 不再因请求开始后账本版本变化而误报 `RETRYABLE`。
2. 已上传的纸券图片可点击查看大图，并可在原生预览中长按保存。
3. 完成表单按“实际油量 → 应收金额 → 实际收款 → 本次欠款”增加可编辑应收金额。
4. 客户增加仅经营岗位可见、可改的“参考油价”（整数分/升）；完成订单时按参考油价 × 实际油量自动填充应收金额。

## 文件写集

- `tasks/orders-reference-oil-20261122.md`
- `cloudbaserc.json`（仅三个函数的云运行配置）
- `utils/image-preview.js`（新增）
- `pages/staff/requests/detail.js`
- `pages/staff/requests/detail.wxml`
- `components/complete-sheet/complete-sheet.js`
- `components/complete-sheet/complete-sheet.wxml`
- `pages/finance/confirm/confirm.js`
- `pages/finance/confirm/confirm.wxml`
- `cloudfunctions/oilRecord/index.js`
- `cloudfunctions/oilRecord/lib/complete-v2.js`
- `cloudfunctions/oilRequest/index.js`
- `cloudfunctions/userList/index.js`
- `cloudfunctions/userList/lib/customer-query.js`
- `pages/admin/user-detail/user-detail.js`
- `pages/admin/user-detail/user-detail.wxml`
- `tools/local-test/jade-v2-1/run-reference-oil-price-20261122.js`（新增）
- `tools/local-test/run-pages.js`（仅迁移完成字段断言）
- `docs/76-todo.md`
- `docs/80-verification.md`

禁止修改 `styles/jade.wxss`、`pages/staff/requests/detail.wxss`、`components/complete-sheet/complete-sheet.wxss`、`app.json`、导航表或其他无关页面。

## 冻结接口

- 客户字段：`referenceOilPriceFenPerLitre`，整数，范围 `0..1000000`；`0` 表示未设置。
- 客户读面：`customerDetailV2` 增加 `referenceOilPriceFenPerLitre`、`capabilities.canUpdateReferenceOilPrice`。
- 客户写面：新增 `updateReferenceOilPriceV2`，参数：
  `customerId`、`referenceOilPriceFenPerLitre`、`version`、`clientRequestId`。
- 订单完成：`completeV2` 增加可选 `receivableAmountCents`；缺省兼容旧客户端，不伪造历史金额。
- 订单读面：`detailV2`、`recordDetailV2` 增加 `receivableAmountCents`；`detailV2` 仅对经营操作者返回当前客户 `referenceOilPriceFenPerLitre`。
- 应收计算：`Math.round(actualLitres × referenceOilPriceFenPerLitre)`，结果限制在现有金额上限内。

## 权限

- 参考油价永不返回客户身份或匿名请求。
- 读取/修改沿用现有客户管理边界：老板、财务、以及当前归属业务员；客户、停用成员、跨租户请求拒绝。
- 订单完成读面可向实际可完成订单的经营岗位返回参考油价，仅用于自动计算，不由订单写请求指定价格。

## 完成并记账根因与修复

- 根因：`oilRecord` 的 LEDGER21 适配器在请求开始时读取 `ledgerScopeVersion`，事务内又拿旧值比较；请求准备期间任何另一笔账务写入都会触发多余 `SCOPE_CHANGED`，最终被包装成 `RETRYABLE`。
- 修复：事务内直接读取并原子递增当前账本版本；不再与请求开始前的旧值比较。事务本身对同一版本行的读写仍提供并发保护。
- 诊断：未知事务异常只记录固定安全诊断码，不记录 token、openid、手机号、请求原文或 SDK 原始消息。

## 验收

- 静态：接口字段、权限、字段顺序、无 `.wxss` 改动。
- 本地：新增专项用例；确认完成、图片预览回退、参考价权限/幂等、应收整数分与手改、旧记录兼容。
- 回归：相关 onboarding/account/pages/cases/features/confirmation/customers 套件不得回退；双 PowerShell `FAIL=0`。
- 预览：开发者工具编译并生成新官方预览码。
- 云：部署 `oilRecord`、`oilRequest`、`userList` 需另行授权；部署后回下载逐文件 MATCH，再做真实只读/安全写探针。
- 真机、独立 C、Git 提交和正式发布不在本轮自动执行范围。
