# JADE-01 · A-P3-R1：校样修复和三页细节收口

## 1. 身份、版本与授权

你是A，完整前端。本补丁继承[A-P3](round-jade-01-a-p3.md)、用户指定T2 PDF及[统筹规则](../docs/ui-redesign/coordination.md)，以[X本次复核](jade-01-p3a-x-review.md)为收口依据。**X已核对本补丁目标和七文件范围，收到可做R1；P3-B仍未放行。** 无后端接口变化，不重复同一首次复述；新增范围仍先回X。

## 2. 唯一目标

保持已经还原的UI-01/02/04主结构，修复可重复运行的微信校样，完成缺失状态和两个视觉细节，再交X。不是重新设计三页，不进入UI-03/10/11/12/13/14内容重排。

## 3. 必读与冻结输入

先读`AGENTS.md`、`docs/76-todo.md`、本报告、原P3任务和两个墨玉技能。目标仍为`output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf`，SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。源HTML及原图版本不变。

本次起点：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/jade-01-p3a-x-snapshot.json`，48份源码/测试的完整字节/hash；A报告95056字节/hash `9a885010bbf878ab373e110ed07397b79a8c3f2cd55d03ce1607cbd2626a7367`。原P3修前基线保留，不改成修后值。

## 4. 七文件白名单

| 绝对路径 | 本补丁允许内容 |
| --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/styles/jade.wxss | 最近单日期/动作布局、历史/资料折叠标题15px/500；热区保留至少52px |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/request/request.wxml | 最近单日期按完整单元展示；不改业务写入字段 |
| C:/Users/180423/WeChatProjects/miniprogram-7/pages/user/home/home.wxml | 仅与本补丁主面折叠/空态接线必要修正；首个jade-overlay后尾段不动 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 原测量、场景切换、证据记录/48项manifest和恢复流程；原用例ID/断言语义保留 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-foundation.js | 本补丁语义呈现检查；不删除平台/路由/权限负例 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/scale-map.js | 如需要，只为次级折叠标题添加明确语义字号规则，主正文/主按钮不得降为15px |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md | 在95056字节原内容后追加R1；不得重写旧证据 |

截图/运行结果允许新建于临时独立输出目录，交回原图绝对路径。X的脚本、报告、35份冻结证据、HTML和快照均只读。不改app/config/nav、其他页面、任何云函数、图标、项目设置、共享mock/selfcheck或76/80。若必须改页面JS或扩大范围，给出复现和准确文件再交X，不自行越权。

## 5. 已核事实与定位起点

- 作者当前`--simulator --visual-p3`在request-ready之后、measure-request-empty-form-latest时报`An object could not be cloned`；当前源hash `5765d644c1e92ac2dad77c80dedcb5fa861c058c0a29f1655524179431b5406a`。
- X的Element.size/offset/style替代测量取得真实尺寸。参考`output/jade-01-p3a-x-review/evidence/x-gate/x-visual.cjs`及`build-x-visual.cjs`。这是诊断路径，不是已完成的替代runner：X两次运行也有中断。
- 一次整段X运行在切home时收到空协议错误；home独立运行在切empty场景时超时。不要把二者都编成已确认的同一根因；最小化用例、标明卡在哪一个公开API。
- home清理曾输出sessionRestored=false，其他三项true，之后独立检查无残留夹具/测试身份，但完整恢复核验未获证。当前脚本无论核验结果都删除备份，需修正。

## 6. 执行顺序和契约

1. 先核48项起点；验证环境项目匹配，禁止真实业务写入。最小调用通过后再跑夹具。现有失败证据保留。
2. 修测量和阶段化结果记录，可用公开Element接口。每阶段记录实际API名、错误、当前路线和已取得证据；不要只在成功后才写结果，不打印身份/手机号/密钥。
3. manifest从当前完整48项生成，含bottom-nav.wxss以及实际runner自身hash。不要沿用47项旧名单；如集合实际变化，逐项说明。修后必须有本次当前hash的普通`--simulator`和视觉模式结果，不能引用旧成功runner。
4. 恢复原会话：开始时克隆必要原字段；夹具期间阻断真实云；先处理未完异步和页面上下文，再恢复云方法/原会话。核验通过后才清除恢复备份；失败时留可恢复的受控内存备份和字段名/布尔诊断，不把敏感字段落日志。超时先走清理，不能定时直接disconnect导致finally失效。已经是本轮测试身份才可专门清除，不触碰不认识的真实身份。
5. 补正常/空/错及长名大数：home展开有数据row2/empty0；无记录row0/empty1；错误保前列表row2/empty0。请求最近单空/错分别显示，长姓名/代理、大油量不覆盖胶囊和主按钮；不把字设透明来通过计数。
6. 最近单完整日期不可拆成孤立末尾数字。优先整块日期换行、保留查看进度热区，不截断数据或改成固定示例。历史/资料折叠标题对齐源稿15px/500、至少52px热区，限定两个次级入口；主标题、数量、正文、主按钮和24px图标例外保持。

## 7. 业务与前序证据保护

老板＋财务终止、仅老板确认、欠款2500、本人/当前租户边界、双区分页、跨页ID详情、异步失效和离开守卫原样。共享导航的14px/600/14×3、UI-01的−18px和主按钮内宽比1、UI-04深卡白按钮不得退化。UI-12/13/14尾段不重排。原613 PASS＋1旧DEFECT为本次起点；不删除ID，不放宽全部节点字号，不改业务测试的expected来掩盖失败。

## 8. 验收命令与视觉证据

执行双解释器selfcheck、foundation/progress/user、普通`--simulator`、`--simulator --visual-p3`和`git diff --check`。已有离线检查按实际修改运行，修后至少三组墨玉及双解释器完成；非修改不要无意义重复整个套件。

每个成功运行的result包括实际源码48项/runnerhash、设备逻辑尺寸、截图原文件字节/hash、阶段结果、节点测量、清理结果。截图优先原生390像素宽；231px输出如实标注，不能插值成高清。390主基准及320/375/430真实视口边界需要分别采集；没有已验证的视口切换接口时明确交环境缺口，不mock系统width冒充布局，不改项目配置或基础库。原生placeholder伪节点直接字号未测就继续标CSS解析＋目视，不写成直接测量。

只允许一次有界环境重试；相同问题仍失败即交具体阶段和已有证据，不继续重编译/重装/关闭IDE。已获得的七张X校样可作对比，但A修后结果必须指向修后版本。物理设备、读屏、系统大字和实际触控不能由模拟器替代。

## 9. 交付格式和停止

在原A报告追加R1目标、实际修改、48项最新清单、命令结果、三页/边界差异表、原图/节点/清理证据和未验证项。按四行交X：做了什么／绝对路径及字节／待确认／下一步。A收到本补丁即可做七文件范围；交回后停止，由X复验再决定P3-B。没有提交、部署、派代理或发跨对话消息的授权。

## 10. 冲突处理

若根因指向白名单外生产JS、平台能力或目标稿矛盾，先保留最小复现、失败API、源码hash、真实截图/节点，再交X定向裁定。不要用“改完了”“环境原因”代替证据，也不要让X辅助校样变成A成功运行或C审查。
