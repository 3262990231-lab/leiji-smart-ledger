# 小程序「订单 / 工单 / 服务单」列表与详情 UI 设计调研（第 01 路）

> 产出物：`tasks/` 目录 · 第 01 路调研文档（订单 / 工单 / 服务单的**列表与详情** UI 设计）
> ⚠️ 本文**故意不写出自己的完整文件名**：文件名尾部是「两位数字 - 主题 .md」的形状，
> 会被 `tools/selfcheck.ps1:110` 的正则当成一条**悬空的文档引用**，让自检 `FAIL=1`（根因见 §0.1）。
> **不要「好心」把完整文件名补回来** —— 会重新弄红自检。
> 范围红线：**不谈支付、不谈卖货转化**（本项目不做在线交易，见 `AGENTS.md` 硬规则 7）

---

## 0. 调研条件与可信度声明（**必读，先说清楚哪些能信**）

**本次会话没有任何外网访问能力。** 三条路都实测失败：

| 通道 | 结果 | 原文 |
| --- | --- | --- |
| `web_search` | 被会话策略拒绝 | `ToolCallError: the user rejected tool "web_search"` |
| `web_fetch` | 被会话策略拒绝 | `ToolCallError: the user rejected tool "web_fetch"`（对 `tdesign.tencent.com` / `vant-ui.github.io` / `developers.weixin.qq.com` 三个域名均同） |
| `pwsh` 出网 | 被策略代理拒绝 | `FAIL: 基础连接已经关闭: 接收时发生错误。` |

**由此产生三条硬约束，全文遵守：**

1. **本文件不含任何"本次联网核验过"的外部链接。** 一个都没有。
2. 外部库的信息只有两类来源，全文逐条标注：
   - **【仓库既存】** = 本仓库早前调研已记录、**有仓库内行号可追溯**（记录日期 2026-10-01，见 `docs/76-todo.md:367-370`）；
   - **【未核验】** = 来自模型记忆，**禁止直接对外引用**，全部集中在 §2.3 与 §3.3，供下一次联网会话核验。
3. 引用分级沿用本项目既有口径（`docs/05-research-conclusion.md:116`）：
   **只有官方域名（`developers.weixin.qq.com` / `docs.cloudbase.net`）才算依据。**

**所以本文件真正的可核验价值在两处**：§2.1（本项目自身现状，文件+行号，100% 可复核）与 §4（全部改造建议都建立在这些行号上）。
§2.3 / §3.3 是**待核验清单**，不是调研结论。

### 0.1 自己踩到的坑：文件名会被自检当成「悬空文档引用」

本文件的文件名尾部是「两位数字 - 主题 .md」的形状。`tools/selfcheck.ps1:110` 用一个正则扫描**所有 .md 的正文**，
把这种形状的字符串当成「引用了某份文档」，再去 `docs/`、`tasks/`、`tasks/round-*` 三处找同名文件。
因为文件名里那两位数字前面是**连字符**（不在该正则 look-behind 的排除集 `[A-Za-z0-9_]` 里），**文件名自己就会被抠出来当引用**，
而仓库里并不存在那份「被引用的文档」 → 自检 `FAIL=1  RESULT: NOT READY`。

这**不是本文件的内容错误**，是检查器的**已知误报类型** —— `tools/selfcheck.ps1:103-109` 已经打过两次补丁，
分别针对 `line-b-b15-review-task.md` 与 `round-10-b.md` 这两个先例。本文件的形状是**第三次触发**，
**根因在检查器的解析规则，不在文档**。

- **本文件的处理**：正文不再出现自己的完整文件名（只写 `tasks/` + 路数 + 主题）。
- **建议的根治**（归属方是 `tools/selfcheck.ps1` 的维护者，**本文件作者未改动该脚本**）：
  在 `selfcheck.ps1:116-118` 的解析里再并列一条 `tasks/*-<ref>` 的通配匹配，与既有的 `tasks/round-<ref>` 同款。

---

## ① 结论摘要（10 行）

