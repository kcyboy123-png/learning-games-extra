// Spring seed-yard game core: ask a resident -> work with your hands at the yard -> the result stays in the village -> go back and tell them.
// The engine (scene.mjs and village/) is the box-net post office copy, unchanged. Everything here sits on top of it.
import {createScene,STOPS} from './scene.mjs';
import {placePin} from './pin-layout.mjs';
import {make,button} from './widgets.mjs';
import {mongsilPlayer,residentPicture} from './cast.mjs?v=soft-wool';
import {GAME} from './game.mjs';
import {FRIENDS} from './steps.mjs';

const $=id=>document.getElementById(id);
const dialog=$('dialog'),panel=$('dialogBody'),pin=$('stopPin');
// New places join the engine's stop table before the map is built, so trees stay clear of them.
Object.assign(STOPS,GAME.stops);
const PLACES={...GAME.places};
const LEGS=[{kind:'ask',stop:GAME.npc.stop},{kind:'work',stop:GAME.yard.stop},{kind:'report',stop:GAME.npc.stop},{kind:'done',stop:GAME.yard.stop}];
const STEPS=GAME.steps;
const fresh=()=>({leg:0,step:0,work:[],at:GAME.startStop||'start',draft:null});
export function restore(raw){
 try{
  const s=JSON.parse(raw);
  if(!Number.isInteger(s.leg)||s.leg<0||s.leg>=LEGS.length||!Array.isArray(s.work))return fresh();
  // Keep only finished steps whose saved result still makes sense; resume at the first missing one.
  const work=[];for(let i=0;i<STEPS.length;i++){if(s.work[i]!=null&&STEPS[i].valid(s.work[i]))work.push(s.work[i]);else break;}
  let leg=s.leg;if(leg>1&&work.length<STEPS.length)leg=1;
  const step=leg===1?Math.min(work.length,STEPS.length-1):0;
  // Older saves may name the resident's own stop; stand at the talk spot instead of on top of them.
  const spot=GAME.legacyAt?.[s.at]??s.at,at=typeof spot==='string'&&Object.hasOwn(STOPS,spot)?spot:'start';
  // Half-done work inside the current step: kept only for that step, each step checks its own fields.
  const d=s.draft,draft=leg===1&&d&&typeof d==='object'&&d.step===step&&d.data&&typeof d.data==='object'?d:null;
  return {leg,step,work,at,draft};
 }catch{return fresh();}
}
let state=fresh();
try{state=restore(localStorage.getItem(GAME.key));}catch{}
function save(){try{localStorage.setItem(GAME.key,JSON.stringify(state));$('saved').textContent='진행 저장됨';}catch{$('saved').textContent='이 브라우저에는 저장할 수 없어요';}}

let audio;
function chime(good=true){
 try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(good?660:240,t);if(good)o.frequency.setValueAtTime(880,t+.09);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.26);}catch{}
}

const scene=createScene($('world'),renderWorld);
mongsilPlayer(scene.world);
// The resident stands just behind their stop so Mongsil can walk up in front of them.
if(GAME.npc.picture){const q=scene.point(GAME.npc.stop);residentPicture(scene.world,GAME.npc.picture,{x:q.x+1.1,y:q.y,z:q.z-1.1});}
const askSpot=GAME.npc.buildSpot?GAME.npc.buildSpot(scene.world,scene.point(GAME.npc.stop)):null;
const syncYard=(w,animate)=>{yard.update(w,animate);askSpot?.sync(w.length>=STEPS.length);};
// The yard may be anchored apart from where Mongsil stands, so Mongsil never blocks the finished work.
const yard=GAME.yard.build(scene.world,scene.point(GAME.yard.anchor||GAME.yard.stop));
syncYard(state.work,false);
const leg=()=>LEGS[state.leg];
let revealing=false,visiting=false,rewardFocus=false;

