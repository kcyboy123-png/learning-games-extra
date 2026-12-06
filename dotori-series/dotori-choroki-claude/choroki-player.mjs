// Choroki as the walker: the Tripo game model (choroki-walk.glb, one skin, one in-place walk clip) replaces the rabbit's look.
// The rabbit's meshes stay in the scene but hidden, so movement, collision, camera and saves are the engine's own.
import {GLTFLoader} from './village/vendor/three-r162/GLTFLoader.js';
import * as T from './lib/three.module.min.js';

// Distance the walker covers in one walk cycle, so steps match the ground instead of sliding.
const STRIDE=1.65;

export async function attachChoroki(world){
 const gltf=await new GLTFLoader().loadAsync(new URL('./assets/choroki-walk.glb',import.meta.url).href);
 const model=gltf.scene,clip=gltf.animations[0],player=world.player;
 // In-place clip: drop the hips' forward/sideways drift but keep the bob.
 for(const t of clip.tracks)if(/Hips\.position$/.test(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}
 const mixer=new T.AnimationMixer(model),walk=mixer.clipAction(clip);walk.play();
 // Standing pose: the two clip frames where the feet pass each other (left step and right step), held half and half,
 // so the swinging arms and tail average out to a calm stance instead of freezing mid-swing.
 const left=model.getObjectByName('mixamorigLeftFoot'),right=model.getObjectByName('mixamorigRightFoot'),a=new T.Vector3(),b=new T.Vector3();
 const gap=[];for(let k=0;k<48;k++){const t=k/48*clip.duration;mixer.setTime(t);model.updateMatrixWorld(true);left.getWorldPosition(a);right.getWorldPosition(b);gap.push([Math.hypot(a.x-b.x,a.z-b.z),t]);}
 const half=gap.length/2,pick=list=>list.reduce((m,g)=>g[0]<m[0]?g:m)[1];
 const standTimes=[pick(gap.slice(0,half)),pick(gap.slice(half))];
 const stands=standTimes.map(t=>{const s=mixer.clipAction(clip.clone());s.play();s.timeScale=0;s.time=t;return s;});
 const weigh=w=>{walk.setEffectiveWeight(w);stands.forEach(s=>s.setEffectiveWeight((1-w)/2));};

 // Normalise in the standing pose: feet on the floor, same height as the rabbit, facing +Z like the engine's walker.
 weigh(0);stands.forEach((s,i)=>s.time=standTimes[i]);mixer.update(0);model.updateMatrixWorld(true);
 const keep=player.g.children.filter(c=>c.name!=='actor-ground-shadow');
 const rabbitBox=new T.Box3();keep.forEach(c=>rabbitBox.expandByObject(c));
 const box=new T.Box3().setFromObject(model,true),height=box.max.y-box.min.y;
 const scale=(rabbitBox.max.y-rabbitBox.min.y)/height;
 const holder=new T.Group();holder.name='choroki';holder.add(model);
 model.scale.setScalar(scale);model.position.set(-(box.min.x+box.max.x)/2*scale,-box.min.y*scale,-(box.min.z+box.max.z)/2*scale);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
 // The engine re-shows the rabbit every frame, so it moves into a hidden group instead of being toggled.
 const hidden=new T.Group();hidden.name='rabbit-hidden';hidden.visible=false;keep.forEach(c=>hidden.add(c));
 player.g.add(hidden,holder);

 let last=player.distance,cycle=0,blend=0;
 const frame=world.frame.bind(world);
 world.frame=(dt,...rest)=>{
  const travel=Math.max(0,player.distance-last);last=player.distance;
  const speed=dt>0?Math.min(1,travel/(dt*3.2)):0;
  blend+=(speed-blend)*(-Math.expm1(-dt*12));
  cycle=(cycle+travel/STRIDE)%1;
  walk.time=cycle*clip.duration;weigh(blend);mixer.update(0);
  frame(dt,...rest);
 };
 return {model,scale,standTime:standTimes,get blend(){return blend;}};
}
