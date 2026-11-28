'use strict';

const READ_ACTIONS = Object.freeze({
  activationService: ['status'],
  agentCode: ['referralCode', 'planStatus', 'resolve', 'status', 'image', 'pendingChanges'],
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

function guard() {
  // The one-off migration route was abandoned on 2026-11-16 in favour of a
  // clean account reset and fresh registration.
  return null;
}

module.exports = { guard: guard, READ_ACTIONS: READ_ACTIONS };
