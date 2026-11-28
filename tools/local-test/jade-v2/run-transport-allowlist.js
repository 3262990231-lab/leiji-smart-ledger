'use strict';

const assert = require('assert');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '../../..');
const MOCK = path.join(ROOT, 'tools', 'local-test', 'mock-cloud.js');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'wx-server-sdk') return MOCK;
  return originalResolve.call(this, request, parent, isMain, options);
};
const suites = [
  ['coupon', 'cloudfunctions/coupon/index.js'],
  ['oilRequest', 'cloudfunctions/oilRequest/index.js'],
  ['oilRecord', 'cloudfunctions/oilRecord/index.js'],
  ['staffNote', 'cloudfunctions/staffNote/index.js'],
  ['ledgerExport', 'cloudfunctions/ledgerExport/index.js'],
];

for (const [name, rel] of suites) {
  const mod = require(path.join(ROOT, rel));
  assert(mod._test && typeof mod._test.extraParams === 'function', name + ' missing test seam');
  const extra = mod._test.extraParams({
    action: 'listMine',
    schemaVersion: 2,
    contextToken: 'context-token',
    requestUnit: 'yuan',
    userInfo: { openId: 'untrusted', role: 'admin' },
    tcbContext: { tenantId: 'untrusted' },
    role: 'admin',
    unknownField: true,
  }, ['requestUnit']);
  assert.deepStrictEqual(extra.sort(), ['role', 'unknownField'].sort(),
    name + ' must ignore only WeChat transport fields and still reject client identity/unknown fields');
  console.log('PASS ' + name + ' transport allowlist');
}

console.log('PASS=5 FAIL=0 TRANSPORT_ALLOWLIST_MOCK_ONLY');
