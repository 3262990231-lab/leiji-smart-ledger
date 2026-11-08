'use strict';
const cloud = require('wx-server-sdk');
const createHandler = require('./lib/owner-sync');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// X02 §22: only the user-approved candidate; these cannot be supplied by a caller.
const pins = Object.freeze({
  user: 'c77252e2b6dee038106a9cf0e2c2327ac7761880108aa44ecadb383dde70af19',
  account: '0c98dbdf50649e8b8de34e7cb4f621659ef642b65f00435fddc9ab57b4799983',
  tenant: 'c6513c732d224c0b9d2b18242d64e6430c1ec0464ed6e7fc79cd1ef9d1e06b23',
  batch: 'X02-owner-sync-20261012',
  executeBefore: Date.parse('2026-10-13T02:00:00Z'),
});
// SDK 2.6.3 normally throws for the not-yet-created entitlement. A missing doc is
// an expected first-run state; transport/permission failures must still throw.
exports.main = createHandler(cloud.database({ throwOnNotFound: false }), function () {
  return (cloud.getWXContext() || {}).OPENID || '';
}, pins);
