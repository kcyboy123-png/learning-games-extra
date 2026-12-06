// 꽃비의 씨앗 모판 workbench. 3-2 1단원 곱셈: 같은 수씩 묶어 세기 → 16×3을 10과 6으로 나누기 → 올림 있는 세로셈과 배열 → 두 자리 수 × 두 자리 수.
import {make,button,svgEl,svgRoot,answerPad,cue,flash,strip,sweepBoard} from './widgets.mjs';

export const COLORS={pink:['분홍 코스모스','#e79ab0'],yellow:['노랑 금잔화','#f0c04a'],sky:['하늘 수레국화','#7fb2e0']};
const SOIL='#8a6845',WOOD='#c39a68',SEED='#5a3e26';
function tray(svg,x,y,cols,rows,cell,cls=''){
 const frame={x:x-10,y:y-10,width:cols*cell+20,height:rows*cell+20,rx:12};
 if(cls==='seed-swipe')svgEl('rect',{...frame,y:y-5,fill:'#925e37'},svg);
 svgEl('rect',{...frame,fill:WOOD,stroke:'#9b7447','stroke-width':3},svg);
 const cells=[];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const g=svgEl('g',{class:'cell '+cls,transform:`translate(${x+c*cell},${y+r*cell})`},svg);
  if(cls==='seed-swipe')svgEl('rect',{width:cell,height:cell,fill:'transparent'},g);
  svgEl('rect',{width:cell-3,height:cell-3,x:1.5,y:1.5,rx:cell*.18,fill:SOIL},g);
  const seed=svgEl('ellipse',{cx:cell/2,cy:cell/2,rx:cell*.2,ry:cell*.14,fill:SEED,class:'seed'},g);seed.style.display='none';
  cells.push({g,seed,r,c});
 }
 return cells;
}
const count=(cells,rows,cols,on)=>Array.from({length:rows},(_,r)=>cells.filter(k=>k.r===r&&on[r*cols+k.c]).length);

