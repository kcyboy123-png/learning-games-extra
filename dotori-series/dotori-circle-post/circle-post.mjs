import * as T from './lib/three.module.min.js';
import {createScene} from './scene.mjs';
import {placePin} from './pin-layout.mjs';
import {createCircleSound} from './circle-sound.mjs';
import {
  SAVE_KEY,
  MAX_DECIMAL_INPUT,
  STAGE_META,
  assertCircleCurriculum,
  sanitizeDecimalInput,
  parseDecimalInput,
  buildWheelWrapSvg,
  buildPiCompareSvg,
  previewWheelStrip,
  buildWheelMatchSvg,
  buildAreaEstimateSvg,
  buildSectorRearrangeSvg,
  buildRingSealSvg,
  buildMiniSealBadgeSvg,
  buildHarborLanternWindowSvg
} from './circle-math.mjs?v=wheel-first-glance-1206';

assertCircleCurriculum();

const $ = id => document.getElementById(id);
const dialog = $('dialog');
const panel = $('dialogBody');
const pin = $('stopPin');
const worldCanvas = $('world');
const dragGhost = $('dragGhost');

let storage = null;
try { storage = localStorage; } catch {}
const sound = createCircleSound(storage);

const PLACES = {
  start: '마을 길',
  r0: '모모의 우편함',
  P: '우체국 작업대',
  r3: '마을 공터',
  H: '바다 선착장'
};

const SNAPSHOT_KEYS = [
  'sub',
  'wrapQuarters', 'showHex', 'showSquare', 'estCircLow', 'estCircHigh',
  'unrolled10', 'unrolled20', 'pull10', 'pull20', 'piRuleOk', 'wheel10Strip', 'spareWheelD',
  'showInnerSq', 'showOuterSq', 'showGrid', 'estAreaLow', 'estAreaHigh',
  'placedSectors', 'slices', 'explored32', 'widthLabel', 'heightLabel', 'areaInput',
  'windowCut', 'ringAreaInput', 'rimTag', 'areaTag', 'sealedParcel',
  'sealAttached', 'litCount'
];

function initialState() {
  return {
    stage: 0,
    sub: 0,
    resumeStop: 'start',
    wrapQuarters: 0,
    showHex: false,
    showSquare: false,
    estCircLow: '',
    estCircHigh: '',
    unrolled10: false,
    unrolled20: false,
    pull10: 0,
    pull20: 0,
    piRuleOk: false,
    wheel10Strip: null,
    spareWheelD: null,
    showInnerSq: false,
    showOuterSq: false,
    showGrid: false,
    estAreaLow: '',
    estAreaHigh: '',
    placedSectors: 2,
    slices: 8,
    explored32: false,
    widthLabel: '',
    heightLabel: '',
    areaInput: '',
    windowCut: false,
    ringAreaInput: '',
    rimTag: '',
    areaTag: '',
    sealedParcel: false,
    sealAttached: false,
    litCount: 0,
    undoStack: []
  };
}

function sanitizeLoaded(raw) {
  const base = initialState();
  if (!raw || typeof raw !== 'object') return base;
  const stage = Number.isInteger(raw.stage) && raw.stage >= 0 && raw.stage <= 7 ? raw.stage : 0;
  const sub = Number.isInteger(raw.sub) && raw.sub >= 0 && raw.sub <= 3 ? raw.sub : 0;
  const clampInt = (v, lo, hi, fb) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : fb;
  const strOf = (v, allowed) => allowed.includes(v) ? v : '';
  const numNull = (v, allowed) => allowed.includes(v) ? v : null;

  const out = {
    ...base,
    stage,
    sub,
    resumeStop: Object.hasOwn(PLACES, raw.resumeStop) ? raw.resumeStop : 'start',
    wrapQuarters: clampInt(raw.wrapQuarters, 0, 4, 0),
    showHex: Boolean(raw.showHex),
    showSquare: Boolean(raw.showSquare),
    estCircLow: strOf(raw.estCircLow, ['20', '30', '40', '50']),
    estCircHigh: strOf(raw.estCircHigh, ['20', '30', '40', '50']),
    unrolled10: Boolean(raw.unrolled10),
    unrolled20: Boolean(raw.unrolled20),
    pull10: clampInt(raw.pull10, 0, 1000, 0),
    pull20: clampInt(raw.pull20, 0, 1000, 0),
    piRuleOk: Boolean(raw.piRuleOk),
    wheel10Strip: numNull(raw.wheel10Strip, [15.7, 31.4, 62.8]),
    spareWheelD: numNull(raw.spareWheelD, [6, 8, 12]),
    showInnerSq: Boolean(raw.showInnerSq),
    showOuterSq: Boolean(raw.showOuterSq),
    showGrid: Boolean(raw.showGrid),
    estAreaLow: strOf(raw.estAreaLow, ['25', '50', '100', '200']),
    estAreaHigh: strOf(raw.estAreaHigh, ['25', '50', '100', '200']),
    placedSectors: clampInt(raw.placedSectors, 2, 8, 2),
    slices: [8, 16, 32, 64].includes(raw.slices) ? raw.slices : 8,
    explored32: Boolean(raw.explored32),
    widthLabel: strOf(raw.widthLabel, ['원주의 1/2', '반지름', '지름', '원주']),
    heightLabel: strOf(raw.heightLabel, ['원주의 1/2', '반지름', '지름', '원주']),
    areaInput: sanitizeDecimalInput(raw.areaInput),
    windowCut: Boolean(raw.windowCut),
    ringAreaInput: sanitizeDecimalInput(raw.ringAreaInput),
    rimTag: strOf(raw.rimTag, ['31.4 cm', '65.94 cm²', '31.4 cm²', '65.94 cm']),
    areaTag: strOf(raw.areaTag, ['31.4 cm', '65.94 cm²', '31.4 cm²', '65.94 cm']),
    sealedParcel: Boolean(raw.sealedParcel) || stage >= 6,
    sealAttached: Boolean(raw.sealAttached) || stage === 7,
    litCount: stage === 7 ? 4 : clampInt(raw.litCount, 0, 4, 0),
    undoStack: Array.isArray(raw.undoStack) ? raw.undoStack.slice(-16) : []
  };
  return out;
}

let state = initialState();
let lastSavedRaw = '';
try {
  const raw = storage?.getItem(SAVE_KEY);
  if (raw) {
    state = sanitizeLoaded(JSON.parse(raw));
    lastSavedRaw = raw;
  }
} catch {}

let pickedToken = null;
let feedback = {text: '', warn: false};
let svgVisualHint = {
  highlightRim: false,
  centerPulse: false,
  highlightOrder: false,
  highlightRimHalf: false,
  highlightTarget: '',
  nudgeSlot: false,
  trayNudge: false
};
let harborBackdropUrl = '';
let lightingTimers = [];
let rimDrag = null;
let stripDrag = null;
let shownStripDemo = false;
let tapShelfOpen = false;
let tokenDrag = null;
let lastPointerCommitAt = -Infinity;
let suppressTouchClickUntil = -Infinity;
let suppressSlotClickUntil = -Infinity;
let worldTap = null;

function clearLightingTimers() {
  while (lightingTimers.length) clearTimeout(lightingTimers.pop());
}

function saveProgress() {
  try {
    const raw = JSON.stringify(state);
    if (storage && raw !== lastSavedRaw) {
      storage.setItem(SAVE_KEY, raw);
      lastSavedRaw = raw;
    }
    $('saved').textContent = '진행 자동 저장됨';
    return true;
  } catch {
    $('saved').textContent = '이 브라우저에 진행을 저장할 수 없어요';
    return false;
  }
}

function pushUndo() {
  const snap = {};
  for (const k of SNAPSHOT_KEYS) snap[k] = state[k];
  const prev = state.undoStack.at(-1);
  if (prev && SNAPSHOT_KEYS.every(k => prev[k] === snap[k])) return;
  state.undoStack = [...state.undoStack.slice(-15), snap];
}

function undoLastAction() {
  if (!state.undoStack.length) return;
  const snap = state.undoStack.pop();
  for (const k of SNAPSHOT_KEYS) {
    if (Object.hasOwn(snap, k)) state[k] = snap[k];
  }
  pickedToken = null;
  svgVisualHint = {highlightRim: false, highlightOrder: false, highlightRimHalf: false, highlightTarget: ''};
  sound.sfx.select();
  setFeedback('직전 조작 한 번을 되돌렸어요.', false);
  saveProgress();
  renderPanel();
}

function setFeedback(text, warn = false) {
  feedback = {text, warn};
  if (text) $('live').textContent = text;
}

function make(tag, cls = '', text = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function button(label, handler, {primary = false, disabled = false, cls = ''} = {}) {
  const b = make('button', [primary ? 'primary' : '', cls].filter(Boolean).join(' '), label);
  b.type = 'button';
  b.disabled = disabled;
  let press = null;
  b.addEventListener('pointerdown', e => {
    if (e.isPrimary) suppressTouchClickUntil = -Infinity;
    if (e.pointerType === 'touch' && e.isPrimary) {
      press = {id: e.pointerId, x: e.clientX, y: e.clientY};
    }
  });
  b.addEventListener('pointercancel', () => { press = null; });
  b.addEventListener('pointerup', e => {
    if (press?.id !== e.pointerId) return;
    const {x, y} = press;
    press = null;
    if (b.disabled) return;
    const r = b.getBoundingClientRect();
    const inside = e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4;
    if (!inside || Math.hypot(e.clientX - x, e.clientY - y) > 28) return;
    suppressTouchClickUntil = performance.now() + 450;
    handler(e);
  });
  b.addEventListener('click', e => {
    if (e.detail !== 0 && performance.now() < suppressTouchClickUntil) {
      suppressTouchClickUntil = -Infinity;
      return;
    }
    handler(e);
  });
  return b;
}

if (typeof PointerEvent === 'function') {
  let count = 0;
  const hit = () => { count++; };
  const first = button('undo-a', hit);
  const replaced = button('undo-b', hit);
  first.dispatchEvent(new PointerEvent('pointerdown', {pointerType: 'touch', isPrimary: true, pointerId: 1, clientX: 0, clientY: 0}));
  first.dispatchEvent(new PointerEvent('pointerup', {pointerType: 'touch', isPrimary: true, pointerId: 1, clientX: 0, clientY: 0}));
  replaced.dispatchEvent(new MouseEvent('click', {detail: 1}));
  console.assert(count === 1, '터치 pointerup 직후 재렌더된 버튼의 합성 click은 1회 억제되어야 합니다.');
  replaced.dispatchEvent(new MouseEvent('click', {detail: 0}));
  replaced.dispatchEvent(new PointerEvent('pointerdown', {pointerType: 'mouse', isPrimary: true, pointerId: 2, clientX: 0, clientY: 0}));
  replaced.dispatchEvent(new MouseEvent('click', {detail: 1}));
  console.assert(count === 3, '키보드(detail=0)와 마우스 클릭은 그대로 동작해야 합니다.');
  suppressTouchClickUntil = -Infinity;
}

const currentMeta = () => STAGE_META[state.stage] || STAGE_META[0];
const currentStop = () => currentMeta().stop;

const bootT0 = performance.now();
const navEntry = performance.getEntriesByType?.('navigation')?.[0];
const perfMetrics = {
  downloadMs: navEntry ? Math.round(navEntry.responseEnd) : null,
  sceneBuildMs: null,
  shaderWarmupMs: null,
  firstHudMs: null
};

// 3D 마을 장면 생성 (기존 지형·길·주민·카메라·충돌 그대로 유지)
// 3D를 못 여는 기기에서 '준비하고 있어요'로 끝없이 멈추지 않게 안내와 다시 연결 버튼을 보여 준다.
function sceneOrExplain() {
  try { return createScene(worldCanvas, renderWorldHud); }
  catch (error) {
    $('title').textContent = '마을을 불러오지 못했어요';
    $('hint').textContent = '이 기기에서 3D 마을을 열 수 없어요. 다시 연결해 보세요.';
    $('saved').textContent = '마을 연결 안 됨';
    $('actions').replaceChildren(button('다시 연결', () => location.reload(), {primary: true}));
    throw error;
  }
}
const scene = sceneOrExplain();
perfMetrics.sceneBuildMs = Math.round(performance.now() - bootT0);
Promise.resolve()
  .then(() => scene.world.renderer.compileAsync?.(scene.world.scene, scene.world.camera))
  .then(() => { perfMetrics.shaderWarmupMs = Math.round(performance.now() - bootT0); })
  .catch(() => { perfMetrics.shaderWarmupMs = Math.round(performance.now() - bootT0); });

// 선착장 3D 등불 기둥 4개 추가 (충돌·길에 영향 없는 강가/부두 옆 시각 보상 소품)
const pierLanternMeshes = [];
(function addHarborLanternProps() {
  const h = scene.point('H');
  if (!h) return;
  const group = new T.Group();
  group.name = '선착장 둥근 등불';
  const postMat = new T.MeshStandardMaterial({color: '#7c5836', roughness: 0.9});
  const capMat = new T.MeshStandardMaterial({color: '#5a3e24', roughness: 0.85});
  [-1.25, -0.42, 0.42, 1.25].forEach((dx, idx) => {
    const post = new T.Group();
    post.position.set(h.x + dx, h.y + 0.08, h.z + 2.05);
    const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.92, 8), postMat);
    pole.position.y = 0.46;
    const shadeMat = new T.MeshStandardMaterial({
      color: '#f5e2b3',
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.6
    });
    const shade = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.26, 14), shadeMat);
    shade.position.y = 0.98;
    const roof = new T.Mesh(new T.ConeGeometry(0.19, 0.11, 8), capMat);
    roof.position.y = 1.15;
    post.add(pole, shade, roof);
    group.add(post);
    pierLanternMeshes.push({shadeMat, idx});
  });
  scene.world.scene.add(group);
})();

const clothCart=new T.Group();
const cartSpot=scene.point('r0');
clothCart.position.set(cartSpot.x-1.55,cartSpot.y+.03,cartSpot.z+.20);
clothCart.rotation.y=.4;
const cartWood=new T.MeshStandardMaterial({color:0xb88551});
const cartRim=new T.MeshStandardMaterial({color:0x765235});
const clothGold=new T.MeshStandardMaterial({color:0xe4b25e});
const clothBlue=new T.MeshStandardMaterial({color:0x7fa59a});
function cartPart(geometry,material,x,y,z){
  const part=new T.Mesh(geometry,material);
  part.position.set(x,y,z);clothCart.add(part);return part;
}
cartPart(new T.BoxGeometry(1.12,.19,.72),cartWood,0,.45,0);
for(const z of [-.4,.4]){
  const wheel=cartPart(new T.CylinderGeometry(.25,.25,.09,16),cartRim,0,.25,z);
  wheel.rotation.x=Math.PI/2;
  const hub=cartPart(new T.CylinderGeometry(.15,.15,.105,12),cartWood,0,.25,z);
  hub.rotation.x=Math.PI/2;
  cartPart(new T.BoxGeometry(.73,.07,.06),cartWood,.8,.44,z*.7);
}
for(const [z,material] of [[-.16,clothBlue],[.16,clothGold]]){
  cartPart(new T.CylinderGeometry(.16,.16,.79,12),material,-.05,.68,z).rotation.z=Math.PI/2;
}
scene.world.scene.add(clothCart);

