import {WINDOW_SPOT} from './landscape-props.mjs';
import {dialogueControl} from './dialogue.mjs';
// 초록이의 나비 창문 · 5-2 ③ 합동과 대칭 (합동·선대칭도형·점대칭도형)
// Work boards are 12 x 8 cm. The window's axis of symmetry is x = 6; the pinwheel's centre is (6,4).
import {board,poly,pt,same} from './board.mjs';
import {button,make} from './choroki.mjs';

const AXIS=6,CENTRE=[6,4];
const centroid=ps=>[ps.reduce((s,p)=>s+p[0],0)/ps.length,ps.reduce((s,p)=>s+p[1],0)/ps.length];
const move=(ps,[dx,dy])=>ps.map(([x,y])=>[x+dx,y+dy]);
// A quarter turn clockwise on screen about the shape's own centre.
const quarter=ps=>{const [cx,cy]=centroid(ps);return ps.map(([x,y])=>[cx-(y-cy),cy+(x-cx)]);};
const turned=(ps,k)=>{for(let i=0;i<((k%4)+4)%4;i++)ps=quarter(ps);return ps;};
const at=(ps,c)=>{const [cx,cy]=centroid(ps);return move(ps,[c[0]-cx,c[1]-cy]);};
const congruentPlaced=(a,b)=>a.length===b.length&&a.every(p=>b.some(q=>same(p,q)));
// Re-open grading when a student edits a previously confirmed answer.
function saveEdit(ui,step,change){
 const confirmed=ui.saved.done===true;
 ui.keep({...change,done:false});
 if(confirmed)ui.goTo(step);
 return confirmed;
}

