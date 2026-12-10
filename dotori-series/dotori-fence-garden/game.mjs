// 보리의 울타리 정원 — story, places and text for the shared spring core. 보리 is the existing panda neighbour (r4), unchanged.
import {STEPS,beds} from './steps.mjs';
import {buildYard} from './yard.mjs';
import {make,svgEl,svgRoot} from './widgets.mjs';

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
 ask:'봄꽃이 자랄 흙을 지키게 열린 틈을 눌러 울타리를 세워 줄래?',
 finishLabel:'화단에 꽃씨 뿌리기',
 report:'우와, 네가 만든 모양마다 꽃이 피었어! 울타리 길이는 같아도 화단 넓이는 다를 수 있구나. 비스듬한 화단도 옮겨 보면 넓이를 알 수 있네!',
 stamp:'울타리 정원 화단 6개 완성',
 bookTitle:'내가 만든 화단',
 text:{
  ask:()=>T('첫 부탁','보리에게 가요','보리가 우편함 앞에서 기다려요.','부탁 듣기','보리가 손을 흔들어요.'),
  work:s=>T('울타리 정원 '+(s.step+1)+'/'+STEPS.length,s.work.length?'화단 만들기를 이어가요':'울타리 정원으로 가요','작업대가 정원에 놓여 있어요.',s.work.length?'화단 이어 만들기':'작업대 열기','빈 땅이 기다려요.'),
  report:()=>T('알리기','보리에게 돌아가요','꽃이 핀 화단을 보리에게 알려요.','보리에게 말하기','보리가 기다리고 있어요.'),
  done:()=>T('다시 보기','울타리 정원에 꽃이 피었어요','내가 만든 화단을 보러 가요.','화단 다시 보기',''),
  visit:()=>T('다시 보기','울타리 정원에 꽃이 피었어요','울타리 정원으로 걸어가요.','꽃 다시 피우기','내가 만든 모양 그대로 꽃이 피었어요.'),
  growing:'꽃이 피어요',revisit:'직사각형, 평행사변형, 삼각형, 사다리꼴, 마름모. 내가 만든 모양 그대로예요.',afterReport:'울타리 정원 보러 가기'
 },
 summary(work){
  const result=make('div','garden-results');
  const values={rect:['첫 직사각형',15],pick:['고른 화단',work[1]?.w*work[1]?.h],para:['평행사변형',18],tri:['삼각형',6],trap:['사다리꼴',9],rhom:['마름모',12]};
  for(const b of beds(work)){
   const [label,area]=values[b.id];
   const item=make('figure'),caption=make('figcaption');
   const svg=svgRoot(100,55);
   svg.setAttribute('aria-hidden','true');
   const w=Math.max(...b.pts.map(p=>p[0])),h=Math.max(...b.pts.map(p=>p[1]));
   const scale=Math.min(78/w,43/h),x=(100-w*scale)/2,y=(55-h*scale)/2;
   svgEl('polygon',{points:b.pts.map(([px,py])=>(x+px*scale)+','+(y+py*scale)).join(' '),fill:b.color,stroke:'#7a5a3a','stroke-width':2},svg);
   caption.append(make('span','',label),make('b','',area+' m²'));
   if(b.fence)caption.append(make('small','','둘레 16 m'));
   item.append(svg,caption);result.append(item);
  }
  return result;
 }
};