function renderWorld(){
 if(revealing)return;
 const l=leg(),stop=visiting?GAME.yard.stop:l.stop,near=scene.near(stop);
 scene.walk(stop);
 const t=GAME.text[visiting?'visit':l.kind](state);
 const atWork=l.kind==='work';
 const resume=atWork&&(state.draft||state.work.length>0);
 const workDone=atWork&&state.work.length===STEPS.length;
 $('eyebrow').textContent=t[0];
 $('title').textContent=workDone?'마지막 작업을 마쳤어요':resume?STEPS[state.step].title:t[1];
 $('hint').textContent=near&&workDone?'완성한 모습을 보러 가요.':near&&resume?'작업대에서 이어서 해요.':near&&t[4]?t[4]:t[2];
 const caption=workDone?'완성한 작업 보기':resume?'작업 이어하기':t[3];
 const acts=[button(near||l.kind==='done'&&!visiting?caption:PLACES[stop]+' 쪽으로 걷기',go,true)];
 if(l.kind==='ask'&&!state.work.length)acts[0].classList.add('cue');
 if(visiting)acts.push(button(GAME.bookName+' 보기',openBook));
 if(l.kind==='ask')acts[0].classList.add('first-ask-action');
 $('actions').replaceChildren(...acts);
 pin.textContent=PLACES[stop];pin.classList.toggle('ready',near);pin.hidden=rewardFocus;
}
function go(){
 const l=leg(),stop=visiting?GAME.yard.stop:l.stop;
 if(l.kind==='done'&&!visiting){visiting=true;renderWorld();return;}
 if(!scene.near(stop)){scene.travel(stop);return;}
 if(visiting){yard.reveal();focusYard();chime();$('hint').textContent=GAME.text.revisit;clearTimeout(go.back);go.back=setTimeout(followAfterYard,3200);return;}
 state.at=stop;save();open();
}
function open(){
 scene.stop();scene.pause(true);
 const l=leg();
 if(l.kind==='ask')renderAsk();else if(l.kind==='work')renderStep();else if(l.kind==='report')renderReport();
 if(!dialog.open)dialog.showModal();
}
function next(){state.leg++;state.step=0;save();}
function heading(kicker,title){
 dialog.dataset.view='story';$('close').textContent='×';$('close').setAttribute('aria-label','닫기');
 panel.replaceChildren(make('p','panel-kicker',kicker),make('h2','',title));panel.lastChild.id='panelTitle';dialog.scrollTop=0;
}
function story(text){
 const card=make('div','story'),face=make('img');face.src=GAME.npc.portrait;face.alt=GAME.npc.name;
 card.append(face,make('p','',text));panel.append(card);
}
function renderAsk(){
 heading(PLACES[GAME.npc.stop],GAME.npc.name+'의 부탁');
 const illustration=make('div','picnic-story story-frames');
 illustration.innerHTML=`<div class="picnic-story-start">
  <img class="picnic-story-resident" src="${GAME.npc.portrait}" alt="${GAME.npc.name}">
  <img class="picnic-story-crate" src="assets/picnic-story-crate.webp" alt="토리가 가져온 빨간 열매 한 상자">
 </div><span class="picnic-story-arrow" aria-hidden="true">→</span>
 <div class="picnic-story-friends" role="group" aria-label="네 친구의 바구니에 열매를 한 알씩 나누어 담는 모습">
 ${FRIENDS.map(([name,portrait])=>`<div class="picnic-story-friend">
   <img class="picnic-friend-face" src="${portrait}" alt="${name}">
   <span class="picnic-friend-snack"><img src="assets/picnic-story-basket.webp" alt=""><img class="picnic-friend-berry" src="assets/picnic-story-berry.webp" alt=""></span>
  </div>`).join('')}
 </div>`;
 const start=illustration.firstElementChild, result=illustration.lastElementChild;
 start.append(make('span','story-frame-label','한 상자에 모인 열매'));
 result.append(make('span','story-frame-label','친구마다 한 바구니'));
 panel.append(illustration,make('p','picnic-request','“'+GAME.ask+'”'));
 panel.append(button('부탁 받기',()=>{next();leave(GAME.yard.stop);},true));
}
function renderStep(){
 const s=STEPS[state.step],last=state.step===STEPS.length-1;
 const nextLabel=['남는 열매 담기','나눗셈 확인하기','열매 상자 풀기','큰 주문 나누기'][state.step];
 const finishWork=()=>{next();leave(null);reveal();};
 const nextStep=()=>{state.step++;save();renderStep();};
 heading(GAME.yard.label+' · '+(state.step+1)+'/'+STEPS.length,s.title);
 dialog.dataset.view='work';
 $('close').textContent='저장하고 쉬기';$('close').setAttribute('aria-label','저장하고 쉬기');
 const chip=make('span','asker'),face=make('img');face.src=GAME.npc.portrait;face.alt='';chip.append(face,make('span','',GAME.npc.name+'의 부탁'));panel.firstChild.prepend(chip);
 if(last&&state.work.length===STEPS.length){
  const card=make('div','reply-card saved-work'),art=make('div','summary-art');art.append(GAME.summary(state.work));
  card.append(art,make('p','stamp','작업을 모두 마쳤어요. 이제 마을에서 내가 만든 모습을 봐요.'));
  panel.append(card,button(GAME.finishLabel,finishWork,true));return;
 }
 if(!last&&state.work[state.step]){
  const card=make('div','reply-card saved-work');
  card.append(make('p','stamp','이 작업을 마쳤어요.'),make('p','',s.note(state.work[state.step])));
  panel.append(card,button(nextLabel,nextStep,true));return;
 }
 const stage=make('div','stage'),controls=make('div','controls'),message=make('p','message'),order=make('p','order',s.order);
 if(state.step===0)order.classList.add('picnic-first-order');
 const nextButton=button(last?GAME.finishLabel:nextLabel,last?finishWork:nextStep,true);
 message.setAttribute('role','status');nextButton.disabled=true;nextButton.style.visibility='hidden';let finished=false;
 const progress=make('ol','dots');STEPS.forEach((_,i)=>progress.append(make('li',i<state.step?'past':i===state.step?'now':'')));
 const work=make('div','work spring-bench-story'),left=make('div','work-left'),right=make('div','work-right');
 if(state.step===0)left.classList.add('first-material');
 left.append(order,stage);right.append(controls,message,nextButton);work.append(left,right);panel.append(progress,work);
 const draft=state.draft?.step===state.step?state.draft.data:{};
 s.run({stage,controls,picks:state.work,draft,
  keep(patch){if(finished)return;Object.assign(draft,patch);state.draft={step:state.step,data:draft};save();},
  say(text){if(finished)return;message.textContent=text;message.classList.remove('good');},
  done(text,data){
   if(finished)return;finished=true;panel.querySelectorAll('.fix,.cue').forEach(e=>e.classList.remove('fix','cue'));message.textContent='✓ '+text;message.classList.add('good');
   state.work[state.step]=data;state.work.length=state.step+1;state.draft=null;save();syncYard(state.work,false);
   chime();nextButton.disabled=false;nextButton.style.visibility='';$('live').textContent=text;
   requestAnimationFrame(()=>nextButton.scrollIntoView({block:'nearest',behavior:'smooth'}));
  }});
}
// The finished work grows in the yard while the camera rests on it; nothing extra is saved, the work list is the record.
// Reward camera rests on the child's finished work (the yard says where), then hands back to following Mongsil.
function focusYard(){const f=yard.focus,w=scene.world;rewardFocus=true;pin.hidden=true;w.followPlayer=false;w.center.set(f.x,0,f.z);w.targetZoom=w.aspect<.8?f.portraitZoom:f.zoom;}
function followAfterYard(){rewardFocus=false;$('hint').classList.remove('sr');scene.follow();renderWorld();}
function reveal(){
 revealing=true;
 focusYard();
 syncYard(state.work,true);
 $('eyebrow').textContent=GAME.yard.label;$('title').textContent=GAME.text.growing;$('hint').textContent=GAME.text.revealHint?GAME.text.revealHint(state.work):'';
 $('hint').classList.add('sr');
 const returnToResident=()=>{revealing=false;followAfterYard();go();};
 $('actions').replaceChildren(button(GAME.npc.name+'에게 돌아가기',returnToResident,true));pin.hidden=true;
}
function renderReport(){
 heading(PLACES[GAME.npc.stop],'내가 나눈 소풍 간식');
 const exhibit=make('section','spring-result');
 const tag=make('div','spring-result-tag');
 const prop=make('img');prop.src='assets/picnic-story-basket.webp';prop.alt='';
 tag.append(prop,make('b','','내가 만든 결과'));
 const reward=make('img','reward-art');reward.src='assets/reward-picnic.webp';reward.alt='과일나무 아래에서 친구들이 똑같이 나눈 소풍 바구니를 앞에 두고 모인 그림';reward.onerror=()=>reward.remove();exhibit.append(reward);
 exhibit.append(tag);
 const card=make('div','reply-card'),art=make('div','summary-art');art.append(GAME.summary(state.work));
 card.append(art,make('p','stamp',GAME.stamp));exhibit.append(card);panel.append(exhibit);
 story('“'+GAME.report+'”');
 panel.append(button(GAME.text.afterReport,()=>{next();visiting=true;leave(GAME.yard.stop);},true));
}
function openBook(){
 scene.stop();scene.pause(true);heading(GAME.bookName,GAME.bookTitle);
 STEPS.forEach((s,i)=>{
  const row=make('div','note'+(state.work[i]!=null?'':' locked')),text=make('div');
  text.append(make('b','',(i+1)+'. '+(state.work[i]!=null?s.title:'아직 하지 않은 일')));
  if(state.work[i]!=null)text.append(make('span','',s.note(state.work[i])));
  row.append(text);panel.append(row);
 });
 panel.append(button('마을로 돌아가기',()=>dialog.close(),true));
 let armed=false;const reset=button('처음부터 다시 하기',()=>{if(!armed){armed=true;reset.textContent='한 번 더 누르면 처음으로 돌아가요';return;}state=fresh();save();location.reload();});
 panel.append(reset);
 if(!dialog.open)dialog.showModal();
}

