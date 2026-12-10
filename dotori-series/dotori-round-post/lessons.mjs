// Workbench activities. Terms follow the 2022 revised 6-2 unit 6 textbook (원기둥, 원뿔, 구).
import {T,view,draw,mat,ghost,rod,dot,cylinder,cone,sphere,dottedSkin,sweep} from './solid-view.mjs';
import {paintLanternPaper,lanternBadge,paintCopperHood,paintEndGrain} from './paper-lantern.mjs?v=craft-materials-20261207';

const paintedPaper=paintLanternPaper();
const lampIcon=lanternBadge(paintedPaper);
function colorTexture(canvas){
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=4;
 return texture;
}
const lampTexture=colorTexture(paintedPaper);
const woodTexture=colorTexture(paintEndGrain());
const copperTexture=colorTexture(paintCopperHood());

export function make(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
export function button(label,handler,primary=false){const b=make('button',primary?'primary':'',label);b.type='button';b.addEventListener('click',handler);return b;}
const svg=(box,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true">${body}</svg>`;
export const GIFT_ART=[
 '<img class="paper-lamp-art" width="120" height="120" alt="" src="'+lampIcon+'">',
 svg('0 0 120 120','<ellipse cx="60" cy="102" rx="42" ry="6" fill="#d8c9a3"/><path d="M60 14L22 90a38 10 0 0 0 76 0z" fill="#c9744a"/><path d="M60 14L46 97q14 4 28 0z" fill="#dc9163" opacity=".7"/><circle cx="60" cy="14" r="4" fill="#8a4a2c"/>'),
 svg('0 0 120 120','<ellipse cx="60" cy="106" rx="34" ry="6" fill="#d8c9a3"/><circle cx="60" cy="60" r="40" fill="#f2b84e"/><circle cx="60" cy="60" r="40" fill="url(#g)"/><defs><radialGradient id="g" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect x="50" y="56" width="20" height="24" rx="4" fill="#fff3c4" opacity=".85"/>')
];
const glow=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd978" opacity=".45" class="glow"/>`;
// Reply scenes supplied by Codex on 2026-12-04 (1000x700 webp). The animal in each picture is the recipient.
const reward=(file,alt)=>`<img src="assets/${file}" width="1000" height="700" alt="${alt}">`;
export const USE_ART=[
 reward('reward-cylinder-paper-lamp-v2.webp','곰 친구가 탁자 위 달무늬 종이등을 켜고, 옆에 풀어 놓은 소포가 있는 그림'),
 reward('reward-cone-rain-hood.webp','고깔을 쓴 안내등이 켜져 있고 토끼 친구가 빗길을 걸어오는 그림'),
 reward('reward-sphere-glass-lamp-v2.webp','여우 친구가 받침 위에서 빛나는 유리등 옆에서 책을 읽는 그림')
];
// 부탁 장면 전용 그림(2026-12-08 코덱스). 답장 그림을 부탁 카드에 앞당겨 쓰지 않는다. 0번 모모는 round.mjs의 전용 장면을 쓴다.
export const REQUEST_ART=[null,
 '<img src="assets/request-dandan-cone.webp" width="1400" height="467" alt="곰 단단이 붉은 비가림 고깔을 들고 토끼에게 포장을 부탁하는 그림">',
 '<img src="assets/request-yeoul-sphere.webp" width="1400" height="467" alt="고양이 여울이 굴러가려는 둥근 유리등을 두 손으로 막고 있는 그림">'
];
// The earlier drawn scenes, kept as the fallback when a picture fails to load.
export const USE_ART_SVG=[
 svg('0 0 200 140','<rect width="200" height="140" rx="14" fill="#2f4660"/>'+glow(120,70,62)+'<path d="M20 112h70v8H20zM28 120v14M82 120v14" stroke="#7a5a3a" stroke-width="6" fill="#7a5a3a"/><path d="M98 34v70a22 7 0 0 0 44 0V34z" fill="#fff0b8"/><ellipse cx="120" cy="34" rx="22" ry="7" fill="#fffbe6" stroke="#b98a55" stroke-width="3"/><path d="M98 100v6a22 7 0 0 0 44 0v-6" fill="none" stroke="#b98a55" stroke-width="4"/><path d="M150 96q22-4 30 14" fill="none" stroke="#e9d9a8" stroke-width="5" stroke-linecap="round"/>'),
 svg('0 0 200 140','<rect width="200" height="140" rx="14" fill="#2f4660"/>'+glow(100,84,50)+'<rect x="93" y="98" width="14" height="38" fill="#7a5a3a"/><rect x="80" y="68" width="40" height="32" rx="3" fill="#fff0b8" stroke="#7a5a3a" stroke-width="4"/><path d="M100 22L62 68h76z" fill="#c9744a"/><path d="M60 74q-4 8 0 12q4-4 0-12zM142 80q-4 8 0 12q4-4 0-12z" fill="#9fd0e8"/>'),
 svg('0 0 200 140','<rect width="200" height="140" rx="14" fill="#2f4660"/>'+glow(100,66,60)+'<circle cx="100" cy="66" r="40" fill="#f2b84e"/><rect x="90" y="62" width="20" height="24" rx="4" fill="#fff6cf"/><path d="M50 108q10-18 24-10q12-14 26-4q14-10 26 4q14-8 24 10q-50 22-100 0z" fill="#8a9a4e"/><path d="M12 124h176" stroke="#7a5a3a" stroke-width="5"/>')
];
const chips=(ui,labels)=>{const row=make('div','chips');const set=labels.map(l=>{const c=make('span','chip',l);row.append(c);return c;});ui.controls.append(row);return set;};
function slider(ui,label,min,max,value,step,onInput){
 const wrap=make('label','slide'),input=make('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;
 wrap.append(make('span','',label),input);ui.controls.append(wrap);input.addEventListener('input',()=>{ui.say('');onInput(Number(input.value));draw();});return input;
}
const AMBER='#f0b65a';

// --- shared step kinds -------------------------------------------------
// Tap the asked part of a solid that can be turned freely.
function tapStep({build,want,labels,wrong,found,paperLight=false}){
 return ui=>{
  if(paperLight)ui.stage.classList.add('lantern-study');
  const marks=chips(ui,labels),got=new Set();
  const startingPitch=.35;
  const cue=paperLight?make('span','lamp-tilt-cue'):null;
  const trackTilt=pitch=>{if(cue && !cue.hidden && Math.abs(pitch-startingPitch)>.36)cue.hidden=true;};
  const mark=(part,object)=>{
   got.add(part);marks[want.indexOf(part)].classList.add('on');
   if(paperLight){
    ui.stage.classList.add('lamp-lit');
    object.material[0].emissive.set('#84552c');
    object.material[0].emissiveIntensity=.32;
   }
   if(part==='apex'){const d=dot(AMBER,.11);d.position.set(0,object.geometry.parameters.height/2,0);object.add(d);}
   else object.material[['side','top','bottom'].indexOf(part)].color.set(AMBER);
  };
  const spin=view(ui.stage,{onTurn:paperLight?trackTilt:undefined,pick(part,point,object){
   const i=want.indexOf(part);
   // Spinning sideways only ever shows the curved side, so after a long sideways turn with the base still hidden, say why instead of repeating the plain hint (the base itself is never marked).
   const sideways=want.includes('bottom')&&!got.has('bottom')&&spin.rotation.x>0&&Math.abs(spin.rotation.y-.5)>1.6;
   if(i<0){ui.say(sideways?'이번에는 위아래로 끌어 뒤집어 봐요.':wrong[part]||'다른 곳을 찾아봐요.');return;}
   if(got.has(part))return;
   mark(part,object);
   if(paperLight&&got.size===1)ui.saveBaseDraft(part);
   if(got.size===want.length)ui.done(found,paperLight?{baseOrder:[...got]}:undefined);else ui.say('하나 찾았어요! 끌거나 위쪽·아래쪽 보기로 돌려 나머지도 찾아요.');
  }});
  const solid=build();
  spin.add(solid);
  if(paperLight&&want.includes(ui.baseDraft)){
   mark(ui.baseDraft,solid);
   ui.say('찾은 밑면은 그대로예요. 돌려서 다른 밑면을 찾아요.');
  }
  spin.rotation.set(startingPitch,.5,0);draw();
  // A face can sit on the hidden side, so show how to turn it and offer buttons for anyone who cannot drag (same limits as dragging).
  if(cue){
   cue.innerHTML='<svg viewBox="0 -5 52 105" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 1Q38 47 16 93" stroke-dasharray="3 5"/><path class="tilt-arrow-top" d="m15 12 1-11 10 4"/><path class="tilt-arrow-bottom" d="m15 82 1 11 10-4"/><g class="tilt-touch"><path d="M20 53V34a3 3 0 0 1 6 0v12-3a3 3 0 0 1 6 0v3-1a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v6c0 8-4 13-11 13h-2c-5 0-8-2-11-6l-7-9c-2-3 1-6 4-4z" fill="#fff1d0" stroke="#34524b" stroke-width="2"/></g></svg>';
   cue.append(make('span','','위아래로 끌기'));ui.stage.append(cue);
  }else ui.stage.append(make('span','drag-hint','☝ 끌어서 돌려요'));
  const tilt=(dx,label,aria)=>{const b=button(label,()=>{spin.rotation.x=Math.max(-1.5,Math.min(1.5,spin.rotation.x+dx));trackTilt(spin.rotation.x);draw();});b.className='tilt';b.setAttribute('aria-label',aria);return b;};
  const row=make('div','tilts');row.append(tilt(.6,'▲ 위쪽 보기','위쪽이 보이게 기울이기'),tilt(-.6,'▼ 아래쪽 보기','아래쪽이 보이게 기울이기'));ui.controls.append(row);
 };
}
// Slide one end of a ruler; the reading changes with the slant.
function rulerStep({solid,fixed,moving,span,start,heightCm,goal,ask,right,slant}){
 return ui=>{
  const spin=view(ui.stage),stick=rod(),a=new T.Vector3(...fixed),b=new T.Vector3(),corner=make('span','reading');
  spin.add(solid(),stick,dot('#2f5a48').translateX(fixed[0]).translateY(fixed[1]));spin.rotation.set(.22,.35,0);
  let v=start;
  const update=()=>{b.set(moving[0]+v/10*span,moving[1],0);stick.set(a,b);corner.textContent='자의 길이 '+Math.hypot(heightCm,v/10).toFixed(1)+' cm'+(v===0?' ∟ 밑면에 수직':'');};
  slider(ui,'자의 끝 옮기기',-30,30,start,2,n=>{v=n;update();});
  ui.controls.append(corner,button(ask,()=>{if(goal(v))ui.done(right);else ui.say(slant(v));}));
  update();draw();
 };
}
// Sweep a sheet of paper round a pole until it wraps the gift.
function wrapStep({gift,paper,r,h,right}){
 return ui=>{
  const spin=view(ui.stage,{camera:[0,2.2,8.4]});let chosen='',angle=0,wrap;
  spin.add(gift());spin.rotation.set(.2,0,0);
  const redraw=()=>{if(wrap){spin.remove(wrap);wrap.traverse(o=>o.geometry?.dispose());}wrap=chosen?sweep(chosen,r,h,angle/180*Math.PI):null;if(wrap)spin.add(wrap);draw();};
  const row=make('div','papers'),names={rect:'직사각형',tri:'직각삼각형',half:'반원'};
  const turn=slider(ui,'막대 돌리기',0,360,0,6,n=>{
   angle=n;redraw();
   if(n===360)chosen===paper?ui.done(right):ui.say('한 바퀴 돌렸더니 선물과 모양이 달라요. 다른 종이를 골라요.');
  });
  turn.disabled=true;
  for(const key of Object.keys(names)){
   const b=button(names[key]+' 종이',()=>{chosen=key;angle=0;turn.value=0;turn.disabled=false;for(const x of row.children)x.setAttribute('aria-pressed',x===b);redraw();ui.say('막대를 천천히 한 바퀴 돌려요.');});
   b.setAttribute('aria-pressed','false');row.append(b);
  }
  ui.controls.prepend(row);draw();
 };
}
const RIBBONS={leaf:['풀잎','#78996a'],sea:['바다','#689da9'],rose:['장미','#b98386']};
function ribbonStep(job){
 return ui=>{
  const box=make('div','parcel');box.innerHTML=GIFT_ART[job];const band=make('i','band');box.append(band);ui.stage.append(box);
  const row=make('div','papers');
  for(const [key,[name,color]] of Object.entries(RIBBONS)){
   const b=button(name+' 리본',()=>{band.style.background=color;box.classList.add('tied');for(const x of row.children)x.setAttribute('aria-pressed',x===b);ui.done('리본을 묶었어요. 이제 소포를 봉해요.',{ribbon:key});});
   b.setAttribute('aria-pressed','false');row.append(b);
  }
  ui.controls.append(row);
 };
}

// --- cylinder: 도토리 찻잎 통 (밑면의 반지름 3 cm, 높이 8 cm) --------------
const C={r:.9,h:2.4},cylGhost=()=>cylinder(C.r,C.h,['#e9d49a','#e6dcc0','#e6dcc0'],ghost);
function paintedLamp(){
 const model=cylinder(C.r,C.h,['#ffffff','#ffffff','#eac498']);
 model.material[0].map=lampTexture;
 model.material[0].roughness=.96;
 model.material[1].map=woodTexture;
 model.material[2].map=woodTexture;
 return model;
}
// The same moon-printed cylinder sits on Momo's parcel stool and on the workbench.
export function villageLamp(){
 const group=new T.Group();group.name='momo-lantern-stool';
 const wood=mat('#9e704b');
 const leg=new T.CylinderGeometry(.055,.075,.38,8);
 for(const [x,z] of [[-.27,-.18],[.26,-.18],[0,.27]]){
  const foot=new T.Mesh(leg,wood);foot.position.set(x,.19,z);group.add(foot);
 }
 const seat=new T.Mesh(new T.CylinderGeometry(.43,.39,.1,24),wood);
 seat.position.y=.42;group.add(seat);
 const lamp=paintedLamp();lamp.scale.setScalar(.36);lamp.position.y=.47+C.h*.36/2;
 lamp.material[0].emissive.set('#efb86c');lamp.material[0].emissiveMap=lampTexture;lamp.material[0].emissiveIntensity=.62;
 group.add(lamp);return group;
}
function lidStep(ui){
 const body=paintedLamp(),lid=new T.Mesh(new T.CylinderGeometry(C.r,C.r,.055,64),mat(AMBER));
 for(const m of body.material){m.transparent=true;m.opacity=.24;m.depthWrite=false;}
 const target=new T.Mesh(new T.TorusGeometry(C.r,.025,8,64),mat('#52856f'));
 target.rotation.x=Math.PI/2;target.position.y=-C.h/2;
 let depth=0,matched=false;
 const spin=view(ui.stage,{drag(dx,dy){
  if(Math.abs(dx)>Math.abs(dy)){spin.rotation.y+=dx*.01;return;}
  place(depth+dy*100/(ui.stage.clientHeight*.49));
 }});
 spin.add(body,target,lid);spin.rotation.set(.28,.3,0);
 const guide=make('span','base-slide-guide','↓');
 guide.setAttribute('aria-hidden','true');ui.stage.append(guide);
 const control=slider(ui,'위의 면 내리기',0,100,0,1,place);
 function place(value){
  if(matched)return;
  depth=Math.min(100,Math.max(0,value));
  control.value=String(Math.round(depth));lid.position.y=C.h/2-C.h*depth/100;
  if(depth>=100){
   matched=true;guide.textContent='✓';guide.classList.add('matched');
   control.disabled=true;ui.done('두 밑면이 꼭 맞아요. 모양과 크기가 같아요.');
  }
  draw();
 }
 place(0);
}
function rollStep(ui){
 const R=38,L=2*Math.PI*R,x0=50,y0=150;
 ui.stage.innerHTML=`<svg class="net" viewBox="0 0 340 260" role="img" aria-label="밑면을 굴려 옆면 종이의 가로를 정하는 그림">
  <rect id="sheet" x="${x0}" y="${y0}" width="0" height="80" fill="#f6ecd0" stroke="#b9a777" stroke-width="2"/>
  <line id="trail" x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0}" stroke="#c0533f" stroke-width="6" stroke-linecap="round"/>
  <g id="wheel"><circle r="${R}" fill="#f3e3b6" stroke="#c0533f" stroke-width="5"/><circle cy="${R}" r="6" fill="#2f5a48"/><path d="M0 0V${R}" stroke="#2f5a48" stroke-width="2"/></g>
  <text id="widthNote" x="${x0}" y="250" font-size="15" fill="#2f5a48"></text><text x="8" y="${y0+45}" font-size="13" fill="#5c694d">높이</text></svg>`;
 const q=id=>ui.stage.querySelector('#'+id);
 const place=t=>{const d=L*t/100;q('wheel').setAttribute('transform',`translate(${x0+d} ${y0-R-3}) rotate(${d/R*180/Math.PI})`);q('sheet').setAttribute('width',d);q('trail').setAttribute('x2',x0+d);q('widthNote').textContent=t===100?'옆면의 가로 = 밑면의 둘레':'';};
 place(0);
 slider(ui,'밑면 굴리기',0,100,0,2,t=>{place(t);if(t===100)ui.done('밑면을 딱 한 바퀴 굴린 길이가 옆면의 가로예요. 옆면의 세로는 종이등의 높이와 같아요.');});
}
function netStep(ui){
 const slots={top1:[118,56],top2:[222,56],bottom1:[118,204],bottom2:[222,204],left:[42,130],right:[298,130]},on=new Set();
 ui.stage.innerHTML=`<svg class="net" viewBox="0 0 340 260" role="img" aria-label="옆면 직사각형과 밑면을 붙일 여섯 자리"><rect x="76" y="90" width="188" height="80" fill="#f6ecd0" stroke="#b9a777" stroke-width="2"/><text x="170" y="135" text-anchor="middle" font-size="14" fill="#5c694d">옆면</text></svg>`;
 const art=ui.stage.firstChild,names={top1:'위 ①',top2:'위 ②',bottom1:'아래 ①',bottom2:'아래 ②',left:'왼쪽',right:'오른쪽'},row=make('div','papers');
 for(const [key,[x,y]] of Object.entries(slots)){
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',30);c.setAttribute('class','slot');art.append(c);
  const toggle=()=>{if(on.has(key))on.delete(key);else if(on.size<2)on.add(key);else{ui.say('밑면 종이는 2장뿐이에요. 붙인 것을 다시 눌러 떼요.');return;}c.classList.toggle('on',on.has(key));b.setAttribute('aria-pressed',on.has(key));};
  const b=button(names[key],toggle);b.setAttribute('aria-pressed','false');c.addEventListener('click',toggle);row.append(b);
 }
 ui.controls.append(row,button('말아서 확인하기',()=>{
  if(on.size<2)ui.say('원기둥의 밑면은 2개예요. 한 장 더 붙여요.');
  else if(on.has('left')||on.has('right'))ui.say('왼쪽이나 오른쪽 변은 말면 서로 맞닿아요. 그 자리의 원은 등을 막지 못해요.');
  else if([...on].every(k=>k[0]==='t')||[...on].every(k=>k[0]==='b'))ui.say('두 장이 같은 쪽에 있어요. 말면 반대쪽이 뚫려요.');
  else ui.done('옆면을 말면 위와 아래가 원으로 막혀요. 원기둥의 전개도 완성!');
 }));
}
// --- cone: 고깔 종 (밑면의 반지름 3 cm, 높이 4 cm, 모선 5 cm) ---------------
const K={r:1.2,h:1.6},konGhost=()=>cone(K.r,K.h,['#c9744a','#000','#ead9b8'],ghost);
function kon(){
 const hood=cone(K.r,K.h,['#ffffff','#000','#fff1d5']);
 hood.material[0].map=copperTexture;
 hood.material[0].roughness=.62;
 hood.material[2].map=woodTexture;
 return hood;
}
// --- sphere: 별빛 유리구슬 (반지름 5 cm) -----------------------------------
const S={r:1.25};
function rollBallStep(ui){
 let sx=0,sy=0,ball;const axis=new T.Vector3();
 const spin=view(ui.stage,{camera:[0,4.2,7],drag(dx,dy){
  const d=Math.hypot(dx,dy);if(!d)return;
  ball.rotateOnWorldAxis(axis.set(dy,0,-dx).normalize(),d*.012);
  ball.position.x=Math.max(-2,Math.min(2,ball.position.x+dx*.012));ball.position.z=Math.max(-1.2,Math.min(1.2,ball.position.z+dy*.012));
  sx+=Math.abs(dx);sy+=Math.abs(dy);
  if(sx>140&&sy>140)ui.done('옆으로 밀어도, 앞뒤로 밀어도 잘 굴러가요. 구는 어느 쪽으로도 굴러요.');
  else if(sx>140)ui.say('이번에는 위아래로도 밀어 봐요.');else if(sy>140)ui.say('이번에는 옆으로도 밀어 봐요.');
 }});
 ball=sphere(S.r*.7,dottedSkin('#f2b84e','#fff3c4'));
 const table=new T.Mesh(new T.CircleGeometry(3.4,40),mat('#e6d6ad'));table.rotation.x=-Math.PI/2;table.position.y=-S.r*.7;
 spin.add(table,ball);draw();
}
function flatStep(ui){
 let taps=0;
 const spin=view(ui.stage,{pick(part,point,object){taps++;const d=dot('#c0533f',.06);d.position.copy(point);object.add(d);ui.say(taps<3?'여기도 굽어 있어요. 돌려서 다른 곳도 눌러 봐요.':'어디를 눌러도 굽어 있어요.');}});
 spin.add(sphere(S.r,dottedSkin('#f2b84e','#fff3c4')));
 ui.controls.append(button('평평한 면이 없어요',()=>{if(taps<2)ui.say('먼저 유리등을 돌리며 두 군데 이상 눌러 봐요.');else ui.done('구는 굽은 면으로만 이루어져 있어요. 밑면도, 꼭짓점도 없어요.');}));
 draw();
}
function viewsStep(ui){
 // A far, narrow camera gives straight-on outlines like the textbook's views.
 const spin=view(ui.stage,{camera:[0,0,80],fov:5,turn:false}),flatSkin=c=>new T.MeshBasicMaterial({color:c});
 const solids=[cylinder(.75,1.9,['#d9b25a','#d9b25a','#d9b25a'],flatSkin),cone(.9,1.5,['#b9643c','#b9643c','#b9643c'],flatSkin),sphere(.9,flatSkin('#e39a2b'))];
 solids.forEach((m,i)=>{m.position.x=(i-1)*2.5;spin.add(m);});
 const poses={'앞':[0,0],'위':[Math.PI/2,0],'옆':[0,Math.PI/2]},seen=new Set(),row=make('div','papers'),answers=make('div','papers');
 for(const [name,[x,y]] of Object.entries(poses)){
  const b=button(name+'에서 보기',()=>{for(const m of solids)m.rotation.set(x,y,0);seen.add(name);for(const k of row.children)k.setAttribute('aria-pressed',k===b);draw();
   ui.say(name==='위'?'위에서 보면 셋 다 원이에요.':'종이등은 직사각형, 고깔은 삼각형, 유리등은 원으로 보여요.');
   if(seen.size===3)answers.hidden=false;});
  b.setAttribute('aria-pressed',name==='앞');row.append(b);
 }
 seen.add('앞');answers.hidden=true;
 answers.append(make('span','ask','어느 방향에서 보아도 원인 것은?'),
  button('종이등',()=>ui.say('종이등은 앞이나 옆에서 보면 직사각형이에요.')),button('고깔',()=>ui.say('고깔은 앞이나 옆에서 보면 삼각형이에요.')),
  button('유리등',()=>ui.done('구는 어느 방향에서 보아도 원 모양이에요.')));
 ui.controls.append(row,answers);draw();
}
function radiusStep(ui){
 const spin=view(ui.stage),stick=rod(),across=rod('#2f5a48'),tip=dot('#c0533f'),center=new T.Vector3(),p=new T.Vector3(),notes=[],list=make('div','chips'),reading=make('span','reading','구의 중심에서 겉면까지 5 cm');
 spin.add(sphere(S.r,ghost('#f2b84e')),stick,tip,dot('#2f5a48',.09));spin.rotation.set(.25,.3,0);
 let angle=30;
 const place=()=>{const a=angle/180*Math.PI,lift=.7*Math.sin(2*a);p.set(Math.cos(a)*Math.cos(lift),Math.sin(lift),Math.sin(a)*Math.cos(lift)).multiplyScalar(S.r);stick.set(center,p);across.set(center,p.clone().negate());tip.position.copy(p);};
 slider(ui,'겉면의 점 옮기기',0,350,angle,10,n=>{angle=n;place();});
 ui.controls.append(reading,button('이 길이 적기',()=>{
  if(notes.length===3)return;
  if(notes.some(n=>Math.min(Math.abs(n-angle),360-Math.abs(n-angle))<40)){ui.say('겉면의 다른 점으로 옮겨서 재요.');return;}
  notes.push(angle);list.append(make('span','chip on','5 cm'));
  if(notes.length<3){ui.say('적었어요. 다른 점에서도 재 봐요.');return;}
  // The same line carried on through the centre to the far side is a diameter.
  spin.add(across);reading.textContent='구의 반지름 5 cm · 구의 지름 10 cm';draw();
  ui.done('구의 중심과 겉면의 한 점을 이은 선분이 구의 반지름이에요. 어디에서 재도 같아요. 중심을 지나 반대쪽 겉면까지 이으면 구의 지름 10 cm예요.');
 }),list);
 place();draw();
}
function standStep(ui){
 // The cushion's hollow is drawn to scale: 1 cm = 9.2 px, so the 10 cm lamp is 92 px wide.
 const hollow=w=>`<path d="M${170-w/2-26} 168q0-22 26-22q${w/2} 26 ${w} 0q26 0 26 22z" fill="#8a9a4e"/><text x="170" y="190" text-anchor="middle" font-size="13" fill="#5c694d">오목한 자리 ${Math.round(w/9.2)} cm</text>`;
 const stands={flat:['평평한 판','<rect x="60" y="150" width="220" height="12" rx="4" fill="#a8804f"/>'],small:['6 cm 받침',hollow(55)],fit:['10 cm 받침',hollow(92)]};
 ui.stage.innerHTML=`<svg class="net stand" viewBox="0 0 340 200" role="img" aria-label="받침 위의 유리등. 유리등의 지름은 10 cm"><g id="standArt">${stands.flat[1]}</g><g id="ball"><circle cx="170" cy="100" r="46" fill="#f2b84e"/><rect x="160" y="96" width="20" height="24" rx="4" fill="#fff6cf"/><path d="M124 100h92" stroke="#2f5a48" stroke-width="2" stroke-dasharray="5 4"/><text x="170" y="92" text-anchor="middle" font-size="13" fill="#2f5a48">지름 10 cm</text></g></svg>`;
 const ball=ui.stage.querySelector('#ball'),art=ui.stage.querySelector('#standArt'),row=make('div','papers');
 for(const [key,[name,shape]] of Object.entries(stands)){
  row.append(button(name,()=>{art.innerHTML=shape;ball.classList.remove('away','rest','wobble');void ball.getBoundingClientRect();ball.classList.add(key==='fit'?'rest':key==='small'?'wobble':'away');
   if(key==='fit')ui.done('오목한 자리가 유리등의 지름 10 cm에 꼭 맞아요. 수레가 흔들려도 굴러가지 않아요.');
   else ui.say(key==='flat'?'구에는 평평한 면이 없어서 판 위에서 굴러가 버려요.':'오목한 자리가 지름보다 좁아서 유리등이 얹혀 흔들려요.');}));
 }
 ui.controls.append(row);
}
// Choose a cover tall enough for the tip: the room needed is the height, not the slant.
function coverStep(ui){
 const spin=view(ui.stage,{camera:[0,1.3,7.4]}),unit=K.h/4,touch=dot('#c0533f',.12);let cover;
 spin.add(kon());spin.rotation.set(.18,.3,0);touch.position.y=K.h/2;
 const row=make('div','papers');
 for(const cm of [3,5]){
  const b=button('높이 '+cm+' cm 덮개',()=>{
   if(cover){spin.remove(cover);cover.geometry.dispose();}spin.remove(touch);
   const h=cm*unit;cover=new T.Mesh(new T.CylinderGeometry(K.r*1.08,K.r*1.08,h,40,1,true),mat('#bfd3c4',{transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}));
   // A cover that is too short rests on the tip instead of reaching the base.
   cover.position.y=cm<4?K.h/2-h/2:-K.h/2+h/2;spin.add(cover);for(const x of row.children)x.setAttribute('aria-pressed',x===b);
   if(cm<4){spin.add(touch);ui.say('덮개가 원뿔의 꼭짓점에 닿아요. 고깔의 높이 4 cm보다 낮아요. 다시 골라요.');}
   else ui.done('덮개 높이 5 cm는 고깔의 높이 4 cm보다 높아서 꼭짓점이 눌리지 않아요.');
   draw();});
  b.setAttribute('aria-pressed','false');row.append(b);
 }
 ui.controls.append(make('span','reading','고깔의 높이 4 cm · 모선 5 cm'),row);draw();
}

export const JOBS=[
 {name:'모모',gift:'벤치 곁 종이등',solid:'원기둥',stop:'r0',dest:'B',to:'벤치를 지키는 친구',risk:'구겨지지 않게 꼭 맞는 띠로 감싸요.',sealed:'종이등이 구겨지지 않게 꼭 맞는 띠로 감쌌어요.',
  request:'벤치가 어두워. 종이등이 찌그러지지 않게 감싸 줄래?',
  reply:'구겨진 데 없이 잘 왔어! 띠를 벗기고 벤치 옆에 켰어.',
  steps:[
   {title:'종이등을 돌려 평평한 면을 모두 톡 눌러요',run:tapStep({build:paintedLamp,paperLight:true,want:['top','bottom'],labels:['평평한 면','평평한 면'],wrong:{side:'여기는 굽은 면이에요. 평평한 면을 찾아요.'},found:'평평한 두 면이 원기둥의 밑면이에요. 밑면은 2개!'})},
   {title:'위의 면을 내려 아래 면과 겹쳐요',run:lidStep},
   {title:'두 밑면과 만나는 굽은 면을 톡 눌러요',run:tapStep({build:paintedLamp,want:['side'],labels:['굽은 면'],wrong:{top:'여기는 밑면이에요. 굽은 면을 찾아요.',bottom:'여기는 밑면이에요. 굽은 면을 찾아요.'},found:'두 밑면과 만나는 굽은 면이 옆면이에요.'})},
   {title:'자를 움직여 종이등의 높이를 재요',run:rulerStep({solid:cylGhost,fixed:[0,-C.h/2],moving:[0,C.h/2],span:.3,start:22,heightCm:8,goal:v=>Math.hypot(8,v/10).toFixed(1)==='8.0',ask:'이 길이를 높이로 적기',right:'두 밑면 사이의 거리 8 cm가 원기둥의 높이예요.',slant:()=>'자가 비스듬해요. 길이가 가장 짧아지게 움직여요.'})},
   {title:'밑면을 한 바퀴 굴려 포장 띠의 가로를 정해요',run:rollStep},
   {title:'밑면 두 장을 붙일 자리를 골라요',run:netStep},
   {title:'종이를 돌려 종이등을 감싸요',run:wrapStep({gift:paintedLamp,paper:'rect',r:C.r,h:C.h,right:'직사각형 종이를 한 바퀴 돌리면 원기둥이 돼요.'})},
   {title:'리본을 골라 묶어요',run:ribbonStep(0)}]},
 {name:'단단',gift:'안내등 비가림 고깔',solid:'원뿔',stop:'r1',dest:'B',to:'안내등을 돌보는 친구',risk:'빗물을 막는 뾰족한 끝이 눌리지 않게 싸요.',sealed:'고깔 끝이 눌리지 않게 높은 덮개로 쌌어요.',
  request:'안내등에 빗물이 들어가. 뾰족한 끝을 지켜 줄래?',
  reply:'고깔을 씌웠더니 이젠 빗물이 안으로 안 들어가.',
  steps:[
   {title:'고깔을 돌려 평평한 면을 톡 눌러요',run:tapStep({build:kon,want:['bottom'],labels:['평평한 면'],wrong:{side:'여기는 굽은 면이에요. 돌려서 평평한 면을 찾아요.',apex:'여기는 뾰족한 점이에요. 평평한 면을 찾아요.'},found:'평평한 면이 원뿔의 밑면이에요. 원뿔의 밑면은 1개!'})},
   {title:'뾰족한 부분의 점을 톡 눌러요',run:tapStep({build:kon,want:['apex'],labels:['뾰족한 점'],wrong:{side:'조금 더 위쪽, 가장 뾰족한 끝을 눌러요.',bottom:'여기는 밑면이에요. 뾰족한 곳을 찾아요.'},found:'뾰족한 부분의 점이 원뿔의 꼭짓점이에요.'})},
   {title:'옆을 둘러싼 굽은 면을 톡 눌러요',run:tapStep({build:kon,want:['side'],labels:['굽은 면'],wrong:{bottom:'여기는 밑면이에요. 굽은 면을 찾아요.',apex:'여기는 원뿔의 꼭짓점이에요. 그 아래 굽은 면을 눌러요.'},found:'옆을 둘러싼 굽은 면이 원뿔의 옆면이에요.'})},
   {title:'자를 움직여 고깔의 높이를 재요',run:rulerStep({solid:konGhost,fixed:[0,K.h/2],moving:[0,-K.h/2],span:.4,start:20,heightCm:4,goal:v=>Math.hypot(4,v/10).toFixed(1)==='4.0',ask:'이 길이를 높이로 적기',right:'원뿔의 꼭짓점과 밑면 사이의 거리 4 cm가 높이예요.',slant:()=>'자가 비스듬해요. 꼭짓점에서 밑면에 수직으로 세워요.'})},
   {title:'자의 끝을 밑면의 둘레에 대요',run:rulerStep({solid:konGhost,fixed:[0,K.h/2],moving:[0,-K.h/2],span:.4,start:0,heightCm:4,goal:v=>Math.abs(v)===30,ask:'이 선분을 모선으로 적기',right:'원뿔의 꼭짓점과 밑면의 둘레의 한 점을 이은 선분이 모선이에요. 모선 5 cm는 높이 4 cm보다 길어요.',slant:v=>v===0?'이건 높이예요. 자의 끝을 밑면의 둘레까지 옮겨요.':'자의 끝이 밑면의 둘레에 닿을 때까지 옮겨요.'})},
   {title:'꼭짓점이 눌리지 않는 덮개를 골라요',run:coverStep},
   {title:'종이를 돌려 고깔을 감싸요',run:wrapStep({gift:kon,paper:'tri',r:K.r,h:K.h,right:'직각삼각형 종이를 한 바퀴 돌리면 원뿔이 돼요.'})},
   {title:'리본을 골라 묶어요',run:ribbonStep(1)}]},
 {name:'여울',gift:'난간 곁 유리등',solid:'구',stop:'r2',dest:'C',to:'난간을 지키는 친구',risk:'굴러가지 않게 받침으로 잡아요.',sealed:'유리등이 굴러가지 않게 꼭 맞는 받침으로 잡았어요.',
  request:'유리등이 자꾸 굴러. 받침으로 잡아 줄래?',
  reply:'받침 위에서 흔들리지 않아. 밤길이 밝아졌어!',
  steps:[
   {title:'유리등을 여러 방향으로 밀어 굴려요',run:rollBallStep},
   {title:'유리등을 돌리며 평평한 면을 찾아 눌러요',run:flatStep},
   {title:'세 선물을 앞·위·옆에서 봐요',run:viewsStep},
   {title:'구의 중심에서 겉면까지 길이를 세 번 재요',run:radiusStep},
   {title:'지름에 맞는 받침을 골라요',run:standStep},
   {title:'종이를 돌려 유리등을 감싸요',run:wrapStep({gift:()=>sphere(S.r,dottedSkin('#f2b84e','#fff3c4')),paper:'half',r:S.r,h:S.r*2,right:'반원 모양 종이를 한 바퀴 돌리면 구가 돼요.'})},
   {title:'리본을 골라 묶어요',run:ribbonStep(2)}]}
];
// What the notebook shows once a parcel is sealed.
export const NOTES=[
 ['원기둥','밑면 2개 (평행하고 합동인 원)','옆면은 굽은 면 · 높이는 두 밑면 사이의 거리','전개도: 원 2개 + 직사각형 · 옆면의 가로 = 밑면의 둘레'],
 ['원뿔','밑면 1개 (원)','옆면은 굽은 면 · 원뿔의 꼭짓점 · 모선 · 높이','모선은 높이보다 길어요'],
 ['구','굽은 면으로만 이루어짐','구의 중심 · 구의 반지름 · 구의 지름','어느 방향에서 보아도 원']
];
