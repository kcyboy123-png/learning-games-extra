const noPick = () => {};

function bakeVertexColorGeometry(THREE, parts) {
  const scratchMatrix = new THREE.Matrix4();
  const scratchQuat = new THREE.Quaternion();
  const scratchEuler = new THREE.Euler();
  const scratchPos = new THREE.Vector3();
  const scratchScale = new THREE.Vector3();
  const scratchColor = new THREE.Color();
  const normalMatrix = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  let totalVertices = 0;
  const prepared = parts.map(part => {
    const src = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    totalVertices += src.attributes.position.count;
    return { ...part, src, ownedTemp: src !== part.geo };
  });

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const colors = new Float32Array(totalVertices * 3);

  let offset = 0;
  for (const item of prepared) {
    scratchPos.set(item.x || 0, item.y || 0, item.z || 0);
    scratchEuler.set(item.rx || 0, item.ry || 0, item.rz || 0);
    scratchQuat.setFromEuler(scratchEuler);
    scratchScale.set(item.sx ?? 1, item.sy ?? 1, item.sz ?? 1);
    scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
    normalMatrix.getNormalMatrix(scratchMatrix);
    scratchColor.set(item.color);

    const posAttr = item.src.attributes.position;
    const normAttr = item.src.attributes.normal;
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(scratchMatrix);
      n.fromBufferAttribute(normAttr, i).applyMatrix3(normalMatrix).normalize();
      const base = offset * 3;
      positions[base] = v.x;
      positions[base + 1] = v.y;
      positions[base + 2] = v.z;
      normals[base] = n.x;
      normals[base + 1] = n.y;
      normals[base + 2] = n.z;
      colors[base] = scratchColor.r;
      colors[base + 1] = scratchColor.g;
      colors[base + 2] = scratchColor.b;
      offset += 1;
    }
    if (item.ownedTemp) item.src.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

export function createTeaReward(THREE, orders) {
  const display = new THREE.Group();
  display.name = 'dongdong-served-tea';

  const disposables = [];
  const track = resource => {
    disposables.push(resource);
    return resource;
  };

  // Shared lightweight materials (no MeshPhysicalMaterial shader stall)
  const bakedSurfaceMat = track(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02
  }));
  const glassMat = track(new THREE.MeshStandardMaterial({
    color: 0xdaefe4,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.28,
    depthWrite: false
  }));
  const lanternGlowMat = track(new THREE.MeshStandardMaterial({
    color: 0xffe8a8,
    emissive: 0xffc96b,
    emissiveIntensity: 0.72,
    roughness: 0.5
  }));
  const wispMat = track(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  }));

  // Reusable primitive templates disposed immediately after baking
  const boxUnit = new THREE.BoxGeometry(1, 1, 1);
  const cyl10 = new THREE.CylinderGeometry(1, 1, 1, 10);
  const cushionCyl = new THREE.CylinderGeometry(0.21, 0.23, 0.068, 12);
  const sphereLow = new THREE.SphereGeometry(1, 7, 5);
  const coneLow = new THREE.ConeGeometry(0.078, 0.042, 8);
  const cupBodyProto = new THREE.CylinderGeometry(0.052, 0.038, 0.088, 10);
  const cupRimProto = new THREE.TorusGeometry(0.048, 0.008, 4, 10);
  cupRimProto.rotateX(-Math.PI / 2);
  const cupTeaProto = new THREE.CircleGeometry(0.041, 10);
  cupTeaProto.rotateX(-Math.PI / 2);

  // 1. Static table + rush mat + front cushions + runner + legs + lantern frame -> 1 single draw call
  const baseParts = [
    // Woven rush mat & celadon trims
    { geo: boxUnit, color: 0xe6d7b2, x: 0, y: 0.009, z: 0.1, sx: 2.04, sy: 0.018, sz: 1.38 },
    { geo: boxUnit, color: 0x89b6a4, x: 0, y: 0.013, z: -0.57, sx: 2.08, sy: 0.012, sz: 0.048 },
    { geo: boxUnit, color: 0x89b6a4, x: 0, y: 0.013, z: 0.77, sx: 2.08, sy: 0.012, sz: 0.048 },
    // Soft contact shade on mat beneath table (replaces 13 dynamic shadow-map draws)
    { geo: boxUnit, color: 0xcfc09c, x: 0, y: 0.019, z: 0, sx: 1.56, sy: 0.004, sz: 0.74 },
    // Front guest cushions & cream buttons
    { geo: cushionCyl, color: 0x89b6a4, x: -0.36, y: 0.046, z: 0.54 },
    { geo: sphereLow, color: 0xf4e4b8, x: -0.36, y: 0.083, z: 0.54, sx: 0.032, sy: 0.022, sz: 0.032 },
    { geo: cushionCyl, color: 0xd99684, x: 0.18, y: 0.046, z: 0.54 },
    { geo: sphereLow, color: 0xf4e4b8, x: 0.18, y: 0.083, z: 0.54, sx: 0.032, sy: 0.022, sz: 0.032 },
    // Main wooden tea table & linen runner
    { geo: boxUnit, color: 0x9b744f, x: 0, y: 0.51, z: 0, sx: 1.68, sy: 0.1, sz: 0.84 },
    { geo: boxUnit, color: 0xfbf3df, x: -0.02, y: 0.564, z: 0, sx: 1.54, sy: 0.012, sz: 0.52 },
    // 4 table legs
    { geo: boxUnit, color: 0x7a593b, x: -0.68, y: 0.24, z: -0.3, sx: 0.096, sy: 0.48, sz: 0.096 },
    { geo: boxUnit, color: 0x7a593b, x: 0.68, y: 0.24, z: -0.3, sx: 0.096, sy: 0.48, sz: 0.096 },
    { geo: boxUnit, color: 0x7a593b, x: -0.68, y: 0.24, z: 0.3, sx: 0.096, sy: 0.48, sz: 0.096 },
    { geo: boxUnit, color: 0x7a593b, x: 0.68, y: 0.24, z: 0.3, sx: 0.096, sy: 0.48, sz: 0.096 },
    // Table corner lantern wooden base & cap
    { geo: cyl10, color: 0x7a593b, x: -0.68, y: 0.578, z: -0.26, sx: 0.068, sy: 0.026, sz: 0.068 },
    { geo: coneLow, color: 0x7a593b, x: -0.68, y: 0.713, z: -0.26 }
  ];
  const baseGeo = track(bakeVertexColorGeometry(THREE, baseParts));
  const baseMesh = new THREE.Mesh(baseGeo, bakedSurfaceMat);
  baseMesh.name = 'teahouse-table-base';
  baseMesh.castShadow = false;
  baseMesh.receiveShadow = true;
  baseMesh.raycast = noPick;
  baseMesh.updateMatrix();
  baseMesh.matrixAutoUpdate = false;
  display.add(baseMesh);

  const lanternCoreGeo = track(new THREE.SphereGeometry(0.054, 8, 6));
  const lanternCore = new THREE.Mesh(lanternCoreGeo, lanternGlowMat);
  lanternCore.position.set(-0.68, 0.643, -0.26);
  lanternCore.scale.set(1, 1.25, 1);
  lanternCore.castShadow = false;
  lanternCore.raycast = noPick;
  lanternCore.updateMatrix();
  lanternCore.matrixAutoUpdate = false;
  display.add(lanternCore);

  // 2 & 3. Two served order trays (order-1: 6 cups, order-2: 5 cups) -> 1 merged draw call per tray
  const rowGroups = [];
  orders.forEach((order, index) => {
    const row = new THREE.Group();
    row.name = order.id;
    const baseX = index === 0 ? -0.17 : -0.09;
    const baseZ = index === 0 ? -0.17 : 0.17;
    row.position.set(baseX, 0.575, baseZ);
    row.userData.baseY = 0.575;
    display.add(row);
    rowGroups.push(row);

    const trayColor = index === 0 ? 0xf4e4b8 : 0x89b6a4;
    const cupColor = index === 0 ? 0x89b6a4 : 0xf4e4b8;
    const scaleCup = index === 1 ? 1.07 : 1;
    const spacing = index === 0 ? 0.126 : 0.138;
    const rowParts = [
      { geo: boxUnit, color: trayColor, x: 0, y: 0, z: 0, sx: 0.81, sy: 0.026, sz: 0.24 }
    ];

    for (let i = 0; i < order.cups; i++) {
      const x = (i - (order.cups - 1) / 2) * spacing;
      // Lightweight Object3D anchor keeps exact served-cup child count & world/screen coordinates
      const filledCup = new THREE.Group();
      filledCup.name = 'served-cup';
      filledCup.position.set(x, 0, 0);
      row.add(filledCup);

      rowParts.push(
        { geo: cupBodyProto, color: cupColor, x, y: 0.056 * scaleCup, z: 0, sx: scaleCup, sy: scaleCup, sz: scaleCup },
        { geo: cupRimProto, color: cupColor, x, y: 0.098 * scaleCup, z: 0, sx: scaleCup, sy: scaleCup, sz: scaleCup },
        { geo: cupTeaProto, color: 0xc78443, x, y: 0.1 * scaleCup, z: 0, sx: scaleCup, sy: scaleCup, sz: scaleCup }
      );
    }

    const rowGeo = track(bakeVertexColorGeometry(THREE, rowParts));
    const rowMesh = new THREE.Mesh(rowGeo, bakedSurfaceMat);
    rowMesh.castShadow = false;
    rowMesh.receiveShadow = true;
    rowMesh.raycast = noPick;
    row.add(rowMesh);
  });

  // 4 & 5. Remaining tea pitcher: exact 0.09 L / 1.34 L (9 / 134) height ratio -> 1 opaque draw + 1 glass draw
  const pot = new THREE.Group();
  pot.name = 'remaining-tea';
  const potHeight = 0.26;
  const levelRatio = orders[1].remainCl / orders[1].totalCl; // 9 / 134
  const level = potHeight * levelRatio;
  const innerBottomR = 0.115;
  const innerTopR = 0.141;
  const innerLevelR = innerBottomR + (innerTopR - innerBottomR) * levelRatio;

  pot.userData = {
    remainderCl: orders[1].remainCl,
    totalCl: orders[1].totalCl,
    potHeight,
    liquidHeight: level,
    levelRatio,
    baseY: 0.566
  };
  pot.position.set(0.56, 0.566, -0.02);
  display.add(pot);

  const coasterGeo = new THREE.CylinderGeometry(0.122, 0.126, 0.008, 14);
  const liquidGeo = new THREE.CylinderGeometry(innerLevelR, innerBottomR, level, 14);
  const meniscusGeo = new THREE.TorusGeometry(innerLevelR - 0.004, 0.0032, 4, 14);
  meniscusGeo.rotateX(Math.PI / 2);
  const fullMarkGeo = new THREE.TorusGeometry(0.146, 0.0026, 4, 14);
  fullMarkGeo.rotateX(Math.PI / 2);
  const handleGeo = new THREE.TorusGeometry(0.084, 0.015, 5, 10);
  handleGeo.rotateY(Math.PI / 2);
  const lidGeo = new THREE.CylinderGeometry(0.15, 0.148, 0.026, 14);

  const potOpaqueGeo = track(bakeVertexColorGeometry(THREE, [
    { geo: coasterGeo, color: 0x89b6a4, x: 0, y: 0, z: 0 },
    { geo: liquidGeo, color: 0xc78443, x: 0, y: 0.004 + level / 2, z: 0 },
    { geo: meniscusGeo, color: 0xe6a856, x: 0, y: 0.004 + level, z: 0 },
    { geo: fullMarkGeo, color: 0xf4e4b8, x: 0, y: 0.004 + potHeight * 0.98, z: 0 },
    { geo: handleGeo, color: 0xf4e4b8, x: 0.142, y: 0.004 + 0.146, z: 0 },
    { geo: lidGeo, color: 0x89b6a4, x: 0, y: 0.004 + potHeight + 0.01, z: 0 },
    { geo: sphereLow, color: 0xf4e4b8, x: 0, y: 0.004 + potHeight + 0.032, z: 0, sx: 0.024, sy: 0.024, sz: 0.024 }
  ]));
  for (const temp of [
    boxUnit, cyl10, cushionCyl, sphereLow, coneLow, cupBodyProto, cupRimProto, cupTeaProto,
    coasterGeo, liquidGeo, meniscusGeo, fullMarkGeo, handleGeo, lidGeo
  ]) {
    temp.dispose();
  }

  const potOpaqueMesh = new THREE.Mesh(potOpaqueGeo, bakedSurfaceMat);
  potOpaqueMesh.castShadow = false;
  potOpaqueMesh.receiveShadow = true;
  potOpaqueMesh.raycast = noPick;
  pot.add(potOpaqueMesh);

  const glassWallGeo = track(new THREE.CylinderGeometry(0.147, 0.12, potHeight, 14, 1, true));
  const glassWall = new THREE.Mesh(glassWallGeo, glassMat);
  glassWall.position.set(0, 0.004 + potHeight / 2, 0);
  glassWall.castShadow = false;
  glassWall.receiveShadow = false;
  glassWall.raycast = noPick;
  pot.add(glassWall);

  // 6. Unified ultra-lightweight steam + gratitude wisp InstancedMesh (1 draw call, 20-tri icosahedron, 30Hz update)
  const wispGeo = track(new THREE.IcosahedronGeometry(0.038, 0));
  const totalWisps = 11; // 0..5: cup steam wisps, 6..10: warm golden gratitude tokens
  const wisps = new THREE.InstancedMesh(wispGeo, wispMat, totalWisps);
  wisps.name = 'served-tea-wisps';
  wisps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wisps.castShadow = false;
  wisps.receiveShadow = false;
  wisps.frustumCulled = false;
  wisps.raycast = noPick;

  const cSteam = new THREE.Color(0xfffaf0);
  const cGold = new THREE.Color(0xffe48f);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < totalWisps; i++) {
    wisps.setColorAt(i, i < 6 ? cSteam : cGold);
    dummy.position.set(0, -10, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    wisps.setMatrixAt(i, dummy.matrix);
  }
  wisps.instanceColor.needsUpdate = true;
  wisps.instanceMatrix.needsUpdate = true;
  display.add(wisps);

  const steamAnchors = [
    [-0.4, -0.17], [-0.08, -0.17], [0.22, -0.17],
    [-0.32, 0.17], [0.02, 0.17], [0.26, 0.17]
  ];

  let ceremony = null;
  let ceremonyCount = 0;
  let settledSynced = false;
  let lastWispStep = -1;

  function applyRestPose(reduced) {
    rowGroups.forEach(row => { row.position.y = row.userData.baseY; });
    pot.position.y = pot.userData.baseY;
    wisps.visible = !reduced;
    wisps.count = reduced ? 0 : 4;
    wispMat.opacity = 0.36;
    lanternGlowMat.emissiveIntensity = 0.72;
    settledSynced = true;
  }

  function triggerServe(reduced = false) {
    ceremonyCount += 1;
    lastWispStep = -1;
    if (reduced) {
      ceremony = null;
      applyRestPose(true);
      return;
    }
    ceremony = { elapsed: 0, duration: 3.1 };
    settledSynced = false;
    wisps.visible = true;
    wisps.count = totalWisps;
    tick(0, 0, false);
  }

  function tick(dt, time = 0, reduced = false) {
    if (reduced) {
      if (ceremony || wisps.visible || !settledSynced) {
        ceremony = null;
        applyRestPose(true);
      }
      return;
    }

    if (ceremony) {
      ceremony.elapsed += Math.max(0, dt);
      const t = ceremony.elapsed;
      if (t <= 1.0) {
        rowGroups.forEach((row, idx) => {
          const u = Math.max(0, Math.min(1, (t - idx * 0.22) / 0.45));
          const ease = 1 - Math.pow(1 - u, 3);
          row.position.y = row.userData.baseY + (1 - ease) * 0.055;
        });
        const potU = Math.max(0, Math.min(1, (t - 0.42) / 0.42));
        pot.position.y = pot.userData.baseY + Math.pow(1 - potU, 3) * 0.048;
      } else if (rowGroups[0].position.y !== rowGroups[0].userData.baseY) {
        rowGroups.forEach(row => { row.position.y = row.userData.baseY; });
        pot.position.y = pot.userData.baseY;
      }

      const burstProgress = Math.min(1, t / ceremony.duration);
      lanternGlowMat.emissiveIntensity = 0.72 + Math.sin(burstProgress * Math.PI) * 0.4;

      if (t >= ceremony.duration) {
        ceremony = null;
        applyRestPose(false);
      }
    } else if (!settledSynced) {
      applyRestPose(false);
    }

    // Throttle wisp matrix buffer upload to 30 Hz (matches world.mjs petal cadence)
    const step = ceremony ? Math.floor((ceremony.elapsed + time) * 30) : Math.floor(time * 30);
    if (step === lastWispStep) return;
    lastWispStep = step;

    const activeSteam = ceremony ? 6 : 4;
    wisps.count = ceremony ? totalWisps : activeSteam;
    wispMat.opacity = ceremony ? 0.62 : 0.36;

    for (let i = 0; i < activeSteam; i++) {
      const [sx, sz] = steamAnchors[i];
      const cycle = (time * 0.42 + i * 0.21) % 1;
      const puff = Math.sin(cycle * Math.PI);
      dummy.position.set(
        sx + Math.sin(time * 1.4 + i * 1.7) * 0.02,
        0.71 + cycle * 0.29,
        sz + Math.cos(time * 1.1 + i) * 0.016
      );
      dummy.rotation.set(cycle * 1.2, i, 0);
      const s = 0.5 + puff * 0.65;
      dummy.scale.set(s * 0.85, s * 1.4, s * 0.85);
      dummy.updateMatrix();
      wisps.setMatrixAt(i, dummy.matrix);
    }

    if (ceremony) {
      const t = ceremony.elapsed;
      for (let k = 0; k < 5; k++) {
        const phase = Math.max(0, Math.min(1, (t - k * 0.13) / 2.3));
        const angle = k * 1.256 + t * 1.05;
        const radius = 0.28 + phase * 0.46;
        dummy.position.set(
          -0.38 + Math.cos(angle) * radius,
          0.78 + Math.sin(phase * Math.PI) * 0.46 + phase * 0.26,
          -0.06 + Math.sin(angle) * radius * 0.62
        );
        const s = phase <= 0 || phase >= 1 ? 0.001 : Math.sin(phase * Math.PI) * (1.15 + (k % 2) * 0.25);
        dummy.scale.set(s, s * 1.18, s);
        dummy.rotation.set(0, angle, 0);
        dummy.updateMatrix();
        wisps.setMatrixAt(6 + k, dummy.matrix);
      }
    }
    wisps.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    display.removeFromParent();
    wisps.dispose();
    for (const item of disposables.splice(0)) item.dispose();
  }

  applyRestPose(false);

  display.userData = {
    triggerServe,
    tick,
    dispose,
    drawCalls: 7,
    getState: () => ({
      active: !!ceremony,
      ceremonyCount,
      steamVisible: wisps.visible,
      gratitudeVisible: !!ceremony
    })
  };

  return display;
}
