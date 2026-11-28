'use strict';

/**
 * JADE-V2.1-R5 后端合同回归（L1：内存替身）。
 *
 * 覆盖：应收派生、超收零写、旧字段兼容、本人累计汇总、客户资料/手机回落、
 * 备注优先搜索排序、代理公开联系方式、账单只改实收时保持应收。
 *
 * LIMIT：真实云事务/MVCC、索引、部署下载一致、微信与真机均未验证。
 */

const assert = require('assert/strict');
const h = require('./run-membership-sync');

const completeV2 = require('../../../cloudfunctions/oilRecord/lib/complete-v2');
const oilRecord = require('../../../cloudfunctions/oilRecord');
const oilRequest = require('../../../cloudfunctions/oilRequest');
const userList = require('../../../cloudfunctions/userList');
const tenantSettings = require('../../../cloudfunctions/tenantSettings');
const ledgerList = require('../../../cloudfunctions/ledgerList');

const TENANT = 'tenant-r5';
const WORK = 'work:' + TENANT;

function key(label) {
  return ('r5-' + String(label || 'case') + '-' + Date.now().toString(36) + '-1234567890abcdef').slice(0, 128);
}

function ok(result, label) {
  assert.equal(result.code, 0, label + ': ' + JSON.stringify(result));
  return result.data;
}

function monthOf(value) {
  return new Date(new Date(value).getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 7);
}