1. **最该抄的不是某个组件库，而是"竖排时间轴"这一个形态** —— 本项目详情页的「状态时间线」现在只是一串纯文字行，是全页最明显的形态缺口。
2. 本项目**已经有一套自洽的适老设计系统**（`app.wxss:152-197` 的字号刻度 + `.tag` 两档 + `.btn` 三档），**不需要引库**；引库反而会带来第二套 Design Token 与字号，与现有 300+ 用例冲突（此判断与 `docs/76-todo.md:368` 既存结论一致）。
3. **状态表达在列表页和详情页不一致**：列表页状态标签带 `statusClass` 颜色，详情页**不带**（`requests.wxml:131` vs `detail.wxml:18`）。同一个单在两页看起来不一样，这是最该先修的一致性 bug 级问题。
4. **标签灰 `#9aa1ab` 对比度只有约 2.6:1**（`app.wxss:71`），却用在了订单页所有关键数字的标签上（用量/应收/已收/欠款）；同仓的 `.row__label` 用的 `#6b7280` 是约 4.8:1。适老项目里这是硬账。
5. 列表卡「四个数字 + 最多四颗同色按钮」信息密度偏高，**四颗操作按钮视觉权重完全相同**，中老年用户看不出"该点哪颗"。
6. 详情页首屏被 9 行 key-value 铺满，**唯一的主动作「完成并记账」被推到第二屏**，与"一屏一个主要动作"的适老口径（`docs/45-workplan.md:43`）冲突。
7. **空态没有可点动作** —— 只有两行字，而"重置筛选"藏在弹层里（`requests.wxml:100,106-107`）。
8. 列表页给操作按钮钉了 `min-height:88rpx` 点按区（`requests.wxss:243-249`），**详情页的操作按钮区没钉**（`detail.wxss:104-106`）—— 同类元素两套标准。
9. **不建议引入任何组件库**；建议把缺口做成 3 个自建模板（竖排时间轴 / 状态徽标统一 / 带动作的空态），全部用现有刻度类，零新增字号。
10. **外部调研这一块本轮没做成**，原因见 §0；§2.3 与附录 A 是给下一次联网会话的现成任务单。

---

## ② 逐个参考对象

### 2.1 【可核验 · 本次实读】本项目订单列表 / 详情现状（**本文件唯一 100% 可核验的部分**）

这是"参考对象"里唯一我真正打开看过的：本项目自己的实现。所有行号均已逐行读过。

| # | 文件 | 行号 | 现状（实读） |
| --- | --- | --- | --- |
| 1 | `pages/staff/requests/requests.wxml` | 18 | 绿色自定义导航 `<top-nav>`，返回 + 刷新，**没有「…」**（其余状态全进筛选弹层） |
| 2 | 同上 | 24-35 | 第二排 **5 个圈**（全部/待确认/进行中/待接/筛选），**不横滑**；圈 120rpx×5=600rpx，可用宽 702rpx（`requests.wxss:89-98`） |
| 3 | 同上 | 41-102 | 「筛选」弹层 `.panel`：状态 / 欠款·未完成 / 时间 / 排序 / 搜索 + 一键重置 |
| 4 | 同上 | 106-107 | **空态 = 两行纯文字**（`{{emptyText}}` + 固定提示），无可点动作 |
| 5 | 同上 | 119-184 | 订单卡 `.order`：底色与左竖条由 `style="{{item.statusStyle}}"` 数据驱动（色值全在 `utils/config.js` 的 THEME） |
| 6 | 同上 | 129-132 | 卡头 = 门店名 `fs-36 fw-700` + 状态标签 `tag tag--lg {{item.statusClass}}` ← **状态标签带颜色** |
| 7 | 同上 | 134-156 | `.order__fields` 是 **2 列 grid**，放 4 个数字：用量 / 应收 / 已收 / 实时累计欠款；每个 = `muted fs-32` 标签 + `fs-40 fw-700` 数字 + `fs-32` 单位 |
| 8 | 同上 | 158-183 | `.order__ops`：确认入账 / {{nextLabel}} / 完成 / 详情 —— **四颗都是 `tag tag--xl`，视觉权重完全相同** |
| 9 | 同上 | 192-206 | `<complete-sheet>` 半屏填写浮层（组件只回抛 input/pick/cancel/confirm） |
| 10 | 同上 | 127 | 整卡 `bindlongpress` = 终止（admin+finance；真拦截在云函数） |
| 11 | `pages/staff/requests/detail.wxml` | 15-71 | **首屏第一张卡塞了 9 行 `.dline`**：用量/应收/已收/还欠/门店地址/经手人/预约时间/上报时间/下单备注 |
| 12 | 同上 | 18 | 状态标签 `class="tag tag--lg"` —— **没有 `statusClass`，无状态色**（与 #6 不一致） |
| 13 | 同上 | 64-70 | `.detail-actions`：接单 / 取消 / 改预约时间 / 追加备注 / 终止 五颗 `tag--xl` |
| 14 | 同上 | 79-84 | 「本单操作」卡（`wx:if="{{canFill}}"`）**排在首屏 9 行之后**，含唯一主动作 `.btn--lg`「完成并记账」 |
| 15 | 同上 | 107-112 | **「状态时间线」只是一串 `muted fs-32` 纯文字行** —— 无圆点、无竖线、无当前节点强调 |
| 16 | 同上 | 115-121 / 124-156 / 159-168 | 订单备注 / 自定义信息项 / 修改记录（字段级 diff）三张卡 |
| 17 | `app.wxss` | 152-197 | **适老字号刻度**：`fs-32/36/40/44/56` + `fw-600/700` + `.debt` + `.btn--xl/lg/md` + `.tag--lg/xl`。刻度注释：32=正文下限，36=次级关键字，40=卡片标题/关键数字，44=主按钮，56=账面总额 |
| 18 | `app.wxss` | 70-73 | `.muted` = `#9aa1ab`（**对比度约 2.6:1**） |
| 19 | `app.wxss` | 63 | `.row__label` = `#6b7280`（**对比度约 4.8:1**，达标） |
| 20 | `app.wxss` | 161-163 | ⚠️ 刻度段必须留在文件最后，靠"后出现的赢"覆盖上面的 `.muted(24rpx)`/`.tag(22rpx)`/`.card__title(30rpx)` |
| 21 | `pages/staff/requests/requests.wxss` | 243-249 | `.order__ops .tag--xl` 钉了 `min-height:88rpx`（列表页点按区达标） |
| 22 | `pages/staff/requests/detail.wxss` | 104-106 | `.detail-actions > view` **只有 margin，没钉高度**（详情页没这层保障） |

