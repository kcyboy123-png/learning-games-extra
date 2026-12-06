// Renders both 3D exhibit textures (screen + dock light) and the animated First Performance
// ("포롱이의 첫 노을 그림자극"). Connects student-made spotlight angle & tint (각도 편)
// and student-colored asymmetric bird puppet choreography (이동 편).
// If one part is done, plays that scene; if both are done, plays Scene 1 -> Scene 2 continuously.
import {TINTS, PALETTES, loadStageStore} from './stage-store.mjs';

// Local asymmetric bird geometry around origin (0,0) in puppet-unit coordinates (-1.2..1.2):
// - Body + tail (dark silhouette)
// - Raised single top-left wing (colored!)
// - Pointing right beak (+x, colored!)
// Zero line symmetry and zero rotational symmetry so every slide/flip/turn is unmistakable.
export const BIRD_PARTS = {
 body: [[-0.95, 0.25], [-0.45, -0.25], [0.42, -0.32], [0.68, 0.02], [0.35, 0.42], [-0.52, 0.45]],
 wing: [[-0.38, -0.18], [-0.82, -0.95], [0.08, -0.72], [0.22, -0.22]],
 beak: [[0.62, -0.18], [1.18, -0.02], [0.64, 0.14]],
 eye:  [0.36, -0.08]
};

// Transforms a point [x, y] (screen y-down) according to pose:
// 'base'     : identity (beak right +x, wing top -y)
// 'flipH'    : horizontal flip across vertical axis (beak left -x, wing top -y)
// 'flipV'    : vertical flip across horizontal axis (beak right +x, wing bottom +y)
// 'cw90'     : 90 deg clockwise on screen: (x, y) -> (-y, x) (beak down +y, wing right +x)
// 'ccw90'    : 90 deg counterclockwise on screen: (x, y) -> (y, -x) (beak up -y, wing left -x)
// 'turn180'  : 180 deg turn: (x, y) -> (-x, -y) (beak left -x, wing bottom +y)
export function transformPt([x, y], pose = 'base') {
 switch (pose) {
  case 'flipH':   return [-x, y];
  case 'flipV':   return [x, -y];
  case 'cw90':    return [-y, x];
  case 'ccw90':   return [y, -x];
  case 'turn180': return [-x, -y];
  default:        return [x, y];
 }
}

