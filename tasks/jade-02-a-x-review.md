# X 复验 · JADE-02-A03（订单/账面八面）——离线通过；1 项定向退修；缺字段兼容闸门：通过

- 复验：X｜2026-10-05｜本报告不改写 A 报告原文，只做独立复算与判定
- 基线：HEAD `481ee5a`（A03 任务书补遗）；源码与 `ffead75`/`c4e0dc3` 一致；工作区仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录
- 被验：[A03 任务书](round-jade-02-a.md) §1–§9；13 个白名单文件 + [A 报告](delivery-jade-01-a.md) 末尾“JADE-02-A03”段
- 结论：
  1. **离线复验通过**（X 独立重跑，全套 0 失败）
  2. **定向退修 1 项**：`pages/staff/requests/detail.js` 的 `canTerminate` 仍写死 admin-only，与任务书 §5 第 3 步“对齐 admin+finance”不符 → 退修包 [round-jade-02-a-r1.md](round-jade-02-a-r1.md)
  3. **兼容闸门发布：A03 缺字段兼容通过** → B02 可开工
  4. **视觉未闭合**：runner 未新增订单/账面截图段；随退修包补写后由 X 跑图并逐面对照 T2 PDF，本报告不宣布视觉通过

## 一、基线与白名单（实核）

- `git status --short` 变更集 = 14 个文件：13 个白名单文件 + A 报告追加；未发现禁止项（cloudfunctions、`app.*`、`utils/nav.js`、`utils/status.js`、共享 mock、`selfcheck.ps1`、`scale-map.js`、`project.config.json`、用户侧 P4/P5 文件均零改动）。
- `tools/local-test/run-jade-user.js` 本轮未改（A03 白名单允许模拟器段，A 未使用）——视觉补图需按 §八 R2 补写后由 X 重冻 hash。
- 未跟踪产物目录仅 `tmp/`、`output/`、`docs/design-preview/`（有意不入库）。

## 二、指纹核对（X 全量复算，13/13 与 A03-3 一致）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| pages/staff/requests/requests.js | 44049 | `9ea075dffdcf6c13bfa34da8750ec19beacb110af412cdb2dcbd719655b8925b` |
| pages/staff/requests/requests.wxml | 10031 | `bfe7ffacf286135e28887d4605658225d90c2f56274b5a03b0ae7bd30e7200bf` |
| pages/staff/requests/detail.js | 28900 | `db42cda37f7bca354ca0cda66bcae9f226fbfe6e405f19ff36bd25248ea65141` |
| pages/staff/requests/detail.wxml | 10278 | `3514c074a831a38cf5db0413d87f2ea31ed07111c0fb97e3ac7f4a462713da49` |
| pages/finance/summary/summary.js | 60278 | `365e522ce71089a3ebcf099349dc43790ea33b08103696f65c5a1f898392118a` |
| pages/finance/summary/summary.wxml | 12181 | `e8ee7a483f963b607dcee0e92302bfb2ee72e8034561ffe9569e73c8a0762dcd` |
| pages/finance/summary/summary.wxss | 15917 | `fdfe06fce3e1ff99ac97400dd727c7df52d0349649a56b7cbfd9c3d044beb981` |
| pages/finance/ledger-detail/ledger-detail.js | 11283 | `c05343321b8372b3516ccd511fb9eaee0573f6d5be1748bc395ab2452fd107bf` |
| pages/finance/ledger-detail/ledger-detail.wxml | 6152 | `62ed4894015dd568fb3ed9d9bcc1cb4a434fa5677712357a2e0f3f34e4a262d7` |
| components/complete-sheet/complete-sheet.wxml | 4171 | `b34dcc54f70e3e7bfb03d8e38934c3fb62e8547e4e5fd5c11dd43cf836745817` |
| components/complete-sheet/complete-sheet.wxss | 7262 | `fb8a40e877466d40605d3d214b6ef3b48b5dba8f30bf4e52333e9d2bac3ccc45` |
| styles/jade.wxss | 15109 | `1ec675d670da685bbdcfe1c20cdbc6450f04f7f52ed2725e2deedd4fa676f871` |
| tools/local-test/run-pages.js | 378681 | `d361cdc5107e0381fd793e6b7951678a3086f7e742fa0cac12f69f471a7ea842` |

- A 报告：总 183845 B；**原 167508 B 前缀 SHA256=`a49e427aec556317c320c3ebac75d47807365b82a24beb28077a8ce6616337c0` 逐字节保持**（复算一致）。
- 复算结果：13/13 MATCH，mismatch=0。

## 三、X 独立重跑（日志见 §十一）

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| powershell selfcheck | 0 | FAIL=0 WARN=1（既有） |
| pwsh selfcheck | 0 | 与 5.1 逐字节一致 |
| node run-pages.js | 0 | **154 PASS / 0 FAIL** |
| node run-features.js | 0 | 25 PASS / 0 FAIL |
| node run-ledger.js | 0 | 43 PASS / 0 FAIL |
| node run-cases.js | 0 | 40 PASS / 0 FAIL / 1 旧 DEFECT |
| node run-jade-foundation.js | 0 | 54 PASS / 0 FAIL |
| node run-jade-progress.js | 0 | 66 PASS / 0 FAIL |
| node run-jade-user.js | 0 | 100 PASS / 0 FAIL |
| git diff --check | 0 | 无空白错误（仅 CRLF 提示） |

## 四、测试审计（run-pages ID 集合）

