# 墨玉 JADE-02 增补（C02-ADD）独立审查报告

审查范围：第二轮增补候选 **JADE-02-C02-ADD**（B2 小包：`oilRequest.list` 派生视图 `booked`＋只读 `stats` 四键计数；A03-R6 staff 预约卡接线＋三卡服务端数字；配套任务书/报告/证据）。
冻结：`tasks/jade-02-candidate-addendum.json`（16915 B / `FC8FFE3AE7F6D093BB613CD4BA1EA8F9186396D0F7E86B95D634E3C49E95D912`，本机复算一致）；candidate head=`4d5ed28…`（受审代码状态）；baseline=`c0ee1c0…`（C01 候选 HEAD，已由 C 审并分诊收口）。
当前 `git rev-parse HEAD`=`386c2fd`（冻结提交 27abdcc 之后的澄清提交——**按 §12 HEAD 语义属预期，不算漂移**）；工作区仅 `tmp/ output/ docs/design-preview/` 三个未跟踪产物目录 ✅。
C01 报告 `tasks/review-jade-02.md` 保持逐字节不变（9138 B / `ED7B833B…`，本机复算一致，未改写）✅。
审查者未参与受审文件编写；唯一可写 = 本报告。时间：2026-10-07。

---

## 一、候选完整性（独立复算，命令 + 输出）

```
候选文件自身       16915 B / FC8FFE3A…          ✅ 与任务书一致
head / baseline    4d5ed28… / c0ee1c0…          ✅
sourceFiles(5) 当前值                            ✅ 0 失配（oilRequest 59629/8434CE79…、requests.js 51589/853EA01C…、
                                                  run-jade-user 200901/6A8EFFF2…、run-pages 454197/75880870…、
                                                  run-requests 64255/7B9F64F9…）
sourceFiles prior vs c0ee1c0 blob（cat-file 原始字节） ✅ 5/5 全对
docsFiles(8) 当前值                              ✅ 0 失配；其中 4 项为新增（A：candidate.json / review-jade-02.md /
                                                  round-jade-02-a-r6.md / round-jade-02-b2.md，基线无 prior，预期）
                                                  4 项 modified prior vs c0ee1c0 blob 4/4 全对
changed 集合 == sourceFilesChanged/docsFilesChanged ✅
c01Drift：checked=132、changedCount=8、unexpectedCount=0 ✅
   8 项 = requests.js / run-jade-user.js / run-pages.js / oilRequest / delivery-jade-01-b.md(×2组) /
   round-jade-02-b.md / delivery-jade-01-a.md —— 逐项 disposition=intended-delta、全部落在本 Δ 内；
   其余 124 项 C01 对象经我逐项复算零变化 ✅（C01 结论除本 Δ 外仍然成立）
report(2) 当前值     ✅ A=271310/18F6C5C3…、B=34292/7260604F…（与任务书 §12 一致）
reviewInputs(27)     ⚠️ 26/27 一致；tasks/round-jade-02-c.md 条目已过期（见 R-J02-C02-01）
stateDocs(3)         冻结时字节已记录；76/77 在冻结后又被 X 追加状态行（预期，见"说明"）
```

prior 对照方法说明：本机 `core.autocrlf=true` 会让 `git archive` 产物 LF→CRLF 膨胀（前轮实测 +760 B），故 prior 全部改用 `git cat-file blob` 原始字节经 `cmd /c` 重定向落盘后复算——无此环境伪影。

## 二、B2 合同（booked 视图 + stats 四键）—— 复现 ✅

- `C.BOOKED_VIEW` 为**独立常量**，注释明示"故意不并入 STATUS_VIEW"（K-16 全等契约）；`utils/config.js` 在本 Δ **零改动**（我实查 diff 为空）✅。
- `bookedConditions()` 单一来源：`expect_at: _.gt('')`（**缺失字段不命中**、空串不命中——用 $gt 而非 $ne，避免"缺失=命中"）+ `_.or([pending, accepted])`；`list` 的 booked 视图与 `stats.booked` 共用同一份 ✅。
- 非法/未知 status 校验未放宽：booked 分支走通后仍由 `ALL_STATUS.indexOf` 兜底 INVALID_PARAM（Q-64 实证"booked 没把校验放宽"）✅。
- `action stats`：`canHandleOrders` 门（Q-66 拒绝矩阵：普通用户/停用 staff/停用 finance/未注册 → FORBIDDEN×4、无身份 → UNAUTHORIZED）✅；租户纪律与 list 同源（`ownTenant`，platformAdmin 名单空 = 严格本租户，Q-67 跨租户不计入）✅；**零筛选叠加**（base 只含租户 + 固定状态条件）✅；**零写入**（四路 count 只读）✅；四键同构全量返回（Q-65：staff/finance/admin 同返回、空库全 0）✅。

