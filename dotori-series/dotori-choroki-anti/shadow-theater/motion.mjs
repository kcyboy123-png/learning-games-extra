// 포롱이의 노을 그림자극 · 이동 편 (4-1 ④ 평면도형의 이동)
// 비대칭 새 인형(부리 색 + 한쪽 날개 색), 끝점과 방향 동시 판정, 끌기(드래그)와 두 번 탭 동시 지원.
import {SHADOW_THEATER_SPOT} from './landscape-props.mjs';
import {board, poly} from './board.mjs';
import {button, make} from './choroki.mjs';
import {MOTION_KEY, PALETTES, validMotionResult} from './stage-store.mjs';
import {BIRD_PARTS, transformPt, drawStageTextures} from './performance.mjs';

const POSES = [
 { id: 'base',    label: '그대로(밀기 모양)' },
 { id: 'flipH',   label: '오른쪽·왼쪽 뒤집기' },
 { id: 'flipV',   label: '위·아래 뒤집기' },
 { id: 'cw90',    label: '시계 방향 90°' },
 { id: 'ccw90',   label: '반시계 방향 90°' },
 { id: 'turn180', label: '180° 돌리기' }
];

const SCALE = 0.72;

function drawBirdSVG(b, parent, [cx, cy], pose, paletteKey = 'coralMint', { ghost = false, verdict = '' } = {}) {
 const pal = PALETTES[paletteKey] || PALETTES.coralMint;
 const g = b.el('g', { class: ghost ? 'puppet-ghost' : 'puppet-group' }, parent);
 const mapPts = pts => poly(pts.map(p => {
  const [tx, ty] = transformPt(p, pose);
  return [cx + tx * SCALE, cy + ty * SCALE];
 }));
 const stroke = verdict === 'bad' ? '#d1452f' : verdict === 'good' ? '#287a4b' : '#241a21';
 const sw = verdict ? 0.09 : 0.06;
 const op = ghost ? 0.30 : 0.96;

 b.el('polygon', { points: mapPts(BIRD_PARTS.wing), fill: pal.wing, 'fill-opacity': op, stroke, 'stroke-width': sw }, g);
 b.el('polygon', { points: mapPts(BIRD_PARTS.body), fill: pal.body, 'fill-opacity': op, stroke, 'stroke-width': sw }, g);
 b.el('polygon', { points: mapPts(BIRD_PARTS.beak), fill: pal.beak, 'fill-opacity': op, stroke, 'stroke-width': sw }, g);
 const [ex, ey] = transformPt(BIRD_PARTS.eye, pose);
 b.el('circle', { cx: cx + ex * SCALE, cy: cy + ey * SCALE, r: 0.08, fill: '#fff8e7', opacity: op }, g);
 return g;
}

// Attaches both drag-and-drop AND double-tap grid placement to an SVG board (10 x 6)
function bindDragAndDoubleTap(b, getPos, onMove) {
 let dragging = false, moved = false, downAt = [0, 0], originPos = [0, 0];
 let lastTap = { time: 0, x: -99, y: -99 };

 const clampSnap = ([x, y]) => [
  Math.max(1, Math.min(9, Math.round(x))),
  Math.max(1, Math.min(5, Math.round(y)))
 ];
 const release = e => { try { if (b.svg.hasPointerCapture?.(e.pointerId)) b.svg.releasePointerCapture(e.pointerId); } catch {} };

 b.svg.addEventListener('pointerdown', e => {
  e.preventDefault();
  const q = b.at(e);
  downAt = q;
  moved = false;
  const cur = getPos();
  originPos = [...cur];
  if (Math.hypot(q[0] - cur[0], q[1] - cur[1]) <= 0.78) {
   dragging = true;
   b.svg.setPointerCapture(e.pointerId);
   return;
  }
  const snapped = clampSnap(q);
  const now = performance.now();
  if (now - lastTap.time <= 480 && lastTap.x === snapped[0] && lastTap.y === snapped[1]) {
   lastTap = { time: 0, x: -99, y: -99 };
   onMove(snapped, 'doubletap');
  } else {
   lastTap = { time: now, x: snapped[0], y: snapped[1] };
  }
 });

 b.svg.addEventListener('pointermove', e => {
  if (!dragging) return;
  const q = b.at(e);
  if (Math.hypot(q[0] - downAt[0], q[1] - downAt[1]) > 0.22) moved = true;
  if (moved) onMove(clampSnap(q), 'drag');
 });

 b.svg.addEventListener('pointerup', e => {
  release(e);
  if (!dragging) return;
  dragging = false;
  if (moved) {
   onMove(getPos(), 'dragend');
  } else {
   const snapped = clampSnap(b.at(e));
   const now = performance.now();
   if (now - lastTap.time <= 480 && lastTap.x === snapped[0] && lastTap.y === snapped[1]) {
    lastTap = { time: 0, x: -99, y: -99 };
    onMove(snapped, 'doubletap');
   } else {
    lastTap = { time: now, x: snapped[0], y: snapped[1] };
   }
  }
 });

 b.svg.addEventListener('pointercancel', e => {
  release(e);
  if (!dragging) return;
  dragging = false;
  moved = false;
  onMove(originPos, 'cancel');
 });
}

