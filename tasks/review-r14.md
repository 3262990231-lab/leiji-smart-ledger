# 第 14 轮独立审查报告（C）

审查基线：第 14 轮任务书准备 `178b2c9` → B `ed540f3` → A `9bcfe88` → 文档收口（`6fb241b` / `138c8d7` / `0f935e9`）；开审时 `git log --oneline -1` = **`0f935e9`**（`git diff 9bcfe88..HEAD` 只含 docs 与任务书，无代码）
审查时间：2026-10-01 16:0x
审查范围：① 手工账第二笔写入修复（`manual_` 唯一键 / 旧数据兼容 / 防注入）② 绿色主按钮 + ghost 去蓝 ③ 三张用户图标 + 88×88 透明点击盒 ④ 四笔测试收入与排行前三/展开第四行 ⑤ 云端 / preview / 真机证据分级是否诚实

---

## 结论摘要

- **【必须改】0 条 ／【建议改】0 条 ／【存疑】1 条**
- **一句话：可放行（代码侧）** —— 五块交付与任务书列出的攻击面我全部独立复现通过；证据分级检查：X 的云端写入闸门记录完整且本地哈希逐字节对上、真机"人眼验收 + 设备信息未采集"分层如实。唯一一条存疑是 R14-A-01（A 曾观测到流水 120→4 恢复异常）**没有根因**、按"多次未复现 + 需求方真机未报告"关闭 —— 证据链诚实，但建议上线后保留观察。

---

## 一、命令与原始输出

```powershell
$ git status --porcelain    （空）
$ git log --oneline -1      0f935e9 docs: record round 14 device acceptance
$ git diff --stat 178b2c9..HEAD   23 files, +700 / −93（代码只含 ed540f3 + 9bcfe88）

$ powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
  [PASS] 12 项静态检查全过；十套件 18/20/89/11/58/41/26/10/7/19（含 DEFECT=2 → 301 个结果）
  [WARN] shiftList|all, shiftList|add 无页面调用（旧已知）
  FAIL=0  WARN=1   exit=0
  ⚠️ pwsh（PowerShell 7）本机仍不存在 → 我只跑了 5.1；X 在 docs/80 §28.1 记录了两解释器都跑过（FAIL=0 WARN=1），我无法独立复跑 pwsh 那一半。

$ node tools\local-test\run-ledger.js   → FEATURE PASS=26  FAIL=0   （第 13 轮是 21，+5：L-22~L-26）
$ node tools\local-test\run-pages.js    → PAGE PASS=89  FAIL=0     （+3：P-91/92/93）
$ node tools\local-test\run-session.js  → PAGE PASS=10  FAIL=0
$ Get-FileHash 三张图标 → 与任务书 §三 逐一相同（见 §三）
$ Get-FileHash cloudfunctions\ledgerList\index.js → 11AB790DE774DDE2…（21329 B）＝ X 声称的云端哈希 ✅
```

---

## 二、五块交付逐条（我的探针 + 行号）

### ① 手工账第二笔写入修复 —— 全过

```
$ node <临时目录>/r14probe.js
[1]  伪造 settlement_key/confirmed/created_by_openid/openid → 全部不写入；
     服务端键 manual_3790b782…（55 字符 = 'manual_' + 48 hex）✅
[2]  连续两笔 addManual：总数=2、键不同=true ✅（唯一索引不会再杀第二笔）
[3]  旧缺 key 手工账：detail=OK update=OK、key 仍为 undefined（修改不补写/覆盖）✅
[4]  settleDebt 幂等不退化：首次 ledgerCreated=true、键=debt_doc_openid_u1_80000；重复 cleared=0、总数=1 ✅
[5]  list/detail 下发扫描：manual_ / debt_ / openid 全部 false ✅
```

- 实现：`manualSettlementKey()` = `'manual_' + crypto.randomBytes(24).toString('hex')`（`ledgerList:233-237`），**只从服务端随机源生成、不含 openid、不读 event**（修复的就是"第二笔手工账撞唯一索引 null"）。`debt_` 确定性键与事务幂等原样保留。配套用例 L-23~L-26 全部行为级。

### ② 绿色大按钮 / ghost 去蓝 —— 全过

- `app.wxss`：`.btn` → `background:#7eda84; color:#1f2329`（绿底黑字）；`.btn--ghost` → `#f6fff6` 底 + `#1f2329` 字 + `2rpx solid #2f7d36` 绿边；`:active` / `[disabled]` 四态齐备。
- **全仓 wxss 扫描 `#1f6feb` → 零命中**（pages/components/app.wxss 都没有）—— 蓝色已彻底离开按钮体系 ✅。
- 适老尺寸未退化：`.btn` 基准与 `btn--lg(40rpx)/btn--xl(44rpx)/btn--md(36rpx)` 尺寸类**原样未动**，P-93 断言"主操作继续用 btn + 尺寸类、页面无新增蓝色内联样式" ✅。

### ③ 三张图标 + 88×88 透明点击盒 —— 全过

```
switch.png     200×200  3524B  3A11CDB0B3AD06AEC25005F468AF2CE6C3376DE244BD4E1D2E9EAFFF80607720  ✅ 与任务书一致
month-prev.png 200×200  2423B  F8F5E8C7E625D91CCED07B25045936A842BD642DA3A08EC1AE1B2D6DE942460B  ✅
month-next.png 200×200  2384B  A2C516A3AE662A1641B5692D4A042211B7CF12C58C5B24EFAA1E012ACE6A4684  ✅
```

