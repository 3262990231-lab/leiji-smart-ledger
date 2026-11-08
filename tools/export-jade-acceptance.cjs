/* JADE-1.0-T2: explicitly requested preview verification/export only; offline, no production actions. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = 'C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/jade-selected-preview.html';
const RUNTIME = 'C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
const MODEL_READABLE = process.argv.includes('--model-readable');
const OUT = path.join(ROOT, MODEL_READABLE ? 'tmp/pdfs/jade-acceptance-t2-model' : 'tmp/pdfs/jade-acceptance-t2');
const BASE_NON_BRAND = 'fabfa23592d53559935b8f02b9324d36d01eed9f572f25690df7d0576580dc0f';
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
const source = fs.readFileSync(SOURCE, 'utf8');
const nonBrand = source.split(/\r?\n/).filter(l => !l.startsWith('#lc-jade-selected .js-brand') && !l.trimStart().startsWith('function brand(')).join('\n');
assert.equal(hash(nonBrand), BASE_NON_BRAND, 'Brand-only correction must not alter other preview bytes');
assert(!/js-brand-tile|js-brand-word|js-brand-agent/.test(source),'Obsolete segmented brand must not return');

const roles = { user: '用户', staff: '工作人员', finance: '财务', boss: '老板' };
const ids = { fuel:'UI-01',progress:'UI-02',about:'UI-03',mine:'UI-04',orders:'UI-05',notes:'UI-06',ledger:'UI-07',stats:'UI-08',clients:'UI-09',enter:'UI-10',register:'UI-11','request-detail':'UI-12','oil-record':'UI-13','agent-bind':'UI-14','order-detail':'UI-15','order-edit':'UI-16',complete:'UI-17','note-edit':'UI-18','agent-code':'UI-19','ledger-detail':'UI-20','ledger-add':'UI-21',pending:'UI-22','client-detail':'UI-23',transfer:'UI-24',manage:'UI-25' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require(path.join(RUNTIME, 'playwright'));
  const lucide = fs.readFileSync(path.join(RUNTIME, 'lucide/dist/umd/lucide.min.js'), 'utf8');
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = await chromium.launch({ executablePath:fs.existsSync(chrome)?chrome:edge, headless:true,
    args:['--disable-background-networking','--disable-component-update','--no-first-run'] });
  const context = await browser.newContext({ viewport:{width:510,height:1500},deviceScaleFactor:2,colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block' });
  const requests = [], errors = [];
  await context.route('**/*', route => { requests.push(route.request().url()); return route.abort(); });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const offline = source.replace(/<script\s+src="[^"]+"\s*><\/script>/g,'');
  // Product CSS is unmodified. Only the surrounding role picker is hidden for export.
  const wrapper = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>html{color-scheme:light}body{margin:0;padding:24px;background:#fff}#lc-jade-selected .ja-picker{display:none}</style></head><body><script>'+lucide+'</script>'+offline+'</body></html>';
  await page.setContent(wrapper, { waitUntil:'load' });
  await page.waitForFunction(() => !!document.getElementById('lc-jade-selected').__jadeSelected);
  await page.evaluate(() => document.fonts.ready);
  const model = await page.evaluate(() => {
    const a = document.getElementById('lc-jade-selected').__jadeSelected;
    return {pages:a.pages,navs:a.navs,initial:{...a.state}};
  });
  const scenes = [];
  for (const role of Object.keys(roles)) for (const id of model.navs[role]) scenes.push({role,id,section:'主界面'});
  for (const role of Object.keys(roles)) for (const [id,p] of Object.entries(model.pages)) if(p.small && p.allow.includes(role)) scenes.push({role,id,section:'配套小页'});
  for (const period of ['month','year']) for (const metric of ['people','spend']) scenes.push({role:'boss',id:'stats',section:'客户折线状态',label:(period==='month'?'本月':'本年')+' · '+(metric==='people'?'人数':'消费金额'),state:{statsMode:'customers',customerPeriod:period,customerMetric:metric,chartIndex:period==='month'?27:8}});
  scenes.push({role:'boss',id:'client-detail',section:'客户折线状态',label:'本年 · 单客消费',state:{customerPeriod:'year',chartIndex:8}});
  assert.equal(scenes.length,49);
  const manifest = {version:'JADE-1.0-T2',generatedAt:new Date().toISOString(),source:SOURCE,sourceSha256:hash(source),nonBrandSha256:hash(nonBrand),sourceBytes:Buffer.byteLength(source),chartRenderer:'existing native SVG fallback, no CDN request',cssWidth:390,deviceScaleFactor:2,roles,pages:[],narrowChecks:[],requests,errors};

  async function show(scene) {
    await page.evaluate(({scene,initial}) => {
      const a = document.getElementById('lc-jade-selected').__jadeSelected;
      Object.assign(a.state,initial,{role:scene.role,page:scene.id},scene.state||{});
      a.render();
    }, {scene,initial:model.initial});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function measure() {
    return page.locator('#js-phone').evaluate(phone => {
      const box = phone.getBoundingClientRect();
      const protectedY = [];
      const walker = document.createTreeWalker(phone,NodeFilter.SHOW_TEXT);
      let node;
      while((node=walker.nextNode())) {
        if(!node.textContent.trim()) continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const r of range.getClientRects()) if(r.width && r.height) protectedY.push([r.top-box.top,r.bottom-box.top]);
      }
      for(const el of phone.querySelectorAll('svg,button,input,textarea,select')) {
        const r=el.getBoundingClientRect();
        if(r.width && r.height && r.height<500) protectedY.push([r.top-box.top,r.bottom-box.top]);
      }
      const brands=[...phone.querySelectorAll('.ja-chrome-label')].filter(el=>el.textContent.startsWith('绿创')).map(el=>({text:el.textContent,font:getComputedStyle(el).fontFamily,size:getComputedStyle(el).fontSize,weight:getComputedStyle(el).fontWeight}));
      const overflow=[...phone.querySelectorAll('*')].filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width>0 && (r.left<box.left-1 || r.right>box.right+1);
      }).map(el=>({tag:el.tagName,cls:el.className?.baseVal??el.className,text:el.textContent.slice(0,30)}));
      const fab=phone.querySelector('.js-ledger-fab');
      const ledgerRows=[...phone.querySelectorAll('.js-ledger-zone .ja-row')];
      return {width:box.width,height:box.height,protectedY,brands,overflow,unresolvedIcons:phone.querySelectorAll('i[data-lucide]').length,
        fab:fab?{count:phone.querySelectorAll('[data-go="ledger-add"]').length,top:fab.getBoundingClientRect().top-box.top,lastRowBottom:ledgerRows.length?ledgerRows.at(-1).getBoundingClientRect().bottom-box.top:null}:null};
    });
  }
  async function semantics() {
    return page.locator('#js-phone').evaluate(phone => {
      const a=document.getElementById('lc-jade-selected').__jadeSelected;
      const box=phone.getBoundingClientRect();
      const visible=el=>!!el.getClientRects().length && getComputedStyle(el).visibility!=='hidden' && !el.closest('details:not([open]) > :not(summary)');
      const rect=el=>{const r=el.getBoundingClientRect();return [r.x-box.x,r.y-box.y,r.width,r.height].map(v=>Math.round(v*10)/10);};
      const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
      const label=el=>el.getAttribute('aria-label') || clean(el.labels?.[0]?.innerText) || clean(el.innerText) || el.getAttribute('placeholder') || el.tagName;
      const controls=[...phone.querySelectorAll('button,input,textarea,select,summary,[data-chart-hit]')].filter(visible).map((el,i)=>({
        id:'E'+String(i+1).padStart(2,'0'),label:label(el),tag:el.tagName.toLowerCase(),type:el.type||'',
        attrs:Object.fromEntries([...el.attributes].filter(x=>x.name.startsWith('data-')||x.name.startsWith('aria-')).map(x=>[x.name,x.value])),
        value:el.value??null,placeholder:el.getAttribute('placeholder'),checked:el.type==='checkbox'?el.checked:null,disabled:!!el.disabled,
        open:el.tagName==='SUMMARY'?el.parentElement.open:null,rect:rect(el)
      }));
      const typography=[...phone.querySelectorAll('.ja-chrome-label,h1,h2,.ja-hero-sub,.ja-btn,.ja-nav,input,textarea,select')].filter(visible).map(el=>{
        const s=getComputedStyle(el);return {text:label(el),className:el.className,size:s.fontSize,weight:s.fontWeight,lineHeight:s.lineHeight,color:s.color,background:s.backgroundColor,rect:rect(el)};
      });
      const colors={};for(const el of [phone,...phone.querySelectorAll('*')].filter(visible)){
        const s=getComputedStyle(el);for(const k of ['color','backgroundColor','borderTopColor','fill','stroke']){const v=s[k];if(v&&v!=='none'&&v!=='rgba(0, 0, 0, 0)')colors[v]=(colors[v]||0)+1;}
      }
      const plot=phone.querySelector('[data-chart-client]');
      const chart=plot?{series:a.chartSeries(plot.dataset.chartClient),data:a.chartData(plot.dataset.chartClient),selectedIndex:a.state.chartIndex}:null;
      const fragments=[],tw=document.createTreeWalker(phone,NodeFilter.SHOW_TEXT);let node;
      while((node=tw.nextNode())) {const el=node.parentElement;if(!el||!visible(el)||el.closest('option,script,style,title,defs'))continue;const value=clean(node.textContent);if(!value)continue;const r=document.createRange();r.selectNodeContents(node);if([...r.getClientRects()].some(x=>x.width&&x.height))fragments.push(value);}
      return {state:{...a.state},visibleText:fragments.join('\n'),controls,typography,colors,chart,chartDescriptions:[...phone.querySelectorAll('[role="img"]')].filter(visible).map(el=>el.getAttribute('aria-label')),navigation:[...phone.querySelectorAll('.ja-nav')].map(el=>({label:clean(el.innerText),target:el.dataset.go,active:el.getAttribute('aria-current')==='page'}))};
    });
  }
  try {
    for(let i=0;i<scenes.length;i++) {
      const scene=scenes[i];await show(scene);
      const m=await measure();
      assert.equal(m.brands.length, !model.pages[scene.id].small||scene.id==='enter'?1:0,'One plain brand where specified');
      assert(m.brands.every(b=>b.text==='绿创 · 磊城'&&b.size==='13px'&&b.weight==='500'),'Brand typography '+JSON.stringify(scene));
      assert.equal(m.unresolvedIcons,0,'Missing icon in '+scene.id);
      assert.equal(m.overflow.length,0,'Horizontal overflow '+JSON.stringify({scene,overflow:m.overflow}));
      if(m.fab){assert.equal(m.fab.count,1);assert(m.fab.top>m.fab.lastRowBottom,'FAB overlaps last ledger row');}
      const file=String(i+1).padStart(2,'0')+'-'+scene.role+'-'+scene.id+(scene.label?'-'+i:'')+'.png';
      await page.locator('#js-phone').screenshot({path:path.join(OUT,file),animations:'disabled'});
      manifest.pages.push({...scene,ui:ids[scene.id],roleName:roles[scene.role],name:scene.id==='ledger'&&scene.role==='boss'?'账单':model.pages[scene.id].name,file,bytes:fs.statSync(path.join(OUT,file)).size,...m,...(MODEL_READABLE?{semantics:await semantics()}:{})});
      process.stdout.write(`导出 ${i+1}/${scenes.length}: ${roles[scene.role]} / ${scene.id}${scene.label?' / '+scene.label:''}\n`);
    }
    await page.setViewportSize({width:344,height:1500}); // 296px content, narrow stress check only, not exported.
    for(const scene of [{role:'user',id:'fuel'},{role:'user',id:'mine'},{role:'finance',id:'ledger'},{role:'boss',id:'stats',state:{statsMode:'customers'}}]){
      await show(scene);const m=await measure();
      manifest.narrowChecks.push({role:scene.role,id:scene.id,width:m.width,overflow:m.overflow,brands:m.brands});
    }
    assert.equal(errors.length,0,'Browser runtime errors');
    assert.equal(requests.length,0,'Export attempted a network request');
    assert.equal(fs.readFileSync(SOURCE,'utf8'),source,'Original preview changed during export');
    fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify(manifest,null,2)+'\n','utf8');
    process.stdout.write(JSON.stringify({result:'PASS',scenes:manifest.pages.length,brand:'绿创 · 磊城',brandFont:'13px / 500',nonBrandUnchanged:true,networkRequests:requests.length,errors,manifest:path.join(OUT,'manifest.json')})+'\n');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
