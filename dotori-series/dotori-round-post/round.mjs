import {createScene} from './scene.mjs?v=evening-path-20261207';
import {placePin} from './pin-layout.mjs';
import {JOBS,NOTES,GIFT_ART,USE_ART,REQUEST_ART,USE_ART_SVG,make,button,villageLamp} from './lessons.mjs?v=craft-materials-20261207';
import {dockLights} from './dock-lights.mjs?v=evening-path-20261207';

const $=id=>document.getElementById(id);
const dialog=$('dialog'),panel=$('dialogBody'),pin=$('stopPin');
const KEY='dotori-round-post:v1';
const PLACES={r0:'모모의 우편함',r1:'단단의 집 앞',r2:'여울의 숲길',P:'꽃 편지 우체국',H:'바다 선착장',A:'독도 도착 부두',B:'동도 편지 마당',C:'서도 쉼터'};
// One linear journey: ask -> workbench -> sail -> deliver -> home. The first parcel sails alone, the next two share a boat.
const LEGS=[
 {kind:'ask',job:0},{kind:'work',job:0},{kind:'sail',to:'mist'},{kind:'deliver',job:0},{kind:'sail',to:'main'},
 {kind:'ask',job:1},{kind:'work',job:1},{kind:'ask',job:2},{kind:'work',job:2},{kind:'sail',to:'mist'},
 {kind:'deliver',job:1},{kind:'deliver',job:2},{kind:'sail',to:'main'},{kind:'done'}
].map(l=>({...l,stop:l.kind==='ask'?JOBS[l.job].stop:l.kind==='deliver'?JOBS[l.job].dest:l.kind==='sail'?(l.to==='mist'?'H':'A'):l.kind==='work'?'P':'H'}));
const islandOf=stop=>'ABC'.includes(stop)?'mist':'main';
const fresh=()=>({leg:0,step:0,at:'start',ribbons:[]});
export function restore(raw){
 try{
  const s=JSON.parse(raw);
  if(Number.isInteger(s.leg)&&s.leg>=0&&s.leg<LEGS.length&&Number.isInteger(s.step)&&s.step>=0&&Array.isArray(s.ribbons)){
   const leg=LEGS[s.leg],steps=leg.kind==='work'?JOBS[leg.job].steps.length:1;
   const at=typeof s.at==='string'&&(s.at==='start'||Object.hasOwn(PLACES,s.at))&&islandOf(s.at)===islandOf(leg.stop)?s.at:islandOf(leg.stop)==='mist'?'A':'start';
   const restored={leg:s.leg,step:Math.min(s.step,steps-1),at,ribbons:s.ribbons.slice(0,3).map(r=>['leaf','sea','rose'].includes(r)?r:'leaf')};
   if(Array.isArray(s.baseOrder)&&['top,bottom','bottom,top'].includes(s.baseOrder.join(',')))restored.baseOrder=s.baseOrder;
   if(leg.kind==='work'&&leg.job===0&&restored.step===0&&['top','bottom'].includes(s.baseDraft))restored.baseDraft=s.baseDraft;
   return restored;
  }
 }catch{}
 return fresh();
}
let state=fresh();
try{state=restore(localStorage.getItem(KEY));}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));$('saved').textContent='진행 저장됨';}catch{$('saved').textContent='이 브라우저에는 저장할 수 없어요';}}

let audio;
function chime(good=true){// short synthesized cue, no audio files
 try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(good?660:240,t);if(good)o.frequency.setValueAtTime(880,t+.09);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.26);}catch{}
}
const leg=()=>LEGS[state.leg],job=()=>JOBS[leg().job];
const sealedJobs=()=>LEGS.slice(0,state.leg).filter(l=>l.kind==='work').map(l=>l.job);
const deliveredJobs=()=>LEGS.slice(0,state.leg).filter(l=>l.kind==='deliver').map(l=>l.job);
const carrying=()=>sealedJobs().filter(j=>!deliveredJobs().includes(j));

