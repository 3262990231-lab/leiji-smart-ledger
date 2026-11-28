const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const PROJECT = path.resolve(__dirname, '..');
const STANDALONE = path.join(PROJECT, 'docs', 'design-preview', 'jade-design-atlas.html');
const OUTPUT = path.join(PROJECT, 'docs', 'design-preview', 'png');
const PLAYWRIGHT = 'C:\\Users\\180423\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\node_modules\\playwright';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const executablePath = fs.existsSync(CHROME) ? CHROME : EDGE;

if (!fs.existsSync(STANDALONE)) throw new Error(`Missing standalone preview: ${STANDALONE}`);
if (!fs.existsSync(executablePath)) throw new Error('Chrome or Edge was not found.');
const { chromium } = require(PLAYWRIGHT);

const slugs = {
  palette:'palette', login:'login', register:'register', fuel:'fuel-request', progress:'request-progress',
  'customer-order':'customer-request-detail', mine:'customer-home', 'oil-record':'oil-record', about:'about',
  'bind-agent':'agent-binding', orders:'orders', 'order-detail':'order-detail', 'order-edit':'order-edit',
  complete:'complete-and-ledger', notes:'staff-notes', ledger:'ledger', 'ledger-detail':'ledger-detail',
  'ledger-entry':'ledger-entry', statistics:'statistics', pending:'pending-confirmation', customers:'users',
  'customer-detail':'user-detail', roles:'role-change', 'agent-code':'agent-code', transfer:'tenant-transfer',
  settle:'debt-settlement', states:'common-states', danger:'danger-confirmation'
};
const variantSlugs = ['jade-layered', 'jade-ordered', 'jade-focused'];

function safeSegment(value) {
  if (!/^[a-z0-9-]+$/.test(value)) throw new Error(`Unsafe path segment: ${value}`);
  return value;
}

(async () => {
  fs.mkdirSync(OUTPUT, { recursive: true });
  const browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 1400 }, deviceScaleFactor: 2, colorScheme: 'light' });
  await page.goto(pathToFileURL(STANDALONE).href, { waitUntil: 'load' });
  const frameHandle = await page.waitForSelector('#codex-visualization');
  const frame = await frameHandle.contentFrame();
  await frame.waitForSelector('#lc-jade-atlas .ja-phone');
  await frame.waitForFunction(() => document.querySelector('#lc-jade-atlas')?.__jadeAtlas?.screens?.length === 28);

  const model = await frame.evaluate(() => {
    const atlas = document.querySelector('#lc-jade-atlas').__jadeAtlas;
    return { screens: atlas.screens.map(({ id, name, group }) => ({ id, name, group })), variants: atlas.variants.slice() };
  });
  const manifest = { generatedAt: new Date().toISOString(), source: 'jade-design-atlas.html', count: 0, pages: [] };

  for (let pageIndex = 0; pageIndex < model.screens.length; pageIndex += 1) {
    const screen = model.screens[pageIndex];
    const folderName = `${String(pageIndex + 1).padStart(2, '0')}-${safeSegment(slugs[screen.id])}`;
    const folder = path.join(OUTPUT, folderName);
    fs.mkdirSync(folder, { recursive: true });
    await frame.evaluate(({ group, id }) => {
      const groupPicker = document.querySelector('#ja-group');
      const pagePicker = document.querySelector('#ja-page');
      groupPicker.value = group;
      groupPicker.dispatchEvent(new Event('change', { bubbles: true }));
      pagePicker.value = id;
      pagePicker.dispatchEvent(new Event('change', { bubbles: true }));
    }, screen);
    await frame.waitForTimeout(60);
    const entry = { id: screen.id, name: screen.name, group: screen.group, folder: folderName, variants: [] };

    for (let variantIndex = 0; variantIndex < model.variants.length; variantIndex += 1) {
      await frame.evaluate((activeIndex) => {
        document.querySelectorAll('#lc-jade-atlas .viz-carousel > section').forEach((section, index) => {
          section.hidden = index !== activeIndex;
        });
      }, variantIndex);
      await frame.waitForTimeout(40);
      const phone = frame.locator(`.ja-phone[data-design="${variantIndex}"]`);
      await phone.waitFor({ state: 'visible' });
      const fileName = `${String(variantIndex + 1).padStart(2, '0')}-${variantSlugs[variantIndex]}.png`;
      await phone.screenshot({ path: path.join(folder, fileName), animations: 'disabled' });
      const stat = fs.statSync(path.join(folder, fileName));
      entry.variants.push({ name: model.variants[variantIndex], file: fileName, bytes: stat.size });
      manifest.count += 1;
    }
    manifest.pages.push(entry);
    process.stdout.write(`[${pageIndex + 1}/${model.screens.length}] ${screen.name}\n`);
  }
  await browser.close();

  fs.writeFileSync(path.join(OUTPUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const rows = manifest.pages.map(p => `<tr><th><span>${p.group}</span>${p.name}<code>${p.folder}</code></th>${p.variants.map(v => `<td><a href="./${p.folder}/${v.file}"><img loading="lazy" src="./${p.folder}/${v.file}" alt="${p.name} · ${v.name}"><strong>${v.name}</strong><small>${Math.round(v.bytes / 1024)} KB</small></a></td>`).join('')}</tr>`).join('\n');
  const index = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>磊记 · 墨玉全页面 PNG</title><style>body{margin:0;padding:32px;font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;color:#203129;background:#f1f5f2}h1{margin:0 0 6px;font-size:28px}p{margin:0 0 24px;color:#5d7066}table{width:100%;border-collapse:separate;border-spacing:0 18px}th{width:160px;text-align:left;vertical-align:top;padding:18px;background:#173e32;color:white;border-radius:14px 0 0 14px}th span,th code{display:block;color:#c3d6ca;font-size:12px;font-weight:400}td{vertical-align:top;padding:12px;background:white;border-left:1px solid #d7e2da}td:last-child{border-radius:0 14px 14px 0}a{display:grid;gap:6px;color:#203129;text-decoration:none}img{display:block;width:100%;max-width:390px;height:auto;border:1px solid #d7e2da;border-radius:14px}small{color:#5d7066}@media(max-width:800px){body{padding:16px}table,tbody,tr,th,td{display:block}th{width:auto;border-radius:14px 14px 0 0}td{border-left:0;border-top:1px solid #d7e2da}td:last-child{border-radius:0 0 14px 14px}}</style></head><body><h1>磊记 · 墨玉全页面 PNG</h1><p>${manifest.pages.length} 个页面 / 场景 × 3 套方案，共 ${manifest.count} 张。点击图片打开原尺寸。</p><table><tbody>${rows}</tbody></table></body></html>`;
  fs.writeFileSync(path.join(OUTPUT, 'index.html'), index, 'utf8');
  console.log(`DONE ${manifest.count} PNG files -> ${OUTPUT}`);
})().catch(error => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
