/**
 * momo-triangle-scene-v2.mjs
 * Version: 2.1.0-festival (독립 게임 「모모의 삼각 깃발 배달 · 마을 축제편」)
 *
 * 역할:
 * - 기존 3D 도토리마을 복사본(./scene.mjs)의 지도·캐릭터·카메라·조이스틱을 그대로 연결한다.
 * - 동도 항해와 섬 이동을 제거하고, 도토리마을(main) 내부 보행만으로 완결한다.
 * - 실제 보행 흐름: 초록 조끼 모모 앞(r0) -> 강가 우체국 작업대(P) -> 마을 선착장 축제 마당(H)
 * - 화면에 표시되는 문구에는 내부 위치 코드(r0/P/H)를 노출하지 않고 지명만 표시한다.
 * - 축제 마당(H) 도착 전에는 어떤 경로로도 전달 완료가 실행되지 않도록 차단한다.
 * - 작업대 열기 시 scene.pause(true), 닫기 시 scene.pause(false)와 scene.follow()를 호출한다.
 */

import { createScene } from './scene.mjs';
import * as THREE from './lib/three.module.min.js';
import { createFestivalFlagProp } from './festival-flag-prop.mjs';
import { MOMO_EVENTS, MOMO_WORKBENCH_STORAGE_KEY } from './momo-triangle-host-adapter-v2.mjs';

export const MODULE_VERSION = '2.1.0-festival';

const SPOTS = Object.freeze({
  MOMO: 'r0',
  PACK: 'P',
  FESTIVAL: 'H',
});

const MAIN_ISLAND = 'main';

const SPOT_NAMES = Object.freeze({
  r0: '초록 조끼 모모 앞',
  P: '강가 우체국 작업대',
  H: '마을 선착장 축제 마당',
});

function injectSceneStyles() {
  if (document.getElementById('momo-triangle-scene-v2-style')) return;
  const style = document.createElement('style');
  style.id = 'momo-triangle-scene-v2-style';
  style.textContent = `
    #village-canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
    }
    #movement {
      position: fixed;
      left: max(12px, env(safe-area-inset-left));
      bottom: max(12px, env(safe-area-inset-bottom));
      width: 132px;
      height: 132px;
      z-index: 15;
      pointer-events: auto;
      touch-action: none;
      display: grid;
      place-items: center;
    }
    #fieldPad { display: none; }
    #stick {
      width: 112px;
      height: 112px;
      border-radius: 999px;
      background: rgba(255, 253, 247, 0.78);
      border: 2.5px solid rgba(61, 122, 90, 0.6);
      box-shadow: 0 6px 18px rgba(32, 46, 36, 0.18);
      position: relative;
      touch-action: none;
    }
    #stickKnob {
      width: 48px;
      height: 48px;
      border-radius: 999px;
      background: #3d7a5a;
      border: 3px solid #fffdf7;
      box-shadow: 0 3px 10px rgba(24, 42, 30, 0.28);
      position: absolute;
      left: 50%;
      top: 50%;
      translate: -50% -50%;
      pointer-events: none;
    }
    #dialog {
      position: fixed;
      left: 50%;
      bottom: 164px;
      transform: translateX(-50%);
      max-width: min(460px, calc(100vw - 32px));
      padding: 10px 16px;
      border-radius: 16px;
      background: rgba(255, 253, 247, 0.96);
      border: 2px solid #d6ceb8;
      box-shadow: 0 8px 22px rgba(32, 46, 36, 0.16);
      color: #2c3a2f;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.45;
      z-index: 16;
      pointer-events: auto;
    }
    #dialog:empty {
      display: none;
    }
    .scene-controls-paused #movement,
    .scene-controls-paused #dialog {
      pointer-events: none;
      opacity: 0.22;
    }
    /* 768x1024 세로 태블릿: 좌하단 조이스틱과 우하단 행동 카드 나란히 배치 (겹침 없음) */
    @media (max-width: 820px) {
      #movement {
        width: 120px;
        height: 120px;
      }
      #stick {
        width: 104px;
        height: 104px;
      }
      #dialog {
        bottom: 156px;
      }
    }
    /* 좁은 모바일 세로 화면 대응 */
    @media (max-width: 560px) {
      #movement {
        width: 112px;
        height: 112px;
      }
      #stick {
        width: 96px;
        height: 96px;
      }
      #dialog {
        bottom: 244px;
      }
    }
  `;
  document.head.appendChild(style);
}

