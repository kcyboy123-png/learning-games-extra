/**
 * 도토리마을 초록이 3방(꽃비 · 솔이) 공용 조경 WebP 통합 배치 모듈
 *
 * 적용 범위:
 * - 로컬 적용 시 outputs/dotori-choroki-neon 아래에만 배치한다.
 * - 작업대 안쪽 HTML(cloth-sign.html, shade-cloth.html)의 수학·판정·저장키와
 *   기존 마을 캐릭터·저장 데이터는 건드리지 않는다.
 * - 자산 경로는 반드시 상대 경로(./assets/shared-landscaping/)만 사용한다.
 * - 공개 배포 금지 · 로컬 검증용
 */

export const SHARED_LANDSCAPING_BASE_PATH = './assets/shared-landscaping/';

export const SHARED_LANDSCAPING_FILES = Object.freeze({
  hydrangea: 'hydrangea.webp',
  azalea: 'azalea.webp',
  clover: 'clover.webp',
  daisy: 'daisy.webp',
  bench: 'bench.webp'
});

/**
 * 공용 조경 자산 규격 (낮은 수국·관목·클로버·데이지·옆면 쉼터 벤치)
 * - 모든 높이는 가게 처마 간판(y >= 1.9m)과 솔이 창틀(y >= 1.1m) 아래로 제한한다.
 * - renderMode:
 *   - 'cross': 2면 교차 알파 컷아웃 (수국, 철쭉, 클로버, 데이지)
 *   - 'single': 단면 알파 컷아웃 (벤치 — 교차 시 형태 왜곡 방지)
 */
export const ASSET_SPECS = Object.freeze({
  hydrangea: {
    file: SHARED_LANDSCAPING_FILES.hydrangea,
    label: '낮은 수국',
    width: 0.92,
    height: 0.68,
    sinkY: 0.03,
    renderMode: 'cross',
    radius: 0.42
  },
  azalea: {
    file: SHARED_LANDSCAPING_FILES.azalea,
    label: '낮은 관목(철쭉)',
    width: 0.86,
    height: 0.62,
    sinkY: 0.03,
    renderMode: 'cross',
    radius: 0.40
  },
  clover: {
    file: SHARED_LANDSCAPING_FILES.clover,
    label: '클로버',
    width: 0.78,
    height: 0.26,
    sinkY: 0.02,
    renderMode: 'cross',
    radius: 0.34
  },
  daisy: {
    file: SHARED_LANDSCAPING_FILES.daisy,
    label: '데이지',
    width: 0.64,
    height: 0.34,
    sinkY: 0.02,
    renderMode: 'cross',
    radius: 0.28
  },
  bench: {
    file: SHARED_LANDSCAPING_FILES.bench,
    label: '옆면 벤치',
    width: 1.42,
    height: 0.80,
    sinkY: 0.02,
    renderMode: 'single',
    radius: 0.68
  }
});

/**
 * 로컬 좌표계 기준(가게·창 정면 = +Z, 우측 옆면 = +X, 좌측 옆면 = -X)
 * - 정면(localZ > 0 이고 |localX| < frontClearHalfWidth)은 완전히 비워 둔다.
 * - 꽃비 가게: 옆면(좌·우 벽 외곽)에 낮은 수국·관목·클로버·데이지, 먼 옆쪽 쉼터에 벤치 1개.
 * - 솔이 창: 창 정면과 그늘 전시 시야를 완전히 비우고 좌·우 옆면 아래에 낮은 수국·관목·클로버·데이지.
 */
export const DEFAULT_KKOTBI_FLANK_OFFSETS = Object.freeze([
  // 좌측 옆면 (가게 외벽 바깥)
  { id: 'kkotbi-left-hydrangea', kind: 'hydrangea', lx: -3.25, lz: -0.35, scale: 1.0, yawOffset: 0.25 },
  { id: 'kkotbi-left-azalea',    kind: 'azalea',    lx: -3.55, lz: -1.25, scale: 0.96, yawOffset: -0.30 },
  { id: 'kkotbi-left-clover-1',  kind: 'clover',    lx: -2.95, lz:  0.40, scale: 1.05, yawOffset: 0.10 },
  { id: 'kkotbi-left-daisy',     kind: 'daisy',     lx: -3.45, lz:  0.25, scale: 0.95, yawOffset: 0.45 },

  // 우측 옆면 (작업대 외곽 바깥으로 충분히 이격)
  { id: 'kkotbi-right-hydrangea', kind: 'hydrangea', lx: 3.45, lz: -0.45, scale: 0.98, yawOffset: -0.20 },
  { id: 'kkotbi-right-clover-1',  kind: 'clover',    lx: 3.10, lz:  0.35, scale: 1.0,  yawOffset: 0.35 },
  { id: 'kkotbi-right-azalea',    kind: 'azalea',    lx: 3.75, lz: -1.30, scale: 0.94, yawOffset: 0.15 },

  // 우측 먼 옆면 쉼터 (진입로·정면·작업대에서 벗어난 위치)
  { id: 'kkotbi-side-bench',      kind: 'bench',     lx: 4.55, lz:  0.65, scale: 0.96, yawOffset: -Math.PI / 2 }
]);

