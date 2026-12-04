import type { Attempt } from './model';
export type Outcome = 'Correct' | 'Partial' | 'Incorrect' | 'In progress' | 'Not started';
export const difficulties = ['Refresher', 'Easy', 'Medium', 'Hard'];
const equations = [
 ['x + 5 = 12',7,'Subtract 5 from both sides.','Refresher'],
 ['3x = 18',6,'Divide both sides by 3.','Refresher'],
 ['x − 4 = 9',13,'Add 4 to both sides.','Easy'],
 ['2x + 3 = 11',4,'Subtract 3, then divide by 2.','Easy'],
 ['5x − 7 = 18',5,'Add 7, then divide by 5.','Easy'],
 ['x ÷ 4 + 2 = 5',12,'Subtract 2, then multiply by 4.','Easy'],
 ['3(x + 2) = 21',5,'Divide by 3, then subtract 2.','Medium'],
 ['4x + 5 = 2x + 17',6,'Subtract 2x and 5, then divide by 2.','Medium'],
 ['5(x − 2) = 3x + 4',7,'Expand, subtract 3x, then add 10 and divide by 2.','Medium'],
 ['7 − 2x = 15',-4,'Subtract 7, then divide by −2.','Medium'],
 ['(x + 3) ÷ 2 = 8',13,'Multiply by 2, then subtract 3.','Medium'],
 ['2(3x − 4) = 4x + 10',9,'Expand, subtract 4x, then add 8 and divide by 2.','Hard'],
 ['(2x − 1) ÷ 3 = 5',8,'Multiply by 3, add 1, then divide by 2.','Hard'],
 ['0.5x + 1.5 = 4',5,'Subtract 1.5, then divide by 0.5.','Hard'],
 ['3(x + 4) − 2(x − 1) = 20',6,'Expand and collect terms to get x + 14 = 20.','Hard'],
] as const;
export const questions = equations.map(([equation,answer,solution,difficulty],i)=>({id:i+1,equation,answer,solution,difficulty,marks:i===0?2:i<6?1:2,multipartDemo:i===0,skill:['One-step equations','Inverse operations','Two-step equations','Brackets','Variables on both sides','Fractional equations'][Math.floor(i*6/15)]}));
export type Question = {id:number;equation:string;answer:number;solution:string;difficulty:string;marks:number;skill:string;multipartDemo?:boolean;subproblems?:number};
export const questionsFor = (attempt?: Attempt): Question[] => attempt?.reportQuestions ?? questions;
export const subproblemCount = (question: Question) => question.subproblems ?? (question.multipartDemo ? 2 : question.marks + 1);
// Deterministic demo responses are derived from existing attempt progress, never stored over it.
export function response(student:Attempt,q:Question) {
 const questions=questionsFor(student);
 const answered=Math.floor((student.markingProgress??student.progress)/100*questions.length);
 const inProgress=(!('adaptiveStarted' in student)||student.adaptiveStarted)&&q.id===answered+1 && student.progress>0 && student.status!=='Completed'&&student.status!=='Closed'&&student.reportMode!=='test';
 const n=(student.id*3+q.id*7+student.version)%10;
 const accuracy=student.accuracy??[10,8,6,4,2,0][(student.id-1)%6];
 let outcome:Outcome=q.id>answered?(inProgress?'In progress':'Not started'):n<accuracy?'Correct':n<accuracy+2&&q.marks>1?'Partial':'Incorrect';
 let earned=outcome==='Correct'?q.marks:outcome==='Partial'?1:0;
 if(q.multipartDemo&&q.id<=answered){const parts=questionOneParts(student);earned=parts.reduce((n,p)=>n+p.earned,0);outcome=earned===2?'Correct':earned>0?'Partial':'Incorrect';}
 const subproblems=subproblemCount(q);
 const completedSubproblems=inProgress?Math.max(1,Math.min(subproblems-1,Math.floor(((student.progress/100*questions.length)%1)*subproblems))):q.id<=answered?subproblems:0;
 const retried=student.reportMode==='custom'&&q.id<=answered+1&&student.progress>0&&(student.id+q.id)%5===0;
 return {outcome,earned,subproblems,completedSubproblems,retried,answer:outcome==='Not started'||outcome==='In progress'?null:outcome==='Correct'?q.answer:q.answer+(student.id%3+1)};
}
export function studentResult(s:Attempt) {
 const attempted=questionsFor(s).filter(q=>['Correct','Partial','Incorrect'].includes(response(s,q).outcome));
 const earned=attempted.reduce((n,q)=>n+response(s,q).earned,0);
 const available=attempted.reduce((n,q)=>n+q.marks,0);
 return {earned,available,answered:attempted.length,percent:s.markingPending?null:available?Math.round(100*earned/available):null};
}
export function questionResult(rows:Attempt[],q:Question) {
 const responses=rows.map(s=>response(s,q));
 const marked=responses.filter(r=>['Correct','Partial','Incorrect'].includes(r.outcome));
 return {percent:marked.length?Math.round(100*marked.reduce((n,r)=>n+r.earned,0)/(marked.length*q.marks)):null,participation:responses.filter(r=>r.outcome!=='Not started').length,counts:Object.fromEntries(['Correct','Partial','Incorrect','In progress','Not started'].map(o=>[o,responses.filter(r=>r.outcome===o).length])) as Record<Outcome,number>};
}
export const resultTiers=['100%','80–99%','50–79%','25–49%','0–24%','Not started'];
export const questionTiers=['80–100%','50–79%','25–49%','0–24%','Not started'];
export function tierMatches(percent:number|null,tier:string) {
 if(percent===null)return tier==='Not started'||tier==='Awaiting marking';
 if(tier==='100%')return percent===100;
 if(tier==='Below 50%')return percent<50;
 const bounds=tier.match(/(\d+)–(\d+)/);return !!bounds&&percent>=Number(bounds[1])&&percent<=Number(bounds[2]);
}
export type ProgressFilter={condition:string;amount:number;maximum?:number}|null;
export function matchesProgress(value:number,filter:ProgressFilter) {
 if(!filter)return true;
 switch(filter.condition){case 'Between':return value>=filter.amount&&value<=(filter.maximum??100);case 'Less than':return value<filter.amount;case 'At most':return value<=filter.amount;case 'Exactly':return value===filter.amount;case 'At least':return value>=filter.amount;case 'More than':return value>filter.amount;default:return true;}
}

