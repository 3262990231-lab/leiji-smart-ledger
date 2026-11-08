/**
 * 适老字号刻度表（机械可核对）+ WXML 元素实际字号解析器。
 *
 * WHY: 第 2 轮的 P-50/51/52 只数 `.wxml` 里的类名 —— 类名在，断言就过，
 * 哪怕 `app.wxss` 把 `.fs-40` 改回 24rpx。C 第 1 轮报的恰恰是"实际生效的字号偏小"。
 * 所以这份表**不是手写的**：每次都由 `parseRules()` 从 `app.wxss` 现解析，
 * `app.wxss` 一改，解析结果立刻跟着变 —— 测试才会真的变红。
 *
 * 支持的写法（本项目的 .wxss 只用这两种，见 app.wxss）：
 *   元素选择器 `page` / 单类选择器 `.fs-40`。
 * 出现复合/后代选择器时**不静默跳过**：`audit()` 会把它们列出来（见 problems）。
 *
 * ⚠️ 已知边界（宁可写清楚，不假装全覆盖）：
 *   1. **`{{…}}` 绑定值不算**：`class="tag {{… ? 'tag--off' : ''}}"` 只取字面类名；
 *      `style="{{…}}"` 这种内联样式（如 bottom-nav 的 labelSize）也**不参与解析**。
 *   2. **组件 WXML 不在体检范围**：`components/**` 的文字尺寸由配置（`utils/config.js`）管，
 *      这里只扫 `pages/**`。
 *   3. 不支持 `@media`/`@supports`：出现时 audit 明确拒绝，不能静默漏算。
 *   4. **页级 `.wxss` 的字号不参与"元素实际字号"**（表只来自 `app.wxss`）——
 *      但 `audit()` 会**把页级 font-size/font-weight 声明报出来**（`warnings`），不许静默漏算。
 *   5. JADE-01增加px、递归import、类后代/多类选择器与优先级；其余字体选择器仍报problems。
 *      size保留375px宽度的rpx参考值，rawSize/unit/sizePx保留真正px口径。
 *
 * 口径出处：docs/72 B8 —— 正文 ≥ 32rpx；关键数字 ≥ 40rpx 且加粗。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const APP_WXSS = path.join(ROOT, 'app.wxss');

/** 口径（docs/72 B8） */
const FLOOR = {
  body: 32,      // 正文下限
  keyNumber: 40, // 关键数字（金额/油量）下限，且要加粗
  tap: 36,       // 可点操作字下限（与订单页的 tag--xl 一致）
  button: 36,    // 按钮下限（btn--md）
};

/**
 * 刻度类必须等于这些值（`app.wxss` 里改名/改值都会被 audit 抓出来）。
 * 基准档（.muted / .tag / .btn / .card__title）不钉死值 —— 它们只是"被覆盖的旧档"，
 * 将来整体调大也是好事；钉死的只有"刻度类本身"。
 */
const SCALE_REQUIRED = {
  'fs-32': 32,
  'fs-36': 36,
  'fs-40': 40,
  'fs-44': 44,
  'fs-56': 56,
  'fw-600': null,
  'fw-700': null,
  'btn--md': 36,
  'btn--lg': 40,
  'btn--xl': 44,
  'tag--lg': 32,
  'tag--xl': 36,
  'field__label--lg': 32,
  'debt--total': 56,
};

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

/** 去注释但保留行号（把注释里的非换行字符换成空格） */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, function (block) {
    return block.replace(/[^\n]/g, ' ');
  });
}

/**
 * 解析 CSS 文本 → 按**文件顺序**排列的规则数组：
 *   { selector, size, weight, line, source }
 * size认rpx/px；weight认数值/bold。import按出现顺序展开且保留文件行号。
 */
