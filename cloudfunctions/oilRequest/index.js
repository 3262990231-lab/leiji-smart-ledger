/**
 * 云函数：oilRequest（补油申报单）
 * 职责：客户提交申报、双方查询、工作人员推进状态、修改预约时间、给订单加备注。
 * 动作：create / list / updateStatus / updateExpectAt / updateRemark（第 6 轮"所有订单要有备注"）
 *       / updateOrder（第 7 轮"自定义编辑"：白名单 remark·items·paid_amount·debt_amount + 字段级 diff）。
 *
 * 第 7 轮（订单页改版）三条口径，写在这里免得后人再去翻任务书：
 *   1. `list` 的派生状态视图补齐：`pendingConfirm` / `confirmed` / **`inProgress`（只算 accepted）** / `all`；
 *      另支持 `requestId` 单条查询（详情大页用），鉴权与列表同一条纪律。
 *   2. **红档统一用实时数据**（关 R6-S-01），**第 12 轮（B12-1）收窄为只看欠款**：
 *      `alert` = 该客户**实时欠款 > 0**（去掉"未完成"，也早就去掉了 `debt_settled_total > 0`）；
 *      与用户列表同源（聚合现算）；**不回填**老订单的镜像字段。
 *      "未完成"没有消失 —— 它改走**独立字段 `unfinished`**（B12-2），只供"欠款·未完成"筛选，
 *      不再决定卡片红不红；两者解耦后，"没欠款的待接单"不再被误标红。
 *      第 12 轮还给内部视图逐条下发 `stateKey` / `alertDebt`（B12-3），卡片底色与左竖条据此渲染。
 *   3. 金额镜像 `paid_amount` / `debt_amount` 缺字段一律返回 **null**（页面显示 `—`，不许当 0）；
 *      门店地址 `shop_address` 每次**实时**从 users 批量带出。
 *
 * 设计要点：
 * 1. `user_openid` **只从 cloud.getWXContext() 取**，不接受前端传入 ——
 *    否则 A 能把申报单写到 B 名下（与 oilRecord 同一条纪律）。
 * 2. **状态只能沿状态机走**，跳级与回退一律拒绝（见 TRANSITIONS）。
 *    状态口径来自 docs/05 A3-4（需求方定）：**只有四个** —— 待接 / 已接 / 已完成 / 已取消。
 *    「预约时间」是**字段**不是状态，由 staff / finance / admin 通过 updateExpectAt 修改。
 * 3. **越权拦截在云函数里**：客户只能动自己的单，且只允许"撤自己还没被受理的单"；
 *    推进状态必须是 staff / finance / admin（B-12 补齐）。前端隐藏按钮不算权限控制。
 * 4. 返回给前端的字段走白名单：**不下发任何 openid**（`_openid` / `user_openid` /
 *    `handler_openid` 全部剔除）；前端要"谁报的"看 `contact_name` 快照。
 * 5. 停用账号不能提交、也不能受理（`is_active === false` 直接拒）。
 *    ⚠️ 这是**新代码的行为**，`oilRecord` / `login` 目前还没有这一条，
 *    属 docs/73 开工表第 2 条「is_active 假开关」，等你拍板后统一。
 * 6. 日志不打 openid（AGENTS.md 硬规则 6）。
 * 7. 欠款超限的**两种解除**：结清（`debt_settled_total`）与管理员"暂时解开"
 *    （`debt_unlock_until` 未到期，第 4 轮新增）；到期自动恢复限制，不做定时任务。
 */

const crypto = require('crypto');
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// B06：V2 动作面依赖（云函数独立打包，不引用兄弟云函数目录）。
const contextV2 = require('./lib/context-v2');
const migrationGate = require('./lib/migration-gate');

/** ⚠️ 与 utils/config.js 保持一致，改动时两边同步 */
const C = {
  COLLECTION_USERS: 'users',
  COLLECTION_REQUESTS: 'requests',
  COLLECTION_OIL_RECORDS: 'oil_records',
  ROLE: { STAFF: 'staff', FINANCE: 'finance', ADMIN: 'admin' },
  STATUS: {
    PENDING: 'pending',     // 待接
    ACCEPTED: 'accepted',   // 已接
    DONE: 'done',           // 已完成
    CANCELLED: 'cancelled', // 已取消
    TERMINATED: 'terminated', // 终止（第 6 轮：管理端强制中止；原叫"停单"）
  },
  // 派生状态视图（第 6 轮）：done + 确认状态 的两种看法；与 utils/config.js 的 CONFIRM_VIEW 同值（K-14 守）
  CONFIRM_VIEW: {
    PENDING_CONFIRM: 'pendingConfirm',
    CONFIRMED: 'confirmed',
  },
  // 订单卡的**底色档键**，逐条下发给前端；与 utils/config.js 的 STATE_KEY 同值（K-18 守）。
  //   第 12 轮建立，**第 13 轮改成"一档 = 一个状态"**（需求方定稿：底色按状态一刀切，欠款只用红条）：
  //   PENDING 待接（浅蓝）· ACCEPTED 进行中（深蓝）· PENDING_CONFIRM 待确认（黄）·
  //   CONFIRMED 已确认（绿）· CANCELLED 已取消（灰）· TERMINATED 终止（灰）。
  //   ⚠️ 第 12 轮的 DEBT / PLAIN 两档**已取消**：欠款不再改底色，只改边条（`alertDebt` → 红条）。
  STATE_KEY: {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    PENDING_CONFIRM: 'pendingConfirm',
    CONFIRMED: 'confirmed',
    CANCELLED: 'cancelled',
    TERMINATED: 'terminated',
  },
  CODE: {
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INVALID_PARAM: 'INVALID_PARAM',
    NOT_FOUND: 'NOT_FOUND',
    INTERNAL: 'INTERNAL',
  },
  AMOUNT_MAX: 10000,
  REMARK_MAX: 100,
  EXPECT_MAX: 20,
  LIST_LIMIT: 20,        // 客户看自己的
  LIST_LIMIT_STAFF: 100, // 工作人员看全部
  // "欠款 / 未完成"视图（第 8 轮 B8-9）：红档是**实时算**的（要实时欠款 map），只能在取回后内存筛。
  // 这个视图单独放宽到 1000 条（普通列表仍是 100）——否则"最近 100 条之外"的欠款单会被漏掉。
  // 负向对照用例：tools/local-test/run-requests.js 的 Q-52（seed >100 条，修前命中 0，修后命中 1）。
  // 第 12 轮：这个视图 = 欠款 **或** 未完成（两个判据都在这条链里算，见 list 的 alertOnly 分支）。
  // ⚠️ 口径说明（需同步文档）：这不是"全表随便拉"，只是这一个视图的取舍；数据再大要换成分页/预计算。
  LIST_LIMIT_ALERT: 1000,
  // ===== 第 7 轮（订单页改版）新增的上限，与 utils/config.js 的 order.* 对齐 =====
  MONEY_MAX: 1000000, // 收款 / 欠款单值上限（元）
  ITEMS_MAX: 20,      // 自定义信息项最多几条
  ITEM_LABEL_MAX: 10, // 每条信息项的名称上限
  ITEM_VALUE_MAX: 50, // 每条信息项的内容上限
  CHANGE_LOG_MAX: 200, // change_logs 只追加：超上限丢最老的，防单据无限膨胀
  // 派生状态视图（第 7 轮补的两个）：进行中 = **只算 accepted**；all = 不筛
  STATUS_VIEW: {
    IN_PROGRESS: 'inProgress',
    ALL: 'all',
  },
  // JADE-02-B2（2026-10-06）：`booked`（预约）派生视图键 —— expect_at 非空 且 status∈{pending,accepted}。
  // ⚠️ **故意不并入 STATUS_VIEW**：run-consistency 的 K-16 要求 config.STATUS_VIEW 与 oilRequest
  //    STATUS_VIEW 逐对全等，而 utils/config.js 不在本包白名单；A 接线需要时由 X 同包改两处 + K-16 描述。
  BOOKED_VIEW: 'booked',
  // 累计欠款走**数据库侧聚合**（B-17，2026-09-28）：不再把流水拉回 JS 求和，
  // 也没有 1000 条的上限了。mock 替身只实现了本函数用到的那条 pipeline（见 mock-cloud.js）。
  // 欠款上限（元）：达到或超过就**禁止提交新申报**。
  // ✅ Q-1 需求方 2026-09-28 给定 = 2500 元，与 utils/config.js 的 debt.limit 一致。
  // ⚠️ 这是第二个副本（云函数独立打包读不到 config），改动必须两边同步 ——
  //    两处不一致时，真正生效的是云函数这份。
  DEBT_LIMIT: 2500,
  // 第 22 轮：默认租户 + 平台超管名单（跨租户**只读**）；名单只写在云函数内、默认留空
  DEFAULT_TENANT: 'leicheng',
  PLATFORM_ADMINS: [],
};

/**
 * 状态机：key 是当前状态，value 是**允许去的**状态。
 * cancelled / terminated 是**死状态**，数组为空 —— 谁都不能把它们改回去。
 * ⚠️ 第 12 轮（B12-5）：**已完成（done）也可以被终止**（需求方口径"终止 = 作废"，见下），
 *    所以 done 不再是空数组 —— **别再用 `TRANSITIONS[x].length === 0` 当"终态判据"**，
 *    那个判断请改用 isFinalStatus()（第 12 轮为它专门抽出来，两处误用都改掉了）。
 * 「终止」（terminated，第 6 轮）：**管理端强制中止**，与 cancelled（客户自己撤单）区分开；
 * 需求方 2026-09-29 把原来的"停单"改叫"终止"。
 * ⚠️ 第 21 轮 B21-2（需求方 2026-10-02）：终止角色由"仅 admin"放宽到 **admin + finance**
 *    （页面侧入口 = 订单行**长按**；staff 与普通用户仍然 FORBIDDEN）。
 *
 * 第 12 轮（B12-6）**终止 = 作废**：只写 `status` + `status_logs`（外加常规的 updated_at），
 * **不写 oil_records、不动 paid/debt 镜像、不动欠款**，也不给这张单盖经手人。
 */
const TRANSITIONS = {};
TRANSITIONS[C.STATUS.PENDING] = [C.STATUS.ACCEPTED, C.STATUS.CANCELLED, C.STATUS.TERMINATED];
TRANSITIONS[C.STATUS.ACCEPTED] = [C.STATUS.DONE, C.STATUS.CANCELLED, C.STATUS.TERMINATED];
TRANSITIONS[C.STATUS.DONE] = [C.STATUS.TERMINATED];
TRANSITIONS[C.STATUS.CANCELLED] = [];
TRANSITIONS[C.STATUS.TERMINATED] = [];

/**
 * 终态：已完成 / 已取消 / 终止 —— 单子到这儿就不再推进（页面也不给"接单 / 完成"按钮）。
 * ⚠️ 与 TRANSITIONS 分开写是**故意的**：done 现在还能去 terminated，
 *    拿 TRANSITIONS 当终态判据会让"已完成也能改预约时间"这种回归悄悄溜进去。
 */
function isFinalStatus(status) {
  return (
    status === C.STATUS.DONE ||
    status === C.STATUS.CANCELLED ||
    status === C.STATUS.TERMINATED
  );
}

const ALL_STATUS = [
  C.STATUS.PENDING,
  C.STATUS.ACCEPTED,
  C.STATUS.DONE,
  C.STATUS.CANCELLED,
  C.STATUS.TERMINATED,
];

function ok(data) {
  return { ok: true, data };
}

function fail(code, message) {
  return { ok: false, code, message };
}

/** 调用者在 users 里的记录；未注册返回 null */
async function getCaller(openid) {
  const res = await db
    .collection(C.COLLECTION_USERS)
    .where({ _openid: openid })
    .limit(1)
    .get();
  return (res.data && res.data[0]) || null;
}

