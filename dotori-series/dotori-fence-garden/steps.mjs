// 보리의 울타리 정원 workbench. 5-1 6단원 다각형의 둘레와 넓이 (1칸 = 1 m, 넓이 단위 m²).
// 울타리(둘레)와 흙(넓이) 구분 → 같은 둘레 다른 넓이 → 평행사변형·삼각형·사다리꼴·마름모를 옮겨 붙여 넓이 설명.
import {make,button,svgEl,svgRoot,answerPad,cue,flash,strip,sweepBoard,finishTouch} from './widgets.mjs';

const GRID='#d9cfae',SOIL='#9b7650',FENCE='#8a6238',HEIGHT='#c0533f';
function board(cols,rows,u,pad=22){
 const svg=svgRoot(cols*u+pad*2,rows*u+pad*2);const g=svgEl('g',{transform:`translate(${pad},${pad})`},svg);
 for(let x=0;x<=cols;x++)svgEl('line',{x1:x*u,x2:x*u,y1:0,y2:rows*u,stroke:GRID,'stroke-width':1.5},g);
 for(let y=0;y<=rows;y++)svgEl('line',{y1:y*u,y2:y*u,x1:0,x2:cols*u,stroke:GRID,'stroke-width':1.5},g);
 return {svg,g,u,pad};
}
const pts=(list,u)=>list.map(([x,y])=>x*u+','+y*u).join(' ');
function label(g,x,y,text,cls='len'){const t=svgEl('text',{x,y,class:cls},g);t.textContent=text;return t;}
function rightAngle(g,x,y,u,dir=1){svgEl('path',{d:`M${x*u+dir*12} ${y*u} v-12 h${-dir*12}`,fill:'none',stroke:HEIGHT,'stroke-width':2.5},g);}
// Drag a piece sideways in whole metres; it settles into place within a short distance of its target.
function slider(svg,piece,{from,to,u,onMove,onSnap}){
 let x=from,drag=null;
 const place=()=>piece.setAttribute('transform',`translate(${x*u},0)`);
 const unit=e=>{const r=svg.getBoundingClientRect();return (e.clientX-r.left)*svg.viewBox.baseVal.width/r.width/u;};
 piece.style.cursor='grab';piece.style.touchAction='none';
 piece.addEventListener('pointerdown',e=>{drag={start:unit(e),x};piece.setPointerCapture(e.pointerId);e.stopPropagation();});
 piece.addEventListener('pointermove',e=>{if(!drag)return;const lo=Math.min(from,to),hi=Math.max(from,to);x=Math.max(lo,Math.min(hi,drag.x+unit(e)-drag.start));place();onMove?.(x);});
 piece.addEventListener('pointerup',()=>{if(!drag)return;drag=null;if(Math.abs(x-to)<.7){x=to;place();onSnap();}else{x=Math.round(x);place();}});
 place();
 return {snap(){x=to;place();onSnap();},get at(){return x;}};
}

