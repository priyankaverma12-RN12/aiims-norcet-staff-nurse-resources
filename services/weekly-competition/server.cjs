'use strict';
// Optional service. Not part of GitHub Pages and not deployed by this repo.
const http=require('node:http'),fs=require('node:fs');
const {createCompetition}=require('./competition.cjs');
function createServer(api,{origin,resolveVerifiedSubject=null}={}){
 if(api.verifiedIdentityRequired&&typeof resolveVerifiedSubject!=='function')throw Error('Trusted server authentication adapter required');
 if(typeof origin!=='string'||!/^https:\/\/[A-Za-z0-9.-]+(?::\d+)?$/.test(origin))throw Error('An exact HTTPS browser origin is required');
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Vary','Origin');
  const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))};
  if(req.headers.origin&&req.headers.origin!==origin)return send(403,{error:'Origin not permitted'});
  if(req.headers.origin===origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','GET, POST, DELETE, OPTIONS')}
  if(req.method==='OPTIONS'){res.statusCode=204;return res.end()}
  const token=typeof req.headers.authorization==='string'?req.headers.authorization.match(/^Bearer ([a-f0-9]{64})$/)?.[1]:null;
  try{
   const url=new URL(req.url,'http://localhost'),route=url.pathname;
   if(url.search)return send(400,{error:'Query strings are not accepted'});
   const read=async()=>{
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw Object.assign(Error('JSON required'),{status:415});
    let body='';for await(const buf of req){body+=buf;if(Buffer.byteLength(body)>4096)throw Object.assign(Error('Request too large'),{status:413})}
    try{const data=JSON.parse(body);if(!data||Array.isArray(data)||typeof data!=='object')throw Error();return data}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}
   };
   if(req.method==='GET'&&route==='/weekly/current')return send(200,{exam:api.current()});
   const rank=route.match(/^\/weekly\/leaderboard\/([a-zA-Z0-9-]{1,80})$/);
   if(req.method==='GET'&&rank)return send(200,api.leaderboard(rank[1]));
   if(req.method==='POST'&&route==='/weekly/start'){const body=await read();if(Object.hasOwn(body,'subject')||Object.hasOwn(body,'trustedSubject'))return send(400,{error:'Client-provided identity is not accepted'});const subject=api.verifiedIdentityRequired?await resolveVerifiedSubject(req):null;return send(201,api.start(body,subject))}
   if(!token)return send(401,{error:'Entry token required'});
   if(req.method==='GET'&&route==='/weekly/state')return send(200,api.state(token));
   if(req.method==='POST'&&route==='/weekly/answer')return send(200,api.answer(token,await read()));
   if(req.method==='POST'&&route==='/weekly/submit')return send(200,api.submit(token));
   if(req.method==='DELETE'&&route==='/weekly/entry')return send(200,api.remove(token));
   return send(404,{error:'Route unavailable'});
  }catch(e){return send(e.status||500,{error:e.status?e.message:'Service temporarily unavailable'})}
 });
}
if(require.main===module){
 const schedule=JSON.parse(fs.readFileSync(process.env.WEEKLY_SCHEDULE_PATH,'utf8'));
 const api=createCompetition({storagePath:process.env.WEEKLY_DATABASE_PATH,schedule});
 const server=createServer(api,{origin:process.env.WEEKLY_ALLOWED_ORIGIN});
 server.listen(Number(process.env.PORT||8787),'127.0.0.1');
 function close(){server.close(()=>{api.close();process.exit(0)})}
 process.on('SIGINT',close);process.on('SIGTERM',close);
}
module.exports={createServer};
