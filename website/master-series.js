'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 const catalog=byId('catalog'),exam=byId('exam'),results=byId('results'),status=byId('status');
 const prefix='nursing-master-series-v1:',labels='ABCD';
 let series=null,bank=null,record=null,profile=null,attempt=null,current=0,timer=null,shownSection=-1,visit=null,lastTimingSave=0,linkedPaper=new URLSearchParams(location.search).get('paper');
 function node(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
 function btn(txt,cb,cls){const b=node('button',txt,cls);b.type='button';b.addEventListener('click',cb);return b}
 function say(msg,bad=false){status.textContent=msg;status.className=bad?'status-error':''}
 function get(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch{return fallback}}
 function put(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{say('This browser could not save your attempt. Keep this page open. You can still complete the test.',true);return false}}
 function durationLabel(ms){if(!Number.isFinite(ms)||ms<0)return 'Not recorded';const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60);return (h?h+'h ':'')+m+'m '+s%60+'s'}
 function clock(ms){const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
 function updateRing(ring,time,ms,p){
  const left=Math.max(0,ms),fraction=Math.min(1,left/(p.sectionMinutes*60000));ring.style.setProperty('--remaining',String(fraction*100)+'%');ring.dataset.urgent=String(left<=5*60000);time.textContent=clock(left)
 }
 function view(target){catalog.hidden=target!==catalog;exam.hidden=target!==exam;results.hidden=target!==results;target.tabIndex=-1;target.focus({preventScroll:true});window.scrollTo(0,0)}
 function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';byId('theme').textContent=dark?'Light mode':'Dark mode'}
 try{setTheme(localStorage.getItem('nursing-theme')==='dark')}catch{setTheme(false)}
 byId('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';setTheme(dark);try{localStorage.setItem('nursing-theme',dark?'dark':'light')}catch{}};
 function liveKey(r){return prefix+'active:'+r.path}
 function historyKey(r){return prefix+'history:'+r.path}
 function safePath(p){return /^Mock-Tests\/(?:NORCET-Mains-Test-Series-\d{3}-160|NORCET-12-Staff-Nurse-Test-Series-\d{3}-100)\.md$/.test(p)}
 function validState(a,r){return a&&a.signature===r.signature&&typeof a.id==='string'&&Number.isFinite(a.start)&&Number.isFinite(a.lastSeen)&&a.lastSeen>=a.start&&a.answers&&typeof a.answers==='object'&&a.marked&&typeof a.marked==='object'}
 function elapsed(attempt){const n=Date.now();return Math.max(n,attempt.lastSeen,attempt.start)}
 function sectionAt(a,p){const n=Math.floor((elapsed(a)-a.start)/(p.sectionMinutes*60000));return n>=p.sections?null:{index:n,first:n*p.sectionQuestions,last:(n+1)*p.sectionQuestions-1,deadline:a.start+(n+1)*p.sectionMinutes*60000}}
 function remaining(a,p){return Math.max(0,a.start+p.minutes*60000-elapsed(a))}
 function initTiming(a,partial=false){if(!a.timing)a.timing={version:1,partial,questionMs:{},sectionMs:{}}}
 function endVisit(now=elapsed(attempt),stop=false){
  if(!visit||!attempt?.timing)return;
  const end=Math.max(visit.since,Math.min(now,visit.deadline)),delta=end-visit.since;
  if(delta>0){const t=attempt.timing;t.questionMs[visit.id]=(t.questionMs[visit.id]||0)+delta;t.sectionMs[visit.section]=(t.sectionMs[visit.section]||0)+delta}
  if(stop||end>=visit.deadline)visit=null;else visit.since=end
 }
 function startVisit(s){visit=null;if(document.visibilityState==='hidden'||!attempt?.timing)return;visit={id:bank[current].id,section:s.index,since:elapsed(attempt),deadline:s.deadline};attempt.timing.questionMs[visit.id]??=0}
 function updateAttempt(){attempt.lastSeen=elapsed(attempt);attempt.current=current;put(liveKey(record),attempt);lastTimingSave=Date.now()}
 function timeInExam(a,p){return Math.max(0,Math.min(p.minutes*60000,elapsed(a)-a.start))}
 function sectionElapsed(duration,p,index){return Math.max(0,Math.min(p.sectionMinutes*60000,duration-index*p.sectionMinutes*60000))}
 function subjectResults(items,a){
  const totals=new Map(),times=a.timing?.questionMs;
  for(const q of items){const chapter=q.extra?.match(/^\s*(?:\*\*)?Chapter(?:\*\*)?\s*:\s*(?:\*\*)?\s*([A-Za-z0-9-]+)\s*$/m)?.[1];if(!chapter)return null;
   if(!totals.has(chapter))totals.set(chapter,{chapter,attempted:0,correct:0,wrong:0,skipped:0,activeMs:times&&!a.timing.partial?0:null,activeMsPartial:!!a.timing?.partial});
   const r=totals.get(chapter),answer=a.answers[q.id];if(!answer)r.skipped++;else{r.attempted++;if(answer===q.key)r.correct++;else r.wrong++}
   if(Number.isFinite(times?.[q.id]))r.activeMs=(r.activeMs||0)+times[q.id]
  }
  return [...totals.values()].sort((a,b)=>a.chapter.localeCompare(b.chapter))
 }
 function historyDuration(row){return Number.isFinite(row.timing?.durationMs)?durationLabel(row.timing.durationMs):'time not recorded'}
 function getHistory(r){const rows=get(historyKey(r),[]);return Array.isArray(rows)?rows.filter(a=>a&&typeof a.id==='string'&&a.finishedAt&&a.outcome):[]}
 async function loadPaper(r){if(!safePath(r.path))throw Error('Invalid catalog path');const p=series.profiles[r.profile];if(!p||p.questions!==r.scoreable||p.questions!==p.sections*p.sectionQuestions||p.minutes!==p.sections*p.sectionMinutes)throw Error('Invalid exam profile');
  const resp=await fetch('./source-cache/'+r.path.split('/').map(encodeURIComponent).join('/'),{cache:'no-cache'});if(!resp.ok)throw Error('The approved paper could not be loaded.');
  const parsed=parseBank(await resp.text());if(parsed.items.length!==p.questions||parsed.rejected.length||bankSignature(parsed.items)!==r.signature)throw Error('The approved source does not match the catalog. Please try again after refreshing.');
  record=r;profile=p;bank=parsed.items
 }
 function format(r){const p=series.profiles[r.profile];return p.questions+' questions · '+p.minutes+' min · '+p.sections+' locked sections'}
 function drawCatalog(){
  if(timer)clearInterval(timer);timer=null;visit=null;say('');catalog.replaceChildren();view(catalog);
  const list=series.records;if(!list.length){catalog.append(node('p','No full-syllabus mock papers have been released yet. All papers are reviewed before becoming available.','card'));return}
  catalog.append(node('h2',list.length+' available full mock '+(list.length===1?'test':'tests')));
  const intro=node('p','Each test follows its stated examination profile. You can navigate within the active section only. At the section deadline, answers are locked and the next section opens. Correct answers earn 1 mark, incorrect answers lose one-third mark, and unanswered items earn 0.','muted');catalog.append(intro);
  const grid=node('div',undefined,'cards');catalog.append(grid);
  for(const r of list){
   const card=node('article',undefined,'card'),p=series.profiles[r.profile];card.dataset.paper=r.path;card.append(node('h3',r.title),node('p',format(r),'muted'),node('p',p.general?'80 nursing + 20 general knowledge/aptitude':'160 nursing questions • full Mains simulation'));
   const buttons=node('div',undefined,'buttons'),saved=get(liveKey(r),null);card.append(buttons);
   const start=btn('Start new test',()=>open(r,'new'),'primary');buttons.append(start);
   if(validState(saved,r)&&!saved.finishedAt)buttons.append(btn('Resume timed attempt',()=>open(r,'resume')));
   if(saved&&!validState(saved,r))card.append(node('p','A saved attempt belongs to an older paper version. Existing saved history will remain available.','muted'));
   const hist=getHistory(r);if(hist.length){const h=node('div',undefined,'history');h.append(node('strong','Saved results'));for(const row of hist){const score=row.outcome.score.toFixed(2);h.append(btn(new Date(row.finishedAt).toLocaleString()+' · '+score+'/'+row.outcome.total+' · '+historyDuration(row),()=>open(r,'history',row)))}card.append(h)}
   grid.append(card);if(linkedPaper===r.path&&safePath(linkedPaper)){card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'center'});linkedPaper=null}
  }
 }
 async function open(r,mode,row){
  say('Loading the approved paper…');
  try{await loadPaper(r);say('');if(mode==='history'){if(row.signature!==r.signature){showSummary(row,true);return}showSummary(row);return}
   const saved=get(liveKey(r),null);
   if(mode==='resume'){if(!validState(saved,r)||saved.finishedAt){drawCatalog();return}attempt=saved;initTiming(attempt,true)}
   else{if(validState(saved,r)&&!saved.finishedAt){if(!remaining(saved,profile)){attempt=saved;finish();return}if(!confirm('Replace the current unfinished attempt? Completed results are retained.'))return}const now=Date.now();current=0;attempt={id:globalThis.crypto?.randomUUID?.()||String(now)+'-'+Math.random(),signature:r.signature,start:now,lastSeen:now,answers:{},marked:{}};initTiming(attempt);updateAttempt()}
   shownSection=-1;const sect=sectionAt(attempt,profile);if(!sect){finish();return}current=Number.isInteger(attempt.current)&&attempt.current>=sect.first&&attempt.current<=sect.last?attempt.current:sect.first;view(exam);drawQuestion();timer=setInterval(tick,500)
  }catch(e){say(e.message||'Unable to open mock test.',true)}
 }
 function sync(){
  const saved=get(liveKey(record),null);
  if(validState(saved,record)&&saved.id===attempt.id){
   if(saved.finishedAt){attempt=saved;showSummary(attempt);return false}
   if(saved.lastSeen>attempt.lastSeen){attempt=saved;initTiming(attempt,true);visit=null;const s=sectionAt(attempt,profile);if(s&&current>=s.first&&current<=s.last)startVisit(s)}
  }else if(saved&&saved.id!==attempt.id){clearInterval(timer);timer=null;visit=null;drawCatalog();say('This attempt was changed in another tab.',true);return false}
  return true
 }
 function tick(){
  if(!attempt||!sync())return;
  const s=sectionAt(attempt,profile);if(!s){finish();return}
  if(s.index!==shownSection){endVisit(elapsed(attempt),true);current=s.first;updateAttempt();drawQuestion();say('Section '+(s.index+1)+' is open. Earlier sections are locked.')}
  const time=byId('section-clock'),ring=byId('section-ring'),total=byId('total-clock');if(time&&ring)updateRing(ring,time,s.deadline-elapsed(attempt),profile);if(total)total.textContent=clock(remaining(attempt,profile));if(visit&&Date.now()-lastTimingSave>=2000){endVisit();updateAttempt()}
 }
 function edit(cb){
  if(!sync())return;
  const s=sectionAt(attempt,profile);if(!s){finish();return}
  if(current<s.first||current>s.last){tick();return}
  const focused=document.activeElement;const focusedValue=focused?.matches('input[name=answer]')?focused.value:null;
  endVisit(elapsed(attempt),true);cb(bank[current]);updateAttempt();drawQuestion();if(focusedValue)exam.querySelector('input[name=answer][value='+focusedValue+']')?.focus({preventScroll:true})
 }
 function navigate(i){const s=sectionAt(attempt,profile);if(s&&i>=s.first&&i<=s.last){if(!sync())return;endVisit(elapsed(attempt),true);current=i;updateAttempt();drawQuestion()}else tick()}
 function drawQuestion(){
  const s=sectionAt(attempt,profile);if(!s){finish();return}shownSection=s.index;
  if(current<s.first||current>s.last)current=s.first;
  startVisit(s);exam.replaceChildren();const header=node('div',undefined,'exam-header'),section=node('strong','Section '+(s.index+1)+' of '+profile.sections);
  const clocks=node('div',undefined,'clock-group'),ring=node('div',undefined,'countdown-ring'),face=node('div',undefined,'countdown-face'),st=node('span',undefined,'timer'),tt=node('span',clock(remaining(attempt,profile)),'timer');ring.id='section-ring';ring.setAttribute('role','timer');ring.setAttribute('aria-label','Section time remaining');st.id='section-clock';tt.id='total-clock';face.append(st,node('span','SECTION','clock-caption'));ring.append(face);updateRing(ring,st,s.deadline-elapsed(attempt),profile);const total=node('div',undefined,'total-countdown');total.append(node('span','Total remaining','clock-caption'),tt);clocks.append(ring,total);
  header.append(section,clocks,btn('Save and leave',()=>{if(!sync())return;endVisit(elapsed(attempt),true);updateAttempt();drawCatalog()}));exam.append(header);
  const q=bank[current],box=node('article',undefined,'question');box.append(node('p','Question '+(current+1)+' of '+profile.questions,'muted'),node('h3',q.stem));const choices=node('fieldset',undefined,'choices');choices.append(node('legend','Select one answer'));
  for(let i=0;i<4;i++){const lab=node('label',undefined,'choice'),input=node('input');input.type='radio';input.name='answer';input.value=labels[i];input.checked=attempt.answers[q.id]===labels[i];input.onchange=()=>edit(q=>attempt.answers[q.id]=input.value);lab.append(input,node('span',labels[i]+'. '+q.options[i]));choices.append(lab)}box.append(choices);
  const controls=node('div',undefined,'buttons');const prev=btn('Previous',()=>navigate(current-1));prev.disabled=current===s.first;const next=btn('Next',()=>navigate(current+1),'primary');next.disabled=current===s.last;controls.append(prev,next,btn('Clear answer',()=>edit(q=>delete attempt.answers[q.id])),btn(attempt.marked[q.id]?'Remove review mark':'Mark for review',()=>edit(q=>{if(attempt.marked[q.id])delete attempt.marked[q.id];else attempt.marked[q.id]=true})));box.append(controls);exam.append(box);
  const nav=node('details',undefined,'review-panel');nav.open=true;nav.append(node('summary','Question navigation · current section only'),node('p','Green: answered · Dashed: marked for review.','muted'));const palette=node('div',undefined,'palette');for(let i=s.first;i<=s.last;i++){const qi=bank[i],b=btn(String(i+1),()=>navigate(i));b.dataset.state=attempt.marked[qi.id]?'review':attempt.answers[qi.id]?'answered':'unanswered';b.setAttribute('aria-label','Question '+(i+1)+' '+b.dataset.state);if(i===current)b.setAttribute('aria-current','true');palette.append(b)}nav.append(palette);exam.append(nav);
  const foot=node('div',undefined,'buttons');foot.append(btn('Finish entire exam',()=>{if(confirm('Submit the whole exam now? You cannot return to it. Unanswered questions receive zero.')&&sync())finish()},'primary'));exam.append(foot)
 }
 function finish(){
  if(!attempt.finishedAt){endVisit(elapsed(attempt),true);if(attempt.timing){attempt.timing.durationMs=timeInExam(attempt,profile);attempt.timing.sectionElapsedMs=Object.fromEntries(Array.from({length:profile.sections},(_,i)=>[i,sectionElapsed(attempt.timing.durationMs,profile,i)]))}attempt.finishedAt=Math.min(elapsed(attempt),attempt.start+profile.minutes*60000);attempt.lastSeen=Math.max(attempt.lastSeen,attempt.finishedAt);attempt.outcome=scoreBank(bank,attempt.answers,profile.penalty);const subjects=subjectResults(bank,attempt);if(subjects)attempt.subjects=subjects;const rows=getHistory(record).filter(a=>a.id!==attempt.id);put(historyKey(record),[{...attempt},...rows]);put(liveKey(record),attempt)}
  showSummary(attempt)
 }
 function showSummary(row,old=false){
  if(timer)clearInterval(timer);timer=null;visit=null;results.replaceChildren();view(results);say('');
  const score=row.outcome;results.append(node('h2',record.title+' results'),node('p',new Date(row.finishedAt).toLocaleString(),'muted'));
  const top=node('div',undefined,'result-card');top.append(node('h3','Score: '+score.score.toFixed(2)+' / '+score.total),node('p',score.correct+' correct · '+score.wrong+' wrong · '+score.skipped+' unanswered'),btn('Back to mock series',drawCatalog,'primary'));results.append(top);
  if(row.timing&&Number.isFinite(row.timing.durationMs)){
   const t=row.timing,active=Object.values(t.questionMs||{}).reduce((a,b)=>a+b,0),solved=Object.keys(row.answers||{}).map(k=>t.questionMs?.[k]).filter(Number.isFinite);
   const timePanel=node('section',undefined,'result-card');timePanel.append(node('h3','Time and accuracy'),node('p','Exam duration: '+durationLabel(t.durationMs)+' · Recorded question time: '+durationLabel(active)),node('p','Accuracy: '+(score.correct+score.wrong?Math.round(score.correct*100/(score.correct+score.wrong))+'%':'No answers')+' · Average time on answered questions: '+(solved.length?durationLabel(solved.reduce((a,b)=>a+b,0)/solved.length):'Not recorded')),node('p','Question time counts visible visits, including review. Exam duration includes time away because the official clock continues. '+(t.partial?'Timing began after an older attempt was resumed; individual times may be incomplete.':''),'muted'));
   for(let i=0;i<profile.sections;i++)timePanel.append(node('p','Section '+(i+1)+': '+durationLabel(t.sectionElapsedMs?.[i])+' elapsed · '+(t.sectionMs?.[i]===undefined?(t.partial?'Question time not recorded':'No recorded question visits'):durationLabel(t.sectionMs[i])+' on questions')));
   results.append(timePanel)
  }else results.append(node('p','Timing is not recorded for this older attempt.','muted'));
  if(Array.isArray(row.subjects)&&row.subjects.length){const details=node('details',undefined,'result-card');details.append(node('summary','Subject performance'));for(const r of row.subjects){details.append(node('p',r.chapter.replaceAll('-',' ')+' · '+r.correct+' correct / '+r.wrong+' wrong / '+r.skipped+' unanswered · '+(r.activeMs===null?'Time not recorded':durationLabel(r.activeMs)+(r.activeMsPartial?' (partial)':''))))}results.append(details)}
  if(old){results.append(node('p','This result is saved from an older version. Individual answer review is unavailable because the question source changed.'));return}
  const list=node('div',undefined,'result-list');results.append(node('h2','Answer review'),list);
  for(let i=0;i<bank.length;i++){const q=bank[i],a=row.answers[q.id],d=node('details',undefined,'result-card');d.append(node('summary','Q'+(i+1)+'. '+q.stem+' · '+(a===q.key?'Correct':a?'Incorrect':'Unanswered'),a===q.key?'good':a?'bad':'muted'));d.append(node('p','Your answer: '+(a||'Unanswered')+' · Correct answer: '+q.key));d.append(node('p','Time on this question: '+(Number.isFinite(row.timing?.questionMs?.[q.id])?durationLabel(row.timing.questionMs[q.id]):row.timing&&!row.timing.partial?'Not visited':'Not recorded'),'muted'));for(let j=0;j<4;j++)d.append(node('p',labels[j]+'. '+q.options[j]));d.append(node('p',q.explanation,'rationale'));list.append(d)}
 }
 addEventListener('storage',e=>{if(record&&e.key===liveKey(record)&&!exam.hidden)tick()});
 document.addEventListener('visibilitychange',()=>{if(!attempt||attempt.finishedAt||exam.hidden)return;if(document.visibilityState==='hidden'){if(sync()){endVisit(elapsed(attempt),true);updateAttempt()}}else{tick();const s=sectionAt(attempt,profile);if(!exam.hidden&&!visit&&s)startVisit(s)}});
 addEventListener('pagehide',()=>{if(attempt&&!attempt.finishedAt&&!exam.hidden){const saved=get(liveKey(record),null);if(!saved||saved.id===attempt.id&&!saved.finishedAt&&saved.lastSeen<=attempt.lastSeen){endVisit(elapsed(attempt),true);updateAttempt()}}});
 async function init(){try{const r=await fetch('./study-metrics.json',{cache:'no-cache'});if(!r.ok)throw Error('Mock catalog unavailable.');const data=await r.json();series=data.masterSeries||{profiles:{},records:[]};drawCatalog()}catch(e){say(e.message,true)}}
 init()
})();