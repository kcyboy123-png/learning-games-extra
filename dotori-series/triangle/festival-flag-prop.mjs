/**
 * festival-flag-prop.mjs
 *
 * 도토리마을 축제편(v2.1.0) 전용 3D 소품 모듈.
 * - 기존 Three.js 씬(scene.world.scene)에 scene.point('H') 기준 길 옆 빈 깃발 줄을 설치한다.
 * - 전달 저장의 세 꼭짓점 좌표와 색(flagDesign)으로 삼각 깃발 1장을 줄에 달거나(setFlag) 초기화(clear)한다.
 * - 외부 모델·이미지 자산 없이 기본 Three 지오메트리와 매트 재질만 사용한다.
 * - 기존 v2.1.0 파일·저장 키·공개본을 건드리지 않는다.
 */

const DEFAULT_DESIGN = Object.freeze({
  points: [
    { x: 1, y: 4 },
    { x: 5, y: 4 },
    { x: 3, y: 1 },
  ],
  fill: '#7ec496',
  stroke: '#2c5e44',
  rotationDeg: 0,
  flippedX: false,
  flippedY: false,
});

function readPoint(raw) {
  if (!raw) return { x: 0, y: 0, z: 0 };
  if (Array.isArray(raw)) {
    return {
      x: Number(raw[0]) || 0,
      y: raw.length >= 3 ? Number(raw[1]) || 0 : 0,
      z: raw.length >= 3 ? Number(raw[2]) || 0 : Number(raw[1]) || 0,
    };
  }
  return {
    x: Number(raw.x) || 0,
    y: Number(raw.y) || 0,
    z: Number(raw.z) || 0,
  };
}

function normalizePoints(rawPoints) {
  if (!Array.isArray(rawPoints) || rawPoints.length < 3) return null;
  const pts = [];
  for (const p of rawPoints.slice(0, 3)) {
    if (Array.isArray(p) && p.length >= 2) {
      const x = Number(p[0]);
      const y = Number(p[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
    } else if (p && typeof p === 'object') {
      const x = Number(p.x ?? p.col ?? p.c);
      const y = Number(p.y ?? p.row ?? p.r);
      if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
    }
  }
  return pts.length === 3 ? pts : null;
}

function resolveDesign(input) {
  if (!input || typeof input !== 'object') return null;
  const src = input.parcelMeta?.flagDesign || input.flagDesign || input;
  const pts = normalizePoints(src.points || src.vertices || src.flagPoints);
  if (!pts) return null;
  return {
    points: pts,
    ribbon: input.parcelMeta?.ribbon ?? src.ribbon,
    stamp: input.parcelMeta?.stamp ?? src.stamp,
    fill: typeof src.fill === 'string' && src.fill.trim() ? src.fill.trim() : DEFAULT_DESIGN.fill,
    stroke: typeof src.stroke === 'string' && src.stroke.trim() ? src.stroke.trim() : DEFAULT_DESIGN.stroke,
    rotationDeg: Number.isFinite(Number(src.rotationDeg)) ? Number(src.rotationDeg) : 0,
    flippedX: Boolean(src.flippedX),
    flippedY: Boolean(src.flippedY),
  };
}

async function loadThreeFallback(customUrl) {
  const candidates = [
    customUrl,
    'three',
    './three.module.js',
    './vendor/three.module.js',
    './lib/three.module.js',
    './assets/three.module.js',
  ].filter(Boolean);

  for (const spec of candidates) {
    try {
      const mod = await import(spec);
      if (mod && mod.Group && mod.Mesh && mod.Shape) return mod;
      if (mod?.default && mod.default.Group) return mod.default;
    } catch {
      // 다음 후보 경로 확인
    }
  }
  return null;
}

function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry && typeof child.geometry.dispose === 'function') {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        m?.map?.dispose();
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });
}

