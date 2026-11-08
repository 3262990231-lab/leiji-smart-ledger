# 参考研究简报 · 2026-10-29

目标：原生微信小程序新增用户名密码注册及安全操作，并修键盘浮层；复用现有自建 authAccount，不迁移账号、不引入新认证框架。研究仅支持设计，不授予安装、开通、部署或真实发送权限。

## 开源参考

| 项目 | 查询时信息 | 实际阅读入口 | 采用与不采用 |
| --- | --- | --- | --- |
| [Tencent/tdesign-miniprogram](https://github.com/Tencent/tdesign-miniprogram) | MIT；页面约1.8k stars；release 1.16.1（2026-09-09，短提交 e6f1ec7） | [popup.ts](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/popup/popup.ts)、[input.ts](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/input/input.ts) | 参考浮层状态/关闭事件与输入焦点、失焦、键盘高度事件分离；不整库替换墨玉组件，不把历史 issue 当本机黑块根因 |
| [better-auth/better-auth](https://github.com/better-auth/better-auth) | MIT；页面约30.5k stars；最新稳定显示 v1.7.14，页面发布日期10月26日；另有1.8 beta | [username/index.ts](https://github.com/better-auth/better-auth/blob/main/packages/better-auth/src/plugins/username/index.ts) | 参考用户名规范化、唯一性、登录名与显示名分离、统一凭证校验与未知用户名等价耗时；不安装其框架，不照搬邮箱注册流程 |

以上 stars 是页面近似显示值，日期为查询日，非精确实时计数。GitHub API 在本地网络代理上不可访问，未虚构精确 stars 或完整 commit；代码阅读使用 develop/main 页面，不作为可直接复制的固定依赖。仅借鉴模式，未复制开源产品代码，不增加依赖和许可证分发负担。

已排除 TencentCloudBase/cloudbase-js-sdk：仓库页显示2025-05-05归档，不用其旧实现作为新增认证基线。

## 官方核对

- [微信官方 API 类型定义](https://github.com/wechat-miniprogram/api-typings/blob/master/types/wx/lib.wx.api.d.ts)：onKeyboardHeightChange 自2.7.0；offKeyboardHeightChange 自2.9.2，移除时传同一监听函数，不能无参误删其他组件监听。getWindowInfo 自2.20.1，使用 windowHeight、safeArea、screenTop 等实际窗口信息。查询日2026-10-29，官方网页抓取不可用时采用官方仓库定义，未冒充已在手机验证。
- [微信键盘接口原文入口](https://developers.weixin.qq.com/miniprogram/dev/api/device/keyboard/wx.onKeyboardHeightChange.html)、[窗口接口入口](https://developers.weixin.qq.com/miniprogram/dev/api/base/system/wx.getWindowInfo.html)：本次网页读取不可用，实施时按真实基础库与官方定义做能力检测；API 存在不等于键盘事件顺序在所有设备相同。
- [CloudBase 账号密码登录](https://docs.cloudbase.net/authentication-v2/method/username-login)：托管认证不支持仅用户名+密码直接注册。该约束属于托管产品 API；本项目已有自建账号体系，因此扩展自己的 authAccount，不错误调用托管 signUp 或伪造邮箱/手机号。

## 本仓库映射

- 复用：credentials.js 的 PBKDF2 参数、原事务与一次性证明、onboarding 资料规则、会话版本撤销、可信 AppID/ENV/OPENID 来源校验。
- 改造：session-state 与 device-grant 的切身份/设备凭据同步；注册 route 的跳板；登录浮层键盘控制；安全状态 phone/password 耦合。
- 新增：用户名/账号级密码适配、注册配置读取、完成注册闸门、安全核验及换绑动作、只限相应所有者的新测试。
- 不采用：把联系手机号当登录凭证；用昵称恢复老板；给注册老板自动加资格；缺短信时使用固定验证码；用页面隐藏替代后端状态校验。

## 风险与验证

同账号不同登录别名需共享口令及限流；并发用户名创建须事务唯一；密码迁移后不允许回退旧 hash；续登录来源范围与最后身份必须分清。密码/验证码/认证材料不进入日志、草稿、截图或持久化请求结果。所有身份与凭证变更使用正反例测试，独立安全审查未执行，旧 C 保持停止。本简报不提供生产法律条款，也不确认实际供应商配置。