**项目自定的两条样式铁律（改造时必须遵守）**：

- 页面 `.wxss` **不许出现 `font-size` / `font-weight`**（`requests.wxss:4-6`，硬查 P-56 / R3-C-03）—— 字号一律挂 `app.wxss` 的刻度类。
- WXML **不许新增字面量 `style="…"`**（`requests.wxml:14`）—— 颜色/尺寸由 JS 从 `utils/config.js` 的 THEME 拼好绑定。

### 2.2 【仓库既存 · 可追溯】早前调研已记录的外部库

下面这些**不是本次核验的**，是本仓库 2026-10-01 那轮调研写下来的，有仓库内行号可追溯。星数/日期照抄，未复核。

| 名称 | 记录出处 | 记录内容 | 与本项目的适配性 |
| --- | --- | --- | --- |
| `youzan/vant-weapp` | `docs/76-todo.md:368` | 18457★，2026-05 有提交 | 视觉成熟；**会引入整套 Design Token 与字号，与"适老刻度 + 现有 300+ 用例"冲突**；既存建议：**只借鉴交互，不整库引入** |
| `Tencent/tdesign-miniprogram` | `docs/76-todo.md:368` | 1772★，2026-09-30 有提交 | 同上。既存建议：只借鉴交互（分段控件、气泡、开关） |
| `wechat-miniprogram/recycle-view` | `docs/76-todo.md:367` | 640★，最后提交 2023-09 | 官方长列表回收；与自定义导航/适老样式整合成本高；既存结论：**继续 onReachBottom + 游标分页**，只借鉴"预取阈值 + 骨架占位" |
| `uCharts`（ucharts.cn） | `docs/76-todo.md:369` | 记录"ucharts.cn HTTP 200"，支持点柱 tooltip | 本项目已有 canvas 2D 自绘，**继续自绘**；只借鉴"气泡 + 高亮 + 点空白消隐" |

> **既存结论（`docs/76-todo.md:370`）**：早前写的"不引库"已于 2026-10-01 作废 → 需求方当天追加口径：**可引库辅助，但不得影响原有架构**。
> 本文件的判断：**订单/详情这两页不需要引库**（缺口太小、样式包袱太重），见 §3.2。

