'use strict';
// R2专项：真实源码+wx契约替身，全部仅L层；不加载云函数、不证明W/CLOUD/设备。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const ROOT = path.resolve(__dirname, '../../..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const token = () => crypto.randomBytes(32).toString('base64url');
const tests = [], results = [];
function test(caseId, scenario, fn) { tests.push({ caseId, scenario, fn }); }
function world() {
  const s = { app: { globalData: {} }, storage: new Map(), calls: [], nav: [], handler: null };
  global.getApp = () => s.app; global.getCurrentPages = () => [];
  global.wx = { getStorageSync: k => s.storage.get(k) || '', setStorageSync: (k,v) => s.storage.set(k,v), removeStorageSync: k => s.storage.delete(k),
    getStorageInfoSync: () => ({ keys: [...s.storage.keys()] }), showLoading() {}, hideLoading() {}, showToast() {},
    showModal: () => Promise.resolve({ confirm: false }), nextTick: cb => cb(), pageScrollTo() {},
    redirectTo: o => s.nav.push(o.url), navigateTo: o => s.nav.push(o.url), navigateBack() {},
    cloud: { callFunction: async o => { s.calls.push(o); return s.handler(o); } } };
  for (const p of ['utils/session-state.js','utils/cloud.js']) delete require.cache[require.resolve(path.join(ROOT,p))];
  s.session = require(path.join(ROOT, 'utils/session-state.js')); s.cloud = require(path.join(ROOT,'utils/cloud.js'));
  s.session.beginRuntime(s.app);
  s.shape = (overrides = {}) => { const now=Date.now(); return Object.assign({ accountId: 'r2-account', nextIdentity: 'user', identity: 'user', routeState: 'ready', role: 'staff',
    tenant: { tenantId: 'r2-tenant', memberId: 'r2-member' }, tenantDisplayName: '测试代理', bindingVersion: 1, contextVersion: 1,
    contextToken: token(), sessionExpiresAt: now+3600000, contextExpiresAt: now+600000, expiresAt: now+3600000 }, overrides); };
  s.refreshed = (overrides = {}) => { const now=Date.now(); return Object.assign(s.shape(), {serverNowMs:now,sessionExpiresAt:now+3600000,contextExpiresAt:now+600000,expiresAt:now+3600000},overrides); };
  s.short = (overrides = {}) => { const now=Date.now(); return Object.assign({
    contractRevision:'2.1-r5', accountId:'r2-account', selectedIdentity:'user', nextIdentity:'user', nextStep:'ready', routeState:'ready',
    personalProfile:{displayName:'测试本人',contactPhone:'13800000000'}, personalProfileVersion:1, onboardingVersion:3,
    identities:{user:{profileComplete:true,serviceDraft:{shopName:'测试门店',shopAddress:'',contactPhone:''}},owner:{profileComplete:false,agentDraft:{tenantDisplayName:''}}},
    identityProfile:{shopName:'测试门店',shopAddress:''}, profileReady:true, profileDeferred:false, missingFields:[],
    sessionToken:token(), serverNowMs:now, sessionExpiresAt:now+7200000, expiresAt:now+7200000, contextExpiresAt:null,
    tenant:null, tenantDisplayName:null, persistentEnabled:false,
  }, overrides); };
  s.login = (overrides = {}) => { s.loginScope=Object.fromEntries(Object.entries(overrides).filter(([k])=>['role','identity','nextIdentity','tenant','routeState'].includes(k))); return s.session.applyContext(Object.assign(s.shape(), { sessionToken: token() }, overrides)); };
  s.ok = d => ({ result: { code: 0, data: d } });
  s.fail = code => ({ result: { code, message: code, retryable: false } });
  s.handler = o => s.ok(o.data.action === 'refreshContext' ? s.refreshed(s.loginScope) : {});
  s.sequence = expected => { const actual=s.calls.map(c=>c.data.action);assert.deepStrictEqual(actual,expected);console.log('TRACE R2 actions='+JSON.stringify(actual)); };
  s.prepare = async () => { await s.session.ensureContext();s.sequence(['refreshContext']);assert.strictEqual(s.calls.length,1);assert.strictEqual(s.count('switchIdentity'),0); };
  s.grant = () => s.storage.set('auth:device-resume:v1', { grantId: 'r2-grant', deviceToken: crypto.randomBytes(32).toString('hex'), revokeSecret: crypto.randomBytes(32).toString('hex') });
  s.count = action => s.calls.filter(c => c.data.action === action).length;
  return s;
}
// R4 迁移仅用于 N24 退役登录页，真实组件处理提交与秘密清理。
function loginSheet(s) {
  let def; global.Component=d=>{def=d;}; const p=path.join(ROOT,'components/login-sheet/login-sheet.js');delete require.cache[require.resolve(p)];require(p);
  const inst=Object.assign({data:structuredClone(def.data),triggerEvent(){}},def.methods);
  inst.setData=x=>Object.assign(inst.data,x);def.lifetimes.attached.call(inst);
  inst.setData({visible:true,mode:'wechatPhone',phone:'13800138000',termsAvailable:true,consentAccepted:true});return inst;
}

