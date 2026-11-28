'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const auth = require('./lib/auth');
const membership = require('./lib/membership');
const virtualPay = require('./lib/virtual-pay-client');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const AMOUNT_CENTS = 10;
const PURPOSE = 'owner_activation_test';

function requestId() { return 'pay-' + crypto.randomBytes(8).toString('hex'); }
function ok(data) { return { code: 0, data: data }; }
function fail(code, id, retryable) { return { code: code, message: code, requestId: id, retryable: !!retryable }; }
function config() {
  return {
    enabled: process.env.PAYMENT_ENABLED === '1', subMchId: String(process.env.WX_PAY_SUB_MCH_ID || '').trim(),
    envId: String(process.env.WX_PAY_ENV_ID || process.env.R4_ENTRY_ENV_ID || '').trim(), callback: 'paymentCallback',
  };
}
function configured(c) { return !!(c.enabled && c.subMchId && c.envId); }
function virtualConfig(planCode) {
  const plan = membership.planOf(planCode);
  return {
    enabled: process.env.MEMBERSHIP_PAYMENT_ENABLED === '1',
    appid: String(process.env.MINIPROGRAM_APPID || '').trim(),
    appSecret: String(process.env.WX_APP_SECRET || '').trim(),
    offerId: String(process.env.VIRTUAL_PAY_OFFER_ID || '').trim(),
    appKey: String(process.env.VIRTUAL_PAY_APP_KEY || '').trim(),
    env: Number(process.env.VIRTUAL_PAY_ENV || 0),
    productId: plan ? String(process.env['VIRTUAL_PAY_PRODUCT_' + plan.planCode.toUpperCase()] || '').trim() : '',
    queryEnabled: process.env.VIRTUAL_PAY_QUERY_ENABLED !== '0',
  };
}
function virtualConfigured(c) {
  return !!(c.enabled && c.appid && c.appSecret && c.offerId && c.appKey && c.productId && (c.env === 0 || c.env === 1));
}
function orderIdFor(accountId, clientRequestId) { return 'po_' + auth.hash(accountId + '\0' + clientRequestId).slice(0, 40); }
function outTradeNoFor(accountId, clientRequestId) { return 'OT' + auth.hash(accountId + '\0' + clientRequestId).slice(0, 30); }
function publicOrder(row) {
  return { orderId: row._id, outTradeNo: row.outTradeNo, amountCents: row.amountCents, status: row.status,
    payment: row.payment || null, paidAt: row.paidAt || null };
}
async function getOrder(id) { const r = await db.collection('payment_orders').doc(id).get().catch(function () { return null; }); return r && r.data || null; }

async function ownerTenantOf(loaded) {
  const found = await db.collection('owner_entitlements').where({
    accountId: loaded.account._id,
    state: 'active',
  }).limit(1).get();
  const row = found && found.data && found.data[0];
  if (!row || row.deleted === true || !row.tenantId) {
    const e = new Error('FORBIDDEN');
    e.code = 'FORBIDDEN';
    throw e;
  }
  return String(row.tenantId);
}

function membershipPublic(order) {
  return membership.publicMembershipOrder(order);
}

function membershipPayData(order, sessionKey, c) {
  const signData = String(order.signData || '');
  return {
    signData: signData,
    mode: 'short_series_goods',
    paySig: membership.paySig(signData, c.appKey),
    signature: membership.userSignature(signData, sessionKey),
  };
}

function paidQueryRecord(query) {
  return !!query && [2, 3, 4].includes(Number(query.status));
}

