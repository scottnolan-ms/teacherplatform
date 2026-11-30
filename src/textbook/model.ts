import type {DashboardClass} from '../dashboard/model';
import {topics as defaultTopics} from '../dashboard/model';
export type TopicPlan={name:string;state:'Planned'|'Teaching'|'Taught';start:string;end:string;introduced:number;subtopics:string[];prerequisites:string[]};
export type Plan={focus:string;topics:TopicPlan[]};
export type Learner={id:string;name:string};
export type Readiness='Ready'|'Partially ready'|'Not ready'|'Unchecked';
export const levels=['No evidence','Exploring','Emerging','Familiar','Proficient','Mastered'];
const content:Record<string,[string[],string[]]>={
 'Whole numbers':[['Place value','Addition and subtraction','Multiplication','Division','Order of operations'],['Recall multiplication facts','Use place value']],
 'Integers':[['Representing integers','Comparing integers','Adding and subtracting integers','Multiplying and dividing integers'],['Order whole numbers','Use a number line']],
 'Fractions':[['Equivalent fractions','Comparing fractions','Adding and subtracting fractions','Multiplying fractions','Dividing fractions'],['Find common factors','Use multiplication facts']],
 'Decimals and percentages':[['Decimal place value','Comparing decimals','Converting decimals and percentages','Percentage of a quantity','Percentage change'],['Equivalent fractions','Multiply and divide by 100']],
 'Linear equations':[['One-step equations','Two-step equations','Equations with brackets','Unknowns on both sides','Modelling with equations'],['Use inverse operations','Calculate with integers']],
 'Algebraic expressions':[['Writing expressions','Substitution','Collecting like terms','Expanding brackets','Factorising expressions'],['Use order of operations','Multiply integers']],
 'Measurement':[['Length and perimeter','Area of rectangles','Area of triangles','Volume','Converting units'],['Multiply decimals','Convert metric units']],
 'Geometry':[['Angle relationships','Angles in triangles','Angles in polygons','Geometric reasoning'],['Measure angles','Identify shapes']],
 'Statistics':[['Collecting data','Displaying data','Mean and median','Interpreting distributions'],['Read scales','Calculate averages']],
 'Probability':[['Describing chance','Sample spaces','Calculating probabilities','Experimental probability'],['Simplify fractions','List outcomes']],
 'Ratios and rates':[['Writing ratios','Equivalent ratios','Dividing in a ratio','Unit rates'],['Equivalent fractions','Divide whole numbers']],
 'Financial mathematics':[['Money calculations','Best buys','Discounts','Simple interest'],['Find percentages','Calculate with decimals']],
 'Transformations':[['Translations','Reflections','Rotations','Enlargement'],['Plot coordinates','Identify symmetry']],
 'Pythagoras and trigonometry':[['Pythagoras’ theorem','Finding a shorter side','Trigonometric ratios','Finding lengths'],['Calculate square roots','Use ratios']],
 'Linear relationships':[['Coordinates','Gradient','Intercepts','Graphing linear relationships'],['Substitute into expressions','Plot coordinates']],
 'Problem solving':[['Representing a problem','Choosing a strategy','Checking a solution'],['Use order of operations','Interpret mathematical statements']],
};
const DAY=86400000,iso=(ms:number)=>new Date(ms).toISOString().slice(0,10);
// Illustrative plan dates: four days per subtopic, laid end to end so the focus topic's coverage matches the class pace.
function seedDates(topics:TopicPlan[],focusIndex:number,focus:DashboardClass['focus']):TopicPlan[]{
 if(focusIndex<0)return topics;
 const days=(t:TopicPlan)=>t.subtopics.length*4,f=topics[focusIndex];
 const through=Math.max(0,Math.min(.95,(f.introduced+(focus?.pace==='Behind'?.5:focus?.pace==='Ahead'?-1.5:-.5))/Math.max(1,f.subtopics.length)));
 let cursor=Date.parse(DEMO_DATE)-Math.round(through*days(f))*DAY-topics.slice(0,focusIndex).reduce((n,t)=>n+days(t),0)*DAY;
 return topics.map((t,i)=>{const start=cursor;cursor+=days(t)*DAY;return {...t,start:i===focusIndex&&focus?.start||iso(start),end:i===focusIndex&&focus?.end||iso(cursor-DAY)}});
}
export function seedPlan(item:Pick<DashboardClass,'textbook'|'focus'>&{id?:string}):Plan{
 const names=[...new Set([...(item.textbook?.topics??defaultTopics),...(item.focus?[item.focus.topic]:[])])];
 // The featured class teaches these chapters in a different order from the book.
 if(item.id==='dash-7a'&&!item.textbook&&item.focus?.topic==='Decimals and percentages'){
  names.splice(0,6,names[1],names[0],names[4],names[3],names[2],names[5]);
 }
 const focus=item.focus?.topic??'';const focusIndex=names.indexOf(focus);
 return {focus,topics:seedDates(names.map((name,i)=>{const [subtopics,prerequisites]=content[name]??[[`Representing ${name.toLowerCase()}`,`Working with ${name.toLowerCase()}`,`Applying ${name.toLowerCase()}`],['Use number operations','Interpret mathematical statements']];return {name,subtopics,prerequisites,state:i===focusIndex?'Teaching':i<focusIndex?'Taught':'Planned',start:'',end:'',introduced:i<focusIndex?subtopics.length:i===focusIndex?Math.min(item.focus?.done??0,subtopics.length):0}}),focusIndex,item.focus??null)};
}
// Recognise the older 7A example without replacing independently edited plans.
export function refreshFeaturedJourney(saved:Plan,seed:Plan):Plan{
 const oldNames=['Integers','Whole numbers','Fractions','Linear equations','Decimals and percentages'];
 const oldCoverage=[4,5,5,0,3];
 if(saved.focus!==seed.focus||saved.topics.length!==seed.topics.length) return saved;
 const matches=saved.topics.every((topic,i)=>i<oldNames.length
  ?topic.name===oldNames[i]&&topic.introduced===oldCoverage[i]
  :topic.name===seed.topics[i].name&&topic.introduced===seed.topics[i].introduced);
 if(!matches)return saved;
 if(saved.topics[2].state!=='Taught'||saved.topics[3].state!=='Planned')return saved;
 const savedByName=new Map(saved.topics.map(topic=>[topic.name,topic]));
 return {...saved,topics:seed.topics.map((topic,index)=>{
  if(index<2||index>4)return savedByName.get(topic.name)??topic;
  const {start,end}=saved.topics[index];
  return {...topic,...savedByName.get(topic.name),state:topic.state,introduced:topic.introduced,start,end};
 })};
}