export function drawBirdCanvas(ctx, cx, cy, scale, pose, paletteKey = 'coralMint', alpha = 1) {
 const pal = PALETTES[paletteKey] || PALETTES.coralMint;
 ctx.save();
 ctx.globalAlpha = alpha;
 const poly = (pts, fill, stroke = '#231920') => {
  ctx.beginPath();
  pts.forEach((p, i) => {
   const [tx, ty] = transformPt(p, pose);
   const px = cx + tx * scale, py = cy + ty * scale;
   if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(2, scale * 0.08);
  ctx.strokeStyle = stroke;
  ctx.stroke();
 };
 poly(BIRD_PARTS.wing, pal.wing);
 poly(BIRD_PARTS.body, pal.body);
 poly(BIRD_PARTS.beak, pal.beak);
 const [ex, ey] = transformPt(BIRD_PARTS.eye, pose);
 ctx.beginPath();
 ctx.arc(cx + ex * scale, cy + ey * scale, Math.max(2.5, scale * 0.11), 0, Math.PI * 2);
 ctx.fillStyle = '#fff8e7';
 ctx.fill();
 ctx.restore();
}

function renderSceneFrame(ctx, w, h, { anglePart, motionPart, progress = 1, lightOnly = false }) {
 const tint = TINTS[anglePart?.tint] || TINTS.sunset;
 const deg = anglePart?.beamAngle ?? 70;
 const both = !!(anglePart && motionPart);

 ctx.clearRect(0, 0, w, h);
 if (!lightOnly) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, tint.sky);
  sky.addColorStop(0.62, '#693c52');
  sky.addColorStop(1, '#c87d55');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Translucent hanji stage inner screen
  ctx.fillStyle = '#fdf0d5ee';
  ctx.fillRect(28, 26, w - 56, h - 68);
 }

 // Spotlight cone from bottom-left stage lamp vertex
 const vx = w * 0.18, vy = h * 0.82;
 const baseRad = -8 * Math.PI / 180;
 const sweep = (anglePart ? (both ? Math.min(1, progress / 0.45) : progress) : 1);
 const curDeg = Math.max(8, deg * sweep);
 const topRad = baseRad - curDeg * Math.PI / 180;
 const rayLen = w * 0.92;

 ctx.save();
 ctx.beginPath();
 ctx.moveTo(vx, vy);
 ctx.arc(vx, vy, rayLen, topRad, baseRad, false);
 ctx.closePath();
 const grad = ctx.createRadialGradient(vx, vy, 12, vx, vy, rayLen * 0.85);
 grad.addColorStop(0, tint.glow + (lightOnly ? 'dd' : 'f5'));
 grad.addColorStop(0.65, tint.beam + (lightOnly ? '99' : 'aa'));
 grad.addColorStop(1, tint.beam + '18');
 ctx.fillStyle = grad;
 ctx.fill();

 if (!lightOnly && anglePart) {
  ctx.strokeStyle = '#d97724';
  ctx.lineWidth = 3.5;
  for (const r of [baseRad, topRad]) {
   ctx.beginPath();
   ctx.moveTo(vx, vy);
   ctx.lineTo(vx + Math.cos(r) * rayLen * 0.78, vy + Math.sin(r) * rayLen * 0.78);
   ctx.stroke();
  }
  // Angle arc & label
  ctx.beginPath();
  ctx.arc(vx, vy, 68, topRad, baseRad, false);
  ctx.strokeStyle = '#9c3d1a';
  ctx.lineWidth = 3;
  ctx.stroke();
  const mid = (baseRad + topRad) / 2;
  ctx.fillStyle = '#6b2c14';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${ Math.round(curDeg) }°`, vx + Math.cos(mid) * 96, vy + Math.sin(mid) * 96 + 7);
 }
 ctx.restore();

 if (!lightOnly) {
  // Scenic branch silhouette on right-center of shadow screen
  ctx.strokeStyle = '#4a3525';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w - 30, h * 0.56);
  ctx.quadraticCurveTo(w * 0.68, h * 0.53, w * 0.52, h * 0.48);
  ctx.stroke();
 }

 // Bird shadow puppet:
 // - If motionPart exists, animate from off-stage left -> slide 2 steps -> finale ('flip' or 'turn') onto perch!
 // - If only anglePart exists, show warm silhouette perched inside the student's beam!
 if (motionPart) {
  const mProg = both ? Math.max(0, Math.min(1, (progress - 0.38) / 0.62)) : progress;
  const startX = w * 0.16, midX = w * 0.42, endX = w * 0.58;
  const startY = h * 0.44, endY = motionPart.finale === 'turn' ? h * 0.43 : h * 0.44;
  let bx, by, pose = 'base';
  if (mProg < 0.5) {
   const k = mProg / 0.5;
   bx = startX + (midX - startX) * k;
   by = startY;
   pose = 'base';
  } else {
   const k = (mProg - 0.5) / 0.5;
   bx = midX + (endX - midX) * k;
   by = startY + (endY - startY) * k;
   pose = k > 0.45 ? (motionPart.finale === 'flip' ? 'flipH' : 'cw90') : 'base';
  }
  if (!lightOnly && mProg > 0.15) {
   drawBirdCanvas(ctx, midX, startY, 34, 'base', motionPart.palette, 0.22);
  }
  drawBirdCanvas(ctx, bx, by, lightOnly ? 44 : 42, pose, motionPart.palette, lightOnly ? 0.85 : 1);
 } else if (anglePart) {
  const mid = (baseRad + topRad) / 2;
  const bx = vx + Math.cos(mid) * (w * 0.42);
  const by = vy + Math.sin(mid) * (w * 0.42);
  drawBirdCanvas(ctx, bx, by, 38, 'base', 'coralMint', lightOnly ? 0.72 : 0.88);
 }

 if (!lightOnly) {
  // Stage curtains & wooden proscenium border
  ctx.fillStyle = '#9e3f3a';
  ctx.fillRect(16, 16, 24, h - 48);
  ctx.fillRect(w - 40, 16, 24, h - 48);
  ctx.strokeStyle = '#5e3f28';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, w - 28, h - 44);

  // Caption bar at bottom
  ctx.fillStyle = '#3b2820';
  ctx.fillRect(8, h - 36, w - 16, 30);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = both
   ? `제1·2장 연결 공연 · 조명 ${anglePart.beamAngle}° (${tint.name}) + 새 인형 ${motionPart.finale === 'flip' ? '밀기·뒤집기' : '밀기·돌리기'}`
   : anglePart
    ? `제1장 노을 조명 공연 · ${tint.name} ${anglePart.beamAngle}°`
    : `제2장 새 인형 그림자 공연 · ${motionPart?.finale === 'flip' ? '오른쪽 밀기 후 뒤집기' : '오른쪽 밀기 후 90° 돌리기'}`;
  ctx.fillText(label, w / 2, h - 15);
 }
}

export function drawStageTextures(currentKind, currentResult) {
 const store = loadStageStore();
 const anglePart = currentKind === 'angle' ? currentResult : store.angle;
 const motionPart = currentKind === 'motion' ? currentResult : store.motion;

 const face = document.createElement('canvas');
 face.width = 640;
 face.height = 440;
 const light = document.createElement('canvas');
 light.width = 480;
 light.height = 480;
 const faceContext = face.getContext('2d'), lightContext = light.getContext('2d');
 function render(progress) {
  renderSceneFrame(faceContext, face.width, face.height, { anglePart, motionPart, progress, lightOnly: false });
  renderSceneFrame(lightContext, light.width, light.height, { anglePart, motionPart, progress, lightOnly: true });
 }
 render(1);
 return { face, light, card: face, both: !!(anglePart && motionPart), anglePart, motionPart, render };
}

export function createPerformanceWidget(currentKind, currentResult) {
 const store = loadStageStore();
 const anglePart = currentKind === 'angle' ? currentResult : store.angle;
 const motionPart = currentKind === 'motion' ? currentResult : store.motion;
 const both = !!(anglePart && motionPart);

 const wrap = document.createElement('div');
 wrap.className = 'perf-wrap';
 wrap.dataset.both = String(both);
 if (anglePart) {
  wrap.dataset.beamAngle = String(anglePart.beamAngle);
  wrap.dataset.tint = anglePart.tint;
 }
 if (motionPart) {
  wrap.dataset.palette = motionPart.palette;
  wrap.dataset.finale = motionPart.finale;
 }
 const cv = document.createElement('canvas');
 cv.width = 640;
 cv.height = 440;
 cv.className = 'result-art perf-canvas';
 cv.setAttribute('role', 'img');
 cv.setAttribute('aria-label', both
  ? '학생이 맞춘 노을 조명 각도와 새 인형 이동이 이어지는 두 장면 그림자극 공연'
  : '학생이 만든 설정으로 열리는 포롱이의 첫 노을 그림자극 공연');

 const badge = document.createElement('p');
 badge.className = 'perf-badge';
 const tintName = anglePart ? TINTS[anglePart.tint]?.name : '';
 const palName = motionPart ? PALETTES[motionPart.palette]?.name : '';
 const dirName = motionPart ? (motionPart.finale === 'flip' ? '오른쪽 뒤집기·부리 왼쪽' : '시계 방향 90°·부리 아래쪽') : '';
 badge.textContent = both
  ? `1·2장 연결 공연 · 조명 ${anglePart.beamAngle}°(${tintName}) + 새 인형 ${palName}(${dirName})`
  : anglePart
   ? `1장 노을 조명 공연(${tintName} ${anglePart.beamAngle}°) · 이동 편도 마치면 두 장면을 이어 볼 수 있어요.`
   : `2장 새 인형 공연(${palName} · ${dirName}) · 각도 편도 마치면 두 장면을 이어 볼 수 있어요.`;

 const replay = document.createElement('button');
 replay.type = 'button';
 replay.className = 'perf-replay';
 replay.textContent = '▶ 첫 공연 다시 재생';

 const ctx = cv.getContext('2d');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
 let animId = 0;

 function play() {
  cancelAnimationFrame(animId);
  if (reduced) {
   renderSceneFrame(ctx, 640, 440, { anglePart, motionPart, progress: 1, lightOnly: false });
   return;
  }
  const duration = both ? 2200 : 1400;
  const start = performance.now();
  const step = now => {
   const p = Math.min(1, (now - start) / duration);
   renderSceneFrame(ctx, 640, 440, { anglePart, motionPart, progress: p, lightOnly: false });
   if (p < 1) animId = requestAnimationFrame(step);
  };
  animId = requestAnimationFrame(step);
 }

 replay.addEventListener('click', play);
 wrap.append(cv, badge, replay);
 play();
 return wrap;
}
