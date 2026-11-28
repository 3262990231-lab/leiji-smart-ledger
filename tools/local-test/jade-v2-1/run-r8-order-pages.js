'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const wxMock = require('../mock-wx');
const session = require('../../../utils/session-state');
const cloud = require('../../../utils/cloud');

wxMock.install();
const state = wxMock.state;
const ROOT = path.resolve(__dirname, '../../..');

function login(role, openid) {
  const identity = openid || ('r8-page-' + role);
  state.app = {
    globalData: {
      openid: identity,
      role: role,
      profile: { nick_name: 'R8 页面用户', is_active: true, deleted: false, tenant_id: 'r8-page-tenant' },
      attribution: { tenantId: 'r8-page-tenant', tenantDisplayName: 'R8 页面代理' },
      auth: {
        contextToken: 'r8-page-context-token',
        routeState: 'ready',
        contextReady: true,
        sessionToken: 'r8-page-session',
        identity: role === 'user' ? 'user' : 'owner',
        role: role,
        tenant: { tenantId: 'r8-page-tenant' },
      },
      authGeneration: 7,
      contextAppliedGeneration: 7,
      jadeIdentity: null,
      jadeIdentityRevision: 0,
    },
  };
  session.beginRuntime(state.app);
  session.currentIdentity();
  session.ensureContext = async function () {
    return { url: '', contextReady: true, routeState: 'ready', deviceResumeEnabled: false };
  };
  session.contextReady = function () { return true; };
  return state.app;
}

function cfg(file) {
  return wxMock.loadPage(file);
}

function withImmediateDialog(page, confirm) {
  page.__dialogs = [];
  page.openDialog = function (options) {
    page.__dialogs.push(Object.assign({}, options || {}));
    return Promise.resolve({ confirm: confirm !== false, content: '' });
  };
}

function resetHarness(role) {
  wxMock.reset();
  state.handler = function () { return { result: { code: 0, data: {} } }; };
  login(role || 'admin');
}

function ok(data) {
  return { result: { code: 0, data: data || {} } };
}

let pass = 0;
let fail = 0;

async function test(id, fn) {
  try {
    await fn();
    pass += 1;
    console.log(id + ' PASS');
  } catch (err) {
    fail += 1;
    console.log(id + ' FAIL ' + (err && err.message || err));
  }
}

