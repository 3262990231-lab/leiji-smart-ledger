/**
 * confirm-v2 —— B07 确认/核销/券附属账纯函数（userList 侧）。
 *
 * 冻结口径（receipt-B07-start D4/D5/D7/D8 ＋ addendum 三条精化；API-04:114/129/134）：
 *   · 原子单元：主记录确认＋电子券核销（reserved→redeemed）＋券附属支出＋订单镜像＋幂等结果；
 *   · 券附属行：source_type=coupon、direction=expense、amountCents=券面、
 *     recordId/customerId/bookId/tenantId、confirmed=true、occurred_at 与主记录同期间；
 *     _id=coupon-expense:<recordId>（租户+record 唯一）；
 *   · version＝每次状态变更 +1（动态读→+1，不硬编码）；redeemed 事件键用变更后的目标 version；
 *   · 纸券：paperChecked=true 才可确认；金额取 paperEvidence.faceValueCents；
 *     不声称物理原券自动去重（按 orderId 防重复记账）。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const ERR = {
  INVALID_PARAM: 'INVALID_PARAM',
  NOT_FOUND: 'NOT_FOUND',
  FORBIDDEN: 'FORBIDDEN',
  VERSION_CONFLICT: 'VERSION_CONFLICT',
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
  COUPON_UNAVAILABLE: 'COUPON_UNAVAILABLE',
  COUPON_OWNER_MISMATCH: 'COUPON_OWNER_MISMATCH',
  PAPER_EVIDENCE_REQUIRED: 'PAPER_EVIDENCE_REQUIRED',
  PAPER_NOT_CHECKED: 'PAPER_NOT_CHECKED',
  LINKED_ENTRY_READONLY: 'LINKED_ENTRY_READONLY',
  RETRYABLE: 'RETRYABLE',
};

const COUPON_EXPENSE_PREFIX = 'coupon-expense:';
const WORK_BOOK_PREFIX = 'work:';

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

/** 附属账确定性 ID：coupon-expense:<recordId>（租户+record 唯一）。 */
function entryIdOf(recordId) {
  return COUPON_EXPENSE_PREFIX + String(recordId);
}

/** 分 → 元：定点字符串转数字（与 oilRecord/lib/complete-v2.js 同一算法）。 */
function yuanFromCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return Number(sign + whole + '.' + frac);
}

/** 行版本：缺字段按 1（旧行兼容）。 */
function versionOf(row) {
  return Number(row && row.version) || 1;
}

/** 券类型：'electronic' | 'paper' | null（其余值按无券处理，不猜测）。 */
function couponKindOf(record) {
  if (!record) return null;
  return record.couponType === 'electronic' || record.couponType === 'paper' ? record.couponType : null;
}

/** 券面额（分）：电子券读 couponAmountCents；纸券读 paperEvidence.faceValueCents。 */
function couponAmountOf(record) {
  if (!record) return 0;
  if (record.couponType === 'electronic') return Math.max(0, Math.round(Number(record.couponAmountCents) || 0));
  if (record.couponType === 'paper') {
    const face = record.paperEvidence && record.paperEvidence.faceValueCents;
    return Math.max(0, Math.round(Number(face) || 0));
  }
  return 0;
}

/** 核销事件幂等键：coupon_events:<couponId>:redeemed:<newVersion>（append-only）。 */
function redeemedEventKey(couponId, newVersion) {
  return 'coupon_events:' + String(couponId) + ':redeemed:' + String(newVersion);
}

function workBookIdOf(tenantId) {
  return WORK_BOOK_PREFIX + String(tenantId);
}

/** coupon_events 行（redeemed；actorAccountId 只存内部 ID）。 */
function buildRedeemedEventRow(input) {
  const key = redeemedEventKey(input.couponId, input.newVersion);
  return {
    tenantId: String(input.tenantId),
    couponId: String(input.couponId),
    orderId: input.orderId ? String(input.orderId) : null,
    eventType: 'redeemed',
    actorAccountId: String(input.actorAccountId || ''),
    at: String(input.nowIso),
    idempotencyKey: key,
  };
}

