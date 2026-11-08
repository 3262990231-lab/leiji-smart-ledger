/**
 * 云函数：login
 * 职责：识别调用者身份（openid）、按需注册、返回角色与资料。
 *
 * 设计要点：
 * 1. 身份**只从 cloud.getWXContext() 取**，绝不接受前端传入的 openid。
 * 2. 注册是"幂等"的：同一个 openid 重复调用不会产生第二条记录。
 * 3. 管理员角色**只**来自数据库 users.role === 'admin'（第一个管理员用云开发控制台开通），
 *    注册流程永远拿不到 admin。判定来源收敛在"users.role"一处，见 docs/73 的 B0 契约。
 * 4. **第 22 轮（B22-2）多租户归属**：注册时可带扫码得到的 `invite: {t, s}` ——
 *    `t` = tenant_id、`s` = 门店 `code`（空 = 一租户一码，注册后走"选店"）。
 *    云函数用 `stores` 集合**校验存在且 active** 才落 `users.tenant_id / store_id`；
 *    **校验不过不阻断注册**：落默认租户 + 回 `inviteInvalid: true`（前端提示"邀请码无效，已按默认归属"）。
 *    没有码 = 默认租户、不落店。**前端传的 tenant_id/store_id 一律不认**（只认这里算出来的）。
 */

const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

/**
 * ⚠️ 云函数是独立打包上传的，无法 require 小程序端的 utils/config.js。
 * 这里的取值必须与 utils/config.js 保持一致，改动时两边同步。
 * （这是本项目唯一允许的"重复"，原因写在 docs/10-tech-design.md）
 */
const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_STORES: 'stores',
  ROLE: { USER: 'user', STAFF: 'staff', ADMIN: 'admin' },
  CODE: {
    OK: 'OK',
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_PARAM: 'INVALID_PARAM',
    NOT_FOUND: 'NOT_FOUND',
    // 第 23 轮 b2：listStores 查询失败（集合缺失 / 不可读）——
    // 必须与"正常但本租户没有门店"（ok + list:[]）和外层笼统 INTERNAL 都能区分开
    STORES_UNAVAILABLE: 'STORES_UNAVAILABLE',
    INTERNAL: 'INTERNAL',
  },
  // 昵称/门店名长度上限
  NICK_NAME_MAX: 30,
  // 第 22 轮：默认租户（现有数据全部回填成它）；与 utils/config.js 的 TENANT.default 是两份副本，
  // 一致性套件 K-24 会对着核。
  DEFAULT_TENANT: 'leicheng',
  TENANT_NAMES: { leicheng: '莆田' },
  // 门店归属留痕上限（只留最近 N 条）
  STORE_LOG_MAX: 50,
};

/** 租户显示名（认不出就回 id 本身，绝不空着） */
function tenantName(tenantId) {
  const key = String(tenantId || '');
  return C.TENANT_NAMES[key] || key; // deprecated legacy field; V2.1 uses tenantDisplayName, never this fallback
}

/** 调用者租户：只从 users 记录读；缺字段（未回填）按默认租户兜底 —— 前端传的一律不认 */
function tenantOf(user) {
  return (user && user.tenant_id) ? String(user.tenant_id) : C.DEFAULT_TENANT;
}

/**
 * V2.1: legacy mapping is read-only here; new registration/binding is explicit.
 * Existing legacy fields remain compatible; migration requires separate approval.
 */
async function ensureAccountMapping() { return; } // V2.1: no read-time migration.
async function findStore(tenantId, storeCode) {
  const t = String(tenantId || '');
  const s = String(storeCode || '');
  if (!t || !s) return null;
  const res = await db
    .collection(C.COLLECTION_STORES)
    .where({ tenant_id: t, code: s })
    .limit(1)
    .get()
    .catch(() => null);
  const store = (res && res.data && res.data[0]) || null;
  if (!store || store.deleted === true || store.active === false) return null;
  return store;
}

/**
 * "这个租户存在吗"的判据（一租户一码 `s` 为空时用）：
 * 本轮没有 tenants 集合，`stores` 是唯一的租户登记表 —— 至少有一个未停用门店才算存在。
 */
async function hasActiveStore(tenantId) {
  const t = String(tenantId || '');
  if (!t) return false;
  const res = await db
    .collection(C.COLLECTION_STORES)
    .where({ tenant_id: t, active: _.neq(false), deleted: _.neq(true) })
    .limit(1)
    .get()
    .catch(() => null);
  return !!(res && res.data && res.data[0]);
}

