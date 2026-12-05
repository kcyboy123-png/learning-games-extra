// Photo controls render only when changed; the simulation loop rests until closing.
const photoRatios = { post: [4, 5], wide: [16, 9] };
export function createPhotoMode({world:w,getState,getTime,name,notify}){
 const dialog=document.createElement('dialog');dialog.className='photo-mode';dialog.setAttribute('aria-label','마을 사진관');
 dialog.innerHTML=`<header class="photo-top"><div><b>우리 마을 사진관</b></div><button data-close>촬영 마치기 ×</button></header><div class="photo-frame" aria-hidden="true"></div><section class="photo-tools"><div class="photo-presets" role="group" aria-label="사진 구도"><button data-pose="rabbit">토끼와 함께</button><button data-pose="wide">마을 전경</button><button data-pose="lane">골목 풍경</button><button data-pose="dokdo">독도 풍경</button></div><div class="photo-adjust"><button data-turn="-1" aria-label="왼쪽으로 돌리기">↶</button><label>확대 <input aria-label="사진 확대" type="range" min="0.35" max="2.4" step="0.05" value="1.4"></label><button data-turn="1" aria-label="오른쪽으로 돌리기">↷</button><label><input type="checkbox" checked>마을 이름</label><button data-shutter class="photo-shutter">📷 사진 저장</button></div><div class="photo-ratios" role="group" aria-label="저장 비율"><button type="button" data-ratio="original" aria-pressed="true">원본</button><button type="button" data-ratio="post" aria-pressed="false">게시물 4:5</button><button type="button" data-ratio="wide" aria-pressed="false">가로 16:9</button></div><p role="status" class="photo-status"></p></section>`;
 document.body.append(dialog);let saved=null,active=false,frameRequest=0,ratio="original";
 const status=dialog.querySelector('.photo-status'),zoom=dialog.querySelector('input[type=range]');
 const frame=dialog.querySelector('.photo-frame'),header=dialog.querySelector('.photo-top'),tools=dialog.querySelector('.photo-tools');
 function captureBounds(){
  const {width,height}=w.canvas;
  const aspect=photoRatios[ratio];
  if(!aspect)return {x:0,y:0,width,height};
  const rect=w.canvas.getBoundingClientRect(),scaleX=width/rect.width,scaleY=height/rect.height;
  const top=Math.max(0,Math.ceil((header.getBoundingClientRect().bottom+8-rect.top)*scaleY));
  const bottom=Math.min(height,Math.floor((tools.getBoundingClientRect().top-8-rect.top)*scaleY));
  const [columns,rows]=aspect;
  const units=Math.floor(Math.min((width-16*scaleX)/columns,(bottom-top)/rows));
  if(units<1)return null;
  const cropWidth=columns*units,cropHeight=rows*units;
  return {x:Math.round((width-cropWidth)/2),y:top+Math.round((bottom-top-cropHeight)/2),width:cropWidth,height:cropHeight};
 }
 function updateFrame(){
  const crop=captureBounds();
  frame.hidden=ratio==='original'||!crop;
  if(frame.hidden)return;
  const rect=w.canvas.getBoundingClientRect(),origin=dialog.getBoundingClientRect();
  const xScale=rect.width/w.canvas.width,yScale=rect.height/w.canvas.height;
  frame.style.left=(rect.left-origin.left+crop.x*xScale)+'px';
  frame.style.top=(rect.top-origin.top+crop.y*yScale)+'px';
  frame.style.width=crop.width*xScale+'px';
  frame.style.height=crop.height*yScale+'px';
 }
 function selectRatio(value){
  ratio=value;
  for(const b of dialog.querySelectorAll('[data-ratio]'))b.setAttribute('aria-pressed',String(b.dataset.ratio===ratio));
  status.textContent=ratio==='original'?'게임 화면 전체를 저장해요.':'테두리 안쪽을 저장해요.';
  updateFrame();
 }
 for(const b of dialog.querySelectorAll('[data-ratio]'))b.onclick=()=>selectRatio(b.dataset.ratio);
 function render(){if(frameRequest){cancelAnimationFrame(frameRequest);frameRequest=0;}w.paused=true;w.frame(0,getTime(),false);}
 function scheduleRender(){if(!frameRequest)frameRequest=requestAnimationFrame(()=>{frameRequest=0;if(active)render();});}
 function preset(kind){const p=w.player.g.position;w.center.copy(p);w.followPlayer=false;w.lookHeight=p.y+.55;w.cameraHeight=kind==='lane'?18:24;w.angle=.85;
  w.zoom=w.targetZoom=kind==='dokdo'?.35:kind==='wide'?.4:kind==='lane'?1.1:1.55;
  if(kind==='wide'){w.focus(9,9);w.lookHeight=.2;}if(kind==='dokdo'){w.focus(11,10);w.lookHeight=4;}
  zoom.value=w.zoom;for(const b of dialog.querySelectorAll('[data-pose]'))b.setAttribute('aria-pressed',String(b.dataset.pose===kind));render();
 }
 function close(){if(!active)return;active=false;w.center.copy(saved.center);for(const k of ['zoom','targetZoom','angle','cameraHeight','lookHeight','followPlayer','paused'])w[k]=saved[k];w.marker.visible=saved.marker;document.body.classList.remove('taking-photo');render();w.paused=saved.paused;dialog.close();saved.focus?.focus();}
 dialog.querySelector('[data-close]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 for(const b of dialog.querySelectorAll('[data-pose]'))b.onclick=()=>preset(b.dataset.pose);
 for(const b of dialog.querySelectorAll('[data-turn]'))b.onclick=()=>{w.angle+=Number(b.dataset.turn)*Math.PI/8;scheduleRender();};
 zoom.oninput=()=>{w.zoom=w.targetZoom=Number(zoom.value);for(const b of dialog.querySelectorAll('[data-pose]'))b.setAttribute('aria-pressed','false');scheduleRender();};
 dialog.querySelector('[data-shutter]').onclick=async()=>{const button=dialog.querySelector('[data-shutter]');button.disabled=true;try{
  render();const crop=captureBounds();if(!crop)throw Error('사진 공간이 좁아요. 원본 비율을 선택해 주세요.');
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  const renderer=w.renderer,ratioBefore=renderer.getPixelRatio(),rect=w.canvas.getBoundingClientRect();
  const bufferWidth=w.canvas.width,bufferHeight=w.canvas.height;
  const pixelBudget=Math.min(Math.sqrt(4200000/(rect.width*rect.height)),
   renderer.capabilities.maxTextureSize/Math.max(rect.width,rect.height),3);
  const density=ratio==='original'?ratioBefore:Math.max(ratioBefore,Math.min(pixelBudget,ratioBefore*1080/crop.width));
  try{
   if(density>ratioBefore){renderer.setPixelRatio(density);w.sunlight?.resize();render();}
   const scaleX=w.canvas.width/bufferWidth,scaleY=w.canvas.height/bufferHeight,aspect=photoRatios[ratio];
   const units=aspect?Math.floor(Math.min(crop.width*scaleX/aspect[0],crop.height*scaleY/aspect[1])):0;
   c.width=aspect?units*aspect[0]:crop.width;c.height=aspect?units*aspect[1]:crop.height;
   ctx.drawImage(w.canvas,crop.x*scaleX,crop.y*scaleY,crop.width*scaleX,crop.height*scaleY,0,0,c.width,c.height);
  }finally{
   if(density>ratioBefore){renderer.setPixelRatio(ratioBefore);w.sunlight?.resize();render();}
  }
  if(dialog.querySelector('input[type=checkbox]').checked){const size=Math.max(18,Math.round(c.width/48));ctx.font=`bold ${size}px sans-serif`;ctx.textBaseline='bottom';ctx.shadowColor='#172e40';ctx.shadowBlur=5;ctx.fillStyle='#fff9e9';ctx.fillText(name(),size,size+c.height-size*2);}
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('사진을 만들지 못했어요.');
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${name().replace(/[\\/:*?"<>|]/g,'')}-${getState().island==='mist'?'독도':'마을'}-${Date.now()}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  status.textContent=`사진을 저장했어요 · ${c.width} × ${c.height}px`;dialog.classList.remove('photo-flash');void dialog.offsetWidth;dialog.classList.add('photo-flash');
 }catch(e){status.textContent=e.message;notify(e.message);}finally{button.disabled=false;}};
 // World's earlier observer resizes first; redraw before paint so the cleared canvas never flashes.
 const canvasObserver=new ResizeObserver(()=>{if(active){render();updateFrame();}});
 canvasObserver.observe(w.canvas);
 new ResizeObserver(()=>{if(active)updateFrame();}).observe(tools);
 return {get active(){return active;},open(){if(active)return;saved={center:w.center.clone(),focus:document.activeElement,marker:w.marker.visible};for(const k of ['zoom','targetZoom','angle','cameraHeight','lookHeight','followPlayer','paused'])saved[k]=w[k];active=true;w.marker.visible=false;document.body.classList.add('taking-photo');dialog.querySelector('.photo-top b').textContent=getState().island==='mist'?'독도 사진관':'우리 마을 사진관';dialog.querySelector('[data-pose=lane]').textContent=getState().island==='mist'?'둘레길 풍경':'골목 풍경';dialog.querySelector('[data-pose=dokdo]').hidden=getState().island!=='mist';dialog.querySelector('[data-pose=wide]').hidden=getState().island==='mist';dialog.showModal();selectRatio('original');preset('rabbit');},close};
}
