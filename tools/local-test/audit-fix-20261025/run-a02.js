'use strict';
/**
 * AF-A02 · 恢复、错误反馈与入口定向用例。
 *
 * 本脚本只采集 L：实际页面/组件模块、真实 WXML 事件与现有 session/cloud/nav
 * 模块 + 隔离 wx/云传输替身。不采集微信原生 W、连接态 D、CLOUD、C-I 或真机。
 */

const assert = require('assert');
const childProcess = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const entry = require('../jade-v2-1/run-r3-entry-pages');
const { fixture, page } = entry;
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const tests = [], results = [];
const test = (id, scenario, fn) => tests.push({ id, scenario, fn });
const clone = value => structuredClone(value);

function fire(pageObject, handler, options = {}) {
  assert.strictEqual(typeof pageObject[handler], 'function', handler + ' 必须存在');
  return pageObject[handler]({
    currentTarget: { dataset: options.dataset || {} },
    detail: options.detail || {},
  });
}

function component(s, rel) {
  let definition;
  global.Component = value => { definition = value; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  assert(definition, 'Component() not called: ' + rel);
  const instance = {
    data: clone(definition.data || {}),
    events: [],
    triggerEvent(name, detail) { this.events.push({ name, detail }); },
  };
  instance.setData = patch => {
    for (const [key, value] of Object.entries(patch || {})) {
      const parts = key.split('.');
      let cursor = instance.data;
      for (const part of parts.slice(0, -1)) cursor = cursor[part] || (cursor[part] = {});
      cursor[parts[parts.length - 1]] = value;
    }
  };
  Object.assign(instance, definition.methods || {});
  instance.__definition = definition;
  if (definition.lifetimes && definition.lifetimes.attached) definition.lifetimes.attached.call(instance);
  return instance;
}

async function waitFor(predicate, label, timeout = 1500) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await tick();
  }
  throw new Error('等待超时：' + label);
}

function countAction(s, action) {
  return s.calls.filter(call => call.data && call.data.action === action).length;
}

function contextReply(s, role = s.session.authState().role) {
  return s.ok(Object.assign(s.contextView(role), { serverNowMs: Date.now() }));
}

test('AF-A02-01', '密码按 Unicode 码点 6—64；原生容量容纳 64 个补充平面字符；失败/关闭清秘密且丢旧响应', async () => {
  const js = read('components/login-sheet/login-sheet.js');
  const wxml = read('components/login-sheet/login-sheet.wxml');
  assert(js.includes('Array.from(password).length'));
  assert(wxml.includes('maxlength="128"'));

  const cases = [
    { label: '5 ascii', password: 'a'.repeat(5), sends: false },
    { label: '6 ascii', password: 'a'.repeat(6), sends: true },
    { label: '64 ascii', password: 'a'.repeat(64), sends: true },
    { label: '65 ascii', password: 'a'.repeat(65), sends: false },
    { label: '33 supplementary', password: '😀'.repeat(33), sends: true },
    { label: '5 supplementary', password: '😀'.repeat(5), sends: false },
    { label: '6 supplementary', password: '😀'.repeat(6), sends: true },
  ];
  for (const item of cases) {
    const s = fixture('staff');
    s.handler = () => s.fail('AUTH_FAILED', 'INTERNAL_STACK_SHOULD_NOT_RENDER');
    const c = component(s, 'components/login-sheet/login-sheet.js');
    c.setData({ visible: true, mode: 'password', phone: '13800138000', loginId: 'test_user' });
    c._secrets.password = item.password;
    await c.onSubmit();
    assert.strictEqual(countAction(s, 'passwordLogin'), item.sends ? 1 : 0, item.label);
    assert.strictEqual(c._secrets.password, '', item.label + ' 失败仍清密码');
    assert.strictEqual(c._secrets.code, '', item.label + ' 失败仍清验证码');
    if (item.sends) assert.strictEqual(c.data.errorMessage.includes('INTERNAL_STACK'), false);
  }

  const s = fixture('staff');
  let release;
  s.handler = () => new Promise(resolve => { release = resolve; });
  const c = component(s, 'components/login-sheet/login-sheet.js');
  c.setData({ visible: true, mode: 'password', phone: '13800138000', loginId: 'test_user' });
  c._secrets.password = 'a'.repeat(6);
  const pending = c.onSubmit();
  await tick();
  assert.strictEqual(countAction(s, 'passwordLogin'), 1);
  c.close();
  c.setMode('sms');
  assert.strictEqual(c._secrets.password, '');
  assert.strictEqual(c._secrets.code, '');
  release(s.fail('AUTH_FAILED'));
  await pending;
  assert.strictEqual(s.nav.length, 0, '关闭/切方式后的旧认证响应不得导航');
});

