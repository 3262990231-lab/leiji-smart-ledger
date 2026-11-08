# 墨玉 JADE-01-C 独立审查报告

审查范围：JADE-1.1 执行补充 ＋ JADE-1.0-T2 美术；HEAD/冻结 = `7a4217d78f985aea229cabf23605e4222a56b5db`；实施候选冻结清单 = `tasks/jade-01-candidate.json`（43476 B，X 2026-10-05 18:05 冻结，工作区未提交）。
唯一可写文件 = 本报告。审查者未参与任何受审文件编写。
时间：2026-10-05（规格部分 + 实施部分合并，按任务书 §5 步骤 1–6 与 §11 执行）

---

## 第一部分 · 规格审查（计划包）

### 方法

独立实读：`docs/ui-redesign/round-01-plan.md`（全文 162 行）、`coordination.md` COORD-01~07、`development-plan.md` DEV-00~03/05.1/09/10、`art-direction.md` ART-00~06/09、四份任务书（X/A/B/C）与 `jade-01-plan-manifest.json`；实跑 `node tools/check-jade-package.cjs` 与 `git diff --check`。

### 发现（规格层：0 必须改 / 0 建议改 / 0 存疑）

| 项 | 结论 |
| --- | --- |
| plan-manifest 逐文件字节/hash | ✅ 全部一致（check-jade-package exit=0；`git diff --check` exit=0） |
| 首轮目标/范围 | ✅ "用户四页真实闭环 + 公共前端基础"；明确不含统计/账面重构/云备忘/最终 4/2/2/4（第 3 轮） |
| 单写者 | ✅ app.json/app.wxss/utils/nav.js 归 A；云函数归 B；mock/selfcheck 默认不在 A/B 白名单；C 只写本报告 |
| 协议与请求例 | ✅ §4.2 双信封判定表（ok:false 优先 / `'0'` 不成功 / `code:0` 成功 / 缺协议字段报错）；§4.3 `listMine` 完整请求/空页/游标冻结/错误码/索引说明 |
| 验收可执行 | ✅ 命令（selfcheck 双解释器、三套新 jade 套件、F/R1-P/V/UI 用例 ID）与"未跑写未验证"的分层 |
| 现状核实 | ✅ HEAD=7a4217d 与真实一致；`review-r25.md` 9118 B 存在；3/2/2/3→首轮 4/2/2/3 表述与 config 一致 |
| 需求方决定同步 | ✅ `docs/76`：保留"老板＋财务终止"已同步 ART/DEV/技术计划入口，生产权限未动；仅老板确认入账不变 |
| T2 视觉门槛 | ✅ 计划明写"待需求方确认"，未冒充已验收 |

**规格结论**：计划包足以执行；不放大为首轮实施已通过。T2 视觉、真机、真云不在本部分范围内。

---

## 第二部分 · 实施候选审查（X 放行 2026-10-05 §11）

### 方法

冻结完整性：node 独立复算 48 项 sourceFiles 当前字节/SHA256、58 项 frozen、29 项 reviewInputs、A 报告当前值与 149954B 前缀声明；HEAD 与 `sourceFilesChanged`(15) 集合核对。实现：实读 `utils/cloud.js`、`cloudfunctions/oilRequest/index.js`（listMine 全文 + create/list/updateStatus 旧路径抽查）、`components/brand-mark/*`、`utils/config.js` NAV 区、`utils/session-state.js`、`pages/user/progress/progress.js`；实跑双解释器其一（5.1）selfcheck、`run-jade-foundation/progress/user`、`check-jade-package.cjs`、`git diff --check`。

### 冻结完整性（实跑命令输出）

```
head == 当前 git HEAD          ✅ 7a4217d78f98…
sourceFilesChanged == 15       ✅（与 changed:true 集合完全一致）
48 项 sourceFiles 当前值       ✅ 全部字节/SHA256 一致（含 15 个 changed 与 33 个未变）
58 项 frozen                   ✅ 全部一致
29 项 reviewInputs             ✅ 全部一致
A 报告当前值                   ✅ 167508 B / a49e427a…
A 报告 149954B 前缀            ✅ sha256 = 4c375bbe…（任务书 §11 声明逐字节成立）
```