// 1. Fence the 5 m × 3 m plot edge by edge, fill the soil cell by cell, then tell fence length from soil area.
const B1={
 title:'봄꽃 화단 만들기',order:'바깥 선을 따라 쓸거나 톡 눌러요.',
 valid:d=>d.ok===true,
 note:()=>'울타리 16 m는 둘레(길이, m). 흙 15칸은 넓이(15 m²). 1 m²는 한 변이 1 m인 정사각형의 넓이.',
 run(ui){
  const {svg,g,u}=board(7,5,58),X0=1,Y0=1,W=5,H=3,soilG=svgEl('g',{},g),edgeG=svgEl('g',{},g);
  svg.classList.add('fence-board');
  const rails=svgEl('g',{'aria-hidden':'true','pointer-events':'none'},g);
  const fences=new Set(),soil=new Set();let phase='fence',startingSoil=false;
  const cells=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const tile=svgEl('g',{class:'soil-target',transform:`translate(${(X0+x)*u},${(Y0+y)*u})`},soilG);
   svgEl('rect',{width:u,height:u,fill:'transparent'},tile);
   const r=svgEl('rect',{x:3,y:3,width:u-6,height:u-6,rx:6,class:'soil-cell'},tile);
   cells.push([x+','+y,r]);
  }
  const edges=[];
  for(let y=0;y<=H;y++)for(let x=0;x<W;x++)edges.push({id:`h${x},${y}`,outer:y===0||y===H,x1:X0+x,y1:Y0+y,x2:X0+x+1,y2:Y0+y});
  for(let y=0;y<H;y++)for(let x=0;x<=W;x++)edges.push({id:`v${x},${y}`,outer:x===0||x===W,x1:X0+x,y1:Y0+y,x2:X0+x,y2:Y0+y+1});
  for(const e of edges){
   const hit=svgEl('line',{x1:e.x1*u,y1:e.y1*u,x2:e.x2*u,y2:e.y2*u,class:'edge-hit'},edgeG),line=svgEl('line',{x1:e.x1*u,y1:e.y1*u,x2:e.x2*u,y2:e.y2*u,class:'fence-line'},edgeG);
   e.line=line;e.hit=hit;
   line.classList.toggle('plot-edge',e.outer);
   if(e.outer){
    const [x1,y1,x2,y2]=[e.x1*u,e.y1*u,e.x2*u,e.y2*u];
    const timber=svgEl('g',{class:'garden-rail'},rails);
    const vertical=x1===x2,dx=vertical?4:0,dy=vertical?0:4;
    svgEl('rect',{x:x1-(vertical?14:6),y:y1-(vertical?6:14),width:x2-x1+(vertical?28:12),height:y2-y1+(vertical?12:28),rx:8,class:'rail-cue'},timber);
    for(const side of [-1,1])svgEl('line',{x1:x1+side*dx,y1:y1+side*dy,x2:x2+side*dx,y2:y2+side*dy},timber);
    for(const [x,y] of [[x1,y1],[x2,y2]])svgEl('rect',{x:x-5-dx,y:y-5-dy,width:10+2*dx,height:10+2*dy,rx:3},timber);
    // The transparent preview uses the same rail picture as Bori's request.
    const cx=(x1+x2)/2,cy=(y1+y2)/2;
    svgEl('image',{href:'assets/fence-story-piece.webp',x:cx-(u+12)/2,y:cy-20,
     width:u+12,height:35,...(vertical?{transform:'rotate(90 '+cx+' '+cy+')'}:{}),
     class:'rail-material-sample','pointer-events':'none'},timber);
    e.timber=timber;
   }
  }
  // Unit legend: a fence piece is a line 1 m long, a soil piece is a 1 m by 1 m square.
  const legend=strip('<span data-u="m"><svg viewBox="0 0 34 22"><line x1="3" y1="11" x2="31" y2="11" stroke="#8a6238" stroke-width="6" stroke-linecap="round"/></svg>울타리 한 칸 = <b>1 m</b> · 선의 길이</span><span data-u="m2"><svg viewBox="0 0 34 22"><rect x="8" y="2" width="18" height="18" rx="3" fill="#9b7650"/></svg>흙 한 칸 = <b>1 m²</b> · 1 m×1 m 면의 넓이</span>','legend');
  const meter=make('p','reading'),action=make('p','garden-next');ui.stage.append(svg,legend);
  const order=ui.stage.previousElementSibling;
  const unitTag=k=>legend.querySelector(`[data-u=${k}]`),outerLines=()=>edges.filter(e=>e.outer).map(e=>e.line),soilRects=()=>cells.map(([,r])=>r);
  const okEdge=new Set(edges.filter(e=>e.outer).map(e=>e.id)),okCell=new Set(cells.map(([k])=>k));
  for(const id of ui.draft.fences||[])if(okEdge.has(id))fences.add(id);
  for(const k of ui.draft.soil||[])if(okCell.has(k))soil.add(k);
  if(ui.draft.phase==='soil'&&fences.size===16)phase='soil';
  const edgeByHit=new Map(edges.map(e=>[e.hit,e]));
  const soilByHit=new Map(cells.map(([k,r])=>[r.parentElement,k]));
  // Clockwise from the first sample piece, so the dotted rail always shows where the next fence goes.
  const round=['h2,0','h3,0','h4,0','v5,0','v5,1','v5,2','h4,3','h3,3','h2,3','h1,3','h0,3','v0,2','v0,1','v0,0','h0,0','h1,0'].map(id=>edges.find(e=>e.id===id));
  let lastRail=0;
  function change(set,k,on){if(set.has(k)===on)return;on?set.add(k):set.delete(k);if(set===fences&&on)lastRail=round.findIndex(e=>e.id===k);ui.say('');paint();}
  sweepBoard(svg,'.edge-hit,.soil-target',initial=>{
   if(phase==='soil'||(fences.size===16&&soilByHit.has(initial))){
    const key=soilByHit.get(initial);
    if(key===undefined)return;
    startingSoil=phase!=='soil';
    const on=!soil.has(key), apply=hit=>{if(soilByHit.has(hit))change(soil,soilByHit.get(hit),on);};
    apply(initial);return apply;
   }
   const edge=edgeByHit.get(initial);
   if(!edge)return;
   if(!edge.outer){flash(edge.line,outerLines());ui.say('아직 흙을 채울 곳이에요. 바깥 둘레를 눌러요.');return;}
   const on=!fences.has(edge.id),apply=hit=>{const target=edgeByHit.get(hit);if(target?.outer)change(fences,target.id,on);};
   apply(initial);return apply;
  },()=>{
   // Keep the board's position stable while the first soil gesture is in flight.
   if(startingSoil){startingSoil=false;phase='soil';paint();}
  });
  const soilButton=button('흙 채우기',()=>{if(fences.size<16){ui.say('울타리를 끝까지 둘러야 흙이 새지 않아요.');return;}phase='soil';paint();});
  finishTouch(soilButton);
  function paint(){
   edges.forEach(e=>{
    const placed=fences.has(e.id);e.line.classList.toggle('on',placed);e.timber?.classList.toggle('placed',placed);
   });
   if(fences.size===16&&soilG.nextElementSibling===edgeG)g.insertBefore(soilG,rails);
   if(fences.size<16&&edgeG.nextElementSibling===soilG)g.insertBefore(soilG,edgeG);
   const nextRail=phase==='fence'?round.map((_,i)=>round[(lastRail+i)%16]).find(e=>!fences.has(e.id)):null;
   round.forEach(e=>{
    e.timber.classList.toggle('preview',e===nextRail);
    e.hit.classList.toggle('first-rail-hit',e===nextRail&&fences.size===0);
   });
   cells.forEach(([k,r])=>r.classList.toggle('on',soil.has(k)));
   svg.classList.toggle('soil-phase',phase==='soil');
   edgeG.style.pointerEvents=phase==='soil'||startingSoil?'none':'';
   action.textContent=phase==='fence'&&fences.size<16?'① 울타리 세우기':soil.size===15?'③ 길이와 넓이 적기':'② 흙 채우기';
   order.classList.toggle('garden-fence-tool',phase==='fence'&&fences.size<16);
   order.textContent=phase==='fence'?fences.size===16?'울타리 완성! 안쪽 칸을 쓸어 흙을 채워요.':fences.size===0?'표시된 곳을 눌러 울타리를 놓아요.':'바깥 선을 따라 울타리를 놓아요.':soil.size===15?'울타리 길이와 흙의 넓이를 적어요.':'안쪽 칸을 누르거나 쓸어서 흙을 채워요.';
   meter.textContent=phase==='fence'&&fences.size<16?'울타리 '+fences.size+' / 16칸':'흙 '+soil.size+' / 15칸';
   soilButton.hidden=phase==='soil'||fences.size<16;
   legend.hidden=phase==='fence'&&fences.size<16;
   ui.controls.classList.toggle('garden-building',phase==='fence'||soil.size<15);
   cue(soilButton,phase==='fence'&&fences.size===16);cue(soilRects(),phase==='soil'&&soil.size===0);
   ui.keep({fences:[...fences],soil:[...soil],phase:startingSoil?'soil':phase});
  }
  paint();
  ui.controls.append(action,meter,soilButton);
  answerPad(ui,[{id:'p',label:'울타리 길이(둘레)',units:['m','m²']},{id:'a',label:'흙의 넓이',units:['m','m²']}],v=>{
   if(fences.size<16){flash(outerLines().filter(l=>!l.classList.contains('on')));ui.say('빨간 선에 울타리를 마저 세워요.');return {wrong:'p',clear:false};}
   if(soil.size<15){flash(soilRects().filter(r=>!r.classList.contains('on')));ui.say('빨간 칸에 흙을 마저 채워요.');return {wrong:'a',clear:false};}
   if(v.p.n!==16){flash(outerLines());ui.say('빨간 울타리 칸을 세어요. 5+3+5+3은?');return {wrong:'p'};}
   if(v.p.unit!=='m'){flash(outerLines(),unitTag('m'));ui.say('숫자는 맞아요. 울타리 단위를 고르고 다시 확인해요.');return {wrong:'p',unit:true,clear:false};}
   if(v.a.n!==15){flash(soilRects());ui.say('빨간 흙 칸 수를 세어요. 5칸씩 3줄이에요.');return {wrong:'a'};}
   if(v.a.unit!=='m²'){flash(soilRects(),unitTag('m2'));ui.say('숫자는 맞아요. 흙의 넓이 단위를 고르고 다시 확인해요.');return {wrong:'a',unit:true,clear:false};}
   ui.done('둘레 16 m, 넓이 15 m². 길이와 넓이는 단위가 달라요.',{ok:true});
  },'확인',{reliableTouch:true});
 }
};

