// One small on-demand 3D stage for the workbench. It draws only when something changes.
import * as T from './lib/three.module.min.js';
export {T};
let gl,cam,stage,canvas,spin,current={},observer;
const UP=new T.Vector3(0,1,0),ray=new T.Raycaster(),ndc=new T.Vector2();
export const PARTS=['side','top','bottom'];// CylinderGeometry material order

export function mat(color,extra={}){return new T.MeshStandardMaterial({color,roughness:.85,...extra});}
export function ghost(color){return mat(color,{transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide});}
export function draw(){if(gl)gl.render(stage,cam);}

function size(){
 const host=canvas.parentElement;if(!host)return;
 // Short screens (a zoomed-in tablet) get a lower stage so the message and the next button stay inside the panel.
 const w=Math.max(200,host.clientWidth),h=Math.round(Math.min(w*.62,innerHeight*(innerHeight<600?.28:.4)));
 gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();draw();
}
// Starts a fresh stage inside `host`. pick(part,localPoint,object) fires on a tap; drag(dx,dy) replaces turning.
export function view(host,{pick,drag,onTurn,camera=[0,1.3,6.4],turn=true,fov=30}={}){
 if(!gl){
  canvas=document.createElement('canvas');canvas.className='solid-canvas';
  gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true});gl.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  cam=new T.PerspectiveCamera(30,4/3,.1,300);stage=new T.Scene();
  stage.add(new T.HemisphereLight('#fffaf0','#8c9478',2.4));
  const sun=new T.DirectionalLight('#ffffff',1.5);sun.position.set(3,6,5);stage.add(sun);
  let press=null;
  canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;press={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
   if(!press)return;const dx=e.clientX-press.lx,dy=e.clientY-press.ly;press.lx=e.clientX;press.ly=e.clientY;
   if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)press.moved=true;
   if(!press.moved)return;
   if(current.drag)current.drag(dx,dy);
   else if(current.turn){spin.rotation.y+=dx*.012;spin.rotation.x=Math.max(-1.5,Math.min(1.5,spin.rotation.x+dy*.012));current.onTurn?.(spin.rotation.x);}
   draw();
  });
  const end=e=>{
   const p=press;press=null;if(!p||p.moved||e.type!=='pointerup'||!current.pick)return;
   const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));
   ray.setFromCamera(ndc,cam);
   const hit=ray.intersectObject(spin,true).find(h=>h.object.userData.solid);
   if(hit){current.pick(hit.object.userData.part?.(hit)??PARTS[hit.face.materialIndex],hit.object.worldToLocal(hit.point.clone()),hit.object);draw();}
  };
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  observer=new ResizeObserver(size);
 }
 if(spin){stage.remove(spin);spin.traverse(o=>{o.geometry?.dispose();});}
 spin=new T.Group();stage.add(spin);current={pick,drag,turn,onTurn};
 cam.fov=fov;cam.position.set(...camera);cam.lookAt(0,0,0);
 observer.disconnect();host.append(canvas);observer.observe(host);size();
 return spin;
}
// A thin stick between two points: the workbench ruler.
export function rod(color='#c0533f',radius=.035){
 const m=new T.Mesh(new T.CylinderGeometry(radius,radius,1,10),new T.MeshBasicMaterial({color}));
 m.set=(a,b)=>{const d=b.clone().sub(a),len=d.length();m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,len,1);m.quaternion.setFromUnitVectors(UP,d.normalize());return m;};
 return m;
}
export function dot(color='#2f5a48',radius=.07){return new T.Mesh(new T.SphereGeometry(radius,14,10),new T.MeshBasicMaterial({color}));}
function solid(geometry,materials){const m=new T.Mesh(geometry,materials);m.userData.solid=true;return m;}
// Sizes are in scene units; callers pick a scale per solid.
export function cylinder(r,h,colors=['#7fb0a8','#f3e3b6','#f3e3b6'],make=mat){return solid(new T.CylinderGeometry(r,r,h,48),colors.map(c=>make(c)));}
export function cone(r,h,colors=['#d9925e','#000','#f3e3b6'],make=mat){
 const m=solid(new T.CylinderGeometry(0,r,h,48),colors.map(c=>make(c)));
 // The tip is a point, so a tap close to it counts as the apex.
 m.userData.part=hit=>{const p=m.worldToLocal(hit.point.clone());return p.y>h/2-h*.3?'apex':PARTS[hit.face.materialIndex];};
 return m;
}
export function sphere(r,material){const m=solid(new T.SphereGeometry(r,40,24),material);m.userData.part=()=>'surface';return m;}
// A dotted skin makes rolling visible on a ball that otherwise looks the same from every side.
export function dottedSkin(base='#8fb7d6',spot='#fff7d8'){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 g.fillStyle=base;g.fillRect(0,0,256,128);g.fillStyle=spot;
 for(let i=0;i<8;i++)for(let j=1;j<4;j++){g.beginPath();g.arc(i*32+(j%2?16:0),j*32,7,0,7);g.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return mat('#ffffff',{map:t});
}
// Paper on a pole, swept round by `angle`: rectangle -> cylinder, right triangle -> cone, half disc -> sphere.
export function sweep(paper,r,h,angle){
 const g=new T.Group(),skin=mat('#f6d98a',{transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false}),flagSkin=mat('#e9b955',{side:T.DoubleSide});
 let body,flag,start;
 if(paper==='half'){const R=Math.max(r,h/2);body=new T.SphereGeometry(R,40,20,0,angle);flag=new T.CircleGeometry(R,24,-Math.PI/2,Math.PI);start=Math.PI;}
 else if(paper==='tri'){body=new T.CylinderGeometry(0,r,h,40,1,false,0,angle);const s=new T.Shape();s.moveTo(0,-h/2);s.lineTo(r,-h/2);s.lineTo(0,h/2);flag=new T.ShapeGeometry(s);start=Math.PI/2;}
 else{body=new T.CylinderGeometry(r,r,h,40,1,false,0,angle);flag=new T.PlaneGeometry(r,h).translate(r/2,0,0);start=Math.PI/2;}
 const edge=new T.Mesh(flag,flagSkin);edge.rotation.y=paper==='half'?Math.PI+angle:angle-Math.PI/2;
 if(angle>.01)g.add(new T.Mesh(body,skin));g.add(edge);
 const pole=rod('#7a5a3a',.03).set(new T.Vector3(0,-h*.75,0),new T.Vector3(0,h*.75,0));g.add(pole);
 g.rotation.y=start;g.scale.setScalar(1.05);return g;
}
