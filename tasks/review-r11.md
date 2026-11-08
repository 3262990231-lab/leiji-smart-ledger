# 第 11 轮独立审查报告（C）

审的提交：**`c7b3809`**（第 11 轮：顶部导航组件 + 红档判据改 + 完成反馈 + 金额三段）；HEAD = **`06337cf`**（文档提交，`git diff c7b3809..HEAD -- pages components utils tools cloudfunctions app.wxss app.json` 空输出 → 代码基线 = `c7b3809`）
审查时间：2026-09-29 22:2x
审查范围：① `components/top-nav/` + 10 页接入 ② 红档判据（去"已结清"永久判据）③ 「完成」真反馈 ④ 金额三段 ＋ **补审第 9 / 10 轮**（`afa5a9f` / `ddce6bc`）

---

## 结论摘要

- **【必须改】0 条 ／【建议改】3 条 ／【存疑】2 条**
- **一句话：可放行**（建议改全不阻塞）。清单六条全部独立复现：10 页接入名单/无返回/废弃页不接全对、红档判据三条负向对照成立（结清前红 → 结清后不红 → 未完成仍红）、「完成」两处入口都有 loading + toast + 回读、三段金额与 `—` 语义正确、套件 247 例全绿、部署哈希本地对上。但抓到两件事要报：**红档的"呈现"没按定稿走**（`docs/76:256` 定稿"样式走卡片底色"，实现仍是"左红条 8rpx + 红字"，卡片底色没变红，且没有任何用例锁这个呈现）—— 这是本轮最有分量的一条；另两处注释/重复行的小问题照报。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -3
06337cf X：第 11 轮收口记录（docs/80 §二十五 + docs/76 §7.2）—— c7b3809 / 云端 ACF1A3E6D520 / 预览码 r11
c7b3809 第 11 轮：顶部导航组件 + 10 页接入；红档判据改（只有结清那一次）+ 完成反馈 + 金额三段
f7241e1 X：第 11 轮任务书（A/B/C 三份）—— 补全页导航 + 红档判据 + 完成反馈 + 三段金额 + 样式/真机复看

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；八套件 18 / 20 / 79 / 11 / 54 / 41 / 7 / 17 = **247 例**
  [WARN] shiftList|all, shiftList|add 无页面调用（已知）
  FAIL=0  WARN=1

