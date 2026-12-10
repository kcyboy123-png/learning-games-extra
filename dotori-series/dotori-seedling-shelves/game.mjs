// 단단의 모종 선반 — story, places and text for the shared spring core.
// 단단 is the existing village neighbour r1 at (5,7), preserved unchanged.
import {STEPS,drawPot} from './steps.mjs';
import {buildYard} from './yard.mjs';
import {make,svgEl,svgRoot} from './widgets.mjs';

const T=(eyebrow,title,hint,act,arrived)=>[eyebrow,title,hint,act,arrived];
export const GAME={
 key:'dotori-seedling-shelves:v1',
 entry:'E',
 // E: fresh-entry spot on the sunlit lane where Dandan (r1) and the sample seedling rack are immediately in view.
 // D: talk spot in front of 단단 (r1 at 5,7) so Mongsil greets Dandan face-to-face without overlapping.
 // S: standing spot on the front-left lawn so even in portrait idle view the whole 2-tier shelf & 6-day sign stay in frame; A: shelf yard anchor.
 stops:{E:[5.85,8.05],D:[5.55,7.3],S:[9.58,14.78],A:[8.95,13.85]},
 legacyAt:{r1:'D'},
 places:{start:'마을 입구',E:'단단네 골목길',D:'단단네 집 앞',S:'단단의 모종 선반'},
 npc:{name:'단단',stop:'D',portrait:'assets/dandan.png'},
 yard:{stop:'S',anchor:'A',label:'단단의 모종 선반',build:buildYard},
 steps:STEPS,
 notebookTitle:'모종 수첩',
 waitLabel:'선반 정리 중…',
 ask:'모종마다 햇살을 받게, 선반에 같은 수씩 나란히 놓아 줄래?',
 finishLabel:'선반에 모종 올리기',
 report:'모종들이 나란히 햇살을 받겠네! 관찰표를 보고 함께 돌볼게. 고마워!',
 bookTitle:'내가 정리한 모종 선반',
 text:{
  ask:()=>T('첫 부탁','단단에게 가요','단단이 집 앞 햇살 모종 선반 곁에서 기다려요.','부탁 듣기','단단이 반갑게 손을 흔들어요.'),
  work:s=>T('모종 선반 '+(s.step+1)+'/'+STEPS.length,s.work.length?'모종 선반 정리를 이어가요':'모종 선반으로 가요','봄 씨앗마당의 선반에 모종을 놓아요.',s.work.length?'선반 이어 정리하기':'모종 선반 열기','먼저 방울토마토를 살펴봐요.'),
  report:()=>T('알리기','단단에게 돌아가요','모종을 나란히 놓았다고 단단에게 알려요.','단단에게 말하기','단단이 기다리고 있어요.'),
  done:()=>T('다시 보기','모종 선반이 푸릇푸릇해요','내가 정리한 모종 선반을 보러 가요.','선반 다시 보기',''),
  visit:()=>T('다시 보기','모종 선반이 푸릇푸릇해요','모종 선반으로 걸어가요.','모종 다시 보기','줄당 6개씩 맞춘 모종이 선반에서 자라고 있어요.'),
  growing:'모종이 선반에 자리 잡아요',
  revisit:'12개는 6개씩 두 줄, 18개는 6개씩 세 줄. 6일마다 함께 살펴요.',
  afterReport:'모종 선반 보러 가기'
 },
 shelfTags(work){
  const tags=make('ul','shelf-tags'),arranged=work?.[2],schedule=work?.[3];
  const items=[
   ['tomato','방울토마토',arranged?`${arranged.gcd}개씩 ${arranged.rows12}줄`:'12개'],
   ['marigold','금잔화',arranged?`${arranged.gcd}개씩 ${arranged.rows18}줄`:'18개'],
   ['calendar','함께 살피기',schedule?`${schedule.lcm}일마다`:'날짜 정하기']
  ];
  for(const [kind,label,value] of items){
   const tag=make('li','shelf-tag '+kind),icon=make('span','shelf-icon');icon.setAttribute('aria-hidden','true');
   if(kind==='calendar')icon.textContent='● ★';
   else{const art=svgRoot(28,28);art.removeAttribute('role');drawPot(art,14,15,11,kind);icon.append(art);}
   tag.append(icon,make('span','shelf-label',label),make('b','shelf-value',value));tags.append(tag);
  }
  return tags;
 },
 summary(work){
  const svg=svgRoot(470,142,'summary');
  svgEl('rect',{x:10,y:10,width:174,height:52,rx:9,fill:'#edd7b1',stroke:'#a98252','stroke-width':2},svg);
  svgEl('rect',{x:10,y:68,width:174,height:64,rx:9,fill:'#edd7b1',stroke:'#a98252','stroke-width':2},svg);
  for(let r=0;r<2;r++)for(let c=0;c<6;c++)drawPot(svg,26+c*28,28+r*22,7.5,'tomato');
  for(let r=0;r<3;r++)for(let c=0;c<6;c++)drawPot(svg,26+c*28,83+r*19,6.8,'marigold');
  const common=work[2]?.common??6;
  const lines=[
   [194,28,`12의 약수: 1, 2, 3, 4, 6, 12`],
   [194,52,`4의 배수: 4, 8, 12, 16, 20`],
   [194,78,`공약수 ${common} 확인 → 최대공약수 6`],
   [194,100,`12개 2줄 · 18개 3줄 선반 배치`],
   [194,122,`2·3일 주기 → 6일마다 함께 관찰`]
  ];
  for(const [x,y,t] of lines)svgEl('text',{x,y,class:'summary-label'},svg).textContent=t;
  return svg;
 }
};
