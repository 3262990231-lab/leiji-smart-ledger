# 墨玉任务 JADE-02-A03-R2 · A · 订单/账面八面按 T2 重做（撤回 V7 后的返修）

## 1. 来由与基线

- 需求方 2026-10-05 否决 A03 视觉，三点原话：①**底部导航没改**；②**UI 根本不是一样的**；③**还留了大量原有的色彩**。X 复核确认并**撤回 V7 视觉通过**，A03 视觉=不通过、重开（错误档案 JH-14）。
- 基线：HEAD=`07ffdff`（含 `b62926a` 候选——**未过视觉验收**，保留不撤，本包在其上继续改）。
- 先按 COORD-03 复述（逐面给出实现路径：现有路由承载或新增页面/路由；涉及 `app.json` 时列清单），经 X 核对后开工。

## 2. 总口径（三条）

1. **T2 PDF 是唯一视觉基准**：T2 画了的结构/层级/控件形态/文案，一律按 T2；与旧轮次拍板冲突的（“详情默认编辑”“完成并记账抽屉”“待确认连续流”）**以 T2 为准**（需求方 2026-10-05 否决后口径）。
2. **旧色一律退出本八面**：`#7EDA84`（旧主题绿）、`#C9DDFF`/`#EAF2FF`（旧状态浅蓝）等不得出现在八面截图与相关样式；主操作/主按钮/FAB=ART-02 `action #2D6A55` 深绿（PDF 同色系）白字；状态一律按 ART-02 表用「标签＋浅底＋4px 边条」表达，订单正文深色。
   - 清理须在 **jade 作用域**完成（`styles/jade.wxss`＋页面/组件局部类）；**不得**全局改 `utils/config.js` 的 `THEME.primary`、`STATUS_VIEW` 等既有契约值（会波及未改造页并使既有 K/P 断言变红）；确需改 config 时先报 X（仅 NAV/THEME 视觉区）。
3. **底部导航按 T2 重做**：样式（选中态、marker 短横线、图标、14px label）按 ART-03 jade 规格与 T2 同屏对照；label＝财务“账面”／老板“**账单**”／“**客户**”（现为“用户”）；管理端第 4 格“统计”按既定路线第 3 轮接入，本包在报告中登记差异（如 X 核对后确认 `ledger-stats` 可最小接入再补）。

## 3. 逐面要求（对照 T2 源图 `tmp/pdfs/jade-acceptance-t2-model/`）

| 面 | T2 源图 | 本包要求 |
| --- | --- | --- |
| UI-05 订单 | 05/08/10 | 顶部**三统计卡**（staff=待接/已接/预约；finance/boss=待接/已接/待确认）——结构先落位，数字用现有可得数据（全量计数若需接口由 X 另排 B 小包）；筛选＝**全部/待接/已接**；白底条目＋4px 左色条＋状态标签；数量/期望时间/备注摘要；详情›；主操作＝**实心深绿按钮** |
| UI-15/16 详情/编辑 | 20/27/35、21/28/36 | 详情＝**查看态**：白卡字段行＋操作卡（编辑信息／接单或完成；boss/finance 终止）；编辑＝进入后 返回→字段→保存/取消；**不再“进页即编辑”**、不再常显固定保存条 |
| UI-17 完成并记账 | 22/29/37 | **全页**（不再半屏抽屉）：实际发生三输入＋收款方式 chips＋金额摘要＋提示；确认按钮深绿；校验/`oilRecord.add` 链路与权限不变 |
| UI-07 账面/账单 | 07/09 | 头部（账面/账单＋期间）→三卡→待确认入口卡→日卡流水（客户名＋分类·来源＋金额右对齐，正负＋色）；期间/筛选能力保留但不得以整行大控件破坏 T2 版面；唯一 FAB＝**深绿** 52px、末条不遮挡 |
| UI-20 账目详情 | 30/39 | 金额大字＋发生时间/来源/备注＋**修改内容卡**（用途/备注/保存）＋**订单金额从订单修改卡**＋**修改记录**折叠；软删/确认/跳单限制不变 |
| UI-21 记一笔 | 31/40 | **字段表单页**按 T2：收支分段→金额（元）→用途→发生日期→发生时间→关联门店→备注→保存账目；默认值来自旧流程、防连点、不新增权限 |
| UI-22 待确认 | 32/41 | **独立小页**：最新待确认卡（门店/实际油量/实际收款/本次欠款＋看订单[＋确认入账]）＋其余待确认列表；财务只读、admin 可确认、未确认不计收入 |

