# JADE-01 · A-P3-R3：清理诊断脱敏

## 1. 身份、授权与基线

你是A。X已核对本补丁两文件范围，用户转交后可执行，无接口变化，不重复同一首次复述。HEAD=`7a4217d78f985aea229cabf23605e4222a56b5db`。P3-B不放行。

当前runner：109068字节/hash `1e6e917c6c70aebd95276df59537bbe0cd584dc02e35b6b77d54840f2fba8fca`。A报告：132082字节/hash `b61db252f55bca79f43c62d5441622271a3f4cdbf69aca5f6c6dd3bf23f7ea4d`。其余47项沿用R1快照且X刚复核不变；R2证据继续指向项目外原件。

## 2. 唯一目标

关闭JADE-R2-X-01：清理/场景诊断不输出原始openid，保留身份保护、恢复判定和真实诊断。补离线负例，追加准确交付说明。截图环境不在本包处理。

## 3. 必读

AGENTS硬规则6、76当前入口、[R2 X复验](jade-01-p3r2-x-review.md)、[历史错误](../docs/ui-redesign/error-history.md)JH-05/09/11、两份墨玉技能。T2 PDF与R2其他约束保持，不重选目标稿。

## 4. 两文件白名单

| 绝对路径 | 允许内容 |
| --- | --- |
| C:/Users/180423/WeChatProjects/miniprogram-7/tools/local-test/run-jade-user.js | 清理/场景诊断脱敏及对应离线负例；保留原84项ID/业务语义 |
| C:/Users/180423/WeChatProjects/miniprogram-7/tasks/delivery-jade-01-a.md | 在原132082字节之后追加R3；保留R2原始失败与表述，再追加更正 |

所有生产WXML/WXSS/JS、其他测试、共享mock、自检、项目设置、云、图标、X文档和旧证据只读。新验证日志用项目外独立临时目录，报告写绝对路径/字节/hash；不复制旧证据进项目。

## 5. 已复现的问题

runner当前第775行返回原始`globalData.openid`，第778行写入`cleanupObservation`，第853行打印；flush会把同一个对象写盘。清理尚未检查身份归属。X使用纯合成身份执行实际`cleanupRuntime(ctx,false,false)`，结果/console/flush都含该原值，身份本身未改。证据：`C:/Users/180423/AppData/Local/Temp/jade-01-x-p3r2-review-cVcFjy/privacy-regression.json`。

## 6. 实施契约与正反例

在小程序侧完成身份比较，仅输出布尔或有限枚举，例如identityPresent、knownFixtureIdentity、identityMatchesBackup；未知/未观测分别明确。场景追踪改用普通/长名等固定夹具标签，不把当前会话openid或其可识别变体带回日志。

原始值仍可留在原有受控内存备份和身份判断中，不能删除业务身份字段、备份数据或恢复逻辑。`fields.openid=true`这种逐字段布尔结果保留；不写“源码不许出现openid”这类破坏正常逻辑的笼统断言。

正例：正常夹具、未安装夹具但已有原会话、未知身份拒绝恢复三种分支，都只输出必要布尔/标签。反例：原始标识进入结果对象、console、flush或identityTrail/scenarios；仅隐藏console但JSON仍有原值；为通过检查删掉归属保护或恢复核验。

用合成敏感标记运行实际清理函数，分别捕获结果/console/flush，断言标记不出现，并核未知身份保持、失败备份保留及正常恢复结果不退化。已有84条和缺节点/拆行/恢复失败负例保持。不要连接真实设备来验证日志泄露。

## 7. 必须保留

48项当前manifest、主失败/清理失败分离、备份/恢复/后查三事实、先清理再断开、未知身份保护、日期分项证据、页面业务、权限/欠款/分页/异步守卫全部不变。不得重排截图与日期检查顺序，不借本包扩写runner功能。

## 8. 验收命令与停止边界

只执行离线user/foundation/progress和双解释器selfcheck（明确实际可执行文件/版本），加新增脱敏行为负例。原628个不同用例＋1旧DEFECT为起点，不能减少原ID。新未跟踪文件不能只靠git diff --check；也核字节/hash和文件空白。

**本包不运行任何`--simulator`/恢复模式、微信探针或截图，不执行CLI auto/清缓存，不重装/关闭IDE或安装软件。** 当前已停止的微信验收由X另行安排。无新微信图是本包的既定边界，不能为补图再启动。

## 9. 交付与停止

原报告132082字节前缀必须完整。追加R3修改、当前48项、实际离线输出、脱敏三分支结果、原图/运行缺口保持、文件绝对路径/字节/hash。更正R2“不再硬写saved=true”：当前调用参数仍是true,true，变化在函数内部观测；本包不顺手改入口语义。

按四行交X，交回即停，不提交部署、不派代理/跨聊天发送、不进入P3-B。历史档案由X核对后维护。

## 10. 冲突报告

若修复必须改白名单外文件或改变恢复语义，先交准确文件、行号、合成复现和原因给X。对未观测值保留未知，不伪造脱敏通过、恢复成功或微信验收。
