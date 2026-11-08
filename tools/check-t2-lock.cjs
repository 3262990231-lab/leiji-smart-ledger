/**
 * 历史R3局部样式检查（X工具，只读）；不是R4全量视觉验收。
 *
 * 逻辑：对每条映射，**从 lock 里读目标值**（不手抄），再从我们的 wxss 里读实现值，逐属性比对。
 * 仅9组/29属性和结构检查；不解析真实级联/媒体，不测父布局、Canvas或点击。
 * 缺类/缺属性/值不等都算 FAIL。退出码0只表示这些历史检查通过。
 * 用户最新决定及R4逐项标准优先，不能为本脚本改回被用户否决的行为。
 *
 * 用法：node tools/check-t2-lock.cjs
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/ui-redesign/t2-visual-lock.json'), 'utf8'));

/** T2 选择器 → 目标声明（从 lock 里取） */
/** 把 var(--j-x) 换成 lock 里的令牌值（否则 18px 与 var(--j-space) 会被误判为不等） */
const TOKENS = lock.tokens || {};
const expandVars = function (v) {
  return String(v || '').replace(/var\((--[a-z-]+)\)/g, function (m, name) {
    return TOKENS[name] !== undefined ? TOKENS[name] : m;
  });
};

function t2(selector) {
  const hit = lock.rules.filter(function (r) { return r.selector === '#lc-jade-selected ' + selector; })[0];
  if (!hit) throw new Error('lock 里没有这个选择器: ' + selector);
  const out = {};
  Object.keys(hit.decls).forEach(function (k) { out[k] = expandVars(hit.decls[k]); });
  return out;
}

/** 读我们的 wxss：返回 selector → decls（够用的简易解析） */
function readCss(rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const out = {};
  Array.from(src.matchAll(/([^{}]+)\{([^}]*)\}/g)).forEach(function (m) {
    const sels = m[1].split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    const decls = {};
    m[2].split(';').forEach(function (part) {
      const i = part.indexOf(':');
      if (i < 0) return;
      decls[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    });
    sels.forEach(function (s) {
      out[s] = Object.assign(out[s] || {}, decls);
      // 本项目多写后代选择器（`.jade .jade-main-panel`），按最后一段也索引一次
      const tail = s.split(/\s+/).pop();
      if (tail && tail !== s) out[tail] = Object.assign(out[tail] || {}, decls);
    });
  });
  return out;
}

