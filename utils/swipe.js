/**
 * 客户端（user 角色）三个页签的**左右滑动切页** —— 需求方 2026-09-28 第 4 轮拍板。
 *
 * 方案：任务书里的 **B（手势切页）** —— 保留"多页 + 底部条"架构，在页面最外层容器
 * 监听 touchstart / touchend，算位移与方向，跳到**相邻**那一格。
 * 没有采用官方 `swiper` 重构（那要把三个页签改成组件塞进一个容器页，属架构改动）。
 *
 * ⚠️ 已知代价：切页仍是整页 `redirectTo` 重载 —— **没有滑动动画、可能有一瞬白闪**。
 *    需求方在本轮接受这个代价（B 方案），等哪天真要顺滑再上 `swiper`。
 *
 * 判定（三条同时满足才算一次滑动）：
 *   1. 横向位移 ≥ `MIN_DISTANCE_PX`（70px）；
 *   2. 横向位移 ≥ 纵向位移 × `HORIZONTAL_RATIO`（1.5）—— 防和页面上下滚动打架；
 *   3. 按下→抬起 < `MAX_DURATION_MS`（500ms）。
 *
 * 行为：向左滑（dx < 0）→ 下一格；向右滑 → 上一格；**到边界不循环**；
 * 只对 `NAV.byRole[user]` 这一组生效，其它角色一律不响应。
 * 跳转方式与底部条一致（`redirectTo`，不堆返回栈）。
 */

'use strict';

const CONFIG = require('./config');
const nav = require('./nav');
const session = require('./session-state');

const MIN_DISTANCE_PX = 70;
const MAX_DURATION_MS = 500;
const HORIZONTAL_RATIO = 1.5;

/** 每个页面一份状态（页面在第一次 touchstart 时懒创建） */
function createTracker() {
  return { startX: null, startY: null, startAt: 0 };
}

function readPoint(e, useChanged) {
  const list = (useChanged ? e && e.changedTouches : e && e.touches) || [];
  const t = list[0];
  if (!t) return null;
  const x = Number(t.clientX);
  const y = Number(t.clientY);
  if (!isFinite(x) || !isFinite(y)) return null;
  return { x: x, y: y };
}

function nowOf(e) {
  const t = Number(e && e.timeStamp);
  return isFinite(t) && t > 0 ? t : Date.now();
}

/** 按下：记起点（拿不到坐标就标记为"本次不跟踪"） */
function touchStart(tracker, e) {
  const p = readPoint(e, false);
  if (!p) {
    tracker.startX = null;
    return;
  }
  tracker.startX = p.x;
  tracker.startY = p.y;
  tracker.startAt = nowOf(e);
}

/**
 * 抬起：返回 `{ targetKey, url }`（该跳）或 `null`（不跳）。
 * 这里**不做跳转** —— 由调用方执行，方便用例断言"判了什么"，也避免模块偷偷改全局状态。
 */
function touchEnd(tracker, e, ownKey) {
  if (!tracker || tracker.startX === null) return null;
  const startX = tracker.startX;
  const startY = tracker.startY;
  const startAt = tracker.startAt;
  tracker.startX = null;

  const p = readPoint(e, true);
  if (!p) return null;

  // 只作用于客户端三格：其它角色（含认不出的角色值）不响应滑动
  const role = nav.roleOf(CONFIG.ROLE.USER);
  if (role !== CONFIG.ROLE.USER) return null;

  const dx = p.x - startX;
  const dy = p.y - startY;
  const elapsed = nowOf(e) - startAt;

  if (Math.abs(dx) < MIN_DISTANCE_PX) return null;
  if (Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO) return null;
  if (!(elapsed >= 0) || elapsed > MAX_DURATION_MS) return null;

  const keys = nav.availableKeys(role);
  const idx = keys.indexOf(ownKey);
  if (idx === -1) return null;

  const nextIdx = dx < 0 ? idx + 1 : idx - 1;
  if (nextIdx < 0 || nextIdx >= keys.length) return null; // 边界不循环

  const def = CONFIG.NAV.items[keys[nextIdx]];
  if (!def || !def.url) return null;
  return { targetKey: keys[nextIdx], url: def.url };
}

/** A02使用的跳转入口：与点底栏/顶栏返回共享页面 beforeLeave，旧管理手势不变。 */
async function navigate(page, target) {
  if (!target) return false;
  const ticket = session.capture();
  if (page && typeof page.beforeLeave === 'function' && !await page.beforeLeave()) return false;
  if (!session.isCurrent(ticket) || nav.roleOf() !== CONFIG.ROLE.USER
    || !nav.availableKeys(CONFIG.ROLE.USER).includes(target.targetKey)
    || CONFIG.NAV.items[target.targetKey].url !== target.url) return false;
  wx.redirectTo({ url: target.url, fail: function () { wx.showToast({ title: '打开失败', icon: 'none' }); } });
  return true;
}

module.exports = {
  MIN_DISTANCE_PX: MIN_DISTANCE_PX,
  MAX_DURATION_MS: MAX_DURATION_MS,
  HORIZONTAL_RATIO: HORIZONTAL_RATIO,
  createTracker: createTracker,
  touchStart: touchStart,
  touchEnd: touchEnd,
  navigate: navigate,
};