// A walk to the workbench that a panel started (after taking a request) opens the workbench on arrival, so the first hands-on step follows without another tap.
let openOnArrive=null;
const scene=createScene($('world'),here=>{renderWorld();if(here&&here===openOnArrive&&!dialog.open){openOnArrive=null;go();}});
const firstLamp=villageLamp(),mailbox=scene.point('r0');
firstLamp.position.set(mailbox.x+.94,mailbox.y,mailbox.z-.59);
scene.world.scene.add(firstLamp);
const lampCentre=firstLamp.position.clone();lampCentre.y+=.93;
const lampBase=firstLamp.position.clone();
// The engine picks its zoom from the screen shape only when an island is set up, so a rotation kept the old shape's zoom
// (portrait → landscape pushed the glass lamp under the joystick). Re-pick it the way a fresh load would (same values as scene.mjs follow()).
addEventListener('resize',()=>{scene.world.targetZoom=innerWidth/innerHeight<.8?3.105:2.565;});
scene.scenery.gangchi.g.position.set(10.6,.27,15.3);scene.scenery.gangchi.g.rotation.y=0; // stood 0.9 from dock A and hid behind the rabbit; beside the stair foot both faces show
let sailTimer=null;
// Once all three parcels are delivered the lamps stand on the Dokdo dock and come on one by one.
// Nothing extra is saved: whether they show comes from the delivery record, so a reload replays it.
const lights=dockLights(scene.world,[[8.1,.27,16.4],[8.1,.27,17.4],[8.1,.27,18.4]]);
const LIT=['종이등이 켜졌어요','고깔 안내등이 켜졌어요','유리등이 켜졌어요'];
let lit=0,lightTimer=null,visiting=false;
const allDelivered=()=>deliveredJobs().length===JOBS.length;
const lighting=()=>scene.island==='mist'&&allDelivered()&&lit<LIT.length;
function lightNext(){
 lit++;lights.light(lit);chime();$('eyebrow').textContent='선착장 불빛 '+lit+'/'+LIT.length;$('title').textContent=LIT[lit-1];$('live').textContent=LIT[lit-1];
 if(lit<LIT.length)lightTimer=setTimeout(lightNext,1000);else lightTimer=setTimeout(()=>{lightTimer=null;renderWorld();},1000);
}
function syncParcel(){
 const bag=carrying();scene.world.player.carry.visible=bag.length>0&&!sailTimer;
 if(bag.length)scene.setParcelLook({dims:{x:4,y:4,z:4},ribbon:state.ribbons[bag[0]]||'leaf',stamp:'star'});
}
function worldText(){
 const l=leg(),where=PLACES[l.stop];
 if(l.kind==='ask'&&l.job===0)return ['모모의 부탁','달무늬 종이등','우편함 옆 모모에게 가요.','부탁 듣기'];
 if(l.kind==='ask')return [job().name+'의 부탁',job().name+'에게 가요',where+'에서 기다리고 있어요.','부탁 듣기'];
 if(l.kind==='work')return [job().solid+' 포장',job().gift+'을 포장해요','우체국 작업대에서 '+job().solid+(job().solid==='구'?'를':'을')+' 살펴봐요.',state.step?'포장 이어하기':'작업대 열기'];
 if(l.kind==='sail')return l.to==='mist'?['배송 출발','소포를 싣고 독도로','선착장에서 배를 타요.','배 타기']:['귀환','마을로 돌아가요','도착 부두에서 배를 타요.','배 타기'];
 if(l.kind==='deliver')return [job().name+'의 소포',job().to+'에게 전해요',where+'에서 기다리고 있어요.','소포 건네기'];
 return ['배송 완료','세 불빛이 모두 켜졌어요','선착장에서 엽서를 받아요.','엽서 보기'];
}
function renderWorld(){
 if(sailTimer)return;
 const task=$('task');
 firstLamp.visible=state.leg===0&&scene.island==='main';
 let preview=task.querySelector('.first-gift');
 if(leg().kind==='ask'&&leg().job===0){
  if(!preview){
   preview=make('span','first-gift');
   preview.setAttribute('aria-hidden','true');
   preview.innerHTML=GIFT_ART[0];
   task.prepend(preview);
  }
 }else preview?.remove();
 lights.show(scene.island==='mist'&&allDelivered());lights.light(lit);
 const l=leg(),stop=visiting?'A':l.stop,near=scene.near(stop);
 if(lighting()&&(near||visiting)){
  // Remember the dock in this game's own save, so a reload while the lamps come on resumes here and not at the last delivery spot.
  if(!visiting&&state.at!=='A'){state.at='A';save();}
  if(!lightTimer){lightTimer=setTimeout(lightNext,600);$('eyebrow').textContent='선착장 불빛';$('title').textContent='부두에 세 선물이 놓였어요';}
  $('hint').textContent='불빛이 하나씩 켜져요.';const wait=button('불빛이 켜지는 중',()=>{},true);wait.disabled=true;$('actions').replaceChildren(wait);pin.hidden=true;return;
 }
 if(visiting){
  $('eyebrow').textContent='다시 보기';$('title').textContent='세 불빛이 부두를 밝혀요';$('hint').textContent='종이등, 고깔 안내등, 유리등.';pin.hidden=true;
  $('actions').replaceChildren(button('마을로 돌아가기',()=>{visiting=false;lit=0;scene.setIsland('main','H');renderWorld();},true));return;
 }
 let [eyebrow,title,hint,act]=worldText(),arrived='도착했어요.';
 if(l.kind==='sail'&&scene.island==='mist'&&allDelivered()&&lit===LIT.length){title='세 불빛이 부두를 밝혀요';hint='이제 배를 타고 마을로 돌아가요.';arrived=hint;}
 scene.walk(l.stop);
 $('eyebrow').textContent=eyebrow;$('title').textContent=title;$('hint').textContent=near?arrived:hint;
 $('actions').replaceChildren(button(near?act:PLACES[l.stop]+' 쪽으로 걷기',go,true));
 pin.textContent=PLACES[l.stop];pin.classList.toggle('ready',near);pin.hidden=false;
}
function go(){
 const l=leg();if(visiting)return;
 if(!scene.near(l.stop)){scene.travel(l.stop);return;}
 state.at=l.stop;save();
 if(l.kind==='sail')voyage(l.to);else open();
}
function open(){
 scene.stop();scene.pause(true);dialog.className='';
 const l=leg();
 if(l.kind==='ask')renderAsk();else if(l.kind==='work')renderStep();else if(l.kind==='deliver')renderDelivery();else renderPostcard();
 if(!dialog.open)dialog.showModal();
}
function next(){state.leg++;state.step=0;save();syncParcel();}
function heading(kicker,title){panel.replaceChildren(make('p','panel-kicker',kicker),make('h2','',title));panel.lastChild.id='panelTitle';dialog.scrollTop=0;}
function story(portrait,text,art){
 const card=make('div','story'),face=make('img');face.src=portrait;face.alt='';
 const gift=make('span','gift-art');gift.innerHTML=art;card.append(face,make('p','',text),gift);panel.append(card);
}
function renderAsk(){
 const j=job();heading(PLACES[leg().stop],j.name+'의 부탁');
 if(leg().job===0){
  const scene=make('img','lamp-letter');
  scene.src='assets/momo-lantern-letter.webp';
  scene.alt='모모가 달과 섬 무늬가 있는 원기둥 종이등을 두 손으로 건네요.';
  panel.append(scene,make('p','lamp-ask-line','“독도 친구의 벤치를 밝힐 등이야. 구겨지지 않게 감싸 줄래?”'));
 }else{
 const risk=make('div','risk gift-preview'),art=make('span','request-setting');
 art.innerHTML=REQUEST_ART[leg().job]||USE_ART[leg().job];art.firstChild.addEventListener('error',()=>{art.innerHTML=GIFT_ART[leg().job];});
 risk.append(art,make('b','',j.gift));panel.append(risk);
 story('assets/resident-'+leg().job+'.png','“'+j.request+'”','');
 }
 panel.append(button('부탁 받고 우체국으로',()=>{next();leave('P');},true));
}
function renderStep(){
 const j=job(),stepIndex=state.step,s=j.steps[stepIndex],last=stepIndex===j.steps.length-1,firstBases=leg().job===0&&stepIndex===0;
 heading('우체국 작업대 · '+j.solid+' '+(state.step+1)+'/'+j.steps.length,s.title);
 const stage=make('div','stage craft-desk'),controls=make('div','controls'),message=make('p','message'),nextButton=button(last?'소포 봉하고 저장':firstBases?'두 밑면 겹쳐 보기 ↓':'저장하고 다음',()=>{
  if(!last){state.step=stepIndex+1;save();renderStep();return;}
  next();chime();heading('꽃 편지 우체국','소포가 준비됐어요');
  story('assets/resident-'+LEGS[state.leg-1].job+'.png',j.sealed,GIFT_ART[LEGS[state.leg-1].job]);
  const l=leg();panel.append(button(l.kind==='sail'?'선착장으로 가기':JOBS[l.job].name+'의 부탁도 들으러 가기',()=>{leave(l.stop);},true));
 },true);
 message.setAttribute('role','status');nextButton.disabled=true;let finished=false;
 const progress=make('ol','dots');j.steps.forEach((_,i)=>progress.append(make('li',i<state.step?'past':i===state.step?'now':'')));
 // The first step names whose parcel this is, with the same picture the resident showed.
 if(state.step===0){const tag=make('div','gift-tag'),art=make('span','gift-art');art.innerHTML=GIFT_ART[leg().job];tag.append(art,make('b','',j.name+'의 '+j.gift.split(' ').at(-1)));panel.append(tag);}
 panel.append(progress,stage,controls,message,nextButton);
 s.run({stage,controls,
  baseDraft:firstBases?state.baseDraft:undefined,
  saveBaseDraft(part){if(firstBases){state.baseDraft=part;save();}},
  say(text){if(finished)return;message.textContent=text;},
  done(text,extra){
   if(extra?.ribbon)state.ribbons[leg().job]=extra.ribbon;
   if(finished)return;
   if(firstBases&&extra?.baseOrder){delete state.baseDraft;state.baseOrder=extra.baseOrder;state.step=stepIndex+1;save();}
   finished=true;message.textContent='✓ '+text;message.classList.add('good');chime();nextButton.disabled=false;nextButton.scrollIntoView({block:'nearest'});$('live').textContent=text;
  }});
}
function renderDelivery(){
 const j=job(),id=leg().job;heading(PLACES[leg().stop],j.name+'의 '+j.gift);
 story('assets/resident-'+id+'.png',j.to+'가 기다리고 있어요.',GIFT_ART[id]);
 panel.append(button('소포 건네기',()=>{
  next();chime();const count=deliveredJobs().length;
  heading('답장이 왔어요',j.to+'에게서 온 답장');
  const card=make('div','reply-card');const art=make('span','use-art');art.innerHTML=USE_ART[id];art.firstChild.addEventListener('error',()=>{art.innerHTML=USE_ART_SVG[id];});
  card.append(art,make('p','','“'+j.reply+'”'),make('p','stamp','선착장 불빛 '+'●'.repeat(count)+'○'.repeat(3-count)+' · '+j.gift+' 전달 완료'));
  panel.append(card,button(leg().kind==='deliver'?PLACES[leg().stop]+'으로 가기':'도착 부두로 가기',()=>{leave(leg().stop);},true));
 },true));
}
function renderPostcard(){
 heading('바다 선착장','비 그친 밤의 엽서');
 const card=make('img','postcard');card.src='assets/postcard-v2.webp';card.alt='선착장 탁자 위에 달무늬 종이등, 고깔을 쓴 안내등, 받침 위 유리등이 켜져 있고 토끼와 곰이 바라보는 그림';
 panel.append(card,make('p','','종이등과 고깔 안내등과 유리등. 세 불빛이 모두 켜졌어요.'),button('도형 수첩 보기',renderBook,true),button('독도 부두 불빛 다시 보기',()=>{visiting=true;lit=0;clearTimeout(lightTimer);lightTimer=null;scene.setIsland('mist','A');dialog.close();}),button('닫기',()=>dialog.close()));
}
function renderBook(){
 heading('도형 수첩','내가 포장한 세 불빛');
 const done=sealedJobs(),got=deliveredJobs();
 NOTES.forEach(([name,...lines],i)=>{
  const foundBases=i===0&&(state.leg>1||state.leg===1&&state.step>=1);
  const row=make('div','note'+(done.includes(i)||foundBases?'':' locked')),art=make('span','gift-art');art.innerHTML=GIFT_ART[i];
  const text=make('div');text.append(make('b','',done.includes(i)?name+(got.includes(i)?' · 배송 완료':' · 포장 완료'):foundBases?'모모의 종이등':'아직 만나지 않은 선물'));
  if(foundBases){
   const stamps=make('span','base-stamps'),order=state.baseOrder||['top','bottom'];
   stamps.setAttribute('aria-label',state.baseOrder?'내가 찾은 순서':'내가 찾은 두 밑면');
   for(const part of order)stamps.append(make('i','base-stamp',part==='top'?'윗면':'아랫면'));
   text.append(stamps);
  }
  if(done.includes(i))for(const line of lines)text.append(make('span','',line));
  row.append(art,text);panel.append(row);
 });
 panel.append(button('마을로 돌아가기',()=>dialog.close(),true));
 let armed=false;const reset=button('처음부터 다시 하기',()=>{if(!armed){armed=true;reset.textContent='한 번 더 누르면 처음으로 돌아가요';return;}state=fresh();save();location.reload();});
 panel.append(reset);
}
function arrive(){
 clearTimeout(sailTimer);sailTimer=null;const to=leg().to;
 scene.sail(false);document.body.classList.remove('sailing');scene.boat.visible=false;scene.world.player.g.visible=true;
 state.at=to==='mist'?'A':'H';scene.setIsland(to,state.at);next();renderWorld();
 if(to==='mist')scene.startDokdoArrival();
}
function voyage(to){
 if(sailTimer)return;
 scene.world.player.route=[];scene.world.player.g.visible=false;scene.boat.visible=true;scene.sail(true);document.body.classList.add('sailing');
 const p=scene.world.player.g.position;scene.boat.position.set(p.x,-.1,p.z+4);
 $('eyebrow').textContent='항해 중';$('title').textContent=to==='mist'?'독도로 마음을 싣고':'마을로 돌아가는 길';$('hint').textContent='곧 도착해요.';
 pin.hidden=true;sailTimer=setTimeout(arrive,3500);$('actions').replaceChildren(button('항해 건너뛰기',arrive));
}

