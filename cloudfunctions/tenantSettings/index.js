/**
 * 云函数：tenantSettings —— 租户设置（JADE-V2 B02：defaultRequestUnit，get/update；UNT-01）。
 *
 * - `get`：需 user/owner 身份的上下文（含 tenantId）；基础账号上下文一律 FORBIDDEN。
 * - `update`：仅 finance/admin（owner 身份，或 user 身份 role==='finance'）；sales/普通用户 FORBIDDEN；
 *   版本 CAS；clientRequestId 幂等（同键同载荷返回原结果）。
 * - 只写 `tenant_settings`（服务端专用，X00-F6 已登记）；不建集合、不建索引；真实云写未授权。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const C = {
  V2_COLLECTIONS: {
    accounts: 'accounts',
    memberships: 'tenant_memberships',
    entitlements: 'owner_entitlements',
    sessions: 'account_sessions',
    tenantSettings: 'tenant_settings',
    requestKeys: 'request_keys',
  },
  UNITS: ['yuan', 'litre'],
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
  CODE: {
    INVALID_PARAM: 'INVALID_PARAM',
    CONTEXT_EXPIRED: 'CONTEXT_EXPIRED',
    FORBIDDEN: 'FORBIDDEN',
    VERSION_CONFLICT: 'VERSION_CONFLICT',
    IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
    RETRYABLE: 'RETRYABLE',
  },
};

const MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  VERSION_CONFLICT: '设置已在其他设备修改，请刷新后重试',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

function publicRequestId() {
  return 'ts-' + crypto.randomBytes(8).toString('hex');
}

function ok(data) {
  return { code: 0, data: data };
}

function fail(code, requestId, retryable) {
  return { code: code, message: MESSAGES[code] || MESSAGES.RETRYABLE, requestId: requestId, retryable: !!retryable };
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

async function getDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(function () { return null; });
  return (res && res.data) || null;
}

async function getFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

async function loadContext(token) {
  if (typeof token !== 'string' || token === '') return { error: 'INVALID_PARAM' };
  if (!contextV2.isValidTokenFormat(token)) return { error: 'CONTEXT_EXPIRED' };
  const record = await getFirst(C.V2_COLLECTIONS.sessions, {
    kind: 'context',
    tokenHash: contextV2.hashToken(token),
  });
  if (!record) return { error: 'CONTEXT_EXPIRED' };
  const account = await getDoc(C.V2_COLLECTIONS.accounts, record.accountId);
  const membership = record.identity === contextV2.constants.IDENTITY_USER
    ? await getFirst(C.V2_COLLECTIONS.memberships, { memberId: record.memberId })
    : null;
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await getFirst(C.V2_COLLECTIONS.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record, account: account, membership: membership, entitlement: entitlement, now: Date.now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  if (verdict.identity === contextV2.constants.IDENTITY_ACCOUNT) return { error: 'FORBIDDEN' };
  return { record: record, account: account, verdict: verdict, membership, entitlement };
}

function canManage(verdict) {
  if (verdict.identity === 'owner') return true;
  return verdict.identity === 'user' && verdict.role === 'finance';
}

async function publicAgentCode(loaded) {
  if (loaded.verdict.identity !== 'owner') return null;
  const tenantId = loaded.verdict.tenantId, accountId = loaded.account._id;
  const candidates = await contextV2.scan(db, 'agent_codes', { tenant_id: tenantId });
  return db.runTransaction(async tx => {
    const account = await contextV2.readDoc(tx, 'accounts', accountId), record = await contextV2.readDoc(tx, 'account_sessions', loaded.record._id);
    const entitlement = await contextV2.readDoc(tx, 'owner_entitlements', loaded.entitlement._id), now = Date.now();
    if (!record || record.tokenHash !== loaded.record.tokenHash || record.accountId !== accountId || record.tenantId !== tenantId || record.identity !== 'owner' ||
        !contextV2.verifyContextRecord({ record, account, entitlement, now }).ok) throw contextV2.error('CONTEXT_EXPIRED');
    const grant = record.grantId && await contextV2.readDoc(tx, 'account_device_grants', record.grantId);
    if (record.grantId && (!grant || grant.status !== 'active' || grant.revokedAt || grant.accountId !== accountId ||
        contextV2.version(grant.securityVersion) !== contextV2.version(account.securityVersion))) throw contextV2.error('CONTEXT_EXPIRED');
    const codes = new Set();
    for (const candidate of candidates) {
      const row = await contextV2.readDoc(tx, 'agent_codes', candidate._id);
      if (!row || row.tenant_id !== tenantId || row.deleted || row.active === false) continue;
      if (row.expires_at && !(new Date(row.expires_at).getTime() > now)) continue;
      if (typeof row.code !== 'string' || !/^[A-Z0-9]{6}$/.test(row.code)) continue;
      codes.add(row.code);
    }
    // Equal duplicate records are not ambiguous; different effective codes are.
    if (codes.size > 1) throw contextV2.error('RETRYABLE');
    return codes.size ? [...codes][0] : null;
  });
}

async function updateAgentProfile(event) {
  if (!contextV2.validRequestId(event.clientRequestId) || !Number.isSafeInteger(event.expectedVersion) || event.expectedVersion < 1 ||
      typeof event.tenantDisplayName !== 'string' || !event.tenantDisplayName.trim() || Array.from(event.tenantDisplayName.trim()).length > 50) throw contextV2.error('INVALID_PARAM');
  const contactInput = event.agentContactText === undefined || event.agentContactText === null
    ? undefined : String(event.agentContactText).trim();
  if (contactInput !== undefined && Array.from(contactInput).length > 100) throw contextV2.error('INVALID_PARAM');
  const loaded = await loadContext(event.contextToken);
  if (loaded.error) throw contextV2.error(loaded.error);
  if (loaded.verdict.identity !== 'owner' || !loaded.entitlement) throw contextV2.error('FORBIDDEN');
  const name = event.tenantDisplayName.trim(), tenantId = loaded.verdict.tenantId, accountId = loaded.account._id;
  const currentCode = await publicAgentCode(loaded);
  if (currentCode && name.toUpperCase() === String(currentCode).toUpperCase()) throw contextV2.error('INVALID_PARAM');
  const key = contextV2.requestKey(accountId, 'updateAgentProfile:' + tenantId, event.clientRequestId);
  const requestHash = contextV2.hashToken(contextV2.stable({
    name, hasContact: contactInput !== undefined, contact: contactInput === undefined ? null : contactInput,
    expectedVersion: event.expectedVersion,
  }));
  return db.runTransaction(async tx => {
    const now = Date.now(), account = await contextV2.readDoc(tx, 'accounts', accountId), record = await contextV2.readDoc(tx, 'account_sessions', loaded.record._id);
    const entitlement = await contextV2.readDoc(tx, 'owner_entitlements', loaded.entitlement._id);
    if (!contextV2.verifyContextRecord({ record, account, entitlement, now }).ok || record.identity !== 'owner') throw contextV2.error('CONTEXT_EXPIRED');
    const grant = record.grantId && await contextV2.readDoc(tx, 'account_device_grants', record.grantId);
    if (record.grantId && (!grant || grant.status !== 'active' || grant.accountId !== accountId || contextV2.version(grant.securityVersion) !== contextV2.version(account.securityVersion))) throw contextV2.error('CONTEXT_EXPIRED');
    const row = await contextV2.readDoc(tx, 'tenant_settings', tenantId);
    if (!row || row.deleted) throw contextV2.error('FORBIDDEN');
    const old = await contextV2.readDoc(tx, 'request_keys', key);
    if (old) { if (old.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT'); return old.resultData; }
    const version = contextV2.version(row.agentProfileVersion);
    if (version !== event.expectedVersion) throw contextV2.error('VERSION_CONFLICT');
    const nextContact = contactInput === undefined
      ? (typeof row.agentContactText === 'string' ? row.agentContactText : '') : contactInput;
    const unchanged = contextV2.tenantDisplayName(row, tenantId) === name && (row.agentContactText || '') === nextContact;
    const resultData = {
      tenantDisplayName: name,
      agentContactText: nextContact,
      agentProfileVersion: version + (unchanged ? 0 : 1),
      unchanged,
    };
    if (!unchanged) {
      await tx.collection('tenant_settings').doc(tenantId).update({
        data: {
          tenantDisplayName: name,
          agentContactText: nextContact,
          agentProfileVersion: version + 1,
          updatedAt: now,
        },
      });
    }
    const onboarding = account.onboarding;
    const personalReady = account.personalProfile && String(account.personalProfile.displayName || '').trim();
    if (onboarding && onboarding.selectedIdentity === 'owner' && personalReady && name) {
      const current = onboarding.owner || {};
      if (!(Number.isSafeInteger(current.profileCompletedAt) && current.profileCompletedAt > 0)) {
        const next = { ...onboarding, version: contextV2.version(onboarding.version) + 1,
          owner: { ...current, profileCompletedAt: now, profileDeferredAt: null,
            agentDraft: { ...(current.agentDraft || {}), tenantDisplayName: name } } };
        await tx.collection('accounts').doc(accountId).update({ data: { onboarding: next, updatedAt: now } });
      } else if (current.agentDraft && current.agentDraft.tenantDisplayName !== name) {
        const next = { ...onboarding, owner: { ...current, agentDraft: { ...current.agentDraft, tenantDisplayName: name } } };
        await tx.collection('accounts').doc(accountId).update({ data: { onboarding: next, updatedAt: now } });
      }
      resultData.profileReady = true; resultData.profileDeferred = false; resultData.missingFields = [];
    }
    await tx.collection('request_keys').doc(key).set({ data: { action: 'tenantSettings.updateAgentProfile', accountId, tenantId, requestHash, resultData, createdAt: now,
      audit: unchanged ? null : {
        beforeName: contextV2.tenantDisplayName(row, tenantId), afterName: name,
        beforeContact: typeof row.agentContactText === 'string' ? row.agentContactText : '',
        afterContact: nextContact, agentProfileVersion: version + 1, actorAccountId: accountId, at: now,
      } } });
    return resultData;
  });
}
exports.main = async function (event) {
  const gate = migrationGate.guard('tenantSettings', event);
  if (gate) return gate;
  const requestId = publicRequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return fail(C.CODE.INVALID_PARAM, requestId, false);
    if (event.schemaVersion !== 2) return fail(C.CODE.INVALID_PARAM, requestId, false);
    const reserved = contextV2.reservedFields;
    if (reserved.some(function (key) { return event[key] !== undefined; })) {
      return fail(C.CODE.INVALID_PARAM, requestId, false);
    }
    const action = event.action;
    if (action === 'updateAgentProfile') {
      if (contextV2.invalidFields(event, ['contextToken', 'tenantDisplayName', 'agentContactText', 'expectedVersion', 'clientRequestId']).length) return fail('INVALID_PARAM', requestId, false);
      return ok(await updateAgentProfile(event));
    }
    if (action === 'publicInfo') {
      if (contextV2.invalidFields(event, []).length) return fail('INVALID_PARAM', requestId, false);
      return ok({ contractRevision: '2.1', contactEmail: 'zzj5635@163.com', contactPhone: null });
    }
    const allowed = action === 'get' ? ['contextToken'] : ['contextToken', 'defaultRequestUnit', 'version', 'clientRequestId'];
    if (contextV2.invalidFields(event, allowed).length) return fail('INVALID_PARAM', requestId, false);

    if (action === 'get') {
      const loaded = await loadContext(event.contextToken);
      if (loaded.error) return fail(loaded.error, requestId, false);
      const row = await getDoc(C.V2_COLLECTIONS.tenantSettings, loaded.verdict.tenantId);
      const code = await publicAgentCode(loaded);
      const displayName = contextV2.tenantDisplayName(row, loaded.verdict.tenantId);
      return ok({
        defaultRequestUnit: row ? row.defaultRequestUnit : null,
        version: row ? Number(row.version) || 1 : 0,
        tenant: { tenantId: loaded.verdict.tenantId },
        contractRevision: '2.1',
        tenantDisplayName: code && String(displayName || '').toUpperCase() === String(code).toUpperCase() ? '' : displayName,
        agentContactText: row && typeof row.agentContactText === 'string' ? row.agentContactText : '',
        agentProfileVersion: loaded.verdict.identity === 'owner' ? contextV2.version(row && row.agentProfileVersion) : null,
        canEditAgentProfile: loaded.verdict.identity === 'owner' && !!row && !row.deleted,
        publicAgentCode: code,
      });
    }

    if (action === 'update') {
      if (!(typeof event.clientRequestId === 'string' && C.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
        return fail(C.CODE.INVALID_PARAM, requestId, false);
      }
      const unit = String(event.defaultRequestUnit || '');
      const expectedVersion = Number(event.version);
      if (C.UNITS.indexOf(unit) === -1) return fail(C.CODE.INVALID_PARAM, requestId, false);
      if (!Number.isInteger(expectedVersion) || expectedVersion < 0) return fail(C.CODE.INVALID_PARAM, requestId, false);
      const loaded = await loadContext(event.contextToken);
      if (loaded.error) return fail(loaded.error, requestId, false);
      if (!canManage(loaded.verdict)) return fail(C.CODE.FORBIDDEN, requestId, false);
      const tenantId = loaded.verdict.tenantId;
      const accountId = loaded.account._id;

      const keyId = 'rk_' + sha256Hex([tenantId, accountId, 'tenantSettings.update', event.clientRequestId].join('|')).slice(0, 40);
      const requestHash = sha256Hex('tenantSettings.update|' + JSON.stringify({ unit: unit, version: expectedVersion }));
      const existing = await getDoc(C.V2_COLLECTIONS.requestKeys, keyId);
      if (existing && Number(existing.expiresAt) > Date.now()) {
        if (existing.requestHash !== requestHash) return fail(C.CODE.IDEMPOTENCY_CONFLICT, requestId, false);
        return ok(existing.resultData);
      }

      const row = await getDoc(C.V2_COLLECTIONS.tenantSettings, tenantId);
      const currentVersion = row ? Number(row.version) || 1 : 0;
      if (currentVersion !== expectedVersion) return fail(C.CODE.VERSION_CONFLICT, requestId, false);
      const next = { defaultRequestUnit: unit, version: expectedVersion + 1, updatedAt: Date.now() };
      if (row) await db.collection(C.V2_COLLECTIONS.tenantSettings).doc(tenantId).update({ data: next });
      else await db.collection(C.V2_COLLECTIONS.tenantSettings).doc(tenantId).set({ data: { tenantId, ...next } });
      const data = { defaultRequestUnit: unit, version: next.version, tenant: { tenantId: tenantId } };
      await db.collection(C.V2_COLLECTIONS.requestKeys).doc(keyId).set({
        data: {
          key: keyId, action: 'tenantSettings.update', accountId: accountId, tenantId: tenantId,
          clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: data,
          createdAt: Date.now(), expiresAt: Date.now() + C.REQUEST_KEY_TTL_MS,
        },
      });
      return ok(data);
    }

    return fail(C.CODE.INVALID_PARAM, requestId, false);
  } catch (err) {
    if (err && ['INVALID_PARAM', 'FORBIDDEN', 'CONTEXT_EXPIRED', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT'].includes(err.code)) return fail(err.code, requestId, false);
    console.error('[tenantSettings] 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return fail(C.CODE.RETRYABLE, requestId, true);
  }
};

exports._test = {
  constants: { units: C.UNITS.slice(), requestKeyTtlMs: C.REQUEST_KEY_TTL_MS },
};