export const DEFAULT_SOLI_FLANK_OFFSETS = Object.freeze([
  // 좌측 옆면 (창문 외곽 옆)
  { id: 'soli-left-hydrangea', kind: 'hydrangea', lx: -2.95, lz: -0.25, scale: 0.95, yawOffset: 0.20 },
  { id: 'soli-left-clover-1',  kind: 'clover',    lx: -2.65, lz:  0.42, scale: 1.0,  yawOffset: -0.15 },
  { id: 'soli-left-daisy',     kind: 'daisy',     lx: -3.20, lz:  0.30, scale: 0.95, yawOffset: 0.40 },

  // 우측 옆면 (창문 외곽 옆)
  { id: 'soli-right-azalea',   kind: 'azalea',    lx:  3.05, lz: -0.35, scale: 0.95, yawOffset: -0.25 },
  { id: 'soli-right-clover-1', kind: 'clover',    lx:  2.70, lz:  0.40, scale: 1.05, yawOffset: 0.18 },
  { id: 'soli-right-hydrangea',kind: 'hydrangea', lx:  3.45, lz: -1.15, scale: 0.92, yawOffset: 0.32 }
]);

/**
 * 기본 앵커 예시 (호스트가 실제 마을 좌표를 넘기면 그 값으로 덮어쓴다.)
 */
export const DEFAULT_CHOROKI_ANCHORS = Object.freeze({
  kkotbiShop: {
    x: 8.0,
    z: -4.0,
    yaw: 0,
    frontClearHalfWidth: 2.35,
    frontClearDepth: 4.2,
    npc: { x: 7.4, z: -2.3, radius: 1.15 },
    workbench: { x: 9.6, z: -2.4, radius: 1.25 },
    signCenter: { x: 8.0, y: 2.35, z: -3.2 }
  },
  soliWindow: {
    x: -8.0,
    z: -4.0,
    yaw: 0,
    frontClearHalfWidth: 2.25,
    frontClearDepth: 4.0,
    npc: { x: -7.5, z: -2.3, radius: 1.15 },
    workbench: { x: -9.5, z: -2.4, radius: 1.25 },
    windowCenter: { x: -8.0, y: 1.75, z: -3.3 }
  },
  // 공통 진입로(보행선) 구간 리스트: 각 구간의 반폭(halfWidth) 안쪽은 조경 금지
  walkwaySegments: [
    { x1: 0.0, z1: 8.0, x2: 0.0, z2: 1.2, halfWidth: 1.85 },
    { x1: 0.0, z1: 1.2, x2: 8.0, z2: 0.8, halfWidth: 1.75 },
    { x1: 0.0, z1: 1.2, x2: -8.0, z2: 0.8, halfWidth: 1.75 }
  ]
});

/* ============================================================================
   좌표 변환 및 금지 구역(정면 · 진입로 · NPC · 작업대) 판정
   ============================================================================ */

export function localToWorld(anchor, lx, lz) {
  const yaw = Number(anchor?.yaw) || 0;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return {
    x: (Number(anchor?.x) || 0) + lx * cos + lz * sin,
    z: (Number(anchor?.z) || 0) - lx * sin + lz * cos
  };
}

export function worldToLocal(anchor, wx, wz) {
  const yaw = Number(anchor?.yaw) || 0;
  const dx = wx - (Number(anchor?.x) || 0);
  const dz = wz - (Number(anchor?.z) || 0);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return {
    lx: dx * cos - dz * sin,
    lz: dx * sin + dz * cos
  };
}

function distPointToSegment2D(px, pz, x1, z1, x2, z2) {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-8) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / lenSq));
  const cx = x1 + t * vx;
  const cz = z1 + t * vz;
  return Math.hypot(px - cx, pz - cz);
}