function ensureSceneDom(mountRoot) {
  injectSceneStyles();

  let canvas = mountRoot.querySelector('canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'village-canvas';
    mountRoot.innerHTML = '';
    mountRoot.appendChild(canvas);
  }

  let movement = document.getElementById('movement');
  if (!movement) {
    movement = document.createElement('div');
    movement.id = 'movement';
    movement.setAttribute('aria-label', '이동 조이스틱 영역');
    document.body.appendChild(movement);
  }

  let fieldPad = document.getElementById('fieldPad');
  if (!fieldPad) {
    fieldPad = document.createElement('div');
    fieldPad.id = 'fieldPad';
    fieldPad.hidden = true;
    fieldPad.setAttribute('aria-hidden', 'true');
    fieldPad.appendChild(document.createElement('div'));
    document.body.appendChild(fieldPad);
  }

  let stick = document.getElementById('stick');
  if (!stick) {
    stick = document.createElement('div');
    stick.id = 'stick';
    movement.appendChild(stick);
  }

  let stickKnob = document.getElementById('stickKnob');
  if (!stickKnob) {
    stickKnob = document.createElement('div');
    stickKnob.id = 'stickKnob';
    stick.appendChild(stickKnob);
  }

  let dialog = document.getElementById('dialog');
  if (!dialog) {
    dialog = document.createElement('div');
    dialog.id = 'dialog';
    dialog.setAttribute('role', 'status');
    dialog.setAttribute('aria-live', 'polite');
    document.body.appendChild(dialog);
  }

  return { canvas, fieldPad, stick, stickKnob, dialog };
}

