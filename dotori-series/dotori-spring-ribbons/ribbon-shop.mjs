import * as T from '../dokdo-post-game/lib/three.module.min.js';
import { toWorld } from '../dokdo-post-game/village/grid.mjs';
import { BOUQUETS, svgBouquet } from './ribbon-art.mjs';

function makeSignTexture(text, subtext = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff6e3';
  ctx.strokeStyle = '#c89b6e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 148, 28);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e6cda8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 124, 18);
  ctx.stroke();

  for (const [x, col] of [[44, '#e87266'], [468, '#7db875']]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, 80, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  if (subtext) {
    ctx.fillStyle = '#b85b4c';
    ctx.font = '800 24px "Malgun Gothic", sans-serif';
    ctx.fillText(subtext, 256, 54);
    ctx.fillStyle = '#2d533f';
    ctx.font = '900 46px "Malgun Gothic", sans-serif';
    ctx.fillText(text, 256, 114);
  } else {
    ctx.fillStyle = '#2d533f';
    ctx.font = '900 50px "Malgun Gothic", sans-serif';
    ctx.fillText(text, 256, 98);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeRibbonRulerTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff7e6';
  ctx.strokeStyle = '#b88c5a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 180, 24);
  ctx.fill();
  ctx.stroke();

  // Coral pink cloth ribbon stretched to half (4/8) on the wooden ruler board
  ctx.fillStyle = '#f3ead4';
  ctx.strokeStyle = '#7b6647';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(36, 54, 440, 76, 14);
  ctx.fill();
  ctx.stroke();

  const grad = ctx.createLinearGradient(36, 54, 36, 130);
  grad.addColorStop(0, '#f59c92');
  grad.addColorStop(0.45, '#e87266');
  grad.addColorStop(1, '#c9564b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(39, 57, 217, 70, 11);
  ctx.fill();

  // Stitched cloth edge & 8 ruler ticks
  ctx.strokeStyle = 'rgba(255,248,236,0.75)';
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(46, 65);
  ctx.lineTo(252, 65);
  ctx.moveTo(46, 119);
  ctx.lineTo(252, 119);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 1; i < 8; i++) {
    const x = 36 + (440 * i) / 8;
    ctx.strokeStyle = i === 4 ? '#234a36' : 'rgba(55,78,62,0.55)';
    ctx.lineWidth = i === 4 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(x, 54);
    ctx.lineTo(x, 130);
    ctx.stroke();
  }

  ctx.fillStyle = '#2d533f';
  ctx.font = '900 28px "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('코랄 리본 눈금판', 256, 166);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeBouquetSprite(loader, id, state, scaleH = 0.92) {
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgBouquet(id, state, 'shop-' + id + '-' + state));
  const map = loader.load(url);
  map.colorSpace = T.SRGBColorSpace;
  const sp = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, alphaTest: 0.04 }));
  sp.center.set(0.5, 0.08);
  sp.scale.set(scaleH * 0.72, scaleH, 1);
  return sp;
}

function buildRibbonSpool(matCache, color, x, y, z, rotZ = 0, scale = 1) {
  const g = new T.Group();
  const mat = (hex) => {
    if (!matCache.has(hex)) matCache.set(hex, new T.MeshStandardMaterial({ color: hex, roughness: 0.82 }));
    return matCache.get(hex);
  };
  const rimGeo = new T.CylinderGeometry(0.115 * scale, 0.115 * scale, 0.026 * scale, 18);
  const coreGeo = new T.CylinderGeometry(0.098 * scale, 0.098 * scale, 0.16 * scale, 18);
  const top = new T.Mesh(rimGeo, mat('#f3e3c3'));
  top.position.y = 0.09 * scale;
  const bot = new T.Mesh(rimGeo, mat('#f3e3c3'));
  bot.position.y = -0.09 * scale;
  const core = new T.Mesh(coreGeo, mat(color));
  g.add(top, bot, core);
  g.position.set(x, y, z);
  g.rotation.z = rotZ;
  return g;
}

