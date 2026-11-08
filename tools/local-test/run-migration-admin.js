'use strict';

const assert = require('assert');
const policy = require('../../cloudfunctions/migrationAdmin/lib/migration-policy');

let pass = 0;
let fail = 0;
function test(name, fn) {
  try {
    fn();
    pass += 1;
    console.log('PASS ' + name);
  } catch (error) {
    fail += 1;
    console.error('FAIL ' + name + ': ' + error.message);
    process.exitCode = 1;
  }
}

const base = {
  schemaVersion: 2,
  action: 'bindLegacy',
  contextToken: 'A'.repeat(43),
  legacyUserId: 'legacy-user-1',
  newAccountId: 'acct_0123456789abcdef0123456789abcdef',
  expectedUserVersion: 1,
  expectedAccountVersion: 2,
  clientRequestId: 'migration-request-0001',
};

test('accepts exact bind payload', function () {
  const result = policy.normalizeBind(base);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.value.legacyUserId, base.legacyUserId);
});

test('accepts transport-injected userInfo and tcbContext', function () {
  assert.strictEqual(policy.normalizeBind({ ...base, userInfo: {}, tcbContext: {} }).ok, true);
});

test('rejects client identity or role injection', function () {
  assert.strictEqual(policy.normalizeBind({ ...base, role: 'admin' }).ok, false);
  assert.strictEqual(policy.normalizeBind({ ...base, tenantId: 'other' }).ok, false);
  assert.strictEqual(policy.normalizeBind({ ...base, accountId: 'forged' }).ok, false);
});

test('rejects stale or malformed versions', function () {
  assert.strictEqual(policy.normalizeBind({ ...base, expectedUserVersion: 0 }).ok, false);
  assert.strictEqual(policy.normalizeBind({ ...base, expectedAccountVersion: '2' }).ok, false);
});

test('maps legacy admin to owner without trusting the client', function () {
  const plan = policy.rolePlan({ _id: 'legacy-owner', tenant_id: 'leicheng', role: 'admin' }, 'leicheng');
  assert.deepStrictEqual(plan, {
    ok: true,
    tenantId: 'leicheng',
    identity: 'owner',
    role: 'admin',
    memberId: null,
  });
});

test('maps staff and customers to user identity with derived role', function () {
  const staff = policy.rolePlan({ _id: 'legacy-staff', tenant_id: 'leicheng', role: 'staff' }, 'leicheng');
  const customer = policy.rolePlan({ _id: 'legacy-customer', tenant_id: 'leicheng', role: 'user' }, 'leicheng');
  assert.strictEqual(staff.identity, 'user');
  assert.strictEqual(staff.role, 'staff');
  assert.strictEqual(customer.role, 'user');
});

test('rejects unknown role and missing tenant', function () {
  assert.strictEqual(policy.rolePlan({ _id: 'x', tenant_id: 'leicheng', role: 'superuser' }, 'leicheng').ok, false);
  assert.strictEqual(policy.rolePlan({ _id: 'x', role: 'user' }, '').ok, false);
});

test('masks phones and never returns the original value', function () {
  assert.strictEqual(policy.maskPhone('13800138000'), '138****8000');
  const row = policy.legacyCandidate({ _id: 'u', nick_name: '客户', phone: '13800138000', role: 'user', tenant_id: 'leicheng' });
  assert.strictEqual(row.phoneMasked, '138****8000');
  assert.strictEqual(Object.prototype.hasOwnProperty.call(row, 'phone'), false);
});

console.log(`PASS=${pass} FAIL=${fail}`);
