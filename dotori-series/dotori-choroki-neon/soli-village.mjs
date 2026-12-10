import {button} from '../dotori-choroki-claude/choroki.mjs';
import {createShadeClothVillageHost, extractOverlapKeys, isValidShadeClothCompletion, readSourceState} from './shade-cloth-village-host.mjs';

const activityUrl = new URL('./shade-cloth.html', import.meta.url).href;

function openCloth({stage,saved,keep,done}) {
 if (isValidShadeClothCompletion(saved.source)) {
  stage.textContent = '두 겹 그늘을 만들었어요.';
  done('강가에서 그림을 살펴봐요.');
  return;
 }
 const openLabel = () => {
  const draft = readSourceState();
  return draft && draft.step !== 'intro' && !draft.completed ? '이어서 하기' : '햇빛천 펼치기';
 };
 const open = button(openLabel(), () => {
  const overlay = document.createElement('dialog');
  overlay.setAttribute('aria-label','솔이의 햇빛천 작업대');
  overlay.style.cssText = 'width:98vw;max-width:none;height:97dvh;max-height:none;padding:4px;overflow:hidden;background:#fbf5e6';
  const mount = document.createElement('div');
  mount.style.height = 'calc(100% - 44px)';
  mount.style.position = 'relative';
  const close = button('작업대 닫기', () => { if (overlay.open) overlay.close(); });
  close.style.cssText = 'min-height:44px;touch-action:manipulation';
  let touchStart;
  close.addEventListener('pointerdown', event => {
   if (event.pointerType === 'touch' && event.isPrimary) touchStart = event;
  });
  close.addEventListener('pointercancel', () => { touchStart = null; });
  close.addEventListener('pointerup', event => {
   const start = touchStart;
   touchStart = null;
   if (!start || start.pointerId !== event.pointerId || !overlay.open) return;
   if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 10) return;
   if (close.contains(document.elementFromPoint(event.clientX, event.clientY))) overlay.close();
  });
  const host = createShadeClothVillageHost({
   container:mount, iframeSrc:activityUrl,
   onComplete(record) {
    keep({source:record.source});
    stage.replaceChildren('두 겹 그늘을 만들었어요.');
    done('강가에서 그림을 살펴봐요.');
    overlay.close();
   }
  });
  overlay.append(close,mount);
  overlay.addEventListener('close', () => {
   host.cancel();
   overlay.remove();
   open.textContent = openLabel();
  }, {once:true});
  document.body.append(overlay);
  overlay.showModal();
  const frame = host.start();
  if (frame) frame.title = '햇빛천 겹치기';
 },true);
 stage.append(open);
}

