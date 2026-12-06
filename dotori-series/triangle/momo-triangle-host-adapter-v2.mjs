/**
 * momo-triangle-host-adapter-v2.mjs
 * Version: 2.1.0-festival (독립 게임 「모모의 삼각 깃발 배달 · 마을 축제편」)
 *
 * 변경 요약 (v2.1.0):
 * - 작업대 저장·백업 키를 축제 전용 키(dotori_momo_triangle_festival_wb_v1 / _backup)로 완전 분리했다.
 * - 이전 독도 작업대 키를 전혀 참조하지 않으므로, 같은 주소의 기존 완료 기록이 자동 반영되지 않고
 *   축제편에서 새로 시작해도 기존 작업대 기록이 보존된다.
 * - { type, payload }와 { event, stage, subStep, ... } 두 메시지 형식을 정규화하고
 *   같은 origin 및 같은 iframe.contentWindow 검증을 유지한다.
 */

export const MODULE_VERSION = '2.1.0-festival';
export const MOMO_WORKBENCH_STORAGE_KEY = 'dotori_momo_triangle_festival_wb_v1';
export const MOMO_WORKBENCH_BACKUP_KEY = 'dotori_momo_triangle_festival_wb_v1_backup';
export const MOMO_HOST_STORAGE_KEY = 'dotori_momo_triangle_festival_v1';
export const MOMO_HOST_BACKUP_KEY = 'dotori_momo_triangle_festival_v1_backup';

export const MOMO_EVENTS = Object.freeze({
  QUEST_ACCEPTED: 'dokdo-post:quest-accepted',
  WORKBENCH_PROGRESS: 'dokdo-post:workbench-progress',
  QUEST_COMPLETED: 'dokdo-post:quest-completed',
  EXIT_WORKBENCH: 'dokdo-post:exit-workbench',
});

const EVENT_ALIAS_MAP = Object.freeze({
  'dokdo-post:quest-accepted': MOMO_EVENTS.QUEST_ACCEPTED,
  'quest-accepted': MOMO_EVENTS.QUEST_ACCEPTED,
  'accepted': MOMO_EVENTS.QUEST_ACCEPTED,

  'dokdo-post:workbench-progress': MOMO_EVENTS.WORKBENCH_PROGRESS,
  'workbench-progress': MOMO_EVENTS.WORKBENCH_PROGRESS,
  'progress': MOMO_EVENTS.WORKBENCH_PROGRESS,

  'dokdo-post:quest-completed': MOMO_EVENTS.QUEST_COMPLETED,
  'quest-completed': MOMO_EVENTS.QUEST_COMPLETED,
  'completed': MOMO_EVENTS.QUEST_COMPLETED,
  'packed': MOMO_EVENTS.QUEST_COMPLETED,
  'ready-to-deliver': MOMO_EVENTS.QUEST_COMPLETED,

  'dokdo-post:exit-workbench': MOMO_EVENTS.EXIT_WORKBENCH,
  'exit-workbench': MOMO_EVENTS.EXIT_WORKBENCH,
  'exit': MOMO_EVENTS.EXIT_WORKBENCH,
});

const KNOWN_EVENT_SET = new Set(Object.values(MOMO_EVENTS));

export const DEFAULT_FLAG_DESIGN = Object.freeze({
  points: [
    { x: 1, y: 4 },
    { x: 5, y: 4 },
    { x: 3, y: 1 },
  ],
  gridCols: 7,
  gridRows: 6,
  orientation: 'up',
  rotationDeg: 0,
  flippedX: false,
  flippedY: false,
  fill: '#7ec496',
  stroke: '#2c5e44',
  label: '모모의 새 삼각 깃발',
});

function createDefaultHostState() {
  return {
    version: 2,
    gameId: 'momo-triangle-festival',
    questId: 'momo-triangle',
    residentId: 'momo',
    deliveryTarget: 'festival-yard',
    workbenchStatus: 'idle',
    workbenchStage: null,
    workbenchStep: 0,
    workbenchSubStep: 0,
    parcelMeta: {
      ribbon: null,
      stamp: null,
      flagDesign: null,
    },
    deliveryStatus: 'locked',
    deliveredAt: null,
    deliveryCount: 0,
    updatedAt: null,
  };
}

