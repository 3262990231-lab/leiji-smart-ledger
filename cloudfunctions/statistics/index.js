/**
 * 云函数：statistics（JADE-03-B01 · DEV-05 契约版本1）
 *
 * 四个只读 action：moneyOverview / customerOverview / customerRanking / customerDetail。
 * 信封：成功 {code:0,message:'ok',data}；失败 {code:'<字符串码>',message,data:null}；
 * 码表只用 DEV-05 §5.7 八个（任务书 §6-A）；旧云函数继续 {ok,data}，本包不改它们。
 *
 * 硬约束（任务书 §6/§11，冲突时以其为准）：
 * 1. 只给「有效 admin 当前租户」：users.role==='admin' ∧ is_active!==false ∧ deleted!==true
 *    ∧ tenant_id 为非空字符串；platform_admin 只读 users.platform_admin（本函数不读它做放行）、
 *    不豁免 admin/租户要求；禁止 openid 名单；跨租户与不存在同一个 NOT_FOUND。
 * 2. 只读：users / oil_records / ledger_entries / requests 零写入；无缓存、不落库。
 * 3. 有效经营订单（DEV-04 §4.2）：同租户 ∧ deleted!==true ∧ confirmed!==false ∧ 三条候选之一
 *    （request_id 非空 ∨ operator_openid 非空 ∨ paid/debt 任一项>0）；自用记录排除。
 * 4. §11-Q2：confirmed===false 的订单**整行跳过且不检查金额**；其余行 paid_amount/debt_amount/
 *    amount「存在（非 undefined/null）却不可解析」→ DATA_INCONSISTENT；字段缺失按 0，不算畸形。
 * 5. 金额元→分走字符串定点（^\d+(\.\d{1,2})?$），禁浮点乘 100；汇总必须安全整数。
 * 6. 完整扫描：显式 skip/limit 循环（单页 100，按 _id 升序稳定翻页），跨集合累计总读行预算
 *    MAX_SCAN_ROWS=5000，超预算 → AGGREGATION_INCOMPLETE（不返回部分值）；本包完全不用 aggregate。
 * 7. 排行：排序 consumptionCents DESC + 内部身份 ASC；snapshotVersion=sha256(排序后各行
 *    「内部身份|消费分|笔数|体积milli」以 \n 连接)；游标 base64url(v1)，服务端每次重算比对，
 *    任何不符 → CURSOR_EXPIRED 且不返回任何行。
 * 8. 日志只打固定诊断码，不打 openid/手机号/金额明细。
 */

'use strict';

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const aggregationV2 = require('./lib/aggregation-v2');
const contributions = require('./lib/customer-contributions');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_OIL_RECORDS: 'oil_records',
  COLLECTION_LEDGER_ENTRIES: 'ledger_entries',
  COLLECTION_REQUESTS: 'requests',
  ROLE: { ADMIN: 'admin', USER: 'user' },
  STATUS: { DONE: 'done' },
  DIRECTION: { INCOME: 'income', EXPENSE: 'expense' },
  SOURCE: { DEBT_SETTLEMENT: 'debt_settlement' },
  CODE: {
    UNAUTHENTICATED: 'UNAUTHENTICATED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_ARGUMENT: 'INVALID_ARGUMENT',
    NOT_FOUND: 'NOT_FOUND',
    CURSOR_EXPIRED: 'CURSOR_EXPIRED',
    DATA_INCONSISTENT: 'DATA_INCONSISTENT',
    AGGREGATION_INCOMPLETE: 'AGGREGATION_INCOMPLETE',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
  },
  ACTIONS: ['moneyOverview', 'customerOverview', 'customerRanking', 'customerDetail'],
  // 前端传这些字段想切权限/租户 → 一律 INVALID_ARGUMENT（DEV-05 §5.1）
  RESERVED_FIELDS: ['tenant', 'tenantId', 'tenant_id', 'openid', 'role', 'scope', 'owner', 'ownerOpenid'],
  SCAN_PAGE: 100,
  MAX_SCAN_ROWS: 5000,
  RANK_PAGE_DEFAULT: 20,
  RANK_PAGE_MAX: 50,
  CURSOR_MAX_BYTES: 2048,
  CURSOR_SORT: 'consumptionCents',
  TIME_ZONE: 'Asia/Shanghai',
  YEAR_MIN: 2000,
  YEAR_MAX: 2100,
  SH_OFFSET_MS: 8 * 60 * 60 * 1000,
  DAY_MS: 24 * 60 * 60 * 1000,
  INCOME_COMPOSITION: [
    { key: 'orderReceipt', label: '订单实收' },
    { key: 'debtRecovery', label: '欠款回收' },
    { key: 'otherIncome', label: '其他收入' },
  ],
  EXPENSE_CATEGORIES: [
    { key: 'fuel', label: '加油' },
    { key: 'stove', label: '灶具' },
    { key: 'reimbursement', label: '报销' },
    { key: 'other', label: '其他' },
  ],
};

const MESSAGES = {
  UNAUTHENTICATED: '请先登录',
  FORBIDDEN: '当前账号无法访问',
  INVALID_ARGUMENT: '参数不正确',
  NOT_FOUND: '对象不存在',
  CURSOR_EXPIRED: '排行数据已更新，请刷新后重试',
  DATA_INCONSISTENT: '源数据异常，无法完整统计',
  AGGREGATION_INCOMPLETE: '数据量超出统计范围，请稍后重试',
  INTERNAL_ERROR: '服务暂时不可用，请稍后重试',
};

/* ===================== B08：统计 V2（schemaVersion:2 分流） =====================
 * 冻结口径：receipt-B08-start D1—D8＋addendum（旧路径逐字节保留；SEC-04 限统计侧）。
 *   · 权限：manager＝owner 或 finance；sales 仅 customerDetail 且本人归属（assignedSalesId===memberId）；
 *   · moneyOverview 必带 bookId；客户三动作固定经营 work（传 manual/其它 → INVALID_PARAM）；
 *   · 消费＝实收＋原始欠款＋券；入账＝实收＋券＋回款＋其它；券支出单列（composition）；
 *   · 版本化聚合（stat_aggregates meta 行＋customer_contributions 客户行）：源摘要变化→失效重建（版本+1）、
 *     窗口内不变→复用、窗口过期不变→刷新 computedAtMs；重建扫描有界（每集合 SCAN_BUDGET），超限/失败
 *     → AGGREGATION_INCOMPLETE（不返回 partial 总数）；
 *   · 时间桶 28/29/31/12、过去 0、未来 null、当前 partial=true；分→元仅在展示层（内部整数分）。
 */

/** 服务端专用集合（X00-F6 已登记；不加入客户端 CONFIG）。 */
const V2C = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  books: 'ledger_books',
  aggregates: 'stat_aggregates',
  contributions: 'customer_contributions',
};

const V2 = {
  RESERVED: ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
    'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'],
  BOOK_WORK_PREFIX: 'work:',
  RANK_PAGE_DEFAULT: 20,
  RANK_PAGE_MAX: 50,
};

const V2_MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  CURSOR_EXPIRED: '排行数据已更新，请刷新后重试',
  DATA_INCONSISTENT: '源数据异常，无法完整统计',
  AGGREGATION_INCOMPLETE: '统计数据未就绪，请稍后重试',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

// 测试缝（生产不设置）：时钟注入与聚合重建失败注入。
const V2_STATE = { nowMs: null, rebuildFailpoint: null };

function v2Now() {
  return V2_STATE.nowMs === null ? Date.now() : Number(V2_STATE.nowMs);
}

function v2ShIso(ms) {
  const shifted = new Date(Number(ms) + C.SH_OFFSET_MS);
  return shifted.toISOString().replace(/\.\d{3}Z$/, '+08:00');
}

const EXPENSE_KEYS = C.EXPENSE_CATEGORIES.map(function (item) { return item.key; });
const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

function ok(data) {
  return { code: 0, message: 'ok', data: data };
}

