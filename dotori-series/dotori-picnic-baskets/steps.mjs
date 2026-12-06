// 토리의 소풍 바구니 workbench. 3-2 2단원 나눗셈: 똑같이 나누기 → 나머지 → 검산 → 상자(10·100 묶음)를 풀어 나누기.
import {make,button,svgEl,svgRoot,answerPad,cue,flash,strip} from './widgets.mjs';

export const FRIENDS=[['동동','assets/dongdong.png'],['포리','assets/pori.png'],['포롱','assets/porong.png'],['꽃비','assets/kkotbi.png']];
const VAL={h:100,t:10,o:1},TYPES=['h','t','o'],NAME={h:'100개 상자',t:'10개 상자',o:'낱개'};
const W=660,H=372,TOP=126,BH=124,MINUS=TOP+BH+42;
const val=c=>c.h*100+c.t*10+c.o;
const binVal=b=>b.reduce((s,k)=>s+VAL[k],0);
const isCount=n=>Number.isInteger(n)&&n>=0&&n<=999;

function fruit(g,x,y,r=10){
 svgEl('circle',{cx:x,cy:y,r,fill:'#e4573f',stroke:'#a8382a','stroke-width':1.5,class:'fruit'},g);
 svgEl('circle',{cx:x-r*.35,cy:y-r*.35,r:r*.28,fill:'#f7a08f'},g);
 svgEl('ellipse',{cx:x+r*.35,cy:y-r*.95,rx:r*.42,ry:r*.2,fill:'#6f9a55',transform:`rotate(-25 ${x+r*.35} ${y-r*.95})`},g);
}
function picnicFruit(g,x,y,r){
 svgEl('image',{href:'assets/picnic-story-berry.webp',x:x-r,y:y-r,width:2*r,height:2*r,'pointer-events':'none'},g);
}
function crate(g,x,y,type,s=1){
 const big=type==='h',w=(big?58:40)*s,h=(big?46:36)*s;
 svgEl('rect',{x,y,width:w,height:h,rx:6*s,fill:big?'#b9824a':'#d8a868',stroke:'#7a5230','stroke-width':2},g);
 if(big)for(let i=0;i<10;i++)svgEl('rect',{x:x+4*s+i*5*s,y:y+5*s,width:3.4*s,height:h-20*s,rx:1.5,fill:'#e4573f'},g);
 else for(let i=0;i<10;i++)svgEl('circle',{cx:x+6*s+(i%5)*7*s,cy:y+7*s+Math.floor(i/5)*7*s,r:2.8*s,fill:'#e4573f'},g);
 if(s>=.9){const t=svgEl('text',{x:x+w/2,y:y+h-4*s,class:'crate-num'},g);t.textContent=big?'100':'10';}
 return {w,h};
}
// What one basket holds: crates in a row, loose fruit in a 4-wide grid under them, plus a single neutral drop cue while pile > 0.
function contents(g,x,y,w,bin,opts={}){
 const c={h:0,t:0,o:0};for(const k of bin)c[k]++;
 if(!bin.length&&opts.showDrop){
  const dz=svgEl('g',{class:'drop-target '+(opts.isPlate?'plate-slot':'empty-slot')},g);
  if(opts.isPlate){
   svgEl('circle',{cx:x+w/2,cy:y+48,r:16,class:'drop-zone'},dz);
   const t=svgEl('text',{x:x+w/2,y:y+84,class:'drop-hint'},dz);t.textContent='남으면 톡';
  }else{
   svgEl('rect',{x:x+8,y:y+8,width:w-16,height:72,rx:14,class:'drop-zone'},dz);
   if(opts.picnic){
    const preview=svgEl('g',{class:'picnic-preview-berry'},dz);
    picnicFruit(preview,x+w/2,y+33,14);
   }else{
    svgEl('circle',{cx:x+w/2,cy:y+33,r:10,class:'drop-dot'},dz);
    svgEl('ellipse',{cx:x+w/2+4,cy:y+23,rx:4.5,ry:2.2,fill:'#7ea862',transform:`rotate(-25 ${x+w/2+4} ${y+23})`},dz);
   }
   const t=svgEl('text',{x:x+w/2,y:y+66,class:'drop-hint'},dz);t.textContent='여기에 톡!';
  }
  return null;
 }
 let cx=x,cy=y,landed=null;
 for(const k of ['h','t'])for(let i=0;i<c[k];i++){
  const hit=opts.placedType===k&&opts.placedIdx===i;
  if(i>=3){const wrap=hit?svgEl('g',{class:'just-placed'},g):g;const t=svgEl('text',{x:cx+4,y:cy+20,class:'more'},wrap);t.textContent='+'+(c[k]-3);if(hit)landed={x:cx+14,y:cy+14};cx+=34;break;}
  const wrap=hit?svgEl('g',{class:'just-placed'},g):g,s=crate(wrap,cx,cy,k,.62);
  if(hit)landed={x:cx+s.w/2,y:cy+s.h/2};
  cx+=s.w+4;
 }
 if(opts.showDrop&&opts.nextType&&opts.nextType!=='o'&&c.h+c.t<3){
  const big=opts.nextType==='h',cw=(big?58:40)*.62,ch=(big?46:36)*.62;
  svgEl('rect',{x:cx,y:cy,width:cw,height:ch,rx:4,class:'drop-target next-slot'},g);
 }
 if(c.h||c.t)cy+=34;
 const rows=c.h||c.t?2:3,shown=Math.min(c.o,rows*4);
 const fruitX=i=>opts.picnic?x+28+(i%4)*(w-56)/3:x+15+(i%4)*(w-24)/4;
 const fruitY=i=>opts.picnic?cy+42+Math.floor(i/4)*17:cy+12+Math.floor(i/4)*27;
 for(let i=0;i<shown;i++){
  const fx=fruitX(i),fy=fruitY(i),hit=opts.placedType==='o'&&opts.placedIdx===i;
  const wrap=hit?svgEl('g',{class:'just-placed'},g):g;
  if(opts.picnic)picnicFruit(wrap,fx,fy,13);
  else fruit(wrap,fx,fy,10.5);
  if(hit)landed={x:fx,y:fy};
 }
 if(c.o>shown){
  const hit=opts.placedType==='o'&&opts.placedIdx>=shown;
  const wrap=hit?svgEl('g',{class:'just-placed'},g):g;
  const t=svgEl('text',{x:x+w-6,y:cy+rows*27+4,class:'more end'},wrap);t.textContent='+'+(c.o-shown);
  if(hit)landed={x:x+w-18,y:cy+rows*27-2};
 }else if(opts.showDrop&&opts.nextType==='o'&&c.o<rows*4&&(!opts.isPlate||c.o<4)){
  svgEl('circle',{cx:fruitX(c.o),cy:fruitY(c.o),r:10.2,class:'drop-target next-slot'},g);
 }
 return landed;
}

