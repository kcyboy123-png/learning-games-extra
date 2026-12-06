// Shared showcase store for Porongi's Sunset Shadow Theater.
// Each track (angle / motion) keeps its own episode save key; this store only mirrors
// validated student stage parameters so completing one track plays its scene and
// completing both tracks plays Scene 1 (lighting) -> Scene 2 (puppet motion) together.

export const STAGE_KEY = 'dotori-choroki-anti-shadow-stage:v1';
export const ANGLE_KEY = 'dotori-choroki-anti-shadow-angle:v1';
export const MOTION_KEY = 'dotori-choroki-anti-shadow-motion:v1';

export const TINTS = {
 sunset: { name: '노을 주황', beam: '#ffb35c', glow: '#ffe29a', sky: '#3d2740' },
 amber:  { name: '별빛 호박', beam: '#ffd166', glow: '#fff1b8', sky: '#2f2942' },
 coral:  { name: '저녁 살구', beam: '#ff9b73', glow: '#ffd6be', sky: '#41283b' }
};

export const PALETTES = {
 coralMint: { name: '산호 부리 · 민트 날개', beak: '#ef6f4c', wing: '#5ec2a6', body: '#3b2d38' },
 goldSky:   { name: '금빛 부리 · 하늘 날개', beak: '#f2b84b', wing: '#6db4e8', body: '#352f44' },
 berryLeaf: { name: '열매 부리 · 연두 날개', beak: '#e05a7a', wing: '#8ec96b', body: '#382c36' }
};

export function validAngleResult(r) {
 return !!r && typeof r === 'object'
  && Number.isFinite(r.beamAngle) && r.beamAngle >= 40 && r.beamAngle <= 130 && r.beamAngle % 5 === 0
  && r.measured60 === 60
  && r.measured110 === 110
  && r.sumAngle === 80
  && Object.hasOwn(TINTS, r.tint);
}

export function validMotionResult(r) {
 return !!r && typeof r === 'object'
  && Object.hasOwn(PALETTES, r.palette)
  && (r.finale === 'flip' || r.finale === 'turn')
  && r.slideSteps === 2
  && r.flipped === true
  && r.turned90 === true;
}

export function loadStageStore() {
 let raw = {};
 try {
  raw = JSON.parse(localStorage.getItem(STAGE_KEY) || '{}') || {};
 } catch {}
 let angle = validAngleResult(raw?.angle) ? raw.angle : null;
 let motion = validMotionResult(raw?.motion) ? raw.motion : null;
 if (!angle) {
  try {
   const epA = JSON.parse(localStorage.getItem(ANGLE_KEY) || '{}');
   if (validAngleResult(epA?.result)) angle = epA.result;
  } catch {}
 }
 if (!motion) {
  try {
   const epM = JSON.parse(localStorage.getItem(MOTION_KEY) || '{}');
   if (validMotionResult(epM?.result)) motion = epM.result;
  } catch {}
 }
 return { angle, motion };
}

export function saveStagePart(part, value) {
 const cur = loadStageStore();
 if (part === 'angle' && validAngleResult(value)) cur.angle = value;
 if (part === 'motion' && validMotionResult(value)) cur.motion = value;
 try {
  localStorage.setItem(STAGE_KEY, JSON.stringify(cur));
 } catch {}
 return cur;
}

export function clearStagePart(part) {
 const cur = loadStageStore();
 if (part === 'angle') cur.angle = null;
 if (part === 'motion') cur.motion = null;
 try {
  localStorage.setItem(STAGE_KEY, JSON.stringify(cur));
 } catch {}
 return cur;
}