const norm = function (v) {
  return expandVars(String(v === undefined ? '' : v))
    .replace(/\s*,\s*/g, ',')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .replace(/^0px$/, '0')
    .replace(/\b0\./g, '.')
    // 颜色归一：#FFF / #FFFFFF / #ffff → #ffffff
    .replace(/#([0-9a-f]{3})\b/gi, function (m, h) { return '#' + h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; })
    .trim()
    .toLowerCase();
};

/**
 * 映射表：X 定的统一落点。
 *   t2Sel  = 目标选择器（值从 lock 读）
 *   file   = 我们的样式文件
 *   sel    = 我们的类
 *   props  = 要比对的属性
 */
const MAP = [
  { id: '三胶囊·容器', t2Sel: '.ja-kpis', file: 'styles/jade.wxss', sel: '.jade-kpi-row', props: ['display', 'grid-template-columns', 'gap'] },
  { id: '三胶囊·单颗', t2Sel: '.ja-kpi', file: 'styles/jade.wxss', sel: '.jade-kpi', props: ['padding', 'border-radius', 'background'] },
  { id: '三胶囊·标签', t2Sel: '.ja-kpi > span', file: 'styles/jade.wxss', sel: '.jade-kpi__label', props: ['font-size', 'color'] },
  { id: '三胶囊·数值', t2Sel: '.ja-kpi > strong', file: 'styles/jade.wxss', sel: '.jade-kpi__value', props: ['font-size', 'font-weight', 'margin-top'] },
  { id: '模式切换·轨', t2Sel: '.js-mode', file: 'styles/jade.wxss', sel: '.jade-mode', props: ['display', 'border-radius', 'padding', 'gap'] },
  { id: '模式切换·按钮', t2Sel: '.js-mode button', file: 'styles/jade.wxss', sel: '.jade-mode__item', props: ['min-height', 'border-radius', 'font-size', 'font-weight'] },
  { id: '小胶囊/筛选', t2Sel: '.ja-choice', file: 'styles/jade.wxss', sel: '.jade-choice', props: ['padding', 'min-height', 'border-radius', 'font-size'] },
  { id: '面板', t2Sel: '.ja-panel', file: 'styles/jade.wxss', sel: '.jade-main-panel', props: ['padding', 'border-radius', 'background'] },
  { id: '主按钮', t2Sel: '.ja-btn-primary', file: 'styles/jade.wxss', sel: '.jade-main-primary', props: ['min-height', 'font-size', 'border-radius'] },
];

let fail = 0;
console.log('历史R3局部检查（源 ' + lock.source.sha256.slice(0, 8) + '；提取 ' + lock.counts.rules + ' 条，实际仅9组/29属性及结构）\n');
console.log('范围提示：不代表PDF视觉或点击验收；R4及用户覆盖优先。\n');

MAP.forEach(function (m) {
  const want = t2(m.t2Sel);
  let css = {};
  try { css = readCss(m.file); } catch (e) { console.log('✗ ' + m.id + '  读不到 ' + m.file); fail += 1; return; }
  const got = css[m.sel];
  if (!got) {
    console.log('✗ ' + m.id + '  ' + m.file + ' 缺类 ' + m.sel + '（目标参照 ' + m.t2Sel + '）');
    fail += 1;
    return;
  }
  const bad = [];
  m.props.forEach(function (p) {
    const w = norm(want[p]);
    const g = norm(got[p]);
    if (w !== '' && w !== g) bad.push(p + '：目标「' + want[p] + '」≠ 实现「' + (got[p] || '未写') + '」');
  });
  if (bad.length) {
    console.log('✗ ' + m.id + '  ' + m.sel + ' → ' + m.t2Sel);
    bad.forEach(function (b) { console.log('    · ' + b); });
    fail += bad.length;
  } else {
    console.log('✓ ' + m.id + '  ' + m.sel + ' = ' + m.t2Sel);
  }
});

/** 结构一致性：三页必须用同一套胶囊类（用户点名的"三页一模一样"） */
console.log('\n跨页一致（wxml 必须用同一套类）');
const PAGES = [
  ['账单', 'pages/finance/summary/summary.wxml', ['jade-ledger-card', 'ledger-cards']],
  ['订单', 'pages/staff/requests/requests.wxml', ['jade-stat ', 'jade-stats ']],
  ['统计', 'pages/finance/ledger-stats/ledger-stats.wxml', ['jade-stats-summary__cell']],
];
PAGES.forEach(function (p) {
  const src = fs.readFileSync(path.join(ROOT, p[1]), 'utf8');
  const usesNew = src.indexOf('jade-kpi') >= 0;
  const oldHits = p[2].filter(function (c) { return src.indexOf(c) >= 0; });
  if (!usesNew || oldHits.length) {
    console.log('✗ ' + p[0] + '：' + (usesNew ? '' : '未用 jade-kpi；') + (oldHits.length ? '仍有旧类 ' + oldHits.join('/') : ''));
    fail += 1;
  } else {
    console.log('✓ ' + p[0] + '：统一用 jade-kpi');
  }
});

/** "删旧重写"硬指标：统计页不得再复用旧账面几何/旧色盘（这是"改个颜色糊弄"的机器证据） */
console.log('\n统计页去旧（不得复用旧账面实现）');
const statsJs = fs.readFileSync(path.join(ROOT, 'pages/finance/ledger-stats/ledger-stats.js'), 'utf8');
const legacy = [
  ["require('../../../utils/ledger')", '仍 require utils/ledger（旧 barLayout/pieLayout 几何）'],
  ['CONFIG.ledger', '仍读 CONFIG.ledger（旧图表色盘/几何常量）'],
  ['barLayout(', '仍调旧 barLayout()'],
  ['pieLayout(', '仍调旧 pieLayout()'],
  ['barMidRatio', '仍用旧镜像柱中线常量'],
];
legacy.forEach(function (pair) {
  if (statsJs.indexOf(pair[0]) >= 0) { console.log('✗ ' + pair[1]); fail += 1; }
  else console.log('✓ 未出现 ' + pair[0]);
});

/** 彻底清旧类：共享样式与客户详情页都不得再出现旧类名（含为 user-detail 留的兼容规则） */
console.log('\n旧类彻底清（含 user-detail 兼容规则）');
const jadeCss = fs.readFileSync(path.join(ROOT, 'styles/jade.wxss'), 'utf8');
['jade-stat__label', 'jade-stat__value', 'jade-ledger-card'].forEach(function (cls) {
  if (jadeCss.indexOf(cls) >= 0) { console.log('✗ styles/jade.wxss 仍含 ' + cls); fail += 1; }
  else console.log('✓ styles/jade.wxss 不含 ' + cls);
});
const detailWxml = fs.readFileSync(path.join(ROOT, 'pages/admin/user-detail/user-detail.wxml'), 'utf8');
if (detailWxml.indexOf('jade-stat__') >= 0) { console.log('✗ user-detail.wxml 仍用 jade-stat__*'); fail += 1; }
else console.log('✓ user-detail.wxml 不再用 jade-stat__*');

console.log('\n' + (fail ? 'FAIL=' + fail + '（历史规则差距；按当前R4标准判定，不机械照改）' : 'PASS：历史局部检查通过；不代表PDF视觉或点击验收'));
process.exit(fail ? 1 : 0);
