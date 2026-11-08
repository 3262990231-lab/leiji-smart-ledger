# 任务书 · 第 23 轮 · 线 A（代理码相关样式收口 + preview + 模拟器截图）

> 派发：X（2026-10-02）｜基线：以 `git log -1` 为准（`b183e59` 之后）｜**状态：READY**
> 背景：第 23 轮 B 已交回 `dbafb62`（19 文件，零云函数改动）。X 闸门复核出 `selfcheck` 第一条 WARN：
> `classes with no style rule: users.wxml:agent-code-image, record.wxml:agent-code-image` —— 二维码图片类还没有 `.wxss` 规则。
> 你能写：`pages/**` 的 `.wxss`、`docs/80` 你自己的验证段。**不许碰** `.js` / `.wxml` / `.json`、`cloudfunctions/**`、`docs/76`、`docs/77`。
> 收工：双解释器 `FAIL=0`（`agent-code-image` 这条 WARN 归零）、`cli.bat preview` + 二维码、模拟器截图、四行汇报、**不要自己提交、不要部署**。

## 一、要做的样式（只动 `.wxss`）

1. `pages/admin/users/users.wxss` + `pages/staff/record/record.wxss`：
   - `.agent-code-image`：正方形、适老尺寸（建议 260~320rpx 见方）、居中、浅边或白底；
   - 码卡里 B 已用 `fs-56` 显示码文本，若图片/长文案把卡片挤变形，按现有类补 `min-width:0`、换行或省略（**不改 wxml**）。
2. `pages/admin/users/users.wxss` 待处理换代理列表：「接受 / 拒绝」按钮点按区 ≥88rpx、字号 ≥32rpx；用现有 `.btn` 语义，不新增色号。
3. `pages/user/home/home.wxss`：「申请换代理」入口 ≥88rpx；等待态那行按现有 muted 类保持 32rpx 灰。
4. `pages/register/register.wxss` + `pages/index/index.wxss`：6 位码输入行 ≥88rpx、输入字号 ≥36rpx；扫码按钮 ≥88rpx；
   归属行沿用第 22 轮口径（32rpx 灰、长值单行省略）。
5. 红线：不加动画；状态色 / 欠款红条 / 主题绿 `#7EDA84` 不动；不用白字。

## 二、验证与交付

- 双解释器 `tools\selfcheck.ps1`：`FAIL=0`，且 `agent-code-image` 那条 WARN 消失（另一条 dead feature WARN 是设计使然，不归你）。
- `cli.bat preview`：给 `CLI_EXITCODE` / 包体字节 / 新二维码路径（建议 `%TEMP%\codex-preview-r23-a.jpg`）。
- 模拟器截图（建议落 `%TEMP%\a23\`）：用户管理码卡、记录页二维码、注册/落地 6 位码输入、主页申请换代理、管理端待处理列表；
  `agentCode|image` 未发布必失败，把「小程序发布后可用」提示也拍一张（这是口径，不是故障）。
- `docs/80`：**新增 §五十六**（接在 §55 之后），写命令 + 原样输出 + 截图清单 + 未采集项；不要改 §55 已有内容。

## 三、边界与提醒

- `pages/user/store`（选店页）样式无需动就不动；**不恢复任何入口**。
- 用户管理里「改归属（门店）」入口的去留**未拍板**（见 `docs/76`），只按现有结构配样式，不删不改结构。
- 真机设备信息仍缺；你只交模拟器证据，真机由需求方验收。
