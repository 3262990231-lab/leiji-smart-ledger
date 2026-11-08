'use strict';
const session = require('../../../utils/session-state');
const nav = require('../../../utils/nav');
Page({
  data: { selected: '', initial: false, loading: true, switching: false, errorMessage: '', theme: '' },
  onLoad() { return this.loadIdentity(); },
  async loadIdentity() {
    if (!session.authState().sessionToken) { nav.returnToEntry(); return; }
    const ticket = session.capture();
    this.setData({ loading: true, errorMessage: '', theme: session.themeOf(session.authState().accountId) });
    try {
      if (session.authState().entryFoundation) {
        const v = await session.getEntryOnboarding();
        if (!this._unloaded && session.isCurrent(ticket)) {
          if (v.nextStep === 'registerAccount') {
            wx.redirectTo({ url: '/pages/account/register/register' });
            return;
          }
          this.setData({ initial: v.selectedIdentity === null, selected: '', loading: false });
        }
      } else this.setData({ initial: false, selected: '', loading: false });
    } catch (e) { if (!this._unloaded && session.isCurrent(ticket)) this.setData({ loading: false, errorMessage: e.message }); }
  },
  onPickUser() { if (!this.data.loading && !this.data.switching) this.setData({ selected: 'user' }); },
  onPickOwner() { if (!this.data.loading && !this.data.switching) this.setData({ selected: 'owner' }); },
  async onContinue() {
    const identity = this.data.selected;
    if (!identity || this.data.loading || this.data.switching || this.data.errorMessage) return;
    this.setData({ switching: true, errorMessage: '' });
    const ticket = session.capture();
    try {
      let url;
      if (this.data.initial) {
        const a = session.authState();
        await session.selectEntryIdentity(identity, a.onboardingVersion, session.requestId());
        url = (await session.continueEntry()).url;
      } else url = await session.switchAccountIdentity(identity);
      if (!this._unloaded && url) wx.redirectTo({ url });
    } catch (e) { if (!this._unloaded && (session.isCurrent(ticket) || e.code !== 'SESSION_CHANGED')) this.setData({ errorMessage: e.message }); }
    finally { if (!this._unloaded) this.setData({ switching: false }); }
  },
  onReload() { if (!this.data.switching) return this.loadIdentity(); },
  onToLogin() { if (!this.data.switching) nav.returnToEntry(); },
  beforeLeave() { return !this.data.switching; },
  onUnload() { this._unloaded = true; },
});