// 1. Plant six seeds in each of three rows by tapping; then say how many in all.
const A1={
 title:'한 줄에 씨앗 6개씩',order:'흙 칸을 쓸거나 톡 눌러 6개씩 3줄을 심어요.',
 valid:d=>Array.isArray(d.cells)&&d.cells.length===27&&[0,1,2].every(r=>d.cells.slice(r*9,r*9+9).filter(Boolean).length===6),
 note:()=>'6개씩 3줄 → 6×3=18. 같은 수씩 묶으면 곱셈으로 셀 수 있어요.',
 run(ui){
  ui.stage.classList.add('opening-board');
  const cols=9,rows=3,cell=56,svg=svgRoot(cols*cell+150,rows*cell+40),was=ui.draft.on,on=Array.isArray(was)&&was.length===27?was.map(v=>v===true):Array(27).fill(false);
  const cells=tray(svg,20,20,cols,rows,cell,'seed-swipe'),labels=[];
  const firstSeed=svgEl('ellipse',{cx:cell/2,cy:cell/2,rx:cell*.24,ry:cell*.16,class:'seed-preview','pointer-events':'none','aria-hidden':'true'},cells[0].g);
  for(let r=0;r<rows;r++)labels.push(svgEl('text',{x:cols*cell+46,y:20+r*cell+cell*.62,class:'row-count'},svg));
  const eq=strip('<b class="ka">한 줄 6개</b> × <b class="kb">3줄</b>');
  ui.stage.append(svg,eq);
  const rowCells=r=>cells.filter(k=>k.r===r).map(k=>k.g);
  // One gold frame per row, shown the moment that row holds exactly six: the row reads as one bundle of 6.
  const bundles=Array.from({length:rows},()=>svgEl('rect',{class:'bundle',rx:14,'pointer-events':'none'},svg));
  cells.forEach(k=>k.g.classList.toggle('spare',k.c>=6));
  function paint(){
   cells.forEach(k=>{const planted=on[k.r*cols+k.c];k.seed.style.display=planted?'':'none';k.g.classList.toggle('planted',planted);});
   const n=count(cells,rows,cols,on);
   n.forEach((v,r)=>{labels[r].textContent=v?v+'개':'';labels[r].classList.toggle('ok',v===6);labels[r].classList.toggle('over',v>6);
    const cs=cells.filter(k=>k.r===r&&on[r*cols+k.c]).map(k=>k.c),a=Math.min(...cs),b=Math.max(...cs),box=bundles[r];
    box.classList.toggle('on',v===6);if(v===6){box.setAttribute('x',20+a*cell-3);box.setAttribute('y',20+r*cell-3);box.setAttribute('width',(b-a+1)*cell+6);box.setAttribute('height',cell+6);}});
   const ready=n.every(v=>v===6);
   eq.hidden=!ready;
   eq.classList.toggle('bundled',ready);
   ui.controls.classList.toggle('planting-seeds',!ready);
   const over=n.findIndex(v=>v>6);
   ui.stage.previousElementSibling.textContent=ready?'씨앗이 모두 몇 개인지 적어요.':over>=0?`${over+1}번째 줄을 눌러 6개만 남겨요.`:'흙칸을 눌러 6개씩 3줄을 심어요.';
   // The cue walks on: always the next empty cell of the first row that is still short of six (any cell may still be used).
   const row=n.findIndex(v=>v<6),next=row<0?null:cells.find(k=>k.r===row&&!on[row*cols+k.c]);
   const empty=n.every(v=>v===0);
   firstSeed.style.display=empty?'':'none';
   ui.controls.classList.toggle('seed-before-touch',empty&&!ui.draft.pad?.all?.value);
   cue(cells.map(c=>c.g),false);
   if(over<0&&next)cue(empty?rowCells(0).slice(0,6):next.g);
   ui.keep({on:[...on]});
  }
  const indexByCell=new Map(cells.map(({g},index)=>[g,index]));
  let plantedAndChecked=false;
  sweepBoard(svg,'.cell',initial=>{
   if(plantedAndChecked)return;
   const planting=!on[indexByCell.get(initial)];
   const apply=hit=>{
    const index=indexByCell.get(hit);
    if(on[index]===planting)return;
    on[index]=planting;
    const row=cells[index].r;
    if(labels[row].classList.contains('fix')&&on.slice(row*cols,(row+1)*cols).filter(Boolean).length===6){
     [labels[row],...rowCells(row)].forEach(el=>el.classList.remove('fix'));
    }
    ui.say('');paint();
   };
   apply(initial);return apply;
  });
  paint();
  const clear=button('모판 비우기',()=>{on.fill(false);paint();});
  const clearTip=make('p','ask','심은 칸을 다시 누르면 씨앗을 빼요.');
  ui.controls.append(clearTip,clear);
  const pad=answerPad(ui,[{id:'all',label:'씨앗은 모두',unit:'개'}],v=>{
   const n=count(cells,rows,cols,on),bad=n.flatMap((v,r)=>v===6?[]:[r]);
   if(bad.length){
    flash(bad.flatMap(r=>[...rowCells(r),labels[r]]));
    ui.say(bad.map(r=>(r+1)+'줄에 '+n[r]+'개').join(', ')+'. 표시된 줄을 6개씩 맞춰요.');
    return;
   }
   if(v.all.n!==18){flash(eq);ui.say('6개씩 3줄이에요. 6, 12, … 줄마다 6씩 더해 봐요.');return {wrong:'all'};}
   plantedAndChecked=true;
   clear.hidden=true;
   clearTip.hidden=true;
   pad.el.hidden=true;
   pad.lock();
   ui.done('6개씩 3줄, 6×3=18. 첫 모판을 다 심었어요.',{cells:[...on]});
  });
 }
};