function sync3DProps() {
  clothCart.rotation.z=state.wrapQuarters>=4||state.stage>=2?0:-.085;
  clothCart.visible=scene.island==='main';
  const carrying = state.sealedParcel && state.stage === 6;
  scene.world.player.carry.visible = carrying;
  if (carrying) {
    scene.setParcelLook({ribbon: 'leaf', stamp: 'star', dims: {x: 18, y: 15, z: 18}});
  }
  const lit = state.stage === 7 ? Math.max(state.litCount, 4) : state.litCount;
  for (const item of pierLanternMeshes) {
    const on = item.idx < lit;
    item.shadeMat.color.set(on ? '#fff1be' : '#dfd2b5');
    item.shadeMat.emissive.set(on ? '#ffbe45' : '#000000');
    item.shadeMat.emissiveIntensity = on ? 0.95 : 0;
  }
}

function captureHarborScene() {
  try {
    const h = scene.point('H');
    if (!h) return '';
    sync3DProps();
    const prevFollow = scene.world.followPlayer;
    const prevX = scene.world.center.x, prevZ = scene.world.center.z;
    const prevZoom = scene.world.zoom, prevTargetZoom = scene.world.targetZoom;
    scene.world.followPlayer = false;
    scene.world.center.set(h.x, 0, h.z + 0.6);
    scene.world.zoom = scene.world.targetZoom = 2.85;
    scene.world.cameraPose = null;
    scene.world.frame(0.016, 1.2, true);
    const url = worldCanvas.toDataURL('image/jpeg', 0.85);
    scene.world.followPlayer = prevFollow;
    scene.world.center.set(prevX, 0, prevZ);
    scene.world.zoom = prevZoom;
    scene.world.targetZoom = prevTargetZoom;
    scene.world.cameraPose = null;
    return url;
  } catch {
    return '';
  }
}

function speakerForStage(stage) {
  if (stage === 3 || stage === 4) return {name: '솔이', img: 'assets/resident-3.png'};
  if (stage >= 6) return {name: '꼬미', img: 'assets/resident-5.png'};
  return {name: '모모', img: 'assets/resident-0.png'};
}

function refreshSoundButton() {
  const btn = $('soundToggle');
  btn.textContent = sound.enabled ? '♪ 소리 켜짐' : '♪ 소리 꺼짐';
  btn.setAttribute('aria-pressed', String(sound.enabled));
}
$('soundToggle').onclick = async () => {
  await sound.toggle();
  refreshSoundButton();
};
refreshSoundButton();

function renderPin(stopId, near, done) {
  const meta = currentMeta();
  const icon = done ? '✦' : near ? '✓' : stopId === 'H' ? '⚓' : stopId === 'P' ? '📦' : '✉';
  const seal = make('span', 'pin-seal', icon);
  seal.setAttribute('aria-hidden', 'true');
  const label = make('span', 'pin-label', meta.place);
  label.append(make('small', '', done ? '등불 다시 보기' : near ? '눌러서 활동 열기' : '화살표를 따라 걸어요'));
  pin.replaceChildren(seal, label);
  pin.classList.toggle('ready', near || done);
}

function renderWorldHud() {
  sync3DProps();
  const meta = currentMeta();
  const stopId = meta.stop;
  const near = scene.near(stopId);
  const done = state.stage === 7;
  if (near && !done && state.resumeStop !== stopId) {
    state.resumeStop = stopId;
    saveProgress();
  }
  const sp = speakerForStage(state.stage);

  scene.walk(stopId);
  $('task').classList.toggle('first-cart',state.stage === 0);
  $('taskPortrait').src = sp.img;
  $('taskPortrait').alt = sp.name;
  $('eyebrow').textContent = done
    ? '배달 완료 · 선착장 등불 점등'
    : `${meta.place} · 단계 ${Math.min(state.stage + 1, 7)}/7`;
  $('title').textContent = meta.title;
  $('hint').textContent = state.stage === 0 ? '등불을 실어 갈 수레에 새 바퀴 띠가 필요해.' : near && !done
    ? `${sp.name} 앞에 도착했어요. 버튼을 눌러 시작해요.`
    : meta.hint;

  const actionLabel = done
    ? '등불과 엽서 다시 보기'
    : near
      ? (state.stage === 0 ? '모모 이야기 듣기' : state.stage === 6 ? '등불 소포 건네기' : '작업대 열기')
      : `${meta.place} 쪽으로 걷기`;
  $('actions').replaceChildren(button(actionLabel, handlePrimaryWorldAction, {primary: true}));

  renderPin(stopId, near, done);
  pin.hidden = false;
  $('harborLanternHud').hidden = !done;
}

function handlePrimaryWorldAction() {
  const stopId = currentStop();
  if (state.stage === 7 || scene.near(stopId)) openActivityDialog();
  else scene.travel(stopId);
}

function openActivityDialog() {
  const stopId = currentStop();
  if (state.stage < 7 && !scene.near(stopId)) return;
  state.resumeStop = stopId;
  pickedToken = null;
  if (state.stage === 7 && !harborBackdropUrl) {
    harborBackdropUrl = captureHarborScene();
  }
  saveProgress();
  scene.stop();
  scene.pause(true);
  dialog.classList.remove('post-menu');
  setFeedback('', false);
  renderPanel();
  if (!dialog.open) dialog.showModal();
  if (state.stage === 7) playLanternLightingSequence();
}

function advanceStage(nextStage, {stayOpen = false, feedbackMsg = ''} = {}) {
  const prevStop = currentStop();
  state.stage = nextStage;
  state.sub = 0;
  state.undoStack = [];
  pickedToken = null;
  svgVisualHint = {highlightRim: false, highlightOrder: false, highlightRimHalf: false, highlightTarget: ''};
  const nextStop = currentStop();
  state.resumeStop = nextStage === 7 ? 'H' : nextStop !== prevStop ? prevStop : nextStop;
  if (nextStage === 7) {
    state.litCount = 4;
    sync3DProps();
    harborBackdropUrl = captureHarborScene();
  }
  saveProgress();
  renderWorldHud();
  if (!stayOpen) {
    dialog.close();
    if (feedbackMsg) $('live').textContent = feedbackMsg;
    return;
  }
  setFeedback(feedbackMsg, false);
  renderPanel();
  if (nextStage === 7) playLanternLightingSequence();
}

function advanceSub(nextSub, msg = '') {
  pushUndo();
  state.sub = nextSub;
  pickedToken = null;
  svgVisualHint = {highlightRim: false, highlightOrder: false, highlightRimHalf: false, highlightTarget: ''};
  sound.sfx.place();
  setFeedback(msg, false);
  saveProgress();
  renderPanel();
}

const UNIT_TOKEN_RE = /(?<![A-Za-z])(cm²|cm)(?![²A-Za-z])/g;

function renderUnitText(el, text, pillUnit = false) {
  el.replaceChildren();
  if (!text) return el;
  let lastIdx = 0;
  for (const m of text.matchAll(UNIT_TOKEN_RE)) {
    const idx = m.index ?? 0;
    if (idx > lastIdx) el.append(document.createTextNode(text.slice(lastIdx, idx)));
    const unitSpan = make('span', pillUnit ? 'unit-mark unit-pill' : 'unit-mark');
    if (m[0] === 'cm²') {
      unitSpan.append(document.createTextNode('cm'), make('span', 'sup-sq', '²'));
    } else {
      unitSpan.textContent = 'cm';
    }
    el.append(unitSpan);
    lastIdx = idx + m[0].length;
  }
  if (lastIdx < text.length) el.append(document.createTextNode(text.slice(lastIdx)));
  return el;
}

if (typeof document !== 'undefined') {
  const probe = renderUnitText(document.createElement('span'), '65.94 cm² · 31.4 cm', true);
  console.assert(
    probe.textContent === '65.94 cm² · 31.4 cm' &&
    probe.querySelectorAll('.unit-mark').length === 2 &&
    probe.querySelectorAll('.sup-sq').length === 1,
    '단위 표기 도우미 텍스트 보존 불변식 오류'
  );
}

function makeTokenButton(tokenId, label, {used = false, disabled = used, propImg = ''} = {}) {
  const isPicked = !pickedToken?.fromSlot && pickedToken?.id === tokenId;
  const btn = make('button', 'token-btn' + (used ? ' used' : ''));
  btn.type = 'button';
  btn.disabled = disabled;
  btn.dataset.token = tokenId;
  btn.dataset.tokenLabel = label;
  btn.setAttribute('aria-pressed', String(isPicked));
  if (propImg) {
    const img = make('img');
    img.src = propImg;
    img.alt = '';
    btn.append(img);
  }
  btn.append(renderUnitText(make('span'), label, tokenId.startsWith('sealtag:')));
  return btn;
}

function makeSlotButton(slotId, value, placeholder, slotToken = '') {
  const isSlotPicked = pickedToken?.fromSlot === slotId;
  const cls = [
    'drop-slot-btn',
    value ? 'filled' : '',
    isSlotPicked ? 'picked-slot' : '',
    pickedToken && !isSlotPicked ? 'ready-target' : ''
  ].filter(Boolean).join(' ');
  const btn = make('button', cls);
  renderUnitText(btn, value || placeholder);
  btn.type = 'button';
  btn.dataset.dropSlot = slotId;
  if (value && slotToken) {
    btn.dataset.slotToken = slotToken;
    btn.dataset.tokenLabel = value;
  }
  return btn;
}

// 공통 숫자 입력 + 터치 숫자패드 빌더 (한 화면 한 행동, 중간 답안 즉시 저장)
function appendDecimalPad(container, fieldKey, unitText, onCheck, placeholder = '?') {
  const box = make('div', 'calc-box');
  const form = make('form', 'input-strip');
  const input = make('input', 'math-input');
  input.type = 'text';
  input.inputMode = 'decimal';
  input.autocomplete = 'off';
  input.maxLength = MAX_DECIMAL_INPUT;
  input.placeholder = placeholder;
  input.value = state[fieldKey];
  input.setAttribute('aria-label', `${unitText} 값 입력`);

  const commitValue = nextRaw => {
    const next = sanitizeDecimalInput(nextRaw);
    const changed = next !== state[fieldKey];
    if (changed) {
      pushUndo();
      state[fieldKey] = next;
      saveProgress();
      renderToolbarUndoState();
    }
    if (input.value !== state[fieldKey]) {
      input.value = state[fieldKey];
    }
    return changed;
  };

  input.addEventListener('input', () => {
    commitValue(input.value);
  });

  const checkBtn = button('확인', () => form.requestSubmit(), {primary: true});
  form.append(input, renderUnitText(make('span', 'unit-badge'), unitText), checkBtn);
  form.addEventListener('submit', e => {
    e.preventDefault();
    commitValue(input.value);
    const parsed = parseDecimalInput(state[fieldKey]);
    if (!parsed.ok && parsed.reason === 'trailing-dot') {
      sound.sfx.wrong();
      setFeedback('소수점 뒤 숫자를 마저 적거나 ← 버튼으로 소수점을 지운 뒤 확인해 주세요.', true);
      renderPanel();
      return;
    }
    onCheck(parsed.ok ? parsed.text : '');
  });

  const pad = make('div', 'numpad');
  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '←']) {
    let editRange = null;
    const kBtn = button(key, () => {
      const cur = state[fieldKey];
      const range = editRange;
      editRange = null;
      let rawNext = cur;
      let nextCaret = null;

      if (range) {
        if (key === '←') {
          if (range.start !== range.end) {
            rawNext = cur.slice(0, range.start) + cur.slice(range.end);
            nextCaret = range.start;
          } else if (range.start > 0) {
            rawNext = cur.slice(0, range.start - 1) + cur.slice(range.start);
            nextCaret = range.start - 1;
          }
        } else if (key === '.') {
          const rest = cur.slice(0, range.start) + cur.slice(range.end);
          if (!rest.includes('.')) {
            rawNext = cur.slice(0, range.start) + '.' + cur.slice(range.end);
            nextCaret = range.start + (rawNext.startsWith('.') ? 2 : 1);
          } else {
            nextCaret = range.end;
          }
        } else {
          rawNext = cur.slice(0, range.start) + key + cur.slice(range.end);
          nextCaret = range.start + 1;
        }
      } else if (key === '←') {
        rawNext = cur.slice(0, -1);
      } else if (key === '.') {
        if (!cur.includes('.')) rawNext = (cur || '0') + '.';
      } else {
        rawNext = cur + key;
      }

      commitValue(rawNext);
      if (range && nextCaret !== null) {
        const pos = Math.min(state[fieldKey].length, rawNext.startsWith('.') && key === '←' ? nextCaret + 1 : nextCaret);
        input.focus({preventScroll: true});
        input.setSelectionRange(pos, pos);
      }
      sound.sfx.select();
    });
    kBtn.addEventListener('pointerdown', () => {
      editRange = document.activeElement === input
        ? {start: input.selectionStart ?? state[fieldKey].length, end: input.selectionEnd ?? state[fieldKey].length}
        : null;
    });
    pad.append(kBtn);
  }

  box.append(form, pad);
  container.append(box);
}

function renderToolbarUndoState() {
  panel.querySelectorAll('[data-role="undo-btn"]').forEach(btn => {
    btn.disabled = state.undoStack.length === 0;
  });
}

function buildHeader(stepBadge, titleText, dialogueText, propSrc = '') {
  const sp = speakerForStage(state.stage);
  const head = make('div', 'panel-head');
  head.append(
    make('span', 'place-chip', currentMeta().place),
    make('span', 'step-chip', stepBadge)
  );
  const h2 = make('h2', '', titleText);
  h2.id = 'panelTitle';

  const bar = make('div', 'dialogue-bar');
  // Codex story pictures for the first screen of each activity; other screens keep the face icon.
  const STORY={1:['story-wheel-v2.jpg','토끼가 모모의 짐수레 바퀴에 띠를 대어 보아요.'],2:['story-two-bands.jpg','모모와 토끼가 크기가 다른 두 수레바퀴 옆에 띠를 나란히 펼쳐 보아요.'],3:['story-soli-cloth.jpg','솔이가 풀밭 작업대에서 둥근 등불 천과 나무틀을 펼쳐요.'],5:['story-harbor-lantern.jpg','꼬미가 선착장에서 둥근 창이 난 등불 틀을 들고 와요.']};
  const story=state.stage===0?STORY[1]:state.sub===0&&STORY[state.stage];
  if (story) {
    bar.classList.add('cart-story');
    bar.classList.toggle('first-request', state.stage === 0);
    const image=make('img','cart-story-art');
    image.src='assets/circle-art/'+story[0];
    image.alt=story[1];
    const dialogue=make('p','',dialogueText);
    dialogue.prepend(make('strong','cart-speaker',sp.name));
    bar.append(image,dialogue);
    panel.replaceChildren(head,h2,bar);
    return;
  }
  const face = make('div', 'speaker-face');
  const faceImg = make('img');
  faceImg.src = sp.img;
  faceImg.alt = sp.name;
  face.append(faceImg);
  bar.append(face, make('p', '', `${sp.name}: “${dialogueText}”`));
  if (propSrc) {
    const prop = make('img', 'prop-thumb');
    prop.src = propSrc;
    prop.alt = '';
    bar.append(prop);
  }
  panel.replaceChildren(head, h2, bar);
}

