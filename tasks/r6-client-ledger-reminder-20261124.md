# R6 客户、账单、主题与用油提醒闭环（2026-11-24）

## 状态

`DEPLOYED_READBACK_MATCH_PREVIEW_READY_SIMULATOR_PARTIAL_PENDING_DEVICE / PRIOR_DIRTY_TREE_PRESERVED`

需求方已明确执行计划。当前分支存在大量上一轮未提交改动，本任务只增量修改点名文件，不 reset、不 checkout、不删除历史数据。

## 已确认口径

- 客户按 `tenant_id + _openid` 归并读取；参考油价写回兼容客户行；当前欠款按同 openid 欠款合计减结算合计。
- 结清记录只展示当前客户本人在当前门店/代理范围内的记录，老板和财务按管理权限读取。
- 账单“用途（来源）”只改业务用途，订单号、客户和 `source_type` 保持只读。
- 老板、财务可批量设置参考油价；只有老板可批量停用客户。
- 最近 5 个有效完成订单估算余量：容量取 5 单最大加油量；日均消耗取第 1 至第 5 单之间升数/天数；当前余量按最后订单距今天数推算。
- 第 5 个有效订单后的第 14 个上海自然日，在用户下次进入时询问；只有用户点击后才调用微信订阅授权。
- 夜间模式维持单一开关，只支持 `light / dark`；撤回“跟随系统”三态。
- 切换使用身份后，代理码只用于分享/识别，不得进入顶部品牌、绑定结果、换代理确认或任何经营页的代理名称。
- `XXXXXX-XXXXXX`内部tenantId不得作为代理名称返回或渲染；首页代金券卡不显示说明小字。
- 品牌统一为“磊记”，区域代理仍为“磊城”；可发布源码和现行文档不得残留旧品牌名。
- 创建并维护根目录 `START.md`、`HISTORY.md`。

## 实施范围

### 客户与订单读取

- `cloudfunctions/userList/index.js`
- `cloudfunctions/userList/lib/customer-query.js`
- `cloudfunctions/oilRecord/index.js`
- `cloudfunctions/oilRequest/index.js`
- `pages/admin/customer-list/*`
- `pages/admin/user-detail/*`
- `components/jade-dialog/*`

### 账单

- `cloudfunctions/ledgerList/index.js`
- `cloudfunctions/ledgerList/lib/amendments.js`
- `pages/finance/ledger-detail/*`
- `utils/config.js`

### 主题、资料、分享、统计

- `cloudfunctions/authAccount/index.js`
- `utils/session-state.js`
- `pages/common/mine/*`
- `pages/common/profile/*`
- `pages/common/recommend/*`
- `pages/user/coupons/coupons.wxml`
- `pages/finance/ledger-stats/ledger-stats.wxss`
- `styles/jade.wxss`
- `app.json`
- `theme.json`（新增）

### 用油预测与提醒

- `cloudfunctions/oilRecord/index.js`
- `cloudfunctions/oilReminder/*`（新增）
- `pages/user/home/*`
- `pages/common/profile/*`
- `components/debt-reminder/jade-dialog` 对接
- `cloudbaserc.json`

### 文档和测试

- `START.md`、`HISTORY.md`（新增）
- `docs/76-todo.md`
- `docs/80-verification.md`
- `tools/local-test/jade-v2-1/run-r6-customer-ledger-reminder.js`（新增）
- 相关既有 runner 只增不减

## 必须覆盖

- 同 openid 多兼容行：列表去重、参考价持久、欠款归零、结清记录合并。
- 真实触摸：整行选择一次只切换一次；复选框右侧贴边。
- A-Z/# 索引、中文拼音、批量参考价、老板批量停用、财务越权拒绝。
- 订单账用途修改、10 个快捷用途、自定义用途、最多 5 张备注图片、伪外链拒绝。
- 单一夜间开关、历史`system`回落浅色、零系统主题监听、分享默认代理码。
- 带代理码的身份切换响应不进入会话名称；品牌与绑定/换代理/经营页最终展示只出现真实名称或安全占位。
- `app.json`、品牌组件、页面、分享、法律文本、导出作者和支付描述统一“磊记”，并由源码断言防止回退。
- 5 单余量公式边界、后台改升数后重算、14 天提示、订阅拒绝和关闭开关。
- 不删除历史欠款、不物理删除、不打印 openid/手机号/密钥。

## 完成门槛

- 本地专项和既有测试只增不减，双 PowerShell `FAIL=0`（既有 WARN 保留）。
- 变更云函数逐源文件部署后下载并 SHA256/字节 MATCH。
- 生成新预览包、二维码原图并记录大小、尺寸、SHA256。
- 真机、独立 C、Git 提交和正式发布分别记录；未执行不得写成通过。

## 当前结果

- 本地专项及回归已通过；历史 `run-jade-user 107/5` 保持原失败集合。
- 七个变更云函数已部署，源文件回读 `53/53 MATCH`；`oilReminder` 为 `Active/20s` 并绑定每日 09:00 timer。
- `oil_reminder_profiles` 已建为 `ADMINONLY`，探针文档已删除，当前 0 文档。
- 最新预览包 `1,196,062B`，二维码 `470×470 / 47,132B / SHA256 F5DAB74EBB0ED7A55E093598D19138E53715192C40571207EF6D165E8796FCFE`。
- `OIL_REMINDER_TEMPLATE_ID` 未配置，订阅消息保持失败关闭；真实订阅发送、Android/iPhone、独立 C、Git 与正式发布仍 `NOT_RUN`。
- 模拟器统计页已产出 10 张截图并完成排行→客户详情；返回统计页时开发者工具页面栈恢复失败，记为 `SIMULATOR_PARTIAL`。