// 2. One 16 m fence, different rectangles: measure the soil of each, find the widest, choose the one to build.
const B2={
 title:'같은 울타리, 다른 넓이',order:'울타리 16 m로 직사각형 화단을 만들어요. 모양을 바꾸며 넓이를 재 보고 가장 넓은 화단을 찾아요.',
 valid:d=>Number.isInteger(d.w)&&Number.isInteger(d.h)&&d.w>=1&&d.h>=1&&d.w+d.h===8,
 note:d=>'둘레가 16 m로 같아도 넓이는 7 m²~16 m²로 달라요. 보리에게 가로 '+d.w+' m, 세로 '+d.h+' m 화단을 지었어요.',
 run(ui){
  const {svg,g,u}=board(8,7,40),shape=svgEl('g',{},g);const wasBest=ui.draft.best===true;let w=Number.isInteger(ui.draft.w)&&ui.draft.w>=1&&ui.draft.w<=7?ui.draft.w:6,best=false;const rec=new Map();
  for(const [key,a] of Array.isArray(ui.draft.rec)?ui.draft.rec:[]){const m=/^(\d)x(\d)$/.exec(key);if(m&&+m[1]+ +m[2]===8&&a===m[1]*m[2])rec.set(key,a);}
  const keep=()=>ui.keep({w,rec:[...rec],best});
  const info=make('p','reading'),table=make('table','table'),eq=strip('<b class="ka">울타리 16 m</b>는 그대로, <b class="kb">흙 칸 수(m²)</b>만 달라져요.');
  const widths=make('div','shape-width-tools');
  ui.stage.append(svg,widths,eq,table);
  function draw(){
   shape.replaceChildren();const h=8-w;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)svgEl('rect',{x:x*u+3,y:y*u+3,width:u-6,height:u-6,rx:5,class:'soil-cell on'},shape);
   svgEl('rect',{x:0,y:0,width:w*u,height:h*u,class:'fence-rect'},shape);
   label(shape,w*u/2,-6,w+' m');label(shape,w*u+8,h*u/2+6,h+' m','len side');
   info.textContent='가로 '+w+' m · 세로 '+h+' m · 둘레 '+(2*(w+h))+' m';keep();
  }
  function list(){
   table.replaceChildren();if(!rec.size)return;
   const head=table.insertRow();for(const t of ['가로','세로','둘레','넓이',''])head.append(make('th','',t));
   for(const [key,a] of [...rec].sort()){const [rw,rh]=key.split('x').map(Number),r=table.insertRow();
    for(const t of [rw+' m',rh+' m','16 m',a+' m²'])r.insertCell().textContent=t;
    r.insertCell().append(button('가장 넓어요',()=>pickWidest(rw,rh)));}
  }
  function pickWidest(rw,rh){
   const best=Math.max(...rec.values());
   if(rw*rh<best){ui.say('표에서 넓이를 비교해요. 더 넓은 화단이 있어요.');return;}
   if(best<16){ui.say('표에서는 가장 넓지만, 아직 재 보지 않은 모양이 있어요. 가로를 더 바꿔 봐요.');return;}
   showPicks();
  }
  function showPicks(){
   if(best)return;best=true;keep();pad.lock();
   // Measuring is over: the width buttons and the area box step aside so the bed choice and the next button stay on screen.
   widths.hidden=true;
   ui.controls.querySelectorAll(':scope>button,:scope>.ask,:scope>.reading,:scope>.answers').forEach(e=>e.hidden=true);ui.say('맞아요! 정사각형 4 m × 4 m가 16 m²로 가장 넓어요. 이제 보리에게 지어 줄 화단을 골라요.');
   const row=make('div','flower-pick');
   for(const key of [...rec.keys()].sort()){const [bw,bh]=key.split('x').map(Number);row.append(button('가로 '+bw+' m × 세로 '+bh+' m',()=>ui.done('둘레가 같아도 넓이는 달라요. 가로 '+bw+' m, 세로 '+bh+' m 화단을 지어요.',{w:bw,h:bh})));}
   ui.controls.append(row);row.scrollIntoView({block:'nearest'});
  }
  widths.append(button('◀ 가로 줄이기',()=>{w=Math.max(1,w-1);draw();ui.say('');}),button('가로 늘이기 ▶',()=>{w=Math.min(7,w+1);draw();ui.say('');}));
  ui.controls.append(info);
  draw();
  const pad=answerPad(ui,[{id:'a',label:'이 화단의 넓이',unit:'m²'}],v=>{
   const h=8-w;if(v.a.n!==w*h){flash([...shape.querySelectorAll('.soil-cell')]);ui.say('가로 '+w+' m, 세로 '+h+' m예요. 1 m² 칸이 몇 개인지 곱셈으로 구해요.');return {wrong:'a'};}
   rec.set(w+'x'+h,w*h);list();ui.say(rec.size<3?'표에 적었어요. 모양을 바꿔서 더 재 봐요.':'표에 적었어요. 가장 넓은 화단을 표에서 골라 봐요.');
   return {wrong:'a'};
  },'표에 적기');
  list();
  if(wasBest&&rec.get('4x4')===16)showPicks();
 }
};

