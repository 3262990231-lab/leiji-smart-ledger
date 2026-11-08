# 第 12 轮独立审查报告（C）

审的提交：**`652b9e2`**（第 12 轮：红档只看欠款 + 状态色边框/五档底色 + 终止=作废）；HEAD = **`3d3fed6`**（文档提交，`git diff 652b9e2..HEAD -- pages components utils tools cloudfunctions app.wxss app.json` 空输出 → 代码基线 = `652b9e2`）
审查时间：2026-09-30 00:1x
审查范围：① 红档判据收窄（去"未完成"，`unfinished` 解耦）② 卡片状态色 + 边框（含第 13 轮五档底色定稿）③ 终止（作废）—— 已完成也可终止、不入账 ④ 补审第 11 轮五条遗留

---

## 结论摘要

- **【必须改】0 条 ／【建议改】2 条 ／【存疑】0 条**
- **一句话：可放行**。六条清单全部独立复现：无欠款待接单不红（负向对照：加欠款即变红、且仍被"欠款·未完成"筛到）、六档 `stateKey` 与"欠款只动边条"渲染正确（黄+红边 / 绿+红边冲突态实测输出正确）、对比度我自己逐对重算（文字 6.26~7.00 全 ≥4.5；边条按非文字组件 3:1 判、最低橙条 3.16 仍达标）、已完成单终止成功且**回读 oil_records 无新增 / 镜像与欠款未动 / 不给经手人**、非老板 FORBIDDEN、二次确认取消不改状态、253 例全绿、哈希本地对上。两条建议改都是"文档/死配置"级别，不阻塞。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -3
3d3fed6 X：第 12 轮收口记录（§7.7）—— 652b9e2 / 253 例 / 云端 57C359B89027 / 预览码 r13
652b9e2 第 12 轮：红档只看欠款（筛选解耦）+ 状态色边框（已确认绿/待确认黄/有欠红/其余白）+ 终止=作废
4dbd0c1 X：第 12 轮任务书（B/A/C 三份）—— …

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；八套件 18 / 20 / 80 / 11 / 58 / 41 / 7 / 18 = **253 例**
  [WARN] shiftList|all, shiftList|add 无页面调用（已知）
  FAIL=0  WARN=1

