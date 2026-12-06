const panels = {
  roof: {size:[4,3], at:[0,2,0], turn:[-Math.PI/2,0,0]},
  front:{size:[4,2], at:[0,1,1.5], turn:[0,0,0]},
  back: {size:[4,2], at:[0,1,-1.5], turn:[0,Math.PI,0]},
  right:{size:[3,2], at:[2,1,0], turn:[0,Math.PI/2,0]},
  left: {size:[3,2], at:[-2,1,0], turn:[0,-Math.PI/2,0]},
};
const patterns = ['stripe','star','snow'];

function seedlings(THREE) {
  const bed=new THREE.Group();
  bed.name='dandan-seedlings';
  const wood=new THREE.MeshStandardMaterial({color:0x925d3b,roughness:.9});
  const soil=new THREE.MeshStandardMaterial({color:0x5c3d2c,roughness:1});
  const green=new THREE.MeshStandardMaterial({color:0x77ae58,roughness:.8});
  function add(geometry,material,x,y,z) {
    const part=new THREE.Mesh(geometry,material);
    part.position.set(x,y,z);
    bed.add(part);
    return part;
  }
  add(new THREE.BoxGeometry(1.55,.22,.6),wood,0,.11,0);
  add(new THREE.BoxGeometry(1.43,.038,.49),soil,0,.23,0);
  const stem=new THREE.CylinderGeometry(.017,.019,.24,7);
  const leaf=new THREE.SphereGeometry(.106,8,5);
  for(const x of [-.49,0,.49]){
    add(stem,green,x,.36,0);
    for(const side of [-1,1]){
      const tip=add(leaf,green,x+side*.073,.49,0);
      tip.scale.set(1.13,.36,.65);
      tip.rotation.z=side*.47;
    }
  }
  return bed;
}

export function createGreenhouseWelcome(THREE) {
  const group=new THREE.Group();
  group.name='dandan-welcome-nursery';
  const warm=new THREE.MeshStandardMaterial({color:0xad7950,roughness:.83});
  const post=new THREE.BoxGeometry(.075,1.15,.075);
  const cross=new THREE.BoxGeometry(1.84,.075,.075);
  const depth=new THREE.BoxGeometry(.075,.075,1.19);
  for(const x of [-.88,.88]){
    for(const z of [-.56,.56]){
      const pillar=new THREE.Mesh(post,warm);
      pillar.position.set(x,.575,z);
      group.add(pillar);
    }
    const beam=new THREE.Mesh(depth,warm);
    beam.position.set(x,1.13,0);group.add(beam);
  }
  for(const z of [-.56,.56]){
    const beam=new THREE.Mesh(cross,warm);
    beam.position.set(0,1.13,z);group.add(beam);
  }
  const bed=seedlings(THREE);
  bed.position.z=.08;
  group.add(bed);
  return group;
}

function clothTile(design) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = {stripe:'#af8560',star:'#729587',snow:'#69889c'}[design];
  ctx.fillRect(0,0,64,64);
  for(let i=0;i<64;i+=4){
    ctx.fillStyle='#fff2d831';ctx.fillRect(0,i,64,1);
    ctx.fillStyle='#3d312324';ctx.fillRect(i,0,1,64);
  }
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
  const bed=seedlings(THREE);
  bed.position.set(.55,0,2.03);
  group.add(bed);
  const trim=new THREE.Group();
  group.add(trim);
  const woodTrim=new THREE.MeshStandardMaterial({color:0xaa6d43,roughness:.86});
  const upright=new THREE.BoxGeometry(.085,2,.085);
  const lintel=new THREE.BoxGeometry(4.12,.075,.075);
  const sideBeam=new THREE.BoxGeometry(.085,.075,3.12);
  for(const x of [-2.025,2.025])for(const z of [-1.52,1.52]){
    const post=new THREE.Mesh(upright,woodTrim);
    post.position.set(x,1,z);
    post.raycast=noPick;
    trim.add(post);
  }
  for(const z of [-1.52,1.52]){
    const beam=new THREE.Mesh(lintel,woodTrim);
    beam.position.set(0,2,z);
    beam.raycast=noPick;
    trim.add(beam);
  }
  for(const x of [-2.025,2.025]){
    const beam=new THREE.Mesh(sideBeam,woodTrim);
    beam.position.set(x,2,0);beam.raycast=noPick;trim.add(beam);
  }
  resources.push(woodTrim,upright,lintel,sideBeam);
  bed.traverse(part=>{
    if(part.isMesh){resources.push(part.geometry,part.material);part.raycast=noPick;}
  });
  return {group,dispose(){group.removeFromParent(); for (const part of new Set(resources.splice(0))) part.dispose();}};
}
