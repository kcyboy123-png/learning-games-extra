// 포롱이의 노을 그림자극 · 각도 편 (4-1 ② 각도)
// 자체 기하 좌표 사용 (출판사 문장·도판 무사용)
import {SHADOW_THEATER_SPOT} from './landscape-props.mjs';
import {board, dist} from './board.mjs';
import {button, make} from './choroki.mjs';
import {ANGLE_KEY, TINTS, validAngleResult} from './stage-store.mjs';
import {drawStageTextures} from './performance.mjs';

const DEG = Math.PI / 180;
const rayPt = ([vx, vy], r, deg) => [vx + r * Math.cos(deg * DEG), vy - r * Math.sin(deg * DEG)];

function sectorPath([vx, vy], r, degA, degB) {
 const [x1, y1] = rayPt([vx, vy], r, degA);
 const [x2, y2] = rayPt([vx, vy], r, degB);
 const large = Math.abs(degB - degA) > 180 ? 1 : 0;
 return `M ${vx} ${vy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 0 ${x2} ${y2} Z`;
}

function arcPath([vx, vy], r, degA, degB) {
 const [x1, y1] = rayPt([vx, vy], r, degA);
 const [x2, y2] = rayPt([vx, vy], r, degB);
 const large = Math.abs(degB - degA) > 180 ? 1 : 0;
 return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 0 ${x2} ${y2}`;
}

function drawProtractor(b, parent, cx, cy, rotDeg = 0, R = 3.5) {
 const g = b.el('g', { transform: `translate(${cx} ${cy}) rotate(${rotDeg})` }, parent);
 const bodyD = `M ${-R} 0 A ${R} ${R} 0 0 1 ${R} 0 L ${R} 0.28 L ${-R} 0.28 Z`;
 const body = b.el('path', { d: bodyD, class: 'protractor-body' }, g);

 // Inner cutout semicircle outline
 b.el('path', { d: `M -0.55 0 A 0.55 0.55 0 0 1 0.55 0`, fill: 'none', stroke: '#7b93a4', 'stroke-width': 0.03 }, g);
 // Baseline (밑금)
 b.el('line', { x1: -R + 0.12, y1: 0, x2: R - 0.12, y2: 0, class: 'protractor-baseline' }, g);

 for (let d = 0; d <= 180; d += 5) {
  const major = d % 10 === 0;
  const rOut = R - 0.04;
  const rIn = major ? R - 0.30 : R - 0.17;
  const rad = d * DEG;
  const c = Math.cos(rad), s = -Math.sin(rad);
  b.el('line', {
   x1: c * rIn, y1: s * rIn, x2: c * rOut, y2: s * rOut,
   class: major ? 'protractor-tick major' : 'protractor-tick'
  }, g);

  if (d % 30 === 0 || d === 60 || d === 110 || d === 70 || d === 120) {
   const baseLift = (d === 0 || d === 180) ? -0.15 : 0.09;
   // Inner scale: 0 at right (+x), increasing CCW
   const ri = R - 0.44;
   const tIn = b.el('text', { x: c * ri, y: s * ri + baseLift, class: 'protractor-num inner' }, g);
   tIn.textContent = String(d);
   // Outer scale: 0 at left (-x), increasing CW (value = 180 - d)
   if (d !== 90) {
    const ro = R - 0.96;
    const tOut = b.el('text', { x: c * ro, y: s * ro + baseLift, class: 'protractor-num outer' }, g);
    tOut.textContent = String(180 - d);
   }
  }
 }
 // Protractor center mark (각도기의 중심)
 b.el('circle', { cx: 0, cy: 0, r: 0.13, class: 'protractor-center' }, g);
 b.el('line', { x1: -0.22, y1: 0, x2: 0.22, y2: 0, class: 'protractor-baseline' }, g);
 b.el('line', { x1: 0, y1: -0.24, x2: 0, y2: 0.16, class: 'protractor-baseline' }, g);
 return { group: g, body };
}

// --- Step 1: Compare spotlight openings from the same vertex (변의 길이 오개념 방지) ---
const COMPARE_SPOTS = [
 { id: '가', vx: 2.0, vy: 5.5, len: 3.1, deg: 35, why: '빛줄기 길이는 가장 길지만, 두 빛줄기가 벌어진 정도는 가장 작아요.' },
 { id: '나', vx: 6.0, vy: 5.5, len: 1.9, deg: 75, ok: true },
 { id: '다', vx: 9.25, vy: 5.5, len: 2.5, deg: 50, why: '가 조명보다는 넓지만 나 조명만큼 크게 벌어지지는 않았어요.' }
];

function compareStep(ui) {
 const b = board(ui.stage, 12, 7, { grid: 0, label: '같은 꼭짓점에서 벌어진 세 조명 가, 나, 다' });
 b.el('rect', { x: 0.2, y: 0.2, width: 11.6, height: 6.6, rx: 0.3, class: 'stage-frame' });
 const g = b.layer(), row = make('div', 'papers');
 let pick = ['가', '나', '다'].includes(ui.saved.pick) ? ui.saved.pick : null;
 const right = '맞아요! 각의 크기는 빛줄기(변)의 길이가 아니라 두 변이 같은 꼭짓점에서 벌어진 정도예요.';

 const render = () => {
  g.replaceChildren();
  for (const s of COMPARE_SPOTS) {
   const V = [s.vx, s.vy];
   const spot = b.el('g', { class: 'spot-option', 'data-spot': s.id, cursor: 'pointer' }, g);
   const active = pick === s.id;
   b.el('path', {
    d: sectorPath(V, s.len, 15, 15 + s.deg),
    fill: active ? (s.ok ? '#8fd19ebb' : '#f4a393bb') : '#ffc67077',
    stroke: active ? '#fff3d1' : 'none', 'stroke-width': .08
   }, spot);
   for (const a of [15, 15 + s.deg]) {
    const [ex, ey] = rayPt(V, s.len, a);
    b.el('line', { x1: V[0], y1: V[1], x2: ex, y2: ey, class: 'ray' }, spot);
   }
   b.el('circle', { cx: V[0], cy: V[1], r: .29, class: 'lamp-rim', 'pointer-events':'none' }, spot);
   b.el('path', { d: arcPath(V, 0.72, 15, 15 + s.deg), class: active && !s.ok ? 'arc-guide bad' : 'arc-guide' }, spot);
   b.el('circle', { cx: V[0], cy: V[1], r: 0.14, class: 'vertex' }, spot);
   b.text(V[0] + 0.9, V[1] + 0.85, s.id + ' 조명', 'tag big', spot);
   b.el('rect', { x: V[0] - .22, y: V[1] - 2.8, width: 2.85, height: 4, fill: 'transparent' }, spot);
   spot.addEventListener('click', () => choose(s.id));
  }
 };

 const choose = id => {
  pick = id;
  ui.keep({ pick });
  render();
  for (const btn of row.children) btn.setAttribute('aria-pressed', btn.dataset.id === id);
  const s = COMPARE_SPOTS.find(x => x.id === id);
  if (s.ok) ui.done(right);
  else ui.warn(`${id} 조명: ${s.why} 두 빛줄기가 가장 크게 벌어진 조명을 골라요.`);
 };

 for (const s of COMPARE_SPOTS) {
  const bt = button(s.id + ' 조명', () => choose(s.id));
  bt.dataset.id = s.id;
  bt.setAttribute('aria-pressed', 'false');
  row.append(bt);
 }
 ui.controls.append(row);
 ui.say('두 빛줄기 사이가 가장 넓은 조명을 눌러요.');
 render();
 if (pick) choose(pick);
}

// --- Step 2: Align protractor center & baseline, then read 60° (with 120° opposite-scale recovery!) ---
function measure60Step(ui) {
 const V = [4.3, 5.8], TARGET_DEG = 60, RAY_LEN = 4.2;
 const b = board(ui.stage, 12, 7.2, { grid: 0.5, label: '60도로 벌어진 두 조명 줄기와 움직이는 각도기' });
 const rayLayer = b.layer(), proLayer = b.layer(), guideLayer = b.layer();

 // Draw the two actual spotlight rays permanently so they ALWAYS stay visible on wrong reading!
 b.el('path', { d: sectorPath(V, RAY_LEN, 0, TARGET_DEG), class: 'beam-cone' }, rayLayer);
 const [bx, by] = rayPt(V, RAY_LEN, 0);
 const [ux, uy] = rayPt(V, RAY_LEN, TARGET_DEG);
 b.el('line', { x1: V[0], y1: V[1], x2: bx, y2: by, class: 'ray' }, rayLayer);
 b.el('line', { x1: V[0], y1: V[1], x2: ux, y2: uy, class: 'ray' }, rayLayer);
 b.el('circle', { cx: V[0], cy: V[1], r: 0.15, class: 'vertex' }, rayLayer);
 b.text(V[0], V[1] + 0.74, '꼭짓점', 'tag', rayLayer);
 b.text(bx - 0.35, by + 0.74, '밑변 조명', 'tag', rayLayer);

 let px = Number.isFinite(ui.saved.px) ? ui.saved.px : 7.2;
 let py = Number.isFinite(ui.saved.py) ? ui.saved.py : 4.2;
 let rot = Number.isFinite(ui.saved.rot) ? ui.saved.rot : -15;
 let reading = Number.isFinite(ui.saved.reading) ? ui.saved.reading : null;
 let oppositeHint = false;

 const isCenterAligned = () => Math.hypot(px - V[0], py - V[1]) <= 0.35;
 const isBaseAligned = () => Math.abs(rot) <= 2;
 const isAligned = () => isCenterAligned() && isBaseAligned();

 const statusBadge = make('span', 'reading');
 const alignRow = make('div', 'papers');
 const readRow = make('div', 'papers');

 let dragging = false, dragOffset = [0, 0], prevPos = [px, py];

 const render = () => {
  proLayer.replaceChildren();
  guideLayer.replaceChildren();

  if (oppositeHint && isAligned()) {
   // Highlight the right-side 0 scale up to 60° while keeping the two actual rays clear!
   b.el('path', { d: arcPath(V, 2.35, 0, 60), class: 'arc-guide' }, guideLayer);
   b.text(V[0] + 4.85, V[1] - 0.36, '오른쪽 0부터 ↑', 'tag good', guideLayer);
  }

  drawProtractor(b, proLayer, px, py, rot, 3.6);
  statusBadge.textContent = isAligned()
   ? '✓ 중심·밑금 맞춤 완료'
   : (!isCenterAligned() ? '각도기 중심을 꼭짓점으로 끌어오세요' : '밑금을 아래 조명 줄기에 맞춰요');
 };

 const releaseSvg = e => { try { if (b.svg.hasPointerCapture?.(e.pointerId)) b.svg.releasePointerCapture(e.pointerId); } catch {} };
 b.svg.addEventListener('pointerdown', e => {
  const q = b.at(e);
  if (Math.hypot(q[0] - px, q[1] - py) <= 3.8) {
   e.preventDefault();
   prevPos = [px, py];
   dragging = true;
   dragOffset = [px - q[0], py - q[1]];
   b.svg.setPointerCapture(e.pointerId);
  }
 });
 b.svg.addEventListener('pointermove', e => {
  if (!dragging) return;
  const q = b.at(e);
  px = Math.max(1.5, Math.min(10.5, q[0] + dragOffset[0]));
  py = Math.max(1.8, Math.min(6.6, q[1] + dragOffset[1]));
  if (Math.hypot(px - V[0], py - V[1]) < 0.55) { px = V[0]; py = V[1]; }
  render();
 });
 b.svg.addEventListener('pointerup', e => {
  releaseSvg(e);
  if (!dragging) return;
  dragging = false;
  ui.keep({ px, py, rot });
  if (isAligned()) ui.say('중심과 밑금이 꼭 맞았어요! 밑금이 닿은 0 눈금부터 따라가 각도를 읽어요.');
  else if (isCenterAligned()) ui.say('중심은 맞았어요! 이제 「밑금 반듯하게 맞추기」나 회전 버튼으로 밑금을 아래 조명에 포개요.');
 });
 b.svg.addEventListener('pointercancel', e => {
  releaseSvg(e);
  if (!dragging) return;
  dragging = false;
  [px, py] = prevPos;
  render();
 });

 const rotLeft = button('↺ 5° 돌리기', () => { rot = Math.max(-45, rot - 5); ui.keep({ px, py, rot }); render(); });
 const rotRight = button('↻ 5° 돌리기', () => { rot = Math.min(45, rot + 5); ui.keep({ px, py, rot }); render(); });
 const snapBtn = button('중심·밑금 맞추기', () => {
  px = V[0]; py = V[1]; rot = 0;
  ui.keep({ px, py, rot });
  render();
  ui.say('각도기의 중심을 꼭짓점에, 밑금을 아래 빛줄기에 맞췄어요! 이제 0에서 시작하는 눈금을 읽어요.');
 });
 alignRow.append(rotLeft, rotRight, snapBtn);

 const WHY = {
  30: '30°는 실제 위쪽 조명 줄기보다 절반밖에 올라가지 않은 눈금이에요. 위쪽 빛줄기가 지나는 눈금을 다시 봐요.',
  120: '반대쪽(왼쪽) 0에서 시작한 안쪽 눈금 120°를 읽었어요! 실제 조명 두 줄을 그대로 두었으니, 밑금이 닿은 오른쪽 0 눈금(빨간 숫자)부터 따라 올라가 다시 재어 봐요.',
  150: '150°는 직각(90°)보다 훨씬 큰 둔각이에요. 두 빛줄기는 직각보다 작게 벌어져 있어요.'
 };

 const pickDeg = deg => {
  if (!isCenterAligned()) {
   ui.warn('먼저 각도기를 끌어 각도기의 중심(빨간 점)을 두 빛줄기가 만나는 꼭짓점에 맞춰요.');
   return;
  }
  if (!isBaseAligned()) {
   ui.warn('먼저 각도기의 밑금을 아래쪽 빛줄기에 반듯하게 포개어 맞춰요.');
   return;
  }
  reading = deg;
  ui.keep({ px, py, rot, reading });
  for (const bt of readRow.children) bt.setAttribute('aria-pressed', Number(bt.dataset.deg) === deg);
  if (deg === 60) {
   oppositeHint = true;
   render();
   ui.done('60°를 정확히 읽었어요! 각도기의 중심과 밑금을 맞추고 밑금 쪽 0 눈금부터 읽으면 돼요.');
  } else {
   if (deg === 120) oppositeHint = true;
   render();
   ui.warn(WHY[deg]);
  }
 };

 for (const d of [30, 60, 120, 150]) {
  const bt = button(`${d}°`, () => pickDeg(d));
  bt.dataset.deg = String(d);
  bt.setAttribute('aria-pressed', 'false');
  readRow.append(bt);
 }

 ui.controls.append(statusBadge, alignRow, readRow);
 ui.say('각도기를 끌어 꼭짓점과 밑금에 맞춘 뒤, 두 조명이 이루는 각도를 읽어 봐요.');
 render();
 if (reading !== null && isAligned()) pickDeg(reading);
}

// --- Step 3: Estimate first, then measure with protractor (110° obtuse angle) ---
function estimateMeasureStep(ui) {
 const V = [6.0, 5.9], TARGET = 110, R = 3.6;
 const b = board(ui.stage, 12, 7.2, { grid: 0.5, label: '어림한 뒤 각도기로 재어 확인하는 110도 조명' });
 const rayLayer = b.layer(), guideLayer = b.layer(), proLayer = b.layer();

 b.el('path', { d: sectorPath(V, R, 0, TARGET), class: 'beam-cone' }, rayLayer);
 const [bx, by] = rayPt(V, R, 0);
 const [ux, uy] = rayPt(V, R, TARGET);
 b.el('line', { x1: V[0], y1: V[1], x2: bx, y2: by, class: 'ray' }, rayLayer);
 b.el('line', { x1: V[0], y1: V[1], x2: ux, y2: uy, class: 'ray' }, rayLayer);
 b.el('circle', { cx: V[0], cy: V[1], r: 0.15, class: 'vertex' }, rayLayer);

 let est = Number.isFinite(ui.saved.est) ? ui.saved.est : null;
 let showProtractor = !!ui.saved.showProtractor;
 let measured = Number.isFinite(ui.saved.measured) ? ui.saved.measured : null;
 let showRightRef = false;

 const estRow = make('div', 'papers');
 const measureBtn = button('각도기 올려 실측하기', () => {
  showProtractor = true;
  ui.keep({ showProtractor: true });
  render();
  ui.say('각도기가 놓였어요! 오른쪽 밑금의 0 눈금에서 시작해 정확한 각도를 골라요.');
 }, true);
 const measRow = make('div', 'papers');

 const render = () => {
  guideLayer.replaceChildren();
  proLayer.replaceChildren();
  if (showRightRef) {
   const [rx, ry] = rayPt(V, 2.5, 90);
   b.el('line', { x1: V[0], y1: V[1], x2: rx, y2: ry, class: 'ray ghost' }, guideLayer);
   b.text(rx, ry - 0.25, '직각 90° 기준', 'tag accent', guideLayer);
  }
  if (showProtractor) {
   drawProtractor(b, proLayer, V[0], V[1], 0, 3.5);
  }
  measureBtn.hidden = !(est === 110 && !showProtractor);
  measRow.style.display = showProtractor ? 'flex' : 'none';
 };

 const pickEst = v => {
  est = v;
  ui.keep({ est });
  for (const bt of estRow.children) bt.setAttribute('aria-pressed', Number(bt.dataset.v) === v);
  if (v === 110) {
   showRightRef = true;
   render();
   ui.say('잘 어림했어요! 직각(90°)보다 조금 더 넓게 벌어진 둔각이에요. 이제 「각도기 올려 실측하기」를 눌러 확인해요.');
  } else if (v === 70) {
   showRightRef = true;
   render();
   ui.warn('점선으로 표시한 직각(90°)과 비교해 봐요! 직각보다 더 넓게 벌어져 있으니 90°보다 큰 각으로 어림해요.');
  } else {
   showRightRef = true;
   render();
   ui.warn('150°는 반 바퀴(180°)에 아주 가까운 각이에요. 직각(90°)보다 조금 더 벌어진 각을 골라 봐요.');
  }
 };

 for (const v of [70, 110, 150]) {
  const bt = button(`어림: 약 ${v}°`, () => pickEst(v));
  bt.dataset.v = String(v);
  bt.setAttribute('aria-pressed', 'false');
  estRow.append(bt);
 }

 const pickMeas = v => {
  measured = v;
  ui.keep({ measured });
  for (const bt of measRow.children) bt.setAttribute('aria-pressed', Number(bt.dataset.v) === v);
  if (v === 110) {
   ui.done('어림한 약 110°와 실측값 110°가 딱 맞았어요!');
  } else if (v === 70) {
   ui.warn('70°는 반대쪽(왼쪽) 0에서 읽은 눈금이에요! 오른쪽 밑금의 0 눈금에서 직각(90°)을 지나 읽으면 몇 도일까요?');
  } else {
   ui.warn('위쪽 빛줄기가 90°와 120° 사이 어느 눈금을 정확히 지나는지 다시 읽어 봐요.');
  }
 };

 for (const v of [70, 100, 110, 130]) {
  const bt = button(`실측: ${v}°`, () => pickMeas(v));
  bt.dataset.v = String(v);
  bt.setAttribute('aria-pressed', 'false');
  measRow.append(bt);
 }

 ui.controls.append(estRow, measureBtn, measRow);
 ui.say('먼저 각도기 없이 눈으로 어림해 본 다음, 각도기로 재어 확인해요.');
 render();
 if (est !== null) pickEst(est);
 if (showProtractor && measured !== null) pickMeas(measured);
}

// --- Step 4: Combine two spotlight rotations (45° + 35° = 80°) ---
function sumAnglesStep(ui) {
 const V = [3.6, 5.9], FIRST = 45, ADD = 35, TOTAL = 80, R = 4.0;
 const b = board(ui.stage, 12, 7.2, { grid: 0.5, label: '45도에서 35도를 더 돌린 두 각의 합' });
 const g = b.layer();

 let extra = Number.isFinite(ui.saved.extra) ? ui.saved.extra : 15;
 let sumPick = Number.isFinite(ui.saved.sumPick) ? ui.saved.sumPick : null;
 let dragging = false;

 const badge = make('span', 'reading');
 const nudgeRow = make('div', 'papers');
 const ansRow = make('div', 'papers');

 const render = () => {
  g.replaceChildren();
  const curTotal = FIRST + extra;
  // First 45° beam
  b.el('path', { d: sectorPath(V, R, 0, FIRST), fill: '#ffb85c66' }, g);
  // Second added rotation beam
  b.el('path', { d: sectorPath(V, R, FIRST, curTotal), fill: extra === ADD ? '#7ec8a077' : '#7eb0e866' }, g);

  const [p0x, p0y] = rayPt(V, R, 0);
  const [p1x, p1y] = rayPt(V, R, FIRST);
  const [p2x, p2y] = rayPt(V, R, curTotal);

  b.el('line', { x1: V[0], y1: V[1], x2: p0x, y2: p0y, class: 'ray' }, g);
  b.el('line', { x1: V[0], y1: V[1], x2: p1x, y2: p1y, class: 'ray ghost' }, g);
  b.el('line', { x1: V[0], y1: V[1], x2: p2x, y2: p2y, class: 'ray sec' }, g);
  b.el('circle', { cx: V[0], cy: V[1], r: 0.15, class: 'vertex' }, g);
  b.el('circle', { cx: p2x, cy: p2y, r: 0.34, class: 'handle-knob active' }, g);

  const [m1x, m1y] = rayPt(V, 2.0, FIRST / 2);
  const [m2x, m2y] = rayPt(V, 2.3, FIRST + extra / 2);
  b.text(m1x, m1y + 0.12, '45°', 'tag', g);
  b.text(m2x, m2y + 0.12, `+${extra}°`, 'tag accent', g);

  badge.textContent = `처음 45° + 추가 ${extra}°`;
  ansRow.style.display = extra === ADD ? 'flex' : 'none';
 };

 const updateFromPointer = e => {
  const q = b.at(e);
  if (dist(q, V) < 0.4) return;
  const rawDeg = Math.atan2(V[1] - q[1], q[0] - V[0]) / DEG;
  const snapped = Math.round(rawDeg / 5) * 5;
  extra = Math.max(5, Math.min(75, snapped - FIRST));
  render();
 };

 let prevExtra = extra;
 const releaseSumSvg = e => { try { if (b.svg.hasPointerCapture?.(e.pointerId)) b.svg.releasePointerCapture(e.pointerId); } catch {} };
 b.svg.addEventListener('pointerdown', e => {
  e.preventDefault();
  prevExtra = extra;
  dragging = true;
  b.svg.setPointerCapture(e.pointerId);
  updateFromPointer(e);
 });
 b.svg.addEventListener('pointermove', e => { if (dragging) updateFromPointer(e); });
 b.svg.addEventListener('pointerup', e => {
  releaseSumSvg(e);
  if (!dragging) return;
  dragging = false;
  ui.keep({ extra });
  if (extra === ADD) ui.say('35°만큼 더 돌렸어요! 이제 전체 벌어진 각의 합을 골라요.');
  else ui.warn(`지금은 +${extra}° 돌렸어요. +35°가 되도록 손잡이를 끌거나 버튼으로 맞춰요.`);
 });
 b.svg.addEventListener('pointercancel', e => {
  releaseSumSvg(e);
  if (!dragging) return;
  dragging = false;
  extra = prevExtra;
  render();
 });

 nudgeRow.append(
  button('추가 각 -5°', () => { extra = Math.max(5, extra - 5); ui.keep({ extra }); render(); if (extra === ADD) ui.say('35°만큼 더 돌렸어요! 아래에서 두 각의 합을 골라요.'); }),
  button('추가 각 +5°', () => { extra = Math.min(75, extra + 5); ui.keep({ extra }); render(); if (extra === ADD) ui.say('35°만큼 더 돌렸어요! 아래에서 두 각의 합을 골라요.'); })
 );

 const pickSum = v => {
  if (extra !== ADD) {
   ui.warn('먼저 조명을 +35°만큼 더 돌려 맞춰요.');
   return;
  }
  sumPick = v;
  ui.keep({ extra, sumPick });
  for (const bt of ansRow.children) bt.setAttribute('aria-pressed', Number(bt.dataset.v) === v);
  if (v === TOTAL) {
   ui.done('45° + 35° = 80°! 두 번 돌린 회전각을 합해 무대 조명을 넓혔어요.');
  } else if (v === 10) {
   ui.warn('10°는 두 각의 차(45° - 35°)예요. 같은 쪽으로 이어서 더 돌렸으니 두 각을 더해요.');
  } else {
   ui.warn('45°와 35°의 일의 자리(5 + 5 = 10)를 받아올림해 다시 더해 봐요.');
  }
 };

 for (const v of [10, 70, 80, 90]) {
  const bt = button(`합: ${v}°`, () => pickSum(v));
  bt.dataset.v = String(v);
  bt.setAttribute('aria-pressed', 'false');
  ansRow.append(bt);
 }

 ui.controls.append(badge, nudgeRow, ansRow);
 ui.say('처음 45° 조명에서 파란 손잡이를 끌어 35°만큼 더 돌린 뒤, 전체 각도를 구해요.');
 render();
 if (extra === ADD && sumPick !== null) pickSum(sumPick);
}

// --- Step 5: Student's own opening-show spotlight angle & tint (40°..130°) ---
function customShowBeamStep(ui) {
 const V = [2.8, 6.0], R = 4.6;
 const b = board(ui.stage, 12, 7.2, { grid: 0, label: '첫 공연에 쓸 나만의 노을 조명 각도와 빛깔 정하기' });
 b.el('rect', { x: 0.3, y: 0.3, width: 11.4, height: 6.6, rx: 0.3, class: 'stage-frame' });
 const g = b.layer();

 let beamAngle = Number.isFinite(ui.saved.beamAngle) ? ui.saved.beamAngle : 70;
 let tint = Object.hasOwn(TINTS, ui.saved.tint) ? ui.saved.tint : 'sunset';
 let confirmed = !!ui.saved.confirmed;
 let dragging = false;

 const badge = make('span', 'reading');
 const angleRow = make('div', 'papers');
 const tintRow = make('div', 'papers');

 const inRange = a => a >= 40 && a <= 130;

 const render = () => {
  g.replaceChildren();
  const tInfo = TINTS[tint];
  b.el('path', {
   d: sectorPath(V, R, 0, beamAngle),
   fill: tInfo.beam,
   'fill-opacity': inRange(beamAngle) ? 0.48 : 0.24
  }, g);
  drawProtractor(b, g, V[0], V[1], 0, 3.2);
  const [p0x, p0y] = rayPt(V, R, 0);
  const [p1x, p1y] = rayPt(V, R, beamAngle);
  b.el('line', { x1: V[0], y1: V[1], x2: p0x, y2: p0y, class: 'ray' }, g);
  b.el('line', { x1: V[0], y1: V[1], x2: p1x, y2: p1y, class: 'ray' }, g);
  b.el('circle', { cx: V[0], cy: V[1], r: 0.15, class: 'vertex' }, g);
  b.el('circle', { cx: p1x, cy: p1y, r: 0.34, class: 'handle-knob active' }, g);
  b.text(8.9, 1.3, '공연 막 안쪽 범위 (40°~130°)', 'tag', g);
  badge.textContent = `내 공연 조명: ${beamAngle}° · ${tInfo.name}`;
 };

 const evaluate = () => {
  ui.keep({ beamAngle, tint, confirmed: inRange(beamAngle) });
  if (!inRange(beamAngle)) {
   ui.warn(beamAngle < 40
    ? `${beamAngle}°는 너무 좁아서 주인공 새 그림자가 다 보이지 않아요. 40° 이상으로 넓혀요.`
    : `${beamAngle}°는 너무 넓어서 무대 장막 밖까지 비춰요. 130° 이하로 줄여요.`);
   return;
  }
  confirmed = true;
  ui.done(`${TINTS[tint].name} ${beamAngle}° 조명으로 첫 공연 무대를 준비했어요!`);
 };

 const moveHandle = e => {
  const q = b.at(e);
  if (dist(q, V) < 0.4) return;
  const raw = Math.atan2(V[1] - q[1], q[0] - V[0]) / DEG;
  beamAngle = Math.max(20, Math.min(155, Math.round(raw / 5) * 5));
  render();
 };

 let prevBeam = beamAngle;
 const releaseBeamSvg = e => { try { if (b.svg.hasPointerCapture?.(e.pointerId)) b.svg.releasePointerCapture(e.pointerId); } catch {} };
 b.svg.addEventListener('pointerdown', e => {
  e.preventDefault();
  prevBeam = beamAngle;
  dragging = true;
  b.svg.setPointerCapture(e.pointerId);
  moveHandle(e);
 });
 b.svg.addEventListener('pointermove', e => { if (dragging) moveHandle(e); });
 b.svg.addEventListener('pointerup', e => { releaseBeamSvg(e); if (!dragging) return; dragging = false; evaluate(); });
 b.svg.addEventListener('pointercancel', e => { releaseBeamSvg(e); if (!dragging) return; dragging = false; beamAngle = prevBeam; render(); });

 angleRow.append(
  button('각도 -10°', () => { beamAngle = Math.max(20, beamAngle - 10); render(); evaluate(); }),
  button('60° 맞추기', () => { beamAngle = 60; render(); evaluate(); }),
  button('90°(직각)', () => { beamAngle = 90; render(); evaluate(); }),
  button('각도 +10°', () => { beamAngle = Math.min(155, beamAngle + 10); render(); evaluate(); })
 );

 for (const [k, info] of Object.entries(TINTS)) {
  const bt = button(info.name, () => {
   tint = k;
   for (const x of tintRow.children) x.setAttribute('aria-pressed', x.dataset.k === k);
   render();
   evaluate();
  });
  bt.dataset.k = k;
  bt.setAttribute('aria-pressed', k === tint ? 'true' : 'false');
  tintRow.append(bt);
 }

 ui.controls.append(badge, angleRow, tintRow);
 ui.say('손잡이나 버튼으로 첫 공연에 비출 나만의 조명 각도(40°~130°)와 노을 빛깔을 정해요.');
 render();
 if (confirmed && inRange(beamAngle)) evaluate();
}

function result(work) {
 return {
  measured60: work[1]?.reading,
  measured110: work[2]?.measured,
  sumAngle: work[3]?.sumPick,
  beamAngle: work[4]?.beamAngle,
  tint: work[4]?.tint
 };
}

export default {
 part: 'angle',
 key: ANGLE_KEY,
 unit: '4-1 ② 각도',
 title: '포롱이의 노을 그림자극 · 각도 편',
 resident: '포롱이',
 portrait: 'assets/badge-porong.webp',
 home: 'r1',
 homeName: '포롱이의 무대 천막 앞',
 homeApproach: [1.4, 0],
 askArt: 'assets/theater-angle-request-v2.webp',
 object: '한 점에서 두 빛줄기가 벌어지는 노을 무대 조명',
 risk: '첫 장면을 비출 조명 각도가 아직 맞지 않았어요.',
 objectArt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true"><rect x="12" y="16" width="96" height="84" rx="10" fill="#3d2740" stroke="#8a6843" stroke-width="4"/><path d="M28 84 L96 84 A68 68 0 0 0 62 25 Z" fill="#ffb85c" opacity=".75"/><line x1="28" y1="84" x2="96" y2="84" stroke="#ffdf8e" stroke-width="4"/><line x1="28" y1="84" x2="62" y2="25" stroke="#ffdf8e" stroke-width="4"/><circle cx="28" cy="84" r="6" fill="#d9532f"/></svg>',
 request: '첫 장면이 잘 보이게 두 빛줄기가 벌어진 각을 맞춰 줄래?',
 chorokiLine: '각도기의 중심과 밑금을 꼭 맞춰서 무대 조명을 밝혀 볼게!',
 workTitle: '노을 무대 조명 각도를 맞춰요',
 workPlace: '그림자극 조명 작업대',
 sealButton: '조명 맞춰 첫 공연 열기',
 sealed: '내가 정한 노을 조명 각도와 빛깔로 그림자극 무대를 밝혔어요.',
 steps: [
  { title: '가장 크게 벌어진 조명을 골라요', run: compareStep },
  { title: '각도기의 중심과 밑금을 맞추고 각도를 읽어요', run: measure60Step },
  { title: '조명 각도를 어림한 뒤 각도기로 실측해요', run: estimateMeasureStep },
  { title: '두 번 돌린 조명 회전각을 합쳐요 (45° + 35°)', run: sumAnglesStep },
  { title: '첫 공연을 비출 나만의 조명 각도를 정해요', run: customShowBeamStep }
 ],
 showTitle: '내가 맞춘 노을 조명으로 첫 공연이 열려요',
 helper: { name: '포리', portrait: 'assets/badge-pori.webp', line: '우와, 초록이가 맞춘 각도대로 노을빛이 무대 한가운데를 환하게 비춰!' },
 reply: '네가 맞춘 각도 덕분에 첫 장면 조명이 꼭 들어맞았어! 이동 편도 마치면 새 인형까지 이어서 공연할 수 있어.',
 chorokiReply: '각도기 중심과 밑금을 맞추고 0 눈금부터 읽으니까 정확했어!',
 doneTitle: '포롱이의 노을 조명이 강가 무대를 밝혀요',
 resultAlt: '학생이 설정한 조명 각도로 빛나는 노을 그림자극 무대',
 notes: [
  '각의 크기는 변의 길이가 아니라 같은 꼭짓점에서 두 변이 벌어진 정도예요.',
  '각도기의 중심을 각의 꼭짓점에, 각도기의 밑금을 한 변에 꼭 맞춰요.',
  '각도기 밑금이 닿은 쪽의 0 눈금부터 시작해 다른 변이 만나는 눈금을 읽어요.',
  '직각(90°)을 기준으로 어림해 본 뒤 각도기로 재면 반대쪽 눈금 실수를 줄일 수 있어요.',
  '같은 방향으로 이어서 돌린 전체 각도는 두 회전각의 합과 같아요.'
 ],
 otherHref: 'motion.html',
 otherLabel: '이동 편(새 인형 옮기기) 이어서 하기 →',
 otherSwitchLabel: '이동 편(평면도형의 이동) 먼저 입장하기',
 exhibitKind: 'shadow-stage',
 exhibitSpot: [8.2, 16.2],
 landscape: SHADOW_THEATER_SPOT,
 result,
 check: validAngleResult,
 draw: r => drawStageTextures('angle', r)
};
