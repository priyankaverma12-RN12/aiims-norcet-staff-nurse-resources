'use strict';
const metricLabels={mcq:'Topic MCQs',mock:'Mock questions',pyq:'PYQ / reported practice',imported:'Imported practice',embedded:'Embedded questions'};
let metricsPromise,resourceCatalog={};
function getResourceMeta(p,heading='',slots=null){return heading?resourceMeta(p,heading,slots??resourceCatalog[p]?.slots??null):(resourceCatalog[p]||resourceMeta(p,'',slots))}
function knownTitle(p){return getResourceMeta(p).title}
function linkTitle(target,href,original){try{const hash=new URL(href).hash;if(hash){const label=cleanTitle(original),section=resourceCatalog[target]?.anchors?.[decodeURIComponent(hash.slice(1))];return /^(?:open|read|view|click|go to)(?:\s|$)|^(?:theory|MCQs?|notes|revision|details|source|here)$/i.test(label)?cleanTitle(section)||knownTitle(target):label||knownTitle(target)}}catch{}return knownTitle(target)}
function getMetrics(){if(!metricsPromise)metricsPromise=fetch('./study-metrics.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Inventory is unavailable');return r.json()}).then(data=>{resourceCatalog=data.resources||{};studyInventory=data;if(typeof refreshPendingVideoLinks==='function')refreshPendingVideoLinks();return data}).catch(()=>null);return metricsPromise}
function displayTitle(s){return String(s||'').replace(/[*_\x60]/g,'').trim()}
function studyLink(label,p){const a=node('a',label);a.href=route(p);return a}
function metricCard(label,value){const c=node('div',undefined,'metric-tile');c.append(node('span',label),node('strong',Number(value||0).toLocaleString('en-IN')));return c}
function mountStudyHistory(){
 const host=$('metrics-personal');if(!host)return;
 const title=node('div',undefined,'history-heading'),copy=node('div');copy.append(node('h2','Questions solved'));
 const yearLabel=node('label','History range'),year=node('select');year.id='study-history-year';yearLabel.htmlFor=year.id;yearLabel.append(year);title.append(copy);
 const periods=node('div',undefined,'history-periods'),annual=node('section',undefined,'history-year-summary'),history=node('div',undefined,'history-months');history.id='study-month-history';history.setAttribute('aria-label','Monthly study history');const legend=node('p','Solved = distinct answered questions per bank per day; total seen = solved + recorded unanswered in submitted tests. Correct and incorrect percentages use graded answers only. Unanswered percentage uses total seen. Accuracy = correct / graded answers. Marked done is separate self-reported study, never a score. Older answers without recorded results are shown as unknown.','muted history-note');
 const limits=node('p','Only saved browser history is shown. Older daily records removed by previous versions cannot be recovered. The default history covers this month and the previous 11 months. Select a calendar year to view older records. Future months in a selected year are shown as a dash.','muted history-note');
 const monthDetails=node('details',undefined,'history-disclosure');monthDetails.append(node('summary','Monthly history'),yearLabel,history);const info=node('details',undefined,'history-disclosure');info.append(node('summary','About activity counts'),legend,limits);annual.setAttribute('aria-label','Last 12 months study totals');host.replaceChildren(title,periods,annual,monthDetails,info);
 let selected='rolling';
 const fmt=n=>Number(n||0).toLocaleString('en-IN');
 function outcomeGrid(v,future=false,showSolved=false){
  const grid=node('div',undefined,'history-outcome-grid'),solved=v?.answered||0,skips=v?.unanswered||0,graded=v?.graded||0,unknown=v?.unknown||0,total=solved+skips;
  const values=[['total','Total seen',total,null],...(showSolved?[['solved','Solved',solved,null]]:[]),['correct','Correct',v?.correct||0,graded],['incorrect','Incorrect',v?.incorrect||0,graded],['unanswered','Unanswered',skips,total],['accuracy','Accuracy',v?.correct||0,graded]];
  for(const [kind,label,n,denom] of values){const cell=node('div',undefined,'history-outcome');cell.dataset.kind=kind;let value=future?'—':kind==='accuracy'?outcomePercent(n,denom):(['correct','incorrect'].includes(kind)&&unknown&&!graded?'—':fmt(n));cell.append(node('small',label,'history-outcome-label'),node('b',value,'history-outcome-value'));if(denom!==null&&kind!=='accuracy')cell.append(node('small',future?'—':outcomePercent(n,denom),'history-outcome-percent'));grid.append(cell)}
  return grid;
 }
 function render(){
  const data=calendarStudyStats(loadRoutine(),currentStudyMarks()),now=data.today.slice(0,4);
  const years=[...new Set([String(Number(now)+1),now,String(Number(now)-1),String(Number(now)-2),String(Number(now)-3),...Object.keys(data.months).map(m=>m.slice(0,4))])].sort().reverse();
  const choices=['rolling',...years];if(!choices.includes(selected))selected='rolling';
  if([...year.options].map(o=>o.value).join()!==choices.join()){year.replaceChildren();for(const y of choices){const o=node('option',y==='rolling'?'Last 12 months':y);o.value=y;year.append(o)}}
  year.value=selected;
  periods.replaceChildren();
  for(const [key,label,value,range] of [['today','Today',data.daily,data.today],['week','This week',data.weekly,data.monday+' to '+data.today],['month','This month',data.monthly,data.today.slice(0,7)]]){
   const card=node('div',undefined,'history-period');card.dataset.period=key;
   card.append(node('span',label),node('strong',fmt(value.answered),'history-solved'),node('small','MCQs solved','history-unit'));if(value.extra)card.append(node('small','+'+fmt(value.extra)+' marked done','history-marked'));card.append(outcomeGrid(value));if(value.unknown)card.append(node('small',fmt(value.unknown)+' ungraded answers','history-unknown'));card.title=range;periods.append(card);
  }
  const lastYear=rollingYearStudyStats(data),value=lastYear.total,monthName=key=>new Date(key+'-01T12:00:00').toLocaleDateString('en-IN',{month:'short',year:'numeric'});
  annual.replaceChildren(node('h3','Last 12 months'),node('p',monthName(lastYear.keys[11])+' – '+monthName(lastYear.keys[0])+' (to date)','history-year-range'),node('strong',fmt(value.answered)+' MCQs solved','history-year-solved'),node('small',fmt(value.activeDays)+' active days · '+fmt(value.total)+' studied'+(value.extra?' · '+fmt(value.extra)+' marked done':''),'history-month-detail'),outcomeGrid(value,false,true));
  if(value.unknown)annual.append(node('small',fmt(value.unknown)+' solved with no recorded result','history-unknown'));
  history.replaceChildren();
  const keys=selected==='rolling'?lastYear.keys:Array.from({length:12},(_,i)=>selected+'-'+String(12-i).padStart(2,'0'));
  const max=Math.max(1,...keys.map(key=>data.months[key]?.answered||0));
  for(const key of keys){
   const stats=data.months[key],future=key>data.today.slice(0,7),row=node('div',undefined,'history-month');row.dataset.month=key;
   const name=monthName(key);
   const label=node('span',name,'history-month-name'),bar=node('div',undefined,'history-month-bar'),fill=node('span');bar.setAttribute('aria-hidden','true');fill.style.width=((stats?.answered||0)*100/max)+'%';bar.append(fill);
   const value=node('strong',future?'—':fmt(stats?.answered||0),'history-month-solved');
   const detail=node('small',future?'Upcoming':stats?fmt(stats.activeDays)+(stats.activeDays===1?' active day · ':' active days · ')+fmt(stats.total)+' studied'+(stats.extra?' · '+fmt(stats.extra)+' marked done':''):'No saved activity','history-month-detail');
   if(key===data.today.slice(0,7))row.dataset.current='true';
   row.append(label,bar,value,detail,outcomeGrid(stats,future,true));if(!future&&stats?.unknown)row.append(node('small',fmt(stats.unknown)+' solved with no recorded result','history-unknown'));history.append(row);
  }
 }
 year.onchange=()=>{selected=year.value;render()};
 liveProgressRefresh(render,host);
 window.addEventListener('storage',e=>{if(e.key===routineKey||e.key===completionKey||e.key===null)render()});
 window.addEventListener('focus',render);
}
// Separate chapter breakdown: individual chapters deduplicate IDs; global totals remain distinct.
function chapterVideoDashboard(){
 const panel=node('details',undefined,'study-panel');panel.id='metrics-video-chapters';
 const head=node('summary');head.append(node('span','Chapter video progress'));
 const body=node('div',undefined,'study-panel-body'),rows=node('div',undefined,'chapter-video-rows');
 body.append(node('p','Videos may belong to more than one chapter. The overall video total counts each video once.','chapter-video-note'),rows);panel.append(head,body);
 return {panel,draw(chapters,catalog){
  rows.replaceChildren();
  for(const chapter of chapters){
   const videos=catalog?.[chapter.id]||[],total=videoCompletionMetrics(videos,new Set()).total,row=node('div',undefined,'chapter-video-row');row.dataset.chapter=chapter.id;
   const title=node('strong',chapter.name),stats=node('div',undefined,'chapter-video-stats');row.append(title,stats);
   if(total){const meter=completionMeter(0,chapter.name+' video completion');stats.append(bindVideoProgress(node('small',undefined,'chapter-video-status'),videos,undefined,meter),meter);const link=pendingVideoLink(chapter.id);link.setAttribute('aria-label','Pending videos: '+chapter.name);row.append(link)}
   else stats.append(node('small','No videos added yet.'));
   rows.append(row)
  }
 }};
}
async function showMetrics(){
 $('home').hidden=true;$('reader').hidden=true;$('metrics').hidden=false;document.title='Study metrics | Nursing Study Hub';mountStudyHistory();
 const data=await getMetrics();if(!data){$('metrics-status').textContent='Question counts could not load. Your study progress is safe.';const retry=node('button','Try again');retry.type='button';retry.onclick=()=>location.reload();$('metrics-status').after(retry);return}
 progressCatalog=completionRecords(data);const requested=params.get('chapter'),select=$('metrics-chapter'),grid=$('metrics-totals');
 for(const c of data.chapters){const o=node('option',c.name);o.value=c.id;select.append(o)}if(data.chapters.some(c=>c.id===requested))select.value=requested;
 const videoDashboard=chapterVideoDashboard();$('metrics-summary-panel').after(videoDashboard.panel);
 $('metrics-status').textContent='Counts updated '+new Date(data.generatedAt).toLocaleDateString('en-IN',{dateStyle:'medium'});$('metrics-status').title='Source commit '+data.sourceCommit;
 const goal=data.missionGoal;
 if(goal&&Number.isSafeInteger(goal.targetQuestions)&&goal.targetQuestions>0&&Number.isSafeInteger(goal.distinctStems)&&goal.distinctStems>=0&&Number.isSafeInteger(goal.remainingQuestions)&&goal.remainingQuestions>=0&&Number.isSafeInteger(goal.activeSlots)&&Number.isFinite(goal.completionPercent)){
  const fmt=n=>n.toLocaleString('en-IN'),summary=node('section',undefined,'mission-goal'),heading=node('h2','National question mission'),meter=node('progress');summary.id='mission-goal';summary.setAttribute('aria-label','National publication progress');meter.max=goal.targetQuestions;meter.value=Math.min(goal.distinctStems,goal.targetQuestions);meter.setAttribute('aria-label','Distinct published question stems toward mission');
  summary.append(heading,node('p',fmt(goal.distinctStems)+' / '+fmt(goal.targetQuestions)+' distinct scoreable stems · '+fmt(goal.completionPercent)+'% · '+fmt(goal.remainingQuestions)+' remaining'),meter,node('small',fmt(goal.activeSlots)+' active question slots. This normalized-stem count excludes drafts and superseded banks but is not proof of semantic uniqueness or clinical validation. Not your personal study progress.','muted'));$('metrics-status').after(summary);
 }
 function draw(){
  const chapters=select.value?data.chapters.filter(c=>c.id===select.value):data.chapters;grid.replaceChildren();videoDashboard.draw(chapters,data.videoCatalog);
  const theory=chapters.flatMap(c=>theoryRecords(data,'Chapters/'+c.id+'/README.md')),theoryTile=metricCard('Theory topics',theory.length);theoryTile.dataset.category='theory';const theoryDone=node('small',undefined,'theory-metric-completed');theoryTile.append(theoryDone);grid.append(theoryTile);liveProgressRefresh(()=>{const ids=new Set(theory.map(r=>r.path)),s=completionSummary(progressCatalog.filter(r=>r.kind==='theory'&&ids.has(r.path)),loadCompletion(),loadRoutine());theoryDone.textContent=s.done+' completed · '+scopeProgressText(progressCatalog.filter(r=>r.kind==='theory'&&ids.has(r.path)))},theoryTile);
  const videos=chapters.flatMap(c=>data.videoCatalog?.[c.id]||[]),videoTile=metricCard('YouTube videos',videoCompletionMetrics(videos,loadVideoDone()).total),videoMeter=completionMeter(0,'Video completion');videoTile.dataset.category='videos';videoTile.append(bindVideoProgress(node('small',undefined,'video-overall-status'),videos,undefined,videoMeter),videoMeter);const videoLink=node('a','My videos →');videoLink.href='./?progress=1&kind=videos'+(select.value?'&chapter='+encodeURIComponent(select.value):'');videoTile.append(videoLink,pendingVideoLink(select.value));grid.append(videoTile);
  const totals={};for(const key of Object.keys(metricLabels)){totals[key]=chapters.reduce((sum,c)=>sum+(c.totals[key]||0),0);const mock=key==='mock'?mockSummary(data,chapters.flatMap(c=>c.records)):null;const tile=metricCard(mock?'Mock tests':metricLabels[key],mock?mock.tests:totals[key]);tile.dataset.category=key;if(mock){tile.append(node('small',countPhrase(mock.questions,'question'),'mock-question-total'));if(mock.otherQuestions)tile.append(node('small',countPhrase(mock.otherQuestions,'other mock question')))}if(['mcq','mock','pyq'].includes(key)){const ids=new Set(chapters.map(c=>c.id)),status=node('small',undefined,'metric-study-status');tile.append(bindScopeStatus(status,progressCatalog.filter(r=>ids.has(r.chapter)&&studyFolderKind(r.kind)===key)))}grid.append(tile)}

 }
 select.onchange=()=>{const u=new URL(location.href);if(select.value)u.searchParams.set('chapter',select.value);else u.searchParams.delete('chapter');history.replaceState(history.state,'',u.href);draw()};draw();
}
function isIndexDocument(p){return /\/(?:README|[^/]*[- ]Index|[^/]*-Topic-Coverage-Map|[^/]*-Mock-Test-Plan)\.md$/i.test(p)&&!p.includes('/Mock-Tests/Original-Only-')}
// A chapter overview can aggregate categories; a section index must not.
const indexSectionKinds=Object.freeze({'Concepts':'theory','MCQs':'mcq','Mock-Tests':'mock','Previous-Year-Questions':'pyq','External-Practice-MCQs':'external','Revision':'revision'});
function indexScopeKind(p){return indexSectionKinds[p.split('/')[2]]||null}
function indexLinkKind(target,meta){const folder=target.split('/')[2];return meta.type==='Mixed theory and MCQ practice'?'mcq':meta.type==='Imported practice'?'external':meta.type==='Mock test'||meta.type==='Draft question set'?'mock':indexSectionKinds[folder]||'other'}
function indexKindLabel(kind){return ({external:'External practice',revision:'Revision'}[kind]||studyFolderLabel(kind))}
function compactIndex(content,p,catalog){
 if(!isIndexDocument(p)||!catalog)return;
 // Preserve the existing rendered DOM and named anchors; put long index notes behind a disclosure.
 const title=content.querySelector('h1');if(!title||title.parentElement!==content)return;
 const scope=indexScopeKind(p),overview=/^Chapters\/[^/]+\/README\.md$/.test(p),groups=new Map(),seen=new Set();
 for(const a of content.querySelectorAll('a[href]')){
  let target;try{const u=new URL(a.href);if(u.origin!==location.origin||!u.searchParams.has('doc'))continue;target=u.searchParams.get('doc')}catch{continue}
  if(!safe(target)||target===p||seen.has(a.href)||!a.textContent.trim())continue;
  const label=indexLinkKind(target,getResourceMeta(target));
  if(scope&&label!==scope)continue;
  seen.add(a.href);if(!groups.has(label))groups.set(label,[]);groups.get(label).push({text:linkTitle(target,a.href,a.textContent.trim()),href:a.href,path:target});
 }
 if((scope==='mcq'||!scope&&/^Chapters\/[^/]+\/README\.md$/.test(p))&&studyInventory){
  const prefix='Chapters/'+p.split('/')[1]+'/Concepts/',links=groups.get('mcq')||[];
  for(const [path,meta] of Object.entries(studyInventory.resources||{}))if(path.startsWith(prefix)&&meta.type==='Mixed theory and MCQ practice'&&!links.some(l=>l.path===path))links.push({path,text:meta.title,href:route(path)});
  if(links.length)groups.set('mcq',links);
 }
 if(!groups.size&&!scope&&!overview)return;
 const destinations=node('nav',undefined,'chapter-destination-list primary-chapter-links index-link-list');destinations.setAttribute('aria-label','Study this chapter');
 if(overview){
  const id=p.split('/')[1],preferred=[['Practice MCQs','MCQs/','mcq'],['Learn concepts','Concepts/','theory'],['Take a mock test','Mock-Tests/','mock'],['Previous-year questions','Previous-Year-Questions/','pyq']];
  for(const [label,folder,kind] of preferred){
   const target='Chapters/'+id+'/'+folder;
   if(!Object.hasOwn(catalog.directories||{},target.slice(0,-1)))continue;
   const a=node('a',undefined,'chapter-destination');a.href=route(target);a.dataset.studySection=folder.slice(0,-1);
   a.append(node('strong',label));
   const labels=inventoryLabelParts(target).filter(x=>x.kind===kind||kind==='theory'&&x.kind==='video-theory');
   if(labels.length)a.append(node('small',labels.map(x=>x.text).join(' · ')));
   destinations.append(a);
  }
 }
 const isChapterHub=overview&&destinations.childElementCount>0;
 const extraDestinations=node('nav',undefined,'chapter-topic-shortcuts index-link-list');extraDestinations.setAttribute('aria-label','Other chapter sections');
 if(isChapterHub){const id=p.split('/')[1];for(const [label,folder] of availableSections(catalog,id)){if(folder==='README.md'||primaryStudyFolders.includes(folder))continue;const a=node('a',label);a.href=route('Chapters/'+id+'/'+folder);a.dataset.studySection=folder.split('/')[0];extraDestinations.append(a)}}
 const panel=node('section',undefined,'compact-index');
 if(scope){panel.dataset.scope=scope;const guide=node('p','Showing '+indexKindLabel(scope).toLowerCase()+' resources only. Use the chapter tabs for other study sections. Original notes and cross-references are preserved below.','muted');panel.append(guide)}
 const filter=node('input');filter.type='search';filter.placeholder='Find a topic or study resource…';filter.setAttribute('aria-label','Find a topic in this index');panel.append(filter);mountInlineSearch(filter);const groupList=node('div',undefined,'index-resource-groups');panel.append(groupList);
 function draw(){groupList.replaceChildren();const query=filter.value.trim().toLowerCase();for(const kind of (scope?[scope]:['theory','mcq','mock','pyq','external','revision','other'])){const links=groups.get(kind)||[],label=indexKindLabel(kind),matches=links.filter(l=>!query||(l.text+' '+label).toLowerCase().includes(query));if(!matches.length&&(query||!scope&&(!['theory','mcq','mock','pyq'].includes(kind)||!/^Chapters\/[^/]+\/README\.md$/.test(p))))continue;const section=node('details',undefined,'index-resource-group');section.dataset.kind=kind;const summary=node('summary');summary.append(node('strong',label));if(kind==='theory'){const unique=new Set(matches.map(l=>l.path).filter(path=>getResourceMeta(path).type==='Theory'&&!getResourceMeta(path).draft));summary.append(node('span',theoryCountText(unique.size)+' linked here'))}else summary.append(node('span',countPhrase(matches.length,'study item')));const status=node('small',undefined,'index-study-status'),paths=new Set(matches.map(l=>l.path));summary.querySelector('strong').append(bindScopeStatus(status,(progressCatalog||[]).filter(r=>paths.has(r.path)),' · '));section.append(summary);const list=node('div',undefined,'index-link-list');let destination=list;const pyqFolder='Chapters/'+p.split('/')[1]+'/Previous-Year-Questions';if(kind==='pyq'&&catalog.directories?.[pyqFolder]){const launch=node('a','Practise all chapter previous-year questions →','unified-pyq-index-link');launch.href=route(pyqFolder+'/');list.append(launch);if(matches.length){const sources=node('details',undefined,'unified-pyq-index-sources');destination=node('div',undefined,'unified-pyq-resources-list');sources.append(node('summary','Original source links · '+matches.length),destination);list.append(sources)}}for(const l of matches){const a=node('a',l.text);a.href=l.href;if(destination===list)destination.append(resourceCardWithProgress(a,l.path));else{a.className='unified-pyq-source';destination.append(a)}}if(!matches.length&&destination===list)list.append(node('p','No linked resources yet.','muted'));section.append(list);groupList.append(section)}if(!groupList.children.length)groupList.append(node('p','No matching resources.','muted'))}
 filter.oninput=draw;draw();
 const original=node('details',undefined,'original-index');original.id='original-index';original.append(node('summary',scope?'Original study notes and cross-references':'Full original index and study notes'));const nodes=[...content.childNodes];for(const n of nodes)if(n!==title||isChapterHub)original.append(n);
 if(isChapterHub){
  const topics=node('details',undefined,'chapter-topic-disclosure');topics.append(node('summary','Browse individual topics and resources'));if(extraDestinations.childElementCount)topics.append(extraDestinations);topics.append(panel);content.append(destinations,topics,original);
  // The direct study cards are the chapter overview navigation. Retain the
  // full tab rail only in folders and individual readers, where it aids movement.
  $('reader-sections-panel').hidden=true;
 }else content.append(panel,original);
}
function openAnchor(hash){
 if(!hash)return;
 const content=$('content'),target=studyFragmentTarget(content,hash);if(!target)return;
 for(let n=target.parentElement;n&&n!==content;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
 requestAnimationFrame(()=>scrollStudyFragment(content,hash));
}
function decoratePyq(content,p){
 if(!p.includes('/Previous-Year-Questions/'))return;
 let count=0;
 for(const answer of [...content.querySelectorAll('details')]){
  if(answer.parentElement!==content||!/(answer|explanation|उत्तर|रationale)/i.test(answer.querySelector('summary')?.textContent||''))continue;
  const previous=[];let cursor=answer.previousElementSibling;
  while(cursor&&previous.length<16&&!cursor.matches('details,.pyq-card,h1,h2,h3,h4,h5,h6')){previous.unshift(cursor);cursor=cursor.previousElementSibling}
  const opts=previous.flatMap(n=>n.tagName==='UL'||n.tagName==='OL'?[...n.querySelectorAll(':scope > li')]:[]).map(li=>li.textContent.trim());
  if(!['A','B','C','D'].every(letter=>opts.some(t=>new RegExp('^'+letter+'[.)]','i').test(t))))continue;
  const first=cursor&&/^H[3-6]$/.test(cursor.tagName)?cursor:previous[0];if(!first)continue;
  const card=node('section',undefined,'pyq-card');first.before(card);
  const label=node('div',undefined,'pyq-card-label');label.append(node('span','QUESTION '+String(++count).padStart(2,'0'),'pyq-number'),node('span','Published source record','muted'));card.append(label);
  if(cursor===first){card.append(cursor);const parent=card.previousElementSibling;let heading=parent;while(heading&&!heading.matches('h2,h3'))heading=heading.previousElementSibling;if(heading&&/20\d{2}|19\d{2}|reported|memory-based/i.test(heading.textContent)){const context=node('p',heading.textContent,'pyq-context');label.after(context)}}
  previous.forEach(n=>{if(n.parentElement===content){if(n.tagName==='UL'||n.tagName==='OL'){const options=[...n.children];if(options.length===4&&options.every((x,i)=>new RegExp('^'+'ABCD'[i]+'[.)]','i').test(x.textContent.trim())))n.classList.add('pyq-options')}card.append(n)}});
  const examLinks=[...answer.querySelectorAll('a[href]')].filter(a=>/^https?:/.test(a.href)&&/(retrieved|question report|reported question|official (?:paper|booklet)|exam paper|memory.based|historical source)/i.test(a.textContent));if(examLinks.length){const evidence=node('div',undefined,'pyq-exam-source');evidence.append(node('span','Published exam source: '));const l=node('a',examLinks[0].textContent.trim());l.href=examLinks[0].href;l.target='_blank';l.rel='noopener noreferrer';evidence.append(l);card.append(evidence)}card.append(answer);answer.classList.add('pyq-explanation');answer.open=false;
  const references=[...answer.querySelectorAll('a[href]')].filter(a=>/^https?:/.test(a.href)&&a.origin!==location.origin);if(references.length){const links=node('div',undefined,'pyq-source-links');links.append(node('strong','Sources and videos from this explanation'));const used=new Set();for(const source of references){if(used.has(source.href))continue;used.add(source.href);const l=node('a',source.textContent.trim()||'Open source');l.href=source.href;l.target='_blank';l.rel='noopener noreferrer';try{if(/(^|\.)youtube\.com$|^youtu\.be$/.test(new URL(l.href).hostname))l.classList.add('video-link')}catch{}links.append(l)}answer.append(links)}
 }
 if(count){const note=node('p',count+' question cards · Answers are hidden.','pyq-intro');const h=content.querySelector('h1');if(h)h.after(note);else content.prepend(note)}
}
function mobileOutline(){
 const outline=document.querySelector('.outline-card');if(!outline)return;
 outline.open=false;
 $('outline').addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();if(location.hash!==a.hash)history.pushState(history.state,'',a.hash);openAnchor(a.hash);if(matchMedia('(max-width:600px)').matches)outline.open=false});
 window.addEventListener('hashchange',()=>openAnchor(location.hash));
}
async function enrichDirectory(p,content){
 const data=await getMetrics(),chapter=data?.chapters.find(c=>c.id===p.split('/')[1]);if(!chapter)return;
 const byPath=new Map(chapter.records.map(x=>[x.path,x])),evidence=new Set(chapter.evidencePaths||[]),links=[...content.querySelectorAll('.file-card')],pyq=p.includes('/Previous-Year-Questions/');
 if(!links.length)return;
 const groups=[[],[],[]],list=links[0].closest('.tracked-resource-card')?.parentElement||links[0].parentElement;
 for(const link of links){
  link.querySelector('.file-count')?.remove();link.querySelector('.resource-question-count')?.remove();
  const target=new URL(link.href).searchParams.get('doc'),f=byPath.get(target),card=link.closest('.tracked-resource-card')||link;
  if(f){link.append(node('span',f.slots+' questions','file-count'));groups[0].push(card)}
  else if(pyq&&target?.endsWith('.md')){link.append(node('span',evidence.has(target)?'Exam notes and sources':'Question count unavailable','file-count evidence-file'));groups[evidence.has(target)?1:2].push(card)}
  else {addInventoryCount(link,target);groups[2].push(card)}
 }
 if(pyq){list.replaceChildren();for(const [i,title] of ['Question banks','Research and evidence notes','Other resources'].entries()){if(!groups[i].length)continue;list.append(node('h2',title,'pyq-directory-heading'),...groups[i])}}
}