pin.onclick=go;$('follow').onclick=()=>scene.follow();$('close').onclick=()=>dialog.close();
$('menu').onclick=()=>{scene.stop();scene.pause(true);dialog.className='';renderBook();if(!dialog.open)dialog.showModal();};
// The map is paused while a panel is open, so a walk asked for from a panel starts once it has closed.
let walkAfterClose=null;
function leave(stop){walkAfterClose=stop;openOnArrive=leg().kind==='work'&&leg().stop===stop?stop:null;dialog.close();}
dialog.addEventListener('close',()=>{scene.pause(false);renderWorld();if(walkAfterClose)scene.travel(walkAfterClose);walkAfterClose=null;});
let lastPin=0;
const haloDots=[...$('halos').children];
function track(now){
 const spots=dialog.open?[]:lights.halos(lit);
 haloDots.forEach((dot,i)=>{const s=spots[i];dot.hidden=!s;if(s)dot.style.cssText='left:'+s.x+'px;top:'+s.y+'px;width:'+s.size+'px;height:'+s.size+'px';});
 if(!dialog.open&&!pin.hidden&&now-lastPin>=33){
  lastPin=now;const p=scene.project(leg().stop);
  if(p){
   const blocks=[$('task'),$('movement'),document.querySelector('header')].map(e=>e.getBoundingClientRect());
   const spot=placePin(p,pin.offsetWidth,pin.offsetHeight,{width:innerWidth,height:innerHeight},blocks);
   pin.style.left=Math.round(spot.x)+'px';pin.style.top=Math.round(spot.y)+'px';pin.classList.toggle('offscreen',spot.shifted);
  }
 }
 faceLight();
 requestAnimationFrame(track);
}
// The dusk overlay darkens faces as much as the sea, so on Dokdo it is thinned just around the rabbit's and the gangchi's heads (lamp halos sit on their own layer and keep their colour).
const dusk=$('dusk');
const FACE_FALLOFF=[[.6,0],[.62,.18],[.7,.36],[.82,.56],[.93,.76],[.985,.9],[1,1]]; // eased stops: a straight ramp left a visible rim on the flat sea
let faceMask='';
function setFaceMask(v){if(v!==faceMask){faceMask=v;dusk.style.maskImage=v;}} // standing still yields the same mask every frame: skip the rewrite
function faceLight(){
 if(!dialog.open&&firstLamp.visible&&scene.island==='main'){
  const c=scene.world.screen(lampCentre),b=scene.world.screen(lampBase);
  const r=Math.max(32,Math.hypot(c.x-b.x,c.y-b.y)*1.38);
  setFaceMask('radial-gradient(circle at '+Math.round(c.x)+'px '+Math.round(c.y)+'px, transparent 0 '+Math.round(r*.43)+'px, #000 '+Math.round(r)+'px)');
  return;
 }
 if(dialog.open||sailTimer||scene.island!=='mist'){setFaceMask('');return;}
 const W=scene.world,hole=p=>{const a=W.screen(p.clone().setY(p.y+1.25)),b=W.screen(p.clone().setY(p.y+.25)),r=Math.max(46,Math.hypot(a.x-b.x,a.y-b.y)*1.15);return 'radial-gradient(circle at '+Math.round(a.x)+'px '+Math.round(a.y)+'px,'+FACE_FALLOFF.map(([k,t])=>'rgba(0,0,0,'+k+') '+Math.round(r*t)+'px').join(',')+')';};
 setFaceMask([W.player.g.position,scene.scenery.gangchi.g.position].map(hole).join(','));
}
$('saved').textContent=state.leg?'하던 배송을 이어가요':'자동 저장';
scene.setIsland(islandOf(leg().stop),state.at);syncParcel();renderWorld();requestAnimationFrame(track);
// Test hook: lets an automated check place the player without walking. Only with ?qa in the address.
if(new URLSearchParams(location.search).has('qa'))window.roundQA={scene,state:()=>state,legs:LEGS,teleport(stop){scene.setIsland(islandOf(stop),stop);renderWorld();}};
