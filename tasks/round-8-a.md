# 任务书 · 第 8 轮 · 线 A（订单页第二轮改版 · 样式 + 云端复验）

> 派发：X（2026-09-29）｜开工基线：`0706d65`（工作区干净）
> 本轮：B 改结构（`requests` / `detail` 的 `.js/.wxml/.json` + `utils/config.js` + 图标入库），你写 `.wxss` + 复验云端 + 归档真机结论。
> 开工前：`git status` 干净 → `tools/selfcheck.ps1` 必须 `FAIL=0`。

---

## 零、边界（没变）

| 你能改 | 你不许碰 |
| --- | --- |
| `project.config.json`、`pages/**/*.wxss`、`components/**/*.wxss`、`docs/50`、`docs/70`、`docs/80` | `cloudfunctions/**`、`utils/**`、`app.json`、`pages/**` 的 `.js/.wxml/.json`、`docs/76` |

- 唯一例外仍是"**样式搬家**"：可把 `.wxml` 里的 `style="…字面量…"` 机械换成 `class`（值不许变），必须与 `.wxss` **同一次交付**；数据驱动的 `style="{{…}}"` 不动。
- **不要派子智能体**；改完**不要自己提交**。

## 一、样式（B 的类名表已定：`nav / nav__bar / nav__back / nav__title / nav__acts / nav__act / nav__icon`）

| # | 做什么 | 口径 |
| --- | --- | --- |
| A8-1 | 导航条 | 标题**真居中**：`.nav__title` 绝对定位（`left:0;right:0;text-align:center`）；返回 / 刷新图标显示 **48~56rpx**，**可点区 ≥88rpx**；右侧与系统胶囊留出视觉间距（`padding-right` 数据由 B 给） |
| A8-2 | 第二排 5 个圆 | 一屏 750rpx 放得下（左右各 24rpx 留白 → 可用 ≈702rpx）：圆径 / 间距**实测算**（预计 140 → ≈120rpx）；**字号一个都不许降**（正文 ≥32、可点 ≥36） |
| A8-3 | 筛选弹层 | 分组间距、选中态、重置按钮的排版类（颜色仍走数据绑定，不写死） |
| A8-4 | 空态引导 | 引导文案的排版类（字号用 `app.wxss` 刻度类） |

- **红线不变**：页面级 `.wxss` 不许出现 `font-size` / `font-weight`（`P-56` 硬查）。
- 收工自查：`rg -n --glob '*.wxml' 'style="' pages components` 只应剩 `style="{{…}}"`；命令 + 输出写进 `docs/80`。

## 二、云端复验（C 第 7 轮的遗留）

| # | 做什么 | 口径 |
| --- | --- | --- |
| A8-5 | 回下载哈希**独立复验** | `cli.bat cloud functions download --env cloud1-d0gguty1261ae2317 --name <fn> --path <临时目录> --project …` 把 `oilRequest` / `oilRecord` 拉回，`Get-FileHash` 比对本地 → 与 `docs/80` §19.3 的数字对照；写你自己的命令 + 输出 |
| A8-6 | 真机结论归档 | 需求方第 7 轮真机反馈（3 条 + 截图，机型 **iQOO Neo9**；系统 / 微信版本**未采集**，如实写）+ 第 8 轮验收结果，写进 `docs/80` |

## 三、文档

- `docs/50` 的结果列如有新用例，按 `docs/80` 实测对齐（只记命令 + 输出）。
- 新问题往 `docs/70` 记；**别改 `docs/76`**。

## 四、收工前必做

1. `selfcheck.ps1` → `FAIL=0`；`P-50/51/52/55/56`（适老刻度）全绿、用例数只增不减；
2. 改动文件路径交回 X；**不要自己提交**；
3. 汇报固定四行（做了什么 / 产出文件绝对路径 + 字节数 / 待确认 / 下一步）。

## 五、坑

1. `cli.bat close` 在本机报 `EPERM`（IDE 用户目录不在可写范围）—— 关不掉就**如实写**，别反复试。
2. 读文件用 `[IO.File]::ReadAllText($p,[Text.Encoding]::UTF8)`；脚本里不出现非 ASCII。
3. 原图不许缩（要放文档用排版缩放）；图标由 B 入库，你不重编码。

