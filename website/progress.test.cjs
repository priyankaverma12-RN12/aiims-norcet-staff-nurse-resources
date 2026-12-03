'use strict';
const assert=require('node:assert/strict');
const {completionRecords,completionState,completionSummary,clearScope}=require('./progress.js');
const p='Chapters/X/MCQs/A.md',m='Chapters/X/Mock-Tests/M.md',t='Chapters/X/Concepts/T.md',draft='Chapters/X/Mock-Tests/Draft.md';
const data={chapters:[{id:'X',records:[{path:p,category:'mcq',slots:20,scoreable:20},{path:m,category:'mock',slots:120,scoreable:120},{path:draft,category:'mock',slots:10,scoreable:10}]}],resources:{[p]:{type:'Topic MCQs',title:'A'},[m]:{type:'Mock test',title:'M'},[t]:{type:'Theory',title:'T'},[draft]:{type:'Draft question set',draft:true,title:'Draft'}}};
const records=completionRecords(data);assert.equal(records.length,3);
const marks={[p]:{slots:20}},routine={days:{today:{[p]:['a']}},banks:{[p]:{questions:{a:{},b:{}}},[m]:{questions:{x:{}}}}};
assert.deepEqual(completionSummary(records,marks,routine),{done:1,total:3,slots:140,covered:21,checked:3,percent:33.3,questionPercent:15});
assert.equal(completionState({...records.find(x=>x.path===p),slots:21},marks,routine).changed,true);
assert.equal(completionState({...records.find(x=>x.path===p),slots:21},marks,routine).done,false);
clearScope(marks,routine,[p]);assert.equal(marks[p],undefined);assert.equal(routine.banks[p],undefined);assert(routine.banks[m]);assert.deepEqual(routine.days,{today:{[p]:['a']}});
assert.equal(completionSummary(records,marks,routine).covered,1);
console.log('Completion tracking, resource percentages, question coverage, changed bank detection and scoped reset tests passed.');

const keyRecord={path:p,slots:2,scoreable:2,questionKeys:['a','b'],signature:'v1'};
let checked={banks:{[p]:{questions:{a:{},b:{},obsolete:{}}}}};
assert.equal(completionState(keyRecord,{},checked).automatic,true);
assert.equal(completionState(keyRecord,{},checked).checked,2);
assert.equal(completionState({...keyRecord,questionKeys:['a','c'],signature:'v2'}, {},checked).done,false);
assert.equal(completionState({...keyRecord,slots:3}, {},checked).done,false);
assert.equal(completionState(keyRecord,{[p]:{mode:'pending',slots:2}},checked).done,false);
assert.equal(completionState({...keyRecord,signature:'v2'},{[p]:{slots:2,signature:'v1'}},{banks:{}}).changed,true);
assert.equal(completionState({...keyRecord,questionKeys:['a','a']},{},checked).done,false);
console.log('Automatic completion, exact current-question matching, manual override and changed-source tests passed.');

const {mockSummary,mockCountText,inventoryLabelParts,progressTagInfo}=require('./progress.js');
assert.deepEqual(mockSummary(data,data.chapters[0].records),{tests:1,questions:120,drafts:1,draftQuestions:10,otherQuestions:0});
assert.equal(mockCountText(mockSummary(data,data.chapters[0].records)),'1 mock test · 120 questions');
assert.deepEqual(inventoryLabelParts('Chapters/X/Mock-Tests/',data).map(x=>x.text),['1 mock test · 120 questions']);
assert.equal(mockCountText(mockSummary(data,[])),'0 mock tests · 0 questions');
assert.deepEqual(progressTagInfo({done:false,checked:1}),['In progress','active']);
assert.deepEqual(progressTagInfo({done:true}),['Completed','done']);
console.log('Published mock test counts, separate draft counts, zero state and personal study labels passed.');

const {theoryRecords,theoryCountText}=require('./progress.js');
const theoryData={...data,resources:{...data.resources,'Chapters/X/Concepts/README.md':{type:'Resource index'},'Chapters/X/Concepts/Research-Audit.md':{type:'Research and evidence notes'},'Chapters/X/Concepts/Draft.md':{type:'Theory',draft:true},'Chapters/Y/Concepts/Topic.md':{type:'Theory',title:'Y'}}};
assert.equal(theoryRecords(theoryData).length,2);assert.equal(theoryRecords(theoryData,'Chapters/X/README.md').length,1);assert.equal(theoryRecords(theoryData,'Chapters/X/Concepts/').length,1);assert.equal(theoryRecords(theoryData,t).length,1);assert.equal(theoryRecords(theoryData,'Chapters/X/MCQs/').length,0);
assert.equal(theoryCountText(1),'1 theory topic');assert.equal(theoryCountText(0),'0 theory topics');assert.equal(inventoryLabelParts('Chapters/X/Concepts/',theoryData)[0].text,'1 theory topic');
console.log('Theory topic totals exclude drafts, indexes and research notes, and match chapter/folder scope.');

