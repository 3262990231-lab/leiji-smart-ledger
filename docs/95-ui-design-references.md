# 小程序「订单 + 用户管理」UI 设计参考集

> **文档性质**：外部设计参考汇编 + 对本项目的映射。**不是任务书，不含改动指令。**
> 任何落地改动须按仓库规则走 `docs/76-todo.md` 待办 → 派活 → 验证流程。
> **核验时间**：2026-02-14 ｜ **核验方式**：本会话真实联网抓取（官方文档正文 + GitHub API 目录列举 + 库源码 LESS 变量），逐条标注【已核验】/【未核验】。
> **配套文件**：`docs/95-ui-preview.html`（可视化对比原型，浏览器直接打开）。

---

## 0. 三分钟版

1. **最该先读的不是组件库，是微信官方的《小程序适老化设计指南》**——本项目已按适老化做（字号 ≥32rpx），但那份指南里还有三条本项目**还没做**的硬要求：跟随微信字体档位缩放、热区 44pt、对比度 4.5:1。
2. **组件库只抄"模式"，不引包**。三套主流库的组件清单已逐个数清，本项目 95% 的场景已有等价实现，缺的是三个形态：**竖排时间轴 / 状态徽标统一 / 带动作的空态**。
3. **订单页与用户页各有一处"一眼可见"的问题**：订单详情页状态标签没有颜色（列表页有）；用户页一行最多塞 5 个可点操作，一屏放不下 2 个人。
4. 本次实测推翻了一条流传的判断：**TDesign 小程序的字号刻度（rpx）天然对齐本项目**（32/36/40 完全一致），而 **Vant Weapp 整体小一档**（cell 正文 28rpx、tag 24rpx，低于项目 32rpx/36rpx 下限）。所以"组件库字号都偏小"是不准确的。

---

## 1. 结论摘要

| # | 结论 | 依据 |
| --- | --- | --- |
| 1 | 官方规范是唯一有"硬约束"效力的参考，其余都是启发 | §2 |
| 2 | 本项目适老化下限 **≥32rpx**，**高于**官方常用正文字号（15pt=30rpx），方向正确 | §2.1/§2.2 |
| 3 | 官方三条未落地项：**字体档位缩放、热区 44pt(88rpx)、对比度 4.5:1** | §2.2 |
| 4 | TDesign 小程序 91 个组件、WeUI 小程序 21 个、Vant Weapp 71 个，清单见 §3 | 【已核验】 |
| 5 | **竖排时间轴**是全项目最明显的形态缺口：订单详情"状态时间线"现在只是一串纯文字行 | §5 |
| 6 | **列表行承载过多操作**是用户管理页最大的可用性问题（一行最多 5 个 88rpx 可点块） | §6 |
| 7 | 三套库**都有** swipe-cell / slideview（滑动操作）、popup（底部弹层）、empty（空态）、steps（步骤条） | §3 |
| 8 | Vant Weapp **没有** avatar 组件；TDesign 有 avatar + avatar-group | §3.3 |
| 9 | 引库的真实成本不是字号，是**第二套 Design Token + 包体 + 与现有自检/用例的冲突** | §3.6 |
| 10 | 两路仓库审计共 13 条改造建议，去重后 11 条，全部挂行号可复核 | §7 |

---

## 2. 第一梯队：微信官方规范（唯一有硬约束效力）

### 2.1 微信小程序设计指南 【已核验】

**链接**：<https://developers.weixin.qq.com/miniprogram/design/>

七章结构：友好礼貌 / 清晰明确 / 便捷优雅 / 统一稳定 / 视觉规范 / 设计稿标准尺寸 / 资源下载。

对本项目最直接的四条：

- **5.1 字体**：官方常用字号 **22, 17, 15, 14, 12 pt**。按 375 基准（1pt = 2rpx）换算 = **44 / 34 / 30 / 28 / 24 rpx**。本项目正文下限 32rpx ≈ 官方 16pt 档，**比官方标准正文（15pt/30rpx）还大一档** —— 适老化定位成立。
- **5.3 列表 / 5.4 表单 / 5.5 按钮**：官方以**图示**给出，正文无文字条款（本次抓取确认），需打开原页看图。
- **6.1 / 6.2 设计稿基准**：375px（固定布局，等比缩放）或 390px（响应式）。本项目用 rpx = 走 375 基准路线。
- **七、资源下载**：官方提供 **WeUI Sketch 组件库**，预览地址 <https://weui.io> —— 设计师要画稿就从这里起步，不要自己从零画控件。