// --- 1. congruence: lay one of three shards onto the empty slot ---
const SHARD=[[0,0],[2.4,0],[3,1.6],[.8,2.4]];
const SLOT=move(SHARD,[1,1.2]);
const PIECES=[
 {name:'가',shape:move(turned(SHARD,3),[1,4.6])},
 {name:'나',shape:move(SHARD.map(([x,y])=>[x*1.3,y*1.3]),[4.4,4.4]),why:'모양은 닮았지만 크기가 달라서 남는 곳이 생겨요. 합동이 아니에요.'},
 {name:'다',shape:move([[0,0],[2.4,0],[3,2.3],[.8,2.4]],[8.4,4.6]),why:'한 꼭짓점이 어긋나서 빨간 곳이 남아요. 합동이 아니에요.'}
];
function congruenceStep(ui){
 const b=board(ui.stage,12,8,{label:'창틀의 빈 자리와 유리 조각 세 개'});
 b.el('rect',{x:.45,y:.94,width:3.98,height:3.1,rx:.25,fill:'#ebdfc3',stroke:'#937448','stroke-width':.09});
 b.el('rect',{x:.35,y:4.23,width:11.3,height:3.5,rx:.27,fill:'#f1e5c8',stroke:'#c7af84','stroke-width':.08});
 const slot=b.el('polygon',{points:poly(SLOT),class:'slot'});
 const targetTag=b.text(2.42,.75,'빈 창틀','tag');
 const trayTag=b.text(6,4.05,'유리 조각','tag');
 const g=b.layer(),row=make('div','papers');
 const turns=Array.isArray(ui.saved.turns)&&ui.saved.turns.length===3&&ui.saved.turns.every(Number.isInteger)?ui.saved.turns:[0,0,0];
 let pick=[0,1,2].includes(ui.saved.pick)?ui.saved.pick:null;
 let laid=pick!==null&&(ui.saved.laid===true||ui.saved.done===true);
 const fitsSlot=()=>congruentPlaced(at(turned(PIECES[pick].shape,turns[pick]),centroid(SLOT)),SLOT);
 const explainMiss=()=>ui.say(PIECES[pick].why||'같은 조각 같은데 방향이 달라 빨간 곳이 남아요. 돌려서 다시 포개요.');
 const right='같은 조각을 돌려서 빈 자리에 꼭 포갰어요. 모양과 크기가 같아 완전히 겹치는 두 도형은 서로 합동이에요. 겹치는 꼭짓점은 대응점이에요.';
 const draw=(verdict)=>{
  const ready=pick!==null;
  rotate.disabled=!ready;
  fit.disabled=!ready;
  targetTag.textContent=laid?(verdict==='good'?'포개기 완료':'다시 맞춰요'):ready?'② 빈 창틀을 톡':'빈 창틀';
  trayTag.textContent=ready?'유리 조각':'① 조각을 톡';
  slot.style.stroke=ready&&!laid?'#23664f':'';
  slot.style.strokeWidth=ready&&!laid?'.14':'';
  g.replaceChildren();
  PIECES.forEach((p,i)=>{
   const shape=turned(p.shape,turns[i]);
   if(laid&&i===pick){b.el('polygon',{points:poly(at(shape,centroid(SLOT))),class:'glass '+verdict},g);return;}
   const el=b.el('polygon',{points:poly(shape),class:'glass'+(i===pick?' picked':'')},g);el.addEventListener('pointerdown',()=>choose(i));
   const c=centroid(shape);b.text(c[0],c[1]+.2,p.name,'tag big',g);
  });
 };
 const choose=i=>{pick=i;laid=false;if(saveEdit(ui,0,{pick,turns,laid:false}))return;draw();for(const [k,x] of [...row.children].entries())x.setAttribute('aria-pressed',k===i);ui.say(PIECES[i].name+' 조각을 골랐어요. 돌리거나 포개 봐요.');};
 PIECES.forEach((p,i)=>{const bt=button(p.name+' 조각',()=>choose(i));bt.setAttribute('aria-pressed',String(i===pick));row.append(bt);});
 const rotate=button('돌리기',()=>{
  if(pick===null){ui.say('먼저 조각을 골라요.');return;}
  turns[pick]=(turns[pick]+1)%4;laid=false;
  if(saveEdit(ui,0,{turns,laid:false}))return;
  draw();ui.say('빈 창틀을 눌러 다시 포개요.');
 });
 const place=()=>{
  if(pick===null){ui.say('먼저 조각을 골라요.');return;}
  laid=true;const fits=fitsSlot();
  draw(fits?'good':'bad');ui.keep({laid:true});
  if(fits){ui.done(right);return;}
  explainMiss();
 };
 slot.addEventListener('click',place);
 const fit=button('포개 보기',place,true);
 ui.controls.append(row,rotate,fit);
 ui.say(pick===null?'모양이 같은 유리 조각을 골라요.':'고른 조각을 돌리거나 빈 창틀에 포개요.');
 if(!laid){draw();return;}
 const fits=fitsSlot();
 draw(fits?'good':'bad');
 if(fits&&ui.saved.done)ui.done(right);
 if(!fits)explainMiss();
}

