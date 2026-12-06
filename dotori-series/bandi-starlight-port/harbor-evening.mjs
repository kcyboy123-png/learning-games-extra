import * as T from '../dokdo-post-game/lib/three.module.min.js';

let amberTexture;

export function harborLightTexture() {
  if (amberTexture) return amberTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const amber = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
  amber.addColorStop(0, '#ffde98bb');
  amber.addColorStop(.48, '#ffc07165');
  amber.addColorStop(1, '#ffb56100');
  ctx.fillStyle = amber;
  ctx.fillRect(0, 0, 64, 64);
  amberTexture = new T.CanvasTexture(canvas);
  amberTexture.colorSpace = T.SRGBColorSpace;
  return amberTexture;
}

// The port uses the shared town renderer. Keep the palette local to these four maps.
export function lightHarborEvening(scene, resident, {hearth = false} = {}) {
  const {world} = scene;
  world.season(0, true);
  world.scene.background.set('#899dbb');
  world.hemi.color.set('#c6d7f6');
  world.hemi.groundColor.set('#a4a7bd');
  world.hemi.intensity = 1.12;
  world.sun.color.set('#ffd4ae');
  world.sun.intensity = 1.22;
  world.renderer.shadowMap.needsUpdate = true;

  const texture = harborLightTexture();
  const pool = new T.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false, opacity: .76,
  });
  const glow = new T.SpriteMaterial({
    map: texture, transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false, opacity: .72,
  });
  const metal = new T.MeshLambertMaterial({color:'#523f35'});
  const glass = new T.MeshBasicMaterial({color:'#ffce80',toneMapped:false});
  const post = new T.CylinderGeometry(.04,.062,.86,6);
  const shade = new T.CylinderGeometry(.053,.155,.12,6);
  const panes = new T.CylinderGeometry(.115,.104,.22,6);
  const ground = new T.PlaneGeometry(2.1,2.1);
  const lights = new T.Group();
  lights.name = '별빛포구 저녁 길등';
  world.scene.add(lights);

  // Place the ground pools to the side of walking stops. They have no collision.
  for (const [stop, dx, dz] of [['P',.75,.65],['H',.56,-.46],[resident,-.85,-.52]]) {
    const point = scene.point(stop);
    const lamp = new T.Group();
    lamp.position.set(point.x+dx,point.y+.04,point.z+dz);
    const base = new T.Mesh(post,metal);
    base.position.y = .43;
    const cap = new T.Mesh(shade,metal);
    cap.position.y = 1.14;
    const window = new T.Mesh(panes,glass);
    window.position.y = .97;
    const halo = new T.Sprite(glow);
    halo.position.y = .99;
    halo.scale.set(.94,.94,1);
    const patch = new T.Mesh(ground,pool);
    patch.rotation.x = -Math.PI/2;
    lamp.add(base,cap,window,halo,patch);
    lights.add(lamp);
  }
  if (!hearth) {
    const point = scene.point(resident);
    const fill = new T.PointLight('#ffba71',3.3,4.7,2);
    fill.position.set(point.x-.65,point.y+1.65,point.z-.35);
    lights.add(fill);
  }
}
