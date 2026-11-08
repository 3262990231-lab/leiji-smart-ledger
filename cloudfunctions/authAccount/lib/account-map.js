/**
 * account-map —— 账号/成员/老板资格映射、能力表与旧数据迁移分类（JADE-V2 B01 建；B02 扩）。
 *
 * 边界（DEV-01 / API-01 / 回执 D3）：
 *   · 六件分开：accounts / account_credentials / tenant_memberships / owner_entitlements /
 *     account_sessions / 客户 users 兼容；accountId / memberId / tenantId 不混。
 *   · 成员岗位只允许 user/staff/sales/finance（**没有 boss**）；老板资格走 owner_entitlements，
 *     owner 身份的能力表在下方 OWNER_CAPABILITIES。
 *   · 迁移分类只处理**合成夹具或已授权导出**的内存数据；输出一律掩码，不输出 openid/手机号原文，
 *     不做任何猜测性合并（duplicatePhoneGroups 恒标 forbidden）。
 *   · B02-A2：冲突 note 只允许固定模板、conflictId 只允许格式白名单（不透传任意输入）；
 *     `scanSensitive` 供输出前敏感形态扫描（手机号/身份证/邮箱/长数字串）拒绝落盘。
 *   · B02-A3：掩码改为带运行密钥的 HMAC-SHA256 截断 16 hex（64bit），密钥不落库；
 *     禁止再用裸 sha256 截断充当脱敏。
 *   · B02-A5：`total`（原始行枚举）与 `mappingPairs`（映射产物）来自两侧独立计数并给出
 *     `mappingAligned`；候选被裁剪时必须能判 FAIL（options.select 测试缝）。
 *   · 本模块不访问数据库、不访问文件系统、不写日志；供 getContext、离线用例与干跑共用。
 */

'use strict';

const crypto = require('crypto');

const MEMBERSHIP_ROLES = ['user', 'staff', 'sales', 'finance'];
const OWNER_ROLE = 'admin';

// 能力词汇表（B01 冻结草案，供 C00 核对；只描述“能做什么”，不产生任何授权放行）。
const CAPABILITIES_BY_ROLE = {
  user: ['profile.self', 'request.create', 'coupon.use'],
  staff: ['profile.self', 'orders.handle', 'note.self'],
  sales: ['profile.self', 'customers.self', 'note.self'],
  finance: [
    'profile.self', 'orders.handle', 'orders.terminate', 'ledger', 'statistics',
    'coupons', 'export', 'customers.read', 'members.activate', 'members.assign',
  ],
};
// 老板（owner_entitlements 激活）＝经营能力 + 岗位/归属审批（沿用既有授权范围），仍≠平台超管。
const OWNER_CAPABILITIES = [
  'profile.self', 'orders.handle', 'orders.terminate', 'ledger', 'statistics',
  'coupons', 'export', 'customers.read', 'members.activate', 'members.assign',
  'role.change', 'agent.change',
];

function capabilitiesFor(identity, role) {
  if (identity === 'owner') return OWNER_CAPABILITIES.slice();
  // 基础账号上下文（D3）：无租户/角色，能力恒为空集。
  if (identity === 'account') return [];
  return (CAPABILITIES_BY_ROLE[role] || []).slice();
}

/**
 * 掩码引用（B02-A3）：带密钥 HMAC-SHA256 截断 16 hex＝64bit。
 * 密钥随运行注入（默认每进程随机 32B，不落库、不进日志）；同一输入同运行内稳定、跨运行不可链接。
 */
const DEFAULT_MASK_KEY = crypto.randomBytes(32);

function createMasker(key) {
  const secret = key ? Buffer.from(String(key), 'utf8') : DEFAULT_MASK_KEY;
  return {
    keyId: crypto.createHash('sha256').update(secret).digest('hex').slice(0, 8),
    mask: function (value) {
      return 'h#' + crypto.createHmac('sha256', secret).update(String(value || ''), 'utf8').digest('hex').slice(0, 16);
    },
  };
}

const DEFAULT_MASKER = createMasker(null);

function maskRef(value, key) {
  return createMasker(key).mask(value);
}

