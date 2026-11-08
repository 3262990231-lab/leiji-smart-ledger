'use strict';
// X02: synthetic fixtures + transactional in-memory substitute, never real cloud writes.
const assert = require('assert');
const crypto = require('crypto');
const path = require('path');
const Module = require('module');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, main, options) {
  return request === 'wx-server-sdk' ? path.resolve(__dirname, '../mock-cloud.js') :
    originalResolve.call(this, request, parent, main, options);
};
const cloud = require('../mock-cloud');
const originalCloudGetWXContext = cloud.getWXContext;
const originalGetWXContext = cloud.getWXContext.bind(cloud);
cloud.getWXContext = () => ({
  ...originalGetWXContext(),
  APPID: 'wx-b03-synthetic-app',
  ENV: 'b03-synthetic-env',
});
const mock = cloud.__mock;
const db = cloud.database();
const create = require('../../../cloudfunctions/legacyOwnerSync/lib/owner-sync');
const production = require('../../../cloudfunctions/legacyOwnerSync');
const auth = require('../../../cloudfunctions/authAccount');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const openid = 'synthetic-owner-openid';
const user = { _id: 'synthetic-user', _openid: openid, accountId: 'synthetic-account', tenant_id: 'synthetic-tenant', role: 'admin', is_active: true };
const credentialId = 'cred_wechat_' + hash(openid).slice(0, 32);
const pins = { user: hash(user._id), account: hash(user.accountId), tenant: hash(user.tenant_id), batch: 'synthetic-X02', executeBefore: Date.now() + 3600000 };
const credential = { _id: credentialId, accountId: user.accountId, kind: 'wechat', wechatOpenId: openid };
const originalTransactionMethod = db.runTransaction;
const originalTransaction = db.runTransaction.bind(db);
let caller = openid;
const call = create(db, () => caller, pins);
const event = mode => ({ action: 'syncLegacyOwner', mode: mode || 'execute' });
function seed(extra) {
  caller = openid;
  db.runTransaction = originalTransaction;
  mock.reset(Object.assign({ users: [user], accounts: [{ _id: user.accountId, accountId: user.accountId, status: 'active', authVersion: 1 }],
    account_credentials: [credential], owner_entitlements: [], tenant_memberships: [], account_sessions: [],
    ledger_entries: [{ _id: 'unrelated-ledger', amount: 123 }], requests: [{ _id: 'unrelated-order', state: 'pending' }],
  }, extra || {}));
  mock.setOpenid(openid);
}
const allNames = ['users', 'accounts', 'account_credentials', 'owner_entitlements', 'tenant_memberships', 'ledger_entries', 'requests'];
const snapshot = () => JSON.stringify(allNames.map(name => [name, mock.snapshot(name)]));
async function denied(code, input) {
  const before = snapshot();
  const r = await call(input || event());
  assert.strictEqual(r.ok, false); assert.strictEqual(r.code, code); assert.strictEqual(snapshot(), before);
}
const results = [];
async function test(name, fn) {
  seed();
  try { await fn(); results.push({ name, pass: true }); }
  catch (e) { results.push({ name, pass: false, error: String(e.message) }); }
}

