'use strict';
const {createHash,randomBytes}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const SECTION_SIZE=40,SECTION_MS=45*60*1000,SECTIONS=4;
const LETTERS=['A','B','C','D'];
const digest=x=>createHash('sha256').update(x).digest('hex');
const tokenHash=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)?digest(token):null;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const validTime=n=>Number.isSafeInteger(n)&&n>0;

// This schedule is supplied by an operator from reviewed, released immutable papers.
// No sample exam or synthetic ranking is bundled with production.
function validateSchedule(input){
 if(!Array.isArray(input))throw Error('Schedule must be an array');
 const ids=new Set(),entries=[];
 for(const item of input){
  if(!item||typeof item.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(item.id)||ids.has(item.id)||!validTime(item.opensAt)||!validTime(item.closesAt)||item.closesAt-item.opensAt<SECTIONS*SECTION_MS||typeof item.paperPath!=='string'||!/^Mock-Tests\/[^/]+\.md$/.test(item.paperPath)||typeof item.signature!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(item.signature)||!Array.isArray(item.questions)||item.questions.length!==SECTIONS*SECTION_SIZE)throw Error('Invalid weekly exam configuration');
  ids.add(item.id);const used=new Set();
  const questions=item.questions.map((q,index)=>{
   if(!q||typeof q.id!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(q.id)||used.has(q.id)||typeof q.stem!=='string'||!q.stem.trim()||q.stem.length>3000||!q.options||Object.keys(q.options).length!==4||!LETTERS.every(k=>typeof q.options[k]==='string'&&q.options[k].trim()&&q.options[k].length<=2000)||!LETTERS.includes(q.key))throw Error('Invalid question at '+index);
   used.add(q.id);return {id:q.id,stem:q.stem,options:Object.fromEntries(LETTERS.map(k=>[k,q.options[k]])),key:q.key};
  });
  const data={id:item.id,opensAt:item.opensAt,closesAt:item.closesAt,paperPath:item.paperPath,signature:item.signature,questions};
  entries.push(Object.freeze({...data,paperDigest:digest(JSON.stringify(data))}));
 }
 entries.sort((a,b)=>a.opensAt-b.opensAt);for(let i=1;i<entries.length;i++)if(entries[i-1].closesAt>entries[i].opensAt)throw Error('Weekly exam windows overlap');
 return entries;
}

