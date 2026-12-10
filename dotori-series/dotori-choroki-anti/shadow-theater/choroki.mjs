// Shared 3D village journey for Porongi's Sunset Shadow Theater (각도 편 / 이동 편).
// Request -> Workbench -> Riverside Shadow Theater Show -> Report back to Porongi -> Done.
import {createScene} from './scene.mjs';
import {duskLanterns} from './dusk-lanterns.mjs';
import {attachChoroki} from './kitten-player.mjs';
import {landscape, ENTRANCE} from './landscape-props.mjs';
import {placePin} from './pin-layout.mjs';
import {exhibit} from './exhibit.mjs';
import {saveStagePart, clearStagePart} from './stage-store.mjs';
import {createPerformanceWidget} from './performance.mjs';

const $ = id => document.getElementById(id);
export function make(tag, cls = '', text = '') {
 const e = document.createElement(tag);
 if (cls) e.className = cls;
 if (text) e.textContent = text;
 return e;
}
let ghostClickUntil = 0, ghostX = 0, ghostY = 0;
if (typeof document !== 'undefined') {
 document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') ghostClickUntil = 0;
 }, true);
 document.addEventListener('click', e => {
  if (e.detail > 0 && performance.now() < ghostClickUntil && Math.hypot(e.clientX - ghostX, e.clientY - ghostY) < 24) {
   ghostClickUntil = 0;
   e.preventDefault();
   e.stopImmediatePropagation();
  }
 }, true);
}

export function wireTap(b, handler) {
 let touchId = null, sx = 0, sy = 0;
 const fire = e => {
  b.dataset.tapCount = String((Number(b.dataset.tapCount) || 0) + 1);
  handler(e);
 };
 b.addEventListener('pointerdown', e => {
  if (b.disabled || e.pointerType !== 'touch' || !e.isPrimary) return;
  touchId = e.pointerId;
  sx = e.clientX;
  sy = e.clientY;
 });
 b.addEventListener('pointermove', e => {
  if (e.pointerId === touchId && Math.hypot(e.clientX - sx, e.clientY - sy) > 14) touchId = null;
 });
 b.addEventListener('pointercancel', e => {
  if (e.pointerId === touchId) touchId = null;
 });
 b.addEventListener('pointerup', e => {
  if (e.pointerId !== touchId) return;
  touchId = null;
  if (b.disabled) return;
  const r = b.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
  // Chromium can drop click right after a captured drag, OR fire a ghost click onto underlying DOM if handler closes/replaces UI.
  ghostClickUntil = performance.now() + 400;
  ghostX = e.clientX;
  ghostY = e.clientY;
  fire(e);
 });
 b.addEventListener('click', e => {
  if (b.disabled) return;
  fire(e);
 });
 return b;
}
export function button(label, handler, primary = false) {
 const b = make('button', primary ? 'primary' : '', label);
 b.type = 'button';
 return wireTap(b, handler);
}

let audio;
export function chime(good = true) {
 try {
  audio ??= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.setValueAtTime(good ? 660 : 240, t);
  if (good) o.frequency.setValueAtTime(880, t + 0.09);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + 0.26);
 } catch {}
}