function seedWorld() {
  const ownerEnt = { _id: 'ent-owner', accountId: 'acct-owner', tenantId: TENANT, state: 'active', version: 1, deleted: false };
  const memberships = [
    { _id: 'mem-contact', memberId: 'mem-contact', accountId: 'acct-contact', tenantId: TENANT, role: 'user', isActive: true, version: 1 },
    { _id: 'mem-personal', memberId: 'mem-personal', accountId: 'acct-personal', tenantId: TENANT, role: 'user', isActive: true, version: 1 },
    { _id: 'mem-cred', memberId: 'mem-cred', accountId: 'acct-cred', tenantId: TENANT, role: 'user', isActive: true, version: 1 },
    { _id: 'mem-staff', memberId: 'mem-staff', accountId: 'acct-staff', tenantId: TENANT, role: 'staff', isActive: true, version: 1 },
    { _id: 'mem-finance', memberId: 'mem-finance', accountId: 'acct-finance', tenantId: TENANT, role: 'finance', isActive: true, version: 1 },
  ];
  const seed = {
    accounts: [
      h.account('acct-owner', { personalProfile: { displayName: '总老板', contactPhone: '' } }),
      h.account('acct-contact', { personalProfile: { displayName: '张老板', contactPhone: '' } }),
      h.account('acct-personal', { personalProfile: { displayName: '李老板', contactPhone: '13900139000' } }),
      h.account('acct-cred', { personalProfile: { displayName: '王老板', contactPhone: '' } }),
      h.account('acct-staff', { personalProfile: { displayName: '员工甲', contactPhone: '' } }),
      h.account('acct-finance', { personalProfile: { displayName: '财务甲', contactPhone: '' } }),
    ],
    tenant_memberships: memberships,
    owner_entitlements: [ownerEnt],
    tenant_settings: [{
      _id: TENANT,
      tenantDisplayName: 'R5代理',
      agentContactText: '',
      agentProfileVersion: 1,
      defaultRequestUnit: 'yuan',
      version: 1,
    }],
    users: [
      { _id: 'u-owner', _openid: 'openid-owner', accountId: 'acct-owner', tenant_id: TENANT, role: 'admin', is_active: true, nick_name: '总老板', deleted: false },
      {
        _id: 'u-contact', _openid: 'openid-contact', accountId: 'acct-contact', tenant_id: TENANT, role: 'user',
        is_active: true, nick_name: '甲店', shop_address: '甲路 1 号', internalCode: '备注甲',
        phone: '13800138000', customerVersion: 1, profile_version: 1, debt_settled_total: 0, deleted: false,
      },
      {
        _id: 'u-personal', _openid: 'openid-personal', accountId: 'acct-personal', tenant_id: TENANT, role: 'user',
        is_active: true, nick_name: '乙店', shop_address: '乙路 2 号', internalCode: null,
        phone: '', customerVersion: 1, profile_version: 1, debt_settled_total: 0, deleted: false,
      },
      {
        _id: 'u-cred', _openid: 'openid-cred', accountId: 'acct-cred', tenant_id: TENANT, role: 'user',
        is_active: true, nick_name: '丙店', shop_address: '丙路 3 号', internalCode: '备注丙',
        phone: '', customerVersion: 1, profile_version: 1, debt_settled_total: 0, deleted: false,
      },
      { _id: 'u-staff', _openid: 'openid-staff', accountId: 'acct-staff', tenant_id: TENANT, role: 'staff', is_active: true, nick_name: '员工甲', deleted: false },
      { _id: 'u-finance', _openid: 'openid-finance', accountId: 'acct-finance', tenant_id: TENANT, role: 'finance', is_active: true, nick_name: '财务甲', deleted: false },
    ],
    account_credentials: [
      { _id: 'cred-phone', accountId: 'acct-cred', kind: 'phone', phoneE164: '+8613700137000', status: 'active', deleted: false },
    ],
    ledger_books: [{ _id: WORK, tenant_id: TENANT, name: 'R5工作账本', deleted: false }],
    requests: [
      { _id: 'o-coupon', tenant_id: TENANT, user_openid: 'openid-contact', customerId: 'u-contact', status: 'accepted', couponId: 'cp-1', couponState: 'reserved', version: 1, status_logs: [], deleted: false },
      { _id: 'o-legacy', tenant_id: TENANT, user_openid: 'openid-personal', customerId: 'u-personal', status: 'accepted', couponId: null, couponState: null, version: 1, status_logs: [], deleted: false },
      { _id: 'o-overpay', tenant_id: TENANT, user_openid: 'openid-cred', customerId: 'u-cred', status: 'accepted', couponId: 'cp-overpay', couponState: 'reserved', version: 1, status_logs: [], deleted: false },
    ],
    coupons: [
      { _id: 'cp-1', tenantId: TENANT, customerId: 'u-contact', status: 'reserved', faceValueCents: 5000, reservedOrderId: 'o-coupon', version: 1, deleted: false },
      { _id: 'cp-overpay', tenantId: TENANT, customerId: 'u-cred', status: 'reserved', faceValueCents: 20000, reservedOrderId: 'o-overpay', version: 1, deleted: false },
    ],
    oil_records: [],
    ledger_entries: [],
    ledger_amendments: [],
    ledger_revisions: [],
    request_keys: [],
    account_sessions: [],
  };

  seed.tokens = {
    owner: h.context(seed, 'acct-owner', 'owner', null, ownerEnt),
    contact: h.context(seed, 'acct-contact', 'user', memberships[0], null),
    personal: h.context(seed, 'acct-personal', 'user', memberships[1], null),
    cred: h.context(seed, 'acct-cred', 'user', memberships[2], null),
    staff: h.context(seed, 'acct-staff', 'user', memberships[3], null),
    finance: h.context(seed, 'acct-finance', 'user', memberships[4], null),
  };
  return seed;
}

function reset(seed) {
  const data = Object.assign({}, seed);
  delete data.tokens;
  h.mock.reset(data);
}

function event(action, token, extra) {
  return Object.assign({ action: action, schemaVersion: 2, contextToken: token }, extra || {});
}

function snap(name) {
  return h.mock.snapshot(name);
}

function writeSnapshot() {
  return JSON.stringify(['requests', 'oil_records', 'request_keys'].map(function (name) {
    return [name, snap(name)];
  }));
}

function rowOf(name, id) {
  return snap(name).filter(function (row) { return row._id === id; })[0] || null;
}

const tests = [];
function test(id, title, fn) {
  tests.push({ id: id, title: title, fn: fn });
}

