/**
 * 页面级缓存（第 10 轮 R10-U-04）：**缓存先渲染 + 30 秒新鲜期 + 脏标记**。
 *
 * 口径（与 `staff/requests` 已有的 `ordersDirty` 是同一套思路，照它抄的）：
 *   · v2键按账号/角色/租户/路由查询名隔离，旧 cache:<页名>:<openid> 不读取；
 *   · `onShow` 先读缓存**立刻渲染** → 再判断"新鲜期 / 脏标记"，**都过才发请求**；
 *   · 写操作（记账 / 接单 / 结清 / 停启用 / 完成）后 `markDirty('<页名>')`，下次进来强制重拉。
 *
 * ⚠️ 边界：缓存只在**本机**（`wx.setStorageSync`）。别的设备产生的数据，本机最多滞后一个
 *    新鲜期（30 秒）——这是"先渲染"要付的代价，不是 bug。
 *
 * 用法（四个页面的固定骨架）：
 *   onLoad() { this.hydrateAndMaybeFetch(); }
 *   onShow() { ...; if (this.firstShow === false) return; this.firstShow = false; this.hydrateAndMaybeFetch(); }
 *   hydrateAndMaybeFetch() { const e = cache.read('home'); if (e) {...渲染...}; if (cache.shouldFetch('home')) this.loadRecords(); }
 */

'use strict';

const session = require('./session-state');

const TTL_MS = 30 * 1000;

function clone(value) { return JSON.parse(JSON.stringify(value)); }

function keyOf(name) {
  const identity = session.currentIdentity();
  return identity ? 'cache:v2:' + JSON.stringify([identity.openid, identity.role, identity.tenant, String(name || '')]) : '';
}

/** 读缓存：返回 `{ at, data }` 或 null（没有/读坏了） */
function read(name) {
  try {
    const key = keyOf(name);
    if (!key) return null;
    const entry = wx.getStorageSync(key);
    if (!entry || typeof entry !== 'object' || entry.data === undefined) return null;
    return clone(entry);
  } catch (err) {
    return null;
  }
}

/** 写缓存：存不下（配额/异常）就算了，不能让缓存把页面搞崩 */
function write(name, data, ticket) {
  try {
    if (ticket && !session.isCurrent(ticket)) return;
    const key = keyOf(name);
    if (!key) return;
    const app = getApp();
    if (!app.globalData.jadeCacheKeys) app.globalData.jadeCacheKeys = {};
    app.globalData.jadeCacheKeys[key] = true;
    wx.setStorageSync(key, { at: Date.now(), data: clone(data) });
  } catch (err) {
    /* 忽略 */
  }
}

function isFresh(entry) {
  return !!entry && Date.now() - (Number(entry.at) || 0) < TTL_MS;
}

function dirtyMap() {
  try {
    if (!session.currentIdentity()) return null;
    const app = typeof getApp === 'function' ? getApp() : null;
    if (!app || !app.globalData) return null;
    if (!app.globalData.cacheDirty) app.globalData.cacheDirty = {};
    return app.globalData.cacheDirty;
  } catch (err) {
    return null;
  }
}

function isDirty(name) {
  const map = dirtyMap();
  return !!(map && map[name]);
}

/** 写操作之后调用：这一页下次进来强制重拉 */
function markDirty(name) {
  const map = dirtyMap();
  if (map) map[name] = true;
}

function clearDirty(name) {
  const map = dirtyMap();
  if (map) map[name] = false;
}

/** 该不该发请求：不新鲜 **或** 脏 → 发 */
function shouldFetch(name) {
  return !isFresh(read(name)) || isDirty(name);
}

module.exports = {
  capture: session.capture,
  isCurrent: session.isCurrent,
  TTL_MS: TTL_MS,
  keyOf: keyOf,
  read: read,
  write: write,
  isFresh: isFresh,
  isDirty: isDirty,
  markDirty: markDirty,
  clearDirty: clearDirty,
  shouldFetch: shouldFetch,
};