export type ScoreStage = 'Before due date' | 'After due date' | 'Closed';
export type ScorePreview = 'Current attempt' | ScoreStage;
export function isTestExtension(s:Attempt,now:number) {
 return s.reportMode==='test'&&s.mode!=='Scheduled'&&Date.parse(s.due)-Date.parse(s.start)>=86400000&&now>=Date.parse(s.due)&&!!s.expires&&now<Date.parse(s.expires)&&s.status!=='Closed'&&!s.closedAt;
}
export function scorecardResult(s:Attempt, now:number, preview:ScorePreview='Current attempt') {
 const result=studentResult(s);
 const questions=questionsFor(s);
 const stage:ScoreStage=preview!=='Current attempt'?preview:(s.status==='Completed'||s.status==='Closed'||!!s.closedAt||!!s.expires&&now>=new Date(s.expires).getTime())?'Closed':now>=new Date(s.due).getTime()?'After due date':'Before due date';
 const available=stage==='Before due date'&&s.reportMode!=='test'?result.available:questions.reduce((n,q)=>n+q.marks,0);
 const percent=s.markingPending||s.reportQuestions&&!result.answered?null:available?Math.round(100*result.earned/available):null;
 return {...result, available, percent, stage, unattempted:questions.length-result.answered,
  tier:percent===null?'none':percent===100?'perfect':percent>=80?'good':percent>=50?'mid':percent>=25?'low':'poor'};
}

export function resultAtDueDate(student: Attempt, now: number): number | null {
 const {dueProgress, dueAccuracy} = student;
 if (now < Date.parse(student.due) || !dueProgress) return null;
 const result = scorecardResult({
  ...student, progress: dueProgress, accuracy: dueAccuracy ?? student.accuracy,
  markingProgress: undefined, markingPending: false,
 }, now, 'After due date');
 return result.answered ? result.percent : null;
}