// --- 2 & 3. place partner points, then fold (line symmetry) or turn half way (point symmetry) ---
function pairStep(ui,{step,label,given,expect,allowed,fixed,preview,ghost,proof,feedback,testLabel,right,rule,start}){
 const b=board(ui.stage,12,8,{label});
 b.svg.classList.add('window-glass-board');
 const defs=b.el('defs');
 for(const [id,light,mid,dark] of [
   ['window-amber','#fff1c4','#edbe74','#c78253'],
   ['window-jade','#d3f4e6','#8fcdbf','#529c9e']
 ]){
   const gradient=b.el('linearGradient',{id,x1:'0%',y1:'0%',x2:'84%',y2:'100%'},defs);
   for(const [offset,color] of [['0%',light],['42%',mid],['100%',dark]]){
     b.el('stop',{offset,'stop-color':color},gradient);
   }
 }
 fixed(b);
 const g=b.layer();
 let pts=Array.isArray(ui.saved.pts)&&ui.saved.pts.length===given.length?ui.saved.pts.map(p=>pt(p,12,8)):given.map(()=>null);
 const mismatchedPoints=()=>given.map((q,i)=>same(pts[i],expect(q))?-1:i).filter(i=>i>=0);
 let chosen=null,tested=ui.saved.tested===true&&pts.every(Boolean);
 let misses=tested?mismatchedPoints():[],drag=null,reviewIndex=null;
 const explainMiss=()=>{
  const i=misses[0];
  ui.say(feedback
   ?rule(i,given[i],pts[i])+' 빨간 '+(i+1)+'번 점을 옮겨요.'
   :'벌어진 짝점 '+misses.length+'쌍. '+rule(i)+' 빨간 점을 눌러 옮겨요.');
 };
 const nextHint=()=>{
  const next=pts.findIndex(p=>!p);
  return next<0?'모두 찍었어요. ‘'+testLabel+'’로 확인해요.':(next+1)+'번 점의 짝을 찍어요.';
 };
 const draw=(bad=misses,animate=false)=>{
  const shown=drag?.candidate?pts.map((p,i)=>i===drag.index?drag.candidate:p):pts;
  g.replaceChildren();preview(b,g,shown);
  if(tested&&(!bad.length||!feedback))ghost(b,g,animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(tested&&!bad.length)proof?.(b,g,reviewIndex??0);
  if(feedback&&bad.length){
   const focus=bad.includes(chosen)?chosen:bad[0];
   feedback(b,g,given[focus],shown[focus]);
  }else if(!tested&&step===2&&reviewIndex!==null){
   feedback(b,g,given[reviewIndex],shown[reviewIndex]);
  }else{
   for(const i of bad){const e=expect(given[i]);b.el('line',{x1:e[0],y1:e[1],x2:pts[i][0],y2:pts[i][1],class:'gap'},g);b.el('circle',{cx:e[0],cy:e[1],r:.18,class:'want'},g);}
  }
  const active=chosen??pts.findIndex(p=>!p);
  given.forEach((q,i)=>{b.el('circle',{cx:q[0],cy:q[1],r:.32,class:'num given'+(i===active?' now':''),'data-i':i},g);b.text(q[0],q[1]+.14,String(i+1),'numtext',g);});
  shown.forEach((p,i)=>{if(!p)return;
   if(bad[0]===i||chosen===i)b.el('circle',{cx:p[0],cy:p[1],r:.44,fill:'none',stroke:chosen===i?'#215c79':'#a43a27','stroke-width':.044,'stroke-dasharray':chosen===i?'none':'.16 .10'},g);
   b.el('circle',{cx:p[0],cy:p[1],r:.32,class:'num'+(bad.includes(i)?' bad':'')+(chosen===i?' picked':'')},g);b.text(p[0],p[1]+.14,String(i+1),'numtext',g);});
 };
 const place=(i,q)=>{
  reviewIndex=misses.includes(i)||reviewIndex===i?i:null;
  pts[i]=q;chosen=null;tested=false;misses=misses.filter(index=>index!==i);if(saveEdit(ui,step,{pts,tested:false}))return;draw();
  ui.say(misses.length?'다음은 빨간 '+(misses[0]+1)+'번 점을 살펴봐요.':nextHint());
 };
 b.svg.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  const q=b.snap(b.at(e),1),hit=pts.findIndex(p=>same(p,q));
  if(hit>=0){chosen=hit;tested=false;drag={id:e.pointerId,index:hit,x:e.clientX,y:e.clientY};b.svg.setPointerCapture(e.pointerId);draw();ui.say((hit+1)+'번 점을 끌거나 옮길 곳을 눌러요.');return;}
  const why=allowed(q);if(why){ui.say(why);return;}
  const i=chosen??pts.findIndex(p=>!p);if(i<0){ui.say('짝점을 모두 찍었어요. 옮기려면 그 점을 먼저 눌러요.');return;}
  place(i,q);
 });
 const destination=e=>{
  const raw=b.at(e),q=b.snap(raw,1);
  if(raw[0]<-.5||raw[1]<-.5||raw[0]>12.5||raw[1]>8.5||allowed(q)||pts.some((p,i)=>i!==drag.index&&same(p,q)))return null;
  return q;
 };
 b.svg.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  drag.moved=true;const q=destination(e);
  if(same(q,drag.candidate)||(!q&&!drag.candidate))return;
  drag.candidate=q;draw();
 });
 b.svg.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  const {index,moved}=drag,q=moved&&destination(e);drag=null;
  if(q&&!same(q,pts[index]))place(index,q);else draw();
 });
 const cancel=e=>{if(drag?.id===e.pointerId){drag=null;draw();}};
 b.svg.addEventListener('pointercancel',cancel);b.svg.addEventListener('lostpointercapture',cancel);
 let voice;
 const test=button(testLabel,()=>{
  if(pts.some(p=>!p)){ui.say('짝점을 모두 찍은 뒤에 확인해요.');return;}
  tested=true;misses=mismatchedPoints();draw(misses,true);
  ui.keep({tested:true});
  if(step===2){
   const cue=misses.length?'wheel-midpoint':'wheel-finish';
   if(voice)voice(cue);else voice=dialogueControl(ui.controls,cue);
  }
  if(!misses.length){ui.done(right);return;}
  explainMiss();
 },true);
 ui.controls.append(test);if(step===1)voice=dialogueControl(ui.controls,'wing-start');ui.say(pts.some(Boolean)?nextHint():start);draw();
 if(tested&&misses.length)explainMiss();
 if(ui.saved.done&&given.every((q,i)=>same(pts[i],expect(q)))){tested=true;draw();ui.done(right);}
}
// Left wing, in drawing order. Points on the axis are their own partners.
const WING=[[6,2],[4,1],[1,1],[2,4],[6,4],[3,6],[4,7],[6,6]];
const OFF=[1,2,3,5,6];
const mirror=([x,y])=>[2*AXIS-x,y];
const rightWing=pts=>WING.map((q,i)=>OFF.includes(i)?pts[OFF.indexOf(i)]:q);
function lineStep(ui){
 pairStep(ui,{
  step:1,label:'대칭축 왼쪽의 나비 날개. 오른쪽에 짝점을 찍어요.',given:OFF.map(i=>WING[i]),expect:mirror,
  allowed:q=>q[0]<=AXIS?'대칭축 오른쪽에 찍어요.':null,
  fixed:b=>{b.el('polygon',{points:poly(WING),class:'glass'});b.el('line',{x1:AXIS,y1:-.4,x2:AXIS,y2:8.4,class:'axis'});b.text(AXIS,-.15,'대칭축','tag');},
  preview:(b,g,pts)=>{const r=rightWing(pts);for(let i=0;i<r.length-1;i++)if(r[i]&&r[i+1])b.el('line',{x1:r[i][0],y1:r[i][1],x2:r[i+1][0],y2:r[i+1][1],class:'lead'},g);if(r.every(Boolean))b.el('polygon',{points:poly(r),class:'glass new'},g);},
  ghost:(b,g,animate)=>{
   const end=poly(WING.map(mirror)),outline=b.el('polygon',{points:end,class:'ghost'},g);
   if(animate)b.el('animate',{attributeName:'points',from:poly(WING),to:end,dur:'.65s',begin:'indefinite'},outline).beginElement();
  },
  feedback:(b,g,[x,y],[px,py])=>{
   const drawLine=(x1,x2,y1,y2)=>b.el('line',{x1,x2,y1,y2,class:'gap'},g);
   if(y!==py){drawLine(x,px,y,py);return;}
   drawLine(x,AXIS,y,y);drawLine(AXIS,px,y,y);
   const labelY=y===0?y+.7:y-.32;
   b.text((x+AXIS)/2,labelY,(AXIS-x)+'칸','tag',g);
   b.text((px+AXIS)/2,labelY,(px-AXIS)+'칸','tag',g);
  },
  proof:(b,g)=>{
   const [x,y]=WING[3], [otherX]=mirror(WING[3]);
   const distance=AXIS-x;
   b.el('line',{x1:x,y1:y,x2:otherX,y2:y,class:'lead'},g);
   b.el('path',{d:`M${AXIS} ${y-.42}h.42v.42`,class:'lead',fill:'none'},g);
   b.text((x+AXIS)/2,y-.42,distance+'칸','tag',g);
   b.text((AXIS+otherX)/2,y-.42,distance+'칸','tag',g);
  },
  testLabel:'접어 보기',start:'1번 점의 짝을 대칭축 오른쪽에 찍어요.',
  right:'대칭축으로 접으면 두 날개가 완전히 겹쳐요. 짝점을 이은 선분은 대칭축과 수직이고 대칭축에서 양쪽 거리가 같아요.',
  rule:(_i,q,p)=>p[1]!==q[1]?'두 점을 이은 선이 대칭축과 직각인가요?':'대칭축까지 양쪽 칸 수를 비교해요.'
 });
}
// Pinwheel: two blades are given, the student places the outer corners of the other two.
const GIVEN=[[8,1],[9,3],[9,6],[7,7]];
const half=([x,y])=>[2*CENTRE[0]-x,2*CENTRE[1]-y];
const blades=ps=>[[CENTRE,ps[0],ps[1]],[CENTRE,ps[2],ps[3]]];
function pointCaption(b,g,p,end,text,ink){
 const align=end[0]>p[0]?1:-1;
 b.el('line',{x1:p[0],y1:p[1],x2:end[0]-.27*align,y2:end[1],stroke:ink,'stroke-width':.045,'stroke-dasharray':'.12 .08'},g);
 const caption=b.text(end[0],end[1]+.11,text,'tag',g);
 caption.setAttribute('style','fill:'+ink+';paint-order:stroke;stroke:#fff7e4;stroke-width:.13;stroke-linejoin:round;text-anchor:'+(align===1?'start':'end'));
}
function midpointGuide(b,g,[x,y],[px,py]){
 const mx=(x+px)/2,my=(y+py)/2,aligned=same([mx,my],CENTRE);
 b.el('line',{x1:x,y1:y,x2:px,y2:py,stroke:aligned?'#226144':'#ac4532','stroke-width':.075},g);
 const length=Math.hypot(px-x,py-y);
 if(length>1){
  const dx=-(py-y)*.13/length,dy=(px-x)*.13/length;
  for(const fraction of [.25,.75]){
   const tx=x+(px-x)*fraction,ty=y+(py-y)*fraction;
   b.el('line',{x1:tx-dx,y1:ty-dy,x2:tx+dx,y2:ty+dy,stroke:aligned?'#226144':'#ac4532','stroke-width':.07,'stroke-linecap':'round'},g);
  }
 }
 const ink=aligned?'#226144':'#963b26';
 b.el('circle',{cx:mx,cy:my,r:.34,fill:'none',stroke:'#fff9ea','stroke-width':.19},g);
 b.el('circle',{cx:mx,cy:my,r:.34,fill:'none',stroke:ink,'stroke-width':.095,'data-student-midpoint':''},g);
 b.el('circle',{cx:CENTRE[0],cy:CENTRE[1],r:.22,fill:'#473a2e',stroke:'#fff9ea','stroke-width':.075},g);
 pointCaption(b,g,[mx,my],[1.6,my<3?1.45:4.65],'중점',aligned?'#226144':'#963b26');
}
function pointStep(ui){
 pairStep(ui,{
  step:2,label:'바람개비 날개 두 장과 대칭의 중심. 나머지 날개의 짝점을 찍어요.',given:GIVEN,expect:half,
  allowed:q=>same(q,CENTRE)?'대칭의 중심이 아닌 곳에 찍어요.':null,
  fixed:b=>{for(const bl of blades(GIVEN))b.el('polygon',{points:poly(bl),class:'glass'});b.el('circle',{cx:CENTRE[0],cy:CENTRE[1],r:.16,class:'pin'});pointCaption(b,b.svg,CENTRE,[9.65,4.35],'대칭의 중심','#503a2b');},
  preview:(b,g,pts)=>{for(const [i,j] of [[0,1],[2,3]]){if(pts[i]&&pts[j])b.el('polygon',{points:poly([CENTRE,pts[i],pts[j]]),class:'glass new'},g);else for(const p of [pts[i],pts[j]])if(p)b.el('line',{x1:CENTRE[0],y1:CENTRE[1],x2:p[0],y2:p[1],class:'lead'},g);}},
  ghost:(b,g,animate)=>{
   const outline=b.el('g',{},g);
   for(const bl of blades(GIVEN.map(half)))b.el('polygon',{points:poly(bl),class:'ghost'},outline);
   if(animate)b.el('animateTransform',{attributeName:'transform',type:'rotate',from:'-180 6 4',to:'0 6 4',dur:'.75s',begin:'indefinite'},outline).beginElement();
  },
  feedback:midpointGuide,
  proof:(b,g,i)=>midpointGuide(b,g,GIVEN[i],half(GIVEN[i])),
  testLabel:'반 바퀴 돌려 보기',start:'1번 점의 짝을 찍어요. 대칭의 중심을 지나 반대쪽에 있어요.',
  right:'반 바퀴(180°) 돌리면 바람개비가 완전히 겹쳐요. 대칭의 중심은 짝점을 이은 선분을 똑같이 둘로 나눠요.',
  rule:()=>'두 점의 중점이 대칭의 중심에 놓였나요?'
 });
}

