'use strict';
// Actual modules + isolated in-memory SDK. No cloud/WeChat calls or output files.
const path = require('path'), crypto = require('crypto');
const t = require('../jade-v2-1/run-r4-entry-auth');
const { h, db, mock, rules, check, key, call, setTime, WX } = t;
const customers = require(path.join(h.ROOT, 'cloudfunctions/userList'));
const settings = require(path.join(h.ROOT, 'cloudfunctions/tenantSettings'));
const agent = require(path.join(h.ROOT, 'cloudfunctions/agentCode'));
const accountMap = require(path.join(h.ROOT, 'cloudfunctions/authAccount/lib/account-map'));
const NOW = Date.parse('2026-10-26T08:00:00+08:00');
const TENANT = 'af-b01-tenant', CUSTOMER = 'af-b01-customer';
const RAW_PHONE = '13900002222', RAW_OPENID = 'af-b01-private-openid', ADDRESS = '隔离真实路 88 号', STORE = '隔离门店名，不能当地址';
const names = new Set([...t.NAMES, 'agent_codes', 'stores', 'oil_records', 'requests', 'ledger_entries', 'ledger_books', 'activation_codes', 'coupons', 'customer_selections', 'assignment_jobs', 'customer_notes']);
const readEvidence = [], authPreconditions = [], triage = [], results = [];
const rows = n => mock.snapshot(n), digest = s => crypto.createHash('sha256').update(s).digest('hex');
function snapshot() { return JSON.stringify([...names].sort().map(n => [n, rows(n)])); }
function seed(preferences = { theme: 'dark', version: 2 }, options = {}) {
  const data = Object.fromEntries([...names].map(n => [n, []])), tokens = {};
  for (const role of ['owner', 'finance', 'sales', 'user', 'staff', 'account']) {
    const id = 'af-b01-account-' + role;
    const a = h.account(id, { personalProfile: { displayName: '隔离-' + role, contactPhone: RAW_PHONE }, personalProfileVersion: 1, initialIdentity: 'user' });
    if (!options.preferencesMissing && preferences !== undefined) a.preferences = preferences;
    data.accounts.push(a);
    const identity = role === 'owner' ? 'owner' : role === 'account' ? 'account' : 'user';
    const member = identity === 'user' ? { _id: 'af-member-' + role, memberId: 'af-member-' + role, accountId: id, tenantId: TENANT, role, isActive: true, version: 1 } : null;
    if (member) data.tenant_memberships.push(member);
    if (identity === 'owner') data.owner_entitlements.push({ _id: 'af-owner-entitlement', accountId: id, tenantId: TENANT, state: 'active', version: 1 });
    const c = rules.buildContextRecord({ accountId: id, identity, role: role === 'owner' ? 'admin' : member ? role : null, tenantId: identity === 'account' ? null : TENANT,
      memberId: member ? member.memberId : null, membershipVersion: member ? 1 : null, entitlementVersion: identity === 'owner' ? 1 : null, authVersion: 1, securityVersion: 1, now: NOW });
    data.account_sessions.push({ _id: 'af-context-' + role, ...c.record }); tokens[role] = c.token;
  }
  data.accounts.push(h.account('af-foreign-account', { preferences: { theme: 'light', version: 99 } }));
  data.users.push({ _id: CUSTOMER, accountId: 'af-customer-account', _openid: RAW_OPENID, tenant_id: TENANT, role: 'user', nick_name: '隔离客户', phone: RAW_PHONE,
    shop_address: ADDRESS, store_name: STORE, store_id: 'af-store', customerVersion: 3, internalCode: 'C000', assignedSalesId: 'af-member-sales', registeredAt: NOW - 1000 });
  data.users.push({ ...data.users[0], _id: 'af-foreign-customer', tenant_id: 'af-foreign-tenant' },
    { ...data.users[0], _id: 'af-other-sales-customer', assignedSalesId: 'af-member-foreign-sales' });
  data.stores.push({ _id: 'af-store', tenant_id: TENANT, name: STORE });
  data.oil_records.push({ _id: 'af-debt', tenant_id: TENANT, user_openid: RAW_OPENID, confirmed: true, deleted: false, debt_amount: 2.45 });
  data.tenant_settings.push({ _id: TENANT, tenantId: TENANT, tenantDisplayName: '隔离旧代理', defaultRequestUnit: 'yuan', version: 1, employeeScopeVersion: 1, agentProfileVersion: 1 });
  data.agent_codes.push({ _id: 'af-code', tenant_id: TENANT, code: 'AF0001', active: true });
  data.account_credentials.push({ _id: 'af-secret-credential', accountId: 'af-customer-account', kind: 'phone', phoneE164: '+86' + RAW_PHONE, password: { hash: 'af-secret-verifier', salt: 'af-secret-salt' } });
  if (options.noSettings) data.tenant_settings = [];
  if (options.addressMissing) delete data.users[0].shop_address;
  else if (Object.prototype.hasOwnProperty.call(options, 'address')) data.users[0].shop_address = options.address;
  t.reset(data); setTime(NOW); return tokens;
}
async function observe(label, fn, { allowWrites = false, secrets = [] } = {}) {
  const initial = new Map([...names].map(n => [n, JSON.stringify(rows(n))]));
  const collection = db.collection, transaction = db.runTransaction, logs = [];
  let writes = 0;
  function facade(value, name) {
    return new Proxy(value, { get(target, property) {
      const member = target[property]; if (typeof member !== 'function') return member;
      return (...args) => {
        if (['set', 'update', 'add', 'remove'].includes(property)) writes++;
        const result = member.apply(target, args);
        return ['where', 'doc', 'limit', 'skip', 'orderBy', 'field', 'aggregate', 'match', 'group'].includes(property) && result && typeof result === 'object' ? facade(result, name) : result;
      };
    } });
  }
  function tracked(name, object) { names.add(name); return facade(object, name); }
  db.collection = n => tracked(n, collection.call(db, n));
  db.runTransaction = callback => transaction.call(db, tx => callback({ collection: n => tracked(n, tx.collection(n)) }));
  const old = { log: console.log, error: console.error, warn: console.warn };
  console.log = console.error = console.warn = (...args) => logs.push(args);
  let response;
  try { response = await fn(); } finally { db.collection = collection; db.runTransaction = transaction; Object.assign(console, old); }
  const before = JSON.stringify([...names].sort().map(n => [n, JSON.parse(initial.get(n) || '[]')])), after = snapshot();
  const output = JSON.stringify({ response, logs });
  for (const secret of [RAW_PHONE, RAW_OPENID, WX.OPENID, 'af-secret-verifier', 'af-secret-salt', ...secrets].filter(Boolean)) check(!output.includes(secret), 'SECRET_OUTPUT:' + label);
  const evidence = { label, writes, collections: names.size, beforeSha256: digest(before), afterSha256: digest(after), unchanged: before === after };
  (allowWrites ? authPreconditions : readEvidence).push(evidence);
  if (!allowWrites) check(writes === 0 && evidence.unchanged, 'READ_NOT_ZERO_WRITE:' + label);
  return response;
}
const detail = (tokens, role, extra = {}) => observe('customerDetailV2-' + role, () => customers.main({ schemaVersion: 2, action: 'customerDetailV2', contextToken: tokens[role], customerId: CUSTOMER, ...extra }), { secrets: Object.values(tokens) });
const context = (tokens, role, extra = {}) => observe('getContext-' + role, () => call('getContext', { contextToken: tokens[role], ...extra }), { secrets: Object.values(tokens) });
const profile = (tokens, role, extra = {}) => observe('tenantSettings.get-' + role, () => settings.main({ schemaVersion: 2, action: 'get', contextToken: tokens[role], ...extra }), { secrets: Object.values(tokens) });
const bind = (tokens, extra = {}, allowWrites = false) => observe('agentCode.bindV2', () => agent.main({ schemaVersion: 2, action: 'bindV2', contextToken: tokens.account, publicCode: 'AF0001', expectedBindingVersion: 1, clientRequestId: key(), ...extra }), { secrets: Object.values(tokens), allowWrites });
function exactPreferences(r, expected) { check(r.code === 0 && Object.prototype.hasOwnProperty.call(r.data, 'preferences') && JSON.stringify(r.data.preferences) === JSON.stringify(expected), 'PREFERENCES_EXPECTED:' + JSON.stringify({ code: r.code, actual: r.data && r.data.preferences, expected })); }
async function probe() {
  const tokens = seed(), surfaces = { customer: await detail(tokens, 'owner'), contexts: {} };
  for (const role of ['owner', 'finance', 'sales', 'user', 'staff', 'account']) surfaces.contexts[role] = await context(tokens, role);
  console.log('READ_SURFACES ' + JSON.stringify({ surfaces, reads: readEvidence }));
}
async function run() {
  async function test(caseId, fn) { try { await fn(); results.push({ caseId, layer: 'L', status: 'PASS' }); console.log('PASS ' + caseId); } catch (e) { results.push({ caseId, layer: 'L', status: 'FAIL', error: String(e.message) }); console.log('FAIL ' + caseId + ' ' + e.message); } }
  await test('AF-B01-01', async () => {
    for (const role of ['owner', 'finance']) { const tokens = seed(), r = await detail(tokens, role);
      check(r.code === 0 && r.data.capabilities.canUpdate && r.data.capabilities.canAssign, 'MANAGER_SCOPE');
      check(JSON.stringify(r.data.editableContact) === JSON.stringify({ shopAddress: ADDRESS }) && r.data.editableContact.shopAddress !== STORE, 'REAL_ADDRESS_NOT_STORE');
      check(!Object.prototype.hasOwnProperty.call(r.data.profile, 'phone') && r.data.profile.phoneMasked.includes('*'), 'NO_EXTRA_PHONE');
    }
  });
  await test('AF-B01-02', async () => {
    const tokens = seed(), r = await detail(tokens, 'sales'); check(r.code === 0 && r.data.editableContact === null && !r.data.capabilities.canUpdate, 'SALES_NO_RAW_EDITABLE');
    for (const role of ['owner', 'finance', 'sales']) check((await detail(tokens, role, { customerId: 'af-foreign-customer' })).code === 'NOT_FOUND', 'CROSS_TENANT');
    check((await detail(tokens, 'sales', { customerId: 'af-other-sales-customer' })).code === 'NOT_FOUND', 'CROSS_SALES');
    for (const role of ['staff', 'user']) check((await detail(tokens, role)).code !== 0, 'NO_CUSTOMER_AUTH');
  });
  await test('AF-B01-03', async () => {
    for (const options of [{ address: '' }, { address: null }, { addressMissing: true }]) {
      const tokens = seed(undefined, { ...options, preferencesMissing: true }); check((await detail(tokens, 'owner')).data.editableContact.shopAddress === '', 'EMPTY_ADDRESS');
      // Seed a genuinely absent field: the shared mock's set() merges records.
      exactPreferences(await context(tokens, 'owner'), { theme: 'light', version: 1 });
    }
    for (const preferences of [{ theme: 'dark', version: 2 }, { theme: 'light', version: 7 }]) exactPreferences(await context(seed(preferences), 'owner'), preferences);
    for (const preferences of [null, false, 0, 'dark', [], {}, { theme: 'blue', version: 1 }, { theme: 'dark', version: '2' }, { theme: 'light', version: 0 }, { theme: 'dark', version: -1 }, { theme: 'dark', version: 1.5 }, { theme: 'dark', version: NaN }, { theme: 'dark', version: Infinity }, { theme: 'dark' }]) {
      const tokens = seed(preferences); exactPreferences(await context(tokens, 'owner'), null);
    }
    const tokens = seed({ theme: 'dark', version: 2, accountId: 'foreign', phone: RAW_PHONE, secret: 'af-secret-verifier' });
    exactPreferences(await context(tokens, 'owner'), { theme: 'dark', version: 2 });
  });
  await test('AF-B01-04', async () => {
    const tokens = seed();
    for (const role of ['user', 'owner', 'account', 'finance', 'staff', 'sales']) {
      exactPreferences(await context(tokens, role), { theme: 'dark', version: 2 });
      for (const extra of [{ accountId: 'af-foreign-account' }, { tenantId: 'foreign' }, { role: 'admin' }, { identity: 'owner' }]) check((await context(tokens, role, extra)).code === 'INVALID_PARAM', 'NO_CLIENT_OBJECT_SELECTION');
    }
    for (const extra of [{ tenantId: 'foreign' }, { accountId: 'af-foreign-account' }, { role: 'admin' }]) check((await detail(tokens, 'owner', extra)).code === 'INVALID_PARAM', 'DETAIL_STRICT_FIELDS');
    for (const patch of [{ status: 'disabled' }, { authVersion: 2 }, { securityVersion: 2 }, { deleted: true }]) {
      const tok = seed(); await db.collection('accounts').doc('af-b01-account-owner').update({ data: patch }); check((await context(tok, 'owner')).code !== 0, 'REVOKED_CONTEXT');
    }
  });
  await test('AF-B01-05', async () => {
    const tokens = seed();
    for (const role of ['owner', 'finance', 'sales', 'user', 'staff', 'account']) {
      const r = await context(tokens, role), identity = role === 'owner' ? 'owner' : role === 'account' ? 'account' : 'user';
      check(r.code === 0 && r.data.schemaVersion === 2 && r.data.contextVersion === 1 && r.data.contractRevision === '2.1' && r.data.bindingVersion === 1, 'OLD_VERSIONS');
      check(r.data.identity === identity && r.data.role === (role === 'owner' ? 'admin' : role === 'account' ? null : role), 'OLD_IDENTITY_ROLE');
      check(JSON.stringify(r.data.capabilities) === JSON.stringify(accountMap.capabilitiesFor(identity, r.data.role)), 'OLD_CAPABILITIES');
      check(role === 'account' ? r.data.tenant === null && r.data.defaultRequestUnit === null && r.data.tenantDisplayName === null : r.data.tenant.tenantId === TENANT && r.data.defaultRequestUnit === 'yuan' && r.data.tenantDisplayName === '隔离旧代理', 'OLD_TENANT_FIELDS');
      const oldKeys = Object.keys(r.data).filter(k => k !== 'preferences').sort();
      check(JSON.stringify(oldKeys) === JSON.stringify(['schemaVersion', 'contextVersion', 'identity', 'role', 'capabilities', 'tenant', 'defaultRequestUnit', 'contractRevision', 'bindingVersion', 'tenantDisplayName'].sort()), 'ONLY_ADDITIVE_FIELD');
    }
    const r = await detail(tokens, 'owner'); check(r.code === 0 && r.data.profile.currentDebtCents === 245 && r.data.version === 3 && r.data.internalCode === 'C000' && r.data.assignedSalesId === 'af-member-sales', 'OLD_CUSTOMER_FIELDS_AND_CENTS');
  });
  await test('AF-B01-06', async () => {
    const tokens = seed(); await detail(tokens, 'owner'); await context(tokens, 'account');
    // Real auth/onboarding/refresh prerequisites may write. Count separately;
    // these must never be ascribed to either added read projection.
    t.reset(); setTime(NOW);
    const entry = await observe('existing-auth-onboarding-refresh-precondition', async () => {
      const a = await t.newAccount();
      let r = await call('selectEntryIdentity', { sessionToken: a.sessionToken, identity: 'user', expectedOnboardingVersion: 1, clientRequestId: key() }); check(r.code === 0, 'AUTH_CHOOSE');
      r = await call('completeIdentityProfile', { sessionToken: a.sessionToken, identity: 'user', expectedPersonalVersion: 1, expectedOnboardingVersion: 2, clientRequestId: key(), personalProfile: { displayName: '隔离新客户', contactPhone: '' }, identityProfile: { shopName: '隔离店', shopAddress: '' } }); check(r.code === 0, 'AUTH_PROFILE');
      r = await call('refreshContext', { sessionToken: a.sessionToken, clientRequestId: key() }); check(r.code === 0, 'AUTH_REFRESH'); return { token: r.data.contextToken };
    }, { allowWrites: true });
    check(authPreconditions[authPreconditions.length - 1].writes > 0, 'AUTH_WRITES_COUNTED_SEPARATELY');
    const r = await observe('post-auth-getContext', () => call('getContext', { contextToken: entry.token }), { secrets: [entry.token] }); exactPreferences(r, { theme: 'light', version: 1 });
    check(readEvidence.every(e => e.writes === 0 && e.unchanged), 'ALL_COLLECTIONS_AND_VERSIONS_UNCHANGED');
  });
  await test('AF-B01-07', async () => {
    let tokens = seed(undefined, { noSettings: true });
    let p = await profile(tokens, 'owner'), b = await bind(tokens);
    check(p.code === 0 && p.data.canEditAgentProfile === false && b.code === 'NOT_FOUND', 'MISSING_TARGET_DATA');
    triage.push({ scenario: 'missing-tenant-settings', profileCode: p.code, canEdit: p.data.canEditAgentProfile, bindCode: b.code, localCause: 'target tenant_settings missing', restoreCondition: 'authorized responsible party verifies/restores complete target data; no automatic repair' });
    tokens = seed(); const a = rows('accounts').find(a => a._id === 'af-b01-account-account');
    await db.collection('accounts').doc(a._id).update({ data: { initialIdentity: 'owner' } });
    p = await profile(tokens, 'account'); b = await bind(tokens); check(p.code === 'FORBIDDEN' && b.code === 'FORBIDDEN', 'NO_AUTHORITY_OR_REQUIRED_PROFILE');
    triage.push({ scenario: 'no-permission', profileCode: p.code, bindCode: b.code, localCause: 'base context has no tenant profile authority; required target profile missing', restoreCondition: 'obtain legitimate own qualification/profile; do not widen permission' });
    tokens = seed(); p = await profile(tokens, 'owner', { tenantId: 'foreign' }); b = await bind(tokens, { publicCode: 'bad' });
    check(p.code === 'INVALID_PARAM' && b.code === 'INVALID_PARAM', 'MALFORMED_INPUT');
    triage.push({ scenario: 'invalid-format', profileCode: p.code, bindCode: b.code, localCause: 'extra target selector or invalid public code', restoreCondition: 'use current own context and valid six-character code; no write replay' });
    tokens = seed(); p = await profile(tokens, 'owner'); b = await bind(tokens, {}, true);
    check(p.code === 0 && p.data.canEditAgentProfile && p.data.tenantDisplayName === '隔离旧代理' && b.code === 0 && b.data.tenantDisplayName === '隔离旧代理' && b.data.requiresContextRefresh === true &&
      rows('accounts').find(a => a._id === 'af-b01-account-account').userBinding.tenantId === TENANT, 'VALID_LEGACY_CONTROL');
    triage.push({ scenario: 'valid-legacy-profile', profileCode: p.code, canEdit: p.data.canEditAgentProfile, bindCode: b.code, localCause: 'valid legacy target/profile permits explicit isolated bind', restoreCondition: 'local control only; does not diagnose or repair real cloud' });
  });
  const pass = results.filter(r => r.status === 'PASS').length, fail = results.length - pass;
  console.log('EVIDENCE_JSON ' + JSON.stringify({ results, reads: readEvidence, separatePrerequisitesAndControlWrites: authPreconditions, triage, realCloudRootCause: 'UNKNOWN', layers: { W: 'NOT_RUN', D: 'NOT_RUN', CLOUD: 'NOT_RUN', C: 'NOT_RUN' } }));
  console.log('AF-B01 PASS=' + pass + ' FAIL=' + fail + ' READS=' + readEvidence.length + ' READ_WRITE_ATTEMPTS=' + readEvidence.reduce((n, r) => n + r.writes, 0) + ' MOCK_ONLY'); process.exitCode = fail ? 1 : 0;
}
module.exports = { probe, run };
if (require.main === module) (process.argv.includes('--probe') ? probe() : run()).catch(e => { console.error('AF_B01_RUNNER_ERROR ' + String(e.message)); process.exitCode = 1; });
