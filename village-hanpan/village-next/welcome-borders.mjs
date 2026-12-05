import * as T from '../lib/three.module.min.js';
import {GROUND_Y,toWorld} from './grid.mjs?v=perf1';

const groundcover=[
 ['daisy', .42],
 ['hydrangea', .57],
 ['clover', .23],
];
const colors={hydrangea:'#e6ead5',azalea:'#e9e7d9'};
const materials=new Map();
function material(name){
 if(materials.has(name))return materials.get(name);
 const sprite=new T.SpriteMaterial({alphaTest:.38,depthWrite:true,color:colors[name]??'#fffaf0'});
 sprite.visible=false;
 const map=new T.TextureLoader().load(new URL(`./assets/woodland/${name}.webp`,import.meta.url).href,()=>{
  sprite.visible=true;
 });
 map.colorSpace=T.SRGBColorSpace;
 map.userData.shared=true;
 sprite.map=map;
 materials.set(name,sprite);
 return sprite;
}

const entranceGarden=[
 [4,6,'hydrangea',-.10,.24,.62,1.38],
 [6,6,'bench',-.60,.72,.62,1.4],
];

export function welcomePlotSignature(occupied,cleared){
 return entranceGarden.map(([x,y])=>openPlot(x,y,occupied,cleared)?1:0).join('');
}

function openPlot(x,y,occupied,cleared){
 const key=`${x},${y}`;
 return !occupied.has(key)&&!cleared.has(key);
}

export function plantWelcomeBorders(nature,keys,occupied,cleared,makeBench){
 const clearing=new T.Group();
 nature.userData.welcomeBorders=clearing;
 nature.add(clearing);
 function plant(x,y,name,dx,dz,height,widthRatio){
  const sprite=new T.Sprite(material(name)),p=toWorld(x,y);
  sprite.position.set(p.x+dx,GROUND_Y,p.z+dz);
  sprite.scale.set(height*widthRatio,height,1);
  sprite.center.set(.5,.035);
  clearing.add(sprite);
 }
 // Ornament the grass edge without occupying tiles or covering the main road.
 for(const [x,y,name,dx,dz,height,widthRatio] of entranceGarden){
  if(!openPlot(x,y,occupied,cleared))continue;
  if(name==='bench'){
   const p=toWorld(x,y);
   const seat=new T.Group();
   seat.name='welcome-bench';
   seat.position.set(p.x+dx,GROUND_Y,p.z+dz);
   seat.rotation.y=-Math.PI/2;
   seat.scale.setScalar(height/.8);
   makeBench(seat,0,0);
   clearing.add(seat);
  }else plant(x,y,name,dx,dz,height,widthRatio);
 }
 const flowers=keys.filter(([x,y,kind])=>kind!=='tree'&&x<=10&&y<=12);
 // Keep the sprite budget and reserve one existing flower plot farther along the lane.
 const azalea=flowers.find(([x,y])=>x===7&&y===5);
 if(azalea)plant(7,5,'azalea',-.34,.48,.60,1.40);
 flowers.filter(plot=>plot!==azalea)
  .sort(([ax,ay],[bx,by])=>Math.hypot(ax-5,ay-8)-Math.hypot(bx-5,by-8))
  .slice(0,azalea?6:7).forEach(([x,y],i)=>{
   const [name,height]=groundcover[(x+2*y)%groundcover.length];
   const side=x<5?1:-1;
   plant(x,y,name,side*(i%2?.44:.26),(i%3-1)*.27,height,name==='clover'?1.72:1.4);
  });
}