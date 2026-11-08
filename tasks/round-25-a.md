# 任务书 · 第 25 轮 · 线 A（交互底座样式 + 页面美化 + preview）

> 派发：X（2026-10-02）｜基线：B 第 25 轮交回后（X 闸门通过再开工；本任务书先落文件）
> 能改：`components/**/*.wxss`、`pages/**/*.wxss`、`docs/80` 你自己的验证段（新增 **§六十四**）、DevTools/preview。
> **不许碰**：`.js/.wxml/.json`、`cloudfunctions/**`、`utils/**`、`docs/70/76/77`、`tasks/**`。
> 收工：双解释器 `FAIL=0`（新组件/新页面/新类无样式 WARN）、preview + 二维码、模拟器截图、四行汇报、**不要自己提交、不要部署**。

## 一、交互底座样式

1. `components/tap-feedback/tap-feedback.wxss`：
   - 涟漪：圆点从触点扩散、淡出（纯 CSS animation，时长 ≤400ms、不吃事件、`pointer-events:none`）；
   - 选中感：整行灰底（用现有 `.tag--off` 同族灰，不新增色号）；长按抖动：左右 2~3px、3 次、≤300ms；
   - 不加多余装饰；行内按钮层级不被涟漪盖住。
2. `components/pull-ball/pull-ball.wxss`：球占位（圆形 + 状态文案 ≥32rpx、居中、高度 ≤120rpx）；图案后置。
3. `components/top-nav/top-nav.wxss`：**返回图标整体向右移一点**（不压胶囊、≥88rpx 热区）；刷新图标随 B 移除。

## 二、页面样式

4. 订单详情（`pages/staff/requests/detail.wxss`）：**编辑区美化**（分组卡片、字段间距、保存条 ≥88rpx、去掉 FAB 后底部留白）+ 与列表一致的绿色主按钮。
5. 账单详情（`pages/finance/ledger-detail.wxss`）：编辑卡与保存按钮同上一套视觉（两处详情统一）。
6. 账面（`pages/finance/summary.wxss`）：待确认行标签、待确认一列"确认"按钮 ≥88rpx；备注行空占位高度；下拉球区域高度。
7. 用户管理（`pages/admin/users.wxss`）：行内收编后的 `›` 箭头、状态标签、欠款行；`tap-feedback` 容器行高 ≥88rpx。
8. 新页面 `pages/admin/user-detail/user-detail.wxss`：资料卡 / 欠款卡 / 最近记录 / 操作区（≥88rpx、危险操作降权）。
9. 二维码里页（`pages/admin/agent-code/agent-code.wxss`）：删大按钮后补"点按刷新"的提示行（32rpx 灰）与下拉球区域。
10. 记录页（`pages/staff/record.wxss`）、年度统计、主页：下拉球/行点击样式对齐。

## 三、绿色 UI 应用（本轮的统一口径）

- 主绿 `#7EDA84` 只用于**主操作 / 选中态**，单屏绿色面积控制在 ~10%；大面积仍白底。
- 分隔与浅底用浅绿 `#E8F3EA`（卡片分隔、选中行浅底）；深绿字沿用 `#173A1B`。
- 状态色保持语义：待接浅蓝 / 进行中蓝 / 待确认黄 / 已确认绿 / 欠款红——绿色不与状态色抢语义。
- 圆角与阴影沿用现网口径（卡片 16rpx、按钮 12rpx、轻阴影），不新增色号以外的设计 token。

## 四、验证与交付

- 双解释器 `tools\selfcheck.ps1`：`FAIL=0`；新组件/新页面/新类无样式 WARN。
- `cli.bat preview`：`CLI_EXITCODE` / 包体字节 / 新二维码（建议 `%TEMP%\codex-preview-r25-a.jpg`）；跑完 `cli.bat close`。
- 模拟器截图（建议 `%TEMP%\a25\`）：① 订单卡单击涟漪/选中 ② 长按抖动 ③ 账面待确认混排 + 一列确认 ④ 备注空占位
  ⑤ 下拉球（账面 + 至少一个其它页）⑥ 订单详情默认编辑（无 FAB）⑦ 用户详情里页 ⑧ 二维码里页（无大按钮）。
- `docs/80`：**新增 §六十四**（命令 + 原样输出 + 截图清单 + 未采集项）；不要改 §55–§63 已有内容。
- 真机设备信息仍缺；你只交模拟器证据。

## 五、边界与提醒

- 组件结构/类名以 B 交回为准；结构不合规只在汇报里提，不许改 `.wxml`。
- `docs/95-ui-design-references.md` 的绿色方向与组件建议是参考，不是必须照抄；有冲突以本任务书为准。