test('R2-N16', '20并发共一条恢复链，无递归', async () => {
  const s=world(); s.login({ contextExpiresAt: 0 });
  assert.strictEqual(typeof s.session.ensureContext,'function');
  const out=await Promise.all(Array.from({length:20},()=>s.session.ensureContext()));
  assert.strictEqual(s.count('refreshContext'),1); assert(out.every(x=>x.url===out[0].url));
});
test('R2-N15', '完成失败可被晚入口读取，明确重试才清除', async () => {
  const s=world();s.grant();s.handler=()=>s.fail('NETWORK_ERROR');
  await assert.rejects(()=>s.session.ensureContext(),e=>e.code==='NETWORK_ERROR');
  await assert.rejects(()=>s.session.ensureContext(),e=>e.code==='NETWORK_ERROR');assert.strictEqual(s.calls.length,1);
  s.handler=o=>s.ok(o.data.action==='resumeDevice'?Object.assign(s.shape(),{sessionToken:token()}):s.refreshed());
  assert((await s.session.ensureContext({retry:true})).url);assert.strictEqual(s.count('resumeDevice'),2);
});
test('R2-N17', '30001/30000/1/0ms与旧无期限内存', async () => {
  for(const remaining of [30001,30000,1,0,null]) { const s=world(); let now=Date.now();
    s.login({contextExpiresAt:undefined}); const realNow=Date.now;Date.now=()=>now;
    try{if(remaining!==null){await s.prepare();now+=600000-remaining;}await s.session.ensureContext();assert.strictEqual(s.count('refreshContext'),remaining===null||remaining===30001?1:2);s.sequence(Array(s.count('refreshContext')).fill('refreshContext'));}finally{Date.now=realNow;}
  }
});
test('R2-N23','9个允许动作精确匹配、鉴权恢复后最多2发',async()=>{
  const pairs=[['authAccount','getContext'],['userList','employeesV2'],['userList','employeeDetailV2'],['userList','list'],['oilRequest','list'],['oilRequest','stats'],['oilRequest','detailV2'],['ledgerBook','list'],['agentCode','pendingChanges']];
  for(const[name,action]of pairs){const s=world();s.login();await s.prepare();let n=0;s.handler=o=>o.data.action==='refreshContext'?s.ok(s.refreshed()):(++n===1?s.fail('CONTEXT_EXPIRED'):s.ok({}));
    await s.cloud.call(name,{action,schemaVersion:2,contextToken:s.session.authState().contextToken});assert.strictEqual(n,2);assert.strictEqual(s.count('refreshContext'),2);s.sequence(['refreshContext',action,'refreshContext',action]);}
});
test('R2-N23','getProfile仅合法context且无session字段可重试',async()=>{
  for(const mode of ['context','session','both','empty','undefined-session']){const s=world();s.login();await s.prepare();let sends=0;
    s.handler=o=>o.data.action==='refreshContext'?s.ok(s.refreshed()):(++sends===1?s.fail('UNAUTHORIZED'):s.ok({}));
    const d={action:'getProfile',schemaVersion:2};if(mode!=='session')d.contextToken=mode==='empty'?'':s.session.authState().contextToken;
    if(['session','both','undefined-session'].includes(mode))d.sessionToken=mode==='undefined-session'?undefined:s.session.authState().sessionToken;
    if(mode==='context')await s.cloud.call('authAccount',d);else await assert.rejects(()=>s.cloud.call('authAccount',d));
    assert.strictEqual(sends,mode==='context'?2:1);s.sequence(mode==='context'?['refreshContext','getProfile','refreshContext','getProfile']:['refreshContext','getProfile']);}
});
test('R2-N23','统计3项上下文失效统一恢复并只重发一次；用户新调用再次受控恢复',async()=>{
  for(const action of ['moneyOverview','customerOverview','customerRanking']){const s=world();s.login({contextExpiresAt:0});
    s.handler=o=>o.data.action==='refreshContext'?s.ok(s.refreshed()):s.fail('CONTEXT_EXPIRED');
    await assert.rejects(()=>s.cloud.call('statistics',{action,schemaVersion:2,contextToken:s.session.authState().contextToken}));
    assert.strictEqual(s.count('refreshContext'),2);assert.strictEqual(s.count(action),2);
    await assert.rejects(()=>s.cloud.call('statistics',{action,schemaVersion:2,contextToken:s.session.authState().contextToken}));assert.strictEqual(s.count(action),4);}
});
test('R2-N23','二次失败停止、网络/权限/游标/未知/业务写不重放',async()=>{
  for(const code of ['UNAUTHORIZED','NETWORK_ERROR','FORBIDDEN','CURSOR_EXPIRED']){const s=world();s.login();await s.prepare();s.handler=o=>o.data.action==='refreshContext'?s.ok(s.refreshed()):s.fail(code);
    await assert.rejects(()=>s.cloud.call('oilRequest',{action:'list'}));assert.strictEqual(s.count('list'),code==='UNAUTHORIZED'?2:1);s.sequence(code==='UNAUTHORIZED'?['refreshContext','list','refreshContext','list']:['refreshContext','list']);}
  for(const action of ['updateStatus','unknown',undefined]){const s=world();s.login();await s.prepare();s.handler=()=>s.fail('CONTEXT_EXPIRED');
    await assert.rejects(()=>s.cloud.call('oilRequest',{action,clientRequestId:'r2-business-original-key'}));assert.strictEqual(s.calls.length,2);s.sequence(['refreshContext',action]);}
});
test('R2-N25','browse-unbound认证专用通道续本人account，经营继续拒绝',async()=>{
  const s=world();s.login({identity:'account',nextIdentity:'user',routeState:'needsBinding',tenant:null,role:null,contextExpiresAt:0});
  s.session.browseUnbound();s.app.globalData.bindingPrompted=true;
  s.handler=()=>s.ok(s.refreshed({identity:'account',routeState:'needsBinding',role:null,tenant:null}));
  await s.session.ensureContext();assert(s.session.isBrowsing());assert(s.app.globalData.bindingPrompted);
  await assert.rejects(()=>s.cloud.call('oilRequest',{action:'list'}),e=>e.code==='BINDING_REQUIRED');assert.strictEqual(s.count('list'),0);
});
test('R2-N21','刷新途中切世代，迟到结果与原读均不发/不回写',async()=>{
  const s=world();s.login({contextExpiresAt:0});let release;s.handler=()=>new Promise(r=>{release=()=>r(s.ok(s.refreshed()));});
  const pending=s.cloud.call('oilRequest',{action:'list'});for(let i=0;i<8&&!release;i++)await Promise.resolve();
  s.session.beginRuntime(s.app);release();await assert.rejects(()=>pending,e=>e.code==='SESSION_CHANGED');assert.strictEqual(s.count('list'),0);
});
test('R2-N24','〔R3迁移〕启用失败但有效context：自动进入、持久提示、不切身份',async()=>{
  const s=world();s.handler=o=>{
    if(o.data.action==='wechatLogin')return s.ok(Object.assign(s.shape(),{sessionToken:token()}));
    if(o.data.action==='enableDeviceResume')return s.fail('SERVICE_UNAVAILABLE');
    if(o.data.action==='refreshContext')return s.ok(s.refreshed());
    return s.ok({});
  };
  const out=await s.session.authenticate('wechatLogin',{});
  assert(out.url);assert.strictEqual(out.deviceResumeEnabled,false);assert(s.session.contextReady());
  assert.strictEqual(s.session.persistenceStatus().state,'needsRetry');assert(s.session.resumeNotice().visible);
  assert.strictEqual(s.count('switchIdentity'),0);
});
test('R2-N10','入口一个登录注册按钮、无加载可点闪现',()=>{
  const xml=read('pages/index/index.wxml');assert.strictEqual((xml.match(/bindtap="onLogin"/g)||[]).length,1);assert(!xml.includes('bindtap="onRegister"'));assert(xml.includes('登录 / 注册'));
  assert(read('pages/account/login/login.js').includes('nav.entryBridge'));assert(read('pages/index/index.wxml').includes('<login-sheet'));assert(!read('pages/account/login/login.wxml').includes('未注册会引导到手机号注册'));
});
test('R2-N07','管理工具6/5完整顺序、我的独立',()=>{
  const xml=read('pages/admin/users/users.wxml');const markers=['customer-list-entry','coupon-issue-entry','books-entry','agent-code-entry','unit-settings-entry','agent-change-entry'];
  let prev=-1;for(const m of markers){const i=xml.indexOf('data-part="'+m+'"');assert(i>prev);prev=i;}assert(xml.indexOf('manager-mine-entry')>xml.indexOf('</view>',prev));
});
test('R2-N08','我的4项且无经营单位/身份/退出，账号安全入口已删除',()=>{
  const xml=read('pages/common/mine/mine.wxml');assert(xml.includes('夜间模式'));assert(!xml.includes('账号安全')&&!xml.includes('迁移账号映射'));assert(!xml.includes('默认申报单位'));
});

