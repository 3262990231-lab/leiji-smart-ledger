# R3 第一阶段核验报告

> 下文E01—05是X01首次本地核验快照，保留证据时间边界，不代表当前仍无调试连接。后续[2026-10-19真实运行](../../../../output/jade-v2-1/R3/X/entry-check-20261019/report.md)已确认两集合由用户补齐，并定位前端期限零容差误拒；候选修复见[CLK](auth-clock-contract.md)。新结果不倒填旧快照，手机进入仍未验收，实时状态仅76。

## E01 裁定

**本地取证完成，当前真实云根因未重验，最小修复及手机进入出口未通过。** 需求方确认最新预览仍失败，且“仅本次进入”仍报错或无反应；不能沿用R2“部署完成”关闭问题。

本轮只修改X规范/证据/Skill入口；未改生产源码、未发真实认证调用、未建集合、未部署。全部实际检查见[X报告](../../../../output/jade-v2-1/R3/X/report.md)及原始日志。

## E02 固定基线

- HEAD：`e0d801b72b6178b741bbb2345d4829c5730fbf8d`；开工dirty为68条状态记录，不能checkout覆盖。
- 本地配置AppID：`wx0844ba8848cfeec9`；环境：`cloud1-d0gguty1261ae2317`。这是配置事实，企业主体及最终环境仍未核实。
- 历史预览图片：2026-10-17的preview2.jpg，45819B，SHA256 `a0759a201e014b49ef098f0638e6b554dc40d882926ee079e04561ab0ecb8514`。只证明文件存在，不证明手机正运行该包。
- [基线清单](../../../../output/jade-v2-1/R3/X/baseline.json)：866个现有文件指纹；生成/历史output、tmp、node_modules不纳入全量源码清单，原R2契约和任务仍保护。Git枚举遇tmp内3个Python目录权限警告，已明示，未声称完整读取这些目录。
- 未发现本机9420调试端口监听；当前无云开发连接器。未自动打开IDE，因为App启动可能发起恢复/撤销写请求，不把启动当成纯只读。

## E03 已证实的代码行为

| 问题 | 当前证据 | 裁定 |
| --- | --- | --- |
| 登录后卡在保持登录提示 | session-state的completeLogin→activatePersistentLogin；失败恢复pendingLogin，ensureContext提前返回无url；login页只在deviceResumeEnabled且url存在时跳转 | 符合旧规范，但不符合R3新目标；不是已经修好的自动进入 |
| 仅本次进入也失败 | enterShortSession仍需ensureContext→refreshContext；成功与失败分别做本地控制回放 | 不能仅删按钮或强制跳页；真实后端错误尚须关联 |
| auth_throttle依赖 | context-refresh读取并事务写入该集合；resume也用其限流 | 依赖确定，集合当前状态未知 |
| 短信登录 | smsSender=null；purpose只有register/recover/bind，无phoneCodeLogin | 未实现真实短信验证码登录 |
| 登录UI | 独立页面巨大标题＋微信/重试/仅本次进入块＋手机号密码块 | 按R3替换为浮层；不提前修改生产 |
| staff/sales个人入口 | 两岗位共用记录页，未找到通向common/mine的实际入口 | 需A-ENTRY补入口并逐角色实点 |

准确源码路径、行号、12份输入SHA和11个集合的引用见[源码取证](../../../../output/jade-v2-1/R3/X/source-inventory.json)。11集合是本轮认证链最小清单，不冒充全项目集合总数。

## E04 新要求反例与证据分层

[本地回放](../../../../output/jade-v2-1/R3/X/probes.json)直接加载当前session-state/cloud模块，以内存wx替身运行：

- R3-X-P01：enable合成失败而refresh可成功时，未点击不会调用refresh，url为空；`acceptanceMet=false`。
- R3-X-P02：主动仅本次进入且refresh合成成功，有正确路由；阳性对照通过。
- R3-X-P03：refresh合成失败时仅本次进入继续失败；控制对照通过。

这三项证明前端路径，不证明手机的具体云错误。脚本退出0表示取证/对照成功，不表示R3要求全绿。既有套件的原目标通过，也不覆盖新短信、浮层和新自动进入目标。

历史排查摘要记载补齐account_device_grants、回读authAccount 8/8后，还发现auth_throttle/auth_challenges缺失。该摘要不是本轮实时探针；两者必须按[云核验单](cloud-checklist.md)复核，未核实不得据此直接建库或定为当前唯一根因。

## E05 下一出口

优先恢复只读采证通道并关联一次实际失败；如果证实仅为环境缺项，提交准确环境、集合、权限和可恢复处置清单，取得相应授权后修。若为代码/范围问题，X给A/B定向任务及文件锁；新认证语义须C-S。入口手机链通过后再进入阶段2。需要的测试账号由用户授权，不增加角色后门。