// --- 4. sort three samples. None has both kinds of symmetry, so each has one right answer. ---
const SAMPLES=[
 {name:'연',shape:[[2.5,.4],[3.8,2],[2.5,4.6],[1.2,2]],kind:'line'},
 {name:'평행사변형',shape:[[.6,1.4],[3.4,1.4],[4.4,3.6],[1.6,3.6]],kind:'point'},
 {name:'좌우가 같은 사다리꼴',shape:[[1.6,1.4],[3.4,1.4],[4.3,3.6],[.7,3.6]],kind:'line'}
];
function sortStep(ui){
 const answers=ui.saved.answers&&typeof ui.saved.answers==='object'?{...ui.saved.answers}:{};
 const grid=make('div','cards');ui.stage.append(grid);
 const right='세 조각을 모두 바르게 나눴어요. 접어서 겹치면 선대칭도형, 반 바퀴 돌려 겹치면 점대칭도형이에요.';
 const finish=()=>{if(SAMPLES.every((s,i)=>answers[i]===s.kind))ui.done(right);};
 SAMPLES.forEach((s,i)=>{
  const card=make('div','sort-card'),b=board(card,5,5,{grid:0,label:s.name+' 모양 유리'}),g=b.layer();
  b.el('polygon',{points:poly(s.shape),class:'glass'});
  const c=centroid(s.shape),flip=s.shape.map(([x,y])=>[2*c[0]-x,y]),spin=s.shape.map(([x,y])=>[2*c[0]-x,2*c[1]-y]);
  const pick=(kind,restore=false)=>{
   answers[i]=kind;const fits=kind===s.kind;
   if(!restore){if(!fits&&saveEdit(ui,3,{answers}))return;if(fits)ui.keep({answers});}
   g.replaceChildren();b.el('polygon',{points:poly(kind==='line'?flip:spin),class:'ghost '+(fits?'good':'bad')},g);
   if(kind==='line')b.el('line',{x1:c[0],y1:0,x2:c[0],y2:5,class:'axis'},g);else b.el('circle',{cx:c[0],cy:c[1],r:.14,class:'pin'},g);
   for(const x of row.children)x.setAttribute('aria-pressed',x.dataset.kind===kind);
   if(fits)finish();else ui.say(s.name+': '+(kind==='line'?'접으면 겹치지 않아요. 선대칭도형이 아니에요.':'반 바퀴 돌리면 겹치지 않아요. 점대칭도형이 아니에요.'));
  };
  const row=make('div','papers');
  for(const [kind,label] of [['line','선대칭도형'],['point','점대칭도형']]){const bt=button(label,()=>pick(kind));bt.dataset.kind=kind;bt.setAttribute('aria-pressed','false');row.append(bt);}
  card.append(make('b','',s.name),row);grid.append(card);
  if(answers[i]==='line'||answers[i]==='point')pick(answers[i],true);
 });
 ui.say('세 유리 조각을 선대칭도형과 점대칭도형으로 나눠요.');finish();
}

