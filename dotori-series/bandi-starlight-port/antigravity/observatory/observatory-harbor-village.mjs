import { createScene } from '../../../dokdo-post-game/scene.mjs';
import {BANDI_SCALE} from '../../../dotori-tripo-cast/bandi/bandi-scale.mjs';
import { GLTFLoader } from '../../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../../dokdo-post-game/lib/three.module.min.js';
import { createObservatoryDisplay, validObservatoryReward } from './observatory-display.mjs';
import { createObservatoryStaging } from './observatory-staging.mjs';
import {lightHarborEvening} from '../../harbor-evening.mjs';
import {createHarborExhibit} from '../../harbor-exhibit.mjs';

const { AnimationMixer, Group, Vector3 } = THREE;

const status = document.querySelector('output');
const START_MESSAGE = '포리에게 걸어가 첫 부탁을 들어요.';
const NEAR_MESSAGE = '포리가 전망대 탑과 24 cm³ 받침을 부탁해요.';
const RESUME_MESSAGE = '포리에게 말을 걸어 만들던 전망대를 이어서 완성해요.';
const LIGHTING_MESSAGE = '내가 쌓은 탑에 포리가 따뜻한 첫 등불을 켜요…';
const LIT_MESSAGE = '내가 쌓은 전망대에 등불이 켜졌어요 · 받침 24 cm³';