$ node tools\local-test\run-pages.js     → PAGE PASS=79  FAIL=0
$ node tools\local-test\run-requests.js  → PASS=54  FAIL=0
```

> ⚠️ 任务书 §二 5 写"本轮基线 **242**"，实际八套件合计 **247**（第 9/10 两轮也加了用例：P-79/P-80、Q-53、K-17，+4；本轮 +3）。"只增不减"在任何口径下都成立，但 **242 这个数字与实际不符**，请 X 下次派单时对一下。

---

## 二、清单逐条（命令 / 行号）

### 1️⃣ 顶部导航 —— 接入、返回、废弃页、行为回归全对

- **10 页接入**（我逐页 grep）：`index / register / user{home,service,request} / staff{requests,detail,record} / finance/summary / admin/users` = 10 页，每页 `navigationStyle: custom` + `usingComponents.top-nav` + wxml `<top-nav>`；**客户端三页 + index 均无 `show-back`**；**废弃页 workbench / schedule 未接**（grep 零命中）。P-81 与我的 grep 一致。
- **组件本体**：`top-nav.js` 只做数据/行为（`icons`、`navbar.styles()`），返回逻辑 = `getCurrentPages().length > 1 ? navigateBack : redirectTo(landingUrl(roleOf()))`；刷新只 `triggerEvent('refresh')`（10 个页面各刷各的）；`addGlobalClass: true` 让 `fs-40 fw-700` 生效。`top-nav.wxss`（线 A 第 10 轮就位）标题**绝对定位真居中** + `pointer-events:none`、88rpx 可点区、**零字面量色值**（绿底走 `CONFIG.THEME.primary` 数据绑定）。`utils/navbar.js` 是订单页那套尺寸算法的**唯一一份**抽取（`getWindowInfo` → `getSystemInfoSync` 降级、取不到给保守默认，不抛异常）—— 我逐行核对过与第 8 轮 `requests.js` 里的算法同源。
- **订单页两页行为回归**：requests / detail 换成组件后 `onRefresh` 仍走各自方法（`bind:refresh`）；真居中由组件 wxss 保证；「…」无（第 8 轮已删，本轮 diff 未回潮）；筛选弹层未动。
- **`index.js` 的分流抽到 `utils/nav.js` 的 `landingUrl()`**（唯一一份，`index.js` 只剩一行调用）—— 与顶部导航"没上一页回落地页"共用，没写两套。✅

### 2️⃣ 红档判据 —— 判据对，但**呈现**与定稿不符（R11-C-01）

- **判据**：`alertOf` = `isUnfinished || 实时欠款 > 0`，**`debt_settled_total > 0` 判据已删**（`oilRequest` diff 实据）；`utils/config.js` THEME 注释与 `utils/status.js` 的 `orderCardStyle` 注释同步（`git log -- utils/status.js` 确认本轮动过）。
- **三条负向对照（Q-54，seed 我复核过）**：结清前 `d1o:RED,p1:RED` → `settleDebt` 后 `d1o:-,p1:RED` —— "结清后不再红 / 结清那一次（欠款>0 期间）仍红 / 未完成仍红"全部成立 ✅。
- **呈现 ≠ 定稿**：`docs/76:256` 定稿"样式明确走**卡片底色**（不是只红文字）"、`tasks/round-11-a.md` **A11-4** 验收标准写"未完成 / 实时欠款>0 → **卡片红底**"。而 `orderCardStyle`（`utils/status.js`）现在的输出是 `background:<三档底色>; border-left:8rpx solid <红|透明>; color:<红>` —— **卡片底色还是黄/白/透明，红只落在左竖条和文字上**。P-83 / Q-54 都只断 `alert` 布尔与文案，**没有任何用例锁"底色"**。→ R11-C-01。

### 3️⃣ 「完成」真反馈 —— 两处入口都齐了

- requests 页 `onSaveComplete`（`requests.js:469-518`）：`saving` 置位 → `call(…,{loading:true})` → 成功 toast（"已记账，待管理端确认 / 已记账并确认"，说实话）→ `loadList()` 回读 → `finally` 复位；失败走 `toastError`（云函数原文）。
- detail 页 `onCompleteFill`（`detail.js:322-372`）+ `onSaveFill`：二次确认 → `saving` → loading → 成功 toast + `ordersDirty=true` + `loadDetail()` 回读；按钮文案 `{{saving ? '处理中…' : '…'}}`（`detail.wxml:107-108`，按钮同时 `disabled`）。B11-6 的"外面无反应、里面已变"被堵住 ✅。

### 4️⃣ 三段金额 —— 三格齐全、`—` 语义对

- `requests.js:152-158`：`dueText`（应收 = 收款+欠款；无镜像 `—`）、`duePlusText`（欠的部分**小字 "+X"**）、`paidText`（已收，无镜像 `—`）、`owedText`（**实时累计欠款** `owner_debt`，含历史）；wxml `:127-135` 应收 / 已收 / 还欠（含历史）三格。
- `owner_debt` 由云函数三处下发（list / 单条 / updateOrder 回执的 `extras.ownerDebt`，取自同一个实时 map）—— "改 `debt_settled_total` 两边同步"的源头与红档同一份数据 ✅（Q-54 的 settle 后 `owedText` 会同步归零，数据同源）。

### 5️⃣ 门槛 —— 只增不减、无"只改测试变绿"

- 247 例全绿（第 8 轮 239 → +8，见上文口径注）；新增 P-81/82/83、Q-54 都是行为级（P-81 逐页读 json/wxml 断言、P-82 组件行为 + 页面栈替身、P-83 金额与按钮文案、Q-54 负向对照）；**没发现旧断言被放水**。
- 被覆盖的回归面：第 8 轮 P-75（无「…」/ 图标）仍绿、P-50/51/52 适老实值套件仍绿（top-nav 组件 wxml 没用刻度类？组件内 `fs-40 fw-700` 靠 `addGlobalClass` 生效，页面 wxml 侧体检不含组件内部 —— 组件字号由使用方挂类，见 `top-nav.wxss` 顶注）。

### 6️⃣ 部署哈希 —— 本地对上

```
Get-FileHash cloudfunctions\oilRequest\index.js  → ACF1A3E6D520…（38154 B）
  ← 与 §五/收口记录声称的 ACF1A3E6D520 一致 ✅（云端"回下载一致"无法复验，见"未能验证"）
