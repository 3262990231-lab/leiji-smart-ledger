/**
 * complete-v2 —— B07 混合完成纯函数：金额定点转换、请求校验、记录行构造、确认规则。
 *
 * 冻结口径（receipt-B07-start D1—D10 ＋ addendum 裁定 2＋三条精化；
 * API-04:128/131—134/144—145；DEV-03/04）：
 *   · 金额：实收/原欠/券一律整数分（*Cents 权威）；旧 paid_amount/debt_amount 仍元，
 *     由分→元**定点字符串**转换（禁止 cents/100 的二进制浮点噪声）；
 *   · 电子券面额服务端只读（从 coupons 行读取，不从请求推断）；客户端手改面额 = 未知字段拒绝；
 *   · paperEvidence={fileIds 1—5, faceValueCents, remark≤200 码点}；伪外链（非 cloud://）拒绝，
 *     真实 MIME/租户/上传者绑定由注入的 verifier 判定（离线可测；云绑定=部署前置）；
 *   · 确认规则（D7）：**所有用券单** confirmed=false；无券单 manager(admin/finance) 直接确认、
 *     staff 完成 = 待确认；不得由客户端指定 confirmed；
 *   · 消费额＝实收＋原欠＋券抵扣（DEV-03）；券保持 reserved，核销只在 confirmRecordV2 事务内发生。
 * 纯函数：不依赖 wx-server-sdk、不访问数据库。
 */

'use strict';

const crypto = require('crypto');

const ERR = {
  INVALID_PARAM: 'INVALID_PARAM',
  NOT_FOUND: 'NOT_FOUND',
  FORBIDDEN: 'FORBIDDEN',
  VERSION_CONFLICT: 'VERSION_CONFLICT',
  ORDER_STATE_CONFLICT: 'ORDER_STATE_CONFLICT',
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
  COUPON_UNAVAILABLE: 'COUPON_UNAVAILABLE',
  COUPON_OWNER_MISMATCH: 'COUPON_OWNER_MISMATCH',
  OVERPAYMENT_NOT_ALLOWED: 'OVERPAYMENT_NOT_ALLOWED',
  PAPER_EVIDENCE_REQUIRED: 'PAPER_EVIDENCE_REQUIRED',
  RETRYABLE: 'RETRYABLE',
};

const PAY_METHODS = ['cash', 'wechat', 'bank', 'transfer'];
const COUPON_TYPES = ['electronic', 'paper'];
const PAPER_MAX_FILES = 5;
const PAPER_REMARK_MAX = 200;
const REMARK_MAX = 100;
const MONEY_MAX_CENTS = 1000000 * 100; // 与旧 MONEY_MAX=1000000 元同上限
const LITRES_MAX = 10000; // 与旧 AMOUNT_MAX 同

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

/** 确定性记录 ID：同租户同订单唯一（重试/重复完成天然落同一条）。 */
function recordIdOf(tenantId, orderId) {
  return 'rec_' + sha256(['oilRecord.completeV2', tenantId, orderId].join('|')).slice(0, 32);
}

/** 分 → 元：定点字符串转数字（两个小数位，无浮点噪声）。 */
function yuanFromCents(cents) {
  const n = Math.round(Number(cents) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return Number(sign + whole + '.' + frac);
}

/** 整数分校验：0 ≤ cents ≤ MONEY_MAX_CENTS；非法返回 null。 */
function readCents(value) {
  const cents = Number(value);
  if (!Number.isInteger(cents) || cents < 0 || cents > MONEY_MAX_CENTS) return null;
  return cents;
}

/** 可选应收金额：缺省/空值=未设置；显式值必须是合法整数分。 */
function readOptionalCents(value) {
  if (value === undefined || value === null || value === '') return { ok: true, cents: null };
  const cents = readCents(value);
  return cents === null ? { ok: false } : { ok: true, cents: cents };
}

/** 升数校验：0 < litres ≤ LITRES_MAX；非法返回 null。 */
function readLitres(value) {
  const litres = Number(value);
  if (!Number.isFinite(litres) || litres <= 0 || litres > LITRES_MAX) return null;
  return litres;
}

/** actualPaymentMethods：方式集合、去重、无逐方式金额；非数组或未知方式拒绝。 */
function readPayMethods(raw) {
  if (raw === undefined || raw === null) return { ok: true, methods: [] };
  if (!Array.isArray(raw)) return { ok: false };
  const methods = [];
  for (let i = 0; i < raw.length; i += 1) {
    const m = String(raw[i]);
    if (PAY_METHODS.indexOf(m) === -1) return { ok: false };
    if (methods.indexOf(m) === -1) methods.push(m);
  }
  return { ok: true, methods: methods };
}

/** 纸券证据形状校验；真实性（MIME/租户/上传者）由 index.js 的 verifier 注入判定。 */
function readPaperEvidence(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED };
  }
  if (!Array.isArray(raw.fileIds)) return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED };
  const fileIds = raw.fileIds.map(function (v) { return String(v); });
  if (fileIds.length < 1 || fileIds.length > PAPER_MAX_FILES) {
    return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED };
  }
  const seen = [];
  for (let i = 0; i < fileIds.length; i += 1) {
    const id = fileIds[i];
    if (!/^cloud:\/\//.test(id)) return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED }; // 伪外链拒绝
    if (seen.indexOf(id) !== -1) return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED };
    seen.push(id);
  }
  const face = Number(raw.faceValueCents);
  if (!Number.isInteger(face) || face <= 0 || face > MONEY_MAX_CENTS) {
    return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED };
  }
  const remark = raw.remark === undefined || raw.remark === null ? '' : String(raw.remark);
  if (Array.from(remark).length > PAPER_REMARK_MAX) {
    return { ok: false, code: ERR.PAPER_EVIDENCE_REQUIRED };
  }
  return { ok: true, evidence: { fileIds: seen, faceValueCents: face, remark: remark } };
}

