# 第 3 轮独立审查报告（C）

审的提交：**`d2ab171`**（第 3 轮收口：B 交付 + X 代做两条）；当前 HEAD = **`98448e2`**（只多一条"收口的账 + 派 C"文档提交，代码与 `d2ab171` 相同 —— `git diff d2ab171 98448e2 -- pages components utils tools app.wxss app.json` 空输出）
审查时间：2026-09-28 22:1x
审查范围：R2-C-02 底部条一行修（+P-57）／ R2-S-01 注册落加油页（+P-08）／ `scale-map.js` 与 `P-50/51/52` 重做 + `P-55/56` 新增／ 4 个页面 wxml 补类名／ X 在 `docs/70` §3.2.2 的"四条落地"声明

---

## 结论摘要

- **【必须改】0 条 ／【建议改】3 条 ／【存疑】1 条**
- **一句话：可放行。** 本轮的两个真修复（R2-C-02、R2-S-01）我全部**独立复现为已修**，X 声称的 P-57 负向对照也**核实为真**；`scale-map.js` 的"现解析"卖点我用自己的三个探针（毒化数值 / 复合选择器 / 逐元素抽查）**逐条验证成立**，没有找到"口径等于口径"的循环论证。剩下的 3 条建议改全部不阻塞（一条注释自相矛盾、两条文档/工具盲区）。

---

## 一、开工三件事（命令 + 原始输出）

```powershell
$ git log --oneline -4
98448e2 X：第 3 轮收口的账 + 派 C 审第 3 轮
d2ab171 第 3 轮收口（B 交付 + X 代做两条）：适老测试做实 + R2-C-02 修好 + 注册落加油页
e113a4f X：真机四项与管理员账号入账 + 字号"以后可能改"变成设计约束（口径单一来源）
835871b X：C 第 2 轮审查入库 + 分诊（R2-C-02 真 bug → B）+ 修 X 域文档 + 第 3 轮任务书追加

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；8 个套件全过（越权 18 / 功能 19 / 页面 54 / 服务 11 /
         申报 30 / 记录 27 / 探针重试 7 / 配置契约 11）
  [PASS] == 6. Secret scan == → Select-String fallback（第 3 轮继续有效）
  [WARN] shiftList|all, shiftList|add 无页面调用（排班废弃，已知）
  FAIL=0  WARN=1     RESULT: offline checks passed

$ node tools\local-test\run-pages.js
  P-08 PASS … redirect=/pages/user/request/request
  P-50 PASS 油量=40/700(app.wxss:127) 余量=40/700 提醒=32/32 标签=3个/min32 保存=40
  P-51 PASS 低于36的可点=无 撤销=36 搜索=36 启用停用=36
  P-52 PASS 9 个在用页面全部达标（实际值，来自 app.wxss 解析）
  P-55 PASS 篡改后油量=24rpx/加粗700 audit.ok=false
  P-56 PASS 规则=41 问题=无 …
  P-57 PASS picked=ledger fallbackJumped=1(/pages/finance/summary/summary) realJumped=0
  PAGE PASS=54  FAIL=0  (total 54)
```

与 X 给的基线（`FAIL=0 WARN=1`、`PAGE 54`）一致。

---

## 二、逐项核对（任务书 1️⃣~5️⃣）

### 1️⃣ R2-C-02 修没修好 —— 已修，且负向对照属实

**代码**：`components/bottom-nav/bottom-nav.js:118` → `if (!hit || hit.key === this.data.active) return;`（旧判据 `hit.selected` 已移除）。

**我的复现**（项目自带 mock，未改文件）：

```
$ node -e "…wxMock…nav('admin','record') → 点高亮格…"
admin@record 高亮=ledger 点它 -> navCalls=1 url=/pages/finance/summary/summary   ✅ 点得动了
user@fuel 真当前格 点 fuel -> navCalls=0                                          ✅ 真当前格还是不动
```

**X 声称的负向对照（"换回旧判据 P-57 会红"）—— 我核了，是真的**：在内存里用旧判据（`if (!hit || hit.selected) return;`）重跑同一场景：

```
旧判据(hit.selected) 点高亮格 -> navCalls=0（P-57 断言 fallbackJumped===1 → 必红）
```

