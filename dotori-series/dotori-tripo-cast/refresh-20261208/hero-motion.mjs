const fullTurn = Math.PI * 2;
const gait = {
  choroki: {stride: .68, lift: .013, sway: .022, curiosity: .12},
  mongsil: {stride: .73, lift: .018, sway: .029, curiosity: .09},
  bandi: {stride: .62, lift: .011, sway: .017, curiosity: .15}
};

const approach = (value, target, dt, rate) => value + (target - value) * -Math.expm1(-dt * rate);

export function createHeroMotion(player, model, mesh, character) {
  const {stride, lift, sway, curiosity} = gait[character];
  const {StepLeft, StepRight, FootSettle, CapeHem, TailFollow} = mesh.morphTargetDictionary;
  const neutralHeight = model.scale.y;
  const neutralY = model.position.y;
  let distance = player.distance, heading = player.g.rotation.y;
  let phase = 0, blend = 0, drift = 0, turn = 0, rest = 0, hem = 0, tail = 0;

  return {
    get blend() { return blend; },
    update(dt, reduced, groundTravel) {
      const travel = groundTravel ?? Math.max(0, player.distance - distance);
      const currentHeading = player.g.rotation.y;
      const delta = Math.atan2(Math.sin(currentHeading - heading), Math.cos(currentHeading - heading));
      distance = player.distance;
      heading = currentHeading;
      if (dt <= 0) return;

      const moving = travel > .0005;
      const pace = moving && travel <= dt * 8 ? Math.min(1, travel / (dt * 2.4)) : 0;
      blend = reduced ? 0 : approach(blend, pace, dt, moving ? 16 : 12);
      // Finish the last fraction of a step as the model settles onto both feet.
      drift = reduced ? 0 : approach(drift, moving ? pace : 0, dt, moving ? 22 : 15);
      phase = (phase + (moving ? Math.min(travel, dt * 8) / stride : drift * dt * .48)) % 1;
      rest = moving || reduced ? 0 : rest + dt;
      turn = reduced ? 0 : approach(turn, Math.max(-1, Math.min(1, delta / (dt * 5))), dt, 14);
      hem = reduced ? 0 : approach(hem, blend, dt, 9);
      tail = reduced ? 0 : approach(tail, blend, dt, 7);

      const angle = phase * fullTurn;
      const swing = Math.sin(angle) * blend * (1 - .26 * Math.abs(turn));
      const glance = rest % 7;
      const look = glance > 2.7 && glance < 4.6
        ? Math.sin((glance - 2.7) / 1.9 * fullTurn) * curiosity * (1 - blend)
        : 0;
      mesh.morphTargetInfluences[StepLeft] = Math.max(0, swing);
      mesh.morphTargetInfluences[StepRight] = Math.max(0, -swing);
      if (CapeHem !== undefined) {
        mesh.morphTargetInfluences[FootSettle] = .22 * blend * (1 - Math.abs(Math.sin(angle)));
        mesh.morphTargetInfluences[CapeHem] = .60 * hem * Math.sin(angle - .55);
        mesh.morphTargetInfluences[TailFollow] = .66 * tail * Math.sin(angle - 1.2);
      }
      model.position.y = neutralY + lift * Math.abs(swing);
      model.rotation.x = .045 * blend;
      model.rotation.y = look - .058 * turn;
      model.rotation.z = sway * swing - .032 * turn * blend;
      model.scale.y = neutralHeight * (1 + .008 * Math.sin(rest * 2.2) * (1 - blend));
    }
  };
}