function createCompetition({storagePath,schedule,now=Date.now}){
 if(typeof storagePath!=='string'||!storagePath)throw Error('Persistent database path required');
 const exams=validateSchedule(schedule),byId=new Map(exams.map(e=>[e.id,e]));
 const db=new DatabaseSync(storagePath);
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
 db.exec(`CREATE TABLE IF NOT EXISTS entry (
  token_hash TEXT PRIMARY KEY, exam_id TEXT NOT NULL, paper_digest TEXT NOT NULL, alias TEXT NOT NULL,
  started_at INTEGER NOT NULL, deadline INTEGER NOT NULL, opt_in INTEGER NOT NULL,
  answers TEXT NOT NULL DEFAULT '{}', submitted_at INTEGER, thirds INTEGER, correct INTEGER, wrong INTEGER, skipped INTEGER
 ); CREATE INDEX IF NOT EXISTS ranking ON entry(exam_id,paper_digest,opt_in,thirds);`);
 const examInfo=e=>({id:e.id,opensAt:e.opensAt,closesAt:e.closesAt,paperPath:e.paperPath,signature:e.signature,questionCount:160,sections:4,sectionMinutes:45,practiceOnly:true});
 const currentExam=()=>exams.find(e=>e.opensAt<=now()&&now()<e.closesAt);
 function get(token){
  const hash=tokenHash(token),row=hash&&db.prepare('SELECT * FROM entry WHERE token_hash=?').get(hash);
  if(!row)throw fail(404,'Entry unavailable');
  const exam=byId.get(row.exam_id);if(!exam||exam.paperDigest!==row.paper_digest)throw fail(409,'Stored exam version unavailable');return {row,exam};
 }
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 function position(row){return Math.min(SECTIONS,Math.max(0,Math.floor((now()-row.started_at)/SECTION_MS)))}
 function finalize(row,exam){
  if(row.submitted_at!==null)return row;
  const answers=JSON.parse(row.answers);let correct=0,wrong=0;
  for(const q of exam.questions){if(answers[q.id]===q.key)correct++;else if(LETTERS.includes(answers[q.id]))wrong++}
  const skipped=exam.questions.length-correct-wrong,thirds=3*correct-wrong,submittedAt=Math.min(now(),row.deadline);
  db.prepare("UPDATE entry SET answers='{}',submitted_at=?,thirds=?,correct=?,wrong=?,skipped=? WHERE token_hash=? AND submitted_at IS NULL").run(submittedAt,thirds,correct,wrong,skipped,row.token_hash);
  return {...row,submitted_at:submittedAt,thirds,correct,wrong,skipped,answers:'{}'};
 }
 function start({consent,shareScore}={}){
  if(consent!==true||typeof shareScore!=='boolean')throw fail(400,'Explicit participation consent and score-sharing choice required');
  const exam=currentExam(),at=now();
  if(!exam||at+SECTION_MS*SECTIONS>exam.closesAt)throw fail(409,'No full weekly exam window remains');
  const token=randomBytes(32).toString('hex'),alias='Learner-'+randomBytes(8).toString('hex');
  db.prepare('INSERT INTO entry(token_hash,exam_id,paper_digest,alias,started_at,deadline,opt_in) VALUES(?,?,?,?,?,?,?)').run(digest(token),exam.id,exam.paperDigest,alias,at,at+SECTION_MS*SECTIONS,shareScore?1:0);
  return {token,exam:examInfo(exam),alias,startedAt:at,deadline:at+SECTION_MS*SECTIONS,shareScore};
 }
 function state(token){
  return transaction(()=>{const {row,exam}=get(token),at=now();
   if(row.submitted_at!==null||at>=row.deadline)return {completed:true,...result(finalize(row,exam),exam)};
   const section=position(row),answers=JSON.parse(row.answers),items=exam.questions.slice(section*SECTION_SIZE,(section+1)*SECTION_SIZE);
   return {completed:false,exam:examInfo(exam),section:section+1,sectionEndsAt:row.started_at+(section+1)*SECTION_MS,deadline:row.deadline,questions:items.map(({id,stem,options})=>({id,stem,options,answer:answers[id]??null}))};
  });
 }
 // Save or clear one selection. Locked and future sections cannot be changed.
 function answer(token,{questionId,option}={}){
  if(typeof questionId!=='string'||!(option===null||LETTERS.includes(option)))throw fail(400,'Invalid answer');
  return transaction(()=>{const {row,exam}=get(token),section=position(row);
   if(row.submitted_at!==null||now()>=row.deadline||section>=SECTIONS)throw fail(409,'Attempt closed');
   if(!exam.questions.slice(section*SECTION_SIZE,(section+1)*SECTION_SIZE).some(q=>q.id===questionId))throw fail(409,'Question section is locked or not yet available');
   const answers=JSON.parse(row.answers);if(option===null)delete answers[questionId];else answers[questionId]=option;
   db.prepare('UPDATE entry SET answers=? WHERE token_hash=?').run(JSON.stringify(answers),row.token_hash);return {saved:true};
  });
 }
 function result(row,exam){
  const share=Boolean(row.opt_in);
  const rank=share?rankOf(row,exam):null;
  return {exam:examInfo(exam),score:row.thirds/3,correct:row.correct,wrong:row.wrong,skipped:row.skipped,elapsedMs:row.submitted_at-row.started_at,shared:share,ranking:rank};
 }
 function submit(token){return transaction(()=>{const {row,exam}=get(token);return result(finalize(row,exam),exam)})}
 function settleExpired(exam){
  const rows=db.prepare('SELECT * FROM entry WHERE exam_id=? AND paper_digest=? AND submitted_at IS NULL AND deadline<=?').all(exam.id,exam.paperDigest,now());
  for(const row of rows)finalize(row,exam);
 }
 function rankingRows(exam){return db.prepare('SELECT alias,thirds FROM entry WHERE exam_id=? AND paper_digest=? AND opt_in=1 AND submitted_at IS NOT NULL ORDER BY thirds DESC,alias ASC').all(exam.id,exam.paperDigest)}
 function rankOf(row,exam){
  settleExpired(exam);const all=rankingRows(exam),higher=all.filter(x=>x.thirds>row.thirds).length,lower=all.filter(x=>x.thirds<row.thirds).length,equal=all.length-higher-lower;
  // Midrank percentile with tied scores, only when real comparison entries exist.
  return {rank:higher+1,participants:all.length,percentile:all.length>1?100*(lower+(equal-1)/2)/(all.length-1):null};
 }
 function leaderboard(id){
  const exam=byId.get(id);if(!exam)throw fail(404,'Exam unavailable');
  return transaction(()=>{settleExpired(exam);const rows=rankingRows(exam);return {exam:examInfo(exam),participants:rows.length,entries:rows.slice(0,100).map((r,i)=>({alias:r.alias,score:r.thirds/3,rank:rows.findIndex(x=>x.thirds===r.thirds)+1})),unproctored:true,identityVerified:false};});
 }
 function remove(token){const hash=tokenHash(token);if(hash)db.prepare('DELETE FROM entry WHERE token_hash=?').run(hash);return {removed:true}}
 function prune(before){if(!validTime(before)||before>now())throw Error('Invalid retention cutoff');return db.prepare('DELETE FROM entry WHERE deadline<?').run(before).changes}
 return {current:()=>{const x=currentExam();return x?examInfo(x):null},start,state,answer,submit,leaderboard,remove,prune,close:()=>db.close()};
}
module.exports={createCompetition,validateSchedule,SECTION_MS};
