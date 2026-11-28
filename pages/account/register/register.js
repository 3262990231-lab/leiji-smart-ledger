'use strict';

const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');

function targetFor(step) {
  if (step === 'registerAccount' || step === 'chooseIdentity') return '/pages/account/identity/identity';
  if (step === 'customerProfile' || step === 'ownerProfile') return '/pages/account/onboarding/onboarding';
  if (step === 'bindAgent') return '/pages/account/bind/bind';
  if (step === 'activateOwner') return '/pages/account/activation/activation';
  return '';
}

Page({
  data: { theme: '', message: '正在进入注册流程…' },
  onLoad() { return this.routeEntry(); },
  async routeEntry() {
    const a = session.authState();
    this.setData({ theme: session.themeOf(a.accountId || a.accountRef) });
    if (!a.sessionToken || !a.entryFoundation) { nav.entryBridge(this, {}); return; }
    const target = targetFor(a.nextStep);
    if (target) { wx.redirectTo({ url: target }); return; }
    try {
      const out = await session.continueEntry();
      if (out && out.url) wx.redirectTo({ url: out.url });
      else this.setData({ message: '注册步骤暂不可用，请返回入口重新验证' });
    } catch (e) { this.setData({ message: e.message || '注册步骤暂不可用，请返回入口重新验证' }); }
  },
  onBack() {
    session.cancelAuthentication(session.capture());
    nav.entryBridge(this, {});
  },
});
