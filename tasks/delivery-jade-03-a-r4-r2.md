# JADE-03-A05-R4-R2 · A交回（统计 Canvas × 固定底栏 层级修复）

> 2026-10-08｜A｜起点＝当前 R4-R1 未提交候选（HEAD `db77f66`）｜只做本包 §2 唯一目标，交 X 后停止。

## 0. 四行交回（COORD-06）

- **做了什么**：先核基线（27/27 MATCH，13 allowed＋14 frozen；4 份输入 SHA MATCH；pages192/stats38/user110/foundation54/progress66/finance11/ledger43/requests67 与双 selfcheck FAIL0/WARN1 均对上）。R2-01 用 X 原图＋像素复核＋节点对照＋官方资料判根因：**canvas 处于原生层（同层渲染未生效/被降级），普通 view 的 z-index（底栏 `position:fixed;z-index:20`）盖不住它**；排除"底栏没画"与"画布未裁剪"。R2-02 按官方自定义 tabBar 推荐法修复：底栏新增 `cover` 属性，jade+cover 分支改用 **cover-view/cover-image 原生覆盖层**（外层 fixed＋1px 顶线节点＋四格 flex＋cover-image 24px＋14px 标签＋14×3 选中短线），几何/色值仍由 `utils/config.js` 单一来源拼出，view 分支与旧模式零改动；**仅统计页**显式开启（`pages/finance/ledger-stats/ledger-stats.wxml`），其余页不换层。R2-03 未改任何图表/请求/业务逻辑（data-mode、customerMetric 单源、受控组件、小写事件原样）。R2-04 修取证 runner：输出目录改系统临时目录＋项目内路径拒绝守卫、逐步留痕（API+选择器+动作+route+模式）、点击按 `data-mode` 取目标、截图前等待预期状态、模式不同却同 SHA 判无效、新增三态"图表滚进底栏带"对照取证。
- **产出文件路径**：本报告 `tasks/delivery-jade-03-a-r4-r2.md`；改动 6 文件＋未改 7 文件见 §5；日志 `tmp/jade-a05-r4-r2/logs/`；分析裁片 `tmp/jade-a05-r4-r2/evidence/`。全部命令见 §4。
- **待确认**：① 本包未运行微信/模拟器（R2-05 单一所有者），cover-view 覆盖层在开发者工具与真机的实际渲染、底栏四项真点、消费真点击链、三态底栏原图/四宽度/大字均待 X 复验；② `styles/jade.wxss`、`ledger-stats.wxss`、`bottom-nav.wxss` 未改，顶线由 1px cover-view 节点等价呈现（cover-view 不支持单边 border），若 X 复验认为与 1rpx hairline 有可见差，请按实图裁定；③ 其他页（home/progress 的 jade-sheet 底部弹层依赖"盖住底栏"）未换层，原因见 §7。
- **下一步**：X 按任务书 §8 运行修后 runner（390 首屏/滚至底栏三态＋四项点击＋消费真点击链），并补 320/375/430/大字；A 停止——不提交、不部署、不接下一包。

## 1. 基线核对（开工第一步，只读）

- `tasks/jade-03-a-r4-r2-baseline.json`：27 个候选文件 **27/27 MATCH**（allowed 13、frozen 14），无漂移；未发现他人修改被覆盖。
- 输入核对（SHA 全 MATCH）：`tasks/round-jade-03-a-r4-r2.md` 7900 B、`tasks/delivery-jade-03-a-r4-r1.md` 39894 B、`docs/ui-redesign/visual-standard-r4.md` 25025 B、`docs/ui-redesign/coordination.md` 19681 B。
- 接收基线（本机复跑）：pages 192/0、run-jade-stats 38/0、run-jade-user 110/0、foundation 54/0、progress 66/0、finance 11/0、ledger 43/0、requests 67/0；PS5.1/7 selfcheck 各 FAIL=0/WARN=1。

## 2. R2-01 根因判定（现象 → 对照 → 排除）

**现象（只认已证实）**：X 原图 390×844、SDK 3.17.3——