// Unified PYQ reading and practice: source files remain the canonical record.
// Never re-key a question by its position in this chapter or create a synthetic bank.
function pyqPresentationMeta(record,sourceMeta,explicit){
 const title=cleanTitle(sourceMeta?.title||record.title||''),prefix=String(explicit||''),lines=prefix.split('\n');
 const field=label=>{const line=lines.find(l=>new RegExp('^\\s*(?:[-*]\\s*)?\\**'+label+'\\**\\s*:','i').test(l));return line?cleanTitle(line.replace(new RegExp('^\\s*(?:[-*]\\s*)?\\**'+label+'\\**\\s*:\\s*','i'),'')):''};
 const evidenceLine=lines.find(l=>/^\s*(?:\*\*)?(?:[🟢🔵🟣⚪]|(?:Reported exam|Exam evidence|Historical source|Source exam|Exam:))/i.test(l))||'';
 const declared=field('(?:Reported exam(?: attribution pending)?|Exam|Source exam)')||cleanTitle(evidenceLine);
 // A mixed source may cover many examinations. Do not attribute a particular
 // year or examination to an item unless its own label or single-source title supports it.
 const label=declared||title,examMatchers=[
  ['NORCET',/\bNORCET\b/i],['AIIMS (other)',/\bAIIMS\b/i],['PGIMER',/\bPGIMER\b|\bPGI\b/i],
  ['JIPMER',/\bJIPMER\b/i],['ESIC / UPSC',/\bESIC\b|\bUPSC\b/i],['RRB',/\bRRB\b/i],
  ['DSSSB',/\bDSSSB\b/i],['HPSSC / HPRCA',/\bHPSSC\b|\bHPRCA\b|\bHPSSSB\b|\bHPPSC\b/i],
  ['Kerala PSC',/\bKerala[ -]PSC\b|\bKPSC\b/i],['SCTIMST',/\bSCTIMST\b/i],['GMCH',/\bGMCH\b/i],
  ['SGPGI',/\bSGPGI\b/i],['NVS',/\bNVS\b/i],['HSSC',/\bHSSC\b/i],['RMLIMS',/\bRMLIMS\b/i],
  ['BHU',/\bBHU\b/i],['NIMHANS',/\bNIMHANS\b/i],['OSSSC',/\bOSSSC\b/i],['Other state exam',/\b(?:PSC|SSB|CHO|MPESB)\b/i]
 ];
 let exams=examMatchers.filter(([,re])=>re.test(label)).map(([name])=>name);
 if(exams.includes('NORCET'))exams=exams.filter(x=>x!=='AIIMS (other)');
 if(exams.some(x=>x!=='Other state exam'))exams=exams.filter(x=>x!=='Other state exam');
 const exam=exams.length===1?exams[0]:'Other / mixed';
 const years=[...new Set((declared||title).match(/\b(?:19|20)\d{2}\b/g)||[])],year=years.length===1?years[0]:'Not specified';
 let evidence='Source-linked practice';
 const statusText=prefix+' '+title;
 if(/(?:attribution pending|direct (?:source|question) verification pending|^\s*(?:\*\*)?⚪)/im.test(statusText))evidence='Verification pending';
 else if(/🟢/.test(prefix))evidence='Exact-source label';
 else if(/🟣|\badapt(?:ation|ed)\b|independent practice|recall-linked|source-based/i.test(statusText))evidence='Source-related practice';
 else if(/🔵|reported|memory[- ]based|recall/i.test(statusText))evidence='Reported exam practice';
 const topic=field('Topic')||title;
 return {exam,year,evidence,topic,label};
}
function pyqPromptParts(extra){
 const notes=[],prompt=[];
 for(const line of String(extra||'').split('\n')){
  if(/^\s*(?:[-*]\s+)?(?:\*\*)?(?:Question ID|Difficulty|Priority|Topic|Reported exam|Exam focus|Exam evidence|Historical qualification|Source locator|Source status|Source|Provenance)\b/i.test(line)||/^\s*(?:\*\*)?[🟢🔵🟣⚪]\s/.test(line)||/^\s*\[(?:Question source|Official (?:paper|key)|Source)\]/i.test(line))notes.push(line);
  else prompt.push(line);
 }
 return {notes:notes.join('\n').trim(),prompt:prompt.join('\n').trim()};
}
function unwrapPyqParagraph(host){if(host.childElementCount===1&&host.firstElementChild.tagName==='P'){const paragraph=host.firstElementChild;paragraph.replaceWith(...paragraph.childNodes)}}
function pyqNormalized(value){return cleanTitle(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function pyqRecordVerified(record,bank){
 return bank.items.length===record.scoreable&&bankSignature(bank.items)===record.signature&&Array.isArray(record.questionKeys)&&record.questionKeys.length===bank.items.length&&bank.items.every((q,i)=>practiceKey(q)===record.questionKeys[i]);
}
function pyqSourceItems(record,md){
 const bank=parseBank(md),verified=pyqRecordVerified(record,bank),meta=getResourceMeta(record.path),result=[];
 const sourceKey=record.path;
 if(verified)for(const q of bank.items){
  const display=pyqPresentationMeta(record,meta,q.extra),key=sourceKey+'::'+q.id;
  result.push({key,record,bank:bank.items,q,display,mode:'interactive',search:[display.topic,display.label,q.stem,q.options.join(' '),meta.title].join(' ')});
 }
 // Historical formats have valid published source slots but are not necessarily
 // scoreable by the existing parser. Keep readable cards and never assign a new key.
 // Also fall back safely to read-only if the deployed inventory and source disagree.
 if(!verified||bank.items.length<record.slots){
  const original=node('div');renderQuiz(original,md,record.path);decoratePyq(original,record.path);
  const legacy=[...original.querySelectorAll('.pyq-card')];
  for(const card of legacy){
   const heading=card.querySelector('h2,h3,h4,h5,h6'),answer=card.querySelector('.pyq-explanation');
   const before=[...card.children].filter(n=>n!==answer&&!n.matches('.pyq-card-label,.pyq-source-links,.pyq-options,.pyq-exam-source')&&!n.querySelector('.pyq-options'));
   const context=before.map(n=>n.textContent.trim()).join('\n'),normalized=pyqNormalized(context);
   if(verified&&bank.items.some(q=>{
    const stem=pyqNormalized(q.stem);return stem.length>0&&normalized.includes(stem);
   }))continue;
   const extra=heading?.textContent||context,display=pyqPresentationMeta(record,meta,extra+'\n'+context);
   card.querySelector('.pyq-card-label')?.remove();
   if(answer)answer.open=false;
   const key=sourceKey+'::source-'+result.length;
   result.push({key,record,card,display,mode:'source',search:[display.topic,display.label,context,card.querySelector('.pyq-options')?.textContent||'',meta.title].join(' ')});
  }
  // Unrecognised formatting never disappears: retain the entire original reader
  // behind an inline disclosure and retain all source links.
  const expected=Math.max(0,record.slots-(verified?bank.items.length:0)),readable=result.filter(x=>x.mode==='source').length;
  if(readable<expected||!verified&&record.scoreable>0){
   const holder=node('div');renderQuiz(holder,md,record.path);
   for(const answer of holder.querySelectorAll('details'))answer.open=false;
   result.push({key:sourceKey+'::original',record,display:pyqPresentationMeta(record,meta,''),mode:'original',card:holder,search:meta.title,remaining:Math.max(0,expected-readable)});
  }
 }
 return result;
}
// A bounded queue loads only the active chapter's PYQ sources, not the full site's
// question bank. Rendering is progressive (12 cards at a time) and filters apply
// to the complete loaded index. A failed source remains linked, never scored.
// One active timer for a visible unified collection; never score viewing or bookkeeping.
function createCollectionTiming(root,mode='pyq'){
 const clock=typeof createActiveQuestionClock==='function'?createActiveQuestionClock():null;
 if(!clock)return {refresh(){},enable(){},complete(){}};
 const session=newTimingAttemptId(mode),cards=new Map();let frame=0,disposed=false;
 function eligible(card){return card?.isConnected&&root.contains(card)&&!card.dataset.checked}
 function activate(card){if(disposed||!eligible(card)||document.visibilityState==='hidden'||!document.hasFocus())return;const key=card.dataset.collectionClockKey;if(key&&clock.current()!==key)clock.enter(key);else clock.resume()}
 function refresh(){if(disposed||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!root.isConnected){dispose();return}if(document.visibilityState==='hidden'||!document.hasFocus()){clock.pause();return}let best=null,distance=Infinity;for(const card of cards.keys()){if(!eligible(card))continue;const r=card.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight||r.width===0||r.height===0)continue;const d=Math.abs(Math.max(0,r.top)-innerHeight*.28);if(d<distance){distance=d;best=card}}if(best)activate(best);else clock.leave()})}
 function pause(){clock.pause()}
 function visibility(){if(document.hidden)pause();else refresh()}
 function input(event){const card=event.target.closest?.('[data-collection-clock-key]');if(card)activate(card)}
 function dispose(){if(disposed)return;disposed=true;clock.leave();if(frame)cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',refresh,true);window.removeEventListener('resize',refresh);window.removeEventListener('blur',pause);window.removeEventListener('focus',refresh);window.removeEventListener('pagehide',pause);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',visibility);root.removeEventListener('pointerdown',input,true);root.removeEventListener('focusin',input,true);cards.clear()}
 const observer=new MutationObserver(()=>{if(!root.isConnected)dispose()});observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('scroll',refresh,true);window.addEventListener('resize',refresh);window.addEventListener('blur',pause);window.addEventListener('focus',refresh);window.addEventListener('pagehide',pause);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',visibility);root.addEventListener('pointerdown',input,true);root.addEventListener('focusin',input,true);
 function enable(card,row){const key=String(row.ordinal);card.dataset.collectionClockKey=key;cards.set(card,row)}
 function complete(card,row,selected){const key=card.dataset.collectionClockKey,elapsed=clock.current()===key?clock.leave():clock.elapsed(key);recordQuestionTiming({path:row.record.path,fingerprint:practiceKey(row.q),attemptId:session+':'+key,questionNumber:row.bank.indexOf(row.q)+1,mode,outcome:selected===row.q.key?'correct':'incorrect',completedAt:Date.now(),durationMs:Number.isFinite(elapsed)?elapsed:null});refresh()}
 return {refresh,enable,complete};
}

