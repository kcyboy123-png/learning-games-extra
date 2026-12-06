/**
 * 꽃비의 천 간판(5-2 소수의 곱셈) 공통 도토리마을 호스트 독립 연동 모듈
 * - 외부 라이브러리 의존성 없음 (순수 ES Module)
 * - 원본 cloth-sign.html 무수정 연동 지원 (표준 postMessage 계약 + 동일 출처 읽기 전용 저장 감지)
 * - 독립 저장키 사용 (기존 마을/학생/미션 원본 저장키와 완전 분리)
 * - 공개 배포 금지 · 로컬 검증용
 */

export const DOTORI_MISSION_PROTOCOL = 'dotori-village-mission-v1';
export const KKOTBI_MISSION_ID = 'kkotbi-cloth-sign';
export const VILLAGE_HOST_STORAGE_KEY = 'dotori_village_kkotbi_cloth_sign_host_v1';
export const SOURCE_MISSION_STORAGE_KEY = 'changyong_math52_cloth_sign_core_v1';

export const KKOTBI_MATH_SPEC = Object.freeze({
  unit: '5-2-decimal-multiplication',
  widthM: 1.2,
  heightM: 0.8,
  gridUnitM: 0.1,
  cols: 12,
  rows: 8,
  cells: 96,
  cellAreaM2: 0.01,
  areaM2: 0.96,
  aspectRatio: 1.5 // 1.2 / 0.8 = 3 / 2
});

export const FABRIC_PALETTE = Object.freeze({
  peach: { id: 'peach', label: '살구 꽃비', fill: '#f2c6b4', weave: '#e5ac96', stroke: '#b9694f', text: '#4a2317' },
  sage:  { id: 'sage',  label: '들풀 민트', fill: '#cbe1d3', weave: '#aecdb9', stroke: '#3c7154', text: '#1d3c2b' },
  cream: { id: 'cream', label: '햇살 크림', fill: '#f4e8c8', weave: '#e5d4a6', stroke: '#9f7f38', text: '#4a3813' },
  sky:   { id: 'sky',   label: '쪽빛 하늘', fill: '#cde0ee', weave: '#aecbe0', stroke: '#3d6b8e', text: '#1a364d' },
  lilac: { id: 'lilac', label: '연보라 꽃', fill: '#dfd3eb', weave: '#c8b5dc', stroke: '#6c518c', text: '#35224c' }
});

export const VALID_TRIMS = Object.freeze(['stitch', 'petal', 'wave', 'tassel']);
export const VALID_STAMPS = Object.freeze(['blossom', 'sunflower', 'leaf', 'ribbon']);

const ALLOWED_EVENTS = new Set(['start', 'cancel', 'complete']);

/* ============================================================================
   유틸리티 및 검증기
   ============================================================================ */

function isNear(a, b, eps = 1e-6) {
  return typeof a === 'number' && Number.isFinite(a) && Math.abs(a - b) <= eps;
}

export function sanitizeSignTitle(raw) {
  if (typeof raw !== 'string') return '꽃비 꽃집';
  const cleaned = raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 12);
  return cleaned || '꽃비 꽃집';
}

export function normalizeEventName(packet) {
  if (!packet || typeof packet !== 'object') {
    return { ok: false, reason: 'invalid-packet' };
  }
  const hasEvent = typeof packet.event === 'string' && packet.event.length > 0;
  const hasType = typeof packet.type === 'string' && packet.type.length > 0;
  if (!hasEvent && !hasType) {
    return { ok: false, reason: 'missing-event-type' };
  }
  const mapAlias = (v) => {
    const lower = v.trim().toLowerCase();
    if (lower === 'start' || lower === 'mission:start' || lower === 'dotori:mission:start') return 'start';
    if (lower === 'cancel' || lower === 'close' || lower === 'mission:cancel' || lower === 'dotori:mission:cancel') return 'cancel';
    if (lower === 'complete' || lower === 'done' || lower === 'mission:complete' || lower === 'dotori:mission:complete') return 'complete';
    return '';
  };
  const evNorm = hasEvent ? mapAlias(packet.event) : '';
  const tyNorm = hasType ? mapAlias(packet.type) : '';
  if (hasEvent && hasType && evNorm !== tyNorm) {
    return { ok: false, reason: 'conflicting-event-and-type' };
  }
  const resolved = evNorm || tyNorm;
  if (!ALLOWED_EVENTS.has(resolved)) {
    return { ok: false, reason: 'unsupported-event' };
  }
  return { ok: true, event: resolved };
}