$ node tools\local-test\run-pages.js     → PAGE PASS=80  FAIL=0
$ node tools\local-test\run-requests.js  → PASS=58  FAIL=0
$ Get-FileHash cloudfunctions\oilRequest\index.js → 57C359B89027…（44774 B）← 与收口记录一致 ✅
```

---

## 二、清单逐条（命令 / 行号 / 我的探针输出）

### 1️⃣ 红档只看欠款 + 筛选语义不变 —— 负向对照全过（我的探针）

```
$ node <临时目录>/r12probe.js
[A1] 无欠款待接单: alert=false alertDebt=false unfinished=true 被筛到=p1  ✅ 不红、但被"欠款·未完成"筛到
[A2] 加欠款600后:   alert=true                                      ✅ 加一笔欠款立刻变红
```

- 实现：`alertOf` 只剩 `实时欠款 > 0` 一条（`oilRequest`，注释写明第 12 轮 B12-1 收窄）；`isUnfinished` 独立，`toPublicRequest` 逐条下发 `alertDebt / stateKey / unfinished`（老 `alert` 字段保留给旧前端，`requests.js:160` 做了新旧字段兼容）；`alertOnly` 视图 = `__alert || __unfinished`（语义不变，但"筛出来的**有红有不红**"—— 正是需求方第 12 轮要的）。Q-55 与我的探针双重确认。

### 2️⃣ 状态色与边框（含第 13 轮五档底色）—— 渲染对、对比度我重算过

- **`stateKey` 六档**（云函数 `stateKeyOf` 下发 + 前端 `stateKeyOf` 本地兜底，K-18 双副本对账）：pending 浅蓝 / accepted 蓝 / pendingConfirm 黄 / confirmed 绿 / cancelled 灰 / terminated 灰；`done` 按 `confirmed` 拆两档；认不出的值退回灰档（绝不拼 `undefined`）。
- **"欠款只动边条"**：`orderCardStyle(stateKey, status, alertDebt)` —— 底色/文字按状态取，`edge = alertDebt ? debtBar(#C5221F) : 该状态 *Bar`。我的实测输出：

```
[C] 待确认+有欠: background:#FFF4E5;color:#8A4B00;border-left:8rpx solid #C5221F;   ← 黄底红边 ✅
[C] 已确认+有欠: background:#E8F5E9;color:#1B5E20;border-left:8rpx solid #C5221F;   ← 绿底红边 ✅
[C] 进行中无欠:  background:#C9DDFF;color:#0B3FA8;border-left:8rpx solid #1B4FBF;   ← 蓝底蓝条 ✅
```

- **对比度（我自己逐对重算，WCAG 相对亮度）**：
  - 文字 vs 自己底色：灰 **6.75** / 浅蓝 **6.39** / 蓝 **6.67** / 黄 **6.26** / 绿 **7.00** —— **全 ≥4.5** ✅（与 config 注释声称一致）
  - 边条 vs 自己底色：灰 4.32 / 中蓝 4.18 / 深蓝 5.23 / **橙 3.16** / 绿 4.56 —— 边条是**非文字组件**，按 3:1 判全部达标（橙 3.16 最弱但仍过线，与 `docs/80` §26.1 的"都看得见"一致）
  - 欠款红条 vs 四档底：浅蓝 5.15 / 蓝 4.22 / 黄 5.33 / 绿 5.15 / 灰 5.18 —— 全 ≥4.2 ✅
- 硬编码扫描：色值全在 `THEME`（`config.js`），页面/组件零字面量（自检第 7/12 项 PASS 佐证）。

### 3️⃣ 终止（作废）—— 已完成可终止、不入账、回读全过

```
[B]  done→terminated: ok=true 回读status=terminated stateKey=terminated oil_records数=1
     镜像paid/debt=300/200 handler_name=""   ✅ 不写记账、不动镜像/欠款、不给经手人
[B2] staff 终止 done（新鲜单）: FORBIDDEN    ✅ 只给老板
```

- 状态机：`TRANSITIONS[DONE] = [TERMINATED]`；`cancelled/terminated` 仍是死状态；**`TRANSITIONS.length===0` 的"终态判据"两处误用都改成了显式 `isFinalStatus()`**（改预约时间的守卫、staff 可见范围的"待处理"改成显式 `pending/accepted` 两态）—— Q-58 专门守这两条回归。✅
- 前端：detail 页「终止（作废）」**老板专属**（`canTerminate` 只看 role）+ **二次确认**（文案"作废后不再作数：不入账…"）+ 取消只 toast 不改状态 + 成功置 `ordersDirty` + `loadDetail()` 回读（`detail.js:301-337`）；列表页原「管理调整」二选一弹层拆掉、直叫「终止（作废）」（`requests.js:27-28/254/555`）。✅

### 4️⃣ 用例与门槛 —— 253 例只增不减，无"只改测试变绿"

- 253 = 第 11 轮 247 + 页面 80（+1 P-84）+ 申报 58（+4 Q-55~58）+ 契约 18（+1 K-18）—— 全部行为级：Q-55 负向对照（加欠款变红）、Q-57 回读断言（终止后 oil_records/镜像不变）、Q-58 回归守卫（staff 视图/改时间/非老板）、P-84 逐档底色与红条断言、K-18 双副本对账。**没发现旧断言被放水**（被重写的 P-64/P-70 都是口径变了跟着变，不是放松）。

### 5️⃣ 部署哈希 —— 本地对上

```
57C359B89027（44774 B）＝ 收口记录声称值 ✅（云端回下载半程无法复验，见"未能验证"）
```

### 6️⃣ 补审第 11 轮五条遗留 —— 全部落地（逐条核过代码）

| 遗留 | 状态 |
| --- | --- |
| R11-C-01 卡片底色 | ✅ `7696797` 代做浅红底 `#FDECEA` + P-64 断底色 → 第 13 轮色板又把它升级成"欠款只动边条"（`orderCardStyle` 现行口径）；`#FDECEA` 现在成了死键（见 R12-C-01） |
| R11-C-02 页头注释 | ✅ `2648086` 同步到第 11 轮口径；本轮 `652b9e2` 又把页头更新到五档底色口径（`requests.js:16-20` 已写"底色按状态一刀切"）—— **这次没有第四次复发** |
| R11-C-03 重复行 | ✅ `requests.js:538` 只剩一行 |
| R11-S-01 用户列表红条 | ✅ `users.js:179` `alertRow = debt > 0`（settled 判据已删） |
| R11-S-02 四页无返回 | ✅ X 定稿（`docs/76:276`）：入口页/底部条页不装返回是有意，口径已修正 |

---

## 明细

### R12-C-01 【建议改】`THEME.statusAlertBg`（#FDECEA）成了死配置，注释还写着已作废的口径

- 位置：`utils/config.js:43` —— `statusAlertBg: '#FDECEA', // 第 12 轮（C-R11-01 定稿）：红档**卡片底色**（浅红底 + 红字 + 左红条）`
- 现象：第 13 轮色板（`docs/80` §26.7 需求方直定）把"红档=浅红底"改成了"**欠款只动边条、底色按状态走**"，`orderCardStyle` 不再引用 `statusAlertBg`；全仓 `pages/utils/components` grep **零使用**，只剩这一行定义 + 一条已过期的注释。
- 期望：删掉该键，或标"已废弃（被 state*Bg 取代）"。留着它 + 过期注释，下一个人会以为红档还有"红底"这条路。
- 建议归属：**B**（X 顺手也行，一行的事）。

### R12-C-02 【建议改】三处文档还写"其余白底 + 状态色边"，而落地代码是五档彩色底（现行口径在 `docs/80` §26.7）

- 位置与现象：`docs/76-todo.md` §7.7（收口记录："其余**白底**+状态色边…有欠款=红色"）、`652b9e2` 提交说明（"已确认绿/待确认黄/有欠红/其余白"）、`tasks/round-12-c.md` §一.2（"其余=白底"）—— 三处都描述的是**中间稿**；落地代码（`THEME.state*Bg` 五档 + `stateKey` 六档 + 欠款只红条）实现的是 `docs/80` **§26.7** 的"需求方 2026-09-30 直接定的配色（覆盖前面所有表格）"。
- 现象的意义：代码与**现行需求方定稿**一致（✓），是 `docs/76` 的收口记录和任务书**没跟上**。下一轮 C/A 若拿任务书旧口径挑刺，会白吵一架。
- 期望：`docs/76` §7.7 补一句"配色以 §26.7 五档定稿为准"；round-12-c 任务书 §一.2 标"已被 §26.7 取代"。
- 建议归属：**X**（文档）。

---

## 我没能验证的事（必须写）

1. **真机**：五档底色/状态边框/无欠不红/已完成可终止的观感 —— 收口记录写明"第 12 轮真机未验"（预览码 r13 已出，173840 B）。
2. **云端**：`oilRequest` 回下载哈希（本地 57C359B89027 对上，云端半程无法复验）；云端数据（A 的 6 条测试单）不可见。
3. **云函数运行时行为**：全部结论来自静态阅读 + mock 套件（253 例绿）。
4. **旧云窗口**：`alert`/`alertDebt` 新旧字段的兼容期（`requests.js:160` 兜底）只在"旧云函数 + 新前端"并存时才有意义 —— 云函数刚重部署过，这个窗口实际不存在，但我没法在真机上验"旧云 + 新包"的组合。
5. **橙边条 3.16:1**：按非文字组件 3:1 判达标、但五档里最弱 —— 真机上老年用户能不能看清，归真机复看（A 的清单里已有）。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-30 00:1x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`3d3fed6`**（代码基线 = `652b9e2`，已用 `git diff --stat` 核实两者代码一致）
工作区状态：审查开始时 `git status --porcelain` 为空；收工时只多出本报告 `tasks/review-r12.md`
