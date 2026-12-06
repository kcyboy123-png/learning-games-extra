import {createScene} from '../../dokdo-post-game/scene.mjs';
import {BANDI_SCALE} from '../../dotori-tripo-cast/bandi/bandi-scale.mjs';
import {GLTFLoader} from '../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../dokdo-post-game/lib/three.module.min.js';
import {createObservatoryDisplay,createObservatorySite} from './observatory-display.mjs';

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
  gltf.scene.scale.setScalar(BANDI_SCALE);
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
  const resident = 'r3';
  const dialog = document.getElementById('dialog');
  const frame = document.getElementById('bench');
  const open = document.getElementById('openBench');
  const guide = document.getElementById('guideResident');
  const next = document.getElementById('nextStep');
  const missionId = 'bandi-r4-pori-observatory';
  const rewardKey = missionId+':installation-v1';
  const saveKey = 'bandi:starlight:r4:pori-observatory:village:v1';
  let installed;
  let reward;
  let justInstalled=false;
  const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const poriSpot=scene.point(resident);
  const site=createObservatorySite(THREE);
  site.position.set(poriSpot.x-.75,poriSpot.y,poriSpot.z+4.05);
  const welcome=createObservatorySite(THREE,{preview:true});
  const start=scene.point('start');
  welcome.position.set(start.x+1.44,start.y,start.z+.83);
  world.scene.add(site,welcome);

  function install(result) {
    const observatory = createObservatoryDisplay(THREE,result);
    if (!observatory) return false;
    installed?.dispose();
    installed = observatory;
    reward = {tower:result.tower,base:result.base};
    observatory.group.position.copy(site.position);
    world.scene.add(observatory.group);
    site.visible=false;
    welcome.visible=false;
    next.textContent = '내가 쌓은 전망대에 별등이 켜졌어요.';
    return true;
  }

  try {install(JSON.parse(localStorage.getItem(saveKey)));} catch {}

  function updateResident() {
    open.hidden = dialog.open || !scene.near(resident);
    guide.hidden = dialog.open || !open.hidden;
  }

  function closeWorkbench() {
    if (!dialog.open) return;
    dialog.close();
    frame.removeAttribute('src');
    updateResident();
  }

  guide.addEventListener('click',()=>scene.travel(resident));
  open.addEventListener('click',()=>{
    if (!scene.near(resident) || dialog.open) return;
    scene.stop();
    frame.src = './pori_starlight_observatory-village.html';
    dialog.showModal();
    updateResident();
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeWorkbench();});
  window.addEventListener('message',event=>{
    const data = event.data;
    if (!dialog.open || event.origin!==location.origin || event.source!==frame.contentWindow ||
        data?.channel!=='bandi-starlight-r4-workbench-v1' || data.missionId!==missionId || data.rewardKey!==rewardKey) return;
    if (data.type==='workbench:complete' && data.result?.returned &&
        (!installed || reward.tower.heights.some((height,index)=>height!==data.result.tower?.heights?.[index])) && install(data.result)) {
      justInstalled=true;
      try {localStorage.setItem(saveKey,JSON.stringify(reward));}
      catch {next.textContent = '전망대는 완성됐어요. 이 기기에서는 결과를 저장할 수 없어요.';}
    }
    if (data.type==='workbench:return' || data.type==='workbench:close-request'){
      closeWorkbench();
      if(justInstalled&&!lowMotion.matches){
        const display=installed,start=performance.now();
        display.light(0);
        function ignite(now){
          if(display!==installed)return;
          const p=Math.min(1,(now-start)/820);
          display.light(p);
          if(p<1)requestAnimationFrame(ignite);
        }
        requestAnimationFrame(ignite);
      }
      justInstalled=false;
    }
  });
  scene.walk(resident);
  updateResident();
  if (new URLSearchParams(location.search).has('inspect')) {
    window.observatoryVillageInspect = ()=>({
      player:{x:player.g.position.x,z:player.g.position.z},
      reward:reward??null,
      blocks:installed?.group.children.filter(child=>child.name==='tower-block').length??0,
      lit:Boolean(installed?.group.getObjectByName('lit-beacon')),
      beaconPower:installed?.group.getObjectByName('lit-beacon')?.material.emissiveIntensity??0,
      welcomeScreen:welcome.visible?world.screen(welcome.position.clone().add(new THREE.Vector3(0,.42,0))):null,
      copies:world.scene.children.filter(child=>child.name==='bandi-r4-observatory').length,
      screen:installed?world.screen(installed.group.position.clone().add(new THREE.Vector3(0,.6,0))):null,
    });
  }
  status.hidden = true;
} catch(error) {
  status.textContent = '마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}