function fail(code) {
  return { code: code, message: MESSAGES[code] || MESSAGES.INTERNAL_ERROR, data: null };
}

function statError(code, reason) {
  const err = new Error(reason || code);
  err.statCode = code;
  err.reason = reason || code;
  return err;
}

function inconsistent(reason) {
  return statError(C.CODE.DATA_INCONSISTENT, reason);
}

function incomplete(reason) {
  return statError(C.CODE.AGGREGATION_INCOMPLETE, reason);
}

function addSafe(total, amount) {
  const next = total + amount;
  if (!Number.isSafeInteger(next)) throw inconsistent('SUM_OVERFLOW');
  return next;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 期间解析：month=YYYY-MM、year=YYYY；上海时区左闭右开；非法返回 null（→ INVALID_ARGUMENT）。 */
function parsePeriod(periodType, period) {
  if (periodType !== 'month' && periodType !== 'year') return null;
  if (typeof period !== 'string') return null;
  const yearHit = /^(\d{4})$/.exec(period);
  const monthHit = /^(\d{4})-(\d{2})$/.exec(period);
  if (periodType === 'year' && !yearHit) return null;
  if (periodType === 'month' && !monthHit) return null;
  const year = Number(periodType === 'year' ? yearHit[1] : monthHit[1]);
  if (year < C.YEAR_MIN || year > C.YEAR_MAX) return null;
  const buckets = [];
  if (periodType === 'month') {
    const month = Number(monthHit[2]);
    if (month < 1 || month > 12) return null;
    const startMs = Date.UTC(year, month - 1, 1) - C.SH_OFFSET_MS;
    const endMs = Date.UTC(year, month, 1) - C.SH_OFFSET_MS;
    const count = daysInMonth(year, month);
    for (let day = 0; day < count; day += 1) {
      const start = startMs + day * C.DAY_MS;
      buckets.push({ key: year + '-' + pad2(month) + '-' + pad2(day + 1), startMs: start, endMs: start + C.DAY_MS });
    }
    return { type: 'month', key: period, year: year, month: month, startMs: startMs, endMs: endMs, buckets: buckets };
  }
  for (let month = 1; month <= 12; month += 1) {
    const start = Date.UTC(year, month - 1, 1) - C.SH_OFFSET_MS;
    const end = Date.UTC(year, month, 1) - C.SH_OFFSET_MS;
    buckets.push({ key: year + '-' + pad2(month), startMs: start, endMs: end });
  }
  return {
    type: 'year', key: period, year: year, month: 0,
    startMs: Date.UTC(year, 0, 1) - C.SH_OFFSET_MS,
    endMs: Date.UTC(year + 1, 0, 1) - C.SH_OFFSET_MS,
    buckets: buckets,
  };
}

/** 记录毫秒落在哪个桶；不在期间 → -1。 */
function bucketIndexFor(period, atMs) {
  if (atMs < period.startMs || atMs >= period.endMs) return -1;
  if (period.type === 'month') {
    const index = Math.floor((atMs - period.startMs) / C.DAY_MS);
    return index >= 0 && index < period.buckets.length ? index : -1;
  }
  return new Date(atMs + C.SH_OFFSET_MS).getUTCMonth();
}

function bucketState(bucket, asOf) {
  const occurred = bucket.startMs <= asOf;
  return { occurred: occurred, partial: occurred && asOf < bucket.endMs };
}

/** 源日期统一转毫秒（Date / 毫秒 / 字符串 / 服务端时间对象）；坏日期 → DATA_INCONSISTENT。 */
function toTimeMs(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    if (Number.isFinite(ms)) return ms;
    throw inconsistent('DATE_INVALID');
  }
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return value;
    throw inconsistent('DATE_INVALID');
  }
  if (typeof value === 'string') {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
    throw inconsistent('DATE_INVALID');
  }
  if (value && typeof value === 'object' && value.__serverDate === true) return Date.now();
  throw inconsistent('DATE_INVALID');
}

/** 元→分：字符串定点（禁浮点乘 100）。缺失（undefined/null）按 0；存在却不可解析 → DATA_INCONSISTENT。 */
function moneyCents(value, field) {
  if (value === undefined || value === null) return 0;
  const text = typeof value === 'string' ? value : String(value);
  if (!MONEY_PATTERN.test(text)) throw inconsistent('MONEY_INVALID_' + field);
  const dot = text.indexOf('.');
  const integerPart = dot === -1 ? text : text.slice(0, dot);
  const fractionPart = dot === -1 ? '00' : (text.slice(dot + 1) + '00').slice(0, 2);
  const integerValue = Number(integerPart);
  if (!Number.isSafeInteger(integerValue)) throw inconsistent('MONEY_OVERFLOW_' + field);
  const cents = integerValue * 100 + Number(fractionPart);
  if (!Number.isSafeInteger(cents)) throw inconsistent('MONEY_OVERFLOW_' + field);
  return cents;
}

/** 升→1/100 升整数。缺失/0 → 0；负值/非有限/超安全整数 → DATA_INCONSISTENT（§11-Q6）。 */
function volumeMilli(value) {
  if (value === undefined || value === null) return 0;
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) throw inconsistent('VOLUME_INVALID');
  const milli = Math.round(num * 100);
  if (!Number.isSafeInteger(milli)) throw inconsistent('VOLUME_OVERFLOW');
  return milli;
}

async function getCaller(openid) {
  const res = await db.collection(C.COLLECTION_USERS).where({ _openid: openid }).limit(1).get();
  return (res.data && res.data[0]) || null;
}

/** 有效 admin：角色/在用/未注销/有租户四个条件同时成立；platform_admin 不豁免。 */
function isEffectiveAdmin(user) {
  return !!user &&
    user.role === C.ROLE.ADMIN &&
    user.is_active !== false &&
    user.deleted !== true &&
    typeof user.tenant_id === 'string' &&
    user.tenant_id.trim() !== '';
}

/**
 * 完整扫描：显式 skip/limit 循环（单页 100），跨集合累计进同一份预算；
 * 超 MAX_SCAN_ROWS → AGGREGATION_INCOMPLETE（不返回部分值）。
 */
async function scanRows(collectionName, where, budget) {
  const rows = [];
  let offset = 0;
  while (true) {
    const res = await db.collection(collectionName)
      .where(where).orderBy('_id', 'asc').skip(offset).limit(C.SCAN_PAGE).get();
    const page = (res && res.data) || [];
    budget.rows += page.length;
    if (budget.rows > C.MAX_SCAN_ROWS) throw incomplete('SCAN_LIMIT_EXCEEDED');
    for (let i = 0; i < page.length; i += 1) rows.push(page[i]);
    if (page.length < C.SCAN_PAGE) return rows;
    offset += page.length;
  }
}

/**
 * 有效经营订单 + 欠款累计。
 * - orders：三条候选之一 ∧ 日期合法（供消费/收入/人数/排行）；
 * - debtByIdentity：按内部身份累计全部有效订单的 debt_amount（供 customerDetail 当前欠款）。
 */
async function readOilRecords(tenantId, budget) {
  const rows = await scanRows(C.COLLECTION_OIL_RECORDS, {
    tenant_id: tenantId,
    deleted: _.neq(true),
    confirmed: _.neq(false),
  }, budget);
  const orders = [];
  const debtByIdentity = {};
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    // §11-Q2：待确认行整行跳过、金额合法性不检查（不得当 0、不得当自用排除）。
    if (row.confirmed === false) continue;
    if (row.deleted === true) continue;
    const paid = moneyCents(row.paid_amount, 'PAID');
    const debt = moneyCents(row.debt_amount, 'DEBT');
    const milli = volumeMilli(row.amount);
    const requestId = typeof row.request_id === 'string' ? row.request_id.trim() : '';
    const operatorOpenid = typeof row.operator_openid === 'string' ? row.operator_openid.trim() : '';
    const isOrder = !!requestId || !!operatorOpenid || paid > 0 || debt > 0;
    if (!isOrder) continue; // 自用记录：三条候选都不成立
    const identity = typeof row.user_openid === 'string' ? row.user_openid.trim() : '';
    if (!identity) throw inconsistent('OWNER_MISSING');
    const cents = paid + debt;
    if (!Number.isSafeInteger(cents)) throw inconsistent('ORDER_OVERFLOW');
    const at = toTimeMs(row.recorded_at);
    orders.push({ identity: identity, cents: cents, paid: paid, milli: milli, at: at });
    debtByIdentity[identity] = addSafe(debtByIdentity[identity] || 0, debt);
  }
  return { orders: orders, debtByIdentity: debtByIdentity };
}

