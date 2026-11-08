'use strict';
// A01作者L层：真实前端模块 + 隔离wx/认证契约替身。不是W/CLOUD/C-I/真机验收。
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../../..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const tests=[],results=[];const test=(id,title,fn)=>tests.push({id,title,fn});
const turn=()=>new Promise(r=>setImmediate(r));
function world(){
 const s={app:{globalData:{}},storage:new Map(),calls:[],nav:[],events:[],pages:[],modal:{confirm:false},modals:[],modalPromise:null};
 global.getApp=()=>s.app;global.getCurrentPages=()=>s.pages;
 global.wx={getStorageSync:k=>s.storage.get(k)||'',setStorageSync:(k,v)=>s.storage.set(k,v),removeStorageSync:k=>s.storage.delete(k),
  getStorageInfoSync:()=>({keys:[...s.storage.keys()]}),getWindowInfo:()=>({windowHeight:700}),showLoading(){},hideLoading(){},showToast(){},
  showModal:o=>{s.modals.push(o);return s.modalPromise||Promise.resolve(s.modal);},nextTick:cb=>cb(),pageScrollTo(){},
  redirectTo:o=>s.nav.push({type:'redirect',url:o.url}),reLaunch:o=>s.nav.push({type:'reLaunch',url:o.url}),navigateTo:o=>s.nav.push({type:'push',url:o.url}),navigateBack:o=>s.nav.push({type:'back',delta:o.delta}),
  cloud:{callFunction:async o=>{s.calls.push(o);return s.handler(o.data,o.name);}}};
 for(const p of ['utils/session-state.js','utils/cloud.js','utils/nav.js'])delete require.cache[require.resolve(path.join(ROOT,p))];
 s.session=require(path.join(ROOT,'utils/session-state'));s.cloud=require(path.join(ROOT,'utils/cloud'));s.navApi=require(path.join(ROOT,'utils/nav'));
 s.session.beginRuntime(s.app);s.ok=d=>({result:{code:0,data:d}});s.fail=(code,message)=>({result:{code,message:message||code}});
 s.count=a=>s.calls.filter(c=>c.data.action===a).length;
 s.view=(identity=null,step,over={})=>Object.assign({contractRevision:'2.1-r4',selectedIdentity:identity,nextIdentity:identity,
  nextStep:step||(identity===null?'chooseIdentity':identity==='user'?'customerProfile':'ownerProfile'),routeState:identity===null?null:identity==='user'?'needsBinding':'needsActivation',
  personalProfile:{displayName:'',contactPhone:''},personalProfileVersion:1,onboardingVersion:1,identities:{user:{profileComplete:false,serviceDraft:{}},owner:{profileComplete:false,agentDraft:{}}},
  identityProfile:identity===null?null:identity==='user'?{shopName:'',shopAddress:''}:{tenantDisplayName:''}},over);
 s.short=(identity=null,step,over={})=>{const now=Date.now();return Object.assign(s.view(identity,step),{accountId:'r4-account',sessionToken:'r4-session',serverNowMs:now,
  expiresAt:now+7200000,sessionExpiresAt:now+7200000,contextExpiresAt:null,tenant:null,tenantDisplayName:null,persistentEnabled:false},over);};
 s.context=(role='user',over={})=>{const now=Date.now(),owner=role==='admin';return Object.assign({accountId:'r4-account',nextIdentity:owner?'owner':'user',identity:owner?'owner':'user',role,tenant:{tenantId:'tenant',memberId:'member'},
  tenantDisplayName:'测试代理',routeState:'ready',bindingVersion:1,contextVersion:1,contextToken:crypto.randomBytes(32).toString('base64url'),serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:now+600000},over);};
 s.current=s.view();s.handler=d=>{if(d.action==='loginOrRegister')return s.ok(s.short());if(d.action==='getOnboarding')return s.ok(s.current);return s.fail('SERVICE_UNAVAILABLE');};
 s.auth=async(identity=null,step,over={})=>{s.handler=d=>d.action==='loginOrRegister'?s.ok(s.short(identity,step,over)):d.action==='getOnboarding'?s.ok(s.current):s.fail('SERVICE_UNAVAILABLE');return s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()});};
 return s;
}
function component(s,opened=true){let def;global.Component=d=>{def=d;};const p=path.join(ROOT,'components/login-sheet/login-sheet.js');delete require.cache[require.resolve(p)];require(p);
 const c=Object.assign({data:structuredClone(def.data),triggerEvent:(name,data)=>s.events.push({name,data})},def.methods);
 c.setData=x=>Object.assign(c.data,x);def.lifetimes.attached.call(c);c.__def=def;
 if(opened){c.data.visible=true;c.data.phone='13800138000';}return c;}