export function mountMomoTriangleScene(entry = window.MomoTriangleFestivalEntry) {
  if (!entry || !entry.mountRoot || !entry.adapter) {
    throw new Error('window.MomoTriangleFestivalEntry를 찾을 수 없습니다. momo-triangle-3d-entry-v2.html 뒤에서 불러오세요.');
  }

  const dom = ensureSceneDom(entry.mountRoot);
  const objectiveText = document.getElementById('objectiveText');
  const spotLabel = document.getElementById('spotLabel');
  const contextActionBtn = document.getElementById('contextActionBtn');
  const guideBtn = document.getElementById('guideBtn');

  let scene = null;
  let lastGuidedKey = '';
  let paused = false;
  let dialogTimer = null;

  function showDialog(message, durationMs = 3600) {
    dom.dialog.textContent = message || '';
    if (dialogTimer) {
      clearTimeout(dialogTimer);
      dialogTimer = null;
    }
    if (message && durationMs > 0) {
      dialogTimer = setTimeout(() => {
        if (dom.dialog.textContent === message) {
          dom.dialog.textContent = '';
        }
      }, durationMs);
    }
  }

  function isOnMainIsland() {
    if (!scene) return false;
    return !scene.island || scene.island === MAIN_ISLAND;
  }

  function ensureMainIsland() {
    if (!scene) return;
    if (scene.island && scene.island !== MAIN_ISLAND && typeof scene.setIsland === 'function') {
      scene.setIsland(MAIN_ISLAND, SPOTS.FESTIVAL);
      if (typeof scene.follow === 'function') scene.follow();
    }
  }

  function isNearSpot(spotId) {
    if (!scene || typeof scene.near !== 'function') return false;
    try {
      return Boolean(scene.near(spotId));
    } catch {
      return false;
    }
  }

  // 축제 마당(기존 마을 선착장 부두 보행 지점 H) 도착 여부를 엄격히 확인한다.
  function isAtFestivalYard() {
    return isOnMainIsland() && isNearSpot(SPOTS.FESTIVAL);
  }

  function getActiveRouteStep(state) {
    if (state.isDeliveredInVillage) {
      return {
        spotId: null,
        label: '내가 만든 삼각 깃발이 축제 마당 줄에 달렸어요',
      };
    }

    if (state.canDeliverInVillage) {
      return {
        spotId: SPOTS.FESTIVAL,
        label: '마을 선착장 축제 마당으로 걸어가 사슴에게 전해요',
      };
    }

    if (state.workbenchStatus === 'accepted' || state.workbenchStatus === 'in_progress') {
      return {
        spotId: SPOTS.PACK,
        label: state.workbenchStatus === 'in_progress'
          ? '강가 우체국 작업대로 가서 삼각 깃발을 이어 만들어요'
          : '강가 우체국 작업대로 가서 새 삼각 깃발을 만들어요',
      };
    }

    return {
      spotId: SPOTS.MOMO,
      label: '초록 조끼 모모에게 걸어가 부탁을 들어요',
    };
  }

  function updateWalkGuide(routeStep, force = false) {
    if (!scene || paused || !routeStep.spotId) return;
    ensureMainIsland();
    const key = `${MAIN_ISLAND}:${routeStep.spotId}`;
    if (!force && key === lastGuidedKey) return;
    lastGuidedKey = key;
    if (typeof scene.walk === 'function') {
      scene.walk(routeStep.spotId);
    }
  }

  function detectCurrentSpot() {
    if (!isOnMainIsland()) return null;
    for (const id of [SPOTS.MOMO, SPOTS.PACK, SPOTS.FESTIVAL]) {
      if (isNearSpot(id)) return id;
    }
    return null;
  }

  // 축제 마당 도착 전 전달 호출 차단 가드
  const rawConfirmDelivery = entry.adapter.confirmVillageDelivery.bind(entry.adapter);
  entry.adapter.confirmVillageDelivery = (meta = {}) => {
    if (!isAtFestivalYard()) {
      showDialog('마을 선착장 축제 마당까지 직접 걸어가 사슴에게 전해 주세요.');
      return {
        ok: false,
        reason: 'not_at_festival_H',
        island: scene?.island || MAIN_ISLAND,
        nearFestival: isNearSpot(SPOTS.FESTIVAL),
        state: entry.adapter.getState(),
      };
    }
    return rawConfirmDelivery({
      ...meta,
      spot: SPOTS.FESTIVAL,
      spotName: SPOT_NAMES[SPOTS.FESTIVAL],
      island: MAIN_ISLAND,
      recipient: 'bear',
    });
  };

  const rawTriggerDelivery = entry.triggerFestivalDelivery.bind(entry);
  entry.triggerFestivalDelivery = () => {
    if (!isAtFestivalYard()) {
      showDialog('아직 축제 마당에 도착하지 않았어요. 선착장 축제 마당으로 걸어가 주세요.');
      return {
        ok: false,
        reason: 'not_at_festival_H',
        state: entry.adapter.getState(),
      };
    }
    return rawTriggerDelivery();
  };

  function openMomoRequestAtHome() {
    if (!isOnMainIsland() || !isNearSpot(SPOTS.MOMO)) {
      showDialog('초록 조끼 모모 앞까지 걸어가 부탁을 들어 주세요.');
      return;
    }
    entry.openMomoRequestModal();
  }

  function syncSceneControls(forceGuide = false) {
    if (!scene) return;
    ensureMainIsland();
    const state = entry.adapter.getState();
    const route = getActiveRouteStep(state);
    const nearId = detectCurrentSpot();

    updateWalkGuide(route, forceGuide);

    if (objectiveText) {
      objectiveText.textContent = route.label;
    }
    if (spotLabel) {
      spotLabel.textContent = nearId
        ? `현재 위치: ${SPOT_NAMES[nearId]}`
        : '현재 위치: 도토리마을 숲길';
    }

    if (!contextActionBtn) return;

    contextActionBtn.className = 'btn btn-primary';
    contextActionBtn.disabled = true;
    contextActionBtn.onclick = null;

    // 1. 초록 조끼 모모 앞에서 찢어진 깃발 부탁 받기
    if (state.workbenchStatus === 'idle' && nearId === SPOTS.MOMO) {
      contextActionBtn.disabled = false;
      contextActionBtn.textContent = '초록 조끼 모모 부탁 듣기';
      contextActionBtn.onclick = () => openMomoRequestAtHome();
      return;
    }

    // 2. 강가 우체국 작업대 앞에서 삼각 깃발 만들기 / 이어하기
    if (
      (state.workbenchStatus === 'accepted' || state.workbenchStatus === 'in_progress') &&
      nearId === SPOTS.PACK
    ) {
      contextActionBtn.disabled = false;
      contextActionBtn.textContent = state.workbenchStatus === 'in_progress'
        ? '삼각 깃발 이어 만들기'
        : '우체국 작업대 열기';
      contextActionBtn.onclick = () => entry.openWorkbench();
      return;
    }

    // 3. 깃발 준비 완료 후 마을 선착장 축제 마당에서 사슴에게 직접 전달
    if (state.canDeliverInVillage && isAtFestivalYard()) {
      contextActionBtn.className = 'btn btn-warm';
      contextActionBtn.disabled = false;
      contextActionBtn.textContent = '사슴에게 삼각 깃발 전하기';
      contextActionBtn.onclick = () => entry.triggerFestivalDelivery();
      return;
    }

    // 4. 전달 완료 후 언제든 완성된 축제 마당 깃발 다시 보기
    if (state.isDeliveredInVillage) {
      contextActionBtn.disabled = false;
      contextActionBtn.textContent = '축제 마당 깃발 다시 보기';
      contextActionBtn.onclick = () => entry.showFestivalFinale(state);
      return;
    }

    contextActionBtn.textContent = route.label;
  }

  function onArrive(spotId) {
    const state = entry.adapter.getState();
    if (spotId === SPOTS.MOMO && state.workbenchStatus === 'idle') {
      showDialog('초록 조끼 모모 앞에 도착했어요. 아래 버튼으로 부탁을 들어 보세요.');
    } else if (spotId === SPOTS.PACK && !state.isPacked) {
      showDialog('강가 우체국 작업대에 도착했어요. 작업대를 열어 새 깃발을 만들어요.');
    } else if (spotId === SPOTS.FESTIVAL && state.canDeliverInVillage) {
      showDialog('마을 선착장 축제 마당에 도착했어요! 사슴에게 삼각 깃발을 전해 주세요.');
    }
    syncSceneControls(false);
  }

  // 실제 3D 도토리마을 씬 생성 (기존 지도·캐릭터·카메라·조이스틱 유지)
  scene = createScene(dom.canvas, onArrive);
  const flagProp = createFestivalFlagProp(scene, {
    THREE,
    offset: { x: 2.45, z: 0.2 },
    span: 2.0,
  });
  let displayedFlag;
  ensureMainIsland();
  // Two cloth samples on Momo's drying line; the empty space is for a new flag.
  const home = scene.point(SPOTS.MOMO);
  const rack = new THREE.Group();
  rack.position.set(home.x - 1.95, home.y, home.z + .35);
  rack.rotation.y = .58;
  const wood = new THREE.MeshStandardMaterial({color:0xb48752,roughness:1});
  const post = new THREE.CylinderGeometry(.045,.07,1.45,7);
  for(const x of [-.82,.82]){
    const peg = new THREE.Mesh(post,wood);
    peg.position.set(x,.72,0);rack.add(peg);
  }
  const cord = new THREE.Mesh(new THREE.BoxGeometry(1.68,.027,.027),wood);
  cord.position.y=1.37;rack.add(cord);
  const cut = new THREE.Shape();cut.moveTo(-.22,0);cut.lineTo(.22,0);cut.lineTo(.04,-.46);cut.closePath();
  const cloth = new THREE.ShapeGeometry(cut);
  for(const [x,color] of [[-.54,0xd88772],[.55,0x73aca3]]){
    const sample=new THREE.Mesh(cloth,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:1}));
    sample.position.set(x,1.37,.025);rack.add(sample);
  }
  scene.world.scene.add(rack);
  // 축제 수령인은 좁은 산책 화면에서도 깃발 너머로 전신이 보이는 자리에 선다.
  const recipient = scene.world.people.find(actor => actor.species === 'deer' && actor.g.visible);
  const recipientSpot = scene.point('r5');
  if (recipient && recipientSpot) {
    recipient.g.position.x = recipientSpot.x - 1.35;
    recipient.g.position.z = recipientSpot.z + 0.65;
  }
  if (typeof scene.follow === 'function') {
    scene.follow();
  }

  if (guideBtn) {
    guideBtn.onclick = () => {
      const state = entry.adapter.getState();
      if (
        (state.workbenchStatus === 'accepted' || state.workbenchStatus === 'in_progress') &&
        isNearSpot(SPOTS.PACK)
      ) {
        entry.openWorkbench();
        return;
      }
      const route = getActiveRouteStep(state);
      updateWalkGuide(route, true);
      if (typeof scene.follow === 'function') scene.follow();
      showDialog(route.label);
    };
  }

  entry.attachVillageEngine({
    onObjectiveChange: (_objective, state) => {
      const design = state.isDeliveredInVillage ? state.parcelMeta?.flagDesign : null;
      const flag = state.isDeliveredInVillage ? JSON.stringify([design, state.parcelMeta?.ribbon, state.parcelMeta?.stamp]) : '';
      if (flag !== displayedFlag) {
        flagProp.sync(state);
        displayedFlag = flag;
      }
      syncSceneControls(false);
    },
    onPauseControls: () => {
      paused = true;
      document.body.classList.add('scene-controls-paused');
      if (typeof scene.pause === 'function') {
        scene.pause(true);
      }
    },
    onResumeControls: () => {
      paused = false;
      document.body.classList.remove('scene-controls-paused');
      if (typeof scene.pause === 'function') {
        scene.pause(false);
      }
      if (typeof scene.follow === 'function') {
        scene.follow();
      }
      const st = entry.adapter.getState();
      if (st.canDeliverInVillage) {
        showDialog('깃발 준비 끝! 마을 선착장 축제 마당으로 걸어가 사슴에게 전해요.', 4000);
      }
      syncSceneControls(true);
    },
    onQuestAccepted: () => {
      showDialog('모모: “축제에 새 깃발을 달자.” 강가 우체국 작업대로 걸어가요.', 4200);
      syncSceneControls(true);
    },
    onDelivered: () => {
      showDialog('');
      syncSceneControls(true);
    },
    onReset: () => {
      lastGuidedKey = '';
      ensureMainIsland();
      if (typeof scene.follow === 'function') scene.follow();
      showDialog('처음부터 다시 시작해요. 초록 조끼 모모에게 걸어가요.');
      syncSceneControls(true);
    },
  });

  // 조이스틱 보행 중 근접 상태 변화를 주기적으로 확인
  const pollTimer = window.setInterval(() => {
    if (!paused) {
      syncSceneControls(false);
    }
  }, 220);

  syncSceneControls(true);

  const controller = {
    version: MODULE_VERSION,
    scene,
    SPOTS,
    SPOT_NAMES,
    isAtFestivalYard,
    syncSceneControls,
    destroy() {
      window.clearInterval(pollTimer);
      if (dialogTimer) clearTimeout(dialogTimer);
      flagProp.dispose();
    },
  };

  window.MomoTriangleFestivalScene = controller;
  return controller;
}

function autoMount() {
  if (typeof window !== 'undefined' && window.MomoTriangleFestivalEntry) {
    mountMomoTriangleScene(window.MomoTriangleFestivalEntry);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoMount, { once: true });
  } else {
    autoMount();
  }
}
