'use strict';

/**
 * R9 settlement page behavior.
 *
 * LIMIT: mock WeChat runtime and injected cloud responses only.
 * No WXML rendering, WeChat compile, Android/iPhone, or real cloud call.
 */

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const wxMock = require('../mock-wx');

wxMock.install();

const ROOT = wxMock.ROOT;
const state = wxMock.state;
const session = require(path.join(ROOT, 'utils/session-state'));
const cloud = require(path.join(ROOT, 'utils/cloud'));
const OUTPUT_DIR = path.join(ROOT, 'output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/A01');
const cases = [];

function setIdentity(role) {
  const openid = 'openid-r9-' + role;
  state.app = {
    globalData: {
      openid: openid,
      role: role,
      profile: { _id: 'u-' + role, nick_name: role, tenant_id: 'r9-page', is_active: true, deleted: false },
      attribution: { tenantId: 'r9-page', tenantName: 'R9测试代理' },
      auth: {
        contextToken: 'ctx-r9-' + role + '-1234567890',
        sessionToken: 'session-r9',
        identity: role === 'admin' ? 'owner' : 'user',
        role: role,
        routeState: 'ready',
        nextIdentity: role === 'admin' ? 'owner' : 'user',
      },
    },
  };
  session.updateSession({
    openid: openid,
    role: role,
    profile: state.app.globalData.profile,
    attribution: state.app.globalData.attribution,
  });
}

function makePage() {
  const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
  page.setData({
    id: 'u-user',
    identityReady: true,
    canManageAccess: true,
    operating: false,
    user: {
      nick_name: '甲店',
      debtText: '1010',
      isSelf: false,
      is_active: true,
    },
  });
  page.openDialog = async function () { return { confirm: true }; };
  page.withJadeLoading = async function (label, fn) { return fn(); };
  page.markUsersDirty = function () {};
  return page;
}

async function runCase(id, title, fn) {
  try {
    const evidence = await fn();
    cases.push({ id: id, title: title, status: 'PASS', evidence: evidence || null });
    console.log('PASS ' + id + ' ' + title);
  } catch (error) {
    cases.push({ id: id, title: title, status: 'FAIL', error: String(error && error.stack || error) });
    console.log('FAIL ' + id + ' ' + title + ' :: ' + String(error && error.message || error));
  }
}

async function main() {
  const startedAt = Date.now();

  await runCase('R9-D08-01', 'DEBT_SNAPSHOT_STALE只提示刷新且不自动重放', async function () {
    wxMock.reset();
    setIdentity('admin');
    const calls = [];
    cloud.call = async function (name, data) {
      calls.push({ name: name, data: Object.assign({}, data || {}) });
      const error = new Error('欠款刚刚发生变化，请刷新后重试');
      error.code = 'DEBT_SNAPSHOT_STALE';
      error.retryable = true;
      throw error;
    };
    const page = makePage();
    let reloads = 0;
    page.loadAll = async function () { reloads += 1; };
    await page.onSettle();
    assert.equal(calls.length, 1, 'must not auto-retry settlement');
    assert.equal(calls[0].name, 'userList');
    assert.equal(calls[0].data.action, 'settleDebt');
    assert.equal(reloads, 1, 'must reload detail once');
    assert.equal(page.data.jadeToastText, '欠款刚刚发生变化，请刷新后重试');
    assert.notEqual(page.data.jadeToastText, '已标记结清');
    assert.equal(page.data.operating, false, 'button must become available after finally');
    return { calls: calls.length, reloads: reloads, toast: page.data.jadeToastText };
  });

  await runCase('R9-D08-02', '正常结清成功路径保持原提示', async function () {
    wxMock.reset();
    setIdentity('admin');
    let calls = 0;
    cloud.call = async function () {
      calls += 1;
      return { cleared: 1010, ledgerCreated: true, ledgerId: 'debt-ledger', debtRevision: 1 };
    };
    const page = makePage();
    let reloads = 0;
    page.loadAll = async function () { reloads += 1; };
    await page.onSettle();
    assert.equal(calls, 1);
    assert.equal(reloads, 1);
    assert.equal(page.data.jadeToastText, '已标记结清');
    assert.equal(page.data.operating, false);
    return { calls: calls, reloads: reloads, toast: page.data.jadeToastText };
  });

  await runCase('R9-D08-03', '非老板不发结清请求且原权限提示不回归', async function () {
    wxMock.reset();
    setIdentity('staff');
    let calls = 0;
    cloud.call = async function () { calls += 1; return {}; };
    const page = makePage();
    page.setData({ canManageAccess: false });
    await page.onSettle();
    assert.equal(calls, 0);
    assert.equal(page.data.jadeToastText, '当前身份无权执行该操作');
    assert.equal(page.data.operating, false);
    return { calls: calls, toast: page.data.jadeToastText };
  });

  await runCase('R9-D08-04', '页面源码含固定刷新文案且无自动重试循环', async function () {
    const source = fs.readFileSync(path.join(ROOT, 'pages/admin/user-detail/user-detail.js'), 'utf8');
    assert(source.indexOf("statistics.codeOf(err) === 'DEBT_SNAPSHOT_STALE'") !== -1);
    assert(source.indexOf("this.jadeToast('欠款刚刚发生变化，请刷新后重试', 'error')") !== -1);
    assert(source.indexOf("setTimeout(function () { this.onSettle()") === -1);
    assert(source.indexOf("DEBT_SNAPSHOT_STALE'; this.onSettle") === -1);
    return { staticCheck: 'PASS' };
  });

  const pass = cases.filter(function (row) { return row.status === 'PASS'; }).length;
  const fail = cases.length - pass;
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'test-results.json'), JSON.stringify({
    suite: 'R9-DEBT-SETTLE-PAGES',
    executedAt: new Date().toISOString(),
    elapsedMs: Date.now() - startedAt,
    pass: pass,
    fail: fail,
    cases: cases,
    limits: ['mock WeChat runtime only', 'WXML render and device verification NOT_RUN'],
  }, null, 2) + '\n', 'utf8');
  console.log('R9-DEBT-SETTLE-PAGES PASS=' + pass + ' FAIL=' + fail + ' (total ' + cases.length + ')');
  process.exitCode = fail ? 1 : 0;
}

main().catch(function (error) {
  console.error(error && error.stack || error);
  process.exitCode = 1;
});
