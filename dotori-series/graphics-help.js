(() => {
  const portal='https://hanpan-classroom.kcyboy123.workers.dev/portal/';
  const waitingForVillage=document.currentScript.hasAttribute('data-village-frame');
  const original=HTMLCanvasElement.prototype.getContext;
  let panel, timer, failed, ready=false;
  function stop(){
    ready=true;
    clearTimeout(timer);clearTimeout(failed);
    if(HTMLCanvasElement.prototype.getContext===observe)HTMLCanvasElement.prototype.getContext=original;
    panel?.remove();
  }
  function show(){
    if(ready||panel||!document.body)return;
    panel=document.createElement('dialog');
    panel.id='graphics-help';
    panel.setAttribute('aria-labelledby','graphics-help-title');
    const backdrop=document.createElement('style');
    backdrop.textContent='#graphics-help::backdrop{background:#10212d}';
    
    panel.style.cssText='max-width:min(380px,86vw);padding:24px;border:1px solid #778f93;border-radius:16px;background:#142a36;color:white;font:16px/1.6 system-ui';
    panel.innerHTML='<h2 id="graphics-help-title">마을 화면을 열지 못했어요</h2><p>브라우저 그래픽 가속을 켜거나 Chrome·Edge에서 다시 열어 주세요.</p><button type="button">다시 시도</button> <a target="_top">단원 목록으로 이동</a>';
    const link=panel.querySelector('a');link.href=portal;
    for(const el of [link,panel.querySelector('button')])el.style.cssText='box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 12px;border:0;border-radius:9px;background:#e1f2ef;color:#133337;font:inherit;text-decoration:none';
    panel.querySelector('button').onclick=()=>location.reload();
    panel.oncancel=e=>e.preventDefault();
    panel.append(backdrop);document.body.append(panel);panel.showModal();
  }
  function observe(type,...args){
    const context=original.call(this,type,...args);
    if(['webgl','webgl2','experimental-webgl'].includes(type)){
      if(context && (this.isConnected || this.id))stop();
      else if(!context){clearTimeout(failed);failed=setTimeout(show,150)}
    }
    return context;
  }
  HTMLCanvasElement.prototype.getContext=observe;
  window.addEventListener('error',e=>{if(/Error creating WebGL context/i.test(e.message||''))show()});
  document.addEventListener('DOMContentLoaded',()=>{
    if(ready)return;
    if(waitingForVillage){
      // The entry is an HTML activity. Its 3D village has its own watchdog.
      const probe=document.createElement('canvas');
      const gl=original.call(probe,'webgl2')||original.call(probe,'webgl');
      if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();stop()}else show();
      return;
    }
    timer=setTimeout(show,8000);
  },{once:true});
})();
