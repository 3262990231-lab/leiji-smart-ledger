# JADE-03-A05-R4-R4 · A 交回报告

> A｜2026-10-09｜任务书 [round-jade-03-a-r4-r4.md](round-jade-03-a-r4-r4.md)｜规格 [visual-standard-r4-r4.md](../docs/ui-redesign/visual-standard-r4-r4.md)
> 起点：`db77f66` 未提交候选 ＋ X 热修 runner；基线 [jade-03-a-r4-r4-baseline.json](jade-03-a-r4-r4-baseline.json) 开工时复核 **188/188 文件 + 11/11 输入 MATCH**。
> 本包 **不部署、不提交、不发其他对话、A 不启动微信**；微信/真机/大字/读屏均未采集。作者自测不是 C 审。

## 0. 四行交回（末尾同格式）

1. 做了什么：B01/B02、L11、C01/C02、D01 四项前端实现完毕并跑绿 11 条离线命令；T08 按用户指示不再处理，只保留只读探针请求交 X。
2. 产出文件路径：本报告 + 24 白名单文件（19 改/5 未改）+ `tmp/jade-a05-r4-r4/` 证据（日志、T08 探针请求）。
3. 待确认：X 运行复验（390 量值/Q01–Q06 原图/真机）、T08 真机图层判定、C 独立审查。
4. 下一步：交 X 接收；本包停止，不接下一包。

## 1. 基线复核（开工）

- files：**188/188 MATCH**（24 allowed + 164 frozen）；inputs：**11/11 MATCH**；HEAD `db77f66b7bfdd2d5c018299be0fa610c63b77a3e`；`BAD=0`。
- runner 起点＝X 热修版 `225925 B / 274c800f…`；本包在其上扩三态取证（见 §6）。
- **计数时点**：R3 入包前 193/39/111 与本包起点 194/45/111 不是同一时点；本报告只按本包实际输出登记，不改旧报告。

## 2. 24 白名单文件（绝对路径根 `C:/Users/180423/WeChatProjects/miniprogram-7/`）

| 文件 | 状态 | 字节 | SHA256 |
| --- | --- | --- | --- |
| components/bottom-nav/bottom-nav.js | 未改 | 8967 | b8408db244070a30c849707f7b3fb4cfc8bfcfceb29360bb1afc5c20e72101e4 |
| components/bottom-nav/bottom-nav.wxml | 未改 | 2872 | b3e687d1a978ad4d9d3e74fcc0914ca12807375bba5e6f0eba77ac425792b75b |
| components/bottom-nav/bottom-nav.wxss | 未改 | 903 | e2fcbdcea204c31e23f504af4e5f195a8625a0486464680cb96582516122b85f |
| components/customer-trend/customer-trend.js | 改 | 23694 | 3496b17726e0701ca0d333866bbc56cd9b62a435def7502b7421912426927f7e |
| components/customer-trend/customer-trend.wxml | 改 | 3380 | 021eae45b335aa69fb17bd7cfda4c93a0dc3c1f6c0884ca12656d8315e2d4bd7 |
| components/customer-trend/customer-trend.wxss | 改 | 3337 | 808fce8424e993354b0bf39bcd54a6f3467a7f22eff12378a53044a2f3304819 |
| pages/admin/user-detail/user-detail.js | 改 | 16349 | 846744609673b8dcc7501aaa2201a34898f79bc010f4ed4263a3ae853b5b912c |
| pages/admin/user-detail/user-detail.wxml | 改 | 12190 | 3022ab139f893b98c33c34735cc13bc7450b965fcd5b7c57353d882db91acff7 |
| pages/admin/user-detail/user-detail.wxss | 改 | 3395 | be507a9c1228291c1a6defd9ba34ba9ce96476dddd440f6bfd2ec5307decb649 |
| pages/admin/users/users.js | 改 | 17352 | 14ec3046c53bce278cd89310bfc175d4aec4d080ba0893fa4acd56487634aa7b |
| pages/admin/users/users.wxml | 改 | 9898 | 24924b0a317434af0b8399ee7373250e960523c145e88086d85eb529cc39a3d5 |
| pages/admin/users/users.wxss | 改 | 5054 | 38c4c663f1c702839cc054b8159449f668ff4993926ca34c64f0265293ce90dd |
| pages/finance/ledger-stats/ledger-stats.js | 改 | 41520 | 2bcec832dabee29e034e7f4d0e131279bb20aa904b3ed54ea2e2ce74450fb420 |
| pages/finance/ledger-stats/ledger-stats.wxml | 未改 | 12177 | 8a5d5d09f2f6f44e75a136c0ab890f336a1898df9bf5ea84d01b2aba942f1eff |
| pages/finance/ledger-stats/ledger-stats.wxss | 未改 | 4226 | af46f2d3659b7ab532d53cc17856071d5bc804122ebeba5496b21a2364622044 |
| pages/finance/summary/summary.js | 改 | 77054 | bb601e12061b379617048852359ba4a05846b9257dc656855b40a2285a64b1f5 |
| pages/finance/summary/summary.wxml | 改 | 13579 | 3f96492fbd7d044487adfa2a8d81f405aed8cad4312bae8cdd52d464f45a558f |
| pages/finance/summary/summary.wxss | 改 | 17332 | df129b680e28dc737f456d90510cca63bcc34e9465c544045557b40479f860e1 |
| styles/jade.wxss | 改 | 36917 | 1bf48ff7e8e710066e24fc50305340eb0294164c23f28f19ea23f13ca8564b16 |
| tools/local-test/run-jade-stats.js | 改 | 74079 | bd2ac86d781879ce936ef0fddc717934fbba52d5f9ca0e30a549e0765311e180 |
| tools/local-test/run-jade-user.js | 改 | 232169 | 06bbb3c1ce4f60b110121b8d7cbeabe050733e7bc2328db24af2391b8da3697b |
| tools/local-test/run-ledger.js | 改 | 60350 | e12f0f517e4da7fcb553e6a9fd7658c78f51757addbf99fb01adac50ecec5c7f |
| tools/local-test/run-pages.js | 改 | 463374 | 40a947e5bfe1917481e4e76e874334448362d1fd3103faa7e3cfed025ae247dc |
| utils/statistics.js | 改 | 24635 | 728503e08eff631846b41846f4a7ffe8ea51afd3619f342c493e7c1f3acac99f |

