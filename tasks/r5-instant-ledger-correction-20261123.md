# R5 账单即时更正单轨化（2026-11-23）

## 状态

`IMPLEMENTED / LOCAL_VERIFY / DEPLOYED / READBACK_MATCH / PREVIEW_READY / DEVICE_NOT_RUN`

## 需求方决定

1. 取消“草稿 -> 核对 -> 确认生效 -> 撤回”的用户流程。
2. 已确认账保存更正后立即生效；待确认账立即保存修改，但仍保持待确认。
3. 每次更正记录操作人、角色、时间、字段、旧值、新值、请求 ID。
4. 更正自动影响账单、统计、客户消费和欠款；已登录客户端不被踢出，下次进入或刷新取新值。
5. 纸券证据或面额变化时，只保留一次防误触重核；不生成草稿。
6. 历史草稿隐藏并退役，绝不自动生效。

## 实施写集

- `cloudfunctions/ledgerList/index.js`
- `cloudfunctions/ledgerList/lib/amendments.js`
- `cloudfunctions/ledgerExport/index.js`
- `cloudfunctions/oilRequest/index.js`
- `cloudfunctions/userList/index.js`
- `pages/finance/ledger-detail/ledger-detail.js`
- `pages/finance/ledger-detail/ledger-detail.wxml`
- `pages/finance/ledger-stats/ledger-stats.js`
- `pages/staff/requests/detail.js`
- `pages/staff/requests/detail.wxml`
- `pages/user/home/home.js`
- `pages/user/request/request.js`
- `components/debt-reminder/debt-reminder.js`
- `utils/debt-guard.js`
- 对应专项用例、任务记录、API-L 契约、`docs/76-todo.md`、`docs/80-verification.md`

## 接口

### `ledgerList.correctRecord`

请求：

- `bookId`：账本
- `recordRef`：`{source:'oil_record'|'ledger_entry', id}`
- `expectedVersion`：客户端读取到的记录版本
- `patch`：仅允许现有 `allowedFields`
- `paperChecked`：纸券证据/面额变化时必填 `true`
- `contextToken`
- `clientRequestId`

响应：

- `recordRef`
- `recordVersion`
- `confirmed`
- `changedFields`
- `appliedAt`

约束：

- 老板、财务可调用；staff、客户、跨租户拒绝。
- `expectedVersion` 冲突返回 `AMENDMENT_STALE`，不自动叠加修改。
- 同一账号、同一 `clientRequestId` 重放返回首次结果；载荷不一致返回 `IDEMPOTENCY_CONFLICT`。
- 原账、订单镜像、纸券附属账、客户结清累计、版本历史、修改记录、统计失效在同一事务完成。
- 不修改 `securityVersion`、成员版本、设备资格或登录上下文。

## 验收

- 应收 1000、实收 500、纸券 50 时欠款为 450；修改后账单、统计、客户消费与欠款取新值。
- 修改记录显示操作人、角色、时间、字段、旧值和新值。
- 页面无“生成草稿 / 核对更正 / 确认生效 / 撤回草稿”入口。
- 统计页消费 `stats` 脏标记，下次 `onShow` 重载。
- 更正前后业务上下文仍有效，已登录客户端不被强制退出。
- 历史草稿不参与详情、导出或任何汇总。
- 本地专项、账本、R5、统计、权限、页面试例不回退；双 PowerShell 自检 `FAIL=0`。
- 改动云函数部署后回下载逐文件 MATCH；预览、真机和独立审查分别记录。

## 实施结果

- 账单详情已改为保存即调用 `correctRecord`，无草稿、核对页、确认生效或撤回入口。
- 已确认账立即改原账；待确认账保存后仍待确认。
- 订单主账、订单镜像、纸券附属账、客户结清累计、版本历史和修改记录在同一事务更新。
- 修改记录显示操作人、角色、时间、字段、旧值和新值；前后快照写入 `ledger_revisions`。
- 统计页消费 `statsDirty` 并在下次显示重载；客户首页下次进入重读源记录；未修改登录/安全版本。
- 导出不再扫描或生成“待确认更正”分区；历史草稿不展示，命中即时更正时标为 `superseded`。
- 真机截图显示欠款 500 元时提交被“暂时无法核对欠款”拦截；根因是页面把 `selectComponent('#debt-reminder')` 返回空当成欠款读取失败。现增加共享 `utils/debt-guard.js`，提交页直接读取并判断欠款摘要，组件只负责展示提醒；组件实例缺失时 500 元欠款仍可继续申报。

## 本地验证

- `run-ledger-amendments`：`17 PASS / 0 FAIL`
- `run-ledger-pages`：`19 PASS / 0 FAIL`
- R5 合同：`10 PASS / 0 FAIL`
- R5 页面：`12 PASS / 0 FAIL`
- 标准页：`201 PASS / 0 FAIL`
- 权限：`42 PASS / 0 FAIL`
- 功能：`25 PASS / 0 FAIL`
- 交互：`9 PASS / 0 FAIL`
- 账本：`46 PASS / 0 FAIL`
- 财务：`11 PASS / 0 FAIL`
- 一致性：`27 PASS / 0 FAIL`
- 统计：`47 PASS / 0 FAIL`
- PowerShell 5.1、PowerShell 7+：均 `FAIL=0 / WARN=2`
- `JADE USER`：`107 PASS / 5 FAIL`；与既有 A04/A07 未关闭项一致，本轮未新增失败。
- `run-export`：`BLOCKED`，仓库缺 `output/jade-v2-delivery/X00/baseline-B05.json`；导出回归已由 `run-ledger-amendments` 的真实 XLSX 用例覆盖。

## 部署与预览

- `ledgerList`：5/5 MATCH，Active，Nodejs16.13，timeout=3。
- `ledgerExport`：6/6 MATCH，Active，Nodejs16.13，timeout=3。
- `oilRequest`：4/4 MATCH，Active，Nodejs16.13，timeout=20。
- `userList`：10/10 MATCH，Active，Nodejs16.13，timeout=20。
- 预览包：`1,162,041 B`。
- 二维码：`47120 B / 470×470 / SHA256 929D0CA747A0D6D4C7368E8C6E3F12F389643E51FC7317E3AEAE60DEA827A724`。

## 未执行

- 微信真机、Android、iPhone、真实业务更正写、独立 C、Git 提交和正式发布。
- 上述欠款守卫修复尚待同一真机重新扫码复测。