function appendToolbar(extraLeft = [], rightButtons = []) {
  const fbText = feedback.text || (pickedToken
    ? (pickedToken.fromSlot
        ? `‘${pickedToken.label}’ 선택됨 · 맞바꿀 자리나 아래 목록을 눌러요 (다시 누르면 취소)`
        : `‘${pickedToken.label}’ 선택됨 · 놓을 자리를 눌러요 (다시 누르면 취소)`)
    : state.stage===2 && state.sub===0
      ? state.unrolled10 && state.unrolled20 ? '두 바퀴에 모두 맞는 설명을 골라요.' : '주황 띠 끝을 잡고 당겨요.'
      : '끌어다 놓거나, 항목을 누른 뒤 놓을 자리를 눌러요.');
  const fb = renderUnitText(make('p', 'feedback-line' + (feedback.warn ? ' warn' : '')), fbText);
  fb.setAttribute('role', 'status');
  panel.append(fb);

  const row = make('div', 'toolbar-row');
  const left = make('div', 'toolbar-left');
  if (state.stage >= 1 && state.stage <= 6) {
    const undoBtn = button('↺ 한 번 되돌리기', undoLastAction, {disabled: state.undoStack.length === 0});
    undoBtn.dataset.role = 'undo-btn';
    left.append(undoBtn);
  }
  left.append(...extraLeft);

  const right = make('div', 'toolbar-right');
  right.append(...rightButtons);
  row.append(left, right);
  panel.append(row);
}

// ============================================================================
// 단계별 화면 렌더링 (한 화면 한 행동 엄수)
// ============================================================================
function renderPanel() {
  const s = state.stage;
  if (s === 0) renderStage0Intro();
  else if (s === 1) renderStage1WheelBand();
  else if (s === 2) renderStage2PiCompare();
  else if (s === 3) renderStage3AreaEst();
  else if (s === 4) renderStage4SectorArea();
  else if (s === 5) renderStage5RingWrap();
  else if (s === 6) renderStage6HarborMount();
  else renderStage7LanternReward();

  if (pickedToken) {
    panel.querySelectorAll('[data-drop-slot]').forEach(el => {
      if (el.dataset.dropSlot && el.dataset.dropSlot !== pickedToken.fromSlot) el.classList.add('ready-target');
    });
  }
  if (svgVisualHint.trayNudge) {
    svgVisualHint.trayNudge = false;
    panel.querySelectorAll('.token-btn:not(:disabled)').forEach(el => el.classList.add('tray-nudge'));
  }
}

function canWrapWheelDirectly() {
  return state.stage === 0 || (state.stage === 1 && state.sub === 0);
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function makeSvgNode(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  }
  return el;
}

function decorateInteractiveWheelSvg(svg, id, quarters = state.wrapQuarters) {
  svg.id = id;
  svg.dataset.dropSlot = 'wheel-rim-slot';
  svg.dataset.wheelTouch = 'rim';
  svg.dataset.wrapQuarters = String(quarters);
  svg.setAttribute('role', 'button');
  svg.setAttribute('tabindex', '0');
  svg.setAttribute(
    'aria-label',
    quarters < 4
      ? `지름 10 cm 수레바퀴 둘레에 띠 감기 (${quarters}/4바퀴)`
      : '지름 10 cm 수레바퀴 한 바퀴 둘레(원주) 감기 완료'
  );

  if (quarters >= 0 && quarters < 4) {
    const cx = 220;
    const cy = 108;
    const bandR = 75;
    const a0 = (quarters * Math.PI) / 2;
    const a1 = ((quarters + 1) * Math.PI) / 2;
    const x0 = +(cx + bandR * Math.sin(a0)).toFixed(2);
    const y0 = +(cy - bandR * Math.cos(a0)).toFixed(2);
    const x1 = +(cx + bandR * Math.sin(a1)).toFixed(2);
    const y1 = +(cy - bandR * Math.cos(a1)).toFixed(2);
    const arcD = `M ${x0} ${y0} A ${bandR} ${bandR} 0 0 1 ${x1} ${y1}`;

    const aMid = ((quarters + 0.56) * Math.PI) / 2;
    const mx = +(cx + bandR * Math.sin(aMid)).toFixed(2);
    const my = +(cy - bandR * Math.cos(aMid)).toFixed(2);
    const deg = +((quarters + 0.56) * 90).toFixed(1);

    const cueGroup = makeSvgNode('g', {
      class: quarters > 0 ? 'next-curve-cue active-next-curve' : 'next-curve-cue',
      'data-next-curve': 'true',
      'data-next-quarter': quarters + 1
    });
    cueGroup.append(
      makeSvgNode('path', {d: arcD, class: 'next-curve-glow', fill: 'none'}),
      makeSvgNode('path', {d: arcD, class: 'next-curve-arc', fill: 'none'}),
      makeSvgNode('path', {
        d: 'M -5.5 -5 L 3.5 0 L -5.5 5',
        class: 'next-curve-arrow',
        fill: 'none',
        transform: `translate(${mx} ${my}) rotate(${deg})`
      })
    );

    const handle = svg.querySelector('.tape-handle');
    if (handle) svg.insertBefore(cueGroup, handle);
    else svg.append(cueGroup);

    const nextDot = svg.querySelector(`.rim-checkpoint[data-quarter="${quarters + 1}"]`);
    if (nextDot) {
      nextDot.dataset.nextCheckpoint = 'true';
      nextDot.classList.add('next-checkpoint-target');
      nextDot.setAttribute('r', '7.5');
    }
  }
  return svg;
}

function wheelRimDeg(svg, clientX, clientY) {
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height * (108 / 220);
  const dx = clientX - cx;
  const dy = clientY - cy;
  if (Math.hypot(dx, dy) < rect.height * 0.14) return null;
  let deg = Math.atan2(dx, -dy) * (180 / Math.PI);
  if (deg < 0) deg += 360;
  return deg;
}

function stepWheelQuarterOnDrag(liveQuarters, startQuarters, deg, sweptDeg) {
  if (liveQuarters >= 4) return 4;
  const minSweep = (liveQuarters - startQuarters) * 72 + 35;
  if (sweptDeg < minSweep) return liveQuarters;
  if (liveQuarters === 0 && deg >= 45 && deg < 155) return 1;
  if (liveQuarters === 1 && deg >= 135 && deg < 245) return 2;
  if (liveQuarters === 2 && deg >= 225 && deg < 335) return 3;
  if (liveQuarters === 3 && (deg >= 315 || deg < 65)) return 4;
  return liveQuarters;
}

if (typeof document !== 'undefined') {
  const probeQ1 = decorateInteractiveWheelSvg(buildWheelWrapSvg({quarters: 1, sub: 0, highlightRim: true}), 'probeWheelQ1', 1);
  const probeQ4 = decorateInteractiveWheelSvg(buildWheelWrapSvg({quarters: 4, sub: 0, highlightRim: true}), 'probeWheelQ4', 4);
  console.assert(
    probeQ1.querySelector('[data-next-curve="true"]')?.getAttribute('data-next-quarter') === '2' &&
    probeQ1.querySelector('.rim-checkpoint[data-next-checkpoint="true"]')?.getAttribute('data-quarter') === '2' &&
    probeQ4.querySelector('[data-next-curve="true"]') === null &&
    stepWheelQuarterOnDrag(0, 0, 90, 90) === 1 &&
    stepWheelQuarterOnDrag(0, 0, 175, 45) === 0 &&
    stepWheelQuarterOnDrag(1, 0, 175, 45) === 1 &&
    stepWheelQuarterOnDrag(1, 1, 180, 90) === 2,
    '수레바퀴 다음 구간 안내 및 한 구간 전진 불변식 오류'
  );
}

function commitWheelRimQuarters(nextQuarters) {
  const clamped = Math.max(0, Math.min(4, nextQuarters));
  if (clamped === state.wrapQuarters) {
    if (state.wrapQuarters === 4) {
      svgVisualHint.highlightRim = true;
      sound.sfx.select();
      setFeedback(
        state.stage === 0
          ? '한 바퀴 둘레(원주)를 모두 감았어요! ‘수레바퀴 살피기’를 눌러 다음 활동으로 이어 가요.'
          : '바퀴 테두리를 한 바퀴 모두 감았어요! ‘다각형 둘레와 비교하기’를 눌러 이어 가요.',
        false
      );
      renderPanel();
    }
    return false;
  }
  pushUndo();
  state.wrapQuarters = clamped;
  svgVisualHint.highlightRim = true;
  if (clamped === 4) sound.sfx.success();
  else sound.sfx.place();
  setFeedback(
    clamped === 4
      ? (state.stage === 0
          ? '바퀴의 둥근 둘레(원주)를 한 바퀴 모두 감았어요! ‘수레바퀴 살피기’를 눌러 이어 가요.'
          : '바퀴 테두리를 한 바퀴 모두 감았어요! 원의 둘레를 원주라고 해요.')
      : (state.stage === 0
          ? `바퀴 테두리를 따라 둘레 띠가 ${clamped}/4만큼 감겼어요! 원의 둘레(원주)를 따라 더 감거나 ‘수레바퀴 살피기’를 눌러요.`
          : `바퀴 테두리의 ${clamped}/4만큼 감았어요. 끝까지 이어 감아 봐요!`),
    false
  );
  saveProgress();
  renderPanel();
  return true;
}

function renderStage0Intro() {
  buildHeader(
    '첫 번째 부탁',
    '수레바퀴에 띠를 감아 줘',
    '이 수레로 등불 천을 나를 거야. 바퀴를 한 바퀴 감아 줄래?',
    'assets/circle-art/wheel.png'
  );
  const wb = make('div', 'workbench');
  const svg = decorateInteractiveWheelSvg(
    buildWheelWrapSvg({
      quarters: state.wrapQuarters,
      sub: 0,
      highlightRim: state.wrapQuarters > 0 || svgVisualHint.highlightRim,
      centerPulse: svgVisualHint.centerPulse
    }),
    'introWheelBand',
    state.wrapQuarters
  );
  const cart = makeSvgNode('g', {'aria-hidden':'true','pointer-events':'none'});
  cart.append(
    makeSvgNode('image', {href:'assets/circle-art/lantern-prop.png',x:68,y:38,width:63,height:64}),
    makeSvgNode('path', {d:'M38 85 Q72 96 144 85 L137 112 Q88 123 52 110 Z',fill:'#bb8051',stroke:'#805538','stroke-width':3}),
    makeSvgNode('path', {d:'M48 95 Q92 107 138 96 M63 112 L59 125 M128 113 L143 122 L164 112',fill:'none',stroke:'#825839','stroke-width':5,'stroke-linecap':'round'}),
    makeSvgNode('circle', {cx:64,cy:124,r:9,fill:'#dbc49a',stroke:'#805538','stroke-width':4})
  );
  svg.prepend(cart);
  wb.append(svg);

  const tray = make('div', 'tray-row');
  if (state.wrapQuarters < 4) {
    const bandBtn = button(
      `둘레 띠 감아 보기 (${state.wrapQuarters}/4바퀴)`,
      () => commitWheelRimQuarters(state.wrapQuarters + 1),
      {cls: 'token-btn intro-band-btn'}
    );
    bandBtn.id = 'introBandBtn';
    const tapeIcon = make('img');
    tapeIcon.src = 'assets/circle-art/tape.png';
    tapeIcon.alt = '';
    bandBtn.prepend(tapeIcon);
    tray.append(bandBtn);
  } else {
    tray.append(make('span', 'place-chip', '원의 둘레 = 원주! 바퀴 한 바퀴를 따라 감았어요.'));
  }
  wb.append(tray);

  const introGrid = make('div', 'postcard-box intro-story-strip');
  const c1 = make('button', 'postcard-work intro-touch-card');
  c1.type = 'button';
  c1.dataset.introCard = 'wheel';
  c1.onclick = () => {
    if (performance.now() - lastPointerCommitAt < 380) return;
    commitWheelRimQuarters(Math.min(4, state.wrapQuarters + 1));
  };
  const wImg = make('img');
  wImg.src = 'assets/circle-art/wheel.png';
  wImg.alt = '나무 수레바퀴';
  const t1 = make('div');
  t1.append(make('strong', '', '1. 손수레 바퀴 고치기'), make('small', '', '바퀴·둘레 띠를 눌러 원주를 확인해요'));
  c1.append(wImg, t1);

  const c2 = make('div', 'postcard-work');
  const lImg = make('img');
  lImg.src = 'assets/circle-art/lantern-prop.png';
  lImg.alt = '둥근 등불';
  const t2 = make('div');
  t2.append(make('strong', '', '2. 고친 수레로 등불 천 배달'), make('small', '', '빛이 나올 창을 만들어 선착장을 밝혀요'));
  c2.append(lImg, t2);

  introGrid.append(c1, c2);
  wb.append(introGrid);
  panel.append(wb);

  const defaultIntroMsg = '수레바퀴나 둘레 띠를 직접 눌러 바퀴 테두리(원주)를 따라 감아 봐요!';
  const fb = renderUnitText(make('p', 'feedback-line' + (feedback.warn ? ' warn' : '')), feedback.text || defaultIntroMsg);
  fb.setAttribute('role', 'status');
  panel.append(fb);

  const row = make('div', 'toolbar-row');
  const left = make('div', 'toolbar-left');
  const undoBtn = button('↺ 한 번 되돌리기', undoLastAction, {disabled: state.undoStack.length === 0});
  undoBtn.dataset.role = 'undo-btn';
  left.append(undoBtn);
  const right = make('div', 'toolbar-right');
  right.append(button('수레바퀴 살피기', () => {
    sound.sfx.place();
    advanceStage(1, {
      stayOpen: true,
      feedbackMsg: state.wrapQuarters >= 4
        ? '수레바퀴 한 바퀴 둘레(원주)를 확인했어요! 이제 다각형 둘레와 비교해 봐요.'
        : '반짝이는 띠 손잡이나 바퀴 테두리를 끌거나 눌러 한 바퀴 끝까지 감아 봐요.'
    });
  }, {primary: true}));
  row.append(left, right);
  panel.append(row);
}