/** 归属信息（前端展示那一行"归属：磊城 · XX店"用的就是它；不下发任何 openid） */
function attributionOf(tenantId, store) {
  const t = String(tenantId || C.DEFAULT_TENANT);
  return {
    tenantId: t,
    tenantName: tenantName(t),
    storeId: (store && store._id) || '',
    storeName: (store && store.name) || '',
    storeActive: !!store && store.active !== false,
  };
}

/** 已注册用户的归属：tenant 从记录读；store 按 store_id 反查（且必须同租户） */
async function attributionFor(user) {
  const t = tenantOf(user);
  const storeId = String((user && user.store_id) || '');
  if (!storeId) return attributionOf(t, null);
  const res = await db.collection(C.COLLECTION_STORES).doc(storeId).get().catch(() => null);
  const row = res && res.data;
  if (!row || String(row.tenant_id || '') !== t || row.deleted === true) return attributionOf(t, null);
  return attributionOf(t, row);
}

/** 门店归属留痕（只存名字/角色快照，不存 openid） */
function storeLog(from, to, byName, byRole, note) {
  return {
    from: String(from || ''),
    to: String(to || ''),
    at: db.serverDate(),
    by_name: byName || '',
    by_role: byRole || '',
    note: note || '',
  };
}

/** 统一成功返回 */
function ok(data) {
  return { ok: true, data };
}

/** 统一失败返回 */
function fail(code, message) {
  return { ok: false, code, message };
}

/** 简单参数校验：非空字符串且不超长 */
function isValidText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

/** 手机号：允许不填；填了就必须是 11 位数字 */
function isValidPhone(phone) {
  if (!phone) return true;
  return /^\d{11}$/.test(String(phone).trim());
}

