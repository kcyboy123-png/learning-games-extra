import {button,make} from './widgets.mjs';
import {glow} from './decor.mjs';

export function createYardCare(world,yard,words,chime,end,key,npc,companion){
 const layer=make('section','yard-care');
 layer.hidden=true;
 layer.setAttribute('aria-label',words.title);
 const header=make('div','yard-care-status');
 const title=make('strong','',words.title);
 const status=make('span','',words.start);
 const feedback=make('div','yard-care-feedback');
 feedback.setAttribute('role','status');
 feedback.setAttribute('aria-atomic','true');
 const reply=make('div','yard-care-reply');
 reply.hidden=true;
 const portrait=make('img');
 portrait.src=npc.portrait;
 portrait.alt='';
 const speech=make('div');
 const line=make('span');
 speech.append(make('strong','yard-care-speaker',npc.name),line);
 reply.append(portrait,speech);
 feedback.append(status,reply);
 header.append(title,feedback);
 const exit=button('돌보기 마치기',close);
 const restart=button('돌보기 다시 시작',reset);
 const actions=make('div','yard-care-actions');
 actions.append(restart,exit);
 layer.append(header,actions);
 document.body.append(layer);
 let sites=null,targets=[],checked=new Set(),flash,timer,saveFailed=false,replyIndex;

 function read(){
  try{
   const raw=JSON.parse(localStorage.getItem(key));
   if(!Array.isArray(raw))return new Set();
   return new Set(sites.filter(site=>raw.includes(site.id)).map(site=>site.id));
  }catch{return checked;}
 }

 function save(){
  try{localStorage.setItem(key,JSON.stringify([...checked]));saveFailed=false;}
  catch{saveFailed=true;}
 }

 function update(hit){
  yard.showCare(checked,hit);
  for(const {id,control,icon} of targets){
   const done=checked.has(id);
   control.disabled=done;
   control.classList.toggle('cared',done);
   icon.textContent=done?'✓':words.symbol;
  }
  restart.hidden=checked.size===0;
  const text=checked.size===sites.length?words.done:checked.size?checked.size+'/'+sites.length+' · '+words.next:words.start;
  status.hidden=!reply.hidden&&!saveFailed;
  status.textContent=saveFailed?text+' (저장할 수 없어요.)':text;
 }

 function restore(){
  if(!sites)sites=yard.careSites();
  if(!saveFailed)checked=read();
  if(checked.size===sites.length)replyIndex??=1;
  else if(!reply.hidden){
   reply.hidden=true;
   companion.reset();
  }
  update();
 }

 function hitSite(id,point,control){
  if(!saveFailed)checked=read();
  if(checked.has(id)){update();return;}
  checked.add(id);
  save();
  if(checked.size===sites.length){
   const index=replyIndex??0;
   line.textContent=words.replies[index];
   replyIndex=(index+1)%words.replies.length;
   reply.hidden=false;
   companion.react(sites);
  }
  update(id);
  const spark=make('i','yard-care-spark',words.symbol);
  spark.setAttribute('aria-hidden','true');
  control.append(spark);
  if(!flash){flash=glow(1.1,.82);world.scene.add(flash);}
  flash.position.set(point.x,Math.max(.16,point.y-.35),point.z);
  flash.userData.set(true,.9);
  clearTimeout(timer);
  timer=setTimeout(()=>flash.userData.set(false,0),530);
  chime();
 }

 function open(){
  targets.forEach(({control})=>control.remove());
  restore();
  targets=sites.map(({id,label,point})=>{
   const control=button(label,()=>hitSite(id,point,control));
   control.className='yard-care-target';
   const icon=make('b','',words.symbol);
   icon.setAttribute('aria-hidden','true');
   control.prepend(icon);
   layer.append(control);
   return {id,control,icon,point};
  });
  update();
  companion.enter();
  layer.hidden=false;
  document.body.classList.add('yard-caring');
  exit.focus({preventScroll:true});
  track();
 }

 function reset(){
  companion.reset();
  reply.hidden=true;
  checked.clear();
  save();
  clearTimeout(timer);
  flash?.userData.set(false,0);
  targets.forEach(({control})=>control.querySelector('.yard-care-spark')?.remove());
  if(sites)update();
  if(!layer.hidden)targets[0]?.control.focus({preventScroll:true});
 }

 function close(){
  if(layer.hidden)return;
  reply.hidden=true;
  layer.hidden=true;
  companion.leave();
  document.body.classList.remove('yard-caring');
  clearTimeout(timer);
  flash?.userData.set(false,0);
  end();
 }

 function track(){
  if(layer.hidden)return;
  for(const {point,control} of targets){
   const {x,y}=world.screen(point);
   control.style.left=Math.round(Math.max(50,Math.min(innerWidth-50,x)))+'px';
   control.style.top=Math.round(Math.max(115,Math.min(innerHeight-95,y)))+'px';
  }
 }

 addEventListener('storage',event=>{if(sites&&event.key===key)restore();});
 return {open,close,track,restore,reset,get active(){return !layer.hidden;}};
}