// 활동 1: 우편함 · 끊어진 수레바퀴 띠 (수학 100~101쪽)
function renderStage1WheelBand() {
  if (state.sub === 0) {
    buildHeader(
      '활동 1 · 원주 알아보기',
      '바퀴에 꼭 맞는 띠 감기',
      '바퀴에 꼭 맞는 띠를 감아 줄래? 테두리를 따라 한 바퀴 끝까지 감아 봐!',
      'assets/circle-art/tape.png'
    );
    const wb = make('div', 'workbench');
    const svg = decorateInteractiveWheelSvg(
      buildWheelWrapSvg({
        quarters: state.wrapQuarters,
        sub: 0,
        highlightRim: state.wrapQuarters > 0 || svgVisualHint.highlightRim,
        centerPulse: svgVisualHint.centerPulse
      }),
      'stage1WheelBand',
      state.wrapQuarters
    );
    wb.append(svg);

    const tray = make('div', 'tray-row');
    if (state.wrapQuarters < 4) {
      tray.append(makeTokenButton('wrap:step', `새 띠 감기 (${state.wrapQuarters}/4바퀴)`, {propImg: 'assets/circle-art/tape.png'}));
    } else {
      tray.append(make('span', 'place-chip', '원의 둘레 = 원주! 한 바퀴를 모두 감았어요.'));
    }
    wb.append(tray);
    panel.append(wb);

    appendToolbar([], [
      button('다각형 둘레와 비교하기', () => advanceSub(1, '안쪽 정육각형과 바깥쪽 정사각형을 바퀴에 차례로 대어 봐요.'), {
        primary: true,
        disabled: state.wrapQuarters < 4
      })
    ]);
    return;
  }

  // Sub 1: 내접 정육각형(30 cm)과 외접 정사각형(40 cm) 비교 및 범위 완성
  const bothPolys = state.showHex && state.showSquare;
  buildHeader(
    '활동 1 · 원주 어림하기',
    bothPolys ? '지름 10 cm 바퀴의 원주 범위 완성' : '정육각형과 정사각형 둘레 대어 보기',
    bothPolys
      ? '정육각형 둘레는 30 cm, 정사각형 둘레는 40 cm야. 원주는 몇 cm와 몇 cm 사이일까?'
      : '바퀴 안쪽 정육각형과 바깥쪽 정사각형 틀을 바퀴에 대어 길이를 비교해 보자.',
    'assets/circle-art/wheel.png'
  );
  const wb = make('div', 'workbench');
  const svg = buildWheelWrapSvg({
    quarters: 4,
    showHex: state.showHex,
    showSquare: state.showSquare,
    sub: 1
  });
  if (!bothPolys) svg.dataset.dropSlot = 'poly-wheel';
  wb.append(svg);

  if (!bothPolys) {
    const tray = make('div', 'tray-row');
    tray.append(
      makeTokenButton('poly:hex', '안쪽 정육각형 (30 cm)', {used: state.showHex}),
      makeTokenButton('poly:square', '바깥쪽 정사각형 (40 cm)', {used: state.showSquare})
    );
    wb.append(tray);
    panel.append(wb);
    appendToolbar([], []);
  } else {
    const ineq = make('div', 'ineq-bar');
    ineq.append(
      makeSlotButton('circ-low', state.estCircLow ? `${state.estCircLow}` : '', '?', state.estCircLow ? `circnum:${state.estCircLow}` : ''),
      make('span', '', 'cm < (지름 10 cm인 원의 원주) <'),
      makeSlotButton('circ-high', state.estCircHigh ? `${state.estCircHigh}` : '', '?', state.estCircHigh ? `circnum:${state.estCircHigh}` : ''),
      make('span', '', 'cm')
    );
    const tray = make('div', 'tray-row');
    for (const n of ['20', '30', '40', '50']) {
      const used = state.estCircLow === n || state.estCircHigh === n;
      tray.append(makeTokenButton(`circnum:${n}`, `${n} cm`, {used, disabled: false}));
    }
    wb.append(ineq, tray);
    panel.append(wb);

    appendToolbar([], [
      button('원주 범위 확인', () => {
        if (!state.estCircLow || !state.estCircHigh) {
          setFeedback('두 빈칸에 알맞은 길이 카드를 모두 놓아 주세요.', true);
          sound.sfx.wrong();
          renderPanel();
          return;
        }
        if (state.estCircLow === '30' && state.estCircHigh === '40') {
          sound.sfx.success();
          advanceStage(2, {
            stayOpen: false,
            feedbackMsg: '원주는 30 cm보다 길고 40 cm보다 짧아요! 우체국 작업대로 걸어가요.'
          });
          return;
        }
        sound.sfx.wrong();
        if (state.estCircLow === '40' && state.estCircHigh === '30') {
          setFeedback('부등호(<) 방향을 봐요! 왼쪽에는 원보다 짧은 안쪽 둘레, 오른쪽에는 긴 바깥쪽 둘레를 놓아요.', true);
        } else if (state.estCircLow !== '30') {
          setFeedback('안쪽 초록 정육각형은 반지름 5 cm인 변이 6개(지름 10 cm의 3배)예요.', true);
        } else {
          setFeedback('바깥 빨간 정사각형은 한 변이 지름과 같은 10 cm씩 4개예요.', true);
        }
        renderPanel();
      }, {primary: true})
    ]);
  }
}

// 활동 2: 우체국 작업대 · 원주율과 원주·지름 구하기 (수학 102~105쪽)
function renderStage2PiCompare() {
  if (state.sub === 0) {
    const bothUnrolled = state.unrolled10 && state.unrolled20;
    buildHeader(
      '활동 2 · 원주율 알아보기',
      bothUnrolled ? '원주 ÷ 지름의 규칙 찾기' : '크기가 다른 두 바퀴의 띠 펼쳐 재기',
      state.estCircLow && state.estCircHigh
        ? `작은 바퀴에서 찾은 범위 · ${state.estCircLow} cm < 원주 < ${state.estCircHigh} cm`
        : '두 바퀴의 띠를 펼쳐 보자!',
      'assets/circle-art/tape.png'
    );
    const wb = make('div', 'workbench');
    const svg = buildPiCompareSvg({
      unrolled10: state.unrolled10,
      unrolled20: state.unrolled20,
      pull10: state.pull10 / 1000,
      pull20: state.pull20 / 1000,
      highlightOrder: svgVisualHint.highlightOrder
    });
    if(!shownStripDemo && !state.unrolled10 && !state.unrolled20 && !state.pull10 && !state.pull20){
      svg.classList.add('show-strip-demo');
      shownStripDemo = true;
    }
    wb.append(svg);

    if (!bothUnrolled) {
      const tray = make('div', 'tray-row');
      tray.append(
        makeTokenButton('unroll:w10', '작은 바퀴(지름 10 cm) 띠 펴기', {used: state.unrolled10, propImg: 'assets/circle-art/wheel.png'}),
        makeTokenButton('unroll:w20', '큰 바퀴(지름 20 cm) 띠 펴기', {used: state.unrolled20, propImg: 'assets/circle-art/wheel.png'})
      );
      const shelf = make('details','strip-tap-shelf');
      shelf.open = tapShelfOpen;
      shelf.addEventListener('toggle',()=>{if(shelf.isConnected)tapShelfOpen=shelf.open;});
      const summary=make('summary','','끌기 대신 눌러서 펼치기');
      shelf.append(summary,make('p','','띠를 고르고 같은 바퀴를 눌러요.'),tray);
      wb.append(shelf);
      panel.append(wb);
      appendToolbar([], []);
      return;
    }

    const choices = make('div', 'choice-list');
    const items = [
      {
        ok: true,
        text: '(원주) ÷ (지름)은 원의 크기가 달라도 약 3.14로 일정해요.',
        msg: '맞아요! 원의 지름에 대한 원주의 비율을 원주율이라 하고 3.14로 사용해요.'
      },
      {
        ok: false,
        orderErr: true,
        text: '원주율은 (지름) ÷ (원주)로 나누어 구해요.',
        msg: '나누는 순서를 확인해요! 원주가 지름의 몇 배인지 구하므로 (원주) ÷ (지름)이에요.'
      },
      {
        ok: false,
        orderErr: false,
        text: '바퀴 지름이 2배로 커지면 원주율도 2배로 커져요.',
        msg: '위 그림의 두 나눗셈 값을 다시 봐요! 31.4÷10과 62.8÷20은 둘 다 3.14예요.'
      }
    ];
    for (const item of items) {
      const card = button(item.text, () => {
        pushUndo();
        if (item.ok) {
          state.piRuleOk = true;
          svgVisualHint.highlightOrder = false;
          sound.sfx.success();
          setFeedback(item.msg, false);
        } else {
          state.piRuleOk = false;
          svgVisualHint.highlightOrder = Boolean(item.orderErr);
          sound.sfx.wrong();
          setFeedback(item.msg, true);
        }
        saveProgress();
        renderPanel();
      }, {cls: 'choice-card'});
      card.setAttribute('aria-pressed', String(item.ok && state.piRuleOk));
      choices.append(card);
    }
    wb.append(choices);
    panel.append(wb);

    appendToolbar([], [
      button('수레바퀴 새 띠 고르기', () => advanceSub(1, '지름 10 cm 바퀴에 꼭 맞는 한 바퀴 띠를 골라 감아 봐요.'), {
        primary: true,
        disabled: !state.piRuleOk
      })
    ]);
    return;
  }

  if (state.sub === 1) {
    buildHeader(
      '활동 2 · 원주 구하기',
      '지름 10 cm 바퀴에 알맞은 띠 감기',
      '원주율 3.14를 써서 지름이 10 cm인 모모의 바퀴에 꼭 맞는 띠를 골라 줘!',
      'assets/circle-art/wheel.png'
    );
    const wb = make('div', 'workbench');
    const svg = buildWheelMatchSvg({
      wheelDiameter: 10,
      stripLength: state.wheel10Strip,
      mode: 'pick-strip'
    });
    svg.dataset.dropSlot = 'wheel10';
    wb.append(svg);

    const tray = make('div', 'tray-row');
    for (const len of [15.7, 31.4, 62.8]) {
      tray.append(makeTokenButton(`strip10:${len}`, `${len} cm 띠`, {
        used: state.wheel10Strip === len,
        propImg: 'assets/circle-art/tape.png'
      }));
    }
    wb.append(tray);
    panel.append(wb);

    appendToolbar([], [
      button('예비 띠 바퀴 찾기', () => advanceSub(2, '이번엔 원주가 25.12 cm인 예비 띠에 맞는 바퀴 지름을 찾아봐요.'), {
        primary: true,
        disabled: state.wheel10Strip !== 31.4
      })
    ]);
    return;
  }

  // Sub 2: 원주 25.12 cm인 예비 띠 → 지름 8 cm 바퀴 연결
  buildHeader(
    '활동 2 · 지름 구하기',
    '원주 25.12 cm 예비 띠를 바퀴에 연결하기',
    '길이가 25.12 cm인 예비 띠가 남았어! 지름이 몇 cm인 보조 바퀴에 딱 맞을까?',
    'assets/circle-art/tape.png'
  );
  const wb = make('div', 'workbench');
  const svg = buildWheelMatchSvg({
    wheelDiameter: state.spareWheelD || 8,
    stripLength: state.spareWheelD ? 25.12 : null,
    mode: 'pick-wheel'
  });
  wb.append(svg);

  const spareTokenRow = make('div', 'tray-row');
  spareTokenRow.append(makeTokenButton('spare:25.12', '예비 띠 (원주 25.12 cm)', {propImg: 'assets/circle-art/tape.png'}));

  const wheelSlots = make('div', 'slot-row');
  for (const d of [6, 8, 12]) {
    const slot = makeSlotButton(`sparewheel:${d}`, state.spareWheelD === d ? `지름 ${d} cm 바퀴 ✓` : '', `지름 ${d} cm 바퀴`);
    wheelSlots.append(slot);
  }
  wb.append(spareTokenRow, wheelSlots);
  panel.append(wb);

  appendToolbar([], [
    button('수레 따라 공터로 가기', () => {
      sound.sfx.success();
      advanceStage(3, {
        stayOpen: false,
        feedbackMsg: '모모가 고쳐진 수레로 등불 천을 공터에 옮겼어요! 다리 건너 솔이를 만나요.'
      });
    }, {primary: true, disabled: state.spareWheelD !== 8})
  ]);
}

// 활동 3: 공터 · 등불 천의 넓이 어림 (수학 106~107쪽)
function renderStage3AreaEst() {
  const gridToggleBtn = button(
    state.showGrid ? '정사각형 어림 보기' : '1 cm² 모눈으로 촘촘히 보기',
    () => {
      pushUndo();
      state.showGrid = !state.showGrid;
      sound.sfx.select();
      setFeedback(
        state.showGrid
          ? '1 cm² 모눈으로 세면 원 안쪽 60 cm²보다 넓고 바깥쪽 88 cm²보다 좁아요!'
          : '안쪽 정사각형(50 cm²)과 바깥쪽 정사각형(100 cm²)으로 어림해요.',
        false
      );
      saveProgress();
      renderPanel();
    },
    {cls: 'secondary-toggle'}
  );

  if (state.sub === 0) {
    const bothSq = state.showInnerSq && state.showOuterSq;
    buildHeader(
      '활동 3 · 원의 넓이 어림',
      '반지름 5 cm 등불 천에 정사각형 맞추기',
      '모모가 고친 수레로 등불 천을 실어 왔어! 앞을 덮을 천 크기를 정사각형으로 어림해 볼까?'
    );
    const wb = make('div', 'workbench');
    const svg = buildAreaEstimateSvg({
      showInner: state.showInnerSq,
      showOuter: state.showOuterSq,
      showGrid: state.showGrid
    });
    if (!bothSq) svg.dataset.dropSlot = 'circle-frame';
    wb.append(svg);

    const tray = make('div', 'tray-row');
    tray.append(
      makeTokenButton('areasq:inner', '안쪽 초록 정사각형 (50 cm²)', {used: state.showInnerSq}),
      makeTokenButton('areasq:outer', '바깥쪽 주황 정사각형 (100 cm²)', {used: state.showOuterSq})
    );
    wb.append(tray);
    panel.append(wb);

    appendToolbar(
      bothSq ? [gridToggleBtn] : [],
      [
        button('넓이 어림 범위 완성하기', () => {
          state.showGrid = false;
          advanceSub(1, '두 정사각형 넓이를 보고 등불 천 넓이의 범위를 완성해 봐요.');
        }, {primary: true, disabled: !bothSq})
      ]
    );
    return;
  }

  // Sub 1: 50 cm² < 원의 넓이 < 100 cm² 부등식 완성
  buildHeader(
    '활동 3 · 원의 넓이 어림',
    '등불 천의 넓이 범위 표시하기',
    '안쪽 네 삼각형을 합친 정사각형과 바깥 정사각형 사이로 넓이 범위를 놓아 볼래?'
  );
  const wb = make('div', 'workbench');
  wb.append(buildAreaEstimateSvg({
    showInner: true,
    showOuter: true,
    showGrid: state.showGrid
  }));

  const ineq = make('div', 'ineq-bar');
  ineq.append(
    makeSlotButton('area-low', state.estAreaLow, '?', state.estAreaLow ? `areanum:${state.estAreaLow}` : ''),
    renderUnitText(make('span'), 'cm² < (반지름 5 cm인 원의 넓이) <'),
    makeSlotButton('area-high', state.estAreaHigh, '?', state.estAreaHigh ? `areanum:${state.estAreaHigh}` : ''),
    renderUnitText(make('span'), 'cm²')
  );
  const tray = make('div', 'tray-row');
  for (const v of ['25', '50', '100', '200']) {
    const used = state.estAreaLow === v || state.estAreaHigh === v;
    tray.append(makeTokenButton(`areanum:${v}`, `${v} cm²`, {used, disabled: false}));
  }
  wb.append(ineq, tray);
  panel.append(wb);

  appendToolbar([gridToggleBtn], [
    button('넓이 범위 확인', () => {
      if (!state.estAreaLow || !state.estAreaHigh) {
        sound.sfx.wrong();
        setFeedback('왼쪽과 오른쪽 빈칸에 넓이 카드를 모두 놓아 주세요.', true);
        renderPanel();
        return;
      }
      if (state.estAreaLow === '50' && state.estAreaHigh === '100') {
        sound.sfx.success();
        advanceStage(4, {
          stayOpen: true,
          feedbackMsg: '50 cm²와 100 cm² 사이예요. 원 조각을 위아래로 번갈아 놓아 봐요.'
        });
        return;
      }
      sound.sfx.wrong();
      if (state.estAreaLow === '25') {
        setFeedback('25 cm²는 작은 정사각형 1칸(5×5)이에요. 안쪽 초록 정사각형의 직각삼각형 4개 넓이((5×5÷2)×4)를 확인해요!', true);
      } else if (state.estAreaHigh === '200') {
        setFeedback('바깥 정사각형의 한 변은 지름과 같은 10 cm예요. 10 cm × 10 cm를 다시 살펴봐요.', true);
      } else if (state.estAreaLow === '100' && state.estAreaHigh === '50') {
        setFeedback('왼쪽에는 원보다 좁은 안쪽 정사각형 넓이, 오른쪽에는 원보다 넓은 바깥쪽 정사각형 넓이를 놓아요.', true);
      } else {
        setFeedback('안쪽 초록 정사각형(50 cm²)과 바깥쪽 주황 정사각형(100 cm²)을 부등호에 맞춰 놓아 봐요.', true);
      }
      renderPanel();
    }, {primary: true})
  ]);
}

