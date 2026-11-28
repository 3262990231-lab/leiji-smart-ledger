# 磊记磊城新能源 · 微信小程序

> **2026-11-28 当前状态**：唯一目标为`C:\Users\180423\WeChatProjects\miniprogram-9`，AppID`wx18411c8100c8cf95`，云环境`cloud1-d0g54l5o1508c879f`。R7已完成历史功能软退役、12组跨功能回归与会员虚拟支付正式接口代码；五个云函数部署回读`19/19 MATCH`，官方预览`1,213,625B`。真实会员扣款仍待OfferID、AppKey、AppSecret、道具ID、iOS IAP和发货推送配置，当前失败关闭为`PAYMENT_NOT_ENABLED`。以[AGENTS.md](AGENTS.md)和[docs/76-todo.md](docs/76-todo.md)为当前准绳；下文本地骨架说明只作历史参考。

> 历史状态：本文下方结构说明最初写于 2026-09-27 的骨架阶段，不代表当前功能范围；当前已于 2026-11-28 进入企业环境部署阶段。
>
> **当前项目：`C:\Users\180423\WeChatProjects\miniprogram-9`。** 后续开发、预览、部署和验收都在项目 9；`miniprogram-7` 仅作历史与迁移来源。

---

## 这是什么

面向"磊记磊城新能源"公司内部与客户的轻量小程序，三类角色：

| 角色 | 用的人 | 主要用途 |
| --- | --- | --- |
| 客户（用户） | 餐馆等用油客户 | 注册、看补油提醒、看自己的历史记录 |
| 工作人员 | 配送 / 业务员 | 看自己的排班、看自己的任务 |
| 管理员（开发者） | 老板 / 管理员 | 用户管理、数据汇总、后台明细 |

**明确不做**：商品列表、在线支付、在线售油。交易走线下合同与对公转账。
原因见 `docs/20-risk-compliance.md`（油品若属危险化学品，微信禁止该类目接入）。

---

## 怎么打开这个项目

1. 安装**微信开发者工具**（唯一官方运行 / 预览 / 上传环境）。
2. 导入本目录：`C:\Users\180423\WeChatProjects\miniprogram-9`
3. 工具会读取根目录的 `project.config.json`。

> 迁移后的目标 AppID 为 `wx18411c8100c8cf95`，云环境为
> `cloud1-d0g54l5o1508c879f`。旧 AppID `wx0844ba8848cfeec9` 仅保留为迁移来源。
> 如果这不是公司的企业主体账号，开发阶段可以先用自己的号，但**上线前必须换成企业主体**，
> 否则类目、支付、成员名额全都对不上。详见 `docs/20-risk-compliance.md` 的 A2。

---

## 目录结构（现状）

```
miniprogram-9/
  ├─ app.js / app.json / app.wxss   入口：云开发初始化、路由表、全局样式
  ├─ utils/
  │    ├─ config.js                 全局配置（换公司只改这里）
  │    ├─ cloud.js                  云函数调用封装
  │    └─ format.js                 日期/数字格式化
  ├─ pages/
  │    ├─ index/                    入口分流（按角色跳转）
  │    ├─ register/                 用户注册
  │    ├─ user/home/                用户首页：用油提示
  │    ├─ staff/schedule/           工作人员：我的排班
  │    ├─ admin/users/              后台明细：用户列表与汇总
  │    └─ logs/                     官方模板遗留页，未在路由中使用
  ├─ cloudfunctions/
  │    ├─ login/                    登录 / 注册
  │    ├─ oilRecord/                用油记录与补油提醒
  │    ├─ shiftList/                排班（员工看自己的；管理员新增含冲突校验）
  │    └─ userList/                 后台明细（仅管理员）
  ├─ tools/selfcheck.ps1            一键离线自检（11 项，约 10 秒，含两个用例套件）
  ├─ tools/local-test/              内存替身：20 条越权/边界 + 19 条功能 + 16 条页面用例
  ├─ docs/                          项目文档（先看这里）
  ├─ tasks/                         派活用的任务书（消息通道故障时的兜底）
  ├─ AGENTS.md                      给 AI 代理的规则入口
  └─ .gitignore
```

完整的目标目录结构与命名规范见 `docs/10-tech-design.md`。

---

## 文档地图

| 文件 | 内容 |
| --- | --- |
| `docs/00-plan-overview.md` | **总纲，先看这份**：可行性与整体结论 |
| `docs/10-tech-design.md` | 技术方案、数据模型、权限矩阵、云函数清单 |
| `docs/20-risk-compliance.md` | 合规红线、代码安全红线、上线前检查清单 |
| `docs/30-cost-and-roadmap.md` | 预算、AI 工具与 Skill、P0-P6 路线图、3-agent 工作流 |
| `docs/40-agent-workflow.md` | 3 agent 协同工作流：派活模板、汇报格式、审查清单、验证方法 |
| `docs/50-test-cases.md` | 越权与边界测试用例（**只记用例，不含执行结果**） |
| `docs/60-runbook.md` | **操作手册**：从零到跑通，每步点哪里、完成标志是什么 |
| `docs/80-verification.md` | 验证记录：已验证什么（命令+输出）、**未验证什么**、发现的缺陷 |
| `docs/90-lessons-learned.md` | 踩坑日志：现象 / 原因 / 教训（**遇到坑就追加**） |

---

## 当前进度

- [x] 可行性与风险调研（含官方文档核实）
- [x] 技术设计文档（含数据模型与云函数契约）
- [x] 仓库规则入口 `AGENTS.md` + 踩坑日志 `docs/90`
- [x] P1 骨架：目录规范、配置抽离（`utils/config.js`）、云开发初始化
- [x] 越权与边界测试用例（`docs/50`）——30 条中 **26 条已有结果**：10 条静态判定 + **16 条本地 mock 真跑**
      （`PASS=17 / FAIL=0 / DEFECT=3`），剩 4 条需真实环境
- [x] 本地跑批器 `tools/local-test/`（内存替身 + 20 条用例，`node tools/local-test/run-cases.js`）
      + 19 条功能用例（`node tools/local-test/run-features.js`，`FEATURE PASS=19 FAIL=0`）
      + 16 条页面用例（`node tools/local-test/run-pages.js`，`PAGE PASS=16 FAIL=0`）
- [x] 一键自检脚本 `tools/selfcheck.ps1`（5.1 与 7 两个解释器输出一致，FAIL=0）
- [x] 操作手册 `docs/60-runbook.md`（**第 3~9 步待你执行**）
- [~] 上线前检查清单 · 代码安全项：**6 项中 5 项已核验通过**，第 4 项（集合权限档位）待你在控制台设置
- [~] P2 用户侧：注册登录与补油提醒 **代码已写，未在云开发环境部署验证**
- [~] P3 工作人员侧：排班 **代码已写，未验证**
- [~] P4 后台明细与汇总 **代码已写，未验证**
- [ ] P5 测试与审查
- [ ] P6 提审与发布

> ⚠️ 状态说明：`[~]` 表示**代码已在仓库中，但没有在真实云开发环境跑通过**。
> 未经真机与环境验证的功能，一律不算完成。参考 `docs/90-lessons-learned.md` 坑 5。

---

## 给 AI 代理

先读 `AGENTS.md`，再读 `docs/`。不确定的事情写"待确认"，不要猜。
