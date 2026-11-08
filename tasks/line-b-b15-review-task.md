# 任务书 · B-15 独立审查（B-8 工作台/适老化 + B-11 底部导航）

> 派发时间：2026-09-28　派发人：线 B（开发线）
> 背景：`docs/40` 要求「写的人不参与审查自己的产出」。本任务派过两次都空转（子 agent 收不到载荷）。
> 这是第三次派发，改走「任务书落文件 + 只发一句读文件」的通道。若你读到了本文件，说明你的任务书送达了。

---

## 一、你是谁、不许做什么

你是**独立审查 agent**：只读代码 + 只写一份报告文件。

- 除报告文件外，**任何文件都不许创建、修改、删除**。
- 不许联网。不许臆测——不确定的写【存疑】并说明缺什么证据。
- 所有否定性结论（"没有""缺失""不存在"）必须附上你实际执行的命令与输出。

## 二、目标

独立审查两批已完成的产出：

1. **B-8 界面适老化 + 工作台**（`pages/workbench/` + 各页适老字号）
2. **B-11 自制底部固定条**（`components/bottom-nav/` + `utils/config.js` 的 `NAV` / `THEME`）

按五层检查：**事实 / 一致 / 完整 / 安全 / 可读**；
结论分三档：**【必须改】/【建议改】/【存疑】**；每条结论必须带证据（文件路径 + 行号 + 关键代码片段或命令输出）。

## 三、产出文件（只允许写这一个）

在本目录（`tasks/`）下新建审查报告，推荐文件名：

```
review-b8-b11.md
```

⚠️ **文件名不要以「两位数字 + 连字符」开头**（那是一种编号格式，本任务书里刻意不写实例，
因为写了实例本身就会被判红）—— 自检第 4 项会把这种字样的名字当成 `docs` 编号文件的引用，
去 `docs/` 里找，找不到就判 dangling、整仓 FAIL。

完整路径写作：

```
C:\Users\180423\WeChatProjects\miniprogram-7\tasks\review-b8-b11.md
```

## 四、输入资料（自己读；用 [IO.File]::ReadAllText($path,[Text.Encoding]::UTF8)，别用 Get-Content -Raw）

被审代码：

- `C:\Users\180423\WeChatProjects\miniprogram-7\pages\workbench\workbench.js` / `.wxml` / `.json`
- `C:\Users\180423\WeChatProjects\miniprogram-7\components\bottom-nav\bottom-nav.js` / `.wxml` / `.json` / `.wxss`
- `C:\Users\180423\WeChatProjects\miniprogram-7\utils\config.js`（`ROLE` / `THEME` / `NAV`）
- `C:\Users\180423\WeChatProjects\miniprogram-7\utils\nav.js`
- `C:\Users\180423\WeChatProjects\miniprogram-7\app.wxss`（末尾「适老字号刻度」一节）
- 各页 `.wxss` / `.wxml`：`pages/user/home/`、`pages/user/request/`、`pages/user/service/`、`pages/staff/requests/`、`pages/staff/record/`、`pages/finance/summary/`、`pages/admin/users/`
- `C:\Users\180423\WeChatProjects\miniprogram-7\app.json`（路由与组件注册）

需求与口径：

- `docs\72-line-b-develop.md` 的 **B8 / B9** 两节（适老化硬要求、底部条方案）
- `docs\10-tech-design.md` 的 **1.4**（图片命名）与 **5.1**（角色与入口）两节
- `AGENTS.md` 硬规则 1、2、4、6
- `docs\40-agent-workflow.md` 第 5 节（审查清单与分档）

## 五、重点检查项（逐条给结论 + 证据）

1. **工作台按角色渲染**：user 3（主页·加油·了解我们）/ staff 2（订单·记录）/ finance 2（订单·账面）/ admin 3（订单·账面·用户）—— 与 `docs/10` 5.1 表**逐格对照**，写出实际配置（文件+行号）。
2. **底部条的图片路径**：用 `Get-ChildItem C:\Users\180423\WeChatProjects\miniprogram-7\images\nav -File` 列真实文件，与组件/配置里引用的图标名**逐个对**；有没有引用了不存在的文件、或库里有用不上的孤儿文件。
3. **底部条的主题色/尺寸**：是否**只有一个来源**（`utils/config.js`），有没有页面里硬编码 `#7EDA84` / `#CDCDCD` 的地方（用 `rg -n "7EDA84|CDCDCD"` 找）。
4. **跳转 URL 三方对账**：组件里配置的 url ↔ `app.json` 注册的 pages ↔ 每页底部条实际渲染 —— 有没有对不上（用 `rg` 列出，不要凭印象）。
5. **适老字号**：`docs/72` B8 的硬要求是「正文 ≥ 32rpx、关键数字 ≥ 40rpx 且加粗」。
   ⚠️ **注意**：2026-09-28 线 A 已经做过 A-13 —— 把原先写在 WXML 内联 `style` 里的字号**收进了 `app.wxss` 和页面 `.wxss`**（页面侧内联样式 97 → 0）。所以你要查的地方是 **`.wxss`**（含 `app.wxss` 末尾的「适老字号刻度」），不是 WXML 内联样式。逐页列出：正文字号、关键数字（金额/油量）字号、有没有加粗，并标出**低于刻度**的地方。
6. **一致性**：底部条"当前格高亮"的逻辑（`navActive`）在每个页面上是否指向正确的格子；直接进入某页时高亮会不会错。
7. **安全边界**：有没有把"前端按角色隐藏按钮"当成权限控制的地方（本项目规则：前端隐藏不算权限，真正拦截在云函数）；指出可疑点即可，不必深入云函数内部。
8. **可读性**：命名、注释、重复定义、后来的人能否只看名字就知道用途。

## 六、完成标准

报告文件存在，且包含：

```
# 独立审查报告 · B-8 / B-11
## 审查范围与方法（含你实际跑过的检查命令）
## 【必须改】
## 【建议改】
## 【存疑】
## 结论摘要（一句话：可放行 / 带条件放行 / 需返工）
```

文件末尾附：审查者=独立审查 agent（非作者）、审查时间、被审基线 `git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` 的输出。

## 七、汇报格式（固定四行）

```
1. 做了什么：
2. 产出文件：<绝对路径>（字节数）
3. 待确认：
4. 下一步：
```
