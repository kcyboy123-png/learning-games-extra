import {renderWav} from './audio-export.mjs?v=20261208-tablet5';

// Retain one local preview only. Compare content because undo, import and
// the accompaniment toggle can all change what the same title sounds like.
let lastPreview=null;

export function useDevicePlayer(){
  const ua=navigator.userAgent;
  return matchMedia('(any-pointer: coarse)').matches||
    (/iPad|iPhone|iPod|Android/.test(ua))||
    (navigator.maxTouchPoints>1&&/Macintosh/.test(ua));
}

export function openDevicePlayer(song,player,volume,onClose){
  const dialog=document.createElement('dialog'),audio=new Audio();
  const key=JSON.stringify([song,volume]);
  if(lastPreview?.key!==key)lastPreview=null;
  dialog.className='dialog device-listen';
  dialog.setAttribute('aria-labelledby','device-listen-title');
  dialog.innerHTML='<h2 id="device-listen-title">전체 듣기</h2><p role="status">합주 소리 준비 중…</p>'+
    '<div class="dialog-actions"><button type="button" class="primary" data-device-play disabled>▶ 재생</button>'+
    '<button type="button" data-device-alternate hidden>다른 방식으로 듣기</button>'+
    '<button type="button" data-device-close>닫기</button></div>';
  const status=dialog.querySelector('[role=status]'),button=dialog.querySelector('[data-device-play]');
  const alternate=dialog.querySelector('[data-device-alternate]');
  audio.preload='auto';
  audio.setAttribute('playsinline','');
  dialog.append(audio);
  let closed=false,mode='loading',url,controller,deadline,watch,slow,attempt=0;
  const originalInterrupt=player.onInterrupt;
  function clearTimers(){
    clearTimeout(deadline);clearTimeout(slow);clearTimeout(watch);
  }
  function releaseMedia(){
    audio.onplaying=audio.onended=audio.onpause=audio.onerror=null;
    if(url){
      audio.pause();
      audio.removeAttribute('src');audio.load();
      URL.revokeObjectURL(url);url=null;
    }
  }
  function dismiss(){
    if(closed)return;
    closed=true;attempt++;
    clearTimers();controller?.abort();releaseMedia();
    player.onInterrupt=originalInterrupt;
    if(mode==='live'||mode==='starting')player.stop();
    dialog.remove();onClose();
  }
  function offerLive(message){
    if(closed)return;
    ++attempt;clearTimers();controller?.abort();releaseMedia();
    mode='fallback';
    status.textContent=message+' 준비되지 않은 악기는 기본 소리로 들려요.';
    button.disabled=false;button.textContent='▶ 바로 듣기';
    alternate.hidden=false;alternate.textContent='원음 다시 준비';
  }
  // Keep the rescue path on a fresh tap. A delayed auto-play can lose its
  // user gesture on mobile, or start a second take after the dialog closes.
  async function startLive(){
    const id=++attempt;
    clearTimers();controller?.abort();releaseMedia();
    mode='starting';button.disabled=true;alternate.hidden=true;
    status.textContent='합주 소리 준비 중…';
    const interrupted=()=>{
      if(closed||id!==attempt)return;
      player.stop();offerLive('재생이 멈췄어요. 기기의 소리 설정을 확인해 주세요.');
    };
    player.onInterrupt=interrupted;
    try{
      const ok=await player.play(song,{availableOnly:true,onEnd:()=>{
        if(closed||id!==attempt)return;
        clearTimers();mode='fallback';button.disabled=false;button.textContent='▶ 다시 듣기';
        status.textContent='연주가 끝났어요.';alternate.hidden=false;alternate.textContent='원음 다시 준비';
      }});
      if(closed||id!==attempt)return;
      if(!ok)return interrupted();
      mode='live';button.disabled=false;button.textContent='■ 멈추기';
      status.textContent='바로 듣기로 연주하고 있어요.';
      let position=player.context.currentTime;
      function check(){
        if(closed||id!==attempt||mode!=='live')return;
        if(player.context.currentTime<=position)return interrupted();
        position=player.context.currentTime;
        watch=setTimeout(check,2200);
      }
      watch=setTimeout(check,2200);
    }catch{interrupted();}
  }
  function playMedia(){
    const id=++attempt;
    if(!audio.paused){
      clearTimeout(watch);audio.pause();return;
    }
    audio.muted=false;
    if(audio.ended)audio.currentTime=0;
    status.textContent='재생을 시작하고 있어요…';
    const failed=()=>{
      if(!closed&&id===attempt&&mode==='media')offerLive('기기에서 재생을 시작하지 못했어요.');
    };
    let position=audio.currentTime;
    function check(){
      if(closed||id!==attempt||mode!=='media'||audio.ended)return;
      if(audio.currentTime<=position+.01)return failed();
      position=audio.currentTime;
      watch=setTimeout(check,3000);
    }
    watch=setTimeout(check,3000);
    try{Promise.resolve(audio.play()).catch(failed);}catch{failed();}
  }
  async function prepare(){
    const id=++attempt;
    player.onInterrupt=originalInterrupt;
    clearTimers();controller?.abort();releaseMedia();
    controller=new AbortController();
    mode='loading';status.textContent='합주 소리 준비 중…';
    button.disabled=true;button.textContent='▶ 재생';alternate.hidden=true;
    alternate.textContent='다른 방식으로 듣기';
    slow=setTimeout(()=>{
      status.textContent='합주 소리 준비 중… 오래 걸리면 기본 소리로 먼저 들어 보세요.';
      alternate.textContent='기본 소리로 듣기';alternate.hidden=false;
    },4500);
    deadline=setTimeout(()=>offerLive('소리 준비가 오래 걸리고 있어요.'),30000);
    try{
      const blob=lastPreview?.blob||await renderWav(song,controller.signal,{source:player,volume});
      if(closed||attempt!==id)return;
      clearTimers();
      lastPreview={key,blob};
      url=URL.createObjectURL(blob);
      mode='media';
      audio.onerror=()=>{if(mode==='media'&&!closed)offerLive('기기에서 음악 파일을 열지 못했어요.');};
      audio.onplaying=()=>{
        if(audio.paused)return;
        button.textContent='Ⅱ 일시 정지';status.textContent='재생 중이에요.';
        alternate.hidden=false;
      };
      audio.onpause=()=>{
        if(!audio.paused||audio.ended)return;
        clearTimeout(watch);button.textContent='▶ 재생';status.textContent='재생을 눌러 이어서 들어요.';
      };
      audio.onended=()=>{clearTimeout(watch);button.textContent='▶ 다시 듣기';status.textContent='연주가 끝났어요.';};
      audio.src=url;
      button.disabled=false;alternate.hidden=true;alternate.textContent='다른 방식으로 듣기';
      status.textContent='준비됐어요. 재생을 눌러 주세요.';
      button.focus({preventScroll:true});
    }catch{
      if(!closed&&attempt===id)offerLive('원음으로 합주를 준비하지 못했어요.');
    }
  }
  button.onclick=()=>{
    if(mode==='media')playMedia();
    else if(mode==='fallback')void startLive();
    else if(mode==='live'){player.stop();offerLive('연주를 멈췄어요.');}
  };
  alternate.onclick=()=>{
    if(mode==='fallback'){lastPreview=null;void prepare();}
    else void startLive();
  };
  dialog.addEventListener('close',dismiss);
  dialog.querySelector('[data-device-close]').onclick=dismiss;
  document.body.append(dialog);dialog.showModal();
  void prepare();
  return dismiss;
}