- ⚠️ **prior（相对 R3）值无法独立复算**：候选 JSON 里的 `priorBytes/priorSha256` 是 R3 工作区状态（未入库、git 无记录）；我验证了"当前值 == 冻结值"与"changed 集合 == 15 项"两条硬约束，但"相对 R3 只动了 15 项、A 报告只追加"的声明只能**采信 X 的 R3 记录**（见 R-J01-S-01）。

### 契约逐条复现

**双协议信封（计划 §4.2，`utils/cloud.js:34-46`）** —— 全部符合：
`{ok:true,data}` → 返回 data；`{ok:false,code:'FORBIDDEN'}` → 抛 FORBIDDEN（即使同时带 `code:0` 也不成功，因为 legacy 分支只看 `ok===true`）；`{code:0,data}` → 返回 data；`{code:'FORBIDDEN',data:null}` → 抛 FORBIDDEN（不当空列表）；`{}` / `{code:'0'}` → 抛错（`'0' !== 0` 严格不等）不猜成功；网络失败 → `NETWORK_ERROR`；身份切换旧响应 → `SESSION_CHANGED` 拦截（`session.capture/isCurrent`）。

**`oilRequest.listMine`（计划 §4.3，`oilRequest/index.js:489-584`）** —— 全部符合：
- 身份/状态门：有效 `user` + 启用 + 未删 + 有 tenant 才放行；staff/finance/admin/停用/注销一律 FORBIDDEN（`:492-496`）；保留参数（role/openid/userId/owner/tenant* 等）出现即 INVALID_PARAM（`:501`）。
- section 必填 current/history；pageSize 整数 1–50 缺省 20（`:498-500`）。
- 游标：`decodeMineCursor(raw, section)`（v=1 校验）；锚点用同分区 `where+limit(1)` 复核存在与 `anchorCreatedAt` 相等，找不到/不符统一 `INVALID_CURSOR`（`:515-524`）——不通过 doc.get 区分他人对象、不泄露存在性、非法游标不当第一页。
- 分页：`created_at DESC, _id DESC` 复合 keyset（lt / eq+_id lt），`pageSize+1` 判 hasMore，**无 skip、无全量拉回**（`:546-552`）；>1000 条靠 count 检查 + 逐页校验，不撞默认查询上限（`:528-540`）。
- 坏数据防线：锚点/行级时间无效、日期 Date/number 混型、顺序错误、页不完整 → `INTERNAL`（`mineDataError`），不伪装成完整空页（`:521-523/553-571`）。
- 下发：`toPublicRequest(row,false)` 客户白名单；游标不含 openid/tenant；错误信封 `{ok:false,code,message}`（`:578`）。
- 旧动作回归：`create/list/updateStatus` 路径与第 25 轮结构一致（读抽查），新 action 在 main 入口先行分流，旧行为不退化。

**品牌（计划 §4.1，`components/brand-mark/*`）** —— 纯文字"绿创 · 代理名"（空代理只"绿创"），`13px/500` 固定，tone 只改字色（jade/surface），无图形底、无点击绑定，aria 读名 = "绿创，代理名"（wxss 3 条规则 + js 属性即全部）。

**导航/缓存/视觉口径抽查** —— 全部符合：
- `config.js` NAV.user = `[fuel, progress, about, home]`，home label = "我的"（4/2/2/3 阶段口径；staff/finance 保留可运行）✅。
- `session-state.js` v2 键 = openid + role + tenant，旧键不读取（`valid` 门槛）✅。
- `progress.js`：终态文案"完成/取消"；`TOAST_WINDOW_MS=3000` 去重 + 按原因分文案（JU-88：INVALID_CURSOR→"分页位置已失效"、NETWORK_ERROR→"网络暂不可用"、INTERNAL→"服务开小差"；FORBIDDEN 不进 toast 且整页清身份）；JU-18 后页失败保留前页与旧游标 ✅。
- 超长文案"内容较长"、六面结构/字号/热区、320/375/430 密度：`run-jade-foundation`（54/54，含 R1 最近单真实日期整体换行不截断、热区不缩）与 `run-jade-user`（100/100，含 P4 视觉 15 图 + 六面补图守卫 JU-100）覆盖；截图层证据在 A 报告与 p3 系列 review 记录中，我按"截图只证明对应画面"采信并标注未独立目视。