/** 第 22 轮：调用者租户（只从 users 记录读；缺字段按默认租户兜底 —— 前端传的一律不认） */
function tenantOf(user) {
  return (user && user.tenant_id) ? String(user.tenant_id) : C.DEFAULT_TENANT;
}

/** 平台超管（跨租户**只读**）：名单写在云函数内、默认空 */
function isPlatformAdmin(openid) {
  return !!openid && C.PLATFORM_ADMINS.indexOf(openid) !== -1;
}

/** 读路径租户条件：普通角色只看本租户；平台超管不加约束（只读） */
function readWhere(cond, scope) {
  if (scope && scope.platformAdmin) return cond || {};
  const tenant = { tenant_id: (scope && scope.tenantId) || C.DEFAULT_TENANT };
  if (!cond || !Object.keys(cond).length) return tenant;
  return _.and([cond, tenant]);
}

/** 写路径租户条件：平台超管也不放宽（命中者只能跨租户**读**） */
function ownTenant(scope) {
  return { tenant_id: (scope && scope.tenantId) || C.DEFAULT_TENANT };
}

/** 读单条：跨租户 = 不存在（NOT_FOUND，不泄漏存在性）；平台超管可读 */
function readableInTenant(row, scope) {
  if (!row) return false;
  if (scope && scope.platformAdmin) return true;
  return String(row.tenant_id || '') === String((scope && scope.tenantId) || C.DEFAULT_TENANT);
}

/** 写单条：只认本租户 */
function writableInTenant(row, scope) {
  if (!row) return false;
  return String(row.tenant_id || '') === String((scope && scope.tenantId) || C.DEFAULT_TENANT);
}

/**
 * 能受理 / 推进申报单的人：staff / finance / admin，且账号没被停用。
 *
 * 岗位口径（docs/05 Q-5 / docs/72 B7）：
 *   老板 admin   = 全部（用户管理 + 账面 + 全部订单）
 *   财务 finance = 账面 + 全部订单
 *   工作人员 staff = 待处理订单
 * 财务与工作人员在"操作订单"上同级；两者的差别在**看得到多少**（见 list 的过滤）。
 */
function canHandleOrders(user) {
  if (!user) return false;
  if (user.is_active === false) return false;
  return (
    user.role === C.ROLE.STAFF ||
    user.role === C.ROLE.FINANCE ||
    user.role === C.ROLE.ADMIN
  );
}

/**
 * 这个客户的累计欠款：所有用油记录的 `debt_amount` 之和 − `users.debt_settled_total`。
 * 与 `oilRecord` 里那份是同一套算法（云函数独立打包，没法共享模块 —— 同 checkAdmin 的处境）。
 * 管理员在后台标记"已结清"后，`debt_settled_total` 会被抬到当前欠款额，于是这里归零、限制自动解除。
 * ⚠️ **B-17：聚合在数据库侧做**（原来是把该客户的流水全拉回来在 JS 里加 —— 有 1000 条上限）。
 */
async function totalDebtFor(openid, settledTotal, scope) {
  const $ = db.command.aggregate;
  const res = await db
    .collection(C.COLLECTION_OIL_RECORDS)
    .aggregate()
    // 第 6 轮：超限判定只算**已确认**的记账（待确认的既看不见也不该拦人）
    // 第 22 轮：同租户（欠款只算本租户的流水）
    // 第 24 轮 hotfix：软删的记录不再计入超限判定的欠款
    .match(Object.assign({ user_openid: openid, confirmed: _.neq(false), deleted: _.neq(true) }, ownTenant(scope)))
    .group({ _id: null, total: $.sum('$debt_amount') })
    .limit(1)
    .end();
  const row = (res.list && res.list[0]) || {};
  const sum = Number(row.total) || 0;
  return Math.max(0, sum - (Number(settledTotal) || 0));
}

/**
 * "暂时解开一个月"的到期时间（第 4 轮，需求方 2026-09-28 定）：
 * `users.debt_unlock_until` 是时间戳；没写 / 已到期 → 0（照样受限）。
 * 到期**自动**恢复限制靠"判定时比时间"，不做定时任务（本项目没有定时基础设施）。
 */
function unlockUntilMs(user) {
  const value = user && user.debt_unlock_until;
  if (!value) return 0;
  const ms = value instanceof Date ? value.getTime() : Number(value);
  return isFinite(ms) ? ms : 0;
}


/**
 * 金额镜像：**缺字段 → null**（页面显示 `—`，绝不许当 0 —— 那是"没镜像"和"真的是 0"的差别）。
 * 第 7 轮需求方口径：老订单没有 paid_amount 镜像时显示 `—`。
 */
function moneyMirror(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return isFinite(num) ? num : null;
}

/** 自定义信息项：只回 {label, value} 两个字段，别的一律不下发 */
function publicItems(items) {
  return (Array.isArray(items) ? items : []).map((it) => ({
    label: (it && it.label) || '',
    value: (it && it.value) || '',
  }));
}

/** 修改记录：只回 {at, by_name, field, from, to} —— **只存名字快照，不存 openid** */
function publicChangeLogs(logs) {
  return (Array.isArray(logs) ? logs : []).map((log) => ({
    at: log && log.at,
    by_name: (log && log.by_name) || '',
    field: (log && log.field) || '',
    from: log && log.from !== undefined && log.from !== null ? String(log.from) : '',
    to: log && log.to !== undefined && log.to !== null ? String(log.to) : '',
  }));
}

/**
 * 第 7 轮（关 R6-S-01）：订单的"欠相关"红档统一用**实时数据**，与用户列表同源：
 *   某客户实时欠款 = 他所有**已确认**记账的 debt_amount 之和 − users.debt_settled_total（兜底 0）
 * 顺带把 users.shop_address 一起带出来（老订单也能显示门店地址）。
 *
 * ⚠️ **不回填老订单的镜像字段** —— 镜像只用于"金额显示"，红档一律现算。
 * ⚠️ 两个聚合 / 查询都必须显式 limit（真云聚合默认只回 20 组，见 C 第 4 轮 R4-C-01）。
 */
async function realtimeCustomerMap(scope) {
  const $ = db.command.aggregate;
  const [debtRes, userRes] = await Promise.all([
    db
      .collection(C.COLLECTION_OIL_RECORDS)
      .aggregate()
      // 第 22 轮：实时欠款只算**本租户**的流水（平台超管读时放宽）
      // 第 24 轮 hotfix：软删的记录不再计入订单页实时欠款（红档标记）
      .match(Object.assign({ confirmed: _.neq(false), deleted: _.neq(true) }, scope && scope.platformAdmin ? {} : ownTenant(scope)))
      .group({ _id: '$user_openid', total: $.sum('$debt_amount') })
      .limit(1000)
      .end(),
    // 客户信息（欠款已结清 / 门店地址）同样限本租户
    db.collection(C.COLLECTION_USERS).where(scope && scope.platformAdmin ? {} : ownTenant(scope)).limit(1000).get(),
  ]);

  const info = {};
  (userRes.data || []).forEach((u) => {
    info[u._openid] = {
      settled: Number(u.debt_settled_total) || 0,
      address: u.shop_address || '',
    };
  });

  const debt = {};
  (debtRes.list || []).forEach((row) => {
    if (!row._id) return;
    const settled = (info[row._id] || {}).settled || 0;
    debt[row._id] = Math.max(0, (Number(row.total) || 0) - settled);
  });

  return { debt: debt, info: info };
}

/** 未完成 = 待接 / 已接 / 已完成但未确认（第 6 轮口径，没变） */
function isUnfinished(req) {
  if (req.status === C.STATUS.PENDING || req.status === C.STATUS.ACCEPTED) return true;
  return req.status === C.STATUS.DONE && req.confirmed === false;
}

/**
 * JADE-02-B2：`booked`（预约）服务端条件 —— list 的 booked 视图与 stats.booked **共用这一份**，
 * 防止两处口径漂移。语义（X 定）：`expect_at` 非空 且 status ∈ {pending, accepted}。
 *   · `_.gt('')`：真云 $gt 只按字符串同型比较 —— 空串 false、**缺失字段不命中**；
 *     若用 `_.neq('')`（$ne）会把缺失字段当命中，mock 同样如此，两者都不合"缺失=未预约"。
 *   · 状态集合用 `_.or`：mock 未实现 `_.in`（见 list 里 staff 内存过滤的注释）；or 已被关键词搜索用过。
 */
function bookedConditions() {
  return [
    { expect_at: _.gt('') },
    _.or([{ status: C.STATUS.PENDING }, { status: C.STATUS.ACCEPTED }]),
  ];
}

/**
 * 红档（第 12 轮 **B12-1** 收窄）：**该客户实时欠款 > 0**，只有这一条。
 *   ① 去掉"未完成" —— 没欠款的待接单 / 进行中单**不再标红**（需求方第 12 轮原话"已结清的还在红"）；
 *      "未完成"改由下面的 isUnfinished() 单独表达，只喂给"欠款·未完成"筛选（B12-2 解耦）；
 *   ② `debt_settled_total > 0` 这条"永久红"判据第 11 轮就去掉了（**已结清过的客户不再长期红**）。
 * ⚠️ 所以 `alert` 现在 = "这个人眼下还欠着钱"，**与单子本身完成没完成无关**。
 */
function alertOf(req, live) {
  const owner = req.user_openid;
  return Number((live && live.debt && live.debt[owner]) || 0) > 0;
}

/**
 * 一条订单的**底色档键**（前端只拿它查底色，不自己拼判据）。
 *   第 13 轮（需求方定稿）：**底色 = 状态本身**；已完成再按入账确认拆成 已确认 / 待确认。
 *   ⚠️ 欠款**不参与**这个判断 —— 它只决定边条红不红（`alertDebt`）。第 12 轮那版
 *   "没完成 + 有欠 → debt（红底）"已作废。
 */
function stateKeyOf(req) {
  if (req.status === C.STATUS.DONE) {
    return req.confirmed === false ? C.STATE_KEY.PENDING_CONFIRM : C.STATE_KEY.CONFIRMED;
  }
  const byStatus = {};
  byStatus[C.STATUS.PENDING] = C.STATE_KEY.PENDING;
  byStatus[C.STATUS.ACCEPTED] = C.STATE_KEY.ACCEPTED;
  byStatus[C.STATUS.CANCELLED] = C.STATE_KEY.CANCELLED;
  byStatus[C.STATUS.TERMINATED] = C.STATE_KEY.TERMINATED;
  // 认不出的状态退回"终止"那档（灰底），绝不返回 undefined
  return byStatus[req.status] || C.STATE_KEY.TERMINATED;
}

/**
 * 字段白名单。openid 一律不下发：
 * 前端要"谁报的"看 contact_name，要"谁受理的"看 handler_name，两者都是当时的快照。
 *
 * @param internal 内部人员（staff / finance / admin）看得到**订单备注**（remarks）。
 *   客户侧不下发：备注是内部沟通记录（第 6 轮"所有订单要有备注功能"）。
 * @param extras   第 7 轮：内部视图的实时字段 { shop_address, alert, ownerDebt }
 *   （第 12 轮 `alert` 的含义收窄成"实时欠款 > 0"，也就是下面的 `alertDebt`；
 *    `shop_address` 现算不回填）。
 */
