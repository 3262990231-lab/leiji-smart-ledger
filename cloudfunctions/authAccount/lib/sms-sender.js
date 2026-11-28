'use strict';

/**
 * sms-sender —— R5 腾讯云短信适配。
 *
 * 安全边界：
 *   · 只有配置完整时才加载腾讯云短信 SDK；未配置 → loadSender() 返回 null，
 *     authAccount.sendCode 统一返回 SERVICE_UNAVAILABLE（不创建“已发送”挑战、不假成功）；
 *   · 配置只从受控服务端环境读取，秘密不落前端/报告/Git；describeConfig 只回脱敏状态。
 *
 * 真实接入前置：供应商主体、签名、模板、费用/套餐、授权测试号码和云密钥。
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
    realSendImplemented: true,
    region: String(source.TENCENT_SMS_REGION || 'ap-guangzhou').trim(),
  };
}

/**
 * 生产加载入口：配置不完整返回 null；配置完整时只允许腾讯云真实发送。
 * 离线测试用 authAccount._test.setSmsSender(fn) 注入内存发送器；不接受客户端开关。
 */
function loadSender(env) {
  const source = env || process.env || {};
  const config = resolveConfig(source);
  if (!config.configured) return null;
  try {
    const { sms } = require('tencentcloud-sdk-nodejs-sms');
    const Client = sms.v20210111.Client;
    const client = new Client({
      credential: { secretId: String(source.TENCENT_SECRET_ID), secretKey: String(source.TENCENT_SECRET_KEY) },
      region: config.region,
      profile: { signMethod: 'TC3-HMAC-SHA256', httpProfile: { reqMethod: 'POST', reqTimeout: 15 } },
    });
    return async function sendTencentSms(phoneE164, code) {
      const response = await client.SendSms({
        PhoneNumberSet: [String(phoneE164)], SmsSdkAppId: String(source.TENCENT_SMS_SDK_APP_ID),
        SignName: String(source.SMS_SIGN_NAME), TemplateId: String(source.SMS_TEMPLATE_LOGIN),
        TemplateParamSet: [String(code)],
      });
      const status = response && Array.isArray(response.SendStatusSet) && response.SendStatusSet[0];
      if (!status || status.Code !== 'Ok' || status.Status && status.Status !== 'Ok') throw new Error('SMS_SEND_FAILED');
    };
  } catch (_) { return null; }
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
    note: config.configured ? 'tencent SMS adapter loaded; secrets are server-side only' : 'unconfigured → SERVICE_UNAVAILABLE; no real SMS sent',
  };
}

module.exports = {
  REQUIRED_CONFIG_KEYS: REQUIRED_CONFIG_KEYS,
  PROVIDERS: PROVIDERS,
  resolveConfig: resolveConfig,
  loadSender: loadSender,
  describeConfig: describeConfig,
};