// Shared board: a fruit pile on top, four friends' baskets (and a leftover plate) below.
// cfg: {total, pile:{h,t,o}, plate?, bundles?, fixed?:{pile,bins,plate}}.
function shareBoard(ui,cfg){
 const n=FRIENDS.length,slotsN=n+(cfg.plate?1:0),sw=(W-20)/slotsN,svg=svgRoot(W,H,'board share');
 if(cfg.picnic)svg.classList.add('picnic-share');
 const fresh=()=>({pile:{...cfg.pile},bins:FRIENDS.map(()=>[]),plate:[]});
 // A saved half-done board comes back only if every fruit is still accounted for.
 const okDraft=d=>!!d&&typeof d==='object'&&!!d.pile&&TYPES.every(k=>isCount(d.pile[k]))&&Array.isArray(d.bins)&&d.bins.length===n
  &&[...d.bins,d.plate].every(b=>Array.isArray(b)&&b.length<=999&&b.every(k=>TYPES.includes(k)))
  &&val(d.pile)+d.bins.reduce((s,b)=>s+binVal(b),0)+binVal(d.plate)===cfg.total;
 const savedBoard=!cfg.fixed&&okDraft(ui.draft.board);
 const st=cfg.fixed?structuredClone(cfg.fixed):savedBoard?structuredClone(ui.draft.board):fresh();
 const savedType=ui.draft.boardSelection;
 let sel=savedBoard&&TYPES.includes(savedType)&&st.pile[savedType]>0?savedType:TYPES.find(k=>st.pile[k]>0)||'o';
 const pileEl=svgEl('rect',{x:10,y:6,width:W-20,height:TOP-34,rx:16,fill:'#fbe9c6',stroke:'#d8bd85','stroke-width':2,class:'frame pile'},svg);
 const pileG=svgEl('g',{},svg),pileLabel=svgEl('text',{x:W-24,y:TOP-36,class:'pile-label'},svg);
 const order=cfg.picnic?ui.stage.previousElementSibling:null;
 const defaultOrder=order?.textContent;
 const slots=[];
 for(let i=0;i<slotsN;i++){
  const isPlate=i===n,x=10+i*sw+8,w=sw-16,g=svgEl('g',{class:'basket'+(isPlate?' plate':'')},svg);
  if(isPlate){
   svgEl('rect',{x,y:TOP+6,width:w,height:BH-6,rx:14,fill:'#f7f4ec',stroke:'#b8b0a0','stroke-width':3,'stroke-dasharray':'8 6',class:'frame'},g);
   if(cfg.platePreview){
    svgEl('ellipse',{cx:x+w/2,cy:TOP+BH/2,rx:w/2-9,ry:BH/2-14,fill:'#fffdfa',stroke:'#9a8061','stroke-width':2.5},g);
    svgEl('ellipse',{cx:x+w/2,cy:TOP+BH/2,rx:w/2-16,ry:BH/2-21,fill:'#ebe5d8',stroke:'#c5b197','stroke-width':1.5},g);
   }else svgEl('ellipse',{cx:x+w/2,cy:TOP+BH-16,rx:w/2-6,ry:12,fill:'#ffffff',stroke:'#c9c1b0','stroke-width':2},g);
  }else if(cfg.picnic){
   svgEl('image',{href:'assets/picnic-story-basket.webp',x:x+6,y:TOP+12,width:w-12,height:BH-12,preserveAspectRatio:'none'},g);
   svgEl('rect',{x,y:TOP+6,width:w,height:BH-6,rx:14,fill:'none',class:'frame'},g);
  }else{
   svgEl('path',{d:`M${x+18} ${TOP+10} Q${x+w/2} ${TOP-30} ${x+w-18} ${TOP+10}`,fill:'none',stroke:'#8a5a2b','stroke-width':6,'stroke-linecap':'round'},g);
   svgEl('rect',{x,y:TOP+6,width:w,height:BH-6,rx:14,fill:'#f3e2bf',stroke:'#9b6a36','stroke-width':4,class:'frame'},g);
   for(let k=1;k<4;k++)svgEl('line',{x1:x+4,x2:x+w-4,y1:TOP+6+k*(BH-6)/4,y2:TOP+6+k*(BH-6)/4,stroke:'#e7d2a6','stroke-width':2},g);
  }
  const inner=svgEl('g',{},g);
  if(!isPlate)svgEl('image',{href:FRIENDS[i][1],x:x+4,y:TOP+BH-1,width:20,height:22},g);
  const name=svgEl('text',{x:x+w/2+(isPlate?0:8),y:TOP+BH+17,class:'friend-name'},g);name.textContent=isPlate?'남는 접시':FRIENDS[i][0];
  const count=svgEl('text',{x:x+w/2,y:TOP+2,class:'bin-count'},g);
  let minus=null;
  if(!cfg.fixed){
   const hit=svgEl('rect',{x:x-6,y:TOP-24,width:w+12,height:BH+52,fill:'transparent',class:'hit'},g);hit.addEventListener('click',()=>give(i));
   minus=svgEl('g',{class:'minus'},svg);svgEl('rect',{x:x+4,y:MINUS-20,width:w-8,height:58,rx:22,fill:'#fff7e4',stroke:'#c9b37c','stroke-width':2},minus);
   const t=svgEl('text',{x:x+w/2,y:MINUS+15,class:'minus-text'},minus);t.textContent='− 빼기';minus.addEventListener('click',()=>back(i));
  }
  slots.push({g,inner,count,x,w,isPlate,minus});
 }
 const bin=i=>i===n?st.plate:st.bins[i];
 const firstType=()=>TYPES.find(k=>st.pile[k]>0)||'o';
 const fxG=svgEl('g',{class:'fx-layer'},svg);
 let locked=false;
 let lastMove=null,nextSource=null,fxTimer=null,correcting=Boolean(cfg.picnic&&savedBoard&&ui.draft.boardCorrection===true);
 const clearFx=()=>{lastMove=null;clearTimeout(fxTimer);};
 function updateOrder(){
  if(order)order.textContent=correcting?(val(st.pile)>0?'표시된 바구니에 담아요.':'표시된 빼기를 눌러요.'):defaultOrder;
 }
 if(cfg.picnic){
  const preview=svgEl('g',{class:'moving-berry','pointer-events':'none',visibility:'hidden'},svg);
  picnicFruit(preview,0,0,18);
  let gesture=null;
  function clearGesture(){
   if(!gesture)return;
   gesture=null;
   preview.setAttribute('visibility','hidden');
   svg.classList.remove('moving-between');
   slots.forEach(s=>s.g.classList.remove('berry-target'));
   updateOrder();
  }
  function basketAt(x,y){
   const basket=document.elementFromPoint(x,y)?.closest('.basket');
   return basket?slots.findIndex(s=>s.g===basket):-1;
  }
  svg.addEventListener('pointerdown',e=>{
   if(locked||gesture||!e.isPrimary||e.button!==0)return;
   const from=basketAt(e.clientX,e.clientY);
   if(from>=0&&bin(from).length)gesture={id:e.pointerId,from,x:e.clientX,y:e.clientY,active:false};
  });
  svg.addEventListener('pointermove',e=>{
   if(gesture?.id!==e.pointerId)return;
   if(!gesture.active){
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<10)return;
    gesture.active=true;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('moving-between');
    order.textContent='놓을 바구니에서 손을 떼요.';
    preview.setAttribute('visibility','visible');
   }
   const target=basketAt(e.clientX,e.clientY);
   slots.forEach((s,i)=>s.g.classList.toggle('berry-target',i===target&&i!==gesture.from));
   const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
   preview.setAttribute('transform','translate('+at.x+' '+at.y+')');
  });
  svg.addEventListener('pointerup',e=>{
   if(gesture?.id!==e.pointerId)return;
   const {from,active}=gesture,target=active?basketAt(e.clientX,e.clientY):-1;
   clearGesture();
   if(target<0||target===from)return;
   const k=bin(from).pop();
   if(!k)return;
   bin(target).push(k);
   lastMove={slot:target,type:k,idx:bin(target).length-1};
   ui.say('');
   paint();
  });
  svg.addEventListener('pointercancel',clearGesture);
  svg.addEventListener('pointerleave',()=>{if(gesture&&!gesture.active)clearGesture();});
  svg.addEventListener('lostpointercapture',e=>{if(e.target===svg)clearGesture();});
 }
 function give(i){
  if(locked)return;
  cue(slots.map(s=>s.g),false);
  if(val(st.pile)===0){ui.say(cfg.picnic?'빼기를 누르거나 열매를 다른 바구니로 끌어요.':'나눠 줄 열매가 없어요. 빼기로 고칠 수 있어요.');return;}
  if(!st.pile[sel])sel=firstType();
  const picked=sel,from=nextSource;
  st.pile[picked]--;bin(i).push(picked);
  lastMove={slot:i,type:picked,idx:bin(i).filter(k=>k===picked).length-1,from};
  ui.say('');if(!st.pile[sel])sel=firstType();paint();
 }
 function back(i){if(locked)return;const k=bin(i).pop();if(!k)return;clearFx();st.pile[k]++;sel=k;ui.say('');paint();}
 function unpack(k){
  const lower=k==='h'?'t':'o';if(!st.pile[k])return;clearFx();st.pile[k]--;st.pile[lower]+=10;sel=lower;
  paint();ui.say(NAME[k]+'를 풀었더니 '+NAME[lower]+' 10개가 되었어요.');
 }
 const tabs=cfg.bundles?TYPES.filter(k=>k!=='h'||cfg.pile.h).map(k=>{const b=button(NAME[k],()=>{clearFx();sel=k;paint();});b.className='type-tab';b.dataset.type=k;return [k,b];}):[];
 function paint(){
  pileG.replaceChildren();fxG.replaceChildren();nextSource=null;
  const active=!cfg.fixed&&val(st.pile)>0;
  const drawFruit=cfg.picnic?picnicFruit:fruit;
  const beforeTouch=cfg.picnic===true&&st.pile.o===cfg.total&&!ui.draft.pad?.each?.value;
  ui.controls.classList.toggle('picnic-before-touch',beforeTouch);
  let x=24;const y=14;
  for(const k of ['h','t'])for(let i=0;i<st.pile[k];i++){
   if(x>W-90){const t=svgEl('text',{x,y:y+30,class:'more'},pileG);t.textContent='+';break;}
   const isNext=active&&sel===k&&i===st.pile[k]-1;
   const g=svgEl('g',{class:'pile-crate'+(cfg.fixed?'':' tap')+(isNext?' next-fruit':''),'data-type':k},pileG);const s=crate(g,x,y,k);
   if(isNext)nextSource={x:x+s.w/2,y:y+s.h/2,type:k};
   x+=s.w+8;
   if(!cfg.fixed)g.addEventListener('click',()=>unpack(k));
  }
  const x0=x+(x>24?6:0),stepP=x>24?23:27,per=x>24?Math.max(1,Math.floor((W-150-x0)/stepP)):14,shown=Math.min(st.pile.o,per*3),rP=x>24?9.5:10.5;
  for(let i=0;i<shown;i++){
   const fx=x0+12+(i%per)*stepP,fy=y+13+Math.floor(i/per)*26,isNext=active&&sel==='o'&&i===shown-1;
   if(isNext){
    const nf=svgEl('g',{class:'next-fruit'},pileG);
    svgEl('circle',{cx:fx,cy:fy,r:rP+4.8,class:'next-halo'},nf);
    drawFruit(nf,fx,fy,cfg.picnic?13:rP);
    nextSource={x:fx,y:fy,type:'o'};
   }else drawFruit(pileG,fx,fy,cfg.picnic?13:rP);
  }
  if(st.pile.o>shown){const t=svgEl('text',{x:x0+12+per*stepP,y:y+64,class:'more'},pileG);t.textContent='+'+(st.pile.o-shown);}
  pileLabel.textContent=cfg.fixed?'처음 열매 '+cfg.total+'개':'남은 열매 '+val(st.pile)+'개';
  const removeFrom=correcting&&!active?st.bins.findIndex(b=>b.length>cfg.total/n):-1;
  if(!active&&removeFrom<0)correcting=false;
  const nextBasket=cfg.picnic?st.bins.reduce((best,b,i)=>b.length<st.bins[best].length?i:best,0):-1;
  slots.forEach((s,i)=>{
   s.inner.replaceChildren();
   const isMoved=lastMove&&lastMove.slot===i;
   s.g.classList.toggle('just-fed',!!isMoved);
   s.count.classList.toggle('count-pop',!!isMoved);
   if(cfg.picnic){
    cue(s.g,active&&i===nextBasket);
    s.minus.classList.toggle('empty-basket',!bin(i).length);
    s.minus.classList.toggle('take-first',i===removeFrom);
   }
   const landed=contents(s.inner,s.x+4,TOP+14,s.w-8,bin(i),{
    showDrop:active&&(beforeTouch||!cfg.picnic||i===nextBasket),isPlate:s.isPlate,nextType:sel,picnic:cfg.picnic,
    placedIdx:isMoved?lastMove.idx:-1,placedType:isMoved?lastMove.type:null
   })||(isMoved?{x:s.x+s.w/2,y:TOP+BH/2}:null);
   if(isMoved&&landed){
    if(lastMove.from){
     const mx=(lastMove.from.x+landed.x)/2,my=Math.min(lastMove.from.y,landed.y)-22;
     svgEl('path',{d:`M${lastMove.from.x} ${lastMove.from.y} Q${mx} ${my} ${landed.x} ${landed.y}`,class:'drop-arc'},fxG);
    }
    svgEl('circle',{cx:landed.x,cy:landed.y,r:15,class:'land-ring'},fxG);
   }
   const v=binVal(bin(i));s.count.textContent=v+'개';s.count.classList.toggle('empty',!v);
  });
  updateOrder();
  if(lastMove){
   clearTimeout(fxTimer);
   fxTimer=setTimeout(()=>{lastMove=null;fxG.replaceChildren();svg.querySelectorAll('.just-fed,.count-pop,.just-placed').forEach(e=>e.classList.remove('just-fed','count-pop','just-placed'));},420);
  }
  for(const [k,b] of tabs){b.setAttribute('aria-pressed',sel===k);b.disabled=!st.pile[k];}
  if(!cfg.fixed)ui.keep({board:structuredClone(st),boardSelection:sel,boardCorrection:correcting});
 }
 ui.stage.append(svg);
 if(!cfg.fixed){
  const help=make('p','ask',cfg.bundles?'바구니를 톡 누르면 고른 것이 하나 들어가요. 위의 상자를 톡 누르면 10개로 풀려요.':'바구니 안 담을 곳을 톡 누르면 열매가 바로 놓여요.');
  if(!cfg.picnic)ui.controls.append(help);
  const reset=button('처음대로 되돌리기',()=>{if(locked)return;clearFx();correcting=false;Object.assign(st,fresh());sel=firstType();ui.say('');paint();});
  // With crates the type choice and the reset share one row, so a portrait tablet keeps 다음 on screen.
  if(tabs.length){const row=make('div','type-tabs');row.append(...tabs.map(([,b])=>b),reset);ui.controls.append(row);}
  else ui.controls.append(reset);
  if(st.bins.every(b=>!b.length)&&!st.plate.length)cue(slots[0].g);
 }
 paint();
 // Board rule shared by every step: all fruit handed out, every basket the same, leftover smaller than the number of friends.
 function problem(){
  const left=val(st.pile),vals=st.bins.map(binVal),share=Math.floor(cfg.total/n);
  if(left){flash(pileEl);return st.pile.h||st.pile.t?'상자가 남았어요. 하나씩 나눠 주고, 모자라면 상자를 톡 눌러 풀어요.':cfg.plate?'열매 '+left+'개가 남았어요. 바구니나 남는 접시에 모두 놓아요.':'아직 열매 '+left+'개가 남았어요. 모두 나눠 줘요.';}
  if(vals.some(v=>v!==vals[0])){
   if(cfg.picnic){correcting=true;clearFx();flash();paint();return '열매가 많은 바구니에서 하나 빼요.';}
   const sum=vals.reduce((a,b)=>a+b,0),off=slots.filter((s,i)=>i<n&&vals[i]!==share);flash((off.length?off:slots.slice(0,n)).map(s=>s.g));
   return '모두 '+sum+'개를 나눴지만 바구니마다 개수가 달라요. 빨간 바구니를 똑같이 맞춰요.';
  }
  const p=binVal(st.plate);
  if(p>=n){flash(slots[n].g);return '남는 접시에 '+p+'개가 있어요. '+n+'명에게 한 개씩 더 줄 수 있어요. 남는 수는 '+n+'보다 작아야 해요.';}
  return null;
 }
 return {problem,lock(){locked=true;},plateEl:cfg.plate?slots[n].g:null,baskets:slots.slice(0,n).map(s=>s.g)};
}
const same=(b,v)=>Array.isArray(b)&&b.length===4&&b.every(x=>x===v);

