# R6 账本导出日期区间、备注图片与统计图（2026-11-27）

## 状态

`DEPLOYED_READBACK_MATCH_PREVIEW_READY / DEVICE_AND_REAL_CLOUD_EXPORT_NOT_RUN`

当前项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。`miniprogram-7` 仅作历史与迁移来源。

当前分支已有大量未提交改动。本任务只增量修改下方点名文件，不 reset、不 checkout、不删除既有产出。

## 需求

1. 导出账本当前“期间”月选择不清楚，改为明确选择开始日期和结束日期；结束日期包含当天。
2. 导出保持 `.xlsx`，并按任意起止日期筛选。
3. Excel 必须包含已确认账目、待确认原单、文字备注、备注图片和统计图。
4. 图片读取来源：
   - 手工账/订单账 `remarkFileIds`；
   - 纸券证据 `paperEvidence.fileIds`。
5. 图片不可读取时不得静默消失：在“图片附件”工作表逐项标为缺失。
6. 统计图只统计已确认账目；待确认原单不进入金额汇总和统计图。

### 2026-11-27 补充口径

- 每一笔订单账和手工账都必须保留为独立明细行，不得只导出汇总。
- 明细必须可直接看到：发生时间、客户名称、门店名称、门店地址、业务员/经办人、操作岗位、用途、确认状态、本单应收、实收、券、欠款、备注和图片数。
- 订单账业务员/经办人取 `operator_name/operator_role`；手工账优先取 `created_by_name`，缺失时回落 `confirmed_by_name`。
- 客户/门店从关联 `users` 读取 `nick_name/shop_address`；不导出 openid、手机号或原始内部账号 ID。
- 电脑端使用标准 `.xlsx`；原生图表、嵌入图片、筛选和冻结表头必须可被 Microsoft Excel/WPS 打开。小程序电脑端先调用 `openDocument`，失败后尝试保存本地文件并给出明确提示。

### 2026-11-28 财务级工作簿补充

