import * as T from '../dokdo-post-game/lib/three.module.min.js';
import {harborLightTexture} from './harbor-evening.mjs';

export function createHarborExhibit(scene, {label, lift, spread, zoom, portraitZoom, onFocus}) {
  const {world} = scene;
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'viewHarborExhibit';
  button.textContent = label;
  button.hidden = true;
  button.setAttribute('aria-pressed','false');
  Object.assign(button.style,{background:'#f4da9d',color:'#49341f',margin:'3px 5px 0 0'});
  document.querySelector('#mission').append(button);

  const pool = new T.Mesh(
    new T.PlaneGeometry(...spread),
    new T.MeshBasicMaterial({
      map:harborLightTexture(),transparent:true,opacity:.65,
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
    }),
  );
  pool.name = 'harbor-completed-exhibit-light';
  pool.rotation.x = -Math.PI/2;
  pool.visible = false;
  world.scene.add(pool);

  const point = new T.Vector3();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;
  let transition = 0;
  function caption() {
    button.textContent = active ? '산책 시점으로' : label;
    button.setAttribute('aria-pressed',String(active));
  }
  function follow() {
    cancelAnimationFrame(transition);
    active = false;
    caption();
    scene.follow();
  }
  function focus() {
    if (button.hidden) return;
    cancelAnimationFrame(transition);
    scene.stop();
    onFocus?.();
    active = true;
    caption();
    world.followPlayer = false;
    const origin = world.center.clone();
    const height = world.lookHeight ?? point.y + lift;
    const started = performance.now();
    function move(now) {
      // Walking takes over the camera immediately, including during the pan.
      if (world.followPlayer) { active = false; caption(); return; }
      const t = reduced.matches ? 1 : Math.min(1,(now-started)/520);
      const u = 1-(1-t)**3;
      world.center.x = origin.x+(point.x-origin.x)*u;
      world.center.z = origin.z+(point.z-origin.z)*u;
      world.lookHeight = height+(point.y+lift-height)*u;
      world.cameraHeight = world.lookHeight+20.2;
      if (t<1) transition = requestAnimationFrame(move);
    }
    move(started);
  }
  button.addEventListener('click',()=>{
    if (active && !world.followPlayer) follow();
    else focus();
  });
  // The core scene resumes follow on joystick, keyboard or click-to-walk.
  const frame = world.frame.bind(world);
  world.frame = (...args)=>{
    if (active && world.followPlayer) { active = false; caption(); }
    if (active) world.targetZoom = world.aspect<.9 ? portraitZoom : zoom;
    return frame(...args);
  };

  return {
    install(position) {
      point.copy(position);
      pool.position.set(point.x,point.y+.07,point.z);
      pool.visible = true;
      button.hidden = false;
    },
    focus,
  };
}
