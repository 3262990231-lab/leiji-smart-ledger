# V2.1 R2 现状复验与问题映射

## R2-E01 结论与取证范围

这批问题尚未通过验收。本轮为 X 的只读代码复验与规格落盘；没有生产修复、云部署、真实数据写入或新 C 审。基线及保护面见 [baseline.json](../../../../output/jade-v2-1/R2/X/baseline.json)。保留既有 `app.js`、`utils/session-state.js`、`run-auth-pages.js` 的未提交启动修复及 docs/76、77、80 已有记录。

三组现有测试再次通过：登录页面 18、账号管理页面 26、交互事件 8，合计 52 PASS / 0 FAIL。它们没有覆盖以下反例，不能推导实际可用。原始 stdout/stderr 和命令见 [测试记录](../../../../output/jade-v2-1/R2/X/baseline-test-results.json)。

## R2-E02 补充回放

使用真实 JS 模块、原测试内存替身和内存随机凭证；不调用真实云。脚本退出 0 只表示采集完成，四个 `acceptanceMet:false` 才是业务判定。

| 探针 | 实际结果 | 预期 | 证据边界 |
| --- | --- | --- | --- |
| R2-P01 冷启动恢复失败先于入口打开 | NETWORK_ERROR；入口 errorMessage 为空；恢复调用1次；未导航 | 错误在入口可见且可重试，不退成普通未登录状态 | 新进程清内存、保留恢复键的离线回放 |
| R2-P02 enableDeviceResume 失败 | 没有恢复材料，仍导航1次；提示仅写在离开的登录页 | 留在可见页提示、重试，不声称保持登录成功 | 离线网络故障注入 |
| R2-P03 context 过期且有恢复材料 | 恢复调用0；跳 `/pages/account/login/login?reason=expired` | 同身份自动续期；不要求用户重新点击 | 真实 mine.loadContext＋云替身 |
| R2-P04 无标记子节点到达父触摸处理器 | 触发 activate 和 dbltap；按钮有 data 标记但没有 catchtouch 边界 | 行内操作不触发行导航 | 仅证明父处理器漏洞；不冒充微信实际事件重定向或接单点击证据 |

[探针源码](../../../../output/jade-v2-1/R2/X/probes.cjs)；[完整结果](../../../../output/jade-v2-1/R2/X/probe-results.json)。测试节点不得人为增加 WXML 中不存在的标记以制造通过。

## R2-E03 用户问题逐项归档

| ID | 用户问题/已确认解释 | 源码依据（基线时） | 判定与补丁 | 用例/负责人 |
| --- | --- | --- | --- | --- |
| R2-I01 | 员工行按下高亮、判定范围不贴 UI，不是换复选框 | pages/admin/users/users.wxml、users.wxss；components/tap-feedback 的内部反馈层与 host 布局 | 有边界错位风险，真实像素未量测；同容器整改 | N01/02；A |
| R2-I02 | 正常员工详情选项点不开，无待同步提示 | pages/admin/staff-detail 四件套；userList/lib/employee-query.js 能力来源 | JS 方法能在替身触发不代表屏幕可点；根因待 W/D 跟踪，不直接归咎数据 | N03—06；A，B仅提供只读排查 |
| R2-I03 | 工具和个人设置混乱 | users 工具缺发券/账本；mine 含单位/设置；security 重复退出 | 与确定菜单不符，按 R2-UI-02 重排接线 | N07—09；A |
| R2-I04 | 登录时不时失效 | session-state restoreLogin/completeLogin；cloud.call 无统一续期；mine/settings 过期跳登录 | P01—03 已离线复现；普通恢复还经过 switchIdentity 推全局版本 | N14—25；B/A，C先审契约 |
| R2-I05 | 入口改为登录 / 注册 | index.wxml 分离入口；login 标题/旧说明 | 文案和入口不一致；方法页仍明确区分登录与注册 | N10；A |
| R2-I06 | 优化部分 UI | 本批员工、菜单、入口、金额图 | 仅本批几何、层级、反馈与空/失败态；不能改配色/字号/整站 | N01/02/07/10/29；A |
| R2-I07 | 自动登录没有工作 | app 启动结果未共享消费；onShow 无续期；P01/P03 | 启动/前台/请求共用恢复状态机 | N14—25；A/B |
| R2-I08 | 点接单进入详情 | requests.wxml 按钮只 catchtap；tap-feedback 只读 target；弹窗锁时序 | P04 证明风险，实际接单重现须 W/D；边界隔离+操作锁 | N11—13/30；A |
| R2-I09 | 金额图初始最左 | ledger-stats.installBarRows 靠最后已发生桶/月窗口右端；scrolltoupper直接追加 | 首次靠左并加用户主动加载闸门；不改期间 | N26—28；A |

上表 Nxx 均指 [R2 数值验收](numeric-acceptance.md)，不是旧 V21-Nxx。准确可改文件以 [R2 文件所有权](../../../../tasks/jade-v2-1/r2/file-ownership.json) 为准，列为依据不自动授予写权。

## R2-E04 本轮不宣称的结果

- 未测真实微信事件、遮罩遮挡、员工能力实际返回及员工修改云请求；不承诺修菜单后员工问题自然消失。
- 未重新核实历史 X01 的环境密钥、175 条测试种子或云版本；历史部署记录不是本轮云端复验。
- 现有离线通过数与本轮 R2-N 用例必须分别列出。未来至少新增前端、认证后端两个 R2 专项；原测试不能删除/降级以凑全绿。
- 本轮没有新截图、四宽像素量测、Android、iPhone、独立安全或实现审查；不得标为通过。
- 已有 PDF、预览未在本轮重出；它们不覆盖本 R2 菜单/认证/金额图初始位置规范。旧证据原件不修改。
