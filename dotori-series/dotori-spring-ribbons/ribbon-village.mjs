import { BOUQUETS, WORKBENCH_STORAGE_KEY } from './ribbon-art.mjs';

export const STORAGE_KEY = 'dotori:spring-ribbon:village:v1';

const STOPS = { village: ['r5', 'P', 'H'], dokdo: ['A', 'B'] };
const toCh = (v) => (v === 1 || v === '1' || v === 'ch1' ? 1 : v === 2 || v === '2' || v === 'ch2' ? 2 : null);
const makeBase = () => ({ island: 'village', step: 'r5', chapter: null, ready: { 1: false, 2: false }, delivered: { 1: false, 2: false }, bouquet: { 1: null, 2: null } });
const validBouquet = (id) => typeof id === 'string' && Object.hasOwn(BOUQUETS, id) ? id : null;

function sanitize(raw) {
  const s = makeBase();
  if (!raw || typeof raw !== 'object') return s;
  s.island = raw.island === 'dokdo' ? 'dokdo' : 'village';
  s.chapter = toCh(raw.chapter);
  s.ready = { 1: Boolean(raw.ready?.[1]), 2: Boolean(raw.ready?.[2]) };
  s.delivered = { 1: Boolean(raw.delivered?.[1]), 2: Boolean(raw.delivered?.[2]) };
  s.bouquet = { 1: validBouquet(raw.bouquet?.[1]), 2: validBouquet(raw.bouquet?.[2]) };
  s.step = STOPS[s.island].includes(raw.step) ? raw.step : s.island === 'dokdo' ? 'A' : 'r5';
  if (s.island === 'village' && s.step === 'H' && (!s.chapter || !s.ready[s.chapter])) s.step = s.chapter ? 'P' : 'r5';
  if (s.island === 'village' && s.step === 'P' && !s.chapter) s.step = 'r5';
  if (s.island === 'dokdo' && s.step === 'B' && !s.chapter) s.step = 'A';
  return s;
}

export function createRibbonJourney({ scene, ribbonHost, onChange, storage } = {}) {
  let storageError = null;
  let store = storage;
  if (store === undefined) {
    try { store = globalThis.localStorage ?? null; }
    catch (e) { store = null; storageError = `저장소 접근 실패: ${e?.message || 'storage'}`; }
  }
  let state = makeBase();
  if (store?.getItem) {
    try { const raw = store.getItem(STORAGE_KEY); if (raw) state = sanitize(JSON.parse(raw)); }
    catch (e) { storageError = `저장 불러오기 실패: ${e?.message || 'storage'}`; }
    try {
      const older = JSON.parse(store.getItem(WORKBENCH_STORAGE_KEY))?.chapters;
      for (const ch of [1, 2]) {
        if (!state.bouquet[ch] && (state.ready[ch] || state.delivered[ch])) {
          state.bouquet[ch] = validBouquet(older?.['ch' + ch]?.selectedBouquet);
        }
      }
      // The workbench saves synchronously before notifying the village via postMessage.
      // On a tab close between those events, resume from the completed bouquet.
      const chapter = state.chapter;
      const draft = older?.['ch' + chapter];
      const bouquet = validBouquet(draft?.selectedBouquet);
      if (state.island === 'village' && state.step === 'P' && chapter &&
          !state.delivered[chapter] && draft?.tied === true && draft.completed === true && bouquet) {
        state.bouquet[chapter] = bouquet;
        state.ready[chapter] = true;
        state.step = 'H';
      }
    } catch {}
  }

  let hostOpen = false;
  let closing = false;
  const near = (stop) => Boolean(scene?.near?.(stop));
  const isOpen = () => !closing && Boolean(ribbonHost?.isOpen ? ribbonHost.isOpen() : hostOpen);

  function save() {
    if (!store?.setItem) { storageError = '저장 실패: 저장소를 사용할 수 없습니다.'; return false; }
    try { store.setItem(STORAGE_KEY, JSON.stringify({ v: 1, ...state })); storageError = null; return true; }
    catch (e) { storageError = `저장 실패: ${e?.message || 'storage'}`; return false; }
  }

  function getState() {
    const open = isOpen();
    const nearStop = STOPS[state.island].find(near) ?? null;
    const harborReady = !open && state.island === 'village' && state.step === 'H' && Boolean(state.chapter && state.ready[state.chapter]);
    const canAct = !open && near(state.step) && (state.step !== 'H' || harborReady);
    return {
      island: state.island, step: state.step, chapter: state.chapter,
      ready: { ...state.ready }, delivered: { ...state.delivered },
      bouquet: { ...state.bouquet },
      allDelivered: state.delivered[1] && state.delivered[2],
      open, nearStop, harborReady, canAct, storageError,
    };
  }

  const emit = () => { const snap = getState(); onChange?.(snap); return snap; };
  const wait = (r) => { r?.then?.(() => emit(), () => emit()); };

  function onReady(payload) {
    const ch = toCh(payload?.chapter ?? payload);
    if (ch !== state.chapter || state.step !== 'P' || !isOpen()) return;
    state.ready[ch] = true;
    state.bouquet[ch] = validBouquet(payload?.payload?.bouquet);
    state.step = 'H';
    save();
    emit();
  }

  function onClose() {
    hostOpen = false;
    closing = true;
    try { emit(); } finally { closing = false; }
  }

  function travel(stop) {
    if (isOpen()) return getState();
    const target = stop ?? state.step;
    if (!STOPS[state.island].includes(target)) return getState();
    wait(scene?.travel?.(target));
    return emit();
  }

  function act(arg) {
    if (isOpen()) return getState();
    const picked = toCh(arg?.chapter ?? arg);
    if (state.island === 'village' && state.step === 'r5' && near('r5')) {
      const ch = picked ?? (state.delivered[1] && !state.delivered[2] ? 2 : 1);
      if (state.delivered[ch]) return getState();
      state.chapter = ch;
      state.step = state.ready[ch] ? 'H' : 'P';
      save(); return emit();
    }
    if (state.island === 'village' && state.step === 'P' && near('P') && state.chapter && ribbonHost?.open) {
      closing = false; hostOpen = true;
      try { ribbonHost.open({ chapter: state.chapter, onReady, onClose }); }
      catch (e) { hostOpen = false; emit(); throw e; }
      return emit();
    }
    if (state.island === 'village' && state.step === 'H' && near('H') && state.chapter && state.ready[state.chapter]) {
      state.island = 'dokdo'; state.step = 'B';
      wait(scene?.setIsland?.('mist', 'A'));
      save(); return emit();
    }
    if (state.island === 'dokdo' && state.step === 'B' && near('B') && state.chapter && state.ready[state.chapter]) {
      state.delivered[state.chapter] = true; state.ready[state.chapter] = false; state.step = 'A';
      save(); return emit();
    }
    if (state.island === 'dokdo' && state.step === 'A' && near('A')) {
      state.island = 'village'; state.chapter = null; state.step = 'r5';
      wait(scene?.setIsland?.('main', 'H'));
      save(); return emit();
    }
    return emit();
  }

  if (state.island === 'dokdo') wait(scene?.setIsland?.('mist', state.step === 'A' ? 'B' : 'A'));
  emit();
  return { getState, travel, act, sync: emit };
}
