'use strict';

const crypto = require('crypto');

const COLLECTION = 'customer_debt_states';

function requiredString(value, label) {
  const text = value === undefined || value === null ? '' : String(value);
  if (!text) throw new Error(label + '_REQUIRED');
  return text;
}

function debtStateId(tenantId, userOpenid) {
  const digest = crypto.createHash('sha256')
    .update(requiredString(tenantId, 'TENANT_ID'))
    .update('\0')
    .update(requiredString(userOpenid, 'USER_OPENID'))
    .digest('hex');
  return 'debtstate_' + digest.slice(0, 40);
}

function isMissingDocument(error) {
  return !!error && (
    /document.*(not exist|not found)/i.test(String(error.message || '')) ||
    error.errCode === -1 ||
    error.code === 'DATABASE_DOCUMENT_NOT_EXIST'
  );
}

function normalizedRevision(row) {
  const value = row && Number(row.revision);
  return Number.isSafeInteger(value) && value >= 1 ? value : 0;
}

async function getState(handle, tenantId, userOpenid) {
  const id = debtStateId(tenantId, userOpenid);
  let got = null;
  try {
    got = await handle.collection(COLLECTION).doc(id).get();
  } catch (error) {
    if (isMissingDocument(error)) return { id, row: null };
    throw error;
  }
  return { id, row: got && got.data || null };
}

async function readDebtState(handle, tenantId, userOpenid) {
  const state = await getState(handle, tenantId, userOpenid);
  return { revision: normalizedRevision(state.row) };
}

async function touchDebtState(transaction, tenantId, userOpenid, nowMs, action) {
  const state = await getState(transaction, tenantId, userOpenid);
  const revision = normalizedRevision(state.row) + 1;
  const timestamp = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const lastAction = String(action || 'internal').replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 80);
  await transaction.collection(COLLECTION).doc(state.id).set({
    data: {
      tenantId: String(tenantId),
      userOpenid: String(userOpenid),
      revision: revision,
      updatedAt: timestamp,
      lastAction: lastAction,
    },
  });
  return { revision: revision };
}

module.exports = {
  COLLECTION,
  debtStateId,
  readDebtState,
  touchDebtState,
};
