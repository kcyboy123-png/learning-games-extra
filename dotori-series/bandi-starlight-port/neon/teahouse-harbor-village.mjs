import {createScene} from '../../dokdo-post-game/scene.mjs';
import {BANDI_SCALE} from '../../dotori-tripo-cast/bandi/bandi-scale.mjs';
import {GLTFLoader} from '../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../dokdo-post-game/lib/three.module.min.js';
import {createTeaReward,createTeaWelcome} from './teahouse-harbor-reward.mjs';

const {AnimationMixer,Group} = THREE;

const status=document.querySelector('output');
try {
  const gltf=await new GLTFLoader().loadAsync(new URL('../../dotori-tripo-cast/bandi/bandi-walk.glb',import.meta.url).href);
  const scene=createScene(document.querySelector('canvas'),updateResident);
  const {world}=scene;
  world.season(0,true);
  world.scene.background.set('#cadbe8');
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
  const resident='r4';
  const dialog=document.getElementById('dialog');
  const frame=document.getElementById('bench');
  const open=document.getElementById('openBench');
  const next=document.getElementById('nextStep');
  const guide=document.getElementById('guideResident');
  const key='bandi:starlight:r4:dongdong-teahouse:village:v1';
  const mission='bandi-r4-dongdong-teahouse';
  const rewardKey=mission+':served-v1';
  let reward=null;
  let servedTable=null;
  let servingStarted=0;
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const teaSpot=scene.point(resident);
  const startSpot=scene.point('start');
  const welcome=createTeaWelcome(THREE);
  welcome.position.set(startSpot.x+1.32,startSpot.y,startSpot.z+.75);
  welcome.rotation.y=-.25;
  world.scene.add(welcome);
  const waitingTable=createTeaWelcome(THREE);
  waitingTable.position.set(teaSpot.x+1.5,teaSpot.y,teaSpot.z-.38);
  waitingTable.rotation.y=-.22;
  world.scene.add(waitingTable);
  const teaMarker=new THREE.Mesh(
    new THREE.RingGeometry(.66,.76,36),
    new THREE.MeshBasicMaterial({color:0xffdb8b,transparent:true,opacity:.84,depthWrite:false})
  );
  teaMarker.name='dongdong-teahouse-marker';
  teaMarker.rotation.x=-Math.PI/2;
  teaMarker.position.set(teaSpot.x,teaSpot.y+.035,teaSpot.z);
  world.scene.add(teaMarker);

  function recognized(orders) {
    if(!Array.isArray(orders)||orders.length!==2)return false;
    return [[120,20,6,0],[134,25,5,9]].every((row,i)=>{
      const order=orders[i];
      return order && order.id==='order-'+(i+1) &&
        [order.totalCl,order.cupCl,order.cups,order.remainCl].every((n,j)=>n===row[j]);
    });
  }

  function showReward(orders) {
    if(!recognized(orders))return false;
    reward=orders;
    servedTable=createTeaReward(THREE,orders);
    const spot=scene.point(resident);
    servedTable.position.set(spot.x+1.5,spot.y,spot.z-.38);
    servedTable.rotation.y=-.22;
    servedTable.scale.setScalar(1.18);
    world.scene.add(servedTable);
    waitingTable.visible=false;
    next.textContent='내가 차린 찻자리 · '+orders[0].cups+'잔과 '+orders[1].cups+'잔 · 남은 차 '+(orders[1].remainCl/100).toFixed(2)+' L';
    return true;
  }

  try {showReward(JSON.parse(localStorage.getItem(key)));}
  catch {}

  function updateResident(){
    open.hidden=dialog.open||!scene.near(resident);
    guide.hidden=dialog.open||!open.hidden;
    teaMarker.visible=!dialog.open&&!reward;
  }
  function closeWorkbench(){
    if(!dialog.open)return;
    dialog.close();
    frame.removeAttribute('src');
    updateResident();
  }
  guide.addEventListener('click',()=>scene.travel(resident));
  open.addEventListener('click',()=>{
    if(!scene.near(resident)||dialog.open)return;
    scene.stop();
    frame.src='./dongdong-teahouse-village-resume.html?first-request';
    dialog.showModal();
    updateResident();
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeWorkbench();});
  window.addEventListener('message',event=>{
    const data=event.data;
    if(!dialog.open||event.origin!==location.origin||event.source!==frame.contentWindow||
       data?.channel!=='bandi-starlight-r4-workbench-v1'||
       data.missionId!==mission||data.rewardKey!==rewardKey)return;
    if(data.type==='workbench:complete' && !reward && showReward(data.orders)) {
      servedTable.userData.fresh=true;
      try {localStorage.setItem(key,JSON.stringify(reward));}
      catch {next.textContent='차는 다 준비했어요. 이 기기에서는 결과를 저장할 수 없어요.';}
    }
    if(data.type==='workbench:return') {
      closeWorkbench();
      if(!reward)next.textContent='동동이에게 말을 걸면 따르던 차를 이어서 준비할 수 있어요.';
      else if(servedTable.userData.fresh) {
        servedTable.userData.fresh=false;
        if(!reduceMotion.matches) {
          servingStarted=performance.now();
          const rise=now=>{
            const t=Math.min(1,(now-servingStarted)/560);
            servedTable.scale.setScalar(.87+.31*(1-(1-t)**3));
            if(t<1)requestAnimationFrame(rise);
          };
          requestAnimationFrame(rise);
        }
      }
    }
  });
  scene.walk(resident);
  updateResident();
  if(new URLSearchParams(location.search).has('inspect')){
    window.teaVillageInspect=()=>({
      player:{x:player.g.position.x,z:player.g.position.z},
      nearResident:scene.near(resident),
      teaMarkerVisible:teaMarker.visible,
      waitingTableVisible:waitingTable.visible,
      welcomeScreen:world.screen(welcome.position.clone().add(new THREE.Vector3(0,1.03,0))),
      reward:reward?.map(order=>[order.cups,order.remainCl])??null,
      display:servedTable?{
        cups:servedTable.children.filter(child=>child.name.startsWith('order-'))
          .map(row=>row.children.filter(child=>child.name==='served-cup').length),
        remainderCl:servedTable.getObjectByName('remaining-tea').userData.remainderCl,
        tables:world.scene.children.filter(child=>child.name==='dongdong-served-tea').length,
        screen:world.screen(servedTable.position.clone().add(new THREE.Vector3(0,.65,0)))
      }:null
    });
  }
  status.hidden=true;
} catch(error) {
  status.textContent='마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}