function parseRules(cssText, sourceName) {
  const name = sourceName || 'app.wxss';
  const css = stripComments(cssText);
  const rules = [];
  rules.problems = [];
  const chain = arguments[2] || [];
  if (chain.includes(name)) { rules.problems.push('循环 import: ' + name); return rules; }
  if (/@media|@supports/.test(css)) rules.problems.push('未支持的条件样式: ' + name);
  const re = /@import\s+["']([^"']+)["']\s*;|([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    if (m[1]) {
      const imported = path.resolve(ROOT, path.dirname(name), m[1]);
      const rel = path.relative(ROOT, imported).split(path.sep).join('/');
      if (rel.startsWith('../') || !fs.existsSync(imported)) {
        rules.problems.push('缺失/越界 import: ' + m[1] + ' @' + name);
        continue;
      }
      const child = parseRules(readText(imported), rel, chain.concat(name));
      rules.push(...child);
      rules.problems.push(...child.problems);
      continue;
    }
    // 行号取"选择器文字"所在行：正则会把上一条规则 `}` 之后的换行也算进 m[1]
    const selectorText = m[2];
    const leading = selectorText.length - selectorText.replace(/^\s+/, '').length;
    const line = css.slice(0, m.index + leading).split('\n').length;
    const body = m[3];
    const sizeMatch = /font-size\s*:\s*([0-9.]+)(rpx|px)\s*(?:;|$)/.exec(body);
    const weightMatch = /font-weight\s*:\s*(\d+|bold)\s*(?:;|$)/.exec(body);
    if (/font-size\s*:/.test(body) && !sizeMatch) rules.problems.push('未支持的字号 @' + name + ':' + line);
    if (/font-weight\s*:/.test(body) && !weightMatch) rules.problems.push('未支持的字重 @' + name + ':' + line);
    selectorText.split(',').forEach(function (raw) {
      const selector = raw.trim();
      if (!selector) return;
      rules.push({
        selector: selector,
        // size保留375px参考宽度下的rpx值，使旧字号负例不变；px另保留原单位。
        size: sizeMatch ? Number(sizeMatch[1]) * (sizeMatch[2] === 'px' ? 2 : 1) : null,
        rawSize: sizeMatch ? Number(sizeMatch[1]) : null,
        unit: sizeMatch ? sizeMatch[2] : null,
        weight: weightMatch ? (weightMatch[1] === 'bold' ? 700 : Number(weightMatch[1])) : null,
        line: line,
        source: name + ':' + line,
      });
    });
  }
  return rules;
}

/** 元素/类/多类/后代选择器匹配；祖先由WXML栈传入。 */
function selectorMatches(selector, tag, classes, ancestors) {
  if (!isSupportedSelector(selector)) return false;
  const parts = selector.split(/\s+/);
  function match(part, node) {
    const element = /^[a-z][a-z0-9-]*/.exec(part);
    if (element && element[0] !== node.tag) return false;
    const names = part.match(/\.[A-Za-z0-9_-]+/g) || [];
    return names.every(function (name) { return (node.classes || []).includes(name.slice(1)); });
  }
  if (!match(parts.pop(), { tag: tag, classes: classes })) return false;
  const parents = ancestors || [];
  let index = parents.length - 1;
  while (parts.length) {
    const part = parts.pop();
    while (index >= 0 && !match(part, parents[index])) index--;
    if (index < 0) return false;
    index--;
  }
  return true;
}

function isSupportedSelector(selector) {
  return selector.split(/\s+/).every(function (part) {
    return /^(?:[a-z][a-z0-9-]*)?(?:\.[A-Za-z0-9_-]+)+$/.test(part) || /^[a-z][a-z0-9-]*$/.test(part);
  });
}

function specificity(selector) {
  return (selector.match(/\./g) || []).length * 100 + selector.split(/\s+/).filter(p => /^[a-z]/.test(p)).length;
}

/**
 * 扫 pages 目录下所有 `.wxss`：列出每一条带 font-size / font-weight 的声明。
 *
 * 这些声明**不参与**"元素实际字号"的解析（表只来自 `app.wxss`）——所以必须报出来：
 * 将来谁在页面级 `.wxss` 里加字号，测试要**吵**，不能静默漏算（R3-C-03）。
 */
function scanPageFontRules() {
  const out = [];
  const walk = function (dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        return;
      }
      if (!/\.wxss$/.test(entry.name)) return;
      const rel = path.relative(ROOT, full).split(path.sep).join('/');
      parseRules(readText(full), rel).forEach(function (rule) {
        if (rule.size === null && rule.weight === null) return;
        out.push({
          rel: rel,
          line: rule.line,
          selector: rule.selector,
          size: rule.size,
          weight: rule.weight,
          message:
            rel + ':' + rule.line + ' 页级字号 ' + rule.selector +
            '（' + (rule.size !== null ? rule.size + 'rpx' : 'font-weight ' + rule.weight) + '）' +
            ' —— 解析器的表只来自 app.wxss，页面级字号会被漏算',
        });
      });
    });
  };
  const pagesDir = path.join(ROOT, 'pages');
  if (fs.existsSync(pagesDir)) walk(pagesDir);
  return out;
}

/**
 * 用一段 CSS 文本造一个解析器（测试传 app.wxss 的原文；负向对照传被篡改的文本）。
 */
