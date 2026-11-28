'use strict';

const assert = require('assert');
const gate = require('../../cloudfunctions/activationService/lib/migration-gate');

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

const previousReadOnly = process.env.MIGRATION_READ_ONLY;
const previousBootstrap = process.env.MIGRATION_BOOTSTRAP_ENABLED;

try {
  test('fresh-registration runtime allows normal reads and writes', function () {
    delete process.env.MIGRATION_READ_ONLY;
    delete process.env.MIGRATION_BOOTSTRAP_ENABLED;
    assert.strictEqual(gate.guard('oilRecord', { action: 'add' }), null);
    assert.strictEqual(gate.guard('activationService', { action: 'bootstrapOwner' }), null);
  });

  test('legacy migration environment cannot block the fresh runtime', function () {
    process.env.MIGRATION_READ_ONLY = '1';
    process.env.MIGRATION_BOOTSTRAP_ENABLED = '0';
    assert.strictEqual(gate.guard('oilRecord', { action: 'list' }), null);
    assert.strictEqual(gate.guard('userList', { action: 'customersV2' }), null);
    assert.strictEqual(gate.guard('ledgerList', { action: 'detail' }), null);
    ['add', 'createV2', 'confirmRecordV2', 'confirmManual', 'create', 'updateStatus'].forEach(function (action) {
      const result = gate.guard(
        action === 'createV2' || action === 'updateStatus' ? 'oilRequest' :
          action === 'confirmRecordV2' ? 'userList' :
            action === 'confirmManual' ? 'ledgerList' : 'oilRecord',
        { action: action }
      );
      assert.strictEqual(result, null);
    });
    process.env.MIGRATION_BOOTSTRAP_ENABLED = '1';
    assert.strictEqual(gate.guard('activationService', { action: 'bootstrapOwner' }), null);
    assert.strictEqual(gate.guard('activationService', { action: 'redeemActivation' }), null);
  });
} finally {
  if (previousReadOnly === undefined) delete process.env.MIGRATION_READ_ONLY;
  else process.env.MIGRATION_READ_ONLY = previousReadOnly;
  if (previousBootstrap === undefined) delete process.env.MIGRATION_BOOTSTRAP_ENABLED;
  else process.env.MIGRATION_BOOTSTRAP_ENABLED = previousBootstrap;
}

console.log(`PASS=${pass} FAIL=${fail}`);
