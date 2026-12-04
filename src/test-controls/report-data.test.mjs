import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
async function load(file){const source=ts.transpileModule(fs.readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)}
const {seed,demoRows,NOW,migrateDemoSchedules,tickAttempts}=await load('./model.ts');
const {questions,response,studentResult,questionResult,tierMatches,matchesProgress,resultTiers,scorecardResult,resultAtDueDate,reportAttempt,customDemoRows,customProgress}=await load('./report-data.ts');
assert.equal(questions.length,15);
for(const s of seed){const r=studentResult(s);assert.ok(r.earned<=r.available);assert.equal(r.answered,Math.floor(s.progress/100*15));assert.equal(resultTiers.filter(t=>tierMatches(r.percent,t)).length,1);if(!s.progress){assert.equal(r.percent,null);assert.ok(questions.every(q=>response(s,q).outcome==='Not started'))}}
for(const q of questions){const r=questionResult(seed,q);assert.equal(Object.values(r.counts).reduce((a,b)=>a+b,0),seed.length);assert.equal(r.participation,seed.length-r.counts['Not started']);assert.equal(questionResult([],q).percent,null)}
assert.equal(studentResult({...seed[0],progress:0,version:2}).percent,null);
assert.equal(matchesProgress(25,{condition:'Less than',amount:25}),false);
assert.equal(matchesProgress(25,{condition:'At most',amount:25}),true);
assert.equal(matchesProgress(100,{condition:'Exactly',amount:100}),true);
assert.equal(tierMatches(null,'0–24%'),false);
assert.equal(tierMatches(0,'0–24%'),true);
assert.equal(tierMatches(100,'80–99%'),false);
console.log('Report counts, result bands, fresh attempts and progress boundaries passed.');

const partial={...seed[0],progress:40,status:'Paused'};
const due=new Date(partial.due).getTime();
const before=scorecardResult(partial,due-1);
const after=scorecardResult(partial,due);
assert.equal(before.stage,'Before due date');
assert.equal(after.stage,'After due date');
assert.equal(before.available,7);
assert.equal(after.available,25);
assert.equal(before.earned,after.earned);
assert.equal(after.percent,Math.round(after.earned/25*100));
assert.equal(before.unattempted,9);
assert.equal(scorecardResult({...partial,status:'Completed'},due-1).stage,'Closed');
assert.equal(scorecardResult(partial,due-1,'Closed').available,25);
assert.equal(scorecardResult({...partial,progress:0},due-1).percent,null);
assert.equal(scorecardResult({...partial,progress:0},due).percent,0);
assert.equal(partial.status,'Paused');
console.log('Scorecard date boundary, denominators, completion and previews passed.');

const practice = {...partial, reportMode:'custom', accuracy:4};
assert.equal(resultAtDueDate(practice,due-1),null);
const [snapshot] = tickAttempts([practice],due);
const saved = resultAtDueDate(snapshot,due);
assert.equal(saved,scorecardResult(practice,due).percent);
const [improved] = tickAttempts([{...snapshot,progress:100,accuracy:10}],due+1000);
assert.equal(resultAtDueDate(improved,due+1000),saved);
assert.ok(scorecardResult(improved,due+1000).percent>saved);
assert.equal(resultAtDueDate({...snapshot,dueProgress:0},due),null);

const expiredResults=demoRows('After expiry').map(s=>scorecardResult(s,NOW));
assert.ok(expiredResults.some(r=>r.percent===100));
assert.ok(expiredResults.some(r=>r.percent>=80&&r.percent<100));
assert.ok(expiredResults.some(r=>r.percent>=50&&r.percent<80));
assert.ok(expiredResults.some(r=>r.percent<50));
assert.ok(expiredResults.every(r=>r.stage==='Closed'&&r.available===25));
const pausedExpired={...demoRows()[2],expires:new Date(NOW-1).toISOString()};
assert.equal(scorecardResult(pausedExpired,NOW).stage,'Closed');
console.log('Expired demo has a spread of result tiers and uses final denominators.');

