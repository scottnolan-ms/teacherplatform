import {StudentColumnSort} from '../components/StudentColumnSort';
import {TableSelectAll} from '../components/TableSelectAll';
import {DisplayAvatar,DisplayName} from '../test-controls/TableDisplay';
import type {Learner} from './model';

export function StudentTableHeading({visible,total,selected,onSelection,sort,onSort}:{
 visible:Learner[];total:number;selected:string[];onSelection:(ids:string[])=>void;sort:string;onSort:(sort:string)=>void;
}){
 const visibleIds=new Set(visible.map(student=>student.id));
 return <div className="table-selection-heading">
  <TableSelectAll rowCount={visible.length} selectedCount={selected.filter(id=>visibleIds.has(id)).length}
   onChange={checked=>onSelection(checked?[...new Set([...selected,...visibleIds])]:selected.filter(id=>!visibleIds.has(id)))}/>
  <StudentColumnSort value={sort} onChange={onSort}>Student {visible.length} / {total}</StudentColumnSort>
 </div>;
}

export function StudentTableIdentity({student,selected,onSelection,onOpen}:{
 student:Learner;selected:string[];onSelection:(ids:string[])=>void;onOpen:()=>void;
}){
 return <div className="tc-student">
  <input type="checkbox" aria-label={`Select ${student.name}`} checked={selected.includes(student.id)}
   onChange={e=>onSelection(e.target.checked?[...selected,student.id]:selected.filter(id=>id!==student.id))}/>
  <button type="button" className="tr-student-link" onClick={onOpen}><DisplayAvatar name={student.name}/><DisplayName name={student.name}/></button>
 </div>;
}

export function StudentSelectionBar({selected,visible,roster,onClear,onAssign}:{
 selected:string[];visible:Learner[];roster:Learner[];onClear:()=>void;onAssign:(students:Learner[])=>void;
}){
 const students=roster.filter(student=>selected.includes(student.id));
 if(!students.length)return null;
 const hidden=students.filter(student=>!visible.some(row=>row.id===student.id)).length;
 return <div className="tc-bulk tp-student-selection" aria-label="Selected students">
  <strong role="status">{students.length} selected{hidden>0&&` · ${hidden} outside current filters`}</strong>
  <button type="button" className="tp-outline" onClick={()=>onAssign(students)}>Assign to selected</button>
  <button type="button" className="tc-text" onClick={onClear}>Clear student selection</button>
 </div>;
}