### 2.2 小程序适老化设计指南 【已核验】★ 本项目基线

**链接**：<https://developers.weixin.qq.com/miniprogram/design/elderly.html>

这是本次调研**对本项目价值最高的一篇**。原文关键条款：

**（1）字体档位——官方要求"跟随用户微信字体设置"**

> "我们建议开发者**根据用户的微信字体大小设置**，对小程序进行适配。"

参数取自 `wx.getAppBaseInfo`：`fontSizeSetting`（用户字体大小 px）、`fontSizeScaleFactor`（缩放倍率）。

iOS 七档、Android 八档；**「关怀模式」倍率为 1.4**（Android 用户字体大小 22px，标准 16px）。

> ⚠️ **本项目的差距**：全项目字号用固定 rpx（`app.wxss:152-197` 的 .fs-32/36/40/44/56）。rpx 只随**屏幕宽度**缩放，**不随微信字体档位变化**。也就是说：用户把微信字体调到最大，本项目界面**纹丝不动**。官方为此提供了「小程序适老化自动适配工具」（文中「四、自动适配工具」），并说明该工具不能覆盖所有场景，转换后仍需手工测试。

**（2）适老化界面自适应基础规则（原文五条）**

1. 元素跟随文字「档位倍率」放大而放大；
2. 元素与元素之间、容器与容器之间的相对间距，**始终保持固定**；
3. 因达极值折行，**默认居左对齐**；
4. 文字因达极值折行，**遵循原文字对齐方式**；
5. **文字信息尽量保持完整展示**。

**（3）对比度硬指标（原文）**

> "文本/文本图像呈现方式、图标等元素间的**对比度至少为 4.5:1**（字号大于 18dp/pt 时文本及文本图像对比度至少为 **3:1**）。适老化模式下，可强化对比度，提升可读性。"

> ⚠️ **本项目的差距**：`app.wxss:70-73` 的 `.muted` = `#9aa1ab`，与白底对比度约 **2.6:1**，**低于 4.5:1**。而它被用在订单页所有关键数字的标签上（用量/应收/已收/欠款）。同仓 `.row__label` 用的 `#6b7280` ≈ **4.8:1** 是达标的 —— 项目里两套灰并存，一套达标一套不达标。

**（4）热区区域规则（原文）**

> 1. 在元素（图标、图标+文字链接、图片）周围添加 **12pt 的反馈热区**；
> 2. 如果图标和文字指向同一个结果，则使用完整且连续的热区；
> 3. 较大尺寸（**至少 ≥44pt**）且有清晰边界的元素**不必**增加热区；
> 4. 交互元素处于容器中（如导航栏、卡片、cell），则最大热区不超过容器本身；
> 5. **避免交互元素过于拥挤，元素间的视觉距离至少为 2A**；
> 6. 特殊小尺寸元素可将热区拓展出容器，以保证最少 **40×40pt** 热区。

> ✅ **本项目已达标项**：`requests.wxss:243-249` 给列表操作按钮钉了 `min-height:88rpx` = **44pt**，正好是官方"大元素"门槛。
> ⚠️ **未达标项**：`detail.wxss:104-106` 的详情页操作区**没有钉高度**，同类元素两套标准。

**（5）导航栏 / 底部标签栏**

> 自定义导航栏：标准档位内**不需要缩放**；**大于标准档位缩放倍率 1.18**，热区需要扩展。自定义 tab bar 同理需单独适配。

> ⚠️ 本项目 `components/top-nav`、`components/bottom-nav` 都是**自定义**的，因此官方"原生已自动适配"的豁免**不适用**。

**（6）页面适配示例 / 自动适配工具**：原文以图示给出，需打开原页。

### 2.3 小程序无障碍设计指南 【已核验】

**链接**：<https://developers.weixin.qq.com/miniprogram/design/accessibility.html>

两章：为什么做无障碍 / 如何开发无障碍功能。本项目已在 `users.wxml` 的 `<image>` 上写 `aria-label`，方向一致，可对照自查。