const live=demoRows()[2];
const beforeTest=reportAttempt(live,NOW,false);
assert.equal(beforeTest.markingPending,true);
assert.equal(scorecardResult(beforeTest,NOW).percent,null);
const custom=reportAttempt(live,NOW,true);
assert.ok(scorecardResult(custom,NOW).percent>0);
const atDue=new Date(live.due).getTime();
const dueTest=reportAttempt(live,atDue,false);
assert.equal(dueTest.markingPending,false);
assert.equal(dueTest.markingProgress,live.dueProgress);
const extraWork=reportAttempt({...live,progress:100},atDue+1000,false);
assert.deepEqual(studentResult(extraWork),studentResult(dueTest));
const finalTest=reportAttempt({...live,progress:100},new Date(live.expires).getTime(),false);
assert.equal(finalTest.markingProgress,100);
assert.equal(scorecardResult(finalTest,atDue).available,25);
assert.equal(reportAttempt({...live,status:'Completed'},NOW,false).markingPending,false);
assert.ok(questions.every(q=>response(dueTest,q).outcome!=='In progress'));
assert.ok(customDemoRows(demoRows()).every(s=>s.status!=='Paused'&&s.mode==='Untimed'));
console.log('Separate test milestones, fixed due snapshot, final marking and custom live results passed.');

for(const scenario of ['Before due date','After due date','After expiry','Closed']){
 const rows=demoRows(scenario),a=rows[0],b=rows[7];
 assert.notEqual(a.start,b.start);assert.notEqual(a.due,b.due);
 assert.ok(Date.parse(a.start)<Date.parse(a.due));assert.ok(Date.parse(b.start)<Date.parse(b.due));
}
const customProgressDemo=customDemoRows(demoRows('Before due date')).map(s=>reportAttempt(s,NOW,true));
const cells=customProgressDemo.flatMap(s=>questions.map(q=>response(s,q)));
assert.ok(cells.some(r=>r.retried));
assert.ok(cells.some(r=>r.outcome==='In progress'&&r.completedSubproblems>0&&r.completedSubproblems<r.subproblems));
assert.ok(cells.every(r=>r.completedSubproblems>=0&&r.completedSubproblems<=r.subproblems));
assert.ok(demoRows().map(s=>reportAttempt(s,NOW,false)).every(s=>questions.every(q=>!response(s,q).retried)));
console.log('Distinct group schedules, partial cell progress and custom-only retries passed.');

const oldSchedules=demoRows('Before due date').map(s=>({...s,start:new Date(NOW-48*3600000).toISOString(),due:new Date(NOW+4*3600000).toISOString(),expires:new Date(NOW+28*3600000).toISOString()}));
const migrated=migrateDemoSchedules(oldSchedules,'Before due date');
assert.notEqual(migrated[0].due,migrated[7].due);
assert.deepEqual(migrateDemoSchedules(migrated,'Before due date'),migrated);
const rescheduled={...oldSchedules[7],due:'2026-10-10T12:00:00Z'};
assert.deepEqual(migrateDemoSchedules([rescheduled],'Before due date')[0],rescheduled);
console.log('Demo schedule migration is idempotent and preserves teacher changes.');

for(const stage of ['Before due date','After due date','Closed']){
 for(const raw of customDemoRows(demoRows(stage))){
  const s=reportAttempt(raw,NOW,true),p=customProgress(s,NOW);
  assert.equal(p.done,questions.reduce((n,q)=>n+response(s,q).completedSubproblems,0));
  assert.equal(p.percent,Math.round(p.done/p.total*100));
  assert.ok(p.before<=p.done);
  if(NOW<Date.parse(s.due))assert.equal(p.before,p.done);
 }
}
const completed=reportAttempt({...seed[0],status:'Completed',progress:100,due:new Date(NOW+86400000).toISOString()},NOW,true);
assert.equal(scorecardResult(completed,NOW).stage,'Closed');
assert.equal(scorecardResult(completed,NOW).available,questions.reduce((n,q)=>n+q.marks,0));
assert.equal(customProgress(completed,NOW).percent,100);
console.log('Custom progress agrees with responses and completion uses the final denominator.');

const assignedQuestions = [
  { ...questions[4], id: 1, multipartDemo: false, subproblems: 1 },
  { ...questions[4], id: 2, multipartDemo: false, subproblems: 1 },
];
const authoredSubmission = reportAttempt({
  ...seed[6], status: 'Completed', progress: 100, reportQuestions: assignedQuestions, accuracy: 10,
}, NOW, false);
assert.equal(studentResult(authoredSubmission).answered, 2);
assert.equal(response(authoredSubmission, assignedQuestions[0]).earned, 1);
assert.equal(response(authoredSubmission, assignedQuestions[1]).earned, 1);
assert.equal(scorecardResult(authoredSubmission, NOW).available, 2);
assert.equal(scorecardResult(authoredSubmission, NOW).percent, 100);
assert.equal(authoredSubmission.flags?.length ?? 0, 0);
const missingSubmission = reportAttempt({ ...authoredSubmission, progress: 0, status: 'Closed' }, NOW, false);
assert.equal(scorecardResult(missingSubmission, NOW).percent, null);
console.log('Authored reports use only the assigned questions and keep missing submissions unmarked.');