test('AF-A02-10', 'recover/bindPhone 按服务端 retryAfter 显示倒计时、前后台重算、换号不复用挑战且不重置限流', async () => {
  const nativeNow = Date.now;
  let now = nativeNow();
  Date.now = () => now;
  try {
    const s = fixture('staff');
    const purposes = [];
    s.handler = d => {
      if (d.action === 'getSecurityState') return s.ok({ contractRevision: '2.1-r4', phoneCredentialBound: false, passwordSet: false, maskedCredentialPhone: null });
      if (d.action === 'sendCode') {
        purposes.push(d.purpose);
        return s.ok({ challengeId: 'challenge-' + d.purpose, retryAfterSeconds: 7 });
      }
      return s.baseHandler(d);
    };

    const recover = page(s, 'pages/account/recover/recover.js');
    await recover.ready;
    recover.onShow();
    await fire(recover, 'onInput', { dataset: { field: 'phone' }, detail: { value: '13800138000' } });
    await recover.onSendCode();
    assert.strictEqual(recover.data.retrySeconds, 7);
    assert(read('pages/account/recover/recover.wxml').includes("retrySeconds + '秒后可重新获取'"));

    recover.onHide();
    now += 3000;
    recover.onShow();
    assert.strictEqual(recover.data.retrySeconds, 4);
    await fire(recover, 'onInput', { dataset: { field: 'phone' }, detail: { value: '13900139000' } });
    assert.strictEqual(recover._challenge, null, '换号销毁旧挑战');
    assert.strictEqual(recover.data.challengeReady, false);
    await recover.onSendCode();
    assert.strictEqual(countAction(s, 'sendCode'), 1, '换号不能绕过本页服务端退避');
    now += 4000;
    recover.updateCountdown();
    assert.strictEqual(recover.data.retrySeconds, 0);
    await recover.onSendCode();
    assert.strictEqual(countAction(s, 'sendCode'), 2);
    recover.onUnload();

    const security = page(s, 'pages/account/security/security.js');
    await security.ready;
    security.onShow();
    await fire(security, 'onPhoneInput', { detail: { value: '13800138000' } });
    await security.onSendBindCode();
    assert.strictEqual(security.data.retrySeconds, 7);
    assert(security._challenge && security._challenge.purpose === 'bindPhone');
    security.onHide();
    now += 2000;
    security.onShow();
    assert.strictEqual(security.data.retrySeconds, 5);
    await fire(security, 'onPhoneInput', { detail: { value: '13900139000' } });
    assert.strictEqual(security._challenge, null);
    await security.onSendBindCode();
    assert.strictEqual(countAction(s, 'sendCode'), 3);
    security.onUnload();

    assert.deepStrictEqual(purposes, ['recover', 'recover', 'bindPhone']);
    assert(read('pages/account/security/security.wxml').includes("retrySeconds + '秒后可重新获取'"));

    const unavailable = fixture('staff');
    unavailable.handler = d => d.action === 'sendCode' ? unavailable.fail('SERVICE_UNAVAILABLE') : unavailable.baseHandler(d);
    const r = page(unavailable, 'pages/account/recover/recover.js');
    r.onShow();
    await fire(r, 'onInput', { dataset: { field: 'phone' }, detail: { value: '13800138000' } });
    await r.onSendCode();
    assert(r.data.errorMessage.includes('短信服务暂不可用'));
    assert(r.data.errorMessage.includes('不会自动补发'));
    r.onUnload();
  } finally {
    Date.now = nativeNow;
  }
});

