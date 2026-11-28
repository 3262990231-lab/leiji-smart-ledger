# T2 PDF 全场景逐项原值索引

> 2026-10-08，X 制定规格用。此表是 PDF 同源稿的原始实测值，不是生产实现通过表。执行优先级见 [R4 详细标准](visual-standard-r4.md)。用户最新决定覆盖的项目不得照旧 PDF 反改。

- PDF：output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf；105 页；SHA256 7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a。
- 同源 HTML：C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/jade-selected-preview.html；86400 字节；SHA256 a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1。
- 原导出清单 SHA256：5f8619150d2dbfb11a5f79dea57670c2bf77a6c21c1c2373a72c898804635580。
- 390 逻辑像素，源图为 2x PNG；坐标 x/y/w/h 相对于设计手机框，包含 1px 设计外框，生产没有此装饰外框。生产比较使用相对内容边界，不能照抄 PDF 纸页位置。
- 本表所有场景都从同一个源文件重新以浏览器 computedStyle 取值，包含级联结果；未做新的微信渲染，也不声称 49 面均人工目视验收。
- 字段、金额、人员均为设计示例，禁止写入真实数据或当成运行日期。生产使用服务端真实数据；所有权限服从 DEV-03。
- 坐标是标准字号的单一示例；长名称、大数、系统大字须按 R4 适配规则扩展。SVG 细线/点形/坐标算法见原 CSS 与 R4 图表节，不能用此表省略图表验收。

## 场景目录

| 场景 | UI/角色/页面/状态 | 原图页/说明页 | 原始 PNG |
| --- | --- | --- | --- |
| S01 | UI-01/用户/加油 | 8/9 | 01-user-fuel.png |
| S02 | UI-02/用户/进度 | 10/11 | 02-user-progress.png |
| S03 | UI-03/用户/了解我们 | 12/13 | 03-user-about.png |
| S04 | UI-04/用户/我的 | 14/15 | 04-user-mine.png |
| S05 | UI-05/工作人员/订单 | 16/17 | 05-staff-orders.png |
| S06 | UI-06/工作人员/记录 | 18/19 | 06-staff-notes.png |
| S07 | UI-07/财务/账面 | 20/21 | 07-finance-ledger.png |
| S08 | UI-05/财务/订单 | 22/23 | 08-finance-orders.png |
| S09 | UI-07/老板/账单 | 24/25 | 09-boss-ledger.png |
| S10 | UI-05/老板/订单 | 26/27 | 10-boss-orders.png |
| S11 | UI-08/老板/统计 | 28/29 | 11-boss-stats.png |
| S12 | UI-09/老板/客户 | 30/31 | 12-boss-clients.png |
| S13 | UI-10/用户/进入 | 32/33 | 13-user-enter.png |
| S14 | UI-11/用户/完善资料 | 34/35 | 14-user-register.png |
| S15 | UI-12/用户/申报详情 | 36/37 | 15-user-request-detail.png |
| S16 | UI-13/用户/记录加油 | 38/39 | 16-user-oil-record.png |
| S17 | UI-14/用户/代理归属 | 40/41 | 17-user-agent-bind.png |
| S18 | UI-10/工作人员/进入 | 42/43 | 18-staff-enter.png |
| S19 | UI-11/工作人员/完善资料 | 44/45 | 19-staff-register.png |
| S20 | UI-15/工作人员/订单详情 | 46/47 | 20-staff-order-detail.png |
| S21 | UI-16/工作人员/编辑订单 | 48/49 | 21-staff-order-edit.png |
| S22 | UI-17/工作人员/完成并记账 | 50/51 | 22-staff-complete.png |
| S23 | UI-18/工作人员/编辑备忘录 | 52/53 | 23-staff-note-edit.png |
| S24 | UI-19/工作人员/代理码与二维码 | 54/55 | 24-staff-agent-code.png |
| S25 | UI-10/财务/进入 | 56/57 | 25-finance-enter.png |
| S26 | UI-11/财务/完善资料 | 58/59 | 26-finance-register.png |
| S27 | UI-15/财务/订单详情 | 60/61 | 27-finance-order-detail.png |
| S28 | UI-16/财务/编辑订单 | 62/63 | 28-finance-order-edit.png |
| S29 | UI-17/财务/完成并记账 | 64/65 | 29-finance-complete.png |
| S30 | UI-20/财务/账目详情 | 66/67 | 30-finance-ledger-detail.png |
| S31 | UI-21/财务/记一笔 | 68/69 | 31-finance-ledger-add.png |
| S32 | UI-22/财务/待确认账目 | 70/71 | 32-finance-pending.png |
| S33 | UI-10/老板/进入 | 72/73 | 33-boss-enter.png |
| S34 | UI-11/老板/完善资料 | 74/75 | 34-boss-register.png |
| S35 | UI-15/老板/订单详情 | 76/77 | 35-boss-order-detail.png |
| S36 | UI-16/老板/编辑订单 | 78/79 | 36-boss-order-edit.png |
| S37 | UI-17/老板/完成并记账 | 80/81 | 37-boss-complete.png |
| S38 | UI-19/老板/代理码与二维码 | 82/83 | 38-boss-agent-code.png |
| S39 | UI-20/老板/账目详情 | 84/85 | 39-boss-ledger-detail.png |
| S40 | UI-21/老板/记一笔 | 86/87 | 40-boss-ledger-add.png |
| S41 | UI-22/老板/待确认账目 | 88/89 | 41-boss-pending.png |
| S42 | UI-23/老板/客户详情与统计 | 90/91 | 42-boss-client-detail.png |
| S43 | UI-24/老板/归属申请 | 92/93 | 43-boss-transfer.png |
| S44 | UI-25/老板/客户管理操作 | 94/95 | 44-boss-manage.png |
| S45 | UI-08/老板/统计 / 本月 · 人数 | 96/97 | 45-boss-stats-44.png |
| S46 | UI-08/老板/统计 / 本月 · 消费金额 | 98/99 | 46-boss-stats-45.png |
| S47 | UI-08/老板/统计 / 本年 · 人数 | 100/101 | 47-boss-stats-46.png |
| S48 | UI-08/老板/统计 / 本年 · 消费金额 | 102/103 | 48-boss-stats-47.png |
| S49 | UI-23/老板/客户详情与统计 / 本年 · 单客消费 | 104/105 | 49-boss-client-detail-48.png |

## S01 UI-01 用户 / 加油

PDF 8 页原图、9 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/01-user-fuel.png；图 SHA256 bd6c877bc967b749a6908197a80bde20adfabc3230318d1d46368cfcb32c6a6e。

