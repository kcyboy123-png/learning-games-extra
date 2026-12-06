// The student's finished work, set up at the riverside exhibit on the village map. The map itself is untouched.
import * as T from './lib/three.module.min.js';

// kind 'rack': a drying rack with the postcard pegged on it. kind 'window': a window frame whose glass light falls on the path in front.
export function exhibit(world,[x,z],kind){
 const g=new T.Group();g.position.set(x,.1,z);g.visible=false;world.scene.add(g);
 const wood=new T.MeshLambertMaterial({color:'#7a5a3a'});
 const box=(w,h,d,px,py,pz)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),wood);m.position.set(px,py,pz);g.add(m);};
 const plane=(w,h,extra={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({side:T.DoubleSide,...extra}));g.add(m);return m;};
 let face,light;
 if(kind==='rack'){
  box(.08,1.6,.08,-.95,.8,0);box(.08,1.6,.08,.95,.8,0);box(2,.04,.04,0,1.5,0);
  face=plane(1.5,1);face.position.set(0,.98,.04);
  for(const px of [-.5,.5])box(.06,.16,.05,px,1.47,.06);
 }else if(kind==='cloth-sign'){
  box(.085,2.1,.10,-.72,1.05,0);
  box(.085,2.1,.10,.72,1.05,0);
  box(1.56,.1,.38,0,2.02,0);
  box(.025,.29,.025,-.42,1.85,.03);
  box(.025,.29,.025,.42,1.85,.03);
  face=plane(1.2,.8,{transparent:true});
  face.position.set(0,1.31,.055);
 }else{
  box(.1,2.1,.1,-.7,1.05,0);box(.1,2.1,.1,.7,1.05,0);box(1.5,.1,.1,0,2.1,0);box(1.5,.1,.1,0,.18,0);
  face=plane(1.3,1.82,{transparent:true,opacity:.92});face.position.set(0,1.14,0);
  // Light through the glass lands on the deck in front (clear of the walker at H), drawn from the same shape coordinates.
  light=plane(1.7,2.3,{transparent:true,opacity:.85,depthWrite:false});
  light.rotation.x=-Math.PI/2;light.position.set(1.2,.33,2.8);
  if(kind==='shade'){
   box(1.55,.10,.35,0,.18,.13);
   box(1.62,.09,.32,0,2.18,.08);
   light.position.x=.95;
  }
 }
 const textures=[];
 const texture=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t;};
 let popStart=0;
 const grow=now=>{const k=Math.min(1,(now-popStart)/600);g.scale.setScalar(.01+.99*(1-(1-k)**3));if(k<1)requestAnimationFrame(grow);};
 const revealShade=now=>{
  const elapsed=now-popStart;
  face.material.opacity=.92*Math.min(1,elapsed/380);
  light.material.opacity=.85*Math.max(0,Math.min(1,(elapsed-320)/510));
  if(elapsed<830)requestAnimationFrame(revealShade);
 };
 return {
  paint({face:fc,light:lc}){textures.splice(0).forEach(t=>t.dispose());face.material.map=texture(fc);face.material.needsUpdate=true;if(light&&lc){light.material.map=texture(lc);light.material.needsUpdate=true;}},
  show(visible){g.visible=visible;},
  get visible(){return g.visible;},
  group:g,
  pop(){
   g.visible=true;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   popStart=performance.now();
   if(kind==='shade'){
    face.material.opacity=0;light.material.opacity=0;
    requestAnimationFrame(revealShade);
   }else requestAnimationFrame(grow);
  }
 };
}
