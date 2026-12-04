import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStrideState,
  computeTalkWeight,
  computeWalkWeight,
  rigidLegDrop,
  solveWalkLegFront,
  solveWalkLegSide,
} from './walkPhysics';
import {
  angLerpDeg,
  easeOutCubic,
  easeRef,
  logLerp,
  settleCurve,
  solveSmoothedStageCamera,
} from './cameraSolver';
import {
  applyCharacterOverride,
  clearSceneOverride,
  mergeSceneOverride,
  parsePartEditFallback,
  syncCharacterPosInStageCode,
} from '../utils/sceneEdits';
import type { ParsedPerson, ParsedTake } from '../types/studio';

test('walkPhysics: side and front walk legs NEVER shrink/scale bone length and bend knees naturally', () => {
  let deepestSideKnee = 0;
  let straightestStanceKnee = -10;
  let deepestFrontKnee = 0;

  for (let i = 0; i < 64; i++) {
    const ph = (i / 64) * Math.PI * 2;
    const sideLeg = solveWalkLegSide(ph, 0.42);
    const frontLeg = solveWalkLegFront(ph, 0.78);

    // 4th component (legacy leg scaling hack) MUST ALWAYS be strictly 0
    assert.equal(sideLeg[3], 0, 'sideLeg must never scale bone length');
    assert.equal(frontLeg[3], 0, 'frontLeg must never scale bone length');

    if (sideLeg[1] < deepestSideKnee) deepestSideKnee = sideLeg[1];
    if (Math.cos(ph) < -0.8 && sideLeg[1] > straightestStanceKnee) {
      straightestStanceKnee = sideLeg[1];
    }
    if (frontLeg[1] < deepestFrontKnee) deepestFrontKnee = frontLeg[1];
  }

  // Deep knee flexion during swing (<= -0.80 rad) and nearly straight at mid-stance (~ -0.05 rad)
  assert.ok(
    deepestSideKnee <= -0.8,
    `Expected deep swing knee bend <= -0.80 rad, got ${deepestSideKnee}`,
  );
  assert.ok(
    straightestStanceKnee >= -0.15 && straightestStanceKnee <= -0.02,
    `Expected near-straight mid-stance knee, got ${straightestStanceKnee}`,
  );
  assert.ok(
    deepestFrontKnee <= -0.7,
    `Expected clear front-view knee flexion <= -0.70 rad, got ${deepestFrontKnee}`,
  );

  // Rigid leg drop stays consistent with exact thigh + shin geometry
  const standDrop = rigidLegDrop([0, 0, 0, 0], 0.315, 0.365, 0.038);
  assert.ok(Math.abs(standDrop - (0.315 + 0.365 + 0.038)) < 1e-6);
});

test('walkPhysics: stride cadence locks to cumulative distance travelled with zero drift', () => {
  const s0 = computeStrideState({
    speedPerFrame: 0.04,
    distanceTravelled: 0,
    timeSec: 0,
    pace: 1.5,
    seed: 0,
    thighLen: 0.315,
    shinLen: 0.365,
  });
  const halfStride = 2 * (0.315 + 0.365) * Math.sin(s0.stepAmp);
  const s1 = computeStrideState({
    speedPerFrame: 0.04,
    distanceTravelled: halfStride,
    timeSec: 9.99, // disconnected wall-clock time must NOT break world lock
    pace: 1.5,
    seed: 0,
    thighLen: 0.315,
    shinLen: 0.365,
  });

  assert.equal(s0.worldLocked, true);
  assert.equal(s1.worldLocked, true);
  assert.ok(
    Math.abs(s1.phase - s0.phase - Math.PI) < 1e-4,
    `Expected exactly PI phase advance per half-stride, got ${s1.phase - s0.phase}`,
  );
});

test('walkPhysics: contact drops hip & squashes, passing rises, and talk adds physical weight', () => {
  // Contact at phase = PI/2 (|sin| = 1, cos = 0)
  const contact = computeWalkWeight(Math.PI / 2, 0.14, 1.0, true);
  // Passing at phase = 0 (sin = 0, |cos| = 1)
  const passing = computeWalkWeight(0, 0.14, 1.0, true);

  assert.ok(contact.hipBounceY < -0.01, `Expected hip drop on contact, got ${contact.hipBounceY}`);
  assert.ok(contact.squash < 0.98, `Expected compression squash on contact, got ${contact.squash}`);
  assert.ok(passing.hipBounceY > 0.01, `Expected hip rise at passing, got ${passing.hipBounceY}`);
  assert.ok(contact.forwardLean > 0.04, 'Expected forward lean in side walk');

  // Talk weight shifts across frames
  let minShift = Infinity;
  let maxShift = -Infinity;
  let minSquash = 1;
  for (let f = 0; f < 90; f++) {
    const tw = computeTalkWeight(f, 0.2);
    if (tw.shiftX < minShift) minShift = tw.shiftX;
    if (tw.shiftX > maxShift) maxShift = tw.shiftX;
    if (tw.squash < minSquash) minSquash = tw.squash;
  }
  assert.ok(maxShift - minShift > 0.03, 'Expected lateral weight shift during talk');
  assert.ok(minSquash < 0.995, 'Expected subtle beat compression during talk');
});

