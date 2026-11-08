'use strict';
// Exact-clock, document-only, serialized in-memory transactions. Not SDK MVCC proof.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const h=require('./run-membership-sync');
const {ROOT,cloud,mock,db,rules,session,check,setTime,setWX,account,key}=h;
const auth=require(path.join(ROOT,'cloudfunctions/authAccount'));
const T=Date.parse('2026-10-15T00:00:00Z'), secrets=new Set(), results=[];
let seq=0, now=T;
const secret=v=>{if(v)secrets.add(v);return v};
const tick=t=>{now=t;setTime(t)};
const names=['accounts','account_credentials','account_sessions','account_device_grants','tenant_memberships','owner_entitlements','tenant_settings','auth_throttle','request_keys'];
const snapshot=()=>JSON.stringify(names.map(n=>mock.snapshot(n)));
const rows=n=>mock.snapshot(n);
const doc=(n,id)=>rows(n).find(r=>r._id===id);
const wx=()=>({OPENID:secret(crypto.randomBytes(24).toString('hex')),APPID:'r2test-app',ENV:'offline-only'});
function fixture(role='staff',selectedIdentity=role==='owner'?'owner':'user'){
  tick(T); const trusted=wx();setWX(trusted);
  const a=account('r2test-account',{initialIdentity:selectedIdentity,lastIdentity:selectedIdentity});
  const m=role==='owner'||role==='base'?null:{_id:'r2test-member-doc',memberId:'r2test-member',accountId:a._id,tenantId:'r2test-tenant',role,isActive:true,version:3};
  const e=role==='owner'?{_id:'r2test-entitlement',accountId:a._id,tenantId:'r2test-tenant',state:'active',version:2}:null;
  const scope={selectedIdentity,routeState:m||e?'ready':selectedIdentity==='owner'?'needsActivation':'needsBinding',tenantId:m?m.tenantId:e?e.tenantId:null,memberId:m?m.memberId:null,membershipDocId:m?m._id:null,membershipVersion:m?3:null,entitlementId:e?e._id:null,entitlementVersion:e?2:null,bindingVersion:1};
  const built=session.buildSessionRecord({accountId:a._id,authVersion:1,securityVersion:1,transportOpenId:trusted.OPENID,now:T});secret(built.token);
  Object.assign(built.record,{appId:trusted.APPID,environmentId:trusted.ENV,identityScope:scope});
  mock.reset({accounts:[a],account_sessions:[{_id:'r2test-session',...built.record}],tenant_memberships:m?[m]:[],owner_entitlements:e?[e]:[],tenant_settings:[{_id:'r2test-tenant',tenantDisplayName:'隔离代理'}]});
  return {a,m,e,scope,trusted,token:built.token,id:'r2test-session'};
}
async function call(action,fields={}){
  const r=await auth.main({schemaVersion:2,action,...fields});
  if(r.data)for(const k of ['sessionToken','contextToken','deviceToken','revokeSecret'])secret(r.data[k]);
  return r;
}
const refresh=(f,fields={})=>call('refreshContext',{sessionToken:f.token,clientRequestId:key('r2-'+ ++seq),...fields});
async function good(f,fields={}){const r=await refresh(f,fields);check(r.code===0,'REFRESH_'+r.code);return r.data}
async function legacyContext(f,overrides={},listed=true){
  const b=rules.buildContextRecord({accountId:f.a._id,identity:f.scope.routeState==='ready'?f.scope.selectedIdentity:'account',tenantId:f.scope.tenantId,memberId:f.scope.memberId,role:f.m?f.m.role:f.e?'admin':null,authVersion:1,securityVersion:1,membershipVersion:f.scope.membershipVersion,entitlementVersion:f.scope.entitlementVersion,sourceSessionId:f.id,now:T-700000});
  secret(b.token);const id='r2test-old-context-'+ ++seq;
  await db.collection('account_sessions').doc(id).set({data:{...b.record,...overrides}});
  await db.collection('account_sessions').doc(f.id).update({data:{identityScope:null,...(listed?{contextIds:[id]}:{})}});
  return id;
}
async function grant(f){const g=await call('enableDeviceResume',{sessionToken:f.token,clientRequestId:key('enable-'+ ++seq)});check(g.code===0,'ENABLE_'+g.code);return g.data}
const resume=g=>call('resumeDevice',{grantId:g.grantId,deviceToken:g.deviceToken,clientRequestId:key('resume-'+ ++seq)});
const logout=g=>call('logout',{grantId:g.grantId,revokeSecret:g.revokeSecret,clientRequestId:key('logout-'+ ++seq)});
const nativeTx=db.runTransaction.bind(db);
let failWrite=0, conflict=null, transactions=[], capacityCeiling=0;
db.runTransaction=async callback=>{
  let retried=false;
  while(true){
    const metric={reads:0,writes:0,committed:false};transactions.push(metric);
    try{return await nativeTx(async tx=>{const out=await callback({collection(name){return {doc(id){const d=tx.collection(name).doc(id);return Object.fromEntries(['get','set','update'].map(method=>[method,async(...args)=>{
      if(method==='get'){metric.reads++;if(capacityCeiling&&metric.reads+metric.writes>capacityCeiling)throw Error('SYNTHETIC_CAPACITY_REJECTION');const r=await d.get(...args);if(conflict&&conflict.name===name&&conflict.id===id&&!retried)throw Object.assign(Error('SIMULATED_MVCC_CONFLICT'),{r2Conflict:true});return r}
      metric.writes++;if(capacityCeiling&&metric.reads+metric.writes>capacityCeiling)throw Error('SYNTHETIC_CAPACITY_REJECTION');if(failWrite&&metric.writes===failWrite){failWrite=0;throw Error('INJECTED_WRITE_FAILURE')};return d[method](...args);
    }]))}}}});metric.committed=true;return out});}
    catch(e){if(e.r2Conflict&&conflict&&!retried){const mutate=conflict.mutate;conflict=null;retried=true;await mutate();continue}throw e}
  }
};
async function test(id,fn){try{const actual=await fn();results.push({id,result:'PASS',actual:actual||null});console.log(id+' PASS'+(actual?' '+JSON.stringify(actual):''))}catch(e){results.push({id,result:'FAIL',error:secrets.size&&[...secrets].some(s=>String(e.message).includes(s))?'REDACTED':e.message});console.log(id+' FAIL '+results.at(-1).error)}}
async function main(){
  const captured=[],logger=console.error;console.error=(...args)=>captured.push(JSON.stringify(args));
  await test('R2-N14-five-roles',async()=>{for(const role of ['user','staff','sales','finance','owner']){const f=fixture(role);const d=await good(f);check(d.role===(role==='owner'?'admin':role)&&d.nextIdentity===f.scope.selectedIdentity&&d.routeState==='ready'&&d.tenant.tenantId===f.scope.tenantId,'ROLE');}return {roles:5}});
  await test('R2-N17-two-deadlines',async()=>{const f=fixture();const d=await good(f);check(Number.isSafeInteger(d.sessionExpiresAt)&&d.sessionExpiresAt===T+7200000&&d.contextExpiresAt===T+600000&&d.expiresAt===d.sessionExpiresAt&&!('sessionToken'in d)&&d.authRevision==='R2','DEADLINES');});
  await test('R3-CLK-server-now-deadlines',async()=>{const f=fixture();tick(T+107);const d=await good(f);check(Number.isSafeInteger(d.serverNowMs)&&d.serverNowMs===T+107&&d.sessionExpiresAt-d.serverNowMs===7200000&&d.contextExpiresAt-d.serverNowMs===600000&&doc('account_sessions',f.id).lastSeenAt===d.serverNowMs,'SERVER_NOW_SAME_SAMPLE');});
  await test('R2-N20-scope-server-only',async()=>{const f=fixture();await db.collection('accounts').doc(f.a._id).update({data:{lastIdentity:'owner'}});const d=await good(f);check(d.identity==='user'&&d.role==='staff','LAST_IDENTITY_GUESS');});
  await test('R2-N25-base-account',async()=>{for(const identity of ['user','owner']){const f=fixture('base',identity);const d=await good(f);check(d.identity==='account'&&d.role===null&&d.tenant===null&&d.routeState===f.scope.routeState,'BASE');}});
  if(!process.argv.includes('--red')){
    await test('R2-N20-request-fields-and-source',async()=>{
      const f=fixture();for(const k of ['role','identity','tenantId','accountId','memberId','grantId','contextToken','transportOpenId','appId','environmentId','ip','limiterKey','unknown','serverNowMs'])check((await refresh(f,{[k]:'forged'})).code==='INVALID_PARAM','FIELD_'+k);
      for(const clientRequestId of ['short','x'.repeat(129),'非ASCII'.repeat(5),null])check((await refresh(f,{clientRequestId})).code==='INVALID_PARAM','REQUEST_ID');
      const before=snapshot();for(const field of ['OPENID','APPID','ENV']){setWX({...f.trusted,[field]:''});check((await refresh(f)).code==='UNAUTHORIZED','MISSING_SOURCE')}
      for(const field of ['OPENID','APPID','ENV']){setWX({...f.trusted,[field]:'foreign'});check((await refresh(f)).code==='UNAUTHORIZED','FOREIGN_SOURCE')}
      setWX(f.trusted);await db.collection('account_sessions').doc(f.id).update({data:{transportOpenId:''}});check((await refresh(f)).code==='CONTEXT_SCOPE_MISSING','OLD_EMPTY_SOURCE');
      check(rows('request_keys').length===0&&rows('auth_throttle').length===0,'INVALID_WRITES');check(before!==snapshot(),'PROBE_APPLIED');
    });
    await test('R2-N20-legacy-three-reconstruction-paths',async()=>{
      for(const mode of ['grant','contextIds','reverse-sourceSessionId']){const f=fixture();if(mode==='grant'){await grant(f);await db.collection('account_sessions').doc(f.id).update({data:{identityScope:null}})}else await legacyContext(f,{},mode==='contextIds');
        await db.collection('account_sessions').doc(f.id).update({data:{appId:'',environmentId:''}});
        await db.collection('accounts').doc(f.a._id).update({data:{lastIdentity:'owner'}});const d=await good(f);check(d.identity==='user'&&doc('account_sessions',f.id).identityScope.membershipDocId===f.m._id,'RECONSTRUCTION_'+mode);check(doc('account_sessions',f.id).appId===''&&doc('account_sessions',f.id).environmentId==='','LEGACY_SOURCE_REBOUND');}
      return {paths:3,naturallyExpiredContextsAccepted:2};
    });
    await test('R2-N20-legacy-reject-ambiguity-and-bad-links',async()=>{
      for(const variant of ['none','foreign-account','foreign-source','revoked','auth-version','security-version','conflict','membership-version']){const f=fixture();
        if(variant==='none')await db.collection('account_sessions').doc(f.id).update({data:{identityScope:null}});
        else{const overrides=variant==='foreign-account'?{accountId:'foreign'}:variant==='foreign-source'?{sourceSessionId:'foreign'}:variant==='revoked'?{revokedAt:T}:variant==='auth-version'?{authVersion:2}:variant==='security-version'?{securityVersion:2}:variant==='membership-version'?{membershipVersion:4}:{};await legacyContext(f,overrides);}
        if(variant==='conflict'){await db.collection('owner_entitlements').doc('r2test-extra-owner').set({data:{accountId:f.a._id,tenantId:'r2test-other',state:'active',version:1}});const b=rules.buildContextRecord({accountId:f.a._id,identity:'owner',tenantId:'r2test-other',authVersion:1,securityVersion:1,sourceSessionId:f.id,now:T-700000,entitlementVersion:1});secret(b.token);await db.collection('account_sessions').doc('r2test-conflicting-context').set({data:b.record});}
        const before=snapshot();check((await refresh(f)).code==='CONTEXT_SCOPE_MISSING','LEGACY_'+variant);check(snapshot()===before,'LEGACY_PARTIAL_WRITE');}
      return {rejectedVariants:8};
    });
    await test('R2-N20-scope-live-qualification-and-base-no-promotion',async()=>{
      for(const variant of ['version','inactive','tenant','account','missing','binding']){const f=fixture();if(variant==='binding')await db.collection('accounts').doc(f.a._id).update({data:{bindingVersion:2}});else await db.collection('tenant_memberships').doc(f.m._id).update({data:variant==='version'?{version:4}:variant==='inactive'?{isActive:false}:variant==='tenant'?{tenantId:'foreign'}:variant==='account'?{accountId:'foreign'}:{deleted:true}});check((await refresh(f)).code==='CONTEXT_EXPIRED','LIVE_'+variant);}
      const f=fixture('base');await db.collection('tenant_memberships').doc('r2test-new-member').set({data:{accountId:f.a._id,memberId:'r2test-new-member',tenantId:'r2test-tenant',role:'staff',version:1}});check((await good(f)).identity==='account','AUTO_PROMOTION');
    });
    await test('R2-N20-grant-scope-conflict-and-ambiguous-legacy-mapping',async()=>{
      const f=fixture();const g=await grant(f);await db.collection('account_device_grants').doc(g.grantId).update({data:{selectedIdentity:'owner'}});const before=snapshot();check((await refresh(f)).code==='CONTEXT_EXPIRED'&&snapshot()===before,'GRANT_SCOPE_CONFLICT');
      for(const role of ['staff','owner']){const v=fixture(role);await legacyContext(v);const name=role==='staff'?'tenant_memberships':'owner_entitlements', row=role==='staff'?v.m:v.e;await db.collection(name).doc('r2test-ambiguous').set({data:{...row,_id:'r2test-ambiguous'}});check((await refresh(v)).code==='CONTEXT_SCOPE_MISSING','AMBIGUOUS_'+role);}
      const linked=fixture(),valid=await grant(linked);await db.collection('account_device_grants').doc(valid.grantId).update({data:{sourceSessionId:'r2test-foreign-session',sessionIds:['r2test-foreign-session']}});check((await refresh(linked)).code==='DEVICE_GRANT_REVOKED','UNLINKED_GRANT');
    });
    await test('R2-N17-expiry-boundaries-and-read-only',async()=>{
      const f=fixture();const d=await good(f);const before=snapshot();
      for(const left of [30001,30000,1]){tick(d.contextExpiresAt-left);check((await call('getContext',{contextToken:d.contextToken})).code===0,'EARLY_EXPIRY');}
      tick(d.contextExpiresAt);check((await call('getContext',{contextToken:d.contextToken})).code==='CONTEXT_EXPIRED','EXPIRY_EQUAL');check(snapshot()===before,'GET_CONTEXT_WRITE');
      const freshContext=await good(f);const readBefore=snapshot();check((await call('getProfile',{contextToken:freshContext.contextToken})).code===0&&snapshot()===readBefore,'PROFILE_CONTEXT_WRITE');
    });
    await test('R2-N18-session-2h-12h-and-context-cap',async()=>{
      const f=fixture();tick(T+7200000);check((await refresh(f)).code==='UNAUTHORIZED','SESSION_EQUAL');
      const g=fixture();await db.collection('account_sessions').doc(g.id).update({data:{expiresAt:T+43200000,slidingMaxAt:T+43200000}});tick(T+43200000-1);const d=await good(g);check(d.sessionExpiresAt===T+43200000&&d.contextExpiresAt===d.sessionExpiresAt&&doc('account_sessions',g.id).createdAt===T,'12H_CAP');tick(T+43200000);check((await refresh(g)).code==='UNAUTHORIZED','12H_EQUAL');
    });
    await test('R2-N19-two-devices-twenty-refreshes',async()=>{
      const f=fixture();const b=session.buildSessionRecord({accountId:f.a._id,authVersion:1,securityVersion:1,transportOpenId:f.trusted.OPENID,now:T});secret(b.token);Object.assign(b.record,{identityScope:f.scope,appId:f.trusted.APPID,environmentId:f.trusted.ENV});await db.collection('account_sessions').doc('r2test-device-b').set({data:b.record});
      const original=doc('accounts',f.a._id);let latest;for(let i=0;i<20;i++){tick(T+i*60001);latest=await good(f);check((await call('getProfile',{sessionToken:b.token})).code===0,'DEVICE_B_INVALIDATED');}
      const current=doc('accounts',f.a._id);check(current.authVersion===original.authVersion&&current.securityVersion===original.securityVersion&&current.lastIdentity===original.lastIdentity,'GLOBAL_VERSION_CHANGE');check(latest.sessionExpiresAt===doc('account_sessions',f.id).expiresAt,'COMMITTED_EXPIRY');return {refreshes:20,authVersionDelta:0,securityVersionDelta:0,lastIdentityChanged:false,deviceBInvalidated:0};
    });
    await test('R2-N22-idempotency-and-secret-facts',async()=>{
      const f=fixture(),request=key('lost-response');const a=await good(f,{clientRequestId:request}),b=await good(f,{clientRequestId:request});check(a.contextToken!==b.contextToken&&rows('request_keys').length===1,'SECRET_REPLAY');
      const built=session.buildSessionRecord({accountId:f.a._id,authVersion:1,transportOpenId:f.trusted.OPENID,now:T});secret(built.token);Object.assign(built.record,{identityScope:f.scope,appId:f.trusted.APPID,environmentId:f.trusted.ENV});await db.collection('account_sessions').doc('r2test-second-session').set({data:built.record});
      const before=snapshot();check((await refresh({...f,token:built.token},{clientRequestId:request})).code==='IDEMPOTENCY_CONFLICT'&&snapshot()===before,'CROSS_SESSION_KEY');
      const facts=JSON.stringify(rows('request_keys'));check([...secrets].every(s=>!facts.includes(s)),'SECRET_IN_IDEMPOTENCY');
    });
    await test('R2-N22-session-limit-concurrency-and-window',async()=>{
      const f=fixture();const responses=await Promise.all(Array.from({length:20},()=>refresh(f)));check(responses.filter(r=>r.code===0).length===10&&responses.filter(r=>r.code==='RATE_LIMITED').length===10&&rows('account_sessions').filter(r=>r.kind==='context').length===10,'10_11_CONCURRENT');check(responses.filter(r=>r.code==='RATE_LIMITED').every(r=>r.retryAfterSeconds===60),'RETRY_AFTER');tick(T+59999);check((await refresh(f)).code==='RATE_LIMITED','WINDOW_59999');tick(T+60000);await good(f);return {requests:20,success:10,limited:10,afterWindowSuccess:1};
    });
    await test('R2-N22-source-failure-session-key-isolation',async()=>{
      const f=fixture();setWX({...f.trusted,CLIENTIP:'r2test-source-alias'});
      const sourceId=rules.hashToken('device-source:v1\0r2test-source-alias'),failureId=rules.hashToken('device-fail:v1\0grant-alias\0'+f.trusted.OPENID+'\0'+f.trusted.APPID+'\0'+f.trusted.ENV);
      await db.collection('auth_throttle').doc(failureId).set({data:{events:[T],lockedUntil:T+900000}});const failureBefore=JSON.stringify(doc('auth_throttle',failureId));
      for(let i=0;i<10;i++)await good(f);check((await refresh(f)).code==='RATE_LIMITED'&&doc('auth_throttle',sourceId).events.length===11&&JSON.stringify(doc('auth_throttle',failureId))===failureBefore,'ISOLATION');
      const ids=rows('auth_throttle').map(r=>r._id);check(ids.some(id=>/^ctxr2_[a-f0-9]{64}$/.test(id)),'SESSION_NAMESPACE');
      check(rows('auth_throttle').find(r=>r.kind==='context-refresh-session').events.length===10,'FAILED_ISSUANCE_COUNTED_AS_SUCCESS');
      await db.collection('auth_throttle').doc(sourceId).set({data:{events:Array(30).fill(T)}});tick(T+60000);const before=snapshot();check((await refresh(f)).code==='RATE_LIMITED'&&snapshot()===before,'SOURCE_LIMIT');
      return {sourceAttemptsBeforeSourceCap:11,successfulIssuances:10,oldFailureRowUnchanged:true};
    });
    await test('R2-N22-different-sessions-share-source-not-success-counter',async()=>{
      const f=fixture(),built=session.buildSessionRecord({accountId:f.a._id,authVersion:1,securityVersion:1,transportOpenId:f.trusted.OPENID,appId:f.trusted.APPID,environmentId:f.trusted.ENV,identityScope:f.scope,now:T});secret(built.token);await db.collection('account_sessions').doc('r2test-peer').set({data:built.record});setWX({...f.trusted,CLIENTIP:'r2test-source-alias'});
      for(let i=0;i<10;i++)await good(f);await good({...f,token:built.token});const counters=rows('auth_throttle').filter(r=>r.kind==='context-refresh-session');check(counters.length===2&&counters.map(r=>r.events.length).sort((a,b)=>a-b).join()==='1,10','SHARED_SESSION_COUNTER');check(rows('auth_throttle').find(r=>!r.kind).events.length===11,'SOURCE_NOT_SHARED');
    });
    await test('R2-N21-N22-every-write-rollback',async()=>{
      const f=fixture();const g=await grant(f);setWX({...f.trusted,CLIENTIP:'r2test-source-alias'});transactions=[];await good(f);const writes=transactions.at(-1).writes;
      for(let n=1;n<=writes;n++){const probe=fixture();await grant(probe);setWX({...probe.trusted,CLIENTIP:'r2test-source-alias'});const before=snapshot();failWrite=n;check((await refresh(probe)).code==='RETRYABLE'&&before===snapshot(),'PARTIAL_WRITE_'+n);}
      return {writeFailurePoints:writes,partialCommits:0};
    });
    await test('R2-N21-committed-revocation-and-simulated-conflict-retry',async()=>{
      for(const mode of ['logout','password','disable','owner-revoke']){const f=fixture(mode==='owner-revoke'?'owner':'staff'),g=await grant(f);const d=await good(f);
        const mutate=async()=>{if(mode==='logout'){check((await logout(g)).code===0,'LOGOUT');}else if(mode==='password')await db.collection('accounts').doc(f.a._id).update({data:{authVersion:2,securityVersion:2}});else if(mode==='disable')await db.collection('tenant_memberships').doc(f.m._id).update({data:{version:4,isActive:false}});else await db.collection('owner_entitlements').doc(f.e._id).update({data:{state:'revoked',version:3}})};
        conflict={name:'accounts',id:f.a._id,mutate};const r=await refresh(f);check(r.code!==0,'CONFLICT_RETRY_SIGNED');check((await call('getContext',{contextToken:d.contextToken})).code!==0,'OLD_CONTEXT_USABLE');check((await refresh(f)).code!==0,'POST_COMMIT_SIGNED');}
      return {competingCommitTypes:4,postRevocationSuccess:0,model:'synthetic conflict rollback, competing commit, callback retry; not SDK MVCC'};
    });
    await test('R2-N14-N18-resume-scope-deadlines-and-no-global-change',async()=>{
      for(const role of ['user','staff','sales','finance','owner']){const f=fixture(role),g=await grant(f);await db.collection('accounts').doc(f.a._id).update({data:{lastIdentity:role==='owner'?'user':'owner'}});const before=doc('accounts',f.a._id);tick(T+7200000);const r=await resume(g);check(r.code===0&&r.data.sessionExpiresAt===r.data.expiresAt&&r.data.contextExpiresAt===null,'RESUME_DEADLINE');const d=await good({...f,token:r.data.sessionToken});check(d.role===(role==='owner'?'admin':role),'RESUME_SCOPE');const after=doc('accounts',f.a._id);check(before.authVersion===after.authVersion&&before.securityVersion===after.securityVersion&&before.lastIdentity===after.lastIdentity,'RESUME_GLOBAL_VERSION');}
    });
    await test('R2-N25-base-grant-resume-does-not-promote',async()=>{
      for(const identity of ['user','owner']){const f=fixture('base',identity),g=await grant(f);const name=identity==='user'?'tenant_memberships':'owner_entitlements';await db.collection(name).doc('r2test-new-qualification').set({data:identity==='user'?{accountId:f.a._id,memberId:'r2test-new-qualification',tenantId:'r2test-tenant',role:'staff',version:1}:{accountId:f.a._id,tenantId:'r2test-tenant',state:'active',version:1}});const r=await resume(g);check(r.code===0&&r.data.routeState===f.scope.routeState,'BASE_RESUME_PROMOTED');const d=await good({...f,token:r.data.sessionToken});check(d.identity==='account'&&d.role===null&&d.tenant===null,'BASE_REFRESH_PROMOTED');}
    });
    await test('R2-N22-refresh-preserves-full-auth-and-no-grant',async()=>{
      const f=fixture();tick(T+300001);await good(f);check(doc('account_sessions',f.id).fullAuthenticatedAt===T&&rows('account_device_grants').length===0,'REFRESH_REAUTHENTICATED');check((await call('enableDeviceResume',{sessionToken:f.token,clientRequestId:key('stale-full-auth')})).code==='UNAUTHORIZED','BYPASS_FIVE_MINUTES');
      const fresh=fixture(),g=await grant(fresh);const r=await resume(g);const row=rows('account_sessions').find(s=>s.tokenHash===rules.hashToken(r.data.sessionToken));await good({...fresh,token:r.data.sessionToken});check(doc('account_sessions',row._id).fullAuthenticatedAt===null,'RESUME_REFRESH_FULL_AUTH');
    });
    await test('R2-N21-resume-revocation-interleaving',async()=>{
      for(const revokeFirst of [true,false]){const f=fixture(),g=await grant(f);if(revokeFirst){conflict={name:'account_device_grants',id:g.grantId,mutate:async()=>check((await logout(g)).code===0,'REVOKE_COMMIT')};check((await resume(g)).code==='DEVICE_GRANT_REVOKED','RESUME_AFTER_REVOKE');}else{const r=await resume(g);check(r.code===0,'RESUME_BEFORE');await good({...f,token:r.data.sessionToken});check((await logout(g)).code===0,'REVOKE_AFTER');}check((await resume(g)).code==='DEVICE_GRANT_REVOKED'&&rows('account_sessions').filter(r=>r.grantId===g.grantId).every(r=>!!r.revokedAt),'RESUME_REVOKE_CHAIN');}
      return {orders:2,postRevocationSuccess:0,model:'serialized commit and synthetic conflict retry'};
    });
    await test('R2-N22-growth-and-revoke-pressure',async()=>{
      const observations=[];
      for(const count of [10,720]){const f=fixture(),g=await grant(f);let current=f;const refreshOps=[];
        for(let i=0;i<count;i++){tick(T+i*60001);if(i%30===0){const r=await resume(g);check(r.code===0,'PRESSURE_RESUME');current={...f,token:r.data.sessionToken};}await good(current);refreshOps.push(transactions.at(-1).reads+transactions.at(-1).writes);}
        const contexts=rows('account_sessions').filter(r=>r.kind==='context'),sessions=rows('account_sessions').filter(r=>r.kind==='session');const grantRow=doc('account_device_grants',g.grantId);
        check(contexts.length===count&&contexts.every(c=>grantRow.sessionIds.includes(c._id)&&doc('account_sessions',c.sourceSessionId).contextIds.includes(c._id)),'LOST_ASSOCIATION');
        const metric={targetContexts:count,contexts:contexts.length,sessions:sessions.length,grantLinks:grantRow.sessionIds.length,grantBytes:Buffer.byteLength(JSON.stringify(grantRow)),maxSessionBytes:Math.max(...sessions.map(s=>Buffer.byteLength(JSON.stringify(s)))),refreshMaxDocumentOps:Math.max(...refreshOps),elapsedMs:now-T};
        if(count===720){const before=snapshot();capacityCeiling=40;try{check((await logout(g)).code==='RETRYABLE'&&snapshot()===before,'CAPACITY_PARTIAL_REVOKE')}finally{capacityCeiling=0}metric.syntheticCapacityCeiling=40;metric.syntheticCapacityFailureRolledBack=true;}
        transactions=[];check((await logout(g)).code===0,'PRESSURE_LOGOUT');metric.revokeDocumentOps=transactions.at(-1).reads+transactions.at(-1).writes;metric.unrevokedAfterRevoke=rows('account_sessions').filter(r=>r.grantId===g.grantId&&!r.revokedAt).length;metric.canonicalUsableContextsAfterRevoke=rows('account_sessions').filter(r=>r.kind==='context'&&rules.verifyContextRecord({record:r,account:doc('accounts',f.a._id),membership:f.m,entitlement:f.e,now}).ok).length;check(metric.unrevokedAfterRevoke===0&&metric.canonicalUsableContextsAfterRevoke===0,'REVOKE_GROWTH_GAP');observations.push(metric);
      }return {observations,realSdkCapacity:'NOT_VERIFIED; synthetic ceiling is not a cloud limit'};
    });
    await test('R2-N22-secret-scan-and-detector-positive',async()=>{
      const scan=text=>[...secrets].filter(s=>text.includes(s)).length;
      check(scan(JSON.stringify(captured))===0&&scan(JSON.stringify(results))===0,'SECRET_OUTPUT');
      const emitIndex=process.argv.indexOf('--emit');const target=emitIndex<0?null:path.resolve(ROOT,process.argv[emitIndex+1]);let files=0;
      const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(path.join(p,d.name)):[path.join(p,d.name)]);
      if(target){const evidence=path.dirname(target);if(fs.existsSync(evidence))for(const file of walk(evidence).filter(p=>/\.(md|json|log|js|cjs)$/.test(p))){files++;check(scan(fs.readFileSync(file,'utf8'))===0,'SECRET_PERSISTED');}}
      const intentional=secret(crypto.randomBytes(32).toString('hex'));check(scan(JSON.stringify({intentionalInMemoryLeak:intentional}))===1,'DETECTOR_FALSE_NEGATIVE');return {generatedValues:secrets.size,existingEvidenceFilesScanned:files,secretLeaks:0,inMemoryPositiveDetected:1,screenshots:'N/A'};
    });
  }
  console.error=logger;
  const summary={phase:process.argv.includes('--red')?'OLD_IMPLEMENTATION_RED':'IMPLEMENTATION_L',pass:results.filter(r=>r.result==='PASS').length,fail:results.filter(r=>r.result==='FAIL').length,results,limitations:['serialized in-memory transactions','synthetic conflict injection is not SDK MVCC','cloud/index/W/device/C-I NOT VERIFIED']};
  const emitIndex=process.argv.indexOf('--emit');if(emitIndex>=0){const dir=path.resolve(ROOT,process.argv[emitIndex+1]);const allowed=path.join(ROOT,'output/jade-v2-1/R2/B')+path.sep;if(!dir.startsWith(allowed))throw Error('EMIT_SCOPE');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'context-refresh-results.json'),JSON.stringify(summary,null,2)+'\n');}
  console.log('PASS='+summary.pass+' FAIL='+summary.fail+' MOCK_ONLY');process.exitCode=summary.fail?1:0;
}
main().catch(()=>{console.error('RUNNER_FAILURE');process.exitCode=1});
