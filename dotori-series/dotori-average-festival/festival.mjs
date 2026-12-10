import {createScene} from './scene.mjs';
import * as T from './lib/three.module.min.js';
import {placePin} from './pin-layout.mjs';

const $=id=>document.getElementById(id);
const dialog=$('dialog'),panel=$('dialogBody'),pin=$('stopPin'),worldCanvas=$('world');
const key='dotori-average-festival:v1';
const original=[8,6,4,6],rings=[7,4,6,3],records=[9,12,8];
const teams=[{name:'참나무 팀',scores:[7,9,8]},{name:'단풍나무 팀',scores:[6,10,7,5]}];
const sum=values=>values.reduce((total,value)=>total+value,0);
const validBaskets=arr=>Array.isArray(arr)&&arr.length===4&&arr.every(n=>Number.isInteger(n)&&n>=0)&&sum(arr)===24;
const uniqueIndices=(arr,max)=>Array.isArray(arr)?[...new Set(arr.filter(n=>Number.isInteger(n)&&n>=0&&n<max))]:[];
const stops=['r0','P','P','P','r3','H','H','H'];
const places={r0:'모모의 우편함',P:'우체국 작업대',r3:'길 옆 잔치 마당',H:'바다 선착장'};
const titles=['모모의 부탁','도토리를 고르게 담아요','옮기기 전과 비교해요','고리를 모아 나눠요','두 팀의 평균 점수를 비교해요','비어 있는 등불 기록을 채워요','마지막 등불을 밝혀요','평균 잔치가 열렸어요!'];
const hints=['모모가 저녁 잔치 바구니를 들고 기다려요.','잔치 깃발을 따라 작업대에서 도토리를 고르게 담아요.','옮기기 전 높이와 전체 24개를 비교해요.','고리 띠를 모두 모아 네 칸에 똑같이 나눠요.','참가자 수가 다른 두 팀을 공평하게 비교해요.','비에 지워진 마지막 집의 등불 기록을 찾아요.','네 집의 불빛을 켜기 전에 한 가지만 떠올려요.','모모 “네 집의 불빛을 찾았어. 이제 잔치를 열자!”'];
const initial=()=>({stage:0,baskets:[...original],undo:null,history:[],picked:null,above:null,below:null,strips:[],split:false,compared:[],teamHint:false,bands:0,known:[],answer:'',wrongAnswer:null,reflection:false,resumeStop:'start'});

let state=initial();
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved&&Number.isInteger(saved.stage)&&saved.stage>=0&&saved.stage<=7&&validBaskets(saved.baskets)){
  const history=Array.isArray(saved.history)?saved.history.filter(validBaskets).slice(-16):(validBaskets(saved.undo)?[saved.undo]:[]);
  state={
   ...state,
   ...saved,
   history,
   undo:history.at(-1)||null,
   picked:Number.isInteger(saved.picked)&&saved.picked>=0&&saved.picked<4&&saved.baskets[saved.picked]>0?saved.picked:null,
   above:saved.above===0?0:null,
   below:saved.below===2?2:null,
   strips:uniqueIndices(saved.strips,4),
   split:Boolean(saved.split)&&uniqueIndices(saved.strips,4).length===4,
   compared:uniqueIndices(saved.compared,2),
   teamHint:Boolean(saved.teamHint),
   bands:Number.isInteger(saved.bands)?Math.max(0,Math.min(4,saved.bands)):0,
   known:uniqueIndices(saved.known,3),
   answer:typeof saved.answer==='string'?saved.answer.slice(0,3):'',
   wrongAnswer:Number.isInteger(saved.wrongAnswer)?saved.wrongAnswer:null,
   reflection:Boolean(saved.reflection)
  };
 }
}catch{}

function save(){
 try{localStorage.setItem(key,JSON.stringify(state));$('saved').textContent='진행 저장됨';}
 catch{$('saved').textContent='이 브라우저에 진행을 저장할 수 없어요.';}
}
function announce(text){if(text)$('live').textContent=text;}
function make(tag,cls='',label=''){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(label)el.textContent=label;
 return el;
}
function button(label,handler,{primary=false,disabled=false,touch=true,cls=''}={}){
 const b=make('button',[primary?'primary':'',cls].filter(Boolean).join(' '),label);
 b.type='button';b.disabled=disabled;
 let press=null,handled=-Infinity;
 if(touch){
  b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary)press={id:e.pointerId,x:e.clientX,y:e.clientY};});
  b.addEventListener('pointercancel',()=>{press=null;});
  b.addEventListener('pointerup',e=>{
   if(press?.id!==e.pointerId)return;
   const {x,y}=press;press=null;
   if(b.disabled||Math.hypot(e.clientX-x,e.clientY-y)>14)return;
   handled=performance.now();
   handler(e);
  });
 }
 b.addEventListener('click',e=>{
  if(touch&&(e.pointerType==='touch'||performance.now()-handled<500))return;
  handler(e);
 });
 return b;
}

