import {createScene} from '../../dokdo-post-game/scene.mjs';
import {BANDI_SCALE} from './bandi-scale.mjs';
import {GLTFLoader} from '../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import {AnimationMixer,Group} from '../../dokdo-post-game/lib/three.module.min.js';

const status=document.querySelector('output');
try {
  const gltf=await new GLTFLoader().loadAsync(new URL('./bandi-walk.glb',import.meta.url).href);
  const {world}=createScene(document.querySelector('canvas'),()=>{});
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
  status.hidden=true;
} catch(error) {
  status.textContent='마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}