function toPublicRequest(req, internal, extras) {
  const out = {
    _id: req._id,
    contact_name: req.contact_name || '',
    amount: req.amount,
    expect_at: req.expect_at || '',
    remark: req.remark || '', // 客户下单时填的备注（快照）
    status: req.status,
    // 第 6 轮：入账确认状态（订单完成时镜像自记账；**缺字段 = 已确认**，旧数据兼容）。
    // 管理端据此把"已完成"显示成 待确认 / 已确认；客户侧仍按原始状态显示。
    confirmed: req.confirmed !== false,
    handler_name: req.handler_name || '',
    // 第 7 轮：上报时间与最后更新，详情页要显示
    created_at: req.created_at,
    updated_at: req.updated_at,
    // 留痕里的 by 是 openid，属内部审计字段，不下发
    status_logs: (req.status_logs || []).map((log) => ({
      status: log.status,
      at: log.at,
      note: log.note || '',
    })),
  };
  // R-JV2-A04-01：V2 读面投影（只增；字段缺失→null、显式 0 保留；不夹带任何内部标识）。
  out.requestUnit = req.requestUnit === undefined || req.requestUnit === null || req.requestUnit === ''
    ? 'litre' : String(req.requestUnit);
  out.requestedAmountCents = (function () {
    if (req.requestedAmountCents === undefined || req.requestedAmountCents === null) return null;
    const n = Number(req.requestedAmountCents);
    return Number.isFinite(n) ? n : null;
  })();
  out.requestedLitres = (function () {
    if (req.requestedLitres !== undefined && req.requestedLitres !== null) {
      const n = Number(req.requestedLitres);
      return Number.isFinite(n) ? n : null;
    }
    const legacy = req.requestUnit === undefined || req.requestUnit === null || req.requestUnit === '';
    if (legacy && req.amount !== undefined && req.amount !== null) {
      const n = Number(req.amount);
      return Number.isFinite(n) ? n : null;
    }
    return null;
  })();
  out.couponId = req.couponId === undefined || req.couponId === null || req.couponId === ''
    ? null : String(req.couponId);
  out.couponState = req.couponState === undefined || req.couponState === null || req.couponState === ''
    ? null : String(req.couponState);
  out.version = req.version === undefined || req.version === null
    ? null : (Number.isInteger(Number(req.version)) ? Number(req.version) : null);
  if (internal) {
    // 订单备注：追加式，每条带**名字快照**（没有 openid）；客户侧不下发
    out.remarks = (req.remarks || []).map((r) => ({
      at: r.at,
      by_name: r.by_name || '',
      text: r.text || '',
    }));
    // 第 7 轮：金额镜像（收款 + 欠款）。**缺字段 = null → 页面显示 `—`，不许当 0**
    out.paid_amount = moneyMirror(req.paid_amount);
    out.debt_amount = moneyMirror(req.debt_amount);
    // 自定义信息项（第 7 轮）
    out.items = publicItems(req.items);
    // 修改记录：字段级 diff（第 7 轮）
    out.change_logs = publicChangeLogs(req.change_logs);
    // 门店地址：**实时**从 users 带出（老订单也能显示；不回填）
    out.shop_address = (extras && extras.shop_address) || '';
    // 红档：实时现算（第 7 轮关 R6-S-01；第 12 轮 B12-1 起 = **该客户实时欠款 > 0**）
    out.alert = !!(extras && extras.alert);
    // 语义更明确的两个字段，前端**优先**用它们（`alert` 保留给旧前端/旧用例）
    //   alertDebt —— 该客户实时欠款 > 0（第 13 轮起：**只决定边条红不红**，不动底色）
    //   stateKey  —— 卡片底色档（一档 = 一个状态，见 C.STATE_KEY）
    out.alertDebt = !!(extras && extras.alert);
    out.stateKey = stateKeyOf(req);
    // 第 12 轮 B12-2：**未完成**独立下发（不再参与判红），"欠款·未完成"筛选的另一半靠它
    out.unfinished = isUnfinished(req);
    // 第 11 轮：该客户**实时累计欠款**（含历史，不是本单）—— 卡片/详情的"还欠"用它
    out.owner_debt = Number((extras && extras.ownerDebt) || 0);
  }
  return out;
}

// JADE-01-B00：专用只读入口；不复用旧 list 的平台权限、租户兜底或条数上限。
const MINE_SECTIONS = {
  current: [C.STATUS.PENDING, C.STATUS.ACCEPTED],
  history: [C.STATUS.DONE, C.STATUS.CANCELLED, C.STATUS.TERMINATED],
};
const MINE_RESERVED = [
  'role', 'openid', 'userId', 'owner', 'ownerOpenid',
  'tenant', 'tenantId', 'tenant_id', 'scope',
];
const MINE_CURSOR_MAX = 1024;
const MINE_TIME_MAX = 8640000000000000; // ECMAScript Date 的有效毫秒边界。

function mineTimeMs(value) {
  // 真云 serverDate 落库后为 Date；未解析的 serverDate 标记不能猜成“现在”。
  const ms = value instanceof Date ? value.getTime() : value;
  return typeof ms === 'number' && Number.isSafeInteger(ms) &&
    Math.abs(ms) <= MINE_TIME_MAX ? ms : null;
}

function encodeMineCursor(section, row) {
  return Buffer.from(JSON.stringify({
    v: 1, section, anchorId: row._id, anchorCreatedAt: mineTimeMs(row.created_at),
  }), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeMineCursor(raw, section) {
  if (typeof raw !== 'string' || !raw || Buffer.byteLength(raw, 'utf8') > MINE_CURSOR_MAX ||
      !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const buffer = Buffer.from(raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    const canonical = buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    // Buffer 的宽松解码不能让坏编码、尾部残位或坏 UTF-8 悄悄通过。
    if (canonical !== raw) return null;
    const text = buffer.toString('utf8');
    if (!Buffer.from(text, 'utf8').equals(buffer)) return null;
    const cursor = JSON.parse(text);
    if (!cursor || Array.isArray(cursor) || Object.keys(cursor).sort().join(',') !==
        'anchorCreatedAt,anchorId,section,v' || cursor.v !== 1 || cursor.section !== section ||
        typeof cursor.anchorId !== 'string' || !cursor.anchorId.trim() ||
        mineTimeMs(cursor.anchorCreatedAt) === null) return null;
    return cursor;
  } catch (err) {
    return null;
  }
}

function mineDataError(reason) {
  // 只记录固定诊断码：不带账号、租户、记录 ID、游标、库错误或原始日期。
  console.error('[oilRequest.listMine] 数据异常', reason);
  return fail(C.CODE.INTERNAL, '申请数据暂时无法完整读取，请稍后重试');
}

async function listMine(event, openid) {
  try {
    if (!openid) return fail(C.CODE.FORBIDDEN, '当前账号无法访问申请进度');
    const caller = await getCaller(openid);
    if (!caller || caller.role !== 'user' || caller.deleted === true || caller.is_active === false ||
        typeof caller.tenant_id !== 'string' || !caller.tenant_id.trim()) {
      return fail(C.CODE.FORBIDDEN, '当前账号无法访问申请进度');
    }
    const section = event.section;
    const pageSize = event.pageSize === undefined ? 20 : event.pageSize;
    if (typeof section !== 'string' || !Object.prototype.hasOwnProperty.call(MINE_SECTIONS, section) ||
        !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50 ||
        MINE_RESERVED.some((key) => Object.prototype.hasOwnProperty.call(event, key))) {
      return fail(C.CODE.INVALID_PARAM, '申请进度查询参数无效');
    }
    const rawCursor = event.cursor === undefined ? null : event.cursor;
    const cursor = rawCursor === null ? null : decodeMineCursor(rawCursor, section);
    const invalidCursor = () => fail('INVALID_CURSOR', '翻页位置已不可用，请刷新申请进度');
    if (rawCursor !== null && !cursor) return invalidCursor();

    const base = {
      tenant_id: caller.tenant_id,
      user_openid: openid,
      status: _.in(MINE_SECTIONS[section]),
    };
    let anchor = null;
    if (cursor) {
      // where+limit(1) 找不到统一返回不可用；不通过 doc.get 的存在性错误区分他人对象。
      const found = await db.collection(C.COLLECTION_REQUESTS)
        .where(Object.assign({}, base, { _id: cursor.anchorId })).limit(1).get();
      anchor = (found.data || [])[0];
      if (!anchor) return invalidCursor();
      const anchorMs = mineTimeMs(anchor.created_at);
      if (anchorMs === null) return mineDataError('ANCHOR_TIME_INVALID');
      if (anchorMs !== cursor.anchorCreatedAt) return invalidCursor();
    }

    // 有排序字段的查询可能隐藏无日期行。由数据库 count 检查整个可信分区，
    // 不将全部记录拉回 JS，也不依赖默认查询上限；坏日期不能变成“完整空页”。
    const dateRange = _.and([_.gte(new Date(-MINE_TIME_MAX)), _.lte(new Date(MINE_TIME_MAX))]);
    const numberRange = _.and([_.gte(-MINE_TIME_MAX), _.lte(MINE_TIME_MAX)]);
    const counts = await Promise.all([
      db.collection(C.COLLECTION_REQUESTS).where(base).count(),
      db.collection(C.COLLECTION_REQUESTS).where(Object.assign({}, base, { created_at: dateRange })).count(),
      db.collection(C.COLLECTION_REQUESTS).where(Object.assign({}, base, { created_at: numberRange })).count(),
    ]);
    const totals = counts.map((res) => res.total);
    if (totals.some((total) => !Number.isSafeInteger(total) || total < 0) ||
        totals[0] !== totals[1] + totals[2]) return mineDataError('PARTITION_TIME_INVALID');
    // Date 与 number 是不同数据库类型，不能假设跨类型排序等价于毫秒排序。
    // 拒绝这种历史混型，不静默遗漏另一类型；是否存在混型须由 X 真云核查。
    if (totals[1] && totals[2]) return mineDataError('PARTITION_TIME_MIXED');

    let where = base;
    if (anchor) {
      // 沿用锚点的数据库类型；不能拿游标中的 number 直接比较 Date 字段。
      const time = anchor.created_at instanceof Date ? new Date(cursor.anchorCreatedAt) : cursor.anchorCreatedAt;
      where = _.and([base, _.or([
        { created_at: _.lt(time) },
        { created_at: _.eq(time), _id: _.lt(anchor._id) },
      ])]);
    }
    const result = await db.collection(C.COLLECTION_REQUESTS).where(where)
      .orderBy('created_at', 'desc').orderBy('_id', 'desc').limit(pageSize + 1).get();
    if (!Array.isArray(result.data)) return mineDataError('PAGE_RESULT_INVALID');
    const rows = result.data;
    let previous = anchor;
    for (const row of rows) {
      const ms = mineTimeMs(row.created_at);
      if (ms === null || typeof row._id !== 'string' || !row._id ||
          row.tenant_id !== base.tenant_id || row.user_openid !== openid ||
          MINE_SECTIONS[section].indexOf(row.status) === -1) return mineDataError('PAGE_ROW_INVALID');
      if (previous) {
        const previousMs = mineTimeMs(previous.created_at);
        if (ms > previousMs || (ms === previousMs && row._id >= previous._id)) {
          return mineDataError('PAGE_ORDER_INVALID');
        }
      }
      previous = row;
    }
    if (rows.length > pageSize + 1 || (!anchor && totals[0] && !rows.length)) {
      return mineDataError('PAGE_RESULT_INCOMPLETE');
    }
    const hasMore = rows.length > pageSize;
    const page = rows.slice(0, pageSize);
    const nextCursor = hasMore ? encodeMineCursor(section, page[page.length - 1]) : null;
    if (nextCursor && Buffer.byteLength(nextCursor, 'utf8') > MINE_CURSOR_MAX) {
      return mineDataError('CURSOR_RESULT_TOO_LONG');
    }
    return ok({ schemaVersion: 1, section, list: page.map((row) => toPublicRequest(row, false)), hasMore, nextCursor });
  } catch (err) {
    // 新入口不沿用旧 catch 的原始异常日志，避免 SDK 错误附带敏感查询条件。
    console.error('[oilRequest.listMine] 服务异常');
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
}

/* ===================== B06：V2 动作面（createV2 / updateStatus@schemaVersion2） =====================
 * 旧动作与旧信封逐字节保留；createV2 走 contextToken＋unit 互斥＋券原子预留；
 * updateStatus(schemaVersion:2) 沿旧状态机与权限，取消/终止与券释放同一事务（request_keys 幂等）。
 */

const V2C = {
  accounts: 'accounts',
  memberships: 'tenant_memberships',
  entitlements: 'owner_entitlements',
  sessions: 'account_sessions',
  requestKeys: 'request_keys',
  settings: 'tenant_settings',
  coupons: 'coupons',
  events: 'coupon_events',
};

const V2B = {
  CLIENT_REQUEST_ID_RE: /^[A-Za-z0-9_-]{16,128}$/,
  REQUEST_KEY_TTL_MS: 48 * 60 * 60 * 1000,
};

const V2_MESSAGES = {
  INVALID_PARAM: '请求参数不正确',
  CONTEXT_EXPIRED: '登录状态已失效，请重新进入',
  FORBIDDEN: '当前身份无权执行该操作',
  NOT_FOUND: '对象不存在或不可见',
  IDEMPOTENCY_CONFLICT: '同一请求编号的载荷不一致',
  VERSION_CONFLICT: '订单已在其他设备更新，请刷新后重试',
  CORRECTION_REQUIRED: '完成单作废必须走完成单冲账，不能只修改状态',
  COUPON_UNAVAILABLE: '券不可用',
  COUPON_RESERVED: '该券已被占用',
  COUPON_OWNER_MISMATCH: '该券不属于当前客户',
  COUPON_FACE_EXCEEDS_ORDER: '券面额超过订单金额',
  PROFILE_REQUIRED: '请先完善个人称呼和门店资料',
  RETRYABLE: '服务暂时不可用，请稍后重试',
};

function v2RequestId() {
  return 'or-' + crypto.randomBytes(8).toString('hex');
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

function v2ExtraParams(event, allowed) {
  return Object.keys(event).filter(function (key) {
    // WeChat injects these transport objects; identity still comes only from verified contextToken.
    return key !== 'userInfo' && key !== 'tcbContext' &&
      key !== 'schemaVersion' && key !== 'action' && key !== 'contextToken' && allowed.indexOf(key) === -1;
  });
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
    record: record, account: account, membership: membership, entitlement: entitlement, now: Date.now(),
  });
  if (!verdict.ok) return { error: verdict.code };
  return { record: record, account: account, verdict: verdict };
}

function v2ProfilePending(account) {
  if (!account || account.onboardingRevision !== 1 || !account.onboarding) return false;
  if (account.onboarding.selectedIdentity !== 'user') return false;
  const user = account.onboarding.user || {};
  const completed = Number.isSafeInteger(user.profileCompletedAt) && user.profileCompletedAt > 0;
  if (completed) return false;
  const personal = account.personalProfile || {};
  const draft = user.serviceDraft || {};
  return !String(personal.displayName || '').trim() || !String(draft.shopName || '').trim();
}

function v2OperatorOf(loaded) {
  const verdict = loaded.verdict;
  if (verdict.identity === 'owner') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), role: 'admin' };
  }
  if (verdict.identity === 'user' && (verdict.role === 'staff' || verdict.role === 'finance')) {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), role: String(verdict.role) };
  }
  return null;
}