exports.main = async (event = {}) => {
  const gate = migrationGate.guard('login', event);
  if (gate) return gate;
  const { OPENID } = cloud.getWXContext();

  // 拿不到 openid 说明调用来源不可信，直接拒绝
  if (!OPENID) {
    return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');
  }

  const action = event.action || 'login';
  const users = db.collection(C.COLLECTION_USERS);

  try {
    const existing = await users.where({ _openid: OPENID }).limit(1).get();
    const found = existing.data && existing.data[0];

    // ---------- 登录 ----------
    if (action === 'login') {
      // 角色只认数据库。历史版本在这里还查过一份"管理员 openid 白名单"
      // （login / shiftList / userList 三份副本，且三份都是空数组）；
      // 按 docs/73 的 B0 契约已删除，管理员判定收敛为 users.role === 'admin' 一处。
      if (!found) {
        return ok({
          openid: OPENID,
          isRegistered: false,
          role: '',
          profile: null,
          attribution: null,
        });
      }

      // 第 24 轮 B24-2.4：注销过的微信号按"未注册"回（前端送注册页；
      // register 命中同一条 deleted:true 的记录时走恢复）
      if (found.deleted === true) {
        return ok({
          openid: OPENID,
          isRegistered: false,
          role: '',
          profile: null,
          attribution: null,
        });
      }

      // R2-B-A10A：停用账号不得经 legacy login 获得登录态/角色/归属。
      // 主认证链已由 verifyContextRecord 的 membership.isActive 拒绝；此处只补旧入口，
      // 文案与 pickStore 的停用先例保持一致，不签发任何会话/上下文。
      if (found.is_active === false) return fail(C.CODE.FORBIDDEN, '账号已停用，请联系管理员');

      // 第 22 轮 B22-4：把归属（租户 + 门店名）一并回给前端，落地页直接显示
      const attribution = await attributionFor(found);
      await ensureAccountMapping(found, OPENID);
      return ok({
        openid: OPENID,
        isRegistered: true,
        // 直接把数据库里的角色返回给前端；前端只按它分流页面，
        // 真正的权限拦截在云函数里（userList / shiftList 各处都先过 checkAdmin）。
        role: found.role,
        profile: found,
        attribution: attribution,
      });
    }

    // ---------- 注册 ----------
    if (action === 'register') {
      const profile = event.profile || {};
      const credentialId = 'cred_wechat_' + contextV2.hashToken(OPENID).slice(0, 32);
      const mapped = await contextV2.readDoc(db, 'account_credentials', credentialId);
      const mappedAccount = mapped && await contextV2.readDoc(db, 'accounts', mapped.accountId);
      const foundAccount = found && found.accountId && await contextV2.readDoc(db, 'accounts', found.accountId);
      const registrationAccount = mappedAccount || foundAccount;
      const registrationPending = !!registrationAccount && registrationAccount.registrationRevision === 1 &&
        !(Number.isSafeInteger(registrationAccount.registrationCompletedAt) && registrationAccount.registrationCompletedAt > 0);
      if (registrationPending) return fail('UPGRADE_REQUIRED', '请升级到新版后继续注册');
      if (!found || found.deleted === true) {
        if (!isValidText(profile.nick_name, C.NICK_NAME_MAX)) {
          return fail(C.CODE.INVALID_PARAM, `名称不能为空且不超过 ${C.NICK_NAME_MAX} 个字`);
        }
        if (!isValidPhone(profile.phone)) {
          return fail(C.CODE.INVALID_PARAM, '手机号格式不正确');
        }
      }
      if ((found && found.deleted && found.accountId) || (!found && mapped)) return fail('MEMBERSHIP_SYNC_REQUIRED', '请使用新版账号绑定；旧映射须先核对');

      // 幂等：已注册就直接返回，不重复写库
      // 第 24 轮 B24-2.4：注销过的记录（deleted:true）不算"已注册"—— 走下面的恢复分支
      if (found && found.deleted !== true) {
        return ok({
          openid: OPENID,
          role: found.role,
          profile: found,
          alreadyRegistered: true,
          inviteInvalid: false,
          attribution: await attributionFor(found),
        });
      }

      // New identities must use the AE registration actions. This legacy
      // users/_openid creator is compatibility-only and cannot restore/create.
      if (!found || found.deleted === true) return fail('UPGRADE_REQUIRED', '请升级到新版后继续注册');

      if (!isValidText(profile.nick_name, C.NICK_NAME_MAX)) {
        return fail(C.CODE.INVALID_PARAM, `名称不能为空且不超过 ${C.NICK_NAME_MAX} 个字`);
      }
      if (!isValidPhone(profile.phone)) {
        return fail(C.CODE.INVALID_PARAM, '手机号格式不正确');
      }

      // ===== 第 22 轮 B22-2：码只决定归属；校验不过**不阻断注册** =====
      const invite = event.invite || {};
      const inviteTenant = String(invite.t || '').trim();
      const inviteStore = String(invite.s || '').trim();
      let tenantId = C.DEFAULT_TENANT;
      let store = null;
      let inviteInvalid = false;
      if (inviteTenant) {
        // 一店一码（s 非空）→ 必须命中未停用的门店；一租户一码（s 空）→ 该租户至少有一个未停用门店
        store = inviteStore ? await findStore(inviteTenant, inviteStore) : null;
        const tenantOk = inviteStore ? !!store : await hasActiveStore(inviteTenant);
        if (tenantOk) tenantId = inviteTenant;
        else inviteInvalid = true;
      }

      const now = db.serverDate();

      // 第 24 轮 B24-2.4：同微信号重新注册 —— 恢复原记录（权限降回客户；历史单据与留痕保留）
      if (found && found.deleted === true) {
        const patch = {
          deleted: false,
          is_active: true,
          role: C.ROLE.USER,
          tenant_id: tenantId,
          store_id: '',
          nick_name: String(profile.nick_name).trim(),
          phone: profile.phone ? String(profile.phone).trim() : '',
          shop_address: profile.shop_address ? String(profile.shop_address).trim() : '',
          oil_capacity: Number(profile.oil_capacity) > 0 ? Number(profile.oil_capacity) : 0,
          updated_at: now,
        };
        await users.doc(found._id).update({ data: patch });
        await ensureAccountMapping(Object.assign({}, found, patch, { _id: found._id }), OPENID);
        return ok({
          openid: OPENID,
          role: C.ROLE.USER,
          profile: Object.assign({}, found, patch, { _id: found._id }),
          restored: true,
          inviteInvalid: inviteInvalid,
          attribution: attributionOf(tenantId, store),
        });
      }

      const doc = {
        _openid: OPENID,
        // 第 22 轮：租户（必填）+ 门店归属（可改字段；无码 / 码无效时为空 = 未落店）
        tenant_id: tenantId,
        store_id: store ? store._id : '',
        nick_name: String(profile.nick_name).trim(),
        phone: profile.phone ? String(profile.phone).trim() : '',
        shop_address: profile.shop_address ? String(profile.shop_address).trim() : '',
        oil_capacity: Number(profile.oil_capacity) > 0 ? Number(profile.oil_capacity) : 0,
        // 一户一价（docs/05 A3-7 确认"是"）：单价由**管理员**在云开发控制台按客户设置，
        // 注册流程不收集（客户不该给自己定价），所以这里只给一个 0 占位。
        unit_price: 0,
        // 注册一律是普通用户；管理员只能由云开发控制台（管理端）把 role 改成 admin
        role: C.ROLE.USER,
        is_active: true,
        created_at: now,
        updated_at: now,
      };

      const added = await users.add({ data: doc });
      await ensureAccountMapping({ _id: added._id }, OPENID);
      return ok({
        openid: OPENID,
        role: C.ROLE.USER,
        profile: Object.assign({ _id: added._id }, doc),
        // 码无效时前端提示"邀请码无效，已按默认归属"（不阻断注册）
        inviteInvalid: inviteInvalid,
        attribution: attributionOf(tenantId, store),
      });
    }

    // ---------- 校验码（注册前给前端回显"店名"；不落任何数据）----------
    if (action === 'resolveInvite') {
      const t = String(event.t || '').trim();
      const s = String(event.s || '').trim();
      if (!t) {
        return ok({
          valid: false, reason: 'NO_CODE',
          attribution: attributionOf(C.DEFAULT_TENANT, null),
        });
      }
      const store = s ? await findStore(t, s) : null;
      const tenantOk = s ? !!store : await hasActiveStore(t);
      if (!tenantOk) {
        return ok({
          valid: false, reason: 'INVALID',
          attribution: attributionOf(C.DEFAULT_TENANT, null),
        });
      }
      return ok({ valid: true, reason: '', attribution: attributionOf(t, store) });
    }

    // ---------- 选店（一租户一码模式：注册后只列**同租户**的启用门店；也给自己换店）----------
    if (action === 'listStores') {
      if (!found) {
        // 没注册就没有归属可言；这里只回空列表，不泄漏任何门店信息
        return ok({ list: [] });
      }
      const t = tenantOf(found);
      let res;
      try {
        res = await db
          .collection(C.COLLECTION_STORES)
          .where({ tenant_id: t, active: _.neq(false), deleted: _.neq(true) })
          .limit(100)
          .get();
      } catch (err) {
        // 集合缺失 / 不可读：明确失败（不伪装成"本租户没有门店"，也不落进外层笼统 INTERNAL）
        console.error('[login] listStores 查询失败', err && err.errCode === -502005 ? 'Db or Table not exist' : 'READ_FAILED');
        return fail(C.CODE.STORES_UNAVAILABLE, '门店列表暂时读不到，请稍后重试');
      }
      return ok({
        list: (res.data || []).map((row) => ({
          id: row._id,
          name: row.name || '',
          code: row.code || '',
        })),
        tenantId: t,
        tenantName: tenantName(t),
      });
    }

    if (action === 'pickStore') {
      if (!found) return fail(C.CODE.FORBIDDEN, '请先完成注册');
      if (found.is_active === false) return fail(C.CODE.FORBIDDEN, '账号已停用，请联系管理员');
      const storeId = String(event.storeId || '');
      if (!storeId) return fail(C.CODE.INVALID_PARAM, '缺少门店标识');
      const t = tenantOf(found);
      const res = await db.collection(C.COLLECTION_STORES).doc(storeId).get().catch(() => null);
      const store = res && res.data;
      // 跨租户 / 停用 / 已删 / 不存在 → 统一"门店不存在"（不泄漏别的租户有没有这个 id）
      if (!store || String(store.tenant_id || '') !== t || store.deleted === true || store.active === false) {
        return fail(C.CODE.NOT_FOUND, '门店不存在');
      }
      const logs = (found.store_change_logs || [])
        .concat([storeLog(found.store_id, store._id, found.nick_name || '', found.role, '本人选店')])
        .slice(-C.STORE_LOG_MAX);
      await users.doc(found._id).update({
        data: {
          store_id: store._id,
          store_change_logs: logs,
          updated_at: db.serverDate(),
        },
      });
      return ok({ attribution: attributionOf(t, store) });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    // 服务端异常：日志留在云函数里，返回给前端的信息不暴露内部细节
    console.error('[login] 执行失败', { code: 'READ_FAILED' });
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};