function safeReadStorage(storage, key) {
  if (!storage) return { ok: false, data: null, corrupted: false };
  try {
    const raw = storage.getItem(key);
    if (!raw) return { ok: true, data: null, corrupted: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, data: null, corrupted: true };
    }
    return { ok: true, data: parsed, corrupted: false };
  } catch {
    return { ok: false, data: null, corrupted: true };
  }
}

function safeWriteStorage(storage, key, value) {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function normalizeFlagPoints(rawPoints) {
  if (!Array.isArray(rawPoints) || rawPoints.length < 3) return null;
  const pts = [];
  for (const p of rawPoints) {
    if (Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]))) {
      pts.push({ x: Number(p[0]), y: Number(p[1]) });
    } else if (p && typeof p === 'object') {
      const x = p.x ?? p.col ?? p.c;
      const y = p.y ?? p.row ?? p.r;
      if (Number.isFinite(Number(x)) && Number.isFinite(Number(y))) {
        pts.push({ x: Number(x), y: Number(y) });
      }
    }
  }
  return pts.length >= 3 ? pts.slice(0, 6) : null;
}

export function inferTriangleOrientation(points) {
  if (!Array.isArray(points) || points.length < 3) return 'up';
  const cx = points.reduce((acc, p) => acc + p.x, 0) / points.length;
  const cy = points.reduce((acc, p) => acc + p.y, 0) / points.length;
  let apex = points[0];
  let bestDist = -1;
  for (const p of points) {
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d > bestDist) {
      bestDist = d;
      apex = p;
    }
  }
  const dx = apex.x - cx;
  const dy = apex.y - cy;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy <= 0 ? 'up' : 'down';
}

export function extractFlagDesign(source) {
  if (!source || typeof source !== 'object') return null;

  const candidate =
    source.flagDesign ||
    source.parcelMeta?.flagDesign ||
    source.flag ||
    source.customFlag ||
    source;

  const rawPoints =
    candidate.points ||
    candidate.vertices ||
    candidate.flagPoints ||
    source.flagPoints ||
    source.points ||
    source.vertices ||
    (Array.isArray(source.flags) && source.flags.length ? source.flags[source.flags.length - 1]?.points : null) ||
    (Array.isArray(source.completedFlags) && source.completedFlags.length
      ? source.completedFlags[source.completedFlags.length - 1]?.points
      : null);

  const points = normalizeFlagPoints(rawPoints);
  const fill =
    candidate.fill ||
    candidate.flagColor ||
    candidate.color ||
    source.flagColor ||
    source.color ||
    null;
  const stroke = candidate.stroke || source.stroke || null;
  const label = candidate.label || candidate.flagName || source.flagName || null;
  const orientation =
    typeof candidate.orientation === 'string' && candidate.orientation.trim()
      ? candidate.orientation.trim()
      : typeof candidate.direction === 'string' && candidate.direction.trim()
        ? candidate.direction.trim()
        : points
          ? inferTriangleOrientation(points)
          : null;

  const rotationDeg = Number.isFinite(Number(candidate.rotationDeg ?? candidate.rotation ?? source.rotationDeg))
    ? Number(candidate.rotationDeg ?? candidate.rotation ?? source.rotationDeg)
    : 0;
  const flippedX = Boolean(candidate.flippedX ?? source.flippedX ?? false);
  const flippedY = Boolean(candidate.flippedY ?? source.flippedY ?? false);

  if (!points && !fill && !label) return null;

  const finalPoints = points || DEFAULT_FLAG_DESIGN.points.map((p) => ({ ...p }));
  const maxX = Math.max(...finalPoints.map((p) => p.x), 4);
  const maxY = Math.max(...finalPoints.map((p) => p.y), 4);

  return {
    points: finalPoints,
    gridCols: Number.isFinite(Number(candidate.gridCols)) ? Number(candidate.gridCols) : Math.max(7, Math.ceil(maxX + 1)),
    gridRows: Number.isFinite(Number(candidate.gridRows)) ? Number(candidate.gridRows) : Math.max(6, Math.ceil(maxY + 1)),
    orientation: orientation || inferTriangleOrientation(finalPoints),
    rotationDeg,
    flippedX,
    flippedY,
    fill: typeof fill === 'string' && fill.trim() ? fill.trim() : DEFAULT_FLAG_DESIGN.fill,
    stroke: typeof stroke === 'string' && stroke.trim() ? stroke.trim() : DEFAULT_FLAG_DESIGN.stroke,
    label: typeof label === 'string' && label.trim() ? label.trim() : DEFAULT_FLAG_DESIGN.label,
  };
}