**GitHub 仓库主页链接**：`youzan/vant-weapp` 与 `Tencent/tdesign-miniprogram` 的仓库路径已由上述仓库记录固定，可直接拼 `https://github.com/<slug>`。**但本文件的作者本次没有打开过它们，组件名与文档结构一律见 §2.3，标 `待确认`。**

### 2.3 【未核验 · 禁止引用】待联网核验清单

> ⚠️ **本节全部内容来自模型记忆，本次一个字都没联网核验过。**
> **禁止把本节的任何组件名、链接、描述直接写进需求文档、任务书或对外材料。**
> 本节的作用只有一个：**把下一次联网调研的范围预先框死**，省掉重新想"查什么"的时间。

**要核验的对象（库名来自需求方点名 + 仓库既存记录，均为真实存在的项目）**：

| 待核验对象 | 要查什么 | 状态 |
| --- | --- | --- |
| TDesign 小程序版（`Tencent/tdesign-miniprogram`） | 官方文档站地址；"订单"类页面的组件组合；**Steps / Timeline / Tag / Cell / Tabs / Sticky / Empty** 是否存在及确切组件名；字号是否可覆盖 | **待确认** |
| Vant Weapp（`youzan/vant-weapp`） | 官方文档站地址；**Steps / Timeline / Tag / Card / Tabs / Empty / Skeleton / SubmitBar** 的确切组件名与视觉；有无"订单卡"示例 | **待确认** |
| Ant Design Mini | 官方文档站地址；**Steps / Timeline / Tag / List / Tabs / Result** 组件名；是否有小程序订单示例 | **待确认** |
| uView（2.x） | 官方文档站地址（注意 uView 有 1.x/2.x 两代，域名曾变更）；**Steps / Timeline / Tag / Cell / Empty** 组件名 | **待确认** |
| ColorUI | 官方仓库/文档地址；它以**纯 CSS 类**为主（非组件），要查卡片/标签/步骤条类名 | **待确认** |
| 微信官方设计规范 | `developers.weixin.qq.com` 下**小程序设计指南**与 **WeUI 设计指南**的确切路径；其中与**列表/表单/结果页/空态**相关的章节 | **待确认** |
| 微信官方组件库 | `weui-miniprogram`（WeUI 小程序版）是否存在、组件清单（**Cells / Badge / Gallery / Dialog / Msg / Picker** 等） | **待确认** |

**通用检索纪律（沿用仓库既存经验）**：
`docs/76-todo.md:714` 记录："Bing 的中文检索这条路没用，直接查了 `developers.weixin.qq.com`"。
→ **优先直连官方文档站，不要依赖中文搜索引擎的中转结果。**

---

## ③ 可直接抄的组件与页面模板清单

### 3.1 本仓库已有、**直接复用即可**（可核验，改订单页时不用重造）

| 模板 / 组件 | 位置 | 复用什么 |
| --- | --- | --- |
| 绿色自定义导航（标题真居中） | `components/top-nav`，用于 `requests.wxml:18`、`detail.wxml:8` | 标题绝对定位铺满 + 两侧 88rpx 点按区，标题不抢点击（`requests.wxss:15-75`） |
| 四角色底部导航 | `components/bottom-nav`，用于 `requests.wxml:209` | 图标/颜色/格数全在 `utils/config.js` |
| 半屏填写浮层 | `components/complete-sheet`，用于 `requests.wxml:192-206`、`detail.wxml:90-104` | 组件只回抛 input/pick/cancel/confirm；**校验与提交留页面**；失败留在浮层 toast 原文 |
| 适老字号刻度 | `app.wxss:152-197` | `fs-32/36/40/44/56`、`fw-600/700`、`.debt`、`.btn--xl/lg/md`、`.tag--lg/xl` —— **新模板一律挂这些类，零新增字号** |
| 订单卡骨架 | `requests.wxss:147-249` | `.order / .order__head / .order__fields / .order__ops`；2 列数字 grid 在 171-177 |
| 详情行骨架 | `detail.wxss:85-95` | `.dline`（标签 + 值同行） |
| 筛选弹层 | `requests.wxml:41-102` + `requests.wxss:106-125` | `.panel` + `.chips` + `.tag--xl` 选中态（`chipOn/chipOff` 由 JS 拼） |
| 数据驱动配色 | `requests.wxml:123` `style="{{item.statusStyle}}"` | 色值只在 `utils/config.js` 的 THEME，页面一个色值都不写 |
| 点按区保障 | `requests.wxss:243-249` | `.order__ops .tag--xl { min-height:88rpx }` —— **详情页要照抄这一段** |