```

---

## 三、补审（第 9 / 10 轮，轻量）

- **第 9 轮 `afa5a9f`**：B-22 注释对齐 —— `requests.js` 文件头已更新到第 8 轮口径（我逐行读过，属实；⚠️ 但它又落后于第 11 轮了，见 R11-C-02）；`docs/60` +22 行（U-16 等，存在）；A-17 云端哈希换线复验落在 `docs/80`（记录存在；云端数值我无法复验）。**没有发现"说了没做"**。
- **第 10 轮 `ddce6bc`**：详情页接单 / 填写区（`onAccept` / `onSaveFill`，`amount` 进 `updateOrder` 白名单 —— Q-53 负向对照在套件里绿）；完成复用 `oilRecord.add` 同一路径（`onCompleteFill`，没写第二条）；四页提速（`utils/cache.js` 按 openid 分键 + `ordersDirty` 脏标记 + `initialRenderingCache`，P-80 绿）。A 造的 6 条测试订单是**云端数据**，我离线看不到，只能转引 `docs/80` §二十三的记录。

---

## 明细

### R11-C-01 【建议改】红档"呈现"没按定稿走：定稿说"卡片底色"，实现是"左红条 + 红字"，且无用例锁呈现

- 位置：`utils/status.js` 的 `orderCardStyle`（`background:<三档>; border-left:8rpx solid <红|透明>; color:<红>`）；口径：`docs/76:256`（"样式明确走卡片底色（不是只红文字）"）、`tasks/round-11-a.md` A11-2/A11-4（"红档 = 卡片底色""未完成 / 实时欠款>0 → 卡片红底"）。
- 现象：alert 卡片**底色**仍是黄/白/透明三档，红色只出现在左侧 8rpx 竖条与文字上 —— 与定稿"底色"不符；且 P-83/Q-54 只断 `alert` 布尔和文案，**没有任何用例断"底色"**，所以 247 例全绿也盖不住这条。
- 期望：先由 X 拍一个呈现细节（`#D93025` 满底白字、还是浅红底配红字 —— 定稿只说了"色值不动 + 走底色"，没说深浅），然后 B 在 `orderCardStyle` 里给出红底数据、A 收口圆角/内边距/文字色（A11-2 已声明"有底色时圆角/内边距不塌"），并**加一条用例断底色**（P-83 顺带补一行即可）。
- 建议归属：**先 X 定呈现 → B（数据）+ A（样式收口）+ 用例**。

### R11-C-02 【建议改】`requests.js` 文件头又是旧口径（第三次复发：R3-C-01 / R8-C-01 家族）