// 1. 24 fruits for 4 friends: hand them out by tapping baskets; 7·6·6·5 still has 24 in all but is not fair.
const A1={
 title:'열매를 똑같이 나눠요',order:'바구니를 톡 누르면 열매가 하나 들어가요.',
 valid:d=>same(d.b,6),
 note:()=>'24÷4=6. 4명에게 6개씩 똑같이 나눴어요.',
 run(ui){
  ui.stage.classList.add('opening-board');
  const board=shareBoard(ui,{total:24,pile:{h:0,t:0,o:24},picnic:true});
  ui.stage.append(strip('<b class="ka">열매 24개</b> ÷ <b class="kb">4명</b> = 한 명에게 몇 개?'));
  answerPad(ui,[{id:'each',label:'한 명에게',unit:'개'}],v=>{
   const p=board.problem();if(p){ui.say(p);return;}
   if(v.each.n!==6){flash(board.baskets);ui.say('바구니 하나에 든 열매를 세어 봐요.');return {wrong:'each'};}
   board.lock();
   ui.done('24÷4=6. 4명에게 6개씩 똑같이 담았어요.',{b:[6,6,6,6]});
  });
 }
};

// 2. 29 fruits: seven each, and the one that cannot go round sits on the leftover plate.
const A2={
 title:'남는 열매는 접시에 놓아요',order:'열매가 29개로 늘었어요. 4명에게 똑같이 담고, 남는 열매는 접시에 놓아요.',
 valid:d=>same(d.b,7)&&d.left===1,
 note:()=>'29÷4=7…1. 몫 7, 나머지 1. 나머지 1은 나누는 수 4보다 작아요.',
 run(ui){
  const board=shareBoard(ui,{total:29,pile:{h:0,t:0,o:29},plate:true,platePreview:true}),eq=strip('');
  ui.stage.append(eq);
  answerPad(ui,[{id:'q',label:'한 명에게 (몫)',unit:'개'},{id:'r',label:'남는 열매 (나머지)',unit:'개'}],v=>{
   const p=board.problem();if(p){ui.say(p);return {wrong:'q',clear:false};}
   if(v.q.n!==7){flash(board.baskets);ui.say('몫은 한 바구니에 든 열매 수예요.');return {wrong:'q'};}
   if(v.r.n!==1){flash(board.plateEl);ui.say('나머지는 남는 접시에 있는 열매 수예요.');return {wrong:'r'};}
   ui.done('29÷4=7…1. 7개씩 담고 1개가 남았어요.',{b:[7,7,7,7],left:1});
  },'확인',{onPaint(f,v){eq.innerHTML=`29 ÷ 4 = <b class="ka">${v.q||'□'}</b> … <b class="kb">${v.r||'□'}</b><small>몫은 한 명이 받는 수, 나머지는 남는 수예요.</small>`;}});
 }
};

