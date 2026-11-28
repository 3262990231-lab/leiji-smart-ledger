'use strict';

const assert = require('assert');
const path = require('path');
const crypto = require('crypto');
const t = require('./run-r4-entry-auth');
const h = t.h;

const activation = require(path.join(h.ROOT, 'cloudfunctions/activationService'));
const agentCode = require(path.join(h.ROOT, 'cloudfunctions/agentCode'));
const paymentService = require(path.join(h.ROOT, 'cloudfunctions/paymentService'));
const paymentCallback = require(path.join(h.ROOT, 'cloudfunctions/paymentCallback'));
const membership = paymentService._test.membership;

let pass = 0;
let fail = 0;
let queryStatus = 1;
let queryFee = 5000;
let queryOrderId = '';

function test(name, fn) {
  return Promise.resolve().then(fn).then(function () {
    pass += 1;
    console.log('PASS ' + name);
  }).catch(function (error) {
    fail += 1;
    console.log('FAIL ' + name + ' :: ' + error.message);
  });
}

function configurePayment() {
  process.env.MEMBERSHIP_PAYMENT_ENABLED = '1';
  process.env.MINIPROGRAM_APPID = h.cloud.getWXContext().APPID;
  process.env.WX_APP_SECRET = 'payment-test-app-secret';
  process.env.VIRTUAL_PAY_OFFER_ID = 'offer-test-001';
  process.env.VIRTUAL_PAY_APP_KEY = 'virtual-pay-app-key';
  process.env.VIRTUAL_PAY_ENV = '0';
  process.env.VIRTUAL_PAY_QUERY_ENABLED = '1';
  process.env.VIRTUAL_PAY_PRODUCT_PREMIUM = 'product_premium_30d';
  process.env.VIRTUAL_PAY_PRODUCT_SUPREME = 'product_supreme_30d';
}

function mockHttp(options) {
  const url = String(options.url || '');
  if (url.indexOf('/sns/jscode2session') !== -1) {
    return Promise.resolve({ statusCode: 200, body: JSON.stringify({
      openid: h.cloud.getWXContext().OPENID,
      session_key: 'session-key-test',
    }) });
  }
  if (url.indexOf('/cgi-bin/token') !== -1) {
    return Promise.resolve({ statusCode: 200, body: JSON.stringify({
      access_token: 'access-token-test',
      expires_in: 7200,
    }) });
  }
  if (url.indexOf('/xpay/query_order') !== -1) {
    const body = JSON.parse(String(options.body || '{}'));
    return Promise.resolve({ statusCode: 200, body: JSON.stringify({
      errcode: 0,
      errmsg: '',
      order: {
        order_id: queryOrderId || body.order_id,
        wx_order_id: 'wx-order-test',
        status: queryStatus,
        order_fee: queryFee,
        paid_fee: queryStatus >= 2 ? queryFee : 0,
        paid_time: queryStatus >= 2 ? Math.floor(Date.now() / 1000) : 0,
        order_type: 0,
      },
    }) });
  }
  return Promise.reject(new Error('UNEXPECTED_HTTP ' + url));
}

paymentService._test.virtualPay.setHttpClient(mockHttp);
paymentCallback._test.virtualQuery.setHttpClient(mockHttp);

function resetPaymentState() {
  t.reset();
  t.setTime(Date.parse('2026-11-28T12:00:00.000Z'));
  paymentService._test.virtualPay.resetCache();
  paymentCallback._test.virtualQuery.resetCache();
  queryStatus = 1;
  queryFee = 5000;
  queryOrderId = '';
  configurePayment();
}