## 三、A03-R6 接线 —— 复现 ✅

- 预约卡可点：`statStatusValue('booked')='booked'` → 走既有 `status:'booked'` 筛选/取消/滚动链（`requests.js:658-674`）；空态"没有预约订单"同句式 ✅。
- 三卡数字 = 服务端 `{action:'stats'}`（P-179：入参只带 action；staff 映射 pending/accepted/booked、finance 映射 pending/accepted/pendingConfirm）✅。
- 时机：下拉刷新与列表并行重取（P-181）、clean 全量重拉成功后台重取（不 await）✅；**筛选期不重取、数字保持上次全量值**（P-180：调用数 1→1）✅；**失败静默保持上次值**（P-182：不清零/不造假/零 toast、列表不受影响）；无历史值显示 `—` ✅。
- 退役与缓存：`statsReliable` 与本地计数全退场（P-183 静态断言）；缓存键含 `statsV:2` 防旧口径回显 ✅。

## 四、测试只增不减（实跑，不复制 X 数字）

```
selfcheck（5.1）  FAIL=0 WARN=1 exit=0：十套件 40/25/179/11/67/41/43/18/7/26 = 457 PASS + 旧 DEFECT=1
  ⚠️ pwsh 7 本机不存在，只复跑 5.1；pwsh 半程采信 X 记录。
run-requests    PASS=67 FAIL=0   （61 → 67：Q-62…Q-67，原 ID 零缺失）
run-pages       PAGE PASS=179    （174 → 179：P-179…P-183）
run-jade-user   107/107；run-jade-foundation 54/54；run-jade-progress 66/66；run-cases 40/0+1DEFECT；
run-ledger 43/0；run-jade-finance 11/0；run-features 25/0
oilRequest 本地 59629 B / 8434CE79… 与已部署云端字节一致（回读 2/2 MATCH 采信 X 记录）
```

## 发现

### 【必须改】0 条

### 【建议改】1 条

**R-J02-C02-01**：增补清单自相矛盾——`tasks/round-jade-02-c.md` 同时出现在 `reviewInputs(27)`（冻结 9473 B/`57C59375…`）与 `excludedFromFreeze`（"本包下发的 C 任务书自身……不记 hash 也不入受审集合"）。
- 事实：X 在冻结后两次编辑任务书（§12 与 HEAD 语义澄清），文件已变 15493 B/`DD162C8E…`，reviewInputs 里那条 hash 随之失效。
- 影响：纯清单簿记问题，不影响任何源码候选；但会让"reviewInputs 全绿"不可达（我复算 26/27 一致）。
- 建议：X 把该条目从 reviewInputs 移除，与 excludedFromFreeze 保持一致（一行级，归 X）。

### 【存疑】0 条

（说明而非存疑：stateDocs 中 76/77 的冻结后漂移、当前 HEAD≠candidate head、4 个新增文档在基线无 prior——均属 §12 已声明的预期行为，不构成候选漂移。）

---

## 没能验证的事（按 §12 已知缺口 + 环境限制）

1. finance 真云正例未取；staff 真云正例未取（R6 后 staff 三卡/预约卡仅本地夹具＋模拟器）。
2. 索引 / `created_at` 混型 / >1000 条未验；B00 正例（真实 user 身份分页）未取（第 1 轮遗留）。
3. 320/375/430、系统大字/读屏/键盘未采集；R6 真机未采集（R3→R5 已由需求方复看闭环，无 Android/iPhone 矩阵）。
4. 真云现存 2 张测试单系 X 按需求方授权所造，不属于候选内容，未当作验收数据。
5. pwsh 7 本机不存在，只复跑 5.1。
6. 模拟器出图（34 shots/956 stages 等）与 preview 501.7 KB 采信 X 记录；截图未逐张目视。

---

## 结论

**有条件通过（代码侧）**：0 必须改 / 1 建议改（R-J02-C02-01，清单簿记）/ 0 存疑。不宣布生产通过；staff/finance 真云正例、多宽度与真机矩阵、用户终验仍缺。分诊与放行由 X 判定。

审查者：独立审查 agent（C 线），未参与受审文件编写。
基线：candidate head `4d5ed28`（当前 HEAD `386c2fd` 为冻结后 X 状态提交，按 §12 属预期）；C01 报告与候选清单保持逐字节不变（已复算）。
