const panels = {
  roof: {size:[4,3], at:[0,2,0], turn:[-Math.PI/2,0,0]},
  front:{size:[4,2], at:[0,1,1.5], turn:[0,0,0]},
  back: {size:[4,2], at:[0,1,-1.5], turn:[0,Math.PI,0]},
  right:{size:[3,2], at:[2,1,0], turn:[0,Math.PI/2,0]},
  left: {size:[3,2], at:[-2,1,0], turn:[0,-Math.PI/2,0]},
};
const patterns = ['stripe','star','snow'];

function clothTile(design) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#cdbda2';
  ctx.fillRect(0,0,64,64);
  ctx.fillStyle = ctx.strokeStyle = '#fff8e9';
  ctx.lineWidth = 3;
  if (design === 'stripe') {
    for (const x of [-64,-32,0,32,64]) {
      ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x+64,64); ctx.stroke();
    }
  } else {
    for (const [x,y] of [[16,16],[48,48]]) {
      ctx.beginPath();
      if (design === 'star') {
        for (let i=0;i<10;i++) {
          const angle = i*Math.PI/5-Math.PI/2;
          const radius = i%2 ? 4 : 10;
          ctx.lineTo(x+radius*Math.cos(angle),y+radius*Math.sin(angle));
        }
        ctx.closePath(); ctx.fill();
      } else {
        for (let i=0;i<3;i++) {
          const dx = 9*Math.cos(i*Math.PI/3), dy = 9*Math.sin(i*Math.PI/3);
          ctx.moveTo(x-dx,y-dy); ctx.lineTo(x+dx,y+dy);
        }
        ctx.stroke();
      }
    }
  }
  return canvas;
}

export function createGreenhouseDisplay(THREE, reward, unit = 1) {
  const {faces,design,areaM2} = reward ?? {};
  const panelIds = Object.keys(panels);
  if (!Array.isArray(faces) || faces.length !== panelIds.length ||
      !panelIds.every(id=>faces.includes(id)) || areaM2 !== 40 ||
      !patterns.includes(design) || !Number.isFinite(unit) || unit <= 0) return null;

  const group = new THREE.Group();
  group.name = 'bandi-r4-greenhouse';
  group.scale.setScalar(unit);
  const tile = clothTile(design);
  const resources = [];
  const noPick = ()=>{};
  for (const id of panelIds) {
    const {size,at,turn} = panels[id];
    const map = new THREE.CanvasTexture(tile);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(...size);
    const material = new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide});
    const geometry = new THREE.PlaneGeometry(...size);
    resources.push(map,material,geometry);
    const panel = new THREE.Mesh(geometry,material);
    panel.position.set(...at);
    panel.rotation.set(...turn);
    panel.name = 'cloth-'+id;
    panel.raycast = noPick;
    group.add(panel);
  }
  const box = new THREE.BoxGeometry(4,2,3);
  const edges = new THREE.EdgesGeometry(box);
  box.dispose();
  const wood = new THREE.LineBasicMaterial({color:0x785739});
  resources.push(edges,wood);
  const frame = new THREE.LineSegments(edges,wood);
  frame.position.y = 1;
  frame.raycast = noPick;
  group.add(frame);
  return {group,dispose(){group.removeFromParent(); for (const part of resources.splice(0)) part.dispose();}};
}