// 3. Parallelogram: find the height that meets the base at a right angle, then slide the cut triangle across.
const B3={
 title:'평행사변형을 직사각형으로',order:'비스듬한 화단(평행사변형)이에요. 밑변에 수직인 높이를 찾고, 잘라 낸 조각을 옮겨 직사각형을 만들어요.',
 valid:d=>d.ok===true,
 note:()=>'평행사변형 = 밑변 6 m × 높이 3 m = 18 m². 높이는 밑변에 수직인 선분이에요.',
 run(ui){
  const {svg,g,u}=board(10,5,44);let found=false,moved=false;
  svgEl('polygon',{points:pts([[3,1],[9,1],[7,4],[3,4]],u),class:'bed'},g);
  label(g,5*u,4*u+20,'밑변 6 m');
  const piece=svgEl('g',{},g);svgEl('polygon',{points:pts([[1,4],[3,1],[3,4]],u),class:'bed piece'},piece);
  const ghost=svgEl('polygon',{points:pts([[7,4],[9,1],[9,4]],u),class:'ghost'},g);
  const cands=[[[1,4],[3,1],'옆변이에요. 밑변과 비스듬히 만나요.'],[[3,1],[3,4],null],[[6,1],[5,4],'비스듬한 선이에요. 밑변과 수직으로 만나는 선을 찾아요.']];
  let showHeight;const hits=[],heightMark=svgEl('g',{},g);
  // Once the height is found its tap lines step aside, so a finger on the triangle grabs the triangle.
  const settle=()=>hits.forEach(h=>h.style.pointerEvents='none');heightMark.style.display='none';rightAngle(heightMark,3,4,u);label(heightMark,3*u-30,2.6*u,'높이 3 m','len h');
  for(const [[ax,ay],[bx,by],why] of cands){
   const seen=svgEl('line',{x1:ax*u,y1:ay*u,x2:bx*u,y2:by*u,class:'cand'},g),hit=svgEl('line',{x1:ax*u,y1:ay*u,x2:bx*u,y2:by*u,class:'edge-hit'},g);hits.push(hit);
   if(!why)showHeight=()=>{settle();found=true;seen.classList.add('yes');heightMark.style.display='';drag.el.style.pointerEvents='';ui.keep({found});};
   hit.addEventListener('click',()=>{if(found)return;if(why){ui.say(why);seen.classList.add('no');return;}settle();found=true;seen.classList.add('yes');ui.keep({found});heightMark.style.display='';ui.say('높이를 찾았어요. 이제 왼쪽 조각을 끌어 오른쪽 빈 곳에 붙여요.');drag.el.style.pointerEvents='';});
  }
  piece.style.pointerEvents='none';
  const drag={el:piece,...slider(svg,piece,{from:0,to:6,u,onSnap(){moved=true;ghost.style.display='none';ui.keep({moved});ui.say('직사각형이 됐어요. 가로 6 m, 세로 3 m.');}})};
  ui.stage.append(svg);
  ui.controls.append(make('p','ask','점선 중 하나를 눌러 높이를 찾아요.'),button('조각 옮기기 ▶',()=>{if(!found){ui.say('먼저 높이를 찾아요.');return;}drag.snap();}));
  if(ui.draft.found===true){showHeight();if(ui.draft.moved===true)drag.snap();}
  const seenLines=[...g.querySelectorAll('.cand')],bed=g.querySelector('.bed'),pieceShape=piece.querySelector('polygon');
  const cueNow=()=>{cue(seenLines,!found);cue(pieceShape,found&&!moved);};cueNow();svg.addEventListener('click',cueNow);svg.addEventListener('pointerup',()=>setTimeout(cueNow));
  answerPad(ui,[{id:'a',label:'화단의 넓이',unit:'m²'}],v=>{
   if(!found){flash(seenLines);ui.say('빨간 점선 중에서 밑변에 수직인 높이부터 찾아요.');return {wrong:'a',clear:false};}
   if(!moved){flash(pieceShape,ghost);ui.say('빨간 조각을 오른쪽 점선 자리로 옮겨 직사각형을 만들어요.');return {wrong:'a',clear:false};}
   if(v.a.n!==18){flash(bed,pieceShape);ui.say('직사각형의 가로는 밑변 6 m, 세로는 높이 3 m예요.');return {wrong:'a'};}
   ui.done('평행사변형의 넓이 = 밑변 × 높이 = 6 × 3 = 18 m².',{ok:true});
  });
 }
};

