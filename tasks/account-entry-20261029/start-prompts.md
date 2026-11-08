# 启动提示词 · 由需求方转交，X不自动发送

## 当前状态：无活动实现提示

A02-R1 已由 X 接收，等级 `L_FRONTEND_MOCK_WITH_BROWSER_P`，锁 `AE-A02-IMPL-20261101` 已关闭为 `CLOSED_ACCEPTED`，当前 `activeLocks=[]`。接收报告见 `C:/Users/180423/WeChatProjects/miniprogram-7/output/account-entry-20261029/X/A02-review-r1-20261102/report.md`，机器结论见同目录 `acceptance.json`。

`USER_PREVIEW_CONFIRMATION=PENDING_USER`。W/Android/iPhone/真实云/CLOUD/部署回读/独立 C 均 `NOT_RUN`。当前不自动转交 X01 或其他下一包；等待需求方明确授权后再制作新的只读启动提示。

## 历史给A：A02-R1范围与浏览器证据返修（已完成）

A02-R1 已完成并接收；该提示仅保留历史，不再具备写权。首轮及 R1 证据均已冻结。

## 历史给A：A02首轮本地实施（已交回并由上方R1提示替换）

首轮曾按27路径和11条命令实施并交回；X复核发现锁外`run-pages.js`修改及浏览器P缺失，故首轮不再作为当前开工提示，全部产物冻结，后续以上方A02-R1为准。

## 历史给B：B01首次只读核对

你是B。当前任务 AE-B01-20261029，先读以下绝对路径：

- C:/Users/180423/WeChatProjects/miniprogram-7/docs/76-todo.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/account-entry-20261029/README.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/account-entry-20261029/B01.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/account-entry-20261029/api-contracts.md
- C:/Users/180423/WeChatProjects/miniprogram-7/tasks/account-entry-20261029/file-ownership.json

本轮只做首次只读核对。运行 node output/account-entry-20261029/X/X00/verify-x00.cjs --inputs，核对当前源与上游、候选前像、API-01三种identityResume状态。只写 output/account-entry-20261029/B/B01/receipt/。列出有grant切换、无grant短会话与旧客户恢复材料分离、双设备、错误来源的可执行复现计划；不把截图当云根因。可运行任务书明确列出的已有本地runner（不带--emit），日志仅写receipt；不得创建产品测试或改源。
交回report/integrity/scope-findings/manifest及真实命令日志。按四行格式报绝对路径、字节、SHA；交X停止。当前源码/测试锁为空，不自行开发，不跑旧verify-plan或写入式prepare/finalize，不云调用/部署/重置/发消息。

## 历史给A：A01（B01接收前提示，已由上方当前提示替换）

此段仅为历史。B01 已于 2026-10-30 接收并关锁，A01 当前入口以上方“现在交给A”一节为准。

## 历史给B：B02（首次只读阶段，已由上方实施提示替换）

你是B。读 tasks/account-entry-20261029/B02.md、api-contracts.md、configuration-handoff.md及当前联合候选。重点核对onboardingRevision保留1、新registration闸门、旧建号入口、canonical密码、验证码用途隔离和真实sender为空。仅本人receipt先交X，准确锁后再实施；不安装供应商、不云写、不迁移真实账号。

## 后续给A：A02（等B02接收）

你是A。读 tasks/account-entry-20261029/A02.md及B02接收件。按冻结接口完成最右注册入口、三方式统一必填注册页和账号安全。先交只读receipt核对字段与真实能力，X锁后实施；保留A01键盘与身份成果，不改后端或自动生成预览。

## 新X接手摘要

目标：身份记忆/普通用户名注册/统一注册资料/键盘/账号安全。B01、A01、B02、A02（含A02-R1）均已本地接收并关锁，当前 `activeLocks=[]`。A02 等级为 `L_FRONTEND_MOCK_WITH_BROWSER_P`，`USER_PREVIEW_CONFIRMATION=PENDING_USER`；W/Android/iPhone/真实云/部署/C/Git 仍关闭或`NOT_RUN`。X01 不自动开始；A/B/C仍是用户独立对话，禁止自动派发。
