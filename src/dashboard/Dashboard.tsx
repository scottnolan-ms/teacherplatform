import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import DashboardSwitcher from './DashboardSwitcher';
import DashboardSheet from './DashboardSheet';
import TestCreation from '../task-creation/TestCreation';
import { SuccessToast } from '../components/SuccessToast';
import { TaskParticipationBar, TaskParticipationChip } from '../components/TaskParticipationBar';
import { loadCardSettings, saveCardSettings } from './card-settings';
import type { DashboardCardSettings } from './card-settings';
import { dashboardTaskProgress } from './task-participation';
import { demoTaskDetails } from './task-list-model';
import { testReportPath, versions } from '../task-creation/model';
import { featured, inBucket, loadDashboard, saveDashboard, seedDashboard } from './model';
import type { Bucket, DashboardClass, DemoTask } from './model';
import './dashboard.css';
export type Screen={kind:'activity'|'tasks'|'report'|'textbook'|'focus'|'assign'|'directory'|'health'|'recommendations'|'students'|'add'|'guide';classId?:string;taskId?:string;bucket?:Bucket;guide?:string;taskType?:string};
export function Icon({name}:{name:string}){return <i className="dash-icon" aria-hidden="true" style={{maskImage:`url(/assets/dashboard/${name}.svg)`}}/>}
export function ClassAvatar({item}:{item:DashboardClass}){return item.name.match(/^(7[ABC]|10[ABC]) Math$/)?<span aria-hidden="true" className="dash-avatar dash-avatar-label" style={{backgroundImage:`url(/assets/dashboard/class-${item.avatar}.svg)`,color:tones[item.avatar]}}>{item.name.split(' ')[0]}</span>:<span aria-hidden="true" className="dash-avatar dash-avatar-text">{item.name.split(' ')[0]}</span>}
const tones=['#ae38ff','#ff32a6','#f46b00','#007e73','#0061ff','#8e3d9c'];
export default function Dashboard(){
 const navigate=useNavigate();
 const [params,setParams]=useSearchParams();
 const [cardSettings,setCardSettings]=useState(loadCardSettings);
 const changeCardSettings=(change:Partial<DashboardCardSettings>)=>{
  const next={...cardSettings,...change};
  setCardSettings(next);
  saveCardSettings(next);
 };
 const {group,layout,showTextbook,showFocus}=cardSettings;
 const compact=layout==='compact';
 const [creatingTest,setCreatingTest]=useState(false);
 const [assignedTest,setAssignedTest]=useState<DemoTask|null>(null);
 const [classes,setClasses]=useState(loadDashboard),[sort,setSort]=useState('year'),[screen,setScreen]=useState<Screen|null>(null),[notice,setNotice]=useState('');
 const update=(id:string,change:Partial<DashboardClass>)=>setClasses(current=>{const next=current.map(c=>c.id===id?{...c,...change}:c);saveDashboard(next);return next});
 const add=(item:DashboardClass)=>setClasses(current=>{const next=[...current,item];saveDashboard(next);return next});
 const mine=classes.filter(c=>c.teacher==='Sarah Mitchell').sort((a,b)=>sort==='year'?a.year-b.year||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
 const open=(next:Screen)=>{
  if(next.kind==='report')navigate(`/classes/${next.classId}/tasks/${next.taskId}/report`);
  else if(next.kind==='assign'&&next.classId==='dash-7a'&&!next.taskType&&!next.guide){
   setScreen(null);
   setCreatingTest(true);
  }else setScreen(next);
 };
 const practice=params.get('createPractice')==='true';
 const testVersion=versions.find(version=>version.id===params.get('createTest'));
 const testClass=classes.find(item=>item.id==='dash-7a');
 const closeTest=()=>{
  setCreatingTest(false);
  if(practice||params.has('createTest'))setParams(current=>{
   const next=new URLSearchParams(current);
   next.delete('createTest');
   next.delete('createPractice');
   return next;
  },{replace:true});
 };
 const recommendation=(c:DashboardClass,kind:ReturnType<typeof featured>['kind'])=>open({kind:kind==='focus'?'focus':kind==='empty'?'students':kind==='first'||kind==='idle'?'assign':'recommendations',classId:c.id,taskType:kind==='first'?'Topic readiness check-in':undefined});
 return <div className="dash-page">
 <DashboardSwitcher/>
 <div className="dash-layout">
 <section className="dash-classes" aria-labelledby="my-classes">
 <header className="dash-heading">
  <h1 id="my-classes"><img src="/assets/dashboard/classes.svg" alt=""/>My classes</h1>
  <div className="dash-card-view" role="group" aria-label="Class card view">
   <button aria-pressed={!compact} onClick={()=>changeCardSettings({layout:'detailed'})}><Icon name="card-detailed"/>Detailed</button>
   <button aria-pressed={compact} onClick={()=>changeCardSettings({layout:'compact'})}><Icon name="card-compact"/>Compact</button>
  </div>
  <label className="dash-sort"><span className="dash-sr">Sort classes</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="year">By year level</option><option value="name">By class name</option></select><Icon name="card-sort"/></label>
  <details className="dash-menu dash-card-settings">
   <summary aria-label="Class card settings"><Icon name="card-more"/></summary>
   <div>
    <label>Testing group <select value={group} onChange={e=>changeCardSettings({group:e.target.value==='B'?'B':'A'})}><option value="A">Group A</option><option value="B">Group B</option></select></label>
    <label><input type="checkbox" checked={showTextbook} onChange={e=>changeCardSettings({showTextbook:e.target.checked})}/>Textbook name and progress</label>
    <label><input type="checkbox" checked={showFocus} onChange={e=>changeCardSettings({showFocus:e.target.checked})}/>Topic focus and pacing</label>
   </div>
  </details>
  <button className="dash-outline" onClick={()=>open({kind:'add'})}><Icon name="add-class"/>Add class</button>
 </header>
 <div className={`dash-card-list${compact?' dash-card-list-compact':''}`}>
 {mine.map(c=>{
  const feature=featured(c,showFocus),t=feature.task;
  const counts=(['Recent','Due soon','Active'] as const).map(bucket=>c.tasks.filter(task=>inBucket(task,bucket)).length);
  const [,dueCount,activeCount]=counts;
  const classTitle=<button className="dash-class-title" onClick={()=>open({kind:'activity',classId:c.id})}><ClassAvatar item={c}/><h2>{c.name}</h2></button>;
  const students=<button className="dash-class-stat" aria-label={`${c.name}: ${c.students.length} students`} onClick={()=>open({kind:'students',classId:c.id})}><Icon name={compact?'card-students':'students'}/>{c.students.length}</button>;
  const menu=<details className="dash-menu">
   <summary aria-label={`Options for ${c.name}`}><Icon name={compact?'card-more':'more'}/></summary>
   <div>
    <button onClick={()=>open({kind:'students',classId:c.id})}>Manage students</button>
    {showFocus&&<button onClick={()=>open({kind:'focus',classId:c.id})}>Set topic focus</button>}
    <button onClick={()=>open({kind:'recommendations',classId:c.id})}>Recommendations</button>
   </div>
  </details>;
  const taskBuckets=(['Recent','Due soon','Active'] as const).map((bucket,i)=>(
   <button key={bucket} className={`dash-bucket dash-bucket-${i} ${!counts[i]?'is-zero':''}`} onClick={()=>open({kind:'tasks',classId:c.id,bucket})} aria-label={`${c.name}: ${counts[i]} ${bucket.toLowerCase()} tasks`} title={compact?bucket:undefined}>
    <Icon name={(compact?['card-recent','card-due','card-active']:['recent','due','active'])[i]}/>
    {!compact&&<span>{bucket}</span>}<strong>{counts[i]}</strong>
   </button>
  ));
  const textbook=()=>open({kind:'textbook',classId:c.id});
  const allTasks=()=>open({kind:'tasks',classId:c.id,bucket:'All'});
  const assign=()=>open({kind:'assign',classId:c.id});
  const classDetails=<>
   {showTextbook&&<button className="dash-textbook-line" onClick={textbook}>
    <span><Icon name="book"/>{c.textbook?.name??`Australian Curriculum Year ${c.year} · v9 2nd Edition`}</span>
    <span>Textbook Mastery {c.completedTopics} / {c.textbook?.topics.length??16}</span>
   </button>}
   {showFocus&&(c.focus?<button className="dash-focus-line" onClick={()=>navigate(`/classes/${c.id}?tab=textbook&topic=focus`)}>
    <span><Icon name="focus"/>Topic focus: {c.focus.topic}</span>
    <span>{c.focus.done} / {c.focus.total}<b className={`dash-pace ${c.focus.pace==='Behind'?'behind':''}`}><Icon name="pace"/>{c.focus.pace}</b></span>
   </button>:<button className="dash-no-focus" onClick={()=>open({kind:'focus',classId:c.id})}><Icon name="focus"/>No topic focus selected</button>)}
  </>;
  const cardStyle={'--class-color':tones[c.avatar]} as CSSProperties;
  if(compact)return <article className={`dash-card dash-card-compact dash-card-group-${group.toLowerCase()}`} key={c.id} style={cardStyle}>
   <header className="dash-compact-row">
    {classTitle}{students}
    {group==='A'&&<div className="dash-compact-counts">{taskBuckets}</div>}
    <div className="dash-compact-actions">
     {group==='B'&&<button aria-label={`Textbook for ${c.name}`} title="Textbook" onClick={textbook}><Icon name="card-book"/></button>}
     <button className={group==='B'&&dueCount?'dash-compact-due':''} aria-label={`All tasks for ${c.name}${group==='B'&&dueCount?`, ${dueCount} due soon`:''}`} title="All tasks" onClick={allTasks}>
      <Icon name="card-tasks"/><span className="dash-compact-action-label">All tasks</span>
      {group==='B'&&dueCount>0&&<span className="dash-compact-badge" aria-hidden="true">{dueCount}</span>}
     </button>
     {group==='A'&&<button aria-label={`Textbook for ${c.name}`} title="Textbook" onClick={textbook}><Icon name="card-book"/></button>}
     <button className={group==='A'?'dash-primary':''} aria-label={`Assign task to ${c.name}`} title="Assign" onClick={assign}><Icon name="card-add"/>{group==='B'&&<span className="dash-compact-action-label">Assign</span>}</button>
     {menu}
    </div>
   </header>
   {(showTextbook||showFocus)&&<div className="dash-compact-details">{classDetails}</div>}
  </article>;

  const copy=feature.kind==='empty'?['This class is empty','Add students to start tracking their progress.','Add students','classes']:feature.kind==='first'?['Assign your first task','A readiness check-in is a great place to start.','Assign check-in','task']:feature.kind==='focus'?['Help track class progress','Select a topic to focus on.','Set focus','focus']:feature.kind==='idle'?['No active tasks','This class has no tasks currently assigned.','Assign','task']:['Recognise student progress','Celebrate recent effort and achievement.','Send stickers','stickers'];
  const dueSoon=t&&inBucket(t,'Due soon');
  const report=()=>t&&setScreen({kind:'report',classId:c.id,taskId:t.id});
  const date=t&&new Intl.DateTimeFormat('en-AU',{dateStyle:'long'}).format(new Date(`${demoTaskDetails(t,c).due}T12:00:00`));
  const taskStudents=t?dashboardTaskProgress(t,c.students):[];
  const status=t&&<span className={`dash-task-status ${t.completed?'complete':dueSoon?'due':'active'}`}>{t.completed?'Complete':t.dueIn===0?'Due today':t.dueIn===1?'Due tomorrow':`Due in ${t.dueIn} days`}</span>;
  const result=t&&<span className="dash-metric">{t.result===null?'—':`${t.result}%`}</span>;
  return <article className="dash-card" key={c.id} style={cardStyle}>
   <div className="dash-card-main">
    <header>
     {classTitle}
     <span className="dash-class-stat" title="Year level"><Icon name="year"/>{c.year}</span>
     {students}<span className="dash-class-stat">2026</span>{menu}
    </header>
    {group==='A'&&c.students.length>0&&<div className="dash-summary">{taskBuckets}</div>}
    {t?<div className={`dash-feature-task ${dueSoon?'is-urgent':''}`}>
     <button className="dash-feature-open" onClick={report} aria-label={`Open task report for ${t.title}`} title={`Due ${date}`}/>
     {group==='B'&&<span className="dash-feature-icon"><Icon name="task"/></span>}
     <div className="dash-feature-distribution">
      <strong>{t.title}</strong>
      <div className="dash-feature-metrics">
       {group==='B'?<TaskParticipationBar students={taskStudents}/>:<>
        <Icon name="task"/>
        <TaskParticipationChip students={taskStudents} label={`${t.participation} / ${c.students.length}`}><Icon name="students"/></TaskParticipationChip>
       </>}
       {result}{status}
      </div>
     </div>
     <details className="dash-menu">
      <summary aria-label={`Options for ${t.title} in ${c.name}`}><Icon name="more"/></summary>
      <div>
       <button onClick={report}>View report</button>
       <button onClick={()=>{update(c.id,{tasks:c.tasks.map(task=>task.id===t.id?{...task,dismissed:true}:task)});setNotice('Hidden from this card. The task and its report remain available.')}}>Dismiss from dashboard</button>
      </div>
     </details>
    </div>:<div className="dash-feature-recommendation">
     <img src={`/assets/dashboard/${copy[3]}.${copy[3]==='classes'?'svg':'png'}`} alt=""/>
     <div><strong>{copy[0]}</strong><small>{copy[1]}</small></div>
     <button className="dash-primary" onClick={()=>recommendation(c,feature.kind)}>{copy[2]}</button>
    </div>}
    {classDetails}
   </div>
   <aside className="dash-card-actions">
    <button onClick={textbook}><Icon name="book"/>Textbook</button>
    <button onClick={allTasks}><Icon name="active"/>All tasks</button>
    <button className={!activeCount?'dash-primary':''} onClick={assign}><Icon name="add"/>Assign</button>
    {showFocus&&!c.focus&&<button className="dash-outline" onClick={()=>open({kind:'focus',classId:c.id})}><Icon name="focus"/>Set focus</button>}
   </aside>
  </article>;
 })}
 </div></section>
 <aside className="dash-sidebar"><header><span className="dash-school-icon"><Icon name="school"/></span><h2>Mathspace High</h2></header><button className="dash-school-link" onClick={()=>open({kind:'directory'})}><Icon name="directory"/><span>Class directory<small>All classes in the school</small></span><Icon name="chevron"/></button><button className="dash-school-link" onClick={()=>open({kind:'health'})}><Icon name="health"/><span>Class performance<small>Health of all classes in the school</small></span><Icon name="chevron"/></button><div className="dash-guide-heading"><span className="dash-help-icon"><Icon name="help"/></span><h2>Get to know Mathspace</h2><button onClick={()=>open({kind:'guide'})}>Guides <Icon name="chevron"/></button></div>{['Assign work to your students','Find skills gaps and measure growth','Track student activity and progress','Explore the student experience'].map((guide,i)=><button key={guide} className="dash-guide" onClick={()=>open({kind:'guide',guide})}><Icon name={['guide-task','skills','activity','students'][i]}/><span>How to {guide.toLowerCase()}</span><Icon name="chevron"/></button>)}</aside></div>
 {testClass&&(creatingTest||testVersion||practice)&&<TestCreation key={practice?'practice':testVersion?.id??'current'} item={testClass} practice={practice}
  version={testVersion?.id??'current'} onClose={closeTest}
  onAssign={task=>{update(testClass.id,{tasks:[task,...testClass.tasks],history:true});setAssignedTest(task);}}
  onOther={taskType=>{closeTest();setScreen({kind:'assign',classId:testClass.id,taskType});}}/>}
 {screen&&<DashboardSheet key={`${['directory','health'].includes(screen.kind)?'school':screen.kind}-${screen.classId??''}-${screen.taskId??''}`} screen={screen} classes={classes} showFocus={showFocus} onClose={()=>setScreen(null)} onOpen={open} onUpdate={update} onAdd={add} onNotice={setNotice}/>}
 {assignedTest&&testClass&&<SuccessToast key={assignedTest.id} title="Task assigned" description={`${assignedTest.title} · ${testClass.name}`}
  action={<Link to={testReportPath(testClass.id,assignedTest.id)} onClick={()=>setAssignedTest(null)}>Open task report</Link>}
  onDismiss={()=>setAssignedTest(null)}/>}
 {notice&&<div className="dash-toast" role="status">{notice}<button aria-label="Dismiss notification" onClick={()=>setNotice('')}>×</button></div>}<footer className="dash-prototype-note">Prototype · Demonstration classes and activity. <Link to="/prototypes/dashboards">Explore dashboard views</Link> · <button onClick={()=>{const fresh=seedDashboard();setClasses(fresh);saveDashboard(fresh);setNotice('Demonstration classes restored.')}}>Reset demo classes</button></footer></div>
}
