// 꽃비 씨앗마당 in the village: a hotbed, a low fence, two seed trays and a big bed. Sprouts appear exactly where the child planted.
// Added on top of the engine's scene; collision, roads and saves are untouched.
import * as T from './lib/three.module.min.js';
import {COLORS} from './steps.mjs';
import {scatter,daisies,clover,glow,hydrangea} from './decor.mjs';

const mat=c=>new T.MeshLambertMaterial({color:c});
function soilTexture(cols,rows){
 const c=document.createElement('canvas'),s=32;c.width=cols*s;c.height=rows*s;const g=c.getContext('2d');
 g.fillStyle='#7a5a3a';g.fillRect(0,0,c.width,c.height);
 for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){g.fillStyle=(r+k)%2?'#8b6845':'#84613f';g.beginPath();g.roundRect(k*s+3,r*s+3,s-6,s-6,6);g.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function trayGroup(cols,rows,cell,height=.14){
 const g=new T.Group(),w=cols*cell,d=rows*cell;
 const box=new T.Mesh(new T.BoxGeometry(w+.12,height,d+.12),mat('#b78d5c'));box.position.y=height/2;box.castShadow=box.receiveShadow=true;g.add(box);
 const top=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map:soilTexture(cols,rows)}));top.rotation.x=-Math.PI/2;top.position.y=height+.003;top.receiveShadow=true;g.add(top);
 g.userData={w,d,top:height+.005,cell,cols,rows,soil:top};return g;
}
// One instanced sprout per planted cell; leaf colour carries the 10-and-6 grouping or the chosen flower.
function sprouts(tray,max,flower){
 const leaf=new T.ConeGeometry(.045,.16,5);leaf.translate(0,.08,0);
 const leaves=new T.InstancedMesh(leaf,new T.MeshLambertMaterial({color:'#ffffff',emissive:'#3f6b2a'}),max);leaves.count=0;leaves.name='모판 새싹';
 const head=flower?new T.InstancedMesh(new T.SphereGeometry(.042,8,6),new T.MeshLambertMaterial({color:'#ffffff'}),max):null;if(head)head.count=0;
 tray.add(leaves);if(head)tray.add(head);
 const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),c=new T.Color();
 const axis=new T.Vector3(0,0,1);
 let previousCells,previousGrow,previousBend;
 return {
  set(cells,colorOf,grow,bend=0){
   const changed=cells!==previousCells;
   if(!changed&&grow===previousGrow&&bend===previousBend)return;
   previousCells=cells;previousGrow=grow;previousBend=bend;
   const {cell,cols,rows,top}=tray.userData;let n=0;
   for(const [r,k] of cells){
    v.set((k-(cols-1)/2)*cell,top,(r-(rows-1)/2)*cell);const g=Math.max(.001,grow);s.set(g*cell*6.5,g*cell*8,g*cell*6.5);
    const tilt=bend*(1-(r+k)%4*.11);
    q.setFromAxisAngle(axis,tilt);
    m.compose(v,q,s);leaves.setMatrixAt(n,m);if(changed)leaves.setColorAt(n,c.set(colorOf(r,k).leaf));
    if(head){const h=.17*g*cell*8;v.x-=h*Math.sin(tilt);v.y+=h*Math.cos(tilt);m.compose(v,q,s);head.setMatrixAt(n,m);if(changed)head.setColorAt(n,c.set(colorOf(r,k).flower));}
    n++;
   }
   leaves.count=n;leaves.instanceMatrix.needsUpdate=true;if(changed&&leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
   if(head){head.count=n;head.instanceMatrix.needsUpdate=true;if(changed&&head.instanceColor)head.instanceColor.needsUpdate=true;}
  }
 };
}
function sign(text){
 const c=document.createElement('canvas');c.width=512;c.height=144;const p=c.getContext('2d');
 p.fillStyle='#f2e4c3';p.strokeStyle='#b3996c';p.lineWidth=8;p.beginPath();p.roundRect(5,5,502,134,25);p.fill();p.stroke();
 p.fillStyle='#45694d';p.font='bold 54px sans-serif';p.textAlign='center';p.fillText(text,256,90);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const g=new T.Group(),board=new T.Mesh(new T.PlaneGeometry(1.3,.37),new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));board.position.y=.95;g.add(board);
 const post=new T.Mesh(new T.BoxGeometry(.07,.95,.07),mat('#8a6a45'));post.position.y=.47;g.add(post);return g;
}
function fence(g,x0,z0,x1,z1){
 const post=new T.BoxGeometry(.07,.42,.07),wood=mat('#c7a77a'),len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/.45));
 for(let i=0;i<=n;i++){const p=new T.Mesh(post,wood);p.position.set(x0+(x1-x0)*i/n,.21,z0+(z1-z0)*i/n);p.castShadow=true;g.add(p);}
 for(const y of [.18,.34]){const rail=new T.Mesh(new T.BoxGeometry(len,.045,.035),wood);rail.position.set((x0+x1)/2,y,(z0+z1)/2);rail.rotation.y=-Math.atan2(z1-z0,x1-x0);g.add(rail);}
}
function flowers(g,x,z,color,n=5){
 const stem=new T.CylinderGeometry(.012,.012,.22,4),bud=new T.SphereGeometry(.06,8,6),green=mat('#6f9358'),petal=mat(color);
 for(let i=0;i<n;i++){const a=i*2.4,r=.08+i*.05,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;const s=new T.Mesh(stem,green);s.position.set(px,.11,pz);g.add(s);const b=new T.Mesh(bud,petal);b.position.set(px,.24,pz);g.add(b);}
}