(async function main() {
  await test('R8-S09-V2-ACTION-ENVELOPE', async function () {
    resetHarness('admin');
    state.handler = function () { return ok({}); };
    await cloud.call('oilRequest', {
      action: 'updateStatus', requestId: 'o1', status: 'cancelled',
      expectedVersion: 2, clientRequestId: 'r8-page-envelope-0001',
    });
    await cloud.call('oilRecord', {
      action: 'completeV2', orderId: 'o1', expectedVersion: 2, clientRequestId: 'r8-page-envelope-0002',
    });
    await cloud.call('oilRecord', {
      action: 'voidCompletedV2', orderId: 'o1', expectedOrderVersion: 3,
      expectedRecordVersion: 1, clientRequestId: 'r8-page-envelope-0003',
    });
    assert.equal(state.cloudCalls.length, 3);
    for (const call of state.cloudCalls) {
      assert.equal(call.data.schemaVersion, 2);
      assert.equal(call.data.contextToken, 'r8-page-context-token');
    }
  });

  await test('R8-S09-DETAIL-DOUBLE-CLICK-ONE-WRITE', async function () {
    resetHarness('admin');
    let writes = 0;
    state.handler = function (name, data) {
      if (name === 'oilRequest' && data.action === 'updateStatus') {
        writes += 1;
        return ok({ request: { _id: 'detail-done', status: 'accepted' } });
      }
      return ok({});
    };
    const page = wxMock.instantiate(cfg('pages/staff/requests/detail.js'));
    withImmediateDialog(page, true);
    page.loadDetail = function () { return Promise.resolve(); };
    page.setData({
      id: 'detail-done',
      saving: false,
      canAccept: true,
      req: { version: 2, status: 'pending', statusText: '待接', contactName: '详情客户' },
    });
    await Promise.all([page.onAccept(), page.onAccept()]);
    assert.equal(writes, 1);
    const sent = state.cloudCalls.find(function (call) {
      return call.name === 'oilRequest' && call.data.action === 'updateStatus';
    }).data;
    assert.equal(sent.expectedVersion, 2);
    assert.match(sent.clientRequestId, /^[A-Za-z0-9_-]{16,128}$/);
  });

  await test('R8-S09-DETAIL-DONE-VOID', async function () {
    resetHarness('admin');
    let writes = 0;
    state.handler = function (name, data) {
      if (name === 'oilRecord' && data.action === 'voidCompletedV2') {
        writes += 1;
        return ok({ orderStatus: 'terminated' });
      }
      return ok({});
    };
    const page = wxMock.instantiate(cfg('pages/staff/requests/detail.js'));
    withImmediateDialog(page, true);
    page.loadDetail = function () { return Promise.resolve(); };
    page.setData({
      id: 'detail-void',
      saving: false,
      canTerminate: true,
      canVoidCompleted: true,
      recordVersion: 3,
      req: { version: 4, status: 'done', statusText: '完成', contactName: '详情客户' },
    });
    await Promise.all([page.onTerminate(), page.onTerminate()]);
    assert.equal(writes, 1);
    assert.equal(page.__dialogs[0].message.includes('撤销本单消费'), true);
    const sent = state.cloudCalls.find(function (call) { return call.data.action === 'voidCompletedV2'; }).data;
    assert.equal(sent.expectedOrderVersion, 4);
    assert.equal(sent.expectedRecordVersion, 3);
    assert.match(sent.clientRequestId, /^[A-Za-z0-9_-]{16,128}$/);
    assert.equal(state.cloudCalls.some(function (call) {
      return call.name === 'oilRequest' && call.data.action === 'updateStatus';
    }), false);
  });

  await test('R8-S09-LIST-DONE-VOID', async function () {
    resetHarness('admin');
    state.handler = function (name, data) {
      if (name === 'oilRequest' && data.action === 'detailV2') {
        return ok({
          _id: 'list-done', orderId: 'list-done', status: 'done', version: 4, recordVersion: 2,
          capabilities: { canVoidCompleted: true, canTerminate: false },
        });
      }
      if (name === 'oilRecord' && data.action === 'voidCompletedV2') return ok({ orderStatus: 'terminated' });
      return ok({});
    };
    const page = wxMock.instantiate(cfg('pages/staff/requests/requests.js'));
    withImmediateDialog(page, true);
    page.loadList = function () { return Promise.resolve(); };
    page.setData({
      canTerminate: true,
      operatingId: '',
      list: [{ _id: 'list-done', version: 3, status: 'done', contact_name: '列表客户' }],
    });
    await page.onOrderLongPress({
      currentTarget: { dataset: { id: 'list-done', name: '列表客户', status: 'done' } },
    });
    const actions = state.cloudCalls.map(function (call) { return call.name + ':' + call.data.action; });
    assert.deepEqual(actions, ['oilRequest:detailV2', 'oilRecord:voidCompletedV2']);
    const sent = state.cloudCalls[1].data;
    assert.equal(sent.expectedOrderVersion, 4);
    assert.equal(sent.expectedRecordVersion, 2);
    assert.match(sent.clientRequestId, /^[A-Za-z0-9_-]{16,128}$/);
  });

  await test('R8-S09-PROGRESS-CANCEL-VERSION', async function () {
    resetHarness('user');
    state.modalConfirm = true;
    state.handler = function () { return ok({}); };
    const page = wxMock.instantiate(cfg('pages/user/progress/progress.js'));
    page.refreshSections = function () { return Promise.resolve(); };
    page.setData({
      current: { name: 'current', list: [{ _id: 'progress-order', version: 5, status: 'pending' }] },
      history: { name: 'history', list: [] },
      cancelSubmitting: false,
    });
    await Promise.all([
      page.onCancel({ currentTarget: { dataset: { id: 'progress-order' } } }),
      page.onCancel({ currentTarget: { dataset: { id: 'progress-order' } } }),
    ]);
    const writes = state.cloudCalls.filter(function (call) { return call.data.action === 'updateStatus'; });
    assert.equal(writes.length, 1);
    assert.equal(writes[0].data.expectedVersion, 5);
    assert.match(writes[0].data.clientRequestId, /^[A-Za-z0-9_-]{16,128}$/);
  });

  await test('R8-S09-REQUEST-DETAIL-CANCEL-VERSION', async function () {
    resetHarness('user');
    state.modalConfirm = true;
    state.handler = function () { return ok({}); };
    const page = wxMock.instantiate(cfg('pages/user/request-detail/request-detail.js'));
    page.load = function () { return Promise.resolve(); };
    page.setData({
      id: 'request-detail-order',
      req: { status: 'pending', version: 3 },
      cancelSubmitting: false,
    });
    await Promise.all([page.onCancel(), page.onCancel()]);
    const writes = state.cloudCalls.filter(function (call) { return call.data.action === 'updateStatus'; });
    assert.equal(writes.length, 1);
    assert.equal(writes[0].data.expectedVersion, 3);
    assert.match(writes[0].data.clientRequestId, /^[A-Za-z0-9_-]{16,128}$/);
  });

  await test('R8-S09-STATIC-ROUTES', async function () {
    const cloudSource = fs.readFileSync(path.join(ROOT, 'utils/cloud.js'), 'utf8');
    assert.equal(cloudSource.includes("oilRequest: ['createV2', 'detailV2', 'updateStatus']"), true);
    assert.equal(cloudSource.includes("oilRecord: ['completeV2', 'voidCompletedV2']"), true);
    const listSource = fs.readFileSync(path.join(ROOT, 'pages/staff/requests/requests.js'), 'utf8');
    assert.equal(listSource.includes("action: 'voidCompletedV2'"), true);
    assert.equal(listSource.includes("action: 'detailV2'"), true);
  });

  console.log('R8-ORDER-PAGES PASS=' + pass + ' FAIL=' + fail);
  console.log('PAGE-JS-MOCK ONLY; WeChat compile/device/deploy NOT VERIFIED');
  process.exitCode = fail ? 1 : 0;
})().catch(function (err) {
  console.error('RUNNER_FAILURE ' + (err && err.stack || err));
  process.exitCode = 1;
});
