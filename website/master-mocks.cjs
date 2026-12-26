'use strict';
// Independent root master paper admission. Integration deliberately separate from existing chapter inventory.
// Structural checks do not establish clinical correctness or semantic uniqueness.
const PROFILE=Object.freeze({"id":"norcet-prelims-practice","questions":100,"nursing":80,"general":20,"minutes":90,"sections":5,"sectionQuestions":20,"sectionMinutes":18,"penalty":0.3333333333333333});
const MAINS_PROFILE=Object.freeze({id:"norcet-mains-practice",questions:160,nursing:160,general:0,minutes:180,sections:4,sectionQuestions:40,sectionMinutes:45,penalty:1/3});
const PROFILES=Object.freeze({[PROFILE.id]:PROFILE,[MAINS_PROFILE.id]:MAINS_PROFILE});
const GK="General-Knowledge-and-Aptitude";
function masterPaperProfile(rel){
 if(masterPaperNumber(rel)!==null)return PROFILE;
 const match=/^Mock-Tests\/NORCET-Mains-Test-Series-(\d{3})-160\.md$/.exec(rel);
 if(!match)return null;
 const n=Number(match[1]);return n>=1&&n<=100?MAINS_PROFILE:null;
}
function seriesNumber(rel){const p=masterPaperProfile(rel);return p?Number(rel.match(/-(\d{3})-\d+\.md$/)[1]):null;}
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
 const eligible=files.filter(f=>masterPaperProfile(f.path)!==null);
 if(new Set(eligible.map(f=>f.path)).size!==eligible.length)throw Error("Duplicate paper path");
 for(const rel of approved)if(!eligible.some(f=>f.path===rel))throw Error("Approved paper missing or invalid: "+rel);
 for(const {path,markdown} of eligible.sort((a,b)=>masterPaperProfile(a.path).id.localeCompare(masterPaperProfile(b.path).id)||seriesNumber(a.path)-seriesNumber(b.path))){
  if(!Object.hasOwn(reviewedDigests,path)){held.push({path,reason:"Not released"});continue}
  const fail=reason=>{throw Error(path+": "+reason)};
  if(!/^[a-f0-9]{64}$/.test(reviewedDigests[path])||digest(markdown)!==reviewedDigests[path])fail("Reviewed digest mismatch");
  const profile=masterPaperProfile(path),isMains=profile===MAINS_PROFILE;
  const bank=parseBank(markdown);
  if(bank.total!==profile.questions||bank.items.length!==profile.questions||bank.rejected.length||countSlots(markdown)!==profile.questions)fail("Expected "+profile.questions+" scoreable questions");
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
  if(coverage[GK]!==profile.general||Object.entries(coverage).some(([id,n])=>id!==GK&&n===0))fail(isMains?"Expected 160 nursing, no general and every nursing chapter":"Expected 80 nursing, 20 general and every chapter");
  const expected=isMains?{easy:48,medium:80,difficult:32}:{easy:35,medium:50,difficult:15};
  if(Object.entries(expected).some(([k,n])=>difficulty[k]!==n))fail("Expected "+expected.easy+" easy, "+expected.medium+" medium, "+expected.difficult+" difficult");
  if(new Set(keys).size!==profile.questions)fail("Duplicate question fingerprint");
  for(const stem of paperStems)seen.add(stem);
  records.push({path,title:(isMains?"NORCET Mains — Full Mock ":"NORCET 12 / Staff Nurse — Test Series ")+String(seriesNumber(path)).padStart(3,"0"),number:seriesNumber(path),category:"mock",slots:profile.questions,scoreable:profile.questions,questionKeys:keys,signature:bankSignature(bank.items),profile:profile.id,coverage,difficulty});
 }
 return {profile:PROFILE,profiles:PROFILES,records,held,slots:records.reduce((n,r)=>n+r.slots,0),banks:records.length};
}

function activeMasterSection(startMs,nowMs,profile=PROFILE){
 if(!Object.values(PROFILES).includes(profile))throw Error("Unknown exam profile");
 if(!Number.isFinite(startMs)||!Number.isFinite(nowMs)||nowMs<startMs)throw Error("Invalid clock");
 const n=Math.floor((nowMs-startMs)/(profile.sectionMinutes*60000));
 if(n>=profile.sections)return null;
 return {index:n,first:n*profile.sectionQuestions,lastExclusive:(n+1)*profile.sectionQuestions,deadline:startMs+(n+1)*profile.sectionMinutes*60000};
}
module.exports={PROFILE,MAINS_PROFILE,PROFILES,masterPaperNumber,masterPaperProfile,seriesNumber,normalizedStem,buildMasterCatalog,activeMasterSection};
