import {useRef,useState} from 'react';
import {TopicBadge} from './TopicBadge';
import {OverviewStudents} from './OverviewStudents';
import {ActionMenu} from './TopicTools';
import {MasteryAverageTile,SummaryTile} from './StudentLearningTiles';
import {NeedsAttentionTile} from './ReadinessPanel';
import type {ReactNode} from 'react';
import type {DashboardClass} from '../dashboard/model';
import {topics as bookTopics} from '../dashboard/model';
import type {MasteryAttentionStyle} from './EvidenceUI';
import {AverageMastery,Distribution,OverviewSubtopicMastery,ProgressKey,SubtopicFlag,TopicEyebrow} from './EvidenceUI';
import {averageLevelsByStudent,pageRanges,paceStatus,priorSubtopicSupport,shortDate,subtopicComplete} from './model';
import type {Learner,Plan,TopicPlan} from './model';

export type SequenceMasteryOption='01'|'02'|'03';

type Props={item:DashboardClass;plan:Plan;roster:Learner[];individual:boolean;values:(t:TopicPlan,index:number,people?:Learner[])=>number[];onTopic:(name:string,subtopic?:string)=>void;masteryOption:SequenceMasteryOption;attentionStyle:MasteryAttentionStyle;onStudent:(id:string,topic?:string,subtopic?:string)=>void;order:'sequence'|'textbook';hasSequence:boolean;pacingLayout:'inline'|'stacked';onBuild:(topic?:TopicPlan)=>void;onAssignStudents:(students:Learner[])=>void;onFocus?:(topic:TopicPlan)=>void;onOpenTextbook:(topic:TopicPlan)=>void;recommendations:ReactNode;taskCount:(name:string)=>number};

