// Shared village landscaping for Porongi's Sunset Shadow Theater.
// Decoration only: walking, collision, original residents and routes remain untouched.
import * as T from './lib/three.module.min.js';
import {addShapedAccentTree} from './village/accent-tree.mjs';

// Welcome arch & low daisies beside start, clear of walking lanes.
export const ENTRANCE = [
 ['welcome-arch', -5.3, 8.5, 2.3],
 ['daisy', -6.4, 9.6, 0.7],
 ['daisy', -4.3, 7.3, 0.7]
];

// Porongi's tent-side marker near r1 (-8.4, -3.6) and stone lantern in front-left of the riverside shadow stage (8.2, 16.2).
// Kept >= 1.4m away from road [5,7]->[7,7] (z = -3.6) and harbor approach [13,15]->[12,15]->[12,16] (x = 10.8 -> 8.4).
export const SHADOW_THEATER_SPOT = [
 ['porong', -9.65, -2.35, 1.42],
 ['lantern', -7.55, -5.05, 0.82],
 ['lantern', 6.85, 16.55, 0.92],
 ['clover', 9.55, 16.35, 0.42],
 ['azalea', 6.55, 15.55, 0.62]
];

export function landscape(world, props) {
 const group = new T.Group();
 group.name = 'landscape-props';
 world.scene.add(group);
 const loader = new T.TextureLoader(), cache = {};
 for (const [name, x, z, h, y = 0.1] of props) {
  if (name === 'white-blossom-tree') {
   const tree = new T.Group();
   addShapedAccentTree(tree, 'cream');
   const bounds = new T.Box3().setFromObject(tree);
   const scale = h / (bounds.max.y - bounds.min.y);
   tree.name = name;
   tree.scale.setScalar(scale);
   tree.position.set(x, y - bounds.min.y * scale, z);
   group.add(tree);
   continue;
  }
  const rel = name === 'porong' ? './assets/porong.webp' : `./assets/landscape/${name}.webp`;
  const tex = cache[name] ??= loader.load(new URL(rel, import.meta.url).href, t => {
   t.colorSpace = T.SRGBColorSpace;
   group.children.filter(s => s.userData.name === name).forEach(s => {
    s.scale.set(s.userData.h * t.image.width / t.image.height, s.userData.h, 1);
   });
  });
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, alphaTest: 0.48, transparent: false }));
  s.center.set(0.5, 0.02);
  s.position.set(x, y, z);
  s.scale.set(h, h, 1);
  s.userData = { name, h };
  group.add(s);
 }
 return group;
}