/** 确认规则（D7）：用券单恒待确认；无券单 manager 直接确认、staff 待确认。 */
function autoConfirm(operatorKind, hasCoupon) {
  if (hasCoupon) return false;
  return operatorKind === 'admin' || operatorKind === 'finance';
}

/** 消费额＝实收＋原欠＋券抵扣（整数分）。 */
function consumptionOf(paidCents, debtCents, couponCents) {
  return Number(paidCents) + Number(debtCents) + Number(couponCents);
}

/**
 * R5：新账务口径。
 * - receivableCents 有值：欠款由服务端推导；
 * - 未传应收：兼容旧客户端，按 paid + debt + coupon 派生应收；
 * - 任何路径都不得产生负欠款或负数应收。
 */
function deriveAccounting(input) {
  const paid = Number(input && input.paidCents);
  const coupon = Number(input && input.couponCents);
  const incomingDebt = input && input.debtCents !== null && input.debtCents !== undefined
    ? Number(input.debtCents) : null;
  const incomingReceivable = input && input.receivableCents !== null && input.receivableCents !== undefined
    ? Number(input.receivableCents) : null;
  if (!Number.isSafeInteger(paid) || paid < 0 || !Number.isSafeInteger(coupon) || coupon < 0) {
    return { ok: false, code: ERR.INVALID_PARAM };
  }
  if (incomingReceivable !== null) {
    if (!Number.isSafeInteger(incomingReceivable) || incomingReceivable <= 0) {
      return { ok: false, code: ERR.INVALID_PARAM };
    }
    if (paid + coupon > incomingReceivable) {
      return { ok: false, code: ERR.OVERPAYMENT_NOT_ALLOWED };
    }
    const debt = incomingReceivable - paid - coupon;
    if (incomingDebt !== null && incomingDebt !== debt) {
      return { ok: false, code: ERR.INVALID_PARAM };
    }
    return {
      ok: true,
      receivableCents: incomingReceivable,
      paidCents: paid,
      couponCents: coupon,
      debtCents: debt,
      consumptionCents: incomingReceivable,
      mode: 'receivable',
    };
  }
  const debt = incomingDebt === null ? 0 : incomingDebt;
  if (!Number.isSafeInteger(debt) || debt < 0) return { ok: false, code: ERR.INVALID_PARAM };
  const receivable = paid + debt + coupon;
  if (!(receivable > 0)) return { ok: false, code: ERR.INVALID_PARAM };
  return {
    ok: true,
    receivableCents: receivable,
    paidCents: paid,
    couponCents: coupon,
    debtCents: debt,
    consumptionCents: receivable,
    mode: 'legacy',
  };
}

/**
 * oil_records 行（B07 版）。
 * 旧元字段：paid_amount＝实收元（600 不是 700）；新 cents 字段权威。
 * 不写 openid（operator 只存内部 accountId + 名字快照）。
 */