// 3. Check: four baskets of seven and the one left over make the 29 we started with.
const A3={
 title:'4×7+1로 확인해요',order:'처음 열매는 29개였어요. 바구니 4개와 남는 1개를 다시 모아 맞는지 확인해요.',
 valid:d=>d.ok===true,
 note:()=>'4×7+1=29. 처음 열매 수와 같아서 나눗셈이 맞아요.',
 run(ui){
  const fixed={pile:{h:0,t:0,o:0},bins:FRIENDS.map(()=>Array(7).fill('o')),plate:['o']};
  const board=shareBoard(ui,{total:29,pile:fixed.pile,plate:true,fixed}),eq=strip('');
  ui.stage.append(eq);
  const lit=f=>{board.baskets.forEach(g=>g.classList.toggle('lit',f==='m'));board.plateEl.classList.toggle('lit',f==='t');};
  answerPad(ui,[{id:'m',label:'4 × 7 =',unit:'개'},{id:'t',label:'28 + 1 =',unit:'개'}],v=>{
   if(v.m.n===29){flash(board.plateEl);ui.say('4×7은 바구니 열매만 세요. 남는 접시는 다음 칸에서 더해요.');return {wrong:'m'};}
   if(v.m.n!==28){flash(board.baskets);ui.say('빨간 바구니: 7개씩 4바구니예요. 7, 14, 21, …');return {wrong:'m'};}
   if(v.t.n===28){flash(board.plateEl);ui.say('남는 접시의 1개도 더해요.');return {wrong:'t'};}
   if(v.t.n!==29){flash(board.plateEl);ui.say('28에 남는 1개를 더해요.');return {wrong:'t'};}
   lit(null);ui.done('4×7+1=29. 처음 열매 29개와 같아요. 하나도 빠지지 않았어요.',{ok:true});
  },'확인',{onPaint(f,v){lit(f);eq.innerHTML=`<b class="ka">4 × 7</b> + <b class="kb">1</b> = ${v.t||'□'}<small>나누는 수 × 몫 + 나머지가 처음 수 29와 같은지 봐요.</small>`;}});
 }
};

