'use strict';
function parseBank(md){
 const starts=[...md.matchAll(/^#{2,6}\s+(?:Q(?:uestion)?\s*)?(\d+)[.):]\s+(.+)$/gim)];
 const items=[], rejected=[];
 for(let i=0;i<starts.length;i++){
  const m=starts[i],end=starts[i+1]?.index??md.length,body=md.slice(m.index+m[0].length,end);
  const answers=[...body.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)];
  const before=body.split(/<details\b/i)[0].replace(/<!--[\s\S]*?-->/g,'');
  const opts=[...before.matchAll(/^[ \t]*(?:[-*][ \t]+)?(?:\*\*)?([A-D])[.)](?:\*\*)?[ \t]+(.+)$/gm)];
  const splitOption=opts.slice(0,-1).some((o,j)=>before.slice(o.index+o[0].length,opts[j+1].index).trim()!=='');
  const keys=answers.flatMap((a,j)=>[...a[1].matchAll(/^\s*(?:\*\*)?(?:Correct(?:\s+answer)?|Answer)\s*:\s*(?:\*\*)?([A-D])(?:[.)\s]|$)/gim)].map(k=>({letter:k[1],block:j})));
  if(splitOption||opts.length!==4||opts.map(x=>x[1]).join('')!=='ABCD'||keys.length!==1||!m[2].trim()){rejected.push(m[1]);continue}
  const stem=m[2].trim();
  // Keep any non-option prompt lines and source metadata, including question diagrams.
  const extra=before.split('\n').filter(line=>!opts.some(o=>o[0].trim()===line.trim())).join('\n').trim();
  items.push({id:m[1]+'-'+i,stem,extra,options:opts.map(o=>o[2].trim()),key:keys[0].letter.toUpperCase(),explanation:answers[keys[0].block][1].replace(/<summary\b[^>]*>[\s\S]*?<\/summary>/i,'').trim()});
 }
 return {items,rejected,total:starts.length};
}
function scoreBank(items,selected,penalty){
 let correct=0,wrong=0,skipped=0;
 for(const q of items){const a=selected[q.id];if(!a)skipped++;else if(a===q.key)correct++;else wrong++}
 return {correct,wrong,skipped,score:correct-wrong*penalty,total:items.length};
}
// A changed source invalidates saved attempts rather than silently shifting answers.
function bankSignature(items){
 let h=2166136261;
 const text=JSON.stringify(items.map(q=>[q.id,q.stem,q.extra,q.options,q.key]));
 for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}
 return (h>>>0).toString(16)+'-'+items.length;
}
function validateAttempt(saved,items){
 if(!saved||saved.signature!==bankSignature(items)||!Number.isFinite(saved.deadline)||![0,1/3].includes(saved.penalty)||!Number.isInteger(saved.at)||saved.at<0||saved.at>=items.length||typeof saved.finished!=='boolean'||!saved.selected||typeof saved.selected!=='object'||Array.isArray(saved.selected))return null;
 const allowed=new Set(items.map(q=>q.id));const selected={};
 for(const [id,a] of Object.entries(saved.selected)){if(!allowed.has(id)||!['A','B','C','D'].includes(a))return null;selected[id]=a}
 return {...saved,selected};
}
// Render from the immutable attempt deadline; the duration affects only the ring fill.
function timedClock(deadline,durationMs,now=Date.now()){
 const remainingMs=Math.max(0,Number.isFinite(deadline)&&Number.isFinite(now)?deadline-now:0),seconds=Math.ceil(remainingMs/1000),total=Number.isFinite(durationMs)&&durationMs>0?durationMs:Math.max(1,remainingMs);
 return {seconds,text:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),percent:Math.min(100,Math.max(0,remainingMs/total*100)),urgency:seconds<=60?'critical':seconds<=300?'urgent':'normal'};
}
function resultMetrics(items,selected,penalty){
 const s=scoreBank(items,selected,penalty),answered=s.correct+s.wrong;
 return {...s,answered,percentage:s.total?100*s.score/s.total:0,accuracy:answered?100*s.correct/answered:null};
}