function draw(result) {
 const canvas = Object.assign(document.createElement('canvas'),{width:450,height:630});
 const ctx = canvas.getContext('2d');
 ctx.fillStyle = '#fff1cb';
 ctx.fillRect(0,0,450,630);
 ctx.font = 'bold 30px sans-serif';
 ctx.textAlign = 'center';
 ctx.fillStyle = '#3e5844';
 ctx.fillText('솔이의 두 겹 햇빛천',225,58);
 const face = Object.assign(document.createElement('canvas'),{width:300,height:400});
 const fabric = face.getContext('2d');
 const light = Object.assign(document.createElement('canvas'),{width:300,height:400});
 const shade = light.getContext('2d');
 const selected = new Set(extractOverlapKeys(result));
 for (let row=0;row<4;row++) {
  for (let col=0;col<3;col++) {
   const overlap = selected.has(col+','+row);
   fabric.fillStyle = overlap ? '#436b68' :
    col<result.horizCols ? '#f0c96a' : row<result.vertRows ? '#a4c8b0' : '#fff1c8';
   fabric.fillRect(col*100,row*100,100,100);
   if (overlap) {
    shade.fillStyle = '#263d4277';
    shade.fillRect(col*100,row*100,100,100);
    shade.strokeStyle = '#e2f0ce79';
    shade.lineWidth = 2;
    shade.strokeRect(col*100+1,row*100+1,98,98);
   }
  }
 }
 for(let row=0;row<4;row++){
  for(let col=0;col<3;col++){
   fabric.strokeStyle=selected.has(col+','+row)?'#e9f1d5':'#657458';
   fabric.lineWidth=4;
   fabric.strokeRect(col*100+2,row*100+2,96,96);
  }
 }
 // Repeat the workbench's stitched corner on the finished fabric; the ground shadow stays untouched.
 const stitchX=result.horizCols*100, stitchY=result.vertRows*100;
 fabric.beginPath();
 fabric.moveTo(stitchX,stitchY-21);fabric.lineTo(stitchX,stitchY);fabric.lineTo(stitchX-21,stitchY);
 fabric.lineCap='round';fabric.lineJoin='round';
 fabric.strokeStyle='#35473d';fabric.lineWidth=11;fabric.stroke();
 fabric.strokeStyle='#fff4cc';fabric.lineWidth=5;fabric.stroke();
 // Keep the twelve cells square even on the finished portrait card.
 ctx.drawImage(face,69,96,312,416);
 ctx.fillStyle = '#fff9e9';
 ctx.beginPath();
 ctx.roundRect(63,535,324,72,18);
 ctx.fill();
 ctx.fillStyle = '#263d35';
 ctx.font = 'bold 52px sans-serif';
 ctx.fillText(result.num12+'/'+result.den12+' = '+result.numSimple+'/'+result.denSimple,225,590);
 return {face,card:canvas,light};
}

export default {
 key:'dotori-choroki-soli-village:v1',unit:'5-2 분수의 곱셈',title:'솔이의 두 겹 햇빛천',
 resident:'솔이',portrait:'../dotori-choroki-neon/assets/badge-soli.webp',home:'r3',homeName:'솔이의 집 앞',
 homeApproach:[0,1.4],
 object:'햇빛에 바랜 그림',risk:'그림 앞에 천 두 장을 겹쳐요.',
 askImage:'../dotori-choroki-neon/assets/suncloth-request-v2.webp',rewardImage:'../dotori-choroki-neon/assets/reward-suncloth.webp',rewardAlt:'두 겹 햇빛천이 걸린 창으로 노을빛이 들고 솔이와 초록이가 바라보는 장면',
 objectArt:'<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="10" y="10" width="80" height="80" rx="8" fill="#eed69c"/><path d="M20 74 43 47l12 14 15-20 13 33Z" fill="#85a88a"/><circle cx="34" cy="32" r="9" fill="#fff8db"/></svg>',
 request:'그림이 햇빛에 바랬어. 천 두 장으로 그늘을 만들어 줄래?',chorokiLine:'두 천이 겹치는 자리를 찾아볼게!',
 workTitle:'두 겹 그늘을 만들어요',workPlace:'햇빛천 작업대',sealButton:'그늘 완성하기',
 sealed:'두 천이 겹치는 자리에 그늘을 만들었어요.',
 steps:[{title:'햇빛천을 겹쳐요',run:openCloth}],
 showTitle:'창에 만든 그늘을 살펴봐요',
 helper:{name:'초록이',portrait:'assets/badge-choroki.webp',line:'두 겹이 된 여섯 칸은 창 전체의 반이야.'},
 reply:'이제 그림 앞에 그늘이 생겼어. 고마워!',chorokiReply:'두 천이 겹친 곳만 셌어!',
 doneTitle:'솔이의 햇빛천을 완성했어요',resultAlt:'두 천이 겹친 여섯 칸이 전체 열두 칸의 절반인 결과',
 notes:['창 전체를 1로 봐요.','두 천이 겹친 6칸은 전체 12칸의 절반이에요.'],
 exhibitKind:'shade',exhibitSpot:[8.2,16.2],
 landscape:[['hydrangea',8.6,20.9,.65,.33],['daisy',13.1,4.8,.52]],
 result:work=>work[0]?.source,check:isValidShadeClothCompletion,draw,
};