**冻结零漂移**：164/164 frozen 与 11/11 inputs 逐字节逐 SHA 复核 `BAD=0`（改动只落在 24 白名单内）。
新增交付文件：本报告、`tmp/jade-a05-r4-r4/`（日志/探针请求；不进 git）。

## 3. §5 逐项实现（规则→选择器→目标→实现→证据）

### B01 期间行触顶接替（summary 三件套）

- 期间行保持流内（`.ledger-period-slot` 包住原 picker）；接替条 `.ledger-month-bar`：`position:fixed; left/right:18px; background:#173E32`，`top` 由 JS 注入。
- 阈值＝期间行文档坐标（`.ledger-period-slot` 渲染后量一次缓存）− **实际导航下沿**（`.ledger-stream` 文档顶偏移＝top-nav 占位高，量不到才回 navH）；显示 `≥阈值+2`、恢复 `≤阈值−2`；**不写 scrollTop=100、不逐帧 selectorQuery、不调 pageScrollTo、不重建 entries/days**（滚动只 setData `monthBar*`）。
- 内容：`2026年10月  支出 ¥2,002.23  入账 ¥11,027`，取自同月 overview 原始元值；未加载写 `—`（不沿用旧月/0）。视口换月时月份与两项金额同一次 setData；固定条实高计入表头月份判定线；期间热区 ≥44（picker 包月份文本）。
- 证据：`P-199`（阈值=297、299 接替、296 保持、295 恢复、深滚 keys 无 days、`top:103px`）；`L-44/L-45/L-46`；`JS-` 无回归。

### B02 月分隔条尺寸与长金额（summary.wxml/wxss + styles/jade.wxss）

- 三组：月份 13/600/行高20；支出、入账两组（标签+金额 12/400、tabular-nums）；组间 gap8、组内 gap4；浅玉底 `#DFEBE4`、padding 8px 10px、圆角10、单行36；放不下按组换行、不缩字号、不省略；极端单组可组内横看（提示语随固定条）。
- 金额去 `shortMoney`：2002.23→`¥2,002.23`、11027→`¥11,027`；`utils/ledger.js` 与旧 `summaryText` 契约不动（P-110 原语义仍过）。

### L11 客户页顺序与位置（users 三件套）