机制成立，与 X 在 `docs/70:110` 写的 `P-57 FAIL (fallbackJumped=0)` 吻合。
⚠️ **但发现一处注释与代码自相矛盾**，见 R3-C-01。

### 2️⃣ `scale-map.js` 的"现解析"是不是真的 —— 真的（三个探针全过，无循环论证）

**探针 A · 毒化数值（我的，独立于 P-55）**：

```
$ node -e "…createResolver(把 .fs-40 的 40rpx 换成 24rpx 的 app.wxss 副本)…"
changed=true
poisoned 油量 size=24 weight=700 src=app.wxss:127          ← 解析值立刻掉到 24
audit.ok=false problems=.fs-40 期望 40rpx，实际 24rpx @app.wxss:127
```

**探针 B · 复合选择器不被静默跳过**（内存里给 CSS 追加 `.card .fs-40 { font-size: 12rpx; }`）：

```
audit.ok=false
PROBLEM: 解析器不认识的选择器（可能漏算）：.card .fs-40 @app.wxss:160
PROBLEM: 最后一条 font-size 规则不在"适老字号刻度"段：.card .fs-40 @app.wxss:160
```

→ `audit()` 声称的"列出来、不静默跳过"**成立**。

**探针 C · 逐元素抽查（解析器 vs 手算 CSS 级联）**：

```
user/home      [item.amountText] -> view fs-40+fw-700      size=40 weight=700  ✓
user/home      [当前余量约]      -> block（无类，沿链继承） size=32            ✓
staff/requests [待接]            -> view muted+fs-32       size=32            ✓
admin/users    [结清]            -> tag+tag--warn+tag--xl  size=36            ✓
user/service   [item.name]       -> view fs-32             size=32            ✓
staff/record   [写过的]          -> card__title+fs-40      size=40 weight=600 ✓
register       [完成注册]        -> button btn+btn--lg     size=40            ✓
```

继承链算得对（`<block>` 无类继承父级 `.muted .fs-32` 的 32rpx，与真实渲染一致）。

**循环论证排查（任务书点名问的）**：`FLOOR` / `SCALE_REQUIRED` 是测试文件里的常量，比对对象是**从 `app.wxss` 现解析出的值** —— 两个来源，不是口径等于口径；探针 A 证明两者一旦分叉立刻红。唯一需要人盯的锚点是"测试常量 ↔ `docs/72` B8"：将来需求方改字号（他们说"以后可能改"），要**同时**改 `app.wxss` 和 `scale-map.js` 的两组常量 —— 这是设计意图（单一来源），我在"没能验证"里记了一笔提醒。

### 3️⃣ P-50/51 是不是真断"实际生效字号" —— 是，沿继承链算实值

- P-50 断言油量 `40/700`、余量 `40/700`、提醒文案 `≥32`、标签 `min 32`、保存按钮 `≥36` —— 全是从 `app.wxss` 解析 + WXML 继承链算出来的值，且带出处（`app.wxss:127`）。
- P-51 扫 9 页所有带 `bindtap` 且有文字的元素，要求 `size ≥ 36` —— 当前 `低于36的可点=无`。
- P-52 扫 9 页正文 ≥32 / 卡片标题 ≥40 / 按钮 ≥36 —— 全部达标。
- 我另跑一条独立扫描："9 页里**含数字的文字**且 <40rpx 的元素" → **空结果**（当前没有任何关键数字低于 40）。
- **残余近似边界**见 R3-S-01（任务书要求写明"差在哪"）。

### 4️⃣ 回归面