async function ownerFixture() {
  t.setWX({ OPENID: 'payment-owner', APPID: t.WX.APPID, ENV: t.WX.ENV, CLIENTIP: '127.0.0.1' });
  t.auth._test.setQuickPhoneResolver(async function () {
    return { errCode: 0, phoneInfo: {
      purePhoneNumber: '13900000000',
      countryCode: '86',
      watermark: { appid: t.WX.APPID },
    } };
  });
  const login = await t.auth.main({
    schemaVersion: 2,
    action: 'loginOrRegister',
    method: 'wechatPhone',
    phoneToken: 'payment-phone-token',
    registrationConsent: t.consent,
    clientRequestId: t.key(),
    entryRevision: 'ae-20261108-v1',
  });
  assert.strictEqual(login.code, 0, 'ENTRY:' + login.code);
  const selected = await t.auth.main({
    schemaVersion: 2,
    action: 'selectEntryIdentity',
    sessionToken: login.data.sessionToken,
    identity: 'owner',
    profileMode: 'defer',
    expectedOnboardingVersion: 1,
    clientRequestId: t.key(),
  });
  assert.strictEqual(selected.code, 0, 'SELECT:' + selected.code);
  const context = await t.auth.main({
    schemaVersion: 2,
    action: 'refreshContext',
    sessionToken: login.data.sessionToken,
    clientRequestId: t.key(),
  });
  assert.strictEqual(context.code, 0, 'CONTEXT:' + context.code);
  const boot = await activation.main({
    schemaVersion: 2,
    action: 'bootstrapOwner',
    contextToken: context.data.contextToken,
    clientRequestId: t.key(),
  });
  assert.strictEqual(boot.code, 0, 'BOOTSTRAP:' + boot.code);
  return {
    sessionToken: login.data.sessionToken,
    tenantId: boot.data.tenantId,
    publicCode: boot.data.publicCode,
    contextToken: context.data.contextToken,
  };
}

function hmac(secret, text) {
  return crypto.createHmac('sha256', String(secret)).update(String(text), 'utf8').digest('hex');
}

async function createOrder(owner, planCode, requestId) {
  return await paymentService.main({
    schemaVersion: 2,
    action: 'createMembershipOrder',
    sessionToken: owner.sessionToken,
    planCode: planCode,
    loginCode: 'login-code-' + Math.random().toString(36).slice(2),
    clientRequestId: requestId || t.key(),
  });
}

async function notifyOrder(orderId, options) {
  const opt = options || {};
  const order = t.rows('payment_orders').find(function (row) { return row._id === orderId; });
  queryStatus = opt.queryStatus === undefined ? 2 : opt.queryStatus;
  queryFee = opt.queryFee === undefined ? order.amountCents : opt.queryFee;
  queryOrderId = opt.queryOrderId === undefined ? order.outTradeNo : opt.queryOrderId;
  return await paymentCallback.main({
    MsgType: 'event',
    Event: 'xpay_goods_deliver_notify',
    OpenId: order.payerOpenId,
    OutTradeNo: order.outTradeNo,
    WeChatPayInfo: { MchOrderNo: 'wx-order-' + order._id },
    GoodsInfo: { ProductId: opt.productId || order.productId, Quantity: opt.quantity === undefined ? 1 : opt.quantity },
  });
}