## 4. 白名单

`pages/staff/requests/*`、`pages/finance/summary/*`、`pages/finance/ledger-detail/*`、`components/complete-sheet/*`、`components/bottom-nav/*`（jade 视觉）、`utils/config.js`（**仅 NAV/THEME 视觉区**）、`styles/jade.wxss`、`app.json`＋新增页面目录（若采用新路由，复述时列清单）、`tools/local-test/run-pages.js`、`tools/local-test/run-jade-user.js`（模拟器截图/测量同步）、`tasks/delivery-jade-01-a.md`（末尾追加）。

禁止：cloudfunctions、ROLE/权限/金额/状态等业务值、用户侧四页（P3/P4/P5 成果不得回退）、共享 mock、`selfcheck.ps1`、`project.config.json`、X 文档与旧证据；不提交、不部署、不创建对话、不继续下一包。

## 5. 验收

- 离线：selfcheck 双解释器 FAIL=0/WARN=1；`run-pages` 原 ID 全保留、0 失败；`run-jade-user` 0 失败；`git diff --check`=0。
- 视觉（X 重冻 runner 后执行）：`--simulator` 出新 20 图，**逐面与 T2 源图并排对照**；硬差异（结构/色彩/label/控件形态）必须为零；底部导航同屏核对；旧色扫描（八面相关文件不得残留 `#7EDA84`/`#C9DDFF`/`#EAF2FF`）作为 FAIL 条件。
- 未采集照写：真机、320/375/430、系统大字/读屏、键盘、真云。

## 6. 交回

COORD-06 四行＋字节/hash＋原始输出；交回后停止。

## 7. X 核对回执（2026-10-05）——复述通过，可开工

**根因与前提（X 实核）**：`requests.wxml:214`／`summary.wxml:214` 确为 `<bottom-nav role active />`（未传 `jade`）→ 旧皮肤（56rpx 图标、`THEME.primary #7EDA84`、label“用户”）；bottom-nav 组件 jade 分支与 `THEME.jade.action=#2D6A55` 均在位。`run-jade-foundation.js` JF-47＝app.json×registeredPages 精确 17 页（硬断言，实核）。`ledgerList confirmState:'pending'` 已含 `store_name_snapshot/oil_amount/debt_amount/request_id`（cloudfunctions/ledgerList/index.js:264-271）→ 待确认页无需 B。P-41/42/43、P-71/99、P-79 均在案可同 ID 更新。

**四条回执**：

1. **核准**：沿用现有路由＋`mode`/`view` 承载，**不动 `app.json`**（不授权 run-jade-foundation JF-47，17 页保持）。detail 的 `mode=view|edit|complete`、summary 的 `view=pending` 按复述执行。
2. **核准＋加一条**：三统计卡数字用已加载列表本地计数、全量留 B 小包；但**不得把部分/筛选后计数当全量**——`hasMore=true` 或列表处于非“全部”筛选时，数字位显示“…”（有可靠全量前不显示具体数）；全部加载完成时显示真实计数；口径与缺口写入报告。
3. **核准**：旧色扫描范围＝八面页面/组件/样式＋本轮 jade 分支；`utils/config.js` 旧键（`THEME.primary`、`statePendingBg`、`stateAcceptedBg`、`FAB.bg`）**保留不动**；jade 作用域禁用这些旧键，统一 `THEME.jade.*`。
4. **核准**：admin 新增 `bill` key（同 url、`book-open` 图标、`byRole.admin=['bill','order','user']`）＋`user.label`“用户→客户”；统计第 3 轮；UI-07 期间＝hero 文字内 picker、类型筛选＝13px 文字链（≥44px 热区）。**并加一项**：底栏四宿主统一启用 jade——除 `requests.wxml`/`summary.wxml` 外，`pages/staff/record/record.wxml` 与 `pages/admin/users/users.wxml` 各加一行 `jade="{{true}}"`（页面本体不动；UI-06/09 属第 3 轮）；白名单相应加这两个 wxml。

**其余确认**：同 ID 断言替换须交回时逐条列“旧断言→新行为”；新增只用 P-160+／JU-102+；complete-sheet 改页面内表单块后，列表页/详情页旧抽屉调用必须全部切换（P-79 守）；先补“PDF页→当前差异→文件→预期画面”表再动代码。
