# 磊记项目 9 · 当前入口

> 这是新接手代理的一页式入口。实时待办仍以 [docs/76-todo.md](docs/76-todo.md) 为唯一准绳；本文件只提供当前快照，不另建活待办。
>
> **当前实际项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。** 其他目录（尤其 `miniprogram-7`）只作历史、迁移来源或证据对照，不再作为当前开发与部署目标。

## 项目

- 目录：`C:\Users\180423\WeChatProjects\miniprogram-9`
- 分支：`codex/migration-appid-20261108`
- AppID：`wx18411c8100c8cf95`
- 云环境：`cloud1-d0g54l5o1508c879f`
- 技术栈：微信小程序原生 + 微信云开发

## 当前轮次

- 轮次：R7 历史功能退役、12组并发/边界回归与会员虚拟支付
- 任务书：[tasks/r7-history-retirement-membership-payment-20261128.md](tasks/r7-history-retirement-membership-payment-20261128.md)
- 状态：历史功能软退役、正式虚拟支付代码、测试、五函数部署回读和官方预览已完成；真实扣款/IAP/推送/真机仍`NOT_RUN`
- 部署：`paymentService`、`paymentCallback`、`serviceList`、`shiftList`、`ledgerList`均`Active/Nodejs16.13/timeout=3`，回读`19/19 MATCH`
- 预览：[最新二维码](output/jade-v2-1/r7-membership-payment-20261128/preview-r7-20261128/preview.jpg)，包`1,213,625B`
- 报告：[R7 实施与证据](output/jade-v2-1/r7-membership-payment-20261128/report.md)｜[部署回读](output/jade-v2-1/r7-membership-payment-20261128/deploy-r7-20261128/readback-comparison.json)

## 必读

1. [AGENTS.md](AGENTS.md)
2. [docs/76-todo.md](docs/76-todo.md)
3. [docs/10-tech-design.md](docs/10-tech-design.md)
4. [docs/ui-redesign/error-history.md](docs/ui-redesign/error-history.md)
5. [HISTORY.md](HISTORY.md)

## 最近已确认的业务口径

- 客户按 `tenant_id + _openid` 归并；参考油价写回兼容客户行。
- 当前欠款按同 openid 欠款合计减结清合计；历史订单原始欠款不回写。
- 账单更正立即生效并留痕；用途只改业务标签，不改订单/客户/source_type 关联。
- 余量用最近 5 个有效完成订单估算；第 5 单后第 14 天才开放微信提醒设置。
- 夜间模式维持单一开关：关闭为浅色、打开为深色；“跟随系统”三态方案已按需求方决定撤回。
- 代理码只用于识别和分享，不进入代理名称；切换使用身份后，顶部品牌和各业务页仍只显示真实名称或安全占位。
- 品牌统一为“磊记”，区域代理仍为“磊城”；可发布源码与现行文档不再使用旧品牌名。
- 客户列表行灰框向右延伸`12px`，右侧保留约`6px`；批量选择视觉框`60×60px`、热区`72×80px`、行高`80px`。
- 内部`tenantId`（如`vxggq5-c72973`）与6位公开代理码均禁止作为代理名称进入前端；“我的代金券”卡片说明小字已删除。
- 老板分享默认携带公开代理码；接收方仍需主动确认绑定。

## 当前真实证据边界

- 本地测试通过不等于云函数已部署。
- 云函数部署必须以下载回读 SHA256/字节 MATCH 为准。
- 预览二维码通过不等于真机通过。
- Android、iPhone、独立 C 审查和正式发布分别记录；未执行即 `NOT_RUN`。

## 下一步

- 在微信公众平台开通虚拟支付，创建并发布两个会员道具，配置发货推送和iOS IAP；AppSecret/AppKey只写入`paymentService`、`paymentCallback`云函数环境变量，禁止写入代码或聊天。
- 完成一笔测试环境小额真单：支付→发货推送/查单→会员生效→额度变化→对账；随后补Android/iPhone真机证据。
- 提供并配置已审核的 `OIL_REMINDER_TEMPLATE_ID` 到 `oilRecord` 与 `oilReminder`，再做真实订阅消息发送验证。
- 扫码完成 Android/iPhone 真机业务复测，重点检查切换使用身份后的代理名称、单一夜间开关、客户列表贴边、三胶囊、资料折叠、账单图片与五次订单提醒。
- 独立 C、Git 提交和正式发布仍分别待授权，均 `NOT_RUN`。