- `money.png`（552×1193 原 PNG）：轴字 `0/1/11/21` 落在底栏图标行。我的像素复核（裁片 `tmp/jade-a05-r4-r2/evidence/bottom-money.png`）：底栏顶边 hairline（#E9EFEB/#E8EEEA）在 y=1040-1041 于 x=10 与 x=276 两列**都存在**（底栏自身在绘制），而图表墨水（#D7E2DA 网格 y=978、轴字）位于其上/穿过它。
- `people.png`：0/2/3 刻度与整条网格线横穿底栏白底与图标/文字行，折线下探到 Home 指示区（裁片 `bottom-people.png`）；`bottom-consumption.png` 同源。

**节点对照**：

| 对象 | 节点 | 事实 |
| --- | --- | --- |
| 图表 | `#moneyBarCanvas`、`#moneyPieCanvas`（页面）与 `#trendCanvas`（customer-trend 组件），`type="2d"` | 墨迹均在自身元素盒内（140/140/212px）；元素盒随页面滚入底栏带 |
| 底栏 | `components/bottom-nav/bottom-nav.wxml` 的 `.jade-nav-bar` | 内联 `position:fixed;left:0;right:0;bottom:0;z-index:20`，DOM 顺序在内容之后 |
| 对照组 | 账单/订单页（同底栏、无 canvas） | 无遮挡 → 变量只剩 canvas |

**排除**：① 不是"底栏没画"——hairline 与四格在两种图里都完整存在；② 不是"底栏 z-index 写低"——页面内无更高层叠上下文，若 canvas 参与普通层叠底栏必胜；③ 不是"画布越界未裁剪"——canvas 无盒外墨迹，遮挡是"元素盒滚到栏下但层更高"。

**官方资料（COORD-09：先查文档/GitHub 维护方）**：