test('R5-C01', '纯函数：应收1000/实收500/券50 => 欠款450；应收980 => 430；超收拒绝', async function () {
  const a = completeV2.deriveAccounting({ receivableCents: 100000, paidCents: 50000, debtCents: null, couponCents: 5000 });
  const b = completeV2.deriveAccounting({ receivableCents: 98000, paidCents: 50000, debtCents: null, couponCents: 5000 });
  const c = completeV2.deriveAccounting({ receivableCents: 50000, paidCents: 40000, debtCents: null, couponCents: 20000 });
  assert.equal(a.ok, true);
  assert.deepEqual({ receivable: a.receivableCents, paid: a.paidCents, coupon: a.couponCents, debt: a.debtCents, consumption: a.consumptionCents },
    { receivable: 100000, paid: 50000, coupon: 5000, debt: 45000, consumption: 100000 });
  assert.equal(b.debtCents, 43000);
  assert.equal(c.code, 'OVERPAYMENT_NOT_ALLOWED');
  return '450/430；500+200>500 拒绝';
});

test('R5-C02', 'completeV2：服务端按券面额派生欠款，重放幂等且不写 debtAmountCents', async function () {
  const world = seedWorld();
  reset(world);
  const req = event('completeV2', world.tokens.owner, {
    orderId: 'o-coupon',
    expectedVersion: 1,
    receivableAmountCents: 100000,
    paidAmountCents: 50000,
    actualLitres: 100,
    actualPaymentMethods: ['cash'],
    couponType: 'electronic',
    clientRequestId: key('complete'),
    debtAmountCents: undefined,
  });
  const first = ok(await oilRecord.main(req), 'first complete');
  assert.equal(first.receivableAmountCents, 100000);
  assert.equal(first.paidAmountCents, 50000);
  assert.equal(first.couponAmountCents, 5000);
  assert.equal(first.debtAmountCents, 45000);
  assert.equal(first.consumptionCents, 100000);
  assert.equal(first.confirmed, false);
  const record = rowOf('oil_records', first.recordId);
  assert.equal(record.receivableAmountCents, 100000);
  assert.equal(record.debt_amount, 450);
  assert.equal(record.couponAmountCents, 5000);
  const order = rowOf('requests', 'o-coupon');
  assert.equal(order.status, 'done');
  assert.equal(order.receivableAmountCents, 100000);
  const replay = ok(await oilRecord.main(req), 'replay');
  assert.deepEqual(replay, first);
  assert.equal(snap('oil_records').length, 1, '重放不得新增记录');
  return '欠款450；订单/记录同值；重放1条';
});

test('R5-C03', 'completeV2：实收+券超过应收时 OVERPAYMENT_NOT_ALLOWED，订单/记录/幂等键零写', async function () {
  const world = seedWorld();
  reset(world);
  const before = writeSnapshot();
  const result = await oilRecord.main(event('completeV2', world.tokens.owner, {
    orderId: 'o-overpay',
    expectedVersion: 1,
    receivableAmountCents: 50000,
    paidAmountCents: 40000,
    actualLitres: 50,
    actualPaymentMethods: ['cash'],
    couponType: 'electronic',
    clientRequestId: key('overpay'),
  }));
  assert.equal(result.code, 'OVERPAYMENT_NOT_ALLOWED');
  assert.equal(writeSnapshot(), before);
  return '400+200>500；三集合零写';
});

test('R5-C04', '旧客户端不传应收：paid+debt+券派生应收；旧记录详情按同一公式回读', async function () {
  const world = seedWorld();
  reset(world);
  const result = ok(await oilRecord.main(event('completeV2', world.tokens.owner, {
    orderId: 'o-legacy',
    expectedVersion: 1,
    paidAmountCents: 30000,
    debtAmountCents: 10000,
    actualLitres: 40,
    actualPaymentMethods: ['transfer'],
    clientRequestId: key('legacy-complete'),
  })), 'legacy complete');
  assert.equal(result.receivableAmountCents, 40000);
  assert.equal(result.debtAmountCents, 10000);
  const detail = ok(await oilRequest.main(event('detailV2', world.tokens.owner, { orderId: 'o-legacy' })), 'legacy detail');
  assert.equal(detail.contractRevision, '2.2');
  assert.equal(detail.receivableAmountCents, 40000);
  assert.equal(detail.customerRef.id, 'u-personal');
  assert.equal(detail.capabilities.canOpenCustomer, true);
  return '应收400，详情派生400，管理员可进客户';
});

