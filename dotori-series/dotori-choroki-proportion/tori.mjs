import * as T from '../dotori-choroki-claude/lib/three.module.min.js';
import {button,make} from '../dotori-choroki-claude/choroki.mjs';

const sides=['따뜻한빛','달빛'];
const inks=['#eb9a48','#a9d7f0'];
const marks=['✦','☾'];
const portrait='../dotori-tripo-cast/models-preview/tori.webp';
const matches=value=>value?.left===12&&value.right===18&&value.total===30;
const lampShapes=[
 'M8 1.1 9.9 5.8 14.9 8 9.9 10.1 8 14.9 6.1 10.1 1.1 8 6.1 5.8Z',
 'M11 1.9a6.45 6.45 0 1 0 3.3 10.7A5.3 5.3 0 0 1 11 1.9Z'
];
const lanterns=(amount,side)=>Array.from({length:amount},()=>{
 const shell=make('span','paper-lantern');
 shell.innerHTML='<svg viewBox="0 0 16 16" focusable="false"><path d="'+lampShapes[side]+'"/></svg>';
 return shell;
});
const countRow=(amount,side)=>{
 const row=make('span','lantern-run side-'+side);
 row.setAttribute('aria-hidden','true');
 row.append(...lanterns(amount,side));
 return row;
};

function lanternPattern(label,left,right){
 const reference=make('div','lantern-reference');
 reference.append(make('strong','',label),countRow(left,0),countRow(right,1));
 return reference;
}

function sameRatio(ui){
 const reference=lanternPattern('견본 2 : 3',2,3);
 const options=make('div','lantern-options');
 const picked=[0,1,2].includes(ui.saved.pick)?ui.saved.pick:null;
 const choices=[[4,5],[4,6],[6,4]].map(([left,right],index)=>{
  const control=button(`${left} : ${right}`,()=>{
   ui.revise({pick:index},'고른 등불의 비를 확인해요.');
   choices.forEach((option,i)=>option.setAttribute('aria-pressed',String(i===index)));
   verify.disabled=false;
  });
  control.append(countRow(left,0),countRow(right,1));
  control.setAttribute('aria-label',`${left} : ${right}`);
  control.setAttribute('aria-pressed',String(index===picked));
  options.append(control);
  return control;
 });
 const verify=button('비 확인',()=>{
  if(ui.saved.pick===1){ui.done('2개와 3개를 각각 두 배로 늘렸어요.');return;}
  ui.say('견본의 두 줄이 같은 배수로 늘었는지 비교해요.');
 },true);
 verify.disabled=picked===null;
 ui.stage.append(reference,options);
 ui.say(picked===null?'견본과 같은 비의 등불 카드를 골라요.':'고른 등불의 비를 확인해요.');
 ui.controls.append(verify);
 if(picked===1&&ui.saved.done)ui.done('같은 비를 찾았어요.');
}

function equation(ui){
 const field=make('input');
 field.type='text';field.inputMode='numeric';field.maxLength=2;
 field.setAttribute('aria-label','빈칸에 들어갈 등불 수');
 field.value=typeof ui.saved.value==='string'?ui.saved.value:'';
 const prompt=make('label','lantern-equation','2 : 3 = 8 : ');
 prompt.append(field);
 ui.stage.append(lanternPattern('고른 카드 4 : 6',4,6),prompt);
 const verify=()=>{
  if(field.value==='12'){ui.done('2와 3을 같은 배수로 늘렸어요. 이제 다리 양쪽의 등불을 걸어요.');return;}
  ui.say('2에서 8이 될 때 몇 배인지 살펴봐요.');
 };
 field.addEventListener('input',()=>{
  field.value=field.value.replace(/\D/g,'');
  ui.revise({value:field.value},'빈칸의 수를 확인해요.');
 });
 field.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();verify();}});
 ui.controls.append(button('비례식 확인',verify,true));
 if(field.value)ui.say('입력한 수를 확인해요.');
 if(field.value==='12'&&ui.saved.done)ui.done('비례식을 완성했어요.');
}