export function normalizeIncomingMessage(rawData) {
  if (!rawData || typeof rawData !== 'object') return null;

  const rawName =
    typeof rawData.type === 'string'
      ? rawData.type.trim()
      : typeof rawData.event === 'string'
        ? rawData.event.trim()
        : '';

  if (!rawName) return null;
  let eventName = EVENT_ALIAS_MAP[rawName] || (KNOWN_EVENT_SET.has(rawName) ? rawName : null);
  if (!eventName) return null;

  const nestedPayload =
    rawData.payload && typeof rawData.payload === 'object'
      ? rawData.payload
      : rawData.detail && typeof rawData.detail === 'object'
        ? rawData.detail
        : {};

  const payload = {
    ...rawData,
    ...nestedPayload,
  };
  delete payload.payload;
  delete payload.detail;

  const stageStr = typeof payload.stage === 'string' ? payload.stage.toLowerCase() : '';
  const statusStr = typeof payload.status === 'string' ? payload.status.toLowerCase() : '';
  const isCompletedStage =
    stageStr === 'complete' ||
    stageStr === 'completed' ||
    stageStr === 'done' ||
    stageStr === 'packed' ||
    stageStr === 'ready_to_deliver' ||
    stageStr === 'delivery_ready' ||
    statusStr === 'packed' ||
    statusStr === 'completed' ||
    payload.completed === true ||
    payload.packed === true ||
    payload.delivered === true;

  if (eventName === MOMO_EVENTS.WORKBENCH_PROGRESS && isCompletedStage) {
    eventName = MOMO_EVENTS.QUEST_COMPLETED;
  }

  return { eventName, payload };
}