test('R5-C05', 'detailV2：财务可打开客户；员工返回 customerRef=null 且不可打开', async function () {
  const world = seedWorld();
  reset(world);
  const finance = ok(await oilRequest.main(event('detailV2', world.tokens.finance, { orderId: 'o-coupon' })), 'finance detail');
  const staff = ok(await oilRequest.main(event('detailV2', world.tokens.staff, { orderId: 'o-coupon' })), 'staff detail');
  assert.equal(finance.customerRef.id, 'u-contact');
  assert.equal(finance.capabilities.canOpenCustomer, true);
  assert.equal(staff.customerRef, null);
  assert.equal(staff.capabilities.canOpenCustomer, false);
  return 'finance 可进；staff 导航能力=0';
});

test('R5-C06', 'mySummary：仅有效已确认订单；个人自记/待确认/软删均不计入', async function () {
  const world = seedWorld();
  world.oil_records = [
    { _id: 'rec-order', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact', request_id: 'history-order', confirmed: true, deleted: false, paid_amount: 500, debt_amount: 450, couponAmountCents: 5000, recorded_at: new Date() },
    { _id: 'rec-personal', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact', request_id: '', confirmed: true, deleted: false, paid_amount: 900, debt_amount: 900, couponAmountCents: 0, recorded_at: new Date() },
    { _id: 'rec-pending', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact', request_id: 'pending-order', confirmed: false, deleted: false, paid_amount: 700, debt_amount: 0, couponAmountCents: 0, recorded_at: new Date() },
    { _id: 'rec-deleted', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact', request_id: 'deleted-order', confirmed: true, deleted: true, paid_amount: 800, debt_amount: 0, couponAmountCents: 0, recorded_at: new Date() },
  ];
  reset(world);
  const summary = ok(await oilRecord.main(event('mySummary', world.tokens.contact, {})), 'summary');
  assert.equal(summary.contractRevision, '2.2');
  assert.equal(summary.totalConsumptionCents, 100000);
  assert.equal(summary.paidIncludingCouponCents, 55000);
  assert.equal(summary.outstandingCents, 45000);
  assert.equal(summary.reviewLimitCents, 100000);
  assert.equal(summary.hardLimitCents, 250000);
  return '1000/550/450；其余三类排除';
});

test('R5-C07', 'customerDetailV2：门店老板/门店名/地址与手机三重回落均脱敏', async function () {
  const world = seedWorld();
  reset(world);
  const contact = ok(await userList.main(event('customerDetailV2', world.tokens.owner, { customerId: 'u-contact' })), 'contact');
  const personal = ok(await userList.main(event('customerDetailV2', world.tokens.owner, { customerId: 'u-personal' })), 'personal');
  const credential = ok(await userList.main(event('customerDetailV2', world.tokens.owner, { customerId: 'u-cred' })), 'credential');
  assert.deepEqual(
    { owner: contact.profile.ownerName, shop: contact.profile.shopName, address: contact.profile.shopAddress, phone: contact.profile.phoneMasked, source: contact.profile.phoneSource },
    { owner: '总老板', shop: '甲店', address: '甲路 1 号', phone: '138****8000', source: 'contact' }
  );
  assert.equal(personal.profile.phoneSource, 'personal');
  assert.equal(personal.profile.phoneMasked, '139****9000');
  assert.equal(credential.profile.phoneSource, 'credential');
  assert.equal(credential.profile.phoneMasked, '137****7000');
  return 'contact/personal/credential 三源均脱敏';
});

test('R5-C08', 'customersV2：备注优先显示；名称/备注/拼音都可搜；A-Z 按备注或名称', async function () {
  const world = seedWorld();
  world.users = world.users.map(function (row) {
    if (row._id === 'u-contact') return Object.assign({}, row, { nick_name: '甲店', internalCode: '丙备注', customerVersion: 2 });
    if (row._id === 'u-personal') return Object.assign({}, row, { nick_name: '乙店' });
    if (row._id === 'u-cred') return Object.assign({}, row, { nick_name: '丙店', internalCode: '甲备注' });
    return row;
  });
  const map = { 甲: 'JIA', 乙: 'YI', 丙: 'BING' };
  const romanizer = function (name) {
    return Array.from(String(name)).map(function (ch) { return map[ch] || ch; });
  };
  userList._test.setRomanizer(romanizer);
  reset(world);
  const all = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'all customers');
  assert.deepEqual(all.items.filter(function (x) { return ['u-contact', 'u-personal', 'u-cred'].indexOf(x.customerId) !== -1; }).map(function (x) {
    return x.remark || x.displayName;
  }), ['丙备注', '甲备注', '乙店']);
  const byRemark = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '备注', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'search remark');
  assert.deepEqual(byRemark.items.map(function (x) { return x.customerId; }).sort(), ['u-contact', 'u-cred']);
  const byName = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '乙店', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'search name');
  assert.equal(byName.items[0].customerId, 'u-personal');
  const byPinyin = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: 'BING', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'search pinyin');
  assert.equal(byPinyin.items[0].customerId, 'u-contact');
  return 'A-Z=丙备注/甲备注/乙店；两字段+拼音可搜';
});