### 2.4 小程序大屏适配指南 【已核验】

**链接**：<https://developers.weixin.qq.com/miniprogram/design/adapt.html>

含"未适配小程序在 PC 端体验""动态布局常见方式""手势交互转译与鼠标""适配其他注意要点"。**若本项目要在 PC 微信上被打开**（台账/汇总类后台大概率会），这篇是必读。

### 2.5 官方物料设计指引 【已核验】

**链接**：<https://developers.weixin.qq.com/miniprogram/design/MaterialDesign.html>

基本样式 / 中文物料 / 双语物料。用于小程序码、分享图、宣传物料。

---

## 3. 第二梯队：组件库 / 设计系统（**抄模式，不抄包**）

### 3.0 组件清单【已核验方式】

下表清单不是记忆，是本次**实测**：
- TDesign：GitHub API 列举 `Tencent/tdesign-miniprogram` 的 `packages/components` → **91 个目录**；
- WeUI：GitHub API 列举 `wechat-miniprogram/weui-miniprogram` 的 `src/components` → **21 个目录**；
- Vant：GitHub API 列举 `youzan/vant-weapp` 的 `packages` → **71 个目录**。

### 3.1 WeUI（微信官方）【已核验】

- **预览**：<https://weui.io> ｜ **仓库**：<https://github.com/wechat-miniprogram/weui-miniprogram>
- **小程序版 21 个组件**：actionsheet, badge, cell, cells, checkbox, checkbox-group, dialog, form, form-page, gallery, grids, half-screen-dialog, icon, loading, msg, navigation-bar, searchbar, slideview, static, tabbar, toptips, uploader
- **注意**：`weui.io` 网页版导航里有 **Steps / Panel / Progress** 等，但**小程序版组件目录里没有 steps** —— 别照着网页版清单去小程序里找。
- **该抄什么**：`cells` + `cell` 的信息层级；`half-screen-dialog`（半屏浮层，本项目 `complete-sheet` 的同类形态）；`slideview`（左滑操作）；`dialog` 三段式。

### 3.2 TDesign 小程序（腾讯官方）【已核验】

- **文档**：<https://tdesign.tencent.com/miniprogram/overview>
- **与本主题强相关的组件（逐个已核验存在）**：
  - 订单：`steps` / `step-item`（步骤条＝单据流转）、`tag` / `check-tag`（状态语义色）、`result`（结果页）、`empty`（空态）、`swipe-cell`（左滑操作）、`dropdown-menu` / `dropdown-item`（下拉筛选）、`search`、`pull-down-refresh`、`skeleton`、`sticky`、`table`
  - 用户：`cell` / `cell-group`、`avatar` / `avatar-group`（首字占位）、`indexes` / `indexes-anchor` / `side-bar`（索引列表）、`badge`、`dialog`、`popup`、`drawer`、`message`、`grid` / `grid-item`（统计格）、`qrcode`（代理码）、`watermark`、`segmented`
- **该抄什么**：`steps` 的竖排形态（本项目最缺）；`avatar` 的首字占位；`indexes` 的字母索引（用户量大时）；`result` 的结果页版式。
- **直链示例**（均【已核验】可打开）：
  <https://tdesign.tencent.com/miniprogram/components/steps> ｜ <https://tdesign.tencent.com/miniprogram/components/tag> ｜ <https://tdesign.tencent.com/miniprogram/components/result> ｜ <https://tdesign.tencent.com/miniprogram/components/swipe-cell> ｜ <https://tdesign.tencent.com/miniprogram/components/indexes> ｜ <https://tdesign.tencent.com/miniprogram/components/avatar> ｜ <https://tdesign.tencent.com/miniprogram/components/dialog>

### 3.3 Vant Weapp（有赞）【已核验】

- **文档**：<https://vant-ui.github.io/vant-weapp/> ｜ **仓库**：<https://github.com/youzan/vant-weapp>
- **与本主题强相关**：`card`、`cell` / `cell-group`、`steps`、`tag`、`tabs`、`dropdown-menu`、`search`、`swipe-cell`、`submit-bar`（底部提交栏）、`empty`、`skeleton`、`dialog`、`action-sheet`、`popup`、`notice-bar`、`collapse`、`index-bar`、`sidebar`、`definitions`（键值对，＝本项目的 .dline）、`grid`、`divider`、`count-down`
- **本次发现的缺口**：Vant Weapp **没有 `avatar` 组件**（71 个目录里不存在），也没有 `result`、`steps` 之外的流程类组件。
- **该抄什么**：`submit-bar`（底部固定主操作，本项目的"完成并记账"可参考）、`definitions`（详情页键值对的成熟版式）、`notice-bar`（欠款提醒条）。

