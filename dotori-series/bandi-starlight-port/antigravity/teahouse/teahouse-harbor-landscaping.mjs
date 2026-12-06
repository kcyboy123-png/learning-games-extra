const noPick = () => {};

const ROAD_SEGMENTS = [
  [-3.6, 6.0, 10.8, 6.0],
  [10.8, 3.6, 10.8, 15.6],
  [10.8, 15.6, 8.4, 15.6],
  [8.4, 15.6, 8.4, 18.0],
  [10.8, 10.8, 15.6, 10.8]
];

const PROTECTED_STOPS = [
  { id: 'r3', x: 10.8, z: 3.6 },
  { id: 'r4', x: 15.6, z: 10.8 },
  { id: 'r5', x: 10.8, z: 15.6 },
  { id: 'H', x: 8.4, z: 18.0 }
];

function pointToSegmentDist(px, pz, x1, z1, x2, z2) {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-8) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / lenSq));
  return Math.hypot(px - (x1 + vx * t), pz - (z1 + vz * t));
}

const LANDSCAPE_ITEMS = [
  { id: 'r4-step-1', zone: 'dongdong-r4', kind: 'stepping', x: 15.96, z: 10.78, scale: 1.0, yaw: 0.08 },
  { id: 'r4-step-2', zone: 'dongdong-r4', kind: 'stepping', x: 16.34, z: 10.76, scale: 0.94, yaw: -0.14 },

  // Winter harbor lane entry bollards & warm guide lantern (clear of x=10.8 and z=10.8 roads)
  { id: 'harbor-bollard-west', zone: 'harbor-entry', kind: 'bollard', x: 9.36, z: 11.72, scale: 1.0, yaw: 0.35 },
  { id: 'harbor-bollard-south', zone: 'harbor-entry', kind: 'bollard', x: 12.24, z: 12.22, scale: 0.96, yaw: -0.45 },
  { id: 'harbor-entry-lantern', zone: 'harbor-entry', kind: 'lantern', x: 12.34, z: 9.36, scale: 0.96, yaw: 0.2 },

  { id: 'r4-lantern', zone: 'dongdong-r4', kind: 'lantern', x: 18.24, z: 9.96, scale: 1.0, yaw: -0.35 },
  { id: 'r4-camellia-east', zone: 'dongdong-r4', kind: 'camellia', x: 18.4, z: 10.82, scale: 1.0, yaw: 0.4 },
  { id: 'r4-snowdrop-se', zone: 'dongdong-r4', kind: 'snowdrop', x: 18.02, z: 11.72, scale: 0.96, yaw: 0.9 },
  { id: 'r4-snowdrop-south', zone: 'dongdong-r4', kind: 'snowdrop', x: 15.86, z: 12.22, scale: 0.94, yaw: 1.5 },
  { id: 'r4-camellia-back', zone: 'dongdong-r4', kind: 'camellia', x: 14.95, z: 9.42, scale: 0.9, yaw: -0.5 },

  { id: 'r3-snowdrop', zone: 'friend-r3', kind: 'snowdrop', x: 12.35, z: 4.38, scale: 0.94, yaw: 0.6 },
  { id: 'r3-lantern', zone: 'friend-r3', kind: 'lantern', x: 13.88, z: 3.18, scale: 0.94, yaw: -0.25 },
  { id: 'r3-camellia', zone: 'friend-r3', kind: 'camellia', x: 13.78, z: 4.18, scale: 0.92, yaw: 1.1 },

  { id: 'r5-lantern', zone: 'friend-r5', kind: 'lantern', x: 12.42, z: 15.92, scale: 0.94, yaw: 0.3 },
  { id: 'r5-camellia', zone: 'friend-r5', kind: 'camellia', x: 12.68, z: 15.22, scale: 0.94, yaw: -0.4 },
  { id: 'r5-snowdrop', zone: 'friend-r5', kind: 'snowdrop', x: 12.28, z: 16.52, scale: 0.9, yaw: 0.85 }
];

const PALETTE = {
  stone: 0xd7d2c4,
  snow: 0xf6f9fc,
  timber: 0x6f5037,
  rope: 0xdcc292,
  foliage: 0x5d8267,
  camellia: 0xe2787c,
  snowdrop: 0xfffaf0,
  stamen: 0xf4cf74
};

