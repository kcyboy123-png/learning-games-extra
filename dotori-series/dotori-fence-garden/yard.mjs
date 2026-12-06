// 보리의 울타리 정원 in the village: each shape the child finished becomes a bed, fenced where it was fenced, and flowers open inside it.
// Added on top of the engine's scene; collision, roads and saves are untouched.
import * as T from './lib/three.module.min.js';
import {beds} from './steps.mjs';
import {hydrangea,bench,glow} from './decor.mjs';

const K=.2;// metres on the workbench -> world units
const mat=c=>new T.MeshLambertMaterial({color:c});
// Where each bed sits in the garden, in world units from the garden centre (layout faces the default camera).
const SPOT={rect:[-2.9,-1.9],pick:[-1.65,-1.9],para:[-3.0,-.75],rhom:[-1.55,-.85],tri:[-3.0,.45],trap:[-2.0,.45]};
function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>p[1])!==(yj>p[1]))&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)c=!c;}return c;}
function sign(text){
 const c=document.createElement('canvas');c.width=512;c.height=144;const p=c.getContext('2d');
 p.fillStyle='#f2e4c3';p.strokeStyle='#b3996c';p.lineWidth=8;p.beginPath();p.roundRect(5,5,502,134,25);p.fill();p.stroke();
 p.fillStyle='#45694d';p.font='bold 54px sans-serif';p.textAlign='center';p.fillText(text,256,90);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const g=new T.Group(),board=new T.Mesh(new T.PlaneGeometry(1.3,.37),new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));board.position.y=.95;g.add(board);
 const post=new T.Mesh(new T.BoxGeometry(.07,.95,.07),mat('#8a6a45'));post.position.y=.47;g.add(post);return g;
}
function bed(def){
 const g=new T.Group(),shape=new T.Shape(def.pts.map(([x,y])=>new T.Vector2(x*K,-y*K)));
 const soil=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:false}),mat('#7a5a3a'));soil.rotation.x=-Math.PI/2;soil.receiveShadow=true;g.add(soil);
 // A low edging along every side; fenced beds get posts and a rail like the workbench fence.
 const wood=mat(def.fence?'#c7a77a':'#b9a07a');
 def.pts.forEach((a,i)=>{const b=def.pts[(i+1)%def.pts.length],len=Math.hypot(b[0]-a[0],b[1]-a[1])*K,ang=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  const edge=new T.Mesh(new T.BoxGeometry(len,.06,.04),wood);edge.position.set((a[0]+b[0])/2*K,.09,(a[1]+b[1])/2*K);edge.rotation.y=ang;g.add(edge);
  if(def.fence){const n=Math.round(len/K);for(let k=0;k<=n;k++){const post=new T.Mesh(new T.BoxGeometry(.035,.24,.035),wood);post.position.set((a[0]+(b[0]-a[0])*k/n)*K,.12,(a[1]+(b[1]-a[1])*k/n)*K);post.castShadow=true;g.add(post);}
   const rail=new T.Mesh(new T.BoxGeometry(len,.025,.02),wood);rail.position.set((a[0]+b[0])/2*K,.2,(a[1]+b[1])/2*K);rail.rotation.y=ang;g.add(rail);}
 });
 // One flower for every quarter square metre that lies inside the shape.
 const spots=[];const xs=def.pts.map(p=>p[0]),ys=def.pts.map(p=>p[1]);
 for(let x=Math.min(...xs)+.25;x<Math.max(...xs);x+=.5)for(let y=Math.min(...ys)+.25;y<Math.max(...ys);y+=.5)if(inside([x,y],def.pts))spots.push([x,y]);
 const stem=new T.InstancedMesh(new T.CylinderGeometry(.008,.008,.12,4).translate(0,.06,0),mat('#6f9358'),spots.length);
 const head=new T.InstancedMesh(new T.SphereGeometry(.035,8,6),mat(def.color),spots.length);
 const w=(Math.max(...xs)-Math.min(...xs))*K,d=(Math.max(...ys)-Math.min(...ys))*K,light=glow(w*1.6+.2,d*1.6+.2);light.position.set((Math.max(...xs)+Math.min(...xs))/2*K,.045,(Math.max(...ys)+Math.min(...ys))/2*K);g.add(light);
 g.add(stem,head);g.userData={spots,stem,head,light};return g;
}

export function buildYard(world,at){
 const root=new T.Group();root.name='보리의 울타리 정원';root.position.set(at.x,.1,at.z);world.scene.add(root);
 const label=sign('보리의 울타리 정원');label.position.set(.3,0,.3);root.add(label);
 // Garden boundary: a low line of flat stones; hydrangeas and a bench sit outside it so the beds stay the centre.
 const stone=new T.BoxGeometry(.16,.04,.11),grey=mat('#c9c2b0'),edge=[[-3.55,-2.45],[-.35,-2.45],[-.35,1.15],[-3.55,1.15]];
 edge.forEach((a,i)=>{const b=edge[(i+1)%4],n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.24);for(let k=0;k<n;k++){const st=new T.Mesh(stone,grey);st.position.set(a[0]+(b[0]-a[0])*(k+.5)/n,.05,a[1]+(b[1]-a[1])*(k+.5)/n);st.rotation.y=Math.atan2(b[1]-a[1],b[0]-a[0])+(k%3-1)*.12;st.receiveShadow=true;root.add(st);}});
 for(const [x,z,c,sz] of [[-3.25,-2.8,'#8fb3e8',1],[-2.45,-2.85,'#b9a2e0',.85],[-1.65,-2.8,'#8fb3e8',.95],[-3.1,1.55,'#c9a7e3',.9],[-2.2,1.6,'#8fb3e8',1]])root.add(hydrangea(x,z,c,sz));
 root.add(bench(-.95,-2.85,0));
 const groups=new Map(),m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3();
 let grow=1,start=0,current=[];
 function bloom(){
  for(const [,g] of groups){const {spots,stem,head}=g.userData;spots.forEach(([x,y],i)=>{
   const k=Math.max(.001,grow*(.85+((i*37)%7)/20));v.set(x*K,.07,y*K);s.setScalar(k);m.compose(v,q,s);stem.setMatrixAt(i,m);v.y+=.12*k;m.compose(v,q,s);head.setMatrixAt(i,m);});
   stem.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=true;g.userData.light.userData.set(true,.35+.5*Math.sin(Math.min(1,grow)*Math.PI));}
 }
 function sync(work){
  current=beds(work);const keep=new Set(current.map(d=>d.id+JSON.stringify(d.pts)));
  for(const [key,g] of groups)if(!keep.has(key)){root.remove(g);groups.delete(key);}
  for(const d of current){const key=d.id+JSON.stringify(d.pts);if(groups.has(key))continue;const g=bed(d);g.position.set(SPOT[d.id][0],0,SPOT[d.id][1]);root.add(g);groups.set(key,g);}
 }
 function tick(now){grow=Math.min(1,(now-start)/2000);grow=1-Math.pow(1-grow,3);bloom();if(grow<1)requestAnimationFrame(tick);}
 return {
  update(work,animate){sync(work);if(animate){start=performance.now();grow=0;requestAnimationFrame(tick);}else{grow=1;bloom();}},
  reveal(){start=performance.now();grow=0;requestAnimationFrame(tick);},
  root,
  // Reward camera: centred on the beds inside the stone edge.
  focus:{x:root.position.x-1.75,z:root.position.z-.55,zoom:2.4,portraitZoom:2.7}
 };
}
