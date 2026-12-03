import {useLayoutEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';

type Placement='above'|'below'|'left'|'right';

export function AnchoredTooltip({anchor,id,className,children,role='tooltip',arrow=false,preferBelow=false}:{anchor:DOMRect;id:string;className:string;children:ReactNode;role?:'tooltip'|'dialog';arrow?:boolean;preferBelow?:boolean}) {
 const ref=useRef<HTMLDivElement>(null);
 const [position,setPosition]=useState<{left:number;top:number;placement:Placement;offset:number}>({left:anchor.left,top:anchor.bottom+8,placement:'below',offset:0});
 useLayoutEffect(()=>{
  const box=ref.current?.getBoundingClientRect();
  if(!box)return;
  const gap=8,margin=8;
  const x=anchor.left+anchor.width/2,y=anchor.top+anchor.height/2;
  const maxLeft=window.innerWidth-box.width-margin,maxTop=window.innerHeight-box.height-margin;
  const above=anchor.top-box.height-gap,below=anchor.bottom+gap;
  const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(value,max));
  if(arrow&&above<margin&&below>maxTop){
   const left=anchor.left-box.width-gap,right=anchor.right+gap;
   if(left>=margin||right<=maxLeft){
    const placement=left>=margin?'left':'right';
    const top=clamp(y-box.height/2,margin,maxTop);
    setPosition({left:placement==='left'?left:right,top,placement,offset:clamp(y-top,12,box.height-12)});
    return;
   }
  }
  const left=clamp(x-box.width/2,margin,maxLeft);
  const placement=preferBelow&&below<=maxTop?'below':above>=margin?'above':'below';
  setPosition({left,top:placement==='above'?above:clamp(below,margin,maxTop),placement,offset:clamp(x-left,12,box.width-12)});
 },[anchor,arrow,children,preferBelow]);
 const {left,top,placement,offset}=position;
 return createPortal(<div ref={ref} id={id} role={role} className={className} style={{left,top}}>
  {children}
  {arrow&&<span className="anchored-tooltip-arrow" aria-hidden="true" data-placement={placement}
   style={placement==='above'||placement==='below'?{left:offset}:{top:offset}}/>}
 </div>,document.body);
}