/** 手工账：补钉① ledger 侧 confirmed===true 才计（与 oil_records 的 confirmed!==false 不同）。 */
async function readLedgerEntries(tenantId, budget) {
  const rows = await scanRows(C.COLLECTION_LEDGER_ENTRIES, {
    tenant_id: tenantId,
    confirmed: true,
    deleted: _.neq(true),
  }, budget);
  const entries = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (row.confirmed !== true) continue;
    if (row.deleted === true) continue;
    let direction;
    if (row.direction === C.DIRECTION.EXPENSE) direction = C.DIRECTION.EXPENSE;
    else if (row.direction === C.DIRECTION.INCOME) direction = C.DIRECTION.INCOME;
    else throw inconsistent('LEDGER_DIRECTION');
    entries.push({
      direction: direction,
      amount: moneyCents(row.amount, 'LEDGER'),
      at: toTimeMs(row.occurred_at),
      source: typeof row.source_type === 'string' ? row.source_type : '',
      categoryKey: typeof row.category_key === 'string' ? row.category_key : '',
    });
  }
  return entries;
}

async function readUsers(tenantId, budget) {
  const rows = await scanRows(C.COLLECTION_USERS, {
    tenant_id: tenantId,
    deleted: _.neq(true),
  }, budget);
  return rows.filter(function (row) { return row.deleted !== true; });
}

/** 补钉②：pendingCount 取 requests 集合（done ∧ confirmed===false），不按期间、严格本租户。 */
async function countPendingRequests(tenantId) {
  const res = await db.collection(C.COLLECTION_REQUESTS).where({
    tenant_id: tenantId,
    status: C.STATUS.DONE,
    confirmed: false,
  }).count();
  return Number(res && res.total) || 0;
}

function inPeriod(period, atMs) {
  return atMs >= period.startMs && atMs < period.endMs;
}

function buildRankingRows(orders) {
  const groups = new Map();
  orders.forEach(function (order) {
    let group = groups.get(order.identity);
    if (!group) {
      group = { identity: order.identity, cents: 0, count: 0, milli: 0 };
      groups.set(order.identity, group);
    }
    group.cents = addSafe(group.cents, order.cents);
    group.count += 1;
    group.milli = addSafe(group.milli, order.milli);
  });
  const rows = Array.from(groups.values());
  rows.sort(function (a, b) {
    if (b.cents !== a.cents) return b.cents - a.cents;
    return a.identity < b.identity ? -1 : a.identity > b.identity ? 1 : 0;
  });
  return rows;
}

