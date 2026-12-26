'use strict';const assert=require('node:assert/strict'),x=require('./learning-insights.js');
const p='Chapters/Nursing-Foundations/MCQs/A.md',q='Chapters/Nursing-Foundations/MCQs/B.md',old='Chapters/Nursing-Foundations/MCQs/Archived.md';
const keys=['a','b','c','d','e','f'];
const metrics={chapters:[{records:[{path:p,scoreable:6,questionKeys:keys,category:'mcq'},{path:q,scoreable:6,questionKeys:keys,category:'mcq'}]}]};
const routine={days:{'2026-12-23':{[p]:['a']},'2026-12-24':{[p]:['a']},'2026-12-25':{[p]:['a','b','c','d','e','e','stale']}},banks:{[p]:{questions:{a:{due:'2026-12-24'},stale:{due:'2026-12-24'}}}}};
assert.deepEqual(x.studyStreak(routine,'2026-12-26'),{current:3,longest:3,activeToday:false});
assert.equal(x.studyStreak(routine,'2026-12-27').current,0);
assert.deepEqual(x.chooseChallenge(metrics,routine,'2026-12-25',{day:'2026-12-25',path:p}),{day:'2026-12-25',path:p,checked:5,target:5});
const outcomes=new Map([[p,new Map([['a','correct'],['b','incorrect'],['c','incorrect'],['d','correct'],['e','incorrect'],['stale','correct']])],[old,new Map([['a','correct']])]]);
const rows=x.chapterRows(metrics,routine,outcomes,[{path:p,fingerprint:'a',durationMs:10000,outcome:'correct'},{path:p,fingerprint:'b',durationMs:null,outcome:'incorrect'},{path:p,fingerprint:'stale',durationMs:100000,outcome:'correct'},{path:old,fingerprint:'a',durationMs:20000,outcome:'correct'}],'2026-12-25');
assert.equal(rows.length,1);assert.equal(rows[0].attempted,5);assert.equal(rows[0].accuracy,40);assert.equal(rows[0].due,1);assert.equal(rows[0].timed,1);assert.equal(rows[0].averageMs,10000);
assert.equal(x.timingLabel(null),'Not recorded');assert.equal(x.timingLabel(62000),'1m 2s');assert.equal(x.timingLabel(0),'0s');
assert.equal(x.chapterRows(metrics,routine,outcomes,[],'2026-12-25')[0].averageMs,null);
console.log('Learning insights tests passed');

const concept='Chapters/Nursing-Foundations/Concepts/01-Clinical-Judgment.md', practice='Chapters/Nursing-Foundations/MCQs/01-Clinical-Judgment-20-MCQs.md';const res={resources:{[concept]:{type:'Theory',title:'Clinical judgment'},[practice]:{title:'Clinical judgment practice questions'}}};assert.equal(x.conceptForTopic(res,practice),concept);assert.equal(x.conceptForTopic({...res,resources:{...res.resources,[concept]:{type:'Study guide',title:'Clinical judgment'}}},practice),null);
const gk='Chapters/General-Knowledge-and-Aptitude/MCQs/General.md';assert.equal(x.chooseChallenge({chapters:[{records:[{path:gk,category:'mcq',scoreable:6,questionKeys:keys}]}]},routine,'2026-12-25',null),null);
const paper={path:'Mock-Tests/A.md',profile:'norcet-mains-practice',slots:160,scoreable:160,signature:'new'};const st={getItem:()=>JSON.stringify([{signature:'old',finishedAt:4,subjects:[{chapter:'A',correct:99,wrong:0,skipped:0}]},{signature:'new',finishedAt:3,subjects:[{chapter:'A',correct:3,wrong:1,skipped:1,activeMs:6000,activeMsPartial:true}]}])};assert.deepEqual(x.masterSubjects({masterSeries:{records:[paper]}},st),[{chapter:'A',correct:3,wrong:1,skipped:1,activeMs:6000,partial:true}]);