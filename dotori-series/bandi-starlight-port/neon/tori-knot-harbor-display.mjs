const colors = {crimson:0xc9443a, teal:0x1d7f74, gold:0xd9911e, indigo:0x3e62a8};
const styles = ['butterfly','star','ring'];

function starShape(THREE) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 ? .033 : .07;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i) shape.lineTo(x,y);
    else shape.moveTo(x,y);
  }
  shape.closePath();
  return shape;
}

export function createToriKnotHarborDisplay({THREE, hooks}) {
  if (!Array.isArray(hooks) || hooks.length !== 4 || new Set(hooks).size !== 4 ||
      !hooks.every(hook => hook?.isObject3D)) {
    throw new TypeError('Four distinct Three.js hooks are required.');
  }
  const loop = new THREE.TorusGeometry(.04,.011,6,12);
  const ring = new THREE.TorusGeometry(.055,.014,7,16);
  const star = new THREE.ExtrudeGeometry(starShape(THREE),{depth:.014,bevelEnabled:false});
  const glow = new THREE.SphereGeometry(.128,12,8);
  const lid = new THREE.CylinderGeometry(.11,.11,.026,12);
  const amber = new THREE.MeshStandardMaterial({color:0xffdb8c,emissive:0xeabb65,emissiveIntensity:.40,roughness:.66});
  const copper = new THREE.MeshStandardMaterial({color:0x79504a,roughness:.8});
  const cloth = Object.fromEntries(Object.entries(colors).map(([id,color])=>
    [id,new THREE.MeshStandardMaterial({color,roughness:.76})]));
  let mounts = [];
  let signature = '';
  let disposed = false;

  function clear() {
    for (const group of mounts) group.removeFromParent();
    mounts = [];
    signature = '';
  }

  function apply(knots) {
    if (disposed || !Array.isArray(knots) || knots.length !== 4 ||
        !knots.every(k => k && Number.isInteger(k.slot) && k.slot >= 0 && k.slot < 4 &&
          Number.isInteger(k.order) && k.order >= 1 && k.order <= 4 &&
          styles.includes(k.style) && Object.hasOwn(colors,k.color)) ||
        new Set(knots.map(k=>k.slot)).size !== 4 || new Set(knots.map(k=>k.order)).size !== 4) return false;
    const bySlot = [...knots].sort((a,b)=>a.slot-b.slot);
    const nextSignature = bySlot.map(k=>[k.order,k.style,k.color].join(':')).join('|');
    if (signature === nextSignature && mounts.every((group,index)=>group.parent===hooks[index])) return true;
    clear();
    mounts = bySlot.map(knot=>{
      const group = new THREE.Group();
      group.name = 'tori-knot-' + knot.slot;
      group.userData.knot = {slot:knot.slot,order:knot.order,style:knot.style,color:knot.color};
      const lanternLight = new THREE.Mesh(glow,amber);
      lanternLight.position.y = -.18;
      lanternLight.scale.y = 1.23;
      group.add(lanternLight);
      if (knot.style === 'butterfly') {
        for(const direction of [-1,1]) {
          const wing = new THREE.Mesh(loop,cloth[knot.color]);
          wing.position.set(direction*.044,-.40,0);
          wing.scale.set(1.35,.92,1.35);
          wing.rotation.z = direction*.45;
          group.add(wing);
        }
      } else {
        const knotMesh = new THREE.Mesh(knot.style === 'star' ? star : ring,cloth[knot.color]);
        knotMesh.position.y = -.405;
        knotMesh.scale.setScalar(1.33);
        group.add(knotMesh);
      }
      for(const y of [-.057,-.305]) {
        const cap = new THREE.Mesh(lid,copper);
        cap.position.y=y;
        group.add(cap);
      }
      hooks[knot.slot].add(group);
      return group;
    });
    signature = nextSignature;
    return true;
  }

  function dispose() {
    if (disposed) return;
    clear();
    for (const resource of [loop,ring,star,glow,lid,amber,copper,...Object.values(cloth)]) resource.dispose();
    disposed = true;
  }
  return {apply,clear,dispose};
}

