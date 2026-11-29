'use strict';

const debtState = require('./debt-state');

const DEBT_WRITE_FIELDS = new Set([
  'receivableAmountCents', 'paidAmountCents', 'debtAmountCents', 'couponAmountCents',
  'confirmed', 'deleted', 'customerId', 'storeId', 'userOpenid', 'user_openid',
]);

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
    'correctRecord', 'createAmendment', 'updateAmendment', 'confirmAmendment', 'withdrawAmendment']);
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
      actor.actorName = account && account.personalProfile && account.personalProfile.displayName
        ? String(account.personalProfile.displayName) : (actor.role === 'admin' ? '老板' : '财务');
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
      actor.actorName = String(user.nick_name || (actor.role === 'admin' ? '老板' : actor.role || '内部人员'));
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
        appliedAt: Date.now(), actorAccountId: state.actor.accountId || null,
        actorName: state.actor.actorName || (state.actor.role === 'admin' ? '老板' : '财务'),
        actorRole: state.actor.role || '', action: state.event.action,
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
                if (before && before.source_type === 'coupon' && !['confirmRecordV2', 'confirmAmendment', 'correctRecord'].includes(state.event.action)) throw error21('LINKED_ENTRY_READ_ONLY');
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

const context21 = require('./context-v2');
const crypto = require('crypto');
const ACTIONS = ['correctRecord', 'updatePendingV2', 'createAmendment', 'getAmendment', 'updateAmendment', 'confirmAmendment', 'withdrawAmendment'];
const CORRECTION_LOG_MAX = 200;
let failpoint21 = null;
let paperVerifier21 = null; // Trusted server adapter only; never read a verifier or authority from a request.
const err21 = code => Object.assign(new Error(code), { code, __code: code, ledger21: true });
const hash21 = x => crypto.createHash('sha256').update(String(x)).digest('hex');
const version21 = row => context21.version(row && row.version);
function cents21(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value == null ? 0 : value));
  if (!match) throw err21('INVALID_PARAM');
  const cents = BigInt(match[1]) * 100n + BigInt(((match[2] || '') + '00').slice(0, 2));
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw err21('INVALID_PARAM');
  return Number(cents);
}
function amount21(value, positive) {
  if (!Number.isSafeInteger(value) || value < (positive ? 1 : 0) || value > 100000000) throw err21('INVALID_PARAM');
  return value;
}
function sum21(values) {
  const sum = values.reduce((a, x) => a + BigInt(x), 0n);
  if (sum > BigInt(Number.MAX_SAFE_INTEGER) || sum < 0n) throw err21('RELATED_DEBT_CONFLICT');
  return Number(sum);
}
const money21 = row => row.amountCents == null ? cents21(row.amount) : amount21(row.amountCents, false);
const collection21 = source => source === 'oil_record' ? 'oil_records' : source === 'ledger_entry' ? 'ledger_entries' : null;
const confirmed21 = (source, row) => source === 'oil_record' ? row.confirmed !== false : row.confirmed === true;
const book21 = (row, tenant) => row.bookId || 'work:' + tenant;
function ref21(ref) {
  if (!ref || typeof ref !== 'object' || Array.isArray(ref) || Object.keys(ref).some(k => !['source', 'id'].includes(k)) ||
    !collection21(ref.source) || typeof ref.id !== 'string' || !ref.id || ref.id.length > 128) throw err21('INVALID_PARAM');
  return { source: ref.source, id: ref.id };
}
function view21(ref, row) {
  const oil = ref.source === 'oil_record';
  const paid = oil ? cents21(row.paid_amount) : 0;
  const debt = oil ? cents21(row.debt_amount) : 0;
  const coupon = oil ? amount21(row.couponAmountCents || 0, false) : row.source_type === 'coupon' ? money21(row) : 0;
  const splitReceivable = sum21([paid, debt, coupon]);
  const storedReceivable = Number(row.receivableAmountCents);
  const receivable = oil
    ? (Number.isSafeInteger(storedReceivable) && storedReceivable > 0 && storedReceivable >= splitReceivable
      ? storedReceivable : splitReceivable)
    : 0;
  const amount = oil ? sum21([paid, coupon]) : money21(row);
  return { recordRef: ref, version: version21(row), confirmed: confirmed21(ref.source, row),
    direction: oil ? 'income' : row.direction, category: { key: row.category_key || 'fuel', text: row.category_text || '加油' },
    amountCents: amount, paidAmountCents: paid, debtAmountCents: debt, couponAmountCents: coupon,
    receivableAmountCents: receivable, consumptionCents: oil ? receivable : 0,
    incomeCents: oil || row.direction !== 'expense' ? amount : 0, expenseCents: !oil && row.direction === 'expense' ? amount : 0,
    actualLitres: oil ? (row.actualLitres == null ? (row.amount == null ? null : row.amount) : row.actualLitres) : null,
    actualPaymentMethods: row.actualPaymentMethods || (row.pay_method && row.pay_method !== 'credit' ? [row.pay_method] : []),
    occurredAt: new Date(row.recorded_at || row.occurred_at).toISOString(), remark: row.remark || '',
    remarkFileIds: Array.isArray(row.remarkFileIds) ? row.remarkFileIds.map(String).slice(0, 5) : [],
    couponType: row.couponType || null, couponId: row.couponId || null,
    paperEvidence: row.paperEvidence ? { fileIds: row.paperEvidence.fileIds || [], faceValueCents: row.paperEvidence.faceValueCents, remark: row.paperEvidence.remark || '' } : null };
}
function fields21(ref, row) {
  if (ref.source === 'oil_record') {
    if (!row.request_id && !row.operator_openid && !row.operator_account_id && !row.operatorAccountId &&
      !cents21(row.paid_amount) && !cents21(row.debt_amount) && !row.couponType) return [];
    return ['receivableAmountCents', 'paidAmountCents', 'debtAmountCents', 'actualLitres', 'actualPaymentMethods', 'occurredAt', 'category', 'remark', 'remarkFileIds']
      .concat(row.couponType === 'paper' ? ['paperEvidence'] : []);
  }
  if (row.source_type === 'manual') return ['direction', 'category', 'amountCents', 'occurredAt', 'remark', 'remarkFileIds'];
  if (row.source_type === 'debt_settlement') return ['amountCents', 'occurredAt', 'remark', 'actualPaymentMethods', 'remarkFileIds'];
  return [];
}
function paper21(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).some(k => !['fileIds','faceValueCents','remark'].includes(k)) ||
    !Array.isArray(raw.fileIds) || raw.fileIds.length < 1 || raw.fileIds.length > 5 || new Set(raw.fileIds).size !== raw.fileIds.length ||
    raw.fileIds.some(x => typeof x !== 'string' || !/^cloud:\/\//.test(x))) throw err21('PAPER_RECHECK_REQUIRED');
  amount21(raw.faceValueCents, true);
  if (raw.remark != null && (typeof raw.remark !== 'string' || Array.from(raw.remark).length > 200)) throw err21('INVALID_PARAM');
  return { fileIds: raw.fileIds.slice(), faceValueCents: raw.faceValueCents, remark: raw.remark || '' };
}
function proposed21(ref, row, base, patch) {
  const fields = fields21(ref, row);
  if (!patch || typeof patch !== 'object' || Array.isArray(patch) || !Object.keys(patch).length || Object.keys(patch).some(k => !fields.includes(k))) throw err21('INVALID_PARAM');
  const next = Object.assign({}, base);
  for (const [key, value] of Object.entries(patch)) {
    if (['receivableAmountCents','paidAmountCents','debtAmountCents','amountCents'].includes(key)) {
      amount21(value, key === 'amountCents' || key === 'receivableAmountCents');
    }
    if (key === 'direction' && !['income','expense'].includes(value)) throw err21('INVALID_PARAM');
    if (key === 'remark' && (typeof value !== 'string' || Array.from(value).length > 200)) throw err21('INVALID_PARAM');
    if (key === 'remarkFileIds' && (!Array.isArray(value) || value.length > 5 ||
      value.some(x => typeof x !== 'string' || !/^cloud:\/\//.test(x)) || new Set(value).size !== value.length)) throw err21('INVALID_PARAM');
    if (key === 'occurredAt' && (typeof value !== 'string' || !Number.isFinite(new Date(value).getTime()))) throw err21('INVALID_PARAM');
    if (key === 'actualLitres' && (typeof value !== 'number' || !(value > 0) || value > 1000000 || !Number.isInteger(value * 1000))) throw err21('INVALID_PARAM');
    if (key === 'actualPaymentMethods' && (!Array.isArray(value) || value.some(x => !['cash','wechat','bank','transfer'].includes(x)) || new Set(value).size !== value.length)) throw err21('INVALID_PARAM');
    if (key === 'category') {
      if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !['key','text'].includes(k)) ||
        !['transport','purchase','fuel','loss','reimbursement','travel','stove','deposit','oil_barrel','other'].includes(value.key) ||
        typeof value.text !== 'string' || !value.text.trim() || Array.from(value.text).length > 20) throw err21('INVALID_PARAM');
    }
    next[key] = key === 'paperEvidence' ? paper21(value) : value;
  }
  if (ref.source === 'oil_record') {
    next.couponAmountCents = row.couponType === 'paper' ? paper21(next.paperEvidence).faceValueCents : row.couponAmountCents || 0;
    const hasReceivable = Object.prototype.hasOwnProperty.call(patch, 'receivableAmountCents');
    const hasPaid = Object.prototype.hasOwnProperty.call(patch, 'paidAmountCents');
    const hasDebt = Object.prototype.hasOwnProperty.call(patch, 'debtAmountCents');
    const hasPaper = Object.prototype.hasOwnProperty.call(patch, 'paperEvidence');
    if (hasReceivable) {
      const paidAndCoupon = sum21([next.paidAmountCents, next.couponAmountCents]);
      if (paidAndCoupon > next.receivableAmountCents) throw err21('INVALID_PARAM');
      next.debtAmountCents = next.receivableAmountCents - paidAndCoupon;
      if (hasDebt && patch.debtAmountCents !== next.debtAmountCents) throw err21('INVALID_PARAM');
    } else if (hasDebt) {
      // 旧客户端的 paid+debt 兼容路径：把原欠款视为手工输入，再派生应收。
      next.receivableAmountCents = sum21([next.paidAmountCents, next.debtAmountCents, next.couponAmountCents]);
      if (!next.receivableAmountCents) throw err21('INVALID_PARAM');
    } else if (hasPaid || hasPaper) {
      // R5：只改实收/券时，应收保持原值，欠款由服务端重新计算。
      amount21(next.receivableAmountCents, true);
      const paidAndCoupon = sum21([next.paidAmountCents, next.couponAmountCents]);
      if (paidAndCoupon > next.receivableAmountCents) throw err21('INVALID_PARAM');
      next.debtAmountCents = next.receivableAmountCents - paidAndCoupon;
    }
    next.consumptionCents = next.receivableAmountCents;
    next.incomeCents = sum21([next.paidAmountCents, next.couponAmountCents]);
    next.amountCents = next.incomeCents;
    if (!next.consumptionCents || (next.paidAmountCents > 0 && !next.actualPaymentMethods.length)) throw err21('INVALID_PARAM');
  }
  return next;
}
function patch21(ref, proposed) {
  const patch = { occurred_at: new Date(proposed.occurredAt), remark: proposed.remark,
    remarkFileIds: proposed.remarkFileIds, actualPaymentMethods: proposed.actualPaymentMethods, updated_at: new Date() };
  if (ref.source === 'oil_record') {
    delete patch.occurred_at;
    Object.assign(patch, { paid_amount: proposed.paidAmountCents / 100, debt_amount: proposed.debtAmountCents / 100,
      receivableAmountCents: proposed.receivableAmountCents, receivable_amount: proposed.receivableAmountCents / 100,
      recorded_at: new Date(proposed.occurredAt), couponAmountCents: proposed.couponAmountCents,
      actualLitres: proposed.actualLitres, amount: proposed.actualLitres, paperEvidence: proposed.paperEvidence,
      category_key: proposed.category.key, category_text: proposed.category.text });
  } else Object.assign(patch, { amountCents: proposed.amountCents, amount: proposed.amountCents / 100,
    direction: proposed.direction, category_key: proposed.category.key, category_text: proposed.category.text });
  return patch;
}
function auditFields21(ref, row) {
  if (ref.source === 'oil_record') {
    return ['receivableAmountCents', 'paidAmountCents', 'couponAmountCents', 'debtAmountCents',
      'actualLitres', 'actualPaymentMethods', 'occurredAt', 'category', 'remark', 'remarkFileIds', 'paperEvidence'];
  }
  if (row.source_type === 'debt_settlement') return ['amountCents', 'occurredAt', 'remark', 'actualPaymentMethods', 'remarkFileIds'];
  return ['direction', 'category', 'amountCents', 'occurredAt', 'remark', 'remarkFileIds'];
}
function roleText21(role) {
  return role === 'admin' ? '老板' : role === 'finance' ? '财务' : String(role || '内部人员');
}
function auditChanges21(ref, row, before, after, ctx, event) {
  const at = new Date();
  const actorName = ctx.actorName || roleText21(ctx.role);
  return auditFields21(ref, row).filter(field => context21.stable(before[field]) !== context21.stable(after[field]))
    .map(field => ({
      field,
      from: before[field] === undefined ? null : before[field],
      to: after[field] === undefined ? null : after[field],
      at,
      by_name: actorName,
      by_role: ctx.role,
      by_account_id: ctx.accountId || '',
      by_member_id: ctx.memberId || '',
      request_id: event.clientRequestId || '',
      action: event.action || 'correctRecord',
    }));
}
function checkpoint21(stage) { if (failpoint21 === stage) throw err21('RETRYABLE'); }
async function scan21(db, collection, where, max = 20000) {
  const rows = []; let last = '';
  while (true) {
    const query = Object.assign({}, where, last ? { _id: db.command.gt(last) } : {});
    const page = (await db.collection(collection).where(query).orderBy('_id','asc').limit(100).get()).data || [];
    rows.push(...page);
    if (rows.length > max) throw err21('AGGREGATION_INCOMPLETE');
    if (page.length < 100) return rows;
    const next = String(page[page.length - 1]._id);
    if (next <= last) throw err21('SCOPE_CHANGED');
    last = next;
  }
}
function service21(db, ctx) {
  const get = (collection, id, database = db) => db.ledger21.get(database, collection, id);
  async function load(ref, bookId, database = db) {
    ref = ref21(ref);
    const row = await get(collection21(ref.source), ref.id, database);
    if (!row || row.deleted === true || row.tenant_id !== ctx.tenantId || book21(row, ctx.tenantId) !== bookId) throw err21('NOT_FOUND');
    return row;
  }
  async function detail(ref, bookId) {
    const row = await load(ref, bookId);
    const allowedFields = fields21(ref, row);
    let linkedMainRef = null;
    if (row.source_type === 'coupon' || row.source_type === 'debt') {
      const id = row.linked_main_record_id || row.recordId;
      if (id) { const main = await load({ source: 'oil_record', id }, bookId); if (main) linkedMainRef = { source: 'oil_record', id }; }
    }
    const confirmed = confirmed21(ref.source, row);
    const editable = allowedFields.length > 0;
    return { contractRevision: '2.1', recordRef: ref, version: version21(row), confirmed, allowedFields,
      view: view21(ref, row), linkedMainRef, activeAmendment: null,
      capabilities: { canCorrect: editable, canEditPending: editable && !confirmed,
        canCreateAmendment: false, canConfirm: editable && !confirmed,
        canConfirmAmendment: false, canWithdrawAmendment: false, editViaMain: !!linkedMainRef,
        reason: editable ? null : linkedMainRef ? 'LINKED_ENTRY_READ_ONLY' : 'RELATED_DEBT_CONFLICT' } };
  }
  async function debtPlan(ref, row, proposed) {
    if (ref.source !== 'oil_record' && row.source_type !== 'debt_settlement') return null;
    const customerId = row.customerId || (ref.source === 'ledger_entry' ? row.store_id : null);
    const customers = customerId ? [await get('users', customerId)] :
      (await db.collection('users').where({ tenant_id: ctx.tenantId, _openid: row.user_openid }).limit(2).get()).data || [];
    if (customers.length !== 1 || !customers[0] || customers[0].deleted === true || customers[0].tenant_id !== ctx.tenantId) throw err21('RELATED_DEBT_CONFLICT');
    const customer = customers[0];
    const orders = (await scan21(db, 'oil_records', { tenant_id: ctx.tenantId, user_openid: customer._openid })).filter(x => x.deleted !== true && x.confirmed !== false);
    const repayments = (await scan21(db, 'ledger_entries', { tenant_id: ctx.tenantId, source_type: 'debt_settlement' }))
      .filter(x => x.deleted !== true && x.confirmed === true && (x.customerId || x.store_id) === customer._id);
    const settled = cents21(customer.debt_settled_total);
    const sumPaid = sum21(repayments.map(money21));
    if (settled !== sumPaid) throw err21('RELATED_DEBT_CONFLICT');
    if (orders.filter(x => cents21(x.debt_amount) > 0).length > 1 && repayments.some(x => !x.relatedRecordId)) throw err21('RELATED_DEBT_CONFLICT');
    let debt = sum21(orders.map(x => ref.source === 'oil_record' && x._id === ref.id ? proposed.debtAmountCents : cents21(x.debt_amount)));
    const nextSettled = ref.source === 'ledger_entry' ? sumPaid - money21(row) + proposed.amountCents : sumPaid;
    if (!Number.isSafeInteger(nextSettled) || nextSettled < 0 || nextSettled > debt) throw err21('RELATED_DEBT_CONFLICT');
    if (ref.source === 'oil_record' && repayments.some(x => x.relatedRecordId === ref.id) &&
      sum21(repayments.filter(x => x.relatedRecordId === ref.id).map(money21)) > proposed.debtAmountCents) throw err21('RELATED_DEBT_CONFLICT');
    return { customer, settled, nextSettled, relatedIds: repayments.map(x => x._id) };
  }
  async function apply(tx, ref, row, proposed, expected, plan, options) {
    const current = await load(ref, book21(row, ctx.tenantId), tx);
    if (version21(current) !== expected) throw err21('AMENDMENT_STALE');
    if (plan) {
      const customer = await get('users', plan.customer._id, tx);
      if (!customer || customer.tenant_id !== ctx.tenantId || cents21(customer.debt_settled_total) !== plan.settled) throw err21('RELATED_DEBT_CONFLICT');
      if (plan.nextSettled !== plan.settled) {
        await tx.collection('users').doc(customer._id).update({ data: { debt_settled_total: plan.nextSettled / 100, updated_at: new Date() } });
      }
    }
    checkpoint21('after-debt');
    const patch = patch21(ref, proposed);
    const before = view21(ref, current);
    const changes = auditChanges21(ref, current, before, proposed, ctx, { clientRequestId: options && options.clientRequestId });
    if (!changes.length) throw err21('INVALID_PARAM');
    const touchOpenids = new Set();
    if (plan && plan.nextSettled !== plan.settled && current.confirmed !== false) {
      touchOpenids.add(plan.customer._openid);
    }
    if (ref.source === 'oil_record' && current.confirmed !== false &&
        changes.some(change => DEBT_WRITE_FIELDS.has(change.field))) {
      touchOpenids.add(current.user_openid);
    }
    const logField = ref.source === 'oil_record' ? 'ledger_change_logs' : 'change_logs';
    patch[logField] = (current[logField] || []).concat(changes).slice(-CORRECTION_LOG_MAX);
    if (options && options.clearActiveAmendment && current.activeAmendmentId) patch.activeAmendmentId = null;
    if (ref.source === 'oil_record' && current.request_id) {
      const request = await get('requests', current.request_id, tx);
      if (!request || request.tenant_id !== ctx.tenantId || request.user_openid !== current.user_openid) throw err21('NOT_FOUND');
      await tx.collection('requests').doc(request._id).update({ data: { paid_amount: patch.paid_amount, debt_amount: patch.debt_amount,
        receivableAmountCents: proposed.receivableAmountCents, receivable_amount: proposed.receivableAmountCents / 100,
        couponAmountCents: proposed.couponAmountCents, actualLitres: proposed.actualLitres, confirmed: current.confirmed !== false,
        version: version21(request) + 1, updated_at: new Date() } });
    }
    checkpoint21('after-mirror');
    if (ref.source === 'oil_record' && current.confirmed !== false && current.couponType) {
      const id = 'coupon-expense:' + ref.id;
      const auxiliary = await get('ledger_entries', id, tx);
      if (!auxiliary || auxiliary.tenant_id !== ctx.tenantId || auxiliary.source_type !== 'coupon' ||
        (auxiliary.linked_main_record_id || auxiliary.recordId) !== ref.id) throw err21('LINKED_ENTRY_READ_ONLY');
      await tx.collection('ledger_entries').doc(id).update({ data: { amountCents: proposed.couponAmountCents, amount: proposed.couponAmountCents / 100,
        occurred_at: new Date(proposed.occurredAt), updated_at: new Date() } });
    }
    checkpoint21('after-entry');
    await tx.collection(collection21(ref.source)).doc(ref.id).update({ data: patch });
    let debtRevision = null;
    for (const userOpenid of touchOpenids) {
      const touched = await debtState.touchDebtState(
        tx, ctx.tenantId, userOpenid, Date.now(),
        'ledgerList.' + String(options && options.action || 'correctRecord')
      );
      debtRevision = touched.revision;
    }
    checkpoint21('after-record'); checkpoint21('after-revision'); checkpoint21('after-invalidation');
    return { recordVersion: expected + 1, relatedIds: plan ? plan.relatedIds : [],
      changedFields: changes.map(change => change.field), debtRevision: debtRevision };
  }
  async function execute(action, event) {
    if (['createAmendment', 'getAmendment', 'updateAmendment', 'confirmAmendment', 'withdrawAmendment'].includes(action)) {
      throw err21('FEATURE_RETIRED');
    }
    const common = ['contextToken','clientRequestId'];
    const allowed = { correctRecord: ['bookId','recordRef','expectedVersion','patch','paperChecked'],
      updatePendingV2: ['bookId','recordRef','expectedVersion','patch'], createAmendment: ['bookId','recordRef','expectedRecordVersion','patch','reason'],
      getAmendment: ['amendmentId'], updateAmendment: ['amendmentId','expectedDraftVersion','patch','reason'],
      confirmAmendment: ['amendmentId','expectedDraftVersion','expectedRecordVersion','paperChecked'], withdrawAmendment: ['amendmentId','expectedDraftVersion'] };
    if (context21.invalidFields(event, common.concat(allowed[action] || [])).length) throw err21('INVALID_PARAM');
    if (action !== 'getAmendment' && !context21.validRequestId(event.clientRequestId)) throw err21('INVALID_PARAM');
    for (const key of ['expectedVersion','expectedRecordVersion','expectedDraftVersion']) {
      if ((allowed[action] || []).includes(key) && (!Number.isSafeInteger(event[key]) || event[key] < 1)) throw err21('INVALID_PARAM');
    }
    if (action === 'correctRecord' && event.paperChecked !== undefined && typeof event.paperChecked !== 'boolean') throw err21('INVALID_PARAM');
    if (['createAmendment','updateAmendment'].includes(action) &&
      (typeof event.reason !== 'string' || !event.reason.trim() || Array.from(event.reason).length > 200)) throw err21('INVALID_PARAM');
    const payload = Object.fromEntries((allowed[action] || []).filter(k => event[k] !== undefined).map(k => [k, event[k]]));
    const requestHash = hash21(context21.stable(payload));
    const keyId = 'amrk21_' + hash21(context21.stable([ctx.tenantId, ctx.accountId, action, event.clientRequestId])).slice(0, 48);
    const cached = action !== 'getAmendment' ? await get('request_keys', keyId) : null;
    if (cached) { if (cached.requestHash !== requestHash) throw err21('IDEMPOTENCY_CONFLICT'); return cached.resultData; }
    let draft = null, ref, row, bookId;
    if (event.amendmentId) {
      if (typeof event.amendmentId !== 'string') throw err21('INVALID_PARAM');
      draft = await get('ledger_amendments', event.amendmentId);
      if (!draft || draft.tenantId !== ctx.tenantId) throw err21('NOT_FOUND');
      ref = ref21(draft.recordRef); bookId = draft.bookId; row = await load(ref, bookId);
    } else { ref = ref21(event.recordRef); bookId = event.bookId; row = await load(ref, bookId); }
    if (!fields21(ref, row).length) throw err21('LINKED_ENTRY_READ_ONLY');
    if (action === 'getAmendment') return Object.assign({ contractRevision: '2.1' }, draft, { createdBy: undefined, updatedBy: undefined, confirmedBy: undefined });
    const base = draft ? draft.proposed : view21(ref, row);
    const proposed = event.patch ? proposed21(ref, row, base, event.patch) : base;
    const expected = ['correctRecord','updatePendingV2'].includes(action) ? event.expectedVersion : draft ? draft.baseRecordVersion : event.expectedRecordVersion;
    if (version21(row) !== expected || (action === 'confirmAmendment' && event.expectedRecordVersion !== expected)) throw err21('AMENDMENT_STALE');
    if (action === 'updatePendingV2' && confirmed21(ref.source, row)) throw err21('CORRECTION_REQUIRED');
    if (action === 'createAmendment' && !confirmed21(ref.source, row)) throw err21('CORRECTION_REQUIRED');
    if (draft && (draft.status !== 'draft' || draft.draftVersion !== event.expectedDraftVersion)) throw err21('VERSION_CONFLICT');
    if (action === 'correctRecord' &&
      !auditChanges21(ref, row, view21(ref, row), proposed, ctx, event).length) throw err21('INVALID_PARAM');
    const plan = ['correctRecord','confirmAmendment','updatePendingV2'].includes(action) ? await debtPlan(ref, row, proposed) : null;
    if (action === 'correctRecord' && row.couponType === 'paper' &&
      context21.stable(row.paperEvidence) !== context21.stable(proposed.paperEvidence)) {
      if (event.paperChecked !== true) throw err21('PAPER_RECHECK_REQUIRED');
      paper21(proposed.paperEvidence);
      if (paperVerifier21 && !(await paperVerifier21(proposed.paperEvidence,
        { tenantId: ctx.tenantId, actorAccountId: ctx.accountId, recordRef: ref })).ok) throw err21('PAPER_RECHECK_REQUIRED');
    }
    if (action === 'confirmAmendment' && row.couponType === 'paper') {
      if (event.paperChecked !== true) throw err21('PAPER_RECHECK_REQUIRED');
      paper21(proposed.paperEvidence);
      if (!paperVerifier21 || !(await paperVerifier21(proposed.paperEvidence, { tenantId: ctx.tenantId, actorAccountId: ctx.accountId, recordRef: ref })).ok) throw err21('PAPER_RECHECK_REQUIRED');
    }
    return db.runTransaction(async tx => {
      const replay = await get('request_keys', keyId, tx);
      if (replay) { if (replay.requestHash !== requestHash) throw err21('IDEMPOTENCY_CONFLICT'); return replay.resultData; }
      const latest = await load(ref, bookId, tx);
      if (version21(latest) !== expected) throw err21('AMENDMENT_STALE');
      if (draft) {
        const current = await get('ledger_amendments', draft.amendmentId, tx);
        if (!current || current.status !== 'draft' || current.draftVersion !== event.expectedDraftVersion || latest.activeAmendmentId !== draft.amendmentId) throw err21('VERSION_CONFLICT');
      }
      let result;
      if (action === 'correctRecord') {
        if (latest.activeAmendmentId) {
          const legacy = await get('ledger_amendments', latest.activeAmendmentId, tx);
          if (legacy && legacy.status === 'draft') {
            await tx.collection('ledger_amendments').doc(legacy.amendmentId).update({ data: {
              status: 'superseded', supersededAt: Date.now(), supersededBy: ctx.accountId,
              supersededByName: ctx.actorName || roleText21(ctx.role), supersededRole: ctx.role,
              updatedAt: Date.now(),
            } });
          }
        }
        checkpoint21('after-draft');
        const applied = await apply(tx, ref, latest, proposed, expected, plan, {
          clearActiveAmendment: true, clientRequestId: event.clientRequestId, action: event.action,
        });
        result = Object.assign({ recordRef: ref, confirmed: confirmed21(ref.source, latest),
          appliedAt: Date.now() }, applied);
      } else if (action === 'updatePendingV2') {
        if (confirmed21(ref.source, latest)) throw err21('CORRECTION_REQUIRED');
        await apply(tx, ref, latest, proposed, expected, plan, {
          clientRequestId: event.clientRequestId, action: event.action,
        });
        result = { recordRef: ref, version: expected + 1, confirmed: false };
      } else if (action === 'createAmendment') {
        if (latest.activeAmendmentId) throw err21('VERSION_CONFLICT');
        const amendmentId = 'am21_' + hash21(keyId).slice(0, 40);
        const before = view21(ref, latest);
        const value = { tenantId: ctx.tenantId, bookId, recordRef: ref, amendmentId, baseRecordVersion: expected, before, proposed,
          diffs: Object.keys(event.patch).map(field => ({ field, before: before[field], proposed: proposed[field] })),
          draftVersion: 1, status: 'draft', reason: event.reason.trim(), createdBy: ctx.accountId, updatedBy: ctx.accountId,
          confirmedBy: null, createdAt: Date.now(), updatedAt: Date.now(), appliedAt: null, paperRecheckRequired: latest.couponType === 'paper' };
        await tx.collection('ledger_amendments').doc(amendmentId).set({ data: value });
        await tx.ledger21.pointer(collection21(ref.source), ref.id, { activeAmendmentId: amendmentId });
        result = { amendmentId, draftVersion: 1, status: 'draft', effectiveUnchanged: true };
      } else if (action === 'updateAmendment') {
        await tx.collection('ledger_amendments').doc(draft.amendmentId).update({ data: { proposed, reason: event.reason.trim(),
          diffs: Object.keys(proposed).filter(field => context21.stable(draft.before[field]) !== context21.stable(proposed[field]))
            .map(field => ({ field, before: draft.before[field], proposed: proposed[field] })),
          draftVersion: draft.draftVersion + 1, updatedBy: ctx.accountId, updatedAt: Date.now() } });
        result = { amendmentId: draft.amendmentId, draftVersion: draft.draftVersion + 1, effectiveUnchanged: true };
      } else {
        const applied = action === 'confirmAmendment' ? await apply(tx, ref, latest, proposed, expected, plan, {
          clientRequestId: event.clientRequestId, action: event.action,
        }) : null;
        const status = applied ? 'confirmed' : 'withdrawn';
        await tx.collection('ledger_amendments').doc(draft.amendmentId).update({ data: { status, draftVersion: draft.draftVersion + 1,
          updatedAt: Date.now(), confirmedBy: applied ? ctx.accountId : null, appliedAt: applied ? Date.now() : null } });
        await tx.ledger21.pointer(collection21(ref.source), ref.id, { activeAmendmentId: null });
        checkpoint21('after-draft');
        result = Object.assign({ amendmentId: draft.amendmentId, status }, applied ? Object.assign(applied, { appliedAt: Date.now() }) : {});
      }
      checkpoint21('before-key');
      result.contractRevision = '2.1';
      await tx.collection('request_keys').doc(keyId).set({ data: { tenantId: ctx.tenantId, accountId: ctx.accountId, action, requestHash,
        resultData: result, createdAt: Date.now(), expiresAt: Date.now() + 48 * 3600000 } });
      checkpoint21('after-key');
      return result;
    });
  }
  return { detail, execute };
}
module.exports = { createLedgerDatabase, service: service21, actions: ACTIONS, view: view21, fields: fields21, cents: cents21,
  _test: { failAt: point => { failpoint21 = point; }, paperVerifier: fn => { paperVerifier21 = fn; } } };
