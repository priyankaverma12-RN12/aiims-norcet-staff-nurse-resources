'use strict';
// Manual completion is independent of answer accuracy; the daily dashboard reads its saved dates.
const completionKey='nursing-completion-v1';
const progressTypes={theory:'Theory topics',mcq:'MCQ banks',mock:'Mock tests',pyq:'PYQ practice',revision:'Revision topics',imported:'Imported practice',embedded:'Embedded practice'};
const studyFolderKind=k=>['imported','embedded'].includes(k)?'mcq':(['theory','mcq','mock','pyq'].includes(k)?k:'other');
const studyFolderLabel=k=>({theory:'Theory',mcq:'MCQ practice',mock:'Mock tests',pyq:'Previous-year questions',other:'Other resources'}[k]||k);
let progressCatalog=null;
function countSlots(md){
 const clean=md.replace(/<!--[\s\S]*?-->/g,'').replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi,'').replace(/^\s*\x60{3,}[^\n]*\n[\s\S]*?^\s*\x60{3,}[^\n]*$/gm,'');
 const lines=clean.split(/\r?\n/);let expect=0,count=0;
 for(const line of lines){
  const match=line.match(/^\s*(?:[-*+]\s+)?(?:\*\*)?([A-D])[.)](?:\*\*)?\s+\S/i);
  if(!match)continue;
  const i='ABCD'.indexOf(match[1].toUpperCase());
  if(i===0)expect=1;
  else if(i===expect&&expect>0){expect++;if(expect===4){count++;expect=0}}
  else expect=0;
 }
 return count;
}

