/**
 * 提取 T2 源HTML的原始CSS规则与页面清单；不解析媒体上下文或最终级联。
 *
 * 为什么要它：视觉验收基准一直只有一份 PDF/HTML，任务书里靠人抄几条关键值，
 * 结果每轮都"和 PDF 不一样"。这个脚本把标准原样冻结成 JSON（带源 SHA），
 * 任何任务书只要引用它，就必须逐条对齐；check-t2-lock.cjs 再按它机械核对实现。
 *
 * 用法：node tools/build-t2-lock.cjs
 * 输出：docs/ui-redesign/t2-visual-lock.json
 * 只读源文件；不改任何生产代码。
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = 'C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/jade-selected-preview.html';
const EXPECT_SHA = 'A831E5BA14B0CBCAC93958D7B27661387D1BE27D36F9A6E756C8968A5DD07EE1';
const OUT = path.join(ROOT, 'docs', 'ui-redesign', 't2-visual-lock.json');

const raw = fs.readFileSync(SOURCE);
const sha = crypto.createHash('sha256').update(raw).digest('hex').toUpperCase();
if (sha !== EXPECT_SHA) {
  console.error('源文件 SHA 不符：' + sha + '（期望 ' + EXPECT_SHA + '）——先确认基准是否需要换版，再改 EXPECT_SHA。');
  process.exit(2);
}
const html = raw.toString('utf8');

/** 1) 全部规则：selector → 声明表（保留原顺序与原文） */
const rules = Array.from(html.matchAll(/(#lc-jade-selected[^{]*)\{([^}]*)\}/g)).map(function (m) {
  const selector = m[1].trim();
  const declText = m[2].replace(/\s+/g, ' ').trim();
  const decls = {};
  declText.split(';').forEach(function (part) {
    const i = part.indexOf(':');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) decls[k] = v;
  });
  return { selector: selector, raw: declText, decls: decls };
});

/** 2) 页面清单（每个角色可见的主页与小页） */
const pageMapStart = html.indexOf('const pages=');
const pageMapEnd = html.indexOf('};', pageMapStart);
const pageBlock = html.slice(pageMapStart, pageMapEnd);
const pages = Array.from(pageBlock.matchAll(/(?:'([a-z-]+)'|([a-z-]+)):\{name:'([^']+)'(?:,icon:'([^']+)')?,style:(\d),allow:\[([^\]]*)\]([^}]*)\}/g))
  .map(function (m) {
    const extra = m[7] || '';
    return {
      key: m[1] || m[2],
      name: m[3],
      icon: m[4] || '',
      style: Number(m[5]),
      roles: m[6].split(',').map(function (s) { return s.replace(/['"]/g, '').trim(); }).filter(Boolean),
      small: /small:true/.test(extra),
    };
  });

/** 3) 色板/尺寸变量：定义在 `.ja-phone` 上（含媒体查询里的响应式覆盖，单独记） */
const tokens = {};
const tokenOverrides = [];
rules.forEach(function (r) {
  const keys = Object.keys(r.decls).filter(function (k) { return k.indexOf('--') === 0; });
  if (!keys.length) return;
  const isPhone = /\.ja-phone$/.test(r.selector);
  keys.forEach(function (k) {
    if (isPhone && tokens[k] === undefined) tokens[k] = r.decls[k];
    else tokenOverrides.push({ selector: r.selector, key: k, value: r.decls[k] });
  });
});

const lock = {
  lock: 'T2 源HTML原始规则快照（非运行时全量验收）',
  source: { path: SOURCE, bytes: raw.length, sha256: sha },
  generatedAt: new Date().toISOString(),
  usage: '历史原始规则辅助索引，不解析媒体上下文和最终级联；check-t2-lock.cjs仅9组29属性及结构检查。用户最新决定与visual-standard-r4.md优先；完整逐场景实值见t2-page-standard-index.md。源变化时重新提取并核SHA，不以本文件宣称实现通过。',
  counts: { rules: rules.length },
  tokens: tokens,
  tokenOverrides: tokenOverrides,
  pages: pages,
  rules: rules,
};

fs.writeFileSync(OUT, JSON.stringify(lock, null, 2) + '\n');
console.log(JSON.stringify({
  out: path.relative(ROOT, OUT).replace(/\\/g, '/'),
  bytes: fs.statSync(OUT).size,
  rules: rules.length,
  pages: pages.length,
  tokens: Object.keys(tokens).length,
  sourceSha: sha.slice(0, 12),
}, null, 2));
