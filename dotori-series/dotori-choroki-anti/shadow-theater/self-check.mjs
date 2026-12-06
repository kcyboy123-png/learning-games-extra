// Math & state validation self-check for Porongi's Sunset Shadow Theater
import assert from 'node:assert/strict';
import {STAGE_KEY, ANGLE_KEY, MOTION_KEY, validAngleResult, validMotionResult, loadStageStore} from './stage-store.mjs';
import {transformPt} from './performance.mjs';

// 1. Asymmetric bird transformations preserve distinctness across all 6 poses
const sampleBeak = [1.18, -0.02];
const sampleWing = [-0.82, -0.95];
const seen = new Set();
for (const pose of ['base', 'flipH', 'flipV', 'cw90', 'ccw90', 'turn180']) {
 const b = transformPt(sampleBeak, pose).map(v => v.toFixed(3)).join(',');
 const w = transformPt(sampleWing, pose).map(v => v.toFixed(3)).join(',');
 const sig = `${b}|${w}`;
 assert.equal(seen.has(sig), false, `Pose ${pose} should produce unique beak+wing orientation`);
 seen.add(sig);
}

// 2. Pivot rotation math check: (3,4) rotated 90° CW around (5,4) -> (5,2)
const pin = [5, 4], start = [3, 4];
const [dx, dy] = [start[0] - pin[0], start[1] - pin[1]];
const [rx, ry] = transformPt([dx, dy], 'cw90');
assert.deepEqual([pin[0] + rx, pin[1] + ry], [5, 2]);

// 3. Result validators accept valid records and reject tampered/incomplete records
assert.equal(validAngleResult({ measured60: 60, measured110: 110, sumAngle: 80, beamAngle: 75, tint: 'amber' }), true);
assert.equal(validAngleResult({ measured60: 120, measured110: 110, sumAngle: 80, beamAngle: 75, tint: 'amber' }), false);
assert.equal(validAngleResult({ measured60: 60, measured110: 110, sumAngle: 80, beamAngle: 25, tint: 'amber' }), false);

assert.equal(validMotionResult({ palette: 'goldSky', slideSteps: 2, flipped: true, turned90: true, finale: 'turn' }), true);
assert.equal(validMotionResult({ palette: 'goldSky', slideSteps: 1, flipped: true, turned90: true, finale: 'turn' }), false);
assert.equal(validMotionResult({ palette: 'unknown', slideSteps: 2, flipped: true, turned90: true, finale: 'flip' }), false);

// 4. loadStageStore cross-reads ANGLE_KEY and MOTION_KEY if STAGE_KEY is partial/missing
const mem = new Map();
globalThis.localStorage = {
 getItem: k => mem.has(k) ? mem.get(k) : null,
 setItem: (k, v) => mem.set(k, String(v))
};
mem.set(ANGLE_KEY, JSON.stringify({ leg: 4, result: { measured60: 60, measured110: 110, sumAngle: 80, beamAngle: 60, tint: 'coral' } }));
mem.set(MOTION_KEY, JSON.stringify({ leg: 4, result: { palette: 'berryLeaf', slideSteps: 2, flipped: true, turned90: true, finale: 'turn' } }));
const recovered = loadStageStore();
assert.equal(recovered.angle?.beamAngle, 60);
assert.equal(recovered.angle?.tint, 'coral');
assert.equal(recovered.motion?.palette, 'berryLeaf');
assert.equal(recovered.motion?.finale, 'turn');

console.log('SELF_CHECK_PASSED');
