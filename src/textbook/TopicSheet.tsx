import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import type {DashboardClass} from '../dashboard/model';
import {TextbookSheetHeader} from './TextbookSheetHeader';
import {TopicNavigator} from './TopicNavigator';
import type {TopicEntry,TopicOrder} from './topic-navigation';
type Props={suspended?:boolean;title:string;item:DashboardClass;order:TopicOrder;onOrder:(order:TopicOrder)=>void;hasSequence:boolean;entries:TopicEntry[];current:string;onTopic:(name:string)=>void;onClose:()=>void;header:ReactNode;children:ReactNode};

// A topic opened from the Overview: the topic list stays alongside so a teacher can move between topics without leaving the sheet.
export default function TopicSheet({title,item,order,onOrder,hasSequence,entries,current,onTopic,onClose,header,children,suspended=false}:Props){
 const [closing,setClosing]=useState(false);
 // Leaves with the same slide as it enters, then hands back to the Overview.
 const close=()=>{if(closing||suspended)return;setClosing(true);setTimeout(onClose,matchMedia('(prefers-reduced-motion: reduce)').matches?0:220)};
 const sheet=useRef<HTMLDivElement>(null);
 // Not a native modal: recommendation sheets and menus are portalled to the page and must be able to sit above this one.
 useEffect(()=>{const previous=document.activeElement as HTMLElement;sheet.current?.focus({preventScroll:true});return()=>{if(previous?.isConnected)previous.focus({preventScroll:true})}},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open],.rc-backdrop,.readiness-attention-dialog,:popover-open'))close()};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)});
 useEffect(()=>{sheet.current?.scrollTo({top:0})},[current]);
 return <div className={closing?'tp-ts-backdrop closing':'tp-ts-backdrop'} onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="tp-topic-sheet" role="dialog" inert={suspended} aria-modal="true" aria-label={title} tabIndex={-1} ref={sheet}>
  <TextbookSheetHeader item={item} title="Textbook progress" closeLabel="Close topic" onClose={close}/>
  <div className="tp-ts-body">
   <TopicNavigator order={order} onOrder={onOrder} hasSequence={hasSequence} entries={entries} current={current} onTopic={onTopic}/>
   <div className="tp-ts-main">{header}{children}</div>
  </div>
 </div></div>;
}