export function decorateRibbonVillage(scene) {
  const world = scene.world;
  const loader = new T.TextureLoader();
  const matCache = new Map();
  const mat = (hex) => {
    if (!matCache.has(hex)) matCache.set(hex, new T.MeshStandardMaterial({ color: hex, roughness: 0.86 }));
    return matCache.get(hex);
  };
  const addBox = (parent, hex, x, y, z, w, h, d) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(hex));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // 1. Re-label shared post-office signs & hide postal-only props around Kkomi so bouquets & ribbons take center stage
  const porch = world.scene.getObjectByName('꽃 편지 우체국');
  if (porch) {
    porch.traverse((o) => {
      if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && Math.abs(o.position.y - 2.95) < 0.2) {
        o.material = o.material.clone();
        o.material.map = makeSignTexture('꼬미의 리본 작업대', '봄 씨앗마당');
        o.material.transparent = true;
        o.material.alphaTest = 0.08;
        o.material.needsUpdate = true;
      }
    });
  }
  const seaLane = world.scene.getObjectByName('바다 우편길');
  if (seaLane) seaLane.visible = false;
  const kkomiYard = world.scene.getObjectByName('주민 우편 정원 5');
  if (kkomiYard) kkomiYard.visible = false;
  const pWorld = toWorld(9, 11);
  for (const child of world.scene.children) {
    if (child.isGroup && Math.hypot(child.position.x - (pWorld.x + 1.15), child.position.z - (pWorld.z - 2.0)) < 0.35) {
      child.traverse((o) => {
        if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.position.y > 1.3) {
          o.material = o.material.clone();
          o.material.map = makeSignTexture('봄 리본 작업대');
          o.material.transparent = true;
          o.material.alphaTest = 0.08;
          o.material.needsUpdate = true;
        }
      });
    }
  }

  // 2. Build Kkomi's Spring Bouquet & Ribbon Shop stall behind/beside Kkomi (r5 at [13, 15])
  const root = new T.Group();
  root.name = 'kkomi-spring-ribbon-shop';

  const stall = new T.Group();
  stall.position.set(9.05, 0.11, 14.35);
  stall.rotation.y = 0.22;
  root.add(stall);

  const pad = new T.Mesh(new T.CylinderGeometry(1.62, 1.7, 0.045, 28), mat('#efe3c8'));
  pad.position.set(0, 0.02, 0.08);
  pad.receiveShadow = true;
  stall.add(pad);

  addBox(stall, '#c8a273', 0, 0.68, 0, 1.98, 0.11, 0.8);
  addBox(stall, '#fff5e1', 0, 0.742, 0, 1.84, 0.018, 0.68);
  addBox(stall, '#b38b5d', 0, 0.36, 0, 1.78, 0.54, 0.62);
  addBox(stall, '#f7ebd2', 0, 0.38, 0.318, 1.58, 0.40, 0.02);

  for (const x of [-0.90, 0.90]) {
    for (const z of [-0.30, 0.30]) {
      addBox(stall, '#a88256', x, 1.32, z, 0.075, 1.32, 0.075);
    }
  }
  const stripeColors = ['#e87266', '#fff6e4', '#7db875', '#fff6e4', '#f2b84b', '#fff6e4', '#e87266'];
  for (let i = 0; i < stripeColors.length; i++) {
    const sx = -0.84 + i * 0.28;
    const roof = addBox(stall, stripeColors[i], sx, 2.02, 0.04, 0.285, 0.075, 1.06);
    roof.rotation.x = 0.14;
    const valance = new T.Mesh(
      new T.CylinderGeometry(0.14, 0.14, 0.04, 14, 1, false, 0, Math.PI),
      mat(stripeColors[i])
    );
    valance.rotation.x = Math.PI / 2;
    valance.rotation.z = Math.PI;
    valance.position.set(sx, 1.93, 0.56);
    stall.add(valance);
  }

  const shopSignTexture = makeSignTexture('봄 리본 가게', '꼬미의 꽃다발');
  const displaySignTexture = makeSignTexture('기념 꽃다발 전시', '봄 리본 가게');
  const signMesh = new T.Mesh(
    new T.PlaneGeometry(1.76, 0.54),
    new T.MeshStandardMaterial({
      map: shopSignTexture,
      side: T.DoubleSide,
      roughness: 0.9,
      transparent: true,
      alphaTest: 0.08,
    })
  );
  signMesh.position.set(0, 2.38, 0.32);
  stall.add(signMesh);

  // Spools & Bouquets on the main counter
  stall.add(buildRibbonSpool(matCache, '#e87266', -0.66, 0.87, 0.14, 0, 1.15));
  stall.add(buildRibbonSpool(matCache, '#f2b84b', -0.35, 0.87, 0.19, 0, 1.1));
  stall.add(buildRibbonSpool(matCache, '#7db875', -0.50, 0.81, -0.08, Math.PI / 2, 1.08));

  const ribbons = [];
  for (const [side, col1, col2] of [[-1, '#e87266', '#f2b84b'], [1, '#7db875', '#efb5c5']]) {
    for (const [dz, col, len] of [[-0.06, col1, 0.54], [0.08, col2, 0.44]]) {
      const tail = new T.Mesh(new T.PlaneGeometry(0.09, len), new T.MeshStandardMaterial({ color: col, side: T.DoubleSide, roughness: 0.75 }));
      tail.position.set(side * 0.94, 1.66 - len / 2, 0.30 + dz);
      stall.add(tail);
      ribbons.push({ mesh: tail, phase: side + dz * 8 });
    }
  }

  const bTulip = makeBouquetSprite(loader, 'tulip', 'tied', 1.08);
  bTulip.position.set(0.02, 0.76, 0.16);
  const bSakura = makeBouquetSprite(loader, 'sakura', 'tied', 1.04);
  bSakura.position.set(0.58, 0.76, 0.06);
  stall.add(bTulip, bSakura);

  const bucketGeo = new T.CylinderGeometry(0.23, 0.18, 0.40, 16);
  const stand = new T.Group();
  stand.position.set(1.28, 0, 0.42);
  stall.add(stand);
  const b1 = new T.Mesh(bucketGeo, mat('#fff3dc'));
  b1.position.set(0, 0.20, 0);
  const b1Band = new T.Mesh(new T.CylinderGeometry(0.235, 0.235, 0.055, 16), mat('#f2b84b'));
  b1Band.position.set(0, 0.29, 0);
  const bFreesia = makeBouquetSprite(loader, 'freesia', 'tied', 1.02);
  bFreesia.position.set(0, 0.27, 0.02);
  stand.add(b1, b1Band, bFreesia);

  // 3. Foreground Showcase Table right beside Kkomi & Mongsil (replaces old postal bench!):
  //    Representative Spring Tulip Bouquet (Coral Pink Ribbon) + Measured Coral Ribbon Board in plain sight!
  const heroTable = new T.Group();
  heroTable.position.set(9.55, 0.11, 17.35);
  heroTable.rotation.y = 0.52;
  root.add(heroTable);

  addBox(heroTable, '#c8a273', 0, 0.42, 0, 1.38, 0.09, 0.62);
  addBox(heroTable, '#fff6e3', 0, 0.472, 0, 1.26, 0.018, 0.50);
  for (const dx of [-0.54, 0.54]) {
    addBox(heroTable, '#9f7d54', dx, 0.21, 0, 0.08, 0.42, 0.44);
  }

  // Hero Spring Tulip Bouquet with Coral Pink Ribbon on the showcase table
  const heroVase = new T.Mesh(new T.CylinderGeometry(0.20, 0.15, 0.34, 16), mat('#fff4de'));
  heroVase.position.set(-0.34, 0.64, 0.02);
  const heroVaseBand = new T.Mesh(new T.CylinderGeometry(0.205, 0.205, 0.05, 16), mat('#e87266'));
  heroVaseBand.position.set(-0.34, 0.70, 0.02);
  const heroTulip = makeBouquetSprite(loader, 'tulip', 'tied', 1.24);
  heroTulip.position.set(-0.34, 0.68, 0.06);
  heroTable.add(heroVase, heroVaseBand, heroTulip);

  // Coral Pink Silk Spool + Angled Measured Ribbon Ruler Board right next to the hero bouquet
  heroTable.add(buildRibbonSpool(matCache, '#e87266', 0.02, 0.58, 0.14, 0, 1.15));
  const rulerBoard = new T.Mesh(
    new T.PlaneGeometry(0.76, 0.30),
    new T.MeshStandardMaterial({
      map: makeRibbonRulerTexture(),
      roughness: 0.85,
      transparent: true,
      alphaTest: 0.06,
    })
  );
  rulerBoard.position.set(0.34, 0.58, 0.02);
  rulerBoard.rotation.x = -0.62;
  heroTable.add(rulerBoard);

  // Keep a display copy of each delivered bouquet on the existing shop counter.
  const displaySlots = [bTulip, bSakura].map((sample) => {
    const holder = new T.Group();
    holder.position.copy(sample.position);
    stall.add(holder);
    return { holder, sample, variants: new Map(), shown: null };
  });
  function updateDeliveredDisplay(state) {
    const hasDelivery = state.delivered[1] || state.delivered[2];
    signMesh.material.map = hasDelivery ? displaySignTexture : shopSignTexture;
    displaySlots.forEach((slot, index) => {
      const order = index + 1;
      const savedId = state.bouquet[order];
      const id = state.delivered[order] ? (Object.hasOwn(BOUQUETS, savedId) ? savedId : order === 2 ? 'sakura' : 'tulip') : null;
      slot.sample.visible = !hasDelivery;
      if (slot.shown === id) return;
      if (slot.shown) slot.variants.get(slot.shown).visible = false;
      slot.shown = id;
      if (!id) return;
      if (!slot.variants.has(id)) {
        const bouquet = makeBouquetSprite(loader, id, 'tied', 1.08);
        bouquet.name = 'delivered-bouquet-' + order;
        bouquet.userData.bouquet = id;
        const stand = new T.Group();
        const base = new T.Mesh(
          new T.CylinderGeometry(0.23, 0.25, 0.06, 16),
          mat(BOUQUETS[id].ribbonColor),
        );
        base.position.y = -0.015;
        stand.add(base, bouquet);
        slot.holder.add(stand);
        slot.variants.set(id, stand);
      }
      slot.variants.get(id).visible = true;
    });
  }

  // Blossom arch framing the shop approach
  const archGroup = new T.Group();
  archGroup.position.set(10.8, 0.11, 14.05);
  root.add(archGroup);
  for (const side of [-1, 1]) {
    addBox(archGroup, '#b48f63', side * 1.32, 1.05, 0, 0.09, 2.1, 0.09);
  }
  const archRing = new T.Mesh(new T.TorusGeometry(1.32, 0.055, 8, 28, Math.PI), mat('#b48f63'));
  archRing.position.set(0, 2.1, 0);
  archGroup.add(archRing);
  const petalColors = ['#f6b8c6', '#fff2d6', '#e87266', '#cbe8c7'];
  const blossomGeo = new T.SphereGeometry(0.13, 8, 6);
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    const puff = new T.Mesh(blossomGeo, mat(petalColors[i % petalColors.length]));
    puff.position.set(Math.cos(a) * 1.32, 2.1 + Math.sin(a) * 1.32, (i % 2 ? 0.04 : -0.04));
    puff.scale.set(1.15, 0.9, 0.95);
    archGroup.add(puff);
  }

  // Matching Spring Tulip Bouquet & Coral Spool display right beside Workbench P [9, 11]
  const benchDecor = new T.Group();
  benchDecor.position.set(pWorld.x + 2.05, 0.11, pWorld.z - 1.55);
  const wbBucket = new T.Mesh(bucketGeo, mat('#fff3dc'));
  wbBucket.position.set(0, 0.20, 0);
  const wbBand = new T.Mesh(new T.CylinderGeometry(0.235, 0.235, 0.05, 16), mat('#e87266'));
  wbBand.position.set(0, 0.29, 0);
  const wbTulip = makeBouquetSprite(loader, 'tulip', 'tied', 1.08);
  wbTulip.position.set(0, 0.27, 0);
  benchDecor.add(wbBucket, wbBand, wbTulip, buildRibbonSpool(matCache, '#e87266', -0.36, 0.12, 0.24, 0, 1.15));
  root.add(benchDecor);

  world.scene.add(root);

  const prevFrame = world.frame.bind(world);
  world.frame = (dt, time, reduced) => {
    root.visible = !world.dokdo;
    if (root.visible && !reduced) {
      for (const r of ribbons) {
        r.mesh.rotation.z = Math.sin(time * 2.2 + r.phase) * 0.09;
      }
    }
    prevFrame(dt, time, reduced);
  };

  return updateDeliveredDisplay;
}

export function placePlayerAtFirstImpression(scene, storageKey) {
  let saved = null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) saved = JSON.parse(raw);
  } catch {}

  if (saved?.island === 'dokdo') return;

  const step = saved?.step;
  const p = scene.world.player.g;
  if (step === 'P') {
    const q = scene.point('P');
    if (q) {
      p.position.set(q.x, q.y, q.z + 0.45);
      p.rotation.y = Math.PI;
    }
  } else if (step === 'H') {
    const q = scene.point('H');
    if (q) {
      p.position.set(q.x, q.y, q.z - 0.5);
      p.rotation.y = 0;
    }
  } else {
    p.position.set(10.15, 0.103, 16.32);
    p.rotation.y = 2.45;
    const kkomi = scene.world.people?.find(actor => actor.id === 'f');
    if (kkomi) {
      kkomi.g.rotation.y = Math.atan2(p.position.x - kkomi.g.position.x, p.position.z - kkomi.g.position.z);
    }
  }
  scene.follow();
  scene.world.zoom = scene.world.targetZoom;
}
