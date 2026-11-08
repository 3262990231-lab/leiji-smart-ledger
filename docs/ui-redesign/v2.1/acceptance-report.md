# V2.1 逐项验收报告

日期：2026-10-13；执行者：X，本地只读核验及文档作者。结论：当前版本不通过这批问题的验收。未经核验的运行现象不推断为已修复或特定云端原因。

## R00 基线与实际执行

HEAD：e58ac8181d36e56570367cbbc41f4c7bdce3299d。开始时跟踪文件无改动，未跟踪 docs/design-preview、output、tmp 全部保留。[基线](../../../output/jade-v2-1/P00/baseline.json)记录实际工作区，不仅是 Git HEAD。

本次重新执行六套内存替身测试（原始日志在同一目录）：

| 命令尾部：node tools/local-test/jade-v2/… | 通过 | 失败 |
| --- | ---: | ---: |
| run-auth-pages.js | 17 | 0 |
| run-customer-note-pages.js | 17 | 0 |
| run-settings-pages.js | 12 | 0 |
| run-ledger-pages.js | 17 | 0 |
| run-coupon-pages.js | 20 | 0 |
| run-customers.js | 14 | 0 |
| 合计 | 97 | 0 |

这 97 项是旧用例通过，不是新 14 项通过。特别是员工详情“缺操作标识所以禁用”原本被测试接受；V2.1 要替换这一缺口期望，保留越权反例。

本地事件回放：文字触摸结束再触发子按钮详情，实际同地址导航 2 次，目标 1 次；已终止条目长按仍调用 updateStatus 1 次，目标 0 次。[原始回放](../../../output/jade-v2-1/P00/baseline-probes.json)。此为 JS 事件回放，不是微信运行时真实冒泡测量，也没有证明弹窗/震动在设备上的次数。

补充全量：既有run-all共25套742 PASS/0 FAIL，所有子套件退出0，但用例ID覆盖89/90、缺VIS-11，汇总退出1，不能写全量通过。独立旧全局脚本cases40/0/DEFECT1、features25/0、pages201/0、consistency27/0；这些与聚合有重叠，不能相加宣称更多独立通过。[本轮全量日志](../../../output/jade-v2-1/P00/full-baseline.json)。双PowerShell均FAIL0/WARN1；WARN为原有“后端动作未被页面直接调用”，不代替运行验收。

工具副作用已处理：run-all固定写旧X01的两份JSON，本次未预检输出导致覆盖；已从本地Git对象取回与开工SHA完全一致的原件，用apply_patch恢复，非HEAD重置。本次新汇总另存P00，保护文件最终漂移0。[恢复记录](../../../output/jade-v2-1/P00/history-restoration.json)。后续A02增加显式输出目录；此前不得直接重跑覆盖历史。

## R01 十四项追溯

以下源码行号针对上述基线；链接只指文件，实施者需重新核实当前行号。

