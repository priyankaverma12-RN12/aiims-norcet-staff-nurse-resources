'use strict';
// Personal weekly mock only. Never calls a leaderboard service or claims a national rank.
const WeeklyChallenge=(()=>{
 const storageKey='nursing-local-weekly-mock-v1';
 const IST=330*60*1000,WEEK=7*86400000;
 function weekWindow(now=Date.now()){
  const shifted=new Date(now+IST),day=shifted.getUTCDay();
  const start=Date.UTC(shifted.getUTCFullYear(),shifted.getUTCMonth(),shifted.getUTCDate()-((day+6)%7))-IST;
  return {start,end:start+WEEK,id:new Date(start+IST).toISOString().slice(0,10)};
 }
 function releasedPapers(metrics){return (Array.isArray(metrics?.masterSeries?.records)?metrics.masterSeries.records:[]).filter(r=>r?.profile==='norcet-mains-practice'&&typeof r.path==='string'&&/^Mock-Tests\/[^/]+\.md$/.test(r.path)&&r.slots===160&&r.scoreable===160&&typeof r.signature==='string').sort((a,b)=>a.path.localeCompare(b.path))}
 function choose(metrics,window,previous){
  const papers=releasedPapers(metrics);if(!papers.length)return null;
  const match=previous?.week===window.id&&papers.find(r=>r.path===previous.path&&r.signature===previous.signature);
  return match||papers[Math.floor(window.start/WEEK)%papers.length];
 }
 function readChoice(store){try{return JSON.parse(store.getItem(storageKey)||'null')}catch{return null}}
 function remember(store,paper,window){if(!paper)return;try{store.setItem(storageKey,JSON.stringify({week:window.id,path:paper.path,signature:paper.signature}))}catch{}}
 function attempts(store,paper,window){
  if(!paper)return [];
  try{const data=JSON.parse(store.getItem('nursing-master-series-v1:history:'+paper.path)||'[]');
   return (Array.isArray(data)?data:[]).filter(r=>r?.signature===paper.signature&&Number.isFinite(r.finishedAt)&&r.finishedAt>=window.start&&r.finishedAt<window.end&&Number.isFinite(r.outcome?.score)).sort((a,b)=>b.outcome.score-a.outcome.score||a.finishedAt-b.finishedAt)
  }catch{return []}
 }
 return {weekWindow,releasedPapers,choose,readChoice,remember,attempts};
})();
function mountWeeklyChallenge(){
 if(document.documentElement.dataset.initialPage==='inner')return;
 const source=document.getElementById('chapter-insights-panel')||document.getElementById('performance-panel');
 if(!source||document.getElementById('weekly-challenge-panel'))return;
 const panel=node('details',undefined,'study-panel');panel.id='weekly-challenge-panel';panel.open=true;
 const body=node('div',undefined,'study-panel-body');panel.append(node('summary','Weekly NORCET practice challenge'),body);source.after(panel);
 let metrics=null;
 function render(){
  body.replaceChildren();const window=WeeklyChallenge.weekWindow(),paper=WeeklyChallenge.choose(metrics,window,WeeklyChallenge.readChoice(localStorage));
  const fmt=n=>new Date(n).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'});
  body.append(node('p','Week of '+fmt(window.start)+' – '+fmt(window.end-1)+' (India time)','muted'),node('p','Track your personal weekly full-syllabus mock. Results are saved on this browser only. Shared national leaderboard and percentile are not available yet.','muted'));
  if(!paper){body.append(node('p',metrics?'A released full-syllabus Mains mock is not available for this week yet.':'Checking the released mock series…','muted'));return}
  WeeklyChallenge.remember(localStorage,paper,window);const rows=WeeklyChallenge.attempts(localStorage,paper,window);
  body.append(node('h3',paper.title||'NORCET Mains practice mock'),node('p','160 questions · 180 minutes · Four timed sections · Negative marking','muted'));
  if(rows.length){const best=rows[0];body.append(node('strong','Best this week: '+best.outcome.score.toFixed(2)+' / 160'),node('p',rows.length+' completed attempt'+(rows.length===1?'':'s')+' on this paper','muted'))}
  else body.append(node('p','No completed attempts for this week.','muted'));
  const link=node('a','Open full-syllabus mock series →','panel-text-link');link.href='./master-series.html?paper='+encodeURIComponent(paper.path);body.append(link);
 }
 render();Promise.resolve(getMetrics()).then(v=>{metrics=v||{};render()}).catch(()=>{metrics={};render()});
 document.addEventListener('study-history-change',render);window.addEventListener('focus',render);window.addEventListener('storage',render);
}
if(typeof module!=='undefined')module.exports=WeeklyChallenge;
else document.addEventListener('DOMContentLoaded',mountWeeklyChallenge,{once:true});
