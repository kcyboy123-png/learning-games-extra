import * as T from '../lib/three.module.min.js';
import {toWorld,GROUND_Y} from './grid.mjs?v=perf1';
import {addShapedAccentTree} from './accent-tree.mjs?v=orchard-branches-20261205';

// These accents use the shapes of the studio's props with the town's own scale and palette.
const plots=[
 [8,6,'arch',-Math.PI/2],
 [9,7,'lantern',-Math.PI/2],
 [8,8,'fruit',0],
 [4,3,'pink',0],
 [8,5,'cream',0],
 [8,9,'coastal',0],
];

export function gardenBlocksGuest(x,y){
 return plots.some(([gx,gy,type])=>gx===x&&gy===y&&type!=='coastal');
}

export function gardenPlotSignature(occupied,cleared){
 return plots.map(([x,y])=>allowed(x,y,occupied,cleared)?1:0).join('');
}
function allowed(x,y,occupied,cleared){
 const key=x+','+y;
 return !occupied.has(key)&&!cleared.has(key);
}

export function addGardenAccents(parent,occupied,cleared,{ball,box,taper,cylinder,patch,merge}){
 for(const [x,y,type,rotation] of plots){
  if(!allowed(x,y,occupied,cleared))continue;
  const point=toWorld(x,y),group=new T.Group();
  group.name='town-accent-'+type;
  group.position.set(point.x,GROUND_Y,point.z);
  group.rotation.y=rotation;
  if(type==='arch'){
   for(const side of [-1,1]){
    taper(group,'#8d694e',side*.67,.68,0,.095,1.36);
    box(group,'#b1a28b',side*.67,.07,0,.26,.14,.25);
   }
   box(group,'#ad8562',0,1.37,0,1.65,.115,.22);
   for(let i=0;i<7;i++){
    const x=(i-3)*.20,y=1.42+.11*(1-Math.abs(x));
    for(const [dx,dz] of [[-.046,.03],[.046,.03],[0,-.055]])ball(group,i%2?'#e5afbc':'#f4d5cc',x+dx,y,dz,.076,.084,.078);
    if(i%2===0)ball(group,'#819461',x,y-.12,.10,.11,.055,.08);
   }
  }else if(type==='lantern'){
   cylinder(group,'#a99d83',0,.055,0,.28,.11);
   taper(group,'#b3ab95',0,.19,0,.11,.25);
   box(group,'#a29b83',0,.34,0,.34,.075,.31);
   box(group,'#a8a18c',0,.43,0,.25,.18,.23);
   box(group,'#c4b78e',0,.425,.118,.10,.078,.01);
   const top=cylinder(group,'#9c9d83',0,.56,0,.23,.09);
   top.scale.x*=.94;
   ball(group,'#abab94',0,.62,0,.052);
  }else if(type==='coastal'){
   for(let i=0;i<7;i++){
    const a=i*2.399,spread=.17+(.04*i);
    const leaf=ball(group,i%2?'#70845e':'#889974',Math.cos(a)*spread,.075,Math.sin(a)*spread,.18,.065,.085);
    leaf.rotation.y=-a;
   }
   patch(group,.27,-.12,'#c9c2a6');
  }else if(type==='fruit'||type==='cream'){
   addShapedAccentTree(group,type);
   patch(group,.31,.23,'#e6cda0');
  }else{
   const palette=['#dda7b3','#efc9c7'];
   taper(group,'#87634a',0,.43,0,.115,.86);
   const canopy=[
    [0,1.10,0,.43],[-.34,1.05,.13,.29],[.34,1.10,.06,.32],[.08,1.41,-.07,.33],
    [-.20,1.26,-.27,.31],[.07,1.19,.30,.31],[-.35,1.27,.16,.22],[.27,1.38,.14,.22],
    [.24,1.21,-.30,.25],[-.29,1.15,.32,.21],
   ];
   canopy.forEach(([x,y,z,r],i)=>ball(group,palette[i%2],x,y,z,r,r*.82,r*.92));
   for(let i=0;i<5;i++){
    const a=.45+i*2.40,y=1.08+(i%3)*.145,r=.48-(i%3)*.07;
    const petal='#f3d2cc';
    ball(group,petal,Math.cos(a)*r,y,Math.sin(a)*r,.063,.055,.065);
   }
   patch(group,.31,.23,'#e6cda0');
  }
  merge(group);
  parent.add(group);
 }
}
