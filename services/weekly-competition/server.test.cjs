'use strict';
const assert=require('node:assert/strict');
const {createCompetition,SECTION_MS}=require('./competition.cjs');
const {createServer}=require('./server.cjs');
(async()=>{
 const at=Date.now(),schedule=[{id:'fixture',opensAt:at-1,closesAt:at+8*SECTION_MS,paperPath:'Mock-Tests/Fixture.md',signature:'fixture',questions:Array.from({length:160},(_,i)=>({id:'Q'+(i+1),stem:'Test fixture '+i,key:'A',options:{A:'A',B:'B',C:'C',D:'D'}}))}];
 const api=createCompetition({storagePath:':memory:',schedule,now:()=>at});
 const origin='https://example.invalid',server=createServer(api,{origin});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 try{
  const base='http://127.0.0.1:'+server.address().port;
  const request=(path,method='GET',data,token,otherOrigin=origin)=>fetch(base+path,{method,headers:{origin:otherOrigin,...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})});
  assert.equal((await request('/weekly/current','GET',null,null,'https://other.invalid')).status,403);
  assert.equal((await request('/weekly/state')).status,401);
  const start=await request('/weekly/start','POST',{consent:true,shareScore:true});assert.equal(start.status,201);const {token}=await start.json();
  const exam=await (await request('/weekly/state','GET',null,token)).json();assert.equal(exam.questions.length,40);assert.equal(exam.questions[0].key,undefined);
  assert.equal((await request('/weekly/answer','POST',{questionId:'Q41',option:'A'},token)).status,409);
  assert.equal((await request('/weekly/answer','POST',{questionId:'Q1',option:'A'},token)).status,200);
  const score=await (await request('/weekly/submit','POST',{score:160},token)).json();assert.equal(score.score,1);
  await request('/weekly/entry','DELETE',null,token);
  const leaderboard=await (await request('/weekly/leaderboard/fixture')).json();assert.equal(leaderboard.participants,0);
  console.log('Weekly HTTP API tests passed');
 }finally{await new Promise(resolve=>server.close(resolve));api.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

(async()=>{const at=Date.now(),schedule=[{id:'verified-fixture',opensAt:at-1,closesAt:at+8*SECTION_MS,paperPath:'Mock-Tests/Fixture.md',signature:'fixture',questions:Array.from({length:160},(_,i)=>({id:'Q'+(i+1),stem:'Fixture '+i,key:'A',options:{A:'A',B:'B',C:'C',D:'D'}}))}];const api=createCompetition({storagePath:':memory:',schedule,now:()=>at,verifiedIdentitySecret:'fixture-secret-'.repeat(3)});const origin='https://example.invalid';assert.throws(()=>createServer(api,{origin}),/authentication adapter/);const server=createServer(api,{origin,resolveVerifiedSubject:()=> 'synthetic-verified-account'});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{const url='http://127.0.0.1:'+server.address().port+'/weekly/start';const start=data=>fetch(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(data)});assert.equal((await start({consent:true,shareScore:true,subject:'forged'})).status,400);assert.equal((await start({consent:true,shareScore:true})).status,201);assert.equal((await start({consent:true,shareScore:true})).status,409);console.log('Verified HTTP identity tests passed')}finally{await new Promise(resolve=>server.close(resolve));api.close()}})().catch(e=>{console.error(e);process.exitCode=1});