function completionRecords(data){
 const out=[];for(const c of data?.chapters||[]){
  const banks=new Map(c.records.map(r=>[r.path,r]));
  const prefix='Chapters/'+c.id+'/';
  for(const [p,m] of Object.entries(data.resources||{})){
   if(!p.startsWith(prefix)||m.draft||m.historical||m.type==='Draft question set')continue;
   const b=banks.get(p);let kind=b?.category;
   if(m.type==='Theory')kind='theory';else if(m.type==='Revision')kind='revision';
   if(!kind||!progressTypes[kind])continue;
   if(['Study guide','Research and evidence notes','Resource index','Study index','Chapter overview'].includes(m.type))continue;
   out.push({path:p,chapter:c.id,title:m.title,kind,slots:b?.slots||0,scoreable:b?.scoreable||0,questionKeys:b?.questionKeys||null,signature:b?.signature||null});
  }
 }
 return out.sort((a,b)=>a.chapter.localeCompare(b.chapter)||Object.keys(progressTypes).indexOf(a.kind)-Object.keys(progressTypes).indexOf(b.kind)||a.path.localeCompare(b.path,undefined,{numeric:true}));
}
function loadCompletion(){try{const d=JSON.parse(localStorage.getItem(completionKey)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}}
function writeCompletion(d){try{localStorage.setItem(completionKey,JSON.stringify(d));return true}catch{return false}}
function completionState(record,marks,routine){
 const mark=marks[record.path],saved=routine.banks?.[record.path],known=saved?.questions||{};
 const keys=Array.isArray(record.questionKeys)?[...new Set(record.questionKeys)]:null;
 const checked=Math.min(record.scoreable,record.slots,keys?keys.filter(k=>Object.hasOwn(known,k)).length:Object.keys(known).length);
 const manual=!!mark&&mark.mode!=='pending'&&mark.slots===record.slots&&(!mark.signature||!record.signature||mark.signature===record.signature);
 const auto=!!keys&&record.slots>0&&record.scoreable===record.slots&&keys.length===record.slots&&checked===record.slots;
 const pending=mark?.mode==='pending'&&(!mark.signature||mark.signature===record.signature);const done=manual||(auto&&!pending),changed=!!mark&&mark.mode!=='pending'&&!manual&&!auto;
 return {done,changed,checked,slots:record.slots,covered:done?record.slots:checked,automatic:done&&!manual&&auto};
}
function completionPercent(n,total){return total?(n>=total?100:Math.min(99.9,Math.round(1000*n/total)/10)):0}
function completionSummary(records,marks,routine){
 const s={done:0,total:records.length,slots:0,covered:0,checked:0};
 for(const record of records){const x=completionState(record,marks,routine);s.done+=Number(x.done);s.slots+=x.slots;s.covered+=x.covered;s.checked+=x.checked}
 s.percent=completionPercent(s.done,s.total);s.questionPercent=completionPercent(s.covered,s.slots);return s;
}
function setCompletion(r,done){
 const d=loadCompletion(),state=completionState(r,d,loadRoutine());if(done){const previous=d[r.path];d[r.path]={slots:r.slots,signature:r.signature||null,at:state.done&&previous?.mode!=='pending'&&previous?.at?previous.at:new Date().toISOString()}}else if(state.checked===r.slots&&r.slots>0)d[r.path]={mode:'pending',slots:r.slots,signature:r.signature||null};else delete d[r.path];
 if(!writeCompletion(d))return false;
 document.dispatchEvent(new CustomEvent('study-progress-change'));return true;
}
function clearScope(marks,routine,paths){
 for(const p of paths){delete marks[p];delete routine.banks[p]}return {marks,routine};
}
function resetCompletionScope(records,label){
 if(!confirm('Reset '+label+'?\n\nClears completion, checked questions and revision reminders. Keeps daily history, bookmarks and saved test results.'))return false;
 const old=loadCompletion(),d=loadCompletion(),routine=loadRoutine();clearScope(d,routine,records.map(r=>r.path));
 if(!writeCompletion(d)){alert('Your browser could not reset progress.');return false}
 if(!saveRoutine(routine)){writeCompletion(old);alert('Your browser could not reset question progress.');return false}
 document.dispatchEvent(new CustomEvent('study-progress-change'));return true;
}
function completionLabel(p){
 const r=progressCatalog?.find(x=>x.path===p);if(!r)return null;const state=completionState(r,loadCompletion(),loadRoutine());
 return progressTagInfo(state)[0];
}
function completionMeter(percent,label){const meter=node('progress',undefined,'completion-meter');meter.max=100;meter.value=percent;meter.setAttribute('aria-label',label);return meter}
function completionControl(r){
 const wrap=node('div',undefined,'completion-control'),label=node('label',undefined,'completion-check'),input=node('input');input.type='checkbox';input.setAttribute('aria-label','Mark '+r.title+' done');
 const status=node('span'),reset=node('button','↺','completion-reset');reset.type='button';reset.setAttribute('aria-label','Reset progress for '+r.title);reset.title='Reset answered-question progress';
 const error=node('small','','completion-error');error.setAttribute('role','status');
 input.dataset.progressPath=r.path;label.append(input,status);wrap.append(label,reset,error);
 function refresh(){const x=completionState(r,loadCompletion(),loadRoutine());input.checked=x.done;status.textContent=x.automatic?'Done automatically':x.done?'Done':x.changed?'Mark done again':'Mark done';reset.disabled=!x.done&&!x.changed&&!x.checked;wrap.classList.toggle('is-completed',x.done)}
 input.onchange=()=>{if(!setCompletion(r,input.checked)){error.textContent='Progress could not be saved.';refresh()}else{error.textContent='';refresh()}};
 reset.onclick=()=>{if(resetCompletionScope([r],r.title)){error.textContent='';refresh()}else refresh()};wrap.refreshCompletion=refresh;
 refresh();return wrap;
}
function readerCompletion(p){
 const panel=document.getElementById('reader-completion');if(!panel)return;
 const r=progressCatalog?.find(x=>x.path===p);if(!r)return;
 panel.hidden=false;
 const summary=node('div',undefined,'reader-progress-summary'),text=node('strong'),bar=completionMeter(0,'Topic progress'),control=completionControl(r);
 summary.append(text,bar);panel.replaceChildren(summary,control);
 function refresh(){const x=completionState(r,loadCompletion(),loadRoutine());text.textContent=progressTagInfo(x)[0]+' · '+resourceProgressPercent(x)+'%'+(x.slots?' · '+x.checked+' / '+x.slots+' checked':'')+(x.changed?' · Updated questions — review again':'');bar.hidden=false;bar.value=resourceProgressPercent(x);control.refreshCompletion();panel.classList.toggle('is-completed',x.done)}
 refresh();document.addEventListener('study-progress-change',refresh);
}

function registerLiveBank(p,md,items){
 let existing=progressCatalog?.find(x=>x.path===p);const meta=getResourceMeta(p),slots=countSlots(md);
 if(meta.historical||meta.draft||meta.type==='Draft question set'||!slots)return existing;
 if(!existing){const kind=({'Topic MCQs':'mcq','Mock test':'mock','Previous year questions':'pyq','Reported exam practice':'pyq','Theory':'theory','Revision':'revision','Imported practice':'imported'}[meta.type]);if(!kind)return null;existing={path:p,chapter:p.split('/')[1],title:meta.title,kind};(progressCatalog||=[]).push(existing)}
 existing.slots=slots;existing.scoreable=items.length;existing.questionKeys=items.map(practiceKey);existing.signature=bankSignature(items);
 return existing;
}
function attachBankProgress(root,p){
 const r=progressCatalog?.find(x=>x.path===p);if(!r||!r.slots)return;
 const panel=node('div',undefined,'quiz-bank-progress'),line=node('div',undefined,'quiz-bank-progress-line'),title=node('strong'),percent=node('strong'),bar=completionMeter(0,'Your total progress'),note=node('small'),link=node('a','My progress');
 link.href='./?progress=1&chapter='+encodeURIComponent(r.chapter);line.append(title,percent);panel.append(line,bar,note,link);
 const target=root.querySelector('.practice-start-actions');if(target)target.before(panel);else root.prepend(panel);
 let previous=false,initialized=false;
 function refresh(){const x=completionState(r,loadCompletion(),loadRoutine());title.textContent=progressTagInfo(x)[0];percent.textContent=resourceProgressPercent(x)+'%';bar.value=resourceProgressPercent(x);
 note.textContent=x.checked+' / '+r.slots+' checked'+(x.done&&!x.automatic&&x.checked<r.slots?' · Manually marked done':x.automatic?' · Completed automatically':x.changed?' · Questions updated — review again':'');
 panel.classList.toggle('is-completed',x.done);if(initialized&&!previous&&x.automatic){panel.classList.add('celebrate-once');note.textContent+=' — Great work!'}previous=x.done;initialized=true}
 refresh();document.addEventListener('study-progress-change',refresh);
}


// Shared card controls: one source of truth, no nested interactive elements.
let studyInventory=null;

// A published mock test is a question-containing document classified as a mock,
// not a draft fragment, plan or audit. Keep historic inventory fields unchanged.
function mockSummary(data,records){
 const s={tests:0,questions:0,drafts:0,draftQuestions:0,otherQuestions:0};
 for(const f of records||[]){if(f.category!=='mock'||!f.slots)continue;const m=data?.resources?.[f.path];if(m?.draft||m?.type==='Draft question set'){s.drafts++;s.draftQuestions+=f.slots}else if(m?.type==='Mock test'){s.tests++;s.questions+=f.slots}else s.otherQuestions+=f.slots}
 return s;
}
function countPhrase(n,one,many=one+'s'){return n.toLocaleString('en-IN')+' '+(n===1?one:many)}
function mockCountText(s){return countPhrase(s.tests,'mock test')+' · '+countPhrase(s.questions,'question')}
function resourceInScope(path,scope,data){
 const parts=scope.split('/').filter(Boolean);
 if(parts.length===3&&scope.endsWith('/')&&['Concepts','MCQs'].includes(parts[2])){
  const mixed=data?.resources?.[path]?.type==='Mixed theory and MCQ practice';
  if(mixed)return parts[2]==='MCQs'&&path.startsWith('Chapters/'+parts[1]+'/');
 }
 return path.startsWith(scope);
}
function scopedInventoryRecords(p,data=studyInventory){
 const parts=p.split('/').filter(Boolean),c=data?.chapters.find(x=>x.id===parts[1]);if(!c)return [];
 if(parts.length===3&&parts[2]==='README.md')return c.records;
 return p.endsWith('/')?c.records.filter(f=>resourceInScope(f.path,p,data)):c.records.filter(f=>f.path===p);
}

function theoryRecords(data,scope=''){
 const chapter=scope.split('/')[1],overview=scope==='Chapters/'+chapter+'/README.md';
 return Object.entries(data?.resources||{}).filter(([path,m])=>m.type==='Theory'&&!m.draft&&path.startsWith('Chapters/')&&(!scope||(overview?path.startsWith('Chapters/'+chapter+'/'):scope.endsWith('/')?path.startsWith(scope):path===scope))).map(([path,m])=>({path,title:m.title,category:'theory',slots:0,chapter:path.split('/')[1]}));
}
function theoryCountText(n){return countPhrase(n,'theory topic')}
function videoCountText(n,kind){return countPhrase(n,({theory:'YouTube theory lecture',mcq:'YouTube MCQ practice video',pyq:'YouTube PYQ discussion video'})[kind]||'YouTube video')}
function uniqueVideoCount(videos,kind){return new Set((videos||[]).filter(v=>v.kind===kind&&validVideoId(v.id)).map(v=>v.id)).size}
function scopedVideoCounts(data,scope){
 const parts=scope.split('/').filter(Boolean),videos=data?.videoCatalog?.[parts[1]]||[],overview=parts.length===3&&parts[2]==='README.md',folders={Concepts:'theory',MCQs:'mcq','Previous-Year-Questions':'pyq'};
 const kinds=['theory','mcq','pyq'],isFolder=parts.length===3&&scope.endsWith('/'),folderKind=folders[parts[2]];
 return Object.fromEntries(kinds.map(k=>[k,uniqueVideoCount(overview?videos:isFolder?(k===folderKind?videos:[]):videos.filter(v=>v.source===scope),k)]));
}
function sectionResourceText(type,written,videos){
 const labels=[];
 if(written||!videos)labels.push(type==='theory'?theoryCountText(written):countPhrase(written,'available question'));
 if(videos)labels.push(videoCountText(videos,type));
 return labels.join(' · ');
}
function theoryProgressTag(data,scope){
 const records=theoryRecords(data,scope),paths=new Set(records.map(r=>r.path)),eligible=(progressCatalog||[]).filter(r=>r.kind==='theory'&&paths.has(r.path));
 const tag=studyTag(theoryCountText(records.length),'theory');tag.dataset.role='theory-count';
 liveProgressRefresh(()=>{const done=completionSummary(eligible,loadCompletion(),loadRoutine()).done;tag.textContent=theoryCountText(records.length)+' · '+done+' done'},tag);
 return tag;
}

function inventoryLabelParts(p,data=studyInventory){
 if(!data?.chapters.some(c=>c.id===p.split('/')[1]))return [];
 const records=scopedInventoryRecords(p,data),totals={mcq:0,pyq:0,imported:0,embedded:0};for(const f of records)if(Object.hasOwn(totals,f.category))totals[f.category]+=f.slots;
 const labels=[],theory=theoryRecords(data,p).length,videoCounts=scopedVideoCounts(data,p);if(theory||!videoCounts.theory&&(p.endsWith('/Concepts/')||p.endsWith('/README.md')&&p.split('/').length===3))labels.push({kind:'theory',text:theoryCountText(theory)});if(totals.mcq)labels.push({kind:'mcq',text:countPhrase(totals.mcq,'MCQ','MCQs')});
 const mock=mockSummary(data,records);
 if(mock.tests||p.endsWith('/Mock-Tests/')||p.endsWith('/README.md')&&p.split('/').length===3)labels.push({kind:'mock',text:mockCountText(mock)});
 if(mock.otherQuestions)labels.push({kind:'neutral',text:countPhrase(mock.otherQuestions,'other mock question')});
 if(totals.pyq)labels.push({kind:'pyq',text:countPhrase(totals.pyq,'PYQ question')});
 if(totals.imported)labels.push({kind:'neutral',text:countPhrase(totals.imported,'imported question')});
 if(totals.embedded)labels.push({kind:'neutral',text:countPhrase(totals.embedded,'question in notes','questions in notes')});
 for(const [kind,n] of Object.entries(videoCounts))if(n)labels.push({kind:'video-'+kind,text:videoCountText(n,kind)});
 return labels;
}
function studyTag(label,kind='neutral'){const tag=node('span',label,'study-tag');tag.dataset.kind=kind;return tag}
function typeTagInfo(p){const type=getResourceMeta(p).type;return ({'Theory':['Theory','theory'],'Topic MCQs':['MCQ practice','mcq'],'Mixed theory and MCQ practice':['MCQ practice · includes theory notes','mcq'],'Mock test':['Mock test','mock'],'Previous year questions':['Previous exam questions','pyq'],'Reported exam practice':['Reported exam questions','pyq'],'Revision':['Revision','revision'],'Draft question set':['Draft · not a finished test','draft'],'Imported practice':['Imported practice','neutral'],'Research and evidence notes':['Exam notes and sources','neutral'],'Study guide':['Study guide','neutral'],'Resource collection':['Study collection','neutral']}[type]||[type,'neutral'])}
// Editorial study priority is independent of difficulty, completion and PYQ authenticity.
// Chapter selections reflect clinical/curriculum judgment, not measured exam frequency.
const chapterStudyPriority={"Nursing-Foundations":"most","Emergency-and-Critical-Care-Nursing":"most","Pharmacology":"most","Infection-Control-and-Microbiology":"high","Cardiovascular-System":"high","Respiratory-System":"high","Obstetric-and-Midwifery-Nursing":"high","Child-Health-Nursing":"high","Community-Health-Nursing":"high","Fluids-Electrolytes-and-Acid-Base":"high","Communicable-and-Tropical-Diseases":"high","Endocrine-System":"high","Gastrointestinal-System":"high","Hematology-and-Blood-Disorders":"high","Hepatobiliary-and-Pancreatic-System":"high","Mental-Health-Nursing":"high","Neonatal-Nursing":"high","Neurological-System":"high","Perioperative-Nursing":"high","Renal-and-Urinary-System":"high","Nursing-Research-and-Statistics":"important","Nursing-Management-and-Education":"important","Professional-Ethics-Law-and-Informatics":"important","Eye-and-ENT-Nursing":"important","General-Knowledge-and-Aptitude":"important","Geriatric-Nursing":"important","Gynecological-and-Reproductive-Nursing":"important","Immunology-Allergy-and-Rheumatology":"important","Integumentary-System-and-Burns":"important","Musculoskeletal-System":"important","Nervous-System":"important","Nutrition-and-Dietetics":"important","Oncology-and-Palliative-Care":"important","Anatomy-and-Physiology":"foundation","Biochemistry-and-Pathology":"foundation","Psychology-and-Sociology":"foundation"};
const priorityNames={most:'Most important',high:'Very important',important:'Important',foundation:'Basic'};
function priorityTag(level){if(!Object.hasOwn(priorityNames,level))return null;const tag=studyTag(priorityNames[level],'priority-'+level);tag.dataset.role='priority';return tag}
function chapterPriorityTag(id){const tag=priorityTag(chapterStudyPriority[id]);if(tag)tag.title='Suggested study priority for NORCET and Staff Nurse preparation; not official exam weightage';return tag}
function resourcePriorityTag(p){if(/^Chapters\/[^/]+\/README\.md$/.test(p))return chapterPriorityTag(p.split('/')[1]);return priorityTag(getResourceMeta(p).priority)}
function resourceTypeTag(p){const [label,kind]=typeTagInfo(p);return studyTag(label,kind)}
// A single vocabulary for all study-resource statuses. Review notices are separate.
function progressTagInfo(x){return x.done?['Completed','done']:x.checked>0?['In progress','active']:['Not started','neutral']}
function resourceProgressPercent(x){return x.done?100:x.slots&&x.checked>0?Math.max(0.1,Math.min(99.9,completionPercent(x.checked,x.slots))):0}
function aggregateProgress(records,marks,routine){const states=records.map(r=>completionState(r,marks,routine)),sum=states.reduce((n,x)=>n+resourceProgressPercent(x),0);const percent=states.length?(states.every(x=>x.done)?100:sum>0?Math.max(0.1,Math.min(99.9,completionPercent(sum,states.length*100))):0):0;return {percent,label:percent===100?'Completed':percent>0?'In progress':'Not started',kind:percent===100?'done':percent>0?'active':'neutral'}}
function scopeProgressText(records,marks=loadCompletion(),routine=loadRoutine()){const x=aggregateProgress(records,marks,routine);return x.label+' · '+x.percent+'%'}
function scopedProgressRecords(path){return (progressCatalog||[]).filter(r=>path.endsWith('/')?resourceInScope(r.path,path,studyInventory):path.endsWith('/README.md')&&path.split('/').length===3?r.chapter===path.split('/')[1]:r.path===path)}
function bindScopeStatus(element,records,prefix=''){liveProgressRefresh(()=>{const x=aggregateProgress(records,loadCompletion(),loadRoutine());element.textContent=prefix+x.label+' · '+x.percent+'%';element.dataset.studyStatus=x.kind},element);return element}

function inventoryText(p){return inventoryLabelParts(p).map(x=>x.text).join(' · ')}
function addInventoryCount(target,p){
 const labels=inventoryLabelParts(p);if(!labels.length)return target;
 const wrap=node('span',undefined,'resource-question-count study-labels');for(const item of labels)wrap.append(item.kind==='theory'?theoryProgressTag(studyInventory,p):studyTag(item.text,item.kind));target.append(wrap);if(p.endsWith('/')){const records=scopedProgressRecords(p);if(records.length){const status=node('small',undefined,'folder-progress-status');bindScopeStatus(status,records);target.append(status)}}return target;
}
const progressRefreshers=new Map();
function liveProgressRefresh(fn,element){fn();for(const el of progressRefreshers.keys())if(!el.isConnected&&el.dataset.mounted==='true')progressRefreshers.delete(el);progressRefreshers.set(element,fn);queueMicrotask(()=>{if(element.isConnected)element.dataset.mounted='true';else progressRefreshers.delete(element)})}
if(typeof document!=='undefined')document.addEventListener('study-progress-change',()=>{for(const [el,fn] of progressRefreshers){if(el.isConnected)fn();else progressRefreshers.delete(el)}});
function resourceCardWithProgress(anchor,p,options={}){
 if(!anchor.querySelector('.study-tag[data-role=type]')){const tag=resourceTypeTag(p);tag.dataset.role='type';anchor.append(tag)}
 const [,surfaceKind]=typeTagInfo(p);anchor.dataset.resourceKind=surfaceKind;
 const priority=resourcePriorityTag(p);if(priority&&!anchor.querySelector('[data-role=priority]'))anchor.append(priority);
 const r=progressCatalog?.find(x=>x.path===p);
 if(!r){if(options.count!==false)addInventoryCount(anchor,p);return anchor}
 const card=node('div',undefined,'tracked-resource-card'),status=node('div',undefined,'tracked-resource-status'),line=node('div',undefined,'tracked-resource-line'),text=node('span'),percent=node('strong'),meter=completionMeter(0,r.title+' progress'),control=completionControl(r);
 card.dataset.resourceKind=surfaceKind;
 if(options.count!==false)addInventoryCount(anchor,p);
 const stateTag=studyTag('Not started');stateTag.dataset.role='status';line.append(text,percent);status.append(stateTag,line,meter,control);card.append(anchor,status);
 const refresh=()=>{const x=completionState(r,loadCompletion(),loadRoutine()),value=resourceProgressPercent(x);
  text.textContent=(r.slots?x.checked+' / '+r.slots+' checked':x.done?'1 / 1 topic done':'0 / 1 topic done')+(x.changed?' · Updated questions — review again':'');
  const [state,kind]=progressTagInfo(x);stateTag.textContent=state;stateTag.dataset.kind=kind;percent.textContent=value+'%';meter.value=value;card.classList.toggle('is-completed',x.done);control.refreshCompletion()
 };
 liveProgressRefresh(refresh,card);return card;
}
function chapterCardProgress(id){
 const resources=(progressCatalog||[]).filter(r=>r.chapter===id);if(!resources.length)return null;
 const section=node('div',undefined,'chapter-card-progress'),line=node('div',undefined,'tracked-resource-line'),label=node('span'),percent=node('strong'),meter=completionMeter(0,id+' completion'),link=node('a','Track topics →');
 link.href='./?progress=1&chapter='+encodeURIComponent(id);line.append(label,percent);section.append(line,meter,link);
 liveProgressRefresh(()=>{const s=completionSummary(resources,loadCompletion(),loadRoutine());const a=aggregateProgress(resources,loadCompletion(),loadRoutine());label.textContent=a.label;label.title=s.done+' / '+s.total+' resources done';percent.textContent=a.percent+'%';meter.value=a.percent},section);
 return section;
}

function chapterProgressLabel(id){
 if(!progressCatalog)return null;const records=progressCatalog.filter(x=>x.chapter===id);if(!records.length)return null;const label=node('span',undefined,'chapter-completion-label');liveProgressRefresh(()=>{label.textContent=scopeProgressText(records)},label);return label;
}
const videoSectionNames={theory:'YouTube video lectures',mcq:'MCQ practice videos',pyq:'PYQ discussion videos'};
const videoLabels={theory:'Theory video',mcq:'MCQ video',pyq:'Reported PYQ discussion'};
const nursingVideoProviders=[['Nursing Wallah',/\bnursing wallah\b/i],['Utkarsh Nursing',/\butkarsh nursing\b/i],['Nursing Next Live',/\b(?:nursing next live|NNL ONE)\b/i],['NPrep',/\bnprep\b/i],['Mission High Nursing',/\bmission high nursing\b/i],['Adda247 Nursing',/\badda\s*247\b/i],['Concept RNA',/\bconcept rna\b/i]];
function videoProvider(v){const title=v.title||'';return nursingVideoProviders.find(([name,pattern])=>pattern.test(title))?.[0]||''}
function youtubeIcon(){const icon=node('span',undefined,'youtube-play-icon');icon.setAttribute('aria-hidden','true');return icon}
function videoChevron(){const icon=node('span',undefined,'video-chevron');icon.setAttribute('aria-hidden','true');return icon}
// Video completion is independent of question and topic completion, keyed by YouTube ID.
const videoDoneKey='nursing-video-done-v1';
function validVideoId(id){return typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id)}
function parseVideoDone(raw){try{const ids=JSON.parse(raw||'[]');return new Set(Array.isArray(ids)?ids.filter(validVideoId):[])}catch{return new Set()}}
function loadVideoDone(){return parseVideoDone(storage(videoDoneKey))}
function videoCompletionMetrics(videos,done,kind){
 const ids=new Set((videos||[]).filter(v=>v&&validVideoId(v.id)&&(!kind||v.kind===kind)).map(v=>v.id));
 const completed=[...ids].filter(id=>done.has(id)).length,total=ids.size;
 return {total,completed,pending:total-completed,percent:total?Math.round(completed*100/total):0};
}
// Video view preferences are URL-backed and never write to learner history.
function normalizeVideoStatus(value){return value==='pending'||value==='done'?value:''}
function pendingVideoHref(chapter=''){return './?progress=1&kind=videos&videoStatus=pending'+(chapter?'&chapter='+encodeURIComponent(chapter):'')}
function updatePendingVideoLink(link,done=loadVideoDone()){
 // Before metrics hydrate, keep the destination available rather than assuming
 // the learner has no videos. Once loaded, use the exact deduplicated IDs.
 if(!studyInventory?.videoCatalog)return;
 const chapter=link.dataset.pendingVideoChapter,catalog=studyInventory.videoCatalog,videos=chapter?(catalog[chapter]||[]):Object.values(catalog).flat();
 link.hidden=videoCompletionMetrics(videos,done).pending===0;
}
function refreshPendingVideoLinks(done=loadVideoDone()){for(const link of document.querySelectorAll('[data-pending-videos]'))updatePendingVideoLink(link,done)}
function pendingVideoLink(chapter=''){const link=node('a','Pending videos →','panel-text-link');link.href=pendingVideoHref(chapter);link.dataset.pendingVideos='';link.dataset.pendingVideoChapter=chapter;updatePendingVideoLink(link);return link}
// A video's manual status is independent of written-resource completion.
function filterStudyVideos(videos,done,state='',search='',chapterName=''){
 return (videos||[]).filter(v=>v&&validVideoId(v.id)&&
  (state==='done'?done.has(v.id):state==='pending'||state==='not-started'?!done.has(v.id):true)&&
  (!search||[v.title,v.topic,v.source,chapterName].join(' ').toLowerCase().includes(search)));
}
const videoProgressBindings=new WeakMap();
function bindVideoProgress(el,videos,kind,meter){
 const update=done=>{const m=videoCompletionMetrics(videos,done,kind);el.textContent=m.completed+' / '+m.total+' videos done · '+m.pending+' pending · '+m.percent+'%';el.dataset.videoCompleted=String(m.completed);el.dataset.videoTotal=String(m.total);if(meter)meter.value=m.percent};
 el.dataset.videoProgress='';videoProgressBindings.set(el,update);update(loadVideoDone());return el;
}
function setVideoDone(id,done){if(!validVideoId(id))return false;const ids=loadVideoDone();if(done)ids.add(id);else ids.delete(id);const saved=storage(videoDoneKey,JSON.stringify([...ids]));refreshVideoDone();drawVideoResume();document.dispatchEvent(new Event('video-progress-change'));return parseVideoDone(saved).has(id)===done}
function refreshVideoDone(){const ids=loadVideoDone();for(const el of document.querySelectorAll('[data-video-progress]'))videoProgressBindings.get(el)?.(ids);for(const el of document.querySelectorAll('[data-video-section][data-video-chapter]')){const videos=studyInventory?.videoCatalog?.[el.dataset.videoChapter]||[],unique=new Set(videos.filter(v=>v.kind===el.dataset.videoSection&&validVideoId(v.id)).map(v=>v.id));el.textContent=[...unique].filter(id=>ids.has(id)).length+' / '+unique.size+' videos done'}for(const button of document.querySelectorAll('button[data-video-done]')){const done=ids.has(button.dataset.videoDone);button.setAttribute('aria-pressed',String(done));button.textContent=done?'✓ Done':'Mark done';button.title=done?'Mark as not done':'Mark video as done';button.setAttribute('aria-label',(done?'Mark as not done: ':'Mark video as done: ')+button.dataset.videoTitle)}refreshPendingVideoLinks(ids)}
if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key===videoDoneKey||e.key===null){refreshVideoDone();document.dispatchEvent(new Event('video-progress-change'))}});
function videoDoneButton(v){const button=node('button',undefined,'video-done-toggle');button.type='button';button.dataset.videoDone=v.id;button.dataset.videoTitle=v.title;const update=()=>{const done=loadVideoDone().has(v.id);button.setAttribute('aria-pressed',String(done));button.textContent=done?'✓ Done':'Mark done';button.title=done?'Mark as not done':'Mark video as done';button.setAttribute('aria-label',(done?'Mark as not done: ':'Mark video as done: ')+v.title)};update();button.onclick=()=>{setVideoDone(v.id,!loadVideoDone().has(v.id));update()};return button}
// Remember the most recently opened unfinished video; external YouTube controls playback position.
const videoRecentKey='nursing-video-recent-v1';
function parseVideoRecent(raw){try{const rows=JSON.parse(raw||'[]');return Array.isArray(rows)?rows.filter(v=>v&&validVideoId(v.id)&&typeof v.title==='string'&&['theory','mcq','pyq'].includes(v.kind)&&typeof v.chapter==='string').slice(0,20):[]}catch{return []}}
function rememberVideo(v,chapter){if(!validVideoId(v.id))return;const recent=parseVideoRecent(storage(videoRecentKey));storage(videoRecentKey,JSON.stringify([{id:v.id,title:v.title,kind:v.kind,chapter},...recent.filter(x=>x.id!==v.id)].slice(0,20)));drawVideoResume()}
function drawVideoResume(){
 const host=document.getElementById('home-video-resume');if(!host)return;
 const done=loadVideoDone(),last=parseVideoRecent(storage(videoRecentKey)).find(v=>!done.has(v.id));
 host.replaceChildren();
 if(!last){const browse=node('a','Explore YouTube videos →','panel-text-link');browse.href='./?progress=1&kind=videos';host.append(browse,pendingVideoLink());return}
 const row=node('div',undefined,'home-video-resume-row'),watch=node('a',undefined,'video-watch-link');
 watch.href='https://www.youtube.com/watch?v='+last.id;watch.target='_blank';watch.rel='noopener noreferrer';watch.append(youtubeIcon(),node('span',last.title));watch.onclick=()=>rememberVideo(last,last.chapter);
 const info=node('div',undefined,'home-video-resume-info');info.append(watch,node('small',last.chapter.replace(/-/g,' ')+' · '+videoLabels[last.kind]));
 const button=videoDoneButton(last);row.append(info,button);host.append(row,pendingVideoLink());
}
if(typeof window!=='undefined'){
 window.addEventListener('storage',e=>{if(e.key===videoRecentKey||e.key===videoDoneKey||e.key===null)drawVideoResume()});
 window.addEventListener('pageshow',()=>{refreshVideoDone();drawVideoResume()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)drawVideoResume()});
}
// Shared watch row: one verified catalog video, independent completion and resume state.
function studyVideoItem(v,chapterId){
 const item=node('div',undefined,'progress-video-item'),watch=node('a',undefined,'video-watch-link');
 watch.href='https://www.youtube.com/watch?v='+v.id;watch.target='_blank';watch.rel='noopener noreferrer';watch.append(youtubeIcon(),node('span',v.title));watch.onclick=()=>rememberVideo(v,chapterId);
 const labels=node('div',undefined,'video-item-labels');labels.append(studyTag(videoLabels[v.kind],'video-'+v.kind));const provider=videoProvider(v);if(provider)labels.append(studyTag(provider,'video-coaching'));
 item.append(watch,labels,videoDoneButton(v));return item;
}
// A Concepts folder opens its catalog videos in one disclosure; a topic shows its own videos immediately.
function readerConceptVideoPanel(p){
 const parts=p.split('/').filter(Boolean);if(parts[2]!=='Concepts'||getResourceMeta(p).type==='Mixed theory and MCQ practice')return null;
 const directory=parts.length===3&&(p.endsWith('/')||parts[2]==='Concepts'),unique=new Map();
 for(const v of studyInventory?.videoCatalog?.[parts[1]]||[]){if(v.kind==='theory'&&validVideoId(v.id)&&(directory||v.source===p)&&!unique.has(v.id))unique.set(v.id,v)}
 const videos=[...unique.values()].sort((a,b)=>Number(Boolean(videoProvider(b)))-Number(Boolean(videoProvider(a))));if(!videos.length)return null;
 const panel=node('details',undefined,'reader-concept-videos study-panel');panel.id='reader-concept-videos';
 const summary=node('summary');summary.append(youtubeIcon(),node('strong',directory?'Watch concept videos':'Watch this topic'),bindVideoProgress(node('small'),videos),videoChevron());panel.append(summary);
 const body=node('div',undefined,'progress-video-links');panel.append(body);
 function populate(){if(!body.children.length)body.append(...videos.map(v=>studyVideoItem(v,parts[1])))}
 panel.open=!directory;if(panel.open)populate();panel.addEventListener('toggle',()=>{if(panel.open)populate()});return panel;
}
function youtubeVideoFolder(chapter,type,videos,records,search='',expanded=new Set()){
 const section=node('details',undefined,'progress-video-folder');section.dataset.videoKind=type;section.dataset.videoDisclosure=JSON.stringify([chapter.id,type]);
 const selected=videos.filter(v=>v.kind===type&&(!search||(v.title+' '+v.topic+' '+v.source+' '+chapter.name).toLowerCase().includes(search))).sort((a,b)=>Number(Boolean(videoProvider(b)))-Number(Boolean(videoProvider(a))));
 const head=node('summary');head.append(youtubeIcon(),node('strong',videoSectionNames[type]),studyTag(videoLabels[type],'video-'+type),bindVideoProgress(node('small'),selected),videoChevron());section.append(head);
 const body=node('div',undefined,'progress-video-body');section.append(body);
 function populate(){
  if(body.children.length)return;
  const topics=new Map();for(const v of selected){const topic=v.source||v.topic;if(!topics.has(topic))topics.set(topic,[]);topics.get(topic).push(v)}
  for(const [source,links] of topics){
   const group=node('details',undefined,'progress-video-topic');group.dataset.videoDisclosure=JSON.stringify([chapter.id,type,source]);group.open=expanded.has(group.dataset.videoDisclosure);const title=getResourceMeta(source).title||links[0].topic,summary=node('summary');summary.append(youtubeIcon(),node('strong',title),bindVideoProgress(node('small'),links),videoChevron());group.append(summary);
   const list=node('div',undefined,'progress-video-links');const used=new Set();
   for(const v of links){if(used.has(v.id)||! /^[A-Za-z0-9_-]{11}$/.test(v.id))continue;used.add(v.id);list.append(studyVideoItem(v,chapter.id))}
   group.append(list);body.append(group);
  }
  if(!selected.length)body.append(node('p','No videos added yet.','muted completion-empty'));
 }
 section.open=expanded.has(section.dataset.videoDisclosure);if(section.open)populate();section.ontoggle=()=>{if(section.open)populate()};return section;
}
async function showProgress(){
 $('home').hidden=true;$('reader').hidden=true;$('metrics').hidden=true;$('progress-page').hidden=false;document.title='My progress | Nursing Study Hub';
 const [data,catalog]=await Promise.all([getMetrics(),getCatalog()]);if(!data){$('progress-status').textContent='Study inventory unavailable. Your saved progress is unchanged.';return}
 const records=completionRecords(data);progressCatalog=records;
 const chapter=$('progress-chapter'),kind=$('progress-kind'),query=$('progress-search'),filter=$('progress-filter'),list=$('progress-list'),summary=$('progress-summary'),message=$('progress-status');
 for(const c of data.chapters){const o=node('option',c.name);o.value=c.id;chapter.append(o)}for(const [key,label] of Object.entries(progressTypes)){const o=node('option',label);o.value=key;kind.append(o)}const videoOption=node('option','YouTube videos');videoOption.value='videos';kind.append(videoOption)
 const requested=params.get('chapter');if(data.chapters.some(c=>c.id===requested))chapter.value=requested;if(params.get('kind')==='videos')kind.value='videos';
 const opened=new Set(),openedGroups=new Set(),openedVideos=new Set();
 const writtenOptions=[...filter.options].map(o=>[o.value,o.textContent]);let writtenFilter='',videoFilter=normalizeVideoStatus(params.get('videoStatus'));
 function syncVideoFilter(){
  const video=kind.value==='videos',mode=video?'video':'written';if(filter.dataset.mode===mode)return;
  if(filter.dataset.mode==='video')videoFilter=normalizeVideoStatus(filter.value);else if(filter.dataset.mode==='written')writtenFilter=filter.value;
  filter.replaceChildren();for(const [value,label] of video?[['','All videos'],['pending','Pending videos'],['done','Completed videos']]:writtenOptions){const option=node('option',label);option.value=value;filter.append(option)}
  filter.value=video?videoFilter:writtenFilter;filter.dataset.mode=mode;
 }
 syncVideoFilter();
 function scope(){return records.filter(r=>!chapter.value||r.chapter===chapter.value)}
 function summaryBox(label,s,a){
  const box=node('div',undefined,'completion-stat');box.append(node('span',label+' · '+a.label),node('strong',s.total?a.percent+'%':'—'),completionMeter(a.percent,label+' completion'),node('small',s.done+' / '+s.total+(label==='Theory topics'?' topics done':' resources done')));if(s.slots)box.append(node('small',s.covered+' / '+s.slots+' questions covered · '+s.questionPercent+'%'));return box
 }
 function draw(reset=false){
  const focusPath=document.activeElement?.dataset.progressPath,focusVideo=document.activeElement?.dataset.videoDone;
  opened.clear();openedGroups.clear();openedVideos.clear();if(!reset){for(const el of list.querySelectorAll('[data-video-disclosure][open]'))openedVideos.add(el.dataset.videoDisclosure);for(const card of list.querySelectorAll('.completion-chapter[open]'))opened.add(card.dataset.chapter);for(const group of list.querySelectorAll('.completion-category[open]'))openedGroups.add(group.dataset.group)}
const marks=loadCompletion(),routine=loadRoutine(),scoped=scope(),s=completionSummary(scoped,marks,routine);
  summary.replaceChildren(summaryBox('Overall completion',s,aggregateProgress(scoped,marks,routine)));const inv=node('section',undefined,'completion-stat progress-inventory');
  inv.setAttribute('aria-label','Question bank overview');
  const inventoryChapters=data.chapters.filter(c=>!chapter.value||c.id===chapter.value);
  const categories=[['mcq','Topic MCQs'],['mock','Mock questions'],['pyq','PYQs / reported practice'],['imported','External MCQs'],['embedded','Embedded MCQs']].map(([key,label])=>({key,label,count:inventoryChapters.reduce((n,c)=>n+Number(c.totals[key]||0),0)}));
  const total=categories.reduce((n,c)=>n+c.count,0);
  const heading=node('div',undefined,'inventory-heading');
  heading.append(node('span','Available questions'),node('strong',total.toLocaleString('en-IN')));
  const distribution=node('div',undefined,'inventory-donut');
  distribution.setAttribute('role','img');distribution.setAttribute('aria-label',total?categories.map(c=>c.label+': '+c.count.toLocaleString('en-IN')).join('; '):'No available questions');
  const colors={mcq:'violet',mock:'teal',pyq:'amber',imported:'rose',embedded:'slate'};let offset=0;const stops=[];
  for(const {key,count} of categories){if(!count||!total)continue;const start=offset;offset+=count/total*100;stops.push('var(--edge-'+colors[key]+') '+start+'% '+Math.min(100,offset)+'%')}
  if(stops.length)distribution.style.backgroundImage='conic-gradient('+stops.join(',')+')';
  distribution.dataset.empty=String(!total);
  const center=node('div',undefined,'inventory-donut-center');center.append(node('strong',total.toLocaleString('en-IN')),node('small','questions'));distribution.append(center);
  const inventoryBody=node('div',undefined,'inventory-body');
  const tiles=node('div',undefined,'inventory-tiles');
  for(const {key,label,count} of categories){
   const tile=node('div',undefined,'inventory-tile');tile.dataset.kind=key;
   const caption=node('span',label,'inventory-tile-label');
   tile.append(node('span',count.toLocaleString('en-IN'),'inventory-tile-count'),caption);tiles.append(tile);
  }
  inventoryBody.append(distribution,tiles);inv.append(heading,inventoryBody);summary.append(inv);const videos=inventoryChapters.flatMap(c=>data.videoCatalog?.[c.id]||[]),videoSummary=node('section',undefined,'completion-stat progress-video-summary');const videoHead=node('div',undefined,'video-library-head'),videoTitle=node('div',undefined,'video-library-title'),videoTotal=node('div',undefined,'video-library-total');videoTitle.append(youtubeIcon(),node('h3','YouTube video library'));videoTotal.append(node('strong',new Set(videos.map(v=>v.id)).size.toLocaleString('en-IN')),node('span','linked videos'));videoHead.append(videoTitle,videoTotal);const videoGrid=node('div',undefined,'video-library-grid');for(const type of Object.keys(videoSectionNames)){const tile=node('div',undefined,'video-library-tile');tile.dataset.kind=type;tile.append(node('strong',new Set(videos.filter(v=>v.kind===type).map(v=>v.id)).size.toLocaleString('en-IN')),node('span',videoSectionNames[type]));tile.append(bindVideoProgress(node('small',undefined,'muted'),videos,type));videoGrid.append(tile)}videoGrid.title='Videos may appear in more than one category';const videoMeter=completionMeter(0,'Video completion');const videoStatus=bindVideoProgress(node('small',undefined,'video-overall-status'),videos,undefined,videoMeter);videoStatus.setAttribute('aria-live','polite');videoSummary.append(videoHead,videoStatus,videoMeter,videoGrid,pendingVideoLink(chapter.value));summary.append(videoSummary);

  const search=query.value.trim().toLowerCase(),selected=kind.value,show=filter.value;
  list.replaceChildren();let visible=0;const visibleVideoIds=new Set(),videoDone=loadVideoDone();
  for(const c of data.chapters.filter(c=>!chapter.value||c.id===chapter.value)){
   const all=records.filter(r=>r.chapter===c.id),matches=all.filter(r=>{const x=completionState(r,marks,routine);return (!selected||r.kind===selected||selected==='mcq'&&r.kind==='embedded'&&data.resources?.[r.path]?.type==='Mixed theory and MCQ practice')&&(!search||(r.title+' '+r.path+' '+c.name).toLowerCase().includes(search))&&(!show||(show==='pending'?!x.done:progressTagInfo(x)[1]===(show==='not-started'?'neutral':show)))});
   const chapterVideos=data.videoCatalog?.[c.id]||[],videoOnly=selected==='videos',shownVideos=videoOnly?filterStudyVideos(chapterVideos,videoDone,show,search,c.name):chapterVideos,videoMatch=(videoOnly||!show)&&shownVideos.some(v=>(!selected||videoOnly||v.kind===studyFolderKind(selected))&&(!search||(v.title+' '+v.topic+' '+v.source+' '+c.name).toLowerCase().includes(search)));
   if(videoOnly){if(!shownVideos.length&&(search||show))continue;for(const v of shownVideos)visibleVideoIds.add(v.id)}else{if(!matches.length&&!videoMatch)continue;visible+=matches.length}
   const card=node('details',undefined,'completion-chapter');card.dataset.chapter=c.id;
   const head=node('summary'),cs=completionSummary(all,marks,routine),label=node('div');const ca=aggregateProgress(all,marks,routine);label.append(node('strong',c.name),node('small',countPhrase(['mcq','mock','pyq','imported','embedded'].reduce((n,k)=>n+Number(c.totals[k]||0),0),'available question')+' · '+countPhrase(Number(c.totals.mcq||0),'topic MCQ'),'progress-inventory-label'),node('small',ca.label+' · '+cs.done+' / '+cs.total+' resources done'));if(chapterVideos.length)label.append(bindVideoProgress(node('small',undefined,'muted'),chapterVideos));const chapterPriority=chapterPriorityTag(c.id);if(chapterPriority)label.append(chapterPriority);head.append(label,node('strong',ca.percent+'%','chapter-completion-percent'));card.append(head,completionMeter(ca.percent,c.name+' completion'));
   const actions=node('div',undefined,'completion-chapter-actions'),link=node('a','Open chapter');link.href=route('Chapters/'+c.id+'/README.md');const reset=node('button','Reset chapter progress','completion-reset');reset.type='button';reset.onclick=()=>{if(!resetCompletionScope(all,c.name))return};const shortcuts=node('div',undefined,'progress-chapter-shortcuts');for(const folder of primaryStudyFolders){const section=availableSections(catalog,c.id).find(([,path])=>path===folder);if(!section)continue;shortcuts.append(chapterStudyLink(c.id,c.name,section[0],folder))}actions.append(link,reset);card.append(actions);if(shortcuts.children.length)card.append(shortcuts);
   const categories=node('div',undefined,'completion-categories');card.append(categories);
   function populate(){
    if(categories.children.length)return;
    for(const type of ['theory','mcq','mock','pyq','other']){
     const rows=matches.filter(r=>studyFolderKind(r.kind)===type),allType=all.filter(r=>studyFolderKind(r.kind)===type);
     const hasVideo=Object.hasOwn(videoSectionNames,type)&&(videoOnly?(!show&&!search||shownVideos.some(v=>v.kind===type)):!show&&(!selected||studyFolderKind(selected)===type)&&(!search||chapterVideos.some(v=>v.kind===type&&(v.title+' '+v.topic+' '+v.source+' '+c.name).toLowerCase().includes(search))||rows.length>0));
     if(!rows.length&&!hasVideo&&(selected||search||show||!['theory','mcq','mock','pyq'].includes(type)))continue;
     if(videoOnly&&!hasVideo)continue;
     const group=node('details',undefined,'completion-category');group.dataset.kind=type;group.dataset.group=c.id+':'+type;
     const counts=completionSummary(allType,marks,routine),groupHead=node('summary'),copy=node('div',undefined,'completion-category-copy');
     const name=studyFolderLabel(type);
     const ga=aggregateProgress(allType,marks,routine),videoCount=uniqueVideoCount(chapterVideos,type),written=type==='theory'?allType.length:c.records.filter(r=>studyFolderKind(r.category)===type).reduce((n,r)=>n+Number(r.slots||0),0);
     const title=node('div',undefined,'section-count-title');title.append(node('strong',type==='pyq'?'PYQ practice':name),studyTag(({theory:'Theory',mcq:'MCQ',pyq:'PYQ',mock:'Mock',other:'Other'})[type],type==='other'?'neutral':type));
     const inventory=node('small',undefined,'progress-inventory-label section-count-inventory');inventory.title=sectionResourceText(type,written,videoCount);
     if(written||!videoCount)inventory.append(node('span',type==='theory'?theoryCountText(written):countPhrase(written,'available question'),'section-written-count'));
     if(videoCount){const videoLabel=node('span',undefined,'section-video-count');videoLabel.title=videoCountText(videoCount,type);videoLabel.setAttribute('aria-label',videoLabel.title);videoLabel.append(youtubeIcon(),node('span',countPhrase(videoCount,'video')));inventory.append(videoLabel)}
     copy.append(title,inventory);
     const status=node('div',undefined,'section-count-status');
     if(counts.total)status.append(node('small',ga.label+' · '+counts.done+' / '+counts.total+' done'+(!videoOnly&&rows.length!==allType.length?' · '+rows.length+' shown':'')));
     if(videoCount){const videoStatus=node('small',undefined,'section-video-status');const refresh=()=>{const done=loadVideoDone(),ids=new Set(chapterVideos.filter(v=>v.kind===type&&validVideoId(v.id)).map(v=>v.id));videoStatus.textContent=[...ids].filter(id=>done.has(id)).length+' / '+ids.size+' videos done'};refresh();videoStatus.dataset.videoSection=type;videoStatus.dataset.videoChapter=c.id;status.append(videoStatus);}
     if(status.childElementCount)copy.append(status);
     groupHead.append(copy,node('span',counts.total?ga.percent+'%':'—','completion-category-percent'));group.append(groupHead);
     const body=node('div',undefined,'completion-resources');group.append(body);
     function populateRows(){if(body.children.length)return;if(hasVideo)body.append(youtubeVideoFolder(c,type,shownVideos,[...allType,...all.filter(r=>r.kind==='theory')].filter(r=>!search||(r.title+' '+r.path+' '+c.name).toLowerCase().includes(search)),search,openedVideos));if(videoOnly)return;if(rows.length&&hasVideo)body.append(node('div',type==='mcq'?'Practice questions':type==='pyq'?'Previous-year question banks':'Study topics','video-resource-divider'));if(!rows.length){if(!hasVideo)body.append(node('p','No published resources in this section yet.','muted completion-empty'));return}for(const r of rows){
    const x=completionState(r,loadCompletion(),loadRoutine()),tile=node('article',undefined,'completion-resource'),a=node('a',undefined,'completion-resource-link');a.href=route(r.path);tile.dataset.resourceKind=studyFolderKind(r.kind);
    const meta=node('div',undefined,'completion-resource-meta');meta.append(resourceTypeTag(r.path));const priority=resourcePriorityTag(r.path);if(priority)meta.append(priority);const [state,kind]=progressTagInfo(x);const tag=studyTag(state,kind);tag.dataset.role='status';meta.append(tag);a.append(meta);const titleRow=node('div',undefined,'completion-resource-title');titleRow.append(node('strong',r.title));if(r.slots)titleRow.append(node('small',countPhrase(r.slots,'available question'),'progress-inventory-label'));a.append(titleRow);tile.append(a);
    if(r.slots){const line=node('div',undefined,'completion-question-label');line.append(node('span',x.checked+' / '+r.slots+' checked'+(x.automatic?' · Auto-completed':'')),node('strong',resourceProgressPercent(x)+'% covered'));tile.append(line,completionMeter(resourceProgressPercent(x),r.title+' question coverage'));if(x.changed)tile.append(node('small','Updated questions — review again','muted'));if(r.scoreable<r.slots)tile.append(node('small',r.scoreable+' questions can be answered here; read the others in the original notes','muted'))}
    if(r.kind==='theory'&&!r.slots)tile.append(node('p',x.done?'1 / 1 topic done':'0 / 1 topic done','theory-topic-status'),completionMeter(x.done?100:0,r.title+' progress'));tile.append(completionControl(r));tile.classList.toggle('is-completed',x.done);body.append(tile)
     }}
     group.open=openedGroups.has(group.dataset.group);
     if(group.open)populateRows();
     group.ontoggle=()=>{if(group.open)populateRows()};
     categories.append(group);
    }
   }
   card.open=opened.has(c.id);if(card.open)populate();card.ontoggle=()=>{if(card.open){opened.add(c.id);populate()}else opened.delete(c.id)};list.append(card);
  }
  if(!list.children.length)list.append(node('p',selected==='videos'?'No matching videos.':'No matching study resources.','empty-state'));
  message.textContent=selected==='videos'?visibleVideoIds.size+' linked videos':visible+' study resources';$('clear-progress').hidden=!chapter.value&&!selected&&!show&&!search;if(focusPath)[...list.querySelectorAll('input[data-progress-path]')].find(x=>x.dataset.progressPath===focusPath)?.focus({preventScroll:true});if(focusVideo){const next=[...list.querySelectorAll('button[data-video-done]')].find(x=>x.dataset.videoDone===focusVideo&&x.getClientRects().length);(next||message).focus({preventScroll:true})}
 }
 function syncProgressUrl(){
  const u=new URL(location.href);if(chapter.value)u.searchParams.set('chapter',chapter.value);else u.searchParams.delete('chapter');
  if(kind.value==='videos'){u.searchParams.set('kind','videos');u.searchParams.set('videoStatus',normalizeVideoStatus(filter.value)||'all')}
  else{if(u.searchParams.get('kind')==='videos')u.searchParams.delete('kind');u.searchParams.delete('videoStatus')}
  history.replaceState(history.state,'',u.href)
 }
 chapter.onchange=()=>{syncProgressUrl();draw(true)};
 kind.onchange=()=>{syncVideoFilter();syncProgressUrl();draw(true)};query.oninput=()=>draw(true);filter.onchange=()=>{syncProgressUrl();draw(true)};$('clear-progress').onclick=()=>{chapter.value='';kind.value='';syncVideoFilter();writtenFilter='';videoFilter='';filter.value='';query.value='';chapter.onchange();query.focus()};
 const resetAll=$('reset-progress'),resetScope=$('reset-progress-scope');function syncResetScope(){resetAll.textContent=chapter.value?'Reset chapter progress':'Reset all progress';resetScope.textContent=chapter.value?'Selected: '+chapter.options[chapter.selectedIndex].textContent:'All chapters selected.'}syncResetScope();chapter.addEventListener('change',syncResetScope);resetAll.onclick=()=>resetCompletionScope(scope(),chapter.value?'this chapter':'all tracked chapters');
 message.tabIndex=-1;document.addEventListener('video-progress-change',()=>{if(kind.value==='videos'&&filter.value)draw()});document.addEventListener('study-progress-change',()=>draw());draw(true);
}
if(typeof module!=='undefined')module.exports={normalizeVideoStatus,pendingVideoHref,filterStudyVideos,videoCompletionMetrics,resourceInScope,scopedInventoryRecords,uniqueVideoCount,scopedVideoCounts,videoCountText,sectionResourceText,parseVideoRecent,parseVideoDone,validVideoId,videoProvider,chapterStudyPriority,priorityNames,completionRecords,completionState,completionSummary,clearScope,countSlots,mockSummary,mockCountText,inventoryLabelParts,progressTagInfo,resourceProgressPercent,aggregateProgress,theoryRecords,theoryCountText};