// --- 5. choose the glass colour ---
const COLOURS={sunset:['노을','#f39a5c','#ffd27a'],sky:['하늘','#6fa8dc','#bfe3ff'],leaf:['풀잎','#7fbf7a','#e3f2a8']};
function colourStep(ui){
 const b=board(ui.stage,12,8,{grid:0,label:'완성한 나비 날개'}),g=b.layer(),row=make('div','papers');
 const full=rightWing(OFF.map(i=>mirror(WING[i])));
 const paint=key=>{
  const [,a,c]=COLOURS[key];g.replaceChildren();
  for(const w of [WING,full])b.el('polygon',{points:poly(w),class:'tint',style:`fill:${a}`},g);
  b.el('line',{x1:AXIS,y1:1.6,x2:AXIS,y2:6.6,class:'body'},g);
  for(const bl of [...blades(GIVEN),...blades(GIVEN.map(half))])b.el('polygon',{points:poly(bl.map(([x,y])=>[x*.3+8.6,y*.3-.4])),class:'tint',style:`fill:${c}`},g);
 };
 const choose=key=>{paint(key);ui.keep({colour:key});for(const x of row.children)x.setAttribute('aria-pressed',x.dataset.key===key);ui.done(COLOURS[key][0]+' 빛 유리로 골랐어요.');};
 for(const [key,[name]] of Object.entries(COLOURS)){const bt=button(name+' 빛',()=>choose(key));bt.dataset.key=key;bt.setAttribute('aria-pressed','false');row.append(bt);}
 ui.controls.append(row);ui.say('나비 창문에 끼울 유리 색을 골라요.');paint('sunset');
 if(COLOURS[ui.saved.colour])choose(ui.saved.colour);
}

