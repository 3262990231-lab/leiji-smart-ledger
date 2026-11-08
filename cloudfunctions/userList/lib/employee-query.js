'use strict';
const crypto = require('crypto');
const rules = require('./context-v2');
const ROLES = ['staff', 'sales', 'finance'];
async function build(db, verdict) {
  const tenantId = verdict.tenantId;
  const [members, users, settings] = await Promise.all([
    rules.scan(db, 'tenant_memberships', { tenantId }), rules.scan(db, 'users', { tenant_id: tenantId }), rules.readDoc(db, 'tenant_settings', tenantId)
  ]);
  const items = [], linked = new Set();
  for (const m of members.filter((m) => !m.deleted && ROLES.includes(m.role))) {
    const bridge = users.filter((u) => !u.deleted && u.accountId && u.accountId === m.accountId);
    const account = await rules.readDoc(db, 'accounts', m.accountId);
    const ready = bridge.length === 1 && bridge[0].role === m.role && (bridge[0].is_active !== false) === (m.isActive !== false) && account && !account.deleted;
    if (ready) linked.add(bridge[0]._id);
    const displayName = account && account.personalProfile && account.personalProfile.displayName || bridge.length === 1 && bridge[0].nick_name || '';
    const memberId = String(m.memberId || m._id);
    items.push({ employeeRef: { kind: 'member', id: String(m._id) }, memberId, displayName, name: displayName,
      role: m.role, isActive: m.isActive !== false, syncState: ready ? 'ready' : 'conflict', version: rules.version(m.version),
      reason: ready ? null : 'MEMBERSHIP_SYNC_REQUIRED',
      capabilities: { canChangeRole: ready && verdict.role === 'admin' && memberId !== verdict.memberId, canSetActive: !!ready && memberId !== verdict.memberId } });
  }
  for (const u of users.filter((u) => !u.deleted && ROLES.includes(u.role) && !linked.has(u._id))) {
    items.push({ employeeRef: { kind: 'legacy', id: String(u._id) }, memberId: null, displayName: u.nick_name || '', name: u.nick_name || '',
      role: u.role, isActive: u.is_active !== false, syncState: 'legacy-unmapped', version: rules.version(u.version),
      reason: 'MEMBERSHIP_SYNC_REQUIRED', capabilities: { canChangeRole: false, canSetActive: false } });
  }
  items.sort((a, b) => (a.employeeRef.kind === b.employeeRef.kind ? a.employeeRef.id < b.employeeRef.id ? -1 : a.employeeRef.id > b.employeeRef.id ? 1 : 0 : a.employeeRef.kind === 'member' ? -1 : 1));
  const scopeVersion = rules.hashToken(rules.stable({ tenantId, generation: rules.version(settings && settings.employeeScopeVersion), items }));
  return { items, scopeVersion };
}
function sign(value, secret) { return crypto.createHmac('sha256', secret).update('employee-cursor:v1\0' + value).digest('hex'); }
async function page(db, event, verdict, secret) {
  const limit = event.limit == null ? 20 : event.limit;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) throw rules.error('INVALID_PARAM');
  if (!secret) throw rules.error('SECRET_UNAVAILABLE');
  const all = await build(db, verdict);
  let offset = 0;
  if (event.cursor) {
    const parts = String(event.cursor).split('.');
    const expected = sign(parts[0], secret);
    if (parts.length !== 2 || !/^[a-f0-9]{64}$/.test(parts[1]) || !crypto.timingSafeEqual(Buffer.from(parts[1], 'hex'), Buffer.from(expected, 'hex'))) throw rules.error('INVALID_PARAM');
    let c; try { c = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')); } catch (_) { throw rules.error('INVALID_PARAM'); }
    if (c.tenantId !== verdict.tenantId || c.filter !== 'employees' || !Number.isSafeInteger(c.offset) || c.offset < 0) throw rules.error('INVALID_PARAM');
    if (c.scopeVersion !== all.scopeVersion) throw rules.error('SCOPE_CHANGED');
    offset = c.offset;
  }
  const items = all.items.slice(offset, offset + limit);
  let nextCursor = null;
  if (offset + items.length < all.items.length) {
    const value = Buffer.from(JSON.stringify({ tenantId: verdict.tenantId, filter: 'employees', scopeVersion: all.scopeVersion, offset: offset + items.length })).toString('base64url');
    nextCursor = value + '.' + sign(value, secret);
  }
  return { contractRevision: '2.1', items, total: all.items.length, nextCursor, scopeVersion: all.scopeVersion, complete: true };
}
async function detail(db, ref, verdict) {
  if (!ref || !['member', 'legacy'].includes(ref.kind) || typeof ref.id !== 'string' || Object.keys(ref).some((k) => !['kind', 'id'].includes(k))) throw rules.error('INVALID_PARAM');
  const all = await build(db, verdict);
  const row = all.items.find((r) => r.employeeRef.kind === ref.kind && r.employeeRef.id === ref.id);
  if (!row) throw rules.error('NOT_FOUND');
  return { contractRevision: '2.1', ...row };
}
module.exports = { build, page, detail };