// Overview: where the class is in the textbook, how that compares with the plan, and how learning looks along the way.
export function Overview({item,plan,roster,individual,values,onTopic,onStudent,order,hasSequence,pacingLayout,masteryOption,attentionStyle,onBuild,onAssignStudents,onFocus,onOpenTextbook,recommendations,taskCount}:Props){
 const [tab,setTab]=useState<'Topics'|'Students'>('Topics');
 const [masteryColumn,setMasteryColumn]=useState<'class'|'subtopic'>('class');
 const showSubtopicCount=individual||masteryOption==='01';
 const showSubtopicMastery=individual||masteryOption==='03'||(masteryOption==='02'&&masteryColumn==='subtopic');
 const [supportOnly,setSupportOnly]=useState(false);
 const supportFilter=useRef<HTMLInputElement>(null);
 const showStudents=!individual&&tab==='Students';
 const book=item.textbook?.topics??bookTopics;
 const chapter=(t:TopicPlan)=>{const i=book.indexOf(t.name);return i<0?plan.topics.length:i+1};
 const pages=pageRanges(plan.topics,book);
 const ordered=order==='sequence'?plan.topics:[...plan.topics].sort((a,b)=>chapter(a)-chapter(b));
 const results=new Map(plan.topics.map(topic=>{
  const subtopics=topic.subtopics.map((_,index)=>values(topic,index));
  return [topic.name,{subtopics,averages:averageLevelsByStudent(subtopics,roster.length)}];
 }));
 const total=plan.topics.reduce((sum,topic)=>sum+topic.subtopics.length,0);
 const allSubtopics=[...results.values()].flatMap(result=>result.subtopics);
 const completed=allSubtopics.filter(subtopicComplete).length;
 const learning=averageLevelsByStudent(allSubtopics,roster.length);
 const supportByIndex=individual?null:priorSubtopicSupport(plan,topic=>results.get(topic.name)?.subtopics??[]);
 const support=new Map(roster.flatMap((student,index)=>{
  const flags=supportByIndex?.get(index);
  return flags?[[student.id,flags] as const]:[];
 }));
 const showSupport=()=>{
  setSupportOnly(true);
  setTab('Students');
  requestAnimationFrame(()=>supportFilter.current?.focus());
 };
 const paceLabel=(t:TopicPlan)=>{const p=paceStatus(t);return p.status==='Behind'?`Behind by ${-p.delta}`:p.status==='Ahead'?`Ahead by ${p.delta}`:p.status};
 return <>
  <section className="tp-dashboard" aria-label="Textbook summary">
   <div className={`tp-dashboard-body tp-summary ${recommendations?'':'tp-summary-full'}`}>
    <div className="tp-summary-metrics">
     <h3>Textbook summary</h3>
     <div className="tp-insight-values">
      <MasteryAverageTile values={learning} label={individual?'Mastery':'Class mastery'}/>
      <SummaryTile label="Subtopics completed" icon="subtopics" value={`${completed} of ${total}`}/>
      {!individual&&<NeedsAttentionTile value={`${support.size} of ${roster.length}`} controls="tp-overview-panel" onClick={showSupport}/>}
     </div>
    </div>
    {recommendations}
   </div>
  </section>
  <section className="tp-sequence">
   <div className="tp-overview-toolbar">
   {!individual&&<div className="tc-report-tabs tp-detail-nav" role="tablist" aria-label="Textbook overview">
    {(['Topics','Students'] as const).map((view,index)=><button key={view} id={`tp-overview-${view}`} role="tab" aria-controls="tp-overview-panel" aria-selected={tab===view} className={tab===view?'active':undefined} tabIndex={tab===view?0:-1} onClick={()=>setTab(view)} onKeyDown={event=>{
     if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
     event.preventDefault();
     const next=event.key==='Home'?0:event.key==='End'?1:1-index;
     setTab(next?'Students':'Topics');
     event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
    }}><i className="tc-report-tab-icon" aria-hidden="true" style={{maskImage:`url(/assets/${view==='Topics'?'dashboard/lesson':'report-controls/students'}.svg)`}}/>{view==='Topics'?'Topic sequence':`Students (${roster.length})`}</button>)}
   </div>}
    <div className="tp-overview-tools">
     <ProgressKey scope="mastery"/>
     <button className="tp-primary tp-assign-button" type="button" onClick={()=>onBuild()}><span aria-hidden="true">+</span> Assign</button>
    </div>
   </div>
   <div id="tp-overview-panel" role={individual?undefined:'tabpanel'} aria-labelledby={individual?undefined:`tp-overview-${tab}`}>
   {showStudents&&<div className="tp-support-filter">
    <label className="tp-attention-filter"><input type="checkbox" ref={supportFilter} checked={supportOnly} onChange={event=>setSupportOnly(event.target.checked)}/>
     Needs attention <span className="tp-muted">({support.size})</span>
    </label>
   </div>}
   {showStudents?<OverviewStudents support={support} supportOnly={supportOnly} item={item} topics={ordered} roster={roster} number={(_,index)=>order==='sequence'?index+1:chapter(ordered[index])} onTopic={onTopic} onStudent={onStudent} onAssign={onAssignStudents}/>:<>
   <div className="tp-table-wrap"><table className={`tp-table tp-overview-table tp-overview-pacing-${pacingLayout} ${individual?'tp-individual-overview':''}`}><colgroup><col className="tp-overview-topic"/>{showSubtopicCount&&<col className="tp-overview-teaching"/>}<col className="tp-overview-pacing"/><col className="tp-overview-average"/><col/><col className="tp-overview-tasks"/><col className="tp-overview-actions"/></colgroup><thead><tr><th>Topic</th>{showSubtopicCount&&<th aria-label="Subtopics introduced"><span className="tp-subtopic-count"><SubtopicFlag/>Subtopics</span></th>}<th>Pacing</th><th>Average mastery</th><th className="tp-class-mastery-cell">{!individual&&masteryOption==='02'?
     <div className="tp-toggle tp-mastery-column-toggle" role="group" aria-label="Mastery column">
      <button type="button" className={masteryColumn==='class'?'active':undefined} aria-pressed={masteryColumn==='class'} onClick={()=>setMasteryColumn('class')}>Class mastery</button>
      <button type="button" className={masteryColumn==='subtopic'?'active':undefined} aria-pressed={masteryColumn==='subtopic'} onClick={()=>setMasteryColumn('subtopic')}>Subtopic mastery</button>
     </div>:showSubtopicMastery?'Subtopic mastery':'Class mastery'}</th><th>Tasks</th><th>Actions</th></tr></thead><tbody>{ordered.map(t=>{
    const seq=plan.topics.indexOf(t)+1,ch=chapter(t),p=paceStatus(t),count=taskCount(t.name);
    const {averages,subtopics}=results.get(t.name)!;
    return <tr key={t.name} className={t.name===plan.focus?'tp-topic-row tp-current-row':'tp-topic-row'}>
     <td><div className="tp-topic-cell">{hasSequence&&<span className="tp-number" title="Position in your scope and sequence" data-row-tooltip>{String(seq).padStart(2,'0')}</span>}<TopicBadge topic={t.name}/><div><TopicEyebrow number={ch} pages={pages.get(t.name)} focus={t.name===plan.focus}/><strong className="tp-overview-topic-name">{t.name}</strong><button className="tp-topic-link" aria-label={`Open topic ${t.name}`} onClick={()=>onTopic(t.name)}/></div></div></td>
     {showSubtopicCount&&<td>{t.introduced} of {t.subtopics.length}</td>}
     <td><div className="tp-overview-pace"><span className={`tp-pace tp-pace-${p.status.toLowerCase().replace(' ','-')}`}>{paceLabel(t)}</span><small>{t.start&&t.end?`${shortDate(t.start)} – ${shortDate(t.end)}`:'No dates set'}</small></div></td>
     <td className={showSubtopicMastery?'tp-overview-mastery-baseline':undefined}><AverageMastery noun="topic" values={averages} individual={individual}/></td>
     <td className={showSubtopicMastery?'tp-class-mastery-cell tp-overview-mastery-baseline':'tp-class-mastery-cell'}>{showSubtopicMastery?
      <OverviewSubtopicMastery topic={t} chapter={ch} values={subtopics} attentionStyle={attentionStyle} individual={individual} onOpen={name=>onTopic(t.name,name)}/>
      :<>{averages.some(Boolean)?<Distribution subject={t.name} values={averages.map(Math.floor)}/>:<span className="tp-muted" aria-label="No class distribution">—</span>}</>}</td>
     <td>{count||'—'}</td>
     <td><ActionMenu label={t.name}>{dismiss=><div>
      <button onClick={()=>{dismiss();onBuild(t)}}>Assign</button>
      {onFocus&&<button disabled={t.name===plan.focus} onClick={()=>{dismiss();onFocus(t)}}>Make topic focus</button>}
      <button onClick={()=>{dismiss();onOpenTextbook(t)}}>Open textbook</button>
     </div>}</ActionMenu></td>
    </tr>})}</tbody></table></div>
   </>}
   </div>
  </section>
 </>;
}