try {
  const canvas = document.querySelector('canvas');
  const gltf = await new GLTFLoader().loadAsync(
    new URL('../../../dotori-tripo-cast/bandi/bandi-walk.glb', import.meta.url).href
  );
  const scene = createScene(canvas, updateResident);
  const { world } = scene;
  const player = world.player;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hiddenRabbit = new Group();
  hiddenRabbit.visible = false;
  for (const child of [...player.g.children]) {
    if (child.name !== 'actor-ground-shadow') hiddenRabbit.add(child);
  }
  player.g.add(hiddenRabbit, gltf.scene);
  gltf.scene.scale.setScalar(BANDI_SCALE);
  const bandiMesh = gltf.scene.getObjectByProperty('isMesh', true);
  bandiMesh.castShadow = true;
  const mixer = new AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  mixer.clipAction(clip).play();

  const resident = 'r3';
  lightHarborEvening(scene,resident);
  const pori = world.people.find((p) => p.id === 'd') ?? null;
  const residentSpot = scene.point(resident);
  const poriHome = { x: residentSpot.x, z: residentSpot.z };
  const observatoryPos = new Vector3(
    residentSpot.x + 0.04,
    residentSpot.y,
    residentSpot.z - 2.32
  );
  const exhibit = createHarborExhibit(scene,{
    label:'완성한 전망대 보기',lift:1.14,spread:[4.2,4],zoom:3.02,portraitZoom:3.3,
    onFocus:()=>{inOpeningCut=false;},
  });

  // 시선을 가리는 기존 우편 게임용 '솔이' 우체통·소포 상자만 런타임 비표시 처리(원본 파일 무수정)
  const oldPostalYard = world.scene.getObjectByName('주민 우편 정원 3');
  if (oldPostalYard) oldPostalYard.visible = false;

  // 입장 첫 컷에서 다리 동쪽 진입로에 반디를 배치해 포리·빈 받침·꺼진 별등이 중앙에 모이고 바로 걸어 도착하게 함
  const entryPos = { x: 6.72, y: 0.133, z: 6.0 };
  player.g.position.set(entryPos.x, entryPos.y, entryPos.z);
  player.g.rotation.y = Math.atan2(residentSpot.x - entryPos.x, residentSpot.z - entryPos.z);
  if (pori) {
    // 첫 컷에서 포리의 따뜻한 정면 얼굴이 반디와 화면을 함께 바라보도록 각도 고정
    pori.g.rotation.y = -0.35;
  }

  // 빈 전망대 받침(4×3×2 빈 틀)·꺼진 별등·디딤돌과 배경 관목 조경 배치
  const staging = createObservatoryStaging(THREE);
  staging.group.position.copy(observatoryPos);
  world.scene.add(staging.group);

  const dialog = document.getElementById('dialog');
  const closeBtn = document.getElementById('closeBench');
  const frame = document.getElementById('bench');
  const open = document.getElementById('openBench');
  const guide = document.getElementById('guideResident');
  const next = document.getElementById('nextStep');

  const missionId = 'bandi-r4-pori-observatory';
  const rewardKey = missionId + ':installation-v1';
  // 안티그래비티 전용 마을 저장 키 (기존 도토리마을 및 클로드 저장 키와 완전 분리)
  const saveKey = 'bandi:starlight:r4:pori-observatory:antigravity-village:v1';
  const benchSaveKey = 'bandiStarlight.claude.observatory.v1';

  let installed = null;
  let reward = null;
  let litOnce = false;
  let benchOpenedOnce = false;
  let pendingCeremony = false;
  let ceremonyActive = false;
  let ceremonyDone = false;
  let ceremonyAnnounced = false;
  let ceremonyTime = 0;
  let ceremonyCount = 0;
  let reshapeActive = false;
  let reshapeTime = 0;
  let framedNearObservatory = false;
  let inOpeningCut = true;
  let sceneClock = 0;

  const CEREMONY_DURATION = 2.15;
  const RESHAPE_DURATION = 0.65;
  const stepTarget = new Vector3();

  function hasAcceptedBench() {
    if (benchOpenedOnce || litOnce) return true;
    try {
      return Boolean(JSON.parse(localStorage.getItem(benchSaveKey))?.accepted);
    } catch {
      return false;
    }
  }

  function syncOpenButtonLabel() {
    open.textContent = hasAcceptedBench() ? '전망대 작업대 열기' : '포리의 첫 부탁 듣기';
  }

  // 입장 첫 컷 구도: 반디(좌측 다리 앞)·포리(중앙)·꺼진 별등(중앙 상단)·빈 전망대 받침(중앙 우측 67%)이 한눈에 읽힘
  // 강제 대기 없이 첫 입력 즉시 추적 카메라(followPlayer = true)로 전환됨
  function applyOpeningCut() {
    if (!inOpeningCut) return;
    world.followPlayer = false;
    world.center.set(9.65, 0, 3.65);
    const openingZoom = world.aspect < 0.9 ? 1.94 : 2.06;
    world.targetZoom = openingZoom;
    world.zoom = openingZoom;
    world.cameraPose = null;
  }

  function keepPlayerOutsideBase(prevX, prevZ) {
    if (!installed) return;
    const pos = player.g.position;
    if (!installed.containsPoint(pos.x, pos.z, 0.22)) return;
    if (!installed.containsPoint(prevX, pos.z, 0.22)) {
      pos.x = prevX;
    } else if (!installed.containsPoint(pos.x, prevZ, 0.22)) {
      pos.z = prevZ;
    } else {
      pos.x = prevX;
      pos.z = prevZ;
    }
  }

  function install(result, { lit = true } = {}) {
    if (!validObservatoryReward(result)) return false;
    const display = createObservatoryDisplay(THREE, result, { lit });
    if (!display) return false;
    installed?.dispose();
    installed = display;
    reward = {
      tower: {
        done: true,
        heights: result.tower.heights.slice(),
        width: 3,
        depth: 3,
        cubeCount: result.tower.cubeCount,
      },
      base: {
        done: true,
        sizeCm: [4, 3, 2],
        volumeCm3: 24,
      },
    };
    staging.setCompleted(true);
    display.group.position.copy(observatoryPos);
    world.scene.add(display.group);
    exhibit.install(observatoryPos);
    if (lit) next.textContent = LIT_MESSAGE;
    syncOpenButtonLabel();
    return true;
  }

  function persistReward() {
    if (!reward) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify({ ...reward, lit: true, rewardKey }));
    } catch {
      next.textContent = '전망대는 완성됐어요. 이 기기에서는 결과를 저장할 수 없어요.';
    }
  }

  function frameObservatoryView() {
    scene.follow();
    world.targetZoom = world.aspect < 0.9 ? 2.52 : 2.34;
  }

  function startLightingCeremony() {
    if (!installed || ceremonyDone || ceremonyActive) return;
    inOpeningCut = false;
    ceremonyCount += 1;
    framedNearObservatory = true;
    exhibit.focus();
    if (reduced || !pori) {
      installed.setLit(true);
      ceremonyDone = true;
      next.textContent = LIT_MESSAGE;
      return;
    }
    ceremonyActive = true;
    ceremonyAnnounced = false;
    ceremonyTime = 0;
    installed.stepWorldPosition(stepTarget);
    pori.route = [{ x: stepTarget.x, z: stepTarget.z }];
    next.textContent = LIGHTING_MESSAGE;
  }

  function finishCeremonyImmediate() {
    if (!ceremonyActive || !installed) return;
    installed.updateCeremony(1, pori ? pori.g.position : installed.group.position, true);
    ceremonyActive = false;
    ceremonyDone = true;
    if (pori) {
      pori.route = [];
      pori.g.position.x = poriHome.x;
      pori.g.position.z = poriHome.z;
      pori.g.rotation.y = Math.atan2(
        player.g.position.x - pori.g.position.x,
        player.g.position.z - pori.g.position.z
      );
    }
    next.textContent = LIT_MESSAGE;
  }

  // 새로고침 복원: 이미 점등된 상태로 1회 복원하며 점등 연출을 재실행하지 않음
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved && install(saved, { lit: true })) {
      litOnce = true;
      ceremonyDone = true;
    } else {
      next.textContent = START_MESSAGE;
    }
  } catch {
    next.textContent = START_MESSAGE;
  }

  syncOpenButtonLabel();
  applyOpeningCut();

  addEventListener('resize', () => {
    if (inOpeningCut && !world.followPlayer) {
      world.resize();
      applyOpeningCut();
    } else if (scene.near(resident) && world.followPlayer) {
      world.targetZoom = installed
        ? world.aspect < 0.9
          ? 2.52
          : 2.34
        : world.aspect < 0.9
          ? 2.56
          : 2.38;
    }
  });

  // 첫 컷에서 사용자가 직접 휠 줌이나 회전, 혹은 포리·빈 받침·꺼진 별등 쪽 탭 이동을 하면 즉시 반응
  canvas.addEventListener(
    'wheel',
    () => {
      inOpeningCut = false;
    },
    { passive: true }
  );

  let tapDown = null;
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button === 2 || e.shiftKey) {
        inOpeningCut = false;
        tapDown = null;
        return;
      }
      if (e.button === 0) tapDown = { x: e.clientX, y: e.clientY, id: e.pointerId };
    },
    { passive: true }
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!tapDown || tapDown.id !== e.pointerId || dialog.open || scene.near(resident)) {
        tapDown = null;
        return;
      }
      const moved = Math.hypot(e.clientX - tapDown.x, e.clientY - tapDown.y) > 8;
      tapDown = null;
      if (moved) return;
      const ground = world.point(e.clientX, e.clientY, false);
      if (!ground) return;
      const nearPoriOrSite =
        Math.hypot(ground.x - residentSpot.x, ground.z - residentSpot.z) < 1.9 ||
        Math.hypot(ground.x - observatoryPos.x, ground.z - observatoryPos.z) < 1.9;
      if (nearPoriOrSite) {
        inOpeningCut = false;
        scene.travel(resident);
      }
    },
    { passive: true }
  );

  let lastDistance = player.distance;
  let prevX = player.g.position.x;
  let prevZ = player.g.position.z;
  let cycle = 0;
  let stepBlend = 0;
  let hemBlend = 0;
  let flowerBlend = 0;
  const originalFrame = world.frame.bind(world);

  world.frame = (dt, ...rest) => {
    sceneClock += dt;
    if (inOpeningCut && (player.distance > 0.01 || scene.moving || world.followPlayer)) {
      inOpeningCut = false;
    }

    keepPlayerOutsideBase(prevX, prevZ);
    prevX = player.g.position.x;
    prevZ = player.g.position.z;

    const travel = Math.max(0, player.distance - lastDistance);
    lastDistance = player.distance;
    const speed = dt > 0 ? Math.min(1, travel / (dt * 3.2)) : 0;
    const follow = (current, target, rate) => current + (target - current) * -Math.expm1(-dt * rate);
    stepBlend = follow(stepBlend, speed, 15);
    hemBlend = follow(hemBlend, stepBlend, 9);
    flowerBlend = follow(flowerBlend, stepBlend, 6);
    cycle = (cycle + travel / 1.65 + dt * (1 - speed) * stepBlend * 0.9) % 1;
    mixer.setTime(cycle * clip.duration);
    bandiMesh.morphTargetInfluences.forEach((value, i) => {
      bandiMesh.morphTargetInfluences[i] =
        value * (i === 4 ? flowerBlend : i === 3 ? hemBlend : stepBlend);
    });
    gltf.scene.position.y = 0.026 * (1 - Math.cos(cycle * Math.PI * 4)) * stepBlend;
    gltf.scene.rotation.z = 0.019 * Math.sin(cycle * Math.PI * 2) * stepBlend;

    if (ceremonyActive && installed && pori) {
      ceremonyTime += dt;
      const progress = Math.min(1, ceremonyTime / CEREMONY_DURATION);
      installed.updateCeremony(progress, pori.g.position, reduced);

      if (progress >= 0.24 && progress < 0.66 && !pori.route.length) {
        const aim = Math.atan2(
          installed.group.position.x - pori.g.position.x,
          installed.group.position.z - pori.g.position.z
        );
        const diff = Math.atan2(Math.sin(aim - pori.g.rotation.y), Math.cos(aim - pori.g.rotation.y));
        pori.g.rotation.y += diff * Math.min(1, dt * 10);
      }

      if (progress >= 0.64 && !ceremonyAnnounced) {
        ceremonyAnnounced = true;
        next.textContent = LIT_MESSAGE;
        pori.route = [{ x: poriHome.x, z: poriHome.z }];
      }

      if (progress >= 1) {
        ceremonyActive = false;
        ceremonyDone = true;
        if (!pori.route.length) {
          pori.g.position.x = poriHome.x;
          pori.g.position.z = poriHome.z;
        }
        pori.social = 2.4;
        pori.socialSampleTime = sceneClock;
        pori.g.rotation.y = Math.atan2(
          player.g.position.x - pori.g.position.x,
          player.g.position.z - pori.g.position.z
        );
      }
    } else if (pori && ceremonyDone && !pori.route.length) {
      const distHome = Math.hypot(pori.g.position.x - poriHome.x, pori.g.position.z - poriHome.z);
      if (distHome > 0.08) {
        pori.route = [{ x: poriHome.x, z: poriHome.z }];
      }
    }

    if (reshapeActive && installed) {
      reshapeTime += dt;
      const p = Math.min(1, reshapeTime / RESHAPE_DURATION);
      installed.updateReshapeSettle(p, reduced);
      if (p >= 1) reshapeActive = false;
    }

    staging.tick(sceneClock, reduced);
    if (installed) installed.tick(sceneClock, reduced);
    originalFrame(dt, ...rest);
  };

  if (new URLSearchParams(location.search).has('inspect')) {
    window.bandiPose = () => ({
      x: player.g.position.x,
      z: player.g.position.z,
      distance: player.distance,
      weights: [...bandiMesh.morphTargetInfluences],
    });
  }

  function updateResident() {
    const near = scene.near(resident);
    syncOpenButtonLabel();
    open.hidden = dialog.open || !near;
    guide.hidden = dialog.open || !open.hidden;
    if (near && !litOnce && next.textContent === START_MESSAGE) {
      next.textContent = NEAR_MESSAGE;
    }
    if (near && !framedNearObservatory) {
      framedNearObservatory = true;
      inOpeningCut = false;
      if (installed) frameObservatoryView();
      else {
        scene.follow();
        world.targetZoom = world.aspect < 0.9 ? 2.56 : 2.38;
      }
    } else if (!near) {
      framedNearObservatory = false;
    }
  }

  function closeWorkbench() {
    if (!dialog.open) return;
    dialog.close();
    frame.removeAttribute('src');
    updateResident();
    window.focus();
    (open.hidden ? guide : open).focus({ preventScroll: true });
  }

  guide.addEventListener('click', () => {
    inOpeningCut = false;
    scene.travel(resident);
  });

  open.addEventListener('click', () => {
    if (!scene.near(resident) || dialog.open) return;
    if (ceremonyActive) finishCeremonyImmediate();
    benchOpenedOnce = true;
    inOpeningCut = false;
    scene.stop();
    frame.src = '../../claude/pori_starlight_observatory-village.html';
    dialog.showModal();
    updateResident();
  });

  closeBtn.addEventListener('click', () => {
    closeWorkbench();
    if (!litOnce) next.textContent = RESUME_MESSAGE;
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeWorkbench();
  });

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (
      !dialog.open ||
      event.origin !== location.origin ||
      event.source !== frame.contentWindow ||
      data?.channel !== 'bandi-starlight-r4-workbench-v1' ||
      data.missionId !== missionId ||
      data.rewardKey !== rewardKey
    ) {
      return;
    }

    if (data.type === 'workbench:complete' && data.result?.returned) {
      if (!litOnce) {
        if (install(data.result, { lit: false })) {
          litOnce = true;
          pendingCeremony = true;
          persistReward();
        }
      } else {
        const nextHeights = data.result.tower?.heights;
        const changed =
          Array.isArray(nextHeights) &&
          reward &&
          reward.tower.heights.some((h, idx) => h !== nextHeights[idx]);
        if (changed && install(data.result, { lit: true })) {
          persistReward();
          reshapeActive = !reduced;
          reshapeTime = 0;
        }
      }
    }

    if (data.type === 'workbench:close-request') {
      closeWorkbench();
      if (!litOnce) next.textContent = RESUME_MESSAGE;
    }

    if (data.type === 'workbench:return') {
      closeWorkbench();
      if (pendingCeremony) {
        pendingCeremony = false;
        startLightingCeremony();
      } else if (!litOnce) {
        next.textContent = RESUME_MESSAGE;
      }
    }
  });

  scene.walk(resident);
  updateResident();
  applyOpeningCut();
  world.frame(0, 0, reduced);

  if (new URLSearchParams(location.search).has('inspect')) {
    window.observatoryVillageInspect = () => ({
      saveKey,
      following: world.followPlayer,
      inOpeningOverview: inOpeningCut,
      inOpeningCut,
      zoom: Number(world.zoom.toFixed(3)),
      player: { x: player.g.position.x, z: player.g.position.z },
      pori: pori ? { x: pori.g.position.x, z: pori.g.position.z } : null,
      resident: { x: residentSpot.x, z: residentSpot.z },
      nearResident: scene.near(resident),
      siteVisible: staging.isEmptyBaseVisible(),
      emptyBaseVisible: staging.isEmptyBaseVisible(),
      unlitLanternVisible: staging.isUnlitVisible(),
      reward: reward ?? null,
      heights: installed ? installed.heights.slice() : null,
      blocks: installed?.group.children.filter((child) => child.name === 'tower-block').length ?? 0,
      baseStones: installed?.baseStoneCount ?? 0,
      lit: Boolean(installed?.group.getObjectByName('lit-beacon')),
      warmth: installed ? Number(installed.getWarmth().toFixed(3)) : 0,
      litOnce,
      ceremonyActive,
      ceremonyDone,
      ceremonyCount,
      pointLights: installed ? installed.pointLightCount() : 0,
      copies: world.scene.children.filter((child) => child.name === 'bandi-r4-observatory').length,
      roadClear: installed ? installed.roadClearance(scene.mapPaths) : null,
      emptyBaseScreen: world.screen(staging.emptyBaseWorldPosition(new Vector3())),
      unlitLanternScreen: world.screen(staging.unlitLanternWorldPosition(new Vector3())),
      siteScreen: world.screen(staging.emptyBaseWorldPosition(new Vector3())),
      starScreen: world.screen(
        installed ? installed.starWorldPosition(new Vector3()) : staging.starWorldPosition(new Vector3())
      ),
      screen: installed
        ? world.screen(installed.group.position.clone().add(new Vector3(0, 1.0, 0)))
        : null,
      beaconScreen: installed ? world.screen(installed.beaconWorldPosition(new Vector3())) : null,
      poriScreen: pori ? world.screen(pori.g.position.clone().add(new Vector3(0, 0.65, 0))) : null,
      playerScreen: world.screen(player.g.position.clone().add(new Vector3(0, 0.65, 0))),
    });
  }

  status.hidden = true;
} catch (error) {
  status.textContent = '마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}
