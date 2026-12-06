// Place-marking plants for the two yards, built only from the village's own decoration helpers (no new image or model files).
import * as T from './lib/three.module.min.js';
import {villageBench,villageFlower,villageClump,villageBall} from './village/world.mjs?v=tablet-performance-20261202';

const rand=s=>()=>((s=(s*16807)%2147483647)/2147483647);
// A fixed seed keeps every load identical, so before/after captures line up.
export function scatter(n,[x0,x1,z0,z1],seed=7){const r=rand(seed);return Array.from({length:n},()=>[x0+(x1-x0)*r(),z0+(z1-z0)*r(),r()]);}
const low=(spots,draw,scale)=>{const g=new T.Group();for(const [x,z,k] of spots){const p=new T.Group();p.position.set(x,0,z);p.scale.setScalar(scale);p.rotation.y=k*6;draw(p,k);g.add(p);}return g;};
// Daisies: the village flower with white petals and its yellow eye, shrunk to ankle height.
export const daisies=(spots,color='#fbfaf2',scale=.48)=>low(spots,p=>villageFlower(p,0,0,color),scale);
// Clover: the three-leaf rosette the village uses under its flower patches, laid flat.
export const clover=spots=>low(spots,p=>{for(let i=0;i<3;i++){const a=i*2.094,leaf=villageBall(p,i%2?'#7fa857':'#8ea969',Math.sin(a)*.07,.03,Math.cos(a)*.07,.08,.022,.08);leaf.rotation.y=a;}},1);
// Hydrangea: the village hydrangea-garden recipe (leafy clump with a ring of florets), one bush.
export function hydrangea(x,z,color,size=1){
 const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(.6*size);
 villageClump(g,'#79985f',0,.33,0,.45,.28,.4);
 for(let j=0;j<8;j++){const t=j*2.399;villageBall(g,color,Math.sin(t)*.28,.57+(j%2)*.13,Math.cos(t)*.24,.18,.15,.17);}
 return g;
}
// The village park bench.
export function bench(x,z,turn=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=turn;g.scale.setScalar(.6);villageBench(g,0,0);return g;}
// Soft golden light under a finished piece of work; strength 0..1 follows the grow animation.
let glowTex;
export function glow(w,d){
 if(!glowTex){const c=document.createElement('canvas');c.width=c.height=128;const p=c.getContext('2d'),grad=p.createRadialGradient(64,64,8,64,64,64);
  grad.addColorStop(0,'rgba(255,236,170,1)');grad.addColorStop(.55,'rgba(255,224,140,.55)');grad.addColorStop(1,'rgba(255,220,130,0)');p.fillStyle=grad;p.fillRect(0,0,128,128);
  glowTex=new T.CanvasTexture(c);glowTex.colorSpace=T.SRGBColorSpace;}
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending}));
 m.rotation.x=-Math.PI/2;m.position.y=.07;m.renderOrder=1;m.visible=false;
 m.userData.set=(on,k)=>{m.visible=on;m.material.opacity=on?k:0;};return m;
}