/**
 * 마을 선착장 축제 마당(H) 길 옆에 빈 깃발 줄과 완성 삼각 깃발 소품을 생성한다.
 *
 * @param {object} scene - createScene() 반환 객체 (scene.world.scene, scene.point('H') 사용)
 * @param {object} [options]
 * @param {object} [options.THREE] - Three.js 네임스페이스(생략 시 전역 또는 모듈 자동 탐색)
 * @param {string} [options.threeUrl] - Three.js 모듈 상대 경로(필요 시 지정)
 * @param {{x?:number,y?:number,z?:number}} [options.offset] - point('H') 기준 길 옆 오프셋
 * @param {number} [options.yaw=0.45] - 줄의 수평 회전 각도(라디안)
 * @param {number} [options.span=2.8] - 두 기둥 사이 간격
 * @param {number} [options.poleHeight=2.15] - 나무 기둥 높이
 * @param {number} [options.flagSize=0.92] - 삼각 깃발 최대 폭/높이
 */
export function createFestivalFlagProp(scene, options = {}) {
  const worldScene = scene?.world?.scene || null;
  if (!worldScene) {
    throw new Error('scene.world.scene을 찾을 수 없습니다.');
  }

  const anchorRaw = typeof scene.point === 'function' ? scene.point('H') : { x: 0, y: 0, z: 0 };
  const anchor = readPoint(anchorRaw);
  const offset = {
    x: Number.isFinite(options.offset?.x) ? options.offset.x : 1.75,
    y: Number.isFinite(options.offset?.y) ? options.offset.y : 0,
    z: Number.isFinite(options.offset?.z) ? options.offset.z : -1.35,
  };
  const yaw = Number.isFinite(options.yaw) ? options.yaw : 0.45;
  const span = Number.isFinite(options.span) ? options.span : 2.8;
  const poleHeight = Number.isFinite(options.poleHeight) ? options.poleHeight : 2.15;
  const flagSize = Number.isFinite(options.flagSize) ? options.flagSize : 0.92;
  const sag = 0.24;

  let THREE = options.THREE || scene?.THREE || scene?.world?.THREE || globalThis.THREE || null;
  let rootGroup = null;
  let flagPivot = null;
  let flagMeshGroup = null;
  let pendingDesign = null;
  let hasPendingState = false;
  let visibleState = true;
  let disposed = false;
  let animFrameId = null;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function stopFlutter() {
    if (animFrameId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (flagPivot) {
      flagPivot.rotation.x = 0;
      flagPivot.rotation.z = 0;
    }
  }

  function startFlutter() {
    if (prefersReducedMotion || disposed || !flagPivot || !flagMeshGroup) return;
    if (animFrameId !== null || typeof requestAnimationFrame !== 'function') return;

    const tick = (now) => {
      if (disposed || !flagPivot || !flagMeshGroup) {
        animFrameId = null;
        return;
      }
      if (typeof document === 'undefined' || !document.hidden) {
        const t = now * 0.0022;
        flagPivot.rotation.x = Math.sin(t) * 0.12;
        flagPivot.rotation.z = Math.cos(t * 0.75) * 0.045;
      }
      animFrameId = requestAnimationFrame(tick);
    };
    animFrameId = requestAnimationFrame(tick);
  }

  function buildBaseStructure() {
    if (!THREE || disposed || rootGroup) return;

    rootGroup = new THREE.Group();
    rootGroup.name = 'festival-flag-line-prop';
    rootGroup.position.set(anchor.x + offset.x, anchor.y + offset.y, anchor.z + offset.z);
    rootGroup.rotation.y = yaw;
    rootGroup.visible = visibleState;

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x8b6239,
      roughness: 0.88,
      metalness: 0.03,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xd9be93,
      roughness: 0.82,
      metalness: 0.02,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0xcbb184,
      roughness: 0.92,
      metalness: 0.0,
    });

    const halfSpan = span / 2;
    const poleGeo = new THREE.CylinderGeometry(0.055, 0.07, poleHeight, 10);
    const capGeo = new THREE.SphereGeometry(0.085, 10, 8);
    const baseGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.14, 10);

    for (const side of [-1, 1]) {
      const px = side * halfSpan;
      const pole = new THREE.Mesh(poleGeo, woodMat);
      pole.position.set(px, poleHeight / 2, 0);
      pole.castShadow = true;
      pole.receiveShadow = true;
      rootGroup.add(pole);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(px, poleHeight + 0.04, 0);
      rootGroup.add(cap);

      const base = new THREE.Mesh(baseGeo, woodMat);
      base.position.set(px, 0.07, 0);
      base.receiveShadow = true;
      rootGroup.add(base);
    }

    // 두 기둥 사이 살짝 처진 빈 깃발 줄
    const ropeY = poleHeight - 0.16;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-halfSpan, ropeY, 0),
      new THREE.Vector3(-halfSpan * 0.5, ropeY - sag * 0.72, 0),
      new THREE.Vector3(0, ropeY - sag, 0),
      new THREE.Vector3(halfSpan * 0.5, ropeY - sag * 0.72, 0),
      new THREE.Vector3(halfSpan, ropeY, 0),
    ]);
    const ropeGeo = new THREE.TubeGeometry(curve, 20, 0.018, 6, false);
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.name = 'festival-empty-rope';
    rootGroup.add(rope);

    // 줄 가운데 깃발이 매달리는 피벗 지점
    flagPivot = new THREE.Group();
    flagPivot.name = 'festival-flag-pivot';
    flagPivot.position.set(0, ropeY - sag, 0);
    rootGroup.add(flagPivot);

    worldScene.add(rootGroup);
  }

  function clearFlagMesh() {
    stopFlutter();
    if (flagMeshGroup && flagPivot) {
      flagPivot.remove(flagMeshGroup);
      disposeObject3D(flagMeshGroup);
      flagMeshGroup = null;
    }
  }

  function buildFlagMesh(design) {
    if (!THREE || !flagPivot || disposed) return;
    clearFlagMesh();

    // 학생의 3꼭짓점 좌표를 가로·세로 동일 배율로 투영해 변의 비, 직각, 방향을 그대로 유지한다.
    let pts = design.points.map((p) => ({ x: p.x, y: p.y }));
    const rawCx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const rawCy = pts.reduce((s, p) => s + p.y, 0) / pts.length;

    if (design.flippedX || design.flippedY) {
      pts = pts.map((p) => ({
        x: design.flippedX ? rawCx - (p.x - rawCx) : p.x,
        y: design.flippedY ? rawCy - (p.y - rawCy) : p.y,
      }));
    }

    if (design.rotationDeg) {
      const rad = (design.rotationDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      pts = pts.map((p) => {
        const dx = p.x - rawCx;
        const dy = p.y - rawCy;
        return {
          x: rawCx + dx * cos - dy * sin,
          y: rawCy + dx * sin + dy * cos,
        };
      });
    }

    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(maxX - minX, 0.001);
    const spanY = Math.max(maxY - minY, 0.001);
    const scale = flagSize / Math.max(spanX, spanY);

    const midX = (minX + maxX) / 2;
    // 그리드 y(아래로 증가)를 3D 로컬 y(위로 증가)로 변환해 상단이 줄(y=0)에 닿게 배치한다.
    const localPts = pts.map((p) => ({
      x: (p.x - midX) * scale,
      y: -(p.y - minY) * scale - 0.03,
    }));

    const shape = new THREE.Shape();
    shape.moveTo(localPts[0].x, localPts[0].y);
    shape.lineTo(localPts[1].x, localPts[1].y);
    shape.lineTo(localPts[2].x, localPts[2].y);
    shape.closePath();

    flagMeshGroup = new THREE.Group();
    flagMeshGroup.name = 'festival-student-flag';

    const flagGeo = new THREE.ShapeGeometry(shape);
    const flagMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.fill),
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.castShadow = true;
    flagMeshGroup.add(flagMesh);

    const ribbonColor = { 연두: '#4e9168', 노랑: '#dfa23d', 분홍: '#db7b74' }[design.ribbon];
    if (ribbonColor) {
      const top = localPts.reduce((a, b) => a.y >= b.y ? a : b);
      const bow = new THREE.Group();
      bow.name = 'festival-ribbon';
      bow.position.set(top.x, top.y, 0.035);
      for (const side of [-1, 1]) {
        const loop = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8),
          new THREE.MeshStandardMaterial({ color: ribbonColor }));
        loop.scale.set(0.083, 0.04, 0.025);
        loop.position.x = side * 0.062;
        loop.rotation.z = side * 0.28;
        bow.add(loop);
      }
      flagMeshGroup.add(bow);
    }
    if (['도토리', '축제별', '바람꽃'].includes(design.stamp)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff4d8';
      ctx.fillRect(8, 8, 112, 112);
      ctx.strokeStyle = '#996d46';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(16, 16, 96, 96);
      ctx.fillStyle = '#815832';
      if (design.stamp === '도토리') {
        ctx.beginPath();
        ctx.ellipse(64, 72, 22, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#473925';
        ctx.fillRect(38, 44, 52, 12);
        ctx.fillRect(62, 33, 6, 13);
      } else {
        ctx.font = '72px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(design.stamp === '축제별' ? '★' : '✿', 64, 67);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.23),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide }));
      seal.name = 'festival-stamp-' + design.stamp;
      seal.position.set((rawCx-midX)*scale, -(rawCy-minY)*scale-0.03, 0.017);
      flagMeshGroup.add(seal);
    }

    // 테두리 선(앞·뒤 양면에 살짝 띄워 Z-fighting 방지)
    const borderMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(design.stroke),
    });
    for (const zOff of [-0.006, 0.006]) {
      const linePts = [
        new THREE.Vector3(localPts[0].x, localPts[0].y, zOff),
        new THREE.Vector3(localPts[1].x, localPts[1].y, zOff),
        new THREE.Vector3(localPts[2].x, localPts[2].y, zOff),
        new THREE.Vector3(localPts[0].x, localPts[0].y, zOff),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
      flagMeshGroup.add(new THREE.Line(lineGeo, borderMat));
    }

    // 세 꼭짓점 핀 및 줄 고정 고리
    const pinGeo = new THREE.SphereGeometry(0.026, 8, 6);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf7,
      roughness: 0.6,
      metalness: 0.05,
    });
    const tieMat = new THREE.MeshStandardMaterial({
      color: 0x7d5a34,
      roughness: 0.85,
    });

    for (const p of localPts) {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(p.x, p.y, 0);
      flagMeshGroup.add(pin);

      // 줄(y=0) 가까이에 있는 상단 꼭짓점은 작은 고리로 줄에 연결한다.
      if (Math.abs(p.y) < 0.09) {
        const tieGeo = new THREE.CylinderGeometry(0.012, 0.012, Math.max(0.05, Math.abs(p.y) + 0.02), 6);
        const tie = new THREE.Mesh(tieGeo, tieMat);
        tie.position.set(p.x, p.y / 2, 0);
        flagMeshGroup.add(tie);
      }
    }

    flagPivot.add(flagMeshGroup);
    startFlutter();
  }

  function setFlag(designInput) {
    const design = resolveDesign(designInput);
    if (!design) {
      clear();
      return false;
    }
    pendingDesign = design;
    hasPendingState = true;
    if (THREE && rootGroup) {
      buildFlagMesh(design);
    }
    return true;
  }

  function clear() {
    pendingDesign = null;
    hasPendingState = true;
    clearFlagMesh();
  }

  function sync(hostState) {
    const delivered = Boolean(
      hostState &&
        (hostState.isDeliveredInVillage || hostState.deliveryStatus === 'delivered')
    );
    if (delivered) {
      return setFlag({ parcelMeta: { ...hostState.parcelMeta, flagDesign: hostState.parcelMeta?.flagDesign || DEFAULT_DESIGN } });
    }
    clear();
    return false;
  }

  function setVisible(visible) {
    visibleState = Boolean(visible);
    if (rootGroup) {
      rootGroup.visible = visibleState;
    }
  }

  function dispose() {
    disposed = true;
    stopFlutter();
    if (rootGroup) {
      worldScene.remove(rootGroup);
      disposeObject3D(rootGroup);
      rootGroup = null;
      flagPivot = null;
      flagMeshGroup = null;
    }
  }

  if (THREE) {
    buildBaseStructure();
  } else {
    loadThreeFallback(options.threeUrl).then((loadedThree) => {
      if (!loadedThree || disposed) return;
      THREE = loadedThree;
      buildBaseStructure();
      if (hasPendingState) {
        if (pendingDesign) buildFlagMesh(pendingDesign);
        else clearFlagMesh();
      }
    });
  }

  return {
    get group() {
      return rootGroup;
    },
    setFlag,
    clear,
    sync,
    setVisible,
    dispose,
  };
}
