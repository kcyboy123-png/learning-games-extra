import {createScene} from '../../../dokdo-post-game/scene.mjs';
import {BANDI_SCALE} from '../../../dotori-tripo-cast/bandi/bandi-scale.mjs';
import {GLTFLoader} from '../../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../../dokdo-post-game/lib/three.module.min.js';
import {createTeaReward, createTeaWaitingTable} from './teahouse-harbor-reward.mjs';
import {createTeahouseLandscaping} from './teahouse-harbor-landscaping.mjs';
import {lightHarborEvening} from '../../harbor-evening.mjs';
import {createHarborExhibit} from '../../harbor-exhibit.mjs';

const {AnimationMixer, Group} = THREE;
const noPick = () => {};

const CANONICAL_ORDERS = [
  {id: 'order-1', totalCl: 120, cupCl: 20, cups: 6, remainCl: 0},
  {id: 'order-2', totalCl: 134, cupCl: 25, cups: 5, remainCl: 9}
];

const START_PROMPT = '포구 찻자리로 걸어가 동동이의 첫 부탁을 들어요.';
const FIRST_REQUEST_PROMPT = '동동이의 첫 부탁 · 청록 주전자 차를 첫 빈 잔부터 따라요.';
const RESUME_PROMPT = '동동이에게 말을 걸면 따르던 차를 이어서 준비할 수 있어요.';
const SERVED_PROMPT = '첫 주문 6잔 · 둘째 주문 5잔 · 남은 차 0.09 L';

