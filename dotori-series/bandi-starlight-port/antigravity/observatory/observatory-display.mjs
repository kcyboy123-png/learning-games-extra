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

function createStarShape(THREE, outerR, innerR) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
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

export { createObservatoryStaging, createObservatoryStaging as createObservatorySiteMarker } from './observatory-staging.mjs';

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
  const baseWoodColors = [0xd7b384, 0xbe8e61, 0x9e6d45];
  const slateHoodMat = mat(0x547064, null, { roughness: 0.66, metalness: 0.08 });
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

  // 점등 시 잔디와 앞 계단에 퍼지는 따뜻한 등불 바닥 온기
  const groundGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffc759,
    transparent: true,
    opacity: initialLit ? 0.24 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  resources.add(groundGlowMat);
  const groundGlowGeo = new THREE.CircleGeometry(1.38, 28);
  groundGlowGeo.rotateX(-Math.PI / 2);
  const groundGlow = addMesh('warm-ground-glow', groundGlowGeo, groundGlowMat, -0.08, 0.018, 0.16, group, false);
  groundGlow.scale.set(1.06, 1, 0.92);
  groundGlow.visible = initialLit;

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
  const timberDeckMat = mat(0x8e6b4a, 'wood', {
    emissive: new THREE.Color(0xc87419),
    emissiveIntensity: initialLit ? 0.12 : 0,
  });
  addMesh('timber-deck', new THREE.BoxGeometry(baseW + 0.08, 0.055, baseD + 0.08), timberDeckMat, 0, deckTop - 0.027, 0);

  // 마루 상판에 맺히는 따뜻한 등불 반사광
  const deckGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffcc66,
    transparent: true,
    opacity: initialLit ? 0.22 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  resources.add(deckGlowMat);
  const deckGlowGeo = new THREE.CircleGeometry(0.68, 24);
  deckGlowGeo.rotateX(-Math.PI / 2);
  const deckGlow = addMesh('warm-deck-glow', deckGlowGeo, deckGlowMat, -0.1, deckTop + 0.004, 0, group, false);
  deckGlow.visible = initialLit;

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

  // 아이가 쌓은 3×3 열별 높이 나무 블록 보존 + 점등 시 실제 쌓은 모양 전체에 따뜻한 빛 반사 적용
  const heights = result.tower.heights.slice();
  const pitch = 0.37;
  const blockH = 0.36;
  const cubeGeo = new THREE.BoxGeometry(0.346, blockH - 0.008, 0.346);
  const capGeo = new THREE.BoxGeometry(0.358, 0.026, 0.358);
  const snowCapGeo = new THREE.BoxGeometry(0.275, 0.016, 0.275);
  const warmStudGeo = new THREE.SphereGeometry(0.03, 8, 6);

  const maxH = Math.max(...heights);
  const peak = heights.indexOf(maxH);
  const peakX = (peak % 3 - 1) * pitch;
  const peakZ = (Math.floor(peak / 3) - 1) * pitch;
  const peakY = deckTop + heights[peak] * blockH;

  const animatedBlocks = [];
  const warmBlockEntries = [];
  const columnStudMaterials = [];

  heights.forEach((height, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = (col - 1) * pitch;
    const z = (row - 1) * pitch;
    for (let level = 0; level < height; level++) {
      const baseY = deckTop + blockH / 2 + level * blockH;
      const distToBeacon = Math.hypot(x - peakX, baseY - (peakY + 0.22), z - peakZ);
      const warmWeight = Math.max(0.12, 0.34 - distToBeacon * 0.16);
      const blockMat = mat(baseWoodColors[level], 'wood', {
        emissive: new THREE.Color(0xd97917),
        emissiveIntensity: initialLit ? warmWeight : 0,
      });
      const block = addMesh('tower-block', cubeGeo, blockMat, x, baseY, z);
      block.userData = { index: i, col, row, level, columnHeight: height, baseY };
      animatedBlocks.push({ mesh: block, baseY, level, col, row });
      warmBlockEntries.push({ mat: blockMat, warmWeight });
    }
    if (height > 0 && i !== peak) {
      const topY = deckTop + height * blockH;
      const capMat = mat(0x8e6b4a, 'wood', {
        emissive: new THREE.Color(0xe0841f),
        emissiveIntensity: initialLit ? 0.22 : 0,
      });
      const capMesh = addMesh('column-cap', capGeo, capMat, x, topY + 0.013, z);
      const snowMesh = addMesh('column-snow', snowCapGeo, snowMat, x, topY + 0.029, z, group, false);
      // 각 기둥 꼭대기 앞모서리에 작은 황동 온기 등불알을 두어 학생이 쌓은 각 열 높이가 따뜻하게 드러나게 함
      const studMat = new THREE.MeshStandardMaterial({
        color: initialLit ? 0xffd778 : 0xb89c6f,
        emissive: new THREE.Color(initialLit ? 0xff9421 : 0x000000),
        emissiveIntensity: initialLit ? 1.55 : 0,
        roughness: 0.35,
      });
      resources.add(studMat);
      const studMesh = addMesh('column-warm-stud', warmStudGeo, studMat, x + 0.12, topY + 0.042, z + 0.12, group, false);
      columnStudMaterials.push({ capMat, studMat });
      animatedBlocks.push({ mesh: capMesh, baseY: topY + 0.013, level: height - 0.5, col, row });
      animatedBlocks.push({ mesh: snowMesh, baseY: topY + 0.029, level: height - 0.5, col, row });
      animatedBlocks.push({ mesh: studMesh, baseY: topY + 0.042, level: height - 0.5, col, row });
    }
  });

  // 가장 높은 기둥 위의 별빛 등불대 (그룹으로 묶어 탑 안착 시 함께 부드럽게 안착)
  const beaconAssembly = new THREE.Group();
  beaconAssembly.name = 'beacon-assembly';
  beaconAssembly.position.set(peakX, peakY, peakZ);
  group.add(beaconAssembly);

  addMesh('beacon-cap-plate', capGeo, timberFrameMat, 0, 0.013, 0, beaconAssembly);
  addMesh('beacon-seat', new THREE.CylinderGeometry(0.15, 0.18, 0.082, 12), slateHoodMat, 0, 0.062, 0, beaconAssembly);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: initialLit ? 0xffc64f : 0xd0dce0,
    emissive: new THREE.Color(initialLit ? 0xff8514 : 0x000000),
    emissiveIntensity: initialLit ? 2.45 : 0,
    roughness: 0.25,
  });
  resources.add(beaconMat);

  const beaconCore = addMesh(
    initialLit ? 'lit-beacon' : 'unlit-beacon',
    new THREE.CylinderGeometry(0.106, 0.122, 0.25, 12),
    beaconMat,
    0,
    0.218,
    0,
    beaconAssembly,
    false
  );

  // 등불 안쪽 따뜻한 심지 불꽃
  const wickMat = new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: initialLit ? 0.92 : 0,
  });
  resources.add(wickMat);
  const wickFlame = addMesh(
    'beacon-wick',
    new THREE.SphereGeometry(0.056, 10, 8),
    wickMat,
    0,
    0.21,
    0,
    beaconAssembly,
    false
  );
  wickFlame.scale.set(1, 1.35, 1);
  wickFlame.visible = initialLit;

  const mullionGeo = new THREE.BoxGeometry(0.018, 0.255, 0.018);
  for (const [mx, mz] of [[-0.098, -0.098], [0.098, -0.098], [-0.098, 0.098], [0.098, 0.098]]) {
    addMesh('beacon-mullion', mullionGeo, slateHoodMat, mx, 0.218, mz, beaconAssembly, false);
  }

  addMesh('beacon-roof', new THREE.ConeGeometry(0.195, 0.158, 8), slateHoodMat, 0, 0.415, 0, beaconAssembly);
  addMesh('beacon-snow-rim', new THREE.TorusGeometry(0.15, 0.018, 6, 12), snowMat, 0, 0.362, 0, beaconAssembly, false).rotation.x = Math.PI / 2;

  // 완성 전망대 꼭대기에도 별 표식(3D 황금 별 장식) 연결
  const finialStarMat = new THREE.MeshStandardMaterial({
    color: initialLit ? 0xffe074 : 0xcfa968,
    emissive: new THREE.Color(initialLit ? 0xff9b1f : 0x5c4116),
    emissiveIntensity: initialLit ? 1.45 : 0.2,
    roughness: 0.32,
  });
  resources.add(finialStarMat);
  const finialStarGeo = new THREE.ExtrudeGeometry(createStarShape(THREE, 0.105, 0.048), {
    depth: 0.032,
    bevelEnabled: false,
  });
  finialStarGeo.translate(0, 0, -0.016);
  const finialStar = addMesh('star-marker', finialStarGeo, finialStarMat, 0, 0.565, 0, beaconAssembly, false);
  finialStar.rotation.y = 0.58;
  const finialRimMat = new THREE.MeshBasicMaterial({ color: 0x7a4708, side: THREE.BackSide });
  resources.add(finialRimMat);
  const finialRim = addMesh('star-marker-rim', finialStarGeo, finialRimMat, 0, 0, 0, finialStar, false);
  finialRim.scale.set(1.18, 1.18, 1.1);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffc652,
    transparent: true,
    opacity: initialLit ? 0.52 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  resources.add(haloMat);
  const haloGlow = addMesh(
    'beacon-halo',
    new THREE.SphereGeometry(0.28, 14, 10),
    haloMat,
    0,
    0.22,
    0,
    beaconAssembly,
    false
  );
  haloGlow.visible = initialLit;

  const outerHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdf85,
    transparent: true,
    opacity: initialLit ? 0.22 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  resources.add(outerHaloMat);
  const outerHalo = addMesh(
    'beacon-outer-halo',
    new THREE.SphereGeometry(0.46, 14, 10),
    outerHaloMat,
    0,
    0.22,
    0,
    beaconAssembly,
    false
  );
  outerHalo.visible = initialLit;

  const haloLight = new THREE.PointLight(0xffb13d, initialLit ? 10.5 : 0, 4.0, 1.6);
  haloLight.name = 'beacon-point-light';
  haloLight.position.set(0, 0.25, 0);
  beaconAssembly.add(haloLight);

  // 포리가 등불을 켤 때 올라가는 따뜻한 등불 불씨 + 꼬리 별빛 입자 + 점등 파동
  const kindlingGroup = new THREE.Group();
  kindlingGroup.name = 'pori-kindling';
  kindlingGroup.visible = false;
  group.add(kindlingGroup);

  const kindlingMat = new THREE.MeshStandardMaterial({
    color: 0xfff5c4,
    emissive: 0xff961c,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });
  resources.add(kindlingMat);
  addMesh('pori-kindling-core', new THREE.SphereGeometry(0.082, 10, 8), kindlingMat, 0, 0, 0, kindlingGroup, false);

  const kindlingHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf5c,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  resources.add(kindlingHaloMat);
  addMesh('pori-kindling-halo', new THREE.SphereGeometry(0.16, 10, 8), kindlingHaloMat, 0, 0, 0, kindlingGroup, false);

  const trailMotes = Array.from({ length: 3 }, (_, idx) => {
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xffe48f,
      transparent: true,
      opacity: 0.65 - idx * 0.16,
      depthWrite: false,
    });
    resources.add(moteMat);
    const mote = addMesh(
      'pori-kindling-mote',
      new THREE.SphereGeometry(0.042 - idx * 0.008, 8, 6),
      moteMat,
      0,
      0,
      0,
      group,
      false
    );
    mote.visible = false;
    return mote;
  });

  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xffe596,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  resources.add(pulseMat);
  const pulseGeo = new THREE.RingGeometry(0.18, 0.29, 28);
  const pulseRing = addMesh('ignition-ring', pulseGeo, pulseMat, peakX, peakY + 0.22, peakZ, group, false);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.visible = false;

  let lit = initialLit;
  let warmth = initialLit ? 1 : 0;

  function applyWarmth(level) {
    warmth = Math.max(0, Math.min(1, level));
    const active = warmth > 0.02;
    lit = active;
    beaconCore.name = active ? 'lit-beacon' : 'unlit-beacon';
    beaconMat.color.setHex(active ? 0xffc64f : 0xd0dce0);
    beaconMat.emissive.setHex(active ? 0xff8514 : 0x000000);
    beaconMat.emissiveIntensity = 2.45 * warmth;

    wickFlame.visible = active;
    wickMat.opacity = 0.92 * warmth;

    finialStarMat.color.setHex(active ? 0xffe074 : 0xcfa968);
    finialStarMat.emissive.setHex(active ? 0xff9b1f : 0x5c4116);
    finialStarMat.emissiveIntensity = 0.2 + 1.25 * warmth;

    haloGlow.visible = active;
    outerHalo.visible = active;
    haloMat.opacity = 0.52 * warmth;
    outerHaloMat.opacity = 0.22 * warmth;
    haloLight.intensity = 10.5 * warmth;

    groundGlow.visible = active;
    groundGlowMat.opacity = 0.24 * warmth;
    deckGlow.visible = active;
    deckGlowMat.opacity = 0.22 * warmth;
    timberDeckMat.emissiveIntensity = 0.12 * warmth;

    for (const entry of warmBlockEntries) {
      entry.mat.emissiveIntensity = entry.warmWeight * warmth;
    }
    for (const colEntry of columnStudMaterials) {
      colEntry.capMat.emissiveIntensity = 0.22 * warmth;
      colEntry.studMat.color.setHex(active ? 0xffd778 : 0xb89c6f);
      colEntry.studMat.emissive.setHex(active ? 0xff9421 : 0x000000);
      colEntry.studMat.emissiveIntensity = 1.55 * warmth;
    }
  }

  function resetSettlePositions() {
    for (const item of animatedBlocks) {
      item.mesh.position.y = item.baseY;
    }
    beaconAssembly.position.y = peakY;
  }

  function setLit(on) {
    if (disposed) return false;
    applyWarmth(on ? 1 : 0);
    return lit;
  }

  const localScratch = new THREE.Vector3();
  function arcPoint(startX, startY, startZ, u, out) {
    const s = u * u * (3 - 2 * u);
    out.set(
      startX + (peakX - startX) * s,
      startY + (peakY + 0.22 - startY) * s + Math.sin(s * Math.PI) * 0.42,
      startZ + (peakZ - startZ) * s
    );
    return out;
  }

  const moteScratch = new THREE.Vector3();
  function updateCeremony(progress, poriWorldPos, reduced = false) {
    if (disposed) return;
    if (reduced || progress >= 1) {
      kindlingGroup.visible = false;
      for (const m of trailMotes) m.visible = false;
      pulseRing.visible = false;
      resetSettlePositions();
      applyWarmth(1);
      return;
    }

    // 1단계(0.00~0.34): 학생이 쌓은 3×3 탑 블록이 1층→2층→3층 순서로 부드럽게 안착
    if (progress < 0.36) {
      for (const item of animatedBlocks) {
        const delay = item.level * 0.065 + (item.row + item.col) * 0.015;
        const localT = Math.max(0, Math.min(1, (progress - delay) / 0.2));
        const ease = 1 - Math.pow(1 - localT, 3);
        item.mesh.position.y = item.baseY + (1 - ease) * 0.16;
      }
      const beaconT = Math.max(0, Math.min(1, (progress - 0.16) / 0.2));
      beaconAssembly.position.y = peakY + (1 - Math.pow(1 - beaconT, 3)) * 0.18;
    } else {
      resetSettlePositions();
    }

    // 2단계(0.24~0.64): 포리의 따뜻한 불씨가 탑 모양 위로 호를 그리며 등불 자리로 상승
    if (progress >= 0.22 && progress < 0.64) {
      group.updateMatrixWorld(true);
      localScratch.copy(poriWorldPos);
      group.worldToLocal(localScratch);
      const startX = localScratch.x + 0.06;
      const startY = Math.max(0.62, localScratch.y + 0.66);
      const startZ = localScratch.z - 0.1;
      const u = Math.max(0, Math.min(1, (progress - 0.26) / 0.38));

      arcPoint(startX, startY, startZ, u, moteScratch);
      kindlingGroup.visible = true;
      kindlingGroup.position.copy(moteScratch);
      kindlingGroup.scale.setScalar(0.92 + 0.18 * Math.sin(progress * Math.PI * 8));

      trailMotes.forEach((mote, idx) => {
        const lag = Math.max(0, u - (idx + 1) * 0.09);
        if (u > 0.05) {
          arcPoint(startX, startY, startZ, lag, moteScratch);
          mote.visible = true;
          mote.position.copy(moteScratch);
        } else {
          mote.visible = false;
        }
      });
      pulseRing.visible = false;
    } else {
      kindlingGroup.visible = false;
      for (const m of trailMotes) m.visible = false;
    }

    // 3단계(0.60~1.00): 등불 심지부터 탑 블록 전체·마루·잔디로 금빛 온기가 부드럽게 확산
    if (progress >= 0.6) {
      const warmCurve = Math.min(1, (progress - 0.6) / 0.28);
      const smoothWarm = warmCurve * warmCurve * (3 - 2 * warmCurve);
      applyWarmth(Math.max(0.15, smoothWarm));

      const wave = Math.min(1, (progress - 0.62) / 0.36);
      pulseRing.visible = wave > 0 && wave < 1;
      pulseRing.scale.setScalar(1 + wave * 2.8);
      pulseMat.opacity = (1 - wave) * 0.78;
    }
  }

  // 다른 유효 3×3 해법으로 고쳐 쌓았을 때 중복 점등 없이 블록 안착만 짧게 표현
  function updateReshapeSettle(progress, reduced = false) {
    if (disposed || reduced || progress >= 1) {
      resetSettlePositions();
      applyWarmth(1);
      return;
    }
    for (const item of animatedBlocks) {
      const delay = item.level * 0.08;
      const localT = Math.max(0, Math.min(1, (progress - delay) / 0.45));
      const ease = 1 - Math.pow(1 - localT, 3);
      item.mesh.position.y = item.baseY + (1 - ease) * 0.12;
    }
  }

  function tick(time, reduced = false) {
    if (disposed || !lit) return;
    if (reduced) {
      haloLight.intensity = 10.5 * warmth;
      haloMat.opacity = 0.52 * warmth;
      outerHaloMat.opacity = 0.22 * warmth;
      haloGlow.scale.setScalar(1);
      outerHalo.scale.setScalar(1);
      finialStar.rotation.y = 0.58;
      return;
    }
    const breath = Math.sin(time * 2.5);
    haloLight.intensity = (10.5 + breath * 0.75) * warmth;
    haloMat.opacity = (0.5 + breath * 0.05) * warmth;
    outerHaloMat.opacity = (0.21 + breath * 0.035) * warmth;
    haloGlow.scale.setScalar(1 + breath * 0.045);
    outerHalo.scale.setScalar(1 + breath * 0.06);
    groundGlowMat.opacity = (0.23 + breath * 0.025) * warmth;
    finialStar.rotation.y = 0.58 + Math.sin(time * 1.4) * 0.14;
  }

  function beaconWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    return beaconCore.getWorldPosition(target);
  }

  function starWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    return finialStar.getWorldPosition(target);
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
        for (let s = 0; s <= 16; s++) {
          const t = s / 16;
          const px = a.x + vx * t;
          const pz = a.z + vz * t;
          const ox = Math.max(0, Math.abs(px - cx) - halfW);
          const oz = Math.max(0, Math.abs(pz - cz) - halfD);
          min = Math.min(min, Math.hypot(ox, oz));
        }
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
    getWarmth: () => warmth,
    setLit,
    updateCeremony,
    updateReshapeSettle,
    tick,
    beaconWorldPosition,
    starWorldPosition,
    stepWorldPosition,
    pointLightCount,
    containsPoint,
    roadClearance,
    dispose,
  };
}
