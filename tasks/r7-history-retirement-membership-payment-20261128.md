# R7 历史功能退役与会员正式支付

> 派发：用户于2026-11-28明确要求；基线HEAD`143b641b6ec149ef4067e1b039019002ed34517c`，工作区已有大量未提交改动，全部保留。
> 状态：DEPLOYED / CLOUD READBACK MATCH / PREVIEW READY；REAL PAY、IAP、PUSH、DEVICE、C、GIT、RELEASE = NOT_RUN。
> 本轮只处理本任务点名文件和支付/退役相关测试，不删除历史数据，不发布正式版。

## 一、目标

1. 历史功能退役：停止已确认废弃的工作台、排班、服务明细和旧更正草稿入口；保留可回滚源码，不物理删除业务记录。
2. 会员支付：使用微信小程序虚拟支付正式接口 `wx.requestVirtualPayment`，补齐云函数双签名、订单、回调、查单、幂等发货和续费。
3. 并发回归：按12组场景复跑订单、账单、身份、岗位、欠款、提醒、注册/代理码、会员额度和支付。

## 二、退役口径

- `workbench`、`staff/schedule`：从活动路由移除；源码留档。
- `serviceList`、`shiftList`：公开入口返回`FEATURE_RETIRED`；源码不删除。
- 旧更正草稿动作：`createAmendment/getAmendment/updateAmendment/confirmAmendment/withdrawAmendment`返回`FEATURE_RETIRED`；`correctRecord/updatePendingV2`继续有效。
- `register/register`、`common/settings`：旧链接兼容桥，不退役。
- 迁移管理页面保持未注册；迁移函数只做证据盘点，不在本轮物理删除。

## 三、支付契约

- `createMembershipOrder`：
  - 输入：`sessionToken, planCode(premium|supreme), loginCode, clientRequestId`
  - 服务端固定价格：premium=5000分/30天/100人，supreme=10000分/30天/1000人。
  - 后端调用`code2Session`校验openid并获取session_key；生成signData、paySig、signature。
  - 返回：`orderId,outTradeNo,payData`。
- `queryMembershipOrder`：
  - 输入：`sessionToken, orderId`
  - 服务端查单并幂等应用会员权益。
- 回调：
  - 处理`xpay_goods_deliver_notify`；
  - 必须再次查单校验`order_id/order_fee`，不能直接相信前端success或任意回调载荷；
  - 同一`outTradeNo/wx_order_id`重复通知只能加一次权益。
- 配置缺失：返回`PAYMENT_NOT_ENABLED`，不假扣款、不假升级。
- 同等级续费：从当前有效期后再加30天。
- 等级变更：立即切换新额度，保留剩余天数并再增加30天；不做自动退款。

## 四、12组压力/回归场景

1. 订单和账单同时修改，版本冲突整体回滚。
2. 完成订单同时记账，金额不一致不得半写。
3. 手工身份切换与后台岗位分配竞争，旧上下文立即失效。
4. 订单状态接单/完成/终止竞争，只接受一个合法版本。
5. 客户欠款新增、结清、跨账本同步。
6. 欠款提醒在欠款归零后关闭，不减成负数。
7. 油量提醒：不足5单、未满14天、低余量、模板缺失。
8. 客户注册+有效/过期/跨租户代理码。
9. 免费/付费会员额度临界值，并发注册不得超限。
10. 会员下单、签名、价格和openid校验，禁止前端改价。
11. 重复/乱序支付回调、查单兜底、重复发货。
12. 续费、升级、到期降回免费版，超额成员保留但禁止新增。

## 五、准确写集

- `AGENTS.md`
- `HISTORY.md`
- `docs/76-todo.md`
- `docs/80-verification.md`
- `docs/ui-redesign/v2/api-contracts.md`
- `cloudbaserc.json`
- `app.json`
- `utils/config.js`
- `utils/cloud.js`
- `cloudfunctions/paymentService/index.js`
- `cloudfunctions/paymentService/lib/*`
- `cloudfunctions/paymentCallback/index.js`
- `cloudfunctions/paymentCallback/lib/*`
- `cloudfunctions/serviceList/index.js`
- `cloudfunctions/shiftList/index.js`
- `cloudfunctions/ledgerList/lib/amendments.js`
- `pages/admin/agent-plan/*`
- 相关本任务测试与为兼容退役而更新的既有测试
- 本任务文件及`output/jade-v2-1/r7-membership-payment-20261128/**`

## 六、停止条件

- 未拿到OfferID/AppKey/产品ID/AppSecret时，只做到正式接口代码、失败关闭、部署和mock验收。
- 真实扣款、IAP、退款、发货推送、Android/iPhone真机必须另采集，不得写成已通过。
- 不正式发布、不物理删除用户数据。

## 七、交付结果（2026-11-28）

- 五函数`paymentService/paymentCallback/serviceList/shiftList/ledgerList`已部署并逐文件回读，排除`node_modules`为`19/19 MATCH`；云端均`Active/Nodejs16.13/timeout=3`。
- 12组跨功能回归`12/0`；支付后端`14/0`、支付页面`5/0`、服务退役`11/0`、账本更正`17/0`；双PowerShell均`FAIL=0/WARN=2`。
- 官方预览包`1,213,625B`；二维码`47,857B/470×470/SHA256 043442102E3377CF256D3F4EC087B3701679C8AF057DAB9CFEF87569D4E299CB`。
- 证据：[公开证据包](../output/public-showcase/r7-membership-payment-20261128/README.md)｜[部署回读](../output/public-showcase/r7-membership-payment-20261128/readback-comparison.json)｜[测试汇总](../output/public-showcase/r7-membership-payment-20261128/test-results.json)｜[预览二维码](../output/public-showcase/r7-membership-payment-20261128/preview.jpg)。
- 真实扣款仍需配置云函数环境变量和微信虚拟支付后台；未配置时`PAYMENT_NOT_ENABLED`，不能宣称会员购买上线。
