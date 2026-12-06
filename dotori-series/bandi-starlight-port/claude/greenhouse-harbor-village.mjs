import {createScene} from '../../dokdo-post-game/scene.mjs';
import {BANDI_SCALE} from '../../dotori-tripo-cast/bandi/bandi-scale.mjs';
import {GLTFLoader} from '../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../dokdo-post-game/lib/three.module.min.js';
import {createGreenhouseDisplay,createGreenhouseWelcome} from './greenhouse-display.mjs';
import {lightHarborEvening} from '../harbor-evening.mjs';
import {createHarborExhibit} from '../harbor-exhibit.mjs';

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
  const resident = 'r1';
  lightHarborEvening(scene,resident);
  const exhibit = createHarborExhibit(scene,{
    label:'완성한 온실 보기',lift:.65,spread:[4.2,3.7],zoom:3.3,portraitZoom:3.55,
  });
  const dialog = document.getElementById('dialog');
  const frame = document.getElementById('bench');
  const open = document.getElementById('openBench');
  const guide = document.getElementById('guideResident');
  const next = document.getElementById('nextStep');
  const missionId = 'bandi-r4-dandan-greenhouse';
  const rewardKey = missionId+':cover-v1';
  const saveKey = 'bandi:starlight:r4:dandan-greenhouse:village:v1';
  let installed;
  let reward;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const welcome=createGreenhouseWelcome(THREE);
  const start=scene.point('start');
  welcome.position.set(start.x+2.5,start.y,start.z+.85);
  welcome.scale.setScalar(.84);
  welcome.rotation.y=-.24;
  world.scene.add(welcome);

  function install(result) {
    const greenhouse = createGreenhouseDisplay(THREE,result,.5);
    if (!greenhouse) return false;
    installed?.dispose();
    installed = greenhouse;
    reward = {faces:result.faces,design:result.design,areaM2:result.areaM2};
    const spot = scene.point(resident);
    greenhouse.group.position.set(spot.x+.25,spot.y,spot.z+2.65);
    world.scene.add(greenhouse.group);
    exhibit.install(greenhouse.group.position);
    welcome.visible=false;
    next.textContent = '내가 고른 무늬의 온실에서 새싹이 자라요.';
    return true;
  }

  try {install(JSON.parse(localStorage.getItem(saveKey)));} catch {}

  function updateResident() {
    open.hidden = dialog.open || !scene.near(resident);
    guide.hidden = dialog.open || !open.hidden;
  }

  let freshDisplay=null;
  function closeWorkbench() {
    if (!dialog.open) return;
    dialog.close();
    frame.removeAttribute('src');
    updateResident();
    const group=freshDisplay;
    freshDisplay=null;
    if(group)exhibit.focus();
    if(group&&!reducedMotion.matches){
      const started=performance.now();
      group.scale.setScalar(.44);
      const rise=now=>{
        if(group!==installed?.group)return;
        const t=Math.min(1,(now-started)/550);
        group.scale.setScalar(.44+.06*(1-(1-t)**3));
        if(t<1)requestAnimationFrame(rise);
      };
      requestAnimationFrame(rise);
    }
  }

  guide.addEventListener('click',()=>scene.travel(resident));
  open.addEventListener('click',()=>{
    if (!scene.near(resident) || dialog.open) return;
    scene.stop();
    frame.src = './dandan_windbreak_greenhouse-village.html';
    dialog.showModal();
    updateResident();
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeWorkbench();});
  window.addEventListener('message',event=>{
    const data = event.data;
    if (!dialog.open || event.origin!==location.origin || event.source!==frame.contentWindow ||
        data?.channel!=='bandi-starlight-r4-workbench-v1' || data.missionId!==missionId || data.rewardKey!==rewardKey) return;
    if (data.type==='workbench:complete' && data.result?.completed &&
        (!installed || reward.design!==data.result.design) && install(data.result)) {
      freshDisplay=installed.group;
      try {localStorage.setItem(saveKey,JSON.stringify(reward));}
      catch {next.textContent = '온실은 완성됐어요. 이 기기에서는 결과를 저장할 수 없어요.';}
    }
    if (data.type==='workbench:return' || data.type==='workbench:close-request') closeWorkbench();
  });
  scene.walk(resident);
  updateResident();
  if (new URLSearchParams(location.search).has('inspect')) {
    window.greenhouseVillageInspect = ()=>({
      player:{x:player.g.position.x,z:player.g.position.z},
      welcomeScreen:welcome.visible?world.screen(welcome.position.clone().add(new THREE.Vector3(0,.5,0))):null,
      reward:reward??null,
      panels:installed?.group.children.filter(child=>child.isMesh).length??0,
      copies:world.scene.children.filter(child=>child.name==='bandi-r4-greenhouse').length,
      screen:installed?world.screen(installed.group.position.clone().add(new THREE.Vector3(0,.6,0))):null,
    });
  }
  status.hidden = true;
} catch(error) {
  status.textContent = '마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}