// AF-B03: local observer only. Forward every call; never suppress writes or errors.
function observeWrites() {
  const names = ['users', 'accounts', 'account_credentials', 'owner_entitlements', 'tenant_memberships',
    'account_sessions', 'account_device_grants', 'request_keys', 'auth_throttle', 'auth_challenges', 'ledger_entries', 'requests'];
  const saved = { collection: db.collection, runTransaction: db.runTransaction, createCollection: db.createCollection };
  let attempts = [], before = new Map();
  const touch = name => { if (!before.has(name)) before.set(name, JSON.stringify(mock.snapshot(name))); };
  const mutation = (collection, method, transaction) => { touch(collection); attempts.push({ collection, method, transaction }); };
  const writeMethods = new Set(['add', 'update', 'set', 'remove', 'delete']);
  const chains = new Set(['where', 'orderBy', 'skip', 'limit']);
  function wrap(target, collection, transaction, isDoc = false) {
    return new Proxy(target, { get(object, key) {
      const value = Reflect.get(object, key, object);
      if (typeof value !== 'function') return value;
      if (writeMethods.has(key)) return function (...args) {
        mutation(collection, (isDoc ? 'doc.' : 'collection.') + key, transaction);
        return Reflect.apply(value, object, args);
      };
      if (!isDoc && (key === 'doc' || chains.has(key))) return function (...args) {
        return wrap(Reflect.apply(value, object, args), collection, transaction, key === 'doc');
      };
      return value.bind(object);
    } });
  }
  db.collection = function (name, ...args) {
    touch(name); return wrap(Reflect.apply(saved.collection, this, [name, ...args]), name, false);
  };
  db.runTransaction = function (callback, ...args) {
    return Reflect.apply(saved.runTransaction, this, [function (tx, ...extra) {
      const observed = new Proxy(tx, { get(object, key) {
        const value = Reflect.get(object, key, object);
        if (key === 'collection') return function (name, ...rest) {
          touch(name); return wrap(Reflect.apply(value, object, [name, ...rest]), name, true);
        };
        if (key === 'createCollection' && typeof value === 'function') return function (name, ...rest) {
          mutation(name, 'createCollection', true); return Reflect.apply(value, object, [name, ...rest]);
        };
        return typeof value === 'function' ? value.bind(object) : value;
      } });
      return Reflect.apply(callback, this, [observed, ...extra]);
    }, ...args]);
  };
  if (typeof saved.createCollection === 'function') db.createCollection = function (name, ...args) {
    mutation(name, 'createCollection', false); return Reflect.apply(saved.createCollection, this, [name, ...args]);
  };
  return {
    begin() { attempts = []; before = new Map(); names.forEach(touch); },
    finish() {
      const collections = [...before].sort(([a], [b]) => a.localeCompare(b)).map(([name, prior]) => {
        const after = JSON.stringify(mock.snapshot(name));
        return { name, beforeSha256: hash(prior), afterSha256: hash(after), unchanged: prior === after };
      });
      return { attempts: attempts.length, mutations: attempts.slice(), collections,
        beforeSha256: hash(JSON.stringify(collections.map(c => [c.name, c.beforeSha256]))),
        afterSha256: hash(JSON.stringify(collections.map(c => [c.name, c.afterSha256]))),
        unchanged: collections.every(c => c.unchanged) };
    },
    restore() { Object.assign(db, saved); },
  };
}

