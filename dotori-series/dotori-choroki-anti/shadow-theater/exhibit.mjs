// Riverside Sunset Shadow Theater 3D stage at [8.2, 16.2].
// Displays the student's lit shadow screen and projects the warm spotlight & bird silhouette onto the wooden dock.
import * as T from './lib/three.module.min.js';

export function exhibit(world, [x, z], kind) {
 const g = new T.Group();
 g.position.set(x, 0.1, z);
 g.visible = false;
 world.scene.add(g);

 const wood = new T.MeshLambertMaterial({ color: '#6e4d32' });
 const curtain = new T.MeshLambertMaterial({ color: '#9e3f3a' });
 const brass = new T.MeshLambertMaterial({ color: '#d9a441' });
 const box = (w, h, d, px, py, pz, mat = wood) => {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(px, py, pz);
  g.add(m);
  return m;
 };
 const plane = (w, h, extra = {}) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide, ...extra }));
  g.add(m);
  return m;
 };

 let face, light;
 if (kind === 'shadow-stage') {
  // Side posts, stage sill, top proscenium header, and side curtains
  box(0.11, 2.15, 0.12, -0.96, 1.08, 0);
  box(0.11, 2.15, 0.12, 0.96, 1.08, 0);
  box(2.12, 0.14, 0.24, 0, 2.16, 0);
  box(2.04, 0.14, 0.28, 0, 0.24, 0.02);
  // Warm red-ochre side drapes framing the translucent shadow screen
  box(0.22, 1.68, 0.06, -0.78, 1.18, 0.04, curtain);
  box(0.22, 1.68, 0.06, 0.78, 1.18, 0.04, curtain);
  box(1.78, 0.20, 0.08, 0, 1.98, 0.05, curtain);
  // Small twin brass stage lamps at bottom center
  box(0.14, 0.12, 0.16, -0.18, 0.34, 0.12, brass);
  box(0.14, 0.12, 0.16, 0.18, 0.34, 0.12, brass);
  // Translucent hanji shadow screen (16:11 aspect)
  face = plane(1.56, 1.18, { transparent: true, opacity: 0.96 });
  face.position.set(0, 1.24, 0.02);
  // Sunset beam & silhouette cast onto the wooden dock boards in front (clear of Choroki's stop)
  light = plane(1.75, 2.05, { transparent: true, opacity: 0.84, depthWrite: false });
  light.rotation.x = -Math.PI / 2;
  light.position.set(0.22, 0.26, 2.75);
 } else {
  box(0.1, 2.1, 0.1, -0.7, 1.05, 0);
  box(0.1, 2.1, 0.1, 0.7, 1.05, 0);
  box(1.5, 0.1, 0.1, 0, 2.1, 0);
  face = plane(1.3, 1.82, { transparent: true, opacity: 0.92 });
  face.position.set(0, 1.14, 0);
 }

 const textures = [];
 const texture = c => {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  textures.push(t);
  return t;
 };
 let popStart = 0;
 const grow = now => {
  const k = Math.min(1, (now - popStart) / 600);
  g.scale.setScalar(0.01 + 0.99 * (1 - (1 - k) ** 3));
  if (k < 1) requestAnimationFrame(grow);
 };
 return {
  paint({ face: fc, light: lc }) {
   textures.splice(0).forEach(t => t.dispose());
   face.material.map = texture(fc);
   face.material.needsUpdate = true;
   if (light && lc) {
    light.material.map = texture(lc);
    light.material.needsUpdate = true;
   }
  },
  show(visible) { g.visible = visible; },
  refresh() { for (const map of textures) map.needsUpdate = true; },
  get visible() { return g.visible; },
  group: g,
  pop() { g.visible = true; popStart = performance.now(); requestAnimationFrame(grow); }
 };
}
