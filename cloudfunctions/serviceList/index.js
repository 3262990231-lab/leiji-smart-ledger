/**
 * 云函数：serviceList
 * 职责：介绍位内容（**只读**）—— 下发已上架的内容条目。
 *
 * ⚠️ 定位变更（2026-09-27，docs/72 B1）：原"服务明细"**降级为介绍/开屏位**，
 * **本期内容留空**。所以 `service_items` 集合**可能根本还没建**——
 * 而微信云在集合不存在时会抛 `-502005 Db or Table not exist`，
 * 直接撞上去会让页面报"服务异常"（本项目已经踩过一次同类坑，见 docs/70 U-01）。
 * 这里把"集合不存在"识别成**预期的空状态**，返回空列表；其它错误照旧抛 INTERNAL。
 *
 * 设计要点：
 * 1. **本函数没有任何写动作**（无 add / update / remove）。
 *    内容由管理员在云开发控制台维护，本轮不做管理界面（口径同排班，见 docs/72 B6）。
 * 2. 下架走"停用"（is_active: false），**不物理删除**（AGENTS.md 硬规则 4）。
 * 3. **不含价格字段**：本项目不做在线交易，报价属线下商务信息（docs/73 开工表第 5 条）。
 * 4. 显式挑字段下发，避免以后新增的内部字段（成本、供应商…）被顺手发给前端。
 * 5. 日志不打 openid（AGENTS.md 硬规则 6）。
 *
 * ⚠️ 权限口径的边界（将来要收紧时看这里）：
 * 目前只要求"能拿到 OPENID"就能读，不要求已注册、不要求角色 —— 因为清单里
 * 只有项目名/分类/规格/单位/备注，没有价格、没有客户信息。
 * **一旦清单里出现商务敏感字段（例如一户一价的价目、只给签约客户的项），
 * 必须改成要求已注册（甚至限定角色），否则等于把报价公开给任何打开小程序的人。**
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

/** ⚠️ 与 utils/config.js 保持一致，改动时两边同步 */
const C = {
  COLLECTION_SERVICE_ITEMS: 'service_items',
  COLLECTION_USERS: 'users',
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    INVALID_PARAM: 'INVALID_PARAM',
    INTERNAL: 'INTERNAL',
  },
  PAGE_SIZE: 20,
  PAGE_SIZE_MAX: 100,
  // 第 22 轮：默认租户 + 平台超管名单（跨租户只读）；名单只写在云函数内、默认留空
  DEFAULT_TENANT: 'leicheng',
  PLATFORM_ADMINS: [],
};

/** 第 22 轮：调用者租户（从 users 读；**没注册 / 没回填 → 默认租户**，本函数不要求已注册） */
async function callerTenant(openid) {
  const res = await db
    .collection(C.COLLECTION_USERS)
    .where({ _openid: openid })
    .limit(1)
    .get()
    .catch(() => null);
  const user = (res && res.data && res.data[0]) || null;
  return (user && user.tenant_id) ? String(user.tenant_id) : C.DEFAULT_TENANT;
}

/** 平台超管（跨租户只读）：名单空时谁都不是 */
function isPlatformAdmin(openid) {
  return !!openid && C.PLATFORM_ADMINS.indexOf(openid) !== -1;
}

/**
 * 集合不存在算不算错误？
 * 对本期来说**不算**：介绍位本来就留空。其它任何错误都仍然是真的故障。
 */
function isCollectionMissing(err) {
  const code = err && (err.errCode || err.code);
  const message = String((err && err.message) || '');
  return code === -502005 || /not exist/i.test(message) || message.indexOf('不存在') !== -1;
}

function ok(data) {
  return { ok: true, data };
}

function fail(code, message) {
  return { ok: false, code, message };
}

/** 字段白名单：只把该给客户看的字段挑出来 */
function toPublicItem(item) {
  return {
    _id: item._id,
    name: item.name,
    category: item.category || '',
    spec: item.spec || '',
    unit: item.unit || '',
    remark: item.remark || '',
    sort_order: Number(item.sort_order) || 0,
  };
}

exports.main = async (event = {}) => {
  return { ok: false, code: 'FEATURE_RETIRED', message: '服务目录已退役，了解我们页面使用静态内容' };
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');
  }

  const action = event.action || 'list';

  try {
    // ---------- 服务项目清单（唯一的动作） ----------
    // 写成正向判断（先判"是这个动作"），不要写成反向排除：
    // 自检第 11 项是按"action 等于某个字符串字面量"来提取已实现动作的，
    // 反向排除写法会让它误判成"页面调用了未实现的动作"。其余四个云函数也都是正向判断。
    if (action === 'list') {
      const page = Math.max(1, Number(event.page) || 1);
      const pageSize = Math.min(C.PAGE_SIZE_MAX, Math.max(1, Number(event.pageSize) || C.PAGE_SIZE));

      // 用 neq(false) 而不是 eq(true)：控制台手工建的历史文档可能没有 is_active 字段，
      // 按"没写就是启用"处理，才不会把已存在的项目静默漏掉。
      // 第 22 轮：只下发**本租户**的内容（平台超管可跨租户读）
      const where = isPlatformAdmin(OPENID)
        ? { is_active: _.neq(false) }
        : { is_active: _.neq(false), tenant_id: await callerTenant(OPENID) };
      const serviceItems = db.collection(C.COLLECTION_SERVICE_ITEMS);

      let total = 0;
      let rows = [];
      try {
        const countRes = await serviceItems.where(where).count();
        const listRes = await serviceItems
          .where(where)
          .orderBy('sort_order', 'asc')
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .get();
        total = countRes.total;
        rows = listRes.data || [];
      } catch (err) {
        if (!isCollectionMissing(err)) throw err;
        // 介绍位本期留空：集合还没建是**预期状态**，不是故障
      }

      return ok({
        list: rows.map(toPublicItem),
        total,
        page,
        pageSize,
        hasMore: page * pageSize < total,
      });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    console.error('[serviceList] 执行失败', err);
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

// 本地用例专用：注入"平台超管"名单（生产不调用；名单默认空 = 全部按租户隔离）
exports._test = {
  setPlatformAdmins: function (list) {
    C.PLATFORM_ADMINS = (list || []).slice();
  },
};
