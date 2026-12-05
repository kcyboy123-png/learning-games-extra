import {toCell,toWorld,walkable,GROUND_Y,ROAD_Y} from './grid.mjs?v=perf1';
import {naturalFeature} from './landscape.mjs?v=perf1';
import {gardenBlocksGuest} from './garden-accents.mjs?v=guest-paths-20261206';

const directions=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];

export function guestWalkable(state,roads,x,y){
 if(!walkable(state,x,y,roads))return false;
 const key=`${x},${y}`;
 return roads.has(key)||state.landscape?.cleared?.includes(key)||
  (naturalFeature(x,y)!=='tree'&&!gardenBlocksGuest(x,y));
}

export function guestStepClear(state,roads,x,y,dx,dz){
 return guestWalkable(state,roads,x+dx,y+dz)&&
  (!dx||!dz||(guestWalkable(state,roads,x+dx,y)&&guestWalkable(state,roads,x,y+dz)));
}

export function placeVillageGuest(actor,home,roads){
 const [x,y]=home,point=toWorld(x,y);
 actor.root.position.set(point.x,roads.has(home.join(','))?ROAD_Y:GROUND_Y,point.z);
 actor.roam={home,previous:null,wait:1.4+actor.order*.6,turn:actor.order*2,step:null,distance:0};
}

export function advanceVillageGuest(actor,state,roads,dt,nearActor){
 const roam=actor.roam,p=actor.root.position;
 if(!roam.step){
  roam.wait-=dt;
  if(roam.wait>0)return false;
  const {gx,gy}=toCell(p.x,p.z),[hx,hy]=roam.home;
  let backtrack;
  for(let i=0;i<directions.length;i++){
   const [dx,dz]=directions[(roam.turn+i*3)%directions.length],x=gx+dx,y=gy+dz;
   if(Math.max(Math.abs(x-hx),Math.abs(y-hy))>3||!guestStepClear(state,roads,gx,gy,dx,dz))continue;
   const to=toWorld(x,y);
   if(nearActor(x,y,to,actor))continue;
   const step={gx,gy,dx,dz,x:p.x,z:p.z,to,length:Math.hypot(to.x-p.x,to.z-p.z),elapsed:0};
   if(roam.previous?.[0]===x&&roam.previous[1]===y){backtrack=step;continue;}
   roam.step=step;
   break;
  }
  roam.step??=backtrack??null;
  roam.turn=(roam.turn+3)%directions.length;
  if(!roam.step){roam.wait=1.1;return false;}
 }
 const step=roam.step,duration=step.length/(1.17+actor.order*.045);
 step.elapsed=Math.min(duration,step.elapsed+dt);
 const u=step.elapsed/duration;
 // Ease into and out of the short tile-to-tile walk without changing its direction.
 const v=u-.075*Math.sin(u*Math.PI*2);
 const x=step.x+(step.to.x-step.x)*v,z=step.z+(step.to.z-step.z)*v;
 roam.distance+=Math.hypot(x-p.x,z-p.z);
 const cell=toCell(x,z);
 p.set(x,roads.has(`${cell.gx},${cell.gy}`)?ROAD_Y:GROUND_Y,z);
 actor.restHeading=Math.atan2(step.to.x-step.x,step.to.z-step.z);
 if(u===1){
  roam.previous=[step.gx,step.gy];
  roam.step=null;
  roam.wait=.85+(roam.turn%4)*.31+actor.order*.12;
 }
 return true;
}

export function guestView(camera,heading,previous){
 const sector=Math.PI/4,relative=camera-heading;
 if(previous!==undefined){
  const delta=relative-previous*sector;
  if(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<sector/2+.045)return previous;
 }
 return (Math.round(relative/sector)%8+8)%8;
}