/** 券附属支出行（字段见文件头冻结清单；金额双写 cents 权威＋元镜像）。 */
function buildCouponExpenseRow(input) {
  return {
    tenant_id: String(input.tenantId),
    direction: 'expense',
    source_type: 'coupon',
    category_key: 'coupon',
    category_text: '代金券',
    amountCents: Number(input.couponCents),
    amount: yuanFromCents(input.couponCents),
    coupon_amount_cents: Number(input.couponCents),
    recordId: String(input.recordId),
    linked_main_record_id: String(input.recordId),
    customerId: input.customerId ? String(input.customerId) : null,
    bookId: String(input.bookId),
    occurred_at: input.occurredAt,
    confirmed: true,
    confirmed_at: String(input.nowIso),
    confirmed_by_name: String(input.operatorName || ''),
    confirmed_by_member_id: input.memberId || input.role,
    remark: '代金券支出（主记录 ' + String(input.recordId) + '）',
    version: 1,
    deleted: false,
    created_at: String(input.nowIso),
    updated_at: String(input.nowIso),
    created_by_name: String(input.operatorName || ''),
    created_by_role: input.role,
    created_by_member_id: input.memberId || input.role,
  };
}

/** 主记录确认补丁：version 动态 +1；附属 ID 互指（linked_entry_id）。 */
function buildRecordConfirmPatch(input) {
  return {
    confirmed: true,
    confirmed_at: String(input.nowIso),
    confirmed_by_name: String(input.operatorName || ''),
    confirmed_by_account_id: String(input.accountId || ''),
    version: Number(input.expectedVersion) + 1,
    linked_entry_id: input.entryId || null,
    updated_at: String(input.nowIso),
  };
}

/** 券核销补丁：reserved→redeemed；version 动态 +1（不硬编码 4）。 */
function buildCouponRedeemPatch(input) {
  return {
    status: 'redeemed',
    redeemedAt: String(input.nowIso),
    redeemedOrderId: input.orderId ? String(input.orderId) : null,
    version: Number(input.currentVersion) + 1,
    updatedAt: String(input.nowIso),
  };
}

module.exports = {
  ERR: ERR,
  COUPON_EXPENSE_PREFIX: COUPON_EXPENSE_PREFIX,
  sha256: sha256,
  entryIdOf: entryIdOf,
  yuanFromCents: yuanFromCents,
  versionOf: versionOf,
  couponKindOf: couponKindOf,
  couponAmountOf: couponAmountOf,
  redeemedEventKey: redeemedEventKey,
  workBookIdOf: workBookIdOf,
  buildRedeemedEventRow: buildRedeemedEventRow,
  buildCouponExpenseRow: buildCouponExpenseRow,
  buildRecordConfirmPatch: buildRecordConfirmPatch,
  buildCouponRedeemPatch: buildCouponRedeemPatch,
};

