'use strict';
// Additive, device-local attempt timing. The original routine and quiz history keys are never rewritten here.
const QUESTION_TIMING_PREFIX='nursing-question-timing-v1:';
const QUESTION_TIMING_MODES=new Set(['timed','learning','quick','review','remaining','mistakes','saved','weak','pyq','master','master-prelims','master-mains']);
function timingPath(path){return typeof path==='string'&&path.length<=512&&/^(?:Chapters|Mock-Tests)\//.test(path)&&!/[?#%\\\u0000-\u001f]/.test(path)&&!path.split('/').some(x=>x==='..'||x==='.'||x==='')}
function timingIdentity(value,max=256){return typeof value==='string'&&value.length>0&&value.length<=max&&!/[\u0000-\u001f]/.test(value)}
function knownTimingMs(value){return Number.isFinite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER?Math.round(value):null}
function normalizeQuestionTiming(row){
 if(!row||!timingPath(row.path)||!timingIdentity(row.fingerprint)||!timingIdentity(row.attemptId,200)||!QUESTION_TIMING_MODES.has(row.mode)||!['correct','incorrect','skipped'].includes(row.outcome))return null;
 if(row.completedAt!==null&&(!Number.isFinite(row.completedAt)||row.completedAt<0))return null;
 if(row.durationMs!=null&&knownTimingMs(row.durationMs)===null)return null;
 const number=Number.isInteger(row.questionNumber)&&row.questionNumber>0&&row.questionNumber<=10000?row.questionNumber:null;
 return {path:row.path,fingerprint:row.fingerprint,attemptId:row.attemptId,mode:row.mode,outcome:row.outcome,completedAt:row.completedAt,durationMs:knownTimingMs(row.durationMs),...(number!==null?{questionNumber:number}:{})};
}
function questionTimingKey(row){return QUESTION_TIMING_PREFIX+encodeURIComponent(row.path)+':'+encodeURIComponent(row.fingerprint)+':'+encodeURIComponent(row.attemptId)}
const pendingQuestionTimingPaths=new Set();
let questionTimingEventScheduled=false;
function notifyQuestionTiming(path){
 if(typeof document==='undefined'||typeof CustomEvent==='undefined')return;
 pendingQuestionTimingPaths.add(path);if(questionTimingEventScheduled)return;questionTimingEventScheduled=true;
 const notify=()=>{questionTimingEventScheduled=false;const paths=[...pendingQuestionTimingPaths];pendingQuestionTimingPaths.clear();document.dispatchEvent(new CustomEvent('study-question-timing-change',{detail:{path:paths.length===1?paths[0]:null,paths}}))};
 if(typeof queueMicrotask==='function')queueMicrotask(notify);else Promise.resolve().then(notify);
}
function recordQuestionTiming(row,store=null){
 const normalized=normalizeQuestionTiming(row);if(!normalized)return false;
 try{
  store=store||localStorage;const key=questionTimingKey(normalized);
  // An attempt identity is immutable. Re-render, retry and reload cannot accumulate a second row.
  if(store.getItem(key)!==null){try{const existing=normalizeQuestionTiming(JSON.parse(store.getItem(key)));return !!existing&&questionTimingKey(existing)===key}catch{return false}}
  store.setItem(key,JSON.stringify(normalized));
  notifyQuestionTiming(normalized.path);
  return true;
 }catch{return false}
}
function readQuestionTimings(path=null,fingerprint=null,store=null){
 const rows=[];if(path!==null&&!timingPath(path))return rows;
 const prefix=path===null?QUESTION_TIMING_PREFIX:QUESTION_TIMING_PREFIX+encodeURIComponent(path)+':';
 try{store=store||localStorage;for(let i=0;i<store.length;i++){
  const key=store.key(i);if(typeof key!=='string'||!key.startsWith(prefix))continue;
  try{const row=normalizeQuestionTiming(JSON.parse(store.getItem(key)));if(row&&questionTimingKey(row)===key&&(path===null||row.path===path)&&(fingerprint===null||row.fingerprint===fingerprint))rows.push(row)}catch{}
 }}catch{}
 return rows.sort((a,b)=>(b.completedAt??0)-(a.completedAt??0)||a.path.localeCompare(b.path)||a.attemptId.localeCompare(b.attemptId));
}
function formatStudyDuration(value){
 const ms=knownTimingMs(value);if(ms===null)return 'Duration unavailable';
 const seconds=Math.floor(ms/1000);if(seconds===0)return '<1s';
 const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
 return [h?h+'h':'',m?m+'m':'',s?s+'s':''].filter(Boolean).join(' ');
}
// Timed exams keep counting in the background; expiration is capped by the original deadline.
function timedAttemptElapsed(startedAt,completedAt,deadline){
 if(![startedAt,completedAt,deadline].every(Number.isFinite)||startedAt<0||completedAt<startedAt||deadline<startedAt)return null;
 return knownTimingMs(Math.min(completedAt,deadline)-startedAt);
}
function questionTimingSummary(rows){
 const answers=(Array.isArray(rows)?rows:[]).filter(r=>r&&['correct','incorrect'].includes(r.outcome)),known=answers.filter(r=>knownTimingMs(r.durationMs)!==null),totalMs=known.reduce((n,r)=>n+knownTimingMs(r.durationMs),0),correct=answers.filter(r=>r.outcome==='correct').length;
 return {attempted:answers.length,correct,incorrect:answers.length-correct,accuracy:answers.length?100*correct/answers.length:null,known:known.length,unknown:answers.length-known.length,totalMs:known.length?totalMs:null,averageMs:known.length?Math.round(totalMs/known.length):null};
}
function newTimingAttemptId(prefix='question'){return prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))}
// The clock tracks only active visits. Callers pause on hidden/pagehide and leave on checking or navigation.
// Monotonic time is never persisted as a timestamp; snapshots carry only elapsed milliseconds.
function createActiveQuestionClock({now=()=>performance.now(),visible=()=>typeof document==='undefined'||document.visibilityState!=='hidden'}={}){
 const totals=new Map();let current=null,started=null;
 function pause(){if(current!==null&&started!==null){const end=now();if(Number.isFinite(end))totals.set(current,(totals.get(current)||0)+Math.max(0,end-started));started=null}}
 function resume(){if(current!==null&&started===null&&visible()){const t=now();if(Number.isFinite(t))started=t}}
 function enter(key){if(!timingIdentity(key))return false;pause();current=key;if(!totals.has(key))totals.set(key,0);resume();return true}
 function elapsed(key=current){if(!totals.has(key))return null;let value=totals.get(key);if(key===current&&started!==null){const t=now();if(Number.isFinite(t))value+=Math.max(0,t-started)}return knownTimingMs(value)}
 function leave(){const key=current;pause();current=null;return key===null?null:elapsed(key)}
 function snapshot(){return Object.fromEntries([...totals.keys()].map(k=>[k,elapsed(k)]))}
 function restore(values){leave();totals.clear();if(values&&typeof values==='object'&&!Array.isArray(values))for(const [k,v] of Object.entries(values))if(timingIdentity(k)&&knownTimingMs(v)!==null)totals.set(k,knownTimingMs(v))}
 return {enter,pause,resume,leave,elapsed,snapshot,restore,current:()=>current};
}
if(typeof module!=='undefined')module.exports={normalizeQuestionTiming,recordQuestionTiming,readQuestionTimings,formatStudyDuration,timedAttemptElapsed,questionTimingSummary,newTimingAttemptId,createActiveQuestionClock};