function page(s,name,query={},load=true){let def;global.Page=d=>{def=d;};const p=path.join(ROOT,name);delete require.cache[require.resolve(p)];require(p);
 const q=Object.assign({},def,{data:structuredClone(def.data||{})});q.setData=x=>Object.assign(q.data,x);q.selectComponent=()=>s.sheet;
 if(load&&q.onLoad)q.ready=Promise.resolve(q.onLoad(query));return q;}
function password(c){c.setMode('password');c.onPhoneInput({detail:{value:'13800138000'}});c.onLoginIdInput({detail:{value:'13800138000'}});c.onPasswordInput({detail:{value:'Passw0rd!2345'}});}
async function seedCode(s,c){s.handler=d=>d.action==='sendCode'?s.ok({challengeId:'real-fixture-challenge',retryAfterSeconds:60}):s.fail('SERVICE_UNAVAILABLE');await c.onSendCode();c.onCodeInput({detail:{value:'123456'}});}
function resumeState(identity,state){return {state,selectedIdentity:identity,grantId:state==='synchronized'?'g-fixture-'+identity:null};}
test('R4-N01','单入口十连点只打开一个真实组件',async()=>{const s=world();s.sheet=component(s,false);const p=page(s,'pages/index/index.js');await p.ready;
 s.sheet.triggerEvent=(name,data)=>{s.events.push({name,data});p.onSheetVisibility({detail:data});};await Promise.all(Array.from({length:10},()=>p.onLogin()));
 assert.strictEqual(s.events.filter(x=>x.data.visible).length,1);assert.strictEqual(s.nav.length,0);assert.strictEqual((read('pages/index/index.wxml').match(/bindtap="onLogin"/g)||[]).length,1);s.sheet.close();});
test('R4-N08/N21','客户页原页登录成功不二次redirect',()=>{const s=world(),c=component(s);s.pages=[{route:'pages/user/request/request'}];c.showOutcome({url:'/pages/user/request/request'});assert.strictEqual(s.nav.length,0);assert.strictEqual(c.data.visible,false);});
test('R4-N02','默认SMS主按钮及三次级顺序，无注册二级表单',()=>{const s=world(),c=component(s);assert.strictEqual(c.data.mode,'sms');const x=read('components/login-sheet/login-sheet.wxml');
 assert(x.includes('验证并继续'));assert(x.indexOf('>微信授权</button>')<x.indexOf('>密码登录</button>'));assert(x.indexOf('>密码登录</button>')<x.indexOf('>注册账号</button>'));
 assert(x.indexOf('>找回密码</button>')>x.indexOf('wx:elif="{{mode === \'password\'}}"'),'找回密码仅在密码区');assert(x.indexOf('>注册账号</button>')>x.indexOf('login-sheet__links'));
 const register=read('pages/account/register/register.wxml');assert(register.includes('data-field="username"')&&register.includes('checkbox value="accepted"'),'独立注册页为真实表单');});
test('R4-N03','十轮切换保手机号/倒计时，密码验证码清0',async()=>{const s=world(),c=component(s);await seedCode(s,c);const seconds=c.data.retrySeconds;
 for(let i=0;i<10;i++)for(const m of ['password','wechat','sms']){c.onPasswordInput({detail:{value:'private-secret'}});c.onCodeInput({detail:{value:'123456'}});c.setMode(m);assert.strictEqual(c._secrets.password,'');assert.strictEqual(c._secrets.code,'');assert.strictEqual(c.data.phone,'13800138000');assert(c.data.retrySeconds>=seconds-1);}
 c.close();c.open();assert(c.data.retrySeconds>=seconds-1);c.close();assert.strictEqual(s.count('sendCode'),1);});
test('R4-N04/N05','CSS数值与42注册同序静态门槛；不冒充微信量测',()=>{const css=read('components/login-sheet/login-sheet.wxss');for(const value of ['20px 20px','0 16px','font-size:16px','min-height:54px','min-height:44px'])assert(css.includes(value));
 const routes=JSON.parse(read('app.json')).pages;assert.strictEqual(routes.length,42);assert.deepStrictEqual(require(path.join(ROOT,'utils/config')).NAV.registeredPages,routes);assert.strictEqual(routes[41],'pages/account/onboarding/onboarding');});
