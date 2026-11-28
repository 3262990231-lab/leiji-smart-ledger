# JADE-01 · P3-A 交工复验（X，2026-10-04）

**裁定：接收部分交付，P3-A尚未验收，不放行P3-B。** 三页主结构已经还原，不能继续沿用“完全没有修后截图”的旧状态；但作者当前校样脚本未通过，空记录、长名大数及多宽度证据未齐，另有两个可见细节需要收口。本报告是X复验，不是C独立审查或用户最终视觉确认。

当前执行补丁：[A-P3-R1](round-jade-01-a-p3-r1.md)。本次原图对照（本地未公开证据：`output/jade-01-p3a-x-review/index.html`）使用7张本次微信原始截图；[阶段快照](jade-01-p3a-x-snapshot.json)冻结48份源码/测试及35份证据，不覆盖P3返修前基线。唯一活待办在[76](../docs/76-todo.md)。

## 1. 收到的交付及文件复核

- A报告：`C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md`，95056字节，SHA256 `9a885010bbf878ab373e110ed07397b79a8c3f2cd55d03ce1607cbd2626a7367`。A自己明确交回“部分交付”，未申请P3-B。
- 最新48项的字节/hash由X逐项读取，**48/48一致**。相对P3修前快照，18份源码/测试＋报告变化，均属P3-A范围；P3-B页面源文件未变。原P2报告前70570字节hash一致。X没有把作者声称的505文件启动快照当作自己的全仓独立复验。
- PDF、源HTML、原图manifest及17张旧对照图：20/20一致。图标源/目标142项及旧24图一致。B云函数、分页测试和B报告保持原交付值；原JS注册路由修复保持。
- PDF仍为用户指定的105页T2模型可读版，6516285字节，SHA256 `7fd86abcbf4fe810f30f249a0375a1b7081cfc800a1f774fe3159002ffb7767a`。新截图是实现样本，不替换目标稿。

## 2. X实际执行的本地门槛

