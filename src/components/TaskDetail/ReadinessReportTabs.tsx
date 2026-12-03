import {StudentColumnSort} from '../StudentColumnSort';
import {TableSelectAll} from '../TableSelectAll';
import {FlagChips} from '../../test-controls/ReportFlags';
import {hasReportFlags,timeAway} from '../../test-controls/report-flags';
import {readinessLevel} from './readiness-view';
import {useState,useEffect} from 'react';
import {ReadinessChip,ReadinessAbout} from './ReadinessDetails';
import type {TaskDetailData,StudentTaskDetail,QuestionDetail,SkillsTabData,SkillFilterBucket} from '../../types';
import type {Attempt} from '../../test-controls/model';
import {TableDisplayProvider,DisplayPanel,DisplayRow,DisplayAvatar,DisplayName} from '../../test-controls/TableDisplay';
import {MultiFilter,ProgressControl} from '../../test-controls/ReportFilters';
import {ProgressDisplay} from '../../test-controls/ProgressDisplay';
import {QuestionsReport,ResultChip,QuestionBreakdownValues} from '../../test-controls/ReportViews';
import {StudentRowMenu} from '../../test-controls/StudentRowMenu';
import {ReadinessReportSheet} from './ReadinessReportSheet';
import {SkillsMatrix,SkillBadge} from '../../test-controls/SkillsMatrix';
import {matchesProgress,tierMatches} from '../../test-controls/report-data';
import type {ProgressFilter} from '../../test-controls/report-data';
import '../../test-controls/adaptive-results.css';
const columns=['progress','readiness','results','marks','questions','masteryAverage','prerequisites','time','flags','timeAway'];
const cellColumns=['progress','results','marks','readiness','prerequisites','masteryAverage','questions','time','flags','timeAway'];
const questionColumns=['participation','average','correct','partial','incorrect','unanswered','difficulty','grade','skill'];
const readinessLabels={ready:'Ready','partially-ready':'Partially','not-ready':'Not ready'};
const skillGapOptions=['Limited evidence','Needs practice'];

