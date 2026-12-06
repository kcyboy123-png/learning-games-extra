// 토리 소풍 터 in the village: four baskets filled exactly as the child shared them, then friends carry them to the picnic mat.
// Added on top of the engine's scene; collision, roads and saves are untouched.
import * as T from './lib/three.module.min.js';
import {FRIENDS} from './steps.mjs';
import {scatter,daisies,clover,glow} from './decor.mjs';

const mat=c=>new T.MeshLambertMaterial({color:c});
const loader=new T.TextureLoader();
function picture(file,height){
 const map=loader.load(file);map.colorSpace=T.SRGBColorSpace;
 const s=new T.Sprite(new T.SpriteMaterial({map,alphaTest:.4,transparent:false,depthWrite:true}));
 s.center.set(.5,0);s.scale.set(height*.8,height,1);
 map.onUpdate=()=>{const {width,height:h}=map.image;s.scale.set(height*width/h,height,1);};
 return s;
}
function checkTexture(rows=8,cols=8,light='#fffdf7',dark='#de5440'){
 const c=document.createElement('canvas');c.width=cols*48;c.height=rows*48;const g=c.getContext('2d');
 for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){g.fillStyle=(r+k)%2?light:dark;g.fillRect(k*48,r*48,48,48);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function sign(text){
 const c=document.createElement('canvas');c.width=512;c.height=144;const p=c.getContext('2d');
 p.fillStyle='#f2e4c3';p.strokeStyle='#b3996c';p.lineWidth=8;p.beginPath();p.roundRect(5,5,502,134,25);p.fill();p.stroke();
 p.fillStyle='#8a4a2b';p.font='bold 54px sans-serif';p.textAlign='center';p.fillText(text,256,90);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const g=new T.Group(),board=new T.Mesh(new T.PlaneGeometry(1.3,.37),new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));board.position.y=.95;g.add(board);
 const post=new T.Mesh(new T.BoxGeometry(.07,.95,.07),mat('#8a6a45'));post.position.y=.47;g.add(post);return g;
}
function speechBubble(bg,border,ink){
 const c=document.createElement('canvas');c.width=560;c.height=168;
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,opacity:0}));
 s.center.set(.5,0);s.renderOrder=16;s.visible=false;
 s.userData={isReaction:true,text:'',draw(text){
  if(s.userData.text===text)return;s.userData.text=text;
  const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
  g.fillStyle=bg;g.strokeStyle=border;g.lineWidth=8;g.lineJoin='round';
  g.beginPath();g.roundRect(10,10,540,124,62);
  g.moveTo(256,134);g.lineTo(280,160);g.lineTo(304,134);g.closePath();
  g.fill();g.stroke();
  g.fillStyle=bg;g.fillRect(252,126,56,12);
  // Crisp berry icon on the left of the pill
  g.fillStyle='#e4573f';g.beginPath();g.arc(62,72,22,0,Math.PI*2);g.fill();
  g.fillStyle='#f7a08f';g.beginPath();g.arc(54,64,7,0,Math.PI*2);g.fill();
  g.fillStyle='#6f9a55';g.beginPath();g.ellipse(70,48,11,5,-.45,0,Math.PI*2);g.fill();
  g.fillStyle=ink;g.font='900 45px system-ui,"Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,312,73);
  map.needsUpdate=true;
 }};
 return s;
}
function fence(g,x0,z0,x1,z1){
 const post=new T.BoxGeometry(.07,.42,.07),wood=mat('#c7a77a'),len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/.45));
 for(let i=0;i<=n;i++){const p=new T.Mesh(post,wood);p.position.set(x0+(x1-x0)*i/n,.21,z0+(z1-z0)*i/n);p.castShadow=true;g.add(p);}
 for(const y of [.18,.34]){const rail=new T.Mesh(new T.BoxGeometry(len,.045,.035),wood);rail.position.set((x0+x1)/2,y,(z0+z1)/2);rail.rotation.y=-Math.atan2(z1-z0,x1-x0);g.add(rail);}
}
const FRUIT=new T.SphereGeometry(.045,10,8),RED=mat('#e4573f');
// A basket with up to 12 fruits on top; set(n) shows exactly n.
function basket(){
 const g=new T.Group();
 const body=new T.Mesh(new T.CylinderGeometry(.2,.15,.2,14,1,true),new T.MeshLambertMaterial({color:'#bf813f',side:T.DoubleSide}));body.position.y=.1;body.castShadow=true;g.add(body);
 const floor=new T.Mesh(new T.CircleGeometry(.15,14),mat('#a87440'));floor.rotation.x=-Math.PI/2;floor.position.y=.01;g.add(floor);
 const liner=new T.Mesh(new T.CylinderGeometry(.176,.145,.022,16),mat('#fff8e8'));liner.position.y=.105;g.add(liner);
 const rim=new T.Mesh(new T.TorusGeometry(.194,.016,6,18),mat('#e4be84'));rim.rotation.x=Math.PI/2;rim.position.y=.196;g.add(rim);
 const handle=new T.Mesh(new T.TorusGeometry(.17,.017,6,16,Math.PI),mat('#7d4e22'));handle.position.y=.2;g.add(handle);
 const fruits=new T.InstancedMesh(FRUIT,RED,12);fruits.count=0;fruits.castShadow=true;g.add(fruits);
 const m=new T.Matrix4();
 g.userData.set=n=>{n=Math.min(12,n);if(fruits.count===n)return;for(let k=0;k<n;k++){const a=k*2.4,r=Math.min(.13,.055*Math.sqrt(k));m.makeTranslation(Math.cos(a)*r,.17+(k>6?.05:0),Math.sin(a)*r);fruits.setMatrixAt(k,m);}fruits.count=n;fruits.instanceMatrix.needsUpdate=true;};
 return g;
}