/** 单条旧 users 行的分类（不写库；只读字段语义）。 */
function classifyLegacyUser(user, masker) {
  const row = user || {};
  const mask = masker && masker.mask ? masker.mask : DEFAULT_MASKER.mask;
  const openid = typeof row._openid === 'string' && row._openid ? row._openid : '';
  const phone = row.phone ? String(row.phone) : '';
  const role = typeof row.role === 'string' && row.role ? row.role : '';
  const tenantId = typeof row.tenant_id === 'string' && row.tenant_id ? row.tenant_id : '';
  return {
    ref: mask(openid || ('NO_OPENID:' + String(row.nick_name || '') + ':' + phone)),
    hasOpenid: !!openid,
    phoneRef: phone ? mask(phone) : null,
    role: role || null,
    roleValid: MEMBERSHIP_ROLES.indexOf(role) !== -1,
    tenantId: tenantId || null,
    disabled: row.is_active === false,
    platformAdminFlag: row.platform_admin === true,
    missingRole: !role,
    missingTenant: !tenantId,
  };
}

/** B02-A2：冲突 note 只允许固定模板；未知 kind 归“未列明冲突”，原始 note 文本永不透传。 */
const NOTE_TEMPLATES = {
  credential_phone_taken: '凭证手机号已被占用：禁止自动合并，需人工裁定',
  missing_role: '缺 role：禁猜测，需人工裁定',
  missing_tenant: '缺 tenant_id：禁猜测默认租户，需人工裁定',
  unlisted: '未列明冲突：需人工裁定',
};

const CONFLICT_ID_RE = /^[a-z0-9-]{1,64}$/;

function sanitizeConflict(item, index, masker) {
  const source = item || {};
  const kindRaw = String(source.kind || '');
  const kind = Object.prototype.hasOwnProperty.call(NOTE_TEMPLATES, kindRaw) ? kindRaw : 'unlisted';
  const idRaw = String(source.conflictId || '');
  const mask = masker && masker.mask ? masker.mask : DEFAULT_MASKER.mask;
  return {
    conflictId: CONFLICT_ID_RE.test(idRaw) ? idRaw : 'unlisted-conflict-' + index,
    kind: kind,
    phoneRef: source.phone ? mask(source.phone) : null,
    accountRef: source.accountRef ? mask(source.accountRef) : null,
    note: NOTE_TEMPLATES[kind],
  };
}

/** B02-A2：输出前敏感形态扫描（命中即拒绝落盘；只回 pattern 名，不回原文）。 */
const SENSITIVE_PATTERNS = [
  { name: 'cn_mobile', re: /1[3-9]\d{9}/ },
  { name: 'id_card', re: /\d{17}[\dXx]/ },
  { name: 'email', re: /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/ },
  { name: 'long_digits', re: /\d{12,}/ },
];

/**
 * R-JV2-B02-01（X 授权修法①）：掩码引用 `h#<hex16>` 是 HMAC 截断后的脱敏产物、不可还原；
 * 其 16 位十六进制随机串可能偶然命中 cn_mobile/long_digits（如 `h#15205336802abcd`），属假阳性。
 * 匹配前先剔除掩码引用（仅小写 hex16 的精确格式）；真实敏感形态照常拒绝。
 */
const MASK_REF_RE = /h#[0-9a-f]{16}/g;

function scanSensitive(text) {
  const source = String(text === undefined || text === null ? '' : text).replace(MASK_REF_RE, '');
  const hits = [];
  SENSITIVE_PATTERNS.forEach(function (pattern) {
    if (pattern.re.test(source)) hits.push(pattern.name);
  });
  return { clean: hits.length === 0, hits: hits };
}