| ID | 性质及核验发现 | 基线源码依据 | 落地／验收 |
| --- | --- | --- | --- |
| I01 | 确认链路不一致；不能仅据此宣称云端存在多少旧员工。新版列表读成员、启停改岗只写旧 users；详情缺可操作标识；数组 length 模板有已知兼容风险 | [userList](../../../cloudfunctions/userList/index.js) 340–380、1187–1229、1300–1348；[员工详情](../../../pages/admin/staff-detail/staff-detail.js) 5–7、130；[列表](../../../pages/admin/users/users.wxml) 78–84 | B01/A01；N01–N04 |
| I02 | 行为缺口＋新增持续登录；首入口未自动分流，多身份强制选身份，未注册微信走手机号页 | [入口](../../../pages/index/index.js) 33–39、70–110；[登录](../../../pages/account/login/login.js) 138–179 | B01/A01；N05–N13 |
| I03 | 新需求；当前没有受限未绑定浏览状态，直接绕过绑定不安全 | [绑定](../../../pages/account/bind/bind.js) 153；[旧绑定后端](../../../cloudfunctions/agentCode/index.js) 275–336 | B01/A01；N14–N17 |
| I04 | 确认样式差异：左右各 18px、圆角浮卡、阴影 | [月条](../../../pages/finance/summary/summary.wxss) 382–396 | A02；N18–N20 |
| I05 | 新更正业务；当前订单账只读、仅普通手工账可改，不能硬放开旧 update | [账单详情](../../../cloudfunctions/ledgerList/index.js) 705–738；[详情页](../../../pages/finance/ledger-detail/ledger-detail.js) 238、405 | B02/A02；N21–N31 |
| I06 | 已复现 JS 缺陷：终态长按未拦截，组件定时震动也需拦截 | [订单手势](../../../pages/staff/requests/requests.js) 951；[组件](../../../components/tap-feedback/tap-feedback.js) 64–84 | A02；N32–N34 |
| I07 | 确认缺详情核对操作；按有限列表找单；固定升和遗漏券 | [订单详情](../../../pages/staff/requests/detail.wxml) 32、38–45；[金额](../../../pages/staff/requests/detail.js) 112；[核对](../../../pages/finance/confirm/confirm.js) 88 | B02/A02；N35–N37 |
| I08 | 已复现双导航；行与详情按钮各自 navigateTo、无统一锁 | [行与按钮](../../../pages/staff/requests/requests.js) 671、855；[触摸目标判断](../../../components/tap-feedback/tap-feedback.js) 59、128 | A02；N38–N40 |
| I09 | 确认工具装饰码、旧内页及任意处刷新；真实 QR 不得删除 | [客户入口](../../../pages/admin/users/users.wxml) 59；[代理码页](../../../pages/admin/agent-code/agent-code.wxml) 5–33 | A01；N41–N42 |
| I10 | 确认接口用途错误；推荐页全岗位请求仅 sales 的推广码 | [推荐](../../../pages/common/recommend/recommend.js) 59 | A01；N43–N44 |
| I11 | 确认前后端缺陷；统一门店表单，owner 服务端被拒 | [资料](../../../pages/common/profile/profile.wxml) 13–15；[保存](../../../cloudfunctions/authAccount/index.js) 779–830 | B01/A01；N45–N47 |
| I12 | 新公开配置；旧接口仅电话。用户已提供 zzj5635@163.com | [联系我们](../../../pages/common/contact/contact.js)；[设置后端](../../../cloudfunctions/tenantSettings/index.js) | B01/A01；N48 |
| I13 | 确认将 tenantId 当显示名；不能用前端硬编码掩盖 | [设置入口](../../../pages/common/mine/mine.js) 86–91；[上下文](../../../cloudfunctions/authAccount/index.js) 452 | B01/A01；N49–N50 |
| I14 | 验收条件缺口；离线夹具不等于可登录手机账号 | [已有夹具目录](../../../tools/local-test/jade-v2/fixtures/accounts.json)；[本轮数据方案](test-data-plan.md) | B01 提供种子工具、B02补账单夹具、X01；N51–N55 |

## R02 证据等级与不能宣称的事项

| 层 | 本次结果 |
| --- | --- |
| 源码静态／六套本地替身 | 实际核验，97/0；两项失败事件回放已留证 |
| 微信编译、模拟器真实点击 | 未执行 |
| 真云业务、云端数据人数／部署一致性 | 未执行；本次云写 0，不能猜员工空列表的线上根因 |
| C 独立审查 | 未开展；旧 X02-C2 不覆盖本轮新增契约 |
| Android／iPhone | 均未执行；未采集设备信息 |
| 生产修复／部署／发布 | 本 P00 未实施、未部署、未发布 |

## R03 复验原则

在新接口实现后按 [数值用例](numeric-acceptance.md)重新执行。任何旧 PASS 不能替代新增失败路径。N58 全矩阵要求继续跑旧六套及全量回归；原断言确被新需求替代时，在作者报告记录原 ID、新 ID、为何改变、保留的安全反例，不删套件或降低权限断言。所有真实账号和环境须先核定；无账号记 BLOCKED，不伪造角色。
