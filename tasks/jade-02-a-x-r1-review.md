# X 复验 · JADE-02-A03-R1（详情终止显示 + 订单/账面截图段）——离线＋390 视觉通过；A03 代码侧闭合

- 复验：X｜2026-10-05
- 基线：HEAD `481ee5a` 工作区（含 A03 未提交改动）；本包白名单：`detail.js`／`run-pages.js`／`run-jade-user.js`／A 报告追加
- 结论：~~通过~~ **——视觉部分已更正：见 §十（2026-10-05 需求方指出后 X 复核，撤回 §五/§九 的视觉通过）**。离线与出图事实仍成立：R1（终止显示 admin+finance）离线断言＋视觉双证；R2（订单/账面截图段）390 模拟器 20 图／420 阶段 0 失败／清理三事实全绿；X 对 runner 有 2 处补正（§六），重冻 `run-jade-user.js`=152295 B／`6d47e92f…`。**A03 视觉=不通过、重开**。

## 一、交回复核（X 实测指纹）

| 文件 | 字节 | SHA256 | 判定 |
| --- | --- | --- | --- |
| pages/staff/requests/detail.js | 29088 | `fcc11ed3805e2df14f140404794938b094adc24bf2fb08bcdf49c2ae87d8724c` | ✓ 与 A03-R1-2 一致 |
| tools/local-test/run-pages.js | 381206 | `521c05a9b8e074fc97a6afcb6d972b0b663d722f01a59dfcb7e95b938264e962` | ✓ |
| tools/local-test/run-jade-user.js（交付） | 151462 | `0544334c28daa24c84dce3620a4182972b795b15cf3488fba2d75dcb716dd732` | ✓（X 补正后见 §六） |
| tasks/delivery-jade-01-a.md | 191398 | 前缀 183845 B SHA256 `0937fe6fda0ebc5945b163dcc3e9e06417e8c391624ff9635c03a8a7a317ca57` | ✓ 原前缀逐字节保持 |

- `detail.js:225-229` 实读：`canTerminate = internal && (isAdmin || roleOf('staff') === CONFIG.ROLE.FINANCE) && (pending|accepted|done)` —— R1 落地 ✓；staff 不可见、确认入账仍仅 admin。

## 二、测试审计

- `run-pages` 静态 ID 146→149：**0 缺失、0 重复**；新增恰为 `P-157`/`P-158`/`P-159`。`P-159`=详情终止权限矩阵（admin/finance/staff=true/true/false；“确认入账仅 admin”）。
- `run-jade-user` 100→101：`JU-101` 静态守卫（9 张新图 + 原 10 图 + P4 三图 + `writeAttempts/FIXTURE_READONLY/A03_R2_MAPPING` 在位）。
- 夹具安全：写动作 14 类返回 `FIXTURE_READONLY` 并单记 `writeAttempts`；收尾断言 `rejected=0 && writeAttempts=0`（X 复跑 20 图场景实测全 0）。

## 三、X 独立复跑（离线）

| 命令 | 结果 |
| --- | --- |
| powershell selfcheck（X 补正后） | exit0 / FAIL=0 / WARN=1 |
| pwsh selfcheck（同上） | exit0 / FAIL=0 / WARN=1 |
| node run-pages.js | **155 PASS / 0 FAIL** |
| node run-jade-user.js | **101 PASS / 0 FAIL** |
| git diff --check | exit 0（仅 CRLF 提示） |

（其余套件以 A 日志为准，且 X-V6 已复跑基线：features 25/0、ledger 43/0、cases 40/0+1 旧 DEFECT、foundation 54/0、progress 66/0。）

## 四、390 模拟器视觉（三次尝试，失败照留）

通道：`cli.bat quit`→0 进程→`cli.bat auto --project … --auto-port 9420 --trust-project`（autoPort=9420）→ `node tools/local-test/run-jade-user.js --simulator`（宿主权限）。

1. **尝试1** `jade-01-p3-r1-simulator-mFaPTV`：实例不稳，`reLaunch('/pages/index/index')` 崩、**0 图**（失败原件留档；日志 `visual-simulator.log`）。
2. **尝试2** `…-AD8yTQ`：**20 图全部出成、场景断言全过（415/415）**，但收尾清理拒绝——A 新场景把身份切到 `fixture-simulator-finance` 后未回 known 白名单（`缺少可识别的本轮备份或身份不匹配；不覆盖未知状态`）（日志 `visual-simulator-2.log`）。
3. **X 补正 2 处（§六）→ 重冻 runner → 重启全新实例 → 尝试3** `…-CLNBE7`：**20 图 / 420 阶段 0 失败 / exceptions=0 / renderFindings=[] / 清理三事实全绿（backupRetained=false）/ EXIT=0**。

