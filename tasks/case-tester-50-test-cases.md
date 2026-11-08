# 任务书 · 测试 agent · docs/50-test-cases.md

> 派发时间：2026-09-27
> 派发原因：`spawn_agent` 与 `followup_task` 的消息载荷在本环境**实测无法送达**（子 agent 两次回报"没收到任务书"）。
> 应对：任务书落文件，派活只发一句"读这个文件"。

---

【角色】测试 agent。只跑验证、只写证据；本任务允许你写**唯一一个**文件（见【产出文件】）。

【目标】产出一份**可执行但尚未执行**的"越权与边界测试用例清单"文档。

【产出文件】
`C:\Users\180423\WeChatProjects\miniprogram-7\docs\50-test-cases.md`

【输入资料】（全部先读；用例必须贴合真实实现，不许凭空写）

- `C:\Users\180423\WeChatProjects\miniprogram-7\docs\10-tech-design.md`
- `C:\Users\180423\WeChatProjects\miniprogram-7\docs\80-verification.md`
- `C:\Users\180423\WeChatProjects\miniprogram-7\cloudfunctions\login\index.js`
- `C:\Users\180423\WeChatProjects\miniprogram-7\cloudfunctions\oilRecord\index.js`
- `C:\Users\180423\WeChatProjects\miniprogram-7\cloudfunctions\shiftList\index.js`
- `C:\Users\180423\WeChatProjects\miniprogram-7\cloudfunctions\userList\index.js`
- `C:\Users\180423\WeChatProjects\miniprogram-7\pages\admin\users\users.js`
- `C:\Users\180423\WeChatProjects\miniprogram-7\pages\user\home\home.js`

【硬约束】

必须含四组用例，每条用例 8 个字段：`ID / 用例名 / 角色 / 前置条件 / 执行步骤 / 预期结果 / 判定标准 / 结果`。

- **A 组 · 越权**：普通用户直接调管理动作（`userList` 的 `list`/`summary`/`setActive`；`shiftList` 的 `all`/`add`）；伪造 openid 或 targetOpenid 去读别人的用油记录；未注册用户调用需要身份的动作；前端隐藏按钮但直接调云函数；前端改本地角色标记试图进后台；枚举 openid 拉全量名单。
- **B 组 · 边界**：空数据；超长输入（姓名 / 地址 / 备注 / 数量）；重复提交注册；数量为 0、负数、非数字；排班时间重叠；跨天班次；同一人同一天两个班；未注册状态访问首页；云函数报错时页面是否白屏。
- **C 组 · 数据权限与安全**：三个集合的权限档位是否为"仅管理端可读写"；软删除是否生效（列表与汇总都不再统计）；日志里是否打印 openid / 手机号；前端代码里是否有密钥；云函数返回是否泄露了不该给的字段。
- **D 组 · 已知缺口回归**：`shiftList` 的 `all`/`add` 目前无任何页面调用（排班不闭环）；`userList` 硬编码了 `'staff'`/`'user'` 字符串而非 `ROLE` 常量；管理员白名单在 `login`/`shiftList`/`userList` 各有一份副本。各写一条。

执行步骤要具体到这种程度：

> 云开发控制台 → 云函数 → `userList` → 云端测试，入参 `{"action":"list"}`，观察返回是否被拒绝。

或：

> 真机打开 `pages/user/home`，连点两次"提交补油记录"，观察是否产生两条重复记录。

文档开头必须写明：本文只记录**用例**，不含执行结果；执行结果写入 `docs/80-verification.md`。
文末附「变更记录」一节。

【禁止事项】

1. 不许改上面列出的任何输入文件，也不许改仓库里其他文件。
2. 不许编造执行结果 —— 所有"结果"一律写「未执行」。
3. 不许联网。
4. 不许写"应该能通过""预计正常"这类话。

【完成标准】

1. `docs/50-test-cases.md` 真实存在；
2. 含 A / B / C / D 四节；
3. 每条用例 8 个字段齐全；
4. 全文"结果"列均为「未执行」；
5. 文末有「变更记录」。

【汇报格式】严格四行，不要长篇解释：

```
做了什么：
产出文件：<绝对路径>（字节数）
待确认：
下一步：
```

写完必须自己跑一次以下命令确认文件真实存在：

```
Get-Item C:\Users\180423\WeChatProjects\miniprogram-7\docs\50-test-cases.md | Select-Object FullName, Length
```

写入失败就直说失败原因，**不要声称已完成**。
