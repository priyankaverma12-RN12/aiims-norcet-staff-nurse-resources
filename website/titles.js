'use strict';
// Stable display metadata only. Never change original file names, Markdown, or question anchors.
// Version registry: keep the original path and bytes for historical attempts.
const historicalBankVersions=Object.freeze({
 "Chapters/Professional-Ethics-Law-and-Informatics/MCQs/08-Electronic-Medication-Administration-and-Barcode-Safety-16-MCQs.md":"Chapters/Professional-Ethics-Law-and-Informatics/MCQs/08-Electronic-Medication-Administration-and-Barcode-Safety-16-MCQs-v2.md",
 "Chapters/Nervous-System/Mock-Tests/Nervous-System-Mock-01-120.md":"Chapters/Nervous-System/Mock-Tests/Nervous-System-Mock-01-120-v2.md",
 "Chapters/Neurological-System/Mock-Tests/Neurological-System-Mock-01-120.md":"Chapters/Neurological-System/Mock-Tests/Neurological-System-Mock-01-120-v2.md",
 "Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-01-120.md":"Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-01-120-v2.md",
 "Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-02-120.md":"Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-02-120-v2.md",
 "Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-03-120.md":"Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-03-120-v2.md",
 "Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-02-120.md":"Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-02-120-v2.md",
 "Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-01-120.md":"Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-01-120-v2.md",
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-01-120.md":"Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-01-120-v2.md",
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-02-120.md":"Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-02-120-v2.md",
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-03-120.md":"Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-03-120-v2.md",
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-04-120.md":"Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-04-120-v2.md",
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-01-120.md":"Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-01-120-v2.md",
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-02-120.md":"Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-02-120-v2.md",
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-03-120.md":"Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-03-120-v2.md",
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-04-120.md":"Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-04-120-v2.md",
 "Chapters/Endocrine-System/Mock-Tests/Endocrine-System-Mock-01-120.md":"Chapters/Endocrine-System/Mock-Tests/Endocrine-System-Mock-01-120-v2.md"
});
// Explicit preserved-objective count for each history-safe successor. Zero means wholly original replacement.
const historicalBankExpectedOverlap=Object.freeze({
 "Chapters/Professional-Ethics-Law-and-Informatics/MCQs/08-Electronic-Medication-Administration-and-Barcode-Safety-16-MCQs.md":13,
 "Chapters/Nervous-System/Mock-Tests/Nervous-System-Mock-01-120.md":0,
 "Chapters/Neurological-System/Mock-Tests/Neurological-System-Mock-01-120.md":0,
 "Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-01-120.md":0,
 "Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-02-120.md":0,
 "Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-03-120.md":0,
 "Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-02-120.md":0,
 "Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-01-120.md":0,
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-01-120.md":0,
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-02-120.md":0,
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-03-120.md":0,
 "Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-04-120.md":0,
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-01-120.md":0,
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-02-120.md":0,
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-03-120.md":0,
 "Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-04-120.md":0,
 "Chapters/Endocrine-System/Mock-Tests/Endocrine-System-Mock-01-120.md":0
});
function successorBankPath(p){return Object.hasOwn(historicalBankVersions,p)?historicalBankVersions[p]:null}
function previousBankPath(p){return Object.keys(historicalBankVersions).find(k=>historicalBankVersions[k]===p)||null}
function cleanTitle(s){
 return String(s||'').replace(/!\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/<[^>]+>/g,'').replace(/[\uFE0E\uFE0F\u200D]/g,'').replace(/\p{Extended_Pictographic}/gu,'').replace(/[*_\x60]/g,'').replace(/\s+/g,' ').trim().replace(/^[\s:—–|]+|[\s:—–|]+$/g,'');
}
function words(s){return String(s||'').replace(/\.md$/i,'').replace(/-/g,' ').replace(/\s+/g,' ').trim()}
function titleCaseFirst(s){return s?s[0].toUpperCase()+s.slice(1):s}
function resourceMeta(p,sourceHeading='',slots=null){
 const parts=p.split('/').filter(Boolean),chapter=words(parts[1]||'Study library'),name=parts.at(-1)||'',folder=parts[2]||'',isFolder=p.endsWith('/'),filename=words(name);
 const sectionNames={'Concepts':'Theory','MCQs':'MCQs','Mock-Tests':'Mock tests','Previous-Year-Questions':'Previous year questions','External-Practice-MCQs':'External Practice Tests','Revision':'Revision','Assets':'Illustrations'};
 let type=sectionNames[folder]||'Study resource',title=cleanTitle(sourceHeading)||filename;
 const draft=/(?:^|[-_ ])draft(?:[-_ .]|$)/i.test(name);
 if(isFolder){title=sectionNames[name]||words(name);type='Resource collection'}
 else if(parts.length===2){title=cleanTitle(sourceHeading)||filename;type='Study index'}
 else if(parts.length===3&&name==='README.md'){title=chapter;type='Chapter overview'}
 else if(name==='README.md'){title=(sectionNames[folder]||words(folder))+' index';type='Resource index'}
 else if(folder==='Concepts'&&name==='Cardiovascular-System-Master-Guide.md'){type='Theory'}
 else if(folder==='Concepts'&&/(?:Cross-Chapter-Allocation)\.md$/i.test(name)){type='Study guide'}
 else if(/(?:[- ]Index|[- ]Plan|[- ]Map|[- ]Register|[- ]Audit|[- ]Guide|[- ]Gaps|References)\.md$/i.test(name)){type=/Audit|Register|Gaps/i.test(name)?'Research and evidence notes':'Study guide'}
 else if(draft){type='Draft question set'}
 else if(folder==='Mock-Tests'||folder==='MCQs'&&/(?:^|[-_ ])mock(?:[-_ .]|\d)/i.test(name)){type='Mock test'}
 else if(folder==='External-Practice-MCQs'){type=/Answer-Companion\.md$/i.test(name)?'Study guide':'Imported practice'}
 else if(folder==='MCQs'&&/imported|uploaded/i.test(name)){type='Imported practice'}
 else if(folder==='MCQs'){type='Topic MCQs'}
 else if(folder==='Previous-Year-Questions'){type='Previous year questions';if(/Reported|Memory-Based|Adaptation/i.test(name+' '+sourceHeading))type='Reported exam practice'}
 else if(folder==='Concepts'){type='Theory'}
 // A Concept folder is not proof that a document is pure theory. Keep original URLs and bank keys.
 if(!isFolder&&folder==='Concepts'&&!draft&&Number.isInteger(slots)&&slots>0)type='Mixed theory and MCQ practice';
 // Remove only mechanical trailing counts, not clinical concepts, exam dates, mock number or status.
 if(!isFolder&&type!=='Chapter overview'&&name!=='README.md'){
  title=title.replace(/(?:\s*[:—–-]\s*|\s+)\d[\d,]*\s+(?:(?:new|original|practice|topic-wise|clinical)\s+)*(?:MCQs?|questions?|slots?)(?:\s+slots?)?(?:\s*\([^)]*\))?$/i,'').replace(/\s*\(\d[\d,]*\s+(?:questions?|MCQs?)\)$/i,'').trim();
  title=title.replace(/\s*[:—–-]\s*(?:Hamara illustrated complete chapter|complete chapter|easy Roman Hinglish notes)\s*$/i,'').trim();
 }
 if(!isFolder&&(!title||/^(?:README|MCQs?|Theory|Notes|Questions|Index|Practice|Mock test|Study resource|Day\s*\d+|(?:Topic[- ]wise )?(?:Practice )?(?:MCQs|Questions))$/i.test(title)))title=filename.replace(/\s+\d[\d,]*\s+(?:MCQs?|questions?|slots?)$/i,'').trim()||chapter;
 // Preserve day labels, question ranges and evidence distinctions; no invented topic names.
 const historical=Boolean(successorBankPath(p)),versioned=Boolean(previousBankPath(p));
 if(historical){type='Historical practice bank';title=title.replace(/\s*\(Historical version\)$/,'')+' (Historical version)';slots=0}
 if(versioned&&!/\(Version 2\)$/.test(title))title+=' (Version 2)';
 title=titleCaseFirst(title);
 const subtitle=[type,Number.isInteger(slots)&&slots>0?slots.toLocaleString('en-IN')+(slots===1?' question':' questions'):''].filter(Boolean).join(' · ');
 return {title,chapter,type,subtitle,sourceTitle:cleanTitle(sourceHeading),draft,historical,slots:Number.isInteger(slots)?slots:null};
}
function logicalResourceFolder(p,meta){return meta?.type==='Mixed theory and MCQ practice'?'MCQs':p.split('/')[2]||''}
if(typeof module!=='undefined')module.exports={logicalResourceFolder,cleanTitle,resourceMeta,successorBankPath,previousBankPath,historicalBankVersions,historicalBankExpectedOverlap};