const status = document.querySelector('output');
try {
  const canvas = document.querySelector('canvas');
  const gltf = await new GLTFLoader().loadAsync(
    new URL('../../../dotori-tripo-cast/bandi/bandi-walk.glb', import.meta.url).href
  );
  const scene = createScene(canvas, updateResident);
  const {world} = scene;
  const player = world.player;
  const hiddenRabbit = new Group();
  hiddenRabbit.visible = false;
  for (const child of [...player.g.children]) {
    if (child.name !== 'actor-ground-shadow') hiddenRabbit.add(child);
  }
  player.g.add(hiddenRabbit, gltf.scene);
  gltf.scene.scale.setScalar(BANDI_SCALE);
  const mesh = gltf.scene.getObjectByProperty('isMesh', true);
  mesh.castShadow = true;
  const mixer = new AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  mixer.clipAction(clip).play();

  const resident = 'r4';
  lightHarborEvening(scene,resident,{hearth:true});
  const receivingFriends = ['r3', 'r5'];
  const spot = scene.point(resident);
  const tablePos = new THREE.Vector3(spot.x + 1.44, spot.y, spot.z - 0.04);
  const exhibit = createHarborExhibit(scene,{
    label:'완성한 찻자리 보기',lift:.72,spread:[4.5,3.7],zoom:3.3,portraitZoom:3.6,
    onFocus:()=>{inOpeningOverview=false;},
  });

  // Warm hearth light over Dongdong's tea table contrasts softly against the snowy harbor lane (no shadow pass cost).
  const teahouseWarmLight = new THREE.PointLight(0xffa93a, 2.55, 6.6, 1.35);
  teahouseWarmLight.castShadow = false;
  teahouseWarmLight.position.set(spot.x + 1.18, spot.y + 1.38, spot.z + 0.04);
  world.scene.add(teahouseWarmLight);

  const landscaping = createTeahouseLandscaping(THREE, spot.y);
  world.scene.add(landscaping.group);

  // Subtle warm ground halo around Dongdong's teahouse spot before completion
  const teaMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.64, 0.74, 36),
    new THREE.MeshBasicMaterial({color: 0xffdc8a, transparent: true, opacity: 0.82, depthWrite: false})
  );
  teaMarker.name = 'dongdong-teahouse-marker';
  teaMarker.rotation.x = -Math.PI / 2;
  teaMarker.position.set(spot.x, spot.y + 0.036, spot.z);
  teaMarker.raycast = noPick;
  world.scene.add(teaMarker);

  const dialog = document.getElementById('dialog');
  const frame = document.getElementById('bench');
  const open = document.getElementById('openBench');
  const next = document.getElementById('nextStep');
  const thanks = document.getElementById('teaThanks');
  const guide = document.getElementById('guideResident');

  const key = 'bandi:starlight:r4:dongdong-teahouse:village:v1';
  const benchSampleKey = 'bandi_starlight_r4_dongdong_teahouse_sample_v1';
  const mission = 'bandi-r4-dongdong-teahouse';
  const rewardKey = mission + ':served-v1';

  // Pre-build both the waiting first-request table (청록 주전자 + 첫 빈 잔) and the served reward table, and pre-compile GPU shaders.
  const waitingTable = createTeaWaitingTable(THREE);
  waitingTable.position.copy(tablePos);
  waitingTable.rotation.y = -0.22;
  world.scene.add(waitingTable);

  const preparedTable = createTeaReward(THREE, CANONICAL_ORDERS);
  preparedTable.position.copy(tablePos);
  preparedTable.rotation.y = -0.22;
  world.scene.add(preparedTable);
  world.scene.updateMatrixWorld(true);
  world.renderer.compile(world.scene, world.camera);
  world.scene.remove(preparedTable);

  // Place Bandi at the winter harbor lane junction [13, 13] so Bandi, Dongdong, the teal kettle, and the first empty cup
  // are all visible at a glance and Bandi walks ~4.4m straight down the open harbor path to receive the first request.
  const entryPos = {x: 11.2, y: 0.133, z: 10.8};
  player.g.position.set(entryPos.x, entryPos.y, entryPos.z);
  player.g.rotation.y = Math.PI / 2;
  delete player.g.position.walkEdge;

  let inOpeningOverview = true;
  let guideWalking = false;
  const DONGDONG_CLEAR_RADIUS = 1.4;
  const playerFootRing = world.scene.children.find(
    c => c.isMesh && c.geometry?.type === 'RingGeometry' && c.renderOrder === 21
  ) || null;

  function enforceTeahouseClearance() {
    const p = player.g.position;
    let clamped = false;
    const dx = p.x - spot.x;
    const dz = p.z - spot.z;
    const dist = Math.hypot(dx, dz);
    if (dist < DONGDONG_CLEAR_RADIUS) {
      const inv = dist > 1e-5 ? DONGDONG_CLEAR_RADIUS / dist : 1;
      p.x = dist > 1e-5 ? spot.x + dx * inv : spot.x - DONGDONG_CLEAR_RADIUS;
      p.z = dist > 1e-5 ? spot.z + dz * inv : spot.z;
      clamped = true;
    }
    const tx = (p.x - tablePos.x) / 1.12;
    const tz = (p.z - tablePos.z) / 0.82;
    const tDist = Math.hypot(tx, tz);
    if (tDist < 1) {
      const inv = tDist > 1e-5 ? 1 / tDist : 1;
      p.x = tDist > 1e-5 ? tablePos.x + tx * inv * 1.12 : tablePos.x - 1.12;
      p.z = tDist > 1e-5 ? tablePos.z + tz * inv * 0.82 : tablePos.z;
      clamped = true;
    }
    if (clamped && playerFootRing) {
      playerFootRing.position.set(p.x, p.y + 0.1, p.z);
    }
    return clamped;
  }

  function applyOpeningView() {
    if (!inOpeningOverview) return;
    world.followPlayer = false;
    const portrait = world.aspect < 0.9;
    world.center.set(portrait ? 14.12 : 13.78, 0, portrait ? 10.82 : 10.66);
    world.lookHeight = spot.y + 0.8;
    world.cameraHeight = world.lookHeight + 20.2;
    const overviewZoom = portrait ? 2.16 : 2.18;
    world.targetZoom = overviewZoom;
    world.zoom = overviewZoom;
    world.cameraPose = null;
  }

  let reward = null;
  let servedTable = null;
  let pendingServeCeremony = false;
  let lanternPulse = 0;
  let latestClock = 0;
  let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const friendGreetCooldown = {r3: 0, r5: 0};

  function hasPartialWorkbenchProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(benchSampleKey));
      if (!saved) return false;
      if (Array.isArray(saved.orders)) return saved.orders.some(o => o && o.cups > 0);
      return Number.isInteger(saved.cups) && saved.cups > 0;
    } catch {
      return false;
    }
  }

  function residentActor(stopId) {
    if (!stopId?.startsWith('r')) return null;
    const id = String.fromCharCode(97 + Number(stopId.slice(1)));
    return world.people.find(p => p.id === id) || null;
  }

  function orientFrontThreeQuarter(actor) {
    if (!actor || actor.watering) return;
    actor.g.rotation.y = world.angle - 0.55;
  }

  orientFrontThreeQuarter(residentActor(resident));

  function greetFromResidents(includeFriends = true) {
    const targets = includeFriends ? [resident, ...receivingFriends] : [resident];
    for (const stopId of targets) {
      const actor = residentActor(stopId);
      if (!actor || actor.watering) continue;
      actor.social = 2.6;
      actor.socialSampleTime = latestClock;
      orientFrontThreeQuarter(actor);
    }
  }

  function setThanksNote(text) {
    if (!text) {
      thanks.hidden = true;
      thanks.textContent = '';
      return;
    }
    thanks.textContent = text;
    thanks.hidden = false;
  }

  function triggerServeGratitude(note) {
    if (!servedTable) return;
    exhibit.focus();
    servedTable.userData.triggerServe(reducedMotion);
    lanternPulse = reducedMotion ? 0 : 1;
    landscaping.setServed(true, lanternPulse);
    greetFromResidents(true);
    setThanksNote(note);
  }

  // Respect direct wheel zoom or right/two-finger camera rotation immediately even before walking
  canvas.addEventListener('wheel', () => { inOpeningOverview = false; }, {passive: true});
  canvas.addEventListener('pointerdown', e => {
    if (e.button === 2 || e.shiftKey) inOpeningOverview = false;
  }, {passive: true});
  addEventListener('resize', () => {
    if (inOpeningOverview && !world.followPlayer) {
      world.resize();
      applyOpeningView();
    }
  });

  let prevX = player.g.position.x, prevZ = player.g.position.z;
  let cycle = 0, stepBlend = 0, hemBlend = 0, flowerBlend = 0, idleSettled = false;
  const originalFrame = world.frame.bind(world);
  world.frame = (dt, time = 0, reduced = false, ...rest) => {
    latestClock = time;
    reducedMotion = !!reduced;
    if (inOpeningOverview && (player.distance > 0.01 || scene.moving || world.followPlayer)) {
      inOpeningOverview = false;
    }

    enforceTeahouseClearance();
    if (guideWalking && scene.near(resident)) {
      guideWalking = false;
      scene.stop();
    }

    const travel = Math.hypot(player.g.position.x - prevX, player.g.position.z - prevZ);
    prevX = player.g.position.x;
    prevZ = player.g.position.z;
    if (travel < 1e-4) {
      player.moving = 0;
    }
    const speed = dt > 0 ? Math.min(1, travel / (dt * 3.2)) : 0;
    const follow = (current, target, rate) => current + (target - current) * (-Math.expm1(-dt * rate));
    stepBlend = follow(stepBlend, speed, 15);
    hemBlend = follow(hemBlend, stepBlend, 9);
    flowerBlend = follow(flowerBlend, stepBlend, 6);

    if (speed > 0 || stepBlend > 1e-4 || hemBlend > 1e-4 || flowerBlend > 1e-4) {
      idleSettled = false;
      cycle = (cycle + travel / 1.65 + dt * (1 - speed) * stepBlend * 0.9) % 1;
      mixer.setTime(cycle * clip.duration);
      mesh.morphTargetInfluences.forEach((value, i) => {
        mesh.morphTargetInfluences[i] = value * (i === 4 ? flowerBlend : i === 3 ? hemBlend : stepBlend);
      });
      gltf.scene.position.y = 0.026 * (1 - Math.cos(cycle * Math.PI * 4)) * stepBlend;
      gltf.scene.rotation.z = 0.019 * Math.sin(cycle * Math.PI * 2) * stepBlend;
    } else if (!idleSettled) {
      idleSettled = true;
      mesh.morphTargetInfluences.fill(0);
      gltf.scene.position.y = 0;
      gltf.scene.rotation.z = 0;
    }

    if (waitingTable.parent && waitingTable.visible) {
      waitingTable.userData.tick(time, reduced);
    }

    if (servedTable) {
      servedTable.userData.tick(dt, time, reduced);
      if (lanternPulse > 0) {
        lanternPulse = Math.max(0, lanternPulse - dt / 2.8);
        landscaping.setServed(true, lanternPulse);
      }
      for (const friendId of receivingFriends) {
        if (time >= friendGreetCooldown[friendId] && scene.near(friendId)) {
          friendGreetCooldown[friendId] = time + 12;
          const actor = residentActor(friendId);
          if (actor && !actor.watering) {
            actor.social = 2.4;
            actor.socialSampleTime = time;
            orientFrontThreeQuarter(actor);
          }
          setThanksNote('이웃 친구도 따뜻한 첫눈 차 향기에 고마워해요.');
        }
      }
    }

    const wasFollow = world.followPlayer;
    if (wasFollow && !inOpeningOverview && scene.near(resident)) {
      const k = reduced ? 1 : 1 - Math.exp(-Math.max(0, dt) * 5.5);
      world.center.x += (15.26 - world.center.x) * k;
      world.center.z += (10.8 - world.center.z) * k;
      world.followPlayer = false;
    }
    originalFrame(dt, time, reduced, ...rest);
    if (wasFollow) world.followPlayer = true;
  };

  if (new URLSearchParams(location.search).has('inspect')) {
    window.bandiPose = () => ({
      x: player.g.position.x,
      z: player.g.position.z,
      distance: player.distance,
      weights: [...mesh.morphTargetInfluences]
    });
  }

  function recognized(orders) {
    if (!Array.isArray(orders) || orders.length !== 2) return false;
    return [[120, 20, 6, 0], [134, 25, 5, 9]].every((row, i) => {
      const order = orders[i];
      return order && order.id === 'order-' + (i + 1) &&
        [order.totalCl, order.cupCl, order.cups, order.remainCl].every((n, j) => n === row[j]);
    });
  }

  function showReward(orders, restored = false) {
    if (!recognized(orders)) return false;
    reward = orders;
    waitingTable.visible = false;
    waitingTable.removeFromParent();
    servedTable = preparedTable;
    if (!servedTable.parent) world.scene.add(servedTable);
    exhibit.install(tablePos);
    teaMarker.visible = false;
    landscaping.setServed(true, 0);
    orientFrontThreeQuarter(residentActor(resident));
    next.textContent = SERVED_PROMPT;
    if (restored) {
      setThanksNote('첫눈 찻자리에 두 주문과 남은 차가 그대로 놓여 있어요.');
    }
    return true;
  }

  try {
    showReward(JSON.parse(localStorage.getItem(key)), true);
  } catch {}

  if (!reward) {
    next.textContent = START_PROMPT;
    setThanksNote('청록 주전자와 첫 빈 잔이 따뜻한 찻상에서 기다려요.');
  }

  function updateResident(here) {
    const nearNow = scene.near(resident);
    open.hidden = dialog.open || !nearNow;
    guide.hidden = dialog.open || !open.hidden;
    teaMarker.visible = !dialog.open && !reward && !nearNow;

    if (here === resident || nearNow) {
      orientFrontThreeQuarter(residentActor(resident));
      if (!dialog.open) {
        if (reward) {
          lanternPulse = reducedMotion ? 0 : 0.65;
          landscaping.setServed(true, lanternPulse);
          setThanksNote('동동이가 차를 함께 준비해 줘서 고맙다고 인사해요.');
        } else if (hasPartialWorkbenchProgress()) {
          next.textContent = RESUME_PROMPT;
          setThanksNote('따르던 잔과 주전자 양이 그대로 남아 있어요.');
        } else {
          next.textContent = FIRST_REQUEST_PROMPT;
          setThanksNote('손님에게 낼 두 주문을 차례대로 준비해 주세요.');
        }
      }
    }
  }

  function closeWorkbench() {
    if (!dialog.open) return;
    dialog.close();
    frame.removeAttribute('src');
    updateResident();
    if (pendingServeCeremony && servedTable) {
      pendingServeCeremony = false;
      triggerServeGratitude('동동이와 이웃 친구들이 따뜻한 첫눈 차에 고마워해요.');
    }
  }

  guide.addEventListener('click', () => {
    inOpeningOverview = false;
    guideWalking = true;
    scene.travel(resident);
  });
  open.addEventListener('click', () => {
    if (!scene.near(resident) || dialog.open) return;
    scene.stop();
    frame.src = '../../neon/dongdong-teahouse-village-resume.html?first-request';
    dialog.showModal();
    updateResident();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeWorkbench();
  });

  window.addEventListener('message', event => {
    const data = event.data;
    if (!dialog.open || event.origin !== location.origin || event.source !== frame.contentWindow ||
        data?.channel !== 'bandi-starlight-r4-workbench-v1' ||
        data.missionId !== mission || data.rewardKey !== rewardKey) return;
    if (data.type === 'workbench:complete' && !reward && showReward(data.orders, false)) {
      pendingServeCeremony = true;
      try {
        localStorage.setItem(key, JSON.stringify(reward));
      } catch {
        next.textContent = '차는 다 준비했어요. 이 기기에서는 결과를 저장할 수 없어요.';
      }
    }
    if (data.type === 'workbench:return') {
      closeWorkbench();
      if (!reward) {
        next.textContent = RESUME_PROMPT;
      }
    }
  });

  scene.walk(resident);
  applyOpeningView();
  updateResident();
  // Render one frame pose synchronization so initial screen queries match exact winter harbor opening framing
  world.frame(0, 0, reducedMotion);

  if (new URLSearchParams(location.search).has('inspect')) {
    const scratchVec = new THREE.Vector3();
    const scratchOffset = new THREE.Vector3();
    window.teaVillageInspect = () => {
      const pot = servedTable?.getObjectByName('remaining-tea') ?? null;
      const cupRows = servedTable
        ? servedTable.children.filter(child => child.name.startsWith('order-'))
        : [];
      const cupScreens = cupRows.flatMap(row =>
        row.children
          .filter(child => child.name === 'served-cup')
          .map(cup => {
            cup.getWorldPosition(scratchVec);
            scratchVec.y += 0.08;
            return world.screen(scratchVec);
          })
      );
      const kettleObj = waitingTable.userData.kettleAnchor;
      const firstCupObj = waitingTable.userData.firstCupAnchor;
      return {
        season: world.se,
        inOpeningOverview,
        player: {x: player.g.position.x, z: player.g.position.z},
        moving: scene.moving || world.player.moving > 0.01,
        nearResident: scene.near(resident),
        teaMarkerVisible: teaMarker.visible,
        nextStepText: next.textContent,
        camera: {
          angle: world.angle,
          zoom: world.zoom,
          targetZoom: world.targetZoom,
          followPlayer: world.followPlayer
        },
        openingTargets: {
          waitingVisible: !!waitingTable.parent && waitingTable.visible,
          bandiScreen: world.screen(scratchOffset.copy(player.g.position).add(scratchVec.set(0, 0.9, 0))),
          dongdongScreen: world.screen(scratchVec.set(spot.x, spot.y + 0.9, spot.z)),
          kettleScreen: (() => {
            kettleObj.getWorldPosition(scratchVec);
            return world.screen(scratchVec);
          })(),
          firstEmptyCupScreen: (() => {
            firstCupObj.getWorldPosition(scratchVec);
            return world.screen(scratchVec);
          })()
        },
        residents: world.people.filter(p => p.id !== 'player' && p.g.visible).map(p => ({
          id: p.id,
          x: Number(p.g.position.x.toFixed(3)),
          z: Number(p.g.position.z.toFixed(3)),
          social: Number((p.social || 0).toFixed(2))
        })),
        reward: reward?.map(order => [order.cups, order.remainCl]) ?? null,
        thanksNote: thanks.hidden ? null : thanks.textContent,
        landscaping: landscaping.metrics,
        render: {
          calls: world.renderer.info.render.calls,
          triangles: world.renderer.info.render.triangles,
          programs: world.renderer.info.programs?.length ?? 0,
          pixelRatioScale: world.renderBudget.scale
        },
        display: servedTable ? {
          cups: cupRows.map(row => row.children.filter(child => child.name === 'served-cup').length),
          remainderCl: pot.userData.remainderCl,
          ratio: {
            remainCl: pot.userData.remainderCl,
            totalCl: pot.userData.totalCl,
            expected: pot.userData.remainderCl / pot.userData.totalCl,
            actual: pot.userData.liquidHeight / pot.userData.potHeight
          },
          rewardDrawCalls: servedTable.userData.drawCalls,
          ceremony: servedTable.userData.getState(),
          tables: world.scene.children.filter(child => child.name === 'dongdong-served-tea').length,
          screen: world.screen(scratchOffset.copy(servedTable.position).add(scratchVec.set(0, 0.65, 0))),
          potScreen: (() => {
            pot.getWorldPosition(scratchVec);
            scratchVec.y += 0.14;
            return world.screen(scratchVec);
          })(),
          cupScreens,
          dongdongScreen: world.screen(scratchVec.set(spot.x, spot.y + 0.9, spot.z)),
          bandiScreen: world.screen(scratchOffset.copy(player.g.position).add(scratchVec.set(0, 0.9, 0)))
        } : null
      };
    };
  }
  status.hidden = true;
} catch (error) {
  status.textContent = '마을을 열 수 없어요. 새로고침해 주세요.';
  console.error(error);
}