test('AF-A02-03', '云端 dark/version2 初始化；冲突重读真实版本且只由用户再次保存；preferences:null 不猜版本不覆盖', async () => {
  const s = fixture('staff');
  s.preferences = { theme: 'dark', version: 2 };
  s.session.setTheme('light');
  let lastUpdate = null;
  s.handler = d => {
    if (d.action === 'updatePreferences') {
      lastUpdate = structuredClone(d);
      return s.ok({ version: 3 });
    }
    return s.baseHandler(d);
  };
  const p = page(s, 'pages/common/mine/mine.js');
  await p.ready;
  assert.strictEqual(p.data.loading, false);
  assert.strictEqual(p.data.night, true);
  assert.strictEqual(p.data.themeReadable, true);
  assert.strictEqual(p._version, 2);
  assert.strictEqual(s.session.themeOf(), 'night');

  await fire(p, 'onNightChange', { detail: { value: false } });
  assert(lastUpdate);
  assert.strictEqual(lastUpdate.theme, 'light');
  assert.strictEqual(lastUpdate.version, 2);
  assert.strictEqual(s.session.themeOf(), '', '日间主题沿用现有空值口径');

  const conflict = fixture('staff');
  conflict.preferences = { theme: 'dark', version: 2 };
  let updateCount = 0;
  conflict.handler = d => {
    if (d.action === 'updatePreferences') {
      updateCount += 1;
      conflict.preferences = { theme: 'light', version: 4 };
      return conflict.fail('VERSION_CONFLICT');
    }
    return conflict.baseHandler(d);
  };
  const q = page(conflict, 'pages/common/mine/mine.js');
  await q.ready;
  await fire(q, 'onNightChange', { detail: { value: false } });
  assert.strictEqual(updateCount, 1, '冲突后不得自动重提');
  assert.strictEqual(q._version, 4, '冲突后必须重读真实版本');
  assert.strictEqual(q.data.night, false);
  assert.strictEqual(q.data.themeReadable, true);
  assert(q.data.saveError.includes('已重新读取'));

  const missing = fixture('staff');
  missing.preferences = null;
  missing.handler = d => d.action === 'updatePreferences'
    ? Promise.reject(new Error('必须禁止猜测版本后保存'))
    : missing.baseHandler(d);
  const m = page(missing, 'pages/common/mine/mine.js');
  await m.ready;
  assert.strictEqual(m.data.themeReadable, false);
  assert.strictEqual(m._version, null);
  assert.strictEqual(m.data.night, false);
  assert(m.data.saveError.includes('不会自动覆盖'));
  await fire(m, 'onNightChange', { detail: { value: true } });
  assert.strictEqual(countAction(missing, 'updatePreferences'), 0);
  assert(read('pages/common/mine/mine.wxml').includes('disabled="{{saveBusy || !themeReadable}}"'));
  missing.preferences = { theme: 'dark', version: 5 };
  await m.onRetryPreferences();
  assert.strictEqual(m.data.themeReadable, true);
  assert.strictEqual(m._version, 5);
  assert.strictEqual(m.data.night, true);
});