const stop=()=>stops[state.stage];
// 3D를 못 여는 기기에서 '준비하고 있어요'로 끝없이 멈추지 않게 안내와 다시 연결 버튼을 보여 준다.
function sceneOrExplain(){
 try{return createScene(worldCanvas,renderWorld);}
 catch(error){
  $('title').textContent='마을을 불러오지 못했어요';
  $('hint').textContent='이 기기에서 3D 마을을 열 수 없어요. 다시 연결해 보세요.';
  $('saved').textContent='마을 연결 안 됨';
  $('actions').replaceChildren(button('다시 연결',()=>location.reload(),{primary:true}));
  throw error;
 }
}
const scene=sceneOrExplain();
// A single instanced display keeps the four families' portions visible by Momo.
const fairBaskets=new T.Group();
const basketSpot=scene.point('r0');
fairBaskets.position.set(basketSpot.x-1.55,basketSpot.y+.03,basketSpot.z+.18);
fairBaskets.rotation.y=.25;
const wicker=new T.InstancedMesh(new T.CylinderGeometry(.25,.18,.22,12),new T.MeshStandardMaterial({color:0xb98951}),4);
const nuts=new T.InstancedMesh(new T.SphereGeometry(.068,8,6),new T.MeshStandardMaterial({color:0xc98745}),24);
const caps=new T.InstancedMesh(new T.SphereGeometry(.071,8,5,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:0x735337}),24);
fairBaskets.add(wicker,nuts,caps);scene.world.scene.add(fairBaskets);
function displayPortions(){
 const pose=new T.Object3D();let next=0;
 state.baskets.forEach((n,i)=>{
  const x=(i%2)*.58,z=Math.floor(i/2)*.58;
  pose.position.set(x,.13,z);pose.updateMatrix();wicker.setMatrixAt(i,pose.matrix);
  for(let j=0;j<n;j++){
   const ring=j%5,angle=ring*Math.PI*2/5;
   pose.position.set(x+Math.cos(angle)*.13,.26+Math.floor(j/5)*.095,z+Math.sin(angle)*.13);
   pose.updateMatrix();nuts.setMatrixAt(next,pose.matrix);
   pose.position.y+=.024;pose.updateMatrix();caps.setMatrixAt(next++,pose.matrix);
  }
 });
 for(const mesh of [wicker,nuts,caps]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
}
displayPortions();
const sampleBaskets=new T.Group();
sampleBaskets.name='momo-sample-baskets';
sampleBaskets.position.set(basketSpot.x+.78,basketSpot.y+.03,basketSpot.z+.26);
sampleBaskets.rotation.y=.58;
const sampleTray=new T.Mesh(new T.BoxGeometry(1.08,.045,.46),new T.MeshStandardMaterial({color:0xe6d3a7,roughness:.95}));
sampleTray.position.y=.022;
const sampleWicker=new T.InstancedMesh(wicker.geometry,wicker.material,2);
const sampleRims=new T.InstancedMesh(new T.CylinderGeometry(.225,.225,.032,12),new T.MeshStandardMaterial({color:0x8f6639,roughness:.9}),2);
const sampleNuts=new T.InstancedMesh(new T.SphereGeometry(.078,10,7),nuts.material,6);
const sampleCaps=new T.InstancedMesh(new T.SphereGeometry(.082,10,5,0,Math.PI*2,0,Math.PI/2),caps.material,6);
{
 const pose=new T.Object3D();
 let next=0;
 [4,2].forEach((count,index)=>{
  const x=index?.26:-.26;
  setInstance(sampleWicker,index,x,.135);
  setInstance(sampleRims,index,x,.22);
  for(let j=0;j<count;j++){
   const offset=j%2?.018:-.018;
   const height=.255+j*.128;
   setInstance(sampleNuts,next,x+offset,height);
   setInstance(sampleCaps,next++,x+offset,height+.026);
  }
 });
 function setInstance(mesh,index,x,y){
  pose.position.set(x,y,0);
  pose.updateMatrix();
  mesh.setMatrixAt(index,pose.matrix);
 }
}
sampleBaskets.add(sampleTray,sampleWicker,sampleRims,sampleNuts,sampleCaps);
scene.world.scene.add(sampleBaskets);
let message='',storyMoved=false,lastMove=null,basketTouched=state.baskets.some((n,i)=>n!==original[i])||Boolean(state.history?.length),drag=null,lastBasketPointerUp=-Infinity,worldTap=null;
const dragNut=make('span','nut drag-nut');dragNut.hidden=true;dialog.append(dragNut);

function renderPin(destination,near){
 const seal=make('span','pin-seal');seal.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+(near?'m4 12 5 5 11-12':'M5 21V3h13l-3 4 3 4H5')+'"/></svg>';seal.setAttribute('aria-hidden','true');
 const label=make('span','pin-label',places[destination]);
 label.append(make('small','',near?'눌러서 활동 열기':'눌러서 걸어가기'));
 pin.replaceChildren(seal,label);
 pin.classList.toggle('ready',near);
}
function renderWorld(){
 displayPortions();
 const destination=stop(),near=scene.near(destination),done=state.stage===7;
 scene.walk(destination);
 $('task').classList.toggle('first-fair',state.stage===0);
 $('eyebrow').textContent=done?'잔치 준비 완료':places[destination];
 $('title').textContent=titles[state.stage];
 $('hint').textContent=state.stage===0?'네 집에 도토리를 고르게 나눠 줄래?':near&&!done?'도착했어요. 바로 시작해 볼까요?':hints[state.stage];
 $('actions').replaceChildren(button(near||done?'활동 열기':places[destination]+' 쪽으로 걷기',go,{primary:true}));
 renderPin(destination,near);
 pin.hidden=done;
 $('festivalLights').hidden=!done;
}
function go(){
 if(state.stage===7||scene.near(stop()))open();
 else scene.travel(stop());
}
function syncAnswerView(){
 if(!dialog.open||state.stage!==5)return;
 const form=panel.querySelector('.answer-row');
 if(!form)return;
 if(dialog.scrollHeight<=dialog.clientHeight+1){dialog.scrollTop=0;return;}
 const feedback=panel.querySelector('.message');
 const target=feedback?.textContent?feedback:form;
 const dr=dialog.getBoundingClientRect(),tr=target.getBoundingClientRect(),fr=form.getBoundingClientRect(),pad=14;
 if(tr.bottom>dr.bottom-pad)dialog.scrollTop+=tr.bottom-(dr.bottom-pad);
 else if(fr.top<dr.top+pad)dialog.scrollTop-=dr.top+pad-fr.top;
}
function syncViewport(){
 if(window.visualViewport)document.documentElement.style.setProperty('--vvh',Math.round(visualViewport.height)+'px');
 syncAnswerView();
}
function open(){
 if(state.stage<7&&!scene.near(stop()))return;
 state.resumeStop=stop();save();
 scene.stop();scene.pause(true);message='';storyMoved=false;lastMove=null;
 dialog.classList.remove('festival-menu');
 renderPanel();if(!dialog.open)dialog.showModal();
 syncViewport();requestAnimationFrame(syncAnswerView);
}
function advance(stage){
 const previousStop=stop();
 state.stage=stage;state.picked=null;message='';storyMoved=false;lastMove=null;
 state.resumeStop=stage===7?'H':stop()!==previousStop?previousStop:stop();
 save();renderWorld();
 if(stage===1||stage===4||stage===5){dialog.close();return;}
 dialog.scrollTop=0;
 renderPanel();
}
function update(note=''){
 message=note;
 save();
 renderPanel();
 announce(note);
}
function board(cls=''){const area=make('div','board-surface '+cls);panel.append(area);return area;}
function actions(...children){const row=make('div','board-actions');row.append(...children);panel.append(row);return row;}
function explain(text){panel.append(make('p','',text));}
function momoFrame(cls){
 const wrap=make('div',cls),momo=make('img');
 momo.src='assets/resident-0.png';momo.alt='모모';wrap.append(momo);
 return wrap;
}
function acornStory(text, compact=false){
 const story=make('div','acorn-story'+(compact?' compact':''));
 const image=make('img');
 image.src='assets/momo-acorn-fair.webp';
 image.alt='모모가 잔치 바구니 곁에서 도토리 한 알을 들어 보여요.';
 story.append(image,make('p','',text));
 return story;
}
function buildHouseSummary(solved=false){
 const summary=make('div','record-summary');
 [...records,solved?11:null].forEach((n,i)=>{
  const isFourth=i===3;
  const cls='house-card'+(n===null?' unknown':isFourth?' restored-lit':'');
  const label=n===null?'4번 집 (비에 번짐)':(i+1)+'번 집';
  const card=make('div',cls);
  const lamp=make('img','house-lamp'+(n===null?' dim':''));
  lamp.src='assets/gift-polish/lantern.webp';lamp.alt='';
  card.append(lamp,make('span','',label),make('strong','',n===null?'? 개':n+'개'));
  if(solved&&isFourth)card.append(make('span','lit-badge','마지막 등불 켜짐'));
  summary.append(card);
 });
 return summary;
}
function makeStamp(kind){
 const s=make('span','postcard-stamp');s.setAttribute('aria-hidden','true');
 if(kind==='nut')s.append(make('span','nut'));
 else if(kind==='ring')s.append(make('i','ring'));
 else if(kind==='bars'){const b=make('span','stamp-bars');b.append(make('i'),make('i'));s.append(b);}
 else{const img=make('img');img.src='assets/gift-polish/lantern.webp';img.alt='';s.append(img);}
 return s;
}
function buildPostcard(){
 const wrap=make('section','postcard');
 wrap.setAttribute('aria-label','평균 잔치 기념 엽서');
 const head=make('div','postcard-head');
 head.append(make('span','postcard-title','✉ 평균 잔치 기념 엽서'),make('span','postcard-postmark','네 집의 불빛'));
 const grid=make('div','postcard-grid');
 for(const [kind,title,value]of [
  ['nut','도토리 도장 · 고르게 하기','8·6·4·6개 → 평균 6개 (합 24개)'],
  ['ring','고리 도장 · 모아 4등분','합 20개 ÷ 4 = 평균 5개'],
  ['bars','막대 도장 · 공평한 비교','참나무 평균 8점 > 단풍나무 7점'],
  ['lantern','등불 도장 · 지워진 기록','전체 40개 − 29개 = 11개']
 ]){
  const item=make('div','postcard-item'),body=make('div','postcard-copy',title);
  body.append(make('strong','',value));item.append(makeStamp(kind),body);grid.append(item);
 }
 wrap.append(head,grid);
 return wrap;
}
function resetFestival(){
 state=initial();message='';storyMoved=false;lastMove=null;basketTouched=false;
 save();dialog.close();
 scene.setIsland('main','start');
 renderWorld();announce('모모의 우편함 앞부터 다시 시작해요.');
}
function buildStorySample(){
 const leftCount=storyMoved?3:4,rightCount=storyMoved?3:2;
 const sample=button('',()=>{
  storyMoved=!storyMoved;
  message=storyMoved?'한 알을 옮기니 두 바구니에 세 알씩 담겼어요.':'처음 담긴 두 무더기로 되돌렸어요. 다시 눌러 한 알을 옮겨 봐요.';
  renderPanel();
  announce(message);
 },{cls:'story-sample'});
 sample.id='storySample';
 sample.dataset.moved=String(storyMoved);
 sample.dataset.counts=leftCount+','+rightCount;
 sample.setAttribute('aria-pressed',String(storyMoved));
 sample.setAttribute('aria-label',storyMoved?'축제 도토리 바구니: 한 알이 옮겨져 왼쪽 무더기는 줄고 오른쪽 무더기는 늘었어요':'축제 도토리 바구니: 눌러서 도토리 한 알을 옆 바구니로 옮겨 봐요');

 const head=make('span','sample-head'),garland=make('span','sample-garland');
 garland.setAttribute('aria-hidden','true');
 const lamp=make('img','sample-lamp');lamp.src='assets/gift-polish/lantern.webp';lamp.alt='';
 garland.append(lamp);
 for(let k=0;k<4;k++){const f=make('i','bunting-flag');f.dataset.tint=k;garland.append(f);}
 head.append(garland,make('span','sample-cue',storyMoved?'같은 높이!':'한 알 옮겨 봐'));

 const stageRow=make('span','sample-stage');
 const makePile=(role,count,ghostTop,targetTop,landedTop,tagCls)=>{
  const pile=make('span','sample-pile '+role),stack=make('span','sample-stack');
  pile.dataset.pile=role;pile.dataset.count=String(count);
  for(let j=0;j<count;j++){
   const cls=['nut'];
   if(j===count-1)cls.push('top-nut');
   if(!storyMoved&&role==='from'&&j===count-1)cls.push('lifted');
   if(landedTop&&j===count-1)cls.push('moved-nut','just-landed');
   stack.append(make('span',cls.join(' ')));
  }
  if(ghostTop)stack.append(make('span','nut ghost-nut'));
  if(targetTop)stack.append(make('span','nut target-nut'));
  pile.append(stack,make('span','basket-rim sample-rim'),make('span','basket-tag '+tagCls,count+'알'));
  return pile;
 };
 const fromPile=makePile('from',leftCount,storyMoved,false,false,storyMoved?'diff':'');
 const bridge=make('span','sample-bridge'+(storyMoved?' moved':''));bridge.setAttribute('aria-hidden','true');
 const bridgeMotion=make('span','sample-transfer');bridgeMotion.append(make('span','nut'),make('b','','➜'));
 bridge.append(bridgeMotion,make('small','',storyMoved?'한 알 옮겨짐':'한 알 옮기기'));
 const toPile=makePile('to',rightCount,false,!storyMoved,storyMoved,storyMoved?'grew':'');
 stageRow.append(fromPile,bridge,toPile);
 sample.replaceChildren(head,stageRow);
 return sample;
}

// 미션 상단 이야기 그림(2026-12-08 코덱스 제작). 그림 안에는 글자·숫자가 없다. [파일, 대체 글, 세로 위치]
const STORY_ART={
 3:['story-rings.webp','모모가 작업대에서 바구니 네 개와 나무 고리를 정리하는 그림','38%'],
 4:['story-teams.webp','잔치 마당에서 두 팀 친구들이 고리 던지기를 하는 그림','40%'],
 5:['story-lantern-record.webp','비 갠 선착장에 켜진 등불 셋과 꺼진 등불 하나가 있는 그림','25%'],
 7:['ending-festival.webp','선착장에 등불 네 개가 켜지고 친구들이 함께 기뻐하는 그림','62%']
};
function storyArt(stage){
 const [file,alt,pos]=STORY_ART[stage],art=make('img','mission-art'+(stage===7?' ending':stage===5?' tight':''));
 art.src='assets/'+file;art.alt=alt;art.style.objectPosition='center '+pos;
 art.addEventListener('error',()=>art.remove());
 panel.append(art);
}
function renderPanel(){
 const stage=state.stage;
 const prevInput=stage===5?panel.querySelector('.answer-row input'):null;
 const keepFocus=!!prevInput&&document.activeElement===prevInput;
 const caret=keepFocus?(prevInput.selectionStart??prevInput.value.length):0;
 panel.replaceChildren(make('p','panel-kicker',places[stop()]),make('h2','',titles[stage]));
 panel.lastChild.id='panelTitle';
 if(STORY_ART[stage])storyArt(stage);
 if(stage===0){
  panel.append(acornStory('“네 집이 함께 먹을 거야. 도토리를 고르게 나눠 줄래?”'),buildStorySample());
  actions(button('모모의 부탁 받기',()=>advance(1),{primary:true}));
 }else if(stage<=2)renderBaskets(stage===2);
 else if(stage===3)renderRings();
 else if(stage===4)renderTeams();
 else if(stage===5)renderLanternRecord();
 else if(stage===6){
  const topBoard=board();topBoard.append(buildHouseSummary(true));
  panel.append(buildPostcard());
  explain('4번 집 기록이 11개로 채워지고 마지막 등불이 켜졌어요! 도토리를 옮겨도 전체가 그대로인 까닭은 뭘까요?');
  const rightBtn=button('도토리를 더하거나 빼지 않았어요',()=>{state.reflection=true;update('맞아요. 담긴 자리가 바뀌어도 전체 24개는 같아요.');},{cls:'choice-btn'});
  rightBtn.setAttribute('aria-pressed',String(state.reflection));
  const distractorBtn=button('바구니 높이가 같아졌어요',()=>update('높이는 같아졌어요. 도토리 자체를 더하거나 뺐는지도 떠올려 봐요.'),{cls:'choice-btn'});
  distractorBtn.setAttribute('aria-pressed','false');
  actions(rightBtn,distractorBtn);
  actions(button('등불 켜기',()=>{advance(7);dialog.close();},{primary:true,disabled:!state.reflection}));
 }else{
  const view=make('div','ending-scene'),lanterns=make('div','ending-lanterns');
  [9,12,8,11].forEach((cnt,i)=>{
   const col=make('span','ending-house'+(i===3?' restored':'')),img=make('img','ending-lantern');
   img.src='assets/gift-polish/lantern.webp';img.alt='';
   col.append(img,make('b','',(i+1)+'번 집 · '+cnt+'개'));lanterns.append(col);
  });
  view.append(lanterns);
  panel.append(view,buildPostcard());
  explain('모모 “네 집의 불빛을 모두 찾았어. 이제 잔치를 열자!”');
  actions(button('마을에서 등불 보기',()=>dialog.close(),{primary:true}),button('처음부터 다시 하기',confirmRestart));
 }
 const feedback=make('p','message'+(stage===1&&lastMove?.widened?' warn':''),message);feedback.setAttribute('role','status');panel.append(feedback);
 if(keepFocus){
  const nextInput=panel.querySelector('.answer-row input');
  if(nextInput){
   nextInput.focus({preventScroll:true});
   const pos=Math.min(caret,nextInput.value.length);
   nextInput.setSelectionRange(pos,pos);
  }
 }
 syncAnswerView();
}

function transfer(from,to){
 if(from===to||state.baskets[from]===0)return;
 const prevFrom=state.baskets[from],prevTo=state.baskets[to],widened=prevFrom<=prevTo;
 state.history=[...(state.history||[]),[...state.baskets]].slice(-16);
 state.undo=state.history.at(-1);
 state.baskets[from]--;state.baskets[to]++;state.picked=null;
 basketTouched=true;lastMove={from,to,widened,flash:!widened};
 const even=state.baskets.every(n=>n===6);
 update(even
  ?'네 바구니 높이가 같아졌어요!'
  :widened
   ?'두 바구니의 높이 차이가 커졌어요. 다시 옮겨 볼까요?'
   :(from+1)+'번에서 '+(to+1)+'번으로 한 알 옮겼어요.');
}
function tapBasket(index){
 if(state.picked===null){
  if(state.baskets[index]>0){
   state.picked=index;lastMove=null;
   update('한 알을 집었어요. 놓을 바구니를 눌러요.');
  }
 }else if(state.picked===index){
  state.picked=null;lastMove=null;update('선택을 취소했어요. 옮길 바구니를 다시 골라요.');
 }else transfer(state.picked,index);
}
function undoBasket(){
 if(!state.history?.length&&!state.undo)return;
 const prev=state.history?.length?state.history.pop():state.undo;
 state.baskets=[...prev];state.undo=state.history?.at(-1)||null;state.picked=null;
 basketTouched=true;lastMove=null;
 update('한 알이 제자리로 돌아왔어요.');
}
function renderBaskets(review){
 const even=state.baskets.every(n=>n===6),total=sum(state.baskets),activeMove=!review&&state.picked===null?lastMove:null;
 const flashPair=Boolean(activeMove?.flash);
 if(flashPair)activeMove.flash=false;
 if(review)explain('처음에 평균(6개)보다 많았던 바구니와 적었던 바구니를 짚어 봐요.');
 else panel.append(acornStory('도토리 한 알을 집어 다른 바구니에 놓아 봐.',true));
 if(review){
  const legend=make('div','legend-row');
  const m=make('span','legend-chip'),ml=make('i','legend-line');m.append(ml,'초록 실선: 고른 높이 6개');
  const g=make('span','legend-chip'),gl=make('i','legend-line dashed');g.append(gl,'보라 점선: 옮기기 전 높이');
  legend.append(m,g);panel.append(legend);
 }
 const totalBar=make('div','clue-note basket-total'+(activeMove?.widened?' uneven':''));
 totalBar.id='basketTotal';
 totalBar.dataset.total=String(total);
 totalBar.append(
  make('span','basket-sum','네 바구니 합계: '+state.baskets.join(' + ')+' = '+total+'개'),
  make('span','total-badge',(review||basketTouched)?'옮겨도 전체 '+total+'개 그대로':'처음 전체 '+total+'개')
 );
 panel.append(totalBar);
 const area=board('basket-grid harvest-board');
 state.baskets.forEach((count,i)=>{
  const b=button((i+1)+'번',()=>{if(review)compareBasket(i);else tapBasket(i);},{touch:review});
  b.className='basket';b.dataset.basket=i;b.setAttribute('aria-label',(i+1)+'번 바구니, '+count+'개');
  if(!review){
   b.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')e.preventDefault();});
   if(state.picked!==null&&state.picked!==i)b.dataset.dropReady='true';
   else if(state.picked===null&&!even&&count>0)b.dataset.canPick='true';
   if(activeMove?.from===i){b.dataset.moveRole='from';b.dataset.moveNote='−1개';}
   else if(activeMove?.to===i){
    b.dataset.moveRole='to';b.dataset.moveNote=activeMove.widened?'더 높아짐':'+1개';
    if(activeMove.widened)b.dataset.uneven='true';
   }
   if(flashPair&&b.dataset.moveRole)b.dataset.justMoved=b.dataset.moveRole;
  }
  b.setAttribute('aria-pressed',String(review?state.above===i||state.below===i:state.picked===i));
  const stack=make('span','stack');
  for(let j=0;j<count;j++){
   const cls=['nut'];
   if(!review&&j===count-1){
    cls.push('top-nut');
    if(state.picked===i)cls.push('lifted');
    if(activeMove?.to===i)cls.push(activeMove.widened?'warn-nut':'moved-nut','just-landed');
   }
   if(review&&original[i]<6&&j>=original[i])cls.push('moved-nut');
   stack.append(make('span',cls.join(' ')));
  }
  if(activeMove?.from===i)stack.append(make('span','nut-slot'));
  if(review){
   for(let j=count;j<original[i];j++)stack.append(make('span','nut ghost-nut'));
   for(const [cls,n] of [['ghost',original[i]],['mean',6]]){
    const line=make('span',cls);line.style.bottom='calc('+n+' * var(--nut-size))';stack.append(line);
   }
  }
  const tag=review?(state.above===i?make('span','basket-tag diff','2개 더 많음'):state.below===i?make('span','basket-tag diff','2개 더 적음'):make('span','basket-tag','처음 '+original[i]+'개')):make('span','basket-rim');
  b.replaceChildren(stack,tag,make('small','',(i+1)+'번'),make('strong','',count+'개'));
  area.append(b);
 });
 if(flashPair)setTimeout(()=>area.querySelectorAll('[data-just-moved]').forEach(el=>delete el.dataset.justMoved),420);
 if(review){
  actions(button('고리 작업 시작',()=>advance(3),{primary:true,disabled:state.above===null||state.below===null}));
 }else{
  actions(button('한 번 되돌리기',undoBasket,{disabled:!state.undo&&!state.history?.length,cls:activeMove?.widened?'undo-suggest':''}),
   button('처음 높이와 비교',()=>advance(2),{primary:true,disabled:!even}));
 }
}
function compareBasket(i){
 if(original[i]>6){
  state.above=i;
  update(state.below!==null?'넘친 2개를 옮겨 고르게 한 수 6개가 평균이에요. 전체 24개는 그대로예요.':'1번 바구니는 평균 6개보다 2개 더 많았어요. 이제 더 적었던 바구니를 짚어요.');
 }else if(original[i]<6){
  state.below=i;
  update(state.above!==null?'넘친 2개를 옮겨 고르게 한 수 6개가 평균이에요. 전체 24개는 그대로예요.':'3번 바구니는 평균 6개보다 2개 더 적었어요. 이제 더 많았던 바구니를 짚어요.');
 }else{
  update(state.above===null?'보라 점선이 초록 평균선보다 높거나 낮은 바구니를 찾아요.':'평균 6개보다 더 적었던 바구니를 찾아요.');
 }
}

function ringGroup(count){
 const g=make('span','strip-rings');for(let j=0;j<count;j++)g.append(make('i','ring'));
 g.setAttribute('aria-hidden','true');return g;
}
function renderRings(){
 explain(state.split?'처음에 5개인 칸은 없었지만 고리 수의 평균은 5개예요.':'고리띠를 눌러 작업대에 한 줄로 이어요.');
 const area=board('ring-workbench'),tray=make('div','basket-grid'),rail=make('div',state.split?'rail':'rail joined');
 if(state.split){
  const bunting=make('div','bunting-row');bunting.setAttribute('aria-hidden','true');
  for(let k=0;k<8;k++){const f=make('i','bunting-flag');f.dataset.tint=k%4;bunting.append(f);}
  area.append(bunting);
 }
 rings.forEach((n,i)=>{
  const order=state.strips.indexOf(i),used=order!==-1;
  const b=button(n+'개',()=>{state.strips.push(i);update();},{disabled:used});
  b.className='strip'+(used?' used':'');b.dataset.tint=i;b.append(ringGroup(n));tray.append(b);
  if(!state.split)b.append(make('span','strip-cue',used?`${order+1}번째 붙임`:'↓ 톡 눌러 붙이기'));
 });
 if(state.split){
  for(let i=0;i<4;i++){
   const n=sum(rings)/4,cell=make('span','rail-cell filled','4등분 · '+n+'개');
   cell.append(ringGroup(n));rail.append(cell);
  }
 }else{
  let total=0;const bandWrap=make('div','joined-strip');
  for(const idx of state.strips){
   const n=rings[idx];total+=n;
   const seg=make('span','joined-band',n+'개');seg.dataset.tint=idx;seg.append(ringGroup(n));bandWrap.append(seg);
  }
  if(state.strips.length<rings.length){
   bandWrap.append(make('span','rail-slot is-next',state.strips.length?'다음 띠는 여기에':'여기에 이어 붙여요'));
  }
  rail.append(bandWrap);
  if(state.strips.length)rail.append(make('span','joined-total',state.strips.length===4?'이어 붙인 고리 수의 합: 모두 20개':'이어 붙인 고리: '+total+'개 ('+state.strips.length+'/4띠)'));
 }
 area.append(tray,rail);
 if(state.strips.length===4)panel.append(make('p','equation',state.split?'20 ÷ 4 = 5개':'7 + 4 + 6 + 3 = 20개'));
 if(state.split){
  actions(button('잔치 마당으로',()=>advance(4),{primary:true}));
 }else{
  const row=[button('네 칸에 나누기',()=>{state.split=true;update('합 20개를 바구니 수 4로 나누어 4등분하면 평균은 5개예요.');},{primary:true,disabled:state.strips.length!==4})];
  if(state.strips.length>0)row.unshift(button('띠 다시 놓기',()=>{state.strips=[];update('종이띠를 처음 자리로 되돌렸어요.');}));
  actions(...row);
 }
}

// 정답을 고른 직후 확인 문구를 보여 준 뒤 다음 장소로 넘어간다(저장하지 않는 화면 상태).
let teamRight=false;
function renderTeams(){
 explain('“한 명당 평균 점수가 더 높은 팀은?” 참가 인원수가 다른 두 팀의 점수를 공평하게 비교해요.');
 const area=board('teams');
 teams.forEach((team,i)=>{
  const box=make('div','team'+(state.teamHint?' compare-focus':'')),head=make('div','team-head'),cards=make('div','team-cards'),perPerson=sum(team.scores)/team.scores.length;
  head.append(make('h3','',team.name),make('span','team-count','참가 '+team.scores.length+'명'));
  team.scores.forEach((score,idx)=>{
   const card=make('span','');card.append(make('small','',(idx+1)+'번'),score+'점');cards.append(card);
  });
  box.append(head,cards,make('p','team-sum',team.scores.length+'명 합계 · 총 '+sum(team.scores)+'점'));
  if(state.compared.includes(i)){
   const wrap=make('div','team-meter-wrap'),meter=make('div','team-meter'),fill=make('i'),share=make('div','team-share');
   fill.style.width=perPerson*10+'%';meter.append(fill);
   share.append(make('span','',sum(team.scores)+' ÷ '+team.scores.length),make('strong','','평균 '+perPerson+'점 (한 명당 '+perPerson+'점)'));
   wrap.append(meter,share);box.append(wrap);
  }else box.append(button('한 명 몫 보기',()=>{state.compared.push(i);update(state.compared.length===2?'두 팀의 한 사람 몫(평균) 막대 길이를 비교해 골라요.':'다른 팀의 한 명 몫도 확인해요.');}));
  area.append(box);
 });
 if(state.compared.length<2)teamRight=false;
 if(teamRight){actions(button('바다 선착장으로 가기',()=>{teamRight=false;advance(5);},{primary:true}));return;}
 if(state.compared.length===2){
  actions(...teams.map((team,i)=>button(team.name,()=>{
   if(i===0){state.teamHint=false;teamRight=true;update('맞았어요! 참나무 팀은 한 명당 8점, 단풍나무 팀은 한 명당 7점이에요.');}
   else{state.teamHint=true;update('단풍나무 팀은 참가 인원수가 4명이라 총점이 28점이에요. 참가자 카드 수와 한 사람 몫 막대 8점·7점을 다시 비교해요.');}
  },{primary:false})));
 }
}

function renderLanternRecord(){
 const clue=make('div','clue-note');
 clue.append(make('span','','도토리·고리 도장 단서 · 평균 10개 × 4집으로 전체를 먼저 구해요'),make('span','','네 집 평균 10개'));
 const summary=buildHouseSummary(false);
 if(state.bands<4)explain('한 집에 10개씩 놓아요. 네 집 평균이 10개일 때 전체 등불 수를 먼저 구해요.');
 else if(state.known.length<3)explain('전체는 40개예요. 비에 젖지 않은 1~3번 집 기록(9·12·8개)을 눌러 옮겨요.');
 else explain('빈집 기록을 적어요. 전체 40개에서 세 집 합 29개를 빼면 4번 집은 몇 개일까요?');

 const area=board();area.append(clue,summary);
 const slots=make('div','record-grid');
 for(let i=0;i<4;i++){
  if(i<state.bands){
   slots.append(make('span','rail-cell filled',(i+1)+'번째 집 · 평균 10개'));
  }else if(state.bands<4){
   const sb=button((i+1)+'번째 집 · 빈 칸',()=>{state.bands++;update(state.bands===4?'네 집 평균 10개씩, 전체는 40개예요.':'10개씩 '+state.bands+'집 = '+(state.bands*10)+'개');},{cls:'slot-btn'});
   slots.append(sb);
  }
 }
 area.append(slots);
 if(state.bands<4){
  actions(button('평균 10개 띠 놓기',()=>{state.bands++;update(state.bands===4?'네 집 평균 10개씩, 전체는 40개예요.':'10개씩 '+state.bands+'집 = '+(state.bands*10)+'개');},{primary:true}));
  return;
 }
 area.append(make('p','equation','10 × 4 = 40개'));
 const known=make('div','record-grid');
 records.forEach((n,i)=>{
  const used=state.known.includes(i),b=button(n+'개',()=>{state.known.push(i);update(state.known.length===3?'세 집을 합하면 29개예요. 이제 빈집 기록을 적어요.':'알고 있는 다른 집 기록도 눌러요.');},{disabled:used});
  b.className='record'+(used?' used':'');known.append(b);
 });
 known.append(make('span','rail-cell','4번 집 · ? 개'));area.append(known);
 if(state.known.length!==3)return;

 const knownSum=sum(records),wrongTotal=state.wrongAnswer===null?null:knownSum+state.wrongAnswer;
 const bars=make('div','compare-bars');
 if(wrongTotal!==null&&wrongTotal<40){
  const head=make('div','shortfall-head');
  head.append(make('span','','전체 40개 막대에서 '+(40-wrongTotal)+'개 모자라요'),make('span','','합 '+wrongTotal+'개 / 목표 40개'));
  bars.append(head);
 }
 const goalRow=make('div','bar-row'),goalTrack=make('div','bar-track'),goalFill=make('span','bar-fill');
 const scale=Math.max(40,wrongTotal||40);
 goalFill.style.width=(40/scale*100)+'%';goalTrack.append(goalFill);
 goalRow.append(make('span','','전체 목표'),goalTrack,make('span','','40개'));
 const curRow=make('div','bar-row'),curTrack=make('div','bar-track');
 if(wrongTotal!==null&&wrongTotal<40){
  const missing=40-wrongTotal;
  const knownFill=make('span','bar-fill known muted');knownFill.style.width=(knownSum/40*100)+'%';curTrack.append(knownFill);
  if(state.wrongAnswer>0){
   const entered=make('span','bar-fill entered');entered.style.width=(state.wrongAnswer/40*100)+'%';curTrack.append(entered);
  }
  const short=make('span','bar-fill wrong shortfall');short.style.width=(missing/40*100)+'%';curTrack.append(short);
  curRow.append(make('span','','모자란 칸'),curTrack,make('span','',missing+'개 부족'));
 }else if(wrongTotal!==null){
  const knownFill=make('span','bar-fill known muted');knownFill.style.width=(knownSum/scale*100)+'%';curTrack.append(knownFill);
  const extra=make('span','bar-fill wrong');extra.style.width=(state.wrongAnswer/scale*100)+'%';curTrack.append(extra);
  curRow.append(make('span','','지금 합계'),curTrack,make('span','',wrongTotal+'개'));
 }else{
  const knownFill=make('span','bar-fill known');knownFill.style.width=(knownSum/40*100)+'%';curTrack.append(knownFill);
  const gap=make('span','bar-fill gap');gap.style.width=((40-knownSum)/40*100)+'%';curTrack.append(gap);
  curRow.append(make('span','','세 집 29개'),curTrack,make('span','','+ ?개'));
 }
 bars.append(goalRow,curRow);area.append(bars);

 const form=make('form','answer-row'),input=make('input');
 input.type='text';input.inputMode='numeric';input.maxLength=3;input.placeholder='?';input.value=state.answer;
 input.setAttribute('aria-label','빠진 집의 등불 수');
 input.addEventListener('focus',()=>requestAnimationFrame(syncAnswerView));
 input.addEventListener('input',()=>{state.answer=input.value;state.wrongAnswer=null;save();syncAnswerView();});
 const submit=button('기록 확인',()=>form.requestSubmit(),{primary:true});
 submit.addEventListener('pointerdown',e=>e.preventDefault());
 form.append(input,make('span','','개'),submit);
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const trimmed=input.value.trim();
  if(!/^\d+$/.test(trimmed)){update('등불 수를 숫자로 써요.');return;}
  const answer=Number(trimmed);
  if(knownSum+answer===40){state.wrongAnswer=null;advance(6);return;}
  state.wrongAnswer=answer;
  if(answer===0)update('빈칸을 0개로 두면 합이 29개예요. 40개 막대에서 모자란 11칸을 먼저 확인해 봐요.');
  else if(knownSum+answer<40)update('세 집과 합치면 '+(knownSum+answer)+'개예요. 40개 막대에서 모자란 '+(40-(knownSum+answer))+'칸을 보고 다시 적어 봐요.');
  else update('세 집과 합치면 '+(knownSum+answer)+'개예요. 전체 목표 40개보다 '+(knownSum+answer-40)+'개 더 많아요.');
 });
 panel.append(form);
}

