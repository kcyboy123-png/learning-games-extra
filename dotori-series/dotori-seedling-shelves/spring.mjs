import {createYardCare} from './yard-care.mjs?v=motion-20261206';
import {createCareCompanion} from './care-companion.mjs?v=20261206';
// Spring seed-yard game core: ask a resident -> work with your hands at the yard -> the result stays in the village -> go back and tell them.
// The engine (scene.mjs and village/) is the box-net post office copy, unchanged. Everything here sits on top of it.
import {createScene,STOPS} from './scene.mjs';
import {placePin} from './pin-layout.mjs';
import {make,button} from './widgets.mjs';
import {mongsilPlayer} from './cast.mjs?v=soft-wool';
import {GAME} from './game.mjs';

const $=id=>document.getElementById(id);
const dialog=$('dialog'),panel=$('dialogBody'),pin=$('stopPin');
// New places join the engine's stop table before the map is built, so trees stay clear of them.
Object.assign(STOPS,GAME.stops);
const PLACES={...GAME.places};
const LEGS=[{kind:'ask',stop:GAME.npc.stop},{kind:'work',stop:GAME.yard.stop},{kind:'report',stop:GAME.npc.stop},{kind:'done',stop:GAME.yard.stop}];
const STEPS=GAME.steps;
const START_STOP=GAME.entry||'start';
const fresh=()=>({leg:0,step:0,work:[],at:START_STOP,draft:null});
export function restore(raw){
 try{
  const s=JSON.parse(raw);
  if(!Number.isInteger(s.leg)||s.leg<0||s.leg>=LEGS.length||!Array.isArray(s.work))return fresh();
  // Keep only finished steps whose saved result still makes sense; resume at the first missing one.
  const work=[];for(let i=0;i<STEPS.length;i++){if(s.work[i]!=null&&STEPS[i].valid(s.work[i]))work.push(s.work[i]);else break;}
  let leg=s.leg;if(leg>1&&work.length<STEPS.length)leg=1;
  const step=leg===1?Math.min(work.length,STEPS.length-1):0;
  // Older saves may name the resident's own stop; stand at the talk spot instead of on top of them.
  const spot=GAME.legacyAt?.[s.at]??s.at,at=typeof spot==='string'&&Object.hasOwn(STOPS,spot)?spot:START_STOP;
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
// The yard may be anchored apart from where Mongsil stands, so Mongsil never blocks the finished work.
const yard=GAME.yard.build(scene.world,scene.point(GAME.yard.anchor||GAME.yard.stop),scene.point('r1'));
yard.update(state.work,false);
const leg=()=>LEGS[state.leg];
let revealing=false,visiting=false,rewardFocus=false;
const careWords={"button":"선반 살피기","title":"내 모종 선반 돌보기","start":"위·아래 선반과 관찰표를 살펴요.","symbol":"👀","next":"다른 곳도 살펴요.","done":"모종을 다 살폈어요. 6일마다 함께 살펴요!"};
careWords.replies=["두 선반을 다 살폈구나. 도장까지 꾹!","토마토랑 금잔화, 잘 크고 있네!"];
const resident=scene.world.people.find(person=>person.id==='b');
const yardAnchor=scene.point(GAME.yard.anchor);
const careSpot={x:yardAnchor.x+3.2,y:yardAnchor.y,z:yardAnchor.z-1.8};
const care=createYardCare(scene.world,yard,careWords,chime,followAfterYard,GAME.key+":yard-care",GAME.npc,createCareCompanion(scene.world,resident,careSpot,'nod'));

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
 if(visiting)acts.push(button((GAME.notebookTitle||'꽃 수첩')+' 보기',openBook));
 if(visiting&&near){
  acts[0].classList.remove('primary');
  acts.unshift(button(careWords.button,()=>{
   clearTimeout(go.back);
   scene.stop();focusYard();care.open();
  },true));
 }
 $('actions').replaceChildren(...acts);
 pin.textContent=PLACES[stop];pin.classList.toggle('ready',near);pin.hidden=rewardFocus||(visiting&&near);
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
 const illustration=make('div','shelf-story story-frames');
 const tomato='<img src="assets/shelf-story-tomato.webp" alt="">',marigold='<img src="assets/shelf-story-marigold.webp" alt="">';
 illustration.innerHTML=`<div class="shelf-story-start">
   <img class="shelf-story-resident" src="${GAME.npc.portrait}" alt="${GAME.npc.name}">
   <div class="shelf-story-crate" role="img" aria-label="한 상자에 모여 있는 방울토마토와 금잔화 모종">${(tomato+marigold).repeat(3)}</div>
 </div><span class="shelf-story-arrow" aria-hidden="true">→</span>
 <div class="shelf-story-result" role="img" aria-label="햇살이 드는 나무 선반의 왼쪽 위에 첫 화분만 놓인 모습">
  <img class="shelf-story-rack" src="assets/shelf-story-rack.webp" alt="">
  <div class="shelf-story-row upper">${tomato}</div>
  <small class="shelf-story-caption">첫 자리</small>
 </div>`;
 const start=illustration.firstElementChild, result=illustration.lastElementChild;
 start.append(make('span','story-frame-label','한 상자에 모인 모종'));
 result.append(make('span','story-frame-label','햇살이 드는 선반'));
 panel.append(illustration,make('p','shelf-request','“'+GAME.ask+'”'));
 panel.append(button('부탁 받기',()=>{next();leave(GAME.yard.stop);},true));
}
function renderStep(){
 const s=STEPS[state.step],last=state.step===STEPS.length-1;
 const nextLabel=['같은 간격으로 놓기','두 선반 맞추기','함께 살피는 날 고르기'][state.step];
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
 if(state.step===0)order.classList.add('shelf-first-order');
 const nextButton=button(last?GAME.finishLabel:nextLabel,last?finishWork:nextStep,true);
 message.setAttribute('role','status');nextButton.disabled=true;nextButton.style.visibility='hidden';nextButton.hidden=last;let finished=false;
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
   state.work[state.step]=data;state.work.length=state.step+1;state.draft=null;save();yard.update(state.work,false);
   chime();nextButton.hidden=false;nextButton.disabled=false;nextButton.style.visibility='';$('live').textContent=text;
   requestAnimationFrame(()=>nextButton.scrollIntoView({block:'nearest',behavior:'smooth'}));
  }});
}
// The finished work grows in the yard while the camera rests on it; nothing extra is saved, the work list is the record.
// Reward camera rests on the child's finished work (the yard says where), then hands back to following Mongsil.
function focusYard(){
 const f=yard.focus,w=scene.world;
 rewardFocus=true;document.body.classList.add('reward-focus');pin.hidden=true;
 w.followPlayer=false;w.center.set(f.x,0,f.z);w.targetZoom=w.aspect<.8?f.portraitZoom:f.zoom;
 const reward=$('shelfReward'),title=make('h2','','햇살 모종 선반 완성!');title.id='shelfRewardTitle';
 reward.replaceChildren(title);reward.hidden=false;
}
function followAfterYard(){rewardFocus=false;$('shelfReward').hidden=true;document.body.classList.remove('reward-focus');scene.follow();renderWorld();}
function reveal(){
 revealing=true;
 focusYard();
 yard.update(state.work,true);
 pin.hidden=true;
 const returnToResident=()=>{revealing=false;followAfterYard();go();};
 $('shelfReward').append(button(GAME.npc.name+'에게 돌아가기',returnToResident,true));
}
function renderReport(){
 heading(PLACES[GAME.npc.stop],'내가 정리한 모종 선반');
 const exhibit=make('section','spring-result');
 const tag=make('div','spring-result-tag');
 const prop=make('img');prop.src='assets/shelf-story-tomato.webp';prop.alt='';
 tag.append(prop,make('b','','내가 만든 결과'));
 const reward=make('img','reward-art');reward.src='assets/reward-seedling-shelf.webp';reward.alt='모종이 가지런히 놓인 선반 앞에서 단단과 몽실이가 관찰 달력을 보는 그림';reward.onerror=()=>reward.remove();exhibit.append(reward);
 exhibit.append(tag);
 const art=make('div','summary-art');
 const shelves=GAME.summary(state.work);
 art.append(shelves);exhibit.append(art,GAME.shelfTags(state.work));panel.append(exhibit);
 story('“'+GAME.report+'”');
 panel.append(button(GAME.text.afterReport,()=>{next();visiting=true;care.restore();leave(GAME.yard.stop);},true));
}
function openBook(){
 care.close();
 scene.stop();scene.pause(true);heading(GAME.notebookTitle||'꽃 수첩',GAME.bookTitle);
 STEPS.forEach((s,i)=>{
  const row=make('div','note'+(state.work[i]!=null?'':' locked')),text=make('div');
  text.append(make('b','',(i+1)+'. '+(state.work[i]!=null?s.title:'아직 하지 않은 일')));
  if(state.work[i]!=null)text.append(make('span','',s.note(state.work[i])));
  row.append(text);panel.append(row);
 });
 panel.append(button('마을로 돌아가기',()=>dialog.close(),true));
 let armed=false;const reset=button('처음부터 다시 하기',()=>{if(!armed){armed=true;reset.textContent='한 번 더 누르면 처음으로 돌아가요';return;}state=fresh();save();care.reset();location.reload();});
 panel.append(reset);
 if(!dialog.open)dialog.showModal();
}