function normalizeState(raw) {
  const base = createDefaultHostState();
  if (!raw || typeof raw !== 'object') return base;

  const validWb = new Set(['idle', 'accepted', 'in_progress', 'packed']);
  const validDel = new Set(['locked', 'ready_to_deliver', 'delivered']);

  const workbenchStatus = validWb.has(raw.workbenchStatus) ? raw.workbenchStatus : base.workbenchStatus;
  let deliveryStatus = validDel.has(raw.deliveryStatus) ? raw.deliveryStatus : base.deliveryStatus;

  if (workbenchStatus !== 'packed' && deliveryStatus !== 'locked') {
    deliveryStatus = 'locked';
  }

  return {
    ...base,
    workbenchStatus,
    workbenchStage: typeof raw.workbenchStage === 'string' ? raw.workbenchStage : null,
    workbenchStep: Number.isFinite(raw.workbenchStep) ? raw.workbenchStep : 0,
    workbenchSubStep: Number.isFinite(raw.workbenchSubStep) ? raw.workbenchSubStep : 0,
    parcelMeta: {
      ribbon: typeof raw.parcelMeta?.ribbon === 'string' ? raw.parcelMeta.ribbon : null,
      stamp: typeof raw.parcelMeta?.stamp === 'string' ? raw.parcelMeta.stamp : null,
      flagDesign: extractFlagDesign(raw.parcelMeta?.flagDesign) || null,
    },
    deliveryStatus,
    deliveredAt: typeof raw.deliveredAt === 'string' ? raw.deliveredAt : null,
    deliveryCount: Number.isFinite(raw.deliveryCount) ? raw.deliveryCount : (deliveryStatus === 'delivered' ? 1 : 0),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

function isFestivalWorkbenchPayload(payload) {
  if (!payload || typeof payload !== 'object') return true;
  if (payload.storageKey && payload.storageKey !== MOMO_WORKBENCH_STORAGE_KEY) return false;
  if (payload.resident && payload.resident !== 'momo') return false;
  if (
    payload.questId &&
    !String(payload.questId).includes('momo') &&
    !String(payload.questId).includes('triangle')
  ) {
    return false;
  }
  return true;
}

export function createMomoTriangleHostAdapter(options = {}) {
  const win = options.targetWindow ?? (typeof window !== 'undefined' ? window : null);
  const storage = options.storage ?? (win ? win.localStorage : null);
  const storageKey = options.storageKey || MOMO_HOST_STORAGE_KEY;
  const backupKey = `${storageKey}_backup`;
  const expectedOrigin = options.expectedOrigin ?? (win?.location?.origin || null);
  let iframeEl = options.iframe || null;

  const loaded = safeReadStorage(storage, storageKey);
  let storageCorrupted = loaded.corrupted;
  let state = normalizeState(loaded.data);

  function persist() {
    if (storageCorrupted) return false;
    state.updatedAt = new Date().toISOString();
    return safeWriteStorage(storage, storageKey, state);
  }

  function snapshot() {
    const srcDesign = state.parcelMeta.flagDesign || DEFAULT_FLAG_DESIGN;
    const flagDesign = {
      ...srcDesign,
      points: srcDesign.points.map((p) => ({ ...p })),
    };
    return {
      ...state,
      parcelMeta: {
        ribbon: state.parcelMeta.ribbon,
        stamp: state.parcelMeta.stamp,
        flagDesign,
      },
      hasCustomFlag: Boolean(state.parcelMeta.flagDesign),
      storageCorrupted,
      isPacked: state.workbenchStatus === 'packed',
      canDeliverInVillage: state.workbenchStatus === 'packed' && state.deliveryStatus === 'ready_to_deliver',
      isDeliveredInVillage: state.deliveryStatus === 'delivered',
    };
  }

  function updateParcelMeta(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (typeof payload.ribbon === 'string' && payload.ribbon) state.parcelMeta.ribbon = payload.ribbon;
    if (typeof payload.stamp === 'string' && payload.stamp) state.parcelMeta.stamp = payload.stamp;
    const design = extractFlagDesign(payload);
    if (design) {
      state.parcelMeta.flagDesign = design;
    }
  }

  function handleEvent(rawEventName, rawPayload = {}) {
    const normalized = normalizeIncomingMessage({
      type: rawEventName,
      payload: rawPayload,
      ...(rawPayload && typeof rawPayload === 'object' ? rawPayload : {}),
    });
    if (!normalized) return false;

    const { eventName, payload } = normalized;
    if (!isFestivalWorkbenchPayload(payload)) return false;

    updateParcelMeta(payload);

    if (typeof payload.stage === 'string') {
      state.workbenchStage = payload.stage;
    }
    if (Number.isFinite(Number(payload.step))) {
      state.workbenchStep = Number(payload.step);
    }
    if (Number.isFinite(Number(payload.subStep))) {
      state.workbenchSubStep = Number(payload.subStep);
    }

    if (eventName === MOMO_EVENTS.QUEST_ACCEPTED) {
      if (state.workbenchStatus === 'idle') {
        state.workbenchStatus = 'accepted';
        persist();
      }
      options.onAccepted?.(snapshot(), payload);
      return true;
    }

    if (eventName === MOMO_EVENTS.WORKBENCH_PROGRESS) {
      if (state.workbenchStatus !== 'packed') {
        state.workbenchStatus = 'in_progress';
      }
      persist();
      options.onWorkbenchProgress?.(snapshot(), payload);
      return true;
    }

    if (eventName === MOMO_EVENTS.QUEST_COMPLETED) {
      state.workbenchStatus = 'packed';
      if (state.deliveryStatus === 'locked') {
        state.deliveryStatus = 'ready_to_deliver';
      }
      persist();
      options.onReadyToDeliver?.(snapshot(), payload);
      return true;
    }

    if (eventName === MOMO_EVENTS.EXIT_WORKBENCH) {
      options.onExitWorkbench?.(snapshot(), payload);
      return true;
    }

    return false;
  }

  const customHandlers = new Map();
  if (win && typeof win.addEventListener === 'function') {
    for (const eventName of KNOWN_EVENT_SET) {
      const fn = (ev) => handleEvent(eventName, ev?.detail || {});
      customHandlers.set(eventName, fn);
      win.addEventListener(eventName, fn);
    }
  }

  function onMessage(ev) {
    if (!ev || !ev.data || typeof ev.data !== 'object') return;
    if (!expectedOrigin || expectedOrigin === 'null' || ev.origin !== expectedOrigin) {
      return;
    }
    if (iframeEl && ev.source !== iframeEl.contentWindow) {
      return;
    }
    const normalized = normalizeIncomingMessage(ev.data);
    if (!normalized) return;
    handleEvent(normalized.eventName, normalized.payload);
  }

  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('message', onMessage);
  }

  function confirmVillageDelivery(meta = {}) {
    if (state.deliveryStatus === 'delivered') {
      return { ok: false, reason: 'already_delivered', state: snapshot() };
    }
    if (state.workbenchStatus !== 'packed' || state.deliveryStatus !== 'ready_to_deliver') {
      return { ok: false, reason: 'workbench_not_packed', state: snapshot() };
    }
    state.deliveryStatus = 'delivered';
    state.deliveredAt = new Date().toISOString();
    state.deliveryCount = 1;
    persist();
    const snap = snapshot();
    options.onDelivered?.(snap, meta);
    return { ok: true, reason: 'delivered', state: snap };
  }

  function getNextVillageObjective() {
    if (state.deliveryStatus === 'delivered') {
      return { target: 'done', label: '내가 만든 삼각 깃발이 축제 마당 줄에 달렸어요' };
    }
    if (state.workbenchStatus === 'packed' && state.deliveryStatus === 'ready_to_deliver') {
      return { target: 'festival-yard', label: '마을 선착장 축제 마당으로 걸어가 사슴에게 전해요' };
    }
    if (state.workbenchStatus === 'accepted' || state.workbenchStatus === 'in_progress') {
      return { target: 'post-office', label: '강가 우체국 작업대에서 새 삼각 깃발을 만들어요' };
    }
    return { target: 'momo', label: '초록 조끼 모모에게 걸어가 부탁을 들어요' };
  }

  function setIframe(nextIframe) {
    iframeEl = nextIframe || null;
  }

  function resetHostState() {
    if (!storageCorrupted) {
      safeWriteStorage(storage, backupKey, state);
    }
    storageCorrupted = false;
    state = createDefaultHostState();
    persist();
    return snapshot();
  }

  function restoreHostBackup() {
    const backup = safeReadStorage(storage, backupKey);
    if (!backup.ok || !backup.data) return false;
    storageCorrupted = false;
    state = normalizeState(backup.data);
    persist();
    return true;
  }

  function destroy() {
    if (!win || typeof win.removeEventListener !== 'function') return;
    for (const [eventName, fn] of customHandlers.entries()) {
      win.removeEventListener(eventName, fn);
    }
    customHandlers.clear();
    win.removeEventListener('message', onMessage);
  }

  return {
    version: MODULE_VERSION,
    storageKey,
    backupKey,
    workbenchStorageKey: MOMO_WORKBENCH_STORAGE_KEY,
    workbenchBackupKey: MOMO_WORKBENCH_BACKUP_KEY,
    getState: snapshot,
    getNextVillageObjective,
    confirmVillageDelivery,
    setIframe,
    resetHostState,
    restoreHostBackup,
    destroy,
  };
}