async function applyMembershipOrder(orderId, proof, nowMs) {
  return await db.runTransaction(async function (tx) {
    const fresh = await tx.collection('payment_orders').doc(String(orderId)).get().catch(function () { return null; });
    const order = fresh && fresh.data;
    if (!order) throw membership.error('ORDER_NOT_FOUND');
    if (order.appliedAt) return membershipPublic(order);
    if (String(order.outTradeNo) !== String(proof.outTradeNo) ||
        Number(order.amountCents) !== Number(proof.orderFee)) throw membership.error('PAYMENT_MISMATCH');
    const subscriptionRef = tx.collection('tenant_subscriptions').doc(String(order.tenantId));
    const subscriptionDoc = await subscriptionRef.get().catch(function () { return null; });
    const subscription = subscriptionDoc && subscriptionDoc.data;
    if (!subscription) throw membership.error('SUBSCRIPTION_NOT_FOUND');
    const next = membership.applyMembershipToSubscription(subscription, order, nowMs);
    await subscriptionRef.update({ data: next });
    const settings = await tx.collection('tenant_settings').doc(String(order.tenantId)).get().catch(function () { return null; });
    if (settings && settings.data) {
      await tx.collection('tenant_settings').doc(String(order.tenantId)).update({
        data: {
          employeeScopeVersion: Math.max(1, Number(settings.data.employeeScopeVersion) || 1) + 1,
          updatedAt: nowMs,
        },
      });
    }
    const applied = Object.assign({}, order, {
      status: 'applied',
      paidAt: Number(order.paidAt) || nowMs,
      appliedAt: nowMs,
      wxOrderId: String(proof.wxOrderId || order.wxOrderId || ''),
      platformStatus: Number(proof.status) || Number(order.platformStatus) || 0,
      paidTime: Number(proof.paidTime) || Number(order.paidTime) || 0,
      updatedAt: nowMs,
      version: Math.max(1, Number(order.version) || 1) + 1,
    });
    await tx.collection('payment_orders').doc(String(orderId)).update({ data: applied });
    return membershipPublic(applied);
  });
}