test('AF-A02-02', '个人/服务/代理 VERSION_CONFLICT 均禁存；中文字段本地远端对照；核对采用版本不自动写', async () => {
  for (const section of ['personal', 'service', 'agent']) {
    const role = section === 'agent' ? 'admin' : 'user';
    const s = fixture(role);
    s.agentName = '原代理名称';
    s.agentVersion = 2;
    let profileVersion = 1;
    let serviceVersion = 1;
    let agentVersion = 2;
    let conflict = true;
    const handler = (d, name) => {
      if (d.action === 'refreshContext') return contextReply(s, role);
      if (d.action === 'getContext') return s.ok(s.contextView(role));
      if (d.action === 'getProfile') {
        return s.ok(Object.assign(structuredClone(s.profile), {
          personalProfileVersion: profileVersion,
          serviceProfileVersion: s.profile.serviceProfile ? serviceVersion : null,
        }));
      }
      if (name === 'tenantSettings' && d.action === 'get') {
        return s.ok({ tenantDisplayName: s.agentName, agentProfileVersion: agentVersion, canEditAgentProfile: true, publicAgentCode: 'OWN001' });
      }
      if (d.action === 'updatePersonalProfile') {
        if (conflict) {
          conflict = false;
          profileVersion += 1;
          s.profile.personalProfile = { displayName: '远端个人更新', contactPhone: '' };
          return s.fail('VERSION_CONFLICT');
        }
        if (d.expectedVersion !== profileVersion) return s.fail('VERSION_CONFLICT');
        profileVersion += 1;
        s.profile.personalProfile = { displayName: d.displayName, contactPhone: d.contactPhone };
        return s.ok({ personalProfileVersion: profileVersion });
      }
      if (d.action === 'updateServiceProfile') {
        if (conflict) {
          conflict = false;
          serviceVersion += 1;
          s.profile.serviceProfile = { shopName: '远端服务更新', shopAddress: '', contactPhone: '' };
          return s.fail('VERSION_CONFLICT');
        }
        if (d.expectedVersion !== serviceVersion) return s.fail('VERSION_CONFLICT');
        serviceVersion += 1;
        s.profile.serviceProfile = { shopName: d.shopName, shopAddress: d.shopAddress, contactPhone: d.contactPhone };
        return s.ok({ serviceProfileVersion: serviceVersion });
      }
      if (d.action === 'updateAgentProfile') {
        if (conflict) {
          conflict = false;
          agentVersion += 1;
          s.agentName = '远端代理更新';
          return s.fail('VERSION_CONFLICT');
        }
        if (d.expectedVersion !== agentVersion) return s.fail('VERSION_CONFLICT');
        agentVersion += 1;
        s.agentName = d.tenantDisplayName;
        return s.ok({ tenantDisplayName: s.agentName, agentProfileVersion: agentVersion, unchanged: false });
      }
      return s.fail('SERVICE_UNAVAILABLE');
    };
    s.handler = handler;
    const p = page(s, 'pages/common/profile/profile.js');
    await p.ready;
    assert.strictEqual(p.data.loaded, true);
    if (section === 'agent') assert.strictEqual(p.data.agentLoaded, true);

    if (section === 'personal') {
      await fire(p, 'onInput', { dataset: { field: 'displayName' }, detail: { value: '本地个人' } });
      await p.onSave();
    } else if (section === 'service') {
      await fire(p, 'onInput', { dataset: { area: 'service', field: 'shopName' }, detail: { value: '本地门店' } });
      await p.onSaveService();
    } else {
      await fire(p, 'onInput', { dataset: { area: 'agent', field: 'tenantDisplayName' }, detail: { value: '本地代理' } });
      await p.onSaveAgent();
    }
    assert.strictEqual(p.data.conflicts[section], true, section + ' 冲突必须可见');
    const writesAfterConflict = ['updatePersonalProfile', 'updateServiceProfile', 'updateAgentProfile']
      .reduce((sum, action) => sum + countAction(s, action), 0);
    assert.strictEqual(writesAfterConflict, 1);
    if (section === 'personal') await p.onSave();
    else if (section === 'service') await p.onSaveService();
    else await p.onSaveAgent();
    assert.strictEqual(['updatePersonalProfile', 'updateServiceProfile', 'updateAgentProfile']
      .reduce((sum, action) => sum + countAction(s, action), 0), 1, section + ' 冲突后禁止重提');

    await p.onCheckRemote();
    assert(p.data.remoteText.includes('本地：'));
    assert(p.data.remoteText.includes('远端：'));
    assert(p.data.remoteText.includes(section === 'personal' ? '个人称呼' : section === 'service' ? '门店名称' : '代理名称'));
    assert(!p.data.remoteText.includes('"displayName"'));
    assert.strictEqual(['updatePersonalProfile', 'updateServiceProfile', 'updateAgentProfile']
      .reduce((sum, action) => sum + countAction(s, action), 0), 1, '核对不得自动写');

    s.modal = { confirm: true };
    await p.onAdoptVersions();
    assert.strictEqual(p.data.conflicts[section], false);
    assert.strictEqual(['updatePersonalProfile', 'updateServiceProfile', 'updateAgentProfile']
      .reduce((sum, action) => sum + countAction(s, action), 0), 1, '采用远端版本不得自动保存');
    if (section === 'personal') await p.onSave();
    else if (section === 'service') await p.onSaveService();
    else await p.onSaveAgent();
    assert.strictEqual(['updatePersonalProfile', 'updateServiceProfile', 'updateAgentProfile']
      .reduce((sum, action) => sum + countAction(s, action), 0), 2, '用户再次主动保存才发写');
  }

  const wxml = read('pages/common/profile/profile.wxml');
  assert(wxml.includes('conflicts.personal'));
  assert(wxml.includes('conflicts.service'));
  assert(wxml.includes('conflicts.agent'));
  assert(wxml.includes('中文字段对照') || wxml.includes('远端资料作核对'));
});

test('AF-A02-04', '代理读失败不清个人资料；本区可重试且重试保存/绑定为 0', async () => {
  const s = fixture('admin');
  s.agentName = '代理';
  let failAgent = true;
  s.handler = (d, name) => {
    if (name === 'tenantSettings' && d.action === 'get') {
      return failAgent
        ? s.fail('NETWORK_ERROR')
        : s.ok({ tenantDisplayName: s.agentName, agentProfileVersion: 3, canEditAgentProfile: true, publicAgentCode: 'OWN001' });
    }
    return s.baseHandler(d);
  };
  const p = page(s, 'pages/common/profile/profile.js');
  await p.ready;
  assert.strictEqual(p.data.loaded, true);
  assert.strictEqual(p.data.personalLoaded, true);
  assert.strictEqual(p.data.serviceLoaded, true);
  assert.strictEqual(p.data.agentLoaded, false);
  assert(p.data.agentError.includes('代理资料暂时无法加载'));
  assert.strictEqual(p.data.form.displayName, '本人称呼');
  const writeActions = ['updatePersonalProfile', 'updateServiceProfile', 'updateAgentProfile', 'bindV2'];
  const before = writeActions.reduce((sum, action) => sum + countAction(s, action), 0);
  failAgent = false;
  await p.onRetryAgentRead();
  assert.strictEqual(p.data.agentLoaded, true);
  assert.strictEqual(p.data.agentForm.tenantDisplayName, '代理');
  assert.strictEqual(writeActions.reduce((sum, action) => sum + countAction(s, action), 0), before);
  assert.strictEqual(countAction(s, 'getProfile'), 1, '代理区重试只重读代理区');
  assert(read('pages/common/profile/profile.wxml').includes('bindtap="onRetryAgentRead"'));
});

