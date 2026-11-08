/**
 * 云函数：tenantMigrate（第 22 轮 B22-1，**一次性回填、可重跑**）
 *
 * 职责：把现有全部数据的 `tenant_id` 补成默认租户（磊城 `leicheng`）——
 *   · **只补字段，不改其它值**（金额、归属快照、状态、openid 一个都不动）；
 *   · **幂等**：只处理"没有 tenant_id"的文档；第二遍跑必定 0 改动；
 *   · 逐集合回报 `{ scanned, patched }`，集合不存在（还没建）算**跳过**，不算故障。
 *
 * 调用方式（X 的闸门）：
 *   · 云开发控制台"云函数测试"直接调（控制台调用**没有 OPENID** → 走运维通道）；
 *   · 或小程序端由**本租户 admin** 调用（OPENID 存在 → 必须 admin，普通用户 FORBIDDEN）。
 *   · `{ dryRun: true }` 只统计不写库（先看一眼要补多少条）。
 *
 * V2.1 / B01-R03: plan every collection before any write. A missing-tenant
 * users row with a non-default accountId requires explicit membership sync,
 * never a guessed default tenant. Execute re-reads the complete candidate
 * set in one doc-only transaction; conflict/capacity/failure never falls back
 * to partial batches. Real migrations/deployment still require X authorization.
 *
 * ⚠️ 上线顺序（写在明面上）：**先部署本函数并跑完回填，再部署其余按 tenant 过滤的云函数**
 *   （或一起部署后立刻回填）。回填前，没有 tenant_id 的旧数据在按租户过滤的函数里是**看不见**的 ——
 *   这是有意的：宁可短暂看不到，也不能让"缺字段 = 谁都能看"变成隔离漏洞。
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

/** ⚠️ 与 utils/config.js 保持一致，改动时两边同步（K-24 守） */
const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_STORES: 'stores',
  COLLECTION_REQUESTS: 'requests',
  COLLECTION_OIL_RECORDS: 'oil_records',
  COLLECTION_LEDGER_ENTRIES: 'ledger_entries',
  COLLECTION_SHIFTS: 'shifts',
  COLLECTION_SERVICE_ITEMS: 'service_items',
  ROLE: { ADMIN: 'admin' },
  DEFAULT_TENANT: 'leicheng',
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    MEMBERSHIP_SYNC_REQUIRED: 'MEMBERSHIP_SYNC_REQUIRED',
    INTERNAL: 'INTERNAL',
  },
  BATCH: 100,
};

function ok(data) {
  return { ok: true, data };
}

function fail(code, message) {
  return { ok: false, code, message };
}

async function getCaller(openid) {
  if (!openid) return null;
  const res = await db
    .collection(C.COLLECTION_USERS)
    .where({ _openid: openid })
    .limit(1)
    .get();
  return (res.data && res.data[0]) || null;
}

/** 集合不存在（还没建）→ 跳过；其它错误照旧抛出（那是真故障） */
function isCollectionMissing(err) {
  const code = err && (err.errCode || err.code);
  const message = String((err && err.message) || '');
  return code === -502005 || /Db or Table not exist|collection.*(?:not exist|不存在)/i.test(message);
}

function mappedAccount(row) {
  // Only a missing field, explicit null and the empty string are legacy defaults.
  // false/0/arrays/objects/whitespace/stale account references must fail closed.
  return Object.prototype.hasOwnProperty.call(row, 'accountId') && row.accountId !== null && row.accountId !== '';
}

function syncRequired() {
  const err = new Error('MEMBERSHIP_SYNC_REQUIRED');
  err.migrationCode = C.CODE.MEMBERSHIP_SYNC_REQUIRED;
  return err;
}

/** Complete stable keyset scan; no writes and no first-page early acceptance. */
async function scanMissingIds(name) {
  const missing = [];
  let scanned = 0;
  let lastId = '';
  let mappedConflict = false;
  for (;;) {
    const query = lastId ? db.collection(name).where({ _id: db.command.gt(lastId) }) : db.collection(name);
    const res = await query.orderBy('_id', 'asc').limit(C.BATCH).get();
    const page = res.data || [];
    scanned += page.length;
    page.forEach((row) => {
      if (!row.tenant_id) {
        missing.push(row._id);
        if (name === C.COLLECTION_USERS && mappedAccount(row)) mappedConflict = true;
      }
    });
    if (page.length < C.BATCH) break;
    const nextId = String(page[page.length - 1]._id);
    if (nextId <= lastId) throw new Error('UNSTABLE_MIGRATION_SCAN');
    lastId = nextId;
  }
  return { scanned: scanned, ids: missing, mappedConflict: mappedConflict };
}

