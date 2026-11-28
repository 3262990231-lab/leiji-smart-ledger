'use strict';
// A02作者L层：实际WXML事件/页面/封装 + 隔离传输；不证明微信或真实云。
const fs=require('fs'),path=require('path'),assert=require('assert');
const {world}=require('./run-r4-entry-pages');
const ROOT=path.resolve(__dirname,'../../..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const tests=[],results=[],integration=[];const test=(id,title,fn)=>tests.push({id,title,fn});const turn=()=>new Promise(r=>setImmediate(r));
const P='pages/common/profile/profile',S='pages/account/security/security',R='pages/account/recover/recover',B='pages/account/bind/bind',A='pages/account/activation/activation';
function page(s,base,load=true){let def;global.Page=d=>{def=d;};const file=path.join(ROOT,base+'.js');delete require.cache[require.resolve(file)];require(file);
 const p=Object.assign({},def,{data:structuredClone(def.data||{}),_base:base});p.setData=patch=>Object.entries(patch).forEach(([key,v])=>{const keys=key.split('.');let d=p.data;while(keys.length>1){const k=keys.shift();d=d[k]||(d[k]={});}d[keys[0]]=v;});
 if(load&&p.onLoad)p.ready=Promise.resolve(p.onLoad({}));return p;
}
function evaluate(value,data){if(!value)return false;const expression=value.replace(/^\{\{|\}\}$/g,'');return Function('d','with(d){return ('+expression+')}')(data);}
function nodes(base){const stack=[],out=[];for(const token of read(base+'.wxml').matchAll(/<\/?[\w-]+\b[^>]*>/g)){const raw=token[0];if(raw.startsWith('</')){stack.pop();continue;}const attrs={};for(const m of raw.matchAll(/([\w:@-]+)="([^"]*)"/g))attrs[m[1]]=m[2];const n={attrs,parents:[...stack]};out.push(n);if(!raw.endsWith('/>'))stack.push(n);}return out;}
async function fire(p,handler,value,selector){const type=value===undefined?'bindtap':'bindinput';const choices=nodes(p._base).filter(n=>n.attrs[type]===handler&&(!selector||n.attrs.id===selector||n.attrs['data-field']===selector));
 const n=choices.find(n=>[...n.parents,n].every(x=>!x.attrs['wx:if']||evaluate(x.attrs['wx:if'],p.data))&&(!n.attrs.disabled||!evaluate(n.attrs.disabled,p.data)));
 assert(n,'模板入口不可达 '+p._base+' '+handler+' '+(selector||''));assert.strictEqual(typeof p[handler],'function');const dataset={};for(const [k,v]of Object.entries(n.attrs))if(k.startsWith('data-'))dataset[k.slice(5)]=v;
 return p[handler]({currentTarget:{dataset},detail:{value}});
}
function fixture(role='user',route='ready'){
 const s=world();s.role=role;s.agentName='权威代理';s.agentVersion=3;s.publicCode='OWN001';s.profile={personalProfile:{displayName:'本人称呼',contactPhone:''},personalProfileVersion:2,
  serviceProfile:role==='user'&&route==='ready'?{shopName:'客户门店',shopAddress:'服务地址',contactPhone:''}:null,serviceProfileVersion:role==='user'&&route==='ready'?4:null,maskedCredentialPhone:null,tenantDisplayName:s.agentName};
 s.contextView=()=>s.context(role,{tenantDisplayName:s.agentName,...(route!=='ready'?{identity:'account',role:null,tenant:null,nextIdentity:route==='needsActivation'?'owner':'user',routeState:route}:{})});
 s.session.applyContext({...s.contextView(),sessionToken:'fixture-short'});s.session.authState().contractRevision='2.1-r4';
 s.current=s.view(route==='needsActivation'?'owner':'user',route==='needsActivation'?'activateOwner':'bindAgent',{onboardingVersion:5,identities:{user:{profileComplete:true,serviceDraft:{shopName:'已存客户',shopAddress:'已存地址',contactPhone:''}},owner:{profileComplete:true,agentDraft:{tenantDisplayName:'老板草稿'}}}});
 s.security={contractRevision:'ae-20261029-v1',username:null,usernameSet:false,passwordSet:false,phoneCredentialBound:false,
  maskedCredentialPhone:null,securityVersion:1,allowedProofMethods:['wechat','phoneCode']};s.memo=new Map();
 s.baseHandler=(d,name)=>{
  if(d.action==='refreshContext')return s.ok(s.contextView());
  if(d.action==='getProfile')return s.ok(structuredClone(s.profile));
   if(d.action==='getSecurityState'||d.action==='getAccountSecurityState')return s.ok(structuredClone(s.security));
  if(d.action==='getOnboarding')return s.ok(structuredClone(s.current));
  if(name==='tenantSettings'&&d.action==='get')return s.ok({tenantDisplayName:s.agentName,agentProfileVersion:s.agentVersion,canEditAgentProfile:role==='admin',publicAgentCode:s.publicCode});
  if(d.action==='updatePersonalProfile'||d.action==='updateServiceProfile'||d.action==='updateAgentProfile'){
   const k=d.action+':'+d.clientRequestId,signature=JSON.stringify(d);if(s.memo.has(k)){const m=s.memo.get(k);return signature===m.signature?s.ok(m.result):s.fail('IDEMPOTENCY_CONFLICT');}
   let result;if(d.action==='updateAgentProfile'){if(role!=='admin')return s.fail('FORBIDDEN');if(d.expectedVersion!==s.agentVersion)return s.fail('VERSION_CONFLICT');const unchanged=d.tenantDisplayName===s.agentName;s.agentName=d.tenantDisplayName;if(!unchanged)s.agentVersion++;result={tenantDisplayName:s.agentName,agentProfileVersion:s.agentVersion,unchanged};}
    else{const personal=d.action==='updatePersonalProfile',key=personal?'personalProfileVersion':'serviceProfileVersion';if(d.expectedVersion!==s.profile[key])return s.fail('VERSION_CONFLICT');s.profile[key]++;if(personal)s.profile.personalProfile={displayName:d.displayName,contactPhone:s.profile.personalProfile.contactPhone};else s.profile.serviceProfile={shopName:d.shopName,shopAddress:d.shopAddress,contactPhone:d.contactPhone};result={[key]:s.profile[key]};}
   s.memo.set(k,{signature,result});return s.ok(result);
  }
   if(d.action==='sendCode')return s.ok({challengeId:'fixture-'+d.purpose,retryAfterSeconds:60});
   if(d.action==='verifyAccountControl')return s.ok({contractRevision:'ae-20261029-v1',proofId:'proof-fixture',proofToken:'proof-token-fixture',expiresAt:Date.now()+300000});
   if(d.action==='setAccountPassword'||d.action==='changeAccountPassword'||d.action==='replaceLoginPhone')return s.ok({contractRevision:'ae-20261029-v1',changed:true,requiresReauthentication:true,securityVersion:2});
   if(d.action==='bindPhoneCredential')return s.ok({bound:true,requiresReauthentication:true});
  if(d.action==='recoverPassword')return s.ok({reset:true});
  if(d.action==='status'&&name==='activationService')return s.ok({needsActivation:true,purchaseMode:'disabled'});
  if(d.action==='resolve')return s.ok({valid:true,code:d.code,tenantName:'权威代理'});
  if(d.action==='bindV2')return s.ok({contractRevision:'2.1',tenantDisplayName:'权威代理',bindingVersion:2,requiresContextRefresh:true});
  if(d.action==='redeemActivation')return s.ok({tenantId:'new-tenant',publicCode:d.publicAgentCode,onboardingVersion:d.expectedOnboardingVersion});
   if(d.action==='switchIdentity'){const identity=d.identity==='owner'?'owner':'user';return s.ok({...s.context(identity==='owner'?'admin':'user'),sessionToken:'new-short',
     identityResume:{state:'synchronized',grantId:'g-profile-'+identity,selectedIdentity:identity}});}
  if(d.action==='logout')return s.ok({revoked:true});return s.fail('INVALID_PARAM');
 };s.handler=s.baseHandler;return s;
}
async function loaded(s,base=P){const p=page(s,base);await p.ready;return p;}
async function bindProof(p){await fire(p,'onPhoneInput','13800138000');await fire(p,'onSendBindCode');await fire(p,'onCodeInput','123456');}
async function recoverProof(p,password='😀'.repeat(12)){await fire(p,'onInput','13800138000','phone');await fire(p,'onSendCode');for(const [key,v]of Object.entries({code:'123456',newPassword:password,repeat:password}))await fire(p,'onInput',v,key);}
async function phoneControl(p,phone='13900139000',method='wechat'){await fire(p,'onOpenPhone');await fire(p,'onInput',phone,'newPhone');p.onSelectControlMethod({currentTarget:{dataset:{method}}});await fire(p,'onVerifyPhoneControl');}
async function sendNewPhoneCode(p){await fire(p,'onSendChangeCode');await fire(p,'onInput','123456','changePhoneCode');}

// CASES
for(const role of ['user','staff','sales','finance','admin'])test('R4-N22/N27/N29','五岗位真实模板分区 '+role,async()=>{
 const s=fixture(role),p=await loaded(s);assert(p.data.loaded);assert.strictEqual(p.data.hasService,role==='user');assert.strictEqual(p.data.hasAgent,role==='admin');
 await fire(p,'onInput','新的称呼','personalName');await fire(p,'onSave');assert.strictEqual(s.count('updatePersonalProfile'),1);assert.strictEqual(s.count('updateAgentProfile'),0);assert.strictEqual(s.count('updateServiceProfile'),0);
 if(role!=='admin')await assert.rejects(()=>fire(p,'onSaveAgent'));if(role!=='user')await assert.rejects(()=>fire(p,'onInput','门店','shopName'));
 assert(!p.data.form.password);assert.strictEqual(s.profile.maskedCredentialPhone,null);
});
test('R4-N27','登录手机号只读验证，服务手机独立且真实模板不串区',async()=>{const s=fixture(),p=await loaded(s);
  const x=read(P+'.wxml');assert(!x.includes('id="personalPhone"'));assert(x.includes('open-type="getPhoneNumber"'));assert(x.includes('bindgetphonenumber="onChangePhone"'));
  await fire(p,'onInput','新的个人称呼','personalName');await fire(p,'onSave');assert.strictEqual(s.profile.serviceProfile.contactPhone,'');
  await fire(p,'onInput','13800138000','shopPhone');await fire(p,'onSaveService');assert.strictEqual(s.profile.personalProfile.displayName,'新的个人称呼');assert.strictEqual(s.profile.serviceProfile.contactPhone,'13800138000');
  const writes=s.calls.filter(c=>c.data.action.startsWith('update'));assert(writes[0].data.expectedVersion===2&&writes[1].data.expectedVersion===4);assert(!('tenantDisplayName'in writes[0].data));assert(!('contactPhone'in writes[0].data));assert(!('displayName'in writes[1].data));
});
for(const [n,valid]of [[0,false],[1,true],[50,true],[51,false]])test('R4-N18/N27','Unicode称呼码点边界 '+n,async()=>{const s=fixture(),p=await loaded(s);await fire(p,'onInput','😀'.repeat(n),'personalName');await fire(p,'onSave');assert.strictEqual(s.count('updatePersonalProfile'),valid?1:0);});
test('R4-N28','老板独立保存/权威刷新；公开码和来源位置不变',async()=>{const s=fixture('admin'),p=await loaded(s);s.app.globalData.sessionViewState={list:{scrollTop:420,filter:'keep'}};
 await fire(p,'onInput','新代理名称','agentName');await fire(p,'onSaveAgent');assert.strictEqual(s.count('updateAgentProfile'),1);assert.strictEqual(s.count('updatePersonalProfile'),0);assert.strictEqual(s.publicCode,'OWN001');assert.strictEqual(s.agentVersion,4);assert.strictEqual(p.data.tenantText,'新代理名称');assert.strictEqual(s.app.globalData.sessionViewState.list.scrollTop,420);
});
test('R4-N28','同名unchanged保版本；不是每次必加一',async()=>{const s=fixture('admin'),p=await loaded(s);await fire(p,'onSaveAgent');assert.strictEqual(s.agentVersion,3);assert(p.data.savedMessage.includes('已保存'));});
test('R4-N30/N39','核对再次失败不沿用旧远端版本或缺字段',async()=>{const s=fixture('admin'),p=await loaded(s);await p.onCheckRemote();assert(p._remote);s.publicCode=undefined;await p.onCheckRemote();assert.strictEqual(p._remote,null);assert.strictEqual(p.data.remoteText,'');assert(p.data.errorMessage);s.modal={confirm:true};const before=s.calls.length;await p.onAdoptVersions();assert.strictEqual(s.calls.length,before);});
for(const section of ['personal','service','agent'])test('R4-N30','CAS冲突/核对差异/用户采用版本 '+section,async()=>{
 const s=fixture(section==='agent'?'admin':'user'),p=await loaded(s),input=section==='agent'?'agentName':section==='service'?'shopName':'personalName',save=section==='agent'?'onSaveAgent':section==='service'?'onSaveService':'onSave';
 await fire(p,'onInput','本地待保存',input);if(section==='agent')s.agentVersion++;else s.profile[section==='personal'?'personalProfileVersion':'serviceProfileVersion']++;
 const reads=s.count('getProfile');await fire(p,save);assert(p.data.conflicts[section]);assert.strictEqual(s.count('getProfile'),reads);const calls=s.calls.length;await p[save]();assert.strictEqual(s.calls.length,calls,'冲突未核对不能重提');
 await fire(p,'onCheckRemote');assert(p.data.remoteText);await fire(p,'onAdoptVersions');assert(p.data.conflicts[section],'取消不采用版本');s.modal={confirm:true};await fire(p,'onAdoptVersions');assert(!p.data.conflicts[section]);assert.strictEqual(s.count('updateAgentProfile')+s.count('updatePersonalProfile')+s.count('updateServiceProfile'),1,'采用版本不自动写');await fire(p,save);assert(p.data.savedMessage.includes('已保存'));
});
for(const section of ['personal','service','agent'])test('R4-N30','结果丢失原键/原载荷手动重试 '+section,async()=>{
 const s=fixture(section==='agent'?'admin':'user'),p=await loaded(s),input=section==='agent'?'agentName':section==='service'?'shopName':'personalName',action=section==='agent'?'updateAgentProfile':section==='service'?'updateServiceProfile':'updatePersonalProfile',save=section==='agent'?'onSaveAgent':section==='service'?'onSaveService':'onSave',retry=section==='agent'?'onRetryAgent':section==='service'?'onRetryService':'onRetryPersonal';let lost=true;
 await fire(p,'onInput','原意图',input);s.handler=(d,n)=>{const result=s.baseHandler(d,n);if(d.action===action&&lost){lost=false;throw Object.assign(Error('模拟丢响应'),{code:'NETWORK_ERROR'});}return result;};await fire(p,save);assert(p.data.pending[section]);assert.strictEqual(s.count(action),1);await fire(p,'onInput','新输入未保存',input);await fire(p,save);assert.strictEqual(s.count(action),1);await fire(p,retry);const req=s.calls.filter(c=>c.data.action===action);assert.deepStrictEqual(req[0].data,req[1].data);assert(p.data.savedMessage.includes('新输入尚未保存'));
});
for(const bad of [null,undefined,{}, {personalProfile:{displayName:'',contactPhone:''},personalProfileVersion:0,serviceProfile:null}])test('R4-N31','初读缺失不能空覆盖 '+JSON.stringify(bad),async()=>{
 const s=fixture();s.handler=(d,n)=>d.action==='getProfile'?s.ok(bad):s.baseHandler(d,n);const p=await loaded(s);assert(!p.data.loaded);await assert.rejects(()=>fire(p,'onSave'));assert.strictEqual(s.count('updatePersonalProfile'),0);
});
for(const code of [undefined,123,'BAD'])test('R4-N31/N39','owner公开码缺字段/错类型不冒充 '+String(code),async()=>{
 const s=fixture('admin');s.publicCode=code;const p=await loaded(s);assert(p.data.loaded&&!p.data.agentLoaded);assert(p.data.agentError);await assert.rejects(()=>fire(p,'onSaveAgent'));await fire(p,'onSave');assert.strictEqual(s.count('updatePersonalProfile'),1);
});
test('R4-N28','owner公开码权威null明确未配置',async()=>{const s=fixture('admin');s.publicCode=null;const p=await loaded(s);assert(p.data.agentLoaded);assert.strictEqual(p.data.publicAgentCode,'未配置');});
test('R4-N34','资料保存迟到不能回写新账号',async()=>{const s=fixture(),p=await loaded(s);let release;s.handler=(d,n)=>d.action==='updatePersonalProfile'?new Promise(r=>{release=r;}):s.baseHandler(d,n);
 await fire(p,'onInput','旧账号资料','personalName');const work=fire(p,'onSave');await turn();s.session.forgetRevokedAuthentication();release(s.ok({personalProfileVersion:3}));await work;assert.strictEqual(p.data.form.displayName,'');assert.strictEqual(p.data.savedMessage,'');assert.strictEqual(s.nav.length,0);
});
test('R4-N38','账号安全入口删除，真实手机号验证按钮换绑后强制重登',async()=>{const s=fixture(),p=await loaded(s);
  assert.strictEqual(p.onOpenSecurity,undefined);const x=read(P+'.wxml');assert(!x.includes('账号安全'));assert(x.includes('phone-number-no-quota-toast="{{false}}"'));
  s.handler=(d,n)=>d.action==='changeLoginPhone'?s.ok({contractRevision:'ae-20261108-v1',changed:true,unchanged:false,requiresReauthentication:true,maskedCredentialPhone:'139****9000',securityVersion:3}):s.baseHandler(d,n);
  s.modal={confirm:true};await p.onChangePhone({detail:{code:'phone-code-fixture'}});assert.strictEqual(s.count('changeLoginPhone'),1);assert(s.session.authState().sessionToken==null);assert.strictEqual(s.nav.at(-1).type,'reLaunch');assert(s.nav.at(-1).url.includes('/pages/account/login/login'));
});

for(const stage of ['unselected','profile','browse','business'])test('R4-N23/N25/N32','安全阶段精确范围 '+stage,async()=>{
 const s=fixture('user',stage==='browse'?'needsBinding':'ready');if(stage==='unselected'||stage==='profile'){await s.auth(stage==='unselected'?null:'user');s.handler=s.baseHandler;}if(stage==='browse')s.session.browseUnbound();
 const p=await loaded(s,S);if(stage==='unselected'){assert.strictEqual(s.count('getAccountSecurityState'),0);assert(s.nav.at(-1).url.endsWith('/identity/identity'));return;}
 if(stage==='profile'){assert.strictEqual(s.count('getAccountSecurityState'),0);assert(s.nav.at(-1).url.endsWith('/onboarding/onboarding'));return;}
 assert(p.data.loaded);assert.strictEqual(p.data.passwordSet,false);await phoneControl(p);await sendNewPhoneCode(p);assert(s.calls.some(c=>c.data.action==='verifyAccountControl'&&c.data.purpose==='changePhone'&&c.data.sessionToken===s.session.authState().sessionToken));
 assert.strictEqual(s.count('getContext'),0);if(stage!=='business')assert.strictEqual(s.count('refreshContext'),0);if(stage==='browse'){assert(s.session.isBrowsing());await assert.rejects(()=>s.cloud.call('oilRequest',{action:'list'}),e=>e.code==='BINDING_REQUIRED');}
});
for(const bad of [{}, {contractRevision:'2.1-r4',phoneCredentialBound:false}, {contractRevision:'2.1-r4',phoneCredentialBound:'false',passwordSet:false,maskedCredentialPhone:null}, {contractRevision:'2.1-r4',phoneCredentialBound:false,passwordSet:true,maskedCredentialPhone:null}])test('R4-N33/N39','安全状态缺失不猜未设置 '+JSON.stringify(bad),async()=>{
 const s=fixture();s.security=bad;const p=await loaded(s,S);assert(!p.data.loaded);assert(p.data.errorMessage);await p.onOpenPhone();assert.strictEqual(p.data.panel,'overview');assert.strictEqual(s.count('sendCode'),0);
});
test('R4-N33','用户名/密码/验证手机三项状态独立采服务端',async()=>{const s=fixture();s.security={contractRevision:'ae-20261029-v1',username:'user_name',usernameSet:true,passwordSet:true,phoneCredentialBound:false,maskedCredentialPhone:null,securityVersion:2,allowedProofMethods:['password','wechat']};const p=await loaded(s,S);assert(p.data.loaded);assert.strictEqual(p.data.username,'user_name');assert.strictEqual(p.data.passwordSet,true);assert.strictEqual(p.data.phoneCredentialBound,false);assert.strictEqual(p.data.credentialDisplay,'');});
test('R4-N13/N32','本人安全通道拒绝换token/目标accountId/未知字段',async()=>{const s=fixture();const token=s.session.authState().sessionToken;
 for(const d of [{action:'getAccountSecurityState',sessionToken:'other'}, {action:'getAccountSecurityState',sessionToken:token,accountId:'other'}, {action:'verifyAccountControl',sessionToken:token,purpose:'changePhone',method:'wechat',newPhoneE164:'+8613900139000',tenantId:'other',clientRequestId:s.session.requestId()}, {action:'sendCode',purpose:'securityReauth',sessionToken:token,accountId:'other'}])await assert.rejects(()=>s.cloud.call('authAccount',{schemaVersion:2,...d}));
 assert.strictEqual(s.calls.length,0);assert.strictEqual(s.session.authState().sessionToken,token);
});
test('R4-N25','浏览不放开entry/login短信或任意认证及经营写',async()=>{const s=fixture('user','needsBinding');s.session.browseUnbound();for(const purpose of ['entry','login','register','bind'])await assert.rejects(()=>s.cloud.call('authAccount',{action:'sendCode',schemaVersion:2,purpose,phoneE164:'+8613800138000',clientRequestId:s.session.requestId()}),e=>e.code==='BINDING_REQUIRED');await assert.rejects(()=>s.cloud.call('ledger',{action:'create'}));assert.strictEqual(s.calls.length,0);});
for(const result of ['new','unchanged','conflict','unknown'])test('R4-N32/N34','绑定模板真实写及结果分支 '+result,async()=>{
 const s=fixture(),p=await loaded(s,S);await phoneControl(p);await sendNewPhoneCode(p);const token=s.session.authState().sessionToken;
 s.handler=(d,n)=>d.action==='replaceLoginPhone'?result==='conflict'?s.fail('PHONE_ALREADY_BOUND'):result==='unknown'?s.fail('NETWORK_ERROR'):s.ok({contractRevision:'ae-20261029-v1',changed:result!=='unchanged',...(result==='unchanged'?{unchanged:true}:{}),requiresReauthentication:result==='new',securityVersion:result==='new'?2:1}):s.baseHandler(d,n);
 await fire(p,'submitReplacePhone');assert.strictEqual(s.count('replaceLoginPhone'),1);assert(!JSON.stringify(p.data).includes('123456'));assert.strictEqual(s.count('recoverPassword'),0);assert.deepStrictEqual(p._proof,null);
 if(result==='new'){assert(!s.session.authState().sessionToken);assert(s.nav.at(-1).url.endsWith('/index/index'));assert(s.navApi.consumeEntryIntent().open);}
 else{assert.strictEqual(s.session.authState().sessionToken,token);if(result==='conflict')assert(p.data.errorMessage.includes('不会合并'));if(result==='unknown'){assert(p.data.reauthRequired);assert(p.data.errorMessage.includes('不会自动重发'));await p.onReauthenticate();assert(!s.session.authState().sessionToken);assert.strictEqual(s.count('replaceLoginPhone'),1);}}
});
test('R4-N34','绑定发码迟到/卸载不填challenge与导航',async()=>{const s=fixture(),p=await loaded(s,S);await phoneControl(p);let release;s.handler=(d,n)=>d.action==='sendCode'?new Promise(r=>{release=r;}):s.baseHandler(d,n);const work=fire(p,'onSendChangeCode');await turn();p.onUnload();release(s.ok({challengeId:'late',retryAfterSeconds:60}));await work;assert(!p.data.changeCodeReady);assert.strictEqual(s.nav.length,0);});
test('R4-N33/N37','recover独立证明、Unicode密码、秘密不入data/存储',async()=>{const s=fixture(),p=await loaded(s,R);await recoverProof(p);assert(!JSON.stringify(p.data).includes('😀'));assert(!JSON.stringify([...s.storage]).includes('123456'));await fire(p,'onSubmit');assert.strictEqual(s.calls.find(c=>c.data.action==='sendCode').data.purpose,'recover');assert.strictEqual(s.count('recoverPassword'),1);assert.strictEqual(s.count('bindPhoneCredential'),0);assert(!s.session.authState().sessionToken);assert(s.navApi.consumeEntryIntent().open);});
for(const code of ['NETWORK_ERROR','AUTH_FAILED','CODE_EXPIRED','SERVICE_UNAVAILABLE'])test('R4-N33/N37','recover失败清秘密保非秘密 '+code,async()=>{const s=fixture(),p=await loaded(s,R);await recoverProof(p);s.handler=()=>s.fail(code);await fire(p,'onSubmit');assert.strictEqual(p.data.phone,'13800138000');assert.deepStrictEqual(p._proof,{});assert(!JSON.stringify(p.data).includes('😀'));assert.strictEqual(s.nav.length,0);assert.strictEqual(s.count('recoverPassword'),1);});
test('R4-N33','recover换号/绑定挑战不能直接复用',async()=>{const s=fixture(),p=await loaded(s,R);await recoverProof(p);await fire(p,'onInput','13900139000','phone');await p.onSubmit();assert.strictEqual(s.count('recoverPassword'),0);assert(!p.data.challengeReady);});
test('R4-N38','recover来源返回一层；匿名来源回SMS浮层',async()=>{const s=fixture();s.pages=[{route:'pages/account/security/security'},{route:'pages/account/recover/recover'}];const p=await loaded(s,R);await fire(p,'onBack');assert.deepStrictEqual(s.nav.at(-1),{type:'back',delta:1});const t=fixture();t.pages=[{route:'pages/index/index'},{route:'pages/account/recover/recover'}];const q=await loaded(t,R);await fire(q,'onBack');assert.deepStrictEqual(t.nav.at(-1),{type:'back',delta:1});assert(t.navApi.consumeEntryIntent().open);});
test('R4-N24','绑定真实模板读保存草稿，解析不写，确认才转入',async()=>{const s=fixture('user','needsBinding'),p=await loaded(s,B);assert.strictEqual(p.data.savedShopName,'已存客户');await fire(p,'onCodeInput','ABC123');await turn();assert.strictEqual(s.count('bindV2'),0);await fire(p,'onConfirm');assert.strictEqual(s.count('bindV2'),1);assert.strictEqual(s.count('completeIdentityProfile'),0);assert(s.nav.at(-1).url.endsWith('/request/request'));});
test('R4-N24/N30','绑定未知保推广意图，确认同键同载荷不提前清邀请',async()=>{const s=fixture('user','needsBinding');require(path.join(ROOT,'utils/invite')).saveInvite({code:'ABC123',referralToken:'tok_A-1'});let first=true;s.handler=(d,n)=>{const result=s.baseHandler(d,n);if(d.action==='bindV2'&&first){first=false;return s.ok({});}return result;};const p=await loaded(s,B);await turn();await fire(p,'onConfirm');assert(p.data.pending);assert(s.storage.has('agent_code'));await assert.rejects(()=>fire(p,'onCodeInput','NEW001'));await fire(p,'onConfirm');const writes=s.calls.filter(c=>c.data.action==='bindV2');assert.deepStrictEqual(writes[0].data,writes[1].data);assert.strictEqual(writes[0].data.referralToken,'tok_A-1');assert(!s.storage.has('agent_code'));});
test('R4-N24/N31','绑定草稿读取失败不发绑定',async()=>{const s=fixture('user','needsBinding');s.handler=(d,n)=>d.action==='getOnboarding'?s.fail('NETWORK_ERROR'):s.baseHandler(d,n);const p=await loaded(s,B);await assert.rejects(()=>fire(p,'onConfirm'));assert.strictEqual(s.count('bindV2'),0);});
test('R4-N25','暂不绑定受限浏览原资格不升级',async()=>{const s=fixture('user','needsBinding'),p=await loaded(s,B);await fire(p,'onSkip');assert(s.session.isBrowsing());assert.strictEqual(s.count('bindV2'),0);await assert.rejects(()=>s.cloud.call('oilRequest',{action:'list'}));});
test('R4-N26','开通草稿预填、双版本轴正确、明确改名与重新核实',async()=>{const s=fixture('admin','needsActivation'),p=await loaded(s,A);assert(p.data.loaded);assert.strictEqual(p.data.tenantName,'老板草稿');await fire(p,'onInput','ACT-FIXTURE','activationCode');await fire(p,'onInput','明确新名','tenantName');await fire(p,'onInput','NEW001','publicCode');await fire(p,'onRedeem');const d=s.calls.find(c=>c.data.action==='redeemActivation').data;assert.strictEqual(d.expectedOnboardingVersion,5);assert.strictEqual(d.tenantName,'明确新名');assert(!('expectedVersion'in d)&&!('tenantDisplayName'in d));assert.strictEqual(s.count('redeemActivation'),1);assert.strictEqual(s.count('switchIdentity'),1);assert(s.nav.at(-1).url.endsWith('/summary/summary'));assert(!JSON.stringify(p.data).includes('ACT-FIXTURE'));});
test('R4-N26/N30','开通未知手动同键重试；CAS冲突不丢本地名',async()=>{const s=fixture('admin','needsActivation'),p=await loaded(s,A);for(const [k,v]of Object.entries({activationCode:'ACT-FIXTURE',tenantName:'本地名',publicCode:'NEW001'}))await fire(p,'onInput',v,k);s.handler=(d,n)=>d.action==='redeemActivation'?s.fail('NETWORK_ERROR'):s.baseHandler(d,n);await fire(p,'onRedeem');assert(p.data.pending);await fire(p,'onRetryRedeem');let writes=s.calls.filter(c=>c.data.action==='redeemActivation');assert.deepStrictEqual(writes[0].data,writes[1].data);s.handler=(d,n)=>d.action==='redeemActivation'?s.fail('VERSION_CONFLICT'):s.baseHandler(d,n);await fire(p,'onRetryRedeem');assert(p.data.conflict);assert.strictEqual(p.data.tenantName,'本地名');await fire(p,'onCheckVersion');s.modal={confirm:true};await fire(p,'onAdoptVersion');assert(!p.data.conflict);assert.strictEqual(s.count('redeemActivation'),3,'采用新版本不自动写');});
test('R4-N39','旧资料入口不能调用旧register/bind或吃权限query',async()=>{const s=world(),p=page(s,'pages/register/register');await p.ready;assert(s.nav.at(-1).url.endsWith('/index/index'));assert.strictEqual(s.count('register')+s.count('bind'),0);assert(!read('pages/register/register.js').includes("action: 'register'"));});

test('R4-N29','finance手构代理写仍被拒绝',async()=>{const s=fixture('finance');await assert.rejects(()=>s.cloud.call('tenantSettings',{action:'updateAgentProfile',schemaVersion:2,contextToken:s.session.authState().contextToken,tenantDisplayName:'非法改名',expectedVersion:3,clientRequestId:s.session.requestId()}),e=>e.code==='FORBIDDEN');assert.strictEqual(s.agentName,'权威代理');assert.strictEqual(s.agentVersion,3);});
test('R4-N34','同身份换短会话后安全读取迟到仍丢弃',async()=>{const s=fixture();let release;s.handler=()=>new Promise(r=>{release=r;});const p=page(s,S);await turn();s.session.applyContext({...s.contextView(),sessionToken:'rotated-short'});release(s.ok(s.security));await p.ready;assert(!p.data.loaded);assert(p.data.errorMessage);assert.strictEqual(s.session.authState().sessionToken,'rotated-short');});
test('R4-N32/N37','换绑目标变化清证明；连点发码单飞且限流不重置',async()=>{const s=fixture(),p=await loaded(s,S);await phoneControl(p,'13900139000');await Promise.all(Array.from({length:10},()=>p.onSendChangeCode()));assert.strictEqual(s.count('sendCode'),1);assert(p._proof);assert.strictEqual(p._secrets.changePhoneCode,'');assert.strictEqual(p.data.newPhone,'13900139000');await fire(p,'onOverview');await fire(p,'onOpenPhone');assert.strictEqual(p._proof,null);assert.strictEqual(p.data.changeCodeReady,false);await fire(p,'onInput','13800138000','newPhone');assert.strictEqual(p._proof,null);assert.strictEqual(s.count('replaceLoginPhone'),0);});
test('R4-N34','开通在途卸载迟到不导航/不写结果',async()=>{const s=fixture('admin','needsActivation'),p=await loaded(s,A);for(const[k,v]of Object.entries({activationCode:'ACT-FIXTURE',publicCode:'NEW001'}))await fire(p,'onInput',v,k);let release;s.handler=()=>new Promise(r=>{release=r;});const work=fire(p,'onRedeem');await turn();p.onUnload();release(s.ok({tenantId:'new',onboardingVersion:5}));await work;assert.strictEqual(p.data.result,null);assert.strictEqual(s.nav.length,0);});
test('R4-N34/N37','服务端撤销确认后本机存储失败仍清内存，旧outbox不删',async()=>{const s=fixture();s.storage.set('auth:logout-outbox:v1',[{grantId:'old',revokeSecret:'private-fixture'}]);const write=wx.setStorageSync;wx.setStorageSync=()=>{throw Error('STORAGE');};assert.throws(()=>s.session.forgetRevokedAuthentication());wx.setStorageSync=write;assert(!s.session.authState().sessionToken);assert.strictEqual(s.storage.get('auth:logout-outbox:v1').length,1);assert.strictEqual(s.app.globalData.localLogoutIntent,true);});

for(const identity of ['user','owner'])test('R4-N24/N26/N27/N39','真实B本地模块草稿→资格→资料 '+identity,async()=>{
 const native=Date.now;
 try{
   const b=require('./run-r4-entry-auth');const backendNow=b.__profileFixtureNow||Date.now;b.__profileFixtureNow=backendNow;Date.now=backendNow;await turn();await turn();b.reset();const a=await b.newAccount();
   const choose=await b.call('selectEntryIdentity',{sessionToken:a.sessionToken,identity,expectedOnboardingVersion:1,clientRequestId:b.key()});
   assert.strictEqual(choose.code,0,identity+' selectEntryIdentity '+JSON.stringify({choose,wx:b.h.cloud.getWXContext(),sessions:b.rows('account_sessions'),accounts:b.rows('accounts'),now:Date.now()}));
   const saved=await b.call('completeIdentityProfile',{sessionToken:a.sessionToken,identity,expectedPersonalVersion:1,expectedOnboardingVersion:2,personalProfile:{displayName:'模块本人',contactPhone:''},identityProfile:identity==='user'?{shopName:'模块客户',shopAddress:'模块地址'}:{tenantDisplayName:'模块老板'},clientRequestId:b.key()});assert.strictEqual(saved.code,0,identity+' completeIdentityProfile '+JSON.stringify(saved));
   const ctx=await b.call('refreshContext',{sessionToken:a.sessionToken,clientRequestId:b.key()});assert.strictEqual(ctx.code,0,identity+' refreshContext '+JSON.stringify(ctx));
  const agent=require(path.join(ROOT,'cloudfunctions/agentCode')),activation=require(path.join(ROOT,'cloudfunctions/activationService')),settings=require(path.join(ROOT,'cloudfunctions/tenantSettings'));
  const s=world();s.session.applyContext({...ctx.data,sessionToken:a.sessionToken});s.session.authState().contractRevision='2.1-r4';
  s.handler=async(d,n)=>({result:await(n==='authAccount'?b.auth:n==='agentCode'?agent:n==='activationService'?activation:settings).main(d)});
  if(identity==='user'){
   await b.db.collection('tenant_settings').doc('module-tenant').set({data:{tenantId:'module-tenant',tenantDisplayName:'模块代理',version:1,employeeScopeVersion:1}});
   await b.db.collection('agent_codes').doc('module-code').set({data:{code:'MOD001',tenant_id:'module-tenant',active:true}});
   await b.db.collection('tenant_subscriptions').doc('module-tenant').set({data:{tenantId:'module-tenant',planCode:'free',planName:'免费版',memberLimit:10,activeMemberCount:0,usageVersion:1,status:'active',periodStartAt:null,periodEndAt:null,version:1}});
   const p=await loaded(s,B);assert.strictEqual(p.data.savedShopName,'模块客户');await fire(p,'onCodeInput','MOD001');await turn();await fire(p,'onConfirm');assert.strictEqual(b.rows('users').length,1);assert.strictEqual(b.rows('users')[0].nick_name,'模块客户');assert.strictEqual(b.rows('tenant_memberships').length,1);
   const q=await loaded(s);assert(q.data.loaded);await fire(q,'onInput','模块个人新称呼','personalName');await fire(q,'onSave');await fire(q,'onInput','模块服务新名','shopName');await fire(q,'onSaveService');assert.strictEqual(b.rows('accounts')[0].personalProfile.displayName,'模块个人新称呼');assert.strictEqual(b.rows('users')[0].nick_name,'模块服务新名');assert.strictEqual(b.rows('account_credentials').length,1);
  }else{
   const redeem=require(path.join(ROOT,'cloudfunctions/activationService/lib/redeem'));await b.db.collection('activation_codes').doc(redeem.activationCodeHash('ACT-MODULE-001')).set({data:{state:'issued'}});
   const p=await loaded(s,A);assert(p.data.loaded);assert.strictEqual(p.data.tenantName,'模块老板');for(const[k,v]of Object.entries({activationCode:'ACT-MODULE-001',tenantName:'模块老板改名',publicCode:'MOD002'}))await fire(p,'onInput',v,k);await fire(p,'onRedeem');assert.strictEqual(b.rows('owner_entitlements').length,1);assert.strictEqual(b.rows('tenant_settings')[0].tenantDisplayName,'模块老板改名');assert.strictEqual(s.calls.find(c=>c.data.action==='redeemActivation').data.expectedOnboardingVersion,3);assert.strictEqual(b.rows('accounts')[0].onboarding.version,5,'开通改名+1，随后显式switchIdentity再+1');
   const q=await loaded(s);assert(q.data.loaded);integration.push({id:'B-READ-publicAgentCode',status:q.data.agentLoaded?'PASS':'BLOCKED',reason:q.data.agentLoaded?'真实本地模块已提供权威公开码':'冻结tenantSettings.get缺publicAgentCode，页面拒绝启用代理保存；未补B源'});if(!q.data.agentLoaded)assert(q.data.agentError);
  }
   if(identity==='user'){const p=await loaded(s,S);integration.push({id:'B-READ-getAccountSecurityState',status:p.data.loaded?'PASS':'BLOCKED',reason:p.data.loaded?'真实本地模块已提供账号安全状态':'本地authAccount未返回getAccountSecurityState；安全页显示未知，不猜密码状态'});if(!p.data.loaded)assert(p.data.errorMessage);}
 }finally{Date.now=native;}
});

async function run(){for(const t of tests){try{await t.fn();results.push({id:t.id,title:t.title,status:'PASS',layer:'L'});}catch(e){results.push({id:t.id,title:t.title,status:'FAIL',layer:'L',error:e.stack});}}
 const fail=results.filter(x=>x.status==='FAIL').length;for(const r of results)console.log(r.status+' '+r.id+' '+r.title+(r.error?' :: '+r.error:''));for(const i of integration)console.log(i.status+' '+i.id+' '+i.reason);
 console.log('R4_PROFILE_PAGES PASS='+(results.length-fail)+' FAIL='+fail+' INTEGRATION_BLOCKED='+integration.filter(x=>x.status==='BLOCKED').length);
 const at=process.argv.indexOf('--emit');if(at>=0){const dir=path.resolve(ROOT,process.argv[at+1]);assert(dir.startsWith(path.join(ROOT,'output/jade-v2-1/R4/A/A02/implementation')+path.sep));fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'r4-profile-pages.json'),JSON.stringify({results,integration,pass:results.length-fail,fail,notVerified:['W','CLOUD','C-I','D-A','D-I']},null,2)+'\n');}process.exitCode=fail?1:0;
}
if(require.main===module)run().catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={run};
