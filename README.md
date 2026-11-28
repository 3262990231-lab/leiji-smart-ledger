# 磊记 Smart Ledger

> **Leiji Smart Ledger · 五岗位经营台账微信小程序**

面向新能源油品代理与配送业务的微信小程序，围绕客户、订单、账单、券、油量提醒和经营权限，提供从客户申报到财务留痕的一体化台账能力。

仓库：<https://github.com/3262990231-lab/leiji-smart-ledger>

---

## 项目定位

“磊记”是固定品牌，“磊城”是可替换的区域代理名称。项目采用微信小程序原生技术栈与微信云开发，目标是让客户、业务员、技术人员、财务和老板在同一套租户隔离的数据边界内协作。

| 岗位 | 主要能力 |
| --- | --- |
| 客户 | 注册绑定、提交补油申报、查看进度/账单/电子券、订阅油量提醒 |
| 技术人员 | 查看和推进本人权限范围内的订单 |
| 业务员 | 客户归属、专属推广码和客户跟进 |
| 财务 | 账单、导出、订单查看与经授权的账务动作 |
| 老板/管理员 | 成员管理、经营配置、订单、统计和账务复核 |

项目不做油品在线交易。唯一支付域是会员虚拟商品；真实扣款必须由服务端查单或微信发货推送确认，前端支付成功不能直接授予权益。

---

## 核心能力

- 五岗位经营体系与租户隔离
- 微信登录、账号恢复、身份切换和成员撤权
- 客户申报、订单状态机、完成记账与原子作废冲账
- 电子券/纸券、券状态事件和券附属账
- 财务账单、账本更正、审计 revision 与统计失效
- Excel 财务报表导出、日期区间、图片附件和原生图表
- 客户欠款、结清回款与油量提醒
- 09:00—09:50 分页续跑的 at-most-once 订阅提醒
- 会员虚拟支付接口，未配置时固定失败关闭
- 本地回归、双 PowerShell 自检和云函数部署回读工具链

### R8 订单账务完整性

2026-11-28 的 R8 增量已完成本地实现与验证：

- 新 V2 禁止 `accepted → done`，完成必须走 `completeV2`
- 所有 `done → terminated` 路径返回 `CORRECTION_REQUIRED`
- 完成单作废只允许 `oilRecord.voidCompletedV2`
- 订单、主账单、券附属账、电子券和审计记录在同一事务内冲账
- `createV2 / updateStatus / completeV2 / voidCompletedV2` 事务内复核幂等键
- 提醒采用先领取后发送、单实例租约、100 条游标分页和 15 秒软截止

当前 R8 状态：

| 检查项 | 状态 |
| --- | --- |
| R8 四套专项 | `37 PASS / 0 FAIL` |
| 12×12 业务正常流 | `180 PASS / 0 BUG` |
| R7 回归 | `12/12` |
| PowerShell 5.1 selfcheck | `FAIL=0 / WARN=2` |
| PowerShell 7 selfcheck | `FAIL=0 / WARN=2` |
| 云函数部署与回读 MATCH | 未执行 |
| 真实 CloudBase MVCC/定时器/订阅 | 未执行 |
| Android / iPhone 真机 | 未执行 |
| 独立 C 审查 | 未执行 |

> 本地测试通过不等于生产上线、云部署或真机验收通过。

---

## 技术栈

- 微信小程序原生 `WXML / WXSS / JavaScript`
- 微信云开发 CloudBase
- 云函数独立打包与服务端鉴权
- 内存数据库/页面替身本地回归
- ExcelJS 财务报表导出
- 多租户、版本 CAS、幂等键和事务内复核

---

## 目录结构

```text
miniprogram-9/
├─ app.js / app.json / app.wxss
├─ pages/                     客户、员工、财务、老板及账号页面
├─ components/                登录、对话框、导航、提醒等组件
├─ cloudfunctions/            云函数与独立服务端依赖
├─ utils/                     云调用、会话、配置、格式化和主题
├─ tools/local-test/          本地回归与页面替身
├─ tools/selfcheck.ps1        离线静态与测试门禁
├─ docs/                      技术、风险、验证和交接文档
├─ tasks/                     分轮任务书
└─ AGENTS.md                  代理执行规则
```

---

## 本地开发

1. 安装微信开发者工具。
2. 导入项目目录：

   `C:\Users\180423\WeChatProjects\miniprogram-9`

3. 当前开发者工具项目名：`leicheng-ledger-migration`
4. AppID：`wx18411c8100c8cf95`
5. 云环境：`cloud1-d0g54l5o1508c879f`

密钥、AppSecret、支付密钥和订阅模板 ID 只通过云函数环境变量配置，不进入小程序前端和 Git。

---

## 验证命令

```powershell
node tools/local-test/jade-v2-1/run-r8-regression.js
node tools/local-test/jade-v2-1/run-normal-flow-12.js
node tools/local-test/jade-v2-1/run-r7-regression.js
node tools/local-test/run-cases.js
node tools/local-test/run-features.js
node tools/local-test/run-pages.js
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
pwsh.exe -NoProfile -File tools\selfcheck.ps1
```

---

## 当前边界

- 开发目标只认本仓库 `miniprogram-9`；历史项目 `miniprogram-7` 仅作迁移来源。
- 云函数部署后必须重新下载并比对文件大小和 SHA256，`success=true` 不能代替回读 MATCH。
- 真实短信、真实支付、生产数据迁移、微信编译、模拟器和双端真机均需独立授权与证据。
- 未配置真实会员支付参数时，服务端固定返回 `PAYMENT_NOT_ENABLED`。

---

## 文档入口

- [项目总纲](docs/00-plan-overview.md)
- [技术设计](docs/10-tech-design.md)
- [风险与合规](docs/20-risk-compliance.md)
- [测试用例](docs/50-test-cases.md)
- [验证记录](docs/80-verification.md)
- [大任务完成史](docs/history/README.md)
- [项目时间线](HISTORY.md)
- [大补丁索引](patches/README.md)
- [唯一实时待办](docs/76-todo.md)
- [R8 任务书](tasks/r8-order-ledger-reminder-integrity-20261128.md)
- [代理执行规则](AGENTS.md)

---

## 交付约定

- 默认分支：`codex/migration-appid-20261108`
- 每次用户请求的改动完成并通过相应本地门槛后，默认提交并推送到 `origin`。
- 推送后必须核验本地 HEAD 与远端分支一致。
- Git/GitHub 上传不等于云函数部署、预览、发布、真机或真实支付/短信验证。
