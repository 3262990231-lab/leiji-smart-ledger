'use strict';

/**
 * sms-sender —— R3 短信发送适配（mock-only，真实供应商未授权/未实现）。
 *
 * 安全边界：
 *   · 本包不安装/调用任何真实短信 SDK，不购买套餐，不发真实短信；
 *   · 供应商未配置或真实适配未实现 → loadSender() 返回 null，
 *     authAccount.sendCode 统一返回 SERVICE_UNAVAILABLE（不创建“已发送”挑战、不假成功）；
 *   · 配置只从受控服务端环境读取，秘密不落前端/报告/Git；describeConfig 只回脱敏状态。
 *
 * 真实接入前置（另行授权）：供应商主体、签名、模板、费用/套餐、授权测试号码、
 * 真实 SDK 版本与调用凭据。所需键名见 REQUIRED_CONFIG_KEYS（仅键名，不含值）。
 */

const REQUIRED_CONFIG_KEYS = {
  common: ['SMS_PROVIDER', 'SMS_SIGN_NAME', 'SMS_TEMPLATE_LOGIN'],
  tencent: ['TENCENT_SECRET_ID', 'TENCENT_SECRET_KEY', 'TENCENT_SMS_SDK_APP_ID'],
};

const PROVIDERS = ['tencent', 'mock'];

/** 解析配置（只读 env；不记录/不回显秘密值）。 */
function resolveConfig(env) {
  const source = env || process.env || {};
  const provider = String(source.SMS_PROVIDER || '').trim().toLowerCase();
  const missing = [];
  if (!provider) missing.push('SMS_PROVIDER');
  else if (PROVIDERS.indexOf(provider) === -1) missing.push('SMS_PROVIDER(unsupported)');
  ['SMS_SIGN_NAME', 'SMS_TEMPLATE_LOGIN'].forEach(function (key) {
    if (!String(source[key] || '').trim()) missing.push(key);
  });
  if (provider === 'tencent') {
    REQUIRED_CONFIG_KEYS.tencent.forEach(function (key) {
      if (!String(source[key] || '').trim()) missing.push(key);
    });
  }
  return {
    provider: provider || null,
    configured: missing.length === 0 && provider === 'tencent',
    missing: missing,
    realSendImplemented: false,
  };
}

/**
 * 生产加载入口：本包只交付 mock 适配，真实供应商未实现，因此恒返回 null。
 * 离线测试用 authAccount._test.setSmsSender(fn) 注入内存发送器；不接受客户端开关。
 */
function loadSender() {
  return null;
}

/** 脱敏配置描述：只回键名/布尔状态，绝不回显秘密值。 */
function describeConfig(env) {
  const config = resolveConfig(env);
  return {
    provider: config.provider,
    configured: config.configured,
    missingKeys: config.missing.slice(),
    realSendImplemented: config.realSendImplemented,
    requiredKeys: {
      common: REQUIRED_CONFIG_KEYS.common.slice(),
      tencent: REQUIRED_CONFIG_KEYS.tencent.slice(),
    },
    note: 'real provider adapter not installed in R3-B02; unconfigured → SERVICE_UNAVAILABLE; no real SMS sent',
  };
}

module.exports = {
  REQUIRED_CONFIG_KEYS: REQUIRED_CONFIG_KEYS,
  PROVIDERS: PROVIDERS,
  resolveConfig: resolveConfig,
  loadSender: loadSender,
  describeConfig: describeConfig,
};