async function readCandidate(transaction, name, id) {
  try { return (await transaction.collection(name).doc(id).get()).data || null; }
  catch (err) {
    // Do not hide permission/transport/collection errors as a missing document.
    if (err && (err.code === 'DATABASE_DOCUMENT_NOT_EXIST' || /document.*(?:not exist|not found)/i.test(String(err.message || '')))) return null;
    throw err;
  }
}

const COLLECTIONS = [
  C.COLLECTION_USERS,
  C.COLLECTION_REQUESTS,
  C.COLLECTION_OIL_RECORDS,
  C.COLLECTION_LEDGER_ENTRIES,
  C.COLLECTION_SHIFTS,
  C.COLLECTION_SERVICE_ITEMS,
  C.COLLECTION_STORES,
];

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  let caller = null;

  // 小程序端调用一定带 OPENID → 必须本租户 admin；控制台调用没有 OPENID → 运维通道
  if (OPENID) {
    caller = await getCaller(OPENID);
    const isAdmin = !!caller && caller.is_active !== false && caller.role === C.ROLE.ADMIN;
    if (!caller) return fail(C.CODE.UNAUTHORIZED, '请先完成注册');
    if (!isAdmin) return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');
  }

  const dryRun = event.dryRun === true;

  try {
    const report = {};
    const plans = [];
    for (let i = 0; i < COLLECTIONS.length; i += 1) {
      const name = COLLECTIONS[i];
      let scan;
      try {
        scan = await scanMissingIds(name);
      } catch (err) {
        if (!isCollectionMissing(err)) throw err;
        report[name] = { scanned: 0, patched: 0, skipped: true };
        continue;
      }
      plans.push({ name: name, scan: scan });
      report[name] = { scanned: scan.scanned, patched: dryRun ? scan.ids.length : 0, skipped: false };
    }

    // Reject the complete plan before touching even an earlier legal row or
    // another collection. dryRun has the same mapping-conflict semantics.
    if (plans.some((plan) => plan.scan.mappedConflict)) throw syncRequired();
    if (!dryRun && plans.some((plan) => plan.scan.ids.length)) {
      const patched = await db.runTransaction(async (transaction) => {
        if (caller) {
          const current = await readCandidate(transaction, C.COLLECTION_USERS, caller._id);
          if (!current || current._openid !== OPENID || current.is_active === false || current.role !== C.ROLE.ADMIN) {
            const err = new Error('FORBIDDEN'); err.migrationCode = C.CODE.FORBIDDEN; throw err;
          }
        }
        const pending = [], counts = {};
        // Read and validate every planned document before the first update.
        for (const plan of plans) {
          counts[plan.name] = 0;
          for (const id of plan.scan.ids) {
            const row = await readCandidate(transaction, plan.name, id);
            if (!row) continue;
            // A binding committed after scanning wins. Abort this migration,
            // not the other transaction, even if it also supplied a tenant.
            if (plan.name === C.COLLECTION_USERS && mappedAccount(row)) throw syncRequired();
            if (row.tenant_id) continue; // never overwrite a newly explicit tenant
            pending.push({ name: plan.name, id: id });
          }
        }
        for (const item of pending) {
          await transaction.collection(item.name).doc(item.id).update({ data: { tenant_id: C.DEFAULT_TENANT } });
          counts[item.name]++;
        }
        return counts;
      });
      Object.keys(patched).forEach((name) => { report[name].patched = patched[name]; });
    }
    const totalPatched = Object.values(report).reduce((sum, row) => sum + row.patched, 0);

    // 留痕只记"补了哪些集合、各多少条"，不打印任何文档内容 / openid（AGENTS.md 硬规则 6）
    console.log('[tenantMigrate] done', { dryRun: dryRun, totalPatched: totalPatched });

    return ok({
      tenantId: C.DEFAULT_TENANT,
      dryRun: dryRun,
      totalPatched: totalPatched,
      report: report,
    });
  } catch (err) {
    if (err && err.migrationCode === C.CODE.MEMBERSHIP_SYNC_REQUIRED) return fail(C.CODE.MEMBERSHIP_SYNC_REQUIRED, '已映射用户需要先核对成员归属，本次回填写入0');
    if (err && err.migrationCode === C.CODE.FORBIDDEN) return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');
    console.error('[tenantMigrate] 执行失败', { code: 'MIGRATION_FAILED_OR_UNKNOWN' });
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

exports._test = {
  // 仅供本地用例观察：把"集合清单"出去核一遍（生产不调用）
  collections: function () { return COLLECTIONS.slice(); },
};
