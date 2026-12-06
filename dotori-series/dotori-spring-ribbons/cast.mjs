import * as T from '../dokdo-post-game/lib/three.module.min.js';

const loader = new T.TextureLoader();

async function loadMongsil() {
  const { GLTFLoader } = await import('../dokdo-post-game/village/vendor/three-r162/GLTFLoader.js');
  const gltf = new GLTFLoader();
  const source = new URL('./assets/mongsil.glb', import.meta.url);
  const compressed = new URL('./assets/mongsil.glb.gz', import.meta.url);
  if (typeof DecompressionStream === 'function') {
    try {
      const response = await fetch(compressed, { priority: 'low' });
      if (response.ok && response.body) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
        const bytes = await new Response(stream).arrayBuffer();
        return await gltf.parseAsync(bytes, new URL('.', source).href);
      }
    } catch {
      // The original is also served for browsers or hosts without the compressed representation.
    }
  }
  return gltf.loadAsync(source.href);
}

function picture(url, height) {
  const map = loader.load(url);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, alphaTest: .4, transparent: false, depthWrite: true }));
  sprite.center.set(.5, 0);
  sprite.userData.height = height;
  sprite.scale.set(height * .8, height, 1);
  map.onUpdate = () => {
    const { width, height: h } = map.image;
    sprite.scale.set(height * width / h, height, 1);
  };
  return sprite;
}

export function mongsilPlayer(world) {
  // Give four-gigabyte devices a smaller render target while keeping the same scene.
  if (navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 2) {
    const budget = world.renderBudget;
    budget.max = Math.min(budget.max, .85);
    budget.scale = Math.min(budget.scale, budget.max);
    world.sun.shadow.mapSize.set(1024, 1024);
    world.resize();
  }
  const p = world.player;
  const art = p.rabbitArt;
  const sprite = picture(new URL('./assets/mongsil-preview.webp', import.meta.url).href, 1.62);
  sprite.name = 'mongsil-preview';

  if (art) {
    art.sprite.removeFromParent();
    art.sprite = new T.Sprite(art.sprite.material);
    art.fallback.removeFromParent();
    art.fallback = new T.Group();
    art.originalContact.visible = false;
  }
  // Prevent Dokdo cliff-echo pass in shared world.mjs from attaching a rabbit silhouette onto Mongsil.
  world.echoMaterials ??= new Map();
  world.rabbitEcho ??= new T.Sprite();

  const ring = world.scene.children.find(o => o.renderOrder === 21 && o.geometry?.type === 'RingGeometry');
  if (ring?.material) {
    ring.material.depthTest = true;
    ring.material.depthWrite = false;
  }

  p.g.add(sprite);

  const baseFrame = world.frame.bind(world);
  let walkMesh = null;
  let leftIdx = -1;
  let rightIdx = -1;
  let holder = null;
  let lastDistance = p.distance;
  let blend = 0;

  world.frame = (dt, time, reduced) => {
    if (ring) ring.position.y = p.g.position.y + .035;
    if (walkMesh && holder) {
      const travel = Math.max(0, p.distance - lastDistance);
      lastDistance = p.distance;
      const speed = dt > 0 ? Math.min(1, travel / (dt * 2.3)) : 0;
      blend += (speed - blend) * (-Math.expm1(-dt * 18));
      const step = reduced ? 0 : Math.sin(p.distance / .78 * 2 * Math.PI) * blend;
      walkMesh.morphTargetInfluences[leftIdx] = Math.max(0, step);
      walkMesh.morphTargetInfluences[rightIdx] = Math.max(0, -step);
      holder.position.y = reduced ? 0 : Math.abs(step) * .018;
    } else {
      lastDistance = p.distance;
    }
    baseFrame(dt, time, reduced);
  };

  loadMongsil().then(({ scene: model }) => {
    const mesh = model.getObjectByProperty('isMesh', true);
    const left = mesh?.morphTargetDictionary?.StepLeft;
    const right = mesh?.morphTargetDictionary?.StepRight;
    if (left === undefined || right === undefined) throw new Error('Missing Mongsil walk poses');
    // Keep the wool's color while softening the hard creases under the village sun.
    const material = mesh.material;
    material.normalScale.multiplyScalar(.14);
    material.metalness = 0;
    material.roughnessMap = null;
    material.roughness = .91;
    material.color.multiplyScalar(.53);
    material.emissiveMap = material.map;
    material.emissive.setScalar(.47);
    const group = new T.Group();
    group.name = 'mongsil';
    const box = new T.Box3().setFromObject(model);
    const scale = 1.62 / (box.max.y - box.min.y);
    model.scale.setScalar(scale);
    model.position.y = -box.min.y * scale;
    group.add(model);
    p.g.add(group);
    holder = group;
    walkMesh = mesh;
    leftIdx = left;
    rightIdx = right;
    sprite.removeFromParent();
    sprite.material.map.dispose();
    sprite.material.dispose();
  }).catch(error => console.warn('Mongsil model unavailable; using the preview.', error));

  return sprite;
}
