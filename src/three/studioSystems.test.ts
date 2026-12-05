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
  updateSceneLighting,
  updateShotCameraOverride,
} from '../utils/sceneEdits';
import * as THREE from 'three';
import {
  RICKS_CLIPS_PRESET_LIST,
  createLightingConfig,
  defaultPresetForTod,
  evaluateLightingMeter,
  sunSphericalToCartesian,
} from './lightingPresets';
import { applyRickInkOutlines } from './rickOutlines';
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from '../utils/historyStack';
import { DEFAULT_STUDIO_SETTINGS } from '../utils/studioSettings';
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

  // Lighting & shot overrides survive object edits
  const sunset = createLightingConfig('golden_sunset');
  let withLight = updateSceneLighting(edits, sunset);
  withLight = updateShotCameraOverride(withLight, 'alley_intro', {
    transition: 'dolly',
    smoothness: 0.7,
    fov: 38,
    dof: 12,
  });
  const afterObjPatch = mergeSceneOverride(withLight, 'prop:booth', {
    roughness: 0.25,
  });
  assert.equal(afterObjPatch.lighting?.presetId, 'golden_sunset');
  assert.equal(afterObjPatch.shotOverrides?.alley_intro?.transition, 'dolly');
});

test('lightingPresets: all 5 Rick’s Clips presets avoid bloom hotspots & crushed blacks', () => {
  assert.equal(RICKS_CLIPS_PRESET_LIST.length, 5);
  for (const preset of RICKS_CLIPS_PRESET_LIST) {
    assert.ok(
      preset.config.bloomThreshold >= 0.96,
      `${preset.id} bloomThreshold must be >= 0.96`,
    );
    assert.ok(
      preset.config.bloomStrength <= 0.45,
      `${preset.id} bloomStrength must be <= 0.45`,
    );
    assert.ok(
      preset.config.blackLift >= 0.05,
      `${preset.id} blackLift must be >= 0.05 to avoid crushed blacks`,
    );
  }

  // Spherical sun coordinate mapping
  const noonPos = sunSphericalToCartesian(0, 60, 20);
  assert.ok(noonPos[1] > 17, `Expected high sun Y at 60° elevation, got ${noonPos[1]}`);

  // Lighting meter flags blown-out bloom (> 6.5% halo90) and crushed blacks
  const blown = new Uint8Array(16 * 4);
  for (let i = 0; i < 16; i++) {
    blown[i * 4] = 250;
    blown[i * 4 + 1] = 248;
    blown[i * 4 + 2] = 245;
    blown[i * 4 + 3] = 255;
  }
  const blownReading = evaluateLightingMeter(blown, 4, 4);
  assert.equal(blownReading.haloStatus, 'warn');

  const crushed = new Uint8Array(16 * 4);
  for (let i = 0; i < 16; i++) {
    crushed[i * 4] = 2;
    crushed[i * 4 + 1] = 2;
    crushed[i * 4 + 2] = 2;
    crushed[i * 4 + 3] = 255;
  }
  const crushedReading = evaluateLightingMeter(crushed, 4, 4);
  assert.equal(crushedReading.blackStatus, 'warn');
});

test('historyStack: immutable 50-step Undo/Redo cap and branch clearing', () => {
  let h = createHistory(0, 50);
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);

  for (let i = 1; i <= 60; i++) {
    h = pushHistory(h, i);
  }
  assert.equal(h.present, 60);
  assert.equal(h.past.length, 50, 'History must cap at 50 entries');

  h = undoHistory(h);
  assert.equal(h.present, 59);
  assert.equal(canRedo(h), true);

  h = redoHistory(h);
  assert.equal(h.present, 60);
  assert.equal(canRedo(h), false);

  h = undoHistory(h);
  h = pushHistory(h, 999);
  assert.equal(h.present, 999);
  assert.equal(canRedo(h), false, 'Pushing new edit must clear redo future');
});

test('studioSettings: safe defaults for model, Whisper fallback, and snapping', () => {
  assert.equal(DEFAULT_STUDIO_SETTINGS.useGeminiAudioFallback, true);
  assert.equal(DEFAULT_STUDIO_SETTINGS.gridMoveSnap, 0.1);
  assert.equal(DEFAULT_STUDIO_SETTINGS.gridRotSnapDeg, 15);
  assert.equal(DEFAULT_STUDIO_SETTINGS.exportResolution, '1080x1920');
});