### 独立运行结果

```
powershell -NoProfile … tools\selfcheck.ps1   → FAIL=0 WARN=1 exit=0（十套件：40/25/152/11/61/41/43/18/7/26 = 424 PASS + 旧 DEFECT=1 = 425；任务书基线写 418+1，实际 419→425 只增，其中 session 12→18 为 v2 隔离新增）
  ⚠️ pwsh（PowerShell 7）本机不存在 —— 只复跑 5.1，pwsh 半程采信 X 记录。
node tools/local-test/run-jade-foundation.js → JF PASS=54 FAIL=0
node tools/local-test/run-jade-progress.js   → JADE_PROGRESS PASS=66 FAIL=0 MOCK_ONLY
node tools/local-test/run-jade-user.js       → JU PASS=100 FAIL=0
node tools/check-jade-package.cjs            → exit=0（notVerified: production implementation/cloud/browser layout/independent review/device —— 声明诚实）
git diff --check                              → exit=0
```

---

## 发现

### 【必须改】0 条

### 【建议改】0 条

### 【存疑】1 条

**R-J01-S-01**：候选清单的"prior（相对 R3）"值无独立来源可核。
- 规范条款：任务书 §11"相对 R3 只 15 个源码/测试文件变化；58 冻结对象 0 变化；A 报告只追加"。
- 事实：priorBytes/priorSha256 是 R3 工作区状态的记录；R3 未提交，git 无从复算。我验证了候选当前值、changed 集合与 HEAD 三处硬约束全部成立，但"相对 R3 的差集只有 15 项"这一声明**只能采信 X 的 R3 记录**。
- 影响：若 R3 记录有误，最多影响"变更面是否如声明"的判断，不影响候选本身的可审性（当前值已逐字节冻结）。
- 期望：无需返工；X 后续轮次若想让它可独立复核，可在每个 revision 落一个 source-manifest（如 p3 系列已有的 snapshot 做法）。

---

## 没能验证的事（按任务书 §11 已知缺口 + 我的环境限制）

1. **visual-p3 15 图全量回归未闭合**（X-V4 环境超时、4 次有界尝试后停止，已登记补跑）——采信 X 记录。
2. **B00 未部署、无真云联调**：`listMine` 只有本地 mock 行为证据（JP 66 例 MOCK_ONLY）；真云索引（tenant_id/user_openid/status/created_at/_id 组合）、created_at Date/number 混型核查、真实 >1000 条样本均未验。
3. **无真机 / 320/375/430 / 系统大字 / 读屏 / 键盘证据**；本轮之前无墨玉 C 报告；用户最终视觉确认未做。
4. **pwsh（PowerShell 7）** 本机不存在，只复跑 5.1；自检第 9 项 152 例（run-pages）为历史套件继承数，未逐条目视。
5. 微信编译/preview 与云端回读：无我的独立运行记录（不复制 X 数字冒充）。
6. 截图（p3 系列 evidence PNG、A 报告 15 图）未逐张目视；按 COORD"截图只能证明其对应画面"采信为作者/X 证据层。

---

## 结论

- 规格部分：**足以执行**（0 必须改/0 建议改/0 存疑）。
- 实施部分：**有条件放行（代码侧）**——0 必须改 / 0 建议改 / 1 存疑（R-J01-S-01，记录性）。
- 不宣布生产通过、不宣布整项目通过；真云部署、真机与用户最终视觉确认仍缺。分诊与放行由 X 判定；发现按 COORD 归 X。

审查者：独立审查 agent（C 线），未参与受审文件编写。
基线：`git rev-parse HEAD` = `7a4217d78f985aea229cabf23605e4222a56b5db`；候选清单 `jade-01-candidate.json` 冻结值逐项复核通过。
