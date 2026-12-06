// 입장 첫 컷에서 반디·포리·빈 전망대 받침(4×3×2 빈 틀)·꺼진 별등·시선 유도 조경을 구성하는 전용 모듈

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

export function createObservatoryStaging(THREE) {
  const group = new THREE.Group();
  group.name = 'bandi-r4-observatory-staging';

  const resources = new Set();
  const noPick = () => {};
  let disposed = false;

  function mat(color, extra = {}) {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.86,
      ...extra,
    });
    resources.add(m);
    return m;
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

  const stoneLightMat = mat(0xe5dec9, { roughness: 0.93 });
  const stoneMidMat = mat(0xd2c8af, { roughness: 0.93 });
  const stoneCurbMat = mat(0xb6aa8e, { roughness: 0.94 });
  const mortarMat = mat(0x93876f, { roughness: 0.96 });
  const timberDarkMat = mat(0x846040, { roughness: 0.84 });
  const timberWarmMat = mat(0xb58b5e, { roughness: 0.82 });
  const guideWoodMat = mat(0xdcc094, { roughness: 0.8 });
  const foliageDarkMat = mat(0x567d4c, { roughness: 0.9 });
  const foliageLightMat = mat(0x7ba165, { roughness: 0.88 });
  const snowMat = mat(0xf4f6ef, { roughness: 0.95 });
  const slateIronMat = mat(0x425b52, { roughness: 0.62, metalness: 0.12 });
  const unlitGlassMat = new THREE.MeshStandardMaterial({
    color: 0xa9c1cc,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.22,
    transparent: true,
    opacity: 0.64,
  });
  resources.add(unlitGlassMat);
  const unlitWickMat = mat(0x3b312a, { roughness: 0.95 });
  const unlitBrassStarMat = mat(0xe6be53, {
    emissive: 0x4d3308,
    emissiveIntensity: 0.18,
    roughness: 0.36,
    metalness: 0.22,
  });
  const starRimMat = new THREE.MeshBasicMaterial({
    color: 0x5c3608,
    side: THREE.BackSide,
  });
  resources.add(starRimMat);

  // 1. 시선 유도 조경 (포리 앞길 → 꺼진 별등 받침대 → 전망대 앞계단으로 이어지는 디딤돌과 배경 관목)
  const landscaping = new THREE.Group();
  landscaping.name = 'observatory-landscaping';
  group.add(landscaping);

  const stepGeo = new THREE.CylinderGeometry(0.19, 0.21, 0.032, 12);
  for (const [idx, [sx, sz, s]] of [
    [-0.1, 1.82, 1.05],
    [-0.2, 1.44, 1.0],
    [-0.3, 1.08, 0.96],
    [-0.62, 0.96, 0.88],
  ].entries()) {
    const stone = addMesh(
      'courtyard-step-stone',
      stepGeo,
      idx % 2 === 0 ? stoneLightMat : stoneMidMat,
      sx,
      0.018,
      sz,
      landscaping,
      false
    );
    stone.scale.set(s, 1, s * 0.88);
  }

  // 별등과 빈 받침 뒤쪽 외곽만 감싸 시선을 모아 주는 낮은 겨울 관목(전경·길 비가림)
  const shrubGeo = new THREE.SphereGeometry(1, 10, 8);
  const pebbleGeo = new THREE.DodecahedronGeometry(0.13, 0);
  for (const [bx, bz, rx, ry, rz, dark] of [
    [-1.28, -0.08, 0.38, 0.3, 0.34, true],
    [-1.14, 0.24, 0.29, 0.23, 0.28, false],
    [-1.4, 0.28, 0.25, 0.2, 0.24, true],
    [1.18, -0.34, 0.34, 0.26, 0.3, true],
    [1.28, 0.06, 0.26, 0.2, 0.25, false],
  ]) {
    const bush = addMesh(
      'framing-shrub',
      shrubGeo,
      dark ? foliageDarkMat : foliageLightMat,
      bx,
      ry * 0.72,
      bz,
      landscaping,
      false
    );
    bush.scale.set(rx, ry, rz);
    const snowCap = addMesh('shrub-snow', shrubGeo, snowMat, bx, ry * 1.24, bz, landscaping, false);
    snowCap.scale.set(rx * 0.68, ry * 0.22, rz * 0.65);
  }
  addMesh('courtyard-pebble', pebbleGeo, stoneCurbMat, -1.18, 0.06, 0.68, landscaping, false);
  addMesh('courtyard-pebble', pebbleGeo, stoneMidMat, 1.08, 0.06, 0.56, landscaping, false);

  // 꺼진 별등을 올려 두는 낮은 나무 등불 받침대 (첫 컷·도착 컷 모두 반디 꽃대·포리 귀·빈 받침과 비겹침)
  const standX = -1.08;
  const standZ = -0.06;
  const lanternStand = new THREE.Group();
  lanternStand.name = 'lantern-rest-stand';
  lanternStand.position.set(standX, 0, standZ);
  landscaping.add(lanternStand);

  addMesh('stand-foot', new THREE.CylinderGeometry(0.22, 0.25, 0.055, 12), stoneCurbMat, 0, 0.028, 0, lanternStand);
  addMesh('stand-post', new THREE.CylinderGeometry(0.068, 0.082, 0.46, 10), timberDarkMat, 0, 0.26, 0, lanternStand);
  addMesh('stand-table', new THREE.CylinderGeometry(0.23, 0.2, 0.055, 12), timberWarmMat, 0, 0.51, 0, lanternStand);

  // 2. 빈 전망대 받침 (4×3×2 속이 빈 나무·돌 틀 + 바닥 4×3=12칸 눈금 + 상단 3×3 탑 자리 표시)
  const emptyBase = new THREE.Group();
  emptyBase.name = 'empty-observatory-base';
  group.add(emptyBase);

  const baseUnit = 0.39;
  const baseW = 4 * baseUnit; // 1.56
  const baseD = 3 * baseUnit; // 1.17
  const baseH = 2 * baseUnit; // 0.78
  const plinthTop = 0.26;

  // 잔디 풀포기가 비치지 않도록 살짝 돋운 바닥 석재 기단과 4×3 바닥 눈금 판석
  addMesh('empty-curb', new THREE.BoxGeometry(1.72, plinthTop, 1.32), stoneCurbMat, 0, plinthTop / 2, 0, emptyBase);
  addMesh('empty-mortar-bed', new THREE.BoxGeometry(baseW - 0.01, 0.03, baseD - 0.01), mortarMat, 0, plinthTop + 0.015, 0, emptyBase, false);

  const floorTileGeo = new THREE.BoxGeometry(baseUnit - 0.045, 0.032, baseUnit - 0.045);
  for (let rz = 0; rz < 3; rz++) {
    for (let cx = 0; cx < 4; cx++) {
      addMesh(
        'site-stone-tile',
        floorTileGeo,
        (cx + rz) % 2 === 0 ? stoneLightMat : stoneMidMat,
        (cx - 1.5) * baseUnit,
        plinthTop + 0.035,
        (rz - 1) * baseUnit,
        emptyBase,
        false
      );
    }
  }

  // 속이 비어 보이는 4×3×2 나무 기준 틀 (1층·2층 높이 눈금 포함)
  const frameH = baseH - 0.07;
  const postGeo = new THREE.BoxGeometry(0.075, frameH + 0.04, 0.075);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(
        'empty-corner-post',
        postGeo,
        timberDarkMat,
        sx * (baseW / 2),
        plinthTop + frameH / 2,
        sz * (baseD / 2),
        emptyBase
      );
    }
  }

  const railXGeo = new THREE.BoxGeometry(baseW + 0.08, 0.048, 0.052);
  const railZGeo = new THREE.BoxGeometry(0.052, 0.048, baseD + 0.08);
  const midRailXGeo = new THREE.BoxGeometry(baseW + 0.04, 0.028, 0.032);
  const midRailZGeo = new THREE.BoxGeometry(0.032, 0.028, baseD + 0.04);

  for (const sz of [-1, 1]) {
    // 2층 상단 틀
    addMesh('empty-top-rail-x', railXGeo, timberDarkMat, 0, plinthTop + frameH, sz * (baseD / 2), emptyBase);
    // 1층 중간 높이 눈금선
    addMesh('empty-mid-rail-x', midRailXGeo, timberWarmMat, 0, plinthTop + frameH / 2, sz * (baseD / 2), emptyBase, false);
  }
  for (const sx of [-1, 1]) {
    addMesh('empty-top-rail-z', railZGeo, timberDarkMat, sx * (baseW / 2), plinthTop + frameH, 0, emptyBase);
    addMesh('empty-mid-rail-z', midRailZGeo, timberWarmMat, sx * (baseW / 2), plinthTop + frameH / 2, 0, emptyBase, false);
  }

  // 상단 3×3 탑 쌓기 예정 테두리 가이드 (얇은 밝은 나무 격자)
  const towerSpan = 3 * 0.37; // 1.11
  const guideY = plinthTop + frameH + 0.026;
  const gBarX = new THREE.BoxGeometry(towerSpan + 0.04, 0.02, 0.026);
  const gBarZ = new THREE.BoxGeometry(0.026, 0.02, towerSpan + 0.04);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    addMesh('empty-tower-grid-x', gBarX, guideWoodMat, 0, guideY, k * 0.37, emptyBase, false);
    addMesh('empty-tower-grid-z', gBarZ, guideWoodMat, k * 0.37, guideY, 0, emptyBase, false);
  }

  // 앞쪽 낮은 나무 계단 두 단
  addMesh('empty-front-step-1', new THREE.BoxGeometry(0.56, 0.18, 0.22), timberDarkMat, -0.32, 0.13, baseD / 2 + 0.13, emptyBase);
  addMesh('empty-front-step-2', new THREE.BoxGeometry(0.56, 0.09, 0.22), timberWarmMat, -0.32, 0.065, baseD / 2 + 0.33, emptyBase);

  // 3. 꺼진 별등 (받침대 위에 놓인 미점등 별등: 투명한 찬빛 유리 + 꺼진 심지 + 꼭대기 황동 오각별)
  const unlitLantern = new THREE.Group();
  unlitLantern.name = 'unlit-star-lantern';
  unlitLantern.position.set(standX, 0.54, standZ);
  unlitLantern.scale.setScalar(1.3);
  group.add(unlitLantern);

  addMesh('unlit-lantern-base', new THREE.CylinderGeometry(0.155, 0.185, 0.085, 12), slateIronMat, 0, 0.045, 0, unlitLantern);
  addMesh('unlit-lantern-glass', new THREE.CylinderGeometry(0.11, 0.125, 0.26, 12), unlitGlassMat, 0, 0.215, 0, unlitLantern, false);
  // 유리 안쪽에 보이는 불 꺼진 심지
  addMesh('unlit-lantern-wick', new THREE.CylinderGeometry(0.022, 0.028, 0.095, 8), unlitWickMat, 0, 0.165, 0, unlitLantern, false);

  const mullionGeo = new THREE.BoxGeometry(0.02, 0.27, 0.02);
  for (const [mx, mz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) {
    addMesh('unlit-lantern-mullion', mullionGeo, slateIronMat, mx, 0.215, mz, unlitLantern, false);
  }

  addMesh('unlit-lantern-roof', new THREE.ConeGeometry(0.205, 0.165, 8), slateIronMat, 0, 0.425, 0, unlitLantern);
  addMesh(
    'unlit-lantern-snow',
    new THREE.TorusGeometry(0.155, 0.018, 6, 12),
    snowMat,
    0,
    0.368,
    0,
    unlitLantern,
    false
  ).rotation.x = Math.PI / 2;

  const starAnchor = new THREE.Group();
  starAnchor.name = 'star-marker';
  starAnchor.position.set(0, 0.61, 0);
  starAnchor.rotation.y = 0.58;
  unlitLantern.add(starAnchor);

  const starGeo = new THREE.ExtrudeGeometry(createStarShape(THREE, 0.145, 0.066), {
    depth: 0.042,
    bevelEnabled: false,
  });
  starGeo.translate(0, 0, -0.021);
  addMesh('star-marker-core', starGeo, unlitBrassStarMat, 0, 0, 0, starAnchor, true);
  const starRim = addMesh('star-marker-rim', starGeo, starRimMat, 0, 0, 0, starAnchor, false);
  starRim.scale.set(1.16, 1.16, 1.1);

  function setCompleted(completed) {
    emptyBase.visible = !completed;
    unlitLantern.visible = !completed;
  }

  function tick(time, reduced = false) {
    if (disposed || !unlitLantern.visible) return;
    starAnchor.rotation.y = reduced ? 0.58 : 0.58 + Math.sin(time * 1.4) * 0.1;
  }

  function emptyBaseWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    target.set(0, 0.45, 0);
    return emptyBase.localToWorld(target);
  }

  function unlitLanternWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    target.set(0, 0.32, 0);
    return unlitLantern.localToWorld(target);
  }

  function starWorldPosition(target = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    return starAnchor.getWorldPosition(target);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    for (const r of resources) r.dispose();
    resources.clear();
  }

  return {
    group,
    emptyBase,
    unlitLantern,
    landscaping,
    setCompleted,
    tick,
    emptyBaseWorldPosition,
    siteWorldPosition: emptyBaseWorldPosition,
    unlitLanternWorldPosition,
    starWorldPosition,
    isUnlitVisible: () => unlitLantern.visible,
    isEmptyBaseVisible: () => emptyBase.visible,
    dispose,
  };
}