// 4. Triangle: bring out the same triangle turned round and join them into a parallelogram.
const B4={
 title:'삼각형 두 개면 평행사변형',order:'삼각형 화단이에요. 똑같은 삼각형을 돌려 붙여 평행사변형을 만들고 넓이를 구해요.',
 valid:d=>d.ok===true,
 note:()=>'삼각형 = 밑변 4 m × 높이 3 m ÷ 2 = 6 m². 똑같은 삼각형 2개가 평행사변형이 돼요.',
 run(ui){
  const {svg,g,u}=board(11,5,42);let joined=false;
  svgEl('polygon',{points:pts([[1,4],[5,4],[2,1]],u),class:'bed'},g);
  svgEl('line',{x1:2*u,y1:u,x2:2*u,y2:4*u,class:'height'},g);rightAngle(g,2,4,u);label(g,2*u-30,2.6*u,'높이 3 m','len h');label(g,3*u,4*u+20,'밑변 4 m');
  const ghost=svgEl('polygon',{points:pts([[5,4],[6,1],[2,1]],u),class:'ghost'},g);
  const piece=svgEl('g',{},g);svgEl('polygon',{points:pts([[5,4],[6,1],[2,1]],u),class:'bed piece copy'},piece);piece.style.display='none';
  const drag=slider(svg,piece,{from:4,to:0,u,onSnap(){joined=true;ghost.style.display='none';ui.keep({joined});ui.say('평행사변형이 됐어요. 밑변 4 m, 높이 3 m.');}});
  ui.stage.append(svg);
  const take=button('똑같은 삼각형 꺼내기',()=>{piece.style.display='';take.hidden=true;ui.keep({taken:true});ui.say('꺼낸 삼각형을 왼쪽으로 끌어 붙여요.');});
  ui.controls.append(make('p','ask','꺼낸 삼각형은 반 바퀴 돌아 있어요.'),take,button('◀ 붙이기',()=>{if(piece.style.display==='none'){ui.say('먼저 삼각형을 꺼내요.');return;}drag.snap();}));
  if(ui.draft.taken===true){piece.style.display='';take.hidden=true;if(ui.draft.joined===true)drag.snap();}
  const bed=g.querySelector('.bed'),copy=piece.querySelector('polygon'),cueNow=()=>{cue(take,piece.style.display==='none');cue(copy,piece.style.display!=='none'&&!joined);};cueNow();take.addEventListener('click',cueNow);svg.addEventListener('pointerup',()=>setTimeout(cueNow));
  answerPad(ui,[{id:'p',label:'평행사변형 넓이',unit:'m²'},{id:'t',label:'삼각형 넓이',unit:'m²'}],v=>{
   if(!joined){flash(piece.style.display==='none'?take:copy,ghost);ui.say('똑같은 삼각형을 빨간 점선 자리에 붙여 평행사변형을 만들어요.');return {wrong:'p',clear:false};}
   if(v.p.n!==12){flash(bed,copy);ui.say('빨간 평행사변형: 밑변 4 m × 높이 3 m.');return {wrong:'p'};}
   if(v.t.n===12){flash(bed);ui.say('빨간 삼각형은 평행사변형의 반이에요.');return {wrong:'t'};}
   if(v.t.n!==6){flash(bed);ui.say('평행사변형 넓이를 2로 나눠요.');return {wrong:'t'};}
   ui.done('삼각형의 넓이 = 밑변 × 높이 ÷ 2 = 4 × 3 ÷ 2 = 6 m².',{ok:true});
  });
 }
};

