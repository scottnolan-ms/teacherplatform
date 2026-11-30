import {sortStudentsByName,studentSortDirection} from '../components/student-name-sort';
import {StudentColumnSort,type StudentSortProps} from '../components/StudentColumnSort';
import {TableSelectAll} from '../components/TableSelectAll';
import {useId,useRef,useState} from 'react';
import type {ReactElement,ReactNode} from 'react';
import {AnchoredTooltip} from './AnchoredTooltip';
import {ReportIconButton} from './ReportIconButton';
import {DisplayAvatar,DisplayName,DisplayRow} from './TableDisplay';
import {masteryLevels} from './adaptive-data';
export type MatrixSkill={id:string;code:string;name:string;category?:'prerequisite'|'current-grade';isNew?:boolean};
export type MatrixStudent={id:string;name:string;avatar?:string;values:number[];baseline:number[]};
const average=(values:number[])=>values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):0;
export function SkillBadge({value}:{value:number}){const level=Math.max(0,Math.min(5,Math.round(value)));return <img className="ar-skill-badge" src={`/assets/adaptive/skill-${level}.svg`} alt={masteryLevels[level]}/>}
type SortDirection='ascending'|'descending';
type HeadingSort={direction?:SortDirection;onClick:()=>void};
const sortIcon=(direction?:SortDirection)=><i className="rp-sort-icon" aria-hidden="true"
 style={{maskImage:`url(/assets/report-controls/sort-${direction==='ascending'?'up':direction==='descending'?'down':'default'}.svg)`}}/>;