export function validateAndNormalizeResult(raw, source = 'direct') {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'missing-result' };
  }

  const mathIn = raw.math && typeof raw.math === 'object' ? raw.math : {};
  const signIn = raw.sign && typeof raw.sign === 'object' ? raw.sign : {};

  const widthM = Number(mathIn.widthM ?? signIn.widthM);
  const heightM = Number(mathIn.heightM ?? signIn.heightM);
  const cells = Number(mathIn.cells);
  const cellAreaM2 = Number(mathIn.cellAreaM2);
  const areaM2 = Number(mathIn.areaM2);

  if (
    !isNear(widthM, KKOTBI_MATH_SPEC.widthM) ||
    !isNear(heightM, KKOTBI_MATH_SPEC.heightM) ||
    !isNear(cells, KKOTBI_MATH_SPEC.cells) ||
    !isNear(cellAreaM2, KKOTBI_MATH_SPEC.cellAreaM2) ||
    !isNear(areaM2, KKOTBI_MATH_SPEC.areaM2)
  ) {
    return { ok: false, reason: 'math-spec-mismatch' };
  }

  const colorId = Object.prototype.hasOwnProperty.call(FABRIC_PALETTE, signIn.colorId)
    ? signIn.colorId
    : 'peach';
  const trimId = VALID_TRIMS.includes(signIn.trimId) ? signIn.trimId : 'petal';
  const stamps = Array.isArray(signIn.stamps)
    ? signIn.stamps.filter((id) => VALID_STAMPS.includes(id)).slice(0, 2)
    : ['blossom'];
  const title = sanitizeSignTitle(signIn.title);
  const wrongAttempts = Number.isFinite(Number(mathIn.wrongAttempts))
    ? Math.max(0, Math.round(Number(mathIn.wrongAttempts)))
    : 0;

  const normalized = {
    protocol: DOTORI_MISSION_PROTOCOL,
    missionId: KKOTBI_MISSION_ID,
    unit: KKOTBI_MATH_SPEC.unit,
    source,
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : new Date().toISOString(),
    math: {
      widthM: KKOTBI_MATH_SPEC.widthM,
      heightM: KKOTBI_MATH_SPEC.heightM,
      gridUnitM: KKOTBI_MATH_SPEC.gridUnitM,
      cells: KKOTBI_MATH_SPEC.cells,
      cellAreaM2: KKOTBI_MATH_SPEC.cellAreaM2,
      areaM2: KKOTBI_MATH_SPEC.areaM2,
      aspectRatio: KKOTBI_MATH_SPEC.aspectRatio,
      wrongAttempts
    },
    sign: {
      colorId,
      trimId,
      stamps,
      title,
      widthM: KKOTBI_MATH_SPEC.widthM,
      heightM: KKOTBI_MATH_SPEC.heightM,
      aspectRatio: KKOTBI_MATH_SPEC.aspectRatio
    }
  };

  return { ok: true, result: normalized };
}

/**
 * 무수정 cloth-sign.html의 로컬 저장소 스냅샷을 읽기 전용으로 해석한다.
 */
