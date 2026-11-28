# 账号入口修复与交接 · AE-20261029

规格版本：`AE-20261029-v1`。需求方已确认用户名密码普通注册、三种新用户统一必填用户名密码与资料、改密与手机号换绑。本轮执行当前计划的 **X00 契约/任务书交付**；产品尚未实施。

实时状态仅见 [docs/76-todo.md](../../docs/76-todo.md)。本目录保存规格及包定义，不另建活待办。当前准确权限见 [file-ownership.json](file-ownership.json)，历史 audit-fix 锁不继承。

## 文档入口

- [完整计划与现状](implementation-plan.md)
- [冻结接口与数据兼容契约](api-contracts.md)
- [验收矩阵](acceptance.md) / [机器用例清单](acceptance-cases.json)
- [分包清单](task-manifest.json) / [准确写集](file-ownership.json)
- [给独立 A/B 对话的启动提示词](start-prompts.md)
- [配置及部署交接](configuration-handoff.md)
- [开源与官方资料简报](research/reference-brief.md)
- X00 实际交付报告（本地未公开证据：`output/account-entry-20261029/X/X00/report.md`）

## 顺序与责任

`X00 → B01 → A01 → B02 → A02 → X01`，本轮采用串行，避免共享文件冲突。

| 包 | 对应任务书 | 角色 | 目标 |
| --- | --- | --- | --- |
| X00 | [X00.md](X00.md) | X | 规格、接口、准确写集、基线、验收、交接 |
| B01 | [B01.md](B01.md) | B | 身份切换与续登录来源一致 |
| A01 | [A01.md](A01.md) | A | 身份恢复接线、键盘浮层和返回栏 |
| B02 | [B02.md](B02.md) | B | 用户名注册、注册完成闸门、账号级密码、改密换绑 |
| A02 | [A02.md](A02.md) | A | 注册入口、统一注册页、登录及账号安全 |
| X01 | [X01.md](X01.md) | X | 当前联合候选复验和实际部署/真机交接 |

每个实现包第一次交接只允许核对、拟定复现和交回 receipt。X 接收并登记准确实施锁后才写产品；不得把本轮 X00 的规范验收或旧包放行当作新产品写权。B01 已在 `LOCAL_BACKEND_MOCK` 层接收并关锁；A01 已在 `L_FRONTEND_MOCK_WITH_PARTIAL_BROWSER` 层接收并关锁；B02 已在 `L_BACKEND_MOCK_WITH_SELFCHECK` 层接收并关锁；A02-R1 已在 `L_FRONTEND_MOCK_WITH_BROWSER_P` 层由 X 接收并关锁，`AE-A02-XR01` 与 `AE-A02-XR02` 均已本地关闭。当前 `activeLocks=[]`，A02 首轮 receipt/implementation、R1、X handoff/start/review 及上游 A01/B01/B02 证据冻结。`USER_PREVIEW_CONFIRMATION=PENDING_USER`，W/Android/iPhone/真实云/部署回读/独立 C 均未验；详见 X接收报告（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/report.md`） 与 acceptance（本地未公开证据：`output/account-entry-20261029/X/A02-review-r1-20261102/acceptance.json`）。X01 和其他下一包不得自动启动。

## 本轮覆盖关系

本轮用户确认替换 R4「不设独立注册入口」「新账号无需用户名密码」两点，保留可信来源、资格后端校验、联系手机与认证手机分离、R3 有效上下文自动进入和 CLOCK。

旧 C01 保持 `STOPPED_BY_USER_NOT_ACCEPTED`。按本次用户确认的六包顺序，不自动重开旧 C、不另派新 C；各包只能报告作者自测/X 复验，独立 C 仍未执行。旧 R4/C 签名不覆盖本增量，也不能因此伪称本增量已审。

000 与第三号不重置；新能源仅保留后续重置需求。无云账号写入、真实短信、配置提交、部署、上传预览、Git 提交或对外发消息的本轮执行授权。
