'use strict';

const assert = require('assert');
const gate = require('../../cloudfunctions/migrationAdmin/lib/migration-gate');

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
  delete process.env.MIGRATION_READ_ONLY;
  delete process.env.MIGRATION_BOOTSTRAP_ENABLED;
  test('disabled gate allows normal runtime', function () {
    assert.strictEqual(gate.guard('oilRecord', { action: 'add' }), null);
  });

  process.env.MIGRATION_READ_ONLY = '1';
  test('read-only gate allows explicit reads', function () {
    assert.strictEqual(gate.guard('oilRecord', { action: 'list' }), null);
    assert.strictEqual(gate.guard('userList', { action: 'customersV2' }), null);
    assert.strictEqual(gate.guard('ledgerList', { action: 'detail' }), null);
  });

  test('read-only gate blocks business writes', function () {
    ['add', 'createV2', 'confirmRecordV2', 'confirmManual', 'create', 'updateStatus'].forEach(function (action) {
      const result = gate.guard(
        action === 'createV2' || action === 'updateStatus' ? 'oilRequest' :
          action === 'confirmRecordV2' ? 'userList' :
            action === 'confirmManual' ? 'ledgerList' : 'oilRecord',
        { action: action }
      );
      assert.strictEqual(result && result.code, 'MIGRATION_READ_ONLY');
      assert.strictEqual(result.retryable, false);
    });
  });

  test('bootstrap redemption stays blocked unless explicitly enabled', function () {
    assert.strictEqual(gate.guard('activationService', { action: 'redeemActivation' }).code, 'MIGRATION_READ_ONLY');
    process.env.MIGRATION_BOOTSTRAP_ENABLED = '1';
    assert.strictEqual(gate.guard('activationService', { action: 'redeemActivation' }), null);
  });
} finally {
  if (previousReadOnly === undefined) delete process.env.MIGRATION_READ_ONLY;
  else process.env.MIGRATION_READ_ONLY = previousReadOnly;
  if (previousBootstrap === undefined) delete process.env.MIGRATION_BOOTSTRAP_ENABLED;
  else process.env.MIGRATION_BOOTSTRAP_ENABLED = previousBootstrap;
}

console.log(`PASS=${pass} FAIL=${fail}`);