export function createTeahouseLandscaping(THREE, groundY = 0.103) {
  const root = new THREE.Group();
  root.name = 'dongdong-teahouse-landscaping';
  root.matrixAutoUpdate = false;

  const stoneProto = new THREE.CylinderGeometry(1, 1.08, 1, 7).toNonIndexed();
  const moundProto = new THREE.SphereGeometry(1, 7, 5).toNonIndexed();
  const petalProto = new THREE.SphereGeometry(1, 6, 4).toNonIndexed();
  const glowGeo = new THREE.BoxGeometry(1, 1, 1);

  const staticParts = [];
  const glowMatrices = [];
  const dummy = new THREE.Object3D();

  function addStatic(proto, colorHex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    staticParts.push({ proto, color: colorHex, x, y, z, sx, sy, sz, rx, ry, rz });
  }

  let minRoadClearance = Infinity;
  let minStopClearance = Infinity;
  let maxPropHeight = 0;

  for (const item of LANDSCAPE_ITEMS) {
    const { x, z, scale: s, yaw, kind } = item;

    if (kind !== 'stepping') {
      for (const [x1, z1, x2, z2] of ROAD_SEGMENTS) {
        minRoadClearance = Math.min(minRoadClearance, pointToSegmentDist(x, z, x1, z1, x2, z2));
      }
      for (const stop of PROTECTED_STOPS) {
        minStopClearance = Math.min(minStopClearance, Math.hypot(x - stop.x, z - stop.z));
      }
    }

    if (kind === 'stepping') {
      addStatic(stoneProto, PALETTE.stone, x, groundY + 0.012, z, 0.24 * s, 0.024, 0.19 * s, 0, yaw, 0);
      addStatic(stoneProto, PALETTE.stone, x + Math.cos(yaw + 1.1) * 0.16, groundY + 0.01, z + Math.sin(yaw + 1.1) * 0.16, 0.11 * s, 0.02, 0.095 * s, 0, yaw + 0.4, 0);
      maxPropHeight = Math.max(maxPropHeight, 0.024);
      continue;
    }

    if (kind === 'bollard') {
      maxPropHeight = Math.max(maxPropHeight, 0.46 * s);
      // Harbor wooden mooring post + coiled rope + snow cap
      addStatic(stoneProto, PALETTE.timber, x, groundY + 0.19 * s, z, 0.105 * s, 0.38 * s, 0.105 * s, 0, yaw, 0);
      addStatic(stoneProto, PALETTE.rope, x, groundY + 0.24 * s, z, 0.132 * s, 0.065 * s, 0.132 * s, 0, yaw, 0);
      addStatic(moundProto, PALETTE.snow, x, groundY + 0.39 * s, z, 0.11 * s, 0.045 * s, 0.11 * s, 0, yaw, 0);
      // Coiled rope ring on snow beside the bollard
      addStatic(stoneProto, PALETTE.rope, x + Math.cos(yaw) * 0.22 * s, groundY + 0.03 * s, z + Math.sin(yaw) * 0.22 * s, 0.13 * s, 0.045 * s, 0.13 * s, 0, yaw, 0);
      continue;
    }

    if (kind === 'lantern') {
      maxPropHeight = Math.max(maxPropHeight, 0.5 * s);
      addStatic(stoneProto, PALETTE.stone, x, groundY + 0.03 * s, z, 0.17 * s, 0.06 * s, 0.17 * s, 0, yaw, 0);
      addStatic(stoneProto, PALETTE.stone, x, groundY + 0.14 * s, z, 0.065 * s, 0.18 * s, 0.065 * s, 0, yaw, 0);
      addStatic(stoneProto, PALETTE.stone, x, groundY + 0.24 * s, z, 0.14 * s, 0.035 * s, 0.14 * s, 0, yaw, 0);
      addStatic(stoneProto, PALETTE.stone, x, groundY + 0.42 * s, z, 0.18 * s, 0.065 * s, 0.18 * s, 0, yaw + Math.PI / 8, 0);
      addStatic(moundProto, PALETTE.snow, x, groundY + 0.465 * s, z, 0.13 * s, 0.04 * s, 0.13 * s, 0, yaw, 0);
      addStatic(moundProto, PALETTE.foliage, x + 0.14 * s, groundY + 0.06 * s, z + 0.08 * s, 0.12 * s, 0.07 * s, 0.11 * s);

      dummy.position.set(x, groundY + 0.32 * s, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(0.13 * s, 0.13 * s, 0.13 * s);
      dummy.updateMatrix();
      glowMatrices.push(dummy.matrix.clone());
      continue;
    }

    const isCamellia = kind === 'camellia';
    maxPropHeight = Math.max(maxPropHeight, (isCamellia ? 0.36 : 0.29) * s);

    addStatic(moundProto, PALETTE.foliage, x, groundY + 0.12 * s, z, 0.28 * s, 0.15 * s, 0.26 * s, 0, yaw, 0);
    for (let i = 0; i < 4; i++) {
      const a = yaw + i * 1.57 + 0.3;
      const r = 0.18 * s;
      addStatic(
        moundProto,
        PALETTE.foliage,
        x + Math.cos(a) * r,
        groundY + (0.1 + (i % 2) * 0.03) * s,
        z + Math.sin(a) * r,
        0.17 * s,
        0.11 * s,
        0.15 * s,
        0.12,
        a,
        0
      );
    }

    const flowerCount = isCamellia ? 5 : 6;
    const petalColor = isCamellia ? PALETTE.camellia : PALETTE.snowdrop;
    for (let i = 0; i < flowerCount; i++) {
      const a = yaw + i * 2.399;
      const r = (0.06 + Math.sqrt(i / flowerCount) * 0.2) * s;
      const fx = x + Math.cos(a) * r;
      const fz = z + Math.sin(a) * r;
      const fy = groundY + (isCamellia ? 0.23 + (i % 2) * 0.04 : 0.2 + (i % 3) * 0.025) * s;
      const fs = (isCamellia ? 0.062 : 0.048) * s;
      addStatic(petalProto, petalColor, fx, fy, fz, fs, fs * 0.68, fs, 0, a, 0);
      addStatic(petalProto, PALETTE.stamen, fx, fy + 0.022 * s, fz, fs * 0.42, fs * 0.35, fs * 0.42);
    }
    addStatic(stoneProto, PALETTE.stone, x - Math.cos(yaw) * 0.28 * s, groundY + 0.035 * s, z - Math.sin(yaw) * 0.28 * s, 0.095 * s, 0.045 * s, 0.08 * s, 0, yaw, 0);
  }

  // Bake all static landscaping across r4, r3, r5 into ONE single vertex-colored Mesh (1 draw call, 0 shadow pass cost)
  let totalVerts = 0;
  for (const part of staticParts) totalVerts += part.proto.attributes.position.count;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);

  const mat4 = new THREE.Matrix4();
  const mat3 = new THREE.Matrix3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  let offset = 0;
  for (const part of staticParts) {
    pos.set(part.x, part.y, part.z);
    euler.set(part.rx, part.ry, part.rz);
    quat.setFromEuler(euler);
    scl.set(part.sx, part.sy, part.sz);
    mat4.compose(pos, quat, scl);
    mat3.getNormalMatrix(mat4);
    col.set(part.color);

    const pAttr = part.proto.attributes.position;
    const nAttr = part.proto.attributes.normal;
    for (let i = 0; i < pAttr.count; i++) {
      v.fromBufferAttribute(pAttr, i).applyMatrix4(mat4);
      n.fromBufferAttribute(nAttr, i).applyMatrix3(mat3).normalize();
      const idx = offset * 3;
      positions[idx] = v.x;
      positions[idx + 1] = v.y;
      positions[idx + 2] = v.z;
      normals[idx] = n.x;
      normals[idx + 1] = n.y;
      normals[idx + 2] = n.z;
      colors[idx] = col.r;
      colors[idx + 1] = col.g;
      colors[idx + 2] = col.b;
      offset += 1;
    }
  }
  stoneProto.dispose();
  moundProto.dispose();
  petalProto.dispose();

  const mergedGeo = new THREE.BufferGeometry();
  mergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  mergedGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mergedGeo.computeBoundingBox();
  mergedGeo.computeBoundingSphere();

  const staticMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0
  });
  const staticMesh = new THREE.Mesh(mergedGeo, staticMat);
  staticMesh.name = 'teahouse-landscape-merged';
  staticMesh.castShadow = false;
  staticMesh.receiveShadow = true;
  staticMesh.raycast = noPick;
  staticMesh.updateMatrix();
  staticMesh.matrixAutoUpdate = false;
  root.add(staticMesh);

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a3,
    emissive: 0xffc45e,
    emissiveIntensity: 0.62,
    roughness: 0.5
  });
  const glowInst = new THREE.InstancedMesh(glowGeo, glowMat, glowMatrices.length);
  glowInst.name = 'teahouse-landscape-glow';
  glowInst.castShadow = false;
  glowInst.receiveShadow = false;
  glowInst.raycast = noPick;
  glowMatrices.forEach((m, idx) => glowInst.setMatrixAt(idx, m));
  glowInst.instanceMatrix.needsUpdate = true;
  glowInst.computeBoundingBox();
  glowInst.computeBoundingSphere();
  glowInst.updateMatrix();
  glowInst.matrixAutoUpdate = false;
  root.add(glowInst);

  root.updateMatrix();
  root.updateMatrixWorld(true);

  function setServed(served, pulse = 0) {
    glowMat.emissiveIntensity = (served ? 0.88 : 0.62) + pulse * 0.32;
  }

  function dispose() {
    root.removeFromParent();
    glowInst.dispose();
    mergedGeo.dispose();
    staticMat.dispose();
    glowGeo.dispose();
    glowMat.dispose();
  }

  return {
    group: root,
    setServed,
    dispose,
    metrics: {
      propCount: LANDSCAPE_ITEMS.length,
      drawCalls: 2,
      zones: ['dongdong-r4', 'friend-r3', 'friend-r5'],
      minRoadClearance: Number(minRoadClearance.toFixed(3)),
      minStopClearance: Number(minStopClearance.toFixed(3)),
      maxPropHeight: Number(maxPropHeight.toFixed(3))
    }
  };
}
