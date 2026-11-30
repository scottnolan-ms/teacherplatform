import {useState} from 'react';
import {StudentColumnSort} from '../components/StudentColumnSort';
import {sortStudentsByName,studentSortDirection} from '../components/student-name-sort';
import {groupChanges} from './review-groups';
import {applyAction,clock,date,timerStartLabel} from './model';
import type {Action,Attempt,Options} from './model';
import {DisplayAvatar,DisplayName} from './TableDisplay';
export type ReviewLayout='L1'|'L2';
export function ActionImpact({action}:{action:Action}){
 const lines=action==='Pause'?['Questions are hidden immediately.','Running timers freeze.','Scheduled students cannot start.','Completed and already paused attempts stay unchanged.']:action==='Start now'?['Scheduled students can begin immediately.','Timed tests receive their remaining time from now; their due dates adjust accordingly. Untimed tests keep their due dates.','Paused and completed attempts stay unchanged.']:['Students keep their saved answers and remaining time.','Students who have not started the test return to Scheduled. Use Start now to open them early.'];
 return <div className="ac-impact">{action==='Resume'?<p>{lines.join(' ')}</p>:<ul>{lines.map(line=><li key={line}>{line}</li>)}</ul>}</div>;
}
export function ActionReview({students,total,action,opts,now,layout,valid,excluded=[]}:{students:Attempt[];total:number;action:Action;opts:Options;now:number;layout:ReviewLayout;valid:boolean;excluded?:Attempt[]}){
 const [studentSort,setStudentSort]=useState('');
 const validPolicy=valid;
 const applied=valid?applyAction(students,students.map(s=>s.id),action,opts,now):students;
 const preview=action==='Reassign'&&valid?applied.slice(students.length):applied;
 const unchanged=excluded.length>0&&<p className="ac-excluded">{excluded.length} unchanged: {excluded.map(s=>s.name).join(', ')}. Their current status does not allow this action.</p>;
 if(!valid)return <section className="ac-review"><h3>Review changes</h3><p>Complete the choices above to see the changes before confirming.</p>{unchanged}</section>;
 if(layout==='L2')return <section className="ac-review ac-grouped-review" aria-label="Review changes"><h3>Review changes</h3>{groupChanges(students,preview,action,opts).map((group,index)=><article className="ac-outcome-group" key={index}><h4>{group.members.length} {group.members.length===1?'student':'students'} · {group.title}</h4><p>{group.description}</p><details><summary>View {group.members.length===1?'student':'students'}</summary><ul>{group.members.map(({before,after})=><li key={before.id}><strong><DisplayName name={before.name}/></strong>{after.due!==before.due&&<span>Due: {date(before.due)} → {date(after.due)}</span>}{after.start!==before.start&&<span>Start: {date(before.start)} → {date(after.start)}</span>}</li>)}</ul></details></article>)}{unchanged}</section>;
 const list=<div className="ac-review-list">{students.length===0?<p>No eligible students.</p>:<table aria-label="Affected students"><thead><tr><th scope="col" aria-sort={studentSortDirection(studentSort)}><StudentColumnSort value={studentSort} onChange={setStudentSort}>Student {students.length} / {total}</StudentColumnSort></th><th>Status after change</th><th>Remaining</th><th>Group</th><th>Start after change</th><th>Timer starts</th><th>{action==='Pause'?'Due date':'Due date after change'}</th></tr></thead><tbody>{sortStudentsByName(students.map((student,index)=>({student,next:preview[index]})),studentSort,row=>row.student.name).map(({student,next})=>{const changed=next.due!==student.due;return <tr key={student.id}><td><div className="ac-identity"><DisplayAvatar name={student.name}/><DisplayName name={student.name}/></div></td><td><span className={`tc-status ${(validPolicy?next.status:student.status).toLowerCase().replace(' ','-')}`}>{validPolicy?next.status:'Choose an option'}</span></td><td>{next.mode==='Untimed'?'Untimed':clock(next.remaining)}</td><td><span className={`tc-group-name tone-${['lavender','sunshine','crimson'][(Number(student.group.replace('Group ',''))-1)%3]??'lavender'}`}>{student.group}</span></td><td>{validPolicy?date(next.start):date(student.start)}</td><td>{timerStartLabel(student)}</td><td>{changed&&<small className="ac-old-date">{date(student.due)}</small>}{validPolicy?date(next.due):'Choose a date option'}{changed&&<small className="ac-date-changed">Updated due date</small>}</td></tr>})}</tbody></table>}</div>;
 return <details className="ac-review"><summary><span className="ac-disclosure" aria-hidden="true"/>Review changes</summary>{list}{unchanged}</details>;
}
