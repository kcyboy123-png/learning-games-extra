// 동동이의 물감 저울 · 4-2 ③ 소수의 덧셈과 뺄셈
// 1) 0.35 kg = 350 g 단위 맞추기 & 두 저울 동일 단위 통일 (확인할 때만 채점)
// 2) 1.20 kg에서 작은 단위로 바꿔 0.35 kg 덜어 내기: 물감추 손가락 끌기·놓기 + 탭 + 키보드 지원,
//    저울 밖 놓기·터치 취소 값 유지, 한 번 놓으면 한 번만 반영, 합계·위치 저장 복원, 확인할 때만 채점
// 3) 별도 주문: 빨간 물감 0.34 kg + 파란 물감 0.27 kg = 0.61 kg 합치기 (확인할 때만 채점)
// 4) 보조 주문: 천분의 일(0.001 kg) 확대 눈금 읽기 0.126 kg (확인할 때만 채점)
import {PAINT_SCALE_SPOT} from './landscape-props.mjs';
import {button as baseButton, make} from './choroki.mjs';

// Workbench button helper: handles stationary single-touch release right after touch-drag
// (when Chromium skips synthetic click) while deduplicating normal click & keyboard Enter/Space.
function button(label, handler, primary = false) {
  let handledTouchAt = 0;
  const b = baseButton(label, e => {
    if (performance.now() - handledTouchAt < 450) return;
    handler(e);
  }, primary);
  let touchId = null, sx = 0, sy = 0;
  b.addEventListener('pointerdown', e => {
    if (b.disabled || e.pointerType !== 'touch' || touchId !== null) return;
    touchId = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
  });
  b.addEventListener('pointercancel', e => {
    if (e.pointerId === touchId) touchId = null;
  });
  b.addEventListener('pointerup', e => {
    if (e.pointerId !== touchId) return;
    touchId = null;
    if (b.disabled) return;
    if (Math.hypot(e.clientX - sx, e.clientY - sy) <= 14) {
      handledTouchAt = performance.now();
      handler(e);
    }
  });
  return b;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, parent = null) => {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (parent) parent.append(e);
  return e;
};

const TOTAL_HUND = 120;      // 1.20 kg = 1200 g
const ORDER_HUND = 35;       // 0.35 kg = 350 g
const REMAIN_HUND = 85;      // 0.85 kg = 850 g
const MIX_RED_HUND = 34;     // 0.34 kg
const MIX_BLUE_HUND = 27;    // 0.27 kg
const MIX_SUM_HUND = 61;     // 0.61 kg
const FINE_THOUS = 126;      // 0.126 kg = 126 g
const DRAG_THRESHOLD_PX = 8;

const hund = ([o, t, h]) => o * 100 + t * 10 + h;
const fmtKg = hd => (hd / 100).toFixed(2) + ' kg';
const fmtGrams = hd => (hd * 10) + ' g';
const inRect = (x, y, r) => !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

// Self-check on module load (integer place-value invariant)
console.assert(ORDER_HUND + REMAIN_HUND === TOTAL_HUND, '물감 총량 보존 검산 실패');
console.assert(MIX_RED_HUND + MIX_BLUE_HUND === MIX_SUM_HUND, '혼합 물감 합산 검산 실패');

function validTriple(v) {
  return Array.isArray(v) && v.length === 3 && v.every(n => Number.isInteger(n) && n >= 0 && n <= 120);
}

// Draws a graduated transparent paint tub SVG (maxHund = 120 or 100)
function renderTubSvg({ currentHund, maxHund = 120, targetHund = null, color = '#2f7fe3', unit = 'kg', badTarget = false }) {
  const svg = svgEl('svg', { viewBox: '0 0 120 162', class: 'ps-tub-svg', 'aria-hidden': 'true' });
  const clipId = 'tub-' + Math.random().toString(36).slice(2, 8);
  const defs = svgEl('defs', {}, svg);
  const material = (name, stops) => {
    const gradient = svgEl('linearGradient', { id: clipId + name }, defs);
    for (const [offset, shade, opacity] of stops) {
      svgEl('stop', { offset, 'stop-color': shade, 'stop-opacity': opacity }, gradient);
    }
    return 'url(#' + clipId + name + ')';
  };
  const glass = material('-glass', [['0%', '#a3bac2', 1], ['19%', '#fffef7', 1], ['63%', '#e0edf1', 1], ['100%', '#a3bac2', 1]]);
  const fluid = material('-pigment', [['0%', '#202c46', .9], ['13%', color, 1], ['75%', color, 1], ['100%', '#25314f', .88]]);
  const topY = 18, botY = 136, h = botY - topY;
  const yOf = val => botY - (Math.max(0, Math.min(maxHund, val)) / maxHund) * h;

  svgEl('rect', { x: 18, y: 140, width: 84, height: 14, rx: 5, fill: '#8a7a5c' }, svg);
  svgEl('rect', { x: 38, y: 135, width: 44, height: 7, fill: '#b3a382' }, svg);
  svgEl('rect', { x: 26, y: topY, width: 62, height: h, rx: 7, fill: glass, stroke: '#5d768c', 'stroke-width': 2.4 }, svg);
  svgEl('path', { d: 'M31 19h52 M33 133h48', fill: 'none', stroke: '#fdfafa', 'stroke-width': 1.2, opacity: .85 }, svg);
  const clip = svgEl('clipPath', { id: clipId }, defs);
  svgEl('rect', { x: 27.5, y: topY + 1.5, width: 59, height: h - 3, rx: 5.5 }, clip);

  if (currentHund > 0) {
    const fy = yOf(currentHund);
    const fillG = svgEl('g', { 'clip-path': `url(#${clipId})` }, svg);
    svgEl('rect', { x: 26, y: fy, width: 62, height: botY - fy + 2, fill: fluid }, fillG);
    svgEl('line', { x1: 26, y1: fy, x2: 88, y2: fy, stroke: '#163f73', 'stroke-width': 2.2 }, fillG);
  }

  svgEl('path', { d: 'M47 26v102 M83 33v92', fill: 'none', stroke: '#fff', 'stroke-width': 2.5, opacity: .5 }, svg);
  const step = 10;
  for (let v = 0; v <= maxHund; v += 5) {
    const ty = yOf(v);
    const major = v % step === 0;
    svgEl('line', {
      x1: major ? 26 : 30,
      y1: ty,
      x2: major ? 40 : 36,
      y2: ty,
      stroke: '#355068',
      'stroke-width': major ? 1.6 : 1
    }, svg);
    if (v % 30 === 0 || v === maxHund) {
      const txt = svgEl('text', {
        x: 22,
        y: ty + 3.5,
        'text-anchor': 'end',
        'font-size': '9.5',
        'font-weight': '700',
        fill: '#3c4c59'
      }, svg);
      txt.textContent = unit === 'g' ? String(v * 10) : (v / 100).toFixed(1);
    }
  }

  if (targetHund !== null) {
    const ty = yOf(targetHund);
    const stroke = badTarget ? '#d13f2a' : '#d87a18';
    svgEl('line', {
      x1: 23,
      y1: ty,
      x2: 95,
      y2: ty,
      stroke,
      'stroke-width': 2.4,
      'stroke-dasharray': '4 2.5'
    }, svg);
    const tag = svgEl('text', {
      x: 96,
      y: ty + 3.5,
      'font-size': '9.5',
      'font-weight': '800',
      fill: stroke
    }, svg);
    tag.textContent = unit === 'g' ? `${targetHund * 10}` : (targetHund / 100).toFixed(2);
  }

  return svg;
}

