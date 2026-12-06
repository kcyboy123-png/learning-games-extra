// 보리의 울타리 정원 — story, places and text for the shared spring core. 보리 is the existing panda neighbour (r4), unchanged.
import {STEPS,beds} from './steps.mjs';
import {buildYard} from './yard.mjs';
import {svgEl,svgRoot} from './widgets.mjs';

const T=(eyebrow,title,hint,act,arrived)=>[eyebrow,title,hint,act,arrived];
export const GAME={
 key:'dotori-fence-garden:v1',
 // T: talk spot just in front of 보리 (r4 at 15,13) toward the camera, so Mongsil never stands on her.
 stops:{G:[13.2,14.05],T:[14.45,13.3],A:[13,13]},
 legacyAt:{r4:'T'},
 places:{start:'마을 입구',T:'보리네 우편함 앞',G:'보리의 울타리 정원'},
 npc:{name:'보리',stop:'T',portrait:'assets/bori.png'},
 yard:{stop:'G',anchor:'A',label:'울타리 정원 작업대',build:buildYard},
 steps:STEPS,
 ask:'집 옆 자투리 땅에 봄꽃 화단을 만들고 싶어. 울타리가 얼마나 필요한지, 흙은 얼마나 넓은지 같이 알아봐 줄래?',
 goal:'울타리 정원에서 화단 여섯 개의 둘레와 넓이를 알아봐요.',
 finishLabel:'화단에 꽃씨 뿌리기',
 report:'우와, 네가 만든 모양마다 꽃이 피었어! 울타리 길이는 같아도 화단 넓이는 다를 수 있구나. 비스듬한 화단도 옮겨 보면 넓이를 알 수 있네!',
 stamp:'울타리 정원 화단 6개 완성',
 bookTitle:'내가 만든 화단',
 text:{
  ask:()=>T('첫 부탁','보리에게 가요','보리가 우편함 앞에서 기다려요.','부탁 듣기','보리가 손을 흔들어요.'),
  work:s=>T('울타리 정원 '+(s.work.length+1)+'/'+STEPS.length,s.work.length?'화단 만들기를 이어가요':'울타리 정원으로 가요','작업대가 정원에 놓여 있어요.',s.work.length?'화단 이어 만들기':'작업대 열기','빈 땅이 기다려요.'),
  report:()=>T('알리기','보리에게 돌아가요','꽃이 핀 화단을 보리에게 알려요.','보리에게 말하기','보리가 기다리고 있어요.'),
  done:()=>T('다시 보기','울타리 정원에 꽃이 피었어요','내가 만든 화단을 보러 가요.','화단 다시 보기',''),
  visit:()=>T('다시 보기','울타리 정원에 꽃이 피었어요','울타리 정원으로 걸어가요.','꽃 다시 피우기','내가 만든 모양 그대로 꽃이 피었어요.'),
  growing:'꽃이 피어요',revisit:'직사각형, 평행사변형, 삼각형, 사다리꼴, 마름모. 내가 만든 모양 그대로예요.',afterReport:'울타리 정원 보러 가기'
 },
 summary(work){
  const svg=svgRoot(380,130,'summary'),u=9;let x=10;
  for(const b of beds(work)){
   const w=Math.max(...b.pts.map(p=>p[0]));
   svgEl('polygon',{points:b.pts.map(([px,py])=>(x+px*u)+','+(16+py*u)).join(' '),fill:b.color,stroke:'#7a5a3a','stroke-width':2},svg);
   x+=w*u+12;
  }
  const t=svgEl('text',{x:10,y:118,class:'summary-label'},svg);t.textContent='둘레 16 m · 넓이 15 m² · 18 m² · 6 m² · 9 m² · 12 m²';
  return svg;
 }
};
