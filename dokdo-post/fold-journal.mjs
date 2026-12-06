export function appendFoldJournal(parent, record, heading = '보리의 포장 수첩 · 한 면 더 붙이기') {
  const valid = pieces => Array.isArray(pieces) && pieces.length === 6 &&
    pieces.every(p => p && typeof p.id==='string' && Number.isInteger(p.x) && Number.isInteger(p.y) && p.w>0 && p.h>0);
  if (!valid(record?.first) || !valid(record.final)) return;
  const section = document.createElement('details');
  const title = document.createElement('summary');
  title.textContent = heading;
  const spread = document.createElement('div');
  spread.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0;text-align:center';
  const all = [...record.first, ...record.final];
  const xs = all.map(p => p.x), ys = all.map(p => p.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...all.map(p=>p.x+p.w))-left, height = Math.max(...all.map(p=>p.y+p.h))-top;
  for (const [label,pieces] of [['처음 만든 모습',record.first],['고친 모습',record.final]]) {
    const card = document.createElement('figure');
    card.style.cssText = 'margin:0;padding:8px;background:#fff9e9;border:1px solid #d7c69d;border-radius:12px';
    const caption = document.createElement('figcaption');
    caption.textContent = label;
    const canvas = document.createElement('canvas');
    canvas.width = 280; canvas.height = 160;
    canvas.style.width = '100%';
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',label+' 전개도');
    const ctx = canvas.getContext('2d');
    const unit = Math.min(54,260/width,142/height);
    for (const p of pieces) {
      const x = (280-width*unit)/2+(p.x-left)*unit;
      const y = (160-height*unit)/2+(p.y-top)*unit;
      const other=(pieces===record.first?record.final:record.first).find(q=>q.id===p.id);
      const altered=!other || ['x','y','w','h'].some(key=>other[key]!==p[key]);
      ctx.fillStyle = altered ? '#dc9861' : '#e5cfa1';
      ctx.fillRect(x,y,p.w*unit,p.h*unit);
      ctx.strokeStyle=altered?'#70421d':'#765536';
      ctx.lineWidth=altered?3:1;
      ctx.setLineDash(altered?[]:[3,2]); ctx.strokeRect(x,y,p.w*unit,p.h*unit);
    }
    card.append(canvas,caption);spread.append(card);
  }
  section.append(title,spread);parent.append(section);
}
