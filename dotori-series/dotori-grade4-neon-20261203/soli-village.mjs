import {createScene} from '../dokdo-post-game/scene.mjs';
import * as THREE from '../dokdo-post-game/lib/three.module.min.js';

const quest = parent.SoliQuadBridge;
const asking = quest.getState().villageMode === 'ask';
const stop = asking ? 'r3' : 'C';
const hand = document.querySelector('#hand');
const title = document.querySelector('#title');
const back = document.querySelector('#back');
const inspect = document.querySelector('#inspectArtwork');
const preview = document.querySelector('#signPreview');
const scene = createScene(document.querySelector('#world'), update);
scene.setIsland(asking ? 'main' : 'mist', stop);
scene.walk(stop);
if (!asking) {
  const narrow = matchMedia('(max-width: 480px) and (orientation: portrait)');
  function frameExhibit() {
    scene.follow();
    if (narrow.matches) scene.zoom(1.65 - scene.world.targetZoom);
    scene.world.zoom = scene.world.targetZoom;
    scene.world.resize();
  }
  frameExhibit();
  narrow.addEventListener('change', frameExhibit);
  const p = scene.point(stop);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(.16, .21, .16, 8),
    new THREE.MeshStandardMaterial({color:0x8f8571, roughness:1}));
  socket.position.set(p.x - 1.85, p.y + .08, p.z + .32);
  scene.world.scene.add(socket);
}
back.hidden = asking;
back.onclick = quest.closeVillage;
inspect.onclick = () => {
  const artwork = quest.signArtwork();
  if (!artwork || preview.open) return;
  preview.querySelector('img').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork);
  preview.showModal();
  scene.pause(true);
};
preview.addEventListener('close', () => {
  scene.pause(false);
  inspect.focus();
});

function placeArtwork(animate = false) {
  const svg = quest.signArtwork();
  if (!svg || scene.world.scene.getObjectByName('soli-installed-sign')) return;
  const texture = new THREE.TextureLoader().load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4),
    new THREE.MeshBasicMaterial({map:texture, transparent:true, alphaTest:.05, side:THREE.DoubleSide}));
  sign.name = 'soli-installed-sign';
  const p = scene.point(stop);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, 1.05, 8),
    new THREE.MeshStandardMaterial({color:0x986938, roughness:1}));
  post.position.set(p.x - 1.85, p.y + .5, p.z + .32);
  scene.world.scene.add(post);
  sign.position.set(post.position.x, p.y + 1.66, post.position.z);
  sign.rotation.y = .58;
  scene.world.scene.add(sign);
  if (animate && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const start = performance.now();
    function settle(now) {
      const t = Math.min(1, (now - start) / 340);
      const tilt = (1 - t) ** 2 * Math.cos(1.5 * Math.PI * t);
      sign.rotation.z = .085 * tilt;
      sign.rotation.x = -.04 * tilt;
      if (t < 1) requestAnimationFrame(settle);
    }
    settle(start);
  }
}
function update() {
  const installed = Boolean(quest.signArtwork());
  inspect.hidden = asking || !installed;
  const nearby = scene.near(stop);
  title.textContent = asking ? '서도 쉼터에 길을 알려 줄래?' : installed ? '내가 만든 서도 쉼터 표지판' : '여기에 내 표지판을 세워요';
  hand.textContent = asking ? (nearby ? '솔이의 부탁 받기' : '솔이에게 걷기') : installed ? '답장 읽기' : nearby ? '표지판 세우기' : '쉼터로 걷기';
  hand.disabled = false;
}
// An exhibit tap can end without a compatibility click after joystick input.
let replyTouch = null;
hand.addEventListener('touchstart', event => {
  replyTouch = !asking && quest.signArtwork() && event.touches.length === 1
    ? event.changedTouches[0] : null;
}, {passive: true});
hand.addEventListener('touchcancel', () => { replyTouch = null; });
document.addEventListener('touchstart', event => {
  if (event.touches.length > 1) replyTouch = null;
}, {capture: true, passive: true});
hand.addEventListener('touchmove', event => {
  if (!replyTouch) return;
  const point = event.touches[0];
  if (event.touches.length !== 1 || Math.hypot(point.clientX - replyTouch.clientX, point.clientY - replyTouch.clientY) > 8) replyTouch = null;
}, {passive: true});
hand.addEventListener('touchend', event => {
  if (asking || !quest.signArtwork()) return;
  event.preventDefault();
  const start = replyTouch;
  replyTouch = null;
  const end = event.changedTouches[0];
  if (!start || !end || start.identifier !== end.identifier || event.touches.length) return;
  if (Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 8) return;
  if (!hand.contains(document.elementFromPoint(end.clientX, end.clientY))) return;
  quest.closeVillage();
}, {passive: false});
hand.onclick = () => {
  if (!asking && quest.signArtwork()) return quest.closeVillage();
  if (!scene.near(stop)) return scene.travel(stop);
  if (asking) return quest.acceptInVillage();
  if (!quest.installSign()) {title.textContent = '저장하지 못했어요. 다시 눌러 주세요.'; return;}
  placeArtwork(true);
  update();
};
placeArtwork();
update();
