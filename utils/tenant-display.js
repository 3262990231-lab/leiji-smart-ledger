'use strict';

const { call } = require('./cloud');
const session = require('./session-state');

async function resolve(preferred) {
  const current = session.usableAgentName(preferred) || session.agentName();
  if (current && !session.looksLikeAgentCode(current) && current !== '代理名称未设置') return current;
  const auth = session.authState();
  if (!auth.contextToken) return current;
  try {
    const data = await call('tenantSettings', {
      action: 'get',
      schemaVersion: 2,
      contextToken: auth.contextToken,
    });
    const name = data && session.usableAgentName(data.tenantDisplayName, data.publicAgentCode);
    if (name) return session.setAgentDisplayName(name, data.publicAgentCode) || name;
  } catch (err) {
    // 页面继续显示已有名称或安全占位，不把名称读取失败升级成登录失败。
  }
  return current;
}

module.exports = { resolve };
