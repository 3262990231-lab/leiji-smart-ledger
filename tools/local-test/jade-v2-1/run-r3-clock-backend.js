'use strict';
// Synthetic exact-clock tests against the real authAccount module.
// Document-only rollback/callback retry is NOT real cloud SDK MVCC evidence.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const h = require('./run-membership-sync');
const { ROOT, cloud, mock, db, rules, session, check, setTime, setWX, account, key } = h;
const auth = require(path.join(ROOT, 'cloudfunctions/authAccount'));
const T = 1800000000000, secretValues = new Set(), tokenValues = new Set(), results = [], capturedErrors = [];
const names = ['accounts', 'account_credentials', 'account_sessions', 'account_device_grants',
  'tenant_memberships', 'owner_entitlements', 'tenant_settings', 'auth_throttle', 'request_keys'];
const rows = name => mock.snapshot(name);
const doc = (name, id) => rows(name).find(r => r._id === id);
const snapshot = () => JSON.stringify(names.map(name => rows(name)));
const secret = value => { if (value) secretValues.add(value); return value; };
const tokenSecret = value => { if (value) tokenValues.add(value); return secret(value); };
const remember = data => { if (data) for (const k of ['sessionToken', 'contextToken', 'deviceToken', 'revokeSecret']) tokenSecret(data[k]); };
let sequence = 0, plan = null;
function fixture(role = 'staff', identity = role === 'owner' ? 'owner' : 'user') {
  setTime(T);
  const trusted = { OPENID: secret(crypto.randomBytes(24).toString('hex')), APPID: 'r3-clock-app', ENV: 'offline-only' };
  setWX(trusted);
  const a = account('clock-account', { initialIdentity: identity, lastIdentity: identity });
  const m = role === 'owner' || role === 'base' ? null : { _id: 'clock-member', memberId: 'clock-member-id', accountId: a._id, tenantId: 'clock-tenant', role, isActive: true, version: 3 };
  const e = role === 'owner' ? { _id: 'clock-owner', accountId: a._id, tenantId: 'clock-tenant', state: 'active', version: 2 } : null;
  const scope = { selectedIdentity: identity, routeState: m || e ? 'ready' : identity === 'owner' ? 'needsActivation' : 'needsBinding',
    tenantId: m ? m.tenantId : e ? e.tenantId : null, memberId: m ? m.memberId : null, membershipDocId: m ? m._id : null,
    membershipVersion: m ? m.version : null, entitlementId: e ? e._id : null, entitlementVersion: e ? e.version : null, bindingVersion: 1 };
  const built = session.buildSessionRecord({ accountId: a._id, authVersion: 1, securityVersion: 1, now: T,
    transportOpenId: trusted.OPENID, appId: trusted.APPID, environmentId: trusted.ENV, identityScope: scope });
  tokenSecret(built.token);
  mock.reset({ accounts: [a], account_sessions: [{ _id: 'clock-session', ...built.record }], tenant_memberships: m ? [m] : [],
    owner_entitlements: e ? [e] : [], tenant_settings: [{ _id: 'clock-tenant', tenantDisplayName: '隔离时钟测试' }] });
  return { a, m, e, scope, trusted, token: built.token, id: 'clock-session' };
}
async function call(action, fields = {}) {
  const r = await auth.main({ schemaVersion: 2, action, ...fields }); remember(r.data); return r;
}
const refresh = (f, fields = {}) => call('refreshContext', { sessionToken: f.token, clientRequestId: key('clock-' + ++sequence), ...fields });
async function good(f, fields) { const r = await refresh(f, fields); check(r.code === 0, 'REFRESH_REJECTED'); return r.data; }
async function enable(f) {
  const r = await call('enableDeviceResume', { sessionToken: f.token, clientRequestId: key('clock-enable-' + ++sequence) });
  check(r.code === 0, 'GRANT_SETUP'); return r.data;
}
function withSource(f) {
  f.trusted = { ...f.trusted, CLIENTIP: secret(crypto.randomBytes(16).toString('hex')) }; setWX(f.trusted);
}
const originalTransaction = db.runTransaction.bind(db);
db.runTransaction = async callback => {
  const active = plan;
  if (!active) return originalTransaction(callback);
  active.attempts = [];
  for (let index = 0; ; index++) {
    const now = active.times[index] == null ? active.times[active.times.length - 1] : active.times[index];
    const attempt = { now, writes: 0, reads: 0, committed: false, contextIds: [] };
    active.attempts.push(attempt);
    try {
      const out = await originalTransaction(async tx => {
        setTime(now);
        const value = await callback({ collection(name) { return { doc(id) {
          const d = tx.collection(name).doc(id);
          return Object.fromEntries(['get', 'set', 'update'].map(method => [method, async (...args) => {
            // After the callback's initial sample, make a fresh Date.now observably wrong.
            setTime(now + 37);
            if (method === 'get') attempt.reads++;
            else {
              attempt.writes++;
              if (active.failWrite === attempt.writes) throw Error('INJECTED_CLOCK_WRITE_FAILURE');
              if (method === 'set' && name === 'account_sessions' && args[0].data.kind === 'context') attempt.contextIds.push(id);
            }
            return d[method](...args);
          }]));
        } }; } });
        remember(value); attempt.value = value;
        if (index === 0 && active.retry) throw Object.assign(Error('SYNTHETIC_CLOCK_CONFLICT'), { clockConflict: true });
        if (active.failCommit) throw Error('INJECTED_CLOCK_COMMIT_FAILURE');
        return value;
      });
      attempt.committed = true;
      if (active.afterReturn != null) setTime(active.afterReturn);
      return out;
    } catch (err) {
      if (!err.clockConflict || !active.retry || index !== 0) throw err;
      active.afterRollback = snapshot();
      plan = null;
      try { if (active.mutate) { setTime(now + 20); await active.mutate(); } }
      finally { plan = active; }
      active.afterExternalCommit = snapshot();
    }
  }
};
async function planned(spec, fn) {
  check(plan === null, 'NESTED_TEST_PLAN'); plan = spec;
  try { return await fn(); } finally { plan = null; }
}
function assertIssued(f, data, now, before) {
  check(Number.isSafeInteger(data.serverNowMs) && data.serverNowMs > 0 && data.serverNowMs === now, 'SERVER_NOW_FINAL_SAMPLE');
  const c = rows('account_sessions').find(r => r.kind === 'context' && r.tokenHash === rules.hashToken(data.contextToken));
  const s = doc('account_sessions', f.id), a = doc('accounts', f.a._id);
  check(c && c.createdAt === now && s.lastSeenAt === now, 'COMMITTED_SAMPLE');
  check(data.sessionExpiresAt === session.renewedExpiry(before, now) && s.expiresAt === data.sessionExpiresAt, 'SESSION_EXPIRY');
  check(data.contextExpiresAt === now + Math.min(600000, data.sessionExpiresAt - now) && c.expiresAt === data.contextExpiresAt, 'CONTEXT_EXPIRY');
  check(data.expiresAt === data.sessionExpiresAt && !('sessionToken' in data), 'OLD_RESPONSE_ALIAS');
  check(a.authVersion === 1 && a.securityVersion === 1 && a.lastIdentity === f.scope.selectedIdentity, 'GLOBAL_AUTH_UNCHANGED');
  return c;
}
async function test(id, fn) {
  const selected = process.argv.indexOf('--case');
  if (selected >= 0 && process.argv[selected + 1] !== id) return;
  try { const facts = await fn(); results.push({ id, result: 'PASS', facts: facts || null }); }
  catch (e) {
    const message = String(e.message);
    results.push({ id, result: 'FAIL', error: [...secretValues].some(s => message.includes(s)) ? 'REDACTED' : message });
  }
  const r = results[results.length - 1];
  console.log(id + ' ' + r.result + ' ' + JSON.stringify(r.facts || r.error || null));
}
async function main() {
  const logger = console.error;
  console.error = (...args) => capturedErrors.push(JSON.stringify(args));
  try {
    await test('CLK-01-B-response-field', async () => {
      const f = fixture(), before = doc('account_sessions', f.id), d = await good(f);
      assertIssued(f, d, T, before);
      return { fixtureClockIsSynthetic: true, serverNowMs: d.serverNowMs, sessionLifetimeMs: d.sessionExpiresAt - d.serverNowMs, contextLifetimeMs: d.contextExpiresAt - d.serverNowMs };
    });
    await test('CLK-04-B-additive-response-and-role-scope', async () => {
      const keys = ['accountId', 'authRevision', 'bindingVersion', 'contextToken', 'contextVersion', 'contextExpiresAt', 'contractRevision', 'expiresAt',
        'identity', 'needsActivation', 'needsBinding', 'nextIdentity', 'role', 'routeState', 'serverNowMs', 'sessionExpiresAt', 'tenant', 'tenantDisplayName'].sort();
      for (const role of ['user', 'staff', 'sales', 'finance', 'owner', 'base-user', 'base-owner']) {
        const base = role.startsWith('base-'), f = fixture(base ? 'base' : role, role === 'base-owner' || role === 'owner' ? 'owner' : 'user');
        const before = doc('account_sessions', f.id), d = await good(f); assertIssued(f, d, T, before);
        check(JSON.stringify(Object.keys(d).sort()) === JSON.stringify(keys), 'ADDITIVE_KEYS_ONLY');
        check(d.contractRevision === '2.1' && d.authRevision === 'R2' && d.contextVersion === 1 && d.bindingVersion === 1, 'OLD_VERSIONS');
        check(d.routeState === f.scope.routeState && d.nextIdentity === f.scope.selectedIdentity, 'OLD_ROUTE_SCOPE');
        check(d.identity === (base ? 'account' : f.scope.selectedIdentity) && d.role === (base ? null : role === 'owner' ? 'admin' : role), 'OLD_ROLE_SCOPE');
        check(base ? d.tenant === null : d.tenant.tenantId === f.scope.tenantId && d.tenant.memberId === f.scope.memberId, 'OLD_TENANT_SCOPE');
        check(d.needsBinding === (f.scope.routeState === 'needsBinding') && d.needsActivation === (f.scope.routeState === 'needsActivation'), 'OLD_ROUTE_FLAGS');
      }
      return { qualifiedRoles: 5, unboundScopes: 2, addedFields: 1 };
    });
    for (const granted of [false, true]) await test('CLK-13-B-retry-' + (granted ? 'grant' : 'session'), async () => {
      const f = fixture(); if (granted) f.grant = await enable(f); withSource(f);
      const before = doc('account_sessions', f.id), accountBefore = doc('accounts', f.a._id), original = snapshot();
      const spec = { times: [T, T + 137], retry: true, afterReturn: T + 137 + 811 };
      const d = await planned(spec, () => good(f)), c = assertIssued(f, d, T + 137, before);
      check(spec.attempts.length === 2 && spec.attempts.filter(a => a.committed).length === 1, 'TWO_CALLBACKS_ONE_COMMIT');
      check(spec.afterRollback === original && spec.attempts[0].value.serverNowMs === T, 'FIRST_ATTEMPT_ROLLED_BACK');
      check(![T, T + 137 + 37, spec.afterReturn].includes(d.serverNowMs), 'NO_FIRST_MID_OR_OUTER_SAMPLE');
      check(rows('account_sessions').filter(r => r.kind === 'context').length === 1 && spec.attempts[0].contextIds.every(id => !doc('account_sessions', id)), 'NO_FIRST_CONTEXT_REMAINS');
      check(sameMembers(doc('account_sessions', f.id).contextIds, [c._id]), 'NO_FIRST_SESSION_LINK');
      if (granted) check(sameMembers(doc('account_device_grants', f.grant.grantId).sessionIds, [f.id, c._id]), 'NO_FIRST_GRANT_LINK');
      const fact = rows('request_keys').find(r => r.action === 'refreshContext'), counter = rows('auth_throttle').find(r => r.kind === 'context-refresh-session');
      check(fact.createdAt === T + 137 && counter.events.length === 1 && counter.events[0] === T + 137, 'FINAL_FACT_SAMPLE');
      const source = rows('auth_throttle').filter(r => !r.kind);
      check(source.length === 1 && source[0].events.length === 1 && source[0].events[0] === T + 137, 'FAILED_SOURCE_ATTEMPT_ROLLED_BACK');
      check(rules.version(doc('accounts', f.a._id).deviceRevision) === rules.version(accountBefore.deviceRevision) + 1, 'ONE_BARRIER_COMMIT');
      return { attempts: 2, commits: 1, firstNowMs: T, finalNowMs: d.serverNowMs, intermediateNowMs: T + 174, outerNowMs: spec.afterReturn,
        firstAttemptWrites: spec.attempts[0].writes, committedWrites: spec.attempts[1].writes, firstIssuanceRemaining: 0, extraAuthVersionIncrements: 0 };
    });
    await test('CLK-13-B-every-write-rollback', async () => {
      let f = fixture(); await enable(f); withSource(f);
      const probe = { times: [T] }; await planned(probe, () => good(f)); const writes = probe.attempts[0].writes;
      check(writes >= 7, 'WRITE_COVERAGE');
      for (let n = 1; n <= writes; n++) {
        f = fixture(); await enable(f); withSource(f); const before = snapshot(), spec = { times: [T], failWrite: n };
        const r = await planned(spec, () => refresh(f));
        check(r.code === 'RETRYABLE' && !r.data && before === snapshot() && !spec.attempts[0].committed, 'WRITE_ROLLBACK');
      }
      return { injectedWritePoints: writes, partialCommits: 0, successfulResponses: 0 };
    });
    await test('CLK-13-B-commit-failure-rollback', async () => {
      const f = fixture(); await enable(f); withSource(f); const before = snapshot(), spec = { times: [T], failCommit: true };
      const r = await planned(spec, () => refresh(f));
      check(r.code === 'RETRYABLE' && !r.data && snapshot() === before && !spec.attempts[0].committed, 'COMMIT_ROLLBACK');
      return { postCallbackFailure: true, partialCommits: 0 };
    });
    for (const mode of ['logout', 'password', 'disable-member', 'revoke-owner', 'disable-account']) await test('CLK-13-B-retry-refuses-' + mode, async () => {
      const f = fixture(mode === 'revoke-owner' ? 'owner' : 'staff'); f.grant = await enable(f); withSource(f);
      let externalSnapshot;
      const spec = { times: [T, T + 137], retry: true, mutate: async () => {
        if (mode === 'logout') {
          const r = await call('logout', { grantId: f.grant.grantId, revokeSecret: f.grant.revokeSecret, clientRequestId: key('clock-logout-' + ++sequence) });
          check(r.code === 0, 'EXTERNAL_LOGOUT');
        } else if (mode === 'password') await db.collection('accounts').doc(f.a._id).update({ data: { authVersion: 2, securityVersion: 2 } });
        else if (mode === 'disable-account') await db.collection('accounts').doc(f.a._id).update({ data: { status: 'disabled' } });
        else if (mode === 'disable-member') await db.collection('tenant_memberships').doc(f.m._id).update({ data: { isActive: false, version: 4 } });
        else await db.collection('owner_entitlements').doc(f.e._id).update({ data: { state: 'revoked', version: 3 } });
        externalSnapshot = JSON.stringify(names.filter(n => n !== 'auth_throttle').map(n => rows(n)));
      } };
      const r = await planned(spec, () => refresh(f));
      check(['UNAUTHORIZED', 'DEVICE_GRANT_REVOKED', 'CONTEXT_EXPIRED'].includes(r.code) && !r.data, 'RETRY_REFUSAL');
      check(spec.attempts.length === 2 && spec.attempts[0].writes >= 7 && !spec.attempts[0].committed, 'RETRY_AFTER_FULL_ISSUANCE');
      check(JSON.stringify(names.filter(n => n !== 'auth_throttle').map(n => rows(n))) === externalSnapshot, 'EXTERNAL_COMMIT_PRESERVED');
      check(rows('account_sessions').filter(r => r.kind === 'context').length === 0 && !rows('auth_throttle').some(r => r.kind === 'context-refresh-session'), 'REFUSAL_NO_ISSUANCE');
      check(rows('auth_throttle').filter(r => !r.kind).some(r => r.events.includes(T + 137)), 'REFUSAL_SOURCE_POLICY_PRESERVED');
      return { competingCommit: mode, callbacks: 2, postRevocationSuccess: 0, sourceAttemptPreserved: true };
    });
    await test('CLK-11-B-sliding-tail-boundaries', async () => {
      for (const left of [7200000, 600001, 600000, 1]) {
        const f = fixture(), cap = T + 43200000;
        await db.collection('account_sessions').doc(f.id).update({ data: { expiresAt: cap, slidingMaxAt: cap } });
        const before = doc('account_sessions', f.id), now = cap - left; setTime(now);
        const d = await good(f); assertIssued(f, d, now, before);
        check(d.sessionExpiresAt === cap && d.contextExpiresAt - now === Math.min(left, 600000), 'SLIDING_CAP_NOT_EXTENDED');
      }
      for (const delta of [0, 1]) {
        const f = fixture(), cap = T + 43200000;
        await db.collection('account_sessions').doc(f.id).update({ data: { expiresAt: cap, slidingMaxAt: cap } });
        setTime(cap + delta); const before = snapshot(), r = await refresh(f);
        check(r.code === 'UNAUTHORIZED' && !r.data && before === snapshot(), 'SLIDING_EXPIRED_REFUSED');
      }
      const f = fixture(); setTime(T + 7200000); const r = await refresh(f);
      check(r.code === 'UNAUTHORIZED' && !r.data, 'SHORT_SESSION_NOT_EXTENDED_AFTER_EXPIRY');
      return { positiveTailsMs: [7200000, 600001, 600000, 1], slidingExpiredOffsetsMs: [0, 1], shortExpiryRejected: true };
    });
    await test('CLK-01-B-server-time-request-forbidden', async () => {
      const f = fixture(), before = snapshot();
      for (const serverNowMs of [T, T + 43200000, 0, -1, 1.5, '1800000000000', null, undefined, NaN, Infinity, {}, []]) {
        const r = await refresh(f, { serverNowMs }); check(r.code === 'INVALID_PARAM' && !r.data && snapshot() === before, 'FORGED_TIME_REQUEST');
      }
      return { rejectedFieldVariants: 12, databaseWrites: 0 };
    });
    await test('CLK-13-B-idempotency-resamples-without-version-change', async () => {
      const f = fixture(), id = key('clock-repeat-request'), a = await good(f, { clientRequestId: id });
      setTime(T + 1000); const before = doc('account_sessions', f.id), b = await good(f, { clientRequestId: id });
      assertIssued(f, b, T + 1000, before);
      check(a.serverNowMs === T && b.contextToken !== a.contextToken && rows('request_keys').length === 1 && rows('account_sessions').filter(r => r.kind === 'context').length === 2, 'REISSUE_NOT_REPLAY');
      return { responses: 2, contextRecords: 2, requestFacts: 1, authVersionDelta: 0 };
    });
    await test('CLK-13-B-original-source-and-session-limits', async () => {
      const f = fixture(); withSource(f);
      for (let i = 0; i < 10; i++) { setTime(T + i); const d = await good(f); check(d.serverNowMs === T + i, 'LIMIT_SAMPLE'); }
      const r = await refresh(f);
      check(r.code === 'RATE_LIMITED' && !r.data && rows('account_sessions').filter(r => r.kind === 'context').length === 10, 'ORIGINAL_SESSION_LIMIT');
      check(rows('auth_throttle').find(r => r.kind === 'context-refresh-session').events.length === 10 && rows('auth_throttle').find(r => !r.kind).events.length === 11, 'ORIGINAL_SOURCE_ATTEMPTS');
      return { success: 10, refused: 1, sourceAttempts: 11, successfulIssuances: 10 };
    });
    await test('CLK-14-B-no-secret-output-or-new-persistence', async () => {
      const contains = text => [...secretValues].some(s => text.includes(s));
      check(!contains(JSON.stringify(results)) && !contains(JSON.stringify(capturedErrors)), 'SECRET_LOG_LEAK');
      const stored = JSON.stringify(names.map(n => rows(n)));
      check(![...tokenValues].some(s => stored.includes(s)), 'PLAINTEXT_IN_DATABASE');
      check(!JSON.stringify(names.map(n => rows(n))).includes('serverNowMs'), 'SERVER_TIME_NOT_PERSISTED');
      const dir = path.join(ROOT, 'output/jade-v2-1/R3/B/B00-CLOCK/implementation');
      const walk = p => fs.readdirSync(p, { withFileTypes: true }).flatMap(d => d.isDirectory() ? walk(path.join(p, d.name)) : [path.join(p, d.name)]);
      let scanned = 0;
      if (fs.existsSync(dir)) for (const p of walk(dir).filter(p => /\.(json|log|md|js|cjs)$/.test(p))) { scanned++; check(!contains(fs.readFileSync(p, 'utf8')), 'SECRET_EVIDENCE_LEAK'); }
      const intentional = secret(crypto.randomBytes(32).toString('hex')); check(contains(intentional), 'SECRET_DETECTOR_POSITIVE');
      return { generatedSecrets: secretValues.size, evidenceFilesScanned: scanned, plaintextLeaks: 0, detectorPositive: true };
    });
  } finally { console.error = logger; }
  check(results.length > 0, 'NO_CASE_SELECTED');
  const summary = { task: 'R3-B00-CLOCK', layer: 'OFFLINE_MOCK_ONLY', fixtureClockIsSynthetic: true,
    pass: results.filter(r => r.result === 'PASS').length, fail: results.filter(r => r.result === 'FAIL').length, results,
    notRun: ['real SDK/MVCC', 'cloud deployment/readback/auth/SMS', 'A00 client tests', 'C-I', 'CLK-15 simulator', 'CLK-16 Android/iPhone'] };
  console.log('RESULTS_JSON=' + JSON.stringify(summary));
  console.log('PASS=' + summary.pass + ' FAIL=' + summary.fail + ' MOCK_ONLY');
  process.exitCode = summary.fail ? 1 : 0;
}
function sameMembers(a, b) { return JSON.stringify([...(a || [])].sort()) === JSON.stringify([...b].sort()); }
main().catch(() => { console.error('CLOCK_RUNNER_FAILURE'); process.exitCode = 1; });
