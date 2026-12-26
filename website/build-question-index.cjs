'use strict';
// Generated presentation index, not a new source of questions or answer keys.
// Canonical Markdown, original paths and the existing scoring parser remain authoritative.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseBank,bankSignature,questionDifficulty}=require('./quiz.js');
const {practiceKey}=require('./routine.js');
const site=__dirname,cache=path.join(site,'source-cache'),out=path.join(site,'question-index');
const data=JSON.parse(fs.readFileSync(path.join(site,'study-metrics.json'),'utf8'));
assert.equal(data.schema,1,'Expected existing study metrics schema');
assert.match(data.sourceCommit,/^[a-f0-9]{40}$/,'Missing exact source commit');
function topicFor(q,fallback){
 const match=String(q.extra||'').match(/^\s*(?:[-*]\s+)?(?:\*\*|__)?Topic(?:\*\*|__)?\s*:\s*(.+)$/im);
 return match?match[1].replace(/^(?:\*\*|__)\s*|(?:\*\*|__)$/g,'').trim()||fallback:fallback;
}
function activeSection(record,meta){
 // Keep mocks (timed exams) and imported tests separate. Mixed concept banks
 // already belong to MCQ practice according to the site catalogue.
 if(record.category==='pyq')return 'pyq';
 if(record.category==='mcq'||meta?.type==='Mixed theory and MCQ practice')return 'mcq';
 return null;
}
function bankIndex(record,chapter,meta){
 assert(record.path.startsWith('Chapters/'+chapter+'/'),'Cross-chapter source: '+record.path);
 assert(/\.md$/i.test(record.path)&&!/[?#%\\\u0000-\u001f]/.test(record.path)&&!record.path.split('/').some(x=>x==='..'||x==='.'),'Unsafe source: '+record.path);
 assert(meta&&!meta.draft&&meta.type!=='Draft question set','Draft record must never appear in presentation index');
 const source=path.resolve(cache,record.path);
 assert(source.startsWith(path.resolve(cache)+path.sep),'Source escapes published cache');
 assert(!fs.lstatSync(source).isSymbolicLink(),'Unexpected symbolic source');
 const items=parseBank(fs.readFileSync(source,'utf8')).items;
 assert.equal(items.length,record.scoreable,'Parser count mismatch: '+record.path);
 assert.equal(bankSignature(items),record.signature,'Bank signature mismatch: '+record.path);
 assert.deepEqual(items.map(practiceKey),record.questionKeys,'Question fingerprint mismatch: '+record.path);
 // Only search/display metadata here. Options, answer keys and detailed
 // explanations come lazily from the original source-cache bank on demand.
 return {path:record.path,title:record.title,category:record.category,slots:record.slots,scoreable:record.scoreable,signature:record.signature,questions:items.map((q,index)=>({id:q.id,fingerprint:practiceKey(q),position:index+1,stem:q.stem,topic:topicFor(q,record.title),difficulty:questionDifficulty(q)}))};
}
function sectionSummary(records){
 const slots=records.reduce((n,r)=>n+r.slots,0),scoreable=records.reduce((n,r)=>n+r.scoreable,0);
 assert.equal(scoreable,records.reduce((n,r)=>n+r.questions.length,0));
 return {banks:records.length,slots,scoreable,sourceOnlySlots:Math.max(0,slots-scoreable)};
}
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const manifest={schema:1,sourceCommit:data.sourceCommit,chapters:[]};
for(const chapter of data.chapters){
 assert.match(chapter.id,/^[A-Za-z0-9-]+$/,'Unsafe chapter id');
 const sections={mcq:[],pyq:[]};
 const seen=new Set();
 for(const r of chapter.records){
  const meta=data.resources[r.path],section=activeSection(r,meta);
  if(!section)continue;
  assert(!seen.has(r.path),'Duplicate source identity: '+r.path);
  seen.add(r.path);
  sections[section].push(bankIndex(r,chapter.id,meta));
 }
 const summary=Object.fromEntries(Object.entries(sections).map(([kind,records])=>[kind,sectionSummary(records)]));
 assert.equal(summary.pyq.slots,chapter.totals.pyq,'PYQ source slot mismatch for '+chapter.id);
 assert.equal(summary.pyq.scoreable,chapter.records.filter(r=>r.category==='pyq').reduce((n,r)=>n+r.scoreable,0),'PYQ scoreable mismatch');
 const filename=chapter.id+'.json',index={schema:1,sourceCommit:data.sourceCommit,chapter:chapter.id,sections,summary};
 fs.writeFileSync(path.join(out,filename),JSON.stringify(index));
 manifest.chapters.push({id:chapter.id,path:filename,summary});
}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest));
console.log('QUESTION PRESENTATION INDEX:',JSON.stringify({chapters:manifest.chapters.length,mcqScoreable:manifest.chapters.reduce((n,c)=>n+c.summary.mcq.scoreable,0),pyqScoreable:manifest.chapters.reduce((n,c)=>n+c.summary.pyq.scoreable,0)}));
