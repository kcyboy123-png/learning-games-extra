import {PRINT_SPOT} from './landscape-props.mjs';
// 여울의 빗방울 인쇄소 · 3-2 ③ 원 (원의 중심·반지름·지름·컴퍼스)
// The sample raindrop is a circle with centre (5,4) and radius 3 cm on a 10 x 8 cm board.
import {board,pt,dist,same} from './board.mjs';
import {button,make} from './choroki.mjs';

const C=[5,4],R=3,R2=2,TAU=Math.PI*2;
const snapR=v=>Math.max(.5,Math.min(4.5,Math.round(v*2)/2));
const radius=v=>Number.isFinite(v)&&v>=.5&&v<=4.5&&Math.round(v*2)===v*2?v:null;
const on=(p,r,a)=>[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)];

function sample(b,small=false){
 b.el('circle',{cx:C[0],cy:C[1],r:R+.3,class:'blot'});
 b.el('circle',{cx:C[0],cy:C[1],r:R,class:'trace'});
 if(small){b.el('circle',{cx:C[0],cy:C[1],r:R2,class:'trace'});b.text(C[0],C[1]-R2-.25,'작은 빗방울','tag soft');}
}
function drawPin(b,g,p){b.el('line',{x1:p[0],y1:p[1],x2:p[0]+.3,y2:p[1]-.7,class:'needle'},g);b.el('circle',{cx:p[0],cy:p[1],r:.17,class:'pin'},g);}
function drawRope(b,g,p,r,a,showGrip=false){
 const [x,y]=on(p,r,a);
 b.el('line',{x1:p[0],y1:p[1],x2:x,y2:y,class:'rope'},g);
 b.el('circle',{cx:x,cy:y,r:.34,class:'handle'},g);
 if(showGrip){
  b.el('circle',{cx:x,cy:y,r:.52,fill:'none',stroke:'#426e8d','stroke-width':.06,'stroke-dasharray':'.1 .08','pointer-events':'none'},g);
  b.el('path',{d:'M-.14 -.13 0 0 -.14 .13 M.03 -.13 .17 0 .03 .13',
   transform:`translate(${x} ${y}) rotate(${a*180/Math.PI})`,fill:'none',stroke:'#694c35',
   'stroke-width':.055,'stroke-linecap':'round','stroke-linejoin':'round',
   'pointer-events':'none','aria-hidden':'true',class:'handle-grip'},g);
 }
}
// The circle being drawn, split into arcs: green where it lies on the target outline, red where it strays.
function drawArcs(b,g,p,r,[tc,tr],upto=TAU){
 const n=72;
 for(let i=0;i<n&&i/n*TAU<upto;i++){
  const a0=i/n*TAU,a1=Math.min(upto,(i+1)/n*TAU),s=on(p,r,a0),e=on(p,r,a1);
  const off=Math.abs(dist(on(p,r,(a0+a1)/2),tc)-tr)>.12;
  b.el('path',{d:`M${s[0]} ${s[1]}A${r} ${r} 0 0 1 ${e[0]} ${e[1]}`,class:off?'arc off':'arc on'},g);
 }
}
// One full turn of the rope, drawn over about 0.8 s; calls back when the turn is complete.
function turn(b,g,p,r,target,fixed,finish){
 const t0=performance.now();
 const frame=now=>{
  if(!g.isConnected||!g.closest('dialog')?.open)return;
  const a=Math.min(TAU,(now-t0)/800*TAU);g.replaceChildren();fixed(g);drawArcs(b,g,p,r,target,a);drawRope(b,g,p,r,a);drawPin(b,g,p);
  if(a<TAU)requestAnimationFrame(frame);else finish();
 };
 requestAnimationFrame(frame);
}
function spinButton(handler){
 const control=button('한 바퀴 돌리기',handler,true);
 control.style.touchAction='manipulation';
 control.addEventListener('pointerup',e=>{
  if(e.pointerType!=='touch'||!e.isPrimary||control.disabled)return;
  if(!control.contains(control.ownerDocument.elementFromPoint(e.clientX,e.clientY)))return;
  e.preventDefault();
  handler();
 });
 return control;
}
function missing(ui,text,step,label){ui.say(text);ui.controls.append(button(label,()=>ui.goTo(step),true));}