test('AF-A02-05', '绑定区分已识别与未完成；NOT_FOUND/EXPIRED/NETWORK 文案分型；当前解析无效时 bindV2 为 0', async () => {
  const wxml = read('pages/account/bind/bind.wxml');
  assert(wxml.includes('代理码已识别'));
  assert(wxml.includes('绑定尚未完成'));

  const expired = fixture('user');
  expired.handler = d => d.action === 'resolve'
    ? expired.ok({ valid: false, reason: 'EXPIRED', code: d.code })
    : expired.baseHandler(d);
  const e = page(expired, 'pages/account/bind/bind.js');
  await e.ready;
  e.onCodeInput({ detail: { value: 'ABC123' } });
  await waitFor(() => !e.data.resolving, 'expired resolve');
  assert(e.data.errorMessage.includes('已过期'));
  await e.onConfirm();
  assert.strictEqual(countAction(expired, 'bindV2'), 0);

  const network = fixture('user');
  let resolverCalls = 0;
  network.handler = d => {
    if (d.action === 'resolve') {
      resolverCalls += 1;
      return resolverCalls === 1
        ? network.ok({ valid: true, code: d.code, tenantName: '上次识别代理' })
        : network.fail('NETWORK_ERROR', 'INTERNAL_STACK_SHOULD_NOT_RENDER');
    }
    return network.baseHandler(d);
  };
  const n = page(network, 'pages/account/bind/bind.js');
  await n.ready;
  n.onCodeInput({ detail: { value: 'ABC123' } });
  await waitFor(() => !n.data.resolving && n.data.resolved.valid, 'first resolve');
  await n.onRetryResolve();
  assert.strictEqual(n.data.resolved.valid, false);
  assert.strictEqual(n.data.lastResolved.valid, true);
  assert(n.data.errorMessage.includes('网络暂时不可用'));
  assert(!n.data.errorMessage.includes('INTERNAL_STACK'));
  await n.onConfirm();
  assert.strictEqual(countAction(network, 'bindV2'), 0);

  for (const code of ['NOT_FOUND', 'NETWORK_ERROR']) {
    const s = fixture('user');
    s.handler = d => {
      if (d.action === 'resolve') return s.ok({ valid: true, code: d.code, tenantName: '已识别代理' });
      if (d.action === 'bindV2') return s.fail(code, 'INTERNAL_STACK_SHOULD_NOT_RENDER');
      return s.baseHandler(d);
    };
    const p = page(s, 'pages/account/bind/bind.js');
    await p.ready;
    p.onCodeInput({ detail: { value: 'ABC123' } });
    await waitFor(() => !p.data.resolving && p.data.resolved.valid, code + ' resolve');
    await p.onConfirm();
    assert.strictEqual(p.data.bound, false);
    assert.strictEqual(p.data.pending, code === 'NETWORK_ERROR');
    assert(p.data.errorMessage.includes(code === 'NOT_FOUND' ? '暂时无法完成绑定' : '绑定尚未完成'));
    assert(!p.data.errorMessage.includes('INTERNAL_STACK'));
    assert.strictEqual(s.nav.length, 0);
  }

  const retry = fixture('user');
  retry.handler = d => {
    if (d.action === 'resolve') return retry.ok({ valid: true, code: d.code, tenantName: '已识别代理' });
    if (d.action === 'bindV2') return retry.fail('NETWORK_ERROR');
    return retry.baseHandler(d);
  };
  const r = page(retry, 'pages/account/bind/bind.js');
  await r.ready;
  r.onCodeInput({ detail: { value: 'ABC123' } });
  await waitFor(() => !r.data.resolving && r.data.resolved.valid, 'retry resolve');
  await r.onConfirm();
  await r.onConfirm();
  const writes = retry.calls.filter(call => call.data.action === 'bindV2').map(call => call.data);
  assert.strictEqual(writes.length, 2);
  assert.deepStrictEqual(writes[0], writes[1], '结果未知只手动重试原键原载荷');
});