// LEDGER21_ADAPTER_BEGIN -- identical deployment copies; never import sibling functions.
function createLedgerDatabase(raw, context, cloud, functionName) {
  const crypto21 = require('crypto');
  const storage21 = new (require('async_hooks').AsyncLocalStorage)();
  const digest21 = value => crypto21.createHash('sha256').update(String(value)).digest('hex');
  const scopeId21 = tenant => 'ls21_' + digest21(tenant).slice(0, 40);
  const error21 = code => Object.assign(new Error(code), { code, __code: code, ledger21: true });
  const version21 = row => context.version(row && row.version);
  const financial21 = new Set(['oil_records', 'ledger_entries']);
  const scoped21 = new Set(['oil_records', 'ledger_entries', 'ledger_amendments']);
  const writes21 = new Set(['add', 'completeV2', 'updateLedgerMeta', 'updateRecord', 'addManual', 'updateManual',
    'confirmManual', 'remove', 'settleDebt', 'confirmRecord', 'confirmRecordV2', 'updatePendingV2',
    'createAmendment', 'updateAmendment', 'confirmAmendment', 'withdrawAmendment']);
  async function get21(database, collection, id) {
    try { return (await database.collection(collection).doc(String(id)).get()).data || null; }
    catch (e) {
      if (/document.*(not exist|not found)/i.test(e.message || '') || e.code === 'DATABASE_DOCUMENT_NOT_EXIST') return null;
      throw e;
    }
  }
  const first21 = async (collection, condition) => ((await raw.collection(collection).where(condition).limit(1).get()).data || [])[0] || null;
  async function actor21(event) {
    if (event.schemaVersion === 2) {
      if (!context.isValidTokenFormat(event.contextToken)) return null;
      const session = await first21('account_sessions', { kind: 'context', tokenHash: context.hashToken(event.contextToken) });
      if (!session) return null;
      const membership = session.identity === 'user' ? await first21('tenant_memberships', { memberId: session.memberId }) : null;
      const entitlement = session.identity === 'owner' ? await first21('owner_entitlements', { accountId: session.accountId, tenantId: session.tenantId }) : null;
      return { tenant: session.tenantId, session, membership, entitlement, accountId: session.accountId,
        role: session.identity === 'owner' ? 'admin' : session.role };
    }
    const wx = cloud.getWXContext();
    if (!wx.OPENID) return null;
    const user = await first21('users', { _openid: wx.OPENID });
    return user ? { tenant: user.tenant_id || 'leicheng', legacy: user, accountId: user.accountId || null, role: user.role } : null;
  }
  async function authorize21(tx, state, count) {
    const actor = state.actor;
    if (!actor || !actor.tenant) throw error21(state.event.schemaVersion === 2 ? 'CONTEXT_EXPIRED' : 'FORBIDDEN');
    const read = async (collection, id) => { count(); return get21(tx, collection, id); };
    if (actor.session) {
      const session = await read('account_sessions', actor.session._id);
      const account = await read('accounts', actor.accountId);
      const membership = actor.membership ? await read('tenant_memberships', actor.membership._id) : null;
      const entitlement = actor.entitlement ? await read('owner_entitlements', actor.entitlement._id) : null;
      const verdict = context.verifyContextRecord({ record: session, account, membership, entitlement, now: Date.now() });
      if (!verdict.ok || verdict.tenantId !== actor.tenant || verdict.role !== actor.role) throw error21('CONTEXT_EXPIRED');
      if (session.grantId) {
        const grant = await read('account_device_grants', session.grantId);
        if (!grant || grant.status !== 'active' || grant.accountId !== actor.accountId ||
          context.version(grant.securityVersion) !== context.version(account.securityVersion)) throw error21('CONTEXT_EXPIRED');
      }
    } else {
      const user = await read('users', actor.legacy._id);
      if (!user || user.deleted === true || user.is_active === false || user.role !== actor.role ||
        (user.tenant_id || 'leicheng') !== actor.tenant) throw error21('FORBIDDEN');
      if (user.accountId) {
        const account = await read('accounts', user.accountId);
        if (!account || account.status !== 'active' || account.deleted === true) throw error21('FORBIDDEN');
      }
    }
    if ((functionName === 'ledgerList' && !['admin', 'finance'].includes(actor.role)) ||
      (functionName === 'userList' && !['admin', 'finance'].includes(actor.role)) ||
      (functionName === 'userList' && !actor.session && actor.role !== 'admin')) throw error21('FORBIDDEN');
    return actor;
  }
  function data21(value) {
    if (value instanceof Date) return new Date(value.getTime());
    if (Array.isArray(value)) return value.map(data21);
    if (value && typeof value === 'object') {
      if (value.__serverDate) return new Date();
      const out = {}; Object.keys(value).forEach(key => { if (key !== '_id' && value[key] !== undefined) out[key] = data21(value[key]); });
      return out;
    }
    return value;
  }
  function txn21(tx, state) {
    let operations = 0, authorized = false;
    let scopeRow = null;
    const count = () => { if (++operations > 90) throw error21('AGGREGATION_INCOMPLETE'); };
    async function touch() {
      if (!authorized) {
        await authorize21(tx, state, count);
        count(); scopeRow = await get21(tx, 'stat_aggregates', scopeId21(state.actor.tenant));
        if ((Number(scopeRow && scopeRow.ledgerScopeVersion) || 0) !== state.scopeVersion) throw error21('SCOPE_CHANGED');
        authorized = true;
      }
      const next = (Number(scopeRow && scopeRow.ledgerScopeVersion) || 0) + 1;
      if (!Number.isSafeInteger(next)) throw error21('AGGREGATION_INCOMPLETE');
      scopeRow = { kind: 'ledger-scope-v21', tenantId: state.actor.tenant, ledgerScopeVersion: next, updatedAt: Date.now() };
      count(); await tx.collection('stat_aggregates').doc(scopeId21(state.actor.tenant)).set({ data: scopeRow });
      return next;
    }
    async function revision(collection, id, row, scopeVersion, baseline) {
      if (!row) return;
      const source = collection === 'oil_records' ? 'oil_record' : 'ledger_entry';
      const key = 'rev21_' + digest21(context.stable([state.actor.tenant, source, id, version21(row)])).slice(0, 48);
      count(); const prior = await get21(tx, 'ledger_revisions', key);
      if (prior) { if (!baseline) throw error21('VERSION_CONFLICT'); return; }
      const record = { tenantId: state.actor.tenant, bookId: row.bookId || 'work:' + state.actor.tenant,
        recordRef: { source, id }, version: version21(row), scopeVersion, snapshot: data21(row), baseline: !!baseline,
        appliedAt: Date.now(), actorAccountId: state.actor.accountId || null, action: state.event.action,
        clientRequestId: state.event.clientRequestId || null };
      if (Buffer.byteLength(JSON.stringify(record)) > 512 * 1024) throw error21('AGGREGATION_INCOMPLETE');
      count(); await tx.collection('ledger_revisions').doc(key).set({ data: record });
    }
    async function invalidate(collection, before, after, scopeVersion) {
      if (!financial21.has(collection)) return;
      const periods = new Map();
      [before, after].filter(Boolean).forEach(row => {
        const at = row.recorded_at || row.occurred_at;
        const ms = new Date(at).getTime();
        if (!Number.isFinite(ms)) return;
        const month = new Date(ms + 8 * 3600000).toISOString().slice(0, 7);
        const bookId = row.bookId || 'work:' + state.actor.tenant;
        [[ 'month', month ], [ 'year', month.slice(0, 4) ]].forEach(([periodType, period]) => {
          const key = context.stable([state.actor.tenant, bookId, periodType, period]);
          periods.set(key, { tenantId: state.actor.tenant, bookId, periodType, period });
        });
      });
      for (const [key, period] of periods) {
        count(); await tx.collection('stat_aggregates').doc('li21_' + digest21(key).slice(0, 40)).set({ data: Object.assign(period,
          { kind: 'ledger-invalidation-v21', dirtyVersion: scopeVersion, invalidatedAt: Date.now(), customerContributions: true,
            ranking: true, customerIds: [before && (before.customerId || before.store_id), after && (after.customerId || after.store_id)].filter(Boolean) }) });
      }
    }
    function collectionProxy(name) {
      const collection = tx.collection(name);
      return new Proxy(collection, { get(target, property) {
        if (property === 'where' || property === 'add') return () => { throw error21('AGGREGATION_INCOMPLETE'); };
        if (property !== 'doc') { const value = target[property]; return typeof value === 'function' ? value.bind(target) : value; }
        return id => {
          const document = collection.doc(String(id));
          return new Proxy(document, { get(doc, method) {
            if (method === 'get') return async () => { count(); return doc.get(); };
            if (!['set', 'update', 'remove', 'delete'].includes(method)) { const value = doc[method]; return typeof value === 'function' ? value.bind(doc) : value; }
            return async options => {
              if (method === 'remove' || method === 'delete') throw error21('FORBIDDEN');
              if (!scoped21.has(name)) { count(); return doc[method](options); }
              if (!options || !options.data || typeof options.data !== 'object') throw error21('INVALID_PARAM');
              count(); const before = await get21(tx, name, id);
              const patch = data21(options.data);
              if (method === 'update' && !before) throw error21('NOT_FOUND');
              const after = method === 'update' ? Object.assign({}, data21(before), patch) : patch;
              const tenant = after.tenant_id || after.tenantId;
              if (tenant !== state.actor.tenant || (before && (before.tenant_id || before.tenantId) !== tenant)) throw error21('NOT_FOUND');
              if (financial21.has(name)) {
                if (before && before.confirmed !== false && ['updateManual', 'updateLedgerMeta', 'updateRecord'].includes(state.event.action)) throw error21('CORRECTION_REQUIRED');
                if (before && before.source_type === 'coupon' && !['confirmRecordV2', 'confirmAmendment'].includes(state.event.action)) throw error21('LINKED_ENTRY_READ_ONLY');
                if (after.deleted === true && ((after.couponAmountCents || 0) > 0 || after.source_type === 'coupon' || after.source_type === 'debt_settlement')) throw error21('LINKED_ENTRY_READ_ONLY');
                const next = before ? version21(before) + 1 : 1;
                if (patch.version !== undefined && patch.version !== next) throw error21('VERSION_CONFLICT');
                after.version = next;
              }
              const scopeVersion = await touch();
              if (financial21.has(name)) {
                await revision(name, String(id), before, scopeVersion - 1, true);
                after.ledgerManagedVersion = '2.1';
                await revision(name, String(id), after, scopeVersion, false);
              }
              count(); const result = await doc[method]({ data: after });
              await invalidate(name, before, after, scopeVersion);
              return result;
            };
          } });
        };
      } });
    }
    return { collection: collectionProxy,
      ledger21: { touch, getScopeVersion: () => scopeRow ? scopeRow.ledgerScopeVersion : state.scopeVersion,
        pointer: async (name, id, patch) => { await touch(); count(); return tx.collection(name).doc(String(id)).update({ data: patch }); } } };
  }
  const database = Object.create(raw);
  database.serverDate = () => new Date();
  database.runTransaction = async callback => {
    const state = storage21.getStore();
    if (!state) return raw.runTransaction(callback); // B01 member/profile transactions are not ledger writes.
    if (!state.actor) throw error21('CONTEXT_EXPIRED');
    if (state.activeTx) return callback(state.activeTx);
    return raw.runTransaction(tx => {
      const activeTx = txn21(tx, state);
      return storage21.run(Object.assign({}, state, { activeTx }), () => callback(activeTx));
    });
  };
  database.collection = name => {
    const collection = raw.collection(name);
    const active = storage21.getStore();
    if (active && active.activeTx) {
      return new Proxy(collection, { get(target, property) {
        if (property === 'doc') return id => active.activeTx.collection(name).doc(String(id));
        if (property === 'add') return async options => {
          const id = 'lr21_' + crypto21.randomBytes(20).toString('hex');
          await active.activeTx.collection(name).doc(id).set(options); return { _id: id };
        };
        if (['update', 'remove', 'delete'].includes(property)) return () => { throw error21('FORBIDDEN'); };
        const value = target[property]; return typeof value === 'function' ? value.bind(target) : value;
      } });
    }
    if (!scoped21.has(name)) return collection;
    return new Proxy(collection, { get(target, property) {
      if (property === 'doc') return id => {
        const document = target.doc(String(id));
        return new Proxy(document, { get(doc, method) {
          if (['set', 'update'].includes(method)) return options => database.runTransaction(tx => tx.collection(name).doc(String(id))[method](options));
          if (method === 'remove' || method === 'delete') return () => { throw error21('FORBIDDEN'); };
          const value = doc[method]; return typeof value === 'function' ? value.bind(doc) : value;
        } });
      };
      if (property === 'add') return async options => {
        const id = 'lr21_' + crypto21.randomBytes(20).toString('hex');
        await database.runTransaction(tx => tx.collection(name).doc(id).set(options)); return { _id: id };
      };
      if (['update', 'remove', 'delete'].includes(property)) return () => { throw error21('FORBIDDEN'); };
      const value = target[property]; return typeof value === 'function' ? value.bind(target) : value;
    } });
  };
  database.withRequest = async (event, callback) => {
    if (!writes21.has(event.action)) return callback();
    const actor = await actor21(event);
    const scope = actor && actor.tenant ? await get21(raw, 'stat_aggregates', scopeId21(actor.tenant)) : null;
    return storage21.run({ event, actor, scopeVersion: Number(scope && scope.ledgerScopeVersion) || 0 }, callback);
  };
  database.ledger21 = { scopeId: scopeId21, get: get21, error: error21, raw, version: version21 };
  return database;
}
// LEDGER21_ADAPTER_END
module.exports.createLedgerDatabase = createLedgerDatabase;