export function start(ep) {
 const dialog = $('dialog'), panel = $('dialogBody'), pin = $('stopPin');
 const askArt = ep.askArt ?? 'assets/theater-first.webp';
 for (const src of [ep.portrait, 'assets/choroki.webp', ep.helper?.portrait, askArt]) {
  if (src) { const pre = new Image(); pre.src = src; }
 }
 const PLACES = { [ep.home]: ep.homeName, P: '노을 그림자 공방', H: '강가 그림자극 무대' };
 const LEGS = [
  { kind: 'ask', stop: ep.home },
  { kind: 'work', stop: 'P' },
  { kind: 'show', stop: 'H' },
  { kind: 'thanks', stop: ep.home },
  { kind: 'done', stop: null }
 ];
 const SHOW = 2;
 const fresh = () => ({ leg: 0, step: 0, at: 'start', work: {}, result: null });

 function restore(raw) {
  try {
   const s = JSON.parse(raw);
   if (!Number.isInteger(s.leg) || s.leg < 0 || s.leg >= LEGS.length || !Number.isInteger(s.step) || s.step < 0) return fresh();
   const work = s.work && typeof s.work === 'object' && !Array.isArray(s.work) ? s.work : {};
   for (const k of Object.keys(work)) {
    if (!work[k] || typeof work[k] !== 'object' || Array.isArray(work[k])) delete work[k];
   }
   const st = {
    leg: s.leg,
    step: Math.min(s.step, ep.steps.length - 1),
    at: typeof s.at === 'string' && (s.at === 'start' || Object.hasOwn(PLACES, s.at)) ? s.at : 'start',
    work,
    result: ep.check(s.result) ? s.result : null
   };
   if (st.leg >= SHOW && !st.result) {
    st.leg = 1;
    st.step = ep.steps.length - 1;
   }
   return st;
  } catch {
   return fresh();
  }
 }

 let state = fresh();
 try { state = restore(localStorage.getItem(ep.key)); } catch {}
 if (state.result) saveStagePart(ep.part, state.result);

 function save() {
  try {
   localStorage.setItem(ep.key, JSON.stringify(state));
   $('saved').textContent = '진행 저장됨';
  } catch {
   $('saved').textContent = '이 브라우저에는 저장할 수 없어요';
  }
 }
 const leg = () => LEGS[state.leg];

 const scene = createScene($('world'), renderWorld);
 let walker = null;
 attachChoroki(scene.world).then(w => { walker = w; }).catch(e => console.error('초록이 모델을 불러오지 못했어요', e));

 const homePoint = scene.point(ep.home);
 const [offsetX, offsetZ] = ep.homeApproach ?? [1.4, 0];
 homePoint.x += offsetX;
 homePoint.z += offsetZ;

 const show = exhibit(scene.world, ep.exhibitSpot, ep.exhibitKind);
 const props = landscape(scene.world, [...ENTRANCE, ...ep.landscape]);
 duskLanterns(scene.world, [[-9.7,-4.8,1.28,3.4],[3.35,4.55,.78,3.3],[9.58,14.3,.67,3.7],[10.05,17.14,.72,3.6]]);
 let art = null;
 let cueFrame = 0, summary = false, replayOnArrival = false;
 const canvas = $('world');
 canvas.dataset.performance = 'still';
 function paintResult() {
  if (state.result) {
   saveStagePart(ep.part, state.result);
   art = ep.draw(state.result);
   show.paint(art);
  }
 }
 function settlePerformance() {
  if(!cueFrame)return;
  cancelAnimationFrame(cueFrame);
  cueFrame=0;
  art.render(1);
  show.refresh();
  canvas.dataset.performance='still';
 }
 function playStagePerformance() {
  if(!art||!scene.near('H'))return;
  settlePerformance();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const began=performance.now(), duration=art.both?1650:1100;
  let lastTick=-Infinity;
  canvas.dataset.performance='playing';
  const tick=now=>{
   const progress=Math.min(1,(now-began)/duration);
   if(progress===1||now-lastTick>=66){
    art.render(progress);
    show.refresh();
    lastTick=now;
   }
   if(progress<1)cueFrame=requestAnimationFrame(tick);
   else{cueFrame=0;canvas.dataset.performance='still';}
  };
  cueFrame=requestAnimationFrame(tick);
 }
 const resultImage = (cls = 'result-art') => {
  const img = make('img', cls);
  img.src = art.card.toDataURL();
  img.alt = ep.resultAlt;
  return img;
 };

 function worldText() {
  const k = leg().kind, where = PLACES[leg().stop];
  if (k === 'ask') return [ep.resident + '의 부탁', ep.resident + '에게 가요', where + '에서 기다리고 있어요.', '부탁 듣기'];
  if (k === 'work') return [ep.unit, ep.workTitle, '노을 그림자 공방 작업대에서 해요.', state.step ? '이어 하기' : '작업대 열기'];
  if (k === 'show') return ['첫 공연 개막', ep.showTitle, '강가 그림자극 무대로 가요.', '첫 공연 보기'];
  return [ep.resident + '에게 알리기', ep.resident + '에게 돌아가요', where + '에서 기다리고 있어요.', '이야기하기'];
 }

 function renderWorld() {
  const l = leg();
  $('task').classList.toggle('first-scene', l.kind === 'ask');
  show.show(!!state.result && (state.leg > SHOW || (state.leg === SHOW && show.visible)));
  if (l.kind === 'done') {
   const nearStage=scene.near('H');
   if(replayOnArrival){
    scene.walk('H');
    if(nearStage){
     replayOnArrival=false;
     playStagePerformance();
    }
   }
   $('eyebrow').textContent = '첫 공연 완료';
   $('title').textContent = ep.doneTitle;
   $('hint').textContent = '강가 무대에서 언제든 다시 공연을 볼 수 있어요.';
   pin.hidden = true;
   const acts = [
    button('공연 결과 보기', () => open(), true),
    nearStage?button('무대 공연 다시 보기',playStagePerformance):button('강가 무대로 가기', () => {
     replayOnArrival=true;
     scene.walk('H');
     scene.travel('H');
    })
   ];
   if (ep.otherHref) {
    acts.push(button(ep.otherLabel, () => { location.href = ep.otherHref; }));
   }
   $('actions').replaceChildren(...acts);
   return;
  }
  const near = scene.near(l.stop), [eyebrow, title, hint, act] = worldText();
  if (near && scene.moving) scene.stop();
  if (near && l.stop && state.at !== l.stop) { state.at = l.stop; save(); }
  if (l.kind === 'show' && near && !show.visible) { show.pop(); chime(); }
  scene.walk(l.stop);
  $('eyebrow').textContent = eyebrow;
  $('title').textContent = title;
  $('hint').textContent = near ? '도착했어요.' : hint;
  $('actions').replaceChildren(button(near ? act : PLACES[l.stop] + ' 쪽으로 걷기', go, true));
  pin.textContent = PLACES[l.stop];
  pin.classList.toggle('ready', near);
  pin.hidden = false;
 }

 function go() {
  const l = leg();
  if (l.kind !== 'done' && !scene.near(l.stop)) { scene.travel(l.stop); return; }
  if (l.stop) { state.at = l.stop; save(); }
  open();
 }

 function open() {
  settlePerformance();
  summary=false;
  scene.stop();
  scene.pause(true);
  ({ ask: renderAsk, work: renderStep, show: renderShow, thanks: renderThanks, done: renderDone })[leg().kind]();
  if (!dialog.open) dialog.showModal();
 }

 function next() { state.leg++; state.step = 0; save(); }
 function heading(kicker, title) {
  panel.replaceChildren(make('p', 'panel-kicker', kicker), make('h2', '', title));
  panel.lastChild.id = 'panelTitle';
  dialog.scrollTop = 0;
 }
 function line(portrait, who, text) {
  const card = make('div', 'story'), face = make('img');
  face.src = portrait;
  face.alt = '';
  const words = make('p');
  words.append(make('b', 'who', who), document.createTextNode(text));
  card.append(face, words);
  panel.append(card);
 }

 function renderAsk() {
  heading(PLACES[ep.home], ep.resident + '의 부탁');
  const thing = make('div', 'risk'), pic = make('img', 'first-quest-art');
  pic.src = askArt;
  pic.alt = ep.object;
  pic.width = 840;
  pic.height = 560;
  thing.append(pic);
  panel.append(thing);
  line(ep.portrait, ep.resident, '“' + ep.request + '”');
  panel.append(button('부탁 받고 노을 그림자 공방으로', () => { next(); leave('P'); }, true));
  if (ep.otherHref) {
   panel.append(button(ep.otherSwitchLabel || ep.otherLabel, () => { location.href = ep.otherHref; }));
  }
 }

 function renderStep() {
  const s = ep.steps[state.step], last = state.step === ep.steps.length - 1;
  state.work[state.step] ??= {};
  const saved = state.work[state.step];
  heading(ep.workPlace + ' · ' + (state.step + 1) + '/' + ep.steps.length, s.title);
  const stage = make('div', 'stage'), controls = make('div', 'controls'), message = make('p', 'message');
  // Theatre frame picture behind the board; the veil keeps lines and labels readable.
  stage.style.background = 'linear-gradient(#fffdf399,#fffdf3b3),url("assets/theater-desk-frame.webp") center/cover';
  const nextButton = button(last ? ep.sealButton : '다음 단계', () => {
   if (!last) { state.step++; save(); renderStep(); return; }
   const result = ep.result(state.work);
   if (!ep.check(result)) { message.textContent = '앞 단계를 다시 확인해요.'; return; }
   state.result = result;
   saveStagePart(ep.part, result);
   next();
   paintResult();
   chime();
   heading('노을 그림자 공방', '공연 준비를 마쳤어요');
   panel.append(resultImage(), make('p', 'sealed', ep.sealed));
   panel.append(button('강가 그림자극 무대로 가기', () => leave('H'), true));
  }, true);
  message.setAttribute('role', 'status');
  nextButton.disabled = true;
  let finished = false;
  const progress = make('ol', 'dots');
  ep.steps.forEach((_, i) => progress.append(make('li', i < state.step ? 'past' : i === state.step ? 'now' : '')));
  panel.append(progress, stage, controls, message, nextButton);
  s.run({
   stage, controls, saved, work: state.work,
   keep(data) { Object.assign(saved, data); save(); },
   say(text) { if (finished) return; message.textContent = text; message.classList.remove('good'); },
   warn(text) { finished = false; nextButton.disabled = true; message.textContent = text; message.classList.remove('good'); },
   goTo(i) { state.step = i; save(); renderStep(); },
   done(text) {
    finished = true;
    message.textContent = '✓ ' + text;
    message.classList.add('good');
    if (!saved.done) { saved.done = true; save(); chime(); }
    nextButton.disabled = false;
    $('live').textContent = text;
   }
  });
 }

 function renderShow() {
  summary=true;
  paintResult();
  heading('강가 그림자극 무대 · 첫 공연', ep.showTitle);
  panel.append(createPerformanceWidget(ep.part, state.result));
  line(ep.helper.portrait, ep.helper.name, '“' + ep.helper.line + '”');
  panel.append(button(ep.resident + '에게 공연 소식 알리기', () => { next(); leave(ep.home); }, true));
 }

 function renderThanks(){
  heading(PLACES[ep.home], ep.resident+'에게 그림자 공연을 보여줬어요');
  const stage=make('div','gift-scene');
  const portrait=(src,name)=>{
   const img=make('img','gift-actor');
   img.src=src; img.alt=name;
   return img;
  };
  const finalFrame=ep.draw(state.result);
  const direction=finalFrame.both?(finalFrame.motionPart.finale==='flip'?'밀기·뒤집기':'밀기·90° 돌리기'):'';
  const work=make('img','gift-work');work.src=finalFrame.card.toDataURL();
  work.alt=finalFrame.both?'노을 조명 아래로 이동한 새 인형의 그림자':ep.resultAlt;
  const reward=make('img','reward-art');reward.src='assets/reward-shadow-show.webp';reward.alt='강가 노을 아래 포롱이·초록이·포리가 그림자극 무대를 둘러싸고 보는 장면';reward.onerror=()=>reward.remove();panel.append(reward);
  stage.append(portrait('assets/badge-choroki.webp','초록이'),work,portrait('assets/gift-porong.webp',ep.resident));
  const speech=make('div','gift-speech');
  const reply=finalFrame.both?'네가 맞춘 노을 조명 아래에 새 인형이 등장했어. 두 장면이 이어져 한 편의 공연이 됐네!':ep.reply;
  for(const [who,text] of [[ep.resident,reply],['초록이',ep.chorokiReply]]){
   const row=make('p');row.append(make('strong','',who),document.createTextNode(text));speech.append(row);
  }
  panel.append(stage);
  if(finalFrame.both){
   panel.append(make('p','perf-badge',`조명 ${finalFrame.anglePart.beamAngle}° · 새 인형 ${direction}`));
  }
  panel.append(speech,button('마치기',()=>{next();chime();renderDone();},true));
 }

 function renderDone() {
  summary=true;
  paintResult();
  heading(ep.unit, ep.doneTitle);
  panel.append(createPerformanceWidget(ep.part, state.result));
  const notes = make('ul', 'notes');
  for (const n of ep.notes) notes.append(make('li', '', n));
  panel.append(notes);
  const doneRow = make('div', 'papers');
  if (ep.otherHref) {
   doneRow.append(button(ep.otherLabel, () => { location.href = ep.otherHref; }, true));
  }
  doneRow.append(button('강가 무대 다시 보기', () => {
   replayOnArrival=true;
   if(scene.near('H'))dialog.close();
   else leave('H');
  }, !ep.otherHref), button('닫기', () => dialog.close()));
  panel.append(doneRow);
  let armed = false;
  const reset = button('이 편 처음부터 다시 하기', () => {
   if (!armed) { armed = true; reset.textContent = '한 번 더 누르면 이 편 기록을 지우고 처음부터 시작해요'; return; }
   clearStagePart(ep.part);
   state = fresh();
   save();
   location.reload();
  });
  panel.append(reset);
 }

 wireTap(pin, go);
 wireTap($('follow'), () => scene.follow());
 wireTap($('close'), () => dialog.close());
 wireTap($('menu'), () => {
  settlePerformance();
  summary=false;
  scene.stop();
  scene.pause(true);
  heading(ep.unit, '오늘 배운 것과 무대 이동');
  const notes = make('ul', 'notes');
  for (const n of ep.notes) notes.append(make('li', '', n));
  panel.append(notes);
  if (ep.otherHref) {
   panel.append(button(ep.otherLabel, () => { location.href = ep.otherHref; }));
  }
  panel.append(button('처음 입장 화면으로', () => { location.href = 'index.html'; }));
  panel.append(button('닫기', () => dialog.close(), true));
  if (!dialog.open) dialog.showModal();
 });

 let walkAfterClose = null;
 function leave(stop) { walkAfterClose = stop; dialog.close(); }
 dialog.addEventListener('close', () => {
  const playHere=summary&&!walkAfterClose&&scene.near('H')&&!replayOnArrival;
  summary=false;
  scene.pause(false);
  renderWorld();
  if (walkAfterClose) scene.travel(walkAfterClose);
  else if(playHere)playStagePerformance();
  walkAfterClose = null;
 });

 let lastPin = 0;
 function track(now) {
  if (!dialog.open && !pin.hidden && now - lastPin >= 33) {
   lastPin = now;
   const step = leg(), p = scene.project(step.stop);
   if (p) {
    if (ep.exhibitKind !== 'rack' && step.kind === 'show' && show.visible) p.x -= 48;
    const blocks = [$('task'), $('movement'), document.querySelector('header')].map(e => e.getBoundingClientRect());
    const spot = placePin(p, pin.offsetWidth, pin.offsetHeight, { width: innerWidth, height: innerHeight }, blocks);
    pin.style.left = Math.round(spot.x) + 'px';
    pin.style.top = Math.round(spot.y) + 'px';
    pin.classList.toggle('offscreen', spot.shifted);
   }
  }
  requestAnimationFrame(track);
 }

 $('saved').textContent = state.leg || Object.keys(state.work).length ? '하던 일을 이어가요' : '자동 저장';
 paintResult();
 if(state.leg===SHOW&&state.at==='H'&&art)show.show(true);
 scene.setIsland('main', state.at);
 renderWorld();
 requestAnimationFrame(track);

 if (new URLSearchParams(location.search).has('qa')) {
  window.chorokiQA = {
   scene,
   state: () => state,
   legs: LEGS,
   show,
   props,
   get walker() { return walker; },
   teleport(stop) { scene.setIsland('main', stop); renderWorld(); }
  };
 }
}
