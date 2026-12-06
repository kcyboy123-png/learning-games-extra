import {createScene} from '../../dokdo-post-game/scene.mjs';
import {GLTFLoader} from '../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../dokdo-post-game/lib/three.module.min.js';
import {createToriKnotHarborDisplay} from './tori-knot-harbor-display.mjs';
const {AnimationMixer,Group} = THREE;

const status=document.querySelector('output');
try {
  const gltf=await new GLTFLoader().loadAsync(new URL('../../dotori-tripo-cast/bandi/bandi-walk.glb',import.meta.url).href);
  const scene=createScene(document.querySelector('canvas'),updateResident);
  const {world}=scene;
  const player=world.player;
  const hiddenRabbit=new Group();
  hiddenRabbit.visible=false;
  for(const child of [...player.g.children]){
    if(child.name!=='actor-ground-shadow')hiddenRabbit.add(child);
  }
  player.g.add(hiddenRabbit,gltf.scene);
  gltf.scene.scale.setScalar(3.1);
  const mesh=gltf.scene.getObjectByProperty('isMesh',true);
  mesh.castShadow=true;
  const mixer=new AnimationMixer(gltf.scene);
  const clip=gltf.animations[0];
  mixer.clipAction(clip).play();
  let last=player.distance,cycle=0,stepBlend=0,hemBlend=0,flowerBlend=0;
  const originalFrame=world.frame.bind(world);
  world.frame=(dt,...rest)=>{
    const travel=Math.max(0,player.distance-last);
    last=player.distance;
    const speed=dt>0?Math.min(1,travel/(dt*3.2)):0;
    const follow=(current,target,rate)=>current+(target-current)*(-Math.expm1(-dt*rate));
    stepBlend=follow(stepBlend,speed,15);
    hemBlend=follow(hemBlend,stepBlend,9);
    flowerBlend=follow(flowerBlend,stepBlend,6);
    cycle=(cycle+travel/1.65+dt*(1-speed)*stepBlend*.9)%1;
    mixer.setTime(cycle*clip.duration);
    mesh.morphTargetInfluences.forEach((value,i)=>{
      mesh.morphTargetInfluences[i]=value*(i===4?flowerBlend:i===3?hemBlend:stepBlend);
    });
    gltf.scene.position.y=.026*(1-Math.cos(cycle*Math.PI*4))*stepBlend;
    gltf.scene.rotation.z=.019*Math.sin(cycle*Math.PI*2)*stepBlend;
    originalFrame(dt,...rest);
  };
  if(new URLSearchParams(location.search).has('inspect')){
    window.bandiPose=()=>({x:player.g.position.x,z:player.g.position.z,distance:player.distance,weights:[...mesh.morphTargetInfluences]});
  }
  const resident='r5';
  const dialog=document.getElementById('dialog');
  const frame=document.getElementById('bench');
  const open=document.getElementById('openBench');
  const next=document.getElementById('nextStep');
  const guide=document.getElementById('guideResident');

  const key='bandi:starlight:r4:tori-knot:village:v1';
  const rewardKey='bandi-r4-tori-winter-knot-house:lanterns-v1';
  const pier=scene.point('H');
  const post=new THREE.BoxGeometry(.13,1.6,.13);
  const bracket=new THREE.BoxGeometry(.54,.1,.12);
  const wood=new THREE.MeshStandardMaterial({color:'#614735',roughness:.88});
  const hooks=Array.from({length:4},(_,index)=>{
    const frame=new Group();
    frame.position.set(pier.x + (index%2 ? .95 : -.95),pier.y,pier.z + (index<2 ? .58 : 1.82));
    const beam=new THREE.Mesh(post,wood);
    beam.position.y=.8;
    const arm=new THREE.Mesh(bracket,wood);
    arm.position.set(index%2 ? -.2 : .2,1.55,0);
    const hook=new Group();
    hook.position.set(index%2 ? -.32 : .32,1.4,0);
    frame.add(beam,arm,hook);
    world.scene.add(frame);
    return hook;
  });
  const decorations=createToriKnotHarborDisplay({THREE,hooks});
  let destination=resident, hasReward=false, pierFramed=false;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved) hasReward=decorations.apply(saved);
  } catch {}

  function updateResident() {
    const atPier=destination==='H' && scene.near('H');
    open.hidden=dialog.open || !scene.near(resident);
    guide.hidden=dialog.open || (destination===resident ? !open.hidden : atPier);
    if(atPier && !pierFramed) {
      pierFramed=true;
      scene.follow();
      world.targetZoom=world.aspect<.9 ? 1.65 : 2.05;
      next.textContent='내가 단 매듭이 부두에서 빛나요!';
    }
  }
  function guideToPier(){
    destination='H';
    pierFramed=false;
    guide.textContent='부두로 걸어가기';
    next.textContent='부두로 가서 내가 단 매듭을 봐요.';
    scene.walk(destination);
    updateResident();
  }
  guide.addEventListener('click',()=>scene.travel(destination));
  function closeWorkbench(){
    if (!dialog.open) return;
    dialog.close();
    frame.removeAttribute('src');
    updateResident();
  }
  open.addEventListener('click',()=>{
    if(!scene.near(resident)||dialog.open)return;
    scene.stop();
    frame.src='./tori-winter-knot-house-village.html';
    dialog.showModal();
    open.hidden=true;
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeWorkbench();});
  window.addEventListener('message',event=>{
    const data=event.data;
    if(!dialog.open || event.origin!==location.origin || event.source!==frame.contentWindow ||
        data?.channel!=='bandi-starlight-r4-workbench-v1' ||
        data.missionId!=='bandi-r4-tori-winter-knot-house' || data.rewardKey!==rewardKey) return;
    if(data.type==='workbench:complete' && decorations.apply(data.knots)){
      hasReward=true;
      try {localStorage.setItem(key,JSON.stringify(data.knots));}
      catch {next.textContent='이 기기에서는 매듭을 저장할 수 없어요.';return;}
      next.textContent='포구로 걸어가 내 매듭을 봐요.';
    }
    if(data.type==='workbench:return') {
      closeWorkbench();
      if(hasReward) guideToPier();
    }
  });
  if(hasReward) guideToPier();
  else scene.walk(resident);
  updateResident();
  if (new URLSearchParams(location.search).has('inspect')) {
    window.knotVillageInspect=()=>({
      player:{x:player.g.position.x,z:player.g.position.z},
      resident:{x:scene.point(resident).x,z:scene.point(resident).z},
      nearResident:scene.near(resident),
      atPier:scene.near('H'),
      following:world.followPlayer,
      framed:pierFramed,
      zoom:world.zoom,
      onScreen:[...hooks.map(hook=>hook.getWorldPosition(new THREE.Vector3())),
        player.g.position.clone().add(new THREE.Vector3(0,.9,0))].map(location=>world.screen(location)),
      knots:hooks.flatMap(hook=>hook.children.map(child=>child.userData.knot).filter(Boolean))
    });
  }
  status.hidden=true;
} catch(error) {
  status.textContent='마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}