function v2UserSelfOf(loaded) {
  const verdict = loaded.verdict;
  if (verdict.identity === 'user' && verdict.role === 'user') {
    return { tenantId: String(verdict.tenantId), accountId: String(loaded.record.accountId), memberId: String(verdict.memberId || '') };
  }
  return null;
}

async function v2OwnCustomerOf(self) {
  const res = await db.collection(C.COLLECTION_USERS).where({
    tenant_id: self.tenantId,
    accountId: self.accountId,
    role: 'user',
    deleted: db.command.neq(true),
  }).limit(20).get();
  const rows = (res.data || []).filter(function (row) {
    return row && row.deleted !== true && String(row.tenant_id || '') === self.tenantId;
  });
  if (!rows.length) return null;
  const canonical = rows[0];
  const settled = rows.filter(function (row) {
    return String(row._openid || '') === String(canonical._openid || '');
  }).reduce(function (sum, row) {
    return sum + (Number(row.debt_settled_total) || 0);
  }, 0);
  return Object.assign({}, canonical, { debt_settled_total: settled });
}

async function v2OperatorName(operator) {
  if (!operator) return '';
  const row = await v2GetFirst(C.COLLECTION_USERS, { tenant_id: operator.tenantId, accountId: operator.accountId });
  return (row && row.nick_name) || '';
}

function v2TxError(code) {
  const err = new Error(code);
  err.__code = code;
  return err;
}

function v2EventKey(couponId, eventType, discriminator) {
  return 'coupon_events:' + couponId + ':' + eventType + ':' + String(discriminator);
}

function v2ReleaseTarget(coupon, nowMs) {
  const until = Date.parse(String(coupon && coupon.validUntilExclusive || ''));
  return Number.isFinite(until) && until > nowMs ? 'available' : 'expired';
}

async function v2CreateV2(event, loaded, requestId) {
  const extra = v2ExtraParams(event, ['requestUnit', 'requestedAmountCents', 'requestedLitres', 'expectAt', 'remark', 'couponId', 'clientRequestId']);
  if (extra.length) return v2Fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2B.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2Fail('INVALID_PARAM', requestId, false);
  }
  if (v2ProfilePending(loaded.account)) return v2Fail('PROFILE_REQUIRED', requestId, false);
  const unitRaw = event.requestUnit === undefined || event.requestUnit === null || event.requestUnit === ''
    ? null : String(event.requestUnit);
  if (unitRaw !== null && unitRaw !== 'yuan' && unitRaw !== 'litre') return v2Fail('INVALID_PARAM', requestId, false);
  const hasCents = event.requestedAmountCents !== undefined && event.requestedAmountCents !== null;
  const hasLitres = event.requestedLitres !== undefined && event.requestedLitres !== null;
  if (hasCents === hasLitres) return v2Fail('INVALID_PARAM', requestId, false);
  const unit = unitRaw || (hasCents ? 'yuan' : 'litre');
  if (unit === 'yuan' && !hasCents) return v2Fail('INVALID_PARAM', requestId, false);
  if (unit === 'litre' && !hasLitres) return v2Fail('INVALID_PARAM', requestId, false);
  let cents = null;
  let litres = null;
  if (unit === 'yuan') {
    cents = Number(event.requestedAmountCents);
    if (!Number.isInteger(cents) || cents <= 0 || cents > C.MONEY_MAX * 100) return v2Fail('INVALID_PARAM', requestId, false);
  } else {
    litres = Number(event.requestedLitres);
    if (!Number.isFinite(litres) || litres <= 0 || litres > C.AMOUNT_MAX) return v2Fail('INVALID_PARAM', requestId, false);
  }
  const remark = event.remark ? String(event.remark).trim() : '';
  const expectAt = event.expectAt ? String(event.expectAt).trim() : '';
  if (remark.length > C.REMARK_MAX || expectAt.length > C.EXPECT_MAX) return v2Fail('INVALID_PARAM', requestId, false);
  const self = v2UserSelfOf(loaded);
  if (!self) return v2Fail('FORBIDDEN', requestId, false);
  const own = await v2OwnCustomerOf(self);
  if (!own) return v2Fail('FORBIDDEN', requestId, false);
  const myDebt = await totalDebtFor(own._openid, own.debt_settled_total, { tenantId: self.tenantId, platformAdmin: false });
  if (myDebt >= C.DEBT_LIMIT && unlockUntilMs(own) <= Date.now()) {
    return v2Fail('FORBIDDEN', requestId, false, '欠款已达 ' + C.DEBT_LIMIT + ' 元上限，请先与公司结清后再申报');
  }
  const couponId = event.couponId ? String(event.couponId) : '';
  const requestHash = v2Hash('oilRequest.createV2|' + JSON.stringify({
    unit: unit, cents: cents, litres: litres, remark: remark, expectAt: expectAt, couponId: couponId || null,
  }));
  const keyId = 'rk_' + v2Hash([self.tenantId, self.accountId, 'oilRequest.createV2', event.clientRequestId].join('|')).slice(0, 40);
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (String(existing.requestHash) !== requestHash) return v2Fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2Ok(existing.resultData);
  }
  const orderId = 'r_' + v2Hash([self.tenantId, self.accountId, event.clientRequestId].join('|')).slice(0, 32);
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  let resultData = null;
  try {
    await db.runTransaction(async function (transaction) {
      // R8：幂等键必须在业务事务内首读。并发同键请求在事务提交后只能看到
      // 第一次结果，不能再读券或覆盖订单。
      const keyGot = await transaction.collection(V2C.requestKeys).doc(keyId).get().catch(function () { return null; });
      const keyRow = keyGot && keyGot.data;
      if (keyRow && Number(keyRow.expiresAt) > nowMs) {
        if (String(keyRow.requestHash) !== requestHash) throw v2TxError('IDEMPOTENCY_CONFLICT');
        resultData = keyRow.resultData;
        return;
      }
      let couponState = 'none';
      let remainingCents = null;
      if (couponId) {
        const got = await transaction.collection(V2C.coupons).doc(couponId).get().catch(function () { return null; });
        const coupon = got && got.data;
        if (!coupon || String(coupon.tenantId) !== self.tenantId) throw v2TxError('COUPON_UNAVAILABLE');
        if (String(coupon.customerId) !== String(own._id)) throw v2TxError('COUPON_OWNER_MISMATCH');
        if (String(coupon.status) === 'reserved') throw v2TxError('COUPON_RESERVED');
        if (String(coupon.status) !== 'available') throw v2TxError('COUPON_UNAVAILABLE');
        const until = Date.parse(String(coupon.validUntilExclusive || ''));
        if (!(until > nowMs)) throw v2TxError('COUPON_UNAVAILABLE');
        const face = Number(coupon.faceValueCents) || 0;
        if (unit === 'yuan' && face > cents) throw v2TxError('COUPON_FACE_EXCEEDS_ORDER');
        remainingCents = unit === 'yuan' ? cents - face : null;
        couponState = 'reserved';
        await transaction.collection(V2C.coupons).doc(couponId).update({
          data: {
            status: 'reserved', reservedOrderId: orderId, reservedAt: nowIso,
            version: (Number(coupon.version) || 1) + 1, updatedAt: nowIso,
          },
        });
        const eventKey = v2EventKey(couponId, 'reserved', orderId);
        await transaction.collection(V2C.events).doc(eventKey).set({
          data: {
            tenantId: self.tenantId, couponId: couponId, orderId: orderId, eventType: 'reserved',
            actorAccountId: self.accountId, at: nowIso, idempotencyKey: eventKey,
          },
        });
      }
      const doc = {
        schemaVersion: 2,
        version: 1,
        _openid: own._openid,
        user_openid: own._openid,
        accountId: self.accountId,
        customerId: String(own._id),
        tenant_id: self.tenantId,
        contact_name: own.nick_name || '',
        requestUnit: unit,
        requestedAmountCents: unit === 'yuan' ? cents : null,
        requestedLitres: unit === 'litre' ? litres : null,
        remainingCents: remainingCents,
        couponId: couponId || null,
        couponState: couponState,
        expect_at: expectAt,
        remark: remark,
        status: C.STATUS.PENDING,
        handler_openid: '',
        handler_name: '',
        status_logs: [{ status: C.STATUS.PENDING, at: nowIso, by: self.accountId, note: '客户提交' }],
        // B07：时间字段存 Date（与老 serverDate 口径一致；列表 orderBy/月查询同类型比较）。
        created_at: new Date(nowMs),
        updated_at: new Date(nowMs),
      };
      if (unit === 'litre') doc.amount = litres; // 旧读兼容（旧口径：无单位按升）
      await transaction.collection(C.COLLECTION_REQUESTS).doc(orderId).set({ data: doc });
      resultData = {
        orderId: orderId, status: C.STATUS.PENDING, requestUnit: unit,
        couponState: couponState, remainingCents: remainingCents, version: 1,
      };
      await transaction.collection(V2C.requestKeys).doc(keyId).set({
        data: {
          key: keyId, action: 'oilRequest.createV2', tenantId: self.tenantId, accountId: self.accountId,
          clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: resultData,
          createdAt: nowMs, expiresAt: nowMs + V2B.REQUEST_KEY_TTL_MS,
        },
      });
    });
  } catch (err) {
    if (err && err.__code) return v2Fail(err.__code, requestId, false);
    throw err;
  }
  return v2Ok(resultData);
}

