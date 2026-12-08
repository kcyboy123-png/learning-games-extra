import {entryOpening} from './opening.mjs?v=postcard-20261206';
import {createPostSound} from './sound.mjs?v=gifts-math-final-20261119';
let soundStorage;try{soundStorage=localStorage;}catch{}
const openingSound=createPostSound(soundStorage);

// Show the film without waiting for the map's 3D dependency graph.
let ready=false;
const village=import('./post.mjs?v=net-perf-20261208').then(module=>{
  ready=true;return module;
}).catch(error=>{console.error('Village loading failed',error);return null;});
entryOpening(async()=>{
  let waiting;
  function showWaiting(){
    if(waiting)return waiting;
    waiting=document.createElement('dialog');
    waiting.className='entry-opening';
    waiting.setAttribute('aria-label','마을 연결');
    const label=document.createElement('strong');
    label.className='entry-title';label.textContent='마을로 가는 중…';
    waiting.append(label);document.body.append(waiting);waiting.showModal();
    waiting.addEventListener('cancel',e=>e.preventDefault());
    return waiting;
  }
  if(!ready)showWaiting();
  const module=await village;
  if(module){
    try {
      await module.startVillage();
      waiting?.remove();
      return;
    } catch(error) {
      console.error('Village startup failed',error);
    }
  }
  showWaiting().querySelector('strong').textContent='마을을 불러오지 못했어요';
  const retry=document.createElement('button');
  retry.className='entry-skip';retry.textContent='다시 연결';
  retry.onclick=()=>{retry.disabled=true;location.reload();};
  waiting.append(retry);retry.focus();
},openingSound);
