'use strict';

const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const contextV2 = require('./lib/context-v2');
const policy = require('./lib/migration-policy');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const C = {
  DEFAULT_TENANT: 'leicheng',
  ENABLED_ENV: 'MIGRATION_ADMIN_ENABLED',
  COLLECTIONS: {
    accounts: 'accounts',
    memberships: 'tenant_memberships',
    entitlements: 'owner_entitlements',
    sessions: 'account_sessions',
    users: 'users',
    audit: 'migration_audit',
  },
  ACTIONS: ['list', 'bindLegacy', 'status'],
  MESSAGES: {
    INVALID_PARAM: '迁移请求参数不正确',
    UNAUTHORIZED: '请先登录迁移账号',
    CONTEXT_EXPIRED: '登录已过期，请重新登录',
    FORBIDDEN: '只有当前租户老板可以执行迁移映射',
    MIGRATION_DISABLED: '迁移管理入口已关闭',
    INVALID_LEGACY_ROLE: '旧客户角色无法映射',
    NOT_FOUND: '旧客户或新账号不存在',
    VERSION_CONFLICT: '账号或客户资料已变化，请重新读取',
    ACCOUNT_ALREADY_MAPPED: '新账号已经绑定业务身份',
    LEGACY_ALREADY_MAPPED: '旧客户已经绑定其他账号',
    IDEMPOTENCY_CONFLICT: '同一请求键对应了不同迁移内容',
    RETRYABLE: '迁移服务暂时不可用，请重试',
  },
};

function requestId() {
  return crypto.randomBytes(8).toString('hex');
}

function ok(data, rid) {
  return { code: 0, data: data, requestId: rid };
}

function fail(code, rid, retryable, message) {
  return {
    code: code,
    message: message || C.MESSAGES[code] || C.MESSAGES.RETRYABLE,
    requestId: rid || requestId(),
    retryable: retryable === true,
  };
}

function enabled() {
  // The migration route was abandoned on 2026-11-16. Keep the deployed
  // function fail-closed even if the old environment flag is still present.
  return false;
}

function hash(value) {
  return contextV2.hashToken(contextV2.stable(value));
}

async function getDoc(collection, id) {
  return contextV2.readDoc(db, collection, id);
}

async function getFirst(collection, where) {
  const result = await db.collection(collection).where(where).limit(1).get();
  return result && result.data && result.data[0] || null;
}

async function scan(collection, where) {
  return contextV2.scan(db, collection, where || {});
}