function pinStep(ui){
 const b=board(ui.stage,10,8,{label:'빗물에 번진 동그라미 견본. 윤곽이 흐리게 남아 있어요.'});sample(b);
 const g=b.layer();let p=pt(ui.saved.pin,10,8), cursor=p||[2,2];
 b.svg.setAttribute('tabindex','0');
 b.svg.classList.add('pin-workboard');
 b.svg.setAttribute('aria-label','동그라미 도장판. 방향키로 핀 위치를 고르고 Enter로 꽂아요.');
 const draw=()=>{
  g.replaceChildren();
  if(p){
   b.el('line',{x1:p[0],y1:p[1],x2:p[0]+1,y2:p[1],stroke:'#8d6944','stroke-width':.09,'stroke-dasharray':'.14 .1','pointer-events':'none'},g);
   b.el('circle',{cx:p[0]+1,cy:p[1],r:.28,fill:'#f7dfae',stroke:'#82623f','stroke-width':.06,'pointer-events':'none'},g);
   drawPin(b,g,p);
  }
  b.el('circle',{cx:cursor[0],cy:cursor[1],r:.38,class:'pin-key-cursor','pointer-events':'none'},g);
  if(p)return;
  b.el('circle',{cx:C[0],cy:C[1],r:R+.06,fill:'none',stroke:'#527c9a','stroke-width':.07,'stroke-dasharray':'.14 .11','pointer-events':'none'},g);
  const tool=b.el('g',{'pointer-events':'none','aria-hidden':'true'},g);
  b.el('rect',{x:7.52,y:.12,width:2.32,height:1.02,rx:.26,fill:'#f9ebca',stroke:'#b28d62','stroke-width':.04},tool);
  drawPin(b,tool,[7.88,.94]);b.text(9.02,.79,'놓을 핀','tag',tool);
 };
 const pinAt=point=>{p=point;cursor=point;ui.keep({pin:p});draw();ui.done('핀을 꽂았어요. 다음은 둥근 줄 끝이에요.');};
 b.svg.addEventListener('pointerdown',e=>pinAt(b.snap(b.at(e))));
 b.svg.addEventListener('keydown',e=>{
  const shift={ArrowUp:[0,-.5],ArrowDown:[0,.5],ArrowLeft:[-.5,0],ArrowRight:[.5,0]}[e.key];
  if(shift){e.preventDefault();cursor=b.snap([cursor[0]+shift[0],cursor[1]+shift[1]]);draw();}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();pinAt(cursor);}
 });
 ui.say('자국 한가운데를 톡 눌러요.');draw();
 if(p)ui.done('핀을 꽂았어요. 다음은 둥근 줄 끝이에요.');
}
function ropeStep(ui){
 const p=pt(ui.work[0]?.pin,10,8);if(!p)return missing(ui,'먼저 핀을 꽂아요.',0,'핀 꽂으러 가기');
 const b=board(ui.stage,10,8,{label:'핀에 묶인 줄. 줄 끝을 끌어 길이를 정해요.'});sample(b);
 const g=b.layer(),reading=make('span','reading');ui.controls.append(reading);
 let r=radius(ui.saved.r)??1,a=Number.isFinite(ui.saved.a)?ui.saved.a:0,activePointer=null;
 const commit=()=>{ui.keep({r,a});ui.done('줄을 '+r+' cm 당겼어요. 이제 한 바퀴 돌려요.');};
 const draw=()=>{g.replaceChildren();drawRope(b,g,p,r,a,true);drawPin(b,g,p);reading.textContent='줄 길이 '+r+' cm';};
 const move=e=>{const q=b.at(e);if(dist(q,p)<.2)return;r=snapR(dist(q,p));a=Math.atan2(q[1]-p[1],q[0]-p[0]);draw();};
 b.svg.addEventListener('pointerdown',e=>{
  if(activePointer!==null||!e.isPrimary||e.button!==0)return;
  activePointer=e.pointerId;b.svg.setPointerCapture(e.pointerId);move(e);
 });
 b.svg.addEventListener('pointermove',e=>{if(activePointer===e.pointerId)move(e);});
 b.svg.addEventListener('pointerup',e=>{if(activePointer!==e.pointerId)return;activePointer=null;commit();});
 b.svg.addEventListener('pointercancel',e=>{
  if(activePointer!==e.pointerId)return;
  activePointer=null;r=radius(ui.saved.r)??1;a=Number.isFinite(ui.saved.a)?ui.saved.a:0;draw();
 });
 ui.say('둥근 줄 끝을 흐린 원까지 끌어요.');draw();
 if(radius(ui.saved.r))ui.done('줄을 '+r+' cm 당겼어요. 이제 한 바퀴 돌려요.');
}
function turnStep(ui){
 const p=pt(ui.work[0]?.pin,10,8),r=radius(ui.work[1]?.r);
 if(!p)return missing(ui,'먼저 핀을 꽂아요.',0,'핀 꽂으러 가기');
 if(!r)return missing(ui,'먼저 줄을 당겨요.',1,'줄 당기러 가기');
 const b=board(ui.stage,10,8,{label:'줄을 한 바퀴 돌려 견본 윤곽과 비교해요.'});sample(b);
 const g=b.layer(),fix=make('div','papers'),a0=Number.isFinite(ui.work[1].a)?ui.work[1].a:0;
 const ok=same(p,C)&&r===R,right='견본 윤곽과 꼭 맞아요. 원의 중심에 핀을 꽂고 반지름만큼 줄을 당겼어요. 컴퍼스도 침과 연필 사이를 반지름만큼 벌려서 그려요.';
 const judge=()=>{
  if(ok){fix.replaceChildren();ui.done(right);return;}
  const why=!same(p,C)?'핀이 동그라미의 한가운데에서 벗어나서 빨간 곳의 윤곽이 어긋나요.':r<R?'줄이 짧아서 윤곽이 안쪽으로 들어왔어요.':'줄이 길어서 윤곽이 바깥으로 나갔어요.';
  ui.say(why+' 아래에서 고칠 곳을 골라요.');
  fix.replaceChildren(button('핀 다시 꽂기',()=>ui.goTo(0),!same(p,C)),button('줄 다시 당기기',()=>ui.goTo(1),same(p,C)));
 };
 const spin=spinButton(()=>{if(spin.disabled)return;spin.disabled=true;turn(b,g,p,r,[C,R],()=>{},()=>{spin.disabled=false;judge();});});
 ui.controls.append(spin,fix);
 g.replaceChildren();drawRope(b,g,p,r,a0);drawPin(b,g,p);
 ui.say('한 바퀴 돌리기를 눌러 찍힐 윤곽을 그려요.');
 if(ui.saved.done&&ok){drawArcs(b,g,p,r,[C,R]);ui.done(right);}
}
function secondStep(ui){
 const b=board(ui.stage,10,8,{label:'같은 중심에 작은 빗방울 원을 하나 더 그려요.'});sample(b,true);
 b.el('circle',{cx:C[0],cy:C[1],r:R,class:'ink'});
 const g=b.layer(),reading=make('span','reading');
 let r=radius(ui.saved.r2)??1,a=Number.isFinite(ui.saved.a2)?ui.saved.a2:0,activePointer=null;
 const right='같은 중심에 반지름 2 cm 원을 하나 더 그렸어요. 두 원은 중심이 같아요.';
 const draw=()=>{g.replaceChildren();drawRope(b,g,C,r,a);drawPin(b,g,C);reading.textContent='줄 길이 '+r+' cm';};
 const move=e=>{const q=b.at(e);if(dist(q,C)<.2)return;r=snapR(dist(q,C));a=Math.atan2(q[1]-C[1],q[0]-C[0]);draw();};
 b.svg.addEventListener('pointerdown',e=>{
  if(spin.disabled||activePointer!==null||!e.isPrimary||e.button!==0)return;
  activePointer=e.pointerId;b.svg.setPointerCapture(e.pointerId);move(e);
 });
 b.svg.addEventListener('pointermove',e=>{if(activePointer===e.pointerId)move(e);});
 b.svg.addEventListener('pointerup',e=>{
  if(activePointer!==e.pointerId)return;
  activePointer=null;
  if(ui.saved.r2!==r)ui.revise({r2:r,a2:a},'줄을 '+r+' cm 당겼어요. 한 바퀴 돌려 봐요.');
  else ui.keep({a2:a});
 });
 b.svg.addEventListener('pointercancel',e=>{
  if(activePointer!==e.pointerId)return;
  activePointer=null;r=radius(ui.saved.r2)??1;a=Number.isFinite(ui.saved.a2)?ui.saved.a2:0;draw();
 });
 const spin=spinButton(()=>{
  if(spin.disabled)return;
  spin.disabled=true;
  turn(b,g,C,r,[C,R2],()=>{},()=>{
   spin.disabled=false;
   if(r===R2){ui.done(right);return;}
   ui.say(r===R?'큰 동그라미와 똑같이 그려졌어요. 줄을 더 짧게 당겨요.':r<R2?'줄이 짧아서 작은 빗방울보다 안쪽에 그려졌어요. 줄을 다시 당겨요.':'줄이 길어서 작은 빗방울보다 바깥에 그려졌어요. 줄을 다시 당겨요.');
  });
 });
 ui.controls.append(reading,spin);
 ui.say('핀은 그대로 두고 줄 끝을 끌어 작은 빗방울에 맞춰요.');draw();
 if(ui.saved.done&&r===R2){drawArcs(b,g,C,r,[C,R2]);ui.done(right);}
}
const P=deg=>on(C,R,deg*Math.PI/180);
const far=(deg,k)=>on(C,k,deg*Math.PI/180);
const SEGMENTS=[
 {id:'ㄱ',a:P(200),b:P(320),why:'양 끝은 원 위에 있지만 원의 중심을 지나지 않아요.'},
 {id:'ㄴ',a:P(35),b:P(215),ok:true},
 {id:'ㄷ',a:C,b:P(110),why:'원의 중심과 원 위의 한 점을 이은 선분은 반지름이에요.'},
 {id:'ㄹ',a:far(150,3.9),b:far(330,3.9),why:'원의 중심은 지나지만 양 끝이 원 밖으로 나갔어요.'}
];
function diameterStep(ui){
 const b=board(ui.stage,10,8,{label:'원 위에 그어진 선분 네 개. 지름을 골라요.'});
 b.el('circle',{cx:C[0],cy:C[1],r:R,class:'ink'});b.el('circle',{cx:C[0],cy:C[1],r:.12,class:'pin'});
 const lines={},row=make('div','papers');
 const right='원의 중심을 지나고 양 끝이 원 위에 있는 선분이 지름이에요.';
 const pick=id=>{
  const s=SEGMENTS.find(x=>x.id===id);if(!s)return;
  for(const [k,el] of Object.entries(lines))el.setAttribute('class','seg'+(k===id?(s.ok?' good':' bad'):''));
  for(const x of row.children)x.setAttribute('aria-pressed',x.textContent===id);
  if(s.ok){ui.keep({pick:id});ui.done(right);}
  else ui.revise({pick:id},id+': '+s.why+' 다른 선분을 골라요.');
 };
 for(const s of SEGMENTS){
  lines[s.id]=b.el('line',{x1:s.a[0],y1:s.a[1],x2:s.b[0],y2:s.b[1],class:'seg'});
  const hit=b.el('line',{x1:s.a[0],y1:s.a[1],x2:s.b[0],y2:s.b[1],class:'hit'});hit.addEventListener('pointerdown',()=>pick(s.id));
  const d=dist(s.b,C)>.1?s.b:s.a,o=[(d[0]-C[0])/dist(d,C),(d[1]-C[1])/dist(d,C)];b.text(d[0]+o[0]*.45,d[1]+o[1]*.45+.15,s.id,'tag big');
  const bt=button(s.id,()=>pick(s.id));bt.setAttribute('aria-pressed','false');row.append(bt);
 }
 ui.controls.append(row);ui.say('도장함에 적을 지름을 골라요. 선분을 톡 누르거나 아래 글자를 눌러요.');
 if(SEGMENTS.some(s=>s.id===ui.saved.pick))pick(ui.saved.pick);
}
function lengthStep(ui){
 const b=board(ui.stage,10,8,{label:'반지름 3 cm인 원과 지름'});
 b.el('circle',{cx:C[0],cy:C[1],r:R,class:'ink'});
 const [s,e]=[P(215),P(35)];
 b.el('line',{x1:s[0],y1:s[1],x2:C[0],y2:C[1],class:'half one'});b.el('line',{x1:C[0],y1:C[1],x2:e[0],y2:e[1],class:'half two'});
 b.el('circle',{cx:C[0],cy:C[1],r:.12,class:'pin'});b.text(3.2,5.8,'반지름 3 cm','tag');
 const label=b.text(6.6,2.6,'','tag big'),row=make('div','papers');
 const right='반지름 3 cm 도장의 지름은 6 cm예요. 지름은 반지름의 2배예요.';
 const WHY={'1.5 cm':'반지름의 절반이에요. 지름은 반지름보다 길어요.','3 cm':'그건 반지름이에요. 지름은 반지름 두 개를 이은 길이예요.','9 cm':'반지름 세 개만큼은 너무 길어요. 원 밖으로 나가요.'};
 const answer=v=>{
  for(const x of row.children)x.setAttribute('aria-pressed',x.textContent===v);
  label.textContent=v==='6 cm'?'지름 6 cm':'';
  if(v==='6 cm'){ui.keep({answer:v});ui.done(right);}
  else ui.revise({answer:v},WHY[v]+' 다시 골라요.');
 };
 for(const v of ['1.5 cm','3 cm','6 cm','9 cm']){const bt=button(v,()=>answer(v));bt.setAttribute('aria-pressed','false');row.append(bt);}
 ui.controls.append(row);ui.say('도장함 크기를 적어요. 반지름 3 cm 도장의 지름은 몇 cm일까요?');
 if(['1.5 cm','3 cm','6 cm','9 cm'].includes(ui.saved.answer))answer(ui.saved.answer);
}
// Postcard is 15 x 10 cm. Each stamp is the two finished circles, radius 3 and 2, around one centre.
const W=15,H=10;
const fits=p=>p[0]-R>=0&&p[0]+R<=W&&p[1]-R>=0&&p[1]+R<=H;
const stampsOf=v=>Array.isArray(v)?v.map(s=>pt(s,W,H)).filter(s=>s&&fits(s)).slice(0,3):[];
function stampStep(ui){
 const b=board(ui.stage,W,H,{grid:0,label:'15 cm × 10 cm 엽서. 톡 누른 곳에 빗방울 도장을 찍어요.'});
 b.el('rect',{x:0,y:0,width:W,height:H,rx:.3,class:'card'});
 const g=b.layer(),warn=b.layer();let stamps=stampsOf(ui.saved.stamps);
 const notice=make('p','message');notice.setAttribute('role','status');notice.hidden=true;
 const tell=text=>{notice.textContent=text;notice.hidden=!text;};
 const stamped=()=>ui.done(stamps.length<3?'도장을 찍었어요. 엽서 한 장에 최대 3개까지 찍을 수 있어요.':'도장 3개를 찍었어요. 바꾸려면 마지막 도장을 지워요.');
 const draw=()=>{g.replaceChildren();for(const s of stamps){b.el('circle',{cx:s[0],cy:s[1],r:R,class:'stamp'},g);b.el('circle',{cx:s[0],cy:s[1],r:R2,class:'stamp'},g);}undo.disabled=stamps.length<2;};
 const undo=button('마지막 도장 지우기',()=>{stamps.pop();ui.keep({stamps});warn.replaceChildren();tell('');draw();stamped();});
 b.svg.addEventListener('pointerdown',e=>{
  const p=b.snap(b.at(e));warn.replaceChildren();
  if(!fits(p)){b.el('circle',{cx:p[0],cy:p[1],r:R,class:'stamp bad'},warn);tell('도장이 엽서 밖으로 나가요. 조금 더 안쪽을 눌러요.');return;}
  if(stamps.length>=3){tell('도장은 3개까지예요. 바꾸려면 마지막 도장을 지워요.');return;}
  tell('');stamps.push(p);ui.keep({stamps});draw();stamped();
 });
 ui.controls.append(undo,notice);ui.say('엽서에서 도장을 찍을 곳을 톡 눌러요.');draw();
 if(stamps.length)stamped();
}