function page(s, file) {
  let def; global.Page = d => { def = d; };
  const p = path.join(ROOT, file); delete require.cache[require.resolve(p)]; require(p);
  const inst = Object.assign({}, def, { data: structuredClone(def.data || {}), _unloaded: false });
  inst.setData = patch => { for (const[k,v]of Object.entries(patch)) { const parts=k.split('.');let o=inst.data;
    for(const name of parts.slice(0,-1))o=o[name]||(o[name]={});o[parts.at(-1)]=v; } };
  return inst;
}
function tree(file) {
  const root={tag:'root',attrs:{},children:[],parent:null},stack=[root];
  const re=/<!--[\s\S]*?-->|<\/?[\w-]+(?:\s+(?:[^"'<>]|"[^"]*"|'[^']*')*)?\/?>/g;
  for(const match of read(file).matchAll(re)) { const raw=match[0]; if(raw.startsWith('<!--'))continue;
    if(raw.startsWith('</')){stack.pop();continue;} const attrs={};for(const a of raw.matchAll(/([\w:.-]+)\s*=\s*["']([^"']*)["']/g))attrs[a[1]]=a[2];
    const n={tag:/^<([\w-]+)/.exec(raw)[1],attrs,children:[],parent:stack.at(-1)};n.parent.children.push(n);
    if(!raw.endsWith('/>'))stack.push(n);
  }
  return root;
}
function all(n) { return [n].concat(n.children.flatMap(all)); }
function value(text, scope) { if(!text)return text;return text.replace(/{{([\s\S]*?)}}/g,(_,exp)=>String(Function('s','with(s){return ('+exp+')}')(scope))); }
function dataset(n,scope) { return Object.fromEntries(Object.entries(n.attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),value(v,scope)])); }
function component(n, owner, scope) {
  let cfg;global.Component=d=>{cfg=d;};const p=path.join(ROOT,'components/tap-feedback/tap-feedback.js');delete require.cache[require.resolve(p)];require(p);
  const data=structuredClone(cfg.data);
  for(const[k,v]of Object.entries(cfg.properties))data[k]=v.value;
  for(const[k,v]of Object.entries(n.attrs)){const camel=k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());if(k==='silent-long-press')data.silentLongPress=value(v,scope)==='true';if(k==='item-id')data.itemId=value(v,scope);}
  const c=Object.assign({},cfg.methods,{data,setData:p=>Object.assign(data,p),events:[]});
  c.triggerEvent=(name,detail)=>{c.events.push(name);const handler=n.attrs['bind:'+name];if(handler)owner[handler]({detail,currentTarget:{dataset:dataset(n,scope)}});};
  return c;
}
function dispatch(target,type,owner,comp,scope,xy={clientX:10,clientY:10}) {
  // target.dataset仅来自命中节点自身；不把父容器标记虚构到text/image。
  // mark 按微信规则从命中节点向上合并，可跨自定义组件边界；用于验证内部text/image命中。
  const mark={};
  for(let n=target;n;n=n.parent)for(const[k,v]of Object.entries(n.attrs))if(k.startsWith('mark:')){
    mark[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value(v,scope);
  }
  const e={target:{dataset:dataset(target,scope)},mark,touches:[xy],changedTouches:[xy],detail:{}};
  for(let n=target;n;n=n.parent) {
    if(n.tag==='tap-feedback'){const m={touchstart:'onTouchStart',touchmove:'onTouchMove',touchend:'onTouchEnd',touchcancel:'onTouchCancel'}[type];if(m)comp[m](e);return;}
    for(const prefix of ['catch','bind']){const name=n.attrs[prefix+type]||n.attrs[prefix+':'+type];if(name){owner[name](Object.assign({},e,{currentTarget:{dataset:dataset(n,scope)}}));if(prefix==='catch')return;}}
  }
}
function orders() {
  const s=world();s.login();const p=page(s,'pages/staff/requests/requests.js');
  const item={_id:'order-r2',nextValue:'accepted',nextLabel:'接单',terminal:false,status:'pending',shopText:'测试'};
  p.setData({list:[item],isStaff:true,canTerminate:true,loading:false,showListLoading:false,listFailed:false,listForbidden:false});p.pageScrollTop=321;p.loadList=async()=>{};
  const t=tree('pages/staff/requests/requests.wxml'),row=all(t).find(n=>n.attrs.class==='jade-order-row'),n=all(row).find(n=>n.tag==='tap-feedback'),scope={item,index:0},c=component(n,p,scope);
  return{s,p,item,row,n,scope,c};
}
test('R2-N01','员工排版/反馈/命中同一根；原热区与长名规则（静态）',()=>{
  const xml=read('pages/admin/users/users.wxml'),cmp=read('components/tap-feedback/tap-feedback.wxml');
  assert(xml.includes('row-class="jade-customers-row'));assert(xml.includes('row-layout="{{true}}"'));
  assert(cmp.includes('tap-feedback row-class'));assert(/\.jade-customers-row\s*{[^}]*min-height: 56px/.test(read('pages/admin/users/users.wxss')));
  assert(read('pages/admin/users/users.wxss').includes('overflow-wrap: anywhere'));
});
test('R2-N02','真实员工模板内层短按，10次只进一层；失败可再点',()=>{
  const s=world();s.login({role:'admin',identity:'owner',nextIdentity:'owner',tenant:{tenantId:'r2-tenant',memberId:null}});
  const p=page(s,'pages/admin/users/users.js');const item={rowKey:'member-ref',employeeRef:{kind:'member',id:'employee-r2'},name:'测试',roleText:'员工'};
  p.setData({employees:[item],hasEmployees:true,employeesLoading:false,employeesFailed:false});const t=tree('pages/admin/users/users.wxml'),n=all(t).find(n=>n.tag==='tap-feedback'),scope={item,index:0},c=component(n,p,scope),leaf=all(n).find(n=>n.tag==='text');
  for(let i=0;i<10;i++){dispatch(leaf,'touchstart',p,c,scope);dispatch(leaf,'touchend',p,c,scope);}
  assert.strictEqual(s.nav.length,1);assert(s.nav[0].includes('/staff-detail?employeeRef='));
  p._employeeNavLock=false;wx.navigateTo=o=>o.fail();dispatch(leaf,'touchstart',p,c,scope);dispatch(leaf,'touchend',p,c,scope);assert.strictEqual(p._employeeNavLock,false);
  wx.navigateTo=o=>s.nav.push(o.url);dispatch(leaf,'touchstart',p,c,scope);dispatch(leaf,'touchend',p,c,scope);assert.strictEqual(s.nav.length,2);
});
async function employeeWorld(capabilities={canChangeRole:true,canSetActive:true},syncState='ready',role='admin') {
  const s=world();s.login({role,identity:role==='admin'?'owner':'user',nextIdentity:role==='admin'?'owner':'user',tenant:{tenantId:'r2-tenant',memberId:role==='admin'?null:'finance-self'}});
  await s.prepare();
  const row={employeeRef:{kind:'member',id:'employee-r2'},memberId:'employee-r2',displayName:'测试',version:1,role:'staff',isActive:true,syncState,capabilities};
  s.handler=o=>s.ok(o.data.action==='employeeDetailV2'?row:{});const p=page(s,'pages/admin/staff-detail/staff-detail.js');return{s,p,row};
}
test('R2-N03','岗位/成员能力严格由服务端控制，财务/待同步不伪可点',async()=>{
  for(const [caps,sync,role]of [[{canChangeRole:true,canSetActive:true},'ready','admin'],[{canChangeRole:false,canSetActive:false},'ready','finance'],[{canChangeRole:true,canSetActive:true},'legacy-unmapped','admin']]){
    const{s,p}=await employeeWorld(caps,sync,role);await p.onLoad({employeeRef:JSON.stringify({kind:'member',id:'employee-r2'})});p.onOpenRoleSheet();
    assert.strictEqual(p.data.roleSheetShow,caps.canChangeRole&&sync==='ready'&&role==='admin');assert.strictEqual(p.data.canSetActive,caps.canSetActive&&sync==='ready');
    if(!p.data.canChangeRole)assert(p.data.roleHint);
    assert.strictEqual(s.count('setEmployeeRoleV2'),0);
  }
});
test('R2-N04','岗位保存网络失败保留选择/原键；手动再保存成功后读一次',async()=>{
  const{s,p,row}=await employeeWorld();await p.onLoad({employeeRef:JSON.stringify(row.employeeRef)});p.onOpenRoleSheet();p.onRolePick({currentTarget:{dataset:{value:'sales'}}});
  let writes=0;const keys=[];s.handler=o=>{if(o.data.action==='employeeDetailV2')return s.ok(row);keys.push(o.data.clientRequestId);writes++;if(writes===1)throw Object.assign(Error('network'),{code:'NETWORK_ERROR'});row.version++;row.role='sales';return s.ok({});};
  await p.onRoleSave();assert(p.data.roleSheetShow);assert.strictEqual(p.data.roleSheetPick,'sales');assert.strictEqual(writes,1);
  await p.onRoleSave();assert.strictEqual(writes,2);assert.strictEqual(keys[0],keys[1]);assert(!p.data.roleSheetShow);assert.strictEqual(s.count('employeeDetailV2'),2);assert(s.app.globalData.employeeScopeDirty);
});
test('R2-N05','成员取消写0；保存标dirty后返回列表只刷新一次',async()=>{
  const{s,p,row}=await employeeWorld();await p.onLoad({employeeRef:JSON.stringify(row.employeeRef)});let dialogs=0;p.openDialog=async()=>{dialogs++;return{confirm:false};};
  await Promise.all([p.onToggleActive(),p.onToggleActive()]);assert.strictEqual(dialogs,1);assert.strictEqual(s.count('setEmployeeActiveV2'),0);
  const list=page(s,'pages/admin/users/users.js');list.setData({identityReady:true});list.identityTicket=s.session.capture();let loads=0;list.loadAll=()=>loads++;
  s.app.globalData.employeeScopeDirty=true;list.onShow();list.onShow();assert.strictEqual(loads,1);
});
test('R2-N06','待同步/冲突员工前端查询不迁移；停用成员仍保留启用能力',async()=>{
  for(const sync of ['legacy-unmapped','conflict']){const{s,p,row}=await employeeWorld({canChangeRole:false,canSetActive:false},sync);await p.onLoad({employeeRef:JSON.stringify(row.employeeRef)});await p.onToggleActive();p.onRoleSave();assert(p.data.operateHint.includes('待同步'));assert.strictEqual(s.calls.length,2);s.sequence(['refreshContext','employeeDetailV2']);}
  const{s,p,row}=await employeeWorld();row.isActive=false;await p.onLoad({employeeRef:JSON.stringify(row.employeeRef)});assert(p.data.canSetActive);assert(p.data.dutyText.includes('独立老板资格'));
});
test('R2-N09','旧settings一次redirect、不压栈/不循环；失败有显式重试',async()=>{
  const s=world();s.login();const p=page(s,'pages/common/settings/settings.js');await p.onLoad();await p.routeToMine();assert.deepStrictEqual(s.nav,['/pages/common/mine/mine']);
  const w=world();w.grant();w.handler=()=>w.fail('NETWORK_ERROR');const failed=page(w,'pages/common/settings/settings.js');await failed.onLoad();assert(failed.data.loadError);assert.strictEqual(w.nav.length,0);
});
test('R2-N11','真实接单text/容器触摸链，10连点确认层1/nav0、取消写0',async()=>{
  for(const confirm of [false,true]){const{s,p,item,row,n,scope,c}=orders();await s.prepare();let release,dialogs=0;p.openDialog=()=>{dialogs++;return new Promise(r=>{release=r;});};
    const op=all(row).find(x=>x.attrs.catchtap==='onAdvance'),leaf=op.children.find(x=>x.tag==='text');assert.strictEqual(op.tag,'view');assert.strictEqual(all(n).includes(op),true);
    assert.strictEqual(op.attrs.catchtouchstart,undefined);assert.strictEqual(op.attrs.catchtouchend,undefined);assert.strictEqual(op.attrs.catchtouchcancel,undefined);
    assert.strictEqual(op.attrs['mark:tap-stop'],'{{true}}');assert.strictEqual(dataset(leaf,scope).tapStop,'true');
    for(let i=0;i<10;i++){dispatch(leaf,'touchstart',p,c,scope);dispatch(leaf,'touchend',p,c,scope);dispatch(leaf,'tap',p,c,scope);}
    assert.strictEqual(dialogs,1);assert.strictEqual(s.nav.length,0);assert.strictEqual(c.events.length,0);release({confirm});
    for(let i=0;i<20;i++)await Promise.resolve();assert.strictEqual(s.count('updateStatus'),confirm?1:0);assert.strictEqual(s.nav.length,0);assert.strictEqual(p.pageScrollTop,321);
  }
});
test('R2-N12','真实行空白/详情text/箭头10连点单层；弹窗锁期间导航0',()=>{
  for(const kind of ['blank','text','image']){const{s,p,row,n,scope,c}=orders();const op=all(row).find(x=>x.attrs.catchtap==='onDetail');const leaf=kind==='blank'?all(n).find(x=>String(x.attrs.class).includes('jade-order-row__body')):op.children.find(x=>x.tag===kind);
    assert.strictEqual(op.tag,'view');assert.strictEqual(all(n).includes(op),true);
    assert.strictEqual(op.attrs.catchtouchstart,undefined);assert.strictEqual(op.attrs.catchtouchend,undefined);assert.strictEqual(op.attrs.catchtouchcancel,undefined);
    for(let i=0;i<10;i++){dispatch(leaf,'touchstart',p,c,scope);dispatch(leaf,'touchend',p,c,scope);dispatch(leaf,'tap',p,c,scope);}assert.strictEqual(s.nav.length,1);
    p._detailNavigating=false;p._operationLock=true;dispatch(leaf,'tap',p,c,scope);assert.strictEqual(s.nav.length,1);
  }
});
test('R2-N13','真实终态绑定，500/1000ms长按四0；短按仍1层',()=>{
  for(const ms of [500,1000])for(const status of ['cancelled','terminated']){const{s,p,item,n,scope,c}=orders();item.terminal=true;item.status=status;c.data.silentLongPress=value(n.attrs['silent-long-press'],scope)==='true';
    const real=global.setTimeout,clear=global.clearTimeout;let fire;global.setTimeout=(f,d)=>{if(d===500)fire=f;return 1;};global.clearTimeout=()=>{};let vibrates=0;wx.vibrateShort=()=>vibrates++;
    try{dispatch(n,'touchstart',p,c,scope);fire();dispatch(n,'touchend',p,c,scope);assert.strictEqual(vibrates,0);assert.strictEqual(c.events.length,0);assert.strictEqual(s.calls.length,0);assert.strictEqual(s.nav.length,0);
      dispatch(n,'touchstart',p,c,scope);dispatch(n,'touchend',p,c,scope);assert.strictEqual(s.nav.length,1);}finally{global.setTimeout=real;global.clearTimeout=clear;}
  }
});
test('R2-N14','五岗位冷启动自动分流；普通恢复switchIdentity0',async()=>{
  const routes={user:'/pages/user/request/request',staff:'/pages/staff/requests/requests',sales:'/pages/sales/customers/customers',finance:'/pages/finance/summary/summary',admin:'/pages/finance/summary/summary'};
  for(const role of Object.keys(routes)){const s=world();s.grant();const over={role,identity:role==='admin'?'owner':'user',nextIdentity:role==='admin'?'owner':'user',tenant:{tenantId:'r2-tenant',memberId:role==='admin'?null:'r2-member'}};
    s.handler=o=>s.ok(o.data.action==='resumeDevice'?Object.assign(s.shape(over),{sessionToken:token()}):s.refreshed(over));const out=await s.session.ensureContext();assert.strictEqual(out.url,routes[role]);assert.strictEqual(s.count('switchIdentity'),0);}
});
function chart(width=375) {
  const s=world();s.login({role:'finance'});wx.getSystemInfoSync=()=>({windowWidth:width});const p=page(s,'pages/finance/ledger-stats/ledger-stats.js');p.seq={money:0,customers:0,ranking:0};
  p.scheduleCharts=()=>{};p.measureBarView=()=>{};p.bookId='work:r2-tenant';
  const ctx=new Proxy({measureText:t=>({width:String(t).length*11})},{get:(o,k)=>k in o?o[k]:()=>{}});
  return{s,p,ctx};
}
function bars(count,start='2025-01') {const stats=require(path.join(ROOT,'utils/statistics.js'));return Array.from({length:count},(_,i)=>({bucket:stats.shiftPeriod('month',start,i),occurred:true,partial:false,incomeCents:2000,expenseCents:1000}));}
test('R2-N26','四宽金额图首次/期间/账本归0，程序左缘追加0（L）',async()=>{
  for(const width of [320,375,390,430]){const{p}=chart(width);p.setData({periodType:'year',period:'2025'});p.installBarRows(bars(12),false);assert.strictEqual(p.data.barScrollLeft,0);let calls=0;p.monthRows=async()=>{calls++;return bars(6);};
    await p.onMoneyUpper();await p.onMoneyEarlier();assert.strictEqual(calls,0);p.onMoneyScroll({detail:{scrollLeft:100}});p.setData({period:'2024'});p.installBarRows(bars(12),false);assert.strictEqual(p.data.barScrollLeft,0);
    p.onMoneyScroll({detail:{scrollLeft:100}});p.bookId='other';p.installBarRows(bars(12),false);assert.strictEqual(p.data.barScrollLeft,0);}
});
test('R2-N27','普通同期间重绘/点读/onShow不夺用户位置',()=>{
  const{p}=chart();p.setData({periodType:'year',period:'2025'});const rows=bars(12);p.installBarRows(rows,false);p.onMoneyScroll({detail:{scrollLeft:123}});p.installBarRows(rows,false);assert.strictEqual(p.data.barScrollLeft,123);
  p.onShow();assert.strictEqual(p.data.barScrollLeft,123);
});
test('R2-N28','真实手势才追加且一次1；按实际轴宽日期锚点差≤1px，失败原图保留',async()=>{
  for(const width of [320,375,430]){const{p,ctx}=chart(width);p.setData({periodType:'year',period:'2025'});p.installBarRows(bars(8,'2025-05'),false);p.drawBars(ctx,p._barCanvasWidth,140);p.onMoneyScroll({detail:{scrollLeft:20}});
    let calls=0;p.monthRows=async()=>{calls++;return bars(4);};p.onMoneyGestureStart({touches:[{clientX:30,clientY:10}]});p.onMoneyGestureMove({touches:[{clientX:60,clientY:11}]});
    const request=p.onMoneyUpper();p.onMoneyUpper();p.onMoneyGestureEnd();await request;assert.strictEqual(calls,1);const anchor=p._pendingBarAnchor;p.drawBars(ctx,p._barCanvasWidth,140);
    const i=p.data.barRows.findIndex(r=>r.bucket===anchor.bucket),g=p.barGeom;assert(Math.abs(g.left+g.inset+(i+.5)*g.step-p.barScrollLeft-anchor.offset)<=1);
    const rows=p.data.barRows,left=p.barScrollLeft;p.monthRows=async()=>{throw Object.assign(Error('network'),{code:'NETWORK_ERROR'});};await p.onMoneyEarlierExplicit();assert.strictEqual(p.data.barRows,rows);assert.strictEqual(p.barScrollLeft,left);assert(p.data.barMoreError);
  }
});
test('R2-N29','原字号/色号和热区静态前提；不冒称四宽原生量测',()=>{
  for(const p of ['pages/common/mine/mine.wxss','pages/admin/users/users.wxss','pages/admin/staff-detail/staff-detail.wxss','pages/staff/requests/requests.wxss'])assert(!/font-size:.*(?:9px|10px)/.test(read(p)));
  assert(read('components/brand-mark/brand-mark.wxss').includes('font-size: 13px'));assert(read('components/brand-mark/brand-mark.wxss').includes('font-weight: 500'));
  assert(read('pages/common/mine/mine.wxss').includes('min-height: 44px'));
});
test('R2-N30','枚举全部7个tap-feedback消费方，兼容事件不删、不双绑导航',()=>{
  const files=[];function walk(dir){for(const e of fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())walk(p);else if(e.name.endsWith('.wxml')&&read(p).includes('<tap-feedback'))files.push(p);}}walk('pages');
  assert.strictEqual(files.length,7);const src=read('components/tap-feedback/tap-feedback.js');for(const e of ['activate','dbltap','press','longpress'])assert(src.includes("triggerEvent('"+e+"'"));
  for(const p of files)for(const n of all(tree(p)).filter(n=>n.tag==='tap-feedback'))assert(!(n.attrs['bind:activate']&&n.attrs['bind:dbltap']));
});


