'use strict';
const assert=require('node:assert/strict');
const {resourceMeta}=require('./titles.js');
let m=resourceMeta('Chapters/Respiratory-System/MCQs/Day-01-Complete-Respiratory-Anatomy-Physiology.md','📝 Day 1 — Respiratory Anatomy & Physiology: 44 Practice MCQ slots (including revision overlaps)',44);
assert.equal(m.title,'Day 1 — Respiratory Anatomy & Physiology');assert.equal(m.subtitle,'Topic MCQs · 44 questions');
m=resourceMeta('Chapters/Nursing-Foundations/MCQs/01-Nursing-Process-and-Clinical-Judgment-20-MCQs.md','Nursing process and clinical judgment — 20 original MCQs',20);assert.equal(m.title,'Nursing process and clinical judgment');
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-01-120.md','Nursing Foundations — Mock Test 1 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 1 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-01-120-v2.md','Nursing Foundations — Mock Test 1 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 1 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-02-120.md','Nursing Foundations — Mock Test 2 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 2 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-02-120-v2.md','Nursing Foundations — Mock Test 2 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 2 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-03-120.md','Nursing Foundations — Mock Test 3 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 3 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-03-120-v2.md','Nursing Foundations — Mock Test 3 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 3 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-04-120.md','Nursing Foundations — Mock Test 4 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 4 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Nursing-Foundations/Mock-Tests/Nursing-Foundations-Mock-04-120-v2.md','Nursing Foundations — Mock Test 4 (120 questions)',120);assert.equal(m.title,'Nursing Foundations — Mock Test 4 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-02-120.md','Anatomy and Physiology — Mock Test 2 (120 questions)',120);assert.equal(m.title,'Anatomy and Physiology — Mock Test 2 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-02-120-v2.md','Anatomy and Physiology — Mock Test 2 (120 questions)',120);assert.equal(m.title,'Anatomy and Physiology — Mock Test 2 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-03-120.md','Anatomy and Physiology — Mock Test 3 (120 questions)',120);assert.equal(m.title,'Anatomy and Physiology — Mock Test 3 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-03-120-v2.md','Anatomy and Physiology — Mock Test 3 (120 questions)',120);assert.equal(m.title,'Anatomy and Physiology — Mock Test 3 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-04-120.md','Anatomy and Physiology — Mock Test 4 (120 questions)',120);assert.equal(m.title,'Anatomy and Physiology — Mock Test 4 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Anatomy-and-Physiology/Mock-Tests/Anatomy-and-Physiology-Mock-04-120-v2.md','Anatomy and Physiology — Mock Test 4 (120 questions)',120);assert.equal(m.title,'Anatomy and Physiology — Mock Test 4 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-01-120.md','Respiratory System — 120-question chapter mock 1',120);assert.equal(m.title,'Respiratory System — 120-question chapter mock 1 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-01-120-v2.md','Respiratory System — Mock Test 1 (120 questions)',120);assert.equal(m.title,'Respiratory System — Mock Test 1 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-02-120.md','Respiratory System — 120-question chapter mock 2',120);assert.equal(m.title,'Respiratory System — 120-question chapter mock 2 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Respiratory-System/Mock-Tests/Respiratory-System-Mock-02-120-v2.md','Respiratory System — Mock Test 2 (120 questions)',120);assert.equal(m.title,'Respiratory System — Mock Test 2 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-01-120.md','Cardiovascular System — 120-question chapter mock 1',120);assert.equal(m.title,'Cardiovascular System — 120-question chapter mock 1 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Cardiovascular-System/Mock-Tests/Cardiovascular-System-Mock-01-120-v2.md','Cardiovascular System — Mock Test 01 (120 questions)',120);assert.equal(m.title,'Cardiovascular System — Mock Test 01 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Eye-and-ENT-Nursing/Mock-Tests/Mock-02-Original-Only-Draft-Q001-Q010.md','Eye and ENT Mock 02 — original-only draft Q001–Q010',10);assert(m.draft);assert.equal(m.type,'Draft question set');assert(m.title.includes('Q001–Q010'));
m=resourceMeta('Chapters/Respiratory-System/Previous-Year-Questions/Day-03-Reported-Nursing-Exam-Questions.md','Day 3 — Reported Nursing Exam Questions',4);assert.equal(m.type,'Reported exam practice');
assert.equal(resourceMeta('Chapters/Respiratory-System/README.md','🫁 Respiratory System — Hamara Illustrated Complete Chapter').title,'Respiratory System');
assert.equal(resourceMeta('Chapters/Renal-and-Urinary-System/Concepts/').title,'Theory');
console.log('Consistent title, resource type, draft status and topic preservation tests passed.');