- 顺序：品牌/客户抬头 → 搜索卡 → 管理入口卡（先归属申请，再代理码）→ 账号列表卡（标题/筛选/范围说明/行/分页）；筛选移入列表卡；全量租户摘要收进卡内折叠（默认收起）。
- 搜索：标签14/500；输入 48.8/16/1px `#84988C`/圆角10；右按钮 52×46（CSS 放大镜图标18、aria-label）；有词时输入右端内嵌 44 清空热区并预留文字位，无词隐藏；去掉第三个大按钮。
- 管理：归属申请摘要 `pendingCount>0 → N 条待处理 / ===0 → 暂无待处理`；摘要行展开卡内 `pendingChanges`（接受/拒绝与二次确认不变）；行上下12、分隔1、箭头18。
- 列表行：名称16/600＋角色标签；次行优先真实门店、无则脱敏辅助；右欠款红标签或正常/停用标签＋箭头；解锁风险行保留；注册/结清字段移详情（P-188 反向断言 detail 仍可达）。长名换行、长欠款尾组可另起一行完整显示。
- 证据：`P-188`（迁移后仍原 ID）、`P-196`（迁移后仍原 ID）、`P-200`（新增；筛选点击零新增请求，U-09 分页/租户边界未动）。

### C01/C02 三态与双轴（statistics.js、customer-trend、ledger-stats.js）

- 真值表（唯一实现 `statistics.nextCustomerMode`）：people＋消费→both；consumption＋人数→both；both＋人数→consumption；both＋消费→people；单开点自己＝保持＋轻提示「至少保留一项」；非法值回 people；旧两态缓存原样兼容、both 可保存/恢复；父 `customerMetric` 单源，父按 `series` 重算、不信任子传绝对值；切显示项保留选中日期、切期间清无效桶。
- 图：both＝同图三线、左轴人右轴元各自上限与刻度（两侧刻度区最小34，12px 标签宽+8 扩大）；消费客户虚线＋空心圆、新增注册虚线＋方点、消费金额实线＋菱形；单开保留 R3 样式；未来 null 断线；图例/单位/aria-pressed/点读/文字数据同一组 trend。
- 证据：`JS-11`（迁移为真值表四步＋保护＋保留桶）、`JS-46`（六态转移/非法/保护）、`JS-47`（3/700 双轴、padding≥34、dash 序列、方点/空心圆/菱形）、`JS-48`（文字数据/读数/图例带人·元）、`JS-49`（both 保存、详情固定 consumption）、`P-201`（页面级真值表/非法/伪造 mode/保留桶）。

### D01 客户详情按 S42/S49 重排（user-detail 三件套）

- 顺序：返回导航 → 墨玉身份/消费抬头（padding 10/18/34、姓名27/700、期间标签13、金额39/500 `¥`两位小数、副行13）→ 独立三卡（消费笔数/订单加油量/当前欠款；K01–K10 公共几何、欠款红仅值、当前时点说明13）→ 消费趋势卡（212高、消费单线、R3 五段点读区、真实 asOf＋选中桶）→ 期间统计说明卡 → 客户资料折叠（52高、默认收起、label14/值15）→ 最近记录（对象/状态＋日期/量在左、真实金额在右、不把升当元）→ 客户管理折叠（页面最末52高、默认收起、既有五项）。
- 期间两项（44/15/圆角10/gap7）写真实所选期间：`2026年10月 · 按日` / `2026年 · 按月`；切换复用 `customerDetail`、同一 `userId`；从排行传入期间优先。
- 证据：`P-189`（原 ID 保留：数据分区/零消费 ¥0.00/五项许可/零系统弹层）、`P-202`（新增：新顺序、静态、两项文案、折叠默认收起、切换后调用 `customerDetail:doc_u1:year:2026`）。

### T08（未处理，按用户指示）

- 用户 2026-10-09 指示「不用管」：本包**不做定向修**、不改 bottom-nav 几何、不硬编码 34px。
- 保留只读探针请求 `tmp/jade-a05-r4-r4/t08-probe-request.md`（4696 B / `521c767a…`）与 runner `15b-nav-geometry` 探针；静态守卫 `P-203` 只证明 cover 分支 env 几何未回退与探针在位，**不宣称 T08 达标**。

## 4. 旧断言迁移（逐 ID；只增不减，不改相反断言逼实现回退）

| ID | 原语义 | 新语义 | 等价/更强 |
| --- | --- | --- | --- |
| P-51 | 可点文字 ≥36rpx（含搜索） | 搜索按钮改 52×46 图标＋aria-label；命名检查接受 aria-label（几何由 P-196 看护），其余可点文字门槛不动 | 等价（控件从文字改图标是用户规格；触达/命名仍被查） |
| P-52 | 管理密度正文 ≥13px | 放行 R4-R4 明文紧凑语义 5 类（月条 12/13、最近记录小字 12），其余仍 ≥13px 并逐条记录 | 更精确（窄化放行名单并点名） |
| P-188 | 品牌→搜索→列表→管理 | 品牌→搜索→管理→列表；行字段改「门店/欠款/状态/解锁」＋注册/结清必须在详情可达 | 等价（用户覆盖顺序；字段移动有反向断言） |
| P-196 | 筛选在搜索后、列表前、14px | 筛选移入列表卡内、15px | 等价（用户覆盖位置与字号） |
| JS-11 | 两态互斥（people↔consumption） | 三态真值表四步＋最后一项保护＋保留选中日期＋伪造 mode 拒绝 | 更强（六态转移与保护） |