function createResolver(cssText, sourceName) {
  const rules = parseRules(cssText, sourceName);

  /** 父级继承 + CSS选择器优先级 + 同优先级后出现者优先。 */
  function effective(tag, classes, inherited, ancestors, width) {
    const parent = inherited || { size: null, weight: 400, sizeSrc: null, weightSrc: null };
    let size = parent.size;
    let weight = parent.weight;
    let sizeSrc = parent.sizeSrc;
    let weightSrc = parent.weightSrc;
    let unit = parent.unit || null;
    let rawSize = parent.rawSize === undefined ? null : parent.rawSize;
    let sizePriority = -1;
    let weightPriority = -1;
    rules.forEach(function (r) {
      if (!selectorMatches(r.selector, tag, classes, ancestors)) return;
      const priority = specificity(r.selector);
      if (r.size !== null && priority >= sizePriority) {
        size = r.size; sizeSrc = r.source; unit = r.unit; rawSize = r.rawSize; sizePriority = priority;
      }
      if (r.weight !== null && priority >= weightPriority) { weight = r.weight; weightSrc = r.source; weightPriority = priority; }
    });
    return { size: size, rawSize: rawSize, unit: unit,
      sizePx: unit === 'px' ? rawSize : size === null ? null : size * (Number(width) || 375) / 750,
      weight: weight, sizeSrc: sizeSrc, weightSrc: weightSrc };
  }

  /** 根节点 page（app.wxss 里的 `page { font-size: 28rpx }` 会命中它） */
  function rootContext() {
    return effective('page', [], { size: null, weight: 400, sizeSrc: null, weightSrc: null });
  }

  /**
   * 极简 WXML 扫描：按文档顺序返回元素记录
   *   { tag, classes, attrs, line, text, size, weight, sizeSrc, weightSrc }
   * - `text` 只收**直接子文本**（忽略纯空白），用来定位"这一行字是哪个元素渲染的"
   * - `attrs` 是开标签原文，测试可用来按 `bindtap="onCancel"` 这类属性定位
   * - 不支持真正的 WXML 语义（wx:if / 模板 / 自定义组件内部），够本项目用
   */
  function scanWxml(src, options) {
    const cleaned = src.replace(/<!--[\s\S]*?-->/g, function (block) {
      return block.replace(/[^\n]/g, ' ');
    });
    const elements = [];
    const stack = [Object.assign({ tag: 'page', classes: [], attrs: '', text: '', depth: -1 }, rootContext())];
    const tokenRe = /<\/?[a-zA-Z][^>]*>|[^<]+/g;
    let m;
    while ((m = tokenRe.exec(cleaned)) !== null) {
      const token = m[0];
      const line = cleaned.slice(0, m.index).split('\n').length;
      if (token.charAt(0) !== '<') {
        const text = token.trim();
        if (text) stack[stack.length - 1].text += text;
        continue;
      }
      const closing = /^<\//.test(token);
      const match = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(token);
      if (closing) {
        if (stack.length > 1) stack.pop();
        continue;
      }
      if (!match) continue;
      const tag = match[1];
      const classMatch = /class="([^"]*)"/.exec(token);
      const classes = classMatch
        ? classMatch[1].split(/\s+/).filter(function (c) { return c && c.indexOf('{{') === -1; })
        : [];
      // 动态内联字号（style="…font-size:{{…}}…"，如右下角 FAB 的加号）：
      // 解析器看不到它的真实大小 → 标记出来，由用例按"已知动态"跳过并在 note 里点名（不静默）。
      const styleMatch = /style="([^"]*)"/.exec(token);
      const dynamicFont = !!(
        styleMatch && /font-size\s*:/.test(styleMatch[1]) && styleMatch[1].indexOf('{{') !== -1
      );
      const computed = effective(tag, classes, stack[stack.length - 1], stack, options && options.width);
      const record = {
        tag: tag,
        classes: classes,
        attrs: token,
        dynamicFont: dynamicFont,
        line: line,
        text: '',
        size: computed.size,
        rawSize: computed.rawSize,
        unit: computed.unit,
        sizePx: computed.sizePx,
        weight: computed.weight,
        sizeSrc: computed.sizeSrc,
        weightSrc: computed.weightSrc,
        depth: stack.length,
        ancestorClasses: stack.map(parent => parent.classes || []),
      };
      elements.push(record);
      if (!/\/>$/.test(token)) stack.push(record);
    }
    return elements;
  }

  /**
   * 类名 ↔ app.wxss 对账：
   *   1) 刻度类必须存在，且字号等于 SCALE_REQUIRED 里的期望值
   *   2) 字体声明/选择器/import必须是支持形态（不能默默漏算）
   *   3) 文件最后一条 font-size 规则必须落在刻度段里（app.wxss 注释写明的约定）
   */
  function audit() {
    const problems = (rules.problems || []).slice();
    Object.keys(SCALE_REQUIRED).forEach(function (cls) {
      const rule = rules.filter(function (r) { return r.selector === '.' + cls; }).pop();
      if (!rule) {
        problems.push('缺少刻度类 .' + cls);
        return;
      }
      // 字重类（fw-*）只要求存在，不要求写 font-size
      if (SCALE_REQUIRED[cls] === null) {
        if (rule.weight === null) problems.push('.' + cls + ' 没有写 font-weight（@' + rule.source + '）');
        return;
      }
      if (rule.size === null) {
        problems.push('.' + cls + ' 没写 font-size（@' + rule.source + '）');
        return;
      }
      if (rule.size !== SCALE_REQUIRED[cls] || rule.unit !== 'rpx') {
        problems.push('.' + cls + ' 期望 ' + SCALE_REQUIRED[cls] + 'rpx，实际 ' + rule.size + 'rpx @' + rule.source);
      }
    });

    rules.forEach(function (r) {
      if ((r.size !== null || r.weight !== null) && !isSupportedSelector(r.selector)) {
        problems.push('解析器不认识的选择器（可能漏算）：' + r.selector + ' @' + r.source);
      }
    });

    const sized = rules.filter(function (r) { return r.size !== null; });
    const last = sized[sized.length - 1];
    if (last && !/^\.(fs-\d+|btn--|tag--|field__label--lg|debt--total)/.test(last.selector)) {
      problems.push('最后一条 font-size 规则不在"适老字号刻度"段：' + last.selector + ' @' + last.source);
    }

    // R3-C-03：页级 .wxss 的字号不参与解析 → 报出来（warnings，不算 app.wxss 损坏）。
    // "报出来"是硬要求：将来谁在页面级加字号，测试要在 note 里看得见，不能静默漏算。
    const pageFontRules = scanPageFontRules();

    return {
      ok: problems.length === 0,
      problems: problems,
      warnings: pageFontRules.map(function (r) { return r.message; }),
      pageFontRules: pageFontRules,
      ruleCount: rules.length,
    };
  }

  return {
    rules: rules,
    effective: effective,
    rootContext: rootContext,
    scanWxml: scanWxml,
    audit: audit,
  };
}