test('R5-C09', 'tenantSettings：代理公开联系方式支持100码点，101码点拒绝且不写入', async function () {
  const world = seedWorld();
  reset(world);
  const tooLong = await tenantSettings.main(event('updateAgentProfile', world.tokens.owner, {
    tenantDisplayName: 'R5代理',
    agentContactText: '😀'.repeat(101),
    expectedVersion: 1,
    clientRequestId: key('contact-too-long'),
  }));
  assert.equal(tooLong.code, 'INVALID_PARAM');
  assert.equal(rowOf('tenant_settings', TENANT).agentProfileVersion, 1);
  const saved = ok(await tenantSettings.main(event('updateAgentProfile', world.tokens.owner, {
    tenantDisplayName: 'R5代理',
    agentContactText: '😀'.repeat(100),
    expectedVersion: 1,
    clientRequestId: key('contact-100'),
  })), 'contact100');
  assert.equal(Array.from(saved.agentContactText).length, 100);
  const customerRead = ok(await tenantSettings.main(event('get', world.tokens.contact, {})), 'customer settings');
  assert.equal(Array.from(customerRead.agentContactText).length, 100);
  return '101拒/100存；绑定客户可读';
});

test('R5-C10', '账单更正：只改实收时保持本单应收1000，欠款由450自动改为400', async function () {
  const world = seedWorld();
  world.oil_records = [{
    _id: 'rec-amend', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact',
    request_id: 'order-amend', operator_account_id: 'acct-owner', version: 1, confirmed: true,
    paid_amount: 500, debt_amount: 450, couponAmountCents: 5000, receivableAmountCents: 100000,
    actualLitres: 100, actualPaymentMethods: ['cash'], recorded_at: new Date(), deleted: false,
    bookId: WORK, remark: '',
  }];
  world.requests = (world.requests || []).concat([{
    _id: 'order-amend', tenant_id: TENANT, user_openid: 'openid-contact', customerId: 'u-contact',
    status: 'done', confirmed: true, version: 1, deleted: false,
  }]);
  reset(world);
  const corrected = ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
    bookId: WORK,
    recordRef: { source: 'oil_record', id: 'rec-amend' },
    expectedVersion: 1,
    patch: { paidAmountCents: 55000 },
    clientRequestId: key('amend'),
  })), 'correct record');
  assert.equal(corrected.recordVersion, 2);
  const record = rowOf('oil_records', 'rec-amend');
  assert.equal(record.receivableAmountCents, 100000);
  assert.equal(record.paid_amount, 550);
  assert.equal(record.debt_amount, 400);
  assert.equal(snap('ledger_amendments').length, 0);
  return '即时更正：应收1000不变；欠款450→400；无草稿';
});

