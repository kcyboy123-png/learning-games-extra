import {createHeroMotion} from './hero-motion.mjs';

const modelUrl = new URL('./choroki-c-v2.glb', import.meta.url);

export async function attachChorokiModel(world, GLTFLoader) {
  const {scene: model} = await new GLTFLoader().loadAsync(modelUrl.href);
  const mesh = model.getObjectByProperty('isMesh', true);
  const {StepLeft, StepRight} = mesh?.morphTargetDictionary ?? {};
  if (StepLeft === undefined || StepRight === undefined) throw new Error('초록이 보행 자세가 없습니다.');

  const player = world.player;
  const scale = 1.37;
  model.name = 'choroki-c';
  model.scale.setScalar(scale);
  for (const part of player.g.children) {
    if (part.name !== 'actor-ground-shadow') part.visible = false;
  }
  if (player.rabbitArt) player.rabbitArt.sprite.removeFromParent();
  player.g.add(model);
  const groundRing = world.scene.children.find(part =>
    part.renderOrder === 21 && part.geometry?.type === 'RingGeometry'
  );
  if (groundRing) groundRing.material.depthTest = true;

  const motion = createHeroMotion(player, model, mesh, 'choroki');
  const frame = world.frame.bind(world);
  world.frame = (dt, time, reduced) => {
    motion.update(dt, reduced);
    frame(dt, time, reduced);
  };
  return {model, scale, get blend() { return motion.blend; }};
}