async function supplementalChecks() {
  const fixtureGetWXContext = cloud.getWXContext;
  const observer = observeWrites(), checks = [], selftests = [];
  const wx = { OPENID: openid, APPID: 'wx-b03-synthetic-app', ENV: 'b03-synthetic-env' };
  const config = { appId: wx.APPID, environmentId: wx.ENV, termsVersion: 'b03-synthetic-terms-1',
    termsText: 'Synthetic local terms', privacyVersion: 'b03-synthetic-privacy-1', privacyText: 'Synthetic local privacy' };
  const consent = { termsVersion: config.termsVersion, privacyVersion: config.privacyVersion };
  let sequence = 0;
  const invoke = (action, fields = {}) => auth.main({ schemaVersion: 2, action, ...fields });
  const requestId = () => 'synthetic-b03-request-' + (++sequence);
  function reset(r4 = true) {
    const account = { _id: user.accountId, accountId: user.accountId, status: 'active', authVersion: 1, securityVersion: 1, bindingVersion: 1,
      lastIdentity: 'owner', ...(r4 ? { onboardingRevision: 1, personalProfileVersion: 1, personalProfile: { displayName: 'Synthetic', contactPhone: '' },
        onboarding: { version: 1, selectedIdentity: 'owner', user: { profileCompletedAt: null, serviceDraft: { shopName: '', shopAddress: '', contactPhone: '' } },
          owner: { profileCompletedAt: 1, agentDraft: { tenantDisplayName: 'Synthetic tenant' } } } } : {}) };
    mock.reset({ users: [user], accounts: [account], account_credentials: [credential],
      owner_entitlements: [{ _id: 'ent_' + user.accountId, accountId: user.accountId, tenantId: user.tenant_id, state: 'active', version: 1 }],
      tenant_memberships: [], account_sessions: [], account_device_grants: [], request_keys: [], auth_throttle: [], auth_challenges: [],
      ledger_entries: [{ _id: 'unrelated-ledger', amount: 123 }], requests: [{ _id: 'unrelated-order', state: 'pending' }] });
    mock.setOpenid(openid); cloud.getWXContext = fixtureGetWXContext; auth._test.setEntryConfig({ ...config });
  }
  function realSession(response, r4 = false) {
    assert.strictEqual(response.code, 0);
    assert(response.data && typeof response.data.sessionToken === 'string', 'REAL_SESSION_TOKEN_MISSING');
    const sessions = mock.snapshot('account_sessions').filter(row => row.kind === 'session');
    assert(sessions.some(row => row.tokenHash === hash(response.data.sessionToken) && (!r4 || row.contractRevision === '2.1-r4')), 'REAL_SESSION_NOT_PERSISTED');
  }
  async function record(list, details, fn) {
    const row = { ...details, pass: false };
    try { await fn(row); row.pass = true; }
    catch (e) { row.error = e.code === 'ERR_ASSERTION' ? 'ASSERTION_FAILED' : e.name || 'ERROR'; }
    list.push(row);
    console.log('B03_' + (list === selftests ? 'OBSERVER' : 'SUPPLEMENT') + '_RESULT ' + JSON.stringify(row));
  }
  async function selftest(name, operation, verify) {
    await record(selftests, { name, entry: 'current mock SDK', stimulus: name }, async row => {
      mock.reset({ __b03_observer: [{ _id: 'probe', value: 1 }] });
      observer.begin(); const result = await operation(); row.observation = observer.finish();
      assert.strictEqual(row.observation.attempts, 1); await verify(result, row.observation);
    });
  }
  async function refusal(name, stimulus, entry, expectedCode, source, cfg = config, prepare = false) {
    await record(checks, { name, stimulus, entry, expectedCode }, async row => {
      reset(entry !== 'wechatLogin');
      auth._test.setEntryConfig({ ...cfg });
      let sessionToken;
      if (prepare) {
        observer.begin(); const login = await invoke('loginOrRegister', { method: 'wechat', registrationConsent: consent, clientRequestId: requestId() });
        realSession(login, true); sessionToken = login.data.sessionToken;
        row.preparation = { entry: 'loginOrRegister', code: login.code, observation: observer.finish(), realR4Session: true };
        assert(row.preparation.observation.attempts > 0, 'PREPARATION_WRITES_NOT_SEEN');
      }
      cloud.getWXContext = () => ({ ...source });
      observer.begin();
      const response = await invoke(entry, entry === 'loginOrRegister' ? { method: 'wechat', registrationConsent: consent, clientRequestId: requestId() }
        : entry === 'switchIdentity' ? { identity: 'owner', sessionToken, clientRequestId: requestId() } : {});
      row.actualCode = response.code; row.observation = observer.finish();
      assert.strictEqual(response.code, expectedCode); assert.strictEqual(row.observation.attempts, 0);
      assert(row.observation.unchanged, 'REFUSAL_STATE_CHANGED');
    });
  }
  try {
    const probe = () => db.collection('__b03_observer');
    const changed = (r, o) => { assert.strictEqual(r.stats.updated, 1); assert(!o.unchanged, 'PROBE_WRITE_NOT_APPLIED'); };
    await selftest('OBS01 collection.add', () => probe().add({ data: { value: 2 } }), (r, o) => { assert(typeof r._id === 'string'); assert(!o.unchanged); });
    await selftest('OBS02 collection.update', () => probe().update({ data: { value: 2 } }), changed);
    await selftest('OBS03 where.update', () => probe().where({ _id: 'probe' }).update({ data: { value: 2 } }), changed);
    await selftest('OBS04 where.orderBy.skip.limit.update', () => probe().where({ _id: 'probe' }).orderBy('_id', 'asc').skip(0).limit(1).update({ data: { value: 2 } }), changed);
    await selftest('OBS05 doc.set', () => probe().doc('created').set({ data: { value: 2 } }), (r, o) => { assert.strictEqual(r.stats.created, 1); assert(!o.unchanged); });
    await selftest('OBS06 doc.update', () => probe().doc('probe').update({ data: { value: 2 } }), changed);
    await selftest('OBS07 transaction.collection.add', () => db.runTransaction(tx => tx.collection('__b03_observer').add({ data: { value: 2 } })), (r, o) => { assert(typeof r._id === 'string'); assert(o.mutations[0].transaction && !o.unchanged); });
    await selftest('OBS08 transaction.collection.update', () => db.runTransaction(tx => tx.collection('__b03_observer').update({ data: { value: 2 } })), changed);
    await selftest('OBS09 transaction.where.orderBy.skip.limit.update', () => db.runTransaction(tx => tx.collection('__b03_observer').where({ _id: 'probe' }).orderBy('_id', 'asc').skip(0).limit(1).update({ data: { value: 2 } })), changed);
    await selftest('OBS10 transaction.doc.set', () => db.runTransaction(tx => tx.collection('__b03_observer').doc('created').set({ data: { value: 2 } })), (r, o) => { assert.strictEqual(r.stats.created, 1); assert(!o.unchanged); });
    await selftest('OBS11 transaction.doc.update', () => db.runTransaction(tx => tx.collection('__b03_observer').doc('probe').update({ data: { value: 2 } })), changed);
    await selftest('OBS12 transaction.write.then.rollback', async () => {
      const expected = new Error('synthetic rollback');
      try { await db.runTransaction(async tx => { await tx.collection('__b03_observer').doc('probe').update({ data: { value: 2 } }); throw expected; }); }
      catch (e) { assert(e === expected, 'ROLLBACK_ERROR_NOT_PRESERVED'); return true; }
      assert.fail('ROLLBACK_DID_NOT_THROW');
    }, (r, o) => { assert(r && o.unchanged, 'ROLLBACK_NOT_PRESERVED'); assert(o.mutations[0].transaction); });
    await selftest('OBS13 createCollection', () => db.createCollection('__b03_created'), (r, o) => { assert.strictEqual(r.ok, true); assert.strictEqual(o.mutations[0].method, 'createCollection'); });
    await selftest('OBS14 rejected.doc.update.attempt', async () => {
      try { await probe().doc('absent').update({ data: { value: 2 } }); } catch (e) { assert.strictEqual(e.message, 'document does not exist'); return true; }
      assert.fail('EXPECTED_DOC_REJECTION');
    }, (r, o) => assert(r && o.unchanged, 'REJECTED_WRITE_CHANGED_STATE'));
    await selftest('OBS15 rejected.collection.update.arguments', async () => {
      try { await probe().update({}); } catch (e) { assert.strictEqual(e.message, 'parameter.data should be object instead of undefined;'); return true; }
      assert.fail('EXPECTED_DATA_REJECTION');
    }, (r, o) => assert(r && o.unchanged, 'REJECTED_WRITE_CHANGED_STATE'));
    mock.reset({}); // Discard all observer-only synthetic data before business checks.

    const invalid = (key, kind) => { const source = { ...wx }; if (kind === 'missing') delete source[key];
      else source[key] = kind === 'empty' ? '' : kind === 'whitespace' ? '   ' : 12; return source; };
    for (const key of ['APPID', 'ENV']) for (const kind of ['missing', 'empty', 'whitespace', 'non-string']) {
      await refusal('S01/' + key + '/' + kind, key + ' ' + kind, 'wechatLogin', 'UNAUTHORIZED', invalid(key, kind));
    }
    for (const key of ['APPID', 'ENV', 'OPENID']) for (const kind of ['missing', 'empty', 'whitespace', 'non-string']) {
      await refusal('S02/' + key + '/' + kind, key + ' ' + kind, 'loginOrRegister', 'AUTH_FAILED', invalid(key, kind));
    }
    for (const key of ['APPID', 'ENV']) await refusal('S03/' + key + '/mismatch', key + ' nonempty mismatch', 'loginOrRegister', 'AUTH_FAILED', { ...wx, [key]: 'b03-synthetic-other-' + key });
    for (const key of ['appId', 'environmentId']) {
      const missing = { ...config }; delete missing[key];
      await refusal('S04/config/' + key + '/missing', 'synthetic config ' + key + ' missing', 'loginOrRegister', 'REGISTRATION_UNAVAILABLE', wx, missing);
    }
    for (const key of ['APPID', 'ENV', 'OPENID']) await refusal('S05/' + key + '/session-mismatch', key + ' differs from genuine R4 session', 'switchIdentity', 'UNAUTHORIZED', { ...wx, [key]: 'b03-synthetic-other-' + key }, config, true);
    await record(checks, { name: 'P01/dynamic-OPENID', stimulus: 'two mock.setOpenid values', entry: 'runner getWXContext wrapper', expectedCode: 0 }, async row => {
      reset(); observer.begin();
      for (const value of ['b03-synthetic-dynamic-first', 'b03-synthetic-dynamic-second']) {
        mock.setOpenid(value); const got = cloud.getWXContext(); assert(got.OPENID === value && got.APPID === wx.APPID && got.ENV === wx.ENV, 'DYNAMIC_SOURCE_NOT_PRESERVED');
      }
      row.actualCode = 0; row.matchedDynamicSources = 2; row.observation = observer.finish();
      assert.strictEqual(row.observation.attempts, 0); assert(row.observation.unchanged);
    });
    await record(checks, { name: 'P02/wechatLogin/valid', stimulus: 'mapped synthetic account with matching source', entry: 'wechatLogin', expectedCode: 0 }, async row => {
      reset(false); observer.begin(); const response = await invoke('wechatLogin'); row.actualCode = response.code;
      realSession(response); row.realSession = true; row.observation = observer.finish(); assert(row.observation.attempts > 0 && !row.observation.unchanged);
    });
    await record(checks, { name: 'P03/loginOrRegister/valid', stimulus: 'existing R4 account with matching source and config', entry: 'loginOrRegister', expectedCode: 0 }, async row => {
      reset(); observer.begin(); const response = await invoke('loginOrRegister', { method: 'wechat', registrationConsent: consent, clientRequestId: requestId() });
      row.actualCode = response.code; realSession(response, true); row.realR4Session = true;
      row.observation = observer.finish(); assert(row.observation.attempts > 0 && !row.observation.unchanged);
    });
    await record(checks, { name: 'P04/switchIdentity/valid', stimulus: 'genuine R4 session and matching source', entry: 'switchIdentity', expectedCode: 0 }, async row => {
      reset(); observer.begin(); const login = await invoke('loginOrRegister', { method: 'wechat', registrationConsent: consent, clientRequestId: requestId() }); realSession(login, true);
      row.preparation = { entry: 'loginOrRegister', code: login.code, observation: observer.finish(), realR4Session: true };
      observer.begin(); const response = await invoke('switchIdentity', { identity: 'owner', sessionToken: login.data.sessionToken, clientRequestId: requestId() });
      row.actualCode = response.code; realSession(response, true);
      assert(response.data.role === 'admin' && response.data.tenant && response.data.tenant.tenantId === user.tenant_id && response.data.nextIdentity === 'owner', 'OWNER_ROUTE_MISMATCH');
      row.ownerRouteMatches = true; row.observation = observer.finish(); assert(row.observation.attempts > 0 && !row.observation.unchanged);
    });
    assert.strictEqual(checks.length, 31); assert.strictEqual(selftests.length, 15);
    return { fail: checks.filter(r => !r.pass).length + selftests.filter(r => !r.pass).length,
      checks: { pass: checks.filter(r => r.pass).length, fail: checks.filter(r => !r.pass).length, total: checks.length },
      observer: { pass: selftests.filter(r => r.pass).length, fail: selftests.filter(r => !r.pass).length, total: selftests.length } };
  } finally {
    observer.restore(); auth._test.setEntryConfig(null); cloud.getWXContext = fixtureGetWXContext; mock.reset({});
  }
}

