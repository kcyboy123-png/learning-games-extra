// 토리의 소풍 바구니 — story, places and text for the shared spring core (spring.mjs).
import {STEPS,FRIENDS} from './steps.mjs';
import {buildYard} from './yard.mjs';
import {svgEl,svgRoot} from './widgets.mjs';

const T=(eyebrow,title,hint,act,arrived)=>[eyebrow,title,hint,act,arrived];
export const GAME={
 key:'dotori-picnic-baskets:v1',
 // Y is the open lot the seed-yard copy proved walkable; K is the fence-garden copy's walkable A spot, far enough that
 // accepting the request means a real walk to the picnic place. Separate copy, own save key.
 stops:{K:[13,13],Y:[9,15]},
 places:{start:'마을 입구',K:'토리네 갈림길',Y:'토리 소풍 터'},
 npc:{name:'토리',stop:'K',portrait:'assets/tori.png',picture:'assets/tori.png'},
 yard:{stop:'Y',label:'소풍 바구니',build:buildYard},
 steps:STEPS,
 ask:'소풍 가는 친구가 4명으로 바뀌었어! 열매를 바구니마다 똑같이 담아 줄래? 모자라거나 남으면 서운하잖아.',
 goal:'소풍 터에서 친구 4명의 바구니에 열매를 똑같이 나눠 담아요.',
 finishLabel:'바구니 들고 소풍 보내기',
 report:'고마워! 네 바구니에 7개씩, 남은 1개는 내 접시에. 4×7+1=29로 확인해서 하나도 빠지지 않았어. 친구들이 바구니를 들고 소풍을 갔어!',
 stamp:'소풍 바구니 4개 완성',
 bookTitle:'내가 나눈 소풍 바구니',bookName:'소풍 수첩',
 text:{
  ask:()=>T('첫 부탁','토리에게 가요','토리가 갈림길에서 기다려요.','부탁 듣기','토리가 손을 흔들어요.'),
  work:s=>T('소풍 터 '+(Math.min(s.work.length+1,STEPS.length))+'/'+STEPS.length,s.work.length?'바구니 나누기를 이어가요':'소풍 터로 가요','빈 바구니가 소풍 터에 놓여 있어요.',s.work.length?'바구니 이어 나누기':'바구니 열기','빈 바구니 4개가 기다려요.'),
  report:()=>T('알리기','토리에게 돌아가요','친구들이 소풍을 갔다고 토리에게 알려요.','토리에게 말하기','토리가 기다리고 있어요.'),
  done:()=>T('다시 보기','친구들이 소풍 중이에요','내가 나눈 바구니를 보러 가요.','소풍 다시 보기',''),
  visit:()=>T('다시 보기','친구들이 소풍 중이에요','소풍 터로 걸어가요.','바구니 다시 보기','내가 나눈 그대로 소풍을 즐겨요.'),
  growing:'똑같이 나누어 소풍이 시작돼요',waiting:'소풍 시작…',
  revealHint:w=>{const n=w[1]?.b?.[0]??7,r=w[1]?.left??1;return `네 바구니에 ${n}개씩 담고, 남은 ${r}개는 토리 접시에 두었어요.`;},
  revisit:'바구니마다 7개씩, 남은 1개는 토리 접시. 4×7+1=29.',afterReport:'소풍 터 보러 가기'
 },
 summary(work){
  const svg=svgRoot(380,150,'summary');
  const dot=(x,y,c='#e4573f')=>svgEl('circle',{cx:x,cy:y,r:5,fill:c,stroke:'#a8382a','stroke-width':1},svg);
  const b=work[1]?.b||work[0]?.b||[0,0,0,0];
  b.forEach((n,i)=>{const x=14+i*70;svgEl('rect',{x,y:30,width:60,height:44,rx:9,fill:'#f3e2bf',stroke:'#9b6a36','stroke-width':2},svg);
   for(let k=0;k<n;k++)dot(x+11+(k%4)*13,42+Math.floor(k/4)*14);
   svgEl('text',{x:x+30,y:90,class:'summary-label','text-anchor':'middle'},svg).textContent=FRIENDS[i][0];});
  if(work[1]){svgEl('ellipse',{cx:316,cy:60,rx:26,ry:10,fill:'#fff',stroke:'#c9c1b0','stroke-width':2},svg);dot(316,54);svgEl('text',{x:316,y:90,class:'summary-label','text-anchor':'middle'},svg).textContent='토리 접시';}
  const lines=[work[0]&&'24÷4=6',work[1]&&'29÷4=7…1',work[2]&&'4×7+1=29',work[3]&&'52÷4=13',work[4]&&'137÷4=34…1'].filter(Boolean);
  svgEl('text',{x:14,y:18,class:'summary-label'},svg).textContent=b.join('·')+'개씩';
  lines.forEach((t,i)=>{svgEl('text',{x:14+(i%3)*124,y:116+Math.floor(i/3)*20,class:'summary-label'},svg).textContent=t;});
  return svg;
 }
};
