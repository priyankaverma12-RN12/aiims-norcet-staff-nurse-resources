'use strict';
// Inventory of detected question occurrences, not a deduplicated or authenticated exam count.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {parseBank,bankSignature,questionDifficulty}=require('./quiz.js');
const {createHash}=require('node:crypto');
const {buildMasterCatalog,masterPaperProfile}=require('./master-mocks.cjs');
const {resourceMeta,historicalBankVersions,historicalBankExpectedOverlap,successorBankPath}=require('./titles.js');
const root=path.resolve(__dirname,'..');
const {countSlots}=require('./progress.js');
const {practiceKey}=require('./routine.js');
function category(rel){
 const parts=rel.split('/'),folder=parts[2]||'',file=parts.at(-1);
 if(folder==='Previous-Year-Questions')return 'pyq';
 if(folder==='Mock-Tests'||folder==='MCQs'&&/(?:^|[-_ ])mock(?:[-_ .]|\d)/i.test(file))return 'mock';
 if(folder==='MCQs'&&/imported|uploaded/i.test(file))return 'imported';
 if(folder==='External-Practice-MCQs')return 'imported';
 if(folder==='MCQs')return 'mcq';
 return 'embedded';
}
assert.equal(countSlots('### Reported exam\nQuestion?\n- **A.** a\n- **B.** b\n- **C.** c\n- **D.** d\n<details><summary>Answer</summary>\n- A. rationale\n- B. rationale\n- C. rationale\n- D. rationale\n</details>'),1);
assert.equal(countSlots('A. a\nB. b\nD. d'),0);
assert.equal(countSlots('A. a\nB. b\nC. c\nD. d\nA. e\nB. f\nC. g\nD. h'),2);
assert.equal(category('Chapters/X/MCQs/Day-01-Final-Mock-15.md'),'mock');
assert.equal(category('Chapters/X/Previous-Year-Questions/Reported-Evidence.md'),'pyq');
assert.equal(category('Chapters/X/External-Practice-MCQs/Test-03.md'),'imported');
const cats=['mcq','mock','pyq','imported','embedded'];
function blank(){return Object.fromEntries(cats.map(k=>[k,0]))}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.isFile()&&e.name.endsWith('.md')?[path.join(dir,e.name)]:[])}
// Video references are a separate catalog, never question inventory or completion records.
const videoCatalog={};
function videoId(url){
 try{const u=new URL(url),host=u.hostname.toLowerCase();let id='';
  if(u.protocol!=='https:')return null;
  if(host==='youtu.be')id=u.pathname.split('/')[1];
  else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host))id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
  return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;
 }catch{return null}
}
function videoKind(label,prefix=''){
 const l=label.toLowerCase(),p=prefix.toLowerCase(),explicit=l+' '+p;
 if(/\b(?:pyqs?|previous[- ]year(?: questions?)?|past[- ]paper(?: questions?)?|memory[- ]based questions?)\b/i.test(l))return 'pyq';
 if(/\b(?:mcqs?|question[- ](?:solving|practice)|practice questions?|question(?:s)? and answers?|qotw|quiz|mock test|question discussion|scenario questions?|nclex prep)\b/i.test(l))return 'mcq';
 if(/\b(?:pyqs?|previous[- ]year(?: questions?)?)\s*[:—–-]\s*$/i.test(p))return 'pyq';
 if(/\b(?:mcqs?|question practice|practice|quiz)\s*(?:[:—–-]\s*)?$/i.test(p))return 'mcq';
 if(/\b(?:teaching|lecture|concepts?|explained|demonstration|procedure|tutorial|anatomy|physiology|quick revision)\b/i.test(l)||/\b(?:teaching|lecture|concepts?)\s*[:—–-]\s*$/i.test(p))return 'theory';
 return null;
}
assert.equal(videoId('https://youtu.be/A_Y7DtgZbyg?t=60'),'A_Y7DtgZbyg');
assert.equal(videoId('https://www.youtube.com/watch?v=A_Y7DtgZbyg&list=123'),'A_Y7DtgZbyg');
assert.equal(videoId('https://youtube.com/results?search_query=MCQ'),null);
assert.equal(videoId('https://youtube.com.evil.example/watch?v=A_Y7DtgZbyg'),null);
assert.equal(videoKind('YouTube MCQ practice — Nursing process'),'mcq');
assert.equal(videoKind('NORCET Fundamentals PYQs'),'pyq');
assert.equal(videoKind('Teaching — ADPIE Nursing Process'),'theory');
assert.equal(videoKind('Open source'),null);
function collectVideos(chapter,rel,md,meta){
 if(meta.draft||meta.historical)return;
 let heading=meta.title;const list=videoCatalog[chapter]||=([]);
 for(const line of md.split(/\r?\n/)){
  const h=line.match(/^#{2,6}\s+(.+)$/);if(h&&!/^Q(?:uestion)?\s*\d+[.):]/i.test(h[1]))heading=h[1].replace(/[*_\x60]/g,'').trim();
  const links=[...line.matchAll(/\[([^\]\n]+)\]\((https:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\/[^\s)]+)\)/gi)];
  for(const m of links){
   const id=videoId(m[2]);if(!id)continue;
   const label=m[1].replace(/[*_\x60]/g,'').trim(),prefix=line.slice(0,m.index).split(/[·;|]/).at(-1).replace(/[*_\x60]/g,'').trim(),kind=videoKind(label,prefix);
   if(!kind)continue;
   // A PYQ folder is not exam authentication. Only explicitly named PYQ videos qualify as discussion leads.
   const topic=/^(?:sources?|references?|video resources?|videos?|supporting references?|study resources?)$/i.test(heading)?meta.title:heading;
   const existing=list.find(v=>v.id===id&&v.kind===kind&&v.source===rel);
   if(existing)continue;
   list.push({id,kind,title:label,topic:topic.slice(0,180),source:rel,url:'https://www.youtube.com/watch?v='+id,evidence:kind==='pyq'?'Reported PYQ discussion; exact exam/question match unverified':'Existing topic-linked reference; playback not independently verified'});
  }
 }
}
// Read only an explicit document-level editorial priority in the front matter.
// Do not infer resource priority from individual question metadata or frequency.
function resourceEditorialPriority(md){
 const front=md.split(/^#{2,6}\s+/m)[0].split(/\r?\n/).slice(0,16).join('\n');
 const hit=front.match(/^\s*(?:[-*]\s+)?(?:\*\*)?(?:Editorial\s+)?(?:Priority|Importance)(?:\*\*)?\s*:(?:\*\*)?\s*(?:[🔴🟠🟡🟢🔵⚪]\s*)?(Most\s+important|Very\s+important|High\s+yield|High|Important|Medium|Foundation|Basic|Low)\b/imu);
 if(!hit)return null;const v=hit[1].toLowerCase();return /^most/.test(v)?'most':/^(?:high|very)/.test(v)?'high':/important|medium/.test(v)?'important':'foundation';
}
assert.equal(resourceEditorialPriority('# Topic\n\n**Priority:** 🔴 MOST IMPORTANT\n\n## Q1. Example'),'most');
assert.equal(resourceEditorialPriority('# Topic\n\n## Q1. Example\n**Priority:** High yield'),null);
assert.equal(resourceEditorialPriority('# Topic\n\nPriority: High yield'),'high');
assert.equal(resourceEditorialPriority('# Topic\n\nPriority: Very important'),'high');
assert.equal(resourceEditorialPriority('# Topic\n\nPriority: Basic'),'foundation');
const chapterRoot=path.join(root,'Chapters'),chapters=[],resources={},historicalRecords=[],draftRecords=[],conceptPracticeAudit=[];
// Count scoreable active stems only; option order, draft records and superseded banks do not earn mission credit.
const missionStems=new Set();
function normalizeMissionStem(stem){return String(stem).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
assert.equal(normalizeMissionStem('  ABC—１２! '),'abc 12');
// Whole-replacement versions have a stronger exact-stem invariant: every stem must appear just once in active content.
const exclusiveVersionedStemCounts=new Map();
for(const [legacy,current] of Object.entries(historicalBankVersions)){
 const expected=historicalBankExpectedOverlap[legacy];
 assert(Number.isSafeInteger(expected)&&expected>=0,'Missing explicit successor overlap policy: '+legacy);
 if(expected!==0)continue;
 for(const item of parseBank(fs.readFileSync(path.join(root,current),'utf8')).items){
  const stem=normalizeMissionStem(item.stem);
  assert(stem&&!exclusiveVersionedStemCounts.has(stem),'Repeated stem within fully exclusive versioned successors: '+current);
  exclusiveVersionedStemCounts.set(stem,0);
 }
}
assert.deepEqual(Object.keys(historicalBankExpectedOverlap).sort(),Object.keys(historicalBankVersions).sort(),'Every version must have exactly one overlap policy');
for(const ent of fs.readdirSync(chapterRoot,{withFileTypes:true})){
 if(!ent.isDirectory()||!fs.existsSync(path.join(chapterRoot,ent.name,'README.md')))continue;
 const records=[],totals=blank(),banks=blank();let evidenceFiles=0;const evidencePaths=[];
 for(const f of walk(path.join(chapterRoot,ent.name))){
  const rel=path.relative(root,f).split(path.sep).join('/'),md=fs.readFileSync(f,'utf8'),kind=category(rel),slots=countSlots(md);
  const sourceHeading=md.match(/^#\s+(.+)$/m)?.[1]||'';const meta=resourceMeta(rel,sourceHeading,slots);const anchors={};const used=new Map();let named='';for(const line of md.split(/\r?\n/)){const explicit=line.match(/<a\s+[^>]*name=["']([^"']+)["']/i);if(explicit)named=explicit[1];const h=line.match(/^#{1,6}\s+(.+)$/);if(!h)continue;if(/^Q(?:uestion)?\s*\d+[.):]/i.test(h[1])){named='';continue}const label=h[1].trim().replace(/[*_\x60]/g,'');const slug=label.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ /g,'-');const n=used.get(slug)||0;used.set(slug,n+1);if(slug)anchors[slug+(n?'-'+n:'')]=label;if(named){anchors[named]=label;named=''}}meta.anchors=anchors;const priority=resourceEditorialPriority(md);if(priority)meta.priority=priority;resources[rel]=meta;assert(meta.title&&meta.type&&meta.subtitle,'Missing display metadata: '+rel);
  collectVideos(ent.name,rel,md,meta);
  if(rel.split('/')[2]==='Concepts'){
   const parsed=parseBank(md),clean=md.replace(/<!--[\s\S]*?-->/g,'').replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi,'');
   const optionMarkers=[...clean.matchAll(/^\s*(?:[-*+]\s+)?(?:\*\*)?[A-D][.)](?:\*\*)?\s+\S/gim)].length;
   const practiceHeadings=clean.split(/\r?\n/).filter(line=>/^#{1,6}\s+/.test(line)&&/\b(?:MCQs?|question bank|practice questions|quiz|mock test)\b/i.test(line)).length;
   const row={path:rel,type:meta.type,slots,scoreable:parsed.items.length,questionHeadings:parsed.total,rejected:parsed.rejected.length,optionMarkers,practiceHeadings,draft:meta.draft};conceptPracticeAudit.push(row);
   assert(meta.type!=='Theory'||slots===0,'Question-bearing document cannot remain pure Theory: '+rel);
  }
  if(!slots){if(kind==='pyq'){evidenceFiles++;evidencePaths.push(rel)}continue}
  const items=parseBank(md).items,scoreable=items.length,questionKeys=items.map(practiceKey),signature=bankSignature(items);
  const heading=md.match(/^#\s+(.+)$/m)?.[1]||path.basename(f,'.md').replace(/-/g,' ');
  const record={path:rel,title:meta.title,category:kind,slots,scoreable,questionKeys,signature};
  if(successorBankPath(rel)){historicalRecords.push({...record,successor:successorBankPath(rel)});continue}
  if(meta.draft||meta.type==='Draft question set'){draftRecords.push(record);continue}
  for(const item of items){const stem=normalizeMissionStem(item.stem);if(stem){missionStems.add(stem);if(exclusiveVersionedStemCounts.has(stem))exclusiveVersionedStemCounts.set(stem,exclusiveVersionedStemCounts.get(stem)+1)}}
  records.push(record);totals[kind]+=slots;banks[kind]++;
 }
 records.sort((a,b)=>a.path.localeCompare(b.path,undefined,{numeric:true}));
 chapters.push({id:ent.name,name:ent.name.replace(/-/g,' '),totals,banks,evidenceFiles,evidencePaths,records});
}
for(const ent of fs.readdirSync(chapterRoot,{withFileTypes:true})){if(!ent.isFile()||!ent.name.endsWith('.md'))continue;const rel='Chapters/'+ent.name,md=fs.readFileSync(path.join(chapterRoot,ent.name),'utf8');resources[rel]=resourceMeta(rel,md.match(/^#\s+(.+)$/m)?.[1]||'',0)}
const totals=blank(),banks=blank();for(const c of chapters)for(const k of cats){totals[k]+=c.totals[k];banks[k]+=c.banks[k];assert.equal(c.totals[k],c.records.filter(x=>x.category===k).reduce((s,x)=>s+x.slots,0))}
assert(chapters.every(c=>c.records.every(r=>!resources[r.path].draft&&resources[r.path].type!=='Draft question set')),'Draft question records must not inflate published inventory');
assert.equal(draftRecords.reduce((n,r)=>n+r.slots,0),Object.values(resources).filter(m=>m.draft||m.type==='Draft question set').reduce((n,m)=>n+m.slots,0),'Draft slots remain separately recorded');
const respiratory=chapters.find(c=>c.id==='Respiratory-System');
const externalFull=respiratory.records.find(f=>f.path==='Chapters/Respiratory-System/External-Practice-MCQs/Respiratory-High-Yield-External-Test-03-30.md');
assert(externalFull&&externalFull.category==='imported'&&externalFull.slots===30&&externalFull.scoreable===30,'External Test 03 must expose 30 imported scoreable questions');
assert(!respiratory.records.some(f=>f.path==='Chapters/Respiratory-System/External-Practice-MCQs/New-Heights-Academy-External-Test-02-50-Answer-Companion.md'||f.path==='Chapters/Respiratory-System/External-Practice-MCQs/README.md'),'Companion and catalog are not question banks');
assert(respiratory.records.some(f=>f.path==='Chapters/Respiratory-System/MCQs/Medical-Surgical-Test-01-Imported-60.md'&&f.category==='imported'&&f.slots===60),'Original Test 01 imported path and count must remain unchanged');
for(const [legacy,current] of Object.entries(historicalBankVersions)){
 const previous=historicalRecords.find(x=>x.path===legacy),active=chapters.flatMap(c=>c.records).find(x=>x.path===current);
 assert(previous&&active,'Both historical and active bank must exist');
 assert.equal(previous.slots,active.slots);
 // The legacy cardiovascular compilation has 32 pre-existing unscoreable slots. Preserve its exact history while requiring a fully scoreable successor.
 if(legacy==='Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-02-120.md'){assert.equal(previous.scoreable,88);assert.equal(active.scoreable,120)}
 // Cardiovascular Mock 01 has 60 pre-existing unscoreable slots; preserve the historical parser count and require a complete successor.
 else if(legacy==='Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-01-120.md'){assert.equal(previous.scoreable,60);assert.equal(active.scoreable,120)}
 // Respiratory Mock 01 has 18 pre-existing unscoreable legacy slots; keep the historical parser count and require 120 scoreable successor items.
 else if(legacy==='Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-01-120.md'){assert.equal(previous.scoreable,102);assert.equal(active.scoreable,120)}
 // Respiratory Mock 02: preserve 104 historical scoreable items, require all 120 active items.
 else if(legacy==='Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-02-120.md'){assert.equal(previous.scoreable,104);assert.equal(active.scoreable,120)}
 else assert.equal(previous.scoreable,active.scoreable);
 assert.notEqual(previous.signature,active.signature);
 assert.equal(previous.questionKeys.filter(k=>active.questionKeys.includes(k)).length,historicalBankExpectedOverlap[legacy],'Expected preserved objective count: '+legacy);
 assert(!chapters.some(c=>c.records.some(x=>x.path===legacy)),'Historical bank must not inflate current inventory');
}
for(const [stem,count] of exclusiveVersionedStemCounts)assert.equal(count,1,'Fully exclusive successor stem repeats in active inventory: '+stem);

// Endocrine Mock 01 uniquely retained 63 legacy questions; preserve every historic objective and exact retained option/key order.
const endocrineLegacy=parseBank(fs.readFileSync(path.join(root,'Chapters/Endocrine-System/Mock-Tests/Endocrine-System-Mock-01-120.md'),'utf8')).items;
const endocrineRetained=parseBank(fs.readFileSync(path.join(root,'Chapters/Endocrine-System/MCQs/Endocrine-Retained-63-MCQs.md'),'utf8')).items;
const endocrineExact=(q)=>JSON.stringify([normalizeMissionStem(q.stem),q.options,q.key]);
const endocrineLegacyKeys=new Set(endocrineLegacy.map(endocrineExact));
assert.equal(bankSignature(endocrineLegacy),'bbd03a0f-120','Historical Endocrine bank signature');
assert.equal(bankSignature(endocrineRetained),'591ab661-63','Retained Endocrine practice signature');
assert.equal(endocrineRetained.length,63);
assert.equal(new Set(endocrineRetained.map(endocrineExact)).size,63);
assert(endocrineRetained.every(q=>endocrineLegacyKeys.has(endocrineExact(q))),'Retained items must have matching historical stems/options/keys');
assert(endocrineLegacy.every(q=>missionStems.has(normalizeMissionStem(q.stem))),'Every historical Endocrine objective must remain active elsewhere');

const curatedVideos=[["Nursing-Foundations","td6n7bkBW1I","theory","Fundamentals of Nursing — complete lecture (Pari Ma'am)","Fundamentals of Nursing","Chapters/Nursing-Foundations/Concepts/Nursing-Foundations-Video-and-Research-Guide.md","Public title and description reviewed; full playback not reviewed"],["Anatomy-and-Physiology","XRu9B06VJgY","mcq","Important anatomy and physiology questions for NORCET — Sneha E Medical Classes","Anatomy and physiology revision","Chapters/Anatomy-and-Physiology/README.md","Public title and description reviewed; full playback not reviewed"],["Anatomy-and-Physiology","XRu9B06VJgY","pyq","Anatomy and physiology — reported NORCET previous-year questions","Anatomy and physiology revision","Chapters/Anatomy-and-Physiology/README.md","Publisher description advertises previous-year questions; exact original questions unverified"]];
for(const [chapter,id,kind,title,topic,source,evidence] of curatedVideos){assert(resources[source],'Video source chapter missing: '+source);const list=videoCatalog[chapter]||=[];if(!list.some(v=>v.id===id&&v.kind===kind&&v.source===source))list.push({id,kind,title,topic,source,url:'https://www.youtube.com/watch?v='+id,evidence});}
// A video explicitly classified as question practice anywhere must not be filed as theory.
// Keep each source association and explicit MCQ/PYQ category, without duplicating a source entry.
function separatePracticeVideos(catalog){
 const practice=new Map();
 for(const list of Object.values(catalog))for(const v of list)if(v.kind==='mcq'||v.kind==='pyq'){
  const kinds=practice.get(v.id)||new Map();if(!kinds.has(v.kind))kinds.set(v.kind,v);practice.set(v.id,kinds);
 }
 for(const [chapter,list] of Object.entries(catalog)){
  const seen=new Set(),clean=[];
  for(const v of list){
   const kinds=practice.get(v.id),preferred=kinds?.get('mcq')||kinds?.get('pyq');
   const entry=v.kind==='theory'&&preferred?{...v,kind:preferred.kind,title:preferred.title,evidence:preferred.evidence}:v;
   const key=entry.id+'|'+entry.kind+'|'+entry.source;
   if(!seen.has(key)){seen.add(key);clean.push(entry)}
  }
  catalog[chapter]=clean;
 }
 return catalog;
}
const sampleCatalog={A:[{id:'example',kind:'theory',source:'a',title:'lecture'},{id:'example',kind:'mcq',source:'b',title:'MCQ'}],B:[{id:'example',kind:'theory',source:'c',title:'lecture'}]};
separatePracticeVideos(sampleCatalog);assert(sampleCatalog.A.every(v=>v.kind==='mcq'));assert.equal(sampleCatalog.B[0].kind,'mcq');
const originalVideoIds=new Set(Object.values(videoCatalog).flat().map(v=>v.id));
separatePracticeVideos(videoCatalog);
const categorizedVideos=Object.values(videoCatalog).flat(),practiceIds=new Set(categorizedVideos.filter(v=>v.kind!=='theory').map(v=>v.id));
assert(categorizedVideos.every(v=>v.kind!=='theory'||!practiceIds.has(v.id)),'Practice video must not appear in Theory');
assert.deepEqual(new Set(categorizedVideos.map(v=>v.id)),originalVideoIds,'All video IDs retained');
for(const list of Object.values(videoCatalog))list.sort((a,b)=>a.kind.localeCompare(b.kind)||a.source.localeCompare(b.source)||a.title.localeCompare(b.title));
console.log('VIDEO CATALOG:',JSON.stringify({chapters:Object.values(videoCatalog).filter(v=>v.length).length,links:Object.values(videoCatalog).reduce((n,v)=>n+v.length,0),uniqueVideos:new Set(Object.values(videoCatalog).flat().map(v=>v.id)).size,byKind:Object.fromEntries(['theory','mcq','pyq'].map(k=>[k,new Set(Object.values(videoCatalog).flat().filter(v=>v.kind===k).map(v=>v.id)).size]))}));
for(const c of chapters){const list=videoCatalog[c.id]||[];console.log('VIDEO CHAPTER:',JSON.stringify({chapter:c.id,unique:new Set(list.map(v=>v.id)).size,links:list.length,byKind:Object.fromEntries(['theory','mcq','pyq'].map(k=>[k,new Set(list.filter(v=>v.kind===k).map(v=>v.id)).size]))}));}
const missionTarget=48000;
// Root full-syllabus mocks are distinct from the 36 chapter inventories.
const masterDir=path.join(root,'Mock-Tests');
const masterFiles=walk(masterDir).map(f=>({path:path.relative(root,f).split(path.sep).join('/'),markdown:fs.readFileSync(f,'utf8')})).filter(f=>masterPaperProfile(f.path));
const reviewedDigests=JSON.parse(fs.readFileSync(path.join(__dirname,'master-mock-releases.json'),'utf8'));
const masterSeries=buildMasterCatalog(masterFiles,chapters.map(c=>c.id),reviewedDigests,{parseBank,countSlots,questionDifficulty,practiceKey,bankSignature,digest:s=>createHash('sha256').update(s,'utf8').digest('hex')},[...missionStems]);
const beforeMaster=missionStems.size;
for(const record of masterSeries.records){
 const file=masterFiles.find(f=>f.path===record.path);
 for(const item of parseBank(file.markdown).items)missionStems.add(normalizeMissionStem(item.stem));
}
assert.equal(missionStems.size-beforeMaster,masterSeries.slots,'Master series must add one distinct active stem per scored question');
const activeRecords=[...chapters.flatMap(c=>c.records),...masterSeries.records];
const activeSlots=cats.reduce((sum,k)=>sum+totals[k],0)+masterSeries.slots;
const scoreableOccurrences=activeRecords.reduce((sum,r)=>sum+r.scoreable,0);
const distinctParserKeys=new Set(activeRecords.flatMap(r=>r.questionKeys)).size;
function missionProgress(distinctStems){assert(Number.isSafeInteger(distinctStems)&&distinctStems>=0,'Invalid distinct stem count');return {targetQuestions:missionTarget,distinctStems,remainingQuestions:Math.max(0,missionTarget-distinctStems),completionPercent:Number((distinctStems*100/missionTarget).toFixed(2))}}
assert.deepEqual(missionProgress(0),{targetQuestions:48000,distinctStems:0,remainingQuestions:48000,completionPercent:0});
assert.equal(missionProgress(48001).remainingQuestions,0);
assert(missionStems.size<=scoreableOccurrences&&distinctParserKeys<=scoreableOccurrences&&scoreableOccurrences<=activeSlots,'Mission and slot inventory consistency');
const missionGoal={...missionProgress(missionStems.size),activeSlots,scoreableOccurrences,distinctParserKeys};
console.log('MISSION GOAL:',JSON.stringify(missionGoal));
const output={schema:1,missionGoal,masterSeries,videoCatalog,historicalRecords,draftRecords,generatedAt:new Date().toISOString(),sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),method:'Counts include questions with four answer choices in published chapter study files and reviewed root full-syllabus mocks, excluding unfinished draft question sets. Chapter totals and banks below exclude the separate master series. Draft records remain separately available. Some questions appear in both topic practice and mock tests. Reported exam questions may not be official papers. Theory counts use published theory documents, one topic per document; indexes, research notes and drafts are excluded. Notes without questions do not add to question counts.',chapters,totals,banks,resources};
fs.writeFileSync(path.join(__dirname,'study-metrics.json'),JSON.stringify(output));
console.log('STUDY METRICS:',JSON.stringify({chapters:chapters.length,totals,banks}), 'all per-file sums verified.');
console.log('RESOURCE TITLES:',Object.keys(resources).length,'Markdown documents indexed with consistent display metadata.');
const mixedConcepts=conceptPracticeAudit.filter(x=>x.slots>0),reviewConcepts=conceptPracticeAudit.filter(x=>!x.slots&&(x.questionHeadings||x.optionMarkers>=4||x.practiceHeadings));
const conceptAudit={sourceCommit:output.sourceCommit,documents:conceptPracticeAudit.length,chapters:new Set(conceptPracticeAudit.map(x=>x.path.split('/')[1])).size,embeddedSlots:mixedConcepts.reduce((n,x)=>n+x.slots,0),scoreable:mixedConcepts.reduce((n,x)=>n+x.scoreable,0),mixed:mixedConcepts,review:reviewConcepts,documentsReviewed:conceptPracticeAudit};
fs.writeFileSync(path.join(__dirname,'concept-practice-audit.json'),JSON.stringify(conceptAudit));
console.log('CONCEPT PRACTICE AUDIT:',JSON.stringify({documents:conceptAudit.documents,chapters:conceptAudit.chapters,embeddedSlots:conceptAudit.embeddedSlots,scoreable:conceptAudit.scoreable,mixed:mixedConcepts.length,review:reviewConcepts.length}));
for(const row of mixedConcepts)console.log('CONCEPT MIXED:',JSON.stringify(row));
for(const row of reviewConcepts)console.log('CONCEPT REVIEW:',JSON.stringify(row));

const issues=[],typeCounts={},sameTitles=new Map();
for(const [file,m] of Object.entries(resources)){
 typeCounts[m.type]=(typeCounts[m.type]||0)+1;
 const flags=[];
 if(!m.title||!m.subtitle||!m.type)flags.push('missing-display-field');
 if(/^(?:README|MCQs?|Theory|Notes|Questions|Index|Practice|Mock test|Study resource|Day\s*\d+)$/i.test(m.title))flags.push('generic-title');
 if(!m.sourceTitle)flags.push('no-source-h1');
 if(/(?:\.md$|[*_\x60]|<[^>]+>)/i.test(m.title))flags.push('markup-or-filename-residue');
 if(m.title.length>145)flags.push('long-title');
 if(m.draft&&m.type!=='Draft question set')flags.push('draft-type-mismatch');
 const group=m.chapter+'\u0000'+m.type+'\u0000'+m.title.toLowerCase();
 if(!sameTitles.has(group))sameTitles.set(group,[]);sameTitles.get(group).push(file);
 if(flags.length)issues.push({file,title:m.title,sourceTitle:m.sourceTitle,type:m.type,flags});
 assert(m.title&&m.subtitle&&m.type,'Missing title metadata: '+file);
}
for(const files of sameTitles.values())if(files.length>1)issues.push({files,title:resources[files[0]].title,type:resources[files[0]].type,flags:['same-display-title-in-chapter']});
const titleAudit={sourceCommit:output.sourceCommit,documents:Object.keys(resources).length,typeCounts,issues,method:'Every display metadata entry checked for required fields, generic headings, missing source H1, residual markup, length, draft status and duplicate titles. Semantic accuracy requires review of flagged source documents.'};
fs.writeFileSync(path.join(__dirname,'title-audit.json'),JSON.stringify(titleAudit));
console.log('TITLE AUDIT:',JSON.stringify({documents:titleAudit.documents,typeCounts,issues:issues.length}));
for(const item of issues)console.log('TITLE REVIEW:',JSON.stringify(item));