test('R2-N23','统计三分区失败保原图/排行；onShow0重放，上下文失效转登录且不再重发',async()=>{
  for(const action of ['moneyOverview','customerOverview','customerRanking']){const{s,p}=chart();await s.prepare();p.syncPresentation=()=>{};p.setData({identityReady:true,periodType:'month',period:'2025-01',mode:action==='moneyOverview'?'money':'customer'});
    p.bookReady=true;p.resolvedSig=p.bookSig();p.resolveBook=async()=>p.bookId;
    const original={periodType:'month',period:'2025-01',trend:[]};
    p.setData({money:{loading:false,failed:false,data:original},customers:{loading:false,failed:false,data:original},ranking:{loading:false,loadingMore:false,items:[{rank:1}],hasMore:true,expanded:true}});
    s.handler=o=>s.fail('CONTEXT_EXPIRED');
    if(action==='moneyOverview')await p.loadMoney();else if(action==='customerOverview')await p.loadCustomers();else await p.loadRanking(false,'cursor');
    const before=s.count(action);assert.strictEqual(before,1,'initial request count '+action);p.onShow();for(let i=0;i<10;i++)await Promise.resolve();assert.strictEqual(s.count(action),1,'onShow replay '+action);
    if(action==='moneyOverview')assert.strictEqual(p.data.money.data,original);
    else if(action==='customerOverview')assert.strictEqual(p.data.customers.data,original);
    else assert.strictEqual(p.data.ranking.items.length,1);
    assert(s.nav.some(url=>url.includes('/pages/account/login/login')&&url.includes('reason=expired')),'expired login route '+action);
    assert.strictEqual(s.count(action),1,'no automatic replay '+action);
  }
});
test('R2-N24','〔R3迁移〕登录成功即自动进入（持久失败由目的页提示）；取不到context不进入',async()=>{
  const s=world();s.handler=o=>{
    if(o.data.action==='loginOrRegister')return s.ok(s.short());
    if(o.data.action==='enableDeviceResume')return s.fail('SERVICE_UNAVAILABLE');
    if(o.data.action==='refreshContext')return s.ok(s.refreshed());
    return s.ok({});
  };
  const p=loginSheet(s);await p.onQuickPhone({detail:{code:'r2-phone-code'}});
  assert.strictEqual(p._quickPhoneToken,'');assert.strictEqual(s.nav.length,1);assert(s.nav[0].endsWith('/pages/staff/requests/requests'));
  assert(s.session.contextReady());assert.strictEqual(s.session.persistenceStatus().state,'needsRetry');
  assert(!read('pages/account/login/login.wxml').includes('仅本次进入'));
  // 反例：无 context 不得进入；保留可见失败与重试，不用“仅本次”绕过
  const s2=world();s2.handler=o=>o.data.action==='loginOrRegister'?s2.ok(s2.short()):s2.fail('SERVICE_UNAVAILABLE');
  const p2=loginSheet(s2);await p2.onQuickPhone({detail:{code:'r2-phone-code-2'}});
  assert.strictEqual(s2.nav.length,0);assert(p2.data.notice.includes('下次自动登录尚未启用'));assert(p2.data.errorMessage);assert(!s2.session.contextReady());
});
test('R2-N16','限流错误显示秒数，窗口内显式重试仍0请求',async()=>{
  const s=world();s.login({contextExpiresAt:0});s.handler=()=>({result:{code:'RATE_LIMITED',message:'限流',retryAfterSeconds:60}});
  await assert.rejects(()=>s.session.ensureContext(),e=>e.code==='RATE_LIMITED'&&e.message.includes('60'));
  await assert.rejects(()=>s.session.ensureContext({retry:true}));assert.strictEqual(s.count('refreshContext'),1);
});

