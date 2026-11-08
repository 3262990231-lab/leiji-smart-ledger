# 墨玉任务 JADE-02-A03-R4 · A · 真机复看第二批（需求方 5 条）

## 1. 身份、版本、基线

角色：A；规格：JADE-1.0；基线：HEAD=`a73e401`（R3 候选冻结 `2a0300d` 之后的记录提交；工作区干净，仅 `tmp/`、`output/`、`docs/design-preview/` 三个未跟踪产物目录）。
本任务由 X 出具、需求方转交。**先按 COORD-03 复述（目标/文件/约束/验收），X 核对后开工。**

需求方 2026-10-06 扫码真机复看预览码（R3）后列 5 条，X 已逐条取证并与目标稿核对（证据见 §6）：

1. 大标题（账单/账面/记一笔 等）**需要加粗**，“后面也需要”。
2. 账单页的“胶囊”**位置依旧没改**（X 取证＝**三张统计卡未像目标稿那样压入墨绿头部**；订单页已实现 -17.5px，账单页没有）；且**向上滚动时 UI 不像其他页一样向上收缩**（账单页是固定头部＋内嵌滚动区，头部不随滚动移出）。
3. 点击“待接”等统计卡后**滚动效果没了**（真机上没有滚到列表全屏位）。
4. 从其他页切回账单页时，**整页会抽动一下**。
5. “老板工作区”这类 hero 小字**字号偏大、与标准不一致**。

## 2. 本轮唯一目标

修复上述 5 条（拆为 D1–D6，见 §5/§6）。不包含：其它重构、新功能、业务/权限/金额口径、用户侧页面。

## 3. 必读

- 本任务书；`docs/ui-redesign/art-direction.md` ART-02/03（标题字重/字号表）、UI-07/UI-05/UI-15/UI-20/UI-21；
- 目标稿（唯一基准）：`tmp/pdfs/jade-acceptance-t2-model/` 的 `07-finance-ledger.png`、`09-boss-ledger.png`、`05-staff-orders.png`、`20-staff-order-detail.png`、`31-finance-ledger-add.png`（= T2 PDF 对应页原图）；
- 相关源文件：`pages/finance/summary/*`、`pages/staff/requests/*`、`pages/finance/ledger-detail/*`、`styles/jade.wxss`、`utils/config.js`（THEME 视觉区）；
- `docs/76-todo.md` 当前状态。

## 4. 文件白名单与禁止

允许（逐个）：
`pages/finance/summary/summary.{js,wxml,wxss,json}`、`pages/staff/requests/requests.{js,wxml,wxss,json}`、`pages/staff/requests/detail.{js,wxml,wxss,json}`、`pages/finance/ledger-detail/ledger-detail.{js,wxml,wxss,json}`、`styles/jade.wxss`、`utils/config.js`（仅 NAV/THEME 视觉区）、`tools/local-test/run-pages.js`、`tools/local-test/run-jade-user.js`、`tools/local-test/run-ledger.js`、`tools/local-test/run-session.js`、**`tools/local-test/run-jade-foundation.js`（X 2026-10-06 增补：D1 全站 700 后 JF-50 需同步）**、`tasks/delivery-jade-01-a.md`（仅追加）。

禁止：其余全部（cloudfunctions、`utils/ledger.js` 契约、共享 mock、`selfcheck.ps1`、`project.config.json`、用户侧页面、components 下既有组件、X 文档与旧证据）；不提交、不部署、不建对话、不继续下一包。

## 5. 编号步骤

1. **复述**：目标/文件/约束/验收；D3 给出实现方案（含月跟随的替代方案），D5 给出根因假设与取证手段。
2. **D1 大标题加粗**：hero 大标题统一 `font-weight: 700`（字号 27px 不变）；覆盖订单/账单/账面/记一笔/待确认账目/订单详情等全部同款标题（“后面也需要”＝后续页面同口径）。
3. **D2 账单页三卡压入头部**：`.ledger-stats`（收入/支出/结余 + 待确认入口）按目标稿压入 hero ≥17.5px；与订单页同一口径。
4. **D6 hero 小字**：`jade-main-eyebrow` / `jade-main-sub` 位置从 `fs-32`（32rpx≈16.6px）改为 **13px/400**（`#C3D6CA`）；八面统一（订单/账单/账面/记一笔/详情/待确认小页）。
5. **D3 账单页滚动收缩**：向上滚动时头部区域随滚动上移（与订单页一致的“整页收缩”观感）；保留下拉刷新、整日分页、月分隔、锚定预取、返回恢复位置；月跟随逻辑若因头部滚出而失效，给出替代（如吸顶月份条）并同步测试。
6. **D4 点卡滚动效果**：滚动在筛选数据重渲染后执行、使用可见短动画（建议 200ms）、1.2s 不回弹；取消筛选仍不滚动。
7. **D5 切回账单抽动**：定位并修复；目标＝切回首帧与稳定帧布局一致（hero/三卡/流水区位置 Δ≤1px）。
8. **测试**：按 §8 更新/新增断言（原 ID 只增不减），跑离线全绿后交回。
9. **D7「查看进度」右对齐**（需求方 2026-10-06 追加）：用户“加油”页「查看进度 ›」文字右缘与卡片右内距对齐、垂直居中（现状见 §6 D7）。