// 2. A long row of 16: drag the stick to split each row into 10 and 6, count both parts, then add.
const A2={
 title:'긴 줄은 10과 남은 수로 나눠요',order:'꽃비가 한 줄에 16개씩 3줄을 심었어요. 막대로 10개와 남은 씨앗을 나누어 세어요.',
 valid:d=>d.split===10,
 note:()=>'16×3 = 10×3 + 6×3 = 30 + 18 = 48.',
 run(ui){
  const cols=16,rows=3,cell=36,ox=24,oy=46,svg=svgRoot(cols*cell+48,rows*cell+100),cells=tray(svg,ox,oy,cols,rows,cell);
  cells.forEach(k=>k.seed.style.display='');
  const left=svgEl('text',{y:26,class:'part-label a'},svg),right=svgEl('text',{y:26,class:'part-label b'},svg);
  const stick=svgEl('g',{class:'stick'},svg);svgEl('rect',{x:-5,y:oy-18,width:10,height:rows*cell+36,rx:5,fill:'#e2b04a',stroke:'#9b7447','stroke-width':2},stick);svgEl('circle',{cx:0,cy:oy+rows*cell+26,r:13,fill:'#ffe5a0',stroke:'#795021','stroke-width':2},stick);
  svgEl('path',{d:`M-8 ${oy+rows*cell+26} h16 m-16 0 l4 -4 m-4 4 l4 4 m12 -4 l-4 -4 m4 4 l-4 4`,fill:'none',stroke:'#684220','stroke-width':2,'stroke-linecap':'round','pointer-events':'none'},stick);
  const sum=svgEl('text',{x:ox,y:oy+rows*cell+48,class:'sum-line'},svg);
  let k=Number.isInteger(ui.draft.k)&&ui.draft.k>=1&&ui.draft.k<=15?ui.draft.k:4;const eq=strip('');ui.stage.append(svg,eq);
  if(k!==10)cue(stick);
  const part=left=>cells.filter(c=>(c.c<k)===left).map(c=>c.g);
  function paint(){
   stick.setAttribute('transform',`translate(${ox+k*cell-1.5},0)`);
   cells.forEach(c=>c.g.classList.toggle('left',c.c<k));
   left.setAttribute('x',ox+k*cell/2);left.textContent=k+'개씩 3줄';
   right.setAttribute('x',ox+k*cell+(cols-k)*cell/2);right.textContent=(cols-k)+'개씩 3줄';
   sum.textContent=k===10?'10개 묶음과 6개로 나눴어요.':'';
   eq.innerHTML=`16 × 3 = <b class="ka">${k} × 3</b> + <b class="kb">${16-k} × 3</b><small>진한 칸은 왼쪽 ${k}개씩 3줄, 밝은 칸은 오른쪽 ${16-k}개씩 3줄이에요.</small>`;
   ui.keep({k});
  }
  let drag=false;const toK=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*svg.viewBox.baseVal.width/r.width;return Math.max(1,Math.min(cols-1,Math.round((x-ox)/cell)));};
  svg.addEventListener('pointerdown',e=>{drag=true;svg.setPointerCapture(e.pointerId);k=toK(e);cue(stick,false);ui.say('');paint();});
  svg.addEventListener('pointermove',e=>{if(drag){k=toK(e);paint();}});
  svg.addEventListener('pointerup',()=>{drag=false;});
  ui.controls.append(make('p','ask','막대를 끌거나 눌러서 옮겨요.'),button('◀ 한 칸',()=>{k=Math.max(1,k-1);paint();}),button('한 칸 ▶',()=>{k=Math.min(cols-1,k+1);paint();}));
  paint();
  answerPad(ui,[{id:'a',label:'10개씩 3줄',unit:'개'},{id:'b',label:'6개씩 3줄',unit:'개'},{id:'t',label:'모두',unit:'개'}],v=>{
   if(k!==10){flash(stick);cue(stick);ui.say('막대를 옮겨 왼쪽에 한 줄 10개가 되게 나눠요.');return {wrong:'a',clear:false};}
   if(v.a.n!==30){flash(part(true));ui.say('빨간 칸: 10개씩 3줄은 10×3이에요.');return {wrong:'a'};}
   if(v.b.n!==18){flash(part(false));ui.say('빨간 칸: 남은 6개씩 3줄은 6×3이에요.');return {wrong:'b'};}
   if(v.t.n!==48){flash(eq);ui.say('두 부분을 더해요. 30+18은?');return {wrong:'t'};}
   ui.done('16×3 = 30 + 18 = 48. 나누어 세면 쉬워요.',{split:10});
  });
 }
};