async function loadOwnerContext(token) {
  if (!contextV2.isValidTokenFormat(token)) return { error: 'CONTEXT_EXPIRED' };
  const record = await getFirst(C.COLLECTIONS.sessions, { kind: 'context', tokenHash: contextV2.hashToken(token) });
  if (!record) return { error: 'CONTEXT_EXPIRED' };
  const account = await getDoc(C.COLLECTIONS.accounts, record.accountId);
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await getFirst(C.COLLECTIONS.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record,
    account: account,
    entitlement: entitlement,
    now: Date.now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  if (verdict.identity !== 'owner' || verdict.role !== 'admin') return { error: 'FORBIDDEN' };
  return {
    record: record,
    verdict: verdict,
    account: account,
    owner: { accountId: String(record.accountId), tenantId: String(record.tenantId), role: 'admin' },
  };
}

function visibleAccount(account, ownerTenant, memberships, entitlements) {
  const candidate = policy.accountCandidate(account);
  candidate.mapped = memberships.some(function (row) {
    return String(row.accountId || '') === candidate.accountId && String(row.tenantId || '') === ownerTenant;
  }) || entitlements.some(function (row) {
    return String(row.accountId || '') === candidate.accountId && String(row.tenantId || '') === ownerTenant &&
      row.state === 'active' && row.deleted !== true;
  });
  return candidate;
}

async function listData(owner) {
  const users = await scan(C.COLLECTIONS.users, { tenant_id: owner.tenantId });
  const memberships = await scan(C.COLLECTIONS.memberships, { tenantId: owner.tenantId });
  const entitlements = await scan(C.COLLECTIONS.entitlements, { tenantId: owner.tenantId });
  const accounts = await scan(C.COLLECTIONS.accounts, {});
  const activeAccounts = accounts.filter(function (row) { return row.status === 'active' && row.deleted !== true; });
  const legacy = users.map(policy.legacyCandidate);
  const accountRows = activeAccounts.map(function (row) {
    return visibleAccount(row, owner.tenantId, memberships, entitlements);
  });
  return {
    contractRevision: 'migration-20261108-v1',
    migrationEnabled: true,
    tenantId: owner.tenantId,
    legacy: legacy,
    accounts: accountRows,
    counts: {
      legacyTotal: legacy.length,
      legacyMapped: legacy.filter(function (row) { return row.mapped && !row.deleted; }).length,
      legacyUnmapped: legacy.filter(function (row) { return !row.mapped && !row.deleted; }).length,
      accountsTotal: accountRows.length,
      accountsUnmapped: accountRows.filter(function (row) { return !row.mapped; }).length,
    },
  };
}

async function statusData(owner) {
  const data = await listData(owner);
  return {
    contractRevision: data.contractRevision,
    migrationEnabled: true,
    tenantId: owner.tenantId,
    counts: data.counts,
  };
}

function auditId(accountId, legacyUserId) {
  return 'mig_' + hash(['migration-bind-v1', accountId, legacyUserId]).slice(0, 40);
}

function membershipId(accountId, legacyUserId) {
  return 'mem_' + hash(['migration-member-v1', accountId, legacyUserId]).slice(0, 40);
}

function resultView(plan, user, account, auditIdValue) {
  return {
    auditId: auditIdValue,
    legacyUserId: String(user._id),
    accountId: String(account._id),
    identity: plan.identity,
    role: plan.role,
    tenantId: plan.tenantId,
    mapped: true,
  };
}

async function bindLegacy(event, loaded) {
  const normalized = policy.normalizeBind(event);
  if (!normalized.ok) return fail(normalized.code, requestId(), false);
  const input = normalized.value;
  const requestHash = hash([
    'migration-bind-v1',
    String(input.legacyUserId),
    String(input.newAccountId),
    input.expectedUserVersion,
    input.expectedAccountVersion,
  ]);
  const id = auditId(String(input.newAccountId), String(input.legacyUserId));
  const previousAudit = await getDoc(C.COLLECTIONS.audit, id);
  if (previousAudit) {
    if (previousAudit.requestHash !== requestHash) return fail('IDEMPOTENCY_CONFLICT', requestId(), false);
    if (previousAudit.resultData) return ok(previousAudit.resultData, requestId());
  }
  const user = await getDoc(C.COLLECTIONS.users, input.legacyUserId);
  const account = await getDoc(C.COLLECTIONS.accounts, input.newAccountId);
  if (!user || !account || user.deleted === true || account.status !== 'active' || account.deleted === true) {
    return fail('NOT_FOUND', requestId(), false);
  }
  const plan = policy.rolePlan(user, C.DEFAULT_TENANT);
  if (!plan.ok) return fail(plan.code, requestId(), false);
  if (plan.tenantId !== loaded.owner.tenantId) return fail('FORBIDDEN', requestId(), false);
  const currentUserVersion = contextV2.version(user.version);
  const currentAccountVersion = contextV2.version(account.permissionRevision);
  if (currentUserVersion !== input.expectedUserVersion || currentAccountVersion !== input.expectedAccountVersion) {
    return fail('VERSION_CONFLICT', requestId(), false);
  }
  if (user.accountId && String(user.accountId) !== String(account._id)) {
    return fail('LEGACY_ALREADY_MAPPED', requestId(), false);
  }
  const existingMembership = await getFirst(C.COLLECTIONS.memberships, { accountId: String(account._id) });
  const existingEntitlement = await getFirst(C.COLLECTIONS.entitlements, { accountId: String(account._id) });
  if (existingMembership || existingEntitlement) {
    if (String(user.accountId || '') !== String(account._id)) return fail('ACCOUNT_ALREADY_MAPPED', requestId(), false);
  }

  const now = Date.now();
  const memberDocId = membershipId(String(account._id), String(user._id));

  try {
    const result = await db.runTransaction(async function (tx) {
      const auditRef = tx.collection(C.COLLECTIONS.audit).doc(id);
      const previous = await contextV2.readDoc(tx, C.COLLECTIONS.audit, id);
      if (previous && previous.requestHash !== requestHash) throw contextV2.error('IDEMPOTENCY_CONFLICT');
      if (previous && previous.resultData) return previous.resultData;

      const freshUser = await contextV2.readDoc(tx, C.COLLECTIONS.users, input.legacyUserId);
      const freshAccount = await contextV2.readDoc(tx, C.COLLECTIONS.accounts, input.newAccountId);
      if (!freshUser || !freshAccount || freshUser.deleted === true || freshAccount.status !== 'active' || freshAccount.deleted === true) {
        throw contextV2.error('NOT_FOUND');
      }
      if (contextV2.version(freshUser.version) !== input.expectedUserVersion ||
          contextV2.version(freshAccount.permissionRevision) !== input.expectedAccountVersion) {
        throw contextV2.error('VERSION_CONFLICT');
      }
      if (freshUser.accountId && String(freshUser.accountId) !== String(freshAccount._id)) {
        throw contextV2.error('LEGACY_ALREADY_MAPPED');
      }

      const nextUser = {
        accountId: String(freshAccount._id),
        version: contextV2.version(freshUser.version) + 1,
        migrationMappedAt: now,
        migrationAuditId: id,
        updated_at: freshUser.updated_at || now,
      };
      if (freshUser.legacy_accountId === undefined && freshUser.accountId &&
          String(freshUser.accountId) !== String(freshAccount._id)) {
        nextUser.legacy_accountId = String(freshUser.accountId);
      }
      await tx.collection(C.COLLECTIONS.users).doc(input.legacyUserId).update({ data: nextUser });
      await tx.collection(C.COLLECTIONS.accounts).doc(String(freshAccount._id)).update({
        data: { permissionRevision: contextV2.version(freshAccount.permissionRevision) + 1 },
      });

      if (plan.identity === 'owner') {
        const entitlementId = 'ent_' + String(freshAccount._id);
        const entitlement = {
          accountId: String(freshAccount._id),
          tenantId: plan.tenantId,
          state: 'active',
          version: 1,
          createdAt: now,
          updatedAt: now,
          migrationAuditId: id,
        };
        await tx.collection(C.COLLECTIONS.entitlements).doc(entitlementId).set({ data: entitlement });
      } else {
        const membership = {
          memberId: memberDocId,
          accountId: String(freshAccount._id),
          tenantId: plan.tenantId,
          role: plan.role,
          customerId: String(freshUser._id),
          isActive: true,
          deleted: false,
          version: 1,
          createdAt: now,
          updatedAt: now,
          migrationAuditId: id,
        };
        await tx.collection(C.COLLECTIONS.memberships).doc(memberDocId).set({ data: membership });
      }

      const view = resultView(plan, freshUser, freshAccount, id);
      await auditRef.set({
        data: {
          migrationId: id,
          action: 'bindLegacy',
          tenantId: plan.tenantId,
          actorAccountId: loaded.owner.accountId,
          legacyUserId: String(freshUser._id),
          newAccountId: String(freshAccount._id),
          identity: plan.identity,
          role: plan.role,
          requestHash: requestHash,
          clientRequestId: input.clientRequestId,
          legacyOpenIdPreserved: true,
          businessFieldsChanged: 0,
          createdAt: now,
          resultData: view,
        },
      });
      return view;
    });
    return ok(result, requestId());
  } catch (err) {
    const code = err && C.MESSAGES[err.code] ? err.code : 'RETRYABLE';
    return fail(code, requestId(), code === 'RETRYABLE');
  }
}

exports.main = async function (event) {
  const rid = requestId();
  if (!enabled()) return fail('MIGRATION_DISABLED', rid, false);
  if (!event || typeof event !== 'object' || Array.isArray(event) || event.schemaVersion !== 2) {
    return fail('INVALID_PARAM', rid, false);
  }
  const action = String(event.action || '');
  if (C.ACTIONS.indexOf(action) === -1) return fail('INVALID_PARAM', rid, false);
  if (action !== 'bindLegacy') {
    const allowed = ['schemaVersion', 'action', 'contextToken', 'userInfo', 'tcbContext'];
    if (Object.keys(event).some(function (key) { return allowed.indexOf(key) === -1; })) {
      return fail('INVALID_PARAM', rid, false);
    }
  }
  try {
    const loaded = await loadOwnerContext(event.contextToken);
    if (loaded.error === 'CONTEXT_EXPIRED') return fail('CONTEXT_EXPIRED', rid, false);
    if (loaded.error === 'FORBIDDEN') return fail('FORBIDDEN', rid, false);
    if (loaded.error) return fail(loaded.error, rid, false);
    if (action === 'list') return ok(await listData(loaded.owner), rid);
    if (action === 'status') return ok(await statusData(loaded.owner), rid);
    if (action === 'bindLegacy') return await bindLegacy(event, loaded);
    return fail('INVALID_PARAM', rid, false);
  } catch (err) {
    console.error('[migrationAdmin] failed', { code: 'RETRYABLE', requestId: rid });
    return fail('RETRYABLE', rid, true);
  }
};

exports._test = {
  constants: C,
  policy: policy,
};
