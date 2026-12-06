// 단단의 모종 선반 in the village:
// Camera-aligned stepped two-tier wooden nursery shelf so the child's arranged
// upper 2 rows (6×2 = 12 cherry-tomato pots) and lower 3 rows (6×3 = 18 marigold pots)
// plus the 6-day observation signboard read immediately on both landscape and portrait tablets.
import * as T from './lib/three.module.min.js';
import {scatter,daisies,clover,glow} from './decor.mjs';

const mat=c=>new T.MeshLambertMaterial({color:c});
const texLoader=new T.TextureLoader();
const CAM_YAW=.56; // Matches world.angle (.58) closely so rows run horizontally across the screen without pot-on-pot skew.

function alphaSprite(file,height){
 const map=texLoader.load(file);map.colorSpace=T.SRGBColorSpace;
 const s=new T.Sprite(new T.SpriteMaterial({map,alphaTest:.38,transparent:false,depthWrite:true}));
 s.center.set(.5,0);s.scale.set(height*.9,height,1);
 map.onUpdate=()=>{const {width,height:h}=map.image;if(h)s.scale.set(height*width/h,height,1);};
 return s;
}

function propSprite(file,x,z,height,shadowR=.38){
 const g=new T.Group();g.position.set(x,0,z);
 g.add(alphaSprite(file,height));
 if(shadowR>0){
  const sh=new T.Mesh(new T.CircleGeometry(shadowR,20),new T.MeshBasicMaterial({color:'#2f3b26',transparent:true,opacity:.2,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=.042;sh.scale.set(1,.62,1);g.add(sh);
 }
 return g;
}

function titleSign(text){
 const c=document.createElement('canvas');c.width=512;c.height=152;const p=c.getContext('2d');
 p.fillStyle='#f7ebd0';p.strokeStyle='#9e7b4b';p.lineWidth=10;p.beginPath();p.roundRect(6,6,500,140,26);p.fill();p.stroke();
 p.fillStyle='#2c523b';p.font='900 54px system-ui, sans-serif';p.textAlign='center';p.fillText(text,256,96);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const g=new T.Group();
 const board=new T.Mesh(new T.PlaneGeometry(1.32,.38),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));
 board.position.y=.50;board.rotation.x=-.18;g.add(board);
 const post=new T.Mesh(new T.BoxGeometry(.075,.48,.075),mat('#8a6a45'));post.position.y=.24;post.castShadow=true;g.add(post);
 return g;
}

// Small crisp wooden badge attached to each shelf tier so "위 2줄 · 12개" and "아래 3줄 · 18개" read at a glance.
function tierBadge(line1,line2,accent){
 const c=document.createElement('canvas');c.width=320;c.height=168;const p=c.getContext('2d');
 p.fillStyle='#fff6df';p.strokeStyle='#8d673d';p.lineWidth=10;p.beginPath();p.roundRect(6,6,308,156,24);p.fill();p.stroke();
 p.fillStyle=accent;p.beginPath();p.roundRect(18,18,284,58,14);p.fill();
 p.fillStyle='#ffffff';p.font='900 38px system-ui, sans-serif';p.textAlign='center';p.fillText(line1,160,60);
 p.fillStyle='#2c4b38';p.font='900 42px system-ui, sans-serif';p.fillText(line2,160,132);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(.62,.33),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));
 m.rotation.x=-.28;
 return m;
}