function MatrixSortHeading({label,sort}:{label:string;sort?:HeadingSort}){
 return sort?<button type="button" className="rp-sort" onClick={sort.onClick}>{label}{sortIcon(sort.direction)}</button>:label;
}
function SkillHeading({skill,sort}:{skill:MatrixSkill;sort?:HeadingSort}){
 const ref=useRef<HTMLButtonElement>(null),id=useId(),[anchor,setAnchor]=useState<DOMRect|null>(null);
 const show=()=>setAnchor(ref.current!.getBoundingClientRect());
 return <><button ref={ref} className={`matrix-skill-heading ${skill.isNew?'matrix-new-skill':''}`} onClick={sort?.onClick} onFocus={show} onBlur={()=>setAnchor(null)} onMouseEnter={show} onMouseLeave={()=>setAnchor(null)} onKeyDown={e=>{if(e.key==='Escape')setAnchor(null)}} aria-label={`${skill.isNew?'New current-grade skill: ':skill.category==='prerequisite'?'Prerequisite skill: ':''}${skill.code}${sort?', sort students':''}`} aria-describedby={anchor?id:undefined}>{skill.isNew&&<i className="matrix-new-icon" aria-hidden="true"/>}{skill.code}{sort&&sortIcon(sort.direction)}</button>{anchor&&<AnchoredTooltip anchor={anchor} id={id} className="ar-tooltip"><strong>{skill.code}</strong><p>{skill.category==='current-grade'?'Current-grade skill':skill.category==='prerequisite'?'Prerequisite skill':''}</p><p>{skill.name}</p></AnchoredTooltip>}</>;
}
export function SkillsMatrix({rows:sourceRows,skills,total,current,onOpen,compact=false,selected=[],onSelection,renderActions,renderReadiness,countLabel='Skills',readinessLabel,excludeMissing=false,codeHeadings=false,hideKey=false,averageLabel='Avg. mastery',headingSort,studentHeading,displayColumns}:{studentHeading?:StudentSortProps;displayColumns?:string[];headingSort?:(key:string)=>HeadingSort;codeHeadings?:boolean;hideKey?:boolean;averageLabel?:string;countLabel?:string;readinessLabel?:string;excludeMissing?:boolean;rows:MatrixStudent[];skills:MatrixSkill[];total:number;current:boolean;onOpen:(id:string,skill?:string)=>void;compact?:boolean;selected?:string[];onSelection?:(ids:string[])=>void;renderActions?:(id:string)=>ReactNode;renderReadiness?:(id:string)=>ReactNode}){
 const [nameSort,setNameSort]=useState('');
 const rows=studentHeading?sourceRows:sortStudentsByName(sourceRows,nameSort,row=>row.name);
 // Views where zero means no evidence leave it out of averages instead of counting it as a low level.
 const mean=(values:number[])=>average(excludeMissing?values.filter(v=>v>0):values);
 const toggleAll=(checked:boolean)=>onSelection?.(checked?[...new Set([...selected,...rows.map(r=>r.id)])]:selected.filter(id=>!rows.some(r=>r.id===id)));
 const activity=(r:MatrixStudent)=><ReportIconButton icon="skills-activity" label={`Skills activity for ${r.name}`} onClick={()=>onOpen(r.id)}/>;
 const ids=['identity',...(displayColumns??[]),...skills.map(skill=>skill.id),'actions'];
 const row=(content:ReactElement<{children:ReactNode}>,className?:string,key?:string)=>displayColumns
  ?<DisplayRow key={key} ids={ids} className={className}>{content.props.children}</DisplayRow>
  :<tr key={key} className={className}>{content}</tr>;
 const selectAll=onSelection&&<TableSelectAll label="Select all students in skills table" rowCount={rows.length} selectedCount={rows.filter(r=>selected.includes(r.id)).length} onChange={toggleAll}/>;
 const studentLabel=<StudentColumnSort {...(studentHeading??{value:nameSort,onChange:setNameSort})}>Student {rows.length} / {total}</StudentColumnSort>;
 return <>{!compact&&!hideKey&&<div className="ar-skill-key"><span>{current?'Current mastery · growth since the task snapshot':'Task snapshot · skills evidenced in this task'}</span>{[5,4,3,2,1,0].map(level=><span key={level}><SkillBadge value={level}/>{masteryLevels[level]}</span>)}</div>}<div className="tc-table-scroll"><table className={`ar-skills-table ${compact?'matrix-frozen':''} ${renderReadiness?'matrix-has-readiness':''}`}><thead>{row(<>{compact&&<th className="matrix-select">{selectAll}</th>}<th className="matrix-student" aria-sort={studentSortDirection(studentHeading?.value??nameSort)}>{!compact&&selectAll?<div className="table-selection-heading">{selectAll}{studentLabel}</div>:studentLabel}</th><th className="matrix-average" aria-sort={headingSort?.('average').direction}><MatrixSortHeading label={averageLabel} sort={headingSort?.('average')}/></th><th className="matrix-count">{countLabel} / {skills.length}</th>{renderReadiness&&<th className="matrix-readiness" aria-label={readinessLabel?undefined:"Readiness"}>{readinessLabel}</th>}{compact&&<th className="matrix-activity" aria-label="Skills activity"/>}{skills.map(s=><th key={s.id} className="matrix-skill" aria-sort={headingSort?.(s.id).direction}>{compact||codeHeadings?<SkillHeading skill={s} sort={headingSort?.(s.id)}/>:<>{s.code}<small>{s.name}</small></>}</th>)}<th className="matrix-actions" aria-label={compact?'Row actions':'Mastery activity'}/></>)}</thead><tbody>{rows.length>0&&row(<>{compact&&<td className="matrix-select"/>}<td className="matrix-student">Average</td><td className="matrix-average"><SkillBadge value={mean(rows.flatMap(r=>r.values))}/></td><td className="matrix-count">{(rows.reduce((n,r)=>n+r.values.filter(v=>v>=4).length,0)/rows.length).toFixed(1)} / {skills.length}</td>{renderReadiness&&<td className="matrix-readiness"/>}{compact&&<td className="matrix-activity"/>}{skills.map((s,i)=><td key={s.id} className="matrix-skill"><SkillBadge value={mean(rows.map(r=>r.values[i]))}/></td>)}<td className="matrix-actions"/></>,'ar-average')}{rows.map(r=>{
  const rowCheckbox=onSelection&&<input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.includes(r.id)} onChange={e=>onSelection?.(e.target.checked?[...selected,r.id]:selected.filter(id=>id!==r.id))}/>;
  const studentLink=<button className="tr-student-link" onClick={()=>onOpen(r.id)}><DisplayAvatar name={r.name} src={r.avatar}/><DisplayName name={r.name}/></button>;
  return row(<>{compact&&<td className="matrix-select">{rowCheckbox}</td>}<td className="matrix-student">{!compact&&rowCheckbox?<div className="tc-student">{rowCheckbox}{studentLink}</div>:studentLink}</td><td className="matrix-average"><SkillBadge value={mean(r.values)}/></td><td className="matrix-count">{r.values.filter(v=>v>=4).length} / {skills.length}</td>{renderReadiness&&<td className="matrix-readiness">{renderReadiness(r.id)}</td>}{compact&&<td className="matrix-activity">{activity(r)}</td>}{skills.map((s,i)=>{const growth=r.values[i]-r.baseline[i];return <td key={s.id} className={`matrix-skill ${current&&growth>0?'ar-growth-cell':''}`}><button className="ar-skill-button" aria-label={`${r.name}, ${s.name}: ${masteryLevels[Math.round(r.values[i])]}. View evidence`} onClick={()=>onOpen(r.id,s.id)}><SkillBadge value={r.values[i]}/>{current&&<span>{growth>0?`↑ ${growth}`:'–'}</span>}</button></td>})}<td className="matrix-actions">{compact?renderActions?.(r.id):activity(r)}</td></>,selected.includes(r.id)?'selected':undefined,r.id)})}</tbody></table>{!rows.length&&<p className="tc-empty">No students match these filters.</p>}</div></>;
}
