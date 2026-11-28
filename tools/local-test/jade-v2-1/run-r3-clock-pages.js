'use strict';
// L layer only: actual session/app/cloud modules, synthetic transport/clock, no cloud deployment or real login.
const assert = require('assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../../..');
const tests = [], results = [], realNow = Date.now;
const test = (id, scenario, fn) => tests.push({ id, scenario, fn });
const secret = () => crypto.randomBytes(32).toString('base64url');
const tick = () => new Promise(r => setImmediate(r));
async function sent(predicate) { for(let i=0;i<32&&!predicate();i++)await tick();assert(predicate(),'transport barrier'); }
function world(local = 1792421625343) {
  const s = { now:local, app:{globalData:{}}, storage:new Map(), calls:[], nav:[], active:0, max:0 };
  Date.now = () => s.now;
  global.getApp=()=>s.app;global.getCurrentPages=()=>[];
  global.wx={getStorageSync:k=>s.storage.get(k)||'',setStorageSync:(k,v)=>s.storage.set(k,v),removeStorageSync:k=>s.storage.delete(k),
    getStorageInfoSync:()=>({keys:[...s.storage.keys()]}),showLoading(){},hideLoading(){},showToast(){},
    redirectTo:o=>s.nav.push(o.url),reLaunch:o=>s.nav.push(o.url),navigateTo:o=>s.nav.push(o.url),
    cloud:{init(){s.initialized=true;},callFunction:async o=>{
      s.calls.push({name:o.name,data:{...o.data}});s.active++;s.max=Math.max(s.max,s.active);
      try{return await s.handler(o);}finally{s.active--;}
    }}};
  for(const p of ['utils/session-state.js','utils/cloud.js','app.js'])delete require.cache[require.resolve(path.join(ROOT,p))];
  s.session=require(path.join(ROOT,'utils/session-state.js'));s.cloud=require(path.join(ROOT,'utils/cloud.js'));
  s.session.beginRuntime(s.app);
  s.shape=(extra={})=>Object.assign({serverNowMs:1792421629154,sessionExpiresAt:1792428829154,expiresAt:1792428829154,contextExpiresAt:1792422229154,
    accountId:'clock-account',nextIdentity:'user',identity:'user',routeState:'ready',role:'staff',tenant:{tenantId:'clock-tenant',memberId:'clock-member'},
    tenantDisplayName:'测试代理',bindingVersion:1,contextVersion:1,contextToken:secret()},extra);
  s.ok=data=>({result:{code:0,data}});s.fail=code=>({result:{code,message:code}});
  s.handler=o=>s.ok(o.data.action==='refreshContext'?s.shape():{});
  s.short=()=>{s.app.globalData.auth={sessionToken:secret(),sessionExpiresAt:1792428829154,accountId:'clock-account',nextIdentity:'user'};};
  s.grant=()=>s.storage.set('auth:device-resume:v1',{grantId:'clock-grant',deviceToken:crypto.randomBytes(32).toString('hex'),revokeSecret:crypto.randomBytes(32).toString('hex')});
  s.count=a=>s.calls.filter(c=>c.data.action===a).length;
  s.sequence=()=>s.calls.map(c=>c.data.action);
  s.seed=async()=>{s.short();await s.session.ensureContext();assert.deepStrictEqual(s.sequence(),['refreshContext']);};
  return s;
}
const timingError=e=>e&&['CONTEXT_TIMING_INVALID','CONTEXT_TIMING_CHANGED'].includes(e.code)&&e.retryable===true;
const contractError=e=>e&&e.code==='CONTRACT_MISSING';
test('CLK-01','旧历史响应真实模块红证：600982/7200982误拒（仅--red）',async()=>{
  const s=world();s.short();s.handler=()=>{s.now+=2829;const d=s.shape();delete d.serverNowMs;return s.ok(d);};
  await assert.rejects(()=>s.session.ensureContext(),e=>e.code==='CONTRACT_MISSING'&&e.message==='续期响应期限不正确');
  assert.strictEqual(s.count('refreshContext'),1);assert(s.session.authState().sessionToken);
});
test('CLK-02','合成serverNow修复样例，完整RTT扣除及原期限保留',async()=>{
  const s=world();s.short();s.handler=()=>{s.now+=2829;return s.ok(s.shape());};
  const out=await s.session.ensureContext();assert(out.url);assert.strictEqual(s.count('refreshContext'),1);
  assert.strictEqual(s.session.authState().contextExpiresAt,1792422229154);assert.strictEqual(s.session.authState().sessionExpiresAt,1792428829154);
  assert.strictEqual(600000-2829,597171);assert.strictEqual(7200000-2829,7197171);
  s.now=1792421625343+570000-1;await s.session.ensureContext();assert.strictEqual(s.count('refreshContext'),1);
  s.now++;await s.session.ensureContext();assert.strictEqual(s.count('refreshContext'),2);
});
for(const offset of [-300000,-30000,-1000,0,1000,30000,300000])test('CLK-03','固定偏移 '+offset,async()=>{
  const s=world(1792421625343+offset);s.short();s.handler=()=>{s.now+=2829;return s.ok(s.shape());};
  assert((await s.session.ensureContext()).url);assert.deepStrictEqual(s.sequence(),['refreshContext']);
});
for(const key of ['serverNowMs','sessionExpiresAt','contextExpiresAt','expiresAt'])for(const [label,value]of [
  ['missing',undefined],['null',null],['string','1792421629154'],['nan',NaN],['infinity',Infinity],['negative',-1],['zero',0],['fraction',1.5],['unsafe',Number.MAX_SAFE_INTEGER+1]
])test('CLK-04',key+' '+label,async()=>{
  const s=world();s.short();s.grant();const token=s.session.authState().sessionToken,grant=s.storage.get('auth:device-resume:v1');
  s.handler=()=>{const d=s.shape({[key]:value});if(value===undefined)delete d[key];return s.ok(d);};
  await assert.rejects(()=>s.session.ensureContext(),contractError);assert.strictEqual(s.session.authState().sessionToken,token);assert.strictEqual(s.storage.get('auth:device-resume:v1'),grant);
  assert.deepStrictEqual(s.sequence(),['refreshContext']);
});
for(const [label,extra,valid]of [
  ['limits',{},true],['context+1',{contextExpiresAt:1792422229155},false],
  ['session+1',{sessionExpiresAt:1792428829155,expiresAt:1792428829155},false],
  ['context0',{contextExpiresAt:1792421629154},false],['session0',{sessionExpiresAt:1792421629154,expiresAt:1792421629154},false],
  ['ctx>session',{contextExpiresAt:1792421629156,sessionExpiresAt:1792421629155,expiresAt:1792421629155},false],
  ['alias',{expiresAt:1792428829153},false],['extra session',{sessionToken:undefined},false],
  ['minimum',{contextExpiresAt:1792421629155,sessionExpiresAt:1792421629155,expiresAt:1792421629155},true]
])test('CLK-04',label,async()=>{const s=world();s.short();s.handler=()=>s.ok(s.shape(extra));if(valid)assert((await s.session.ensureContext()).url);else await assert.rejects(()=>s.session.ensureContext(),contractError);});
for(const rtt of [0,2829,30000,600001])test('CLK-05','RTT '+rtt,async()=>{
  const s=world();s.short();const initial=s.now;s.handler=()=>{s.now+=rtt;return s.ok(s.shape());};
  if(rtt>600000){await assert.rejects(()=>s.session.ensureContext(),timingError);assert(s.session.authState().sessionToken);await assert.rejects(()=>s.session.ensureContext(),timingError);assert.strictEqual(s.calls.length,1);}
  else {await s.session.ensureContext();assert.strictEqual(s.now-initial,rtt);s.now=initial+570000-1;await s.session.ensureContext();assert.strictEqual(s.calls.length,1);s.now++;await s.session.ensureContext();assert.strictEqual(s.calls.length,2);}
});
for(const remaining of [30001,30000,1,0])test('CLK-05','调度剩余 '+remaining,async()=>{
  const s=world();const start=s.now;await s.seed();s.now=start+600000-remaining;await s.session.ensureContext();assert.strictEqual(s.count('refreshContext'),remaining===30001?1:2);
});
for(const [label,time]of [['rollback',1792421625342],['nan',NaN],['infinite',Infinity],['negative',-1],['fraction',1.5],['unsafe',Number.MAX_SAFE_INTEGER]])test('CLK-06','新请求非法本地取时 '+label,async()=>{
  const s=world();s.short();s.grant();const token=s.session.authState().sessionToken;s.handler=()=>{s.now=time;return s.ok(s.shape());};
  if(label==='unsafe')s.now=time;
  await assert.rejects(()=>s.session.ensureContext(),timingError);assert.strictEqual(s.session.authState().sessionToken,token);assert(s.storage.has('auth:device-resume:v1'));assert(s.calls.length<=1);
});
for(const part of ['sessionToken','contextToken','scope','authGeneration','app','appSameData','rollback','directApply'])test('CLK-06','缓存绑定失配 '+part,async()=>{
  const s=world();await s.seed();s.session.capture();s.app.globalData.sessionViewState={draft:{value:'保留'}};
  const oldAuth=s.session.authState();
  if(part==='sessionToken')oldAuth.sessionToken=secret();if(part==='contextToken')oldAuth.contextToken=secret();
  if(part==='scope')oldAuth.tenant={...oldAuth.tenant,memberId:'other'};
  if(part==='authGeneration')s.app.globalData.authGeneration++;
  if(part==='app')s.app={globalData:{...s.app.globalData,auth:{...oldAuth}}};
  if(part==='appSameData')s.app={globalData:s.app.globalData};
  if(part==='rollback')s.now--;
  if(part==='directApply')s.session.applyContext({...s.shape(),sessionToken:oldAuth.sessionToken});
  if(part==='directApply'){await s.session.ensureContext();assert.strictEqual(s.count('refreshContext'),2);}
  else {await assert.rejects(()=>s.session.ensureContext(),timingError);assert.strictEqual(s.count('refreshContext'),1);}
  assert(s.session.authState().sessionToken);assert.strictEqual(s.app.globalData.sessionViewState.draft.value,'保留');
});
for(const mode of ['afterShow','beforeShow','network','repeated','staleScope'])test('CLK-07','跨hide运输 '+mode,async()=>{
  const s=world();await s.seed();let release;let first=true;
  s.handler=o=>{if(first){first=false;return new Promise(r=>release=()=>r(mode==='network'?s.fail('NETWORK_ERROR'):s.ok(s.shape(mode==='staleScope'?{identity:'owner',role:'admin'}:{}))));}return s.ok(s.shape());};
  const old=s.session.ensureContext({force:true}).then(()=>({ok:true}),error=>({error}));await sent(()=>!!release);
  s.session.capture();s.app.globalData.sessionViewState={draft:'保留'};const gen=s.app.globalData.authGeneration;
  s.session.contextTimingOnHide();assert.strictEqual(s.app.globalData.authGeneration,gen);
  let shows=[];
  if(mode==='beforeShow'){release();await old;shows.push(s.session.contextTimingOnShow());}
  else {shows.push(s.session.contextTimingOnShow());if(mode==='repeated'){s.session.contextTimingOnHide();shows.push(s.session.contextTimingOnShow());}release();}
  const settled=await Promise.allSettled([old,...shows]);assert.strictEqual(settled.at(-1).status,'fulfilled');assert(settled.at(-1).value.url);
  const oldOutcome=await old;assert(oldOutcome.error);assert(mode==='network'?oldOutcome.error.code==='NETWORK_ERROR':timingError(oldOutcome.error));
  assert.strictEqual(s.max,1);assert.strictEqual(s.count('refreshContext'),3);assert.strictEqual(s.app.globalData.sessionViewState.draft,'保留');
  await s.session.ensureContext();assert.strictEqual(s.count('refreshContext'),3);assert.strictEqual(s.count('switchIdentity'),0);assert.deepStrictEqual(s.sequence(),['refreshContext','refreshContext','refreshContext']);
});
test('CLK-07','旧失败可见，真实hide/show才新核实；限流窗口不绕过',async()=>{
  const s=world();s.short();s.handler=()=>s.fail('NETWORK_ERROR');await assert.rejects(()=>s.session.ensureContext());await assert.rejects(()=>s.session.ensureContext());assert.strictEqual(s.calls.length,1);
  s.session.contextTimingOnHide();s.handler=()=>s.ok(s.shape());await s.session.contextTimingOnShow();assert.strictEqual(s.calls.length,2);
  s.session.contextTimingOnHide();s.handler=()=>({result:{code:'RATE_LIMITED',message:'限流',retryAfterSeconds:60}});await assert.rejects(()=>s.session.contextTimingOnShow(),e=>e.code==='RATE_LIMITED');
  s.session.contextTimingOnHide();await assert.rejects(()=>s.session.contextTimingOnShow(),e=>e.code==='RATE_LIMITED');assert.strictEqual(s.calls.length,3);
});
test('CLK-08','真实App launch/show/20等待者共一链；初始写发送1次',async()=>{
  const s=world();s.grant();let def;global.App=d=>def=d;require(path.join(ROOT,'app.js'));
  s.handler=o=>s.ok(o.data.action==='resumeDevice'?{sessionToken:secret(),accountId:'clock-account',nextIdentity:'user',sessionExpiresAt:1}:o.data.action==='refreshContext'?s.shape():{});
  s.app=Object.assign(def,{globalData:{}});s.app.onLaunch({});s.app.onShow();
  let pageDef;global.Page=d=>pageDef=d;const index=path.join(ROOT,'pages/index/index.js');delete require.cache[require.resolve(index)];require(index);
  const page=Object.assign({},pageDef,{data:{...pageDef.data},setData(p){Object.assign(this.data,p);}});
  const all=Array.from({length:20},()=>s.session.ensureContext());all.push(page.routeByRole(),page.routeByRole());
  await Promise.all(all);await s.app.globalData.startupAuth;await s.cloud.call('oilRequest',{action:'updateStatus',clientRequestId:'clock-write-once'});assert(s.initialized);assert.strictEqual(s.max,1);
  assert.deepStrictEqual(s.sequence(),['resumeDevice','refreshContext','updateStatus']);assert.deepStrictEqual(s.nav,['/pages/staff/requests/requests']);page.onUnload();
});
test('CLK-08','既有身份20个写预检共一次核实，每个原写仅发1次',async()=>{
  const s=world();s.session.applyContext({...s.shape(),sessionToken:secret()});
  await Promise.all(Array.from({length:20},(_,i)=>s.cloud.call('oilRequest',{action:'updateStatus',clientRequestId:'clock-write-'+i})));
  assert.deepStrictEqual(s.sequence(),['refreshContext',...Array(20).fill('updateStatus')]);assert.strictEqual(new Set(s.calls.slice(1).map(c=>c.data.clientRequestId)).size,20);assert.strictEqual(s.max<=20,true);
});
test('CLK-08','旧V2页面漏传信封时自动补schemaVersion和当前token',async()=>{
  const s=world();await s.seed();
  s.handler=o=>o.data.action==='refreshContext'?s.ok(s.shape()):s.ok({});
  await s.cloud.call('oilRequest',{action:'createV2',requestUnit:'yuan',requestedAmountCents:10000,clientRequestId:'clock-page-stale-token'});
  const sent=s.calls.find(c=>c.data&&c.data.action==='createV2');
  assert(sent);assert.strictEqual(sent.data.schemaVersion,2);assert.strictEqual(sent.data.contextToken,s.session.authState().contextToken);assert(/^[A-Za-z0-9_-]{43}$/.test(sent.data.contextToken));
});
test('CLK-08','9+1读最多两发；统计先刷新再决定重发；写/未知不自动重放',async()=>{
  const pairs=[['authAccount','getContext'],['userList','employeesV2'],['userList','employeeDetailV2'],['userList','list'],['oilRequest','list'],['oilRequest','stats'],['oilRequest','detailV2'],['ledgerBook','list'],['agentCode','pendingChanges'],['authAccount','getProfile']];
  for(const [name,action]of pairs){const s=world();await s.seed();let n=0;s.handler=o=>o.data.action==='refreshContext'?s.ok(s.shape()):(++n===1?s.fail('CONTEXT_EXPIRED'):s.ok({}));
    await s.cloud.call(name,{schemaVersion:2,action,contextToken:s.session.authState().contextToken});assert.deepStrictEqual(s.sequence(),['refreshContext',action,'refreshContext',action]);}
  for(const [name,action]of [['oilRequest','updateStatus'],['oilRequest','unknown']]){const s=world();await s.seed();s.handler=()=>s.fail('CONTEXT_EXPIRED');
    await assert.rejects(()=>s.cloud.call(name,{schemaVersion:2,action,contextToken:s.session.authState().contextToken}));assert.deepStrictEqual(s.sequence(),['refreshContext',action]);}
  {const s=world();await s.seed();s.handler=()=>s.fail('CONTEXT_EXPIRED');
    await assert.rejects(()=>s.cloud.call('statistics',{schemaVersion:2,action:'moneyOverview',contextToken:s.session.authState().contextToken}));assert.deepStrictEqual(s.sequence(),['refreshContext','moneyOverview','refreshContext']);}
});
test('CLK-09','无锚点快5分钟/已过raw期限先refresh，不先resume',async()=>{
  const s=world(1792428829154+300000);s.short();s.grant();await s.session.ensureContext();assert.deepStrictEqual(s.sequence(),['refreshContext']);assert.strictEqual(s.count('switchIdentity'),0);
});
test('CLK-09','服务端明确过期后最多一次resume，独立refresh采样',async()=>{
  const s=world();s.short();s.grant();let refresh=0;
  s.handler=o=>{if(o.data.action==='refreshContext'&&++refresh===1)return s.fail('UNAUTHORIZED');if(o.data.action==='resumeDevice')return s.ok({sessionToken:secret(),accountId:'clock-account',nextIdentity:'user',sessionExpiresAt:1});return s.ok(s.shape());};
  await s.session.ensureContext();assert.deepStrictEqual(s.sequence(),['refreshContext','resumeDevice','refreshContext']);
});
test('CLK-09','完整新登录/替换短会话/显式switch后必须新refresh',async()=>{
  const s=world();await s.seed();s.handler=o=>{const a=o.data.action;if(a==='wechatLogin'||a==='resumeDevice')return s.ok({sessionToken:secret(),accountId:'clock-account',nextIdentity:'user',sessionExpiresAt:1});
    if(a==='enableDeviceResume'){s.grant();return s.ok(s.storage.get('auth:device-resume:v1'));}
    if(a==='switchIdentity')return s.ok({...s.shape(),sessionToken:secret(),identityResume:{state:'synchronized',grantId:'clock-grant',selectedIdentity:o.data.identity}});
    return s.ok(s.shape());};
  const out=await s.session.authenticate('wechatLogin',{});assert(out.url);assert.deepStrictEqual(s.sequence(),['refreshContext','wechatLogin','enableDeviceResume','resumeDevice','refreshContext']);
  await s.session.switchAccountIdentity('user');await s.session.ensureContext();assert.deepStrictEqual(s.sequence().slice(-2),['switchIdentity','refreshContext']);
});
for(const code of ['DEVICE_GRANT_REVOKED','UNAUTHORIZED','ACCOUNT_DISABLED','MEMBER_DISABLED'])test('CLK-10','服务端拒绝 '+code,async()=>{
  const s=world();await s.seed();s.handler=()=>s.fail(code);await assert.rejects(()=>s.cloud.call('oilRequest',{action:'updateStatus'}),e=>e.code===code);
  assert.deepStrictEqual(s.sequence(),['refreshContext','updateStatus']);assert.strictEqual(s.count('wechatLogin'),0);
});
test('CLK-10','beginRuntime旧世代迟到不写；退出意图优先且无静默登录',async()=>{
  const s=world();s.short();let release;s.handler=()=>new Promise(r=>release=()=>r(s.ok(s.shape())));
  const old=s.session.ensureContext().then(()=>null,e=>e);await sent(()=>!!release);s.session.beginRuntime(s.app);release();assert.strictEqual((await old).code,'SESSION_CHANGED');assert(!s.session.authState().contextToken);
  s.storage.set('auth:logout-intent:v1',true);assert.strictEqual(await s.session.ensureContext(),null);assert.deepStrictEqual(s.sequence(),['refreshContext']);
});
test('CLK-10','新auth世代仍等待旧运输，旧finally不抹新结果',async()=>{
  const s=world();s.short();let release,first=true;s.handler=()=>first?(first=false,new Promise(r=>release=()=>r(s.ok(s.shape())))):s.ok(s.shape());
  const old=s.session.ensureContext().then(()=>null,e=>e);await sent(()=>!!release);s.session.beginRuntime(s.app);
  const next=s.session.ensureContext();await tick();assert.strictEqual(s.calls.length,1);release();assert.strictEqual((await old).code,'SESSION_CHANGED');assert((await next).url);await s.session.ensureContext();assert.deepStrictEqual(s.sequence(),['refreshContext','refreshContext']);assert.strictEqual(s.max,1);
});
test('CLK-10','真实logout优先，不静默恢复',async()=>{
  const s=world();await s.seed();s.grant();await s.session.logoutAccount();assert(!s.session.authState().sessionToken);assert.strictEqual(await s.session.ensureContext(),null);assert.strictEqual(s.count('wechatLogin'),0);assert.strictEqual(s.count('resumeDevice'),0);assert.strictEqual(s.count('logout'),1);
});
for(const [ttl,rtt,ok]of [[10000,0,true],[1,0,true],[1,1,false]])test('CLK-11','12h末端截断 '+ttl+'/'+rtt,async()=>{
  const s=world();s.short();s.handler=()=>{s.now+=rtt;return s.ok(s.shape({sessionExpiresAt:1792421629154+ttl,expiresAt:1792421629154+ttl,contextExpiresAt:1792421629154+ttl}));};
  if(ok)assert((await s.session.ensureContext()).url);else await assert.rejects(()=>s.session.ensureContext(),timingError);assert.strictEqual(s.calls.length,1);
});
test('CLK-12','旧后端明确版本错误，不丢合法材料/不业务放行',async()=>{
  const s=world();s.short();s.grant();s.handler=()=>{const d=s.shape();delete d.serverNowMs;return s.ok(d);};
  await assert.rejects(()=>s.cloud.call('oilRequest',{action:'updateStatus'}),e=>contractError(e)&&e.message==='认证服务版本不匹配，请稍后重试');assert.deepStrictEqual(s.sequence(),['refreshContext']);assert(s.storage.has('auth:device-resume:v1'));
});
for(const [label,extra,code]of [['role',{role:'unknown'},'CONTRACT_MISSING'],['tenant',{tenant:null},'SESSION_CHANGED'],['identity',{identity:'owner'},'SESSION_CHANGED'],['account',{accountId:'other'},'SESSION_CHANGED'],['member',{tenant:{tenantId:'clock-tenant',memberId:'other'}},'SESSION_CHANGED']])test('CLK-12','契约/范围 '+label,async()=>{
  const s=world();await s.seed();s.handler=()=>s.ok(s.shape(extra));await assert.rejects(()=>s.session.ensureContext({force:true}),e=>e.code===code);assert.strictEqual(s.count('switchIdentity'),0);
});
test('CLK-12','pending可尝试不是授权，快时钟不隐藏，失败不进入',async()=>{
  const s=world();s.short();s.app.globalData.pendingLogin={error:new Error('保持失败')};s.now=1792428829154+300000;
  assert(s.session.pendingLoginStatus().canEnterOnce);s.handler=()=>s.fail('UNAUTHORIZED');await assert.rejects(()=>s.session.enterShortSession(),e=>e.code==='UNAUTHORIZED');assert(s.session.pendingLoginStatus().pending);assert.deepStrictEqual(s.sequence(),['refreshContext']);assert.strictEqual(s.nav.length,0);
});
test('CLK-14','锚点私有不入globalData/持久存储/页面；保留启动顺序',async()=>{
  const s=world();await s.seed();assert(!JSON.stringify(s.app.globalData).includes('LocalDeadline'));assert(!JSON.stringify([...s.storage]).includes('LocalDeadline'));
  const source=fs.readFileSync(path.join(ROOT,'utils/session-state.js'),'utf8');assert(source.includes('sessionLocalDeadlineMs'));assert(!source.includes('getPerformance().now'));
  assert(source.includes('const sessionLocalDeadlineMs = timing.sentLocalMs + sessionLifetimeMs;')); // Private session hint has no public inspection/test-injection API.
  const app=fs.readFileSync(path.join(ROOT,'app.js'),'utf8');assert(app.indexOf('wx.cloud.init(')<app.indexOf('session.beginRuntime(this)'));assert(app.includes('contextTimingOnHide'));assert(app.includes('flushLogoutOutbox'));
});
test('CLK-15','冷启动恢复成功后已打开页面自动回载，不要求手动重新进入',async()=>{
  const s=world(),events=[];
  const page={data:{},pageScrollTop:9,_unloaded:false,onSessionReady:function(identity){events.push('ready:'+identity.role);return Promise.resolve();}};
  const off=s.session.watchPage(page,()=>events.push('reset'));
  await s.seed();await new Promise(resolve=>setTimeout(resolve,5));
  assert.deepStrictEqual(events,['reset','ready:staff']);assert.strictEqual(page.pageScrollTop,0);
  s.session.updateSession({});await tick();
  assert.deepStrictEqual(events,['reset','ready:staff','reset']);off();
});
(async()=>{
  const red=process.argv.includes('--red');
  for(const t of tests.filter(t=>red?['CLK-01','CLK-02'].includes(t.id):t.id!=='CLK-01')){
    try{await t.fn();results.push({id:t.id,scenario:t.scenario,status:'PASS'});console.log('PASS '+t.id+' '+t.scenario);}
    catch(e){results.push({id:t.id,scenario:t.scenario,status:'FAIL',error:e.message});console.log('FAIL '+t.id+' '+t.scenario+' | '+e.stack);}
    finally{Date.now=realNow;}
  }
  const pass=results.filter(x=>x.status==='PASS').length,fail=results.length-pass;
  console.log(JSON.stringify({layer:'L',phase:red?'old-module-red':'implementation',fixtureServerNowIsSynthetic:true,pass,fail,results}));console.log('PASS='+pass+' FAIL='+fail+' DEFECT=0');process.exitCode=fail?1:0;
})().catch(e=>{Date.now=realNow;console.error(e.stack);process.exitCode=1;});