pin.onclick=go;$('follow').onclick=()=>{rewardFocus=false;scene.follow();renderWorld();};$('close').onclick=()=>dialog.close();$('menu').onclick=openBook;
let walkAfterClose=null;
function leave(stop){walkAfterClose=stop;dialog.close();}
dialog.addEventListener('close',()=>{scene.pause(false);if(!revealing)renderWorld();if(walkAfterClose)scene.travel(walkAfterClose);walkAfterClose=null;});
let lastPin=0;
function track(now){
 if(revealing&&scene.world.followPlayer){revealing=false;followAfterYard();}
 if(rewardFocus&&!revealing&&scene.world.followPlayer){rewardFocus=false;pin.hidden=false;}
 if(!dialog.open&&!pin.hidden&&now-lastPin>=33){
  lastPin=now;const p=scene.project(visiting?GAME.yard.stop:leg().stop);
  if(p){
   const blocks=[$('task'),$('movement'),document.querySelector('header')].map(e=>e.getBoundingClientRect());
   const yb=yard.screenBox?.();if(yb)blocks.push(yb);
   const spot=placePin(p,pin.offsetWidth,pin.offsetHeight,{width:innerWidth,height:innerHeight},blocks);
   const off=p.x<24||p.x>innerWidth-24||p.y<24||p.y>innerHeight-24;
   pin.style.left=Math.round(spot.x)+'px';pin.style.top=Math.round(spot.y)+'px';pin.classList.toggle('offscreen',off);
  }
 }
 requestAnimationFrame(track);
}
visiting=leg().kind==='done';
$('saved').textContent=state.leg||state.work.length?'하던 일을 이어가요':'자동 저장';
scene.setIsland('main',state.at);
if(state.leg===0&&state.at===GAME.startStop){const p=scene.world.player.g.position,q=scene.point(GAME.npc.stop);if(q)scene.world.player.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);}
renderWorld();requestAnimationFrame(track);
// Test hook for automated checks only (?qa): place the player without walking and read the state.
if(new URLSearchParams(location.search).has('qa'))window.springQA={scene,state:()=>state,steps:STEPS.length,focus:focusYard,teleport(stop){scene.setIsland('main',stop);renderWorld();}};