/**
 * 단일 조경 항목이 금지 구역(가게·창 정면, 진입로, 꽃비·솔이, 작업대)을 침범하는지 검사한다.
 */
export function checkPlacementClearance(placement, anchors = DEFAULT_CHOROKI_ANCHORS) {
  const violations = [];
  const spec = ASSET_SPECS[placement.kind];
  if (!spec) {
    return { ok: false, violations: ['unknown-asset-kind'] };
  }

  const propRadius = spec.radius * (placement.scale || 1);
  const propHeight = spec.height * (placement.scale || 1);

  // 1) 높이 상한 검사 (간판·창 시야 보호)
  const maxAllowedHeight = placement.kind === 'bench' ? 0.90 : 0.82;
  if (propHeight > maxAllowedHeight) {
    violations.push(`height-exceeded:${propHeight.toFixed(2)}m>${maxAllowedHeight}m`);
  }

  // 2) 꽃비 가게 정면 비우기 검사
  if (anchors.kkotbiShop) {
    const loc = worldToLocal(anchors.kkotbiShop, placement.x, placement.z);
    const hw = (anchors.kkotbiShop.frontClearHalfWidth ?? 2.35) + propRadius;
    const fd = (anchors.kkotbiShop.frontClearDepth ?? 4.2) + propRadius;
    if (Math.abs(loc.lx) < hw && loc.lz > -0.15 && loc.lz < fd) {
      violations.push('kkotbi-front-clear-zone');
    }
    if (anchors.kkotbiShop.npc) {
      const d = Math.hypot(placement.x - anchors.kkotbiShop.npc.x, placement.z - anchors.kkotbiShop.npc.z);
      if (d < (anchors.kkotbiShop.npc.radius ?? 1.15) + propRadius) {
        violations.push('kkotbi-npc-clearance');
      }
    }
    if (anchors.kkotbiShop.workbench) {
      const d = Math.hypot(placement.x - anchors.kkotbiShop.workbench.x, placement.z - anchors.kkotbiShop.workbench.z);
      if (d < (anchors.kkotbiShop.workbench.radius ?? 1.25) + propRadius) {
        violations.push('kkotbi-workbench-clearance');
      }
    }
  }

  // 3) 솔이 창 정면 비우기 검사
  if (anchors.soliWindow) {
    const loc = worldToLocal(anchors.soliWindow, placement.x, placement.z);
    const hw = (anchors.soliWindow.frontClearHalfWidth ?? 2.25) + propRadius;
    const fd = (anchors.soliWindow.frontClearDepth ?? 4.0) + propRadius;
    if (Math.abs(loc.lx) < hw && loc.lz > -0.15 && loc.lz < fd) {
      violations.push('soli-front-clear-zone');
    }
    if (anchors.soliWindow.npc) {
      const d = Math.hypot(placement.x - anchors.soliWindow.npc.x, placement.z - anchors.soliWindow.npc.z);
      if (d < (anchors.soliWindow.npc.radius ?? 1.15) + propRadius) {
        violations.push('soli-npc-clearance');
      }
    }
    if (anchors.soliWindow.workbench) {
      const d = Math.hypot(placement.x - anchors.soliWindow.workbench.x, placement.z - anchors.soliWindow.workbench.z);
      if (d < (anchors.soliWindow.workbench.radius ?? 1.25) + propRadius) {
        violations.push('soli-workbench-clearance');
      }
    }
  }

  // 4) 공통 진입로(보행선) 비우기 검사
  const segs = Array.isArray(anchors.walkwaySegments) ? anchors.walkwaySegments : [];
  segs.forEach((seg, idx) => {
    const d = distPointToSegment2D(placement.x, placement.z, seg.x1, seg.z1, seg.x2, seg.z2);
    if (d < (seg.halfWidth ?? 1.75) + propRadius) {
      violations.push(`walkway-segment-${idx}`);
    }
  });

  return { ok: violations.length === 0, violations };
}

/**
 * 앵커와 오프셋을 결합해 최종 월드 배치 목록을 생성하고 금지 구역 위반 항목을 자동 분리한다.
 */
