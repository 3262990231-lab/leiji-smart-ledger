const fs=require('fs');
const path=require('path');
const assert=require('assert');
const {pathToFileURL}=require('url');
const {chromium}=require('C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const dir=path.resolve(__dirname,'../output/jade-icon-library');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1200,height:950},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://**',r=>r.abort());await page.route('https://**',r=>r.abort());
  await page.goto(pathToFileURL(path.join(dir,'index.html')).href);
  assert.equal(await page.locator('article').count(),14);
  assert(await page.locator('img').evaluateAll(xs=>xs.every(x=>x.complete&&x.naturalWidth>0)));
  await page.locator('#search').fill('二维码');assert.equal(await page.locator('article:visible').count(),1);
  await page.locator('#search').fill('');await page.locator('#category').selectOption('静态');assert.equal(await page.locator('article:visible').count(),2);
  await page.locator('#category').selectOption('');await page.locator('#navdemo').click();assert.equal(await page.locator('#navdemo').getAttribute('aria-pressed'),'true');
  await page.locator('#navdemo').click();assert.equal(await page.locator('#navdemo').getAttribute('aria-pressed'),'false');
  await page.locator('#searchdemo').click();assert((await page.locator('#feedback').textContent()).includes('未查询业务数据'));
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(dir,'gallery-desktop.png'),fullPage:true});
  await page.setViewportSize({width:375,height:812});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  assert.deepEqual(errors,[]);
  const report=JSON.parse(fs.readFileSync(path.join(dir,'validation.json'),'utf8'));
  report.checks.push('Chrome 离线渲染、全部图片加载、搜索、用途筛选、选中切换、点击反馈通过','375px 视口无横向溢出；浏览器脚本错误 0');
  report.notVerified=report.notVerified.filter(s=>!s.includes('浏览器交互'));
  fs.writeFileSync(path.join(dir,'validation.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS: 14 icons, images, search, category, toggle, click feedback, 375px overflow, zero page errors');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
