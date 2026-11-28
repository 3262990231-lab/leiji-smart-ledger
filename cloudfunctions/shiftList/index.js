/**
 * 云函数：shiftList
 * 职责：员工查自己的排班；管理员查全部、新增班次。
 *
 * 设计要点：
 * 1. 'mine' 只返回自己的班次，员工看不到别人的。
 * 2. 'add' 是管理端操作，必须先过 checkAdmin()。
 * 3. 新增前做**时间重叠校验**，避免同一个人被排到两段重叠的时间。
 * 4. **排班数据由云开发控制台手工维护**（B6）：'all' / 'add' 两个管理动作
 *    **没有页面入口**，也不做排班页面；功能保留，将来要用时在控制台/云函数测试里调。
 *    页面 `pages/staff/schedule/` 已废弃（docs/76 的 Y-8），只留注释不挂入口。
 * 5. 财务(finance) **不在**本函数的岗位范围内：B7 没给财务排班权限，
 *    且排班已废弃 —— 别顺手把它加进来（加进来就是给了不该给的权限）。
 */

const cloud = require('wx-server-sdk');
const migrationGate = require('./lib/migration-gate');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

/** ⚠️ 与 utils/config.js 保持一致，改动时两边同步 */
const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_SHIFTS: 'shifts',
  ROLE: { ADMIN: 'admin' },
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_PARAM: 'INVALID_PARAM',
    CONFLICT: 'CONFLICT',
    INTERNAL: 'INTERNAL',
  },
  // 第 22 轮：默认租户 + 平台超管名单（跨租户只读）；名单只写在云函数内、默认留空
  DEFAULT_TENANT: 'leicheng',
  PLATFORM_ADMINS: [],
};

/** 第 22 轮：调用者记录（租户来源；未注册 / 未回填 → 默认租户，前端传的一律不认） */
async function getUser(openid) {
  if (!openid) return null;
  const res = await db
    .collection(C.COLLECTION_USERS)
    .where({ _openid: openid })
    .limit(1)
    .get();
  return (res.data && res.data[0]) || null;
}

function tenantOf(user) {
  return (user && user.tenant_id) ? String(user.tenant_id) : C.DEFAULT_TENANT;
}

/** 平台超管（跨租户只读）：名单空时谁都不是 */
function isPlatformAdmin(openid) {
  return !!openid && C.PLATFORM_ADMINS.indexOf(openid) !== -1;
}

function ok(data) {
  return { ok: true, data };
}

function fail(code, message) {
  return { ok: false, code, message };
}

/**
 * 判断调用者是不是管理员。
 *
 * ⚠️ **判定规则只有一处**（`users.role === 'admin'` 且未被停用），
 * 但**每个云函数里都留了一份实现**——这是微信云开发的平台限制，不是疏忽：
 * 云函数独立打包上传，既 require 不到小程序端的 utils/config.js，也引用不到兄弟目录。
 * 历史版本曾用"管理员 openid 白名单"解决这个问题，结果白名单被复制成 3 份副本
 * （改一处漏两处就会权限不一致）。现在改为**零名单副本 + 单一判定来源 + 自检拦截**
 * （tools/selfcheck.ps1 第 5 项会拦住白名单复活，判据见该脚本注释）。
 */
async function adminCaller(openid) {
  const user = await getUser(openid);
  if (!user || user.role !== C.ROLE.ADMIN || user.is_active === false) return null;
  return user;
}

/** 日期格式 YYYY-MM-DD */
function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}

/** 时间格式 HH:mm */
function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''));
}

/** 'HH:mm' → 当天分钟数，便于比较 */
function toMinutes(timeText) {
  const parts = String(timeText).split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

/**
 * 判断两段时间是否重叠。
 * 判断式：startA < endB 且 startB < endA —— 这是区间重叠的通用写法。
 */
function isOverlap(startA, endA, startB, endB) {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}

exports.main = async (event = {}) => {
  return { ok: false, code: 'FEATURE_RETIRED', message: '排班功能已退役，工作人员入口使用私有记录' };
  const gate = migrationGate.guard('shiftList', event);
  if (gate) return gate;
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');
  }

  const action = event.action || 'mine';
  const shifts = db.collection(C.COLLECTION_SHIFTS);

  try {
    const me = await getUser(OPENID);
    const tenantId = tenantOf(me);
    const platformAdmin = isPlatformAdmin(OPENID);

    // ---------- 员工：只看自己的 ----------
    if (action === 'mine') {
      const res = await shifts
        // 第 22 轮：本人的班次 + 本租户（平台超管照旧只看自己的）
        .where({ staff_openid: OPENID, tenant_id: tenantId })
        .orderBy('work_date', 'asc')
        .limit(60)
        .get();
      return ok({ list: res.data || [] });
    }

    // ===== 以下都是管理端操作 =====
    const admin = await adminCaller(OPENID);
    if (!admin) {
      return fail(C.CODE.FORBIDDEN, '没有权限执行该操作');
    }

    if (action === 'all') {
      const workDate = event.workDate ? String(event.workDate) : '';
      // 第 22 轮：本租户（平台超管可跨租户读）
      const where = platformAdmin
        ? (workDate ? { work_date: workDate } : {})
        : (workDate ? { work_date: workDate, tenant_id: tenantId } : { tenant_id: tenantId });

      const res = await shifts.where(where).orderBy('work_date', 'asc').limit(200).get();
      return ok({ list: res.data || [] });
    }

    if (action === 'add') {
      const staffOpenid = event.staffOpenid ? String(event.staffOpenid) : '';
      const workDate = String(event.workDate || '');
      const startTime = String(event.startTime || '');
      const endTime = String(event.endTime || '');

      if (!staffOpenid || !isValidDate(workDate) || !isValidTime(startTime) || !isValidTime(endTime)) {
        return fail(C.CODE.INVALID_PARAM, '排班参数不完整或格式不正确');
      }
      if (toMinutes(startTime) >= toMinutes(endTime)) {
        return fail(C.CODE.INVALID_PARAM, '结束时间必须晚于开始时间');
      }

      // 第 22 轮：被排班的员工必须**同租户**（跨租户当"员工不存在"，不泄漏存在性）
      const staff = await getUser(staffOpenid);
      if (!staff || String(staff.tenant_id || '') !== String(tenantId)) {
        return fail(C.CODE.NOT_FOUND, '员工不存在');
      }

      // 冲突校验：只查同一人同一天的班次
      const sameDay = await shifts
        .where({ staff_openid: staffOpenid, work_date: workDate, tenant_id: tenantId })
        .get();

      const conflict = (sameDay.data || []).find((item) =>
        isOverlap(startTime, endTime, item.start_time, item.end_time)
      );
      if (conflict) {
        return fail(C.CODE.CONFLICT, `与已有班次 ${conflict.start_time}-${conflict.end_time} 重叠`);
      }

      const added = await shifts.add({
        data: {
          tenant_id: tenantId, // 第 22 轮：从 caller 继承
          staff_openid: staffOpenid,
          work_date: workDate,
          start_time: startTime,
          end_time: endTime,
          area: event.area ? String(event.area).slice(0, 30) : '',
          created_at: db.serverDate(),
        },
      });

      return ok({ shiftId: added._id });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    console.error('[shiftList] 执行失败', err);
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

// 本地用例专用：注入"平台超管"名单（生产不调用；名单默认空 = 全部按租户隔离）
exports._test = {
  setPlatformAdmins: function (list) {
    C.PLATFORM_ADMINS = (list || []).slice();
  },
};