test('R5-C11', '同一客户兼容行分散结清额：客户实时欠款按全部同 openid 行之和归零', async function () {
  const world = seedWorld();
  world.users.push({
    _id: 'u-contact-duplicate', _openid: 'openid-contact', accountId: 'acct-contact',
    tenant_id: TENANT, role: 'user', is_active: true, nick_name: '甲店兼容行',
    debt_settled_total: 50, deleted: false,
  });
  world.oil_records = [{
    _id: 'r-debt-settled', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact',
    request_id: 'o-debt-settled', operator_account_id: 'acct-owner', version: 1, confirmed: true,
    paid_amount: 0, debt_amount: 50, couponAmountCents: 0, actualLitres: 5,
    actualPaymentMethods: [], recorded_at: new Date(), deleted: false, bookId: WORK,
  }];
  world.requests = (world.requests || []).concat([{
    _id: 'o-debt-settled', tenant_id: TENANT, user_openid: 'openid-contact', customerId: 'u-contact',
    status: 'done', confirmed: true, version: 1, deleted: false,
  }]);
  reset(world);
  const summary = ok(await oilRecord.main(event('mySummary', world.tokens.contact, {})), 'mySummary');
  assert.equal(summary.contractRevision, '2.2');
  assert.equal(summary.outstandingCents, 0);
  h.setWX({ OPENID: 'openid-contact' });
  const legacyResult = await oilRecord.main({ action: 'list' });
  h.setWX('');
  assert.equal(legacyResult.ok, true);
  assert.equal(legacyResult.data.totalDebt, 0);
  return 'mySummary与客户首页legacy list均按同openid两行结清合计归零';
});

test('R6-C01', '客户兼容行按同openid归并：参考价取最新，当前欠款只扣一次结算合计', async function () {
  const world = seedWorld();
  world.users.push({
    _id: 'u-contact-duplicate', _openid: 'openid-contact', accountId: 'acct-contact',
    tenant_id: TENANT, role: 'user', is_active: true, nick_name: '甲店兼容行',
    referenceOilPriceFenPerLitre: 725, referenceOilPriceUpdatedAt: '2026-11-24T03:00:00.000Z',
    customerVersion: 2, profile_version: 2, debt_settled_total: 30, deleted: false,
  });
  world.users = world.users.map(function (row) {
    return row._id === 'u-contact'
      ? Object.assign({}, row, { referenceOilPriceFenPerLitre: 700, referenceOilPriceUpdatedAt: '2026-11-20T03:00:00.000Z', debt_settled_total: 20 })
      : row;
  });
  world.oil_records = [{
    _id: 'r-canon', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact',
    confirmed: true, deleted: false, paid_amount: 0, debt_amount: 100, actualLitres: 10,
    recorded_at: new Date('2026-11-10T00:00:00.000Z'),
  }];
  userList._test.setRomanizer(function (name) {
    return Array.from(String(name)).map(function (ch) { return ({ 甲: 'JIA', 店: 'DIAN' })[ch] || ch; });
  });
  reset(world);
  const page = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'canonical customers');
  const merged = page.items.filter(function (item) { return String(item.displayName).indexOf('甲店') !== -1; });
  assert.equal(merged.length, 1);
  assert.equal(merged[0].referenceOilPriceFenPerLitre, 725);
  assert.equal(merged[0].currentDebtCents, 5000);
  const detail = ok(await userList.main(event('customerDetailV2', world.tokens.owner, {
    customerId: merged[0].customerId,
  })), 'canonical detail');
  assert.equal(detail.referenceOilPriceFenPerLitre, 725);
  assert.equal(detail.profile.currentDebtCents, 5000);
  return '一行/参考价725/当前欠款5000分';
});

test('R6-C02', '参考油价更新传播到同openid全部兼容行并保持可回读', async function () {
  const world = seedWorld();
  world.users.push({
    _id: 'u-contact-duplicate', _openid: 'openid-contact', accountId: 'acct-contact',
    tenant_id: TENANT, role: 'user', is_active: true, nick_name: '甲店兼容行',
    referenceOilPriceFenPerLitre: 710, referenceOilPriceUpdatedAt: '2026-11-20T03:00:00.000Z',
    customerVersion: 3, profile_version: 3, debt_settled_total: 0, deleted: false,
  });
  reset(world);
  const before = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'before price');
  const target = before.items.filter(function (item) { return item.displayName.indexOf('甲店') !== -1; })[0];
  const updated = ok(await userList.main(event('updateReferenceOilPriceV2', world.tokens.owner, {
    customerId: target.customerId,
    referenceOilPriceFenPerLitre: 765,
    version: target.version,
    clientRequestId: key('price-r6'),
  })), 'update price');
  const rows = snap('users').filter(function (row) { return row._openid === 'openid-contact'; });
  assert.equal(rows.length, 2);
  assert(rows.every(function (row) { return row.referenceOilPriceFenPerLitre === 765; }));
  assert.equal(updated.updatedRows, 2);
  const after = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'after price');
  assert.equal(after.items.filter(function (item) { return item.displayName.indexOf('甲店') !== -1; })[0].referenceOilPriceFenPerLitre, 765);
  return '两兼容行均765且列表回读一致';
});

