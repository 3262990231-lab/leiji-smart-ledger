# R5 业务增量迁移到企业项目（2026-11-22）

## 目标

- 当前唯一目标工程：`C:\Users\180423\WeChatProjects\miniprogram-9`。
- 开发者工具项目名：`leicheng-ledger-migration`。
- 企业主体 AppID：`wx18411c8100c8cf95`。
- 云环境：`cloud1-d0g54l5o1508c879f`。
- 源实现工作区：`C:\Users\180423\WeChatProjects\miniprogram-7`，源分支 `main`，基线 `3cc3aefd67ad1fa62fc665a22683ddc22dc3304e`。

项目已迁到企业主体；后续业务修复、回归和云函数部署以项目 9 为落地目标。项目 7 仅作为本轮 R5 成品与证据来源，不再作为本次部署目标。

## 迁移规则

- 以“项目 7 旧基线、项目 7 R5 成品、项目 9 企业版当前工作区”做三方合并。
- 保留项目 9 已完成的 AppID/云环境迁移、手机号登录、支付、账号迁移闸门和新预览结构。
- 仅叠加 R5 业务增量：订单应收/欠款派生、本人账务汇总、欠款提醒、客户资料与列表、订单进客户、代理联系方式、“了解我们”三胶囊及客户管理草稿。
- 现有未提交改动不按 `HEAD` 还原，不执行 reset、checkout 或全量覆盖。
- 迁移采用隔离合并区 `tmp/r5-port-20261122-a/` 完成；49 个目标文件在冲突清零、JS/JSON 校验通过后才写回项目 9。

## 已合入的 R5 业务范围

- `oilRecord.completeV2` 改为人工确认本单应收，服务端派生“欠款 = 应收 - 实收 - 券”；超收拒绝且零写。
- 新增 `oilRecord.mySummary`，只汇总有效已确认订单，排除个人自记、待确认与软删除。
- 欠款超过 1000 元提示、达到 2500 元阻断；同日同作用域仅提示一次；联系管理文案来自老板维护的公开联系方式。
- 订单详情顶部客户名称仅老板/财务可进入客户详情。
- 客户列表整行交互、22px 复选框与 44px 热区、备注优先、紧凑排序、姓名/备注/拼音搜索。
- 客户详情补齐门店老板、门店名称、门店地址、手机三重脱敏回落、双击备注、运行期草稿和键盘遮罩复位。
- “了解我们”加入当前代理、代理联系方式、总消费/已支付（含券）/待缴清三胶囊。
- 账单更正不再要求用户填写原因，客户端固定提交“发起更正”，服务端审计规则不变。

## 本地验证

- `node tools/local-test/jade-v2-1/run-r5-contracts.js`：`10 PASS / 0 FAIL`。
- `node tools/local-test/jade-v2-1/run-r5-pages.js`：`10 PASS / 0 FAIL`。
- `node tools/local-test/jade-v2-1/run-reference-oil-price-20261122.js`：`7 PASS / 0 FAIL`。
- 合并区：23 个 JS `node --check` 全部通过；5 个 JSON 全部可解析；冲突标记为 0。

## 部署边界

- 云端部署仅限本轮发生变化的云函数；逐函数部署后必须回下载并逐字节/SHA256 比对。
- `success=true` 不等于部署完成，必须有回读 MATCH。
- 真实业务写、短信、支付、微信模拟器、Android、iPhone 和独立 C 审查分别记录，不用本地 mock 结果替代。

## 已部署（2026-11-22）

| 函数 | 状态 | 运行时 | 回读 |
| --- | --- | --- | --- |
| oilRecord | Active | Nodejs16.13 | 5/5 MATCH |
| oilRequest | Active | Nodejs16.13 | 4/4 MATCH |
| userList | Active | Nodejs16.13 | 10/10 MATCH |
| ledgerList | Active | Nodejs16.13 | 5/5 MATCH |
| tenantSettings | Active | Nodejs16.13 | 4/4 MATCH |

部署源文件合计 `28/28 MATCH`，mismatch 0、missing 0。证据见
部署报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/deploy-20261122/report.md`）。

本轮未发布小程序正式版，未执行真实业务写、短信、支付、微信/Android/iPhone、独立 C 或 Git 提交。

## 最新预览

2026-11-22 已使用企业 AppID `wx18411c8100c8cf95` 生成官方预览码，包体
`1,159,275 B`，二维码 `470×470`、46,486 B，SHA256
`799D644A6C07726BDD34686296919EF3AAE86FF40032E2D47C3A141B76114519`。
证据见预览报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/preview-20261122-r5-enterprise/report.md`）。
扫码与真机复看仍待需求方执行。

## 误部署纠正

目标澄清前曾将项目 7 的 `oilRecord` 部署到旧测试环境。发现后已使用部署前原包回滚，并记录 `oilRecord.rollback.log`；未继续部署项目 7 的其他函数。

回滚部署本身返回 `success=true`。随后尝试从旧 AppID 重新下载核对时，当前企业账号被开发者工具明确拒绝为“登录用户不是该小程序的开发者”，因此旧环境回滚后的逐字节复核为 `BLOCKED_ACCESS`，不冒充 MATCH。该旧环境不属于本轮企业项目 9 的部署目标。
