import {DisplayAvatar} from '../test-controls/TableDisplay';
import {useState} from 'react';
import {StudentColumnSort} from '../components/StudentColumnSort';
import {sortStudentsByName,studentSortDirection} from '../components/student-name-sort';
import type {DashboardClass, Bucket} from './model';
import type {AdaptiveStage} from '../test-controls/adaptive-data';
import {progressiveStudentStatus} from './progressive-class';
import ClassTaskList from './ClassTaskList';
import ClassActivity from './ClassActivity';
import TextbookProgress from '../textbook/TextbookProgress';
import {Link} from 'react-router-dom';
import {classLearners,classStudentPath} from '../textbook/learner-roster';
import type {TaskFilters} from './task-list-model';
import {loadCardSettings} from './card-settings';
export default function ClassContent({item,section,stage,onSection,onReport,onAssign,preset,filters,onFiltersChange}:{item:DashboardClass;section:string;stage:AdaptiveStage;onSection:(s:string)=>void;onReport:(id:string)=>void;onAssign:()=>void;preset?:Bucket;filters?:TaskFilters;onFiltersChange?:(filters:TaskFilters)=>void}){
 const progressive=item.id==='class-progressive-results';
 const [studentSort,setStudentSort]=useState('');
 if(section==='tasks')return <ClassTaskList showParticipationBar={loadCardSettings().group==='B'} onFiltersChange={onFiltersChange} showClassChrome={false} item={item} initialPreset={preset} initialFilters={filters} fullPage onReport={t=>onReport(t.id)} onAssign={onAssign} onSection={onSection} studentResult={progressive?(id,name,grades)=>progressiveStudentStatus(id,name,stage,grades):undefined}/>;
 if(section==='activity')return <ClassActivity item={item} stage={stage} onReport={onReport}/>;
 if(section==='students')return <div className="cw-table-scroll"><table><thead><tr><th scope="col" aria-sort={studentSortDirection(studentSort)}><StudentColumnSort value={studentSort} onChange={setStudentSort}>Student {item.students.length} / {item.students.length}</StudentColumnSort></th><th>Assigned tasks</th><th>Class</th></tr></thead><tbody>{sortStudentsByName(classLearners(item), studentSort, student => student.name).map(({id,name})=><tr key={id}><td><Link className="student-column-name" to={classStudentPath(item.id,id)}><DisplayAvatar name={name}/>{name}</Link></td><td>{item.tasks.filter(t=>!progressive||progressiveStudentStatus(t.id,name,stage)!=='Not assigned').map(t=><button key={t.id} onClick={()=>onReport(t.id)}>{t.title}</button>)}</td><td>{item.name}</td></tr>)}</tbody></table></div>;
 if(section==='textbook')return <div className="cw-textbook"><TextbookProgress key={item.id} item={item} learners={classLearners(item)}/></div>;
 return <div className="cw-empty"><h2>{section[0].toUpperCase()+section.slice(1)}</h2><p>This view is outside the current class activity prototype.</p><button onClick={()=>onSection('activity')}>Return to activity</button></div>;
}
