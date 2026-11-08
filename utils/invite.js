/**
 * 第 23 轮：**代理码（6 位）解析与暂存**。
 *
 * 口径（需求方 2026-10-02，`docs/76` §十四）：
 *   · 一个代理一个码；磊城 = `ZZZZZZ`（**永不过期**），其余代理由后端随机发 6 位数字、默认 30 天；
 *   · 小程序码的 `scene` = `c=<code>`（官方限制：≤32 可见字符、只允许数字/大小写英文与
 *     `!#$&'()*+,/:;=?@-._~`、**不支持 `%`**；小程序端从 `query.scene` 取到后**必须 decodeURIComponent**）；
 *   · 扫码/手输**只自动填码 + `agentCode.resolve`（只读）**；写库（`agentCode.bind`）**必须用户点「确认绑定」**。
 *   · ⚠️ **第 23 轮起停用旧的"门店码 / `?t=&s=`"** —— 本模块**不再解析 `s`/门店**，旧参数一律忽略。
 *
 * ⚠️ 保留并标**废弃**的导出（`isSafeId` / `buildScene` / `parseScene` / `parseQuery`）只是为了让旧调用
 * 不报错、也留住历史码格式的解析能力（`stores` 集合与 `login.listStores` 仍在，但页面已无入口）。
 */

'use strict';

const CONFIG = require('./config');

const STORAGE_KEY = 'agent_code';
const CODE_RE = /^[A-Z0-9]{6}$/;
const CODE_MAX = 6;
/** 小程序码 scene 的**严格**形状：`c=<6 位码>`（可被 URL 编码一层） */
const SCENE_CODE_RE = /^(?:scene=)?c=([A-Za-z0-9]{6})$/;

/** 统一大写 + 去空白；非 [A-Z0-9] 一律不认 */
function normalizeCode(raw) {
  return String(raw === undefined || raw === null ? '' : raw).trim().toUpperCase();
}

function isAgentCode(value) {
  return CODE_RE.test(normalizeCode(value));
}

/**
 * 从任意文本里提取 6 位码：
 *   · 纯码：`ZZZZZZ`；
 *   · 小程序码 scene：`c=ZZZZZZ`（可能被 URL 编码）；
 *   · 启动 path：`pages/index/index?scene=c%3DZZZZZZ`；
 *   · 普通链接：`https://…/?c=ZZZZZZ`。
 * 认不出返回 ''（调用方按"没有码"处理）。
 */
function parseAgentCode(raw) {
  let text = String(raw === undefined || raw === null ? '' : raw).trim();
  if (!text) return '';
  const direct = normalizeCode(text);
  if (CODE_RE.test(direct)) return direct;

  // 先把整串 decodeURIComponent（scene 会被平台编码一次；链接里的 %3D 也在这一层还原）
  let decoded = text;
  try {
    decoded = decodeURIComponent(text);
  } catch (err) {
    /* 不是合法编码串就按原文继续匹配 */
  }
  const hitScene = /(?:^|[?&])(?:scene=)?c=([A-Za-z0-9]{6})(?:$|[&#])/.exec(decoded);
  if (hitScene) return normalizeCode(hitScene[1]);
  const hitParam = /(?:^|[?&])c=([A-Za-z0-9]{6})(?:$|[&#])/.exec(decoded);
  if (hitParam) return normalizeCode(hitParam[1]);
  // 兜底：文本里只出现了一个**独立**的 6 位 [A-Za-z0-9] 片段（例如扫出来是自定义文本）。
  // ⚠️ 必须卡边界：旧门店码 scene `t_leicheng__s_a1` 里 `leicheng` 是 8 个字母，
  //    不带边界时会被截出 `leiche`，把旧码误认成新码（第 23 轮 P-133 守这条）。
  const looseRe = /(?:^|[^A-Za-z0-9])([A-Za-z0-9]{6})(?=$|[^A-Za-z0-9])/g;
  const tokens = [];
  let loose;
  while ((loose = looseRe.exec(decoded)) !== null) tokens.push(loose[1]);
  if (tokens.length === 1) return normalizeCode(tokens[0]);
  return '';
}

/**
 * 小程序码 scene → 码：**严格**只认 `c=<6 位码>`（允许被 URL 编码一层）。
 * 旧门店码 scene（`t_…__s_…`）在这里返回 '' —— 第 23 轮起一律忽略。
 */
function parseSceneCode(raw) {
  let text = String(raw === undefined || raw === null ? '' : raw).trim();
  if (!text) return '';
  try {
    text = decodeURIComponent(text);
  } catch (err) {
    /* 不是合法编码串就按原文匹配 */
  }
  const hit = SCENE_CODE_RE.exec(text.trim());
  return hit ? normalizeCode(hit[1]) : '';
}

/**
 * 启动参数 → 码：优先 `query.code` / `query.c`，其次 `query.scene`（严格 `c=<code>`）。
 * **旧的 `t` / `s`（门店码）在这里被有意忽略**。
 */
function inviteFromLaunch(options) {
  const opts = options || {};
  const query = opts.query || {};
  const candidates = [query.code, query.c];
  for (let i = 0; i < candidates.length; i += 1) {
    const code = parseAgentCode(candidates[i]);
    if (code) return { code: code, referralToken: typeof query.referralToken === 'string' && /^[A-Za-z0-9_.-]{1,4096}$/.test(query.referralToken) ? query.referralToken : null };
  }
  const sceneCode = parseSceneCode(query.scene);
  return sceneCode ? { code: sceneCode } : null;
}

/** 暂存（全局 + 本地各一份：全局够本次会话用，本地让"扫了码没注册就退出"还能记住） */
function saveInvite(invite) {
  const code = parseAgentCode(invite && invite.code ? invite.code : invite);
  if (!code) return null;
  const value = { code: code };
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && app.globalData) {
      app.globalData.agentCode = code;
      app.globalData.inviteReferral = invite && invite.referralToken ? { code, referralToken: invite.referralToken } : null;
    }
  } catch (err) { /* 拿不到 App 就只写本地 */ }
  try {
    if (typeof wx !== 'undefined' && wx.setStorageSync) wx.setStorageSync(STORAGE_KEY, value);
  } catch (err) { /* 存储失败不影响本次会话 */ }
  return value;
}

/** 读取：全局优先，其次本地；统一回 `{code}` 或 null */
function readInvite() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && app.globalData && isAgentCode(app.globalData.agentCode)) {
      const code = normalizeCode(app.globalData.agentCode);
      const ref = app.globalData.inviteReferral;
      return { code, referralToken: ref && ref.code === code ? ref.referralToken : null };
    }
  } catch (err) { /* 继续看本地 */ }
  try {
    const value = wx.getStorageSync ? wx.getStorageSync(STORAGE_KEY) : null;
    if (value && isAgentCode(value.code)) return { code: normalizeCode(value.code) };
  } catch (err) { /* 读不到就是没有 */ }
  return null;
}

