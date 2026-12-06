// Small workbench parts shared by both games: elements, buttons, on-screen number pad, unit choice, SVG helpers.
export function make(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
export function button(label,handler,primary=false){const b=make('button',primary?'primary':'',label);b.type='button';b.addEventListener('click',handler);return b;}
export function finishTouch(button){
 let start=null,handledAt=-Infinity;
 button.addEventListener('pointerdown',e=>{
  handledAt=-Infinity;
  start=e.pointerType==='touch'?[e.pointerId,e.clientX,e.clientY]:null;
 });
 button.addEventListener('pointercancel',()=>{start=null;});
 button.addEventListener('pointerup',e=>{
  if(start?.[0]===e.pointerId&&Math.hypot(e.clientX-start[1],e.clientY-start[2])<10&&!button.disabled){
   handledAt=performance.now();button.click();
  }
  start=null;
 });
 button.addEventListener('click',e=>{
  if(e.isTrusted&&e.detail>0&&performance.now()-handledAt<450)e.stopImmediatePropagation();
 },true);
}
// First-touch cue (soft pulse) and fix mark (red outline) for board parts; a fix mark stays until the next check.
export function cue(els,on=true){for(const e of [els].flat())e?.classList.toggle('cue',on);}
export function flash(...els){document.querySelectorAll('#dialog .fix').forEach(e=>e.classList.remove('fix'));for(const e of els.flat())e?.classList.add('fix');}
export function strip(html,cls='eq'){const e=make('p',cls);e.innerHTML=html;return e;}
export const NS='http://www.w3.org/2000/svg';

// Apply a single add/remove gesture to every target crossed, even on a quick swipe.
export function sweepBoard(svg, selector, begin, end){
 let stroke=null;
 const clear=e=>{if(stroke?.id===e.pointerId){stroke=null;end?.();}};
 svg.addEventListener('pointerdown',e=>{
  if(stroke||!e.isPrimary||e.button!==0)return;
  const hit=e.target.closest(selector);
  if(!hit||!svg.contains(hit))return;
  const apply=begin(hit);
  if(!apply)return;
  stroke={id:e.pointerId,x:e.clientX,y:e.clientY,seen:new Set([hit]),apply};
  svg.setPointerCapture(e.pointerId);
 });
 const move=e=>{
  if(stroke?.id!==e.pointerId)return;
  const dx=e.clientX-stroke.x,dy=e.clientY-stroke.y;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));
  for(let i=1;i<=steps;i++){
   const hit=document.elementFromPoint(stroke.x+dx*i/steps,stroke.y+dy*i/steps)?.closest(selector);
   if(!hit||!svg.contains(hit)||stroke.seen.has(hit))continue;
   stroke.seen.add(hit);stroke.apply(hit);
  }
  stroke.x=e.clientX;stroke.y=e.clientY;
 };
 svg.addEventListener('pointermove',move);
 svg.addEventListener('pointerup',e=>{move(e);clear(e);});
 svg.addEventListener('pointercancel',clear);
 svg.addEventListener('lostpointercapture',clear);
}
export function svgEl(tag,attrs={},parent){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent?.append(e);return e;}
export function svgRoot(w,h,cls='board'){return svgEl('svg',{viewBox:`0 0 ${w} ${h}`,class:cls,role:'img'});}

// Number boxes filled from an on-screen pad, so the tablet keyboard never covers the work.
// fields: [{id,label,unit?,units?}] — units gives a choice such as ['m','m²'] the child must pick.
export function answerPad(ui,fields,onCheck,checkLabel='확인',opts={}){
 const wrap=make('div','answers'),state={},boxes={};
 let unitError=null;
 let focus=fields.find(f=>f.id===ui.draft?.padFocus)?.id??fields[0].id;
 for(const f of fields){
  const row=make('div','answer'),label=make('span','answer-label',f.label),box=make('button','answer-box');box.type='button';
  box.addEventListener('click',()=>{focus=f.id;paint();});
  // Restores what was typed before a reload; only digits and offered units come back.
  const was=ui.draft?.pad?.[f.id],value=typeof was?.value==='string'&&/^\d{0,5}$/.test(was.value)?was.value:'',unit=f.units?(f.units.includes(was?.unit)?was.unit:null):f.unit??'';
  state[f.id]={value,unit};boxes[f.id]={row,box,units:[]};
  row.append(label,box);
  if(f.unit&&!f.units)row.append(make('span','answer-unit',f.unit));
  if(f.units)for(const u of f.units){const b=button(u,()=>{state[f.id].unit=u;focus=f.id;paint();if(unitError===f.id)cue(pad.querySelector('.primary'));});b.className='unit';boxes[f.id].units.push([u,b]);row.append(b);}
  wrap.append(row);
 }
 const pad=make('div','pad');
 // Three rows of four keys keep the pad short enough for a 660 px-high Chromebook screen.
 for(const k of ['1','2','3','⌫','4','5','6','0','7','8','9','✓']){
  const b=button(k,()=>{
   const s=state[focus];
   if(k==='⌫')s.value=s.value.slice(0,-1);
   else if(k==='✓'){check();return;}
   else if(s.value.length<5)s.value+=k;
   paint();ui.say('');
  });
  if(k==='✓'){b.textContent=checkLabel;b.classList.add('primary');}
  b.setAttribute('aria-label',k==='⌫'?'지우기':k==='✓'?checkLabel:k);pad.append(b);
 }
 function paint(){
  for(const f of fields){const {box,units,row}=boxes[f.id];box.textContent=state[f.id].value||'　';box.classList.toggle('focus',focus===f.id);row.classList.toggle('focus',focus===f.id);
   for(const [u,b] of units)b.setAttribute('aria-pressed',state[f.id].unit===u);}
  ui.keep?.({pad:structuredClone(state),padFocus:focus});
  opts.onPaint?.(focus,Object.fromEntries(fields.map(f=>[f.id,state[f.id].value])));
 }
 function check(){
  const values=Object.fromEntries(fields.map(f=>[f.id,{n:state[f.id].value===''?null:Number(state[f.id].value),unit:state[f.id].unit}]));
  const empty=fields.find(f=>values[f.id].n===null);
  if(empty){focus=empty.id;paint();ui.say(empty.label+' 칸을 채워요.');return;}
  const r=onCheck(values);
  unitError=r?.unit?r.wrong:null;
  cue(pad.querySelector('.primary'),false);
  // A wrong field gets focus and is cleared, so the child fixes only that box.
  for(const f of fields){
   const {row,units}=boxes[f.id];
   row.classList.toggle('fix',r?.wrong===f.id&&!r.unit);
   units.forEach(([,b])=>b.classList.toggle('unit-fix',unitError===f.id));
  }
  if(r&&r.wrong){focus=r.wrong;if(r.clear!==false)state[r.wrong].value='';paint();}
 }
 paint();
 if(opts.reliableTouch)for(const key of [...wrap.querySelectorAll('button'),...pad.querySelectorAll('button')])finishTouch(key);
 ui.controls.append(wrap,pad);
 return {set(id,v){state[id].value=String(v);paint();},focus(id){focus=id;paint();},lock(){pad.hidden=true;wrap.querySelectorAll('button').forEach(b=>b.disabled=true);},el:wrap,pad};
}