// 활동 4: 공터 작업대 · 원 조각 재배치와 넓이 계산 (수학 108~109쪽)
function renderStage4SectorArea() {
  if (state.sub === 0) {
    const done8 = state.placedSectors >= 8;
    const isEvenNext = state.placedSectors % 2 === 0;
    buildHeader(
      '활동 4 · 원 조각 이어 붙이기',
      '8등분 원 조각을 위아래 번갈아 놓기',
      '그럼 천을 정확히 얼마나 잘라야 할까? 8등분한 조각을 위아래 번갈아 이어 붙여 보자!'
    );
    const wb = make('div', 'workbench');
    const sectorSvg = buildSectorRearrangeSvg({
      slices: 8,
      placedCount: state.placedSectors,
      showLabels: false
    });
    if (!done8) sectorSvg.dataset.dropSlot = 'sector-comb';
    wb.append(sectorSvg);

    const tray = make('div', 'tray-row');
    if (!done8) {
      tray.append(makeTokenButton(
        'sector:next',
        isEvenNext
          ? `초록 위쪽 조각 놓기 (${state.placedSectors + 1}/8)`
          : `노란 아래쪽 조각 놓기 (${state.placedSectors + 1}/8)`
      ));
    } else {
      tray.append(make('span', 'place-chip', '8조각을 모두 번갈아 이었어요! 위아래에 아직 곡선이 남아 있어요.'));
    }
    wb.append(tray);
    panel.append(wb);

    appendToolbar([], [
      button('더 잘게 나누어 보기', () => advanceSub(1, '16등분, 32등분, 64등분 버튼을 눌러 모양이 어떻게 바뀌는지 살펴봐요.'), {
        primary: true,
        disabled: !done8
      })
    ]);
    return;
  }

  if (state.sub === 1) {
    buildHeader(
      '활동 4 · 직사각형과 비교',
      state.explored32 ? '이어 붙인 도형의 가로와 세로 찾기' : '16·32·64등분으로 잘게 나누어 관찰하기',
      state.explored32
        ? '직사각형에 가까워졌어! 가로와 세로는 각각 원의 무엇과 같을까?'
        : '조각을 16등분, 32등분, 64등분으로 더 잘게 나누면 어떤 도형에 가까워질까?'
    );
    const wb = make('div', 'workbench');
    wb.append(buildSectorRearrangeSvg({
      slices: state.slices,
      placedCount: 8,
      showLabels: state.explored32,
      interactiveLabels: true,
      widthLabel: state.widthLabel,
      heightLabel: state.heightLabel,
      highlightRimHalf: svgVisualHint.highlightRimHalf,
      pickedSlot: pickedToken?.fromSlot || ''
    }));

    const subBar = make('div', 'subdiv-bar');
    for (const n of [8, 16, 32, 64]) {
      const btn = button(`${n}등분`, () => {
        pushUndo();
        state.slices = n;
        if (n >= 32) state.explored32 = true;
        sound.sfx.place();
        setFeedback(
          n >= 32
            ? `${n}등분하니 직사각형에 가까워졌어요! 이제 그림의 가로·세로 빈칸에 알맞은 말을 놓아요.`
            : `${n}등분 모습이에요. 32등분·64등분도 눌러 곡선이 펴지는 모습을 확인해 봐요.`,
          false
        );
        saveProgress();
        renderPanel();
      });
      btn.setAttribute('aria-pressed', String(state.slices === n));
      if (state.slices === n) btn.classList.add('primary');
      subBar.append(btn);
    }
    wb.append(subBar);

    if (state.explored32) {
      const tray = make('div', 'tray-row');
      for (const word of ['원주의 1/2', '반지름', '지름', '원주']) {
        const used = state.widthLabel === word || state.heightLabel === word;
        tray.append(makeTokenButton(`dimword:${word}`, word, {used, disabled: false}));
      }
      wb.append(tray);
    }
    panel.append(wb);

    appendToolbar([], [
      button('가로·세로 확인', () => {
        if (!state.explored32) return;
        if (state.widthLabel === '원주의 1/2' && state.heightLabel === '반지름') {
          sound.sfx.success();
          advanceSub(2, '가로 = 원주의 1/2, 세로 = 반지름! 이제 반지름 5 cm 등불 천의 넓이를 계산해요.');
          return;
        }
        sound.sfx.wrong();
        if (state.widthLabel === '원주') {
          svgVisualHint.highlightRimHalf = true;
          setFeedback('원 둘레(원주)가 위쪽(분홍 호)과 아래쪽(파란 호)에 반씩 나뉘어 놓였어요! 위쪽 가로는 원주의 얼마일까요?', true);
        } else if (state.heightLabel === '지름') {
          setFeedback('부채꼴의 옆변 길이는 원의 중심에서 둘레까지인 반지름이에요!', true);
        } else {
          setFeedback('위쪽 분홍 호의 길이(가로)와 조각 옆변 길이(세로)가 원의 어느 부분인지 다시 맞춰 봐요.', true);
        }
        renderPanel();
      }, {primary: true, disabled: !state.explored32})
    ]);
    return;
  }

  // Sub 2: 반지름 5 cm, 원주율 3.14로 넓이 78.5 cm² 계산
  buildHeader(
    '활동 4 · 원의 넓이 구하기',
    '반지름 5 cm인 등불 천의 넓이 계산하기',
    '가로는 원주의 절반(5 × 3.14), 세로는 반지름(5 cm)이야. 천의 넓이는 몇 cm²일까?'
  );
  const wb = make('div', 'workbench');
  wb.append(buildSectorRearrangeSvg({
    slices: 64,
    placedCount: 8,
    showLabels: true,
    interactiveLabels: false,
    widthLabel: '원주의 1/2 (15.7 cm)',
    heightLabel: '반지름 (5 cm)'
  }));
  const formula = make('p', 'formula-line', '(원의 넓이) = (반지름) × (반지름) × 3.14 = 5 × 5 × 3.14');
  wb.append(formula);

  appendDecimalPad(wb, 'areaInput', 'cm²', val => {
    const num = Number(val);
    if (!val || Number.isNaN(num)) {
      sound.sfx.wrong();
      setFeedback('넓이를 숫자로 입력해 주세요.', true);
      renderPanel();
      return;
    }
    if (Math.abs(num - 78.5) < 1e-6) {
      sound.sfx.success();
      advanceStage(5, {
        stayOpen: false,
        feedbackMsg: '정답! 78.5 cm² 둥근 천을 재단했어요. 우체국 포장대로 걸어가요.'
      });
      return;
    }
    sound.sfx.wrong();
    if (Math.abs(num - 31.4) < 1e-6) {
      setFeedback('31.4는 테두리 한 바퀴 길이(cm)예요! 넓이는 반지름(5) × 반지름(5) × 3.14로 구해요.', true);
    } else if (Math.abs(num - 314) < 1e-6) {
      setFeedback('지름(10 cm)이 아니라 반지름(5 cm)을 두 번 곱해야 해요! 5 × 5 × 3.14를 계산해 봐요.', true);
    } else if (Math.abs(num - 15.7) < 1e-6) {
      setFeedback('15.7은 가로 길이(원주의 절반)예요. 여기에 세로(반지름 5 cm)를 곱해 넓이를 구해요!', true);
    } else {
      setFeedback('반지름 5 × 반지름 5 = 25예요. 25 × 3.14의 소수점 자리를 다시 확인해 봐요.', true);
    }
    renderPanel();
  }, '?');

  panel.append(wb);
  appendToolbar([], []);
}

// 활동 5: 우체국 포장대 · 가운데 창을 뚫은 천 포장 (수학 110~111쪽)
function renderStage5RingWrap() {
  if (state.sub === 0) {
    buildHeader(
      '활동 5 · 원의 넓이 활용',
      state.windowCut ? '빛이 나올 창을 뺀 천의 넓이 구하기' : '가운데 빛 창(반지름 2 cm) 비우기',
      state.windowCut
        ? '빛이 나올 창을 만들었어요. 큰 원 넓이에서 비워 낸 창 넓이를 빼 볼까?'
        : '동그란 천 가운데를 비워 등불 빛이 새어 나오게 하자. 바깥 반지름은 5 cm, 안쪽 창은 2 cm야.',
      'assets/circle-art/lantern-prop.png'
    );
    const wb = make('div', 'workbench');
    const ringSvg = buildRingSealSvg({
      windowCut: state.windowCut,
      mode: 'cut'
    });
    if (!state.windowCut) ringSvg.dataset.dropSlot = 'cut-window';
    wb.append(ringSvg);

    if (!state.windowCut) {
      const tray = make('div', 'tray-row');
      tray.append(makeTokenButton('cut:r2', '반지름 2 cm 둥근 창 비우기'));
      wb.append(tray);
      panel.append(wb);
      appendToolbar([], []);
      return;
    }

    wb.append(make('p', 'formula-line', '큰 원 넓이(78.5 cm²) − 작은 창 넓이(2 × 2 × 3.14 = 12.56 cm²)'));
    appendDecimalPad(wb, 'ringAreaInput', 'cm²', val => {
      const num = Number(val);
      if (!val || Number.isNaN(num)) {
        sound.sfx.wrong();
        setFeedback('남은 천의 넓이를 숫자로 입력해 주세요.', true);
        renderPanel();
        return;
      }
      if (Math.abs(num - 65.94) < 1e-6) {
        sound.sfx.success();
        advanceSub(1, '65.94 cm² 완성! 이제 포장 상자에 길이와 넓이 표찰을 구분해 붙여요.');
        return;
      }
      sound.sfx.wrong();
      if (Math.abs(num - 263.76) < 1e-6 || Math.abs(num - 301.44) < 1e-6 || Math.abs(num - 314) < 1e-6) {
        setFeedback('지름(10 cm, 4 cm)이 아니라 반지름(5 cm, 2 cm)을 각각 두 번 곱해 넓이를 구한 뒤 빼야 해요! 78.5 − 12.56을 계산해 봐요.', true);
      } else if (Math.abs(num - 50.24) < 1e-6) {
        setFeedback('50.24는 4×4×3.14(지름 4 cm)나 78.5−3×3×3.14(반지름 차 5−2=3 cm) 등 다른 식에서도 나와요. 각 반지름(5 cm, 2 cm) 넓이인 78.5에서 12.56을 빼 봐요.', true);
      } else if (Math.abs(num - 28.26) < 1e-6) {
        setFeedback('28.26은 3×3×3.14(반지름 차 5−2=3 cm)나 78.5−4×4×3.14(지름 4 cm) 등 다른 식에서도 나와요. 각 반지름(5 cm, 2 cm) 넓이인 78.5에서 12.56을 빼 봐요.', true);
      } else if (Math.abs(num - 31.4) < 1e-6 || Math.abs(num - 18.84) < 1e-6) {
        setFeedback('둘레(원주)가 아니라 넓이(반지름×반지름×3.14)를 구해야 해요! 큰 원 넓이(78.5)에서 작은 창 넓이(12.56)를 빼 봐요.', true);
      } else if (Math.abs(num - 91.06) < 1e-6) {
        setFeedback('가운데 창을 잘라 비웠으니 큰 원 넓이에서 작은 원 넓이를 빼야 해요!', true);
      } else if (Math.abs(num - 12.56) < 1e-6) {
        setFeedback('12.56 cm²는 비워 낸 작은 창의 넓이예요. 78.5에서 12.56을 뺀 남은 천 넓이를 구해 봐요!', true);
      } else {
        setFeedback('78.50 − 12.56을 소수 둘째 자리까지 차근차근 빼 봐요.', true);
      }
      renderPanel();
    }, '?');

    panel.append(wb);
    appendToolbar([], []);
    return;
  }

  // Sub 1: 가장자리 한 바퀴 길이(31.4 cm)와 남은 천 넓이(65.94 cm²) 표찰 붙이기
  buildHeader(
    '활동 5 · 길이와 넓이 표찰 봉인',
    '등불 소포에 길이·넓이 표찰 붙이기',
    '같은 등불 봉인에서 가장자리 한 바퀴 길이와 남은 천의 넓이를 알맞은 표찰에 붙여 줄래?'
  );
  const wb = make('div', 'workbench');
  wb.append(buildRingSealSvg({
    windowCut: true,
    mode: 'tags',
    rimTag: state.rimTag,
    areaTag: state.areaTag,
    highlightTarget: svgVisualHint.highlightTarget,
    pickedSlot: pickedToken?.fromSlot || ''
  }));

  const tray = make('div', 'tray-row');
  for (const tag of ['31.4 cm', '65.94 cm²', '31.4 cm²', '65.94 cm']) {
    const used = state.rimTag === tag || state.areaTag === tag;
    tray.append(makeTokenButton(`sealtag:${tag}`, tag, {used, disabled: false}));
  }
  wb.append(tray);
  panel.append(wb);

  appendToolbar([], [
    button('소포 봉인하고 들기', () => {
      if (!state.rimTag || !state.areaTag) {
        sound.sfx.wrong();
        setFeedback('가장자리 길이 표찰과 남은 천 넓이 표찰 두 곳을 모두 붙여 주세요.', true);
        renderPanel();
        return;
      }
      if (state.rimTag === '31.4 cm' && state.areaTag === '65.94 cm²') {
        state.sealedParcel = true;
        sound.sfx.stamp();
        advanceStage(6, {
          stayOpen: false,
          feedbackMsg: '등불 소포 봉인 완료! 토끼가 소포를 들었어요. 바다 선착장으로 배달해요!'
        });
        return;
      }
      sound.sfx.wrong();
      const rimWrong = state.rimTag !== '31.4 cm';
      const areaWrong = state.areaTag !== '65.94 cm²';
      svgVisualHint.highlightTarget = rimWrong && areaWrong ? 'both' : rimWrong ? 'rim' : 'area';
      if (state.rimTag === '65.94 cm²' && state.areaTag === '31.4 cm') {
        setFeedback('두 표찰의 자리가 서로 바뀌었어요! 길이는 cm, 넓이는 cm² 단위를 확인해 맞바꿔 붙여 봐요.', true);
      } else if (state.rimTag.endsWith('cm²') || state.areaTag.endsWith('cm')) {
        setFeedback('단위를 살펴봐요! 한 바퀴 테두리 길이는 cm, 덮는 천의 넓이는 cm²로 나타내요.', true);
      } else if (rimWrong && areaWrong) {
        setFeedback('바깥 가장자리 한 바퀴 길이(10 × 3.14)와 남은 천 넓이(65.94)가 서로 바뀌지 않았는지 확인해요.', true);
      } else if (rimWrong) {
        setFeedback('남은 천의 넓이는 맞았어요! 바깥 가장자리 한 바퀴 길이(10 × 3.14) 표찰만 다시 확인해요.', true);
      } else {
        setFeedback('가장자리 한 바퀴 길이는 맞았어요! 빛 창을 뺀 남은 천의 넓이(78.5 − 12.56) 표찰만 다시 확인해요.', true);
      }
      renderPanel();
    }, {primary: true})
  ]);
}