## 5. 新增用例

- `run-pages`：P-199（B01/B02）、P-200（L11）、P-201（三态父页）、P-202（D01）、P-203（T08 探针/几何静态）。
- `run-jade-stats`：JS-46…JS-49（三态真值表、双轴三线、同源文字/读数、缓存与详情单线）。
- `run-ledger`：L-44…L-46（月显示小数、接替阈值与回差、遮挡判定线）。
- `run-jade-user`：JU-112（三态取证步骤＋保护＋双开滚进底栏带＋只读几何探针；X 的 offset/size 与 CanvasTouch x/y 热修保留）。

## 6. 命令与原始结果（日志见 §7）

| 命令 | 结果 | 退出码 |
| --- | --- | --- |
| `powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | FAIL=0 WARN=1（WARN 仅 dead-feature 清单，**无 `statistics|…`**） | 0 |
| `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | FAIL=0 WARN=1（同上） | 0 |
| `node tools/local-test/run-pages.js` | PAGE PASS=199 FAIL=0（起点194；迁移4＋新增5） | 0 |
| `node tools/local-test/run-jade-stats.js` | JADE-STATS PASS=49 FAIL=0（起点45；迁移1＋新增4） | 0 |
| `node tools/local-test/run-jade-user.js` | JADE USER PASS=112 FAIL=0（起点111；新增1） | 0 |
| `node tools/local-test/run-jade-foundation.js` | PASS=54 FAIL=0 | 0 |
| `node tools/local-test/run-jade-progress.js` | PASS=66 FAIL=0 | 0 |
| `node tools/local-test/run-jade-finance.js` | PASS=11 FAIL=0 | 0 |
| `node tools/local-test/run-ledger.js` | FEATURE PASS=46 FAIL=0（起点43；新增3） | 0 |
| `node tools/local-test/run-requests.js` | PASS=67 FAIL=0 DEFECT=0 | 0 |
| `git diff --check` | 无空白错误（日志为 core.autocrlf LF→CRLF 警告） | 0 |

## 7. 证据文件（`tmp/jade-a05-r4-r4/`）

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| t08-probe-request.md | 4696 | 521c767a557e5e435fdfb7dcd81d1836d75c2e22d2cd78030128c9e64a51640e |
| logs/selfcheck-ps51.txt | 2386 | b9aa3e0454cec882d3be0bbee40f141d83214b179ad34e8db9cb780249468667 |
| logs/selfcheck-pwsh.txt | 2386 | b9aa3e0454cec882d3be0bbee40f141d83214b179ad34e8db9cb780249468667 |
| logs/run-pages.txt（R1 修订后重跑） | 54498 | ae4b6c558d340144bf4b19517acfa18160a635ac7f43f5151596cf33dab5dfe3 |
| logs/run-jade-stats.txt（R1 修订后重跑） | 13786 | b47b97ecc832c42007680fac6b2265c1b06dd7272c1abe72dc13587ddf5d37c3 |
| logs/run-jade-user.txt | 14612 | be0143b8bfde108a8a7b829b0b5f61b6b219b31bbcf5cc9dcccb8bee3628fc6a |
| logs/run-jade-foundation.txt | 4168 | df59bddfed44cce10bb9ab962e2c01878f8d6cff384c177411be29f3bcdc5973 |
| logs/run-jade-progress.txt | 5539 | f06f1769ad56a9da0b8556ca297e10d06f02ead834643a06af1068d3ecb17a4c |
| logs/run-jade-finance.txt | 2352 | 75f2e43d33bf9ffca89c15a9e6b099a531176b6b647c947a82cce06a3a92fba8 |
| logs/run-ledger.txt（R1 修订后重跑） | 10317 | 0e8cc31b36d63be0852beeea339ce1d0a65d92f335856f96df310644b1d59a5a |
| logs/run-requests.txt | 14839 | 6d4d71342e73e4e71a777dd0e348be8adcdc7a7f838aa16428cb8d65cf5c9832 |
| logs/git-diff-check.txt | 4435 | 4ea8ea0ac9c1187cd4a7da3057f5370df300e708ace632266e0128b3b79bce19 |
| view/12-people-nav-bottom3x.png（检查用放大裁片，非交付素材） | 16078 | 3432d99f81691394a84f4f680c4415922b90f71986c8a91ef82515384a98f6cd |
| view/13-consumption-nav-bottom3x.png（同上） | 15057 | 61c32d3743f92ce7c41e0b6545e22867ab7aa0ed116cfad562c83d75afaa423c |
| view/11-money-nav-bottom3x.png（同上） | 11257 | 0e28383f28744a68f9f03275e07fb8d0bdd3619b33b136508fbf755adbdd053a |