- 需求方反馈“在 Excel 里没看到每一次”，确认根因是旧版把逐笔明细放在审计式同名列中，不符合财务首屏核对习惯。
- 已按 GitHub 开源记账导出实现复核：CatatZ、FIQTOR、finledger 均以逐笔流水为基本数据单位；small-enterprise 项目进一步采用“总览 -> 底稿 -> 校验说明”的财务层级。
- 新版第一张工作表固定为`全部账单明细`，打开工作簿即显示每一笔；财务摘要、月度、客户、业务员和用途汇总均从全部已确认逐笔账单聚合，可与明细逐项勾稽。
- 工作簿固定为 12 张表：`全部账单明细`、`财务摘要`、`月度汇总`、`客户往来`、`业务员业绩`、`用途分类汇总`、`统计图`、`图片附件`、`已确认`、`待确认原单`、`待确认更正`、`数据说明`。
- 逐笔明细新增序号、确认时间、交易类型、收入/支出和图片数；保留发生时间、客户、门店名称/地址、业务员/经办人、岗位、来源、用途、应收、实收、券、欠款和备注。标题行及前 3 列冻结，筛选覆盖 21 列，A4 横向打印并重复表头。
- 财务口径：入账收入＝收入方向账面金额＋券抵扣；订单账实收取 `paid_amount`；手工账没有独立实收拆分时按账面收入计；待确认原单和更正不进入合计、维度汇总或统计图。
- 财务报表不是复式会计账、法定财务报表或纳税申报表；客户数/业务员数只统计已确认账单中的非空名称。
- 参考简报：reference-brief.md（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/research/reference-brief.md`）。

## 冻结接口

`ledgerExport.create` 保持旧 `month/year` 兼容，并新增：

```json
{
  "bookId": "work:tenant",
  "periodType": "range",
  "startDate": "2026-11-01",
  "endDate": "2026-11-27",
  "includePending": true,
  "includeImages": true,
  "clientRequestId": "16-128位ASCII"
}
```

- `startDate/endDate` 必须是有效的 `YYYY-MM-DD`；必须 `startDate <= endDate`。
- 结束日含当天，按 `Asia/Shanghai` 自然日；服务端时间范围为 `[开始日 00:00, 结束日次日 00:00)`。
- 起止日跨度最多 366 个自然日，超出返回 `INVALID_PARAM`。
- 旧客户端不传 `includeImages` 时默认 `false`；新页面固定传 `true`。
- `status/download` 成功响应补 `startDate/endDate/rangeDays`，旧字段保持。

## 工作簿结构（2026-11-28 财务版）

| 工作表 | 内容 |
| --- | --- |
| `全部账单明细` | **默认首表**。每一笔独立一行：序号、账单编号、发生/确认时间、状态、类型、收入/支出、客户、门店名称/地址、业务员/经办人、岗位、来源、用途、应收/实收/券/欠款、备注、图片数 |
| `财务摘要` | 已确认/待确认笔数、入账收入、支出、结余、应收、实收、券、欠款、收款率、客户数、业务员数、图片统计 |
| `月度汇总` | 按上海自然月汇总已确认账单，并列待确认笔数 |
| `客户往来` | 按客户汇总已确认笔数、收入和支出、应收、实收、券、欠款、最近发生时间 |
| `业务员业绩` | 按业务员/经办人和岗位汇总收入、支出、应收、实收、券、欠款 |
| `用途分类汇总` | 按用途和收支方向汇总，保留待确认笔数 |
| `统计图` | 已确认收入/支出按日或月的图表数据，并放置可编辑原生柱状图 |
| `图片附件` | 每张图片一行：账单编号、发生时间、客户、门店、业务员/经办人、备注、图片序号、嵌入/缺失状态及缩略图 |
| `已确认` | 既有 33 列审计底稿；超过单表容量时保持分表 |
| `待确认原单` | 既有审计列；不进入汇总与统计图 |
| `待确认更正` | 既有审计列；不进入汇总与统计图 |
| `数据说明` | 管理报表性质、逐笔完整性、收入/支出/应收/实收/欠款口径、图片状态和隐私边界 |

图表聚合规则：

- 日期范围不超过 62 天：按上海自然日聚合。
- 超过 62 天：按上海自然月聚合。
- 收入、支出为已确认账目的整数分派生值；图表数据以元显示，底层仍可核回分列。

## 准确写集

- `pages/finance/export/export.js`
- `pages/finance/export/export.wxml`
- `pages/finance/export/export.wxss`
- `cloudfunctions/ledgerExport/index.js`
- `cloudfunctions/ledgerExport/lib/export-jobs.js`
- `cloudfunctions/ledgerExport/lib/xlsx-export.js`
- `cloudfunctions/ledgerExport/lib/chart-injector.js`（新增）
- `cloudfunctions/ledgerExport/package.json`
- `cloudbaserc.json`
- `tools/local-test/mock-cloud.js`
- `tools/local-test/jade-v2/run-books.js`
- `tools/local-test/jade-v2/run-ledger-pages.js`
- `tools/local-test/jade-v2/run-export.js`
- `tools/local-test/jade-v2/run-export-range.js`（新增）
- `tools/local-test/jade-v2-1/run-ledger-amendments.js`
- `docs/ui-redesign/v2/api-contracts.md`
- `docs/ui-redesign/v2/page-catalog.md`
- `docs/ui-redesign/v2/numeric-acceptance.md`
- `docs/76-todo.md`
- `docs/80-verification.md`
- `README.md`
- `START.md`
- `HISTORY.md`
- `AGENTS.md`
- `.agents/skills/lc-jade-art/SKILL.md`
- `.agents/skills/lc-jade-delivery/SKILL.md`
- 本任务书

## 禁止

- 不改 `ledgerList`、`oilRecord`、图片上传页面、权限角色、集合和索引。
- 不把图片二进制、cloud fileId、openid、手机号写入日志或普通响应。
- 不用静态截图冒充可编辑 Excel 原生图表。
- 不部署、不提交、不发布、不派子智能体。
- 不将作者自测写成独立 C 审查或真机通过。

## 资源上限

- 单次导出最多读取 100 张图片；图片二进制合计最多 8 MiB。
- 超限返回 `IMAGE_LIMIT_EXCEEDED`，提示缩小日期范围；不得静默截断后仍宣称包含全部图片。
- 单文件编码上限从 7.2M 字符调整为 18M 字符；真实云部署时 `ledgerExport` 超时建议 20 秒。

## 2026-11-28 部署与预览

- `ledgerExport`官方CLI部署成功：`success=true`、7文件、34.2KB、`--remote-npm-install`。
- 云端：`Active/Nodejs16.13/timeout=20`。
- 部署后下载：排除`node_modules`后`7/7 MATCH`，无MISMATCH/MISSING/REMOTE_ONLY。
- 部署报告：deploy-finance-20261128/report.md（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/deploy-finance-20261128/report.md`）。
- 官方预览：`1,215,195B`；二维码`46,698B/470×470/SHA256 607A73F7D45F4CFD6451AA2DAADE7F56146C792C62E6572F5C98F33AB4F60AA5`。
- 预览报告：preview-finance-20261128/report.md（本地未公开证据：`output/jade-v2-1/r6-export-range-20261127/preview-finance-20261128/report.md`）。

## 验收

1. 页面源码存在开始/结束日期选择、预设快捷范围和明确“结束日含当天”说明。
2. 页面 create 请求为 `periodType:'range'`，并携带 `startDate/endDate/includeImages:true`。
3. 服务端范围边界覆盖开始日零点、结束日 23:59:59.999、跨月和闰日；超过 366 天拒绝。
4. 旧 `month/year` 请求保持可用。
5. 真实 XLSX 可被 exceljs 读回；公式注入仍为 0；汇总只计已确认。
6. `统计明细` 至少有收入、支出两列，图表 XML 绑定该表。
7. `图片附件` 嵌入可用图片；缺失图片有明确状态；图片数量与 `rowCounts.images*` 一致。
8. `run-ledger-pages.js` 原 EXP-01…06 保持通过，新增 EXP-07/08 通过。
9. `run-export-range.js` 通过；双 PowerShell selfcheck、`git diff --check` 记录结果。
10. `全部账单明细`必须是工作簿第一张且打开时激活；全部内部账单编号逐笔出现且只出现一次，范围外零行。
11. 财务摘要、月度、客户、业务员、用途分类汇总必须从明细聚合，金额与已确认逐笔账单勾稽；待确认不进入合计。
12. 明细冻结标题和关键列、自动筛选、A4 横向打印区域和重复标题有效；原生统计图、嵌入图片与缺图状态可被 Microsoft Excel 识别。

## 停止条件

完成本地源码、专项测试和证据记录后停止。真实云部署、微信预览、Android/iPhone 真机、独立 C 审查均需另行执行，不得在本任务内宣称已通过。