test('AF-A02-06', '核对入账缺 ID 结束 loading；网络失败可读重试；NOT_FOUND 对象不可用；错误态无假确认', async () => {
  const missing = fixture('finance');
  const cloudBefore = missing.calls.length;
  const m = page(missing, 'pages/finance/confirm/confirm.js', {});
  await m.ready;
  assert.strictEqual(m.data.loading, false);
  assert.strictEqual(m.data.ready, false);
  assert(m.data.notice.includes('缺少记录标识'));
  assert(m.data.errorMessage.includes('无法读取记录'));
  assert.strictEqual(missing.calls.length, cloudBefore);

  const s = fixture('finance');
  let mode = 'network';
  s.handler = d => {
    if (d.action !== 'recordDetailV2') return s.baseHandler(d);
    if (mode === 'network') return s.fail('NETWORK_ERROR');
    if (mode === 'notfound') return s.fail('NOT_FOUND');
    return s.ok({
      version: 3, couponType: 'paper', couponAmountCents: 500,
      paperEvidence: { fileIds: ['cloud://paper-a', 'cloud://paper-b'], faceValueCents: 500, remark: '核对' },
      paidAmountCents: 1000, debtAmountCents: 200, consumptionCents: 1700,
      occurredAt: Date.now(), orderId: 'ORDER-A02',
    });
  };
  const p = page(s, 'pages/finance/confirm/confirm.js', { recordId: 'RID-A02', version: 3 });
  await p.ready;
  assert.strictEqual(p.data.readFailed, true);
  assert.strictEqual(p.data.record, null);
  assert.strictEqual(p.data.ready, false);
  assert(read('pages/finance/confirm/confirm.wxml').includes('bindtap="onRetryLoad"'));

  mode = 'success';
  await p.onRetryLoad();
  assert.strictEqual(p.data.readFailed, false);
  assert.strictEqual(p.data.ready, true);
  assert.strictEqual(p.data.record.orderId, 'ORDER-A02');
  assert.deepStrictEqual(p.data.record.paperFiles, ['cloud://paper-a', 'cloud://paper-b']);

  const notFound = fixture('finance');
  notFound.handler = d => d.action === 'recordDetailV2' ? notFound.fail('NOT_FOUND') : notFound.baseHandler(d);
  const q = page(notFound, 'pages/finance/confirm/confirm.js', { recordId: 'MISSING', version: 2 });
  await q.ready;
  assert.strictEqual(q.data.notFound, true);
  assert.strictEqual(q.data.ready, false);
  assert.strictEqual(q.data.record, null);
  assert(q.data.notice.includes('当前对象不可用于核对入账'));
});

test('AF-A02-07', '纸券 3 张可点完整原图并定位索引；缺图/预览失败明示且不影响返回', async () => {
  const s = fixture('staff');
  const detail = page(s, 'pages/staff/requests/detail.js', {}, false);
  detail.setData({ req: { paperFiles: ['cloud://p1', 'cloud://p2', 'cloud://p3'] } });
  const detailToasts = [];
  detail.jadeToast = text => detailToasts.push(text);
  const previews = [];
  global.wx.previewImage = options => previews.push(options);
  const beforeCalls = s.calls.length;
  detail.onPreviewPaper({ currentTarget: { dataset: { index: 1 } } });
  assert.strictEqual(previews.length, 1);
  assert.strictEqual(previews[0].current, 'cloud://p2');
  assert.deepStrictEqual(previews[0].urls, ['cloud://p1', 'cloud://p2', 'cloud://p3']);
  assert.strictEqual(s.calls.length, beforeCalls, '预览只使用当前记录授权 fileId，不枚举存储');
  assert.strictEqual(s.nav.length, 0);

  const confirm = fixture('finance');
  const confirmPage = page(confirm, 'pages/finance/confirm/confirm.js', {}, false);
  confirmPage.setData({ record: { paperFiles: ['cloud://c1', 'cloud://c2', 'cloud://c3'] } });
  global.wx.previewImage = options => previews.push(options);
  confirmPage.onPreviewPaper({ currentTarget: { dataset: { index: 2 } } });
  assert.strictEqual(previews.length, 2);
  assert.strictEqual(previews[1].current, 'cloud://c3');
  assert.strictEqual(confirm.nav.length, 0);

  global.wx.previewImage = options => options.fail();
  detail.setData({ 'req.paperFiles': ['cloud://p1'] });
  detail.onPreviewPaper({ currentTarget: { dataset: { index: 0 } } });
  detail.setData({ 'req.paperFiles': [] });
  detail.onPreviewPaper({ currentTarget: { dataset: { index: 0 } } });
  assert(detailToasts.every(text => text.includes('照片暂时无法完整预览')));
  assert.strictEqual(s.nav.length, 0);
  assert(read('pages/staff/requests/detail.wxml').includes('bindtap="onPreviewPaper"'));
  assert(read('pages/finance/confirm/confirm.wxml').includes('bindtap="onPreviewPaper"'));
  assert(read('pages/staff/requests/detail.wxml').includes('共 {{req.paperFiles.length}} 张'));
  assert(read('pages/finance/confirm/confirm.wxml').includes('共 {{record.paperFiles.length}} 张'));
});