// 4. 52 = five 10-crates and two loose: one crate each, open the last crate, share the loose fruit.
const A4={
 title:'10개 상자를 풀어 나눠요',order:'소풍 간식 주문: 열매 52개(10개 상자 5개, 낱개 2개)를 4명에게 똑같이 나눠요.',
 valid:d=>d.q===13,
 note:()=>'52÷4=13. 상자 1개씩 주고, 남은 상자 1개를 풀어 낱개 12개를 3개씩.',
 run(ui){
  const board=shareBoard(ui,{total:52,pile:{h:0,t:5,o:2},bundles:true});
  ui.stage.append(strip('52 ÷ 4 = 한 명에게 몇 개?<small>상자를 먼저 하나씩 나누고, 남은 상자는 풀어서 낱개로 나눠요.</small>'));
  answerPad(ui,[{id:'q',label:'한 명에게',unit:'개'}],v=>{
   const p=board.problem();if(p){ui.say(p);return {wrong:'q',clear:false};}
   if(v.q.n!==13){flash(board.baskets);ui.say('상자 1개(10개)와 낱개를 더해 한 바구니를 세어요.');return {wrong:'q'};}
   ui.done('52÷4=13. 10개 상자 1개와 낱개 3개씩 담았어요.',{q:13});
  });
 }
};