输出目录：`C:\Users\180423\AppData\Local\Temp\jade-01-p3-r1-simulator-CLNBE7\`（20 PNG + runtime-result.json 184558 B/`33da763f…`）；窗口 390×844（iPhone 12/13 Pro，SDK 3.17.3）。

新增 10 图（字节／SHA256 前 16）：

| 图 | 字节 | SHA256 | 映射 |
| --- | --- | --- | --- |
| 11-orders-staff.png | 24701 | `e4f76e5c0269ac71` | UI-05 / PDF 16–17 |
| 12-order-detail-staff.png | 26262 | `f902a8e3ed1b5955` | UI-15/16 / PDF 46–49 |
| 13-complete-staff.png | 36996 | `58100f5c29e41851` | UI-17 / PDF 50–51 |
| 14-ledger-finance.png | 28193 | `c480c9b1d07fc47f` | UI-07 / PDF 20–21 |
| 15-ledger-admin.png | 28723 | `92c5147db45d6364` | UI-07 / PDF 24–25 |
| 16-ledger-add-finance.png | 24862 | `294ba9febf9bf0a5` | UI-21 / PDF 68–69 |
| 17-pending-finance.png | 28339 | `41d62870d8ce3f11` | UI-22 / PDF 70–71 |
| 18-pending-admin.png | 29421 | `0874c1026517dd7d` | UI-22 / PDF 88–89 |
| 19-ledger-detail-finance.png | 23665 | `3ccdb9977400b261` | UI-20 / PDF 66–67 |
| 20-order-detail-finance.png | 27161 | `359766cfcbcc1593` | UI-15 / PDF 60–61（X 补） |

## 五、逐面对照（图↔T2 原图；231×495 缩放输出，字号以实测为准）

| 图 | T2 原图 | 结论与差异 |
| --- | --- | --- |
| 11 | 05-staff-orders | 通过：墨玉层叠外框/单层条目/状态与欠款分色；差异=三统计卡→筛选圈（A03-2 已登记、接受） |
| 12 | 20-staff-order-detail / 21-staff-order-edit | 通过：默认编辑态＋常显保存条（25 轮既定、差异已接受） |
| 13 | 22-staff-complete | 通过：标题 27/600、返回热区 48、说明“提交后等待管理员确认，暂不计入账面合计。”在屏 |
| 14 | 07-finance-ledger | 通过：期间/三卡/待确认入口/日卡/唯一 FAB 54px/尾部预留 148px |
| 15 | 09-boss-ledger | 通过：老板标题=账单 |
| 16 | 31-finance-ledger-add | 通过：生产 `ledger-detail?mode=add` 小页（形态差异既定） |
| 17/18 | 32-finance-pending / 41-boss-pending | 通过：待确认连续流；财务无“确认入账”（`summary.wxml:185` isAdmin 门）；差异=FAB 同页可见（记录） |
| 19 | 30-finance-ledger-detail | 通过：金额大字/信息盒/打开订单详情 |
| 20 | 27-finance-order-detail | 通过：**财务详情“终止（作废）”可见，staff（12）不可见 → R1 视觉实证** |

观察项（不返修）：

1. 详情页固定保存条在 231px 缩放图里与“本单操作”文案呈重叠观感＋底部绿色残影，疑似截图合成伪影（源码为 `fixed` 保存条＋页面 `padding-bottom:200rpx` 预留、B25-4 契约）；真机复核时一并看。
2. 老板底栏=账面/订单/用户（3 格），T2=账单/订单/统计/客户（4 格）——统计/客户属第 3 轮范围，label 差异记录。
3. 截图 231×495 为缩放输出（已知自动化限制，与既往轮次一致）。

## 六、X 补正登记（runner 2 处）

1. 新增 `20-order-detail-finance` capture＋`canTerminate=true` 断言＋映射表一条（A 漏交回执定案的第 10 张图）。
2. `FIXTURE_IDENTITIES` 增加 `fixture-simulator-staff`/`fixture-simulator-finance`/`fixture-simulator-admin`（A 新场景换角色后收尾守卫不认，尝试2 清理被拒；最小修复）。

重冻：`tools/local-test/run-jade-user.js` = **152295 B / `6d47e92fddb01ae2bb94280bf17c3b38bdc3e28613fff936ae6c7dff9260bf83`**；补正后离线 101/0、双解释器 selfcheck FAIL=0/WARN=1。

## 七、A 待确认两点回执

1. 账目详情 hero 实测 27/600：**以实测/T2 为准**；任务书 R2 的“23/600”为 X 笔误（ART-05/06 未定义该值）→ 无需改。
2. 待确认视图 FAB 可见：**接受并记录**（待确认连续流为既定结构差异；FAB 为该页唯一记账入口）。

## 八、未验证照挂

真机、320/375/430、系统大字/读屏、键盘遮挡、真云（B00 正例/索引/`created_at` 混型/>1000 条）、C 独立审查（第 2 轮）、用户最终视觉确认。

## 九、状态

- A03-R1：关闭；~~A03（含 R1）代码侧闭合（离线＋390 视觉）~~ **——视觉通过已撤回，见 §十**；runner 重冻完毕。
- B02：闸门已过、可开工（部署/回读/真云另行授权）。
- 提交冻结：`b62926a`（21 文件，+1033/−137；定向 add，未含 tmp/output/design-preview）。

## 十、更正（2026-10-05，需求方指出后 X 复核）——**撤回 §五“通过”与 §九“代码侧闭合（视觉）”**

需求方看对照图后指出“这不是一个东西”。X 复核确认：§五把与 T2 的结构性差异标为“既定/已接受”并写“十面通过”，属**误判**；A03 产物是多处“套壳＋保留旧组件/旧色”的中间态，不是 T2 验收稿。现**撤回 V7 视觉通过**，A03 视觉**不通过、重开**。

逐面硬差距（T2 ↔ 现状）：

| 面 | T2 要求 | 现状（图/实测） |
| --- | --- | --- |
| UI-05 | 顶部三统计卡；筛选＝全部/待接/已接；白底条目＋左色条＋状态标签；主操作＝实心按钮；详情＝文字链 | 无统计卡；筛选＝全部/待确认/进行中/待接/筛选；条目浅蓝底（`.order` bg=rgb(234,242,255)）＋蓝边；主操作＝文字链 |
| UI-15/16 | 详情＝查看态白卡＋操作卡（编辑信息/接单）；编辑＝独立小页 | 进页即编辑；状态卡浅蓝底（`.card` bg=rgb(201,221,255)）；操作＝chips；常显“保存修改”固定条 |
| UI-17 | 全页：实际发生三输入＋收款方式 chips＋金额摘要＋提示 | 半屏抽屉；字段顺序/内容不同；截图未见收款方式与摘要；按钮浅绿 |
| UI-07 | 期间结余→三卡→待确认入口→日卡（客户名＋分类·来源＋金额）；FAB 深绿 | 多出〈月切换〉行与 全部/收入/支出 分段；日行＝“加油·时间·门店”顺序；FAB bg=rgb(126,218,132)=#7EDA84（**不在 ART-02 令牌**，主操作应为 `action` #2D6A55） |
| UI-20 | 金额大字＋字段行＋修改内容卡＋订单金额从订单修改＋修改记录 | 缺修改区/修改记录（截图未见；需核实夹具权限或实现缺失） |
| UI-21 | 表单：收支分段/金额（元）/用途/发生日期/发生时间/关联门店/备注/保存账目 | chip 化重排（收支类型/用途 chips/具体用途/全额/时间 pills/门店搜索）；按钮浅绿 |
| UI-22 | 独立小页：最新待确认卡＋其余待确认列表 | 账面内连续流；无“最新/其余”卡；FAB 仍显示 |

共性：主按钮/FAB 沿用旧主题浅绿 `#7EDA84`（ART-02 未收录；=旧 THEME.primary）；订单/详情沿用旧状态浅蓝底。登记：`docs/ui-redesign/error-history.md` **JH-14**。

更正后状态：A03 视觉=不通过；`b62926a`＝未过视觉验收的候选（保留不撤）；返修＝A03-R2（范围见 docs/76；待需求方口径确认后出任务书）。