状态：{"role":"user","page":"fuel","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
用油服务
今天需要多少油？
老李饭店 · 磊城代理
要多少
必填
升
什么时候要
选填
备注
选填
提交加油申报
最近一单
500 升 · 9 月 28 日
查看进度
加油
进度
了解我们
我的
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S01-E01 | 要多少，单位升 | input/number | 37, 244.7, 288, 67.2 | {"data-field":"amount","aria-label":"要多少，单位升"} | {"value":"","placeholder":"填写油量","disabled":false,"checked":null,"open":null} |
| S01-E02 | 什么时候要 选填 | input/text | 37, 381.3, 316, 52 | {"data-field":"expect"} | {"value":"","placeholder":"例如：明天上午","disabled":false,"checked":null,"open":null} |
| S01-E03 | 备注 选填 | textarea/textarea | 37, 482.6, 316, 79.8 | {"data-field":"remark"} | {"value":"","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S01-E04 | 提交加油申报 | button/button | 37, 578.4, 316, 54 | {"data-action":"fuel-submit"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S01-E05 | 最近一单 500 升 · 9 月 28 日 查看进度 | button/button | 37, 682.4, 316, 76.9 | {"data-go":"progress"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S01-E06 | 加油 | button/button | 11, 805.3, 92, 53 | {"data-go":"fuel","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S01-E07 | 进度 | button/button | 103, 805.3, 92, 53 | {"data-go":"progress"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S01-E08 | 了解我们 | button/button | 195, 805.3, 92, 53 | {"data-go":"about"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S01-E09 | 我的 | button/button | 287, 805.3, 92, 53 | {"data-go":"mine"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S01-N001 article .ja-phone ja-layer ja-customer |  | 0, 0, 390, 913.86 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S01-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S01-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S01-N005 header .ja-hero |  | 1, 55, 388, 153.38 | 17px/400/26.35px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S01-N006 span .ja-eyebrow | 用油服务 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S01-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 17px/400/26.35px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S01-N008 h1 . | 今天需要多少油？ | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N009 p .ja-hero-sub | 老李饭店 · 磊城代理 | 19, 152.69, 352, 21.69 | 14px/400/21.7px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S01-N010 main .ja-body |  | 1, 190.38, 388, 606.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S01-N011 section .ja-panel  |  | 19, 190.38, 352, 460 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S01-N012 label . |  | 37, 210.38, 316, 119.53 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N013 span . | 要多少 | 37, 210.38, 79.67, 22 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N014 small .ja-muted | 必填 | 92.67, 215.38, 24, 16 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N015 span .ja-quantity |  | 37, 234.72, 316, 95.19 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 17px 0px / 0px 0px 18px 0px / 10px |
| S01-N016 input . |  | 37, 244.72, 288, 67.19 | 48px/500/67.2px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N017 span . | 升 | 335, 277.72, 18, 27.89 | 18px/400/27.9px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N018 label .ja-field |  | 37, 347.91, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S01-N019 span . | 什么时候要 | 37, 347.91, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N020 em . | 选填 | 126.69, 354.91, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N021 input . |  | 37, 381.25, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S01-N022 label .ja-field |  | 37, 449.25, 316, 113.13 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S01-N023 span . | 备注 | 37, 449.25, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N024 em . | 选填 | 75.69, 456.25, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N025 textarea . |  | 37, 482.59, 316, 79.78 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S01-N026 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 提交加油申报 | 37, 578.38, 316, 54 | 18px/400/27.9px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S01-N027 section .ja-panel  |  | 19, 664.38, 352, 112.89 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S01-N028 button .ja-row ja-row-button cursor-interaction |  | 37, 682.38, 316, 76.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S01-N029 div .ja-row-main |  | 37, 694.38, 218, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N030 strong . | 最近一单 | 37, 694.38, 218, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N031 small . | 500 升 · 9 月 28 日 | 37, 726.27, 218, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S01-N032 div .ja-row-end | 查看进度 | 267, 707.64, 86, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N033 svg .lucide lucide-chevron-right |  | 335, 709.64, 18, 18 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N034 nav .ja-bottom |  | 1, 797.27, 388, 73 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S01-N035 button .ja-nav cursor-interaction is-active |  | 11, 805.27, 92, 53 | 14px/600/21.7px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S01-N036 svg .lucide lucide-fuel |  | 48, 806.42, 18, 18 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N037 span . | 加油 | 43, 828.42, 28, 21.69 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N038 button .ja-nav cursor-interaction  |  | 103, 805.27, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S01-N039 svg .lucide lucide-clipboard-list |  | 140, 809.92, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N040 span . | 进度 | 135, 831.92, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N041 button .ja-nav cursor-interaction  |  | 195, 805.27, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S01-N042 svg .lucide lucide-sprout |  | 232, 809.92, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N043 span . | 了解我们 | 213, 831.92, 56, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N044 button .ja-nav cursor-interaction  |  | 287, 805.27, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S01-N045 svg .lucide lucide-user-round |  | 324, 809.92, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N046 span . | 我的 | 319, 831.92, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S01-N047 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 870.27, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S02 UI-02 用户 / 进度

PDF 10 页原图、11 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/02-user-progress.png；图 SHA256 d144706254ec663d088092952a7e125326d8f46481591abb6ba7b478f2fa549d。

状态：{"role":"user","page":"progress","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
用油服务
我的进度
自己的申报，清楚可查
当前申报
500 升
今天上午
已接单
历史申报
400 升
9 月 27 日 · 已完成
完成
300 升
9 月 24 日 · 已取消
取消
加油
进度
了解我们
我的
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S02-E01 | 500 升 今天上午 已接单 | button/button | 17, 245.7, 356, 76.9 | {"data-go":"request-detail"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S02-E02 | 加油 | button/button | 11, 601.8, 92, 53 | {"data-go":"fuel"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S02-E03 | 进度 | button/button | 103, 601.8, 92, 53 | {"data-go":"progress","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S02-E04 | 了解我们 | button/button | 195, 601.8, 92, 53 | {"data-go":"about"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S02-E05 | 我的 | button/button | 287, 601.8, 92, 53 | {"data-go":"mine"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S02-N001 article .ja-phone ja-order ja-customer |  | 0, 0, 390, 710.44 | 17px/400/26.35px | #203129 / #FFFFFF | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S02-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 16px 4px 16px / 0px 0px 0px 0px / 8px |
| S02-N003 span .ja-chrome-label | 磊记 · 磊城 | 17, 17.92, 265, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N004 span .ja-capsule | ··· \| ◉ | 290, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S02-N005 header .ja-hero |  | 1, 55, 388, 124.17 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 20px 16px 17px 16px / 0px 0px 0px 0px / normal |
| S02-N006 span .ja-eyebrow | 用油服务 | 17, 75, 356, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S02-N007 h1 . | 我的进度 | 17, 101.59, 356, 29.89 | 23px/600/29.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N008 p .ja-hero-sub | 自己的申报，清楚可查 | 17, 139.48, 356, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S02-N009 main .ja-body |  | 1, 179.17, 388, 414.67 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 16px 20px 16px / 0px 0px 0px 0px / 0px |
| S02-N010 section .ja-panel  |  | 17, 189.17, 356, 153.39 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 19px 0px 19px 0px / 0px 0px 0px 0px / normal |
| S02-N011 div .ja-panel-title |  | 17, 208.17, 356, 25.5 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S02-N012 h2 . | 当前申报 | 17, 208.17, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N013 button .ja-row ja-row-button cursor-interaction |  | 17, 245.67, 356, 76.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S02-N014 div .ja-row-main |  | 17, 257.67, 268, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N015 strong . | 500 升 | 17, 257.67, 268, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N016 small . | 今天上午 | 17, 289.56, 268, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S02-N017 div .ja-row-end |  | 297, 269.61, 76, 29 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N018 span .ja-tag ja-tag-blue | 已接单 | 297, 269.61, 58, 29 | 14px/500/21px | #426B80 / #E9F1F5 | 7px / 0px #426B80 / 0px #426B80 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S02-N019 svg .lucide lucide-chevron-right |  | 355, 271.61, 18, 18 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N020 section .ja-panel  |  | 17, 342.56, 356, 231.28 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 19px 0px 19px 0px / 0px 0px 0px 0px / normal |
| S02-N021 div .ja-panel-title |  | 17, 361.56, 356, 25.5 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S02-N022 h2 . | 历史申报 | 17, 361.56, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N023 div .ja-row  |  | 17, 399.06, 356, 77.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S02-N024 div .ja-row-main |  | 17, 411.06, 310, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N025 strong . | 400 升 | 17, 411.06, 310, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N026 small . | 9 月 27 日 · 已完成 | 17, 442.95, 310, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S02-N027 div .ja-row-end | 完成 | 339, 424.33, 34, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N028 div .ja-row  |  | 17, 476.95, 356, 76.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S02-N029 div .ja-row-main |  | 17, 488.95, 310, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N030 strong . | 300 升 | 17, 488.95, 310, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N031 small . | 9 月 24 日 · 已取消 | 17, 520.84, 310, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S02-N032 div .ja-row-end | 取消 | 339, 502.22, 34, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N033 nav .ja-bottom |  | 1, 593.84, 388, 73 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S02-N034 button .ja-nav cursor-interaction  |  | 11, 601.84, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S02-N035 svg .lucide lucide-fuel |  | 48, 606.5, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N036 span . | 加油 | 43, 628.5, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N037 button .ja-nav cursor-interaction is-active |  | 103, 601.84, 92, 53 | 14px/600/21.7px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S02-N038 svg .lucide lucide-clipboard-list |  | 140, 603, 18, 18 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N039 span . | 进度 | 135, 625, 28, 21.69 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N040 button .ja-nav cursor-interaction  |  | 195, 601.84, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S02-N041 svg .lucide lucide-sprout |  | 232, 606.5, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N042 span . | 了解我们 | 213, 628.5, 56, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N043 button .ja-nav cursor-interaction  |  | 287, 601.84, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S02-N044 svg .lucide lucide-user-round |  | 324, 606.5, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N045 span . | 我的 | 319, 628.5, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S02-N046 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 666.84, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S03 UI-03 用户 / 了解我们

PDF 12 页原图、13 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/03-user-about.png；图 SHA256 5c7da9ac63f9e6fcf5516eb58b5f8661141ae619dc0466bd92ff0f803b87132d。

状态：{"role":"user","page":"about","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
用油服务
了解我们
磊记 · 磊城
内容暂留空
加油
进度
了解我们
我的
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S03-E01 | 加油 | button/button | 11, 569.4, 92, 53 | {"data-go":"fuel"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S03-E02 | 进度 | button/button | 103, 569.4, 92, 53 | {"data-go":"progress"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S03-E03 | 了解我们 | button/button | 195, 569.4, 92, 53 | {"data-go":"about","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S03-E04 | 我的 | button/button | 287, 569.4, 92, 53 | {"data-go":"mine"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S03-N001 article .ja-phone ja-layer ja-customer |  | 0, 0, 390, 690 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S03-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S03-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S03-N005 header .ja-hero |  | 1, 55, 388, 153.38 | 17px/400/26.35px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S03-N006 span .ja-eyebrow | 用油服务 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S03-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 17px/400/26.35px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S03-N008 h1 . | 了解我们 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N009 p .ja-hero-sub | 磊记 · 磊城 | 19, 152.69, 352, 21.69 | 14px/400/21.7px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S03-N010 main .ja-body |  | 1, 190.38, 388, 371 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S03-N011 section .ja-panel  |  | 19, 190.38, 352, 351 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S03-N012 div .js-about-blank | 内容暂留空 | 37, 208.38, 316, 315 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N013 nav .ja-bottom |  | 1, 561.38, 388, 73 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S03-N014 button .ja-nav cursor-interaction  |  | 11, 569.38, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S03-N015 svg .lucide lucide-fuel |  | 48, 574.03, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N016 span . | 加油 | 43, 596.03, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N017 button .ja-nav cursor-interaction  |  | 103, 569.38, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S03-N018 svg .lucide lucide-clipboard-list |  | 140, 574.03, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N019 span . | 进度 | 135, 596.03, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N020 button .ja-nav cursor-interaction is-active |  | 195, 569.38, 92, 53 | 14px/600/21.7px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S03-N021 svg .lucide lucide-sprout |  | 232, 570.53, 18, 18 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N022 span . | 了解我们 | 213, 592.53, 56, 21.69 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N023 button .ja-nav cursor-interaction  |  | 287, 569.38, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S03-N024 svg .lucide lucide-user-round |  | 324, 574.03, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N025 span . | 我的 | 319, 596.03, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S03-N026 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 634.38, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S04 UI-04 用户 / 我的

PDF 14 页原图、15 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/04-user-mine.png；图 SHA256 dde13b9051bdfa251a17a64da7d75c085eb9e11ee4793fe3b7df541d6d9a7cc3。

状态：{"role":"user","page":"mine","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
用油服务
老李饭店
我的用油与服务归属
用油提醒
余量约 32%
根据最近记录估算，非实时测量。
记录一次加油
我要加油
历史记录
加油 50 升
9 月 28 日
余 32 升
加油 60 升
9 月 21 日
余 20 升
我的资料与代理
加油
进度
了解我们
我的
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S04-E01 | 记录一次加油 | button/button | 42, 366, 306, 54 | {"data-go":"oil-record"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S04-E02 | 我要加油 | button/button | 37, 475, 316, 54 | {"data-go":"fuel"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S04-E03 | 历史记录 | summary/ | 37, 561, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S04-E04 | 我的资料与代理 | summary/ | 37, 799.7, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S04-E05 | 加油 | button/button | 11, 879.7, 92, 53 | {"data-go":"fuel"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S04-E06 | 进度 | button/button | 103, 879.7, 92, 53 | {"data-go":"progress"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S04-E07 | 了解我们 | button/button | 195, 879.7, 92, 53 | {"data-go":"about"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S04-E08 | 我的 | button/button | 287, 879.7, 92, 53 | {"data-go":"mine","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S04-N001 article .ja-phone ja-focus ja-customer |  | 0, 0, 390, 979.98 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S04-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #173E32 / #FFFFFF | 0px / 0px #173E32 / 4px #B79A63 | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S04-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 19.92, 261, 20.14 | 13px/500/20.15px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N004 span .ja-capsule | ··· \| ◉ | 288, 15.59, 83, 28.8 | 16px/400/24.8px | #173E32 / rgba(0, 0, 0, 0) | 22px / 1px #D7E2DA / 1px #D7E2DA | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S04-N005 header .ja-hero |  | 1, 55, 388, 125.47 | 17px/400/26.35px | #203129 / #F1F5F2 | 0px / 0px #203129 / 0px #203129 | 17px 18px 21px 18px / 0px 0px 0px 0px / normal |
| S04-N006 span .ja-eyebrow | 用油服务 | 19, 72, 352, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S04-N007 h1 . | 老李饭店 | 19, 98.59, 352, 31.19 | 24px/600/31.2px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N008 p .ja-hero-sub | 我的用油与服务归属 | 19, 137.78, 352, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S04-N009 main .ja-body |  | 1, 180.47, 388, 682.92 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / 0px 0px 0px 0px / 14px |
| S04-N010 section .ja-focus-card |  | 19, 180.47, 352, 254.14 | 17px/400/26.35px | #FFFFFF / #173E32 | 22px / 0px #FFFFFF / 0px #FFFFFF | 23px 23px 23px 23px / 0px 0px 0px 0px / normal |
| S04-N011 span .ja-gold-line |  | 42, 203.47, 25, 3 | 17px/400/26.35px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 18px 0px / normal |
| S04-N012 small . | 用油提醒 | 42, 225.47, 48, 16 | 12px/400/18px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N013 div .ja-big | 余量约 32% | 42, 254.47, 306, 55.8 | 36px/500/55.8px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 12px 0px 5px 0px / normal |
| S04-N014 p .ja-muted | 根据最近记录估算，非实时测量。 | 42, 315.27, 306, 26.34 | 17px/400/26.35px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N015 div .ja-actions |  | 42, 357.61, 306, 54 | 17px/400/26.35px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S04-N016 button .ja-btn cursor-interaction  | 记录一次加油 | 42, 357.61, 306, 54 | 18px/400/27.9px | #173E32 / #FFFFFF | 12px / 1px #FFFFFF / 1px #FFFFFF | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S04-N017 section .ja-panel  |  | 19, 448.61, 352, 90 | 17px/400/26.35px | #203129 / #FFFFFF | 22px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S04-N018 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 我要加油 | 37, 466.61, 316, 54 | 18px/400/27.9px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S04-N019 details .ja-panel |  | 19, 552.61, 352, 224.78 | 17px/400/26.35px | #203129 / #FFFFFF | 22px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S04-N020 summary .cursor-interaction | 历史记录 | 37, 552.61, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S04-N021 div .ja-detail-content |  | 37, 604.61, 316, 172.78 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S04-N022 div .ja-row  |  | 37, 604.61, 316, 77.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S04-N023 div .ja-row-main |  | 37, 616.61, 242.34, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N024 strong . | 加油 50 升 | 37, 616.61, 242.34, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N025 small . | 9 月 28 日 | 37, 648.5, 242.34, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S04-N026 div .ja-row-end | 余 32 升 | 291.34, 629.88, 61.66, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N027 div .ja-row  |  | 37, 682.5, 316, 76.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S04-N028 div .ja-row-main |  | 37, 694.5, 242.34, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N029 strong . | 加油 60 升 | 37, 694.5, 242.34, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N030 small . | 9 月 21 日 | 37, 726.39, 242.34, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S04-N031 div .ja-row-end | 余 20 升 | 291.34, 707.77, 61.66, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N032 details .ja-panel |  | 19, 791.39, 352, 52 | 17px/400/26.35px | #203129 / #FFFFFF | 22px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S04-N033 summary .cursor-interaction | 我的资料与代理 | 37, 791.39, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S04-N034 nav .ja-bottom |  | 1, 863.39, 388, 73 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S04-N035 button .ja-nav cursor-interaction  |  | 11, 871.39, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S04-N036 svg .lucide lucide-fuel |  | 48, 876.05, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N037 span . | 加油 | 43, 898.05, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N038 button .ja-nav cursor-interaction  |  | 103, 871.39, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S04-N039 svg .lucide lucide-clipboard-list |  | 140, 876.05, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N040 span . | 进度 | 135, 898.05, 28, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N041 button .ja-nav cursor-interaction  |  | 195, 871.39, 92, 53 | 14px/400/21.7px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S04-N042 svg .lucide lucide-sprout |  | 232, 876.05, 18, 18 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N043 span . | 了解我们 | 213, 898.05, 56, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N044 button .ja-nav cursor-interaction is-active |  | 287, 871.39, 92, 53 | 14px/600/21.7px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S04-N045 svg .lucide lucide-user-round |  | 324, 872.55, 18, 18 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N046 span . | 我的 | 319, 894.55, 28, 21.69 | 14px/600/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S04-N047 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 936.39, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S05 UI-05 工作人员 / 订单

PDF 16 页原图、17 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/05-staff-orders.png；图 SHA256 2fa6434ae22e8c62e1daded9db0a640acdf58a342d1ee844dddfdcfb5c39d83c。

状态：{"role":"staff","page":"orders","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
技术人员工作区
订单
磊城 · 技术人员
待接
1
已接
1
预约
2
搜索门店或备注
订单列表
全部
待接
已接
老李饭店
待接单
500
升
今天上午
请从后门进入
详情
接单
海边餐馆
已接单
300
升
今天下午
到店前联系 · 示例员工
详情
完成
订单
记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S05-E01 | 搜索门店或备注 | input/text | 37, 331.5, 256, 48.8 | {"data-field":"search"} | {"value":"","placeholder":"输入关键词","disabled":false,"checked":null,"open":null} |
| S05-E02 | 搜索 | button/button | 301, 334.3, 52, 46 | {"data-action":"search","aria-label":"搜索"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E03 | 全部 | button/button | 37, 467.8, 56, 44 | {"data-pick":"order","data-value":"all","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E04 | 待接 | button/button | 100, 467.8, 56, 44 | {"data-pick":"order","data-value":"pending","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E05 | 已接 | button/button | 163, 467.8, 56, 44 | {"data-pick":"order","data-value":"accepted","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E06 | 详情 | button/button | 199, 642.9, 73, 46 | {"data-go":"order-detail","data-order":"o1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E07 | 接单 | button/button | 277, 642.9, 64, 46 | {"data-action":"accept","data-order":"o1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E08 | 详情 | button/button | 199, 830.9, 73, 46 | {"data-go":"order-detail","data-order":"o2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E09 | 完成 | button/button | 277, 830.9, 64, 46 | {"data-go":"complete","data-order":"o2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E10 | 订单 | button/button | 11, 946.9, 184, 54.3 | {"data-go":"orders","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S05-E11 | 记录 | button/button | 195, 946.9, 184, 54.3 | {"data-go":"notes"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S05-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1056.75 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S05-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S05-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S05-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S05-N006 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S05-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S05-N008 h1 . | 订单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N009 p .ja-hero-sub | 磊城 · 技术人员 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S05-N010 main .ja-body |  | 1, 188.83, 388, 750.08 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S05-N011 div .ja-kpis |  | 19, 188.83, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S05-N012 div .ja-kpi |  | 19, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S05-N013 span . | 待接 | 29, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N014 strong . | 1 | 29, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S05-N015 div .ja-kpi |  | 139, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S05-N016 span . | 已接 | 149, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N017 strong . | 1 | 149, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S05-N018 div .ja-kpi |  | 259, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S05-N019 span . | 预约 | 269, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N020 strong . | 2 | 269, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S05-N021 section .ja-panel  |  | 19, 284.86, 352, 113.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S05-N022 div .ja-filter |  | 37, 302.86, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S05-N023 label .ja-field |  | 37, 302.86, 256, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S05-N024 span . | 搜索门店或备注 | 37, 302.86, 256, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N025 input . |  | 37, 331.55, 256, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S05-N026 button .ja-btn cursor-interaction  |  | 301, 334.34, 52, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S05-N027 svg .lucide lucide-search |  | 318, 348.34, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N028 section .ja-panel  |  | 19, 412.34, 352, 506.56 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S05-N029 div .ja-panel-title |  | 37, 430.34, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S05-N030 h2 . | 订单列表 | 37, 430.34, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N031 div .ja-switches |  | 37, 467.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S05-N032 button .ja-choice cursor-interaction | 全部 | 37, 467.84, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S05-N033 button .ja-choice cursor-interaction | 待接 | 100, 467.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S05-N034 button .ja-choice cursor-interaction | 已接 | 163, 467.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S05-N035 div .js-order-line |  | 37, 525.84, 316, 178.03 | 15px/400/23.25px | #203129 / #FFF1D9 | 0px / 4px #936321 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S05-N036 div .js-head-row |  | 53, 539.84, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S05-N037 h3 . | 老李饭店 | 53, 539.84, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N038 span .ja-tag ja-tag-warn | 待接单 | 289, 540.02, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S05-N039 div .js-head-row |  | 53, 575.19, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S05-N040 span .js-order-amount | 500 | 53, 575.19, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N041 small . | 升 | 91.98, 587.19, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S05-N042 span .js-brief | 今天上午 | 289, 581.39, 52, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N043 p . | 请从后门进入 | 53, 614.73, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S05-N044 div .ja-actions |  | 53, 642.88, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S05-N045 button .js-inline-action cursor-interaction | 详情 | 199, 642.88, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S05-N046 svg .lucide lucide-chevron-right |  | 244, 656.88, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N047 button .ja-btn cursor-interaction ja-btn-primary | 接单 | 277, 642.88, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S05-N048 div .js-order-line |  | 37, 713.88, 316, 177.03 | 15px/400/23.25px | #203129 / #E9F1F5 | 0px / 4px #426B80 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S05-N049 div .js-head-row |  | 53, 727.88, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S05-N050 h3 . | 海边餐馆 | 53, 727.88, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N051 span .ja-tag ja-tag-blue | 已接单 | 289, 728.05, 52, 26 | 12px/500/18px | #426B80 / #E9F1F5 | 7px / 0px #426B80 / 0px #426B80 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S05-N052 div .js-head-row |  | 53, 763.22, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S05-N053 span .js-order-amount | 300 | 53, 763.22, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N054 small . | 升 | 91.98, 775.22, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S05-N055 span .js-brief | 今天下午 | 289, 769.42, 52, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N056 p . | 到店前联系 · 示例员工 | 53, 802.77, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S05-N057 div .ja-actions |  | 53, 830.91, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S05-N058 button .js-inline-action cursor-interaction | 详情 | 199, 830.91, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S05-N059 svg .lucide lucide-chevron-right |  | 244, 844.91, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N060 button .ja-btn cursor-interaction ja-btn-primary | 完成 | 277, 830.91, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S05-N061 nav .ja-bottom |  | 1, 938.91, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S05-N062 button .ja-nav cursor-interaction is-active |  | 11, 946.91, 184, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S05-N063 svg .lucide lucide-clipboard-list |  | 94, 947.91, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N064 span . | 订单 | 88, 969.91, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N065 button .ja-nav cursor-interaction  |  | 195, 946.91, 184, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S05-N066 svg .lucide lucide-notebook-pen |  | 278, 951.41, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N067 span . | 记录 | 272, 973.41, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S05-N068 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1013.16, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S06 UI-06 工作人员 / 记录

PDF 18 页原图、19 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/06-staff-notes.png；图 SHA256 eded17442abb779fd1fe71418cc2fde35b73e72196c3cd412a41b3a1a5aeb6ba。

状态：{"role":"staff","page":"notes","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
技术人员工作区
工作记录
随手记下，方便下次处理
工作工具
示意码
磊城代理码
DEMO01 · 新客户登记使用
出示二维码
查订单
写备忘
搜索备忘录
我的备忘录
明天回访老李饭店
今天 09:30 · 确认门店容器容量。
工具与物料检查
昨天 17:20 · 检查工具包，补充记录表。
门店沟通备忘
9 月 27 日 · 海边餐馆希望安排下午联系。
订单
记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S06-E01 | 出示二维码 | button/button | 134, 297.7, 118, 44 | {"data-go":"agent-code"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E02 | 查订单 | button/button | 37, 356.7, 153, 46 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E03 | 写备忘 | button/button | 200, 356.7, 153, 46 | {"data-action":"new-note"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E04 | 搜索备忘录 | input/text | 37, 481.4, 256, 48.8 | {"data-field":"search"} | {"value":"","placeholder":"输入关键词","disabled":false,"checked":null,"open":null} |
| S06-E05 | 搜索 | button/button | 301, 484.2, 52, 46 | {"data-action":"search","aria-label":"搜索"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E06 | 明天回访老李饭店 今天 09:30 · 确认门店容器容量。 | button/button | 37, 617.7, 316, 82.3 | {"data-go":"note-edit","data-note":"n1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E07 | 工具与物料检查 昨天 17:20 · 检查工具包，补充记录表。 | button/button | 37, 700, 316, 82.3 | {"data-go":"note-edit","data-note":"n2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E08 | 门店沟通备忘 9 月 27 日 · 海边餐馆希望安排下午联系。 | button/button | 37, 782.4, 316, 81.3 | {"data-go":"note-edit","data-note":"n3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E09 | 订单 | button/button | 11, 909.7, 184, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S06-E10 | 记录 | button/button | 195, 909.7, 184, 54.3 | {"data-go":"notes","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S06-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1019.58 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S06-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S06-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S06-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S06-N006 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S06-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S06-N008 h1 . | 工作记录 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N009 p .ja-hero-sub | 随手记下，方便下次处理 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S06-N010 main .ja-body |  | 1, 188.83, 388, 712.91 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S06-N011 section .ja-panel  |  | 19, 188.83, 352, 231.89 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S06-N012 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S06-N013 h2 . | 工作工具 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N014 div .js-banner |  | 37, 244.33, 316, 97.39 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 13px |
| S06-N015 div .js-qr-mini |  | 37, 246.02, 84, 94 | 15px/400/23.25px | #173E32 / #F1F5F2 | 12px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 0px 0px 0px / 2px |
| S06-N016 svg .lucide lucide-qr-code |  | 55, 253.39, 48, 48 | 15px/400/23.25px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N017 small . | 示意码 | 62.5, 316.14, 33, 16.5 | 11px/400/16.5px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N018 div . |  | 134, 244.33, 219, 97.39 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N019 strong . | 磊城代理码 | 134, 245.33, 75, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N020 p .ja-note | DEMO01 · 新客户登记使用 | 134, 277.58, 219, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S06-N021 button .js-inline-action cursor-interaction | 出示二维码 | 134, 297.72, 118, 44 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S06-N022 svg .lucide lucide-chevron-right |  | 224, 310.72, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N023 div .js-quick-tools |  | 37, 356.72, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 0px 0px / 10px |
| S06-N024 button .ja-btn cursor-interaction  | 查订单 | 37, 356.72, 153, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S06-N025 svg .lucide lucide-clipboard-list |  | 78, 370.72, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N026 button .ja-btn cursor-interaction ja-btn-primary | 写备忘 | 200, 356.72, 153, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S06-N027 svg .lucide lucide-plus |  | 241, 370.72, 18, 18 | 15px/400/23.25px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N028 section .ja-panel  |  | 19, 434.72, 352, 113.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S06-N029 div .ja-filter |  | 37, 452.72, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S06-N030 label .ja-field |  | 37, 452.72, 256, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S06-N031 span . | 搜索备忘录 | 37, 452.72, 256, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N032 input . |  | 37, 481.41, 256, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S06-N033 button .ja-btn cursor-interaction  |  | 301, 484.2, 52, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S06-N034 svg .lucide lucide-search |  | 318, 498.2, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N035 section .ja-panel  |  | 19, 562.2, 352, 319.53 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S06-N036 div .ja-panel-title |  | 37, 580.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S06-N037 h2 . | 我的备忘录 | 37, 580.2, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N038 button .js-note-row cursor-interaction |  | 37, 617.7, 316, 82.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 16px 0px 16px 0px / 0px 0px 0px 0px / normal |
| S06-N039 strong . | 明天回访老李饭店 | 37, 633.7, 316, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 6px |
| S06-N040 svg .lucide lucide-pin |  | 37, 637.88, 18, 18 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N041 small . | 今天 09:30 · 确认门店容器容量。 | 37, 665.05, 316, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 5px 0px 0px 0px / normal |
| S06-N042 button .js-note-row cursor-interaction |  | 37, 700.05, 316, 82.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 16px 0px 16px 0px / 0px 0px 0px 0px / normal |
| S06-N043 strong . | 工具与物料检查 | 37, 716.05, 316, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 6px |
| S06-N044 small . | 昨天 17:20 · 检查工具包，补充记录表。 | 37, 747.39, 316, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 5px 0px 0px 0px / normal |
| S06-N045 button .js-note-row cursor-interaction |  | 37, 782.39, 316, 81.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 16px 0px 16px 0px / 0px 0px 0px 0px / normal |
| S06-N046 strong . | 门店沟通备忘 | 37, 798.39, 316, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 6px |
| S06-N047 small . | 9 月 27 日 · 海边餐馆希望安排下午联系。 | 37, 829.73, 316, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 5px 0px 0px 0px / normal |
| S06-N048 nav .ja-bottom |  | 1, 901.73, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S06-N049 button .ja-nav cursor-interaction  |  | 11, 909.73, 184, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S06-N050 svg .lucide lucide-clipboard-list |  | 94, 914.23, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N051 span . | 订单 | 88, 936.23, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N052 button .ja-nav cursor-interaction is-active |  | 195, 909.73, 184, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S06-N053 svg .lucide lucide-notebook-pen |  | 278, 910.73, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N054 span . | 记录 | 272, 932.73, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S06-N055 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 975.98, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S07 UI-07 财务 / 账面

PDF 20 页原图、21 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/07-finance-ledger.png；图 SHA256 ff8630d969c6caacea44f84fb58d1b4b37955728827d47e3ea5feebf1a9b8710。

状态：{"role":"finance","page":"ledger","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
财务工作区
账面
2026 年 9 月 · 磊城
收入
128,600
支出
42,180
结余
86,420
待确认账目
尚未计入收支小计
3 笔
9 月 28 日
老李饭店
加油 · 订单账
+3,000
车辆维护
报销 · 手工账
−280
9 月 27 日
阿陈面馆
欠款收回
+1,200
新街食堂
加油 · 订单账
+2,400
＋记一笔
账面
订单
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S07-E01 | 待确认账目 尚未计入收支小计 3 笔 | button/button | 37, 302.9, 316, 69.3 | {"data-go":"pending"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E02 | 老李饭店 加油 · 订单账 +3,000 | button/button | 37, 459.6, 316, 70.3 | {"data-go":"ledger-detail","data-ledger":"0"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E03 | 车辆维护 报销 · 手工账 −280 | button/button | 37, 529.9, 316, 69.3 | {"data-go":"ledger-detail","data-ledger":"1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E04 | 阿陈面馆 欠款收回 +1,200 | button/button | 37, 686.6, 316, 70.3 | {"data-go":"ledger-detail","data-ledger":"2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E05 | 新街食堂 加油 · 订单账 +2,400 | button/button | 37, 756.9, 316, 69.3 | {"data-go":"ledger-detail","data-ledger":"3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E06 | ＋记一笔 | button/button | 273, 880.1, 100, 52 | {"data-go":"ledger-add"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E07 | 账面 | button/button | 11, 956.1, 184, 54.3 | {"data-go":"ledger","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S07-E08 | 订单 | button/button | 195, 956.1, 184, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S07-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1065.95 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S07-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S07-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S07-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S07-N006 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S07-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S07-N008 h1 . | 账面 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N009 p .ja-hero-sub | 2026 年 9 月 · 磊城 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S07-N010 div .js-ledger-zone |  | 1, 188.83, 388, 759.28 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N011 main .ja-body |  | 1, 188.83, 388, 759.28 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 104px 18px / -18px 0px 0px 0px / 14px |
| S07-N012 div .ja-kpis |  | 19, 188.83, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S07-N013 div .ja-kpi |  | 19, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S07-N014 span . | 收入 | 29, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N015 strong . | 128,600 | 29, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S07-N016 div .ja-kpi |  | 139, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S07-N017 span . | 支出 | 149, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N018 strong . | 42,180 | 149, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S07-N019 div .ja-kpi |  | 259, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S07-N020 span . | 结余 | 269, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N021 strong . | 86,420 | 269, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S07-N022 section .ja-panel  |  | 19, 284.86, 352, 105.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S07-N023 button .ja-row ja-row-button cursor-interaction |  | 37, 302.86, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S07-N024 div .ja-row-main |  | 37, 314.86, 248.03, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N025 strong . | 待确认账目 | 37, 314.86, 248.03, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N026 small . | 尚未计入收支小计 | 37, 342.11, 248.03, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S07-N027 div .ja-row-end |  | 297.03, 324.48, 55.97, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N028 span .ja-tag ja-tag-warn | 3 笔 | 297.03, 324.48, 37.97, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S07-N029 svg .lucide lucide-chevron-right |  | 335, 324.48, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N030 section .ja-panel  |  | 19, 404.11, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S07-N031 div .ja-panel-title |  | 37, 422.11, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S07-N032 h2 . | 9 月 28 日 | 37, 422.11, 76.39, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N033 button .ja-row ja-row-button cursor-interaction |  | 37, 459.61, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S07-N034 div .ja-row-main |  | 37, 471.61, 238.66, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N035 strong . | 老李饭店 | 37, 471.61, 238.66, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N036 small . | 加油 · 订单账 | 37, 498.86, 238.66, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S07-N037 div .ja-row-end |  | 287.66, 482.11, 65.34, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N038 strong . | +3,000 | 287.66, 484.11, 47.34, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N039 svg .lucide lucide-chevron-right |  | 335, 482.11, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N040 button .ja-row ja-row-button cursor-interaction |  | 37, 529.86, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S07-N041 div .ja-row-main |  | 37, 541.86, 250.59, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N042 strong . | 车辆维护 | 37, 541.86, 250.59, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N043 small . | 报销 · 手工账 | 37, 569.11, 250.59, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S07-N044 div .ja-row-end |  | 299.59, 552.36, 53.41, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N045 strong .ja-expense | −280 | 299.59, 554.36, 35.41, 20 | 15px/600/23.25px | #896142 / rgba(0, 0, 0, 0) | 0px / 0px #896142 / 0px #896142 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N046 svg .lucide lucide-chevron-right |  | 335, 552.36, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N047 section .ja-panel  |  | 19, 631.11, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S07-N048 div .ja-panel-title |  | 37, 649.11, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S07-N049 h2 . | 9 月 27 日 | 37, 649.11, 76.06, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N050 button .ja-row ja-row-button cursor-interaction |  | 37, 686.61, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S07-N051 div .ja-row-main |  | 37, 698.61, 238.66, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N052 strong . | 阿陈面馆 | 37, 698.61, 238.66, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N053 small . | 欠款收回 | 37, 725.86, 238.66, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S07-N054 div .ja-row-end |  | 287.66, 709.11, 65.34, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N055 strong . | +1,200 | 287.66, 711.11, 47.34, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N056 svg .lucide lucide-chevron-right |  | 335, 709.11, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N057 button .ja-row ja-row-button cursor-interaction |  | 37, 756.86, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S07-N058 div .ja-row-main |  | 37, 768.86, 238.66, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N059 strong . | 新街食堂 | 37, 768.86, 238.66, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N060 small . | 加油 · 订单账 | 37, 796.11, 238.66, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S07-N061 div .ja-row-end |  | 287.66, 779.36, 65.34, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N062 strong . | +2,400 | 287.66, 781.36, 47.34, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N063 svg .lucide lucide-chevron-right |  | 335, 779.36, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N064 button .ja-btn cursor-interaction ja-btn-primary js-ledger-fab | ＋记一笔 | 273, 880.11, 100, 52 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 999px / 0px #FFFFFF / 0px #FFFFFF | 0px 20px 0px 20px / 0px 0px 0px 0px / 8px |
| S07-N065 nav .ja-bottom |  | 1, 948.11, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S07-N066 button .ja-nav cursor-interaction is-active |  | 11, 956.11, 184, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S07-N067 svg .lucide lucide-book-open |  | 94, 957.11, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N068 span . | 账面 | 88, 979.11, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N069 button .ja-nav cursor-interaction  |  | 195, 956.11, 184, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S07-N070 svg .lucide lucide-clipboard-list |  | 278, 960.61, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N071 span . | 订单 | 272, 982.61, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S07-N072 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1022.36, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S08 UI-05 财务 / 订单

PDF 22 页原图、23 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/08-finance-orders.png；图 SHA256 c6a2a12748306d1427c4c5047f9da059cb8515ca5b5e9ad02f10edd345083418。

状态：{"role":"finance","page":"orders","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
财务工作区
订单
磊城 · 财务
待接
1
已接
1
待确认
1
搜索门店或备注
订单列表
全部
待接
已接
待确认
已确认
老李饭店
待接单
500
升
今天上午
请从后门进入
详情
接单
海边餐馆
已接单
300
升
今天下午
到店前联系 · 示例员工
详情
完成
阿陈面馆
待确认
200
升
9 月 28 日 11:20
已完成，待核对 ·
欠 ¥240
详情
新街食堂
已确认
400
升
9 月 27 日 16:00
账目已确认
详情
老李饭店
已确认
500
升
9 月 28 日 09:40
历史订单 · 账目已确认
详情
账面
订单
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S08-E01 | 搜索门店或备注 | input/text | 37, 331.5, 256, 48.8 | {"data-field":"search"} | {"value":"","placeholder":"输入关键词","disabled":false,"checked":null,"open":null} |
| S08-E02 | 搜索 | button/button | 301, 334.3, 52, 46 | {"data-action":"search","aria-label":"搜索"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E03 | 全部 | button/button | 37, 467.8, 56, 44 | {"data-pick":"order","data-value":"all","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E04 | 待接 | button/button | 100, 467.8, 56, 44 | {"data-pick":"order","data-value":"pending","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E05 | 已接 | button/button | 163, 467.8, 56, 44 | {"data-pick":"order","data-value":"accepted","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E06 | 待确认 | button/button | 226, 467.8, 71, 44 | {"data-pick":"order","data-value":"pendingConfirm","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E07 | 已确认 | button/button | 37, 518.8, 71, 44 | {"data-pick":"order","data-value":"confirmed","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E08 | 详情 | button/button | 199, 693.9, 73, 46 | {"data-go":"order-detail","data-order":"o1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E09 | 接单 | button/button | 277, 693.9, 64, 46 | {"data-action":"accept","data-order":"o1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E10 | 详情 | button/button | 199, 881.9, 73, 46 | {"data-go":"order-detail","data-order":"o2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E11 | 完成 | button/button | 277, 881.9, 64, 46 | {"data-go":"complete","data-order":"o2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E12 | 详情 | button/button | 268, 1069.9, 73, 44 | {"data-go":"order-detail","data-order":"o3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E13 | 详情 | button/button | 268, 1256, 73, 44 | {"data-go":"order-detail","data-order":"o4"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E14 | 详情 | button/button | 268, 1442, 73, 44 | {"data-go":"order-detail","data-order":"o5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E15 | 账面 | button/button | 11, 1556, 184, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S08-E16 | 订单 | button/button | 195, 1556, 184, 54.3 | {"data-go":"orders","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S08-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1665.84 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S08-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S08-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S08-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S08-N006 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S08-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S08-N008 h1 . | 订单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N009 p .ja-hero-sub | 磊城 · 财务 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S08-N010 main .ja-body |  | 1, 188.83, 388, 1359.17 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S08-N011 div .ja-kpis |  | 19, 188.83, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S08-N012 div .ja-kpi |  | 19, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S08-N013 span . | 待接 | 29, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N014 strong . | 1 | 29, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S08-N015 div .ja-kpi |  | 139, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S08-N016 span . | 已接 | 149, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N017 strong . | 1 | 149, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S08-N018 div .ja-kpi |  | 259, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S08-N019 span . | 待确认 | 269, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N020 strong . | 1 | 269, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S08-N021 section .ja-panel  |  | 19, 284.86, 352, 113.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S08-N022 div .ja-filter |  | 37, 302.86, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S08-N023 label .ja-field |  | 37, 302.86, 256, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S08-N024 span . | 搜索门店或备注 | 37, 302.86, 256, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N025 input . |  | 37, 331.55, 256, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S08-N026 button .ja-btn cursor-interaction  |  | 301, 334.34, 52, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S08-N027 svg .lucide lucide-search |  | 318, 348.34, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N028 section .ja-panel  |  | 19, 412.34, 352, 1115.66 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S08-N029 div .ja-panel-title |  | 37, 430.34, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S08-N030 h2 . | 订单列表 | 37, 430.34, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N031 div .ja-switches |  | 37, 467.84, 316, 95 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S08-N032 button .ja-choice cursor-interaction | 全部 | 37, 467.84, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S08-N033 button .ja-choice cursor-interaction | 待接 | 100, 467.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S08-N034 button .ja-choice cursor-interaction | 已接 | 163, 467.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S08-N035 button .ja-choice cursor-interaction | 待确认 | 226, 467.84, 71, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S08-N036 button .ja-choice cursor-interaction | 已确认 | 37, 518.84, 71, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S08-N037 div .js-order-line |  | 37, 576.84, 316, 178.03 | 15px/400/23.25px | #203129 / #FFF1D9 | 0px / 4px #936321 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S08-N038 div .js-head-row |  | 53, 590.84, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S08-N039 h3 . | 老李饭店 | 53, 590.84, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N040 span .ja-tag ja-tag-warn | 待接单 | 289, 591.02, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S08-N041 div .js-head-row |  | 53, 626.19, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S08-N042 span .js-order-amount | 500 | 53, 626.19, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N043 small . | 升 | 91.98, 638.19, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S08-N044 span .js-brief | 今天上午 | 289, 632.39, 52, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N045 p . | 请从后门进入 | 53, 665.73, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S08-N046 div .ja-actions |  | 53, 693.88, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S08-N047 button .js-inline-action cursor-interaction | 详情 | 199, 693.88, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S08-N048 svg .lucide lucide-chevron-right |  | 244, 707.88, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N049 button .ja-btn cursor-interaction ja-btn-primary | 接单 | 277, 693.88, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S08-N050 div .js-order-line |  | 37, 764.88, 316, 178.03 | 15px/400/23.25px | #203129 / #E9F1F5 | 0px / 4px #426B80 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S08-N051 div .js-head-row |  | 53, 778.88, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S08-N052 h3 . | 海边餐馆 | 53, 778.88, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N053 span .ja-tag ja-tag-blue | 已接单 | 289, 779.05, 52, 26 | 12px/500/18px | #426B80 / #E9F1F5 | 7px / 0px #426B80 / 0px #426B80 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S08-N054 div .js-head-row |  | 53, 814.22, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S08-N055 span .js-order-amount | 300 | 53, 814.22, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N056 small . | 升 | 91.98, 826.22, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S08-N057 span .js-brief | 今天下午 | 289, 820.42, 52, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N058 p . | 到店前联系 · 示例员工 | 53, 853.77, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S08-N059 div .ja-actions |  | 53, 881.91, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S08-N060 button .js-inline-action cursor-interaction | 详情 | 199, 881.91, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S08-N061 svg .lucide lucide-chevron-right |  | 244, 895.91, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N062 button .ja-btn cursor-interaction ja-btn-primary | 完成 | 277, 881.91, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S08-N063 div .js-order-line |  | 37, 952.91, 316, 176.03 | 15px/400/23.25px | #203129 / #FFF1D9 | 0px / 4px #936321 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S08-N064 div .js-head-row |  | 53, 966.91, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S08-N065 h3 . | 阿陈面馆 | 53, 966.91, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N066 span .ja-tag ja-tag-warn | 待确认 | 289, 967.08, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S08-N067 div .js-head-row |  | 53, 1002.25, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S08-N068 span .js-order-amount | 200 | 53, 1002.25, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N069 small . | 升 | 91.98, 1014.25, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S08-N070 span .js-brief | 9 月 28 日 11:20 | 248.88, 1008.45, 92.13, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N071 p . | 已完成，待核对 · | 53, 1041.8, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S08-N072 span .ja-red | 欠 ¥240 | 153.95, 1042.8, 44.59, 17 | 13px/400/20.15px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N073 div .ja-actions |  | 53, 1069.94, 288, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S08-N074 button .js-inline-action cursor-interaction | 详情 | 268, 1069.94, 73, 44 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S08-N075 svg .lucide lucide-chevron-right |  | 313, 1082.94, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N076 div .js-order-line |  | 37, 1138.94, 316, 176.03 | 15px/400/23.25px | #203129 / #F1F5F2 | 0px / 4px #2D6A55 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S08-N077 div .js-head-row |  | 53, 1152.94, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S08-N078 h3 . | 新街食堂 | 53, 1152.94, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N079 span .ja-tag  | 已确认 | 289, 1153.11, 52, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S08-N080 div .js-head-row |  | 53, 1188.28, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S08-N081 span .js-order-amount | 400 | 53, 1188.28, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N082 small . | 升 | 91.98, 1200.28, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S08-N083 span .js-brief | 9 月 27 日 16:00 | 248.88, 1194.48, 92.13, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N084 p . | 账目已确认 | 53, 1227.83, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S08-N085 div .ja-actions |  | 53, 1255.97, 288, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S08-N086 button .js-inline-action cursor-interaction | 详情 | 268, 1255.97, 73, 44 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S08-N087 svg .lucide lucide-chevron-right |  | 313, 1268.97, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N088 div .js-order-line |  | 37, 1324.97, 316, 175.03 | 15px/400/23.25px | #203129 / #F1F5F2 | 0px / 4px #2D6A55 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S08-N089 div .js-head-row |  | 53, 1338.97, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S08-N090 h3 . | 老李饭店 | 53, 1338.97, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N091 span .ja-tag  | 已确认 | 289, 1339.14, 52, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S08-N092 div .js-head-row |  | 53, 1374.31, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S08-N093 span .js-order-amount | 500 | 53, 1374.31, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N094 small . | 升 | 91.98, 1386.31, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S08-N095 span .js-brief | 9 月 28 日 09:40 | 248.88, 1380.52, 92.13, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N096 p . | 历史订单 · 账目已确认 | 53, 1413.86, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S08-N097 div .ja-actions |  | 53, 1442, 288, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S08-N098 button .js-inline-action cursor-interaction | 详情 | 268, 1442, 73, 44 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S08-N099 svg .lucide lucide-chevron-right |  | 313, 1455, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N100 nav .ja-bottom |  | 1, 1548, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S08-N101 button .ja-nav cursor-interaction  |  | 11, 1556, 184, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S08-N102 svg .lucide lucide-book-open |  | 94, 1560.5, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N103 span . | 账面 | 88, 1582.5, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N104 button .ja-nav cursor-interaction is-active |  | 195, 1556, 184, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S08-N105 svg .lucide lucide-clipboard-list |  | 278, 1557, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N106 span . | 订单 | 272, 1579, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S08-N107 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1622.25, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S09 UI-07 老板 / 账单

PDF 24 页原图、25 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/09-boss-ledger.png；图 SHA256 c052960cfd1ad62b136fa8082dd3ae31e7359dad99b7d7507e5c0ad434cd53ff。

状态：{"role":"boss","page":"ledger","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
账单
2026 年 9 月 · 磊城
收入
128,600
支出
42,180
结余
86,420
待确认账目
尚未计入收支小计
3 笔
9 月 28 日
老李饭店
加油 · 订单账
+3,000
车辆维护
报销 · 手工账
−280
9 月 27 日
阿陈面馆
欠款收回
+1,200
新街食堂
加油 · 订单账
+2,400
＋记一笔
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S09-E01 | 待确认账目 尚未计入收支小计 3 笔 | button/button | 37, 302.9, 316, 69.3 | {"data-go":"pending"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E02 | 老李饭店 加油 · 订单账 +3,000 | button/button | 37, 459.6, 316, 70.3 | {"data-go":"ledger-detail","data-ledger":"0"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E03 | 车辆维护 报销 · 手工账 −280 | button/button | 37, 529.9, 316, 69.3 | {"data-go":"ledger-detail","data-ledger":"1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E04 | 阿陈面馆 欠款收回 +1,200 | button/button | 37, 686.6, 316, 70.3 | {"data-go":"ledger-detail","data-ledger":"2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E05 | 新街食堂 加油 · 订单账 +2,400 | button/button | 37, 756.9, 316, 69.3 | {"data-go":"ledger-detail","data-ledger":"3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E06 | ＋记一笔 | button/button | 273, 880.1, 100, 52 | {"data-go":"ledger-add"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E07 | 账单 | button/button | 11, 956.1, 92, 54.3 | {"data-go":"ledger","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E08 | 订单 | button/button | 103, 956.1, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E09 | 统计 | button/button | 195, 956.1, 92, 54.3 | {"data-go":"stats"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S09-E10 | 客户 | button/button | 287, 956.1, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S09-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1065.95 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S09-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S09-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S09-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S09-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S09-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S09-N008 h1 . | 账单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N009 p .ja-hero-sub | 2026 年 9 月 · 磊城 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S09-N010 div .js-ledger-zone |  | 1, 188.83, 388, 759.28 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N011 main .ja-body |  | 1, 188.83, 388, 759.28 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 104px 18px / -18px 0px 0px 0px / 14px |
| S09-N012 div .ja-kpis |  | 19, 188.83, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S09-N013 div .ja-kpi |  | 19, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S09-N014 span . | 收入 | 29, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N015 strong . | 128,600 | 29, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S09-N016 div .ja-kpi |  | 139, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S09-N017 span . | 支出 | 149, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N018 strong . | 42,180 | 149, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S09-N019 div .ja-kpi |  | 259, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S09-N020 span . | 结余 | 269, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N021 strong . | 86,420 | 269, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S09-N022 section .ja-panel  |  | 19, 284.86, 352, 105.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S09-N023 button .ja-row ja-row-button cursor-interaction |  | 37, 302.86, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S09-N024 div .ja-row-main |  | 37, 314.86, 248.03, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N025 strong . | 待确认账目 | 37, 314.86, 248.03, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N026 small . | 尚未计入收支小计 | 37, 342.11, 248.03, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S09-N027 div .ja-row-end |  | 297.03, 324.48, 55.97, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N028 span .ja-tag ja-tag-warn | 3 笔 | 297.03, 324.48, 37.97, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S09-N029 svg .lucide lucide-chevron-right |  | 335, 324.48, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N030 section .ja-panel  |  | 19, 404.11, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S09-N031 div .ja-panel-title |  | 37, 422.11, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S09-N032 h2 . | 9 月 28 日 | 37, 422.11, 76.39, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N033 button .ja-row ja-row-button cursor-interaction |  | 37, 459.61, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S09-N034 div .ja-row-main |  | 37, 471.61, 238.66, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N035 strong . | 老李饭店 | 37, 471.61, 238.66, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N036 small . | 加油 · 订单账 | 37, 498.86, 238.66, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S09-N037 div .ja-row-end |  | 287.66, 482.11, 65.34, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N038 strong . | +3,000 | 287.66, 484.11, 47.34, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N039 svg .lucide lucide-chevron-right |  | 335, 482.11, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N040 button .ja-row ja-row-button cursor-interaction |  | 37, 529.86, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S09-N041 div .ja-row-main |  | 37, 541.86, 250.59, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N042 strong . | 车辆维护 | 37, 541.86, 250.59, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N043 small . | 报销 · 手工账 | 37, 569.11, 250.59, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S09-N044 div .ja-row-end |  | 299.59, 552.36, 53.41, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N045 strong .ja-expense | −280 | 299.59, 554.36, 35.41, 20 | 15px/600/23.25px | #896142 / rgba(0, 0, 0, 0) | 0px / 0px #896142 / 0px #896142 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N046 svg .lucide lucide-chevron-right |  | 335, 552.36, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N047 section .ja-panel  |  | 19, 631.11, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S09-N048 div .ja-panel-title |  | 37, 649.11, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S09-N049 h2 . | 9 月 27 日 | 37, 649.11, 76.06, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N050 button .ja-row ja-row-button cursor-interaction |  | 37, 686.61, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S09-N051 div .ja-row-main |  | 37, 698.61, 238.66, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N052 strong . | 阿陈面馆 | 37, 698.61, 238.66, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N053 small . | 欠款收回 | 37, 725.86, 238.66, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S09-N054 div .ja-row-end |  | 287.66, 709.11, 65.34, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N055 strong . | +1,200 | 287.66, 711.11, 47.34, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N056 svg .lucide lucide-chevron-right |  | 335, 709.11, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N057 button .ja-row ja-row-button cursor-interaction |  | 37, 756.86, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S09-N058 div .ja-row-main |  | 37, 768.86, 238.66, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N059 strong . | 新街食堂 | 37, 768.86, 238.66, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N060 small . | 加油 · 订单账 | 37, 796.11, 238.66, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S09-N061 div .ja-row-end |  | 287.66, 779.36, 65.34, 24.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N062 strong . | +2,400 | 287.66, 781.36, 47.34, 20 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N063 svg .lucide lucide-chevron-right |  | 335, 779.36, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N064 button .ja-btn cursor-interaction ja-btn-primary js-ledger-fab | ＋记一笔 | 273, 880.11, 100, 52 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 999px / 0px #FFFFFF / 0px #FFFFFF | 0px 20px 0px 20px / 0px 0px 0px 0px / 8px |
| S09-N065 nav .ja-bottom |  | 1, 948.11, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S09-N066 button .ja-nav cursor-interaction is-active |  | 11, 956.11, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S09-N067 svg .lucide lucide-book-open |  | 48, 957.11, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N068 span . | 账单 | 42, 979.11, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N069 button .ja-nav cursor-interaction  |  | 103, 956.11, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S09-N070 svg .lucide lucide-clipboard-list |  | 140, 960.61, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N071 span . | 订单 | 134, 982.61, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N072 button .ja-nav cursor-interaction  |  | 195, 956.11, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S09-N073 svg .lucide lucide-chart-no-axes-combined |  | 232, 960.61, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N074 span . | 统计 | 226, 982.61, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N075 button .ja-nav cursor-interaction  |  | 287, 956.11, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S09-N076 svg .lucide lucide-users-round |  | 324, 960.61, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N077 span . | 客户 | 318, 982.61, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S09-N078 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1022.36, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S10 UI-05 老板 / 订单

PDF 26 页原图、27 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/10-boss-orders.png；图 SHA256 5c114be898e9d76344d1e7e10ead21ac026be0fff5a24e3a0ead5e39aee5ae07。

状态：{"role":"boss","page":"orders","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
订单
磊城 · 老板
待接
1
已接
1
待确认
1
搜索门店或备注
订单列表
全部
待接
已接
待确认
已确认
老李饭店
待接单
500
升
今天上午
请从后门进入
详情
接单
海边餐馆
已接单
300
升
今天下午
到店前联系 · 示例员工
详情
完成
阿陈面馆
待确认
200
升
9 月 28 日 11:20
已完成，待核对 ·
欠 ¥240
详情
核对
新街食堂
已确认
400
升
9 月 27 日 16:00
账目已确认
详情
老李饭店
已确认
500
升
9 月 28 日 09:40
历史订单 · 账目已确认
详情
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S10-E01 | 搜索门店或备注 | input/text | 37, 331.5, 256, 48.8 | {"data-field":"search"} | {"value":"","placeholder":"输入关键词","disabled":false,"checked":null,"open":null} |
| S10-E02 | 搜索 | button/button | 301, 334.3, 52, 46 | {"data-action":"search","aria-label":"搜索"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E03 | 全部 | button/button | 37, 467.8, 56, 44 | {"data-pick":"order","data-value":"all","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E04 | 待接 | button/button | 100, 467.8, 56, 44 | {"data-pick":"order","data-value":"pending","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E05 | 已接 | button/button | 163, 467.8, 56, 44 | {"data-pick":"order","data-value":"accepted","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E06 | 待确认 | button/button | 226, 467.8, 71, 44 | {"data-pick":"order","data-value":"pendingConfirm","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E07 | 已确认 | button/button | 37, 518.8, 71, 44 | {"data-pick":"order","data-value":"confirmed","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E08 | 详情 | button/button | 199, 693.9, 73, 46 | {"data-go":"order-detail","data-order":"o1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E09 | 接单 | button/button | 277, 693.9, 64, 46 | {"data-action":"accept","data-order":"o1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E10 | 详情 | button/button | 199, 881.9, 73, 46 | {"data-go":"order-detail","data-order":"o2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E11 | 完成 | button/button | 277, 881.9, 64, 46 | {"data-go":"complete","data-order":"o2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E12 | 详情 | button/button | 199, 1069.9, 73, 46 | {"data-go":"order-detail","data-order":"o3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E13 | 核对 | button/button | 277, 1069.9, 64, 46 | {"data-go":"pending","data-order":"o3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E14 | 详情 | button/button | 268, 1258, 73, 44 | {"data-go":"order-detail","data-order":"o4"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E15 | 详情 | button/button | 268, 1444, 73, 44 | {"data-go":"order-detail","data-order":"o5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E16 | 账单 | button/button | 11, 1558, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E17 | 订单 | button/button | 103, 1558, 92, 54.3 | {"data-go":"orders","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E18 | 统计 | button/button | 195, 1558, 92, 54.3 | {"data-go":"stats"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S10-E19 | 客户 | button/button | 287, 1558, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S10-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1667.84 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S10-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S10-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S10-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S10-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S10-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S10-N008 h1 . | 订单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N009 p .ja-hero-sub | 磊城 · 老板 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S10-N010 main .ja-body |  | 1, 188.83, 388, 1361.17 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S10-N011 div .ja-kpis |  | 19, 188.83, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S10-N012 div .ja-kpi |  | 19, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S10-N013 span . | 待接 | 29, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N014 strong . | 1 | 29, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S10-N015 div .ja-kpi |  | 139, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S10-N016 span . | 已接 | 149, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N017 strong . | 1 | 149, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S10-N018 div .ja-kpi |  | 259, 188.83, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S10-N019 span . | 待确认 | 269, 202.83, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N020 strong . | 1 | 269, 227.42, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S10-N021 section .ja-panel  |  | 19, 284.86, 352, 113.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S10-N022 div .ja-filter |  | 37, 302.86, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S10-N023 label .ja-field |  | 37, 302.86, 256, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S10-N024 span . | 搜索门店或备注 | 37, 302.86, 256, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N025 input . |  | 37, 331.55, 256, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S10-N026 button .ja-btn cursor-interaction  |  | 301, 334.34, 52, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S10-N027 svg .lucide lucide-search |  | 318, 348.34, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N028 section .ja-panel  |  | 19, 412.34, 352, 1117.66 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S10-N029 div .ja-panel-title |  | 37, 430.34, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S10-N030 h2 . | 订单列表 | 37, 430.34, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N031 div .ja-switches |  | 37, 467.84, 316, 95 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S10-N032 button .ja-choice cursor-interaction | 全部 | 37, 467.84, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S10-N033 button .ja-choice cursor-interaction | 待接 | 100, 467.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S10-N034 button .ja-choice cursor-interaction | 已接 | 163, 467.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S10-N035 button .ja-choice cursor-interaction | 待确认 | 226, 467.84, 71, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S10-N036 button .ja-choice cursor-interaction | 已确认 | 37, 518.84, 71, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S10-N037 div .js-order-line |  | 37, 576.84, 316, 178.03 | 15px/400/23.25px | #203129 / #FFF1D9 | 0px / 4px #936321 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S10-N038 div .js-head-row |  | 53, 590.84, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S10-N039 h3 . | 老李饭店 | 53, 590.84, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N040 span .ja-tag ja-tag-warn | 待接单 | 289, 591.02, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S10-N041 div .js-head-row |  | 53, 626.19, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S10-N042 span .js-order-amount | 500 | 53, 626.19, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N043 small . | 升 | 91.98, 638.19, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S10-N044 span .js-brief | 今天上午 | 289, 632.39, 52, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N045 p . | 请从后门进入 | 53, 665.73, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S10-N046 div .ja-actions |  | 53, 693.88, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S10-N047 button .js-inline-action cursor-interaction | 详情 | 199, 693.88, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S10-N048 svg .lucide lucide-chevron-right |  | 244, 707.88, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N049 button .ja-btn cursor-interaction ja-btn-primary | 接单 | 277, 693.88, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S10-N050 div .js-order-line |  | 37, 764.88, 316, 178.03 | 15px/400/23.25px | #203129 / #E9F1F5 | 0px / 4px #426B80 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S10-N051 div .js-head-row |  | 53, 778.88, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S10-N052 h3 . | 海边餐馆 | 53, 778.88, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N053 span .ja-tag ja-tag-blue | 已接单 | 289, 779.05, 52, 26 | 12px/500/18px | #426B80 / #E9F1F5 | 7px / 0px #426B80 / 0px #426B80 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S10-N054 div .js-head-row |  | 53, 814.22, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S10-N055 span .js-order-amount | 300 | 53, 814.22, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N056 small . | 升 | 91.98, 826.22, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S10-N057 span .js-brief | 今天下午 | 289, 820.42, 52, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N058 p . | 到店前联系 · 示例员工 | 53, 853.77, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S10-N059 div .ja-actions |  | 53, 881.91, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S10-N060 button .js-inline-action cursor-interaction | 详情 | 199, 881.91, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S10-N061 svg .lucide lucide-chevron-right |  | 244, 895.91, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N062 button .ja-btn cursor-interaction ja-btn-primary | 完成 | 277, 881.91, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S10-N063 div .js-order-line |  | 37, 952.91, 316, 178.03 | 15px/400/23.25px | #203129 / #FFF1D9 | 0px / 4px #936321 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S10-N064 div .js-head-row |  | 53, 966.91, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S10-N065 h3 . | 阿陈面馆 | 53, 966.91, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N066 span .ja-tag ja-tag-warn | 待确认 | 289, 967.08, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S10-N067 div .js-head-row |  | 53, 1002.25, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S10-N068 span .js-order-amount | 200 | 53, 1002.25, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N069 small . | 升 | 91.98, 1014.25, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S10-N070 span .js-brief | 9 月 28 日 11:20 | 248.88, 1008.45, 92.13, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N071 p . | 已完成，待核对 · | 53, 1041.8, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S10-N072 span .ja-red | 欠 ¥240 | 153.95, 1042.8, 44.59, 17 | 13px/400/20.15px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N073 div .ja-actions |  | 53, 1069.94, 288, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S10-N074 button .js-inline-action cursor-interaction | 详情 | 199, 1069.94, 73, 46 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S10-N075 svg .lucide lucide-chevron-right |  | 244, 1083.94, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N076 button .ja-btn cursor-interaction ja-btn-primary | 核对 | 277, 1069.94, 64, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S10-N077 div .js-order-line |  | 37, 1140.94, 316, 176.03 | 15px/400/23.25px | #203129 / #F1F5F2 | 0px / 4px #2D6A55 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S10-N078 div .js-head-row |  | 53, 1154.94, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S10-N079 h3 . | 新街食堂 | 53, 1154.94, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N080 span .ja-tag  | 已确认 | 289, 1155.11, 52, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S10-N081 div .js-head-row |  | 53, 1190.28, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S10-N082 span .js-order-amount | 400 | 53, 1190.28, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N083 small . | 升 | 91.98, 1202.28, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S10-N084 span .js-brief | 9 月 27 日 16:00 | 248.88, 1196.48, 92.13, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N085 p . | 账目已确认 | 53, 1229.83, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S10-N086 div .ja-actions |  | 53, 1257.97, 288, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S10-N087 button .js-inline-action cursor-interaction | 详情 | 268, 1257.97, 73, 44 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S10-N088 svg .lucide lucide-chevron-right |  | 313, 1270.97, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N089 div .js-order-line |  | 37, 1326.97, 316, 175.03 | 15px/400/23.25px | #203129 / #F1F5F2 | 0px / 4px #2D6A55 / 0px #203129 | 14px 12px 14px 12px / 0px 0px 10px 0px / normal |
| S10-N090 div .js-head-row |  | 53, 1340.97, 288, 26.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 12px |
| S10-N091 h3 . | 老李饭店 | 53, 1340.97, 68, 26.34 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N092 span .ja-tag  | 已确认 | 289, 1341.14, 52, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S10-N093 div .js-head-row |  | 53, 1376.31, 288, 32.55 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 9px 0px 0px 0px / 12px |
| S10-N094 span .js-order-amount | 500 | 53, 1376.31, 50.98, 32.55 | 21px/500/32.55px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N095 small . | 升 | 91.98, 1388.31, 12, 16 | 12px/500/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S10-N096 span .js-brief | 9 月 28 日 09:40 | 248.88, 1382.52, 92.13, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N097 p . | 历史订单 · 账目已确认 | 53, 1415.86, 288, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S10-N098 div .ja-actions |  | 53, 1444, 288, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 5px |
| S10-N099 button .js-inline-action cursor-interaction | 详情 | 268, 1444, 73, 44 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S10-N100 svg .lucide lucide-chevron-right |  | 313, 1457, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N101 nav .ja-bottom |  | 1, 1550, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S10-N102 button .ja-nav cursor-interaction  |  | 11, 1558, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S10-N103 svg .lucide lucide-book-open |  | 48, 1562.5, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N104 span . | 账单 | 42, 1584.5, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N105 button .ja-nav cursor-interaction is-active |  | 103, 1558, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S10-N106 svg .lucide lucide-clipboard-list |  | 140, 1559, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N107 span . | 订单 | 134, 1581, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N108 button .ja-nav cursor-interaction  |  | 195, 1558, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S10-N109 svg .lucide lucide-chart-no-axes-combined |  | 232, 1562.5, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N110 span . | 统计 | 226, 1584.5, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N111 button .ja-nav cursor-interaction  |  | 287, 1558, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S10-N112 svg .lucide lucide-users-round |  | 324, 1562.5, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N113 span . | 客户 | 318, 1584.5, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S10-N114 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1624.25, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S11 UI-08 老板 / 统计

PDF 28 页原图、29 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/11-boss-stats.png；图 SHA256 d8b72a8be4e08c47861895a2de4256e184b32c733e64ac381af2672ef5bb7768。

状态：{"role":"boss","page":"stats","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
经营统计
已确认收支结余
¥86,420
2026 年 9 月 · 磊城
收入
128,600
支出
42,180
待确认
3 笔
金额统计
客户统计
收支趋势
4—9 月 · 单位：万元
收入 / 支出
14
7
0
4月
5月
6月
7月
8月
9月
收入
支出
收入构成
71%
加油
加油收入
¥91,306
欠款收回
¥37,294
统计口径
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S11-E01 | 金额统计 | button/button | 41, 392.2, 152, 44 | {"data-pick":"stats","data-value":"money","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S11-E02 | 客户统计 | button/button | 197, 392.2, 152, 44 | {"data-pick":"stats","data-value":"customers","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S11-E03 | 统计口径 | summary/ | 37, 952.9, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S11-E04 | 账单 | button/button | 11, 1032.9, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S11-E05 | 订单 | button/button | 103, 1032.9, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S11-E06 | 统计 | button/button | 195, 1032.9, 92, 54.3 | {"data-go":"stats","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S11-E07 | 客户 | button/button | 287, 1032.9, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S11-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1142.78 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S11-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S11-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S11-N005 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S11-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S11-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S11-N008 h1 . | 经营统计 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N009 span .ja-eyebrow | 已确认收支结余 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S11-N010 div .ja-hero-value | ¥86,420 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S11-N011 p .ja-hero-sub | 2026 年 9 月 · 磊城 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S11-N012 main .ja-body |  | 1, 280.17, 388, 744.77 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S11-N013 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S11-N014 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S11-N015 span . | 收入 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N016 strong . | 128,600 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S11-N017 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S11-N018 span . | 支出 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N019 strong . | 42,180 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S11-N020 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S11-N021 span . | 待确认 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N022 strong . | 3 笔 | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S11-N023 section .ja-panel js-slim-panel |  | 19, 376.2, 352, 76 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |
| S11-N024 div .js-mode |  | 37, 388.2, 316, 52 | 15px/400/23.25px | #203129 / #DFEBE4 | 12px / 0px #203129 / 0px #203129 | 4px 4px 4px 4px / 0px 0px 0px 0px / 4px |
| S11-N025 button .cursor-interaction | 金额统计 | 41, 392.2, 152, 44 | 15px/500/23.25px | #FFFFFF / #2D6A55 | 9px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S11-N026 button .cursor-interaction | 客户统计 | 197, 392.2, 152, 44 | 15px/500/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 9px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S11-N027 section .ja-panel  |  | 19, 466.2, 352, 287.23 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S11-N028 div .ja-panel-title |  | 37, 484.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S11-N029 h2 . | 收支趋势 | 37, 484.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N030 div .js-trend-readout |  | 37, 521.7, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 6px 0px / 10px |
| S11-N031 span . | 4—9 月 · 单位：万元 | 37, 521.7, 118.53, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N032 span . | 收入 / 支出 | 288.81, 521.7, 64.19, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N033 div .js-chart-grid |  | 37, 558.84, 316, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 17px 0px 0px 0px / 8px |
| S11-N034 div .js-chart-axis |  | 37, 558.84, 30, 140 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 24px 0px / 0px 0px 0px 0px / normal |
| S11-N035 span . | 14 | 37, 558.84, 30, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N036 span . | 7 | 37, 607.55, 30, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N037 span . | 0 | 37, 656.25, 30, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N038 div .js-bar-chart |  | 75, 558.84, 278, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 9px |
| S11-N039 div .js-bar-month |  | 75, 558.84, 38.83, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N040 div .js-bar-pair |  | 75, 558.84, 38.83, 116 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 3px |
| S11-N041 span . |  | 82.91, 622.66, 10, 52.19 | 15px/400/23.25px | #203129 / #2D6A55 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N042 span . |  | 95.91, 651.66, 10, 23.19 | 15px/400/23.25px | #203129 / #896142 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N043 small . | 4月 | 85.17, 674.84, 18.47, 24 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 5px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N044 div .js-bar-month |  | 122.83, 558.84, 38.83, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N045 div .js-bar-pair |  | 122.83, 558.84, 38.83, 116 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 3px |
| S11-N046 span . |  | 130.73, 604.42, 10, 70.42 | 15px/400/23.25px | #203129 / #2D6A55 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N047 span . |  | 143.73, 648.34, 10, 26.5 | 15px/400/23.25px | #203129 / #896142 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N048 small . | 5月 | 133, 674.84, 18.47, 24 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 5px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N049 div .js-bar-month |  | 170.66, 558.84, 38.83, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N050 div .js-bar-pair |  | 170.66, 558.84, 38.83, 116 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 3px |
| S11-N051 span . |  | 178.56, 608.56, 10, 66.28 | 15px/400/23.25px | #203129 / #2D6A55 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N052 span . |  | 191.56, 650, 10, 24.84 | 15px/400/23.25px | #203129 / #896142 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N053 small . | 6月 | 180.83, 674.84, 18.47, 24 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 5px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N054 div .js-bar-month |  | 218.48, 558.84, 38.84, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N055 div .js-bar-pair |  | 218.48, 558.84, 38.84, 116 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 3px |
| S11-N056 span . |  | 226.41, 590.34, 10, 84.5 | 15px/400/23.25px | #203129 / #2D6A55 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N057 span . |  | 239.41, 645.02, 10, 29.83 | 15px/400/23.25px | #203129 / #896142 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N058 small . | 7月 | 228.67, 674.84, 18.47, 24 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 5px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N059 div .js-bar-month |  | 266.33, 558.84, 38.83, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N060 div .js-bar-pair |  | 266.33, 558.84, 38.83, 116 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 3px |
| S11-N061 span . |  | 274.23, 576.25, 10, 98.59 | 15px/400/23.25px | #203129 / #2D6A55 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N062 span . |  | 287.23, 642.53, 10, 32.31 | 15px/400/23.25px | #203129 / #896142 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N063 small . | 8月 | 276.5, 674.84, 18.47, 24 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 5px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N064 div .js-bar-month |  | 314.16, 558.84, 38.83, 140 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N065 div .js-bar-pair |  | 314.16, 558.84, 38.83, 116 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 3px |
| S11-N066 span . |  | 322.06, 568.3, 10, 106.55 | 15px/400/23.25px | #203129 / #2D6A55 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N067 span . |  | 335.06, 639.91, 10, 34.94 | 15px/400/23.25px | #203129 / #896142 | 3px 3px 0px 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N068 small . | 9月 | 324.33, 674.84, 18.47, 24 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 5px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N069 div .ja-legend |  | 37, 707.84, 316, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 9px 0px 9px 0px / 14px |
| S11-N070 span . | 收入 | 37, 707.84, 38, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / 6px |
| S11-N071 i .ja-dot |  | 37, 713.14, 8, 8 | 12px/400/18.6px | #5D7066 / #2D6A55 | 3px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N072 span . | 支出 | 89, 707.84, 38, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / 6px |
| S11-N073 i .ja-dot ja-dot-expense |  | 89, 713.14, 8, 8 | 12px/400/18.6px | #5D7066 / #896142 | 3px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N074 section .ja-panel  |  | 19, 767.44, 352, 171.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S11-N075 div .ja-panel-title |  | 37, 785.44, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S11-N076 h2 . | 收入构成 | 37, 785.44, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N077 div .ja-composition |  | 37, 822.94, 316, 98 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 17px |
| S11-N078 div .ja-ring |  | 37, 822.94, 98, 98 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 50% / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N079 div . | 71% | 51, 836.94, 70, 70 | 22px/400/34.1px | #203129 / #FFFFFF | 50% / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N080 small . | 加油 | 65.13, 879.98, 41.73, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N081 div . |  | 154, 824.19, 199, 95.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N082 div .ja-row  |  | 154, 824.19, 199, 48.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S11-N083 div .ja-row-main |  | 154, 836.19, 135.22, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N084 strong . | 加油收入 | 154, 836.19, 135.22, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N085 div .ja-row-end | ¥91,306 | 301.22, 836.19, 51.78, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N086 div .ja-row  |  | 154, 872.44, 199, 47.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S11-N087 div .ja-row-main |  | 154, 884.44, 135.22, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N088 strong . | 欠款收回 | 154, 884.44, 135.22, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N089 div .ja-row-end | ¥37,294 | 301.22, 884.44, 51.78, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N090 details .ja-panel |  | 19, 952.94, 352, 52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S11-N091 summary .cursor-interaction | 统计口径 | 37, 952.94, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S11-N092 nav .ja-bottom |  | 1, 1024.94, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S11-N093 button .ja-nav cursor-interaction  |  | 11, 1032.94, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S11-N094 svg .lucide lucide-book-open |  | 48, 1037.44, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N095 span . | 账单 | 42, 1059.44, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N096 button .ja-nav cursor-interaction  |  | 103, 1032.94, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S11-N097 svg .lucide lucide-clipboard-list |  | 140, 1037.44, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N098 span . | 订单 | 134, 1059.44, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N099 button .ja-nav cursor-interaction is-active |  | 195, 1032.94, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S11-N100 svg .lucide lucide-chart-no-axes-combined |  | 232, 1033.94, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N101 span . | 统计 | 226, 1055.94, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N102 button .ja-nav cursor-interaction  |  | 287, 1032.94, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S11-N103 svg .lucide lucide-users-round |  | 324, 1037.44, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N104 span . | 客户 | 318, 1059.44, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S11-N105 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1099.19, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

图形描述：近六个月收支趋势，9月收入12.86万元、支出4.218万元，示例数据；加油收入71%，欠款收回29%。

## S12 UI-09 老板 / 客户

PDF 30 页原图、31 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/12-boss-clients.png；图 SHA256 e6e22d224b84020feb65c5bea962d379bf70a090444ca6bed4c2b1f72cfa9bc3。

状态：{"role":"boss","page":"clients","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
客户
磊城 · 客户资料与经营关系
搜索客户或门店
管理入口
归属申请
等待本代理接受
2 条
代理码与二维码
只读展示
客户列表
全部
有欠款
新客户
老李饭店
示例门店 · 城厢区
欠 ¥240
海边餐馆
示例门店 · 荔城区
正常
阿陈面馆
示例门店 · 城厢区
欠 ¥1,200
新街食堂
示例门店 · 涵江区
正常
金榕餐馆
示例门店 · 荔城区
欠 ¥3,254
桥头小馆
示例门店 · 城厢区
正常
一碗面馆
示例门店 · 荔城区
正常
南街小吃
示例门店 · 涵江区
正常
示例列表 8 位；其余客户未展开。
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S12-E01 | 搜索客户或门店 | input/text | 37, 235.5, 256, 48.8 | {"data-field":"search"} | {"value":"","placeholder":"输入关键词","disabled":false,"checked":null,"open":null} |
| S12-E02 | 搜索 | button/button | 301, 238.3, 52, 46 | {"data-action":"search","aria-label":"搜索"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E03 | 归属申请 等待本代理接受 2 条 | button/button | 37, 371.8, 316, 70.3 | {"data-go":"transfer"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E04 | 代理码与二维码 只读展示 | button/button | 37, 442.1, 316, 69.3 | {"data-go":"agent-code"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E05 | 全部 | button/button | 37, 598.8, 56, 44 | {"data-pick":"client","data-value":"all","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E06 | 有欠款 | button/button | 100, 598.8, 71, 44 | {"data-pick":"client","data-value":"debt","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E07 | 新客户 | button/button | 178, 598.8, 71, 44 | {"data-pick":"client","data-value":"new","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E08 | 老李饭店 示例门店 · 城厢区 欠 ¥240 | button/button | 37, 656.8, 316, 70.3 | {"data-go":"client-detail","data-client":"c1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E09 | 海边餐馆 示例门店 · 荔城区 正常 | button/button | 37, 727.1, 316, 70.3 | {"data-go":"client-detail","data-client":"c2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E10 | 阿陈面馆 示例门店 · 城厢区 欠 ¥1,200 | button/button | 37, 797.3, 316, 70.3 | {"data-go":"client-detail","data-client":"c3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E11 | 新街食堂 示例门店 · 涵江区 正常 | button/button | 37, 867.6, 316, 70.3 | {"data-go":"client-detail","data-client":"c4"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E12 | 金榕餐馆 示例门店 · 荔城区 欠 ¥3,254 | button/button | 37, 937.8, 316, 70.3 | {"data-go":"client-detail","data-client":"c5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E13 | 桥头小馆 示例门店 · 城厢区 正常 | button/button | 37, 1008.1, 316, 70.3 | {"data-go":"client-detail","data-client":"c6"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E14 | 一碗面馆 示例门店 · 荔城区 正常 | button/button | 37, 1078.3, 316, 70.3 | {"data-go":"client-detail","data-client":"c7"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E15 | 南街小吃 示例门店 · 涵江区 正常 | button/button | 37, 1148.6, 316, 70.3 | {"data-go":"client-detail","data-client":"c8"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E16 | 账单 | button/button | 11, 1295, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E17 | 订单 | button/button | 103, 1295, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E18 | 统计 | button/button | 195, 1295, 92, 54.3 | {"data-go":"stats"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S12-E19 | 客户 | button/button | 287, 1295, 92, 54.3 | {"data-go":"clients","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S12-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1404.8 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S12-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S12-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S12-N005 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S12-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S12-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S12-N008 h1 . | 客户 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N009 p .ja-hero-sub | 磊城 · 客户资料与经营关系 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S12-N010 main .ja-body |  | 1, 188.83, 388, 1098.13 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S12-N011 section .ja-panel  |  | 19, 188.83, 352, 113.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S12-N012 div .ja-filter |  | 37, 206.83, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S12-N013 label .ja-field |  | 37, 206.83, 256, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S12-N014 span . | 搜索客户或门店 | 37, 206.83, 256, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N015 input . |  | 37, 235.52, 256, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S12-N016 button .ja-btn cursor-interaction  |  | 301, 238.31, 52, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S12-N017 svg .lucide lucide-search |  | 318, 252.31, 18, 18 | 15px/400/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N018 section .ja-panel  |  | 19, 316.31, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S12-N019 div .ja-panel-title |  | 37, 334.31, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S12-N020 h2 . | 管理入口 | 37, 334.31, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N021 button .ja-row ja-row-button cursor-interaction |  | 37, 371.81, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N022 div .ja-row-main |  | 37, 383.81, 248.03, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N023 strong . | 归属申请 | 37, 383.81, 248.03, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N024 small . | 等待本代理接受 | 37, 411.06, 248.03, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N025 div .ja-row-end |  | 297.03, 393.44, 55.97, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N026 span .ja-tag ja-tag-warn | 2 条 | 297.03, 393.44, 37.97, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N027 svg .lucide lucide-chevron-right |  | 335, 393.44, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N028 button .ja-row ja-row-button cursor-interaction |  | 37, 442.06, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N029 div .ja-row-main |  | 37, 454.06, 286, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N030 strong . | 代理码与二维码 | 37, 454.06, 286, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N031 small . | 只读展示 | 37, 481.31, 286, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N032 div .ja-row-end |  | 335, 467.69, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N033 svg .lucide lucide-chevron-right |  | 335, 467.69, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N034 section .ja-panel  |  | 19, 543.31, 352, 723.64 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S12-N035 div .ja-panel-title |  | 37, 561.31, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S12-N036 h2 . | 客户列表 | 37, 561.31, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N037 div .ja-switches |  | 37, 598.81, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S12-N038 button .ja-choice cursor-interaction | 全部 | 37, 598.81, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S12-N039 button .ja-choice cursor-interaction | 有欠款 | 100, 598.81, 71, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S12-N040 button .ja-choice cursor-interaction | 新客户 | 178, 598.81, 71, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S12-N041 button .ja-row ja-row-button cursor-interaction |  | 37, 656.81, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N042 div .ja-row-main |  | 37, 668.81, 228.05, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N043 strong . | 老李饭店 | 37, 668.81, 228.05, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N044 small . | 示例门店 · 城厢区 | 37, 696.06, 228.05, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N045 div .ja-row-end |  | 277.05, 678.44, 75.95, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N046 span .ja-tag ja-tag-red | 欠 ¥240 | 277.05, 678.44, 57.95, 26 | 12px/500/18px | #C5221F / #FCEBEA | 7px / 0px #C5221F / 0px #C5221F | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N047 svg .lucide lucide-chevron-right |  | 335, 678.44, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N048 button .ja-row ja-row-button cursor-interaction |  | 37, 727.06, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N049 div .ja-row-main |  | 37, 739.06, 246, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N050 strong . | 海边餐馆 | 37, 739.06, 246, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N051 small . | 示例门店 · 荔城区 | 37, 766.31, 246, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N052 div .ja-row-end |  | 295, 748.69, 58, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N053 span .ja-tag  | 正常 | 295, 748.69, 40, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N054 svg .lucide lucide-chevron-right |  | 335, 748.69, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N055 button .ja-row ja-row-button cursor-interaction |  | 37, 797.31, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N056 div .ja-row-main |  | 37, 809.31, 218.48, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N057 strong . | 阿陈面馆 | 37, 809.31, 218.48, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N058 small . | 示例门店 · 城厢区 | 37, 836.56, 218.48, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N059 div .ja-row-end |  | 267.48, 818.94, 85.52, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N060 span .ja-tag ja-tag-red | 欠 ¥1,200 | 267.48, 818.94, 67.52, 26 | 12px/500/18px | #C5221F / #FCEBEA | 7px / 0px #C5221F / 0px #C5221F | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N061 svg .lucide lucide-chevron-right |  | 335, 818.94, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N062 button .ja-row ja-row-button cursor-interaction |  | 37, 867.56, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N063 div .ja-row-main |  | 37, 879.56, 246, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N064 strong . | 新街食堂 | 37, 879.56, 246, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N065 small . | 示例门店 · 涵江区 | 37, 906.81, 246, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N066 div .ja-row-end |  | 295, 889.19, 58, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N067 span .ja-tag  | 正常 | 295, 889.19, 40, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N068 svg .lucide lucide-chevron-right |  | 335, 889.19, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N069 button .ja-row ja-row-button cursor-interaction |  | 37, 937.81, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N070 div .ja-row-main |  | 37, 949.81, 218.48, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N071 strong . | 金榕餐馆 | 37, 949.81, 218.48, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N072 small . | 示例门店 · 荔城区 | 37, 977.06, 218.48, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N073 div .ja-row-end |  | 267.48, 959.44, 85.52, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N074 span .ja-tag ja-tag-red | 欠 ¥3,254 | 267.48, 959.44, 67.52, 26 | 12px/500/18px | #C5221F / #FCEBEA | 7px / 0px #C5221F / 0px #C5221F | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N075 svg .lucide lucide-chevron-right |  | 335, 959.44, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N076 button .ja-row ja-row-button cursor-interaction |  | 37, 1008.06, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N077 div .ja-row-main |  | 37, 1020.06, 246, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N078 strong . | 桥头小馆 | 37, 1020.06, 246, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N079 small . | 示例门店 · 城厢区 | 37, 1047.31, 246, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N080 div .ja-row-end |  | 295, 1029.69, 58, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N081 span .ja-tag  | 正常 | 295, 1029.69, 40, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N082 svg .lucide lucide-chevron-right |  | 335, 1029.69, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N083 button .ja-row ja-row-button cursor-interaction |  | 37, 1078.31, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N084 div .ja-row-main |  | 37, 1090.31, 246, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N085 strong . | 一碗面馆 | 37, 1090.31, 246, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N086 small . | 示例门店 · 荔城区 | 37, 1117.56, 246, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N087 div .ja-row-end |  | 295, 1099.94, 58, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N088 span .ja-tag  | 正常 | 295, 1099.94, 40, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N089 svg .lucide lucide-chevron-right |  | 335, 1099.94, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N090 button .ja-row ja-row-button cursor-interaction |  | 37, 1148.56, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S12-N091 div .ja-row-main |  | 37, 1160.56, 246, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N092 strong . | 南街小吃 | 37, 1160.56, 246, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N093 small . | 示例门店 · 涵江区 | 37, 1187.81, 246, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S12-N094 div .ja-row-end |  | 295, 1170.19, 58, 26 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N095 span .ja-tag  | 正常 | 295, 1170.19, 40, 26 | 12px/500/18px | #2D6A55 / #DFEBE4 | 7px / 0px #2D6A55 / 0px #2D6A55 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S12-N096 svg .lucide lucide-chevron-right |  | 335, 1170.19, 18, 18 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N097 p .ja-note | 示例列表 8 位；其余客户未展开。 | 37, 1228.81, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S12-N098 nav .ja-bottom |  | 1, 1286.95, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S12-N099 button .ja-nav cursor-interaction  |  | 11, 1294.95, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S12-N100 svg .lucide lucide-book-open |  | 48, 1299.45, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N101 span . | 账单 | 42, 1321.45, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N102 button .ja-nav cursor-interaction  |  | 103, 1294.95, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S12-N103 svg .lucide lucide-clipboard-list |  | 140, 1299.45, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N104 span . | 订单 | 134, 1321.45, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N105 button .ja-nav cursor-interaction  |  | 195, 1294.95, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S12-N106 svg .lucide lucide-chart-no-axes-combined |  | 232, 1299.45, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N107 span . | 统计 | 226, 1321.45, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N108 button .ja-nav cursor-interaction is-active |  | 287, 1294.95, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S12-N109 svg .lucide lucide-users-round |  | 324, 1295.95, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N110 span . | 客户 | 318, 1317.95, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S12-N111 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1361.2, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S13 UI-10 用户 / 进入

PDF 32 页原图、33 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/13-user-enter.png；图 SHA256 f4a793ceeaa28518b2cfd7f5b50cfe0f50927f016d0e31e182395119f7739842。

状态：{"role":"user","page":"enter","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
进入
··· | ◉
用油服务
磊记
服务与记录，清楚有序
磊记 · 磊城
以微信身份进入，按已有权限显示页面。
微信身份进入
这里不让用户自行选择管理身份。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S13-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S13-E02 | 微信身份进入 | button/button | 37, 361.5, 316, 54 | {"data-go":"register"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S13-N001 article .ja-phone ja-layer ja-customer |  | 0, 0, 390, 690 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S13-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S13-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S13-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S13-N005 span .ja-chrome-label | 进入 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S13-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S13-N007 header .ja-hero |  | 1, 55, 388, 153.38 | 17px/400/26.35px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S13-N008 span .ja-eyebrow | 用油服务 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S13-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 17px/400/26.35px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S13-N010 h1 . | 磊记 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S13-N011 p .ja-hero-sub | 服务与记录，清楚有序 | 19, 152.69, 352, 21.69 | 14px/400/21.7px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S13-N012 main .ja-body |  | 1, 190.38, 388, 340 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S13-N013 section .ja-panel  |  | 19, 190.38, 352, 136.06 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S13-N014 span .ja-chrome-label js-brand-light | 磊记 · 磊城 | 37, 209.38, 62.3, 17 | 13px/500/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S13-N015 p .ja-note | 以微信身份进入，按已有权限显示页面。 | 37, 238.52, 316, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S13-N016 section .ja-panel  |  | 19, 340.44, 352, 169.94 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S13-N017 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 微信身份进入 | 37, 358.44, 316, 54 | 18px/400/27.9px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S13-N018 p .ja-note | 这里不让用户自行选择管理身份。 | 37, 422.44, 316, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S13-N019 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 530.38, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S14 UI-11 用户 / 完善资料

PDF 34 页原图、35 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/14-user-register.png；图 SHA256 42440219c10cec1fd34303bd6c24a027e8dc8ed5f51f002aa0ff5f43a43cbd5d。

状态：{"role":"user","page":"register","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完善资料
··· | ◉
用油服务
完善资料
只登记服务需要的信息
基本资料
门店 / 姓名
手机号
选填
门店地址
选填
容器容量
选填
服务归属
磊城代理
默认代理
默认
有代理码，确认绑定
完成登记
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S14-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S14-E02 | 门店 / 姓名 | input/text | 37, 279.2, 316, 52 | {"data-field":"name"} | {"value":"","placeholder":"例如：老李饭店","disabled":false,"checked":null,"open":null} |
| S14-E03 | 手机号 选填 | input/tel | 37, 380.6, 316, 52 | {"data-field":"phone"} | {"value":"","placeholder":"11 位手机号","disabled":false,"checked":null,"open":null} |
| S14-E04 | 门店地址 选填 | input/text | 37, 481.9, 316, 52 | {"data-field":"address"} | {"value":"","placeholder":"选填","disabled":false,"checked":null,"open":null} |
| S14-E05 | 容器容量 选填 | input/number | 37, 583.3, 316, 52 | {"data-field":"capacity"} | {"value":"","placeholder":"单位：升","disabled":false,"checked":null,"open":null} |
| S14-E06 | 有代理码，确认绑定 | button/button | 37, 800.6, 316, 54 | {"data-go":"agent-bind"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S14-E07 | 完成登记 | button/button | 37, 904.6, 316, 54 | {"data-action":"register-save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S14-N001 article .ja-phone ja-layer ja-customer |  | 0, 0, 390, 1040.23 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S14-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S14-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S14-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N005 span .ja-chrome-label | 完善资料 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S14-N007 header .ja-hero |  | 1, 55, 388, 153.38 | 17px/400/26.35px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S14-N008 span .ja-eyebrow | 用油服务 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S14-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 17px/400/26.35px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S14-N010 h1 . | 完善资料 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N011 p .ja-hero-sub | 只登记服务需要的信息 | 19, 152.69, 352, 21.69 | 14px/400/21.7px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S14-N012 main .ja-body |  | 1, 190.38, 388, 806.27 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S14-N013 section .ja-panel  |  | 19, 190.38, 352, 462.88 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S14-N014 div .ja-panel-title |  | 37, 208.38, 316, 25.5 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S14-N015 h2 . | 基本资料 | 37, 208.38, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N016 label .ja-field |  | 37, 245.88, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S14-N017 span . | 门店 / 姓名 | 37, 245.88, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N018 input . |  | 37, 279.22, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S14-N019 label .ja-field |  | 37, 347.22, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S14-N020 span . | 手机号 | 37, 347.22, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N021 em . | 选填 | 92.69, 354.22, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N022 input . |  | 37, 380.56, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S14-N023 label .ja-field |  | 37, 448.56, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S14-N024 span . | 门店地址 | 37, 448.56, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N025 em . | 选填 | 109.69, 455.56, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N026 input . |  | 37, 481.91, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S14-N027 label .ja-field |  | 37, 549.91, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S14-N028 span . | 容器容量 | 37, 549.91, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N029 em . | 选填 | 109.69, 556.91, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N030 input . |  | 37, 583.25, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S14-N031 section .ja-panel  |  | 19, 667.25, 352, 205.39 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S14-N032 div .ja-panel-title |  | 37, 685.25, 316, 25.5 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S14-N033 h2 . | 服务归属 | 37, 685.25, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N034 div .ja-row  |  | 37, 722.75, 316, 77.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S14-N035 div .ja-row-main |  | 37, 734.75, 270, 52.89 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N036 strong . | 磊城代理 | 37, 734.75, 270, 27.89 | 18px/600/27.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N037 small . | 默认代理 | 37, 766.64, 270, 21 | 14px/400/21px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S14-N038 div .ja-row-end | 默认 | 319, 748.02, 34, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S14-N039 button .ja-btn cursor-interaction ja-wide | 有代理码，确认绑定 | 37, 800.64, 316, 54 | 18px/400/27.9px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S14-N040 section .ja-panel  |  | 19, 886.64, 352, 90 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S14-N041 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 完成登记 | 37, 904.64, 316, 54 | 18px/400/27.9px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S14-N042 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 996.64, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S15 UI-12 用户 / 申报详情

PDF 36 页原图、37 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/15-user-request-detail.png；图 SHA256 1959f5e689bc20c1dbe77a98a66032da028454ba6decff8307a9d5d165570373。

状态：{"role":"user","page":"request-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
申报详情
··· | ◉
用油服务
申报详情
当前申报 · 老李饭店
已接单
申请油量
500 升
预约时间
今天上午
备注
请从后门进入
服务代理
磊城
处理进度
已接单
示例状态
申报已提交
只展示自己的申报
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S15-E01 | 返回 | button/button | 7, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S15-N001 article .ja-phone ja-order ja-customer |  | 0, 0, 390, 737.33 | 17px/400/26.35px | #203129 / #FFFFFF | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S15-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 16px 4px 16px / 0px 0px 0px 0px / 8px |
| S15-N003 button .ja-back cursor-interaction |  | 7, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S15-N004 svg .lucide lucide-chevron-left |  | 18, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N005 span .ja-chrome-label | 申报详情 | 55, 17.92, 227, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N006 span .ja-capsule | ··· \| ◉ | 290, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S15-N007 header .ja-hero |  | 1, 55, 388, 124.17 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 20px 16px 17px 16px / 0px 0px 0px 0px / normal |
| S15-N008 span .ja-eyebrow | 用油服务 | 17, 75, 356, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S15-N009 h1 . | 申报详情 | 17, 101.59, 356, 29.89 | 23px/600/29.9px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N010 p .ja-hero-sub | 当前申报 · 老李饭店 | 17, 139.48, 356, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S15-N011 main .ja-body |  | 1, 179.17, 388, 514.56 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 16px 20px 16px / 0px 0px 0px 0px / 0px |
| S15-N012 section .ja-panel  |  | 17, 189.17, 356, 290.38 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 19px 0px 19px 0px / 0px 0px 0px 0px / normal |
| S15-N013 span .ja-tag ja-tag-blue | 已接单 | 17, 208.17, 58, 29 | 14px/500/21px | #426B80 / #E9F1F5 | 7px / 0px #426B80 / 0px #426B80 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S15-N014 dl .ja-data |  | 17, 254.17, 356, 188.38 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 17px 0px 17px 0px / 0px |
| S15-N015 div . |  | 17, 254.17, 356, 47.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S15-N016 dt . | 申请油量 | 17, 264.17, 92, 26.34 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N017 dd . | 500 升 | 119, 264.17, 254, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N018 div . |  | 17, 301.52, 356, 47.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S15-N019 dt . | 预约时间 | 17, 311.52, 92, 26.34 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N020 dd . | 今天上午 | 119, 311.52, 254, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N021 div . |  | 17, 348.86, 356, 47.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S15-N022 dt . | 备注 | 17, 358.86, 92, 26.34 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N023 dd . | 请从后门进入 | 119, 358.86, 254, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N024 div . |  | 17, 396.2, 356, 46.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S15-N025 dt . | 服务代理 | 17, 406.2, 92, 26.34 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N026 dd . | 磊城 | 119, 406.2, 254, 26.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N027 section .ja-panel  |  | 17, 479.55, 356, 194.19 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 19px 0px 19px 0px / 0px 0px 0px 0px / normal |
| S15-N028 div .ja-panel-title |  | 17, 498.55, 356, 25.5 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S15-N029 h2 . | 处理进度 | 17, 498.55, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N030 div .ja-timeline |  | 17, 536.05, 356, 117.69 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px |
| S15-N031 div .ja-timeline-item |  | 22, 536.05, 351, 70.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 1px #D7E2DA / 0px #203129 | 0px 0px 23px 25px / 0px 0px 0px 5px / normal |
| S15-N032 strong . | 已接单 | 48, 538.05, 51, 22 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N033 small . | 示例状态 | 48, 565.39, 325, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 3px 0px 0px 0px / normal |
| S15-N034 div .ja-timeline-item |  | 22, 606.39, 351, 47.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 1px rgba(0, 0, 0, 0) / 0px #203129 | 0px 0px 0px 25px / 0px 0px 0px 5px / normal |
| S15-N035 strong . | 申报已提交 | 48, 608.39, 85, 22 | 17px/600/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S15-N036 small . | 只展示自己的申报 | 48, 635.73, 325, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 3px 0px 0px 0px / normal |
| S15-N037 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 693.73, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S16 UI-13 用户 / 记录加油

PDF 38 页原图、39 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/16-user-oil-record.png；图 SHA256 c71c4ae5912a499e8484a6f392205f6d228daacf32309dd51dcc2202d677a7be。

状态：{"role":"user","page":"oil-record","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
记录加油
··· | ◉
用油服务
记录一次加油
用于自己的用油提醒
本次加油量
必填
升
剩余量与备注
当前剩余
选填
备注
选填
保存用油记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S16-E01 | 返回 | button/button | 9, 9, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S16-E02 | 本次加油量，单位升 | input/number | 37, 234.8, 288, 67.2 | {"data-field":"amount","aria-label":"本次加油量，单位升"} | {"value":"","placeholder":"填写油量","disabled":false,"checked":null,"open":null} |
| S16-E03 | 剩余量与备注 | summary/ | 37, 370, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S16-E04 | 当前剩余 选填 | input/number | 37, 455.3, 316, 52 | {"data-field":"remain"} | {"value":"","placeholder":"单位：升","disabled":false,"checked":null,"open":null} |
| S16-E05 | 备注 选填 | textarea/textarea | 37, 556.7, 316, 79.8 | {"data-field":"remark"} | {"value":"","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S16-E06 | 保存用油记录 | button/button | 37, 686.5, 316, 54 | {"data-action":"oil-save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S16-N001 article .ja-phone ja-focus ja-customer |  | 0, 0, 390, 822.06 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S16-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #173E32 / #FFFFFF | 0px / 0px #173E32 / 4px #B79A63 | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S16-N003 button .ja-back cursor-interaction |  | 9, 9, 40, 42 | 13px/400/20.15px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S16-N004 svg .lucide lucide-chevron-left |  | 20, 21, 18, 18 | 13px/400/20.15px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N005 span .ja-chrome-label | 记录加油 | 57, 19.92, 223, 20.14 | 13px/500/20.15px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N006 span .ja-capsule | ··· \| ◉ | 288, 15.59, 83, 28.8 | 16px/400/24.8px | #173E32 / rgba(0, 0, 0, 0) | 22px / 1px #D7E2DA / 1px #D7E2DA | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S16-N007 header .ja-hero |  | 1, 55, 388, 125.47 | 17px/400/26.35px | #203129 / #F1F5F2 | 0px / 0px #203129 / 0px #203129 | 17px 18px 21px 18px / 0px 0px 0px 0px / normal |
| S16-N008 span .ja-eyebrow | 用油服务 | 19, 72, 352, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S16-N009 h1 . | 记录一次加油 | 19, 98.59, 352, 31.19 | 24px/600/31.2px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N010 p .ja-hero-sub | 用于自己的用油提醒 | 19, 137.78, 352, 21.69 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S16-N011 main .ja-body |  | 1, 180.47, 388, 598 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / 0px 0px 0px 0px / 14px |
| S16-N012 section .ja-panel  |  | 19, 180.47, 352, 175.53 | 17px/400/26.35px | #203129 / #FFFFFF | 22px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S16-N013 label . |  | 37, 200.47, 316, 119.53 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N014 span . | 本次加油量 | 37, 200.47, 113.67, 22 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N015 small .ja-muted | 必填 | 126.67, 205.47, 24, 16 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N016 span .ja-quantity |  | 37, 224.81, 316, 95.19 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 17px 0px / 0px 0px 18px 0px / 10px |
| S16-N017 input . |  | 37, 234.81, 288, 67.19 | 48px/500/67.2px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N018 span . | 升 | 335, 267.81, 18, 27.89 | 18px/400/27.9px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N019 details .ja-panel |  | 19, 370, 352, 284.47 | 17px/400/26.35px | #203129 / #FFFFFF | 22px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S16-N020 summary .cursor-interaction | 剩余量与备注 | 37, 370, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S16-N021 div .ja-detail-content |  | 37, 422, 316, 232.47 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S16-N022 label .ja-field |  | 37, 422, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S16-N023 span . | 当前剩余 | 37, 422, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N024 em . | 选填 | 109.69, 429, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N025 input . |  | 37, 455.34, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S16-N026 label .ja-field |  | 37, 523.34, 316, 113.13 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S16-N027 span . | 备注 | 37, 523.34, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N028 em . | 选填 | 75.69, 530.34, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S16-N029 textarea . |  | 37, 556.69, 316, 79.78 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S16-N030 section .ja-panel  |  | 19, 668.47, 352, 90 | 17px/400/26.35px | #203129 / #FFFFFF | 22px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S16-N031 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存用油记录 | 37, 686.47, 316, 54 | 18px/400/27.9px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S16-N032 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 778.47, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S17 UI-14 用户 / 代理归属

PDF 40 页原图、41 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/17-user-agent-bind.png；图 SHA256 ae1be4daf8d6094b68524cd66158875610e54040d8f44cc6644252dd0c63649e。

状态：{"role":"user","page":"agent-bind","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
代理归属
··· | ◉
用油服务
服务归属
核对代理后再确认
首次绑定
申请更换
6 位代理码
扫码填入
核对归属
核对结果
先核对，再确认
扫码只填码；没有确认就不绑定。
确认绑定
变更代理须目标管理员接受，历史数据不迁移。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S17-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S17-E02 | 首次绑定 | button/button | 37, 208.4, 94, 46.3 | {"data-pick":"bind","data-value":"first","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S17-E03 | 申请更换 | button/button | 138, 208.4, 94, 46.3 | {"data-pick":"bind","data-value":"change","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S17-E04 | 6 位代理码 | input/text | 37, 302.1, 316, 52 | {"data-field":"code"} | {"value":"","placeholder":"例如 DEMO01","disabled":false,"checked":null,"open":null} |
| S17-E05 | 扫码填入 | button/button | 37, 370.1, 153, 54 | {"data-action":"scan"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S17-E06 | 核对归属 | button/button | 200, 370.1, 153, 54 | {"data-action":"resolve"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S17-E07 | 确认绑定 | button/button | 37, 633, 316, 54 | {"data-action":"bind"} | {"value":"","placeholder":null,"disabled":true,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S17-N001 article .ja-phone ja-layer ja-customer |  | 0, 0, 390, 801.8 | 17px/400/26.35px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S17-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S17-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S17-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S17-N005 span .ja-chrome-label | 代理归属 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S17-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S17-N007 header .ja-hero |  | 1, 55, 388, 153.38 | 17px/400/26.35px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S17-N008 span .ja-eyebrow | 用油服务 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S17-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 17px/400/26.35px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S17-N010 h1 . | 服务归属 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S17-N011 p .ja-hero-sub | 核对代理后再确认 | 19, 152.69, 352, 21.69 | 14px/400/21.7px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S17-N012 main .ja-body |  | 1, 190.38, 388, 567.83 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S17-N013 section .ja-panel  |  | 19, 190.38, 352, 251.69 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S17-N014 div .ja-switches |  | 37, 208.38, 316, 46.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S17-N015 button .ja-choice cursor-interaction | 首次绑定 | 37, 208.38, 94, 46.34 | 17px/400/26.35px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S17-N016 button .ja-choice cursor-interaction | 申请更换 | 138, 208.38, 94, 46.34 | 17px/400/26.35px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S17-N017 label .ja-field |  | 37, 268.72, 316, 85.34 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S17-N018 span . | 6 位代理码 | 37, 268.72, 316, 26.34 | 17px/500/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S17-N019 input . |  | 37, 302.06, 316, 52 | 18px/400/27.9px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S17-N020 div .ja-actions |  | 37, 370.06, 316, 54 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S17-N021 button .ja-btn cursor-interaction  | 扫码填入 | 37, 370.06, 153, 54 | 18px/400/27.9px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S17-N022 button .ja-btn cursor-interaction ja-btn-primary | 核对归属 | 200, 370.06, 153, 54 | 18px/400/27.9px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S17-N023 section .ja-panel  |  | 19, 456.06, 352, 144.89 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S17-N024 div .ja-panel-title |  | 37, 474.06, 316, 25.5 | 17px/400/26.35px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S17-N025 h2 . | 核对结果 | 37, 474.06, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S17-N026 div .ja-alert ja-alert-blue | 扫码只填码；没有确认就不绑定。 | 37, 511.56, 316, 71.39 | 13px/400/20.15px | #426B80 / #E9F1F5 | 12px / 0px #426B80 / 0px #426B80 | 12px 14px 12px 14px / 0px 0px 0px 0px / normal |
| S17-N027 strong . | 先核对，再确认 | 51, 523.56, 288, 23.25 | 15px/600/23.25px | #426B80 / rgba(0, 0, 0, 0) | 0px / 0px #426B80 / 0px #426B80 | 0px 0px 0px 0px / 0px 0px 4px 0px / normal |
| S17-N028 section .ja-panel  |  | 19, 614.95, 352, 123.25 | 17px/400/26.35px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S17-N029 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 确认绑定 | 37, 632.95, 316, 54 | 18px/400/27.9px | #5D7066 / #E7ECE8 | 12px / 1px #E7ECE8 / 1px #E7ECE8 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S17-N030 p .ja-note | 变更代理须目标管理员接受，历史数据不迁移。 | 37, 696.95, 316, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S17-N031 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 758.2, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S18 UI-10 工作人员 / 进入

PDF 42 页原图、43 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/18-staff-enter.png；图 SHA256 c71c5414cda3cfbe5514e105c2cf9e230a480eef06f5c8b8c4dda9cc380276ba。

状态：{"role":"staff","page":"enter","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
进入
··· | ◉
技术人员工作区
磊记
服务与记录，清楚有序
磊记 · 磊城
以微信身份进入，按已有权限显示页面。
微信身份进入
这里不让用户自行选择管理身份。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S18-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S18-E02 | 微信身份进入 | button/button | 37, 362.5, 316, 46 | {"data-go":"register"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S18-N001 article .ja-phone ja-layer |  | 0, 0, 390, 690 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S18-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S18-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S18-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S18-N005 span .ja-chrome-label | 进入 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S18-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S18-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S18-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S18-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S18-N010 h1 . | 磊记 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S18-N011 p .ja-hero-sub | 服务与记录，清楚有序 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S18-N012 main .ja-body |  | 1, 188.83, 388, 340 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S18-N013 section .ja-panel  |  | 19, 188.83, 352, 140.06 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S18-N014 span .ja-chrome-label js-brand-light | 磊记 · 磊城 | 37, 207.83, 62.3, 17 | 13px/500/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S18-N015 p .ja-note | 以微信身份进入，按已有权限显示页面。 | 37, 236.97, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S18-N016 section .ja-panel  |  | 19, 342.89, 352, 165.94 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S18-N017 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 微信身份进入 | 37, 360.89, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S18-N018 p .ja-note | 这里不让用户自行选择管理身份。 | 37, 416.89, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S18-N019 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 528.83, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S19 UI-11 工作人员 / 完善资料

PDF 44 页原图、45 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/19-staff-register.png；图 SHA256 8a5e91bcdcdbf73d4c1fcd6edc5e483c5df7487aad7a690faebd441cb5d47956。

状态：{"role":"staff","page":"register","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完善资料
··· | ◉
技术人员工作区
完善资料
只登记服务需要的信息
基本资料
门店 / 姓名
手机号
选填
门店地址
选填
容器容量
选填
服务归属
磊城代理
默认代理
默认
人员角色由管理员指定。
完成登记
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S19-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S19-E02 | 门店 / 姓名 | input/text | 37, 273, 316, 48.8 | {"data-field":"name"} | {"value":"","placeholder":"例如：老李饭店","disabled":false,"checked":null,"open":null} |
| S19-E03 | 手机号 选填 | input/tel | 37, 366.5, 316, 48.8 | {"data-field":"phone"} | {"value":"","placeholder":"11 位手机号","disabled":false,"checked":null,"open":null} |
| S19-E04 | 门店地址 选填 | input/text | 37, 460, 316, 48.8 | {"data-field":"address"} | {"value":"","placeholder":"选填","disabled":false,"checked":null,"open":null} |
| S19-E05 | 容器容量 选填 | input/number | 37, 553.5, 316, 48.8 | {"data-field":"capacity"} | {"value":"","placeholder":"单位：升","disabled":false,"checked":null,"open":null} |
| S19-E06 | 完成登记 | button/button | 37, 840.2, 316, 46 | {"data-action":"register-save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S19-N001 article .ja-phone ja-layer |  | 0, 0, 390, 967.75 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S19-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S19-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S19-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N005 span .ja-chrome-label | 完善资料 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S19-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S19-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S19-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S19-N010 h1 . | 完善资料 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N011 p .ja-hero-sub | 只登记服务需要的信息 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S19-N012 main .ja-body |  | 1, 188.83, 388, 735.33 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S19-N013 section .ja-panel  |  | 19, 188.83, 352, 431.44 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S19-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S19-N015 h2 . | 基本资料 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S19-N017 span . | 门店 / 姓名 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S19-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S19-N020 span . | 手机号 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N021 em . | 选填 | 82.86, 340.81, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N022 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S19-N023 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S19-N024 span . | 门店地址 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N025 em . | 选填 | 96.86, 434.3, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N026 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S19-N027 label .ja-field |  | 37, 524.78, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S19-N028 span . | 容器容量 | 37, 524.78, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N029 em . | 选填 | 96.86, 527.78, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N030 input . |  | 37, 553.47, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S19-N031 section .ja-panel  |  | 19, 634.27, 352, 173.89 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S19-N032 div .ja-panel-title |  | 37, 652.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S19-N033 h2 . | 服务归属 | 37, 652.27, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N034 div .ja-row  |  | 37, 689.77, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S19-N035 div .ja-row-main |  | 37, 701.77, 274, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N036 strong . | 磊城代理 | 37, 701.77, 274, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N037 small . | 默认代理 | 37, 729.02, 274, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S19-N038 div .ja-row-end | 默认 | 323, 712.77, 30, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S19-N039 p .ja-note | 人员角色由管理员指定。 | 37, 770.02, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S19-N040 section .ja-panel  |  | 19, 822.16, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S19-N041 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 完成登记 | 37, 840.16, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S19-N042 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 924.16, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S20 UI-15 工作人员 / 订单详情

PDF 46 页原图、47 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/20-staff-order-detail.png；图 SHA256 ae7fa5f6bb2d22f68d4730e49d084a2ec2adfebebfe8facbf3ca476e66973fca。

状态：{"role":"staff","page":"order-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
订单详情
··· | ◉
技术人员工作区
老李饭店
加油申报 · 示例 O1
待接单
申请油量
500 升
预约时间
今天上午
门店地址
示例门店 · 城厢区
订单备注
请从后门进入
操作
编辑信息
接单
内部备注与信息项
到店前先联系。
补充联系人
店内经理
处理记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S20-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S20-E02 | 编辑信息 | button/button | 37, 530.3, 153, 46 | {"data-go":"order-edit"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S20-E03 | 接单 | button/button | 200, 530.3, 153, 46 | {"data-action":"accept"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S20-E04 | 内部备注与信息项 | summary/ | 37, 608.3, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S20-E05 | 处理记录 | summary/ | 37, 788.8, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S20-N001 article .ja-phone ja-layer |  | 0, 0, 390, 904.42 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S20-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S20-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S20-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N005 span .ja-chrome-label | 订单详情 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S20-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S20-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S20-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S20-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N011 p .ja-hero-sub | 加油申报 · 示例 O1 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S20-N012 main .ja-body |  | 1, 188.83, 388, 672 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S20-N013 section .ja-panel  |  | 19, 188.83, 352, 268 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S20-N014 span .ja-tag ja-tag-warn | 待接单 | 37, 206.83, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S20-N015 dl .ja-data |  | 37, 247.83, 316, 176 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S20-N016 div . |  | 37, 247.83, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S20-N017 dt . | 申请油量 | 37, 257.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N018 dd . | 500 升 | 139, 257.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N019 div . |  | 37, 292.08, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S20-N020 dt . | 预约时间 | 37, 302.08, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N021 dd . | 今天上午 | 139, 302.08, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N022 div . |  | 37, 336.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S20-N023 dt . | 门店地址 | 37, 346.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N024 dd . | 示例门店 · 城厢区 | 139, 346.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N025 div . |  | 37, 380.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S20-N026 dt . | 订单备注 | 37, 390.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N027 dd . | 请从后门进入 | 139, 390.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N028 section .ja-panel  |  | 19, 470.83, 352, 123.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S20-N029 div .ja-panel-title |  | 37, 488.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S20-N030 h2 . | 操作 | 37, 488.83, 34, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N031 div .ja-actions |  | 37, 530.33, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S20-N032 button .ja-btn cursor-interaction  | 编辑信息 | 37, 530.33, 153, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S20-N033 button .ja-btn cursor-interaction ja-btn-primary | 接单 | 200, 530.33, 153, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S20-N034 details .ja-panel |  | 19, 608.33, 352, 166.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S20-N035 summary .cursor-interaction | 内部备注与信息项 | 37, 608.33, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S20-N036 div .ja-detail-content |  | 37, 660.33, 316, 114.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S20-N037 p . | 到店前先联系。 | 37, 660.33, 316, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N038 dl .ja-data |  | 37, 698.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S20-N039 div . |  | 37, 698.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S20-N040 dt . | 补充联系人 | 37, 708.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N041 dd . | 店内经理 | 139, 708.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S20-N042 details .ja-panel |  | 19, 788.83, 352, 52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S20-N043 summary .cursor-interaction | 处理记录 | 37, 788.83, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S20-N044 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 860.83, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S21 UI-16 工作人员 / 编辑订单

PDF 48 页原图、49 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/21-staff-order-edit.png；图 SHA256 c461c02d543d62d1582108a3103f1bd3909caa67f38457fe4606418ff56db1e0。

状态：{"role":"staff","page":"order-edit","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
编辑订单
··· | ◉
技术人员工作区
编辑订单
老李饭店
业务信息
预约时间
加油量
收款金额
欠款金额
备注与补充信息
订单备注
选填
信息项名称
信息项内容
保存修改
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S21-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S21-E02 | 预约时间 | input/text | 37, 273, 316, 48.8 | {"data-field":"expect"} | {"value":"今天上午","placeholder":"","disabled":false,"checked":null,"open":null} |
| S21-E03 | 加油量 | input/number | 37, 366.5, 316, 48.8 | {"data-field":"amount"} | {"value":"500","placeholder":"","disabled":false,"checked":null,"open":null} |
| S21-E04 | 收款金额 | input/number | 37, 460, 316, 48.8 | {"data-field":"paid"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S21-E05 | 欠款金额 | input/number | 37, 553.5, 316, 48.8 | {"data-field":"debt"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S21-E06 | 订单备注 选填 | textarea/textarea | 37, 718.5, 316, 83 | {"data-field":"remark"} | {"value":"请从后门进入","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S21-E07 | 信息项名称 | input/text | 37, 846.1, 316, 48.8 | {"data-field":"key"} | {"value":"补充联系人","placeholder":"","disabled":false,"checked":null,"open":null} |
| S21-E08 | 信息项内容 | input/text | 37, 939.6, 316, 48.8 | {"data-field":"value"} | {"value":"店内经理","placeholder":"","disabled":false,"checked":null,"open":null} |
| S21-E09 | 保存修改 | button/button | 37, 1038.4, 316, 46 | {"data-action":"save-order"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S21-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1166.02 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S21-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S21-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S21-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N005 span .ja-chrome-label | 编辑订单 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S21-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S21-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S21-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S21-N010 h1 . | 编辑订单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N011 p .ja-hero-sub | 老李饭店 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S21-N012 main .ja-body |  | 1, 188.83, 388, 933.59 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S21-N013 section .ja-panel  |  | 19, 188.83, 352, 431.44 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S21-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S21-N015 h2 . | 业务信息 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S21-N017 span . | 预约时间 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S21-N020 span . | 加油量 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N021 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N022 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S21-N023 span . | 收款金额 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N024 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N025 label .ja-field |  | 37, 524.78, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S21-N026 span . | 欠款金额 | 37, 524.78, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N027 input . |  | 37, 553.47, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N028 section .ja-panel  |  | 19, 634.27, 352, 372.16 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S21-N029 div .ja-panel-title |  | 37, 652.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S21-N030 h2 . | 备注与补充信息 | 37, 652.27, 119, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N031 label .ja-field |  | 37, 689.77, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S21-N032 span . | 订单备注 | 37, 689.77, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N033 em . | 选填 | 96.86, 692.77, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N034 textarea . | 请从后门进入 | 37, 718.45, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N035 label .ja-field |  | 37, 817.45, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S21-N036 span . | 信息项名称 | 37, 817.45, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N037 input . |  | 37, 846.14, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N038 label .ja-field |  | 37, 910.94, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S21-N039 span . | 信息项内容 | 37, 910.94, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S21-N040 input . |  | 37, 939.63, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S21-N041 section .ja-panel  |  | 19, 1020.42, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S21-N042 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存修改 | 37, 1038.42, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S21-N043 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1122.42, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S22 UI-17 工作人员 / 完成并记账

PDF 50 页原图、51 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/22-staff-complete.png；图 SHA256 962346577bf5277ea95273bec0101eead9469ce79c206026c680f0788aefa50e。

状态：{"role":"staff","page":"complete","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完成并记账
··· | ◉
技术人员工作区
完成并记账
老李饭店 · 加油
实际发生
实际油量
实际收款
本次欠款
收款方式
现金
转账
挂账
实际收款
¥3,000
本次欠款
¥0
合计
¥3,000
确认完成并记账
提交后等待管理员确认，暂不计入账面合计。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S22-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S22-E02 | 实际油量 | input/number | 37, 273, 316, 48.8 | {"data-field":"amount"} | {"value":"500","placeholder":"","disabled":false,"checked":null,"open":null} |
| S22-E03 | 实际收款 | input/number | 37, 366.5, 316, 48.8 | {"data-field":"paid"} | {"value":"3000","placeholder":"","disabled":false,"checked":null,"open":null} |
| S22-E04 | 本次欠款 | input/number | 37, 460, 316, 48.8 | {"data-field":"debt"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S22-E05 | 现金 | button/button | 37, 596.3, 56, 44 | {"data-pick":"pay","data-value":"cash","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S22-E06 | 转账 | button/button | 100, 596.3, 56, 44 | {"data-pick":"pay","data-value":"transfer","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S22-E07 | 挂账 | button/button | 163, 596.3, 56, 44 | {"data-pick":"pay","data-value":"credit","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S22-E08 | 确认完成并记账 | button/button | 37, 852, 316, 46 | {"data-action":"finish"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S22-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1009.77 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S22-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S22-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S22-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N005 span .ja-chrome-label | 完成并记账 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S22-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S22-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S22-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S22-N010 h1 . | 完成并记账 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N011 p .ja-hero-sub | 老李饭店 · 加油 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S22-N012 main .ja-body |  | 1, 188.83, 388, 777.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S22-N013 section .ja-panel  |  | 19, 188.83, 352, 337.95 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S22-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S22-N015 h2 . | 实际发生 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S22-N017 span . | 实际油量 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S22-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S22-N020 span . | 实际收款 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N021 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S22-N022 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S22-N023 span . | 本次欠款 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N024 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S22-N025 section .ja-panel  |  | 19, 540.78, 352, 279.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S22-N026 div .ja-panel-title |  | 37, 558.78, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S22-N027 h2 . | 收款方式 | 37, 558.78, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N028 div .ja-switches |  | 37, 596.28, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S22-N029 button .ja-choice cursor-interaction | 现金 | 37, 596.28, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S22-N030 button .ja-choice cursor-interaction | 转账 | 100, 596.28, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S22-N031 button .ja-choice cursor-interaction | 挂账 | 163, 596.28, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S22-N032 div . |  | 37, 655.28, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N033 dl .ja-data |  | 37, 655.28, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S22-N034 div . |  | 37, 655.28, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S22-N035 dt . | 实际收款 | 37, 665.28, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N036 dd . | ¥3,000 | 139, 665.28, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N037 div . |  | 37, 699.53, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S22-N038 dt . | 本次欠款 | 37, 709.53, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N039 dd . | ¥0 | 139, 709.53, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N040 div . |  | 37, 743.78, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S22-N041 dt . | 合计 | 37, 753.78, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N042 dd . | ¥3,000 | 139, 753.78, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S22-N043 section .ja-panel  |  | 19, 834.03, 352, 112.14 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S22-N044 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 确认完成并记账 | 37, 852.03, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S22-N045 p .ja-note | 提交后等待管理员确认，暂不计入账面合计。 | 37, 908.03, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S22-N046 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 966.17, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S23 UI-18 工作人员 / 编辑备忘录

PDF 52 页原图、53 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/23-staff-note-edit.png；图 SHA256 8de805d6fdf2edde2d164180af04a203c3f66edf517f0d750b312ed02ae6c5be。

状态：{"role":"staff","page":"note-edit","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
编辑备忘录
··· | ◉
技术人员工作区
备忘录
只记工作，与财务账面分开
标题
正文
置顶这条备忘录
保存备忘录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S23-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S23-E02 | 标题 | input/text | 37, 230.1, 316, 60.6 | {"data-field":"title"} | {"value":"明天回访老李饭店","placeholder":"写个标题","disabled":false,"checked":null,"open":null} |
| S23-E03 | 正文 | textarea/textarea | 37, 314, 316, 260 | {"data-field":"text"} | {"value":"确认门店容器容量。\n到店前先联系店主。","placeholder":"记下要处理的事…","disabled":false,"checked":null,"open":null} |
| S23-E04 | 置顶这条备忘录 | input/checkbox | 37, 589.2, 19, 19 | {"data-note-pin":""} | {"value":"on","placeholder":null,"disabled":false,"checked":true,"open":null} |
| S23-E05 | 保存备忘录 | button/button | 37, 674.2, 316, 46 | {"data-action":"save-note"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S23-N001 article .ja-phone ja-layer |  | 0, 0, 390, 789.34 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S23-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S23-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S23-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N005 span .ja-chrome-label | 编辑备忘录 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S23-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S23-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S23-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S23-N010 h1 . | 备忘录 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N011 p .ja-hero-sub | 只记工作，与财务账面分开 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S23-N012 main .ja-body |  | 1, 188.83, 388, 556.92 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S23-N013 section .ja-panel  |  | 19, 188.83, 352, 440.92 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S23-N014 label . |  | 37, 205.83, 316, 61.14 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N015 span .js-brief | 标题 | 37, 207.83, 26, 17 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N016 input .js-note-title |  | 37, 226.97, 316, 60.64 | 23px/400/35.65px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 9px 0px 15px 0px / 0px 0px 0px 0px / normal |
| S23-N017 label . |  | 37, 286.61, 316, 285.14 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N018 span .js-brief | 正文 | 37, 288.61, 26, 17 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N019 textarea .js-note-body | 确认门店容器容量。 到店前先联系店主。 | 37, 307.75, 316, 260 | 17px/400/26.35px | #203129 / #FFFFFF | 0px / 0px #203129 / 0px #203129 | 8px 0px 8px 0px / 0px 0px 0px 0px / normal |
| S23-N020 label .ja-check | 置顶这条备忘录 | 37, 567.75, 316, 44 | 14px/400/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 9px 0px 9px 0px / 0px 0px 0px 0px / 9px |
| S23-N021 input . |  | 37, 576.75, 19, 19 | 14px/400/21.7px | #000000 / rgba(0, 0, 0, 0) | 0px / 0px #000000 / 0px #000000 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S23-N022 section .ja-panel  |  | 19, 643.75, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S23-N023 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存备忘录 | 37, 661.75, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S23-N024 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 745.75, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S24 UI-19 工作人员 / 代理码与二维码

PDF 54 页原图、55 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/24-staff-agent-code.png；图 SHA256 f309b768a5b7eb4775b8430ed3467c27c037ab5c6bf11eb467ae9f1e9d95526e。

状态：{"role":"staff","page":"agent-code","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
代理码与二维码
··· | ◉
技术人员工作区
磊城代理码
工作时出示 · 只读展示
二维码示意，不可扫描
实际二维码由后台返回
DEMO01
码信息
归属
磊城
有效期
由后台返回
签发与延期
后台管理
刷新显示
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S24-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S24-E02 | 刷新显示 | button/button | 37, 764, 316, 46 | {"data-action":"refresh"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S24-N001 article .ja-phone ja-layer |  | 0, 0, 390, 891.61 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S24-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S24-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S24-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N005 span .ja-chrome-label | 代理码与二维码 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S24-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S24-N008 span .ja-eyebrow | 技术人员工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S24-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S24-N010 h1 . | 磊城代理码 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N011 p .ja-hero-sub | 工作时出示 · 只读展示 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S24-N012 main .ja-body |  | 1, 188.83, 388, 659.19 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S24-N013 section .ja-panel  |  | 19, 188.83, 352, 355.94 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S24-N014 div .js-code-full |  | 37, 206.83, 316, 239.25 | 15px/400/23.25px | #173E32 / #F1F5F2 | 20px / 0px #173E32 / 0px #173E32 | 27px 27px 27px 27px / 0px 0px 0px 0px / 12px |
| S24-N015 svg .lucide lucide-qr-code |  | 135, 233.83, 120, 120 | 15px/400/23.25px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N016 strong . | 二维码示意，不可扫描 | 120, 365.83, 150, 23.25 | 15px/600/23.25px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N017 small . | 实际二维码由后台返回 | 135, 401.08, 120, 18 | 12px/400/18px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N018 div .ja-code | DEMO01 | 37, 446.08, 316, 80.69 | 34px/500/52.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S24-N019 section .ja-panel  |  | 19, 558.77, 352, 269.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S24-N020 div .ja-panel-title |  | 37, 576.77, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S24-N021 h2 . | 码信息 | 37, 576.77, 51, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N022 dl .ja-data |  | 37, 617.27, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S24-N023 div . |  | 37, 617.27, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S24-N024 dt . | 归属 | 37, 627.27, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N025 dd . | 磊城 | 139, 627.27, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N026 div . |  | 37, 661.52, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S24-N027 dt . | 有效期 | 37, 671.52, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N028 dd . | 由后台返回 | 139, 671.52, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N029 div . |  | 37, 705.77, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S24-N030 dt . | 签发与延期 | 37, 715.77, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N031 dd . | 后台管理 | 139, 715.77, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S24-N032 button .ja-btn cursor-interaction ja-wide | 刷新显示 | 37, 764.02, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S24-N033 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 848.02, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S25 UI-10 财务 / 进入

PDF 56 页原图、57 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/25-finance-enter.png；图 SHA256 34f78a15fbaa7c814f8ad0d4d41ae033ff630874473a7550247e12cdb4ca8e70。

状态：{"role":"finance","page":"enter","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
进入
··· | ◉
财务工作区
磊记
服务与记录，清楚有序
磊记 · 磊城
以微信身份进入，按已有权限显示页面。
微信身份进入
这里不让用户自行选择管理身份。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S25-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S25-E02 | 微信身份进入 | button/button | 37, 362.5, 316, 46 | {"data-go":"register"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S25-N001 article .ja-phone ja-layer |  | 0, 0, 390, 690 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S25-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S25-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S25-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S25-N005 span .ja-chrome-label | 进入 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S25-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S25-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S25-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S25-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S25-N010 h1 . | 磊记 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S25-N011 p .ja-hero-sub | 服务与记录，清楚有序 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S25-N012 main .ja-body |  | 1, 188.83, 388, 340 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S25-N013 section .ja-panel  |  | 19, 188.83, 352, 140.06 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S25-N014 span .ja-chrome-label js-brand-light | 磊记 · 磊城 | 37, 207.83, 62.3, 17 | 13px/500/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S25-N015 p .ja-note | 以微信身份进入，按已有权限显示页面。 | 37, 236.97, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S25-N016 section .ja-panel  |  | 19, 342.89, 352, 165.94 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S25-N017 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 微信身份进入 | 37, 360.89, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S25-N018 p .ja-note | 这里不让用户自行选择管理身份。 | 37, 416.89, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S25-N019 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 528.83, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S26 UI-11 财务 / 完善资料

PDF 58 页原图、59 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/26-finance-register.png；图 SHA256 60455cab7a2cd8561c31094ff3cc15f2e5b5bc09d2c67681498d71855d3ea961。

状态：{"role":"finance","page":"register","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完善资料
··· | ◉
财务工作区
完善资料
只登记服务需要的信息
基本资料
门店 / 姓名
手机号
选填
门店地址
选填
容器容量
选填
服务归属
磊城代理
默认代理
默认
人员角色由管理员指定。
完成登记
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S26-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S26-E02 | 门店 / 姓名 | input/text | 37, 273, 316, 48.8 | {"data-field":"name"} | {"value":"","placeholder":"例如：老李饭店","disabled":false,"checked":null,"open":null} |
| S26-E03 | 手机号 选填 | input/tel | 37, 366.5, 316, 48.8 | {"data-field":"phone"} | {"value":"","placeholder":"11 位手机号","disabled":false,"checked":null,"open":null} |
| S26-E04 | 门店地址 选填 | input/text | 37, 460, 316, 48.8 | {"data-field":"address"} | {"value":"","placeholder":"选填","disabled":false,"checked":null,"open":null} |
| S26-E05 | 容器容量 选填 | input/number | 37, 553.5, 316, 48.8 | {"data-field":"capacity"} | {"value":"","placeholder":"单位：升","disabled":false,"checked":null,"open":null} |
| S26-E06 | 完成登记 | button/button | 37, 840.2, 316, 46 | {"data-action":"register-save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S26-N001 article .ja-phone ja-layer |  | 0, 0, 390, 967.75 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S26-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S26-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S26-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N005 span .ja-chrome-label | 完善资料 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S26-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S26-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S26-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S26-N010 h1 . | 完善资料 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N011 p .ja-hero-sub | 只登记服务需要的信息 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S26-N012 main .ja-body |  | 1, 188.83, 388, 735.33 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S26-N013 section .ja-panel  |  | 19, 188.83, 352, 431.44 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S26-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S26-N015 h2 . | 基本资料 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S26-N017 span . | 门店 / 姓名 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S26-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S26-N020 span . | 手机号 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N021 em . | 选填 | 82.86, 340.81, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N022 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S26-N023 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S26-N024 span . | 门店地址 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N025 em . | 选填 | 96.86, 434.3, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N026 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S26-N027 label .ja-field |  | 37, 524.78, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S26-N028 span . | 容器容量 | 37, 524.78, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N029 em . | 选填 | 96.86, 527.78, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N030 input . |  | 37, 553.47, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S26-N031 section .ja-panel  |  | 19, 634.27, 352, 173.89 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S26-N032 div .ja-panel-title |  | 37, 652.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S26-N033 h2 . | 服务归属 | 37, 652.27, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N034 div .ja-row  |  | 37, 689.77, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S26-N035 div .ja-row-main |  | 37, 701.77, 274, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N036 strong . | 磊城代理 | 37, 701.77, 274, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N037 small . | 默认代理 | 37, 729.02, 274, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S26-N038 div .ja-row-end | 默认 | 323, 712.77, 30, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S26-N039 p .ja-note | 人员角色由管理员指定。 | 37, 770.02, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S26-N040 section .ja-panel  |  | 19, 822.16, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S26-N041 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 完成登记 | 37, 840.16, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S26-N042 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 924.16, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S27 UI-15 财务 / 订单详情

PDF 60 页原图、61 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/27-finance-order-detail.png；图 SHA256 9afa1e2f7e6fe11ca94a928e4c3ab935f138534560f19863c0cb564d14aef809。

状态：{"role":"finance","page":"order-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
订单详情
··· | ◉
财务工作区
老李饭店
加油申报 · 示例 O1
待接单
申请油量
500 升
预约时间
今天上午
门店地址
示例门店 · 城厢区
订单备注
请从后门进入
操作
编辑信息
接单
内部备注与信息项
到店前先联系。
补充联系人
店内经理
处理记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S27-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S27-E02 | 编辑信息 | button/button | 37, 530.3, 153, 46 | {"data-go":"order-edit"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S27-E03 | 接单 | button/button | 200, 530.3, 153, 46 | {"data-action":"accept"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S27-E04 | 内部备注与信息项 | summary/ | 37, 608.3, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S27-E05 | 处理记录 | summary/ | 37, 788.8, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S27-N001 article .ja-phone ja-layer |  | 0, 0, 390, 904.42 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S27-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S27-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S27-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N005 span .ja-chrome-label | 订单详情 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S27-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S27-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S27-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S27-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N011 p .ja-hero-sub | 加油申报 · 示例 O1 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S27-N012 main .ja-body |  | 1, 188.83, 388, 672 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S27-N013 section .ja-panel  |  | 19, 188.83, 352, 268 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S27-N014 span .ja-tag ja-tag-warn | 待接单 | 37, 206.83, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S27-N015 dl .ja-data |  | 37, 247.83, 316, 176 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S27-N016 div . |  | 37, 247.83, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S27-N017 dt . | 申请油量 | 37, 257.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N018 dd . | 500 升 | 139, 257.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N019 div . |  | 37, 292.08, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S27-N020 dt . | 预约时间 | 37, 302.08, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N021 dd . | 今天上午 | 139, 302.08, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N022 div . |  | 37, 336.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S27-N023 dt . | 门店地址 | 37, 346.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N024 dd . | 示例门店 · 城厢区 | 139, 346.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N025 div . |  | 37, 380.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S27-N026 dt . | 订单备注 | 37, 390.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N027 dd . | 请从后门进入 | 139, 390.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N028 section .ja-panel  |  | 19, 470.83, 352, 123.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S27-N029 div .ja-panel-title |  | 37, 488.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S27-N030 h2 . | 操作 | 37, 488.83, 34, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N031 div .ja-actions |  | 37, 530.33, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S27-N032 button .ja-btn cursor-interaction  | 编辑信息 | 37, 530.33, 153, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S27-N033 button .ja-btn cursor-interaction ja-btn-primary | 接单 | 200, 530.33, 153, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S27-N034 details .ja-panel |  | 19, 608.33, 352, 166.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S27-N035 summary .cursor-interaction | 内部备注与信息项 | 37, 608.33, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S27-N036 div .ja-detail-content |  | 37, 660.33, 316, 114.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S27-N037 p . | 到店前先联系。 | 37, 660.33, 316, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N038 dl .ja-data |  | 37, 698.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S27-N039 div . |  | 37, 698.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S27-N040 dt . | 补充联系人 | 37, 708.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N041 dd . | 店内经理 | 139, 708.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S27-N042 details .ja-panel |  | 19, 788.83, 352, 52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S27-N043 summary .cursor-interaction | 处理记录 | 37, 788.83, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S27-N044 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 860.83, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S28 UI-16 财务 / 编辑订单

PDF 62 页原图、63 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/28-finance-order-edit.png；图 SHA256 24ce03b01c3abd0dfcc42cda57ae9a7db69f33d3ff56b57d5437905c9ef30177。

状态：{"role":"finance","page":"order-edit","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
编辑订单
··· | ◉
财务工作区
编辑订单
老李饭店
业务信息
预约时间
加油量
收款金额
欠款金额
备注与补充信息
订单备注
选填
信息项名称
信息项内容
保存修改
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S28-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S28-E02 | 预约时间 | input/text | 37, 273, 316, 48.8 | {"data-field":"expect"} | {"value":"今天上午","placeholder":"","disabled":false,"checked":null,"open":null} |
| S28-E03 | 加油量 | input/number | 37, 366.5, 316, 48.8 | {"data-field":"amount"} | {"value":"500","placeholder":"","disabled":false,"checked":null,"open":null} |
| S28-E04 | 收款金额 | input/number | 37, 460, 316, 48.8 | {"data-field":"paid"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S28-E05 | 欠款金额 | input/number | 37, 553.5, 316, 48.8 | {"data-field":"debt"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S28-E06 | 订单备注 选填 | textarea/textarea | 37, 718.5, 316, 83 | {"data-field":"remark"} | {"value":"请从后门进入","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S28-E07 | 信息项名称 | input/text | 37, 846.1, 316, 48.8 | {"data-field":"key"} | {"value":"补充联系人","placeholder":"","disabled":false,"checked":null,"open":null} |
| S28-E08 | 信息项内容 | input/text | 37, 939.6, 316, 48.8 | {"data-field":"value"} | {"value":"店内经理","placeholder":"","disabled":false,"checked":null,"open":null} |
| S28-E09 | 保存修改 | button/button | 37, 1038.4, 316, 46 | {"data-action":"save-order"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S28-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1166.02 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S28-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S28-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S28-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N005 span .ja-chrome-label | 编辑订单 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S28-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S28-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S28-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S28-N010 h1 . | 编辑订单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N011 p .ja-hero-sub | 老李饭店 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S28-N012 main .ja-body |  | 1, 188.83, 388, 933.59 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S28-N013 section .ja-panel  |  | 19, 188.83, 352, 431.44 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S28-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S28-N015 h2 . | 业务信息 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S28-N017 span . | 预约时间 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S28-N020 span . | 加油量 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N021 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N022 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S28-N023 span . | 收款金额 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N024 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N025 label .ja-field |  | 37, 524.78, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S28-N026 span . | 欠款金额 | 37, 524.78, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N027 input . |  | 37, 553.47, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N028 section .ja-panel  |  | 19, 634.27, 352, 372.16 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S28-N029 div .ja-panel-title |  | 37, 652.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S28-N030 h2 . | 备注与补充信息 | 37, 652.27, 119, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N031 label .ja-field |  | 37, 689.77, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S28-N032 span . | 订单备注 | 37, 689.77, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N033 em . | 选填 | 96.86, 692.77, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N034 textarea . | 请从后门进入 | 37, 718.45, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N035 label .ja-field |  | 37, 817.45, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S28-N036 span . | 信息项名称 | 37, 817.45, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N037 input . |  | 37, 846.14, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N038 label .ja-field |  | 37, 910.94, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S28-N039 span . | 信息项内容 | 37, 910.94, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S28-N040 input . |  | 37, 939.63, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S28-N041 section .ja-panel  |  | 19, 1020.42, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S28-N042 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存修改 | 37, 1038.42, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S28-N043 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1122.42, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S29 UI-17 财务 / 完成并记账

PDF 64 页原图、65 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/29-finance-complete.png；图 SHA256 9ad109f01071946528b487e1546a7e490e30cc985095b3dc696e5c2b90178809。

状态：{"role":"finance","page":"complete","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完成并记账
··· | ◉
财务工作区
完成并记账
老李饭店 · 加油
实际发生
实际油量
实际收款
本次欠款
收款方式
现金
转账
挂账
实际收款
¥3,000
本次欠款
¥0
合计
¥3,000
确认完成并记账
提交后等待管理员确认，暂不计入账面合计。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S29-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S29-E02 | 实际油量 | input/number | 37, 273, 316, 48.8 | {"data-field":"amount"} | {"value":"500","placeholder":"","disabled":false,"checked":null,"open":null} |
| S29-E03 | 实际收款 | input/number | 37, 366.5, 316, 48.8 | {"data-field":"paid"} | {"value":"3000","placeholder":"","disabled":false,"checked":null,"open":null} |
| S29-E04 | 本次欠款 | input/number | 37, 460, 316, 48.8 | {"data-field":"debt"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S29-E05 | 现金 | button/button | 37, 596.3, 56, 44 | {"data-pick":"pay","data-value":"cash","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S29-E06 | 转账 | button/button | 100, 596.3, 56, 44 | {"data-pick":"pay","data-value":"transfer","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S29-E07 | 挂账 | button/button | 163, 596.3, 56, 44 | {"data-pick":"pay","data-value":"credit","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S29-E08 | 确认完成并记账 | button/button | 37, 852, 316, 46 | {"data-action":"finish"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S29-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1009.77 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S29-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S29-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S29-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N005 span .ja-chrome-label | 完成并记账 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S29-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S29-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S29-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S29-N010 h1 . | 完成并记账 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N011 p .ja-hero-sub | 老李饭店 · 加油 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S29-N012 main .ja-body |  | 1, 188.83, 388, 777.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S29-N013 section .ja-panel  |  | 19, 188.83, 352, 337.95 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S29-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S29-N015 h2 . | 实际发生 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S29-N017 span . | 实际油量 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S29-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S29-N020 span . | 实际收款 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N021 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S29-N022 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S29-N023 span . | 本次欠款 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N024 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S29-N025 section .ja-panel  |  | 19, 540.78, 352, 279.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S29-N026 div .ja-panel-title |  | 37, 558.78, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S29-N027 h2 . | 收款方式 | 37, 558.78, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N028 div .ja-switches |  | 37, 596.28, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S29-N029 button .ja-choice cursor-interaction | 现金 | 37, 596.28, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S29-N030 button .ja-choice cursor-interaction | 转账 | 100, 596.28, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S29-N031 button .ja-choice cursor-interaction | 挂账 | 163, 596.28, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S29-N032 div . |  | 37, 655.28, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N033 dl .ja-data |  | 37, 655.28, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S29-N034 div . |  | 37, 655.28, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S29-N035 dt . | 实际收款 | 37, 665.28, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N036 dd . | ¥3,000 | 139, 665.28, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N037 div . |  | 37, 699.53, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S29-N038 dt . | 本次欠款 | 37, 709.53, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N039 dd . | ¥0 | 139, 709.53, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N040 div . |  | 37, 743.78, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S29-N041 dt . | 合计 | 37, 753.78, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N042 dd . | ¥3,000 | 139, 753.78, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S29-N043 section .ja-panel  |  | 19, 834.03, 352, 112.14 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S29-N044 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 确认完成并记账 | 37, 852.03, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S29-N045 p .ja-note | 提交后等待管理员确认，暂不计入账面合计。 | 37, 908.03, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S29-N046 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 966.17, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S30 UI-20 财务 / 账目详情

PDF 66 页原图、67 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/30-finance-ledger-detail.png；图 SHA256 9875c711e6d4cc6de9f40077ef9956299f3dde9b7ddf61437b442f670c136e03。

状态：{"role":"finance","page":"ledger-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
账目详情
··· | ◉
财务工作区
老李饭店
加油 · 订单账 · 已确认
+¥3,000
发生时间
9 月 28 日 09:40
来源
订单完成记录
备注
示例账目
修改内容
用途
备注
选填
保存修改
订单金额从订单修改
本页只改用途与备注；油量、收款、欠款回订单详情修改。
打开关联订单
修改记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S30-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S30-E02 | 用途 | input/text | 37, 527.3, 316, 48.8 | {"data-field":"category"} | {"value":"加油","placeholder":"","disabled":false,"checked":null,"open":null} |
| S30-E03 | 备注 选填 | textarea/textarea | 37, 620.8, 316, 83 | {"data-field":"remark"} | {"value":"","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S30-E04 | 保存修改 | button/button | 37, 719.8, 316, 46 | {"data-action":"save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S30-E05 | 打开关联订单 | button/button | 37, 923.3, 316, 46 | {"data-go":"order-detail","data-order":"o5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S30-E06 | 修改记录 | summary/ | 37, 1001.3, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S30-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1116.88 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S30-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S30-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S30-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N005 span .ja-chrome-label | 账目详情 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S30-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S30-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S30-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S30-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N011 p .ja-hero-sub | 加油 · 订单账 · 已确认 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S30-N012 main .ja-body |  | 1, 188.83, 388, 884.45 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S30-N013 section .ja-panel  |  | 19, 188.83, 352, 240.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S30-N014 div .ja-total  | +¥3,000 | 37, 206.83, 316, 42.5 | 34px/500/42.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N015 dl .ja-data |  | 37, 264.33, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S30-N016 div . |  | 37, 264.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S30-N017 dt . | 发生时间 | 37, 274.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N018 dd . | 9 月 28 日 09:40 | 139, 274.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N019 div . |  | 37, 308.58, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S30-N020 dt . | 来源 | 37, 318.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N021 dd . | 订单完成记录 | 139, 318.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N022 div . |  | 37, 352.83, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S30-N023 dt . | 备注 | 37, 362.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N024 dd . | 示例账目 | 139, 362.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N025 section .ja-panel  |  | 19, 443.08, 352, 340.67 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S30-N026 div .ja-panel-title |  | 37, 461.08, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S30-N027 h2 . | 修改内容 | 37, 461.08, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N028 label .ja-field |  | 37, 498.58, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S30-N029 span . | 用途 | 37, 498.58, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N030 input . |  | 37, 527.27, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S30-N031 label .ja-field |  | 37, 592.06, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S30-N032 span . | 备注 | 37, 592.06, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N033 em . | 选填 | 68.86, 595.06, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S30-N034 textarea . |  | 37, 620.75, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S30-N035 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存修改 | 37, 719.75, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S30-N036 section .ja-panel  |  | 19, 797.75, 352, 189.53 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S30-N037 div .ja-alert ja-alert-blue | 本页只改用途与备注；油量、收款、欠款回订单详情修改。 | 37, 815.75, 316, 91.53 | 13px/400/20.15px | #426B80 / #E9F1F5 | 12px / 0px #426B80 / 0px #426B80 | 12px 14px 12px 14px / 0px 0px 0px 0px / normal |
| S30-N038 strong . | 订单金额从订单修改 | 51, 827.75, 288, 23.25 | 15px/600/23.25px | #426B80 / rgba(0, 0, 0, 0) | 0px / 0px #426B80 / 0px #426B80 | 0px 0px 0px 0px / 0px 0px 4px 0px / normal |
| S30-N039 div .ja-actions |  | 37, 923.28, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S30-N040 button .ja-btn cursor-interaction ja-wide | 打开关联订单 | 37, 923.28, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S30-N041 details .ja-panel |  | 19, 1001.28, 352, 52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S30-N042 summary .cursor-interaction | 修改记录 | 37, 1001.28, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S30-N043 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1073.28, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S31 UI-21 财务 / 记一笔

PDF 68 页原图、69 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/31-finance-ledger-add.png；图 SHA256 1f677420c42c3191749fa8622712a76525e3398a67de4fe375b83f69ed605f76。

状态：{"role":"finance","page":"ledger-add","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
记一笔
··· | ◉
财务工作区
记一笔
线下收支登记，不发起支付
收支与金额
收入
支出
金额（元）
用途
补充信息
发生日期
发生时间
关联门店
选填
备注
选填
保存账目
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S31-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S31-E02 | 收入 | button/button | 37, 244.3, 56, 44 | {"data-pick":"direction","data-value":"income","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S31-E03 | 支出 | button/button | 100, 244.3, 56, 44 | {"data-pick":"direction","data-value":"expense","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S31-E04 | 金额（元） | input/number | 37, 331, 316, 48.8 | {"data-field":"amount"} | {"value":"","placeholder":"必填","disabled":false,"checked":null,"open":null} |
| S31-E05 | 用途 | input/text | 37, 424.5, 316, 48.8 | {"data-field":"category"} | {"value":"","placeholder":"例如：运输费","disabled":false,"checked":null,"open":null} |
| S31-E06 | 发生日期 | input/date | 37, 589.5, 316, 50.8 | {"data-field":"date"} | {"value":"2026-09-28","placeholder":"","disabled":false,"checked":null,"open":null} |
| S31-E07 | 发生时间 | input/time | 37, 685, 316, 50.8 | {"data-field":"time"} | {"value":"09:40","placeholder":"","disabled":false,"checked":null,"open":null} |
| S31-E08 | 关联门店 选填 | input/text | 37, 780.5, 316, 48.8 | {"data-field":"shop"} | {"value":"","placeholder":"名称或地址","disabled":false,"checked":null,"open":null} |
| S31-E09 | 备注 选填 | textarea/textarea | 37, 873.9, 316, 83 | {"data-field":"remark"} | {"value":"","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S31-E10 | 保存账目 | button/button | 37, 1006.9, 316, 46 | {"data-action":"save-ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S31-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1134.53 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S31-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S31-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S31-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N005 span .ja-chrome-label | 记一笔 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S31-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S31-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S31-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S31-N010 h1 . | 记一笔 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N011 p .ja-hero-sub | 线下收支登记，不发起支付 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S31-N012 main .ja-body |  | 1, 188.83, 388, 902.11 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S31-N013 section .ja-panel  |  | 19, 188.83, 352, 302.47 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S31-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S31-N015 h2 . | 收支与金额 | 37, 206.83, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N016 div .ja-switches |  | 37, 244.33, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S31-N017 button .ja-choice cursor-interaction | 收入 | 37, 244.33, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S31-N018 button .ja-choice cursor-interaction | 支出 | 100, 244.33, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S31-N019 label .ja-field |  | 37, 302.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S31-N020 span . | 金额（元） | 37, 302.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N021 input . |  | 37, 331.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S31-N022 label .ja-field |  | 37, 395.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S31-N023 span . | 用途 | 37, 395.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N024 input . |  | 37, 424.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S31-N025 section .ja-panel  |  | 19, 505.3, 352, 469.64 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S31-N026 div .ja-panel-title |  | 37, 523.3, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S31-N027 h2 . | 补充信息 | 37, 523.3, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N028 label .ja-field |  | 37, 560.8, 316, 79.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S31-N029 span . | 发生日期 | 37, 560.8, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N030 input . |  | 37, 589.48, 316, 50.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S31-N031 label .ja-field |  | 37, 656.28, 316, 79.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S31-N032 span . | 发生时间 | 37, 656.28, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N033 input . |  | 37, 684.97, 316, 50.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S31-N034 label .ja-field |  | 37, 751.77, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S31-N035 span . | 关联门店 | 37, 751.77, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N036 em . | 选填 | 96.86, 754.77, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N037 input . |  | 37, 780.45, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S31-N038 label .ja-field |  | 37, 845.25, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S31-N039 span . | 备注 | 37, 845.25, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N040 em . | 选填 | 68.86, 848.25, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S31-N041 textarea . |  | 37, 873.94, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S31-N042 section .ja-panel  |  | 19, 988.94, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S31-N043 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存账目 | 37, 1006.94, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S31-N044 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1090.94, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S32 UI-22 财务 / 待确认账目

PDF 70 页原图、71 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/32-finance-pending.png；图 SHA256 d92788a3f9d85b3f89c82e8fec9187834755bc9117cff21aebfa5c9c004f6f35。

状态：{"role":"finance","page":"pending","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
待确认账目
··· | ◉
财务工作区
待确认账目
只读核对 · 由管理员确认
最新待确认
待确认
门店
阿陈面馆
实际油量
200 升
实际收款
¥960
本次欠款
¥240
看订单
其余待确认
设备维护
手工账 · 9 月 28 日
−¥280
海边餐馆
订单账 · 9 月 27 日
+¥1,800
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S32-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S32-E02 | 看订单 | button/button | 37, 477.3, 316, 46 | {"data-go":"order-detail","data-order":"o3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S32-N001 article .ja-phone ja-layer |  | 0, 0, 390, 831.92 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S32-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S32-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S32-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N005 span .ja-chrome-label | 待确认账目 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S32-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S32-N008 span .ja-eyebrow | 财务工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S32-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S32-N010 h1 . | 待确认账目 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N011 p .ja-hero-sub | 只读核对 · 由管理员确认 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S32-N012 main .ja-body |  | 1, 188.83, 388, 599.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S32-N013 section .ja-panel  |  | 19, 188.83, 352, 352.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S32-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S32-N015 h2 . | 最新待确认 | 37, 206.83, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N016 span .ja-tag ja-tag-warn | 待确认 | 37, 244.33, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S32-N017 dl .ja-data |  | 37, 285.33, 316, 176 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S32-N018 div . |  | 37, 285.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S32-N019 dt . | 门店 | 37, 295.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N020 dd . | 阿陈面馆 | 139, 295.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N021 div . |  | 37, 329.58, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S32-N022 dt . | 实际油量 | 37, 339.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N023 dd . | 200 升 | 139, 339.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N024 div . |  | 37, 373.83, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S32-N025 dt . | 实际收款 | 37, 383.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N026 dd . | ¥960 | 139, 383.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N027 div . |  | 37, 418.08, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S32-N028 dt . | 本次欠款 | 37, 428.08, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N029 dd . |  | 139, 428.08, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N030 span .ja-red | ¥240 | 320.66, 429.08, 32.34, 20 | 15px/400/23.25px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N031 div .ja-actions |  | 37, 477.33, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S32-N032 button .ja-btn cursor-interaction  | 看订单 | 37, 477.33, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S32-N033 section .ja-panel  |  | 19, 555.33, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S32-N034 div .ja-panel-title |  | 37, 573.33, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S32-N035 h2 . | 其余待确认 | 37, 573.33, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N036 div .ja-row  |  | 37, 610.83, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S32-N037 div .ja-row-main |  | 37, 622.83, 261.39, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N038 strong . | 设备维护 | 37, 622.83, 261.39, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N039 small . | 手工账 · 9 月 28 日 | 37, 650.08, 261.39, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S32-N040 div .ja-row-end | −¥280 | 310.39, 633.83, 42.61, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N041 div .ja-row  |  | 37, 681.08, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S32-N042 div .ja-row-main |  | 37, 693.08, 250.05, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N043 strong . | 海边餐馆 | 37, 693.08, 250.05, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N044 small . | 订单账 · 9 月 27 日 | 37, 720.33, 250.05, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S32-N045 div .ja-row-end | +¥1,800 | 299.05, 704.08, 53.95, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S32-N046 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 788.33, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S33 UI-10 老板 / 进入

PDF 72 页原图、73 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/33-boss-enter.png；图 SHA256 1449fe2448c90f540d35cd758a80e21692422d7d0a33e604b85c96221b1c5fab。

状态：{"role":"boss","page":"enter","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
进入
··· | ◉
老板工作区
磊记
服务与记录，清楚有序
磊记 · 磊城
以微信身份进入，按已有权限显示页面。
微信身份进入
这里不让用户自行选择管理身份。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S33-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S33-E02 | 微信身份进入 | button/button | 37, 362.5, 316, 46 | {"data-go":"register"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S33-N001 article .ja-phone ja-layer |  | 0, 0, 390, 690 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S33-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S33-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S33-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S33-N005 span .ja-chrome-label | 进入 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S33-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S33-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S33-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S33-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S33-N010 h1 . | 磊记 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S33-N011 p .ja-hero-sub | 服务与记录，清楚有序 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S33-N012 main .ja-body |  | 1, 188.83, 388, 340 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S33-N013 section .ja-panel  |  | 19, 188.83, 352, 140.06 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S33-N014 span .ja-chrome-label js-brand-light | 磊记 · 磊城 | 37, 207.83, 62.3, 17 | 13px/500/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S33-N015 p .ja-note | 以微信身份进入，按已有权限显示页面。 | 37, 236.97, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S33-N016 section .ja-panel  |  | 19, 342.89, 352, 165.94 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S33-N017 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 微信身份进入 | 37, 360.89, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S33-N018 p .ja-note | 这里不让用户自行选择管理身份。 | 37, 416.89, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S33-N019 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 528.83, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S34 UI-11 老板 / 完善资料

PDF 74 页原图、75 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/34-boss-register.png；图 SHA256 59d94668f64ea771047b0696aa00280a34c4b4d05a10209e506ebfa9ff663a81。

状态：{"role":"boss","page":"register","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完善资料
··· | ◉
老板工作区
完善资料
只登记服务需要的信息
基本资料
门店 / 姓名
手机号
选填
门店地址
选填
容器容量
选填
服务归属
磊城代理
默认代理
默认
人员角色由管理员指定。
完成登记
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S34-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S34-E02 | 门店 / 姓名 | input/text | 37, 273, 316, 48.8 | {"data-field":"name"} | {"value":"","placeholder":"例如：老李饭店","disabled":false,"checked":null,"open":null} |
| S34-E03 | 手机号 选填 | input/tel | 37, 366.5, 316, 48.8 | {"data-field":"phone"} | {"value":"","placeholder":"11 位手机号","disabled":false,"checked":null,"open":null} |
| S34-E04 | 门店地址 选填 | input/text | 37, 460, 316, 48.8 | {"data-field":"address"} | {"value":"","placeholder":"选填","disabled":false,"checked":null,"open":null} |
| S34-E05 | 容器容量 选填 | input/number | 37, 553.5, 316, 48.8 | {"data-field":"capacity"} | {"value":"","placeholder":"单位：升","disabled":false,"checked":null,"open":null} |
| S34-E06 | 完成登记 | button/button | 37, 840.2, 316, 46 | {"data-action":"register-save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S34-N001 article .ja-phone ja-layer |  | 0, 0, 390, 967.75 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S34-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S34-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S34-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N005 span .ja-chrome-label | 完善资料 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S34-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S34-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S34-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S34-N010 h1 . | 完善资料 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N011 p .ja-hero-sub | 只登记服务需要的信息 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S34-N012 main .ja-body |  | 1, 188.83, 388, 735.33 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S34-N013 section .ja-panel  |  | 19, 188.83, 352, 431.44 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S34-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S34-N015 h2 . | 基本资料 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S34-N017 span . | 门店 / 姓名 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S34-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S34-N020 span . | 手机号 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N021 em . | 选填 | 82.86, 340.81, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N022 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S34-N023 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S34-N024 span . | 门店地址 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N025 em . | 选填 | 96.86, 434.3, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N026 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S34-N027 label .ja-field |  | 37, 524.78, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S34-N028 span . | 容器容量 | 37, 524.78, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N029 em . | 选填 | 96.86, 527.78, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N030 input . |  | 37, 553.47, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S34-N031 section .ja-panel  |  | 19, 634.27, 352, 173.89 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S34-N032 div .ja-panel-title |  | 37, 652.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S34-N033 h2 . | 服务归属 | 37, 652.27, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N034 div .ja-row  |  | 37, 689.77, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S34-N035 div .ja-row-main |  | 37, 701.77, 274, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N036 strong . | 磊城代理 | 37, 701.77, 274, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N037 small . | 默认代理 | 37, 729.02, 274, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S34-N038 div .ja-row-end | 默认 | 323, 712.77, 30, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S34-N039 p .ja-note | 人员角色由管理员指定。 | 37, 770.02, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S34-N040 section .ja-panel  |  | 19, 822.16, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S34-N041 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 完成登记 | 37, 840.16, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S34-N042 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 924.16, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S35 UI-15 老板 / 订单详情

PDF 76 页原图、77 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/35-boss-order-detail.png；图 SHA256 88cdd0005c44e0323c16f6ad476dea3817b20c2dc2cd4584b4554fc18781ef60。

状态：{"role":"boss","page":"order-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
订单详情
··· | ◉
老板工作区
老李饭店
加油申报 · 示例 O1
待接单
申请油量
500 升
预约时间
今天上午
门店地址
示例门店 · 城厢区
订单备注
请从后门进入
操作
编辑信息
接单
内部备注与信息项
到店前先联系。
补充联系人
店内经理
处理记录
终止订单
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S35-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S35-E02 | 编辑信息 | button/button | 37, 530.3, 153, 46 | {"data-go":"order-edit"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S35-E03 | 接单 | button/button | 200, 530.3, 153, 46 | {"data-action":"accept"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S35-E04 | 内部备注与信息项 | summary/ | 37, 608.3, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S35-E05 | 处理记录 | summary/ | 37, 788.8, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S35-E06 | 终止订单 | button/button | 37, 872.8, 316, 46 | {"data-action":"ask-terminate"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S35-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1000.42 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S35-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S35-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S35-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N005 span .ja-chrome-label | 订单详情 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S35-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S35-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S35-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S35-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N011 p .ja-hero-sub | 加油申报 · 示例 O1 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S35-N012 main .ja-body |  | 1, 188.83, 388, 768 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S35-N013 section .ja-panel  |  | 19, 188.83, 352, 268 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S35-N014 span .ja-tag ja-tag-warn | 待接单 | 37, 206.83, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S35-N015 dl .ja-data |  | 37, 247.83, 316, 176 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S35-N016 div . |  | 37, 247.83, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S35-N017 dt . | 申请油量 | 37, 257.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N018 dd . | 500 升 | 139, 257.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N019 div . |  | 37, 292.08, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S35-N020 dt . | 预约时间 | 37, 302.08, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N021 dd . | 今天上午 | 139, 302.08, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N022 div . |  | 37, 336.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S35-N023 dt . | 门店地址 | 37, 346.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N024 dd . | 示例门店 · 城厢区 | 139, 346.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N025 div . |  | 37, 380.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S35-N026 dt . | 订单备注 | 37, 390.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N027 dd . | 请从后门进入 | 139, 390.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N028 section .ja-panel  |  | 19, 470.83, 352, 123.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S35-N029 div .ja-panel-title |  | 37, 488.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S35-N030 h2 . | 操作 | 37, 488.83, 34, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N031 div .ja-actions |  | 37, 530.33, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S35-N032 button .ja-btn cursor-interaction  | 编辑信息 | 37, 530.33, 153, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S35-N033 button .ja-btn cursor-interaction ja-btn-primary | 接单 | 200, 530.33, 153, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S35-N034 details .ja-panel |  | 19, 608.33, 352, 166.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S35-N035 summary .cursor-interaction | 内部备注与信息项 | 37, 608.33, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S35-N036 div .ja-detail-content |  | 37, 660.33, 316, 114.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S35-N037 p . | 到店前先联系。 | 37, 660.33, 316, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N038 dl .ja-data |  | 37, 698.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S35-N039 div . |  | 37, 698.58, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S35-N040 dt . | 补充联系人 | 37, 708.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N041 dd . | 店内经理 | 139, 708.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S35-N042 details .ja-panel |  | 19, 788.83, 352, 52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S35-N043 summary .cursor-interaction | 处理记录 | 37, 788.83, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S35-N044 section .ja-panel  |  | 19, 854.83, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S35-N045 button .ja-btn cursor-interaction ja-btn-danger ja-wide | 终止订单 | 37, 872.83, 316, 46 | 15px/400/23.25px | #C5221F / #FFFFFF | 12px / 1px #C5221F / 1px #C5221F | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S35-N046 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 956.83, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S36 UI-16 老板 / 编辑订单

PDF 78 页原图、79 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/36-boss-order-edit.png；图 SHA256 cf2babf80d831a9fcef18b98a11901b7448fcc53348d282871519a1a8d299c80。

状态：{"role":"boss","page":"order-edit","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
编辑订单
··· | ◉
老板工作区
编辑订单
老李饭店
业务信息
预约时间
加油量
收款金额
欠款金额
备注与补充信息
订单备注
选填
信息项名称
信息项内容
保存修改
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S36-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S36-E02 | 预约时间 | input/text | 37, 273, 316, 48.8 | {"data-field":"expect"} | {"value":"今天上午","placeholder":"","disabled":false,"checked":null,"open":null} |
| S36-E03 | 加油量 | input/number | 37, 366.5, 316, 48.8 | {"data-field":"amount"} | {"value":"500","placeholder":"","disabled":false,"checked":null,"open":null} |
| S36-E04 | 收款金额 | input/number | 37, 460, 316, 48.8 | {"data-field":"paid"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S36-E05 | 欠款金额 | input/number | 37, 553.5, 316, 48.8 | {"data-field":"debt"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S36-E06 | 订单备注 选填 | textarea/textarea | 37, 718.5, 316, 83 | {"data-field":"remark"} | {"value":"请从后门进入","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S36-E07 | 信息项名称 | input/text | 37, 846.1, 316, 48.8 | {"data-field":"key"} | {"value":"补充联系人","placeholder":"","disabled":false,"checked":null,"open":null} |
| S36-E08 | 信息项内容 | input/text | 37, 939.6, 316, 48.8 | {"data-field":"value"} | {"value":"店内经理","placeholder":"","disabled":false,"checked":null,"open":null} |
| S36-E09 | 保存修改 | button/button | 37, 1038.4, 316, 46 | {"data-action":"save-order"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S36-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1166.02 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S36-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S36-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S36-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N005 span .ja-chrome-label | 编辑订单 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S36-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S36-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S36-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S36-N010 h1 . | 编辑订单 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N011 p .ja-hero-sub | 老李饭店 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S36-N012 main .ja-body |  | 1, 188.83, 388, 933.59 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S36-N013 section .ja-panel  |  | 19, 188.83, 352, 431.44 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S36-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S36-N015 h2 . | 业务信息 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S36-N017 span . | 预约时间 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S36-N020 span . | 加油量 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N021 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N022 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S36-N023 span . | 收款金额 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N024 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N025 label .ja-field |  | 37, 524.78, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S36-N026 span . | 欠款金额 | 37, 524.78, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N027 input . |  | 37, 553.47, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N028 section .ja-panel  |  | 19, 634.27, 352, 372.16 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S36-N029 div .ja-panel-title |  | 37, 652.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S36-N030 h2 . | 备注与补充信息 | 37, 652.27, 119, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N031 label .ja-field |  | 37, 689.77, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S36-N032 span . | 订单备注 | 37, 689.77, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N033 em . | 选填 | 96.86, 692.77, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N034 textarea . | 请从后门进入 | 37, 718.45, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N035 label .ja-field |  | 37, 817.45, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S36-N036 span . | 信息项名称 | 37, 817.45, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N037 input . |  | 37, 846.14, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N038 label .ja-field |  | 37, 910.94, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S36-N039 span . | 信息项内容 | 37, 910.94, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S36-N040 input . |  | 37, 939.63, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S36-N041 section .ja-panel  |  | 19, 1020.42, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S36-N042 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存修改 | 37, 1038.42, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S36-N043 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1122.42, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S37 UI-17 老板 / 完成并记账

PDF 80 页原图、81 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/37-boss-complete.png；图 SHA256 86771697fd22107f3bb527b3c6db50e5804c2da6c9f8af7c6ce74e263b05c848。

状态：{"role":"boss","page":"complete","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
完成并记账
··· | ◉
老板工作区
完成并记账
老李饭店 · 加油
实际发生
实际油量
实际收款
本次欠款
收款方式
现金
转账
挂账
实际收款
¥3,000
本次欠款
¥0
合计
¥3,000
确认完成并记账
管理员确认后入账。
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S37-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S37-E02 | 实际油量 | input/number | 37, 273, 316, 48.8 | {"data-field":"amount"} | {"value":"500","placeholder":"","disabled":false,"checked":null,"open":null} |
| S37-E03 | 实际收款 | input/number | 37, 366.5, 316, 48.8 | {"data-field":"paid"} | {"value":"3000","placeholder":"","disabled":false,"checked":null,"open":null} |
| S37-E04 | 本次欠款 | input/number | 37, 460, 316, 48.8 | {"data-field":"debt"} | {"value":"0","placeholder":"","disabled":false,"checked":null,"open":null} |
| S37-E05 | 现金 | button/button | 37, 596.3, 56, 44 | {"data-pick":"pay","data-value":"cash","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S37-E06 | 转账 | button/button | 100, 596.3, 56, 44 | {"data-pick":"pay","data-value":"transfer","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S37-E07 | 挂账 | button/button | 163, 596.3, 56, 44 | {"data-pick":"pay","data-value":"credit","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S37-E08 | 确认完成并记账 | button/button | 37, 852, 316, 46 | {"data-action":"finish"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S37-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1009.77 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S37-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S37-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S37-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N005 span .ja-chrome-label | 完成并记账 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S37-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S37-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S37-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S37-N010 h1 . | 完成并记账 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N011 p .ja-hero-sub | 老李饭店 · 加油 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S37-N012 main .ja-body |  | 1, 188.83, 388, 777.34 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S37-N013 section .ja-panel  |  | 19, 188.83, 352, 337.95 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S37-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S37-N015 h2 . | 实际发生 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N016 label .ja-field |  | 37, 244.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S37-N017 span . | 实际油量 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N018 input . |  | 37, 273.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S37-N019 label .ja-field |  | 37, 337.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S37-N020 span . | 实际收款 | 37, 337.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N021 input . |  | 37, 366.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S37-N022 label .ja-field |  | 37, 431.3, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S37-N023 span . | 本次欠款 | 37, 431.3, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N024 input . |  | 37, 459.98, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S37-N025 section .ja-panel  |  | 19, 540.78, 352, 279.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S37-N026 div .ja-panel-title |  | 37, 558.78, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S37-N027 h2 . | 收款方式 | 37, 558.78, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N028 div .ja-switches |  | 37, 596.28, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S37-N029 button .ja-choice cursor-interaction | 现金 | 37, 596.28, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S37-N030 button .ja-choice cursor-interaction | 转账 | 100, 596.28, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S37-N031 button .ja-choice cursor-interaction | 挂账 | 163, 596.28, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S37-N032 div . |  | 37, 655.28, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N033 dl .ja-data |  | 37, 655.28, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S37-N034 div . |  | 37, 655.28, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S37-N035 dt . | 实际收款 | 37, 665.28, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N036 dd . | ¥3,000 | 139, 665.28, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N037 div . |  | 37, 699.53, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S37-N038 dt . | 本次欠款 | 37, 709.53, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N039 dd . | ¥0 | 139, 709.53, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N040 div . |  | 37, 743.78, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S37-N041 dt . | 合计 | 37, 753.78, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N042 dd . | ¥3,000 | 139, 753.78, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S37-N043 section .ja-panel  |  | 19, 834.03, 352, 112.14 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S37-N044 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 确认完成并记账 | 37, 852.03, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S37-N045 p .ja-note | 管理员确认后入账。 | 37, 908.03, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S37-N046 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 966.17, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S38 UI-19 老板 / 代理码与二维码

PDF 82 页原图、83 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/38-boss-agent-code.png；图 SHA256 4844d708fe21fa09dd8d08023f4c745957e84284c75a3aa3772a0fc62f0fa112。

状态：{"role":"boss","page":"agent-code","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
代理码与二维码
··· | ◉
老板工作区
磊城代理码
工作时出示 · 只读展示
二维码示意，不可扫描
实际二维码由后台返回
DEMO01
码信息
归属
磊城
有效期
由后台返回
签发与延期
后台管理
刷新显示
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S38-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S38-E02 | 刷新显示 | button/button | 37, 764, 316, 46 | {"data-action":"refresh"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S38-N001 article .ja-phone ja-layer |  | 0, 0, 390, 891.61 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S38-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S38-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S38-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N005 span .ja-chrome-label | 代理码与二维码 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S38-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S38-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S38-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S38-N010 h1 . | 磊城代理码 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N011 p .ja-hero-sub | 工作时出示 · 只读展示 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S38-N012 main .ja-body |  | 1, 188.83, 388, 659.19 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S38-N013 section .ja-panel  |  | 19, 188.83, 352, 355.94 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S38-N014 div .js-code-full |  | 37, 206.83, 316, 239.25 | 15px/400/23.25px | #173E32 / #F1F5F2 | 20px / 0px #173E32 / 0px #173E32 | 27px 27px 27px 27px / 0px 0px 0px 0px / 12px |
| S38-N015 svg .lucide lucide-qr-code |  | 135, 233.83, 120, 120 | 15px/400/23.25px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N016 strong . | 二维码示意，不可扫描 | 120, 365.83, 150, 23.25 | 15px/600/23.25px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N017 small . | 实际二维码由后台返回 | 135, 401.08, 120, 18 | 12px/400/18px | #173E32 / rgba(0, 0, 0, 0) | 0px / 0px #173E32 / 0px #173E32 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N018 div .ja-code | DEMO01 | 37, 446.08, 316, 80.69 | 34px/500/52.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S38-N019 section .ja-panel  |  | 19, 558.77, 352, 269.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S38-N020 div .ja-panel-title |  | 37, 576.77, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S38-N021 h2 . | 码信息 | 37, 576.77, 51, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N022 dl .ja-data |  | 37, 617.27, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S38-N023 div . |  | 37, 617.27, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S38-N024 dt . | 归属 | 37, 627.27, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N025 dd . | 磊城 | 139, 627.27, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N026 div . |  | 37, 661.52, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S38-N027 dt . | 有效期 | 37, 671.52, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N028 dd . | 由后台返回 | 139, 671.52, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N029 div . |  | 37, 705.77, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S38-N030 dt . | 签发与延期 | 37, 715.77, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N031 dd . | 后台管理 | 139, 715.77, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S38-N032 button .ja-btn cursor-interaction ja-wide | 刷新显示 | 37, 764.02, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S38-N033 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 848.02, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S39 UI-20 老板 / 账目详情

PDF 84 页原图、85 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/39-boss-ledger-detail.png；图 SHA256 86a92252d0fc38fcd3ed0d99a6bc551d805dabd419f1afaf153c6ee6f4b426ae。

状态：{"role":"boss","page":"ledger-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
账目详情
··· | ◉
老板工作区
老李饭店
加油 · 订单账 · 已确认
+¥3,000
发生时间
9 月 28 日 09:40
来源
订单完成记录
备注
示例账目
修改内容
用途
备注
选填
保存修改
订单金额从订单修改
本页只改用途与备注；油量、收款、欠款回订单详情修改。
打开关联订单
修改记录
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S39-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S39-E02 | 用途 | input/text | 37, 527.3, 316, 48.8 | {"data-field":"category"} | {"value":"加油","placeholder":"","disabled":false,"checked":null,"open":null} |
| S39-E03 | 备注 选填 | textarea/textarea | 37, 620.8, 316, 83 | {"data-field":"remark"} | {"value":"","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S39-E04 | 保存修改 | button/button | 37, 719.8, 316, 46 | {"data-action":"save"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S39-E05 | 打开关联订单 | button/button | 37, 923.3, 316, 46 | {"data-go":"order-detail","data-order":"o5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S39-E06 | 修改记录 | summary/ | 37, 1001.3, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S39-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1116.88 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S39-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S39-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S39-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N005 span .ja-chrome-label | 账目详情 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S39-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S39-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S39-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S39-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N011 p .ja-hero-sub | 加油 · 订单账 · 已确认 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S39-N012 main .ja-body |  | 1, 188.83, 388, 884.45 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S39-N013 section .ja-panel  |  | 19, 188.83, 352, 240.25 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S39-N014 div .ja-total  | +¥3,000 | 37, 206.83, 316, 42.5 | 34px/500/42.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N015 dl .ja-data |  | 37, 264.33, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S39-N016 div . |  | 37, 264.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S39-N017 dt . | 发生时间 | 37, 274.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N018 dd . | 9 月 28 日 09:40 | 139, 274.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N019 div . |  | 37, 308.58, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S39-N020 dt . | 来源 | 37, 318.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N021 dd . | 订单完成记录 | 139, 318.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N022 div . |  | 37, 352.83, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S39-N023 dt . | 备注 | 37, 362.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N024 dd . | 示例账目 | 139, 362.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N025 section .ja-panel  |  | 19, 443.08, 352, 340.67 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S39-N026 div .ja-panel-title |  | 37, 461.08, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S39-N027 h2 . | 修改内容 | 37, 461.08, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N028 label .ja-field |  | 37, 498.58, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S39-N029 span . | 用途 | 37, 498.58, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N030 input . |  | 37, 527.27, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S39-N031 label .ja-field |  | 37, 592.06, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S39-N032 span . | 备注 | 37, 592.06, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N033 em . | 选填 | 68.86, 595.06, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S39-N034 textarea . |  | 37, 620.75, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S39-N035 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存修改 | 37, 719.75, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S39-N036 section .ja-panel  |  | 19, 797.75, 352, 189.53 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S39-N037 div .ja-alert ja-alert-blue | 本页只改用途与备注；油量、收款、欠款回订单详情修改。 | 37, 815.75, 316, 91.53 | 13px/400/20.15px | #426B80 / #E9F1F5 | 12px / 0px #426B80 / 0px #426B80 | 12px 14px 12px 14px / 0px 0px 0px 0px / normal |
| S39-N038 strong . | 订单金额从订单修改 | 51, 827.75, 288, 23.25 | 15px/600/23.25px | #426B80 / rgba(0, 0, 0, 0) | 0px / 0px #426B80 / 0px #426B80 | 0px 0px 0px 0px / 0px 0px 4px 0px / normal |
| S39-N039 div .ja-actions |  | 37, 923.28, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S39-N040 button .ja-btn cursor-interaction ja-wide | 打开关联订单 | 37, 923.28, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S39-N041 details .ja-panel |  | 19, 1001.28, 352, 52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S39-N042 summary .cursor-interaction | 修改记录 | 37, 1001.28, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S39-N043 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1073.28, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S40 UI-21 老板 / 记一笔

PDF 86 页原图、87 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/40-boss-ledger-add.png；图 SHA256 619730dbd2101c487828335e37e37361ed0aa3cef5b98893f10e99b9145b5164。

状态：{"role":"boss","page":"ledger-add","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
记一笔
··· | ◉
老板工作区
记一笔
线下收支登记，不发起支付
收支与金额
收入
支出
金额（元）
用途
补充信息
发生日期
发生时间
关联门店
选填
备注
选填
保存账目
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S40-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S40-E02 | 收入 | button/button | 37, 244.3, 56, 44 | {"data-pick":"direction","data-value":"income","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S40-E03 | 支出 | button/button | 100, 244.3, 56, 44 | {"data-pick":"direction","data-value":"expense","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S40-E04 | 金额（元） | input/number | 37, 331, 316, 48.8 | {"data-field":"amount"} | {"value":"","placeholder":"必填","disabled":false,"checked":null,"open":null} |
| S40-E05 | 用途 | input/text | 37, 424.5, 316, 48.8 | {"data-field":"category"} | {"value":"","placeholder":"例如：运输费","disabled":false,"checked":null,"open":null} |
| S40-E06 | 发生日期 | input/date | 37, 589.5, 316, 50.8 | {"data-field":"date"} | {"value":"2026-09-28","placeholder":"","disabled":false,"checked":null,"open":null} |
| S40-E07 | 发生时间 | input/time | 37, 685, 316, 50.8 | {"data-field":"time"} | {"value":"09:40","placeholder":"","disabled":false,"checked":null,"open":null} |
| S40-E08 | 关联门店 选填 | input/text | 37, 780.5, 316, 48.8 | {"data-field":"shop"} | {"value":"","placeholder":"名称或地址","disabled":false,"checked":null,"open":null} |
| S40-E09 | 备注 选填 | textarea/textarea | 37, 873.9, 316, 83 | {"data-field":"remark"} | {"value":"","placeholder":"补充说明","disabled":false,"checked":null,"open":null} |
| S40-E10 | 保存账目 | button/button | 37, 1006.9, 316, 46 | {"data-action":"save-ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S40-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1134.53 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S40-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S40-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S40-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N005 span .ja-chrome-label | 记一笔 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S40-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S40-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S40-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S40-N010 h1 . | 记一笔 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N011 p .ja-hero-sub | 线下收支登记，不发起支付 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S40-N012 main .ja-body |  | 1, 188.83, 388, 902.11 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S40-N013 section .ja-panel  |  | 19, 188.83, 352, 302.47 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S40-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S40-N015 h2 . | 收支与金额 | 37, 206.83, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N016 div .ja-switches |  | 37, 244.33, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S40-N017 button .ja-choice cursor-interaction | 收入 | 37, 244.33, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S40-N018 button .ja-choice cursor-interaction | 支出 | 100, 244.33, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S40-N019 label .ja-field |  | 37, 302.33, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S40-N020 span . | 金额（元） | 37, 302.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N021 input . |  | 37, 331.02, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S40-N022 label .ja-field |  | 37, 395.81, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S40-N023 span . | 用途 | 37, 395.81, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N024 input . |  | 37, 424.5, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S40-N025 section .ja-panel  |  | 19, 505.3, 352, 469.64 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S40-N026 div .ja-panel-title |  | 37, 523.3, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S40-N027 h2 . | 补充信息 | 37, 523.3, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N028 label .ja-field |  | 37, 560.8, 316, 79.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S40-N029 span . | 发生日期 | 37, 560.8, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N030 input . |  | 37, 589.48, 316, 50.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S40-N031 label .ja-field |  | 37, 656.28, 316, 79.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S40-N032 span . | 发生时间 | 37, 656.28, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N033 input . |  | 37, 684.97, 316, 50.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S40-N034 label .ja-field |  | 37, 751.77, 316, 77.48 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S40-N035 span . | 关联门店 | 37, 751.77, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N036 em . | 选填 | 96.86, 754.77, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N037 input . |  | 37, 780.45, 316, 48.8 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S40-N038 label .ja-field |  | 37, 845.25, 316, 111.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S40-N039 span . | 备注 | 37, 845.25, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N040 em . | 选填 | 68.86, 848.25, 24, 16 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S40-N041 textarea . |  | 37, 873.94, 316, 83 | 16px/400/24.8px | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S40-N042 section .ja-panel  |  | 19, 988.94, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S40-N043 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 保存账目 | 37, 1006.94, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S40-N044 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1090.94, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S41 UI-22 老板 / 待确认账目

PDF 88 页原图、89 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/41-boss-pending.png；图 SHA256 3ead0f0b48102981ec8d93d20b6201680e21706c65a298711bb99080cf138aac。

状态：{"role":"boss","page":"pending","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
待确认账目
··· | ◉
老板工作区
待确认账目
核对后确认入账
最新待确认
待确认
门店
阿陈面馆
实际油量
200 升
实际收款
¥960
本次欠款
¥240
看订单
确认入账
其余待确认
设备维护
手工账 · 9 月 28 日
−¥280
海边餐馆
订单账 · 9 月 27 日
+¥1,800
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S41-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S41-E02 | 看订单 | button/button | 37, 477.3, 153, 46 | {"data-go":"order-detail","data-order":"o3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S41-E03 | 确认入账 | button/button | 200, 477.3, 153, 46 | {"data-action":"confirm-ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S41-N001 article .ja-phone ja-layer |  | 0, 0, 390, 831.92 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S41-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S41-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S41-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N005 span .ja-chrome-label | 待确认账目 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S41-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S41-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S41-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S41-N010 h1 . | 待确认账目 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N011 p .ja-hero-sub | 核对后确认入账 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S41-N012 main .ja-body |  | 1, 188.83, 388, 599.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S41-N013 section .ja-panel  |  | 19, 188.83, 352, 352.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S41-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S41-N015 h2 . | 最新待确认 | 37, 206.83, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N016 span .ja-tag ja-tag-warn | 待确认 | 37, 244.33, 52, 26 | 12px/500/18px | #936321 / #FFF1D9 | 7px / 0px #936321 / 0px #936321 | 4px 8px 4px 8px / 0px 0px 0px 0px / 5px |
| S41-N017 dl .ja-data |  | 37, 285.33, 316, 176 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S41-N018 div . |  | 37, 285.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S41-N019 dt . | 门店 | 37, 295.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N020 dd . | 阿陈面馆 | 139, 295.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N021 div . |  | 37, 329.58, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S41-N022 dt . | 实际油量 | 37, 339.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N023 dd . | 200 升 | 139, 339.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N024 div . |  | 37, 373.83, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S41-N025 dt . | 实际收款 | 37, 383.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N026 dd . | ¥960 | 139, 383.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N027 div . |  | 37, 418.08, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S41-N028 dt . | 本次欠款 | 37, 428.08, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N029 dd . |  | 139, 428.08, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N030 span .ja-red | ¥240 | 320.66, 429.08, 32.34, 20 | 15px/400/23.25px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N031 div .ja-actions |  | 37, 477.33, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S41-N032 button .ja-btn cursor-interaction  | 看订单 | 37, 477.33, 153, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S41-N033 button .ja-btn cursor-interaction ja-btn-primary | 确认入账 | 200, 477.33, 153, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S41-N034 section .ja-panel  |  | 19, 555.33, 352, 213 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S41-N035 div .ja-panel-title |  | 37, 573.33, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S41-N036 h2 . | 其余待确认 | 37, 573.33, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N037 div .ja-row  |  | 37, 610.83, 316, 70.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S41-N038 div .ja-row-main |  | 37, 622.83, 261.39, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N039 strong . | 设备维护 | 37, 622.83, 261.39, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N040 small . | 手工账 · 9 月 28 日 | 37, 650.08, 261.39, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S41-N041 div .ja-row-end | −¥280 | 310.39, 633.83, 42.61, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N042 div .ja-row  |  | 37, 681.08, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S41-N043 div .ja-row-main |  | 37, 693.08, 250.05, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N044 strong . | 海边餐馆 | 37, 693.08, 250.05, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N045 small . | 订单账 · 9 月 27 日 | 37, 720.33, 250.05, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S41-N046 div .ja-row-end | +¥1,800 | 299.05, 704.08, 53.95, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S41-N047 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 788.33, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S42 UI-23 老板 / 客户详情与统计

PDF 90 页原图、91 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/42-boss-client-detail.png；图 SHA256 9eaf80c0973565bb22e267b7af23e8123999d2ff5f9ee41ca825815819ca2e43。

状态：{"role":"boss","page":"client-detail","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
客户详情与统计
··· | ◉
老板工作区
老李饭店
9 月消费金额
¥28,800
客户详情 · 磊城
消费笔数
8 笔
订单加油量
4,800 升
当前欠款
240
消费趋势
本月 · 按日
本年 · 按月
示例：2026 年 9 月
消费金额
元
日期
0
2,000
4,000
1日
11日
20日
30日
点选日期读数
2026-09-28（截至9月28日）：消费金额 3,600 元
查看文字数据
示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。
9 月收款与挂账
9 月消费
¥28,800
对应订单实收
¥28,560
对应订单原始欠款
¥240
已确认口径：有效订单实收加原始欠款；回收不重复计消费。当前欠款为当前时点。此处为9月示例对账。
客户资料
门店
老李饭店
地址
示例门店 · 城厢区
手机号
未提供
归属
磊城
角色
客户
状态
正常
最近记录
加油 · 已确认
9 月 28 日 · 600 升
¥3,600
客户管理操作
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S42-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S42-E02 | 本月 · 按日 | button/button | 37, 431.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"month","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S42-E03 | 本年 · 按月 | button/button | 141.5, 431.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"year","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S42-E04 | 消费金额 | button/button | 37, 515.8, 76, 44 | {"data-series-toggle":"spend","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S42-E05 | rect | rect/ | 101, 582.8, 242, 148 | {"data-chart-hit":"true"} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":null} |
| S42-E06 | 趋势日期 | select/select-one | 37, 806, 316, 44 | {"data-chart-date":"true","aria-label":"趋势日期"} | {"value":"27","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S42-E07 | 查看文字数据 | summary/ | 37, 906, 104, 44 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S42-E08 | 客户资料 | summary/ | 37, 1329.9, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S42-E09 | 客户管理操作 | button/button | 37, 1883.2, 316, 46 | {"data-go":"manage"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S42-N001 article .ja-phone ja-layer |  | 0, 0, 390, 2010.77 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S42-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S42-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S42-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N005 span .ja-chrome-label | 客户详情与统计 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S42-N007 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S42-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S42-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S42-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N011 span .ja-eyebrow | 9 月消费金额 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S42-N012 div .ja-hero-value | ¥28,800 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S42-N013 p .ja-hero-sub | 客户详情 · 磊城 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S42-N014 main .ja-body |  | 1, 280.17, 388, 1687 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S42-N015 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S42-N016 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S42-N017 span . | 消费笔数 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N018 strong . | 8 笔 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S42-N019 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S42-N020 span . | 订单加油量 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N021 strong . | 4,800 升 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S42-N022 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S42-N023 span . | 当前欠款 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N024 strong . |  | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S42-N025 span .ja-red | 240 | 269, 319.77, 31.66, 26 | 19px/500/29.45px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N026 section .ja-panel  |  | 19, 376.2, 352, 642.06 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S42-N027 div .ja-panel-title |  | 37, 394.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S42-N028 h2 . | 消费趋势 | 37, 394.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N029 div .js-chart-period |  | 37, 431.7, 316, 72.14 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S42-N030 div .ja-switches |  | 37, 431.7, 201.97, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S42-N031 button .ja-choice cursor-interaction | 本月 · 按日 | 37, 431.7, 97.48, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S42-N032 button .ja-choice cursor-interaction | 本年 · 按月 | 141.48, 431.7, 97.48, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S42-N033 span .js-brief | 示例：2026 年 9 月 | 37, 483.7, 110.73, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N034 figure .js-customer-chart |  | 37, 515.84, 316, 484.42 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N035 div .js-chart-legend |  | 37, 515.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px 12px |
| S42-N036 button .cursor-interaction | 消费金额 | 37, 515.84, 76, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S42-N037 span .js-line-key  |  | 37, 536.34, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 3px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N038 div .js-customer-plot |  | 37, 559.84, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N039 svg .js-line-svg |  | 37, 559.84, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N040 text .axis-title | 元 | 100, 560.84, 14, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N041 text .axis-title | 日期 | 319, 753.84, 24, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N042 text . | 0 | 86.53, 721.84, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N043 text . | 2,000 | 64.52, 647.84, 29.01, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N044 text . | 4,000 | 63.52, 573.84, 30.01, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N045 text . | 1日 | 101, 735.84, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N046 text . | 11日 | 171.98, 735.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N047 text . | 20日 | 247.08, 735.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N048 text . | 30日 | 318.06, 735.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N049 label .js-point-selector | 点选日期读数 | 37, 779.84, 316, 70.14 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 6px |
| S42-N050 select . |  | 37, 805.98, 316, 44 | 16px/400/normal | #203129 / #FFFFFF | 8px / 1px #84988C / 1px #84988C | 8px 8px 8px 8px / 0px 0px 0px 0px / normal |
| S42-N051 div .js-point-readout | 2026-09-28（截至9月28日）：消费金额 3,600 元 | 37, 849.98, 316, 56 | 14px/400/23.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / normal |
| S42-N052 details . |  | 37, 905.98, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N053 summary .js-inline-action cursor-interaction | 查看文字数据 | 37, 905.98, 104, 44 | 14px/400/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S42-N054 figcaption .ja-note | 示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。 | 37, 959.98, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S42-N055 section .ja-panel  |  | 19, 1032.27, 352, 283.66 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S42-N056 div .ja-panel-title |  | 37, 1050.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S42-N057 h2 . | 9 月收款与挂账 | 37, 1050.27, 116.17, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N058 dl .ja-data |  | 37, 1090.77, 316, 151.88 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S42-N059 div . |  | 37, 1090.77, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N060 dt . | 9 月消费 | 37, 1100.77, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N061 dd . | ¥28,800 | 139, 1100.77, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N062 div . |  | 37, 1135.02, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N063 dt . | 对应订单实收 | 37, 1145.02, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N064 dd . | ¥28,560 | 139, 1145.02, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N065 div . |  | 37, 1179.27, 316, 63.38 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N066 dt . | 对应订单原始欠款 | 37, 1189.27, 92, 43.38 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N067 dd . |  | 139, 1189.27, 214, 43.38 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N068 span .ja-red | ¥240 | 320.66, 1190.27, 32.34, 20 | 15px/400/23.25px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N069 p .ja-note | 已确认口径：有效订单实收加原始欠款；回收不重复计消费。当前欠款为当前时点。此处为9月示例对账。 | 37, 1257.64, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S42-N070 details .ja-panel |  | 19, 1329.92, 352, 364.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S42-N071 summary .cursor-interaction | 客户资料 | 37, 1329.92, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S42-N072 div .ja-detail-content |  | 37, 1396.92, 316, 297.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S42-N073 dl .ja-data |  | 37, 1396.92, 316, 264.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S42-N074 div . |  | 37, 1396.92, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N075 dt . | 门店 | 37, 1406.92, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N076 dd . | 老李饭店 | 139, 1406.92, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N077 div . |  | 37, 1441.17, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N078 dt . | 地址 | 37, 1451.17, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N079 dd . | 示例门店 · 城厢区 | 139, 1451.17, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N080 div . |  | 37, 1485.42, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N081 dt . | 手机号 | 37, 1495.42, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N082 dd . | 未提供 | 139, 1495.42, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N083 div . |  | 37, 1529.67, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N084 dt . | 归属 | 37, 1539.67, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N085 dd . | 磊城 | 139, 1539.67, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N086 div . |  | 37, 1573.92, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N087 dt . | 角色 | 37, 1583.92, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N088 dd . | 客户 | 139, 1583.92, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N089 div . |  | 37, 1618.17, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S42-N090 dt . | 状态 | 37, 1628.17, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N091 dd . | 正常 | 139, 1628.17, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N092 section .ja-panel  |  | 19, 1708.42, 352, 142.75 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S42-N093 div .ja-panel-title |  | 37, 1726.42, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S42-N094 h2 . | 最近记录 | 37, 1726.42, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N095 div .ja-row  |  | 37, 1763.92, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S42-N096 div .ja-row-main |  | 37, 1775.92, 260.31, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N097 strong . | 加油 · 已确认 | 37, 1775.92, 260.31, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N098 small . | 9 月 28 日 · 600 升 | 37, 1803.17, 260.31, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S42-N099 div .ja-row-end | ¥3,600 | 309.31, 1786.92, 43.69, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S42-N100 section .ja-panel  |  | 19, 1865.17, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S42-N101 button .ja-btn cursor-interaction ja-wide | 客户管理操作 | 37, 1883.17, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S42-N102 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1967.17, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

### 折线示例数据（展示元，非 API 分）

| 日期 | 已发生/未结束 | 人数 | 新增注册 | 消费元 |
| --- | --- | --- | --- | --- |
| 2026-09-01 | true/false | 1 | 0 | 3600 |
| 2026-09-02 | true/false | 0 | 0 | 0 |
| 2026-09-03 | true/false | 0 | 0 | 0 |
| 2026-09-04 | true/false | 0 | 0 | 0 |
| 2026-09-05 | true/false | 1 | 1 | 3600 |
| 2026-09-06 | true/false | 0 | 0 | 0 |
| 2026-09-07 | true/false | 0 | 0 | 0 |
| 2026-09-08 | true/false | 0 | 0 | 0 |
| 2026-09-09 | true/false | 1 | 0 | 3600 |
| 2026-09-10 | true/false | 0 | 1 | 0 |
| 2026-09-11 | true/false | 0 | 0 | 0 |
| 2026-09-12 | true/false | 0 | 1 | 0 |
| 2026-09-13 | true/false | 1 | 0 | 3600 |
| 2026-09-14 | true/false | 0 | 0 | 0 |
| 2026-09-15 | true/false | 0 | 0 | 0 |
| 2026-09-16 | true/false | 1 | 0 | 3600 |
| 2026-09-17 | true/false | 0 | 0 | 0 |
| 2026-09-18 | true/false | 0 | 1 | 0 |
| 2026-09-19 | true/false | 0 | 0 | 0 |
| 2026-09-20 | true/false | 1 | 0 | 3600 |
| 2026-09-21 | true/false | 0 | 0 | 0 |
| 2026-09-22 | true/false | 0 | 0 | 0 |
| 2026-09-23 | true/false | 0 | 0 | 0 |
| 2026-09-24 | true/false | 1 | 1 | 3600 |
| 2026-09-25 | true/false | 0 | 0 | 0 |
| 2026-09-26 | true/false | 0 | 0 | 0 |
| 2026-09-27 | true/false | 0 | 0 | 0 |
| 2026-09-28 | true/true | 1 | 0 | 3600 |
| 2026-09-29 | false/false | null | null | null |
| 2026-09-30 | false/false | null | null | null |

图形描述：客户消费折线图；可点选日期或使用下方日期选择器。

## S43 UI-24 老板 / 归属申请

PDF 92 页原图、93 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/43-boss-transfer.png；图 SHA256 6aa1f22eeb22b6260c7cf2fa567de8615ea884074e84aaa2884b597639829e6c。

状态：{"role":"boss","page":"transfer","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
归属申请
··· | ◉
老板工作区
归属申请
目标代理接受后生效
新街食堂
原归属
示例旧代理
目标归属
磊城
申请时间
9 月 28 日 12:30
历史数据不迁移
接受只改变后续归属。
接受申请
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S43-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S43-E02 | 接受申请 | button/button | 37, 481.5, 316, 46 | {"data-action":"ask-transfer"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S43-N001 article .ja-phone ja-layer |  | 0, 0, 390, 690 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S43-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S43-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S43-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N005 span .ja-chrome-label | 归属申请 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S43-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S43-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S43-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S43-N010 h1 . | 归属申请 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N011 p .ja-hero-sub | 目标代理接受后生效 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S43-N012 main .ja-body |  | 1, 188.83, 388, 376.64 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S43-N013 section .ja-panel  |  | 19, 188.83, 352, 356.64 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S43-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S43-N015 h2 . | 新街食堂 | 37, 206.83, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N016 dl .ja-data |  | 37, 247.33, 316, 131.75 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S43-N017 div . |  | 37, 247.33, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S43-N018 dt . | 原归属 | 37, 257.33, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N019 dd . | 示例旧代理 | 139, 257.33, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N020 div . |  | 37, 291.58, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S43-N021 dt . | 目标归属 | 37, 301.58, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N022 dd . | 磊城 | 139, 301.58, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N023 div . |  | 37, 335.83, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S43-N024 dt . | 申请时间 | 37, 345.83, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N025 dd . | 9 月 28 日 12:30 | 139, 345.83, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S43-N026 div .ja-alert ja-alert-blue | 接受只改变后续归属。 | 37, 394.08, 316, 71.39 | 13px/400/20.15px | #426B80 / #E9F1F5 | 12px / 0px #426B80 / 0px #426B80 | 12px 14px 12px 14px / 0px 0px 0px 0px / normal |
| S43-N027 strong . | 历史数据不迁移 | 51, 406.08, 288, 23.25 | 15px/600/23.25px | #426B80 / rgba(0, 0, 0, 0) | 0px / 0px #426B80 / 0px #426B80 | 0px 0px 0px 0px / 0px 0px 4px 0px / normal |
| S43-N028 div .ja-actions |  | 37, 481.47, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S43-N029 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 接受申请 | 37, 481.47, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S43-N030 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 565.47, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S44 UI-25 老板 / 客户管理操作

PDF 94 页原图、95 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/44-boss-manage.png；图 SHA256 53edc805053b64ea464b506cbd068c0817084f7e26e9852943e352fc1e385276。

状态：{"role":"boss","page":"manage","statsMode":"money","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
客户管理操作
··· | ◉
老板工作区
客户管理
老李饭店
角色与状态
角色
核对角色变更
欠款处理
实时欠款
¥240
标记已结清
临时解锁
先核实线下收款；临时解锁不清除欠款。
账号状态
停用账号
注销用户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S44-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S44-E02 | 角色 客户 员工 财务 管理员 | select/select-one | 37, 273, 316, 47 | {"data-field":"role"} | {"value":"user","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S44-E03 | 核对角色变更 | button/button | 37, 336, 316, 46 | {"data-action":"ask-role"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S44-E04 | 标记已结清 | button/button | 37, 530.8, 316, 46 | {"data-action":"ask-settle"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S44-E05 | 临时解锁 | button/button | 37, 592.8, 316, 46 | {"data-action":"ask-unlock"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S44-E06 | 停用账号 | button/button | 37, 760.4, 153, 46 | {"data-action":"ask-disable"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S44-E07 | 注销用户 | button/button | 200, 760.4, 153, 46 | {"data-action":"ask-delete"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S44-N001 article .ja-phone ja-layer |  | 0, 0, 390, 888 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S44-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S44-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S44-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N005 span .ja-chrome-label | 客户管理操作 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S44-N007 header .ja-hero |  | 1, 55, 388, 151.83 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S44-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S44-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S44-N010 h1 . | 客户管理 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N011 p .ja-hero-sub | 老李饭店 | 19, 152.69, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S44-N012 main .ja-body |  | 1, 188.83, 388, 655.58 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S44-N013 section .ja-panel  |  | 19, 188.83, 352, 211.19 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S44-N014 div .ja-panel-title |  | 37, 206.83, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S44-N015 h2 . | 角色与状态 | 37, 206.83, 85, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N016 label .ja-field |  | 37, 244.33, 316, 75.69 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 16px 0px / 7px |
| S44-N017 span . | 角色 | 37, 244.33, 316, 21.69 | 14px/500/21.7px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N018 select . |  | 37, 273.02, 316, 47 | 16px/400/normal | #203129 / #FFFFFF | 10px / 1px #84988C / 1px #84988C | 11px 12px 11px 12px / 0px 0px 0px 0px / normal |
| S44-N019 button .ja-btn cursor-interaction ja-wide | 核对角色变更 | 37, 336.02, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S44-N020 section .ja-panel  |  | 19, 414.02, 352, 272.89 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S44-N021 div .ja-panel-title |  | 37, 432.02, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S44-N022 h2 . | 欠款处理 | 37, 432.02, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N023 dl .ja-data |  | 37, 472.52, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S44-N024 div . |  | 37, 472.52, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S44-N025 dt . | 实时欠款 | 37, 482.52, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N026 dd . |  | 139, 482.52, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N027 span .ja-red | ¥240 | 320.66, 483.52, 32.34, 20 | 15px/400/23.25px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N028 button .ja-btn cursor-interaction ja-btn-primary ja-wide | 标记已结清 | 37, 530.77, 316, 46 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 12px / 1px #2D6A55 / 1px #2D6A55 | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S44-N029 div .ja-actions |  | 37, 592.77, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S44-N030 button .ja-btn cursor-interaction  | 临时解锁 | 37, 592.77, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S44-N031 p .ja-note | 先核实线下收款；临时解锁不清除欠款。 | 37, 648.77, 316, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S44-N032 section .ja-panel  |  | 19, 700.91, 352, 123.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S44-N033 div .ja-panel-title |  | 37, 718.91, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S44-N034 h2 . | 账号状态 | 37, 718.91, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S44-N035 div .ja-actions |  | 37, 760.41, 316, 46 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 16px 0px 0px 0px / 10px |
| S44-N036 button .ja-btn cursor-interaction ja-btn-danger | 停用账号 | 37, 760.41, 153, 46 | 15px/400/23.25px | #C5221F / #FFFFFF | 12px / 1px #C5221F / 1px #C5221F | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S44-N037 button .ja-btn cursor-interaction ja-btn-danger | 注销用户 | 200, 760.41, 153, 46 | 15px/400/23.25px | #C5221F / #FFFFFF | 12px / 1px #C5221F / 1px #C5221F | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S44-N038 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 844.41, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

## S45 UI-08 老板 / 统计 / 本月 · 人数

PDF 96 页原图、97 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/45-boss-stats-44.png；图 SHA256 efc405323baba61132599742fac388ae8947adc5addd3ec766e86709415f9531。

状态：{"role":"boss","page":"stats","statsMode":"customers","customerMetric":"people","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
经营统计
当前在册客户
48
位
9 月 · 磊城 · 示例
9 月消费客户
8 位
9 月新增注册
5 位
消费合计
96,000
金额统计
客户统计
客户趋势
本月 · 按日
本年 · 按月
示例：2026 年 9 月
人数
消费金额
消费客户
新增注册客户
人
日期
0
9
1日
11日
20日
30日
点选日期读数
2026-09-28（截至9月28日）：消费客户 8 人；新增注册客户 0 人
查看文字数据
示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。
客户消费排行
9 月 · 元
1
老李饭店
8 笔 · 4,800 升
¥28,800
2
海边餐馆
6 笔 · 3,600 升
¥21,600
3
阿陈面馆
6 笔 · 2,700 升
¥16,200
4
新街食堂
7 笔 · 2,100 升
¥12,600
5
金榕餐馆
4 笔 · 1,200 升
¥7,200
查看全部 8 位
人数与消费口径
当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。
已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S45-E01 | 金额统计 | button/button | 41, 392.2, 152, 44 | {"data-pick":"stats","data-value":"money","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E02 | 客户统计 | button/button | 197, 392.2, 152, 44 | {"data-pick":"stats","data-value":"customers","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E03 | 本月 · 按日 | button/button | 37, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"month","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E04 | 本年 · 按月 | button/button | 141.5, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"year","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E05 | 人数 | button/button | 37, 605.8, 56, 44 | {"data-pick":"customerMetric","data-value":"people","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E06 | 消费金额 | button/button | 100, 605.8, 86, 44 | {"data-pick":"customerMetric","data-value":"spend","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E07 | 消费客户 | button/button | 37, 663.8, 76, 44 | {"data-series-toggle":"people","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E08 | 新增注册客户 | button/button | 125, 663.8, 102, 44 | {"data-series-toggle":"newPeople","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E09 | rect | rect/ | 101, 730.8, 242, 148 | {"data-chart-hit":"true"} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E10 | 趋势日期 | select/select-one | 37, 954, 316, 44 | {"data-chart-date":"true","aria-label":"趋势日期"} | {"value":"27","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E11 | 查看文字数据 | summary/ | 37, 1065.6, 104, 44 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S45-E12 | 1 老李饭店 8 笔 · 4,800 升 ¥28,800 | button/button | 37, 1247.4, 316, 77.8 | {"data-go":"client-detail","data-client":"c1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E13 | 2 海边餐馆 6 笔 · 3,600 升 ¥21,600 | button/button | 37, 1325.2, 316, 77.8 | {"data-go":"client-detail","data-client":"c2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E14 | 3 阿陈面馆 6 笔 · 2,700 升 ¥16,200 | button/button | 37, 1403, 316, 77.8 | {"data-go":"client-detail","data-client":"c3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E15 | 4 新街食堂 7 笔 · 2,100 升 ¥12,600 | button/button | 37, 1480.8, 316, 77.8 | {"data-go":"client-detail","data-client":"c4"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E16 | 5 金榕餐馆 4 笔 · 1,200 升 ¥7,200 | button/button | 37, 1558.5, 316, 77.8 | {"data-go":"client-detail","data-client":"c5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E17 | 查看全部 8 位 | button/button | 37, 1636.3, 316, 46 | {"data-action":"rank-toggle"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E18 | 人数与消费口径 | summary/ | 37, 1714.3, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S45-E19 | 账单 | button/button | 11, 1933, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E20 | 订单 | button/button | 103, 1933, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E21 | 统计 | button/button | 195, 1933, 92, 54.3 | {"data-go":"stats","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S45-E22 | 客户 | button/button | 287, 1933, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S45-N001 article .ja-phone ja-layer |  | 0, 0, 390, 2042.89 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S45-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S45-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S45-N005 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S45-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S45-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S45-N008 h1 . | 经营统计 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N009 span .ja-eyebrow | 当前在册客户 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S45-N010 div .ja-hero-value | 48 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S45-N011 small . | 位 | 70.03, 208.28, 17, 24 | 18px/400/27px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N012 p .ja-hero-sub | 9 月 · 磊城 · 示例 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S45-N013 main .ja-body |  | 1, 280.17, 388, 1644.88 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S45-N014 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S45-N015 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S45-N016 span . | 9 月消费客户 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N017 strong . | 8 位 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S45-N018 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S45-N019 span . | 9 月新增注册 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N020 strong . | 5 位 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S45-N021 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S45-N022 span . | 消费合计 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N023 strong . | 96,000 | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S45-N024 section .ja-panel js-slim-panel |  | 19, 376.2, 352, 76 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |
| S45-N025 div .js-mode |  | 37, 388.2, 316, 52 | 15px/400/23.25px | #203129 / #DFEBE4 | 12px / 0px #203129 / 0px #203129 | 4px 4px 4px 4px / 0px 0px 0px 0px / 4px |
| S45-N026 button .cursor-interaction | 金额统计 | 41, 392.2, 152, 44 | 15px/500/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 9px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S45-N027 button .cursor-interaction | 客户统计 | 197, 392.2, 152, 44 | 15px/500/23.25px | #FFFFFF / #2D6A55 | 9px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S45-N028 section .ja-panel  |  | 19, 466.2, 352, 711.66 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S45-N029 div .ja-panel-title |  | 37, 484.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S45-N030 h2 . | 客户趋势 | 37, 484.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N031 div .js-chart-period |  | 37, 521.7, 316, 72.14 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S45-N032 div .ja-switches |  | 37, 521.7, 201.97, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S45-N033 button .ja-choice cursor-interaction | 本月 · 按日 | 37, 521.7, 97.48, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S45-N034 button .ja-choice cursor-interaction | 本年 · 按月 | 141.48, 521.7, 97.48, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S45-N035 span .js-brief | 示例：2026 年 9 月 | 37, 573.7, 110.73, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N036 figure .js-customer-chart |  | 37, 605.84, 316, 554.02 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N037 div .ja-switches |  | 37, 605.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S45-N038 button .ja-choice cursor-interaction | 人数 | 37, 605.84, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S45-N039 button .ja-choice cursor-interaction | 消费金额 | 100, 605.84, 86, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S45-N040 div .js-chart-legend |  | 37, 663.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px 12px |
| S45-N041 button .cursor-interaction | 消费客户 | 37, 663.84, 76, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S45-N042 span .js-line-key  |  | 37, 684.34, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 3px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N043 button .cursor-interaction | 新增注册客户 | 125, 663.84, 102, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S45-N044 span .js-line-key is-new |  | 125, 684.34, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #426B80 / 3px #426B80 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N045 div .js-customer-plot |  | 37, 707.84, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N046 svg .js-line-svg |  | 37, 707.84, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N047 text .axis-title | 人 | 100, 708.84, 14, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N048 text .axis-title | 日期 | 319, 901.84, 24, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N049 text . | 0 | 86.53, 869.84, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N050 text . | 9 | 86.53, 721.84, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N051 text . | 1日 | 101, 883.84, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N052 text . | 11日 | 171.98, 883.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N053 text . | 20日 | 247.08, 883.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N054 text . | 30日 | 318.06, 883.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N055 label .js-point-selector | 点选日期读数 | 37, 927.84, 316, 70.14 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 6px |
| S45-N056 select . |  | 37, 953.98, 316, 44 | 16px/400/normal | #203129 / #FFFFFF | 8px / 1px #84988C / 1px #84988C | 8px 8px 8px 8px / 0px 0px 0px 0px / normal |
| S45-N057 div .js-point-readout | 2026-09-28（截至9月28日）：消费客户 8 人；新增注册客户 0 人 | 37, 997.98, 316, 67.59 | 14px/400/23.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / normal |
| S45-N058 details . |  | 37, 1065.58, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N059 summary .js-inline-action cursor-interaction | 查看文字数据 | 37, 1065.58, 104, 44 | 14px/400/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S45-N060 figcaption .ja-note | 示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。 | 37, 1119.58, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S45-N061 section .ja-panel  |  | 19, 1191.86, 352, 508.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S45-N062 div .ja-panel-title |  | 37, 1209.86, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S45-N063 h2 . | 客户消费排行 | 37, 1209.86, 102, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N064 small .ja-muted | 9 月 · 元 | 310.06, 1213.61, 42.94, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N065 button .js-rank cursor-interaction |  | 37, 1247.36, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S45-N066 span .js-rank-no | 1 | 37, 1274.13, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N067 div .ja-row-main |  | 71, 1262.36, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N068 strong . | 老李饭店 | 71, 1262.36, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N069 small . | 8 笔 · 4,800 升 | 71, 1291.16, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S45-N070 div .ja-row-end | ¥28,800 | 275.78, 1273.36, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N071 svg .lucide lucide-chevron-right |  | 335, 1278.36, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S45-N072 button .js-rank cursor-interaction |  | 37, 1325.16, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S45-N073 span .js-rank-no | 2 | 37, 1351.92, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N074 div .ja-row-main |  | 71, 1340.16, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N075 strong . | 海边餐馆 | 71, 1340.16, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N076 small . | 6 笔 · 3,600 升 | 71, 1368.95, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S45-N077 div .ja-row-end | ¥21,600 | 275.78, 1351.16, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N078 svg .lucide lucide-chevron-right |  | 335, 1356.16, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S45-N079 button .js-rank cursor-interaction |  | 37, 1402.95, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S45-N080 span .js-rank-no | 3 | 37, 1429.72, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N081 div .ja-row-main |  | 71, 1417.95, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N082 strong . | 阿陈面馆 | 71, 1417.95, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N083 small . | 6 笔 · 2,700 升 | 71, 1446.75, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S45-N084 div .ja-row-end | ¥16,200 | 275.78, 1428.95, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N085 svg .lucide lucide-chevron-right |  | 335, 1433.95, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S45-N086 button .js-rank cursor-interaction |  | 37, 1480.75, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S45-N087 span .js-rank-no | 4 | 37, 1507.52, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N088 div .ja-row-main |  | 71, 1495.75, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N089 strong . | 新街食堂 | 71, 1495.75, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N090 small . | 7 笔 · 2,100 升 | 71, 1524.55, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S45-N091 div .ja-row-end | ¥12,600 | 275.78, 1506.75, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N092 svg .lucide lucide-chevron-right |  | 335, 1511.75, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S45-N093 button .js-rank cursor-interaction |  | 37, 1558.55, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S45-N094 span .js-rank-no | 5 | 37, 1585.31, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N095 div .ja-row-main |  | 71, 1573.55, 203.41, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N096 strong . | 金榕餐馆 | 71, 1573.55, 203.41, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N097 small . | 4 笔 · 1,200 升 | 71, 1602.34, 203.41, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S45-N098 div .ja-row-end | ¥7,200 | 284.41, 1584.55, 68.59, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N099 svg .lucide lucide-chevron-right |  | 335, 1589.55, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S45-N100 button .ja-btn cursor-interaction ja-wide | 查看全部 8 位 | 37, 1636.34, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S45-N101 details .ja-panel |  | 19, 1714.34, 352, 190.7 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S45-N102 summary .cursor-interaction | 人数与消费口径 | 37, 1714.34, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S45-N103 div .ja-detail-content |  | 37, 1776.34, 316, 128.7 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S45-N104 p .ja-note | 当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。 | 37, 1776.34, 316, 60.42 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S45-N105 p .ja-note | 已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。 | 37, 1846.77, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S45-N106 nav .ja-bottom |  | 1, 1925.05, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S45-N107 button .ja-nav cursor-interaction  |  | 11, 1933.05, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S45-N108 svg .lucide lucide-book-open |  | 48, 1937.55, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N109 span . | 账单 | 42, 1959.55, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N110 button .ja-nav cursor-interaction  |  | 103, 1933.05, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S45-N111 svg .lucide lucide-clipboard-list |  | 140, 1937.55, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N112 span . | 订单 | 134, 1959.55, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N113 button .ja-nav cursor-interaction is-active |  | 195, 1933.05, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S45-N114 svg .lucide lucide-chart-no-axes-combined |  | 232, 1934.05, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N115 span . | 统计 | 226, 1956.05, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N116 button .ja-nav cursor-interaction  |  | 287, 1933.05, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S45-N117 svg .lucide lucide-users-round |  | 324, 1937.55, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N118 span . | 客户 | 318, 1959.55, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S45-N119 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1999.3, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

### 折线示例数据（展示元，非 API 分）

| 日期 | 已发生/未结束 | 人数 | 新增注册 | 消费元 |
| --- | --- | --- | --- | --- |
| 2026-09-01 | true/false | 5 | 0 | 13200 |
| 2026-09-02 | true/false | 0 | 0 | 0 |
| 2026-09-03 | true/false | 0 | 0 | 0 |
| 2026-09-04 | true/false | 0 | 0 | 0 |
| 2026-09-05 | true/false | 2 | 1 | 5400 |
| 2026-09-06 | true/false | 2 | 0 | 6300 |
| 2026-09-07 | true/false | 0 | 0 | 0 |
| 2026-09-08 | true/false | 0 | 0 | 0 |
| 2026-09-09 | true/false | 2 | 0 | 5400 |
| 2026-09-10 | true/false | 2 | 1 | 3400 |
| 2026-09-11 | true/false | 0 | 0 | 0 |
| 2026-09-12 | true/false | 2 | 1 | 6300 |
| 2026-09-13 | true/false | 2 | 0 | 5400 |
| 2026-09-14 | true/false | 0 | 0 | 0 |
| 2026-09-15 | true/false | 0 | 0 | 0 |
| 2026-09-16 | true/false | 1 | 0 | 3600 |
| 2026-09-17 | true/false | 3 | 0 | 8100 |
| 2026-09-18 | true/false | 0 | 1 | 0 |
| 2026-09-19 | true/false | 2 | 0 | 3400 |
| 2026-09-20 | true/false | 2 | 0 | 5400 |
| 2026-09-21 | true/false | 0 | 0 | 0 |
| 2026-09-22 | true/false | 0 | 0 | 0 |
| 2026-09-23 | true/false | 2 | 0 | 6300 |
| 2026-09-24 | true/false | 2 | 1 | 5400 |
| 2026-09-25 | true/false | 0 | 0 | 0 |
| 2026-09-26 | true/false | 0 | 0 | 0 |
| 2026-09-27 | true/false | 0 | 0 | 0 |
| 2026-09-28 | true/true | 8 | 0 | 18400 |
| 2026-09-29 | false/false | null | null | null |
| 2026-09-30 | false/false | null | null | null |

图形描述：消费客户与新增注册客户折线图；可点选日期或使用下方日期选择器。

## S46 UI-08 老板 / 统计 / 本月 · 消费金额

PDF 98 页原图、99 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/46-boss-stats-45.png；图 SHA256 cd11220e6a49220d58970a2265baf58c8e7b7ebc4dc2e123f0eca9b01139ae62。

状态：{"role":"boss","page":"stats","statsMode":"customers","customerMetric":"spend","customerPeriod":"month"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
经营统计
当前在册客户
48
位
9 月 · 磊城 · 示例
9 月消费客户
8 位
9 月新增注册
5 位
消费合计
96,000
金额统计
客户统计
客户趋势
本月 · 按日
本年 · 按月
示例：2026 年 9 月
人数
消费金额
消费金额
元
日期
0
10,150
20,300
1日
11日
20日
30日
点选日期读数
2026-09-28（截至9月28日）：消费金额 18,400 元
查看文字数据
示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。
客户消费排行
9 月 · 元
1
老李饭店
8 笔 · 4,800 升
¥28,800
2
海边餐馆
6 笔 · 3,600 升
¥21,600
3
阿陈面馆
6 笔 · 2,700 升
¥16,200
4
新街食堂
7 笔 · 2,100 升
¥12,600
5
金榕餐馆
4 笔 · 1,200 升
¥7,200
查看全部 8 位
人数与消费口径
当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。
已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S46-E01 | 金额统计 | button/button | 41, 392.2, 152, 44 | {"data-pick":"stats","data-value":"money","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E02 | 客户统计 | button/button | 197, 392.2, 152, 44 | {"data-pick":"stats","data-value":"customers","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E03 | 本月 · 按日 | button/button | 37, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"month","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E04 | 本年 · 按月 | button/button | 141.5, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"year","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E05 | 人数 | button/button | 37, 605.8, 56, 44 | {"data-pick":"customerMetric","data-value":"people","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E06 | 消费金额 | button/button | 100, 605.8, 86, 44 | {"data-pick":"customerMetric","data-value":"spend","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E07 | 消费金额 | button/button | 37, 663.8, 76, 44 | {"data-series-toggle":"spend","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E08 | rect | rect/ | 101, 730.8, 242, 148 | {"data-chart-hit":"true"} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E09 | 趋势日期 | select/select-one | 37, 954, 316, 44 | {"data-chart-date":"true","aria-label":"趋势日期"} | {"value":"27","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E10 | 查看文字数据 | summary/ | 37, 1054, 104, 44 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S46-E11 | 1 老李饭店 8 笔 · 4,800 升 ¥28,800 | button/button | 37, 1235.8, 316, 77.8 | {"data-go":"client-detail","data-client":"c1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E12 | 2 海边餐馆 6 笔 · 3,600 升 ¥21,600 | button/button | 37, 1313.6, 316, 77.8 | {"data-go":"client-detail","data-client":"c2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E13 | 3 阿陈面馆 6 笔 · 2,700 升 ¥16,200 | button/button | 37, 1391.4, 316, 77.8 | {"data-go":"client-detail","data-client":"c3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E14 | 4 新街食堂 7 笔 · 2,100 升 ¥12,600 | button/button | 37, 1469.2, 316, 77.8 | {"data-go":"client-detail","data-client":"c4"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E15 | 5 金榕餐馆 4 笔 · 1,200 升 ¥7,200 | button/button | 37, 1547, 316, 77.8 | {"data-go":"client-detail","data-client":"c5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E16 | 查看全部 8 位 | button/button | 37, 1624.8, 316, 46 | {"data-action":"rank-toggle"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E17 | 人数与消费口径 | summary/ | 37, 1702.8, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S46-E18 | 账单 | button/button | 11, 1921.5, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E19 | 订单 | button/button | 103, 1921.5, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E20 | 统计 | button/button | 195, 1921.5, 92, 54.3 | {"data-go":"stats","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S46-E21 | 客户 | button/button | 287, 1921.5, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S46-N001 article .ja-phone ja-layer |  | 0, 0, 390, 2031.3 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S46-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S46-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S46-N005 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S46-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S46-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S46-N008 h1 . | 经营统计 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N009 span .ja-eyebrow | 当前在册客户 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S46-N010 div .ja-hero-value | 48 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S46-N011 small . | 位 | 70.03, 208.28, 17, 24 | 18px/400/27px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N012 p .ja-hero-sub | 9 月 · 磊城 · 示例 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S46-N013 main .ja-body |  | 1, 280.17, 388, 1633.28 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S46-N014 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S46-N015 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S46-N016 span . | 9 月消费客户 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N017 strong . | 8 位 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S46-N018 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S46-N019 span . | 9 月新增注册 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N020 strong . | 5 位 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S46-N021 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S46-N022 span . | 消费合计 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N023 strong . | 96,000 | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S46-N024 section .ja-panel js-slim-panel |  | 19, 376.2, 352, 76 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |
| S46-N025 div .js-mode |  | 37, 388.2, 316, 52 | 15px/400/23.25px | #203129 / #DFEBE4 | 12px / 0px #203129 / 0px #203129 | 4px 4px 4px 4px / 0px 0px 0px 0px / 4px |
| S46-N026 button .cursor-interaction | 金额统计 | 41, 392.2, 152, 44 | 15px/500/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 9px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S46-N027 button .cursor-interaction | 客户统计 | 197, 392.2, 152, 44 | 15px/500/23.25px | #FFFFFF / #2D6A55 | 9px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S46-N028 section .ja-panel  |  | 19, 466.2, 352, 700.06 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S46-N029 div .ja-panel-title |  | 37, 484.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S46-N030 h2 . | 客户趋势 | 37, 484.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N031 div .js-chart-period |  | 37, 521.7, 316, 72.14 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S46-N032 div .ja-switches |  | 37, 521.7, 201.97, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S46-N033 button .ja-choice cursor-interaction | 本月 · 按日 | 37, 521.7, 97.48, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S46-N034 button .ja-choice cursor-interaction | 本年 · 按月 | 141.48, 521.7, 97.48, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S46-N035 span .js-brief | 示例：2026 年 9 月 | 37, 573.7, 110.73, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N036 figure .js-customer-chart |  | 37, 605.84, 316, 542.42 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N037 div .ja-switches |  | 37, 605.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S46-N038 button .ja-choice cursor-interaction | 人数 | 37, 605.84, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S46-N039 button .ja-choice cursor-interaction | 消费金额 | 100, 605.84, 86, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S46-N040 div .js-chart-legend |  | 37, 663.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px 12px |
| S46-N041 button .cursor-interaction | 消费金额 | 37, 663.84, 76, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S46-N042 span .js-line-key  |  | 37, 684.34, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 3px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N043 div .js-customer-plot |  | 37, 707.84, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N044 svg .js-line-svg |  | 37, 707.84, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N045 text .axis-title | 元 | 100, 708.84, 14, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N046 text .axis-title | 日期 | 319, 901.84, 24, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N047 text . | 0 | 86.53, 869.84, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N048 text . | 10,150 | 58.05, 795.84, 35.48, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N049 text . | 20,300 | 58.05, 721.84, 35.48, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N050 text . | 1日 | 101, 883.84, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N051 text . | 11日 | 171.98, 883.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N052 text . | 20日 | 247.08, 883.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N053 text . | 30日 | 318.06, 883.84, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N054 label .js-point-selector | 点选日期读数 | 37, 927.84, 316, 70.14 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 6px |
| S46-N055 select . |  | 37, 953.98, 316, 44 | 16px/400/normal | #203129 / #FFFFFF | 8px / 1px #84988C / 1px #84988C | 8px 8px 8px 8px / 0px 0px 0px 0px / normal |
| S46-N056 div .js-point-readout | 2026-09-28（截至9月28日）：消费金额 18,400 元 | 37, 997.98, 316, 56 | 14px/400/23.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / normal |
| S46-N057 details . |  | 37, 1053.98, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N058 summary .js-inline-action cursor-interaction | 查看文字数据 | 37, 1053.98, 104, 44 | 14px/400/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S46-N059 figcaption .ja-note | 示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。 | 37, 1107.98, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S46-N060 section .ja-panel  |  | 19, 1180.27, 352, 508.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S46-N061 div .ja-panel-title |  | 37, 1198.27, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S46-N062 h2 . | 客户消费排行 | 37, 1198.27, 102, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N063 small .ja-muted | 9 月 · 元 | 310.06, 1202.02, 42.94, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N064 button .js-rank cursor-interaction |  | 37, 1235.77, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S46-N065 span .js-rank-no | 1 | 37, 1262.53, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N066 div .ja-row-main |  | 71, 1250.77, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N067 strong . | 老李饭店 | 71, 1250.77, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N068 small . | 8 笔 · 4,800 升 | 71, 1279.56, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S46-N069 div .ja-row-end | ¥28,800 | 275.78, 1261.77, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N070 svg .lucide lucide-chevron-right |  | 335, 1266.77, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S46-N071 button .js-rank cursor-interaction |  | 37, 1313.56, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S46-N072 span .js-rank-no | 2 | 37, 1340.33, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N073 div .ja-row-main |  | 71, 1328.56, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N074 strong . | 海边餐馆 | 71, 1328.56, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N075 small . | 6 笔 · 3,600 升 | 71, 1357.36, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S46-N076 div .ja-row-end | ¥21,600 | 275.78, 1339.56, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N077 svg .lucide lucide-chevron-right |  | 335, 1344.56, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S46-N078 button .js-rank cursor-interaction |  | 37, 1391.36, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S46-N079 span .js-rank-no | 3 | 37, 1418.13, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N080 div .ja-row-main |  | 71, 1406.36, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N081 strong . | 阿陈面馆 | 71, 1406.36, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N082 small . | 6 笔 · 2,700 升 | 71, 1435.16, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S46-N083 div .ja-row-end | ¥16,200 | 275.78, 1417.36, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N084 svg .lucide lucide-chevron-right |  | 335, 1422.36, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S46-N085 button .js-rank cursor-interaction |  | 37, 1469.16, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S46-N086 span .js-rank-no | 4 | 37, 1495.92, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N087 div .ja-row-main |  | 71, 1484.16, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N088 strong . | 新街食堂 | 71, 1484.16, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N089 small . | 7 笔 · 2,100 升 | 71, 1512.95, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S46-N090 div .ja-row-end | ¥12,600 | 275.78, 1495.16, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N091 svg .lucide lucide-chevron-right |  | 335, 1500.16, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S46-N092 button .js-rank cursor-interaction |  | 37, 1546.95, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S46-N093 span .js-rank-no | 5 | 37, 1573.72, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N094 div .ja-row-main |  | 71, 1561.95, 203.41, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N095 strong . | 金榕餐馆 | 71, 1561.95, 203.41, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N096 small . | 4 笔 · 1,200 升 | 71, 1590.75, 203.41, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S46-N097 div .ja-row-end | ¥7,200 | 284.41, 1572.95, 68.59, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N098 svg .lucide lucide-chevron-right |  | 335, 1577.95, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S46-N099 button .ja-btn cursor-interaction ja-wide | 查看全部 8 位 | 37, 1624.75, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S46-N100 details .ja-panel |  | 19, 1702.75, 352, 190.7 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S46-N101 summary .cursor-interaction | 人数与消费口径 | 37, 1702.75, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S46-N102 div .ja-detail-content |  | 37, 1764.75, 316, 128.7 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S46-N103 p .ja-note | 当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。 | 37, 1764.75, 316, 60.42 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S46-N104 p .ja-note | 已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。 | 37, 1835.17, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S46-N105 nav .ja-bottom |  | 1, 1913.45, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S46-N106 button .ja-nav cursor-interaction  |  | 11, 1921.45, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S46-N107 svg .lucide lucide-book-open |  | 48, 1925.95, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N108 span . | 账单 | 42, 1947.95, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N109 button .ja-nav cursor-interaction  |  | 103, 1921.45, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S46-N110 svg .lucide lucide-clipboard-list |  | 140, 1925.95, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N111 span . | 订单 | 134, 1947.95, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N112 button .ja-nav cursor-interaction is-active |  | 195, 1921.45, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S46-N113 svg .lucide lucide-chart-no-axes-combined |  | 232, 1922.45, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N114 span . | 统计 | 226, 1944.45, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N115 button .ja-nav cursor-interaction  |  | 287, 1921.45, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S46-N116 svg .lucide lucide-users-round |  | 324, 1925.95, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N117 span . | 客户 | 318, 1947.95, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S46-N118 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1987.7, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

### 折线示例数据（展示元，非 API 分）

| 日期 | 已发生/未结束 | 人数 | 新增注册 | 消费元 |
| --- | --- | --- | --- | --- |
| 2026-09-01 | true/false | 5 | 0 | 13200 |
| 2026-09-02 | true/false | 0 | 0 | 0 |
| 2026-09-03 | true/false | 0 | 0 | 0 |
| 2026-09-04 | true/false | 0 | 0 | 0 |
| 2026-09-05 | true/false | 2 | 1 | 5400 |
| 2026-09-06 | true/false | 2 | 0 | 6300 |
| 2026-09-07 | true/false | 0 | 0 | 0 |
| 2026-09-08 | true/false | 0 | 0 | 0 |
| 2026-09-09 | true/false | 2 | 0 | 5400 |
| 2026-09-10 | true/false | 2 | 1 | 3400 |
| 2026-09-11 | true/false | 0 | 0 | 0 |
| 2026-09-12 | true/false | 2 | 1 | 6300 |
| 2026-09-13 | true/false | 2 | 0 | 5400 |
| 2026-09-14 | true/false | 0 | 0 | 0 |
| 2026-09-15 | true/false | 0 | 0 | 0 |
| 2026-09-16 | true/false | 1 | 0 | 3600 |
| 2026-09-17 | true/false | 3 | 0 | 8100 |
| 2026-09-18 | true/false | 0 | 1 | 0 |
| 2026-09-19 | true/false | 2 | 0 | 3400 |
| 2026-09-20 | true/false | 2 | 0 | 5400 |
| 2026-09-21 | true/false | 0 | 0 | 0 |
| 2026-09-22 | true/false | 0 | 0 | 0 |
| 2026-09-23 | true/false | 2 | 0 | 6300 |
| 2026-09-24 | true/false | 2 | 1 | 5400 |
| 2026-09-25 | true/false | 0 | 0 | 0 |
| 2026-09-26 | true/false | 0 | 0 | 0 |
| 2026-09-27 | true/false | 0 | 0 | 0 |
| 2026-09-28 | true/true | 8 | 0 | 18400 |
| 2026-09-29 | false/false | null | null | null |
| 2026-09-30 | false/false | null | null | null |

图形描述：客户消费金额折线图；可点选日期或使用下方日期选择器。

## S47 UI-08 老板 / 统计 / 本年 · 人数

PDF 100 页原图、101 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/47-boss-stats-46.png；图 SHA256 cfc5b8f12c56e95afe46e17ded0270f1ae97a3f5e544aff5f49c4b63c96e6e28。

状态：{"role":"boss","page":"stats","statsMode":"customers","customerMetric":"people","customerPeriod":"year"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
经营统计
当前在册客户
48
位
2026 年 · 磊城 · 示例
2026 年消费客户
8 位
2026 年新增注册
5 位
消费合计
399,396
金额统计
客户统计
客户趋势
本月 · 按日
本年 · 按月
示例：2026 年
人数
消费金额
消费客户
新增注册客户
人
月份
0
9
1月
5月
8月
12月
点选日期读数
2026-09（截至9月28日）：消费客户 8 人；新增注册客户 5 人
查看文字数据
示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。
客户消费排行
2026 年 · 元
1
老李饭店
72 笔 · 23,328 升
¥139,968
2
海边餐馆
54 笔 · 17,496 升
¥104,976
3
阿陈面馆
54 笔 · 13,122 升
¥78,732
4
金榕餐馆
36 笔 · 5,832 升
¥34,992
5
一碗面馆
18 笔 · 2,430 升
¥14,580
查看全部 8 位
人数与消费口径
当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。
已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S47-E01 | 金额统计 | button/button | 41, 392.2, 152, 44 | {"data-pick":"stats","data-value":"money","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E02 | 客户统计 | button/button | 197, 392.2, 152, 44 | {"data-pick":"stats","data-value":"customers","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E03 | 本月 · 按日 | button/button | 37, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"month","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E04 | 本年 · 按月 | button/button | 141.5, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"year","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E05 | 人数 | button/button | 37, 577.7, 56, 44 | {"data-pick":"customerMetric","data-value":"people","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E06 | 消费金额 | button/button | 100, 577.7, 86, 44 | {"data-pick":"customerMetric","data-value":"spend","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E07 | 消费客户 | button/button | 37, 635.7, 76, 44 | {"data-series-toggle":"people","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E08 | 新增注册客户 | button/button | 125, 635.7, 102, 44 | {"data-series-toggle":"newPeople","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E09 | rect | rect/ | 101, 702.7, 242, 148 | {"data-chart-hit":"true"} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E10 | 趋势日期 | select/select-one | 37, 925.8, 316, 44 | {"data-chart-date":"true","aria-label":"趋势日期"} | {"value":"8","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E11 | 查看文字数据 | summary/ | 37, 1037.4, 104, 44 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S47-E12 | 1 老李饭店 72 笔 · 23,328 升 ¥139,968 | button/button | 37, 1219.2, 316, 77.8 | {"data-go":"client-detail","data-client":"c1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E13 | 2 海边餐馆 54 笔 · 17,496 升 ¥104,976 | button/button | 37, 1297, 316, 77.8 | {"data-go":"client-detail","data-client":"c2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E14 | 3 阿陈面馆 54 笔 · 13,122 升 ¥78,732 | button/button | 37, 1374.8, 316, 77.8 | {"data-go":"client-detail","data-client":"c3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E15 | 4 金榕餐馆 36 笔 · 5,832 升 ¥34,992 | button/button | 37, 1452.6, 316, 77.8 | {"data-go":"client-detail","data-client":"c5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E16 | 5 一碗面馆 18 笔 · 2,430 升 ¥14,580 | button/button | 37, 1530.4, 316, 77.8 | {"data-go":"client-detail","data-client":"c7"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E17 | 查看全部 8 位 | button/button | 37, 1608.2, 316, 46 | {"data-action":"rank-toggle"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E18 | 人数与消费口径 | summary/ | 37, 1686.2, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S47-E19 | 账单 | button/button | 11, 1904.9, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E20 | 订单 | button/button | 103, 1904.9, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E21 | 统计 | button/button | 195, 1904.9, 92, 54.3 | {"data-go":"stats","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S47-E22 | 客户 | button/button | 287, 1904.9, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S47-N001 article .ja-phone ja-layer |  | 0, 0, 390, 2014.75 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S47-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S47-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S47-N005 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S47-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S47-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S47-N008 h1 . | 经营统计 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N009 span .ja-eyebrow | 当前在册客户 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S47-N010 div .ja-hero-value | 48 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S47-N011 small . | 位 | 70.03, 208.28, 17, 24 | 18px/400/27px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N012 p .ja-hero-sub | 2026 年 · 磊城 · 示例 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S47-N013 main .ja-body |  | 1, 280.17, 388, 1616.73 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S47-N014 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S47-N015 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S47-N016 span . | 2026 年消费客户 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N017 strong . | 8 位 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S47-N018 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S47-N019 span . | 2026 年新增注册 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N020 strong . | 5 位 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S47-N021 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S47-N022 span . | 消费合计 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N023 strong . | 399,396 | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S47-N024 section .ja-panel js-slim-panel |  | 19, 376.2, 352, 76 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |
| S47-N025 div .js-mode |  | 37, 388.2, 316, 52 | 15px/400/23.25px | #203129 / #DFEBE4 | 12px / 0px #203129 / 0px #203129 | 4px 4px 4px 4px / 0px 0px 0px 0px / 4px |
| S47-N026 button .cursor-interaction | 金额统计 | 41, 392.2, 152, 44 | 15px/500/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 9px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S47-N027 button .cursor-interaction | 客户统计 | 197, 392.2, 152, 44 | 15px/500/23.25px | #FFFFFF / #2D6A55 | 9px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S47-N028 section .ja-panel  |  | 19, 466.2, 352, 683.52 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S47-N029 div .ja-panel-title |  | 37, 484.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S47-N030 h2 . | 客户趋势 | 37, 484.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N031 div .js-chart-period |  | 37, 521.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S47-N032 div .ja-switches |  | 37, 521.7, 201.97, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S47-N033 button .ja-choice cursor-interaction | 本月 · 按日 | 37, 521.7, 97.48, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S47-N034 button .ja-choice cursor-interaction | 本年 · 按月 | 141.48, 521.7, 97.48, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S47-N035 span .js-brief | 示例：2026 年 | 246.97, 533.63, 83.59, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N036 figure .js-customer-chart |  | 37, 577.7, 316, 554.02 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N037 div .ja-switches |  | 37, 577.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S47-N038 button .ja-choice cursor-interaction | 人数 | 37, 577.7, 56, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S47-N039 button .ja-choice cursor-interaction | 消费金额 | 100, 577.7, 86, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S47-N040 div .js-chart-legend |  | 37, 635.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px 12px |
| S47-N041 button .cursor-interaction | 消费客户 | 37, 635.7, 76, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S47-N042 span .js-line-key  |  | 37, 656.2, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 3px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N043 button .cursor-interaction | 新增注册客户 | 125, 635.7, 102, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S47-N044 span .js-line-key is-new |  | 125, 656.2, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #426B80 / 3px #426B80 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N045 div .js-customer-plot |  | 37, 679.7, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N046 svg .js-line-svg |  | 37, 679.7, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N047 text .axis-title | 人 | 100, 680.7, 14, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N048 text .axis-title | 月份 | 319, 873.7, 25, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N049 text . | 0 | 86.53, 841.7, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N050 text . | 9 | 86.53, 693.7, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N051 text . | 1月 | 101, 855.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N052 text . | 5月 | 179.77, 855.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N053 text . | 8月 | 245.77, 855.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N054 text . | 12月 | 318.06, 855.7, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N055 label .js-point-selector | 点选日期读数 | 37, 899.7, 316, 70.14 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 6px |
| S47-N056 select . |  | 37, 925.84, 316, 44 | 16px/400/normal | #203129 / #FFFFFF | 8px / 1px #84988C / 1px #84988C | 8px 8px 8px 8px / 0px 0px 0px 0px / normal |
| S47-N057 div .js-point-readout | 2026-09（截至9月28日）：消费客户 8 人；新增注册客户 5 人 | 37, 969.84, 316, 67.59 | 14px/400/23.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / normal |
| S47-N058 details . |  | 37, 1037.44, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N059 summary .js-inline-action cursor-interaction | 查看文字数据 | 37, 1037.44, 104, 44 | 14px/400/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S47-N060 figcaption .ja-note | 示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。 | 37, 1091.44, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S47-N061 section .ja-panel  |  | 19, 1163.72, 352, 508.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S47-N062 div .ja-panel-title |  | 37, 1181.72, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S47-N063 h2 . | 客户消费排行 | 37, 1181.72, 102, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N064 small .ja-muted | 2026 年 · 元 | 290.66, 1185.47, 62.34, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N065 button .js-rank cursor-interaction |  | 37, 1219.22, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S47-N066 span .js-rank-no | 1 | 37, 1245.98, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N067 div .ja-row-main |  | 71, 1234.22, 186.16, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N068 strong . | 老李饭店 | 71, 1234.22, 186.16, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N069 small . | 72 笔 · 23,328 升 | 71, 1263.02, 186.16, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S47-N070 div .ja-row-end | ¥139,968 | 267.16, 1245.22, 85.84, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N071 svg .lucide lucide-chevron-right |  | 335, 1250.22, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S47-N072 button .js-rank cursor-interaction |  | 37, 1297.02, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S47-N073 span .js-rank-no | 2 | 37, 1323.78, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N074 div .ja-row-main |  | 71, 1312.02, 186.16, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N075 strong . | 海边餐馆 | 71, 1312.02, 186.16, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N076 small . | 54 笔 · 17,496 升 | 71, 1340.81, 186.16, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S47-N077 div .ja-row-end | ¥104,976 | 267.16, 1323.02, 85.84, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N078 svg .lucide lucide-chevron-right |  | 335, 1328.02, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S47-N079 button .js-rank cursor-interaction |  | 37, 1374.81, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S47-N080 span .js-rank-no | 3 | 37, 1401.58, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N081 div .ja-row-main |  | 71, 1389.81, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N082 strong . | 阿陈面馆 | 71, 1389.81, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N083 small . | 54 笔 · 13,122 升 | 71, 1418.61, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S47-N084 div .ja-row-end | ¥78,732 | 275.78, 1400.81, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N085 svg .lucide lucide-chevron-right |  | 335, 1405.81, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S47-N086 button .js-rank cursor-interaction |  | 37, 1452.61, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S47-N087 span .js-rank-no | 4 | 37, 1479.38, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N088 div .ja-row-main |  | 71, 1467.61, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N089 strong . | 金榕餐馆 | 71, 1467.61, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N090 small . | 36 笔 · 5,832 升 | 71, 1496.41, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S47-N091 div .ja-row-end | ¥34,992 | 275.78, 1478.61, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N092 svg .lucide lucide-chevron-right |  | 335, 1483.61, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S47-N093 button .js-rank cursor-interaction |  | 37, 1530.41, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S47-N094 span .js-rank-no | 5 | 37, 1557.17, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N095 div .ja-row-main |  | 71, 1545.41, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N096 strong . | 一碗面馆 | 71, 1545.41, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N097 small . | 18 笔 · 2,430 升 | 71, 1574.2, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S47-N098 div .ja-row-end | ¥14,580 | 275.78, 1556.41, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N099 svg .lucide lucide-chevron-right |  | 335, 1561.41, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S47-N100 button .ja-btn cursor-interaction ja-wide | 查看全部 8 位 | 37, 1608.2, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S47-N101 details .ja-panel |  | 19, 1686.2, 352, 190.7 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S47-N102 summary .cursor-interaction | 人数与消费口径 | 37, 1686.2, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S47-N103 div .ja-detail-content |  | 37, 1748.2, 316, 128.7 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S47-N104 p .ja-note | 当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。 | 37, 1748.2, 316, 60.42 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S47-N105 p .ja-note | 已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。 | 37, 1818.63, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S47-N106 nav .ja-bottom |  | 1, 1896.91, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S47-N107 button .ja-nav cursor-interaction  |  | 11, 1904.91, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S47-N108 svg .lucide lucide-book-open |  | 48, 1909.41, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N109 span . | 账单 | 42, 1931.41, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N110 button .ja-nav cursor-interaction  |  | 103, 1904.91, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S47-N111 svg .lucide lucide-clipboard-list |  | 140, 1909.41, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N112 span . | 订单 | 134, 1931.41, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N113 button .ja-nav cursor-interaction is-active |  | 195, 1904.91, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S47-N114 svg .lucide lucide-chart-no-axes-combined |  | 232, 1905.91, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N115 span . | 统计 | 226, 1927.91, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N116 button .ja-nav cursor-interaction  |  | 287, 1904.91, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S47-N117 svg .lucide lucide-users-round |  | 324, 1909.41, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N118 span . | 客户 | 318, 1931.41, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S47-N119 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1971.16, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

### 折线示例数据（展示元，非 API 分）

| 日期 | 已发生/未结束 | 人数 | 新增注册 | 消费元 |
| --- | --- | --- | --- | --- |
| 2026-01 | true/false | 6 | 0 | 15720 |
| 2026-02 | true/false | 6 | 0 | 19650 |
| 2026-03 | true/false | 6 | 0 | 25152 |
| 2026-04 | true/false | 6 | 0 | 35370 |
| 2026-05 | true/false | 6 | 0 | 45588 |
| 2026-06 | true/false | 6 | 0 | 40086 |
| 2026-07 | true/false | 6 | 0 | 56592 |
| 2026-08 | true/false | 6 | 0 | 65238 |
| 2026-09 | true/true | 8 | 5 | 96000 |
| 2026-10 | false/false | null | null | null |
| 2026-11 | false/false | null | null | null |
| 2026-12 | false/false | null | null | null |

图形描述：消费客户与新增注册客户折线图；可点选日期或使用下方日期选择器。

## S48 UI-08 老板 / 统计 / 本年 · 消费金额

PDF 102 页原图、103 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/48-boss-stats-47.png；图 SHA256 4120b2c64442a4219616bc792e579691f1378a0c6288dc7f90aae8055d47b5f0。

状态：{"role":"boss","page":"stats","statsMode":"customers","customerMetric":"spend","customerPeriod":"year"}。

### 可见文案（顺序不得静默改变）

```text
磊记 · 磊城
··· | ◉
老板工作区
经营统计
当前在册客户
48
位
2026 年 · 磊城 · 示例
2026 年消费客户
8 位
2026 年新增注册
5 位
消费合计
399,396
金额统计
客户统计
客户趋势
本月 · 按日
本年 · 按月
示例：2026 年
人数
消费金额
消费金额
元
月份
0
52,850
105,700
1月
5月
8月
12月
点选日期读数
2026-09（截至9月28日）：消费金额 96,000 元
查看文字数据
示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。
客户消费排行
2026 年 · 元
1
老李饭店
72 笔 · 23,328 升
¥139,968
2
海边餐馆
54 笔 · 17,496 升
¥104,976
3
阿陈面馆
54 笔 · 13,122 升
¥78,732
4
金榕餐馆
36 笔 · 5,832 升
¥34,992
5
一碗面馆
18 笔 · 2,430 升
¥14,580
查看全部 8 位
人数与消费口径
当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。
已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。
账单
订单
统计
客户
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S48-E01 | 金额统计 | button/button | 41, 392.2, 152, 44 | {"data-pick":"stats","data-value":"money","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E02 | 客户统计 | button/button | 197, 392.2, 152, 44 | {"data-pick":"stats","data-value":"customers","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E03 | 本月 · 按日 | button/button | 37, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"month","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E04 | 本年 · 按月 | button/button | 141.5, 521.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"year","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E05 | 人数 | button/button | 37, 577.7, 56, 44 | {"data-pick":"customerMetric","data-value":"people","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E06 | 消费金额 | button/button | 100, 577.7, 86, 44 | {"data-pick":"customerMetric","data-value":"spend","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E07 | 消费金额 | button/button | 37, 635.7, 76, 44 | {"data-series-toggle":"spend","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E08 | rect | rect/ | 101, 702.7, 242, 148 | {"data-chart-hit":"true"} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E09 | 趋势日期 | select/select-one | 37, 925.8, 316, 44 | {"data-chart-date":"true","aria-label":"趋势日期"} | {"value":"8","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E10 | 查看文字数据 | summary/ | 37, 1025.8, 104, 44 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S48-E11 | 1 老李饭店 72 笔 · 23,328 升 ¥139,968 | button/button | 37, 1207.6, 316, 77.8 | {"data-go":"client-detail","data-client":"c1"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E12 | 2 海边餐馆 54 笔 · 17,496 升 ¥104,976 | button/button | 37, 1285.4, 316, 77.8 | {"data-go":"client-detail","data-client":"c2"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E13 | 3 阿陈面馆 54 笔 · 13,122 升 ¥78,732 | button/button | 37, 1363.2, 316, 77.8 | {"data-go":"client-detail","data-client":"c3"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E14 | 4 金榕餐馆 36 笔 · 5,832 升 ¥34,992 | button/button | 37, 1441, 316, 77.8 | {"data-go":"client-detail","data-client":"c5"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E15 | 5 一碗面馆 18 笔 · 2,430 升 ¥14,580 | button/button | 37, 1518.8, 316, 77.8 | {"data-go":"client-detail","data-client":"c7"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E16 | 查看全部 8 位 | button/button | 37, 1596.6, 316, 46 | {"data-action":"rank-toggle"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E17 | 人数与消费口径 | summary/ | 37, 1674.6, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S48-E18 | 账单 | button/button | 11, 1893.3, 92, 54.3 | {"data-go":"ledger"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E19 | 订单 | button/button | 103, 1893.3, 92, 54.3 | {"data-go":"orders"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E20 | 统计 | button/button | 195, 1893.3, 92, 54.3 | {"data-go":"stats","aria-current":"page"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S48-E21 | 客户 | button/button | 287, 1893.3, 92, 54.3 | {"data-go":"clients"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S48-N001 article .ja-phone ja-layer |  | 0, 0, 390, 2003.16 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S48-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S48-N003 span .ja-chrome-label | 磊记 · 磊城 | 19, 17.92, 261, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N004 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S48-N005 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S48-N006 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S48-N007 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S48-N008 h1 . | 经营统计 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N009 span .ja-eyebrow | 当前在册客户 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S48-N010 div .ja-hero-value | 48 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S48-N011 small . | 位 | 70.03, 208.28, 17, 24 | 18px/400/27px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N012 p .ja-hero-sub | 2026 年 · 磊城 · 示例 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S48-N013 main .ja-body |  | 1, 280.17, 388, 1605.14 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S48-N014 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S48-N015 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S48-N016 span . | 2026 年消费客户 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N017 strong . | 8 位 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S48-N018 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S48-N019 span . | 2026 年新增注册 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N020 strong . | 5 位 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S48-N021 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S48-N022 span . | 消费合计 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N023 strong . | 399,396 | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S48-N024 section .ja-panel js-slim-panel |  | 19, 376.2, 352, 76 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |
| S48-N025 div .js-mode |  | 37, 388.2, 316, 52 | 15px/400/23.25px | #203129 / #DFEBE4 | 12px / 0px #203129 / 0px #203129 | 4px 4px 4px 4px / 0px 0px 0px 0px / 4px |
| S48-N026 button .cursor-interaction | 金额统计 | 41, 392.2, 152, 44 | 15px/500/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 9px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S48-N027 button .cursor-interaction | 客户统计 | 197, 392.2, 152, 44 | 15px/500/23.25px | #FFFFFF / #2D6A55 | 9px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px 0px / normal |
| S48-N028 section .ja-panel  |  | 19, 466.2, 352, 671.92 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S48-N029 div .ja-panel-title |  | 37, 484.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S48-N030 h2 . | 客户趋势 | 37, 484.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N031 div .js-chart-period |  | 37, 521.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S48-N032 div .ja-switches |  | 37, 521.7, 201.97, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S48-N033 button .ja-choice cursor-interaction | 本月 · 按日 | 37, 521.7, 97.48, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S48-N034 button .ja-choice cursor-interaction | 本年 · 按月 | 141.48, 521.7, 97.48, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S48-N035 span .js-brief | 示例：2026 年 | 246.97, 533.63, 83.59, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N036 figure .js-customer-chart |  | 37, 577.7, 316, 542.42 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N037 div .ja-switches |  | 37, 577.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 14px 0px / 7px |
| S48-N038 button .ja-choice cursor-interaction | 人数 | 37, 577.7, 56, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S48-N039 button .ja-choice cursor-interaction | 消费金额 | 100, 577.7, 86, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S48-N040 div .js-chart-legend |  | 37, 635.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px 12px |
| S48-N041 button .cursor-interaction | 消费金额 | 37, 635.7, 76, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S48-N042 span .js-line-key  |  | 37, 656.2, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 3px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N043 div .js-customer-plot |  | 37, 679.7, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N044 svg .js-line-svg |  | 37, 679.7, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N045 text .axis-title | 元 | 100, 680.7, 14, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N046 text .axis-title | 月份 | 319, 873.7, 25, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N047 text . | 0 | 86.53, 841.7, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N048 text . | 52,850 | 58.05, 767.7, 35.48, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N049 text . | 105,700 | 51.58, 693.7, 41.95, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N050 text . | 1月 | 101, 855.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N051 text . | 5月 | 179.77, 855.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N052 text . | 8月 | 245.77, 855.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N053 text . | 12月 | 318.06, 855.7, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N054 label .js-point-selector | 点选日期读数 | 37, 899.7, 316, 70.14 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 6px |
| S48-N055 select . |  | 37, 925.84, 316, 44 | 16px/400/normal | #203129 / #FFFFFF | 8px / 1px #84988C / 1px #84988C | 8px 8px 8px 8px / 0px 0px 0px 0px / normal |
| S48-N056 div .js-point-readout | 2026-09（截至9月28日）：消费金额 96,000 元 | 37, 969.84, 316, 56 | 14px/400/23.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / normal |
| S48-N057 details . |  | 37, 1025.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N058 summary .js-inline-action cursor-interaction | 查看文字数据 | 37, 1025.84, 104, 44 | 14px/400/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S48-N059 figcaption .ja-note | 示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。 | 37, 1079.84, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S48-N060 section .ja-panel  |  | 19, 1152.13, 352, 508.48 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S48-N061 div .ja-panel-title |  | 37, 1170.13, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S48-N062 h2 . | 客户消费排行 | 37, 1170.13, 102, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N063 small .ja-muted | 2026 年 · 元 | 290.66, 1173.88, 62.34, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N064 button .js-rank cursor-interaction |  | 37, 1207.63, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S48-N065 span .js-rank-no | 1 | 37, 1234.39, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N066 div .ja-row-main |  | 71, 1222.63, 186.16, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N067 strong . | 老李饭店 | 71, 1222.63, 186.16, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N068 small . | 72 笔 · 23,328 升 | 71, 1251.42, 186.16, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S48-N069 div .ja-row-end | ¥139,968 | 267.16, 1233.63, 85.84, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N070 svg .lucide lucide-chevron-right |  | 335, 1238.63, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S48-N071 button .js-rank cursor-interaction |  | 37, 1285.42, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S48-N072 span .js-rank-no | 2 | 37, 1312.19, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N073 div .ja-row-main |  | 71, 1300.42, 186.16, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N074 strong . | 海边餐馆 | 71, 1300.42, 186.16, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N075 small . | 54 笔 · 17,496 升 | 71, 1329.22, 186.16, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S48-N076 div .ja-row-end | ¥104,976 | 267.16, 1311.42, 85.84, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N077 svg .lucide lucide-chevron-right |  | 335, 1316.42, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S48-N078 button .js-rank cursor-interaction |  | 37, 1363.22, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S48-N079 span .js-rank-no | 3 | 37, 1389.98, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N080 div .ja-row-main |  | 71, 1378.22, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N081 strong . | 阿陈面馆 | 71, 1378.22, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N082 small . | 54 笔 · 13,122 升 | 71, 1407.02, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S48-N083 div .ja-row-end | ¥78,732 | 275.78, 1389.22, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N084 svg .lucide lucide-chevron-right |  | 335, 1394.22, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S48-N085 button .js-rank cursor-interaction |  | 37, 1441.02, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S48-N086 span .js-rank-no | 4 | 37, 1467.78, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N087 div .ja-row-main |  | 71, 1456.02, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N088 strong . | 金榕餐馆 | 71, 1456.02, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N089 small . | 36 笔 · 5,832 升 | 71, 1484.81, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S48-N090 div .ja-row-end | ¥34,992 | 275.78, 1467.02, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N091 svg .lucide lucide-chevron-right |  | 335, 1472.02, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S48-N092 button .js-rank cursor-interaction |  | 37, 1518.81, 316, 77.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 15px 0px 15px 0px / 0px 0px 0px 0px / 10px |
| S48-N093 span .js-rank-no | 5 | 37, 1545.58, 24, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N094 div .ja-row-main |  | 71, 1533.81, 194.78, 46.8 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N095 strong . | 一碗面馆 | 71, 1533.81, 194.78, 24.8 | 16px/600/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N096 small . | 18 笔 · 2,430 升 | 71, 1562.61, 194.78, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S48-N097 div .ja-row-end | ¥14,580 | 275.78, 1544.81, 77.22, 24.8 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N098 svg .lucide lucide-chevron-right |  | 335, 1549.81, 18, 18 | 16px/400/24.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 4px / normal |
| S48-N099 button .ja-btn cursor-interaction ja-wide | 查看全部 8 位 | 37, 1596.61, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S48-N100 details .ja-panel |  | 19, 1674.61, 352, 190.7 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S48-N101 summary .cursor-interaction | 人数与消费口径 | 37, 1674.61, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S48-N102 div .ja-detail-content |  | 37, 1736.61, 316, 128.7 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S48-N103 p .ja-note | 当前在册客户 48 位；期间消费 8 位；期间新增注册 5 位，新增与消费可能重叠，期间人数不能相加每日人数得到。 | 37, 1736.61, 316, 60.42 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S48-N104 p .ja-note | 已确认口径：有效订单实收＋原始欠款，不包含手工账；回收欠款不重复算消费。图中数据均为虚构示例。 | 37, 1807.03, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S48-N105 nav .ja-bottom |  | 1, 1885.31, 388, 74.25 | 15px/400/23.25px | #203129 / #FFFFFF | 0px / 0px #203129 / 1px #D7E2DA | 7px 10px 12px 10px / 0px 0px 0px 0px / normal |
| S48-N106 button .ja-nav cursor-interaction  |  | 11, 1893.31, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S48-N107 svg .lucide lucide-book-open |  | 48, 1897.81, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N108 span . | 账单 | 42, 1919.81, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N109 button .ja-nav cursor-interaction  |  | 103, 1893.31, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S48-N110 svg .lucide lucide-clipboard-list |  | 140, 1897.81, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N111 span . | 订单 | 134, 1919.81, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N112 button .ja-nav cursor-interaction is-active |  | 195, 1893.31, 92, 54.25 | 15px/600/23.25px | #2D6A55 / #FFFFFF | 0px / 0px #2D6A55 / 0px #2D6A55 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S48-N113 svg .lucide lucide-chart-no-axes-combined |  | 232, 1894.31, 18, 18 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N114 span . | 统计 | 226, 1916.31, 30, 23.25 | 15px/600/23.25px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N115 button .ja-nav cursor-interaction  |  | 287, 1893.31, 92, 54.25 | 15px/400/23.25px | #5D7066 / #FFFFFF | 0px / 0px #5D7066 / 0px #5D7066 | 1px 6px 1px 6px / 0px 0px 0px 0px / 4px |
| S48-N116 svg .lucide lucide-users-round |  | 324, 1897.81, 18, 18 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N117 span . | 客户 | 318, 1919.81, 30, 23.25 | 15px/400/23.25px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S48-N118 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1959.56, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

### 折线示例数据（展示元，非 API 分）

| 日期 | 已发生/未结束 | 人数 | 新增注册 | 消费元 |
| --- | --- | --- | --- | --- |
| 2026-01 | true/false | 6 | 0 | 15720 |
| 2026-02 | true/false | 6 | 0 | 19650 |
| 2026-03 | true/false | 6 | 0 | 25152 |
| 2026-04 | true/false | 6 | 0 | 35370 |
| 2026-05 | true/false | 6 | 0 | 45588 |
| 2026-06 | true/false | 6 | 0 | 40086 |
| 2026-07 | true/false | 6 | 0 | 56592 |
| 2026-08 | true/false | 6 | 0 | 65238 |
| 2026-09 | true/true | 8 | 5 | 96000 |
| 2026-10 | false/false | null | null | null |
| 2026-11 | false/false | null | null | null |
| 2026-12 | false/false | null | null | null |

图形描述：客户消费金额折线图；可点选日期或使用下方日期选择器。

## S49 UI-23 老板 / 客户详情与统计 / 本年 · 单客消费

PDF 104 页原图、105 页文字；原始图：tmp/pdfs/jade-acceptance-t2-model/49-boss-client-detail-48.png；图 SHA256 059b256b335bfe29d27f1154845b2f3bfdae690252c767bfa45e9d03316edc50。

状态：{"role":"boss","page":"client-detail","statsMode":"money","customerMetric":"people","customerPeriod":"year"}。

### 可见文案（顺序不得静默改变）

```text
客户详情与统计
··· | ◉
老板工作区
老李饭店
2026 年消费金额
¥139,968
客户详情 · 磊城
消费笔数
72 笔
订单加油量
23,328 升
当前欠款
240
消费趋势
本月 · 按日
本年 · 按月
示例：2026 年
消费金额
元
月份
0
15,850
31,700
1月
5月
8月
12月
点选日期读数
2026-09（截至9月28日）：消费金额 28,800 元
查看文字数据
示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。
9 月收款与挂账
9 月消费
¥28,800
对应订单实收
¥28,560
对应订单原始欠款
¥240
已确认口径：有效订单实收加原始欠款；回收不重复计消费。当前欠款为当前时点。此处为9月示例对账。
客户资料
门店
老李饭店
地址
示例门店 · 城厢区
手机号
未提供
归属
磊城
角色
客户
状态
正常
最近记录
加油 · 已确认
9 月 28 日 · 600 升
¥3,600
客户管理操作
设计预览 · 示例数据 · 不执行真实业务操作
```

### 控件、入口与字段

| 编号 | 文案/无障碍名 | 标签/类型 | x,y,w,h | 动作属性 | 默认/占位/状态 |
| --- | --- | --- | --- | --- | --- |
| S49-E01 | 返回 | button/button | 9, 7, 40, 42 | {"data-action":"back","aria-label":"返回"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S49-E02 | 本月 · 按日 | button/button | 37, 431.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"month","aria-pressed":"false"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S49-E03 | 本年 · 按月 | button/button | 141.5, 431.7, 97.5, 44 | {"data-pick":"customerPeriod","data-value":"year","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S49-E04 | 消费金额 | button/button | 37, 487.7, 76, 44 | {"data-series-toggle":"spend","aria-pressed":"true"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S49-E05 | rect | rect/ | 101, 554.7, 242, 148 | {"data-chart-hit":"true"} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":null} |
| S49-E06 | 趋势日期 | select/select-one | 37, 777.8, 316, 44 | {"data-chart-date":"true","aria-label":"趋势日期"} | {"value":"8","placeholder":null,"disabled":false,"checked":null,"open":null} |
| S49-E07 | 查看文字数据 | summary/ | 37, 877.8, 104, 44 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":false} |
| S49-E08 | 客户资料 | summary/ | 37, 1301.8, 316, 52 | {} | {"value":null,"placeholder":null,"disabled":false,"checked":null,"open":true} |
| S49-E09 | 客户管理操作 | button/button | 37, 1855, 316, 46 | {"data-go":"manage"} | {"value":"","placeholder":null,"disabled":false,"checked":null,"open":null} |

### 所有可见结构与文字节点的最终样式

透明背景表示继承下层工作面；重复节点保留，不以首条规则代替运行级联。内距/外距均为上、右、下、左。

| 编号/标签/类 | 文字 | x,y,w,h | 字号/字重/行高 | 字色/背景 | 圆角/左边/上边 | 内距 / 外距 / gap |
| --- | --- | --- | --- | --- | --- | --- |
| S49-N001 article .ja-phone ja-layer |  | 0, 0, 390, 1982.63 | 15px/400/23.25px | #203129 / #F1F5F2 | 26px / 1px #D7E2DA / 1px #D7E2DA | 0px 0px 0px 0px / 0px 36px 0px 36px / normal |
| S49-N002 div .ja-chrome |  | 1, 1, 388, 54 | 13px/400/20.15px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 4px 18px 4px 18px / 0px 0px 0px 0px / 8px |
| S49-N003 button .ja-back cursor-interaction |  | 9, 7, 40, 42 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 1px 6px 1px 6px / 0px 0px 0px -10px / normal |
| S49-N004 svg .lucide lucide-chevron-left |  | 20, 19, 18, 18 | 13px/400/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N005 span .ja-chrome-label | 客户详情与统计 | 57, 17.92, 223, 20.14 | 13px/500/20.15px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N006 span .ja-capsule | ··· \| ◉ | 288, 13.59, 83, 28.8 | 16px/400/24.8px | #FFFFFF / rgba(0, 0, 0, 0) | 22px / 1px rgba(255, 255, 255, 0.26) / 1px rgba(255, 255, 255, 0.26) | 1px 12px 1px 12px / 0px 0px 0px 0px / normal |
| S49-N007 header .ja-hero |  | 1, 55, 388, 243.17 | 15px/400/23.25px | #FFFFFF / #173E32 | 0px / 0px #FFFFFF / 0px #FFFFFF | 10px 18px 34px 18px / 0px 0px 0px 0px / normal |
| S49-N008 span .ja-eyebrow | 老板工作区 | 19, 65, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 0px 0px 8px 0px / normal |
| S49-N009 span .ja-gold-line |  | 19, 91.59, 25, 3 | 15px/400/23.25px | #FFFFFF / #B79A63 | 3px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 15px 0px / normal |
| S49-N010 h1 . | 老李饭店 | 19, 109.59, 352, 35.09 | 27px/600/35.1px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N011 span .ja-eyebrow | 2026 年消费金额 | 19, 160.69, 352, 18.59 | 12px/400/18.6px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 16px 0px 8px 0px / normal |
| S49-N012 div .ja-hero-value | ¥139,968 | 19, 187.28, 352, 48.75 | 39px/500/48.75px | #FFFFFF / rgba(0, 0, 0, 0) | 0px / 0px #FFFFFF / 0px #FFFFFF | 0px 0px 0px 0px / 7px 0px 0px 0px / normal |
| S49-N013 p .ja-hero-sub | 客户详情 · 磊城 | 19, 244.03, 352, 20.14 | 13px/400/20.15px | #C3D6CA / rgba(0, 0, 0, 0) | 0px / 0px #C3D6CA / 0px #C3D6CA | 0px 0px 0px 0px / 8px 0px 0px 0px / normal |
| S49-N014 main .ja-body |  | 1, 280.17, 388, 1658.86 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 18px 20px 18px / -18px 0px 0px 0px / 14px |
| S49-N015 div .ja-kpis |  | 19, 280.17, 352, 82.03 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 8px |
| S49-N016 div .ja-kpi |  | 19, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S49-N017 span . | 消费笔数 | 29, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N018 strong . | 72 笔 | 29, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S49-N019 div .ja-kpi |  | 139, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S49-N020 span . | 订单加油量 | 149, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N021 strong . | 23,328 升 | 149, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S49-N022 div .ja-kpi |  | 259, 280.17, 112, 82.03 | 15px/400/23.25px | #203129 / #FFFFFF | 15px / 0px #203129 / 0px #203129 | 14px 10px 14px 10px / 0px 0px 0px 0px / normal |
| S49-N023 span . | 当前欠款 | 269, 294.17, 92, 18.59 | 12px/400/18.6px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N024 strong . |  | 269, 318.77, 92, 29.44 | 19px/500/29.45px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 6px 0px 0px 0px / normal |
| S49-N025 span .ja-red | 240 | 269, 319.77, 31.66, 26 | 19px/500/29.45px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N026 section .ja-panel  |  | 19, 376.2, 352, 613.92 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S49-N027 div .ja-panel-title |  | 37, 394.2, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S49-N028 h2 . | 消费趋势 | 37, 394.2, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N029 div .js-chart-period |  | 37, 431.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S49-N030 div .ja-switches |  | 37, 431.7, 201.97, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 7px |
| S49-N031 button .ja-choice cursor-interaction | 本月 · 按日 | 37, 431.7, 97.48, 44 | 15px/400/23.25px | #5D7066 / #FFFFFF | 10px / 1px #D7E2DA / 1px #D7E2DA | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S49-N032 button .ja-choice cursor-interaction | 本年 · 按月 | 141.48, 431.7, 97.48, 44 | 15px/400/23.25px | #FFFFFF / #2D6A55 | 10px / 1px #2D6A55 / 1px #2D6A55 | 9px 12px 9px 12px / 0px 0px 0px 0px / normal |
| S49-N033 span .js-brief | 示例：2026 年 | 246.97, 443.63, 83.59, 20.14 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N034 figure .js-customer-chart |  | 37, 487.7, 316, 484.42 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N035 div .js-chart-legend |  | 37, 487.7, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / 0px 12px |
| S49-N036 button .cursor-interaction | 消费金额 | 37, 487.7, 76, 44 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 4px 0px 4px 0px / 0px 0px 0px 0px / 6px |
| S49-N037 span .js-line-key  |  | 37, 508.2, 18, 3 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 3px #2D6A55 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N038 div .js-customer-plot |  | 37, 531.7, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N039 svg .js-line-svg |  | 37, 531.7, 316, 212 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N040 text .axis-title | 元 | 100, 532.7, 14, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N041 text .axis-title | 月份 | 319, 725.7, 25, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N042 text . | 0 | 86.53, 693.7, 7, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N043 text . | 15,850 | 58.05, 619.7, 35.48, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N044 text . | 31,700 | 58.05, 545.7, 35.48, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N045 text . | 1月 | 101, 707.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N046 text . | 5月 | 179.77, 707.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N047 text . | 8月 | 245.77, 707.7, 18.47, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N048 text . | 12月 | 318.06, 707.7, 24.94, 16 | 12px/400/18.6px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N049 label .js-point-selector | 点选日期读数 | 37, 751.7, 316, 70.14 | 13px/400/20.15px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 8px 0px 0px 0px / 6px |
| S49-N050 select . |  | 37, 777.84, 316, 44 | 16px/400/normal | #203129 / #FFFFFF | 8px / 1px #84988C / 1px #84988C | 8px 8px 8px 8px / 0px 0px 0px 0px / normal |
| S49-N051 div .js-point-readout | 2026-09（截至9月28日）：消费金额 28,800 元 | 37, 821.84, 316, 56 | 14px/400/23.8px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / normal |
| S49-N052 details . |  | 37, 877.84, 316, 44 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N053 summary .js-inline-action cursor-interaction | 查看文字数据 | 37, 877.84, 104, 44 | 14px/400/21.7px | #2D6A55 / rgba(0, 0, 0, 0) | 0px / 0px #2D6A55 / 0px #2D6A55 | 8px 10px 8px 10px / 0px 0px 0px 0px / 5px |
| S49-N054 figcaption .ja-note | 示例截至 2026-09-28；* 为未结束期间。过去空日为0，未来未发生。 | 37, 931.84, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S49-N055 section .ja-panel  |  | 19, 1004.13, 352, 283.66 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S49-N056 div .ja-panel-title |  | 37, 1022.13, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S49-N057 h2 . | 9 月收款与挂账 | 37, 1022.13, 116.17, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N058 dl .ja-data |  | 37, 1062.63, 316, 151.88 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S49-N059 div . |  | 37, 1062.63, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N060 dt . | 9 月消费 | 37, 1072.63, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N061 dd . | ¥28,800 | 139, 1072.63, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N062 div . |  | 37, 1106.88, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N063 dt . | 对应订单实收 | 37, 1116.88, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N064 dd . | ¥28,560 | 139, 1116.88, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N065 div . |  | 37, 1151.13, 316, 63.38 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N066 dt . | 对应订单原始欠款 | 37, 1161.13, 92, 43.38 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N067 dd . |  | 139, 1161.13, 214, 43.38 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N068 span .ja-red | ¥240 | 320.66, 1162.13, 32.34, 20 | 15px/400/23.25px | #C5221F / rgba(0, 0, 0, 0) | 0px / 0px #C5221F / 0px #C5221F | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N069 p .ja-note | 已确认口径：有效订单实收加原始欠款；回收不重复计消费。当前欠款为当前时点。此处为9月示例对账。 | 37, 1229.5, 316, 40.28 | 13px/400/20.15px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 10px 0px 0px 0px / normal |
| S49-N070 details .ja-panel |  | 19, 1301.78, 352, 364.5 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 0px 18px 0px 18px / 0px 0px 0px 0px / normal |
| S49-N071 summary .cursor-interaction | 客户资料 | 37, 1301.78, 316, 52 | 15px/500/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 14px 0px 14px 0px / 0px 0px 0px 0px / normal |
| S49-N072 div .ja-detail-content |  | 37, 1368.78, 316, 297.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 18px 0px / 0px 0px 0px 0px / normal |
| S49-N073 dl .ja-data |  | 37, 1368.78, 316, 264.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 15px 0px 15px 0px / 0px |
| S49-N074 div . |  | 37, 1368.78, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N075 dt . | 门店 | 37, 1378.78, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N076 dd . | 老李饭店 | 139, 1378.78, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N077 div . |  | 37, 1413.03, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N078 dt . | 地址 | 37, 1423.03, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N079 dd . | 示例门店 · 城厢区 | 139, 1423.03, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N080 div . |  | 37, 1457.28, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N081 dt . | 手机号 | 37, 1467.28, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N082 dd . | 未提供 | 139, 1467.28, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N083 div . |  | 37, 1501.53, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N084 dt . | 归属 | 37, 1511.53, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N085 dd . | 磊城 | 139, 1511.53, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N086 div . |  | 37, 1545.78, 316, 44.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N087 dt . | 角色 | 37, 1555.78, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N088 dd . | 客户 | 139, 1555.78, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N089 div . |  | 37, 1590.03, 316, 43.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 10px 0px 10px 0px / 0px 0px 0px 0px / 10px |
| S49-N090 dt . | 状态 | 37, 1600.03, 92, 23.25 | 14px/400/21.7px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N091 dd . | 正常 | 139, 1600.03, 214, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N092 section .ja-panel  |  | 19, 1680.28, 352, 142.75 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S49-N093 div .ja-panel-title |  | 37, 1698.28, 316, 25.5 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 12px 0px / 8px |
| S49-N094 h2 . | 最近记录 | 37, 1698.28, 68, 25.5 | 17px/600/25.5px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N095 div .ja-row  |  | 37, 1735.78, 316, 69.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 12px 0px 12px 0px / 0px 0px 0px 0px / 12px |
| S49-N096 div .ja-row-main |  | 37, 1747.78, 260.31, 45.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N097 strong . | 加油 · 已确认 | 37, 1747.78, 260.31, 23.25 | 15px/600/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N098 small . | 9 月 28 日 · 600 升 | 37, 1775.03, 260.31, 18 | 12px/400/18px | #5D7066 / rgba(0, 0, 0, 0) | 0px / 0px #5D7066 / 0px #5D7066 | 0px 0px 0px 0px / 4px 0px 0px 0px / normal |
| S49-N099 div .ja-row-end | ¥3,600 | 309.31, 1758.78, 43.69, 23.25 | 15px/400/23.25px | #203129 / rgba(0, 0, 0, 0) | 0px / 0px #203129 / 0px #203129 | 0px 0px 0px 0px / 0px 0px 0px 0px / normal |
| S49-N100 section .ja-panel  |  | 19, 1837.03, 352, 82 | 15px/400/23.25px | #203129 / #FFFFFF | 20px / 0px #203129 / 0px #203129 | 18px 18px 18px 18px / 0px 0px 0px 0px / normal |
| S49-N101 button .ja-btn cursor-interaction ja-wide | 客户管理操作 | 37, 1855.03, 316, 46 | 15px/400/23.25px | #2D6A55 / #FFFFFF | 12px / 1px #D7E2DA / 1px #D7E2DA | 10px 16px 10px 16px / 0px 0px 0px 0px / 8px |
| S49-N102 div .ja-endnote | 设计预览 · 示例数据 · 不执行真实业务操作 | 1, 1939.03, 388, 42.59 | 12px/400/18.6px | #5D7066 / #F1F5F2 | 0px / 0px #5D7066 / 0px #5D7066 | 12px 18px 12px 18px / 0px 0px 0px 0px / normal |

### 折线示例数据（展示元，非 API 分）

| 日期 | 已发生/未结束 | 人数 | 新增注册 | 消费元 |
| --- | --- | --- | --- | --- |
| 2026-01 | true/false | 1 | 0 | 5760 |
| 2026-02 | true/false | 1 | 0 | 7200 |
| 2026-03 | true/false | 1 | 0 | 9216 |
| 2026-04 | true/false | 1 | 0 | 12960 |
| 2026-05 | true/false | 1 | 0 | 16704 |
| 2026-06 | true/false | 1 | 0 | 14688 |
| 2026-07 | true/false | 1 | 0 | 20736 |
| 2026-08 | true/false | 1 | 0 | 23904 |
| 2026-09 | true/true | 1 | 5 | 28800 |
| 2026-10 | false/false | null | null | null |
| 2026-11 | false/false | null | null | null |
| 2026-12 | false/false | null | null | null |

图形描述：客户消费折线图；可点选日期或使用下方日期选择器。

## 完整性与使用限制

共 49 场景、399 控件、2724 可见结构/文字节点；399 控件必须逐项有实现映射或明确的用户覆盖条款。
原始 CSS 共 304 条保留在 t2-visual-lock.json；该文件不是完整运行样式判定器，尤其不能忽略媒体条件、后写规则和父级约束。本表与 R4 明细一起使用。
本索引不登记活待办，也不授权重写所有页面。后续 A 只实施其任务书白名单；其余页面用于共享样式回归。