function distribute(ui){
 const amounts=Array.isArray(ui.saved.amounts)&&ui.saved.amounts.length===2&&ui.saved.amounts.every(n=>Number.isInteger(n)&&n>=0)&&ui.saved.amounts[0]+ui.saved.amounts[1]<=30?[...ui.saved.amounts]:[0,0];
 const remaining=make('output','lantern-supply');
 remaining.setAttribute('aria-live','polite');
 const lanes=make('div','lantern-options');
 const displays=[];
 const adjust=(side,delta)=>{
  if((delta>0&&amounts[0]+amounts[1]===30)||(delta<0&&amounts[side]===0))return;
  amounts[side]+=delta;
  ui.revise({amounts:[...amounts]},'등불을 양쪽에 나눠 걸어요.');
  paint();
 };
 for(const [side,name] of sides.entries()){
  const lane=make('section','lantern-lane side-'+side);
  const caption=make('strong');
  const lights=make('span','lantern-run');
  lights.setAttribute('aria-hidden','true');
  const add=button(name+' 걸기',()=>adjust(side,1),true);
  add.classList.add('primary');
  const remove=button(name+' 내리기',()=>adjust(side,-1));
  lane.append(caption,lights,add,remove);lanes.append(lane);
  displays.push({caption,lights,add,remove});
 }
 function paint(){
  const rest=30-amounts[0]-amounts[1];
  remaining.textContent=`남은 등불 ${rest}개`;
  for(const [side,{caption,lights,add,remove}] of displays.entries()){
   caption.textContent=`${sides[side]} · ${amounts[side]}개`;
   lights.replaceChildren(...lanterns(amounts[side],side));
   add.disabled=rest===0;remove.disabled=amounts[side]===0;
  }
 }
 const verify=()=>{
  if(amounts[0]===12&&amounts[1]===18){ui.done('12 : 18은 2 : 3과 같아요. 다리에 불을 밝혀요.');return;}
  ui.say(amounts[0]+amounts[1]<30?'남은 등불을 모두 걸어요.':'견본처럼 따뜻한빛 두 개에 달빛 세 개가 짝을 이루는지 살펴봐요.');
 };
 ui.stage.append(lanternPattern('등불을 거는 비 2 : 3',2,3),remaining,lanes);
 ui.controls.append(button('배분 확인',verify,true));
 paint();
 if(ui.saved.done)verify();
}

function draw(result){
 const card=Object.assign(document.createElement('canvas'),{width:740,height:370});
 const ctx=card.getContext('2d');
 ctx.fillStyle='#263c49';ctx.fillRect(0,0,740,370);
 ctx.fillStyle='#ffedd2';ctx.font='bold 32px sans-serif';ctx.fillText('토리의 등불 다리',44,60);
 for(const [side,count] of [result.left,result.right].entries()){
  const y=150+side*112;
  ctx.fillStyle='#f4e6cb';ctx.font='24px sans-serif';ctx.fillText(`${sides[side]} ${count}개`,44,y-28);
  ctx.fillStyle=inks[side];ctx.font='24px sans-serif';
  for(let i=0;i<count;i++)ctx.fillText(marks[side],46+i*35,y+16);
 }
 return {card,counts:[result.left,result.right]};
}