test('rickOutlines & shot-aware presets: attaches non-raycasted ink lines to solids and routes indoor shots warmly', () => {
  const grp = new THREE.Group();
  const solidBox = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#8866aa' }),
  );
  const flatPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshStandardMaterial({ color: '#222244' }),
  );
  const glassBox = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }),
  );
  const flaggedBox = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#ffffff' }),
  );
  flaggedBox.userData.noOutline = true;
  grp.add(solidBox, flatPlane, glassBox, flaggedBox);

  const count = applyRickInkOutlines(grp);
  assert.equal(count, 1, 'Only opaque solid BoxGeometry should receive ink outlines');
  assert.equal(solidBox.children.length, 1);
  assert.equal(solidBox.children[0].userData.isInkOutline, true);
  assert.equal(flatPlane.children.length, 0);
  assert.equal(glassBox.children.length, 0);
  assert.equal(flaggedBox.children.length, 0);

  // Interior Tokyo shots (parlor_aisle, prize_counter) route to bright warm standard_day
  assert.equal(defaultPresetForTod('workshop', true, true), 'standard_day');
  // Outdoor Tokyo shots route to calibrated cobalt-indigo evening_dusk
  assert.equal(defaultPresetForTod('workshop', true, false), 'evening_dusk');
});

test('cameraSolver: continuous dolly push + arc keeps moving across full 8s shot instead of stopping at 3.2s', () => {
  const takes: ParsedTake[] = [
    {
      name: 'long_dolly',
      why: 'continuous dolly shot',
      keys: [
        { time: 0, subject: 'hose_tech1', size: 'FS', az: 12, el: 8, fov: 44, dof: 0, move: 'dolly', push: 1.12, arc: -8 },
      ],
    },
  ];
  const getPeopleAtFrame = (): ParsedPerson[] => [
    {
      who: 'hose_tech1',
      p: [0, 0, -0.5],
      act: 'talk',
      expr: 'happy',
      look: 0,
      view: 'front',
    },
  ];

  const cMid = solveSmoothedStageCamera({
    takes,
    frame: 120, // t = 4.0s (past legacy 3.2s cutoff)
    fps: 30,
    shotName: 'long_dolly',
    shotStartFrame: 0,
    shotEndFrame: 240, // 8.0s shot
    getPeopleAtFrame,
    radiusFrames: 3,
  });
  const cLate = solveSmoothedStageCamera({
    takes,
    frame: 225, // t = 7.5s
    fps: 30,
    shotName: 'long_dolly',
    shotStartFrame: 0,
    shotEndFrame: 240,
    getPeopleAtFrame,
    radiusFrames: 3,
  });

  const motionDist = cMid.position.distanceTo(cLate.position);
  assert.ok(
    motionDist > 0.15,
    `Expected continuous dolly motion between 4.0s and 7.5s (> 0.15m), got ${motionDist.toFixed(4)}m`,
  );
  // Dolly push > 1 moves camera closer to target over time
  const dMid = cMid.position.distanceTo(cMid.target);
  const dLate = cLate.position.distanceTo(cLate.target);
  assert.ok(dLate < dMid - 0.05, `Expected camera to continue pushing in (${dMid.toFixed(3)} -> ${dLate.toFixed(3)})`);
});

test('rcMaps PBR material physics: every surface class reacts distinctly to light & reflections', async () => {
  const { RC_MAT } = await import('./rcMaps');
  const steel = RC_MAT.brushedSteel;
  const terrazzo = RC_MAT.terrazzo;
  const powder = RC_MAT.powderCoat;
  const wall = RC_MAT.wall;
  const terracotta = RC_MAT.terracotta;
  const soil = RC_MAT.soil;

  assert.ok((steel.envMapIntensity ?? 0) > (terrazzo.envMapIntensity ?? 0), 'brushedSteel must reflect stronger than terrazzo');
  assert.ok((terrazzo.envMapIntensity ?? 0) > (powder.envMapIntensity ?? 0), 'terrazzo must reflect stronger than powderCoat');
  assert.ok((powder.envMapIntensity ?? 0) > (wall.envMapIntensity ?? 0), 'powderCoat must reflect stronger than matte wall');
  assert.ok((wall.envMapIntensity ?? 0) > (soil.envMapIntensity ?? 0), 'matte wall must reflect stronger than dark soil');

  assert.ok((steel.metalness ?? 0) >= 0.9 && (steel.anisotropy ?? 0) >= 0.7, 'brushedSteel needs anisotropic metalness');
  assert.ok((terrazzo.clearcoat ?? 0) >= 0.75, 'terrazzo needs glossy sealed clearcoat');
  assert.ok((terracotta.metalness ?? 1) === 0 && (soil.metalness ?? 1) === 0, 'terracotta and soil must be non-metallic');
});