(async () => {
  await test('dry-run is zero-write and exactly one candidate', async () => {
    const before = snapshot(); const r = await call(event('dryRun'));
    assert.strictEqual(r.ok, true); assert.strictEqual(r.data.plannedCreates, 1);
    assert.strictEqual(r.data.conflictCount, 0); assert.strictEqual(r.data.writeOperations, 0); assert.strictEqual(snapshot(), before);
  });
  await test('execute once, repeat without duplicates, preserve all unrelated records', async () => {
    const before = allNames.filter(n => n !== 'owner_entitlements').map(n => JSON.stringify(mock.snapshot(n)));
    const r = await call(event()); const again = await call(event());
    assert.strictEqual(r.data.created, 1); assert.strictEqual(again.data.created, 0); assert.strictEqual(again.data.status, 'ALREADY_SYNCED');
    assert.strictEqual(mock.snapshot('owner_entitlements').length, 1);
    assert.deepStrictEqual(allNames.filter(n => n !== 'owner_entitlements').map(n => JSON.stringify(mock.snapshot(n))), before);
    const row = mock.snapshot('owner_entitlements')[0];
    assert.strictEqual(row.tenantId, user.tenant_id); assert.strictEqual(row.accountId, user.accountId);
    assert.strictEqual(row.platform_admin, undefined); assert.strictEqual(row.role, undefined);
  });
  await test('missing trusted caller denied', async () => { caller = ''; await denied('UNAUTHORIZED'); });
  await test('transport userInfo and tcbContext allowed but never trusted', async () => {
    const input = Object.assign(event('dryRun'), { userInfo: { openId: 'untrusted-value', role: 'admin' }, tcbContext: { tenantId: 'untrusted-tenant' } });
    assert.strictEqual((await call(input)).ok, true);
    caller = ''; await denied('UNAUTHORIZED', input);
    caller = 'other'; await denied('CANDIDATE_MISMATCH', input);
  });
  await test('other trusted caller denied', async () => { caller = 'someone-else'; await denied('CANDIDATE_MISMATCH'); });
  await test('caller-supplied identity cannot authorize', async () => { await denied('INVALID_PARAM', Object.assign(event(), { role: 'admin', accountId: user.accountId })); });
  await test('no default action or implicit execution', async () => { await denied('INVALID_PARAM', {}); await denied('INVALID_PARAM', { action: 'syncLegacyOwner' }); });
  for (const [field, value] of [['role', 'staff'], ['is_active', false], ['deleted', true], ['_id', 'changed'], ['accountId', 'changed'], ['tenant_id', 'changed']]) {
    await test('legacy drift rejected: ' + field, async () => { seed({ users: [Object.assign({}, user, { [field]: value })] }); await denied('CANDIDATE_MISMATCH'); });
  }
  await test('duplicate legacy mappings denied', async () => { seed({ users: [user, Object.assign({}, user, { _id: 'duplicate' })] }); await denied('CANDIDATE_MISMATCH'); });
  await test('inactive account denied', async () => { seed({ accounts: [{ _id: user.accountId, status: 'inactive' }] }); await denied('ACCOUNT_MISMATCH'); });
  for (const [field, value] of [['accountId', 'other'], ['kind', 'phone'], ['wechatOpenId', 'other'], ['deleted', true]]) {
    await test('credential mismatch rejected: ' + field, async () => { seed({ account_credentials: [Object.assign({}, credential, { [field]: value })] }); await denied('CREDENTIAL_MISMATCH'); });
  }
  await test('missing credential denied', async () => { seed({ account_credentials: [] }); await denied('CREDENTIAL_MISMATCH'); });
  await test('foreign entitlement denied and cannot be rolled back', async () => {
    seed({ owner_entitlements: [{ _id: 'ent_' + user.accountId, accountId: user.accountId, tenantId: user.tenant_id, state: 'active', mappingBatchId: 'other' }] });
    await denied('ENTITLEMENT_CONFLICT'); await denied('ENTITLEMENT_CONFLICT', event('rollback'));
  });
  await test('expired operation window denies creation', async () => {
    const before = snapshot(); const expired = create(db, () => caller, Object.assign({}, pins, { executeBefore: 1 }));
    assert.strictEqual((await expired(event())).code, 'WINDOW_CLOSED'); assert.strictEqual(snapshot(), before);
  });
  await test('re-read legacy row in transaction prevents preflight drift', async () => {
    db.runTransaction = async fn => { await db.collection('users').doc(user._id).update({ data: { role: 'user' } }); return originalTransaction(fn); };
    assert.strictEqual((await call(event())).code, 'CANDIDATE_MISMATCH'); assert.strictEqual(mock.snapshot('owner_entitlements').length, 0);
  });
  await test('transaction failure after set rolls grant back', async () => {
    db.runTransaction = fn => originalTransaction(async tx => { await fn(tx); throw new Error('synthetic write failure'); });
    await denied('INTERNAL');
  });
  await test('SDK throwOnNotFound false null shape supports first creation', async () => {
    db.runTransaction = fn => originalTransaction(tx => fn({ collection(name) {
      return { doc(id) {
        const doc = tx.collection(name).doc(id); const get = doc.get;
        doc.get = async () => { try { return await get(); } catch (e) {
          if (e.errCode === -1 && e.message === 'document does not exist') return { data: null };
          throw e;
        } }; return doc;
      } };
    } }));
    assert.strictEqual((await call(event())).data.created, 1);
  });
  await test('concurrent duplicate requests under serialized transaction model create once', async () => {
    let queue = Promise.resolve();
    db.runTransaction = fn => { const current = queue.then(() => originalTransaction(fn)); queue = current.catch(() => {}); return current; };
    const rs = await Promise.all([call(event()), call(event())]);
    assert.strictEqual(rs.reduce((n, r) => n + r.data.created, 0), 1); assert.strictEqual(mock.snapshot('owner_entitlements').length, 1);
  });
  await test('real auth module sees owner; rollback revokes existing owner context', async () => {
    assert.strictEqual((await call(event())).ok, true);
    const login = await auth.main({ schemaVersion: 2, action: 'wechatLogin' });
    assert(login.data.identities.includes('owner'));
    const sw = await auth.main({ schemaVersion: 2, action: 'switchIdentity', identity: 'owner', sessionToken: login.data.sessionToken, clientRequestId: 'synthetic-owner-switch-0001' });
    assert.strictEqual(sw.code, 0); assert.strictEqual(sw.data.role, 'admin'); assert.strictEqual(sw.data.tenant.tenantId, user.tenant_id);
    const r = await call(event('rollback')); assert.strictEqual(r.data.updated, 1);
    assert.strictEqual((await call(event('rollback'))).data.updated, 0);
    await denied('ALREADY_ROLLED_BACK');
    const get = await auth.main({ schemaVersion: 2, action: 'getContext', contextToken: sw.data.contextToken });
    assert.notStrictEqual(get.code, 0); assert.strictEqual(mock.snapshot('owner_entitlements').length, 1);
  });
  await test('production endpoint ignores synthetic pin injection and denies synthetic candidate', async () => {
    assert.strictEqual((await production.main(Object.assign(event(), { pins }))).code, 'INVALID_PARAM');
    // X01 migration (2026-10-15): the one-shot window (executeBefore 2026-10-13T02:00Z) has passed,
    // so the production entry now rejects the synthetic candidate with WINDOW_CLOSED before the
    // candidate comparison. Rejection remains the required outcome; CANDIDATE_MISMATCH itself is
    // still covered by the lib-level cases above.
    const r = await production.main(event());
    assert(r.ok !== true && (r.code === 'CANDIDATE_MISMATCH' || r.code === 'WINDOW_CLOSED'));
  });
  const supplemental = await supplementalChecks();
  const fail = results.filter(r => !r.pass).length;
  for (const r of results) console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.error ? ': ' + r.error : ''));
  console.log('OWNER-SYNC MOCK_ONLY PASS=' + (results.length - fail) + ' FAIL=' + fail);
  console.log('B03 SUPPLEMENT PASS=' + supplemental.checks.pass + ' FAIL=' + supplemental.checks.fail + ' TOTAL=' + supplemental.checks.total);
  console.log('B03 OBSERVER PASS=' + supplemental.observer.pass + ' FAIL=' + supplemental.observer.fail + ' TOTAL=' + supplemental.observer.total);
  process.exitCode = fail || supplemental.fail ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => {
  cloud.getWXContext = originalCloudGetWXContext;
  db.runTransaction = originalTransactionMethod;
  Module._resolveFilename = originalResolve;
});