function result(work){return {stamps:stampsOf(work[6]?.stamps),radii:[R,radius(work[3]?.r2)]};}
function check(r){return !!r&&Array.isArray(r.stamps)&&r.stamps.length>=1&&stampsOf(r.stamps).length===r.stamps.length&&Array.isArray(r.radii)&&r.radii[0]===R&&r.radii[1]===R2;}
// The postcard at 40 px per cm, from the student's own stamp centres and radii.
function draw(r){
 const c=document.createElement('canvas');c.width=W*40;c.height=H*40;const x=c.getContext('2d');
 x.fillStyle='#fbf3df';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#d8c9a0';x.lineWidth=6;x.strokeRect(10,10,c.width-20,c.height-20);
 x.strokeStyle='#4f7fae';x.lineWidth=7;
 for(const [sx,sy] of r.stamps)for(const rr of r.radii){x.beginPath();x.arc(sx*40,sy*40,rr*40,0,TAU);x.stroke();}
 x.fillStyle='#4f7fae';for(const [sx,sy] of r.stamps){x.beginPath();x.arc(sx*40,sy*40,5,0,TAU);x.fill();}
 x.fillStyle='#8a6a3f';x.font='bold 22px sans-serif';x.fillText('여울 인쇄소 · 비 그친 오후',24,c.height-22);
 return {face:c,card:c};
}