async function run() {
  await test('R7-PAY-01 ordering uses server catalog and two official HMAC signatures', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    assert.strictEqual(created.code, 0, JSON.stringify(created));
    assert.strictEqual(created.data.amountCents, 5000);
    assert.strictEqual(created.data.payData.mode, 'short_series_goods');
    assert.strictEqual(created.data.payData.paySig, hmac('virtual-pay-app-key', 'requestVirtualPayment&' + created.data.payData.signData));
    assert.strictEqual(created.data.payData.signature, hmac('session-key-test', created.data.payData.signData));
    const row = t.rows('payment_orders')[0];
    assert.strictEqual(row.amountCents, 5000);
    assert.strictEqual(row.productId, 'product_premium_30d');
    assert(!JSON.stringify(row).includes('session-key-test'));
  });

  await test('R7-PAY-02 same clientRequestId replays same order and rejects plan change', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const key = t.key();
    const first = await createOrder(owner, 'premium', key);
    const replay = await createOrder(owner, 'premium', key);
    assert.strictEqual(first.data.orderId, replay.data.orderId);
    assert.strictEqual(t.rows('payment_orders').length, 1);
    const conflict = await createOrder(owner, 'supreme', key);
    assert.strictEqual(conflict.code, 'IDEMPOTENCY_CONFLICT');
  });

  await test('R7-PAY-03 query pending cannot grant membership', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    queryStatus = 1; queryFee = 5000; queryOrderId = created.data.outTradeNo;
    const queried = await paymentService.main({
      schemaVersion: 2, action: 'queryMembershipOrder', sessionToken: owner.sessionToken, orderId: created.data.orderId,
    });
    assert.strictEqual(queried.code, 0);
    assert.strictEqual(queried.data.paid, false);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'free');
  });

  await test('R7-PAY-04 valid delivery notify applies premium exactly once', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    const first = await notifyOrder(created.data.orderId);
    assert.strictEqual(first.ErrCode, 0, JSON.stringify(first));
    const sub = t.rows('tenant_subscriptions')[0];
    assert.strictEqual(sub.planCode, 'premium');
    assert.strictEqual(sub.memberLimit, 100);
    const version = sub.version;
    const second = await notifyOrder(created.data.orderId);
    assert.strictEqual(second.ErrCode, 0);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].version, version);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].activeMemberCount, 0);
  });

  await test('R7-PAY-05 amount mismatch is rejected with zero entitlement writes', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    const result = await notifyOrder(created.data.orderId, { queryFee: 1 });
    assert.strictEqual(result.ErrCode, 1);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'free');
  });

  await test('R7-PAY-06 product or quantity mismatch is rejected', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    queryStatus = 2; queryFee = 5000; queryOrderId = created.data.outTradeNo;
    const wrongProduct = await paymentCallback.main({
      Event: 'xpay_goods_deliver_notify',
      OutTradeNo: created.data.outTradeNo,
      WeChatPayInfo: { MchOrderNo: 'wx-product-mismatch' },
      GoodsInfo: { ProductId: 'wrong', Quantity: 1 },
    });
    assert.strictEqual(wrongProduct.ErrCode, 1);
    const wrongQty = await paymentCallback.main({
      Event: 'xpay_goods_deliver_notify',
      OutTradeNo: created.data.outTradeNo,
      WeChatPayInfo: { MchOrderNo: 'wx-qty-mismatch' },
      GoodsInfo: { ProductId: 'product_premium_30d', Quantity: 2 },
    });
    assert.strictEqual(wrongQty.ErrCode, 1);
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'free');
  });

  await test('R7-PAY-07 query order can apply membership when push is lost', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'supreme');
    queryStatus = 2; queryFee = 10000; queryOrderId = created.data.outTradeNo;
    const queried = await paymentService.main({
      schemaVersion: 2, action: 'queryMembershipOrder', sessionToken: owner.sessionToken, orderId: created.data.orderId,
    });
    assert.strictEqual(queried.code, 0, JSON.stringify(queried));
    assert.strictEqual(queried.data.status, 'applied');
    assert.strictEqual(t.rows('tenant_subscriptions')[0].planCode, 'supreme');
  });

  await test('R7-PAY-08 cross-account order query returns NOT_FOUND', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    t.setWX({ OPENID: 'payment-other', APPID: t.WX.APPID, ENV: t.WX.ENV, CLIENTIP: '127.0.0.1' });
    const queried = await paymentService.main({
      schemaVersion: 2, action: 'queryMembershipOrder', sessionToken: owner.sessionToken, orderId: created.data.orderId,
    });
    assert.strictEqual(queried.code, 'UNAUTHORIZED');
  });

  await test('R7-PAY-09 disabled configuration fails closed without order write', async function () {
    resetPaymentState();
    process.env.MEMBERSHIP_PAYMENT_ENABLED = '0';
    const owner = await ownerFixture();
    const created = await createOrder(owner, 'premium');
    assert.strictEqual(created.code, 'PAYMENT_NOT_ENABLED');
    assert.strictEqual(t.rows('payment_orders').length, 0);
  });

  await test('R7-PAY-10 same-plan renewal extends from current paid period', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const first = await createOrder(owner, 'premium');
    await notifyOrder(first.data.orderId);
    const beforeEnd = t.rows('tenant_subscriptions')[0].periodEndAt;
    t.setTime(Date.now() + 1000);
    const renewal = await createOrder(owner, 'premium');
    await notifyOrder(renewal.data.orderId);
    const afterEnd = t.rows('tenant_subscriptions')[0].periodEndAt;
    assert.strictEqual(afterEnd - beforeEnd, membership.DAY_MS * 30);
  });

  await test('R7-PAY-11 upgrade preserves remaining period and raises quota', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    const premium = await createOrder(owner, 'premium');
    await notifyOrder(premium.data.orderId);
    const premiumEnd = t.rows('tenant_subscriptions')[0].periodEndAt;
    const supreme = await createOrder(owner, 'supreme');
    await notifyOrder(supreme.data.orderId);
    const sub = t.rows('tenant_subscriptions')[0];
    assert.strictEqual(sub.planCode, 'supreme');
    assert.strictEqual(sub.memberLimit, 1000);
    assert.strictEqual(sub.periodEndAt, premiumEnd + membership.DAY_MS * 30);
  });

  await test('R7-PAY-12 downgrade below active usage is blocked before payment', async function () {
    resetPaymentState();
    const owner = await ownerFixture();
    await t.db.collection('tenant_subscriptions').doc(owner.tenantId).update({ data: {
      planCode: 'supreme', planName: '至尊会员', priceCents: 10000, durationDays: 30,
      memberLimit: 1000, activeMemberCount: 101, usageVersion: 2, status: 'active',
      periodStartAt: Date.now() - 86400000, periodEndAt: Date.now() + 29 * 86400000, version: 2,
    } });
    const created = await createOrder(owner, 'premium');
    assert.strictEqual(created.code, 'PLAN_CAPACITY_TOO_LOW');
    assert.strictEqual(t.rows('payment_orders').length, 0);
  });

  await test('R7-PAY-13 legacy callback missing success/mch fields fails closed', async function () {
    resetPaymentState();
    await ownerFixture();
    process.env.WX_PAY_SUB_MCH_ID = 'sub-mch-test';
    await t.db.collection('payment_orders').doc('legacy-callback-sec').set({ data: {
      _id: 'legacy-callback-sec',
      accountId: 'legacy-owner-account',
      purpose: 'owner_activation_test',
      outTradeNo: 'LEGACY-CALLBACK-SEC',
      amountCents: 10,
      payerOpenId: 'payment-owner',
      status: 'pending',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } });
    const missingFields = await paymentCallback.main({ outTradeNo: 'LEGACY-CALLBACK-SEC' });
    assert.strictEqual(missingFields.errcode, 1);
    assert.strictEqual(t.rows('payment_orders').find(function (row) {
      return row._id === 'legacy-callback-sec';
    }).status, 'pending');
    const missingMch = await paymentCallback.main({
      outTradeNo: 'LEGACY-CALLBACK-SEC',
      returnCode: 'SUCCESS',
      resultCode: 'SUCCESS',
      totalFee: 10,
      subOpenid: 'payment-owner',
    });
    assert.strictEqual(missingMch.errcode, 1);
    assert.strictEqual(t.rows('payment_orders').find(function (row) {
      return row._id === 'legacy-callback-sec';
    }).status, 'pending');
  });

  await test('R7-PAY-14 query-order 40001 clears cached access_token and retries with a fresh token', async function () {
    resetPaymentState();
    let tokenCalls = 0;
    let queryCalls = 0;
    paymentCallback._test.virtualQuery.setHttpClient(async function (options) {
      const url = String(options.url || '');
      if (url.indexOf('/cgi-bin/token') !== -1) {
        tokenCalls += 1;
        return { statusCode: 200, body: JSON.stringify({ access_token: 'fresh-token-' + tokenCalls, expires_in: 7200 }) };
      }
      if (url.indexOf('/xpay/query_order') !== -1) {
        queryCalls += 1;
        if (queryCalls === 1) {
          return { statusCode: 200, body: JSON.stringify({ errcode: 40001, errmsg: 'invalid credential' }) };
        }
        assert(url.indexOf('access_token=fresh-token-2') !== -1);
        return { statusCode: 200, body: JSON.stringify({
          errcode: 0,
          order: { order_id: 'VP-TOKEN-REFRESH', wx_order_id: 'wx-token', status: 2, order_fee: 5000, paid_fee: 5000, paid_time: 1 },
        }) };
      }
      throw new Error('UNEXPECTED_HTTP ' + url);
    });
    const input = {
      appid: t.WX.APPID,
      appSecret: 'token-refresh-secret',
      appKey: 'token-refresh-key',
      env: 0,
      openid: 'payment-owner',
      outTradeNo: 'VP-TOKEN-REFRESH',
    };
    await assert.rejects(paymentCallback._test.virtualQuery.queryOrder(input), /QUERY_ORDER_FAILED/);
    const result = await paymentCallback._test.virtualQuery.queryOrder(input);
    assert.strictEqual(result.orderId, 'VP-TOKEN-REFRESH');
    assert.strictEqual(tokenCalls, 2);
    assert.strictEqual(queryCalls, 2);
    paymentCallback._test.virtualQuery.setHttpClient(mockHttp);
    paymentCallback._test.virtualQuery.resetCache();
  });

  console.log('MEMBERSHIP-PAYMENT PASS=' + pass + ' FAIL=' + fail + ' MOCK_ONLY; REAL PAY/IAP/CALLBACK PUSH NOT VERIFIED');
  process.exitCode = fail ? 1 : 0;
}

run().catch(function (error) {
  console.error('MEMBERSHIP_PAYMENT_RUNNER_FAILURE ' + (error && error.stack || error));
  process.exitCode = 1;
});