function renderCollectionQuestion(row,card,meta,collectionTiming,updateSummary){
 const path=row.record.path;
   card.classList.add('pyq-card');
   const q=row.q,parts=pyqPromptParts(q.extra),fieldset=node('fieldset',undefined,'unified-pyq-options'),legend=node('legend',undefined,'unified-pyq-stem');fieldset.style.minWidth='0';
   // renderQuiz uses the same sanitization and resource resolution as the existing reader.
   renderQuiz(legend,q.stem,path);unwrapPyqParagraph(legend);fieldset.append(legend);
   const difficulty=questionDifficulty(q);if(difficulty!=='unknown')meta.append(node('span',difficulty[0].toUpperCase()+difficulty.slice(1),'unified-pyq-difficulty'));
   if(parts.prompt){const prompt=node('div',undefined,'unified-pyq-prompt');renderQuiz(prompt,parts.prompt,path);fieldset.append(prompt)}
   if(parts.notes){const notes=node('details',undefined,'unified-pyq-question-source'),body=node('div');notes.append(node('summary','Question metadata and source links'),body);renderQuiz(body,parts.notes,path);card.append(notes)}
   if(row.display.topic)card.append(node('p',row.display.topic,'unified-pyq-topic muted'));
   const controls=node('div',undefined,'unified-pyq-actions'),check=node('button','Check answer','unified-pyq-check primary-action'),feedback=node('p','','unified-pyq-feedback');check.type='button';feedback.setAttribute('role','status');
   const explanation=node('details',undefined,'unified-pyq-explanation'),explanationBody=node('div');explanation.append(node('summary','Answer and explanation'),explanationBody);explanation.hidden=true;
   let selected='',checked=false;const choices=[];
   for(let i=0;i<q.options.length;i++){
    const letter='ABCD'[i],label=node('label',undefined,'unified-pyq-choice quiz-option'),radio=node('input'),copy=node('span',undefined,'unified-pyq-choice-copy'),inner=node('span');radio.type='radio';radio.name='unified-question-'+row.ordinal;radio.value=letter;copy.append(node('strong',letter+'. '),inner);renderQuiz(inner,q.options[i],path);unwrapPyqParagraph(inner);label.append(radio,copy);fieldset.append(label);choices.push({letter,radio,label});
    radio.addEventListener('change',()=>{selected=radio.value;check.disabled=false});
   }
   const mark=node('button','Bookmark','unified-pyq-bookmark');mark.type='button';
   function updateMark(){const saved=getMarks().some(m=>m.path===path&&m.stem===q.stem);mark.textContent=saved?'Bookmarked':'Bookmark';mark.setAttribute('aria-pressed',String(saved))}
   updateMark();mark.onclick=()=>{const all=getMarks(),exists=all.some(m=>m.path===path&&m.stem===q.stem);const marks=exists?all.filter(m=>!(m.path===path&&m.stem===q.stem)):[...all,{path,stem:q.stem}];try{localStorage.setItem('nursing-marks-v1',JSON.stringify(marks));updateMark();document.dispatchEvent(new CustomEvent('study-bookmarks-change'))}catch{feedback.textContent='Bookmark could not be saved.'}};
   document.addEventListener('study-bookmarks-change',updateMark);
   function reflectSaved(){const prior=loadRoutine().banks[row.record.path]?.questions?.[practiceKey(row.q)];card.dataset.previouslyChecked=String(!!prior);if(prior&&!checked)feedback.textContent=prior.right?'Previously checked correctly.':'Previously checked incorrectly. Practise again.'}
   check.disabled=true;check.onclick=()=>{
    if(!selected||checked)return;
    // Full original bank is crucial: updateRoutine removes fingerprints not in
    // its items argument. Passing only this question would erase prior bank progress.
    const saved=recordRoutine(path,row.bank,{[q.id]:selected},false);
    checked=true;card.dataset.checked='true';card.dataset.outcome=selected===q.key?'correct':'incorrect';collectionTiming.complete(card,row,selected);
    feedback.textContent=(selected===q.key?'Correct!':'Incorrect. Correct answer: '+q.key+'.')+(saved.saved?' Progress saved.':' Progress could not be saved on this browser.');
    check.disabled=true;for(const choice of choices){choice.radio.disabled=true;if(choice.letter===q.key)choice.label.dataset.outcome='correct';else if(choice.letter===selected)choice.label.dataset.outcome='incorrect'}
    renderQuiz(explanationBody,q.explanation,path);explanation.hidden=false;explanation.open=true;updateSummary();
   };
   reflectSaved();controls.append(check,mark);card.dataset.questionKey=practiceKey(q);collectionTiming.enable(card,row);card.append(fieldset,controls,feedback,explanation);
}

