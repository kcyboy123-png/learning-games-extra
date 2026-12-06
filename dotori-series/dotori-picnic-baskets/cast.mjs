import * as T from './lib/three.module.min.js';
import {GLTFLoader} from './village/vendor/three-r162/GLTFLoader.js';

const loader=new T.TextureLoader();
function picture(file,height){
 const map=loader.load(file);map.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map,alphaTest:.4,transparent:false,depthWrite:true}));
 sprite.center.set(.5,0);sprite.userData.height=height;sprite.scale.set(height*.8,height,1);
 map.onUpdate=()=>{const {width,height:h}=map.image;sprite.scale.set(height*width/h,height,1);};
 return sprite;
}

export function mongsilPlayer(world){
 const p=world.player,art=p.rabbitArt,sprite=picture('assets/mongsil.png',1.62);
 sprite.name='mongsil-preview';
 if(art){art.sprite.removeFromParent();art.sprite=new T.Sprite(art.sprite.material);}
 p.g.add(sprite);
 new GLTFLoader().loadAsync(new URL('./assets/mongsil.glb',import.meta.url).href).then(({scene:model})=>{
  const mesh=model.getObjectByProperty('isMesh',true);
  const left=mesh?.morphTargetDictionary?.StepLeft;
  const right=mesh?.morphTargetDictionary?.StepRight;
  if(left===undefined||right===undefined)throw new Error('Missing Mongsil walk poses');
  const holder=new T.Group();
  holder.name='mongsil';
  const box=new T.Box3().setFromObject(model);
  const scale=1.62/(box.max.y-box.min.y);
  model.scale.setScalar(scale);
  model.position.y=-box.min.y*scale;
  holder.add(model);
  p.g.add(holder);
  sprite.removeFromParent();
  sprite.material.map.dispose();
  sprite.material.dispose();

  // Walk follows ground travel, including the final step to a tap destination.
  const frame=world.frame.bind(world);
  let lastDistance=p.distance,blend=0;
  world.frame=(dt,time,reduced)=>{
   const travel=Math.max(0,p.distance-lastDistance);
   lastDistance=p.distance;
   const speed=dt>0?Math.min(1,travel/(dt*2.3)):0;
   blend+=(speed-blend)*(-Math.expm1(-dt*18));
   const step=reduced?0:Math.sin(p.distance/.78*2*Math.PI)*blend;
   mesh.morphTargetInfluences[left]=Math.max(0,step);
   mesh.morphTargetInfluences[right]=Math.max(0,-step);
   holder.position.y=reduced?0:Math.abs(step)*.018;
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
 (function idle(now){sprite.position.y=Math.abs(Math.sin(now/520))*.03;requestAnimationFrame(idle);})(0);
 return g;
}