test('R4-N06','键盘只改可用高度，主按钮在内部滚动区；原生行为待W',()=>{const s=world(),c=component(s);c.onKeyboard({detail:{height:400}});assert(c.data.scrollHeight>0&&c.data.scrollHeight<255);const x=read('components/login-sheet/login-sheet.wxml');
 assert(x.includes('overlay="{{true}}"')&&x.includes('catchtouchmove="stopTouch"'));assert(x.indexOf('bindtap="onSubmit"')>x.indexOf('<scroll-view'));assert(x.indexOf('bindtap="onSubmit"')<x.indexOf('</scroll-view>'));});
test('R4-N03/N07','发码/认证十连点各一请求，切方式不并行第二认证',async()=>{const s=world(),c=component(s);let release;s.handler=()=>new Promise(r=>{release=r;});
 const sends=Array.from({length:10},()=>c.onSendCode());await turn();assert.strictEqual(s.count('sendCode'),1);release(s.ok({challengeId:'fixture-challenge',retryAfterSeconds:60}));await Promise.all(sends);
 c.onPhoneInput({detail:{value:'13900139000'}});assert.strictEqual(c.data.notice,'');c.setData({notice:'验证码已发送'});s.handler=()=>s.fail('SERVICE_UNAVAILABLE');await c.onSendCode();assert.strictEqual(c.data.notice,'','新发送失败不沿用旧号码已发送提示');
 password(c);s.handler=()=>new Promise(r=>{release=r;});const attempts=Array.from({length:10},()=>c.onSubmit());await turn();assert.strictEqual(s.count('passwordLogin'),1);
 c.setMode('wechat');await c.onSubmit();assert.strictEqual(s.count('loginOrRegister'),0);release(s.ok(s.short()));await Promise.all(attempts);assert.strictEqual(s.nav.length,0);assert(!s.session.authState().sessionToken);});
for(const code of ['NETWORK_ERROR','ACCOUNT_DISABLED','VERSION_CONFLICT','AUTH_FAILED'])test('R4-N07','密码失败清秘密 '+code,async()=>{const s=world(),c=component(s);password(c);let sent;
 s.handler=d=>{sent=d.password;return s.fail(code);};const work=c.onSubmit();assert.strictEqual(c._secrets.password,'');await work;
 assert.strictEqual(sent,'Passw0rd!2345');assert.strictEqual(c._secrets.password,'');assert.strictEqual(c.data.phone,'13800138000');assert.strictEqual(s.nav.length,0);assert(!JSON.stringify([...s.storage]).includes('Passw0rd'));});
for(const action of ['close','system-container-leave','switch','detach','logout','replace-account'])test('R4-N07/N34','在途认证失效 '+action,async()=>{const s=world(),c=component(s);password(c);let release;
 s.handler=()=>new Promise(r=>{release=r;});const work=c.onSubmit();await turn();
 if(action==='close')c.close();else if(action==='system-container-leave')c.onContainerLeave();else if(action==='switch')c.setMode('sms');else if(action==='detach')c.__def.lifetimes.detached.call(c);
 else if(action==='logout')await s.session.logoutAccount();else{ s.session.beginRuntime(s.app);s.app.globalData.auth={accountId:'new-account',sessionToken:'new-session'};}
  release(s.ok(s.short()));await work;assert.notStrictEqual(s.session.authState().sessionToken,'r4-session');assert.strictEqual(s.nav.length,0);assert.strictEqual(c._secrets.password,'');assert.strictEqual(c._secrets.code,'');});
test('R4-N08','旧两跳板恶意query/十次重复只消费一次，无任意落地',async()=>{for(const name of ['login','register']){const s=world(),q={returnUrl:'/pages/finance/summary/summary',role:'admin',tenant:'foreign',open:'1'};
  if(name==='login'){
   const p=page(s,'pages/account/'+name+'/'+name+'.js',q);for(let i=0;i<10;i++)p.onLoad(q);
   assert.deepStrictEqual(s.nav,[{type:'reLaunch',url:'/pages/index/index'}]);const intent=s.navApi.consumeEntryIntent();assert(intent&&intent.open);assert(!('role'in intent)&&!('returnUrl'in intent));assert.strictEqual(s.navApi.consumeEntryIntent(),null);
   const s2=world();s2.pages=[{route:'pages/index/index'},{route:'pages/account/'+name+'/'+name}];page(s2,'pages/account/'+name+'/'+name+'.js',q);assert.deepStrictEqual(s2.nav,[{type:'back',delta:1}]);
   for(const reason of ['__proto__','constructor','toString']){const sx=world();page(sx,'pages/account/'+name+'/'+name+'.js',{...q,reason});assert.strictEqual(sx.navApi.consumeEntryIntent().notice,'');}
  }else{
   s.handler=d=>d.action==='getRegistrationOptions'?s.ok({contractRevision:'ae-20261029-v1',username:{min:2,max:24,pattern:'^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$',caseSensitive:false},password:{min:6,max:64},terms:{available:false,termsVersion:null,termsText:null,privacyVersion:null,privacyText:null},methods:{username:{available:false,reason:'CONFIG_MISSING'},phoneCode:{available:false,reason:'CONFIG_MISSING'},wechat:{available:false,reason:'CONFIG_MISSING'}}}):s.fail('SERVICE_UNAVAILABLE');
   const p=page(s,'pages/account/'+name+'/'+name+'.js',q);await p.ready;assert.deepStrictEqual(s.nav,[]);assert.strictEqual(s.count('getRegistrationOptions'),1);assert(!('role'in s.calls[0].data)&&!('returnUrl'in s.calls[0].data));assert.strictEqual(s.navApi.consumeEntryIntent(),null);
  }
 }});