### 3.2 缺口：本项目**没有**、建议自建的 3 个模板（这是本轮真正要补的）

全部遵守两条铁律：**类名不含 font-size/font-weight**、**颜色走 THEME**。

| # | 模板 | 建在哪 | 建议类名 | 抄什么（形态） |
| --- | --- | --- | --- | --- |
| T1 | **竖排时间轴** | `pages/staff/requests/detail.wxss` | `.tl / .tl__item / .tl__rail / .tl__dot / .tl__dot--on / .tl__line / .tl__body` | 通用 "Steps/Timeline" 的**点—线—内容**三段结构：左侧一列轨道（圆点 + 竖线），右侧内容块；**当前节点圆点放大 + 主题绿**，已完成节点实心灰，未到达节点空心 |
| T2 | **状态徽标统一** | 复用 `app.wxss:127-144` 的 `.tag` / `.tag--warn` / `.tag--off` | 不新增，只**接线** | 五状态各一色，**列表页与详情页共用同一个 `statusClass` 生成器** |
| T3 | **带动作的空态** | `pages/staff/requests/requests.wxss` | `.empty__act`（包一颗 `.tag--xl`） | 空态 = 一句"为什么空" + **一颗可点的补救按钮**，绝不能只有文字 |
| T4（可选） | **骨架占位** | `pages/staff/requests/requests.wxss` | `.skel / .skel__line` | 沿用 `docs/76-todo.md:367` 已记录的思路："预取阈值 + 骨架占位"，**不引 recycle-view** |

### 3.3 外部模板（**待核验**，只列"要找什么"，不列链接）

> 同 §2.3 警告：以下均为**待确认**，未经核验，禁止引用。

- **订单列表卡**：三要素放哪三个（一般是 ① 单号/对象 ② 状态 ③ 关键数字或时间）—— 待核验各库示例。
- **Tabs 筛选**：本项目已用"5 个圈"替代，核验只为确认"圈"这种形态是否优于 Tabs（**倾向：圈更适合中老年，因为点按区更大**）。
- **Steps / Timeline**：核验其"点—线—内容"的**具体尺寸比例**（圆点直径 / 线宽 / 内容缩进），用来定 T1 的数值。
- **Empty 空态**：核验是否内置"动作按钮"插槽。
- **Sticky 吸顶筛选条**：本项目筛选在弹层里，核验是否有更适老的常驻形态。

---

## ④ 结合本项目的具体改造建议（6 条，全部指名到文件 + 行号）

### 建-1 ｜ 把「状态时间线」从纯文字改成真正的竖排时间轴

- **问题**：`pages/staff/requests/detail.wxml:107-112` 的「状态时间线」只是 `wx:for` 出来的一串 `muted fs-32` 文字行，**没有圆点、没有竖线、没有当前节点强调**。订单详情最该"一眼看出走到哪一步"的地方，现在要靠用户自己逐行读字。
- **改成**：在 `pages/staff/requests/detail.wxss` 追加纯排版类（**不写 font-size**），结构如下 ——

  ```xml
  <view class="card">
    <view class="card__title fs-40">状态时间线</view>
    <view class="tl">
      <view class="tl__item" wx:for="{{req.timeline}}" wx:key="index" wx:for-item="log">
        <view class="tl__rail">
          <view class="tl__dot {{index === 0 ? 'tl__dot--on' : ''}}"></view>
          <view class="tl__line" wx:if="{{index !== req.timeline.length - 1}}"></view>
        </view>
        <view class="tl__body">
          <text class="fs-32 fw-600">{{log.statusText}}</text>
          <text class="muted fs-32">{{log.atText}}</text>
          <text class="fs-32" wx:if="{{log.note}}">{{log.note}}</text>
        </view>
      </view>
    </view>
  </view>
  ```

  建议数值（写进 `.wxss`，都是排版类，合规）：圆点 **24rpx**、当前节点 **32rpx** 且用主题绿；竖线 **2rpx**、色 `#d7dbe0`；内容与轨道间距 20rpx。
