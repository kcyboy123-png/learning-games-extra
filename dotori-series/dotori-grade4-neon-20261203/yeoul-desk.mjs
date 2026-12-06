import {createScene} from '../dokdo-post-game/scene.mjs';
import * as THREE from '../dokdo-post-game/lib/three.module.min.js';
import {makePostcardTexture} from './neon-postcard-texture.mjs';
import {mountPostcardOnDesk} from './neon-desk-postcard.mjs';

const desk = parent.YeoulPolygonBridge;
const hand = document.querySelector('#hand');
const title = document.querySelector('#title');
const inspectCard = document.querySelector('#inspectCard');
const viewer = document.querySelector('#dialog');
const back = document.querySelector('#back');
const village = new URLSearchParams(location.search).get('place') === 'village';
const scene = createScene(document.querySelector('#world'), updateAction);
if (village) {
  scene.setIsland('main', 'H');
  scene.walk('H');
  document.querySelector('#world').setAttribute('aria-label', '도토리마을 선착장');
  document.querySelector('.brand b').textContent = '도토리마을 선착장';
  back.textContent = '답장 읽기';
} else {
  scene.setIsland('mist', 'B');
  scene.walk('B');
}
let prop, texture;
function showDesk() {
  prop?.dispose();
  texture?.dispose();
  const colors = desk.receivedColors();
  texture = colors ? makePostcardTexture(THREE, colors) : null;
  inspectCard.hidden = !texture;
  prop = mountPostcardOnDesk(THREE, scene.world.scene, scene.point('B'), texture);
  updateAction();
}
function updateAction() {
  if (village) {
    title.textContent = '배달을 마치고 마을에 돌아왔어요';
    hand.textContent = scene.near('H') ? '독도 엽서 다시 보기' : '선착장으로 걷기';
    hand.disabled = false;
    return;
  }
  const received = Boolean(desk.receivedColors());
  back.textContent = received ? '마을로 돌아가기' : '작업대로';
  title.textContent = received ? '내 엽서가 책상에 놓였어요' : '빈 받침에 엽서를 놓아요';
  hand.textContent = !desk.needsHandoff() ? '답장 읽기' : scene.near('B') ? '엽서 건네기' : '책상으로 걷기';
  hand.disabled = false;
}
hand.onclick = () => {
  if (village) return scene.near('H') ? desk.revisitDesk() : scene.travel('H');
  if (!desk.needsHandoff()) return desk.closeDesk();
  if (!scene.near('B')) return scene.travel('B');
  if (desk.receive()) showDesk();
  else title.textContent = '저장하지 못했어요. 다시 시도해요.';
};
back.onclick = () => !village && desk.receivedColors() ? desk.returnToVillage() : desk.closeDesk();
inspectCard.onclick = () => {
  if (!texture || viewer.open) return;
  document.querySelector('#cardFace').src = texture.image.toDataURL();
  scene.pause(true);
  viewer.showModal();
};
viewer.addEventListener('close', () => scene.pause(false));
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const r = viewer.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
});
if (village) updateAction();
else showDesk();