test('R6-C03', '批量动作分权：财务可设参考价但不能停用，老板可停用并撤销账号状态', async function () {
  const world = seedWorld();
  world.tenant_subscriptions = [{
    _id: TENANT, tenantId: TENANT, planCode: 'supreme', planName: '测试套餐',
    memberLimit: 1000, activeMemberCount: world.tenant_memberships.filter(function (m) { return m.isActive !== false; }).length,
    usageVersion: 1, status: 'active', periodStartAt: Date.now() - 86400000, periodEndAt: Date.now() + 30 * 86400000,
  }];
  reset(world);
  const before = ok(await userList.main(event('customersV2', world.tokens.owner, {
    query: '', sort: 'nameAsc', filter: 'all', limit: 20,
  })), 'bulk before');
  const target = before.items.filter(function (item) { return item.displayName === '甲店'; })[0];
  const financePrice = ok(await userList.main(event('bulkCustomerAction', world.tokens.finance, {
    customerIds: [target.customerId],
    operation: 'referenceOilPrice',
    referenceOilPriceFenPerLitre: 790,
    clientRequestId: key('bulk-fin-price'),
  })), 'finance bulk price');
  assert.equal(financePrice.succeeded, 1);
  assert.equal(rowOf('users', target.customerId).referenceOilPriceFenPerLitre, 790);
  const financeStop = await userList.main(event('bulkCustomerAction', world.tokens.finance, {
    customerIds: [target.customerId],
    operation: 'deactivate',
    clientRequestId: key('bulk-fin-stop'),
  }));
  assert.equal(financeStop.code, 'FORBIDDEN');
  const ownerStop = ok(await userList.main(event('bulkCustomerAction', world.tokens.owner, {
    customerIds: [target.customerId],
    operation: 'deactivate',
    clientRequestId: key('bulk-owner-stop'),
  })), 'owner bulk stop');
  assert.equal(ownerStop.succeeded, 1, JSON.stringify(ownerStop));
  assert.equal(rowOf('users', target.customerId).is_active, false);
  assert.equal(rowOf('tenant_memberships', 'mem-contact').isActive, false);
  return '财务价790/停用拒绝；老板停用用户与成员';
});

test('R6-C04', '客户最近资料合并用油与欠款结清记录，只返回本人', async function () {
  const world = seedWorld();
  world.oil_records = [{
    _id: 'r-recent', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact',
    confirmed: true, deleted: false, actualLitres: 20, paid_amount: 120, debt_amount: 20,
    category_text: '加油', recorded_at: new Date('2026-11-20T00:00:00.000Z'),
  }];
  world.ledger_entries = [{
    _id: 'set-r6', tenant_id: TENANT, direction: 'income', amountCents: 2000, amount: 20,
    source_type: 'debt_settlement', category_text: '欠款回收', store_id: 'u-contact',
    occurred_at: new Date('2026-11-21T00:00:00.000Z'), confirmed: true, deleted: false,
    confirmed_by_name: '总老板',
  }];
  reset(world);
  const detail = ok(await userList.main(event('customerDetailV2', world.tokens.finance, {
    customerId: 'u-contact',
  })), 'activity');
  assert.deepEqual(detail.recentActivity.map(function (item) { return item.kind; }), ['debt_settlement', 'oil_record']);
  assert.equal(detail.recentActivity[0].amountCents, 2000);
  assert.equal(detail.recentActivity[1].actualLitres, 20);
  assert(!JSON.stringify(detail).includes('_openid'));
  return '结清在前/用油在后；无openid';
});

