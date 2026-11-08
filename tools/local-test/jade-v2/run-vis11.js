/* X02: local source/asset evidence only. Never calls WeChat, cloud or messaging APIs.
 * Usage: node tools/local-test/jade-v2/run-vis11.js [evidence-directory]
 * PASS here does not close VIS-11(c), visual rendering, accessibility or C review.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const vm = require('vm');
const { createRequire } = require('module');
const root = path.resolve(__dirname, '../../..');
const out = path.resolve(process.argv[2] || path.join(root, 'output/jade-v2-delivery/X02'));
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const strip = s => s.replace(/<!--[\s\S]*?-->/g, '');
const tests = [];
const sources = new Set(['app.json', 'utils/config.js', 'utils/nav.js']);
const CONFIG = require(path.join(root, 'utils/config'));
const nav = require(path.join(root, 'utils/nav'));
const routes = JSON.parse(read('app.json')).pages;
function check(id, ok, evidence) {
  tests.push({ id, layer: 'L', status: ok ? 'PASS' : 'FAIL', evidence });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${JSON.stringify(evidence)}`);
}
function fingerprint(p) {
  const b = fs.readFileSync(path.join(root, p));
  return { path: p, bytes: b.length, sha256: hash(b) };
}
function walk(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
}
function lineAt(s, index) { return s.slice(0, index).split('\n').length; }
function source(p) { sources.add(p); return read(p); }
// Decode the actual RGBA pixels, so differently compressed identical PNGs cannot
// satisfy the active/inactive distinction check. Unsupported formats fail closed.
function pixels(p) {
  const b = fs.readFileSync(path.join(root, p));
  if (b.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || b[24] !== 8 || b[25] !== 6 || b[28] !== 0)
    throw new Error(`Unsupported PNG: ${p}`);
  const width = b.readUInt32BE(16), height = b.readUInt32BE(20), chunks = [];
  for (let at = 8; at < b.length;) {
    const n = b.readUInt32BE(at), type = b.toString('ascii', at + 4, at + 8);
    if (type === 'IDAT') chunks.push(b.subarray(at + 8, at + 8 + n));
    at += n + 12;
  }
  const raw = zlib.inflateSync(Buffer.concat(chunks)), stride = width * 4;
  if (raw.length !== height * (stride + 1)) throw new Error(`Invalid pixel length: ${p}`);
  const decoded = Buffer.alloc(width * height * 4);
  function paeth(a, c, d) {
    const n = a + c - d, x = Math.abs(n - a), y = Math.abs(n - c), z = Math.abs(n - d);
    return x <= y && x <= z ? a : y <= z ? c : d;
  }
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (filter > 4) throw new Error('Invalid PNG filter');
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x, left = x >= 4 ? decoded[i - 4] : 0;
      const up = y ? decoded[i - stride] : 0, diagonal = y && x >= 4 ? decoded[i - stride - 4] : 0;
      const delta = [0, left, up, Math.floor((left + up) / 2), paeth(left, up, diagonal)][filter];
      decoded[i] = (raw[y * (stride + 1) + x + 1] + delta) & 255;
    }
  }
  let visiblePixels = 0;
  for (let i = 0; i < decoded.length; i += 4) {
    if (decoded[i + 3]) visiblePixels++;
    else decoded.fill(0, i, i + 3); // ignore invisible RGB differences
  }
  return { width, height, visiblePixels, pixelSha256: hash(decoded) };
}
// Run actual Page/Component methods in an isolated VM with synthetic local data.
// Lifecycles are not started. All cloud calls are intercepted before transport.
function load(p, respond = async () => ({})) {
  let definition;
  const calls = [];
  const fakeApp = { globalData: { auth: { contextToken: 'LOCAL_FIXTURE_ONLY' } } };
  const localRequire = createRequire(path.join(root, p));
  const session = { capture: () => ({}), alive: () => true, themeOf: () => '',
    authState: () => ({ contextToken: 'LOCAL_FIXTURE_ONLY' }),
    read: () => null, write: () => {}, subscribe: () => () => {} };
  const sandbox = {
    require: id => id.endsWith('/cloud') ? { call: async (name, payload) => {
      calls.push({ name, action: payload.action }); return respond(name, payload);
    } } : id.endsWith('/session-state') ? session : localRequire(id),
    Page: d => { definition = d; }, Component: d => { definition = d; },
    getApp: () => fakeApp, getCurrentPages: () => [{}, {}],
    wx: { nextTick: fn => fn(), redirectTo: () => {}, navigateBack: () => {} },
    console, setTimeout, clearTimeout,
  };
  vm.runInNewContext(source(p), sandbox, { filename: p, timeout: 2000 });
  const data = JSON.parse(JSON.stringify(definition.data || {}));
  Object.entries(definition.properties || {}).forEach(([k, v]) => { data[k] = v.value; });
  const instance = Object.assign({}, definition, definition.methods || {}, { data,
    setData(patch) { Object.assign(this.data, patch); } });
  return { instance, calls };
}
function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
    .map(m => [m[1], m[2] === undefined ? m[3] : m[2]]));
}
// This narrow conditional evaluator is NOT a WeChat renderer. Only QR template
// visibility/copy is checked; unsupported loops and mismatched nodes fail closed.
function visible(template, data) {
  const tree = { tag: 'root', children: [] }, stack = [tree];
  const tokens = strip(template).match(/<\/?[\w-]+(?:[^"'<>]|"[^"]*"|'[^']*')*\/?>|[^<]+/g) || [];
  for (const token of tokens) {
    if (token.startsWith('</')) {
      const name = token.match(/^<\/([\w-]+)/)[1];
      if (stack.length < 2 || stack.pop().tag !== name) throw new Error(`Unbalanced ${name}`);
    } else if (token.startsWith('<')) {
      const node = { tag: token.match(/^<([\w-]+)/)[1], attrs: attrs(token), children: [],
        otherwise: /\bwx:else(?:\s|\/?>)/.test(token) };
      if (node.attrs['wx:for']) throw new Error('QR evaluator does not support loops');
      stack[stack.length - 1].children.push(node);
      if (!token.endsWith('/>')) stack.push(node);
    } else stack[stack.length - 1].children.push({ text: token });
  }
  if (stack.length !== 1) throw new Error('Unclosed QR template');
  const evaluate = expression => vm.runInNewContext(expression, Object.assign({}, data), { timeout: 100 });
  const interpolate = value => String(value || '').replace(/{{([\s\S]*?)}}/g, (_, expr) => {
    const v = evaluate(expr); return v == null ? '' : String(v);
  });
  const truth = value => !!evaluate(value.replace(/^{{|}}$/g, ''));
  const result = { text: '', images: [] };
  function visit(children) {
    let chain = null;
    for (const n of children) {
      if (n.text !== undefined) { result.text += interpolate(n.text); continue; }
      const a = n.attrs; let show = true;
      if (a['wx:if'] !== undefined) { show = truth(a['wx:if']); chain = show; }
      else if (a['wx:elif'] !== undefined) { show = !chain && truth(a['wx:elif']); chain = chain || show; }
      else if (n.otherwise) { show = !chain; chain = null; }
      else chain = null;
      if (!show) continue;
      if (n.tag === 'image' || n.tag === 'cover-image') result.images.push(interpolate(a.src));
      visit(n.children);
    }
  }
  visit(tree.children);
  result.text = result.text.replace(/\s+/g, ' ').trim();
  return result;
}
function qrGuard(rendered, placeholders) {
  const sample = rendered.images.some(p => placeholders.includes(p) || /sample|placeholder|示意|占位/i.test(p));
  const claim = /可扫|扫码可用|可扫码|扫码注册|给客户扫码/.test(rendered.text);
  if (sample) return /示意|占位/.test(rendered.text) && /不可扫|不能扫|无法扫/.test(rendered.text)
    && !/扫码可用|(?<!不)可扫码|扫码注册|给客户扫码/.test(rendered.text);
  return !(!rendered.images.length && /扫码可用|(?<!不)可扫码/.test(rendered.text)) || !claim;
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const assets = walk('images').filter(p => /\.png$/i.test(p)).map(p => Object.assign(fingerprint(p), pixels(p)));
  const assetMap = new Map(assets.map(a => ['/' + a.path, a]));
  const bottom = load('components/bottom-nav/bottom-nav.js').instance;
  bottom.data.jade = true;
  const expected = { user: ['加油', '进度', '了解我们', '我的'], staff: ['订单', '记录'], sales: ['客户', '记录'],
    finance: ['账面', '订单', '统计', '客户'], admin: ['账单', '订单', '统计', '客户'] };
  const navigation = [];
  for (const role of Object.keys(expected)) {
    const keys = nav.availableKeys(role), states = [];
    for (const active of keys) states.push({ active, items: bottom.buildItems(role, active) });
    const first = states[0] && states[0].items || [];
    check(`VIS-11-a.navigation.${role}`, JSON.stringify(first.map(i => i.label)) === JSON.stringify(expected[role])
      && states.every(s => s.items.filter(i => i.selected).length === 1 && s.items.find(i => i.selected).key === s.active),
    { labels: first.map(i => i.label), states: states.length });
    navigation.push({ role, states });
  }
  const pairs = [...new Map(navigation.flatMap(n => n.states[0].items).map(i => [i.icon, i])).values()];
  for (const p of pairs) {
    const a = assetMap.get(p.icon), b = assetMap.get(p.iconActive);
    check(`VIS-11-a.pixels.${p.key}`, !!a && !!b && a.visiblePixels > 0 && b.visiblePixels > 0
      && a.pixelSha256 !== b.pixelSha256, { inactive: p.icon, active: p.iconActive });
  }
  const bottomXml = strip(source('components/bottom-nav/bottom-nav.wxml'));
  check('VIS-11-a.navigation.labels-markers',
    (bottomXml.match(/aria-label="{{item.label/g) || []).length === 2
    && (bottomXml.match(/wx:if="{{jade && item.selected}}"/g) || []).length === 2
    && (bottomXml.match(/{{item.selected \? item.iconActive : item.icon}}/g) || []).length === 2,
    { branches: ['view', 'cover-view'], evidence: 'label + current-page aria label + marker + selected image' });
  const top = load('components/top-nav/top-nav.js').instance, backStates = [];
  for (const state of [{ jade: false, tone: 'light' }, { jade: true, tone: 'light' }, { jade: true, tone: 'jade' }]) {
    Object.assign(top.data, state); top.refreshStyles();
    backStates.push({ ...state, path: top.data.icons.back });
  }
  const topXml = strip(source('components/top-nav/top-nav.wxml'));
  check('VIS-11-a.back', backStates.every(s => assetMap.has(s.path)) && /aria-label="返回"/.test(topXml), backStates);

  // Inventory every registered route and only components actually invoked by its
  // WXML. Conditional branches are potential references, not measured visibility.
  const unresolved = [], templates = new Map();
  function inspect(base, seen = new Set()) {
    if (seen.has(base)) return [];
    seen.add(base);
    const p = base + '.wxml', original = source(p), xml = strip(original), js = base + '.js';
    const code = fs.existsSync(path.join(root, js)) ? source(js) : '';
    const references = [];
    for (const m of xml.matchAll(/<(?:image|cover-image)\b(?:[^"'<>]|"[^"]*"|'[^']*')*\/?>/g)) {
      const a = attrs(m[0]), expr = a.src || '', row = { template: p,
        line: lineAt(original, original.indexOf(m[0])), expression: expr, label: a['aria-label'] || null,
        decorative: /true/.test(a['aria-hidden'] || ''), paths: [], kind: 'asset',
        context: xml.slice(Math.max(0, m.index - 200), m.index + m[0].length + 200) };
      if (expr.startsWith('/images/')) row.paths = [expr];
      else if (base.endsWith('bottom-nav')) row.paths = [...new Set(pairs.flatMap(i => [i.icon, i.iconActive]))];
      else if (expr === '{{icons.back}}') row.paths = backStates.map(s => s.path);
      else if (expr === '{{view.icon}}') row.paths = [...new Set([...code.matchAll(/['"](\/images\/[^'"]+\.png)['"]/g)].map(m => m[1]))];
      else if (/^{{icons\.(\w+)}}$/.test(expr) && CONFIG.ICON[expr.match(/^{{icons\.(\w+)}}$/)[1]])
        row.paths = [CONFIG.ICON[expr.match(/^{{icons\.(\w+)}}$/)[1]]];
      else if (['{{icons.chevron}}', '{{chevronIcon}}', '{{searchIcon}}'].includes(expr))
        row.paths = [...new Set([...code.matchAll(/['"](\/images\/[^'"]+\.png)['"]/g)].map(m => m[1]))]
          .filter(p => p.includes(expr === '{{searchIcon}}' ? 'search' : 'chevron-right'));
      else if (expr === '{{agentCodeImage}}') row.kind = 'runtime-official-qr';
      // X01 migration (2026-10-15): V2.1 A01 adds the sales-exclusive referral QR (patch-spec §104).
      // Controlled runtime code image, same class as the agent QR; aria-label must declare a QR code.
      else if (expr === '{{referralImage}}' && /二维码/.test(a['aria-label'] || '')) row.kind = 'runtime-official-qr';
      else if (['{{item.fileId}}', '{{item}}'].includes(expr) && a['aria-label'] === '纸券照片') row.kind = 'runtime-paper-photo';
      else row.kind = 'unresolved';
      if (row.kind === 'asset' && (!row.paths.length || row.paths.some(p => !assetMap.has(p)))) row.kind = 'unresolved';
      if (row.kind === 'unresolved') unresolved.push(row);
      references.push(row);
    }
    templates.set(p, references);
    const json = base + '.json'; sources.add(json);
    const components = JSON.parse(read(json)).usingComponents || {};
    for (const [name, target] of Object.entries(components)) {
      if (!new RegExp('<' + name + '(?:\\s|/?>)').test(xml)) continue;
      const next = target.startsWith('/') ? target.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(base), target));
      references.push(...inspect(next, seen));
    }
    return references;
  }
  const pages = routes.map(route => ({ route, references: inspect(route) }));
  const used = new Set(pages.flatMap(p => p.references.flatMap(r => r.paths)));
  assets.forEach(a => { a.referencedBy = pages.filter(p => p.references.some(r => r.paths.includes('/' + a.path))).map(p => p.route); });
  check('VIS-11-a.inventory', unresolved.length === 0, { routes: pages.length, templates: templates.size,
    imageFiles: assets.length, potentialReferencedAssets: used.size, unresolved: unresolved.length });
  // A pin is currently a font glyph, not pin.png. Preserve this distinction.
  const record = load('pages/staff/record/record.js', async () => ({ items: [
    { title: 'LOCAL_PINNED', isPinned: true }, { title: 'LOCAL_NORMAL', isPinned: false }], total: 2 })).instance;
  await record.loadPage(null, true);
  const pinXml = strip(source('pages/staff/note-edit/note-edit.wxml'));
  const recordXml = strip(source('pages/staff/record/record.wxml'));
  const pin = { kind: 'system-font-glyph-and-text-switch', codepoint: 'U+1F4CC', assetPath: null,
    listTemplate: 'pages/staff/record/record.wxml', editorTemplate: 'pages/staff/note-edit/note-edit.wxml',
    states: record.data.items.map(i => ({ pinned: i.isPinned, marker: i.pinnedMark })),
    editorLabels: ['置顶到列表最前', '已置顶', '未置顶'],
    limitation: '列表仅图钉字形，无置顶文字；跨平台字形及读屏语义未验证，不豁免视觉要求。' };
  check('VIS-11-a.pin-state', record.data.items[0].pinnedMark === '\uD83D\uDCCC '
    && record.data.items[1].pinnedMark === '' && recordXml.includes('{{item.pinnedMark}}{{item.titleText}}')
    && pinXml.includes('role="switch"') && pinXml.includes('aria-checked="{{pinned}}"')
    && pin.editorLabels.every(s => pinXml.includes(s)), pin);
  const exportXml = strip(source('pages/finance/export/export.wxml'));
  const booksXml = strip(source('pages/finance/books/books.wxml'));
  const exportControl = { kind: 'text-action', assetPath: null, labels: ['导出账本', '生成导出文件', '下载文件'],
    decorativePickerAsset: '/images/jade/default/chevron-right.png' };
  check('VIS-11-a.export-labels', /导出/.test(booksXml) && exportControl.labels.every(s => exportXml.includes(s))
    && /bindtap="onGenerate"/.test(exportXml) && /bindtap="onDownload"/.test(exportXml), exportControl);
  // X01 migration (2026-10-15): V2.1 §104 renamed the sales destination title from '我的推广码' to
  // '专属推广'. Entry label and asset judgments are unchanged.
  check('VIS-11-a.qr-entry-labels', /代理码/.test(strip(source('pages/admin/users/users.wxml')))
    && /代理码/.test(recordXml) && assetMap.has(CONFIG.ICON.qr)
    && /专属推广/.test(strip(source('pages/admin/agent-code/agent-code.wxml'))),
  { icon: CONFIG.ICON.qr, entryLabel: '代理码', salesDestinationLabel: '专属推广',
    note: '记录页入口共用代理码标签；销售角色的推广码标题在目标页。入口图标不是可扫码二维码。' });

  const qrCases = [], agentJs = 'pages/admin/agent-code/agent-code.js';
  const agentXml = source('pages/admin/agent-code/agent-code.wxml');
  for (const kind of ['exception', 'empty-object', 'empty-image']) {
    const { instance, calls } = load(agentJs, async () => {
      if (kind === 'exception') throw new Error('LOCAL_UNPUBLISHED');
      return kind === 'empty-image' ? { image: '' } : {};
    });
    Object.assign(instance.data, { role: 'staff', loading: false, agentCode: { hasCode: true, code: 'LOCAL_CODE' } });
    await instance.loadImage('LOCAL_CODE');
    const rendered = visible(agentXml, instance.data);
    // X01 migration (2026-10-15): V2.1 S09-13 replaced the old '小程序发布后可用' copy with
    // '二维码暂不可用，请重试；旧图可能过期'. Negative judgment unchanged: no image rendered,
    // no scannable claim, guard still rejects any unmarked sample.
    const ok = !rendered.images.length && /二维码暂不可用|旧图可能过期/.test(rendered.text)
      && !/扫码可用/.test(rendered.text) && qrGuard(rendered, []);
    check(`VIS-11-b.agent.${kind}`, ok, { images: rendered.images.length, note: instance.data.agentCodeNote, calls });
    qrCases.push({ case: kind, template: 'pages/admin/agent-code/agent-code.wxml', rendered, calls, accepted: ok });
    if (kind === 'exception') {
      // Mutate only in-memory state/template. These bytes are never saved as assets.
      const sample = '/images/LOCAL-placeholder-qr.png';
      const bad = visible(agentXml, { ...instance.data, agentCodeImage: sample, agentCodeNote: '扫码可用' });
      check('VIS-11-b.negative.placeholder-scannable', !qrGuard(bad, [sample]), { expected: 'REJECT', rendered: bad });
      const opaque = 'cloud://LOCAL_SAMPLE_FIXTURE';
      const badOpaque = visible(agentXml, { ...instance.data, agentCodeImage: opaque, agentCodeNote: '示意码，扫码可用' });
      check('VIS-11-b.negative.opaque-sample-scannable', !qrGuard(badOpaque, [opaque]), { expected: 'REJECT', rendered: badOpaque });
      const goodSample = { images: [sample], text: '示意码，不可扫码，仅供设计展示' };
      check('VIS-11-b.guard.marked-sample', qrGuard(goodSample, [sample]), { expected: 'ACCEPT', rendered: goodSample });
      qrCases.push({ case: 'in-memory-negative-mutants', bad, badOpaque, safeComparator: goodSample });
    }
  }
  // agent-code（sales 专属推广，V2.1 保留在码页）：qrFileId null/omitted → 不渲染旧图 + 不可用提示。
  {
    const xml = source('pages/admin/agent-code/agent-code.wxml');
    for (const absent of ['null', 'omitted']) {
      const { instance, calls } = load('pages/admin/agent-code/agent-code.js', async () => Object.assign(
        { publicCode: 'LOCAL_PUBLIC_CODE', referralToken: 'LOCAL_ONLY' },
        absent === 'null' ? { qrFileId: null } : {}));
      instance.data.role = 'sales';
      await instance.loadReferral();
      const rendered = visible(xml, instance.data);
      const ok = !rendered.images.length && /二维码暂不可用|旧图可能过期/.test(rendered.text)
        && !/扫码可用/.test(rendered.text) && qrGuard(rendered, []);
      check(`VIS-11-b.referral.sales.${absent}`, ok,
        { images: rendered.images.length, tip: instance.data.referralNote || instance.data.shareTip, calls });
      qrCases.push({ case: `pages/admin/agent-code/agent-code/${absent}`, rendered, calls, accepted: ok });
    }
  }
  // recommend（X01 migration 2026-10-15）：V2.1 patch-spec §102 改为普通分享页（无 loadReferral）。
  // 保留原两条 ID 的负例语义等价物：null=无 referral 依赖时静默且不渲染码图；omitted=分享 path 固定零敏感参数。
  {
    const xml = source('pages/common/recommend/recommend.wxml');
    for (const absent of ['null', 'omitted']) {
      const { instance, calls } = load('pages/common/recommend/recommend.js', async () => ({}));
      const rendered = visible(xml, instance.data);
      const share = typeof instance.onShareAppMessage === 'function' ? instance.onShareAppMessage() : {};
      const ok = absent === 'null'
        ? calls.length === 0 && rendered.images.length === 0 && !/扫码可用/.test(rendered.text) && qrGuard(rendered, [])
        : share.path === '/pages/index/index' && share.path.indexOf('?') === -1
          && !/token|account|context|referral/i.test(String(share.path))
          && String(share.title || '').indexOf('LOCAL') === -1;
      check(`VIS-11-b.referral.recommend.${absent}`, ok,
        { images: rendered.images.length, tip: absent === 'null' ? 'no-referral-dependency' : share.path, calls });
      qrCases.push({ case: `pages/common/recommend/recommend/${absent}`, rendered, calls, accepted: ok });
    }
  }
  const observedIconSize = CONFIG.NAV.jade.iconSize, targetIconSize = '22px';
  const observedPx = typeof observedIconSize === 'string' && /^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(observedIconSize)
    ? Number(observedIconSize.slice(0, -2)) : NaN;
  const iconSizeStatus = !Number.isFinite(observedPx) || observedPx <= 0
    ? 'STATIC_VALUE_UNVERIFIABLE_REQUIRES_RUNTIME_MEASUREMENT'
    : observedPx === Number(targetIconSize.slice(0, -2))
      ? 'STATIC_TARGET_MATCH_REQUIRES_RUNTIME_MEASUREMENT'
      : 'STATIC_DEVIATION_REQUIRES_RUNTIME_MEASUREMENT';
  const inventory = { task: 'JADE-V2-X02', layer: 'L', scope: 'registered-route potential references; no rendering or physical scans',
    sourceFiles: [...sources].sort().map(fingerprint), assets, pages, navigation, backStates,
    nonImageControls: { pin, export: exportControl }, unresolved,
    observations: [{ id: 'X02-O1', source: 'utils/config.js', observedNavigationIconSize: observedIconSize,
      target: 'ART-04 navigation ' + targetIconSize, status: iconSizeStatus,
      note: '仅比较源码配置与目标；微信渲染尺寸及完整视觉未验证。' }] };
  const failed = tests.filter(t => t.status === 'FAIL').length;
  const result = { task: 'JADE-V2-X02', layer: 'L', command: 'node tools/local-test/jade-v2/run-vis11.js',
    pass: tests.length - failed, fail: failed, tests,
    subitems: { a: { status: tests.some(t => t.id.startsWith('VIS-11-a') && t.status === 'FAIL') ? 'FAIL' : 'PASS', scope: '素材枚举/标签源码/状态行为；非视觉或读屏通过' },
      b: { status: tests.some(t => t.id.startsWith('VIS-11-b') && t.status === 'FAIL') ? 'FAIL' : 'PASS', scope: '真实页面方法+局部模板条件求值+内存负例；非服务端图片真实性认证' },
      c: { status: 'BLOCKED', reason: '用户答复设备与测试账号未准备；真机扫码未采集' } },
    overallVIS11: 'INCOMPLETE', independentReview: '本轮验收器尚未经C独立复核' };
  for (const [name, value] of Object.entries({ 'vis11-assets.json': inventory, 'vis11-qr-cases.json': qrCases, 'vis11-results.json': result }))
    fs.writeFileSync(path.join(out, name), JSON.stringify(value, null, 2) + '\n', 'utf8');
  console.log(`VIS-11 OFFLINE pass=${result.pass} fail=${failed}; c=BLOCKED; overall=INCOMPLETE`);
  process.exitCode = failed ? 1 : 0;
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