test('AF-A02-08', '二维码刷新先取最新状态；无/过期→有效一次出图；换新码清旧图；失败不沿用旧图', async () => {
  const s = fixture('admin');
  let mode = 'none';
  const imageCodes = [];
  s.handler = d => {
    if (d.action === 'status') {
      if (mode === 'fail') return s.fail('NETWORK_ERROR');
      if (mode === 'A') return s.ok({ code: { code: 'ABC123', expired: false, infinite: true } });
      if (mode === 'B') return s.ok({ code: { code: 'DEF456', expired: false, infinite: true } });
      return s.ok({ code: null });
    }
    if (d.action === 'image') {
      imageCodes.push(d.code);
      assert(['A', 'B'].includes(mode));
      return s.ok({ image: 'cloud://image-' + d.code });
    }
    return s.baseHandler(d);
  };
  const p = page(s, 'pages/admin/agent-code/agent-code.js', {}, false);
  p.setData({ role: 'admin', loading: false });

  await p.onRefresh();
  assert.strictEqual(countAction(s, 'status'), 1);
  assert.strictEqual(countAction(s, 'image'), 0);
  assert.strictEqual(p.data.agentCodeImage, '');

  mode = 'A';
  await p.onRefresh();
  assert.strictEqual(countAction(s, 'status'), 2);
  assert.strictEqual(countAction(s, 'image'), 1);
  assert.strictEqual(p.data.agentCodeImage, 'cloud://image-ABC123');

  mode = 'B';
  await p.onRefresh();
  assert.strictEqual(countAction(s, 'status'), 3, '本地仍显示有效码时刷新也必须先读服务端 status');
  assert.strictEqual(p.data.agentCode.code, 'DEF456');
  assert.strictEqual(p.data.agentCodeImage, 'cloud://image-DEF456');
  assert.deepStrictEqual(imageCodes, ['ABC123', 'DEF456'], '本地 A 有效、服务端 B 有效时只能取 B 的图片');

  mode = 'fail';
  await p.onRefresh();
  assert.strictEqual(countAction(s, 'status'), 4);
  assert.deepStrictEqual(imageCodes, ['ABC123', 'DEF456'], 'status 失败后不得继续请求 image');
  assert.strictEqual(p.data.agentCodeImage, '');
  assert.strictEqual(p.data.agentCode, null);
  assert(p.data.errorText.includes('暂时无法读取'));
  assert(read('pages/admin/agent-code/agent-code.js').includes('return this.loadCode(true)'));
});

test('AF-A02-09', '旧注册桥等待/失败/合法返回；慢响应与离页不导航；仅一次合法跳转；旧表单为 0', async () => {
  const wxml = read('pages/register/register.wxml');
  assert(!wxml.includes('<input'));
  for (const match of wxml.matchAll(/bind(?:tap|input|change)="([^"]+)"/g)) {
    assert(!['onInput', 'onSubmit', 'onToggleBindPanel', 'onScanCode', 'onConfirmBind'].includes(match[1]), '死交互不得保留：' + match[1]);
  }

  const slow = fixture('staff');
  let release;
  slow.session.continueEntry = () => new Promise(resolve => { release = resolve; });
  const p = page(slow, 'pages/register/register.js');
  await tick();
  assert.strictEqual(p.data.waiting, true);
  assert.strictEqual(slow.nav.length, 0);
  release({ url: '/pages/common/mine/mine' });
  await p.ready;
  assert.deepStrictEqual(slow.nav, [{ type: 'redirect', url: '/pages/common/mine/mine' }]);
  await p.onLoad();
  assert.strictEqual(slow.nav.length, 1, '重复 onLoad 只允许一次合法跳转');

  const failure = fixture('staff');
  failure.session.continueEntry = () => Promise.reject(Object.assign(new Error('INTERNAL_STACK'), { code: 'NETWORK_ERROR' }));
  const f = page(failure, 'pages/register/register.js');
  await f.ready;
  assert.strictEqual(f.data.waiting, false);
  assert(f.data.errorMessage.includes('返回安全入口'));
  assert(!f.data.errorMessage.includes('INTERNAL_STACK'));
  assert.strictEqual(failure.nav.length, 0);
  f.onBack();
  assert.strictEqual(failure.nav.at(-1).type, 'reLaunch');
  assert(failure.nav.at(-1).url.startsWith('/pages/index/index'));

  const leaving = fixture('staff');
  let releaseLate;
  leaving.session.continueEntry = () => new Promise(resolve => { releaseLate = resolve; });
  const l = page(leaving, 'pages/register/register.js');
  await tick();
  l.onUnload();
  releaseLate({ url: '/pages/common/profile/profile' });
  await l.ready;
  assert.strictEqual(leaving.nav.length, 0, '离页后的迟到响应不得导航');
});