test('05_fake_atm Scene 1: ATM rolls onto crimson red carpet center, casters spin, cord plugs into rear outlet, and camera varies angles', async () => {
  const fs = await import('node:fs');
  const { parseTimelineSource, parseTakesSource } = await import('../utils/studioParser');
  const {
    ATM_END_X,
    ATM_START_X,
    CARPET_TOP_Y,
    OUTLET_POS,
    SCENE1_PLUG_LOCK_FRAME,
    SCENE1_ROLL_END_FRAME,
    computeScene1AtmState,
  } = await import('./scene1Choreo');

  const s0 = computeScene1AtmState(0);
  const sMid = computeScene1AtmState(54);
  const sArrived = computeScene1AtmState(SCENE1_ROLL_END_FRAME);
  const sPlugged = computeScene1AtmState(SCENE1_PLUG_LOCK_FRAME);

  assert.equal(s0.atmX, ATM_START_X);
  assert.equal(s0.atmY, 0);
  assert.equal(s0.isPlugged, false);
  assert.ok(sMid.atmX > ATM_START_X + 1.0 && sMid.atmX < ATM_END_X - 1.0);
  assert.ok(Math.abs(sMid.casterSpinRad) > 10, 'Caster wheels must spin proportionally while ATM rolls');

  assert.equal(sArrived.atmX, ATM_END_X);
  assert.equal(sArrived.atmY, CARPET_TOP_Y, 'ATM casters must rest cleanly atop the crimson red carpet once centered');
  assert.equal(sArrived.casterSpinRad, sPlugged.casterSpinRad, 'Caster spin must lock once ATM stops on carpet');

  assert.equal(sPlugged.isPlugged, true);
  assert.deepEqual(sPlugged.plugPos, OUTLET_POS, 'Black ATM cord plug must lock squarely into the rear mall outlet');

  // Verify live hand-world-pos lock during mid-grab (f=178): plug travels 100% inside hose_tech2's gripping fist
  const fakeHand: [number, number, number] = [0.72, 0.28, -2.18];
  const sGrab = computeScene1AtmState(178, fakeHand);
  assert.equal(sGrab.isGrabbed, true);
  assert.equal(sGrab.isPlugged, false);
  assert.deepEqual(sGrab.plugPos, fakeHand, 'Plug must stay locked inside hose_tech2 fist during lift');

  // Verify plugWire pose NEVER drops feet below y=0 (zero floor clipping) and keeps both soles flat & matched
  const { computeHosePose } = await import('../../studio/src/engine/chars_hose/acts');
  const { sb, drop } = await import('../../studio/src/engine/chars_hose/body');
  const { hoseLook } = await import('../../studio/src/engine/chars_hose/cast');
  const tech2Build = sb(hoseLook('hose_tech2'));
  for (let lf = 0; lf <= 90; lf += 5) {
    const pose = computeHosePose(
      { who: 'hose_tech2', p: [1.04, 0, -2.55], act: 'plugWire', expr: 'suspicious', view: 'side', dir: -1, lf },
      148 + lf,
      'side',
      -1,
    );
    assert.ok(pose.y >= 0, `plugWire must never use negative p.y (causes floor clipping), got ${pose.y} at lf=${lf}`);
    assert.equal(pose.lL[2], 0, `plugWire left foot must stay flat on floor at lf=${lf}`);
    assert.equal(pose.lR[2], 0, `plugWire right foot must stay flat on floor at lf=${lf}`);
    const dL = drop(tech2Build, pose.lL);
    const dR = drop(tech2Build, pose.lR);
    assert.ok(
      Math.abs(dL - dR) < 0.015,
      `Both soles must stay flush on floor during crouch (|dL-dR| < 0.015 H), got ${Math.abs(dL - dR).toFixed(4)} at lf=${lf}`,
    );
  }
  // Verify 3-phase hand grip: open while reaching down -> fist while holding/plugging -> open/relax on release
  const pReach = computeHosePose({ who: 'hose_tech2', p: [1.04, 0, -2.55], act: 'plugWire', view: 'side', dir: -1, lf: 8 }, 156, 'side', -1);
  const pHold = computeHosePose({ who: 'hose_tech2', p: [1.04, 0, -2.55], act: 'plugWire', view: 'side', dir: -1, lf: 30 }, 178, 'side', -1);
  const pRelease = computeHosePose({ who: 'hose_tech2', p: [1.04, 0, -2.55], act: 'plugWire', view: 'side', dir: -1, lf: 75 }, 223, 'side', -1);
  assert.equal(pReach.hR, 'open');
  assert.equal(pHold.hR, 'fist');
  assert.equal(pRelease.hR, 'relax');

  const tl = parseTimelineSource(fs.readFileSync('studio/src/videos/05_fake_atm/timeline.ts', 'utf8'));
  const takes = parseTakesSource(fs.readFileSync('studio/src/videos/05_fake_atm/takes.ts', 'utf8'), tl);
  assert.equal(takes.length, 6, 'Expected 6 shots across Scenes 1–3');
  const s1Keys = takes[0].keys;
  assert.ok(s1Keys.length >= 3, `Expected >= 3 camera beats in Scene 1, got ${s1Keys.length}`);
  const uniqueSizes = new Set(s1Keys.map((k) => k.size));
  assert.ok(uniqueSizes.size >= 2, `Expected >= 2 shot sizes (WS/FS), got ${[...uniqueSizes].join(',')}`);
  const maxAzSpan = Math.max(...s1Keys.map((k) => k.az)) - Math.min(...s1Keys.map((k) => k.az));
  assert.ok(maxAzSpan >= 20, `Expected >= 20 deg azimuth sweep across Scene 1 beats, got ${maxAzSpan}`);

  // Verify Scenes 2 & 3 shots have zero overlap, zero talk, and genuine movement for walking actors
  const { parseStageSource } = await import('../utils/studioParser');
  const stageSrc = fs.readFileSync('studio/src/videos/05_fake_atm/stage.ts', 'utf8');
  const shotFrames: Record<string, number[]> = {
    garage_reprogram: [0, 45, 90, 130],
    manager_entrance: [0, 45, 90, 130],
    no_bank_link: [0, 30, 60, 88],
    starter_cash: [0, 35, 80, 118],
    card_line: [0, 45, 90, 135, 190, 260],
  };
  for (const [shotName, frames] of Object.entries(shotFrames)) {
    const take = takes.find((t) => t.name === shotName);
    assert.ok(take, `Missing take for ${shotName}`);
    assert.ok(take!.keys.length >= 1, `Expected >= 1 dolly beat for ${shotName}`);
    for (const lf of frames) {
      const staged = parseStageSource(stageSrc, shotName, lf);
      assert.ok(staged.people.length >= 3, `Expected >= 3 characters in ${shotName} at lf=${lf}`);
      for (let i = 0; i < staged.people.length; i++) {
        assert.notEqual(staged.people[i].talk, true, `Mouth must stay closed during VO in ${shotName}`);
        for (let j = i + 1; j < staged.people.length; j++) {
          const a = staged.people[i];
          const b = staged.people[j];
          const d = Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
          assert.ok(
            d >= 0.72,
            `Overlap in ${shotName} lf=${lf}: ${a.who} vs ${b.who} dist=${d.toFixed(2)}m (< 0.72m)`,
          );
        }
      }
    }
  }

  // Verify Scene 3 deterministic ATM prop animations (bank cable, starter cash, debit card, decline screen, receipt spit)
  const { computeScene3AtmProps } = await import('./scene1Choreo');
  const s3Bank = computeScene3AtmProps('no_bank_link', 24);
  assert.equal(s3Bank.showBankLinkAlert, true);
  assert.equal(s3Bank.showStarterCash, false);
  assert.equal(s3Bank.showReceiptSlip, false);

  const s3CashStart = computeScene3AtmProps('starter_cash', 10);
  const s3CashMid = computeScene3AtmProps('starter_cash', 55);
  const s3CashEnd = computeScene3AtmProps('starter_cash', 100);
  assert.equal(s3CashStart.showStarterCash, true);
  assert.equal(s3CashStart.starterCashSlideT, 0);
  assert.ok(s3CashMid.starterCashSlideT > 0.4 && s3CashMid.starterCashSlideT < 0.9);
  assert.equal(s3CashEnd.showStarterCash, false);

  const s3CardIn = computeScene3AtmProps('card_line', 36);
  const s3Decline = computeScene3AtmProps('card_line', 220);
  assert.equal(s3CardIn.showDebitCard, true);
  assert.equal(s3CardIn.debitCardInsertT, 1);
  assert.equal(s3Decline.showDeclineScreen, true);
  assert.equal(s3Decline.showReceiptSlip, true);
  assert.equal(s3Decline.receiptFeedT, 1);

  for (const act of ['typeCode', 'tinker'] as const) {
    for (let lf = 0; lf <= 90; lf += 15) {
      const pose = computeHosePose(
        { who: 'hose_tech2', p: [42.45, 0, -1.08], act, expr: 'sly', view: 'side', dir: 1, lf },
        240 + lf,
        'side',
        1,
      );
      assert.ok(pose.y >= 0, `${act} must never drop below floor, got ${pose.y}`);
      assert.equal(pose.lL[2], 0, `${act} left sole must stay flat`);
      assert.equal(pose.lR[2], 0, `${act} right sole must stay flat`);
    }
  }
});





