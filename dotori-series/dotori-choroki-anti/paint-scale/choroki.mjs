// Shared journey for Choroki sunset-alley episode: request -> workbench -> riverside exhibit -> report back -> done.
import {createScene} from './scene.mjs';
import {duskLanterns} from './dusk-lanterns.mjs';
import {attachChoroki} from './kitten-player.mjs';
import {landscape, ENTRANCE} from './landscape-props.mjs';
import {placePin} from './pin-layout.mjs';
import {exhibit} from './exhibit.mjs';

const $ = id => document.getElementById(id);
export function make(tag, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
export function button(label, handler, primary = false) {
  const b = make('button', primary ? 'primary' : '', label);
  b.type = 'button';
  b.addEventListener('click', handler);
  return b;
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
  const PLACES = { [ep.home]: ep.homeName, P: '노을 공방', H: '강가 전시장' };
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
      if (!Number.isInteger(s.leg) || s.leg < 0 || s.leg >= LEGS.length || !Number.isInteger(s.step) || s.step < 0) {
        return fresh();
      }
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
  // This episode's workbench is the cart right of the post office; stop in front of it (engine STOPS untouched).
  if (ep.workApproach) {
    const workPoint = scene.point('P');
    workPoint.x += ep.workApproach[0];
    workPoint.z += ep.workApproach[1];
  }

  const show = exhibit(scene.world, ep.exhibitSpot, ep.exhibitKind);
  const props = landscape(scene.world, [...ENTRANCE, ...ep.landscape]);
  duskLanterns(scene.world, [[-8.75,-2.2,1.15,3.4],[3.35,4.55,.78,3.3],[9.58,14.3,.67,3.7],[10.05,17.14,.72,3.6]]);
  let art = null;
  function paintResult() {
    if (state.result) {
      art = ep.draw(state.result);
      show.paint(art);
    }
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
    if (k === 'work') return [ep.unit, ep.workTitle, '노을 공방 물감 작업대에서 해요.', state.step || Object.keys(state.work[0] ?? {}).length ? '이어 하기' : '작업대 열기'];
    if (k === 'show') return ['강가 전시', ep.showTitle, '강가 전시장으로 가요.', '전시 보기'];
    return [ep.resident + '에게 알리기', ep.resident + '에게 돌아가요', where + '에서 기다리고 있어요.', '이야기하기'];
  }

  function renderWorld() {
    const l = leg();
    $('task').classList.toggle('first-scene', l.kind === 'ask');
    show.show(!!state.result && (state.leg > SHOW || (state.leg === SHOW && show.visible)));
    if (l.kind === 'done') {
      $('eyebrow').textContent = '전시 완료';
      $('title').textContent = ep.doneTitle;
      $('hint').textContent = '강가에서 두 물감 통의 눈금을 언제든 다시 볼 수 있어요.';
      pin.hidden = true;
      $('actions').replaceChildren(
        button('완성 기록 보기', () => open(), true),
        button('강가 전시 다시 보기', () => scene.travel('H'))
      );
      return;
    }
    const near = scene.near(l.stop), [eyebrow, title, hint, act] = worldText();
    if (l.kind === 'show' && near && !show.visible) {
      show.pop();
      chime();
    }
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
    if (l.kind !== 'done' && !scene.near(l.stop)) {
      scene.travel(l.stop);
      return;
    }
    if (l.stop) {
      state.at = l.stop;
      save();
    }
    open();
  }

  function open() {
    scene.stop();
    scene.pause(true);
    stopTrack();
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
    pic.src = 'assets/paint-scale-request-v2.webp';
    pic.alt = ep.object;
    pic.width = 840;
    pic.height = 560;
    thing.append(pic);
    panel.append(thing);
    line(ep.portrait, ep.resident, '“' + ep.request + '”');
    panel.append(button('부탁 받고 노을 공방으로', () => { next(); leave('P'); }, true));
  }

  function renderStep() {
    const s = ep.steps[state.step], last = state.step === ep.steps.length - 1;
    state.work[state.step] ??= {};
    const saved = state.work[state.step];
    heading(ep.workPlace + ' · ' + (state.step + 1) + '/' + ep.steps.length, s.title);
    const stage = make('div', 'stage'), controls = make('div', 'controls'), message = make('p', 'message');
    const nextButton = button(last ? ep.sealButton : '다음 주문으로', () => {
      if (!last) {
        state.step++;
        save();
        renderStep();
        return;
      }
      const result = ep.result(state.work);
      if (!ep.check(result)) {
        message.textContent = '앞 단계를 다시 확인해요.';
        return;
      }
      state.result = result;
      next();
      paintResult();
      chime();
      heading('노을 공방', '물감 주문을 모두 맞췄어요');
      panel.append(resultImage(), make('p', 'sealed', ep.sealed));
      panel.append(button('강가 전시장으로 가기', () => leave('H'), true));
    }, true);
    message.setAttribute('role', 'status');
    nextButton.disabled = true;
    let finished = false;
    const progress = make('ol', 'dots');
    ep.steps.forEach((_, i) => progress.append(make('li', i < state.step ? 'past' : i === state.step ? 'now' : '')));
    panel.append(progress, stage, controls, message, nextButton);
    s.run({
      stage,
      controls,
      saved,
      work: state.work,
      keep(data) { Object.assign(saved, data); save(); },
      say(text) {
        finished = false;
        nextButton.disabled = true;
        message.textContent = text;
        message.classList.remove('good');
        $('live').textContent = text;
      },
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
    heading('강가 전시장', ep.showTitle);
    panel.append(resultImage());
    line(ep.helper.portrait, ep.helper.name, '“' + ep.helper.line + '”');
    panel.append(button(ep.resident + '에게 알리러 가기', () => { next(); leave(ep.home); }, true));
  }

  function renderThanks(){
  heading(PLACES[ep.home], ep.resident+'에게 작품을 보여줬어요');
  const stage=make('div','gift-scene');
  const portrait=(src,name)=>{
   const img=make('img','gift-actor');
   img.src=src; img.alt=name;
   return img;
  };
  const reward=make('img','reward-art');reward.src='assets/reward-paint-scale.webp';reward.alt='동동이와 초록이가 물감 선반 앞에서 강가 그림을 칠하며 기뻐하는 장면';reward.onerror=()=>reward.remove();
  stage.append(portrait('assets/badge-choroki.webp','초록이'),resultImage('gift-work'),portrait('assets/gift-'+ep.home+'.webp',ep.resident));
  const speech=make('div','gift-speech');
  for(const [who,text] of [[ep.resident,ep.reply],['초록이',ep.chorokiReply]]){
   const row=make('p');row.append(make('strong','',who),document.createTextNode(text));speech.append(row);
  }
  panel.append(reward,stage,speech,button('마치기',()=>{next();chime();renderDone();},true));
 }

  function renderDone() {
    heading(ep.unit, ep.doneTitle);
    if (art) panel.append(resultImage());
    const notes = make('ul', 'notes');
    for (const n of ep.notes) notes.append(make('li', '', n));
    panel.append(notes);
    panel.append(button('강가 전시 다시 보기', () => leave('H'), true), button('닫기', () => dialog.close()));
    let armed = false;
    const reset = button('처음부터 다시 하기', () => {
      if (!armed) {
        armed = true;
        reset.textContent = '한 번 더 누르면 처음으로 돌아가요';
        return;
      }
      state = fresh();
      save();
      location.reload();
    });
    panel.append(reset);
  }

  pin.onclick = go;
  $('follow').onclick = () => scene.follow();
  const closeBtn = $('close');
  let closeTouchId = null, closeSx = 0, closeSy = 0, closedByTouchAt = 0;
  // A new tap starts its own gesture. Only the close gesture's trailing click is ignored.
  window.addEventListener('pointerdown', () => { closedByTouchAt = 0; }, true);
  window.addEventListener('click', e => {
    if (e.detail && closedByTouchAt && performance.now() - closedByTouchAt < 350) {
      closedByTouchAt = 0;
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  const closePanel = () => {
    if (!dialog.open) return;
    dialog.close();
    if (leg().kind === 'work') renderWorld();
  };
  closeBtn.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !e.isPrimary || closeTouchId !== null) return;
    closeTouchId = e.pointerId;
    closeSx = e.clientX;
    closeSy = e.clientY;
  });
  closeBtn.addEventListener('pointercancel', e => {
    if (e.pointerId === closeTouchId) closeTouchId = null;
  });
  closeBtn.addEventListener('pointerup', e => {
    if (e.pointerId !== closeTouchId) return;
    closeTouchId = null;
    if (dialog.open && Math.hypot(e.clientX - closeSx, e.clientY - closeSy) <= 14 &&
        closeBtn.contains(document.elementFromPoint(e.clientX, e.clientY))) {
      closedByTouchAt = performance.now();
      closePanel();
    }
  });
  closeBtn.onclick = closePanel;
  $('menu').onclick = () => {
    scene.stop();
    scene.pause(true);
    stopTrack();
    heading(ep.unit, '오늘 배운 것');
    const notes = make('ul', 'notes');
    for (const n of ep.notes) notes.append(make('li', '', n));
    panel.append(notes, button('닫기', () => dialog.close(), true));
    if (!dialog.open) dialog.showModal();
  };

  let walkAfterClose = null;
  function leave(stop) { walkAfterClose = stop; dialog.close(); }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    scene.pause(false);
    renderWorld();
    scheduleTrack();
    if (walkAfterClose) scene.travel(walkAfterClose);
    walkAfterClose = null;
  });

  let lastPin = 0, trackHandle = null;
  function stopTrack() {
    if (trackHandle !== null) {
      cancelAnimationFrame(trackHandle);
      trackHandle = null;
    }
  }
  function scheduleTrack() {
    if (trackHandle === null && !dialog.open) trackHandle = requestAnimationFrame(track);
  }
  function track(now) {
    trackHandle = null;
    if (dialog.open) return;
    if (!pin.hidden && now - lastPin >= 33) {
      lastPin = now;
      const step = leg(), p = scene.project(step.stop);
      if (p) {
        if (ep.exhibitKind === 'paint-scale' && step.kind === 'show' && show.visible) {
          p.x -= 68;
          p.y -= 36;
        }
        const blocks = [$('task'), $('movement'), document.querySelector('header')].map(e => e.getBoundingClientRect());
        const spot = placePin(p, pin.offsetWidth, pin.offsetHeight, { width: innerWidth, height: innerHeight }, blocks);
        pin.style.left = Math.round(spot.x) + 'px';
        pin.style.top = Math.round(spot.y) + 'px';
        pin.classList.toggle('offscreen', spot.shifted);
      }
    }
    scheduleTrack();
  }

  $('saved').textContent = state.leg || Object.keys(state.work).length ? '하던 일을 이어가요' : '자동 저장';
  paintResult();
  scene.setIsland('main', state.at);
  renderWorld();
  scheduleTrack();

  if (new URLSearchParams(location.search).has('qa')) {
    window.chorokiQA = {
      scene,
      state: () => state,
      legs: LEGS,
      show,
      props,
      open,
      get walker() { return walker; },
      teleport(stop) { scene.setIsland('main', stop); renderWorld(); }
    };
  }
}