## 6. 契约与正反例（X 已取目标稿数值）

- **D1**：目标稿 h1 CSS＝27px/600；X 实测模拟器两边墨迹密度几乎一致（目标 196.2‰ vs 当前 189.7‰）——**差异发生在真机**：部分 Android/微信字体无 Semibold 字面，会把 600 渲染成接近常规的粗细。故按需求方“加粗”观感落地 **700**（X 已同步 ART-03 页标题行 600→700，附 2026-10-06 真机口径说明）。
  正例：真机/模拟器上大标题呈明确加粗观感；反例：数值改了但真机仍偏细、或用 `-webkit-text-stroke` 描边发虚。
- **D2**：目标稿 09/07 的三卡上沿压进墨绿（X 裁片已证）；现状账单页三卡完全在头部下方（无负边距）。
  正例：截图/测量显示三卡上沿在 hero 内 ≥17.5px；反例：仍留浅色缝隙。
- **D6**：目标稿 hero 小字（“老板工作区”“2026 年 9 月 · 磊城”“磊城 · 技术人员”等）＝**13px/400**。
  正例：八面同位置 13px；反例：仍 16.6px、或只有账单页改了其它页漏改。
- **D3**：正例＝滚动后 hero 顶部移出视野（与订单页一致的整页滚动观感）；反例＝头部钉住不动、或改完丢了刷新/分页/锚定。
- **D4**：正例＝真机/模拟器点卡后可见滚动（动画）且 1.2s 后仍在列表全屏位；反例＝瞬跳后回弹、或根本没有滚动。
- **D5**：正例＝切回后任意时刻量 hero/三卡位置一致；反例＝首帧与稳定帧差 >1px。
- **D7（需求方 2026-10-06 追加）**：用户“加油”页「查看进度 ›」位置错——X 实测：按钮盒 184×48、文字**左对齐**（旧口径 `.jade-main-link { text-align: left }`），文字右缘距卡片右内距约 80px，观感偏中；目标稿（`01-user-fuel.png`）为**右对齐**（文字右缘与卡片右内距对齐、垂直居中）。
  正例：实图中「查看进度 ›」右缘与卡片右内距对齐；反例：仍偏左/居中、或把按钮做成整行。

## 7. 必须保留

R3 已交付的 11 项成果（重叠/硬角/删折叠条/账条色/手势/单击进详情/长按一次/状态与确认层/系统弹层清零）、品牌 13px/500、4/2/2/4 导航、日组分页与锚定预取、下拉刷新、返回恢复筛选与滚动位置。

## 8. 验收

- 离线：`powershell`/`pwsh` selfcheck FAIL=0/WARN=1；`run-pages` 原 ID 0 缺失只增；`run-jade-user` 离线 0 失败；`run-ledger`/`run-session` 全绿；`git diff --check`=0。
- 新增断言（建议）：D2 账单页三卡上沿压入量（同订单页测法）；D6 八面 hero 小字 `font-size=13px`；D1 标题字重 700 静态＋运行时；D4 点卡后 600ms/1200ms 均 >200 不回弹；D5 切回首帧/300ms 位置一致。
- D7 运行时探针：`.jade-latest-actions .jade-main-link` 的文字右缘与 `.jade-main-latest` 右内距对齐（≤2px），并出实图。
- X：清缓存 → `--simulator` 出图（含账单页滚动后实图、切回前后、点卡前后）逐项复核 → 出预览码交需求方真机复看。
- 未采集照写：真机（需求方）、320/375/430、系统大字/读屏、键盘、真云、C 审。

## 9. 交付与停止

COORD-06 四行＋字节/hash＋两轮截图（改前/改后）＋简短量取表（标题字重、小字字号、重叠量）；只交本包，交回后停止。

## 10. 冲突报告

编号/基线/文件行号/观察事实/与哪条规范冲突/已排除什么/需要 X 决定什么。

## 11. X 回执（2026-10-06 复述核对：通过，可开工）

