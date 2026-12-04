'use strict';
const metricLabels={mcq:'Topic MCQs',mock:'Mock questions',pyq:'PYQ / reported practice',imported:'Imported practice',embedded:'Embedded questions'};
let metricsPromise,resourceCatalog={};
function getResourceMeta(p,heading='',slots=null){return heading?resourceMeta(p,heading,slots??resourceCatalog[p]?.slots??null):(resourceCatalog[p]||resourceMeta(p,'',slots))}
function knownTitle(p){return getResourceMeta(p).title}
function linkTitle(target,href,original){try{const hash=new URL(href).hash;if(hash){const label=cleanTitle(original),section=resourceCatalog[target]?.anchors?.[decodeURIComponent(hash.slice(1))];return /^(?:open|read|view|click|go to)(?:\s|$)|^(?:theory|MCQs?|notes|revision|details|source|here)$/i.test(label)?cleanTitle(section)||knownTitle(target):label||knownTitle(target)}}catch{}return knownTitle(target)}
function getMetrics(){if(!metricsPromise)metricsPromise=fetch('./study-metrics.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Inventory is unavailable');return r.json()}).then(data=>{resourceCatalog=data.resources||{};studyInventory=data;return data}).catch(()=>null);return metricsPromise}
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
 const scope=indexScopeKind(p),groups=new Map(),seen=new Set();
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
 if(!groups.size&&!scope)return;
 const panel=node('section',undefined,'compact-index');
 if(scope){panel.dataset.scope=scope;const guide=node('p','Showing '+indexKindLabel(scope).toLowerCase()+' resources only. Use the chapter tabs for other study sections. Original notes and cross-references are preserved below.','muted');panel.append(guide)}
 const filter=node('input');filter.type='search';filter.placeholder='Find a topic or study resource…';filter.setAttribute('aria-label','Find a topic in this index');panel.append(filter);mountInlineSearch(filter);const groupList=node('div',undefined,'index-resource-groups');panel.append(groupList);
 function draw(){groupList.replaceChildren();const query=filter.value.trim().toLowerCase();for(const kind of (scope?[scope]:['theory','mcq','mock','pyq','external','revision','other'])){const links=groups.get(kind)||[],label=indexKindLabel(kind),matches=links.filter(l=>!query||(l.text+' '+label).toLowerCase().includes(query));if(!matches.length&&(query||!scope&&(!['theory','mcq','mock','pyq'].includes(kind)||!/^Chapters\/[^/]+\/README\.md$/.test(p))))continue;const section=node('details',undefined,'index-resource-group');section.dataset.kind=kind;const summary=node('summary');summary.append(node('strong',label));if(kind==='theory'){const unique=new Set(matches.map(l=>l.path).filter(path=>getResourceMeta(path).type==='Theory'&&!getResourceMeta(path).draft));summary.append(node('span',theoryCountText(unique.size)+' linked here'))}else summary.append(node('span',countPhrase(matches.length,'study item')));const status=node('small',undefined,'index-study-status'),paths=new Set(matches.map(l=>l.path));summary.querySelector('strong').append(bindScopeStatus(status,(progressCatalog||[]).filter(r=>paths.has(r.path)),' · '));section.append(summary);const list=node('div',undefined,'index-link-list');for(const l of matches){const a=node('a',l.text);a.href=l.href;list.append(resourceCardWithProgress(a,l.path))}if(!matches.length)list.append(node('p','No linked resources yet.','muted'));section.append(list);groupList.append(section)}if(!groupList.children.length)groupList.append(node('p','No matching resources.','muted'))}
 filter.oninput=draw;draw();
 const original=node('details',undefined,'original-index');original.id='original-index';original.append(node('summary',scope?'Original study notes and cross-references':'Full original index and study notes'));const nodes=[...content.childNodes];for(const n of nodes)if(n!==title)original.append(n);content.append(panel,original);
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
