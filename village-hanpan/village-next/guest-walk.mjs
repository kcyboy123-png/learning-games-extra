import * as T from '../lib/three.module.min.js';
import {rabbitView} from './rabbit-art.mjs?v=perf1';
import {toCell} from './grid.mjs?v=perf1';
import {walkRoute,walkNodes} from './dokdo-terrain.mjs';
import {guestWalkable,guestStepClear,placeVillageGuest,advanceVillageGuest,guestView} from './guest-roam.mjs?v=guest-life1';

const guests=[
 {key:'kitten',name:'모찌',order:0,after:18,plots:[[4,6],[4,8],[3,6]],line:'안녕! 나 모찌야! 우리 집 앞에 꽃 심었어. 같이 보러 갈래?',height:.93,heading:-.40},
 {key:'chipmunk',name:'도담',order:1,after:135,plots:[[6,7],[7,8],[6,8]],line:'나 도담이야! 저 구름 봐! 다람쥐 꼬리처럼 생겼지?',height:.87,heading:.20},
 {key:'lamb',name:'솜이',order:2,after:360,plots:[[7,5],[6,4],[7,6]],line:'안녕, 나 솜이야! 여기 앉으면 예쁜 기와지붕이 보여!',height:1.02,heading:-.26},
 {key:'deer',name:'단풍이',order:3,after:720,plots:[[6,9],[7,10],[3,7]],line:'안녕! 나 단풍이야. 꽃길 발견했어! 나랑 같이 걸을래?',height:1.01,heading:.25},
];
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
 let motion=null,arrived=false,shown=null,spoken=null,region='',portraitPose='',session;
 let lookoutCamera=null;
 const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d;
 const atMeetingPoint=(a,b)=>near(a,b,2.8)&&Math.abs(a.y-b.y)<1.15;
 function routeBlocked(x,y,to,actor){
  if(near(world.player.g.position,to,.78))return true;
  return active.some(other=>{
   if(other===actor||!other.root.visible)return false;
   const step=other.roam?.step;
   return (step&&step.gx+step.dx===x&&step.gy+step.dz===y)||near(other.root.position,to,.74);
  });
 }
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
  const island=data.key==='duck',root=new T.Group();
  const base=loader.load(island?portraitAsset(data.key):asset(data.key+'-walk.webp'),()=>{root.visible=active.some(a=>a.root===root);refreshShadows();});
  root.name='guest-'+data.key;
  base.colorSpace=T.SRGBColorSpace;base.generateMipmaps=false;base.minFilter=T.LinearFilter;
  base.repeat.set(island?.5:.125,island?.5:1/3);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:base,alphaTest:.38,depthWrite:true,color:'#fff8ed'}));
  sprite.center.set(.5,14/192);sprite.scale.setScalar(data.height*192/141);
  root.add(sprite);root.visible=false;
  const actor={...data,root,sprite,base,island,scale:sprite.scale.y,heading:data.heading,restHeading:data.heading};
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
  spoken=island?(scenic?'dokdo-view.mp3':'dokdo-hello.mp3'):actor.key+'-bright.mp3';
  next.hidden=!island||scenic||!goal;
  replay.hidden=!spoken||!sound.enabled||!sound.levels.effects;
  openDialog(dialog);playVoice(spoken);
 }
 function attach(actor){
  world.scene.add(actor.root);active.push(actor);
  actor.root.visible=!!actor.base.image;
 }
 function remove(actor){
  actor.root.visible=false;actor.root.removeFromParent();active.splice(active.indexOf(actor),1);
 }
 function homeFor(data,state,roads){
  const free=([x,y])=>guestWalkable(state,roads,x,y)&&!active.some(a=>{
   if(a.key===data.key)return false;
   const cell=toCell(a.root.position.x,a.root.position.z);
   const home=a.roam?.home;
   return (cell.gx===x&&cell.gy===y)||(home?.[0]===x&&home[1]===y);
  });
  const preferred=data.plots.find(free);
  if(preferred)return preferred;
  const [x,y]=data.plots[0];let nearest,best=Infinity;
  for(const key of roads){
   const tile=key.split(',').map(Number),dist=Math.abs(tile[0]-x)+Math.abs(tile[1]-y);
   if(dist<best&&free(tile)){nearest=tile;best=dist;}
  }
  return nearest;
 }
 function sync(){
  const state=getState(),roads=world.roads;
  let changed=false;
  if(session!==state||region!==state.island){
   for(const actor of [...active])remove(actor);
   session=state;region=state.island;
   motion=null;arrived=false;lookoutCamera=null;stopVoice();
   changed=true;
  }
  if(region==='mist'){
   if(dock&&!active.length){
    const actor=model(islandGuest);
    actor.heading=actor.restHeading;actor.root.position.set(dock.x+.37,dock.y+.02,dock.z-.33);
    attach(actor);changed=true;
   }
  }else for(const data of guests){
   const actor=active.find(a=>a.key===data.key);
   if(state.t<data.after)continue;
   if(actor){
    const p=actor.root.position,{gx,gy}=toCell(p.x,p.z);
    if(guestWalkable(state,roads,gx,gy)){
     const step=actor.roam.step;
     if(step&&!guestStepClear(state,roads,step.gx,step.gy,step.dx,step.dz)){actor.roam.step=null;actor.roam.wait=.3;}
     continue;
    }
    remove(actor);changed=true;
   }
   const home=homeFor(data,state,roads);
   if(!home)continue;
   const newcomer=model(data);
   placeVillageGuest(newcomer,home,roads);attach(newcomer);changed=true;
  }
  if(changed)refreshShadows();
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
  let moved=false;
  const talking=dialog.open&&shown&&!audio.paused&&!audio.ended&&audio.currentTime>.07&&!reduced;
  const t=audio.currentTime;
  const speech=talking?Math.min(1,(t-.07)*8,Math.max(0,(audio.duration-t)*6))*Math.sin(t*8.4)*(.67+.33*Math.sin(t*2.3)**2):0;
  const still=busy();
  const state=getState();
  for(const actor of active){
   if(!actor.root.visible||still)continue;
   const roaming=!actor.island&&!world.paused&&advanceVillageGuest(actor,state,world.roads,dt,routeBlocked);
   moved ||= roaming;
   const isSpeaker=dialog.open&&shown===actor,walking=motion?.guide===actor&&!world.paused;
   if(!walking){
    const p=world.player.g.position,at=actor.root.position;
    const target=isSpeaker&&near(p,at,3)?Math.atan2(p.x-at.x,p.z-at.z):isSpeaker?actor.heading:actor.restHeading;
    if(!isSpeaker||Math.hypot(p.x-at.x,p.z-at.z)>.1){
     const delta=target-actor.heading;
     actor.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*7);
    }
   }
   const frame=actor.island?rabbitView(world.angle,actor.heading,actor.frame):guestView(world.angle,actor.heading,actor.frame);
   const stride=roaming&&!reduced?Math.floor(actor.roam.distance/.28)%4:0;
   const pose=stride===1?1:stride===3?2:0;
   if(frame!==actor.frame||pose!==actor.pose){
    actor.frame=frame;actor.pose=pose;
    actor.base.offset.set(actor.island?frame%2*.5:frame*.125,actor.island?.5-Math.floor(frame/2)*.5:(2-pose)/3);
   }
   const gesture=isSpeaker?speech:0;
   const pace=reduced?0:walking?Math.abs(Math.sin(motion.distance*7))*.039:roaming?Math.abs(Math.sin(actor.roam.distance*11.2))*.022:Math.sin(time*2.7)*.009;
   actor.sprite.position.y=pace+Math.max(0,gesture)*.026;
   actor.sprite.scale.y=actor.scale*(1+gesture*.028);
   actor.sprite.material.rotation=gesture*.058+(walking&&!reduced?Math.sin(motion.distance*7)*.053:0);
  }
  if(moved)refreshShadows();
  if(dialog.open||portraitPose){
   const pose=talking?'translateY('+(-Math.max(0,speech)*3).toFixed(2)+'px) rotate('+(speech*3.5).toFixed(2)+'deg)':'';
   if(pose!==portraitPose){portraitPose=pose;portrait.style.transform=pose;}
  }
  const visitor=currentGuest(),hide=!visitor||still||!!motion;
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
