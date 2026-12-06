// 단단의 모종 선반 workbench. 5-1 2단원 약수와 배수:
// 1. 같은 수씩 모종을 배열해 12의 약수 찾기
// 2. 같은 간격(4개씩)으로 모종 상자를 더해 4의 배수 찾기
// 3. 12와 18의 공약수(1·2·3·6 모두 인정)와 최대공약수(6) 구분해 선반 확정
// 4. 두 관찰 주기(2일·3일)에 공통인 날(공배수)과 처음 겹치는 날(최소공배수) 비교
import {make,button,svgEl,svgRoot,answerPad,cue,flash,strip} from './widgets.mjs';

const DIV12=[1,2,3,4,6,12];
const COMMON_12_18=[1,2,3,6];
const COMMON_DAYS=[6,12,18];

// Draws a single seedling pot centered at (cx, cy) with scale r.
export function drawPot(parent,cx,cy,r,kind='tomato'){
 const g=svgEl('g',{transform:`translate(${cx.toFixed(1)},${cy.toFixed(1)})`},parent);
 svgEl('polygon',{points:`${-r*.68},${-r*.05} ${r*.68},${-r*.05} ${r*.5},${r*.78} ${-r*.5},${r*.78}`,fill:'#c4744e',stroke:'#8c4b2d','stroke-width':1.2},g);
 svgEl('rect',{x:-r*.76,y:-r*.22,width:r*1.52,height:r*.24,rx:r*.08,fill:'#d88963',stroke:'#8c4b2d','stroke-width':1},g);
 svgEl('ellipse',{cx:0,cy:-r*.22,rx:r*.58,ry:r*.12,fill:'#65452b'},g);
 svgEl('ellipse',{cx:-r*.28,cy:-r*.52,rx:r*.32,ry:r*.18,transform:`rotate(-28 ${-r*.28} ${-r*.52})`,fill:'#66a54a'},g);
 svgEl('ellipse',{cx:r*.28,cy:-r*.52,rx:r*.32,ry:r*.18,transform:`rotate(28 ${r*.28} ${-r*.52})`,fill:'#7dbb5c'},g);
 svgEl('line',{x1:0,y1:-r*.2,x2:0,y2:-r*.72,stroke:'#4e8838','stroke-width':Math.max(1.4,r*.14),'stroke-linecap':'round'},g);
 if(kind==='tomato')svgEl('circle',{cx:0,cy:-r*.8,r:r*.25,fill:'#e35642',stroke:'#9f2f20','stroke-width':1},g);
 else if(kind==='marigold')svgEl('circle',{cx:0,cy:-r*.82,r:r*.28,fill:'#f3b833',stroke:'#b57c12','stroke-width':1},g);
 else svgEl('ellipse',{cx:0,cy:-r*.8,rx:r*.22,ry:r*.28,fill:'#4ea57d'},g);
 return g;
}

