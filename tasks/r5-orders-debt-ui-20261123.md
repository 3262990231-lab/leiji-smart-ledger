# R5 订单、账目、客户选择与欠款显示修复（2026-11-23）

## 状态

`IMPLEMENTED / LOCAL_VERIFY / DEPLOYED / READBACK_MATCH / PREVIEW_READY / DEVICE_NOT_RUN`

## 用户问题

1. 点订单“接单”后确认浮窗和详情同时进入；点操作按钮时不得进入详情。
2. 客户有参考油价时，完成记账的应收占位小字显示参考价；填写实际油量后自动计算应收。
3. 自动账显示“当前不可修改”，且本单应收为 0。
4. 客户列表逐个勾选无效。
5. 客户列表复选框仍未贴齐右侧。
6. 后台标记结清后客户仍显示欠款。
7. 说明当前余量算法。
8. 欠款提醒仅“我已知悉”时按钮占满整行。
9. 客户页顶部代理名称显示代理码而非名称。
10. 说明短信是否收费。

## 写集

- `components/tap-feedback/tap-feedback.js`
- `components/jade-dialog/jade-dialog.wxml`
- `pages/staff/requests/requests.wxml`
- `pages/staff/requests/detail.js`
- `pages/finance/ledger-detail/ledger-detail.js`
- `pages/admin/customer-list/customer-list.wxml`
- `pages/admin/customer-list/customer-list.wxss`
- `pages/sales/customers/customers.wxss`
- 用户顶部代理名解析与欠款刷新相关页面/工具
- 对应专项测试、任务记录、docs/76、docs/80

## 关键口径

- 行内操作按钮的触摸必须被 `tap-feedback` 识别为停止，不得再触发整行详情。
- 参考价以客户资料 `referenceOilPriceFenPerLitre` 为唯一来源；应收 = 实际升数 × 参考价，向上/四舍五入按现有整数分算法。
- 自动订单账已确认且字段可编辑时必须提供即时更正；本单应收不得低于实收+券+欠款。
- 逐个勾选和整行勾选只执行一次切换。
- 复选框视觉中心贴齐列表右内缘，同时保留 44px 触点。
- 结清不回写订单历史欠款，但客户“当前欠款”与欠款拦截必须使用实时总额减累计结清额；页面下次显示重读服务端。
- 代理名称优先取 `tenant_settings.tenantDisplayName`，代理码不能作为名称。
- 短信仅在腾讯云短信配置完整时真实发送并计费；未配置时不发送、不收费。

## 验收

- 接单按钮一次点击只出现一个确认浮窗，详情导航 0。
- 参考价占位、自动计算和手改保持测试通过。
- 自动订单账 `canCorrect=true`，应收按实收+券+欠款回退修复。
- 逐个勾选一次点击恰好翻转一次，复选框右侧对齐。
- 结清后客户实时欠款为 0；历史订单欠款保留但不得被当成当前欠款。
- 单确认按钮占满整行。
- 代理名称显示名称，不显示 6 位代理码。
- 本地专项、标准页、账本、R5、自检通过后再部署和预览。

## 实施结果

- 行内操作与复选框统一识别 `tapStop` 以及真机可能保留的 `tap-stop` mark；接单、详情、逐个勾选不再与整行手势双触发。
- 客户复选框 mark 跨组件停止行手势，视觉框用右端对齐的 44px 热区贴齐列表右内缘。
- 完成记账占位显示“参考价 ¥X/升，按实际油量自动计算”；输入油量仍自动写回应收，手改优先。
- 账目详情兼容只有 `allowedFields` 的响应并派生 `canCorrect`；自动订单账应收为 0 时按实收+券+欠款回退显示。
- 同一客户多条兼容行按同一 openid 汇总 `debt_settled_total`，后台任一兼容行结清后客户 `mySummary` 与首页 legacy list 的实时欠款都能归零。
- `jade-dialog.hideCancel` 真正隐藏取消项，仅“我已知悉”时确认按钮独占整行。
- 代理名称过滤 6 位代理码；首页、加油、进展、券、申报详情用 `tenantSettings.get` 回填真实名称。
- 余量算法保持不变：取最近一条已确认记录的 `remain`，余量百分比=`round(remain / oil_capacity × 100)`；容量缺失不计算百分比。
- 当前短信未完成腾讯云短信运行配置时不发送、不收费；配置完整后腾讯云国内短信按内容长度按条预付费。微信手机号快捷验证另按微信官方计费，项目记录为每次 0.03 元。

## 验证

- `run-ledger-pages`：`20/0`（新增 BOOK-07 自动账应收/可更正）
- R5 合同：`11/0`（新增 `mySummary` 与首页 legacy list 兼容行结清汇总）
- R5 页面：`13/0`（逐个勾选、右侧对齐、代理名、单按钮）
- 参考油价：`7/0`
- 标准页：`201/0`
- 账本：`46/0`
- 权限：`42/0`
- 功能：`25/0`
- 交互：`9/0`
- R2 页面：`35/0`
- R4 入口：`10/0`
- R5 入口：`11/0`
- Foundation：`54/0`
- 一致性：`27/0`
- 统计：`47/0`
- 财务：`11/0`
- 双 PowerShell：`FAIL=0 / WARN=2`
- 既有 `run-jade-user`：`107/5`，与历史 A04/A07 缺口一致，无新增失败。

## 部署与预览

- `oilRecord`：5/5 MATCH，Active，Nodejs16.13，timeout=20。
- `oilRequest`：4/4 MATCH，Active，Nodejs16.13，timeout=20。
- 预览包：`1,166,716 B`。
- 二维码：`47558 B / 470×470 / SHA256 EADEC4EB3F708B70AF97740169074D319A9882B16B612346FE1C1558D1813AF4`。

## 未执行

- 真机复测、Android/iPhone 全面验收、独立 C、Git 提交和正式发布。
