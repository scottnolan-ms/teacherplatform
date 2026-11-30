import {paceStatus} from './model';
import type {TopicPages,TopicPlan} from './model';

export type TopicOrder='sequence'|'textbook';

export function topicNavigationEntries(topics:TopicPlan[],order:TopicOrder,pages:Map<string,TopicPages>,average:(topic:TopicPlan)=>number,focus:string){
 return topics.map((topic,index)=>{
  const pace=paceStatus(topic);
  const topicPages=pages.get(topic.name);
  return {
   name:topic.name,
   label:order==='sequence'?String(index+1).padStart(2,'0'):'',
   number:topicPages?.number??index+1,
   pages:topicPages,
   introduced:topic.introduced,
   total:topic.subtopics.length,
   pace:pace.status==='Behind'?`Behind by ${-pace.delta}`:pace.status==='Ahead'?`Ahead by ${pace.delta}`:pace.status,
   paceClass:`tp-pace-${pace.status.toLowerCase().replace(' ','-')}`,
   average:average(topic),
   focus:topic.name===focus,
  };
 });
}

export type TopicEntry=ReturnType<typeof topicNavigationEntries>[number];