| 命令 | X结果 |
| --- | --- |
| `powershell -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | 最终exit0，FAIL=0/WARN=1；原十套件424 PASS＋1旧DEFECT |
| `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/selfcheck.ps1` | 同上 |
| `node tools/local-test/run-jade-foundation.js` | 52 PASS / 0 FAIL |
| `node tools/local-test/run-jade-progress.js` | 66 PASS / 0 FAIL，MOCK_ONLY |
| `node tools/local-test/run-jade-user.js` | 71 PASS / 0 FAIL |
| `git diff --check` | exit0；既有LF/CRLF提示不计内容错误 |

合计**613个不同本地用例PASS，0 FAIL，1旧DEFECT**；双解释器重复跑的十套件不重复加数。唯一WARN仍是原未被页面调用的云能力清单。

首次自检FAIL来自X新建的顶层数组日志`jade-tests.json`被组件扫描误读，非A回归。X将自己的日志改为对象容器，两个解释器重跑均通过；未修改selfcheck或降低断言。原失败日志保留在`tmp/jade-01-x-p3a-gate/`，最终日志在本次证据包。

## 3. 微信校样的真实过程和边界

1. 本机9420初次连接在沙箱内不可达，获得本地连接权限后最小读取超时。X只执行一次指定项目的CLI `auto --auto-port 9420`，随后sentinel=3、项目匹配、390×844窗口、无旧夹具均通过。CLI退出0本身未计作视觉通过。
2. **未改动的A当前runner**（72727字节，SHA256 `5765d644c1e92ac2dad77c80dedcb5fa861c058c0a29f1655524179431b5406a`）实跑`--simulator --visual-p3`，到`request-ready`后在`measure-request-empty-form-latest`报`Uncaught Error: An object could not be cloned.`，0新图，四项清理true。原始结果复制在`output/jade-01-p3a-x-review/evidence/author-current/runtime-result.json`。
3. X的只读分解检查证明公开SDK的`Element.size/offset/style`可读取节点；简单`wx.createSelectorQuery`也可执行。因此**仅定位到原测量链，最终序列化根因未确认**，不能笼统说是DevTools坏了或已修复。
4. X在自己的临时脚本中沿用A夹具、断言、恢复逻辑，仅将测量改为公开Element接口；未修改A源文件。第一次取得加油/进度的原图及尺寸，之后切到home时协议返回空错误，整个运行未通过；四项清理true。
5. X单独检查home，取得正常、历史展开、资料展开、读取失败的原图及节点计数。切换空数据场景时响应超时，整个运行未通过。清理输出为`cloudRestored=true/sessionRestored=false/fixtureRemoved=true/savedRemoved=true`，不写成四项全过。
6. 随后定向清理检查：**没有残留测试身份、夹具或备份，当前role为空且identityValid=false**，检查没有再修改身份。它不补造前一步`sessionRestored=true`，也不能证明所有原会话字段已完全复原。R1需修复核验失败前就删除恢复备份的流程。

所有业务值来自内存夹具，云方法被拦截，未操作真实提交/取消/绑定。X此次**没有成功跑完作者普通`--simulator`或完整视觉模式**；P2旧成功结果不能挪用。截图来自逻辑390×844、pixelRatio3、模拟iPhone12/13(Pro)、SDK3.17.3、模拟微信8.0.5、系统字号16；原PNG231×497，按缩放原图登记。不是物理设备。

## 4. 已看到和实测的改进

| 页面 | X实际证据 | 本次局部结论 |
| --- | --- | --- |
| UI-01，PDF8/9 | hero底259.4896，表单上沿241.4896，重叠−18px；表单宽354、左右内距18，按钮318×54，内宽比1；数量输入48px/500、单位18px、普通输入52px高 | 层叠、数量、全宽提交已还原；原生placeholder仅接线/CSS解析32px及截图核对，未直接测量伪节点 |
| UI-02，PDF10/11 | 当前1条/历史2条，共3个真实行节点；标题23px/600，白底行，状态色局限标签 | 原嵌套大色卡问题已解除；深墨玉顶栏＋浅白标题主面与目标方向一致 |
| UI-04，PDF14/15 | 标题24px/600；提醒卡`rgb(23,62,50)`，记录按钮白色、308×54、内宽比1；独立申请动作、历史和资料可展开 | 原浅色提醒主面、窄按钮和缺少渐进展开已修 |
| 底栏，三页 | 字号14px，选中600；选中标记实测14×3；图标沿用P1的24px生产例外 | 标记和层次已出现；安全区仍按SDK设备数据，不等于真机触控验收 |

G3-02的**有数据/失败分支**已取得真实渲染证据：默认折叠为data2/row0/empty0；展开为data2/row2/empty0；加载失败保前列表为data2/row2/empty0。**空数据分支row0/empty1还没验证，G3-02整体保持未关闭。**

## 5. R1收口项

| 编号 | 证据与影响 | A动作 |
| --- | --- | --- |
| P3A-R1-01 | 当前作者测量链失败；X替代接口能测到尺寸；当前视觉manifest仍从旧47项生成，漏了新增bottom-nav.wxss | 修复作者runner，完整覆盖48项及运行脚本hash；分阶段留证，真实完成普通/视觉模式。X脚本是可参考诊断，不可改名冒充作者通过 |
| P3A-R1-02 | 空数据切换中断；home运行恢复核验false时仍删除备份；未完成空态/长名/大数/多宽度证据 | 单独定位场景切换/清理；保留恢复备份至核验成功。补row0/empty1、请求最近单空/错及长名大数。320/375/430必须实际窗口检查，不能mock宽度冒充 |
| P3A-R1-03 | `02-request-bottom.png`在390逻辑宽下把最近一单的`2026-09-28`拆成两行，`28`孤立；整行和查看入口的宽度分配未妥善处理 | 保留真实日期，日期作为完整单元排版，长内容允许整块换行；不硬编码示例或截断日期 |
| P3A-R1-04 | home折叠标题实测18px/700；PDF14页对应已冻结源HTML为15px/500、52px热区，当前次级入口偏重 | 只校准历史/资料折叠标题为15px/500并保持至少52px热区；正文/主按钮仍18px，不整体缩字 |

以上四项只收尾P3-A，不要求再次重做已经确认的三页结构。未知根因写未知，不添加业务接口。320/375/430、原生placeholder伪节点、读屏、系统大字、实体键盘/触控、Android/iPhone型号/OS/真实微信均按缺口分别记录。

## 6. 交回

做了什么：核实48项交付和613项本地PASS，独立取得三页7张选用原图、尺寸及部分G3-02节点证据；裁定R1后再复验。

产出文件路径：本报告、`tasks/round-jade-01-a-p3-r1.md`、`tasks/jade-01-p3a-x-snapshot.json`、`output/jade-01-p3a-x-review/index.html`；字节/hash以快照及交回命令为准。

待确认：不需要再次选择设计稿；现缺运行/边界/清理证据。没有C独立审查、真云/部署/MATCH或真机验收。

下一步：需求方将R1任务交给A；X已核对该小范围，可据此实施。P3-B继续等待，B后端本包保持停止。没有跨对话消息、提交或部署。
