'use strict';
// Document-only serialized substitute; failure/commit probes are synthetic, not SDK MVCC.
const t=require('./run-r4-entry-auth'),path=require('path');
const {h,auth,db,mock,rules,check,rows,key,call,reset,newAccount,WX,NOW,setWX,setTime}=t;
const agent=require(path.join(h.ROOT,'cloudfunctions/agentCode'));
const activation=require(path.join(h.ROOT,'cloudfunctions/activationService'));
const settings=require(path.join(h.ROOT,'cloudfunctions/tenantSettings'));
const redeem=require(path.join(h.ROOT,'cloudfunctions/activationService/lib/redeem'));
const NAMES=[...t.NAMES,'agent_codes','activation_codes','ledger_books','tenant_subscriptions'];
const snap=()=>JSON.stringify(NAMES.map(rows));
const act=fields=>activation.main({schemaVersion:2,action:'redeemActivation',...fields});
const bind=fields=>agent.main({schemaVersion:2,action:'bindV2',...fields});
const tenant=(action,fields)=>settings.main({schemaVersion:2,action,...fields});
async function make(identity='user') {
 reset();const d=await newAccount();let r=await call('selectEntryIdentity',{sessionToken:d.sessionToken,identity,expectedOnboardingVersion:1,clientRequestId:key()});check(r.code===0,'CHOOSE');
 r=await call('completeIdentityProfile',{sessionToken:d.sessionToken,identity,expectedPersonalVersion:1,expectedOnboardingVersion:2,
 personalProfile:{displayName:'离线个人',contactPhone:'13900000000'},identityProfile:identity==='user'?{shopName:'客户店名',shopAddress:'客户地址'}:{tenantDisplayName:'老板草稿'},clientRequestId:key()});check(r.code===0,'PROFILE');
 r=await call('refreshContext',{sessionToken:d.sessionToken,clientRequestId:key()});check(r.code===0,'BASE_CONTEXT');
 return {...d,contextToken:r.data.contextToken,identity};
}
async function addTarget(a,identity) {
 const account=rows('accounts')[0],b=account.onboarding;
 await db.collection('accounts').doc(a.accountId).update({data:{onboarding:{...b,[identity]:{...b[identity],profileCompletedAt:NOW,
 ...(identity==='user'?{serviceDraft:{shopName:'客户店名',shopAddress:'客户地址',contactPhone:'13900000000'}}:{agentDraft:{tenantDisplayName:'老板草稿'}})}}}});
}
async function bindArgs(a) {
 await db.collection('tenant_settings').doc('offline-existing').set({data:{tenantId:'offline-existing',tenantDisplayName:'既有代理',version:1,employeeScopeVersion:1}});
 await db.collection('agent_codes').doc('offline-existing-code').set({data:{code:'BND001',tenant_id:'offline-existing',active:true}});
 await db.collection('tenant_subscriptions').doc('offline-existing').set({data:{tenantId:'offline-existing',planCode:'free',planName:'免费版',memberLimit:10,activeMemberCount:0,usageVersion:1,status:'active',periodStartAt:null,periodEndAt:null,version:1}});
 return {contextToken:a.contextToken,publicCode:'BND001',expectedBindingVersion:1,clientRequestId:key()};
}
async function actArgs(a,extra={}) {
 const activationCode='ACT-R4-OFFLINE-0001';await db.collection('activation_codes').doc(redeem.activationCodeHash(activationCode)).set({data:{state:'issued'}});
 return {contextToken:a.contextToken,activationCode,tenantName:'老板草稿',publicAgentCode:'R4T001',expectedOnboardingVersion:3,clientRequestId:key(),...extra};
}
async function sendBind(a,extra={}) {
 let captured;auth._test.setSmsSender(async(_p,c,purpose)=>{check(purpose==='bindPhone','PURPOSE');captured=c;});
 const fields={sessionToken:a.sessionToken,phoneE164:t.phone,purpose:'bindPhone',clientRequestId:key(),...extra};
 const r=await call('sendCode',fields);check(r.code===0,'BIND_SEND:'+r.code);
 return {sessionToken:a.sessionToken,phoneE164:fields.phoneE164,challengeId:r.data.challengeId,code:captured,clientRequestId:key()};
}
async function ownerContext(a) {
 const current=rows('accounts').find(x=>x._id===a.accountId),e=rows('owner_entitlements').find(x=>x.accountId===a.accountId);
 const built=rules.buildContextRecord({accountId:a.accountId,authVersion:current.authVersion,securityVersion:current.securityVersion,
 identity:'owner',role:'admin',tenantId:e.tenantId,entitlementVersion:e.version,now:Date.now()});
 await db.collection('account_sessions').doc('test-owner-context').set({data:built.record});return built.token;
}
async function fault(fn,atWrite,commit=false) {
 const original=db.runTransaction;let attempted=0;
 db.runTransaction=callback=>original(async tx=>{
   const facade={collection:n=>({doc:id=>{const doc=tx.collection(n).doc(id);return Object.fromEntries(['get','set','update'].map(method=>[method,async(...args)=>{
    if(method!=='get'&&++attempted===atWrite)throw Error('SYNTHETIC_WRITE_FAILURE');return doc[method](...args);
   }]));}})};
   const r=await callback(facade);if(commit&&attempted>0)throw Error('SYNTHETIC_COMMIT_FAILURE');return r;
 });
 try{return {result:await fn(),attempted};}finally{db.runTransaction=original;}
}
async function run(){let pass=0,fail=0;
 const test=async(id,fn)=>{try{await fn();pass++;console.log(id+' PASS');}catch(e){fail++;console.log(id+' FAIL '+e.message);}};
 await test('USER-COMPLETE-OWNER-INCOMPLETE',async()=>{
  const a=await make('user'),fields=await actArgs(a),before=snap();check((await act(fields)).code==='FORBIDDEN','TARGET_OWNER');check(snap()===before,'NO_ACTIVATION_WRITES');
  const missing={...fields};delete missing.expectedOnboardingVersion;check((await act(missing)).code!==0,'NO_LEGACY_DOWNGRADE');
 });
 await test('OWNER-COMPLETE-USER-INCOMPLETE',async()=>{
  const a=await make('owner'),fields=await bindArgs(a),before=snap();check((await bind(fields)).code==='FORBIDDEN','TARGET_USER');check(snap()===before,'NO_BIND_WRITES');
 });
 await test('N23-LEGACY-FIRST-NEW-IDENTITY-CANNOT-OMIT-FIELD',async()=>{
  const a=await make('user');const account=rows('accounts')[0],legacy={...account,initialIdentity:'user'};delete legacy.onboardingRevision;delete legacy.onboarding;
  const seed=Object.fromEntries(NAMES.map(n=>[n,rows(n)]));seed.accounts=[legacy];mock.reset(seed);
  const fields=await actArgs(a);check((await act(fields)).code==='FORBIDDEN','OLD_ACCOUNT_FIRST_OWNER');
 });
 await test('N24-N27-BIND-DRAFT-IDEMPOTENCY-AND-SOURCE-REPLAY',async()=>{
  const a=await make(),fields=await bindArgs(a);check((await bind(fields)).code===0,'BIND_OK');
  const user=rows('users')[0];check(user.nick_name==='客户店名'&&user.shop_address==='客户地址'&&user.phone==='13900000000','DRAFT_IN_USERS');
  const before=snap();check((await bind(fields)).code===0&&snap()===before,'BIND_REPLAY_NO_DUPLICATE');
  const account=rows('accounts')[0];await db.collection('accounts').doc(account._id).update({data:{onboarding:{...account.onboarding,user:{...account.onboarding.user,profileCompletedAt:null}}}});
  check((await bind(fields)).code==='FORBIDDEN','REPLAY_TARGET_RECHECK');
 });
 await test('N44-REFERRAL-QR-SCENE-ASSIGNS-SALES',async()=>{
  agent._test.setReferralSecret('offline-referral-scene-secret');
  let a=await make(),fields=await bindArgs(a);
  await db.collection('tenant_memberships').doc('scene-sales').set({data:{memberId:'scene-sales',tenantId:'offline-existing',role:'sales',isActive:true,version:1}});
  const salesRef=agent._test.buildReferralSceneRef('offline-existing','scene-sales');
  check(/^v1[A-Za-z0-9_-]{16}$/.test(salesRef),'SCENE_REF_SHAPE');
  let result=await bind({...fields,salesRef});
  const user=rows('users')[0];
  check(result.code===0&&user.assignedSalesId==='scene-sales'&&user.assignedVia==='referral','SCENE_BIND_ASSIGNS_SALES');
  a=await make();fields=await bindArgs(a);
  await db.collection('tenant_memberships').doc('scene-sales').set({data:{memberId:'scene-sales',tenantId:'offline-existing',role:'sales',isActive:true,version:1}});
  const tampered=salesRef.slice(0,-1)+(salesRef.endsWith('A')?'B':'A');
  const before=snap();result=await bind({...fields,salesRef:tampered});
  check(result.code==='INVALID_PARAM'&&snap()===before,'SCENE_TAMPER_REJECTED');
  agent._test.setReferralSecret('');
 });
 await test('N24-BIND-EVERY-WRITE-AND-COMMIT-ROLLBACK',async()=>{
  for(let at=1;at<=7;at++){const a=await make(),fields=await bindArgs(a),before=snap();const r=await fault(()=>bind(fields),at);check(r.result.code==='RETRYABLE'&&r.attempted===at&&snap()===before,'WRITE_'+at);}
  const a=await make(),fields=await bindArgs(a),before=snap();const r=await fault(()=>bind(fields),Infinity,true);check(r.result.code==='RETRYABLE'&&snap()===before,'COMMIT_ROLLBACK');
 });
 await test('N26-OWNER-SAME-NAME-AND-MODIFIED-NAME-CAS',async()=>{
  for(const change of [false,true]){const a=await make('owner'),fields=await actArgs(a,{tenantName:change?'修改代理':'老板草稿'}),r=await act(fields);check(r.code===0,'ACTIVATE:'+r.code);
   const account=rows('accounts')[0],ts=rows('tenant_settings').find(x=>x.tenantId===r.data.tenantId);
   check(account.onboarding.version===(change?4:3)&&r.data.onboardingVersion===account.onboarding.version&&account.personalProfileVersion===2,'ONLY_ONBOARDING_PLUS');
   check(ts.tenantDisplayName===fields.tenantName&&ts.agentProfileVersion===1&&account.onboarding.owner.agentDraft.tenantDisplayName===fields.tenantName,'CONFIRMED_NAME');
   check(!account.onboarding.user.profileCompletedAt&&account.onboarding.user.serviceDraft.shopName==='','NO_CROSS_DRAFT');
   const before=snap();check((await act(fields)).code===0&&snap()===before,'ACT_REPLAY_BEFORE_OLD_CAS');
   check((await act({...fields,expectedOnboardingVersion:4})).code==='IDEMPOTENCY_CONFLICT','REPLAY_VERSION_CONFLICT');
   check((await act({...fields,tenantName:'不同',clientRequestId:fields.clientRequestId})).code==='IDEMPOTENCY_CONFLICT','REPLAY_NAME_CONFLICT');
  }
 });
 await test('N26-STALE-CAS-TYPES-AND-EVERY-WRITE-ROLLBACK',async()=>{
  let a=await make('owner'),fields=await actArgs(a),before=snap();check((await act({...fields,expectedOnboardingVersion:2})).code==='VERSION_CONFLICT'&&snap()===before,'STALE_CAS');
  for(const v of [0,1.5,'3',null])check((await act({...fields,expectedOnboardingVersion:v})).code==='INVALID_PARAM','VERSION_TYPE');
  for(let at=1;at<=8;at++){a=await make('owner');fields=await actArgs(a,{tenantName:'修改代理'});before=snap();const r=await fault(()=>act(fields),at);check(r.result.code==='RETRYABLE'&&r.attempted===at&&snap()===before,'ACT_WRITE_'+at);}
  a=await make('owner');fields=await actArgs(a,{tenantName:'修改代理'});before=snap();const r=await fault(()=>act(fields),Infinity,true);check(r.result.code==='RETRYABLE'&&snap()===before,'ACT_COMMIT_ROLLBACK');
 });
 await test('N26-OWNER-CONCURRENCY-AND-BOTH-TARGETS-ISOLATED',async()=>{
  const a=await make('user');await addTarget(a,'owner');let fields=await actArgs(a);const r=await Promise.all([act(fields),act({...fields,clientRequestId:key()})]);
  check(r.filter(x=>x.code===0).length===1&&rows('owner_entitlements').length===1,'OWNER_AT_MOST_ONE');
  const b=await bindArgs(a);check((await bind(b)).code===0,'INDEPENDENT_USER_BIND');
  check(rows('users')[0].nick_name==='客户店名'&&rows('tenant_settings').find(x=>x.tenantId!=='offline-existing').tenantDisplayName==='老板草稿','NO_TARGET_CROSS_COPY');
 });
  await test('N32-BIND-PHONE-REVOKE-AND-PASSWORD-REMAINS-DISABLED',async()=>{
  const a=await make(),grant=await call('enableDeviceResume',{sessionToken:a.sessionToken,clientRequestId:key()});check(grant.code===0,'GRANT_SETUP');
    const proof=await sendBind(a),beforeProfile=JSON.stringify(rows('accounts')[0].personalProfile);check((await call('passwordLogin',{phoneE164:t.phone,password:''})).code==='SERVICE_UNAVAILABLE','NO_DEFAULT_PASSWORD');
  const r=await call('bindPhoneCredential',proof);check(r.code===0&&r.data.bound&&r.data.requiresReauthentication&&!r.data.sessionToken&&!r.data.contextToken,'BIND_OK_NO_TOKEN');
  const account=rows('accounts')[0],credential=rows('account_credentials').find(x=>x.kind==='phone');check(account.authVersion===2&&account.securityVersion===2&&account.credentialVersion===2&&!credential.password&&JSON.stringify(account.personalProfile)===beforeProfile,'CREDENTIAL_NOT_CONTACT');
  check((await call('getContext',{contextToken:a.contextToken})).code==='CONTEXT_EXPIRED','CONTEXT_REVOKED');
  check((await call('resumeDevice',{grantId:grant.data.grantId,deviceToken:grant.data.deviceToken,clientRequestId:key()})).code==='DEVICE_GRANT_REVOKED','GRANT_REVOKED');
  check((await call('bindPhoneCredential',proof)).code==='UNAUTHORIZED','NO_REPLAY_WITH_REVOKED_SESSION');
    const fresh=await t.entry(await t.challenge());check(fresh.code===0,'PHONE_REAUTH');
    const recoverProof=await t.challenge('recover');check((await call('recoverPassword',{...recoverProof,newPassword:'离线 新密码 123456789',clientRequestId:key()})).code==='SERVICE_UNAVAILABLE','RECOVER_DISABLED');
    check((await call('passwordLogin',{phoneE164:t.phone,password:'离线 新密码 123456789'})).code==='SERVICE_UNAVAILABLE','PASSWORD_LOGIN_STAYS_DISABLED');
 });
 await test('N13-N32-PHONE-OCCUPIED-NO-MERGE-NO-TRANSFER',async()=>{
  const a=await make(),proof=await sendBind(a),id='cred_phone_'+rules.hashToken(t.phone).slice(0,32);
  await db.collection('account_credentials').doc(id).set({data:{kind:'phone',phoneE164:t.phone,accountId:'foreign-account'}});
  const before=snap(),r=await call('bindPhoneCredential',proof);check(r.code==='PHONE_ALREADY_BOUND'&&snap()===before,'OCCUPIED_NO_WRITE');check(!JSON.stringify(r).includes('foreign-account'),'NO_FOREIGN_DETAILS');
 });
 await test('N13-BIND-PHONE-CROSS-SESSION-ACCOUNT-SOURCE-VERSION',async()=>{
  for(const variant of ['session','account','openid','app','env','security','auth','revoked','disabled']){
   const a=await make(),proof=await sendBind(a),ch={...rows('auth_challenges')[0]};let event={...proof};
    if(variant==='session'){const second=await t.entry(await t.challenge());event.sessionToken=second.data.sessionToken;}
   if(variant==='account'){const b=await make();await db.collection('auth_challenges').doc(ch._id).set({data:ch});event.sessionToken=b.sessionToken;}
   if(['openid','app','env'].includes(variant))setWX({...WX,[variant==='openid'?'OPENID':variant==='app'?'APPID':'ENV']:'different'});
   if(variant==='security'||variant==='auth')await db.collection('accounts').doc(a.accountId).update({data:{[variant==='security'?'securityVersion':'authVersion']:2}});
   if(variant==='revoked')await db.collection('account_sessions').doc(rows('account_sessions').find(s=>s.kind==='session')._id).update({data:{revokedAt:NOW}});
   if(variant==='disabled')await db.collection('accounts').doc(a.accountId).update({data:{status:'disabled'}});
   const before=snap();check((await call('bindPhoneCredential',event)).code!==0&&snap()===before,'BIND_SCOPE:'+variant);
  }
 });
 await test('N13-N14-BIND-PHONE-PURPOSE-ATTEMPTS-EXPIRY',async()=>{
  for(const purpose of ['entry','login','register','recover','bind']){const a=await make(),proof=await t.challenge(purpose),before=snap();check((await call('bindPhoneCredential',{...proof,sessionToken:a.sessionToken,clientRequestId:key()})).code==='AUTH_FAILED'&&snap()===before,'OTHER_PURPOSE:'+purpose);}
  let a=await make(),proof=await sendBind(a);for(let i=1;i<=5;i++){check((await call('bindPhoneCredential',{...proof,code:proof.code==='111111'?'222222':'111111',clientRequestId:key()})).code==='AUTH_FAILED','WRONG');check(rows('auth_challenges')[0].attempts===i,'PERSIST_WRONG');}
  check((await call('bindPhoneCredential',proof)).code==='AUTH_FAILED','FIVE_LOCKS');
  a=await make();proof=await sendBind(a);setTime(NOW+300000);check((await call('bindPhoneCredential',proof)).code==='CODE_EXPIRED','BIND_EXPIRY');
 });
 await test('N32-BIND-PHONE-ALL-WRITES-COMMIT-CONCURRENCY',async()=>{
  for(let at=1;at<=6;at++){const a=await make(),proof=await sendBind(a),before=snap();const r=await fault(()=>call('bindPhoneCredential',proof),at);check(r.result.code==='RETRYABLE'&&r.attempted===at&&snap()===before,'PHONE_WRITE_'+at);}
  let a=await make(),proof=await sendBind(a),before=snap();let r=await fault(()=>call('bindPhoneCredential',proof),Infinity,true);check(r.result.code==='RETRYABLE'&&snap()===before,'PHONE_COMMIT');
  a=await make();proof=await sendBind(a);const concurrent=await Promise.all([call('bindPhoneCredential',proof),call('bindPhoneCredential',{...proof,clientRequestId:key()})]);
  check(concurrent.filter(x=>x.code===0).length===1&&rows('account_credentials').filter(c=>c.kind==='phone').length===1,'ONE_BIND_SUCCESS');
 });
 await test('N15-N16-SEND-BIND-QUOTA-AND-UNKNOWN',async()=>{
  let a=await make();auth._test.setSmsSender(null);const event={sessionToken:a.sessionToken,phoneE164:t.phone,purpose:'bindPhone',clientRequestId:key()};
  check((await call('sendCode',event)).code==='SERVICE_UNAVAILABLE'&&rows('auth_challenges').length===0,'NO_FAKE_SENT');
  let count=0;auth._test.setSmsSender(async()=>{count++;});check((await call('sendCode',event)).code===0&&(await call('sendCode',event)).code===0&&count===1,'SAME_KEY_NO_SEND');
  for(const purpose of ['entry','login','register','recover','bind'])check((await call('sendCode',{phoneE164:t.phone,purpose,clientRequestId:key()})).code==='RETRYABLE','SHARED_QUOTA');
  a=await make();let captured;auth._test.setSmsSender(async(_p,c)=>{captured=c;h.failNext('request_keys');});
  const e={...event,sessionToken:a.sessionToken,clientRequestId:key()};check((await call('sendCode',e)).code==='RETRYABLE','UNKNOWN_FINALIZATION');
  const ch=rows('auth_challenges')[0];check(ch.deliveryState==='reserved'&&(await call('bindPhoneCredential',{sessionToken:a.sessionToken,phoneE164:t.phone,challengeId:ch._id,code:captured,clientRequestId:key()})).code==='AUTH_FAILED','UNKNOWN_NOT_CONSUMABLE');
 });
 await test('N28-N30-AGENT-NAME-CAS-IDEM-AUDIT-ONLY',async()=>{
  const a=await make('owner'),r=await act(await actArgs(a));check(r.code===0,'OWNER_SETUP');const token=await ownerContext(a),ts=rows('tenant_settings')[0];
  const before=snap(),get=await tenant('get',{contextToken:token});check(get.code===0&&get.data.agentProfileVersion===1&&get.data.canEditAgentProfile&&snap()===before,'GET_READONLY');
  const fields={contextToken:token,tenantDisplayName:'老板草稿',expectedVersion:1,clientRequestId:key()};
  let result=await tenant('updateAgentProfile',fields);check(result.code===0&&result.data.unchanged&&result.data.agentProfileVersion===1,'SAME_NAME_NO_CHANGE');check(!rows('request_keys').some(k=>k.audit),'SAME_NAME_NO_AUDIT');
  const k=key();result=await tenant('updateAgentProfile',{...fields,tenantDisplayName:' 新代理名 ',clientRequestId:k});check(result.code===0&&result.data.agentProfileVersion===2&&!result.data.unchanged,'NEW_NAME');
  const after=rows('tenant_settings')[0];check(after.tenantDisplayName==='新代理名'&&after.defaultRequestUnit===ts.defaultRequestUnit&&after.version===ts.version&&after.tenantId===ts.tenantId,'NAME_ONLY_FIELDS');
  check(rows('request_keys').filter(k=>k.audit).length===1&&rows('agent_codes')[0].code==='R4T001','AUDIT_AND_PUBLIC_CODE');
  const stable=snap();check((await tenant('updateAgentProfile',{...fields,tenantDisplayName:' 新代理名 ',clientRequestId:k})).code===0&&snap()===stable,'NAME_REPLAY_NO_AUDIT_DUP');
  check((await tenant('updateAgentProfile',{...fields,tenantDisplayName:'另一名',clientRequestId:k})).code==='IDEMPOTENCY_CONFLICT','NAME_PAYLOAD_CONFLICT');
  check((await tenant('updateAgentProfile',{...fields,tenantDisplayName:'其他',clientRequestId:key()})).code==='VERSION_CONFLICT','NAME_STALE_CAS');
 });
 await test('N29-OWNER-ONLY-AND-FINANCE-UNIT-PERMISSION',async()=>{
  const a=await make('owner'),r=await act(await actArgs(a)),owner=await ownerContext(a),tenantId=r.data.tenantId;
  for(const role of ['user','staff','sales','finance']){
   const id='deny-'+role,m={_id:'m-'+role,memberId:'m-'+role,accountId:id,tenantId,role,isActive:true,version:1};await db.collection('accounts').doc(id).set({data:h.account(id)});await db.collection('tenant_memberships').doc(m._id).set({data:m});
   const c=rules.buildContextRecord({accountId:id,authVersion:1,securityVersion:1,identity:'user',tenantId,memberId:m.memberId,role,membershipVersion:1,now:NOW});await db.collection('account_sessions').doc('c-'+role).set({data:c.record});
   const before=snap();check((await tenant('updateAgentProfile',{contextToken:c.token,tenantDisplayName:'越权',expectedVersion:1,clientRequestId:key()})).code==='FORBIDDEN'&&snap()===before,'DENY:'+role);
   const get=await tenant('get',{contextToken:c.token});check(get.code===0&&!get.data.canEditAgentProfile,'NO_EDIT_CAPABILITY');
   if(role==='finance'){const unit=await tenant('update',{contextToken:c.token,defaultRequestUnit:'litre',version:1,clientRequestId:key()});check(unit.code===0,'FINANCE_UNIT_RETAINED');}
  }
  check((await tenant('updateAgentProfile',{contextToken:owner,tenantDisplayName:'老板新名',expectedVersion:1,clientRequestId:key()})).code===0,'OWNER_CAN_EDIT');
  check(rows('tenant_settings')[0].defaultRequestUnit==='litre'&&rows('tenant_settings')[0].version===2,'NAME_NOT_UNIT_VERSION');
  check((await tenant('updateAgentProfile',{contextToken:owner,tenantId:'foreign',tenantDisplayName:'伪造',expectedVersion:2,clientRequestId:key()})).code==='INVALID_PARAM','TENANT_NOT_CLIENT_AUTH');
 });
 await test('N30-AGENT-NAME-ROLLBACK-CONCURRENCY-AND-REVOKED-REPLAY',async()=>{
  for(const at of [1,2,Infinity]){const a=await make('owner');await act(await actArgs(a));const token=await ownerContext(a),before=snap();const r=await fault(()=>tenant('updateAgentProfile',{contextToken:token,tenantDisplayName:'事务名',expectedVersion:1,clientRequestId:key()}),at,at===Infinity);check(r.result.code==='RETRYABLE'&&snap()===before,'NAME_ROLLBACK:'+at);}
  const a=await make('owner');await act(await actArgs(a));const token=await ownerContext(a),fields={contextToken:token,tenantDisplayName:'并发甲',expectedVersion:1,clientRequestId:key()};
  const r=await Promise.all([tenant('updateAgentProfile',fields),tenant('updateAgentProfile',{...fields,tenantDisplayName:'并发乙',clientRequestId:key()})]);check(r.filter(x=>x.code===0).length===1&&r.some(x=>x.code==='VERSION_CONFLICT'),'NAME_ONE_WINNER');
  await db.collection('accounts').doc(a.accountId).update({data:{status:'disabled'}});check((await tenant('updateAgentProfile',fields)).code==='CONTEXT_EXPIRED','AUTH_BEFORE_NAME_REPLAY');
 });
 await test('N28-N37-N39-STRICT-INPUT-AND-SECRET-STORAGE',async()=>{
  const a=await make('owner');await act(await actArgs(a));const token=await ownerContext(a);
  for(const name of ['',' ','😀'.repeat(51)])check((await tenant('updateAgentProfile',{contextToken:token,tenantDisplayName:name,expectedVersion:1,clientRequestId:key()})).code==='INVALID_PARAM','NAME_LENGTH');
  check((await tenant('updateAgentProfile',{contextToken:token,tenantDisplayName:'😀'.repeat(50),expectedVersion:1,clientRequestId:key()})).code===0,'NAME_UNICODE_LIMIT');
  check((await tenant('unknownR4Action',{contextToken:token})).code==='INVALID_PARAM','NO_UNKNOWN_SUCCESS');
  const b=await make(),proof=await sendBind(b),r=await call('bindPhoneCredential',proof);check(r.code===0,'BIND_STORAGE_SETUP');
  const stored=JSON.stringify([rows('account_sessions'),rows('request_keys'),rows('auth_challenges')]),facts=JSON.stringify([rows('request_keys'),rows('auth_challenges')]);check(!stored.includes(b.sessionToken)&&!stored.includes('"'+proof.code+'"')&&!stored.includes('"sessionToken"')&&!facts.includes(WX.OPENID),'NO_SECRET_IN_FACTS');
 });
 await test('N32-SAME-PHONE-NO-CHANGE-AND-SINGLE-PHONE-ACCOUNT',async()=>{
  let a=await make(),id='cred_phone_'+rules.hashToken(t.phone).slice(0,32);
  await db.collection('account_credentials').doc(id).set({data:{kind:'phone',phoneE164:t.phone,accountId:a.accountId,password:{preserve:'opaque'}}});
  const proof=await sendBind(a),r=await call('bindPhoneCredential',proof);check(r.code===0&&r.data.unchanged&&!r.data.requiresReauthentication&&rows('accounts')[0].securityVersion===1,'SAME_PHONE_NO_SECURITY_CHANGE');
  const before=snap();check((await call('bindPhoneCredential',proof)).code===0&&snap()===before,'SAME_PHONE_IDEM');
  check(rows('account_credentials').find(c=>c._id===id).password.preserve==='opaque','PRESERVE_PASSWORD');
  a=await make();const p=await sendBind(a),q=await sendBind(a,{phoneE164:'+8613800000001'});
  const concurrent=await Promise.all([call('bindPhoneCredential',p),call('bindPhoneCredential',q)]);check(concurrent.filter(x=>x.code===0).length===1&&rows('account_credentials').filter(c=>c.kind==='phone').length===1,'DIFFERENT_PHONES_ONE_ACCOUNT_WINNER');
 });
 await test('N34-REVOKE-GRANT-EVERY-WRITE-ROLLBACK',async()=>{
  for(let at=1;at<=9;at++){
   const a=await make();check((await call('enableDeviceResume',{sessionToken:a.sessionToken,clientRequestId:key()})).code===0,'GRANT_FIXTURE');
   const proof=await sendBind(a),before=snap(),r=await fault(()=>call('bindPhoneCredential',proof),at);
   check(r.result.code==='RETRYABLE'&&r.attempted===at&&snap()===before,'GRANT_REVOKE_ROLLBACK:'+at);
  }
 });
 await test('N23-LEGACY-MODERN-OWNER-SCOPE-FIRST-USER-GATE',async()=>{
  const a=await make('owner'),seed=Object.fromEntries(NAMES.map(n=>[n,rows(n)]));delete seed.accounts[0].onboardingRevision;delete seed.accounts[0].onboarding;mock.reset(seed);
  const fields=await bindArgs(a),before=snap();check((await bind(fields)).code==='FORBIDDEN'&&snap()===before,'STORED_OWNER_SCOPE_NOT_USER_COMPLETION');
 });
 await test('N28-N29-FINANCE-UNIT-DOES-NOT-RESTORE-STALE-NAME',async()=>{
  const a=await make('owner'),actResult=await act(await actArgs(a)),owner=await ownerContext(a),tenantId=actResult.data.tenantId;
  const id='interleave-finance',m={_id:'interleave-member',memberId:'interleave-member',accountId:id,tenantId,role:'finance',isActive:true,version:1};
  await db.collection('accounts').doc(id).set({data:h.account(id)});await db.collection('tenant_memberships').doc(m._id).set({data:m});
  const c=rules.buildContextRecord({accountId:id,authVersion:1,securityVersion:1,identity:'user',tenantId,memberId:m.memberId,role:'finance',membershipVersion:1,now:NOW});await db.collection('account_sessions').doc('interleave-context').set({data:c.record});
  const original=db.collection.bind(db);let injected=false;
  db.collection=name=>{
   const collection=original(name);
   if(name!=='tenant_settings')return collection;
   return new Proxy(collection,{get(target,property){
    if(property!=='doc'){const v=target[property];return typeof v==='function'?v.bind(target):v;}
    return docId=>{
     const doc=target.doc(docId);
     return {...doc,update:async options=>{
      if(!injected&&options.data.defaultRequestUnit){
       injected=true;
       check((await tenant('updateAgentProfile',{contextToken:owner,tenantDisplayName:'交错新名',expectedVersion:1,clientRequestId:key()})).code===0,'INTERLEAVED_NAME');
      }
      return doc.update(options);
     }};
    };
   }});
  };
  try{check((await tenant('update',{contextToken:c.token,defaultRequestUnit:'litre',version:1,clientRequestId:key()})).code===0,'FINANCE_UNIT');}finally{db.collection=original;}
  const row=rows('tenant_settings')[0];check(injected&&row.tenantDisplayName==='交错新名'&&row.agentProfileVersion===2&&row.defaultRequestUnit==='litre'&&row.version===2,'NO_STALE_ROW_OVERWRITE');
 });
 console.log('PASS='+pass+' FAIL='+fail+' MOCK_ONLY; SDK/CLOUD/SMS/DEVICE/C-I NOT_RUN');process.exitCode=fail?1:0;
}
if(require.main===module)run().catch(()=>{console.error('R4_PROFILE_RUNNER_FAILURE');process.exitCode=1;});