/** §6-E4：只有排行结果本身进版本；不影响排行行的数据变化不触发失效。 */
function snapshotVersionOf(rows) {
  const text = rows.map(function (row) {
    return [row.identity, row.cents, row.count, row.milli].join('|');
  }).join('\n');
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function encodeCursor(payload) {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeCursor(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  if (raw.length > C.CURSOR_MAX_BYTES || !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const buffer = Buffer.from(raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    const canonical = buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (canonical !== raw) return null;
    const text = buffer.toString('utf8');
    if (!Buffer.from(text, 'utf8').equals(buffer)) return null;
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch (err) {
    return null;
  }
}

function incomeCompositionOf(orderReceipt, debtRecovery, otherIncome) {
  const amounts = { orderReceipt: orderReceipt, debtRecovery: debtRecovery, otherIncome: otherIncome };
  return C.INCOME_COMPOSITION.map(function (item) {
    return { key: item.key, label: item.label, amountCents: amounts[item.key] };
  });
}

/** expenseComposition：只列非零分类，顺序 fuel/stove/reimbursement/other，无支出=[]（§11-Q3）。 */
function expenseCompositionOf(byCategory) {
  return C.EXPENSE_CATEGORIES
    .filter(function (item) { return (byCategory[item.key] || 0) > 0; })
    .map(function (item) {
      return { key: item.key, label: item.label, amountCents: byCategory[item.key] || 0 };
    });
}

async function moneyView(period, tenantId, asOf) {
  const budget = { rows: 0 };
  const oil = await readOilRecords(tenantId, budget);
  const ledger = await readLedgerEntries(tenantId, budget);
  const pendingCount = await countPendingRequests(tenantId);

  const bucketIncome = period.buckets.map(function () { return 0; });
  const bucketExpense = period.buckets.map(function () { return 0; });
  let orderReceipt = 0;
  let debtRecovery = 0;
  let otherIncome = 0;
  let expenseTotal = 0;
  const expenseByCategory = {};

  oil.orders.forEach(function (order) {
    const index = bucketIndexFor(period, order.at);
    if (index === -1) return;
    orderReceipt = addSafe(orderReceipt, order.paid);
    bucketIncome[index] = addSafe(bucketIncome[index], order.paid);
  });
  ledger.forEach(function (entry) {
    const index = bucketIndexFor(period, entry.at);
    if (index === -1) return;
    if (entry.direction === C.DIRECTION.INCOME) {
      if (entry.source === C.SOURCE.DEBT_SETTLEMENT) debtRecovery = addSafe(debtRecovery, entry.amount);
      else otherIncome = addSafe(otherIncome, entry.amount);
      bucketIncome[index] = addSafe(bucketIncome[index], entry.amount);
      return;
    }
    expenseTotal = addSafe(expenseTotal, entry.amount);
    bucketExpense[index] = addSafe(bucketExpense[index], entry.amount);
    const key = EXPENSE_KEYS.indexOf(entry.categoryKey) === -1 ? 'other' : entry.categoryKey;
    expenseByCategory[key] = addSafe(expenseByCategory[key] || 0, entry.amount);
  });

  const incomeCents = addSafe(addSafe(orderReceipt, debtRecovery), otherIncome);
  const trend = period.buckets.map(function (bucket, index) {
    const state = bucketState(bucket, asOf);
    if (!state.occurred) {
      return { bucket: bucket.key, occurred: false, partial: false, incomeCents: null, expenseCents: null, balanceCents: null };
    }
    return {
      bucket: bucket.key,
      occurred: true,
      partial: state.partial,
      incomeCents: bucketIncome[index],
      expenseCents: bucketExpense[index],
      balanceCents: bucketIncome[index] - bucketExpense[index],
    };
  });

  return {
    incomeCents: incomeCents,
    expenseCents: expenseTotal,
    balanceCents: incomeCents - expenseTotal,
    pendingCount: pendingCount,
    trend: trend,
    incomeComposition: incomeCompositionOf(orderReceipt, debtRecovery, otherIncome),
    expenseComposition: expenseCompositionOf(expenseByCategory),
  };
}

async function customerView(period, tenantId, asOf) {
  const budget = { rows: 0 };
  const oil = await readOilRecords(tenantId, budget);
  const users = await readUsers(tenantId, budget);

  const bucketConsumers = period.buckets.map(function () { return new Set(); });
  const bucketNewRegistered = period.buckets.map(function () { return 0; });
  const bucketConsumption = period.buckets.map(function () { return 0; });
  const allConsumers = new Set();
  let consumption = 0;
  let orderCount = 0;
  let volumeMilliTotal = 0;

  oil.orders.forEach(function (order) {
    const index = bucketIndexFor(period, order.at);
    if (index === -1) return;
    consumption = addSafe(consumption, order.cents);
    orderCount += 1;
    volumeMilliTotal = addSafe(volumeMilliTotal, order.milli);
    bucketConsumers[index].add(order.identity);
    bucketConsumption[index] = addSafe(bucketConsumption[index], order.cents);
    allConsumers.add(order.identity);
  });

  let registeredCount = 0;
  let newRegistered = 0;
  users.forEach(function (user) {
    if (user.role !== C.ROLE.USER) return;
    registeredCount += 1;
    const createdMs = toTimeMs(user.created_at);
    if (inPeriod(period, createdMs)) {
      newRegistered += 1;
      const index = bucketIndexFor(period, createdMs);
      if (index !== -1) bucketNewRegistered[index] += 1;
    }
  });

  const trend = period.buckets.map(function (bucket, index) {
    const state = bucketState(bucket, asOf);
    if (!state.occurred) {
      return {
        bucket: bucket.key, occurred: false, partial: false,
        consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null,
      };
    }
    return {
      bucket: bucket.key,
      occurred: true,
      partial: state.partial,
      consumingCustomerCount: bucketConsumers[index].size,
      newRegisteredCustomerCount: bucketNewRegistered[index],
      consumptionCents: bucketConsumption[index],
    };
  });

  return {
    registeredCustomerCount: registeredCount,
    newRegisteredCustomerCount: newRegistered,
    consumingCustomerCount: allConsumers.size,
    consumptionCents: consumption,
    orderCount: orderCount,
    orderVolumeLitres: volumeMilliTotal / 100,
    trend: trend,
  };
}

async function rankingView(pageSize, event, period, tenantId) {
  const budget = { rows: 0 };
  const oil = await readOilRecords(tenantId, budget);
  const users = await readUsers(tenantId, budget);
  const orders = oil.orders.filter(function (order) { return bucketIndexFor(period, order.at) !== -1; });
  const rows = buildRankingRows(orders);
  const totalCustomers = rows.length;
  const snapshotVersion = snapshotVersionOf(rows);

  let offset = 0;
  const rawCursor = event.cursor === undefined ? null : event.cursor;
  if (rawCursor !== null) {
    const cursor = decodeCursor(rawCursor);
    const valid = !!cursor &&
      cursor.v === 1 &&
      cursor.tenant === tenantId &&
      cursor.periodType === period.type &&
      cursor.period === period.key &&
      cursor.sort === C.CURSOR_SORT &&
      Number.isInteger(cursor.offset) &&
      cursor.offset >= 0 &&
      cursor.offset <= totalCustomers &&
      typeof cursor.snapshotVersion === 'string' &&
      cursor.snapshotVersion === snapshotVersion;
    if (!valid) return { expired: true };
    offset = cursor.offset;
  }

  const userByOpenid = {};
  users.forEach(function (user) {
    if (userByOpenid[user._openid] === undefined) userByOpenid[user._openid] = user;
  });
  const items = rows.slice(offset, offset + pageSize).map(function (row, index) {
    const linked = userByOpenid[row.identity];
    return {
      rank: offset + index + 1,
      userId: linked ? linked._id : null,
      displayName: linked ? String(linked.nick_name || '') : '历史客户',
      detailAvailable: !!linked,
      consumptionCents: row.cents,
      orderCount: row.count,
      orderVolumeLitres: row.milli / 100,
    };
  });
  const hasMore = offset + pageSize < totalCustomers;
  const nextCursor = hasMore
    ? encodeCursor({
        v: 1,
        tenant: tenantId,
        periodType: period.type,
        period: period.key,
        sort: C.CURSOR_SORT,
        offset: offset + pageSize,
        snapshotVersion: snapshotVersion,
      })
    : null;
  return {
    expired: false,
    items: items,
    totalCustomers: totalCustomers,
    hasMore: hasMore,
    nextCursor: nextCursor,
    snapshotVersion: snapshotVersion,
  };
}

async function detailView(userId, period, tenantId, asOf) {
  const found = await db.collection(C.COLLECTION_USERS).doc(userId).get().catch(function () { return null; });
  const target = found && found.data;
  // Q5：同租户 ∧ 未注销；不额外限定 role。不存在/跨租户/已注销 → 同一个 NOT_FOUND（主流程处理 null）。
  if (!target || target.deleted === true || String(target.tenant_id || '') !== tenantId) return null;
  const identity = typeof target._openid === 'string' ? target._openid : '';
  if (!identity) return null;

  const budget = { rows: 0 };
  const oil = await readOilRecords(tenantId, budget);
  const bucketConsumption = period.buckets.map(function () { return 0; });
  let consumption = 0;
  let orderCount = 0;
  let volumeMilliTotal = 0;
  oil.orders.forEach(function (order) {
    if (order.identity !== identity) return;
    const index = bucketIndexFor(period, order.at);
    if (index === -1) return;
    consumption = addSafe(consumption, order.cents);
    orderCount += 1;
    volumeMilliTotal = addSafe(volumeMilliTotal, order.milli);
    bucketConsumption[index] = addSafe(bucketConsumption[index], order.cents);
  });
  // §6-D6 单位对齐：debtByIdentity 已经是「分」；users.debt_settled_total 是「元」，
  // 必须同样走 §6-D3 的定点转换后再相减（X 复验 R-J03-B01-01：混用会把 100 元当成 100 分）。
  const settledCents = moneyCents(target.debt_settled_total, 'SETTLED');
  const currentDebtCents = Math.max(0, (oil.debtByIdentity[identity] || 0) - settledCents);
  const trend = period.buckets.map(function (bucket, index) {
    const state = bucketState(bucket, asOf);
    if (!state.occurred) {
      return { bucket: bucket.key, occurred: false, partial: false, consumptionCents: null };
    }
    return { bucket: bucket.key, occurred: true, partial: state.partial, consumptionCents: bucketConsumption[index] };
  });
  return {
    userId: target._id,
    displayName: String(target.nick_name || ''),
    consumptionCents: consumption,
    orderCount: orderCount,
    orderVolumeLitres: volumeMilliTotal / 100,
    currentDebtCents: currentDebtCents,
    debtAsOf: asOf,
    trend: trend,
  };
}

/* ---------- V2 基础 helper ---------- */

function v2RequestId() {
  return 'st-' + crypto.randomBytes(8).toString('hex');
}

function v2Ok(data) {
  return { code: 0, data: data };
}

function v2Fail(code, requestId, retryable, message) {
  return {
    code: code,
    message: message || V2_MESSAGES[code] || V2_MESSAGES.RETRYABLE,
    requestId: requestId,
    retryable: !!retryable,
  };
}

function v2Hash(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

async function v2GetDoc(collectionName, id) {
  if (!id) return null;
  const res = await db.collection(collectionName).doc(String(id)).get().catch(function () { return null; });
  return (res && res.data) || null;
}

async function v2GetFirst(collectionName, where) {
  const res = await db.collection(collectionName).where(where).limit(1).get();
  return (res && res.data && res.data[0]) || null;
}

async function v2LoadContext(token) {
  if (typeof token !== 'string' || token === '') return { error: 'INVALID_PARAM' };
  if (!contextV2.isValidTokenFormat(token)) return { error: 'CONTEXT_EXPIRED' };
  const record = await v2GetFirst(V2C.sessions, { kind: 'context', tokenHash: contextV2.hashToken(token) });
  if (!record) return { error: 'CONTEXT_EXPIRED' };
  const account = await v2GetDoc(V2C.accounts, record.accountId);
  const membership = record.identity === contextV2.constants.IDENTITY_USER
    ? await v2GetFirst(V2C.memberships, { memberId: record.memberId })
    : null;
  const entitlement = record.identity === contextV2.constants.IDENTITY_OWNER
    ? await v2GetFirst(V2C.entitlements, { accountId: record.accountId, tenantId: record.tenantId })
    : null;
  const verdict = contextV2.verifyContextRecord({
    record: record, account: account, membership: membership, entitlement: entitlement, now: v2Now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  return { verdict: verdict };
}

/** manager＝owner 或 finance；sales 另路（仅 customerDetail 本人）。 */
function v2RoleOf(verdict) {
  if (!verdict) return null;
  if (verdict.identity === contextV2.constants.IDENTITY_OWNER) return 'manager';
  if (verdict.identity === contextV2.constants.IDENTITY_USER) {
    if (verdict.role === 'finance') return 'manager';
    if (verdict.role === 'sales') return 'sales';
  }
  return null;
}

function v2ExtraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
}

/** bookId 解析：work 恒有效；manual 命中共租户 ledger_books；其它 → INVALID_PARAM（不泄露存在性）。 */
async function v2ResolveBook(tenantId, raw) {
  const value = String(raw);
  const work = V2.BOOK_WORK_PREFIX + tenantId;
  if (value === work) return { ok: true, bookId: work };
  const row = await v2GetFirst(V2C.books, { bookId: value, tenantId: tenantId });
  if (!row) return { ok: false, code: 'INVALID_PARAM' };
  return { ok: true, bookId: value };
}

/**
 * V2 有界 keyset 扫描：稳定 `_id` 升序、严格 `_id > lastId` 推进（分页期间新增不丢重）；
 * 单集合行数超 SCAN_BUDGET → AGGREGATION_INCOMPLETE（不返回 partial）。
 */
async function v2ScanAll(collectionName, tenantId, budgetLimit) {
  const rows = [];
  const pageSize = 500;
  let lastId = '';
  while (true) {
    const where = lastId ? { tenant_id: tenantId, _id: _.gt(lastId) } : { tenant_id: tenantId };
    const res = await db.collection(collectionName)
      .where(where).orderBy('_id', 'asc').limit(pageSize).get();
    const page = (res && res.data) || [];
    for (let i = 0; i < page.length; i += 1) rows.push(page[i]);
    if (rows.length > budgetLimit) throw incomplete('V2_SCAN_LIMIT');
    if (page.length < pageSize) return rows;
    const nextId = page.length ? String(page[page.length - 1]._id) : '';
    if (!nextId || nextId === lastId) throw incomplete('V2_SCAN_CURSOR');
    lastId = nextId;
  }
}

async function v2ReadSources(tenantId) {
  const budget = aggregationV2.V2.SCAN_BUDGET;
  const oilRows = await v2ScanAll(C.COLLECTION_OIL_RECORDS, tenantId, budget);
  const ledgerRows = await v2ScanAll(C.COLLECTION_LEDGER_ENTRIES, tenantId, budget);
  const userRows = await v2ScanAll(C.COLLECTION_USERS, tenantId, budget);
  return { oilRows: oilRows, ledgerRows: ledgerRows, userRows: userRows };
}

/** 券额（分）：缺失=0；存在须为非负安全整数，否则 DATA_INCONSISTENT。 */
function v2CouponCentsOf(row) {
  const value = row.couponAmountCents;
  if (value === undefined || value === null) return 0;
  const cents = Number(value);
  if (!Number.isSafeInteger(cents) || cents < 0) throw inconsistent('COUPON_INVALID');
  return cents;
}

/** 有效订单解析（V2）：整行跳过未确认/软删；消费=实收+原始欠+券；含券单纳入候选（DEV-03）。 */
function v2ParseOil(rows) {
  const orders = [];
  const debtByIdentity = {};
  rows.forEach(function (row) {
    if (row.confirmed === false) return; // 整行跳过且不检查金额（§11-Q2）
    if (row.deleted === true) return;
    const paid = moneyCents(row.paid_amount, 'PAID');
    const debt = moneyCents(row.debt_amount, 'DEBT');
    const coupon = v2CouponCentsOf(row);
    const milli = volumeMilli(row.amount);
    const requestId = typeof row.request_id === 'string' ? row.request_id.trim() : '';
    const operatorOpenid = typeof row.operator_openid === 'string' ? row.operator_openid.trim() : '';
    const isOrder = !!requestId || !!operatorOpenid || paid > 0 || debt > 0 || coupon > 0;
    if (!isOrder) return;
    const identity = typeof row.user_openid === 'string' ? row.user_openid.trim() : '';
    if (!identity) throw inconsistent('OWNER_MISSING');
    const cents = addSafe(addSafe(paid, debt), coupon);
    orders.push({
      id: String(row._id), identity: identity,
      paid: paid, debt: debt, coupon: coupon, cents: cents,
      milli: milli, at: toTimeMs(row.recorded_at),
    });
    debtByIdentity[identity] = addSafe(debtByIdentity[identity] || 0, debt);
  });
  return { orders: orders, debtByIdentity: debtByIdentity };
}

/** 手工/附属账解析（V2）：ledger 侧 confirmed===true 才计；bookId 缺省 work。 */
function v2ParseLedger(rows, tenantId) {
  const entries = [];
  rows.forEach(function (row) {
    if (row.confirmed !== true) return;
    if (row.deleted === true) return;
    let direction;
    if (row.direction === C.DIRECTION.EXPENSE) direction = C.DIRECTION.EXPENSE;
    else if (row.direction === C.DIRECTION.INCOME) direction = C.DIRECTION.INCOME;
    else throw inconsistent('LEDGER_DIRECTION');
    entries.push({
      id: String(row._id),
      direction: direction,
      amount: moneyCents(row.amount, 'LEDGER'),
      at: toTimeMs(row.occurred_at),
      source: typeof row.source_type === 'string' ? row.source_type : '',
      categoryKey: typeof row.category_key === 'string' ? row.category_key : '',
      bookId: row.bookId ? String(row.bookId) : (V2.BOOK_WORK_PREFIX + tenantId),
    });
  });
  return entries;
}

function v2BucketLabel(period, index) {
  if (period.type === 'month') return String(index + 1) + '日';
  return String(index + 1) + '月';
}

/** 快照累计（按账本）：orders 仅 work 账本计入；ledger 按 bookId 过滤。 */
function v2ComputeSnapshot(input) {
  const period = input.period;
  const bookId = input.bookId;
  const useOrders = bookId === (V2.BOOK_WORK_PREFIX + input.tenantId);
  const n = period.buckets.length;
  const bucketIncome = new Array(n).fill(0);
  const bucketExpense = new Array(n).fill(0);
  const bucketConsumption = new Array(n).fill(0);
  const bucketConsumers = [];
  for (let i = 0; i < n; i += 1) bucketConsumers.push(new Set());
  let actualReceipts = 0;
  let couponIncome = 0;
  let debtRecovery = 0;
  let otherIncome = 0;
  let expenseTotal = 0;
  let couponExpense = 0;
  const expenseByKey = {};
  let consumption = 0;
  let orderCount = 0;
  let volumeMilli = 0;
  const contributionsMap = new Map();

  if (useOrders) {
    input.orders.forEach(function (order) {
      const index = bucketIndexFor(period, order.at);
      if (index === -1) return;
      actualReceipts = addSafe(actualReceipts, order.paid);
      couponIncome = addSafe(couponIncome, order.coupon);
      bucketIncome[index] = addSafe(bucketIncome[index], addSafe(order.paid, order.coupon));
      consumption = addSafe(consumption, order.cents);
      orderCount += 1;
      volumeMilli = addSafe(volumeMilli, order.milli);
      bucketConsumption[index] = addSafe(bucketConsumption[index], order.cents);
      bucketConsumers[index].add(order.identity);
      let row = contributionsMap.get(order.identity);
      if (!row) {
        row = {
          identity: order.identity, consumptionCents: 0, actualReceiptsCents: 0,
          originalDebtCents: 0, couponCents: 0, orderCount: 0, volumeMilli: 0,
          buckets: new Array(n).fill(0),
        };
        contributionsMap.set(order.identity, row);
      }
      row.consumptionCents = addSafe(row.consumptionCents, order.cents);
      row.actualReceiptsCents = addSafe(row.actualReceiptsCents, order.paid);
      row.originalDebtCents = addSafe(row.originalDebtCents, order.debt);
      row.couponCents = addSafe(row.couponCents, order.coupon);
      row.orderCount += 1;
      row.volumeMilli = addSafe(row.volumeMilli, order.milli);
      row.buckets[index] = addSafe(row.buckets[index], order.cents);
    });
  }

  input.ledger.forEach(function (entry) {
    if (entry.bookId !== bookId) return;
    const index = bucketIndexFor(period, entry.at);
    if (index === -1) return;
    if (entry.direction === C.DIRECTION.INCOME) {
      if (entry.source === C.SOURCE.DEBT_SETTLEMENT) debtRecovery = addSafe(debtRecovery, entry.amount);
      else otherIncome = addSafe(otherIncome, entry.amount);
      bucketIncome[index] = addSafe(bucketIncome[index], entry.amount);
      return;
    }
    expenseTotal = addSafe(expenseTotal, entry.amount);
    bucketExpense[index] = addSafe(bucketExpense[index], entry.amount);
    if (entry.source === 'coupon') {
      couponExpense = addSafe(couponExpense, entry.amount);
    } else {
      const key = EXPENSE_KEYS.indexOf(entry.categoryKey) === -1 ? 'other' : entry.categoryKey;
      expenseByKey[key] = addSafe(expenseByKey[key] || 0, entry.amount);
    }
  });

  const incomeCents = addSafe(addSafe(actualReceipts, couponIncome), addSafe(debtRecovery, otherIncome));
  const composition = [];
  if (couponExpense > 0) {
    composition.push({ key: 'coupon', label: '代金券', direction: 'expense', amountCents: couponExpense });
  }
  C.EXPENSE_CATEGORIES.forEach(function (item) {
    const cents = expenseByKey[item.key] || 0;
    if (cents > 0) composition.push({ key: item.key, label: item.label, direction: 'expense', amountCents: cents });
  });

  const contributionsList = Array.from(contributionsMap.values());
  contributionsList.sort(function (a, b) {
    if (b.consumptionCents !== a.consumptionCents) return b.consumptionCents - a.consumptionCents;
    return a.identity < b.identity ? -1 : a.identity > b.identity ? 1 : 0;
  });
  const snapshotVersion = crypto.createHash('sha256').update(contributionsList.map(function (row) {
    return [row.identity, row.consumptionCents, row.orderCount, row.volumeMilli].join('|');
  }).join('\n'), 'utf8').digest('hex');

  return {
    buckets: {
      income: bucketIncome,
      expense: bucketExpense,
      consumption: bucketConsumption,
      consumers: bucketConsumers.map(function (set) { return set.size; }),
    },
    totals: {
      incomeCents: incomeCents,
      actualReceiptsCents: actualReceipts,
      couponIncomeCents: couponIncome,
      debtRecoveryCents: debtRecovery,
      otherIncomeCents: otherIncome,
      expenseCents: expenseTotal,
      couponExpenseCents: couponExpense,
      balanceCents: incomeCents - expenseTotal,
      consumptionCents: consumption,
      orderCount: orderCount,
      volumeMilli: volumeMilli,
      composition: composition,
    },
    contributions: contributionsList,
    snapshotVersion: snapshotVersion,
  };
}

async function v2WriteMeta(metaId, row, stage) {
  if (V2_STATE.rebuildFailpoint === stage) throw incomplete('FAILPOINT_' + stage);
  await db.collection(V2C.aggregates).doc(metaId).set({ data: row });
}

/**
 * 版本化聚合读取：源摘要→版本决策（reuse/refresh/rebuild）；
 * rebuild 时重算并覆盖 stat_aggregates meta 行＋customer_contributions 客户行（版本+1）。
 * 返回 { version, payload, cached, sources }。
 */
async function v2LoadAggregate(tenantId, bookId, period, asOf) {
  const sources = await v2ReadSources(tenantId);
  if (V2_STATE.rebuildFailpoint === 'rebuild-read') throw incomplete('FAILPOINT_REBUILD_READ');
  const digest = aggregationV2.sourceDigest(sources);
  const metaId = aggregationV2.metaIdOf(tenantId, bookId, period.type, period.key);
  const meta = await v2GetDoc(V2C.aggregates, metaId);
  const decision = aggregationV2.decideVersion(meta, digest.all, v2Now());
  const usableMeta = meta && meta.payload && String(meta.bookId) === bookId;
  if (decision.mode === 'reuse' && usableMeta) {
    return { version: meta.aggregationVersion, payload: meta.payload, cached: true, sources: sources };
  }
  if (decision.mode === 'refresh' && usableMeta) {
    const refreshed = Object.assign({}, meta, { computedAtMs: v2Now() });
    // 真云 SDK 的 set() 拒收含 _id 的 data（'不能更新_id的值'）；读回的 meta 带 _id，必须剔除。
    delete refreshed._id;
    await v2WriteMeta(metaId, refreshed, 'refresh-write');
    return { version: meta.aggregationVersion, payload: meta.payload, cached: true, sources: sources };
  }
  // rebuild：先算后写（failpoint 在写前触发 → 全部不生效）。
  const parsedOil = v2ParseOil(sources.oilRows);
  const parsedLedger = v2ParseLedger(sources.ledgerRows, tenantId);
  const snapshot = v2ComputeSnapshot({
    tenantId: tenantId, period: period, bookId: bookId,
    orders: parsedOil.orders, ledger: parsedLedger,
  });
  // 注册口径（DEV-03/CUS-02）：registered_at 优先、缺省 created_at；迁入不冒充注册。
  const registeredBucket = new Array(period.buckets.length).fill(0);
  let registeredCount = 0;
  let newRegistered = 0;
  sources.userRows.forEach(function (row) {
    if (row.deleted === true) return;
    if (row.role !== C.ROLE.USER) return;
    registeredCount += 1;
    const createdMs = toTimeMs(row.registered_at !== undefined ? row.registered_at : row.created_at);
    if (inPeriod(period, createdMs)) {
      newRegistered += 1;
      const index = bucketIndexFor(period, createdMs);
      if (index !== -1) registeredBucket[index] += 1;
    }
  });
  const payload = {
    version: decision.version,
    bookId: bookId,
    buckets: Object.assign(snapshot.buckets, {
      newRegistered: registeredBucket,
      registeredCount: registeredCount,
      newRegisteredCount: newRegistered,
    }),
    totals: Object.assign(snapshot.totals, {
      consumingCustomerCount: snapshot.contributions.length,
    }),
    contributions: snapshot.contributions,
    debtByIdentity: parsedOil.debtByIdentity,
    snapshotVersion: snapshot.snapshotVersion,
  };
  const row = aggregationV2.buildMetaRow({
    tenantId: tenantId, bookId: bookId, periodType: period.type, period: period.key,
    version: decision.version, digest: digest.all, computedAtMs: v2Now(), asOf: asOf, payload: payload,
  });
  if (V2_STATE.rebuildFailpoint === 'rebuild-write') throw incomplete('FAILPOINT_REBUILD_WRITE');
  const contributionRows = contributions.buildContributionRows(
    (function () {
      const map = new Map();
      payload.contributions.forEach(function (c) { map.set(c.identity, c); });
      return map;
    })(),
    { tenantId: tenantId, bookId: bookId, periodType: period.type, period: period.key, version: decision.version, computedAtMs: v2Now() }
  );
  for (let i = 0; i < contributionRows.length; i += 1) {
    const c = contributionRows[i];
    await db.collection(V2C.contributions).doc(contributions.contributionIdOf(
      tenantId, bookId, period.type, period.key, c.customerId
    )).set({ data: c });
  }
  await v2WriteMeta(metaId, row, 'rebuild-write');
  return { version: decision.version, payload: payload, cached: false, sources: sources };
}

function v2Base(period, asOf, version) {
  return {
    schemaVersion: 2,
    currency: 'CNY',
    timezone: C.TIME_ZONE,
    periodType: period.type,
    period: period.key,
    start: v2ShIso(period.startMs),
    endExclusive: v2ShIso(period.endMs),
    asOf: v2ShIso(asOf),
    complete: true,
    aggregationVersion: version,
  };
}

/* ---------- V2 四个动作 ---------- */

async function v2MoneyOverview(event, verdict, period, bookId, asOf, requestId) {
  const agg = await v2LoadAggregate(verdict.tenantId, bookId, period, asOf);
  const t = agg.payload.totals;
  const series = period.buckets.map(function (bucket, index) {
    const state = aggregationV2.bucketStateV2(bucket, asOf);
    if (!state.occurred) {
      return {
        bucket: bucket.key, label: v2BucketLabel(period, index),
        incomeCents: null, expenseCents: null, balanceCents: null, partial: false,
      };
    }
    const income = agg.payload.buckets.income[index];
    const expense = agg.payload.buckets.expense[index];
    return {
      bucket: bucket.key, label: v2BucketLabel(period, index),
      incomeCents: income, expenseCents: expense, balanceCents: income - expense,
      partial: state.partial,
    };
  });
  return v2Ok(Object.assign(v2Base(period, asOf, agg.version), {
    bookId: bookId,
    incomeCents: t.incomeCents,
    actualReceiptsCents: t.actualReceiptsCents,
    couponIncomeCents: t.couponIncomeCents,
    expenseCents: t.expenseCents,
    couponExpenseCents: t.couponExpenseCents,
    balanceCents: t.balanceCents,
    series: series,
    composition: t.composition,
  }));
}

async function v2CustomerOverview(event, verdict, period, bookId, asOf, requestId) {
  const agg = await v2LoadAggregate(verdict.tenantId, bookId, period, asOf);
  const t = agg.payload.totals;
  const b = agg.payload.buckets;
  const series = period.buckets.map(function (bucket, index) {
    const state = aggregationV2.bucketStateV2(bucket, asOf);
    if (!state.occurred) {
      return {
        bucket: bucket.key, label: v2BucketLabel(period, index),
        consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null, partial: false,
      };
    }
    return {
      bucket: bucket.key, label: v2BucketLabel(period, index),
      consumingCustomerCount: b.consumers[index],
      newRegisteredCustomerCount: b.newRegistered[index],
      consumptionCents: b.consumption[index],
      partial: state.partial,
    };
  });
  return v2Ok(Object.assign(v2Base(period, asOf, agg.version), {
    registeredCustomerCount: b.registeredCount,
    newRegisteredCustomerCount: b.newRegisteredCount,
    consumingCustomerCount: t.consumingCustomerCount,
    consumptionCents: t.consumptionCents,
    orderCount: t.orderCount,
    series: series,
  }));
}

async function v2CustomerRanking(event, verdict, period, bookId, asOf, requestId) {
  let pageSize = V2.RANK_PAGE_DEFAULT;
  if (event.pageSize !== undefined) {
    if (typeof event.pageSize !== 'number' || !Number.isInteger(event.pageSize) ||
        event.pageSize < 1 || event.pageSize > V2.RANK_PAGE_MAX) {
      return v2Fail('INVALID_PARAM', requestId, false);
    }
    pageSize = event.pageSize;
  }
  const agg = await v2LoadAggregate(verdict.tenantId, bookId, period, asOf);
  const sorted = agg.payload.contributions.slice().sort(function (a, b) {
    if (b.consumptionCents !== a.consumptionCents) return b.consumptionCents - a.consumptionCents;
    return a.identity < b.identity ? -1 : a.identity > b.identity ? 1 : 0;
  });
  const snapshotVersion = agg.payload.snapshotVersion;
  let offset = 0;
  if (event.cursor !== undefined && event.cursor !== null && event.cursor !== '') {
    const cur = decodeCursor(String(event.cursor));
    const shapeOk = !!cur &&
      cur.v === 2 &&
      cur.tenant === verdict.tenantId &&
      cur.bookId === bookId &&
      cur.periodType === period.type &&
      cur.period === period.key &&
      Number.isInteger(cur.offset) && cur.offset >= 0 && cur.offset <= sorted.length;
    if (!shapeOk) return v2Fail('INVALID_PARAM', requestId, false);
    if (cur.snapshotVersion !== snapshotVersion) return v2Fail('CURSOR_EXPIRED', requestId, false);
    offset = cur.offset;
  }
  const userByOpenid = {};
  agg.sources.userRows.forEach(function (user) {
    if (user.deleted === true) return;
    if (userByOpenid[user._openid] === undefined) userByOpenid[user._openid] = user;
  });
  const items = sorted.slice(offset, offset + pageSize).map(function (row, index) {
    const user = userByOpenid[row.identity];
    return {
      rank: offset + index + 1,
      customerId: user ? String(user._id) : null,
      displayName: user ? String(user.nick_name || '') : '历史客户',
      internalCode: user && user.internalCode ? String(user.internalCode) : null,
      consumptionCents: row.consumptionCents,
      orderCount: row.orderCount,
      detailAvailable: !!user,
    };
  });
  const hasMore = offset + pageSize < sorted.length;
  const nextCursor = hasMore
    ? encodeCursor({
        v: 2, tenant: verdict.tenantId, bookId: bookId,
        periodType: period.type, period: period.key,
        offset: offset + pageSize, snapshotVersion: snapshotVersion,
      })
    : null;
  return v2Ok(Object.assign(v2Base(period, asOf, agg.version), {
    items: items,
    total: sorted.length,
    nextCursor: nextCursor,
  }));
}

async function v2CustomerDetail(event, verdict, period, bookId, asOf, requestId, role) {
  // API-06：customerDetail 的目标对象参数名＝customerId（userId 在保留字段清单里，伪造即拒）。
  const userId = event.customerId === undefined || event.customerId === null ? '' : String(event.customerId);
  if (!userId) return v2Fail('INVALID_PARAM', requestId, false);
  const target = await v2GetDoc(C.COLLECTION_USERS, userId);
  const sameTenant = !!target && target.deleted !== true &&
    String(target.tenant_id || '') === verdict.tenantId;
  const ownerOk = role === 'manager' ||
    (!!target && String(target.assignedSalesId || '') === String(verdict.memberId || ''));
  if (!sameTenant || !ownerOk) return v2Fail('NOT_FOUND', requestId, false);
  const identity = typeof target._openid === 'string' ? target._openid : '';
  if (!identity) return v2Fail('NOT_FOUND', requestId, false);

  const agg = await v2LoadAggregate(verdict.tenantId, bookId, period, asOf);
  const row = agg.payload.contributions.filter(function (c) { return c.identity === identity; })[0] || null;
  const series = period.buckets.map(function (bucket, index) {
    const state = aggregationV2.bucketStateV2(bucket, asOf);
    if (!state.occurred) {
      return { bucket: bucket.key, label: v2BucketLabel(period, index), consumptionCents: null, partial: false };
    }
    return {
      bucket: bucket.key, label: v2BucketLabel(period, index),
      consumptionCents: row ? row.buckets[index] : 0,
      partial: state.partial,
    };
  });
  const settledCents = moneyCents(target.debt_settled_total, 'SETTLED');
  const currentDebtCents = Math.max(0, (agg.payload.debtByIdentity[identity] || 0) - settledCents);
  return v2Ok(Object.assign(v2Base(period, asOf, agg.version), {
    profileSummary: {
      displayName: String(target.nick_name || ''),
      internalCode: target.internalCode ? String(target.internalCode) : null,
    },
    consumptionCents: row ? row.consumptionCents : 0,
    actualReceiptsCents: row ? row.actualReceiptsCents : 0,
    originalDebtCents: row ? row.originalDebtCents : 0,
    couponCents: row ? row.couponCents : 0,
    orderCount: row ? row.orderCount : 0,
    actualLitres: row ? row.volumeMilli / 100 : 0,
    currentDebtCents: currentDebtCents,
    debtAsOf: v2ShIso(asOf),
    series: series,
    recentRecordsCursor: encodeCursor({
      v: 2, tenant: verdict.tenantId, customerId: String(target._id), asOf: v2ShIso(asOf),
    }),
  }));
}

async function handleStatisticsV2(event) {
  const requestId = v2RequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return v2Fail('INVALID_PARAM', requestId, false);
    for (let i = 0; i < V2.RESERVED.length; i += 1) {
      if (event[V2.RESERVED[i]] !== undefined) return v2Fail('INVALID_PARAM', requestId, false);
    }
    const action = String(event.action || '');
    const allowedByAction = {
      moneyOverview: ['periodType', 'period', 'bookId'],
      customerOverview: ['periodType', 'period', 'bookId'],
      customerRanking: ['periodType', 'period', 'bookId', 'pageSize', 'cursor'],
      customerDetail: ['periodType', 'period', 'bookId', 'customerId'],
    };
    const extra = v2ExtraParams(event, allowedByAction[action] || []);
    if (extra.length) return v2Fail('INVALID_PARAM', requestId, false);

    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2Fail(loaded.error, requestId, false);
    const verdict = loaded.verdict;
    const role = v2RoleOf(verdict);
    if (!role) return v2Fail('FORBIDDEN', requestId, false);

    const period = parsePeriod(event.periodType, event.period);
    if (!period) return v2Fail('INVALID_PARAM', requestId, false);
    const asOf = v2Now();
    const workId = V2.BOOK_WORK_PREFIX + verdict.tenantId;
    let bookId = workId;
    if (action === 'moneyOverview') {
      if (event.bookId === undefined || event.bookId === null || String(event.bookId).trim() === '') {
        return v2Fail('INVALID_PARAM', requestId, false);
      }
      const book = await v2ResolveBook(verdict.tenantId, event.bookId);
      if (!book.ok) return v2Fail(book.code, requestId, false);
      bookId = book.bookId;
    } else if (event.bookId !== undefined) {
      const book = await v2ResolveBook(verdict.tenantId, event.bookId);
      if (!book.ok || book.bookId !== workId) return v2Fail('INVALID_PARAM', requestId, false);
    }

    if (role === 'sales') {
      // SEC-04（统计侧）：sales 仅 customerDetail 且本人归属；概览类一律 FORBIDDEN。
      if (action !== 'customerDetail') return v2Fail('FORBIDDEN', requestId, false);
      return await v2CustomerDetail(event, verdict, period, bookId, asOf, requestId, role);
    }
    if (action === 'moneyOverview') return await v2MoneyOverview(event, verdict, period, bookId, asOf, requestId);
    if (action === 'customerOverview') return await v2CustomerOverview(event, verdict, period, bookId, asOf, requestId);
    if (action === 'customerRanking') return await v2CustomerRanking(event, verdict, period, bookId, asOf, requestId);
    if (action === 'customerDetail') return await v2CustomerDetail(event, verdict, period, bookId, asOf, requestId, role);
    return v2Fail('INVALID_PARAM', requestId, false);
  } catch (err) {
    if (err && err.statCode === C.CODE.AGGREGATION_INCOMPLETE) {
      return v2Fail('AGGREGATION_INCOMPLETE', requestId, true);
    }
    if (err && err.statCode === C.CODE.DATA_INCONSISTENT) {
      return v2Fail('DATA_INCONSISTENT', requestId, false);
    }
    console.error('[statistics] V2 执行失败', { code: (err && err.reason) || 'UNEXPECTED', requestId: requestId });
    return v2Fail('RETRYABLE', requestId, true);
  }
}

exports.main = async function (event) {
  event = event || {};
  // B08：schemaVersion:2 且命中四动作 → V2 处理器（旧动作/旧信封逐字节保留）。
  if (typeof event === 'object' && event.schemaVersion === 2 &&
      C.ACTIONS.indexOf(String(event.action || '')) !== -1) {
    return handleStatisticsV2(event);
  }
  const openid = cloud.getWXContext().OPENID;
  if (!openid) return fail(C.CODE.UNAUTHENTICATED);

  try {
    const caller = await getCaller(openid);
    if (!isEffectiveAdmin(caller)) return fail(C.CODE.FORBIDDEN);
    const action = event.action;
    if (typeof action !== 'string' || C.ACTIONS.indexOf(action) === -1) return fail(C.CODE.INVALID_ARGUMENT);
    const hasReserved = C.RESERVED_FIELDS.some(function (key) { return event[key] !== undefined; });
    if (hasReserved) return fail(C.CODE.INVALID_ARGUMENT);
    if (action !== 'customerDetail' && event.userId !== undefined) return fail(C.CODE.INVALID_ARGUMENT);
    if (action !== 'customerRanking' && (event.pageSize !== undefined || event.cursor !== undefined)) {
      return fail(C.CODE.INVALID_ARGUMENT);
    }
    const period = parsePeriod(event.periodType, event.period);
    if (!period) return fail(C.CODE.INVALID_ARGUMENT);

    const tenantId = caller.tenant_id;
    const asOf = Date.now();
    const base = {
      schemaVersion: 1,
      periodType: period.type,
      period: period.key,
      timeZone: C.TIME_ZONE,
      startAt: period.startMs,
      endAt: period.endMs,
      asOf: asOf,
      complete: true,
    };

    if (action === 'moneyOverview') {
      return ok(Object.assign(base, await moneyView(period, tenantId, asOf)));
    }
    if (action === 'customerOverview') {
      return ok(Object.assign(base, await customerView(period, tenantId, asOf)));
    }
    if (action === 'customerRanking') {
      let pageSize = C.RANK_PAGE_DEFAULT;
      if (event.pageSize !== undefined) {
        if (typeof event.pageSize !== 'number' || !Number.isInteger(event.pageSize) ||
            event.pageSize < 1 || event.pageSize > C.RANK_PAGE_MAX) {
          return fail(C.CODE.INVALID_ARGUMENT);
        }
        pageSize = event.pageSize;
      }
      const ranking = await rankingView(pageSize, event, period, tenantId);
      if (ranking.expired) return fail(C.CODE.CURSOR_EXPIRED);
      return ok(Object.assign(base, {
        items: ranking.items,
        totalCustomers: ranking.totalCustomers,
        hasMore: ranking.hasMore,
        nextCursor: ranking.nextCursor,
        snapshotVersion: ranking.snapshotVersion,
      }));
    }
    if (action === 'customerDetail') {
      const userId = event.userId;
      if (typeof userId !== 'string' || userId.trim() === '') return fail(C.CODE.INVALID_ARGUMENT);
      const detail = await detailView(userId, period, tenantId, asOf);
      if (!detail) return fail(C.CODE.NOT_FOUND);
      return ok(Object.assign(base, detail));
    }
    // action 已在入口校验为四枚举之一，这里兜底不可达；保留固定返回防止未来漏分支。
    return fail(C.CODE.INVALID_ARGUMENT);
  } catch (err) {
    if (err && err.statCode === C.CODE.DATA_INCONSISTENT) return fail(C.CODE.DATA_INCONSISTENT);
    if (err && err.statCode === C.CODE.AGGREGATION_INCOMPLETE) return fail(C.CODE.AGGREGATION_INCOMPLETE);
    console.error('[statistics] 执行失败', { code: (err && err.reason) || 'UNEXPECTED' });
    return fail(C.CODE.INTERNAL_ERROR);
  }
};

// 本地用例专用（生产不调用）：时钟注入与聚合重建失败注入。
exports._test = {
  setNow: function (ms) {
    V2_STATE.nowMs = ms === undefined || ms === null ? null : Number(ms);
  },
  setRebuildFailpoint: function (stage) {
    V2_STATE.rebuildFailpoint = stage === undefined || stage === null || stage === ''
      ? null : String(stage);
  },
};