## 8. PDF 数据适配差异（必须明示）

- S42「9 月收款与挂账」需要**所选期间的订单实收 / 对应订单原始欠款**拆分；`statistics.customerDetail` 现无该两字段。
- 本包在**同卡位**呈现「期间统计说明」：期间消费、当前欠款（当前时点）与已确认口径；明确写入「当前接口未提供所选期间的订单实收/原始欠款拆分，本卡只呈现期间消费与当前欠款，不推算实收」。
- 不伪造拆分、不用最近 10 条求和、不用「消费−当前欠款」推实收、不填假 0；本包不改后端。S42 其余布局（抬头、三卡、趋势、资料、最近记录、管理）按标准重排。

## 9. 未采集 / 未验证

- 微信开发者工具运行（390 量值、Q01–Q06 原图/真实点击拖动）、T08 真机图层判定、320/375/430 与系统大字、读屏、真机验收：**全部未采集**（A 不启动微信）。
- 本包不改云函数、app/config/路由、top-nav、JSON；11 项基线输入未动（inputs 11/11 MATCH）。
- 离线夹具（mock）只证明 JS 逻辑与静态接线，不证明微信渲染、真云、部署或真机。
- T08 仍未关闭（用户指示本包不处理）；只交了只读探针请求。

## 10. 四行交回

- 做了什么：B01/B02、L11、C01/C02（三态＋双轴）、D01 实现与离线验证完毕；旧断言按新规格迁移 5 条、新增 13 条；T08 保留探针交 X。
- 产出文件路径：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-03-a-r4-r4.md` ＋ §2 的 24 文件 ＋ `tmp/jade-a05-r4-r4/`。
- 待确认：X 运行复验（三态 9 类边界/月跨阈值/详情两来源两粒度/T08）、C 独立审查、真机与大字验收。
- 下一步：交 X 后停止；不部署、不提交、不接下一包。

## 11. R1 修订（运行闸门 R-J04-A05-R4-R4-01）

- 现象：`03-customer-both` 的文字数据行金额带 `¥`；运行闸门要求「元」。
- 修法（只按 X 指令，不动运行断言与 runner）：
  - `utils/statistics.js` `textRows` 的 consumption／both 两分支改为 `plainMoney(cents) + ' 元'`
    （去币符、去整数尾零；无 cents 时把展示字段去 `¥` 后补「元」，不反向解析金额）；
    people 分支不带元、`未发生` 语义与 `readoutOf`（原本就是「元」）不动。
  - 离线同步：`JS-48` 期望改为 `…消费金额 700 元` / consumption 行 `700 元` 且不得含 `¥`；
    `JS-11` 的 both 同源子串由 `700.00` 同步为 `700 元`（同一格式口径，非运行断言）。
- 修订后文件：`utils/statistics.js` **24635 B / `728503e08eff631846b41846f4a7ffe8ea51afd3619f342c493e7c1f3acac99f`**；
  `tools/local-test/run-jade-stats.js` **74079 B / `bd2ac86d781879ce936ef0fddc717934fbba52d5f9ca0e30a549e0765311e180`**。
- 修订后重跑 11 条命令：PS5.1/pwsh selfcheck FAIL=0/WARN=1；run-pages 199/0；run-jade-stats **49/0**；
  run-jade-user 112/0；foundation 54/0；progress 66/0；finance 11/0；run-ledger 46/0；requests 67/0；`git diff --check`=0。
  冻结 164/164 零漂移、inputs 11/11 MATCH 不变。日志 SHA 见 §7（标注「R1 修订后重跑」的三条已更新）。
- 示例（离线直读）：both＝`消费客户 3 人 · 新增注册 2 人 · 消费金额 700 元`；consumption＝`2,002.23 元`；未发生桶仍 `未发生`。