function confirmRestart(){
 const existing=panel.querySelector('.confirm-box');
 if(existing){existing.remove();return;}
 const box=make('div','confirm-box');
 box.append(make('p','','지금 진행을 지우고 모모의 부탁부터 다시 시작할까요?'));
 const row=make('div','board-actions');
 row.append(button('계속 이어하기',()=>box.remove(),{primary:true}),button('처음부터 시작',resetFestival));
 box.append(row);panel.append(box);
}
function openMenu(){
 scene.stop();scene.pause(true);
 dialog.classList.add('festival-menu');
 panel.replaceChildren(make('p','panel-kicker','도토리마을 평균 잔치'),make('h2','','평균 잔치 메뉴'));
 panel.lastChild.id='panelTitle';
 const stepIndex=state.stage===0?0:state.stage<=3?1:state.stage===4?2:3;
 const stepper=make('div','menu-steps');
 ['1. 우편함','2. 작업대','3. 잔치 마당','4. 선착장'].forEach((label,i)=>{
  const cls=state.stage===7||i<stepIndex?'menu-step done':i===stepIndex?'menu-step current':'menu-step';
  stepper.append(make('span',cls,label));
 });
 panel.append(stepper);
 explain(state.stage===7?'네 집의 등불이 모두 켜졌어요. 자유롭게 마을을 산책하거나 다시 볼 수 있어요.':'지금 곳: '+places[stop()]+' · '+titles[state.stage]);
 const mainRow=[button('마을로 돌아가기',()=>dialog.close(),{primary:true})];
 if(state.stage===7)mainRow.push(button('등불 장면 다시 보기',open));
 actions(...mainRow);
 actions(button('내 위치 보기',()=>{scene.follow();dialog.close();}),button('마을 전체 보기',()=>{scene.overview();dialog.close();}));
 if(state.stage>0)actions(button('처음부터 다시 하기',confirmRestart));
 if(!dialog.open)dialog.showModal();
}