// 5. Trapezoid: two of them make a parallelogram whose base is the top plus the bottom.
const B5={
 title:'사다리꼴 두 개를 붙여요',order:'사다리꼴 화단(윗변 2 m, 아랫변 4 m, 높이 3 m). 똑같은 사다리꼴을 돌려 붙여 넓이를 구해요.',
 valid:d=>d.ok===true,
 note:()=>'사다리꼴 = (윗변 2 m + 아랫변 4 m) × 높이 3 m ÷ 2 = 9 m².',
 run(ui){
  const {svg,g,u}=board(12,5,40);let joined=false;
  svgEl('polygon',{points:pts([[1,4],[5,4],[4,1],[2,1]],u),class:'bed'},g);
  svgEl('line',{x1:2*u,y1:u,x2:2*u,y2:4*u,class:'height'},g);rightAngle(g,2,4,u);
  label(g,3*u,u-8,'윗변 2 m');label(g,3*u,4*u+20,'아랫변 4 m');label(g,2*u-30,2.6*u,'높이 3 m','len h');
  const ghost=svgEl('polygon',{points:pts([[5,4],[7,4],[8,1],[4,1]],u),class:'ghost'},g);
  const piece=svgEl('g',{},g);svgEl('polygon',{points:pts([[5,4],[7,4],[8,1],[4,1]],u),class:'bed piece copy'},piece);piece.style.display='none';
  const drag=slider(svg,piece,{from:4,to:0,u,onSnap(){joined=true;ghost.style.display='none';ui.keep({joined});ui.say('평행사변형이 됐어요. 밑변이 윗변과 아랫변을 이은 길이예요.');}});
  ui.stage.append(svg);
  const take=button('똑같은 사다리꼴 꺼내기',()=>{piece.style.display='';take.hidden=true;ui.keep({taken:true});ui.say('꺼낸 사다리꼴을 왼쪽으로 끌어 붙여요.');});
  ui.controls.append(take,button('◀ 붙이기',()=>{if(piece.style.display==='none'){ui.say('먼저 사다리꼴을 꺼내요.');return;}drag.snap();}));
  if(ui.draft.taken===true){piece.style.display='';take.hidden=true;if(ui.draft.joined===true)drag.snap();}
  const bed=g.querySelector('.bed'),copy=piece.querySelector('polygon'),cueNow=()=>{cue(take,piece.style.display==='none');cue(copy,piece.style.display!=='none'&&!joined);};cueNow();take.addEventListener('click',cueNow);svg.addEventListener('pointerup',()=>setTimeout(cueNow));
  answerPad(ui,[{id:'b',label:'새 밑변',unit:'m'},{id:'p',label:'평행사변형 넓이',unit:'m²'},{id:'t',label:'사다리꼴 넓이',unit:'m²'}],v=>{
   if(!joined){flash(piece.style.display==='none'?take:copy,ghost);ui.say('사다리꼴을 빨간 점선 자리에 붙여 평행사변형을 만들어요.');return {wrong:'b',clear:false};}
   if(v.b.n!==6){flash(bed,copy);ui.say('빨간 두 조각의 밑변: 붙인 밑변 = 아랫변 4 m + 윗변 2 m.');return {wrong:'b'};}
   if(v.p.n!==18){flash(bed,copy);ui.say('빨간 평행사변형: 밑변 6 m × 높이 3 m.');return {wrong:'p'};}
   if(v.t.n!==9){flash(bed);ui.say('빨간 사다리꼴은 평행사변형의 반이에요.');return {wrong:'t'};}
   ui.done('사다리꼴의 넓이 = (윗변 + 아랫변) × 높이 ÷ 2 = (2 + 4) × 3 ÷ 2 = 9 m².',{ok:true});
  });
 }
};