export function buildChorokiLandscapingPlan({
  anchors = DEFAULT_CHOROKI_ANCHORS,
  kkotbiOffsets = DEFAULT_KKOTBI_FLANK_OFFSETS,
  soliOffsets = DEFAULT_SOLI_FLANK_OFFSETS,
  includeBench = true
} = {}) {
  const candidates = [];

  if (anchors.kkotbiShop) {
    for (const item of kkotbiOffsets) {
      if (!includeBench && item.kind === 'bench') continue;
      const wp = localToWorld(anchors.kkotbiShop, item.lx, item.lz);
      candidates.push({
        id: item.id,
        zone: 'kkotbi',
        kind: item.kind,
        x: wp.x,
        z: wp.z,
        scale: item.scale ?? 1,
        yaw: (Number(anchors.kkotbiShop.yaw) || 0) + (item.yawOffset || 0)
      });
    }
  }

  if (anchors.soliWindow) {
    for (const item of soliOffsets) {
      if (!includeBench && item.kind === 'bench') continue;
      const wp = localToWorld(anchors.soliWindow, item.lx, item.lz);
      candidates.push({
        id: item.id,
        zone: 'soli',
        kind: item.kind,
        x: wp.x,
        z: wp.z,
        scale: item.scale ?? 1,
        yaw: (Number(anchors.soliWindow.yaw) || 0) + (item.yawOffset || 0)
      });
    }
  }

  const accepted = [];
  const rejected = [];

  for (const p of candidates) {
    const check = checkPlacementClearance(p, anchors);
    if (check.ok) {
      accepted.push(p);
    } else {
      rejected.push({ ...p, violations: check.violations });
    }
  }

  return { accepted, rejected };
}

/* ============================================================================
   Three.js 공용 조경 WebP 마운트 (외부 의존성 없음 · THREE 주입 방식)
   ============================================================================ */

export function resolveAssetUrl(kind, basePath = SHARED_LANDSCAPING_BASE_PATH) {
  const file = SHARED_LANDSCAPING_FILES[kind];
  if (!file) throw new Error(`Unknown shared landscaping kind: ${kind}`);
  const prefix = basePath.endsWith('/') ? basePath : `${basePath}/`;
  return `${prefix}${file}`;
}

function createCutoutPropGroup({ THREE, texture, spec, scale = 1, yaw = 0 }) {
  const group = new THREE.Group();
  const w = spec.width * scale;
  const h = spec.height * scale;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.45,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0
  });

  const geo = new THREE.PlaneGeometry(w, h);
  // 밑면이 y = 0에 닿도록 올려 지면 접촉 오차를 줄인다.
  geo.translate(0, h / 2 - spec.sinkY, 0);

  const meshA = new THREE.Mesh(geo, material);
  meshA.castShadow = false;
  meshA.receiveShadow = true;
  group.add(meshA);

  if (spec.renderMode === 'cross') {
    const meshB = new THREE.Mesh(geo, material);
    meshB.rotation.y = Math.PI / 2;
    meshB.castShadow = false;
    meshB.receiveShadow = true;
    group.add(meshB);
  }

  group.rotation.y = yaw;
  return { group, geometries: [geo], materials: [material] };
}

/**
 * 기존 Three.js 도토리마을 장면에 공용 조경 WebP를 마운트한다.
 *
 * @param {object} params
 * @param {object} params.THREE - 호스트의 Three.js 모듈
 * @param {object} params.scene - Three.js Scene 또는 부모 Group
 * @param {object} [params.anchors] - 꽃비 가게, 솔이 창, 진입로 실제 좌표
 * @param {function} [params.terrainHeightAt] - (x, z) => 지면 y 높이 함수
 * @param {string} [params.basePath] - 기본값 './assets/shared-landscaping/'
 * @param {boolean} [params.includeBench] - 옆면 벤치 포함 여부 (기본 true)
 * @param {function} [params.onAssetError] - 누락 WebP 발생 시 콜백
 */