test('R4-N08','跳板恢复失败仍开层；组件晚于onLoad就绪只消费一次',async()=>{const s=world();s.navApi.entryBridge({}, {reason:'expired'});s.nav=[];
 s.app.globalData.auth={sessionToken:'invalid',accountId:'old',nextIdentity:'user'};s.handler=()=>s.fail('UNAUTHORIZED');const p=page(s,'pages/index/index.js');await p.ready;assert(p._openPending);assert(!p.data.loading);
 s.sheet=component(s,false);s.sheet.triggerEvent=(name,data)=>{s.events.push({name,data});p.onSheetVisibility({detail:data});};p.onReady();p.onReady();
 assert.strictEqual(s.events.filter(e=>e.data.visible).length,1);assert.strictEqual(s.sheet.data.mode,'sms');assert(s.sheet.data.notice.includes('失效'));assert.strictEqual(s.nav.length,0);s.sheet.close();});
test('R4-N18/N23','严格null基础会话不默认user、不持久、不发业务请求',async()=>{const s=world();const out=await s.auth();assert.strictEqual(out.contextReady,false);assert(out.url.endsWith('/identity/identity'));
 const a=s.session.authState();for(const key of ['selectedIdentity','nextIdentity','routeState','contextExpiresAt'])assert.strictEqual(a[key],null);
 assert.strictEqual(s.count('enableDeviceResume'),0);assert.strictEqual(s.count('refreshContext'),0);assert(!s.session.contextReady());
 await assert.rejects(()=>s.cloud.call('oilRequest',{action:'list',contextToken:'forged',role:'admin'}),e=>e.code==='ONBOARDING_REQUIRED');assert.strictEqual(s.count('list'),0);
 const p=page(s,'pages/account/identity/identity.js');await p.ready;assert.strictEqual(p.data.selected,'');await p.onContinue();assert.strictEqual(s.count('selectEntryIdentity'),0);
 p.onPickUser();s.handler=d=>{assert.strictEqual(d.action,'selectEntryIdentity');assert.strictEqual(d.expectedOnboardingVersion,1);s.current=s.view('user',null,{onboardingVersion:2});return s.ok(s.current);};await p.onContinue();
 assert.strictEqual(s.count('selectEntryIdentity'),1);assert(s.nav.at(-1).url.endsWith('/onboarding/onboarding'));assert(!s.session.contextReady());});
test('R4-N18/N19','客户/老板只保存对应字段、双CAS、十连点一次',async()=>{for(const identity of ['user','owner']){const s=world();s.current=s.view(identity,null,{personalProfile:{displayName:'已有称呼',contactPhone:''}});await s.auth(identity);
 s.handler=d=>d.action==='getOnboarding'?s.ok(s.current):s.fail('SERVICE_UNAVAILABLE');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;assert(p.data.loaded);assert.strictEqual(p.data.displayName,'已有称呼');
 p.setData({displayName:'  称呼😀  ',contactPhone:'',shopName:'门店😀',shopAddress:'地址',tenantDisplayName:'代理😀'});let sent;
 s.handler=d=>{if(d.action==='completeIdentityProfile'){sent=d;s.current=s.view(identity,identity==='user'?'bindAgent':'activateOwner',{personalProfile:d.personalProfile,personalProfileVersion:2,onboardingVersion:2,identityProfile:d.identityProfile});return s.ok(s.current);}return s.fail('SERVICE_UNAVAILABLE');};
 await Promise.all(Array.from({length:10},()=>p.onSave()));assert.strictEqual(s.count('completeIdentityProfile'),1);assert.strictEqual(sent.expectedPersonalVersion,1);assert.strictEqual(sent.expectedOnboardingVersion,1);
 assert.deepStrictEqual(Object.keys(sent.identityProfile).sort(),identity==='user'?['shopAddress','shopName']:['tenantDisplayName']);assert.strictEqual(sent.personalProfile.displayName,'称呼😀');assert(!('role'in sent));assert(!s.session.contextReady());assert.strictEqual(s.nav.length,0);
 }});