test('R6-C05', '订单账更正允许业务用途与5张云图片，并写同一版本与修改记录', async function () {
  const world = seedWorld();
  world.oil_records = [{
    _id: 'r-meta', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact',
    request_id: 'order-meta', operator_account_id: 'acct-owner', version: 1, confirmed: true,
    paid_amount: 100, debt_amount: 0, couponAmountCents: 0, receivableAmountCents: 10000,
    actualLitres: 10, actualPaymentMethods: ['cash'], recorded_at: new Date(), deleted: false,
    bookId: WORK, category_key: 'fuel', category_text: '加油', remark: '', remarkFileIds: [],
  }];
  world.requests = (world.requests || []).concat([{
    _id: 'order-meta', tenant_id: TENANT, user_openid: 'openid-contact', customerId: 'u-contact',
    status: 'done', confirmed: true, version: 1, deleted: false,
  }]);
  reset(world);
  const result = ok(await ledgerList.main(event('correctRecord', world.tokens.owner, {
    bookId: WORK,
    recordRef: { source: 'oil_record', id: 'r-meta' },
    expectedVersion: 1,
    patch: { category: { key: 'transport', text: '运输' }, remark: '补凭证', remarkFileIds: ['cloud://env/a.jpg', 'cloud://env/b.jpg'] },
    clientRequestId: key('order-meta-r6'),
  })), 'correct meta');
  const row = rowOf('oil_records', 'r-meta');
  assert.equal(result.recordVersion, 2);
  assert.equal(row.category_key, 'transport');
  assert.equal(row.category_text, '运输');
  assert.deepEqual(row.remarkFileIds, ['cloud://env/a.jpg', 'cloud://env/b.jpg']);
  assert(row.ledger_change_logs.some(function (log) { return log.field === 'remarkFileIds'; }));
  return '用途运输/两图片/版本2/留痕';
});

test('R6-C06', '备注图片只接受cloud://且最多5张，伪外链零写', async function () {
  const world = seedWorld();
  world.oil_records = [{
    _id: 'r-meta-bad', tenant_id: TENANT, customerId: 'u-contact', user_openid: 'openid-contact',
    request_id: 'order-meta-bad', operator_account_id: 'acct-owner', version: 1, confirmed: true,
    paid_amount: 100, debt_amount: 0, couponAmountCents: 0, receivableAmountCents: 10000,
    actualLitres: 10, actualPaymentMethods: ['cash'], recorded_at: new Date(), deleted: false,
    bookId: WORK, category_key: 'fuel', category_text: '加油', remark: '', remarkFileIds: [],
  }];
  reset(world);
  const before = JSON.stringify(rowOf('oil_records', 'r-meta-bad'));
  const bad = await ledgerList.main(event('correctRecord', world.tokens.owner, {
    bookId: WORK,
    recordRef: { source: 'oil_record', id: 'r-meta-bad' },
    expectedVersion: 1,
    patch: { remarkFileIds: ['https://evil.example/a.jpg'] },
    clientRequestId: key('bad-image-r6'),
  }));
  assert.equal(bad.code, 'INVALID_PARAM');
  assert.equal(JSON.stringify(rowOf('oil_records', 'r-meta-bad')), before);
  return '伪外链拒绝且原记录零变化';
});

(async function main() {
  let pass = 0;
  let fail = 0;
  for (const item of tests) {
    try {
      const note = await item.fn();
      pass += 1;
      console.log('[PASS] ' + item.id + ' ' + item.title + (note ? ' -- ' + note : ''));
    } catch (err) {
      fail += 1;
      console.log('[FAIL] ' + item.id + ' ' + item.title + ' -- ' + ((err && err.message) || err));
      if (process.env.R5_DEBUG) console.error(err && err.stack || err);
    }
  }
  console.log('R5-CONTRACTS PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; CLOUD/W/DEVICE/C NOT VERIFIED');
  process.exit(fail ? 1 : 0);
})().catch(function (err) {
  console.error('RUNNER_ERROR ' + ((err && err.stack) || err));
  process.exit(1);
});
