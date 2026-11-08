'use strict';
// AF-A04: pure display tokens. No session, storage, SDK, timers or business state.
const DAY = require('./config').THEME.jade;
const NIGHT = Object.freeze(Object.assign({}, DAY, {
  brand: '#10221B', pressed: '#102A20', action: '#8EC8A8', page: '#10221B',
  surface: '#1B342A', celadon: '#29473A', text: '#EAF2EC', muted: '#B4C6BB',
  inverseMuted: '#B4C6BB', divider: '#425D4F', inputBorder: '#8CA597', gold: '#E2C189', goldInk: '#E2C189', goldBg: '#443B27',
  pending: '#F0C886', pendingBg: '#493A24', info: '#A6CDDF', infoBg: '#243F4A',
  expense: '#DBAF8A', debt: '#FFABA3', debtBg: '#4C2B2A', closed: '#BDCDC2', closedBg: '#31453A',
}));
function isNight(mode) { return mode === 'night' || mode === 'dark'; }
function getTokens(mode) { return isNight(mode) ? NIGHT : DAY; }
function pageClass(mode) { return isNight(mode) ? 'jade--night' : ''; }
function color(value, mode) {
  if (!isNight(mode)) return value;
  const key = Object.keys(DAY).find(k => typeof DAY[k] === 'string' && DAY[k].toLowerCase() === String(value).toLowerCase());
  return key ? NIGHT[key] : value;
}
function cssColor(value) { return /^#[a-f\d]{6}$/i.test(String(value)) ? 'var(--a04-auto-' + value.slice(1).toLowerCase() + ',' + value + ')' : value; }
function navigationColors(backgroundColor) {
  const rgb = /^#([a-f\d]{6})$/i.exec(String(backgroundColor));
  if (!rgb) return null;
  const n = parseInt(rgb[1], 16);
  const channels = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return { backgroundColor, frontColor: luminance > 0.179 ? '#000000' : '#ffffff' };
}
module.exports = { getTokens, pageClass, color, cssColor, navigationColors };