export function subtopicComplete(values:number[]){
 return values.filter(value=>value>=3).length>values.length/2;
}

// Low results warrant follow-up. Missing evidence warrants follow-up once most of the class has completed the subtopic.
export function subtopicAttention(values:number[],introduced:boolean){
 if(!introduced)return values.map(()=>false);
 const complete=subtopicComplete(values);
 return values.map(value=>value===0?complete:value<3);
}

export const subtopicNumber=(chapter:number,index:number)=>`${chapter}.${String(index+1).padStart(2,'0')}`;

export type SupportFlag={topic:string;subtopic:string;mastery:number};

export function priorSubtopicSupport(plan:Plan,evidence:(topic:TopicPlan)=>number[][],today=DEMO_DATE){
 const focusIndex=plan.topics.findIndex(topic=>topic.name===plan.focus);
 const prior=focusIndex>=0?plan.topics.slice(0,focusIndex):plan.topics.filter(topic=>
  topic.state==='Taught'||(topic.end!==''&&topic.end<today));
 const flags=new Map<number,SupportFlag[]>();
 for(const topic of prior){
  const introduced=evidence(topic).slice(0,topic.introduced);
  introduced.forEach((row,index)=>{
   const attention=subtopicAttention(row,true);
   row.forEach((mastery,student)=>{
    if(!attention[student])return;
    const flag={topic:topic.name,subtopic:topic.subtopics[index],mastery};
    const existing=flags.get(student);
    if(existing)existing.push(flag);
    else flags.set(student,[flag]);
   });
  });
 }
 return flags;
}

export function averageLevel(values:number[]){
 const known=values.filter(value=>value>0);
 return known.length?known.reduce((sum,value)=>sum+value,0)/known.length:0;
}

export function averageLevelsByStudent(subtopics:number[][],students:number){
 return Array.from({length:students},(_,i)=>averageLevel(subtopics.map(row=>row[i])));
}

// 7A: secure number foundations, a mixed equations unit, and decimals in progress.
const featuredMastery:Record<string,number[][]>={
 'Integers':[[0,2,3,3,3,4,4,4,5,5]],
 'Whole numbers':[[0,3,3,3,4,4,4,5,5,5]],
 'Linear equations':[[0,1,2,2,3,3,3,4,4,5]],
 'Decimals and percentages':[
  [0,2,2,3,3,4,4,4,5,5],
  [0,1,2,3,3,3,4,4,5,5],
  [0,1,2,2,2,3,3,4,4,5],
 ],
};
const featuredPrerequisites=new Set([...Object.keys(featuredMastery),'Fractions']);

