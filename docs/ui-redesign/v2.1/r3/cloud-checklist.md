# R3 云核验与第一阶段手机单

## CLOUD-00 安全边界

本单不自带云写授权。先登记AppID、env、测试账号匿名编号、包生成时间/来源、云函数下载指纹。当前配置不等于最终环境；沿docs/76主体闸门，不默认向旧环境增加资源。读取现有日志/元数据与执行登录不同：登录、resume、refresh都会写会话/限流记录；后者必须用明确授权测试账号及环境。

不运行现有tools/probe-collections.ps1来“纯只读启动”：它会启动IDE并运行App。优先连接用户已打开且已确认环境的调试会话；只执行集合最小get探针，不主动登录/导航/热启动。无法连接时记录BLOCKED及原因，不反复开关工具。

## CLOUD-01 检查表

1. **包**：读本地project.config和utils/config、当前IDE项目根及手机预览来源。旧二维码文件存在不算版本一致；来源不明先记未知，不凭截图标题猜。
2. **云函数**：只读获取authAccount已部署版本或下载至新的证据目录，与当前全部部署源/依赖清单比较；不要只比index。成功部署回执不替下载MATCH。
3. **集合**：按source-inventory当前引用，核accounts、account_credentials、account_sessions、account_device_grants、tenant_memberships、owner_entitlements、tenant_settings、auth_challenges、auth_throttle、request_keys、users。只查存在和权限，不输出业务行。
4. **探针解释**：ResourceNotFound/明确集合不存在记MISSING；Permission denied只说明本次客户端无读取权，不等于不存在，也不能单独证明所有主体权限配置正确。返回DATA只保留行数并报安全风险，禁止打印内容。超时记UNKNOWN，最多一次有间隔复核，不洗成PASS。
5. **日志**：关联同次客户端action及应用requestId、平台调用requestId；两者不一定相同，不混填。按准确时间范围查询authAccount、相关数据库系统错误。命令版本以实际CLI帮助为准，不安装/升级CLI或申请新日志资源来绕过授权。[官方检索](https://docs.cloudbase.net/cli-v1/logs/search)
6. **定位**：依次区分基础认证、enable、resume、refresh、导航。依据错误码、函数版本及集合核验确定最小修复，不能把所有失败写成网络错误。

记录每项：时间、环境、工具/命令、请求ID、判定、脱敏原始证据路径、是否实际云读/云写。未跑填NOT_RUN，无法连接填BLOCKED。

## CLOUD-02 最小诊断补丁条件

现有日志不能定位时，由X先签B-DIAG白名单；只补安全字段action/phase/publicCode/sdkCode/platformRequestId/applicationRequestId/retryable，禁止原始event、err对象/完整stack、令牌及个人信息。SDK错误消息可能含查询数据，不直接打印；先用固定分类映射。

前端显示易懂错误＋可复制的问题编号；不显示内部集合/角色参数。脱敏规则需要正反例，日志测试用运行内存随机秘密，输出秘密命中数必须0。诊断成功不等于业务修复成功。未取得可证实根因前不批量重写认证。

## CLOUD-03 手机第一阶段出口

前置：授权测试账号、隔离测试代理、已核包/env、合适网络；记录Android/iPhone机型、系统、微信及基础库版本。

1. 只执行一次完整登录，记录时间与应用问题编号。
2. 观察enable/resume/refresh各实际结果；不在失败时连续点击制造限流。
3. 进入该账号合法岗位首页，核代理显示名；不得默认磊城或用缓存role赋权。
4. 发起一项该岗位合法业务读取，确认不是占位/缓存示例。
5. 返回、结束小程序并重新打开，冷启动结果另记阶段2证据，不能用热返回替代。

如果第1—4步不通过，本阶段不关闭；保留日志和表单，无自动重发业务写。最终交付最小修复前后文件/环境差异、重放结果、仍未验证层。需要建集合、部署或测试写入时先提交具体对象清单，不扩大到真实经营数据。