for(const [folder,title] of [['Concepts','Theory'],['MCQs','MCQs'],['Mock-Tests','Mock tests'],['Previous-Year-Questions','Previous year questions'],['Revision','Revision']]){
 assert.equal(resourceMeta('Chapters/Example/'+folder+'/').title,title);
 assert.equal(resourceMeta('Chapters/Example/'+folder+'/').type,'Resource collection');
}
assert.equal(resourceMeta('Chapters/Example/MCQs/Asthma-30-MCQs.md','MCQs',30).title,'Asthma');
assert.equal(resourceMeta('Chapters/NORCET-Full-Chapter-Index.md','NORCET Full Chapter Index').type,'Study index');
console.log('Folder names and generic heading fallbacks passed.');

const mixedPath='Chapters/Cardiovascular-System/Concepts/Cardiovascular-System-Master-Guide.md';
assert.equal(resourceMeta(mixedPath,'Cardiovascular System — Master Study Guide',0).type,'Theory');
const mixedMeta=resourceMeta(mixedPath,'Cardiovascular System — Master Study Guide',40);
assert.equal(mixedMeta.type,'Mixed theory and MCQ practice');
assert.equal(require('./titles.js').logicalResourceFolder(mixedPath,mixedMeta),'MCQs');
assert.equal(resourceMeta('Chapters/Cardiovascular-System/Concepts/Extra-High-Yield-Concepts-and-MCQs.md','Extra high-yield concepts',40).type,'Mixed theory and MCQ practice');
assert.equal(resourceMeta('Chapters/X/Concepts/Lecture.md','Lecture',0).type,'Theory');
assert.equal(resourceMeta('Chapters/Endocrine-System/Concepts/Endocrine-System-Master-Guide.md','Complete Concepts Index').type,'Study guide');
assert.equal(resourceMeta('Chapters/Nursing-Foundations/Concepts/05-IPC-Cross-Chapter-Allocation.md','Legacy allocation').type,'Study guide');

assert.equal(resourceMeta('Chapters/Respiratory-System/External-Practice-MCQs/').title,'External Practice Tests');
assert.equal(resourceMeta('Chapters/Respiratory-System/External-Practice-MCQs/README.md').type,'Resource index');
assert.equal(resourceMeta('Chapters/Respiratory-System/External-Practice-MCQs/Respiratory-High-Yield-External-Test-03-30.md','Respiratory high-yield practice',30).type,'Imported practice');
assert.equal(resourceMeta('Chapters/Respiratory-System/External-Practice-MCQs/New-Heights-Academy-External-Test-02-50-Answer-Companion.md','Answer companion',0).type,'Study guide');

m=resourceMeta('Chapters/Endocrine-System/Mock-Tests/Endocrine-System-Mock-01-120.md','Endocrine System — Mock Test 1 (120 questions)',120);assert.equal(m.title,'Endocrine System — Mock Test 1 (Historical version)');assert.equal(m.type,'Historical practice bank');assert.equal(m.slots,0);
m=resourceMeta('Chapters/Endocrine-System/Mock-Tests/Endocrine-System-Mock-01-120-v2.md','Endocrine System — Mock Test 1 (120 questions)',120);assert.equal(m.title,'Endocrine System — Mock Test 1 (Version 2)');assert.equal(m.type,'Mock test');assert.equal(m.slots,120);
m=resourceMeta('Chapters/Endocrine-System/MCQs/Endocrine-Retained-63-MCQs.md','Endocrine System — 63 retained revision practice questions',63);assert.equal(m.type,'Topic MCQs');assert.equal(m.slots,63);