- 官方《[自定义 tabBar](https://wdk-docs.github.io/wxadev-docs/framework/ability/custom-tabbar.html)》（文档镜像）：*“推荐用 fixed 在底部的 cover-view + cover-image 组件渲染样式，以保证 tabBar 层级相对较高。”*
- 官方《[cover-view](https://wdk-docs.github.io/wxadev-docs/component/cover-view.html)》：最外层 cover-view 支持 `position:fixed`（1.9.90+）；只支持基本定位/布局/文本样式；**不支持单边 border**；支持 z-index；默认 `white-space:nowrap;line-height:1.2`；`aria-role` 仅可设 `button`。
- 官方 org 仓库《[miniprogram-barrage](https://github.com/wechat-miniprogram/miniprogram-barrage)》：*“在开发者工具上，canvas 的渲染方式无法使用 view 等普通组件覆盖…需采用 cover-view。真机上可以使用普通的 view 覆盖。”*
- 本项目历史（[docs/70 U-19](../docs/70-stage-report.md)）：同工具链已实测「canvas 画布层盖住 z-index:3 的 DOM 气泡」，当时结论即「纯 .wxss 无手段」、备选③＝cover-view。
- **结论**：根因＝**canvas 原生层在普通 view 之上**；修复必须把底栏放进原生覆盖层（cover-view），而不是调 z-index 或裁剪画布。

## 3. R2-02 / R2-03 实现

- `components/bottom-nav/bottom-nav.js`：`styles(jade, role, cover)` 增加 `nativeCover` 判定与 `lineStyle`；jade 分支补 `box-sizing:border-box`（原来自 wxss 类）与 label `line-height:1.55`（cover-view 默认 1.2，必须显式）；新增属性 `cover`（默认 false）并纳入 observer/`refresh()`；**未改** role/items/权限/路由/onTap/会话订阅。
- `components/bottom-nav/bottom-nav.wxml`：拆双分支——`wx:if="{{jade && cover}}"` 走 `<cover-view class="jade-nav-bar" style="barStyle">`（内含 1px 顶线 cover-view、四格 cover-view 列表、`cover-image` 图标、`cover-view` 标签与 14×3 选中短线；保留 `bindtap="onTap"`、`data-key`、`aria-role="button"`、`aria-label`、`wx:if="{{jade && item.selected}}"`）；`<view wx:else>` 原样保留。类字面量仍只有 P-46 白名单三项（新钩子用 `data-part`）。
- `pages/finance/ledger-stats/ledger-stats.wxml`：`<bottom-nav jade="{{true}}" cover="{{true}}" …>`（仅统计页 opt-in）。
- **未改**：`ledger-stats.js`（取轴/柱高/请求/单位/交互全不动）、`ledger-stats.wxss`、`customer-trend.js/.wxml/.wxss`、`styles/jade.wxss`、`bottom-nav.wxss`（原 SHA 见 §5）；未改 14 个冻结文件。
- 正例目标：图滚到栏下时，底栏白底/图标/文字/短线与安全区均无图表像素且四项可点；反例（透明藏图、清数据、推空、缩字、删导航）一律未采用。

## 4. 命令与原始输出（副本 `tmp/jade-a05-r4-r2/logs/`）

```text
powershell tools/selfcheck.ps1               EXIT=0  FAIL=0  WARN=1
pwsh tools/selfcheck.ps1                     EXIT=0  FAIL=0  WARN=1
node tools/local-test/run-pages.js           EXIT=0  PAGE PASS=193  FAIL=0  (total 193)（基线192＋P-197）
node tools/local-test/run-jade-stats.js      EXIT=0  JADE-STATS PASS=39 FAIL=0 (total 39)（基线38＋JS-39）
node tools/local-test/run-jade-user.js       EXIT=0  JADE USER PASS=111 FAIL=0 (total 111)（基线110＋JU-111）
node tools/local-test/run-jade-foundation.js EXIT=0  JADE FOUNDATION PASS=54 FAIL=0 (total 54)
node tools/local-test/run-jade-progress.js   EXIT=0  JADE_PROGRESS_SUMMARY: PASS=66 FAIL=0 TOTAL=66 MOCK_ONLY
node tools/local-test/run-jade-finance.js    EXIT=0  JADE-FINANCE PASS=11 FAIL=0 (total 11)
node tools/local-test/run-ledger.js          EXIT=0  FEATURE PASS=43 FAIL=0 (total 43)
node tools/local-test/run-requests.js        EXIT=0  PASS=67 FAIL=0 DEFECT=0 (total 67)
git diff --check                             EXIT=0（仅 LF→CRLF 提示，无空白错误）
```

（另跑不回退抽查：run-cases 40/0/DEFECT=1 既有、run-features 25/0、run-records 41/0、run-services 11/0、run-session 18/0、run-jade-statistics 27/0。）基线日志 `baseline-*.txt`、终检 `final-*.txt` 均在归档目录。

## 5. 13 文件白名单差异（改 6 / 未改 7）＋27 冻结校验

**改动 6（绝对路径 · 字节 · SHA256）**

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.js` | 8967 | `b8408db244070a30c849707f7b3fb4cfc8bfcfceb29360bb1afc5c20e72101e4` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/components/bottom-nav/bottom-nav.wxml` | 2872 | `b3e687d1a978ad4d9d3e74fcc0914ca12807375bba5e6f0eba77ac425792b75b` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/pages/finance/ledger-stats/ledger-stats.wxml` | 11117 | `1009b5830ff632837ed0e36512b4dbdfde0793912c1cbe8a3775775c00aa0030` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-pages.js` | 444523 | `09a37d455da878bddefcb94ea5402ce1cf71821f7b93eeebd5796564b9dcf3e1` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-stats.js` | 48807 | `112043c517e84727b2a72dbe33e1886d2e6543c7dc2c75ae57d509a19c2ad1ce` |
| `C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js` | 223092 | `a2204bb8d5f0a482f43810dc48fa266830fc6498dae4aef4d3fe999f83ad9497` |

**未改 7（记录原 SHA，逐字节与基线一致）**：`pages/finance/ledger-stats/ledger-stats.js` 34171/`fea74137…`、`ledger-stats.wxss` 4048/`4c883ff2…`、`components/customer-trend/customer-trend.js` 15096/`acbf01bd…`、`customer-trend.wxml` 2994/`7fdec4a2…`、`customer-trend.wxss` 2742/`20e39cdf…`、`styles/jade.wxss` 32937/`7276f825…`、`components/bottom-nav/bottom-nav.wxss` 903/`e2fcbdce…`。

**27 冻结校验**：21 项与基线 JSON 逐字节 MATCH（含全部 14 个 allowed=false：ledger-stats.json、customer-trend.json、summary.{wxml,wxss,js}、requests.{wxml,wxss,js}、users.{js,wxml,wxss}、user-detail.{wxml,wxss}、utils/statistics.js）；6 项为本包白名单改动（上表）。无 DRIFT。

**新用例**：P-197（run-pages：cover 分支结构＋仅统计页 opt-in＋lineStyle/barStyle 差异＋与 view 分支 items/spacer/icon/label/marker 逐字符串同源＋4/2/2/4）；JS-39（run-jade-stats：同上＋keys=ledger,order,stats,user、selected=stats）；JU-111（run-jade-user：runner 源码守卫——项目外输出根/项目内拒绝/`jade-a05-r4-r2-` 前缀/`R4R2_STEP=` 留痕/`pickByDataMode`/同 SHA 失效/`placeChartAtNav`）。本报告为第 7 个改动文件，字节/完整 SHA256 由 X 按文件复算。

**分析裁片（本包新增，非 X 原件）**：`tmp/jade-a05-r4-r2/evidence/bottom-money.png` 16410/`60e10eeb…`、`bottom-people.png` 22676/`80c886d2…`、`bottom-consumption.png` 21716、`zoom-money-bottom.png` 28677/`3dbd79e0…`；X 的 5 张原图逐字节未动（`preview/raw` 复核 5/5 SHA MATCH）。

## 6. R2-04 取证 runner（run-jade-user.js，A 只准备不运行）

- 输出目录：一律 `fs.mkdtempSync(path.join(os.tmpdir(), 'jade-a05-r4-r2-…'))`；新增守卫——`path.relative(mock.ROOT, output)` 若落在项目内直接抛错拒绝启动；恢复核验结束后才归档、原字节 SHA 保持。
- 逐步留痕：每步 `R4R2_STEP={step,api,selector,action,route,mode,sha256}`（含 `01-money-first` 九节点几何、02/03、10、11–13 三态底栏取证、14 覆盖层节点探针）。
- 点击目标：页面 `金额统计/客户统计` 与组件 `人数/消费金额` 均按 `data-mode` 取值（不再用 nth-child/下标）；tap 后 `waitForState` 等待父页 `mode`/`customerMetric`＋子 `mode/innerMode/unit/legend` 闭环，再截图；`04` 刷新仍走 `wx.startPullDownRefresh()` 真生命周期。
- 同 SHA 失效：相邻截图若"模式不同却同 SHA"抛错，不记“场景已覆盖”；`11/12/13` 三个底栏态先断言 `canvas.bottom − nav.top ≥ 12px`（几何先证进入底栏带）。
- 恢复守卫原样：`saveRuntimeSession` / `cleanupRuntime` / 三事实 / 异常收集 / 180s 期限未改；`r4ReadonlyFixture` 与 `mockWxMethod('cloud.callFunction', …)` 原样（JU-108/109/110 仍绿）。

## 7. 未采集与边界

- **未采集**：微信编译、模拟器真实渲染与点击（本包不自行启动/注入）、消费真点击链、四宽度（320/375/430）与 390 实测几何、系统大字/读屏/键盘、真机/OS/微信版本、C 独立审查、用户最终视觉验收。上表命令仅为离线替身证据。
- **仅统计页换层的原因**：`pages/user/home`、`pages/user/progress` 的底部弹层（`jade-sheet`，z-index:110）当前依赖"弹层盖住底栏"；若全站改 cover-view，底栏会顶到弹层之上（弹层底部约 106px 被盖住、点击被底栏接走），这既超白名单也与本包目标无关。统计页无底部弹层（`jade-dialog` 为居中卡、toast 固定 `bottom:132px`，均不与底栏矩形相交），故按页 opt-in。
- **cover-view 的已知限制**：不支持单边 border → 顶线用 1px cover-view 节点等价呈现；默认 `line-height:1.2` → jade label 显式 1.55；不支持 overflow:visible / shadow（本底栏未使用）。真机上普通 view 可盖 canvas、cover-view 仍在其上，两层语义不冲突；真机表现仍未采集。
- 若 X 运行时 `data-mode` 选择器或 cover-view 点击仍失败：按"脚本选择器失败≠生产点击失败"记入失败阶段/optionalFailures，不据此重写业务逻辑（没有独立反例）。

## 8. 停止

源码与离线交回 X 后停止：不提交、不部署、不派代理、不发其他对话、不接下一包。
