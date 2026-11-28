# T2 模型可读视觉验收 PDF 导出记录

日期：2026-10-04。仅设计预览导出，未改生产页面、业务、权限、模型配置；未提交、部署。

## 交付

- `C:\Users\180423\WeChatProjects\miniprogram-7\output\pdf\luchuang-jade-visual-acceptance-t2-model.pdf`
- 105页，6,516,285字节。PDF SHA256：`7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。
- 49个场景，每组为原图页和可检索中文说明页；7页封面、规范色板、导航和索引。
- 23个规范HEX色号、399个可见控件记录；入口标签、角色、状态、跳转/操作、逻辑坐标、字段值、实测字号/颜色、客户图表准确示例数据。
- 规范来自`docs/ui-redesign/art-direction.md`与`development-plan.md`，按ART/DEV/UI编号引用；规范要求与预览实测分列，不偷偷改图以掩盖差异。

## 来源

源：`C:\Users\180423\.codex\visualizations\2026\10\03\01a1023f-9d28-7051-97fd-ab198e3d4699\jade-selected-preview.html`。

源SHA256：`a831e5ba14b0cbcac93958d7b27661387d1be27d36f9a6e756c8968a5dd07ee1`；86,400字节。导出前后逐字节不变。

品牌纯文字“磊记 · 磊城”，13px/500。截图以390逻辑px宽、2x原始PNG保存，PDF统一0.75pt/CSS px无损嵌入。长图/长说明采用长页，请适合页宽查看。离线使用原预览SVG回退图表及本机Lucide 1.8.0，不请求CDN；不是微信真机截图。

## 实际检查

1. `node tools/export-jade-acceptance.cjs --model-readable`：49场景，0外网请求、0脚本错误；品牌、横向边界、FAB唯一/末条不遮挡检查通过。
2. `tools/build-jade-model-pdf.py`：105页生成；全部控件编号和关键中文/色号可提取。微软雅黑缺失的系统胶囊圆形符号在文档文字层使用Segoe UI Symbol补字，原截图字体未动。
3. Poppler `pdftoppm -png -scale-to 1100`：105页均渲染。
4. `tools/check-jade-model-pdf.py`：49张嵌入图与本次原始PNG逐像素相同；49说明页全部原DOM可见文字、控件标签及折线日期可提取；文字无越界，截图无说明文字叠压。
5. 作者查看12张全页接触表及8张重点渲染：封面、色板、排版规范、加油原图/说明、财务账面、客户人数图/说明。未见裁切、遮挡或缺字。
6. 两解释器 `tools/selfcheck.ps1`：均exit0、FAIL=0/WARN=1；1项既有DEFECT。这是同时工作区的离线快照，不代表其他对话新代码由本导出任务验收。

中间证据：`tmp/pdfs/jade-acceptance-t2-model/manifest.json`、`pdf-check.json`、`pdf-layout-check.json`。缩图仅用于作者检查，没有用于PDF素材。

## 已标注差异与未测

- 规范保留老板＋财务终止；原预览ask-处理器目前仅boss处理，财务终止演示未覆盖，PDF已明确，不在本次修复。
- 图标规范20-24px，原预览一般18px；原样记录，不擅自改字号或图形。
- 加载、断网、权限不足、键盘、系统大字、长名称等生产状态未穷举；静态PDF不证明交互或云端能力。
- 本轮无独立C审、无需求方最终确认、无微信编译、无云端/Android/iPhone真机验收。
- 旧T1 PDF及其他已有产出保留历史，不覆盖、不删除。