export function parseRawMissionStorage(rawJson) {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') return null;
    const unfold = parsed.unfold || {};
    const calc = parsed.calc || {};
    const sign = parsed.sign || {};

    const mathCompleted =
      Number(unfold.cols) === KKOTBI_MATH_SPEC.cols &&
      Number(unfold.rows) === KKOTBI_MATH_SPEC.rows &&
      Boolean(unfold.matched) &&
      Boolean(calc.cellsSolved) &&
      Boolean(calc.eqSolved) &&
      Boolean(calc.reasonSolved);

    const isHung = Boolean(sign.isHung) && Boolean(parsed.coreCompleted) && mathCompleted;
    const signature = JSON.stringify({
      isHung,
      colorId: sign.colorId || '',
      trimId: sign.trimId || '',
      stamps: Array.isArray(sign.stamps) ? sign.stamps.slice(0, 2) : [],
      title: typeof sign.title === 'string' ? sign.title : ''
    });

    if (!isHung) {
      return { completed: false, signature, result: null };
    }

    const validated = validateAndNormalizeResult(
      {
        math: {
          widthM: KKOTBI_MATH_SPEC.widthM,
          heightM: KKOTBI_MATH_SPEC.heightM,
          cells: KKOTBI_MATH_SPEC.cells,
          cellAreaM2: KKOTBI_MATH_SPEC.cellAreaM2,
          areaM2: KKOTBI_MATH_SPEC.areaM2,
          wrongAttempts: Array.isArray(calc.distinctWrongKeys) ? calc.distinctWrongKeys.length : 0
        },
        sign: {
          colorId: sign.colorId,
          trimId: sign.trimId,
          stamps: sign.stamps,
          title: sign.title,
          widthM: KKOTBI_MATH_SPEC.widthM,
          heightM: KKOTBI_MATH_SPEC.heightM
        }
      },
      'storage-bridge'
    );

    if (!validated.ok) return { completed: false, signature, result: null };
    return { completed: true, signature, result: validated.result };
  } catch (_) {
    return null;
  }
}

/* ============================================================================
   독립 저장소 관리자 (마을 호스트 전용 저장키)
   ============================================================================ */

function createDefaultHostRecord() {
  return {
    version: 1,
    protocol: DOTORI_MISSION_PROTOCOL,
    missionId: KKOTBI_MISSION_ID,
    requestHeard: false,
    signInstalled: false,
    lastResult: null,
    updatedAt: null
  };
}

