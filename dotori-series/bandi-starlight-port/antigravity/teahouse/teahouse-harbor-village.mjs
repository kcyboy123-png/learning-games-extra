import {createScene} from '../../../dokdo-post-game/scene.mjs';
import {GLTFLoader} from '../../../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js';
import * as THREE from '../../../dokdo-post-game/lib/three.module.min.js';
import {createTeaReward} from './teahouse-harbor-reward.mjs';
import {createTeahouseLandscaping} from './teahouse-harbor-landscaping.mjs';

const {AnimationMixer, Group} = THREE;

const CANONICAL_ORDERS = [
  {id: 'order-1', totalCl: 120, cupCl: 20, cups: 6, remainCl: 0},
  {id: 'order-2', totalCl: 134, cupCl: 25, cups: 5, remainCl: 9}
];

const status = document.querySelector('output');
try {
  const gltf = await new GLTFLoader().loadAsync(
    new URL('../../../dotori-tripo-cast/bandi/bandi-walk.glb', import.meta.url).href
  );
  const scene = createScene(document.querySelector('canvas'), updateResident);
  const {world} = scene;
  const player = world.player;
  const hiddenRabbit = new Group();
  hiddenRabbit.visible = false;
  for (const child of [...player.g.children]) {
    if (child.name !== 'actor-ground-shadow') hiddenRabbit.add(child);
  }
  player.g.add(hiddenRabbit, gltf.scene);
  gltf.scene.scale.setScalar(3.1);
  const mesh = gltf.scene.getObjectByProperty('isMesh', true);
  mesh.castShadow = true;
  const mixer = new AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  mixer.clipAction(clip).play();

  const resident = 'r4';
  const receivingFriends = ['r3', 'r5'];
  const spot = scene.point(resident);
  const landscaping = createTeahouseLandscaping(THREE, spot.y);
  world.scene.add(landscaping.group);

  const dialog = document.getElementById('dialog');
  const frame = document.getElementById('bench');
  const open = document.getElementById('openBench');
  const next = document.getElementById('nextStep');
  const thanks = document.getElementById('teaThanks');
  const guide = document.getElementById('guideResident');

  const key = 'bandi:starlight:r4:dongdong-teahouse:village:v1';
  const mission = 'bandi-r4-dongdong-teahouse';
  const rewardKey = mission + ':served-v1';

  // Pre-build reward table & pre-compile all GPU shaders during initial scene load to prevent return-time hitches.
  const preparedTable = createTeaReward(THREE, CANONICAL_ORDERS);
  preparedTable.position.set(spot.x + 1.44, spot.y, spot.z - 0.04);
  preparedTable.rotation.y = -0.22;
  world.scene.add(preparedTable);
  world.scene.updateMatrixWorld(true);
  world.renderer.compile(world.scene, world.camera);
  world.scene.remove(preparedTable);

  let reward = null;
  let servedTable = null;
  let pendingServeCeremony = false;
  let lanternPulse = 0;
  let latestClock = 0;
  let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const friendGreetCooldown = {r3: 0, r5: 0};

  function residentActor(stopId) {
    if (!stopId?.startsWith('r')) return null;
    const id = String.fromCharCode(97 + Number(stopId.slice(1)));
    return world.people.find(p => p.id === id) || null;
  }

  function orientFrontThreeQuarter(actor) {
    if (!actor || actor.watering) return;
    actor.g.rotation.y = world.angle - 0.55;
  }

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
    servedTable.userData.triggerServe(reducedMotion);
    lanternPulse = reducedMotion ? 0 : 1;
    landscaping.setServed(true, lanternPulse);
    greetFromResidents(true);
    setThanksNote(note);
  }

  let last = player.distance, cycle = 0, stepBlend = 0, hemBlend = 0, flowerBlend = 0, idleSettled = false;
  const originalFrame = world.frame.bind(world);
  world.frame = (dt, time = 0, reduced = false, ...rest) => {
    latestClock = time;
    reducedMotion = !!reduced;

    const travel = Math.max(0, player.distance - last);
    last = player.distance;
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

    originalFrame(dt, time, reduced, ...rest);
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
    servedTable = preparedTable;
    if (!servedTable.parent) world.scene.add(servedTable);
    landscaping.setServed(true, 0);
    orientFrontThreeQuarter(residentActor(resident));
    next.textContent = '첫 주문 6잔 · 둘째 주문 5잔 · 남은 차 0.09 L';
    if (restored) {
      setThanksNote('첫눈 찻자리에 두 주문과 남은 차가 그대로 놓여 있어요.');
    }
    return true;
  }

  try {
    showReward(JSON.parse(localStorage.getItem(key)), true);
  } catch {}

  function updateResident(here) {
    open.hidden = dialog.open || !scene.near(resident);
    guide.hidden = dialog.open || !open.hidden;
    if (here === resident) {
      orientFrontThreeQuarter(residentActor(resident));
      if (reward && !dialog.open) {
        lanternPulse = reducedMotion ? 0 : 0.65;
        landscaping.setServed(true, lanternPulse);
        setThanksNote('동동이가 차를 함께 준비해 줘서 고맙다고 인사해요.');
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

  guide.addEventListener('click', () => scene.travel(resident));
  open.addEventListener('click', () => {
    if (!scene.near(resident) || dialog.open) return;
    scene.stop();
    frame.src = '../../neon/dongdong-teahouse-village-resume.html';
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
        next.textContent = '동동이에게 말을 걸면 따르던 차를 이어서 준비할 수 있어요.';
      }
    }
  });

  scene.walk(resident);
  updateResident();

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
      return {
        player: {x: player.g.position.x, z: player.g.position.z},
        moving: scene.moving || world.player.moving > 0.01,
        nearResident: scene.near(resident),
        camera: {
          angle: world.angle,
          zoom: world.zoom,
          targetZoom: world.targetZoom,
          followPlayer: world.followPlayer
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
