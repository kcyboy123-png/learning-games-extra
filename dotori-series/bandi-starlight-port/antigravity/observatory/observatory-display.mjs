const TARGET_HEIGHTS = [1, 1, 0, 3, 1, 0, 1, 2, 1];
const COLS = [0, 1, 2];
const ROWS = [0, 3, 6];

export function validObservatoryReward({ tower, base } = {}) {
  const heights = tower?.heights;
  return (
    base?.done === true &&
    base.volumeCm3 === 24 &&
    Array.isArray(base.sizeCm) &&
    base.sizeCm.length === 3 &&
    [4, 3, 2].every((n, i) => base.sizeCm[i] === n) &&
    tower?.done === true &&
    tower.width === 3 &&
    tower.depth === 3 &&
    Array.isArray(heights) &&
    heights.length === 9 &&
    heights.every(
      (n, i) => Number.isInteger(n) && n >= 0 && n <= 3 && Boolean(n) === Boolean(TARGET_HEIGHTS[i])
    ) &&
    heights.reduce((sum, n) => sum + n, 0) === tower.cubeCount &&
    COLS.every(
      (x) =>
        Math.max(heights[x], heights[x + 3], heights[x + 6]) ===
        Math.max(TARGET_HEIGHTS[x], TARGET_HEIGHTS[x + 3], TARGET_HEIGHTS[x + 6])
    ) &&
    ROWS.every(
      (i) =>
        Math.max(...heights.slice(i, i + 3)) ===
        Math.max(...TARGET_HEIGHTS.slice(i, i + 3))
    )
  );
}

