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
  const cup=new THREE.CylinderGeometry(.053,.038,.09,10);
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
      mesh(cup,index===0?celadon:cream,0,.062,0,filledCup);
      mesh(ring,index===0?celadon:cream,0,.105,0,filledCup).rotation.x=-Math.PI/2;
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
  const glass=new THREE.MeshPhysicalMaterial({color:0xdaefe4,roughness:.16,transparent:true,opacity:.28,depthWrite:false});
  mesh(new THREE.CylinderGeometry(.147,.12,potHeight,16,1,true),glass,0,potHeight/2,0,pot);
  const handle=mesh(new THREE.TorusGeometry(.085,.015,6,12),cream,.14,.15,0,pot);
  handle.rotation.y=Math.PI/2;
  mesh(new THREE.CylinderGeometry(.149,.149,.028,16),celadon,0,potHeight,0,pot);
  return display;
}