const {resourceProgressPercent,aggregateProgress}=require('./progress.js');
assert.deepEqual(progressTagInfo({done:false,checked:0,changed:true}),['Not started','neutral']);
assert.deepEqual(progressTagInfo({done:false,checked:1,changed:true}),['In progress','active']);
const four=['mcq','mock','pyq','theory'].map((kind,i)=>({kind,path:'p'+i,slots:kind==='theory'?0:4,scoreable:kind==='theory'?0:4,questionKeys:kind==='theory'?null:['a','b','c','d']}));
assert.deepEqual(aggregateProgress(four,{}, {banks:{}}),{percent:0,label:'Not started',kind:'neutral'});
for(const record of four){assert.equal(progressTagInfo(completionState(record,{}, {banks:{}}))[0],'Not started');assert.equal(progressTagInfo(completionState(record,{[record.path]:{slots:record.slots}}, {banks:{}}))[0],'Completed');if(record.slots){const x=completionState(record,{}, {banks:{[record.path]:{questions:{a:{}}}}});assert.equal(resourceProgressPercent(x),25);assert.equal(progressTagInfo(x)[0],'In progress')}}
assert.deepEqual(aggregateProgress(four,{}, {banks:{p0:{questions:{a:{}}}}}),{percent:6.3,label:'In progress',kind:'active'});
assert.equal(aggregateProgress(four,Object.fromEntries(four.map(r=>[r.path,{slots:r.slots}])),{banks:{}}).label,'Completed');
assert.equal(resourceProgressPercent({done:false,checked:1,slots:10000}),0.1);
assert.equal(resourceProgressPercent({done:false,checked:4,slots:4}),99.9);
console.log('Consistent Not started, In progress and Completed states across MCQ, mock, PYQ, theory and aggregate progress passed.');

const {videoProvider,chapterStudyPriority,priorityNames}=require('./progress.js');
assert.equal(videoProvider({title:'Nursing Wallah — Cardiac MCQ practice'}),'Nursing Wallah');
assert.equal(videoProvider({title:'Utkarsh Nursing Classes — NORCET'}),'Utkarsh Nursing');
assert.equal(videoProvider({title:'NNL ONE — concept lecture'}),'Nursing Next Live');
assert.equal(videoProvider({title:'Adda247 — clinical practice'}),'Adda247 Nursing');
assert.equal(videoProvider({title:'Mayo Clinic — epilepsy'}),'');
assert.equal(videoProvider({title:'NORCET exam practice'}),'');
assert.equal(chapterStudyPriority['Nursing-Foundations'],'most');
assert.equal(chapterStudyPriority['Anatomy-and-Physiology'],'foundation');
assert.equal(chapterStudyPriority['Not-reviewed'],undefined);
console.log('Coaching-title match and editorial priority are separate from question completion and PYQ provenance.');

// Every actual chapter must have an explicit editorial study priority.
const chapterDirs=require('node:fs').readdirSync(require('node:path').join(__dirname,'../Chapters'),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name).sort();
assert.deepEqual(Object.keys(chapterStudyPriority).sort(),chapterDirs);
assert.deepEqual(priorityNames,{most:'Most important',high:'Very important',important:'Important',foundation:'Basic'});
assert.ok(Object.values(chapterStudyPriority).every(x=>Object.hasOwn(priorityNames,x)));
assert.equal(chapterStudyPriority['Emergency-and-Critical-Care-Nursing'],'most');
console.log('All chapter directories have one plain-English study priority label.');

const {parseVideoDone,validVideoId}=require('./progress.js');
assert.equal(validVideoId('W3PHS7Akq4k'),true);
assert.equal(validVideoId('bad'),false);
assert.deepEqual([...parseVideoDone('["W3PHS7Akq4k","W3PHS7Akq4k","bad",null]')],['W3PHS7Akq4k']);
assert.equal(parseVideoDone('{broken').size,0);
assert.equal(parseVideoDone('{}').size,0);
console.log('Video completion IDs are deduplicated and malformed saved values are safe.');

const {parseVideoRecent}=require('./progress.js');
assert.deepEqual(parseVideoRecent('[{"id":"W3PHS7Akq4k","title":"Neurological practice","kind":"mcq","chapter":"Neurological-System"},{"id":"bad","kind":"theory"}]'),[{id:'W3PHS7Akq4k',title:'Neurological practice',kind:'mcq',chapter:'Neurological-System'}]);
assert.deepEqual(parseVideoRecent('invalid'),[]);