addEventListener('keydown',event=>{if(event.key==='Escape'&&!dialog.open)care.close();});
pin.onclick=go;$('follow').onclick=()=>scene.follow();$('close').onclick=()=>dialog.close();$('menu').onclick=openBook;
let walkAfterClose=null;
function leave(stop){walkAfterClose=stop;dialog.close();}
dialog.addEventListener('close',()=>{scene.pause(false);if(!revealing)renderWorld();if(walkAfterClose)scene.travel(walkAfterClose);walkAfterClose=null;});
let lastPin=0;
function track(now){
 if(care.active){
  if(scene.world.followPlayer)care.close();
  else care.track();
 }
 if(revealing&&scene.world.followPlayer){revealing=false;followAfterYard();}
 if(!dialog.open&&!pin.hidden&&now-lastPin>=33){
  lastPin=now;const p=scene.project(visiting?GAME.yard.stop:leg().stop);
  if(p){
   const blocks=[$('task'),$('movement'),document.querySelector('header')].map(e=>e.getBoundingClientRect());
   const spot=placePin(p,pin.offsetWidth,pin.offsetHeight,{width:innerWidth,height:innerHeight},blocks);
   pin.style.left=Math.round(spot.x)+'px';pin.style.top=Math.round(spot.y)+'px';pin.classList.toggle('offscreen',spot.shifted);
  }
 }
 requestAnimationFrame(track);
}
visiting=leg().kind==='done';
if(visiting)care.restore();
$('saved').textContent=state.leg||state.work.length?'하던 일을 이어가요':'자동 저장';
scene.setIsland('main',state.at);renderWorld();requestAnimationFrame(track);
// Test hook for automated checks only (?qa): place the player without walking and read the state.
if(new URLSearchParams(location.search).has('qa'))window.springQA={scene,careResident:resident.g??resident,state:()=>state,steps:STEPS.length,focus:focusYard,teleport(stop){scene.setIsland('main',stop);renderWorld();}};