async function unifiedPyqDirectory(p,content,files){
 if(!/^Chapters\/[^/]+\/Previous-Year-Questions\/$/.test(p))return false;
 const data=await getMetrics(),chapter=data?.chapters.find(c=>c.id===p.split('/')[1]);
 if(!chapter)return false; // old resource directory is still available on failure
 const records=chapter.records.filter(r=>r.category==='pyq'&&r.path.startsWith(p)&&!successorBankPath(r.path)&&!getResourceMeta(r.path).draft);
 const root=node('section',undefined,'unified-pyq');root.id='unified-pyq';root.setAttribute('aria-label','Previous year question practice');
 const filters=node('div',undefined,'unified-pyq-filters metrics-filters'),summary=node('p','Loading previous-year questions…','unified-pyq-summary');summary.setAttribute('role','status');
 const help=node('p','Check answers here without opening each source file. Read-only questions retain the original explanations and sources.','muted unified-pyq-help');
 const search=node('input');search.type='search';search.placeholder='Find a question or topic…';search.setAttribute('aria-label','Search previous year questions');
 const searchLabel=node('label','Question or topic');searchLabel.append(search);filters.append(searchLabel);
 function selector(label,allLabel){
  const wrap=node('label',label),select=node('select');select.setAttribute('aria-label',label);
  const option=node('option',allLabel);option.value='all';select.append(option);wrap.append(select);filters.append(wrap);return select;
 }
 const exam=selector('Exam','All exams'),year=selector('Year','All years'),evidence=selector('Source status','All source statuses'),practice=selector('Practice status','All questions');
 const list=node('div',undefined,'unified-pyq-list'),more=node('button','Show more questions','unified-pyq-more');more.type='button';more.hidden=true;
 const archive=node('details',undefined,'unified-pyq-resources'),archiveLabel=node('summary','Original question banks and research notes'),archiveBody=node('div',undefined,'unified-pyq-resources-list');archive.append(archiveLabel,archiveBody);
 const byPath=new Map(records.map(r=>[r.path,r])),existing=new Set();
 for(const f of files){
  const target=f.path+(f.type==='dir'?'/':'');if(!safe(target)||existing.has(target)||getResourceMeta(target).draft)continue;existing.add(target);
  const item=node('a',knownTitle(target),'unified-pyq-source');item.href=route(target);
  const r=byPath.get(target);if(r)item.append(node('small',r.slots+' questions · '+r.scoreable+' scoreable'));else item.append(node('small','Notes and sources'));
  archiveBody.append(item);
 }
 // In case a catalogue listing is missing a bank, retain that exact source link.
 for(const r of records)if(!existing.has(r.path)){const a=node('a',knownTitle(r.path),'unified-pyq-source');a.href=route(r.path);a.append(node('small',r.slots+' questions · '+r.scoreable+' scoreable'));archiveBody.append(a)}
 content.append(root);root.append(help,filters,summary,list,more,archive);
 const chunks=new Array(records.length),failures=[];let next=0;
 async function worker(){while(next<records.length){const i=next++,r=records[i];try{chunks[i]=pyqSourceItems(r,await read(r.path))}catch{failures.push(r);chunks[i]=[{key:r.path+'::failure',record:r,mode:'failure',display:pyqPresentationMeta(r,getResourceMeta(r.path),''),search:r.title}]}}}
 await Promise.all(Array.from({length:Math.min(6,records.length)},worker));
 const rows=chunks.flat().filter(Boolean);
 rows.sort((a,b)=>Number(b.display.exam==='NORCET')-Number(a.display.exam==='NORCET')||(Number(b.display.year)||0)-(Number(a.display.year)||0)||a.record.path.localeCompare(b.record.path,undefined,{numeric:true}));
 for(let i=0;i<rows.length;i++)rows[i].ordinal=i+1;
 const interactive=rows.filter(x=>x.mode==='interactive'),sourceOnly=rows.filter(x=>x.mode==='source').length,slots=records.reduce((sum,r)=>sum+r.slots,0),scoreable=records.reduce((sum,r)=>sum+r.scoreable,0);
 const declared=interactive.length===scoreable?'':'; '+(scoreable-interactive.length)+' interactive source slots could not load or verify';
 root.dataset.sourceSlots=String(slots);root.dataset.scoreable=String(scoreable);root.dataset.interactive=String(interactive.length);root.dataset.sourceCards=String(sourceOnly);
 if(failures.length){const retry=node('button','Retry unavailable sources');retry.type='button';retry.onclick=()=>location.reload();root.insertBefore(retry,summary)}
 function addOptions(select,values){for(const value of values){const o=node('option',value);o.value=value;select.append(o)}}
 addOptions(exam,[...new Set(rows.map(r=>r.display.exam))].sort((a,b)=>Number(b==='NORCET')-Number(a==='NORCET')||a.localeCompare(b)));
 addOptions(year,[...new Set(rows.map(r=>r.display.year))].sort((a,b)=>(Number(b)||0)-(Number(a)||0)));
 addOptions(evidence,[...new Set(rows.map(r=>r.display.evidence))].sort());
 for(const [value,label] of [['unanswered','Not yet checked'],['incorrect','Previously incorrect'],['interactive','Interactive only'],['source','Read-only sources']]){const option=node('option',label);option.value=value;practice.append(option)}
 const cards=new Map(),collectionTiming=createCollectionTiming(root);let matching=[],shown=0;
 function known(row,routine){return row.q?routine.banks[row.record.path]?.questions?.[practiceKey(row.q)]:null}
 function updateSummary(){
  const routine=loadRoutine(),checked=interactive.filter(row=>known(row,routine)).length;
  summary.textContent=matching.length+' matching study items · '+slots+' published question slots · '+interactive.length+' interactive · '+sourceOnly+' read-only cards · '+checked+' checked'+declared+(failures.length?' · '+failures.length+' source files unavailable':'');
 }
 function matchingRows(){
  const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean),routine=loadRoutine();
  return rows.filter(row=>(exam.value==='all'||row.display.exam===exam.value)&&(year.value==='all'||row.display.year===year.value)&&(evidence.value==='all'||row.display.evidence===evidence.value)&&terms.every(term=>row.search.toLowerCase().includes(term))&&(practice.value==='all'||practice.value==='interactive'&&row.mode==='interactive'||practice.value==='source'&&row.mode!=='interactive'||practice.value==='unanswered'&&row.mode==='interactive'&&!known(row,routine)||practice.value==='incorrect'&&row.mode==='interactive'&&known(row,routine)?.right===false));
 }
 function cardFor(row){
  if(cards.has(row.key))return cards.get(row.key);
  const path=row.record.path,card=node('article',undefined,'unified-pyq-card');card.dataset.sourcePath=path;card.dataset.mode=row.mode;
  const head=node('div',undefined,'unified-pyq-card-head'),meta=node('div',undefined,'unified-pyq-meta');
  const sourceLink=node('a','Original source','unified-pyq-source-link');sourceLink.href=route(path)+(row.q?'&question='+encodeURIComponent(row.q.stem):'');
  meta.append(node('span',row.mode==='original'?'Additional source content':row.mode==='failure'?'Unavailable source':'Question '+row.ordinal,'unified-pyq-number'),node('span',row.display.exam),node('span',row.display.year==='Not specified'?'Year not stated':row.display.year),node('span',row.display.evidence));head.append(meta,sourceLink);card.append(head);
  if(row.mode==='interactive'){
   renderCollectionQuestion(row,card,meta,collectionTiming,updateSummary);
  }else{
   card.append(node('p',row.mode==='source'?'Read-only source question · not scored':row.mode==='failure'?'This source could not load. Open the original or retry.':'Additional original source content · not scored','unified-pyq-readonly muted'));
   if(row.mode==='source')card.append(row.card);
   else if(row.mode==='original'){const d=node('details',undefined,'unified-pyq-explanation');d.append(node('summary','Read original questions and notes'),row.card);card.append(d)}
  }
  cards.set(row.key,card);return card;
 }
 function appendPage(){
  const end=Math.min(shown+12,matching.length);for(const row of matching.slice(shown,end))list.append(cardFor(row));shown=end;more.hidden=shown>=matching.length;more.textContent='Show '+Math.min(12,matching.length-shown)+' more study items';
  if(!matching.length)list.append(node('p','No questions match these filters. Try another exam, year or topic.','muted'));
  updateSummary();
 }
 function draw(){matching=matchingRows();shown=0;list.replaceChildren();appendPage();collectionTiming.refresh()}
 search.addEventListener('input',draw);for(const select of [exam,year,evidence,practice])select.addEventListener('change',draw);more.onclick=()=>{appendPage();collectionTiming.refresh()};document.addEventListener('study-progress-change',updateSummary);
 draw();return true;
}