test('R4-N18/N19','Unicode上下边界与选填手机校验均不发错请求',async()=>{for(const identity of ['user','owner']){const s=world();s.current=s.view(identity);await s.auth(identity);const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;
 for(const bad of [{displayName:''},{displayName:'😀'.repeat(51)},{displayName:'称呼',contactPhone:'123'},{displayName:'称呼',contactPhone:'',shopName:'😀'.repeat(31),tenantDisplayName:'😀'.repeat(51)}]){p.setData(bad);await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),0);assert(p.data.errorMessage);}
 p.setData({displayName:'😀'.repeat(50),contactPhone:'',shopName:'😀'.repeat(30),shopAddress:'😀'.repeat(61),tenantDisplayName:'😀'.repeat(50)});if(identity==='user'){await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),0);}p.setData({shopAddress:'😀'.repeat(60)});
 s.handler=d=>s.fail('VERSION_CONFLICT');await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),1);assert(p.data.conflict);}});
test('R4-N20/N21','已保存步骤重入不重复资料；基础账号返回入口不循环',async()=>{const s=world();s.current=s.view('user','bindAgent',{identities:{user:{profileComplete:true},owner:{profileComplete:false}}});await s.auth('user','bindAgent');
 assert(!s.session.contextReady());assert.strictEqual(s.count('completeIdentityProfile'),0);assert.strictEqual(s.nav.length,0);
 const t=world();await t.auth();t.navApi.returnToEntry();t.nav=[];const p=page(t,'pages/index/index.js');await p.ready;assert.strictEqual(t.nav.length,0);assert(!p.data.loading);await p.onLogin();assert(t.nav.at(-1).url.endsWith('/identity/identity'));});
test('R4-N21/N25','客户页冷启动凭设备材料恢复；已注册待绑定不回入口；无会话在原页开登录',async()=>{
 const direct=world();direct.app.globalData.auth=Object.assign(direct.short('user','bindAgent'),{entryFoundation:true,nextStep:'bindAgent',selectedIdentity:'user',routeState:'needsBinding'});
 const p=page(direct,'pages/user/request/request.js');await p.ready;assert.strictEqual(direct.nav.length,1);assert(direct.nav[0].url.endsWith('/bind/bind'));

 const cold=world();cold.storage.set('auth:device-resume:v1',{grantId:'grant-cold-request',deviceToken:'a'.repeat(64),revokeSecret:'b'.repeat(64)});cold.session.beginRuntime(cold.app);
 cold.handler=data=>{const now=Date.now();if(data.action==='resumeDevice')return cold.ok({contractRevision:'2.1',accountId:'r4-account',nextIdentity:'user',routeState:'needsBinding',bindingVersion:1,sessionToken:'resumed-request-session',serverNowMs:now,sessionExpiresAt:now+7200000,expiresAt:now+7200000,contextExpiresAt:null});if(data.action==='refreshContext'){const v=cold.context('user',{identity:'account',role:null,tenant:null,tenantDisplayName:null,routeState:'needsBinding',nextIdentity:'user',needsBinding:true,needsActivation:false});delete v.sessionToken;return cold.ok(v);}return cold.fail('SERVICE_UNAVAILABLE');};
 const restored=page(cold,'pages/user/request/request.js');await restored.ready;assert.deepStrictEqual(cold.calls.map(c=>c.data.action),['resumeDevice','refreshContext']);assert.strictEqual(cold.nav.length,0);assert.strictEqual(cold.session.isBrowsing(),true);assert.strictEqual(restored.data.browseMode,true);

 const empty=world();const idle=page(empty,'pages/user/request/request.js');await idle.ready;let opens=0;idle.selectComponent=id=>id==='#login-sheet'?{open(){opens+=1;}}:null;await idle.onEnter();assert.strictEqual(opens,1);assert.strictEqual(empty.nav.length,0);
});
test('R4-N20/N38','首次切另一身份读共享称呼，返回原身份重新服务端核实；失败不恢复缓存',async()=>{const s=world();s.session.applyContext(Object.assign(s.context(),{sessionToken:'original'}));
 s.handler=d=>d.action==='switchIdentity'?s.ok(Object.assign(s.short('owner'),{identityResume:resumeState('owner','profilePending')})):s.fail('SERVICE_UNAVAILABLE');const url=await s.session.switchAccountIdentity('owner');assert(url.endsWith('/onboarding/onboarding'));assert(!s.session.contextReady());
 s.current=s.view('owner',null,{personalProfile:{displayName:'共享称呼',contactPhone:''}});s.handler=d=>d.action==='getOnboarding'?s.ok(s.current):s.fail('NETWORK_ERROR');
 const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;assert.strictEqual(p.data.displayName,'共享称呼');assert.strictEqual(p.data.returnIdentity,'user');
 p.setData({tenantDisplayName:'未保存'});await p.onBack();assert.strictEqual(s.count('switchIdentity'),1);assert.strictEqual(p.data.tenantDisplayName,'未保存');
 s.modal={confirm:true};await p.onBack();assert.strictEqual(s.count('switchIdentity'),2);assert(!s.session.contextReady());assert.strictEqual(s.nav.length,0);assert.strictEqual(p.data.tenantDisplayName,'未保存');
 s.handler=d=>{assert.strictEqual(d.action,'switchIdentity');assert.strictEqual(d.identity,'user');return s.ok(Object.assign(s.context(),{sessionToken:'switched-back',identityResume:resumeState('user','synchronized')}));};await p.onBack();
 assert(s.session.contextReady());assert(s.nav.at(-1).url.endsWith('/request/request'));});
