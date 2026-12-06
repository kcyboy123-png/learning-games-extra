const pages={knot:'tori-optional-practice.html',tea:'dongdong-optional-practice.html'};
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-practice-page]');
  if(!button || !Object.hasOwn(pages,button.dataset.practicePage))return;
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','선택 연습');
  Object.assign(dialog.style,{width:'min(840px,96vw)',height:'90dvh',padding:'12px',
    border:'0',borderRadius:'16px',background:'#18243d'});
  const close=document.createElement('button');
  close.type='button';
  close.textContent='연습 닫기';
  Object.assign(close.style,{minHeight:'44px',marginBottom:'8px',padding:'8px 16px'});
  const frame=document.createElement('iframe');
  frame.title='선택 연습 문제';
  frame.src=new URL(pages[button.dataset.practicePage],import.meta.url).href;
  Object.assign(frame.style,{display:'block',width:'100%',height:'calc(100% - 52px)',border:'0'});
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    dialog.remove();
    button.focus({preventScroll:true});
  },{once:true});
  dialog.append(close,frame);
  document.body.append(dialog);
  dialog.showModal();
  close.focus({preventScroll:true});
});
