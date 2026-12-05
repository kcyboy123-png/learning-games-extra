import * as T from '../lib/three.module.min.js';
import {rabbitView} from './rabbit-art.mjs?v=perf1';
import {toWorld,GROUND_Y} from './grid.mjs?v=perf1';
import {walkRoute,walkNodes} from './dokdo-terrain.mjs';
import {at} from './core.mjs?v=perf1';

const guests=[
 {key:'kitten',name:'모찌',plots:[[4,6],[4,8],[3,6]],line:'안녕! 나는 모찌야. 집 앞에 꽃을 심었더니 길을 걷는 게 더 좋아졌어.',height:.93,heading:-.40},
 {key:'chipmunk',name:'도담',plots:[[6,7],[7,8],[6,8]],line:'나는 도담이야. 벤치에 앉아서 다람쥐 꼬리 같은 구름을 찾아봐!',height:.87,heading:.20},
 {key:'lamb',name:'솜이',plots:[[7,5],[6,4],[7,6]],line:'나는 솜이야. 낮은 꽃들 옆에 앉으면 기와집 지붕까지 잘 보여.',height:1.02,heading:-.26},
];
guests.push({key:'deer',name:'단풍이',plots:[[6,9],[7,10],[3,7]],line:'안녕, 나는 단풍이야. 작은 꽃들 사이로 천천히 걸어볼래?',height:1.01,heading:.25});
const islandGuest={key:'duck',name:'파랑이',height:.96,heading:.65};
const greeting='안녕, 토끼야! 나랑 독도 앞바다를 볼래?';
const viewLine='같이 보니까 더 예쁘다! 이 파란 바다, 오래 기억하자.';
const asset=name=>new URL('./assets/guest/'+name,import.meta.url).href;
const portraitAsset=key=>asset(key+'.webp')+'?v=soft-daylight-20261205';