export default {
 resumeFirstStep:true,touchWorkbenchClose:true,
 key:'dotori-choroki-print:v1',unit:'3-2 원',title:'여울의 빗방울 인쇄소',
 resident:'여울',portrait:'assets/badge-yeoul.webp',home:'r2',homeName:'여울의 집 앞',
 object:'빗물에 번진 엽서',risk:'번지기 전 동그라미 윤곽이 흐리게 남아 있어요.',
 askImage:'assets/request-yeoul-print.webp',deskImage:'assets/print-desk-bg.webp',rewardImage:'assets/reward-print-riverside.webp',rewardAlt:'강가 건조대에 빗방울 엽서가 걸리고 여울과 초록이가 바라보는 장면',
 objectArt:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true"><rect x="10" y="22" width="100" height="72" rx="5" fill="#fbf3df" stroke="#d8c9a0" stroke-width="3"/><circle cx="58" cy="58" r="27" fill="#9cc1e3" opacity=".45"/><circle cx="58" cy="58" r="22" fill="none" stroke="#6f97c0" stroke-width="2" stroke-dasharray="4 3"/><path d="M84 34q5 8 0 12q-5-4 0-12z" fill="#7fb0d8"/></svg>',
 request:'빗물에 도장이 번졌어. 이 동그라미를 다시 찍어 줄래?',chorokiLine:'한가운데에 핀을 꽂고 줄을 돌려 볼게!',
 workTitle:'빗방울 도장을 만들어요',workPlace:'빗방울 인쇄소',sealButton:'엽서 완성',sealed:'반지름 3 cm와 2 cm 빗방울 도장으로 엽서를 찍었어요.',
 steps:[
  {title:'동그라미 한가운데에 핀을 꽂아요',run:pinStep},
  {title:'줄 끝을 흐린 윤곽까지 당겨요',run:ropeStep,touchNext:true},
  {title:'한 바퀴 돌려 견본과 맞춰 봐요',run:turnStep},
  {title:'같은 중심에 작은 원을 하나 더 그려요',run:secondStep},
  {title:'도장함에 적을 지름을 골라요',run:diameterStep},
  {title:'지름은 몇 cm일까요',run:lengthStep},
  {title:'엽서에 빗방울 도장을 찍어요',run:stampStep}
 ],
 showTitle:'강가 건조대에 엽서를 걸어요',helper:{name:'포리',portrait:'assets/badge-pori.webp',line:'초록이가 찍은 엽서, 강바람에 잘 마르겠다!'},
 reply:'번지기 전 빗방울이랑 똑같아! 강가에서 다들 엽서를 보고 있어.',chorokiReply:'같은 중심에 반지름 2 cm와 3 cm인 원을 그렸어. 큰 원의 지름은 6 cm야.',
 doneTitle:'빗방울 엽서가 강가에 걸렸어요',resultAlt:'학생이 찍은 빗방울 도장 엽서',
 notes:['원의 중심: 원을 그릴 때 핀을 꽂은 한가운데 점','반지름: 원의 중심과 원 위의 한 점을 이은 선분','지름: 원의 중심을 지나고 양 끝이 원 위에 있는 선분','지름은 반지름의 2배예요.','컴퍼스는 침과 연필 사이를 반지름만큼 벌려서 원을 그려요.'],
 exhibitKind:'rack',exhibitSpot:[8.2,16.2],
 result,check,draw,
 landscape:PRINT_SPOT
};