function createExhibit(world,[x,z]){
 const group=new T.Group();group.name='tori-lantern-bridge';group.position.set(x,.15,z);group.visible=false;
 world.scene.add(group);
 const railGeometry=new T.BoxGeometry(3.9,.09,.09);
 const postGeometry=new T.BoxGeometry(.12,.84,.12);
 const railMaterial=new T.MeshLambertMaterial({color:'#8b6449'});
 const bulbGeometry=new T.SphereGeometry(.078,8,6);
 const bulbs=inks.map((ink,side)=>{
  const rail=new T.Mesh(railGeometry,railMaterial);
  rail.position.set(0,.75,side*.8);group.add(rail);
  for(const end of [-1.87,1.87]){
   const post=new T.Mesh(postGeometry,railMaterial);
   post.position.set(end,.39,side*.8);group.add(post);
  }
  const set=new T.InstancedMesh(bulbGeometry,new T.MeshBasicMaterial({color:ink}),30);
  group.add(set);return set;
 });
 return {
  group,
  get visible(){return group.visible;},
  show(value){group.visible=value;},
  pop(){group.visible=true;},
  paint({counts}){
   const matrix=new T.Matrix4();
   counts.forEach((count,side)=>{
    bulbs[side].count=count;
    for(let i=0;i<count;i++)bulbs[side].setMatrixAt(i,matrix.makeTranslation(-1.8+i*3.6/(count-1),.59,side*.8));
    bulbs[side].instanceMatrix.needsUpdate=true;
    bulbs[side].computeBoundingSphere();
   });
  }
 };
}

function prepareScene(scene){
 const point=scene.point('r5');
 const resident=scene.world.people.find(person=>Math.hypot(person.g.position.x-point.x+1.4,person.g.position.z-point.z)<.25);
 if(!resident)return;
 new T.TextureLoader().load(portrait,texture=>{
  texture.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,alphaTest:.2,depthWrite:false}));
  sprite.name='tori-resident';sprite.center.set(.5,.045);
  sprite.scale.set(2.1*texture.image.width/texture.image.height,2.1,1);
  for(const child of resident.g.children)if(child.name!=='actor-ground-shadow')child.visible=false;
  resident.g.add(sprite);
 });
}

export default {
 resumeFirstStep:true,
 key:'dotori-choroki-tori-village:v1',unit:'6-2 비례식과 비례배분',title:'토리의 노을빛 등불 다리',
 resident:'토리',portrait:'../dotori-choroki-proportion/assets/badge-tori.webp',home:'r5',homeName:'토리의 다리 입구',
 object:'두 색의 등불이 빛나는 다리',askImage:'../dotori-choroki-proportion/assets/tori-bridge-request-v2.webp',deskImage:'../dotori-choroki-proportion/assets/lantern-desk-bg.webp',rewardImage:'../dotori-choroki-proportion/assets/reward-lantern-bridge.webp',rewardAlt:'두 줄 등불이 켜진 강가 다리를 토리와 초록이가 바라보는 장면',
 request:'다리 양쪽에 등불을 2 : 3으로 나눠 달아 줄래?',
 workTitle:'다리에 걸 등불을 나눠요',workPlace:'등불 작업대',sealButton:'등불 걸기 완료',
 sealed:'따뜻한빛 12개와 달빛 18개가 준비됐어요.',
 steps:[{title:'견본과 같은 비를 골라요',run:sameRatio},{title:'비례식의 빈칸을 채워요',run:equation},{title:'등불 30개를 2 : 3으로 나눠 걸어요',run:distribute}],
 showTitle:'강가 다리에 두 줄 등불이 켜졌어요',helper:{name:'토리',portrait:'../dotori-choroki-proportion/assets/badge-tori.webp',line:'두 빛이 같은 비로 이어져 다리가 환해졌어!'},
 reply:'덕분에 오늘도 다리를 밝힐 수 있어.',chorokiReply:'모두 다섯 몫이어서 한 몫에 등불이 여섯 개였어.',
 doneTitle:'노을빛 등불 다리를 완성했어요',resultAlt:'따뜻한빛 등불 12개와 달빛 등불 18개',
 notes:['비의 두 수에 0이 아닌 같은 수를 곱해도 비율은 같아요.','전체를 비의 두 항의 합으로 나누면 한 몫의 양을 구할 수 있어요.'],
 result:work=>({left:work[2]?.amounts?.[0],right:work[2]?.amounts?.[1],total:30}),check:matches,
 draw,createExhibit,prepareScene,exhibitSpot:[8.9,16.9],exhibitKind:'lanterns',landscape:[]
};