function result(work){return {wing:work[1]?.pts,wheel:work[2]?.pts,colour:work[4]?.colour};}
function check(r){
 return !!r&&Array.isArray(r.wing)&&r.wing.length===OFF.length&&OFF.every((i,k)=>same(pt(r.wing[k],12,8),mirror(WING[i])))
  &&Array.isArray(r.wheel)&&r.wheel.length===GIVEN.length&&GIVEN.every((q,k)=>same(pt(r.wheel[k],12,8),half(q)))&&!!COLOURS[r.colour];
}
// The window glass and the light it throws, both drawn from the same wing and pinwheel coordinates.
function draw(r){
 const [,a,c]=COLOURS[r.colour],wing=rightWing(r.wing),wheel=[...blades(GIVEN),...blades(r.wheel)];
 const paint=(lightOnly)=>{
  const cv=document.createElement('canvas');cv.width=450;cv.height=630;const x=cv.getContext('2d');
  if(lightOnly){x.globalAlpha=.75;}else{x.fillStyle='#fdf1d8';x.fillRect(0,0,450,630);}
  const shape=(ps,k,ox,oy,fill)=>{x.beginPath();ps.forEach(([px,py],i)=>x[i?'lineTo':'moveTo'](ox+px*k,oy+py*k));x.closePath();x.fillStyle=fill;x.fill();if(!lightOnly){x.strokeStyle='#5a3f26';x.lineWidth=5;x.stroke();}};
  for(const bl of wheel)shape(bl,22,93,10,c);
  for(const w of [WING,wing])shape(w,36,9,250,a);
  if(!lightOnly){
   x.strokeStyle='#8a6a3f';x.lineWidth=10;x.strokeRect(5,5,440,620);
   x.beginPath();x.moveTo(5,215);x.lineTo(445,215);x.moveTo(225,215);x.lineTo(225,625);x.stroke();
   // Mark one actual pair on each pane without overlaying the projected light on the path.
   const [wingX,wingY]=WING[3], [wingPartnerX]=r.wing[OFF.indexOf(3)];
   const wingRow=250+wingY*36;
   const [pinX,pinY]=GIVEN[0], [pinPartnerX,pinPartnerY]=r.wheel[0];
   x.lineCap='round';x.lineJoin='round';x.beginPath();
   x.moveTo(9+wingX*36,wingRow);x.lineTo(9+wingPartnerX*36,wingRow);
   x.moveTo(93+pinX*22,10+pinY*22);x.lineTo(93+pinPartnerX*22,10+pinPartnerY*22);
   x.moveTo(225,wingRow-13);x.lineTo(238,wingRow-13);x.lineTo(238,wingRow);
   x.strokeStyle='#463825';x.lineWidth=9;x.stroke();
   x.strokeStyle='#fff6d4';x.lineWidth=4;x.stroke();
   x.beginPath();x.arc(93+6*22,10+4*22,9,0,Math.PI*2);
   x.fillStyle='#fff6d4';x.fill();x.strokeStyle='#463825';x.stroke();
  }
  return cv;
 };
 const face=paint(false);return {face,light:paint(true),card:face};
}

