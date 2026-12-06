import {strollRouter} from '../dokdo-post-game/stroll-route.mjs?v=encore-20261119';

export function ribbonStrollRouter(stand){
 const route=strollRouter(stand);
 return (from,to)=>{
  const direct=route(from,to);
  if(direct.length || !stand(from.x,from.z))return direct;

  // Manual walking can stop closer to an edge than the route grid allows.
  // Find a short connector using exactly the same ground check as walking.
  for(const distance of [.2,.4,.6]){
   for(let direction=0;direction<8;direction++){
    const angle=direction*Math.PI/4,dx=Math.cos(angle)*distance,dz=Math.sin(angle)*distance;
    const steps=Math.ceil(distance/.04);
    let clear=true;
    for(let i=1;i<=steps;i++){
     if(!stand(from.x+dx*i/steps,from.z+dz*i/steps)){clear=false;break;}
    }
    if(!clear)continue;
    const start={x:from.x+dx,z:from.z+dz};
    const continuation=route(start,to);
    if(continuation.length)return [start,...continuation];
   }
  }
  return [];
 };
}
