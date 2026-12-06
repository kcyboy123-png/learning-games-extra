// Riverside exhibit for Dongdong's Paint Scale: signboard + two graduated 3D paint tubs (order & remaining) + mix tub.
import * as T from './lib/three.module.min.js';

export function exhibit(world, [x, z], kind) {
  const g = new T.Group();
  g.name = 'riverside-exhibit';
  g.position.set(x, 0.1, z);
  g.visible = false;
  world.scene.add(g);

  const wood = new T.MeshLambertMaterial({ color: '#7a5a3a' });
  const shelfWood = new T.MeshLambertMaterial({ color: '#9c7750' });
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

  let face;
  const tubs = [];

  if (kind === 'paint-scale') {
    // Wooden display stand + back board (kept compact so '바다 우편길' sign stays completely clear)
    box(0.08, 1.84, 0.08, -0.82, 0.92, -0.16);
    box(0.08, 1.84, 0.08, 0.82, 0.92, -0.16);
    box(1.76, 0.08, 0.13, 0, 1.80, -0.16);
    face = plane(1.56, 1.02);
    face.position.set(0, 1.22, -0.10);

    // Front counter for 3D graduated paint tubs
    box(1.68, 0.08, 0.44, 0, 0.56, 0.16, shelfWood);
    box(0.08, 0.56, 0.08, -0.74, 0.28, 0.32);
    box(0.08, 0.56, 0.08, 0.74, 0.28, 0.32);

    const glassMat = new T.MeshStandardMaterial({
      color: '#eef7ff',
      transparent: true,
      opacity: 0.36,
      roughness: 0.2,
      depthWrite: false
    });
    const specs = [
      { key: 'order', px: -0.46, r: 0.155, h: 0.48, paint: '#2e7de1', ring: '#e06d2b' },
      { key: 'remain', px: 0.04, r: 0.155, h: 0.48, paint: '#2e7de1', ring: '#2f7d4e' },
      { key: 'mix', px: 0.50, r: 0.13, h: 0.42, paint: '#7b4ec2', ring: '#d89b2b' }
    ];
    for (const sp of specs) {
      const shell = new T.Mesh(new T.CylinderGeometry(sp.r, sp.r, sp.h, 20, 1, true), glassMat);
      shell.position.set(sp.px, 0.60 + sp.h / 2, 0.20);
      const base = new T.Mesh(
        new T.CylinderGeometry(sp.r * 1.04, sp.r * 1.04, 0.03, 20),
        new T.MeshLambertMaterial({ color: '#d9d2c2' })
      );
      base.position.set(sp.px, 0.615, 0.20);
      const liquid = new T.Mesh(
        new T.CylinderGeometry(sp.r * 0.89, sp.r * 0.89, 1, 20),
        new T.MeshStandardMaterial({ color: sp.paint, roughness: 0.35 })
      );
      const levelRing = new T.Mesh(
        new T.TorusGeometry(sp.r * 1.03, 0.013, 8, 24),
        new T.MeshBasicMaterial({ color: sp.ring })
      );
      levelRing.rotation.x = Math.PI / 2;
      g.add(base, liquid, shell, levelRing);
      tubs.push({ ...sp, liquid, levelRing });
    }
  } else {
    box(0.08, 1.6, 0.08, -0.95, 0.8, 0);
    box(0.08, 1.6, 0.08, 0.95, 0.8, 0);
    box(2, 0.04, 0.04, 0, 1.5, 0);
    face = plane(1.5, 1);
    face.position.set(0, 0.98, 0.04);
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
    paint({ face: fc, ratios }) {
      textures.splice(0).forEach(t => t.dispose());
      face.material.map = texture(fc);
      face.material.needsUpdate = true;
      if (ratios && tubs.length) {
        for (const tb of tubs) {
          const ratio = Math.max(0.04, Math.min(0.96, Number(ratios[tb.key]) || 0.3));
          const fillH = (tb.h - 0.04) * ratio;
          tb.liquid.scale.set(1, fillH, 1);
          tb.liquid.position.set(tb.px, 0.63 + fillH / 2, 0.20);
          tb.levelRing.position.set(tb.px, 0.63 + fillH, 0.20);
        }
      }
    },
    show(visible) { g.visible = visible; },
    get visible() { return g.visible; },
    group: g,
    tubs,
    pop() {
      g.visible = true;
      popStart = performance.now();
      requestAnimationFrame(grow);
    }
  };
}
