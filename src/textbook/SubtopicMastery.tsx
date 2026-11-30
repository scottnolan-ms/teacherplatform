import {useId,useState} from 'react';
import {StudentSelectionBar,StudentTableHeading,StudentTableIdentity} from './StudentTableControls';
import {MasteryWarningIcon,ProgressIcon,SubtopicMasteryChip} from './EvidenceUI';
import {averageLevel,levels,masteryScore,subtopicAttention,subtopicNumber} from './model';
import type {Learner,TopicPlan} from './model';

export function SubtopicMastery({topic,chapter,roster,rows,initialSubtopic,onStudent,selectedStudents,onSelection,onAssign,sort,onSort}:{
 topic:TopicPlan;chapter:number;roster:Learner[];rows:number[][];initialSubtopic?:string;
 onStudent:(id:string,subtopic?:string)=>void;selectedStudents:string[];onSelection:(ids:string[])=>void;
 onAssign:(students:Learner[])=>void;sort:string;onSort:(sort:string)=>void;
}){
 const [selected,setSelected]=useState<string[]>(()=>initialSubtopic?[initialSubtopic]:[]);
 const [attentionOnly,setAttentionOnly]=useState(false);
 const tableId=useId();
 const subtopics=topic.subtopics.map((name,index)=>{
  const values=rows[index];
  const attention=subtopicAttention(values,index<topic.introduced);
  const mean=averageLevel(values);
  return {name,values,attention,mean,tier:Math.floor(mean),number:subtopicNumber(chapter,index),reported:values.filter(Boolean).length,count:attention.filter(Boolean).length};
 });
 const hasSelection=selected.length>0;
 const isSelected=(name:string)=>selected.includes(name);
 const inScope=(name:string)=>!hasSelection||isSelected(name);
 const toggle=(name:string)=>setSelected(current=>current.includes(name)?current.filter(value=>value!==name):[...current,name]);
 const [namePart,direction]=sort.split('-');
 const sortName=(name:string)=>namePart==='last'?name.trim().split(/\s+/).at(-1)??name:name;
 const people=roster.map((student,index)=>({student,index}))
  .filter(({index})=>!attentionOnly||subtopics.some(subtopic=>inScope(subtopic.name)&&subtopic.attention[index]))
  .sort((a,b)=>(direction==='asc'?1:-1)*(sortName(a.student.name).localeCompare(sortName(b.student.name))||a.student.name.localeCompare(b.student.name)));
 const visible=people.map(({student})=>student);
 return <div className="tp-subtopic-mastery-view">
  <div className="tp-subtopic-mastery-controls">
   <div className="tp-subtopic-mastery-tiles tp-mastery-scale" role="group" aria-label="Filter results by subtopic">
    {subtopics.map(subtopic=><button type="button" key={subtopic.name} className={`tp-segment-${subtopic.tier} tp-subtopic-mastery-tile`}
     aria-pressed={isSelected(subtopic.name)} aria-controls={tableId} onClick={()=>toggle(subtopic.name)}>
     <span className="tp-subtopic-tile-heading">
      <strong>{subtopic.number} {subtopic.name}</strong>
      <span className="tp-readiness-indicator" aria-hidden="true"/>
     </span>
     <span className="tp-subtopic-tile-result"><ProgressIcon value={subtopic.tier}/>{levels[subtopic.tier]}{subtopic.mean>0&&` · ${masteryScore(subtopic.mean)}`}</span>
     <span>{subtopic.reported} of {roster.length} with evidence</span>
     {subtopic.count>0&&<span className="tp-subtopic-attention"><MasteryWarningIcon/> {subtopic.count} need attention</span>}
    </button>)}
   </div>
   <div className="tp-subtopic-mastery-filters">
    <button type="button" className="tp-outline" disabled={!hasSelection} onClick={()=>setSelected([])}>Clear selection</button>
    <label className="tp-attention-filter"><input type="checkbox" checked={attentionOnly} onChange={e=>setAttentionOnly(e.target.checked)}/> Needs attention</label>
   </div>
  </div>
  <StudentSelectionBar selected={selectedStudents} visible={visible} roster={roster} onClear={()=>onSelection([])} onAssign={onAssign}/>
  <div id={tableId} className="tp-table-wrap">
   <table className="tp-table tp-student-table tp-subtopic-mastery-table">
    <thead><tr><th scope="col" aria-sort={direction==='asc'?'ascending':'descending'}><StudentTableHeading visible={visible} total={roster.length}
     selected={selectedStudents} onSelection={onSelection} sort={sort} onSort={onSort}/></th><th scope="col">Subtopic mastery</th></tr></thead>
    <tbody>
     {people.map(({student,index})=><tr key={student.id} className={selectedStudents.includes(student.id)?'selected':undefined}>
      <th scope="row"><StudentTableIdentity student={student} selected={selectedStudents} onSelection={onSelection}
       onOpen={()=>onStudent(student.id,selected.length===1?selected[0]:undefined)}/></th>
      <td><div className="tp-numbered-mastery-chips">{subtopics.map(subtopic=><SubtopicMasteryChip key={subtopic.name} number={subtopic.number} name={subtopic.name}
       values={[subtopic.values[index]]} attention={Number(subtopic.attention[index])} dimmed={!inScope(subtopic.name)} individual/>)}</div></td>
     </tr>)}
    </tbody>
   </table>
   {!people.length&&<p className="tp-footnote" role="status">{roster.length?'No students need attention for the selected subtopics.':'No students in this class.'}</p>}
  </div>
 </div>;
}
