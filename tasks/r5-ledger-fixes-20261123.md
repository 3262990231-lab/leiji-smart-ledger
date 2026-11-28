# R5 客户列表、完成态与零收入账单修复（2026-11-23）

## 状态

`IMPLEMENTED / LOCAL_VERIFY / LEDGERLIST_DEPLOYED / READBACK_MATCH / PREVIEW_READY / DEVICE_NOT_RUN`

## 用户反馈

1. 客户列表选择框与箭头位置未校正。
2. 完成并记账后回到订单列表，旧状态未刷新。
3. 完成后账单页没有及时显示自动生成的账单。

## 根因与修复

- 客户列表：`tap-feedback` 未开启 `row-layout`，内部内容按块流纵向排列。老板客户列表与业务员客户列表均启用横向行布局，右侧控件保持 44px 热区、22px 方框并垂直居中。
- 完成态：完成成功后原先 `wx.navigateBack` 回到订单列表。现改为 `wx.redirectTo` 到同一订单的普通详情态；订单脏标记和账本缓存仍同步，返回列表时会刷新。
- 零收入口径：按需求方 2026-11-23 更正，实收与券合计为 0 的纯欠款订单继续不进入账单列表；欠款只体现在订单与客户欠款中。
- 账单刷新：完成成功时同时标记订单、账单缓存并设置 `ledgerDirty`；已打开的账单页下次显示会重新读取，有实际收入时可及时看到新账。

## 验收

- `run-r5-pages.js`：客户列表启用横向行布局。
- `run-pages.js`：完成成功后进入普通已完成详情态，执行 0 次 `navigateBack`。
- `run-cases.js`、`run-ledger.js`、`run-jade-finance.js`：既有账务口径不回退。
- `ledgerList` 已部署并回下载 `5/5 MATCH`，云端 `Active / Nodejs16.13 / timeout=3`。
- 新预览包 `1,164,978B`，二维码 `470×470`、`46,759B`。

## 未执行

微信真机、Android、iPhone、真实业务写、独立 C、Git 提交和正式发布。