- **待确认**：`req.timeline` 是**倒序还是正序**——倒序（最新在前）则当前节点是 `index === 0`，正序则是 `index === req.timeline.length - 1`。**改之前必须去 `pages/staff/requests/detail.js` 确认一次**，不要猜。
- **验收**：真机截图里时间线是竖排、有圆点和连线；图形元素对比度按 `docs/70-stage-report.md:75` 记录的方法算（WCAG 相对亮度，对实际画布底色算，**图形元素 ≥2.0**）。

### 建-2 ｜ 详情页状态标签补上状态色，与列表页对齐（**最小改动、最高收益**）

- **问题**：列表页是 `class="tag tag--lg {{item.statusClass}}"`（`requests.wxml:131`，**带颜色**），详情页只有 `class="tag tag--lg"`（`detail.wxml:18`，**没颜色**）。同一张单在两页的状态表达不一致 —— 详情页只能靠 `detail.wxml:15` 的卡片底色 `req.statusStyle` 间接表达。
- **改成**：`detail.wxml:18` 补 `{{req.statusClass}}`；`detail.js` 里用**与列表页同一套** `statusClass` 生成器给值（口径在 `utils/config.js` 的 THEME，**不要另写一套**）。
- **验收**：同一个 `_id` 的单，列表卡与详情页首屏的状态标签**底色与文字色完全相同**（截图逐像素比对）。

### 建-3 ｜ 标签灰从 `#9aa1ab` 提到 `#6b7280`（适老对比度硬账）

- **问题**：`app.wxss:70-73` 的 `.muted` 是 `#9aa1ab`。订单页所有关键数字的标签都用它：`requests.wxml:136,141,147,152`（用量/应收/已收/实时累计欠款）、`detail.wxml:22,28,34,39,44,48,52,57,60`（详情 9 行标签）。
- **算过（WCAG 相对亮度）**：
  - `#9aa1ab` on `#ffffff` ≈ **2.6:1** —— 远低于正文所需的 4.5:1；
  - `#6b7280` on `#ffffff` ≈ **4.8:1** —— 达标，而且**同仓的 `.row__label`（`app.wxss:63`）本来就在用它**。
  - 即：**同一个仓库里有两个灰，浅的那个恰好用在了订单页最需要看清的字段标签上。**
- **改成**（二选一，推荐第 2 种，改动面小）：
  1. 新增 `.label { color:#6b7280; }`，把上述 13 处标签的 `muted` 换成 `label`；
  2. 在 `app.wxss` **末尾**（刻度段之后，遵守 `app.wxss:161-163` 的顺序要求）追加
     ```css
     .muted--strong { color: #6b7280; }
     ```
     然后把这 13 处改成 `class="muted muted--strong fs-32"`。
- **保留 `.muted` 原色**给真正的次要说明文字（例如 `requests.wxml:58` 那句解释、`detail.wxml:117`「还没有内部备注」），**不要一刀切全改**。
- **验收**：用项目既有的对比度脚本同法复算（`docs/70-stage-report.md:75`），正文 ≥4.5:1；**真机复看**（`docs/70-stage-report.md:354` 的教训：模拟器探针不能替代真机）。

### 建-4 ｜ 详情页首屏重排：先"这单什么状态 + 下一步做什么"，再是明细

- **问题**：`detail.wxml:15-71` 第一张卡把 **9 行 `.dline`** 一次铺满，首屏几乎全是标签行；唯一的主动作「完成并记账」在 `detail.wxml:79-84`，**被推到第二屏**。这与项目自己的适老口径冲突 —— `docs/45-workplan.md:43`："字要大、入口要少、**一屏一个主要动作**"。
- **改成**：把首屏那张卡**拆成两张**，并把操作卡上移 ——
  1. **卡 A「状态头」**：保留 `style="{{req.statusStyle}}"` + `dhead`（客户名 `fs-36 fw-700` + 带色的状态 `tag--lg`）+ **只留 3 个数字**：用量 / 应收 / 还欠（`fs-40 fw-700`，即现在 `detail.wxml:21-42` 的前四行里去掉「已收」）；
  2. **卡 B「单据明细」**（标题 `card__title fs-40`）：把 **已收 / 门店地址 / 经手人 / 预约时间 / 上报时间 / 下单备注** 挪进来（现在 `detail.wxml:33-62`）；
  3. **「本单操作」卡上移**到卡 A 之后（即 `detail.wxml:79-84` 整块前移）；
  4. `.detail-actions`（接单/取消/改预约/追加备注/终止，`detail.wxml:64-70`）留在卡 B 底部或跟随操作卡，**不要占首屏**。
