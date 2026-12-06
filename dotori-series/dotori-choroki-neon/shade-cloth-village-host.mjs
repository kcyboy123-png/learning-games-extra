// Read-only host adapter for shade-cloth.html (local delivery only; no public deployment)
export const SOURCE_STORAGE_KEY = 'chorok_sunset_alley_ep1_shade_cloth_v1';
export const DEFAULT_HOST_STORAGE_KEY = 'chorok_village_ep1_shade_cloth_host_v1';
export const REQUIRED_OVERLAP_KEYS = Object.freeze(['0,0', '1,0', '0,1', '1,1', '0,2', '1,2']);

function safeParse(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

export function extractOverlapKeys(state) {
  const raw = state.selectedCells ?? state.overlapKeys ?? state.overlappedKeys ?? state.overlap ?? state.overlapped;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') return Object.keys(raw).filter((k) => Boolean(raw[k]));
  return null;
}

export function isValidShadeClothCompletion(state) {
  if (!state || typeof state !== 'object') return false;
  if (state.completed !== true || state.step !== 'complete') return false;
  if (state.horizCols !== 2 || state.vertRows !== 3) return false;
  if (state.num12 !== 6 || state.den12 !== 12 || state.numSimple !== 1 || state.denSimple !== 2) return false;
  const keys = extractOverlapKeys(state);
  if (!Array.isArray(keys) || keys.length !== REQUIRED_OVERLAP_KEYS.length) return false;
  const unique = new Set(keys.map(String));
  return unique.size === REQUIRED_OVERLAP_KEYS.length && REQUIRED_OVERLAP_KEYS.every((k) => unique.has(k));
}

export function readSourceState(storage = window.localStorage) {
  try { return safeParse(storage.getItem(SOURCE_STORAGE_KEY)); } catch { return null; }
}

export function createShadeClothVillageHost({
  container,
  iframeSrc = './shade-cloth.html',
  hostStorageKey = DEFAULT_HOST_STORAGE_KEY,
  pollMs = 400,
  onStart, onCancel, onComplete, onRestore,
} = {}) {
  if (hostStorageKey === SOURCE_STORAGE_KEY) {
    throw new Error('hostStorageKey must not equal SOURCE_STORAGE_KEY.');
  }

  let iframe = null, timer = null, loading = null, active = false;

  const readHostRecord = () => {
    try {
      const rec = safeParse(window.localStorage.getItem(hostStorageKey));
      return rec?.completed === true && isValidShadeClothCompletion(rec.source) ? rec : null;
    } catch { return null; }
  };

  const writeHostRecord = (source) => {
    const rec = { completed: true, completedAt: new Date().toISOString(), source };
    try { window.localStorage.setItem(hostStorageKey, JSON.stringify(rec)); } catch {}
    return rec;
  };

  const cleanup = () => {
    active = false;
    if (timer !== null) { window.clearInterval(timer); timer = null; }
    window.removeEventListener('storage', onStorageEvent);
    window.removeEventListener('message', onFirstFrame);
    if (loading) { loading.remove(); loading = null; }
    if (iframe) { iframe.remove(); iframe = null; }
  };

  const checkCompletion = () => {
    if (!active) return false;
    const src = readSourceState(iframe?.contentWindow?.localStorage ?? window.localStorage);
    if (!isValidShadeClothCompletion(src)) return false;
    cleanup();
    const rec = writeHostRecord(src);
    onComplete?.(rec);
    return true;
  };

  const onStorageEvent = (e) => { if (e.key === SOURCE_STORAGE_KEY) checkCompletion(); };
  const onFirstFrame = (event) => {
    if (!active || event.origin !== window.location.origin ||
        event.source !== iframe?.contentWindow || event.data !== 'shade-cloth:first-frame') return;
    iframe.style.visibility = '';
    loading.remove();
    loading = null;
    window.removeEventListener('message', onFirstFrame);
  };

  return {
    restore() {
      const rec = readHostRecord();
      if (rec) onRestore?.(rec);
      return rec;
    },
    start() {
      if (!container) throw new Error('container element is required.');
      const resolved = new URL(iframeSrc, window.location.href);
      if (resolved.origin !== window.location.origin) {
        throw new Error('Same-origin iframeSrc is required.');
      }
      cleanup();
      loading = document.createElement('div');
      loading.setAttribute('role', 'status');
      const draft = readSourceState(window.localStorage);
      loading.textContent = draft && draft.step !== 'intro' && !draft.completed
        ? '하던 햇빛천 작업을 불러오고 있어요.'
        : '햇빛천 작업대를 준비하고 있어요.';
      loading.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;background:#fbf5e6;color:#523a30;font-weight:700;text-align:center';
      iframe = document.createElement('iframe');
      iframe.src = resolved.href;
      iframe.title = 'Shade Cloth Activity';
      iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;visibility:hidden;';
      active = true;
      window.addEventListener('message', onFirstFrame);
      window.addEventListener('storage', onStorageEvent);
      container.append(iframe, loading);
      timer = window.setInterval(checkCompletion, pollMs);
      onStart?.({ iframe, src: resolved.href });
      checkCompletion();
      return iframe;
    },
    cancel() {
      if (!active) return false;
      cleanup();
      onCancel?.();
      return true;
    },
    isActive: () => active,
    getHostRecord: readHostRecord,
    readSourceState: () => readSourceState(window.localStorage),
  };
}
