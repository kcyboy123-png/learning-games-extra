import {createScene} from '../dokdo-post-game/scene.mjs';
import * as THREE from '../dokdo-post-game/lib/three.module.min.js';
import {makePostcardTexture} from './neon-postcard-texture.mjs';
import {mountPostcardOnDesk} from './neon-desk-postcard.mjs';

const desk = parent.YeoulPolygonBridge;
const hand = document.querySelector('#hand');
const title = document.querySelector('#title');
const inspectCard = document.querySelector('#inspectCard');
const viewer = document.querySelector('#dialog');
const scene = createScene(document.querySelector('#world'), updateAction);
scene.setIsland('mist', 'B');
scene.walk('B');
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
  const received = Boolean(desk.receivedColors());
  title.textContent = received ? '내 엽서가 책상에 놓였어요' : '빈 받침에 엽서를 놓아요';
  hand.textContent = !desk.needsHandoff() ? '답장 읽기' : scene.near('B') ? '엽서 건네기' : '책상으로 걷기';
  hand.disabled = false;
}
hand.onclick = () => {
  if (!desk.needsHandoff()) return desk.closeDesk();
  if (!scene.near('B')) return scene.travel('B');
  if (desk.receive()) showDesk();
  else title.textContent = '저장하지 못했어요. 다시 시도해요.';
};
document.querySelector('#back').onclick = desk.closeDesk;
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
showDesk();