// 활동 6: 바다 선착장 · 완성한 테두리가 실제 등불 창에 맞고 그 자리에 첫 불빛이 들어오는 장면
function renderStage6HarborMount() {
  buildHeader(
    '활동 6 · 등불 창과 첫 불빛',
    state.sealAttached ? '등불 창에 첫 불빛이 들어왔어요!' : '완성한 테두리를 실제 등불 창에 맞추기',
    state.sealAttached
      ? '네가 만든 테두리가 등불 창에 꼭 맞아 첫 불빛이 들어왔어! 이제 선착장 등불을 모두 이어 켜자.'
      : '기다리던 소포가 왔어! 완성한 원형 천 테두리를 선착장 등불의 둥근 창 틀에 맞춰 줄래?',
    'assets/circle-art/lantern-prop.png'
  );
  const wb = make('div', 'workbench');
  const mountSvg = buildHarborLanternWindowSvg({
    attached: state.sealAttached,
    nudge: svgVisualHint.nudgeSlot
  });
  if (!state.sealAttached) mountSvg.dataset.dropSlot = 'lantern-mount';
  wb.append(mountSvg);

  const tray = make('div', 'tray-row');
  if (!state.sealAttached) {
    tray.append(makeTokenButton('mount:seal', '완성한 원형 천 테두리 맞추기 (65.94 cm²)'));
  } else {
    tray.append(make('span', 'place-chip', '테두리(바깥 5 cm · 빛 창 2 cm)가 등불 창에 맞물려 첫 불빛이 켜졌어요!'));
  }
  wb.append(tray);
  panel.append(wb);

  appendToolbar([], [
    button('선착장 네 등불 이어 켜기', () => {
      sound.sfx.delivery();
      advanceStage(7, {
        stayOpen: true,
        feedbackMsg: '첫 불빛을 시작으로 선착장의 네 등불이 차례로 켜지고 있어요!'
      });
    }, {primary: true, disabled: !state.sealAttached})
  ]);
}

// 활동 7(보상): 실제 선착장 캡처 배경 위 첫 불빛 창 등불 + 연속 등불 점등 + 완성 엽서
function renderStage7LanternReward() {
  buildHeader(
    '배달 완료 · 단원 마무리',
    '선착장에 켜진 첫 불빛과 배달 엽서',
    '이제 마지막 배에도 불이 보여! 네가 고친 수레로 옮긴 등불 창에 불빛이 환하게 들어왔어.'
  );

  const stageBox = make('div', 'reward-stage');
  const bg = make('img', 'reward-backdrop');
  bg.src = 'assets/circle-art/ending-harbor.jpg';
  bg.alt = '노을빛 선착장 부두의 나무 등불 네 개에 불빛이 켜지는 장면';
  bg.onerror = () => { if (harborBackdropUrl) bg.src = harborBackdropUrl; else bg.remove(); };
  stageBox.append(bg);

  const row = make('div', 'reward-lantern-row');
  row.id = 'rewardLanternRow';

  // 플레이어가 만든 원형 테두리 창에 들어온 대표 첫 불빛 등불 (윤곽선 보존)
  const heroItem = make('div', 'reward-hero-lantern');
  heroItem.append(buildMiniSealBadgeSvg('lit-lantern'), make('span', '', '빛 창 첫 불빛'));
  row.append(heroItem);

  ['첫째 등불', '둘째 등불', '셋째 등불', '마지막 배 등불'].forEach((name, idx) => {
    const item = make('div', 'reward-lantern-item' + (idx < state.litCount ? ' lit' : ''));
    const img = make('img');
    img.src = 'assets/circle-art/lantern-prop.png';
    img.alt = name;
    item.append(img, make('span', '', name));
    row.append(item);
  });
  stageBox.append(row, make('p', 'reward-caption', '완성한 테두리가 등불 창에 꼭 맞고 그 자리에서 켜진 불빛이 부두를 밝혀요'));
  panel.append(stageBox);

  // 학생이 완성한 띠와 천이 남는 기념 엽서
  const postcard = make('div', 'postcard-box');
  const w1 = make('div', 'postcard-work');
  const w1Text = make('div');
  w1Text.append(
    make('strong', '', '바퀴에 꼭 맞는 띠 (원주)'),
    make('small', '', '지름 10 cm × 3.14 = 31.4 cm · 예비 바퀴 지름 8 cm')
  );
  w1.append(buildMiniSealBadgeSvg('wheel'), w1Text);

  const w2 = make('div', 'postcard-work');
  const w2Text = make('div');
  w2Text.append(
    make('strong', '', '빛이 나올 창 등불 천 (원의 넓이)'),
    make('small', '', '큰 원 78.5 cm² − 창 12.56 cm² = 65.94 cm²')
  );
  w2.append(buildMiniSealBadgeSvg('lit-lantern'), w2Text);

  postcard.append(w1, w2);
  panel.append(postcard);

  const fb = make('p', 'feedback-line', feedback.text || '한 번 눌러 등불이 차례로 켜지는 장면을 다시 볼 수 있어요.');
  panel.append(fb);

  const bar = make('div', 'toolbar-row');
  const left = make('div', 'toolbar-left');
  left.append(
    button('✨ 불빛 다시 켜 보기', () => playLanternLightingSequence(true)),
    button('처음부터 다시 하기', confirmRestartInline)
  );
  const right = make('div', 'toolbar-right');
  right.append(button('선착장 산책하기', () => dialog.close(), {primary: true}));
  bar.append(left, right);
  panel.append(bar);
}

function playLanternLightingSequence(replay = false) {
  clearLightingTimers();
  const items = () => panel.querySelectorAll('#rewardLanternRow .reward-lantern-item');
  const nodes = items();
  if (!nodes.length) return;

  nodes.forEach(n => n.classList.remove('lit'));
  state.litCount = 0;
  sync3DProps();
  if (replay) sound.sfx.select();

  [140, 440, 740, 1040].forEach((delay, idx) => {
    lightingTimers.push(setTimeout(() => {
      state.litCount = idx + 1;
      sync3DProps();
      const cur = items();
      if (cur[idx]) cur[idx].classList.add('lit');
      if (idx === 3) {
        sound.sfx.delivery();
        saveProgress();
      } else {
        sound.sfx.place();
      }
    }, delay));
  });
}

