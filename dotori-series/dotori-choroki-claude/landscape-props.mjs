// Shared village landscaping uses upright WebP sprites and the sculpted tree by the drying rack.
// Decoration only: walking, collision and routes are untouched, so props are kept off the walking lines.
import * as T from './lib/three.module.min.js';
import {addShapedAccentTree} from './village/accent-tree.mjs';

// [image, x, z, height, ground y] in world units; the image's aspect ratio sets the width.
// The arch stands just left of the start spot, clear of 모모 and the stone path, so the walker sets off past it.
export const ENTRANCE=[['welcome-arch',-5.3,8.5,2.3],['daisy',-6.4,9.6,.7],['daisy',-4.3,7.3,.7]];
// Cream tree behind the drying rack, clover tucked beside the rack's legs.
export const PRINT_SPOT=[['white-blossom-tree',10.1,14.2,3.5],['clover',9.3,16.0,.42]];
// Keep the bench legs on the boards without taking up the middle of the deck.
export const WINDOW_SPOT=[['bench',8.15,20.05,1.15,.21],['hydrangea',8.6,20.9,.8,.33]];

export function landscape(world,props){
 const group=new T.Group();group.name='landscape-props';world.scene.add(group);
 const loader=new T.TextureLoader(),cache={};
 for(const [name,x,z,h,y=.1] of props){
  if(name==='white-blossom-tree'){
   const tree=new T.Group();
   addShapedAccentTree(tree,'cream');
   const bounds=new T.Box3().setFromObject(tree);
   const scale=h/(bounds.max.y-bounds.min.y);
   tree.name=name;
   tree.scale.setScalar(scale);
   tree.position.set(x,y-bounds.min.y*scale,z);
   group.add(tree);
   continue;
  }
  const tex=cache[name]??=loader.load(new URL('./assets/landscape/'+name+'.webp',import.meta.url).href,t=>{
   t.colorSpace=T.SRGBColorSpace;group.children.filter(s=>s.userData.name===name).forEach(s=>s.scale.set(s.userData.h*t.image.width/t.image.height,s.userData.h,1));
  });
  // alphaTest keeps the gaps (like the arch opening) see-through and lets the walker pass in front or behind correctly.
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,alphaTest:.5,transparent:false}));
  s.center.set(.5,.02);s.position.set(x,y,z);s.scale.set(h,h,1);s.userData={name,h};group.add(s);
 }
 return group;
}
