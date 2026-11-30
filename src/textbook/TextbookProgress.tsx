import {Fragment,useEffect,useRef,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import type {DashboardClass,DemoTask} from '../dashboard/model';
import {loadDashboard,saveDashboard,topics as bookTopics} from '../dashboard/model';
import {loadData} from '../data/storage';
import {DEMO_DATE,averageLevel,averageLevelsByStudent,pageRanges,readiness,refreshFeaturedJourney,seedPlan,snapshot,subtopicSkills,taskTopic} from './model';
import ClassTaskList from '../dashboard/ClassTaskList';
import {SkillsMatrix} from '../test-controls/SkillsMatrix';
import {MultiFilter} from '../test-controls/ReportFilters';
import {DisplayPanel,TableDisplayProvider} from '../test-controls/TableDisplay';
import {SkillsAttentionDetails} from '../components/TaskDetail/ReadinessDetails';
import type {Learner,Plan,TopicPlan} from './model';
import './textbook.css';
import {TopicRecommendations} from './TopicRecommendations';
import StudentProgressSheet from './StudentProgressSheet';
import {DesignOptions,PrototypeControls} from '../test-controls/DesignOptions';
import {EvidenceOptions,masteryPalette,masteryPalettes} from './distribution-options';
import type {DistributionLayout,EvidenceScenario} from './distribution-options';

import {ActionMenu,TopicTable,SkillsTable,TopicSummary} from './TopicTools';
import type {ContextAction} from './TopicTools';
import {prerequisiteValues,subtopicValues,topicSkillRows} from './learning-data';
import {TeachingPreview} from './FollowUp';
import {Overview} from './Overview';
import type {SequenceMasteryOption} from './Overview';
import {SubtopicMastery} from './SubtopicMastery';
import {StudentSelectionBar} from './StudentTableControls';
import {ProgressKey} from './EvidenceUI';
import type {MasteryAttentionStyle} from './EvidenceUI';
import {TopicTaskReport} from './TopicTaskReport';
import ScopeSequenceSheet from './ScopeSequence';
import TopicSheet from './TopicSheet';
import {topicNavigationEntries} from './topic-navigation';
import {TopicHeader} from './TopicHeader';
import {ReadinessChip,ReadinessPanel,readinessStates,readinessFilterAppearance} from './ReadinessPanel';
import {TaskBuilder,TextbookAssignments} from './TaskBuilder';
import type {Assignment,Draft} from './TaskBuilder';

function readSaved<T>(key:string,fallback:T):T {
 try {
  return JSON.parse(localStorage.getItem(key)??'null')??fallback;
 } catch {
  return fallback;
 }
}

const topicTabs={
 'Subtopic mastery':{label:'Student mastery',icon:'report-controls/students'},
 Students:{label:'Student proficiency',icon:'report-header/skills'},
 Subtopics:{label:'Subtopic mastery',icon:'textbook-mastery/subtopic-flag'},
 Skills:{label:'Topic skills',icon:'textbook-mastery/topic-mastered'},
 Tasks:{label:'Tasks',icon:'dashboard/task-empty'},
} as const;
type TopicTab=keyof typeof topicTabs;
const classTopicTabs:TopicTab[]=['Subtopic mastery','Students','Subtopics','Skills','Tasks'];
const individualTopicTabs:TopicTab[]=['Subtopics','Skills','Tasks'];

const subtopicFilterIcon='/assets/textbook-mastery/subtopic-flag.svg';
const topicStudentColumns=['topicProficiency','topicProficient','topicReadiness'];
const skillsFor=(topic:TopicPlan)=>[...new Set(topic.subtopics.flatMap(subtopicSkills))];

export default function TextbookProgress({item,learners,studentId}:{item:DashboardClass;learners:Learner[];studentId?:string}){
 const [preview,setPreview]=useState<ContextAction|null>(null);
 const [growthOn,setGrowthOn]=useState(false),[since,setSince]=useState('2026-10-09'),[sort,setSort]=useState<{key:string;direction:'ascending'|'descending'}>({key:'name',direction:'ascending'});
 const [params,setParams]=useSearchParams();
 // Design states can be linked directly: ?header=bar, ?demo=sequence,nofocus and ?subtopic=<index>.
 const [header,setHeader]=useState<'card'|'bar'>(params.get('header')==='bar'?'bar':'card'),demo=(params.get('demo')??'').split(',');
 // Where the My sequence / Textbook switch sits: ?order=menu (dropdown in the page title, the default), title (toggle in the title) or toggle (beside the view toggle).
 const [orderUI,setOrderUI]=useState<'toggle'|'title'|'menu'>(()=>{const v=params.get('order');return v==='title'||v==='toggle'?v:'menu'});
 const [layout,setLayout]=useState<DistributionLayout>('symbols'),[scenario,setScenario]=useState<EvidenceScenario>('current');
 const [pacingLayout,setPacingLayout]=useState<'inline'|'stacked'>(()=>params.get('pacing')==='stacked'?'stacked':'inline');
 const sequenceMastery:SequenceMasteryOption=params.get('sequenceMastery')==='01'?'01':params.get('sequenceMastery')==='02'?'02':'03';
 const attentionStyle:MasteryAttentionStyle=params.get('overviewAttention')==='solid'?'solid':'badge';
 const [masteryColours,setMasteryColours]=useState(()=>masteryPalette(params.get('mastery')));
 const [hideCounts,setHideCounts]=useState(()=>params.get('segmentCounts')==='hidden');
 const [subtleExpanded,setSubtleExpanded]=useState(()=>params.get('expandedMastery')==='neutral');
 const summaryRef=useRef<HTMLElement>(null);
 const topicTabsRef=useRef<HTMLDivElement>(null);
 const storageKey=`textbook-plan-v1-${item.id}`;
 const [plan,setPlan]=useState<Plan>(()=>{
  const seed=seedPlan(item);
  const featuredJourney=demo.includes('sequence')&&item.id==='dash-7a'&&!item.textbook;
  let saved=featuredJourney?seedPlan({...item,focus:{topic:'Decimals and percentages',end:'',done:3,total:5,pace:'On track'}}):readSaved<Plan>(storageKey,seed);
  if(!featuredJourney&&item.id==='dash-7a'&&!item.textbook)saved=refreshFeaturedJourney(saved,seed);
  // Plans saved before illustrative dates existed pick them up by topic name.
  if(!saved.topics.some(t=>t.start||t.end))saved={...saved,topics:saved.topics.map(t=>{const s=seed.topics.find(x=>x.name===t.name);return s?{...t,start:s.start,end:s.end}:t})};
  // The dashboard remains the source for an externally changed topic focus.
  if(!featuredJourney&&item.focus&&item.focus.topic!==saved.focus&&saved.topics.some(t=>t.name===item.focus?.topic))saved={...saved,focus:item.focus.topic};
  // Linked demo states are shown without being saved.
  if(!featuredJourney&&demo.includes('sequence')&&saved.topics.length>7){const topics=[...saved.topics];[topics[6],topics[7]]=[topics[7],topics[6]];saved={...saved,topics}}
  if(demo.includes('nofocus'))saved={...saved,focus:''};
  return saved;
 });
 const [studentSheet,setStudentSheet]=useState<{id:string;learners:Learner[];topic?:string;subtopic?:string}|null>(null);
 const studentTrigger=useRef<HTMLElement|null>(null);
 const openStudent=(id:string,people:Learner[],topic?:string,subtopic?:string)=>{
  studentTrigger.current=document.activeElement as HTMLElement;
  setStudentSheet({id,learners:people,topic,subtopic});
 };
 const closeStudent=()=>{
  setStudentSheet(null);
  requestAnimationFrame(()=>studentTrigger.current?.focus({preventScroll:true}));
 };
 const [reportTask,setReportTask]=useState<DemoTask|null>(null);
 const reportTrigger=useRef<HTMLElement|null>(null);
 const openReport=(task:DemoTask)=>{
  reportTrigger.current=document.activeElement as HTMLElement;
  setReportTask(task);
 };
 const closeReport=()=>{
  setReportTask(null);
  requestAnimationFrame(()=>reportTrigger.current?.focus({preventScroll:true}));
 };
 const [expandedSubtopic,setExpandedSubtopic]=useState<string[]>(()=>{const i=params.get('subtopic'),t=plan.topics.find(t=>t.name===params.get('topic')),s=i&&t?t.subtopics[Number(i)]:undefined;return s?[s]:[]});
 const defaultTopicView=studentId?'Subtopics':'Subtopic mastery';
 const [topicView,setTopicView]=useState<{topic:string|null;tab:TopicTab}>();
 const view=topicView&&topicView.topic===params.get('topic')?topicView.tab:params.has('subtopic')?'Subtopics':defaultTopicView;
 const setView=(tab:TopicTab)=>setTopicView({topic:params.get('topic'),tab});
 const [query,setQuery]=useState('');
 const [studentSelection,setStudentSelection]=useState<{topic:string;ids:string[]}>();
 const [masterySort,setMasterySort]=useState('first-asc');
 const [readinessFilter,setReadinessFilter]=useState<string[]>([]),[subtopicFilter,setSubtopicFilter]=useState<string[]>([]);
 const [studentFollowup,setStudentFollowup]=useState<{label:string;ids:string[]}|null>(null);
 const [showSkillGaps,setShowSkillGaps]=useState(false);
 const clearStudentFilters=()=>{setReadinessFilter([]);setSubtopicFilter([]);setStudentFollowup(null)};
 const [focusChoice,setFocusChoice]=useState<string|null>(null),[textbookChapter,setTextbookChapter]=useState<TopicPlan|null>(null);
 const [editPlan,setEditPlan]=useState(false),[order,setOrder]=useState<'sequence'|'textbook'>('sequence');
 const draftKey=`textbook-drafts-${item.id}`,assignmentKey=`textbook-assignments-${item.id}`;
 const [draft,setDraft]=useState<Draft|null>(null),[savedDrafts,setSavedDrafts]=useState<Draft[]>(()=>readSaved(draftKey,[]));
 const [assignments,setAssignments]=useState<Assignment[]>(()=>readSaved(assignmentKey,[]));
 const [notice,setNotice]=useState(''),[showAbout,setShowAbout]=useState(false);
 const topicParam=params.get('topic');
 const topic=plan.topics.find(t=>t.name===(topicParam==='focus'?plan.focus:topicParam));
 const focus=plan.topics.find(t=>t.name===plan.focus);
 const selected=learners.find(s=>s.id===studentId);
 const roster=selected?learners.filter(s=>s.id===selected.id):learners;
 // Topic focus is the full page for the current topic; any topic opened from the Overview is a sheet over it.
 const inSheet=!!topic&&topicParam!=='focus',page=inSheet?undefined:topic;
 const detail=topic;
 const selectedStudents=studentSelection&&studentSelection.topic===topic?.name?studentSelection.ids:[];
 const selectStudents=(ids:string[])=>{if(topic)setStudentSelection({topic:topic.name,ids})};
 const values=(t:TopicPlan,index:number,people=roster)=>subtopicValues(item,t,index,people,scenario);
 const prerequisites=(t:TopicPlan,s:Learner)=>prerequisiteValues(item,t,s,scenario);
 const struggling=(t:TopicPlan)=>roster.filter(s=>prerequisites(t,s).some(v=>v>0&&v<3));
 const unchecked=(t:TopicPlan)=>roster.filter(s=>readiness(prerequisites(t,s))==='Unchecked');
 const visibleStudents=topic?roster.filter(student=>
  student.name.toLowerCase().includes(query.toLowerCase())
  && (!studentFollowup||studentFollowup.ids.includes(student.id))
  && (!readinessFilter.length||readinessFilter.includes(readiness(prerequisites(topic,student))))
 ):roster;
 const assignedFor=(name:string)=>assignments.filter(task=>task.topic===name&&(!selected||task.students.includes(selected.id)));
 const studentTaskIds=selected?new Set(loadData().taskResults.filter(r=>r.perStudent.some(s=>s.studentId===selected.id)).map(r=>r.taskId)):null;
 const reportTasks=item.tasks.filter(t=>!studentTaskIds||studentTaskIds.has(t.id));
 const tasksFor=(name:string)=>reportTasks.filter(t=>taskTopic(t.title,plan.topics)===name);
 const topicTasks=topic?tasksFor(topic.name):[];
 const topicAssignments=topic?assignedFor(topic.name):[];
 const isCheckIn=(kind:string)=>/^(topic )?readiness check[- ]?in$/i.test(kind);
 const checkInAssigned=(name:string)=>assignments.some(task=>task.topic===name&&isCheckIn(task.kind))
  ||item.tasks.some(task=>isCheckIn(task.type)&&taskTopic(task.title,plan.topics)===name);
 const taskCount=(name:string)=>assignedFor(name).length+tasksFor(name).length;
 const goTopic=(name?:string,subtopic?:string)=>{
  const next=new URLSearchParams(params);
  if(name)next.set('topic',name);else next.delete('topic');
  next.delete('subtopic');
  next.delete('masterySubtopic');
  if(subtopic){
   const subtopicIndex=plan.topics.find(t=>t.name===name)?.subtopics.indexOf(subtopic)??-1;
   if(selected&&subtopicIndex>=0)next.set('subtopic',String(subtopicIndex));
   if(!selected)next.set('masterySubtopic',subtopic);
  }
  setParams(next);
  if(name!==topicParam||subtopic)setTopicView(undefined);
  if(name!==topicParam)setStudentSelection(undefined);
  clearStudentFilters();setQuery('');setExpandedSubtopic(selected&&subtopic?[subtopic]:[]);setShowSkillGaps(false);
 };
 const persistPlan=(next:Plan)=>{setPlan(next);try{localStorage.setItem(storageKey,JSON.stringify(next));const c=loadDashboard();saveDashboard(c.map(c=>c.id===item.id?{...c,focus:next.focus?{topic:next.focus,start:next.topics.find(t=>t.name===next.focus)?.start,end:next.topics.find(t=>t.name===next.focus)?.end??'',done:next.topics.find(t=>t.name===next.focus)?.introduced??0,total:next.topics.find(t=>t.name===next.focus)?.subtopics.length??0,pace:c.focus?.pace??'On track'}:null}:c))}catch{setNotice('Changes are available for this session. Browser storage is unavailable.')}};
 const setFocus=(t:TopicPlan)=>{persistPlan({...plan,focus:t.name,topics:plan.topics.map(p=>p.name===t.name&&p.state==='Planned'?{...p,state:'Teaching'}:p)});setNotice(`${t.name} is now the class topic focus.`)};
 const showTopicTab=(tab:'Students'|'Tasks')=>{
  setView(tab);
  requestAnimationFrame(()=>{
   const selectedTab=topicTabsRef.current?.querySelector<HTMLButtonElement>('[aria-selected=true]');
   selectedTab?.focus({preventScroll:true});
   topicTabsRef.current?.scrollIntoView({block:'nearest'});
  });
 };
 const investigate=(t:TopicPlan,kind:'support'|'missing',index:number)=>{
  const subtopic=t.subtopics[index];
  const ids=roster.filter(student=>{
   const [score]=values(t,index,[student]);
   return kind==='missing'?score===0:score>0&&score<3;
  }).map(student=>student.id);
  clearStudentFilters();
  setQuery('');
  setSubtopicFilter([subtopic]);
  setStudentFollowup({label:kind==='missing'?'Missing evidence':'Needs practice',ids});
  showTopicTab('Students');
 };
 const build=(t?:TopicPlan,kind='Topic practice',people=roster,content=t?skillsFor(t):[])=>{
  setDraft({id:crypto.randomUUID(),topic:t?.name??'',kind,students:people.map(s=>s.id),content:[...new Set(content)]});
 };
 const prepare=(t:TopicPlan,kind:string,people:Learner[])=>build(t,kind,people,kind==='Readiness check-in'?[...t.prerequisites]:t.prerequisites.filter((_,i)=>people.some(s=>prerequisites(t,s)[i]>0&&prerequisites(t,s)[i]<3)));
 const topicSkills=topic?topicSkillRows(item,topic,roster,scenario):[];
 const gridColumns=topicSkills.filter(skill=>skill.kind==='Current grade'&&(!subtopicFilter.length||subtopicFilter.includes(skill.subtopic)));
 const gridSkills=gridColumns.map(({code,name})=>({id:code,code,name}));
 const sortSkill=gridSkills.findIndex(skill=>skill.id===sort.key);
 const activeSort=sortSkill>=0||['name','last','average','growth'].includes(sort.key)?sort:{key:'name',direction:'ascending'} as const;
 const headingSort=(key:string)=>({
  direction:activeSort.key===key||key==='name'&&activeSort.key==='last'?activeSort.direction:undefined,
  onClick:()=>setSort({
   key,
   direction:activeSort.key===key?(activeSort.direction==='ascending'?'descending':'ascending'):key==='name'?'ascending':'descending',
  }),
 });
 const gridRows=visibleStudents.map(student=>{
  const index=roster.indexOf(student);
  const latest=gridColumns.map(skill=>skill.values[index]);
  const baseline=latest.map((value,j)=>growthOn&&since?snapshot(value,`${student.id}:${gridColumns[j].code}`,since)||value:value);
  return {id:student.id,name:student.name,values:latest,baseline};
 }).sort((a,b)=>{
  const alphabetic=a.name.localeCompare(b.name);
  const direction=activeSort.direction==='ascending'?1:-1;
  if(activeSort.key==='name')return direction*alphabetic;
  if(activeSort.key==='last')return direction*(a.name.trim().split(/\s+/).at(-1)!.localeCompare(b.name.trim().split(/\s+/).at(-1)!)||alphabetic);
  if(activeSort.key==='growth'){
   const gained=(row:typeof a)=>row.values.reduce((sum,value,i)=>sum+Math.max(0,value-row.baseline[i]),0);
   return direction*(gained(a)-gained(b))||alphabetic;
  }
  const difference=sortSkill>=0?a.values[sortSkill]-b.values[sortSkill]:averageLevel(a.values)-averageLevel(b.values);
  return direction*difference||alphabetic;
 });
 const contextAction=(action:ContextAction)=>{if(!topic)return;if(action.kind.startsWith('Prepare')){setPreview(action);return}const relevant=topicSkills.filter(s=>action.skills.includes(s.name));const people=action.supportOnly?roster.filter((_,i)=>relevant.some(s=>s.values[i]>0&&s.values[i]<3)):roster;build(topic,action.supportOnly?'Targeted practice':'Topic practice',people,action.skills)};
 const modal=useRef<HTMLDialogElement>(null);
 const savePlan=(next:Plan)=>{persistPlan(next);setEditPlan(false);setNotice('Class teaching plan saved.')};
 const modalOpen=!!draft||showAbout||focusChoice!==null||!!textbookChapter;
 useEffect(()=>{if(modalOpen){const prior=document.activeElement as HTMLElement;const dialog=modal.current;dialog?.showModal();return()=>{dialog?.close();if(prior?.isConnected)prior.focus()}}},[modalOpen]);
 const closeModal=()=>{setDraft(null);setShowAbout(false);setFocusChoice(null);setTextbookChapter(null)};
 const sameDraft=(a:Draft,b:Draft)=>(a.id??a.topic)===(b.id??b.topic);
 const saveDrafts=(next:Draft[])=>{
  setSavedDrafts(next);
  try{localStorage.setItem(draftKey,JSON.stringify(next));return true}catch{return false}
 };
 const saveDraft=()=>{
  if(!draft)return;
  const saved=saveDrafts([...savedDrafts.filter(d=>!sameDraft(d,draft)),draft]);
  setNotice(saved?'Task draft saved.':'Task draft kept for this session.');
  closeModal();
 };
 const assignTask=(title:string,due:string)=>{
  if(!draft)return;
  const task={...draft,id:draft.id??crypto.randomUUID(),title,due};
  const next=[...assignments.filter(a=>a.id!==task.id),task];
  setAssignments(next);
  let persisted=true;
  try{localStorage.setItem(assignmentKey,JSON.stringify(next))}catch{persisted=false}
  saveDrafts(savedDrafts.filter(d=>!sameDraft(d,draft)));
  setNotice(persisted?`“${title}” assigned to ${task.students.length} ${task.students.length===1?'student':'students'} in this prototype.`:`“${title}” assigned for this session.`);
  if(topic?.name===task.topic&&!studentSheet)showTopicTab('Tasks');
  closeModal();
 };
 const visibleDrafts=savedDrafts.filter(d=>!selected||d.students.length===1&&d.students[0]===selected.id);
 const practiceCandidates=(t:TopicPlan)=>t.subtopics.slice(0,t.introduced).map((name,index)=>{
  const row=values(t,index);
  return {t,name,index,people:roster.filter((_,i)=>row[i]>0&&row[i]<3),missing:roster.filter((_,i)=>row[i]===0)};
 });
 const practiceRecommendation=({t,name,people}:ReturnType<typeof practiceCandidates>[number],overview=false)=>({
  id:'topic',title:`Revisit ${name.toLowerCase()}`,
  description:selected?`${selected.name} is Exploring or Emerging in ${name.toLowerCase()}.`:`${people.length} of ${roster.length} students are Exploring or Emerging in ${name.toLowerCase()}${overview?` (${t.name})`:''}.`,
  action:'Review',icon:'progress',tone:'purple',
  review:()=>build(t,'Targeted practice',people,subtopicSkills(name)),
 });
 const recommendations=(t:TopicPlan)=>{
  const candidates=practiceCandidates(t);
  const priority=[...candidates].sort((a,b)=>b.people.length-a.people.length)[0];
  const missing=[...candidates].sort((a,b)=>b.missing.length-a.missing.length)[0];
  const items=[];
  if(priority?.people.length)items.push({...practiceRecommendation(priority),investigate:selected?undefined:()=>investigate(t,'support',priority.index)});
  if(missing?.missing.length)items.push({
   id:'missing',title:`Check understanding of ${missing.name.toLowerCase()}`,
   description:selected?'There are no results for this introduced subtopic.':`${missing.missing.length} of ${roster.length} students have no results for this introduced subtopic.`,
   action:'Review',icon:'results',tone:'purple',reviewLabel:'Build check-in',
   review:()=>build(t,'Practice check-in',missing.missing,subtopicSkills(missing.name)),
   investigate:selected?undefined:()=>investigate(t,'missing',missing.index),
  });
  // Prerequisite actions live in readiness, where the evidence and check-in status are visible.
  if(!t.introduced&&(unchecked(t).length||struggling(t).length))return null;
  if(!items.length&&roster.length){
   const next=t.subtopics[t.introduced];
   if(next)items.push({
    id:'next-subtopic',title:`Prepare ${next.toLowerCase()}`,
    description:'This is the next subtopic in the teaching plan.',
    action:'Review',icon:'progress',tone:'purple',reviewLabel:'Build a task',
    review:()=>build(t,'Topic practice',roster,subtopicSkills(next)),
   });
   else{
    const consolidate=candidates.map(candidate=>{
     const results=values(t,candidate.index);
     return {...candidate,people:roster.filter((_,i)=>results[i]===3)};
    }).sort((a,b)=>b.people.length-a.people.length)[0];
    if(consolidate?.people.length)items.push({
     id:'consolidate',title:`Consolidate ${consolidate.name.toLowerCase()}`,
     description:selected?'Mastery is Familiar for this subtopic.':`${consolidate.people.length} of ${roster.length} students are Familiar in this subtopic.`,
     action:'Review',icon:'progress',tone:'purple',reviewLabel:'Build practice',
     review:()=>build(t,'Topic practice',consolidate.people,subtopicSkills(consolidate.name)),
    });
    else if(candidates.length)items.push({
     id:'extend',title:'Extend learning in this topic',description:'All available subtopic results are Proficient or Mastered.',
     action:'Review',icon:'progress',tone:'purple',reviewLabel:'Build extension',
     review:()=>build(t,'Extension practice'),
    });
   }
  }
  return items.length?<TopicRecommendations key={`${t.name}:${scenario}`} topic={t.name} items={items} visibleCount={1}/>:null;
 };
 const overviewRecommendations=()=>{
  const candidates=plan.topics.flatMap(practiceCandidates);
  const priority=[...candidates].sort((a,b)=>b.people.length-a.people.length)[0];
  const missing=[...candidates].sort((a,b)=>b.missing.length-a.missing.length)[0];
  const items=[];
  if(priority?.people.length)items.push({...practiceRecommendation(priority,true),investigate:()=>goTopic(priority.t.name),investigateLabel:'Open topic'});
  if(missing?.missing.length)items.push({
   id:'coverage',title:`Check understanding of ${missing.name.toLowerCase()}`,
   description:selected?`${selected.name} has no results for this introduced subtopic.`:`${missing.missing.length} of ${roster.length} students have no results for this introduced subtopic in ${missing.t.name}.`,
   action:'Review',icon:'results',tone:'purple',review:()=>build(missing.t,'Practice check-in',missing.missing,subtopicSkills(missing.name)),
   investigate:()=>goTopic(missing.t.name),investigateLabel:'Open topic',reviewLabel:'Build check-in',
  });
  return <div className="tp-overview-recommendations"><TopicRecommendations visibleCount={1} topic={selected?`${selected.name} · Textbook progress`:'Textbook progress'} items={items}/></div>;
 };
 const draftList=visibleDrafts.length>0&&<details className="tp-saved-drafts"><summary>Saved task drafts ({visibleDrafts.length})</summary><ul>{visibleDrafts.map(d=><li key={d.id??d.topic}><button onClick={()=>setDraft(d)}>{d.title||`${d.topic} · ${d.kind.toLowerCase()}`}</button><button aria-label={`Discard draft for ${d.topic}`} onClick={()=>{saveDrafts(savedDrafts.filter(x=>!sameDraft(x,d)));setNotice('Task draft discarded.')}}>Discard</button></li>)}</ul></details>;
 const bookOrder=item.textbook?.topics??bookTopics;
 const chapter=(t:TopicPlan)=>{const i=bookOrder.indexOf(t.name);return i<0?plan.topics.length:i+1};
 // A class has its own sequence once its teaching order differs from the textbook's.
 const pages=pageRanges(plan.topics,bookOrder);
 const hasSequence=plan.topics.some((t,i)=>chapter(t)!==i+1),shownOrder=hasSequence?order:'textbook';
 const bookName=item.textbook?.name??`Australian Curriculum Year ${item.year}`,bookParts=bookName.match(/^(.*?)\s*((?:Year|Grade) \d+)\s*(.*)$/);
 const book=bookParts?{curriculum:bookParts[1]||'Textbook',grade:bookParts[2],edition:bookParts[3]||(item.textbook?'':'v9 2nd Edition')}:{curriculum:'Textbook',grade:bookName,edition:''};
 // The sheet's topic list mirrors the Overview: same order, with pacing and learning so a teacher can jump by need.
 const entries=inSheet?topicNavigationEntries(
  shownOrder==='sequence'?plan.topics:[...plan.topics].sort((a,b)=>chapter(a)-chapter(b)),
  shownOrder,pages,t=>averageLevel(averageLevelsByStudent(t.subtopics.map((_,index)=>values(t,index)),roster.length)),plan.focus,
 ):[];
 const topicHeader=topic&&<TopicHeader key={topicParam} topic={topic} sheet={inSheet} seq={hasSequence?plan.topics.indexOf(topic)+1:undefined} number={chapter(topic)} pages={pages.get(topic.name)} focused={topic.name===plan.focus} summaryRef={summaryRef} actions={<>
  {!studentId&&<button onClick={()=>setEditPlan(true)}>Edit plan</button>}
  {inSheet&&topic.name===plan.focus&&<button className="tp-outline" onClick={()=>goTopic('focus')}>Go to Topic focus →</button>}
  {!studentId&&topic.name!==plan.focus&&<button className="tp-outline" onClick={()=>setFocus(topic)}>Set as topic focus</button>}
 </>}/>;
 const prerequisiteGaps=topicSkills.filter(skill=>skill.kind==='Prerequisite').map(skill=>({
  skillId:skill.code,skillCode:skill.code,skillName:skill.name,classAverageMastery:averageLevel(skill.values),
  practice:roster.filter((_,index)=>skill.values[index]>0&&skill.values[index]<4).map(student=>student.id),
  limited:roster.filter((_,index)=>skill.values[index]===0).map(student=>student.id),
 })).filter(skill=>skill.practice.length||skill.limited.length);
 const readinessPanel=topic&&(()=>{
  const support=struggling(topic),unknown=unchecked(topic);
  const assigned=checkInAssigned(topic.name);
  const hasVisibleCheckIn=topicTasks.some(task=>isCheckIn(task.type))||topicAssignments.some(task=>isCheckIn(task.kind));
  const offerCheckIn=!assigned&&unknown.length>0&&(!topic.introduced||unknown.length===roster.length);
  const practice=selected&&support.length>0&&<TopicRecommendations topic={topic.name} visibleCount={1} items={[{
   id:'prerequisite-practice',title:'Practise prerequisite skills',
   description:'Some prerequisite skills are at Exploring or Emerging.',
   action:'Review',icon:'progress',tone:'purple',reviewLabel:'Build prerequisite practice',
   review:()=>prepare(topic,'Targeted practice',support),
  }]}/>;
  return <ReadinessPanel statuses={roster.map(student=>readiness(prerequisites(topic,student)))}
   individual={selected?topicSkills.filter(skill=>skill.kind==='Prerequisite'):undefined} selectedStatuses={readinessFilter} onFilter={state=>{
    setReadinessFilter(current=>current.includes(state)?current.filter(status=>status!==state):[...current,state]);
    showTopicTab('Students');
   }} gapReview={selected?undefined:{count:prerequisiteGaps.length,open:()=>setShowSkillGaps(true)}}
   recommendation={practice} checkIn={{
    remaining:unknown.length,assigned,onAssign:offerCheckIn?()=>prepare(topic,'Readiness check-in',unknown):undefined,
    onView:hasVisibleCheckIn?()=>showTopicTab('Tasks'):undefined,
   }}/>;
 })();
 const topicMasteryRows=detail?.subtopics.map((_,index)=>values(detail,index))??[];
 const summary=detail&&<TopicSummary summaryRef={summaryRef} studentIds={roster.map(s=>s.id)} topic={detail}
  rows={topicMasteryRows} skills={topicSkills}
  recommendations={recommendations(detail)} individual={!!selected} readinessPanel={readinessPanel}/>;
 const tabs=selected?individualTopicTabs:classTopicTabs;
 const legend=<ProgressKey scope={view==='Subtopic mastery'?'mastery':view==='Subtopics'?'both':'skill'}/>;
 const body=topic&&<>
   <div className="tp-overview-toolbar tp-topic-toolbar">
   <div ref={topicTabsRef} className="tc-report-tabs tp-detail-nav" role="tablist" aria-label="Topic progress">{tabs.map((v,i)=><button role="tab" className={view===v?'active':undefined} tabIndex={view===v?0:-1} onKeyDown={e=>{
    const n=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;
    if(n>=0){e.preventDefault();setView(tabs[n]);e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[n]?.focus()}
   }} aria-selected={view===v} key={v} onClick={()=>setView(v)}><i className="tc-report-tab-icon" aria-hidden="true" style={{maskImage:`url(/assets/${topicTabs[v].icon}.svg)`}}/>{topicTabs[v].label}{v==='Students'?` (${roster.length})`:v==='Tasks'?` (${topicTasks.length+topicAssignments.length})`:''}</button>)}</div>
    <div className="tp-overview-tools">{view==='Students'&&!selected&&<DisplayPanel columns={topicStudentColumns} textbook/>}{legend}<button className="tp-primary tp-assign-button" onClick={()=>build(topic)}><span aria-hidden="true">+</span> Assign</button></div>
   </div>
   {view==='Subtopic mastery'&&!selected&&<SubtopicMastery key={JSON.stringify([topic.name,params.get('masterySubtopic')])}
    topic={topic} chapter={chapter(topic)} roster={roster} rows={topicMasteryRows}
    initialSubtopic={topic.subtopics.find(name=>name===params.get('masterySubtopic'))}
    onStudent={(id,subtopic)=>openStudent(id,roster,topic.name,subtopic)}
    selectedStudents={selectedStudents} onSelection={selectStudents} sort={masterySort} onSort={setMasterySort}
    onAssign={students=>build(topic,'Topic practice',students)}/>}
   {view==='Subtopics'&&<TopicTable topic={topic} pages={pages.get(topic.name)} values={i=>values(topic,i)} skills={topicSkills} expanded={expandedSubtopic} onExpand={setExpandedSubtopic} onAction={contextAction} individual={!!selected}/>}
   {view==='Skills'&&<SkillsTable skills={topicSkills} introduced={topic.subtopics.slice(0,topic.introduced)} onAction={contextAction} individual={!!selected}/>}
   {view==='Tasks'&&<div className="tp-topic-tasks">
    <TextbookAssignments assignments={topicAssignments} learners={learners}/>
    {topicTasks.length?<ClassTaskList key={topic.name} showClassChrome={false} fullPage item={{...item,tasks:topicTasks}} onReport={openReport} onAssign={()=>build(topic)}/>:!topicAssignments.length&&<div className="tp-topic-tasks-empty"><h3>No tasks assigned for this topic yet</h3><button className="tp-outline tp-assign-button" onClick={()=>build(topic)}><span aria-hidden="true">+</span> Assign</button></div>}
   </div>}
   {!selected&&view==='Students'&&<div className="tp-students-grid">
     <div className="tp-filters tp-topic-filters">
      <div className="tp-toggle" role="group" aria-label="Growth indication">
       {[false,true].map(v=><button key={String(v)} className={growthOn===v?'active':''} aria-pressed={growthOn===v} onClick={()=>{
        setGrowthOn(v);
        if(!v&&sort.key==='growth')setSort({key:'name',direction:'ascending'});
       }}>{v?'Growth':'Latest'}</button>)}
      </div>
      {growthOn&&<div className="tp-growth-controls">
       <label>Since<input type="date" min="2026-09-01" max={DEMO_DATE} value={since} onChange={e=>setSince(e.target.value)}/></label>
       <label className="tp-growth-sort"><input type="checkbox" checked={sort.key==='growth'} onChange={e=>setSort(e.target.checked?{key:'growth',direction:'descending'}:{key:'name',direction:'ascending'})}/> Sort by growth</label>
      </div>}
      <MultiFilter label="Readiness" options={readinessStates} value={readinessFilter} onChange={setReadinessFilter}
       leadingIcon={readinessFilterAppearance(readinessFilter.length===0?'Ready':readinessFilter.length===1?readinessFilter[0]:'Unchecked').src}
       getOptionAppearance={readinessFilterAppearance}/>
      <MultiFilter label="Subtopic" options={topic.subtopics} value={subtopicFilter} onChange={setSubtopicFilter}
       leadingIcon={subtopicFilterIcon} getOptionAppearance={()=>({tone:'list',src:subtopicFilterIcon})}/>
      {studentFollowup&&<button className="tp-outline tp-clear-followup" onClick={()=>setStudentFollowup(null)} aria-label={`Clear ${studentFollowup.label.toLowerCase()} filter`}>{studentFollowup.label} <span aria-hidden="true">×</span></button>}
      <input type="search" className="tc-search" aria-label="Search students" placeholder="Search students" value={query} onChange={e=>setQuery(e.target.value)}/>
     </div>
     <StudentSelectionBar selected={selectedStudents} visible={gridRows} roster={roster}
      onClear={()=>selectStudents([])} onAssign={students=>build(topic,'Topic practice',students)}/>
     <SkillsMatrix selected={selectedStudents} onSelection={selectStudents} rows={gridRows} skills={gridSkills} total={roster.length} current={growthOn} countLabel="Proficient" readinessLabel="Readiness" averageLabel="Avg. proficiency" codeHeadings hideKey excludeMissing headingSort={headingSort} displayColumns={topicStudentColumns}
      studentHeading={{value:['name','last'].includes(activeSort.key)?`${activeSort.key==='last'?'last':'first'}-${activeSort.direction==='ascending'?'asc':'desc'}`:'', onChange:value=>{
       const [part,direction]=value.split('-');
       setSort({key:part==='last'?'last':'name',direction:direction==='asc'?'ascending':'descending'});
      }}} onOpen={id=>openStudent(id,gridRows,topic.name)} renderReadiness={id=>{
       const student=roster.find(person=>person.id===id);
       return <ReadinessChip status={student?readiness(prerequisites(topic,student)):'Unchecked'}/>;
      }}/>
    </div>}
   {showSkillGaps&&<SkillsAttentionDetails rows={prerequisiteGaps} students={roster.map(student=>({studentId:student.id,studentName:student.name}))}
    evidenceLabel="Latest topic evidence" topicEvidence onAssign={(codes,ids)=>{
     setShowSkillGaps(false);
     build(topic,'Prerequisite follow-up',roster.filter(student=>ids.includes(student.id)),prerequisiteGaps.filter(skill=>codes.includes(skill.skillId)).map(skill=>skill.skillName));
    }} onClose={()=>setShowSkillGaps(false)} onFollowup={(_,ids)=>{
     clearStudentFilters();
     setQuery('');
     setStudentFollowup({label:'Prerequisite follow-up',ids});
     setShowSkillGaps(false);
     showTopicTab('Students');
    }}/>}
  </>;
 const topicContent=topic&&<Fragment key={topic.name}>{summary}
  <TableDisplayProvider taskType="textbook-topic" names={roster.map(student=>student.name)} defaultOrder={topicStudentColumns}>{body}</TableDisplayProvider>
 </Fragment>;
 const orderInTitle=!page&&hasSequence&&orderUI!=='toggle';
 return <EvidenceOptions.Provider value={{layout,compact:false,scenario,mastery:masteryColours,hideCounts,subtleExpanded}}><section className="tp-page" data-mastery-palette={masteryColours} aria-label="Textbook progress">
  <PrototypeControls><DesignOptions><label>Topic sequence mastery<select aria-label="Topic sequence mastery layout" value={sequenceMastery} onChange={event=>{
  const next=new URLSearchParams(params);
  next.set('sequenceMastery',event.target.value);
  setParams(next,{replace:true});
 }}><option value="01">01 · Subtopics and class mastery</option><option value="02">02 · Switch between class and subtopic mastery</option><option value="03">03 · Subtopic mastery</option></select></label>
  <label>Overview subtopic alerts<select value={attentionStyle} onChange={event=>{
   const next=new URLSearchParams(params);
   next.set('overviewAttention',event.target.value);
   setParams(next,{replace:true});
  }}><option value="solid">Solid warning chips</option><option value="badge">Notification badges</option></select></label>
  <label>Page header<select aria-label="Page header layout" value={header} onChange={e=>setHeader(e.target.value as 'card'|'bar')}><option value="card">01 · Textbook card</option><option value="bar">02 · Compact bar</option></select></label><label>Sequence switch<select aria-label="Sequence switch placement" value={orderUI} onChange={e=>setOrderUI(e.target.value as 'toggle'|'title'|'menu')}><option value="menu">01 · Dropdown in the page title</option><option value="toggle">02 · Toggle beside the view toggle</option><option value="title">03 · Toggle in the page title</option></select></label><label>Overview pacing dates<select aria-label="Overview pacing dates" value={pacingLayout} onChange={e=>setPacingLayout(e.target.value==='stacked'?'stacked':'inline')}><option value="inline">Side by side</option><option value="stacked">Stacked</option></select></label><label>Mastery distribution<select aria-label="Mastery distribution layout" value={layout} onChange={e=>setLayout(e.target.value as DistributionLayout)}><option value="stacked">01 · Labelled stacked bar</option><option value="counts">02 · Counts by mastery level</option><option value="dots">03 · Student dots (small classes only)</option><option value="symbols">04 · Stacked bar with mastery symbols</option></select></label><label>Mastery palette<select aria-label="Mastery palette" value={masteryColours} onChange={e=>setMasteryColours(masteryPalette(e.target.value))}>{Object.entries(masteryPalettes).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Expanded subtopic mastery<select value={subtleExpanded?'neutral':'colour'} onChange={e=>setSubtleExpanded(e.target.value==='neutral')}><option value="colour">Use mastery palette</option><option value="neutral">Use neutral colours on expanded rows</option></select></label><label>Counts in graph segments<select value={hideCounts?'hidden':'visible'} onChange={e=>setHideCounts(e.target.value==='hidden')}><option value="visible">Show counts</option><option value="hidden">Hide counts</option></select></label><p>All layouts show the same students and evidence. Dots are a small-class exploration; above 60 students they switch to a scalable bar. No evidence stays separate from the five mastery levels.</p></DesignOptions><label>Scenario<select aria-label="Mastery evidence scenario" value={scenario} onChange={e=>{setScenario(e.target.value as EvidenceScenario);clearStudentFilters()}}><option value="current">Current illustrative class</option><option value="split">Wide spread</option><option value="limited">Limited evidence</option><option value="none">No evidence yet</option></select></label></PrototypeControls>
  {notice&&!inSheet&&<div role="status" className="tp-notice">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss notification">×</button></div>}
  {topicParam&&topicParam!=='focus'&&!topic&&<div className="tp-notice">This topic is not in this class sequence.<button onClick={()=>goTopic()}>Show sequence</button></div>}
  <div className="tp-view-bar"><div className="tp-view-toggle" role="group" aria-label="Textbook progress view"><button aria-pressed={!page} onClick={()=>goTopic()}>Overview</button><button aria-pressed={!!page} disabled={!!selected&&!focus} onClick={()=>focus?goTopic('focus'):setFocusChoice('')}>◎ Topic focus</button></div>{!page&&hasSequence&&orderUI==='toggle'&&<div className="tp-view-toggle" role="group" aria-label="Topic order">{(['sequence','textbook'] as const).map(v=><button key={v} aria-pressed={order===v} onClick={()=>setOrder(v)}>{v==='sequence'?'My sequence':'Textbook order'}</button>)}</div>}<div className="tp-view-actions"><button className="tp-about" onClick={()=>setShowAbout(true)}>About this view ⓘ</button>{!page&&!studentId&&<button className="tp-outline" onClick={()=>setEditPlan(true)}>{hasSequence?'Edit scope & sequence':'Add scope & sequence'}</button>}</div></div>
  {!page&&<header className={`tp-top tp-top-${header}`}>
   <div className="tp-top-title"><h2>{orderInTitle?<>{orderUI==='title'?<span className="tp-view-toggle tp-title-switch" role="group" aria-label="Topic order">{(['sequence','textbook'] as const).map(v=><button key={v} aria-pressed={order===v} onClick={()=>setOrder(v)}>{v==='sequence'?'My sequence':'Textbook'}</button>)}</span>:<select className="tp-title-select" aria-label="Topic order" value={order} onChange={e=>setOrder(e.target.value as 'sequence'|'textbook')}><option value="sequence">My sequence</option><option value="textbook">Textbook</option></select>} progress</>:'Textbook progress'}</h2>{header==='bar'?<p className="tp-top-chips"><span className="tp-top-chip"><img src="/assets/textbook/cover-ac-year-7.jpg" alt=""/>{book.curriculum} {book.grade}{book.edition?` · ${book.edition}`:''}</span>{selected&&<span className="tp-top-chip">{selected.name}</span>}</p>:<p>{selected?`${selected.name} · learning across the textbook`:'Your teaching plan, informed by how students are learning.'}</p>}</div>
   {header==='card'&&<div className="tp-textbook-card" aria-label="Focus textbook"><img src="/assets/textbook/cover-ac-year-7.jpg" alt=""/><div><span>{book.curriculum}</span><strong>{book.grade}</strong><span>{book.edition}</span></div></div>}

  </header>}
  {page&&<>{topicHeader}{topicContent}</>}
  {!selected&&!focus&&!topic&&<section className="tp-focus-banner">
   <img src="/assets/dashboard/focus.png" alt="" width={40} height={40}/>
   <div className="tp-focus-banner-copy"><h3>Choose a topic focus</h3><p>See your class’s progress in the topic you’re teaching.</p></div>
   <button type="button" className="tp-primary" onClick={()=>setFocusChoice('')}><i aria-hidden="true"/>Set focus</button>
   <ActionMenu label="topic focus">{dismiss=><div><button onClick={()=>{dismiss();setEditPlan(true)}}>Edit scope &amp; sequence</button></div>}</ActionMenu>
  </section>}
  {draftList}
  {!page&&<Overview item={item} plan={plan} roster={roster} individual={!!selected} values={values} onTopic={goTopic} onStudent={(id,name,subtopic)=>openStudent(id,roster,name,subtopic)} order={shownOrder} hasSequence={hasSequence} pacingLayout={pacingLayout} masteryOption={sequenceMastery} attentionStyle={attentionStyle} onBuild={build} onAssignStudents={students=>build(undefined,'Topic practice',students)} onFocus={studentId?undefined:setFocus} onOpenTextbook={setTextbookChapter} recommendations={overviewRecommendations()} taskCount={taskCount}/>}
  {inSheet&&topic&&<TopicSheet suspended={!!reportTask||!!studentSheet} title={`${topic.name} · ${selected?.name??item.name}`} item={item} order={shownOrder} onOrder={setOrder} hasSequence={hasSequence} entries={entries} current={topic.name} onTopic={goTopic} onClose={()=>goTopic()} header={topicHeader}>{notice&&<div role="status" className="tp-notice">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss notification">×</button></div>}{topicContent}</TopicSheet>}
  {reportTask&&<TopicTaskReport key={reportTask.id} item={item} task={reportTask} onClose={closeReport}/>}
  {preview&&<TeachingPreview action={preview} onClose={()=>setPreview(null)} onDraft={()=>{contextAction({...preview,kind:"Build a task"});setPreview(null)}}/>}
  {editPlan&&<ScopeSequenceSheet item={item} plan={plan} initialTopic={topic?.name} onSave={savePlan} onClose={()=>setEditPlan(false)}/>}
  {studentSheet&&<StudentProgressSheet item={item} learners={studentSheet.learners} studentId={studentSheet.id}
   plan={plan} initialTopic={studentSheet.topic} initialSubtopic={studentSheet.subtopic} order={shownOrder} onOrder={setOrder} hasSequence={hasSequence} nested={inSheet} checkInAssigned={checkInAssigned} attentionStyle={attentionStyle}
   onStudent={id=>setStudentSheet({...studentSheet,id})} onClose={closeStudent}
   onPractice={(name,kind,content)=>build(plan.topics.find(t=>t.name===name),kind,learners.filter(student=>student.id===studentSheet.id),content)}/>}
  <dialog ref={modal} className="tp-dialog" onCancel={closeModal} onClick={e=>{if(e.target===e.currentTarget)closeModal()}} aria-label={draft?'Build a task':focusChoice!==null?'Choose a topic focus':textbookChapter?`Textbook · ${textbookChapter.name}`:'About textbook progress'}><div className="tp-dialog-body"><button className="tp-dialog-close" onClick={closeModal} aria-label="Close dialog">×</button>
   {showAbout&&<><span className="tp-eyebrow">Understanding the evidence</span><h2>Plan teaching. Understand learning.</h2><h3>Readiness is about prerequisites</h3><p>It describes the knowledge needed to begin a topic, using check-ins and other relevant work. It is separate from a check-in result or topic mastery.</p><h3>Progress is about learning within a topic</h3><p>The five mastery levels describe understanding. No evidence is a separate state. Class distributions retain every student, including those without evidence.</p><h3>Pacing belongs to the class</h3><p>Dates, order and introduced subtopics reflect the teaching plan, not automatic judgements about learning speed.</p><h3>This prototype</h3><p>Learning evidence, prerequisite mappings and initial teaching coverage are illustrative. Readiness here uses a demonstration rule, not Mathspace’s production calculation. Plans, drafts and prototype assignments are saved in this browser.</p></>}
   {focusChoice!==null&&<form className="tp-focus-form" onSubmit={event=>{
    event.preventDefault();
    const picked=plan.topics.find(entry=>entry.name===focusChoice);
    if(picked){setFocus(picked);closeModal();goTopic('focus')}
   }}>
    <h2>Choose a topic focus</h2>
    <label>Topic<select value={focusChoice} onChange={event=>setFocusChoice(event.target.value)} required>
     <option value="" disabled>Select a topic</option>
     {plan.topics.map(entry=><option key={entry.name}>{entry.name}</option>)}
    </select></label>
    <button className="tp-primary" type="submit" disabled={!focusChoice}>Set focus</button>
   </form>}
   {textbookChapter&&(()=>{
    const chapterPages=pages.get(textbookChapter.name);
    return <section className="tp-chapter-preview">
     <span className="tp-eyebrow">{book.curriculum} {book.grade}</span>
     <h2>{textbookChapter.name}</h2>
     {chapterPages&&<p>Print textbook pages {chapterPages.start}–{chapterPages.end}</p>}
     <ol>{textbookChapter.subtopics.map((name,index)=>{
      const page=chapterPages?.subs[index];
      return <li key={name}><span>{name}</span>{page&&<small>Pages {page.start}–{page.end}</small>}</li>;
     })}</ol>
    </section>;
   })()}
   {draft&&<TaskBuilder draft={draft} topics={plan.topics} learners={roster} className={item.name} onChange={setDraft} onTopic={t=>setDraft({...draft,topic:t.name,kind:'Topic practice',title:undefined,content:skillsFor(t)})} onSave={saveDraft} onAssign={assignTask} onCancel={closeModal}/>}
  </div></dialog>
 </section></EvidenceOptions.Provider>
}