// Creates a persistent, smoothly-gliding seedling shelf tier:
// - When rowSize is null, clearly separates the empty sunlit shelf rails ("놓을 곳") above from the waiting seedling crate ("대상") below!
// - When rowSize is chosen, all pots smoothly glide side-by-side onto numbered row coasters, and any leftover pots glide into the
//   remainder basket alongside dotted missing-spot circles so why they don't form a full row is visually unmistakable!
function createGlidingTier(svg,{x,y,w,h,total,kind,title,compact=false,placeFirst}){
 const arrangedW=w-138,remX=x+arrangedW+10,remW=128;
 const firstX=x+66,firstY=y+49;
 const bgLayer=svgEl('g',{},svg),potLayer=svgEl('g',{},svg);
 const pots=Array.from({length:total},()=>{
  const g=svgEl('g',{class:'pot-mover'},potLayer);
  if(placeFirst)svgEl('image',{href:'assets/shelf-story-tomato.webp',x:-9,y:-12,width:18,height:21},g);
  else drawPot(g,0,0,10,kind);
  return g;
 });
 function movePot(i,px,py,r){
  const sc=(r/10).toFixed(3);
  pots[i].style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${sc})`;
 }

 return {
  update(rowSize,firstPlaced=false){
   bgLayer.replaceChildren();
   svg.querySelector('.shelf-pot-ghost')?.remove();
   const rackW=rowSize?arrangedW:w;

   if(!rowSize){
    const crateH=compact?42:56,shelfH=h-crateH-6,crateY=y+shelfH+6;
    // Empty sunlit shelf ("놓을 곳")
    svgEl('rect',{x,y,width:rackW,height:shelfH,rx:12,fill:'#f5e5c2',stroke:'#b08854','stroke-width':2.4},bgLayer);
    svgEl('polygon',{points:`${x+34},${y+2} ${x+128},${y+2} ${x+88},${y+shelfH-2} ${x+8},${y+shelfH-2}`,fill:'#fff8dc',opacity:'.55'},bgLayer);
    svgEl('polygon',{points:`${x+180},${y+2} ${x+276},${y+2} ${x+236},${y+shelfH-2} ${x+150},${y+shelfH-2}`,fill:'#fff8dc',opacity:'.45'},bgLayer);
    svgEl('text',{x:x+12,y:y+18,class:'shelf-title'},bgLayer).textContent=title;
    svgEl('text',{x:x+rackW-12,y:y+18,class:'shelf-sub','text-anchor':'end'},bgLayer).textContent=firstPlaced?'첫 화분을 놓았어요':'빈 선반 · 놓을 곳';
    if(placeFirst)svgEl('image',{href:'assets/shelf-story-rack.webp',x:x+27,y:y+29,width:rackW-54,height:shelfH-29,preserveAspectRatio:'none'},bgLayer);
    const guideRows=placeFirst?0:2,padX=28;
    for(let rr=0;rr<guideRows;rr++){
     const ry=y+28+(rr+.55)*((shelfH-30)/guideRows);
     svgEl('line',{x1:x+16,x2:x+rackW-16,y1:ry+6,y2:ry+6,stroke:'#c7a472','stroke-width':2,'stroke-dasharray':'7 5'},bgLayer);
     for(let cc=0;cc<5;cc++){
      svgEl('ellipse',{cx:x+padX+(cc+.5)*((rackW-padX*2)/5),cy:ry+5,rx:11,ry:4.2,class:'slot-guide'},bgLayer);
     }
    }

    // Waiting seedling carrier crate ("대상") — staggered 7+5 or 10+8 so it does NOT hint at 6×2!
    svgEl('rect',{x,y:crateY,width:rackW,height:crateH,rx:10,fill:'#e4c798',stroke:'#9c7343','stroke-width':2},bgLayer);
    svgEl('text',{x:x+12,y:crateY+16,class:'waiting-label'},bgLayer).textContent=`모종 상자 (${total-Number(firstPlaced)}개 대기)`;
    const split=total===12?7:10,padC=126,usableW=rackW-padC-14;
    for(let i=0;i<total;i++){
     const row=i<split?0:1,idx=row===0?i:i-split,cnt=row===0?split:total-split;
     const px=x+padC+(idx+.5)*(usableW/cnt);
     const py=crateY+(compact?16:20)+row*(compact?18:23);
     if(firstPlaced&&i===0){
      svgEl('ellipse',{cx:firstX,cy:firstY+2,rx:16,ry:5,class:'shelf-contact','pointer-events':'none'},bgLayer);
      movePot(i,firstX,firstY-11,16);
     }else movePot(i,px,py,placeFirst&&i===0?15:compact?8.2:9.6);
    }

    if(placeFirst&&!firstPlaced){
     const target=svgEl('g',{class:'shelf-first-slot',role:'button',tabindex:0,'aria-label':'첫 화분 놓기'},bgLayer);
     svgEl('rect',{x:firstX-27,y:firstY-24,width:54,height:52,fill:'transparent'},target);
     svgEl('rect',{x:firstX-25,y:firstY-27,width:50,height:42,rx:9,class:'first-slot-outline'},target);
     svgEl('ellipse',{cx:firstX,cy:firstY,rx:15,ry:6,class:'first-slot-ring'},target);
     svgEl('image',{href:'assets/shelf-story-tomato.webp',x:firstX-13,y:firstY-30,width:26,height:30,
      class:'shelf-slot-silhouette','pointer-events':'none'},target);
     const sourceX=x+padC+.5*(usableW/split),sourceY=crateY+20;
     const source=svgEl('g',{class:'shelf-pot-source'},bgLayer);
     svgEl('path',{d:`M${sourceX-12} ${sourceY-10} Q${firstX+36} ${firstY+41} ${firstX+15} ${firstY+9} m-1 10 l1 -10 l9 4`,class:'shelf-pot-trail'},source);
     svgEl('rect',{x:sourceX-22,y:sourceY-22,width:44,height:44,rx:8,class:'first-slot-outline'},source);
     const ghost=svgEl('image',{href:'assets/shelf-story-tomato.webp',width:31,height:34,visibility:'hidden','pointer-events':'none'},svg);
     let drag=null;
     source.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      drag=event.pointerId;
      source.setPointerCapture(drag);
      moveGhost(event);
     });
     function moveGhost(event){
      if(drag!==event.pointerId)return;
      const at=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      ghost.setAttribute('x',at.x-15);
      ghost.setAttribute('y',at.y-17);
      ghost.setAttribute('visibility','visible');
     }
     source.addEventListener('pointermove',moveGhost);
     source.addEventListener('pointerup',event=>{
      if(drag!==event.pointerId)return;
      drag=null;
      ghost.setAttribute('visibility','hidden');
      const bounds=target.getBoundingClientRect();
      if(event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom)placeFirst();
     });
     source.addEventListener('lostpointercapture',()=>{
      drag=null;
      ghost.setAttribute('visibility','hidden');
     });
     ghost.classList.add('shelf-pot-ghost');
     target.addEventListener('click',placeFirst);
     target.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();placeFirst(event);}
     });
    }
    return;
   }

   const remBox=svgEl('g',{},bgLayer);
   svgEl('rect',{x,y,width:rackW,height:h,rx:12,fill:'#edd7b1',stroke:'#a98252','stroke-width':2.5},bgLayer);
   svgEl('polygon',{points:`${x+36},${y+2} ${x+146},${y+2} ${x+96},${y+h-2} ${x+10},${y+h-2}`,fill:'#fff7d8',opacity:'.38'},bgLayer);
   const remRect=svgEl('rect',{x:remX,y,width:remW,height:h,rx:12,fill:'#f2f7ea',stroke:'#7aa374','stroke-width':2},remBox);
   svgEl('text',{x:x+12,y:y+19,class:'shelf-title'},bgLayer).textContent=title;
   const sub=svgEl('text',{x:x+rackW-12,y:y+19,class:'shelf-sub','text-anchor':'end'},bgLayer);
   svgEl('text',{x:remX+remW/2,y:y+18,class:'rem-title'},remBox).textContent='남는 모종 칸';
   const remNote=svgEl('text',{x:remX+remW/2,y:y+h-10,class:'rem-note'},remBox);

   const fullRows=Math.floor(total/rowSize),rem=total%rowSize;
   sub.textContent=rem===0?`줄당 ${rowSize}개 × ${fullRows}줄 ✓`:`줄당 ${rowSize}개 × ${fullRows}줄`;
   sub.classList.toggle('bad',rem>0);

   const topY=y+26,usableH=h-32,padX=20,usableW=rackW-padX*2;
   let placed=0;
   if(fullRows>0){
    const rowStep=usableH/fullRows,colStep=usableW/rowSize;
    const r=Math.max(5.2,Math.min(compact?11.8:13.6,colStep*.36,rowStep*.36));
    for(let rr=0;rr<fullRows;rr++){
     const cy=topY+(rr+.58)*rowStep;
     svgEl('line',{x1:x+12,x2:x+rackW-12,y1:cy+r*.82,y2:cy+r*.82,stroke:'#b68d5c','stroke-width':Math.max(1.8,Math.min(3.2,rowStep*.12)),'stroke-linecap':'round'},bgLayer);
     for(let cc=0;cc<rowSize;cc++){
      const cx=x+padX+(cc+.5)*colStep;
      svgEl('ellipse',{cx,cy:cy+r*.78,rx:Math.max(4.5,r*.78),ry:Math.max(2.2,r*.24),class:'slot-coaster'},bgLayer);
      movePot(placed++,cx,cy,r);
     }
    }
   }

   if(rem===0){
    svgEl('circle',{cx:remX+remW/2,cy:y+h/2,r:compact?15:18,fill:'#dfeed7',stroke:'#5c9465','stroke-width':2},remBox);
    svgEl('text',{x:remX+remW/2,y:y+h/2+6,class:'shelf-sub','text-anchor':'middle'},remBox).textContent='✓';
    remNote.textContent='0개 · 딱 맞아요';
   }else{
    remRect.setAttribute('fill','#fdece6');
    remRect.setAttribute('stroke','#cf5a46');
    remRect.setAttribute('stroke-width','2.5');
    const need=rowSize-rem;
    // Show both the `rem` leftover pots AND up to 6 dotted empty circles for the missing spots in an incomplete row!
    const showSlots=rowSize<=7?rowSize:rem;
    const cols=Math.min(showSlots,4),rows=Math.ceil(showSlots/4),rAreaH=h-52;
    const stepX=(remW-16)/cols,stepY=rAreaH/Math.max(1,rows);
    const r=Math.max(6.2,Math.min(compact?10.5:12.0,stepX*.35,stepY*.36));
    for(let s=0;s<showSlots;s++){
     const rr=Math.floor(s/4),cc=s%4;
     const sx=remX+8+(cc+.5)*stepX,sy=y+28+(rr+.56)*stepY;
     if(s<rem){
      svgEl('ellipse',{cx:sx,cy:sy+r*.78,rx:r*.85,ry:r*.28,fill:'#f9cfc4',stroke:'#cf5a46','stroke-width':1.5},remBox);
      movePot(placed++,sx,sy,r);
     }else{
      svgEl('circle',{cx:sx,cy:sy,r:r*.62,class:'rem-slot-missing'},remBox);
     }
    }
    svgEl('text',{x:remX+remW/2,y:y+h-25,class:'jump-plus'},remBox).textContent=`(${need}개 모자람)`;
    remNote.textContent=`${rem}개 남음`;
    remNote.classList.add('bad');
   }
   return {remBox,remRect,rem};
  }
 };
}

// 1. 12의 약수 찾기: 같은 수씩 모종을 배열해 남김없이 나누어떨어지는 줄 크기를 모두 찾는다.
// 풀이 답을 미리 색이나 깜빡임으로 강조하지 않고, 선택한 줄 크기로 화분이 나란히 이동하며 남는 모종 유무를 스스로 관찰한다.
const S1={
 title:'모종 12개를 줄 세워요',order:'화분을 끌어 빈 선반에 놓아요.',
 valid:d=>Array.isArray(d?.divisors)&&d.divisors.length===6&&DIV12.every((v,i)=>d.divisors[i]===v),
 note:()=>'12 ÷ 1, 2, 3, 4, 6, 12는 남는 모종이 없어요. 12의 약수는 1, 2, 3, 4, 6, 12예요.',
 run(ui){
  ui.stage.classList.add('opening-board');
  const svg=svgRoot(590,192),eq=strip('');
  svg.classList.add('first-pot-board');
  ui.stage.append(svg,eq);
  let size=Number.isInteger(ui.draft.size)&&ui.draft.size>=1&&ui.draft.size<=12?ui.draft.size:null;
  let firstPlaced=ui.draft.firstPlaced===true;
  const picked=new Set((Array.isArray(ui.draft.picked)?ui.draft.picked:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=12));
  let currentRem=null;
  const btnMap=new Map(),grid=make('div','pick-grid');
  const tier=createGlidingTier(svg,{x:12,y:8,w:566,h:176,total:12,kind:'tomato',title:'햇살 모종 선반 · 방울토마토 12개',
   placeFirst(event){
    firstPlaced=true;paint();
    if(event?.type==='keydown')grid.firstElementChild.focus({preventScroll:true});
   }
  });

  for(let k=1;k<=12;k++){
   const b=button(k+'개',()=>{
    size=k;
    picked.has(k)?picked.delete(k):picked.add(k);
    paint();
    if(picked.has(k)){
     const rem=12%k;
     ui.say(rem===0?`한 줄에 ${k}개씩 ${12/k}줄로 나란히 놓였어요.`:`한 줄에 ${k}개씩 놓으면 ${rem}개가 남아요. 다시 누르면 선택을 빼요.`);
    }else ui.say('');
   });
   btnMap.set(k,b);grid.append(b);
  }

  function paint(){
   currentRem=tier.update(size,firstPlaced);
   ui.controls.classList.toggle('shelf-before-touch',!size&&!firstPlaced);
   ui.stage.previousElementSibling.textContent=size||firstPlaced?'모종 12개를 한 줄에 몇 개씩 놓을까요?':'화분을 끌어 빈 선반에 놓아요.';
   if(!size){
    eq.textContent=firstPlaced?'선반 1개 · 상자 11개':'';
   }else if(12%size===0){
    eq.innerHTML=`<b class="ka">12개</b> ÷ <b class="kb">줄당 ${size}개</b> = <b>${12/size}줄</b> · 남는 모종 0개`;
   }else{
    eq.innerHTML=`<b class="ka">12개</b> ÷ <b class="kb">줄당 ${size}개</b> = ${Math.floor(12/size)}줄 … <b class="rem">남는 모종 ${12%size}개</b>`;
   }
   for(const [k,b] of btnMap)b.setAttribute('aria-pressed',String(picked.has(k)));
   ui.keep({size,picked:[...picked].sort((a,b)=>a-b),...(firstPlaced?{firstPlaced:true}:{})});
  }

  const checkBtn=button('약수 확인',()=>{
   const bad=[...picked].sort((a,b)=>a-b).find(k=>12%k!==0);
   if(bad!==undefined){
    size=bad;paint();
    flash(currentRem.remRect,btnMap.get(bad));
    ui.say(`${bad}개씩 놓으면 모종 ${12%bad}개가 남아요. 빨간 ${bad}개 버튼을 다시 눌러 빼요.`);
    return;
   }
   const miss=DIV12.filter(k=>!picked.has(k));
   if(miss.length){
    ui.say(`지금 ${picked.size}개 골랐어요. 남는 모종이 없는 줄 크기가 ${miss.length}개 더 있어요! 다른 숫자도 놓아 봐요.`);
    return;
   }
   size=6;paint();
   grid.querySelectorAll('button').forEach(b=>b.disabled=true);checkBtn.disabled=true;
   ui.done('1, 2, 3, 4, 6, 12! 남김없이 나누어떨어지게 하는 수가 12의 약수예요.',{divisors:[...DIV12],size:6});
  });
  checkBtn.className='confirm-btn primary';

  paint();
  ui.controls.append(make('p','ask','남는 모종이 없는 줄 크기 6개를 모두 골라요.'),grid,checkBtn);
 }
};

// 2. 4의 배수 찾기: 한 상자에 4개씩 들어 있는 허브 모종 상자를 같은 간격으로 더하며 배수를 채운다.
const S2={
 title:'같은 간격으로 더해 배수를 찾아요',
 order:'한 상자에 허브 모종이 4개씩 들어 있어요. 상자를 5개까지 차례로 올려놓고 4의 배수를 채워요.',
 valid:d=>d?.boxes===5&&Array.isArray(d.multiples)&&d.multiples.join(',')==='4,8,12,16,20',
 note:()=>'4를 1배, 2배, 3배, 4배, 5배 한 수 4, 8, 12, 16, 20은 4의 배수예요.',
 run(ui){
  const svg=svgRoot(590,196),eq=strip('');
  ui.stage.append(svg,eq);
  let boxes=Number.isInteger(ui.draft.boxes)&&ui.draft.boxes>=1&&ui.draft.boxes<=5?ui.draft.boxes:2;
  let slotRects=[];
  const addBtn=button('+ 상자 더 놓기 (4개)',()=>{if(boxes<5){boxes++;ui.say('');paint();}});
  const subBtn=button('− 상자 빼기',()=>{if(boxes>1){boxes--;ui.say('');paint();}});
  const tools=make('div','tool-row');tools.append(addBtn,subBtn);

  function paint(){
   svg.replaceChildren();slotRects=[];
   svgEl('rect',{x:16,y:108,width:558,height:10,rx:5,fill:'#b68b59'},svg);
   for(let i=0;i<5;i++){
    const sx=26+i*109,on=i<boxes,next=i===boxes;
    const g=svgEl('g',{class:'hit',role:'button','aria-label':`상자 ${i+1}개`},svg);
    const rect=svgEl('rect',{x:sx,y:24,width:96,height:82,rx:10,fill:on?'#e8d0a5':next?'#edf2d7':'#f8f1df',stroke:on?'#9c7343':next?'#567047':'#cbb98f','stroke-width':next?3:2,'stroke-dasharray':on?'none':'6 4'},g);
    svgEl('text',{x:sx+48,y:18,class:'jump-plus'},g).textContent=`4의 ${i+1}배`;
    if(on){
     for(let r=0;r<2;r++)for(let c=0;c<2;c++)drawPot(g,sx+28+c*40,52+r*32,9.5,'herb');
    }else if(next){
     const preview=svgEl('g',{opacity:.5,'pointer-events':'none','aria-hidden':'true'},g);
     for(let r=0;r<2;r++)for(let c=0;c<2;c++)drawPot(preview,sx+28+c*40,52+r*32,9.5,'herb');
     svgEl('text',{x:sx+48,y:72,class:'rem-title'},g).textContent='+';
    }else{
     svgEl('text',{x:sx+48,y:70,class:'rem-title'},g).textContent='+4개 놓기';
    }
    g.addEventListener('click',()=>{boxes=i+1;ui.say('');paint();});
    slotRects.push(rect);
   }
   // Jump number line: 0 -> 4 -> 8 -> 12 -> 16 -> 20
   const yLine=154,x0=32,step=105;
   svgEl('line',{x1:x0,x2:x0+step*5,y1:yLine,y2:yLine,stroke:'#8e7a56','stroke-width':3},svg);
   for(let i=0;i<=5;i++){
    const x=x0+i*step,reached=i<=boxes;
    if(i>0){
     svgEl('path',{d:`M${x-step+8} ${yLine-8} Q${x-step/2} ${yLine-32} ${x-8} ${yLine-8}`,fill:'none',stroke:reached?'#4f8756':'#c8bca0','stroke-width':2.2,'stroke-dasharray':reached?'none':'4 4'},svg);
     svgEl('text',{x:x-step/2,y:yLine-24,class:'jump-plus'},svg).textContent='+4';
    }
    svgEl('circle',{cx:x,cy:yLine,r:6,fill:reached?'#477a52':'#cbbda0'},svg);
    const label=i===0?'0':i<=2?String(i*4):'?';
    svgEl('text',{x,y:yLine+24,class:'jump-num'},svg).textContent=label;
   }
   eq.innerHTML=`상자 <b>${boxes}개</b>에는 허브 모종이 4씩 ${boxes}번 → <b class="kb">4 × ${boxes} = ${boxes*4}개</b>`;
   addBtn.disabled=boxes>=5;subBtn.disabled=boxes<=1;
   cue(addBtn,boxes<5);
   ui.keep({boxes});
  }

  paint();
  ui.controls.append(make('p','ask','상자를 5개까지 올려놓고, 4의 3배·4배·5배 모종 수를 적어요.'),tools);
  const fields=[
   {id:'m3',label:'4의 3배',unit:'개'},
   {id:'m4',label:'4의 4배',unit:'개'},
   {id:'m5',label:'4의 5배',unit:'개'}
  ];
  const want={m3:12,m4:16,m5:20};
  const pad=answerPad(ui,fields,v=>{
   if(boxes<5){
    flash(slotRects.slice(boxes));cue(addBtn);
    ui.say('먼저 상자를 5개까지 모두 올려놓아 4개씩 늘어나는 모습을 확인해요.');
    return {wrong:'m3',clear:false};
   }
   for(const [idx,f] of fields.entries()){
    if(v[f.id].n!==want[f.id]){
     flash(slotRects[idx+2]);
     ui.say(`빨간 상자까지 세어 봐요. 4개씩 ${idx+3}상자는 4 × ${idx+3}이에요.`);
     return {wrong:f.id};
    }
   }
   pad.lock();addBtn.disabled=subBtn.disabled=true;
   ui.done('4, 8, 12, 16, 20! 같은 수 4를 1배, 2배, 3배… 한 수가 4의 배수예요.',{boxes:5,multiples:[4,8,12,16,20]});
  });
 }
};

// 3. 12와 18의 공약수와 최대공약수:
// - 첫 질문: “두 모종을 같은 줄 크기로 놓아요.” 1·2·3·6개를 각각 모두 가능한 공약수로 인정!
//   4개씩 놓았을 때는 18개 쪽의 남는 2개를 분명히 보여 준다.
// - 다음 질문에서만 가능한 줄 크기(1·2·3·6) 중 가장 큰 6개(최대공약수)를 골라 선반 확정!
const S3={
 title:'두 모종을 같은 줄 크기로 놓아요',
 order:'방울토마토 12개와 금잔화 18개를 한 줄에 같은 수씩 놓아요.',
 valid:d=>COMMON_12_18.includes(d?.common)&&d?.gcd===6&&d?.rows12===2&&d?.rows18===3,
 note:d=>`12와 18의 공약수는 1, 2, 3, 6(처음 찾은 줄 크기: ${d.common}개). 가장 큰 최대공약수 6개씩 놓아 12개는 2줄, 18개는 3줄이 되었어요.`,
 run(ui){
  const OFFER=[1,2,3,4,5,6,9,12];
  const svg=svgRoot(590,238),eq=strip('');
  ui.stage.append(svg,eq);
  const glider12=createGlidingTier(svg,{x:12,y:8,w:566,h:104,total:12,kind:'tomato',title:'위 선반 · 방울토마토 12개',compact:true});
  const glider18=createGlidingTier(svg,{x:12,y:122,w:566,h:108,total:18,kind:'marigold',title:'아래 선반 · 금잔화 18개',compact:true});

  let phase=ui.draft.phase==='gcd'&&COMMON_12_18.includes(ui.draft.accepted)?'gcd':'common';
  let accepted=phase==='gcd'?ui.draft.accepted:null;
  let size=OFFER.includes(ui.draft.size)?ui.draft.size:null;
  let gcdPick=COMMON_12_18.includes(ui.draft.gcdPick)?ui.draft.gcdPick:null;
  let tier12=null,tier18=null;

  function paintBoard(){
   tier12=glider12.update(size);
   tier18=glider18.update(size);
   if(!size){
    eq.innerHTML='줄 크기를 눌러 <b class="ka">12개</b>와 <b class="kc">18개</b>를 같은 줄 크기로 놓아 봐요.';
   }else{
    const r12=12%size,r18=18%size;
    const t12=r12===0?`<b>${12/size}줄 ✓</b>`:`${Math.floor(12/size)}줄 (<b class="rem">남는 ${r12}개</b>)`;
    const t18=r18===0?`<b>${18/size}줄 ✓</b>`:`${Math.floor(18/size)}줄 (<b class="rem">남는 ${r18}개</b>)`;
    eq.innerHTML=`줄당 <b>${size}개</b> → 12개: ${t12} · 18개: ${t18}`;
   }
  }

  function keepState(){
   ui.keep({phase,accepted,size,gcdPick});
  }

  function renderControls(){
   ui.controls.replaceChildren();
   if(phase==='common'){
    const ask=make('p','ask','두 선반에 남는 모종이 없는 줄 크기를 골라요.');
    const grid=make('div','pick-grid'),btnMap=new Map();
    for(const k of OFFER){
     const b=button(`줄당 ${k}개`,()=>{
      size=k;gcdPick=null;
      for(const [v,el] of btnMap)el.setAttribute('aria-pressed',String(v===k));
      cue([...btnMap.values()],false);
      paintBoard();keepState();
      if(12%k===0&&18%k===0)ui.say(`줄당 ${k}개씩 놓으면 두 선반 모두 남는 모종이 없어요!`);
      else if(12%k===0)ui.say(`줄당 ${k}개씩 놓으면 12개는 맞지만 18개 쪽에 ${18%k}개가 남아요.`);
      else if(18%k===0)ui.say(`줄당 ${k}개씩 놓으면 18개는 맞지만 12개 쪽에 ${12%k}개가 남아요.`);
      else ui.say(`줄당 ${k}개씩 놓으면 12개 쪽에 ${12%k}개, 18개 쪽에 ${18%k}개가 남아요.`);
     });
     b.setAttribute('aria-pressed',String(size===k));
     btnMap.set(k,b);grid.append(b);
    }

    const checkBtn=button('이 줄 크기로 놓기',()=>{
     if(size===null){
      cue([...btnMap.values()]);
      ui.say('먼저 줄 크기 버튼을 하나 눌러 모종을 놓아 봐요.');
      return;
     }
     const r12=12%size,r18=18%size;
     if(r12!==0||r18!==0){
      const targets=[btnMap.get(size)];
      if(r12>0)targets.push(tier12.remRect);
      if(r18>0)targets.push(tier18.remRect);
      flash(...targets);
      if(r12===0&&r18>0){
       ui.say(`${size}개씩 놓으면 12개는 ${12/size}줄로 맞지만, 18개 쪽은 ${r18}개가 남아요! 두 선반 모두 남지 않는 줄 크기를 골라요.`);
      }else if(r18===0&&r12>0){
       ui.say(`${size}개씩 놓으면 18개는 ${18/size}줄로 맞지만, 12개 쪽은 ${r12}개가 남아요! 두 선반 모두 남지 않는 줄 크기를 골라요.`);
      }else{
       ui.say(`${size}개씩 놓으면 12개 쪽은 ${r12}개, 18개 쪽은 ${r18}개가 남아요. 남김없이 놓이는 줄 크기를 골라요.`);
      }
      return;
     }
     // 1, 2, 3, 6 모두 공약수로 인정!
     accepted=size;phase='gcd';gcdPick=null;
     keepState();renderControls();
     ui.say(`두 선반 모두 줄당 ${accepted}개씩 놓아도 남지 않아요.`);
    });
    checkBtn.className='confirm-btn primary';
    ui.controls.append(ask,grid,checkBtn);
   }else{
    const badge=make('p','badge-strip',`가능한 줄 크기(공약수): 1개 · 2개 · 3개 · 6개 (확인한 답: ${accepted}개 ✓)`);
    const ask=make('p','ask','이제 가장 큰 줄 크기를 골라요.');
    const grid=make('div','pick-grid'),btnMap=new Map();
    for(const k of COMMON_12_18){
     const b=button(`줄당 ${k}개`,()=>{
      gcdPick=k;size=k;
      for(const [v,el] of btnMap)el.setAttribute('aria-pressed',String(v===k));
      cue([...btnMap.values()],false);
      paintBoard();keepState();ui.say('');
     });
     b.setAttribute('aria-pressed',String(gcdPick===k));
     btnMap.set(k,b);grid.append(b);
    }
    if(gcdPick===null)cue([...btnMap.values()]);

    const confirmBtn=button('가장 큰 줄 크기로 확정',()=>{
     if(gcdPick===null){
      cue([...btnMap.values()]);
      ui.say('가능한 줄 크기 1, 2, 3, 6 중에서 가장 큰 수를 눌러 골라요.');
      return;
     }
     if(gcdPick!==6){
      flash(btnMap.get(gcdPick));
      ui.say(`줄당 ${gcdPick}개도 가능한 공약수지만, 한 줄에 더 많이 놓을 수 있어요! 1, 2, 3, 6 중 가장 큰 수를 골라요.`);
      return;
     }
     size=6;paintBoard();
     grid.querySelectorAll('button').forEach(b=>b.disabled=true);confirmBtn.disabled=true;
     ui.done('공약수 1, 2, 3, 6 중 최대공약수는 6! 모종 12개는 두 줄, 18개는 세 줄이 실제 선반에 남아요.',{common:accepted,gcd:6,rows12:2,rows18:3});
    });
    confirmBtn.className='confirm-btn primary';
    ui.controls.append(badge,ask,grid,confirmBtn);
   }
  }

  paintBoard();
  renderControls();
 }
};

// 4. 두 관찰 주기의 공배수와 최소공배수:
// 방울토마토(2일마다)와 금잔화(3일마다) 관찰 달력에서 공통인 날(6·12·18일)을 찾고, 처음 겹치는 날(6일)을 구분한다.
const S4={
 title:'두 모종을 함께 살피는 날',
 order:'●와 ★가 함께 있는 날을 모두 눌러요.',
 valid:d=>Array.isArray(d?.commonDays)&&d.commonDays.join(',')==='6,12,18'&&d?.lcm===6,
 note:()=>'2와 3의 공배수는 6, 12, 18… 그중 처음으로 함께 살피는 날(최소공배수)은 6일째예요.',
 run(ui){
  const svg=svgRoot(588,210),eq=strip('<b class="ka">● 방울토마토 · 2일마다</b> <b class="kc">★ 금잔화 · 3일마다</b>','eq calendar-key');
  ui.stage.append(eq,svg);

  let phase=ui.draft.phase==='lcm'?'lcm':'common';
  const picked=new Set(phase==='lcm'?COMMON_DAYS:(Array.isArray(ui.draft.days)?ui.draft.days:[]).filter(d=>Number.isInteger(d)&&d>=1&&d<=18));
  let lcmPick=[6,12,18].includes(ui.draft.lcmPick)?ui.draft.lcmPick:null;
  let firstMarked=false;
  const cellMap=new Map();

  function buildCalendar(){
   svg.replaceChildren();cellMap.clear();
   const cols=6,w=92,h=62,ox=14,oy=10,gapX=4,gapY=6;
   for(let d=1;d<=18;d++){
    const r=Math.floor((d-1)/cols),c=(d-1)%cols,x=ox+c*(w+gapX),y=oy+r*(h+gapY);
    const m2=d%2===0,m3=d%3===0;
    const activities=[m2?'방울토마토':'',m3?'금잔화':''].filter(Boolean).join(' · ');
    const g=svgEl('g',{class:'day-cell hit',role:'button',tabindex:'0','aria-label':d+'일'+(activities?' · '+activities:''),'data-day':String(d)},svg);
    const rect=svgEl('rect',{x,y,width:w,height:h,rx:10,class:'bg'},g);
    svgEl('text',{x:x+10,y:y+23,class:'day-num'},g).textContent=`${d}일`;
    if(m2)svgEl('circle',{cx:x+19,cy:y+44,r:6,fill:'#9a4532'},g);
    if(m3)svgEl('text',{x:x+35,y:y+51,class:'calendar-star'},g).textContent='★';
    const choose=()=>{
     if(phase!=='common')return;
     picked.has(d)?picked.delete(d):picked.add(d);
     cue(COMMON_DAYS.map(k=>cellMap.get(k)?.g),false);
     ui.say('');syncCalendar();renderControls();keepState();
    };
    g.addEventListener('click',choose);
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});
    cellMap.set(d,{g,rect});
   }
   syncCalendar();
  }

  function syncCalendar(){
   for(const [d,{g}] of cellMap){
    g.classList.toggle('picked',picked.has(d));
    g.classList.toggle('first',firstMarked&&d===6);
    g.setAttribute('aria-pressed',String(picked.has(d)));
    g.setAttribute('tabindex',phase==='common'?'0':'-1');
   }
  }

  function keepState(){
   ui.keep({phase,days:[...picked].sort((a,b)=>a-b),lcmPick});
  }

  function renderControls(){
   ui.controls.replaceChildren();
   if(phase==='common'){
    const sorted=[...picked].sort((a,b)=>a-b);
    const readout=make('p','pick-readout',sorted.length?'고른 날 · '+sorted.map(d=>d+'일').join(', '):'고른 날 없음');
    const clearBtn=button('선택 비우기',()=>{picked.clear();ui.say('');syncCalendar();renderControls();keepState();});
    const checkBtn=button('공통인 날 확인',()=>{
     if(!picked.size){
      ui.say('달력에서 방울토마토와 금잔화 표시가 함께 있는 날을 눌러 골라요.');
      return;
     }
     const bad=[...picked].sort((a,b)=>a-b).find(d=>d%6!==0);
     if(bad!==undefined){
      flash(cellMap.get(bad).rect);
      if(bad%2===0)ui.say(`${bad}일은 방울토마토만 살피는 날이에요. 두 표시가 모두 있는 날만 남겨요.`);
      else if(bad%3===0)ui.say(`${bad}일은 금잔화만 살피는 날이에요. 두 표시가 모두 있는 날만 남겨요.`);
      else ui.say(`${bad}일은 관찰 주기가 아니에요. 빨간 칸을 다시 눌러 빼요.`);
      return;
     }
     const miss=COMMON_DAYS.filter(d=>!picked.has(d));
     if(miss.length){
      ui.say('18일까지 두 모종을 함께 살피는 날이 더 있어요! 달력 끝까지 찾아봐요.');
      return;
     }
     phase='lcm';lcmPick=null;keepState();syncCalendar();renderControls();
     ui.say('6일, 12일, 18일! 2와 3의 공통된 배수가 공배수예요. 이제 처음 겹치는 날을 골라요.');
    });
    checkBtn.className='confirm-btn primary';
    ui.stage.previousElementSibling.textContent='●와 ★가 함께 있는 날을 모두 눌러요.';
    ui.controls.append(readout,clearBtn,checkBtn);
   }else{
    const badge=make('p','badge-strip','함께 살피는 날 · 6일 / 12일 / 18일');
    ui.stage.previousElementSibling.textContent='처음 함께 살피는 날 하나를 골라요.';
    const grid=make('div','pick-grid three'),btnMap=new Map();
    for(const d of COMMON_DAYS){
     const b=button(`${d}일째`,()=>{
      lcmPick=d;
      for(const [v,el] of btnMap)el.setAttribute('aria-pressed',String(v===d));
      cue([...btnMap.values()],false);
      keepState();ui.say('');
     });
     b.setAttribute('aria-pressed',String(lcmPick===d));
     btnMap.set(d,b);grid.append(b);
    }
    if(lcmPick===null)cue([...btnMap.values()]);

    const confirmBtn=button('관찰 주기 확정',()=>{
     if(lcmPick===null){
      cue([...btnMap.values()]);
      ui.say('6일째, 12일째, 18일째 중에서 처음 겹치는 날을 골라요.');
      return;
     }
     if(lcmPick!==6){
      flash(btnMap.get(lcmPick));
      ui.say(`${lcmPick}일째도 함께 살피는 공배수지만, 그보다 먼저 처음 겹치는 날이 있어요!`);
      return;
     }
     firstMarked=true;syncCalendar();
     grid.querySelectorAll('button').forEach(b=>b.disabled=true);confirmBtn.disabled=true;
     ui.done('공배수 6, 12, 18 중 가장 작은 최소공배수는 6! 6일마다 두 모종을 함께 살펴요.',{commonDays:[6,12,18],lcm:6});
    });
    confirmBtn.className='confirm-btn primary';
    ui.controls.append(badge,grid,confirmBtn);
   }
  }

  buildCalendar();
  renderControls();
 }
};

export const STEPS=[S1,S2,S3,S4];