// ============================================================================
// 통합 토큰 ↔ 슬롯 적용 (드래그 놓기와 탭 두 번이 100% 동일한 결과 생성)
// ============================================================================
function applyTokenToSlot(tokenStr, slotId) {
  const [kind, val] = tokenStr.split(':');

  // Stage 1A: 띠 감기
  if (kind === 'wrap' && (slotId === 'wheel-rim-slot' || slotId === 'auto')) {
    if (state.wrapQuarters < 4) {
      pushUndo();
      state.wrapQuarters = Math.min(4, state.wrapQuarters + 1);
      svgVisualHint.highlightRim = true;
      sound.sfx.place();
      setFeedback(
        state.wrapQuarters === 4
          ? '바퀴 테두리를 한 바퀴 모두 감았어요! 원의 둘레를 원주라고 해요.'
          : `바퀴 테두리의 ${state.wrapQuarters}/4만큼 감았어요. 끝까지 이어 감아 봐요!`,
        false
      );
      saveProgress();
      renderPanel();
      return true;
    }
  }

  // Stage 1B: 다각형 대어 보기
  if (kind === 'poly' && (slotId === 'poly-wheel' || slotId === 'auto')) {
    pushUndo();
    if (val === 'hex') state.showHex = true;
    if (val === 'square') state.showSquare = true;
    sound.sfx.place();
    const both = state.showHex && state.showSquare;
    setFeedback(
      both
        ? '정육각형(30 cm)과 정사각형(40 cm)을 모두 대어 보았어요! 이제 원주의 범위를 채워 봐요.'
        : val === 'hex'
          ? '안쪽 정육각형의 둘레는 지름 10 cm의 3배인 30 cm예요. 바깥쪽 정사각형도 대어 봐요!'
          : '바깥쪽 정사각형의 둘레는 지름 10 cm의 4배인 40 cm예요. 안쪽 정육각형도 대어 봐요!',
      false
    );
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 1B: 원주 부등식 숫자 카드
  if (kind === 'circnum' && (slotId === 'circ-low' || slotId === 'circ-high')) {
    pushUndo();
    if (slotId === 'circ-low') {
      if (state.estCircHigh === val) state.estCircHigh = '';
      state.estCircLow = val;
    } else {
      if (state.estCircLow === val) state.estCircLow = '';
      state.estCircHigh = val;
    }
    sound.sfx.place();
    setFeedback(`${val} cm 카드를 놓았어요.`, false);
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 2A: 두 바퀴 띠 펼치기
  if (kind === 'unroll' && (slotId === val || slotId === 'auto')) {
    pushUndo();
    if (val === 'w10') state.unrolled10 = true;
    if (val === 'w20') state.unrolled20 = true;
    sound.sfx.place();
    setFeedback(
      state.unrolled10 && state.unrolled20
        ? '두 바퀴에 모두 맞는 설명을 골라요.'
        : '나머지 바퀴의 띠도 펼쳐서 지름과 비교해 봐요.',
      false
    );
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 2B: 지름 10 cm 바퀴에 띠 감아 보기
  if (kind === 'strip10' && (slotId === 'wheel10' || slotId === 'auto')) {
    const num = Number(val);
    pushUndo();
    state.wheel10Strip = num;
    if (num === 31.4) {
      sound.sfx.success();
      setFeedback('딱 맞아요! (원주) = (지름 10 cm) × 3.14 = 31.4 cm예요.', false);
    } else if (num === 15.7) {
      sound.sfx.wrong();
      setFeedback('반바퀴만 감겼어요! 반지름(5 cm)이 아니라 지름(10 cm)에 3.14를 곱한 길이를 골라 봐요.', true);
    } else {
      sound.sfx.wrong();
      setFeedback('두 바퀴나 감겨서 남아요! 지름 10 cm × 3.14로 한 바퀴 길이를 찾아봐요.', true);
    }
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 2C: 예비 띠(25.12 cm)를 보조 바퀴에 끼우기
  if (kind === 'spare' && slotId.startsWith('sparewheel:')) {
    const d = Number(slotId.split(':')[1]);
    pushUndo();
    state.spareWheelD = d;
    if (d === 8) {
      sound.sfx.success();
      setFeedback('정답이에요! (지름) = 25.12 ÷ 3.14 = 8 cm인 바퀴에 꼭 맞아요.', false);
    } else if (d === 6) {
      sound.sfx.wrong();
      setFeedback('지름 6 cm 바퀴(원주 18.84 cm)에는 25.12 cm 띠가 남아요! 25.12 ÷ 3.14를 계산해 봐요.', true);
    } else {
      sound.sfx.wrong();
      setFeedback('지름 12 cm 바퀴에는 25.12 cm 띠가 짧아 다 감기지 않아요! 25.12 ÷ 3.14를 확인해 봐요.', true);
    }
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 3A: 넓이 어림 정사각형 맞추기
  if (kind === 'areasq' && (slotId === 'circle-frame' || slotId === 'auto')) {
    pushUndo();
    if (val === 'inner') state.showInnerSq = true;
    if (val === 'outer') state.showOuterSq = true;
    sound.sfx.place();
    setFeedback(
      state.showInnerSq && state.showOuterSq
        ? '안쪽(50 cm²)과 바깥쪽(100 cm²) 정사각형을 모두 맞췄어요! 모눈 보기도 눌러 비교해 볼 수 있어요.'
        : val === 'inner'
          ? '안쪽 초록 정사각형은 네 직각삼각형을 합쳐 50 cm²예요. 바깥쪽 정사각형도 맞춰 봐요!'
          : '바깥쪽 주황 정사각형은 10 cm × 10 cm = 100 cm²예요. 안쪽 정사각형도 맞춰 봐요!',
      false
    );
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 3B: 넓이 부등식 숫자 카드
  if (kind === 'areanum' && (slotId === 'area-low' || slotId === 'area-high')) {
    pushUndo();
    if (slotId === 'area-low') {
      if (state.estAreaHigh === val) state.estAreaHigh = '';
      state.estAreaLow = val;
    } else {
      if (state.estAreaLow === val) state.estAreaLow = '';
      state.estAreaHigh = val;
    }
    sound.sfx.place();
    setFeedback(`${val} cm² 카드를 놓았어요.`, false);
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 4A: 8등분 조각 위아래 번갈아 놓기
  if (kind === 'sector' && (slotId === 'sector-comb' || slotId === 'auto')) {
    if (state.placedSectors < 8) {
      pushUndo();
      state.placedSectors++;
      sound.sfx.place();
      setFeedback(
        state.placedSectors === 8
          ? '8조각을 위아래 번갈아 모두 이어 붙였어요! 전체 넓이는 원래 원과 똑같아요.'
          : `${state.placedSectors}/8조각을 이어 붙였어요. 다음 조각도 번갈아 놓아 봐요!`,
        false
      );
      saveProgress();
      renderPanel();
      return true;
    }
  }

  // Stage 4B: 가로·세로 이름표 붙이기
  if (kind === 'dimword' && (slotId === 'rect-width' || slotId === 'rect-height')) {
    pushUndo();
    svgVisualHint.highlightRimHalf = false;
    if (slotId === 'rect-width') {
      if (state.heightLabel === val) state.heightLabel = '';
      state.widthLabel = val;
    } else {
      if (state.widthLabel === val) state.widthLabel = '';
      state.heightLabel = val;
    }
    sound.sfx.place();
    setFeedback(`‘${val}’ 표찰을 놓았어요.`, false);
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 5A: 가운데 빛 창(반지름 2 cm) 비우기
  if (kind === 'cut' && (slotId === 'cut-window' || slotId === 'auto')) {
    if (!state.windowCut) {
      pushUndo();
      state.windowCut = true;
      sound.sfx.place();
      setFeedback('반지름 2 cm 빛 창을 비웠어요! 큰 원(78.5 cm²)에서 작은 창 넓이(12.56 cm²)를 빼 봐요.', false);
      saveProgress();
      renderPanel();
      return true;
    }
  }

  // Stage 5B: 길이(31.4 cm)와 넓이(65.94 cm²) 표찰 붙이기
  if (kind === 'sealtag' && (slotId === 'tag-rim' || slotId === 'tag-area')) {
    pushUndo();
    svgVisualHint.highlightTarget = '';
    if (slotId === 'tag-rim') {
      if (state.areaTag === val) state.areaTag = '';
      state.rimTag = val;
    } else {
      if (state.rimTag === val) state.rimTag = '';
      state.areaTag = val;
    }
    sound.sfx.place();
    setFeedback(`‘${val}’ 표찰을 붙였어요.`, false);
    saveProgress();
    renderPanel();
    return true;
  }

  // Stage 6: 선물 봉인을 선착장 나무 등불에 달기
  if (kind === 'mount' && (slotId === 'lantern-mount' || slotId === 'auto')) {
    if (!state.sealAttached) {
      pushUndo();
      state.sealAttached = true;
      sound.sfx.success();
      setFeedback('완성한 원형 테두리가 선착장 등불에 꼭 맞게 달렸어요! 이제 불빛을 켜요.', false);
      saveProgress();
      renderPanel();
      return true;
    }
  }

  return false;
}

const SLOT_PAIR_FIELD = {
  'circ-low': ['estCircLow', 'circ-high', 'estCircHigh'],
  'circ-high': ['estCircHigh', 'circ-low', 'estCircLow'],
  'area-low': ['estAreaLow', 'area-high', 'estAreaHigh'],
  'area-high': ['estAreaHigh', 'area-low', 'estAreaLow'],
  'rect-width': ['widthLabel', 'rect-height', 'heightLabel'],
  'rect-height': ['heightLabel', 'rect-width', 'widthLabel'],
  'tag-rim': ['rimTag', 'tag-area', 'areaTag'],
  'tag-area': ['areaTag', 'tag-rim', 'rimTag']
};

const TAP_SLOP_PX = 24;
function isSameSourceTap(cur, hitSlotId, hitTokenId, dist) {
  if (dist > TAP_SLOP_PX) return false;
  return cur.fromSlot ? hitSlotId === cur.fromSlot : hitTokenId === cur.token;
}
console.assert(
  SLOT_PAIR_FIELD['tag-rim'][1] === 'tag-area' &&
  SLOT_PAIR_FIELD['tag-area'][1] === 'tag-rim' &&
  isSameSourceTap({fromSlot: '', token: 'sealtag:31.4 cm'}, '', 'sealtag:31.4 cm', 12) === true &&
  isSameSourceTap({fromSlot: 'tag-rim', token: 'sealtag:65.94 cm²'}, 'tag-rim', '', 12) === true &&
  isSameSourceTap({fromSlot: 'tag-rim', token: 'sealtag:65.94 cm²'}, 'tag-area', '', 12) === false &&
  isSameSourceTap({fromSlot: '', token: 'sealtag:31.4 cm'}, '', 'sealtag:31.4 cm', 30) === false,
  '송장 슬롯 쌍 대칭 및 미세 터치 탭 판정 불변식 오류'
);

function swapTwoSlots(fromSlot, toSlot) {
  const pair = SLOT_PAIR_FIELD[fromSlot];
  if (!pair || pair[1] !== toSlot) return false;
  const [k1, , k2] = pair;
  if (!state[k1] && !state[k2]) return false;
  pushUndo();
  svgVisualHint.highlightTarget = '';
  svgVisualHint.highlightRimHalf = false;
  [state[k1], state[k2]] = [state[k2], state[k1]];
  sound.sfx.place();
  setFeedback(
    state[k1] && state[k2]
      ? '두 표찰의 자리를 서로 맞바꿨어요.'
      : `‘${state[k2] || state[k1]}’ 항목을 옮겼어요.`,
    false
  );
  saveProgress();
  renderPanel();
  return true;
}

function clearSingleSlot(slotId) {
  const pair = SLOT_PAIR_FIELD[slotId];
  if (!pair || !state[pair[0]]) return false;
  const prev = state[pair[0]];
  pushUndo();
  svgVisualHint.highlightTarget = '';
  svgVisualHint.highlightRimHalf = false;
  state[pair[0]] = '';
  sound.sfx.select();
  setFeedback(`‘${prev}’ 항목을 떼어 목록으로 되돌렸어요.`, false);
  saveProgress();
  renderPanel();
  return true;
}

// ============================================================================
// 포인터 조작: 바퀴 테두리 따라 끌기 + 토큰 드래그 + 탭 두 번(선택 → 목표 탭)
// ============================================================================
panel.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || stripDrag) return;
  suppressSlotClickUntil = -Infinity;

  // 1) Stage 0 · Stage 1A 수레바퀴 테두리/둘레 띠 직접 끌기·누르기
  const wheelTouchSvg = e.target.closest('[data-wheel-touch="rim"]');
  if (wheelTouchSvg && canWrapWheelDirectly() && !pickedToken) {
    e.preventDefault();
    rimDrag = {
      id: e.pointerId,
      svg: wheelTouchSvg,
      svgId: wheelTouchSvg.id || 'introWheelBand',
      startQuarters: state.wrapQuarters,
      liveQuarters: state.wrapQuarters,
      moved: false,
      x: e.clientX,
      y: e.clientY,
      lastDeg: wheelRimDeg(wheelTouchSvg, e.clientX, e.clientY),
      sweptDeg: 0
    };
    return;
  }

  // 띠 끝을 직접 잡을 때만 당김을 시작한다. 보조 버튼은 기존 두 번 탭 방식을 쓴다.
  const unrollRow = e.target.closest('[data-unroll-wheel]');
  if (e.target.closest('[data-strip-grip]') && unrollRow && state.stage === 2 && state.sub === 0 && !pickedToken) {
    const wid = unrollRow.dataset.unrollWheel;
    if ((wid === 'w10' && !state.unrolled10) || (wid === 'w20' && !state.unrolled20)) {
      e.preventDefault();
      const key = wid === 'w10' ? 'pull10' : 'pull20';
      stripDrag = {id:e.pointerId, row:unrollRow, key, wid, initial:state[key], current:state[key], startX:e.clientX};
      unrollRow.classList.add('strip-held');
      unrollRow.ownerSVGElement.classList.remove('show-strip-demo');
      unrollRow.querySelector('.strip-prompt').textContent='오른쪽으로 당겨요';
      unrollRow.setPointerCapture(e.pointerId);
      return;
    }
  }

  // 3) 드래그 가능한 토큰 버튼
  const tokenEl = e.target.closest('[data-token]');
  if (tokenEl && !tokenEl.disabled) {
    e.preventDefault();
    tokenDrag = {
      id: e.pointerId,
      token: tokenEl.dataset.token,
      label: tokenEl.dataset.tokenLabel || tokenEl.textContent.trim(),
      fromSlot: '',
      x: e.clientX,
      y: e.clientY,
      moved: false
    };
    return;
  }

  // 4) 이미 붙여 둔 슬롯 항목 끌기 또는 탭(선택 / 맞바꾸기)
  const slotTokenEl = e.target.closest('[data-slot-token]');
  if (slotTokenEl) {
    e.preventDefault();
    tokenDrag = {
      id: e.pointerId,
      token: slotTokenEl.dataset.slotToken,
      label: slotTokenEl.dataset.tokenLabel || slotTokenEl.textContent.trim(),
      fromSlot: slotTokenEl.dataset.dropSlot || '',
      x: e.clientX,
      y: e.clientY,
      moved: false
    };
  }
});

dialog.addEventListener('pointermove', e => {
  if (stripDrag?.id === e.pointerId) {
    const drag = stripDrag;
    drag.current = stripPosition(drag,e);
    previewWheelStrip(drag.row, drag.current / 1000);
    return;
  }
  if (rimDrag?.id === e.pointerId) {
    if (!rimDrag.svg) return;
    const deg = wheelRimDeg(rimDrag.svg, e.clientX, e.clientY);
    if (deg !== null) {
      if (rimDrag.lastDeg !== null) {
        let delta = deg - rimDrag.lastDeg;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        rimDrag.sweptDeg = Math.max(0, rimDrag.sweptDeg + delta);
      }
      rimDrag.lastDeg = deg;
    }
    if (Math.hypot(e.clientX - rimDrag.x, e.clientY - rimDrag.y) > TAP_SLOP_PX) rimDrag.moved = true;
    if (!rimDrag.moved || deg === null) return;
    const nextLive = stepWheelQuarterOnDrag(rimDrag.liveQuarters, rimDrag.startQuarters, deg, rimDrag.sweptDeg);
    if (nextLive !== rimDrag.liveQuarters) {
      rimDrag.liveQuarters = nextLive;
      const previewSvg = decorateInteractiveWheelSvg(
        buildWheelWrapSvg({quarters: rimDrag.liveQuarters, sub: 0, highlightRim: true}),
        rimDrag.svgId || 'introWheelBand',
        rimDrag.liveQuarters
      );
      rimDrag.svg.replaceWith(previewSvg);
      rimDrag.svg = previewSvg;
    }
    return;
  }

  if (tokenDrag?.id === e.pointerId) {
    if (Math.hypot(e.clientX - tokenDrag.x, e.clientY - tokenDrag.y) > 8) tokenDrag.moved = true;
    if (!tokenDrag.moved) return;
    dragGhost.hidden = false;
    if (dragGhost.dataset.ghostLabel !== tokenDrag.label) {
      dragGhost.dataset.ghostLabel = tokenDrag.label;
      renderUnitText(dragGhost, tokenDrag.label);
    }
    dragGhost.style.left = `${e.clientX}px`;
    dragGhost.style.top = `${e.clientY}px`;
    panel.querySelectorAll('[data-drop-over]').forEach(el => delete el.dataset.dropOver);
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop-slot]');
    if (over && over.dataset.dropSlot) over.dataset.dropOver = 'true';
  }
});

function stripPosition(drag,event){
  const length = Number(drag.row.dataset.stripLength) * drag.row.getScreenCTM().a;
  return Math.max(0, Math.min(1000, drag.initial + Math.round(1000*(event.clientX-drag.startX)/length)));
}

function finishPointerGesture(e) {
  if (stripDrag?.id === e.pointerId) {
    const drag = stripDrag;
    stripDrag = null;
    drag.row.classList.remove('strip-held');
    drag.row.querySelector('.strip-prompt').textContent='띠 끝 잡기';
    lastPointerCommitAt = performance.now();
    if(e.type==='pointerup')drag.current=stripPosition(drag,e);
    if(e.type==='pointercancel'){
      previewWheelStrip(drag.row, drag.initial / 1000);
    }else if(drag.current>=985){
      applyTokenToSlot('unroll:'+drag.wid,drag.wid);
    }else if(drag.current!==drag.initial){
      pushUndo();
      state[drag.key]=drag.current;
      saveProgress();
      renderPanel();
    }
    return;
  }
  if (rimDrag?.id === e.pointerId) {
    const cur = rimDrag;
    rimDrag = null;
    if (e.type !== 'pointerup') {
      renderPanel();
      return;
    }
    lastPointerCommitAt = performance.now();
    const nextQ = cur.moved
      ? Math.min(4, Math.max(cur.startQuarters + (cur.liveQuarters > cur.startQuarters ? 0 : 1), cur.liveQuarters))
      : Math.min(4, state.wrapQuarters + 1);
    commitWheelRimQuarters(nextQ);
    return;
  }

  if (tokenDrag?.id === e.pointerId) {
    const cur = tokenDrag;
    tokenDrag = null;
    dragGhost.hidden = true;
    panel.querySelectorAll('[data-drop-over]').forEach(el => delete el.dataset.dropOver);
    if (e.type !== 'pointerup') return;
    lastPointerCommitAt = performance.now();

    const hitEl = document.elementFromPoint(e.clientX, e.clientY);
    const hitSlotId = hitEl?.closest('[data-drop-slot]')?.dataset.dropSlot || '';
    const hitTokenId = hitEl?.closest('[data-token]')?.dataset.token || '';
    const dist = Math.hypot(e.clientX - cur.x, e.clientY - cur.y);
    const effectiveMoved = cur.moved && !isSameSourceTap(cur, hitSlotId, hitTokenId, dist);

    if (effectiveMoved) {
      if (hitSlotId) {
        pickedToken = null;
        if (cur.fromSlot) {
          if (cur.fromSlot === hitSlotId) {
            setFeedback('같은 자리에 그대로 두었어요.', false);
            renderPanel();
          } else if (!swapTwoSlots(cur.fromSlot, hitSlotId)) {
            setFeedback('그 자리에는 놓을 수 없어요. 안내된 빈칸에 놓아 주세요.', true);
            renderPanel();
          }
        } else if (!applyTokenToSlot(cur.token, hitSlotId)) {
          setFeedback('그 자리에는 놓을 수 없어요. 안내된 빈칸에 놓아 주세요.', true);
          renderPanel();
        }
      } else if (cur.fromSlot && hitEl?.closest('.tray-row')) {
        pickedToken = null;
        clearSingleSlot(cur.fromSlot);
      } else {
        pickedToken = null;
        setFeedback('놓을 자리 바깥에 놓아 선택을 취소했어요.', false);
        renderPanel();
      }
      return;
    }

    // 이동 없이 탭(또는 같은 항목 안 24px 이내 미세 이동 탭)한 경우
    if (cur.fromSlot) {
      suppressSlotClickUntil = performance.now() + 320;
      if (pickedToken && pickedToken.fromSlot !== cur.fromSlot) {
        const prevPick = pickedToken;
        pickedToken = null;
        if (prevPick.fromSlot) {
          if (!swapTwoSlots(prevPick.fromSlot, cur.fromSlot)) {
            setFeedback('그 자리에는 놓을 수 없어요. 안내된 빈칸에 놓아 주세요.', true);
            renderPanel();
          }
        } else if (!applyTokenToSlot(prevPick.id, cur.fromSlot)) {
          setFeedback('그 자리에는 놓을 수 없어요. 안내된 빈칸에 놓아 주세요.', true);
          renderPanel();
        }
        return;
      }
    } else if (pickedToken?.fromSlot && pickedToken.id === cur.token) {
      const slotToClear = pickedToken.fromSlot;
      pickedToken = null;
      clearSingleSlot(slotToClear);
      return;
    }

    const isSamePick = cur.fromSlot
      ? pickedToken?.fromSlot === cur.fromSlot
      : (!pickedToken?.fromSlot && pickedToken?.id === cur.token);
    if (isSamePick) {
      pickedToken = null;
      sound.sfx.select();
      setFeedback('선택을 취소했어요.', false);
      renderPanel();
    } else {
      pickedToken = cur.fromSlot
        ? {id: cur.token, label: cur.label, fromSlot: cur.fromSlot}
        : {id: cur.token, label: cur.label};
      sound.sfx.select();
      setFeedback(
        cur.fromSlot
          ? `‘${cur.label}’ 선택됨 · 맞바꿀 자리나 아래 목록을 눌러요.`
          : `‘${cur.label}’ 선택됨 · 놓을 자리를 눌러요.`,
        false
      );
      renderPanel();
    }
  }
}

dialog.addEventListener('pointerup', finishPointerGesture);
window.addEventListener('pagehide', () => {
  if(stripDrag && stripDrag.current !== stripDrag.initial){
    pushUndo();
    state[stripDrag.key]=stripDrag.current;
    saveProgress();
  }
});
dialog.addEventListener('pointercancel', finishPointerGesture);

// 슬롯 탭 처리 (탭 두 번: 토큰 선택 후 슬롯 탭! 또는 단일 목표 활동에서 슬롯 바로 탭)
panel.addEventListener('click', e => {
  if (e.detail !== 0 && performance.now() < suppressSlotClickUntil) {
    suppressSlotClickUntil = -Infinity;
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (
    e.detail !== 0 &&
    performance.now() - lastPointerCommitAt < 380 &&
    (canWrapWheelDirectly() || e.target.closest('[data-token],[data-drag-handle]'))
  ) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (e.detail === 0) {
    const kbTok = e.target.closest('[data-token]');
    if (kbTok && !kbTok.disabled) {
      const tokId = kbTok.dataset.token;
      const tokLabel = kbTok.dataset.tokenLabel || kbTok.textContent.trim();
      if (pickedToken?.fromSlot && pickedToken.id === tokId) {
        const slotToClear = pickedToken.fromSlot;
        pickedToken = null;
        clearSingleSlot(slotToClear);
        return;
      }
      pickedToken = (!pickedToken?.fromSlot && pickedToken?.id === tokId) ? null : {id: tokId, label: tokLabel};
      sound.sfx.select();
      setFeedback(pickedToken ? `‘${tokLabel}’ 선택됨 · 놓을 자리를 눌러요.` : '선택을 취소했어요.', false);
      renderPanel();
      return;
    }
  }
  const slotEl = e.target.closest('[data-drop-slot]');
  if (!slotEl || !slotEl.dataset.dropSlot) {
    if (pickedToken?.fromSlot && e.target.closest('.tray-row') && !e.target.closest('button')) {
      const slotToClear = pickedToken.fromSlot;
      pickedToken = null;
      clearSingleSlot(slotToClear);
    }
    return;
  }
  const slotId = slotEl.dataset.dropSlot;

  if (pickedToken) {
    const curPick = pickedToken;
    pickedToken = null;
    if (curPick.fromSlot) {
      if (curPick.fromSlot === slotId) {
        sound.sfx.select();
        setFeedback('선택을 취소했어요.', false);
        renderPanel();
      } else if (!swapTwoSlots(curPick.fromSlot, slotId)) {
        setFeedback('그 자리에는 놓을 수 없어요. 안내된 빈칸에 놓아 주세요.', true);
        renderPanel();
      }
    } else {
      applyTokenToSlot(curPick.id, slotId);
    }
    return;
  }

  // 보조 편의: 첫 부탁·1단계 바퀴 직접 클릭 및 예비 바퀴·빛 창·선착장 슬롯 직접 탭 지원
  if (canWrapWheelDirectly() && slotId === 'wheel-rim-slot') {
    commitWheelRimQuarters(Math.min(4, state.wrapQuarters + 1));
  } else if (state.stage === 2 && state.sub === 2 && slotId.startsWith('sparewheel:')) {
    applyTokenToSlot('spare:25.12', slotId);
  } else if (state.stage === 5 && state.sub === 0 && slotId === 'cut-window') {
    applyTokenToSlot('cut:r2', slotId);
  } else if (state.stage === 6 && slotId === 'lantern-mount') {
    applyTokenToSlot('mount:seal', slotId);
  }
});

panel.addEventListener('keydown', e => {
  const grip = e.target.closest('[data-strip-grip][role=button]');
  if(grip && (e.key==='Enter' || e.key===' ')){
    e.preventDefault();
    const id=grip.closest('[data-unroll-wheel]').dataset.unrollWheel;
    applyTokenToSlot('unroll:'+id,id);
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-wheel-touch="rim"]') && canWrapWheelDirectly()) {
    e.preventDefault();
    commitWheelRimQuarters(Math.min(4, state.wrapQuarters + 1));
  }
});

// ============================================================================
// 메뉴 · 처음부터 다시 하기 · 월드 핀 동기화
// ============================================================================
function resetAllProgress() {
  clearLightingTimers();
  state = initialState();
  pickedToken = null;
  harborBackdropUrl = '';
  setFeedback('', false);
  saveProgress();
  dialog.close();
  scene.setIsland('main', 'start');
  renderWorldHud();
  $('live').textContent = '모모의 우편함 앞 길부터 새로 시작해요.';
}

function confirmRestartInline() {
  const existing = panel.querySelector('.confirm-restart');
  if (existing) {
    existing.remove();
    return;
  }
  const box = make('div', 'confirm-restart');
  box.append(make('p', '', '지금 진행 기록을 지우고 모모의 첫 부탁부터 다시 시작할까요?'));
  const row = make('div', 'tray-row');
  row.append(
    button('계속 이어하기', () => box.remove(), {primary: true}),
    button('처음부터 다시 시작', resetAllProgress)
  );
  box.append(row);
  panel.append(box);
  // 완료 화면처럼 내용이 긴 창에서는 확인 상자가 화면 아래로 밀려 안 보이므로 보이는 곳까지 내린다.
  box.scrollIntoView({block: 'nearest'});
}

function openMenuDialog() {
  scene.stop();
  scene.pause(true);
  dialog.classList.add('post-menu');
  const head = make('div', 'panel-head');
  head.append(make('span', 'place-chip', '도토리마을 우체국'), make('span', 'step-chip', '메뉴'));
  const h2 = make('h2', '', '둥근 등불 배달 수첩');
  h2.id = 'panelTitle';
  panel.replaceChildren(head, h2);

  const grid = make('div', 'menu-progress-grid');
  const names = [
    '1. 바퀴 띠·원주',
    '2. 원주율·지름',
    '3. 넓이 어림',
    '4. 조각·넓이 계산',
    '5. 빛 창 포장',
    '6. 선착장 등불'
  ];
  names.forEach((label, idx) => {
    const stepNum = idx + 1;
    const cls = state.stage === 7 || state.stage > stepNum
      ? 'menu-stage-pill done'
      : state.stage === stepNum || (state.stage === 0 && stepNum === 1)
        ? 'menu-stage-pill current'
        : 'menu-stage-pill';
    grid.append(make('div', cls, label));
  });
  panel.append(grid);

  panel.append(make('p', '', state.stage === 7
    ? '모든 배달을 마치고 선착장에 등불이 켜졌어요! 산책하거나 불빛 장면을 다시 볼 수 있어요.'
    : `현재 목표: ${currentMeta().place} · ${currentMeta().title}`));

  const mainActions = make('div', 'tray-row');
  mainActions.append(button('마을로 돌아가기', () => dialog.close(), {primary: true}));
  if (state.stage === 7 || scene.near(currentStop())) {
    mainActions.append(button(state.stage === 7 ? '등불·엽서 다시 보기' : '현재 활동 열기', openActivityDialog));
  }
  panel.append(mainActions);

  const camActions = make('div', 'tray-row');
  camActions.append(
    button('내 위치 따라가기', () => { scene.follow(); dialog.close(); }),
    button('마을 전체 보기', () => { scene.overview(); dialog.close(); }),
    button(sound.enabled ? '♪ 소리 끄기' : '♪ 소리 켜기', async () => {
      await sound.toggle();
      refreshSoundButton();
      openMenuDialog();
    })
  );
  panel.append(camActions);

  if (state.stage > 0 || state.wrapQuarters > 0) {
    const resetRow = make('div', 'tray-row');
    resetRow.append(button('처음부터 다시 하기', confirmRestartInline));
    panel.append(resetRow);
  }

  const perfDetails = make('details', 'menu-help');
  const perfSummary = make('summary', '', '성능·저장 기록 확인');
  const sortedDt = [...walkFrameSamples].sort((a, b) => a - b);
  const avgMs = sortedDt.length ? sortedDt.reduce((a, b) => a + b, 0) / sortedDt.length : 16.7;
  const p95Ms = sortedDt.length ? sortedDt[Math.min(sortedDt.length - 1, Math.floor(sortedDt.length * 0.95))] : 16.7;
  const p99Ms = sortedDt.length ? sortedDt[Math.min(sortedDt.length - 1, Math.floor(sortedDt.length * 0.99))] : 16.7;
  const avgFps = +(1000 / Math.max(1, avgMs)).toFixed(1);
  let storageKeys = [];
  try { storageKeys = storage ? Object.keys(storage) : []; } catch {}
  const carryState = Boolean(scene.world.player.carry.visible);
  const perfText = make('p', '',
    `다운로드 ${perfMetrics.downloadMs ?? '-'}ms · 장면생성 ${perfMetrics.sceneBuildMs ?? '-'}ms · 셰이더 ${perfMetrics.shaderWarmupMs ?? '-'}ms · 첫화면 ${perfMetrics.firstHudMs ?? '-'}ms | ` +
    `보행 표본 ${sortedDt.length}프레임 · 평균 ${avgFps} FPS · p95 ${p95Ms.toFixed(1)}ms · p99 ${p99Ms.toFixed(1)}ms | ` +
    `고유 저장키 ${SAVE_KEY} · 소포들기 ${carryState ? '켜짐' : '꺼짐'} · 현재 브라우저 키 [${storageKeys.join(', ')}]`
  );
  perfDetails.append(perfSummary, perfText);
  panel.append(perfDetails);

  if (!dialog.open) dialog.showModal();
}

pin.onclick = handlePrimaryWorldAction;
$('follow').onclick = () => scene.follow();
$('close').onclick = () => dialog.close();
$('menu').onclick = openMenuDialog;

dialog.addEventListener('cancel', e => {
  if (pickedToken) {
    e.preventDefault();
    pickedToken = null;
    setFeedback('선택을 취소했어요.', false);
    renderPanel();
  }
});

dialog.addEventListener('close', () => {
  clearLightingTimers();
  if (state.stage === 7 && state.litCount < 4) {
    state.litCount = 4;
    saveProgress();
  }
  rimDrag = null;
  stripDrag = null;
  tokenDrag = null;
  pickedToken = null;
  dragGhost.hidden = true;
  dialog.classList.remove('post-menu');
  dialog.scrollTop = 0;
  scene.pause(false);
  renderWorldHud();
});

worldCanvas.addEventListener('pointerdown', e => {
  if (dialog.open || !e.isPrimary || e.button !== 0) return;
  worldTap = {id: e.pointerId, x: e.clientX, y: e.clientY};
});
worldCanvas.addEventListener('pointerup', e => {
  if (worldTap?.id !== e.pointerId) return;
  const tap = worldTap;
  worldTap = null;
  if (dialog.open || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) return;
  const p = scene.project(currentStop());
  if (p && Math.abs(e.clientX - p.x) <= 54 && e.clientY >= p.y - 20 && e.clientY <= p.y + 88) {
    handlePrimaryWorldAction();
  }
});

addEventListener('keydown', e => {
  if (e.code === 'KeyE' && !dialog.open && (state.stage === 7 || scene.near(currentStop()))) {
    openActivityDialog();
  }
});
window.addEventListener('pagehide', saveProgress);

let lastPinTrack = 0;
let lastRafNow = 0;
const walkFrameSamples = [];
const harborHudAnchor = {x: 0, y: 0, z: 0};
function trackMarkers(now) {
  if (lastRafNow > 0 && !dialog.open && !document.hidden) {
    const dt = now - lastRafNow;
    if (dt > 2 && dt < 200 && (scene.moving || scene.world.player.moving > 0.01 || walkFrameSamples.length < 60)) {
      walkFrameSamples.push(dt);
      if (walkFrameSamples.length > 240) walkFrameSamples.shift();
    }
  }
  lastRafNow = now;
  if (!dialog.open && now - lastPinTrack >= 33) {
    lastPinTrack = now;
    const p = scene.project(currentStop());
    if (p && !pin.hidden) {
      const blocks = [$('task'), $('movement'), document.querySelector('header')].map(el => el.getBoundingClientRect());
      const pos = placePin(p, pin.offsetWidth, pin.offsetHeight, {width: innerWidth, height: innerHeight}, blocks);
      pin.style.left = `${Math.round(pos.x)}px`;
      pin.style.top = `${Math.round(pos.y)}px`;
      pin.classList.toggle('offscreen', pos.shifted);
      pin.style.setProperty('--direction', `${Math.round(Math.atan2(p.y - innerHeight / 2, p.x - innerWidth / 2) * 180 / Math.PI)}deg`);
    }
    if (state.stage === 7) {
      const h = scene.point('H');
      const hud = $('harborLanternHud');
      if (h) {
        harborHudAnchor.x = h.x;
        harborHudAnchor.y = h.y + 0.68;
        harborHudAnchor.z = h.z + 2.05;
        const lp = scene.world.screen(harborHudAnchor);
        hud.style.left = `${Math.round(lp.x)}px`;
        hud.style.top = `${Math.round(lp.y)}px`;
        hud.classList.toggle('offview', lp.x < -80 || lp.x > innerWidth + 80 || lp.y < -60 || lp.y > innerHeight + 100);
      }
    }
  }
  requestAnimationFrame(trackMarkers);
}

// 초기 복원 및 시작 위치 설정
$('saved').textContent = (state.stage > 0 || state.wrapQuarters > 0) ? '저장된 배달 준비를 이어가요' : '자동 저장 준비됨';
const bootStop = Object.hasOwn(PLACES, state.resumeStop) ? state.resumeStop : (state.stage === 7 ? 'H' : 'start');
if (bootStop !== 'start') {
  scene.setIsland('main', bootStop);
}
renderWorldHud();
requestAnimationFrame(now => {
  perfMetrics.firstHudMs = Math.round(now - bootT0);
  trackMarkers(now);
});

// 로컬 검수용 읽기 인터페이스 (실제 플레이는 모두 화면 조작으로 수행)
window.circlePostDebug = {
  SAVE_KEY,
  perfMetrics,
  get state() { return structuredClone(state); },
  scene
};
