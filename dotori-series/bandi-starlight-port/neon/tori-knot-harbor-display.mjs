import {harborLightTexture} from '../harbor-evening.mjs';

const colors = {crimson:0xc9443a, teal:0x1d7f74, gold:0xd9911e, indigo:0x3e62a8};
const styles = ['butterfly','star','ring'];

export function createKnotWelcome(THREE) {
  const table = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({color:0x704139,roughness:.85});
  const brass = new THREE.MeshStandardMaterial({color:0xb97a36,metalness:.2,roughness:.5});
  const cord = new THREE.MeshStandardMaterial({color:colors.crimson,roughness:.82});
  const glass = new THREE.MeshStandardMaterial({color:0xffdb8c,emissive:0xffb94e,emissiveIntensity:.52});
  const add = (geometry,material,x,y,z) => {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    table.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(1.13,.095,.54),wood,0,.48,0);
  const legs = new THREE.BoxGeometry(.13,.46,.37);
  for (const x of [-.44,.44]) add(legs,wood,x,.23,0);
  add(new THREE.CylinderGeometry(.14,.19,.29,10),glass,-.31,.71,0);
  const cap = new THREE.CylinderGeometry(.145,.19,.065,10);
  for (const y of [.56,.875]) add(cap,brass,-.31,y,0);
  add(new THREE.TorusGeometry(.075,.015,6,12,Math.PI),brass,-.31,.925,0);
  const coil = new THREE.TorusGeometry(.17,.027,7,18);
  for (const y of [.58,.624,.669]) add(coil,cord,.28,y,0).rotation.x=Math.PI/2;
  const tail = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(.39,.59,.1),
    new THREE.Vector3(.55,.56,.26),
    new THREE.Vector3(.42,.54,.26)
  );
  add(new THREE.TubeGeometry(tail,12,.02,6),cord,0,0,0);
  return table;
}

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
  const guard = new THREE.CylinderGeometry(.009,.01,.232,6);
  const glass = Array.from({length:4},()=>new THREE.MeshStandardMaterial({
    color:0xffdb8c,emissive:0xffbf6e,emissiveIntensity:.65,roughness:.58
  }));
  const dim = new THREE.Color(0xab9076);
  const bright = new THREE.Color(0xffde94);
  const halos = glass.map(()=>new THREE.SpriteMaterial({
    map:harborLightTexture(),transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false,opacity:.52,
  }));
  const copper = new THREE.MeshStandardMaterial({color:0x995b36,roughness:.68,metalness:.22});
  const cloth = Object.fromEntries(Object.entries(colors).map(([id,color])=>
    [id,new THREE.MeshStandardMaterial({color,roughness:.76})]));
  let mounts = [];
  let signature = '';
  let disposed = false;
  let illumination = 4;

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
      const lanternLight = new THREE.Mesh(glow,glass[knot.slot]);
      lanternLight.position.y = -.18;
      lanternLight.scale.y = 1.23;
      group.add(lanternLight);
      const halo=new THREE.Sprite(halos[knot.slot]);
      halo.position.y=-.18;
      halo.scale.set(.85,.89,1);
      group.add(halo);
      for(let i=0;i<4;i++){
        const angle=i*Math.PI/2+Math.PI/4;
        const rib=new THREE.Mesh(guard,copper);
        rib.position.set(Math.cos(angle)*.113,-.18,Math.sin(angle)*.113);
        group.add(rib);
      }
      if (knot.style === 'butterfly') {
        for(const direction of [-1,1]) {
          const wing = new THREE.Mesh(loop,cloth[knot.color]);
          wing.position.set(direction*.052,-.423,0);
          wing.scale.set(1.6,1.15,1.55);
          wing.rotation.z = direction*.45;
          group.add(wing);
        }
      } else {
        const knotMesh = new THREE.Mesh(knot.style === 'star' ? star : ring,cloth[knot.color]);
        knotMesh.position.y = -.425;
        knotMesh.scale.setScalar(1.65);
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

  function setIllumination(progress) {
    illumination = progress;
    glass.forEach((material,index)=>{
      const level = Math.min(1,Math.max(0,progress-index));
      material.color.copy(dim).lerp(bright,level);
      material.emissiveIntensity = .9*level;
      halos[index].opacity = .52*level;
    });
  }

  function dispose() {
    if (disposed) return;
    clear();
    for (const resource of [loop,ring,star,glow,lid,guard,...glass,...halos,copper,...Object.values(cloth)]) resource.dispose();
    disposed = true;
  }
  return {apply,clear,dispose,setIllumination,get illumination(){return illumination;}};
}