### 3.4 Ant Design Mini（蚂蚁）【已核验站点存在】

- **站点**：<https://mini.ant.design/>
- 主战场是支付宝小程序，微信小程序需适配层。**本主题下优先级最低**，列此备查，未逐组件核验。

### 3.5 其他备选（站点【已核验】存在，组件未逐一核验）

| 库 | 站点 | 说明 |
| --- | --- | --- |
| uView | <https://v1.uviewui.com/> | 主要面向 uni-app，非原生小程序 |
| ColorUI | <https://www.color-ui.com/> | 纯 CSS 样式库，无逻辑组件；**"抄配色与类名"成本最低** |
| Lin UI | <https://doc.mini.talelin.com/> | 原生微信小程序组件库 |

### 3.6 字号核验表 —— 这决定"要不要引库"【已核验，读源码得出】

**TDesign 小程序**（`packages/components/common/style/_variables.less`，单位已是 rpx）：

| 变量 | 值 | 本项目对应 |
| --- | --- | --- |
| `@font-size-s` | 24rpx | — |
| `@font-size-base` | 28rpx | — |
| **`@font-size-m`** | **32rpx** | **恰好 = 项目正文下限** ✅ |
| `@font-size-l` | 36rpx | = 项目"次级关键字/可点操作字" ✅ |
| `@font-size-xl` | 40rpx | = 项目"卡片标题/关键数字" ✅ |
| `@font-size-xxl` | 72rpx | 项目总额 56rpx 更大 |

→ **TDesign 的字号刻度与本项目完全同构**，引库在字号上**不需要大改**。

**Vant Weapp**（`packages/common/style/var.less`，单位 px；375 基准下 ×2 = rpx）：

| 变量 | 值 | 换算 rpx | 对本项目 |
| --- | --- | --- | --- |
| `@font-size-sm` | 12px | **24rpx** | ❌ 低于 32rpx 下限 |
| `@font-size-md` | 14px | **28rpx** | ❌ 低于 32rpx 下限 |
| `@font-size-lg` | 16px | 32rpx | = 下限 |
| `@cell-font-size` | = md | **28rpx** | ❌ |
| `@cell-label-font-size` | = sm | 24rpx | ❌ |
| `@tag-font-size` | = sm | **24rpx** | ❌ 项目要求可点操作字 ≥36rpx |
| `@step-font-size` | = md | 28rpx | ❌ |

→ **Vant Weapp 整体比本项目小一档**，引库必须逐组件抬字号。

**⚠️ 结论修正**：网上常说"组件库默认字号偏小，不适配适老项目"——本次实测表明该判断**只对 Vant 成立，对 TDesign 不成立**（TDesign 用 rpx 且刻度与项目一致）。真正拦住引库的是**第二套 Design Token + 包体 + 与现有 300+ 用例和自检脚本的冲突**，不是字号本身。本项目既存结论（`docs/76-todo.md:368`）"只借鉴交互，不整库引入"**依然成立，但理由要换**。

---

## 4. 第三梯队：可直接点开看的"活样例"

不用装任何东西，浏览器打开就能看设计长什么样：

| 想看什么 | 打开 |
| --- | --- |
| 微信原生视觉基线（全套控件） | <https://weui.io> |
| 微信官方设计条款原文 | <https://developers.weixin.qq.com/miniprogram/design/> |
| 适老化条款原文（本项目基线） | <https://developers.weixin.qq.com/miniprogram/design/elderly.html> |
| 步骤条 / 时间轴 | <https://tdesign.tencent.com/miniprogram/components/steps> |
| 状态标签配色 | <https://tdesign.tencent.com/miniprogram/components/tag> |
| 结果页版式 | <https://tdesign.tencent.com/miniprogram/components/result> |
| 左滑操作单元格 | <https://tdesign.tencent.com/miniprogram/components/swipe-cell> |
| 首字头像占位 | <https://tdesign.tencent.com/miniprogram/components/avatar> |
| 键值对详情版式 | <https://vant-ui.github.io/vant-weapp/#/card> |
| 底部固定主操作栏 | <https://vant-ui.github.io/vant-weapp/#/submit-bar> |