export function createHostStorage(storageKey = VILLAGE_HOST_STORAGE_KEY, storageObj = null) {
  const getStore = () => {
    if (storageObj) return storageObj;
    try {
      return window.localStorage;
    } catch (_) {
      return null;
    }
  };

  function load() {
    const def = createDefaultHostRecord();
    const store = getStore();
    if (!store) return def;
    try {
      const raw = store.getItem(storageKey);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;

      const rec = createDefaultHostRecord();
      rec.requestHeard = Boolean(parsed.requestHeard);
      if (parsed.lastResult) {
        const checked = validateAndNormalizeResult(parsed.lastResult, parsed.lastResult.source || 'restored');
        if (checked.ok) {
          rec.lastResult = checked.result;
          rec.signInstalled = Boolean(parsed.signInstalled);
          rec.requestHeard = true;
        }
      }
      rec.updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null;
      return rec;
    } catch (_) {
      return def;
    }
  }

  function save(record) {
    const store = getStore();
    if (!store) return false;
    try {
      const payload = {
        ...record,
        version: 1,
        protocol: DOTORI_MISSION_PROTOCOL,
        missionId: KKOTBI_MISSION_ID,
        updatedAt: new Date().toISOString()
      };
      store.setItem(storageKey, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function clear() {
    const store = getStore();
    if (!store) return false;
    try {
      store.removeItem(storageKey);
      return true;
    } catch (_) {
      return false;
    }
  }

  return { storageKey, load, save, clear };
}

/* ============================================================================
   처마 간판 텍스처(Canvas 3:2) 및 3D 메시 적용 도우미
   ============================================================================ */

function drawStampCanvas(ctx, stampId, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (stampId === 'blossom') {
    ctx.fillStyle = '#f7a8b8';
    const pts = [
      [0, -14],
      [13.3, -4.3],
      [8.2, 11.3],
      [-8.2, 11.3],
      [-13.3, -4.3]
    ];
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f6d155';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (stampId === 'sunflower') {
    ctx.fillStyle = '#f0b429';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 4) * i);
      ctx.beginPath();
      ctx.ellipse(0, -15, 5.2, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stampId === 'leaf') {
    ctx.fillStyle = '#4f9468';
    ctx.beginPath();
    ctx.moveTo(-16, 13);
    ctx.bezierCurveTo(-16, -9, 3, -19, 19, -15);
    ctx.bezierCurveTo(17, 3, 6, 17, -16, 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e4f0e9';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 11);
    ctx.lineTo(11, -9);
    ctx.stroke();
  } else if (stampId === 'ribbon') {
    ctx.fillStyle = '#d4654a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-19, -11);
    ctx.lineTo(-16, 11);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(19, -11);
    ctx.lineTo(16, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b84c33';
    ctx.beginPath();
    ctx.moveTo(-3, 3);
    ctx.lineTo(-11, 19);
    ctx.lineTo(-3, 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(3, 3);
    ctx.lineTo(11, 19);
    ctx.lineTo(3, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3a683';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * 1.2 m × 0.8 m (3:2 비율) 처마 간판 캔버스 텍스처를 생성한다.
 * - Three.js의 `new THREE.CanvasTexture(canvas)`에 그대로 전달 가능하다.
 */
export function createEavesSignTextureCanvas(signData, options = {}) {
  const width = options.width || 600;
  const height = Math.round(width / KKOTBI_MATH_SPEC.aspectRatio); // 3:2 비율 고정 (600x400)
  const canvas = options.canvas || document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const palette = FABRIC_PALETTE[signData?.colorId] || FABRIC_PALETTE.peach;
  const trimId = VALID_TRIMS.includes(signData?.trimId) ? signData.trimId : 'petal';
  const stamps = Array.isArray(signData?.stamps) ? signData.stamps.filter((s) => VALID_STAMPS.includes(s)).slice(0, 2) : ['blossom'];
  const title = sanitizeSignTitle(signData?.title);

  const pad = Math.round(width * 0.02);
  const signX = pad;
  const signY = pad;
  const signW = width - pad * 2;
  const signH = trimId === 'wave' || trimId === 'tassel' ? height - pad * 2 - Math.round(height * 0.075) : height - pad * 2;

  ctx.clearRect(0, 0, width, height);

  // 천 배경과 직물 결
  ctx.fillStyle = palette.fill;
  ctx.fillRect(signX, signY, signW, signH);

  ctx.strokeStyle = palette.weave;
  ctx.lineWidth = 1.4;
  const step = 16;
  ctx.beginPath();
  for (let x = signX + step; x < signX + signW; x += step) {
    ctx.moveTo(x, signY);
    ctx.lineTo(x, signY + signH);
  }
  for (let y = signY + step; y < signY + signH; y += step) {
    ctx.moveTo(signX, y);
    ctx.lineTo(signX + signW, y);
  }
  ctx.stroke();

  // 외곽 테두리
  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 6;
  ctx.strokeRect(signX + 3, signY + 3, signW - 6, signH - 6);

  // 테두리 장식
  if (trimId === 'stitch') {
    ctx.save();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(signX + 18, signY + 18, signW - 36, signH - 36);
    ctx.restore();
  } else if (trimId === 'petal') {
    ctx.strokeStyle = palette.stroke;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.strokeRect(signX + 24, signY + 24, signW - 48, signH - 48);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = '#ffffff';
    for (let px = signX + 26; px <= signX + signW - 26; px += 34) {
      ctx.beginPath(); ctx.arc(px, signY + 15, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px, signY + signH - 15, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    for (let py = signY + 42; py <= signY + signH - 42; py += 34) {
      ctx.beginPath(); ctx.arc(signX + 15, py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(signX + signW - 15, py, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (trimId === 'wave') {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(signX + 16, signY + 16, signW - 32, signH - 32);
    ctx.restore();

    const waveCount = 12;
    const seg = (signW - 16) / waveCount;
    ctx.fillStyle = '#fffdf9';
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(signX + 8, signY + signH);
    for (let i = 0; i < waveCount; i++) {
      const sx = signX + 8 + i * seg;
      ctx.quadraticCurveTo(sx + seg / 2, signY + signH + 24, sx + seg, signY + signH);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (trimId === 'tassel') {
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 4;
    ctx.strokeRect(signX + 18, signY + 18, signW - 36, signH - 36);
    const tasselCount = 9;
    for (let i = 0; i < tasselCount; i++) {
      const tx = signX + 34 + (i * (signW - 68)) / (tasselCount - 1);
      ctx.beginPath();
      ctx.moveTo(tx, signY + signH);
      ctx.lineTo(tx, signY + signH + 22);
      ctx.stroke();
      ctx.fillStyle = palette.stroke;
      ctx.beginPath();
      ctx.arc(tx, signY + signH + 24, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 꽃 도장 (최대 2개)
  const stampY = signY + signH * 0.48;
  if (stamps[0]) {
    drawStampCanvas(ctx, stamps[0], signX + 76, stampY, 1.35);
    drawStampCanvas(ctx, stamps[1] || stamps[0], signX + signW - 76, stampY, 1.35);
  }

  // 가게 이름 및 1.2 m × 0.8 m = 0.96 m² 표기
  ctx.fillStyle = palette.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = title.length > 8 ? 44 : 56;
  ctx.font = `800 ${fontSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  ctx.fillText(title, signX + signW / 2, signY + signH * 0.47);

  const measures = '1.2 m × 0.8 m = 0.96 m²';
  const labelX = signX + signW / 2, labelY = signY + signH * 0.77;
  const labelWidth = signW * .86, labelHeight = signH * .17;
  ctx.fillStyle = '#fff7e5';
  ctx.beginPath();
  ctx.roundRect(labelX - labelWidth / 2, labelY - labelHeight / 2, labelWidth, labelHeight, 12);
  ctx.fill();
  ctx.fillStyle = '#263c30';
  ctx.font = `800 ${Math.round(width * .066)}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  ctx.fillText(measures, labelX, labelY, labelWidth - signW * .055);

  return canvas;
}

/**
 * 기존 Three.js 호스트의 처마 간판 메시에 텍스처와 1.2 m : 0.8 m (3:2) 비율을 적용한다.
 * - THREE 모듈은 호스트가 주입하므로 이 모듈은 Three.js에 직접 의존하지 않는다.
 */
export function applySignToThreeMesh({ THREE, mesh, signData, worldWidth = 1.2 }) {
  if (!mesh || !signData) return null;
  const worldHeight = worldWidth / KKOTBI_MATH_SPEC.aspectRatio; // 0.8 m 비율 유지
  const canvas = createEavesSignTextureCanvas(signData, { width: 600 });

  if (mesh.scale && typeof mesh.scale.set === 'function') {
    mesh.scale.set(worldWidth, worldHeight, 1);
  }
  mesh.visible = true;

  if (THREE && typeof THREE.CanvasTexture === 'function' && mesh.material) {
    const tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE && 'colorSpace' in tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    const prevMap = mesh.material.map;
    mesh.material.map = tex;
    mesh.material.transparent = true;
    mesh.material.needsUpdate = true;
    if (prevMap && typeof prevMap.dispose === 'function') {
      prevMap.dispose();
    }
  }

  return { canvas, worldWidth, worldHeight, aspectRatio: KKOTBI_MATH_SPEC.aspectRatio };
}

/* ============================================================================
   가로·세로 터치 대응 가게 작업 창 (오버레이 모달 + iframe 브리지)
   ============================================================================ */

let modalStyleInjected = false;
function injectWorkbenchModalStyle() {
  if (modalStyleInjected || typeof document === 'undefined') return;
  modalStyleInjected = true;
  const style = document.createElement('style');
  style.id = 'dotori-kkotbi-workbench-style';
  style.textContent = `
    .dotori-wb-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(18, 26, 21, 0.74);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right))
               max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left));
      box-sizing: border-box;
      font-family: "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
    }
    .dotori-wb-shell {
      width: min(1160px, 100%);
      height: min(820px, 100%);
      background: #fffdf9;
      border: 2px solid #d5cab8;
      border-radius: 18px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    .dotori-wb-bar {
      min-height: 54px;
      padding: 6px 12px;
      background: #234d39;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .dotori-wb-title {
      font-size: 15px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .dotori-wb-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .dotori-wb-btn {
      min-height: 44px;
      min-width: 44px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1.5px solid rgba(255, 255, 255, 0.36);
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .dotori-wb-btn.is-primary {
      background: #e2f3ea;
      color: #1b4b34;
      border-color: #e2f3ea;
    }
    .dotori-wb-frame-wrap {
      flex: 1;
      position: relative;
      background: #f6f1e7;
      min-height: 0;
    }
    .dotori-wb-frame {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
      background: #f6f1e7;
    }
    @media (max-width: 640px) {
      .dotori-wb-shell {
        border-radius: 12px;
      }
      .dotori-wb-title {
        font-size: 13.5px;
      }
    }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
   메인 독립 어댑터: createKkotbiVillageAdapter
   ============================================================================ */

export function createKkotbiVillageAdapter(options = {}) {
  const missionUrl = options.missionUrl || './cloth-sign.html';
  const expectedOrigin = options.expectedOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
  const storage = createHostStorage(options.storageKey || VILLAGE_HOST_STORAGE_KEY, options.storage);
  const pollIntervalMs = Math.max(250, Number(options.pollIntervalMs) || 400);

  const hooks = {
    onRequestHeard: typeof options.onRequestHeard === 'function' ? options.onRequestHeard : () => {},
    onStart: typeof options.onStart === 'function' ? options.onStart : () => {},
    onCancel: typeof options.onCancel === 'function' ? options.onCancel : () => {},
    onComplete: typeof options.onComplete === 'function' ? options.onComplete : () => {},
    onRestore: typeof options.onRestore === 'function' ? options.onRestore : () => {},
    onSignChange: typeof options.onSignChange === 'function' ? options.onSignChange : () => {},
    onPauseWorld: typeof options.onPauseWorld === 'function' ? options.onPauseWorld : () => {}
  };

  let record = storage.load();
  let activeSession = null;
  let modalEl = null;
  let iframeEl = null;
  let applyBtnEl = null;
  let pollTimer = null;
  let baselineStorageSig = '';
  let latestStorageParsed = null;

  function makeSessionId() {
    return `${KKOTBI_MISSION_ID}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function readSourceMissionSnapshot() {
    try {
      const raw = window.localStorage.getItem(SOURCE_MISSION_STORAGE_KEY);
      return parseRawMissionStorage(raw);
    } catch (_) {
      return null;
    }
  }

  function restore() {
    record = storage.load();
    if (record.signInstalled && record.lastResult) {
      hooks.onSignChange(record.lastResult.sign, record.lastResult);
      hooks.onRestore(record);
    }
    return record;
  }

  function hearRequest() {
    if (!record.requestHeard) {
      record.requestHeard = true;
      storage.save(record);
    }
    hooks.onRequestHeard({
      missionId: KKOTBI_MISSION_ID,
      npc: '꽃비',
      prompt: '가로 1.2 m, 세로 0.8 m 천 간판의 넓이를 구해 가게 처마에 걸어 주세요.',
      mathSpec: KKOTBI_MATH_SPEC
    });
    return record;
  }

  function cleanupModal() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('message', handleWindowMessage);
      window.removeEventListener('storage', handleStorageEvent);
    }
    if (modalEl && modalEl.parentNode) {
      modalEl.parentNode.removeChild(modalEl);
    }
    modalEl = null;
    iframeEl = null;
    applyBtnEl = null;
    hooks.onPauseWorld(false);
  }

  function finalizeComplete(validatedResult) {
    if (!activeSession) {
      // 세션 외부에서 직접 complete 결과를 주입하는 경우에도 검증 후 반영 허용
      record.requestHeard = true;
      record.signInstalled = true;
      record.lastResult = validatedResult;
      storage.save(record);
      hooks.onSignChange(validatedResult.sign, validatedResult);
      hooks.onComplete({
        protocol: DOTORI_MISSION_PROTOCOL,
        missionId: KKOTBI_MISSION_ID,
        sessionId: null,
        event: 'complete',
        result: validatedResult
      });
      return { ok: true, result: validatedResult };
    }

    const sig = JSON.stringify(validatedResult.sign) + '|' + validatedResult.math.areaM2;
    if (activeSession.completedSignature === sig) {
      return { ok: true, duplicate: true, result: validatedResult };
    }
    activeSession.completedSignature = sig;
    activeSession.status = 'completed';

    record.requestHeard = true;
    record.signInstalled = true;
    record.lastResult = validatedResult;
    storage.save(record);

    const completedSessionId = activeSession.sessionId;
    cleanupModal();
    activeSession = null;

    hooks.onSignChange(validatedResult.sign, validatedResult);
    hooks.onComplete({
      protocol: DOTORI_MISSION_PROTOCOL,
      missionId: KKOTBI_MISSION_ID,
      sessionId: completedSessionId,
      event: 'complete',
      result: validatedResult
    });
    return { ok: true, result: validatedResult };
  }

  function cancelWorkbench(reason = 'user-closed') {
    if (!activeSession) return { ok: false, reason: 'no-active-session' };
    const cancelledSessionId = activeSession.sessionId;
    cleanupModal();
    activeSession = null;

    const payload = {
      protocol: DOTORI_MISSION_PROTOCOL,
      missionId: KKOTBI_MISSION_ID,
      sessionId: cancelledSessionId,
      event: 'cancel',
      reason,
      cancelledAt: new Date().toISOString()
    };
    hooks.onCancel(payload);
    return { ok: true, payload };
  }

  function inspectMissionStorage() {
    if (!activeSession) return;
    const snap = readSourceMissionSnapshot();
    latestStorageParsed = snap;

    if (applyBtnEl) {
      applyBtnEl.hidden = !(snap && snap.completed);
    }

    if (snap && snap.completed && snap.signature !== baselineStorageSig) {
      baselineStorageSig = snap.signature;
      finalizeComplete(snap.result);
    }
  }

  function handleStorageEvent(e) {
    if (!activeSession) return;
    if (e.key && e.key !== SOURCE_MISSION_STORAGE_KEY) return;
    inspectMissionStorage();
  }

  function handleWindowMessage(e) {
    if (!activeSession) return;
    // origin 및 iframe 출처 검증
    if (expectedOrigin && expectedOrigin !== 'null' && e.origin !== expectedOrigin) {
      return;
    }
    if (iframeEl && iframeEl.contentWindow && e.source !== iframeEl.contentWindow) {
      return;
    }
    const packet = e.data;
    if (!packet || typeof packet !== 'object') return;
    if (packet.protocol && packet.protocol !== DOTORI_MISSION_PROTOCOL) return;
    if (packet.missionId && packet.missionId !== KKOTBI_MISSION_ID) return;

    const ev = normalizeEventName(packet);
    if (!ev.ok) return;

    if (ev.event === 'cancel') {
      cancelWorkbench(packet.reason || 'mission-cancelled');
      return;
    }
    if (ev.event === 'complete') {
      const checked = validateAndNormalizeResult(packet.result || packet, 'postMessage');
      if (checked.ok) {
        finalizeComplete(checked.result);
      }
    }
  }

  function openWorkbench(openOpts = {}) {
    if (activeSession) {
      return { ok: false, reason: 'already-open', sessionId: activeSession.sessionId };
    }
    if (!record.requestHeard) {
      hearRequest();
    }

    injectWorkbenchModalStyle();
    const sessionId = makeSessionId();
    const initialSnap = readSourceMissionSnapshot();
    baselineStorageSig = initialSnap ? initialSnap.signature : '';
    latestStorageParsed = initialSnap;

    activeSession = {
      sessionId,
      status: 'running',
      startedAt: new Date().toISOString(),
      completedSignature: ''
    };

    const mountRoot = openOpts.container || document.body;
    const backdrop = document.createElement('div');
    backdrop.className = 'dotori-wb-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', '꽃비의 천 간판 작업 창');

    backdrop.innerHTML = `
      <div class="dotori-wb-shell">
        <div class="dotori-wb-bar">
          <div class="dotori-wb-title">
            <span>꽃비 가게 작업 창 · 1.2 m × 0.8 m 천 간판</span>
          </div>
          <div class="dotori-wb-actions">
            <button type="button" class="dotori-wb-btn is-primary" data-wb-apply hidden>완료한 간판 처마에 걸기</button>
            <button type="button" class="dotori-wb-btn" data-wb-cancel>작업 닫기</button>
          </div>
        </div>
        <div class="dotori-wb-frame-wrap">
          <iframe class="dotori-wb-frame" title="꽃비의 천 간판 학습 미션"></iframe>
        </div>
      </div>
    `;

    const frame = backdrop.querySelector('iframe');
    const cancelBtn = backdrop.querySelector('[data-wb-cancel]');
    const applyBtn = backdrop.querySelector('[data-wb-apply]');
    frame.src = openOpts.missionUrl || missionUrl;

    if (initialSnap && initialSnap.completed) {
      applyBtn.hidden = false;
    }

    cancelBtn.style.touchAction = 'manipulation';
    cancelBtn.addEventListener('pointerup', (event) => {
      if (!event.isPrimary || event.pointerType !== 'touch') return;
      const hit = cancelBtn.ownerDocument.elementFromPoint(event.clientX, event.clientY);
      if (!cancelBtn.contains(hit)) return;
      event.preventDefault();
      cancelWorkbench('user-closed');
    });
    cancelBtn.addEventListener('click', () => cancelWorkbench('user-closed'));
    applyBtn.addEventListener('click', () => {
      const snap = readSourceMissionSnapshot() || latestStorageParsed;
      if (snap && snap.completed) {
        finalizeComplete(snap.result);
      }
    });

    frame.addEventListener('load', () => {
      try {
        frame.contentWindow?.postMessage(
          {
            protocol: DOTORI_MISSION_PROTOCOL,
            missionId: KKOTBI_MISSION_ID,
            sessionId,
            event: 'start',
            type: 'start'
          },
          expectedOrigin && expectedOrigin !== 'null' ? expectedOrigin : '*'
        );
      } catch (_) {
        // cross-origin 또는 제한 환경 무시
      }
    });

    mountRoot.appendChild(backdrop);
    modalEl = backdrop;
    iframeEl = frame;
    applyBtnEl = applyBtn;

    hooks.onPauseWorld(true);
    window.addEventListener('message', handleWindowMessage);
    window.addEventListener('storage', handleStorageEvent);
    pollTimer = window.setInterval(inspectMissionStorage, pollIntervalMs);

    const startPayload = {
      protocol: DOTORI_MISSION_PROTOCOL,
      missionId: KKOTBI_MISSION_ID,
      sessionId,
      event: 'start',
      startedAt: activeSession.startedAt,
      missionUrl: frame.src
    };
    hooks.onStart(startPayload);
    return { ok: true, payload: startPayload };
  }

  /**
   * file:// 환경 또는 외부 호스트 테스트에서 계약 페이로드를 직접 주입할 때 사용한다.
   */
  function submitContractPacket(packet) {
    const ev = normalizeEventName(packet);
    if (!ev.ok) return ev;

    if (ev.event === 'start') {
      return openWorkbench();
    }
    if (ev.event === 'cancel') {
      return cancelWorkbench(packet.reason || 'contract-cancel');
    }
    if (ev.event === 'complete') {
      const checked = validateAndNormalizeResult(packet.result || packet, packet.source || 'contract');
      if (!checked.ok) return checked;
      return finalizeComplete(checked.result);
    }
    return { ok: false, reason: 'unhandled-event' };
  }

  function resetHostRecord() {
    if (activeSession) cancelWorkbench('host-reset');
    storage.clear();
    record = createDefaultHostRecord();
    hooks.onSignChange(null, null);
    return record;
  }

  function getState() {
    return {
      ...record,
      isWorkbenchOpen: Boolean(activeSession),
      activeSessionId: activeSession ? activeSession.sessionId : null,
      storageKey: storage.storageKey
    };
  }

  function destroy() {
    cleanupModal();
    activeSession = null;
  }

  return {
    protocol: DOTORI_MISSION_PROTOCOL,
    missionId: KKOTBI_MISSION_ID,
    storageKey: storage.storageKey,
    mathSpec: KKOTBI_MATH_SPEC,
    restore,
    hearRequest,
    openWorkbench,
    cancelWorkbench,
    submitContractPacket,
    resetHostRecord,
    getState,
    destroy
  };
}