function hash(value:string){let h=[...value].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,17);h=Math.imul(h^(h>>>16),0x45d9f3b);return (h^(h>>>16))>>>0}
// Illustrative evidence only. Zero is absence of evidence, never a low mastery level.
export function mastery(classId:string,studentId:string,topic:TopicPlan,index:number,hasHistory=true):number{
 if(!hasHistory)return 0;
 if(classId==='dash-7a'){
  const profiles=featuredMastery[topic.name];
  const profile=profiles?.length===1?profiles[0]:profiles?.[index];
  return profile?.[hash(`${studentId}/${topic.name}/${index}/mastery`)%profile.length]??0;
 }
 const n=hash(`${classId}/${studentId}/${topic.name}/${index}`);
 const stage=['Whole numbers','Integers'].includes(topic.name)?1:['Fractions','Decimals and percentages','Linear equations','Algebraic expressions'].includes(topic.name)?2:0;
 if(stage===0)return n%9===0?4:0;
 if(n%11===0)return 0;
 return stage===1?3+n%3:1+n%5;
}
export function prerequisiteLevels(classId:string,studentId:string,topic:TopicPlan,hasHistory=true){
 const hasEvidence=hasHistory&&(classId!=='dash-7a'||featuredPrerequisites.has(topic.name));
 return topic.prerequisites.map((_,i)=>{
  if(!hasEvidence||hash(`${classId}/${studentId}/${topic.name}/coverage`)%7===0)return 0;
  const level=hash(`${classId}/${studentId}/prereq/${topic.name}/${i}/evidence`);
  return classId==='dash-7a'&&['Whole numbers','Integers'].includes(topic.name)?[3,4,4,4,5,5][level%6]:level%6;
 });
}
export function readiness(values:number[]):Readiness{
 if(!values.length||values.every(v=>v===0))return 'Unchecked';
 if(values.every(v=>v>=4))return 'Ready';
 if(values.some(v=>v>0&&v<3))return 'Not ready';
 return 'Partially ready';
}
export function distribution(values:number[]){return levels.map((_,i)=>values.filter(v=>v===i).length)}
export function pacing(topic:TopicPlan){
 if(!topic.end)return 'No target date';
 return `${topic.introduced} of ${topic.subtopics.length} introduced · target ${new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(`${topic.end}T12:00:00Z`))}`;
}
const skillNames:Record<string,string[]>={
 'Decimal place value':['Identify the value of a decimal digit','Represent decimals on a number line'],
 'Comparing decimals':['Compare decimals with different place values','Order a set of decimals'],
 'Converting decimals and percentages':['Convert decimals to percentages','Convert percentages to decimals'],
 'Percentage of a quantity':['Find a percentage of a quantity','Use percentages in context'],
 'Percentage change':['Calculate a percentage increase','Calculate a percentage decrease'],
 'Equivalent fractions':['Generate equivalent fractions','Simplify fractions using common factors'],
 'Comparing fractions':['Compare fractions with unlike denominators','Order fractions on a number line'],
 'Adding and subtracting fractions':['Find a common denominator','Add and subtract unlike fractions'],
 'Multiplying fractions':['Multiply proper fractions','Multiply mixed numbers'],
 'Dividing fractions':['Divide by a unit fraction','Divide one fraction by another'],
};
export function subtopicSkills(name:string){return skillNames[name]??[`${name}: foundational skills`,`${name}: application and reasoning`]}
export function skillMastery(classId:string,studentId:string,topic:TopicPlan,subtopicIndex:number,skillIndex:number,hasHistory=true){const level=mastery(classId,studentId,topic,subtopicIndex,hasHistory);return level===0?0:Math.max(1,Math.min(5,level+(hash(`${studentId}/${topic.name}/${subtopicIndex}/${skillIndex}/skill`)%3)-1))}

export function scenarioValue(value:number,key:string,scenario:'current'|'split'|'limited'|'none'){
 const seed=[...key].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
 if(scenario==='none')return 0;
 if(scenario==='limited')return seed%4===0?value:0;
 if(scenario==='split')return seed%11===0?0:seed%2===0?1+seed%2:4+seed%2;
 return value;
}

