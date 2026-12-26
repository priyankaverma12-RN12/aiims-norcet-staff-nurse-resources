'use strict';
// Read existing learner records; never create an answer, score or ranking.
// The only new storage is today's chosen challenge bank, on this browser.
const LearningInsights=(()=>{
 const challengeKey='nursing-daily-challenge-v1';
 const count=5;
 const safeArray=x=>Array.isArray(x)?x:[];
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00'));
 function dateShift(day,n){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 function studyStreak(routine,today){
  const days=Object.keys(routine?.days||{}).filter(d=>validDay(d)&&d<=today&&Object.values(routine.days[d]||{}).some(keys=>safeArray(keys).length>0)).sort();
  const active=new Set(days);let longest=0,run=0,previous=null;
  for(const day of days){run=previous&&dateShift(previous,1)===day?run+1:1;longest=Math.max(longest,run);previous=day}
  let cursor=active.has(today)?today:dateShift(today,-1),current=0;
  while(active.has(cursor)){current++;cursor=dateShift(cursor,-1)}
  return {current,longest,activeToday:active.has(today)};
 }
 function activeBanks(metrics){
  const banks=new Map();
  for(const chapter of safeArray(metrics?.chapters))for(const r of safeArray(chapter.records)){
   if(typeof r?.path!=='string'||!r.path.startsWith('Chapters/')||!r.scoreable||!Array.isArray(r.questionKeys)||metrics.resources?.[r.path]?.draft)continue;
   const id=r.path.split('/')[1];if(!id)continue;
   banks.set(r.path,{...r,chapter:id,keys:new Set(r.questionKeys)});
  }
  return banks;
 }
 function chapterRows(metrics,routine,outcomes,timing,today){
  const banks=activeBanks(metrics),chapters=new Map();
  for(const [path,record] of banks){
   let row=chapters.get(record.chapter);
   if(!row){row={chapter:record.chapter,attempted:0,correct:0,incorrect:0,due:0,unknown:0,timed:0,timeMs:0,topics:[]};chapters.set(record.chapter,row)}
   const topic={path,attempted:0,incorrect:0,due:0};
   for(const key of record.keys){
    const outcome=outcomes.get(path)?.get(key);
    if(outcome==='correct'||outcome==='incorrect'){row.attempted++;topic.attempted++;if(outcome==='correct')row.correct++;else{row.incorrect++;topic.incorrect++}}
    if(routine?.banks?.[path]?.questions?.[key]?.due<=today){row.due++;topic.due++}
   }
   if(topic.incorrect||topic.due)row.topics.push(topic);
  }
  for(const t of safeArray(timing)){
   const record=banks.get(t?.path);if(!record?.keys.has(t.fingerprint)||!Number.isFinite(t.durationMs)||t.durationMs<0||!['correct','incorrect'].includes(t.outcome))continue;
   const row=chapters.get(record.chapter);row.timed++;row.timeMs+=t.durationMs;
  }
  return [...chapters.values()].filter(r=>r.attempted||r.due||r.timed).map(r=>({...r,accuracy:r.attempted?100*r.correct/r.attempted:null,averageMs:r.timed?r.timeMs/r.timed:null,topics:r.topics.sort((a,b)=>b.due-a.due||b.incorrect-a.incorrect||a.path.localeCompare(b.path))})).sort((a,b)=>(a.attempted>=5?0:1)-(b.attempted>=5?0:1)||(a.accuracy??101)-(b.accuracy??101)||b.due-a.due||a.chapter.localeCompare(b.chapter));
 }
 function chooseChallenge(metrics,routine,today,previous){
  const eligible=[...activeBanks(metrics).values()].filter(r=>r.chapter!=='General-Knowledge-and-Aptitude'&&r.keys.size>=count&&['mcq','pyq'].includes(r.category)).sort((a,b)=>a.path.localeCompare(b.path));
  if(!eligible.length)return null;
  const retained=previous?.day===today&&eligible.find(r=>r.path===previous.path);
  let hash=2166136261;for(const c of today){hash=Math.imul(hash^c.charCodeAt(0),16777619)}
  const bank=retained||eligible[(hash>>>0)%eligible.length];
  const checked=new Set(safeArray(routine?.days?.[today]?.[bank.path]).filter(k=>bank.keys.has(k)));
  return {day:today,path:bank.path,checked:Math.min(count,checked.size),target:count};
 }
 function conceptForTopic(metrics,path){
  const parts=path.split('/'),chapter=parts[1];if(!chapter||parts[2]!=='MCQs')return null;
  const name=parts.at(-1),prefix=name.match(/^([0-9]+[A-Z]?)-/i)?.[1]?.toLowerCase();
  const normalize=t=>String(t||'').toLowerCase().replace(/\b(?:mcqs?|questions?|practice|theory|notes)\b/g,' ').replace(/\b\d+\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
  const label=normalize(metrics.resources?.[path]?.title||name.replace(/\.md$/i,''));
  const candidates=Object.entries(metrics.resources||{}).filter(([p,r])=>p.startsWith('Chapters/'+chapter+'/Concepts/')&&p.endsWith('.md')&&!r.draft&&!r.historical&&['Theory','Mixed theory and MCQ practice'].includes(r.type));
  const exact=candidates.filter(([,r])=>label&&normalize(r.title)===label);if(exact.length===1)return exact[0][0];if(exact.length>1)return null;
  const byPrefix=prefix?candidates.filter(([p])=>p.split('/').at(-1).match(/^([0-9]+[A-Z]?)-/i)?.[1]?.toLowerCase()===prefix):[];
  return byPrefix.length===1?byPrefix[0][0]:null;
 }
 function masterSubjects(metrics,store){
  const totals=new Map(),records=metrics?.masterSeries?.records;
  for(const paper of safeArray(records)){
   if(paper.profile!=='norcet-mains-practice'||paper.slots!==160||paper.scoreable!==160||typeof paper.signature!=='string')continue;
   let history=[];try{history=JSON.parse(store.getItem('nursing-master-series-v1:history:'+paper.path)||'[]')}catch{}
   const latest=safeArray(history).filter(r=>r?.signature===paper.signature&&Number.isFinite(r.finishedAt)&&Array.isArray(r.subjects)).sort((a,b)=>b.finishedAt-a.finishedAt)[0];
   if(!latest)continue;
   for(const s of latest.subjects){
    if(!s||typeof s.chapter!=='string'||!Number.isInteger(s.correct)||!Number.isInteger(s.wrong)||!Number.isInteger(s.skipped)||Math.min(s.correct,s.wrong,s.skipped)<0)continue;
    const row=totals.get(s.chapter)||{chapter:s.chapter,correct:0,wrong:0,skipped:0,activeMs:null,partial:false};row.correct+=s.correct;row.wrong+=s.wrong;row.skipped+=s.skipped;
    if(Number.isFinite(s.activeMs)&&s.activeMs>=0)row.activeMs=(row.activeMs||0)+s.activeMs;
    row.partial ||= Boolean(s.activeMsPartial)||!Number.isFinite(s.activeMs);totals.set(s.chapter,row);
   }
  }
  return [...totals.values()].sort((a,b)=>a.chapter.localeCompare(b.chapter));
 }
 function savedChallenge(store){try{return JSON.parse(store.getItem(challengeKey)||'null')}catch{return null}}
 function saveChallenge(store,challenge){if(!challenge)return;try{store.setItem(challengeKey,JSON.stringify({day:challenge.day,path:challenge.path}))}catch{}}
 function timingLabel(ms){if(!Number.isFinite(ms))return 'Not recorded';const seconds=Math.round(ms/1000);return seconds>=60?Math.floor(seconds/60)+'m '+seconds%60+'s':seconds+'s'}
 function weakTopics(row){return row.topics.slice(0,3)}
 function shareText(streak,challenge){return 'Nursing Study Hub • Daily challenge: '+challenge.checked+'/'+challenge.target+' questions checked. Study streak: '+streak.current+' day'+(streak.current===1?'':'s')+'.'}
 return {studyStreak,activeBanks,chapterRows,conceptForTopic,masterSubjects,chooseChallenge,savedChallenge,saveChallenge,timingLabel,weakTopics,shareText};
})();
function mountLearningInsights(){
 if(document.documentElement.dataset.initialPage==='inner')return;
 const source=document.getElementById('performance-panel');if(!source||document.getElementById('chapter-insights-panel'))return;
 const panel=node('details',undefined,'study-panel'),body=node('div',undefined,'study-panel-body');panel.id='chapter-insights-panel';
 panel.open=true;panel.append(node('summary','My chapter insights & daily challenge'),body);source.after(panel);
 let metrics=null,refreshPending=false;
 const label=p=>typeof knownTitle==='function'?knownTitle(p):p.split('/').at(-1).replace(/\.md$/i,'').replace(/-/g,' ');
 const link=(p,text,mode='')=>{const a=node('a',text,'panel-text-link');a.href='?doc='+encodeURIComponent(p)+mode;return a};
 const pill=(text)=>node('span',text,'insight-metric');
 function render(){
  body.replaceChildren();if(!metrics){body.append(node('p','Study insights are loading…','muted'));return}
  const routine=loadRoutine(),today=localDay(),streak=LearningInsights.studyStreak(routine,today);
  let timings=[];try{if(typeof readQuestionTimings==='function')timings=readQuestionTimings()}catch{}
  const chapterRows=LearningInsights.chapterRows(metrics,routine,latestTopicOutcomes(routine),timings,today);
  const challenge=LearningInsights.chooseChallenge(metrics,routine,today,LearningInsights.savedChallenge(localStorage));LearningInsights.saveChallenge(localStorage,challenge);
  const daily=node('section',undefined,'learning-challenge');
  daily.append(node('h3','Daily nursing challenge'),node('p','Study streak: '+streak.current+' day'+(streak.current===1?'':'s')+' · Best streak: '+streak.longest+' days','muted'));
  if(challenge){
   daily.append(node('p',label(challenge.path)),node('strong',challenge.checked+' / '+challenge.target+' questions checked today'));
   const progress=node('progress');progress.max=challenge.target;progress.value=challenge.checked;progress.setAttribute('aria-label','Daily nursing challenge progress');daily.append(progress);
   daily.append(link(challenge.path,challenge.checked===challenge.target?'Practise again →':'Start practice →','&session=quick'));
   const share=node('button','Share my progress');share.type='button';const status=node('p','','muted');status.setAttribute('role','status');
   share.onclick=async()=>{const text=LearningInsights.shareText(streak,challenge);try{if(navigator.share){await navigator.share({text});status.textContent='Shared.'}else if(navigator.clipboard){await navigator.clipboard.writeText(text);status.textContent='Progress copied.'}else{status.textContent=text}}catch(e){if(e?.name!=='AbortError')status.textContent='Could not share. '+text}};
   daily.append(share,status);
  }else daily.append(node('p','No eligible challenge bank is available.','muted'));
  const analytics=node('section',undefined,'learning-analytics');analytics.append(node('h3','Chapter performance'),node('p','Accuracy uses the latest checked result for each current question. A weak chapter has at least five checked questions and less than 60% accuracy. Time averages use recorded active question-view time, not entire exam elapsed time.','muted'));
  if(!chapterRows.length)analytics.append(node('p','Answer questions to see your chapter accuracy, revision priorities and timing here.','muted'));
  for(const row of chapterRows){
   const card=node('article',undefined,'insight-card'),copy=node('div',undefined,'insight-copy'),tags=node('div',undefined,'insight-metrics');
   copy.append(node('strong',row.chapter.replace(/-/g,' ')));
   if(row.attempted>=5&&row.accuracy<60)copy.append(node('span','Needs revision','muted'));
   tags.append(pill(row.accuracy===null?'Accuracy not recorded':row.accuracy.toFixed(1)+'% accuracy'),pill(row.correct+' / '+row.attempted+' correct'),pill(row.due+' due'),pill('Avg time: '+LearningInsights.timingLabel(row.averageMs)));
   if(row.timed)tags.append(pill(row.timed+' timed answers'));
   copy.append(tags);
   for(const topic of LearningInsights.weakTopics(row)){const action=node('p',undefined,'learning-recommendation');action.append(link(topic.path,(topic.due?'Revise due: ':'Review mistakes: ')+label(topic.path),topic.due?'&session=review':'&session=weak'));copy.append(action);const concept=LearningInsights.conceptForTopic(metrics,topic.path);if(concept){const review=node('p',undefined,'learning-recommendation');review.append(link(concept,'Review related concept →'));copy.append(review)}}
   card.append(copy);analytics.append(card);
  }
  const subjects=LearningInsights.masterSubjects(metrics,localStorage);
  if(subjects.length){const summary=node('section',undefined,'learning-analytics');summary.append(node('h3','Full-syllabus subject performance'),node('p','Latest completed attempt per released paper. Time is recorded active question time.','muted'));for(const s of subjects){const attempted=s.correct+s.wrong;summary.append(node('p',s.chapter.replace(/-/g,' ')+' · '+(attempted?(100*s.correct/attempted).toFixed(1)+'% accuracy':'No answers')+' · '+s.correct+' correct / '+s.wrong+' incorrect / '+s.skipped+' unanswered · '+LearningInsights.timingLabel(s.activeMs)+(s.partial&&s.activeMs!==null?' (partial)':'')))}analytics.append(summary)}
  body.append(daily,analytics);
 }
 function refresh(){if(refreshPending)return;refreshPending=true;queueMicrotask(()=>{refreshPending=false;render()})}
 for(const ev of ['study-progress-change','study-history-change','study-question-timing-change'])document.addEventListener(ev,refresh);
 window.addEventListener('focus',refresh);window.addEventListener('storage',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 render();Promise.resolve(getMetrics()).then(v=>{metrics=v||{};render()}).catch(()=>{body.replaceChildren(node('p','Chapter data could not load. Your saved records are safe.','muted'))});
}
if(typeof module!=='undefined')module.exports=LearningInsights;
else document.addEventListener('DOMContentLoaded',mountLearningInsights,{once:true});