/** Runtime-only known-value leak scan. Report counts, never matching values. */
function scanSensitiveValues(text, values) {
  const source = String(text == null ? '' : text);
  const count = [...new Set(values || [])].filter((value) => typeof value === 'string' && value.length >= 4 && source.includes(value)).length;
  const encodedSecret = /["'](?:deviceToken|revokeSecret|sessionToken|contextToken)["']\s*:\s*["'][A-Za-z0-9_-]{32,}["']/.test(source);
  return { clean: count === 0 && !encodedSecret, valueHitCount: count, encodedSecretHit: encodedSecret };
}

/**
 * 干跑计划：把旧 users（合成夹具/已授权导出）分类为计数、冲突与可回退步骤。
 * 返回结构里 **没有** openid/手机号原文；mergeActions 恒 0（不猜合并）；writeOperations 恒 0。
 * B02-A5：total＝原始行枚举数、mappingPairs＝映射产物数，两侧独立计数后比对 mappingAligned；
 * options.select 是测试缝（裁剪候选时 mappingAligned 必须为 false）。
 */
function buildDryRunPlan(legacyUsers, credentialConflicts, options) {
  const opts = options || {};
  const masker = opts.masker || (opts.maskKey ? createMasker(opts.maskKey) : DEFAULT_MASKER);
  const source = Array.isArray(legacyUsers) ? legacyUsers : [];
  const select = typeof opts.select === 'function' ? opts.select : function () { return true; };
  const candidates = source.filter(function (user, index) { return select(user, index) !== false; });
  const rows = candidates.map(function (user) { return classifyLegacyUser(user, masker); });
  const sourceTotal = source.length;      // 来源 A：原始行枚举
  const mappingPairs = rows.length;       // 来源 B：映射产物
  const mappingAligned = sourceTotal === mappingPairs;
  const phoneGroups = {};
  rows.forEach(function (row) {
    if (!row.phoneRef) return;
    if (!phoneGroups[row.phoneRef]) phoneGroups[row.phoneRef] = [];
    phoneGroups[row.phoneRef].push(row.ref);
  });
  const duplicatePhoneGroups = Object.keys(phoneGroups).filter(function (key) {
    return phoneGroups[key].length > 1;
  }).sort().map(function (key) {
    return { phoneRef: key, memberRefs: phoneGroups[key].slice().sort(), merge: 'forbidden' };
  });

  const missingRole = rows.filter(function (row) { return row.missingRole; });
  const missingTenant = rows.filter(function (row) { return row.missingTenant; });
  const disabled = rows.filter(function (row) { return row.disabled; });
  const platformAdmin = rows.filter(function (row) { return row.platformAdminFlag; });

  const conflicts = [];
  (credentialConflicts || []).forEach(function (item, index) {
    conflicts.push(sanitizeConflict(item, index, masker));
  });
  missingRole.forEach(function (row) {
    conflicts.push({
      conflictId: 'missing-role-' + row.ref.slice(2),
      kind: 'missing_role',
      phoneRef: null,
      accountRef: null,
      note: NOTE_TEMPLATES.missing_role,
    });
  });
  missingTenant.forEach(function (row) {
    conflicts.push({
      conflictId: 'missing-tenant-' + row.ref.slice(2),
      kind: 'missing_tenant',
      phoneRef: null,
      accountRef: null,
      note: NOTE_TEMPLATES.missing_tenant,
    });
  });

  return {
    total: sourceTotal,
    mappingPairs: mappingPairs,
    mappingAligned: mappingAligned,
    unmappedCount: sourceTotal - mappingPairs,
    maskMode: 'hmac-sha256-64bit',
    maskKeyId: masker.keyId,
    notePolicy: 'whitelist-templates',
    uniqueOpenidCount: rows.filter(function (row) { return row.hasOpenid; }).length,
    disabledCount: disabled.length,
    missingRoleCount: missingRole.length,
    missingTenantCount: missingTenant.length,
    platformAdminFlagCount: platformAdmin.length,
    duplicatePhoneGroups: duplicatePhoneGroups,
    mappingConflicts: conflicts,
    mergeActions: 0,
    writeOperations: 0,
    userRefs: rows.map(function (row) { return row.ref; }).sort(),
    rollbackSteps: [
      '本干跑零写入：不产生任何映射记录，无需回退。',
      '未来授权运行前：先导出受影响 accountId 清单与旧 users 原文哈希；任一批次以 mappingBatchId 标记。',
      '回退：按 mappingBatchId 软删本批次新增映射（deleted:true），旧 users 记录与 openid 一字不改。',
    ],
    futureAuthorizedCommands: [
      "只读盘点（需 MIG 授权，分页≤100）：db.collection('users').field({_openid:true,role:true,tenant_id:true,is_active:true,platform_admin:true,phone:true,created_at:true}).skip(offset).limit(100).get()",
      "只读对账：db.collection('account_credentials').where({kind:'phone'}).get() 与 accounts 逐一核对，冲突不写。",
      '未来写入（另行授权）：按人工裁定后的 mappingBatchId 逐条 add；写前备份、写后对账“映射数＝users 数”，冲突项保持未写。',
    ],
  };
}

module.exports = {
  MEMBERSHIP_ROLES: MEMBERSHIP_ROLES,
  OWNER_ROLE: OWNER_ROLE,
  CAPABILITIES_BY_ROLE: CAPABILITIES_BY_ROLE,
  OWNER_CAPABILITIES: OWNER_CAPABILITIES,
  NOTE_TEMPLATES: NOTE_TEMPLATES,
  CONFLICT_ID_RE: CONFLICT_ID_RE,
  capabilitiesFor: capabilitiesFor,
  createMasker: createMasker,
  maskRef: maskRef,
  sanitizeConflict: sanitizeConflict,
  scanSensitive: scanSensitive,
  scanSensitiveValues,
  classifyLegacyUser: classifyLegacyUser,
  buildDryRunPlan: buildDryRunPlan,
};
