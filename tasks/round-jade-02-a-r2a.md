# 墨玉任务 JADE-02-A03-R2a · A · 复验退修单（其余待确认不渲染 + `.length` 条件审计 + 待确认双按钮）

## 1. 来由与已通过项

X 对 A03-R2 做了 390 视觉复验（输出 `jade-01-p3-r1-simulator-8GB7Nr`：22 图 / 518 阶段 0 失败 / exceptions=0 / 清理三事实全绿）。逐面与 T2 对照：**10/12 面已对齐**（订单列表、详情、编辑小页、完成全页、财务账面、老板账单、老板订单、记一笔、账目详情、财务详情）；底栏四宿主 jade＋“账单/客户”label 实证通过；八面文件旧色（`#7EDA84`/`#C9DDFF`/`#EAF2FF`）0 命中；标题/FAB/热区测量达标。

**但发现 1 个硬缺陷 + 1 个 T2 对齐项 + 1 组同族条件需审计**，A03-R2 视觉判**未通过**，出本退修单。

## 2. 退修项

### D1（硬缺陷）“其余待确认”永不渲染

- 现象：17/18 图只有“最新待确认”卡；页面数据 `pendingRest.length=1`（X 探针实测），但渲染树里没有第二张卡与“其余待确认”标题。
- X 在真实运行时（glass-easel）定位（三步证据）：
  1. 临时插入 `<view class="probe-marker">` → 能渲染（证明 IDE 编译的是盘上文件）；
  2. `wx:if="{{pendingRest}}"` → **卡渲染**（含 for/item 的“探针店”条目）；`wx:if="{{pendingRest.length}}"` 与 `{{pendingRest.length > 0}}` → **恒不渲染**；
  3. 强制 `setData` 新数组、同一次 setData 里 `hasMore:true` → “加载更多”渲染、“其余”卡仍不渲染。
  （诊断用的临时改动已**逐字节还原**：`summary.wxml` SHA256 与交付一致 `f33b3b3f…`。）
- 判定：该项目 `app.json` 为 `componentFramework: glass-easel`，在此运行时下**页数据数组的 `.length` 点条件**在模板里判为假（而布尔 `hasMore`、组件属性 `payOptions.length > 0` 可用）。
- 要求：改为 **JS 派生布尔**（推荐：`refreshPendingView` 里同时 `hasPendingRest: rows.length > 1`，WXML `wx:if="{{hasPendingRest}}"`），或给出**真实运行时验证过**的等价写法；修后“其余待确认”卡与条目必须实际渲染。
- 验收（X）：清 compile 缓存 → 重冻 runner → `--simulator` → 17/18 图含“其余待确认”卡；DOM 探针 `cards=2 / items≥1`。

### D2（同族审计）本轮 WXML 的 `数组.length` 点用法

逐条给**真实运行时正/负两态证据**（有数据/无数据各一张图或 DOM 探针输出）；凡在页数据上不可靠的一律改派生布尔：

| 位置 | 用途 | 现状 |
| --- | --- | --- |
| `summary.wxml:39` `pendingRest.length` | 其余待确认卡 | **已证恒假**（D1） |
| `summary.wxml:128/129` `days.length === 0` | 加载/空月文案 | 未验证（若恒假 → 空态缺失，S2 失败） |
| `requests.wxml:55/56` `list.length === 0` | 订单加载/空态 | 未验证（同上） |
| `detail.wxml:45` `req.remarks.length / req.items.length` | “还没有内部备注”提示 | 未验证（若恒假 → 提示恒显） |
| `ledger-detail.wxml:116` `entry.logs.length` | “修改记录”折叠 | 未验证（若恒假 → 该卡不显示） |
| `complete-sheet.wxml:27` `payOptions.length > 0` | 收款方式 chips | 组件属性，本次运行**实证可用** |

### D3（T2 对齐）老板待确认双按钮并排

- T2 `41-boss-pending`：`看订单`（ghost）与`确认入账`（实心）**同一行并排**；现状两张全宽块按钮上下堆叠。
- 要求：admin 且有确认权时并排；财务只有“看订单”时保持全宽；权限与文案不变。

## 3. 交回

- 离线：selfcheck 双解释器 FAIL=0/WARN=1、`run-pages` 原 ID 全保留 0 失败、`run-jade-user` 0 失败、`git diff --check`=0。
- 报告追加“JADE-02-A03-R2a”段（原 204045 字节前缀逐字节不变）；列 D1–D3 改动与 D2 全表证据。
- A 不跑 IDE（X 重冻后出图验证）；交回后停止。