// --- Step 1: 0.35 kg = 350 g 맞추고 두 저울을 같은 단위(kg)로 통일하기 (단위 확인 버튼으로만 채점) ---
function unitStep(ui) {
  const wrap = make('div', 'ps-wrap');
  ui.stage.append(wrap);

  let grams = [35, 350, 3500].includes(ui.saved.grams) ? ui.saved.grams : null;
  let orderUnit = ui.saved.orderUnit === 'kg' ? 'kg' : 'g';
  let graded = !!ui.saved.done && grams === 350 && orderUnit === 'kg';
  let badUnit = false;

  const statusBar = make('div', 'ps-total-bar');
  const rulerBox = make('div');
  const pans = make('div', 'ps-pans');
  wrap.append(statusBar, rulerBox, pans);

  const rightText = '0.35 kg은 350 g과 같고, 두 저울 단위를 모두 kg으로 통일했어요!';

  function judge() {
    graded = true;
    if (grams === 350 && orderUnit === 'kg') {
      badUnit = false;
      render();
      ui.done(rightText);
      return true;
    }
    badUnit = true;
    render();
    if (grams === null) {
      ui.say('먼저 0.35 kg이 몇 g인지 골라요. (1 kg = 1000 g)');
    } else if (grams === 35) {
      ui.say('0.1 kg은 100 g, 0.01 kg은 10 g이에요. 0.35 kg은 10 g이 35개이므로 35 g보다 커요.');
    } else if (grams === 3500) {
      ui.say('1 kg이 1000 g이에요. 0.35 kg은 1 kg보다 적은 양이에요.');
    } else {
      ui.say('창고 저울은 kg, 주문 저울은 g로 단위가 달라요. 주문 저울 단위도 kg으로 맞춰요!');
    }
    return false;
  }

  function render() {
    const sameUnit = orderUnit === 'kg';
    gramRow.classList.toggle('needs-choice', grams === null);
    pans.hidden = grams === null;
    unitRow.classList.toggle('needs-unit', grams !== null && !sameUnit);
    statusBar.replaceChildren(
      make('span', '', '주문표 · 파란 물감'),
      make('span', 'ps-badge' + (sameUnit ? '' : ' warn'), sameUnit ? '저울 단위 같음 (kg · kg)' : '저울 단위 다름 (kg ≠ g)')
    );

    rulerBox.replaceChildren();
    const rSvg = svgEl('svg', { viewBox: '0 0 560 88', class: 'ps-ruler-svg', role: 'img', 'aria-label': '1 킬로그램은 1000 그램 눈금 막대' }, rulerBox);
    svgEl('rect', { x: 28, y: 30, width: 504, height: 22, rx: 6, fill: '#eef3f8', stroke: '#6c8299', 'stroke-width': 1.8 }, rSvg);
    svgEl('rect', { x: 28, y: 30, width: 504 * 0.35, height: 22, rx: 5, class: 'ps-ruler-pigment' }, rSvg);
    for (let i = 0; i <= 10; i++) {
      const x = 28 + i * 50.4;
      svgEl('line', { x1: x, y1: 26, x2: x, y2: 56, stroke: '#364d63', 'stroke-width': i % 5 === 0 ? 2 : 1.2 }, rSvg);
      if (i === 0 || i === 1 || i === 3 || i === 5 || i === 10) {
        const tTop = svgEl('text', { x, y: 20, 'text-anchor': 'middle', 'font-size': '11.5', 'font-weight': '700', fill: '#2c483b' }, rSvg);
        tTop.textContent = i === 0 ? '0' : i === 10 ? '1 kg' : `0.${i} kg`;
        const tBot = svgEl('text', { x, y: 72, 'text-anchor': 'middle', 'font-size': '11.5', 'font-weight': '700', fill: '#5b4c35' }, rSvg);
        tBot.textContent = `${i * 100} g`;
      }
    }
    const markX = 28 + 504 * 0.35;
    svgEl('line', { x1: markX, y1: 16, x2: markX, y2: 62, stroke: '#d96b18', 'stroke-width': 2.8 }, rSvg);
    const markLbl = svgEl('text', { x: markX, y: 84, 'text-anchor': 'middle', 'font-size': '12.5', 'font-weight': '800', fill: '#c85512' }, rSvg);
    markLbl.textContent = grams ? `0.35 kg = ${grams} g ?` : '0.35 kg = ? g';
    if (graded && grams === 350 && sameUnit) markLbl.textContent = '0.35 kg = 350 g';

    pans.replaceChildren();
    const ok = graded && sameUnit && grams === 350;
    const leftPan = make('div', 'ps-pan' + (ok ? ' matched' : ''));
    const leftHead = make('div', 'ps-pan-head');
    leftHead.append(make('span', '', '창고 통 저울'), make('strong', '', '1.20 kg (1200 g)'));
    leftPan.append(leftHead, renderTubSvg({ currentHund: 120, maxHund: 120, unit: 'kg' }));

    const rightPan = make('div', 'ps-pan order' + (ok ? ' matched' : badUnit ? ' mismatch' : ''));
    const rightHead = make('div', 'ps-pan-head');
    rightHead.append(
      make('span', '', '동동이 주문 저울'),
      make('strong', '', orderUnit === 'kg' ? '단위: kg (목표 0.35 kg)' : `단위: g (목표 ${grams ?? '?'} g)`)
    );
    rightPan.append(rightHead, renderTubSvg({ currentHund: 0, maxHund: 120, targetHund: 35, unit: orderUnit, badTarget: badUnit }));
    pans.append(leftPan, rightPan);
  }

  const gramRow = make('div', 'ps-subrow ps-first-choice');
  gramRow.setAttribute('role', 'group');
  gramRow.setAttribute('aria-label', '0.35 kg은 몇 g인가요?');
  gramRow.append(make('b', '', '0.35 kg = ? g'));
  for (const val of [35, 350, 3500]) {
    const bt = button(`${val} g`, () => {
      grams = val;
      graded = false;
      badUnit = false;
      ui.keep({ grams, orderUnit, done: false });
      for (const b of gramRow.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.val === String(val)));
      render();
      ui.say(`${val} g을 골랐어요. 저울 단위도 맞춘 뒤 「단위 확인」을 눌러요.`);
    });
    bt.dataset.val = String(val);
    bt.setAttribute('aria-pressed', String(grams === val));
    gramRow.append(bt);
  }

  const unitRow = make('div', 'ps-subrow');
  unitRow.append(make('b', '', '② 주문 저울 단위:'));
  for (const [u, label] of [['g', 'g 그대로 두기'], ['kg', 'kg으로 통일하기']]) {
    const bt = button(label, () => {
      orderUnit = u;
      graded = false;
      badUnit = false;
      ui.keep({ grams, orderUnit, done: false });
      for (const b of unitRow.querySelectorAll('button[data-unit]')) b.setAttribute('aria-pressed', String(b.dataset.unit === u));
      render();
      ui.say(`주문 저울 단위를 ${u}로 골랐어요. 「단위 확인」을 눌러 채점해요.`);
    });
    bt.dataset.unit = u;
    bt.setAttribute('aria-pressed', String(orderUnit === u));
    unitRow.append(bt);
  }
  const checkBtn = button('단위 확인', () => judge());
  checkBtn.className = 'check-btn';
  unitRow.append(checkBtn);

  wrap.insertBefore(gramRow, rulerBox);
  ui.controls.append(unitRow);
  render();
  if (graded) {
    ui.done(rightText);
  } else {
    ui.say(grams === null ? '0.35 kg은 몇 g인가요?' : '저울 단위를 맞추고 확인해요.');
  }
}