const HISTORY_PREFIX='nursing-test-history-v1:';
function questionDifficulty(q){
 const labels=[...String(q.extra||'').matchAll(/(?:^|\|)\s*(?:[-*]\s+)?(?:\*\*|__)?Difficulty(?:\*\*|__)?\s*:\s*(?:\*\*|__)?\s*(?:[🟢🟡🔴]\s*)?(Easy|Medium|Difficult|Hard)\b/gimu)].map(m=>m[1].toLowerCase().replace('hard','difficult'));
 return labels.length&&new Set(labels).size===1?labels[0]:'unknown';
}
function difficultyCounts(items){const counts={all:items.length,easy:0,medium:0,difficult:0,unknown:0};for(const q of items)counts[questionDifficulty(q)]++;return counts}
function filterDifficulty(items,level){return level==='all'?items:items.filter(q=>questionDifficulty(q)===level)}
function historyPath(p){return typeof p==='string'&&/^Chapters\/[^/]+\/.+\.md$/i.test(p)&&!/[?#%\\\u0000-\u001f]/.test(p)&&!p.split('/').some(x=>x==='..'||x==='.')}
function historyKind(p){return p.includes('/Mock-Tests/')?'Mock test':p.includes('/Previous-Year-Questions/')?'PYQ practice':'MCQ practice'}
function historyRow(path,id,mode,items,selected,penalty,completedAt,elapsedMs=null){
 const s=resultMetrics(items,selected,penalty),measured=Number.isFinite(elapsedMs)&&elapsedMs>=0;
 return {path,id,mode,kind:historyKind(path),completedAt,...s,penalty,...(measured?{elapsedMs:Math.round(elapsedMs)}:{})};
}
function saveHistoryRow(row,store=localStorage){
 try{if(!historyPath(row.path)||!row.id)return false;const key=HISTORY_PREFIX+encodeURIComponent(row.path)+':'+row.id;if(store.getItem(key)===null)store.setItem(key,JSON.stringify(row));return true}catch{return false}
}
function readHistoryRows(store=localStorage){
 const rows=[];try{for(let i=0;i<store.length;i++){const k=store.key(i);if(!k?.startsWith(HISTORY_PREFIX))continue;try{const row=JSON.parse(store.getItem(k));if(historyPath(row?.path)&&typeof row.id==='string'&&['timed','learning'].includes(row.mode)&&Number.isFinite(row.score)&&Number.isFinite(row.percentage)&&Number.isInteger(row.total)&&row.total>0&&[row.correct,row.wrong,row.skipped].every(n=>Number.isInteger(n)&&n>=0)&&row.correct+row.wrong+row.skipped===row.total&&(row.completedAt===null||Number.isFinite(row.completedAt)))rows.push(row)}catch{}}}catch{}
 return rows.sort((a,b)=>(b.completedAt??0)-(a.completedAt??0)||a.path.localeCompare(b.path));
}
// Latest graded outcome per fingerprint; a skipped answer does not erase known correctness.
function latestTopicOutcomes(routine){
 const result=new Map();
 for(const day of Object.keys(routine.outcomes||{}).sort())for(const [p,values] of Object.entries(routine.outcomes[day]||{})){
  if(!historyPath(p)||!values||typeof values!=='object')continue;
  if(!result.has(p))result.set(p,new Map());const bank=result.get(p);
  for(const [id,outcome] of Object.entries(values))if(outcome==='correct'||outcome==='incorrect')bank.set(id,outcome);
 }
 for(const [p,b] of Object.entries(routine.banks||{})){
  if(!historyPath(p))continue;if(!result.has(p))result.set(p,new Map());const bank=result.get(p);
  for(const [id,q] of Object.entries(b?.questions||{}))if(!bank.has(id)&&typeof q?.right==='boolean')bank.set(id,q.right?'correct':'incorrect');
 }
 return result;
}
function weakTopicRows(routine,min=5,threshold=60){
 const rows=[];for(const [path,bank] of latestTopicOutcomes(routine)){const attempted=bank.size,correct=[...bank.values()].filter(x=>x==='correct').length,accuracy=attempted?100*correct/attempted:0;
 if(attempted>=min&&accuracy<threshold)rows.push({path,attempted,correct,accuracy});}
 return rows.sort((a,b)=>a.accuracy-b.accuracy||b.attempted-a.attempted||a.path.localeCompare(b.path));
}
function mountStudyInsights(host){
 if(!host||host.dataset.insights)return;host.dataset.insights='true';
 const weak=node('details',undefined,'study-panel'),historyPanel=node('details',undefined,'study-panel');weak.id='weak-topics-panel';historyPanel.id='test-history-panel';
 const summary=(panel,label)=>{const head=node('summary'),count=node('span','0','insight-count');head.append(node('span',label),count);panel.append(head);return count};
 const weakCount=summary(weak,'Weak topics / study banks'),historyCount=summary(historyPanel,'Past MCQ & mock test results');
 const weakBody=node('div',undefined,'study-panel-body'),historyBody=node('div',undefined,'study-panel-body');weak.append(weakBody);historyPanel.append(historyBody);host.append(weak,historyPanel);
 const title=p=>typeof knownTitle==='function'?knownTitle(p):p.split('/').pop().replace(/\.md$/i,'').replace(/-/g,' ');
 const link=(p,label,query='')=>{const a=node('a',label,'panel-text-link');a.href='?doc='+encodeURIComponent(p)+query;return a};
 const metric=(value,tone)=>{const mark=node('span',value,'insight-metric');mark.dataset.tone=tone;return mark};
 const scoreTone=p=>p>=80?'green':p>=60?'teal':p>=40?'amber':'rose';
 const cardFor=(row,meta,marks,action)=>{const card=node('article',undefined,'insight-card'),copy=node('div',undefined,'insight-copy'),metrics=node('div',undefined,'insight-metrics');copy.append(node('strong',title(row.path)),node('p',meta,'insight-meta'));metrics.append(...marks);copy.append(metrics);card.append(copy,action);return card};
 let kind='all',page=0,timingPage=0,timingFilter='all',timingOpen=false;
 const timingText=ms=>typeof formatStudyDuration==='function'?formatStudyDuration(ms):'Duration unavailable';
 function render(){
  weakBody.replaceChildren(node('p','Below 60% accuracy after 5 or more distinct checked questions. Unanswered questions are excluded.','muted insight-note'));
  const rows=weakTopicRows(loadRoutine());weakCount.textContent=rows.length+' banks';if(!rows.length)weakBody.append(node('p','No weak study banks identified yet. Keep practising to build enough evidence.','muted'));
  for(const row of rows){weakBody.append(cardFor(row,row.path.split('/')[1].replace(/-/g,' '),[metric(row.accuracy.toFixed(1)+'% accuracy',scoreTone(row.accuracy)),metric(row.correct+' / '+row.attempted+' correct','green'),metric((row.attempted-row.correct)+' incorrect','rose')],link(row.path,'Practise this topic →','&session=weak')))}
  historyBody.replaceChildren(node('p','Saved on this browser only. Retakes keep earlier scores. Older results are recovered when their bank is opened if its source still matches.','muted insight-note'));
  const label=node('label','Filter results ','insight-filter'),select=node('select');for(const k of ['all','Mock test','MCQ practice','PYQ practice']){const op=node('option',k==='all'?'All results':k);op.value=k;op.selected=k===kind;select.append(op)}select.onchange=()=>{kind=select.value;page=0;render()};label.append(select);historyBody.append(label);
  const allRows=readHistoryRows();historyCount.textContent=allRows.length+' results';const rows2=allRows.filter(row=>kind==='all'||row.kind===kind);const pages=Math.max(1,Math.ceil(rows2.length/10));page=Math.min(page,pages-1);
  if(!rows2.length)historyBody.append(node('p','No saved session scores yet. Complete a timed test or learning session.','muted'));
  for(const row of rows2.slice(page*10,page*10+10)){const duration=metric(Number.isFinite(row.elapsedMs)?(row.mode==='timed'?'Time taken: ':'Active answer time: ')+timingText(row.elapsedMs):'Duration unavailable','neutral');duration.classList.add('attempt-duration');historyBody.append(cardFor(row,row.kind+' · '+(row.mode==='timed'?'Timed':'Learning')+' · '+(row.completedAt===null?'Date not recorded':new Date(row.completedAt).toLocaleString()),[metric('Score '+row.score.toFixed(2)+' / '+row.total,scoreTone(row.percentage)),metric(row.percentage.toFixed(1)+'%',scoreTone(row.percentage)),metric(row.correct+' correct','green'),metric(row.wrong+' incorrect','rose'),metric(row.skipped+' unanswered','amber'),duration],link(row.path,'Open study bank →')))}
  if(pages>1){const nav=node('div',undefined,'result-actions');for(const [label,delta] of [['Previous',-1],['Next',1]]){const b=node('button',label);b.type='button';b.disabled=page+delta<0||page+delta>=pages;b.onclick=()=>{page+=delta;render()};nav.append(b)}nav.append(node('span','Page '+(page+1)+' / '+pages));historyBody.append(nav)}
  const times=typeof readQuestionTimings==='function'?readQuestionTimings():[],timing=node('details',undefined,'timing-history study-panel'),timingSummary=node('summary');timingSummary.append(node('span','Question timing history'),node('small',times.length+' records','insight-count'));timing.append(timingSummary);
  const timingBody=node('div',undefined,'study-panel-body');timing.append(timingBody);timing.open=timingOpen;historyBody.append(timing);
  function drawTiming(){
   timingBody.replaceChildren();
   if(!times.length){timingBody.append(node('p','Measured question times will appear after your next practice. Older question times were not recorded.','muted'));return}
   const stats=typeof questionTimingSummary==='function'?questionTimingSummary(times):null;
   if(stats)timingBody.append(node('p','Average active answer time: '+timingText(stats.averageMs)+' · Accuracy: '+(stats.accuracy===null?'—':stats.accuracy.toFixed(1)+'%')+' · '+stats.known+' measured, '+stats.unknown+' unavailable','timing-summary'));
   const filterLabel=node('label','Filter question attempts ','insight-filter'),filter=node('select');for(const [value,label] of [['all','All attempts'],['correct','Correct'],['incorrect','Incorrect'],['skipped','Skipped']]){const option=node('option',label);option.value=value;option.selected=value===timingFilter;filter.append(option)}filter.onchange=()=>{timingFilter=filter.value;timingPage=0;drawTiming()};filterLabel.append(filter);timingBody.append(filterLabel);
   const rows=times.filter(v=>timingFilter==='all'||v.outcome===timingFilter),size=15,pages=Math.max(1,Math.ceil(rows.length/size));timingPage=Math.min(timingPage,pages-1);
   if(!rows.length)timingBody.append(node('p','No question attempts in this category.','muted'));
   for(const row of rows.slice(timingPage*size,timingPage*size+size)){const card=node('article',undefined,'timing-history-row insight-card'),copy=node('div',undefined,'insight-copy'),meta=node('p',(row.questionNumber?'Question '+row.questionNumber+' · ':'')+row.mode+' · '+(row.completedAt===null?'Date not recorded':new Date(row.completedAt).toLocaleString()),'insight-meta'),metrics=node('div',undefined,'insight-metrics');copy.append(node('strong',title(row.path)),meta);const time=metric(timingText(row.durationMs),'neutral');time.classList.add('question-time');metrics.append(metric(row.outcome==='correct'?'Correct':row.outcome==='incorrect'?'Incorrect':'Skipped',row.outcome==='correct'?'green':row.outcome==='incorrect'?'rose':'amber'),time);copy.append(metrics);const action=row.path.startsWith('Chapters/')?link(row.path,'Practise question →','&session=saved&questionKey='+encodeURIComponent(row.fingerprint)):node('a','Open full test series →','panel-text-link');if(!row.path.startsWith('Chapters/'))action.href='./master-series.html';card.append(copy,action);timingBody.append(card)}
   if(pages>1){const nav=node('div',undefined,'result-actions');for(const [label,delta] of [['Previous',-1],['Next',1]]){const b=node('button',label);b.type='button';b.disabled=timingPage+delta<0||timingPage+delta>=pages;b.onclick=()=>{timingPage+=delta;drawTiming()};nav.append(b)}nav.append(node('span','Page '+(timingPage+1)+' / '+pages));timingBody.append(nav)}
  }
  timing.addEventListener('toggle',()=>{if(!timing.isConnected)return;timingOpen=timing.open;if(timingOpen)drawTiming()});if(timingOpen)drawTiming();
 }
 document.addEventListener('study-progress-change',render);document.addEventListener('study-history-change',render);document.addEventListener('study-question-timing-change',render);window.addEventListener('focus',render);window.addEventListener('storage',render);render();
}

function performanceFeedback(percent){
 if(percent===100)return {level:'perfect',greeting:'Hurrah! Perfect score!',advice:'You answered every question correctly. Keep this knowledge fresh with revision or move on to the next topic.',celebrate:true,symbol:'★'};
 if(percent>=80)return {level:'strong',greeting:'Excellent work!',advice:'You did very well on these questions. Review the ones you missed, then keep learning.',celebrate:true,symbol:'✓'};
 if(percent>=60)return {level:'good',greeting:'Well done! Keep improving.',advice:'You are making good progress. Review your incorrect answers and try another short practice session.',celebrate:false,symbol:'✓'};
 if(percent>=40)return {level:'developing',greeting:'Good effort — more practice will help.',advice:'Revisit the concepts behind your incorrect answers, then practise those questions again.',celebrate:false,symbol:'↻'};
 return {level:'review',greeting:'Keep going — this topic needs more practice.',advice:'Read the topic notes, review each missed explanation, and try the questions again. Aim to improve your next score.',celebrate:false,symbol:'↻'};
}

// Bounded decorative reward. No audio, input interception or saved-state changes.
function addStudyCelebration(host,animate=true){
 if(!host||host.querySelector('.study-celebration'))return;
 const icon=document.createElement('span');icon.className='study-celebration';icon.setAttribute('aria-hidden','true');icon.textContent='🎉';host.append(icon);
 if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const burst=document.createElement('span');burst.className='study-confetti';burst.setAttribute('aria-hidden','true');
 for(let i=0;i<12;i++){const part=document.createElement('i'),angle=i*Math.PI/6;part.style.setProperty('--dx',Math.round(Math.cos(angle)*100)+'px');part.style.setProperty('--dy',Math.round(Math.sin(angle)*68)+'px');part.style.setProperty('--spin',(i%2?1:-1)*150+'deg');part.style.setProperty('--piece-color',['#f6c453','#78c9ac','#ec8c9e','#89b5fa'][i%4]);if(i%4===0){part.className='confetti-star';part.textContent='✦'}burst.append(part)}
 host.append(burst);burst.addEventListener('animationend',()=>burst.remove(),{once:true});
}
function answerStatus(q,selected){return !selected[q.id]?'skipped':selected[q.id]===q.key?'correct':'incorrect'}
function mountQuiz(md,path,content,render,route){
 const bank=parseBank(md);if(!bank.total)return;
 const historical=typeof successorBankPath==='function'&&Boolean(successorBankPath(path));
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
 const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;
  const icon=/^(?:Start timed|Resume saved attempt)/.test(label)?'timer':/^(?:Learn with|Quick 5|Continue remaining)/.test(label)?'book':/^(?:Check answer|Submit)/.test(label)?'check':/^(?:Review|Practise mistakes|Revise|Try again)/.test(label)?'review':'';
  if(icon)b.dataset.uiIcon=icon;return b};
 const root=el('section',undefined,'quiz-panel');root.id='practice';content.before(root);
 const intro=el('div',undefined,'practice-intro');intro.append(el('p','STUDY • PRACTISE • REVIEW','kicker'),el('h2','Interactive practice'));
 const info=el('p',bank.items.length+' questions available for practice. '+(bank.rejected.length?'Some questions can only be read in the original notes.':'Choose a study mode below.'),'muted');intro.append(el('p',typeof knownTitle==='function'?knownTitle(path):'', 'practice-topic'),info);root.append(intro);
 if(!bank.items.length)return;
 root.dataset.scoreable='true';root.dataset.view='setup';
 const description=el('p','Choose a study mode. Learn with instant explanations or take a timed test with answers hidden until submission.','muted');intro.append(description);const tips=el('div',undefined,'study-mode-guide');for(const [label,detail] of [['Quick practice','5 questions · no timer'],['Learning','Check answers and learn as you go'],['Timed practice','Test yourself before seeing answers']]){const item=el('div');item.append(el('strong',label),el('small',detail));tips.append(item)}intro.append(tips);
 const config=el('div',undefined,'quiz-config');
 const minutes=el('input');minutes.type='number';minutes.min='1';minutes.max='300';minutes.value=String(Number(md.match(/(?:Suggested time|Time limit)\s*:\s*(\d+)\s*minutes/i)?.[1]||Math.min(bank.items.length,135)));
 const timeLabel=el('label','Timer minutes ');timeLabel.append(minutes);
 const neg=el('input');neg.type='checkbox';neg.checked=true;const negLabel=el('label',' Deduct ⅓ for incorrect answers');negLabel.prepend(neg);config.append(timeLabel,negLabel);root.append(config);
 const actions=el('div',undefined,'practice-start-actions');root.append(actions);
 const state=el('p');state.setAttribute('role','status');state.setAttribute('aria-live','off');root.append(state);
 const clockRing=el('span',undefined,'quiz-timer-ring'),clockDigits=el('strong','0:00','quiz-timer-digits'),clockInfo=el('span',undefined,'quiz-timer-info'),clockLabel=el('strong','Time remaining','quiz-timer-label'),clockAnswered=el('small',undefined,'quiz-timer-answered'),clockWarning=el('small',undefined,'quiz-timer-warning');
 clockRing.setAttribute('role','timer');clockRing.setAttribute('aria-live','off');clockRing.append(clockDigits);clockInfo.append(clockLabel,clockAnswered,clockWarning);
 const body=el('div',undefined,'practice-body');root.append(body);
 const controls=el('div',undefined,'quiz-controls');root.append(controls);
 let selected={},started=false,finished=false,timer=null,deadline=0,durationMs=0,penalty=0,at=0,reviewFilter='all',reviewPage=0,submitReason='submitted',palette=null,questionMap=null,progress=null,milestone=null,highestMilestone=0,startedAt=null,timingVersion=0,lastTimingCheckpoint=0,activeLearningClock=null;
 const timedVisitClock=typeof createActiveQuestionClock==='function'?createActiveQuestionClock():null;
 const durationText=ms=>typeof formatStudyDuration==='function'?formatStudyDuration(ms):'Duration unavailable';
 const attemptKey='nursing-attempt-v1:'+path;
 const signature=bankSignature(bank.items);
 let difficulty='all',completedAt=null;
 const difficultyLabel=el('label','Learning difficulty '),difficultySelect=el('select');const counts=difficultyCounts(bank.items);
 for(const [level,label] of [['all','All'],['easy','Easy'],['medium','Medium'],['difficult','Difficult'],['unknown','Unlabelled']]){const option=el('option',label+' ('+counts[level]+')');option.value=level;option.disabled=counts[level]===0;difficultySelect.append(option)}difficultyLabel.append(difficultySelect);difficultyLabel.className='learning-difficulty';difficultySelect.setAttribute('aria-label','Learning difficulty');difficultySelect.title='Learning and quick practice only. Timed tests use the full bank.';config.append(difficultyLabel);intro.append(el('p','Difficulty applies to learning and quick practice. Timed tests always retain the original full bank.','muted'));difficultySelect.onchange=()=>{difficulty=difficultySelect.value;drawStartActions()};
 if(typeof attachBankProgress==='function')attachBankProgress(root,path);
 function attemptPayload(){return {signature,selected,finished,deadline,penalty,at,submitReason,completedAt,...(durationMs>0?{durationMs}:{}),...(timingVersion===1?{timingVersion:1,startedAt,questionMs:timedVisitClock?.snapshot()||{}}:{})}}
 function persist(){try{localStorage.setItem(attemptKey,JSON.stringify(attemptPayload()));lastTimingCheckpoint=Date.now();return true}catch{return false}}
 function getSaved(){try{return validateAttempt(JSON.parse(localStorage.getItem(attemptKey)||'null'),bank.items)}catch{return null}}
 function archiveTimed(saved){
  if(!saved?.finished)return true;
  const attemptId='timed-'+signature+'-'+saved.deadline,completed=Number.isFinite(saved.completedAt)?saved.completedAt:null;
  const elapsed=typeof timedAttemptElapsed==='function'?timedAttemptElapsed(saved.startedAt,completed,saved.deadline):null;
  let ok=saveHistoryRow(historyRow(path,attemptId,'timed',bank.items,saved.selected,saved.penalty,completed,elapsed));
  // Older completed attempts retain their scores and unknown durations; only new tracked attempts get question rows.
  if(saved.timingVersion===1&&typeof recordQuestionTiming==='function')for(const [i,q] of bank.items.entries()){
   const choice=saved.selected[q.id];if(!choice)continue;
   const durationMs=Number.isFinite(saved.startedAt)&&Number.isFinite(saved.questionMs?.[q.id])&&saved.questionMs[q.id]>=0?saved.questionMs[q.id]:null;
   if(!recordQuestionTiming({path,fingerprint:practiceKey(q),attemptId:attemptId+':'+q.id,questionNumber:i+1,mode:'timed',outcome:choice===q.key?'correct':'incorrect',completedAt:completed,durationMs}))ok=false;
  }
  return ok
 }
 function pauseQuestionTracking(){activeLearningClock?.pause();if(started&&!finished&&root.dataset.learning!=='true'){timedVisitClock?.pause();persist()}}
 function resumeQuestionTracking(){if(document.visibilityState==='hidden')return;activeLearningClock?.resume();if(started&&!finished&&root.dataset.learning!=='true'&&startedAt!==null&&!root.querySelector('dialog[open]'))timedVisitClock?.resume()}
 document.addEventListener('visibilitychange',()=>document.visibilityState==='hidden'?pauseQuestionTracking():resumeQuestionTracking());
 window.addEventListener('pagehide',pauseQuestionTracking);window.addEventListener('pageshow',resumeQuestionTracking);window.addEventListener('blur',pauseQuestionTracking);window.addEventListener('focus',resumeQuestionTracking);
 function clearSaved(){try{if(!archiveTimed(getSaved())){state.textContent='Could not archive your previous result. Free some browser storage before replacing it.';return false}localStorage.removeItem(attemptKey);return true}catch{state.textContent='Could not remove saved attempt.';return false}}
 function loadMarks(){try{const v=JSON.parse(localStorage.getItem('nursing-marks-v1')||'[]');return Array.isArray(v)?v.filter(m=>m&&typeof m.path==='string'&&typeof m.stem==='string'):[]}catch{return []}}
 function toggleMark(q,b){let marks=loadMarks();const exists=marks.some(m=>m.path===path&&m.stem===q.stem);marks=exists?marks.filter(m=>!(m.path===path&&m.stem===q.stem)):[...marks,{path,stem:q.stem}];try{localStorage.setItem('nursing-marks-v1',JSON.stringify(marks));b.textContent=exists?'☆ Bookmark':'★ Bookmarked';b.setAttribute('aria-pressed',String(!exists));document.dispatchEvent(new CustomEvent('study-bookmarks-change'))}catch{b.textContent='Bookmark unavailable'}}
 function markButton(q){const saved=loadMarks().some(m=>m.path===path&&m.stem===q.stem);const b=btn(saved?'★ Bookmarked':'☆ Bookmark',()=>toggleMark(q,b));b.setAttribute('aria-pressed',String(saved));b.dataset.bookmarkStem=q.stem;return b}
 function setView(view){if(view!=='practice'||root.dataset.learning==='true'){state.classList.remove('timed-status');delete state.dataset.timerUrgency}root.dataset.view=view;const locationText=document.getElementById('reading-position');if(locationText)locationText.textContent=view==='results'?'Test results & answer review':view==='practice'?(root.dataset.learning==='true'?'Learning mode':'Interactive practice'):'Document introduction';const u=new URL(location.href);if(view==='results')u.searchParams.set('view','results');else u.searchParams.delete('view');if(view!=='setup')u.hash='';u.searchParams.delete('session');history.replaceState(history.state,'',u.href)}
 function focusHeading(h){h.tabIndex=-1;h.focus({preventScroll:true});
  if(document.body.classList.contains('focus-study')&&root.dataset.view==='practice'&&h.matches('.question-meta h3')){window.scrollTo({top:0,behavior:'instant'});return}
  h.scrollIntoView({block:'start',behavior:'instant'})
 }
 function stopTimer(){clearInterval(timer);timer=null}
 function showSetup(){delete root.dataset.learning;stopTimer();timedVisitClock?.leave();activeLearningClock?.leave();activeLearningClock=null;started=false;finished=false;selected={};at=0;questionMap=null;palette=null;body.replaceChildren();controls.replaceChildren();state.textContent='';state.classList.remove('result-announcement');state.setAttribute('aria-live','off');intro.hidden=false;config.hidden=false;actions.hidden=false;content.hidden=false;setView('setup');drawStartActions()}
 function showResults(reason='submitted',focus=true,celebrate=false){
  stopTimer();timedVisitClock?.leave();for(const dialog of root.querySelectorAll('dialog[open]'))dialog.close();started=true;finished=true;submitReason=reason;intro.hidden=true;config.hidden=true;actions.hidden=true;content.hidden=true;body.replaceChildren();controls.replaceChildren();setView('results');
  if(celebrate)completedAt=Date.now();const s=resultMetrics(bank.items,selected,penalty);const archived=archiveTimed(attemptPayload());const saved=persist();const daily=celebrate&&typeof recordRoutine==='function'?recordRoutine(path,bank.items,selected,true):null;
  state.textContent='Result: '+s.correct+' correct · '+s.wrong+' incorrect · '+s.skipped+' skipped · Score '+s.score.toFixed(2)+' / '+s.total;
  state.classList.add('result-announcement');state.setAttribute('aria-live','polite');
  const hero=el('div',undefined,'result-hero'),copy=el('div',undefined,'result-copy'),check=el('span','✓','result-check');check.setAttribute('aria-hidden','true');copy.append(check,el('p','ATTEMPT COMPLETE','result-kicker'));
  const feedback=performanceFeedback(s.percentage);hero.dataset.performance=feedback.level;check.textContent=feedback.symbol;
  const h=el('h2',feedback.greeting,'result-heading');if(celebrate&&feedback.celebrate)hero.classList.add('result-celebration');copy.append(h,el('p',(reason==='expired'?'Time is up. Your answers have been submitted. ':'')+feedback.advice));
  const metric=el('div',undefined,'result-score');metric.append(el('span','YOUR SCORE'),el('strong',s.score.toFixed(2)+' / '+s.total),el('span',s.percentage.toFixed(1)+'% of available marks'));hero.append(copy,metric);if(feedback.celebrate)addStudyCelebration(hero,celebrate);body.append(hero);if(daily?.saved&&daily.changed){const note=el('p',daily.after>=daily.goal?daily.after+' MCQs studied today — goal complete!':daily.after+' / '+daily.goal+' MCQs studied today.','daily-result-note');if(daily.after>=daily.goal)addStudyCelebration(note,daily.before<daily.goal);if(daily.before<daily.goal&&daily.after>=daily.goal)note.classList.add('celebrate-once');body.append(note)}else if(daily&&!daily.saved)body.append(el('p','Your browser could not save daily progress. Your results are still shown.','load-error'));
  if(!archived)body.append(el('p','Could not save all result or timing history. Your score is shown here.','load-error'));else document.dispatchEvent(new CustomEvent('study-history-change'));
  const stats=el('div',undefined,'result-stats');
  for(const [label,value,cls] of [['Correct',s.correct,'is-correct'],['Incorrect',s.wrong,'is-incorrect'],['Unanswered',s.skipped,'is-skipped'],['Accuracy',s.accuracy===null?'—':s.accuracy.toFixed(1)+'%','']]){const card=el('div',undefined,'result-stat '+cls);card.append(el('span',label),el('strong',String(value)));stats.append(card)}body.append(stats);
  const elapsed=typeof timedAttemptElapsed==='function'?timedAttemptElapsed(startedAt,completedAt,deadline):null;body.append(el('p','Time taken: '+durationText(elapsed),'attempt-duration'));
  const bar=el('div',undefined,'result-distribution');bar.setAttribute('role','img');bar.setAttribute('aria-label',s.correct+' correct, '+s.wrong+' incorrect, '+s.skipped+' unanswered');for(const [n,cls] of [[s.correct,'dist-correct'],[s.wrong,'dist-incorrect'],[s.skipped,'dist-skipped']]){const segment=el('span',undefined,cls);segment.style.flex=String(n);bar.append(segment)}body.append(bar);
  body.append(el('p','Marks: +1 per correct answer, '+(penalty?'−⅓ per incorrect answer':'no deduction for incorrect answers')+', 0 for unanswered. Percentage uses net marks divided by total questions; accuracy uses correct answers divided by attempted questions.','result-note'));
  if(!saved)body.append(el('p','Your result is available on this screen, but browser storage is unavailable. Refreshing may lose the attempt.','load-error'));
  const commands=el('div',undefined,'result-actions');const reviewButton=btn('Review my answers ↓',()=>focusHeading(reviewHeading),'primary-action');const retake=btn('Try again',()=>{if(confirm('Start a new attempt? Your earlier completed score stays in history.')){if(!clearSaved())return;showSetup();focusHeading(matchMedia('(max-width:600px)').matches?minutes:intro.querySelector('h2'))}});const readButton=btn('Back to study material',()=>{showSetup();focusHeading(content.querySelector('.mobile-bank-context > summary')||content.querySelector('h1')||content)});commands.append(reviewButton);const missed=bank.items.filter(q=>answerStatus(q,selected)==='incorrect');if(missed.length)commands.append(btn('Practise mistakes ('+missed.length+')',()=>startLearning('mistakes',missed)));if(!historical)commands.append(retake);commands.append(readButton);body.append(commands);
  const review=el('section',undefined,'answer-review');const reviewHeading=el('h2','Review your answers');review.append(reviewHeading,el('p','Compare your selection with the published answer. Every explanation below is taken directly from the original GitHub question bank.','muted'));
  const filters=el('div',undefined,'review-filters');filters.setAttribute('aria-label','Filter answer review');const list=el('div',undefined,'review-list');const nav=el('div',undefined,'review-pagination');review.append(filters,list,nav);body.append(review);
  const perPage=8;reviewFilter='all';reviewPage=0;
  function drawReview(focusList=false){
   filters.replaceChildren();list.replaceChildren();nav.replaceChildren();
   for(const [id,label,n] of [['all','All',s.total],['correct','Correct',s.correct],['incorrect','Incorrect',s.wrong],['skipped','Unanswered',s.skipped]]){const b=btn(label+' ('+n+')',()=>{reviewFilter=id;reviewPage=0;drawReview(true)},'review-filter');b.setAttribute('aria-pressed',String(reviewFilter===id));filters.append(b)}
   const matches=bank.items.map((q,i)=>({q,i})).filter(({q})=>reviewFilter==='all'||answerStatus(q,selected)===reviewFilter);const pages=Math.max(1,Math.ceil(matches.length/perPage));reviewPage=Math.min(reviewPage,pages-1);
   const range=el('p',matches.length?'Showing '+(reviewPage*perPage+1)+'–'+Math.min((reviewPage+1)*perPage,matches.length)+' of '+matches.length+' questions':'No questions in this category.','review-range');list.append(range);
   for(const {q,i} of matches.slice(reviewPage*perPage,(reviewPage+1)*perPage)){
    const status=answerStatus(q,selected),choice=selected[q.id],card=el('article',undefined,'review-card '+status);const meta=el('div',undefined,'review-card-meta');const title=el('h3','Question '+(i+1)+' of '+s.total);meta.append(title,el('span',status==='correct'?'✓ Correct':status==='incorrect'?'✕ Incorrect':'— Unanswered','review-status '+status),markButton(q));if(choice){const ms=startedAt!==null?timedVisitClock?.elapsed(q.id):null;meta.append(el('small','Active time: '+durationText(ms),'question-time'))}card.append(meta);
    const stem=el('div',undefined,'question-stem');render(stem,q.stem+'\n\n'+q.extra,path);card.append(stem);
    const choices=el('ol',undefined,'review-options');choices.setAttribute('aria-label','Submitted answer and correct answer');
    for(let j=0;j<4;j++){const letter='ABCD'[j],row=el('li',undefined,'review-option');if(letter===q.key)row.classList.add('correct-choice');if(letter===choice&&choice!==q.key)row.classList.add('wrong-choice');const option=el('div',undefined,'review-option-text');render(option,letter+'. '+q.options[j],path);row.append(option);const labels=el('div',undefined,'review-option-labels');if(letter===choice)labels.append(el('span','Your answer','selection-label'));if(letter===q.key)labels.append(el('span','Correct answer','correct-label'));row.append(labels);choices.append(row)}card.append(choices);
    const summary=el('div',undefined,'answer-comparison');summary.append(el('p','Your answer: '+(choice||'Not answered')),el('p','Correct answer: '+q.key));card.append(summary);
    const details=el('details',undefined,'original-explanation');details.open=true;details.append(el('summary','Original explanation'));const ex=el('div',undefined,'explanation-body');render(ex,q.explanation,path);details.append(ex);card.append(details);list.append(card)
   }
   if(pages>1){const previous=btn('← Previous review page',()=>{reviewPage--;drawReview(true)});previous.disabled=reviewPage===0;const next=btn('Next review page →',()=>{reviewPage++;drawReview(true)});next.disabled=reviewPage===pages-1;nav.append(previous,el('span','Page '+(reviewPage+1)+' / '+pages),next)}
   if(focusList)focusHeading(range);
  }
  drawReview();if(focus)focusHeading(h);
 }
 function finish(reason='submitted'){if(!started||finished)return;showResults(reason,true,true)}
 function tick(){
  if(!started||finished)return;const clock=timedClock(deadline,durationMs);
  if(!state.contains(clockRing)){state.replaceChildren(clockRing,clockInfo);state.classList.add('timed-status')}
  if(clockDigits.textContent!==clock.text){clockDigits.textContent=clock.text;clockRing.setAttribute('aria-label','Time remaining '+clock.text)}
  clockRing.style.setProperty('--timer-fill',clock.percent.toFixed(2)+'%');clockRing.dataset.urgency=clock.urgency;state.dataset.timerUrgency=clock.urgency;
  const answered=Object.keys(selected).length+'/'+bank.items.length+' answered';if(clockAnswered.textContent!==answered)clockAnswered.textContent=answered;
  clockWarning.hidden=clock.urgency==='normal';const warning=clock.urgency==='critical'?'Final minute':clock.urgency==='urgent'?'Final 5 minutes':'';if(clockWarning.textContent!==warning)clockWarning.textContent=warning;
  if(!clock.seconds)finish('expired');else if(Date.now()-lastTimingCheckpoint>=5000&&timingVersion===1)persist()
 }
 function syncProgress(announce=false){const answered=Object.keys(selected).length;if(progress)progress.value=answered;if(announce&&milestone){const reached=Math.floor(4*answered/bank.items.length);if(reached>highestMilestone){highestMilestone=reached;milestone.textContent=reached>=4?'All questions answered. Review your selections before submitting.':reached>=2?'Good progress — '+answered+' questions answered.':'Nice start — keep going.';milestone.hidden=false;milestone.classList.remove('celebrate-once');void milestone.offsetWidth;milestone.classList.add('celebrate-once')}}if(palette){for(const b of palette.querySelectorAll('button[data-index]')){const i=Number(b.dataset.index),yes=!!selected[bank.items[i].id];b.classList.toggle('answered',yes);b.setAttribute('aria-label','Question '+(i+1)+(yes?', answered':', unanswered'));if(i===at)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')}}}
 function confirmSubmit(){const answered=Object.keys(selected).length,skipped=bank.items.length-answered;timedVisitClock?.pause();
  if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function'){if(confirm('Submit '+answered+' answered and '+skipped+' unanswered questions?'))finish();else timedVisitClock?.resume();return}
  const d=el('dialog',undefined,'submit-dialog'),h=el('h2','Ready to submit?');h.id='submit-dialog-title';d.setAttribute('aria-labelledby',h.id);d.append(h,el('p','You have answered '+answered+' of '+bank.items.length+' questions. '+skipped+' will remain unanswered. You can review the correct answers and explanations after submission.'));
  const row=el('div',undefined,'result-actions');row.append(btn('Keep practising',()=>d.close()),btn('Submit and see results',()=>{d.close();finish()},'primary-action'));d.append(row);root.append(d);d.addEventListener('close',()=>{d.remove();if(started&&!finished)timedVisitClock?.resume()},{once:true});d.showModal()
 }
 function drawPractice(focus=false){
  state.setAttribute('aria-live','off');body.replaceChildren();controls.replaceChildren();state.classList.remove('result-announcement');if(!started||finished)return;const q=bank.items[at];if(startedAt!==null)timedVisitClock?.enter(q.id);persist();const meta=el('div',undefined,'question-meta'),h=el('h3','Question '+(at+1)+' / '+bank.items.length);meta.append(h,markButton(q));body.append(meta);
  progress=el('progress',undefined,'quiz-progress');progress.max=bank.items.length;progress.setAttribute('aria-label','Questions answered');body.append(progress);milestone=el('p',undefined,'practice-milestone');milestone.setAttribute('aria-live','polite');milestone.hidden=true;body.append(milestone);
  if(!questionMap){questionMap=el('details',undefined,'question-map');questionMap.append(el('summary','Question navigator'));palette=el('div',undefined,'question-palette');for(let i=0;i<bank.items.length;i++){const b=btn(String(i+1),()=>{at=i;drawPractice(true)});b.dataset.index=String(i);palette.append(b)}questionMap.append(palette)}body.append(questionMap);syncProgress();
  const stem=el('div',undefined,'question-stem');render(stem,q.stem+'\n\n'+q.extra,path);body.append(stem);
  const field=el('fieldset');field.append(el('legend','Select one answer'));
  for(let i=0;i<4;i++){const letter='ABCD'[i],label=el('label',undefined,'quiz-option'),input=el('input');input.type='radio';input.name='quiz-choice';input.value=letter;input.checked=selected[q.id]===letter;input.onchange=()=>{selected[q.id]=letter;jump.options[at].textContent=String(at+1)+' ✓';syncProgress(true);persist();tick()};const text=el('div');render(text,letter+'. '+q.options[i],path);label.append(input,text);field.append(label)}body.append(field);
  const prev=btn('← Previous',()=>{at--;drawPractice(true)});prev.disabled=at===0;const next=btn('Next →',()=>{at++;drawPractice(true)},'primary-action');next.disabled=at===bank.items.length-1;const jump=el('select');jump.setAttribute('aria-label','Jump to question');bank.items.forEach((x,i)=>{const op=el('option',String(i+1)+(selected[x.id]?' ✓':''));op.value=String(i);op.selected=i===at;jump.append(op)});jump.onchange=()=>{at=Number(jump.value);drawPractice(true)};controls.append(prev,jump,next,btn('Clear answer',()=>{delete selected[q.id];for(const input of field.querySelectorAll('input[type=radio]'))input.checked=false;jump.options[at].textContent=String(at+1);if(milestone){milestone.hidden=true;milestone.textContent='';milestone.classList.remove('celebrate-once')}syncProgress();persist();tick()}),btn('Submit test',confirmSubmit,'primary-action'));
  controls.append(btn('Save & exit',()=>{timedVisitClock?.leave();persist();showSetup();focusHeading(matchMedia('(max-width:600px)').matches?minutes:intro.querySelector('h2'))}));if(focus)focusHeading(h)
 }
 function begin(saved){
  stopTimer();questionMap=null;palette=null;started=true;finished=false;intro.hidden=true;config.hidden=true;actions.hidden=true;content.hidden=true;setView('practice');
  if(saved){({selected,finished,deadline,penalty,at}=saved);durationMs=Number.isFinite(saved.durationMs)&&saved.durationMs>0?saved.durationMs:finished?0:Math.max(1,deadline-Date.now());completedAt=Number.isFinite(saved.completedAt)?saved.completedAt:null;submitReason=saved.submitReason||'submitted';timingVersion=saved.timingVersion===1||!finished?1:0;startedAt=Number.isFinite(saved.startedAt)&&saved.startedAt>=0&&saved.startedAt<=deadline?saved.startedAt:null;
   const allowed=new Set(bank.items.map(q=>q.id)),snapshot=Object.fromEntries(Object.entries(saved.questionMs||{}).filter(([k,v])=>allowed.has(k)&&Number.isFinite(v)&&v>=0));timedVisitClock?.restore(startedAt!==null?snapshot:{});if(finished){showResults(submitReason);return}}
  else{completedAt=null;selected={};at=0;penalty=neg.checked?1/3:0;durationMs=Number(minutes.value)*60000;startedAt=Date.now();deadline=startedAt+durationMs;timingVersion=1;timedVisitClock?.restore({});submitReason='submitted'}
  highestMilestone=Math.floor(4*Object.keys(selected).length/bank.items.length);drawPractice(true);tick();if(!finished)timer=setInterval(tick,250)
 }

 // Untimed learning is separate from the saved timed attempt. Correctness is revealed only on explicit check.
 function startLearning(mode='all',sessionItems=null){
  if(historical&&!['saved','review','mistakes','weak'].includes(mode)){state.textContent='Use the current version for new practice. Historical questions remain available for saved review.';return}
  const routine=loadRoutine(),known=routine.banks[path]?.questions||{};const eligible=filterDifficulty(bank.items,difficulty);const weakKeys=mode==='weak'?latestTopicOutcomes(routine).get(path):null;const weakItems=weakKeys?bank.items.filter(q=>weakKeys.get(practiceKey(q))==='incorrect'):[];const lesson=sessionItems|| (mode==='weak'?(weakItems.length?weakItems:historical?[]:bank.items):mode==='all'?eligible:mode==='remaining'?bank.items.filter(q=>!Object.hasOwn(known,practiceKey(q))):quickItems(routine,path,mode==='quick'?eligible:bank.items,mode));if(!lesson.length){state.textContent=mode==='remaining'?'You have already checked all practice questions.':mode==='mistakes'?'You have no incorrect answers to review here.':'No questions need revision today.';const u=new URL(location.href);u.searchParams.delete('session');history.replaceState(history.state,'',u.href);return}
  stopTimer();timedVisitClock?.leave();activeLearningClock?.leave();intro.hidden=true;config.hidden=true;actions.hidden=true;content.hidden=true;root.dataset.learning='true';setView('practice');state.setAttribute('aria-live','polite');
  let index=0,choice='',checked=0,correct=0,locked=false;const sessionAnswers={},measuredTimes=[];const learningId='learning-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)),learningClock=typeof createActiveQuestionClock==='function'?createActiveQuestionClock():null;activeLearningClock=learningClock;
  function leave(){learningClock?.leave();if(activeLearningClock===learningClock)activeLearningClock=null;delete root.dataset.learning;showSetup();focusHeading(matchMedia('(max-width:600px)').matches?minutes:intro.querySelector('h2'))}
  function drawLearn(){
   body.replaceChildren();controls.replaceChildren();choice='';locked=false;const q=lesson[index],clockKey=q.id+':'+index;learningClock?.enter(clockKey);
   state.textContent=(mode==='all'?'Learning mode':mode==='remaining'?'Continue learning':mode==='review'?'Revision session':mode==='mistakes'?'Review mistakes':mode==='saved'?'Saved question practice':mode==='weak'?'Weak topic practice':'Quick practice')+' · '+checked+' / '+lesson.length+' checked · No timer';
   const meta=el('div',undefined,'question-meta'),h=el('h3','Question '+(index+1)+' / '+lesson.length);meta.append(h,markButton(q));body.append(meta);
   const meter=el('progress',undefined,'quiz-progress');meter.max=lesson.length;meter.value=checked;meter.setAttribute('aria-label','Questions checked');body.append(meter);
   const stem=el('div',undefined,'question-stem');render(stem,q.stem+'\n\n'+q.extra,path);body.append(stem);
   const field=el('fieldset');field.append(el('legend','Choose an answer, then check it'));const optionRows=[];
   const check=btn('Check answer',()=>{if(!choice||locked)return;locked=true;checked++;sessionAnswers[q.id]=choice;const right=choice===q.key;if(right)correct++;const elapsed=learningClock?.current()===clockKey?learningClock.leave():learningClock?.elapsed(clockKey),measured=Number.isFinite(elapsed)&&elapsed>=0?elapsed:null;measuredTimes.push(measured);const timingSaved=typeof recordQuestionTiming==='function'&&recordQuestionTiming({path,fingerprint:practiceKey(q),attemptId:learningId+':'+index,questionNumber:bank.items.indexOf(q)+1||index+1,mode:mode==='all'?'learning':mode,outcome:right?'correct':'incorrect',completedAt:Date.now(),durationMs:measured});const daily=recordRoutine(path,bank.items,{[q.id]:choice});
    for(const [letter,row,input] of optionRows){input.disabled=true;if(letter===q.key){row.classList.add('correct-choice');row.append(el('span','Correct answer','learn-option-label'))}if(letter===choice&&letter!==q.key){row.classList.add('wrong-choice');row.append(el('span','Your answer','learn-option-label'))}}
    const feedback=el('div',undefined,'learn-feedback '+(right?'learn-correct':'learn-review'));feedback.setAttribute('role','status');
    feedback.append(el('strong',right?'✓ Nice work! You got it right.':'Good effort — review this answer.'),el('p',right?'You selected '+choice+'. Keep building your understanding.':'You selected '+choice+'. The published answer is '+q.key+'.'),el('small','Active time: '+durationText(measured),'question-time'));if(!timingSaved)feedback.append(el('small','Question timing could not be saved on this browser.','muted'));
    if(right)feedback.classList.add('celebrate-once');body.append(feedback);if(daily.saved){const crossed=daily.before<daily.goal&&daily.after>=daily.goal;const goalNote=el('p',crossed?'Hurrah! 50 MCQs completed today!':daily.after+' / '+daily.goal+' MCQs studied today'+(daily.after>daily.goal?' · Goal exceeded!':daily.after===daily.goal?' · Goal complete!':''),'daily-result-note'+(crossed?' celebrate-once':''));if(daily.after>=daily.goal)addStudyCelebration(goalNote,crossed);body.append(goalNote)}else if(!daily.saved)body.append(el('p','Your browser could not save daily progress.','load-error'));
    const explanation=el('details',undefined,'original-explanation');explanation.open=true;explanation.append(el('summary','Original explanation'));const ex=el('div',undefined,'explanation-body');render(ex,q.explanation,path);explanation.append(ex);body.append(explanation);meter.value=checked;state.textContent=(mode==='all'?'Learning mode':mode==='remaining'?'Continue learning':mode==='review'?'Revision session':mode==='mistakes'?'Review mistakes':'Quick practice')+' · '+checked+' / '+lesson.length+' checked · '+correct+' correct';check.disabled=true;next.disabled=false;
   },'primary-action');check.disabled=true;
   for(let i=0;i<4;i++){const letter='ABCD'[i],row=el('label',undefined,'quiz-option'),input=el('input');input.type='radio';input.name='learn-choice';input.value=letter;input.onchange=()=>{choice=letter;check.disabled=false};const txt=el('div');render(txt,letter+'. '+q.options[i],path);row.append(input,txt);field.append(row);optionRows.push([letter,row,input])}body.append(field);
   const next=btn(index===lesson.length-1?'Finish learning':'Next question →',()=>{if(!locked)return;if(index+1<lesson.length){index++;drawLearn()}else finishLearning()},'primary-action');next.disabled=true;
   controls.append(check,next,btn('Exit learning',()=>{if(!checked||confirm('Exit learning? Checked questions remain in your daily progress. Your timed attempt is unchanged.'))leave()}));focusHeading(h)
  }
  function finishLearning(){
   learningClock?.leave();if(activeLearningClock===learningClock)activeLearningClock=null;body.replaceChildren();controls.replaceChildren();const wrong=checked-correct,percentage=checked?100*correct/checked:0,feedback=performanceFeedback(percentage),totalElapsed=measuredTimes.length===checked&&measuredTimes.every(Number.isFinite)?measuredTimes.reduce((n,ms)=>n+ms,0):null;
   if(saveHistoryRow(historyRow(path,learningId,'learning',lesson,sessionAnswers,0,Date.now(),totalElapsed)))document.dispatchEvent(new CustomEvent('study-history-change'));else body.append(el('p','Could not save this learning score to history.','load-error'));
   state.textContent=checked+' checked · '+correct+' correct · '+wrong+' incorrect';const locationText=document.getElementById('reading-position');if(locationText)locationText.textContent='Learning results';
   const sessionTitle=mode==='all'||mode==='remaining'?'Learning session complete!':mode==='review'?'Revision complete!':mode==='mistakes'?'Mistake review complete!':mode==='saved'?'Saved question complete!':mode==='weak'?'Weak topic practice complete!':'Quick practice complete!';
   const hero=el('div',undefined,'result-hero learning-result'),copy=el('div',undefined,'result-copy'),symbol=el('span',feedback.symbol,'result-check');symbol.setAttribute('aria-hidden','true');hero.dataset.performance=feedback.level;if(feedback.celebrate)hero.classList.add('result-celebration');
   const h=el('h2',sessionTitle,'result-heading');copy.append(symbol,el('p',typeof knownTitle==='function'?knownTitle(path):'Your topic','result-kicker'),h,el('strong',feedback.greeting,'learning-greeting'),el('p',feedback.advice));
   const metric=el('div',undefined,'result-score');metric.append(el('span','YOUR SCORE'),el('strong',correct+' / '+checked),el('span',percentage.toFixed(1)+'% correct'));hero.append(copy,metric);if(feedback.celebrate)addStudyCelebration(hero,true);body.append(hero);
   const stats=el('div',undefined,'result-stats learning-result-stats');for(const [label,value,cls] of [['Correct',correct,'is-correct'],['Incorrect',wrong,'is-incorrect'],['Questions checked',checked,''],['Accuracy',percentage.toFixed(1)+'%','']]){const card=el('div',undefined,'result-stat '+cls);card.append(el('span',label),el('strong',String(value)));stats.append(card)}body.append(stats,el('p','Active answer time: '+durationText(totalElapsed),'attempt-duration'));
   const bar=el('div',undefined,'result-distribution');bar.setAttribute('role','img');bar.setAttribute('aria-label',correct+' correct, '+wrong+' incorrect');for(const [n,cls] of [[correct,'dist-correct'],[wrong,'dist-incorrect']]){const segment=el('span',undefined,cls);segment.style.flex=String(n);bar.append(segment)}body.append(bar,el('p','Score for this learning session: 1 mark per correct answer, no deduction for incorrect answers. Your overall topic progress is shown separately above.','result-note'));
   const missed=lesson.filter(q=>sessionAnswers[q.id]&&sessionAnswers[q.id]!==q.key),commands=el('div',undefined,'result-actions');
   if(missed.length)commands.append(btn('Practise mistakes ('+missed.length+')',()=>startLearning('mistakes',missed),'primary-action'));
   commands.append(btn('Try these questions again',()=>startLearning(mode,lesson),missed.length?'':'primary-action'));
   const current=loadRoutine().banks[path]?.questions||{},remaining=bank.items.filter(q=>!Object.hasOwn(current,practiceKey(q))).length;if(remaining&&!historical)commands.append(btn('Continue '+remaining+' remaining questions',()=>startLearning('remaining')));
   commands.append(btn('Back to study material',leave));body.append(commands);
   if(missed.length){const review=el('details',undefined,'learning-missed-review');review.append(el('summary','Review missed answers and explanations ('+missed.length+')'));for(const q of missed){const card=el('article',undefined,'review-card incorrect'),stem=el('div',undefined,'question-stem');render(stem,q.stem+'\n\n'+q.extra,path);card.append(stem,el('p','Your answer: '+sessionAnswers[q.id]+' · Correct answer: '+q.key,'answer-comparison'));const options=el('div');render(options,q.options.map((o,i)=>'ABCD'[i]+'. '+o).join('\n\n'),path);card.append(options);const explanation=el('details',undefined,'original-explanation');explanation.append(el('summary','Original explanation'));const ex=el('div',undefined,'explanation-body');render(ex,q.explanation,path);explanation.append(ex);card.append(explanation,markButton(q));review.append(card)}body.append(review)}
   focusHeading(h);
  }
  drawLearn();
 }

 document.addEventListener('study-bookmarks-change',()=>{const saved=loadMarks();for(const b of root.querySelectorAll('button[data-bookmark-stem]')){const marked=saved.some(m=>m.path===path&&m.stem===b.dataset.bookmarkStem);b.textContent=marked?'★ Bookmarked':'☆ Bookmark';b.setAttribute('aria-pressed',String(marked))}});
 document.addEventListener('study-progress-change',()=>{if(root.dataset.view==='setup')drawStartActions()});
 function drawStartActions(){
  actions.replaceChildren();const saved=getSaved();if(saved?.finished)archiveTimed(saved);
  if(historical){config.hidden=true;if(saved)actions.append(btn(saved.finished?'Review saved result':'Resume saved attempt',()=>begin(saved)));const d=loadRoutine(),missed=missedItems(d,path,bank.items).length;if(missed)actions.append(btn('Review mistakes ('+missed+')',()=>startLearning('mistakes')));if(quickItems(d,path,bank.items,'review').length)actions.append(btn('Revise due questions',()=>startLearning('review')));return}
  const start=btn('Start timed practice',()=>{const mins=Number(minutes.value);if(!Number.isFinite(mins)||mins<1||mins>300){state.textContent='Enter 1–300 minutes.';return}if(saved&&!confirm('Start a new attempt? Completed scores stay in history.'))return;if(!clearSaved())return;begin(null)},'primary-action');actions.append(start,btn('Learn with instant feedback',()=>startLearning(),'learning-start'),btn('Quick 5-question practice',()=>startLearning('quick'),'quick-start'));const known=loadRoutine().banks[path]?.questions||{},remaining=bank.items.filter(q=>!Object.hasOwn(known,practiceKey(q))).length;if(remaining>0&&remaining<bank.items.length)actions.append(btn('Continue remaining '+remaining+' questions',()=>startLearning('remaining'),'learning-start'));const missed=missedItems(loadRoutine(),path,bank.items).length;if(missed)actions.append(btn('Review mistakes ('+missed+')',()=>startLearning('mistakes'),'mistakes-start'));if(quickItems(loadRoutine(),path,bank.items,'review').length)actions.append(btn('Revise due questions',()=>startLearning('review')));
  if(saved)actions.append(btn(saved.finished?'Review saved result':'Resume saved attempt',()=>begin(saved)),btn('Discard saved attempt',()=>{if(confirm('Remove the current saved attempt? Completed scores stay in history.')){if(clearSaved())drawStartActions()}}));
 }
 drawStartActions();const saved=getSaved(),session=new URLSearchParams(location.search).get('session');if(session==='saved'){const query=new URLSearchParams(location.search),stem=query.get('question'),key=query.get('questionKey'),matches=bank.items.filter(q=>key?practiceKey(q)===key:q.stem===stem);if(matches.length===1)startLearning('saved',matches);else{setView('setup');state.textContent='This saved question has changed or could not be found. Choose a practice mode or read the original notes.'}}else if(['quick','review','remaining','mistakes','weak'].includes(session)){startLearning(session)}else if(new URLSearchParams(location.search).get('view')==='results'){if(saved?.finished)begin(saved);else{setView('setup');state.textContent='No saved result is available for this question bank.'}}
}
if(typeof module!=='undefined')module.exports={parseBank,scoreBank,bankSignature,validateAttempt,timedClock,resultMetrics,answerStatus,performanceFeedback,questionDifficulty,difficultyCounts,filterDifficulty,historyRow,saveHistoryRow,readHistoryRows,weakTopicRows,latestTopicOutcomes};