---

## 5. 场景映射：订单管理

| # | 场景 | 参考形态（哪套库的哪个组件） | 本项目现状（可核验行号） | 差距 |
| --- | --- | --- | --- | --- |
| 1 | 列表卡信息层级 | WeUI `cell` / TDesign `cell` / Vant `cell`：**左主右辅，一行一件事** | `requests.wxml:134-156` 2 列 grid 放 4 个数字 | 尚可（数字是核心，值得保留 2 列） |
| 2 | 状态表达 | TDesign `tag` / `check-tag`：**语义色分族，同族一色** | 列表页 `requests.wxml:131` 带 `statusClass`；**详情页 `detail.wxml:18` 不带** | ⚠️ **两页不一致** |
| 3 | 单据流转 | **TDesign `steps` + `step-item`（竖排）** / Vant `steps` | `detail.wxml:107-112`「状态时间线」= 一串 `muted fs-32` 纯文字行 | ❌ **全项目最明显的形态缺口** |
| 4 | 筛选 | TDesign `dropdown-menu` / Vant `dropdown-menu` / WeUI `searchbar` | `requests.wxml:24-102` 5 个圈 + 弹层（**已优于通用方案**） | ✅ 无差距 |
| 5 | 详情页首屏 | TDesign `result` / Vant `card` `panel` | `detail.wxml:15-71` 首屏一张卡塞 9 行；唯一主动作 `detail.wxml:79-84` 被推到第二屏 | ❌ 主次倒置 |
| 6 | 空态 | TDesign `empty` / Vant `empty`：**图形 + 文案 + 一个动作** | `requests.wxml:106-107` 两行纯文字，**无动作** | ❌ 缺动作 |
| 7 | 填写浮层 | WeUI `half-screen-dialog` / TDesign `popup` | `components/complete-sheet`（自建，形态正确） | ✅ 无差距 |
| 8 | 危险操作 | TDesign `dialog` / Vant `dialog` / WeUI `dialog` 三段式 | `wx.showModal`，确认键用动词"确认注销" | ✅ 已合规 |
| 9 | 长列表性能 | TDesign `pull-down-refresh` / `skeleton` / 官方 `recycle-view` | 全仓库 `onReachBottom` **0 次**，用显式「加载更多」按钮 | ✅ 有意为之，保留 |
| 10 | 操作按钮主次 | Vant `submit-bar`（一个主操作） | `requests.wxml:158-183` 四颗全同色 `tag--xl` | ❌ 看不出该点哪颗 |

---

## 6. 场景映射：用户管理

| # | 场景 | 参考形态 | 本项目现状（可核验行号） | 差距 |
| --- | --- | --- | --- | --- |
| 1 | 用户行结构 | TDesign `cell` / Vant `cell` / WeUI `cells` | `users.wxml:78-142` | ⚠️ 见 #2 |
| 2 | 行内操作数 | Cell 模式：**一行一个动作 + 箭头**，其余进详情 | `users.wxml:78-142` 一行最多 **5 个 88rpx 可点块**，单行可达约 500rpx | ❌ **本页最大问题** |
| 3 | 角色/状态标签 | TDesign `tag`：语义色分族 | `app.wxss:127-144` 只有 3 档色（蓝/橙/灰），要表达 **4 种角色 + 2 种启停** | ❌ 语义不够用 |
| 4 | 头像占位 | TDesign `avatar`（**首字 + 固定底色**）／ Vant **无此组件** | 无头像 | 可选 |
| 5 | 统计卡 | TDesign `grid` / Vant `grid`：2×2 数字格 | `users.wxml:33-51` 4 行 `.row` 只放 4 个数字 | ⚠️ 白占约 360rpx |
| 6 | 搜索 | TDesign `search` / Vant `search` / WeUI `searchbar` | `users.wxml:60-71` input + 搜索 + 重置 | ✅ 可用 |
| 7 | 滑动操作 | TDesign `swipe-cell` / Vant `swipe-cell` / WeUI `slideview`（**三家都有**） | 无滑动 | 可选，替代方案 |
| 8 | 索引列表 | TDesign `indexes` / `side-bar` / Vant `index-bar` | 按名称搜索 | 用户量上千后再考虑 |
| 9 | 二次确认 | TDesign `dialog` / WeUI `dialog` / `half-screen-dialog` | `users.js:346-355` 单个 `wx.showModal` + 动词确认键 | ✅ 已合规 |
| 10 | 危险操作视觉**降权** | Dialog 里的危险键用**红色描边或灰底红字** | 「注销」用 `.tag--warn`（**橙**），比「已停用」的**灰**更显眼 | ❌ 危险操作做成了最诱人的按钮 |
| 11 | 分页进度 | TDesign `pull-down-refresh` / Vant 无 list 组件 | `users.wxml:144`「加载更多」按钮，**不显示已显示多少** | ⚠️ 缺进度文案 |