export function createGuestWalk(world,{getState,sound,busy,openDialog,notify}){
 const dialog=document.getElementById('guestStory'),button=document.getElementById('guestTalk');
 const title=document.getElementById('guestName'),line=document.getElementById('guestLine');
 const portrait=document.getElementById('guestPortrait');
 const next=document.getElementById('guestNext'),replay=document.getElementById('guestReplay');
 const audio=document.getElementById('guestAudio'),loaded=new Map(),active=[];
 const loader=new T.TextureLoader(),marker=new T.Vector3(),followPoint=new T.Vector3();
 const contact=world.player.g.getObjectByName('actor-ground-shadow');
 const shadows=new T.InstancedMesh(contact.geometry,contact.material,guests.length),shadowPose=new T.Object3D();
 shadows.name='guest-ground-shadows';
 shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
 shadows.frustumCulled=false;
 shadows.count=0;
 world.scene.add(shadows);
 const goal=walkNodes.find(n=>n.kind==='dongdo'&&Math.abs(n.x-10.8)<.05&&Math.abs(n.z-.55)<.05);
 const dock=walkNodes.find(n=>n.kind==='lower'&&Math.abs(n.x-13.2)<.05&&Math.abs(n.z-8.4)<.05);
 let layout='',motion=null,arrived=false,shown=null,spoken=null,region='',portraitPose='';
 let lookoutCamera=null;
 const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d;
 const atMeetingPoint=(a,b)=>near(a,b,2.8)&&Math.abs(a.y-b.y)<1.15;
 function refreshShadows(){
  shadows.count=0;
  for(const actor of active){
   if(!actor.root.visible)continue;
   shadowPose.position.copy(actor.root.position);
   shadowPose.position.y+=.023;
   shadowPose.scale.set(actor.height*.34,1,actor.height*.26);
   shadowPose.updateMatrix();
   shadows.setMatrixAt(shadows.count++,shadowPose.matrix);
  }
  shadows.instanceMatrix.needsUpdate=true;
 }
 function model(data){
  if(loaded.has(data.key))return loaded.get(data.key);
  const root=new T.Group(),base=loader.load(portraitAsset(data.key),()=>{root.visible=true;refreshShadows();});
  root.name='guest-'+data.key;
  base.colorSpace=T.SRGBColorSpace;base.generateMipmaps=false;base.minFilter=T.LinearFilter;
  const frames=Array.from({length:4},(_,i)=>{
   const map=base.clone();map.repeat.set(.5,.5);map.offset.set(i%2*.5,.5-Math.floor(i/2)*.5);map.needsUpdate=true;
   return new T.SpriteMaterial({map,alphaTest:.38,depthWrite:true,color:'#fff8ed'});
  });
  const sprite=new T.Sprite(frames[0]);sprite.center.set(.5,14/192);sprite.scale.setScalar(data.height*192/141);
  root.add(sprite);root.visible=false;world.scene.add(root);
  const actor={...data,root,sprite,frames,base,scale:sprite.scale.y,heading:data.heading,restHeading:data.heading};
  loaded.set(data.key,actor);return actor;
 }
 function stopVoice(){audio.pause();audio.removeAttribute('src');audio.load();}
 function playVoice(file){
  stopVoice();
  if(!file||!sound.enabled||!sound.levels.effects)return;
  audio.volume=Math.min(.85,sound.levels.effects*1.15);
  audio.src=asset(file);audio.play().catch(()=>{});
 }
 dialog.addEventListener('close',()=>{
  stopVoice();
  if(lookoutCamera){
   const {center,...camera}=lookoutCamera;
   world.center.copy(center);
   Object.assign(world,camera);
   lookoutCamera=null;
  }
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
 document.getElementById('guestClose').onclick=()=>dialog.close();
 replay.onclick=()=>playVoice(spoken);
 function open(actor,scenic=false){
  if(busy()||document.querySelector('dialog[open]'))return;
  if(scenic){
   const {center,followPlayer,angle,cameraHeight,lookHeight,targetZoom}=world;
   lookoutCamera={center:center.clone(),followPlayer,angle,cameraHeight,lookHeight,targetZoom};
   const p=world.player.g.position;
   world.followPlayer=false;
   world.center.set(p.x,0,p.z);
   world.angle=.75;
   world.cameraHeight=32;
   world.lookHeight=p.y+.40;
   world.targetZoom=world.aspect<.8?.62:.93;
  }
  shown=actor;const island=actor.key==='duck';
  title.textContent=island?'파랑이와 독도 산책':actor.name;
  portrait.style.backgroundImage='url("'+portraitAsset(actor.key)+'")';
  portrait.style.backgroundPosition='100% 100%';
  line.textContent=island?(scenic?viewLine:greeting):actor.line;
  spoken=island?(scenic?'dokdo-view.mp3':'dokdo-hello.mp3'):actor.key+'.mp3';
  next.hidden=!island||scenic||!goal;
  replay.hidden=!spoken||!sound.enabled||!sound.levels.effects;
  openDialog(dialog);playVoice(spoken);
 }
 function sync(){
  const state=getState();
  const placements=state.island==='mist'?[dock?'dock':'']:
   guests.map(a=>a.plots.find(([x,y])=>!at(state,x,y))?.join(',')||'');
  const key=state.island+'|'+placements.join('|');
  if(key===layout)return;
  if(region!==state.island){motion=null;arrived=false;lookoutCamera=null;stopVoice();}
  layout=key;region=state.island;
  for(const actor of active){actor.root.visible=false;actor.root.removeFromParent();}
  active.length=0;
  if(dock&&state.island==='mist'){
   const actor=model(islandGuest);
   actor.heading=actor.restHeading;actor.root.position.set(dock.x+.37,dock.y+.02,dock.z-.33);
   world.scene.add(actor.root);active.push(actor);
  }else if(state.island!=='mist'){
   for(const [index,c] of guests.entries()){
    if(!placements[index])continue;
    const [x,y]=placements[index].split(',').map(Number),point=toWorld(x,y),actor=model(c);
    actor.root.position.set(point.x+.18,GROUND_Y,point.z+.18);
    world.scene.add(actor.root);active.push(actor);
   }
  }
  for(const actor of active)actor.root.visible=!!actor.base.image;
  refreshShadows();
 }
 function currentGuest(){
  if(region==='mist')return active.find(o=>o.root.visible);
   const p=world.player.g.position;
  let best=null,dist=2.9;
  for(const actor of active){
   if(!actor.root.visible)continue;
   const at=actor.root.position,d=Math.hypot(p.x-at.x,p.z-at.z);
   if(d<dist){best=actor;dist=d;}
  }
  return best;
 }
 button.onclick=()=>{
  const actor=currentGuest();
  if(!actor)return;
  const player=world.player,meeting=arrived?goal:actor.root.position;
  if(region==='mist'&&!atMeetingPoint(player.g.position,meeting)){
   const route=walkRoute(player.g.position,meeting);
   if(route.length){player.route=route;world.followPlayer=true;notify('파랑이가 기다리는 곳으로 가요.');}
   return;
  }
  open(actor,arrived);
 };
 next.onclick=()=>{
  if(!shown||!goal)return;
  const player=world.player,route=walkRoute(player.g.position,goal);
  dialog.close();stopVoice();
  if(route.length){
   const start=player.g.position.clone(),trail=[{point:start,distance:0}];
   let distance=0;
   for(const point of route){
    const previous=trail.at(-1).point,step=Math.hypot(point.x-previous.x,point.y-previous.y,point.z-previous.z);
    if(step<.001)continue;
    distance+=step;trail.push({point,distance});
   }
   player.route=route;world.followPlayer=true;arrived=false;
   motion={route,trail,index:0,distance:0,last:start.clone(),guide:shown};
  }else if(near(player.g.position,goal,.9)){arrived=true;}
  notify('둘레길을 따라 바다를 보러 가요.');
 };
 function walkWithGuide(dt){
  if(!motion||world.paused)return;
  const {route,trail,last,guide}=motion,player=world.player,p=player.g.position;
  if(player.route!==route){motion=null;return;}
  motion.distance+=p.distanceTo(last);last.copy(p);
  const distance=Math.max(0,motion.distance-.84);
  while(motion.index+2<trail.length&&trail[motion.index+1].distance<distance)motion.index++;
  const from=trail[motion.index],to=trail[motion.index+1];
  if(to){
   const u=T.MathUtils.clamp((distance-from.distance)/(to.distance-from.distance),0,1);
   const a=from.point,b=to.point;
   followPoint.set(T.MathUtils.lerp(a.x,b.x,u),T.MathUtils.lerp(a.y,b.y,u),T.MathUtils.lerp(a.z,b.z,u));
   const root=guide.root.position,step=Math.min(root.distanceTo(followPoint),dt*3.65);
   if(step>.001){
    root.lerp(followPoint,step/root.distanceTo(followPoint));
    refreshShadows();
   }
   const target=Math.atan2(b.x-a.x,b.z-a.z),angle=target-guide.heading;
   guide.heading+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*8);
  }
  if(!route.length&&(!to||guide.root.position.distanceTo(followPoint)<.07)){
   arrived=near(p,goal,.64);
   motion=null;
   if(arrived)notify('전망 자리에 도착했어요. 파랑이와 함께 바다를 바라봐요.');
  }
 }
 function tick(time,reduced,dt){
  walkWithGuide(dt);
  const talking=dialog.open&&shown&&!audio.paused&&!audio.ended&&audio.currentTime>.07&&!reduced;
  const t=audio.currentTime;
  const speech=talking?Math.min(1,(t-.07)*8,Math.max(0,(audio.duration-t)*6))*Math.sin(t*8.4)*(.67+.33*Math.sin(t*2.3)**2):0;
  for(const actor of active){
   if(!actor.base.image||busy())continue;
   const isSpeaker=dialog.open&&shown===actor,walking=motion?.guide===actor&&!world.paused;
   if(!walking){
    const p=world.player.g.position,at=actor.root.position;
    const target=isSpeaker&&near(p,at,3)?Math.atan2(p.x-at.x,p.z-at.z):isSpeaker?actor.heading:actor.restHeading;
    if(!isSpeaker||Math.hypot(p.x-at.x,p.z-at.z)>.1){
     const delta=target-actor.heading;
     actor.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*7);
    }
   }
   const frame=rabbitView(world.angle,actor.heading,actor.frame);
   if(frame!==actor.frame){actor.frame=frame;actor.sprite.material=actor.frames[frame];}
   const gesture=isSpeaker?speech:0;
   const pace=reduced?0:walking?Math.abs(Math.sin(motion.distance*7))*.039:Math.sin(time*2.7)*.009;
   actor.sprite.position.y=pace+Math.max(0,gesture)*.026;
   actor.sprite.scale.y=actor.scale*(1+gesture*.028);
   actor.sprite.material.rotation=gesture*.058+(walking&&!reduced?Math.sin(motion.distance*7)*.053:0);
  }
  if(dialog.open||portraitPose){
   const pose=talking?'translateY('+(-Math.max(0,speech)*3).toFixed(2)+'px) rotate('+(speech*3.5).toFixed(2)+'deg)':'';
   if(pose!==portraitPose){portraitPose=pose;portrait.style.transform=pose;}
  }
  const visitor=currentGuest(),hide=!visitor||busy()||!!motion;
  if(button.hidden!==hide)button.hidden=hide;
  if(hide)return;
  const here=atMeetingPoint(world.player.g.position,arrived?goal:visitor.root.position);
  const text=region==='mist'?(here?(arrived?'파랑이와 바다 보기':'파랑이와 산책'):'파랑이에게 가기'):visitor.name+'에게 인사';
  if(button.textContent!==text)button.textContent=text;
 }
 function pick(x,y){
  if(busy()||motion)return false;
  for(const actor of active){
   if(!actor.root.visible||!near(world.player.g.position,actor.root.position,3.2))continue;
   if(region==='mist'&&!atMeetingPoint(world.player.g.position,arrived?goal:actor.root.position))continue;
   marker.copy(actor.root.position);marker.y+=actor.height*.65;
   const point=world.screen(marker);
   if(Math.hypot(point.x-x,point.y-y)<23){open(actor,actor.key==='duck'&&arrived);return true;}
  }
  return false;
 }
 return {sync,tick,pick};
}