// 3. The written column method beside the same tray: the ones place lights the 6-part, the tens place lights the 10-part.
const A3={
 title:'세로셈으로 써요',order:'16×3을 세로셈으로 써요. 지금 계산하는 자리의 씨앗이 모판에서 빛나요.',
 valid:d=>d.ok===true,
 note:()=>'일의 자리 6×3=18 → 8을 쓰고 1을 올림. 십의 자리 1×3=3, 올림 1을 더해 4. 답 48.',
 run(ui){
  const wrap=make('div','column-work'),calc=make('div','vertical'),cols=16,rows=3,cell=22,svg=svgRoot(cols*cell+20,rows*cell+20,'board mini'),cells=tray(svg,10,10,cols,rows,cell);
  cells.forEach(k=>k.seed.style.display='');
  calc.innerHTML='<span></span><span class="carry" data-k="carry"></span><span></span>'
   +'<span></span><b>1</b><b>6</b><span>×</span><span></span><b>3</b>'
   +'<i class="rule"></i><span></span><b class="out" data-k="tens"></b><b class="out" data-k="ones"></b>';
  const eq=strip('');wrap.append(calc,svg);ui.stage.append(wrap,eq);
  const partOf=ones=>cells.filter(c=>ones?c.c>=10:c.c<10).map(c=>c.g);
  const slot=k=>calc.querySelector(`[data-k=${k}]`);
  answerPad(ui,[{id:'ones',label:'일의 자리에 쓸 수'},{id:'carry',label:'십의 자리로 올림'},{id:'tens',label:'십의 자리에 쓸 수'}],v=>{
   if(v.ones.n===18){flash(slot('ones'),slot('carry'));ui.say('18 중 8만 일의 자리에 쓰고, 10은 십의 자리로 올려요.');return {wrong:'ones'};}
   if(v.ones.n!==8){flash(slot('ones'),partOf(true));ui.say('일의 자리: 빨간 6개씩 3줄, 6×3을 먼저 해요.');return {wrong:'ones'};}
   if(v.carry.n!==1){flash(slot('carry'));ui.say('6×3=18에서 십의 자리로 올라가는 수는?');return {wrong:'carry'};}
   if(v.tens.n===3){flash(slot('tens'),slot('carry'));ui.say('1×3=3에 올림한 1을 더해요.');return {wrong:'tens'};}
   if(v.tens.n!==4){flash(slot('tens'),partOf(false));ui.say('십의 자리: 빨간 10개씩 3줄은 1×3(십)이에요. 올림을 더해요.');return {wrong:'tens'};}
   cells.forEach(c=>c.g.classList.add('left','right'));
   ui.done('16×3=48. 일의 자리 18에서 1을 올렸어요.',{ok:true});
  },'확인',{onPaint(focus,val){
   slot('ones').textContent=val.ones;slot('carry').textContent=val.carry;slot('tens').textContent=val.tens;
   const onesPart=focus!=='tens';cells.forEach(c=>{c.g.classList.toggle('lit',onesPart?c.c>=10:c.c<10);});
   calc.dataset.focus=focus;
   eq.innerHTML=onesPart?'지금은 <b class="kb">일의 자리</b>: 빛나는 6개씩 3줄 = 6 × 3':'지금은 <b class="ka">십의 자리</b>: 빛나는 10개씩 3줄 = 1(십) × 3, 올림을 더해요';
  }});
 }
};