// High-contrast, camera-facing 6-day observation schedule signboard (MeshBasicMaterial keeps text crisp without shadow dimming).
function scheduleBoard(days=6){
 const c=document.createElement('canvas');c.width=560;c.height=360;const p=c.getContext('2d');
 p.fillStyle='#fff8e6';p.strokeStyle='#8a6339';p.lineWidth=14;p.beginPath();p.roundRect(8,8,544,344,32);p.fill();p.stroke();
 // Top green header ribbon
 p.fillStyle='#356849';p.beginPath();p.roundRect(28,26,504,74,20);p.fill();
 p.fillStyle='#fff9eb';p.font='900 42px system-ui, sans-serif';p.textAlign='center';p.fillText('함께 살피는 관찰표',280,77);
 // Center big 6-day headline
 p.fillStyle='#1f4631';p.font='900 84px system-ui, sans-serif';p.fillText(`${days}일마다 함께!`,280,192);
 // Bottom pill showing 2-day tomato + 3-day marigold -> 6, 12, 18
 p.fillStyle='#f3e5c3';p.beginPath();p.roundRect(32,232,496,94,20);p.fill();
 p.fillStyle='#d94b38';p.beginPath();p.arc(88,279,16,0,Math.PI*2);p.fill();
 p.fillStyle='#5c3a21';p.font='900 31px system-ui, sans-serif';p.textAlign='left';p.fillText('2일',103,292);
 p.fillStyle='#e39b19';p.font='900 33px system-ui, sans-serif';p.fillText('★',161,293);
 p.fillStyle='#5c3a21';p.font='900 31px system-ui, sans-serif';p.fillText(`3일 → ${days}·${days*2}·${days*3}일`,199,292);

 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const g=new T.Group();
 const backing=new T.Mesh(new T.BoxGeometry(1.42,.92,.06),mat('#8c663c'));backing.position.set(0,1.02,-.035);backing.rotation.x=-.22;backing.castShadow=true;g.add(backing);
 const roof=new T.Mesh(new T.BoxGeometry(1.52,.07,.16),mat('#6f4e2c'));roof.position.set(0,1.47,-.12);roof.rotation.x=-.22;g.add(roof);
 const face=new T.Mesh(new T.PlaneGeometry(1.36,.87),new T.MeshBasicMaterial({map:t}));face.position.set(0,1.02,0);face.rotation.x=-.22;g.add(face);
 const ink=document.createElement('canvas');ink.width=ink.height=128;
 const stampArt=ink.getContext('2d');
 stampArt.strokeStyle='#a22b32';stampArt.fillStyle='#a22b32';
 for(const [radius,width] of [[54,7],[43,2]]){
  stampArt.lineWidth=width;stampArt.beginPath();stampArt.arc(64,64,radius,0,Math.PI*2);stampArt.stroke();
 }
 stampArt.font='900 36px system-ui,sans-serif';stampArt.textAlign='center';stampArt.textBaseline='middle';stampArt.fillText('확인',64,64);
 const inkMap=new T.CanvasTexture(ink);inkMap.colorSpace=T.SRGBColorSpace;
 const stamp=new T.Mesh(new T.PlaneGeometry(.22,.22),new T.MeshBasicMaterial({map:inkMap,transparent:true,depthWrite:false}));
 stamp.name='관찰표 확인 도장';stamp.position.set(.48,-.24,.008);stamp.rotation.z=-.16;stamp.visible=false;
 face.add(stamp);
 g.userData.stamp=stamp;
 for(const px of [-.42,.42]){
  const post=new T.Mesh(new T.BoxGeometry(.08,.96,.08),mat('#7d5a36'));post.position.set(px,.48,-.06);post.castShadow=true;g.add(post);
 }
 g.userData.setDays=nextDays=>{
  if(nextDays===g.userData.days)return;
  g.userData.days=nextDays;
 };
 g.userData.days=days;
 return g;
}

function fence(g,x0,z0,x1,z1){
 const post=new T.BoxGeometry(.07,.42,.07),wood=mat('#c7a77a'),len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/.46));
 for(let i=0;i<=n;i++){const p=new T.Mesh(post,wood);p.position.set(x0+(x1-x0)*i/n,.21,z0+(z1-z0)*i/n);p.castShadow=true;g.add(p);}
 for(const y of [.18,.34]){const rail=new T.Mesh(new T.BoxGeometry(len,.045,.035),wood);rail.position.set((x0+x1)/2,y,(z0+z1)/2);rail.rotation.y=-Math.atan2(z1-z0,x1-x0);g.add(rail);}
}

