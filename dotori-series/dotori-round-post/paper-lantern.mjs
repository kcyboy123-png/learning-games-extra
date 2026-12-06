// The gift label and the turning solid share the same painted sheet of lantern paper.
export function paintLanternPaper() {
  const paper = document.createElement('canvas');
  paper.width = 768;
  paper.height = 320;
  const g = paper.getContext('2d');
  const light = g.createLinearGradient(0, 0, 0, 320);
  light.addColorStop(0, '#dfac64');
  light.addColorStop(.35, '#ffdf9e');
  light.addColorStop(.68, '#ffcc77');
  light.addColorStop(1, '#efa461');
  g.fillStyle = light;
  g.fillRect(0, 0, 768, 320);
  for (let x = 0; x < 768; x += 4) {
    g.fillStyle = x % 12 ? '#fff4cc12' : '#91532418';
    g.fillRect(x, 0, 1, 320);
  }
  for (let x = 0; x < 768; x += 256) {
    g.save(); g.translate(x, 0);
    g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(135, 124, 20, 0, 2*Math.PI); g.fill();
    g.fillStyle = '#8f997a';
    g.fill(new Path2D('M0 215 Q35 210 56 184 Q73 166 95 186 Q117 206 139 189 Q159 174 183 193 Q214 217 256 215 V251 H0Z'));
    g.fillStyle = '#546f65';
    g.fill(new Path2D('M0 226 Q40 223 77 207 Q115 184 143 212 Q159 228 193 208 Q208 198 227 211 L256 226 V249 H0Z'));
    g.fillStyle = '#537877'; g.fillRect(0, 233, 256, 6);
    g.strokeStyle = '#75938a'; g.lineWidth = 2.2;
    for(let row=0; row<2; row++) {
      g.beginPath(); g.moveTo(0,246+row*8);
      for(let i=0;i<4;i++) g.bezierCurveTo(i*64+16,240+row*8,i*64+48,252+row*8,i*64+64,246+row*8);
      g.stroke();
    }
    g.restore();
  }
  for(const y of [12,52,91,272,308]){
    g.fillStyle='#a9794066'; g.fillRect(0,y,768,3);
    g.fillStyle='#fff1cb99'; g.fillRect(0,y+3,768,2);
  }
  for(const y of [0,310]){
    g.fillStyle='#77502f'; g.fillRect(0,y,768,10);
    g.fillStyle='#daa665'; g.fillRect(0,y+3,768,3);
  }
  return paper;
}

export function lanternBadge(paper) {
  const badge=document.createElement('canvas');
  badge.width=240; badge.height=240;
  const g=badge.getContext('2d');
  function oval(x,y,rx,ry,fill) {
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fillStyle=fill;g.fill();
  }
  oval(120,216,73,8,'#70533224');
  g.save();
  g.beginPath();g.moveTo(58,55);g.bezierCurveTo(58,33,182,33,182,55);
  g.lineTo(182,191);g.bezierCurveTo(182,217,58,217,58,191);g.closePath();g.clip();
  g.drawImage(paper,0,0,256,320,58,54,124,151);
  const shade=g.createLinearGradient(58,0,182,0);
  shade.addColorStop(0,'#603c2b66');shade.addColorStop(.35,'#fff1b61a');
  shade.addColorStop(.65,'#fff2b41a');shade.addColorStop(1,'#69462955');
  g.fillStyle=shade;g.fillRect(58,43,124,168);
  g.restore();
  oval(120,55,62,16,'#845c37');oval(120,53,58,12,'#f5d697');
  oval(120,53,51,9,'#fbe4b6');
  return badge.toDataURL('image/png');
}

export function paintCopperHood(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const g=canvas.getContext('2d'),paint=g.createLinearGradient(0,0,0,256);
 paint.addColorStop(0,'#f0b78e');paint.addColorStop(.43,'#be7556');paint.addColorStop(.92,'#a55b45');paint.addColorStop(1,'#683d35');
 g.fillStyle=paint;g.fillRect(0,0,512,256);
 for(let x=0;x<512;x+=4)for(let y=0;y<256;y+=4){
  g.fillStyle=(x*31+y*17)%13<5?'#4b211818':'#ffe9b61b';
  g.fillRect(x+(y%7),y,2,1);
 }
 for(let x=0;x<512;x+=64){
  g.fillStyle='#663d3547';g.fillRect(x,4,1,252);
  g.fillStyle='#ffd0a06f';g.fillRect(x+1,4,1,252);
 }
 g.fillStyle='#f3c594';g.fillRect(0,237,512,4);
 g.fillStyle='#754634';g.fillRect(0,247,512,9);
 for(let x=16;x<512;x+=32){
  g.fillStyle='#ffd8ae';g.beginPath();g.arc(x,244,2,0,Math.PI*2);g.fill();
 }
 return canvas;
}

export function paintEndGrain(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const g=canvas.getContext('2d'),paint=g.createLinearGradient(0,0,235,240);
 paint.addColorStop(0,'#f7dd9f');paint.addColorStop(.6,'#d9aa72');paint.addColorStop(1,'#ac744b');
 g.fillStyle=paint;g.fillRect(0,0,256,256);
 for(let i=0;i<46;i++){
  const y=i*5.8;
  g.strokeStyle=i%5?'#87523e24':'#87523e55';g.lineWidth=i%5?1:1.6;
  g.beginPath();g.moveTo(0,y);g.bezierCurveTo(65,y-11,164,y+18,256,y-6);g.stroke();
 }
 for(const [r,width,color] of [[115,8,'#9f613b'],[106,2,'#f8d49c']]){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(128,128,r,0,2*Math.PI);g.stroke();
 }
 return canvas;
}
