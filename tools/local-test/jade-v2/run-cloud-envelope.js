'use strict';
// Run existing positive/security suites with the event envelope observed in real WeChat.
// Transport objects deliberately claim the wrong actor/tenant; business code must ignore them.
const path = require('path');
const Module = require('module');
const suite = process.argv[2];
if (!['books', 'statistics', 'customers', 'confirmation', 'coupon-reservation'].includes(suite)) {
  throw new Error('Expected books/statistics/customers/confirmation/coupon-reservation');
}
const originalLoad = Module._load;
const wrapped = new WeakSet();
const targets = ['ledgerBook', 'ledgerList', 'ledgerExport', 'statistics', 'userList', 'coupon', 'oilRequest', 'oilRecord', 'staffNote']
  .map(n => path.resolve(__dirname, '../../../cloudfunctions', n, 'index.js'));
Module._load = function (request, parent, main) {
  const filename = Module._resolveFilename(request, parent, main);
  const result = originalLoad.apply(this, arguments);
  if (targets.includes(filename) && result && typeof result.main === 'function' && !wrapped.has(result)) {
    const actual = result.main;
    result.main = function (event, context) {
      return actual(Object.assign({}, event, {
        userInfo: { openId: 'untrusted-transport-actor', role: 'admin' },
        tcbContext: { tenantId: 'untrusted-transport-tenant', platform_admin: true },
      }), context);
    };
    wrapped.add(result);
  }
  return result;
};
console.log('WECHAT_ENVELOPE MOCK_ONLY suite=' + suite + ' inject=userInfo,tcbContext');
require('./run-' + suite + '.js');