- **基线**：HEAD=`e288a55`（＝任务书写的 `a73e401` ＋ R4 任务书提交本身，源码零改动）——X 确认；报告 245945 B 前缀保持。
- **A 的事实更正已核**：`initialRenderingCache:"static"` 全仓 3 处（`summary` / `ledger-stats` / `admin/users`）。**裁定**：本轮只删白名单内 `pages/finance/summary/summary.json` 一处；另两处不动、登记观察项（客户页/统计页若复现同类抽动，另行小包）。
- **D1 拍板＝全站 700（含用户端）**（需求方 2026-10-06 追加明确：“**用户的大标题也没加粗**”——覆盖上一版“最小口径”的表述）：
  - `styles/jade.wxss`：`.jade .jade-main-title { font-weight: 700 }`（全站生效，`.jade--manage` 自然同款）；**字号不变**（层叠 27 / 秩序 23 / 专注 24 / 管理 27）。
  - 白名单增补 `tools/local-test/run-jade-foundation.js`：JF-50 用户侧标题字重 600→700；同行的字号（27/23/24）、placeholder 32/400、数量 48/500、品牌 13/500 等断言不动。
  - `run-jade-user.js` 同步三处标题断言：JU-95 层叠标题（第 807 行）、订单标题（1604）、账面/账单标题（1735）600→700；**第 1850 行“最新待确认标题 600”属 `.jade-section-title`（17px/600），不属本项、保持不动**。
  - 其余字重口径不动：品牌 13/500、placeholder 32/400、数量 48/500、日卡/区块小标题 17/600、详情 27 等。
  - “**后面也需要**”＝全站同款大标题一律 700，后续新页面沿用。
- **D2** 认可：`.ledger-stats` 加 `margin-top:-17.5px`（hero `padding-bottom:34px` 在位），X 与订单页同法测量。
- **D3** 认可：hero＋`.ledger-stats` 搬入 `.ledger-stream`（紧随 `pull-ball`）、新增 `.ledger-stream-body` 内层、删失效的 `.ledger-page > .jade-main-hero`；待确认分支不动；月跟随/锚定/预取/下拉球/返回恢复语义保持。补裁定：头部滚出后“月跟随”不可见属可接受，**不新增吸顶月份条**（真机复看后如要求吸顶另行小包）。
- **D4** 认可：`await loadList()` 后再滚动＋`cardScrollPending` 跳过 restore＋先置 `pageScrollTop`＋`duration:200`；`loadList` 内部吞错不 rethrow（X 已核，await 安全）；取消不滚；目标位沿用 `navHeightPx()`。
- **D5** 认可：删 `summary.json` 的 `initialRenderingCache` ＋ `restoreStreamScroll` 单次写；验收＝首帧/＋300ms Δ≤1px 探针＋返回恢复语义保留。
- **D6** 认可：`.jade--manage` 作用域 `13px/400`（`.fs-32` 由更具体规则覆盖，不删类名）；用户侧 14px 不动。
- 新增断言（P-170+ 六条 / JU 新条）与既有断言同步按 §4/§8 执行；**原 ID 只增不减**。交回四行＋字节/hash＋改前/改后截图＋量取表。
- **追加（2026-10-06，需求方二次复看）**：①“我这的用户标题都没加粗”“看标准”——X 已核标准原文/运行时/目标稿像素（见 76），D1 维持 **全站 700（含用户端）** 并已同步 ART-03 页标题行 600→700（附 2026-10-06 说明）；②“查看进度位置错了”——X 取证并新增 **D7**（见 §5/§6/§8），并入本包执行；原复述与其余回执不变。

## 12. X 复验结论（2026-10-06：通过，预览码已出）

- 指纹：10 文件全对（jade.wxss 27434/`3CDD23CB…`、summary.wxss 16414/`80C2B9F3…`、summary.wxml 11919/`852DF7BB…`、summary.json 490/`8E99C8CF…`、summary.js 66548/`E9900868…`、requests.js 49322/`7E4638EB…`、run-pages 429014/`3983CC37…`、run-jade-user 194797/`38F7857D…`、run-jade-foundation 32572/`C883C456…`）；报告 254586/`BACDD35B…`，前 245945 前缀 `6BE1BC61…` 保持。
- 离线：selfcheck 双解释器 FAIL=0/WARN=1；pages 171/0；user 107/0；foundation 54/0；session 18/0；ledger 43/0；progress 66/0。
- 模拟器：**32 图/934 阶段 0 失败/清理三事实全绿**（一次通过）；D1 标题 700×11 处、D2 压入 -17.5px、D3 heroTop 103→-156、D4 370.67→370.67（取消 300→300）、D5 首帧 Δ0、D6 13px、D7 delta0。
- 冻结：`58522d9`（10 文件，+424/−84）。预览码：TOTAL 517.4 KB/529860 B；QR=`C:\Users\180423\AppData\Local\Temp\jade-02a-r4-x-verify\preview-jade-r4.jpg` 47318 B/`33261ac4…`（470×470）。
- 已知项随包交底：另两处 `initialRenderingCache` 观察项；D3 后“上拉加载更新月份”触发点变化与升级后首次恢复位置差异（一次性）。