/** 绑定成功后清掉（一个码只用于一次归属；避免旧码影响以后） */
function clearInvite() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && app.globalData) app.globalData.agentCode = '';
  } catch (err) { /* 忽略 */ }
  try {
    if (typeof wx !== 'undefined' && wx.removeStorageSync) wx.removeStorageSync(STORAGE_KEY);
  } catch (err) { /* 忽略 */ }
}

// ===== 以下为第 22 轮"门店码"遗留导出：第 23 轮起**废弃**（页面已无入口），保留只为不破坏旧调用 =====

/** @deprecated 第 23 轮起门店码停用；保留仅作历史格式校验 */
function isSafeId(value) {
  const max = Number(CONFIG.TENANT && CONFIG.TENANT.scene ? CONFIG.TENANT.scene.idMaxLength : 12);
  return new RegExp('^[A-Za-z0-9-]{1,' + max + '}$').test(String(value === undefined || value === null ? '' : value));
}

/** @deprecated 第 23 轮起门店码停用（app 不再生成/解析 `t_…__s_…`） */
function buildScene(tenantId, storeCode) {
  const T = CONFIG.TENANT;
  const t = String(tenantId || '');
  const s = String(storeCode || '');
  if (!isSafeId(t) || (s && !isSafeId(s))) return null;
  const scene = T.scene.tenantPrefix + t + (s ? T.scene.separator + T.scene.storePrefix + s : '');
  return scene.length > Number(T.scene.maxLength) ? null : scene;
}

/** @deprecated 第 23 轮起门店码停用；只保留解析历史码的能力（供迁移/排障） */
function parseScene(raw) {
  let text = String(raw === undefined || raw === null ? '' : raw);
  if (!text) return null;
  try {
    text = decodeURIComponent(text);
  } catch (err) {
    return null;
  }
  text = text.trim();
  const T = CONFIG.TENANT;
  if (!text || text.length > Number(T.scene.maxLength)) return null;
  const re = new RegExp(
    '^' + T.scene.tenantPrefix + '([A-Za-z0-9-]{1,' + Number(T.scene.idMaxLength) + '})' +
    '(?:' + T.scene.separator + T.scene.storePrefix + '([A-Za-z0-9-]{1,' + Number(T.scene.idMaxLength) + '}))?$'
  );
  const hit = re.exec(text);
  if (!hit) return null;
  return { t: hit[1], s: hit[2] || '' };
}

/** @deprecated 第 23 轮起门店码停用；`?t=&s=` 不再被启动解析采用 */
function parseQuery(query) {
  const T = CONFIG.TENANT;
  const source = query || {};
  const t = String(source[T.query.tenant] || '').trim();
  const s = String(source[T.query.store] || '').trim();
  if (!isSafeId(t) || (s && !isSafeId(s))) return null;
  return { t: t, s: s };
}

module.exports = {
  STORAGE_KEY: STORAGE_KEY,
  CODE_RE: CODE_RE,
  CODE_MAX: CODE_MAX,
  normalizeCode: normalizeCode,
  isAgentCode: isAgentCode,
  parseAgentCode: parseAgentCode,
  parseSceneCode: parseSceneCode,
  inviteFromLaunch: inviteFromLaunch,
  saveInvite: saveInvite,
  readInvite: readInvite,
  clearInvite: clearInvite,
  // @deprecated 门店码遗留（第 23 轮停用）
  isSafeId: isSafeId,
  buildScene: buildScene,
  parseScene: parseScene,
  parseQuery: parseQuery,
};