---

## 7. 交叉验证：官方规范 ↔ 本项目现状

这张表是本次调研**最有价值的部分**——两条独立路径（官方条款 / 仓库逐行审计）指向同一批问题：

| 官方条款 | 本项目实测 | 判定 |
| --- | --- | --- |
| 对比度 ≥ 4.5:1 | `.muted` `#9aa1ab` ≈ **2.6:1**（`app.wxss:70-73`），却用在订单页所有关键数字标签上 | ❌ **违反** |
| （对照）同仓达标灰 | `.row__label` `#6b7280` ≈ **4.8:1**（`app.wxss:63`） | ✅ 达标 |
| 大元素 ≥ 44pt 免加热区 | 列表操作按钮 `min-height:88rpx` = **44pt**（`requests.wxss:243-249`） | ✅ 达标 |
| 同上 | 详情页操作区**没钉高度**（`detail.wxss:104-106`） | ❌ **同类两套标准** |
| 避免交互元素过于拥挤，间距 ≥ 2A | 用户行最多 5 个可点块（`users.wxml:78-142`） | ❌ **违反** |
| 元素跟随字体档位缩放 | 全项目固定 rpx 字号（`app.wxss:152-197`） | ❌ **未适配** |
| 自定义导航栏 > 标准档位缩放 1.18 | `components/top-nav`、`bottom-nav` 均为自定义 | ❌ **未适配** |
| 文字信息尽量完整展示 | 本项目正文 ≥32rpx | ✅ **优于官方标准档**（15pt/30rpx） |

---

## 8. 改造建议（11 条，去重后；全部挂行号可复核）

> 来源：两路仓库逐行审计。**这些是建议，不是已批准的改动**；落地须走 `docs/76`。

### 8.1 高优先（一致性 / 合规）

| # | 建议 | 位置 | 依据 |
| --- | --- | --- | --- |
| 1 | 详情页状态标签补 `statusClass`，与列表页统一 | `detail.wxml:18` | 同一个单两页长得不一样 |
| 2 | `.muted` 由 `#9aa1ab` 改 `#6b7280`（2.6:1 → 4.8:1） | `app.wxss:70-73` | 官方 4.5:1 |
| 3 | 「注销」由 `.tag--warn` 橙改**灰底红字**，做视觉降权 | `users.wxml:110-118` | 危险操作不该最显眼 |
| 4 | `page { font-size: 28rpx }` 抬到 32rpx，消除"漏加 .fs-32 就静默掉回 28rpx" | `app.wxss:13-18` | 项目适老下限 |

### 8.2 中优先（形态缺口）

| # | 建议 | 位置 |
| --- | --- | --- |
| 5 | 「状态时间线」改**真竖排时间轴**（圆点 + 竖线 + 当前节点强调 + 时间右对齐） | `detail.wxml:107-112` |
| 6 | 详情页首屏拆卡：概要卡只留 4 个关键数字，**唯一主动作提回首屏** | `detail.wxml:15-84` |
| 7 | 用户行只留 1 个「详情」，其余操作进底部弹层（**骨架现成**：`users.wxml:147-169` + `users.wxss:96-163`） | `users.wxml:78-142` |
| 8 | 角色标签分族用色，复用已复算对比度的 `stateDone/stateConfirm/stateAccepted/stateGray`（`config.js:64-67`，全部 ≥4.5） | `users.wxml:82` |
| 9 | 列表卡操作按钮分主次：**一颗实心主按钮 + 其余描边/文字** | `requests.wxml:158-183` |
| 10 | 详情页操作区补 `min-height:88rpx` | `detail.wxss:104-106` |