test('R4-N20/N38','基础资料切换失败后仍可核对原短会话，无业务权限恢复',async()=>{const s=world();s.current=s.view('owner');await s.auth('owner');s.handler=()=>s.fail('NETWORK_ERROR');
 await assert.rejects(()=>s.session.switchAccountIdentity('user'),e=>e.code==='NETWORK_ERROR');assert(!s.session.contextReady());s.handler=d=>d.action==='getOnboarding'?s.ok(s.current):s.fail('SERVICE_UNAVAILABLE');
 const view=await s.session.getEntryOnboarding();assert.strictEqual(view.selectedIdentity,'owner');assert.strictEqual(s.count('refreshContext'),0);});
test('R4-N18/N34','双CAS冲突保草稿/零自动重读；旧响应不能覆盖新账号',async()=>{const s=world();s.current=s.view('user');await s.auth('user');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;
 p.setData({displayName:'本地称呼',shopName:'本地门店'});const reads=s.count('getOnboarding');s.handler=()=>s.fail('VERSION_CONFLICT');await p.onSave();assert(p.data.conflict);assert.strictEqual(p.data.shopName,'本地门店');assert.strictEqual(s.count('getOnboarding'),reads);
 await p.onSave();assert.strictEqual(s.count('completeIdentityProfile'),1);assert(s.session.entryDraft().shopName==='本地门店');
 const t=world();t.current=t.view('user');await t.auth('user');let release;t.handler=()=>new Promise(r=>{release=r;});const pending=t.session.getEntryOnboarding();await turn();
 t.session.beginRuntime(t.app);t.app.globalData.auth={accountId:'new-account',sessionToken:'new-session'};release(t.ok(t.view('owner')));await assert.rejects(()=>pending,e=>e.code==='SESSION_CHANGED');assert.strictEqual(t.session.authState().accountId,'new-account');assert.deepStrictEqual(t.app.globalData.sessionDrafts,{});});
test('R4-N22/N35','旧五岗位继续原恢复链，有效context进/持久失败不假成功',async()=>{for(const role of ['user','staff','sales','finance','admin']){const s=world(),owner=role==='admin';
 s.handler=d=>d.action==='passwordLogin'?s.ok({contractRevision:'2.1',accountId:'r4-account',sessionToken:'old-short',nextIdentity:owner?'owner':'user',expiresAt:Date.now()+7200000}):d.action==='refreshContext'?s.ok(s.context(role)):s.fail('SERVICE_UNAVAILABLE');
 const c=component(s);password(c);await c.onSubmit();assert(s.session.contextReady());assert.strictEqual(s.session.authState().role,role);assert.strictEqual(s.count('selectEntryIdentity'),0);assert.strictEqual(s.count('completeIdentityProfile'),0);
 assert.strictEqual(s.session.persistenceStatus().state,'needsRetry');assert.strictEqual(s.nav.length,1);assert(s.session.resumeNotice().visible);}});
