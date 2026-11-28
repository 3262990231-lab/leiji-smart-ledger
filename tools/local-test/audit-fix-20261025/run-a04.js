'use strict';
// Actual display modules with isolated SDK/session; no real cloud or W/D claims.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const ROOT=path.resolve(__dirname,'../../..');
const base=require('../jade-v2-1/run-r3-entry-pages');
const theme=require('../../../utils/jade-theme');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const coverage=JSON.parse(read('output/project-full-audit-20261025/coverage.json'));
function world(role='admin') {
  const s=base.fixture(role);s.queue=[];s.foregrounds=[];s.visiblePage={route:'isolated-a04'};
  s.visiblePage.data={theme:'',nightClass:''};s.visiblePage.setData=patch=>Object.assign(s.visiblePage.data,patch);
  global.getCurrentPages=()=>[s.visiblePage];
  global.wx.nextTick=fn=>s.queue.push(fn);
  global.wx.setNavigationBarColor=options=>{s.foregrounds.push(options);};
  global.wx.canIUse=()=>true;
  return s;
}
function component(name,props={}) {
  const full=path.join(ROOT,'components',name,name+'.js');let def;
  global.Component=x=>{def=x;};delete require.cache[require.resolve(full)];require(full);
  const defaults=Object.fromEntries(Object.entries(def.properties||{}).map(([k,v])=>[k,v.value]));
  const c=Object.assign({},def.methods||{});c.data=Object.assign({},structuredClone(defaults),structuredClone(def.data||{}),props);
  c.setData=patch=>{for(const[k,v]of Object.entries(patch)){const parts=k.split('.');let o=c.data;for(const part of parts.slice(0,-1))o=o[part]||(o[part]={});o[parts.at(-1)]=v;}};
  c.triggerEvent=()=>{};c.def=def;return c;
}
function captureContext(){const commands=[];const target={measureText:text=>({width:String(text).length*7})};return {commands,ctx:new Proxy(target,{get(o,k){if(k in o)return o[k];return(...args)=>commands.push({op:k,args});},set(o,k,v){o[k]=v;commands.push({property:k,value:v});return true;}})};}
const trend=[{bucket:'2026-10-01',label:'10-01',occurred:true,consumingCustomerCount:2,newRegisteredCustomerCount:1,consumptionCents:12345},{bucket:'2026-10-02',label:'10-02',occurred:true,consumingCustomerCount:4,newRegisteredCustomerCount:2,consumptionCents:23456},{bucket:'2026-10-03',label:'10-03',occurred:true,consumingCustomerCount:3,newRegisteredCustomerCount:1,consumptionCents:18000}];
function trendTrace(mode,width=320){
  const s=world();s.session.setTheme(mode);
  const c=component('customer-trend',{trend,mode:'both',innerMode:'both'});c.refreshTheme();c.compute();
  const trace=captureContext(),canvas={getContext:()=>trace.ctx};c.paint({node:canvas,width,height:212});
  return{commands:trace.commands,data:structuredClone(c.data),canvas:{width:canvas.width,height:canvas.height}};
}
const tests=[],results=[];const test=(id,layer,fn)=>tests.push({id,layer,fn});
function assertNightPressedForeground(css) {
  // Require each exact independent control selector and its final foreground;
  // jade-button or unrelated color strings cannot satisfy this regression.
  const blocks=[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  for(const name of ['jade-primary-btn','jade-order-primary'])for(const scope of ['.jade--night .jade','.jade.jade--night']){
    const selector=scope+' .'+name+':active:not([disabled]):not([aria-disabled="true"])';
    const matches=blocks.filter(block=>block[1].split(',').map(s=>s.trim()).includes(selector));
    assert(matches.length>0,'缺少夜间独立主操作按下态选择器 '+selector);
    const colors=matches.flatMap(block=>[...block[2].matchAll(/(?:^|;)\s*color\s*:\s*([^;]+)\s*(?:;|$)/g)].map(m=>m[1].trim().toUpperCase()));
    assert.equal(colors.at(-1),'#8EC8A8','夜间独立主操作按下前景不得退化 '+selector);
  }
}
test('AF-A04-01','L',()=>{
  assertNightPressedForeground(read('styles/jade.wxss'));
  const app=JSON.parse(read('app.json'));assert.equal(app.pages.length,44);
  const current=coverage.coverage.filter(r=>r.roleOrKind!=='兼容');assert.equal(current.length,36);
  for(const r of current)assert(/\{\{[^{}]*(?:night|theme)[^{}]*\}\}/.test(read(r.page+'.wxml')),r.page);
  for(const p of coverage.activeNoThemeBinding)assert(read(p+'.js').includes('a04Theme.pageClass(a04Session.themeOf())'),p);
  const s=world();for(const mode of ['','night']){s.session.setTheme(mode);for(const name of ['top-nav','bottom-nav','brand-mark','jade-state','jade-dialog','jade-feedback','tap-feedback','complete-sheet','customer-trend','login-sheet','resume-notice','pull-ball']){const c=component(name);c.refreshTheme();assert.equal(c.data.a04NightClass,theme.pageClass(mode),name);}}
  const top=component('top-nav',{jade:true});top.def.lifetimes.attached.call(top);assert.equal(s.visiblePage.data.theme,'night');assert.equal(s.visiblePage.data.nightClass,'jade--night');
  top.def.pageLifetimes.hide.call(top);s.session.setTheme('');top.refreshTheme();assert.equal(s.visiblePage.data.theme,'night','隐藏页不得同步根主题');top.def.pageLifetimes.show.call(top);assert.equal(s.visiblePage.data.theme,'','返回时11个既有绑定页的根主题也须更新');top.def.lifetimes.detached.call(top);
  assert.equal(coverage.coverage.filter(r=>r.roleOrKind==='兼容').length,6);
});
test('AF-A04-02','L_AUX',()=>{
  // Geometry/font invariance is measured separately by the P evidence script.
  assert.equal(theme.getTokens('night').inputBorder,'#8CA597');
  assert.equal(theme.getTokens('night').text,'#EAF2EC');
  assert.equal(theme.getTokens('night').surface,'#1B342A');
  const css=read('styles/jade.wxss');assert(css.includes('outline: 2px solid'));assert(css.includes('margin-top: -18px'));
});
test('AF-A04-03','L_AUX',()=>{
  const s=world();const top=component('top-nav',{jade:true,tone:'jade'});top.def.lifetimes.attached.call(top);
  assert.equal(s.foregrounds.at(-1).frontColor,'#ffffff');
  top.def.pageLifetimes.hide.call(top);const old=s.foregrounds.at(-1),count=s.foregrounds.length;
  s.visiblePage={route:'light'};top.refreshStyles();assert.equal(s.foregrounds.length,count);
  const light=component('top-nav',{jade:true,tone:'light'});light.def.lifetimes.attached.call(light);
  assert.equal(s.foregrounds.at(-1).frontColor,'#000000');
  old.success();assert.notEqual(light._a04NavStatus,'APPLIED');
  const before=s.foregrounds.length;top.refreshStyles();assert.equal(s.foregrounds.length,before);
  s.session.setTheme('night');light.refreshTheme();assert.equal(s.foregrounds.at(-1).frontColor,'#ffffff');
  light.def.pageLifetimes.hide.call(light);light.def.pageLifetimes.show.call(light);assert.equal(s.foregrounds.at(-1).backgroundColor,'#1B342A');
  global.wx.canIUse=()=>false;light.refreshStyles();assert.equal(light._a04NavStatus,'UNSUPPORTED');
  global.wx.canIUse=()=>true;global.wx.setNavigationBarColor=o=>o.fail();light.refreshStyles();assert.equal(light._a04NavStatus,'FAILED');
  delete global.wx.setNavigationBarColor;light.refreshStyles();assert.equal(light._a04NavStatus,'UNSUPPORTED');
  top.def.lifetimes.detached.call(top);light.def.lifetimes.detached.call(light);
});
test('AF-A04-04','L',()=>{
  const s=world();const a=getApp().globalData.openid;s.session.setTheme('night',a);
  const source=read('utils/jade-theme.js');assert(!/require\([^)]*(?:session|cloud)|\bwx\.|getApp\(|setTimeout|setInterval/.test(source));
  const before=s.calls.length;
  let storageWrites=0;const setStorage=global.wx.setStorageSync;
  global.wx.setStorageSync=(...args)=>{storageWrites++;return setStorage(...args);};
  const mine=base.page(s,'pages/common/mine/mine.js',{},false);mine.selectAllComponents=()=>[];mine.refreshTheme();assert.equal(mine.data.nightClass,'jade--night');
  getApp().globalData.openid='A04-OTHER-ACCOUNT';mine.refreshTheme();assert.equal(mine.data.nightClass,'');
  getApp().globalData.openid=a;mine.refreshTheme();assert.equal(mine.data.nightClass,'jade--night');
  const tokens=JSON.stringify(theme.getTokens('night'));theme.getTokens('light');assert.equal(JSON.stringify(theme.getTokens('night')),tokens);
  assert.equal(s.calls.length,before);assert.equal(storageWrites,0,'显示刷新不得自动保存本地偏好');
});
test('AF-A04-05','L_AUX',()=>{
  const day=trendTrace(''),night=trendTrace('night');
  const geometry=x=>x.commands.filter(c=>!c.property||!['fillStyle','strokeStyle'].includes(c.property));
  assert.deepEqual(geometry(day),geometry(night),'换主题不得改变画图几何/单位/数据');
  assert.notDeepEqual(day.commands,night.commands,'实际绘图颜色必须改变');
  assert.deepEqual(day.data.textRows,night.data.textRows);assert.equal(day.data.unitText,night.data.unitText);
  const bottom=read('components/bottom-nav/bottom-nav.wxml');assert(bottom.includes('<cover-view'));assert(bottom.includes('<cover-image'));assert(bottom.includes('wx:if="{{jade && cover}}"'));
});
test('AF-A04-06','L',()=>{
  const s=world();const c=component('customer-trend',{trend});c.def.lifetimes.ready.call(c);c.def.pageLifetimes.hide.call(c);
  let paints=0;c.draw=()=>{paints++;};for(const f of s.queue.splice(0))f();assert.equal(paints,0,'隐藏后延迟draw必须无效');
  c.def.lifetimes.detached.call(c);c.scheduleDraw();for(const f of s.queue.splice(0))f();assert.equal(paints,0,'卸载后不画');
  const nav=component('top-nav',{jade:true});nav.def.lifetimes.attached.call(nav);const before=s.foregrounds.length;nav.def.lifetimes.detached.call(nav);nav.refreshStyles();for(const f of s.queue.splice(0))f();assert.equal(s.foregrounds.length,before);
  const bar=component('bottom-nav',{jade:true});bar.def.lifetimes.attached.call(bar);bar.showJadeToast('隔离提示');bar.def.pageLifetimes.hide.call(bar);assert.equal(bar.jadeToastTimer,null);bar.def.lifetimes.detached.call(bar);
});
async function run(){for(const t of tests){try{await t.fn();results.push({id:t.id,layer:t.layer,status:'PASS',W:'NOT_RUN',D:'NOT_RUN'});}catch(e){results.push({id:t.id,layer:t.layer,status:'FAIL',error:e.stack});}}for(const r of results)console.log(r.status+' '+r.id+' '+r.layer+(r.error?' :: '+r.error:''));const fail=results.filter(x=>x.status==='FAIL').length;console.log('AF_A04 PASS='+(results.length-fail)+' FAIL='+fail+' CASE_IDS=6 P=SEPARATE W=NOT_RUN D=NOT_RUN C=NOT_RUN');process.exitCode=fail?1:0;}
module.exports={run,results,world,component,captureContext,trend,trendTrace};
if(require.main===module)run().catch(e=>{console.error(e.stack);process.exitCode=1;});