// 6. Rhombus: each outside corner of the 6 m × 4 m rectangle matches one piece inside, so the rhombus is half.
const B6={
 title:'마름모는 직사각형의 반',order:'마름모 화단(대각선 6 m, 4 m). 바깥 모서리 조각을 눌러 안쪽 조각과 똑같은지 확인해요.',
 valid:d=>d.ok===true,
 note:()=>'마름모 = 대각선 6 m × 대각선 4 m ÷ 2 = 12 m².',
 run(ui){
  const {svg,g,u}=board(8,6,46),seen=new Set();
  svgEl('rect',{x:u,y:u,width:6*u,height:4*u,class:'outline'},g);
  svgEl('polygon',{points:pts([[1,3],[4,1],[7,3],[4,5]],u),class:'bed'},g);
  svgEl('line',{x1:u,y1:3*u,x2:7*u,y2:3*u,class:'diag'},g);svgEl('line',{x1:4*u,y1:u,x2:4*u,y2:5*u,class:'diag'},g);
  label(g,5.5*u,3*u-8,'6 m');label(g,4*u+22,2*u,'4 m');
  const corners=[[[1,1],[4,1],[1,3]],[[4,1],[7,1],[7,3]],[[7,3],[7,5],[4,5]],[[1,3],[4,5],[1,5]]];
  const inner=[[[1,3],[4,1],[4,3]],[[4,1],[7,3],[4,3]],[[7,3],[4,5],[4,3]],[[1,3],[4,5],[4,3]]];
  const marks=inner.map(t=>svgEl('polygon',{points:pts(t,u),class:'twin'},g));
  corners.forEach((t,i)=>{const p=svgEl('polygon',{points:pts(t,u),class:'corner'},g);
   if((ui.draft.seen||[]).includes(i)){seen.add(i);p.classList.add('on');}
   p.addEventListener('click',()=>{seen.add(i);p.classList.add('on');ui.keep({seen:[...seen]});marks.forEach((m,j)=>m.classList.toggle('on',j===i));ui.say(seen.size<4?'바깥 조각 하나 = 안쪽 조각 하나. '+(4-seen.size)+'개 더 확인해요.':'바깥 4조각 = 안쪽 4조각. 마름모는 직사각형의 반이에요.');});});
  ui.stage.append(svg);
  ui.controls.append(make('p','ask','점선 직사각형의 빈 모서리 4곳을 눌러요.'));
  const cornerEls=[...g.querySelectorAll('.corner')],cueNow=()=>cornerEls.forEach((c,i)=>cue(c,!seen.has(i)));cueNow();svg.addEventListener('click',cueNow);
  const rect=g.querySelector('.outline'),rhombus=g.querySelector('.bed');
  answerPad(ui,[{id:'r',label:'직사각형 넓이',unit:'m²'},{id:'m',label:'마름모 넓이',unit:'m²'}],v=>{
   if(seen.size<4){flash(cornerEls.filter((_,i)=>!seen.has(i)));ui.say('빨간 모서리 조각을 마저 확인해요.');return {wrong:'r',clear:false};}
   if(v.r.n!==24){flash(rect);ui.say('직사각형: 가로는 대각선 6 m, 세로는 대각선 4 m.');return {wrong:'r'};}
   if(v.m.n!==12){flash(rhombus);ui.say('빨간 마름모는 직사각형의 반이에요.');return {wrong:'m'};}
   ui.done('마름모의 넓이 = 한 대각선 × 다른 대각선 ÷ 2 = 6 × 4 ÷ 2 = 12 m².',{ok:true});
  });
 }
};
export const STEPS=[B1,B2,B3,B4,B5,B6];
// Bed outlines in metres for the village garden and the reply card (x right, y toward the viewer).
export function beds(work){
 const out=[];
 if(work[0])out.push({id:'rect',pts:[[0,0],[5,0],[5,3],[0,3]],fence:true,color:'#f3c4cf'});
 if(work[1])out.push({id:'pick',pts:[[0,0],[work[1].w,0],[work[1].w,work[1].h],[0,work[1].h]],fence:true,color:'#f0c04a'});
 if(work[2])out.push({id:'para',pts:[[2,0],[8,0],[6,3],[0,3]],color:'#c8b6e2'});
 if(work[3])out.push({id:'tri',pts:[[0,3],[4,3],[1,0]],color:'#f6e6a0'});
 if(work[4])out.push({id:'trap',pts:[[0,3],[4,3],[3,0],[1,0]],color:'#e79ab0'});
 if(work[5])out.push({id:'rhom',pts:[[0,2],[3,0],[6,2],[3,4]],color:'#7fb2e0'});
 return out;
}