test('R4-N35','短会话2h/RTT不延长，快慢钟不直接比较服务器绝对时间',async()=>{const real=Date.now;let now=1800000000000;Date.now=()=>now;
 try{const s=world();s.handler=async()=>{const r=s.short(null,null,{serverNowMs:now-300000,sessionExpiresAt:now-300000+7200000,expiresAt:now-300000+7200000});now+=1000;return s.ok(r);};
 await s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()});now=1800000000000+7199999;assert((await s.session.ensureContext()).onboardingRequired);now++;
 await assert.rejects(()=>s.session.ensureContext(),e=>e.code==='UNAUTHORIZED');assert.strictEqual(s.count('enableDeviceResume'),0);
 }finally{Date.now=real;}});
test('R4-N36','旧微信未知账号仍拒绝直接进入，旧失scope不泛化成null基础会话',async()=>{const s=world();s.handler=()=>s.ok({contractRevision:'2.1',needsRegistration:true,needsProfile:true});const old=await s.session.authenticate('wechatLogin',{});assert(old.needsRegistration);assert.strictEqual(s.count('enableDeviceResume'),0);
 s.handler=()=>s.ok(s.short(null,null,{contractRevision:'2.1'}));await assert.rejects(()=>s.session.authenticate('passwordLogin',{}),e=>e.code==='CONTRACT_MISSING');assert(!s.session.contextReady());});
for(const field of ['nextIdentity','routeState','selectedIdentity'])test('R4-N23/N39','null响应字段畸形拒绝 '+field,async()=>{const s=world();s.handler=()=>s.ok(s.short(null,null,{[field]:'user'}));await assert.rejects(()=>s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()}),e=>e.code==='CONTRACT_MISSING');assert.strictEqual(s.count('enableDeviceResume'),0);assert(!s.session.contextReady());});
for(const code of ['REGISTRATION_UNAVAILABLE','CONSENT_REQUIRED','SERVICE_UNAVAILABLE','INVALID_PARAM','AUTH_RESULT_UNKNOWN'])test('R4-N39','缺条款/SMS/旧云/未知响应如实拒绝 '+code,async()=>{const s=world(),c=component(s);s.handler=()=>s.fail(code);await c.onWechatLogin();assert(c.data.errorMessage);assert.strictEqual(s.nav.length,0);assert.strictEqual(s.count('register')+s.count('wechatRegister'),0);assert.strictEqual(s.calls.length,1);
 assert.strictEqual(c.data.termsAvailable,false);assert(!s.calls[0].data.registrationConsent);assert(!s.session.authState().sessionToken);});
test('R4-N37','秘密只在本次输入/请求，成功后页面data无令牌/密码/验证码，草稿无秘密',async()=>{const s=world(),c=component(s);await seedCode(s,c);s.handler=()=>s.ok(s.short());await c.onSubmit();
 assert.strictEqual(c._secrets.password,'');assert.strictEqual(c._secrets.code,'');assert(!JSON.stringify(c.data).includes('r4-session'));assert(!JSON.stringify([...s.storage]).includes('123456'));assert.deepStrictEqual(s.app.globalData.sessionDrafts,{});});
test('R4-N34/N38','资料读取失败禁止空覆盖；在途保存退出迟到0回写/导航',async()=>{const s=world();await s.auth('user');s.handler=()=>s.fail('NETWORK_ERROR');const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;await p.onSave();assert(!p.data.loaded);assert.strictEqual(s.count('completeIdentityProfile'),0);
 const t=world();t.current=t.view('user');await t.auth('user');const q=page(t,'pages/account/onboarding/onboarding.js');await q.ready;q.setData({displayName:'称呼',shopName:'门店'});let release;t.handler=d=>d.action==='logout'?t.ok({}):new Promise(r=>{release=r;});
 const work=q.onSave();await turn();await t.session.logoutAccount();release(t.ok(t.view('user','bindAgent',{personalProfileVersion:2,onboardingVersion:2})));await work;assert.strictEqual(t.nav.length,0);assert(!t.session.authState().sessionToken);assert.deepStrictEqual(t.app.globalData.sessionDrafts,{});});