// 4. A big bed of 23 by 14: split into four parts, add the parts, then choose the flower for it.
const A4={
 title:'큰 꽃밭 주문을 계산해요',order:'주문: 한 줄에 23개씩 14줄 큰 꽃밭. 네 부분으로 나누어 곱하고 더해요.',
 valid:d=>Object.hasOwn(COLORS,d.color),
 note:d=>'23×14 = 200+30+80+12 = 322. '+COLORS[d.color][0]+'를 심었어요.',
 run(ui){
  const u=15,ox=46,oy=34,svg=svgRoot(23*u+ox+16,14*u+oy+16),g=svgEl('g',{},svg);
  for(let r=0;r<14;r++)for(let c=0;c<23;c++)svgEl('rect',{x:ox+c*u+1,y:oy+r*u+1,width:u-2,height:u-2,rx:3,fill:SOIL,class:'mini-cell'},g);
  const parts=[['p1',0,0,20,10],['p2',20,0,3,10],['p3',0,10,20,4],['p4',20,10,3,4]].map(([id,c,r,w,h])=>{
   const rect=svgEl('rect',{x:ox+c*u,y:oy+r*u,width:w*u,height:h*u,class:'part',fill:'none'},svg);return [id,rect];});
  svgEl('line',{x1:ox+20*u,x2:ox+20*u,y1:oy-8,y2:oy+14*u+8,class:'cut'},svg);svgEl('line',{y1:oy+10*u,y2:oy+10*u,x1:ox-8,x2:ox+23*u+8,class:'cut'},svg);
  for(const [t,x,y] of [['20',ox+10*u,oy-12],['3',ox+21.5*u,oy-12],['10',ox-22,oy+5*u+5],['4',ox-22,oy+12*u+5]])svgEl('text',{x,y,class:'edge'},svg).textContent=t;
  for(const [t,c,r,w,h] of [['20×10',0,0,20,10],['3×10',20,0,3,10],['20×4',0,10,20,4],['3×4',20,10,3,4]])svgEl('text',{x:ox+(c+w/2)*u,y:oy+(r+h/2)*u+5,class:'part-name'},svg).textContent=t;
  const eq=strip('23 × 14 = <b class="ka">20×10</b> + <b class="ka">3×10</b> + <b class="kb">20×4</b> + <b class="kb">3×4</b><small>23을 20과 3, 14를 10과 4로 나눈 네 부분이에요.</small>');
  ui.stage.append(svg,eq);
  const fields=[{id:'p1',label:'20×10'},{id:'p2',label:'3×10'},{id:'p3',label:'20×4'},{id:'p4',label:'3×4'},{id:'t',label:'모두',unit:'개'}];
  const want={p1:200,p2:30,p3:80,p4:12,t:322};
  const pad=answerPad(ui,fields,v=>{
   for(const f of fields.slice(0,4))if(v[f.id].n!==want[f.id]){flash(parts.find(([id])=>id===f.id)[1]);ui.say('빨간 부분 '+f.label+' 칸을 다시 계산해요. '+(f.id==='p1'||f.id==='p3'?'몇십을 곱할 때는 0을 붙여요.':''));return {wrong:f.id};}
   if(v.t.n!==322){flash(parts.map(([,r])=>r));ui.say('네 부분을 모두 더해요. 200+30+80+12는?');return {wrong:'t'};}
   solved();
  },'확인',{onPaint(focus){parts.forEach(([id,rect])=>rect.classList.toggle('lit',id===focus));}});
  function solved(){
   pad.lock();ui.keep({solved:true});ui.controls.querySelector('.answers').hidden=true;ui.say('맞아요! 23×14=322. 위 10줄은 230, 아래 4줄은 92예요. 이제 심을 꽃을 골라요.');
   const row=make('div','flower-pick');
   for(const [id,[name,color]] of Object.entries(COLORS)){const b=button(name,()=>ui.done('23×14=322. '+name+' 322송이를 심어요.',{color:id}));b.style.setProperty('--flower',color);row.append(b);}
   ui.controls.append(row);row.scrollIntoView({block:'nearest'});
  }
  if(ui.draft.solved===true)solved();
 }
};
export const STEPS=[A1,A2,A3,A4];