// Plump, unmistakable potted seedlings with bright buds and frustumCulled disabled.
function potSet(parent,max,{potColor='#c76f46',leafColor='#58a340',budColor='#e84533'}){
 const potGeo=new T.CylinderGeometry(.096,.070,.14,10);potGeo.translate(0,.07,0);
 const soilGeo=new T.CylinderGeometry(.086,.086,.022,10);soilGeo.translate(0,.138,0);
 const leafGeo=new T.SphereGeometry(.094,8,6);leafGeo.scale(1.16,.92,1.04);leafGeo.translate(0,.215,0);
 const budGeo=new T.SphereGeometry(.062,8,6);budGeo.translate(0,.308,0);
 const pots=new T.InstancedMesh(potGeo,mat(potColor),max);
 const soils=new T.InstancedMesh(soilGeo,mat('#5c3e26'),max);
 const leaves=new T.InstancedMesh(leafGeo,mat(leafColor),max);
 const buds=budColor?new T.InstancedMesh(budGeo,mat(budColor),max):null;
 for(const im of [pots,soils,leaves,buds])if(im){im.count=0;im.frustumCulled=false;im.castShadow=true;}
 parent.add(pots,soils,leaves);if(buds)parent.add(buds);
 const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3();
 return {
  set(coords,grow,showBud=true){
   let n=0;
   for(const [x,y,z,scale=1] of coords){
    const kPot=scale,kPlant=Math.max(.08,grow)*scale;
    v.set(x,y,z);s.set(kPot,kPot,kPot);m.compose(v,q,s);
    pots.setMatrixAt(n,m);soils.setMatrixAt(n,m);
    v.set(x,y,z);s.set(kPlant,kPlant,kPlant);m.compose(v,q,s);
    leaves.setMatrixAt(n,m);
    if(buds&&showBud)buds.setMatrixAt(n,m);
    n++;
   }
   pots.count=soils.count=leaves.count=n;
   pots.instanceMatrix.needsUpdate=soils.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true;
   if(buds){buds.count=showBud?n:0;buds.instanceMatrix.needsUpdate=true;}
  }
 };
}

