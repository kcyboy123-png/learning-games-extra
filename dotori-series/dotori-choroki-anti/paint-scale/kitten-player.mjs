import {attachChorokiModel} from '../../dotori-tripo-cast/refresh-20261208/choroki-player.mjs';
import {GLTFLoader} from './village/vendor/three-r162/GLTFLoader.js';
import * as T from './lib/three.module.min.js';

// Local character study. All coordinates are relative to the soles, facing +Z.
async function attachLegacyChoroki(world) {
  const player = world.player;
  const original = player.g.children.filter(c => c.name !== 'actor-ground-shadow');
  const bounds = new T.Box3();
  original.forEach(c => bounds.expandByObject(c));
  const root=(await new GLTFLoader().loadAsync(new URL('./choroki.glb',import.meta.url).href)).scene;
  const neck = new T.Group();
  neck.position.set(0,.55,0);
  root.add(neck);
  for (const name of ['head','ear-1','ear1','forelock']) {
    const part=root.getObjectByName(name);
    part.position.sub(neck.position);
    neck.add(part);
  }
  neck.rotation.x=-.28;
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.material.emissiveMap=o.material.map;
    o.material.emissive.setRGB(.54,.54,.54);
    o.material.color.setRGB(.64,.64,.64);
  });
  const height=new T.Box3().setFromObject(root).getSize(new T.Vector3()).y;
  const scale=.72*(bounds.max.y-bounds.min.y)/height;
  root.scale.setScalar(scale);
  const legs=['leg-1','leg1'].map(name=>root.getObjectByName(name));
  const arms=['arm-1','arm1'].map(name=>root.getObjectByName(name));
  const tail=root.getObjectByName('tail');
  // Move the pivot from the raised tip to the attachment at the hip.
  const tailPivot=new T.Group();
  tailPivot.position.set(-.11,.22,-.09); root.add(tailPivot);
  tail.position.sub(tailPivot.position);tailPivot.add(tail);
  const hidden=new T.Group(); hidden.visible=false;
  original.forEach(c=>hidden.add(c));player.g.add(hidden,root);
  let previous=player.distance,phase=0,blend=0;
  const frame=world.frame.bind(world);
  world.frame=(dt,...rest)=>{
    frame(dt,...rest);
    const travel=Math.max(0,player.distance-previous); previous=player.distance;
    phase+=travel*5;blend+=(Math.min(1,travel/Math.max(.001,dt*2))-blend)*(1-Math.exp(-dt*15));
    const step=Math.sin(phase)*blend;
    legs.forEach((leg,i)=>{leg.rotation.x=(i?1:-1)*step*.34;});
    arms.forEach((arm,i)=>{arm.rotation.x=(i?-1:1)*step*.39;});
    root.position.y=.012*scale*Math.abs(step);tailPivot.rotation.y=.13*step;
  };
  return {model:root,scale,get blend(){return blend;}};
}

export async function attachChoroki(world) {
  try {
    return await attachChorokiModel(world, GLTFLoader);
  } catch (error) {
    console.warn("초록이 새 모델을 불러오지 못했습니다.", error);
    return attachLegacyChoroki(world);
  }
}