pin.onclick=go;$('follow').onclick=()=>scene.follow();
$('close').onclick=()=>dialog.close();
$('menu').onclick=openMenu;
dialog.addEventListener('cancel',e=>{
 if(state.stage===1&&state.picked!==null){e.preventDefault();state.picked=null;lastMove=null;update('선택을 취소했어요.');}
});
dialog.addEventListener('close',()=>{
 drag=null;dragNut.hidden=true;dialog.classList.remove('festival-menu');
 dialog.scrollTop=0;scene.pause(false);renderWorld();
});

worldCanvas.addEventListener('pointerdown',e=>{
 if(dialog.open||!e.isPrimary||e.button!==0)return;
 worldTap={id:e.pointerId,x:e.clientX,y:e.clientY};
});
worldCanvas.addEventListener('pointerup',e=>{
 if(worldTap?.id!==e.pointerId)return;
 const tap=worldTap;worldTap=null;
 if(dialog.open||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)return;
 const target=stop(),p=scene.project(target),q=scene.point(target),foot=q?scene.world.screen(q):null;
 const span=foot?Math.max(86,foot.y-p.y+18):86,halfW=foot?Math.max(54,(foot.y-p.y)*.42):52;
 if(p&&Math.abs(e.clientX-p.x)<=halfW&&e.clientY>=p.y-18&&e.clientY<=p.y+span){
  if(state.stage===7||scene.near(target))open();
  else scene.travel(target);
 }
});