async function v2UpdateStatus(event, loaded, requestId) {
  const extra = v2ExtraParams(event, ['requestId', 'status', 'note', 'expectedVersion', 'clientRequestId']);
  if (extra.length) return v2Fail('INVALID_PARAM', requestId, false);
  if (!(typeof event.clientRequestId === 'string' && V2B.CLIENT_REQUEST_ID_RE.test(event.clientRequestId))) {
    return v2Fail('INVALID_PARAM', requestId, false);
  }
  const reqId = String(event.requestId || '');
  const status = String(event.status || '');
  if (!reqId) return v2Fail('INVALID_PARAM', requestId, false);
  if (ALL_STATUS.indexOf(status) === -1) return v2Fail('INVALID_PARAM', requestId, false);
  const expectedVersion = Number(event.expectedVersion);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) return v2Fail('INVALID_PARAM', requestId, false);
  if (status === C.STATUS.DONE) {
    return v2Fail('INVALID_PARAM', requestId, false, '完成必须使用完成并记账');
  }
  const note = event.note ? String(event.note).slice(0, 50) : '';
  const operator = v2OperatorOf(loaded);
  const self = v2UserSelfOf(loaded);
  const tenantId = (operator && operator.tenantId) || (self && self.tenantId) || String(loaded.verdict.tenantId);
  const accountId = String(loaded.record.accountId);
  const requestHash = v2Hash('oilRequest.updateStatus|' + JSON.stringify({
    requestId: reqId, status: status, note: note, expectedVersion: expectedVersion,
  }));
  const keyId = 'rk_' + v2Hash([tenantId, accountId, 'oilRequest.updateStatusV2', event.clientRequestId].join('|')).slice(0, 40);
  const existing = await v2GetDoc(V2C.requestKeys, keyId);
  if (existing && Number(existing.expiresAt) > Date.now()) {
    if (String(existing.requestHash) !== requestHash) return v2Fail('IDEMPOTENCY_CONFLICT', requestId, false);
    return v2Ok(existing.resultData);
  }
  const req = await v2GetDoc(C.COLLECTION_REQUESTS, reqId);
  if (!req || String(req.tenant_id || '') !== tenantId) return v2Fail('NOT_FOUND', requestId, false);
  if (req.status === C.STATUS.DONE && status === C.STATUS.TERMINATED) {
    return v2Fail('CORRECTION_REQUIRED', requestId, false);
  }
  const allowed = TRANSITIONS[req.status] || [];
  if (allowed.indexOf(status) === -1) {
    return v2Fail('INVALID_PARAM', requestId, false, '不能从「' + req.status + '」改到「' + status + '」');
  }
  let isOwner = false;
  let ownOpenid = '';
  if (self) {
    const own = await v2OwnCustomerOf(self);
    ownOpenid = own && own._openid ? String(own._openid) : '';
    isOwner = (req.accountId && String(req.accountId) === self.accountId) ||
      !!(ownOpenid && req.user_openid && String(req.user_openid) === ownOpenid);
  }
  const ownerCancel = isOwner && status === C.STATUS.CANCELLED && req.status === C.STATUS.PENDING;
  if (!operator && !ownerCancel) return v2Fail('FORBIDDEN', requestId, false);
  if (status === C.STATUS.TERMINATED && (!operator || (operator.role !== 'admin' && operator.role !== 'finance'))) {
    return v2Fail('FORBIDDEN', requestId, false, '只有管理员和财务能终止订单');
  }
  const handlerName = operator ? await v2OperatorName(operator) : '';
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  let resultData = null;
  const live = operator ? await realtimeCustomerMap({ tenantId: tenantId, platformAdmin: false }) : null;
  try {
    await db.runTransaction(async function (transaction) {
      // R8：先读幂等键。同键同载荷直接返回第一次 data；异载荷冲突；
      // 不再继续读券、订单或推进状态。
      const keyGot = await transaction.collection(V2C.requestKeys).doc(keyId).get().catch(function () { return null; });
      const keyRow = keyGot && keyGot.data;
      if (keyRow && Number(keyRow.expiresAt) > nowMs) {
        if (String(keyRow.requestHash) !== requestHash) throw v2TxError('IDEMPOTENCY_CONFLICT');
        resultData = keyRow.resultData;
        return;
      }

      const currentGot = await transaction.collection(C.COLLECTION_REQUESTS).doc(reqId).get().catch(function () { return null; });
      const current = currentGot && currentGot.data;
      if (!current || String(current.tenant_id || '') !== tenantId) throw v2TxError('NOT_FOUND');
      if (current.status === C.STATUS.DONE && status === C.STATUS.TERMINATED) {
        throw v2TxError('CORRECTION_REQUIRED');
      }
      const currentVersion = Number(current.version) || 1;
      if (currentVersion !== expectedVersion) throw v2TxError('VERSION_CONFLICT');
      const currentAllowed = TRANSITIONS[current.status] || [];
      if (currentAllowed.indexOf(status) === -1) throw v2TxError('INVALID_PARAM');

      const currentOwner = self && (
        (current.accountId && String(current.accountId) === self.accountId) ||
        (ownOpenid && current.user_openid && String(current.user_openid) === ownOpenid)
      );
      const currentOwnerCancel = currentOwner && status === C.STATUS.CANCELLED && current.status === C.STATUS.PENDING;
      if (!operator && !currentOwnerCancel) throw v2TxError('FORBIDDEN');
      if (status === C.STATUS.TERMINATED && (!operator ||
        (operator.role !== 'admin' && operator.role !== 'finance'))) throw v2TxError('FORBIDDEN');

      const nextLogs = (current.status_logs || []).concat([{ status: status, at: nowIso, by: accountId, note: note }]);
      // B07：订单 version 链（每次状态变更 +1；旧订单缺字段按 1）——completeV2 的 expectedVersion 依据。
      const nextOrderVersion = currentVersion + 1;
      const patch = { status: status, status_logs: nextLogs, version: nextOrderVersion, updated_at: new Date(nowMs) };
      if (operator && !current.handler_account_id && status !== C.STATUS.TERMINATED) {
        patch.handler_account_id = accountId;
        patch.handler_name = handlerName;
      }
      await transaction.collection(C.COLLECTION_REQUESTS).doc(reqId).update({ data: patch });
      let couponState = 'none';
      if (current.couponId && (status === C.STATUS.CANCELLED || status === C.STATUS.TERMINATED)) {
        const got = await transaction.collection(V2C.coupons).doc(String(current.couponId)).get().catch(function () { return null; });
        const coupon = got && got.data;
        if (coupon && String(coupon.reservedOrderId) === reqId) {
          const target = v2ReleaseTarget(coupon, nowMs);
          const newVersion = (Number(coupon.version) || 1) + 1;
          await transaction.collection(V2C.coupons).doc(String(current.couponId)).update({
            data: { status: target, reservedOrderId: null, releasedAt: nowIso, version: newVersion, updatedAt: nowIso },
          });
          // 事件类型跟释放目标走：回 available → released；已过期 → expired（裁定 3 事件集四类全有来源）。
          const releaseEvent = target === 'expired' ? 'expired' : 'released';
          const eventKey = v2EventKey(String(current.couponId), releaseEvent, newVersion);
          await transaction.collection(V2C.events).doc(eventKey).set({
            data: {
              tenantId: tenantId, couponId: String(current.couponId), orderId: reqId, eventType: releaseEvent,
              actorAccountId: accountId, at: nowIso, idempotencyKey: eventKey,
            },
          });
          couponState = target;
        } else if (coupon) {
          couponState = String(coupon.status || 'none');
        }
      }
      const next = Object.assign({}, current, patch);
      let extras;
      if (operator) {
        extras = {
          shop_address: ((live.info || {})[next.user_openid] || {}).address || '',
          alert: alertOf(next, live),
          ownerDebt: Number((live.debt || {})[next.user_openid]) || 0,
        };
      }
      resultData = { request: toPublicRequest(next, operator, extras), couponState: couponState, version: nextOrderVersion };
      await transaction.collection(V2C.requestKeys).doc(keyId).set({
        data: {
          key: keyId, action: 'oilRequest.updateStatusV2', tenantId: tenantId, accountId: accountId,
          clientRequestId: event.clientRequestId, requestHash: requestHash, resultData: resultData,
          createdAt: nowMs, expiresAt: nowMs + V2B.REQUEST_KEY_TTL_MS,
        },
      });
    });
  } catch (err) {
    if (err && err.__code) return v2Fail(err.__code, requestId, false);
    throw err;
  }
  return v2Ok(resultData);
}

/** 经营岗位的完成表单参考价：按订单客户读取；客户身份永不调用。 */
async function v2ReferencePriceOfOrder(order, tenantId) {
  let customer = null;
  if (order && order.customerId) {
    customer = await v2GetDoc(C.COLLECTION_USERS, String(order.customerId));
  }
  if (!customer && order && order.user_openid) {
    const res = await db.collection(C.COLLECTION_USERS)
      .where({ tenant_id: tenantId, _openid: order.user_openid, deleted: db.command.neq(true) })
      .limit(1).get();
    customer = (res.data && res.data[0]) || null;
  }
  if (!customer || customer.deleted === true || String(customer.tenant_id || '') !== tenantId) return null;
  const fen = Number(customer.referenceOilPriceFenPerLitre);
  return Number.isInteger(fen) && fen >= 0 && fen <= 1000000 ? fen : null;
}