- **4 个页面 wxml 补类名**（`git show d2ab171 -- *.wxml` 逐行核对）：`users.wxml` 结清 `tag--lg→tag--xl`（`tag--warn` 语义类保留）、`requests.wxml` 筛选 `tag--lg→tag--xl`（`bindtap` 保留）、`record.wxml`「写过的」`fs-36→fs-40`、`service.wxml` `{{item.name}}` 补 `fs-32` —— **没有改错元素、没有删掉语义类**。自检第 7 项（每类都有定义）与第 10 项（标签/花括号/组件引用配平）均 PASS。
- **注册落地链**：`register.js:73` → `/pages/user/request/request`；`index.js:61` 用户（含脏值）→ 加油页，未注册 → 注册页（`index.js:35`，P-04 PASS）。全仓扫 `/pages/user/home/home`：只剩废弃页 `workbench.js:37` 一处（无入口），**没有别的分支写死主页**。
- **P-08 是不是迁就实现？不是** —— 口径依据是需求方"用户第一页就是加油"（`docs/70` §3.2.2 与 `docs/76` B-19/B-20 都有记录），P-08 的用例名也改成"lands on 加油 (用户第一页口径, R2-S-01)"并加了出处注释；这是口径变更同步用例，不是把绿改绿。

### 5️⃣ 核 X 的"四条落地"声明 —— 全部属实

`docs/70:103-112` 声称的四条：`scale-map.js`、`P-50/51 实值`、`P-55 检查器自检`、`P-56 刻度对账` —— 逐项在 `d2ab171` 里（`git show --stat d2ab171` 有 `tools/local-test/scale-map.js | 276 +` 与 `run-pages.js | 250`），文件内容与本报告第二、三节核过的行为一致。**没有"说了没做"。** 附带的 P-57 负向对照声明也核实为真（第二节）。

---

## 明细

### R3-C-01 【建议改】`bottom-nav.js:116` 的注释与代码**自相矛盾**（注释说"不能判 X"，代码判的正是 X）

- 位置：`components/bottom-nav/bottom-nav.js:115-118`
- 现象：

  ```
  115: // 找不到、或点的就是**当前页那一格**：什么都不做（不抛错、不重建页面）。
  116: // ⚠️ C 第 2 轮 R2-C-02：这里**不能**判 `hit.key === this.data.active` —— 兜底高亮时"被选中"的是
  117: // 角色第一格，它并不是当前页；用 selected 去挡，会让那一格**点不动**。
  118: if (!hit || hit.key === this.data.active) return;
  ```

  注释说的是"**不能**判 `hit.key === this.data.active`"，下一行代码判的**恰恰是这个**。作者的意图明显是"不能再用 `hit.selected` 挡"（117 行的后半句就是解释），但字面上写反了。
- 期望：注释改成"这里**不能**再用 `hit.selected` 挡（兜底高亮 ≠ 当前页），只能判 `hit.key === this.data.active`"之类与代码一致的话。**改注释，别改代码** —— 代码是对的（P-57 锁着）。
- 建议归属：**X**（这笔是 X 代做提交的，改注释一行即可）。严重性不高，但这类"注释和代码打架"是最容易让下一个维护者"按注释把代码改回去"的雷（那会直接复发 R2-C-02 这个真 bug）。

### R3-C-02 【建议改】`docs/80:420` 注册行还写"800ms 后跳用户首页"，本轮已改成跳加油页

- 位置：`docs/80-verification.md:420`（页面用例总览表里 P-06~P-08 那一行）
- 现象：原文"成功后写入全局角色并在 800ms 后跳**用户首页**"；实际行为（`register.js:73` + P-08）已是 `/pages/user/request/request`。
- 证据：`docs/80:420` 原文；`node tools\local-test\run-pages.js` 的 `P-08 PASS … redirect=/pages/user/request/request`。
- 期望：把"用户首页"改成"加油页"。其余历史段落（如 `docs/80:177` 的旧闭环记录）属于当时的快照，可不动。
- 建议归属：**X**。

### R3-C-03 【建议改】刻度解析器只读 `app.wxss`，**页面级 `.wxss` 完全不参与**（今天无损，将来会静默漏算）