// Tests expose a marking snapshot, never the live accuracy of unfinished work.
export function reportAttempt(s:Attempt,now:number,progressive:boolean):Attempt {
 if(progressive)return withEditedMarkFlags({...s,reportMode:'custom',markingPending:false,markingProgress:undefined});
 const finished=s.status==='Completed'||s.status==='Closed'||!!s.closedAt||!!s.expires&&now>=new Date(s.expires).getTime();
 const due=now>=new Date(s.due).getTime();
 return withEditedMarkFlags({...s,reportMode:'test',markingPending:!finished&&!due,markingProgress:finished?s.progress:due?(s.dueProgress??s.progress):0});
}
export function customDemoRows(rows:Attempt[]):Attempt[]{return rows.map(s=>({...s,mode:'Untimed',status:s.status==='Paused'?'In progress':s.status,pausedAt:undefined}))}

export function questionOneParts(student:Attempt) {
 const correct=(student.accuracy??8)>=7;
 const override=student.id===7;
 return [
 {label:'1a',prompt:'Solve x + 5 = 12.',lines:override?['x + 5 − 5 = 12 − 5','x = 7 (shown in working)']:student.id%3===0?['x + 5 − 5 = 12 − 5',correct?'x = 7':'x = 8']:[correct?'x = 7':'x = 8'],earned:correct||override?1:0,aiMark:override?0.5:correct?1:0,override,rationale:override?'Awarded 0.5 / 1: the subtraction method is correct, but the AI did not recognise the answer written within the working.':correct?'Awarded 1 / 1: subtracting 5 gives x = 7, which satisfies the original equation.':'Awarded 0 / 1: x = 8 gives 13 on the left, so it does not satisfy x + 5 = 12.'},
 {label:'1b',prompt:'Solve 2x + 3 = 11. Show your working.',lines:[...([1,2,3,7,9,10].includes(student.id)?['2x + 3 − 3 = 11 − 3','2x = 8','x = 8 ÷ 2']:[]),correct||override?'x = 4':'x = 5'],earned:correct||override?1:0,aiMark:correct||override?1:0,override:false,rationale:correct||override?'Awarded 1 / 1: x = 4 satisfies 2x + 3 = 11. The answer is correct.':'Awarded 0 / 1: x = 5 gives 13 rather than 11. Subtract 3, then divide by 2 to obtain x = 4.'}
 ];
}

// Equal four-point bins; include 100% in the final bin and omit unmarked students.
export function resultDistribution(samples:(number|null)[]){return Array.from({length:25},(_,i)=>samples.filter(v=>v!==null&&Math.min(24,Math.floor(v/4))===i).length)}

// One progress measure for custom table, filters, averages and scorecards.
export function customProgress(s:Attempt,now:number){
 const questions=questionsFor(s);
 const total=questions.reduce((n,q)=>n+response(s,q).subproblems,0);
 const done=questions.reduce((n,q)=>n+response(s,q).completedSubproblems,0);
 const snapshot={...s,progress:s.dueProgress??s.progress,markingProgress:undefined,status:'In progress' as const};
 const before=now<Date.parse(s.due)?done:Math.min(done,questions.reduce((n,q)=>n+response(snapshot,q).completedSubproblems,0));
 return {done,before,total,percent:Math.round(done/total*100)};
}

// Surface the same edited mark demonstrated in the question-one scorecard.
function withEditedMarkFlags(student:Attempt):Attempt {
 if(!questionsFor(student).some(question=>question.multipartDemo) || student.markingPending || (student.markingProgress??student.progress) < 7)return student;
 const edited=questionOneParts(student).filter(part=>part.override);
 const flags=[...(student.flags??[])];
 for(const part of edited){const id=`mark-${part.label}`;if(!flags.some(flag=>flag.id===id))flags.push({id,kind:'edited',label:'Mark edited by Sarah',question:part.label,detail:`${part.aiMark} → ${part.earned} / 1. ${part.rationale}`});}
 return {...student,flags};
}