function buildRecordRow(input) {
  return {
    user_openid: input.userOpenid,
    tenant_id: input.tenantId,
    customerId: input.customerId,
    amount: Number(input.actualLitres), // 实际加油升数（旧 amount 语义）
    remain: null,
    remark: input.remark,
    receivableAmountCents: Number(input.receivableAmountCents),
    receivable_amount: yuanFromCents(input.receivableAmountCents),
    paid_amount: yuanFromCents(input.paidAmountCents),
    debt_amount: yuanFromCents(input.debtAmountCents),
    receivableAmountCents: input.receivableAmountCents === null || input.receivableAmountCents === undefined
      ? null : Number(input.receivableAmountCents),
    receivable_amount: input.receivableAmountCents === null || input.receivableAmountCents === undefined
      ? null : yuanFromCents(input.receivableAmountCents),
    pay_method: '',
    operator_account_id: input.operatorAccountId,
    operator_role: input.operatorRole,
    operator_name: input.operatorName,
    request_id: input.orderId,
    couponAmountCents: Number(input.couponAmountCents) || 0,
    couponType: input.couponType || null,
    couponId: input.couponId || null,
    paperEvidence: input.paperEvidence || null,
    actualPaymentMethods: input.methods || [],
    bookId: input.bookId,
    schemaVersion: 2,
    version: 1,
    confirmed: !!input.confirmed,
    confirmed_at: input.confirmed ? input.recordedAt : null,
    confirmed_by_name: input.confirmed ? input.operatorName : '',
    // 时间字段存 Date（与老 serverDate 口径一致；月查询边界 _.gte(new Date) 需同类型比较）。
    recorded_at: input.recordedAt,
    deleted: false,
  };
}

/** 订单完成补丁：done＋version+1（读到的 version→+1，不硬编码）＋金额镜像。 */
function buildOrderPatch(input) {
  return {
    status: 'done',
    version: Number(input.expectedVersion) + 1,
    confirmed: !!input.confirmed,
    receivableAmountCents: Number(input.receivableAmountCents),
    receivable_amount: yuanFromCents(input.receivableAmountCents),
    paid_amount: yuanFromCents(input.paidAmountCents),
    debt_amount: yuanFromCents(input.debtAmountCents),
    receivableAmountCents: input.receivableAmountCents === null || input.receivableAmountCents === undefined
      ? null : Number(input.receivableAmountCents),
    receivable_amount: input.receivableAmountCents === null || input.receivableAmountCents === undefined
      ? null : yuanFromCents(input.receivableAmountCents),
    updated_at: input.updatedAt,
  };
}

module.exports = {
  ERR: ERR,
  PAY_METHODS: PAY_METHODS,
  COUPON_TYPES: COUPON_TYPES,
  PAPER_MAX_FILES: PAPER_MAX_FILES,
  PAPER_REMARK_MAX: PAPER_REMARK_MAX,
  REMARK_MAX: REMARK_MAX,
  MONEY_MAX_CENTS: MONEY_MAX_CENTS,
  LITRES_MAX: LITRES_MAX,
  sha256: sha256,
  recordIdOf: recordIdOf,
  yuanFromCents: yuanFromCents,
  readCents: readCents,
  readOptionalCents: readOptionalCents,
  readLitres: readLitres,
  readPayMethods: readPayMethods,
  readPaperEvidence: readPaperEvidence,
  autoConfirm: autoConfirm,
  consumptionOf: consumptionOf,
  deriveAccounting: deriveAccounting,
  buildRecordRow: buildRecordRow,
  buildOrderPatch: buildOrderPatch,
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
  const writes21 = new Set(['add', 'completeV2', 'voidCompletedV2', 'updateLedgerMeta', 'updateRecord', 'addManual', 'updateManual',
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
                if (before && before.source_type === 'coupon' &&
                  !['confirmRecordV2', 'confirmAmendment', 'voidCompletedV2'].includes(state.event.action)) {
                  throw error21('LINKED_ENTRY_READ_ONLY');
                }
                if (after.deleted === true && ((after.couponAmountCents || 0) > 0 || after.source_type === 'coupon' || after.source_type === 'debt_settlement') &&
                  state.event.action !== 'voidCompletedV2') throw error21('LINKED_ENTRY_READ_ONLY');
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
    // 版本号只在事务内读取并递增。请求开始前缓存再与事务内比较会把
    // “另一笔已提交的账务写入”误判成当前请求冲突，且多一次冷读。
    return storage21.run({ event, actor, scopeVersion: null }, callback);
  };
  database.ledger21 = { scopeId: scopeId21, get: get21, error: error21, raw, version: version21 };
  return database;
}
// LEDGER21_ADAPTER_END
module.exports.createLedgerDatabase = createLedgerDatabase;