async function handleOilRequestV2(event) {
  const requestId = v2RequestId();
  try {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return v2Fail('INVALID_PARAM', requestId, false);
    if (event.schemaVersion !== 2) return v2Fail('INVALID_PARAM', requestId, false);
    const reservedV2 = ['role', 'tenantId', 'tenant_id', 'ownerId', 'owner', 'platform', 'platform_admin',
      'openid', 'accountId', 'memberId', 'userId', 'scope', 'isAdmin', 'identity', 'authVersion'];
    for (let i = 0; i < reservedV2.length; i += 1) {
      if (event[reservedV2[i]] !== undefined) return v2Fail('INVALID_PARAM', requestId, false);
    }
    const action = String(event.action || '');
    const loaded = await v2LoadContext(event.contextToken);
    if (loaded.error) return v2Fail(loaded.error, requestId, false);
    if (action === 'detailV2') {
      if (contextV2.invalidFields(event, ['contextToken', 'orderId']).length || typeof event.orderId !== 'string' || !event.orderId) return v2Fail('INVALID_PARAM', requestId, false);
      const operator = v2OperatorOf(loaded), self = v2UserSelfOf(loaded);
      if (!operator && !self) return v2Fail('FORBIDDEN', requestId, false);
      const order = await v2GetDoc(C.COLLECTION_REQUESTS, event.orderId);
      const tenant = loaded.verdict.tenantId;
      if (!order || order.deleted === true || order.tenant_id !== tenant) return v2Fail('NOT_FOUND', requestId, false);
      if (self) {
        const customer = await v2OwnCustomerOf(self);
        if (!customer || order.user_openid !== customer._openid) return v2Fail('NOT_FOUND', requestId, false);
      }
      const found = order.recordId ? [await v2GetDoc(C.COLLECTION_OIL_RECORDS, order.recordId)] :
        (await db.collection(C.COLLECTION_OIL_RECORDS).where({ tenant_id: tenant, request_id: order._id, deleted: db.command.neq(true) }).limit(2).get()).data || [];
      if (found.length > 1) return v2Fail('RELATED_DEBT_CONFLICT', requestId, false);
      const record = found[0] || null;
      if (record && (record.deleted === true || record.tenant_id !== tenant || record.request_id !== order._id || record.user_openid !== order.user_openid)) return v2Fail('NOT_FOUND', requestId, false);
      const manager = !!operator && ['admin','finance'].includes(operator.role);
      const ended = ['cancelled','terminated'].includes(order.status);
      const confirmed = record ? record.confirmed !== false : null;
      const paid = record ? Math.round(Number(record.paid_amount || 0) * 100) : null;
      const debt = record ? Math.round(Number(record.debt_amount || 0) * 100) : null;
      let coupon = record ? Number(record.couponAmountCents || 0) : null;
      if (!record && order.couponId && order.couponState === 'reserved') {
        const couponDoc = await v2GetDoc(V2C.coupons, String(order.couponId));
        if (couponDoc && String(couponDoc.tenantId || '') === tenant &&
            String(couponDoc.reservedOrderId || '') === String(order._id) &&
            String(couponDoc.status) === 'reserved') {
          coupon = Math.max(0, Math.round(Number(couponDoc.faceValueCents) || 0));
        }
      }
      const splitReceivable = record ? paid + debt + coupon : null;
      const storedReceivable = record ? Number(record.receivableAmountCents) : null;
      const receivable = record
        ? (Number.isSafeInteger(storedReceivable) && storedReceivable > 0 && storedReceivable >= splitReceivable
          ? storedReceivable : splitReceivable)
        : null;
      const referenceOilPriceFenPerLitre = operator ? await v2ReferencePriceOfOrder(order, tenant) : null;
      let customerRef = null;
      let customerUnitPriceYuan = null;
      if (manager) {
        let customerId = order.customerId ? String(order.customerId) : '';
        if (!customerId && order.user_openid) {
          const matches = await db.collection(C.COLLECTION_USERS)
            .where({ tenant_id: tenant, _openid: String(order.user_openid), deleted: db.command.neq(true) })
            .limit(2)
            .get();
          if ((matches.data || []).length === 1) customerId = String(matches.data[0]._id);
        }
        if (customerId) {
          const customer = await v2GetDoc(C.COLLECTION_USERS, customerId);
          if (customer && customer.deleted !== true && String(customer.tenant_id || '') === tenant) {
            customerRef = { source: 'customer', id: customerId };
            const unitPrice = Number(customer.unit_price);
            if (Number.isFinite(unitPrice) && unitPrice > 0) customerUnitPriceYuan = unitPrice;
          }
        }
      }
      return v2Ok(Object.assign(toPublicRequest(order, !!operator), { contractRevision: '2.2', orderId: order._id,
        recordRef: record ? { source: 'oil_record', id: record._id } : null, recordVersion: record ? contextV2.version(record.version) : null,
        actualLitres: record ? (record.actualLitres == null ? record.amount == null ? null : record.amount : record.actualLitres) : null,
        receivableAmountCents: receivable,
        referenceOilPriceFenPerLitre: referenceOilPriceFenPerLitre,
        customerUnitPriceYuan: customerUnitPriceYuan,
        paidAmountCents: paid, debtAmountCents: debt, couponAmountCents: coupon, consumptionCents: receivable,
        customerRef: customerRef,
        paperEvidence: record && record.paperEvidence || null,
        capabilities: { canAccept: !!operator && order.status === 'pending', canComplete: !!operator && order.status === 'accepted',
          canTerminate: manager && (order.status === 'pending' || order.status === 'accepted'),
          canVoidCompleted: manager && order.status === 'done',
          canEditPending: manager && !!record && !confirmed,
          canCorrect: manager && !!record,
          canCreateAmendment: false,
          canConfirm: manager && !!record && !confirmed,
          canConfirmAmendment: false,
          canWithdrawAmendment: false,
          canOpenCustomer: manager && !!customerRef,
          editViaMain: false,
          reason: manager ? null : 'FORBIDDEN' } }));
    }
    if (action === 'createV2') return await v2CreateV2(event, loaded, requestId);
    if (action === 'updateStatus') return await v2UpdateStatus(event, loaded, requestId);
    return v2Fail('INVALID_PARAM', requestId, false);
  } catch (err) {
    console.error('[oilRequest] V2 执行失败', { code: 'READ_FAILED', requestId: requestId });
    return v2Fail('RETRYABLE', requestId, true);
  }
}

