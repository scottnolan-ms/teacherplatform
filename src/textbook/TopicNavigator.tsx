import {useEffect,useRef} from 'react';
import {TopicWatermark} from './TopicBadge';
import {ProgressIcon,SubtopicFlag} from './EvidenceUI';
import {levels,masteryScore} from './model';
import type {TopicEntry,TopicOrder} from './topic-navigation';

export function TopicNavigator({order,onOrder,hasSequence,entries,current,onTopic,overview=false}:{
 order:TopicOrder;onOrder:(order:TopicOrder)=>void;hasSequence:boolean;entries:TopicEntry[];
 current:string;onTopic:(name:string)=>void;overview?:boolean;
}){
 const list=useRef<HTMLElement>(null);
 useEffect(()=>{
  const nav=list.current,row=nav?.querySelector('[aria-current=true]');
  if(!nav||!row?.getClientRects().length)return;
  const item=row.getBoundingClientRect(),bounds=nav.getBoundingClientRect();
  const top=nav.querySelector('.tp-ts-order')?.getBoundingClientRect().bottom??bounds.top;
  if(item.top<top)nav.scrollBy({top:item.top-top});
  else if(item.bottom>bounds.bottom)nav.scrollBy({top:item.bottom-bounds.bottom});
 },[current,order]);
 return <nav className={`tp-ts-list${overview?' tp-student-topic-nav':''}`} aria-label="Topics" ref={list}>
  <div className="tp-ts-order">
   {hasSequence?<div className="tp-toggle" role="group" aria-label="Topic order">
    {(['sequence','textbook'] as const).map(value=><button type="button" key={value} className={order===value?'active':''}
     aria-pressed={order===value} onClick={()=>onOrder(value)}>{value==='sequence'?'My sequence':'Textbook order'}</button>)}
   </div>:<p className="tp-ts-order-label">Textbook order</p>}
   <select className="tp-ts-select" aria-label="Topic" value={current} onChange={e=>onTopic(e.target.value)}>
    {overview&&<option value="">Textbook overview</option>}
    {entries.map(entry=><option key={entry.name} value={entry.name}>
     {entry.label?`${entry.label} · `:''}Topic {entry.number} · {entry.name}{entry.focus?' (topic focus)':''}
    </option>)}
   </select>
  </div>
  {overview&&<button type="button" className={`tp-ts-overview${current===''?' active':''}`} aria-current={current===''} onClick={()=>onTopic('')}>
   <span className="tp-ts-textbook-icon" aria-hidden="true"/> <strong>Textbook overview</strong>
  </button>}
  {entries.map(entry=>{
   const active=entry.name===current;
   const tier=Math.floor(entry.average);
   return <button type="button" key={entry.name} className={`tp-ts-topic${active?' active':''}`}
    aria-current={active} onClick={()=>onTopic(entry.name)}>
    <span className="tp-number">
     <span className="tp-sr">{entry.label?'Sequence position ':'Topic '}</span>{entry.label||String(entry.number).padStart(2,'0')}
    </span>
    <span className="tp-ts-name">
     <span className="tp-ts-topic-title">
      <strong>{entry.name}</strong>{entry.focus&&<span className="tp-in-focus">In focus</span>}
     </span>
     <span className="tp-ts-signal">
      {entry.label&&<span className="tp-ts-topic-number" title={entry.pages?`Pages ${entry.pages.start}–${entry.pages.end} in the print textbook`:undefined}>Topic {entry.number}</span>}
      <span className="tp-subtopic-count"><SubtopicFlag/><span>{entry.introduced} of {entry.total}<span className="tp-sr"> subtopics introduced</span></span></span>
      {entry.average?<span className={`tp-subtopic-chip tp-mastery-chip-small tp-tier-${tier}`}>
       <ProgressIcon value={tier}/>{masteryScore(entry.average)}<span className="tp-sr"> out of 100, {levels[tier]} mastery</span>
      </span>:<span className="tp-ts-level tp-muted">No evidence</span>}
      {!overview&&<span className={`tp-pace ${entry.paceClass}`}>{entry.pace}</span>}
     </span>
    </span>
    {active&&<TopicWatermark topic={entry.name}/>}
   </button>;
  })}
 </nav>;
}