function breakdown(s:StudentTaskDetail){const correct=Math.min(s.questionsAnswered,Math.floor(s.markCorrect/2));return [{label:'Correct',icon:'a8598',tone:'correct',count:correct},{label:'Partial',icon:'ac4f8',tone:'partial',count:s.markCorrect%2},{label:'Incorrect',icon:'03712',tone:'incorrect',count:Math.max(0,s.questionsAnswered-correct-s.markCorrect%2)},{label:'Unanswered',icon:'2e82a',tone:'unanswered',count:s.totalQuestions-s.questionsAnswered}]}
type ReadinessProps={followup:{skills:string[];students:string[]}|null;onCurrent:(v:boolean)=>void;data:TaskDetailData;students:StudentTaskDetail[];questions:QuestionDetail[];skillsData:SkillsTabData;current:boolean;skillTypes:string[];onSkillTypes:(v:string[])=>void;readiness:string[];onReadiness:(v:string[])=>void;priority:SkillFilterBucket[];onPriority:(v:SkillFilterBucket[])=>void};
export default function ReadinessReportTabs(props:ReadinessProps){return <TableDisplayProvider hasFlags={props.data.students.some(hasReportFlags)} taskType="readiness-v3" defaultOrder={columns} names={props.data.students.map(s=>s.studentName)}><ReadinessTables {...props}/></TableDisplayProvider>}
function ReadinessTables({followup,onCurrent,data,students,questions,skillsData,current,skillTypes,onSkillTypes,readiness,onReadiness,priority,onPriority}:ReadinessProps){
 const [about,setAbout]=useState(false),[skillGaps,setSkillGaps]=useState<string[]>([]),[skillSort,setSkillSort]=useState('Lowest class mastery first');
 const [tab,setTab]=useState('Students'),[query,setQuery]=useState(''),[groups,setGroups]=useState<string[]>([]),[results,setResults]=useState<string[]>([]),[selected,setSelected]=useState<string[]>([]),[progress,setProgress]=useState<ProgressFilter|null>(null),[sort,setSort]=useState({key:'first',asc:true}),[skillFilter]=useState<string[]>([]),[detail,setDetail]=useState<{student?:string;question?:number}|null>(null);
 useEffect(()=>{if(followup){setTab('Students');setQuery('');setGroups([]);setResults([]);setSkillGaps([]);setProgress(null);setSelected([])}},[followup]);
 const h=data.header,now=Date.now();
 const groupOptions=[...new Set(data.students.map(s=>s.mathspaceGroup))];
 const hasMultipleGroups=groupOptions.length>1;
 const asAttempt=(s:StudentTaskDetail):Attempt=>({id:data.students.findIndex(r=>r.studentId===s.studentId)+1,name:s.studentName,group:s.mathspaceGroup,mode:'Untimed',status:s.status==='completed'?'Completed':h.status==='expired'?'Closed':s.questionsAnswered?'In progress':'Scheduled',remaining:0,progress:s.completionProgress,start:h.startDate,due:(h.dueDates.find(d=>d.groupNames.includes(s.mathspaceGroup))??h.dueDates[0])?.date??h.startDate,expires:h.expiryDate,closedAt:s.completedAt,version:1,timeSpent:s.timeSpentMinutes});
 const resultCandidates=students.filter(s=>{
  const row=skillsData.students.find(r=>r.studentId===s.studentId);
  const values=skillsData.skills.map(k=>row?.skillMasteries[k.skillId]??0);
  return (!skillGaps.length||skillGaps.some(gap=>values.some(value=>gap==='Limited evidence'?value<2:value>=2&&value<4)))
   &&s.studentName.toLowerCase().includes(query.toLowerCase())
   &&(!hasMultipleGroups||!groups.length||groups.includes(s.mathspaceGroup))
   &&(!readiness.length||readiness.includes(readinessLabels[readinessLevel(s)!]??'Unchecked'))
   &&matchesProgress(s.completionProgress,progress);
 });
 const visible=resultCandidates.filter(s=>!results.length||results.some(t=>tierMatches(s.questionsAnswered?s.resultPercentage:null,t)));
 const selectAll = <TableSelectAll
   rowCount={visible.length}
   selectedCount={visible.filter(s => selected.includes(s.studentId)).length}
   onChange={checked => setSelected(checked?visible.map(s=>s.studentId):[])}
 />;
 const value=(s:StudentTaskDetail,key:string):string|number=>key==='first'?s.firstName:key==='last'?s.lastName:key==='progress'?s.completionProgress:key==='results'?s.resultPercentage:key==='marks'?s.markCorrect:key==='readiness'||key==='masteryAverage'?skillsData.students.find(r=>r.studentId===s.studentId)?.averageMastery??0:key==='prerequisites'?skillsData.students.find(r=>r.studentId===s.studentId)?.proficientSkillsCount??0:key==='questions'?s.questionsAnswered:key==='time'?s.timeSpentMinutes:key==='group'?s.mathspaceGroup:key==='status'?asAttempt(s).status:key==='due'?asAttempt(s).due:h.expiryDate??'';
 visible.sort((a,b)=>{const av=value(a,sort.key),bv=value(b,sort.key);return (typeof av==='number'&&typeof bv==='number'?av-bv:String(av).localeCompare(String(bv)))*(sort.asc?1:-1)});
 const heading=(key:string,label:string)=><th aria-sort={sort.key===key?sort.asc?'ascending':'descending':'none'}><button className="rp-sort" onClick={()=>setSort({key,asc:sort.key===key?!sort.asc:true})}>{key==='time'&&<i className="readiness-time-icon" aria-hidden="true"/>}{label}<i className="rp-sort-icon" style={{maskImage:`url(/assets/report-controls/sort-${sort.key===key?sort.asc?'up':'down':'default'}.svg)`}}/></button></th>;
 const priorityLabels:Record<string,string>={'critical-gap':'Critical gaps','needs-practice':'Needs practice',proficient:'Proficient'};
 const skills=skillsData.skills.filter(s=>(!followup||followup.skills.includes(s.skillId))&&(!skillFilter.length||skillFilter.includes(s.skillName))&&(!priority.length||priority.some(p=>p==='critical-gap'?s.classAverageMastery<2:p==='needs-practice'?s.classAverageMastery>=2&&s.classAverageMastery<4:s.classAverageMastery>=4))).sort((a,b)=>skillSort.includes('year level')?((a.yearLevel??8)-(b.yearLevel??8))*(skillSort.startsWith('Lowest')?1:-1):(a.classAverageMastery-b.classAverageMastery)*(skillSort.startsWith('Lowest')?1:-1));
 const matrix=visible.flatMap(s=>{const r=skillsData.students.find(r=>r.studentId===s.studentId);return r?[{id:s.studentId,name:s.studentName,avatar:s.avatarUrl,values:skills.map(skill=>r.skillMasteries[skill.skillId]??0),baseline:skills.map(skill=>(r.skillMasteriesAtDueDate??r.skillMasteries)[skill.skillId]??0)}]:[]});

 return <section className="tc-report readiness-tables"><div className="tc-report-title"><div className="tc-report-tabs" role="tablist" aria-label="Report views">{['Students','Questions','Skills'].map(t=><button role="tab" aria-selected={tab===t} className={tab===t?'active':''} key={t} onClick={()=>setTab(t)}><i className="tc-report-tab-icon" style={{maskImage:`url(/assets/${t==='Skills'?'report-header/skills':'report-controls/'+t.toLowerCase()}.svg)`}}/>{t}</button>)}</div>{tab!=='Skills'&&<DisplayPanel columns={tab==='Students'?columns:questionColumns} students={tab==='Students'}/>}</div>
 {tab==='Questions'?<QuestionsReport adaptive rows={students.map(asAttempt)} questionData={questions} now={now} onOpen={question=>setDetail({question})}/>:<>
 <div className="tc-filterbar">
  {hasMultipleGroups&&<MultiFilter label="Groups" options={groupOptions} value={groups} onChange={setGroups} neutral/>}
  {tab==='Students'?<>
   <MultiFilter label="Readiness" options={[...Object.values(readinessLabels),'Unchecked']} value={readiness} onChange={onReadiness}/>
   <ProgressControl value={progress} onChange={setProgress}/>
   <MultiFilter label="Results" samples={resultCandidates.map(s=>s.questionsAnswered?s.resultPercentage:null)} options={['Below 50%','50–79%','80–100%','Not started']} value={results} onChange={setResults}/>
   <MultiFilter label="Skills gaps" options={skillGapOptions} value={skillGaps} onChange={setSkillGaps} leadingIcon="/assets/readiness/gaps.svg"/>
  </>:<>
   <MultiFilter label="Skill type" options={['Prerequisite','Topic standards']} value={skillTypes} onChange={onSkillTypes} neutral/>
   <MultiFilter label="Skill priority" options={Object.values(priorityLabels)} value={priority.map(p=>priorityLabels[p])} onChange={v=>onPriority((Object.keys(priorityLabels) as SkillFilterBucket[]).filter(p=>v.includes(priorityLabels[p])))} neutral/>
  </>}
  {selected.length > 0 && <span className="table-selection-count" role="status">{selected.length} selected</span>}
  <div className="ar-filter-right">
   <button className="ar-results-note" onClick={()=>setAbout(true)}>About this report ⓘ</button>
   {tab==='Skills'&&<select aria-label="Skills by" value={skillSort} onChange={e=>setSkillSort(e.target.value)}>{['Lowest class mastery first','Highest class mastery first','Lowest year level first','Highest year level first'].map(s=><option key={s}>{s}</option>)}</select>}
   <input className="tc-search" aria-label="Search students" placeholder="Search students…" value={query} onChange={e=>setQuery(e.target.value)}/>
  </div>
 </div>
 {tab==='Students'?<div className="tc-table-scroll"><table><thead><DisplayRow ids={['identity',...cellColumns,'actions']}><th><div className="table-selection-heading">{selectAll}<StudentColumnSort value={['first','last'].includes(sort.key)?`${sort.key}-${sort.asc?'asc':'desc'}`:''} onChange={v=>{const [key,direction]=v.split('-');setSort({key,asc:direction==='asc'})}}>Students {visible.length} / {data.students.length}</StudentColumnSort></div></th>{heading('progress','Progress')}{heading('results','Result')}{heading('marks','Marks')}{heading('readiness','Readiness')}{heading('prerequisites','Skills')}{heading('masteryAverage','Avg Mastery')}{heading('questions','Questions')}{heading('time','Time spent')}<th>Flags</th><th>Time away</th><th aria-label="Row actions"/></DisplayRow></thead><tbody>{visible.map(s=>{const attempt=asAttempt(s),evidence=skillsData.students.find(r=>r.studentId===s.studentId),mastery=evidence?.averageMastery;return <DisplayRow key={s.studentId} ids={['identity',...cellColumns,'actions']} className={selected.includes(s.studentId)?'selected':''}><td><div className="tc-student"><input type="checkbox" aria-label={`Select ${s.studentName}`} checked={selected.includes(s.studentId)} onChange={e=>setSelected(e.target.checked?[...selected,s.studentId]:selected.filter(id=>id!==s.studentId))}/><DisplayAvatar name={s.studentName} src={s.avatarUrl}/><strong><DisplayName name={s.studentName}/></strong><button className="tr-student-scorecard" aria-label={`Open scorecard for ${s.studentName}`} onClick={()=>setDetail({student:s.studentId})}><i className="tr-scorecard-icon"/></button></div></td><td><ProgressDisplay student={attempt} now={now} variant="01" custom percentage required={{done:s.questionsAnswered,before:s.questionsAnswered,total:s.totalQuestions}}/></td><td><ResultChip percent={s.questionsAnswered?s.resultPercentage:null} provisional={h.status!=='expired'}/></td><td>{s.markCorrect} / {s.markTotal}</td><td><ReadinessChip student={s} current={current} onOpen={()=>setDetail({student:s.studentId})}/></td><td>{evidence?`${evidence.proficientSkillsCount} / ${evidence.totalSkillsCount} proficient`:"—"}</td><td>{mastery!==undefined?<span className="readiness-average"><SkillBadge value={mastery}/>{mastery.toFixed(1)}</span>:"—"}</td><td><QuestionBreakdownValues cells={breakdown(s)}/></td><td>{s.timeSpentMinutes}m</td><td><FlagChips student={s} name={s.studentName} avatarUrl={s.avatarUrl}/></td><td className="rf-time">{timeAway(s)}</td><td><StudentRowMenu avatarUrl={s.avatarUrl} student={attempt} progressive reportingOnly onScorecard={()=>setDetail({student:s.studentId})} onWorkbook={()=>setDetail({student:s.studentId})} onControls={()=>{}} onAction={()=>{}}/></td></DisplayRow>})}</tbody></table>{!visible.length&&<p className="tc-empty">No students match these filters.</p>}</div>:<SkillsMatrix compact renderReadiness={id=><ReadinessChip iconOnly student={data.students.find(s=>s.studentId===id)!} current={current} onOpen={()=>setDetail({student:id})}/>} selected={selected} onSelection={setSelected} renderActions={id=>{const s=data.students.find(s=>s.studentId===id)!;return <StudentRowMenu avatarUrl={s.avatarUrl} student={asAttempt(s)} progressive reportingOnly onScorecard={()=>setDetail({student:id})} onWorkbook={()=>setDetail({student:id})} onControls={()=>{}} onAction={()=>{}}/>}} rows={matrix} skills={skills.map(s=>({id:s.skillId,code:s.skillCode??s.skillId,category:s.skillType==='topic-standard'?'current-grade' as const:'prerequisite' as const,isNew:current&&s.skillType==='topic-standard',name:`Year ${s.yearLevel??8} · ${s.skillName}`}))} total={data.students.length} current={current} onOpen={student=>setDetail({student})}/>}</>}
 {about&&<ReadinessAbout onClose={()=>setAbout(false)}/>}
 {detail&&<ReadinessReportSheet data={data} students={students} questions={questions} detail={detail} onDetail={setDetail} onClose={()=>setDetail(null)} current={current} onCurrent={onCurrent}/>}
 </section>;
}