test('AF-A02-11', 'staff/sales 记录页“我的”入口 L 通过；W/D 无连接保持 NOT_RUN', async () => {
  const output = childProcess.execFileSync(
    process.execPath,
    [path.join(ROOT, 'tools/local-test/jade-v2-1/run-r3-entry-pages.js')],
    { cwd: ROOT, encoding: 'utf8', timeout: 30000 }
  );
  assert(output.includes('R3_ENTRY_PAGES'));
  assert(output.includes('FAIL=0'));
  const record = read('pages/staff/record/record.wxml');
  assert(record.indexOf('data-part="record-agent-code"') < record.indexOf('data-part="record-mine"'));
  assert(record.indexOf('data-part="record-mine"') < record.indexOf('搜索本人备忘'));
  const s = fixture('staff');
  const p = page(s, 'pages/staff/record/record.js');
  await p.ready;
  p.onOpenMine();
  assert.strictEqual(s.nav.at(-1).url, '/pages/common/mine/mine');
});

test('AF-A02-12', '用户可见角色与字段中文；内部 action/字段保持原契约值', async () => {
  const labels = {
    user: '用户',
    staff: '工作人员',
    sales: '业务员',
    finance: '财务',
    admin: '老板',
  };
  for (const [role, label] of Object.entries(labels)) {
    const mineSource = fixture(role);
    const mine = page(mineSource, 'pages/common/mine/mine.js');
    await mine.ready;
    assert.strictEqual(mine.data.identityText, label);
    assert.strictEqual(mine.data.roleText, '');

    const profileSource = fixture(role);
    profileSource.handler = (d, name) => {
      if (name === 'tenantSettings' && d.action === 'get') {
        return profileSource.ok({ tenantDisplayName: '代理', agentProfileVersion: 2, canEditAgentProfile: true, publicAgentCode: 'OWN001' });
      }
      return profileSource.baseHandler(d);
    };
    const profile = page(profileSource, 'pages/common/profile/profile.js');
    await profile.ready;
    assert.strictEqual(profile.data.identityText, label);
  }

  const internal = fixture('user');
  let request = null;
  internal.handler = d => {
    if (d.action === 'updatePersonalProfile') {
      request = structuredClone(d);
      return internal.ok({ personalProfileVersion: 2 });
    }
    return internal.baseHandler(d);
  };
  const p = page(internal, 'pages/common/profile/profile.js');
  await p.ready;
  await fire(p, 'onInput', { dataset: { field: 'displayName' }, detail: { value: '中文可见值' } });
  await p.onSave();
  assert(request);
  assert.strictEqual(request.action, 'updatePersonalProfile');
  assert.strictEqual(request.displayName, '中文可见值');
  assert(Object.prototype.hasOwnProperty.call(request, 'expectedVersion'));
  assert(!Object.prototype.hasOwnProperty.call(request, '个人称呼'));
  assert(!Object.prototype.hasOwnProperty.call(request, 'role'));
});

async function run() {
  for (const item of tests) {
    try {
      await item.fn();
      results.push({ id: item.id, scenario: item.scenario, status: 'PASS', layer: 'L' });
    } catch (error) {
      results.push({ id: item.id, scenario: item.scenario, status: 'FAIL', layer: 'L', error: error.stack });
    }
  }
  const fail = results.filter(item => item.status === 'FAIL').length;
  for (const item of results) console.log(item.status + ' ' + item.id + ' ' + item.scenario + (item.error ? ' :: ' + item.error : ''));
  console.log('AF_A02 PASS=' + (results.length - fail) + ' FAIL=' + fail + ' CASE_IDS=' + new Set(results.map(item => item.id)).size);
  console.log('AF-A02-07 L=' + (results.find(item => item.id === 'AF-A02-07').status) + ' W=NOT_RUN D=NOT_RUN');
  console.log('AF-A02-11 L=' + (results.find(item => item.id === 'AF-A02-11').status) + ' W=NOT_RUN D=NOT_RUN');
  process.exitCode = fail ? 1 : 0;
}

if (require.main === module) run().catch(error => { console.error(error.stack); process.exitCode = 1; });

module.exports = { run, results };