- **为什么是"用量/应收/还欠"这三个**：它们是**这张单的业务结果**，也是列表卡已经在展示的三个（`requests.wxml:136,141,152`），**保持两页数字口径一致**；「已收」是过程量，降到明细。
- **验收**：真机**不滚动**的首屏内必须同时看到：客户名 + 状态标签 + 用量/应收/还欠 + （`canFill` 时）主按钮。

### 建-5 ｜ 列表卡操作按钮分主次：主操作上色、次操作降级、「详情」永远最弱

- **问题**：`requests.wxml:158-183` 的 `.order__ops` 里「确认入账 / {{nextLabel}} / 完成 / 详情」**四颗全是 `tag tag--xl`**，同一套浅蓝底（`app.wxss:127-134`：底 `#eef2ff`、字 `#3b5bdb`）。**点按区是达标的**（`requests.wxss:243-249` 已钉 `min-height:88rpx`），但**看不出哪颗是"该我现在做的"** —— 对中老年用户，四颗同色等于没有指引。
- **改成**（三级视觉权重，全部沿用现有类）：
  1. **主动作 = 业务上该推进的那一颗**（即 `item.nextValue` 那颗「接单/开始/…」；`canComplete` 时是「完成」）：新增 `.tag--primary`，取 `app.wxss:77` 的 `.btn` 同色系 ——
     ```css
     .tag--primary { background: #7eda84; color: #1f2329; }
     ```
     **字仍用 36rpx**（挂 `.tag--xl`），**字号一个都不降**；
  2. **次动作（取消 / 终止一类）**：用现成的 `.tag--off`（`app.wxss:141-144`，灰底 `#f1f2f4`）；
  3. **「详情」永远排最后且视觉最弱** —— 它不影响业务，只是跳转，**不应该和「完成」穿一样的衣服**；
  4. **每张卡最多 1 颗主动作**；操作多于 2 颗时收进详情页（这正是第 13 轮已定的口径，见 `requests.wxml:11`"次要字段与操作只在详情页"）。
- **注意**：`.tag--primary` 的背景是主题色，**建议走 THEME 由 JS 拼**（`requests.wxml:14` 的铁律：WXML 不许新增字面量 `style`；颜色由 `utils/config.js` 出）。若为了省事写进 `.wxss`，需与项目既有"颜色只在 THEME"的口径对齐后再定。
- **验收**：真机上一眼能指出该点哪颗；`min-height:88rpx` 保持；主动作对比度 vs 其底色 ≥4.5:1（文字）。

### 建-6 ｜ 详情页操作区补齐 88rpx 点按区 + 空态给"一键清空筛选"

**6a — 详情页点按区没钉死**
- **问题**：列表页 `requests.wxss:243-249` 把 `.order__ops .tag--xl` 钉了 `min-height:88rpx`；**详情页 `detail.wxss:104-106` 的 `.detail-actions > view` 只给了 margin**。按当前刻度算（`.tag--xl` = 36rpx 字 + `padding:16rpx 28rpx`，`page` 行高 1.6 ≈ 36×1.6+32 ≈ **89rpx**），**只是刚好压线**；一旦调刻度或调行高就会跌破 88rpx。**同类元素两个标准**。
- **改成**：`detail.wxss` 的 `.detail-actions > view` 逐字照抄列表页那一段：
  ```css
  .detail-actions > view {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 88rpx;
    box-sizing: border-box;
  }
  ```