export function buildYard(world,at){
 const root=new T.Group();root.name='꽃비 씨앗마당';root.position.set(at.x+.95,.1,at.z-.35);world.scene.add(root);
 // Layout faces the default diagonal camera: trays in front of the stop, hotbed and big bed behind it.
 const lot=new T.Mesh(new T.PlaneGeometry(4.6,3.2),new T.MeshLambertMaterial({color:'#b59a6a'}));lot.rotation.x=-Math.PI/2;lot.position.set(.2,.035,-1.45);lot.receiveShadow=true;root.add(lot);
 fence(root,-2.1,-3.05,2.5,-3.05);fence(root,-2.1,-3.05,-2.1,.1);fence(root,2.5,-3.05,2.5,.1);
 // 온상: a low wooden frame with a half-open glass lid.
 const bed=new T.Group();bed.position.set(-1.35,0,-2.35);root.add(bed);
 const frame=new T.Mesh(new T.BoxGeometry(1.1,.32,.8),mat('#a47e52'));frame.position.y=.16;bed.add(frame);
 const earth=new T.Mesh(new T.BoxGeometry(1,.02,.7),mat('#6e5034'));earth.position.y=.32;bed.add(earth);
 const lid=new T.Mesh(new T.PlaneGeometry(1.08,.8),new T.MeshLambertMaterial({color:'#d8eef0',transparent:true,opacity:.45,side:T.DoubleSide}));lid.position.set(0,.55,-.28);lid.rotation.x=-1.0;bed.add(lid);
 flowers(bed,-.25,.05,'#f6e6a0',3);flowers(bed,.25,0,'#f3c4cf',3);
 const label=sign('꽃비 씨앗마당');label.position.set(-2.35,0,.05);root.add(label);
 const finishedSign=sign('내가 가꾼 꽃밭');finishedSign.name='spring-finished-plaque';finishedSign.position.copy(label.position);finishedSign.visible=false;root.add(finishedSign);
 // Outside the work fence only: low daisies and clover on the left and back (front is the approach path, the right side is the river bank).
 root.add(daisies(scatter(30,[-1.9,2.1,-3.6,-3.25],5),'#ffbf73',.6));
 // Entrance on the open front side: two gate posts, a pink hydrangea on each (the village has none in pink) and stepping stones leading in.
 const wood=mat('#c7a77a'),stone=mat('#d9d2c0');
 for(const x of [-.85,.35]){const p=new T.Mesh(new T.BoxGeometry(.1,.62,.1),wood);p.position.set(x,.31,.12);p.castShadow=true;root.add(p);
  const cap=new T.Mesh(new T.BoxGeometry(.16,.05,.16),mat('#8a6a45'));cap.position.set(x,.64,.12);root.add(cap);
  root.add(hydrangea(x+(x<0?-.42:.42),.3,'#f09bb4',.8));}
 for(const [x,z,r] of [[.3,1.15,.2],[.12,.75,-.3],[-.08,.35,.1],[-.22,-.05,.4]]){const st=new T.Mesh(new T.CylinderGeometry(.17,.17,.03,7),stone);st.position.set(x,.05,z);st.rotation.y=r;st.scale.z=.75;st.receiveShadow=true;root.add(st);}
 root.add(clover(scatter(26,[-2.95,-2.25,-3.1,-.4],9)),clover(scatter(22,[-1.8,2.0,-3.65,-3.25],13)));

 const t1=trayGroup(9,3,.17);t1.position.set(-1.05,0,-.95);root.add(t1);
 const t2=trayGroup(16,3,.12);t2.position.set(1.0,0,-.95);root.add(t2);
 const t3=trayGroup(23,14,.085,.1);t3.position.set(.45,0,-2.2);root.add(t3);
 // Strings show how the big order was split: 20 and 3 across, 10 and 4 down.
 const twine=mat('#f2d9a0'),strings=new T.Group();t3.add(strings);
 const a=new T.Mesh(new T.BoxGeometry(.012,.012,14*.085),twine);a.position.set((20-11.5)*.085,.13,0);strings.add(a);
 const b=new T.Mesh(new T.BoxGeometry(23*.085,.012,.012),twine);b.position.set(0,.13,(10-7)*.085);strings.add(b);
 const stick=new T.Mesh(new T.BoxGeometry(.03,.26,3*.12+.1),mat('#e2b04a'));stick.position.set((10-8)*.12,.2,0);t2.add(stick);
 const s1=sprouts(t1,27),s2=sprouts(t2,48),s3=sprouts(t3,322,true);
 const trays=[[t1,'small','작은 모판'],[t2,'long','긴 모판'],[t3,'flowers','큰 꽃밭']];
 const wetMarkGeometry=new T.SphereGeometry(.045,8,6);
 const wetMarkMaterial=new T.MeshBasicMaterial({color:'#73d3ed'});
 for(const [tray,id] of trays){
  const wetMark=new T.Group();wetMark.name='물 준 모판 '+id;
  for(const [x,z,r] of [[0,0,1],[.1,.05,.65],[.17,.01,.8]]){
   const drop=new T.Mesh(wetMarkGeometry,wetMarkMaterial);
   drop.position.set(x,0,z);drop.scale.set(r,.54*r,r);wetMark.add(drop);
  }
  wetMark.position.set(-tray.userData.w/2+.07,tray.userData.top+.018,tray.userData.d/2-.045);
  wetMark.visible=false;tray.add(wetMark);tray.userData.wetMark=wetMark;
 }
 // Before the first tray is planted: a patch of sunshine on it and a basket of seeds by the gate say what this place is for.
 const sun=glow(t1.userData.w*1.6+.5,t1.userData.d*1.8+.6);sun.material.blending=T.NormalBlending;sun.material.color.set('#fff3a0');t1.add(sun);
 const basket=new T.Group();basket.position.set(.95,0,.55);root.add(basket);
 {const wicker=mat('#c79a5b'),rim=mat('#a8763c');
  const body=new T.Mesh(new T.CylinderGeometry(.24,.17,.2,12),wicker);body.position.y=.15;body.castShadow=true;
  const ring=new T.Mesh(new T.TorusGeometry(.24,.028,6,16),rim);ring.rotation.x=Math.PI/2;ring.position.y=.25;
  const handle=new T.Mesh(new T.TorusGeometry(.22,.022,6,14,Math.PI),rim);handle.position.y=.25;
  const fill=new T.Mesh(new T.CylinderGeometry(.21,.21,.03,12),mat('#6b4a2c'));fill.position.y=.235;basket.add(body,ring,handle,fill);
  for(let i=0;i<9;i++){const sd=new T.Mesh(new T.SphereGeometry(.035,8,6),mat('#ffe0a0'));sd.scale.set(1,.6,.7);sd.position.set(Math.cos(i*2.4)*.03*(2+i%3),.26,Math.sin(i*2.4)*.03*(2+i%3));sd.rotation.y=i;basket.add(sd);}}
 const glows=[t1,t2,t3].map(t=>{const g=glow(t.userData.w*1.5+.5,t.userData.d*1.5+.6);t.add(g);return g;});
 const LEAF={leaf:'#8fd46a'},TEN={leaf:'#5fae4e'},SIX={leaf:'#c4e86a'};
 let work=[],grow=1,start=0;
 const bend=[0,0,0],wateredAt=[null,null,null];
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let swayFrame=null;
 function sway(now){
  let active=false;
  for(let i=0;i<wateredAt.length;i++){
   if(wateredAt[i]===null)continue;
   const t=Math.max(0,Math.min(1,(now-wateredAt[i])/820));
   bend[i]=t===1?0:Math.sin(t*Math.PI*4)*(1-t)*.21;
   if(t===1)wateredAt[i]=null;
   else active=true;
  }
  paint();
  swayFrame=active?requestAnimationFrame(sway):null;
 }
 function water(i){
  if(reducedMotion.matches)return;
  wateredAt[i]=performance.now();
  if(swayFrame===null)swayFrame=requestAnimationFrame(sway);
 }
 // Tray i starts .8 s after the one before and overshoots a little before settling (all done within the 2.6 s reward).
 const stage=i=>{if(grow>=1)return 1;const t=Math.min(1,Math.max(0,(grow*2.2-i*.8)/.6))-1;return 1+2.2*t*t*t+1.2*t*t;};
 let planted=[],grouped=[],flowerbed=[],flowerColor={leaf:'#6f9a55',flower:'#fff'};
 function syncBeds(){
  planted=[];grouped=[];flowerbed=[];
  work[0]?.cells.forEach((on,i)=>{if(on)planted.push([Math.floor(i/9),i%9]);});
  if(work[1])for(let r=0;r<3;r++)for(let k=0;k<16;k++)grouped.push([r,k]);
  if(work[3])for(let r=0;r<14;r++)for(let k=0;k<23;k++)flowerbed.push([r,k]);
  flowerColor={leaf:'#6f9a55',flower:COLORS[work[3]?.color]?.[1]||'#fff'};
  finishedSign.visible=!!work[3];label.visible=!finishedSign.visible;
  stick.visible=!!work[1];strings.visible=!!work[3];
 }
 function paint(){
  s1.set(planted,()=>LEAF,stage(0),bend[0]);
  s2.set(grouped,(r,k)=>k<10?TEN:SIX,stage(1),bend[1]);
  s3.set(flowerbed,()=>flowerColor,stage(2),bend[2]);
  // The reward glow brightens while things grow, then settles to a faint light that still marks the child's trays.
  sun.userData.set(!work[0],1);basket.visible=!work[0];
  [work[0],work[1],work[3]].forEach((w,i)=>{const g=Math.min(1,stage(i));glows[i].userData.set(!!w,.55+.45*Math.sin(g*Math.PI));});
 }
 function tick(now){grow=Math.min(1,(now-start)/2200);paint();if(grow<1)requestAnimationFrame(tick);}
 paint();
 return {
  // Called whenever the saved work changes; animate grows everything from the soil.
  update(next,animate){work=next.slice();syncBeds();if(animate){start=performance.now();grow=0;requestAnimationFrame(tick);}else{grow=1;paint();}},
  reveal(){start=performance.now();grow=0;requestAnimationFrame(tick);},
  careSites(){return trays.map(([tray,id,label])=>({id,label,point:tray.localToWorld(new T.Vector3(0,.44,0))}));},
  showCare(checked,hit){
   trays.forEach(([tray,id],i)=>{
    const wet=checked.has(id);
    tray.userData.soil.material.color.set(wet?'#a1bdba':'#ffffff');
    tray.userData.wetMark.visible=wet;
    if(hit===id)water(i);
   });
  },
  root,
  // Reward camera: centred on the trays and the big bed, close enough that they fill the view.
  focus:{x:root.position.x+.2,z:root.position.z-1.6,zoom:2.45,portraitZoom:2.75}
 };
}
