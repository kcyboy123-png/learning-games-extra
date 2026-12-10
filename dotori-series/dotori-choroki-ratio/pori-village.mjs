// 포리의 노을빛 물감 가게 · 6학년 1학기 비와 비율 (3D 노을 미술골목 에피소드)
import { button, make } from '../dotori-choroki-claude/choroki.mjs';
import {
  createRatioVillageHost,
  isValidRatioSignboard,
  isWorkbenchDraftCompleted,
  normalizeRatioSignboard
} from './ratio-village-host.mjs';

export const EPISODE_STORAGE_KEY = 'dotori-choroki-pori-village:v1';
const workbenchUrl = new URL('./ratio-workbench.html', import.meta.url).href;

let latestSignboard = null;

function readSavedEpisodeResult() {
  if (latestSignboard && isValidRatioSignboard(latestSignboard)) {
    return latestSignboard;
  }
  try {
    const raw = window.localStorage?.getItem(EPISODE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const candidate = parsed?.result ?? parsed?.work?.[0]?.signboard ?? null;
    return normalizeRatioSignboard(candidate);
  } catch {
    return null;
  }
}

function renderSignboardCanvas(rawSignboard, includeCardCaption = false) {
  const sb = normalizeRatioSignboard(rawSignboard);
  const width = 720;
  const height = includeCardCaption ? 520 : 480;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');

  // 나무 간판 외곽 틀
  const woodGrad = ctx.createLinearGradient(0, 0, 0, height);
  woodGrad.addColorStop(0, '#4f2f22');
  woodGrad.addColorStop(1, '#331c14');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, width, height);

  // 황금빛 노을 테두리
  ctx.strokeStyle = '#f2b857';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // 상단 등불 빛무리 및 제목
  for (const lx of [58, width - 58]) {
    const glow = ctx.createRadialGradient(lx, 56, 4, lx, 56, 36);
    glow.addColorStop(0, 'rgba(255, 226, 150, 0.95)');
    glow.addColorStop(1, 'rgba(255, 180, 72, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, 56, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffd984';
    ctx.beginPath();
    ctx.arc(lx, 56, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#fff5e4';
  ctx.font = 'bold 31px "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('포리의 노을빛 물감 가게', width / 2, 62);

  const ratioLabel = includeCardCaption ? `큰 통 물감 ${sb?.ratio || '4:6'} (견본 2:3)` : `물감 ${sb?.ratio || '4:6'}`;
  ctx.fillStyle = '#ffcf7d';
  ctx.font = `bold ${includeCardCaption ? 21 : 31}px "Malgun Gothic", sans-serif`;
  ctx.fillText(ratioLabel, width / 2, 101);

  // 학생이 직접 칠한 10칸 간판 격자 (색 + 무늬 그대로 재현)
  const gridX = 36;
  const gridY = 118;
  const gridW = width - 72; // 648px (칸당 64.8px)
  const gridH = 196;
  const cellW = gridW / 10;
  const cells = sb ? sb.cells : ['purple', 'purple', 'purple', 'purple', 'gold', 'gold', 'gold', 'gold', 'gold', 'gold'];

  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(gridX - 4, gridY - 4, gridW + 8, gridH + 8);

  cells.forEach((kind, idx) => {
    const cx = gridX + idx * cellW;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx, gridY, cellW, gridH);
    ctx.clip();

    if (kind === 'purple') {
      ctx.fillStyle = '#9b2869';
      ctx.fillRect(cx, gridY, cellW, gridH);
      // 자주 점무늬 패턴
      ctx.fillStyle = '#ffd9ef';
      for (let py = gridY + 14; py < gridY + gridH; py += 24) {
        for (let px = cx + 12; px < cx + cellW; px += 22) {
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(cx + cellW / 2, gridY + gridH / 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d1647';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('●', cx + cellW / 2, gridY + gridH / 2 + 6);
    } else {
      ctx.fillStyle = '#e59413';
      ctx.fillRect(cx, gridY, cellW, gridH);
      // 금빛 45도 사선 무늬 패턴
      ctx.strokeStyle = '#fff0b8';
      ctx.lineWidth = 7;
      for (let offset = -gridH; offset < cellW + gridH; offset += 22) {
        ctx.beginPath();
        ctx.moveTo(cx + offset, gridY + gridH);
        ctx.lineTo(cx + offset + gridH, gridY);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(cx + cellW / 2, gridY + gridH / 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8f5500';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('╱', cx + cellW / 2, gridY + gridH / 2 + 6);
    }
    ctx.restore();

    // 칸 구분선 (2칸=1/5 묶음마다 굵은 구분선)
    ctx.strokeStyle = (idx % 2 === 1 && idx < 9) ? '#2f1911' : 'rgba(59, 32, 22, 0.45)';
    ctx.lineWidth = (idx % 2 === 1 && idx < 9) ? 4 : 1.8;
    ctx.strokeRect(cx, gridY, cellW, gridH);
  });

  // 하단 비율·백분율 눈금 연결 바
  const barY = 334;
  ctx.fillStyle = '#eadcc9';
  ctx.fillRect(gridX, barY, gridW, 22);
  ctx.fillStyle = '#9b2869';
  ctx.fillRect(gridX, barY, cellW * 4, 22);

  // 2/5 = 0.4 = 40% 지시선
  const mark40X = gridX + cellW * 4;
  ctx.strokeStyle = '#ff9d5c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mark40X, barY - 8);
  ctx.lineTo(mark40X, barY + 32);
  ctx.stroke();

  ctx.fillStyle = '#ffeccf';
  ctx.font = 'bold 18px "Malgun Gothic", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('0%', gridX, barY + 50);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd180';
  ctx.font = `bold ${includeCardCaption ? 18 : 32}px "Malgun Gothic", sans-serif`;
  ctx.fillText(includeCardCaption ? '전체의 2/5 = 0.4 = 40%' : '40%', mark40X, barY + 54);
  ctx.fillStyle = '#ffeccf';
  ctx.font = 'bold 18px "Malgun Gothic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('100%', gridX + gridW, barY + 50);

  ctx.fillStyle = '#fff5e4';
  ctx.font = `bold ${includeCardCaption ? 23 : 31}px "Malgun Gothic", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(includeCardCaption ? '금빛 대비 자주 2/3  ·  자주 4칸 : 금빛 6칸' : '자주 4칸 · 금빛 6칸', width / 2, 434);

  if (includeCardCaption && sb) {
    ctx.fillStyle = '#ffdf9e';
    ctx.font = 'bold 21px "Malgun Gothic", sans-serif';
    ctx.fillText(`준비한 큰 통 물감 비 ${sb.ratio} (자주 ${sb.purpleCups}컵 · 금빛 ${sb.goldCups}컵)`, width / 2, 482);
  }

  return canvas;
}

function draw(result) {
  const normalized = normalizeRatioSignboard(result);
  if (normalized) latestSignboard = normalized;
  const face = renderSignboardCanvas(normalized, false);
  const card = renderSignboardCanvas(normalized, true);
  return { face, card };
}

function renderSummaryPreview(stage, signboard, openModalFn) {
  const previewCanvas = renderSignboardCanvas(signboard, false);
  previewCanvas.style.cssText = 'width:100%;max-width:440px;height:auto;border-radius:12px;display:block;margin:6px auto;';
  const reopenBtn = button('물감 작업대 다시 열기', openModalFn, false);
  stage.replaceChildren(previewCanvas, reopenBtn);
}

function openPaintWorkbench({ stage, saved, keep, revise, done }) {
  const mainDialog = document.getElementById('dialog');

  function launchFullscreenOverlay() {
    const overlay = document.createElement('dialog');
    overlay.className = 'pori-workbench-overlay';
    overlay.setAttribute('aria-label', '포리의 노을빛 물감 작업대');

    const mount = document.createElement('div');
    mount.style.cssText = 'width:100%;height:100%;';
    overlay.append(mount);

    let handledByBridge = false;
    let sessionCompletedSignboard = null;

    const host = createRatioVillageHost({
      container: mount,
      iframeSrc: workbenchUrl,
      onComplete(rec) {
        sessionCompletedSignboard = rec.signboard;
        latestSignboard = rec.signboard;
        keep({ signboard: rec.signboard });
        renderSummaryPreview(stage, rec.signboard, launchFullscreenOverlay);
        done(`큰 통 물감(${rec.signboard.ratio})으로 노을빛 간판을 완성했어요.`);
      },
      onStateSync({ completed, signboard }) {
        if (completed && signboard) {
          sessionCompletedSignboard = signboard;
        } else {
          sessionCompletedSignboard = null;
        }
      },
      onGoBack({ completed, signboard }) {
        handledByBridge = true;
        document.body.classList.remove('pori-workbench-open');
        if (overlay.open) overlay.close();

        if (completed && signboard) {
          latestSignboard = signboard;
          keep({ signboard });
          renderSummaryPreview(stage, signboard, launchFullscreenOverlay);
          done(`큰 통 물감(${signboard.ratio})으로 노을빛 간판을 완성했어요.`);
          // 작업대에서 '간판 걸고 마을로'를 누른 경우 바로 노을 공방 완성 카드로 전환
          const sealBtn = document.querySelector('#dialogBody > button.primary');
          if (sealBtn && !sealBtn.disabled) {
            sealBtn.click();
          }
        } else {
          // 중도 닫기 또는 오답 전환 후 귀환: 보상 해제, 작업대 초안은 그대로 유지하고 마을로 복귀
          latestSignboard = null;
          revise({ signboard: null }, '작업대에서 간판 완성을 확인하면 전시할 수 있어요.');
          stage.replaceChildren(button('물감 작업대 펼치기', launchFullscreenOverlay, true));
          if (mainDialog?.open) mainDialog.close();
        }
      }
    });

    overlay.addEventListener('close', (e) => {
      e.stopPropagation();
      document.body.classList.remove('pori-workbench-open');
      host.cancel();
      overlay.remove();

      if (handledByBridge) return;
      // Escape 등으로 닫힌 경우: 작업대 저장 상태가 미완료로 바뀌었으면 보상 차단(초안은 보존)
      if (!isWorkbenchDraftCompleted()) {
        latestSignboard = null;
        revise({ signboard: null }, '작업대에서 간판 완성을 확인하면 전시할 수 있어요.');
        stage.replaceChildren(button('물감 작업대 펼치기', launchFullscreenOverlay, true));
        if (mainDialog?.open) mainDialog.close();
        return;
      }
      if (!sessionCompletedSignboard && !isValidRatioSignboard(saved.signboard)) {
        if (mainDialog?.open) mainDialog.close();
      }
    }, { once: true });

    document.body.append(overlay);
    // 상위 #dialog가 열린 상태를 유지해 scene.pause(true)에 의한 3D 렌더 정지를 그대로 보존한다.
    document.body.classList.add('pori-workbench-open');
    overlay.showModal();
    host.start();
  }

  const existing = normalizeRatioSignboard(saved.signboard);
  if (existing) {
    latestSignboard = existing;
    renderSummaryPreview(stage, existing, launchFullscreenOverlay);
    done(`큰 통 물감(${existing.ratio})으로 노을빛 간판을 완성했어요.`);
    return;
  }

  const openBtn = button('물감 작업대 펼치기', launchFullscreenOverlay, true);
  stage.replaceChildren(openBtn);
}

export default {
  key: EPISODE_STORAGE_KEY,
  unit: '6학년 1학기 · 비와 비율',
  title: '포리의 노을빛 물감 가게',
  resident: '포리',
  portrait: 'assets/badge-pori.webp',
  home: 'r1',
  homeName: '포리의 물감 가게 앞',
  homeApproach: [1.4, 0],
  object: '견본 물감과 빈 큰 간판',
  askImage: '../dotori-choroki-ratio/assets/pori-paint-request-v2.webp',
  rewardImage: '../dotori-choroki-ratio/assets/reward-pori-paint.webp',
  rewardAlt: '포리와 초록이가 노을빛 물감 가게에서 같은 비로 섞은 물감을 보며 기뻐하는 장면',
  risk: '견본(자주 2컵 : 금빛 3컵)과 같은 노을빛으로 큰 간판을 칠해요.',
  objectArt: '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="12" y="22" width="96" height="62" rx="8" fill="#4b2d23" stroke="#d99b38" stroke-width="4"/><rect x="20" y="32" width="32" height="42" rx="4" fill="#9b2869"/><circle cx="30" cy="45" r="3" fill="#ffd9ef"/><circle cx="42" cy="60" r="3" fill="#ffd9ef"/><rect x="52" y="32" width="48" height="42" rx="4" fill="#e59413"/><line x1="58" y1="70" x2="76" y2="36" stroke="#fff0b8" stroke-width="4"/><line x1="76" y1="70" x2="94" y2="36" stroke="#fff0b8" stroke-width="4"/><rect x="28" y="92" width="22" height="20" rx="4" fill="#9b2869"/><rect x="54" y="92" width="34" height="20" rx="4" fill="#e59413"/></svg>',
  request: '두 물감을 섞어 이 견본과 같은 노을빛으로 간판을 칠해 줄래?',
  chorokiLine: '같은 비율로 큰 통에 물감을 만들고 간판 칸을 칠해 볼게!',
  workTitle: '노을빛 큰 간판을 칠해요',
  workPlace: '노을 물감 작업대',
  sealButton: '간판 완성 확인',
  get sealed() {
    const sb = readSavedEpisodeResult();
    const ratio = sb?.ratio || '4:6';
    return `큰 통 물감(${ratio})으로 자주 4칸·금빛 6칸 노을빛 간판(2/5 = 0.4 = 40%)을 완성했어요.`;
  },
  steps: [
    { title: '비·비율·백분율로 노을빛 간판을 완성해요', run: openPaintWorkbench }
  ],
  showTitle: '강가 전시장에 노을빛 간판을 걸어요',
  helper: {
    name: '초록이',
    portrait: 'assets/badge-choroki.webp',
    get line() {
      const sb = readSavedEpisodeResult();
      const ratio = sb?.ratio || '4:6';
      return `큰 통에 ${ratio}으로 만든 물감으로 10칸 중 4칸(40%)을 자주빛으로 칠했더니 노을빛이 딱 맞아!`;
    }
  },
  get reply() {
    const sb = readSavedEpisodeResult();
    const ratio = sb?.ratio || '4:6';
    const p = sb?.purpleCups ?? 4;
    const g = sb?.goldCups ?? 6;
    return `큰 통에 자주 ${p}컵, 금빛 ${g}컵으로 ${ratio} 노을빛 물감을 맞춰 준 덕분에 가게와 강가 간판이 환하게 살아났어! 고마워!`;
  },
  get chorokiReply() {
    const sb = readSavedEpisodeResult();
    const ratio = sb?.ratio || '4:6';
    return `견본 2:3과 같은 비율인 ${ratio}을 찾고, 전체의 2/5 = 0.4 = 40%에 맞춰 간판을 칠했어!`;
  },
  doneTitle: '포리의 노을빛 간판이 마을을 밝혀요',
  resultAlt: '학생이 직접 칠한 자주 4칸·금빛 6칸 노을빛 물감 가게 간판',
  notes: [
    '자주 2컵과 금빛 3컵의 비는 2:3이에요.',
    '금빛 3컵을 기준으로 한 자주의 비율은 2/3이고, 전체 5컵 중 자주의 비율은 2/5예요.',
    '비의 전항과 후항에 0이 아닌 같은 수를 곱한 4:6, 6:9는 2:3과 비율이 같아요.',
    '간판 전체 10칸 중 자주 4칸은 전체의 2/5 = 0.4 = 40%예요.'
  ],
  exhibitKind: 'cloth-sign',
  exhibitSpot: [8.2, 16.2],
  homeSignSpot: [-6.6, -5.2],
  landscape: [
    ['white-blossom-tree', 10.1, 14.2, 3.3],
    ['hydrangea', 8.6, 20.9, 0.68, 0.33],
    ['daisy', -7.6, -5.4, 0.56]
  ],
  result: (work) => normalizeRatioSignboard(work[0]?.signboard),
  check: isValidRatioSignboard,
  draw
};
