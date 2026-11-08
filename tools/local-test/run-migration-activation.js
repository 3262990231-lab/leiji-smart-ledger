'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const redeem = require('../../cloudfunctions/activationService/lib/redeem');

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

test('existing-tenant bootstrap is disabled unless explicitly enabled', function () {
  assert.strictEqual(redeem.existingTenantBootstrap({
    bootstrapKind: 'existingTenantOwner',
    tenantId: 'leicheng',
  }, false), null);
});

test('existing-tenant bootstrap returns only the prebound tenant', function () {
  assert.strictEqual(redeem.existingTenantBootstrap({
    bootstrapKind: 'existingTenantOwner',
    tenantId: 'leicheng',
  }, true), 'leicheng');
  assert.strictEqual(redeem.existingTenantBootstrap({
    bootstrapKind: 'normal',
    tenantId: 'leicheng',
  }, true), null);
  assert.strictEqual(redeem.existingTenantBootstrap({
    bootstrapKind: 'existingTenantOwner',
    tenantId: '',
  }, true), null);
});

test('activation service does not create tenant/agent rows in bootstrap branch', function () {
  const source = fs.readFileSync(path.resolve(__dirname, '../../cloudfunctions/activationService/index.js'), 'utf8');
  assert(source.includes('if (!bootstrapTenantId) {'));
  assert(source.includes('const bootstrapTenantId = redeem.existingTenantBootstrap'));
});

console.log(`PASS=${pass} FAIL=${fail}`);
