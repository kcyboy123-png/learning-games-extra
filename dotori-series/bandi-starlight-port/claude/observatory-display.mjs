const target = [1,1,0,3,1,0,1,2,1];
const front = [0,1,2];
const rows = [0,3,6];

function validReward({tower,base}={}) {
  const heights = tower?.heights;
  return base?.done===true && base.volumeCm3===24 && Array.isArray(base.sizeCm) &&
    base.sizeCm.length===3 && [4,3,2].every((n,i)=>base.sizeCm[i]===n) &&
    tower?.done===true && tower.width===3 && tower.depth===3 &&
    Array.isArray(heights) && heights.length===9 &&
    heights.every((n,i)=>Number.isInteger(n) && n>=0 && n<=3 && Boolean(n)===Boolean(target[i])) &&
    heights.reduce((sum,n)=>sum+n,0)===tower.cubeCount &&
    front.every((x)=>Math.max(heights[x],heights[x+3],heights[x+6])===Math.max(target[x],target[x+3],target[x+6])) &&
    rows.every((i)=>Math.max(...heights.slice(i,i+3))===Math.max(...target.slice(i,i+3)));
}

export function createObservatoryDisplay(THREE, result) {
  if (!result || !validReward(result)) return null;
  const group = new THREE.Group();
  group.name = 'bandi-r4-observatory';
  const resources = new Set();
  const noPick = ()=>{};
  function add(name,geometry,material,x,y,z) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    mesh.position.set(x,y,z);
    mesh.raycast = noPick;
    group.add(mesh);
    resources.add(geometry).add(material);
    return mesh;
  }
  const stone = new THREE.MeshStandardMaterial({color:0xab9e7d,roughness:.95});
  const wood = [0xbe8e61,0xa8714a,0x607e6b].map(color=>new THREE.MeshStandardMaterial({color,roughness:.85}));
  add('observation-base',new THREE.BoxGeometry(1.8,.9,1.35),stone,0,.45,0);
  const cube = new THREE.BoxGeometry(.41,.41,.41);
  const heights = result.tower.heights;
  heights.forEach((height,i)=>{
    const x = (i%3-1)*.45, z = (Math.floor(i/3)-1)*.45;
    for(let level=0;level<height;level++) add('tower-block',cube,wood[level],x,1.105+level*.42,z);
  });
  const peak = heights.indexOf(Math.max(...heights));
  const x = (peak%3-1)*.45, z = (Math.floor(peak/3)-1)*.45;
  const y = .9+heights[peak]*.42;
  const brass = new THREE.MeshStandardMaterial({color:0x785538,roughness:.7});
  add('beacon-seat',new THREE.CylinderGeometry(.16,.19,.09,12),brass,x,y+.04,z);
  add('lit-beacon',new THREE.CylinderGeometry(.095,.12,.23,10),
    new THREE.MeshStandardMaterial({color:0xffcc81,emissive:0xff8f37,emissiveIntensity:1.1}),x,y+.195,z);
  add('beacon-roof',new THREE.ConeGeometry(.16,.14,8),brass,x,y+.36,z);
  const halo = new THREE.PointLight(0xffb765,7,1.6,2);
  halo.position.set(x,y+.26,z);
  group.add(halo);
  return {group,dispose(){group.removeFromParent();for(const resource of resources)resource.dispose();}};
}