test('R4-N18/N19/N21','联合B候选实调用：既有基础账号无前端条款同意→选择→双CAS→权威account上下文',async()=>{
 const nativeNow=Date.now;
 try{
  const b=require('./run-r4-entry-auth');
  for(const identity of ['user','owner']){
   b.reset();await b.newAccount();const s=world();s.handler=async(d,name)=>{assert.strictEqual(name,'authAccount');return {result:await b.auth.main(d)};};
   const c=component(s);await c.onWechatLogin();assert.strictEqual(b.rows('accounts').length,1);assert.strictEqual(b.rows('users').length,0);assert.strictEqual(b.rows('owner_entitlements').length,0);
   assert.strictEqual(s.session.authState().selectedIdentity,null);assert.strictEqual(s.count('enableDeviceResume'),0);
   s.nav=[];const pick=page(s,'pages/account/identity/identity.js');await pick.ready;identity==='user'?pick.onPickUser():pick.onPickOwner();await pick.onContinue();
   assert(s.nav.at(-1).url.endsWith('/onboarding/onboarding'));const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;assert(p.data.loaded);
   p.setData({displayName:'联合本地称呼',contactPhone:'',shopName:'联合门店',shopAddress:'本地地址',tenantDisplayName:'联合代理'});await p.onSave();
   assert.strictEqual(s.count('completeIdentityProfile'),1);const req=s.calls.find(c=>c.data.action==='completeIdentityProfile').data;
   assert.strictEqual(req.expectedPersonalVersion,1);assert.strictEqual(req.expectedOnboardingVersion,2);assert(s.session.contextReady());
   assert.strictEqual(s.session.authState().identity,'account');assert.strictEqual(s.session.authState().role,null);assert.strictEqual(s.session.authState().tenant,null);
   assert(s.nav.at(-1).url.endsWith(identity==='user'?'/bind/bind':'/activation/activation'));const account=b.rows('accounts')[0];assert.strictEqual(account.personalProfileVersion,2);assert.strictEqual(account.onboarding.version,3);
   assert.strictEqual(s.session.authState().entryFoundation,false,'采用权威context后退出短基础分支');
   const reads=s.count('getOnboarding');const nextPick=page(s,'pages/account/identity/identity.js');await nextPick.ready;assert(!nextPick.data.loading);assert.strictEqual(s.count('getOnboarding'),reads,'已有context不再受旧基础token时钟阻挡切身份');
   assert.strictEqual(b.rows('users').length,0);assert.strictEqual(b.rows('tenant_memberships').length,0);assert.strictEqual(b.rows('owner_entitlements').length,0);
  }
 }finally{Date.now=nativeNow;}
});
test('R4-N18/N34','联合B候选真实双CAS冲突：另一设备更新后本地输入保留且不自动重读',async()=>{
 const nativeNow=Date.now;
 try{const b=require('./run-r4-entry-auth');b.reset();await b.newAccount();const s=world();s.handler=async d=>({result:await b.auth.main(d)});
  await s.session.authenticate('loginOrRegister',{method:'wechat',clientRequestId:s.session.requestId()});await s.session.selectEntryIdentity('user',1,s.session.requestId());
  const p=page(s,'pages/account/onboarding/onboarding.js');await p.ready;p.setData({displayName:'本地未覆盖',shopName:'本地门店'});
  const a=s.session.authState();const external=await b.call('completeIdentityProfile',{sessionToken:a.sessionToken,identity:'user',personalProfile:{displayName:'另设备',contactPhone:''},identityProfile:{shopName:'另一门店',shopAddress:''},expectedPersonalVersion:1,expectedOnboardingVersion:2,clientRequestId:b.key()});assert.strictEqual(external.code,0);
  const reads=s.count('getOnboarding');await p.onSave();assert(p.data.conflict);assert.strictEqual(p.data.displayName,'本地未覆盖');assert.strictEqual(s.count('getOnboarding'),reads);assert.strictEqual(b.rows('accounts')[0].personalProfile.displayName,'另设备');
 }finally{Date.now=nativeNow;}
});
async function run(){for(const t of tests){try{await t.fn();results.push({id:t.id,title:t.title,status:'PASS',layer:'L'});}catch(e){results.push({id:t.id,title:t.title,status:'FAIL',layer:'L',error:e.message});}}
 const fail=results.filter(r=>r.status==='FAIL').length;for(const r of results)console.log(r.status+' '+r.id+' '+r.title+(r.error?' :: '+r.error:''));console.log('R4_ENTRY_PAGES PASS='+ (results.length-fail)+' FAIL='+fail);
 const at=process.argv.indexOf('--emit');if(at>=0){const dir=path.resolve(ROOT,process.argv[at+1]);assert(dir.startsWith(path.join(ROOT,'output/jade-v2-1/R4/A/A01/implementation')+path.sep));fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'r4-entry-pages.json'),JSON.stringify({pass:results.length-fail,fail,results,notVerified:['W','CLOUD','C-I','D-A','D-I']},null,2)+'\n');}process.exitCode=fail?1:0;}
if(require.main===module)run().catch(e=>{console.error('R4_PAGE_RUNNER_ERROR '+e.message);process.exitCode=1;});
module.exports={world,component,page,run};