export const DEMO_DATE='2026-10-23';
export function snapshot(value:number,key:string,date:string){
 if(!value||!date||date<'2026-09-01')return 0;
 const days=Math.max(0,Math.floor((Date.parse(DEMO_DATE)-Date.parse(date))/86400000));
 const seed=[...key].reduce((a,c)=>a+c.charCodeAt(0),0);
 if(days>seed%28+7)return 0;
 return Math.max(1,value-Math.floor(days/(7+seed%7)));
}

// Demo tasks carry no topic, so the topic is inferred from the title: an exact subtopic name wins, otherwise the
// topic sharing the most significant words. Production tasks would carry their own topic reference.
export function taskTopic(title:string,topics:Pick<TopicPlan,'name'|'subtopics'>[]):string|null{
 const text=title.toLowerCase();
 const exact=topics.find(t=>text.includes(t.name.toLowerCase())||t.subtopics.some(s=>text.includes(s.toLowerCase())));
 if(exact)return exact.name;
 const score=(name:string)=>name.toLowerCase().split(/\W+/).filter(w=>w.length>=5&&text.includes(w.slice(0,6))).length;
 const best=topics.map(t=>({name:t.name,score:score(t.name)})).sort((a,b)=>b.score-a.score)[0];
 return best&&best.score>0?best.name:null;
}

export const shortDate=(date:string,year=false)=>new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',...(year?{year:'numeric'}:{}),timeZone:'UTC'}).format(new Date(`${date}T12:00:00Z`));
// Subtopics the plan expects to be introduced by a date, spreading a topic's subtopics evenly across its dates.
export function plannedBy(t:TopicPlan,today=DEMO_DATE){
 const n=t.subtopics.length;
 if(!t.start||!t.end||t.end<=t.start)return t.introduced;
 if(today<t.start)return 0;
 return Math.ceil(Math.min(1,(Date.parse(today)-Date.parse(t.start))/(Date.parse(t.end)-Date.parse(t.start)))*n);
}
export type Pace={status:'No dates'|'Upcoming'|'On track'|'Behind'|'Ahead'|'Complete';delta:number};
export function paceStatus(t:TopicPlan,today=DEMO_DATE):Pace{
 if(t.state==='Taught'||t.subtopics.length>0&&t.introduced>=t.subtopics.length)return {status:'Complete',delta:0};
 if(!t.start||!t.end||t.end<=t.start)return {status:'No dates',delta:0};
 const delta=t.introduced-plannedBy(t,today);
 if(today<t.start&&!delta)return {status:'Upcoming',delta:0};
 return {status:delta<0?'Behind':delta>0?'Ahead':'On track',delta};
}

export const shiftDate=(date:string,days:number)=>new Date(Date.parse(`${date}T12:00:00Z`)+days*86400000).toISOString().slice(0,10);
// Weekdays between two dates, in weeks to the nearest half. Term holidays are not modelled.
export function schoolWeeks(start:string,end:string){
 let days=0;
 for(let d=Date.parse(`${start}T12:00:00Z`);d<=Date.parse(`${end}T12:00:00Z`);d+=86400000){const day=new Date(d).getUTCDay();if(day!==0&&day!==6)days++}
 return Math.max(.5,Math.round(days/5*2)/2);
}
// Illustrative guide length for a topic, from its number of subtopics.
export const guideWeeks=(subtopics:number)=>{const low=Math.max(1,Math.round(subtopics*.6)),high=Math.max(low,Math.round(subtopics*.8));return low===high?`${low}`:`${low} – ${high}`};

// Mastery scores are shown out of 100 (never as a percentage, to avoid confusion with results). Level bands: 1 → 0, 3 → 50, 5 → 100.
export const masteryScore=(mean:number)=>mean>0?Math.round(Math.max(0,Math.min(1,(mean-1)/4))*100):0;
export type PageRange={start:number;end:number};
export type TopicPages={number:number;start:number;end:number;subs:PageRange[]};
// Illustrative print page numbers: topics in textbook order, an opener, six pages per subtopic and a review spread.
export function pageRanges(topics:TopicPlan[],bookOrder:string[]){
 const at=(t:TopicPlan)=>{const i=bookOrder.indexOf(t.name);return i<0?bookOrder.length:i};
 const out=new Map<string,TopicPages>();let page=1;
 [...topics].sort((a,b)=>at(a)-at(b)).forEach((t,i)=>{const start=page;page+=2;const subs=t.subtopics.map(()=>{const s=page;page+=6;return {start:s,end:page-1}});page+=2;out.set(t.name,{number:i+1,start,end:page-1,subs})});
 return out;
}