// Builds a sunlit mini sample rack right beside Dandan's cottage (r1) so on fresh entry
// the child immediately sees Dandan + both seedling kinds (tomato & marigold) + half-filled sample rows & empty spots!
function buildDoorstepSample(world,r1){
 if(!r1)return null;
 const g=new T.Group();g.name='단단 집 앞 모종 견본';
 g.position.set(r1.x-.62,.1,r1.z+1.32);g.rotation.y=CAM_YAW;
 world.scene.add(g);

 const sunGlow=glow(2.3,1.6);sunGlow.userData.set(true,.52);g.add(sunGlow);
 const matWood=mat('#d6ae7b'),matDark=mat('#7f5832'),matSlot=new T.MeshBasicMaterial({color:'#fff4cf'});
 const pad=new T.Mesh(new T.BoxGeometry(1.78,.04,.96),mat('#c9b082'));pad.position.set(0,.02,0);pad.receiveShadow=true;g.add(pad);

 // Mini 2-step sunlit sample shelf: 3 filled pots on the left + 3 glowing empty coaster rings on the right!
 for(const lx of [-.78,.78]){
  const bLeg=new T.Mesh(new T.BoxGeometry(.06,.48,.06),matDark);bLeg.position.set(lx,.24,-.24);bLeg.castShadow=true;g.add(bLeg);
  const fLeg=new T.Mesh(new T.BoxGeometry(.06,.24,.06),matDark);fLeg.position.set(lx,.12,.18);fLeg.castShadow=true;g.add(fLeg);
 }
 const uBoard=new T.Mesh(new T.BoxGeometry(1.64,.045,.28),matWood);uBoard.position.set(0,.44,-.22);uBoard.castShadow=uBoard.receiveShadow=true;g.add(uBoard);
 const lBoard=new T.Mesh(new T.BoxGeometry(1.64,.045,.28),matWood);lBoard.position.set(0,.21,.16);lBoard.castShadow=lBoard.receiveShadow=true;g.add(lBoard);

 const ringGeo=new T.RingGeometry(.062,.092,16);ringGeo.rotateX(-Math.PI/2);
 const discGeo=new T.CircleGeometry(.062,16);discGeo.rotateX(-Math.PI/2);
 const discMat=new T.MeshBasicMaterial({color:'#b58b57',transparent:true,opacity:.45});

 const sampleTomato=potSet(g,6,{potColor:'#c46841',leafColor:'#56a13e',budColor:'#ea4330'});
 const sampleMarigold=potSet(g,6,{potColor:'#cc7b50',leafColor:'#65a847',budColor:'#f8be28'});
 const emptyRings=[];
 const uFilled=[],lFilled=[],uAll=[],lAll=[];
 for(let c=0;c<6;c++){
  const x=-.62+c*.248;
  uAll.push([x,.465,-.22,.88]);
  lAll.push([x,.235,.16,.88]);
  if(c<3){
   uFilled.push([x,.465,-.22,.88]);
   lFilled.push([x,.235,.16,.88]);
  }else{
   for(const [ry,rz] of [[.468,-.22],[.238,.16]]){
    const slot=new T.Group();slot.position.set(x,ry,rz);
    slot.add(new T.Mesh(discGeo,discMat),new T.Mesh(ringGeo,matSlot));
    g.add(slot);emptyRings.push(slot);
   }
  }
 }

 // Small wooden seedling carrier crate beside the sample rack with mixed unarranged seedlings
 const crate=new T.Group();crate.position.set(1.12,0,.08);g.add(crate);
 const crateBox=new T.Mesh(new T.BoxGeometry(.52,.11,.44),mat('#b98c58'));crateBox.position.y=.055;crateBox.castShadow=true;crate.add(crateBox);
 const crateT=potSet(crate,2,{potColor:'#c46841',leafColor:'#56a13e',budColor:'#ea4330'});
 const crateM=potSet(crate,2,{potColor:'#cc7b50',leafColor:'#65a847',budColor:'#f8be28'});
 crateT.set([[-.12,.09,-.09,.76],[.12,.09,-.09,.76]],1,true);
 crateM.set([[-.12,.09,.10,.76],[.12,.09,.10,.76]],1,true);

 const miniSign=tierBadge('햇살 모종 선반','빈자리를 채워요','#356849');
 miniSign.scale.setScalar(.84);miniSign.position.set(1.12,.54,-.06);g.add(miniSign);

 return {
  sync(completed){
   sampleTomato.set(completed?uAll:uFilled,1,true);
   sampleMarigold.set(completed?lAll:lFilled,1,true);
   emptyRings.forEach(r=>{r.visible=!completed;});
   crate.visible=!completed;
  }
 };
}

