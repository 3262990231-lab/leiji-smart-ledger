'use strict';
const crypto = require('crypto');
const base = require('./fixtures/base.json');
const members = require('../local-test/jade-v2-1/fixtures/members.json');
const accounts = require('../local-test/jade-v2-1/fixtures/accounts.json');
const hash = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function requireIsolation(input) {
  if (!input || input.tenantId !== base.tenantId || input.environmentId !== 'offline-only' || input.isolationMarker !== base.isolationMarker ||
      !/^V21-ACCEPT-[A-Z0-9-]+$/.test(input.batchId || '')) throw new Error('ISOLATION_REQUIRED');
}
function id(batch, fixture, alias) { return 'v21test:' + hash([batch, fixture, alias]).slice(0, 40); }
function plan(input = base, existing = []) {
  requireIsolation(input);
  const objects = [], now = Date.parse(base.clock);
  const row = (collection, fixtureId, alias, data) => objects.push({ collection, id: id(input.batchId, fixtureId, alias), data: { ...data, batchId: input.batchId, fixtureId, isTestData: true }, alias });
  for (const alias of accounts.aliases) row('accounts', accounts.fixtureId, alias, { status: 'inactive', synthetic: true, personalProfile: { displayName: alias, contactPhone: '' }, createdAt: now });
  for (const [role, count] of Object.entries(members.mapped)) {
    for (let i = 0; i < count; i++) {
      const alias = role + '-' + String(i).padStart(4, '0'), fixture = members.fixtureId;
      const accountId = id(input.batchId, fixture, 'account-' + alias), memberId = id(input.batchId, fixture, 'member-' + alias);
      row('accounts', fixture, 'account-' + alias, { status: 'inactive', synthetic: true, personalProfile: { displayName: alias, contactPhone: '' }, createdAt: now });
      row('tenant_memberships', fixture, 'member-' + alias, { accountId, memberId, tenantId: input.tenantId, role, isActive: i !== 0, version: 1 });
      row('users', fixture, 'user-' + alias, { accountId, tenant_id: input.tenantId, role, is_active: i !== 0, nick_name: alias, version: 1 });
    }
  }
  for (let i = 0; i < members.legacyUnmapped; i++) row('users', members.fixtureId, 'legacy-' + i, { tenant_id: input.tenantId, role: 'staff', is_active: true, nick_name: 'legacy-' + i });
  const conflicts = [], results = objects.map((object) => {
    const previous = existing.find((r) => r.id === object.id && r.collection === object.collection);
    const status = !previous ? 'create' : hash(previous.data) === hash(object.data) ? 'unchanged' : 'conflict';
    if (status === 'conflict') conflicts.push({ id: object.id, collection: object.collection, reason: 'PAYLOAD_CHANGED' });
    return { id: object.id, collection: object.collection, status };
  });
  const plan = { mode: 'dry-run', environmentId: input.environmentId, tenantId: input.tenantId, batchId: input.batchId, cloudWrites: 0, clock: base.clock,
    beforeCount: existing.length, plannedCreateCount: results.filter((r) => r.status === 'create').length, afterPlannedCount: existing.length + results.filter((r) => r.status === 'create').length,
    actualAfterCount: existing.length, results, applyStatus: 'BLOCKED_AUTHORIZATION' };
  return { plan, objects, conflicts, golden: { employees: 57, mapped: 54, pending: 3, inactive: 3, pages: [20, 20, 17], cloudLoginAccounts: 0 },
    summary: 'DRY_RUN_ONLY; cloud writes=0; accounts cannot log in; cloud/phone acceptance remains BLOCKED', planSha256: hash(plan) };
}
function cleanup(input, manifest, current) {
  requireIsolation(input);
  if (!Array.isArray(manifest) || !Array.isArray(current)) throw new Error('MANIFEST_REQUIRED');
  return manifest.map((entry) => {
    if (!entry.id || !entry.id.startsWith('v21test:') || !entry.data || entry.data.batchId !== input.batchId || entry.data.isTestData !== true ||
        !['accounts', 'users', 'tenant_memberships'].includes(entry.collection) || entry.data.tenantId && entry.data.tenantId !== input.tenantId || entry.data.tenant_id && entry.data.tenant_id !== input.tenantId) throw new Error('MANIFEST_SCOPE_REJECTED');
    const live = current.find((r) => r.id === entry.id && r.collection === entry.collection);
    if (!live) return { id: entry.id, collection: entry.collection, action: 'missing-noop' };
    if (live.data.deleted || live.data.archived) return { id: entry.id, collection: entry.collection, action: 'already-archived' };
    if (hash(live.data) !== hash(entry.data)) throw new Error('CLEANUP_FINGERPRINT_CONFLICT');
    return { id: entry.id, collection: entry.collection, action: entry.collection === 'accounts' ? 'archive' : 'soft-delete', expectedSha256: hash(live.data) };
  });
}
module.exports = { plan, cleanup, base, id };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some((a) => ['--apply', '--cleanup-apply'].includes(a))) { console.error('BLOCKED_AUTHORIZATION: no cloud executor or write is available'); process.exitCode = 2; }
  else {
    try {
      const fs = require('fs'), path = require('path');
      const options = {}; let cleanupMode = false;
      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--dry-run') continue;
        if (arg === '--cleanup-plan') { cleanupMode = true; continue; }
        if (!['--output', '--manifest', '--objects', '--env', '--tenant', '--batch', '--isolation-marker'].includes(arg) || !args[i + 1]) throw new Error('INVALID_ARGUMENT');
        options[arg] = args[++i];
      }
      const input = { ...base, environmentId: options['--env'] || base.environmentId, tenantId: options['--tenant'] || base.tenantId, batchId: options['--batch'] || base.batchId, isolationMarker: options['--isolation-marker'] || base.isolationMarker };
      requireIsolation(input);
      const current = options['--objects'] ? JSON.parse(fs.readFileSync(options['--objects'], 'utf8')) : [];
      const result = cleanupMode ? { mode: 'cleanup-plan', cloudWrites: 0, applyStatus: 'BLOCKED_AUTHORIZATION', actions: cleanup(input, JSON.parse(fs.readFileSync(options['--manifest'], 'utf8')), current) } : plan(input, current);
      if (options['--output']) {
        const permitted = path.resolve(__dirname, '../../output/jade-v2-1/B01');
        const target = path.resolve(options['--output']);
        if (target !== permitted && !target.startsWith(permitted + path.sep)) throw new Error('OUTPUT_SCOPE_REJECTED');
        fs.mkdirSync(target, { recursive: true });
        if (cleanupMode) fs.writeFileSync(path.join(target, 'cleanup-plan.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
        else {
          for (const name of ['plan', 'objects', 'conflicts', 'golden']) fs.writeFileSync(path.join(target, name + '.json'), JSON.stringify(result[name], null, 2) + '\n', 'utf8');
          fs.writeFileSync(path.join(target, 'summary.md'), '# B01 offline seed plan\n\n' + result.summary + '\n\nPlan SHA256: ' + result.planSha256 + '\n', 'utf8');
        }
        console.log(JSON.stringify({ mode: cleanupMode ? 'cleanup-plan' : 'dry-run', cloudWrites: 0, output: target, applyStatus: 'BLOCKED_AUTHORIZATION' }));
      } else console.log(JSON.stringify(result, null, 2));
    } catch (e) { console.error(['ISOLATION_REQUIRED', 'OUTPUT_SCOPE_REJECTED', 'MANIFEST_SCOPE_REJECTED', 'CLEANUP_FINGERPRINT_CONFLICT'].includes(e.message) ? e.message : 'INVALID_ARGUMENT'); process.exitCode = 2; }
  }
}
