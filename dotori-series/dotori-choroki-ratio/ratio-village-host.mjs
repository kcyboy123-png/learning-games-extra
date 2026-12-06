// 포리의 노을빛 물감 가게 · 동일 출처(Same-Origin) 작업대 브리지 호스트 어댑터
// ratio-workbench.html 및 외부 공유 소스는 수정하지 않고 postMessage 규약으로만 연결한다.

export const WORKBENCH_STORAGE_KEY = 'dotori_choroki_ratio_pori_v1';
export const DEFAULT_HOST_STORAGE_KEY = 'dotori_choroki_ratio_village_host_v1';
export const BRIDGE_CHANNEL = 'dotori-choroki-ratio:v1';
export const BRIDGE_SOURCE = 'dotori-choroki-ratio';
export const HOST_SOURCE = 'dotori-choroki-host';
export const ALLOWED_BRIDGE_TYPES = Object.freeze(['complete', 'go-back', 'state-sync']);

function safeParse(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function getTrustedSameOrigin(win = window) {
  const origin = win?.location?.origin;
  if (!origin || origin === 'null') return null;
  return origin;
}

export function isWorkbenchDraftCompleted(storage = window.localStorage) {
  try {
    const parsed = safeParse(storage?.getItem(WORKBENCH_STORAGE_KEY));
    return parsed?.completed === true;
  } catch {
    return false;
  }
}

/**
 * 작업대에서 전달된 간판 완료 데이터가 6-1 비와 비율 수학 조건을 모두 만족하는지 검증한다.
 * - 큰 통 물감 비: 자주 >= 4, 금빛 >= 6 이고 자주:금빛 = 2:3 동치비 (예: 4:6, 6:9)
 * - 기준 비율: 금빛 대비 2/3, 전체 중 2/5 = 0.4 = 40%
 * - 실제 칠한 10칸 배열: 길이 10, 자주 4칸 + 금빛 6칸
 */
export function isValidRatioSignboard(sb) {
  if (!sb || typeof sb !== 'object') return false;
  if (sb.confirmed !== true) return false;

  const purpleCups = Number(sb.purpleCups);
  const goldCups = Number(sb.goldCups);
  if (!Number.isInteger(purpleCups) || !Number.isInteger(goldCups)) return false;
  if (purpleCups < 4 || goldCups < 6) return false;
  if (purpleCups * 3 !== goldCups * 2) return false;
  if (sb.ratio !== `${purpleCups}:${goldCups}`) return false;

  if (sb.baseRatio !== '2:3') return false;
  if (sb.goldBaseFraction !== '2/3' || sb.totalFraction !== '2/5') return false;
  if (sb.decimal !== '0.4' || sb.percent !== '40%') return false;

  if (!Array.isArray(sb.cells) || sb.cells.length !== 10) return false;
  let purpleCells = 0;
  let goldCells = 0;
  for (const cell of sb.cells) {
    if (cell === 'purple') purpleCells += 1;
    else if (cell === 'gold') goldCells += 1;
    else return false;
  }
  return purpleCells === 4 && goldCells === 6;
}

export function normalizeRatioSignboard(sb) {
  if (!isValidRatioSignboard(sb)) return null;
  const purpleCups = Number(sb.purpleCups);
  const goldCups = Number(sb.goldCups);
  return {
    confirmed: true,
    ratio: `${purpleCups}:${goldCups}`,
    purpleCups,
    goldCups,
    bundleCount: Math.min(Math.floor(purpleCups / 2), Math.floor(goldCups / 3)),
    baseRatio: '2:3',
    goldBaseFraction: '2/3',
    totalFraction: '2/5',
    decimal: '0.4',
    percent: '40%',
    purpleCells: 4,
    goldCells: 6,
    cells: sb.cells.slice(0, 10)
  };
}

/**
 * 부모 호스트가 같은 출처의 현재 작업대 iframe에서 온 신호만 통과시킨다.
 */
export function isTrustedWorkbenchMessage(event, expectedFrameWindow, expectedOrigin = getTrustedSameOrigin()) {
  if (!expectedOrigin || expectedOrigin === 'null') return false;
  if (!event || event.origin !== expectedOrigin) return false;
  if (!expectedFrameWindow || event.source !== expectedFrameWindow) return false;

  const data = event.data;
  if (!data || typeof data !== 'object') return false;
  if (data.channel !== BRIDGE_CHANNEL || data.source !== BRIDGE_SOURCE) return false;
  if (data.storageKey !== WORKBENCH_STORAGE_KEY) return false;
  if (!ALLOWED_BRIDGE_TYPES.includes(data.type)) return false;

  if (data.type === 'complete') {
    return data.completed === true && isValidRatioSignboard(data.signboard);
  }
  return true;
}

export function createRatioVillageHost({
  container,
  iframeSrc = './ratio-workbench.html',
  hostStorageKey = DEFAULT_HOST_STORAGE_KEY,
  onComplete,
  onGoBack,
  onStateSync,
  onCancel
} = {}) {
  if (!hostStorageKey || hostStorageKey === WORKBENCH_STORAGE_KEY) {
    throw new Error('호스트 저장 키는 작업대 저장 키와 분리되어야 합니다.');
  }

  let iframe = null;
  let active = false;

  function readHostRecord() {
    const rec = safeParse(window.localStorage?.getItem(hostStorageKey));
    if (!rec || rec.completed !== true) return null;
    const signboard = normalizeRatioSignboard(rec.signboard);
    return signboard ? { completed: true, completedAt: rec.completedAt || null, signboard } : null;
  }

  function writeHostRecord(signboard) {
    const normalized = normalizeRatioSignboard(signboard);
    if (!normalized) return null;
    const rec = {
      completed: true,
      completedAt: new Date().toISOString(),
      signboard: normalized
    };
    try {
      window.localStorage?.setItem(hostStorageKey, JSON.stringify(rec));
    } catch {
      // 저장 제한 환경에서도 현재 세션 진행은 유지
    }
    return rec;
  }

  function clearHostRecord() {
    try {
      window.localStorage?.removeItem(hostStorageKey);
    } catch {
      // ignore
    }
  }

  function cleanup() {
    active = false;
    window.removeEventListener('message', handleMessage);
    if (iframe) {
      iframe.remove();
      iframe = null;
    }
  }

  function requestIframeStateSync() {
    const sameOrigin = getTrustedSameOrigin();
    if (!active || !iframe?.contentWindow || !sameOrigin) return;
    try {
      iframe.contentWindow.postMessage(
        { source: HOST_SOURCE, type: 'choroki-ratio:request-state' },
        sameOrigin
      );
    } catch {
      // iframe 초기화 전이면 무시
    }
  }

  function handleMessage(event) {
    if (!active || !iframe) return;
    if (!isTrustedWorkbenchMessage(event, iframe.contentWindow)) return;

    const data = event.data;
    if (data.type === 'complete') {
      const rec = writeHostRecord(data.signboard);
      if (rec) onComplete?.(rec);
      return;
    }

    if (data.type === 'state-sync') {
      const signboard = data.completed === true ? normalizeRatioSignboard(data.signboard) : null;
      if (signboard) {
        writeHostRecord(signboard);
      } else {
        clearHostRecord();
      }
      onStateSync?.({ completed: Boolean(signboard), signboard });
      return;
    }

    if (data.type === 'go-back') {
      const signboard = data.completed === true ? normalizeRatioSignboard(data.signboard) : null;
      cleanup();
      if (signboard) {
        const rec = writeHostRecord(signboard);
        onGoBack?.({ completed: true, signboard: rec.signboard });
      } else {
        // 중도 닫기 또는 오답·미확인 귀환: 작업대 초안(WORKBENCH_STORAGE_KEY)은 건드리지 않고 호스트 완료 보상만 차단
        clearHostRecord();
        onGoBack?.({ completed: false, signboard: null });
      }
    }
  }

  return {
    start() {
      if (!container) throw new Error('작업대를 마운트할 container 요소가 필요합니다.');
      const sameOrigin = getTrustedSameOrigin();
      const resolved = new URL(iframeSrc, window.location.href);
      if (!sameOrigin || resolved.origin !== sameOrigin) {
        throw new Error('동일 출처(Same-Origin) 작업대 주소만 연결할 수 있습니다.');
      }

      cleanup();
      iframe = document.createElement('iframe');
      iframe.src = resolved.href;
      iframe.title = '포리의 노을빛 물감 작업대';
      iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#2c1d33;';
      iframe.addEventListener('load', requestIframeStateSync);

      active = true;
      window.addEventListener('message', handleMessage);
      container.replaceChildren(iframe);
      return iframe;
    },
    cancel() {
      if (!active) return false;
      cleanup();
      onCancel?.();
      return true;
    },
    isActive: () => active,
    readHostRecord,
    clearHostRecord
  };
}

// 모듈 로드 시 핵심 검증 로직 자가검사
(function runBridgeHostSelfChecks() {
  const valid69 = {
    confirmed: true,
    ratio: '6:9',
    purpleCups: 6,
    goldCups: 9,
    bundleCount: 3,
    baseRatio: '2:3',
    goldBaseFraction: '2/3',
    totalFraction: '2/5',
    decimal: '0.4',
    percent: '40%',
    cells: ['purple', 'gold', 'purple', 'gold', 'purple', 'gold', 'purple', 'gold', 'gold', 'gold']
  };
  console.assert(isValidRatioSignboard(valid69) === true, '6:9 혼합 배치 간판 검증 실패');
  console.assert(isValidRatioSignboard({ ...valid69, ratio: '4:5', purpleCups: 4, goldCups: 5 }) === false, '4:5 오답 간판 차단 실패');

  const fakeWin = {};
  const okEvt = {
    origin: 'http://127.0.0.1:8080',
    source: fakeWin,
    data: {
      channel: BRIDGE_CHANNEL,
      source: BRIDGE_SOURCE,
      storageKey: WORKBENCH_STORAGE_KEY,
      type: 'complete',
      completed: true,
      signboard: valid69
    }
  };
  console.assert(isTrustedWorkbenchMessage(okEvt, fakeWin, 'http://127.0.0.1:8080') === true, '동일 출처 메시지 통과 실패');
  console.assert(isTrustedWorkbenchMessage({ ...okEvt, origin: 'https://evil.example' }, fakeWin, 'http://127.0.0.1:8080') === false, '교차 출처 차단 실패');
  console.assert(isTrustedWorkbenchMessage(okEvt, {}, 'http://127.0.0.1:8080') === false, '다른 프레임 차단 실패');
})();
