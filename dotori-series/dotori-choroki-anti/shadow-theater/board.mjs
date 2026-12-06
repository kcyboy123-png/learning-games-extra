// A small SVG work board measured in centimetres, shared by both episodes.
const NS='http://www.w3.org/2000/svg';
let boardCount=0;
export const poly=pts=>pts.map(p=>p.join(',')).join(' ');
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const same=(a,b)=>!!a&&!!b&&dist(a,b)<.01;
// A saved point is trusted only if it is two finite numbers inside the board.
export function pt(v,w=20,h=20){return Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>=0&&v[0]<=w&&v[1]>=0&&v[1]<=h?[v[0],v[1]]:null;}

export function board(stage,w,h,{grid=1,label=''}={}){
 const svg=document.createElementNS(NS,'svg');
 svg.setAttribute('viewBox',`-0.6 -0.6 ${w+1.2} ${h+1.2}`);svg.setAttribute('class','board');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);
 stage.append(svg);
 const el=(tag,attrs={},parent=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
 const defs=el('defs');
 const id='hanji-'+(++boardCount);
 const paper=el('linearGradient',{id,x1:'0%',x2:'100%',y1:'5%',y2:'95%'},defs);
 for(const [offset,color] of [['0%','#fff8e9'],['52%','#faebcb'],['100%','#eacda0']])el('stop',{offset,'stop-color':color},paper);
 svg.style.setProperty('--board-paper','url(#'+id+')');
 if(grid)el('rect',{width:w,height:h,rx:.15,class:'board-paper','pointer-events':'none'});
 if(grid){const g=el('g',{class:'grid'});for(let x=0;x<=w+1e-9;x+=grid)el('line',{x1:x,y1:0,x2:x,y2:h},g);for(let y=0;y<=h+1e-9;y+=grid)el('line',{x1:0,y1:y,x2:w,y2:y},g);}
 const at=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return [q.x,q.y];};
 const snap=([x,y],s=.5)=>[Math.min(w,Math.max(0,Math.round(x/s)*s)),Math.min(h,Math.max(0,Math.round(y/s)*s))];
 const text=(x,y,t,cls='tag',parent=svg)=>{const e=el('text',{x,y,class:cls},parent);e.textContent=t;return e;};
 return {svg,el,at,snap,text,layer:(cls='')=>el('g',{class:cls})};
}