/** 默认解析器：直接读仓库里的 app.wxss */
function appResolver() {
  return createResolver(readText(APP_WXSS));
}

/** P3只按三种新主面与明确语义分类；弹层/旧管理页仍使用原刻度审计。 */
function jadeSemanticFloor(node, kind) {
  const parents = (node.ancestorClasses || []).flat();
  if (!parents.includes('jade') || !parents.some(c => ['jade--layer', 'jade--order', 'jade--focus'].includes(c))) return null;
  const classes = node.classes || [];
  const main = parents.some(c => ['jade-main-work', 'jade-main-hero', 'jade-order-main', 'jade-focus-hero'].includes(c));
  if (!main) return null;
  if (kind === 'tap' || kind === 'button' || node.tag === 'button') {
    const secondaryFold = node.tag === 'button' && parents.includes('jade--focus')
      && classes.includes('jade-focus-summary') && /bindtap="(?:onToggleHistory|onToggleProfile)"/.test(node.attrs);
    const secondaryTool = classes.includes('jade-order-tool') && /bindtap="(?:onRefresh|onLoadMore|loadLatest)"/.test(node.attrs);
    return secondaryFold || secondaryTool ? 15 : 18;
  }
  if (['input', 'textarea', 'button'].includes(node.tag)) return classes.includes('jade-main-quantity-input') ? 48 : 18;
  if (classes.includes('jade-main-note') || classes.includes('jade-progress-state')) return 14;
  if (classes.includes('jade-latest-date') && parents.includes('jade-main-note')) return 14;
  if (classes.includes('jade-main-caption')) return 15;
  return 18;
}

module.exports = {
  ROOT: ROOT,
  APP_WXSS: APP_WXSS,
  FLOOR: FLOOR,
  SCALE_REQUIRED: SCALE_REQUIRED,
  parseRules: parseRules,
  selectorMatches: selectorMatches,
  scanPageFontRules: scanPageFontRules,
  createResolver: createResolver,
  appResolver: appResolver,
  jadeSemanticFloor: jadeSemanticFloor,
};

/**
 * 一条命令比对：`node tools/local-test/scale-map.js`
 * 打印"刻度类 → 字号/字重 + app.wxss 行号出处"，最后跑 audit()（有问题退出码 1）。
 */
if (require.main === module) {
  const resolver = appResolver();
  resolver.rules
    .filter(function (r) { return r.size !== null || r.weight !== null; })
    .forEach(function (r) {
      console.log(
        String(r.source).padEnd(16) + String(r.selector).padEnd(20) +
        'size=' + String(r.size) + '  weight=' + String(r.weight)
      );
    });
  const audit = resolver.audit();
  console.log('---');
  console.log('audit.ok=' + audit.ok + '  rules=' + audit.ruleCount);
  audit.problems.forEach(function (p) { console.log('PROBLEM: ' + p); });
  audit.warnings.forEach(function (w) { console.log('WARN: ' + w); });
  process.exitCode = audit.ok ? 0 : 1;
}