export function buildAskSpot(world,at){
 const g=new T.Group();g.name='토리 시작 바구니';g.position.set(at.x-1.40,.1,at.z-.84);world.scene.add(g);
 const base=new T.Group();g.add(base);
 const halo=glow(2.65,1.95);halo.position.y=.012;halo.userData.set(true,.44);base.add(halo);
 const toriHalo=glow(1.4,1.4);toriHalo.position.set(2.50,.012,-.26);toriHalo.userData.set(true,.34);base.add(toriHalo);
 const trimEdge=new T.Mesh(new T.PlaneGeometry(2.08,1.42),mat('#cfa46b'));
 trimEdge.rotation.x=-Math.PI/2;trimEdge.position.y=.039;base.add(trimEdge);
 const trim=new T.Mesh(new T.PlaneGeometry(2.0,1.34),mat('#fffdf7'));
 trim.rotation.x=-Math.PI/2;trim.position.y=.043;trim.receiveShadow=true;base.add(trim);
 const cloth=new T.Mesh(new T.PlaneGeometry(1.86,1.20),new T.MeshLambertMaterial({map:checkTexture(4,6,'#fffdf8','#dc503c')}));
 cloth.rotation.x=-Math.PI/2;cloth.position.y=.047;cloth.receiveShadow=true;base.add(cloth);
 // White rimmed harvest platter + wooden berry crate heaped with red berries for crisp contrast.
 const crate=new T.Group();crate.position.set(-.30,.05,-.28);base.add(crate);
 const tray=new T.Mesh(new T.CylinderGeometry(.35,.32,.028,22),mat('#fffdf8'));tray.position.y=.014;crate.add(tray);
 const box=new T.Mesh(new T.BoxGeometry(.52,.19,.40),mat('#b5773a'));box.position.y=.11;box.castShadow=true;crate.add(box);
 const boxLiner=new T.Mesh(new T.PlaneGeometry(.46,.34),mat('#fff8e8'));boxLiner.rotation.x=-Math.PI/2;boxLiner.position.y=.207;crate.add(boxLiner);
 const bigBerry=new T.SphereGeometry(.054,10,8),vividRed=mat('#e53d28'),leafMat=mat('#5d9744');
 const pile=new T.InstancedMesh(bigBerry,vividRed,24),m=new T.Matrix4();
 for(let i=0;i<24;i++){
  const layer=i<12?0:i<20?1:2,idx=layer===0?i:layer===1?i-12:i-20;
  const cols=layer===0?4:layer===1?4:2,spanX=layer===2?.09:.105,spanZ=layer===2?.08:.105;
  const px=(idx%cols-(cols-1)/2)*spanX,pz=(Math.floor(idx/cols)-(layer===0?1:layer===1?.5:.5))*spanZ;
  m.makeTranslation(px,.235+layer*.058,pz);pile.setMatrixAt(i,m);
 }
 pile.instanceMatrix.needsUpdate=true;pile.castShadow=true;crate.add(pile);
 for(const [lx,lz,ry] of [[-.21,-.13,.4],[.22,-.12,-.5],[-.19,.14,-.3],[.21,.13,.6]]){
  const leaf=new T.Mesh(new T.SphereGeometry(.045,8,6),leafMat);leaf.scale.set(1.5,.35,.85);leaf.position.set(lx,.245,lz);leaf.rotation.y=ry;crate.add(leaf);
 }
 // Four cream-lined empty picnic baskets arranged in a clean arc so all four read distinctly at a glance.
 const spots=[[-.62,.30],[-.16,.38],[.28,.18],[.64,-.12]];
 const waiting=spots.map(([x,z])=>{const b=basket();b.scale.setScalar(.96);b.position.set(x,.05,z);b.userData.set(0);g.add(b);return b;});
 return {group:g,sync(done){waiting.forEach(b=>{b.visible=!done;});halo.userData.set(!done,.44);}};
}