### 8.3 低优先（体验打磨）

| # | 建议 | 位置 |
| --- | --- | --- |
| 11 | 空态加一个动作按钮（"清空筛选"）；统计卡 4 行 `.row` → 2×2 数字格；「加载更多」补"已显示 M / 共 N 人" | `requests.wxml:106-107`、`users.wxml:33-51,144` |

### 8.4 改造时必须遵守的项目铁律（否则自检会红）

- 页面 `.wxss` **不许写 `font-size` / `font-weight`**（`requests.wxss:4-6`，硬查 P-56 / R3-C-03）—— 字号一律挂 `app.wxss` 刻度类。
- WXML **不许新增字面量 `style="…"`**（`requests.wxml:14`）—— 颜色/尺寸由 JS 从 `utils/config.js` 的 THEME 拼好绑定。
- `app.wxss` 的刻度段**必须留在文件最后**，靠"后出现的赢"覆盖上面的 `.muted`/`.tag`/`.card__title` 默认值（`app.wxss:161-163`）。
- 红色被**欠款独占**（`config.js:86-87`），角色标签禁用红。

---

## 9. 明确不做的

| 不做 | 理由 |
| --- | --- |
| 不整库引入 TDesign / Vant / Ant | 第二套 Design Token + 包体 + 与现有 300+ 用例/自检脚本冲突（`docs/76-todo.md:368` 既存结论） |
| 不改用触底自动加载 | 全仓库 `onReachBottom` 0 次是有意选择；显式按钮对中老年更可控 |
| 不加"订单支付/在线交易"相关 UI | 硬规则 7：本项目不做在线交易 |
| 不在页面上加营销/拉新/积分模块 | 不在本项目范围内 |
| 不引入第三方 UI 框架的图标字体 | 现有 `images/ui` 图标体系已在用 |

---

## 10. 核验记录与待确认

### 10.1 本次【已核验】（真实联网抓取）

- 微信官方 5 篇设计文档均返回 200 并抓到正文：设计指南、适老化指南、无障碍指南、大屏适配指南、物料设计指引。
- 组件清单：TDesign 91 / WeUI 小程序 21 / Vant 71，均由 GitHub API 目录列举得出。
- 字号：TDesign `_variables.less` 与 Vant `var.less` 源码逐值读出。
- 站点可达：weui.io、tdesign.tencent.com、vant-ui.github.io、mini.ant.design、v1.uviewui.com、color-ui.com、doc.mini.talelin.com 全部 200。

### 10.2 【未核验】（不要当事实引用）

- Ant Design Mini / uView / ColorUI / Lin UI 的**具体组件名与页面**（只核验了站点存在）。
- 各库"订单模板""用户管理模板"的说法（未找到官方模板页）。
- 星数、提交日期等仓库活跃度数据（本次未查，`docs/76-todo.md:367-370` 里的旧记录未复核）。

### 10.3 待确认（需人拍板）

1. **对比度数值请由线 A 用项目既有脚本复算** —— `2.6:1` / `4.8:1` 是手算 WCAG 值。
2. `req.timeline` 是正序还是倒序 —— 决定时间轴"当前节点"判据（`index===0` 还是 `length-1`），改 `detail.wxml:107-112` 前须先读 `detail.js`。
3. `userList` 云函数的 `keyword` 实际支持哪些搜索字段（姓名 / 手机号）—— 影响用户列表搜索文案。
4. **是否要做字体档位缩放适配**（官方适老化硬要求，但工作量大、影响全部页面）—— 这是唯一一条会动到全项目的改动，须单独排期。

---

## 附：两路仓库审计原始文件

- `tasks/ui-research-order.md`（29760 B）—— 订单列表/详情逐行审计 + 6 条建议
- `tasks/ui-research-user.md`（22211 B）—— 用户管理逐行审计 + 7 条建议

> 两份原始文件均声明"外部调研未完成"（其会话被网络策略拦截）。**本文档承接外部部分**，外部链接以本文为准。