// 5. 137: the 100-crate cannot go to four, so open it into ten 10-crates; then check with 4×34+1.
const A5={
 title:'세 자리 수도 상자를 풀어요',order:'큰 소풍 주문: 열매 137개를 4명에게 똑같이 나누고, 남는 열매는 접시에 놓아요.',
 valid:d=>d.q===34&&d.r===1,
 note:()=>'137÷4=34…1. 검산 4×34+1=137.',
 run(ui){
  const board=shareBoard(ui,{total:137,pile:{h:1,t:3,o:7},bundles:true,plate:true}),eq=strip('');
  ui.stage.append(eq);
  answerPad(ui,[{id:'q',label:'한 명에게 (몫)',unit:'개'},{id:'r',label:'남는 열매 (나머지)',unit:'개'},{id:'c',label:'검산 4×몫+나머지',unit:'개'}],v=>{
   const p=board.problem();if(p){ui.say(p);return {wrong:'q',clear:false};}
   if(v.q.n!==34){flash(board.baskets);ui.say('몫은 한 바구니의 열매 수예요. 10개 상자와 낱개를 함께 세어요.');return {wrong:'q'};}
   if(v.r.n!==1){flash(board.plateEl);ui.say('나머지는 남는 접시의 열매 수예요.');return {wrong:'r'};}
   if(v.c.n!==137){flash(board.baskets,board.plateEl);ui.say('4×34=136에 나머지 1을 더해요. 처음 수 137이 나와야 해요.');return {wrong:'c'};}
   ui.done('137÷4=34…1. 4×34+1=137로 확인했어요.',{q:34,r:1});
  },'확인',{onPaint(f,v){eq.innerHTML=`137 ÷ 4 = <b class="ka">${v.q||'□'}</b> … <b class="kb">${v.r||'□'}</b><small>100개 상자는 4명에게 하나씩 줄 수 없어요. 톡 눌러 10개 상자로 풀어요.</small>`;}});
 }
};
export const STEPS=[A1,A2,A3,A4,A5];
