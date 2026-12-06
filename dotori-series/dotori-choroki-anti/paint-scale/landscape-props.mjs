// Shared village landscaping + sculpted fruit tree behind the workbench + Dongdong sprite.
// Decoration only: walking, collision, original runway cast and saves stay untouched.
import * as T from './lib/three.module.min.js';
import {addShapedAccentTree} from './village/accent-tree.mjs';

export const ENTRANCE = [
  ['welcome-arch', -5.3, 8.5, 2.3],
  ['daisy', -6.4, 9.6, 0.7],
  ['daisy', -4.3, 7.3, 0.7]
];

// Workbench cart is at (2.35, 0.1, 4.0) with front sign at (2.35, 1.6, 4.39) and road at z = 6.0.
// Placing the shared sculpted fruit tree at (3.65, 2.55) puts it cleanly behind-right of the workbench,
// clear of the '도토리 우체국' / '마음을 잇는 우체국' signs, resident faces, and walking lanes.
// Dongdong stands in the front yard of cottage [4,8] beside stepping stones [6,8] at (-6.95, -1.2).
export const PAINT_SCALE_SPOT = [
  ['fruit-tree', 2.55, 2.45, 3.05],
  ['dongdong', -6.95, -1.2, 1.72],
  ['clover', -7.65, -0.55, 0.42],
  ['hydrangea', 9.65, 15.55, 0.68, 0.22]
];

export function landscape(world, props) {
  const group = new T.Group();
  group.name = 'landscape-props';
  world.scene.add(group);
  const loader = new T.TextureLoader();
  const cache = {};

  for (const [name, x, z, h, y = 0.1] of props) {
    if (name === 'fruit-tree' || name === 'white-blossom-tree') {
      const tree = new T.Group();
      const kind = name === 'fruit-tree' ? 'fruit' : 'cream';
      addShapedAccentTree(tree, kind);
      const bounds = new T.Box3().setFromObject(tree);
      const scale = h / (bounds.max.y - bounds.min.y);
      tree.name = name;
      tree.scale.setScalar(scale);
      tree.position.set(x, y - bounds.min.y * scale, z);
      const mesh = tree.children[0];
      const triCount = mesh?.geometry?.index ? mesh.geometry.index.count / 3 : 0;
      tree.userData = { name, kind, h, triangles: triCount };
      group.add(tree);
      continue;
    }

    const assetRel = name === 'dongdong'
      ? './assets/dongdong.webp'
      : `./assets/landscape/${name}.webp`;

    const tex = cache[name] ??= loader.load(
      new URL(assetRel, import.meta.url).href,
      t => {
        t.colorSpace = T.SRGBColorSpace;
        group.children
          .filter(s => s.userData?.name === name)
          .forEach(s => s.scale.set(s.userData.h * t.image.width / t.image.height, s.userData.h, 1));
      }
    );

    const matOpts = name === 'dongdong'
      ? { map: tex, transparent: true, alphaTest: 0.05 }
      : { map: tex, alphaTest: 0.45, transparent: false };
    const s = new T.Sprite(new T.SpriteMaterial(matOpts));
    s.name = name;
    s.center.set(0.5, 0.04);
    s.position.set(x, y, z);
    s.scale.set(h * 0.82, h, 1);
    s.userData = { name, h };
    group.add(s);
  }
  return group;
}