export function buildYard(world,at,r1Point){
 const doorstep=buildDoorstepSample(world,r1Point);
 const root=new T.Group();root.name='단단의 모종 선반';root.userData.grow=1;
 root.position.set(at.x,.1,at.z);world.scene.add(root);

 // Rotate an inner stage toward the isometric camera so every shelf row & sign faces the viewer squarely!
 const stage=new T.Group();stage.rotation.y=CAM_YAW;stage.position.set(.15,0,-1.05);root.add(stage);

 const lot=new T.Mesh(new T.PlaneGeometry(5.2,3.2),mat('#c2a777'));lot.rotation.x=-Math.PI/2;lot.position.set(0,.038,-.12);lot.receiveShadow=true;stage.add(lot);
 fence(stage,-2.58,-1.68,2.58,-1.68);fence(stage,-2.58,-1.68,-2.58,1.38);fence(stage,2.58,-1.68,2.58,1.38);

 // Entrance sign on the front-left fence post, tucked comfortably inside portrait margins.
 const entrySign=titleSign('단단의 모종 선반');entrySign.position.set(-2.12,0,1.40);stage.add(entrySign);
 const finishedSign=titleSign('내가 가꾼 모종');finishedSign.name='spring-finished-plaque';finishedSign.position.copy(entrySign.position);finishedSign.visible=false;stage.add(finishedSign);

 // Back-left hotbed (온상), clear of the upper tier badge
 const hotbed=new T.Group();hotbed.position.set(-1.95,0,-1.14);stage.add(hotbed);
 const hbFrame=new T.Mesh(new T.BoxGeometry(.98,.26,.64),mat('#a47e52'));hbFrame.position.y=.13;hbFrame.castShadow=true;hotbed.add(hbFrame);
 const hbSoil=new T.Mesh(new T.BoxGeometry(.88,.02,.54),mat('#6d4e33'));hbSoil.position.y=.265;hotbed.add(hbSoil);
 const hbLid=new T.Mesh(new T.PlaneGeometry(.96,.64),new T.MeshLambertMaterial({color:'#d8eef0',transparent:true,opacity:.42,side:T.DoubleSide}));
 hbLid.position.set(0,.45,-.20);hbLid.rotation.x=-.98;hotbed.add(hbLid);

 // Centerpiece Stepped 2-Tier Shelf Rack:
 // Mini-stepped row runners within each tier so every single pot in Upper 2 rows (6×2) and Lower 3 rows (6×3) separates cleanly!
 const rack=new T.Group();rack.position.set(-.14,0,-.04);stage.add(rack);
 const woodDark=mat('#7f5832'),woodTop=mat('#d6ae7b'),woodTray=mat('#ebd0a7'),woodTrim=mat('#9e7244');
 for(const lx of [-1.14,1.14]){
  const backLeg=new T.Mesh(new T.BoxGeometry(.09,.90,.09),woodDark);backLeg.position.set(lx,.45,-.80);backLeg.castShadow=true;rack.add(backLeg);
  const midLeg=new T.Mesh(new T.BoxGeometry(.09,.78,.09),woodDark);midLeg.position.set(lx,.39,-.12);midLeg.castShadow=true;rack.add(midLeg);
  const frontLeg=new T.Mesh(new T.BoxGeometry(.09,.30,.09),woodDark);frontLeg.position.set(lx,.15,1.02);frontLeg.castShadow=true;rack.add(frontLeg);
  const sideBrace=new T.Mesh(new T.BoxGeometry(.055,.065,1.86),woodTrim);sideBrace.position.set(lx,.13,.11);rack.add(sideBrace);
 }

 // Upper tier: 2 stepped wooden row trays (back row higher than front row so zero bud-on-pot overlap)
 const upperBoard=new T.Mesh(new T.BoxGeometry(2.36,.06,.78),woodTop);upperBoard.position.set(0,.72,-.48);upperBoard.castShadow=upperBoard.receiveShadow=true;rack.add(upperBoard);
 for(let r=0;r<2;r++){
  const rz=-.66+r*.36,ry=.82-r*.07;
  const runner=new T.Mesh(new T.BoxGeometry(2.22,.05,.25),woodTray);runner.position.set(0,ry-.025,rz);runner.receiveShadow=true;rack.add(runner);
  const lip=new T.Mesh(new T.BoxGeometry(2.24,.042,.024),woodTrim);lip.position.set(0,ry+.008,rz+.125);rack.add(lip);
 }
 const upperTag=tierBadge('위 2줄','6개씩 · 12개','#c94836');upperTag.position.set(-1.46,.88,-.46);upperTag.visible=false;rack.add(upperTag);

 // Lower tier: 3 stepped wooden row trays with generous gap in front of upper tier
 const lowerBoard=new T.Mesh(new T.BoxGeometry(2.36,.06,1.12),woodTop);lowerBoard.position.set(0,.24,.48);lowerBoard.castShadow=lowerBoard.receiveShadow=true;rack.add(lowerBoard);
 for(let r=0;r<3;r++){
  const rz=.10+r*.37,ry=.38-r*.055;
  const runner=new T.Mesh(new T.BoxGeometry(2.22,.05,.25),woodTray);runner.position.set(0,ry-.025,rz);runner.receiveShadow=true;rack.add(runner);
  const lip=new T.Mesh(new T.BoxGeometry(2.24,.042,.024),woodTrim);lip.position.set(0,ry+.008,rz+.125);rack.add(lip);
 }
 const lowerTag=tierBadge('아래 3줄','6개씩 · 18개','#d18e14');lowerTag.position.set(-1.46,.50,.36);lowerTag.visible=false;rack.add(lowerTag);

 const tomatoSet=potSet(rack,12,{potColor:'#c46841',leafColor:'#56a13e',budColor:'#ea4330'});
 const marigoldSet=potSet(rack,18,{potColor:'#cc7b50',leafColor:'#65a847',budColor:'#f8be28'});
 const rackGlow=glow(3.2,2.6);rack.add(rackGlow);

 // Front-left: 5 mini wooden boxes of 4 herb pots (Step 2: 4, 8, 12, 16, 20), clear of the lower badge.
 const herbArea=new T.Group();herbArea.position.set(-2.06,0,.38);stage.add(herbArea);
 for(let i=0;i<5;i++){
  const bx=(i%2)*-.38+.15,bz=Math.floor(i/2)*.36-.34;
  const crate=new T.Mesh(new T.BoxGeometry(.34,.08,.30),woodTop);crate.position.set(bx,.04,bz);crate.castShadow=crate.receiveShadow=true;herbArea.add(crate);
 }
 const herbSet=potSet(herbArea,20,{potColor:'#ad734d',leafColor:'#459f75',budColor:null});
 const herbGlow=glow(1.1,1.3);herbArea.add(herbGlow);

 // Right side of shelf: Large, crisp, camera-facing 6-day observation signboard (zero overlap with any pot!).
 const scheduleSign=scheduleBoard(6);
 scheduleSign.position.set(1.70,0,.22);scheduleSign.visible=false;stage.add(scheduleSign);
 const stamp=scheduleSign.userData.stamp;
 let stampFrame=null;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function inkStamp(){
  if(reducedMotion.matches)return;
  const start=performance.now();
  function settle(now){
   const t=Math.max(0,Math.min(1,(now-start)/210));
   stamp.scale.setScalar(1+.27*(1-t)*(1-t));
   stampFrame=t<1?requestAnimationFrame(settle):null;
  }
  stamp.scale.setScalar(1.27);
  stampFrame=requestAnimationFrame(settle);
 }
 const scheduleGlow=glow(1.5,1.1);scheduleGlow.position.set(1.70,.045,.22);stage.add(scheduleGlow);

 // Outside the fence only: Tripo shared cream blossom trees & low clover sprites + low meadow flowers.
 stage.add(
  propSprite('assets/tree-cream.webp',-3.12,-1.52,2.25,.50),
  propSprite('assets/tree-cream.webp',3.08,-1.48,2.15,.48),
  propSprite('assets/clover.webp',-2.96,.15,.52,0),
  propSprite('assets/clover.webp',2.96,.10,.50,0),
  propSprite('assets/clover.webp',-.90,-2.02,.48,0),
  propSprite('assets/clover.webp',1.05,-2.02,.48,0)
 );
 stage.add(
  clover(scatter(22,[-3.2,-2.68,-1.4,1.1],7)),
  clover(scatter(22,[-2.2,2.2,-2.25,-1.82],11)),
  daisies(scatter(18,[-3.18,-2.68,-1.3,1.0],17),'#fff3d1',.48),
  daisies(scatter(18,[2.68,3.18,-1.3,1.0],23),'#ffdfb8',.48)
 );

 const herbCoords=[];
 for(let i=0;i<5;i++){
  const bx=(i%2)*-.38+.15,bz=Math.floor(i/2)*.36-.34;
  for(let r=0;r<2;r++)for(let c=0;c<2;c++)herbCoords.push([bx+(c-.5)*.135,.08,bz+(r-.5)*.12,.58]);
 }

 function gridCoords(rows,cols,yBase,yDrop,zStart,zStep){
  const out=[],span=1.82,xStep=cols>1?span/(cols-1):0;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   out.push([-span/2+c*xStep,yBase-r*yDrop,zStart+r*zStep,1.03]);
  }
  return out;
 }

 let work=[],grow=1,start=0,upperCoords=[],lowerCoords=[];
 function syncShelf(){
  const hasDiv=!!work[0],hasGcd=!!work[2],hasLcm=!!work[3];
  finishedSign.visible=hasLcm;entrySign.visible=!finishedSign.visible;
  const cols=work[2]?.gcd||6,rows12=work[2]?.rows12||2,rows18=work[2]?.rows18||3,lcm=work[3]?.lcm||6;
  upperCoords=hasGcd||hasDiv?gridCoords(rows12,cols,.82,.07,-.66,.36):[];
  lowerCoords=hasGcd?gridCoords(rows18,cols,.38,.055,.10,.37):[];
  doorstep?.sync(hasGcd);
  upperTag.visible=hasGcd;
  lowerTag.visible=hasGcd;
  scheduleSign.userData.setDays(lcm);
  root.userData.layout={
   upperRows:hasGcd?rows12:(hasDiv?2:0),
   upperCols:hasGcd||hasDiv?cols:0,
   lowerRows:hasGcd?rows18:0,
   lowerCols:hasGcd?cols:0,
   lcmDays:hasLcm?lcm:0
  };
 }
 function paint(){
  root.userData.grow=grow;
  tomatoSet.set(upperCoords,grow,!!work[2]);
  marigoldSet.set(lowerCoords,Math.max(0,(grow-.3)/.7),true);
  herbSet.set(work[1]?herbCoords:[],grow,false);
  scheduleSign.visible=!!work[3]&&grow>=.89;
  const k=.35+.5*Math.sin(Math.min(1,grow)*Math.PI);
  rackGlow.userData.set(upperCoords.length>0,k);
  herbGlow.userData.set(!!work[1],k);
  scheduleGlow.userData.set(!!work[3],k);
 }
 function tick(now){
  const u=Math.min(1,(now-start)/1400);
  grow=1-Math.pow(1-u,3);
  paint();
  if(u<1)requestAnimationFrame(tick);
 }
 syncShelf();paint();

 // Camera focus centered squarely on the rotated stage (2-tier shelf + tier badges + 6-day sign).
 return {
  update(next,animate){work=next.slice();syncShelf();if(animate){start=performance.now();grow=.22;paint();requestAnimationFrame(tick);}else{grow=1;paint();}},
  reveal(){start=performance.now();grow=.22;paint();requestAnimationFrame(tick);},
  careSites(){
   return [[rack,'tomato','방울토마토',-.38,1.47,-.51],[rack,'marigold','금잔화',.23,.72,.55],[stage,'chart','관찰표',1.76,1.68,.22]]
    .map(([group,id,label,x,y,z])=>({id,label,point:group.localToWorld(new T.Vector3(x,y,z))}));
  },
  showCare(checked,hit){
   const needsInk=checked.has('tomato')&&checked.has('marigold');
   const stampNow=needsInk&&!stamp.visible&&hit;
   stamp.visible=needsInk;
   if(!needsInk){
    if(stampFrame!==null)cancelAnimationFrame(stampFrame);
    stampFrame=null;stamp.scale.setScalar(1);
   }else if(stampNow)inkStamp();
  },
  root,
  focus:{x:root.position.x+.12,z:root.position.z-1.02,zoom:3.08,portraitZoom:3.06}
 };
}