function clearDropHover(){
 panel.querySelectorAll('[data-drop-over]').forEach(el=>delete el.dataset.dropOver);
}
panel.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-basket]');
 if(state.stage!==1||!b||!e.isPrimary||e.button!==0)return;
 const index=Number(b.dataset.basket);
 if(state.picked===null&&state.baskets[index]===0)return;
 drag={id:e.pointerId,index,x:e.clientX,y:e.clientY,moved:false,leftBasket:false};
});
dialog.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-basket]');
 if(!over||Number(over.dataset.basket)!==drag.index)drag.leftBasket=true;
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8&&!drag.moved)return;
 if(state.baskets[drag.index]===0)return;
 drag.moved=true;dragNut.hidden=false;dragNut.style.left=e.clientX+'px';dragNut.style.top=e.clientY+'px';
 clearDropHover();
 if(over&&Number(over.dataset.basket)!==drag.index)over.dataset.dropOver='true';
});
function endDrag(e){
 if(drag?.id!==e.pointerId)return;
 const current=drag;drag=null;dragNut.hidden=true;clearDropHover();
 if(e.type!=='pointerup')return;
 lastBasketPointerUp=performance.now();
 const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-basket]');
 if(!to){
  if(current.moved&&state.picked!==null){state.picked=null;lastMove=null;update('바구니 밖에 놓아 선택을 취소했어요.');}
  return;
 }
 const index=Number(to.dataset.basket);
 if(index!==current.index){
  if(current.moved)transfer(current.index,index);
  else tapBasket(index);
 }else if(current.leftBasket){
  state.picked=null;lastMove=null;update('원래 바구니에 도로 놓았어요.');
 }else{
  tapBasket(index);
 }
}
dialog.addEventListener('pointerup',endDrag);dialog.addEventListener('pointercancel',endDrag);
// A handled pointer gesture can still produce a compatibility click after the board rerenders.
dialog.addEventListener('click',e=>{
 if(state.stage===1&&e.target.closest('[data-basket]')&&
    (e.pointerType||e.detail>0||performance.now()-lastBasketPointerUp<350)){
  e.stopImmediatePropagation();e.preventDefault();
 }
},true);