// --- Step 2: 물감추 손가락 끌기·놓기 + 탭 + 키보드로 0.35 kg 덜고 남은 0.85 kg 확인 (주문 눈금 확인 때만 채점) ---
function weighStep(ui) {
  const wrap = make('div', 'ps-wrap');
  ui.stage.append(wrap);

  let left = [1, 2, 0], right = [0, 0, 0];
  const validDraft = validTriple(ui.saved.left) && validTriple(ui.saved.right) && hund(ui.saved.left) + hund(ui.saved.right) === TOTAL_HUND;
  if (validDraft) {
    left = [...ui.saved.left];
    right = [...ui.saved.right];
  }
  let remainPick = ['0.75 kg', '0.85 kg', '0.95 kg'].includes(ui.saved.remainPick) ? ui.saved.remainPick : null;
  let graded = !!ui.saved.done && hund(right) === ORDER_HUND && hund(left) === REMAIN_HUND && remainPick === '0.85 kg';
  let badOrder = false;
  let firstPlaced = hund(right) > 0 || remainPick !== null || ui.saved.checked === true;

  const totalBar = make('div', 'ps-total-bar');
  const pans = make('div', 'ps-pans');
  wrap.append(totalBar, pans);

  const toolbar = make('div', 'ps-toolbar');
  const remainRow = make('div', 'ps-subrow');
  ui.controls.append(toolbar, remainRow);

  let leftPanEl = null, rightPanEl = null;
  let activeDrag = null;
  let suppressPointerClickUntil = 0;

  const rightMessage = '주문 통 0.35 kg(350 g), 창고 남은 통 0.85 kg(850 g)! 단위를 바꿔도 전체 1.20 kg은 그대로예요.';

  function cleanupDragVisuals() {
    if (!activeDrag) return;
    activeDrag.ghostEl?.remove();
    activeDrag.ghostEl = null;
    activeDrag.sourceEl?.classList.remove('grabbed');
    leftPanEl?.classList.remove('drop-target', 'drop-ready');
    rightPanEl?.classList.remove('drop-target', 'drop-ready');
  }

  function cancelActiveDrag(announce = false) {
    if (!activeDrag || activeDrag.settled) return;
    activeDrag.settled = true;
    if (activeDrag.markSuppressed) activeDrag.markSuppressed();
    try {
      if (activeDrag.sourceEl?.hasPointerCapture?.(activeDrag.pointerId)) {
        activeDrag.sourceEl.releasePointerCapture(activeDrag.pointerId);
      }
    } catch {}
    cleanupDragVisuals();
    activeDrag = null;
    if (announce) {
      ui.say(`터치가 취소되어 저울 값이 그대로 유지됐어요. (주문 통 ${fmtKg(hund(right))})`);
    }
  }

  const onWindowBlur = () => cancelActiveDrag(true);
  window.addEventListener('blur', onWindowBlur);
  document.getElementById('dialog')?.addEventListener('close', () => {
    cancelActiveDrag(false);
    window.removeEventListener('blur', onWindowBlur);
  }, { once: true });

  function persist(doneFlag = false, checked = false) {
    console.assert(hund(left) + hund(right) === TOTAL_HUND, '교환/이동 전후 총량 보존 위반');
    ui.keep({ left: [...left], right: [...right], remainPick, done: doneFlag, checked });
  }

  // Grading runs ONLY when pressing 「주문 눈금 확인」 (or restoring an already-verified save).
  function evaluate(restoring = false) {
    const rH = hund(right), lH = hund(left);
    console.assert(rH + lH === TOTAL_HUND, '채점 시 총량 보존 위반');
    if (rH === ORDER_HUND && lH === REMAIN_HUND && remainPick === '0.85 kg') {
      if (restoring) return false;
      graded = true;
      badOrder = false;
      persist(true, true);
      render();
      ui.done(rightMessage);
      return true;
    }
    graded = false;
    if (!restoring) persist(false, true);
    if (rH !== ORDER_HUND) {
      badOrder = true;
      render();
      if (rH < ORDER_HUND) {
        const diff = ORDER_HUND - rH;
        ui.say(`주문 통이 ${fmtKg(rH)}(${fmtGrams(rH)})예요. 0.35 kg(350 g)이 되려면 ${fmtKg(diff)}(${fmtGrams(diff)})을 더 옮겨요.`);
      } else {
        const over = rH - ORDER_HUND;
        ui.say(`주문 통이 ${fmtKg(rH)}(${fmtGrams(rH)})이라 ${fmtKg(over)}(${fmtGrams(over)}) 더 많아요! 주문 통의 물감추를 끌어 놓거나 눌러 창고 통으로 되돌려요.`);
      }
      return false;
    }
    badOrder = false;
    render();
    if (remainPick === '0.95 kg') {
      ui.say('1.20에서 0.1을 작은 단위로 바꿨으니 소수 첫째 자리는 11 - 3 = 8이에요. 창고 통 눈금을 다시 확인해요.');
    } else if (remainPick === '0.75 kg') {
      ui.say('창고 통 표시선이 0.80 kg보다 위에 있어요. 0.8과 0.9 한가운데 눈금을 읽어 봐요.');
    } else {
      ui.say('주문 통 0.35 kg(350 g)은 맞았어요! 아래에서 창고에 남은 양도 골라 다시 「주문 눈금 확인」을 눌러요.');
    }
    return false;
  }

  function moveToOrder(idx, via = 'tap') {
    const names = ['1 kg 물감추', '0.1 kg 물감추', '0.01 kg 물감추'];
    if (left[idx] <= 0) {
      if (idx === 2) {
        ui.say('창고 통에 0.01 kg 물감추가 없어요! 먼저 「0.1 kg → 0.01 kg 10개」 버튼을 눌러 작은 단위로 바꿔요.');
      } else if (idx === 1) {
        ui.say('창고 통에 0.1 kg 물감추가 없어요! 먼저 「1 kg → 0.1 kg 10개」 버튼을 눌러 바꿔요.');
      } else {
        ui.say(`창고 통에 옮길 ${names[idx]}가 없어요.`);
      }
      return;
    }
    left[idx]--;
    right[idx]++;
    graded = false;
    badOrder = false;
    persist(false);
    render();
    const verb = via === 'drag' ? '끌어 놓았어요' : '옮겼어요';
    ui.say(`${names[idx]} 1개를 주문 저울에 ${verb}. (주문 통 ${fmtKg(hund(right))})`);
  }

  function moveToWarehouse(idx, via = 'tap') {
    const names = ['1 kg 물감추', '0.1 kg 물감추', '0.01 kg 물감추'];
    if (right[idx] <= 0) {
      ui.say('주문 통에서 되돌릴 물감추가 없어요.');
      return;
    }
    right[idx]--;
    left[idx]++;
    graded = false;
    badOrder = false;
    persist(false);
    render();
    const verb = via === 'drag' ? '창고 저울로 끌어 되돌렸어요' : '창고 저울로 되돌렸어요';
    ui.say(`${names[idx]} 1개를 ${verb}. (주문 통 ${fmtKg(hund(right))})`);
  }

  function splitUnit(idx) {
    if (left[idx] <= 0) {
      ui.say(idx === 0 ? '바꿀 1 kg 물감추가 창고 통에 없어요.' : '바꿀 0.1 kg 물감추가 창고 통에 없어요. 먼저 1 kg을 0.1 kg 10개로 바꿔요.');
      return;
    }
    left[idx]--;
    left[idx + 1] += 10;
    graded = false;
    badOrder = false;
    persist(false);
    render();
    const msg = idx === 0
      ? '1 kg 물감추 1개를 0.1 kg 물감추 10개로 바꿨어요. 두 저울 합계는 그대로 1.20 kg(1200 g)이에요!'
      : '0.1 kg 물감추 1개를 0.01 kg 물감추 10개로 바꿨어요. 두 저울 합계는 그대로 1.20 kg(1200 g)이에요!';
    ui.say(msg);
  }

  function attachWeightInteractions(b, sp, isOrder) {
    const markSuppressed = () => { suppressPointerClickUntil = performance.now() + 350; };

    b.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activeDrag !== null) return; // Ignore secondary fingers while one weight is held
      e.preventDefault();
      activeDrag = {
        pointerId: e.pointerId,
        fromOrder: isOrder,
        idx: sp.idx,
        label: sp.label,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        settled: false,
        sourceEl: b,
        ghostEl: null,
        targetRect: null,
        overTarget: false,
        markSuppressed
      };
      try { b.setPointerCapture(e.pointerId); } catch {}
      b.classList.add('grabbed');
    });

    b.addEventListener('pointermove', e => {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId || activeDrag.settled) return;
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      const targetPan = activeDrag.fromOrder ? leftPanEl : rightPanEl;
      if (!activeDrag.moved && dist >= DRAG_THRESHOLD_PX) {
        activeDrag.moved = true;
        activeDrag.targetRect = targetPan?.getBoundingClientRect() || null;
        const ghost = make('div', 'ps-drag-ghost', activeDrag.label);
        (document.getElementById('dialog') || document.body).append(ghost);
        activeDrag.ghostEl = ghost;
        targetPan?.classList.add('drop-target');
      }
      if (activeDrag.moved && activeDrag.ghostEl) {
        activeDrag.ghostEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -68%) scale(1.08)`;
        const overTarget = inRect(e.clientX, e.clientY, activeDrag.targetRect);
        if (overTarget !== activeDrag.overTarget) {
          activeDrag.overTarget = overTarget;
          targetPan?.classList.toggle('drop-ready', overTarget);
        }
      }
    });

    b.addEventListener('pointerup', e => {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId || activeDrag.settled) return;
      const drag = activeDrag;
      drag.settled = true;
      markSuppressed();
      try {
        if (b.hasPointerCapture?.(e.pointerId)) b.releasePointerCapture(e.pointerId);
      } catch {}
      const targetPan = drag.fromOrder ? leftPanEl : rightPanEl;
      const targetRect = drag.targetRect || targetPan?.getBoundingClientRect();
      cleanupDragVisuals();
      activeDrag = null;

      if (!drag.moved) {
        if (drag.fromOrder) moveToWarehouse(drag.idx, 'tap');
        else moveToOrder(drag.idx, 'tap');
        return;
      }

      if (inRect(e.clientX, e.clientY, targetRect)) {
        if (drag.fromOrder) moveToWarehouse(drag.idx, 'drag');
        else moveToOrder(drag.idx, 'drag');
      } else {
        ui.say(`저울 밖에 놓아 ${drag.label} 물감추가 제자리로 돌아갔어요. 두 저울 값은 그대로예요.`);
      }
    });

    b.addEventListener('pointercancel', e => {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
      cancelActiveDrag(true);
    });

    b.addEventListener('lostpointercapture', e => {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId || activeDrag.settled) return;
      cancelActiveDrag(true);
    });

    b.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        markSuppressed();
        if (isOrder) moveToWarehouse(sp.idx, 'key');
        else moveToOrder(sp.idx, 'key');
      }
    });

    b.addEventListener('click', e => {
      if (e.detail > 0 || performance.now() <= suppressPointerClickUntil) {
        e.preventDefault();
        return;
      }
      if (isOrder) moveToWarehouse(sp.idx, 'key');
      else moveToOrder(sp.idx, 'key');
    });
  }

  function buildPieceTray(counts, isOrder) {
    const tray = make('div', 'ps-tray');
    const specs = [
      { idx: 0, label: '1 kg', cls: 'one', text: '1kg' },
      { idx: 1, label: '0.1 kg', cls: 'tenth', text: '0.1' },
      { idx: 2, label: '0.01 kg', cls: 'hundredth', text: '0.01' }
    ];
    for (const sp of specs) {
      const row = make('div', 'ps-piece-group');
      row.append(make('span', 'ps-piece-label', `${sp.label}×${counts[sp.idx]}`));
      if (counts[sp.idx] === 0) {
        row.append(make('span', 'ps-empty', '없음'));
      } else {
        for (let k = 0; k < counts[sp.idx]; k++) {
          const b = make('button', `ps-piece ${sp.cls}`, sp.text);
          b.type = 'button';
          b.dataset.unit = sp.label;
          b.dataset.pan = isOrder ? 'order' : 'warehouse';
          b.title = isOrder ? `${sp.label} 물감추: 끌어서 창고 저울에 놓거나 눌러 되돌리기` : `${sp.label} 물감추: 끌어서 주문 저울에 놓거나 눌러 옮기기`;
          b.setAttribute('aria-label', b.title);
          attachWeightInteractions(b, sp, isOrder);
          row.append(b);
        }
      }
      tray.append(row);
    }
    return tray;
  }

  function render() {
    const lH = hund(left), rH = hund(right), sumH = lH + rH;
    const resetMini = button('처음으로', () => {
      cancelActiveDrag(false);
      left = [1, 2, 0];
      right = [0, 0, 0];
      remainPick = null;
      graded = false;
      badOrder = false;
      firstPlaced = false;
      persist(false);
      render();
      ui.say('창고 통 1.20 kg(1200 g)으로 되돌렸어요. 물감추를 끌어 놓거나 눌러 0.35 kg을 덜어 봐요.');
    });
    resetMini.style.cssText = 'min-height:30px;padding:3px 10px;font-size:12.5px';
    if(rH>0)firstPlaced=true;
    remainRow.hidden=!firstPlaced;
    pans.dataset.stagePhase=firstPlaced?'active':'initial';
    const readout=amount=>fmtKg(amount)+(firstPlaced?' ('+fmtGrams(amount)+')':'');
    const totalMetric=make('span','','두 저울 합계: '+readout(sumH));
    totalMetric.hidden=!firstPlaced;
    totalBar.replaceChildren(totalMetric,make('span','ps-badge',graded?'검산 완료!':'목표: 주문 통 '+readout(ORDER_HUND)),resetMini);

    pans.replaceChildren();
    leftPanEl = make('div', 'ps-pan' + (graded ? ' matched' : ''));
    leftPanEl.dataset.dropZone = 'warehouse';
    const leftHead = make('div', 'ps-pan-head');
    // The remaining amount is read from the tub scale, so its number appears only after grading.
    leftHead.append(make('span', '', '창고 통 저울 (남은 양)'), make('strong', '', graded ? readout(lH) : '눈금을 읽어요'));
    const leftRow = make('div', 'ps-tub-row');
    const warehouseTray=buildPieceTray(left,false);
    if(!firstPlaced){
      const firstWeight=warehouseTray.querySelector('.ps-piece.tenth')||warehouseTray.querySelector('.ps-piece');
      if(firstWeight)firstWeight.dataset.firstCue='true';
    }
    leftRow.append(renderTubSvg({ currentHund: lH, maxHund: 120, unit: 'kg' }), warehouseTray);
    leftPanEl.append(leftHead, leftRow);

    rightPanEl = make('div', 'ps-pan order' + (graded ? ' matched' : badOrder ? ' mismatch' : ''));
    rightPanEl.dataset.dropZone = 'order';
    const rightHead = make('div', 'ps-pan-head');
    rightHead.append(make('span', '', '동동이 주문 통 저울'), make('strong', '', readout(rH)));
    const rightRow = make('div', 'ps-tub-row');
    rightRow.append(
      renderTubSvg({ currentHund: rH, maxHund: 120, targetHund: ORDER_HUND, unit: 'kg', badTarget: badOrder }),
      buildPieceTray(right, true)
    );
    rightPanEl.append(rightHead, rightRow);

    pans.append(leftPanEl, rightPanEl);

    for (const b of remainRow.querySelectorAll('button[data-remain]')) {
      b.setAttribute('aria-pressed', String(b.dataset.remain === remainPick));
    }
  }

  toolbar.append(
    button('1 kg → 0.1 kg 10개', () => splitUnit(0)),
    button('0.1 kg → 0.01 kg 10개', () => splitUnit(1)),
    button('+ 0.1 kg 덜기', () => moveToOrder(1, 'button')),
    button('+ 0.01 kg 덜기', () => moveToOrder(2, 'button'))
  );

  remainRow.append(make('b', '', '창고에 남은 양:'));
  for (const choice of ['0.75 kg', '0.85 kg', '0.95 kg']) {
    const bt = button(choice, () => {
      remainPick = choice;
      graded = false;
      badOrder = false;
      persist(false);
      render();
      ui.say(`창고에 남은 양으로 ${choice}을 골랐어요. 「주문 눈금 확인」을 눌러 채점해요.`);
    });
    bt.dataset.remain = choice;
    bt.setAttribute('aria-pressed', String(remainPick === choice));
    remainRow.append(bt);
  }
  const checkOrderBtn = button('주문 눈금 확인', () => evaluate());
  checkOrderBtn.className = 'check-btn';
  remainRow.append(checkOrderBtn);

  render();
  if (graded) {
    ui.done(rightMessage);
  } else if (validDraft && ui.saved.checked === true) {
    evaluate(true);
  } else {
    ui.say(firstPlaced?'남은 양을 고르고 주문 눈금을 확인해요.':'물감추를 집어 주문 저울에 올려요.');
  }
}

// --- Step 3: 별도 주문 · 빨간 물감 0.34 kg과 파란 물감 0.27 kg 합치기 (0.61 kg, 확인할 때만 채점) ---
function mixStep(ui) {
  const wrap = make('div', 'ps-wrap');
  ui.stage.append(wrap);

  let redIn = !!ui.saved.redIn;
  let blueIn = !!ui.saved.blueIn;
  let bundled = !!ui.saved.bundled;
  let answer = ['0.51 kg', '0.61 kg', '0.511 kg', '6.1 kg'].includes(ui.saved.answer) ? ui.saved.answer : null;
  let graded = !!ui.saved.done && redIn && blueIn && answer === '0.61 kg';

  const statusBar = make('div', 'ps-total-bar');
  const pans = make('div', 'ps-pans');
  wrap.append(statusBar, pans);

  const toolbar = make('div', 'ps-toolbar');
  const ansRow = make('div', 'ps-subrow');
  ui.controls.append(toolbar, ansRow);

  const rightText = '0.34 kg + 0.27 kg = 0.61 kg! 0.01이 11개이면 10개를 0.1 한 개로 받아올려요.';

  function currentCounts() {
    let t = (redIn ? 3 : 0) + (blueIn ? 2 : 0);
    let h = (redIn ? 4 : 0) + (blueIn ? 7 : 0);
    if (bundled && h >= 10) {
      t += 1;
      h -= 10;
    }
    return [0, t, h];
  }

  function persist(doneFlag = false) {
    ui.keep({ redIn, blueIn, bundled, answer, done: doneFlag });
  }

  function evaluate() {
    const both = redIn && blueIn;
    if (both && answer === '0.61 kg') {
      graded = true;
      persist(true);
      render();
      ui.done(rightText);
      return true;
    }
    graded = false;
    persist(false);
    render();
    if (!both) {
      ui.say('먼저 빨간 물감 0.34 kg과 파란 물감 0.27 kg을 모두 배합 통에 부어요!');
    } else if (!answer) {
      ui.say('합친 보라 물감의 무게를 골라 「배합 눈금 확인」을 눌러요.');
    } else if (answer === '0.51 kg') {
      ui.say('0.01 kg 조각이 4 + 7 = 11개예요! 10개가 모여 0.1 kg이 1개 더 생기므로 0.51 kg보다 0.1 kg 커요.');
    } else if (answer === '0.511 kg') {
      ui.say('0.1이 5개, 0.01이 11개일 때 5 뒤에 11을 그대로 이어 쓰지 않아요. 0.01 열 개를 0.1 한 개로 바꿔 봐요!');
    } else if (answer === '6.1 kg') {
      ui.say('소수점 위치를 맞춰 더해요. 0.34 kg과 0.27 kg을 합치면 1 kg보다 적어요.');
    }
    return false;
  }

  function render() {
    const counts = currentCounts();
    const curH = hund(counts);
    statusBar.replaceChildren(
      make('span', '', '별도 주문: 빨간 물감 0.34 kg + 파란 물감 0.27 kg'),
      make('span', 'ps-badge', redIn && blueIn ? '두 물감 합침 완료' : '배합 통에 두 물감을 부어요')
    );

    pans.replaceChildren();
    const srcPan = make('div', 'ps-pan');
    const srcHead = make('div', 'ps-pan-head');
    srcHead.append(make('span', '', '준비한 두 물감'), make('strong', '', '0.34 kg · 0.27 kg'));
    const srcTray = make('div', 'ps-tray');

    const redGroup = make('div', 'ps-piece-group');
    redGroup.append(make('span', 'ps-piece-label', redIn ? '빨강 부음' : '빨강 0.34'));
    if (!redIn) {
      for (let i = 0; i < 3; i++) redGroup.append(make('span', 'ps-piece red-tenth'));
      for (let i = 0; i < 4; i++) redGroup.append(make('span', 'ps-piece red-hundredth'));
    } else {
      redGroup.append(make('span', 'ps-empty', '배합 통에 넣음 ✓'));
    }

    const blueGroup = make('div', 'ps-piece-group');
    blueGroup.append(make('span', 'ps-piece-label', blueIn ? '파랑 부음' : '파랑 0.27'));
    if (!blueIn) {
      for (let i = 0; i < 2; i++) blueGroup.append(make('span', 'ps-piece tenth'));
      for (let i = 0; i < 7; i++) blueGroup.append(make('span', 'ps-piece hundredth'));
    } else {
      blueGroup.append(make('span', 'ps-empty', '배합 통에 넣음 ✓'));
    }
    srcTray.append(redGroup, blueGroup);
    srcPan.append(srcHead, srcTray);

    const mixPan = make('div', 'ps-pan order' + (graded ? ' matched' : ''));
    const mixHead = make('div', 'ps-pan-head');
    mixHead.append(
      make('span', '', '보라 배합 통 저울'),
      make('strong', '', redIn && blueIn ? `0.1×${counts[1]}, 0.01×${counts[2]}` : fmtKg(curH))
    );
    const mixRow = make('div', 'ps-tub-row');
    const mixTray = make('div', 'ps-tray');
    const tGroup = make('div', 'ps-piece-group');
    tGroup.append(make('span', 'ps-piece-label', `0.1×${counts[1]}`));
    for (let i = 0; i < counts[1]; i++) tGroup.append(make('span', 'ps-piece mix-tenth'));
    const hGroup = make('div', 'ps-piece-group');
    hGroup.append(make('span', 'ps-piece-label', `0.01×${counts[2]}`));
    for (let i = 0; i < counts[2]; i++) hGroup.append(make('span', 'ps-piece mix-hundredth'));
    mixTray.append(tGroup, hGroup);

    mixRow.append(
      renderTubSvg({ currentHund: curH, maxHund: 100, color: '#7c4fd0', unit: 'kg' }),
      mixTray
    );
    mixPan.append(mixHead, mixRow);
    pans.append(srcPan, mixPan);

    for (const b of ansRow.querySelectorAll('button[data-ans]')) {
      b.setAttribute('aria-pressed', String(b.dataset.ans === answer));
    }
  }

  toolbar.append(
    button('빨간 물감 0.34 kg 붓기', () => {
      redIn = true; graded = false; persist(false); render();
      ui.say(blueIn ? '두 물감을 모두 부었어요! 합친 무게를 고르고 「배합 눈금 확인」을 눌러요.' : '빨간 물감 0.34 kg을 부었어요. 이제 파란 물감 0.27 kg도 부어요.');
    }),
    button('파란 물감 0.27 kg 붓기', () => {
      blueIn = true; graded = false; persist(false); render();
      ui.say(redIn ? '두 물감을 모두 부었어요! 0.01 조각 10개를 묶어 보거나 합친 양을 골라 확인해요.' : '파란 물감 0.27 kg을 부었어요. 이제 빨간 물감 0.34 kg도 부어요.');
    }),
    button('0.01 kg 10개 → 0.1 kg 1개 묶기', () => {
      if (!redIn || !blueIn) { ui.say('먼저 두 물감을 모두 부어 0.01 kg 조각을 모아 봐요.'); return; }
      bundled = !bundled;
      graded = false;
      persist(false);
      render();
      ui.say(bundled ? '0.01 kg 10개를 0.1 kg 막대 1개로 바꿨어요! 0.1이 6개, 0.01이 1개예요.' : '묶기 전 모습(0.1이 5개, 0.01이 11개)으로 펼쳤어요. 총량은 똑같아요!');
    })
  );

  ansRow.append(make('b', '', '합친 보라 물감:'));
  for (const v of ['0.51 kg', '0.61 kg', '0.511 kg', '6.1 kg']) {
    const bt = button(v, () => {
      answer = v;
      graded = false;
      persist(false);
      render();
      ui.say(`${v}을 골랐어요. 「배합 눈금 확인」을 눌러 채점해요.`);
    });
    bt.dataset.ans = v;
    bt.setAttribute('aria-pressed', String(answer === v));
    ansRow.append(bt);
  }
  const checkMixBtn = button('배합 눈금 확인', () => evaluate());
  checkMixBtn.className = 'check-btn';
  ansRow.append(checkMixBtn);

  render();
  if (graded) {
    ui.done(rightText);
  } else {
    ui.say('빨간 물감 0.34 kg과 파란 물감 0.27 kg을 부은 뒤, 무게를 골라 「배합 눈금 확인」을 눌러요.');
  }
}

// --- Step 4: 보조 주문 · 천분의 일(0.001 kg) 확대 눈금 읽기 (0.126 kg, 확인할 때만 채점) ---
function fineScaleStep(ui) {
  const wrap = make('div', 'ps-wrap');
  ui.stage.append(wrap);

  let inspectedTick = Number.isInteger(ui.saved.inspectedTick) ? ui.saved.inspectedTick : 6;
  let answer = ['0.126 kg', '0.16 kg', '0.1206 kg', '1.26 kg'].includes(ui.saved.answer) ? ui.saved.answer : null;
  let graded = !!ui.saved.done && answer === '0.126 kg';

  const statusBar = make('div', 'ps-total-bar');
  const svgMount = make('div');
  wrap.append(statusBar, svgMount);

  const ansRow = make('div', 'ps-subrow');
  ui.controls.append(ansRow);

  const rightText = '0.12 kg과 0.13 kg 사이를 10칸으로 나눈 눈금 한 칸은 0.001 kg! 6칸 더 간 눈금은 0.126 kg(126 g)이에요.';

  const WHY = {
    '0.16 kg': '0.12 kg과 0.13 kg 사이를 10칸으로 나눈 눈금이에요. 한 칸은 0.01 kg이 아니라 0.001 kg이에요.',
    '0.1206 kg': '0.12 kg에서 0.001 kg씩 6칸 더 갔으니 소수 셋째 자리에 6을 써요.',
    '1.26 kg': '소수점 위치를 살펴봐요! 화살표는 0.12 kg과 0.13 kg 사이에 있어요.'
  };

  function render() {
    statusBar.replaceChildren(
      make('span', '', '보조 주문: 금빛 반짝이 안료 병의 정밀 저울 눈금 읽기'),
      make('span', 'ps-badge', `살펴본 칸: 0.12 kg에서 +${inspectedTick}칸 (${(0.12 + inspectedTick * 0.001).toFixed(3)} kg)`)
    );

    svgMount.replaceChildren();
    const svg = svgEl('svg', { viewBox: '0 0 580 185', class: 'ps-ruler-svg', role: 'img', 'aria-label': '0.12 킬로그램에서 0.13 킬로그램 사이 천분의 일 확대 눈금' }, svgMount);

    svgEl('rect', { x: 40, y: 18, width: 500, height: 18, rx: 5, fill: '#f3ede0', stroke: '#8c7a5b', 'stroke-width': 1.5 }, svg);
    for (let i = 0; i <= 10; i++) {
      const x = 40 + i * 50;
      svgEl('line', { x1: x, y1: 15, x2: x, y2: 39, stroke: '#4a3f2f', 'stroke-width': i % 5 === 0 ? 2 : 1.2 }, svg);
      if (i === 0 || i === 2 || i === 3 || i === 5 || i === 10) {
        const t = svgEl('text', { x, y: 12, 'text-anchor': 'middle', 'font-size': '11', 'font-weight': '700', fill: '#4a3f2f' }, svg);
        t.textContent = (0.10 + i * 0.01).toFixed(2) + (i === 10 ? ' kg' : '');
      }
    }
    svgEl('rect', { x: 140, y: 16, width: 50, height: 22, rx: 3, fill: '#f4b94255', stroke: '#d17b19', 'stroke-width': 2 }, svg);
    svgEl('path', { d: 'M140 38 L52 84 M190 38 L528 84', stroke: '#d17b19', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }, svg);

    svgEl('rect', { x: 42, y: 84, width: 496, height: 64, rx: 12, fill: '#fffdf7', stroke: '#d17b19', 'stroke-width': 2.5 }, svg);
    for (let k = 0; k <= 10; k++) {
      const x = 62 + k * 45.6;
      const major = k === 0 || k === 5 || k === 10;
      svgEl('line', {
        x1: x,
        y1: 92,
        x2: x,
        y2: major ? 126 : 116,
        stroke: k === 6 ? '#c84b24' : '#2f4b3c',
        'stroke-width': major || k === 6 ? 2.6 : 1.5
      }, svg);
      if (k === 0 || k === 5 || k === 10) {
        const lbl = svgEl('text', { x, y: 141, 'text-anchor': 'middle', 'font-size': '12.5', 'font-weight': '800', fill: '#2f4b3c' }, svg);
        lbl.textContent = (0.12 + k * 0.001).toFixed(k === 5 ? 3 : 2) + ' kg';
      }
      const hit = svgEl('rect', { x: x - 18, y: 86, width: 36, height: 58, fill: 'transparent', style: 'cursor:pointer' }, svg);
      hit.addEventListener('click', () => {
        inspectedTick = k;
        ui.keep({ inspectedTick, answer, done: graded });
        render();
      });
    }

    const ix = 62 + inspectedTick * 45.6;
    svgEl('circle', { cx: ix, cy: 104, r: 6, fill: '#3a82df', opacity: '0.35' }, svg);

    const targetX = 62 + 6 * 45.6;
    svgEl('polygon', { points: `${targetX},90 ${targetX - 9},72 ${targetX + 9},72`, fill: '#d14328' }, svg);
    const ptrLbl = svgEl('text', { x: targetX, y: 67, 'text-anchor': 'middle', 'font-size': '12.5', 'font-weight': '800', fill: '#b8351c' }, svg);
    ptrLbl.textContent = '안료 눈금 ▼';

    const note = svgEl('text', { x: 290, y: 172, 'text-anchor': 'middle', 'font-size': '12.5', 'font-weight': '700', fill: '#5b4d36' }, svg);
    note.textContent = '확대 눈금 한 칸 = 0.001 kg (1 g) · 눈금을 눌러 칸 수를 세어 볼 수 있어요';

    for (const b of ansRow.querySelectorAll('button[data-fine]')) {
      b.setAttribute('aria-pressed', String(b.dataset.fine === answer));
    }
  }

  ansRow.append(make('b', '', '안료의 무게:'));
  for (const v of ['0.126 kg', '0.16 kg', '0.1206 kg', '1.26 kg']) {
    const bt = button(v, () => {
      answer = v;
      graded = false;
      ui.keep({ inspectedTick, answer, done: false });
      render();
      ui.say(`${v}을 골랐어요. 「정밀 눈금 확인」을 눌러 채점해요.`);
    });
    bt.dataset.fine = v;
    bt.setAttribute('aria-pressed', String(answer === v));
    ansRow.append(bt);
  }
  const checkFineBtn = button('정밀 눈금 확인', () => {
    if (!answer) {
      ui.say('먼저 안료의 무게를 골라요.');
      return;
    }
    if (answer === '0.126 kg') {
      graded = true;
      ui.keep({ inspectedTick, answer, done: true });
      render();
      ui.done(rightText);
    } else {
      graded = false;
      ui.keep({ inspectedTick, answer, done: false });
      render();
      ui.say(WHY[answer] + ' 확대 눈금을 다시 세어 봐요.');
    }
  });
  checkFineBtn.className = 'check-btn';
  ansRow.append(checkFineBtn);

  render();
  if (graded) {
    ui.done(rightText);
  } else {
    ui.say('0.12 kg과 0.13 kg 사이 확대 눈금에서 화살표가 가리키는 무게를 골라 「정밀 눈금 확인」을 눌러요.');
  }
}

function result(work) {
  const w0 = work[0] || {}, w1 = work[1] || {}, w2 = work[2] || {}, w3 = work[3] || {};
  const left = validTriple(w1.left) ? w1.left : null;
  const right = validTriple(w1.right) ? w1.right : null;
  if (!left || !right) return null;
  return {
    grams: w0.grams,
    unit: w0.orderUnit,
    orderHund: hund(right),
    remainHund: hund(left),
    orderPieces: right,
    remainPieces: left,
    remainPick: w1.remainPick,
    mixHund: w2.redIn && w2.blueIn && w2.answer === '0.61 kg' ? MIX_SUM_HUND : 0,
    fineThousandths: w3.answer === '0.126 kg' ? FINE_THOUS : 0
  };
}

function check(r) {
  return !!r
    && r.grams === 350
    && r.unit === 'kg'
    && r.orderHund === ORDER_HUND
    && r.remainHund === REMAIN_HUND
    && r.orderHund + r.remainHund === TOTAL_HUND
    && r.remainPick === '0.85 kg'
    && r.mixHund === MIX_SUM_HUND
    && r.fineThousandths === FINE_THOUS;
}

// Draws the signboard & card from the student's actual measured amounts (0.35 kg, 0.85 kg, 0.61 kg, 0.126 kg).
function draw(r) {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 460;
  const x = c.getContext('2d');

  const paper = x.createLinearGradient(0, 0, 130, c.height);
  paper.addColorStop(0, '#fff7e7');
  paper.addColorStop(1, '#ead3ae');
  x.fillStyle = paper;
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#835837';
  x.lineWidth = 10;
  x.strokeRect(8, 8, c.width - 16, c.height - 16);
  x.strokeStyle = '#ddbb8b';
  x.lineWidth = 2;
  x.strokeRect(15, 15, c.width - 30, c.height - 30);

  x.fillStyle = '#2d5341';
  x.font = 'bold 28px "Malgun Gothic", sans-serif';
  x.textAlign = 'center';
  x.fillText('동동이의 물감 저울 · 전시 눈금표', 360, 48);

  function drawTub(cx, title, hd, maxHd, fillCol, lineCol, subLabel) {
    const w = 132, h = 236, top = 96, bot = top + h, left = cx - w / 2;
    x.fillStyle = '#384c3f';
    x.font = 'bold 20px "Malgun Gothic", sans-serif';
    x.fillText(title, cx, 82);

    const glass = x.createLinearGradient(left, 0, left + w, 0);
    glass.addColorStop(0, '#a7bec8');
    glass.addColorStop(.2, '#f8faf3');
    glass.addColorStop(.78, '#e3edf1');
    glass.addColorStop(1, '#a7bec8');
    x.fillStyle = glass;
    x.strokeStyle = '#536e85';
    x.lineWidth = 4;
    x.beginPath();
    x.roundRect(left, top, w, h, 12);
    x.fill();
    x.stroke();

    const ratio = Math.max(0, Math.min(1, hd / maxHd));
    const fy = bot - ratio * (h - 8);
    x.save();
    x.beginPath();
    x.roundRect(left + 3, top + 3, w - 6, h - 6, 9);
    x.clip();
    const pigment = x.createLinearGradient(left, 0, left + w, 0);
    pigment.addColorStop(0, '#384665');
    pigment.addColorStop(.2, fillCol);
    pigment.addColorStop(.76, fillCol);
    pigment.addColorStop(1, '#384665');
    x.fillStyle = pigment;
    x.fillRect(left + 4, fy, w - 8, bot - fy - 3);
    x.fillStyle = '#ffffff70';
    x.fillRect(left + 34, top + 13, 4, h - 28);
    x.fillRect(left + w - 15, top + 18, 3, h - 37);
    x.restore();

    x.textAlign = 'right';
    x.font = 'bold 13px sans-serif';
    for (let v = 0; v <= maxHd; v += 10) {
      const ty = bot - (v / maxHd) * (h - 8) - 3;
      const major = v % 30 === 0 || v === maxHd;
      x.strokeStyle = '#334d63';
      x.lineWidth = major ? 2.4 : 1.2;
      x.beginPath();
      x.moveTo(left, ty);
      x.lineTo(left + (major ? 22 : 12), ty);
      x.stroke();
      if (major) {
        x.fillStyle = '#3c4e5c';
        x.fillText((v / 100).toFixed(1), left - 6, ty + 4);
      }
    }

    x.strokeStyle = lineCol;
    x.lineWidth = 4;
    x.setLineDash([8, 5]);
    x.beginPath();
    x.moveTo(left - 8, fy);
    x.lineTo(left + w + 8, fy);
    x.stroke();
    x.setLineDash([]);

    x.textAlign = 'center';
    x.fillStyle = lineCol;
    x.font = 'bold 21px "Malgun Gothic", sans-serif';
    x.fillText(`${(hd / 100).toFixed(2)} kg`, cx, bot + 32);
    x.fillStyle = '#5b4d38';
    x.font = 'bold 16px "Malgun Gothic", sans-serif';
    x.fillText(subLabel, cx, bot + 56);
  }

  drawTub(150, '동동이 주문 통', r.orderHund, 120, '#3785e8', '#c85817', `(${r.orderHund * 10} g 덜어 냄)`);
  drawTub(375, '창고에 남은 통', r.remainHund, 120, '#3785e8', '#2a7b4c', `(${r.remainHund * 10} g 남음)`);
  drawTub(585, '보라 배합 통', r.mixHund, 120, '#7d4fd1', '#6134ad', `안료 ${(r.fineThousandths / 1000).toFixed(3)} kg`);

  x.fillStyle = '#5b4a33';
  x.font = 'bold 18px "Malgun Gothic", sans-serif';
  x.fillText(`합계 보존: ${(r.orderHund / 100).toFixed(2)} kg + ${(r.remainHund / 100).toFixed(2)} kg = 1.20 kg (1200 g)`, 360, 428);

  return {
    face: c,
    card: c,
    ratios: {
      order: r.orderHund / 120,
      remain: r.remainHund / 120,
      mix: r.mixHund / 120
    }
  };
}

export default {
  key: 'dotori-choroki-paint-scale:v1',
  unit: '4-2 소수의 덧셈과 뺄셈',
  title: '동동이의 물감 저울',
  resident: '동동이',
  portrait: 'assets/badge-dongdong.webp',
  home: 'r1',
  homeName: '동동이의 물감방 앞',
  homeApproach: [2.9, 2.4],
  workApproach: [1.1, 0],
  object: '빈 물감 주문 통과 창고 통',
  risk: '1.20 kg 창고 통에서 파란 물감 0.35 kg(350 g)을 정확히 덜어야 해요.',
  objectArt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true"><rect x="16" y="24" width="38" height="68" rx="6" fill="#edf5fc" stroke="#4d6b88" stroke-width="3"/><rect x="19" y="42" width="32" height="47" rx="4" fill="#3a86e8"/><rect x="66" y="34" width="38" height="58" rx="6" fill="#edf5fc" stroke="#4d6b88" stroke-width="3"/><line x1="63" y1="68" x2="107" y2="68" stroke="#d86b1c" stroke-width="3" stroke-dasharray="5 3"/><rect x="10" y="95" width="100" height="10" rx="4" fill="#9a7b52"/></svg>',
  request: '파란 물감 0.35 kg만 빈 주문 통에 덜어 줄래?',
  chorokiLine: '단위를 똑같이 맞추고 물감추를 저울에 옮겨 덜어 볼게!',
  workTitle: '물감 저울로 주문을 맞춰요',
  workPlace: '물감 저울 작업대',
  sealButton: '물감 통 눈금 완성',
  sealed: '주문 통 0.35 kg(350 g)과 남은 통 0.85 kg(850 g), 보라 배합 0.61 kg까지 정확히 맞췄어요.',
  steps: [
    { title: '0.35 kg은 몇 g일까요?', run: unitStep },
    { title: '물감추를 집어 저울에 놓아 0.35 kg을 덜고 남은 양을 확인해요', run: weighStep },
    { title: '별도 주문: 0.34 kg과 0.27 kg을 합쳐 0.61 kg을 만들어요', run: mixStep },
    { title: '보조 주문: 천분의 일 눈금을 확대해 읽어요', run: fineScaleStep }
  ],
  showTitle: '강가 전시대에 물감 통을 나란히 놓아요',
  helper: {
    name: '포리',
    portrait: 'assets/badge-pori.webp',
    line: '덜어 낸 0.35 kg 통이랑 남은 0.85 kg 통의 눈금선이 한눈에 딱 보여!'
  },
  reply: '주문 통의 0.35 kg 표시선도 꼭 맞고 창고에 0.85 kg이 남았네! 이제 강가 그림을 칠할 수 있어.',
  chorokiReply: '같은 단위로 맞추고 작은 단위로 바꿔서 더하고 빼니까 정확했어!',
  doneTitle: '동동이의 물감 통이 강가에 전시됐어요',
  resultAlt: '동동이 주문 통 0.35 kg과 창고 남은 통 0.85 kg, 보라 배합 통 0.61 kg 전시 눈금표',
  notes: [
    '1 kg = 1000 g이므로 0.35 kg은 350 g과 같아요. 저울로 잴 때는 같은 단위로 맞춰요.',
    '1.20 - 0.35를 계산할 때는 1을 0.1 열 개로, 0.1을 0.01 열 개로 바꿔 같은 자리끼리 빼요. (1.20 - 0.35 = 0.85)',
    '단위를 작은 단위 열 개로 바꿔도 두 저울에 놓인 전체 양(1.20 kg)은 변하지 않아요.',
    '0.34 + 0.27처럼 같은 자리끼리 더할 때 0.01이 10개 모이면 0.1 자리로 1 받아올려 0.61이 돼요.',
    '0.01을 똑같이 10칸으로 나눈 한 칸은 0.001이에요. 0.12에서 0.001씩 6칸 더 가면 0.126이에요.'
  ],
  exhibitKind: 'paint-scale',
  exhibitSpot: [7.65, 15.85],
  result,
  check,
  draw,
  landscape: PAINT_SCALE_SPOT
};
