'use strict';

const crypto = require('crypto');

const READ_ACTIONS = Object.freeze({
  activationService: ['status'],
  agentCode: ['referralCode', 'resolve', 'status', 'image', 'pendingChanges'],
  coupon: ['issueStatus', 'listMine', 'detail'],
  ledgerBook: ['list'],
  ledgerExport: ['status'],
  ledgerList: ['list', 'overview', 'annualOverview', 'detail', 'getAmendment'],
  login: ['resolveInvite', 'listStores'],
  oilRecord: ['list'],
  oilRequest: ['listMine', 'list', 'stats', 'detailV2'],
  shiftList: ['mine', 'all'],
  staffNote: ['list', 'detail'],
  tenantSettings: ['publicInfo', 'get'],
  userList: [
    'customersV2',
    'employeesV2',
    'customerDetailV2',
    'assignmentStatus',
    'recordDetailV2',
    'employeeDetailV2',
    'summary',
    'list',
    'pendingRecords',
    'detail',
  ],
});

function requestId() {
  return crypto.randomBytes(8).toString('hex');
}

function guard(functionName, event) {
  if (process.env.MIGRATION_READ_ONLY !== '1') return null;
  const action = String(event && event.action || '');
  const allowed = READ_ACTIONS[functionName] || [];
  if (allowed.indexOf(action) !== -1) return null;
  if (functionName === 'activationService' && action === 'redeemActivation' &&
      process.env.MIGRATION_BOOTSTRAP_ENABLED === '1') return null;
  return {
    ok: false,
    code: 'MIGRATION_READ_ONLY',
    message: '迁移核账中，真实业务写入暂未开放',
    requestId: requestId(),
    retryable: false,
  };
}

module.exports = { guard: guard, READ_ACTIONS: READ_ACTIONS };