const {uniqueVideoCount,scopedVideoCounts,sectionResourceText}=require('./progress.js');
const videoData={...data,resources:{},videoCatalog:{X:[{id:'W3PHS7Akq4k',kind:'theory',source:t},{id:'W3PHS7Akq4k',kind:'theory',source:p},{id:'A_Y7DtgZbyg',kind:'mcq',source:t},{id:'XRu9B06VJgY',kind:'pyq',source:t}]}};
assert.equal(uniqueVideoCount(videoData.videoCatalog.X,'theory'),1);
assert.deepEqual(scopedVideoCounts(videoData,'Chapters/X/MCQs/'),{theory:0,mcq:1,pyq:0});
assert.deepEqual(scopedVideoCounts(videoData,'Chapters/X/Concepts/'),{theory:1,mcq:0,pyq:0});
assert.deepEqual(inventoryLabelParts('Chapters/X/Concepts/',videoData).map(x=>x.text),['1 YouTube theory lecture']);
assert.equal(sectionResourceText('theory',0,1),'1 YouTube theory lecture');
assert.equal(sectionResourceText('mcq',604,2),'604 available questions · 2 YouTube MCQ practice videos');
assert.equal(sectionResourceText('pyq',0,1),'1 YouTube PYQ discussion video');

const mixedPath='Chapters/X/Concepts/Mixed.md',mixedRecord={path:mixedPath,category:'embedded',slots:40,scoreable:40,questionKeys:['a'],signature:'original'};
const mixedData={...data,chapters:[{id:'X',records:[...data.chapters[0].records,mixedRecord]}],resources:{...data.resources,[mixedPath]:{type:'Mixed theory and MCQ practice',title:'Mixed',slots:40}}};
const {resourceInScope,scopedInventoryRecords}=require('./progress.js');
assert.equal(theoryRecords(mixedData,'Chapters/X/Concepts/').length,1);
assert(!scopedInventoryRecords('Chapters/X/Concepts/',mixedData).some(r=>r.path===mixedPath));
assert(scopedInventoryRecords('Chapters/X/MCQs/',mixedData).some(r=>r.path===mixedPath));
assert(!resourceInScope(mixedPath,'Chapters/Y/MCQs/',mixedData));
const mixedProgress=completionRecords(mixedData).find(r=>r.path===mixedPath);
assert.equal(mixedProgress.kind,'embedded');assert.equal(mixedProgress.signature,'original');assert.equal(mixedProgress.path,mixedPath);
assert(completionState(mixedProgress,{[mixedPath]:{slots:40,signature:'original'}},{banks:{}}).done);
console.log('Mixed concept MCQs correctly scoped with original completion identity retained.');

// Video progress is deduplicated by valid YouTube ID, independent of question history.
const {videoCompletionMetrics}=require('./progress.js');
const videoProgressFixture=[{id:'abcdefghijk',kind:'theory'},{id:'abcdefghijk',kind:'theory'},{id:'abcdefghijk',kind:'mcq'},{id:'12345678901',kind:'mcq'},{id:'invalid',kind:'pyq'}];
assert.deepEqual(videoCompletionMetrics(videoProgressFixture,new Set(['abcdefghijk','ZZZZZZZZZZZ'])),{total:2,completed:1,pending:1,percent:50});
assert.deepEqual(videoCompletionMetrics(videoProgressFixture,new Set(['abcdefghijk']),'theory'),{total:1,completed:1,pending:0,percent:100});
assert.deepEqual(videoCompletionMetrics([],new Set(['abcdefghijk'])),{total:0,completed:0,pending:0,percent:0});

// Video filters keep valid placements and match manual video completion only.
const {filterStudyVideos}=require('./progress.js');
const doneVideos=new Set(['abcdefghijk']);
assert.deepEqual(filterStudyVideos(videoProgressFixture,doneVideos,'pending').map(v=>v.id),['12345678901']);
assert.equal(filterStudyVideos(videoProgressFixture,doneVideos,'done').length,3);
assert.equal(filterStudyVideos(videoProgressFixture,doneVideos,'','nursing','Nursing Foundations').length,4);
assert.equal(filterStudyVideos(videoProgressFixture,doneVideos,'done','unmatched').length,0);
assert.equal(videoCompletionMetrics(filterStudyVideos(videoProgressFixture,doneVideos,'done'),doneVideos).total,1);

// URL status is allowlisted and scoped pending links encode chapter IDs.
const {normalizeVideoStatus,pendingVideoHref}=require('./progress.js');
assert.equal(normalizeVideoStatus('pending'),'pending');assert.equal(normalizeVideoStatus('done'),'done');
for(const value of [null,'all','active','invalid',''])assert.equal(normalizeVideoStatus(value),'');
assert.equal(pendingVideoHref(),'./?progress=1&kind=videos&videoStatus=pending');
assert.equal(pendingVideoHref('A & B'),'./?progress=1&kind=videos&videoStatus=pending&chapter=A%20%26%20B');