test('cameraSolver: quintic easing, shortest-arc orbit, logarithmic dolly, and +/-5f temporal smoothing', () => {
  assert.equal(easeRef(0), 0);
  assert.equal(easeRef(1), 1);
  assert.equal(easeRef(0.5), 0.5);
  assert.ok(easeOutCubic(0.3) > easeRef(0.3), 'Aim easeOut should lead position easeRef');

  // Shortest-arc wrap across 350° -> 10° goes through 360°, not backwards through 180°
  const midAng = angLerpDeg(350, 10, 0.5);
  assert.ok(Math.abs(midAng - 360) < 1e-6, `Expected 360°, got ${midAng}`);

  // Logarithmic midpoint between 2m and 8m is geometric mean 4m
  assert.ok(Math.abs(logLerp(2, 8, 0.5) - 4) < 1e-6);
  assert.equal(settleCurve(0), 0);
  assert.ok(settleCurve(1) > 0.99);

  // Temporal filter smooths an abrupt target jump inside a shot
  const takes: ParsedTake[] = [
    {
      name: 's1',
      why: 'test',
      keys: [
        { time: 0, subject: 'hero', size: 'FS', az: 10, el: 8, fov: 42, dof: 0 },
      ],
    },
  ];
  const getPeopleAtFrame = (f: number): ParsedPerson[] => [
    {
      who: 'hero',
      p: [f >= 20 ? 3.0 : 0.0, 0, 0],
      act: 'walk',
      expr: 'neutral',
      look: 0,
      view: 'side',
    },
  ];

  const c19 = solveSmoothedStageCamera({
    takes,
    frame: 19,
    fps: 30,
    shotName: 's1',
    shotStartFrame: 0,
    shotEndFrame: 60,
    getPeopleAtFrame,
    radiusFrames: 5,
  });
  const c20 = solveSmoothedStageCamera({
    takes,
    frame: 20,
    fps: 30,
    shotName: 's1',
    shotStartFrame: 0,
    shotEndFrame: 60,
    getPeopleAtFrame,
    radiusFrames: 5,
  });

  const frameJump = Math.abs(c20.target.x - c19.target.x);
  assert.ok(
    frameJump < 0.7,
    `Expected smoothed camera target jump < 0.7m across step discontinuity, got ${frameJump}`,
  );
});

test('sceneEdits: targeted overrides preserve untouched objects and sync coordinates into stage.ts', () => {
  let edits = mergeSceneOverride(undefined, 'prop:booth', {
    color: '#8c5e3c',
    materialClass: 'wood',
  });
  edits = mergeSceneOverride(edits, 'char:host', {
    act: 'wave',
    expr: 'shock',
  });

  // Untouched object remains intact
  assert.equal(edits.objects['prop:booth']?.materialClass, 'wood');
  assert.equal(edits.objects['char:host']?.act, 'wave');

  // Clearing one part leaves the other untouched
  const cleared = clearSceneOverride(edits, 'char:host');
  assert.equal(cleared.objects['char:host'], undefined);
  assert.equal(cleared.objects['prop:booth']?.color, '#8c5e3c');

  // Character override applies cleanly without mutation
  const basePerson: ParsedPerson = {
    who: 'host',
    p: [0, 0, 0],
    act: 'idle',
    expr: 'neutral',
    look: 0,
    view: 'front',
  };
  const updated = applyCharacterOverride(basePerson, edits.objects['char:host']);
  assert.equal(updated.act, 'wave');
  assert.equal(updated.expr, 'shock');
  assert.equal(basePerson.act, 'idle');

  // Fallback NLP parser handles new semantic PBR materials & actions
  const propRes = parsePartEditFallback('Make it brushed steel and bigger', 'prop');
  assert.equal(propRes.patch.materialClass, 'steel');
  assert.ok((propRes.patch.transform?.scale[0] ?? 1) > 1.1);

  const charRes = parsePartEditFallback('Look shocked, wave, crimson outfit', 'character');
  assert.equal(charRes.patch.act, 'wave');
  assert.equal(charRes.patch.expr, 'shock');
  assert.equal(charRes.patch.color, '#b42b38');

  // Stage code coordinate sync
  const code = `const people = [{ who: 'host', p: [0.5, 0, -1.2], act: 'talk' }];`;
  const synced = syncCharacterPosInStageCode(code, 'host', [2.25, 0, 1.5]);
  assert.ok(synced.includes('p: [2.25, 0, 1.5]'));
});
