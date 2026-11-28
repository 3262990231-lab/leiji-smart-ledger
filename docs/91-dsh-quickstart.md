# DSH（DeepSeek Harness）快速上手 · 本机实测版

> 建立：2026-09-28（**X**）。**这是"评估用"文档，不是磊记项目的规范** ——
> 项目规范仍然只看 `docs/10-tech-design.md`；本文只回答"这东西怎么用、能不能信"。
> 本机现状（2026-09-28 14:2x 实测）：
>
> | | 官方 | 社区桌面版 |
> | --- | --- | --- |
> | 是什么 | `@deepseek-ai/dsh@0.1.7-rc.2`（npm 全局） | `Deepseek Harness Desktop 0.18.0`（Tauri 外壳，第三方） |
> | 装在哪 | `C:\Users\180423\AppData\Roaming\npm` | `C:\Users\180423\AppData\Local\Deepseek Harness Desktop` |
> | 怎么起 | 终端敲 `dsh web` | 开始菜单里的图标 |
> | 签名 | npm 包（MIT，官方组织） | **四个 exe 全部无数字签名** |

---

## 0. 两个入口，一次只开一个

| 入口 | 起法 | 地址 |
| --- | --- | --- |
| **网页版（官方）** | 终端 `dsh web`（加 `--no-open` 不自动开浏览器） | `http://127.0.0.1:3080/?token=<每次启动都不同>`，token 在命令输出那行里 |
| **桌面版（社区）** | 开始菜单 / 桌面图标 | 自己开的窗口 |

> 两者**共用同一个 `DSH_HOME`（`C:\Users\180423\.dsh`）**：配置、会话、key、插件是同一套。
> 同时开两个没有意义，还容易互相抢工作区。

---

## 1. 第一次进去只做两件事

1. **Settings → Models** → 填 **DeepSeek API key**（`platform.deepseek.com` 申请）。
   key 存在 `C:\Users\180423\.dsh\.credentials.yaml`，页面之后只回显打码引用（2026-09-28 实测：**目前该文件里还没有 key**）。
2. **Choose workspace** → 选工作目录并选中。
   ⚠️ **不选工作区，输入框是灰的** —— 这是最常见的"卡住"。

> ⚠️ 桌面版的默认工作区在 **`C:\Users\180423\OneDrive\文件\deepseek-harness\default-workspace`**（**在 OneDrive 里**，
> 会同步上云）。**建议改成不落 OneDrive 的本地目录再开工。**

---

## 2. 基本玩法

- 直接说任务就行：它能读/改文件、跑命令、派子 agent、维护待办清单。
- 要动你机器的事（写文件、执行命令、装插件）**会先弹审批**，看清楚再点。
- **会话倒带**：装了 Rewind 插件后，倒带会**把工作区文件一起回滚**（等于内置回滚点）。
- **右侧栏**（Better Sidebar）：文件树 / 编辑器 / 终端 / git / 浏览器 —— 这就是"像 Codex 的那种可视化"。

---

## 3. 拿它干磊记这个项目时，四条硬规矩

1. **先只读**。第一个任务就让它做 `docs/76` 里的 **B-15 独立审查**（B-8 界面 + B-11 底部条）：
   要求"只给结论和证据、一个文件都不许改"。这既是最安全的试跑，也正好补上"写的人不能自审"那笔欠账。
2. **git 只能有一个写入者**。要它写代码，就明确"这段时间只有它在写"，别和 Codex 那条线同时改同一个文件。
3. **动它之前先确认工作区干净**：`git status`（现在干净、26 个回滚点，出了事能回滚）。
4. **汇报只认「命令 + 输出」** —— 不接受"我觉得没问题"，也不接受"应该可以"。

---

## 4. 安全结论（本机体检，2026-09-28）

已验证的**事实**：

| 检查 | 结果 |
| --- | --- |
| 数字签名 | ❌ `deepseek-harness-desktop.exe` / `uninstall.exe` / `resources\node_modules\ssh2\util\pagent.exe` **全部 NotSigned** |
| 开机自启 / 计划任务 / 服务 | ✅ 都没有（干净） |
| Defender 扫安装目录（CustomScan） | ✅ 无命中（但见下） |
| 它自己拉依赖 | ⚠️ 会在 `%APPDATA%\dsh-tauri\dependencies` 里用 pnpm/npm 拉 dsh 运行时 |
| 匿名标识 | ⚠️ 会生成 `~/.dsh/.anonymous-user-id` |
| 默认工作区 | ⚠️ 落在 **OneDrive** 里 |
| 凭据文件 ACL | ⚠️ `.credentials.yaml` 目前无 key；一旦存了，`CodexSandboxUsers` 组可读 |
| 本机 Defender | ❌ **实时保护 = False、行为监控 = False**（防篡改 = True，脚本改不动，得在 Windows 安全中心手动开） |

**我没做的**（不要当成已验）：没读它的二进制、没做代码审计、没做流量抓包、没做沙箱行为隔离。
所以我给的是"验过的事实"，**不是"我担保它安全"**。

一句话结论：**官方那条（npm + Web UI）可以放心用；社区桌面壳"来源可查、未签名、权限不可控"，只能算风险可控 ——
所以别把主仓库的写权限交进去，插件市场里只装你认识的。**

---

## 5. 卸载 / 清理

| 卸谁 | 怎么卸 |
| --- | --- |
| 社区桌面版 | `C:\Users\180423\AppData\Local\Deepseek Harness Desktop\uninstall.exe` |
| 官方 CLI | `npm uninstall -g @deepseek-ai/dsh` |
| 数据（两边共用） | `C:\Users\180423\.dsh`（**里面可能有你的 API key**，删前想清楚） |

---

## 变更记录

- 2026-09-28 建立（X）：赶在"要不要把线搬过去"这个决定之前，把本机实测的用法与安全结论落成文件。
