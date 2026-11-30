import {useId} from 'react';

const artwork:Record<string,string> = {
 'whole numbers':'whole-numbers',
 'powers, factors and multiples':'number-theory',
 integers:'integers',
 fractions:'fractions',
 decimals:'decimals',
 percentages:'percentages',
 'decimals and percentages':'decimals',
 ratios:'ratios',
 'ratios and rates':'ratios-and-rates',
 algebra:'algebra',
 'algebraic expressions':'algebra',
 equations:'linear-equations',
 'linear equations':'linear-equations',
 'number plane':'linear-relationships',
 'linear relationships':'linear-relationships',
 'angles, lines, and shapes':'angles',
 'angles, lines and shapes':'angles',
 geometry:'geometry',
 'length and area':'length',
 'solids and volume':'volume',
 measurement:'measurement',
 transformations:'transformations',
 probability:'probability',
 statistics:'statistics',
 'financial mathematics':'financial-mathematics',
 'pythagoras and trigonometry':'pythagoras-theorem',
 'problem solving':'problem-solving',
};

export function TopicBadge({topic}:{topic:string}){
 const badge=artwork[topic.trim().toLowerCase()];
 if(!badge)return null;
 return <img className="tp-topic-badge" src={`/assets/topic-badges/${badge}.png`} width={40} height={40} alt=""/>;
}

export function TopicWatermark({topic}:{topic:string}){
 const filterId=useId();
 const badge=artwork[topic.trim().toLowerCase()];
 if(!badge)return null;
 return <svg className="tp-ts-topic-watermark" viewBox="8 12 84 76" aria-hidden="true" focusable="false">
  <defs>
   <filter id={filterId} colorInterpolationFilters="sRGB">
    {/* The light foreground in the existing badges supplies the watermark silhouette. */}
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .2126 .7152 .0722 0 -.6"/>
    <feComponentTransfer result="glyph">
     <feFuncA type="linear" slope={8}/>
    </feComponentTransfer>
    <feFlood floodColor="currentColor"/>
    <feComposite in2="glyph" operator="in"/>
   </filter>
  </defs>
  <image href={`/assets/topic-badges/${badge}.png`} width={100} height={100} filter={`url(#${filterId})`}/>
 </svg>;
}
