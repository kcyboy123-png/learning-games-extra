// The three delivered lamps, standing on the Dokdo arrival dock. Added on top of the engine's scene; the map itself is untouched.
import * as T from './lib/three.module.min.js';

const OFF='#8f8a78',ON='#fff0b0';
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);
 r.addColorStop(0,'rgba(255,236,170,1)');r.addColorStop(.4,'rgba(255,214,120,.45)');r.addColorStop(1,'rgba(255,214,120,0)');
 g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
// spots: three [x,y,z] places in world units, in delivery order (paper lamp, hooded guide lamp, glass lamp).
export function dockLights(world,spots){
 const group=new T.Group();group.visible=false;world.scene.add(group);
 const wood=new T.MeshLambertMaterial({color:'#7a5a3a'}),glowMap=glowTexture(),lamps=[],top=new T.Vector3();
 const part=(parent,geometry,material,y)=>{const m=new T.Mesh(geometry,material);m.position.y=y;parent.add(m);return m;};
 const lamp=(spot,glowY,build,glowSize=1.25)=>{
  const g=new T.Group();g.position.set(...spot);group.add(g);
  const shade=build(g,new T.MeshBasicMaterial({color:OFF}));
  const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  glow.position.y=glowY;glow.scale.setScalar(glowSize);g.add(glow);lamps.push({shade,glow,centre:new T.Vector3(spot[0],spot[1]+glowY,spot[2])});
 };
 lamp(spots[0],.42,(g,skin)=>{part(g,new T.CylinderGeometry(.26,.26,.08,20),wood,.04);return part(g,new T.CylinderGeometry(.22,.22,.56,20),skin,.38);});
 lamp(spots[1],1.02,(g,skin)=>{
  part(g,new T.CylinderGeometry(.06,.07,.86,10),wood,.43);
  part(g,new T.ConeGeometry(.34,.3,20),new T.MeshLambertMaterial({color:'#c9744a'}),1.36);
  return part(g,new T.BoxGeometry(.3,.32,.3),skin,1.03);
 });
 // Glass lamp: the globe sits a little above its ring and keeps a thin amber rim, so the sphere still reads once the glow settles.
 lamp(spots[2],.5,(g,skin)=>{
  const stand=part(g,new T.TorusGeometry(.2,.07,8,18),new T.MeshLambertMaterial({color:'#8a9a4e'}),.08);stand.rotation.x=Math.PI/2;
  part(g,new T.CylinderGeometry(.08,.11,.12,12),wood,.2);
  const rim=part(g,new T.SphereGeometry(.27,20,14),new T.MeshBasicMaterial({color:'#a8742c',side:T.BackSide}),.5);rim.scale.setScalar(1.09);
  return part(g,new T.SphereGeometry(.27,20,14),skin,.5);
 },.85);
 return {
  show(visible){group.visible=visible;},
  // Lights the first `count` lamps and leaves the rest dark.
  // Screen places of the lit lamps, so the page can lay a warm halo over the evening tint: [{x,y,size}].
  halos(count){return group.visible?lamps.slice(0,count).map(l=>{const a=world.screen(l.centre),b=world.screen(top.copy(l.centre).setY(l.centre.y+1));return {x:a.x,y:a.y,size:Math.hypot(a.x-b.x,a.y-b.y)*2.1};}):[];},
  light(count){lamps.forEach((l,i)=>{l.shade.material.color.set(i<count?ON:OFF);l.glow.material.opacity=i<count?.8:0;});}
 };
}