test('R2-N04','VERSION_CONFLICT不覆盖选择、不自动重读；用户重读才取新版',async()=>{
  const{s,p,row}=await employeeWorld();await p.onLoad({employeeRef:JSON.stringify(row.employeeRef)});p.onOpenRoleSheet();p.onRolePick({currentTarget:{dataset:{value:'sales'}}});
  s.handler=o=>o.data.action==='employeeDetailV2'?s.ok(row):s.fail('VERSION_CONFLICT');await p.onRoleSave();assert(p.data.roleSheetShow);assert.strictEqual(p.data.roleSheetPick,'sales');assert(p.data.errorText.includes('重新读取'));assert.strictEqual(s.count('employeeDetailV2'),1);
  row.version=2;await p.onRetry();assert.strictEqual(p.data.member.version,2);assert.strictEqual(p.data.roleSheetPick,'sales');
});
test('R2-N16','同身份刷新保草稿/分页/资料，令牌更新不提升世代',async()=>{
  const s=world();s.login({contextExpiresAt:0});s.app.globalData.profile.nick_name='测试称呼';s.app.globalData.sessionDrafts={draft:{amount:'123'}};
  s.session.write('r2-view',{cursor:'cursor-one',scrollTop:123});const ticket=s.session.capture(),old=s.session.authState().contextToken;
  await s.session.ensureContext();assert.notStrictEqual(s.session.authState().contextToken,old);assert(s.session.isCurrent(ticket));
  assert.deepStrictEqual(s.app.globalData.sessionDrafts,{draft:{amount:'123'}});assert.deepStrictEqual(s.session.read('r2-view'),{cursor:'cursor-one',scrollTop:123});assert.strictEqual(s.app.globalData.profile.nick_name,'测试称呼');
});
test('R2-N24','〔R3迁移〕存储失败但有效context：自动进入1次、无半写材料、提示重试',async()=>{
  const s=world();s.handler=o=>{
    if(o.data.action==='loginOrRegister')return s.ok(s.short());
    if(o.data.action==='enableDeviceResume')return s.ok({grantId:'r2-grant',deviceToken:crypto.randomBytes(32).toString('hex'),revokeSecret:crypto.randomBytes(32).toString('hex')});
    if(o.data.action==='refreshContext')return s.ok(s.refreshed());
    return s.ok({});
  };
  const realSet=wx.setStorageSync;wx.setStorageSync=()=>{throw Error('storage');};
  const p=loginSheet(s);
  try{await p.onQuickPhone({detail:{code:'r2-phone-code-storage'}});}finally{wx.setStorageSync=realSet;}
  assert(!s.storage.has('auth:device-resume:v1'));assert.strictEqual(s.nav.length,1);
  assert(s.session.contextReady());assert.strictEqual(s.session.persistenceStatus().state,'needsRetry');assert(s.session.resumeNotice().visible);
});
(async()=>{for(const t of tests){try{await t.fn();results.push({caseId:t.caseId,scenario:t.scenario,status:'PASS',layer:'L',completeAcceptance:false});}catch(e){results.push({caseId:t.caseId,scenario:t.scenario,status:'FAIL',layer:'L',error:String(e.message).slice(0,350)});}}
  const failed=results.filter(r=>r.status==='FAIL').length;const report={suite:'R2-A',layer:'L',pass:results.length-failed,fail:failed,results,unverified:['W','CLOUD','R','D-A','D-I']};
  const at=process.argv.indexOf('--emit');if(at>=0){const dir=path.resolve(ROOT,process.argv[at+1]||'');assert(dir.startsWith(path.join(ROOT,'output','jade-v2-1','R2','A')+path.sep));fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'r2-pages.json'),JSON.stringify(report,null,2)+'\n');}
  results.forEach(r=>console.log(r.status+' '+r.caseId+' '+r.scenario+(r.error?' :: '+r.error:'')));console.log('TOTAL PASS='+report.pass+' FAIL='+failed);process.exitCode=failed?1:0;
})();
