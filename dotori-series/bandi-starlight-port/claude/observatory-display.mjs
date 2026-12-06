const target = [1,1,0,3,1,0,1,2,1];
const front = [0,1,2];
const rows = [0,3,6];

export function createObservatorySite(THREE,{preview=false}={}) {
  const group=new THREE.Group();
  group.name=preview?'pori-start-marker':'pori-building-site';
  const lumber=new THREE.MeshStandardMaterial({color:0xa57751,roughness:.87});
  const lineMat=new THREE.MeshBasicMaterial({color:0xf7d69a});
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.38,.12,1.38),lumber);
  board.position.y=.07;group.add(board);
  const line=new THREE.BoxGeometry(1.29,.008,.022);
  for(const axis of [false,true])for(const gap of [-.22,.22]){
    const seam=new THREE.Mesh(line,lineMat);
    seam.rotation.y=axis?Math.PI/2:0;
    seam.position.set(axis?gap:0,.136,axis?0:gap);
    group.add(seam);
  }
  const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.19),lineMat);
  marker.position.set(.48,.49,-.48);
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.037,.045,.38,8),lumber);
  post.position.set(.48,.23,-.48);
  group.add(marker,post);
  const glass=new THREE.MeshStandardMaterial({color:0x8e7861,roughness:.57});
  const lantern=new THREE.Mesh(new THREE.CylinderGeometry(.11,.15,.24,8),glass);
  lantern.position.set(-.41,.28,.44);
  group.add(lantern);
  const cap=new THREE.CylinderGeometry(.09,.152,.056,8);
  for(const y of [.18,.415]){
    const piece=new THREE.Mesh(cap,lumber);
    piece.position.set(-.41,y,.44);
    group.add(piece);
  }
  return group;
}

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
  const wood = [0xf1c78c,0xe3a956,0xc68643].map(color=>new THREE.MeshStandardMaterial({color,roughness:.85}));
  add('observation-base',new THREE.BoxGeometry(1.8,.9,1.35),stone,0,.45,0);
  const timber=new THREE.MeshStandardMaterial({color:0x9b603c,roughness:.9});
  add('wooden-tower-deck',new THREE.BoxGeometry(1.76,.065,1.32),timber,0,.9,0);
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
  const star=new THREE.Shape();
  for(let i=0;i<10;i++){
    const radius=i%2?.105:.23, angle=Math.PI/2-i*Math.PI/5;
    if(i===0)star.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
    else star.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
  }
  star.closePath();
  const beacon=add('lit-beacon',new THREE.ExtrudeGeometry(star,{depth:.055,bevelEnabled:false}),
    new THREE.MeshStandardMaterial({color:0xffcc81,emissive:0xff8f37,emissiveIntensity:1.1}),x,y+.29,z);
  beacon.rotation.y=.38;
  const halo = new THREE.PointLight(0xffb765,7,1.6,2);
  halo.position.set(x,y+.26,z);
  group.add(halo);
  const ringMaterial=new THREE.MeshBasicMaterial({color:0xffd887,transparent:true,opacity:0,depthWrite:false});
  const ring=add('light-ripple',new THREE.RingGeometry(.55,.60,32),ringMaterial,0,.028,0);
  ring.rotation.x=-Math.PI/2;
  ring.visible=false;
  function light(progress){
    beacon.material.emissiveIntensity=1.55*progress;
    halo.intensity=7*progress;
    ring.visible=progress>0&&progress<1;
    ring.scale.setScalar(.95+1.35*progress);
    ringMaterial.opacity=.75*(1-progress);
  }
  light(1);
  return {group,light,dispose(){group.removeFromParent();for(const resource of resources)resource.dispose();}};
}