**6b — 空态没有可点动作**
- **问题**：`requests.wxml:106-107` 的空态是**两行纯文字**（`{{emptyText}}` + 固定提示"点「筛选」换个条件看看"），**没有一个可点的东西**；而真正能救场的"重置"藏在筛选弹层里（`requests.wxml:100`）。中老年用户要先想"筛选在哪、怎么点开、再找重置"——三步。
- **改成**：空态第二行**换成一颗可点按钮**，直接复用**已存在**的 `onResetFilters` 方法：
  ```xml
  <view class="empty fs-32" wx:if="{{!loading && list.length === 0}}">{{emptyText}}</view>
  <view class="empty__act" wx:if="{{!loading && list.length === 0}}">
    <view class="tag tag--xl" bindtap="onResetFilters">清空筛选，看全部</view>
  </view>
  ```
  `.empty__act` 只写排版（居中 + 上边距），点按区沿用 `.tag--xl` + 钉 `min-height:88rpx`。
- **注意**：`emptyText` 已按"圈 + 是否筛选"由 JS 给出（`requests.wxml:13`，第 17 轮 B17-8），**这段逻辑不要动**，只换第二行。
- **验收**：造一个必然为空的筛选条件，真机上应出现一颗 ≥88rpx 的按钮，**一点即回到"全部"且列表非空**；`P-56` 字号硬查仍过。

---

## 附录 A ｜ 给主控的联网核验任务单（可直接当搜索词）

> 本附录是 §0 的直接后果：**本轮外部调研没做成，这不是结论，是待办。**
> 下一次有外网的会话，把下面按顺序跑一遍，就能补齐 §2.3 / §3.3。

| 序 | 查什么 | 建议检索词 | 要带回什么 |
| --- | --- | --- | --- |
| A1 | 微信官方设计规范 | 站点内检索：小程序设计指南 / WeUI 设计指南 | **官方 URL** + 与"列表/表单/结果页/空态"相关章节 |
| A2 | WeUI 小程序版 | `weui-miniprogram` 组件清单 | 官方 URL + 确切组件名（Cells/Badge/Dialog/Msg/Picker…） |
| A3 | TDesign 小程序版 | 官方文档站 → 组件 → Timeline / Steps / Tag / Cell / Tabs / Empty | 官方 URL + **确切组件名** + 是否有订单示例 |
| A4 | Vant Weapp | 官方文档站 → Steps / Timeline / Tag / Card / Tabs / Empty / Skeleton | 官方 URL + 确切组件名 + 订单卡示例 |
| A5 | Ant Design Mini | 官方文档站 → Steps / Timeline / Tag / List / Tabs / Result | 官方 URL + 确切组件名 |
| A6 | uView | 官方文档站（**先确认 1.x / 2.x 与当前域名**）→ Steps / Timeline / Tag / Cell / Empty | 官方 URL + 确切组件名 |
| A7 | ColorUI | 官方仓库与文档 | 官方 URL + 类名清单（它是 CSS 类库，不是组件库） |
| A8 | 中老年友好列表 | **不要用中文搜索引擎**（`docs/76-todo.md:714` 已记录"这条路没用"）；直连官方无障碍规范站 | 字号/对比度/点按区的**数值口径** |

**核验纪律**：
1. 每条必须给出**官方域名**的 URL —— 沿用 `docs/05-research-conclusion.md:116` 的引用分级。
2. **没打开过的链接不许写进结论**；打不开就写 `待确认`。
3. 组件名**以官方文档的原文拼写为准**，不要按记忆写。
4. 核验完把 §2.3 的 `待确认` 逐条替换为实查结果；**§2.1 的行号也要重核一遍**（代码在动，行号会漂）。

---

## 附录 B ｜ 本文件的自我声明（供复核者）

- **本次实读并逐行核验的文件**（行号均可复核）：`pages/staff/requests/requests.wxml`、`pages/staff/requests/detail.wxml`、`pages/staff/requests/requests.wxss`、`pages/staff/requests/detail.wxss`、`app.wxss`。
- **本次以仓库行号追溯（未复核其原始来源）**：`docs/76-todo.md:367-370`、`docs/05-research-conclusion.md:116`、`docs/45-workplan.md:43`、`docs/70-stage-report.md:75,354`。
- **本次联网核验**：**0 条**。
- **对比度数值**（2.6:1 / 4.8:1）由 WCAG 相对亮度公式手算，与项目既有方法一致（`docs/70-stage-report.md:75`）；**建议由线 A 用项目既有脚本复算一遍**，不要采信我的手算。
- **未做的事**：没看过任何第三方组件库的真实页面、真实组件名、真实截图；没看过微信官方设计规范原文。
