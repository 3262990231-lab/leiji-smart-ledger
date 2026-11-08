'use strict';
const crypto = require('crypto');
function hash(value) { return crypto.createHash('sha256').update(String(value || '')).digest('hex'); }
function reject(code) { const error = new Error(code); error.syncCode = code; throw error; }
async function read(db, collection, id) {
  try {
    const result = await db.collection(collection).doc(id).get();
    return result && result.data || null;
  } catch (error) {
    // The offline SDK throws this exact missing-document sentinel. Other failures fail closed.
    if (error.errCode === -1 && error.message === 'document does not exist') return null;
    throw error;
  }
}

module.exports = function createHandler(db, getOpenid, pins) {
  function validUser(user, openid) {
    return user && user._openid === openid && user.role === 'admin' &&
      user.is_active === true && user.deleted !== true &&
      typeof user.accountId === 'string' && !!user.accountId &&
      typeof user.tenant_id === 'string' && !!user.tenant_id &&
      hash(user._id) === pins.user && hash(user.accountId) === pins.account && hash(user.tenant_id) === pins.tenant;
  }
  function owned(row, user, id) {
    return row && row._id === id && row.accountId === user.accountId && row.tenantId === user.tenant_id &&
      row.mappingBatchId === pins.batch && row.legacyUserHash === pins.user &&
      row.source === 'authorized_legacy_admin_sync' && row.deleted !== true;
  }
  return async function main(event) {
    let stage = 'VALIDATE';
    try {
      if (!event || event.action !== 'syncLegacyOwner' ||
          ['dryRun', 'execute', 'rollback'].indexOf(event.mode) === -1 ||
          // Observed WeChat transport fields; never use either to authenticate or select a target.
          Object.keys(event).some(function (key) { return ['action', 'mode', 'userInfo', 'tcbContext'].indexOf(key) === -1; })) reject('INVALID_PARAM');
      const openid = getOpenid();
      if (!openid) reject('UNAUTHORIZED');
      if (event.mode !== 'rollback' && Date.now() >= pins.executeBefore) reject('WINDOW_CLOSED');
      stage = 'READ_LEGACY_USER';
      const candidates = (await db.collection('users').where({ _openid: openid }).limit(2).get()).data || [];
      if (candidates.length !== 1 || !validUser(candidates[0], openid)) reject('CANDIDATE_MISMATCH');
      const user = candidates[0];
      const id = 'ent_' + user.accountId;
      const credentialId = 'cred_wechat_' + hash(openid).slice(0, 32);
      // This one-off starts from zero entitlements. Any unrelated record fails closed.
      stage = 'CHECK_ENTITLEMENTS';
      const existing = (await db.collection('owner_entitlements').limit(2).get()).data || [];
      if (existing.some(function (row) { return !owned(row, user, id); })) reject('ENTITLEMENT_CONFLICT');

      stage = 'START_TRANSACTION';
      const result = await db.runTransaction(async function (tx) {
        stage = 'RECHECK_LEGACY_USER';
        const current = await read(tx, 'users', user._id);
        if (!validUser(current, openid)) reject('CANDIDATE_MISMATCH');
        stage = 'RECHECK_ACCOUNT';
        const account = await read(tx, 'accounts', current.accountId);
        stage = 'RECHECK_CREDENTIAL';
        const credential = await read(tx, 'account_credentials', credentialId);
        if (!account || account.status !== 'active' || account.deleted === true ||
            (account.accountId && account.accountId !== current.accountId)) reject('ACCOUNT_MISMATCH');
        if (!credential || credential.kind !== 'wechat' || credential.accountId !== current.accountId ||
            credential.wechatOpenId !== openid || credential.deleted === true) reject('CREDENTIAL_MISMATCH');
        stage = 'RECHECK_ENTITLEMENT';
        const previous = await read(tx, 'owner_entitlements', id);
        if (previous && !owned(previous, current, id)) reject('ENTITLEMENT_CONFLICT');
        if (previous && ['active', 'inactive'].indexOf(previous.state) === -1) reject('ENTITLEMENT_CONFLICT');
        const summary = { candidateCount: 1, conflictCount: 0, created: 0, updated: 0, writeOperations: 0 };
        if (event.mode === 'rollback') {
          if (!previous) reject('NOT_SYNCED');
          if (previous.state === 'inactive') return Object.assign(summary, { status: 'ALREADY_INACTIVE' });
          stage = 'ROLLBACK_ENTITLEMENT';
          await tx.collection('owner_entitlements').doc(id).update({ data: {
            state: 'inactive', rolledBackAt: db.serverDate(),
          } });
          return Object.assign(summary, { status: 'ROLLED_BACK', updated: 1, writeOperations: 1 });
        }
        // A rollback is terminal; a repeated execute cannot silently reactivate the grant.
        if (previous && previous.state !== 'active') reject('ALREADY_ROLLED_BACK');
        if (previous) return Object.assign(summary, { status: 'ALREADY_SYNCED', plannedCreates: 0 });
        if (event.mode === 'dryRun') return Object.assign(summary, { status: 'READY', plannedCreates: 1 });
        stage = 'CREATE_ENTITLEMENT';
        await tx.collection('owner_entitlements').doc(id).set({ data: {
          accountId: current.accountId, tenantId: current.tenant_id, state: 'active',
          source: 'authorized_legacy_admin_sync', mappingBatchId: pins.batch,
          legacyUserHash: pins.user, createdAt: db.serverDate(),
        } });
        return Object.assign(summary, { status: 'SYNCED', created: 1, writeOperations: 1 });
      });
      return { ok: true, data: result };
    } catch (error) {
      // Do not expose SDK errors, records, identifiers, tokens or credentials.
      const sdkCode = error.errCode === undefined ? error.code : error.errCode;
      return { ok: false, code: error.syncCode || 'INTERNAL', stage: stage,
        sdkCode: typeof sdkCode === 'number' || /^[A-Z_.]{1,64}$/.test(String(sdkCode || '')) ? sdkCode : null,
        message: '定向同步未执行或未确认，请核对诊断码' };
    }
  };
};
