import * as T from './lib/three.module.min.js';

export function duskLanterns(world, spots) {
  const lanterns = new T.Group();
  lanterns.name = 'dusk-wayfinding-lanterns';
  world.scene.add(lanterns);
  const brass = new T.MeshStandardMaterial({color: '#715139', metalness: .25, roughness: .56});
  const roof = new T.MeshStandardMaterial({color: '#927047', metalness: .22, roughness: .55});
  const glass = new T.MeshStandardMaterial({color: '#ffce79', emissive: '#f98c38', emissiveIntensity: 1.15, roughness: .5});
  const geo = {
    pole: new T.CylinderGeometry(.039, .047, 1, 8),
    feet: new T.CylinderGeometry(.16,.2,.12,8),
    tray: new T.BoxGeometry(.27,.045,.27),
    cap: new T.ConeGeometry(.221,.14,4,1),
    window: new T.BoxGeometry(.19,.26,.19),
    trim: new T.BoxGeometry(.023,.28,.023),
    glow: new T.PlaneGeometry(1,1),
  };
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const ctx = tile.getContext('2d');
  const grad = ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,194,105,.51)');
  grad.addColorStop(.46,'rgba(255,174,78,.23)');
  grad.addColorStop(1,'rgba(255,164,72,0)');
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,64,64);
  const map = new T.CanvasTexture(tile);
  map.colorSpace=T.SRGBColorSpace;
  const spill = new T.MeshBasicMaterial({color:'#ffd498',map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1, toneMapped:false, blending:T.AdditiveBlending});
  for(const [x,z,height,spread] of spots){
    const group=new T.Group();
    group.position.set(x,.146,z);
    lanterns.add(group);
    const mesh=(key,mat,x,y,z)=>{
      const object=new T.Mesh(geo[key],mat);
      object.position.set(x,y,z);
      group.add(object);
      return object;
    };
    mesh('feet',brass,0,.06,0);
    mesh('pole',brass,0,height/2,0).scale.y=height;
    mesh('tray',brass,0,height,0);
    mesh('window',glass,0,height+.15,0);
    for(const dx of [-.101,.101])for(const dz of [-.101,.101])mesh('trim',brass,dx,height+.15,dz);
    mesh('cap',roof,0,height+.335,0).rotation.y=Math.PI/4;
    const glow=mesh('glow',spill,0,.006,0);
    glow.rotation.x=-Math.PI/2;
    glow.scale.setScalar(spread);
  }
  return lanterns;
}