- 接线：完整与**折叠**统计区都有 prev/next 月份箭头（`summary.wxml`，两态都能切月）；排行维度与待确认返回改图标；**动作文字已消失**，只剩状态文字（"收入排行 · 用途/门店"）✅。
- 点击盒：`.ledger-month-arrow` 与 `.ledger-rank__head > .tag` / `.ledger-pending-banner > .tag` 均为 **88×88rpx、`background:transparent`、`border:0`、`box-shadow:none`、无圆角**；`:active` 只降透明度（0.62）；图标 56rpx（88 − 16×2 padding）✅ —— 无白/灰大框、无胶囊底、无边框阴影（P-92 锁接线，A 的截图 + X 人眼复核在 `docs/80` §二十九）。
- 可访问名称：三个图标按钮都有 `aria-label`（"上个月 / 下个月 / 切换收入排行维度 / 返回已确认流水"）✅。

### ④ 四笔测试收入与排行 —— 云端证据完整（X 记录，本地侧我核对一致）

- `docs/80` §28.4：四笔 `2026-10` 已确认收入**只经 `ledgerList.addManual` 正式接口写入**（加油 4 / 灶具 3 / 报销 2 / 其他测试 1），第二次运行同脚本按备注回读 `recovered=true`、**不重复创建**；回读 `categoryRanking=加油4/灶具3/报销2/其他1`、`storeRanking=7/3`、`oldManualReadable=true` —— 排行前三 + 展开第四行 + 维度切换的数据基础齐备（`docs/76` R14-U-05 记"前三/展开/收起与维度往返通过"）。
- 集合探针：`users/shifts/oil_records/requests/ledger_entries` 全部 `-502003 Permission denied`（§28.3）✅。
- 部署：`ledgerList` 回下载比对 index.js 21329 B `11AB790DE774…` MATCH、package.json `E13F150A…` MATCH、`node_modules` 存在（`--remote-npm-install` 落地）✅ —— **本地哈希我独立复算与声称完全一致**；云端回下载这一半是 X 的记录，我无云访问不能独立重跑（写进"未能验证"）。

### ⑤ 证据分级诚实性 —— 通过

- A 的 120→4 异常：`docs/70` R14-A-01 同时保留了"A 观测到 120→4"与"X 清空会话后按同路径多次复测均恢复 120/折叠、需求方真机'已验收'且未报告"两组证据，并注明"原始差异证据保留" —— **没有只抄任一方结论** ✅。
- 真机两层写法："需求方人眼验收已通过；机型 / 系统 / 微信版本未采集"（`docs/76` R14-A-02、`docs/70` 变更记录）—— **没把设备信息缺失写成无人验收，也没冒充完整设备报告** ✅。
- `docs/80` §28.5 边界："未验证：A 样式、DevTools preview、第 14 轮真机、机型信息、R13-S-01 真实欠款事务" —— 分级如实 ✅。

---

## 明细

### R14-S-01 【存疑】R14-A-01（流水位置 120→4 恢复异常）没有根因，按"多次未复现 + 需求方真机未报告"关闭

- 位置：`docs/70` R14-A-01 行；现象出处 `docs/80` §二十九（A 的一次 DevTools 自动化观测）。
- 现象：A 观测到"四行排行展开 → 实际滚动约 120 → 切订单 → 返回账面"后流水位置从 120 变 4、折叠态回到展开；X 清空会话后按同路径多次复测**均恢复 120/折叠**；需求方扫最终预览"已验收"且未报告该问题。两边的原始记录都保留了（证据链诚实，✅）。
- 但：**没有任何一处给出根因** —— 是自动化工具的时序假象、还是 `session-state` 的某个真实竞态（例如 onHide 保存与滚动事件到达顺序），没人解释。当前"关闭"的依据是"不复现 + 真机无反馈"，不是"已定位"。
- 期望：上线后把这条留在观察清单（`docs/76` 已有观察项区）：若真机再报"切页返回位置不对"，第一件事是给 `session-state` 的写/读各打一条带时间戳的日志（不记敏感数据），拿得到根因再修。
- 建议归属：**X**（观察项，不派活）。

---

## 我没能验证的事（必须写）

1. **云端回下载比对**：本地侧哈希与字节数与 X 声称完全一致（`11AB790DE774…` / 21329 B 我独立复算），但"云端回下载"这一半我没有云环境访问权，只能采信 `docs/80` §28.2 的记录（含 CLI 命令、下载路径、MATCH 表格）。
2. **真机**：需求方人眼"已验收"是 X 记录的口述结论；我无真机。机型 / 系统 / 微信版本**仍未采集**（X 已在文档如实标注）。
3. **pwsh 解释器**：本机无 PowerShell 7，我只复跑了 5.1（FAIL=0 WARN=1）；pwsh 那一半依赖 X 在 `docs/80` §28.1 的记录。
4. **DevTools 预览**：最终 preview 225935 B、二维码 SHA256 `D1652FC1…` 是 X 的候选证据，我不能以它替代真机。
5. **R13-S-01（真实欠款结清事务 + 双开并发）**：`docs/80` §28.5 明列"未验证"，本轮仍未补 —— 该项与第 14 轮无关，但仍在欠账清单上。
6. **唯一索引在真云上的实际行为**：`manual_` 随机键从机制上不会再撞（24 字节随机），但真云 `settlement_key` 唯一索引的创建与两笔连续写入只在 X 的云端记录里（§28.4 四笔写入成功可作为旁证）；mock 无真实索引。

---

## 结论

**可放行（代码侧）**：0 必须改 / 0 建议改 / 1 存疑。第 14 轮整轮完成由 X 判定（C 不自行宣布）。

审查者：独立审查 agent（C 线 · DeepSeek Harness，**非被审代码作者**）
审查时间：2026-10-01 16:0x
被审基线：`git rev-parse --short HEAD` → **`0f935e9`**（代码基线 = `9bcfe88`，已核实）
工作区状态：审查开始时干净；收工时只多出本报告 `tasks/review-r14.md`
