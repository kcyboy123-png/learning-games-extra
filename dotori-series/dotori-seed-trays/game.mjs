// 꽃비의 씨앗 모판 — story, places and text for the shared spring core.
import {STEPS,COLORS} from './steps.mjs';
import {buildYard} from './yard.mjs';
import {svgEl,svgRoot} from './widgets.mjs';

const T=(eyebrow,title,hint,act,arrived)=>[eyebrow,title,hint,act,arrived];
export const GAME={
 key:'dotori-seed-trays:v1',
 // Y: Mongsil stands at the gate in front of the trays (the 3D model used to hide the first tray); A keeps the yard itself where it was.
 stops:{K:[10,13],Y:[9.55,15.42],A:[9,15]},
 places:{start:'마을 입구',K:'꽃비네 꽃밭 앞',Y:'꽃비 씨앗마당'},
 npc:{name:'꽃비',stop:'K',portrait:'assets/kkotbi.png',picture:'assets/kkotbi.png'},
 yard:{stop:'Y',anchor:'A',label:'씨앗마당 모판',build:buildYard},
 steps:STEPS,
 ask:'봄비 오기 전에 빈 모판을 채워야 해. 한 줄에 같은 수씩 심어 주면 싹이 줄을 맞춰 올라와!',
 goal:'씨앗마당에서 모판 네 개를 같은 수씩 채워요.',
 finishLabel:'모판에 물 주기',
 report:'와, 싹이 줄을 맞춰 올라왔어! 줄마다 몇 개인지 알면 하나하나 세지 않아도 되는구나. 큰 꽃밭도 네가 고른 꽃으로 가득해!',
 stamp:'씨앗마당 모판 4개 완성',
 bookTitle:'내가 심은 모판',
 text:{
  ask:()=>T('첫 부탁','꽃비에게 가요','꽃비가 꽃밭 앞에서 기다려요.','부탁 듣기','꽃비가 손을 흔들어요.'),
  work:s=>T('씨앗마당 '+(s.work.length+1)+'/'+STEPS.length,s.work.length?'모판 심기를 이어가요':'씨앗마당으로 가요','모판이 씨앗마당에 놓여 있어요.',s.work.length?'모판 이어 심기':'모판 열기','빈 모판이 기다려요.'),
  report:()=>T('알리기','꽃비에게 돌아가요','싹이 난 모판을 꽃비에게 알려요.','꽃비에게 말하기','꽃비가 기다리고 있어요.'),
  done:()=>T('다시 보기','씨앗마당이 초록빛이에요','내가 심은 모판을 보러 가요.','모판 다시 보기',''),
  visit:()=>T('다시 보기','씨앗마당이 초록빛이에요','씨앗마당으로 걸어가요.','싹 다시 틔우기','내가 심은 그대로 싹이 났어요.'),
  growing:'싹이 올라와요',revisit:'6개씩 3줄, 16개씩 3줄, 23개씩 14줄. 심은 그대로 자랐어요.',afterReport:'씨앗마당 보러 가기'
 },
 summary(work){
  const svg=svgRoot(360,150,'summary');
  const dot=(x,y,c)=>svgEl('circle',{cx:x,cy:y,r:4.2,fill:c},svg);
  (work[0]?.cells||[]).forEach((on,i)=>{if(on)dot(16+(i%9)*11,24+Math.floor(i/9)*11,'#7fb069');});
  for(let r=0;r<3;r++)for(let k=0;k<16;k++)dot(130+k*8,24+r*11,k<10?'#6aa35c':'#a9cf6a');
  const f=COLORS[work[3]?.color]?.[1]||'#ccc';for(let r=0;r<14;r++)for(let k=0;k<23;k++)svgEl('circle',{cx:16+k*5.6,cy:72+r*5.2,r:2.2,fill:f},svg);
  for(const [x,y,t] of [[16,12,'6×3=18'],[130,12,'16×3=48'],[160,110,'23×14=322']])svgEl('text',{x,y,class:'summary-label'},svg).textContent=t;
  return svg;
 }
};
