'use strict';
const assert=require('node:assert/strict');
const {parseBank,scoreBank,bankSignature,validateAttempt}=require('./quiz.js');
const q=(n,key,opts='A. alpha\nB. beta\nC. gamma\nD. delta',hint='')=>`### Q${n}. Example ${n}?\n${opts}\n${hint}<details><summary>Answer</summary>\n\n**Correct answer: ${key}. Explanation**\n\nOriginal rationale.\n</details>\n`;
const md=q(1,'A')+q(2,'B','- **A.** alpha\n- **B.** beta\n- **C.** gamma\n- **D.** delta','<details><summary>Hint</summary>Only a hint.</details>\n')+q(3,'D');
const bank=parseBank(md);
assert.equal(bank.items.length,3);
assert.equal(bank.items[1].key,'B');
assert(!bank.items[1].explanation.includes('Only a hint'));
assert.deepEqual(scoreBank(bank.items,{'1-0':'A','2-1':'D'},0),{correct:1,wrong:1,skipped:1,score:1,total:3});
assert(Math.abs(scoreBank(bank.items,{'1-0':'A','2-1':'D'},1/3).score-2/3)<1e-10);
assert.equal(parseBank(q(1,'A','A. alpha\nB. beta\nD. delta')).items.length,0);
assert.equal(parseBank(q(1,'A','A. alpha\ncontinued option\nB. beta\nC. gamma\nD. delta')).items.length,0);
assert.equal(parseBank(q(1,'A').replace('Original rationale.','**Correct answer: C. Contradiction**')).items.length,0);
console.log('All quiz parser and scoring regression tests passed.');

const saved={signature:bankSignature(bank.items),deadline:Date.now()+60000,penalty:1/3,at:1,finished:false,selected:{'1-0':'A','2-1':'D'}};
assert.deepEqual(validateAttempt(saved,bank.items),saved);
assert.equal(validateAttempt({...saved,selected:{'1-0':'E'}},bank.items),null);
assert.equal(validateAttempt({...saved,selected:{'missing':'A'}},bank.items),null);
assert.equal(validateAttempt({...saved,at:3},bank.items),null);
assert.equal(validateAttempt({...saved,deadline:NaN},bank.items),null);
assert.equal(validateAttempt({...saved,penalty:1},bank.items),null);
assert.equal(validateAttempt(saved,parseBank(md.replace('Example 1?','Updated question?')).items),null);
assert.deepEqual(validateAttempt({...saved,finished:true},bank.items),{...saved,finished:true});
console.log('Saved-attempt validation tests passed.');

const {resultMetrics,answerStatus}=require('./quiz.js');
const result=resultMetrics(bank.items,{'1-0':'A','2-1':'D'},1/3);
assert.equal(result.answered,2);assert.equal(result.accuracy,50);assert(Math.abs(result.percentage-100*result.score/3)<1e-10);
assert.equal(resultMetrics(bank.items,{},1/3).accuracy,null);
assert.equal(resultMetrics(bank.items,{'1-0':'B'},1/3).percentage<0,true);
assert.equal(answerStatus(bank.items[0],{'1-0':'A'}),'correct');
assert.equal(answerStatus(bank.items[0],{'1-0':'B'}),'incorrect');
assert.equal(answerStatus(bank.items[0],{}),'skipped');
assert.equal(bank.items[0].explanation,'**Correct answer: A. Explanation**\n\nOriginal rationale.');
console.log('Results, classification and original rationale preservation tests passed.');

const {performanceFeedback}=require('./quiz.js');
for(const [score,level,celebrate] of [[100,'perfect',true],[80,'strong',true],[79.9,'good',false],[60,'good',false],[59.9,'developing',false],[40,'developing',false],[39.9,'review',false],[20,'review',false],[0,'review',false],[-5,'review',false]]){const f=performanceFeedback(score);assert.equal(f.level,level);assert.equal(f.celebrate,celebrate);assert(f.greeting&&f.advice)}
console.log('Score-based learning and exam feedback boundaries passed.');

// Legacy attempts explicitly without deductions must remain valid after the new default.
assert.deepEqual(validateAttempt({...saved,penalty:0},bank.items),{...saved,penalty:0});


const {questionDifficulty,difficultyCounts,filterDifficulty,historyRow,saveHistoryRow,readHistoryRows,weakTopicRows}=require('./quiz.js');
const levels=['**Difficulty:** Easy','Difficulty: 🟡 Medium','Difficulty: Hard','No label'].map((x,i)=>({...bank.items[0],id:String(i),extra:x}));
assert.deepEqual(difficultyCounts(levels),{all:4,easy:1,medium:1,difficult:1,unknown:1});
assert.equal(filterDifficulty(levels,'medium')[0].id,'1');
assert.equal(questionDifficulty({extra:'This is an easy question.'}),'unknown');
const p='Chapters/Test/MCQs/Example.md',m=new Map(),store={get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
const first=historyRow(p,'first','timed',bank.items,{'1-0':'A'},1/3,null);
assert(saveHistoryRow(first,store));assert(saveHistoryRow({...first,score:999},store));
assert(saveHistoryRow(historyRow(p,'second','learning',bank.items,{'1-0':'A','2-1':'B'},0,123),store));
assert.deepEqual(readHistoryRows(store).map(x=>x.score),[2,1]);
assert.equal(saveHistoryRow(first,{getItem(){throw Error('storage unavailable')} }),false);
const outcomes={'2026-11-30':{[p]:{a:'correct',b:'incorrect',c:'incorrect',d:'incorrect',e:'incorrect',f:'skipped'}},'2026-12-01':{[p]:{b:'correct',c:'skipped'}}};
assert.deepEqual(weakTopicRows({outcomes,banks:{}}),[{path:p,attempted:5,correct:2,accuracy:40}]);
assert.equal(weakTopicRows({outcomes,banks:{}},6).length,0);
console.log('Difficulty, additive test history and weak topic checks passed.');

// The displayed clock always follows the deadline, not navigation or interval tick counts.
const {timedClock}=require('./quiz.js');
assert.deepEqual(timedClock(600000,600000,0),{seconds:600,text:'10:00',percent:100,urgency:'normal'});
assert.deepEqual(timedClock(600000,600000,300000),{seconds:300,text:'5:00',percent:50,urgency:'urgent'});
assert.deepEqual(timedClock(600000,600000,540000),{seconds:60,text:'1:00',percent:10,urgency:'critical'});
assert.equal(timedClock(600000,600000,599999).text,'0:01');
assert.deepEqual(timedClock(600000,600000,600001),{seconds:0,text:'0:00',percent:0,urgency:'critical'});
assert.equal(timedClock(600000,300000,0).percent,100);
assert.equal(timedClock(600000,undefined,300000).percent,100);
console.log('Canonical timed clock, ring fill and urgency states passed.');

assert.equal(historyRow(p,'elapsed','timed',bank.items,{'1-0':'A'},0,3000,2000).elapsedMs,2000);
assert.equal(Object.hasOwn(historyRow(p,'legacy','timed',bank.items,{'1-0':'A'},0,null),'elapsedMs'),false);
require('./timing.test.cjs');

// Run the root master-paper regression with the existing required quiz test entry point.
require('./master-mocks.test.cjs');
