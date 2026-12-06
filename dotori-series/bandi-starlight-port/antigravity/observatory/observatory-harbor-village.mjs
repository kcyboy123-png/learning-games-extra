import { createScene } from '../../../dokdo-post-game/scene.mjs';
import { GLTFLoader } from '../../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../../dokdo-post-game/lib/three.module.min.js';
import { createObservatoryDisplay, validObservatoryReward } from './observatory-display.mjs';

const { AnimationMixer, Group, Vector3 } = THREE;

const status = document.querySelector('output');
const LIT_MESSAGE = '포리의 전망대에 첫 등불이 켜졌어요 · 받침 24 cm³';

try {
  const gltf = await new GLTFLoader().loadAsync(
    new URL('../../../dotori-tripo-cast/bandi/bandi-walk.glb', import.meta.url).href
  );
  const scene = createScene(document.querySelector('canvas'), updateResident);
  const { world } = scene;
  const player = world.player;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hiddenRabbit = new Group();
  hiddenRabbit.visible = false;
  for (const child of [...player.g.children]) {
    if (child.name !== 'actor-ground-shadow') hiddenRabbit.add(child);
  }
  player.g.add(hiddenRabbit, gltf.scene);
  gltf.scene.scale.setScalar(3.1);
  const bandiMesh = gltf.scene.getObjectByProperty('isMesh', true);
  bandiMesh.castShadow = true;
  const mixer = new AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  mixer.clipAction(clip).play();

  const resident = 'r3';
  const pori = world.people.find((p) => p.id === 'd') ?? null;
  const residentSpot = scene.point(resident);
  const poriHome = { x: residentSpot.x, z: residentSpot.z };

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

  let installed = null;
  let reward = null;
  let litOnce = false;
  let pendingCeremony = false;
  let ceremonyActive = false;
  let ceremonyDone = false;
  let ceremonyAnnounced = false;
  let ceremonyTime = 0;
  let ceremonyCount = 0;
  let framedNearObservatory = false;
  let sceneClock = 0;

  const CEREMONY_DURATION = 1.9;
  const stepTarget = new Vector3();

  function placeObservatoryGroup(display) {
    // r3(13,10) 뒤쪽 열린 풀밭(13,9 부근): 길·포리·반디·우체통·소품 가림 없음
    display.group.position.set(residentSpot.x - 0.1, residentSpot.y, residentSpot.z - 2.38);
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
    placeObservatoryGroup(display);
    world.scene.add(display.group);
    if (lit) next.textContent = LIT_MESSAGE;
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
    world.targetZoom = world.aspect < 0.9 ? 2.62 : 2.38;
  }

  function startLightingCeremony() {
    if (!installed || ceremonyDone || ceremonyActive) return;
    ceremonyCount += 1;
    framedNearObservatory = true;
    frameObservatoryView();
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
    next.textContent = '포리가 완성된 전망대에 첫 등불을 걸어요…';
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
    }
  } catch {}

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

      if (progress >= 0.34 && progress < 0.72 && !pori.route.length) {
        const aim = Math.atan2(
          installed.group.position.x - pori.g.position.x,
          installed.group.position.z - pori.g.position.z
        );
        const diff = Math.atan2(Math.sin(aim - pori.g.rotation.y), Math.cos(aim - pori.g.rotation.y));
        pori.g.rotation.y += diff * Math.min(1, dt * 10);
      }

      if (progress >= 0.72 && !ceremonyAnnounced) {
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
        pori.social = 2.2;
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
    open.hidden = dialog.open || !near;
    guide.hidden = dialog.open || !open.hidden;
    if (installed && near && !framedNearObservatory) {
      framedNearObservatory = true;
      frameObservatoryView();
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

  guide.addEventListener('click', () => scene.travel(resident));

  open.addEventListener('click', () => {
    if (!scene.near(resident) || dialog.open) return;
    if (ceremonyActive) finishCeremonyImmediate();
    scene.stop();
    frame.src = '../../claude/pori_starlight_observatory-village.html';
    dialog.showModal();
    updateResident();
  });

  closeBtn.addEventListener('click', () => {
    closeWorkbench();
    if (!litOnce) {
      next.textContent = '포리에게 다시 말을 걸면 만들던 전망대를 이어서 완성할 수 있어요.';
    }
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
        // 이미 첫 등불을 켠 뒤에는 중복 점등 연출 없이 다른 유효 3×3 배치만 점등 상태로 갱신
        const nextHeights = data.result.tower?.heights;
        const changed =
          Array.isArray(nextHeights) &&
          reward &&
          reward.tower.heights.some((h, idx) => h !== nextHeights[idx]);
        if (changed && install(data.result, { lit: true })) {
          persistReward();
        }
      }
    }

    if (data.type === 'workbench:close-request') closeWorkbench();

    if (data.type === 'workbench:return') {
      closeWorkbench();
      if (pendingCeremony) {
        pendingCeremony = false;
        startLightingCeremony();
      } else if (!litOnce) {
        next.textContent = '포리에게 다시 말을 걸면 만들던 전망대를 이어서 완성할 수 있어요.';
      }
    }
  });

  scene.walk(resident);
  updateResident();

  if (new URLSearchParams(location.search).has('inspect')) {
    window.observatoryVillageInspect = () => ({
      saveKey,
      player: { x: player.g.position.x, z: player.g.position.z },
      pori: pori ? { x: pori.g.position.x, z: pori.g.position.z } : null,
      resident: { x: residentSpot.x, z: residentSpot.z },
      nearResident: scene.near(resident),
      reward: reward ?? null,
      heights: installed ? installed.heights.slice() : null,
      blocks: installed?.group.children.filter((child) => child.name === 'tower-block').length ?? 0,
      baseStones: installed?.baseStoneCount ?? 0,
      lit: Boolean(installed?.group.getObjectByName('lit-beacon')),
      litOnce,
      ceremonyActive,
      ceremonyDone,
      ceremonyCount,
      pointLights: installed ? installed.pointLightCount() : 0,
      copies: world.scene.children.filter((child) => child.name === 'bandi-r4-observatory').length,
      roadClear: installed ? installed.roadClearance(scene.mapPaths) : null,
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