function getChosenPalette(work) {
 const k = work[0]?.palette;
 return Object.hasOwn(PALETTES, k) ? k : 'coralMint';
}

// --- Step 1: Color beak & one wing + Slide 2 cells right (방향 그대로 두 칸 밀기) ---
function slideStep(ui) {
 const START = [2, 3], TARGET = [4, 3];
 const b = board(ui.stage, 10, 6, { grid: 1, label: '비대칭 새 인형을 오른쪽으로 2칸 미는 격자판' });
 b.el('rect', { x: 0, y: 0, width: 10, height: 6, rx: 0.2, class: 'stage-frame', 'fill-opacity': 0.35 });
 const bg = b.layer(), fg = b.layer();

 let palette = Object.hasOwn(PALETTES, ui.saved.palette) ? ui.saved.palette : 'coralMint';
 let pos = Array.isArray(ui.saved.pos) && ui.saved.pos.length === 2 ? [...ui.saved.pos] : [...START];
 let pose = POSES.some(p => p.id === ui.saved.pose) ? ui.saved.pose : 'base';
 let verdict = '';

 const palRow = make('div', 'papers');
 const poseRow = make('div', 'papers');
 const moveRow = make('div', 'papers');

 const render = () => {
  bg.replaceChildren();
  fg.replaceChildren();
  b.el('circle', { cx: TARGET[0], cy: TARGET[1], r: 0.85, class: 'target-slot' + (verdict ? ' ' + verdict : '') }, bg);
  b.text(TARGET[0], TARGET[1] + 1.28, '도착', 'tag accent', bg);
  drawBirdSVG(b, bg, START, 'base', palette, { ghost: true });
  b.text(START[0], START[1] + 1.28, '출발', 'tag', bg);
  if (pos[0] === START[0] && pos[1] === START[1]) {
   b.el('path', { d: 'M2 1.55 H3.8 M3.48 1.26 L3.8 1.55 L3.48 1.84', fill: 'none', stroke: '#946028', 'stroke-width': .12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, bg);
   b.text(2.9, 1.12, '2칸', 'tag accent', bg);
  }
  const bird = drawBirdSVG(b, fg, pos, pose, palette, { verdict });
  bird.setAttribute('cursor', 'grab');
 };

 const checkNow = () => {
  const atTarget = pos[0] === TARGET[0] && pos[1] === TARGET[1];
  if (atTarget && pose === 'base') {
   verdict = 'good';
   ui.keep({ palette, pos, pose });
   render();
   ui.done('부리와 한쪽 날개 색을 입히고 방향 그대로 오른쪽으로 2칸 밀었어요!');
   return;
  }
  verdict = 'bad';
  ui.keep({ palette, pos, pose });
  render();
  if (!atTarget) {
   const dx = pos[0] - START[0], dy = pos[1] - START[1];
   ui.warn(dy !== 0
    ? '위아래 칸이 달라졌어요! 같은 줄에서 오른쪽으로만 2칸 옮겨요.'
    : `처음 자리에서 오른쪽으로 ${dx}칸 옮겼어요. 정확히 2칸 오른쪽 자리로 끌거나 두 번 탭해요.`);
  } else {
   ui.warn('자리는 맞지만 인형의 방향이 바뀌었어요! 도형을 밀면 모양과 방향은 그대로 유지돼요.');
  }
 };

 bindDragAndDoubleTap(b, () => pos, (nextPos, kind) => {
  pos = nextPos;
  verdict = '';
  render();
  if (kind === 'doubletap' || kind === 'dragend') checkNow();
 });

 for (const [k, info] of Object.entries(PALETTES)) {
  const bt = button(info.name, () => {
   palette = k;
   for (const x of palRow.children) x.setAttribute('aria-pressed', x.dataset.k === k);
   ui.keep({ palette, pos, pose });
   render();
  });
  const swatches = make('span', 'puppet-swatches');
  swatches.setAttribute('aria-hidden', 'true');
  for (const color of [info.beak, info.wing]) {
   const dot = make('i');
   dot.style.backgroundColor = color;
   swatches.append(dot);
  }
  bt.prepend(swatches);
  bt.dataset.k = k;
  bt.setAttribute('aria-pressed', k === palette ? 'true' : 'false');
  palRow.append(bt);
 }

 for (const p of POSES.slice(0, 3)) {
  const bt = button(p.label, () => {
   pose = p.id;
   verdict = '';
   for (const x of poseRow.children) x.setAttribute('aria-pressed', x.dataset.id === p.id);
   ui.keep({ palette, pos, pose });
   render();
  });
  bt.dataset.id = p.id;
  bt.setAttribute('aria-pressed', p.id === pose ? 'true' : 'false');
  poseRow.append(bt);
 }

 moveRow.append(
  button('← 1칸', () => { pos = [Math.max(1, pos[0] - 1), pos[1]]; verdict = ''; render(); }),
  button('1칸 →', () => { pos = [Math.min(9, pos[0] + 1), pos[1]]; verdict = ''; render(); }),
  button('밀기 확인', checkNow, true)
 );

 moveRow.setAttribute('role', 'group');
 moveRow.setAttribute('aria-label', '인형 밀기');
 const poseOptions = make('details', 'slide-pose-options');
 poseOptions.open = pose !== 'base';
 poseOptions.append(make('summary', '', '인형 방향 바꾸기'), poseRow);
 ui.controls.append(palRow, moveRow, poseOptions);
 ui.say('색을 고르고 인형을 끌어요. 도착 칸을 두 번 눌러도 돼요.');
 render();
 if (ui.saved.done && pos[0] === TARGET[0] && pos[1] === TARGET[1] && pose === 'base') checkNow();
}

// --- Step 2: Flip across vertical axis x = 5 (오른쪽으로 뒤집기: 끝점 + 부리·날개 방향 확인) ---
function flipStep(ui) {
 const START = [3, 3], AXIS_X = 5, TARGET = [7, 3];
 const pal = getChosenPalette(ui.work);
 const b = board(ui.stage, 10, 6, { grid: 1, label: '세로 기준선 너머 오른쪽으로 새 인형 뒤집기' });
 b.el('rect', { x: 0, y: 0, width: 10, height: 6, rx: 0.2, class: 'stage-frame', 'fill-opacity': 0.35 });
 const bg = b.layer(), fg = b.layer();

 let pos = Array.isArray(ui.saved.pos) && ui.saved.pos.length === 2 ? [...ui.saved.pos] : [6, 3];
 let pose = POSES.some(p => p.id === ui.saved.pose) ? ui.saved.pose : 'base';
 let verdict = '';

 const poseRow = make('div', 'papers');
 const checkRow = make('div', 'papers');

 const render = () => {
  bg.replaceChildren();
  fg.replaceChildren();
  b.el('line', { x1: AXIS_X, y1: 0.2, x2: AXIS_X, y2: 5.8, class: 'axis-line' }, bg);
  b.text(AXIS_X, 0.55, '뒤집기 기준선', 'tag accent', bg);
  drawBirdSVG(b, bg, START, 'base', pal, { ghost: true });
  b.text(START[0], START[1] + 1.3, '처음 인형 (축에서 2칸)', 'tag', bg);
  b.el('circle', { cx: TARGET[0], cy: TARGET[1], r: 0.85, class: 'target-slot' + (verdict ? ' ' + verdict : '') }, bg);
  drawBirdSVG(b, fg, pos, pose, pal, { verdict });
 };

 const checkNow = () => {
  const atTarget = pos[0] === TARGET[0] && pos[1] === TARGET[1];
  if (atTarget && pose === 'flipH') {
   verdict = 'good';
   ui.keep({ pos, pose });
   render();
   ui.done('기준선 너머 같은 거리(2칸)로 옮기고, 왼쪽·오른쪽 방향까지 바르게 뒤집었어요!');
   return;
  }
  verdict = 'bad';
  ui.keep({ pos, pose });
  render();
  if (!atTarget) {
   ui.warn(pos[0] <= AXIS_X
    ? '기준선 오른쪽 너머로 인형을 옮겨요. (끌거나 자리를 두 번 탭해요.)'
    : `처음 인형은 기준선에서 왼쪽으로 2칸 떨어져 있어요. 오른쪽으로도 똑같이 2칸 떨어진 자리(7, 3)로 맞춰요.`);
  } else if (pose === 'base') {
   ui.warn('자리는 맞지만 인형 방향이 그대로예요! 오른쪽으로 뒤집으면 오른쪽을 보던 부리가 왼쪽을 향해야 해요.');
  } else if (pose === 'flipV') {
   ui.warn('위아래가 뒤집혔어요! 세로 기준선 너머 오른쪽으로 뒤집으면 왼쪽과 오른쪽이 서로 바뀌어요.');
  } else {
   ui.warn('돌리기가 아니라 「오른쪽·왼쪽 뒤집기」 방향을 골라 확인해요.');
  }
 };

 bindDragAndDoubleTap(b, () => pos, (nextPos, kind) => {
  pos = nextPos;
  verdict = '';
  if (kind === 'dragend' || kind === 'doubletap') ui.keep({ pos, pose });
  render();
 });

 for (const p of POSES.slice(0, 4)) {
  const bt = button(p.label, () => {
   pose = p.id;
   verdict = '';
   for (const x of poseRow.children) x.setAttribute('aria-pressed', x.dataset.id === p.id);
   ui.keep({ pos, pose });
   render();
  });
  bt.dataset.id = p.id;
  bt.setAttribute('aria-pressed', p.id === pose ? 'true' : 'false');
  poseRow.append(bt);
 }

 checkRow.append(
  button('← 1칸', () => { pos = [Math.max(1, pos[0] - 1), pos[1]]; verdict = ''; render(); }),
  button('1칸 →', () => { pos = [Math.min(9, pos[0] + 1), pos[1]]; verdict = ''; render(); }),
  button('뒤집기 확인', checkNow, true)
 );

 ui.controls.append(poseRow, checkRow);
 ui.say('기준선 너머 알맞은 자리로 인형을 끌거나 두 번 탭해 옮기고, 뒤집힌 모양을 골라 확인해요.');
 render();
 if (ui.saved.done && pos[0] === TARGET[0] && pos[1] === TARGET[1] && pose === 'flipH') checkNow();
}

// --- Step 3: Turn 90° clockwise around fixed pivot pin (5, 4): (3, 4) -> (5, 2), pose 'cw90' ---
function turnStep(ui) {
 const START = [3, 4], PIN = [5, 4], TARGET = [5, 2];
 const pal = getChosenPalette(ui.work);
 const b = board(ui.stage, 10, 6, { grid: 1, label: '고정핀을 중심으로 시계 방향 90도 돌리기' });
 b.el('rect', { x: 0, y: 0, width: 10, height: 6, rx: 0.2, class: 'stage-frame', 'fill-opacity': 0.35 });
 const bg = b.layer(), fg = b.layer();

 let pos = Array.isArray(ui.saved.pos) && ui.saved.pos.length === 2 ? [...ui.saved.pos] : [4, 2];
 let pose = POSES.some(p => p.id === ui.saved.pose) ? ui.saved.pose : 'base';
 let verdict = '';

 const poseRow = make('div', 'papers');
 const checkRow = make('div', 'papers');

 const render = () => {
  bg.replaceChildren();
  fg.replaceChildren();
  // Quarter-circle guide arc from (3,4) to (5,2) around PIN (5,4)
  b.el('path', { d: 'M 3 4 A 2 2 0 0 1 5 2', class: 'arc-guide' }, bg);
  b.el('line', { x1: PIN[0], y1: PIN[1], x2: START[0], y2: START[1], class: 'ray ghost' }, bg);
  b.el('line', { x1: PIN[0], y1: PIN[1], x2: pos[0], y2: pos[1], class: 'ray ghost' }, bg);
  drawBirdSVG(b, bg, START, 'base', pal, { ghost: true });
  b.text(START[0] - 0.1, START[1] + 1.25, '처음 인형', 'tag', bg);
  b.el('circle', { cx: TARGET[0], cy: TARGET[1], r: 0.85, class: 'target-slot' + (verdict ? ' ' + verdict : '') }, bg);
  // Pivot pin
  b.el('circle', { cx: PIN[0], cy: PIN[1], r: 0.17, class: 'pivot-pin' }, bg);
  b.text(PIN[0] + 0.95, PIN[1] + 0.15, '고정핀 중심', 'tag accent', bg);

  drawBirdSVG(b, fg, pos, pose, pal, { verdict });
 };

 const checkNow = () => {
  const atTarget = pos[0] === TARGET[0] && pos[1] === TARGET[1];
  if (atTarget && pose === 'cw90') {
   verdict = 'good';
   ui.keep({ pos, pose });
   render();
   ui.done('고정핀을 중심으로 시계 방향 90° 돌려 위치와 부리·날개 방향까지 정확히 맞췄어요!');
   return;
  }
  verdict = 'bad';
  ui.keep({ pos, pose });
  render();
  if (!atTarget) {
   ui.warn('고정핀(5, 4)에서 왼쪽으로 2칸 있던 인형을 시계 방향으로 90° 돌리면 고정핀 바로 위쪽 2칸 자리(5, 2)로 가요!');
  } else if (pose === 'ccw90') {
   ui.warn('인형이 반시계 방향으로 돌아가 있어요! 시계 방향으로 90° 돌리면 오른쪽을 보던 부리가 아래쪽을 향해요.');
  } else if (pose === 'turn180') {
   ui.warn('반 바퀴(180°)가 아니라 시계 방향으로 직각만큼 한 번(90°) 돌린 모양을 골라요.');
  } else {
   ui.warn('자리는 맞지만 인형 방향이 돌아가지 않았어요! 「시계 방향 90°」 모양을 골라 부리가 아래쪽을 향하게 해요.');
  }
 };

 bindDragAndDoubleTap(b, () => pos, (nextPos, kind) => {
  pos = nextPos;
  verdict = '';
  if (kind === 'dragend' || kind === 'doubletap') ui.keep({ pos, pose });
  render();
 });

 for (const p of [POSES[0], POSES[3], POSES[4], POSES[5]]) {
  const bt = button(p.label, () => {
   pose = p.id;
   verdict = '';
   for (const x of poseRow.children) x.setAttribute('aria-pressed', x.dataset.id === p.id);
   ui.keep({ pos, pose });
   render();
  });
  bt.dataset.id = p.id;
  bt.setAttribute('aria-pressed', p.id === pose ? 'true' : 'false');
  poseRow.append(bt);
 }

 checkRow.append(
  button('목표 자리(5,2)로 이동', () => { pos = [...TARGET]; verdict = ''; ui.keep({ pos, pose }); render(); }),
  button('돌리기 확인', checkNow, true)
 );

 ui.controls.append(poseRow, checkRow);
 ui.say('고정핀을 중심으로 시계 방향 90° 돌아간 자리로 끌거나 두 번 탭하고, 인형 방향도 맞춰요.');
 render();
 if (ui.saved.done && pos[0] === TARGET[0] && pos[1] === TARGET[1] && pose === 'cw90') checkNow();
}

// --- Step 4: Opening show choreography (Off-stage left -> Slide 2 right -> Student chooses Flip or Turn finale!) ---
function finaleChoreoStep(ui) {
 const OFF_START = [2, 4], MID = [4, 4];
 const FLIP_AXIS = 6, FLIP_TARGET = [8, 4];
 const TURN_PIN = [6, 4], TURN_TARGET = [6, 2];
 const pal = getChosenPalette(ui.work);

 const b = board(ui.stage, 10, 6, { grid: 1, label: '무대 밖 새 인형을 첫 공연 자리로 옮기는 무대 판' });
 // Off-stage left zone vs Lit stage zone
 b.el('rect', { x: 0, y: 0, width: 3, height: 6, class: 'curtain-off' });
 b.el('rect', { x: 3, y: 0, width: 7, height: 6, class: 'stage-frame', 'fill-opacity': 0.42 });
 b.text(1.5, 0.55, '무대 밖', 'tag', b.svg);
 b.text(6.5, 0.55, '노을 공연 무대 안', 'tag accent', b.svg);

 const bg = b.layer(), fg = b.layer();

 let finale = ui.saved.finale === 'turn' ? 'turn' : 'flip';
 let pos = Array.isArray(ui.saved.pos) && ui.saved.pos.length === 2 ? [...ui.saved.pos] : [...MID];
 let pose = POSES.some(p => p.id === ui.saved.pose) ? ui.saved.pose : 'base';
 let verdict = '';

 const routeRow = make('div', 'papers');
 const poseRow = make('div', 'papers');
 const checkRow = make('div', 'papers');

 const targetPos = () => (finale === 'flip' ? FLIP_TARGET : TURN_TARGET);
 const targetPose = () => (finale === 'flip' ? 'flipH' : 'cw90');

 const render = () => {
  bg.replaceChildren();
  fg.replaceChildren();
  // Step A ghost: off-stage (2,4) -> slide 2 right -> (4,4)
  drawBirdSVG(b, bg, OFF_START, 'base', pal, { ghost: true });
  drawBirdSVG(b, bg, MID, 'base', pal, { ghost: true });
  b.el('line', { x1: 2.5, y1: 4, x2: 3.5, y2: 4, class: 'ray ghost' }, bg);

  if (finale === 'flip') {
   b.el('line', { x1: FLIP_AXIS, y1: 0.8, x2: FLIP_AXIS, y2: 5.7, class: 'axis-line' }, bg);
   b.text(FLIP_AXIS, 1.15, '거울 축', 'tag accent', bg);
   b.el('circle', { cx: FLIP_TARGET[0], cy: FLIP_TARGET[1], r: 0.85, class: 'target-slot' + (verdict ? ' ' + verdict : '') }, bg);
   b.text(FLIP_TARGET[0], FLIP_TARGET[1] + 1.25, '호수 가지 (뒤집기)', 'tag accent', bg);
  } else {
   b.el('path', { d: 'M 4 4 A 2 2 0 0 1 6 2', class: 'arc-guide' }, bg);
   b.el('circle', { cx: TURN_PIN[0], cy: TURN_PIN[1], r: 0.16, class: 'pivot-pin' }, bg);
   b.text(TURN_PIN[0] + 0.85, TURN_PIN[1] + 0.15, '고정핀', 'tag accent', bg);
   b.el('circle', { cx: TURN_TARGET[0], cy: TURN_TARGET[1], r: 0.85, class: 'target-slot' + (verdict ? ' ' + verdict : '') }, bg);
   b.text(TURN_TARGET[0] + 1.5, TURN_TARGET[1], '노을 가지 (90° 돌리기)', 'tag accent', bg);
  }
  drawBirdSVG(b, fg, pos, pose, pal, { verdict });
 };

 const checkNow = () => {
  const tp = targetPos(), tPose = targetPose();
  const atTarget = pos[0] === tp[0] && pos[1] === tp[1];
  if (atTarget && pose === tPose) {
   verdict = 'good';
   ui.keep({ finale, pos, pose });
   render();
   ui.done(finale === 'flip'
    ? '무대 밖 인형을 오른쪽으로 2칸 밀고 오른쪽으로 뒤집어 첫 공연 장면을 완성했어요!'
    : '무대 밖 인형을 오른쪽으로 2칸 밀고 시계 방향 90° 돌려 첫 공연 장면을 완성했어요!');
   return;
  }
  verdict = 'bad';
  ui.keep({ finale, pos, pose });
  render();
  if (!atTarget) {
   ui.warn(finale === 'flip'
    ? '오른쪽으로 2칸 밀어 (4, 4)에 온 인형을 거울 축(x=6) 너머 같은 거리인 (8, 4) 자리로 옮겨요!'
    : '오른쪽으로 2칸 밀어 (4, 4)에 온 인형을 고정핀(6, 4) 중심으로 시계 방향 90° 돌린 자리(6, 2)로 옮겨요!');
  } else {
   ui.warn(finale === 'flip'
    ? '자리는 맞지만 인형 방향이 그대로예요! 「오른쪽·왼쪽 뒤집기」 모양으로 바꿔요.'
    : '자리는 맞지만 인형 방향이 맞지 않아요! 「시계 방향 90°」 모양으로 바꿔요.');
  }
 };

 bindDragAndDoubleTap(b, () => pos, (nextPos, kind) => {
  pos = nextPos;
  verdict = '';
  if (kind === 'dragend' || kind === 'doubletap') ui.keep({ finale, pos, pose });
  render();
 });

 for (const [id, label] of [['flip', '연출 1 · 밀기 후 뒤집기'], ['turn', '연출 2 · 밀기 후 90° 돌리기']]) {
  const bt = button(label, () => {
   finale = id;
   verdict = '';
   for (const x of routeRow.children) x.setAttribute('aria-pressed', x.dataset.id === id);
   ui.keep({ finale, pos, pose });
   render();
  });
  bt.dataset.id = id;
  bt.setAttribute('aria-pressed', id === finale ? 'true' : 'false');
  routeRow.append(bt);
 }

 for (const p of [POSES[0], POSES[1], POSES[3]]) {
  const bt = button(p.label, () => {
   pose = p.id;
   verdict = '';
   for (const x of poseRow.children) x.setAttribute('aria-pressed', x.dataset.id === p.id);
   ui.keep({ finale, pos, pose });
   render();
  });
  bt.dataset.id = p.id;
  bt.setAttribute('aria-pressed', p.id === pose ? 'true' : 'false');
  poseRow.append(bt);
 }

 checkRow.append(button('첫 공연 배치 확정하기', checkNow, true));

 ui.controls.append(routeRow, poseRow, checkRow);
 ui.say('무대 안 (4, 4)까지 밀어 들어온 새 인형의 마지막 공연 연출(뒤집기 또는 90° 돌리기)을 골라 배치해요.');
 render();
 if (ui.saved.done && pos[0] === targetPos()[0] && pos[1] === targetPos()[1] && pose === targetPose()) checkNow();
}

function result(work) {
 return {
  palette: getChosenPalette(work),
  slideSteps: work[0]?.pos?.[0] === 4 && work[0]?.pose === 'base' ? 2 : 0,
  flipped: work[1]?.pos?.[0] === 7 && work[1]?.pose === 'flipH',
  turned90: work[2]?.pos?.[0] === 5 && work[2]?.pos?.[1] === 2 && work[2]?.pose === 'cw90',
  finale: work[3]?.finale === 'turn' ? 'turn' : 'flip'
 };
}

export default {
 part: 'motion',
 key: MOTION_KEY,
 unit: '4-1 ④ 평면도형의 이동',
 title: '포롱이의 노을 그림자극 · 이동 편',
 resident: '포롱이',
 portrait: 'assets/badge-porong.webp',
 home: 'r1',
 homeName: '포롱이의 무대 천막 앞',
 homeApproach: [1.4, 0],
 askArt: 'assets/theater-motion-request-v2.webp',
 object: '무대 왼쪽의 새 인형과 오른쪽의 빈 자리',
 risk: '주인공 새의 그림자가 아직 장막 밖에 있어요.',
 objectArt: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true"><rect x="12" y="16" width="96" height="84" rx="10" fill="#fdf1d8" stroke="#8a6843" stroke-width="4"/><line x1="42" y1="18" x2="42" y2="98" stroke="#a66f46" stroke-width="3" stroke-dasharray="5 4"/><polygon points="26,56 16,38 36,42 40,54" fill="#5ec2a6" stroke="#241a21" stroke-width="2.5"/><polygon points="16,64 26,52 44,50 50,58 42,68 24,68" fill="#3b2d38" stroke="#241a21" stroke-width="2.5"/><polygon points="48,54 62,58 48,62" fill="#ef6f4c" stroke="#241a21" stroke-width="2.5"/></svg>',
 request: '첫 공연에 쓸 새 인형을 무대의 빈 자리로 옮겨 줄래?',
 chorokiLine: '부리랑 한쪽 날개에 색을 입혀서 방향까지 꼼꼼히 맞춰 옮길게!',
 workTitle: '새 그림자 인형을 무대로 옮겨요',
 workPlace: '그림자극 인형 작업대',
 sealButton: '인형 배치 마치고 첫 공연 열기',
 sealed: '내가 색칠하고 배치한 새 그림자 인형 동선으로 첫 공연을 준비했어요.',
 steps: [
  { title: '새 인형에 색을 주고 오른쪽으로 2칸 밀어요', run: slideStep },
  { title: '기준선 너머 오른쪽으로 인형을 뒤집어요', run: flipStep },
  { title: '고정핀을 중심으로 시계 방향 90° 돌려요', run: turnStep },
  { title: '무대 밖 인형으로 첫 공연 등장 장면을 꾸며요', run: finaleChoreoStep }
 ],
 showTitle: '내가 배치한 새 그림자 인형이 첫 공연에 등장해요',
 helper: { name: '포리', portrait: 'assets/badge-pori.webp', line: '부리랑 날개 방향까지 딱 맞아서 새 인형이 살아 움직이는 것 같아!' },
 reply: '무대 밖에 있던 주인공 새가 멋지게 등장했어! 각도 편도 마치면 노을 조명과 이어서 두 장면을 함께 볼 수 있어.',
 chorokiReply: '밀기·뒤집기·돌리기마다 부리와 날개 방향이 어떻게 바뀌는지 확인했어!',
 doneTitle: '포롱이의 새 그림자 인형이 첫 공연을 펼쳤어요',
 resultAlt: '학생이 색칠하고 이동시킨 비대칭 새 그림자 인형 공연 화면',
 notes: [
  '도형을 밀면 위치만 이동하고 모양과 방향은 그대로 유지돼요.',
  '도형을 오른쪽이나 왼쪽으로 뒤집으면 도형의 왼쪽과 오른쪽 부분이 서로 바뀌어요.',
  '도형을 위나 아래로 뒤집으면 도형의 위쪽과 아래쪽 부분이 서로 바뀌어요.',
  '고정핀을 중심으로 시계 방향 90° 돌리면 위쪽을 향하던 부분이 오른쪽을, 오른쪽을 향하던 부분이 아래쪽을 향해요.',
  '비대칭 인형은 끝점 위치뿐 아니라 부리와 날개의 방향까지 함께 확인해야 해요.'
 ],
 otherHref: 'angle.html',
 otherLabel: '각도 편(노을 조명 맞추기) 이어서 하기 →',
 otherSwitchLabel: '각도 편(각도기·조명) 먼저 입장하기',
 exhibitKind: 'shadow-stage',
 exhibitSpot: [8.2, 16.2],
 landscape: SHADOW_THEATER_SPOT,
 result,
 check: validMotionResult,
 draw: r => drawStageTextures('motion', r)
};