export default {
 resumeFirstStep:true,touchWorkbenchClose:true,
 key:'dotori-choroki-window:v1',unit:'5-2 합동과 대칭',title:'초록이의 나비 창문',
 resident:'모모',portrait:'assets/badge-momo.webp',home:'r0',homeName:'모모의 집 앞',
 object:'깨진 나비 색유리 창',risk:'나비 한쪽 날개가 비었어요.',
 askImage:'assets/request-momo-window.webp',deskImage:'assets/window-desk-bg.webp',rewardImage:'assets/reward-butterfly-window.webp',rewardAlt:'완성한 나비 창문으로 노을빛이 들고 모모와 초록이가 바라보는 장면',
 objectArt:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true"><rect x="16" y="10" width="88" height="100" rx="4" fill="#fdf1d8" stroke="#8a6a3f" stroke-width="5"/><path d="M60 40L44 34L26 34L32 58L60 58L40 74L46 86L60 80Z" fill="#f39a5c" stroke="#5a3f26" stroke-width="3"/><path d="M60 40L76 34L94 34L88 58L60 58L80 74L74 86L60 80" fill="none" stroke="#b9a380" stroke-width="2" stroke-dasharray="4 3"/><line x1="60" y1="36" x2="60" y2="84" stroke="#5a3f26" stroke-width="4"/></svg>',
 request:'나비 창에 빈 날개가 있어. 유리 조각을 골라 빈 창틀에 포개 줄래?',chorokiLine:'빈 창틀에 꼭 맞는 조각을 찾아볼게!',
 workTitle:'나비 창문을 고쳐요',workPlace:'나비 창문 공방',sealButton:'창문 끼우기',sealed:'나비 날개와 바람개비를 다 맞춰 창문에 끼웠어요.',
 steps:[
  {title:'빈 자리에 꼭 맞는 조각을 포개요',run:congruenceStep},
  {title:'대칭축 너머에 짝점을 찍고 접어 봐요',run:lineStep},
  {title:'바람개비를 반 바퀴 돌려 맞춰요',run:pointStep},
  {title:'선대칭도형일까 점대칭도형일까',run:sortStep},
  {title:'창문 유리 색을 골라요',run:colourStep}
 ],
 showTitle:'노을빛이 돌길에 비쳐요',helper:{name:'초록이',portrait:'assets/badge-choroki.webp',line:'노을이 창을 지나니까 내가 맞춘 날개가 돌길에 앉았어!'},
 reply:'나비가 다시 날개를 폈네! 돌길에 나비가 앉은 것 같아.',chorokiReply:'대칭축으로 접어 보니까 짝점이 딱 맞았어.',
 doneTitle:'나비 창문이 강가를 비춰요',resultAlt:'학생이 완성한 나비 날개와 바람개비 색유리',
 notes:['합동: 모양과 크기가 같아서 포개었을 때 완전히 겹치는 두 도형','선대칭도형: 한 직선을 따라 접었을 때 완전히 겹치는 도형. 그 직선이 대칭축이에요.','선대칭도형에서 대응점을 이은 선분은 대칭축과 수직으로 만나고 대칭축이 그 선분을 똑같이 둘로 나눠요.','점대칭도형: 한 점을 중심으로 180° 돌렸을 때 처음 도형과 완전히 겹치는 도형. 그 점이 대칭의 중심이에요.','점대칭도형에서 대칭의 중심은 대응점을 이은 선분을 똑같이 둘로 나눠요.'],
 exhibitKind:'window',exhibitSpot:[8.2,16.2],
 result,check,draw,
 landscape:WINDOW_SPOT
};
