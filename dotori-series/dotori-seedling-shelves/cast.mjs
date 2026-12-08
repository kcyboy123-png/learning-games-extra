import {createHeroMotion} from '../dotori-tripo-cast/refresh-20261208/hero-motion.mjs';
import * as T from './lib/three.module.min.js';

async function loadMongsil(){
 const { GLTFLoader } = await import('./village/vendor/three-r162/GLTFLoader.js');
 const source=new URL('../dotori-tripo-cast/refresh-20261208/mongsil-v2.glb',import.meta.url);
 const gltf=new GLTFLoader();
 if(typeof DecompressionStream==='function'){
  try{
   const response=await fetch(new URL('../dotori-tripo-cast/refresh-20261208/mongsil-v2.glb.gz',import.meta.url),{priority:'low'});
   if(response.ok&&response.body){
    const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
    return await gltf.parseAsync(await new Response(stream).arrayBuffer(),new URL('.',source).href);
   }
  }catch{
   // Keep the original available if the compressed representation fails.
  }
 }
 return gltf.loadAsync(source.href);
}

const loader=new T.TextureLoader();
function picture(file,height){
 const map=loader.load(file);map.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map,alphaTest:.4,transparent:false,depthWrite:true}));
 sprite.center.set(.5,0);sprite.userData.height=height;sprite.scale.set(height*.8,height,1);
 map.onUpdate=()=>{const {width,height:h}=map.image;sprite.scale.set(height*width/h,height,1);};
 return sprite;
}

export function mongsilPlayer(world){
  // Give four-gigabyte devices a smaller render target while keeping the same scene.
  if (navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 2) {
    const budget = world.renderBudget;
    budget.max = Math.min(budget.max, .85);
    budget.scale = Math.min(budget.scale, budget.max);
    world.sun.shadow.mapSize.set(1024, 1024);
    world.resize();
  }
 const p=world.player,art=p.rabbitArt,sprite=picture(new URL('../dotori-tripo-cast/refresh-20261208/mongsil-v2-preview.webp', import.meta.url).href,1.43);
 sprite.name='mongsil-preview';
 if(art){art.sprite.removeFromParent();art.sprite=new T.Sprite(art.sprite.material);}
 p.g.add(sprite);
 loadMongsil().then(({scene:model})=>{
  const mesh=model.getObjectByProperty('isMesh',true);
  const left=mesh?.morphTargetDictionary?.StepLeft;
  const right=mesh?.morphTargetDictionary?.StepRight;
  if(left===undefined||right===undefined)throw new Error('Missing Mongsil walk poses');
  // Keep the wool's color while softening the hard creases under the village sun.
  const material = mesh.material;
  material.normalScale.multiplyScalar(.14);
  material.metalness = 0;
  material.roughnessMap = null;
  material.roughness = .91;
  material.color.multiplyScalar(.53);
  material.emissiveMap = material.map;
  material.emissive.setScalar(.47);
  const holder=new T.Group();
  holder.name='mongsil';
  const box=new T.Box3().setFromObject(model);
  const scale=1.43/(box.max.y-box.min.y);
  model.scale.setScalar(scale);
  model.position.y=-box.min.y*scale;
  holder.add(model);
  p.g.add(holder);
  sprite.removeFromParent();
  sprite.material.map.dispose();
  sprite.material.dispose();

  // Walk follows ground travel, including the final step to a tap destination.
  const frame=world.frame.bind(world);
  const motion = createHeroMotion(p, model, mesh, 'mongsil');
  world.frame=(dt,time,reduced)=>{
   motion.update(dt, reduced);
   frame(dt,time,reduced);
  };
 }).catch(error=>console.warn('Mongsil model unavailable; using the preview.',error));
 return sprite;
}

// A resident who is not in the engine's six-neighbour rig: a picture with the same ground ring shadow.
export function residentPicture(world,file,at,height=1.55){
 const g=new T.Group(),sprite=picture(file,height);g.add(sprite);
 const shadow=new T.Mesh(new T.CircleGeometry(.36,24),new T.MeshBasicMaterial({color:'#2f3b26',transparent:true,opacity:.22,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.02;shadow.scale.set(1,.6,1);g.add(shadow);
 g.position.set(at.x,at.y??.103,at.z);world.scene.add(g);
 const frame=world.frame.bind(world);
 world.frame=(dt,time,reduced)=>{
  sprite.position.y=reduced?0:Math.abs(Math.sin(time/.52))*.03;
  frame(dt,time,reduced);
 };
 return g;
}
