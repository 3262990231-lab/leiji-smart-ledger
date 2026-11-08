# 任务书 · 第 9 轮 · 线 A（docs/60 补一句 + 云端哈希独立复验）

> 派发：X（2026-09-29）｜开工基线：`11b66e8`（工作区干净）
> 本轮两件活：**A-16**（`docs/60` 补工具坑一行）+ **A-17**（**独立复验**第 8 轮云端哈希 —— X 是部署者，C 建议换一条线跑）。
> 本文件整份贴进线 A 的会话即可。开工前：`git status` 干净 → `selfcheck.ps1` 必须 `FAIL=0`。

---

## 零、边界

| 你能改 | 你不许碰 |
| --- | --- |
| `docs/60`、`docs/70`、`docs/80`（本轮**明确把 `docs/60` 加进你可改清单**，只改这一处） | `cloudfunctions/**`、`pages/**`、`utils/**`、`tools/**`、`docs/76` |

- **不要派子智能体**；改完**不要自己提交**。

## 一、A-16：`docs/60` 补一行工具坑

在 `docs/60-runbook.md` 的**云函数部署 / 回下载**相关步骤里补一句（位置你定，就近最好）：

> ⚠️ `cli.bat cloud functions download` 的 `--path` **目标目录必须先存在**；
> 否则会报 `Error: 二维码输出路径无效或不存在 (code 17)` —— 看着像扫码 / 登录问题，其实是路径。先 `New-Item` 建目录即可。

出处：`docs/70` **U-16** / `docs/80` §20.2（线 A 第 8 轮实测）。补完把 `docs/70` U-16 的状态改成"已补进 `docs/60`（本轮）"。

## 二、A-17：独立复验第 8 轮云端哈希

要求：**你自己跑、用自己的临时目录**（别用 X 的 `codex-cfcheck-r8`），命令 + 原始输出写进 `docs/80` 新一节（建议 **§二十二**）：

```
（先 New-Item 建目录）
cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name oilRequest --path <你的临时目录>\oilRequest --project <repo>
cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name oilRecord  --path <你的临时目录>\oilRecord  --project <repo>
Get-FileHash -Algorithm SHA256 <四个文件>   # 云端 vs 本地逐字节比
```

预期（与 `docs/80` §21.4 对照，**不一致就如实写并报 X**）：

| 文件 | 预期 |
| --- | --- |
| `oilRequest/index.js` | 36983 B / `369001A1EE7A…` |
| `oilRequest/package.json` | 219 B / `0EFDF4E37EBA…` |
| `oilRecord/index.js` | 14704 B / `53717A2C6DEC…` |
| `oilRecord/package.json` | 188 B / `1AE1B21DF599…` |

> 跑完 `cli.bat close`（第 8 轮实测能成功；报 `EPERM` 就如实写，别反复试）。

## 三、收工前必做

1. `selfcheck.ps1` → `FAIL=0`（docs 改动后复跑一次）；
2. 改动文件路径交回 X；**别改 `docs/76`**；**不要自己提交**；
3. 汇报固定四行（做了什么 / 产出文件绝对路径 + 字节数 / 待确认 / 下一步）。

## 四、附：与本轮无关但要知道的事

- 第 8 轮真机验收（导航真居中 / 5 圆一排 / 筛选弹层 / 空态）**仍待需求方**，你有结论就往 `docs/80` 补，别写"已验证"。

