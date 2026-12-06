import { WORKBENCH_STORAGE_KEY } from './ribbon-art.mjs';

const WORKBENCH_PATH = 'kkomi-spring-ribbon.html';
const VALID_CHAPTERS = new Set(['ch1', 'ch2']);

const EVENT_TO_KIND = new Map([
  ['spring-ribbon:quest-completed', 'completed'],
  ['spring-ribbon:exit-workbench', 'exit'],
]);

const TYPE_TO_KIND = new Map([
  ['QUEST_COMPLETED', 'completed'],
  ['EXIT_WORKBENCH', 'exit'],
]);

export function readRibbonEvent(data) {
  if (!data || typeof data !== 'object') return null;

  const hasEvent = data.event !== undefined && data.event !== null;
  const hasType = data.type !== undefined && data.type !== null;
  if (!hasEvent && !hasType) return null;

  const eventKind = hasEvent ? EVENT_TO_KIND.get(data.event) : undefined;
  const typeKind = hasType ? TYPE_TO_KIND.get(data.type) : undefined;
  if ((hasEvent && !eventKind) || (hasType && !typeKind)) return null;
  if (eventKind && typeKind && eventKind !== typeKind) return null;

  const kind = eventKind || typeKind;
  const payload =
    data.payload && typeof data.payload === 'object' ? data.payload : null;

  const payloadChapter = payload?.chapter;
  const rootChapter = data.chapter;
  if (
    payloadChapter !== undefined &&
    rootChapter !== undefined &&
    payloadChapter !== rootChapter
  ) {
    return null;
  }

  const rawChapter = payloadChapter !== undefined ? payloadChapter : rootChapter;
  const chapter =
    typeof rawChapter === 'string' && VALID_CHAPTERS.has(rawChapter)
      ? rawChapter
      : null;

  if (kind === 'completed' && !chapter) return null;

  return {
    kind,
    chapter,
    payload: payload ?? (chapter ? { chapter } : {}),
    data,
  };
}

function buildWorkbenchTarget(win, chapter) {
  const hostOrigin = win?.location?.origin;
  if (!hostOrigin || hostOrigin === 'null') {
    throw new Error('createRibbonHost requires a valid same-origin page.');
  }

  const url = new URL(WORKBENCH_PATH, win.location.href);
  if (url.origin !== hostOrigin) {
    throw new Error('Workbench URL must stay on the same origin.');
  }

  url.searchParams.set('mode', 'integrated');
  url.searchParams.set('hostOrigin', hostOrigin);
  if (VALID_CHAPTERS.has(chapter)) url.searchParams.set('chapter', chapter);
  return { url, hostOrigin };
}

function isExpectedFrameUrl(frameWindow, expectedUrl, hostOrigin) {
  try {
    const href = frameWindow?.location?.href;
    if (!href) return false;

    const current = new URL(href);
    return (
      current.origin === hostOrigin &&
      current.pathname === expectedUrl.pathname &&
      current.searchParams.get('mode') === 'integrated' &&
      current.searchParams.get('hostOrigin') === hostOrigin &&
      current.searchParams.get('chapter') === expectedUrl.searchParams.get('chapter')
    );
  } catch {
    return false;
  }
}

export function createRibbonHost({ iframe, onReady, onExit } = {}) {
  if (!iframe) {
    throw new TypeError('createRibbonHost requires an iframe element.');
  }

  const win = iframe.ownerDocument?.defaultView || globalThis.window;
  const completedChapters = new Set();

  let active = false;
  let listening = false;
  let destroyed = false;
  let expectedUrl = null;
  let expectedOrigin = '';
  let parkedDraft = null;

  function readDraft() {
    try { return win.localStorage.getItem(WORKBENCH_STORAGE_KEY); } catch { return null; }
  }

  function handleMessage(event) {
    if (!active || destroyed || !expectedUrl) return;
    if (!expectedOrigin || event.origin !== expectedOrigin) return;
    if (!iframe.contentWindow || event.source !== iframe.contentWindow) return;
    if (!isExpectedFrameUrl(event.source, expectedUrl, expectedOrigin)) return;

    const parsed = readRibbonEvent(event.data);
    if (!parsed) return;

    if (parsed.kind === 'completed') {
      const selectedChapter = expectedUrl.searchParams.get('chapter');
      if (selectedChapter && parsed.chapter !== selectedChapter) return;
      if (completedChapters.has(parsed.chapter)) return;
      completedChapters.add(parsed.chapter);
      if (typeof onReady === 'function') {
        onReady({
          chapter: parsed.chapter,
          payload: parsed.payload,
          data: parsed.data,
        });
      }
      return;
    }

    if (parsed.kind === 'exit') {
      const unfinished = parsed.chapter === expectedUrl.searchParams.get('chapter') &&
        parsed.payload.tied === false && parsed.payload.completed === false;
      const draft = unfinished ? readDraft() : null;
      let savedAt;
      try { savedAt = JSON.parse(draft)?.lastUpdated; } catch {}
      close({ draftToKeep: Number.isFinite(savedAt) && savedAt === parsed.payload.savedAt ? draft : null });
      if (typeof onExit === 'function') {
        onExit({
          chapter: parsed.chapter,
          payload: parsed.payload,
          data: parsed.data,
        });
      }
    }
  }

  function open({ chapter } = {}) {
    if (destroyed) return null;

    const { url, hostOrigin } = buildWorkbenchTarget(win, chapter);
    expectedUrl = url;
    expectedOrigin = hostOrigin;
    active = true;

    if (!listening) {
      win.addEventListener('message', handleMessage);
      listening = true;
    }

    const resume = parkedDraft !== null && parkedDraft === readDraft() &&
      isExpectedFrameUrl(iframe.contentWindow, url, hostOrigin);
    parkedDraft = null;
    if (!resume) iframe.src = url.href;
    return url.href;
  }

  function close({ draftToKeep = null } = {}) {
    if (destroyed) return;

    active = false;
    expectedUrl = null;
    expectedOrigin = '';

    if (listening) {
      win.removeEventListener('message', handleMessage);
      listening = false;
    }

    parkedDraft = draftToKeep;
    if (parkedDraft === null && iframe.src && iframe.src !== 'about:blank') {
      iframe.src = 'about:blank';
    }
  }

  function destroy() {
    if (destroyed) return;
    close();
    destroyed = true;
    completedChapters.clear();
  }

  return { open, close, destroy };
}