- 位置：`pages/staff/requests/requests.js:14-15` —— ":14 订单卡直接显示六项：…**金额(收款+欠款)**…"（第 11 轮已改**三段：应收/已收/还欠**）；":15 …**红档 = 欠相关（含已清零）+ 未完成**，红色优先"（第 11 轮已**去掉"含已清零"**）。
- 现象：第 9 轮刚把这段注释对齐到第 8 轮口径，第 11 轮改了口径又没同步 —— 注释三度落后于实现。
- 期望：把 :14/:15 改成第 11 轮口径；并建议 X 在 B 的收工清单里加一条固定动作"**改口径必须同步页头注释**"（不然每轮都要 C 抓一次）。
- 建议归属：**B**（X 顺手也行）。

### R11-C-03 【建议改】`requests.js:509-510` `cache.markDirty('summary')` 连续重复两行

- 位置：`pages/staff/requests/requests.js:509-510`（同一句写了两遍，复制粘贴残留；第 10 轮的注释还留在第二行）。
- 现象：无害（幂等），但下一轮改缓存时容易只删一行、留下一行"幽灵逻辑"。
- 期望：删掉一行。
- 建议归属：**B**。

### R11-S-01 【存疑】"已结清不再长期红"只落了订单侧 —— 后台明细页的用户列表红条仍是 `settled > 0` 永久红

- 位置：`pages/admin/users/users.js:179` `const alertRow = debt > 0 || settled > 0;`（第 6 轮口径，本轮未动）
- 现象：需求方第 11 轮的反馈是"全是 red"，定稿说"已结清过的客户**不再长期红**"；B11-5 的字面范围只点名了 `oilRequest.alertOf` + config 注释 + `orderCardStyle`，**没点名用户列表的红条** —— 但后台明细页里每个结清过的客户仍挂着左侧红条，"全红"的观感在那里依旧存在。
- 期望：请 X 确认定稿是否覆盖用户列表红条；若是，`alertRow` 同步改成 `debt > 0`（一行），并补一条用例。
- 建议归属：**先 X 定范围 → B**。

### R11-S-02 【存疑】B10-9/B11-2 的字面读法下，register / record / summary / users 四页"该有返回箭头但没装"

- 位置：`B10-9` / `B11-2` 写"客户端三页与 index **不装**返回箭头"（言下之意其余页面装）；实际只有 `requests` / `detail` 两页有 `show-back`，`register / record / summary / users` 四页没有。
- 现象：P-81 只锁了"客户端三页 + index 不许有"与"废弃页不许接"，**没锁"其余页必须有"** —— 测试把宽松解释固化下来了。
- 期望：请 X 确认一句：这四个页（入口页 / 底部条页）**有意不装**返回箭头的话，在任务书里补一行"其余页可选择性安装"，把口径钉死；当前实现 UX 上说得通（这些页没有返回目标，装了反而跳回落地页）。
- 建议归属：**X**（定口径，不动代码）。

---

## 我没能验证的事（必须写）

1. **真机**：红底呈现（R11-C-01 正是差它验收）、三段金额排版、top-nav 全页观感与胶囊让位数值（`navbar.js` 的算法是订单页同源抽取，但真机上的 `getWindowInfo`/胶囊值没法离线验）—— 预览码 r11 已出（收口记录），验收未做。
2. **云端**：`oilRequest` 回下载哈希（本地 ACF1A3E6D520 与声称一致，云端半程无法复验）；A 造的 6 条测试订单（`docs/80` §二十三）是云端数据，离线看不到。
3. **云函数运行时行为**：全部结论来自静态阅读 + mock 套件（247 例绿）。
4. **第 9/10 轮补审的云端部分**：A-17 换线哈希、§二十三 6 条订单 —— 只核了记录存在，数值复验不了。
5. **红档"卡片底色"的最终深浅**：定稿没给色值组合（满底白字 vs 浅底红字），我按"需 X 拍板"处理，没有替需求方选。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-29 22:2x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`06337cf`**（代码基线 = `c7b3809`，已用 `git diff --stat` 核实两者代码一致）
工作区状态：审查开始时 `git status --porcelain` 为空；收工时只多出本报告 `tasks/review-r11.md`