export function mountChorokiSharedLandscaping({
  THREE,
  scene,
  anchors = DEFAULT_CHOROKI_ANCHORS,
  terrainHeightAt = () => 0,
  basePath = SHARED_LANDSCAPING_BASE_PATH,
  kkotbiOffsets = DEFAULT_KKOTBI_FLANK_OFFSETS,
  soliOffsets = DEFAULT_SOLI_FLANK_OFFSETS,
  includeBench = true,
  onAssetError = () => {}
}) {
  if (!THREE || !scene) {
    throw new Error('THREE와 scene을 전달해야 공용 조경을 마운트할 수 있습니다.');
  }

  const root = new THREE.Group();
  root.name = 'choroki-shared-landscaping-root';

  const plan = buildChorokiLandscapingPlan({
    anchors,
    kkotbiOffsets,
    soliOffsets,
    includeBench
  });

  const loader = new THREE.TextureLoader();
  const textureCache = new Map();
  const disposables = { geometries: [], materials: [], textures: [] };
  const mountedItems = [];
  const loadStatus = {};

  function getTexture(kind) {
    if (textureCache.has(kind)) return textureCache.get(kind);
    const url = resolveAssetUrl(kind, basePath);
    loadStatus[kind] = { url, loaded: false, error: null };
    const tex = loader.load(
      url,
      () => {
        loadStatus[kind].loaded = true;
      },
      undefined,
      (err) => {
        loadStatus[kind].error = err || new Error(`Failed to load ${url}`);
        onAssetError({ kind, url, error: loadStatus[kind].error });
      }
    );
    if ('SRGBColorSpace' in THREE && 'colorSpace' in tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = 4;
    textureCache.set(kind, tex);
    disposables.textures.push(tex);
    return tex;
  }

  for (const item of plan.accepted) {
    const spec = ASSET_SPECS[item.kind];
    const tex = getTexture(item.kind);
    const built = createCutoutPropGroup({
      THREE,
      texture: tex,
      spec,
      scale: item.scale,
      yaw: item.yaw
    });

    const groundY = Number(terrainHeightAt(item.x, item.z)) || 0;
    built.group.position.set(item.x, groundY, item.z);
    built.group.name = item.id;
    built.group.userData = {
      sharedLandscaping: true,
      kind: item.kind,
      zone: item.zone,
      radius: spec.radius * item.scale,
      height: spec.height * item.scale
    };

    root.add(built.group);
    disposables.geometries.push(...built.geometries);
    disposables.materials.push(...built.materials);
    mountedItems.push({ ...item, y: groundY, object3D: built.group });
  }

  scene.add(root);

  /**
   * 가로(1024×768)·세로(768×1024) 진입로 시선 가림 자가 점검
   * - 카메라에서 꽃비, 솔이, 완성 간판, 솔이 창으로 긋는 직선 시야 선분과
   *   조경 원기둥(x,z,y)이 교차하는지 검사한다.
   */
  function auditApproachSightlines(cameraPosList = []) {
    const protectedTargets = [];
    if (anchors.kkotbiShop?.npc) {
      protectedTargets.push({ name: '꽃비', x: anchors.kkotbiShop.npc.x, y: 1.0, z: anchors.kkotbiShop.npc.z });
    }
    if (anchors.kkotbiShop?.signCenter) {
      protectedTargets.push({ name: '꽃비 완성 간판', ...anchors.kkotbiShop.signCenter });
    }
    if (anchors.soliWindow?.npc) {
      protectedTargets.push({ name: '솔이', x: anchors.soliWindow.npc.x, y: 1.0, z: anchors.soliWindow.npc.z });
    }
    if (anchors.soliWindow?.windowCenter) {
      protectedTargets.push({ name: '솔이 햇빛천 창', ...anchors.soliWindow.windowCenter });
    }

    const blocked = [];
    for (const cam of cameraPosList) {
      for (const tgt of protectedTargets) {
        const dx = tgt.x - cam.x;
        const dy = tgt.y - cam.y;
        const dz = tgt.z - cam.z;
        const lenSq2D = dx * dx + dz * dz;
        if (lenSq2D < 1e-6) continue;

        for (const prop of mountedItems) {
          const spec = ASSET_SPECS[prop.kind];
          const r = spec.radius * prop.scale;
          const h = spec.height * prop.scale;
          const t = ((prop.x - cam.x) * dx + (prop.z - cam.z) * dz) / lenSq2D;
          if (t <= 0.05 || t >= 0.98) continue;

          const cx = cam.x + dx * t;
          const cy = cam.y + dy * t;
          const cz = cam.z + dz * t;
          const horizDist = Math.hypot(prop.x - cx, prop.z - cz);
          if (horizDist < r && cy >= prop.y && cy <= prop.y + h) {
            blocked.push({
              cameraLabel: cam.label || 'approach',
              target: tgt.name,
              blockerId: prop.id,
              kind: prop.kind
            });
          }
        }
      }
    }

    return {
      ok: blocked.length === 0 && plan.rejected.length === 0,
      mountedCount: mountedItems.length,
      rejectedCount: plan.rejected.length,
      blocked
    };
  }

  function dispose() {
    if (root.parent) root.parent.remove(root);
    disposables.geometries.forEach((g) => g.dispose && g.dispose());
    disposables.materials.forEach((m) => m.dispose && m.dispose());
    disposables.textures.forEach((t) => t.dispose && t.dispose());
  }

  return {
    root,
    plan,
    mountedItems,
    loadStatus,
    auditApproachSightlines,
    dispose
  };
}