- 静态 `must('<ID>')`：旧 146 → 新 148；**原 ID 0 缺失、0 重复、新增恰为 `P-157`/`P-158`**。
- 另有 6 条数组动态注册（P-01/02/03/30/47/04），两份 runner 一致；套件总数 152→154 与 A 报告一致（X 实跑 `PAGE PASS=154`）。
- `P-157` 实读（run-pages.js:7433–7473）：overview 只给标量（100/20/80/3）、annualOverview 只给标量（+800）→ 月小计/年结余 `¥800`/`ranking=0`，且 WXML 无 `收入排行`/`onToggleRankBy`/`onOpenAnnualStats`/`ledger-rank` → **缺分析字段仍可用、小计只由标量算、无分析入口** ✅
- `P-158`：八面静态（条目单层/无分析区/唯一 FAB/详情/账目/完成浮层 jade 结构在位）✅

## 五、定向退修（1 项；不阻塞兼容闸门）

**R1 —— `pages/staff/requests/detail.js:224-229` 终止显示未对齐 admin+finance**

```js
// 现状（写死 admin-only）
const canTerminate = internal && isAdmin &&
  (status === PENDING || status === ACCEPTED || status === DONE);
```

- 任务书 §5 第 3 步明文要求：前端对齐 **admin+finance**（服务端自第 21 轮起放行；列表页 `requests.js:365` 已是 `role===ADMIN||role===FINANCE`）。
- 后果：财务在列表可长按终止、在详情页（`detail.wxml:77` 由 `canTerminate` 控制“终止（作废）”）看不到入口——服务端允许、前端不给，前后端展示不一致。
- 建议补丁（一行为主）：`const canTerminate = internal && (isAdmin || roleOf('staff') === CONFIG.ROLE.FINANCE) && (status===PENDING||status===ACCEPTED||status===DONE);`
- 验收：`run-pages` 权限矩阵断言（详情 admin=true、finance=true、staff=false；“确认入账”仍仅 admin），原负例保留。
- 范围：本项属“本包关闭”的阻塞项；**不属于**兼容闸门条件（缺字段兼容由 P-157/158 覆盖）。

## 六、观察项（记录，不返工）

1. `summary.js` 保留 `rankBy/monthKey/onToggleRankBy` 等旧分析接线（UI 已撤，请求仍带 `rankBy:'category'`）——契约“`rankBy` 忽略”成立，列为第 3 轮清理候选。
2. UI-05 三统计卡无服务端计数 → 保留筛选圈：接受（不新增接口）。
3. UI-16/17/21/22 生产结构（详情内嵌编辑/完成抽屉/记一笔弹层/待确认连续流）与 PDF 小页差异：按 DEV-02 接受，差异表已在案。
4. 适老 vs 管理密度冲突处理（新可点文字 `tag--xl` 18px、管理 `jade-button` 16px 不动）：接受，两个门槛都不破。

## 七、A 待确认六点回执（A03-6）

1. 三统计卡无计数→保留筛选圈：**接受**。
2. “本年结余”标量切换：**保留**（补遗再拍板；PDF 未画≠删除；缺 `months` 不报错）。
3. UI-16/17/21/22 生产结构差异：**接受**（DEV-02 既定）。
4. 适配门槛冲突处理：**接受**。
5. 视觉/真机未采集：视觉按 §八 R2 补齐后由 X 跑图；真机/多宽度/大字/读屏照挂。
6. 无 C 审：按轮次纪律，第 2 轮收口后进入 C 独立审查。

## 八、A03-R1 退修包（A 执行；任务书 [round-jade-02-a-r1.md](round-jade-02-a-r1.md)）

1. **R1**：`detail.js` 终止显示对齐 admin+finance（建议补丁见 §五）+ run-pages 断言同步。
2. **R2**：`run-jade-user.js` 模拟器段新增订单/账面截图与测量（订单列表/详情/完成、账面/账目详情/记一笔/待确认）+ 静态守卫（原图与既有断言不回退，ID 只增不减）。
3. 自测：`run-pages`、`run-jade-user`、`git diff --check`；报告追加 “JADE-02-A03-R1” 段（原 183845 B 前缀逐字节不变）。
4. 交回后：X 重冻 runner hash → 跑 `--simulator`（含新图）→ 逐面对照 T2 PDF → 再判本包视觉结论。

## 九、兼容闸门发布

**发布：A03 缺字段兼容通过。** 依据（均为 X 独立复核）：

1. `P-157` 缺字段负例在位且 PASS（月/年小计只由 `income/expense/balance/pendingCount` 标量算；缺 `ranking/months` 不报错）。
2. X 独立重跑全绿（pages 154/0、user 100/0、foundation 54/0、progress 66/0、selfcheck 双解释器 FAIL=0/WARN=1）。
3. `summary.wxml` 实测无排行/年度统计图入口（`noAnalysisUI=true`）。

→ **B02 可开工**（按 [B02 任务书](round-jade-02-b.md)；部署/回读/真云联调另行授权，不得抢跑）。

## 十、未验证（照挂）

- 视觉：订单/账面新图与逐面对照（退修包后补；本报告不签视觉）。
- 真机、320/375/430、系统大字/读屏、键盘遮挡。
- 真云：B00 正例（真实 user 身份分页）、索引、`created_at` 混型、>1000 条、count 成本/并发。
- C 独立审查（第 2 轮）、用户最终视觉确认。

## 十一、X 复验日志

目录：`C:\Users\180423\AppData\Local\Temp\jade-02a-x-verify\`

| 日志 | 字节 |
| --- | --- |
| cases.log | 11628 |
| features.log | 5258 |
| foundation.log | 4081 |
| git-diff-check.log | 1796 |
| ledger.log | 9441 |
| pages.log | 44365 |
| progress.log | 5539 |
| selfcheck-ps51.log | 2384 |
| selfcheck-pwsh.log | 2384 |
| user.log | 13063 |

本报告不宣布生产通过；实现/提交/部署/独立审查/真机分列记录。
