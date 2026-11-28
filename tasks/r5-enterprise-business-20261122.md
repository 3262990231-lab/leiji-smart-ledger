# R5 企业版业务增量迁移与部署（2026-11-22）

## 状态

`SOURCE_PORTED / LOCAL_REGRESSION_PASS / CLOUD_DEPLOYED / READBACK_MATCH / PREVIEW_READY / DEVICE_NOT_RUN`

## 目标

将项目 7 的 R5 业务增量迁移到企业主体项目 9，同时保留项目 9 已有的企业 AppID、云环境、手机号登录、支付与账号迁移改造，并在授权后部署发生变化的云函数。

## 已实施

- 三方合并项目 7 旧基线、项目 7 R5 成品和项目 9 企业版当前工作区；49 个目标文件全部合入且冲突标记为 0。
- 订单完成按“本单应收”派生欠款；超收拒绝；账单更正与欠款提醒按 R5 契约叠加。
- 客户列表/详情、订单进客户、“了解我们”三胶囊、代理公开联系方式与运行期草稿完成迁移。
- 保留项目 9 的企业登录、支付、迁移闸门、参考油价和图片预览。
- 将项目 9 确定为唯一落地目标，并记录到 `AGENTS.md`、`docs/99-migration-20261108.md` 和迁移报告。

## 本地验证

- `run-r5-contracts.js`：`10/0`
- `run-r5-pages.js`：`10/0`
- `run-reference-oil-price-20261122.js`：`7/0`
- `run-pages.js`：`201/0`
- 权限 `42/0`、功能 `25/0`、一致性 `27/0`、统计 `47/0`、foundation `54/0`

## 云部署

- `oilRecord`：5 文件，28.0 KB，回读 `5/5 MATCH`
- `oilRequest`：4 文件，32.8 KB，回读 `4/4 MATCH`
- `userList`：10 文件，50.2 KB，回读 `10/10 MATCH`
- `ledgerList`：5 文件，30.0 KB，回读 `5/5 MATCH`
- `tenantSettings`：4 文件，9.6 KB，回读 `4/4 MATCH`
- 五函数状态均为 `Active / Nodejs16.13`

证据：部署报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/deploy-20261122/report.md`）。

## 预览

- AppID：`wx18411c8100c8cf95`
- 包体：`1,159,275 B`
- 二维码：`470×470`，`46,486 B`
- SHA256：`799D644A6C07726BDD34686296919EF3AAE86FF40032E2D47C3A141B76114519`
- 证据：预览报告（本地未公开证据：`output/jade-v2-1/r5-enterprise-20261122/preview-20261122-r5-enterprise/report.md`）

## 未执行

- Git 提交、正式发布、真实短信、真实支付、真实客户业务写。
- 微信开发者工具扫码复看、Android、iPhone、独立 C。

## 下一步

1. 使用企业版最新前端生成预览并完成需求方真机复看。
2. 对“应收 1000 / 实收 500 / 券 50 / 欠款 450”做真云安全业务探针。
3. 独立 C 复核账务、权限、幂等和客户资料脱敏。
