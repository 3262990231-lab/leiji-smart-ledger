/**
 * 自定义导航的**公共尺寸**（第 11 轮从 `pages/staff/requests/requests.js` 抽出来）。
 *
 * 为什么抽：全页顶部导航（`components/top-nav/`）与订单页的自定义导航都要这一套数，
 * 抽公共处之后只有**一份**算法，改一处全体生效（别复制第二份）。
 *
 * 取不到系统信息（模拟器 / 老基础库 / 测试替身）就给保守默认值，绝不抛异常。
 */

'use strict';

const CONFIG = require('./config');

function metrics() {
  let info = {};
  try {
    if (typeof wx !== 'undefined' && typeof wx.getWindowInfo === 'function') info = wx.getWindowInfo() || {};
    else if (typeof wx !== 'undefined' && typeof wx.getSystemInfoSync === 'function') info = wx.getSystemInfoSync() || {};
  } catch (err) {
    info = {};
  }

  let menu = null;
  try {
    if (typeof wx !== 'undefined' && typeof wx.getMenuButtonBoundingClientRect === 'function') {
      menu = wx.getMenuButtonBoundingClientRect();
    }
  } catch (err) {
    menu = null;
  }

  const statusBar = Number(info.statusBarHeight) || 20;
  let bar = 44;
  let rightPad = 12;
  if (menu && menu.height && menu.top) {
    // 导航条高度按胶囊上下留白对称算；右侧给胶囊让位（不贴上去）
    bar = (menu.top - statusBar) * 2 + menu.height;
    rightPad = Math.max(12, (Number(info.windowWidth) || menu.right + 12) - menu.left + 8);
  }
  return { statusBar: statusBar, bar: bar, rightPad: rightPad };
}

function styles(m) {
  const n = m || metrics();
  return {
    navStyle: 'padding-top:' + n.statusBar + 'px;background:' + CONFIG.THEME.primary + ';',
    navBarStyle: 'height:' + n.bar + 'px;',
    navSpacerStyle: 'height:' + (n.statusBar + n.bar) + 'px;',
    navActionStyle: 'padding-right:' + n.rightPad + 'px;',
  };
}

module.exports = {
  metrics: metrics,
  styles: styles,
};
