// Pose the existing resident beside the work for the duration of care.
export function createCareCompanion(world,actor,spot,motion){
 const group=actor.g??actor;
 const picture=actor.g?null:group.children.find(child=>child.isSprite);
 const frame=world.frame.bind(world);
 let saved,angle,target,elapsed=0;
 world.frame=(dt,time,reduced)=>{
  if(saved&&target!==undefined){
   elapsed=reduced?1.25:Math.min(1.25,elapsed+dt);
   const turn=Math.min(1,elapsed/.27),ease=turn*turn*(3-2*turn);
   group.rotation.y=angle+Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*ease;
   const u=Math.max(0,Math.min(1,(elapsed-.27)/.72));
   const dip=motion==='nod'?Math.sin(Math.PI*u)**2:0;
   const hop=motion==='nod'?0:Math.sin(Math.PI*Math.max(0,Math.min(1,(u-.2)/.8)));
   if(actor.g)actor.careLift=hop*.15;
   else group.position.y=saved.position.y+hop*.24;
   group.scale.y=saved.scale*(1-dip*.12+hop*.035);
   group.rotation.x=saved.pitch+dip*.16;
   if(picture){
    const side=Math.sign(Math.sin(target-world.angle));
    picture.material.map.repeat.x=ease>=.5&&side>0?-1:1;
    picture.material.map.offset.x=picture.material.map.repeat.x<0?1:0;
    picture.material.rotation=-side*(ease*.12+hop*.09);
   }
  }
  frame(dt,time,reduced);
 };
 function reset(){
  if(!saved)return;
  target=undefined;
  group.rotation.y=angle;
  group.rotation.x=saved.pitch;
  if(actor.g)actor.careLift=0;
  group.position.y=spot?.y??saved.position.y;
  group.scale.y=saved.scale;
  if(picture){
   picture.material.rotation=0;
   picture.material.map.repeat.x=1;
   picture.material.map.offset.x=0;
  }
 }
 return {
  enter(){
   if(saved)return;
   saved={position:group.position.clone(),heading:group.rotation.y,pitch:group.rotation.x,scale:group.scale.y};
   if(spot)group.position.set(spot.x,spot.y,spot.z);
   angle=world.angle+.12;
   reset();
  },
  react(sites){
   if(!saved)return;
   const center=sites.reduce((sum,{point})=>sum.add(point),group.position.clone().set(0,0,0)).divideScalar(sites.length);
   target=Math.atan2(center.x-group.position.x,center.z-group.position.z);
   elapsed=0;
  },
  reset,
  leave(){
   if(!saved)return;
   reset();
   group.position.copy(saved.position);
   group.rotation.y=saved.heading;
   saved=null;
  }
 };
}