function createSurfaceTexture(THREE, kind, resources) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let seed = kind === 'wood' ? 4177 : 9137;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 900; i++) {
    const v = 182 + Math.floor(rand() * 64);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.24)`;
    ctx.fillRect(rand() * 128, rand() * 128, 1 + rand() * 2.4, 1 + rand() * 2.4);
  }

  if (kind === 'wood') {
    for (let i = 0; i < 48; i++) {
      ctx.strokeStyle = i % 3 ? 'rgba(112,82,50,0.22)' : 'rgba(255,245,220,0.34)';
      ctx.lineWidth = 0.6 + rand() * 0.9;
      ctx.beginPath();
      const x0 = rand() * 128;
      ctx.moveTo(x0, 0);
      for (let y = 0; y <= 128; y += 8) {
        ctx.lineTo(x0 + Math.sin(y * 0.07 + i) * 1.8, y);
      }
      ctx.stroke();
    }
    for (const [kx, ky] of [[36, 44], [94, 88]]) {
      for (let r = 1; r <= 6; r++) {
        ctx.strokeStyle = 'rgba(105,74,46,0.18)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 1.4, r * 3.1, 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const y of [32, 64, 96]) {
      ctx.fillStyle = 'rgba(92,64,38,0.16)';
      ctx.fillRect(0, y, 128, 1.2);
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const x = rand() * 128;
      const y = rand() * 128;
      const r = 8 + rand() * 20;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, i % 2 ? 'rgba(135,132,118,0.18)' : 'rgba(255,252,240,0.34)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 110; i++) {
      ctx.strokeStyle = i % 3 ? 'rgba(116,112,98,0.18)' : 'rgba(255,248,230,0.38)';
      ctx.lineWidth = 0.7;
      const x = rand() * 128;
      const y = rand() * 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2 + rand() * 5, y + rand() * 2 - 1);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  resources.add(texture);
  return texture;
}

export function createObservatoryDisplay(THREE, result, options = {}) {
  if (!result || !validObservatoryReward(result)) return null;

  const initialLit = options.lit !== false;
  const group = new THREE.Group();
  group.name = 'bandi-r4-observatory';

  const resources = new Set();
  const noPick = () => {};
  let disposed = false;

  const woodMap = createSurfaceTexture(THREE, 'wood', resources);
  const stoneMap = createSurfaceTexture(THREE, 'stone', resources);

  function mat(color, kind, extra = {}) {
    const map = kind === 'wood' ? woodMap : kind === 'stone' ? stoneMap : null;
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: kind === 'wood' ? 0.84 : kind === 'stone' ? 0.93 : 0.72,
      ...(map ? { map, bumpMap: map, bumpScale: kind === 'wood' ? 0.02 : 0.016 } : {}),
      ...extra,
    });
    resources.add(material);
    return material;
  }

  function addMesh(name, geometry, material, x, y, z, parent = group, cast = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.raycast = noPick;
    parent.add(mesh);
    resources.add(geometry);
    return mesh;
  }

  const stonePlinthMat = mat(0xb8ac90, 'stone');
  const stoneMortarMat = mat(0xa3957b, 'stone');
  const stoneBlockMat = mat(0xffffff, 'stone');
  const timberFrameMat = mat(0x8e6b4a, 'wood');
  const timberTrimMat = mat(0xa9805a, 'wood');
  const woodLevels = [
    mat(0xd7b384, 'wood'),
    mat(0xbe8e61, 'wood'),
    mat(0x9e6d45, 'wood'),
  ];
  const slateHoodMat = mat(0x547064, null, { roughness: 0.66, metalness: 0.08 });
  const brassMat = mat(0xcfa968, null, { roughness: 0.48, metalness: 0.25 });
  const snowMat = mat(0xf4f6ef, null, { roughness: 0.95 });
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x36422d,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  resources.add(shadowMat);

  // 바닥 접지 그림자와 돌 기단 테두리
  const shadowGeo = new THREE.CircleGeometry(1.12, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const groundShadow = addMesh('observatory-shadow', shadowGeo, shadowMat, 0, 0.012, 0.08, group, false);
  groundShadow.scale.set(1.02, 1, 0.86);

  addMesh('stone-curb', new THREE.BoxGeometry(1.72, 0.06, 1.32), stonePlinthMat, 0, 0.03, 0);

  // 받침 4×3×2 = 24 cm³ 돌 블록 구조 보존 (가로 4칸 × 세로 3줄 × 2층 = 24개)
  const baseUnit = 0.39;
  const baseW = 4 * baseUnit; // 1.56
  const baseD = 3 * baseUnit; // 1.17
  const baseH = 2 * baseUnit; // 0.78
  const baseCore = addMesh(
    'observation-base',
    new THREE.BoxGeometry(baseW - 0.05, baseH - 0.04, baseD - 0.05),
    stoneMortarMat,
    0,
    0.06 + baseH / 2,
    0
  );
  baseCore.userData = { volumeCm3: 24, sizeCm: [4, 3, 2], unitBlocks: 24 };

  const unitStoneGeo = new THREE.BoxGeometry(baseUnit - 0.022, baseUnit - 0.024, baseUnit - 0.022);
  const unitStones = new THREE.InstancedMesh(unitStoneGeo, stoneBlockMat, 24);
  unitStones.name = 'base-stone-grid';
  unitStones.castShadow = true;
  unitStones.receiveShadow = true;
  unitStones.raycast = noPick;
  resources.add(unitStoneGeo);

  const dummy = new THREE.Object3D();
  const stonePalette = [
    new THREE.Color(0xd7cfb9),
    new THREE.Color(0xcbc0a4),
    new THREE.Color(0xbfb396),
  ];
  let stoneIdx = 0;
  for (let layer = 0; layer < 2; layer++) {
    for (let rz = 0; rz < 3; rz++) {
      for (let cx = 0; cx < 4; cx++) {
        dummy.position.set(
          (cx - 1.5) * baseUnit,
          0.06 + (layer + 0.5) * baseUnit,
          (rz - 1) * baseUnit
        );
        dummy.updateMatrix();
        unitStones.setMatrixAt(stoneIdx, dummy.matrix);
        unitStones.setColorAt(stoneIdx, stonePalette[(cx + rz + layer) % 3]);
        stoneIdx++;
      }
    }
  }
  unitStones.instanceMatrix.needsUpdate = true;
  if (unitStones.instanceColor) unitStones.instanceColor.needsUpdate = true;
  group.add(unitStones);

  // 받침 상판 나무 마루 테두리와 모서리 기둥
  const deckTop = 0.06 + baseH + 0.05; // 0.89
  addMesh('timber-deck', new THREE.BoxGeometry(baseW + 0.08, 0.055, baseD + 0.08), timberFrameMat, 0, deckTop - 0.027, 0);

  const cornerGeo = new THREE.BoxGeometry(0.075, baseH + 0.05, 0.075);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh('base-corner-post', cornerGeo, timberFrameMat, sx * (baseW / 2 - 0.01), 0.06 + baseH / 2, sz * (baseD / 2 - 0.01));
    }
  }

  // 뒤쪽 낮은 나무 난간과 얇은 첫눈 장식
  const postGeo = new THREE.BoxGeometry(0.05, 0.24, 0.05);
  for (const rx of [-0.72, 0, 0.72]) {
    addMesh('rail-post', postGeo, timberFrameMat, rx, deckTop + 0.12, -baseD / 2 + 0.02);
  }
  addMesh('rail-bar', new THREE.BoxGeometry(1.5, 0.04, 0.045), timberTrimMat, 0, deckTop + 0.22, -baseD / 2 + 0.02);
  addMesh('snow-ledge', new THREE.BoxGeometry(1.46, 0.022, 0.055), snowMat, 0, deckTop + 0.248, -baseD / 2 + 0.02, group, false);

  // 포리가 다가와 등불을 올리는 앞쪽 나무 계단과 디딤돌
  addMesh('front-step-upper', new THREE.BoxGeometry(0.56, 0.22, 0.22), timberFrameMat, -0.32, 0.17, baseD / 2 + 0.13);
  addMesh('front-step-tread-1', new THREE.BoxGeometry(0.6, 0.038, 0.25), timberTrimMat, -0.32, 0.29, baseD / 2 + 0.13);
  addMesh('front-step-lower', new THREE.BoxGeometry(0.56, 0.11, 0.22), timberFrameMat, -0.32, 0.085, baseD / 2 + 0.34);
  addMesh('front-step-tread-2', new THREE.BoxGeometry(0.6, 0.035, 0.25), timberTrimMat, -0.32, 0.15, baseD / 2 + 0.34);

  const stepStoneGeo = new THREE.CylinderGeometry(0.17, 0.19, 0.032, 10);
  addMesh('approach-stone-1', stepStoneGeo, stonePlinthMat, -0.26, 0.02, baseD / 2 + 0.62, group, false);
  addMesh('approach-stone-2', stepStoneGeo, stonePlinthMat, -0.14, 0.02, baseD / 2 + 0.92, group, false);

  // 아이가 쌓은 3×3 열별 높이 나무 블록 보존
  const heights = result.tower.heights.slice();
  const pitch = 0.37;
  const blockH = 0.36;
  const cubeGeo = new THREE.BoxGeometry(0.346, blockH - 0.008, 0.346);
  const capGeo = new THREE.BoxGeometry(0.358, 0.024, 0.358);
  const snowCapGeo = new THREE.BoxGeometry(0.28, 0.016, 0.28);

  const maxH = Math.max(...heights);
  const peak = heights.indexOf(maxH);

  heights.forEach((height, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = (col - 1) * pitch;
    const z = (row - 1) * pitch;
    for (let level = 0; level < height; level++) {
      const block = addMesh(
        'tower-block',
        cubeGeo,
        woodLevels[level],
        x,
        deckTop + blockH / 2 + level * blockH,
        z
      );
      block.userData = { index: i, col, row, level, columnHeight: height };
    }
    if (height > 0 && i !== peak) {
      const topY = deckTop + height * blockH;
      addMesh('column-cap', capGeo, timberFrameMat, x, topY + 0.012, z);
      addMesh('column-snow', snowCapGeo, snowMat, x, topY + 0.028, z, group, false);
    }
  });

  // 가장 높은 기둥 위의 별빛 등불대
  const peakX = (peak % 3 - 1) * pitch;
  const peakZ = (Math.floor(peak / 3) - 1) * pitch;
  const peakY = deckTop + heights[peak] * blockH;

  addMesh('beacon-cap-plate', capGeo, timberFrameMat, peakX, peakY + 0.012, peakZ);
  addMesh('beacon-seat', new THREE.CylinderGeometry(0.145, 0.175, 0.08, 12), slateHoodMat, peakX, peakY + 0.06, peakZ);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: initialLit ? 0xffc857 : 0xd0dce0,
    emissive: new THREE.Color(initialLit ? 0xff8c1a : 0x000000),
    emissiveIntensity: initialLit ? 2.2 : 0,
    roughness: 0.28,
  });
  resources.add(beaconMat);

  const beaconCore = addMesh(
    initialLit ? 'lit-beacon' : 'unlit-beacon',
    new THREE.CylinderGeometry(0.102, 0.118, 0.245, 12),
    beaconMat,
    peakX,
    peakY + 0.215,
    peakZ,
    group,
    false
  );

  const mullionGeo = new THREE.BoxGeometry(0.018, 0.25, 0.018);
  for (const [mx, mz] of [[-0.095, -0.095], [0.095, -0.095], [-0.095, 0.095], [0.095, 0.095]]) {
    addMesh('beacon-mullion', mullionGeo, slateHoodMat, peakX + mx, peakY + 0.215, peakZ + mz, group, false);
  }

  addMesh('beacon-roof', new THREE.ConeGeometry(0.19, 0.155, 8), slateHoodMat, peakX, peakY + 0.41, peakZ);
  addMesh('beacon-snow-rim', new THREE.TorusGeometry(0.148, 0.018, 6, 12), snowMat, peakX, peakY + 0.358, peakZ, group, false).rotation.x = Math.PI / 2;
  addMesh('beacon-finial', new THREE.SphereGeometry(0.034, 8, 6), brassMat, peakX, peakY + 0.5, peakZ, group, false);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffc44d,
    transparent: true,
    opacity: initialLit ? 0.48 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  resources.add(haloMat);
  const haloGlow = addMesh(
    'beacon-halo',
    new THREE.SphereGeometry(0.25, 14, 10),
    haloMat,
    peakX,
    peakY + 0.215,
    peakZ,
    group,
    false
  );
  haloGlow.visible = initialLit;

  const haloLight = new THREE.PointLight(0xffb347, initialLit ? 9.2 : 0, 3.4, 1.7);
  haloLight.name = 'beacon-point-light';
  haloLight.position.set(peakX, peakY + 0.25, peakZ);
  group.add(haloLight);

  // 포리가 등불을 켤 때 올라가는 작은 불씨와 점등 파동 (짧은 완성 연출용)
  const kindlingMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b5,
    emissive: 0xffa73d,
    emissiveIntensity: 1.35,
    roughness: 0.3,
  });
  resources.add(kindlingMat);
  const kindlingOrb = addMesh(
    'pori-kindling',
    new THREE.SphereGeometry(0.068, 10, 8),
    kindlingMat,
    -0.26,
    0.72,
    baseD / 2 + 0.55,
    group,
    false
  );
  kindlingOrb.visible = false;

  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a6,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  resources.add(pulseMat);
  const pulseGeo = new THREE.RingGeometry(0.16, 0.24, 24);
  const pulseRing = addMesh('ignition-ring', pulseGeo, pulseMat, peakX, peakY + 0.22, peakZ, group, false);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.visible = false;

  let lit = initialLit;

  function setLit(on) {
    if (disposed) return false;
    lit = Boolean(on);
    beaconCore.name = lit ? 'lit-beacon' : 'unlit-beacon';
    beaconMat.color.setHex(lit ? 0xffc857 : 0xd0dce0);
    beaconMat.emissive.setHex(lit ? 0xff8c1a : 0x000000);
    beaconMat.emissiveIntensity = lit ? 2.2 : 0;
    haloGlow.visible = lit;
    haloMat.opacity = lit ? 0.48 : 0;
    haloLight.intensity = lit ? 9.2 : 0;
    return lit;
  }

  const localScratch = new THREE.Vector3();
  function updateCeremony(progress, poriWorldPos, reduced = false) {
    if (disposed) return;
    if (reduced || progress >= 1) {
      kindlingOrb.visible = false;
      pulseRing.visible = false;
      if (!lit) setLit(true);
      return;
    }
    if (progress < 0.72) {
      // 포리 손 위치에서 등불 자리로 불씨가 호를 그리며 올라감
      group.updateMatrixWorld(true);
      localScratch.copy(poriWorldPos);
      group.worldToLocal(localScratch);
      const startX = localScratch.x + 0.08;
      const startY = Math.max(0.58, localScratch.y + 0.62);
      const startZ = localScratch.z - 0.12;
      const raise = Math.max(0, (progress - 0.36) / 0.36);
      const smooth = raise * raise * (3 - 2 * raise);
      kindlingOrb.visible = true;
      kindlingOrb.position.set(
        startX + (peakX - startX) * smooth,
        startY + (peakY + 0.215 - startY) * smooth + Math.sin(smooth * Math.PI) * 0.34,
        startZ + (peakZ - startZ) * smooth
      );
      kindlingOrb.scale.setScalar(0.85 + 0.25 * Math.sin(progress * Math.PI * 6));
      pulseRing.visible = false;
    } else {
      kindlingOrb.visible = false;
      if (!lit) setLit(true);
      const wave = Math.min(1, (progress - 0.72) / 0.28);
      pulseRing.visible = wave < 1;
      pulseRing.scale.setScalar(1 + wave * 2.4);
      pulseMat.opacity = (1 - wave) * 0.72;
    }
  }

  function tick(time, reduced = false) {
    if (disposed || !lit) return;
    if (reduced) {
      haloLight.intensity = 9.2;
      haloMat.opacity = 0.48;
      haloGlow.scale.setScalar(1);
      return;
    }
    const breath = Math.sin(time * 2.6);
    haloLight.intensity = 9.2 + breath * 0.6;
    haloMat.opacity = 0.46 + breath * 0.05;
    haloGlow.scale.setScalar(1 + breath * 0.045);
  }

  function beaconWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    return beaconCore.getWorldPosition(target);
  }

  function stepWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    target.set(-0.26, 0, baseD / 2 + 0.66);
    return group.localToWorld(target);
  }

  function pointLightCount() {
    let count = 0;
    group.traverse((obj) => {
      if (obj.isPointLight) count++;
    });
    return count;
  }

  function containsPoint(x, z, pad = 0.28) {
    const dx = Math.abs(x - group.position.x);
    const dz = z - group.position.z;
    const halfW = baseW / 2 + 0.08 + pad;
    const backD = baseD / 2 + 0.08 + pad;
    const frontD = baseD / 2 + 0.44 + pad;
    return dx < halfW && dz > -backD && dz < frontD;
  }

  function roadClearance(mapPaths = []) {
    const cx = group.position.x;
    const cz = group.position.z;
    const halfW = baseW / 2 + 0.06;
    const halfD = baseD / 2 + 0.06;
    let min = Infinity;
    for (const lane of mapPaths) {
      for (let i = 1; i < lane.length; i++) {
        const a = lane[i - 1];
        const b = lane[i];
        const vx = b.x - a.x;
        const vz = b.z - a.z;
        const lenSq = vx * vx + vz * vz || 1;
        for (let s = 0; s <= 16; s++) {
          const t = s / 16;
          const px = a.x + vx * t;
          const pz = a.z + vz * t;
          const ox = Math.max(0, Math.abs(px - cx) - halfW);
          const oz = Math.max(0, Math.abs(pz - cz) - halfD);
          min = Math.min(min, Math.hypot(ox, oz));
        }
        void lenSq;
      }
    }
    return min;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    unitStones.dispose();
    group.removeFromParent();
    for (const resource of resources) resource.dispose();
    resources.clear();
  }

  return {
    group,
    heights,
    columnHeights: [heights.slice(0, 3), heights.slice(3, 6), heights.slice(6, 9)],
    baseStoneCount: 24,
    isLit: () => lit,
    setLit,
    updateCeremony,
    tick,
    beaconWorldPosition,
    stepWorldPosition,
    pointLightCount,
    containsPoint,
    roadClearance,
    dispose,
  };
}
