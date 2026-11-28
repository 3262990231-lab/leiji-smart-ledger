# R7 部署、回读与测试证据

2026-11-28 会员虚拟支付与历史功能退役版本的精选证据包。本目录只公开下列
核心证据，完整本地输出仍保留在未入库的 `output/jade-v2-1/` 源目录。

## 结论

| 项目 | 结果 |
| --- | --- |
| 云函数部署 | 5 个函数完成部署 |
| 部署后下载比对 | `19/19 MATCH`，`0 MISMATCH`、`0 LOCAL_ONLY`、`0 CLOUD_ONLY` |
| 本地回归 | 13 套，`410 PASS / 0 FAIL` |
| PowerShell 5.1 selfcheck | `FAIL=0 / WARN=2` |
| PowerShell 7 selfcheck | `FAIL=0 / WARN=2` |
| 微信开发者工具预览 | `1,213,625 B` |

这里的 `MATCH` 表示部署后重新下载的源文件字节数与 SHA256 和部署前本地文件
一致。它证明当次部署内容与本地待部署内容一致，不证明真实支付、发货推送或
真机业务已经通过。

## 证据文件

| 文件 | 用途 |
| --- | --- |
| [deploy-summary.json](deploy-summary.json) | 5 个函数的部署开始/结束时间 |
| [readback-comparison.json](readback-comparison.json) | 部署前后及下载后的逐文件字节/SHA256 比对 |
| [test-results.json](test-results.json) | 13 套本地测试与双 PowerShell 自检汇总 |
| [preview.jpg](preview.jpg) | 微信开发者工具生成的 470×470 预览二维码 |
| [preview-info.json](preview-info.json) | 当次预览包体积 `1,213,625 B` |
| [manifest.json](manifest.json) | 公开副本的来源路径、字节数和 SHA256 |

![R7 历史预览二维码](preview.jpg)

## 明确未验证

- 真实微信虚拟支付、iOS IAP 和真实扣款
- 真实发货推送与商户后台回调
- Android / iPhone 真机验收
- 独立 C 审查
- 生产发布

预览二维码是 2026-11-28 的历史证据，可能已经过期，不构成当前可下载版本。
仓库公开、部署回读或预览生成都不能替代真实支付和真机验收。