// Use the generated search index for discovery only. The canonical original
// bank must still verify against inventory before displaying interactive choices.
async function unifiedMcqDirectory(p,content,files){
 const match=p.match(/^Chapters\/([A-Za-z0-9-]+)\/MCQs\/$/);if(!match)return false;
 const data=await getMetrics(),chapter=data?.chapters.find(c=>c.id===match[1]);if(!chapter)return false;
 const records=chapter.records.filter(r=>r.category==='mcq'||r.category!=='pyq'&&getResourceMeta(r.path).type==='Mixed theory and MCQ practice'),byPath=new Map(records.map(r=>[r.path,r]));
 let index;try{const result=await fetch('question-index/'+encodeURIComponent(chapter.id)+'.json?build='+encodeURIComponent(data.sourceCommit));if(!result.ok)return false;index=await result.json()}catch{return false}
 const indexed=index?.sections?.mcq;if(index?.schema!==1||index.sourceCommit!==data.sourceCommit||index.chapter!==chapter.id||!Array.isArray(indexed)||indexed.length!==records.length)return false;
 const seen=new Set(),rows=[];for(const bank of indexed){const r=byPath.get(bank.path);if(!r||seen.has(bank.path)||bank.signature!==r.signature||bank.scoreable!==r.scoreable||!Array.isArray(bank.questions)||bank.questions.length!==r.scoreable)return false;seen.add(bank.path);for(const [i,q] of bank.questions.entries()){if(q.fingerprint!==r.questionKeys[i]||q.position!==i+1||typeof q.stem!=='string'||typeof q.topic!=='string'||typeof q.id!=='string')return false;rows.push({indexed:q,record:r,ordinal:rows.length+1})}}
 if(!rows.length)return false;
 const root=node('section',undefined,'unified-pyq unified-mcq');root.id='unified-mcq';root.dataset.scoreable=String(rows.length);root.setAttribute('aria-label','Chapter question practice');
 const filters=node('div',undefined,'unified-pyq-filters metrics-filters'),summary=node('p','','unified-pyq-summary');summary.setAttribute('role','status');
 const search=node('input');search.type='search';search.placeholder='Find a question or topic';search.setAttribute('aria-label','Search chapter MCQs');const searchLabel=node('label','Search');searchLabel.append(search);filters.append(searchLabel);
 function select(label,options){const wrapper=node('label',label),el=node('select');el.setAttribute('aria-label',label);for(const [value,title] of options){const option=node('option',title);option.value=value;el.append(option)}wrapper.append(el);filters.append(wrapper);return el}
 const topics=[...new Set(rows.map(x=>x.indexed.topic))].sort(),topic=select('Topic',[['all','All topics'],...topics.map(t=>[t,t])]),difficulty=select('Difficulty',[['all','All difficulties'],...['easy','medium','difficult','unknown'].map(t=>[t,t[0].toUpperCase()+t.slice(1)])]),status=select('Practice status',[['all','All questions'],['unanswered','Not yet checked'],['incorrect','Previously incorrect']]);
 const list=node('div',undefined,'unified-pyq-list'),nav=node('div',undefined,'unified-pyq-actions'),prev=node('button','Previous'),next=node('button','Next');prev.type=next.type='button';nav.append(prev,next);
 const archive=node('details',undefined,'unified-pyq-resources unified-mcq-resources'),archiveBody=node('div',undefined,'unified-pyq-resources-list');archive.append(node('summary','Original question banks and progress'),archiveBody);
 const original=new Set();for(const f of files){const path=f.path+(f.type==='dir'?'/':'');if(!safe(path)||getResourceMeta(path).draft||original.has(path))continue;original.add(path);const a=node('a',knownTitle(path),'file-card');a.href=route(path);archiveBody.append(resourceCardWithProgress(a,path,{count:false}))}for(const r of records){if(original.has(r.path))continue;const a=node('a',knownTitle(r.path),'file-card');a.href=route(r.path);archiveBody.append(resourceCardWithProgress(a,r.path,{count:false}))}
 content.append(root);root.append(filters,summary,list,nav,archive);
 const timing=createCollectionTiming(root,'learning'),banks=new Map(),cards=new Map();let generation=0,page=0,matching=[];
 function stats(){const from=page*12,to=Math.min(from+12,matching.length);summary.textContent=matching.length?(from+1)+'–'+to+' of '+matching.length+' questions · '+rows.length+' scoreable in chapter':'No matching questions';prev.disabled=page===0;next.disabled=to>=matching.length}
 async function source(row){const r=row.record;if(!banks.has(r.path))banks.set(r.path,read(r.path).then(md=>{const bank=parseBank(md);if(!pyqRecordVerified(r,bank))throw Error('Original question bank does not match deployment');return bank.items}).catch(error=>{banks.delete(r.path);throw error}));return banks.get(r.path)}
 async function draw(reset=false){if(reset)page=0;const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean),routine=loadRoutine();matching=rows.filter(row=>{const q=row.indexed,state=routine.banks[row.record.path]?.questions?.[q.fingerprint];return(topic.value==='all'||topic.value===q.topic)&&(difficulty.value==='all'||difficulty.value===q.difficulty)&&(status.value==='all'||status.value==='unanswered'&&!state||status.value==='incorrect'&&state?.right===false)&&terms.every(t=>(q.stem+' '+q.topic+' '+row.record.title).toLowerCase().includes(t))});page=Math.min(page,Math.max(0,Math.ceil(matching.length/12)-1));const token=++generation;list.replaceChildren();stats();const pageRows=matching.slice(page*12,page*12+12);
 for(const indexedRow of pageRows){const row=indexedRow,path=row.record.path;let card=cards.get(row.ordinal);if(card){list.append(card);continue}const shell=node('article',undefined,'unified-pyq-card');shell.dataset.sourcePath=path;shell.dataset.mode='pending';const head=node('div',undefined,'unified-pyq-card-head'),meta=node('div',undefined,'unified-pyq-meta'),link=node('a','Original bank','unified-pyq-source-link');link.href=route(path)+'&question='+encodeURIComponent(row.indexed.stem);meta.append(node('span','Question '+row.ordinal,'unified-pyq-number'));head.append(meta,link);const loading=node('p','Loading question…','muted');shell.append(head,loading);list.append(shell);
 source(row).then(bank=>{if(token!==generation||!shell.isConnected)return;const q=bank[row.indexed.position-1];if(q.id!==row.indexed.id||practiceKey(q)!==row.indexed.fingerprint||q.stem!==row.indexed.stem)throw Error('Question identity changed');loading.remove();shell.dataset.mode='interactive';const actual={...row,q,bank,display:{topic:row.indexed.topic}};renderCollectionQuestion(actual,shell,meta,timing,stats);cards.set(row.ordinal,shell);timing.refresh()}).catch(()=>{if(token!==generation||!shell.isConnected)return;loading.textContent='This source could not be verified. Open the original question bank.';shell.dataset.mode='failure'})}
 timing.refresh()
 }
 search.addEventListener('input',()=>draw(true));for(const el of [topic,difficulty,status])el.addEventListener('change',()=>draw(true));prev.onclick=()=>{page--;draw()};next.onclick=()=>{page++;draw()};draw(true);return true;
}

function unifiedPyqDocumentLink(content,p){
 if(!/^Chapters\/[^/]+\/Previous-Year-Questions\/.+\.md$/i.test(p))return;
 const folder=p.split('/').slice(0,3).join('/')+'/',link=node('a','← Practise all chapter previous-year questions','unified-pyq-document-link');link.href=route(folder);content.before(link);
}
