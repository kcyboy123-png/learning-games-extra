export function createTeaReward(THREE, orders) {
  const display = new THREE.Group();
  display.name = 'dongdong-served-tea';
  const wood = new THREE.MeshStandardMaterial({color:0x9b744f,roughness:.9});
  const cream = new THREE.MeshStandardMaterial({color:0xf4e4b8,roughness:.6});
  const celadon = new THREE.MeshStandardMaterial({color:0x89b6a4,roughness:.6});
  const tea = new THREE.MeshStandardMaterial({color:0xc78443,roughness:.44});

  function mesh(geometry, material, x, y, z, group=display) {
    const part=new THREE.Mesh(geometry,material);
    part.position.set(x,y,z);
    group.add(part);
    return part;
  }

  mesh(new THREE.BoxGeometry(1.64,.11,.8),wood,0,.51,0);
  const leg=new THREE.BoxGeometry(.098,.48,.098);
  for(const x of [-.66,.66]) for(const z of [-.29,.29]) mesh(leg,wood,x,.24,z);
  const tray=new THREE.BoxGeometry(.79,.027,.45);
  const cupProfile=[[0,0],[.038,0],[.048,.025],[.053,.09],[.044,.09],[.037,.015],[0,.015]];
  const cup=new THREE.LatheGeometry(cupProfile.map(([x,y])=>new THREE.Vector2(x,y)),12);
  const ring=new THREE.TorusGeometry(.049,.009,5,10);
  const teaSurface=new THREE.CircleGeometry(.042,10);
  orders.forEach((order,index)=>{
    const row=new THREE.Group();
    row.name=order.id;
    row.position.set(index*.08-.09,.57,index*.33-.17);
    display.add(row);
    mesh(tray,index===0?cream:celadon,0,0,0,row);
    for(let i=0;i<order.cups;i++){
      const x=(i-(order.cups-1)/2)*.127;
      const filledCup=new THREE.Group();
      filledCup.name='served-cup';
      filledCup.position.x=x;
      row.add(filledCup);
      mesh(cup,cream,0,.017,0,filledCup);
      mesh(ring,cream,0,.105,0,filledCup).rotation.x=-Math.PI/2;
      mesh(teaSurface,tea,0,.107,0,filledCup).rotation.x=-Math.PI/2;
    }
  });

  const pot=new THREE.Group();
  pot.name='remaining-tea';
  pot.userData.remainderCl=orders[1].remainCl;
  pot.position.set(.58,.56,-.05);
  display.add(pot);
  const potHeight=.26;
  const level=potHeight*orders[1].remainCl/orders[1].totalCl;
  mesh(new THREE.CylinderGeometry(.137,.119,level,16),tea,0,level/2+.004,0,pot);
  const glass=new THREE.MeshPhysicalMaterial({color:0x9cd5bd,roughness:.26,transparent:true,opacity:.37,depthWrite:false});
  const potProfile=[[.119,0],[.147,.06],[.163,.137],[.149,.215],[.108,potHeight]];
  mesh(new THREE.LatheGeometry(potProfile.map(([x,y])=>new THREE.Vector2(x,y)),16),glass,0,0,0,pot);
  mesh(new THREE.TorusGeometry(.082,.018,6,12),celadon,-.144,.145,0,pot);
  mesh(new THREE.CylinderGeometry(.025,.046,.15,10),celadon,.181,.2,0,pot).rotation.z=-1.02;
  mesh(new THREE.CylinderGeometry(.087,.112,.024,16),celadon,0,potHeight,0,pot);
  mesh(new THREE.SphereGeometry(.021,10,6),cream,0,potHeight+.021,0,pot);
  return display;
}

export function createTeaWelcome(THREE) {
  const stand = new THREE.Group();
  stand.name = 'dongdong-welcome-kettle';
  const wood = new THREE.MeshStandardMaterial({color:0x8b5a38,roughness:.85});
  const cloth = new THREE.MeshStandardMaterial({color:0xead5a7,roughness:.96});
  const glaze = new THREE.MeshStandardMaterial({color:0x6daa97,roughness:.34});
  const accent = new THREE.MeshStandardMaterial({color:0xf6d68d,roughness:.5});

  function add(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    stand.add(mesh);
    return mesh;
  }

  add(new THREE.BoxGeometry(.36,.61,.38),wood,0,.31,0);
  add(new THREE.BoxGeometry(1.22,.12,.83),wood,0,.68,0);
  add(new THREE.BoxGeometry(.98,.035,.62),cloth,0,.75,0);
  add(new THREE.SphereGeometry(.25,14,10),glaze,-.12,1.03,0).scale.y=.81;
  add(new THREE.CylinderGeometry(.16,.21,.06,14),glaze,-.12,1.22,0);
  add(new THREE.SphereGeometry(.047,10,6),accent,-.12,1.276,0);
  add(new THREE.TorusGeometry(.133,.028,7,14),glaze,-.33,1.04,0);
  add(new THREE.CylinderGeometry(.045,.085,.31,10),glaze,.15,1.12,0).rotation.z=-.98;
  const porcelain = new THREE.MeshStandardMaterial({color:0xffefca,roughness:.46});
  const cupProfile = [[0,0],[.073,0],[.096,.094],[.096,.11],
    [.082,.11],[.062,.023],[0,.023]].map(([x,y])=>new THREE.Vector2(x,y));
  add(new THREE.CylinderGeometry(.11,.105,.016,14),accent,.39,.773,.16);
  add(new THREE.LatheGeometry(cupProfile,14),porcelain,.39,.781,.16);
  add(new THREE.TorusGeometry(.089,.006,6,14),glaze,.39,.891,.16).rotation.x=Math.PI/2;
  return stand;
}
