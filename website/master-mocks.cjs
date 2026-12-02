'use strict';
// Independent root master paper admission. Integration deliberately separate from existing chapter inventory.
// Structural checks do not establish clinical correctness or semantic uniqueness.
const PROFILE=Object.freeze({"id":"norcet-prelims-practice","questions":100,"nursing":80,"general":20,"minutes":90,"sections":5,"sectionQuestions":20,"sectionMinutes":18,"penalty":0.3333333333333333});
const GK="General-Knowledge-and-Aptitude";
function masterPaperNumber(rel){
 const match=/^Mock-Tests\/NORCET-12-Staff-Nurse-Test-Series-(\d{3})-100\.md$/.exec(rel);
 if(!match)return null;
 const n=Number(match[1]);return n>=1&&n<=100?n:null;
}

function normalizedStem(s){
 return String(s).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
}

function buildMasterCatalog(files,chapterIds,reviewedDigests,helpers,existingStems=[]){
 // Approved digest must come from a separate reviewed release manifest, never from paper text.
 const {parseBank,countSlots,questionDifficulty,practiceKey,bankSignature,digest}=helpers;
 if(chapterIds.length!==36||new Set(chapterIds).size!==36||!chapterIds.includes(GK))throw Error("Expected existing 36 curriculum scopes");
 const known=new Set(chapterIds),seen=new Set(existingStems.map(normalizedStem)),records=[],held=[];
 const approved=Object.keys(reviewedDigests);
 const eligible=files.filter(f=>masterPaperNumber(f.path)!==null);
 if(new Set(eligible.map(f=>f.path)).size!==eligible.length)throw Error("Duplicate paper path");
 for(const rel of approved)if(!eligible.some(f=>f.path===rel))throw Error("Approved paper missing or invalid: "+rel);
 for(const {path,markdown} of eligible.sort((a,b)=>masterPaperNumber(a.path)-masterPaperNumber(b.path))){
  if(!Object.hasOwn(reviewedDigests,path)){held.push({path,reason:"Not released"});continue}
  const fail=reason=>{throw Error(path+": "+reason)};
  if(!/^[a-f0-9]{64}$/.test(reviewedDigests[path])||digest(markdown)!==reviewedDigests[path])fail("Reviewed digest mismatch");
  const bank=parseBank(markdown);
  if(bank.total!==100||bank.items.length!==100||bank.rejected.length||countSlots(markdown)!==100)fail("Expected 100 scoreable questions");
  const coverage=Object.fromEntries(chapterIds.map(id=>[id,0])),difficulty={easy:0,medium:0,difficult:0};
  const keys=[],paperStems=new Set();
  for(const [i,q] of bank.items.entries()){
   if(Number(q.id.split("-")[0])!==i+1)fail("Nonsequential question number");
   if(q.options.length!==4||q.options.some(o=>!String(o).trim())||new Set(q.options.map(normalizedStem)).size!==4||!["A","B","C","D"].includes(q.key))fail("Invalid answer choices");
   const matches=[...q.extra.matchAll(/^\s*(?:\*\*)?Chapter(?:\*\*)?\s*:\s*(?:\*\*)?\s*([A-Za-z0-9-]+)\s*$/gm)];
   if(matches.length!==1||!known.has(matches[0][1]))fail("Missing or unknown primary chapter");
   coverage[matches[0][1]]++;
   const d=questionDifficulty(q);if(!Object.hasOwn(difficulty,d))fail("Missing difficulty");difficulty[d]++;
   const rationale=[...q.explanation.matchAll(/^\s*[-*]\s+(?:\*\*)?([A-D])[.)](?:\*\*)?\s+\S/gm)];
   if(rationale.map(m=>m[1]).join("")!=="ABCD")fail("Four separate rationales required");
   const stem=normalizedStem(q.stem);if(!stem||seen.has(stem)||paperStems.has(stem))fail("Duplicate normalized stem");
   paperStems.add(stem);keys.push(practiceKey(q));
  }
  if(coverage[GK]!==20||Object.values(coverage).some(n=>n===0))fail("Expected 80 nursing, 20 general and every chapter");
  if(difficulty.easy!==35||difficulty.medium!==50||difficulty.difficult!==15)fail("Expected 35 easy, 50 medium, 15 difficult");
  if(new Set(keys).size!==100)fail("Duplicate question fingerprint");
  for(const stem of paperStems)seen.add(stem);
  records.push({path,title:"NORCET 12 / Staff Nurse — Test Series "+String(masterPaperNumber(path)).padStart(3,"0"),category:"mock",slots:100,scoreable:100,questionKeys:keys,signature:bankSignature(bank.items),profile:PROFILE.id,coverage,difficulty});
 }
 return {profile:PROFILE,records,held,slots:records.reduce((n,r)=>n+r.slots,0),banks:records.length};
}

function activeMasterSection(startMs,nowMs){
 if(!Number.isFinite(startMs)||!Number.isFinite(nowMs)||nowMs<startMs)throw Error("Invalid clock");
 const n=Math.floor((nowMs-startMs)/(PROFILE.sectionMinutes*60000));
 if(n>=PROFILE.sections)return null;
 return {index:n,first:n*PROFILE.sectionQuestions,lastExclusive:(n+1)*PROFILE.sectionQuestions,deadline:startMs+(n+1)*PROFILE.sectionMinutes*60000};
}
module.exports={PROFILE,masterPaperNumber,normalizedStem,buildMasterCatalog,activeMasterSection};