async function createMembershipOrder(event, loaded, id) {
  const plan = membership.planOf(event.planCode);
  if (!plan || typeof event.loginCode !== 'string' || !event.loginCode ||
      !/^[A-Za-z0-9_-]{16,128}$/.test(String(event.clientRequestId || ''))) {
    return fail('INVALID_PARAM', id, false);
  }
  const tenantId = await ownerTenantOf(loaded);
  const c = virtualConfig(plan.planCode);
  if (!virtualConfigured(c)) return fail('PAYMENT_NOT_ENABLED', id, false);
  const subscriptionDoc = await db.collection('tenant_subscriptions').doc(tenantId).get().catch(function () { return null; });
  const subscription = subscriptionDoc && subscriptionDoc.data;
  if (!subscription) return fail('SUBSCRIPTION_NOT_FOUND', id, false);
  if (Number(subscription.activeMemberCount) > plan.memberLimit) return fail('PLAN_CAPACITY_TOO_LOW', id, false);

  const identity = membership.orderIdentity(loaded.account._id, event.clientRequestId);
  const existing = await getOrder(identity.orderId);
  const requestHash = auth.hash([tenantId, plan.planCode, event.clientRequestId].join('\0'));
  let order = existing;
  if (order) {
    if (order.accountId !== loaded.account._id || order.tenantId !== tenantId ||
        order.planCode !== plan.planCode || order.requestHash !== requestHash) {
      return fail('IDEMPOTENCY_CONFLICT', id, false);
    }
  } else {
    const signData = membership.signDataText({
      offerId: c.offerId,
      env: c.env,
      productId: c.productId,
      amountCents: plan.priceCents,
      outTradeNo: identity.outTradeNo,
      attach: identity.orderId,
    });
    const now = Date.now();
    order = {
      _id: identity.orderId,
      accountId: loaded.account._id,
      accountRef: loaded.account._id,
      tenantId: tenantId,
      clientRequestId: event.clientRequestId,
      requestHash: requestHash,
      outTradeNo: identity.outTradeNo,
      payerOpenId: loaded.wx.openid,
      purpose: 'membership_' + plan.planCode,
      planCode: plan.planCode,
      planName: plan.planName,
      durationDays: plan.durationDays,
      memberLimit: plan.memberLimit,
      productId: c.productId,
      offerId: c.offerId,
      env: c.env,
      amountCents: plan.priceCents,
      currency: 'CNY',
      mode: 'short_series_goods',
      signData: signData,
      status: 'pending',
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    await db.collection('payment_orders').doc(identity.orderId).set({ data: order });
  }
  const login = await virtualPay.code2Session({
    appid: c.appid,
    appSecret: c.appSecret,
    loginCode: event.loginCode,
  });
  if (login.openid !== loaded.wx.openid) return fail('AUTH_FAILED', id, false);
  if (order.status === 'applied' || order.status === 'paid') {
    return ok(Object.assign(membershipPublic(order), { payData: null }));
  }
  return ok(Object.assign(membershipPublic(order), {
    payData: membershipPayData(order, login.sessionKey, c),
  }));
}

async function queryMembershipOrder(event, loaded, id) {
  const order = await getOrder(String(event.orderId || ''));
  if (!order || order.accountId !== loaded.account._id ||
      String(order.purpose || '').indexOf('membership_') !== 0) {
    return fail('NOT_FOUND', id, false);
  }
  if (order.status === 'applied') return ok(membershipPublic(order));
  const c = virtualConfig(order.planCode);
  if (!virtualConfigured(c) || !c.queryEnabled) return fail('PAYMENT_NOT_ENABLED', id, false);
  let query;
  try {
    query = await virtualPay.queryOrder({
      appid: c.appid,
      appSecret: c.appSecret,
      appKey: c.appKey,
      env: Number(order.env),
      openid: order.payerOpenId,
      outTradeNo: order.outTradeNo,
    });
  } catch (_) {
    return fail('PAYMENT_QUERY_FAILED', id, true);
  }
  if (query.orderId !== order.outTradeNo) return fail('PAYMENT_MISMATCH', id, false);
  if (Number(query.orderFee) !== Number(order.amountCents)) return fail('PAYMENT_MISMATCH', id, false);
  if (!paidQueryRecord(query)) {
    return ok(Object.assign(membershipPublic(order), {
      platformStatus: query.status,
      paid: false,
    }));
  }
  try {
    return ok(await applyMembershipOrder(order._id, Object.assign({}, query, {
      outTradeNo: query.orderId,
    }), Date.now()));
  } catch (err) {
    const code = String(err && err.code || 'PAYMENT_APPLY_FAILED');
    return fail(['PLAN_CAPACITY_TOO_LOW', 'PAYMENT_MISMATCH', 'SUBSCRIPTION_NOT_FOUND'].includes(code) ? code : 'RETRYABLE',
      id, !['PLAN_CAPACITY_TOO_LOW', 'PAYMENT_MISMATCH', 'SUBSCRIPTION_NOT_FOUND'].includes(code));
  }
}

async function createOwnerTestOrder(event, loaded, id) {
  if (!auth.tokenFormat(event.sessionToken) || !/^[A-Za-z0-9_-]{16,128}$/.test(String(event.clientRequestId || ''))) return fail('INVALID_PARAM', id, false);
  const c = config();
  if (!configured(c)) return fail('PAYMENT_NOT_ENABLED', id, false);
  const accountId = loaded.account._id, orderId = orderIdFor(accountId, event.clientRequestId), outTradeNo = outTradeNoFor(accountId, event.clientRequestId);
  const old = await getOrder(orderId);
  if (old) {
    if (old.accountId !== accountId || old.clientRequestId !== event.clientRequestId || old.amountCents !== AMOUNT_CENTS || old.purpose !== PURPOSE) return fail('IDEMPOTENCY_CONFLICT', id, false);
    if (old.payment && ['pending', 'paid'].includes(old.status)) return ok(publicOrder(old));
    if (old.status === 'creating') return fail('RETRYABLE', id, true);
    return fail(old.status === 'paid' ? 'ALREADY_PAID' : 'ORDER_CLOSED', id, false);
  }
  const now = Date.now();
  const row = { accountId: accountId, accountRef: accountId, clientRequestId: event.clientRequestId, outTradeNo: outTradeNo,
    payerOpenId: loaded.wx.openid, purpose: PURPOSE, amountCents: AMOUNT_CENTS, currency: 'CNY', status: 'creating', createdAt: now, updatedAt: now };
  try { await db.createCollection('payment_orders').catch(function () {}); await db.collection('payment_orders').doc(orderId).set({ data: row }); }
  catch (_) { return fail('RETRYABLE', id, true); }
  try {
    const response = await cloud.cloudPay.unifiedOrder({
      body: '磊记老板开通支付链路测试', outTradeNo: outTradeNo, spbillCreateIp: loaded.wx.ip || '127.0.0.1',
      subMchId: c.subMchId, subAppid: loaded.wx.appid, subOpenid: loaded.wx.openid, totalFee: AMOUNT_CENTS,
      envId: c.envId, functionName: c.callback,
    });
    if (!response || response.returnCode !== 'SUCCESS' || response.resultCode !== 'SUCCESS' || !response.payment) {
      await db.collection('payment_orders').doc(orderId).update({ data: { status: 'failed', updatedAt: Date.now(), errorCode: String(response && (response.errCode || response.returnCode) || 'PAYMENT_FAILED') } });
      return fail('PAYMENT_FAILED', id, true);
    }
    await db.collection('payment_orders').doc(orderId).update({ data: { status: 'pending', prepayId: String(response.prepayId || ''), payment: response.payment, updatedAt: Date.now() } });
    return ok(publicOrder({ ...row, _id: orderId, status: 'pending', payment: response.payment }));
  } catch (_) {
    await db.collection('payment_orders').doc(orderId).update({ data: { status: 'failed', updatedAt: Date.now(), errorCode: 'PAYMENT_REQUEST_FAILED' } }).catch(function () {});
    return fail('PAYMENT_FAILED', id, true);
  }
}

async function queryOwnerTestOrder(event, loaded, id) {
  if (typeof event.orderId !== 'string' || !event.orderId) return fail('INVALID_PARAM', id, false);
  const row = await getOrder(event.orderId);
  if (!row || row.accountId !== loaded.account._id || row.purpose !== PURPOSE) return fail('NOT_FOUND', id, false);
  if (row.status === 'paid') return ok(publicOrder(row));
  const c = config();
  if (!configured(c)) return fail('PAYMENT_NOT_ENABLED', id, false);
  let response;
  try { response = await cloud.cloudPay.queryOrder({ subMchId: c.subMchId, subAppid: loaded.wx.appid, outTradeNo: row.outTradeNo }); }
  catch (_) { return fail('RETRYABLE', id, true); }
  if (!response || response.returnCode !== 'SUCCESS') return fail('PAYMENT_QUERY_FAILED', id, true);
  const success = response.tradeState === 'SUCCESS' || response.trade_state === 'SUCCESS';
  if (!success) return ok(publicOrder(row));
  const amount = Number(response.totalFee !== undefined ? response.totalFee : response.total_fee);
  const openid = String(response.subOpenid || response.sub_openid || '');
  if (amount !== AMOUNT_CENTS || openid && openid !== loaded.wx.openid) return fail('PAYMENT_MISMATCH', id, false);
  const now = Date.now();
  await db.runTransaction(async function (tx) {
    const fresh = await tx.collection('payment_orders').doc(row._id).get().catch(function () { return null; });
    if (!fresh || !fresh.data || fresh.data.status === 'paid') return;
    await tx.collection('payment_orders').doc(row._id).update({ data: { status: 'paid', paidAt: now, transactionId: String(response.transactionId || response.transaction_id || ''), updatedAt: now } });
  });
  return ok(publicOrder(await getOrder(row._id)));
}

exports.main = async function (event = {}) {
  const id = requestId();
  try {
    if (!event || event.schemaVersion !== 2) return fail('INVALID_PARAM', id, false);
    const fields = {
      createOwnerTestOrder: ['schemaVersion', 'action', 'sessionToken', 'clientRequestId'],
      queryTestOrder: ['schemaVersion', 'action', 'sessionToken', 'orderId'],
      createMembershipOrder: ['schemaVersion', 'action', 'sessionToken', 'planCode', 'loginCode', 'clientRequestId'],
      queryMembershipOrder: ['schemaVersion', 'action', 'sessionToken', 'orderId'],
    };
    const allowed = fields[event.action];
    if (!allowed) return fail('INVALID_PARAM', id, false);
    if (Object.keys(event).some(function (key) { return !allowed.includes(key); })) return fail('INVALID_PARAM', id, false);
    const loaded = await auth.loadSession(db, event.sessionToken, cloud);
    if (loaded.error) return fail(loaded.error, id, false);
    if (event.action === 'createOwnerTestOrder') return await createOwnerTestOrder(event, loaded, id);
    if (event.action === 'queryTestOrder') return await queryOwnerTestOrder(event, loaded, id);
    if (event.action === 'createMembershipOrder') return await createMembershipOrder(event, loaded, id);
    if (event.action === 'queryMembershipOrder') return await queryMembershipOrder(event, loaded, id);
    return fail('INVALID_PARAM', id, false);
  } catch (err) {
    const code = String(err && err.code || 'RETRYABLE');
    if (['FORBIDDEN', 'SUBSCRIPTION_NOT_FOUND', 'PAYMENT_MISMATCH', 'PLAN_CAPACITY_TOO_LOW', 'AUTH_FAILED'].includes(code)) {
      return fail(code, id, false);
    }
    return fail('RETRYABLE', id, true);
  }
};

exports._test = {
  AMOUNT_CENTS: AMOUNT_CENTS,
  PURPOSE: PURPOSE,
  config: config,
  virtualConfig: virtualConfig,
  virtualPay: virtualPay,
  membership: membership,
  applyMembershipOrder: applyMembershipOrder,
};