- 位置：`tools/local-test/scale-map.js:21-22`（只有 `APP_WXSS` 一个输入）、`tools/local-test/run-pages.js:1068`（`scale.appResolver()` 不喂页面 wxss）
- 现象：`scanWxml` 对每个元素算字号时只查 `app.wxss` 的规则；页面级 `.wxss` 里的 `font-size` 会被当不存在。`audit()` 也只审 `app.wxss`。
- 证据：全仓扫 `pages,components -Recurse *.wxss | Select-String font-size` → 当前**只有** `pages/workbench/workbench.wxss:11`（`.btn--hero` 46rpx），而 workbench 已废弃、不在 `SCALE_PAGES`（`run-pages.js:1052-1063` 明示排除）→ **今天无损**。但将来任何在页级 `.wxss` 写字号的人，都不会被任何测试提示。
- 期望：二选一 —— ① 让 `P-56`/`audit` 也扫一遍在用的 9 个页面的 `.wxss`（发现带 `font-size` 的规则就报"页级字号需收进 app.wxss 刻度段"）；② 或者干脆在 `docs/76` 把"页级 `.wxss` 不许写 `font-size`（归 A）"写成一条口径。①更自动，②更省事。
- 建议归属：**B**（改工具，①）或 **X**（立口径，②）。低优先，不阻塞。

### R3-S-01 【存疑】离线静态解析的**剩余近似边界**（任务书要求写明"差在哪"）

- ① **绑定值里的数字无法静态识别**：`{{item.amount}}` 这类文本在 WXML 里是模板串，解析器看不到运行时数字，所以"关键数字 ≥40 且加粗"的断言**只能靠人工点名的元素清单**（P-50 只点了 home 的油量/余量两个；其它页的关键数字靠 P-52 的正文下限间接兜着，没有逐元素断言）。我扫过"含字面数字且 <40"的元素为空，但**绑定值**这条路静态工具天生走不通。
- ② **组件内部不参与体检**：`components/bottom-nav/bottom-nav.wxml` 的文字标签（`NAV.labelSize`=32rpx）不在 `SCALE_PAGES` 里；它由 `utils/config.js` 驱动，与 `app.wxss` 无关。当前 32rpx 是否够，属"字号以后可能改"的需求方口径，不评。
- ③ **`@media` 与内联 `style`**：`parseRules` 不支持 `@media`（今天仓库里没有；若将来出现，解析结果会错乱且**不一定**被 audit 抓住）；内联 `style` 页面侧目前为 0（有 A-13 收口），但解析器对它的存在**无感知**。
- 综上：这套工具的结论精确度 = "**只要字号规则都写在 `app.wxss` 的两种选择器形态里，且关键数字都进了 P-50 的清单**，它就和真实渲染一致"。前两条有 `audit()` 兜底（不认识就报），第 ① 条只能靠人每次加新页面时同步补清单 —— 建议把这条写进 `run-pages.js` 顶部的注释，让"补新页要补体检清单"成为固定动作。

---

## 我没能验证的事（必须写）

1. **真机四项**：需求方已人眼确认通过（`docs/80` §十一，缺的只是机型/截图）。我只转引，没有真机条件，**不算我验过**。
2. **DevTools 编译 / preview**：没跑（与前两轮同理由：本机 `cli.bat` 存在但 `:9420` 无监听，我只读不构建）。
3. **云函数运行时行为**：只做静态阅读，未部署、未调真实环境。
4. **P-57 负向对照的"原样跑法"**：我用的是**内存模拟旧判据**（旧逻辑 → `navCalls=0`），没有真的把文件改回旧判据再跑一遍套件（C 线不改文件）。机制等价，但"改文件跑一遍"这一种我没做。
5. **`FLOOR`/`SCALE_REQUIRED` 与 `docs/72` B8 的锚点一致性**：两组常量目前与 B8 的"正文 32 / 关键数字 40"一致，但**没有机器检查**把这两组常量对回 `docs/72` 原文 —— 将来需求方改字号时若只改了 `app.wxss` 忘了改测试常量，`P-56` 会红（好事）；若改了口径但 `docs/72` 忘了同步，没有任何东西会提示。这一环是文档纪律，不是代码能兜的。
6. **工作区状态**：审查期间 `docs/80-verification.md` 有 **+141 行未提交改动**（非我所建，应是 A 在写第 3 轮复核/真机补记）。我的全部结论取自 HEAD 干净文件；该改动如何与本报告交互未验。

---

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-09-28 22:1x
被审基线：`git -C C:\Users\180423\WeChatProjects\miniprogram-7 rev-parse --short HEAD` → **`98448e2`**（代码基线 = `d2ab171`，已用 diff 核实两者代码一致）
工作区状态：收工时除本文件外，存在他人未提交改动 `M docs/80-verification.md`（+141 行），请 X 收口时处理