export function buildYard(world,at){
 const root=new T.Group();root.name='토리 소풍 터';root.position.set(at.x+.95,.1,at.z-.35);world.scene.add(root);
 const lot=new T.Mesh(new T.PlaneGeometry(4.6,3.2),new T.MeshLambertMaterial({color:'#a9b77a'}));lot.rotation.x=-Math.PI/2;lot.position.set(.2,.035,-1.45);lot.receiveShadow=true;root.add(lot);
 fence(root,-2.1,-3.05,2.5,-3.05);fence(root,-2.1,-3.05,-2.1,.1);fence(root,2.5,-3.05,2.5,.1);
 const label=sign('토리 소풍 터');label.position.set(-2.35,0,.05);root.add(label);
 const finishedSign=sign('함께 나눈 소풍상');finishedSign.name='spring-finished-plaque';finishedSign.position.copy(label.position);finishedSign.visible=false;root.add(finishedSign);
 // The fruit tree stands behind the picnic place, outside the fence, so it never hides the baskets.
 for(const [x,z,h] of [[1.4,-3.55,2.45],[-1.25,-3.6,2.1]]){const t=picture('assets/tree-fruit.webp',h);t.position.set(x,0,z);root.add(t);}
 root.add(daisies(scatter(30,[-2.9,-2.3,-3.2,-.45],3),'#fbfaf2'),clover(scatter(24,[-1.8,2.0,-3.65,-3.25],13)));
 // Picnic mat with Tori's plate in the middle, placed toward the centre-left of the lot so all four friends and baskets stay visible in 768×1024 when the camera returns to Mongsil.
 const MAT={x:-.52,z:-2.04};
 const cloth=new T.Mesh(new T.PlaneGeometry(2.25,1.44),new T.MeshLambertMaterial({map:checkTexture()}));cloth.rotation.x=-Math.PI/2;cloth.position.set(MAT.x,.05,MAT.z);cloth.receiveShadow=true;root.add(cloth);
 const plate=new T.Group();plate.position.set(MAT.x-.08,.055,MAT.z);root.add(plate);
 const dish=new T.Mesh(new T.CylinderGeometry(.16,.12,.03,18),mat('#ffffff'));dish.position.y=.015;plate.add(dish);
 const leftover=new T.Mesh(FRUIT,RED);leftover.position.y=.07;plate.add(leftover);
 const plateRing=new T.Mesh(new T.RingGeometry(.19,.25,24),new T.MeshBasicMaterial({color:'#ffd97d',transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));
 plateRing.rotation.x=-Math.PI/2;plateRing.position.y=.012;plateRing.visible=false;plate.add(plateRing);
 const shine=glow(2.8,1.9);shine.position.set(MAT.x,.002,MAT.z);root.add(shine);
 // Wooden table in front: baskets wait here while the child is still sharing.
 const table=new T.Mesh(new T.BoxGeometry(2.5,.06,.44),mat('#c39a68'));table.position.set(-.18,.36,-.84);table.castShadow=true;root.add(table);
 for(const x of [-1.32,.96])for(const z of [-.99,-.69]){const leg=new T.Mesh(new T.BoxGeometry(.06,.36,.06),mat('#8a6a45'));leg.position.set(x,.18,z);root.add(leg);}
 const TABLE=[-1.0,-.45,.1,.65].map(x=>new T.Vector3(x,.39,-.84));
 // Each basket sits clear of the sprites so all four 7-fruit baskets and Tori's leftover plate stay visible at once.
 const FRIEND_AT=[[-1.16,-1.64],[.14,-1.56],[-1.18,-2.58],[.16,-2.6]].map(([x,z])=>new T.Vector3(x,.055,z));
 const BASKET_AT=[[-.82,-1.68],[.02,-1.38],[-.86,-2.32],[.38,-2.18]].map(([x,z])=>new T.Vector3(x,.055,z));
 const START_AT=[[-1.28,-1.15],[.52,-1.12],[-1.32,-2.12],[.56,-2.12]].map(([x,z])=>new T.Vector3(x,.055,z));
 const baskets=FRIENDS.map((_,i)=>{const b=basket();b.position.copy(TABLE[i]);root.add(b);return b;});
 const friends=FRIENDS.map(([,file],i)=>{const g=new T.Group(),s=picture(file,1.0);g.add(s);
  const shadow=new T.Mesh(new T.CircleGeometry(.24,20),new T.MeshBasicMaterial({color:'#2f3b26',transparent:true,opacity:.22,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.06;shadow.scale.set(1,.6,1);g.add(shadow);
  g.visible=false;root.add(g);g.userData.sprite=s;return g;});
 const tastingFruit=new T.Mesh(FRUIT,RED);tastingFruit.name='picnic-tasting-fruit';root.add(tastingFruit);
 const reactions=new T.Group();reactions.name='picnic-reactions';root.add(reactions);
 const shareBubble=speechBubble('#fffaf0','#cf912c','#3b240e');shareBubble.position.set(-1.34,1.22,-2.42);
 const leftBubble=speechBubble('#f4fbf2','#5d9656','#1e4730');leftBubble.position.set(.42,1.2,-2.56);
 reactions.add(shareBubble,leftBubble);
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let work=[],k=1,start=0;
 const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
 const band=(t,t0,t1,fi=.08,fo=.1)=>t<=t0||t>=t1?0:t<t0+fi?(t-t0)/fi:t>t1-fo?(t1-t)/fo:1;
 function paint(){
  const shares=work[1]?.b||work[0]?.b,finished=work.length>=5&&!!work[1];
  finishedSign.visible=finished;label.visible=!finishedSign.visible;
  const each=shares?.[0]??7,rem=work[1]?.left??1;
  baskets.forEach((b,i)=>b.userData.set(shares?shares[i]:0));
  plate.visible=!!work[1];leftover.visible=!!work[1];
  shine.userData.set(finished,.3+.45*Math.sin(Math.min(1,k)*Math.PI));
  const reactOn=finished&&k<1;
  const a1=reactOn?band(k,.04,.94,.08,.09):0,a2=reactOn?band(k,.14,.96,.08,.09):0;
  shareBubble.visible=a1>.01;leftBubble.visible=a2>.01;
  if(shareBubble.visible){shareBubble.userData.draw(`똑같이 ${each}개씩이야!`);shareBubble.material.opacity=a1;const s=.92+.08*Math.min(1,a1*1.3);shareBubble.scale.set(1.54*s,.465*s,1);}
  if(leftBubble.visible){leftBubble.userData.draw(`남은 ${rem}개는 토리 몫!`);leftBubble.material.opacity=a2;const s=.92+.08*Math.min(1,a2*1.3);leftBubble.scale.set(1.54*s,.465*s,1);}
  plateRing.visible=a2>.01;
  // Show one friend bringing a berry from their own basket up for a taste.
  const bite=Math.max(0,Math.min(1,(k-.38)/.20));
  tastingFruit.visible=finished&&!reduced&&k>.38&&k<.64;
  if(tastingFruit.visible){
   tastingFruit.position.lerpVectors(BASKET_AT[0],FRIEND_AT[0],ease(bite));
   tastingFruit.position.y+=.15+.44*bite+.12*Math.sin(bite*Math.PI);
   tastingFruit.scale.setScalar(1-Math.max(0,(k-.58)/.06));
  }
  if(plateRing.visible){const pulse=.5+.5*Math.sin(k*Math.PI*6);plateRing.material.opacity=a2*(.55+.35*pulse);plateRing.scale.setScalar(1+.14*pulse);leftover.position.y=reduced?.07:.07+.03*a2*pulse;}
  else leftover.position.y=.07;
  friends.forEach((f,i)=>{
   f.visible=finished;const sp=f.userData.sprite;
   if(!finished){baskets[i].position.copy(TABLE[i]);sp.position.y=0;sp.material.rotation=0;return;}
   // Settle onto the mat in the first 0.6s so all four friends & baskets read immediately, then celebrate briefly.
   const move=ease(k/.24);
   f.position.lerpVectors(START_AT[i],FRIEND_AT[i],move);
   baskets[i].position.lerpVectors(TABLE[i],BASKET_AT[i],ease(k/.26));
   if(k<1&&!reduced){
    const cheer=band(k,.18,.88,.1,.14);
    sp.position.y=Math.abs(Math.sin(k*22+i*.9))*.055*cheer;
    sp.material.rotation=Math.sin(k*16+i*1.6)*.055*cheer;
   }else{sp.position.y=0;sp.material.rotation=0;}
  });
 }
 function tick(now){k=Math.min(1,(now-start)/2650);paint();if(k<1)requestAnimationFrame(tick);}
 const play=()=>{start=performance.now();k=0;requestAnimationFrame(tick);};
 paint();
 const boxP=new T.Vector3(),camR=new T.Vector3(),projP=new T.Vector3();
 function screenBox(){
  if(work.length<5||!work[1])return null;
  camR.set(1,0,0).applyQuaternion(world.camera.quaternion);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const f of friends){
   if(!f.visible)continue;
   f.getWorldPosition(boxP);const s=f.userData.sprite,hw=s.scale.x*.5,sh=s.scale.y;
   for(const [dx,dy,dz] of [[-camR.x*hw,0,-camR.z*hw],[camR.x*hw,sh,camR.z*hw],[-camR.x*hw,sh,-camR.z*hw],[camR.x*hw,0,camR.z*hw]]){
    const q=world.screen(projP.set(boxP.x+dx,boxP.y+dy,boxP.z+dz));
    left=Math.min(left,q.x);right=Math.max(right,q.x);top=Math.min(top,q.y);bottom=Math.max(bottom,q.y);
   }
  }
  return left<right?{left,right,top,bottom}:null;
 }
 return {
  update(next,animate){work=next.slice();if(animate&&work.length>=5)play();else{k=1;paint();}},
  reveal:play,
  root,
  screenBox,
  // Reward camera: centred between the table and the mat so baskets, friends and the plate fill the view.
  focus:{x:root.position.x-.22,z:root.position.z-1.65,zoom:2.45,portraitZoom:2.75}
 };
}