exports.main = async (event = {}) => {
  const gate = migrationGate.guard('oilRequest', event);
  if (gate) return gate;
  // B06：createV2 与 updateStatus(schemaVersion:2) 走 V2 处理器；旧路径逐字节不动。
  if (event && typeof event === 'object') {
    const v2Action = String(event.action || '');
    if (v2Action === 'createV2' || v2Action === 'detailV2' || (v2Action === 'updateStatus' && event.schemaVersion === 2)) {
      return handleOilRequestV2(event);
    }
  }
  const { OPENID } = cloud.getWXContext();
  if (event.action === 'listMine') return listMine(event, OPENID);
  if (!OPENID) {
    return fail(C.CODE.UNAUTHORIZED, '无法识别身份，请重新进入小程序');
  }

  const action = event.action || 'list';

  try {
    const caller = await getCaller(OPENID);

    // 没注册就没有申报单可看、可提交：在入口挡住，而不是产生没有归属的孤儿单据。
    if (!caller) {
      return fail(C.CODE.FORBIDDEN, '请先完成注册');
    }

    // 第 22 轮：租户只从 caller 记录读（前端传的一律不认）；后面所有读写都按它
    const scope = {
      tenantId: tenantOf(caller),
      platformAdmin: isPlatformAdmin(OPENID),
    };

    // ---------- 提交申报 ----------
    if (action === 'create') {
      if (caller.is_active === false) {
        return fail(C.CODE.FORBIDDEN, '账号已停用，请联系管理员');
      }

      // ===== 欠款限制（docs/05 A3-6 第二条）=====
      // 达到阈值就不让再报新单：这是**唯一**的限制手段（看历史、看已接的单都不受影响）。
      const myDebt = await totalDebtFor(OPENID, caller.debt_settled_total, scope);
      if (myDebt >= C.DEBT_LIMIT) {
        // 两种解除：① 结清（debt_settled_total）；② 管理员"暂时解开"（debt_unlock_until 未到期）
        if (unlockUntilMs(caller) <= Date.now()) {
          return fail(
            C.CODE.FORBIDDEN,
            `欠款已达 ${C.DEBT_LIMIT} 元上限，请先与公司结清后再申报`
          );
        }
      }

      const amount = Number(event.amount);
      if (!(amount > 0) || amount > C.AMOUNT_MAX) {
        return fail(C.CODE.INVALID_PARAM, `申报量需大于 0 且不超过 ${C.AMOUNT_MAX} 升`);
      }

      const remark = event.remark ? String(event.remark).trim() : '';
      const expectAt = event.expectAt ? String(event.expectAt).trim() : '';
      if (remark.length > C.REMARK_MAX) {
        return fail(C.CODE.INVALID_PARAM, `备注不能超过 ${C.REMARK_MAX} 个字`);
      }
      if (expectAt.length > C.EXPECT_MAX) {
        return fail(C.CODE.INVALID_PARAM, '期望时间填得太长');
      }

      const now = db.serverDate();
      const doc = {
        _openid: OPENID,
        user_openid: OPENID, // 关键：来自上下文，前端改不了
        // 第 22 轮：租户从 caller 继承（前端传的一律不认）
        tenant_id: scope.tenantId,
        contact_name: caller.nick_name || '', // 快照：客户以后改名不影响历史单
        amount: amount,
        expect_at: expectAt,
        remark: remark,
        status: C.STATUS.PENDING,
        handler_openid: '',
        handler_name: '',
        status_logs: [{ status: C.STATUS.PENDING, at: now, by: OPENID, note: '客户提交' }],
        created_at: now,
        updated_at: now,
      };

      const added = await db.collection(C.COLLECTION_REQUESTS).add({ data: doc });
      // 客户自己提交的单：不带订单备注（那是内部沟通记录）
      return ok({ request: toPublicRequest(Object.assign({ _id: added._id }, doc), false) });
    }

    // ---------- 查询申报单 ----------
    if (action === 'list') {
      const wantAll = event.scope === 'all';
      const handle = canHandleOrders(caller);

      // ===== 第 7 轮：单条查询（详情大页用它）=====
      // 鉴权与列表**同一条纪律**：内部岗位可取任意一条；普通用户只能取自己的。
      const wantId = event.requestId ? String(event.requestId) : '';
      if (wantId) {
        const one = await db.collection(C.COLLECTION_REQUESTS).doc(wantId).get().catch(() => null);
        const row = one && one.data;
        // 第 22 轮：跨租户的单**当不存在**（读路径；平台超管可跨租户读）
        if (!row || !readableInTenant(row, scope)) {
          return fail(C.CODE.NOT_FOUND, '申报单不存在');
        }
        if (!handle && row.user_openid !== OPENID) {
          // 第 8 轮 B8-10：普通用户对"别人的单"与"不存在的单"**返回同一个码**（NOT_FOUND），
          // 否则前端可以拿 FORBIDDEN / NOT_FOUND 的差别当存在性探针，一条条试出别人有哪些单。
          // 内部岗位不受影响：他们有权限看全部，缺单仍然是正常的 NOT_FOUND 语义。
          return fail(C.CODE.NOT_FOUND, '申报单不存在');
        }
        const liveOne = handle ? await realtimeCustomerMap(scope) : { debt: {}, info: {} };
        return ok({
          request: toPublicRequest(row, handle, {
            shop_address: ((liveOne.info || {})[row.user_openid] || {}).address || '',
            alert: handle ? alertOf(row, liveOne) : false,
            ownerDebt: Number((liveOne.debt || {})[row.user_openid]) || 0,
          }),
          scope: handle ? 'all' : 'mine',
          totalDebt: await totalDebtFor(OPENID, caller.debt_settled_total, scope),
        });
      }

      // 关键越权点：普通用户传 scope:'all' 也只能看到自己的。
      // 这里不报错、静默降级成"只看自己"——不把"存在全部视图"暴露成探测信号。
      const parts = [];
      // 第 22 轮：列表**先卡租户**（平台超管读时放宽；普通用户 / 内部岗位都按本租户）
      const tenantCond = scope.platformAdmin ? null : ownTenant(scope);
      if (tenantCond) parts.push(tenantCond);
      if (!(wantAll && handle)) parts.push({ user_openid: OPENID });

      // 状态筛选：四种原始状态 + 派生视图（第 6 轮：待确认 / 已确认；第 7 轮补：进行中 / 全部）
      const statusView = event.status ? String(event.status) : '';
      if (statusView && statusView !== C.STATUS_VIEW.ALL) {
        if (statusView === C.CONFIRM_VIEW.PENDING_CONFIRM) {
          parts.push({ status: C.STATUS.DONE });
          parts.push({ confirmed: false });
        } else if (statusView === C.CONFIRM_VIEW.CONFIRMED) {
          parts.push({ status: C.STATUS.DONE });
          parts.push({ confirmed: _.neq(false) });
        } else if (statusView === C.STATUS_VIEW.IN_PROGRESS) {
          // "进行中" = **只算 accepted（已接）** —— 第 7 轮需求方口径。
          // pending / done 都不许混进来；这条有独立用例守（Q-44 与页面 P-72）。
          parts.push({ status: C.STATUS.ACCEPTED });
        } else if (statusView === C.BOOKED_VIEW) {
          // JADE-02-B2：预约视图；条件与 stats.booked 共用 bookedConditions()（单一来源）。
          bookedConditions().forEach(function (cond) { parts.push(cond); });
        } else {
          if (ALL_STATUS.indexOf(statusView) === -1) {
            return fail(C.CODE.INVALID_PARAM, '状态值不合法');
          }
          parts.push({ status: statusView });
        }
      }

      // 时间区间（毫秒时间戳；页面把"今天 / 近 7 天 / 本月 / 自定义"都换算成 from / to）
      const from = Number(event.from);
      const to = Number(event.to);
      if (isFinite(from) && from > 0) parts.push({ created_at: _.gte(from) });
      if (isFinite(to) && to > 0) parts.push({ created_at: _.lte(to) });

      // "欠款 / 未完成"快捷筛选（第 6 轮加的，第 7 轮换了口径）：
      // ⚠️ 第 7 轮起**不再用单据上的欠款镜像**（那是快照，老订单根本没有），改成
      //    拿到实时欠款 map 之后在内存里筛。
      // ⚠️ 第 12 轮 B12-2：这个视图的语义**没变**（欠款 **或** 未完成），但它与"红"**解耦**了 ——
      //    红只看欠款（alertOf），"未完成"是另一半（isUnfinished）。所以筛出来的一批里
      //    **有红有不红**（没欠款的待接单会被筛出来、但不标红），这是需求方第 12 轮要的。
      //    兼容旧的 `alert=1` 参数（别把旧参数删掉）。
      const alertOnly =
        event.alertOnly === true || event.alertOnly === '1' || event.alertOnly === 1 ||
        event.alert === '1' || event.alert === 1 || event.alert === true;

      // 关键词搜索（第 6 轮"所有的订单可查询"）：客户名 **或** 客户下单时写的备注。
      // 服务端过滤（不把全表拉回前端）；先转义，避免把用户输入当正则。
      const keyword = event.keyword ? String(event.keyword).trim() : '';
      if (keyword) {
        const safe = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        parts.push(
          _.or([
            { contact_name: db.RegExp({ regexp: safe, options: 'i' }) },
            { remark: db.RegExp({ regexp: safe, options: 'i' }) },
          ])
        );
      }

      const where = parts.length === 0 ? {} : parts.length === 1 ? parts[0] : _.and(parts);

      // 排序：默认时间倒序；管理端可切正序（第 6 轮"可以排序"）
      const order = String(event.order || '') === 'asc' ? 'asc' : 'desc';

      const res = await db
        .collection(C.COLLECTION_REQUESTS)
        .where(where)
        .orderBy('created_at', order)
        // 第 8 轮 B8-9：红档视图放宽 limit（见 LIST_LIMIT_ALERT 注释），其它视图维持原样
        // 第 24 轮 B24-2.2：**待确认视图**也放宽到 1000（全量、最新在前），不再卡员工上限 100
        .limit(
          handle && wantAll
            ? (alertOnly || statusView === C.CONFIRM_VIEW.PENDING_CONFIRM ? C.LIST_LIMIT_ALERT : C.LIST_LIMIT_STAFF)
            : C.LIST_LIMIT
        )
        .get();

      let list = res.data || [];

      // Q-5 可见范围（docs/05，需求方 2026-09-27 定；B-12 补齐财务）：
      //   老板(admin) = 全部订单；财务(finance) = **全部订单**；工作人员(staff) = **只看待处理**（待接 / 已接）。
      // 所以只有工作人员拿不到"已完成 / 已取消"的历史 —— 这是需求明确的，不是漏做。
      // ⚠️ 第 12 轮：这里原来写的是 `(TRANSITIONS[r.status] || []).length > 0`，靠"终态数组为空"来挡。
      //    B12-5 放开 done → terminated 之后，那一招会把**已完成**的单也放进工作人员视图（回归！），
      //    所以改成把"待处理"两个状态**直接写出来** —— 这条口径本来就只认这两个状态。
      // ⚠️ 这里在内存里过滤，因为微信云的 `in` 查询在本项目的 mock 替身里没有实现；
      //    代价是数据量大时先取 100 条再筛，可能少看到几条待处理的单（已登记为待办）。
      if (caller.role === C.ROLE.STAFF && caller.is_active !== false) {
        list = list.filter(
          (r) => r.status === C.STATUS.PENDING || r.status === C.STATUS.ACCEPTED
        );
      }

      // ===== 第 7 轮：红档统一实时（关 R6-S-01）=====
      // 内部视图要两条现算的数据：客户的实时欠款（判红）与门店地址（显示）。
      // 普通用户不需要这两样（客户侧不标红、也不显示内部地址）。
      const live = handle ? await realtimeCustomerMap(scope) : { debt: {}, info: {} };
      if (handle) {
        // 两个**独立**判据（第 12 轮 B12-1 / B12-2）：
        //   __alert     = 红档 = 该客户实时欠款 > 0（决定卡片红不红）
        //   __unfinished = 未完成（只决定"欠款·未完成"筛不筛得到）
        list = list.map((r) =>
          Object.assign({}, r, {
            __alert: alertOf(r, live),
            __unfinished: isUnfinished(r),
          })
        );
        if (alertOnly) {
          list = list.filter((r) => r.__alert || r.__unfinished);
        }
      }

      return ok({
        // 内部人员看得到订单备注，客户侧不下发（注意：map 不能直接传函数，会把下标当参数）
        list: list.map((r) =>
          toPublicRequest(r, handle, {
            shop_address: ((live.info || {})[r.user_openid] || {}).address || '',
            alert: handle ? !!r.__alert : false,
            ownerDebt: Number((live.debt || {})[r.user_openid]) || 0,
          })
        ),
        scope: wantAll && handle ? 'all' : 'mine',
        // 客户自己看的欠款（加油页的红字警示用它）；工作人员看全部时也有，用于对账
        totalDebt: await totalDebtFor(OPENID, caller.debt_settled_total, scope),
      });
    }

    // ---------- JADE-02-B2：订单统计卡全量计数（只读） ----------
    // staff = 待接/已接/预约；finance·admin = 待接/已接/待确认。四键**同构全量**返回，
    // 只算调用者租户（与 list 同一条读纪律：平台超管名单默认空 = 严格本租户），
    // **不叠加** from/to/keyword/alertOnly 等列表筛选参数；只读、无 PII、失败走既有错误码。
    if (action === 'stats') {
      if (!canHandleOrders(caller)) {
        return fail(C.CODE.FORBIDDEN, '没有权限查看订单统计');
      }
      const base = scope.platformAdmin ? [] : [ownTenant(scope)];
      const whereOf = function (parts) {
        const all = base.concat(parts);
        return all.length === 1 ? all[0] : _.and(all);
      };
      const [pendingRes, acceptedRes, bookedRes, confirmRes] = await Promise.all([
        db.collection(C.COLLECTION_REQUESTS).where(whereOf([{ status: C.STATUS.PENDING }])).count(),
        db.collection(C.COLLECTION_REQUESTS).where(whereOf([{ status: C.STATUS.ACCEPTED }])).count(),
        db.collection(C.COLLECTION_REQUESTS).where(whereOf(bookedConditions())).count(),
        db.collection(C.COLLECTION_REQUESTS).where(whereOf([{ status: C.STATUS.DONE }, { confirmed: false }])).count(),
      ]);
      return ok({
        pending: pendingRes.total,
        accepted: acceptedRes.total,
        booked: bookedRes.total,
        pendingConfirm: confirmRes.total,
      });
    }

    // ---------- 修改预约时间（staff / admin） ----------
    // 需求方口径（docs/05 A3-4）：预约时间是**字段**，业务员打电话协商后要能改，
    // 所以这是一个独立动作，**不改变状态**。
    if (action === 'updateExpectAt') {
      if (!canHandleOrders(caller)) {
        return fail(C.CODE.FORBIDDEN, '只有工作人员、财务或管理员能改预约时间');
      }

      const requestId = event.requestId ? String(event.requestId) : '';
      const expectAt = event.expectAt ? String(event.expectAt).trim() : '';
      if (!requestId) {
        return fail(C.CODE.INVALID_PARAM, '缺少申报单标识');
      }
      if (expectAt.length > C.EXPECT_MAX) {
        return fail(C.CODE.INVALID_PARAM, '预约时间填得太长');
      }

      const found = await db
        .collection(C.COLLECTION_REQUESTS)
        .doc(requestId)
        .get()
        .catch(() => null);
      const req = found && found.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!req || !writableInTenant(req, scope)) {
        return fail(C.CODE.NOT_FOUND, '申报单不存在');
      }
      // 终态的单不再改时间：已完成/已取消/终止的单改了没有业务意义，还会污染历史记录。
      // ⚠️ 第 12 轮：这里**不能**再用 `TRANSITIONS[req.status].length === 0` ——
      //    "已完成可终止"（B12-5）之后它不再是终态，用它会让"已完成也能改预约时间"溜进来。
      if (isFinalStatus(req.status)) {
        return fail(C.CODE.INVALID_PARAM, '已完成或已取消的申报单不能再改预约时间');
      }

      const patch = { expect_at: expectAt, updated_at: db.serverDate() };
      await db.collection(C.COLLECTION_REQUESTS).doc(req._id).update({ data: patch });

      // 这个动作用户根本调不到（上面已拦），调用者必是内部人员 → 带上订单备注
      return ok({ request: toPublicRequest(Object.assign({}, req, patch), true) });
    }

    // ---------- 推进状态 ----------
    if (action === 'updateStatus') {
      const requestId = event.requestId ? String(event.requestId) : '';
      const status = event.status ? String(event.status) : '';

      if (!requestId) {
        return fail(C.CODE.INVALID_PARAM, '缺少申报单标识');
      }
      if (ALL_STATUS.indexOf(status) === -1) {
        return fail(C.CODE.INVALID_PARAM, '状态值不合法');
      }

      const found = await db
        .collection(C.COLLECTION_REQUESTS)
        .doc(requestId)
        .get()
        .catch(() => null);
      const req = found && found.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!req || !writableInTenant(req, scope)) {
        return fail(C.CODE.NOT_FOUND, '申报单不存在');
      }

      // R8：所有路径都不得只改状态终止完成单。完成单作废会同步冲账，
      // 唯一入口是 oilRecord.voidCompletedV2。
      if (req.status === C.STATUS.DONE && status === C.STATUS.TERMINATED) {
        return fail('CORRECTION_REQUIRED', '完成单作废必须使用完成单冲账');
      }

      const allowed = TRANSITIONS[req.status] || [];
      if (allowed.indexOf(status) === -1) {
        // 终态与跳级都走这里：这是"业务上不允许"，不是"你没权限"
        return fail(C.CODE.INVALID_PARAM, `不能从「${req.status}」改到「${status}」`);
      }

      const operator = canHandleOrders(caller);
      const isOwner = req.user_openid === OPENID;
      // 客户只有一个权限：撤自己**还没被受理**的单
      const isOwnerCancel =
        isOwner && status === C.STATUS.CANCELLED && req.status === C.STATUS.PENDING;

      if (!operator && !isOwnerCancel) {
        return fail(C.CODE.FORBIDDEN, '没有权限推进该申报单');
      }

      // 「终止」= 管理端强制中止（**作废**）：
      //   · **管理员 + 财务**（第 21 轮 B21-2 由"只给老板"放宽；需求方 2026-10-02 "管理和财务"），
      //     staff 与普通用户仍在这里被挡住；
      //   · 第 12 轮 B12-5：pending / accepted / **done** 都能终止（已完成也能作废），
      //     cancelled / terminated 不行 —— 那是 TRANSITIONS 的事，这里不用重复判；
      //   · 第 12 轮 B12-6：**不写 oil_records、不动 paid/debt 镜像、不动欠款**（下面 patch 里只有
      //     status + status_logs + updated_at，且终止时**不给这张单盖经手人**）。
      if (
        status === C.STATUS.TERMINATED &&
        caller.role !== C.ROLE.ADMIN &&
        caller.role !== C.ROLE.FINANCE
      ) {
        return fail(C.CODE.FORBIDDEN, '只有管理员和财务能终止订单');
      }

      const now = db.serverDate();
      const nextLogs = (req.status_logs || []).concat([
        {
          status: status,
          at: now,
          by: OPENID,
          note: event.note ? String(event.note).slice(0, 50) : '',
        },
      ]);

      const patch = {
        status: status,
        status_logs: nextLogs,
        updated_at: now,
      };
      // 第一次受理时记下经手人（存的是快照名字，避免以后改名对不上）
      // ⚠️ 第 12 轮 B12-6：**终止不算受理** —— 作废的单不该被盖上一个"经手人"
      if (operator && !req.handler_openid && status !== C.STATUS.TERMINATED) {
        patch.handler_openid = OPENID;
        patch.handler_name = caller.nick_name || '';
      }

      await db.collection(C.COLLECTION_REQUESTS).doc(req._id).update({ data: patch });

      // 客户撤单时 operator=false → 不带订单备注、也不算内部视图的实时字段；
      // 内部人员推状态时带着（第 12 轮 B12-3：回包也要有 stateKey / alertDebt / unfinished，
      // 否则"同一个单在列表里红、在回包里不红"—— 详情页恰好是拿回包刷新的）。
      const next = Object.assign({}, req, patch);
      let extras;
      if (operator) {
        const live = await realtimeCustomerMap();
        extras = {
          shop_address: ((live.info || {})[next.user_openid] || {}).address || '',
          alert: alertOf(next, live),
          ownerDebt: Number((live.debt || {})[next.user_openid]) || 0,
        };
      }
      return ok({ request: toPublicRequest(next, operator, extras) });
    }

    // ---------- 给订单加备注（第 6 轮 · 需求方 2026-09-29："所有的订单要有备注功能"）----------
    // 追加式：每条备注带**名字快照**（不存 openid）；**任何状态都能加**（含终态，就是"所有订单"）。
    // 客户侧看不到这些备注（内部沟通记录）。
    if (action === 'updateRemark') {
      if (!canHandleOrders(caller)) {
        return fail(C.CODE.FORBIDDEN, '只有工作人员、财务或管理员能给订单加备注');
      }

      const requestId = event.requestId ? String(event.requestId) : '';
      const text = event.remark ? String(event.remark).trim() : '';
      if (!requestId) {
        return fail(C.CODE.INVALID_PARAM, '缺少申报单标识');
      }
      if (!text) {
        return fail(C.CODE.INVALID_PARAM, '备注不能为空');
      }
      if (text.length > C.REMARK_MAX) {
        return fail(C.CODE.INVALID_PARAM, `备注不能超过 ${C.REMARK_MAX} 个字`);
      }

      const found = await db
        .collection(C.COLLECTION_REQUESTS)
        .doc(requestId)
        .get()
        .catch(() => null);
      const req = found && found.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!req || !writableInTenant(req, scope)) {
        return fail(C.CODE.NOT_FOUND, '申报单不存在');
      }

      const now = db.serverDate();
      const remarks = (req.remarks || []).concat([
        { at: now, by_name: caller.nick_name || '', text: text },
      ]);
      await db
        .collection(C.COLLECTION_REQUESTS)
        .doc(req._id)
        .update({ data: { remarks: remarks, updated_at: now } });

      return ok({ request: toPublicRequest(Object.assign({}, req, { remarks: remarks }), true) });
    }

    // ---------- 自定义编辑（第 7 轮 · 需求方"右下角加号 = 自定义编辑"）----------
    // 白名单：`remark` / `items` / `paid_amount` / `debt_amount`（前端可传 camelCase 别名）。
    //   · **`status` 一律拒**（INVALID_PARAM，且库内 status 不变）—— 状态只能走状态机；
    //   · 未知字段静默忽略（同 A-07 口径：伪造字段不该有副作用）；
    //   · 每次保存对**真正变化的字段**写一条 change_logs：{at, by_name, field, from, to}
    //     （数组类值存 JSON 串；**只存名字快照，不存 openid**）；没变的字段不写 log；
    //   · 身份只认 getWXContext 与 users.role —— **不接受前端传 openid / userId**；
    //   · change_logs 只追加 + 设上限（超了丢最老的，防单据无限膨胀）。
    if (action === 'updateOrder') {
      if (!canHandleOrders(caller)) {
        return fail(C.CODE.FORBIDDEN, '只有工作人员、财务或管理员能编辑订单');
      }

      const requestId = event.requestId ? String(event.requestId) : '';
      if (!requestId) {
        return fail(C.CODE.INVALID_PARAM, '缺少申报单标识');
      }
      // 状态不是可编辑字段：传了就拒（**先拒再读库**，保证"被拒时库内一定没动"）
      if (event.status !== undefined && event.status !== null && event.status !== '') {
        return fail(C.CODE.INVALID_PARAM, '订单状态不能在自定义编辑里修改');
      }

      const found = await db
        .collection(C.COLLECTION_REQUESTS)
        .doc(requestId)
        .get()
        .catch(() => null);
      const req = found && found.data;
      // 第 22 轮：跨租户 = 不存在（写路径只认本租户）
      if (!req || !writableInTenant(req, scope)) {
        return fail(C.CODE.NOT_FOUND, '申报单不存在');
      }

      const patch = {};
      const diffs = []; // { field, from, to } —— from/to 已经是"存库形态"的字符串

      // ---- ① 下单备注（客户填的那条，可覆盖）----
      if (event.remark !== undefined) {
        const remark = String(event.remark).trim();
        if (remark.length > C.REMARK_MAX) {
          return fail(C.CODE.INVALID_PARAM, `备注不能超过 ${C.REMARK_MAX} 个字`);
        }
        const before = req.remark || '';
        if (remark !== before) {
          patch.remark = remark;
          diffs.push({ field: 'remark', from: before, to: remark });
        }
      }

      // ---- ② 自定义信息项（整组替换；空行丢掉）----
      if (event.items !== undefined) {
        if (!Array.isArray(event.items) || event.items.length > C.ITEMS_MAX) {
          return fail(C.CODE.INVALID_PARAM, `信息项最多 ${C.ITEMS_MAX} 条`);
        }
        const items = [];
        for (let i = 0; i < event.items.length; i += 1) {
          const raw = event.items[i] || {};
          const label = String(raw.label === undefined || raw.label === null ? '' : raw.label).trim();
          const value = String(raw.value === undefined || raw.value === null ? '' : raw.value).trim();
          if (label.length > C.ITEM_LABEL_MAX || value.length > C.ITEM_VALUE_MAX) {
            return fail(
              C.CODE.INVALID_PARAM,
              `每条信息项：名称不超过 ${C.ITEM_LABEL_MAX} 字、内容不超过 ${C.ITEM_VALUE_MAX} 字`
            );
          }
          if (label || value) items.push({ label: label, value: value });
        }
        const before = publicItems(req.items);
        if (JSON.stringify(before) !== JSON.stringify(items)) {
          patch.items = items;
          diffs.push({ field: 'items', from: JSON.stringify(before), to: JSON.stringify(items) });
        }
      }

      // ---- ②' 加油量（第 10 轮 B10-4：详情页"进行中"填写区要能改量；同一份 AMOUNT_MAX 两份副本）----
      if (event.amount !== undefined) {
        const amount = Number(event.amount);
        if (!(amount > 0) || amount > C.AMOUNT_MAX) {
          return fail(C.CODE.INVALID_PARAM, `加油量需大于 0 且不超过 ${C.AMOUNT_MAX} 升`);
        }
        const before = Number(req.amount) || 0;
        if (before !== amount) {
          patch.amount = amount;
          diffs.push({ field: 'amount', from: String(before), to: String(amount) });
        }
      }

      // ---- ③ 收款 / 欠款金额（两个镜像字段；前端可用 paidAmount / debtAmount 别名）----
      const moneyIncoming = [
        { field: 'paid_amount', raw: event.paidAmount !== undefined ? event.paidAmount : event.paid_amount },
        { field: 'debt_amount', raw: event.debtAmount !== undefined ? event.debtAmount : event.debt_amount },
      ];
      for (let i = 0; i < moneyIncoming.length; i += 1) {
        const spec = moneyIncoming[i];
        if (spec.raw === undefined) continue; // 没传 = 这一项不改（而不是"改成 0"）
        const value = Number(spec.raw === '' || spec.raw === null ? 0 : spec.raw);
        if (!isFinite(value) || value < 0 || value > C.MONEY_MAX) {
          return fail(C.CODE.INVALID_PARAM, `金额需在 0 到 ${C.MONEY_MAX} 元之间`);
        }
        const before = moneyMirror(req[spec.field]);
        if (before !== value) {
          patch[spec.field] = value;
          diffs.push({
            field: spec.field,
            from: before === null ? '' : String(before),
            to: String(value),
          });
        }
      }

      const live = await realtimeCustomerMap(scope);
      const extrasOf = (row) => ({
        shop_address: ((live.info || {})[row.user_openid] || {}).address || '',
        alert: alertOf(row, live),
        ownerDebt: Number((live.debt || {})[row.user_openid]) || 0,
      });

      // 一个字段都没变：不写库、也不写 log（客户端同样会提示"没有变化"）
      if (Object.keys(patch).length === 0) {
        return ok({ changed: 0, request: toPublicRequest(req, true, extrasOf(req)) });
      }

      const now = db.serverDate();
      const logs = (req.change_logs || []).concat(
        diffs.map((d) => ({
          at: now,
          by_name: caller.nick_name || '', // 名字快照（不存 openid）
          field: d.field,
          from: d.from,
          to: d.to,
        }))
      );
      // 只追加 + 上限：超了丢最老的
      const capped =
        logs.length > C.CHANGE_LOG_MAX ? logs.slice(logs.length - C.CHANGE_LOG_MAX) : logs;

      await db
        .collection(C.COLLECTION_REQUESTS)
        .doc(req._id)
        .update({ data: Object.assign({ change_logs: capped, updated_at: now }, patch) });

      const next = Object.assign({}, req, patch, { change_logs: capped, updated_at: now });
      return ok({ changed: diffs.length, request: toPublicRequest(next, true, extrasOf(next)) });
    }

    return fail(C.CODE.INVALID_PARAM, '不支持的操作');
  } catch (err) {
    console.error('[oilRequest] 执行失败', err);
    return fail(C.CODE.INTERNAL, '服务异常，请稍后重试');
  }
};

// 本地用例专用：注入"平台超管"名单（生产不调用；名单默认空 = 全部按租户隔离）
exports._test = {
  setPlatformAdmins: function (list) {
    C.PLATFORM_ADMINS = (list || []).slice();
  },
  /** B06：旧/新单位读模型——旧行无 requestUnit 按升；V2 行按 requestUnit 返回分/升。 */
  mapOrderUnit: function (row) {
    const r = row || {};
    if (r.requestUnit === 'yuan') return { unit: 'yuan', amountCents: Number(r.requestedAmountCents) || 0 };
    if (r.requestUnit === 'litre') return { unit: 'litre', litres: Number(r.requestedLitres) || 0 };
    return { unit: 'litre', litres: Number(r.amount) || 0 };
  },
  v2Constants: { actions: ['createV2', 'updateStatus'], requestKeyTtlMs: V2B.REQUEST_KEY_TTL_MS },
  extraParams: v2ExtraParams,
};
