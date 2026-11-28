/**
 * 2026-11-22 专项：订单完成、纸券预览、应收金额、客户参考油价。
 *
 * 证据层：真实页面/云函数源码 + 内存云替身。只证明 L 层；
 * 开发者工具、真云、Android/iPhone 不在本脚本内冒充通过。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};

const mock = require(MOCK).__mock;
const oilRecord = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'index.js'));
const oilRequest = require(path.join(ROOT, 'cloudfunctions', 'oilRequest', 'index.js'));
const userList = require(path.join(ROOT, 'cloudfunctions', 'userList', 'index.js'));
const contextV2 = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'lib', 'context-v2.js'));
const completeV2 = require(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'lib', 'complete-v2.js'));
const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/local-test/jade-v2/fixtures/confirmation.json'), 'utf8'));

const results = [];
const state = {
  storage: new Map(),
  previews: [],
  tempRequests: [],
  cloudCalls: [],
  app: { globalData: { auth: {} } },
};

global.wx = {
  getStorageSync(key) { return state.storage.has(key) ? state.storage.get(key) : ''; },
  setStorageSync(key, value) { state.storage.set(key, value); },
  removeStorageSync(key) { state.storage.delete(key); },
  getStorageInfoSync() { return { keys: Array.from(state.storage.keys()), currentSize: 0, limitSize: 10240 }; },
  previewImage(options) { state.previews.push(JSON.parse(JSON.stringify(options || {}))); },
  showToast() {},
  showLoading() {},
  hideLoading() {},
  showModal() { return Promise.resolve({ confirm: false, content: '' }); },
  navigateTo() {},
  navigateBack() {},
  redirectTo() {},
  reLaunch() {},
  nextTick(cb) { setImmediate(cb); },
  getWindowInfo() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20 }; },
  getSystemInfoSync() { return { windowHeight: 780, windowWidth: 375, statusBarHeight: 20 }; },
  cloud: {
    getTempFileURL(options) {
      state.tempRequests.push(JSON.parse(JSON.stringify(options.fileList || [])));
      const fileList = (options.fileList || []).map(function (fileID, i) {
        return { fileID: fileID, tempFileURL: 'https://temp.example/' + i + '.jpg', status: 0 };
      });
      if (typeof options.success === 'function') options.success({ fileList: fileList });
    },
    callFunction(options) {
      state.cloudCalls.push({ name: options.name, data: JSON.parse(JSON.stringify(options.data || {})) });
      return Promise.resolve({ result: { code: 0, data: {} } });
    },
  },
};
global.getApp = function () { return state.app; };
global.getCurrentPages = function () { return [{ route: 'pages/index/index' }]; };

function copy(value) { return JSON.parse(JSON.stringify(value)); }
function idem(tag) { return 'ref-' + tag + '-' + crypto.randomBytes(8).toString('hex'); }
function v2(action, token, extra) {
  return Object.assign({ action: action, schemaVersion: 2, contextToken: token }, extra || {});
}

function buildCtx(account, identity, extra) {
  const o = extra || {};
  const built = contextV2.buildContextRecord({
    accountId: account.accountId,
    identity: identity,
    tenantId: o.tenantId || 'leicheng',
    memberId: o.memberId || null,
    role: o.role || null,
    authVersion: account.authVersion,
    now: Date.now(),
  });
  return {
    token: built.token,
    record: Object.assign({ _id: 'ctx-' + account.accountId + '-' + crypto.randomBytes(4).toString('hex') }, built.record),
  };
}

const EXTRA_SALES_ACCOUNT = { _id: 'acct-sales-a', accountId: 'acct-sales-a', status: 'active', authVersion: 1 };
const EXTRA_SALES_MEMBER = {
  _id: 'mem-sales-a', memberId: 'mem-sales-a', accountId: 'acct-sales-a',
  tenantId: 'leicheng', role: 'sales', isActive: true, version: 1,
};
const OWNER = buildCtx(F.identities.accounts.find(function (x) { return x.accountId === 'acct-owner-a'; }), 'owner');
const FIN = buildCtx(F.identities.accounts.find(function (x) { return x.accountId === 'acct-finance-a'; }), 'user',
  { memberId: 'mem-finance-a', role: 'finance' });
const STAFF = buildCtx(F.identities.accounts.find(function (x) { return x.accountId === 'acct-staff-a'; }), 'user',
  { memberId: 'mem-staff-a', role: 'staff' });
const USER = buildCtx(F.identities.accounts.find(function (x) { return x.accountId === 'acct-user-a'; }), 'user',
  { memberId: 'mem-user-a', role: 'user' });
const SALES = buildCtx(EXTRA_SALES_ACCOUNT, 'user', { memberId: 'mem-sales-a', role: 'sales' });

function seedBase(extra) {
  return Object.assign({
    accounts: copy(F.identities.accounts).concat([copy(EXTRA_SALES_ACCOUNT)]),
    tenant_memberships: copy(F.identities.memberships).concat([copy(EXTRA_SALES_MEMBER)]),
    owner_entitlements: copy(F.identities.entitlements),
    account_sessions: [OWNER.record, FIN.record, STAFF.record, USER.record, SALES.record],
    request_keys: [],
    users: copy(F.identities.users),
    requests: [],
    oil_records: [],
    ledger_entries: [],
    ledger_books: [],
    coupons: [],
    coupon_batches: [],
    coupon_events: [],
    stat_aggregates: [],
  }, extra || {});
}

async function scenario(id, desc, fn) {
  let outcome;
  try {
    outcome = await fn();
  } catch (err) {
    outcome = { pass: false, note: 'checker threw: ' + String((err && err.message) || err) };
  }
  results.push({ id: id, desc: desc, pass: !!(outcome && outcome.pass), note: (outcome && outcome.note) || '' });
}

function loadPage(rel) {
  let def = null;
  global.Page = function (options) { def = options; };
  const full = path.join(ROOT, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  if (!def) throw new Error('Page() not called by ' + rel);
  return def;
}

function setPath(obj, key, value) {
  const parts = String(key).split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function pageOf(rel) {
  const def = loadPage(rel);
  const page = Object.assign({}, def);
  page.data = copy(def.data || {});
  page.setData = function (patch) {
    Object.keys(patch || {}).forEach(function (key) { setPath(page.data, key, patch[key]); });
  };
  page.jadeToast = function (text) { page.lastToast = text; };
  page.withJadeLoading = function (_text, fn) { return fn(); };
  return page;
}

function recordOf(id) {
  return mock.snapshot('oil_records').filter(function (row) { return row._id === id; })[0] || null;
}

async function main() {
  await scenario('COMPLETE-READ-01', '完成记账按兼容投影主键读取经手人，事务前不再查询 users.accountId', async function () {
    const source = fs.readFileSync(path.join(ROOT, 'cloudfunctions', 'oilRecord', 'index.js'), 'utf8');
    return {
      pass: source.includes("v2GetDoc(C.COLLECTION_USERS, 'bridge_' + operator.accountId)") &&
        !source.includes('v2GetFirst(C.COLLECTION_USERS, { accountId: operator.accountId })'),
      note: 'operator-name-lookup=primary-key',
    };
  });

  await scenario('REF-PRICE-01', '客户详情只向经营岗位返回参考价；客户身份读取拒绝', async function () {
    const seed = seedBase();
    seed.users = seed.users.map(function (row) {
      if (row._id === 'cust-self-a') row.referenceOilPriceFenPerLitre = 750;
      if (row._id === 'cust-self-b') row.assignedSalesId = 'mem-sales-a';
      return row;
    });
    mock.reset(seed);
    const manager = await userList.main(v2('customerDetailV2', OWNER.token, { customerId: 'cust-self-a' }));
    const customer = await userList.main(v2('customerDetailV2', USER.token, { customerId: 'cust-self-a' }));
    return {
      pass: manager.code === 0 && manager.data.referenceOilPriceFenPerLitre === 750 &&
        manager.data.capabilities.canUpdateReferenceOilPrice === true &&
        customer.code === 'NOT_FOUND' && !('referenceOilPriceFenPerLitre' in (customer.data || {})),
      note: 'manager=' + (manager.data && manager.data.referenceOilPriceFenPerLitre) +
        ' customer=' + customer.code,
    };
  });

  await scenario('REF-PRICE-02', '财务和归属业务员可改；跨归属拒绝；幂等只加一次版本', async function () {
    const seed = seedBase();
    seed.users = seed.users.map(function (row) {
      if (row._id === 'cust-self-a') row.referenceOilPriceFenPerLitre = 750;
      if (row._id === 'cust-self-b') row.assignedSalesId = 'mem-sales-a';
      return row;
    });
    mock.reset(seed);
    const finKey = idem('fin');
    const finReq = v2('updateReferenceOilPriceV2', FIN.token, {
      customerId: 'cust-self-a', referenceOilPriceFenPerLitre: 800, version: 1, clientRequestId: finKey,
    });
    const fin1 = await userList.main(finReq);
    const fin2 = await userList.main(finReq);
    const sales = await userList.main(v2('updateReferenceOilPriceV2', SALES.token, {
      customerId: 'cust-self-b', referenceOilPriceFenPerLitre: 825, version: 1, clientRequestId: idem('sales'),
    }));
    const cross = await userList.main(v2('updateReferenceOilPriceV2', SALES.token, {
      customerId: 'cust-self-a', referenceOilPriceFenPerLitre: 900, version: 2, clientRequestId: idem('cross'),
    }));
    const rows = mock.snapshot('users');
    const a = rows.filter(function (row) { return row._id === 'cust-self-a'; })[0] || {};
    const b = rows.filter(function (row) { return row._id === 'cust-self-b'; })[0] || {};
    return {
      pass: fin1.code === 0 && fin2.code === 0 && JSON.stringify(fin1.data) === JSON.stringify(fin2.data) &&
        a.referenceOilPriceFenPerLitre === 800 && a.customerVersion === 2 &&
        sales.code === 0 && b.referenceOilPriceFenPerLitre === 825 && b.customerVersion === 2 &&
        cross.code === 'FORBIDDEN',
      note: 'fin=' + fin1.code + '/v' + a.customerVersion + ' sales=' + sales.code + ' cross=' + cross.code,
    };
  });

  await scenario('RECEIVABLE-01', '完成详情返回参考价；应收整数分入库并镜像到订单；同键重放不重复', async function () {
    const seed = seedBase();
    seed.users = seed.users.map(function (row) {
      if (row._id === 'cust-self-a') row.referenceOilPriceFenPerLitre = 750;
      return row;
    });
    seed.requests = [{
      _id: 'r-ref-1', tenant_id: 'leicheng', customerId: 'cust-self-a', user_openid: 'openid-self-a',
      contact_name: '自助甲', requestUnit: 'litre', requestedLitres: 12.5, amount: 12.5,
      status: 'accepted', version: 1, confirmed: true, status_logs: [], created_at: new Date(), updated_at: new Date(),
      deleted: false,
    }];
    mock.reset(seed);
    const detailBefore = await oilRequest.main(v2('detailV2', STAFF.token, { orderId: 'r-ref-1' }));
    const key = idem('complete');
    const req = v2('completeV2', STAFF.token, {
      orderId: 'r-ref-1', expectedVersion: 1, receivableAmountCents: 93750,
      paidAmountCents: 90000, debtAmountCents: 3750, actualLitres: 12.5,
      actualPaymentMethods: ['cash'], clientRequestId: key,
    });
    const done1 = await oilRecord.main(req);
    const done2 = await oilRecord.main(req);
    const rec = done1.code === 0 ? recordOf(done1.data.recordId) : null;
    const orderRow = mock.snapshot('requests').filter(function (row) { return row._id === 'r-ref-1'; })[0] || {};
    const detailAfter = done1.code === 0
      ? await oilRequest.main(v2('detailV2', STAFF.token, { orderId: 'r-ref-1' })) : null;
    const customerDetail = done1.code === 0
      ? await oilRequest.main(v2('detailV2', USER.token, { orderId: 'r-ref-1' })) : null;
    return {
      pass: detailBefore.code === 0 && detailBefore.data.referenceOilPriceFenPerLitre === 750 &&
        done1.code === 0 && done2.code === 0 && JSON.stringify(done1.data) === JSON.stringify(done2.data) &&
        !!rec && rec.receivableAmountCents === 93750 && rec.receivable_amount === 937.5 &&
        orderRow.receivableAmountCents === 93750 && orderRow.receivable_amount === 937.5 &&
        detailAfter.data.receivableAmountCents === 93750 &&
        detailAfter.data.referenceOilPriceFenPerLitre === 750 &&
        customerDetail.data.referenceOilPriceFenPerLitre === null &&
        mock.snapshot('oil_records').filter(function (row) { return row.request_id === 'r-ref-1'; }).length === 1,
      note: 'before=' + (detailBefore.data && detailBefore.data.referenceOilPriceFenPerLitre) +
        ' done=' + done1.code + '/replay=' + done2.code +
        ' rec=' + (rec && rec.receivableAmountCents) + ' customerLeak=' +
        (customerDetail.data && customerDetail.data.referenceOilPriceFenPerLitre),
    };
  });

  await scenario('RECEIVABLE-02', '非法应收分拒绝；旧客户端缺省仍兼容；账本版本只认事务内值', async function () {
    mock.reset(seedBase());
    const bad = await oilRecord.main(v2('completeV2', STAFF.token, {
      orderId: 'missing', expectedVersion: 1, receivableAmountCents: 1.5,
      paidAmountCents: 100, debtAmountCents: 0, actualLitres: 1,
      actualPaymentMethods: ['cash'], clientRequestId: idem('bad'),
    }));
    const row = completeV2.buildRecordRow({
      userOpenid: 'o', tenantId: 't', customerId: 'c', actualLitres: 1, remark: '',
      paidAmountCents: 100, debtAmountCents: 0, operatorAccountId: 'a', operatorRole: 'staff',
      operatorName: 'n', orderId: 'r', couponAmountCents: 0, couponType: null, couponId: null,
      paperEvidence: null, methods: ['cash'], bookId: 'work:t', confirmed: false, recordedAt: new Date(),
    });
    const adapter = fs.readFileSync(path.join(ROOT, 'cloudfunctions/oilRecord/lib/complete-v2.js'), 'utf8');
    return {
      pass: bad.code === 'INVALID_PARAM' && row.receivableAmountCents === null && row.receivable_amount === null &&
        adapter.indexOf('state.scopeVersion) throw error21') === -1 &&
        adapter.indexOf('const scope = actor && actor.tenant ? await get21(raw') === -1,
      note: 'bad=' + bad.code + ' legacy=' + row.receivableAmountCents + ' staleCompare=' +
        (adapter.indexOf('state.scopeVersion) throw error21') !== -1),
    };
  });

  await scenario('PAGE-COMPLETE-01', '完成页字段顺序、参考价自动计算、手改覆盖、预览临时 URL及菜单', async function () {
    const page = pageOf('pages/staff/requests/detail.js');
    page.data.req = { referenceOilPriceFenPerLitre: 750 };
    page.data.fill = { amount: '', receivable: '', paid: '', debt: '', remark: '' };
    page.refreshCompleteSheet();
    const order = page.data.sheetFields.map(function (field) { return field.key; }).join(',');
    const referenceField = page.data.sheetFields.filter(function (field) { return field.key === 'receivable'; })[0] || {};
    page.onSheetInput({ detail: { field: 'amount', value: '12.5' } });
    const auto = page.data.fill.receivable;
    page.onSheetInput({ detail: { field: 'receivable', value: '100' } });
    const manual = page.data.fill.receivable;
    page.data.paper = { files: [{ fileId: 'cloud://env/a.jpg' }, { fileId: 'cloud://env/b.jpg' }] };
    page.onPreviewUploadedPaper({ detail: { index: 1 } });
    const preview = state.previews[state.previews.length - 1] || {};
    const wxml = fs.readFileSync(path.join(ROOT, 'pages/staff/requests/detail.wxml'), 'utf8');
    const componentWxml = fs.readFileSync(path.join(ROOT, 'components/complete-sheet/complete-sheet.wxml'), 'utf8');
    return {
      pass: order === 'amount,receivable,paid,remark' &&
        String(referenceField.placeholder).indexOf('参考价 ¥7.5/升') !== -1 &&
        String(referenceField.placeholder).indexOf('自动计算') !== -1 &&
        page.data.sheetFields.every(function (field) { return field.key !== 'debt'; }) &&
        auto === '93.75' && manual === '100' &&
        preview.current === 'https://temp.example/1.jpg' && preview.urls.length === 2 && preview.showmenu === true &&
        componentWxml.indexOf('bindtap="onPaperPreviewPhoto"') !== -1 &&
        componentWxml.indexOf('show-menu-by-longpress="{{true}}"') !== -1 &&
        wxml.indexOf('bind:paper-photo-preview="onPreviewUploadedPaper"') !== -1,
      note: 'order=' + order + ' auto=' + auto + ' manual=' + manual +
        ' current=' + preview.current + ' showmenu=' + preview.showmenu,
    };
  });

  await scenario('PAGE-CUSTOMER-01', '客户管理页展示并可编辑参考油价；客户资料无独立入口', async function () {
    const page = pageOf('pages/admin/user-detail/user-detail.js');
    page.data.user = {
      referenceOilPriceFenPerLitre: 750, referenceOilPriceText: '¥7.50/升',
      canUpdateReferenceOilPrice: true, customerVersion: 1,
    };
    page.onOpenReferenceSheet();
    page.onReferenceInput({ detail: { value: '8.25' } });
    const wxml = fs.readFileSync(path.join(ROOT, 'pages/admin/user-detail/user-detail.wxml'), 'utf8');
    return {
      pass: page.data.referenceSheetShow === true && page.data.referenceInput === '8.25' &&
        wxml.indexOf('bindtap="onOpenReferenceSheet"') !== -1 &&
        wxml.indexOf('不会展示给客户') !== -1,
      note: 'sheet=' + page.data.referenceSheetShow + ' input=' + page.data.referenceInput,
    };
  });

  let pass = 0;
  let fail = 0;
  results.forEach(function (row) {
    if (row.pass) pass += 1; else fail += 1;
    console.log((row.pass ? 'PASS' : 'FAIL') + ' ' + row.id + ' ' + row.desc + ' | ' + row.note);
  });
  console.log('SUMMARY total=' + results.length + ' pass=' + pass + ' fail=' + fail);
  process.exitCode = fail ? 1 : 0;
}

main().catch(function (err) {
  console.error('FATAL ' + String((err && err.stack) || err));
  process.exitCode = 1;
});
