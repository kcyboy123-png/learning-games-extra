// 단단의 모종 선반 — story, places and text for the shared spring core.
// 단단 is the existing village neighbour r1 at (5,7), preserved unchanged.
import {STEPS,drawPot} from './steps.mjs';
import {buildYard} from './yard.mjs';
import {svgEl,svgRoot} from './widgets.mjs';

const T=(eyebrow,title,hint,act,arrived)=>[eyebrow,title,hint,act,arrived];
export const GAME={
 key:'dotori-seedling-shelves:v1',
 // D: talk spot in front of 단단 (r1 at 5,7) so Mongsil greets Dandan face-to-face without overlapping.
 // S: standing spot on the front-left lawn so even in portrait idle view the whole 2-tier shelf & 6-day sign stay in frame; A: shelf yard anchor.
 stops:{D:[5.55,7.3],S:[9.58,14.78],A:[8.95,13.85]},
 legacyAt:{r1:'D'},
 places:{start:'마을 입구',D:'단단네 집 앞',S:'단단의 모종 선반'},
 npc:{name:'단단',stop:'D',portrait:'assets/dandan.png'},
 yard:{stop:'S',anchor:'A',label:'단단의 모종 선반',build:buildYard},
 steps:STEPS,
 notebookTitle:'모종 수첩',
 waitLabel:'선반 정리 중…',
 ask:'봄 햇살을 고루 받도록 방울토마토 모종 12개와 금잔화 모종 18개를 선반에 정리하고 싶어. 남는 모종 없이 같은 줄 크기로 놓아 주고, 함께 살피는 날도 정해 줄래?',
 goal:'모종 선반에서 약수와 배수, 최대공약수와 최소공배수로 모종과 관찰표를 정리해요.',
 finishLabel:'선반에 모종 올리기',
 report:'와, 모종 12개는 6개씩 두 줄, 18개는 6개씩 세 줄로 빈틈없이 놓였어! 6일마다 두 모종을 함께 살피면 되니까 정말 든든해. 고마워!',
 stamp:'모종 선반 4단계 완성',
 bookTitle:'내가 정리한 모종 선반',
 text:{
  ask:()=>T('첫 부탁','단단에게 가요','단단이 집 앞 길가에서 기다려요.','부탁 듣기','단단이 반갑게 손을 흔들어요.'),
  work:s=>T('모종 선반 '+(s.work.length+1)+'/'+STEPS.length,s.work.length?'모종 선반 정리를 이어가요':'모종 선반으로 가요','봄 씨앗마당에 나무 모종 선반이 놓여 있어요.',s.work.length?'선반 이어 정리하기':'모종 선반 열기','모종 화분들이 기다려요.'),
  report:()=>T('알리기','단단에게 돌아가요','정리한 모종 선반을 단단에게 알려요.','단단에게 말하기','단단이 기다리고 있어요.'),
  done:()=>T('다시 보기','모종 선반이 푸릇푸릇해요','내가 정리한 모종 선반을 보러 가요.','선반 다시 보기',''),
  visit:()=>T('다시 보기','모종 선반이 푸릇푸릇해요','모종 선반으로 걸어가요.','모종 다시 보기','줄당 6개씩 맞춘 모종이 선반에서 자라고 있어요.'),
  growing:'모종이 선반에 자리 잡아요',
  revisit:'12개는 6개씩 두 줄, 18개는 6개씩 세 줄. 6일마다 함께 살펴요.',
  afterReport:'모종 선반 보러 가기'
 },
 summary(work){
  const svg=svgRoot(424,142,'summary');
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