window.addEventListener('pagehide',save);
window.addEventListener('resize',syncViewport);
visualViewport?.addEventListener('resize',syncViewport);
syncViewport();

let lastMarkerUpdate=0;
const harborAnchor={x:0,y:0,z:0};
function track(now){
 if(!dialog.open&&now-lastMarkerUpdate>=33){
  lastMarkerUpdate=now;
  const p=scene.project(stop());
  if(p&&!pin.hidden){
   const blocks=[$('task'),$('movement'),document.querySelector('.brand'),document.querySelector('header nav')].map(e=>e.getBoundingClientRect());
   const next=placePin(p,pin.offsetWidth,pin.offsetHeight,{width:innerWidth,height:innerHeight},blocks);
   pin.style.left=Math.round(next.x)+'px';pin.style.top=Math.round(next.y)+'px';
   pin.classList.toggle('offscreen',next.shifted);
   pin.style.setProperty('--direction',Math.round(Math.atan2(p.y-innerHeight/2,p.x-innerWidth/2)*180/Math.PI)+'deg');
  }
  if(state.stage===7){
   const h=scene.point('H'),lights=$('festivalLights');
   if(h){
    harborAnchor.x=h.x+.05;harborAnchor.y=h.y+.55;harborAnchor.z=h.z+2.15;
    const lp=scene.world.screen(harborAnchor);
    lights.style.left=Math.round(lp.x)+'px';lights.style.top=Math.round(lp.y)+'px';
    lights.classList.toggle('offview',lp.x<-80||lp.x>innerWidth+80||lp.y<-60||lp.y>innerHeight+100);
   }
  }
 }
 requestAnimationFrame(track);
}
$('saved').textContent=state.stage?'하던 준비를 이어가요':'자동 저장';
const initialStop=Object.hasOwn(places,state.resumeStop)?state.resumeStop:(state.stage===7?'H':'start');
if(initialStop!=='start')scene.setIsland('main',initialStop);
renderWorld();requestAnimationFrame(track);
